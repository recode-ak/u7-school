# Бриф среза: dmg-ui-naming / Ф2 — `naming.md` пакета `dmg-ui`

Базы: `dmg-ui` `553ca2e` (HEAD, `0.4.0`), `dmg-core` `90f8f43`. Черновик — `dmg-tech-lead` (Sonnet, `high`). Фаза: документы `dmg-ui` и черновик записи долга `dmg-core`. Код и тесты не меняются, кроме одной строки в тесте состава документов (`checks/docs-links.test.ts`).

Находки до чтения:
- Формат `debt.md` `dmg-core` сверяет `DebtChecker`: запись обязана иметь «Место» (glob по `src/**` или `scripts/**`) и «Признак» (регулярка, совпадающая в этом коде). Документальные пробелы так не записать. Запись по проверке имён возможна и привязана к `src/arch/file-checker.ts` (раздел 8).
- `.app.ts` занят `dmg-core` (`AppDef`), а у `dmg-ui` тот же суффикс у `UiAppDef` — два вида под одним суффиксом.
- Документы `dmg-ui` проверяет `TrackReferenceScanner`: в `naming.md` нельзя писать «бриф», `ФР-N`, `Ф2`, `u7-school`, `conductor/`.

## Границы

- **`dmg-ui`** (`~/dev/tools/dmg/dmg-ui`):
  - новый `docs/reference/naming.md`;
  - запись `D-UI-110` в `docs/decisions.md`;
  - ссылки в `llms.txt`, `README.md`, `docs/guides/story-screen-notification.md`, `docs/guides/channel-package.md`;
  - одна строка `docs/reference/naming.md` в `REQUIRED` в `checks/docs-links.test.ts`.
- **u7-school**: только `conductor/roadmap/dmg-gen-sync-ext.md` (одна строка ссылки, ФР-7) и `summary.md` трека.
- **`dmg-core`**: в Ф2 не правится. Запись `DEBT-4` пишется в Ф4, когда проверка имён уже есть (раздел 8).
- **Не трогать:** файлы `packages/`, `examples/`, `acceptance/`, `checks/` (кроме строки выше); `rules.md` (правило имён — Ф4, префикс и `numbering.md` — тогда же); переименования файлов (Ф4–Ф5); `node_modules/dmg-core`; u7-school (`ui/`, `runners/`).

## Отклонения от плана (таблица «Решения и вопросы к брифам»)

| Пункт плана | Что в плане | Что в брифе | Почему |
|---|---|---|---|
| `.guard.test.ts` | переименовать в `.test` | **закрепить** как «грань» теста | `<файл>.<грань>.test.ts` — практика `dmg-core` (`event-def.define.test.ts`, `domain-provider.lift.test.ts`, `jsonl-operation-log.retain.test.ts`, `project-scaffold.e2e.test.ts`). В `dmg-ui` так названы ещё 7 тестов в `checks/` (`.chat-ui`, `.web-ui`, `.example`, `.example-web`, `.layout`, `.testing`) |
| `.story.test.ts` | закрепить | **переименовать** в `-story.test.ts` (5 файлов в `packages/tg-bot/testing/`) | рядом нет `<имя>.story.ts`, это тест темы канала. Братья уже называются `telegram-story.test.ts`, `conversation-story.test.ts`, `page-story.test.ts`. Потребитель пишет `<имя>.story.test.ts` как тест файла `<имя>.story.ts` (в u7-school 16 пар): суффикс `.story` должен значить один вид |
| `.schema.ts` | `.types` или слово-имя | **слово-имя `-schema.ts`** | в файлах значения valibot (`BotApiAnswerSchema`), а не типы. В пакете уже есть `chat-ui/src/messenger/capabilities-schema.ts` |
| `.app` | в наброске остаётся | **`.ui-app`** | `.app.ts` — `AppDef` домена (`dmg-core/naming.md:80`, `domain/open-school.app.ts`), и тот же суффикс у `UiAppDef` в `open-school-bot.app.ts` |
| `.fixture` | не было в плане | `ui-*-fixture.ts` → `ui-*.fixture.ts` (Ф5) | TST-07 `dmg-core` (`rules.md:143`) видит тестовый код по `*.fixture.ts`; дефисных имён не видит |

## Решения брифа

Принято по образцу, переиграть можно, пока не начался Ф4.

