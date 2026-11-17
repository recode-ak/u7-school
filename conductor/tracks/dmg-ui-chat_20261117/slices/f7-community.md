# Бриф Ф7: f7-community — сообщество: сигналы и реакции

Репо: `~/dev/tools/dmg/dmg-ui`, база `1df9349`. Базовая линия: `bun run check` зелёный, 1635 pass, 14 снимков. Закрывает ФР-9, третье правило ФР-11, ФР-17 (что нужно сигналам сообщества), критерии 6 (общая часть), 7 (CH-03) и 4 (повтор события реакции). Гасит DEBT-UI-11.

Образцы:
- форма брифа — Ф6 (`f6-graph.md`);
- исполнитель на уровне приложения с системным вызывающим — `UiNotifier` (`packages/core/src/server/ui-notifier.ts:72-96`) и `RecipientList` (`recipient-list.ts:67-82`);
- отсев и лог без данных — `SeenIds` (`packages/chat-ui/src/conversation/seen-ids.ts`), `ConversationNotices` (`conversation-notices.ts:49-70`), `ConversationLog` (`conversation-log.ts`);
- граф — `ChatGraphProvider` и правило CH-02 (`src/graph/chat-graph-provider.ts`, `rules/entry-point.rule.ts`).

Черновик — `dmg-tech-lead`, решения — orchestrator. Фаза на Opus.

## Границы

- **Меняем (`packages/chat-ui`):**
  - `src/messenger/messenger.types.ts` — тип `CommunityPort` и необязательное поле `MessengerPort.community?` (D-UI-37 предусмотрел именно такую форму, `docs/decisions.md:107`); данные сигнала сообщества; при С4-A — сигнал `requested` в `messenger.const.ts:22-27`.
  - Новый каталог `src/community/`:
    - `community.types.ts` — `ChatCommunitySpec`, `ChatSignalSpec`, `ChatReactionSpec`, `CommunitySignal`, `CommunitiesSpec`;
    - `community.const.ts` — пределы и тексты;
    - `community-manifest.ts` — проверка манифестов, общая для поставщика и исполнителя;
    - `communities.ts` — исполнитель: вход сигналов и подписка реакций;
    - `community-signals.ts`, `community-reactions.ts`, `community-log.ts`;
    - тесты рядом.
  - `src/graph/`: `chat-kinds.ts`, `chat-props.ts`, `chat-ids.ts`, `chat-graph-provider.ts` и `.types.ts` (`ChatAppSpec.community?`), новый `rules/community-capabilities.rule.ts` (CH-03), тесты.
  - `src/index.ts` — экспорты.
  - `testing/messengers/memory-messenger.ts`, `.types.ts`, `.const.ts` — порт сообщества подставного мессенджера и записи журнала.
  - `checks/package-manifest.chat-ui.test.ts`, `checks/rule-catalog.test.ts`.
  - Документы — раздел «Решения пакета и документы».
- **Не трогаем:**
  - `packages/core`: правки ядра не ожидаются (п. 9 «Решений»); найдут red-тесты — запись `D-UI-N` и эскалация до правки;
  - беседа (`src/conversation/*`) — только переиспользуем `SeenIds`, `PeerQueues`, `Sha256`;
  - CH-01, CH-02, представления, страж лимитов;
  - `packages/tg-bot`, `acceptance/`, код u7-school;
  - учебный домен `dmg-core` (это отдельный репо).
- **Не делаем (границы фаз):** сигналы и операции Telegram через Bot API, его возможности сообщества и правила `TG` (Ф9); доставка ссылки-приглашения человеку (если С5-C); хранилище отсева, переживающее перезапуск (Т5); сообщество в запускаемом примере (Ф11).

## Решения брифа

### 1. Модель

Сигнал мессенджера вызывает объявленный UC, и только его. Реакция идёт по цепочке «событие домена → объявленный query UC → операции мессенджера». Сигнал никогда не исполняет операцию сообщества сам. Операция берёт цель (сообщество и человека) только из выхода query UC, не из payload события и не из сигнала. Это главный инвариант безопасности фазы: операции над группой по подделанному сигналу невозможны — путь к операции лежит через домен.

### 2. Манифесты (`src/community/community.types.ts`) — простые типы

```
CommunitySignal = { id: string; kind: CommunitySignalKind; community: string; member?: string }
  // данные мессенджера; community — непрозрачный handle группы, member — личность
  // транспорта участника (вступил/вышел — он сам; бота добавили/убрали — кто это сделал)
ChatSignalSpec = { name; label; description; signal: CommunitySignalKind; uc: AnyUseCaseDef /* command */;
                   input: Readonly<Record<string, 'community' | 'person'>>; strangers?: boolean }
ChatReactionSpec = { name; label; description; event: AnyEventDef; uc: AnyUseCaseDef /* query */;
                     input: Readonly<Record<string, string>> /* поле входа UC → поле payload, как RecipientsSpec */;
                     operation: CommunityOperation;
                     targets: { community: string; person: string } /* поля выхода UC: объект или элементы массива */ }
ChatCommunitySpec = { signals?: readonly ChatSignalSpec[]; reactions?: readonly ChatReactionSpec[] }
```

- Один объект `ChatCommunitySpec` получают и граф (`ChatAppSpec.community?`), и исполнитель (`CommunitiesSpec.community`). Две копии манифеста не могут разойтись (Т3).
- Значения в UC приходят ключами домена (С1-A): `community` — ключ домена сообщества (из порта `keys`), `person` — uuid (из порта `people`).
- `CommunityManifest` проверяет манифест при сборке, и поставщик, и исполнитель бросают одинаково. Сборка падает, если:
  - имя сигнала или реакции повторено в приложении или не сегмент `GraphId`;
  - UC или событие вне приложения — проверка по `DefIndex.from(app.set.app.modules)`, как `RecipientList` (`recipient-list.ts:31-43`);
  - `input` или `targets` пусты.
- Текст броска — имя приложения и манифеста, без значений.

### 3. Порт сообщества (`messenger.types.ts`)

```
CommunityPort = {
  exclude(community: string, member: string): Promise<Delivery<void>>;
  invite(community: string, member: string): Promise<Delivery<void>>;
  approve(community: string, member: string): Promise<Delivery<void>>;
  // inviteLink — по ответу С5
}
MessengerPort.community?: CommunityPort
```

- Недоставка — значение `Delivery`, как у прочих операций порта (D-UI-37). Бросок порта — дефект.
- Способ исполнения выбирает мессенджер: исключить насовсем или мягко (ban + unban, как сейчас в боте, `runners/u7-bot/src/controllers/streams/stories/inactivity.story.ts:175-180` в u7-school) — решает Ф9.
- Исполнитель ходит в порт напрямую, без `LimitedMessenger`: текста у операций нет.

### 4. Исполнитель `Communities<U>` (`communities.ts`) — один на приложение мессенджера, как `Conversations` и `UiNotifier`

```
CommunitiesSpec<U> = {
  app: AnyUiAppDef; community: ChatCommunitySpec; messenger: MessengerPort;
  dispatch: UcDispatch<U>; context: ServerContext;
  people(member): Promise<uuid | undefined>;  members(uuid): Promise<member | undefined>;   // С1
  keys(handle): Promise<key | undefined>;     handles(key): Promise<handle | undefined>;
  requestIds?: () => string; limit?: { signals?: number; reactions?: number }
}
class Communities<U> { receive(signal: CommunitySignal): Promise<void>; start(): () => void }
```

- **Сборка бросает (Т7):**
  - манифест не прошёл `CommunityManifest`;
  - UC сигнала не command, UC реакции не query;
  - у UC нет `system` в `callers`;
  - сигнал или операция манифеста не объявлены в `messenger.capabilities.community` — исполнительная пара к CH-03;
  - манифест есть, а `messenger.community` нет.
- **Вызывающий (С2-A, Т9):** `new SystemCaller({ kind: 'app', module: app.set.name, name: <id узла сигнала или реакции> })` без человека — как `RecipientList` (`recipient-list.ts:67-71`). В логе операций видно, какой узел вызвал UC.
- **След.** У сигнала — `Trace.fromRequest({ requestId, channel: { name: app.channel } })`, как у бесед (`conversations.ts:92-99`). У реакции — `Trace.fromEvent(envelope)`.
- **Сигнал (`receive`, не бросает — ERR-01):**
  1. пределы: `id` ≤ `MAX_SIGNAL_ID`, `community` 1…`MAX_PEER_LENGTH`, `member` ≤ `MAX_PEER_LENGTH` (`conversation.const.ts:16,19`); иначе `warn` с причиной;
  2. манифестов с этим видом нет — ничего;
  3. отсев по `id` — `SeenIds` с пределом; id принимается до исполнения, как в беседе (`conversation.ts:184`);
  4. очередь на сообщество — `PeerQueues` по handle;
  5. `keys(handle)`: нет ключа — `warn` «незнакомое сообщество», UC не вызывается;
  6. `people(member)`: нет uuid — незнакомый человек (С3);
  7. вход UC собирается по `input` → `dispatch.dispatch({ module, uc, input, caller, trace })`. Отказ — `warn` с кодом, бросок бэкенда — `error` с именем ошибки.
  - Личность — только из `member` через `people`. Uuid в данных сигнала нет.
