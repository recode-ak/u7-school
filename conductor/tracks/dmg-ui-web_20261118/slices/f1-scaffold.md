# Бриф Ф1: `f1-scaffold` — каркас `web-ui` и переезд страничного канала

Трек `dmg-ui-web_20261118`, Фаза 1. Черновик — `dmg-tech-lead` (2026-11-18), записал orchestrator. Spec — [spec.md](../spec.md), план — [plan.md](../plan.md).

## Решения orchestrator (2026-11-18)

- **Черновик принят целиком**, включая решение 5 (помощники тестов — публично через `dmg-ui/testing/fixtures`, запись `D-UI-69`): копии помощников отвергнуты ещё D-UI-34, вход — тестовый, переиграть — убрать четыре имени и переписать импорты. Вопросов Нурболату по фазе нет.
- **Числа плана поправлены по факту:** переезжают 14 тестовых файлов, 154 теста (в каталоге страницы — 11 файлов, 143 теста), 7 снимков; плюс 43 теста сканера зон.
- **Порядок коммитов:** red-тесты не коммитятся отдельно — один коммит «red + переезд» с зелёным `check` (workflow, шаг 8).
- **Слова, запрещённые сканером ссылок на трек** (расхождение 7): авторы не пишут в код и документы пакета «Ф1», «бриф», «ФР-N», «фаза N», `conductor/`, `u7-school`.

Репо: `~/dev/tools/dmg/dmg-ui`, база `v0.2.0` (`70b5ff9`). Базовая линия проверена: `bun test` — 2570 pass, 20 снимков (core 7 + chat-ui 7 + tg-bot 6). Дерево чистое.

## Расхождения spec/плана с кодом (поправить в плане до фазы)

1. **«11 файлов страницы, 114 тестов» неверно.** Фактически (`bun test <файл>`): 11 тестовых файлов в `packages/core/testing/page/` дают **143** теста. Рядом лежат ещё три файла: `page-story.test.ts` (1), `example/pages/example-pages-graph.test.ts` (3), `preview/example-preview.test.ts` (7, 7 снимков). Итого переезжают **14 файлов, 154 теста**, плюс 43 теста сканера зон страницы (`checks/core-import-scanner.page.test.ts`).
2. **Снимки: 7 в одном файле** `packages/core/testing/preview/__snapshots__/example-preview.test.ts.snap` — совпало с планом.
3. **Тесты страницы не обходятся публичными входами.** Переезжающие тесты берут внутренности ядра, которых нет ни в `dmg-ui/testing`, ни в `dmg-ui/testing/fixtures` (ровно шесть имён, D-UI-34):
   - `UiScene` — `page-rules.test.ts:4`, `page-views.test.ts:9`;
   - `requestTrace` — `page-forms.test.ts:15`;
   - `ExampleStubAppDef` — `page-assembly.test.ts:13`;
   - `exampleUser` — `page-host.test.ts:22`;
   - константы `ASSIGNED_ID, CARD_ID, LIST_ID, TASK_A, TASK_B` — `page-client.test.ts:15-19`, `page-story.test.ts`, `page-refusals.test.ts:11`; они есть в `example/index.ts`, но не в `testing/index.ts`.

   Относительный импорт из пакета в `core` запрещён (`PackageDirections`), поэтому нужно решение (ниже, пункт 5 «Решений брифа»).
4. **Тест превью в ядре нельзя оставить.** `preview/example-preview.test.ts:2,13` импортирует `examplePageViews` и `PageRenderer`, а ядро `web-ui` знать не вправе.
5. **Номер следующего решения — `D-UI-69`** (последнее — `D-UI-68`). Долг: последний выданный `DEBT-UI-29`; Ф1 новых записей не заводит.
6. **Сканер слов не ловит «page» в `packages/core/testing`.** `ChannelWordScanner` читает только `packages/core/src` (`channel-word-scanner.test.ts:50`). Слова `page/url/страниц…` (`channel-word-scanner.ts` EXACT/STEMS) переезд не затрагивает.
7. **Ловушка для документов.** `track-references.test.ts:96-122` сканирует `packages/**`, `checks/**`, `acceptance/**`, `examples/**`, README, docs, llms.txt, debt.md на «Ф1», «бриф», «ФР-N», «фаза N», `conductor/`, `u7-school`. В код, комментарии и документы пакета таких слов писать нельзя. Каждое `D-UI-N` обязано существовать в `decisions.md` (`rule-catalog.test.ts:222`).

## Границы

Правится только репо `~/dev/tools/dmg/dmg-ui`. Код u7-school не трогается.

- **Создаётся:** `packages/web-ui/{src,testing}`, `checks/browser-globals.ts` + тест, `checks/package-manifest.web-ui.test.ts`.
- **Правится:** `package.json` (exports), `checks/*`, `acceptance/channels-story.test.ts`, `packages/core/testing/{index,fixtures}.ts`, `scripts/consumer-smoke.sh`, документы (раздел «Документы»).
- **Не трогается:** `packages/chat-ui`, `packages/tg-bot`, `examples/tg-bot`, `packages/core/src`. Поведение кода страницы не меняется: правки в перенесённых файлах — только импорты, выходящие за переносимое дерево.
- **Вне Ф1:** `examples/web` и `ExampleZoneScanner` (жёстко завязан на `tg-bot`, `example-zone-scanner.ts:15-36`) — Ф10. Гайд «Web-канал» — Ф11.

## Решения брифа

Что принято, как переиграть.

1. **Имя канала, константы и вид рёбер не меняются.** `PAGE_CHANNEL='dmg-ui-pages'`, `PAGE_VERSION='0.1.0'` (`page-channel.const.ts:2,5`), узел `pageRoute`, ребро `opens` (`page-kinds.ts:5,8`). Причина: имя идёт в след и в записи лога (`page-host.ts:63,81`) и закреплено тестом (`page-graph-provider.test.ts:33`); перенос не меняет поведение. Переименование (если нужно) и версия = версии пакета — Ф6. Переиграть: правка констант и тестов.
2. **Раскладка зеркальна `chat-ui`: `src/` — код канала, `testing/` — привязка примера.** Подкаталог `page/<зона>/…` переезжает в `packages/web-ui/src/<зона>/…` с теми же относительными путями, поэтому внутренние импорты не меняются.
3. **Провод в памяти (`PageWire`, `wire/page-wire.ts` + `page-wire.const.ts`) остаётся в `src/wire/`** и экспортируется из `dmg-ui/web-ui`. Альтернатива: вынести в `testing/wire/`, но это раскол `page-wire.const.ts` (`MAX_CLIENT_TEXT` нужен клиенту и серверу, `QUIET_TURNS` — только проводу в памяти) и лишний дифф. В Ф3 (DEBT-UI-7/8) бриф решает судьбу: боевой провод рядом, `PageWire` — в `testing`. Переиграть: один `git mv` и раскол константы.
4. **Слова сканера для `web-ui` в Ф1 не добавляем.** Нужный словарь (названия фреймворков) относится к Ф2, где появляется контракт, к которому привяжется фреймворк; тогда добавить `ChannelWordScanner.webUi()` по образцу `chatUi()` (`channel-word-scanner.ts`).
5. **Помощники и константы для переехавших тестов — публично, а не копиями.**
   - `dmg-ui/testing/fixtures` растёт с 6 до 10 имён: `UiScene` (`ui-arch.ts`), `requestTrace` (`ui-runtime-fixture.ts:43`), `exampleUser` (`ui-server-fixture.ts:24`), `ExampleStubAppDef` (`ui-app-fixture.ts:12`).
   - `dmg-ui/testing` получает константы примера `ASSIGNED_ID, CARD_ID, LIST_ID, TASK_A, TASK_B` (проверка состава там — `arrayContaining`, `package-manifest.testing.test.ts`, не ломается).
   - Фиксируется новой записью `D-UI-69`; в `D-UI-34` добавляется «*Уточнено D-UI-69*» (так сделано для D-UI-61/63), «ровно шесть» в D-UI-34 текстом не правится задним числом.
   - Отвергнутое по D-UI-34: копии помощников (расхождение копий).
   - Альтернатива: локальные копии в тестах `web-ui` (`Trace.fromRequest({requestId}).toJSON()`, `{uuid, hasRole:()=>false}`, `ExampleArch` + `UiGraphProvider` вместо `UiScene.appOf`, локальный `UiAppDef` вместо `ExampleStubAppDef`). Дёшево, но дубли.
   - Переиграть: убрать четыре имени из `fixtures.ts`, переписать импорты.