1. **Форма документа** — как `dmg-core/naming.md`: «Назначение» + нумерованные разделы. Лежит в `docs/reference/` рядом с `rules.md`. Общие правила — ссылкой `node_modules/dmg-core/docs/reference/naming.md` §4 в бэктиках (так существующие документы `dmg-ui` ссылаются на `dmg-core`, `docs/guides/channel-package.md:130`). §4 не пересказывать.
2. **Грамматика**: `<имя>.<вид>.ts`, `<имя>` — kebab-case. Проверено по всем 20 манифестам: `name:` в `Def` — camelCase от `<имя>`, расхождений 0. Класс — PascalCase от `<имя>` + вид.
3. **Приставка `ui-` только там, где голое слово занято `dmg-core`**: `.module` (`ModuleDef`) и `.app` (`AppDef`) заняты, поэтому `.ui-module` (остаётся) и `.ui-app` (новое). Свободные слова — без приставки: `.set`, `.story`, `.screen`, `.notification`.
4. **`.set` остаётся.** Имя набора оканчивается на `Ui` (`example-ui` → `ExampleUiSetDef`, `name: 'exampleUi'`). Переименование в `.ui-set` поменяло бы `name`, id узлов графа и снимки.
5. **`.view.ts` — один суффикс для экрана и уведомления**: класс всегда `<Имя>View`, различает `Def`-аргумент. Файл `task-notes.view.ts` с двумя экспортами (`chat-ui`, `web-ui`, `examples/web`) делится на `task-assigned.view.ts` и `task-completed.view.ts`.
6. **`.telegram-view.ts` → `.view.ts`** в `packages/tg-bot/testing/example/`: канал определяет папка. Константы `TaskListTelegramView`, `TaskCardTelegramView` наружу не экспортируются (`packages/tg-bot/testing/index.ts` отдаёт только `exampleTelegramViews`) — переименование в `TaskListView`, `TaskCardView` ничего не ломает.
7. **Коллекции и привязки — camelCase от `<имя>` + слово вида**: `.views` → `<имя>Views`, `.routes` → `<имя>Routes`, `.placements` → `<имя>Placements`, `.wire` → `<имя>Wire`. Это значения, а не `Def`. `.arch` → `<Имя>Arch` (PascalCase, как `ExampleArch` в `dmg-core`; суффикс совпадает).
8. **`-views.ts`, `-codes.ts`, `-scanner.ts`, `-checker.ts`** — не суффиксы, а kebab-имя класса или функции (`chat-views.ts` → `ChatViews`, `example-codes.ts` → `exampleCodes`). Не трогаем. Реестр кода проекта — `<набор>-codes.ts`, как у школы (`open-school-codes.ts`).
9. **`.rule.ts` закрепить.** Реализация `GraphRule` (`implements GraphRule`, `id = 'UI-24'`, класс `<Имя>Rule`); в `dmg-core` реализаций `GraphRule` нет. Не путать с `.rules.ts` (`RulesDef` домена). `example-limits.rule.types.ts` → `example-limits.types.ts`: §4 `dmg-core` — `<file>.types.ts` без суффикса вида; соседний `example-limits.const.ts` уже так назван.
10. **`.const.ts` закрепить как дополнение** (46 файлов): экспортируемые константы файла рядом с классом, пара `.types.ts`. `dmg-core` место констант не описывает (`naming.md:88`: «UPPER_SNAKE, экспортируются»). Дополнение, не нарушение.
11. **`.browser.test.ts` закрепить**: отдельный запуск (`bunfig.toml`, `browser/run.ts`, D-UI-103). Аналог — `.e2e.test.ts` в `dmg-core`.
12. **Допустимые формы теста** (заготовка правила Ф4):
    - `<файл>.test.ts`;
    - `<файл>.<грань>.test.ts` (грань — слово);
    - `<тема>-<что>.test.ts` при наличии `<тема>.ts` в том же каталоге (20+ тестов, например `conversation-help.test.ts`);
    - сквозной сценарий без одного файла — только в `testing/`, `acceptance/`, `browser/`, `checks/`.
13. **Пять тестов учебного набора** (`todo/{task-list,task-card,assigned-tasks,main-menu}.test.ts`, `users/user-card.test.ts`) проверяют код экрана без `<имя>.ts`. Под образец потребителя — `<имя>.scode.test.ts` (в школе: `school-hub.code.test.ts` рядом с `school-hub.code.ts`). Это Ф4.
14. **Чего нет в `naming.md`:** истории, номеров фаз, названий треков, имён потребителя. Сверка с `dmg-core` в документ входит только разделом «Отличия от dmg-core» с оставшимися отличиями; полная таблица — этот бриф, потом `summary.md` Ф7.
15. **Ссылки на образцы в `naming.md` — пути в бэктиках, не markdown-ссылки:** часть файлов (`.scode`, `.ui-app`) появится в Ф4–Ф5, а `docs-links.test.ts` проверяет существование. Ссылки на каталоги — можно.
16. **Номера:** `D-UI-110` (максимум — D-UI-109); `DEBT-4` в `dmg-core` (шапка `debt.md:5`: «Последний выданный ID: DEBT-3»). `DEBT-UI` не нужен. Правило и префикс `NM` — Ф4.
17. **`D-UI-110`** — в конец раздела «Поставка и состав», сразу после D-UI-109.

## Шаги

| Шаг | Роль | Что делает |
|---|---|---|
| 1 | orchestrator | Пачка вопросов Нурболату (раздел «Открытые вопросы») через herald, таймаут 180 с; без ответа — рекомендованные |
| 2 | автор (Opus, `general-purpose`) | `docs/reference/naming.md` по каркасу раздела 7 с подстановками из ответов; `D-UI-110` (раздел 9); ссылки (раздел 10); строка в `REQUIRED`. Слов `TrackReferenceScanner` не писать. Гейт `bun run check` и `bun run browser` в `dmg-ui`. Тестов не пишет |
| 3 | orchestrator | Строка в `conductor/roadmap/dmg-gen-sync-ext.md` (раздел 6); список переименований (раздел 4) — во входы брифов Ф4 и Ф5 |
| 4 | ревью (`dmg-reviewer`, Opus, `high`) | Сверка `naming.md` с `dmg-core/naming.md`: нет пересказа §4, нет противоречий, каждое имя и путь в таблицах существуют или отнесены к Ф4–Ф5 (раздел 4), дерево верно по `find`, нет запрещённых слов |
| 5 | `documentarian` (Sonnet) | Аудит ссылок и согласованности `llms.txt`, README, гайдов |
| 6 | orchestrator | Коммит после зелёного гейта |

`dmg-test-designer` в Ф2 не нужен: кода нет.

## Было → станет

### 1. Инвентарь `dmg-ui` (827 файлов в `packages/`, `examples/`, `acceptance/`, `checks/`, `browser/`, `scripts/`, на `553ca2e`)