- **Реакция (`start`, одна подписка на событие, повторный `start` без остановки бросает — как `ui-notifier.ts:72-77`):**
  1. подписка — `EventSubscriber` платформы (`dmg-core/app`, D-98 `dmg-core`), `new EventSubscriber(context, <источник>)` и `on(def, (envelope, trace) => …)`, как `UiNotifier` (`ui-notifier.ts:65,79`) (Т2 — решено иначе, чем в черновике);
  2. обработчик тотален: ловит всё. Иначе подписчик платформы пишет в лог `message` броска (`dmg-core/src/app/events/event-subscriber.ts:55-68`), а там могут быть данные;
  3. вход query UC — поля payload по `input`;
  4. выход — `uc.restoreResult(wire)`, как `recipient-list.ts:79`; строки — объект или элементы массива, не больше `MAX_TARGETS`;
  5. цель — строковые поля `targets.community` (ключ) и `targets.person` (uuid); не по форме — строка пропускается с `warn`;
  6. `handles(key)` и `members(uuid)`: нет значения — `warn`, операции нет;
  7. отсев — ключ `Sha256.hex(JSON.stringify([id реакции, eventId, key, uuid]))`, проверка до операции, приём после успешной, как у уведомления (`conversation-notices.ts:49-70`): повтор после недоставки исполнится;
  8. операции одного сообщества идут в очереди `PeerQueues` по ключу — повторы одного события не гонятся друг с другом.
  - Command UC по событию не вызывается: тип проверяет сборка (Т7), в графе — UI-10 (п. 5).
- **Лог (`CommunityLog`, источник `chat-ui`):** в `meta` — имя мессенджера, вид сигнала или `id` узла реакции, имя события, причина, код отказа, имя ошибки. Нет handle, member, uuid, ключа, id сигнала, payload, текста броска (ERR-07). `eventId` — как в `UiNotifier` (`ui-notifier.ts:243-247`); если аудит против — убрать.
- **Наблюдатель ядра** (`UiObserver`) не пишется: виды записей принадлежат ядру (Т10).

### 5. Граф (`chat-kinds.ts`, `chat-props.ts`, `chat-ids.ts`, `chat-graph-provider.ts`)

| Вид | Узел или ребро | `id` | `props` |
|---|---|---|---|
| `chatSignal` | сигнал сообщества под приложением | `<app>/signal-<имя>` | `{ signal }` |
| `chatReaction` | реакция под приложением | `<app>/reaction-<имя>` | `{ operation }` |
| `invokes` (вид ядра) | сигнал → UC (`DomainIds.operation`) | | |
| `notifiedBy` (вид ядра) | реакция → событие (`DomainIds.event`) | | |
| `reads` (вид ядра) | реакция → query UC | | |

- Почему рёбра ядра: гайд уже предписывает их узлам канала (`docs/guides/channel-package.md:130`), описание `invokes` в ядре называет «сигнал канала» (`packages/core/src/graph/ui-kinds.ts:117`). Тогда правило UI-10 само ловит реакцию, которая читает command UC (`packages/core/src/graph/rules/event-node-command.rule.ts:16-28`: любой узел с `notifiedBy`), UI-11 считает вызов. UI-12 смотрит только узлы ядра (`docs/reference/rules.md:78`), служебные UC узлам канала разрешены.
- Поставщик бросает только по п. 2 (`CommunityManifest`). Тип UC не проверяет: строку в отчёте даёт UI-10, а бросок поставщика спрятал бы её (Т8).
- UC или событие вне приложения — бросок обязателен: UI-22 видит только рёбра поставщика `dmg-ui` (`orphan-reference.rule.ts:52`), ребро `dmg-ui-chat` к сироте молчало бы.

### 6. CH-03 — «сигнал или реакция только в приложении мессенджера, который их умеет» (`rules/community-capabilities.rule.ts`)

- По узлам `uiApp` берутся дочерние `chatSignal` и `chatReaction` и сверяются с `community.signals` или `community.operations` свойств узла `chatMessenger` того же приложения (схема `MessengerCapabilitiesSchema`).
- Тексты (без данных; `<app>` — `id` узла приложения, как у CH-02):
  - `приложение <app>: сигнал <id> (<вид>) — мессенджер <name> его не принимает`
  - `приложение <app>: реакция <id> (<операция>) — мессенджер <name> её не исполняет`
- Свойства не по схеме: CH-03 молчит, строку уже даёт CH-01 («возможности мессенджера не по схеме»). `check` не бросает. Узел не прямо под приложением не проверяется.
- `rules()` поставщика отдаёт CH-01…CH-03.

### 7. Подставной мессенджер

- `MemoryMessenger.editing()` получает `community` — порт с записью журнала `{ op: 'community', operation, community, member }`. `failNext` действует и на операции сообщества.
- У `windowed` порта нет, возможности пустые (`memory-messenger.const.ts:68`): это и есть сцена нарушения CH-03.
- Сейчас `editing` объявляет все четыре операции (`memory-messenger.const.ts:52-55`), а порта у него нет. Ф7 убирает это расхождение.

### 8. Учебный пример

`ExampleDialogArch` (`testing/example/example-dialog.arch.ts:30-49`) сообщество не получает: в учебном домене `dmg-core` нет сообщества (Т11). Сцены графа и исполнителя собирают свои `ChatGraphProvider` и `Communities` на Def учебного домена.

### 9. Ядро

Нужное уже публично:
- `SystemCaller` и `Trace` — корень `dmg-core`;
- `DefIndex`, `DomainIds` — `dmg-core/graph`, разрешён в `chat-ui/src` (`checks/core-import-scanner.ts:200-211`);
- `UcDispatch`, `ServerContext` — `dmg-ui/server`.

Правки `packages/core` нет. `ChannelNode` и `UiSession.on` (`server.types.ts:58-63`, `ui-session.ts:98-110`) остаются — О2. Ответ на ФР-17 «что потребуют сигналы сообщества» — «ничего», записывается в D-UI-59.

## Шаги

Коммит — на каждый шаг автора. Гейт `bun run check` запускает orchestrator. Red-тесты шага входят в коммит автора. `dmg-test-designer` вызывается перед каждым авторским шагом (A1→B, A2→C): комплект красный только до своего автора. Авторы — `general-purpose` (Opus) с выжимкой правил. Порядок «граф → исполнитель» обратен порядку задач плана — Т1.

1. **A1 — `dmg-test-designer`: манифесты, граф, CH-03** (сценарии 1–9). Красные — только новые тесты; 1635 прежних и 14 снимков зелёные.
2. **B — автор: манифесты и граф** (задача плана «Правило возможностей и узлы графа»):
   - `community.types.ts` (формы п. 2), `community-manifest.ts`;
   - виды `chatSignal`, `chatReaction`, `ChatIds.signal/reaction`, схемы свойств; `ChatAppSpec.community?`; узлы и рёбра; CH-03;
   - `rules.md` — строка CH-03 и ограничения; D-UI-60; уточнить D-UI-57;
   - `channel-package.md` §5 п. 3–4; README; `llms.txt`.
3. **A2 — `dmg-test-designer`: порт, исполнитель, отсев** (сценарии 10–28).
4. **C — автор: исполнитель** (задача плана «Манифесты и исполнитель сообщества»):
   - `CommunityPort`, `MessengerPort.community?`; `MemoryMessenger` с портом;
   - `Communities`, `CommunitySignals`, `CommunityReactions`, `CommunityLog`, константы; экспорты; `package-manifest.chat-ui.test.ts`;
   - D-UI-59; уточнить D-UI-37 и D-UI-38;
   - `debt.md`: удалить DEBT-UI-11, добавить DEBT-UI-24 (отсев в памяти), при С5-C — DEBT-UI-25;
   - `channel-package.md` §7; README; `llms.txt`; `bun run smoke git+file://$PWD#<sha>`.
5. **D — `dmg-security-auditor` (Opus):** диапазон `1df9349..<C>`, фокус — «Безопасность» ниже.
6. **E — `dmg-reviewer` (Opus)**, затем F — правки по ревью и аудиту.

Red-тест, который требует правки ядра, — стоп и эскалация orchestrator (ФР-17).

**Безопасность (для аудита):**
- личность участника — только `people(member)`;
- незнакомый — по С3;
- сигнал не исполняет операцию; цели реакции — только выход query UC;
- UC — только объявленные Def, не по строкам извне;
- пределы длины и памяти;
- обработчик события не бросает;
- лог без данных;
- системный вызывающий не строится из данных сигнала;
- незнакомое сообщество — без вызова.

