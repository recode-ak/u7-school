# Бриф среза: user/user-name

Фаза 1 трека `my-profile_20261209`, домен `user`. Черновик — `dmg-tech-lead` (Sonnet, high; 212k токенов, 66 вызовов, 8,5 мин); orchestrator сверил утверждения о коде (`user.state.ts:55-56` — `timeZone` есть, `user.errors.ts:9` — группа `USER`, `user.ar.ts:34` — `UserView = UserState`) и решил открытые вопросы (в конце). Ссылки `файл:строка` — на состояние worktree `my-profile` до среза (`3f105c41e`).

## Расхождения spec и плана с кодом

Внесены в spec и план orchestrator-ом.

1. **Код ошибки.** Группа ошибок — `ErrorDef.define('USER', …)` (`platform/domain/src/user/user/user.errors.ts:9`): ключ `UserErrors.NAME_INVALID`, код — `USER_NAME_INVALID` (ERR-04). В `catches` Ф8 — ссылка `UserErrors.NAME_INVALID`.
2. **Grep приёмки Ф1** не ловил U+115F, U+1160, U+FFA0, не смотрел `scripts/` (скрипт Ф7) и находил тест VO. Новая формулировка — критерий 8.
3. **`timeZone` уже в state** (`user.state.ts:55-56`, `TimeZoneVo`): ФР-5 — только UC и метод Ar. Строка `docs/decisions.md:121` («задел, UC и экрана нет») устареет — правка в Ф12 (`documentarian`).
4. **`UserView = UserState`** (`user.ar.ts:34`): новые поля во view попадают сами. Метод Ar `nick()` не нужен (DOM-04: геттер на поле запрещён) — раннер читает `known.user.view().nick`.
5. **Тесты состава:** список UC — `platform/domain/src/user/user.module.test.ts:6-23`; `backend/user/src/user.module.test.ts` состав не закрепляет; `open-school.app.test.ts` и `u7-app.oplog.test.ts` в Ф1 не меняются (Р-5).
6. **Имя UC смены признака** — `setDirectChannel`.
7. **Имя VO** — `UserNameVo` (`naming.md` §1, как `TimeZoneVo`); брифы Ф7–Ф8 — с этим именем.
8. **«fxgpp», «1_c00l»** правило «≥ 2 букв» пропускает: это примеры для текста просьбы (решение 2 spec), тесты не считают их непригодными.

## Границы

**Домен** (`platform/domain/src/user`, страница — [docs/state/open-school/user/](../../../../docs/state/open-school/user/index.md)):
- `user/user.state.ts`, `user/user.ar.ts`, `user/user.errors.ts`, `user/user.fixture.ts`;
- новые `user/user-name.ts`, `user/user-name.const.ts`, `user/user-name.types.ts`;
- новые UC `user/uc/rename-user.uc.ts`, `set-time-zone.uc.ts`, `sync-nick.uc.ts`, `set-direct-channel.uc.ts`; правка `uc/register-guest.uc.ts`;
- `user.module.ts`, `contract.ts`.

**Прикладной слой** (`backend/user/src`):
- четыре новые реализации `user/uc/*.uc.ts` (пара путей домену, MAN-10), правка `user/uc/register-guest.uc.ts`;
- `user.module.ts` (карта), `user/uc/user-uc.fixture.ts`;
- документ модуля `backend/user/about.md`.

**Сгенерированное:** `docs/state/open-school/user/*`, `docs/state/index.md` — `bun run graph && bun run docs:gen` (в `check` входит `docs:gen --check`).

**Не трогать:** `user.policy.ts` (Р-1, Р-8); `runners/**` (Ф5); `platform/ui`, `frontend/**` (Ф8+); `data/**`; `dmg-core`, `dmg-ui`; `backend/user/src/infra/user.json-repo.ts` (код не меняется, только контрактный тест на новые поля).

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

**Р-3. Источник регистрации.** Новый необязательный вход `registerGuest.origin: 'direct' | 'group'`. Отображение — в `UserAr.create`: `direct` → `directChannel: 'open'`, `group` → `'never'`, нет `origin` → поля нет (неизвестно). Правило ФР-14 принадлежит домену, а не раннеру.

