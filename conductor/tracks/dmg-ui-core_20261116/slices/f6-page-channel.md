# Бриф Фазы 6: `dmg-ui-core_20261116` — страничный канал и приёмка нейтральности

Бриф записан оркестратором 2026-11-16 (черновик — `dmg-tech-lead`, Opus). Фаза закрывает ФР-12 (страничный канал) и проверяет ФР-8…ФР-10. Критерии: 1, 3, 4, 8, 11; критерий 2 должен остаться зелёным. Репо — `~/dev/tools/dmg/dmg-ui`, HEAD `c2cd994`, `dmg-core` по тегу `#v0.6.1`. Базовая линия — `bun run check`: 597 pass в 71 файле. `dmg-core` в фазе не правится.

## Решения оркестратора по черновику

- **С-7 — ответ Нурболата в терминале (2026-11-16):** форма вызова — **(в)** простая команда в ядре (раздел «Возврат к брифу Ф4», срез А, коммит K1); подписка — **(1)** по адресу, как в эскизе. Оракул записи `refresh` без `subject` — в гайд «Пакет канала» (Ф7).
- **Тактические Т-1…Т-19 приняты** как в черновике. По Т-16 в план добавлены задачи «Простая команда вызова UC» (срез А) и «Аудит безопасности».
- **Порядок срезов:** А → Б → В → Г, каждый — red (`dmg-test-designer`) → автор → гейт оркестратора → коммит. Red-тесты следующих срезов на время коммита выносятся из дерева.
- **Модели** — по таблице «Шаги»: авторы А и В — Opus (правка контракта ядра; провод и серверная половина — образец для `web-ui`), Б и Г — Sonnet; ревью и аудит — Opus, один раз на фазу по всему diff (срез А аудитор смотрит вместе с проводом).
- **Расхождение 1** (диалог строит подписи через `normalize()`) — вне Ф6, вход Ф7.

## Границы

**Репо `dmg-ui`, `packages/core/`:**
- **новый `testing/page/`** — учебный страничный канал, зародыш `dmg-ui/web-ui` (ФР-12). Подкаталоги разделены границей JSON:
  - `wire/` — схемы сообщений и провод в памяти;
  - `client/` — «браузерная» половина: исполнитель экранов, области, формы, представления, рендерер;
  - `server/` — серверная половина: соединения, `UiSession`, доставка уведомлений;
  - `graph/` — манифест маршрута, поставщик графа, правила `PG-*`;
  - корень — `page-channel.const.ts`, `index.ts`.
- **новый `testing/example/pages/`** — привязка примера к страничному каналу: приложение UI `examplePages`, маршруты, представления, `ExamplePagesArch`, `index.ts`.
- `testing/preview/example-preview.test.ts` — второй блок снимков через `PageRenderer` (критерий 8).
- `testing/index.ts` — экспорт канала и привязки; `checks/core-import-scanner.ts` и его тесты — новые зоны; `checks/package-manifest.testing.test.ts` — состав входа.
- **Срез А (С-7 (в))** — `src/runtime/` и `src/server/` по списку раздела «Возврат к брифу Ф4».

**Не трогать:**
- `testing/example/todo/**` — код и манифесты экранов одни на оба канала (критерий 1);
- `testing/dialog/**` и `testing/example/dialog/**` — кроме зоны сканера; `dialog-story.test.ts` должен пройти без правки;
- документы `dmg-ui` (Ф7), код u7-school, репо `dmg-core`.

Peer-зависимости — только `dmg-core` и `valibot`. В `src` нет `init(`, полей с `!`, `any`, слов канала.

## Решения брифа

### 1. Устройство страничного канала (`testing/page/`)

Исполнитель экрана (`ScreenRuntime`, код экранов `exampleCodes()`) живёт **в клиентской половине**. Серверная половина держит `UiServer`/`UiSession` и `UiNotifier`, экранов не исполняет. Между ними — только строки JSON: клиент получает конец провода, а не `UiServer`, поэтому раздельность видна уже в типах.

| Класс (файл) | Зона ответственности |
|---|---|
| `PageWire` (`wire/page-wire.ts`) | пара концов в памяти. `PageWire.connect(host: PageServerPort, token): Promise<Result<ClientEnd, 'refused'>>` возвращает клиентский конец после `hello`. Доставка асинхронная, **порядок сохраняется**. Журнал `messages: readonly string[]` — для теста. `settled()` ждёт пустую очередь (без `Bun.sleep`, Т-14). Серверный код провод не импортирует: `PageServerPort` — структурный тип в `wire/*.types.ts` |
| `PageMessages` (`wire/page-messages.ts`, типы в `.types.ts`) | схемы valibot `ClientMessage` и `ServerMessage`; строки-идентификаторы не длиннее 256 символов |
| `PageClient` (`client/page-client.ts`) | вкладка одной личности: `new PageClient({ app, codes, views, end, observer, requestIds? })` — сборка в один проход. Методы: `route(path)`, `submit(region, action, values, revision?)`, `confirm(region)`, `local(region, name, values)`, `openLink(address)`, `region(name)`, `inbox`, `page(): string`, `snapshot()`, `resume(json)` |
| `PageRegions` (`client/page-regions.ts`) | области `main` и `side`, политика переходов (Т-2); перерисовка по `onChange` |
| `PageForms` (`client/page-forms.ts`) | вход формой: все поля `ActionView.fields` разом, один `act`; `rejected` — замечания по всем полям |
| `WirePorts` (`client/wire-ports.ts`) | реализует `UcPort` и `RefreshPort` поверх `ClientEnd` (эскиз — С-7) |
| `PageViews`, `PagePresenter`, `PageNotePresenter` (`client/page-views.ts`) | реестр представлений по `id` из `UiIds`, одно приведение к `ScreenViewOf<D>` — образец `DialogViews` (`testing/dialog/dialog-views.ts:85-150`); `presented()` — для рёбер `presents` |
| `PageRenderer` (`client/page-renderer.ts`) | вид и уведомление → текст страницы: заголовок, тело представления, формы с подписями полей и кнопкой действия. Реализует `ExampleRenderer` (`testing/preview/example-preview.types.ts`) |
| `PageInbox` (`client/page-inbox.ts`) | уведомления вкладки; отсев повтора по `notification + eventId`; ссылка открывается в `side` |
| `PageTraces` (`client/page-traces.ts`) | `requestId` на каждый входящий сигнал вкладки (как `DialogTraces`); при С-7 (в) — источник `requestId` простой команды |
| `PageHost` (`server/page-host.ts`) | серверная половина: `new PageHost({ app, server: UiServer, tokens, identities, logger, place? })`. Метод `connect(token, push)`: токен → `uuid` → `server.session(source)` → `PageConnection` и сообщение `hello`. Свойство `delivery: PageDelivery` |
| `PageConnection` (`server/page-connection.ts`) | одно соединение: разбор `ClientMessage` (мусор — ответ `refused`, не бросок), `call` → `session.call`, `watch`/`unwatch` по `watchId` (эскиз — С-7), предел подписок (Т-17); при закрытии — `session.close()` |
| `PageDelivery` (`server/page-delivery.ts`) | `NotificationDelivery` (`src/server/server.types.ts:37-50`): сообщение `notification` в соединения получателя. **Без `trace` и `recipient`** (f4 стр. 1151, 1181); у получателя нет соединения — не доставлено (допущение, JSDoc) |
| `PageRouteDef` (`graph/page-route-def.ts`) | манифест канала (свой вид Def, `dmg = 'pageRoute'`): `name`, тексты, `path` (строка без параметров), `entry` (имя входа приложения UI). Образец — `dmg-core` `src/testing/example/screen/screen-def.ts` |
| `PageGraphProvider` (`graph/page-graph-provider.ts`) | второй поставщик графа `dmg-ui-pages` (раздел 2) |
| `RouteEntryRule` PG-01, `EntryRouteRule` PG-02 (`graph/*.rule.ts`) | правила канала (раздел 2) |

**Сообщения через границу** — полный перечень, другого нет:
- клиент → сервер: `call {id, call}`, `watch {watch, address}`, `unwatch {watch}`;
- сервер → клиент: `hello {context}`, `result {id, result: SerializedResult}`, `signal {watch, signal: RefreshSignal}`, `watch-refused {watch}`, `notification {notification, data, links, eventId}`, `refused {reason}`.

`call` — простая команда (С-7 (в)): `{ module, uc, input } & ({ requestId } | { eventId })`. Через провод не идут `Caller`, `uuid` личности, payload события, след и `DeliveredNotification.trace`. `exited.data` провод не пересекает: исполнитель на клиенте.

