# Бриф среза: messages/message

Фаза 4 трека `my-profile_20261209`, новый модуль `messages` (`dependsOn: user`), режим «Стандарт». Черновик — `dmg-tech-lead`. Ссылки `файл:строка` — на HEAD `8bc990eff`. Файлы я не правил, `gen` не запускал (dry-run классификатор отклонил) — команды ниже взяты из `node_modules/dmg-core/docs/reference/gen.md`.

Решение по уровням тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3). Не тестируем:
- приём и отказ picklist и `F.uuid`;
- свойства Def (`visible`, `callers`, `type`, состав `errors`/`emits`/`calls`);
- пустой вход на `map`/`filter` (§ 5.1);
- состав модуля и приложения: его держат `docs/state` (DOC-11) и `arch:check` (решение Нурболата Q-6).

Ссылки «Р-N брифа» и «Q-N» в коде и тестах запрещены (CODE-04): на spec ссылаются по смыслу, например «решение 12 spec трека `my-profile`».

## Расхождения spec и плана с кодом

Идут в spec и план до Red (вносит orchestrator).

1. **Сборка в плане — это два файла.**
   - `runners/assembly/src/u7-app.ts`: импорт `createMessagesModule`/`MessageJsonRepo`, репозиторий в `new U7App` рядом с `reviews: reviewRepo` (`:154`), поле `readonly messages: MessageRepo` в типе `repos` метода `dmgApp` (`:283`), фабрика `ModuleFactory` рядом с `WishModuleDef` (`:351`), комментарий метода (`:270-272`).
   - `runners/assembly/src/data-layout.ts`: `MessagesModuleDef` в `DATA_MODULES` (`:10-18`) и `message: 'messages/messages.json'` в `DATA_FILES` (`:25-42`).
   - `gen module` печатает «Вставь вручную в `runners/assembly/src/app.ts`». Такого файла нет, правим `u7-app.ts` руками.
   - `runners/assembly/package.json` генератор правит сам (`@u7-scl/be-messages: workspace:*`); `bun install` обновит `bun.lock`.
2. **`open-school.app.test.ts` целиком — тесты состава.**
   - Файл (23 строки) содержит два теста: «состав приложения: входящие модули» и «dependsOn модулей — только входящие; у dossier пуст».
   - Первый упадёт при добавлении `messages`, это перечисление (TST-09). Второй повторяет MAN-15 из `arch:check`; «у dossier пуст» — свойство Def, оно на странице `docs/state/open-school/dossier/index.md`.
   - Решение: удалить файл (Р-12). План говорит «состав приложения (`open-school.app.test.ts`, граф)» — читать как «граф и `docs/state` перегенерированы».
3. **Бэкап `data/messages/` захватывает без правки скрипта.** `scripts/backup.sh:26,51-59` копирует все каталоги `data/` кроме явного `EXCLUDE` (`backup`, `backup-adhoc`, `oplog`, `replay`, `fixtures`, `sources`, `fullstack-js`). `messages` там нет. Правка нужна только в документе: `docs/ops/data.md:11` перечисляет каталоги живых данных — добавить `data/messages/`.
4. **Достижимость адресата читается без нового UC в `user`.**
   - `GetUserUcDef` (`platform/domain/src/user/user/uc/get-user.uc.ts:19`) имеет `callers: ['guest', 'user', 'system']`, то есть доступен фасадом.
   - Выход — `UserView = UserState` (`user.ar.ts:37`), в нём уже есть `directChannel`.
   - `UserAr.readonly(view)` даёт `ReadonlyAr<UserAr>` с вопросом `isDirectChannelReachable()` (`user.ar.ts:146`) — владелец правила `user`, нет поля → достижим. Контракт `user` не меняется.
5. **Текст нельзя класть в payload события.** Решение D-63 (`docs/decisions.md:67`): событие несёт идентификаторы, «снимки ответа и тексты» не кладутся. Поэтому `getMessage` нужен уведомлению, а событие несёт только id (Р-5). Прецедент — `ReviewReceivedNotificationCode`: данные читаются через `read(Def)` от имени адресата (`frontend/peer-review/logic/src/read-scope-reviews/review-received.ncode.ts`).
6. **Генератор создаёт тесты состава и свойств Def.** `gen module` кладёт `platform/domain/src/messages/messages.module.test.ts` и `backend/messages/src/messages.module.test.ts`; `gen aggregate` и `gen uc` — заготовки тестов. Всё, что не из таблицы «Сценарии тестов» ниже, удалить сразу после `gen`.

## Границы

