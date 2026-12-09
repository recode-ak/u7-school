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

---

## Отчёты агентов

### Red — dmg-test-designer (Sonnet, high)

Статус: готово (шаг 1, Red). Прод-код не писал, `gen` не запускал, `package.json` и `tsconfig.json` для `backend/messages` не создавал.

#### Сделано

Файлы лежат в рабочем дереве, не закоммичены.

| Сценарий | Вид | Файл | Статус |
|---|---|---|---|
| Схема текста: пустой, пробелы, один символ, ровно предел, предел+1 | red | `platform/domain/src/messages/message/message.state.test.ts` (1 `test.each`, 5 строк) | red по импорту: нет `./message.constants` и `./message.state` |
| `MessageAr.create` без ответа: state, нет ключа `replyTo`, событие `sent` с id, единожды | red | `platform/domain/src/messages/message/message.ar.test.ts` | red по импорту: нет `./message.ar` |
| `MessageAr.create` с `replyTo` | red | то же | то же |
| Policy `isParticipant`: отправитель, адресат, посторонний | red | `platform/domain/src/messages/message/message.policy.test.ts` (3) | red по импорту |
| Правило `recipientIsNotSelf`: разные, равные | red | `platform/domain/src/messages/message/message.rules.test.ts` (2) | red по импорту |
| Правило `replyMatches`: нет ответа, корректный, 3 отказа | red | то же (5) | red по импорту |
| Правило `recipientReachable`: `blocked`, запись без признака | red | то же (2) | red по импорту |
| marks: `F.sensitive` у state, входа `sendMessage`, выхода `getMessage` | red | `platform/domain/src/messages/message/message.marks.test.ts` (3) | red по импорту |
| marks: нет `text` в payload `sent` и в выходе `sendMessage` | red | то же (2) | red по импорту |
| `sendMessage`: успех (отправитель из субъекта, сохранение, событие), фасад получил `getUser` с `toUserId`, ответ с `replyTo` | red | `backend/messages/src/message/uc/send-message.uc.test.ts` | red по импорту: `@u7-scl/domain/messages`, `message.repo.fake` |
| `sendMessage`: отказы IS_SELF, UNREACHABLE, REPLY_TARGET_INVALID, `USER_NOT_FOUND` по ссылке (в каждом нет записи и события) | red | то же | то же |
| `getMessage`: адресат получает все поля (`toStrictEqual`, без `version` и `updatedAt`), посторонний `ACCESS_DENIED`, неизвестный id `MESSAGE_NOT_FOUND` с payload | red | `backend/messages/src/message/uc/get-message.uc.test.ts` (3) | red по импорту |
| Репозиторий: `save`→`findById`, чужой uuid `undefined`; новый экземпляр над тем же файлом читает записанное | red | `backend/messages/src/infra/message.json-repo.test.ts` (2) | red по импорту |
| Smoke модуля: `sendMessage` + `getMessage` на фейке и `StubFacade` | red | `backend/messages/src/messages.module.test.ts` (1) | red по импорту |
| Сквозной: подстроки текста нет в JSONL, `input.text === '[redacted]'`, `messages.sendMessage` в списке операций | red | `runners/assembly/tests/u7-app.oplog.test.ts` (+27 строк) | красный целиком по импорту `@u7-scl/domain/messages/contract` |

Фикстуры:
- `platform/domain/src/messages/message/message.fixture.ts`
- `backend/messages/src/message/message.fixture.ts`

Итого новых тестов: 29. По утверждению красных нет, все красные по импорту (модуля ещё нет).

В oplog-сценарии:
- Отправитель — `userSubject({ uuid: SENDER, roles: ['SUBSCRIBER'] })` (новая константа `SENDER`).
- Адресат — гость, которого уже регистрирует `beforeAll`. Его uuid берётся из `registered.value.uuid`, второго `registerGuest` нет.
- Адресата проверяет настоящий фасад `user`.
- Каталог `messages/` не создаю.
- В `HIDDEN` добавлен `messageText`, в `test.each` «в строках JSONL нет» — строка про текст личного сообщения.
- Тест «все операции ok» отдельно не трогал: он уже покрывает отправку.

#### Судьба существующих тестов

| Файл → тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `platform/domain/src/open-school.app.test.ts` → «состав приложения: входящие модули» | удалён | Список модулей → `docs/state` и `arch:check` (TST-09) |
| то же → «dependsOn — только входящие; у dossier пуст» | удалён | `dependsOn` → MAN-15 в `arch:check`; «у dossier пуст» — свойство Def, страница `docs/state` |
| `runners/assembly/tests/u7-app.oplog.test.ts` | дополнен | Лог без текста сообщения и маска `[redacted]` |
| `data-layout.test.ts`, `data-dir-audit.test.ts`, тесты `user` и `peer-review` | не трогал | По брифу |

Сгенерированных заготовок нет, потому что `gen` не запускался.

#### Проверки

- `bun test platform/domain/src/messages backend/messages`: 0 pass, 9 fail. Все 9 файлов падают на `Cannot find module`.
- `bun test runners/assembly/tests/u7-app.oplog.test.ts`: 1 файл красный по импорту `@u7-scl/domain/messages/contract`. Раннер находит `backend/messages/**` и без `package.json`.
- `bun test` целиком: 7252 pass, 11 fail. 10 из них — ошибки импорта в 10 новых и изменённых файлах (9 новых тестовых файлов плюс oplog). Одиннадцатый — существующий `scripts/arch-check.test.ts` («зарегистрированные приложения — без нарушений»).
- `bun run arch:check` даёт 3 нарушения, и это ожидаемо до Green:
  - ARC-13: `platform/domain/src/messages` — «не модуль слоя»;
  - ARC-13: `backend/messages` — «не модуль слоя»;
  - ARC-15: oplog-тест импортирует `@u7-scl/domain/messages/contract`.