## Red-тесты (для `dmg-test-designer`)

Файлы:
- `src/graph/chat-graph-provider.test.ts` (сцены сообщества);
- `src/graph/rules/community-capabilities.rule.test.ts`;
- `src/community/community-manifest.test.ts`, `communities.test.ts`;
- `testing/messengers/memory-messenger.test.ts`;
- `checks/rule-catalog.test.ts`.

Сцены графа — `ArchReport.of(app)` из `dmg-ui/testing/fixtures`. Сцены исполнителя:
- сигнал — на настоящем `ExampleApp` с `RemoveUserUcDef` (command, `system`, `allowAll`), проверка по логу операций (`oplogRecords`);
- реакция — `GetTaskUcDef` (query, `system`) через подставной `UcDispatch` с выходом по схеме `TaskState` (`community` ← `uuid`, `person` ← `ownerId`);
- тот же вызов на настоящем приложении отказывает политикой `canManage` — это сцена «отказ query UC».
- Шина — `AwaitingBus` (`dmg-core/testing`), без таймеров (TST-04).

**A1 — манифесты, граф, CH-03**
1. «узлы `chatSignal` и `chatReaction` под приложением: `id` `<app>/signal-<имя>`, `<app>/reaction-<имя>`; `props` — `{ signal }` и `{ operation }`; поставщик `dmg-ui-chat`».
2. «рёбра: `invokes` от сигнала к UC; `notifiedBy` от реакции к событию; `reads` от реакции к query UC — концы по `DomainIds`».
3. «реакция читает command UC — UI-10 в отчёте, код 1, строка `UI-10: <app>/reaction-<имя> привязан к событию и вызывает command UC <uc>`; поставщик не бросает».
4. «ошибки сборки `CommunityManifest` и поставщика: повтор имени; имя не сегмент; UC или событие вне приложения; пустые `input` или `targets` — бросок с именем приложения и манифеста, без значений».
5. CH-03: «реакция в `exampleWindowed` — код 1, строка `CH-03: приложение exampleWindowed: реакция exampleWindowed/reaction-<имя> (exclude) — мессенджер memory-windowed её не исполняет`»; «сигнал там же — строка про сигнал»; «два приложения — нарушение только у `exampleWindowed`»; «`exampleDialog` с теми же манифестами — молчит».
6. «свойства `chatMessenger` или `chatReaction` не по схеме — `check` не бросает; при плохих возможностях CH-03 молчит, строку даёт CH-01»; «узел сигнала не прямо под приложением CH-03 не проверяет».
7. «текст CH-03 без данных» (ERR-07).
8. `rule-catalog.test.ts`: «CH-03 в коде и в `rules.md` совпадают» (реальный репо).
9. «граф собирается документом `dmg-core graph`; без `community` у приложений граф прежний: `arch:check example: нарушений — 0`».

**A2 — порт, исполнитель, отсев** (номера продолжают)
10. «сигнал `left` известного участника вызывает объявленный UC: в логе операций `removeUser` с вызывающим `{ kind: 'system', from: { kind: 'app', module: 'exampleUi', name: 'exampleDialog/signal-<имя>' } }`, вход — `userId` из `people`, `communityId` из `keys`».
11. «личность — только из транспорта: uuid берётся `people(member)`, в данных сигнала его нет; другой `member` — другой uuid».
12. «незнакомый: без `strangers` UC не вызывается, `warn` без данных; с `strangers: true` — UC вызывается без поля человека» (по ответу С3).
13. «незнакомое сообщество (`keys` → `undefined`) — UC не вызывается, `warn`».
14. «повтор сигнала по `id` — UC один раз; предел: после `limit.signals + 1` разных id первый исполняется снова» (критерий 4).
15. «пределы сигнала: `id`, `community`, `member` длиннее предела или пустой `community` — UC не вызывается, порт не тронут, `warn` с причиной».
16. «сигнал не исполняет операцию сообщества: журнал порта пуст при любом сигнале» (инвариант п. 1).
17. «вид сигнала без манифеста — ничего».
18. «событие → query UC с системным вызывающим от `<app>/reaction-<имя>` (запрос подставного `UcDispatch`) → операция порта с `handles(key)` и `members(uuid)`».
19. «цели — только из выхода: payload с другим uuid в цель не идёт».
20. «выход — массив: операция на каждую строку; строка не по форме пропущена с `warn`; строк больше `MAX_TARGETS` — лишние отброшены с `warn`».
21. «повтор события (тот же `eventId`) — операция один раз; после недоставки повтор доходит; предел: после `limit.reactions + 1` ключей самый давний исполняется снова» (критерий 4).
22. «два одновременных повтора одного события — операция один раз» (очередь сообщества).
23. «нет handle или member — `warn`, операции нет; отказ query UC — `warn` с кодом (сцена политики на настоящем приложении); бросок `dispatch` или порта — `error` с именем ошибки; от подписчика платформы записи „обработчик события … упал“ нет».
24. «лог без данных: ни одна запись не содержит handle, member, uuid, ключ сообщества, id сигнала, payload» (ERR-07).
25. «`start()` дважды — бросок; после отписки события не исполняются; две реакции на одно событие — одна подписка, каждая реакция исполняется один раз».
26. «сборка `Communities` бросает: UC реакции command; UC сигнала query; нет `system` в `callers`; операции или сигнала нет в возможностях; манифест есть, порта `community` нет».
27. `memory-messenger.test.ts`: «у `editing` есть порт сообщества, журнал пишет операцию; `failNext` — недоставка операции; у `windowed` порта нет».
28. `package-manifest.chat-ui.test.ts`: «`Communities` в составе входа».

## Было → станет

| Было | Станет |
|---|---|
| `CommunitySignal`, `CommunityOperation` — «место», порта нет (`messenger.types.ts:61-69`, `:96-122`) | `CommunityPort` полем `MessengerPort.community?`; данные сигнала `CommunitySignal`, вид — `CommunitySignalKind` (Т4) |
| сигналы не от экрана — `UiSession.on` и `ChannelNode`: подписка на сессию личности, вызывающий — человек (DEBT-UI-11, `debt.md:63-66`) | манифесты `chat-ui` и исполнитель `Communities` на уровне приложения: одна подписка, системный вызывающий; узлы графа |
| поставщик `dmg-ui-chat`: 3 вида узлов, 2 вида рёбер, CH-01 и CH-02 | плюс `chatSignal`, `chatReaction`, рёбра ядра `invokes`, `notifiedBy`, `reads`; CH-03 |
| `ChatAppSpec` — `app`, `views`, `capabilities`, `entryPoints?` | плюс `community?` |
| `MemoryMessenger.editing` объявляет 4 операции, порта нет | порт с журналом |
| `dmg-ui/chat-ui` — 19 значений | плюс `Communities` |
| `rules.md`: CH-01, CH-02 | плюс CH-03 |

## Сохраняемое поведение

- 14 снимков байт в байт (`git diff 1df9349 -- packages/chat-ui/testing/example/__snapshots__` пуст).
- Беседа, уведомления, CH-01 и CH-02 не меняются. `arch:check example: нарушений — 0` (`testing/example/example-graph.test.ts:17-25`). `packages/core` без изменений.
- Тесты, закрепляющие состав:
  - `checks/package-manifest.chat-ui.test.ts:9-29` — плюс `Communities`; вход `testing` — те же 5 значений;
  - `testing/messengers/memory-messenger.test.ts:56-67` — точные списки сигналов и операций `editing`: меняется при С4-A (`requested`) и при С5;
  - `src/messenger/capabilities-schema.test.ts:182-195` — неизвестный сигнал `banned` остаётся неизвестным;
  - `checks/core-import-scanner.chat-ui.test.ts:37` — `dmg-core/app` в `chat-ui/src` запрещён; при Т2-A тест меняется, при Т2-B — нет;
  - `checks/rule-catalog.test.ts` — CH-03 на реальном репо;
  - `src/graph/chat-graph-provider.test.ts:232-252` — `arrayContaining`, не ломается, расширить новыми видами и CH-03;
  - `example-graph.test.ts:37-44` — фильтр по поставщику `dmg-ui`, не затронут;
  - `channel-word-scanner.chat-ui.test.ts`, `CoreImportScanner`, `PackageDirections`, `DocsLinkChecker`, `TrackReferenceScanner` — на новых файлах.
- Сценарии нынешнего бота (источник, не устройство; файлы u7-school):
  - вступил незнакомый → уведомление ментору; вышел действующий студент → уведомление ментору (`runners/u7-bot/src/controllers/streams/controller.ts:43-110`);
  - `student.abandoned` → исключение из группы (`inactivity.story.ts:159-198`);
  - автоподключение к группе по `student.enrolled` (`conductor/roadmap/dmg-ui-entry.md:75-77`).
  - Модель Ф7 покрывает их; имя незнакомого — по С3, ссылка — по С5.