**Домен** — новый `platform/domain/src/messages/` (страница состояния появится после `bun run graph && bun run docs:gen`).
- `messages.module.ts` (`dependsOn: [UserModuleDef]` из `@u7-scl/domain/user/contract`), `contract.ts`, `index.ts`.
- `message/message.ar.ts`, `message.state.ts`, `message.constants.ts`, `message.events.ts`, `message.errors.ts`, `message.policy.ts`, `message.rules.ts`, `message.types.ts` (вид сообщения).
- UC: `message/uc/send-message.uc.ts`, `message/uc/get-message.uc.ts`.
- `platform/domain/src/open-school.app.ts`: `MessagesModuleDef` в `modules` (генератор вставляет по маркеру `// gen:modules`).
- Удалить `platform/domain/src/open-school.app.test.ts` (расхождение 2).

**Прикладной слой** — новый пакет `backend/messages/` (`@u7-scl/be-messages`).
- `src/messages.module.ts` (карта `useCases`, `MessagesDeps = ModuleDeps & { messages: MessageRepo }`, `createMessagesModule`), `src/index.ts`.
- `src/message/message.repo.ts`, `message.repo.fake.ts`, `src/message/uc/send-message.uc.ts`, `get-message.uc.ts`.
- `src/infra/message.json-repo.ts`, `src/infra/index.ts`.
- `package.json`, `tsconfig.json` — от генератора.

**Сборка**
- `runners/assembly/src/u7-app.ts`, `runners/assembly/src/data-layout.ts` (расхождение 1).
- `runners/assembly/package.json` (генератор), `bun.lock`.
- `runners/assembly/tests/u7-app.oplog.test.ts` — сквозной сценарий (Р-11).

**Сгенерированное**: `bun run graph && bun run docs:gen` (`docs/state/open-school/messages/*`, `docs/state/index.md`).

**Документ**: `docs/ops/data.md:11` — добавить `data/messages/` в список живых данных.

**Не трогать**
- `platform/domain/src/user/**`, `backend/user/**`: контракт `user` не меняется; в `git diff --stat` их быть не должно.
- `platform/ui/**`, `frontend/**`, `runners/u7-bot/**`: уведомление, форма и «Профиль» — Ф8–Ф11; признак `directChannel` раннер ведёт в Ф5.
- `data/**`: живые данные не читать и не писать; fixtures и `seed:fixtures` не расширять.
- `dmg-core`, `dmg-ui`, `runners/assembly/src/testing/test-u7-app.ts` (проверка сохранённого через `getMessage`, а не отдельный репозиторий).

## Решения брифа (тактика)

**Р-1. Агрегат `message`, без жизненного цикла.**
- Образец — `review` (`peer-review/review/review.ar.ts`): `AggregateDef` без `statuses`, создаётся и не меняется. Мутаций нет, только `create` (с событием) и `restore`.
- State: `...BaseEntityFields`; `fromUserId: F.uuid`; `toUserId: F.uuid`; `text` (Р-3); `replyTo: v.optional(F.uuid('сообщения, на которое это ответ'))`.
- «Когда» — это `createdAt` из `BaseEntityFields` (DOM-11), отдельного `sentAt` нет.
- `MessageAr.create({ uuid, fromUserId, toUserId, text, replyTo? }, at): Result<MessageAr, never>`; ключ `replyTo` в state не пишется, если ответа нет.
- Вопросы Ar (DOM-02, не геттеры на поле, DOM-04): `isSentBy(userId)`, `isAddressedTo(userId)`. Их потребители — Policy и правило `replyMatches`; отдельных тестов вопросов нет (§ 5.1, проверяются через потребителей).
- Статуса доставки нет: «исход доставки» — долг `dmg-ui` и Ф13.

**Р-2. Отправитель — только субъект.**
- `fromUserId` в реализации UC берётся из `this.subject(caller).uuid`, во входе его нет — подмена невозможна по построению.
- `callers: ['user']`, `policy: allowAll` (право писать — у любого зарегистрированного, spec решение 5; Policy вызывается всегда, не по `caller.kind`).
- Антиспам, жалобы, история — вне трека (spec). Лимита частоты нет — это известный пробел, не решение; он в «Открытых вопросах» не нужен.

**Р-3. Текст.**
- Схема `MessageState.entries.text`, константа `MESSAGE_TEXT_MAX_LENGTH = 1000` в `message.constants.ts`. Минимум — хотя бы один непробельный символ.
- **Рекомендация:** `F.sensitive(v.pipe(v.string(), v.description(…), v.maxLength(MAX, …), v.regex(/\S/, …)))`. Без `transform`: JSON Schema не обрывается (MAN-03) и текст хранится как введён.
- Вариант: `trimmed`-обёртка, как в `user.state.ts:30-40`. Тогда метку и `description` ставят до `transform` и проверяют, что `toJsonSchema` несёт `sensitive`.
- `F.meaning` — без `example` (D-119 запрещает пример у `sensitive`). Метка `F.sensitive`: текст читают обратно (получатель), D-117.
- Лимит 1000 — тактика: ниже 4096 символов Telegram с запасом на шапку «✉️ {имя} ({достижения}) пишет:» и не даёт длинных простыней.
- Тексты проверок у `F.sensitive` показываются нейтральными (`IssueText`, D-124). Форму Ф10 писать с собственным пояснением про лимит, не рассчитывая на текст схемы.
- Вход `sendMessage.text` и выход `getMessage.text` берутся из `MessageState.entries.text` (одно место правды, D-39) — `F.sensitive` приходит сам.