6. **Тесты из `src/` берут привязку примера относительно: `../../testing`** (образец: `chat-ui/src/graph/chat-examples.test.ts:32`). По имени `dmg-ui/web-ui` из файла в `packages/web-ui/src` импортировать нельзя (`PackageDirections`: «не импортируют из его же каталога»). Из `testing/` код канала берётся по имени `dmg-ui/web-ui` (как `chat-ui/testing/conversation-story.test.ts:16`).
7. **Тест превью переезжает, не удаляется.** `git mv` в `packages/web-ui/testing/example/example-preview.test.ts` + снимок в `testing/example/__snapshots__/`. Причины: рендерер другой (`PageRenderer`), снимки — вид примеров в канале web; у `chat-ui`/`tg-bot` та же схема (по снимку-тесту на канал). `ExamplePreview` остаётся в `core/testing/preview/` без собственного теста: покрыт тестами каналов, дубля нет (TST-08). 7 снимков не убывают (20 всего).
8. **`core-import-scanner.page.test.ts` переименовывается (`git mv`) в `core-import-scanner.web-ui.test.ts`**, константы путей меняются на `packages/web-ui/…`. Тесты зон (43) не удаляются; три теста «пример и привязки не знают друг друга» (`:175-202`) переписываются на новые пути (см. «Шаги»).
9. **Глобалы браузера — новый класс `BrowserGlobalScanner`** (`checks/browser-globals.ts`), `NetworkGlobalScanner` (`network-globals.ts`, зона `tg-bot/src`) не трогается. Устройство — в разделе «Зоны». Нужен по спец-варианту: «голые» слова `window/document/history/location` дают ложные срабатывания, так что ловить их надо по форме использования.
10. **Тесты проверки «в ядре нет страницы» — файловые:** каталоги `packages/core/testing/page` и `packages/core/testing/example/pages` не существуют; `Object.keys(await import('dmg-ui/testing'))` без `Page*`, `PAGE_CHANNEL`, `ClientMessage`, `ServerMessage`, `ExamplePages*`, `examplePage*`. Заменяет тест «страничный канал и привязка примера к нему» (`package-manifest.testing.test.ts:34`), который меняется на отрицательный (по образцу «диалога нет», `:82`).
11. **`ExampleStubAppDef` и прочие внутренние помощники остаются во внутренних файлах ядра**; в `fixtures` выходят только четыре имени пункта 5.
12. **`smoke` не запускается в `check`** (сеть/ssh), после коммита Ф1 прогнать вручную: `bun run smoke git+file://$PWD#<sha>` (в скрипте уже есть сверка списка входов с `exports`: расхождение даёт код 1).

## Шаги

### dmg-test-designer (red-тесты до переезда, отдельным коммитом/шагом)

1. **`checks/package-directions.test.ts`** — в «таблице репо» (`:116-190`) добавить: разрешено `packages/web-ui/src/f.ts → dmg-ui`, `dmg-ui/graph`, `dmg-ui/server`, `packages/web-ui/testing/f.ts → dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-ui/web-ui`; нарушения: `web-ui → dmg-ui/chat-ui`, `web-ui → dmg-ui/tg-bot`, `chat-ui → dmg-ui/web-ui`, `tg-bot → dmg-ui/web-ui`, `core → dmg-ui/web-ui`, `core/testing → dmg-ui/web-ui`, `core/testing → dmg-ui/web-ui/testing`, относительные пути из `web-ui` в `../../chat-ui/src/…` и обратно, `web-ui/src → dmg-ui/web-ui` (свой вход из своего каталога). Красные сейчас: пакета `web-ui` нет в `TABLE` (`package-directions.ts:10-14`) — «обнови таблицу».
2. **`checks/core-import-scanner.web-ui.test.ts`** (после `git mv` из `.page.test.ts`) — константы путей на `packages/web-ui/src/{client,server,wire,graph}` и корень `src/*.ts`. Сохранить все сценарии: клиент не знает сервер, граф, `dmg-core/app`, `dmg-ui/server`, `dmg-ui/graph`, `node:`, `bun:`; провод не знает клиент и сервер; сервер не знает клиент, граф, `dmg-core/app`; граф не знает сервер и провод; корень — публичные входы. Добавить в каждую зону `import … from 'dmg-ui/chat-ui'` и `dmg-ui/tg-bot` — нарушение, `dmg-ui/web-ui` из `src` — вне белого списка. Зона `packages/web-ui/testing/`: разрешены `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-core/testing`, `dmg-core/testing/example`, `dmg-core/arch`, `dmg-ui/web-ui`; нарушения — `dmg-ui/chat-ui[/testing]`, `dmg-ui/tg-bot`, `node:`, `dmg-core/app`, `../src/…` и `../../core/src/…`. Три теста «пример и привязки не знают друг друга»: (а) код примера ядра (`core/testing/example/todo/…`) импортирует `dmg-ui/web-ui/testing` — нарушение, (б) привязка `chat-ui/testing` импортирует `dmg-ui/web-ui/testing` или относительный путь в `web-ui/testing` — нарушение, (в) старые пути `testing/example/pages` исчезли (тест про `example/index.ts` и `./pages/…` удалить как неактуальный).
3. **`checks/core-import-scanner.layout.test.ts`** — страж раскладки: файлы `packages/web-ui/{src,testing}` проходят, `packages/web-ui/index.ts` и `packages/web-ui/scripts/x.ts` — нарушение; реальный репо читает ещё `packages/web-ui` (сейчас `CHANNEL_PACKAGES` — только chat-ui и tg-bot, `core-import-scanner.ts:30`).
4. **`checks/core-import-scanner.test.ts`** (`:272-280`) — в цикле «на реальном …» добавить `packages/web-ui` (красный до появления зон: файл вне любой зоны не проверяется, значит тест зелёный — поэтому критичны фикстуры пунктов 1–3).
5. **`checks/package-manifest.test.ts`** — список ключей `exports` (`:14-24`) расширить `./web-ui`, `./web-ui/testing`; «цели существуют»; `dmg-ui/web-ui` и `dmg-ui/web-ui/testing` резолвятся. Новый тест: `scripts/consumer-smoke.sh` содержит импорт каждого входа из `exports` (имя входа ↔ `import * as … from 'dmg-ui/…'`), чтобы «smoke видит все входы» была проверкой в `bun test`.
6. **`checks/package-manifest.web-ui.test.ts`** (новый; образец `package-manifest.chat-ui.test.ts`): состав `dmg-ui/web-ui` — точный список имён из бывшего `page/index.ts` (список ниже), внутренние `WirePorts`, `PageConnection`, `PageRegions`, `PageForms`, `PageTraces`, `PageInbox` не экспортируются (перенос проверки из `package-manifest.testing.test.ts:57-82`); `PAGE_CHANNEL === 'dmg-ui-pages'`; состав `dmg-ui/web-ui/testing` — ровно `ExamplePagesAppDef, ExamplePagesArch, examplePageRoutes, examplePageViews`.
7. **`checks/package-manifest.testing.test.ts`** — тест «страничный канал…» (`:34`) → отрицательный (п. 10 решений); из списка «не экспортируются» (`:57`) убрать `WirePorts, PageConnection, PageRegions, PageForms` (переехали в п. 6), оставить остальное. Добавить `requestTrace`, `exampleUser` в список не-экспортируемых из `dmg-ui/testing`.
8. **`checks/package-manifest.chat-ui.test.ts:68`** — состав `dmg-ui/testing/fixtures`: 10 имён (`ArchReport, ExampleStubAppDef, RuntimeKit, StubViewProvider, T0, UiScene, exampleUser, oplogRecords, requestTrace, testRenderContext`); комментарий в шапке (`:7`, «шесть помощников») обновить.
9. **`checks/browser-globals.test.ts`** (новый) — см. «Зоны». Красный на фикстуре, плюс «на реальном репо — ноль нарушений».
10. **`acceptance/channels-story.test.ts`** — импорты: `PageClient, PageHost, PageWire` из `dmg-ui/web-ui`; `ExamplePagesAppDef, examplePageRoutes, examplePageViews` из `dmg-ui/web-ui/testing`; остальное — из `dmg-ui/testing`. Путь `exampleOnly('packages/core/testing/example/pages')` (`:250`) → `packages/web-ui/testing/example`. Сценарии не меняются. Проверка зон `acceptance/` (`entriesOnly`) подхватывает новые входы из `exports` сама.
11. Тест на отсутствие DOM в общем конфиге: `tsconfig.json` — `lib` без `DOM`, `types` без `dom` (дёшево, закрывает риск «типы браузера протекают через общий tsconfig»).