| Суффикс | Файлов | Где | Что внутри | Один суффикс — два вида? |
|---|---|---|---|---|
| `.set.ts` | 1 | `packages/core/testing/example/` | `UiSetDef` (`ExampleUiSetDef`, `name: 'exampleUi'`) | нет |
| `.ui-module.ts` | 2 | `core/testing/example/{todo,users}/` | `UiModuleDef` | нет |
| `.app.ts` | 5 | `chat-ui/testing/example/` (3), `web-ui/testing/example/example-pages.app.ts`, `web-ui/testing/routed-pages.app.ts` | `UiAppDef` | **да** — `AppDef` домена |
| `.story.ts` | 5 | `core/testing/example/{todo,users}/` | `StoryDef` | нет |
| `.screen.ts` | 5 | то же | `ScreenDef` | нет |
| `.notification.ts` | 2 | `core/testing/example/todo/` | `NotificationDef` | нет |
| `.code.ts` | 8 | 7 в `core/testing/example/{todo,users}/`, 1 — `acceptance/support/liar-assigned.code.ts` | 5 классов от `ScreenCode` + `LiarAssignedCode`; 2 от `NotificationCode` | **да** — код экрана и код уведомления |
| `.view.ts` | 18 | `chat-ui/testing/example/`, `web-ui/testing/example/`, `examples/web/src/view/` — по 6 | `ScreenPresenter.for` / `PagePresenter.for` / `ExampleScreenView.for`; `NotificationPresenter.for` в `task-notes.view.ts` | вид один; экран и уведомление различает `Def`-аргумент |
| `.views.ts` | 3 | `chat-ui`, `tg-bot`, `web-ui` `/testing/example/` | `ChatViews.of`, `exampleDialogViews.over`, `PageViews.of` | нет |
| `.telegram-view.ts` | 2 | `tg-bot/testing/example/` | `ScreenPresenter.of` | вид тот же, что `.view` |
| `.arch.ts` | 3 | `chat-ui`, `web-ui` `testing/example/`, `examples/web/src/server/` | `ArchApp` | нет, совпадает с `dmg-core` |
| `.routes.ts` | 1 | `web-ui/testing/example/example-pages.routes.ts` | массив `PageRouteDef` | нет |
| `.placements.ts` | 1 | `web-ui/testing/example/` | `readonly PagePlacement[]` | нет |
| `.wire.ts` | 1 | `web-ui/testing/example/example-subject.wire.ts` | `{ toWire, revive }` | нет |
| `.schema.ts` | 2 | `tg-bot/src/{bot-api,updates}/` | valibot-схемы | нет |
| `.rule.ts` | 43 | `core/src/graph/rules` 27, `chat-ui` 3, `tg-bot` 6, `web-ui` 7 | `GraphRule` | нет |
| `.rule.types.ts` | 1 | `chat-ui/src/graph/rules/example-limits.rule.types.ts` | типы | решение 9 |
| `.const.ts` | 46 | везде | константы | нет |
| `.types.ts` | 121 | везде | типы | нет |
| `*-fixture.ts` | 5 | `core/testing/ui-{runtime,app,graph,server}-fixture.ts`, `browser/example-web-fixture.ts` | помощники тестов, 45 импортов | с `dmg-core` (`.fixture.ts`) расходится написанием |
| `.test.ts` | 203 | везде | рядом (~120) или тема (~56) | — |
| `.rule.test.ts` | 36 | рядом с `.rule.ts` | — | — |
| `<файл>.<грань>.test.ts` | 12 | `checks/`, `examples/web/.../example-tokens.guard.test.ts`, `web-ui/testing/example/{...wire,...placements}.test.ts` | — | — |
| `.story.test.ts` | 5 | `tg-bot/testing/` | сцена канала | да (см. отклонения) |
| `.browser.test.ts` | 8 | `browser/` | Chrome, вне `bun test` | нет |

Несовпадения «файл ↔ имя экспорта» (при строгом `<Имя><Вид>Def`; в Ф4 их найдёт проверка):

- `chat-ui/testing/example/example-trimmed.app.ts:19` — `ExampleTrimmedDialogAppDef`, ожидалось `ExampleTrimmedAppDef`.
- `web-ui/testing/routed-pages.app.ts:22` — `RoutedAppDef`, ожидалось `RoutedPagesAppDef`.
- `web-ui/testing/example/example-pages.routes.ts:4` — `examplePageRoutes`, ожидалось `examplePagesRoutes`.
- `web-ui/testing/example/example-pages.views.ts:11` — `examplePageViews`, ожидалось `examplePagesViews`.
- `web-ui/testing/example/example-pages.placements.ts:9` — `exampleWindowPlacements`, ожидалось `examplePagesPlacements`.
- `task-notes.view.ts` в `chat-ui`, `web-ui`, `examples/web` — два экспорта `TaskAssignedView` и `TaskCompletedView` в файле с другим именем.
- `acceptance/support/liar-assigned.code.ts:19` — `LiarAssignedCode`, ожидалось `LiarAssignedScreenCode`.

### 2. Таблица видов и суффиксов потребителя

Рекомендованный вариант; «ВОПРОС» — до ответа Нурболата.

