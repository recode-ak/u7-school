# Переход на группу с темами потоков

**Назначение:** порядок выкатки трека групп потоков на прод: роли школы, ссылка с заявкой, миграция данных, окружение, проверки и откат. Лист разовый — после выкатки удаляется вместе со скриптом миграции.

- **Каждое действие на проде** — остановка, бэкап, запись скрипта, правка окружения, запуск, ссылки в Telegram — только после явного подтверждения Нурболата.
- **Значения не печатаются** — ссылки-приглашения, кодовые слова, id людей, токен в вывод агента и в чат не попадают: только счётчики.
- **Сеанс на сервере** — в каталоге проекта. Версию нового тега называет Нурболат. В начале: `grep '^DB_DIR=' .env.production` — пусто или `./data`, тогда `export DB_DIR=./data V=v<версия>`; иной каталог — стоп и вопрос Нурболату: бэкап смотрит только в `./data`.

## Порядок

1. До выкатки: сверка списка менторов и организаторов с Нурболатом.
2. До выкатки: новая ссылка группы студентов с заявкой; права бота чтением.
3. Остановка бота, защищённый снимок `before-migration`, копия окружения, контроль данных.
4. Код нового тега без запуска — скрипт миграции есть только в нём.
5. Сухой прогон миграции и оценка выпускников — только числа.
6. Вопрос о засеве пересмотра, запись, контроль данных.
7. Окружение прода: новая ссылка, удаление `SCHOOL_MENTOR_IDS`.
8. Запуск бота и проверки.
9. Отзыв старых ссылок.
10. Откат — если после запуска бот не работает или данные испорчены.

## 1. Роли школы

Права ментора теперь берутся из списка школы в коде — `mentors` и `organizers` в `runners/assembly/src/school/school.ts` (uuid пользователей). Роль `MENTOR` пользователя для прав больше не читается, а переменная `SCHOOL_MENTOR_IDS`, которой прежний код заменял список, уходит. Кого нет в новом списке, тот теряет права на потоки и основание быть в группе студентов: бот исключит его при следующем событии по нему (уход с потока, выбор «Что дальше?», удаление темы). Защита — занести uuid в список до выкатки (правка кода и новый тег) либо после выкатки принять его заявку организатором.

Счётчики — до остановки бота; список читается из нового тега:

```bash
git fetch origin --tags
bun --env-file .env.production -e '
const src = Bun.spawnSync(["git", "show", `${process.env.V}:runners/assembly/src/school/school.ts`]).stdout.toString();
const mentors = (src.match(/mentors: \[([^\]]*)\]/)?.[1] ?? "").match(/[0-9a-f-]{36}/g) ?? [];
const users = await Bun.file(`${process.env.DB_DIR}/users/users.json`).json();
const role = users.filter((u) => u.roles?.includes("MENTOR")).map((u) => u.uuid);
const env = (process.env.SCHOOL_MENTOR_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
console.log({ listInTag: mentors.length, roleMentor: role.length, roleNotInList: role.filter((id) => !mentors.includes(id)).length, envIds: env.length, envNotInList: env.filter((id) => !mentors.includes(id)).length });'
```

`roleNotInList` и `envNotInList` больше нуля — показать Нурболату и ждать решения: дописать список новым тегом или принять потерю прав.

## 2. Ссылка с заявкой и права бота

Ссылку создаёт Нурболат в группе студентов: «Пригласительные ссылки» → новая ссылка → «Одобрение администратором». Её значение он сам вписывает на шаге 7. Группа — форум, темы включены.

Права бота — чтением, ничего не меняя. Токен берётся из файла окружения и не попадает ни в историю shell, ни в аргументы процесса:

```bash
bun --env-file .env.production -e '
const api = (method, body) => fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).then((j) => j.result);
const chat_id = Number(process.env.STUDENT_GROUP_ID);
const m = await api("getChatMember", { chat_id, user_id: (await api("getMe", {})).id });
const c = await api("getChat", { chat_id });
console.log({ status: m?.status, manage_topics: m?.can_manage_topics, delete_messages: m?.can_delete_messages, restrict_members: m?.can_restrict_members, invite_users: m?.can_invite_users, is_forum: c?.is_forum });'
```

Нужно: `status: administrator`, `manage_topics`, `delete_messages` (удаление темы), `restrict_members` (исключение из группы), `invite_users` (одобрение заявки), `is_forum: true`.

Служебные темы прода бот не трогает (id — в разделе «Служебные темы сейчас» [schools-system.md](../conductor/roadmap/schools-system.md)): удаляет и переименовывает только темы, которые создал сам для потоков.

## 3. Остановка и снимок

```bash
bun run start:prod:stop
bun run backup --name=before-migration   # защищённый: ротация его не удалит
cp -p .env.production .env.production.before-migration   # для отката
bun run data:audit
```

Без снимка дальше не идти. Обычный `scripts/deploy.sh` здесь не годится: он запускает бота сразу после checkout, а миграция идёт между ними. Порядок бэкапа и восстановления — [Бэкапы](./backup.md).

## 4. Код нового тега

