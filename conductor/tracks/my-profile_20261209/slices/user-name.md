# Бриф среза: user/user-name

Фаза 1 трека `my-profile_20261209`, домен `user`. Черновик — `dmg-tech-lead` (Sonnet, high; 212k токенов, 66 вызовов, 8,5 мин); orchestrator сверил утверждения о коде (`user.state.ts:55-56` — `timeZone` есть, `user.errors.ts:9` — группа `USER`, `user.ar.ts:34` — `UserView = UserState`) и решил открытые вопросы.

**Пересмотрен по решению 13 spec** (Нурболат, терминал, 2026-12-09, после первого Red): правило имени — схема valibot без класса и без доменной ошибки; регистрация только из лички — без входа `origin` и значения `never`. Ссылки `файл:строка` — на состояние до среза (`3f105c41e`).

## Расхождения spec и плана с кодом

Внесены в spec и план orchestrator-ом.

1. **Grep приёмки Ф1** не ловил U+115F, U+1160, U+FFA0, не смотрел `scripts/` (скрипт Ф7) и находил тест правила. Новая формулировка — критерий 8.
2. **`timeZone` уже в state** (`user.state.ts:55-56`, `TimeZoneVo`): ФР-5 — только UC и метод Ar. Строка `docs/decisions.md:121` («задел, UC и экрана нет») устареет — правка в Ф12 (`documentarian`).
3. **`UserView = UserState`** (`user.ar.ts:34`): новые поля во view попадают сами. Метод Ar `nick()` не нужен (DOM-04: геттер на поле запрещён) — раннер читает `known.user.view().nick`.
4. **Тесты состава:** список UC — `platform/domain/src/user/user.module.test.ts:6-23`; `backend/user/src/user.module.test.ts` состав не закрепляет; `open-school.app.test.ts` и `u7-app.oplog.test.ts` в Ф1 не меняются.
5. **Имя UC смены признака** — `setDirectChannel`.
6. **Имя правила** — схема `UserName` (как `UserRoleName`), без суффикса `Vo` и без класса (решение 13 spec).
7. **«fxgpp», «1_c00l»** правило «≥ 2 букв» пропускает: это примеры для текста просьбы (решение 2 spec), тесты не считают их непригодными.

## Границы

**Домен** (`platform/domain/src/user`, страница — [docs/state/open-school/user/](../../../../docs/state/open-school/user/index.md)):
- `user/user.state.ts`, `user/user.ar.ts`, `user/user.fixture.ts`;
- новый `user/user-name.ts` (схема `UserName`, `USER_NAME_DEFAULT`);
- новые UC `user/uc/rename-user.uc.ts`, `set-time-zone.uc.ts`, `sync-nick.uc.ts`, `set-direct-channel.uc.ts`; правка `uc/register-guest.uc.ts`;
- `user.module.ts`, `contract.ts`.

**Прикладной слой** (`backend/user/src`):
- четыре новые реализации `user/uc/*.uc.ts` (пара путей домену, MAN-10), правка `user/uc/register-guest.uc.ts` (если нужна);
- `user.module.ts` (карта), `user/uc/user-uc.fixture.ts`;
- документ модуля `backend/user/about.md`.

**Сгенерированное:** `docs/state/open-school/user/*`, `docs/state/index.md` — `bun run graph && bun run docs:gen` (в `check` входит `docs:gen --check`).

**Не трогать:** `user.errors.ts`, `user.policy.ts` (Р-7, Р-8); `runners/**` (Ф5); `platform/ui`, `frontend/**` (Ф8+); `data/**`; `dmg-core`, `dmg-ui`; `backend/user/src/infra/user.json-repo.ts` (код не меняется, только контрактный тест на новые поля); UC `joinCommunity`/`leaveCommunity` и роль `SUBSCRIBER` — снятие сигналов в Ф5, чистка — долг (решение 13).

## Решения брифа (тактика)