- `bun run check` остановился на `tslint`. Все ошибки типов — «нет модуля» (TS2307) и их каскад (`unknown`, `never`). Своих ошибок типов в тестах не осталось: после фильтра этих классов `tsc` пуст.
- `bunx biome check --write` по моим файлам: чисто.
- `bun run lint` целиком: 4 warning `noUnusedImports` в чужих файлах (`send-likert-invite.uc.ts`, `list-users.uc.ts`, `review-card.ts`, `questionnaire-data.ts`), к срезу не относятся.
- `docs:gen --check`: расхождений нет. `dmg:check` запустил, итога не увидел. `agents:check`, `docs:check`, `docs:links`, `gen:e2e` не запускал: шаги не затронуты, а `check` остановился раньше.
- `git status`: `D open-school.app.test.ts`, `M u7-app.oplog.test.ts`, `?? backend/messages/`, `?? platform/domain/src/messages/`.

#### Допущения, которые автор Green должен выполнить

Бриф не фиксирует имена файлов и форму контекстов, я выбрал их по аналогии с `peer-review`. Если автор захочет другие, правки нужны в тестах.

- Файлы домена: `message.constants.ts` (`MESSAGE_TEXT_MAX_LENGTH`) и `message.state.ts` (const `MessageState` плюс одноимённый тип).
- Файлы домена: `message.ar.ts` (`MessageAr.create`/`restore`), `message.events.ts` (`MessageEvents.sent`), `message.policy.ts` (`MessagePolicy.rules.isParticipant`), `message.rules.ts` (`MessageRules.rules.*`), `uc/send-message.uc.ts` и `uc/get-message.uc.ts`.
- Контексты правил:
  - `recipientIsNotSelf`: `{ fromUserId, toUserId }`.
  - `replyMatches`: `{ fromUserId, toUserId, replyTo: string | undefined, target: ReadonlyAr<MessageAr> | undefined }`. Поле `replyTo` нужно для payload `{ replyTo }`.
  - `recipientReachable`: `{ recipient: ReadonlyAr<UserAr> }`. `toUserId` в payload берётся из `recipient.uuid`.
  - Policy: `{ message }`.
- Payload ошибок: IS_SELF — `{ userId }`, UNREACHABLE — `{ toUserId }`, REPLY_TARGET_INVALID — `{ replyTo }`, NOT_FOUND — `{ messageId }`. Все, кроме NOT_FOUND, `conflict`.
- `@u7-scl/domain/messages` (`index.ts`) должен отдавать `MessageAr`, `MessageState` (тип), `MessageEvents` и `MessagesModuleDef`. `@u7-scl/domain/messages/contract` — `SendMessageUcDef`, `GetMessageUcDef`, `MessagesModuleDef`, `MessageEvents`.
- Прикладной слой:
  - `backend/messages/src/message/message.repo.fake.ts` — класс `MessageRepoFake extends MemoryRepo`, с `findById` как instance-свойством.
  - `backend/messages/src/message/uc/{send,get}-message.uc.ts` — классы `SendMessageUc` и `GetMessageUc`, конструктор `(deps, MessagesModuleDef)`.
  - `backend/messages/src/infra/message.json-repo.ts` — `MessageJsonRepo(filePath)`.
  - `backend/messages/src/messages.module.ts` — `createMessagesModule({ app, facades, messages })`.
- Для `backend/messages` нужны `package.json` и `tsconfig.json`: arch:check и workspace без них не заработают, раннер тестов находит файлы и так.

#### Отклонения и вопросы по брифу

1. Фикстуры `message.fixture.ts` добавлены в домен и в `backend/messages`. Бриф их не называет, но роль это допускает. В домене прецедент — `user.fixture.ts`. Нужно, чтобы три домен-теста не дублировали state.
2. Бриф говорит про «два зарегистрированных» пользователя в oplog. Я зарегистрировал только адресата, отправитель — `UserCaller` с `userSubject`: фасад `user` проверяет только адресата.
3. «Контекст Policy — загруженное сообщение» в брифе не уточнён, форма контекста (`{ message }`) выбрана мной.
4. Тест «без `replyTo` цель не читается» (условная загрузка в `load`) не писал, в таблице его нет. Поэтому `mock<MessageRepo['findById']>` не понадобился, а фейк используется как есть.
5. Тест длины на уровне UC не писал: у уровня-владельца (схема) он есть. Критерий 2 брифа «слишком длинный текст — `INPUT_VALIDATION`» на уровне UC напрямую не проверяется.
6. Критерий 13 ждёт около 25–30 тестов, у меня 29 (схема 5 строк в одном `test.each`).
7. Дубль вне границ: нет.

Навигация: нет.
Сомнение: нет.
Эскалации: нет.

### Green, домен — dmg-domain-author (Opus)

Статус: готово (шаг 2, Green: домен)

Итог: домен модуля `messages` написан. 24 теста домена `messages` зелёные, `tsc` по домену чистый, `arch:check` без нарушений. Прикладной слой в `backend/messages` остался заготовками генератора — это шаг `dmg-api-author`.

**Генератор**

`gen module` отказал: «Модуль «messages» уже существует», потому что каталог уже занимали тесты Red. Поэтому сначала скопировал оба каталога тест-дизайнера в `/tmp/claude-1000/s/763967042442/scratchpad/red-backup/{domain,backend}` и на время генерации убрал их из дерева. Дальше для каждой команды — dry-run, затем `--write`:
- `bun run gen module messages`
- `bun run gen aggregate messages.message`
- `bun run gen uc messages.message send-message`
- `bun run gen uc messages.message get-message`