| Вид | Суффикс | Экспорт, база | Имя | Пример (файл → имя) |
|---|---|---|---|---|
| Набор UI | `.set.ts` | `UiSetDef` | `<Имя>SetDef`; имя набора на `Ui` | `example-ui.set.ts` → `ExampleUiSetDef` |
| UI-модуль | `.ui-module.ts` | `UiModuleDef` | `<Имя>UiModuleDef` | `todo.ui-module.ts` → `TodoUiModuleDef` |
| Приложение UI | `.ui-app.ts` (ВОПРОС 3) | `UiAppDef` | `<Имя>UiAppDef` | `example-dialog.ui-app.ts` → `ExampleDialogUiAppDef` |
| Сторис | `.story.ts` | `StoryDef` | `<Имя>StoryDef` | `plan-tasks.story.ts` → `PlanTasksStoryDef` |
| Экран | `.screen.ts` | `ScreenDef` | `<Имя>ScreenDef` | `task-list.screen.ts` → `TaskListScreenDef` |
| Код экрана | `.scode.ts` (ВОПРОС 1) | класс от `ScreenCode` | `<Имя>ScreenCode` | `task-list.scode.ts` → `TaskListScreenCode` |
| Уведомление | `.notification.ts` | `NotificationDef` | `<Имя>NotificationDef` | `task-assigned.notification.ts` → `TaskAssignedNotificationDef` |
| Код уведомления | `.ncode.ts` (ВОПРОС 1) | класс от `NotificationCode` | `<Имя>NotificationCode` | `task-assigned.ncode.ts` → `TaskAssignedNotificationCode` |
| Представление экрана или уведомления в канале | `.view.ts` (ВОПРОС 2) | `ScreenPresenter.for` / `PagePresenter.for` / `NotificationPresenter.for` | `<Имя>View` | `task-list.view.ts` → `TaskListView` |
| Представления приложения UI в канале | `.views.ts` | `ChatViews.of` / `PageViews.of` | `<имя>Views` | `example-dialog.views.ts` → `exampleDialogViews` |
| Маршруты страничного канала | `.routes.ts` | массив `PageRouteDef` | `<имя>Routes` | `example-pages.routes.ts` → `examplePagesRoutes` |
| Размещения областей | `.placements.ts` | `readonly PagePlacement[]` | `<имя>Placements` | `example-window.placements.ts` → `exampleWindowPlacements` |
| Привязка субъекта к проводу | `.wire.ts` | `{ toWire, revive }` | `<имя>Wire` | `example-subject.wire.ts` → `exampleSubjectWire` |
| Сборка для `arch:check` | `.arch.ts` | `ArchApp` | `<Имя>Arch` | `example-dialog.arch.ts` → `ExampleDialogArch` |

Подстановки по ответам:

| Вопрос | Ответ | Что менять |
|---|---|---|
| 1 | B | `.scode` → `.screen-code`, `.ncode` → `.notification-code` в каркасе и `D-UI-110` |
| 1 | C | `.scode`, `.ncode` → `.code`; строки «Код экрана» и «Код уведомления» слить, в `D-UI-110` — оговорка «один суффикс, два вида, вид по базе» |
| 2 | раздельно | `.view` → `.sview` (экран) и `.nview` (уведомление) |
| 3 | `.ui-set` | `.set` → `.ui-set`; id и снимки поменяются |

### 3. Деревья

Набор UI (образец — `packages/core/testing/example`, в проекте — отдельный пакет набора):

```
<набор>/
  index.ts                     вход пакета набора
  <набор>-codes.ts             реестр загрузчиков кода (`CodeLoaders.of(set, [CodeLoader.screen(...)])`)
  <набор>.set.ts               UiSetDef — состав UI-модулей поверх AppDef домена; имя набора на `Ui`
  <m>/                         папка UI-модуля, имя папки = `name` модуля
    <m>.ui-module.ts           UiModuleDef — экраны, сторис, уведомления модуля
    <имя>.screen.ts            ScreenDef
    <имя>.scode.ts             код экрана; рядом с <имя>.screen.ts, пара по имени
    <имя>.story.ts             StoryDef
    <имя>.notification.ts      NotificationDef
    <имя>.ncode.ts             код уведомления; рядом с <имя>.notification.ts
    <файл>.test.ts             тест рядом со своим файлом (`<имя>.scode.test.ts`)
    <файл>.types.ts, .const.ts типы и константы файла
    <помощник>.ts              класс-помощник без вида (example-tasks.ts, task-note.ts)
```

Пакет канала (`chat-ui`, `tg-bot`, `web-ui`; входы `dmg-ui/<канал>` и `dmg-ui/<канал>/testing`):

```
packages/<канал>/
  src/                              вход dmg-ui/<канал>; каталоги по ответственности
    <тема>/<файл>.ts                один класс на файл; <файл>.types.ts, <файл>.const.ts, <файл>.test.ts рядом
    graph/rules/<имя>.rule.ts       реализация GraphRule, id правила в классе, тест <имя>.rule.test.ts
    index.ts
  testing/                          вход dmg-ui/<канал>/testing
    index.ts
    <порт>/memory-<порт>.ts         подставные порты (`Memory*`)
    example/                        привязка учебного набора к каналу
      <имя>.ui-app.ts               UiAppDef канала
      <имя>.views.ts                набор представлений канала
      <имя>.view.ts                 представление экрана или уведомления (пара по имени с манифестом набора)
      <имя>.arch.ts                 ArchApp: граф + правила канала
      <имя>.routes.ts, .placements.ts, .wire.ts    только страничный канал
      __snapshots__/                снимки превью
    <тема>-story.test.ts            сквозной сценарий канала на подставном порте
examples/<канал>/                    запускаемый пример (не поставляется)
acceptance/                          приёмка на двух каналах
browser/                             `*.browser.test.ts`, `bun run browser`, вне `bun test`
checks/                              проверки репо, не поставляются
```

Место тестов и фикстур:
- Тест — рядом, форма — решение 12. Снимки — `__snapshots__/` рядом с тестом.
- Фикстуры ядра: публичные — вход `dmg-ui/testing/fixtures` (D-UI-34, D-UI-69); внутренние — `packages/core/testing/ui-*.fixture.ts`.
- Подставные порты — `Memory*` в `testing/` канала.
- Учебные данные — `example-tasks.ts` в папке модуля.

### 4. Разовые суффиксы и переименования (список работ для Ф4–Ф5)

Закрепить в `naming.md`:

| Суффикс | Назначение | Решение |
|---|---|---|
| `.rule.ts` | реализация графового правила | закрепить; `example-limits.rule.types.ts` → `example-limits.types.ts` (Ф5) |
| `.const.ts` | экспортируемые константы файла | закрепить, дополнение к §4 `dmg-core` |
| `.routes.ts`, `.placements.ts`, `.wire.ts` | привязки страничного канала | закрепить; имена по решению 7 |
| `.arch.ts` | `ArchApp` | закрепить, совпадает |
| `.browser.test.ts` | сценарии в Chrome | закрепить |
| `<файл>.<грань>.test.ts`, включая `.guard.test.ts` | грань теста файла | закрепить (отклонение от плана) |