**Р-1. Кто меняет `directChannel`, Policy.**
- UC `setDirectChannel`: `callers: ['user']`, `policy: allowAll`, `userId` во входе нет.
- Вызывает раннер от имени самого человека — тем же `UserCaller` (`known`), что и `syncNick`: `my_chat_member.from` в личке — он сам.
- Чужую запись изменить нельзя по построению. Прецедент — `ListOwnStudentsUcDef` (`platform/domain/src/stream/student/uc/list-own-students.uc.ts`; `backend/stream/…/list-own-students.uc.ts:30-48`: субъект из `this.subject(caller)`). Гайд `policy.md` §1: право, которое выполняется всегда, не заводится — `allowAll` в Def UC.
- Согласуется с «Policy — только субъект, вызывается всегда»: ветвления по `caller.kind` нет, Policy не пропускается.
- Вариант Б (`callers: ['system']` + `userId`, как `joinCommunity`) не берём: субъект и так известен.
- UC читает запись заново (`users.findById(this.subject(caller).uuid)`) — устаревший `known` раннера не влияет на сравнение.
- `UserErrors.NOT_FOUND` — в `errors` каждого из четырёх UC (субъект мог исчезнуть между `resolve` и вызовом).
- Атрибут `personal` не ставим: делегирование в проекте не используется.

**Р-2. «Только при смене» — в двух местах.** Метод Ar идемпотентен: нет изменения → `ok()`, `version` и `updatedAt` не растут (как `addRole`, `user.ar.ts:132`). Раннер (Ф5) не вызывает UC без расхождения: каждый вызов — запись oplog и `findById`. Ф1 закрывает Ar и UC.

**Р-3. Регистрация — только из лички** (решение 13 spec). Входа `origin` нет: `UserAr.create` всегда ставит `directChannel: 'open'` — регистрация и есть личное обращение к боту. Значения `never` нет. Записи, созданные раньше из групп, остаются без поля (неизвестно, считается достижимым).

**Р-4. `nameSource` при регистрации.** Пригодное имя из Telegram (`safeParse` успешен) → поле `nameSource` не пишется («нет поля — не временное», как у существующих записей). Непригодное, пустое или отсутствующее → `USER_NAME_DEFAULT` + `nameSource: 'default'`. `'given'` ставит только `renameUser`; значение `'telegram'` не заводим. Снимок `create` (`user.ar.test.ts:14-24`) дополняется `directChannel: 'open'` (Р-3).

**Р-5. Поле входа `registerGuest` остаётся `name`** — необязательный сырой текст: `v.optional(v.pipe(v.string(), v.description(…)))`, схему `UserState.entries.name` не используем. Раннер (`telegram-guests.ts:172`), тест oplog (`u7-app.oplog.test.ts:254-256,464`) и путь `name` в `user.marks.test.ts:34-37` не меняются.

**Р-6. Правило имени — схема valibot `UserName`** (как `UserRoleName`, `TimeZoneVo`).
- `user-name.ts`: `UserName = v.pipe(v.string(), v.description(…), v.transform(чистка), v.check(≥ 2 букв, сообщение), v.check(≤ 60 знаков, сообщение))` и `USER_NAME_DEFAULT = 'Без имени'`; пределы — константы этого файла, вне его не используются. Отдельные `*.const.ts`, `*.types.ts` — только если того требует `arch:check`.
- Чистка: удалить `\p{Cf}`, U+3164, U+115F, U+1160, U+FFA0 и `\p{Cc}`, кроме пробельных (U+0009–U+000D, U+0085) — они становятся пробелом («Мария\nИванова» не склеивается); затем схлопнуть пробелы, обрезать края. Пунктуацию, `\p{M}` и регистр не трогаем.
- Пригодно: после чистки ≥ 2 `\p{L}` и ≤ 60 символов по code points (`[...s].length`). Сообщения проверок нейтральные, без слов канала (DOM-20, D-119): «Имя — хотя бы 2 буквы», «Имя — не больше 60 знаков»; их покажет `dmg-ui` у поля формы (Ф8).
- Где применяется: вход `renameUser.name` — сама схема (непригодное → `INPUT_VALIDATION`, Р-14); `UserAr.create` и (Ф7) скрипт миграции — `v.safeParse(UserName, raw)`, неуспех → `USER_NAME_DEFAULT`.
- Правило — только в этой схеме; Ar и UC его не дублируют (API-01).
- JSON Schema входа обрывается на `transform` — как у `TimeZoneVo` (MAN-03).
- Экспорт через `contract.ts`: `UserName`, `USER_NAME_DEFAULT`. `index.ts` не расширять.

