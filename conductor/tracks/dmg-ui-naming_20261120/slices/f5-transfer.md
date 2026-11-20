# Бриф среза: dmg-ui-naming / Ф5 — перенос примеров каналов и `examples/*`

Базы: `dmg-ui` `631325d` (`0.4.0`, 5275 pass, browser 38, `check` 10,10 с), `dmg-core` `5cc1516` (в Ф5 не правится). Черновик — `dmg-tech-lead` (Sonnet). Максимумы номеров: `D-UI-112` (новый — `D-UI-113`), `DEBT-UI-57` (не меняется), `DEBT-4` в `dmg-core` (не меняется). Фаза: код и тесты `dmg-ui` (переименования, проверка на всё дерево), документы `dmg-ui`. Код u7-school не меняется.

Цифры сняты разовым прогоном `UiFileNames` по дереву `631325d` без записи файлов (`bun` из scratchpad, класс и `SourceTree` из репо) и подтверждены прогоном на копии дерева с применёнными переименованиями (раздел «Проверка таблицы»).

## Решения orchestrator

- Бриф принят без правок. Стратегических вопросов нет; решения брифа 6 (`.arch.ts` без `.graph.ts`), 11 (тесты правил — грани `page-graph-provider`), 12 (`web-ui/src/graph/rules/`) — тактика, приняты.
- Одна сессия, без разреза 5а/5б: красный `repo-file-names` ведёт автора; разрез — только при нехватке контекста автора.
- Модели: дизайнер, автор, ревью — Sonnet (план трека).

## Расхождения spec/плана с кодом

| # | Где | В spec/плане/f2–f4 | Факт | Влияние |
|---|---|---|---|---|
| 1 | f2 раздел 4 (Ф5), f4 «Входы для Ф5» | 10 тестов вне ядра + `*.story.test.ts` (5) — всё, что не проходит форму темы | верно: строгая проверка на всём дереве даёт 27 нарушений = 15 тестов (10 + 5 story) + 12 прочих (5 `.app`, 3 `task-notes.view.ts`, `examplePageViews`, `examplePageRoutes`, `exampleWindowPlacements`, плюс `ui-app-fixture.ts`, если `packages/core/testing` в зоне `others`, см. решение 1). Пропуск f2: **`web-ui/testing/example/example-pages.placements.test.ts`** (тест переименованного файла: без головы `example-pages.placements.ts` станет нарушением T1) и два `.snap` (`__snapshots__/example-preview.test.ts.snap` в `chat-ui` и `web-ui` едут вместе с тестом) | раздел 2 «Было → станет» |
| 2 | f4 «Входы для Ф5»: `channels` = `packages/*/testing/example`, `examples/web/src/view` | достаточно | мало: `web-ui/testing/routed-pages.app.ts` лежит в `packages/web-ui/testing/` (вне `example/`), `examples/web/src/server/example-web.arch.ts` — вне `view/`. Каналы нужны шире (решение 1) | зоны гейта |
| 3 | f2 «Входы Ф5» | `example-views.ts` (`exampleWebViews`) → `example-web.views.ts` | в `example-views.ts` два экспорта: класс `ExampleViews` и значение `exampleWebViews`. Переименовать файл целиком нельзя: класс уйдёт в «`.views`-файл с классом» (нарушение «один экспорт вида») | делится: класс остаётся, значение — в `example-web.views.ts` (решение 8) |
| 4 | f3 раздел 9 «Сломаются в Ф4–Ф5»: `core-import-scanner.web-ui.test.ts:345, 413, 419`, `layout.test.ts:26` | строки с `example-pages.arch.ts` и `example-pages.app` | после Ф3 строк `:345/:413/:419` нет; остались `web-ui.test.ts:296` и `layout.test.ts:26` со строкой `example-pages.arch.ts`; `.arch.ts` в Ф5 **не переименовывается** (решение 6) — не ломаются. Реально правится одна строка-образец `core-import-scanner.test.ts:173` (`'../../ui-runtime-fixture'`) и `core-import-scanner.example.test.ts:26` (`ExampleDialogAppDef` в тексте образца) | раздел 3 |
| 5 | План, Ф5: «сканеры с путями — сканер после переноса не сканирует пустое множество» | сканеры завязаны на пути файлов | **ни один сканер не привязан к имени переименовываемого файла.** `ExampleZoneScanner` (`ADAPTER_DIR = examples/tg-bot/src/`, шаблон `grammy-*.ts`), `BrowserGlobalScanner` (`BROWSER_ZONES = packages/, examples/`, `BROWSER_ALLOWED = examples/web/src/client/`), `DomSinkScanner` (`examples/web/src/`, `packages/web-ui/src/client/`), 24 зоны `CoreImportScanner` — только префиксы каталогов; `.test.ts` исключается суффиксом. Каталоги не исчезают; появляется один новый подкаталог `web-ui/src/graph/rules/` (внутри зоны `graph/`). Пустого множества от переноса не возникает; характеризация — раздел 5 | риск мал, одна страховка |
| 6 | f2 «Входы Ф5»: `.arch.ts` учебных примеров → вход графа `.graph.ts` + `.arch.ts` (D-97) | «решает бриф Ф5» | в `naming.md` дерево примера канала (`:76`) и строки таблицы `.graph.ts`/`.arch.ts` описывают пару; в коде `.graph.ts` у примеров нет, `.arch.ts` (3: `example-dialog`, `example-pages`, `examples/web/.../example-web`) собирает поставщиков на месте | решение 6: код не меняется, документ приводится к коду |
| 7 | План: «`.snap` — изменились только пути» | снимки содержат пути | в трёх `.snap` (51, 285, 102 строки) путей нет (`rg '\.app\|\.view\|\.ts\|fixture'` по ним пуст). Меняются только **имена файлов** двух снимков (вместе с тестами). Тихая регенерация при потере пары (bun пишет новый `.snap` молча) — главный риск | критерий приёмки через `git diff -M` и `git status` |
| 8 | `fixtures` | f2: «45 импортов» | `rg` по `ui-{app,graph,runtime,server}-fixture` и `example-web-fixture`: 38 файлов, 47 строк (в т.ч. комментарий `screen-runtime.test.ts:53`, строка-образец `core-import-scanner.test.ts:173`, 6 импортов в `browser/`) | механика; список — разделы 2, 3 |
| 9 | `.telegram-view.ts`, `-fixture.ts`, `.schema.ts`, `.rule.types.ts` | «проверка имён покрывает набор, каналы и `examples/*`» | словарь `UiFileNames` открытый (D-UI-112): эти четыре формы суффикса **не флагируются**. Красно-зелёными на гейте будут `.app`, имена `task-notes`/`routes`/`views`, 15 тестов и `ui-app-fixture.ts` (три объявления в файле без `.fixture`); остальное закрывается grep в критериях и мутациями | решение 9 |

## Границы