**Ф4 — учебный набор ядра** (`packages/core/testing/example`, `acceptance`):
- `.code.ts` → `.scode.ts` (5) и `.ncode.ts` (2): `assigned-tasks`, `main-menu`, `task-card`, `task-list`, `user-card`; `task-assigned`, `task-completed`.
- `acceptance/support/liar-assigned.code.ts` → `liar-assigned.scode.ts`, `LiarAssignedCode` → `LiarAssignedScreenCode`.
- `import('./todo/*.code')` в `example-codes.ts` (7 строк, 24–65).
- Тесты кода без своего файла (5) → `.scode.test.ts`.
- Документы: `docs/guides/frontend-tasks.md` (блоки `// из:` — `task-list.code.ts` ×2, `assigned-tasks.code.ts`; `GuideTaskChecker` требует точных путей), `docs/guides/story-screen-notification.md` (`task-card.code.ts`, `task-assigned.code.ts`, `./x.code'` на строке 107), `docs/decisions.md` (пути старых решений не правятся — `D-UI-110` уточняет).

**Ф5 — каналы и примеры**:
- `.app.ts` → `.ui-app.ts` (5) с константами: `ExampleDialogAppDef` → `ExampleDialogUiAppDef`; `ExampleWindowedAppDef` → `ExampleWindowedUiAppDef`; `ExamplePagesAppDef` → `ExamplePagesUiAppDef`; `ExampleTrimmedDialogAppDef` → `ExampleTrimmedUiAppDef`; `RoutedAppDef` → `RoutedPagesUiAppDef` (не экспортируется). Публичные экспорты `dmg-ui/chat-ui/testing` (`index.ts:6,9,10`) и `dmg-ui/web-ui/testing` (`index.ts:6`) ломаются — в «что сломано в 0.5.0».
- `examplePageViews` → `examplePagesViews`, `examplePageRoutes` → `examplePagesRoutes` (экспорт `web-ui/testing/index.ts`; в «что сломано»). `example-pages.placements.ts` → `example-window.placements.ts`.
- `task-notes.view.ts` (3 места) → `task-assigned.view.ts` + `task-completed.view.ts`.
- `.telegram-view.ts` (2) → `.view.ts`, константы без `Telegram`.
- `bot-api.schema.ts` → `bot-api-schema.ts`, `telegram-update.schema.ts` → `telegram-update-schema.ts`.
- `*.story.test.ts` (5) → `*-story.test.ts`. Ссылки в `docs/guides/frontend-tasks.md` (≈12, в том числе «Проверено:» для `GuideTaskChecker`), `docs/guides/telegram.md` (3), `docs/guides/channel-package.md` (2).
- `ui-{runtime,app,graph,server}-fixture.ts` и `browser/example-web-fixture.ts` → `.fixture.ts`: 45 импортов.

**Превью для школы** (Ф7): `open-school-bot.app.ts` → `.ui-app.ts`, `OpenSchoolBotAppDef` → `OpenSchoolBotUiAppDef`; `.code.ts` (4) и `.code.test.ts` (4) → `.scode`; `.set`, `.ui-module`, `.view`, `.views`, `.test-kit` остаются.

### 5. Таблица сверки `dmg-ui` ↔ `dmg-core`

| Пункт `dmg-core` | `dmg-ui` сейчас | Вердикт |
|---|---|---|
| §1 сокращения (Ar, Uc, Er, Dcs, Dqs…) | виды — слова; у кода сокращённые суффиксы `.scode`/`.ncode` | дополнение: виды UI — в таблице `naming.md` пакета |
| §1 «в тексте заглавными, в коде как слово» | классов с тремя заглавными подряд нет | совпадает |
| §2–§3 пара «контракт ↔ реализация» по одному пути (MAN-10) | пара по имени: `<имя>.screen.ts` набора ↔ `<имя>.view.ts` канала (разные пакеты) | дополнение; проверка пары между пакетами — Ф4 |
| §4 kebab-case файлов | совпадает | совпадает |
| §4 тест рядом `<file>.test.ts` | ~120 рядом, ~56 — тема, 12 — грань | совпадает с практикой `dmg-core`; форма правила — решение 12 |
| §4 `<file>.types.ts` | 121 файл; исключение `.rule.types.ts` | устранить в `dmg-ui` (Ф5) |
| §4 PascalCase, Def `<Имя><Вид>Def` | 7 несовпадений (раздел 1) | устранить в `dmg-ui` (Ф4–Ф5) |
| §4 `AppDef` — файл `.app.ts` | `UiAppDef` в `.app.ts` | устранить в `dmg-ui` — `.ui-app.ts` |
| §4 группы `<Агрегат>Events/Errors/Rules` | коллекции `.views/.routes/.placements` — camelCase-значения | дополнение |
| §4 константы UPPER_SNAKE | `.const.ts` в 46 файлах | дополнение |
| §4 `private`/`protected`, без `#private` | совпадает (CODE-02 — плагин `biome.json:54`) | совпадает |
| §4 `undefined`, не `null` | 24 `null` — на границах чужих типов | совпадает |
| §5 генератор | генератора видов UI нет | не расхождение: форма — раздел 6 |
| CODE-01 «test + review» (`FileChecker`, MAN-10) | проверка суффикс ↔ вид ↔ имя ↔ место теста — Ф4 | `dmg-ui` лучше → `DEBT-4` в Ф4 (раздел 8) |
| `.fixture.ts` / TST-07 | `ui-*-fixture.ts` | устранить в `dmg-ui` (Ф5) |
| `.<грань>.test.ts` в `dmg-core` не описан | описан в `naming.md` `dmg-ui` | дополнение; фиксация — вопрос 4 |