**Р-7. Доменной ошибки нет.** Непригодное имя — ошибка валидации входа (`INPUT_VALIDATION`) с текстом схемы; `user.errors.ts` не меняется.

**Р-8. Policy.** `user.policy.ts` и `user.policy.test.ts` не меняются.

**Р-9. «Без имени».** Константа одна — `USER_NAME_DEFAULT` в `user-name.ts`; читают `UserAr.create` и (Ф7) скрипт. 13 меток примеров UI `label: 'Без имени'` (`platform/ui/…`, например `home-menu.screen.ts:93`) — названия примеров, не копия константы.

**Р-10. Вопросы Ar** (boolean без `Result`, DOM-02): `isNameDefault()` (`nameSource === 'default'`, для Ф8); `isDirectChannelReachable()` — `blocked` → false, `open` и нет поля → true (правило ФР-14; нужен Ф4, Ф5 — заявка в группу студентов — и Ф10; пишется здесь: владелец признака — `user`).

**Р-11. Выходы и `visible`.** `renameUser`, `setTimeZone` возвращают `UserView`; `syncNick`, `setDirectChannel` — `v.object({})` (прецедент `joinCommunity`). `visible: true` не ставим — это Ф8 (UI-11).

**Р-12. `setTimeZone`.** Вход `{ timeZone: UserState.entries.timeZone }` (необязательное, нет — сброс; не копия схемы, D-39). `TimeZoneVo` приводит регистр. Неизвестная зона — `INPUT_VALIDATION`. Сброс убирает ключ из состояния, `undefined` не пишется.

**Р-13. `syncNick`.** Вход `{ nick?: string }`. Ar обрезает; пустая строка или нет поля — снять ник; равно текущему — без записи. Сравнение точное (смену регистра пишем).

**Р-14. `renameUser`.** Вход `{ name: UserName }`: непригодное отклоняет схема (`INPUT_VALIDATION`), до Ar не доходит. Ar `rename(name, at)` получает очищенное имя, ставит `nameSource: 'given'`. Без изменения — только если имя то же и `nameSource` уже `'given'`; запись без `nameSource` или с `'default'` и тем же именем получает `'given'`.

**Р-15. `setDirectChannel`.** Вход — `F.picklist(['open','blocked'])`.

**Р-16. State.** Новые `nameSource: v.optional(F.picklist(['default','given'], …))`, `directChannel: v.optional(F.picklist(['open','blocked'], …))` с `description` (смысл — ФР-14). `name` остаётся `trimmed()` (`user.state.ts:44`): записи с «.» читаются. Меток `F.sensitive` на новых полях нет (D-124). Откат кода безопасен: старый код отбросит новые поля при следующей записи; признак пересобирается (`open` — при первом обращении).