### Автор переезда (general-purpose; выжимка правил — в промпте)

1. `git mv` по таблице ниже; имена файлов прежние. Править только импорты, выходящие за переносимое дерево (см. таблицу импортов).
2. `package.json`: `"./web-ui": "./packages/web-ui/src/index.ts"`, `"./web-ui/testing": "./packages/web-ui/testing/index.ts"` (в конец `exports`, `package.json:16-25`).
3. `checks/package-directions.ts:10-14` — `'web-ui': ['core']`.
4. `checks/core-import-scanner.ts` — зоны страницы и привязки перенести на новые пути с теми же белыми списками; убрать `PAGES_BINDING`/`excludeDirs`/`forbiddenPaths` у зоны примера (`:104,112`); `CHANNEL_PACKAGES` + `packages/web-ui` (`:30`); обновить JSDoc (`:36-59`).
5. `checks/browser-globals.ts` — по тестам п. 9.
6. `packages/core/testing/index.ts` — убрать страничный и `./example/pages` блоки; добавить константы примера; `fixtures.ts` — 4 имени.
7. Новые `packages/web-ui/src/index.ts` (бывший `page/index.ts`) и `testing/index.ts` (реэкспорт бывшего `example/pages/index.ts`).
8. `scripts/consumer-smoke.sh` — два входа в импорты и в `entries`; «девять» → «одиннадцать» в комментариях (`:2,:4`).
9. Документы — раздел ниже. `bun run format`, `bun run check`; затем `smoke` вручную (решение 12).

### Разведка сборки под браузер (отдельная задача, после переезда)

Предварительный прогон в Ф1 (до переезда, на старых путях, вне репо, вывод в scratchpad): `Bun.build({target:'browser', metafile})` с входом из `PageClient`, `PageRenderer`, `PageViews`, `examplePageViews`, `examplePageRoutes`, `ExamplePagesAppDef`, `exampleCodes`, `ExampleUiSetDef` — через `packages/core/testing/page/index.ts` и `example/pages/index.ts`, а также через целиком barrel `packages/core/testing/index.ts`:
- сборка успешна: 132–133 входа, ~200 КБ без минификации;
- в выходе нет `node:`, `bun:`, `require(`, `Bun.`, `process.`; в метафайле нет `dmg-core/src/app/**`;
- тянется учебный домен целиком (`dmg-core/src/testing/example/**`: UC, события, модули, правила — Def-манифесты; их тянут `reads: [ListTasksUcDef]` в экранах и `example-ui.set`), отсечь это можно только за счёт `sideEffects:false` (стоит и в `dmg-ui/package.json:10`, и в `dmg-core/package.json:8`) — Ф10 должна закрепить это тестом;
- глобал среды в клиентском коде один: `crypto.randomUUID()` (`page-client.ts:126`, `page-client.types.ts:40`) — Web Crypto, а в браузере доступен только в secure context (HTTPS/localhost): в README примера Ф10 отметить.

Задача разведки после переезда: повторить прогон на `packages/web-ui/src/index.ts` + `testing/index.ts` (barrel тянет `ExamplePagesArch` → `dmg-core/testing`, `dmg-core/arch`: проверить, что отсекается), записать вывод в бриф Ф10: отдельный вход клиента или тот же barrel; ставить ли `sideEffects` в `web-ui`. Итог — в бриф Ф10, не в Ф1.

## Было → станет

Условное: `P = packages/core/testing/page`, `W = packages/web-ui`. Число тестов — фактическое.

### Код (git mv, без изменений кроме отмеченного)

| Было | Станет | Тестов |
|---|---|---|
| `P/index.ts` | `W/src/index.ts` (состав — без изменений) | — |
| `P/page-channel.const.ts` | `W/src/page-channel.const.ts` | — |
| `P/page-assembly.test.ts` | `W/src/page-assembly.test.ts` | 2 |
| `P/page-refusals.test.ts` | `W/src/page-refusals.test.ts` | 2 |
| `P/client/page-client{,.const,.types}.ts`, `page-forms.ts`, `page-inbox.ts`, `page-regions.ts`, `page-renderer.ts`, `page-traces.ts`, `page-views{,.types}.ts`, `wire-ports.ts` | `W/src/client/…` | — |
| `P/client/page-client.test.ts` | `W/src/client/page-client.test.ts` | 37 |
| `P/client/page-forms.test.ts` | `W/src/client/page-forms.test.ts` | 4 |
| `P/client/page-views.test.ts` | `W/src/client/page-views.test.ts` | 10 |
| `P/client/wire-ports.test.ts` | `W/src/client/wire-ports.test.ts` | 7 |
| `P/server/page-connection.ts`, `page-delivery.ts`, `page-host.ts`, `page-server.const.ts`, `page-server.types.ts` | `W/src/server/…` | — |
| `P/server/page-host.test.ts` | `W/src/server/page-host.test.ts` | 36 |
| `P/wire/page-messages{,.types}.ts`, `page-wire{,.const,.types}.ts` | `W/src/wire/…` | — |
| `P/wire/page-wire.test.ts` | `W/src/wire/page-wire.test.ts` | 25 |
| `P/graph/entry-route.rule.ts`, `route-entry.rule.ts`, `page-graph-provider{,.types}.ts`, `page-kinds.ts`, `page-route-def{,.types}.ts` | `W/src/graph/…` | — |
| `P/graph/page-graph-provider.test.ts` | `W/src/graph/page-graph-provider.test.ts` | 11 |
| `P/graph/page-route-def.test.ts` | `W/src/graph/page-route-def.test.ts` | 3 |
| `P/graph/page-rules.test.ts` | `W/src/graph/page-rules.test.ts` | 6 |
| `packages/core/testing/page-story.test.ts` | `W/testing/page-story.test.ts` | 1 |
| `packages/core/testing/example/pages/{example-pages.app,.arch,.routes,.views}.ts`, `assigned-tasks.view.ts`, `task-card.view.ts`, `task-list.view.ts`, `task-notes.view.ts`, `task-lines.ts` | `W/testing/example/…` | — |
| `…/example/pages/example-pages-graph.test.ts` | `W/testing/example/example-pages-graph.test.ts` (`./index` → `./example-pages.arch`) | 3 |
| `…/example/pages/index.ts` | содержимое → `W/testing/index.ts`; сам файл удаляется | — |
| `packages/core/testing/preview/example-preview.test.ts` | `W/testing/example/example-preview.test.ts` | 7 |
| `…/preview/__snapshots__/example-preview.test.ts.snap` | `W/testing/example/__snapshots__/example-preview.test.ts.snap` | 7 снимков |
| `checks/core-import-scanner.page.test.ts` | `checks/core-import-scanner.web-ui.test.ts` | 43 |

Итого: 14 прикладных тестовых файлов — **154 теста**, 7 снимков; плюс 43 теста сканера. Тестов в базе (2570) не убывает: удаляются только два «устаревших» сценария по п. 2.в и один — заменой (п. 7 шагов), прирост — красные тесты пунктов 1–11.

`W/src/index.ts` — состав `dmg-ui/web-ui` (без изменений от бывшего `page/index.ts`): `PageClient`, `PageRenderer`, `PagePresenter`, `PageNotePresenter`, `PageViews`, `PageGraphProvider`, `PageRouteDef`, `PAGE_CHANNEL`, `PageHost`, `ClientMessage`, `ServerMessage`, `PageWire` и типы (`PageClientSpec`, `PageConfirm`, `PageFormValues`, `PageInboxEntry`, `PageRegionName`, `PageRegionView`, `PageRoute`, `PageSlotJson`, `PageSnapshot`, `AnyPage*`, `PageScreenRender`, `PageNoteRender`, `PageGraphSpec`, `AnyPageRouteDef`, `NormalizedPageRoute`, `PageRouteSpec`, `PageHostSpec`, `PageLogger`, `PagePlace`, сообщения провода, `PageRefusal`, `ClientEnd`, `PageServerPort`, `ServerLink`).
`W/testing/index.ts`: `ExamplePagesAppDef`, `ExamplePagesArch`, `examplePageRoutes`, `examplePageViews`.

### Правки импортов в переносимых файлах