**Р-4. Ошибки** — `ErrorDef.define('MESSAGE', …)`, коды получают префикс `MESSAGE_`:
- `RECIPIENT_UNREACHABLE` (`conflict`; payload `{ toUserId }`). Это ФР-14: «домен отказывает той же причиной, на случай гонки».
- `RECIPIENT_IS_SELF` (`conflict`; payload `{ userId }`) — «писать себе нельзя».
- `REPLY_TARGET_INVALID` (`conflict`; payload `{ replyTo }`) — ответ ссылается на несуществующее, чужое или не от адресата сообщение (Р-7); один код на все три случая, чтобы не быть оракулом существования сообщения.
- `NOT_FOUND` (`not_found`; payload `{ messageId }`) — для `getMessage`.
- Неизвестный адресат — `UserErrors.NOT_FOUND` по ссылке (ERR-03), без перевода.
- Права: чужое сообщение — `ACCESS_DENIED` от Policy.
- Лимит длины — `INPUT_VALIDATION` (фреймворк).

**Р-5. Событие `MessageEvents.sent`**, FQN `messages.message.sent` (MAN-08); `EventDef.define('messages.message', { sent })`.
- Payload: `{ messageId, fromUserId, toUserId }` — только идентификаторы (D-63). Текста и `replyTo` нет; их читают через `getMessage`.
- Публикует `MessageAr.create` (как `ReviewAr.create` с `created`); в Def — `emits: [MessageEvents.sent]`.
- Адресат уведомления (Ф10): `recipients: { from: 'payload', fields: ['toUserId'] }` — поле названо под это.

**Р-6. Def.**
- `SendMessageUcDef`: `type: 'command'`, `aggregate: MessageArDef`, `callers: ['user']`, `policy: allowAll`, `rules: [MessageRules.rules.recipientIsNotSelf, MessageRules.rules.replyMatches, MessageRules.rules.recipientReachable]` (порядок отказов: себе → ответ → блокировка), `calls: [GetUserUcDef]`, вход `{ toUserId: F.uuid(…), text, replyTo?: F.uuid(…) }`, выход `{ messageId: F.uuid(…) }` (текста в ответе нет — ответ не несёт `F.sensitive`), `errors: [UserErrors.NOT_FOUND, RECIPIENT_UNREACHABLE, RECIPIENT_IS_SELF, REPLY_TARGET_INVALID]`, `emits: [MessageEvents.sent]`.
- `GetMessageUcDef`: `type: 'query'`, `callers: ['user']`, `policy: MessagePolicy.rules.isParticipant`, вход `{ messageId }`, выход `MessageView` — `{ messageId, fromUserId, toUserId, text, replyTo?, createdAt }`, без `version` и `updatedAt`, `errors: [MessageErrors.NOT_FOUND]`.
- `visible: true` у обоих НЕ ставим: UI-11 требует вызывающего, его даёт Ф10 (как в Ф3 у `listReviewsAbout`).

**Р-7. `replyTo` проверяется (тактика, дёшево).**
- Правило `replyMatches`: нет `replyTo` — ок; иначе целевое сообщение найдено, `isAddressedTo(senderId)` и `isSentBy(toUserId)`. Иначе — `REPLY_TARGET_INVALID`.
- Это нужно, чтобы цепочка не ссылалась на чужие сообщения и чтобы уведомление не пыталось читать недоступный `replyTo`. Форма Ф10 («↩️ Ответить») всегда передаёт пару корректно, так что штатному пути отказ не мешает.
- Загрузка цели — в `load`: `replyTo === undefined ? undefined : await messages.findById(replyTo)`. Условная загрузка по присутствию входа — не решение о состоянии (прецедент `backend/stream/src/stream/uc/get-stream.uc.ts:86`, `backend/user/src/user/uc/get-telegram-addresses.uc.ts:35`).

**Р-8. Достижимость адресата (ФР-14).** В `fetch` (API-07: вызов чужого модуля только там, после Policy) UC делает `this.call(GetUserUcDef, { uuid: toUserId }, caller, trace)` и в контекст правила кладёт `UserAr.readonly(res.value)`.
- Правило `recipientReachable` (`DomainRuleDef`): `recipient.isDirectChannelReachable() ? ok() : RECIPIENT_UNREACHABLE.err({ toUserId })`.
- `directChannel: 'blocked'` → отказ; `'open'` и нет поля → отправка проходит (правило хранит `user`, тест — `user.ar.test.ts`, Ф1).
- Вариант Б отвергнут: новый UC `isUserReachable` в `user` расширял бы контракт чужого модуля, а `UserView` уже открыт любому (`getUser`, Ф1).
- Правила `recipientIsNotSelf` и `replyMatches` — тоже `DomainRuleDef` (DOM-15: допустимость, не право субъекта; прецедент `recipientAllowed` с `authorId` в контексте).