**Как граница проверяется тестом:**
1. Каждое сообщение в журнале `PageWire` — строка, а `JSON.parse` → `JSON.stringify` → `JSON.parse` даёт `toStrictEqual` (ловит `undefined`, `Date`).
2. Мусор, неизвестный `kind`, лишние поля — ответ `refused`, сервер не бросает.
3. Клиент собирается без `UiServer` — по типам.
4. Зоны сканера (раздел 5): клиент не импортирует `dmg-ui/server` и `dmg-core/app`.
5. `watch` уходит раньше `call` загрузки — порядок в журнале (расхождение 4).

**Политики исходов** (Т-4):

| Исход | Что делает канал |
|---|---|
| `moved` | Т-2 |
| `stayed` | перерисовать область |
| `exited` | текст выхода из `def.exits[name]` |
| `confirm` | ожидающее подтверждение области; `confirm(region)` — тот же вход с `confirmed: true` |
| `rejected` | ошибки формы по полям |
| `refused` | текст отказа; если отказала загрузка — вариант «Повторить» (= `open` того же адреса) |
| `stale` | «Данные обновились», вид заново; это форма на перечитанных данных (design §4) |
| `unavailable` | заметка в области |

Исчерпывающий `switch` с веткой `never` — ERR-06.

### 2. Свой вид узла и правило канала (ФР-8, ФР-9, критерии 3 и 4)

- **Виды** (`graph/page-kinds.ts`): узел `pageRoute` со свойствами `{ path: string, entry: string }`; ребро `opens` (маршрут → экран входа).
- **Вклад** `PageGraphProvider({ app, views, routes })`:
  - узлы маршрутов с `id = <UiIds.app(app)>/<route.name>`: родитель — приложение UI (design §6);
  - ребро `opens` — к `UiIds.screen(entry.address.screen)`, если вход `route.entry` есть в `app.entries`; иначе ребра нет, а имя остаётся в свойствах;
  - рёбра `presents` от приложения к каждому `views.presented()` — как `DialogGraphProvider` (`testing/dialog/dialog-graph-provider.ts:28-37`).
- **Правила** (префикс `PG` — не из `PACKAGE_RULE_PREFIXES` и не `UI`, ARC-13). Оба читают только рёбра; в свойства узла `uiApp` ядра не лезут — `UiGraphReader` наружу не выходит (`src/graph/index.ts:4-14`):
  - **PG-01** «маршрут ведёт на вход приложения UI» — узел `pageRoute` без исходящего `opens` → `маршрут <id>: вход <entry> не объявлен приложением`;
  - **PG-02** «у входа приложения есть маршрут» — каждая цель ребра `entry` от приложения канала (`UI_EDGE_KINDS.entry`, `src/graph/ui-kinds.ts:33`) — цель `opens` хотя бы одного маршрута под приложением.
- Повтор `path` у маршрутов — ошибка сборки, бросок в конструкторе поставщика.

### 3. Привязка примера (`testing/example/pages/`)

- `example-pages.app.ts` — `ExamplePagesAppDef`: `examplePages`, `channel: PAGE_CHANNEL`, те же три сторис и два уведомления, входы `start` и `assigned` объявлены заново (Т-13).
- `example-pages.routes.ts` — маршруты `tasks` (`/` → `start`) и `assigned` (`/assigned` → `assigned`).
- `*.view.ts` и `example-pages.views.ts` — представления трёх экранов и двух уведомлений.
- `example-pages.arch.ts` — `ExamplePagesArch = { ...ExampleArch, providers: [new UiGraphProvider({ set, apps: [ExamplePagesAppDef] }), new PageGraphProvider(...)] }` (Т-12).
- `index.ts`.

Файлов `*.code.ts`, `*.screen.ts`, `*.story.ts` в привязке нет.

### 4. Ядро: что нужно страничному каналу

Входы из f4 (стр. 867, 967-972) и находки автора В (f5 стр. 660-666):

| Вопрос | Решение |
|---|---|
| форма `UcCall` и поле `node` | С-7 (в): возврат к Ф4, срез А |
| подписи действий в `ActionView` (находка 1) | **правка не нужна:** `AnyScreenDef` отдаёт `actions` и `locals` (`src/manifest/screen-def.types.ts:157-167`) с `label` и `description` (`screen-action.ts:19-25`, `screen-local.ts:15-17`), выходы — `exits` (`screen-def.ts:64`, `screen-exit.ts:17-22`). Канал берёт `UiIds.findScreen(view.screen)?.actions[name]` без `normalize()` (Т-5, расхождение 1) |
| `UiIds` без поиска уведомления (находка 2, расхождение 6 Ф5) | **не нужен:** реестр `PageViews` держит `id` → представление (как `DialogViews`); кандидат в ядро снимается |
| `RenderFlags` за проводом (находка 3) | **без правки:** `PageHost` один раз на соединение: `source.resolve` → `RenderFlags.of` (`src/server/render-flags.ts:14`) → `hello.context` (Т-7) |
| место личности в `CallerSource` (находка 4) | опция `place` канала, как у диалога |
| JSON-форма выходов valibot | тест провода (Т-10); `exited.data` провод не пересекает |
| бросок `watch` на внешнем входе | ловит `PageConnection` → `watch-refused` и `logger.warn`; ядро не меняется (f4 решение 10, `src/server/ui-session.ts:59-70`) |
| подтверждение раньше проверки входа (находка 6) | форма отправляется целиком; на «Да» — тот же вход с `confirmed: true` |

Итог: правка контракта канала — только простая команда (С-7 (в)).

### 5. Зоны импортов (`checks/core-import-scanner.ts:46-127`)

Константы: `PAGE = testing/page`, `PAGE_CLIENT`, `PAGE_SERVER`, `PAGE_WIRE`, `PAGE_GRAPH`, `PAGES_BINDING = testing/example/pages`.

| Зона | Разрешено | Относительные | Запрещено |
|---|---|---|---|
| клиент страничного канала `testing/page/client/**` (критерий 11) | `valibot`, `dmg-core`, `dmg-ui` | `PAGE_CLIENT`, `PAGE_WIRE` | `dmg-ui/server`, `dmg-ui/graph`, `dmg-core/app`, `dmg-core/graph`, `node:`, `bun:`; относительные в `server/`, `graph/`, `src/` |
| провод `testing/page/wire/**` | `valibot`, `dmg-core`, `dmg-ui` | `PAGE_WIRE` | всё прочее |
| сервер канала `testing/page/server/**` | плюс `dmg-ui/server` | `PAGE_SERVER`, `PAGE_WIRE` | `client/`, `graph/`, `src/` |
| граф канала `testing/page/graph/**` | плюс `dmg-core/graph`, `dmg-ui/graph` | `PAGE_GRAPH`, `PAGE_CLIENT` (тип `PageViews`) | `server/` |
| корень канала `testing/page/*.ts` (без подкаталогов) | `valibot`, `dmg-core`, `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-core/graph` | `PAGE` | `src/`, `example/` |
| привязка `testing/example/pages/**` | как у привязки диалога (`:86-105`) | `EXAMPLE`, `PAGE` | `forbiddenPaths: [BINDING]` |

Правки существующих зон:
- зона примера: `excludeDirs` и `forbiddenPaths` дополняются `PAGES_BINDING` (`:76`, `:84`);
- привязка диалога: `forbiddenPaths: [PAGES_BINDING]`.

Транзитивность: клиент импортирует только корень `dmg-ui`, а его зона ядра уже запрещает `dmg-core/app` (`:47-58`). Корень `dmg-core` без `/app` (f4 стр. 474). Поэтому прямых импортов достаточно.

Тест слов канала смотрит только `src` (`checks/channel-word-scanner.test.ts:128`) и остаётся зелёным. Слова «страница» и «page» в `testing/` разрешены. Новый код `src` среза А не должен содержать «сообщени…», «page», «URL».

### 6. Вход `dmg-ui/testing` (`testing/index.ts`)

Плюс:
- `PAGE_CHANNEL`, `PageWire`, `PageClient`, `PageHost`, `PageViews`, `PagePresenter`, `PageNotePresenter`, `PageRenderer`, `PageGraphProvider`, `PageRouteDef`; типы сообщений и спек;
- `ExamplePagesAppDef`, `examplePageViews`, `examplePageRoutes`, `ExamplePagesArch`.

Внутренние `WirePorts`, `PageConnection`, `PageRegions`, `PageForms` не экспортируются.

## Шаги

Срезы идут по порядку А → Б → В → Г; после каждого коммита `check` зелёный. Red-тесты своего коммита не имеют: тесты следующего среза оркестратор на время коммита выносит из дерева.