| Файл | Было | Станет |
|---|---|---|
| все `W/testing/example/*.ts` (бывшие привязки) | `../example-ui.set`, `../todo/*`, `../../page/client/page-views`, `../../page/graph/*`, `../../page/page-channel.const` | `dmg-ui/testing` (набор, экраны, сторис, уведомления, `TaskRow`) и `dmg-ui/web-ui` (`PagePresenter`, `PageNotePresenter`, `PageViews`, `PageRouteDef`, `PageGraphProvider`, `PAGE_CHANNEL`) |
| тесты `W/src/**` | `../../example`, `../../example/pages`, `../../memory-ui-observer`, `../example`, `../example/pages` | `dmg-ui/testing`, `../../testing` (привязка), по `../..`-глубине файла |
| тесты `W/src/**` | `../../ui-arch`, `../ui-app-fixture`, `../ui-server-fixture`, `../../ui-runtime-fixture` | `dmg-ui/testing/fixtures` (после решения 5) |
| `W/testing/page-story.test.ts` | `./page/...`, `./example`, `./example/pages`, `./memory-ui-observer`, `./ui-server-fixture` | `dmg-ui/web-ui`, `dmg-ui/testing`, `./index`, `dmg-ui/testing/fixtures` |
| `W/testing/example/example-preview.test.ts` | `../example/pages`, `../index`, `../page/client/page-renderer` | `./example-pages.views`, `dmg-ui/testing`, `dmg-ui/web-ui` |
| `W/testing/example/example-pages-graph.test.ts` | `../../ui-arch` | `dmg-ui/testing/fixtures` |

## Зоны

### Направления пакетов
- Таблица: `core: []`, `chat-ui: [core]`, `tg-bot: [core, chat-ui]`, **`web-ui: [core]`**. Класс `PackageDirections` (`package-directions.ts:10-14`) читает входы из `exports` корневого `package.json` (`PackageManifest.entries/entryDirs`, `package-manifest.ts`) и режет: относительный выход из каталога пакета, вход из собственного каталога-цели (`:63-70`: `dmg-ui/web-ui` — не из `packages/web-ui/src/`, `dmg-ui/web-ui/testing` — не из `packages/web-ui/testing/`), вход без направления. «web-ui и chat-ui/tg-bot друг друга не знают» следует из таблицы; тест — по п. 1 шагов.

### Зоны импортов внутри пакета (`CoreImportScanner`, `core-import-scanner.ts:55-245`)
Зона = префикс пути + `forbidden` + `allowed` (белый список спецификаторов) + `allowedPaths`/`forbiddenPaths` (относительные импорты); `.test.ts` вне зоны. Порт зон страницы на новые пути с теми же списками:
- `W/src/client/`: `valibot`, `dmg-core`, `dmg-ui`; пути — `client/`, `wire/`, `page-channel.const`. Нет `dmg-ui/server`, `dmg-core/app`, `dmg-core/graph`, `dmg-ui/graph`, `server/`, `graph/`.
- `W/src/wire/`: те же пакеты; пути — только `wire/`.
- `W/src/server/`: плюс `dmg-ui/server`; пути — `server/`, `wire/`, `page-channel.const`. Нет `client/`, `graph/`, `dmg-core/app`.
- `W/src/graph/`: плюс `dmg-core/graph`, `dmg-ui/graph`; пути — `graph/`, `client/`, `page-channel.const`.
- корень `W/src/*.ts`: публичные входы ядра; `allowedPaths: [W/src]`.
- `W/testing/`: как `chat-ui/testing` (`:171-199`): из общего `forbidden` убрать `dmg-core/testing`, `dmg-core/testing/*`, `dmg-ui/testing`; белый список — `valibot`, `dmg-core`, `dmg-core/graph`, `dmg-core/arch`, `dmg-core/testing`, `dmg-core/testing/example`, `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-ui/web-ui`; `allowedPaths: [W/testing]`.
- Страж раскладки `scanLayout` (`:290-310`): `packages/web-ui` добавить в `CHANNEL_PACKAGES`.
- Зона примера ядра (`:104-112`): снять `excludeDirs`/`forbiddenPaths` на `example/pages` (каталога нет).

### Новая зона глобалов: `checks/browser-globals.ts`, `BrowserGlobalScanner`
Образец — `NetworkGlobalScanner` (`network-globals.ts`): класс с `scan(files: SourceFile[]): Violation[]`, регулярное выражение с look-behind `(?<![\p{L}\p{N}_$.])`, зона по префиксу пути, `.test.ts` исключены, члены объекта и части имён — не нарушение; тест строит `SourceFile.of(path, text)` и дублирует на реальном репо (`network-globals.test.ts:83-86`). Две проверки:

1. **Глобалы браузера** — запрещены везде в `packages/**` и `examples/**` (не `.test.ts`), **кроме** `packages/web-ui/src/client/` и `examples/web/`. Список по форме использования (чтобы не было ложных срабатываний: в `chat-ui` реальные `'window'` в `messenger.types.ts:16,49`, `capabilities-schema.ts:33`, свойство `history` в `screen-composer.ts:60-62`, `view.types.ts:65,82`, строка `'document'` в `message.types.ts:2`, `message.const.ts:14`, `tg-bot/src/updates/telegram-updates.const.ts:12,18`; переменная `document` в `chat-graph-provider.test.ts:264` — тест, исключён, но шаблон не должен ловить и такой код):
   - безусловно (имена API): `WebSocket`, `XMLHttpRequest`, `EventSource`, `localStorage`, `sessionStorage`, `navigator`, `indexedDB`, `BroadcastChannel`, `HTMLElement`, `requestAnimationFrame`, `addEventListener`;
   - по обращению к члену: `window.<любой>`, `document.(createElement|createTextNode|getElementById|querySelector(All)?|body|documentElement|cookie|title|addEventListener)`, `history.(pushState|replaceState|back|forward|go|state|scrollRestoration)`, `location.(href|pathname|search|hash|origin|host|hostname|assign|replace|reload)`, и `globalThis.(window|document|location|history)`.
   - `fetch` не включать (уже ловит `NetworkGlobalScanner` в `tg-bot`; в клиенте `web-ui` он нужен позже и допустим).
2. **Глобалы среды** `Bun`, `process` — запрещены во всём `packages/web-ui/src/` (не `.test.ts`): сервер говорит с соединением через порт (spec), клиент выполняется в браузере, где их нет. Покрытие `crypto` не вводим — это Web Crypto, есть и в Bun, и в браузере (`page-client.ts:126`).

Фикстуры «красный на подложенном» (в `checks/browser-globals.test.ts`):
- нарушение: `new WebSocket(url)` в `packages/web-ui/src/server/x.ts`, в `packages/web-ui/src/wire/x.ts`, в `packages/web-ui/testing/x.ts`, в `packages/core/src/x.ts`, `packages/chat-ui/src/x.ts`, `packages/tg-bot/src/x.ts`, `examples/tg-bot/src/x.ts`; `window.addEventListener('x', f)`; `document.createElement('div')`; `history.pushState(s, '', u)`; `location.href`; `globalThis.document`; `const { location } = window;`; `Bun.serve(…)` и `process.env.X` в `packages/web-ui/src/server/x.ts`, `wire/`, `graph/`, `client/`, корне;
- чисто: те же слова в `packages/web-ui/src/client/x.ts` и в `examples/web/src/main.ts`; `.test.ts` в любой зоне; `this.history.push(x)`, `view.history`, `kind: 'window'`, `'document'` (строка в литерале), `const BunDle = 1`, `type WebSocketLike = unknown`, `this.process(update)` (как `network-globals.test.ts:60-72`);
- реальный репо: ноль нарушений на `packages` и `examples`; тест, что в реальном `packages/web-ui/src/client/` скан не пуст (после Ф3 там появится код с `WebSocket`).

Лимит: `.test.ts`-файлы Ф3+ с `Bun.serve`/`WebSocket` исключены, привязки примера (Ф10) лежат в `examples/web/`.

## Сохраняемое поведение

- Поведение страничного канала, имена файлов, имена экспортов, `PAGE_CHANNEL`, версия `0.1.0`, `PG-01/PG-02` (`route-entry.rule.ts:11`, `entry-route.rule.ts:11`), тексты нарушений — без изменений.
- Закрепляют состав и упадут при переезде (все — в этом репо, вне границ нет):
  - `checks/package-manifest.test.ts:14-24` — точный список ключей `exports`;
  - `checks/package-manifest.testing.test.ts:34-55, :57-82` — страничные имена в `dmg-ui/testing` и список «не экспортируются»;
  - `checks/package-manifest.chat-ui.test.ts:68-78` — «ровно шесть» в `fixtures`;
  - `checks/package-directions.test.ts:116-196` — таблица репо; реальный репо без нарушений;
  - `checks/core-import-scanner.page.test.ts` (весь, пути `packages/core/testing/page` в `:11-17`, `:151-202`);
  - `checks/core-import-scanner.layout.test.ts:14-57`, `core-import-scanner.test.ts:272-280`;
  - `acceptance/channels-story.test.ts:33-41, :250`;
  - `checks/docs-links.test.ts` (ссылки в `docs/guides/channel-package.md`, README, llms.txt, `rules.md`, `decisions.md`);
  - `scripts/consumer-smoke.sh` (сверка входов с `exports`, `:77-83`);
  - `checks/rule-catalog.test.ts:165-171` — правила PG в коде и в `rules.md`: путь-независимы, не упадут (проверить);
  - `track-references.test.ts` (ловушка из п. 7 расхождений).
