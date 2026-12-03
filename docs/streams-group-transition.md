# Переход на группу с темами потоков

**Назначение:** порядок выкатки трека групп потоков на прод: роли школы, ссылка с заявкой, миграция данных, окружение и проверки. Лист разовый — после выкатки удаляется вместе со скриптом миграции.

- **Каждое действие на проде** — остановка, бэкап, запись скрипта, правка окружения, запуск, ссылки в Telegram — только после явного подтверждения Нурболата.
- **Значения не печатаются** — ссылки-приглашения, кодовые слова, id людей в вывод агента и в чат не попадают: только счётчики.

## Порядок

1. До выкатки: сверка списка менторов и организаторов с Нурболатом.
2. До выкатки: новая ссылка группы студентов с заявкой; права бота чтением.
3. Остановка бота, снимок `before-migration`, контроль данных.
4. Код нового тега без запуска — скрипт миграции есть только в нём.
5. Счётчики живых данных — только числа.
6. Скрипт миграции: сухой прогон, предпросмотр, вопрос о засеве пересмотра, запись, контроль данных.
7. Окружение прода: новая ссылка, удаление `SCHOOL_MENTOR_IDS`.
8. Запуск бота и проверки.
9. Отзыв старых ссылок.
10. Откат — если понадобился.

## Роли школы

Права ментора теперь берутся из списка школы в коде — `mentors` и `organizers` в `runners/assembly/src/school/school.ts` (uuid пользователей). Роль `MENTOR` самого пользователя для прав больше не читается. Кто был ментором только по роли, теряет права на потоки и основание быть в группе студентов: бот исключит его при ближайшем пересчёте оснований. Защита — до выкатки занести uuid в список в коде (правка и коммит) либо после выкатки одобрить его заявку организатором. Сколько пользователей с ролью `MENTOR` и сколько из них в списке — счётчик шага 5. Сам список согласуется с Нурболатом до выкатки.

## Ссылка с заявкой и права бота

В группе студентов создаёшь новую пригласительную ссылку с одобрением заявок: в Telegram «Пригласительные ссылки» → новая ссылка → «Одобрение администратором». Её значение уходит в `STUDENT_GROUP_INVITE` окружения прода (шаг 7). Группа — форум, темы включены.

Права бота проверяются чтением, ничего не меняя; токен и id группы — из окружения.

```bash
BOT_ID=$(curl -s "https://api.telegram.org/bot$BOT_TOKEN/getMe" | jq -r '.result.id')
curl -s "https://api.telegram.org/bot$BOT_TOKEN/getChatMember" --data-urlencode "chat_id=$STUDENT_GROUP_ID" --data-urlencode "user_id=$BOT_ID" |
  jq '{status: .result.status, manage_topics: .result.can_manage_topics, delete_messages: .result.can_delete_messages, restrict_members: .result.can_restrict_members, invite_users: .result.can_invite_users}'
curl -s "https://api.telegram.org/bot$BOT_TOKEN/getChat" --data-urlencode "chat_id=$STUDENT_GROUP_ID" |
  jq '{is_forum: .result.is_forum, type: .result.type}'
```

Нужно: `status: administrator`, `manage_topics`, `delete_messages` (удаление темы), `restrict_members` (исключение из группы), `invite_users` (одобрение заявки), `is_forum: true`.

Служебные темы прода бот не трогает (id — в разделе «Служебные темы сейчас» [schools-system.md](../conductor/roadmap/schools-system.md)): удаляет и переименовывает только темы, которые создал сам для потоков.

## Остановка и снимок

```bash
bun run start:prod:stop
bun run backup before-migration
bun run data:audit
```

Без снимка дальше не идти. Обычный `scripts/deploy.sh` здесь не годится: он запускает бота сразу после checkout, а миграция идёт между ними. Контроль данных — без ошибок; после миграции (уже новым кодом) новые файлы в нём помечены «нет файла» — так и должно быть. Порядок бэкапа и восстановления — [Бэкапы](./backup.md).

## Код нового тега

```bash
git checkout v<версия>
bun install --frozen-lockfile
```

Бот до конца миграции не запускается.

## Счётчики

Команды запускаются на сервере в каталоге проекта; `DB_DIR` по умолчанию — `./data`. Каждая печатает только число.

```bash
# потоки со старыми полями группы
jq '[.[] | select(has("telegramGroupId") or has("telegramGroupInvite"))] | length' data/streams/streams.json
# ссылки на запись на поток, которые держат attempts
jq -s '[.[] | select(.screen == "openSchoolUi/streams/streamEnroll" and (.params | has("attempts")))] | length' data/links/open-school-bot/*.json
# снимки бесед с attempts в адресе записи — активный экран, черновик, открытые ссылки, путь
jq -s '[.[] | select(any(.. | objects; .screen? == "openSchoolUi/streams/streamEnroll" and (.params? | has("attempts"))))] | length' data/conversations/open-school-bot/*.json
# сессии бота с открытым старым мастером создания потока
jq '[.[] | select(.session.dialog.path == "mentor/create-stream")] | length' data/bot/sessions.json
# есть ли SCHOOL_MENTOR_IDS в окружении прода — 0 значит нет, значение не печатается
grep -c '^SCHOOL_MENTOR_IDS=' .env.production
```