Что сгенерировано:
- **Домен:** `messages.module.ts`, `contract.ts`, `index.ts`; в `message/` — `message.state.ts`, `message.events.ts`, `message.errors.ts`, `message.ar.ts`, `message.policy.ts`, `uc/send-message.uc.ts`, `uc/get-message.uc.ts`.
- **Backend:** `package.json`, `tsconfig.json`, `src/index.ts`, `src/messages.module.ts`, `src/message/message.repo.ts`, `src/message/message.repo.fake.ts`, `src/infra/message.json-repo.ts`, `src/message/uc/{send,get}-message.uc.ts`. Их я не наполнял.
- Правки генератора: вставка `MessagesModuleDef` в `open-school.app.ts` и `@u7-scl/be-messages: workspace:*` в `runners/assembly/package.json`.

Удалил сразу, этих тестов нет в таблице сценариев брифа:
- `platform/domain/src/messages/messages.module.test.ts` — тест состава модуля;
- `platform/domain/src/messages/message/uc/send-message.uc.test.ts` и `get-message.uc.test.ts` — тесты свойств Def. Они держатся `docs/state` и `arch:check`.

Заготовки тестов, совпавшие по имени с файлами тест-дизайнера, затёр копиями из бэкапа: `message.ar.test.ts`, `message.policy.test.ts`, `backend/.../message.json-repo.test.ts`, `messages.module.test.ts`, `{send,get}-message.uc.test.ts`. Побайтно сверил все 11 файлов Red с бэкапом — совпадают. Бэкап в scratchpad оставил.

`bun install` прошёл со второй попытки, `bun.lock` +11 строк, ссылка `node_modules/@u7-scl/be-messages` появилась. Почему со второй — в «Отклонениях», п. 1.

**Сделано** — всё в `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/messages/`, пути в `message/` даны относительно него:
- `message/message.constants.ts` — `MESSAGE_TEXT_MAX_LENGTH = 1000`.
- `message/message.state.ts`:
  - `MessageTextSchema` — `F.sensitive(v.pipe(F.meaning(v.string(), {label, hint}), v.description, v.maxLength, v.regex(/\S/)))`, без `transform` и без `example`;
  - `MessageState` — `...BaseEntityFields`, `fromUserId`, `toUserId`, `text`, `replyTo?`. Заглушка `status` удалена.
- `message/message.events.ts` — `MessageEvents.sent` (`messages.message.sent`), payload `{ messageId, fromUserId, toUserId }`. Заглушка `created` удалена, слова `text` в файле нет.
- `message/message.errors.ts` — четыре ошибки:
  - `NOT_FOUND` (`not_found`, `{ messageId }`);
  - `RECIPIENT_UNREACHABLE` (`conflict`, `{ toUserId }`);
  - `RECIPIENT_IS_SELF` (`conflict`, `{ userId }`);
  - `REPLY_TARGET_INVALID` (`conflict`, `{ replyTo }`).
- `message/message.types.ts` — `MessageViewSchema` и тип `MessageView`: `{ messageId, fromUserId, toUserId, text, replyTo?, createdAt }`, поля взяты из `MessageState.entries`.
- `message/message.ar.ts`:
  - `MessageArDef` без статусов;
  - `MessageAr extends Aggregate<typeof MessageArDef, MessageView>`, методы `create(input, at): Result<MessageAr, never>` и `restore`;
  - вопросы `isSentBy` и `isAddressedTo`;
  - `override view(): MessageView` — по нему прикладной слой строит выход `getMessage`. Бриф `view()` не называл, это следует из DOM-04.
- `message/message.policy.ts` — `MessagePolicy.rules.isParticipant` с контекстом `{ message }`.
- `message/message.rules.ts` — `MessageRules`: `recipientIsNotSelf`, `replyMatches`, `recipientReachable`. Контексты — по допущениям тест-дизайнера, типы `RecipientIsNotSelfCtx`, `ReplyMatchesCtx`, `RecipientReachableCtx` экспортированы.
- `message/uc/send-message.uc.ts` — Def по решению 6 брифа: правила в порядке «себе → ответ → достижимость», `calls: [GetUserUcDef]`, выход `{ messageId }`, без `visible`.
- `message/uc/get-message.uc.ts` — `query`, `policy: isParticipant`, выход `MessageViewSchema`, без `visible`.
- `messages.module.ts` — `dependsOn: [UserModuleDef]`, label и description заполнены.
- `contract.ts` — `MessagesModuleDef`, `SendMessageUcDef`, `GetMessageUcDef`, `MessageEvents`, `MessageErrors`, `MessageView` и `MessageViewSchema`.
- `index.ts` — `export *` из `contract`, `message.ar`, `message.constants`, `message.policy`, `message.rules`, `message.state`.

Удаление `open-school.app.test.ts` сделал тест-дизайнер. Контракт `user` и файлы `user/**` не тронуты.

**Отклонения**
1. `backend/messages/package.json` от генератора поправил руками. Генератор записал `"dmg-core": "^0.18.0"`, и `bun install` упал: `GET https://registry.npmjs.org/dmg-core - 404`. Сеть и лок здесь ни при чём — неверна сама запись зависимости. Привёл её к виду соседних пакетов (`backend/peer-review/package.json`): `dmg-core` — `git+ssh://git@github.com/recode-ak/dmg-core.git#v0.18.0`, `valibot` — `^1.0.0` вместо `^1.5.0`. После этого `bun install` прошёл. Лок руками не правил. По брифу падение `bun install` — повод для эскалации; здесь я посчитал, что эскалация не нужна, — проверь это решение.
2. Тестовые каталоги на время генерации переносил в scratchpad (генератор отказывал при существующем каталоге). Сделал это не через gen, бэкап сохранён.
3. В `Ar` добавлен `view()` под `MessageView` — по DOM-04, бриф его прямо не называл.