- Не упадёт, проверено: `channel-word-scanner*.test.ts` (читают `core/src` и `chat-ui`), `network-globals.test.ts` (`tg-bot`), `example-zone-scanner.test.ts` (`examples`), `bot-token-scanner.test.ts`.
- Лишние тесты (TST-08): новых кандидатов нет. Перенос без дублей; тесты превью по `chat-ui` и `web-ui` не дублируют друг друга (разные рендереры). «Кандидат в чистку тестов»: `core-import-scanner.page.test.ts:175-202` — тест (б) «код примера не импортирует привязку страниц» и `example/index.ts` смыкаются с зоной примера после переезда (оставлен в брифе как один переписанный сценарий).

## Внешние зависимости

- Ядро: публичные входы `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-ui/testing`, `dmg-ui/testing/fixtures`; платформа `dmg-core` (`dmg-core/graph`, `dmg-core/arch`, `dmg-core/testing`, `dmg-core/testing/example`) — только в `testing/` и тестах; `valibot`. Устанавливаемых зависимостей не прибавляется, `dependencies` пусто (`package-manifest.test.ts:98`).
- `chat-ui`, `tg-bot`, `examples/tg-bot` — не меняются; нейтральность проверяет `acceptance/channels-story.test.ts` (зелёный на каждой фазе).
- Версия `dmg-core ^0.6.2` не меняется.

## Открытые вопросы

Нурболату вопросов нет: развилки (имя канала, место `PageWire`, расширение `fixtures` и входа `testing`, слова сканера) — тактические или несущие знание, решены в «Решениях брифа» с путём отката. Для orchestrator: если решение 5 (рост `fixtures`) не нравится — вариант «локальные копии» из того же пункта, цена переиграть — низкая.

## Правила

- Каталог правил пакета (`docs/reference/rules.md`): `PG-01`, `PG-02` переезжают, ARC-13 (префикс `PG` остаётся у страничного канала — теперь у `web-ui`); `UI`, `CH`, `TG` не затрагиваются.
- Платформа: ARC-09 (grit-плагин `arc-09-no-env.grit` работает на `packages/*/src/**`, `biome.json` overrides — подхватит `web-ui` сам), CODE-02 (плагин на `packages/**`), CODE-01 (naming), CODE-04 (комментарии), TST-04, TST-06 (`check` зелёный), TST-07 (зоны), **TST-08** (тесты переезжают, не копируются), **TST-09** (сквозной сценарий на канал — `page-story.test.ts` → `W/testing/`; приёмочный «одна сторис — два канала» — `acceptance/`).
- Решения/долг пакета: `D-UI-5` (контракт не заморожен), `D-UI-32/33/34` (уточняются), новый `D-UI-69`; долг: DEBT-UI-1, 6, 7, 8, 9, 10, 13 — «Место» перенести на новые пути (погашаются позже).

## Документы

Минимальные правки ссылок и путей (всё — в этом репо; проверяют `docs-links` и `track-references`):

| Документ | Что |
|---|---|
| `docs/decisions.md` | новый `D-UI-69` («Пакет web-ui: переезд учебного страничного канала из ядра; два входа; `PageWire` пока в `src/wire`; рост `fixtures` до 10 и константы примера в `dmg-ui/testing`»); хвост «Уточнено D-UI-69» у D-UI-32, D-UI-33 (путь `testing/page/wire/page-messages.types.ts`), D-UI-34; D-UI-32 («канал страницы… в `dmg-ui/testing`») — тоже |
| `docs/guides/channel-package.md` | ссылки `:164` (`page-messages.types.ts`), `:216` (`page-delivery.ts`) → `../../packages/web-ui/src/wire|server/…` (ломают `docs-links`); текст `:167` (`testing/page/wire/page-messages.ts`), `:144` и `:94` (`ExamplePagesArch` из `dmg-ui/web-ui/testing`), `:131`, `:231` |
| `docs/guides/story-screen-notification.md:123` | `ExamplePagesArch` из `dmg-ui/testing` → `dmg-ui/web-ui/testing`; `:125` («`ExamplePreview` из `dmg-ui/testing`» — без правки) |
| `docs/reference/rules.md` | `:5,:53` — «вход `dmg-ui/testing`» → `dmg-ui/web-ui`; «Проверки репо» (`:116-130`): `PackageDirections` (добавить `web-ui → core`), `CoreImportScanner` (зоны `web-ui`), новая строка `BrowserGlobalScanner` |
| `README.md` | таблица входов (`:44-52`): строка `dmg-ui/testing` без «страничный канал», строка `dmg-ui/testing/fixtures` («десять помощников»), две новые строки `dmg-ui/web-ui`, `dmg-ui/web-ui/testing`; `:61` — ссылка `packages/core/testing/page/` → `packages/web-ui/src/server/page-host.ts` (ломает `docs-links`); `:5, :82` — раскладка |
| `llms.txt` | `:5` («Девять входов» → одиннадцать, перечень), `:18` (PG-01/02 — страничный канал `web-ui`), `:24` |
| `debt.md` | «Место» у DEBT-UI-1, 6, 7, 8, 9, 10, 13 на `packages/web-ui/…`; «Последний выданный ID» не меняется |
| `docs/guides/messenger-package.md`, `telegram.md` | не затронуто, потому что страничных путей нет (`messenger-package.md:102` — только `chat-ui`) |
| гайд «Web-канал» | не создаётся в Ф1 (Ф11) |

## Критерии приёмки

- `bun run check` зелёный; тестов не меньше 2570 + прирост (красные тесты шагов), снимков 20 (7 из них в `web-ui/testing/example/__snapshots__/`, без «obsolete»).
- Все 14 файлов тестов из таблицы переехали (`git mv`, дифф читается как перенос; `git log --follow` восстанавливает историю); число тестов по файлам равно таблице: 2+2+37+4+10+7+36+25+11+3+6+1+3+7 = 154.
- В `packages/core` нет страничного канала: `packages/core/testing/page` и `packages/core/testing/example/pages` отсутствуют; `grep -rE "PageClient|PageHost|PageWire|PAGE_CHANNEL|ExamplePages|examplePage" packages/core` — пусто; `Object.keys(await import('dmg-ui/testing'))` без страничных имён (тест).
- `package.json` `exports`: ровно 11 ключей, `./web-ui`, `./web-ui/testing` существуют на диске и резолвятся; `scripts/consumer-smoke.sh` перечисляет все 11 (тест) и проходит вручную: `bun run smoke git+file://$PWD#<sha>` (ssh/сеть для `dmg-core`) — «входов 11».
- Тест направлений: `web-ui → core` зелёный; `web-ui → chat-ui/tg-bot`, `chat-ui/tg-bot → web-ui`, `core → web-ui` красные на фикстурах; на реальном репо — ноль.
- Зоны `web-ui` (клиент/сервер/провод/граф/корень/testing) и страж раскладки: каждая запретная фикстура даёт ровно одно нарушение; реальный `packages/web-ui` — ноль.
- `BrowserGlobalScanner`: красный на всех фикстурах «нарушение»; зелёный на фикстурах «чисто» и на реальном репо.
- Приёмочный `acceptance/channels-story.test.ts` зелёный на `chat-ui` и `web-ui` (импорты `dmg-ui/web-ui`, `dmg-ui/web-ui/testing`), «в привязках каналов нет кода примера» — по новому пути.
- Поведение страницы не изменено: в переехавших файлах правки только в импортах (дифф сверяется `git diff -M --stat`; логика, константы, тексты — совпадают).
- `docs-links` и `track-references` зелёные; `D-UI-69` описан; `debt.md` — «Место» на новых путях; «Последний выданный ID» = DEBT-UI-29.
- Разведка сборки под браузер: итог записан для брифа Ф10 (сборка `Bun.build` browser: успех / отсутствие `node:`, `bun:`, `dmg-core/app`; список запретных путей в метафайле — пусто; замечание про `crypto.randomUUID` и учебный домен в бандле).

## Отчёты

### Red-тесты — `dmg-test-designer` (Sonnet, 2026-11-18)