| Срез | Роль | Модель | Что |
|---|---|---|---|
| А | `dmg-test-designer` | Sonnet | red: ожидания формы вызова по списку раздела «Возврат к брифу Ф4» |
| А | автор `general-purpose` | Opus | правка ядра: контракт порта и серверная граница |
| Б | `dmg-test-designer` → автор | Sonnet → Sonnet | граф канала, `PageRouteDef`, правила PG, `PageViews`, `PageRenderer`, привязка примера, `ExamplePagesArch`, снимки, все зоны сканера |
| В | `dmg-test-designer` | Sonnet | red: провод, сервер, клиент, сквозной страничный |
| В | автор | **Opus** | провод и серверная половина — внешний вход и образец для `web-ui` (риск плана «учебные каналы дают ложную уверенность») |
| Г | `dmg-test-designer` → автор | Sonnet → Sonnet | приёмка на двух каналах, вход `dmg-ui/testing` |
| — | `dmg-reviewer` | Opus | ID — раздел «Правила»; плюс нейтральность и граница JSON |
| — | `dmg-security-auditor` | Opus | срез А (маршруты и след), провод и `PageHost` (Т-16) |
| — | гейт | оркестратор | `bun run check` пакета |

**Red-тесты по срезам:**
- **А:**
  - `src/runtime/screen-runtime.test.ts:126-140` — загрузка зовёт `{ module: 'todo', uc: 'listTasks', input, requestId }` без `node`;
  - `screen-instance.test.ts`, `screen-refresh.test.ts` — команда с `requestId`, чтение перечитывания с `eventId`;
  - `src/server/uc-routes.test.ts`:
    - маршрут по паре `(module, uc)` в объединении узлов сессии;
    - UC уведомления сессии недоступен;
    - `getTaskAssignee` → `OPERATION_NOT_FOUND { module: 'todo', uc }`;
    - одноимённые UC двух модулей различаются модулем;
  - `src/server/ui-session.test.ts`:
    - `requestId` → след с каналом сессии и `correlationId = requestId`;
    - выданный `eventId` → настоящий след события;
    - невыданный `eventId` → `generated`;
    - нет ни `requestId`, ни `eventId` или есть оба → `INPUT_VALIDATION`;
    - command с `eventId` → `SERVER_INTERNAL` и `warn`;
  - `ui-notifier.test.ts` — внутренний путь с цепочкой события;
  - `json-boundary.test.ts` — без изменения смысла;
  - `testing/dialog-story.test.ts` — **без правки** (доказательство, что in-process канал не задет).
- **Б:**
  - `page/graph/page-route-def.test.ts` (форма `normalize()`);
  - `page/graph/page-graph-provider.test.ts`: узлы `examplePages/tasks`, `examplePages/assigned` вида `pageRoute`, поставщик `dmg-ui-pages`, рёбра `opens` и `presents`; два прогона `document(v).serialize()` равны;
  - `page/graph/page-rules.test.ts`: PG-01 и PG-02 — `ArchReport` код 1, строка `PG-0N: …`; чистая сцена — код 0;
  - `page/client/page-views.test.ts`: чужой Def или два представления — бросок; `presented()`;
  - `example/pages/example-pages-graph.test.ts`: `ExamplePagesArch` код 0;
  - `preview/example-preview.test.ts` — блок `PageRenderer`: те же 7 примеров и заместитель с `readOnly` (Т-19);
  - `checks/core-import-scanner.page.test.ts`:
    - в клиенте `dmg-ui/server` и `dmg-core/app` — нарушение;
    - `../server/…` из клиента и `../client/…` из сервера — нарушение;
    - пример → `../pages/…` и привязка диалога → привязка страниц — нарушение;
    - реальное дерево — ноль нарушений.
- **В:**
  - `page/wire/page-wire.test.ts`: только строки; круг JSON `toStrictEqual`; порядок сохраняется; мусор, неизвестный `kind`, лишнее поле → `refused` без броска;
  - `page/server/page-host.test.ts`:
    - неизвестный токен → `refused`;
    - `hello.context` с признаками заместителя и `readOnly`;
    - необъявленный UC → `OPERATION_NOT_FOUND`;
    - `watch` с недекодируемым адресом → `watch-refused` без броска;
    - `unwatch`;
    - в сигнале нет payload;
    - в `notification` нет `trace` и `recipient`;
    - предел подписок;
    - получатель без соединения — не доставлено;
  - `page/client/page-client.test.ts` (сервер — заглушка конца провода):
    - `moved` на тот же Def — на месте, на другой — в `side`, прежний экземпляр области закрыт;
    - `exited` в `main` → вход `start`;
    - `confirm` → `confirm(region)`;
    - `rejected` — ошибки всех полей;
    - `stale`, `unavailable`, «Повторить»;
    - повтор `eventId` отсеян; ссылка → `side`;
    - `snapshot`/`resume`, мусор → `start`; неизвестный маршрут → заметка;
  - `testing/page-story.test.ts` — **сквозной**, один на канал (TST-09), ниже.
- **Г:**
  - `testing/channels-story.test.ts` — приёмка, ниже;
  - `checks/package-manifest.testing.test.ts` (+): `arrayContaining` по разделу 6; внутренние классы не экспортированы.

**Сквозной на страничном канале** (`testing/page-story.test.ts`). Мир — как `dialog-story.test.ts:36-70`: `ExampleApp` с A и B во временном каталоге, `AwaitingBus`, `ApiAppDispatch`, `UiServer`, `UiNotifier` с `host.delivery`, `PageHost` с токенами `tA`, `tB`, `PageWire.connect`, клиенты `PageClient`. Шаги:
1. B: `route('/assigned')` → «Назначенные мне» в `main`, пусто.
2. A: `route('/')` → «Мои задачи» в `main`; формы `create` с «Хлеб», «Молоко», «Сыр» → выход `created`, после каждого вход `start` снова.
3. A: `next` → тот же экран на месте (`page: 1`); `prev`.
4. A: локальное `toggle` формой («Хлеб», «Молоко») → `completeSelected` → `confirm` → `confirm('main')` → `stayed`.
5. A: `open` со значением «Сыр» → карточка в `side`, **список остаётся в `main`: два экрана открыты одновременно**.
6. A: в `side` форма `assign` `{ assigneeId: B }` → `stayed`. У B экран в `main` перечитан сигналом по проводу; в `inbox` B — «Вам назначена задача: Сыр»; ссылка → `side` B.
7. A: `complete` в `side` → `stayed`. Список A в `main` перечитан сигналом своего события. В `inbox` B — «Поручение выполнено».
8. A: форма списка по ревизии до перечитывания → `stale` → вид заново.

Проверки в конце:
- журнал провода — только строки, круг JSON без потерь, `watch` каждой загрузки раньше её `call`;
- лог операций: `listAssignedTasks` B с причиной `event` и цепочкой запроса назначения A; `getTaskAssignee` от `system`; чтения B — точным `toEqual`;
- экраны A не перечитаны событиями B;
- в сообщениях `notification` нет `trace`.

**Приёмка нейтральности** (`testing/channels-story.test.ts`, критерий 1). Один сценарий сторис `finishTasks` на обоих каналах: создать задачу → открыть карточку → выполнить. Проверки:
1. Проекции записей наблюдателя `outcome` (`node`, `outcome`, `to`, `exit`) у двух каналов равны.
2. Итоговое состояние задачи одно и то же.
3. `ExamplePagesAppDef.stories` и `.set` — те же объекты, что у `ExampleDialogAppDef`; оба канала собраны на `exampleCodes()`.
4. В `example/dialog/` и `example/pages/` нет `*.code.ts`, `*.screen.ts`, `*.story.ts`.

Лог операций не сравнивается: в страничном канале открыт и перечитывается список — так задумано.

### Коммиты

| # | Что | Тесты |
|---|---|---|
| K1 | `refactor(runtime,server)!`: простая команда вызова UC (С-7 (в), возврат к Ф4) | срез А |
| K2 | `feat(testing)`: граф страничного канала, правила PG, представления, привязка `examplePages`, снимки, зоны сканера | срез Б |
| K3 | `feat(testing)`: провод, клиент и сервер страничного канала, сквозной страничный | срез В |
| K4 | `test(testing)`: приёмка на двух каналах, вход `dmg-ui/testing` | срез Г |
| K5 | `fix(...)`: правки по ревью и аудиту | — |

## Было → станет