## Внешние зависимости

- `dmg-core` (корень): `SystemCaller(from, person?)` (`node_modules/dmg-core/src/kernel/caller/caller.ts:277`), `Trace.fromRequest`, `Trace.fromEvent`.
  - Системный вызов без субъекта разрешается только явно: `allowAll` или `checkPolicy` — `docs/reference/caller.md` §2 п. 3 пакета `dmg-core`.
  - Отсев повторов command UC по `requestId` у вызывающего `system` не действует — D-56 `dmg-core`. Поэтому отсев сигналов — свой.
- `dmg-core/graph`: `DefIndex`, `DomainIds`, `GraphRule`, `GraphId`.
- `dmg-ui/server`: `UcDispatch` и `UcRequest` (`ucs-dispatch.types.ts:11-23`), `ServerContext` (`bus.subscribe`, `logger`).
- `dmg-ui/graph`: `UI_EDGE_KINDS` (`invokes`, `notifiedBy`, `reads`); правила UI-10, UI-11, UI-12 ядра.
- Внутри `chat-ui`: `SeenIds`, `PeerQueues`, `Sha256`, `MAX_SIGNAL_ID`, `MAX_PEER_LENGTH`, `MessengerCapabilitiesSchema`, `ChatIds`.
- Проект (Ф9, веха школы):
  - UC сигналов и реакций с `callers: ['system']` и явной политикой;
  - порты `people`, `members`, `keys`, `handles`;
  - `tg-bot` строит `CommunitySignal` из `chat_member`, `my_chat_member` (и `chat_join_request` при С4-A) и исполняет `CommunityPort` через Bot API.

## Решения пакета и документы

`docs/decisions.md`, после D-UI-58 (последний выданный):
- **D-UI-59. Сообщество: манифесты и исполнитель.**
  - Состав: `ChatCommunitySpec`; `Communities` на приложение; системный вызывающий от узла.
  - Порты `people`/`members`, `keys`/`handles` — домен видит только свои ключи; незнакомый человек; незнакомое сообщество.
  - Отсев сигналов по `id` (до исполнения) и реакций по ключу (после успешной операции), пределы, очередь на сообщество; одна подписка на событие; обработчик не бросает; лог без данных.
  - Цели — только выход query UC.
  - Ядро не правилось — ответ ФР-17.
  - *Отвергнуто:* `UiSession.on` и `ChannelNode` — подписка на личность, вызывающий-человек; handle группы в домене (С1-B); человек как вызывающий (С2-B, С2-C).
  - Уточнить D-UI-37 (порт появился полем `community?`) и D-UI-38 (сигнал `requested` при С4-A).
- **D-UI-60. Граф сообщества и CH-03.**
  - Узлы `chatSignal`, `chatReaction`; рёбра ядра `invokes`, `notifiedBy`, `reads` — UI-10 охраняет реакцию.
  - Бросок поставщика на «вне приложения» — UI-22 рёбра канала не видит.
  - CH-03 сверяет со свойствами `chatMessenger`.
  - Уточнить D-UI-57 (виды).
- `debt.md`:
  - удалить DEBT-UI-11 (закрыт; «Последний выданный ID» — по новым);
  - **DEBT-UI-24** — Место: `community-signals.ts`, `community-reactions.ts`; Суть: отсев сигналов и реакций в памяти, после перезапуска повтор исполнится; Триггер: мессенджер или outbox с повторной доставкой после рестарта; Погашает: порт хранилища отсева;
  - при С5-C — **DEBT-UI-25**: ссылка-приглашение не исполняется.
- `docs/reference/rules.md`:
  - строка CH-03;
  - «Ограничения правил»: CH-03 не видит, есть ли у мессенджера порт (это проверяет сборка `Communities`); CH-03 молчит при свойствах не по схеме (строка — CH-01); `input` сигнала и реакции не сверяется со схемой UC и payload (как UI-18, DEBT-UI-4); возможности, не годные беседе, ловит сборка `Conversations`, не граф (О4).
- `docs/guides/channel-package.md`:
  - §5 п. 3 — CH-03;
  - §5 п. 4 — у мессенджеров сигналы и реакции объявляются манифестами `chat-ui`; `ChannelNode` — для прочих каналов;
  - §7 — пункт про `on` узла канала; плюс инварианты сообщества;
  - §11 — сцена CH-03.
- `README.md:49` — состав входа; `llms.txt:3` — `packages/chat-ui/src/community`.

## Открытые вопросы

**Решения (2026-11-17).** С1, С2, С4 — вариант A, orchestrator без вопроса (правило «очевидные выбирай сам»): у A прецеденты прошлых фаз (порты `people`/`peers` Ф5 — С1, `RecipientList` — С2) и нейтральность домена к мессенджеру; С4-A — без сигнала заявки операция «принять» мертва. **С3 — A, ответ Нурболата (herald `q_sh06pf91kw`).** **С5 — C, ответ Нурболата (herald `q_85ex2w3wq5`):** операция «выдать ссылку» объявлена (тип, возможности, граф), исполнитель её не исполняет — бросок сборки «не реализовано», DEBT-UI-25; решение — на вехе школы вместе с сообщением о зачислении. Очевидные О1–О5 подтверждены. Тактические — по рекомендации, кроме Т2 (A вместо B, см. ниже). Таблица — в `summary.md` трека.

Ориентир переигрывания: «дёшево» — одна-две правки одного класса и тестов; «средне» — форма и несколько тестов; «дорого» — формы, на которые опираются Ф9 и веха школы.

### Стратегические (для Нурболата)

- **С1. Кто знает адрес группы в мессенджере.**
  - Ситуация: у потока есть группа в Telegram. Сейчас домен хранит её номер (`telegramGroupId`, поиск `FindStreamByTelegramGroup` в `runners/u7-bot/src/controllers/streams/controller.ts:48-52` u7-school).
  - Что видит автор проекта: какие поля у UC сигналов и реакций и какие порты он пишет при сборке.
  - **A (рекомендую): домен знает только свои ключи (uuid потока, uuid человека).** Проект даёт четыре перевода «ключ ↔ мессенджер»: `people`/`members` для людей, `keys`/`handles` для групп — так же, как `people`/`peers` у бесед в Ф5. Последствия: домен не знает мессенджеров, второй мессенджер не требует поля в домене; подставной номер группы до домена не доходит. Группа, которую домен не знает, сигнал не обрабатывает: «бота добавили в новую группу» домен не увидит, связывает группу с потоком админ на экране (так и сейчас).
  - **B: домен хранит непрозрачный номер группы.** Выход query UC даёт номер напрямую, сигнал передаёт номер в UC. Проще для проекта (два порта вместо четырёх), но домен знает адреса мессенджера, у Slack — второе поле.
  - Переиграть A→B: средне до Ф9, дорого после вехи школы.
- **С2. От чьего имени сигнал вызывает UC.**
  - Ситуация: «Иван вступил в группу» — в домене вызывается UC.
  - **A (рекомендую): от системы (`callers: ['system']`), uuid Ивана — полем входа.** Так уже сделаны получатели уведомлений. Иван ничего не просил у домена; политика UC — явная (`allowAll` или своя проверка).
  - **B: от системы, «за ней» — Иван.** Политика видит Ивана субъектом и может отказать там, где он ни при чём.
  - **C: от Ивана напрямую.** UC выглядит так, будто Иван нажал кнопку; незнакомый — гость.
  - Переиграть: дёшево до вехи школы — UC сигналов ещё не написаны.
- **С3. Что домен узнаёт о незнакомом человеке.**
  - Ситуация: в группу потока вступил человек, которого нет в базе. Сейчас ментор получает «вступил неизвестный: Имя (@ник)» (`controller.ts:62-71`).
  - **A (рекомендую): по умолчанию UC не вызывается; манифест сигнала вправе включить незнакомых (`strangers: true`) — тогда UC получает только «кто-то вступил в группу X», без данных мессенджера.** Последствие: ментор узнает факт, но не имя — это меняет поведение для пользователя.
  - **B: как A, плюс отображаемое имя из мессенджера полем входа** (строка извне: предел длины, экранирование при показе; персональные данные идут в домен и лог операций).
  - **C: всегда вызывать.**
  - Переиграть A→B: дёшево — поле добавляется без слома; решать на вехе школы по сценарию ментора.
- **С4. Принять заявку на вступление — нужен сигнал «заявка».**
  - Ситуация: в spec есть операция «принять заявку», но среди сигналов нет «человек подал заявку» (`messenger.types.ts:62`). Без него домен не узнает о заявке. Сценарий школы: студент жмёт ссылку группы → заявка → домен видит, что он зачислен → бот принимает.
  - **A (рекомендую): добавить сигнал `requested` сейчас.** Правка списка и схемы, тесты состава (`memory-messenger.test.ts:56-61`).
  - **B: только операция, сигнал — в Ф9 вместе с Telegram.**
  - **C: оставить как есть.** «Принять» — пустая операция.
  - Переиграть: дёшево до тега.