Проверено orchestrator: `bun test checks acceptance` — 540 pass, 78 fail, 2 errors.

Статус: готово. Red-тесты написаны, прод-код не тронут. Репо `~/dev/tools/dmg/dmg-ui`, не закоммичено; единственный `git mv`: `checks/core-import-scanner.page.test.ts` → `checks/core-import-scanner.web-ui.test.ts`.

### Сделано
| Файл | Что | Тестов сейчас | Статус |
|---|---|---|---|
| `checks/core-import-scanner.web-ui.test.ts` (после `git mv`) | зоны `web-ui/src/{client,wire,server,graph,*.ts}`, зона `web-ui/testing/`, «пример и привязки не знают друг друга» | 64 (было 43) | 54 red: зон `web-ui` нет; 11 green — позитивные «разрешено» (проходят и без зоны) |
| `checks/package-directions.test.ts` | +6 разрешённых и +10 нарушений в «таблице репо» | 51 | 6 red (позитивы: `web-ui` нет в таблице); нарушения пока зелёные «не по существу» (пакет вне таблицы, брифом предусмотрено), позитивы их страхуют |
| `checks/core-import-scanner.layout.test.ts` | `web-ui/{src,testing}` проходят; `web-ui/index.ts` и `web-ui/scripts/x.ts` — нарушения; реальный репо читает `packages/web-ui` | 7 (+2) | 3 red: нет страж-пакета и каталога |
| `checks/core-import-scanner.test.ts` | в цикле «на реальном …» добавлен `packages/web-ui` + проверка непустоты | 63 (+1) | 1 red (нет каталога) |
| `checks/package-manifest.test.ts` | ключи `exports` (+`./web-ui`, `./web-ui/testing`), цели, резолв двух входов, тест smoke-скрипта | 19 (+4) | 4 red (ключи, цели, 2 резолва). Тест smoke зелёный, пока `exports` и скрипт совпадают (9=9); покраснеет при добавлении входов в `package.json` и позеленеет после правки скрипта |
| `checks/package-manifest.web-ui.test.ts` (новый) | точный состав `dmg-ui/web-ui` (12 имён), `PAGE_CHANNEL`, внутренние не экспортируются, состав `dmg-ui/web-ui/testing` (4 имени) | 4 | 4 red: нет входа |
| `checks/package-manifest.testing.test.ts` | константы `ASSIGNED_ID, CARD_ID, LIST_ID, TASK_A, TASK_B`; «нет страницы» (по именам); каталоги `core/testing/page` и `example/pages` не существуют; в «не экспортируются» +`requestTrace`, `exampleUser` | 7 (+2) | 3 red |
| `checks/package-manifest.chat-ui.test.ts` | `fixtures` — 10 имён, шапка «десять» | 7 | 1 red |
| `checks/browser-globals.test.ts` (новый) | все фикстуры «нарушение» и «чисто» из брифа, `Bun`/`process`, реальный репо | ~74 по подсчёту (файл не стартует) | red: нет модуля `./browser-globals` |
| `checks/tsconfig.test.ts` (новый, п. 11; в брифе имени файла нет) | `lib` без DOM, `types` без dom | 2 | green (страж на будущее, сейчас DOM нет) |
| `acceptance/channels-story.test.ts` | импорты `dmg-ui/web-ui`, `dmg-ui/web-ui/testing`; `exampleOnly('packages/web-ui/testing/example')` | без изменений | red: нет модулей |

Итог `bun test checks acceptance`: 540 pass, 78 fail, 2 errors (нет модуля `./browser-globals` и входов `dmg-ui/web-ui`). Red по существу, не по опечаткам.

`bunx biome check checks acceptance` чистый. `bunx tsc --noEmit` — только ожидаемое: TS2307 на `dmg-ui/web-ui`, `dmg-ui/web-ui/testing` (acceptance, `package-manifest.test.ts`, `package-manifest.web-ui.test.ts`) и `./browser-globals`; плюс TS7006 (`token`, `story`, `index`) в `acceptance/channels-story.test.ts` как следствие нерезолвимых типов.

### Удалённые и заменённые сценарии (`core-import-scanner.web-ui.test.ts`)
- Удалён «вход примера (`example/index.ts`) привязку страниц не импортирует» (п. 2.в).
- «код примера не импортирует привязку страниц» переписан на `dmg-ui/web-ui/testing` из `core/testing/example/todo/…`.
- «привязка диалога не импортирует привязку страниц»: относительный путь переписан на `web-ui/testing`; добавлен второй сценарий — по имени входа `dmg-ui/web-ui/testing`.
- Блок «привязка примера к страничному каналу (`example/pages/`)» (1 позитив + 5 нарушений) заменён зоной `web-ui/testing/` по брифу. Заменой не покрыты: `dmg-ui/chat-ui` без `/testing` в привязке (как и раньше нарушение) и путь `'../../../src/address/ui-ids'`, вместо него — `'../../../core/src/address/ui-ids'`.
- Остальные 43−7 сценариев сохранены, пути изменены на `web-ui`. В клиенте, провод, сервер, граф и корень добавлены нарушения `dmg-ui/chat-ui`, `dmg-ui/tg-bot`, `dmg-ui/web-ui` (+17).
- `package-manifest.testing.test.ts`: тест «страничный канал и привязка примера к нему» заменён отрицательным; убраны `WirePorts, PageConnection, PageRegions, PageForms` из «не экспортируются» (их проверка теперь в `package-manifest.web-ui.test.ts`).
- `package-manifest.chat-ui.test.ts`: тест «ровно шесть» заменён на «ровно десять» (то же имя `it`, список расширен).

### API `BrowserGlobalScanner` (`checks/browser-globals.ts`, нужен автору)
- `export class BrowserGlobalScanner { scan(files: SourceFile[]): Violation[] }`, конструктор без аргументов (`new BrowserGlobalScanner().scan(files)`), `Violation = { file, line, text }`.
- `text` — совпавшая подстрока: для API-имён — само имя (`'WebSocket'`, `'navigator'`, `'addEventListener'`); для форм использования — `obj.member` (`'window.addEventListener'`, `'document.createElement'`, `'history.pushState'`, `'location.href'`, `'globalThis.document'`); для `Bun` и `process` — `'Bun'` / `'process'`.
- Одно нарушение на вхождение. `window.addEventListener` даёт одно нарушение `window.addEventListener`: голый `addEventListener` не срабатывает после точки (look-behind). `new WebSocket(location.href)` — два: `WebSocket`, `location.href`.
- Деструктуризация `const { location } = window;` — одно нарушение, `text` тестом не фиксируется. Нужен шаблон «`{ … } = window|globalThis`».
- Зона глобалов браузера: файлы `packages/**` и `examples/**`, кроме `*.test.ts`, `packages/web-ui/src/client/` (с вложенными каталогами) и `examples/web/`. `checks/` и `acceptance/` не сканируются.
- Зона `Bun`/`process`: `packages/web-ui/src/**` (включая `client/`), не `*.test.ts`; `packages/web-ui/testing/`, `examples/web/` и другие пакеты — не ловятся.
- Чистые фикстуры: `this.history.push(x)`, `view.history`, `'window'`, `'document'` (строки), `const BunDle`, `type WebSocketLike`, `this.process(update)`, `const document = parse(text)`, `this.location`, `reprocess(update)`, `addEventListenerCount`.
- Реальный репо: `packages` и `examples` без нарушений; скан `packages/web-ui/src/client/` непуст (поэтому тест зелёным станет только после переезда).

### Нюансы для автора переезда
- `package-manifest.test.ts` проверяет smoke-скрипт регулярным выражением `^import \* as \w+ from '(dmg-ui[^']*)';$` (построчно) плюс подстроку `'<вход>':` в `entries`. Формат строк в `consumer-smoke.sh` сохранять.
- Тест direction-ов читает реальный `package.json` (`PackageManifest.read`), поэтому `./web-ui`, `./web-ui/testing` в `exports` и `'web-ui': ['core']` в таблице нужны одновременно.
- Зона `web-ui/testing/`: из файла `testing/example/*.ts` относительный `../../src/…` — нарушение, `../../../core/src/…` — нарушение; из `testing/index.ts` — `../src/…` и `../../core/src/…`. `allowedPaths: [web-ui/testing]`.
- Позитивный тест зоны `testing/` берёт `dmg-ui/testing/fixtures`, `dmg-core/testing(/example)`, `dmg-core/arch`, `dmg-ui/web-ui`, `dmg-ui/server`, `dmg-ui/graph`, `./task-lines`.
- `fixtures` — ровно 10 имён (см. п. 8 брифа). Константы примера должны попасть в `dmg-ui/testing` (`arrayContaining`).
- Состав `dmg-ui/web-ui` — 12 рантайм-имён: `ClientMessage, PAGE_CHANNEL, PageClient, PageGraphProvider, PageHost, PageNotePresenter, PagePresenter, PageRenderer, PageRouteDef, PageViews, PageWire, ServerMessage`.
- Слов запрещённого списка (бриф, Ф1, conductor/, u7-school) в новых файлах нет.