| Было | Станет |
|---|---|
| один учебный канал — диалоговый (`testing/dialog/`) | плюс страничный `testing/page/` с границей JSON |
| `presents` ставит только `dmg-ui-dialog`; своих видов и правил у каналов нет (`dialog-graph-provider.ts:24-26`) | `dmg-ui-pages`: вид `pageRoute`, ребро `opens`, правила PG-01, PG-02 |
| граф примера — `ExampleDialogArch` | плюс `ExamplePagesArch` |
| граница JSON — только `jsonPorts` на заглушках (`testing/ui-runtime-fixture.ts:129-140`, `src/runtime/json-boundary.test.ts`) | плюс провод страничного канала на настоящем `UiServer` |
| снимки примеров — только через `DialogRenderer` | плюс `PageRenderer` |
| `UcCall = { node, uc, input, trace }` (`src/runtime/ports.types.ts:8-13`) | `{ module, uc, input } & ({ requestId } \| { eventId })` |
| маршрут UC на сервере по `node` (`src/server/uc-routes.ts:59-64`) | по `(module, uc)` в объединении объявленного сессией |

## Сохраняемое поведение

- Ф4 и Ф5 без изменений:
  - порядок `act` (f4 решение 8);
  - очередь, ревизия, подписка до загрузки (`src/runtime/screen-instance.ts:78-117`), объединение сигналов;
  - обезличенный след сигнала (`src/server/ui-session.ts:88`), пересборка следа сервером, пределы длины 256;
  - запрет command по событию;
  - чтение уведомлений от имени получателя.
- Диалоговый канал, его тесты и 7 снимков не меняются. `dialog-story.test.ts` зелёный без правки — и после среза А.
- Тесты, закрепляющие состав (менять осознанно, по одному месту):

| Тест | Что с ним |
|---|---|
| `checks/package-manifest.testing.test.ts:10-44` | новый тест-кейс; существующие не меняются |
| `checks/package-manifest.testing.test.ts:46-65` | список внутренних — плюс `WirePorts`, `PageConnection` |
| `checks/package-manifest.test.ts:12-19` (ключи `exports`) | не меняется |
| `checks/package-manifest.test.ts:31-…` (точный список корня) | не меняется: в срезе А меняются только типы |
| `checks/core-import-scanner.test.ts`, `.example.test.ts`, `.dialog.test.ts` | зоны примера и привязки диалога получают запрет `pages/`; тест «реальное дерево — ноль» |
| `src/graph/ui-rules.test.ts:7-16` (23 правила) | не меняется: правила PG — у поставщика канала |
| `src/graph/ui-graph-provider.test.ts` (счётчики узлов и рёбер) | не меняется: `ExamplePagesAppDef` туда не добавляется |
| `testing/example/example-graph.test.ts` | не меняется |

- Остаются зелёными без правки: `checks/channel-word-scanner.test.ts`, `checks/package-directions.test.ts:118`.
- Вне границ (u7-school) падающих тестов нет.

## Внешние зависимости

- **Корень `dmg-core`:** `Trace`, `TraceJson`, `SerializedResult`, `Result`, `ok`, `err`, `Def`, `DefSpec`.
- **`dmg-core/graph`** (граф канала): `GraphProvider`, `GraphRule`, `Graph`, `GraphKinds`, `GraphContribution`.
- **`dmg-core/arch`, `dmg-core/testing`** (привязка, тесты): `ArchApp`, `reportArchCheck`, `ExampleArch`, `AwaitingBus`, `MemoryLogger`, `useTempDir`, `testUuid`.
- **`dmg-core/testing/example`:** `ExampleApp` (`callers`, `api`), Def UC и события задач.
- **`dmg-ui`** (клиент): `ScreenRuntime`, `ScreenInstance` (тип), `AddressCodec`, `UiIds`, `ScreenViewOf`, `InstanceView`, `ActionOutcome`, `UcPort`, `RefreshPort`, `RenderContext`, `ExampleRenderer`-совместимый `NotificationPreview`.
- **`dmg-ui/server`** (сервер канала): `UiServer`, `UiSession` (тип), `UiNotifier`, `ApiAppDispatch`, `RenderFlags`, `CallerSource`, `RecipientCallers`, `NotificationDelivery`, `DeliveredNotification`.
- **`dmg-ui/graph`:** `UiGraphProvider`, `UI_EDGE_KINDS`.
- Новых npm-пакетов нет.

## Возврат к брифу Ф4 (срез А, С-7 (в))

Правка контракта канала — явная, отдельным коммитом K1, с записью решения `D-UI-<n>` в Ф7.

1. `src/runtime/ports.types.ts:4-13`:
   ```ts
   type UcCause = { readonly requestId: string } | { readonly eventId: string };
   type UcCall = { readonly module: string; readonly uc: string; readonly input: unknown } & UcCause;
   ```
   `RefreshPort` и `RefreshSignal` не меняются.
2. Исполнитель строит вызов без `node`:
   - модуль UC — внутренний класс `runtime/` по `set.app.modules[].useCases` (корень `dmg-core`, без `/graph`);
   - причина — из `TraceJson` канала или сигнала;
   - места: `src/runtime/declared-reads.ts:37`, `src/runtime/action-run.ts:102-107`, спеки `declared-reads.types.ts:8-9`, `action-run.types.ts:32-33`;
   - записи наблюдателя по-прежнему с `id` узла и полным следом (`instance-records.ts`).
3. `src/server/uc-routes.ts:27-91`:
   - карта `(module, uc)` → маршрут в объединении узлов (сессия: экраны и `uses` узлов канала; уведомитель: `reads` уведомлений);
   - один и тот же UC из разных узлов — один маршрут; модуль сверяется с `DefIndex.moduleOf`;
   - `OPERATION_NOT_FOUND { module, uc }` — настоящий модуль (сейчас `id` узла, `:71`).
4. `src/server/server-calls.ts:22-27`, `:38-76` — схема простой команды; `src/server/client-input.ts:20` — `ClaimedCause` (`requestId` | `eventId`, до 256 символов) вместо `ClaimedTraceJson`.
5. `src/server/ui-session.ts:123-141`:
   - `requestId` → `Trace.fromRequest({ requestId, channel })`, `correlationId = requestId`;
   - `eventId` → выданный след, иначе `generated`.
6. `src/server/ui-notifier.ts:79`, `:117`, `:140-144` — внутренний путь на новую форму.
7. Тесты (переписываются ожидания, сценарии сохраняются): `screen-runtime.test.ts:126-140`, `screen-instance.test.ts`, `screen-refresh.test.ts`, `uc-routes.test.ts`, `ui-session.test.ts` (10 мест `node`), `ui-notifier.test.ts`, `ucs-dispatch.test.ts`, `testing/ui-server-fixture.ts`. `StubUcPort` ключуется по `uc` и правки не требует (`testing/ui-runtime-fixture.ts:62-92`).

Не входит: `ActionView` и подписи (раздел 4), `UiIds`, `RenderFlags`, `watch`.

## Открытые вопросы

### Стратегические (решает Нурболат)

Номер С-6 этой фазой не занят: подписи в виде, поиск уведомления и `RenderFlags` решаются без правки ядра (раздел 4).