**Р-17. Мост: раннер в Ф1 не меняется, `check` зелёный.**
- `telegram-guests.ts:152` по-прежнему подставляет «друг» и регистрирует из групп; `:172` передаёт `name: sender.name` — типы сходятся.
- «друг» — пригодное имя: запись создаётся с `name: 'друг'` без `nameSource`; гость из группы до Ф5 получает `directChannel: 'open'` — неверно, но это мост: ветка без Ф5 не выкатывается. Тесты `telegram-guests.test.ts:95-108`, `telegram-guests.community.test.ts:174-185` зелёные без правок; `git diff --stat runners` пуст.
- В Ф5: регистрация только из лички, манифест сообщества снят, заявка в группу студентов проверяет регистрацию и `isDirectChannelReachable` (решение 13 spec); `TELEGRAM_GUEST_DEFAULT_NAME` и подстановка удаляются, тесты `:104` и `:184` переписываются; `u7-app.oplog.test.ts` получает операции `syncNick` и `setDirectChannel`. «друг» в существующих записях → «Без имени» — Ф7.
- «Привет, Без имени» до Ф8 к людям не выходит.

**Р-18. Заготовки.** Файлы UC — `bun run gen uc user.user <имя> --write` (сначала dry-run); авторы заполняют `label`, `description`, схемы, `errors`.

## Шаги

### 1. `dmg-test-designer` (Sonnet) — Red

Тесты по контракту брифа, должны падать; в отчёте — какие красные по импорту, какие по утверждению.

Домен (`platform/domain/src/user`):
- `user/user-name.test.ts` — **единственное место правила имени** (через `v.safeParse(UserName, …)`):
  - чистка: `\u0007` (Cc), U+200B и U+202E (Cf), U+3164, U+115F, U+1160, U+FFA0, `\t` и `\n` как пробел, схлопывание пробелов, обрезка — проверяется выход схемы;
  - пригодно: «Ли», «Марина», «Анна-Мария», «О'Нил», «fxgpp»;
  - непригодно: «.», «», «   », «Л», «А1», только невидимые символы;
  - границы: 60 — пригодно, 61 — нет; 60 букв с невидимыми — пригодно (длина после чистки);
  - `USER_NAME_DEFAULT` сам проходит схему.
- `user/user.state.test.ts` (дополнить): запись без `nameSource` и `directChannel` читается, ключей нет; значения принимаются, чужие (`telegram`, `never`) — отклоняются; `name: '.'` читается.
- `user/user.ar.test.ts` (дополнить, **без повтора таблицы правила** — по одному представителю):
  - `create`: пригодное сырое имя → очищенное, без `nameSource`; непригодное, `undefined`, пустое → «Без имени» + `'default'`; всегда `directChannel: 'open'`;
  - `rename`: успех (имя, `'given'`, `version`+1, `updatedAt`); то же имя при `'given'` — без изменений; то же имя без `nameSource` или при `'default'` — `'given'` проставлен;
  - `setTimeZone`: задать; то же — без изменений; сбросить; сброс без поля — без изменений;
  - `syncNick`: расхождение — запись; то же — без изменений; смена регистра; снять; пустая строка = снять; обрезка;
  - `setDirectChannel`: смена; то же — без изменений; из неизвестного;
  - `isNameDefault`, `isDirectChannelReachable` — таблицей по всем значениям (`undefined`, `open`, `blocked`).
- `user/user.marks.test.ts` (дополнить): `nameSource`, `directChannel`, входы `renameUser.name`, `setTimeZone.timeZone`, `syncNick.nick`, `setDirectChannel.directChannel` — без меток чувствительности.
- `user.module.test.ts`: заголовок и список — **14 UC**: …`removeRoleFromUser`, `renameUser`, `setDirectChannel`, `setTimeZone`, `syncNick`.