### Кандидаты в чистку тестов
Новых нет. Дубль «каталогов страницы в ядре нет» намеренно оставлен один — в `package-manifest.testing.test.ts` (из `core-import-scanner.web-ui.test.ts` я его убрал).

### Переезд — автор (`general-purpose`, Sonnet, 2026-11-18)

Гейт orchestrator: `bun run check` — 2696 pass, 20 снимков, biome — 531 файл; коммит `dmg-ui 4e9a06f`; `smoke` из коммита — 11 входов, ok.

Статус: готово, эскалаций нет. `bun run format` и `bun run check` в `~/dev/tools/dmg/dmg-ui` зелёные: 2696 тестов, 0 падений, 20 снимков (без obsolete), biome — 531 файл, tsc чистый. `smoke` не запускал. Ничего не коммитил.

**Критерии приёмки**
- `bun test packages/web-ui` даёт 154 теста в 14 файлах и 7 снимков, как в таблице брифа.
- `grep -rE "PageClient|PageHost|PageWire|PAGE_CHANNEL|ExamplePages|examplePage" packages/core` пуст.
- Каталоги `packages/core/testing/page` и `packages/core/testing/example/pages` удалены. После `git mv` в них оставались пустые подкаталоги, я убрал их точечным `rmdir`.

**Что сделано по пунктам**
1. Перенос — только `git mv`, имена прежние (`git diff HEAD -M --stat` читается как перенос, 76 файлов).
   - Код `page/**` переехал в `packages/web-ui/src/**`, привязки примера — в `packages/web-ui/testing/example/`.
   - Тест превью и его снимок — в `testing/example/` и `testing/example/__snapshots__/`, `page-story.test.ts` — в `testing/`.
   - `example/pages/index.ts` стал `web-ui/testing/index.ts` (реэкспорты на `./example/...`).
   - Импорты правил по таблице брифа: `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-ui/web-ui`, а из тестов в `src/` — относительно `../testing` или `../../testing`.
2. `package.json`: в `exports` добавлены `./web-ui` и `./web-ui/testing`.
3. `checks/package-directions.ts`: `'web-ui': ['core']`.
4. `checks/core-import-scanner.ts`:
   - зоны страницы перенесены на `packages/web-ui/src/{client,wire,server,graph,корень}` с теми же белыми списками;
   - добавлена зона `packages/web-ui/testing/` по образцу `chat-ui/testing`, плюс `dmg-ui/testing/fixtures` и `dmg-ui/web-ui`;
   - убраны `PAGES_BINDING`, `excludeDirs` и `forbiddenPaths` у зоны примера;
   - `CHANNEL_PACKAGES` дополнен `web-ui`, JSDoc обновлён.
5. `checks/browser-globals.ts`: класс `BrowserGlobalScanner` с `scan(files)`, регулярки с look-behind, зоны и тексты нарушений как в отчёте red-тестов. Отдельный файл типов не нужен: типов своих нет, `Violation` берётся из `violation.types`.
6. `packages/core/testing/index.ts`: убраны блоки страничного канала и `./example/pages`, добавлены `ASSIGNED_ID, CARD_ID, LIST_ID, TASK_A, TASK_B`. `fixtures.ts` растёт до 10 имён (`ExampleStubAppDef`, `UiScene`, `requestTrace`, `exampleUser` добавлены).
7. `packages/web-ui/src/index.ts` — это бывший `page/index.ts`, состав без изменений. `testing/index.ts` — реэкспорт четырёх имён.
8. `scripts/consumer-smoke.sh`: два новых импорта и две записи в `entries`, «девяти» заменено на «одиннадцати», `bash -n` проходит.
9. Документы: `docs/decisions.md` (новая запись `D-UI-69` в разделе «Пакет web-ui», хвосты «Уточнено D-UI-69» у D-UI-32, 33, 34), `docs/guides/channel-package.md`, `docs/guides/story-screen-notification.md`, `docs/reference/rules.md` (направления, зоны `web-ui`, строка `BrowserGlobalScanner`), `README.md`, `llms.txt`, `debt.md` (только поле «Место» и триггер у DEBT-UI-1). Запрещённых слов трека в новых текстах нет.

**Отклонения и правки сверх «только импортов»**
- `packages/web-ui/testing/page-story.test.ts` (после шапки импортов, примерно строка 24): добавлены два алиаса `type ClientMsg = v.InferOutput<typeof ClientMessage>` и `type ServerMsg = v.InferOutput<typeof ServerMessage>`. Причина: бывшие типы `ClientMessage`/`ServerMessage` из `wire/page-messages.types` не экспортируются из `dmg-ui/web-ui`, потому что имя занято значением-схемой, и `tsc` падал. Импорт из внутреннего файла запрещён зонами, а публичный состав брифом зафиксирован. Использование типов в теле теста не менялось. При желании это можно решить иначе: добавить в публичный вход типы под другими именами, но тогда состав `web-ui` расширится.
- Других правок, кроме импортов, в перенесённых файлах нет (проверено диффом).
- В `core-import-scanner.ts` убрана зона привязки в `example/pages`, поэтому «пример не знает привязку» теперь держится на белом списке зоны примера (в нём нет `dmg-ui/web-ui/testing`).

**Не удалось / вне моего шага**
- `smoke` не запускался, его прогонит вызывающий после коммита.
- Разведку сборки под браузер (отдельная задача брифа после переезда) я не делал.

### Ревью — `dmg-reviewer` (Sonnet, 2026-11-18)

Ревью f1-scaffold, `70b5ff9..4e9a06f` в `~/dev/tools/dmg/dmg-ui`. Блокеров нет. Есть три замечания уровня warn и два note. `bun run check` не гонял; сканер браузерных глобалов проверил своим скриптом на строках-примерах.