- **С5. Ссылка-приглашение: кому и как она приходит.**
  - Ситуация: «выдать ссылку» создаёт ссылку, но в модели ей некуда идти. Запись вехи школы просит не дублировать сообщение о зачислении (`conductor/roadmap/dmg-ui-entry.md:77`).
  - **A: полностью.** Ссылка уходит человеку в личный чат через узел бесед, текст — из представления реакции. Больше кода, трогает беседу.
  - **B: ссылка уходит напрямую через `notify` порта**, мимо беседы. Следующий экран беседы может оказаться выше ссылки.
  - **C (рекомендую): в Ф7 операция объявлена (тип, возможности, граф), исполнитель её не исполняет — бросок сборки «не реализовано», запись DEBT-UI-25.** Решение — на вехе школы вместе с сообщением о зачислении; у Telegram автоподключение закрывает «принять заявку» (С4).
  - Последствие C: из четырёх операций ФР-9 в Ф7 работают три.
  - Переиграть C→A: дёшево до вехи школы, добавляется без слома.

### Очевидные — решить по рекомендации

- **О1. (очевидный — решить по рекомендации)** Порт сообщества — необязательное поле `MessengerPort.community?`: так записано в D-UI-37 (`docs/decisions.md:107`).
- **О2. (очевидный — решить по рекомендации)** Ядро не правится. Нужное публично (п. 9 «Решений»). `ChannelNode` и `UiSession.on` остаются: ФР-17 разрешает правку ядра только по находке red-тестов, а удалить их — сломать вход `dmg-ui/server` версии `v0.1.0`. DEBT-UI-11 закрывается записью в D-UI-59.
- **О3. (очевидный — решить по рекомендации)** Рёбра сообщества — виды ядра `invokes`, `notifiedBy`, `reads`: так велит гайд (`channel-package.md:130`), и UI-10 охраняет реакцию без своего правила.
- **О4. (очевидный — решить по рекомендации)** Возможности, не годные беседе (`options.max < 3`, `options.ref < 16`, `src/conversation/conversation.ts:138-153`) — не в CH-03 и не отдельным правилом в Ф7. В spec этого нет, ошибку ловит сборка `Conversations` при старте. В фазе — строка в «Ограничения правил». Отдельное CH-04 — дёшево позже.
- **О5. (очевидный — решить по рекомендации)** Цели реакции — только из выхода query UC, не из payload: так требует ФР-9. Цена: где payload уже несёт обе цели (`student.abandoned`), будет лишнее чтение.

### Тактические

- **Т1.** Порядок «граф (B) → исполнитель (C)», обратный плану: форму манифеста закрепляет простой потребитель, исполнитель строится на ней. Аудит — после обоих.
- **Т2 (решено иначе, чем в черновике: A).** Подписка — `EventSubscriber` из `dmg-core/app` (D-98 `dmg-core`: подписка внешнего слоя — через него), обработчик всё равно тотален. Правка зоны `chat-ui/src` в `checks/core-import-scanner.ts:200-211` (в `allowed` — `dmg-core/app`) и теста `core-import-scanner.chat-ui.test.ts:37` (теперь запрещён — другой вход, например `dmg-core/testing`). Почему: голый `bus.subscribe` — вторая копия страховки платформы (ловля синхронного броска, промис шине, след события, `close()`), которая молча разойдётся с ней; ядро (`UiNotifier`) уже идёт этим путём. Черновик предлагал B, чтобы не трогать зону сканера, — правка зоны однострочная и осознанная.
- **Т3.** Один объект `ChatCommunitySpec` для графа и исполнителя (а не `signals?`/`reactions?` прямо в `ChatAppSpec`, как предполагал бриф Ф6 в «Рисках»).
- **Т4.** Имена: `Communities`, `CommunityPort`, `CommunitySignal` (данные, как `ConversationSignal`); нынешний `CommunitySignal` (вид) переименовать в `CommunitySignalKind` до `v0.2.0`; порты `people`, `members`, `keys`, `handles`.
- **Т5.** Отсев: сигналы — `SeenIds` по `id`, предел `MAX_COMMUNITY_SIGNALS = 1024`; реакции — ключ SHA-256, предел `MAX_REACTED = 1024`; в памяти (DEBT-UI-24). Хранилище отсева — не в Ф7.
- **Т6.** Пределы: `MAX_SIGNAL_ID`, `MAX_PEER_LENGTH` для handle и member; `MAX_TARGETS = 256` строк выхода на событие.
- **Т7.** Проверки сборки `Communities` — п. 4 «Решений».
- **Т8.** Поставщик графа тип UC не проверяет — пусть строку даёт UI-10.
- **Т9.** `SystemCaller` с `module: app.set.name`, как `RecipientList`, хотя `OperationRef` называет поле «имя приложения» — следуем прецеденту ядра.
- **Т10.** `UiObserver` не пишется.
- **Т11.** `ExampleDialogArch` без сообщества. Сцены — на Def учебного домена: `RemoveUserUcDef` настоящий, `GetTaskUcDef` — через подставной `UcDispatch`, без своего домена-фикстуры.
- **Т12.** Сигнал принимается в отсев до исполнения, как в беседе: Telegram после подтверждения не повторяет. Реакция — после успешной операции, как уведомление.

## Правила (ID)

- ARC-08 — публичные входы, внутри пакета относительные пути; ARC-09 — без `process.env`; ARC-13 — префикс `CH` у одного поставщика.
- ERR-01 — `receive` и обработчик события не бросают, `check` правила не бросает; ERR-06 — ветки по виду сигнала и операции с `never`; ERR-07 — лог и тексты нарушений без данных.
- MAN-11 — `system` в `callers` UC сигналов и реакций.
- CODE-01 — типы в `*.types.ts`; CODE-02 — TS `private`; CODE-04 — `D-UI-N` одна, в шапке юнита.
- TST-04 — без таймеров (`AwaitingBus`); TST-08 — сцены `SeenIds` не дублируются, проверяется поведение исполнителя.
- Правила пакета: UI-10 (реакция, привязанная к событию), UI-11, UI-12 (ограничение), UI-22 (ограничение — бросок поставщика), CH-01 (строка схемы возможностей), CH-03.
- Платформа: D-56 и D-98 `dmg-core` (отсев и подписка внешнего слоя), `caller.md` §2 п. 3.
- Проверки репо: `ChannelWordScanner.chatUi`, `CoreImportScanner`, `PackageDirections`, `RuleCatalog` (CH-03, D-UI-59, D-UI-60), `DocsLinkChecker`, `TrackReferenceScanner`.

## Расхождения spec и плана с кодом

1. **ФР-9, «принять заявку».** Сигнала заявки нет (`messenger.types.ts:62`) — С4.
2. **ФР-9, «выдать ссылку».** Ссылке некуда идти — С5.
3. **План, «одна подписка, системный вызывающий».** У ядра нет подписки на уровне приложения для канала: `UiSession.on` подписывает сессию личности (`ui-session.ts:98-110`), узлы канала зовут UC от имени человека (`ui-server.ts:36-38`). `chat-ui/src` не вправе импортировать `dmg-core/app` (`core-import-scanner.chat-ui.test.ts:37`) — Т2.
4. **Возможности подставного мессенджера.** `editing` объявляет четыре операции без порта (`memory-messenger.const.ts:52-55`); граф (CH-03) смотрит возможности, а не порт. Отсутствие порта ловит только сборка `Communities` — Т7.
5. **DEBT-UI-11.** «Погашает: `tg-bot`», а Место — ядро (`debt.md:63-66`). Гасится в `chat-ui` манифестами; ядро не меняется — О2.
6. **Учебный домен `dmg-core`** не знает сообщества; у `GetTaskUcDef` политика `canManage`, системный вызов без субъекта отказывается — Т11.
7. **Бриф Ф6, «Риски».** Там предполагались `ChatAppSpec.signals`/`reactions`; здесь — `community?` — Т3.

## Риски для следующих фаз

- **Ф8 и Ф9 (`tg-bot`):**
  - `chat_member` приходит, только если бот — админ группы и тип апдейта включён в `allowed_updates`;
  - «пригласить» в Bot API нет — бот не добавляет людей. У Telegram в возможностях `invite` не будет, CH-03 запретит такую реакцию;
  - «исключить» — `ban` + `unban` (мягко, как сейчас);
  - «принять» — `chat_join_request` (С4);
  - `update_id` — общий счётчик апдейтов: отсев беседы и сообщества раздельный, конфликта нет;
  - `CHAT_NODE_KINDS` и `ChatIds` по-прежнему не экспортируются (ревью Ф6).