- **`dmg-ui`** (`~/dev/tools/dmg/dmg-ui`):
  - `packages/{chat-ui,tg-bot,web-ui}/{src,testing}` — переименования, переносы, импорты;
  - `packages/core/testing/ui-*-fixture.ts` и их импортёры в `packages/core/src` (38 файлов), `packages/core/testing/fixtures.ts`, `ui-cut-scene.ts`;
  - `examples/web`, `examples/tg-bot` — переименования, импорты, константы;
  - `acceptance/channels-story.test.ts`, `acceptance/support/acceptance-world.ts`;
  - `browser/example-web-fixture.ts` и 6 импортёров;
  - `checks/repo-file-names.test.ts`, `checks/package-manifest.{chat-ui,web-ui}.test.ts`, `checks/core-import-scanner.test.ts:173`, `checks/core-import-scanner.example.test.ts:26`, один новый тест зон (раздел 5);
  - документы: `docs/reference/{naming,rules}.md`, `docs/decisions.md`, `docs/guides/{frontend-tasks,channel-package,telegram,web-channel,story-screen-notification}.md`, `debt.md`.
- **u7-school:** `summary.md`, `plan.md` — orchestrator.
- **`dmg-core`:** не трогать.
- **Не трогать:** `UiFileNames` и его тест; `scanLayout` и его тесты; `exports`, `package.json`, `tsconfig.json`, `biome.json`, `bunfig.toml`, `browser/run.ts`; `*.rule.ts` (кроме переноса 7 файлов web-ui, содержимое не меняется); `*.snap` (кроме переименования двух); `*.browser.test.ts` (кроме строки импорта фикстуры); код u7-school; тест `packages/core/testing/client-domain.test.ts`.
- `TrackReferenceScanner`: в документах, комментариях и тестах `dmg-ui` нельзя «бриф», `ФР-N`, `Ф5`, «фаза N», `u7-school`, `conductor/`.

## Решения брифа

Принято по образцу, тактика; переиграть можно до старта автора. Развилок с последствиями для проекта нет (см. «Открытые вопросы»).

1. **Конфигурация гейта `checks/repo-file-names.test.ts` — на всё дерево.** Подтверждено прогоном: 27 нарушений до, 0 после таблицы.
   ```ts
   const LAYOUT: UiNamesLayout = {
     sets: ['packages/core/testing/example'],
     channels: [
       'packages/chat-ui/testing', 'packages/tg-bot/testing', 'packages/web-ui/testing',
       'examples/web/src', 'examples/tg-bot/src',
     ],
     others: [
       'acceptance', 'browser', 'checks',
       'packages/core/testing', 'packages/core/src',
       'packages/chat-ui/src', 'packages/tg-bot/src', 'packages/web-ui/src',
     ],
     tests: ['packages', 'examples', 'acceptance', 'checks', 'browser'],
   };
   ```
   Каналы шире `example/` (решение расхождения 2); `others` — все остальные каталоги с кодом: суффикс и имя проверяются везде, место — нет. Ложных срабатываний на широких зонах нет (прогон). Комментарий в шапке теста («конфигурация растёт по каталогам…») — заменить: «каталоги репо целиком».
2. **Состав тестов `tests` и чтение каталогов.** Тест читает `dirs = sets ∪ channels ∪ others ∪ tests` (так уже сделано), без дубликатов через `Map` по пути.
3. **`.app.ts` → `.ui-app.ts`, константы по f2.** Имена: `ExampleDialogUiAppDef`, `ExampleWindowedUiAppDef`, `ExamplePagesUiAppDef`, `ExampleTrimmedUiAppDef` (не `ExampleTrimmedDialog…`), `RoutedPagesUiAppDef` (не экспортируется). Правка в 63 файлах — по словам со `\b`, **сначала** `ExampleTrimmedDialogAppDef`, затем остальные. Значения `name:` манифестов не меняются.
4. **Экспорты `web-ui/testing`:** `examplePageViews` → `examplePagesViews`, `examplePageRoutes` → `examplePagesRoutes` (так в f2, принято); `exampleWindowPlacements` остаётся — переименовывается **файл** (`example-window.placements.ts`) вместе с тестом. Альтернатива «оставить экспорты, переименовать файлы в `example-page.*`» отвергнута: разный стем у `ExamplePagesUiAppDef` и `example-page.routes.ts`. Переиграть — одной подстановкой.
5. **`task-notes.view.ts` (×3) → `task-assigned.view.ts` + `task-completed.view.ts`.** Экспорты те же (`TaskAssignedView`, `TaskCompletedView`), `NotificationPresenter.for` в `chat-ui`, `PageNotePresenter.for` в `web-ui` и `examples/web`. Импортёры, где было `import { TaskAssignedView, TaskCompletedView } from './task-notes.view'`, получают два импорта. Дублирование двух файлов между каналами не лечим (DEBT-UI-42).
6. **`.arch.ts` остаётся без `.graph.ts`** (расхождение 6, вариант A). Учебные `.arch.ts` собирают `UiGraphProvider` и поставщика канала сами, поверх `ExampleArch` `dmg-core`; `.graph.ts` у учебных примеров нет. Правка `naming.md`: убрать строку `<имя>.graph.ts` из дерева примера канала (`:76`) и дописать в строки `.graph.ts` / `.arch.ts` «в учебных примерах поставщиков собирает `.arch.ts`; вход графа — когда проект запускает `dmg-core graph`». Вариант B (разбить на `.graph.ts` + `.arch.ts`): +3 файла, правка 3 `*-graph.test.ts` и импортёров, выигрыша для проверки нет (суффикс `.arch` проверяет только имя `<Имя>Arch`). Рекомендую A; переиграть — отдельным срезом.
7. **`ui-arch.ts`, `ui-cut-scene.ts`, `memory-ui-observer.ts`, `task-state.ts`, `examples/web/src/testing/example-world.ts`, `acceptance/support/*` не переименовываем.** `.fixture.ts` — только четыре `ui-{app,graph,runtime,server}-fixture.ts` и `browser/example-web-fixture.ts` (по §5 `naming.md`: «внутренние — `packages/core/testing/ui-*.fixture.ts`»). `ui-arch.ts` — 42 импорта ради суффикса, который проверка не требует; файл без вида называется по классу.
8. **`examples/web/src/view/example-views.ts` делится:** класс `ExampleViews` и ре-экспорт `ExampleScreenView` остаются; значение `exampleWebViews` → `example-web.views.ts` (нужны `AssignedTasksView`…`TaskCompletedView`, их импорты уходят из `example-views.ts`). `example-placements.const.ts` (`EXAMPLE_PLACEMENTS`) → `example-web.placements.ts` (`exampleWebPlacements`: коллекция размещений — `.placements`, не `.const`; 3 импортёра + строка-образец `core-import-scanner.example-web.test.ts:188`). `example-views.test.ts` остаётся (T1 при `example-views.ts`), импорт `exampleWebViews` — из нового файла.
9. **Слепые пятна проверки принимаем.** `.telegram-view`, `-fixture`, `.schema`, `.rule.types` проверка не видит (словарь открытый, D-UI-112). Закрывает grep в критериях приёмки и ревью; закрытый список «устаревших суффиксов» в тест не вносим (некролог, `testing.md` §5).
10. **Тесты вне ядра — по таблице 2В.** Принцип — как в Ф4 (`ui-observer` → `instance-records`): имя берётся по голове; сквозной сценарий через настоящий провод/сокет — в `testing/` пакета как `<тема>-story.test.ts` (T5, как `telegram-story.test.ts`); тест, проверяющий два класса, делится по головам (`ucs-dispatch`).
11. **`page-rules.test.ts` и `page-url-rules.test.ts` → грани `page-graph-provider`** (`page-graph-provider.rules.test.ts`, `page-graph-provider.url-rules.test.ts`): оба читают нарушения из отчёта `arch:check` по графу `PageGraphProvider` (шапка `page-url-rules.test.ts:38-42`: «нарушение читается из отчёта, а не из вызова правила»). Деление «по правилу» (7 файлов `<имя>.rule.test.ts`) — вариант Q: раскладка 952 строк с общими помощниками `:44-208`; не рекомендую (выигрыш — форма, не поведение). Переиграть — отдельным срезом.
12. **7 `*.rule.ts` `web-ui` из `src/graph/` → `src/graph/rules/`** (решение orchestrator Ф2: «дерево единое с `core`, `chat-ui`, `tg-bot`»). Импортёры: `page-graph-provider.ts`, `page-url-rules.test.ts` (+ `route-overlap.rule.ts` внутри); относительные `../url/...` → `../../url/...`. Зона `graph/` в `CoreImportScanner` — по префиксу, подкаталог внутри, `allowedPaths` (`PAGE_GRAPH`, `PAGE_VIEW`, `PAGE_URL`) покрывают. Тесты правил остаются через провайдер (решение 11).
13. **Снимки:** `git mv` пары «тест + `.snap`» одним шагом. После `bun test` — `git status --short`: ни одного `??` с `.snap`.
14. **`D-UI-113`** — новая запись «Перенос примеров каналов и `examples/*` на соглашения `naming.md`; `NM-01` на всё дерево» (черновик — в разделе «Документы»). `Что сломано в 0.5.0` — отдельно в Ф7 (как `D-UI-109`); здесь только список (раздел «Сохраняемое поведение»).
15. **Тест зон `CoreImportScanner`** — один, раздел 5; не плодим на каждый сканер: у остальных непустота уже есть (раздел 5).