**Проверки**
- `bun test platform/domain/src/messages`: 24 pass, 0 fail.
- `bun test platform/domain`: 2240 pass, 0 fail.
- `bunx tsc --noEmit -p platform/domain`: чисто.
- `bunx biome check` по моим файлам: чисто. Biome сам отформатировал два файла: `send-message.uc.ts` и `message.ar.ts`.
- `bun run arch:check`: нарушений 0 (open-school и project).
- `tsc` из корня: ошибки только в `backend/messages`. Это заготовки генератора (`MessageEvents.created`, пустые output, `Loaded` без контекстов правил) и тесты Red, которые ждут `SendMessageUc`, `GetMessageUc`, `createMessagesModule` и `MessageJsonRepo`. Всё это зона `dmg-api-author`.
- Тесты `backend/messages` и `u7-app.oplog.test.ts`, а также `docs:gen --check` и `bun run check` целиком не запускал. До шага `dmg-api-author` они ожидаемо красные: нет реализаций, сборки и перегенерированного `docs/state`.

**Эскалации:** нет.

**Сомнение:** `dmg-core gen module` (раскладка u7-school) → пишет в `package.json` нового пакета `dmg-core: ^0.18.0` из npm, а проект берёт `dmg-core` из git, и `bun install` падает → брать запись зависимости из корня проекта или из соседнего пакета → не будет ручной правки при каждом новом модуле, нужна правка генератора в `dmg-core`. Ещё одно: `gen module` отказывает, если каталог модуля уже есть, и это ломает порядок «Red до gen». Альтернатива — давать тест-дизайнеру генерировать до Red или научить gen пропускать существующие файлы.

**Навигация:** нет.

Для `dmg-api-author`:
- генератор вставил в `runners/assembly/src/app.ts`-подсказках путь `join(env.dataDir, 'messages.message.json')` — по брифу нужен `DATA_FILES.message` (`messages/messages.json`);
- в `MessagesModuleDef` Def правил ждут в контексте `fromUserId`, `toUserId`, `replyTo`, `target` (из `load`) и `recipient: ReadonlyAr<UserAr>` (из `fetch`).

### Green, прикладной слой — dmg-api-author (Sonnet); тест json-repo поправлен dmg-test-designer (snapshot)

Статус: эскалация. Прикладной слой и сборка готовы. `bun run check` красный из-за одной ошибки в тесте (`message.json-repo.test.ts`), который мне править запрещено.

Сделано:
- `backend/messages/src/messages.module.ts`: поле deps переименовано `messageRepo` → `messages`. Тесты и сборка вызывают его так, а `messageRepo` у генератора стоял по умолчанию.
- `backend/messages/src/message/uc/send-message.uc.ts`:
  - `load`: пара переписки (`fromUserId` берётся из `this.subject(caller)`) и цель ответа. Репозиторий читается только если `replyTo` задан.
  - `fetch`: `this.call(GetUserUcDef, { uuid: toUserId }, caller, trace)` и `UserAr.readonly(res.value)`.
  - `execute`: `MessageAr.create` и `uow.register`. `if` по состоянию нет.
- `backend/messages/src/message/uc/get-message.uc.ts`: `load` и `NOT_FOUND`, `execute` возвращает `message.view()`.
- `MessageRepo`, `MessageRepoFake`, `MessageJsonRepo`, `index.ts`, `package.json`, `tsconfig.json` оставил как выдал генератор. Они соответствуют тестам.
- `runners/assembly/src/data-layout.ts`: `MessagesModuleDef` в `DATA_MODULES`, `message: 'messages/messages.json'` в `DATA_FILES`.
- `runners/assembly/src/u7-app.ts`:
  - импорты;
  - `messages: new MessageJsonRepo(...)` в `new U7App`;
  - поле `messages: MessageRepo` в `repos` метода `dmgApp`;
  - фабрика `MessagesModuleDef`;
  - комментарий `dmgApp` дополнен `messages`.
- `docs/ops/data.md`: `data/messages/` добавлен в список живых данных.
- `bun run graph && bun run docs:gen` выполнены. Файлы состояния `messages` уже были в дереве, в `docs/state/index.md`, `docs/state/open-school/user/{errors,getUser,index}.md` записаны правки.
- В `data/` ничего не менял. `git status --short data` пуст.

Проверки по шагам `check` (запускал по отдельности, потому что `check` останавливается на первом красном):

| Шаг | Результат |
|---|---|
| `dmg:check` | ок |
| `agents:check` | ок |
| `docs:check` | нарушений нет, 101 документ |
| `docs:links` | нарушений нет |
| `docs:gen --check` | расхождений нет, 275 файлов |
| `lint` | 0 ошибок, 4 warning `noUnusedImports` в чужих файлах (были до среза) |
| `tslint` (`tsc --noEmit`) | красный, одна ошибка (ниже) |
| `arch:check` | нарушений нет (open-school: 0, project: 0) |
| `gen:e2e` | красный: тест «tsc чист» падает из-за той же ошибки; остальные 4 проходят |
| `bun test` | 7311 pass, 1 fail (тот же тест) |

Ошибка `tsc`: `backend/messages/src/infra/message.json-repo.test.ts(50,43): TS2339 Property 'fromUserId' does not exist on type 'MessageAr'`. Падающий тест: «новый экземпляр над тем же файлом читает записанное; чужие записи остаются». Это строка `expect((await reopened.findById(M2))?.fromUserId).toBe(IDS.alice)`.

Эскалация: у `MessageAr` нет геттеров полей (DOM-04, бриф Р-1), поэтому тест не компилируется и падает во время выполнения (получает `undefined`). Это ошибка теста, прикладной слой тут ни при чём. Рекомендация для test-designer: заменить на `(await reopened.findById(M2))?.snapshot().fromUserId` или `toMatchObject` по `snapshot()`. После этого `tslint`, `gen:e2e` и `bun test` должны позеленеть. Остальные проверки уже зелёные.

Отклонений от брифа нет. Правок домена и тестов нет.

Сомнение: нет.
Навигация: нет.

### Аудит — dmg-security-auditor (Opus, high)

Статус: готово

Сделано: аудит безопасности коммита `1222ad0` (диапазон `8bc990e..1222ad0`), модуль `messages`. Ошибок (error) и предупреждений (warn) нет. Все три пункта плана выполнены, и держит их код, а не соглашение.