**Р-9. Policy `isParticipant`.** `Rule.of` с `label` и `denyMessage`: субъект — отправитель или адресат (`message.isSentBy(subject.uuid) || message.isAddressedTo(subject.uuid)`). Контекст — загруженное сообщение. Уведомление читает от имени адресата (Р-5), отправитель — свой экран.

**Р-10. Репозиторий и данные.**
- Порт `MessageRepo = Repository<MessageAr> & { findById(uuid): Promise<MessageAr | undefined> }`, никаких фильтров (истории нет).
- `MessageJsonRepo extends VersionedRepository<MessageAr>` над `JsonFile`, файл `${dbDir}/messages/messages.json` (`DATA_FILES.message`). Образец — `backend/peer-review/src/infra/review.json-repo.ts`.
- `JsonFile` создаёт каталог при записи (`node_modules/dmg-core/src/app/storage/json-file.ts:33`), заранее `mkdir` не нужен.
- Фейк `MessageRepoFake extends MemoryRepo`; в тестах моки — `mock<MessageRepo['findById']>`.

**Р-11. Один сквозной сценарий на уровне сборки — в `u7-app.oplog.test.ts`.**
- Добавить диспатч `SendMessageUcDef` между двумя зарегистрированными пользователями с уникальным текстом и проверить: нет подстроки в JSONL-строках; `input.text === '[redacted]'` (`F.sensitive`, как для `enrollmentKey`, `:453-457`).
- Тест «все операции ok» (`:440-442`) закрепит, что отправка прошла через настоящий фасад `user` и настоящий `MessageJsonRepo`. Каталог `messages/` в `beforeAll` не создаём.
- Отдельного smoke в `u7-app.test.ts` не заводим — тот же сквозной путь покрывает oplog-сценарий (TST-08).

**Р-12. Тест состава приложения удалить** (расхождение 2). `docs/state` и `arch:check` держат список модулей и `dependsOn`.

**Р-13. `contract.ts` — только нужное другим модулям и UI.** Экспорт: `MessagesModuleDef`, `SendMessageUcDef`, `GetMessageUcDef`, `MessageEvents` (подписка уведомления), `MessageErrors` (форма Ф10 ловит `RECIPIENT_UNREACHABLE`), тип `MessageView` с `MessageViewSchema`. `MessageAr`, `MessagePolicy`, `MessageRules`, `MessageState`, константы — в `index.ts` модуля для прикладного слоя. Опасность — повтор ошибки Ф2: новый Def или тип забыт в `contract.ts`, прикладной слой не может импортировать.

**Р-14. Заготовки — генератором** (сначала dry-run, потом `--write`):
```
bun run gen module messages
bun run gen aggregate messages.message
bun run gen uc messages.message send-message
bun run gen uc messages.message get-message
bun install   # после gen module: workspace-ссылка и bun.lock
```
- Правка руками после `gen`: `u7-app.ts`, `data-layout.ts` (расхождение 1) и по подсказкам «Вставь вручную».
- Авторы заполняют `label`, `description`, схемы, `errors` по Р-1…Р-6.
- Если `bun install` пойдёт в сеть (git+ssh `dmg-core`) и упадёт — это эскалация, не повод править `node_modules` или лок руками.

## Шаги

**1. `dmg-test-designer` (Sonnet) — Red.** Тесты по таблице «Сценарии тестов и владельцы»; в отчёте — какие красные по импорту, какие по утверждению. Удалить из сгенерированного всё лишнее (Р-14).
- Домен: `message.state.test.ts`, `message.ar.test.ts`, `message.policy.test.ts`, `message.rules.test.ts`, `message.marks.test.ts`.
- Прикладной слой: `send-message.uc.test.ts`, `get-message.uc.test.ts`, `infra/message.json-repo.test.ts`, `messages.module.test.ts` (smoke).
- Сборка: сценарий в `u7-app.oplog.test.ts` (Р-11).
- Удалить `platform/domain/src/open-school.app.test.ts` (и убедиться, что красным становится только этот тест).
- Для субъекта и `UserView` — `userSubject({...}).view()` из `@u7-scl/domain/user/testing`; ответ фасада — `StubFacade(UserModuleDef).answer(GetUserUcDef, …)`.

**2. `dmg-domain-author` (Opus) — Green, домен.**
- `message.constants.ts`, `message.state.ts`, `message.events.ts`, `message.errors.ts`, `message.ar.ts`, `message.policy.ts`, `message.rules.ts`, `message.types.ts`.
- Def двух UC, `messages.module.ts`, `contract.ts`, `index.ts`, вставка в `open-school.app.ts`.
- `bun run arch:check` до отчёта.