## Шаги

| Шаг | Роль | Что делает |
|---|---|---|
| 0 | orchestrator | База: `bun run check` и `bun run browser` в `dmg-ui` зелёные (5275 / 38, 10,10 с) |
| 1 | `dmg-test-designer` (Sonnet) | Раздел 5: (а) `repo-file-names.test.ts` на конфигурации решения 1 — красный, **27 нарушений** (проверить число и что причина — имена/места из таблицы, а не пустые зоны); (б) `package-manifest.chat-ui/web-ui` — точные списки с новыми именами (красные); (в) тест зон `CoreImportScanner` (зелёный на текущем дереве); (г) читает 10 тестов из таблицы 2В по TST-08 и отдаёт «оставить / удалить / разделить: что защищал → где покрыто» (не удаляет). Заглушек не пишет |
| 2 | автор (`general-purpose`, Sonnet) | По порядку (между шагами — `bun test` по затронутому каталогу, красным до конца остаётся только `repo-file-names`): (1) `.fixture` (core + `browser/`); (2) `tg-bot`: `.telegram-view`, `-schema`, 5 `-story.test.ts`; (3) `chat-ui`: `.ui-app` ×3, `task-*.view`, `.types`, тесты; (4) `web-ui`: `.ui-app` ×2, `routes/views/placements`, `task-*.view`, `rules/`, тесты и снимок; (5) `examples/web`, `examples/tg-bot`, `acceptance`, `checks`-строки; (6) удаление `acceptance` `:1384-1388` + `:1418-1421`; (7) документы и `D-UI-113`; затем `bun run check`, `bun run browser`. Переименования — `git mv`; подстановки — `sed` со `\b` по списку файлов из `rg`, не вслепую |
| 3 | orchestrator | Гейт: `check` ×3 (медиана; допуск ±10 % от 10,10 с → ≤ ≈11,1 с), `browser`; `git status --short` — нет `?? *.snap`; `git diff -M --stat` по `*.snap` — только rename 100 %; мутации (раздел 5); коммит `dmg-ui` |
| 4 | `dmg-reviewer` (Sonnet, `high`) | По таблицам разделов 2–3 (каждая строка — сделана), удаления и переносы — «поведение не теряется», сообщения проверки читаются, документы ↔ код, запрещённые слова |
| 5 | автор | Правки по ревью |
| 6 | orchestrator | `summary.md` (таблица «что удалено»: 2 теста; «что сломано в `0.5.0`»), `plan.md` |

Запуск примеров «в пределах гейта»: `examples/web` — через `bun run browser` (фикстура поднимает настоящий сервер примера, 6 импортёров переименованного `.fixture`); `examples/tg-bot` — `bun test examples/tg-bot` (`fake-bot-api-server.ts`, без токена); `bun run example:tg`/`example:tg:probe` требуют токен Telegram и в гейт не входят — «не запущено: токен»; `bun run smoke` — сеть/ssh, Ф7.

Разрез на 5а/5б — раздел «Оценка объёма».

## Было → станет

### 1. Прочие файлы (`git mv` + правки; пути от корня `dmg-ui`)