**Р-4. `nameSource` при регистрации.** Пригодное имя из Telegram → поле `nameSource` не пишется («нет поля — не временное», как у существующих записей). Непригодное, пустое или отсутствующее → `USER_NAME_DEFAULT` + `nameSource: 'default'`. `'given'` ставит только `renameUser`; значение `'telegram'` не заводим. Существующий снимок `create` (`user.ar.test.ts:14-24`) остаётся верным.

**Р-5. Поле входа `registerGuest` остаётся `name`** — необязательный сырой текст: `v.optional(v.pipe(v.string(), v.description(…)))`, схему `UserState.entries.name` не используем. Раннер (`telegram-guests.ts:172`), тест oplog (`u7-app.oplog.test.ts:254-256,464`) и путь `name` в `user.marks.test.ts:34-37` не меняются.

**Р-6. VO `UserNameVo`.**
- `user-name.const.ts` — `USER_NAME_DEFAULT = 'Без имени'`, `USER_NAME_MIN_LETTERS = 2`, `USER_NAME_MAX_LENGTH = 60`, `USER_NAME_REASONS = ['too_short', 'too_long']`; ничего не импортирует из `user.errors.ts` (цикла нет: ошибка берёт причины из const).
- `user-name.types.ts` — `UserNameReason`; `user-name.ts` — класс.
- API: `UserNameVo.parse(raw: string): Result<UserNameVo, UserNameReason>`; значение — `value`; исключений нет (ERR-01); в ошибку агрегата причина превращается в Ar (`rename`).
- Чистка: удалить `\p{Cf}`, U+3164, U+115F, U+1160, U+FFA0 и `\p{Cc}`, кроме пробельных (U+0009–U+000D, U+0085) — они становятся пробелом («Мария\nИванова» не склеивается); затем схлопнуть пробелы, обрезать края. Пунктуацию, `\p{M}` и регистр не трогаем.
- Пригодно: после чистки ≥ 2 `\p{L}` и ≤ 60 символов по code points (`[...s].length`).
- Порядок проверок: `too_short`, затем `too_long` (сто цифр — `too_short`, сто букв — `too_long`); порядок закрепляет тест.
- Правило — только в VO; Ar и UC его не дублируют (DOM-19, API-01).
- Место — рядом с агрегатом; если `arch:check` откажет — `platform/domain/src/user/shared/user-name.ts` (`naming.md` §2).
- Экспорт через `contract.ts`: `UserNameVo`, `USER_NAME_DEFAULT`, `type UserNameReason` (нужны Ф7 и Ф8). `index.ts` не расширять.

**Р-7. Ошибка.** `NAME_INVALID` в `UserErrors`: `kind: 'validation'` (как `INVALID_PARTICIPANTS`, `review-campaign.errors.ts:27`), payload `{ reason: F.picklist(['too_short','too_long'], …) }` с `description` (MAN-02). `label` короткое и нейтральное («Имя не подходит»), без текстов экрана (ERR-05). Пределы («хотя бы 2 буквы, не больше 60 знаков») — в `F.meaning` поля `name` UC `renameUser` (D-119, DOM-20; образец — `review.state.ts:15-17`); пример поля — «Марина Иванова».

**Р-8. Policy.** `user.policy.ts` и `user.policy.test.ts` не меняются.

**Р-9. «Без имени».** Константа одна — `USER_NAME_DEFAULT` в `user-name.const.ts`; читают `UserAr.create` и (Ф7) скрипт. 13 меток примеров UI `label: 'Без имени'` (`platform/ui/…`, например `home-menu.screen.ts:93`) — названия примеров, не копия константы.

**Р-10. Вопросы Ar** (boolean без `Result`, DOM-02): `isNameDefault()` (`nameSource === 'default'`, для Ф8); `isDirectChannelReachable()` — `blocked`, `never` → false, `open` и нет поля → true (правило ФР-14; нужен Ф4 и Ф10, пишется здесь: владелец признака — `user`).