**3. `dmg-api-author` (Sonnet) — Green, прикладной слой.**
- `MessageRepo`, фейк, `MessageJsonRepo`, `SendMessageUc`, `GetMessageUc`, карта в `messages.module.ts`.
- `u7-app.ts`, `data-layout.ts`, `docs/ops/data.md:11`.
- `bun run graph && bun run docs:gen`; `bun run check`.
- Реализации технические (API-01): `load` — субъект, цель ответа; `fetch` — `getUser`; `execute` — `MessageAr.create` и `uow.register`; ни одного `if` по состоянию.

**4. `dmg-security-auditor`** — таблица «что отдаётся» ниже и пункты плана: текст `F.sensitive` не уходит во внешний контур, читают только участники, подмена отправителя невозможна.

**5. `dmg-data-keeper`** — новый каталог `data/messages/` (см. раздел для data-keeper ниже).

**6. `dmg-reviewer`** — тесты модуля `messages` целиком (TST-08) и критерии 1–12.

## Было → станет

### Домен

| Что | Было | Станет |
|---|---|---|
| Модуль | нет | `messages` (`dependsOn: [user]`): агрегат `message`, UC `sendMessage`, `getMessage`, событие `sent`, 4 ошибки, 3 правила, Policy `isParticipant` |
| `AppDef` | 7 модулей (`open-school.app.ts:13-23`) | + `MessagesModuleDef` (8) |
| Достижимость адресата | `isDirectChannelReachable()` в `UserAr`, потребителей нет | вызывается правилом `recipientReachable` через `getUser` |
| `open-school.app.test.ts` | 2 теста состава | удалён |
| Контракт `user` | — | без изменений |

### Прикладной слой и сборка

| Что | Было | Станет |
|---|---|---|
| Пакет | нет | `backend/messages` (`@u7-scl/be-messages`) |
| `DATA_MODULES`, `DATA_FILES` | 7 модулей, 16 файлов (`data-layout.ts:10-42`) | + `MessagesModuleDef`, `message: 'messages/messages.json'` |
| `U7App` | модули `user`…`dossier` (`u7-app.ts:327-361`) | + фабрика `MessagesModuleDef`, репозиторий `messages` |
| Каталог данных | нет `data/messages/` | создаётся `JsonFile` при первой отправке |
| `docs/ops/data.md:11` | нет `data/messages/` | добавлен |

## Сценарии тестов и владельцы

| Поведение | Уровень-владелец | Сценарий |
|---|---|---|
| Состояние создаётся: `fromUserId`, `toUserId`, `text`, `createdAt`; `replyTo` только при наличии; событие `sent` с id без текста | Ar | `MessageAr.create` с и без `replyTo`: state; событие несёт `{ messageId, fromUserId, toUserId }` |
| Лимит: непробельный символ обязателен, 1000 проходит, 1001 — нет | схема (своя константа и `regex`) | `test.each` по `safeParse(MessageState.entries.text)`: пусто, пробелы, 1000, 1001 |
| Читать может отправитель и адресат, третий — нет | Policy `isParticipant` | allowed: отправитель; allowed: адресат; denied: посторонний (TST-02) |
| Себе нельзя | правило `recipientIsNotSelf` | равные id — `MESSAGE_RECIPIENT_IS_SELF`; разные — ok |
| Ответ только на сообщение мне от адресата | правило `replyMatches` | нет `replyTo` — ok; корректный — ok; `test.each` из трёх отказов (нет цели; цель адресована не мне; цель написал не адресат) — `MESSAGE_REPLY_TARGET_INVALID` |
| Заблокировавшему бота нельзя; неизвестный признак — можно | правило `recipientReachable` | `directChannel: 'blocked'` — `MESSAGE_RECIPIENT_UNREACHABLE` с `toUserId`; запись без `directChannel` — ok. Таблица по трём значениям признака — у `user.ar.test.ts` (Ф1), не повторять |
| `F.sensitive` на тексте; текст не в payload события | marks | `isSensitive` истинно у `MessageState`, входа `sendMessage.text`, выхода `getMessage.text`; в `MessageEvents.sent` нет ключа `text` (охранный тест D-63 и D-124) |
| `sendMessage`: отправитель — субъект, а не вход; сообщение сохранено; событие опубликовано; адресат запрошен фасадом | UC (проводка) | успех: `fromUserId` = uuid вызывающего, `toUserId`/`text` из входа; `StubFacade.received` — `getUser` с `toUserId`; событие `sent` в шине |
| `sendMessage`: ответ — `replyTo` сохранён | UC | `load` читает цель из фейка; ответ на сообщение мне записан с `replyTo` |
| Контексты правил собраны верно | UC | по одному отказу: себе (`fromUserId` берётся из субъекта) — `…_IS_SELF`; фасад отвечает `blocked` — `…_UNREACHABLE`; ответ на чужое — `…_REPLY_TARGET_INVALID`; в каждом записи нет |
| Неизвестный адресат | UC | фасад отвечает `USER_NOT_FOUND` — ошибка доходит по ссылке, записи нет |
| `getMessage`: читает адресат; чужой — отказ; нет — `NOT_FOUND` | UC | адресат получает все поля; посторонний — `ACCESS_DENIED`; неизвестный id — `MESSAGE_NOT_FOUND` |
| Репозиторий: сохранённое читается, неизвестное — `undefined`, переживает перезапуск | репозиторий (контракт) | `save` → `findById`; другой uuid — `undefined`; новый экземпляр над тем же файлом читает запись |
| Проводка модуля | модуль (smoke) | один `sendMessage` + `getMessage` на фейке и `StubFacade` (`StubFacade` вместо реального `user`, ARC-06) |
| Сквозное: реальный фасад `user`, реальный репозиторий, лог | сборка (`oplog`) | Р-11 |