Пользователи с ролью `MENTOR` и сколько из них в списке школы (список читается из кода):

```bash
bun -e 'import {U7_SCHOOL_STATIC as S} from "./runners/assembly/src/school/school";
const users = await Bun.file(`${process.env.DB_DIR ?? "data"}/users/users.json`).json();
const mentor = (u) => u.roles?.includes("MENTOR");
console.log(users.filter(mentor).length, users.filter((u) => mentor(u) && S.mentors.includes(u.uuid)).length);'
```

Выпускники, которых покажет первый пересмотр: завершённые записи, у которых срок `completedAt ?? updatedAt` вышел. Срок — `alumniReviewMonths` школы в коде, сейчас 6 месяцев.

```bash
jq --argjson m 6 '(now | floor) as $now | [ .[]
  | select(.status == "advanced" or .status == "not_advanced")
  | select(.alumniReview.decision != "removed")
  | ((.completedAt // .updatedAt) / 1000 | gmtime) as $g
  | ([$g[0] + ((($g[1] + $m)/12)|floor), (($g[1] + $m)%12), $g[2], 0, 0, 0, $g[6], $g[7]] | mktime) as $due
  | select($due <= $now) ] | length' data/streams/students.json
```
Число — верхняя граница: экран пересмотра покажет меньше, ведь тех, у кого основание держится не только выпуском (роль школы, одобрение организатора), не спрашивают.

## Миграция

```bash
bun run scripts/migrate-streams-group.ts --dry-run
```

Предпросмотр — строка на файл «записей: N, изменений: M» и итог; числа сходятся со счётчиками шага 5.
Перед записью — вопрос Нурболату о засеве круга пересмотра, без срока ответа:
- **A — без `--seed-review`.** Первый прогон Job пересмотра сразу шлёт организаторам вопрос обо всех давних выпускниках (срок от `completedAt ?? updatedAt`).
- **B — с `--seed-review`.** Круг помечен «спрошено в момент миграции»: о давних выпускниках Job спросит через срок `alumniReviewMonths`; о тех, чей срок выйдет позже, — по их сроку, и экран тогда покажет и давних.

После первого прогона Job выбор не отменить: при A вопрос уже ушёл организаторам, при B отмена — правка данных.

Запись и контроль:
```bash
bun run scripts/migrate-streams-group.ts          # скрипт спросит «Применить изменения? (y)»
bun run data:audit
bun run scripts/migrate-streams-group.ts --dry-run   # ожидание: всего изменений 0
```

## Окружение

- `STUDENT_GROUP_INVITE` — значение новой ссылки с заявкой.
- `SCHOOL_MENTOR_IDS` — удалить.
- `STUDENT_GROUP_ID` — не менять (почему — в разделе запуска).

## Запуск и проверки

Запуск — по конфигу, как в `scripts/deploy.sh` (не `pm2 restart` по имени):

```bash
pm2 delete u7-school-bot; pm2 start pm2.config.cjs --env production && pm2 save
pm2 logs u7-school-bot --lines 20 --nostream
```

Лог без ошибок, бот отвечает. Затем:
- Новый поток создаёт тему в группе.
- Кнопка «👥 Войти в группу» ведёт на ссылку с заявкой.
- Заявка человека без основания приходит организаторам на одобрение.

**Группу студентов (`STUDENT_GROUP_ID`) не меняешь, пока у потоков есть живые темы:** привязки тем обнулятся, а завершение потока в этот момент может пометить `🏁` не ту тему.

## Отзыв старых ссылок

После проверки новой ссылки отзываешь в Telegram («Пригласительные ссылки») прежнюю открытую ссылку группы студентов и прочие открытые ссылки.

Ссылки из бывших полей потоков в Telegram продолжают работать: их значения лежат в снимке `before-migration` (`streams/streams.json`) — смотришь и отзываешь сам, агент значения не печатает.

## Откат

Только код (`bash scripts/deploy.sh <прежняя версия>`) вместе с данными снимка `before-migration` — раздел «Восстановление» в [Бэкапах](./backup.md). Иначе нельзя: старый код при первой записи стирает новые поля потока у всех записей файла, и темы останутся без привязки. Новые файлы `enrollment-attempts.json`, `group-participants.json`, `group-reviews.json`, `stream-numerators.json` в `data/streams/` старый код просто не читает.