**Р-11. Выходы и `visible`.** `renameUser`, `setTimeZone` возвращают `UserView`; `syncNick`, `setDirectChannel` — `v.object({})` (прецедент `joinCommunity`). `visible: true` не ставим — это Ф8 (UI-11).

**Р-12. `setTimeZone`.** Вход `{ timeZone: UserState.entries.timeZone }` (необязательное, нет — сброс; не копия схемы, D-39). `TimeZoneVo` приводит регистр. Неизвестная зона — `INPUT_VALIDATION` схемы. Сброс убирает ключ из состояния, `undefined` не пишется.

**Р-13. `syncNick`.** Вход `{ nick?: string }`. Ar обрезает; пустая строка или нет поля — снять ник; равно текущему — без записи. Сравнение точное (смену регистра пишем).

**Р-14. `renameUser`.** Ar `rename(raw, at)` разбирает через VO. Успех — очищенное `name`, `nameSource: 'given'`. Ошибка — `USER_NAME_INVALID` с причиной, состояние не меняется. Без изменения — только если имя то же и `nameSource` уже `'given'`; запись без `nameSource` с тем же именем получает `'given'`.

**Р-15. `setDirectChannel`.** Вход — подмножество `F.picklist(['open','blocked'])`: `'never'` ставит только регистрация, вернуться в него нельзя. State хранит все три значения.

**Р-16. State.** Новые `nameSource: v.optional(F.picklist(['default','given'], …))`, `directChannel: v.optional(F.picklist(['open','blocked','never'], …))` с `description` (смысл — ФР-14). `name` остаётся `trimmed()` (`user.state.ts:44`): записи с «.» читаются. Меток `F.sensitive` на новых полях нет (D-124). Откат кода безопасен: старый код отбросит новые поля при следующей записи; признак пересобирается (`open` — при первом обращении).

**Р-17. Мост: раннер в Ф1 не меняется, `check` зелёный.**
- `telegram-guests.ts:152` по-прежнему подставляет «друг», `:172` передаёт `name: sender.name`; `origin` не передаётся — типы сходятся.
- «друг» — пригодное имя: запись создаётся с `name: 'друг'` без `nameSource` и `directChannel`. Тесты `telegram-guests.test.ts:95-108`, `telegram-guests.community.test.ts:174-185` зелёные без правок; `git diff --stat runners` пуст.
- В Ф5: `TELEGRAM_GUEST_DEFAULT_NAME` и подстановка (`telegram-guests.ts:152`, `open-school-bot.const.ts:52`) удаляются, тесты `:104` и `:184` переписываются («Без имени» + `'default'`), `GuestSender.name` → `first_name?`, добавляется `origin`; `u7-app.oplog.test.ts` получает операции `syncNick` и `setDirectChannel`. «друг» в существующих записях → «Без имени» — Ф7.
- Ветка не выкатывается без Ф5 и Ф8: «Привет, Без имени» до Ф8 к людям не выходит.

**Р-18. Заготовки.** Файлы UC — `bun run gen uc user.user <имя> --write` (сначала dry-run); авторы заполняют `label`, `description`, схемы, `errors`.

## Шаги

### 1. `dmg-test-designer` (Sonnet) — Red

Тесты пишутся по контракту брифа и должны падать; в отчёте отметить, какие красные по отсутствующему импорту, какие по утверждению.

Домен (`platform/domain/src/user`):
- `user/user-name.test.ts` — **единственное место правила имени**:
  - чистка: `\u0007` (Cc), U+200B и U+202E (Cf), U+3164, U+115F, U+1160, U+FFA0, `\t` и `\n` как пробел, схлопывание пробелов, обрезка;
  - пригодно: «Ли», «Марина», «Анна-Мария», «О'Нил», «fxgpp»;
  - непригодно (`too_short`): «.», «», «   », «Л», «А1», только невидимые символы;
  - границы: 60 — пригодно, 61 — `too_long`; 60 букв с невидимыми — пригодно (длина после чистки); сто цифр — `too_short`, сто букв — `too_long`.