Не тестируем: приём `toUserId`/`messageId`/`replyTo` (`F.uuid`), `callers`, `policy: allowAll`, `visible`, состав `errors`/`emits`/`calls`, пустой вход на `map`/`filter`, `unknown`-ветку признака (она у `user`), перечисление модулей и UC.

**Судьба существующих тестов затронутого места**

| Файл | Решение | Что защищал → где покрыто |
|---|---|---|
| `platform/domain/src/open-school.app.test.ts` (оба теста) | удалить | список модулей и «dependsOn — только входящие» → `docs/state` (DOC-11) и `arch:check` (MAN-15); «у dossier пуст» — свойство Def, страница `docs/state/open-school/dossier/index.md` (Q-6, TST-09) |
| сгенерированные `messages.module.test.ts` (домен), заготовки тестов Def | удалить после `gen` | состав и свойства Def → `docs/state`, `arch:check` |
| `backend/messages/src/messages.module.test.ts` | оставить как smoke | проводка модуля (одна `it`) |
| `data-layout.test.ts`, `data-dir-audit.test.ts` | без правок | обе проверки выводятся из `DATA_MODULES`/`DATA_FILES`, нового ключа достаточно; отсутствующий `messages/messages.json` — не ошибка аудита (`missing: true`) |
| `u7-app.oplog.test.ts` | дополнить | см. Р-11 |
| тесты `user` и `peer-review` | не трогать | контракты не менялись |

Тесты состава вне модуля, упомянутые grep по `normalize(` и `modules).toEqual`: найден только `open-school.app.test.ts`; других тестов, закрепляющих список модулей или UC, нет.

## Сохраняемое поведение

- Модуль новый; существующего поведения не меняется. Контракты `user` и `peer-review` без правок.
- Правило достижимости остаётся в `user` (`isDirectChannelReachable`, Ф1); `messages` его вызывает, не копирует (DOM-09).
- Всё, что видит человек (UI), в Ф4 не меняется. События `sent` потребляются только в Ф10.

## Что нужно уведомлению Ф10 (не проектируем, фиксируем входы)

Уведомление «✉️ {имя} ({достижения}) пишет: …» с «↩️ Ответить» и «👤 Профиль» собирается так:
- Получатель — `toUserId` из payload (`recipients: { from: 'payload', fields: ['toUserId'] }`).
- Текст и `replyTo` — `read(GetMessageUcDef, { messageId })` от имени адресата; он участник, Policy пропустит.
- Имя отправителя — `read(GetUsersByIdsUcDef, { userIds: [fromUserId] })` (как `ReviewReceivedNotificationCode`).
- Достижения отправителя — те же UC, что у карточки профиля: `getUserStudy` (stream, Ф2, `allowAll`), `getUserMentoring` (stream, Ф2; `visible` — Ф9), `listCourses` и `listModules` по `authorId`; набор и порядок определит бриф Ф9 `achievements.md`, Ф10 берёт его же. В `reads` уведомления Def этих UC должны быть `visible: true`.
- «Профиль» — ссылка на экран профиля `fromUserId` из payload; «Ответить» — форма с `toUserId = fromUserId`, `replyTo = messageId`.
- Лимит длины в форме: текст проверки нейтральный (Р-3) — пояснение пишет Ф10.

## Что отдаётся и кому (вход для аудита)

| Что | Кому | Откуда | Заметка |
|---|---|---|---|
| `text` | отправитель и адресат (`getMessage`) | state, `F.sensitive` | в логе операций значение `'[redacted]'` (вход и выход); в событии текста нет (D-63); во внутреннем хранилище лежит открыто (D-124) |
| `fromUserId`, `toUserId`, `replyTo`, `createdAt` | участники | state | идентификаторы |
| `messageId` | отправитель (выход `sendMessage`) | uuid | текста в ответе нет |
| событие `sent` | подписчикам, в Ф10 — уведомление | payload `{ messageId, fromUserId, toUserId }` | без текста |
| `UserView` адресата, включая `directChannel` | любой `guest`/`user` через `getUser` | `user`, уже из Ф1 | не меняется в Ф4; `messages` лишь читает его в `fetch` |