«Устранено» ставится в Ф7 по выполнению Ф4–Ф5.

### 6. Форма для генератора (ФР-7)

- В таблице видов — колонки для планировщика: суффикс, экспорт и базовый класс, имя из `<имя>`, папка, парные файлы (`.screen` → `.scode` + тест), **точка регистрации** (поле родителя), образец.
- Точки регистрации (места правки по маркерам трека `gen`): `UiModuleDef.screens` / `.stories` / `.notifications`; `UiSetDef.modules`; `UiAppDef.stories` / `.notifications` / `.entries`; `CodeLoaders.of(set, [...])`; `ChatViews.of` / `PageViews.of` в `.views.ts`.
- Образец каждого вида — одна минимальная запись в учебном наборе. Маркеры `// gen:…` не ставятся (трек `gen`/`sync`).
- В `conductor/roadmap/dmg-gen-sync-ext.md`, раздел 3, пункт «Состав видов `dmg-ui`»: «Соглашения видов UI (суффикс, `Def`, папка, парные файлы, точка регистрации, образец) — таблица видов в `docs/reference/naming.md` пакета `dmg-ui`; шаблоны снимаются с неё и с учебного набора».

### 7. Каркас `docs/reference/naming.md`

```markdown
# Структура и именование UI

**Назначение:** как раскладывать и называть файлы UI: набор UI, UI-модуль, сторис, экран, уведомление, код, приложение UI, представления канала, пакет канала. Общие правила кода и имён — те же, что в `dmg-core` (`node_modules/dmg-core/docs/reference/naming.md` §4, правило CODE-01): kebab-case файлов, суффикс вида, тест рядом, `<файл>.types.ts`, PascalCase, `undefined`, `private`. Здесь — только то, что добавляет UI. Образец — учебный набор `packages/core/testing/example` и привязки каналов `packages/{chat-ui,tg-bot,web-ui}/testing/example`.

---

## 1. Виды и суффиксы

Файл — `<имя>.<вид>.ts`: `<имя>` — kebab-case (`task-list`), `name` манифеста — camelCase от него (`taskList`), класс — PascalCase имени и вида (`TaskListScreenDef`). Один суффикс — один вид. Приставка `ui-` — только там, где голое слово занято манифестом домена: `.module` (`ModuleDef`) и `.app` (`AppDef`) принадлежат `dmg-core`, поэтому UI-модуль — `.ui-module`, приложение UI — `.ui-app`.

[таблица раздела 2 брифа + колонки «папка», «парные файлы», «точка регистрации» (раздел 6)]

Код экрана и уведомления лежит рядом с манифестом, пара по имени: `task-list.screen.ts` + `task-list.scode.ts`. Представление в канале связано с манифестом тем же `<имя>`.

## 2. Набор UI

[дерево набора из раздела 3]

## 3. Пакет канала

[дерево пакета канала из раздела 3]

Канал определяет папка: представление Telegram, перекрывающее общее представление `chat-ui`, — тоже `<имя>.view.ts`, но в `packages/tg-bot/testing/example/`.

## 4. Внутренности пакета

| Суффикс | Назначение |
|---|---|
| `.rule.ts` | реализация `GraphRule`; класс `<Имя>Rule`, ID правила в классе, тест `<имя>.rule.test.ts`; не путать с `.rules.ts` домена |
| `.const.ts` | экспортируемые константы файла рядом с классом; пара `.types.ts` |
| `-schema.ts` | схемы valibot внешнего провода (файл назван по содержимому) |
| `.fixture.ts` | помощник тестов внутри пакета (как в `dmg-core`, TST-07) |
| `.browser.test.ts` | сценарий в Chrome; `bun run browser`, `bun test` его пропускает |
| `<файл>.<грань>.test.ts` | грань теста файла: канал, зона, режим |

## 5. Тесты и фикстуры

[решение 12 + место фикстур и снимков из раздела 3]

## 6. Генератор

Генератора видов UI пока нет. Форма для шаблонов — таблица §1: суффикс, базовый класс, имя, папка, парные файлы, точка регистрации, образец в учебном наборе.

## 7. Отличия от `dmg-core`

Дополнения, которых `dmg-core` не описывает: суффиксы видов UI (§1), `.rule.ts`, `.const.ts`, грань теста, `.browser.test.ts`.
```

Раздел «Проверка» в Ф2 не вписывать — правило появится в Ф4.

### 8. Запись долга `dmg-core` (написать в Ф4, коммит в `dmg-core` отдельно)

Формат `debt.md` — allowlist по коду, проверка `DebtChecker` (`src/arch/debt-checker.ts:204–247`). Номер — `DEBT-4`, шапку править тем же коммитом.

```
### DEBT-4: проверка файлов не сверяет суффикс ↔ вид манифеста ↔ имя и место теста
- **Место:** `src/arch/file-checker.ts` — `FileChecker` проверяет пары «контракт ↔ реализация» (MAN-10), входы модуля (ARC-04), фейки (TST-07); суффикс файла, имя Def (`<Имя><Вид>Def`) и тест рядом со своим файлом не проверяются
- **Признак:** `^export class FileChecker\b`
- **Причина:** CODE-01 («структура и имена по naming.md») проверяет ревью и пары MAN-10; файл с неверным суффиксом или Def с именем не `<Имя><Вид>Def` проходят `arch:check`. Пакет `dmg-ui` проверяет это тестом и покрывает больше случаев
- **Триггер:** второй потребитель включает проверку имён из `dmg-ui` или трек `gen`/`sync` описывает виды в общем формате
- **Критерий снятия:** `ArchChecker` падает на подложенных нарушениях (неверный суффикс, имя Def ≠ `<Имя><Вид>Def`, тест вне каталога своего файла), зелёный на пакете; по тесту на каждый случай
```