- `user/user.state.test.ts` (дополнить): запись без `nameSource` и `directChannel` читается, ключей в выходе нет; значения принимаются, чужие — отклоняются; `name: '.'` читается.
- `user/user.ar.test.ts` (дополнить, **без повтора таблицы правила** — по одному представителю):
  - `create`: пригодное сырое имя → очищенное, без `nameSource`; непригодное, `undefined`, пустое → «Без имени» + `'default'`; `origin` `direct` → `open`, `group` → `never`, нет → ключа нет;
  - `rename`: успех (имя, `'given'`, `version`+1, `updatedAt`); `USER_NAME_INVALID` с обеими причинами, состояние не изменилось; то же имя при `'given'` — без изменений; то же имя без `nameSource` — `'given'` проставлен;
  - `setTimeZone`: задать; то же — без изменений; сбросить; сброс без поля — без изменений;
  - `syncNick`: расхождение — запись; то же — без изменений; снять; пустая строка = снять; обрезка;
  - `setDirectChannel`: смена; то же — без изменений; из неизвестного; из `never` в `open`;
  - `isNameDefault`, `isDirectChannelReachable` — таблицей по всем значениям.
- `user/user.marks.test.ts` (дополнить): `nameSource`, `directChannel`, входы `renameUser.name`, `setTimeZone.timeZone`, `syncNick.nick`, `setDirectChannel.directChannel` — без меток чувствительности; `USER_NAME_INVALID` — префикс и `kind` (TST-03).
- `user.module.test.ts`: заголовок и список — **14 UC**: …`removeRoleFromUser`, `renameUser`, `setDirectChannel`, `setTimeZone`, `syncNick`.

Прикладной слой (`backend/user/src`):
- `user/uc/user-uc.fixture.ts`: помощник субъекта «сам человек» (`UserCaller` над `UserAr.restore(state)` и сид той же записи в репозиторий).
- `user/uc/register-guest.uc.test.ts` (дополнить): сырое пригодное имя, непригодное, нет имени (`nameSource`); `origin` → `directChannel`; прежние кейсы (админ, пустой ник, `ACCESS_DENIED`, `USER_TELEGRAM_ID_TAKEN`) остаются.
- Новые `rename-user.uc.test.ts`, `set-time-zone.uc.test.ts`, `sync-nick.uc.test.ts`, `set-direct-channel.uc.test.ts` — по одному набору: успех (запись сохранена, `view`); отказ (`USER_NAME_INVALID` с `reason`; схема `setTimeZone`/`setDirectChannel` отклоняет неверное — `INPUT_VALIDATION`); без изменения — записи нет (`env.users.saved` пуст); меняется только запись субъекта (две записи, чужая цела); субъекта нет — `USER_NOT_FOUND`. Правило имени и `callers` (поведение фреймворка) здесь не проверяются (TST-09).
- `infra/user.json-repo.test.ts` (дополнить, 1–2 теста): запись с `nameSource`/`directChannel` сохраняется и читается; без них — читается, ключей нет.

### 2. `dmg-domain-author` (Opus) — Green, домен

- Константы, типы, `UserNameVo` (Р-6); state — два поля (Р-16); ошибка `USER_NAME_INVALID` (Р-7).
- Агрегат: `create` (сырое имя, `origin`), `rename`, `setTimeZone`, `syncNick`, `setDirectChannel`, `isNameDefault`, `isDirectChannelReachable`; тип `CreateUser` — `name?: string`, `origin?`.
- Def: четыре новых UC, правка `RegisterGuestUcDef`.
- `user.module.ts` (`useCases`), `contract.ts` (Def, VO, константа, тип причины).
- `bun run arch:check` до отчёта (место `user-name.ts`).

### 3. `dmg-api-author` (Sonnet) — Green, прикладной слой

- Четыре реализации по образцу `add-role-to-user.uc.ts`: `load` — `this.subject(caller).uuid` → `users.findById` или `USER_NOT_FOUND`; `execute` — метод Ar → `uow.register`; `if` в UC нет (API-01).
- `register-guest.uc.ts`: `name`, `origin` → `UserAr.create`.
- `user.module.ts` — карта; `about.md` — число UC, команды.
- `bun run graph && bun run docs:gen`; `bun run check`, `CI=true bun test`.