| Пункт | файл:строка | суть | severity |
|---|---|---|---|
| 1. Перенос | `packages/web-ui/**` | Дифф читается как перенос. Все `src/**` без тестов — rename 100%. Правки только в импортах: `../../example`, `../ui-*` и т.п. заменены на `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `../../testing`, `dmg-ui/web-ui`. Логика, константы, тексты и ожидания не тронуты. | ok |
| 1. Алиасы | `testing/page-story.test.ts:34-35` | `type ClientMsg = v.InferOutput<typeof ClientMessage>` (и `ServerMsg`) вместо импорта типов из `page-messages.types`. Типы нужны только как аннотации в тесте, поведение то же. `ClientMessage`/`ServerMessage` — те же схемы, раньше типы считались от них же. Приемлемо; бриф и D-UI-69 про алиасы молчат, отклонение стоит записать в отчёте автора. | note |
| 1. Порядок импортов | `testing/page-story.test.ts` | `import * as v from 'valibot'` переехал ниже импортов `dmg-ui/*` (сортировка biome). Только форматирование. | note |
| 2. TST-08 | `checks/core-import-scanner.web-ui.test.ts:236-238` | Случай `dmg-ui/chat-ui` (без `/testing`) в привязке `web-ui/testing` покрыт. Он есть в списке нарушений зоны `WEB_UI_TESTING`. Сканер ловит его по белому списку: `dmg-ui/chat-ui` в `allowed` нет. Замечание в отчёте тест-дизайнера неверно, отдельный тест не нужен. | ok |
| 2. TST-08 | `checks/core-import-scanner.web-ui.test.ts` | Потерь сверх названного нет. Все 43 сценария перенесены, добавлено +21 (с 43 до 64). Удалены только названные: тест про `example/index.ts` и `./pages` (п. 2.в брифа) и блок зоны `example/pages/`. Блок заменён зоной `web-ui/testing/`. | ok |
| 2. Манифесты | `checks/package-manifest.testing.test.ts:63-64`, `package-manifest.chat-ui.test.ts` | Не ослаблены: «страничный канал…» стал отрицательным (имена плюс отсутствие каталогов), `fixtures` — ровно 10 имён. | ok |
| 3. Образец `NetworkGlobalScanner` | `checks/browser-globals.ts:33` (`STANDALONE`) | Образец ловил `globalThis.`/`window.`/`self.` перед именем (look-behind). `BrowserGlobalScanner` — нет: любая точка перед словом считается «членом объекта». Мимо проходят `globalThis.WebSocket`, `self.localStorage`, `self.document.body`, `globalThis.process` (в зоне `Bun`/`process`). Ловит `window.<член>` и `globalThis.(window\|document\|location\|history)`, так что дыра узкая. | warn |
| 3. Обращение по ключу | `checks/browser-globals.ts:36-42` | Мимо проходят `window['document']` и `globalThis['location']`. Образец (`network-globals.ts`) эту форму тоже упоминал как ловимую только для `fetch`. | note |
| 3. Деструктуризация | `checks/browser-globals.ts:41` | `const { document } = self;` не ловится: шаблон `{…} = window\|globalThis` не включает `self`. | warn |
| 3. Неполный список `document` | `checks/browser-globals.ts:38` | Список членов `document` по брифу, но `document.write`, `document.getElementsByTagName/ClassName`, `document.head` проходят мимо. Это сознательное сужение ради отсутствия ложных срабатываний, по брифу допустимо. | note |
| 3. Комментарии и шаблонные строки | `checks/browser-globals.ts` | Ловится `// window.x` в комментарии и `` `${location.href}` `` в шаблоне. Второе корректно. Первое — ложное срабатывание; `NetworkGlobalScanner` ведёт себя так же и это задокументировано. Вне клиента `web-ui` комментарии с `window.x` придётся переписывать. | note |
| 3. JSDoc | `checks/browser-globals.ts:21-23` | JSDoc класса нигде не перечисляет непойманное, а у образца есть строка «не ловит…». Для `self.*`, ключей `[..]` и `globalThis.<API>` стоит добавить. | warn |
| 3. Зоны и направления | `checks/package-directions.ts:14`, `checks/core-import-scanner.ts` | Корректны. `'web-ui': ['core']`; зоны `client`/`wire`/`server`/`graph`/корень/`testing` совпадают с брифом. `web-ui/testing` — белый список `dmg-ui/testing`, `fixtures`, `dmg-core/testing(/example)`, `dmg-core/arch`, `dmg-ui/web-ui`. Страж раскладки включает `packages/web-ui`. Из зоны примера ядра убраны `excludeDirs`/`forbiddenPaths`. | ok |
| 4. Публичный состав | `packages/core/testing/index.ts`, `fixtures.ts`, `package.json`, `scripts/consumer-smoke.sh` | Соответствуют брифу и D-UI-69. `fixtures` — 10 имён, `index.ts` +5 констант, страничные блоки удалены. `exports` — 11 ключей, `smoke` — 2 импорта и 2 записи в `entries`, комментарий «одиннадцати». Страничные имена в `web-ui/src/index.ts` не менялись. | ok |
| 4. Шапка `fixtures.ts` | `packages/core/testing/fixtures.ts:2` | Шапка уже называет «десять имён (D-UI-34, D-UI-69)»; при этом тело `docs/decisions.md` D-UI-34 «ровно шесть» не правилось, а добавлен хвост «Уточнено D-UI-69» (проверено: он есть у D-UI-32, 33, 34). | ok |
| 5. Остатки в документах | `docs/**`, `README.md`, `llms.txt`, `debt.md`, `scripts` | `grep "testing/page\|example/pages"` по md/txt/sh/json пуст. В `.ts` остаются только осознанные строки в `checks/package-manifest.testing.test.ts:63-64` (проверка «каталогов нет»). Ссылки на `page-messages.types.ts` и `page-delivery.ts`, `PAGE_CHANNEL`-пути, `debt.md` («Место» у DEBT-UI-1, 6, 7, 8, 9, 10, 13), `rules.md` (PG, `PackageDirections`, `CoreImportScanner`, `BrowserGlobalScanner`), README (таблица входов, ссылка на `page-host.ts`), `llms.txt` — обновлены и сходятся с кодом. «Девять/шесть» в README/`llms.txt` не осталось (девять только в заголовке D-UI-34 — историческое). | ok |
| 5. `docs/guides/channel-package.md:231-232` | там же | Тест-раздел ссылается на `page-story.test.ts` по новому пути. Упоминание `dmg-ui/testing` рядом относится к `fixtures` и верно. | ok |
| 6. Остатки в ядре | `packages/core` | `grep -rE "PageClient\|PageHost\|PageWire\|PAGE_CHANNEL\|ExamplePages\|examplePage" packages/core` — пусто. | ok |

Кандидат в чистку тестов: нет. Новых дублей из диффа не видно.
Кандидат в машинную проверку: нет (повторяющихся от среза к срезу замечаний нет).
Не просмотрено: тела `checks/*.test.ts` целиком (смотрел заголовки сценариев и фрагменты), строки `docs/decisions.md` D-UI-32/33/34 только по diff-префиксам.

Вердикт: принять, блокеров и error нет; перед слиянием стоит дописать в JSDoc `BrowserGlobalScanner` непойманные формы (`self.*`, `['…']`, `globalThis.<API>`) или закрыть их регулярным выражением.

### Решение orchestrator по ревью (2026-11-18)

- `error` нет. Три `warn` о `BrowserGlobalScanner` (корни `globalThis.`/`self.`, деструктуризация из `self`, строка «не ловит» в JSDoc) и `note` об обращении по ключу — закрываются правкой сканера: сканер — граница зоны, дыры дешевле закрыть сейчас. Доработка — тому же автору, red → green.
- `note` об алиасах типов в `page-story.test.ts` — принято: публичный состав `dmg-ui/web-ui` не расширяется ради одного теста; контракт сообщений провода пересматривается в фазе провода.
- Неполный список членов `document` и срабатывание на комментарий — принято как есть (записано в JSDoc).

### Доработка сканера — автор (Sonnet, 2026-11-18)

Гейт orchestrator: `bun run check` — 2729 pass, 20 снимков; коммит `dmg-ui 1c6ff84`.

Доработка сканера выполнена: `bun run format && bun run check` зелёный (2729 тестов, 0 падений, 20 снимков). Ничего не коммитил.

**Тесты.** В `checks/browser-globals.test.ts` добавлено 33 новых теста, существующие не тронуты. Два блока: корни `globalThis`/`self` и обращение по ключу (24 теста, из них 8 фикстур «чисто» и 1 «разрешено в клиенте»), и `Bun`/`process` через `globalThis` (9 тестов + 1 «вне src не ловится»).

**Что было красным до правки.** 22 из новых:
- `globalThis.WebSocket`;
- `self.localStorage`, `self.WebSocket`, `self.navigator`, `self.document`, `self.location`, `self.history`, `self.window`;
- `window['document']`, `globalThis['location']`, `self['history']`, `globalThis['WebSocket']`;
- `const { document } = self`;
- `globalThis.process`, `globalThis.Bun`, `globalThis['process']` в `server/`, `client/` и корне `src/` (по 3 фикстуры на каждую зону).

Остальные новые тесты (`window.WebSocket` и фикстуры «чисто») были зелёными сразу.

**Сканер.** `checks/browser-globals.ts` теперь ловит:
- `globalThis.<API|window|document|location|history>` и то же для `self`;
- обращение по ключу `window|globalThis|self['<имя>']` с именами из того же списка;
- деструктуризацию из `window`/`globalThis` и из `self`;
- `globalThis.Bun|process` и `globalThis['Bun'|'process']` в `packages/web-ui/src/` (клиент включён).

JSDoc дополнен: что не ловится (члены `document` вне списка, алиасы, вычисляемые ключи) и что комментарий с `window.x` вне клиента считается нарушением.

**Отклонения от задания.**
- Деструктуризация из `self` ловится только если в скобках есть имя из браузерного списка. Иначе `const { items } = self;` у обычной переменной `self` давал бы ложное срабатывание. Для `window` и `globalThis` деструктуризация по-прежнему ловится с любыми ключами.
- Деструктуризация теперь не срабатывает, если после корня идёт `.`: `const { a } = self.props` чист. Для `window.<член>` такой случай всё равно ловится отдельной формой `window.<член>`.
- Ограничение, которое сканер сознательно пропускает: `self.document`, `self.location`, `self.history` ловятся по имени члена. Если в коде обычная переменная `self` ссылается на объект с такими членами, будет ложное срабатывание.
- В `docs/reference/rules.md` приведена строка `BrowserGlobalScanner` в соответствие (новые формы, что не ловится, `globalThis.process`).

Отклонения автора (деструктуризация из `self` — только с именем из списка браузера; ложное срабатывание на обычную переменную `self` с членом `document|location|history`) приняты: записаны в описании класса.