### 9. Запись `D-UI-110` (`docs/decisions.md`, после D-UI-109)

```
**D-UI-110. Соглашения об именах и раскладке UI: суффикс — вид манифеста, класс — `<Имя><Вид>Def`, дерево набора UI и пакета канала.** Дополняет D-UI-1 и опирается на CODE-01 и `naming.md` §4 `dmg-core`. Документ — [Структура и именование UI](./reference/naming.md). *Что решено.* Файл `<имя>.<вид>.ts`, один суффикс — один вид: `.set`, `.ui-module`, `.ui-app`, `.story`, `.screen`, `.scode`, `.notification`, `.ncode`, `.view`, `.views`; приставка `ui-` — только там, где голое слово занято манифестом домена (`.module`, `.app`). `name` манифеста — camelCase от `<имя>`, класс — PascalCase имени и вида. Разовые суффиксы пакета закреплены с назначением (`.rule.ts`, `.const.ts`, `.browser.test.ts`, грань теста) или заменены общими (`-schema.ts`, `.fixture.ts`, `-story.test.ts`, `.view.ts`). *Почему:* по файлу видно вид без чтения кода; те же правила, что у `dmg-core`, — один словарь для обоих пакетов; суффикс и имя — основа для проверки и для шаблонов генератора. *Отвергнуто:* составные суффиксы `.screen-code` и `.notification-code` — длинные при частом виде; один `.code` для кода экрана и уведомления — суффикс означал бы два вида; приставка `ui-` у всех видов — у набора менялось бы `name` и id узлов графа; `.app` для приложения UI — тот же суффикс у `AppDef` домена. *Переиграть:* суффикс кода экрана или уведомления — скриптом переименования, места покажет проверка имён; приставка — то же.
```

### 10. Ссылки

- `llms.txt`, раздел «Правила», перед «Каталог правил»: `- [Структура и именование UI](docs/reference/naming.md): суффиксы видов UI (набор, UI-модуль, приложение UI, сторис, экран, код, уведомление, представления канала), дерево набора UI и пакета канала, место тестов и фикстур, внутренние суффиксы пакета`.
- `README.md`: строка в таблицу «Документы» (около строки 79) перед «Каталог правил»; предложение после «Шесть видов Def…» (строка 26): «Как называть и раскладывать файлы — [Структура и именование UI](docs/reference/naming.md).»
- `docs/guides/story-screen-notification.md`: в «Назначение» — «Имена и раскладка файлов — [naming.md](../reference/naming.md).»
- `docs/guides/channel-package.md`: одно предложение со ссылкой в разделе про привязку примера к каналу.
- Тесты, которые среагируют:
  - `checks/docs-links.test.ts` — `REQUIRED` (строки 11–24) дополнить `'docs/reference/naming.md'` (+1 тест);
  - `checks/track-references.test.ts` — запрещённые слова (см. находки);
  - `checks/rule-catalog.test.ts` — `D-UI-110` и ссылка — в одном коммите;
  - `guide-tasks.test.ts`, `package-manifest*.test.ts`, `readme.test.ts` — не реагируют.

## Сохраняемое поведение

- Код и снимки не меняются; `bun test`: 5462 + 1 = 5463, `bun run browser`: 38.
- u7-school: `check` и `arch:check` не меняются (правится только `conductor/roadmap`).
- Тестов в срезе нет, TST-08 к Ф2 неприменим.

## Внешние зависимости

Новых `dependsOn`, чужих контрактов и межмодульных эффектов нет. Документ ссылается на `dmg-core` путями в бэктиках. Долг: срез не гасит, не заводит; `DEBT-4` — Ф4.

## Открытые вопросы

Пачкой одним herald-вопросом; рекомендованный — первый вариант.

1. **Суффикс кода экрана и кода уведомления.** A (рек.) `.scode` / `.ncode`; B `.screen-code` / `.notification-code`; C оставить `.code` у обоих.
2. **Представления канала.** A (рек.) один `.view` для экрана и уведомления; B `.sview` / `.nview`.
3. **Подтвердить:** приложение UI — `.ui-app.ts` (`<Имя>UiAppDef`); `.set.ts` остаётся.
4. **Расхождения без кода в `dmg-core`** (`.fixture.ts`, грань теста, тесты темы, `.const.ts` не описаны в `naming.md` `dmg-core`). A (рек.) долг только по коду (`DEBT-4`, Ф4), остальное — список «что дописать в `naming.md` `dmg-core`» в `summary.md`, правка отдельным треком; B дописать в `naming.md` `dmg-core` сейчас отдельным коммитом.

## Правила (ID `rules.md`)

- **`dmg-core`:** CODE-01, CODE-04, TST-07, TST-08, MAN-10.
- **`dmg-ui`:** правил Ф2 не меняет; правило имён — Ф4 (префикс `NM`, строка в `numbering.md`).

## Критерии приёмки

1. `docs/reference/naming.md` с разделами: виды и суффиксы, набор UI, пакет канала, внутренности пакета, тесты и фикстуры, генератор, отличия от `dmg-core`.
2. Общие правила — ссылкой на §4 `dmg-core`; пересказа §4 нет.
3. Каждая строка таблицы видов — суффикс, экспорт, имя, пример; примеры существуют или перечислены в разделе 4 (Ф4/Ф5); markdown-ссылок на несуществующие файлы нет.
4. Нет слов `TrackReferenceScanner`.
5. Ссылки: `llms.txt`, README, гайд сторис, гайд канала; `D-UI-110`; строка в `REQUIRED`.
6. Ответы Нурболата отражены, пометки «до ответа» убраны.
7. У каждой строки таблицы сверки — вердикт.
8. Строка в `conductor/roadmap/dmg-gen-sync-ext.md`.
9. `git diff --stat` `dmg-ui` — только `docs/`, `llms.txt`, `README.md`, `checks/docs-links.test.ts`.
10. `bun run check` (5463 pass) и `bun run browser` (38 pass) `dmg-ui` зелёные; время `check` в пределах ±10 % от 10,49 с.
11. Ревью (`dmg-reviewer`, Opus) и аудит (`documentarian`) выполнены; `error` исправлены.