| # | Было | Станет | Заметка |
|---|---|---|---|
| А1 | `packages/chat-ui/testing/example/example-dialog.app.ts` (`ExampleDialogAppDef`) | `example-dialog.ui-app.ts` (`ExampleDialogUiAppDef`) | публичный экспорт `chat-ui/testing/index.ts:6` |
| А2 | `…/example-windowed.app.ts` (`ExampleWindowedAppDef`) | `example-windowed.ui-app.ts` (`ExampleWindowedUiAppDef`) | `index.ts:10` |
| А3 | `…/example-trimmed.app.ts` (`ExampleTrimmedDialogAppDef`) | `example-trimmed.ui-app.ts` (`ExampleTrimmedUiAppDef`) | `index.ts:9`; `docs/guides/frontend-tasks.md:157` (`// из:`) |
| А4 | `packages/web-ui/testing/example/example-pages.app.ts` (`ExamplePagesAppDef`) | `example-pages.ui-app.ts` (`ExamplePagesUiAppDef`) | `web-ui/testing/index.ts:6` |
| А5 | `packages/web-ui/testing/routed-pages.app.ts` (`RoutedAppDef`) | `routed-pages.ui-app.ts` (`RoutedPagesUiAppDef`) | импортёр `page-url-rules.test.ts:28`; не экспортируется |
| Б1 | `web-ui/testing/example/example-pages.routes.ts` (`examplePageRoutes`) | тот же файл, `examplePagesRoutes` | публичный экспорт `index.ts:9`; 33 файла с `examplePageViews`/`examplePageRoutes` |
| Б2 | `…/example-pages.views.ts` (`examplePageViews`) | тот же файл, `examplePagesViews` | публичный экспорт |
| Б3 | `…/example-pages.placements.ts` | `example-window.placements.ts` (константа `exampleWindowPlacements` без изменений) | `index.ts:7`; `frontend-tasks.md:208` (`// из:`); тест — таблица 2В |
| В1 | `chat-ui/testing/example/task-notes.view.ts` | `task-assigned.view.ts` + `task-completed.view.ts` | импортёры: `example-dialog.views.ts:7`, `chat-ui/src/graph/chat-graph-provider.test.ts:46`, `…/rules/example-limits.rule.test.ts:45` |
| В2 | `web-ui/testing/example/task-notes.view.ts` | то же | импортёр: `example-pages.views.ts:7` |
| В3 | `examples/web/src/view/task-notes.view.ts` | то же | импортёр: `example-views.ts:10` → уходит в `example-web.views.ts`; `debt.md:183` (DEBT-UI-42, место) |
| Г1 | `packages/tg-bot/testing/example/task-list.telegram-view.ts` (`TaskListTelegramView`) | `task-list.view.ts` (`TaskListView`) | конфликта имён нет: в файле нет импорта `chat-ui` `TaskListView`; наружу не экспортируется; импортёр `example-telegram.views.ts:2-3, 11-12` |
| Г2 | `…/task-card.telegram-view.ts` (`TaskCardTelegramView`) | `task-card.view.ts` (`TaskCardView`) | то же |
| Д1 | `packages/tg-bot/src/bot-api/bot-api.schema.ts` | `bot-api-schema.ts` | импортёры: `bot-api-caller.ts:4`, `messenger/telegram-messenger.ts:12` |
| Д2 | `…/updates/telegram-update.schema.ts` | `telegram-update-schema.ts` | импортёры: `telegram-signals.ts:14`, `telegram-updates.types.ts:15` |
| Е | `packages/chat-ui/src/graph/rules/example-limits.rule.types.ts` | `example-limits.types.ts` | импортёры: `notification-limits.ts:8`, `example-limits.rule.ts:14, 18` |
| Ж1 | `packages/core/testing/ui-app-fixture.ts` | `ui-app.fixture.ts` | импортёры — 38 файлов, 47 строк (раздел 3); красный на гейте благодаря `others: packages/core/testing` |
| Ж2 | `ui-graph-fixture.ts` | `ui-graph.fixture.ts` | |
| Ж3 | `ui-runtime-fixture.ts` | `ui-runtime.fixture.ts` | комментарий `screen-runtime.test.ts:53` |
| Ж4 | `ui-server-fixture.ts` | `ui-server.fixture.ts` | |
| Ж5 | `browser/example-web-fixture.ts` | `example-web.fixture.ts` | 6 импортёров в `browser/` (`example-web{,-back,-disabled,-fields,-help}`, `history-calibration`); `bunfig.toml` и `run.ts` не зависят (фильтр по `.browser.test.ts`) |
| З | `packages/web-ui/src/graph/{entry-route,route-common,route-entry,route-overlap,route-params,route-path,screen-url}.rule.ts` | `src/graph/rules/<то же>.rule.ts` | решение 12 |
| И1 | `examples/web/src/view/example-views.ts` | остаётся; значение `exampleWebViews` → новый `example-web.views.ts` | импортёры `exampleWebViews`: `region-frame.ts:9`, `client/example-page.ts:18`, `example-gestures.test.ts:20`, `example-views.test.ts`, `server/example-web.arch.ts:7`, `server/example-web-story.test.ts:31` |
| И2 | `examples/web/src/view/example-placements.const.ts` (`EXAMPLE_PLACEMENTS`) | `example-web.placements.ts` (`exampleWebPlacements`) | импортёры: `testing/example-world.ts:31, 121`, `client/example-page.ts:16, 69`, `core-import-scanner.example-web.test.ts:188` |

Остальные потребители констант `*AppDef`, `examplePage*`: `acceptance/channels-story.test.ts` (16), `acceptance/support/acceptance-world.ts` (8), `examples/tg-bot/src/example-bot.ts` (4) и `example-bot.test.ts` (3), `examples/web/src/testing/example-world.ts`, `server/example-web.ts`, `server/example-web.arch.ts`, `server/example-web*.test.ts`, `view/region-frame.ts`, `client/example-page.ts`, десятки тестов `chat-ui/src`, `web-ui/src` (список — `rg`), `checks/package-manifest.{chat-ui,web-ui}.test.ts`.

### 2В. Тесты (15 по проверке + 1 вслед за файлом + 2 `.snap`)

| # | Было | Станет | Основание |
|---|---|---|---|
| Т1–Т5 | `packages/tg-bot/testing/telegram-{back,community,disabled,fields,help}.story.test.ts` | `telegram-{back,community,disabled,fields,help}-story.test.ts` | T5 (сквозные в `testing/`); `<x>.story.test.ts` — только тест `<x>.story.ts`; ссылки в гайдах (раздел «Документы») |
| Т6 | `chat-ui/testing/messengers/messengers-boundary.test.ts` (1 тест) | **удалить** | дубль: «каждый набор — точные `toStrictEqual` `edit`, `options`, `pressAnswer`, `initiative`» — `memory-messenger.test.ts:44`, `:73`; различимость наборов следует из них. TST-08, строка в `summary.md` |
| Т7 | `chat-ui/testing/example/example-graph.test.ts` | `example-dialog.arch.test.ts` | T1: тест `ExampleDialogArch` (`example-dialog.arch.ts`) |
| Т8 | `chat-ui/testing/example/example-preview.test.ts` + `__snapshots__/example-preview.test.ts.snap` | `example-dialog.views.test.ts` + `__snapshots__/example-dialog.views.test.ts.snap` | T1: снимки показа примера через `exampleDialogViews` |
| Т9 | `web-ui/testing/example/example-preview.test.ts` + `.snap` | `example-pages.views.test.ts` + `.snap` | T1: через `examplePagesViews` |
| Т10 | `web-ui/testing/example/example-pages.placements.test.ts` | `example-window.placements.test.ts` | T1 за файлом (пропуск f2) |
| Т11 | `web-ui/src/graph/page-rules.test.ts` | `page-graph-provider.rules.test.ts` | T2, решение 11 |
| Т12 | `web-ui/src/graph/page-url-rules.test.ts` | `page-graph-provider.url-rules.test.ts` | T2, решение 11; импорты `../../testing` не меняются, `./route-*.rule` → `./rules/…` |
| Т13 | `web-ui/src/page-assembly.test.ts` (2 теста: `PageClient`, `PageHost` — бросок для приложения другого канала) | делится: `web-ui/src/client/page-client.assembly.test.ts` (тест `PageClient`), `web-ui/src/server/page-host.assembly.test.ts` (тест `PageHost`) | T2 по головам, как `ucs-dispatch` в Ф4; общая шапка (`end`, `useTempDir`) — каждому своя. Дизайнер проверяет, что ветка «бросок с именем канала» нигде не покрыта (`rg 'канала dmg-ui-stub'` — только здесь) |
| Т14 | `web-ui/src/page-refusals.test.ts` (2 теста: чужой снимок под токеном, ответ не по схеме) | `web-ui/testing/page-refusals-story.test.ts` | T5: сквозной сценарий `PageClient` ↔ `PageWire` ↔ `PageHost`; импорты `./client/…` → `../src/client/…`; `../testing` → `./index` |
| Т15 | `web-ui/src/page-socket.test.ts` (657 строк, настоящий сокет Bun) | `web-ui/testing/page-socket-story.test.ts` | T5; те же правки импортов |
| Т16 | `examples/web/src/server/client-domain.test.ts` | `client-bundle.domain.test.ts` | T2: проверки `ClientBundle` (`client-bundle.ts`); не путать с `packages/core/testing/client-domain.test.ts` — другой тест, остаётся |