Известные свойства, не дефекты, для сведения аудита:
- Неизвестный `toUserId` отвечает `USER_NOT_FOUND`, известный — достижимостью: любой зарегистрированный может проверить существование и признак блокировки. Это следствие открытой модели (spec решения 5 и 12, ФР-14: причина блокировки показывается отправителю).
- `getMessage` для несуществующего id отвечает `NOT_FOUND`, для чужого — `ACCESS_DENIED` (порядок «загрузка → Policy», как у остальных модулей); uuid неугадываем.
- Лимита частоты и жалоб нет — вне трека (spec).

## Внешние зависимости

- `user`: `GetUserUcDef`, `UserAr`, `UserErrors` из `@u7-scl/domain/user/contract` (ARC-04, `dependsOn` уже объявлен только на `user`, новых связей нет).
- Фасад `user` приходит из `deps.facades` (`ModuleFacades` в `ApiApp` по `dependsOn`); вызов — `this.call(…)` в `fetch`.
- Вызываемый UC — query, MAN-14 соблюдён.
- Адаптеров и внешних сервисов нет. Доставка в Telegram — Ф10 (UI-уведомление) и `dmg-ui`.

## Для `dmg-data-keeper`

- Новый каталог `data/messages/` (`messages.json`, массив `MessageState`). Файл создаёт `JsonFile` при первой записи; до этого `data/messages/` на проде нет, аудит (`DataDirAudit`) считает файл `missing`, не ошибкой.
- Бэкап: `scripts/backup.sh:26,51-59` копирует все каталоги `data/`, кроме явно исключённых; `messages` в `EXCLUDE` нет — захватывается без правок. Проверка — `bash scripts/backup.sh --list` или чтение скрипта, `bun run backup` на живых данных не запускать без указания Нурболата.
- В git `data/messages/` не защищён (живые данные, не `data/courses` и т. п.). Живые данные не читать и не писать; тесты — только во временном каталоге.
- Содержание — личные сообщения между людьми: попадает в системный бэкап и offsite (`docs/ops/backup.md`). Это связано с Q-1.
- Тест на живых данных не нужен: схема новая, миграции нет; откат кода безопасен (старый код не читает каталог).

## Открытые вопросы

**Q-1. Как долго хранить текст сообщений?** Стратегическое: это личная переписка, а не отзывы, и текст попадёт в offsite-бэкап.
- Варианты:
  - **А (рекомендация):** хранить без срока в Ф4, в Ф12 записать долг «политика хранения текста сообщений» (срок, удаление, вопрос бэкапа).
  - **Б:** Job очистки (например, старше N дней) прямо в Ф4. Это расширяет срез: Job, схема срока, тесты.
  - **В:** не хранить текст после доставки. Тогда сообщение нельзя читать при повторной доставке и «Ответить» теряет контекст; противоречит spec (агрегат хранит текст).
- Цена пересмотра А: дёшево — добавляется Job с порогом без миграции схемы; JSON-файл при тысячах сообщений растёт и переписывается целиком при каждой записи (как `reviews.json`), это учтено в том же долге.
- Это единственный вопрос, который я не решаю сам: он про данные людей.
- **Решение (2026-12-09, без ответа по таймауту, herald `q_46qfx6xr8t`): А.** Хранить без срока; долг «политика хранения текста сообщений» (срок, удаление, бэкап, рост `messages.json`) — завести в Ф12. Переиграть: Job очистки с порогом, без миграции схемы.

(Остальное — тактика, решено выше: лимит 1000, проверка `replyTo`, место чтения достижимости, имена ошибок, удаление теста состава приложения.)

## Правила (ID `rules.md`)

- MAN-01, MAN-02 (`description` у каждого Def и поля), MAN-03 (JSON Schema, без `transform` у `text`), MAN-04, MAN-05 (`calls: [GetUserUcDef]`), MAN-08 (FQN `messages.message.sent`), MAN-10 (пары путей), MAN-11, MAN-13 (один UoW — один модуль), MAN-14, MAN-15.
- DOM-02, DOM-04, DOM-05 (Policy из `Rule.of`), DOM-09, DOM-11, DOM-14 (`at` — аргумент `create`), DOM-15, DOM-16 (`DomainRuleDef`), DOM-20 (нейтральные тексты схемы).
- ERR-02, ERR-03, ERR-04 (префикс `MESSAGE_`).
- API-01 (в UC нет `if` по состоянию), API-02, API-03, API-05 (карта `useCases`), API-07 (`this.call` в `fetch`).
- ARC-04, ARC-06, ARC-07, ARC-14, ARC-15.
- TST-02, TST-03, TST-05, TST-08, TST-09; CODE-04; DOC-11.
- D-63 проекта (текст не в событии), D-86/D-117/D-119/D-124 `dmg-core` (`F.sensitive`: метка, выбор метки, без `example`, внутренние логи).

## Документы