Прикладной слой (`backend/user/src`):
- `user/uc/user-uc.fixture.ts`: `selfCaller`, `seedSelf` (уже есть).
- `user/uc/register-guest.uc.test.ts` (дополнить): сырое пригодное имя, непригодное, нет имени (`nameSource`); запись получает `directChannel: 'open'`; прежние кейсы (админ, пустой ник, `ACCESS_DENIED`, `USER_TELEGRAM_ID_TAKEN`) остаются.
- `rename-user.uc.test.ts`, `set-time-zone.uc.test.ts`, `sync-nick.uc.test.ts`, `set-direct-channel.uc.test.ts` — по одному набору: успех (запись сохранена, `view`); отказ схемы входа — `INPUT_VALIDATION` (непригодное имя — один представитель; неверная зона; `'never'` для `setDirectChannel`); без изменения — записи нет (`env.users.saved` пуст); меняется только запись субъекта; субъекта нет — `USER_NOT_FOUND`. Правило имени и `callers` здесь не проверяются (TST-09).
- `infra/user.json-repo.test.ts` (дополнить): запись с `nameSource`/`directChannel` сохраняется и читается; без них — читается, ключей нет.

### 2. `dmg-domain-author` (Opus) — Green, домен

- `user-name.ts` (Р-6); state — два поля (Р-16).
- Агрегат: `create` (сырое имя; `directChannel: 'open'`), `rename`, `setTimeZone`, `syncNick`, `setDirectChannel`, `isNameDefault`, `isDirectChannelReachable`; тип `CreateUser` — `name?: string`.
- Def: четыре новых UC, правка `RegisterGuestUcDef` (вход `name?` сырой).
- `user.module.ts` (`useCases`), `contract.ts` (Def, `UserName`, `USER_NAME_DEFAULT`).
- `bun run arch:check` до отчёта.

### 3. `dmg-api-author` (Sonnet) — Green, прикладной слой

- Четыре реализации по образцу `add-role-to-user.uc.ts`: `load` — `this.subject(caller).uuid` → `users.findById` или `USER_NOT_FOUND`; `execute` — метод Ar → `uow.register`; `if` в UC нет (API-01).
- `register-guest.uc.ts`: сырое `name` → `UserAr.create`.
- `user.module.ts` — карта; `about.md` — число UC, команды.
- `bun run graph && bun run docs:gen`; `bun run check`, `CI=true bun test`.

### 4. `dmg-reviewer` (Opus) — тесты модуля `user` целиком (TST-08), критерии 1–10.

## Было → станет

### Домен

| Что | Было | Станет |
|---|---|---|
| State `user` | `name` (мягкий `trimmed`), `nick?`, `timeZone?` (`user.state.ts:42-57`) | + `nameSource?: 'default'\|'given'`, + `directChannel?: 'open'\|'blocked'` |
| Правило имени | нет | схема `UserName`, `USER_NAME_DEFAULT` |
| `UserErrors` | `NOT_FOUND`, `TELEGRAM_ID_TAKEN` | без изменений |
| `UserAr.create` | `name: string` обрезается (`user.ar.ts:66-78`) | `name?` (сырое); правило имени, `nameSource`; `directChannel: 'open'` |
| Мутации Ar | `addRole`, `removeRole`, `joinCommunity`, `leaveCommunity` | + `rename`, `setTimeZone`, `syncNick`, `setDirectChannel` |
| Вопросы Ar | `hasRole`, `isAdmin`, … | + `isNameDefault`, `isDirectChannelReachable` |
| `registerGuest` (вход) | `name` обязателен (`register-guest.uc.ts:26`) | `name?` (сырой) |
| UC модуля | 10 | 14 |
| Policy | `canRegisterGuest`, `canManageRoles` | без изменений |

### Прикладной слой

| Что | Было | Станет |
|---|---|---|
| Реализации UC | 10 (`user.module.ts:26-41`) | 14 |
| `RegisterGuestUc.execute` | `UserAr.create({ uuid, name, telegramId, nick })` | `name` — сырой |
| Репозиторий и порты | — | без изменений |
| `about.md` | «10 UC» | «14 UC», новые команды |

### Тесты (судьба целиком)