Дизайнер читает целиком: Т13–Т16, `page-rules` и `page-url-rules` — нет ли дублей с `page-host.test.ts`, `page-client.test.ts`, `page-sockets.test.ts`, `client-bundle.test.ts`; Т6 — подтверждено брифом. Удаление — строкой «что защищал → где покрыто».

### 3. Импорты и строки-образцы вне таблицы

| Что | Где | Правка |
|---|---|---|
| `ui-*-fixture` | 38 файлов, 47 строк: `packages/core/src/**` (тесты, 30 файлов), `packages/core/testing/{fixtures,ui-cut-scene}.ts`, `…/example/{todo,users}/*.scode.test.ts` (5), `browser/*` (6), строка-образец `checks/core-import-scanner.test.ts:173` | `./ui-runtime.fixture` и т. п. |
| Списки экспортов | `checks/package-manifest.chat-ui.test.ts:58-61`, `package-manifest.web-ui.test.ts:207-214` | `.sort()` по умолчанию меняет порядок: chat-ui — `ExampleDialogArch` < `ExampleDialogUiAppDef`, затем `ExampleTrimmedUiAppDef`, `ExampleWindowedUiAppDef`; web-ui — `ExamplePagesArch` < `ExamplePagesUiAppDef`; затем `examplePagesRoutes`, `examplePagesViews`, `exampleSubjectWire`, `exampleWindowPlacements`. Состав (число имён) не меняется |
| `checks/core-import-scanner.example.test.ts:26` | текст-образец | `ExampleDialogUiAppDef` |
| `acceptance/channels-story.test.ts` | `:1384-1388` помощник `exampleOnly` и `:1418-1421` тест «в привязках каналов нет кода, экранов и сторис примера» | **удалить** оба (раздел «TST-08») |
| `debt.md` | `:147` (`page-url-rules.test.ts`), `:183` (`task-notes.view.ts`) | новые пути; формат `debt.md` пакета автоматически не сверяется (шапка, `:16`) |

## Сохраняемое поведение

- Поведение пакета и снимки (3 файла, 22 `toMatchSnapshot`) не меняются; тексты нарушений правил графа — как есть; `*.browser.test.ts` вне `bun test`.
- **Тесты состава, которые падают при переименовании:** `checks/package-manifest.chat-ui.test.ts` (3 имени), `package-manifest.web-ui.test.ts` (3 имени); `checks/docs-links.test.ts` (15 ссылок в 5 гайдах на `telegram-*.story.test.ts`, `page-rules.test.ts`, `page-socket.test.ts`); `checks/guide-tasks.test.ts` (`// из:` в `frontend-tasks.md:157, 208`, «Проверено:» со ссылками на переименованные тесты); `checks/repo-file-names.test.ts` (новая конфигурация); `acceptance/channels-story.test.ts` «состав приёмки» (`:1527`) и «единственная подмена» (`:1550`) — не затронуты Ф5 (уже на `.scode`). Не реагируют: `rule-catalog`, `core-import-scanner*` (кроме строк-образцов), `package-manifest.{test,testing}`, `readme.test.ts` обоих примеров (проверяют README и `.env.example`, не код).
- Все 24 зоны `CoreImportScanner` и три отдельных сканера (`ExampleZoneScanner`, `BrowserGlobalScanner`, `DomSinkScanner`) продолжают видеть файлы реального репо (раздел 5).
- **«Что сломано в `0.5.0`» от Ф5** (список — в `summary.md`, запись — Ф7):
  - `dmg-ui/chat-ui/testing`: `ExampleDialogAppDef` → `ExampleDialogUiAppDef`; `ExampleTrimmedDialogAppDef` → `ExampleTrimmedUiAppDef`; `ExampleWindowedAppDef` → `ExampleWindowedUiAppDef` (`index.ts:6, 9, 10`);
  - `dmg-ui/web-ui/testing`: `ExamplePagesAppDef` → `ExamplePagesUiAppDef`; `examplePageRoutes` → `examplePagesRoutes`; `examplePageViews` → `examplePagesViews` (`index.ts:6, 9, 10`);
  - `dmg-ui/tg-bot/testing`, `dmg-ui/testing`, `dmg-ui/testing/fixtures`: **без изменений** (имена экспортов те же, файлы `ui-*.fixture.ts` не публичны). `package.json` `exports` не меняется.
  - u7-school: из этих имён использует только `tg-bot/testing` (`MemoryBotApi`, `TestUpdates`, `BotChatLine` и др. — не меняются; `rg` по `runners/`, `scripts/`, `ui/`) — подъём `0.5.0` Ф5 для школы ничего не ломает.
- Число тестов — сигнал: 5275 − 1 (`messengers-boundary`) − 1 (`acceptance` `:1418`) + 1 (тест зон) ± найденные дизайнером дубли ≈ **5274**; разложение — в `summary.md`. Время `check` — не хуже 10,10 с (допуск ≈11,1 с).

## Внешние зависимости

Новых `dependsOn`, чужих контрактов и npm-зависимостей нет. Код `dmg-core` не меняется. Долг: срез не гасит и не заводит (`DEBT-UI-42` — только путь).

## Открытые вопросы

Нет стратегических. Публичные переименования экспортов утверждены spec (ФР-5) и f2, потребителя среди них нет (раздел «Сохраняемое поведение»); остальное — тактика с ценой переигрывания в «Решениях брифа» (6, 11, 12 — самые «спорные»).

## Правила (ID `rules.md`)