- **С-7. Форма вызова UC за проводом и подписка — решён: (в) и (1)** (ответ Нурболата в терминале, 2026-11-16).

  **Что сейчас даёт `node`** (`UcCall`, `src/runtime/ports.types.ts:8-13`):
  1. *Сверка «только объявленное» на сервере* — `UcRoutes.route(node, uc)` (`src/server/uc-routes.ts:59-64`). Узел называет клиент (аудит f4 №2, стр. 877), поэтому проверка фактически сводится к объединению узлов, открытых сессии: все экраны набора и узлы канала (`:27-44`; уведомления закрыты, `:47-56`). Без `node` та же проверка по объединению — защита не теряется.
  2. *Модуль UC* — берётся не из `node`, а из `DefIndex.moduleOf(uc)` (`:84`). `node` различает лишь одноимённые UC двух модулей — без него это делает имя модуля в вызове. Так же адресует `dmg-core`: `CommandTransport.send(module, command, …)` (`dmg-core` `src/app/client/module-api.ts:21-28`).
  3. *`id` для наблюдателя* — записи пишет исполнитель сам, со своим `id` узла (`src/runtime/screen-instance.ts:91`, `instance-records.ts`). Сервер берёт `node` только в мету `logger.warn`/`error` (`server-calls.ts:49-56`, `:68`) и в `OPERATION_NOT_FOUND`, где это даже вводит в заблуждение (`uc-routes.ts:71`).
  4. Сверка по Def на стороне исполнителя (`declared-reads.ts:31-36`, `ActionRun`) и правила графа UI-08, UI-09, UI-11, UI-12 от `node` не зависят. Policy и `callers` UC — граница безопасности.

  **Вывод:** без `node` обойтись можно. Сверка объявленного остаётся двухуровневой: исполнитель — по Def, сервер — по объединению объявленного набором. Теряется только «узел, назвавший себя сам» в серверном логе и клиентский `correlationId` (его никто не задаёт иначе, чем `= requestId`).

  **Варианты формы вызова:** (а) оставить `UcCall { node, uc, input, trace }`; (б) простая команда только на проводе, узел подставляет серверная половина канала (дублирует `UcRoutes`); **(в) простая команда в ядре — выбрано**:
  ```ts
  // клиент → сервер
  { kind: 'call', id: 'c7', call: { module: 'todo', uc: 'completeTask', input: { taskId }, requestId: 'r-12' } }
  // чтение по сигналу перечитывания
  { kind: 'call', id: 'c8', call: { module: 'todo', uc: 'listTasks', input: {}, eventId: 'e-41' } }
  ```
  Пользователь — по токену соединения (`PageHost.connect(token)`), канал следа — из сессии, `correlationId = requestId`. Различение `requestId` и `eventId` нужно критерию 6: чтение по событию продолжает цепочку в логе операций. In-process каналы (диалог, будущий `tg-bot`) `UcCall` сами не строят — его строит исполнитель, поэтому каналы не правятся.

  **Подписка (`watch`) в коде страничного канала** — эскиз:
  ```ts
  // client/wire-ports.ts — порты исполнителя поверх провода
  class WirePorts implements UcPort, RefreshPort {
    private readonly listeners = new Map<string, (signal: RefreshSignal) => void>();
    private readonly pending = new Map<string, (result: SerializedResult) => void>();
    private next = 0;
    constructor(private readonly end: ClientEnd) {
      end.onMessage((message) => {
        if (message.kind === 'signal') this.listeners.get(message.watch)?.(message.signal);
        if (message.kind === 'result') this.pending.get(message.id)?.(message.result);
      });
    }
    call(call: UcCall): Promise<SerializedResult> {
      const id = `c${++this.next}`;
      return new Promise((resolve) => {
        this.pending.set(id, (result) => { this.pending.delete(id); resolve(result); });
        this.end.send({ kind: 'call', id, call });
      });
    }
    /** Синхронная отписка — как требует исполнитель; подписка уходит раньше `call` загрузки. */
    watch(address: AddressJson, listener: (signal: RefreshSignal) => void): () => void {
      const watch = `w${++this.next}`;
      this.listeners.set(watch, listener);
      this.end.send({ kind: 'watch', watch, address });
      return () => {
        this.listeners.delete(watch);
        this.end.send({ kind: 'unwatch', watch });
      };
    }
  }

  // server/page-connection.ts — одно соединение
  class PageConnection<U extends Identified> {
    private readonly watches = new Map<string, () => void>();
    constructor(private readonly session: UiSession<U>, private readonly push: (m: ServerMessage) => void) {}
    private watch({ watch, address }: WatchMessage): void {
      if (this.watches.has(watch) || this.watches.size >= WATCH_LIMIT) {
        this.push({ kind: 'watch-refused', watch });
        return;
      }
      try {
        // Сигнал — без payload, след обезличен (`UiSession.watch`).
        const off = this.session.watch(address, (signal) => this.push({ kind: 'signal', watch, signal }));
        this.watches.set(watch, off);
      } catch {
        // Адрес клиента не декодируется: внешний вход — отказ, не бросок.
        this.push({ kind: 'watch-refused', watch });
      }
    }
    private unwatch(watch: string): void {
      this.watches.get(watch)?.();
      this.watches.delete(watch);
    }
  }
  ```

  **Варианты подписки:** **(1) по адресу от клиента — выбрано**: сигнал без payload, со следом, обезличенным до `eventId` (`ui-session.ts:88`); сопоставление — по субъекту сессии. Остаток — «оракул факта события»: запись `refresh` с одними `params`, без `subject`, даёт подписчику на чужие параметры узнать, что событие по сущности было; данные открывает только перечитывание, а его держит Policy. (2) правило UI «`refresh` только с `subject`» — ломает общий экран потока у нескольких менторов; добавляется отдельно, если понадобится. (3) серверный реестр открытых экземпляров (прежний С-7 (б), f4 стр. 864) — сложно, защиты по узлу не требуется.

### Тактические (умолчание принимает оркестратор)

- **Т-1.** Раскладка `testing/page/{wire,client,server,graph}` с корнем — ради зон сканера; диалог остаётся плоским.
- **Т-2.** Две области: `main` и `side`. `moved` на тот же Def — на месте (листание), на другой Def — в соседнюю область, где прежний экземпляр закрывается. `exited` в `main` → вход `start`; в `side` — область пуста. Ссылка уведомления — в `side`. Вход маршрута — в `main`.
- **Т-3.** Форма: все поля разом, необязательные пустые опускаются. `rejected` — замечания всех полей. Текст замечания valibot — как есть; это допущение учебного канала (аудит Ф5 №7), в JSDoc.
- **Т-4.** Политики исходов — таблица раздела 1.
- **Т-5.** Подписи действий, локальных действий и выходов — из Def через `UiIds.findScreen(id)`, без `normalize()`. Правка ядра не нужна (раздел 4).
- **Т-6.** Уведомления исполняет `UiNotifier` на сервере. `PageDelivery` шлёт их в соединения получателя без `trace`; нет соединения — не доставлено. Отсев повтора — на клиенте.
- **Т-7.** Контекст рендера приходит в `hello` один раз на соединение. Устаревший признак влияет только на вид: сервер всё равно откажет (`readOnly` проверяет ядро `dmg-core`).
- **Т-8.** Личность: `tokens(token) → uuid | undefined` — порт сборки `PageHost`; клиент `uuid` не шлёт. Граница личности — аудит Ф5 №8.
- **Т-9.** Бросок `watch` ловит `PageConnection` (`watch-refused` и `logger.warn`); ядро не меняется.
- **Т-10.** JSON-форма проверяется тестом провода. Правило графа «схемы входа, выхода и данных JSON-представимы» — кандидат в долг `dmg-ui` (Ф7).
- **Т-11.** Вид узла `pageRoute` без параметров маршрута. Правило «параметры маршрута покрывают адрес» (`dmg-ui-web.md` §3) — трек `web-ui`. Префикс `PG`; правил два — PG-01 и PG-02.
- **Т-12.** `ExamplePagesArch` — отдельный граф одного приложения, как `ExampleDialogArch`. Общий граф двух приложений не делается.
- **Т-13.** Входы `examplePages` объявлены в привязке заново (тексты вправе отличаться по каналу); привязку диалога не трогать.
- **Т-14.** Ожидание в тестах — `PageWire.settled()` и `bus.delivered()`, без `Bun.sleep` (ревью Ф5, TST-04).
- **Т-15.** `snapshot()`/`resume(json)` вкладки — обе области; мусор или невосстановленный адрес — вход `start` в `main` (ФР-8, политика невосстановленного адреса).
- **Т-16.** В план фазы добавлен аудит `dmg-security-auditor`: провод, `PageHost` и правка маршрутов ядра (срез А). Прецедент — Ф4 и Ф5.
- **Т-17.** Предел подписок на соединение — 64; `id`, `watch` и токен — до 256 символов по схеме.
- **Т-18.** Имена: канал и поставщик `dmg-ui-pages`, версия — константа `0.1.0`; приложение `examplePages`; маршруты `tasks` `/` и `assigned` `/assigned`.
- **Т-19.** Снимки `PageRenderer` — те же 7 примеров, что у диалога; второй `describe` в `preview/example-preview.test.ts`, `__snapshots__/` в репо.

## Расхождения spec, plan и design с кодом

1. **f5, находка автора В п. 1 и комментарий `testing/dialog/dialog-replies.ts:150`** («`AnyScreenDef` не отдаёт `actions`») неверны: `src/manifest/screen-def.types.ts:157-167` даёт `actions` и `locals` с `label`. Диалог строит JSON Schema через `normalize()` (`dialog-replies.ts:150-160`) без нужды. Правка диалога — вне Ф6: кандидат на ревью или Ф7.
2. **f4 решение 2 (стр. 51) и JSDoc `src/runtime/ports.types.ts:4-7`:** «`node` — сверка объявленного на сервере». Узел называет клиент, и проверка сводится к объединению узлов сессии (`src/server/uc-routes.ts:27-44`, `:59-64`; аудит f4 №2). Снимается срезом А.
3. **`src/server/uc-routes.ts:71`:** в поле `module` у `OPERATION_NOT_FOUND` — `id` узла (ревью f4, стр. 942). Снимается срезом А.
4. **f4, эскиз страничного канала (стр. 447-450):** там сказано «JSON-провод на каждом вызове и сигнале». Но `watch` синхронно возвращает отписку (`ports.types.ts:28-33`, `screen-instance.ts:95`), а за проводом подписка асинхронна. Гарантия «подписка до загрузки» (`screen-instance.ts:78-117`) держится, только если провод сохраняет порядок сообщений — требование к каналу, для `web-ui`: один упорядоченный канал или подтверждение `watch`.
5. **`dmg-ui-web.md` §3:** правило «параметры маршрута покрывают адрес» требует адреса в URL, а spec относит это к «За рамками» → трек `web-ui` (Т-11).
6. **f5, расхождение 6 и находка 2** (`UiIds` без поиска уведомления): второму каналу это не нужно — реестр представлений держит `id` сам. Кандидат в ядро снимается.
7. **f4, «Вход для брифа Ф6»** (стр. 867, JSON-форма `exited.data`): в страничном канале `exited.data` провод не пересекает — исполнитель на клиенте.
8. **Plan, Ф6:** задачи аудита безопасности и среза А не было — добавлены (Т-16, С-7).
9. **Spec, ФР-4** («вызов… только на объявленное (`DeclaredSet`)»): на сервере фактически объявленное набором (объединение узлов). После среза А это явно; запись — в Ф7 (вход f4 стр. 868).
10. **f5, находка 3** (`RenderFlags.of` требует `Caller` на каждое открытие): в страничном канале — один раз на соединение (Т-7); ядро не меняется.