## Ответы на вопросы

herald `q_rhxggxv90f`, по таймауту (180 с) — рекомендованные: 1-A `.scode`/`.ncode`, 2-A один `.view`, 3-A `.ui-app` и `.set`, 4-A долг `dmg-core` только по коду (`DEBT-4`, Ф4), список «что дописать в `naming.md` `dmg-core`» — в `summary.md`.

## Отчёт автора (Opus) — первый проход

Изменены `docs/reference/naming.md` (новый), `docs/decisions.md` (D-UI-110), `llms.txt`, `README.md`, `docs/guides/{story-screen-notification,channel-package}.md`, `checks/docs-links.test.ts`. Гейт: `check` 5463 pass, `browser` 38 pass. Отступления (ревью признало верными): дерево набора `<набор>-ui.set.ts` (так названы реальные файлы, `example-ui.set.ts` рядом с `example-codes.ts`); точки регистрации `.set`, `.ui-app`, `.views`, `.routes`, `.placements`, `.wire`, `.arch` взяты из кода; дополнения в §1, §4, §5, §7 по решениям 3, 5, 7, 8, 9, 12. Пробел брифа: `example-pages.placements.test.ts` и `example-subject.wire.test.ts` — обычные `<файл>.test.ts`, не грань.

## Ревью (`dmg-reviewer`, Opus, `high`) и аудит (`documentarian`, Sonnet)

`error` нет; 7 warning, 9 nit (ревью), 1 medium + 3 low (аудит). Решения orchestrator (правки — второй проход автора):

- Формы теста: тема — по префиксу имени файла в каталоге; `readme.test.ts` — допустимая форма; оставшиеся несовпадения — вход Ф4.
- `src/graph/rules/` — в дереве; правила `web-ui` из `src/graph/` — перенос в Ф5.
- `PageNotePresenter.for` — в строку `.view`.
- Поставщики графа канала — во входе `<имя>.graph.ts` (D-97 `dmg-core`), строка `.graph.ts` в таблице; учебные `.arch.ts` собирают поставщиков на месте — приведение в Ф5 (решает бриф Ф5).
- Оговорка в «Назначение» о старых именах образца — **убрать в Ф5** после переноса.
- `telegram-*.story.test.ts` (аудит, medium) — уже в списке Ф5 (раздел 4).
- D-UI-110: формулировки «заменяются», «поиск по суффиксу», «класс манифеста», перечень суффиксов, «D-UI-1 и D-UI-6». Пометка «уточнено D-UI-110» у D-UI-102 — в Ф4 вместе с `liar-assigned.scode.ts`.

## Входы для Ф4–Ф5 (дополнение к разделу 4)

- **Ф4:** `docs/decisions.md` — пометка у D-UI-102 (`liar-assigned.code.ts`); тесты, не подходящие под формы §5 `naming.md` (список — отчёт автора, второй проход); кандидат в проверку имён — формы теста и путь `.rule.ts`.
- **Ф5:**
  - правила `web-ui` `src/graph/*.rule.ts` (7) → `src/graph/rules/`;
  - `.arch.ts` учебных примеров → вход графа `<имя>.graph.ts` + `.arch.ts` (D-97) — решение в брифе Ф5;
  - `examples/web`: `example-views.ts` (`exampleWebViews`) → `example-web.views.ts`; `example-placements.const.ts` (`EXAMPLE_PLACEMENTS`) → `.placements.ts`;
  - старые константы в гайдах: `docs/guides/channel-package.md:139, 151, 166, 167`, `docs/guides/story-screen-notification.md:83` (`ExampleDialogAppDef`); `docs/guides/frontend-tasks.md:157` (`example-trimmed.app.ts`); ссылки на `telegram-*.story.test.ts` — `telegram.md:81, 163, 165`, `channel-package.md:249`, `frontend-tasks.md:138, 197, 254, 278, 313, 315, 317, 321`;
  - `ui-arch.ts`, `ui-cut-scene.ts` в `packages/core/testing/` — по сути помощники тестов, решить `.fixture.ts`;
  - убрать оговорку о старых именах из «Назначение» `naming.md`.

## Отчёт автора — второй проход (правки по ревью), `dmg-ui` `5e0eb5f`

Правки 1–9 внесены в `naming.md` и D-UI-110; `check` 5463 pass, `browser` 38 pass (orchestrator). Повторное ревью не нужно: `error` не было. Отступления: `readme.test.ts` — «README своего каталога или каталога выше» (оба `examples/*/src/readme.test.ts` проверяют README на каталог выше); вход графа — ссылка на D-96 и D-97 `dmg-core`.

Сверка 265 `*.test.ts` с формами §5 (вход Ф4):
- не подходят: `packages/core/src/runtime/door-hint.test.ts` (класс в `manifest/story-doors.ts`), `packages/core/src/runtime/json-boundary.test.ts`, `packages/tg-bot/testing/telegram-{back,community,disabled,fields,help}.story.test.ts` (уже в Ф5);
- 13 проходят только как сквозной сценарий в `testing/`, `acceptance/`, `browser/`, `checks/`;
- 26 проходят формой темы с однословным префиксом, среди них пять тестов кода учебного набора (`todo/{task-list,task-card,assigned-tasks,main-menu}.test.ts`, `users/user-card.test.ts`) — однословная тема делает форму мягкой; учесть при правиле Ф4.