- **Веха школы:**
  - UC сигналов и реакций с `callers: ['system']` и явной политикой;
  - порты `keys`/`handles` читают связку поток ↔ группа;
  - уведомление ментору о незнакомом — по С3;
  - автоподключение — С4 и С5;
  - отсев в памяти: после перезапуска повтор сигнала вызовет UC снова — UC домена идемпотентны (DEBT-UI-24).
- **Ф11:** у запускаемого примера нет сообщества — учебный домен его не знает. Ручная проверка группы — только на домене школы.
- **Охват CH-03, как у CH-02:** только узлы прямо под приложением; узлы `chatSignal` другого поставщика CH-03 проверит — если `tg-bot` поставит свои, это его путь.

## Критерии приёмки

1. `bun run check` зелёный; тестов не меньше 1635 плюс новые; снимков ровно 14 без `-u`; `git diff 1df9349 -- packages/chat-ui/testing/example/__snapshots__` пуст.
2. Критерий 6 spec: сигнал вызывает объявленный UC системным вызывающим от узла (тест 10); реакция исполняет операцию порта по выходу query UC (тест 18); оба — узлы графа с рёбрами (тесты 1–2).
3. Критерий 7: CH-03 — код 1 и строка `CH-03: …` для реакции и для сигнала в `exampleWindowed` (тест 5); UI-10 на реакции с command UC (тест 3).
4. Критерий 4: повтор события реакции отсекается, предел срабатывает (тест 21); то же для сигнала (тест 14).
5. Сигнал не исполняет операцию (тест 16); цели — только из выхода (тест 19); незнакомый и незнакомое сообщество — по решениям С1 и С3 (тесты 12–13).
6. Лог без данных (тест 24); обработчик события не бросает (тест 23).
7. В `packages/core` нет изменений (`git diff 1df9349 --stat -- packages/core` пуст) — или запись `D-UI-N` по эскалации.
8. `D-UI-59`, `D-UI-60` определены; уточнены D-UI-37, 38, 57; DEBT-UI-11 удалён; DEBT-UI-24 (и 25 при С5-C) записаны; «Последний выданный ID» равен максимуму; CH-03 в `rules.md` и коде совпадают.
9. Составы входов обновлены; `smoke: ok` на коммите шага C.
10. Аудит `dmg-security-auditor` без `error`.

## Отчёты

### Черновик брифа (`dmg-tech-lead`, Opus, 2026-11-17)

Бриф собран чтением исходников на `1df9349`; `bun run check` не запускался.

Что удивило в коде (к разбору):
- Порта сообщества нет, хотя D-UI-37 обещает поле `community?`; `MemoryMessenger.editing` объявляет все операции, которых не умеет (`memory-messenger.const.ts:52-55`).
- Операция `approve` есть, сигнала заявки нет. У `inviteLink` результат — ссылка без адресата.
- `chat-ui/src` не вправе импортировать `dmg-core/app`, хотя пакет серверный, а документация `dmg-core` велит внешнему слою подписываться через `EventSubscriber` (`event-reaction.md:20` пакета `dmg-core`).
- `EventSubscriber` пишет в лог `message` броска обработчика как есть — обработчик реакции обязан быть тотальным.
- `UiSession.on` и `ChannelNode` в репо никто не использует, кроме тестов ядра; это подписка на сессию личности — для системных реакций не годится.
- Ядро уже подготовило рёбра для узлов канала: описание `invokes` называет «сигнал канала», UI-10 проверяет любой узел с `notifiedBy`. А UI-22 видит только рёбра поставщика `dmg-ui` — ребро канала к сироте молчит.
- Отсев повторов `dmg-core` (D-56) не работает для вызывающего `system`: отсев сигналов только в памяти.
- В учебном домене нет ни сообщества, ни системного query UC с политикой без субъекта, который отдал бы «группу и человека». `GetTaskUcDef` системный, но `canManage` требует субъекта.
- `RecipientList` строит `SystemCaller` с `module: set.name` (имя набора UI), а `OperationRef` описывает поле как имя приложения.
- Нынешний бот передаёт ментору имя и ник незнакомого — это данные транспорта в тексте уведомления.

### Разбор orchestrator (Opus, 2026-11-17)

Сверено с кодом на `1df9349`: `CommunitySignal`/`CommunityOperation` — только типы-места, порта нет (`messenger.types.ts:61-69`, `MessengerPort` без `community`); `ServerContext = Pick<AppContext, 'bus' | 'logger'>` (`server.types.ts:66`); `UiNotifier` подписывается через `EventSubscriber` (`ui-notifier.ts:65,79`); зона `chat-ui/src` в `checks/core-import-scanner.ts` не пускает `dmg-core/app`; `EventSubscriber` (D-98 `dmg-core`) ловит синхронный и асинхронный бросок и пишет `message` в `logger.error`.

- **С1, С2, С4 — A** без вопроса; **С3 — A**, **С5 — C** (Нурболат). Обоснование — начало раздела «Открытые вопросы».
- **О1–О5 — подтверждены.** О4: правило «возможности, не годные беседе» в фазу не берётся — строка в «Ограничения правил».
- **Т1, Т3–Т12 — приняты; Т2 — изменён:** подписка через `EventSubscriber` платформы, `dmg-core/app` — в зону `chat-ui/src` сканера импортов.
- **Расхождения п. 1–7 — приняты как записаны:** п. 1 — С4; п. 2 — С5; п. 3 — Т2 (изменён); п. 4 — Т7; п. 5 — О2; п. 6 — Т11; п. 7 — Т3.
- **Память субагентов:** в заданиях — без больших счётчиков повторов `{0,N}` в sed/grep, обрезка строк — `cut -c1-N`, без фоновых процессов.


### Шаг A1 — red-тесты манифестов, графа и CH-03 (`dmg-test-designer`, Opus, 2026-11-17)

Файлы (рабочее дерево `dmg-ui`, без коммита — войдут в коммит шага B): `src/graph/chat-graph-provider.test.ts` (сцены сообщества дописаны), новые `src/graph/rules/community-capabilities.rule.test.ts`, `src/community/community-manifest.test.ts`; `checks/rule-catalog.test.ts` (CH-03 в коде и `rules.md`). Данные сцен: сигнал `gone` (`left` → `RemoveUserUcDef`, `input: { userId: 'person' }`), реакция `drop` (`TaskEvents.assigned` → `GetTaskUcDef`, `exclude`, `targets: { community: 'uuid', person: 'ownerId' }`).

- Сценарии 1–9 покрыты; сверх брифа — частичные возможности мессенджера, `chatSignal` другого поставщика прямо под приложением (CH-03 проверяет), CH-03 молчит без `community`. Ошибки сборки — таблица `BROKEN` из 11 случаев, для `CommunityManifest` и поставщика (текст броска одинаковый).
- Прогон (проверен orchestrator): 1640 pass (1635 прежних + 5 охранных), 20 fail, 1 error загрузки (`community-manifest` нет), 14 снимков; `tsc` — 5 ошибок, все в новых тестах (нет модулей, нет поля `ChatAppSpec.community`); biome чистый; дифф снимков и `packages/core` пуст.
- Допущения для автора B (приняты orchestrator): `new CommunityManifest(app, community)` в `src/community/community-manifest.ts`, конструктор бросает; текст броска поставщика `===` тексту манифеста (без своего префикса); в тексте — имена приложения и манифеста и UC, без `label`/`description`; повтор имени — внутри сигналов и внутри реакций отдельно; строки CH-03 без префикса `CH-03: ` (как CH-02), порядок не фиксирован; сломанные свойства `chatReaction` — CH-03 молчит об этой реакции; рёбра ядра в `kinds()` поставщика не объявляются; ссылки на `D-UI-60` в тестах убраны до записи решения.

### Шаг B — манифесты, граф и CH-03 (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `68656c8`