- **`dmg-core`:** CODE-01, CODE-04, TST-05, TST-07, TST-08, TST-09, MAN-10.
- **`dmg-ui`:** `NM-01` (расширение гейта, класс не меняется), UI-01…, PG-NN — не затронуты; решения D-UI-32, D-UI-69, D-UI-71 (пометки), D-UI-110, D-UI-112, новое D-UI-113.

## Документы

| Документ | Что |
|---|---|
| `docs/reference/naming.md` | «Назначение» (`:3`): **убрать оговорку** «Часть файлов пакетов каналов ещё названа иначе …» (spec, план); §3 (`:65-80`): строка `<имя>.graph.ts` из дерева примера — убрать (решение 6), в таблице §1 у `.graph.ts` и `.arch.ts` — оговорка про учебные примеры; §5 (`:111`): пример-нарушение `page-socket.test.ts` заменить нейтральным (`cart-sync.test.ts` при одних `cart-host.ts` и `cart-client.ts`) — файла с таким именем больше нет; §5 `fixtures` (`:118`) — `ui-*.fixture.ts` теперь так названы реально; §7: абзац о конфигурации каталогов репо — «примеры в репо — зоны целиком»; примеры путей в §1 (`example-window.placements.ts`, `example-pages.routes.ts` → `examplePagesRoutes`) — уже новые, сверить с реальными файлами |
| `docs/reference/rules.md` | `:172` («Проверки репо»): `repo-file-names` — «`NM-01` на учебном наборе ядра, каналах, `examples/*`, приёмке, `checks`, `browser` и тестах `packages`»; `:151` («не видит файлов вне зон») — без изменений |
| `docs/decisions.md` | **D-UI-113** (черновик ниже); пометки «Уточнено D-UI-113: …» у D-UI-32 (`:138`, `ExampleDialogAppDef`, `ExamplePagesAppDef`), D-UI-69 (`:222`, `ExamplePagesAppDef`, `examplePageRoutes`, `examplePageViews`), D-UI-71 (`:226`, `page-socket.test.ts` → `testing/page-socket-story.test.ts`); пути в теле старых решений не переписываются |
| `docs/guides/frontend-tasks.md` | `:138, :197, :254, :278, :313, :315, :321` — ссылки на `telegram-*.story.test.ts` → `-story.test.ts`; `// из:` `:157` → `example-trimmed.ui-app.ts` (блок `stories: […]` — подпоследовательность строк файла, проверить), `:208` → `example-window.placements.ts` |
| `docs/guides/channel-package.md` | `:139, :151, :166, :167` — `ExampleDialogUiAppDef`; `:247` — `page-graph-provider.rules.test.ts`; `:249` — `telegram-community-story.test.ts` |
| `docs/guides/telegram.md` | `:81, :163` (ссылки), `:165` (текст) — `-story.test.ts` |
| `docs/guides/web-channel.md` | `:81, :233` — `page-socket-story.test.ts` (в `packages/web-ui/testing/`); `:238` — `page-graph-provider.rules.test.ts` |
| `docs/guides/story-screen-notification.md` | `:83` — `ExampleDialogUiAppDef` |
| `debt.md` | `:147`, `:183` (раздел «Было → станет» 3) |
| `README.md`, `llms.txt`, README примеров | не затронуты: имён переименованных файлов и констант в них нет (`rg`); `readme.test.ts` обоих примеров не реагирует |
| `dmg-core` | не затронуто, потому что код и документы пакета не правятся |
| u7-school `numbering.md`, `.agents-core/*` | не затронуто (нового префикса нет; роли — Ф6) |

Черновик `D-UI-113` (в конец раздела «Поставка и состав», после D-UI-112):