**1. Текст `F.sensitive` не уходит во внешний контур — выполнено.**
- Метка стоит один раз: `platform/domain/src/messages/message/message.state.ts:10`. Оттуда она переходит во вход `sendMessage` (`uc/send-message.uc.ts:33`) и в выход `getMessage` (`message.types.ts:13`).
- В событии `sent` только id: `message.events.ts:13-17`. Это закреплено тестом `message.marks.test.ts:27`.
- В ответе `sendMessage` только `messageId`: `send-message.uc.ts:36`, тест `message.marks.test.ts:31`.
- Лог операций:
  - вход маскируется по схеме над сырым значением (`SensitiveMask`), поэтому `text` скрыт и при отказе `INPUT_VALIDATION`;
  - в `changes` созданного агрегата `text` тоже скрыт;
  - выход query в лог не пишется, там только `{ size }` (`oplog.md` §27), так что текст из `getMessage` в лог не попадает.
  - Тесты: `runners/assembly/tests/u7-app.oplog.test.ts:468` (подстроки нет ни в одной строке JSONL) и `:480` (`input.text === '[redacted]'`).
- В payload ошибок текста нет: там только `toUserId`, `userId`, `replyTo`, `messageId`, то есть то, что прислал сам вызывающий (`message.errors.ts`).
- Тексты проверок у `text` нейтральные (`IssueText`, D-124), введённое значение в них не попадает.
- В `docs/state` у `text` во входе, выходе и в state стоит метка «чувствительное». Допуск: `callers: user`, у `getMessage` — `isParticipant`; ничего не расширено.

**2. Сообщение читают только участники — выполнено.**
- `getMessage`: `callers: ['user']`, Policy `isParticipant` (`message.policy.ts:7-13`). Порядок фреймворка: checkCaller → parseInput → load → checkPolicy. Шаг `checkPolicy` в `backend/messages/src/message/uc/get-message.uc.ts` не переопределён, значит Policy вызывается всегда.
- Если записи нет, ответ `MESSAGE_NOT_FOUND` ещё до Policy (`get-message.uc.ts:26-31`). Если сообщение чужое — `ACCESS_DENIED` до `execute`.
- Тесты: `message.policy.test.ts:12,16,20` (отправитель, адресат, посторонний) и `get-message.uc.test.ts:48,52`.

**3. Подменить отправителя нельзя — выполнено.**
- Во входе нет поля отправителя (`send-message.uc.ts:31-35`). Лишний ключ `fromUserId` в сыром входе `v.object` отбрасывает.
- `fromUserId` берётся из `this.subject(caller).uuid` (`backend/messages/src/message/uc/send-message.uc.ts:59`) и передаётся в `execute` через `Loaded` (`:84`).
- Тест `send-message.uc.test.ts:64`: вызывающий `alice`, вход `{ toUserId: bob }`, сохранено `fromUserId: alice`.

**Дополнительные пункты:**
- **`replyTo`.** Правило `replyMatches` (`message.rules.ts:43-48`) не пропускает при неполных данных: нет цели (`undefined`) — значит отказ. Пропускает только цель, которую адресат написал вызывающему. На все три случая один код `REPLY_TARGET_INVALID`, поэтому по ответу нельзя узнать о существовании чужих сообщений: вызывающий проверяет только сообщения, адресованные ему самому. Тесты: `test.each` в `message.rules.test.ts` и UC-тест `send-message.uc.test.ts:126`.
- **`toUserId`.** Адресата проверяет фасад `user` в `fetch`, уже после Policy (`send-message.uc.ts:66-80`).
- **Обход достижимости.** Правило `recipientReachable` стоит в `rules` Def, и шаг правил приватный. Проверку не снять ни подстановкой `toUserId`, ни `replyTo`: `fetch` всегда спрашивает `getUser` по `toUserId` из входа.
- **Что видно через ошибки.** Можно узнать, есть ли пользователь (`USER_NOT_FOUND`) и заблокировал ли он бота (`RECIPIENT_UNREACHABLE`); можно отличить несуществующее сообщение от чужого (`NOT_FOUND` / `ACCESS_DENIED`). Всё это бриф принял как известные свойства, к тому же `UserView` с `directChannel` и так открыт через `getUser`. Новых способов что-то узнать нет: id сообщений — `crypto.randomUUID()`.
- **Секреты и опасный ввод.** В diff нет ни секретов, ни путей файлов из ввода. Путь к хранилищу фиксированный: `DATA_FILES.message`.
- **Данные.** Тесты пишут только во временный каталог (`TempDir` в `message.json-repo.test.ts`, временный `dbDir` в `u7-app.oplog.test.ts`), `git status data/` чист.

**Виды вызывающего** (одна строка на операцию):
- `sendMessage` — `guest`: `UNAUTHORIZED`; `user`: допущен, отправитель — он сам; заместитель: допущен от имени замещаемого, при `readOnly` — `UNAUTHORIZED`; `system` с человеком или без: `UNAUTHORIZED`, его нет в `callers`.
- `getMessage` — `guest`: `UNAUTHORIZED`; `user`: только участник; заместитель, в том числе `readOnly`: допущен как участник за замещаемого; `system`: `UNAUTHORIZED`.

| Файл:строка | Пункт | Кто / какой вход | Что получает | Должен ли | Severity | Что сделать |
|---|---|---|---|---|---|---|
| `platform/domain/src/messages/message/uc/get-message.uc.ts:20`, `send-message.uc.ts:23` | 1 | заместитель (`DelegateCaller`), в том числе `readOnly` | читает личную переписку замещаемого, а без `readOnly` ещё и пишет от его имени | решать при подключении делегирования: сейчас в проекте нет `DelegationStore`, заявка отклоняется как `disabled` | info | при подключении делегирования решить, нужен ли `personal: true` у `getMessage` и `sendMessage`; можно сразу записать в долг |
| `platform/domain/src/messages/message/message.state.ts:23` | 5 | отправитель: произвольный текст, в том числе разметка и невидимые символы (`​` проходит проверку `/\S/`) | сырой текст в хранилище; в Ф4 он нигде не отображается | — | info | вход для брифа Ф10: текст и имя отправителя в уведомлении выводить только через `MdText`, без конкатенации в разметку |