| Файл | Судьба | Что защищает |
|---|---|---|
| `user.ar.test.ts` | дополнить | проводка правила в Ar, не само правило |
| `user.state.test.ts` | дополнить | мягкий state; новые поля необязательны |
| `user.marks.test.ts` | дополнить | D-124 для новых полей и входов |
| `user.module.test.ts` (платформа) | переписать список | состав 14 UC |
| `user.policy.test.ts`, `user.rules.test.ts`, `user.community.ar.test.ts`, `user.school-roles.test.ts` | без изменений | права, `telegramIdFree`, сообщество, роли |
| `register-guest.uc.test.ts` | дополнить | прежние кейсы + проводка имени и признака |
| прочие UC-тесты, `user.module.test.ts` (backend) | без изменений | smoke registerGuest → getUser → addRole → listUsers |
| `user.json-repo.test.ts` | дополнить | чтение с новыми полями и без |
| новые | `user-name.test.ts`, 4 UC-теста | шаг 1 |

Удалений нет. `user.ar.test.ts:49` («name и nick обрезаются») остаётся как снимок `create`.

## Сохраняемое поведение

- Права `registerGuest`: администратор; отказ — «Только администратор может регистрировать гостей» (`user.policy.ts:14`). `USER_TELEGRAM_ID_TAKEN` с payload `telegramId` (`user.rules.ts:15-27`).
- Записи без `nameSource` и `directChannel` читаются без миграции; капсула `runners/u7-bot/tests/data-capsule.test.ts` зелёная.
- Пустой ник при регистрации не пишется (`user.ar.ts:67-76`).
- Регистрация через бот: «друг» создаётся как раньше (Р-17).
- Событий у `user` нет и не появляется.
- Вне модуля состав `user` не закреплён: `u7-app.oplog.test.ts:413-414` — `toContain`; `open-school.app.test.ts:6`, `scripts/open-school.graph.test.ts` — модуль и `getUsersByIds`.

## Внешние зависимости

- Чужие Def не вызываются; `dependsOn` пуст (`user.module.ts:22`); `TimeZoneVo` — `@u7-scl/kernel`.
- Потребители контракта (в Ф1 только объявляются): Ф4 (`isDirectChannelReachable`), Ф5 (`registerGuest`, `syncNick`, `setDirectChannel` от `UserCaller`; проверка заявки в группу студентов), Ф7 (`UserName`, `USER_NAME_DEFAULT`), Ф8 (форма имени — замечание схемы у поля, `isNameDefault`).

## Открытые вопросы — решены

1. **Имя из Telegram 61–64 символа** (Telegram допускает 64): непригодное → «Без имени», обрезки нет (orchestrator, тактика). Случай редкий, имя правится в профиле; правило одно для регистрации, правки и миграции.
2. **Для Ф5:** `my_chat_member` (блокировка) от человека, которого нет в `users`, — игнорировать; регистрация — только при личном обращении (решение 13 spec). Передаётся в бриф `runner-identity.md`.
3. **Класс или схема для правила имени; регистрация из групп** — решение 13 spec (Нурболат).

## Риски

- `directChannel` и `nameSource` видны любому читателю `getUser`/`getUsersByIds` — учтённый долг «урезанный вид без `telegramId`» (spec «За рамками», запись в Ф12).
- Ф5 не вызывает `syncNick` и `setDirectChannel` без расхождения (Р-2).
- Параллельная запись той же записи → `VERSION_CONFLICT`; раннер должен переживать (Ф5).
- Соседний трек `test-audit-u7` `platform/domain/src/user` не трогает; `docs/state` при конфликте — перегенерировать.
- Временный мост до Ф5 и Ф7 (Р-17) — внутри трека, отдельной записи долга не требует.

## Правила (ID `rules.md`)

DOM-01, DOM-02, DOM-04, DOM-10, DOM-11, DOM-13, DOM-14, DOM-15, DOM-17, DOM-20, MAN-01, MAN-02, MAN-03, MAN-09, MAN-10, MAN-11, MAN-16, ERR-01, ERR-02, API-01, API-02, API-05, CODE-01, CODE-02, CODE-04, TST-01, TST-03, TST-04, TST-06, TST-08, TST-09. Проектных ID срез не вводит; решение 13 записывает orchestrator по `process/numbering.md` (Ф12 или раньше).