- `src/community/community.types.ts` (`ChatCommunitySpec`, `ChatSignalSpec`, `ChatReactionSpec`, плюс `ChatSignalField`, `ChatReactionTargets`), `community-manifest.ts` (`CommunityManifest`: бросок `сообщество приложения <app>: <сигнал|реакция> <имя>: …`; отдаёт `signals`/`reactions`). Граф: виды `chatSignal`, `chatReaction`, `ChatIds.signal/reaction`, схемы свойств (`inviteLink` разрешён — С5-C), `ChatAppSpec.community?`, рёбра ядра `invokes`/`notifiedBy`/`reads` по `DomainIds`; `CommunityCapabilitiesRule` (CH-03), `rules()` — CH-01…CH-03. Экспорт — только типы манифестов (состав значений входа не менялся). Документы: `rules.md` (CH-03 и пять «Ограничений», включая О4), D-UI-60, дополнение D-UI-57, гайд §5 п. 3–4 и §11, README, `llms.txt`. Тесты A1 не правились.
- Отклонения (приняты orchestrator): третья строка CH-03 `приложение <app>: сигнал|реакция <id> — у приложения нет мессенджера` (узлы под приложением без `chatMessenger` ставит другой поставщик) — записана в `rules.md` и D-UI-60, **тестом не покрыта — сцена в A2**; пустой `input` — и поле с пустым именем или значением; D-UI-60 записан раньше D-UI-59 (номер — шагу C, вставка между D-UI-58 и D-UI-60).
- Пометки для C: переименование `CommunitySignal` → `CommunitySignalKind` затронет `community.types.ts`, `chat-props.ts`, `index.ts`; данные сигнала и `CommunitiesSpec` — в отдельном `*.types.ts` с D-UI-59 (CODE-04); проверки Т7 — сборка `Communities`, не манифест; §7 гайда — объём C.
- Гейт orchestrator: `bun run check` — biome (413 файлов) и `tsc` чистые, 1685 pass, 0 fail, 14 снимков; дифф `packages/core` и снимков примера против `1df9349` пуст.

### Шаг A2 — red-тесты порта, исполнителя и отсева (`dmg-test-designer`, Opus, 2026-11-17)

Файлы (рабочее дерево `dmg-ui`, без коммита — войдут в коммит шага C): новый `src/community/communities.test.ts` (60 тестов: сценарии 10–26 через исполнитель, классы `CommunitySignals`/`CommunityReactions`/`CommunityLog` отдельно не тестируются — TST-08); `testing/messengers/memory-messenger.test.ts` (27, `requested` в составе `editing`); `src/messenger/capabilities-schema.test.ts` (пять сигналов); `checks/package-manifest.chat-ui.test.ts` (28, `Communities`); `checks/core-import-scanner.chat-ui.test.ts` (Т2-A: `dmg-core/app` разрешён, запрещённый пример — `dmg-core/arch`); `community-capabilities.rule.test.ts` — закрепляющая сцена третьей строки CH-03 («у приложения нет мессенджера»).

- Сверх брифа: id сигнала принимается до исполнения (Т12); броски портов перевода; ключ отсева реакции включает цель; без реакций подписки нет; повторный `start` после отписки; `inviteLink` — сборка бросает «не реализовано» (С5-C).
- Переписаны прежние (3): состав сигналов `editing`, состав входа `dmg-ui/chat-ui`, зона `chat-ui/src` сканера импортов.
- Сцены настоящего приложения выверены пробами (удалены): лог операций пишет вход до схемы; `removeUser` без `userId` — `INPUT_VALIDATION`; `getTask` от системы без субъекта — `ACCESS_DENIED`. Прототип реализации для самопроверки комплекта в дерево не попал — согласованность `communities.test.ts` выверена чтением; ошибка сцены у автора C возможна.
- Допущения для автора C (приняты orchestrator): пути `communities.ts`, `community.const.ts` (`MAX_TARGETS`), `CommunityPort` в `messenger.types.ts`; лог — источник `chat-ui`, одна запись на исход, ни одной на успех, `meta.messenger` всегда, `kind` у сигнала, `reaction` (id узла) у реакции; причины `signalId`, `community`, `member`, `unknownCommunity`, `stranger`, `target`, `targets`, `noHandle`, `noMember`; отказ UC — `code`, бросок — `name` (у порта сообщества — и `operation`), недоставка — `operation` и `reason`; порядок сигнала: пределы → манифест → отсев → `keys` → `people`; несколько манифестов одного вида — все по порядку; при `strangers: true` поля человека во входе нет; бросок `CommunityManifest` пробрасывается без обёртки; `MemoryMessenger.community` — порт у `editing`, `undefined` у `windowed`, журнал `{ op: 'community', operation, community, member }`, `failNext` — `err` без записи; `editing` объявляет четыре операции (с `inviteLink`, С5-C).
- Прогон (проверен orchestrator): 1685 pass, 9 fail, 1 error загрузки (`./communities` нет), 14 снимков; `tsc` — 25 ошибок, все в новых тестах от отсутствующей реализации.

### Шаг C — порт сообщества и исполнитель (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `f6a3e7a`

- Новые `src/community/`: `communities.ts` (`Communities`: сборка и проверки Т7, `receive`, `start`), `communities.types.ts` (D-UI-59), `community-signals.ts` (пределы → манифесты вида → отсев до исполнения → очередь по handle → `keys` → `people` → UC), `community-reactions.ts` (одна подписка `EventSubscriber` на событие, query UC, цели — собственные строковые поля выхода, ≤ 256 строк, отсев SHA-256 после успешной операции, очередь по ключу, разбор операций с `never`), `community-log.ts`, `community.const.ts`. Изменены: `messenger.types.ts` (`CommunitySignalKind` с `requested`, данные `CommunitySignal`, `CommunityPort`, `MessengerPort.community?`), `messenger.const.ts`, `community.types.ts`, `index.ts` (`Communities` и типы), `MemoryMessenger` (порт есть, если объявлены операции), `checks/core-import-scanner.ts` (Т2-A). Документы: D-UI-59 (между D-UI-58 и D-UI-60), дополнены D-UI-30, 37, 38; `debt.md` — DEBT-UI-11 удалён, DEBT-UI-24, DEBT-UI-25; гайд §5 п. 4, §6, §7 (шесть инвариантов сообщества); `rules.md`, README, `llms.txt`.
- Отклонения (приняты orchestrator): без порта `community` сборка бросает только при наличии реакций — сигналам порт не нужен; в `meta` записей реакций всегда `event` и `eventId` (к аудиту); README — из `dmg-core/app` в `chat-ui` только `EventSubscriber`.
- Тесты A2 не правились. Шесть прежних тестов правлены минимально: запись журнала `community` без `peer` — `case 'community'` в исчерпывающих `switch` и фильтр `op !== 'community'` (`conversation-outcomes`, `conversation-path`, `conversation-show`, `conversations.test.ts` ×2, `testing/conversation-story.test.ts`).
- К аудиту и ревью (от автора): `name` ошибки в логе как есть (как `ConversationLog`); `eventId` в `meta`; отсев в памяти (DEBT-UI-24); очереди `PeerQueues` без предела глубины (как DEBT-UI-19); `messenger.capabilities` схемой при сборке не проверяются (как `Conversations`); вход сигнала через `fromEntries` (без подмены прототипа); `restoreResult` выход схемой не проверяет — форму строк проверяет исполнитель.
- Гейт orchestrator: `bun run check` — biome (420 файлов) и `tsc` чистые, 1753 pass, 0 fail, 14 снимков; дифф `packages/core` и снимков примера против `1df9349` пуст; `smoke: ok` на `f6a3e7a` (автор: 20 и 5 экспортов). Диапазон фазы `1df9349..f6a3e7a` — 41 файл, +3496 −61.

### Аудит безопасности (`dmg-security-auditor`, Opus, 2026-11-17) — диапазон `1df9349..f6a3e7a`

Итог: **выпускать можно**; `error` нет, четыре `warn`, четыре `note`. Критерий 10 выполнен. Проверено без замечаний: личность только из `people(member)`, лишние поля и `__proto__` не читаются; у сигнала нет пути к порту сообщества; цели — только собственные строковые поля выхода query UC; незнакомые (С1, С3); системный вызывающий по умолчанию получает отказ политики; лог без данных (`eventId`, `event` в `meta` допустимы — служебные id, как `UiNotifier`); обработчик события тотален; отсев реакций без склеек и гонок; проверки сборки.

| Уровень | Где | Суть | Решение orchestrator |
|---|---|---|---|
| warn | `community-signals.ts:122-134` | Поле сигнала не строка (у Telegram `chat.id`, `user.id` — числа): `length` — `undefined`, пределы пройдены, значение уходит в порты и отсев | править: `typeof … !== 'string'` первой проверкой, отказ той же причиной; сцена |
| warn | `messenger.types.ts:74-75`, `community-signals.ts:45` | Отсев по голому `id`: один `update_id` на несколько участников (`new_chat_members`) или id внутри группы — второй сигнал молча отсеется | править: ключ отсева — вид, сообщество, участник и `id`; JSDoc `CommunitySignal.id`; сцена «один id, разные участники — оба UC» |
| warn | гайд §7, D-UI-59, `communities.ts:150` | Совет «`allowAll`» без оговорки: UC с `allowAll` и `user` в `callers` вызовет любой человек с чужим `userId` | править документы: `allowAll` — только при `callers: ['system']`, иначе своя проверка системного вызывающего; сборку не ужесточать |
| warn | гайд §7, `community-reactions.ts:229-243` | Query UC реакции вызывается без субъекта: если он возвращает поля входа или не проверяет состояние, цель задаёт payload; повтор устаревшего события исключит вернувшегося | править документы: query UC реакции — граница доступа (проверяет текущее состояние, не отдаёт поля входа целью); DEBT-UI-24 уточнить |
| note | `communities.types.ts:7-12` | `limit` — `NaN`, `0`, отрицательный: отсев без предела или выключен | править: бросок сборки, если не целое ≥ 1; сцена |
| note | `community-signals.ts:62-65`, `community-reactions.ts:282-291` | Порт перевода вернул `''` — уходит дальше как значение | править: `''` как `undefined`; сцена |
| note | `community-log.ts:28,97-99` | `kind` в `rejected` — сырой, до сверки; `name` ошибки без предела | `kind` — только из `COMMUNITY_SIGNALS`, иначе без поля; `name` — как `ConversationLog`, не правится |
| note | `debt.md` DEBT-UI-19 | Очереди `PeerQueues` сообщества без предела глубины, «Место» — только беседа | править: расширить «Место» |