Тестов не хватает только в том, что держит фреймворк, а не модуль: отказ гостю, нейтральный текст проверки, маска выхода query. Допуск закреплён снимком `docs/state` (D-126).

Отклонения: нет.

Проверки: `bun test backend/messages platform/domain/src/messages runners/assembly/tests/u7-app.oplog.test.ts` — 59 pass, 0 fail. `git status --short data/` — пусто. Полный `bun run check` не запускал: роль только читает.

Эскалации: нет.

Сомнение: нет.

Навигация: подключено ли делегирование в проекте → поиск `Delegation` по `runners/`, `backend/`, `platform/`: нашлось только `delegate: false` в тестах `runners/u7-bot`, порта `DelegationStore` нет.

### Данные — dmg-data-keeper (Sonnet)

Статус: готово. Проверка данных для `8bc990e..1222ad0`. Живые данные не читал, `bun run backup` не запускал, только читал код и git.

**Вывод:** потери или порчи существующих данных диффом не вижу. Блокеров нет, 1 замечание среднего уровня и 3 низких.

| Поле / файл | Было | Станет | Совместимость | Действие |
|---|---|---|---|---|
| `data/messages/messages.json` | нет | массив `MessageState`: `BaseEntityFields`, `fromUserId`, `toUserId`, `text`, необязательный `replyTo` | да (новый файл) | нет |
| `data/` остальные файлы | — | не менялись | да | нет |
| `DATA_FILES.message`, `DATA_MODULES` | нет записи | `messages/messages.json`, `MessagesModuleDef` добавлен | да | нет |
| `u7-app.ts` | нет `messages` | `MessageJsonRepo` на `${dbDir}/messages/messages.json` | да | нет |

**Проверенные пункты брифа**
1. **Бэкап.** `scripts/backup.sh` копирует все файлы `data/`, кроме списка `EXCLUDE`: `backup`, `backup-adhoc`, `oplog`, `replay`, `fixtures`, `sources`, `fullstack-js`. `messages` в списке нет, так что `data/messages/messages.json` попадёт в снимок сам. Правок скрипта не нужно. Сам запуск не проверял: запрещён.
2. **Файла нет до первой отправки.** `JsonFile.read()` на ENOENT возвращает `undefined`, а `MessageJsonRepo.rows()` отдаёт `[]`. `DataDirAudit` при отсутствии файла возвращает `missing: true, records: 0` и не считает это ошибкой.
3. **Создание каталога.** `JsonFile.write` делает `mkdir(dirname, {recursive:true})`, пишет во временный файл и делает `rename`. Это атомарно, каталог создаётся при первой записи.
4. **Существующие данные.** Из `*.state.ts` менялся только новый `message.state.ts`. State других модулей, `user`, `getUser` и их хранилища не затронуты, только документы состояния (`docs/state`). Миграция не нужна. Резервная копия нужна по общему правилу перед выкаткой (`bun run backup`, `before-deploy`), но специфического риска от этого среза нет.
5. **Откат кода.** Старый код не знает о `data/messages/` и не читает его. Файл останется на диске нетронутым, при повторной выкатке он прочитается. Откат безопасен. Данные из `messages.json` при откате не теряются, но недоступны, пока код не вернётся.
6. **`docs/ops/data.md`.** `data/messages/` добавлен в список незащищённых git живых данных (диф правит одну строку). Исправлять нечего.

**Риски и рекомендации**
- **Средний, не из-за данных, а из-за привычки:** `F.sensitive` на `text`. Это личная переписка пользователей, она ляжет в `data/messages/` и в снимки бэкапа и offsite. Бэкап шифруется или нет, я не проверял. Рекомендация: подтвердить, что offsite-контур server-ops допускает sensitive-данные (правило «F.sensitive — внешний контур» из памяти проекта). Для диффа это не блокер.
- **Низкий: единый файл на все сообщения.** Запись идёт «прочитать всё, переписать всё», как у остальных `*JsonRepo` в проекте. При росте переписки это станет узким местом и затратой на размер снимков. Рекомендация: записать в долг, не действие.
- **Низкий: тесты.** `message.json-repo.test.ts` содержит 2 теста: сохранить и прочитать, повторное чтение. Нет явных тестов «файла нет, чтение даёт `[]`» и «битая запись, `DataDirAudit` сообщает о ней». Пример на новом формате фикстурой в `data/fixtures` тоже не добавлен. Нужны тест на отсутствие файла в `message.json-repo.test.ts` и проверка `messages` в `runners/assembly/src/infra/data-dir-audit.test.ts` (там `messages` не упоминается). Старых записей нет, так что тест «старая запись → разбор» не требуется.
- **Низкий, чистота:** в `runners/assembly/package.json` зависимость `@u7-scl/be-messages` добавлена после `valibot`, нарушая алфавитный порядок. `bun.lock` обновлён.

Прежних рисков из брифа для переноса нет. Эскалации: нет.

Файлы: `/home/nur/dev/kalki/u7-school-my-profile/scripts/backup.sh`, `/home/nur/dev/kalki/u7-school-my-profile/backend/messages/src/infra/message.json-repo.ts`, `/home/nur/dev/kalki/u7-school-my-profile/runners/assembly/src/data-layout.ts`, `/home/nur/dev/kalki/u7-school-my-profile/runners/assembly/src/infra/data-dir-audit.ts`, `/home/nur/dev/kalki/u7-school-my-profile/docs/ops/data.md`.

### Ревью — dmg-reviewer (Opus, high)

Статус: готово