## Правила (ID `rules.md`)

- Пакет `dmg-ui`:
  - CODE-01…04; `typescript.md` (простые типы, `as` с обоснованием — одно, в `PageViews`; типы в `*.types.ts`);
  - TST-04 (без таймеров), TST-05, TST-08, TST-09 (сквозной — один на канал), TST-10;
  - ERR-01 (внешний вход — отказ, не бросок; ошибка сборки — бросок), ERR-06 (исчерпывающий `switch`), ERR-07 (`warn`/`error` серверной половины без данных);
  - ARC-04, ARC-08 (канал — только публичные входы), ARC-13 (префикс `PG`, один поставщик);
  - нейтральность: сканер слов на `src` — ноль; `dmg-core/app` — только в `src/server/`; правила трека (нет `init(`, `!`, `any`).
- Расширение графа `dmg-core` — `docs/guides/graph-extension.md` §3 (вид Def, поставщик, правило), §6 (ловушки: свой корень, `DomainIds`, бросок в `check`).
- u7-school: кандидаты в чистку тестов — строкой в отчёте.

## Документы

Срез `dmg-core` не правит — раздел по `docs:impact` не требуется. Вход для Ф7 (документы `dmg-ui`):
- гайд «Пакет канала»: граница JSON и перечень сообщений; порядок `watch` → `call`; канал не передаёт клиенту `trace` доставки; личность по токену; оракул записи `refresh` без `subject` (С-7, подписка); подписи из Def без `normalize()`;
- решение `D-UI-<n>` по С-7;
- долг: Т-10, расхождение 1.

## Критерии приёмки Фазы 6

- `bun run check` пакета `dmg-ui` зелёный. Тестов не меньше 597 плюс новые; переписанные в срезе А ожидания перечислены в отчёте автора, сценарии сохранены.
- `ExamplePagesArch`:
  - `reportArchCheck` — код 0;
  - в графе узлы `examplePages/tasks` и `examplePages/assigned` вида `pageRoute` от поставщика `dmg-ui-pages`, рёбра `opens`, пять рёбер `presents`;
  - два прогона `document(v).serialize()` равны (критерий 3).
- PG-01 и PG-02: сцена с нарушением — код 1 и строка `PG-0N: …` в отчёте `arch:check` (критерий 4).
- Сквозной `page-story.test.ts` зелёный:
  - список и карточка открыты одновременно в `main` и `side`;
  - вход формой, переход в соседнюю область;
  - уведомления и перечитывание по проводу;
  - цепочка в логе операций: `listAssignedTasks` B с причиной `event`, `getTaskAssignee` от `system`;
  - журнал провода — только строки, круг JSON `toStrictEqual`, сообщения `notification` без `trace` (критерии 1, 11).
- `channels-story.test.ts`: проекции записей `outcome` двух каналов равны. В привязках нет `*.code.ts`, `*.screen.ts`, `*.story.ts`. `dialog-story.test.ts` зелёный без правки.
- Примеры экрана (не меньше двух) и уведомления (не меньше одного) рендерятся `ExamplePreview` через `PageRenderer`, снимки в репо (критерий 8).
- Сканер импортов: клиент страничного канала не импортирует `dmg-ui/server` и `dmg-core/app`; сервер канала не импортирует клиент; пример не импортирует привязки; реальное дерево — ноль нарушений (критерии 2, 11).
- В `src` нет `init(`, полей с `!`, `any`; сканер слов на `src` — ноль; `dmg-core/app` — только в `src/server/`.
- Срез А: в `src/runtime/ports.types.ts` нет `node`; маршрут UC — по `(module, uc)`; аудит безопасности — без `error`.
- `package.json`: peer — ровно `dmg-core` (`^0.6.1`) и `valibot`; `dependencies` нет.

## Итог среза А (2026-11-16) — `dmg-ui` `14d4489` (K1)

Red (`dmg-test-designer`, Sonnet): 7 тестовых файлов `src/runtime/`, `src/server/`; 576 pass / 31 fail — только новая форма `UcCall`. Замечание дизайнера: command отклоняется по любому `eventId`, не только по выданному — передано автору.

Автор (Opus): `UcCall = { module, uc, input } & UcCause`; новый `runtime/uc-calls.ts` (`UcCalls`: модуль по `set.app.modules[].useCases`, причина из `TraceJson`; след Job — `CodeDefect`); `ClaimedCause` вместо `ClaimedTraceJson`; маршрут по `(module, uc)` в объединении узлов, `OPERATION_NOT_FOUND { module, uc }`; command с любым `eventId` — `warn` и `SERVER_INTERNAL` до построения следа; уведомитель на новой форме с цепочкой события. Гейт оркестратора: `bun run check` — biome 256 файлов, `tsc` чистый, 607 pass / 0 fail, 71 файл; `dialog-story.test.ts`, `json-boundary.test.ts` — без правки.

Решения автора вне брифа (на ревью):
1. `UiSession.call` и `ServerCalls.call` принимают `raw: unknown` — честный тип недоверенного входа; `UiSession` по-прежнему `UcPort`.
2. Признак «command по событию» вычисляет `ServerCalls` из причины.
3. Внутренний путь уведомителя тоже проходит схему `ClaimedCause`.
4. След Job у исполнителя → `CodeDefect` → `SERVER_INTERNAL`; ветка тестом не покрыта.

Кандидат в чистку тестов (реестр долга `dmg-ui`, Ф7): `uc-routes.test.ts` «два одноимённых UC в узле — бросок» срабатывает на «UC вне приложения»; случай двух одноимённых UC одного модуля не покрыт.

## Итог среза Б (2026-11-16) — `dmg-ui` `60c90de` (K2)

Red (`dmg-test-designer`, Sonnet): 7 файлов (граф, правила, представления, граф привязки, блок `PageRenderer` в `example-preview.test.ts`, `checks/core-import-scanner.page.test.ts`). Дубль «реальное дерево — ноль» (`core-import-scanner.test.ts:268`) удалён автором по решению оркестратора (TST-08).

Автор (Sonnet): `testing/page/page-channel.const.ts`; `page/graph/` — `PageRouteDef`, `page-kinds.ts`, `PageGraphProvider`, `route-entry.rule.ts` (PG-01), `entry-route.rule.ts` (PG-02); `page/client/` — `PageViews`, `PagePresenter`, `PageNotePresenter`, `PageRenderer`; `example/pages/` — app, routes, views (четыре `*.view.ts` + `task-lines.ts`), arch, index; зоны сканера. Эскалация: red-тест ждал пустой `report.lines` у `reportArchCheck` — решение оркестратора: две итоговые строки, как `example-graph.test.ts:20`. Гейт оркестратора: biome 283 файла, `tsc` чистый, 688 pass / 0 fail, 77 файлов; снимки — +14, прежние 7 не изменились.

Решения автора вне брифа (на ревью):
1. PG-02: текст `вход приложения <appId>: экран <id> не открывает ни один маршрут`; `id` приложения — в конструктор правила (при нуле маршрутов приложение по графу не найти).
2. Зона графа канала: в `allowedPaths` добавлен `page/page-channel.const` (имя канала из корня канала).
3. Формат страницы: `# <label>`, шапка заместителя «только чтение», тело, формы на доступные действия и локальные — поля (варианты через `|`, «(необязательно)», `____`) и `[label]`; отказ — текст и `[Повторить]`.
4. `PagePresenter` без `caught`: отказ — `refusal.text`; свои тексты — срез В, если нужны.
5. `task-lines.ts` — копия логики привязки диалога (импорт из `example/dialog/` запрещён зоной). Вопрос ревью: общий помощник в `example/` или допустимый дубль двух каналов.

## Итог среза В (2026-11-16) — `dmg-ui` `e99d900` (K3)