Проверки `deploy.sh` — вручную: рабочая копия чистая, в `HEAD` и `main` нет коммитов вне тега (иначе checkout молча уберёт, например, контент, закоммиченный на сервере).

```bash
git status --porcelain                                    # пусто
git rev-list --count $V..HEAD; git rev-list --count $V..main   # 0 и 0
git checkout $V
bun install --frozen-lockfile
```

Не пусто или не 0 — стоп и вопрос Нурболату. Бот до конца миграции не запускается.

## 5. Сухой прогон и оценка выпускников

```bash
bun run scripts/migrate-streams-group.ts --dry-run
```

Первая строка — каталог данных: он должен совпасть с `DB_DIR`. Дальше — строка на файл «записей: N, изменений: M» и итог: это и есть счётчики живых данных (потоки со старыми полями группы, ссылки и снимки бесед записи на поток, сессии старого мастера). Отказ скрипта — стоп.

Выпускники, о которых спросит первый пересмотр, — оценка: завершённые записи, у которых вышел срок от `completedAt ?? updatedAt`. Срок — `alumniReviewMonths` школы в коде, сейчас 6 месяцев; jq считает месяцы в UTC, домен — в зоне школы, на краях месяца числа могут разойтись.

```bash
jq --argjson m 6 '(now | floor) as $now | [ .[]
  | select(.status == "advanced" or .status == "not_advanced")
  | select(.alumniReview.decision != "removed")
  | ((.completedAt // .updatedAt) / 1000 | gmtime) as $g
  | ([$g[0] + ((($g[1] + $m)/12)|floor), (($g[1] + $m)%12), $g[2], 0, 0, 0, $g[6], $g[7]] | mktime) as $due
  | select($due <= $now) ] | length' data/streams/students.json
```

## 6. Засев пересмотра и запись

Пересмотр — вопрос организаторам «оставить выпускника в группе?». Job спрашивает раз в срок школы; засев — отметка «школа уже спрашивала сегодня». Вопрос Нурболату, без срока ответа, с числом оценки:

- **A — без засева.** Ближайший ночной прогон Job спросит организаторов сразу обо всех выпускниках из оценки.
- **B — с засевом (`--seed-review`).** О давних выпускниках Job спросит через 6 месяцев; о тех, чей срок выйдет раньше, — по их сроку, и тогда в списке будут и давние.

После первого прогона Job выбор не отменить: при A вопрос уже ушёл, при B отмена — правка данных.

```bash
bun run scripts/migrate-streams-group.ts [--seed-review]   # скрипт спросит «Применить изменения? (y)»
bun run data:audit
bun run scripts/migrate-streams-group.ts --dry-run          # ожидание: всего изменений 0
```

## 7. Окружение

- `STUDENT_GROUP_INVITE` — Нурболат сам вписывает в `.env.production` значение новой ссылки; агент его не видит.
- `SCHOOL_MENTOR_IDS` — удалить (в production новый код её игнорирует и пишет предупреждение в лог; переменные `SCHOOL_*_IDS` действуют только вне production — для ручной проверки): `sed -i '/^SCHOOL_MENTOR_IDS=/d' .env.production`, затем `grep -c '^SCHOOL_MENTOR_IDS=' .env.production` — 0.
- `STUDENT_GROUP_ID` — не менять: пока у потоков есть живые темы, привязки тем обнулятся, а завершение потока в этот момент может пометить `🏁` не ту тему.

## 8. Запуск и проверки

Запуск — по конфигу, как в `scripts/deploy.sh` (не `pm2 restart` по имени):

```bash
pm2 delete u7-school-bot; pm2 start pm2.config.cjs --env production && pm2 save
pm2 logs u7-school-bot --lines 20 --nostream
```

Лог без ошибок, бот отвечает. Затем — новый поток создаёт тему в группе; кнопка «👥 Войти в группу» ведёт на ссылку с заявкой; заявка человека без основания приходит организаторам.

## 9. Отзыв старых ссылок

После проверки новой ссылки Нурболат отзывает в Telegram («Пригласительные ссылки») прежнюю открытую ссылку группы студентов и прочие открытые ссылки. Ссылки из бывших полей потоков продолжают работать: их значения лежат в снимке `before-migration` (`streams/streams.json`) — Нурболат смотрит их там сам, агент значения не печатает.

## 10. Откат

Только код вместе с данными снимка: старый код при первой записи стирает новые поля потока у всех записей файла, и темы остаются без привязки. **Всё, что записано после миграции (записи на поток, беседы, пользователи), откат теряет** — оно остаётся только в снимке `before-rollback`.

1. `bun run start:prod:stop`, затем `bun run backup --name=before-rollback`.
2. Данные снимка `data/backup/*-before-migration/` → `data/` — раздел «Восстановление» в [Бэкапах](./backup.md), п. 2.
3. `cp -p .env.production.before-migration .env.production`.
4. `bash scripts/deploy.sh <прежняя версия>` — он же запустит бота.

Новые файлы `data/streams/` (`enrollment-attempts`, `group-participants`, `group-reviews`, `group-setups`, `stream-numerators`) старый код не читает; перед повторной выкаткой — вопрос Нурболату, удалять ли их.