```
**D-UI-113. Примеры каналов и `examples/*` на соглашениях `naming.md`; `NM-01` на всё дерево.** Продолжает D-UI-110 и D-UI-112. *Что решено.* Приложение UI — `.ui-app.ts` (`<Имя>UiAppDef`); привязки примера в `web-ui` называются по стему `example-pages` (`examplePagesRoutes`, `examplePagesViews`), размещение — `example-window.placements.ts`; представление Telegram — `.view.ts` в `tg-bot/testing/example/`; два уведомления в `task-notes.view.ts` разведены на `task-assigned.view.ts` и `task-completed.view.ts`; схемы провода — `-schema.ts`, помощники тестов — `.fixture.ts`, сценарии канала — `<тема>-story.test.ts`; правила `web-ui` — в `src/graph/rules/`. Гейт `repo-file-names` проверяет `NM-01` на наборе ядра, каналах, примерах, приёмке и тестах всего репо. Учебные `.arch.ts` собирают поставщиков на месте, без `.graph.ts`. *Почему:* учебные файлы — образец для потребителя, а проверка, которую пакет требует от потребителя, должна быть зелёной на самом пакете; `.app.ts` занят `AppDef` домена. *Отвергнуто:* закрытый список устаревших суффиксов в тесте (некролог); `.graph.ts` у учебных примеров (три файла ради суффикса без проверки); деление `page-url-rules.test.ts` по правилам (952 строки с общими помощниками, выигрыш — форма). *Переиграть:* имена `web-ui` — подстановкой по списку экспортов; `.graph.ts` — отдельным срезом.
```

## Red-тесты и характеризация для `dmg-test-designer`

Файлы — только перечисленные. Каждый красный проверить на нужную причину (`NM-01 <проверка>`, а не «зона пуста» или «нет модуля»).

| # | Файл | Что | Сейчас |
|---|---|---|---|
| R1 | `checks/repo-file-names.test.ts` | `LAYOUT` решения 1; тот же один тест, `expect(format(found)).toEqual([])` | **красный, 27 строк** (15 `NM-01 тест`: 5 `.story.test`, `messengers-boundary`, `example-{graph,preview}` ×2 (chat-ui, web-ui: `example-graph`, `example-preview`), `page-{rules,url-rules,assembly,refusals,socket}`, `client-domain`; 12 прочих: 5 `NM-01 суффикс … «.app» … «.ui-app»`, 3 `NM-01 имя … task-notes`, 3 `NM-01 имя` (`examplePageRoutes`, `examplePageViews`, `exampleWindowPlacements`), 1 `NM-01 вид файла … ui-app-fixture`). Число сверить |
| R2 | `checks/package-manifest.chat-ui.test.ts`, `package-manifest.web-ui.test.ts` | точные списки `dmg-ui/chat-ui/testing`, `dmg-ui/web-ui/testing` с новыми именами (порядок `.sort()` — раздел 3) | красные: не хватает ровно новых имён |
| C1 | `checks/core-import-scanner.test.ts` (рядом с «на реальном … ноль нарушений») | **характеризация, зелёная сейчас:** каждая из 24 зон `CoreImportScanner.standard()` захватывает ≥ 1 файл реального репо (`packages`, `examples`, `acceptance`, `browser` через `SourceTree.read`). `zones` и `inZone` — `protected`: доступ в тесте через `scanner['zones']`/`scanner['inZone']` или подкласс; видимость в боевом коде не менять | зелёный на `631325d` (проверено: 24 зоны, пустых нет); после Ф5 обязан остаться зелёным. Закрывает 4 зоны примера (`common`, `client`, `testing`, `preview`), которые реальным сканом не защищены (f3, U-5) |

Непустота остальных сканеров **уже есть**, новых тестов не нужно: `ExampleZoneScanner` — `example-zone-scanner.test.ts:219, :239-241` (`examples/tg-bot`, `packages` и `examples/` непусты) и R2 (`grammy-*.ts`); `BrowserGlobalScanner` — `browser-globals.test.ts:271-283` (клиент `examples/web/src/client/` непуст: исключение не фантом); `DomSinkScanner` — `dom-sink-scanner.test.ts:126-139` (клиент `web-ui` непуст); `scanLayout` — `layout.test.ts:57-65`; гейт `UiFileNames` — «пустая зона — нарушение» (Q1 из Ф4) для всех зон `LAYOUT`.

**Мутации orchestrator после зелёного гейта** (каждая краснит с понятным текстом, после отката — зелено):
1. `example-pages.ui-app.ts` → `example-pages.app.ts` → `NM-01 суффикс … «.ui-app»`.
2. в `task-completed.view.ts` переименовать `TaskCompletedView` → `TaskDoneView` → `NM-01 имя`.
3. подложить `packages/chat-ui/testing/example/stray.screen.ts` (с `ScreenDef.define`) → `NM-01 место … «.screen» — сторона набора UI, файл лежит в канале` (заменяет удалённый тест `acceptance` `:1418`).
4. `packages/web-ui/src/page-lost.test.ts` без головы → `NM-01 тест`.
5. `ui-app.fixture.ts` → `ui-app-fixture.ts` → `NM-01 вид файла … объявлений UiAppDef: 3`.
6. убрать из `LAYOUT.channels` `packages/web-ui/testing` → гейт обязан покраснеть («`routed-pages`»/пустая зона не нужна — достаточно, что `routed-pages.app.ts` при откате не виден: проверка мутации 1 на нём).
7. временно положить новый `.snap` без теста → ревью по `git status` (орфан тихо не краснит — это ручной критерий).

## Принцип «польза на тест» (TST-08)

- **Удаляются (2):** `chat-ui/testing/messengers/messengers-boundary.test.ts` — защищал «подставные мессенджеры различимы возможностями»; покрыто `memory-messenger.test.ts:44` и `:73` (точные `toStrictEqual` обоих наборов). `acceptance/channels-story.test.ts` «в привязках каналов нет кода, экранов и сторис примера» (`:1418-1421`) вместе с помощником `:1384-1388` — защищал «в `testing/example` каналов нет экранов, сторис, кода и уведомлений набора»; покрыто `NM-01` «место: вид набора лежит в канале» на `channels` (рекурсивно, суперсет прежнего `readdirSync` одного уровня) + мутация 3. Условие: `channels` в гейте содержит `packages/chat-ui/testing` и `packages/web-ui/testing` — иначе тест не удалять.
- **Переименования без потери:** 13 тестов + 2 `.snap` + `example-window.placements.test.ts` (таблица 2В). `page-assembly` делится на два (число тестов то же).
- **Пересматриваются целиком дизайнером:** Т13–Т16, `page-rules`, `page-url-rules` (поиск дублей с соседями); найденное — удаляется сразу, строка «что защищал → где покрыто» в отчёте и `summary.md`.
- `package-manifest.{chat-ui,web-ui}`, `core-import-scanner.example-web` и прочие «тесты состава» — только имена, не содержание.
- **Дубль вне границ:** нет.

## Входы для Ф6 и Ф7

- **Ф6:** `NM-01` покрывает всё дерево пакета — формулировка в ролях (`dmg-ui-author`): «`NM-01` — тест, не `arch:check`; пример для потребителя — `naming.md` §7».
- **Ф7:** `что сломано` — 6 имён выше; список по `school` (`ui/open-school`, `runners/u7-bot/src/ui`) от Ф5 не меняется (раздел 4 f2 «Превью для школы»).

## Оценка объёма и рекомендация

Объём: 49 `git mv` / операций над файлами (5 `.ui-app`, 1+1 placements, 3 деления `task-notes` → 6 новых файлов, 2 `.view`, 2 `-schema`, 1 `.types`, 5 `.fixture`, 7 `rules/`, 5 story, ≈10 прочих тестов + 2 `.snap`, 1 деление `example-views`, 1 `example-web.placements`), правка содержимого ≈130 файлов (63 с `*AppDef`, 33 с `examplePage*`, 38 с `*-fixture` — пересекаются; тесты `chat-ui`/`web-ui`/`core`) и документов (9 файлов). Почти всё — механическая подстановка по `rg`-списку; гейт (`repo-file-names` красный → зелёный) ведёт автора.

**Рекомендация: одна сессия автора (Sonnet) в порядке шага 2, один дизайнер, одно ревью.** Тест-красный `repo-file-names` сам перечисляет остаток работы. Если контекст автора превышает ≈70 % к шагу (4) — разрез по границе шага 3/4:
- **5а** — `.fixture` (core + `browser/`), `tg-bot`, `chat-ui`, `examples/tg-bot`, `acceptance` (имена `chat-ui`), документы про них (`telegram.md`, ссылки `story.test` в `frontend-tasks.md`/`channel-package.md`, `story-screen-notification.md:83`). Зелёный гейт 5а: `LAYOUT.channels` = `chat-ui/testing`, `tg-bot/testing`, `examples/tg-bot/src`; `others` — без `packages/web-ui/src`, `examples/web`; R1 красный по остатку web-ui — не коммитить до 5б (коммит `dmg-ui` один, на конец 5б, либо 5а — с `LAYOUT` соответствующим 5а).
- **5б** — `web-ui`, `examples/web`, `acceptance` (остаток, удаление `:1418-1421`), `D-UI-113`, `naming.md`, `rules.md`, `web-channel.md`, `debt.md`.
Порядок: 5а раньше 5б (5а не зависит от `web-ui`; 5б использует уже зелёные `chat-ui`-части в `acceptance`). Параллельно срезы не пускать: общие `acceptance/*`, `decisions.md`, `package-manifest.*`.

## Проверка таблицы (прогон на копии дерева)

Копия `packages checks examples acceptance browser` без `node_modules` в scratchpad; применены: `git mv`-эквиваленты строк А1–А5, Б1–Б3, В1–В3, Г1–Г2, Т1–Т16 (кроме `.fixture`, которые не меняют вид файла), подстановки экспортов, заглушки вместо разделённых файлов. `UiFileNames` на конфигурации решения 1: **0 нарушений** при `.fixture`-переименовании (до — 27; без переименования `ui-app-fixture.ts` — 1 нарушение «вид файла: объявлений UiAppDef: 3», что и делает его проверяемым). Скрипты — `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/a3e97b53-3b5d-4f5b-a1c4-f23db5977318/scratchpad/{probe,probe2,zones}.ts` (только чтение репо, файлы репо не писались).

## Критерии приёмки

1. `bun run check` (≈5274 pass; разложение с дублями — в `summary.md`) и `bun run browser` (38) `dmg-ui` зелёные; время `check` — медиана трёх ≤ ≈11,1 с.
2. `repo-file-names` — 27 → 0 нарушений на конфигурации решения 1; мутации 1–5 краснят с текстом `NM-01 <проверка>`.
3. `find packages examples acceptance browser -name '*.app.ts' -o -name '*-fixture.ts' -o -name '*.telegram-view.ts' -o -name '*.schema.ts' -o -name '*.rule.types.ts' -o -name 'task-notes.view.ts' -o -name '*.story.test.ts'` — пусто (`*.story.test.ts` допустим только как тест `*.story.ts`: в репо пар нет); `rg '\bExample(Dialog|Windowed|Pages|TrimmedDialog)AppDef\b|\bRoutedAppDef\b|examplePage(Views|Routes)|EXAMPLE_PLACEMENTS|TelegramView\b' packages examples acceptance checks browser docs README.md llms.txt` — пусто (кроме тела старых решений `docs/decisions.md` и строк-образцов `ui-file-names.test.ts`).
4. `*.snap`: `git diff -M --stat -- '*.snap'` — только rename 100 %; после `bun test` `git status --short` без `?? *.snap`; число `.snap` — 3.
5. Публичные экспорты: `dmg-ui/chat-ui/testing` — `ExampleDialogUiAppDef`, `ExampleTrimmedUiAppDef`, `ExampleWindowedUiAppDef`; `dmg-ui/web-ui/testing` — `ExamplePagesUiAppDef`, `examplePagesRoutes`, `examplePagesViews`; `dmg-ui/tg-bot/testing` — как было; `package.json` не менялся (`git diff --stat package.json` пусто).
6. Тест зон (C1) зелёный; `scanLayout` и его тесты, `UiFileNames` и его тест не изменены; `browser/run.ts`, `bunfig.toml` не изменены.
7. `acceptance` `:1384-1388`, `:1418-1421` удалены; в отчёте строки «что защищал → где покрыто» для `messengers-boundary` и этого теста; остальные удалённые — из таблицы дизайнера.
8. Документы: оговорка в «Назначение» `naming.md` убрана; ссылки на переименованные тесты и `// из:` в гайдах живые (`docs-links.test.ts`, `guide-tasks.test.ts` зелёные); `D-UI-113` и пометки у D-UI-32, D-UI-69, D-UI-71; `TrackReferenceScanner` зелёный.
9. `web-ui/src/graph/` не содержит `*.rule.ts` (`find packages/web-ui/src/graph -maxdepth 1 -name '*.rule.ts'` пусто); `rules/` содержит 7.
10. Ревью (Sonnet, `high`) без `error`; сообщения `NM-01` читаются как инструкция; примеры (`bun test examples/tg-bot`, `bun run browser`) — в пределах гейта.

## Отчёт `dmg-test-designer` (Sonnet)

Изменены 4 файла `checks/` (в рабочем дереве `dmg-ui`, входят в коммит среза); orchestrator перезапустил: 72 pass / 3 fail — ровно R1, R2 ×2.

| Сценарий | Файл | Статус |
|---|---|---|
| R1 `LAYOUT` решения 1 | `repo-file-names.test.ts` | красный, 27 нарушений по таблице: суффикс `.app` ×5, имя ×6 (`task-notes.view.ts` ×3, `examplePageRoutes`, `examplePageViews`, `example-pages.placements.ts`), вид файла ×1 (`ui-app-fixture.ts`), тест ×15; пустых зон нет |
| R2 chat-ui, web-ui | `package-manifest.{chat-ui,web-ui}.test.ts` | красные ровно по новым именам |
| C1 зоны `CoreImportScanner.standard()` не пусты | `core-import-scanner.test.ts` | зелёный; подкласс `Probe`, `Reflect.get(…, 'zones')`; число зон не зашито |

Пересмотр по TST-08: удалить только Т6 `messengers-boundary` (покрыто `memory-messenger.test.ts:44`, `:73`); Т13 `page-assembly` — разделить (ветка «бросок с именем канала» больше нигде); Т14 `page-refusals`, Т15 `page-socket`, Т16 `client-domain`, `page-rules`, `page-url-rules` — оставить и перенести/переименовать: уникальное поведение (снимок под чужим токеном, `SERVER_INTERNAL` на клиенте; живой сокет; сборка домена; строки PG-01…PG-07 из отчёта графа; перекрёстная таблица «правило ⇔ бросок»). Дублей вне границ нет. Отступлений нет.

## Отчёт автора (`general-purpose`, Sonnet)

Сделано по порядку (1)–(7) без остатка, отступлений от таблиц нет. Удалены: Т6 `messengers-boundary`; `acceptance` помощник `exampleOnly` и тест «в привязках каналов нет кода, экранов и сторис примера» (строки по факту — как в брифе). `example-pages-graph.test.ts` в таблице не значился — оставлен, переименован во втором проходе. Ловушка: `bun test` не видит потерянный импорт типа (`example-limits.rule.types`), поймал `tsc`.

## Гейт orchestrator

`check` ×3 — 5274 pass, 9,46 / 9,59 / 9,43 с (медиана 9,46, база 10,10); `browser` 38; `.snap` — 3, оба переименования R100, `??` нет; `package.json`, `bunfig.toml`, `browser/run.ts`, `ui-file-names*` не тронуты. Мутации: `.ui-app` → `.app` — `NM-01 суффикс`; `TaskCompletedView` → `TaskDoneView` — `NM-01 имя`; `stray.screen.ts` в `chat-ui/testing/example` — `NM-01 место`; `page-lost.test.ts` — `NM-01 тест`; `ui-app.fixture.ts` → `ui-app-fixture.ts` — `NM-01 вид файла`; откат — зелено.

## Ревью (`dmg-reviewer`, Sonnet, `high`)

0 `error`, 0 `warning`, 2 `nit`, 1 `question`; дублей вне границ нет. Решения orchestrator (все — автору, второй проход):
- nit: `example-pages-graph.test.ts`, `example-web-graph.test.ts` → `.arch.test.ts` (симметрия с `chat-ui`);
- nit: `debt.md:183` — два полных пути вместо `{…}`;
- question: публичные `…AppDef` в `dmg-ui/testing/fixtures` → `<Имя>UiAppDef` сейчас, а не позже: `0.5.0` и так ломает экспорты, второй перелом не нужен; локальные имена в тестах не трогаются.

Второй проход: всё внесено, `check` 5274 / `browser` 38 (повтор orchestrator — 9,56 с); `dmg-ui` `fffaaf3`.