Red (`dmg-test-designer`, Sonnet): `page/wire/page-wire.test.ts`, `page/server/page-host.test.ts`, `page/client/page-client.test.ts`, `page-story.test.ts`. Дополнения дизайнера к брифу (приняты): `PageWire` — класс (`new PageWire(host)`, `wire.connect(token)`); в `PageClient` — `routes` и `retry(region)`; «мусор → `refused`» проверяется на `PageHost`, не на проводе; `exited` в `side` на примере не воспроизводится.

Автор (Opus): `wire/` (`page-messages.ts` строгие схемы, `page-wire.ts`), `server/` (`page-host.ts`, `page-connection.ts`, `page-delivery.ts`, `page-server.types.ts`), `client/` (`page-client.ts`, `page-regions.ts`, `page-forms.ts`, `wire-ports.ts`, `page-inbox.ts`, `page-traces.ts`, `.types.ts`, `.const.ts`), `index.ts`; свои тесты — `client/page-forms.test.ts` (два поля, `rejected` по обоим), `page/page-assembly.test.ts` (приложение чужого канала — бросок).

Эскалации и решения оркестратора:
1. Пять тестов `page-client.test.ts` открывали «Сыр» со страницы 0 при `TASK_PAGE_SIZE = 2` — правка данных: «Молоко» (`TASK_B`), сценарии те же.
2. Зоны клиента и сервера: `allowedPaths` + `page/page-channel.const` (как у графа в срезе Б) с тестом; `PageClient` и `PageHost` проверяют `app.channel === PAGE_CHANNEL` (бросок, как `DialogChannel`).
3. `ModuleSpecifiers` сканера принимает комментарий с `` `from` `` за импорт — долг `dmg-ui` (Ф7), не чинится.

Гейт оркестратора: biome 306 файлов, `tsc` чистый, 783 pass / 0 fail, 83 файла; `page-story.test.ts` — три прогона подряд зелёные; таймеров, `any`, `init(` в `testing/page` нет.

Решения автора вне брифа (на ревью и аудит):
1. Схемы `v.GenericSchema<unknown, T>` сверяются с ручными типами; трансформы возвращают `undefined`, потерянные JSON.
2. Схемы строгие в обе стороны: новое поле `SerializedError` в `dmg-core` — клиент отбросит `result`, вызов повиснет. **Вопрос ревью.**
3. `refused.reason` — одно значение `'malformed'`.
4. Провод: сервер начинает обработку в порядке отправки, обрабатывает параллельно; `close` — в очереди после отправленного; сообщение сервера не по схеме клиенту не доставляется.
5. `settled()` после пустой очереди ждёт 100 ходов микрозадач (`QUIET_TURNS`) — запас на реакцию клиента. **Вопрос ревью** (TST-04).
6. `WirePorts.call` проверяет свой вызов схемой и отклоняет промис при несоответствии (иначе `refused` без `id` и висящий вызов).
7. `watch-refused` снимает слушателя без `unwatch`; `refused` и повторный `hello` клиент игнорирует.
8. Формы: пустое необязательное поле опускается, `initial` не подставляется; значение без совпадения с подписью — как есть.
9. Заметки области заменяются на каждый сигнал; неизвестный маршрут закрывает `main`; `exited` в `side` — пусто и заметка; `confirm` без ожидания — `unavailable/disabled`.
10. В снимке нет `state`, если у экрана его нет.
11. Контекст `hello` — след `generated`; вызывающий не разрешился — признаки `false`.
12. `warn` на мусор и каждый отказ подписки — фиксированные тексты без данных клиента.
13. В `page/index.ts` нет объединений `ClientMessage`/`ServerMessage` и `PageDelivery`.

Для аудита: размер строки клиента и `input` не ограничен — только длина идентификаторов.

Кандидаты в чистку тестов (Ф7): `page-client.test.ts` «вызовы клиента несут только module, uc, input и причину» дублирует `toStrictEqual` в «вход маршрута…» и «exited в main…»; `page-wire.test.ts` «settled в тишине возвращается сразу» почти ничего не проверяет.

## Итог среза Г (2026-11-16) — `dmg-ui` `99e62c7` (K4)

Red (`dmg-test-designer`, Sonnet): `testing/channels-story.test.ts` — сторис `finishTasks` на диалоге и страницах; проверки (1)–(4) брифа **зелёные сразу** — ядро не различает каналы без правки кода; `checks/package-manifest.testing.test.ts` — новый кейс `arrayContaining` (red), список внутренних + `WirePorts`, `PageConnection`, `PageRegions`, `PageForms`. Уточнение: `stories` двух приложений — разные массивы с одними `StoryDef`, сравнение поэлементно по ссылке; `.set` — `toBe`. Ловушка для тестов: постоянный `requestIds` даёт отсев повтора «Запрос уже принят» — нужен счётчик.

Автор (Sonnet): `testing/index.ts` — экспорт `./page` и `./example/pages`. Гейт оркестратора: biome 307 файлов, `tsc` чистый, 788 pass / 0 fail, 84 файла.

## Аудит безопасности Фазы 6 (2026-11-16) — `dmg-security-auditor`, Opus, diff `c2cd994..99e62c7`

`error` — 0, `warn` — 2, `info` — 3; регрессов по Ф4 и Ф5 нет; повторный аудит Ф4 №3 закрыт (command по событию — `warn`, не `error`).

- **W1 (отказ в обслуживании).** `testing/page/server/page-connection.ts:33-44,70-73,114`, `wire/page-messages.ts:20,32,38`, `server/page-host.ts:46-61`: строка клиента, `input`, `params` — любого размера и вложенности; одновременных `call` и соединений на токен — сколько угодно; `warn` на каждую строку не по схеме; без явного `close` сессия, подписки и запись в `PageDelivery` живут вечно. Предложение: `raw.length` до `JSON.parse` (64 КиБ → `refused`), предел одновременных `call` на соединение (16), предел соединений на `uuid`, `warn` на мусор — раз на соединение; для `web-ui` — предел кадра и `close` при обрыве.
- **W2 (пути отказа клиента без тестов).** `client/page-inbox.ts:27-38`, `page-client.ts:229,260`, `wire/page-wire.ts:127-131`: уведомление с неизвестным `id` или данными не по схеме; `openLink` с недекодируемым адресом; сообщение сервера не по схеме; `resume` снимка A под токеном B (упирается в Policy); `resume` с мусорной `side`.
- **I1.** `src/server/ui-session.ts:126-134`: `requestId` клиента = `correlationId` — клиент может вписать вызовы в чужую цепочку лога; данных не открывает, отсев повторов `dmg-core` ключуется по вызывающему. В гайд «Пакет канала»: `correlationId` в логе — заявление клиента.
- **I2.** `client/page-renderer.ts:40`, `page-inbox.ts:43`: данные в тексте страницы без экранирования — для `web-ui` требование к рендереру (гайд).
- **I3.** `client/wire-ports.ts:48-51`, `page-client.ts:386-389`: в `refused` нет `id`, при `close` ожидающие вызовы не отклоняются — промисы висят, `pending` растёт; мешает закрыть W1. Предложение: `refused { reason, id? }`, отклонять `pending` при `close`.

Проверено чисто: срез А (нет `node`, `ClaimedCause`, command с любым `eventId`, `generated` для невыданного, клиентские `trace`/`channel`/`correlationId` не попадают в след, настоящий модуль в `OPERATION_NOT_FOUND`), провод и сервер (строгие схемы, пределы id, `watch`, личность по токену, `signal` и `notification` без утечек), клиент (схемы сообщений, `v.parse` уведомлений, `openLink`/`resume` — граница Policy), секретов и `data/` нет.

## Ревью Фазы 6 (2026-11-16) — `dmg-reviewer`, Opus, diff `c2cd994..99e62c7`

`error` — 0. Критерии 1, 2, 3, 4, 8, 11 выполнены. `warn`:
- **R1.** `src/server/uc-routes.ts:87` — `?? new Map()` выводится в `Map<any, any>` (`tsc --strict`): нужен `new Map<string, UcRoute>()`.
- **R2.** `src/server/uc-routes.test.ts:201` — «два одноимённых UC» падает на ветке «вне приложения»; ветка «в модуле X два UC» не покрыта.
- **R3.** `src/runtime/uc-calls.ts:36` — «след Job — отказ» без теста после переезда логики из сервера (TST-08).
- **R4.** `testing/page/wire/page-messages.ts:146-159,189` — строгие схемы сервера на клиенте повторяют формы `dmg-core` (`SerializedError`, `TraceJson`): новое поле `dmg-core` → `PageWire.deliver` молча отбросит, вызов повиснет.
- **R5.** `wire-ports.ts:35-47,81-84`, `page-wire.ts:62-63` — без тестов: `WirePorts.call` отклоняет вызов не по схеме; сообщение сервера не по схеме не доставляется; `watch-refused` снимает слушателя.
- **R6.** `testing/page/graph/entry-route.rule.ts:31` — текст PG-02 перевёрнут: «не открыт ни одним маршрутом».
- **R7.** `testing/page/client/page-inbox.ts:33` — `catch {}` глотает любой бросок представления.