Info: петля «`exclude` → апдейт `left` → сигнал → command UC» — Ф9 (адаптер отсеивает апдейты от самого бота) и веха школы.

### Ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — диапазон `1df9349..f6a3e7a`

Итог: **принять после правок**; `error` нет, четыре `warn`, одиннадцать `note`. Тесты фазы ревьюер прогнал (218 pass; соседние наборы — 548 pass). Критерии 1–9 сверены; формы контракта полны для Ф8–Ф9, лишнего нет.

| Уровень | Где | Суть | Решение orchestrator |
|---|---|---|---|
| warn | `communities.test.ts:1326-1338` | Отклонение C (порт нужен только при реакциях) не закреплено | править: сцена «только сигналы, порта нет — собирается» |
| warn | `community-signals.ts:179,204` | Очередь сигналов по handle не закреплена | править: сцена с задержкой — второй сигнал того же сообщества ждёт, другого — нет |
| warn | `docs/decisions.md:87` (D-UI-30) | Ссылка на удалённый DEBT-UI-11; остаток (узлы канала `ChannelNode`/`UiSession.on` для прочих каналов граф почти не проверяет) не записан | править: фраза без ссылки; остаток — в «Ограничения правил» (UI-12), не долгом |
| warn | `rules.md` «Ограничения», DEBT-UI-25 | `arch:check` зелёный, где старт исполнителя упадёт: `inviteLink`, `system` в `callers` | править документы; нового правила нет |
| note | `conversations.test.ts:1185-1187` | Фильтр убирает записи `community` из «ничего лишнего» | править |
| note | `community-manifest.test.ts:212-220` | 11 сцен поставщика дублируют сцены манифеста (TST-08) | править: оставить один-два сквозных |
| note | `README.md:49` | Из `dmg-core/app` берётся и тип `EventEnvelope` | править |
| note | `messenger.types.ts` | У `CommunitySignal.id` нет JSDoc | вместе с warn аудита об отсеве |
| note | `community-signals.ts:187`, `community-reactions.ts:42` | Пределы не проверяются | вместе с note аудита |
| note | `community-signals.ts:273` | Ветка по `ChatSignalField` без `never` (ERR-06) | править: `switch` с `never` |
| note | `communities.ts:42,133-138,155`; `community-manifest.ts:165,219` | Второй `DefIndex` и вторая копия префикса броска | править: модуль-владелец UC отдаёт `CommunityManifest`, префикс — в одном месте |
| note | гайд §7, `CommunityPort` | «Вправе бросать» против «бросок — дефект» | править: одна фраза |
| note | `communities.test.ts:1261-1324` | Сцены броска сборки не проверяют причину | править: фрагмент причины |
| note | `community-capabilities.rule.test.ts:46` | Остаток red-стадии `CommunityAppSpec` (CODE-01) | править: убрать |
| note | DEBT-UI-19 | Очереди сообщества | вместе с note аудита |

Решение orchestrator сверх таблиц (тактическое, по ревью «веха школы»): фильтр незнакомых действует, только если вход манифеста берёт поле `person`; манифест без человека (например, `added` от незнакомого админа) исполняется без `strangers: true`, `people` не спрашивается. Почему: фильтр защищает домен от неизвестной личности, а манифесту без личности её нечего передать; группа всё равно должна быть известна (`keys`). Записать в D-UI-59 и гайд.

В брифы следующих фаз (не правится сейчас):
- **Ф8:** апдейты групп (`chat_member`, `my_chat_member`, `chat_join_request`) — в `Communities.receive`, личные — в `Conversations`; отсев раздельный при общем `update_id`; в `Communities` — сырой порт, не `LimitedMessenger` (тот не пробрасывает `community`); поля сигнала — строки (числа Telegram — `String(...)`).
- **Ф9:** эхо собственных операций бота (отсев апдейтов, где инициатор — бот); возможности Telegram без `invite`; `exclude` = ban + unban; `approve` по `chat_join_request`; сцена очереди сообщества на подставном порту с самого начала; вопрос об операции «отклонить заявку»; `CHAT_NODE_KINDS` и `ChatIds` не экспортируются (из ревью Ф6); `receive` из `tg-bot` — по одному сигналу.
- **Веха школы:** UC сигналов — `callers: ['system']` и явная политика; query UC реакций — граница доступа; `keys`/`handles` на связке поток ↔ группа; модель заявки для `requested` → `approve`; идемпотентность UC (DEBT-UI-24); `inviteLink` (DEBT-UI-25).
- Кандидат в машинную проверку: ссылки `DEBT-UI-N` в `docs/` на удалённые записи (`RuleCatalog` сверяет только `D-UI`).

### Правки по аудиту и ревью и итог фазы (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `49cab64`

- **Аудит:** поля сигнала — только строки (`typeof` первой проверкой); ключ отсева сигнала — вид, handle, участник и `id` (JSDoc `CommunitySignal.id`; прежний тест «повтор по id» закреплял ошибку и переписан); `allowAll` — только при `callers: ['system']`, query UC реакции — граница доступа (гайд §7, D-UI-59, DEBT-UI-24 уточнён); `limit` — целое ≥ 1, иначе бросок сборки; `''` из портов перевода — «не знаем» (новый класс `CommunityLookup`, тип `CommunityPorts`); `kind` в логе — только из `COMMUNITY_SIGNALS`; DEBT-UI-19 расширен на очереди сообщества.
- **Ревью:** сцены «только сигналы без порта — собирается» и «очередь по handle» (закрепляющие, `RecordingDispatch.hold()`, без таймеров); D-UI-30 без ссылки на DEBT-UI-11, остаток — в «Ограничения правил» у UI-12 (`ChannelNode` и `UiSession.on` в граф не попадают вовсе); «Ограничения» — `arch:check` зелёный, где старт `Communities` упадёт (`inviteLink`, `system`, тип UC, `limit`, порт), фраза в DEBT-UI-25; фильтр `conversations.test.ts` не прячет записи `community`; 11 дублей поставщика → 2 сквозные сцены (TST-08); README про `EventEnvelope`; `switch` с `never` по `ChatSignalField`; `CommunityManifest` отдаёт `moduleOf(uc)` и `fail(text)` — второй `DefIndex` и копия префикса убраны; одна фраза «бросок — дефект» (гайд, `CommunityPort`, D-UI-59); сцены броска сборки проверяют фрагмент причины; тип `CommunityAppSpec` убран.
- **Сверх таблиц:** `people` спрашивается и фильтр незнакомых действует только для манифестов, чей вход берёт `person` (D-UI-59, гайд §7; две сцены).
- Red до кода: 63 pass, 16 fail — красные по существу; закрепляющие — зелёные сразу.

Проверка orchestrator: `bun run check` — biome (421 файл) и `tsc` чистые, 1763 pass, 0 fail, 14 снимков; дифф `packages/core` и снимков примера против `1df9349` пуст; `smoke: ok` на `49cab64` (автор: 20 и 5 экспортов); дифф `community-signals.ts` прочитан. Повторные ревью и аудит не заказывались: правки — по спискам, новых форм нет (кроме внутреннего `CommunityLookup`).

**Итог фазы.** Коммиты `dmg-ui`: `68656c8`, `f6a3e7a`, `49cab64` (не запушены); диапазон `1df9349..49cab64` — 42 файла, +3830 −64. Тесты 1635 → 1763. Критерии фазы: критерий 6 — сигнал вызывает объявленный UC системным вызывающим от узла, реакция исполняет операцию порта по выходу query UC, оба — узлы графа (`communities.test.ts`, `chat-graph-provider.test.ts`); правило CH-03 — нарушение в отчёте (`community-capabilities.rule.test.ts`), UI-10 на реакции с command UC; повтор события операцию не повторяет, пределы срабатывают (критерий 4); аудит без `error`; `check` зелёный. Ядро в фазе не правилось — ответ ФР-17. DEBT-UI-11 погашен. Следующим фазам — раздел «В брифы следующих фаз» отчёта ревью.