### 4. `dmg-reviewer` (Opus) — тесты модуля `user` целиком (TST-08), критерии 1–10.

## Было → станет

### Домен

| Что | Было | Станет |
|---|---|---|
| State `user` | `name` (мягкий `trimmed`), `nick?`, `timeZone?` (`user.state.ts:42-57`) | + `nameSource?: 'default'\|'given'`, + `directChannel?: 'open'\|'blocked'\|'never'` |
| VO | нет | `UserNameVo` (`parse`, `value`), `USER_NAME_DEFAULT`, `UserNameReason` |
| `UserErrors` | `NOT_FOUND`, `TELEGRAM_ID_TAKEN` | + `NAME_INVALID` (`USER_NAME_INVALID`, `validation`, `{reason}`) |
| `UserAr.create` | `name: string` обрезается (`user.ar.ts:66-78`) | `name?` (сырое), `origin?`; правило имени, `nameSource`, `directChannel` — внутри |
| Мутации Ar | `addRole`, `removeRole`, `joinCommunity`, `leaveCommunity` | + `rename`, `setTimeZone`, `syncNick`, `setDirectChannel` |
| Вопросы Ar | `hasRole`, `isAdmin`, … | + `isNameDefault`, `isDirectChannelReachable` |
| `registerGuest` (вход) | `name` обязателен (`register-guest.uc.ts:26`) | `name?` (сырой), `origin?: 'direct'\|'group'` |
| UC модуля | 10 | 14 |
| Policy | `canRegisterGuest`, `canManageRoles` | без изменений |

### Прикладной слой

| Что | Было | Станет |
|---|---|---|
| Реализации UC | 10 (`user.module.ts:26-41`) | 14 |
| `RegisterGuestUc.execute` | `UserAr.create({ uuid, name, telegramId, nick })` | + `origin`; `name` — сырой |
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
| `register-guest.uc.test.ts` | дополнить | прежние кейсы + проводка имени и источника |
| прочие UC-тесты, `user.module.test.ts` (backend) | без изменений | smoke registerGuest → getUser → addRole → listUsers |
| `user.json-repo.test.ts` | дополнить | чтение с новыми полями и без |
| новые | `user-name.test.ts`, 4 UC-теста | шаг 1 |

Удалений нет. `user.ar.test.ts:49` («name и nick обрезаются») остаётся как снимок `create`, таблицу чистки там не повторять.

## Сохраняемое поведение

- Права `registerGuest`: администратор; отказ — «Только администратор может регистрировать гостей» (`user.policy.ts:14`). `USER_TELEGRAM_ID_TAKEN` с payload `telegramId` (`user.rules.ts:15-27`).
- Записи без `nameSource` и `directChannel` читаются без миграции; капсула `runners/u7-bot/tests/data-capsule.test.ts` зелёная.
- Пустой ник при регистрации не пишется (`user.ar.ts:67-76`).
- Регистрация через бот: «друг» создаётся как раньше (Р-17).
- Событий у `user` нет и не появляется.
- Вне модуля состав `user` не закреплён: `u7-app.oplog.test.ts:413-414` — `toContain`; `open-school.app.test.ts:6`, `scripts/open-school.graph.test.ts` — модуль и `getUsersByIds`.

## Внешние зависимости

- Чужие Def не вызываются; `dependsOn` пуст (`user.module.ts:22`); `TimeZoneVo` — `@u7-scl/kernel`.
- Потребители контракта (в Ф1 только объявляются): Ф4 (`isDirectChannelReachable`), Ф5 (`registerGuest`, `syncNick`, `setDirectChannel` от `UserCaller`), Ф7 (`UserNameVo`, `USER_NAME_DEFAULT`), Ф8 (`UserErrors.NAME_INVALID`, `isNameDefault`).

## Открытые вопросы — решены orchestrator (тактика)