Ревью коммита `1222ad0`: новый модуль `messages`, diff `8bc990e..1222ad0`. Ошибок (error) и предупреждений (warn) нет. Есть только замечания уровня info: мелкие лишние проверки в тестах и неточные комментарии. Шкала роли переведена в твою так: blocker → error, major → warn, minor → info.

#### Замечания

| ID | файл:строка | суть | severity | рекомендация |
|---|---|---|---|---|
| TST-09 | `platform/domain/src/messages/message/message.rules.test.ts:558,594,613`; `backend/messages/src/message/uc/get-message.uc.test.ts:57` | Проверка `error.kind` (`conflict`/`not_found`) повторяет то, что уже объявлено в `ErrorDef`. Этот `expect` не уронит ни одна ошибка в коде модуля. | info | Убрать проверку `kind`. Код ошибки и payload оставить. |
| TST-08 | `backend/messages/src/message/uc/send-message.uc.test.ts:126` | В UC-тесте «фасад отвечает blocked» проверяется payload `{ toUserId }`. Payload собирает правило, и его уже проверяет `message.rules.test.ts` («адресат заблокировал бота…»). От UC здесь нужен только код ошибки и «ничего не записано». | info | Убрать проверку `error.payload`. |
| TST-09 | `backend/messages/src/message/uc/send-message.uc.test.ts:146` | Payload `USER_NOT_FOUND` собирает сам стаб в этом же тесте, то есть проверка проверяет стаб. А то, что `toUserId` уходит в фасад, уже проверяет `it` «адресата запрашивает фасад user по toUserId». | info | Убрать проверку `error.payload`, оставить код ошибки и «ничего не записано». |
| TST-09 | `platform/domain/src/messages/message/message.ar.test.ts:214` | Второй `pullEvents()` → `[]` проверяет поведение фреймворка: накопитель событий очищается. Код модуля здесь ни при чём. | info | Убрать строку и «единожды» из названия теста. |
| TST-08 | `platform/domain/src/messages/message/message.state.test.ts:721` | Случай «один непробельный символ — ок» ничего не добавляет: положительная ветка regex и длины уже покрыта случаем «ровно предельная длина» (1000 × 'я'). | info | Удалить строку из `test.each` или оставить сознательно как нижнюю границу. |
| CODE-04 | `backend/messages/src/message/message.repo.fake.ts:6-10` | JSDoc остался от шаблона. Он описывает выборки `find*` через `this.unanswered` и тесты ER/Job, но у порта нет ни `find*`, ни ER/Job. Комментарий вводит в заблуждение. | info | Сократить до «фейк порта; `findById` — по снимкам памяти» или удалить. |
| CODE-04 | `platform/domain/src/messages/message/message.state.ts:743-745`; `message.events.ts:386` | `D-119` стоит во второй части фразы, `D-63` — во втором предложении. Правило требует ставить D-NN в первом предложении блока. | info | Перечислить решения в первом предложении JSDoc. |
| CODE-04 | `backend/messages/src/message/message.fixture.ts:13` | «Запись нового формата» — старого формата у модуля нет, это осталось от шаблона. | info | «Запись: Алиса → Бобу, без ответа». |
| API-01 | `backend/messages/src/message/uc/send-message.uc.ts:93` | В `execute` ключ `replyTo` добавляется только при наличии — это ветка по входу в UC. Она повторяет то, что уже делает `MessageAr.create` (там ключ не пишется при `undefined`). `exactOptionalPropertyTypes` в `tsconfig.json` выключен, так что `replyTo` можно передать напрямую. | info | Передавать `replyTo` как есть. То же лишнее условие в `message.json-repo.test.ts:26`. |
| — | `backend/messages/src/message/uc/send-message.uc.ts:98` | `if (!created.ok) return created;` при `Result<MessageAr, never>` никогда не срабатывает. Так же сделано в `create-review.uc.ts:93`, и тип задан брифом (Р-1). | info | Оставить ради единообразия с образцом. Это не дефект. |
| — | `backend/messages/src/infra/message.json-repo.test.ts:16-30` | Помощник `make()` строит снимок через фикстуру и снова раскладывает его в вход `create`. Читается тяжело. | info | Собирать вход `create` прямо из `IDS`/`TEXT`. |
| question | `backend/messages/src/messages.module.test.ts` | По `testing.md` §3 smoke модуля идёт «на реальных репозиториях (временный каталог)», а здесь фейк и `StubFacade`, как решил бриф. Настоящий репозиторий покрывает oplog-сценарий сборки. | info | Принять решение брифа, но знать, что оно расходится с §3. |

#### Отступления авторов

1. **`dmg-core` из git в `backend/messages/package.json` — оправдано.** Все 21 пакет проекта и корень берут `git+ssh://…dmg-core.git#v0.18.0`. Генератор пишет `^${version}` независимо от того, как проект ставит пакет (`node_modules/dmg-core/src/cli/package-source.ts:100`, `moduleDependencies`). С `^0.18.0` `bun install` пошёл бы в npm-реестр. Это дефект генератора в `dmg-core`, вне границ среза: кандидат в `discussion.md` `dmg-core` — `gen.package` должен брать диапазон `dmg-core` из корневого `package.json` проекта. Мелочь: в пакете нет `version`, `module` и скриптов `lint`/`tslint`/`check`, а `test` идёт с `--pass-with-no-tests`, как у генератора. Корневой `check` гоняет lint, tsc и тесты от корня, поэтому это ни на что не влияет.
2. **`MessageAr.view()` сверх брифа — оправдано.** Так задумано во фреймворке: второй параметр `Aggregate<D, V>` и переопределение `view()` (D-44, `aggregate.ts:141-148`). В проекте так уже сделано у `course`, `stream` и `student`. Выход `getMessage` отличается от state: `messageId` вместо `uuid`, нет `version` и `updatedAt`. Значит, отображение где-то нужно, и Ar — правильное место. У вида один потребитель, и его покрывает `get-message.uc.test.ts` («адресат получает все поля», `toStrictEqual`).
3. **Длина текста проверяется только схемой — верно.** Вход `sendMessage.text` — это та же схема `MessageState.entries.text`. Разбор входа и ответ `INPUT_VALIDATION` делает фреймворк (`testing.md` §3 «Схемы», §5: тест Def и тест UC не должны повторять приём и отказ полей). Критерий 2 закрыт тестом `message.state.test.ts` и фреймворком. Это записано в JSDoc `SendMessageUcDef`.