`info`: поставщик страниц — одно приложение (`duplicate-provider` при двух) — вход Ф7; `route-entry.rule.ts:22` — `v.parse` в `check` (ловушка graph-extension §6); `uc-calls.ts:32-41` — `switch` без ветки `never`; `page-connection.ts:115` — `warn` «адрес не декодируется» на любой бросок; JSDoc длиннее 6 строк без `@see` (`page-client.ts:60`, `page-forms.ts:4`, `page-host.ts:22`, `page-wire.ts:19`, `page-delivery.ts:8`, `page-inbox.ts:5`); 33 ссылки на `Т-NN`/«бриф Ф6» в коде пакета — Ф7 (на `D-UI-<n>` и гайд); `channels-story.test.ts:211` — тавтология `exampleCodes()`; `uc-routes.test.ts:57` — `as` без обоснования; `page-host.test.ts:255` — параметр `_n`; `task-lines.ts` — допустимый дубль в Ф6, в Ф7 — в корень `testing/example/`.

Ответы: `raw: unknown` — допустимо; PG-02 с `id` приложения в конструкторе — допустимо; строгость «клиент → сервер» верна, «сервер → клиент» для вложенных форм `dmg-core` вредна — `v.object` на клиенте, отброс → ошибка провода и отказ ожидающих вызовов; `QUIET_TURNS = 100` приемлем для учебного провода при тесте на реакцию через k ходов и записи долга `web-ui`; `WirePorts.call` с отказом — верно, нужен тест.

Кандидаты в чистку тестов: `page-client.test.ts:351` (форма вызова — дубль ядра); `page-wire.test.ts:190` («settled в тишине»); `ui-session.test.ts:389` (дубль `uc-routes.test.ts:121`); `page-wire.test.ts:246-280` (дубль таблицы мусора `page-host.test.ts:230-251`).

### Решения оркестратора — доработка одним заходом (K5, автор — Opus)

Все пункты тактические, стратегических нет.

1. **R1, R2, R3** — исправить; тест на след Job — в `src/runtime/screen-runtime.test.ts` (открытие со следом Job: отказ вида, запись дефекта, UC не вызван).
2. **R4 + I3 (аудит)** — на клиенте вложенные формы `dmg-core` (`result.error`, `signal.trace`, `hello.context`) — `v.object` без строгости; конверт сообщения сервера строгий. Отброс сообщения сервера — в ошибки провода (`settled()` бросает) и отказ ожидающих вызовов `WirePorts`; `refused { reason, id? }` — `id`, если конверт разобрался, и отказ этого вызова на клиенте; при `close` — отказ всех ожидающих.
3. **R5** — по именованному тесту на каждый из трёх путей.
4. **R6** — текст PG-02 `вход приложения <appId>: экран <id> не открыт ни одним маршрутом`; тест — по новому тексту.
5. **R7** — бросок представления уведомления не глотается молча: запись дефекта наблюдателю (если `UiObserver` это выражает) или счётчик отброшенных у `PageInbox`; тест.
6. **W1 (аудит)** — пределы в `PageConnection`/`PageHost`: длина строки клиента до `JSON.parse` — 64 КиБ (больше → `refused`); одновременных `call` на соединение — 16 (сверх → `result` с отказом, код — из существующих ошибок `dmg-core`/`dmg-ui`, выбор автора с обоснованием); соединений на `uuid` — 8 (сверх → `refused`); `warn` на мусор — один раз на соединение. Константы — в `*.const.ts`; тест на каждый предел.
7. **W2 (аудит)** — тесты путей отказа клиента: уведомление с неизвестным `id` и с данными не по схеме; `openLink` с недекодируемым адресом; сообщение сервера не по схеме; `resume` снимка A под токеном B (отказ Policy, данных A нет); `resume` с мусорной `side`.
8. **`info`, правим сейчас:** `route-entry.rule.ts` — `safeParse`, нарушение строкой; `uc-calls.ts` — ветка `never`; `page-connection.ts:115` — нейтральный текст `warn` («подписка отклонена»); JSDoc длиннее 6 строк — сократить; `channels-story.test.ts:211` — тавтологию убрать; `uc-routes.test.ts:57` — без `as`; `page-host.test.ts:255` — без `_`.
9. **`QUIET_TURNS`** — тест в `page-wire.test.ts`: реакция клиента через k ходов микрозадач ловится `settled()`.
10. **Чистка тестов (TST-08)** — удалить четыре дубля из списка ревью.
11. **В Ф7 (не сейчас):** ссылки `Т-NN`/«бриф» в коде → `D-UI-<n>` и гайд; `task-lines.ts` → корень `testing/example/`; поставщик страниц на несколько приложений; долг `web-ui` — детерминированный признак простоя исполнителя, предел кадра и `close` при обрыве; гайд «Пакет канала» — I1 (`correlationId` — заявление клиента), I2 (экранирование в рендере `web-ui`), оракул `refresh` без `subject`; долг сканера — `ModuleSpecifiers` и комментарии.

## Итог доработки по аудиту и ревью (2026-11-16) — `dmg-ui` `483f8ac` (K5)

Гейт оркестратора: biome 311 файлов, `tsc` чистый, 809 pass / 0 fail, 86 файлов (было 788); снимки не изменились. Повторное ревью не запускалось: `error` не было.

По пунктам решений: (1) `Map<string, UcRoute>`; R2 — модуль `twins` с двумя `listTasks`, текст «в модуле twins два UC…»; тест следа Job — открытие карточки → `SERVER_INTERNAL`, `defect`, UC не вызван. (2) Вложенные формы `dmg-core` на клиенте — `v.object`, конверты строгие; `refused { reason, id? }`, причины `malformed`, `too-large`; сообщение сервера не по схеме — ошибка провода и обрыв; `ClientEnd.onBreak`; `WirePorts` отказывает вызов по `refused.id`, все ожидающие — при обрыве и `close`; вызов длиннее предела отклоняется до отправки. (3) Тесты R5 — `client/wire-ports.test.ts`, `wire/page-wire.test.ts`. (4) PG-02 — «не открыт ни одним маршрутом», точная строка в тесте. (5) `PageInbox` — запись `defect` наблюдателю (`PAGE_DEFECTS`), `PageViews.findNotification`. (6) `server/page-server.const.ts` (`CALL_LIMIT = 16`, `CONNECTION_LIMIT = 8`, `WATCH_LIMIT`), `wire/page-wire.const.ts` (`MAX_CLIENT_TEXT = 64 КиБ`, `QUIET_TURNS`); предел `call` — `SERVER_INTERNAL` (подходит для обеих причин, не заявляет ложного состояния отсева повторов, как `REQUEST_CONFLICT`); `warn` — раз на соединение. (7) Тесты путей отказа — `page-client.test.ts`, новый `page/page-refusals.test.ts` на настоящем `UiServer` (снимок A под токеном B: отказ `TASK_NOT_FOUND`, данных A нет). (8) `safeParse` в PG-01 (ветка недостижима через поставщика — без теста), `never` в `UcCalls`, «подписка отклонена», JSDoc ≤ 6 строк, тавтология убрана, без `as` и `_`. (9) Тест `QUIET_TURNS − 1`. (10) Удалены четыре дубля.

Осознанно изменённые тесты: `uc-routes.test.ts` (R2, `as`), `page-rules.test.ts` (PG-02), `page-host.test.ts` (таблица мусора — ожидаемый `id`), `channels-story.test.ts` (тавтология), заглушки `ClientEnd` (`onBreak`).

## Вход для Ф7

Пункт 11 решений по ревью; документы: гайд «Пакет канала» — граница JSON и перечень сообщений, порядок `watch` → `call`, личность по токену, пределы провода, I1 (`correlationId` — заявление клиента), I2 (экранирование в рендере `web-ui`), оракул `refresh` без `subject`, подписи из Def без `normalize()`; решение `D-UI-<n>` по С-7; долг `dmg-ui`: Т-10, расхождение 1 (диалог и `normalize()`), `task-lines.ts`, поставщик страниц на несколько приложений, `ModuleSpecifiers` и комментарии, детерминированный простой исполнителя, предел кадра и `close` при обрыве (`web-ui`); ссылки `Т-NN`/«бриф» в коде пакета → `D-UI-<n>`; ловушка тестов — постоянный `requestIds` даёт «Запрос уже принят».