1. **Имя из Telegram 61–64 символа** (Telegram допускает 64): по spec непригодное → «Без имени»; обрезку до 60 не делаем. Случай редкий, имя правится в профиле; правило одно для регистрации, правки и миграции (решение 1 spec).
2. **Для Ф5:** `my_chat_member` (блокировка) от человека, которого нет в `users`, — игнорировать; при первом личном обращении регистрация поставит `open` (`origin: 'direct'`). Передаётся в бриф `runner-identity.md`.

## Риски

- `directChannel` и `nameSource` видны любому читателю `getUser`/`getUsersByIds` — учтённый долг «урезанный вид без `telegramId`» (spec «За рамками», запись в Ф12).
- Ф5 не вызывает `syncNick` и `setDirectChannel` без расхождения (Р-2).
- Параллельная запись той же записи → `VERSION_CONFLICT`; раннер должен переживать (Ф5).
- Соседний трек `test-audit-u7` `platform/domain/src/user` не трогает; `docs/state` при конфликте — перегенерировать.
- Временный мост «друг» без `nameSource` до Ф5 и Ф7 (Р-17) — внутри трека, отдельной записи долга не требует.

## Правила (ID `rules.md`)

DOM-01, DOM-02, DOM-04, DOM-10, DOM-11, DOM-13, DOM-14, DOM-15, DOM-17, DOM-19, DOM-20, MAN-01, MAN-02, MAN-09, MAN-10, MAN-11, MAN-16, ERR-01, ERR-02, ERR-04, ERR-05, API-01, API-02, API-05, CODE-01, CODE-02, CODE-04, TST-01, TST-03, TST-04, TST-06, TST-08, TST-09. Проектных ID срез не вводит; решение «правило имени, `nameSource`, `directChannel`» записывает orchestrator по `process/numbering.md`.

## Документы

- `backend/user/about.md` — шаг 3; `docs/state/**` — регенерация (шаг 3).
- `docs/decisions.md:121`, `CHANGELOG.md` — Ф12 (`documentarian`).

## Критерии приёмки

Поведение проверяется на одном уровне; UC — только проводку.

1. **Правило имени** — `user-name.test.ts`: чистка, пригодность, границы 2/60, порядок причин, `fxgpp` пригодно. Больше нигде.
2. **Регистрация** (UC): пригодное → без `nameSource`; непригодное, пустое, нет → «Без имени» + `'default'`; `origin` → `directChannel`; нет `origin` → поля нет; прежние кейсы зелёные.
3. **Правка имени** (Ar — ветки, UC — проводка): `'given'`, `USER_NAME_INVALID` с причиной, при ошибке состояние цело; UC меняет только запись субъекта.
4. **`setTimeZone`, `syncNick`, `setDirectChannel`** (Ar): запись только при смене, снятие, `version` без изменения не растёт; (UC): сохранено, `INPUT_VALIDATION`, `USER_NOT_FOUND`.
5. **Старые записи читаются:** `user.state.test.ts`, `user.json-repo.test.ts`, `data-capsule.test.ts`.
6. **Состав:** `user.module.test.ts` — 14 UC; `docs:gen --check` проходит.
7. **Policy и раннер не тронуты:** `git diff --stat -- platform/domain/src/user/user/user.policy.ts runners` пуст; `telegram-guests*.test.ts` зелёные без правок.
8. **Второй копии правила нет:**
   - `grep -rniE "3164|115F|1160|FFA0|\\\\p\{(L|Cc|Cf)\}" platform backend runners frontend scripts --include=*.ts` — только `user-name.ts` и `user-name.test.ts`;
   - литерал `'Без имени'` как значение состояния — только в `user-name.const.ts` (метки примеров UI не в счёт);
   - `USER_NAME_MAX_LENGTH`, `USER_NAME_MIN_LETTERS` — только в VO.
9. **`bun run check` зелёный; `CI=true bun test`** против базовой линии (7118 pass, 558 файлов): рост — только новым поведением.
10. Тесты модуля `user` пересмотрены ревьюером целиком (TST-08).

## Отчёты