#### Остальные пункты проверки

- **`contract.ts` и `index.ts`.** Контракт отдаёт ровно то, что требует Р-13: `MessagesModuleDef`, оба Def, `MessageEvents`, `MessageErrors`, `MessageView` и `MessageViewSchema`; у каждого экспорта написано «Кто/Зачем». Ar, Policy, Rules, State и константы есть только в `index.ts`. Прикладной слой импортирует из `@u7-scl/domain/messages`, сборка — из `/contract`.
- **Моки.** `mock<…>` нет, и это правильно. Фейк реализует `findById` через `this.restored`, как образцы `review`/`course` и `testing.md` §4. Тесты кладут данные через `seed`, без `_`, `as any` и игноров.
- **API-01 и API-07.** `if` по состоянию в UC нет. `fetch` пробрасывает ответ `getUser` (как `enroll-student.uc.ts:98`); `this.call` стоит в `fetch`. В `load` условная загрузка цели ответа — это решение брифа (Р-7). Остаётся одна лишняя ветка в `execute` (строка API-01 в таблице).
- **`docs/state`.** `bun run docs:gen --check`: «расхождений нет (файлов — 275)». Объявленное в diff совпадает с брифом: 8 модулей, `sendMessage` с `callers: user`, `policy: без ограничений`, `text` с меткой «чувствительное», 4 ошибки, 1 событие. На страницах `user` добавились только обратные ссылки.
- **Тесты модуля.** Посмотрены все 10 файлов. Распределение по уровням совпадает с таблицей брифа. Ссылок «Р-N», «Q-N» и слова «бриф» в коде и тестах нет (grep пуст).
- **Удаление `open-school.app.test.ts`.** У обоих тестов есть строка судьбы в брифе: список модулей и `dependsOn` держат `docs/state` и `arch:check` (MAN-15). Это сверено.

Дубль вне границ: не найден.

Проверенные ID: MAN-01, MAN-02, MAN-03, MAN-05, MAN-08, MAN-10, MAN-14; DOM-02, DOM-04, DOM-05, DOM-09, DOM-11, DOM-14, DOM-15, DOM-16, DOM-20; ERR-03, ERR-04; API-01, API-03, API-05, API-07; ARC-04, ARC-06, ARC-07; TST-02, TST-05, TST-08, TST-09; CODE-04; DOC-11; D-63, D-117, D-119, D-124. Критерии 1–13 брифа выполнены. Число тестов модуля — 37 вместо оценки брифа ≈25–30: разница за счёт раскрытия `test.each`.

Кандидат в машинную проверку: CODE-04 (D-NN не в первом предложении JSDoc) — уровень lint. Повторяется в срезах; вызывающему — сверить с реестром.

Проверки (запускал только на чтение, в `data/` ничего не писал):
- `bun test backend/messages platform/domain/src/messages runners/assembly/tests/u7-app.oplog.test.ts` — 59 pass, 0 fail.
- `bun run docs:gen --check` — расхождений нет.
- `bun run arch:check` — нарушений нет.
- `git status data/` чист, `data/messages/` не создан.
- Полный `bun run check` не запускал.

Эскалации: нет.
Сомнение: `node_modules/dmg-core/src/cli/package-source.ts` → `gen.package` всегда пишет `dmg-core: ^<version>`, а проект ставит пакет из git → можно брать диапазон из корневого `package.json` проекта → правка руками после каждого `gen module` уйдёт; цена — небольшая правка в `dmg-core` по `process/platform-edit.md`.
Навигация: откуда `gen` берёт версию зависимостей → `node_modules/dmg-core/src/cli/package-source.ts:95-107`, найдено поиском по коду, в гайде `gen.md` об этом ничего нет.

Файлы:
- /home/nur/dev/kalki/u7-school-my-profile/conductor/tracks/my-profile_20261209/slices/messages.md
- /home/nur/dev/kalki/u7-school-my-profile/backend/messages/src/message/uc/send-message.uc.ts
- /home/nur/dev/kalki/u7-school-my-profile/backend/messages/src/message/uc/send-message.uc.test.ts
- /home/nur/dev/kalki/u7-school-my-profile/backend/messages/src/message/message.repo.fake.ts
- /home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/messages/message/message.rules.test.ts
- /home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/messages/message/message.state.ts

### Решения orchestrator по аудиту и ревью

- Аудит, data-keeper, ревью: `error`/`warn` нет.
- Ревью, info: приняты все, кроме smoke модуля на фейке (решение брифа: реальный репозиторий покрыт oplog-сценарием сборки) и `if (!created.ok)` в `SendMessageUc` (единообразие с `create-review.uc.ts`). Правки — test-designer (тесты), api-author (`execute`, JSDoc фейка, порядок в `package.json`), domain-author (D-NN в первом предложении JSDoc).
- Аудит, info: `sendMessage`/`getMessage` не `personal` — по `delegation.md` §4 (сообщение не меняет доверие и не необратимо), пересмотреть при подключении делегирования; текст и имя в уведомлении Ф10 — только через `MdText`.
- data-keeper: offsite и `F.sensitive`, рост `messages.json` — в долг Q-1 (Ф12); тесты «файла нет → []» не добавлены — поведение `JsonFile` фреймворка.
- Дефекты `gen` (`dmg-core: ^version` из npm; отказ при существующем каталоге) — `summary.md` «Для хвостов приёмки».