Срез не правит `dmg-core`; его документы не затронуты. В проекте:
- `docs/state` — генерируется (`bun run graph && bun run docs:gen`), руками не править.
- `docs/ops/data.md:11` — добавить `data/messages/` в «не защищены git».
- `runners/assembly/src/u7-app.ts:270-272` — перечень модулей в комментарии `dmgApp` дополнить `messages`.
- `docs/decisions.md` — новое решение не нужно: D-63 применяется как есть.
- `backend/messages/about.md` — по образцу `backend/user/about.md` необязателен (есть только у `course`, `user`); не заводим, пока не нужен.

## Критерии приёмки

1. `bun run check` зелёный; `docs:gen --check` без расхождений (новый модуль, 2 UC, событие, 4 ошибки в `docs/state`).
2. Критерий 5б spec на уровне домена: отправка проходит; ответ с `replyTo` записан; `directChannel: 'blocked'` → `MESSAGE_RECIPIENT_UNREACHABLE`; запись без `directChannel` и `open` — отправка проходит; себе — `MESSAGE_RECIPIENT_IS_SELF`; слишком длинный текст — `INPUT_VALIDATION`; чужое сообщение читать нельзя (`ACCESS_DENIED`).
3. Граф: `messages` в `AppDef`, `dependsOn: [user]`, цикла нет; `git diff --stat` без `platform/domain/src/user/**` и `backend/user/**`.
4. Подмена отправителя невозможна: во входе `sendMessage` нет поля отправителя; `fromUserId` в `execute` берётся из `this.subject(caller)` (тест UC с вызывающим, отличным от всех входных id).
5. Текст — только у участников: `F.sensitive` у `MessageState.text`, входа `sendMessage`, выхода `getMessage`; в payload события и выходе `sendMessage` текста нет (marks-тест); `grep -n "text" platform/domain/src/messages/message/message.events.ts` — пусто.
6. Лог: сквозной сценарий Р-11 — подстроки текста в JSONL нет, `input.text` — `'[redacted]'`.
7. `contract.ts` экспортирует `MessagesModuleDef`, оба Def, `MessageEvents`, `MessageErrors`, `MessageView`; прикладной слой импортирует из `@u7-scl/domain/messages`, не из внутренних путей (Ф2-урок).
8. У новых UC нет `visible: true` (UI-11).
9. Каждое поведение в одном месте (таблица «Сценарии тестов»): правила — тесты правил; UC-тесты проверяют только контексты правил (субъект, фасад, цель ответа) и запись; таблица по `directChannel` — только в `user.ar.test.ts`; тест состава приложения и модуля отсутствует.
10. `platform/domain/src/open-school.app.test.ts` удалён; других тестов, перечисляющих состав модулей или UC `messages`, нет.
11. Нет ссылок «Р-N», «Q-N», «бриф» в коде и тестах (CODE-04); моки репозитория — `mock<MessageRepo['findById']>`, без `_`, `as any` и игноров.
12. Данные: `data/messages/` не создан на живых данных (тесты — во временном каталоге); `git status data/` чист; `docs/ops/data.md` обновлён.
13. Число тестов — сигнал: рост объясняется новым модулем (≈ 25–30 тестов: схема 1, Ar 2, Policy 3, правила 8–9, marks 1–2, UC 9–10, репозиторий 3, smoke 1, oplog 1 сценарий), удалены два теста состава приложения.

## Риски

- **`bun install` и `bun.lock`.** Новый workspace-пакет меняет лок. Если установка идёт в сеть через git+ssh и падает — эскалация, не ручная правка.
- **Генератор не знает `u7-app.ts`.** Подсказки `gen` ведут на несуществующий `app.ts`; вставки в сборку и `data-layout.ts` — руками по расхождению 1, иначе `DataDirAudit`/`data-layout.test.ts` покажут нехватку ключа.
- **Забытый экспорт в `contract.ts`** (урок Ф2) — Ф10 не сможет импортировать `MessageEvents`/`MessageErrors`; критерий 7.
- **Текст у `F.sensitive` и форма Ф10:** нейтральный текст проверки не покажет лимит человеку — решает UI.
- **Рост `messages.json`:** переписывается целиком при каждой отправке (как `reviews.json`); в долг вместе с Q-1.


Статус: готово.
Отклонения: нет.
Проверки: код не менялся; `bun run gen module messages` (dry-run) отработал и вывел состав файлов и подсказки; дальнейшие dry-run (`gen aggregate`, `gen uc`) классификатор отклонил, команды взяты из `gen.md`. `bun run check` не запускал: бриф не меняет код.
Эскалации: нет.
Сомнение: `platform/domain/src/open-school.app.test.ts` → два теста состава приложения, рекомендую удалить (Р-12), хотя план называет файл «состав приложения» → альтернатива: оставить один тест списка модулей → выгода удаления: меньше ломкости на каждый новый модуль; цена: нет, `docs/state` и `arch:check` держат то же.
Навигация: нет.