## Документы

- `backend/user/about.md` — шаг 3; `docs/state/**` — регенерация (шаг 3).
- `docs/decisions.md:121`, `CHANGELOG.md` — Ф12 (`documentarian`).

## Критерии приёмки

Поведение проверяется на одном уровне; UC — только проводку.

1. **Правило имени** — `user-name.test.ts`: чистка, пригодность, границы 2/60, `fxgpp` пригодно. Больше нигде.
2. **Регистрация** (UC): пригодное → без `nameSource`; непригодное, пустое, нет → «Без имени» + `'default'`; `directChannel: 'open'`; прежние кейсы зелёные.
3. **Правка имени** (Ar — ветки, UC — проводка): `'given'`; непригодное — `INPUT_VALIDATION`, записи нет; UC меняет только запись субъекта.
4. **`setTimeZone`, `syncNick`, `setDirectChannel`** (Ar): запись только при смене, снятие, `version` без изменения не растёт; (UC): сохранено, `INPUT_VALIDATION`, `USER_NOT_FOUND`.
5. **Старые записи читаются:** `user.state.test.ts`, `user.json-repo.test.ts`, `data-capsule.test.ts`.
6. **Состав:** `user.module.test.ts` — 14 UC; `docs:gen --check` проходит.
7. **Policy, ошибки и раннер не тронуты:** `git diff --stat -- platform/domain/src/user/user/user.policy.ts platform/domain/src/user/user/user.errors.ts runners` пуст; `telegram-guests*.test.ts` зелёные без правок.
8. **Второй копии правила нет:**
   - `grep -rniE "3164|115F|1160|FFA0|\\\\p\{(L|Cc|Cf)\}" platform backend runners frontend scripts --include=*.ts` — только `user-name.ts` и `user-name.test.ts`;
   - литерал `'Без имени'` как значение состояния — только в `user-name.ts` (метки примеров UI не в счёт).
9. **`bun run check` зелёный; `CI=true bun test`** против базовой линии (7118 pass, 558 файлов): рост — только новым поведением.
10. Тесты модуля `user` пересмотрены ревьюером целиком (TST-08).

## Отчёты

### `dmg-test-designer`, первый Red (до решения 13)

Файлы: новые `user-name.test.ts`, `rename-user.uc.test.ts`, `set-time-zone.uc.test.ts`, `sync-nick.uc.test.ts`, `set-direct-channel.uc.test.ts`; дополнены `user.state.test.ts`, `user.ar.test.ts`, `user.marks.test.ts`, `user.module.test.ts`, `register-guest.uc.test.ts`, `user.json-repo.test.ts`, помощник `user-uc.fixture.ts` (`selfCaller`, `seedSelf`). Итог: `platform/domain/src/user` 45 pass / 7 fail, `backend/user/src` 66 pass / 6 fail; красные — по отсутствующим модулям и по утверждению (состав, новые поля state, json-repo). Удалений и дублей вне границ нет. Сигнатуры Ar выбраны тестами: `rename(…, at)`, `setTimeZone(TimeZoneVo | undefined, at)`, `syncNick(string | undefined, at)`, `setDirectChannel('open' | 'blocked', at)`. Проверка значений констант пропущена как тавтология (TST-09). После решения 13 тесты переписываются под схему `UserName`, без `NAME_INVALID`, `origin`, `never`.

### `dmg-domain-author`, первый Green — остановлен orchestrator

Остановлен на середине (решение 13 поменяло контракт); незакоммиченные правки домена (класс `UserNameVo`, `user-name.const.ts`, `user-name.types.ts`, `NAME_INVALID` в `user.errors.ts`, `origin`) переделываются по пересмотренному брифу.

### `dmg-domain-author`, Green по пересмотренному брифу (Opus)

Схема `UserName` и `USER_NAME_DEFAULT` в `user-name.ts`; state — `nameSource`, `directChannel` (`open | blocked`); Ar — `create` через `safeParse`, всегда `open`; мутации `rename`, `setTimeZone`, `syncNick`, `setDirectChannel` (`Result<void, never>`, без изменения — без смены версии), вопросы `isNameDefault`, `isDirectChannelReachable`; четыре Def (`callers: ['user']`, `allowAll`, `errors: [NOT_FOUND]`), 14 UC, `contract.ts`. `user.errors.ts` совпадает с HEAD. Отклонения: Def написаны вручную (генератор отказывает — тест прикладного слоя уже есть); вход `setDirectChannel` — ссылкой на `UserDirectChannelName` state (D-39). Ловушка: инструменты раскрывают `\uXXXX` в параметре в реальные символы — проверять байты `user-name.ts`.

### `dmg-api-author`, Green (Sonnet)

Четыре реализации UC, карта 14 UC, `about.md`, регенерация `docs/state`. Отклонение от API-01: `if (user.version !== user.storedVersion) uow.register(…)` — UoW пишет и неизменённый Ar (`dmg-core` 0.18.0, открытый вопрос DISC-24 пакета); принято ревьюером как технический порог. `check` зелёный, 7224 теста.

### `dmg-data-keeper` (Sonnet)

Миграция не нужна: новые поля необязательны, `name` мягкий, единственный читатель — `UserJsonRepo`. R1 (средний): при откате старый код отбросит новые поля при следующей записи пользователя — `bun run backup` перед выкаткой, откат не чинить руками. R2–R5 — низкие (косметика после отката, мусорные имена до Ф7, неизвестный признак у старых записей — по замыслу).

### `dmg-reviewer` (Opus, high)

`error` нет. Принято orchestrator:
- warn: `about.md` — `INPUT_VALIDATION_ERROR` → `INPUT_VALIDATION` (исправлено orchestrator); литерал «Без имени» в `rename-user.uc.test.ts` (критерий 8); дубли уровней и тесты приёма/отказа picklist (`user.ar.test.ts`, `register-guest.uc.test.ts`, `user.state.test.ts`, `set-direct-channel.uc.test.ts`, `user.json-repo.test.ts`, старые `user.state.test.ts:46-57`, `remove-role-from-user.uc.test.ts:42`) — удаляются `dmg-test-designer`; причина — бриф требовал проверки на двух уровнях, вопреки `testing.md` §3 пакета;
- info: «меняется только запись субъекта» ×4, `Mars/Base`, `blocked → open`, граница 2/1 и «не строка» в `user-name.test.ts`, строки перечислений в `user.marks.test.ts` — удаляются; CODE-04 — комментарий над `if` со ссылкой на API-01 и DISC-24 (автор);
- info, не берём: результат `Result<void, never>` метода Ar не проверяется в UC — ошибки у этих методов нет по построению; `isNameDefault`/`isDirectChannelReachable` без потребителей — пишутся заранее для Ф4, Ф5, Ф8 (Р-10); экспорт `UserNameSourceName` — мелочь;
- info → Ф5 (бриф `runner-identity.md`): `syncNick` и `setDirectChannel` — факты Telegram, а не выбор человека: `visible: true` им не давать; при включении делегирования — `personal: true` или `system` (MAN-11).
- Дубль вне брифа (в модуле `user`, TST-08): `join-community.uc.test.ts:46,72`, `leave-community.uc.test.ts:45,70`, `user.community.ar.test.ts:14-26` — удаляются отдельным коммитом.
- Сомнение → хвосты трека: брифы тестов строить от таблицы пирамиды `testing.md` §3 (у поведения один уровень-владелец) — строка в шаблоне брифа `process/agents.md` §5.
