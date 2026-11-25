# Бриф среза: dmg-ui / фаза 7 — учебный проект: перекладка и `NM-01`

- **Spec:**
  - ФР-7 (зоны `NM-01`), ФР-8 (перекладка, снятие проверок, дублирующих слои, `arch:check` проекта — в `check`);
  - критерий 7 (`NM-01` на проекте) и критерий 4 целиком (ARC-16 держит вход графа учебного проекта; это перешло из фазы 6).
- **План:** «Фаза 7», задачи и критерии приёмки; «Решено без вопроса» №11–№13. Модели: бриф — Opus high; тесты, `NM-01`, ревью — Opus; перекладка — migrator (flash).
- **Контракт:**
  - D-UI-121 (`docs/decisions.md:130`) — проект `single` в `packages/example/`, вход `dmg-ui/example`;
  - D-UI-119 (`:102`) — раскладка по сторис, зоны `NM-01`;
  - D-UI-120 (`:116`) — `<канал>-kit`, публичный вход канала;
  - D-UI-117 и D-UI-118 — слои и граф без реализаций.
- **Что брифы прошлых фаз передали в фазу 7:**
  - `phase-6.md`, «Что берут следующие фазы → 7»: E-01 и E-02 живут в тесте раннера; `.arch.ts` → `.graph.ts`; зона графа `chat-ui` (Т-5);
  - `phase-5.md`, «→ 7»: имена реестров и файлов; дубли V-03, P-03, E-03 из ревью.
- **Репо и база:** `~/dev/tools/dmg/dmg-ui` `4e73407`. `dmg-core` `4fb9e13` (`git+file`) не меняется: необходимость правки не найдена.
- **Базовая линия:** `check` — 5365 pass / 0 fail / 266 файлов; `browser` — 43 / 9.
- **Гейт:**
  - `bun run check` и `bun run browser` в `dmg-ui`;
  - `example:tg:probe` и `example:web` стартуют (Б-24);
  - grep старых путей (критерии приёмки);
  - `smoke` не запускается: нужен тег `#v*` `dmg-core`;
  - `example:tg` не запускается: в корне `dmg-ui` есть `.env.development`, это живой бот.

Обозначения:
- `P` = `packages/example/src/`;
- `C` = `packages/core/testing/example/`;
- `CH` = `packages/chat-ui/testing/example/`;
- `TG` = `packages/tg-bot/testing/example/`;
- `WU` = `packages/web-ui/testing/example/`;
- `TV` = `packages/web-ui/testing/text-views/`;
- `E` = `examples/`.

## Расхождения spec/plan с кодом

1. **Grep критерия плана ловит лишнее.** Шаблон `testing/example` совпадает и с импортами `dmg-core/testing/example` (домен учебного приложения `dmg-core`), а они не переезжают. Каталог `examples` после фазы не существует, `rg` по нему упадёт. Уточнённая команда — в критериях приёмки.
2. **«Раннер приёмки» плана фактически называется `dialog`.** Это оболочка беседы в памяти: три `ui-app` и сборка видов из `CH`. Сама приёмка (`acceptance/`) остаётся в корне репо: она тест репо, а не раннер. Её импорты идут только через входы (CoreImportScanner `ACCEPTANCE: entriesOnly`), и на неё ссылается «Проверено:» гайдов (`acceptance/channels-story.test.ts`).
3. **Текстовые представления web.** D-UI-121 (`decisions.md:134`) называет их «фикстурой входа `dmg-ui/web-ui/testing`». По В-1 это внутренняя фикстура тестов `web-ui`, не вход. Правка D-UI-121 на месте — шаг 3.
4. **`shared/` уже нужна.** `taskList` открывают две сторис (`finishTasks`, `planTasks`), уведомления — общие. Значит, `shared/` модуля `todo` появляется в фазе 7, а не только в фазе 8 («общий экран в `shared/` модуля»).
5. **`web-kit` и `telegram-kit` появляются в фазе 7, а не в 8.**
   - Модульные виды web (7 файлов) импортируют `ExampleScreenView`, `ExampleViews` и тексты (`E/web/src/view/view-texts.const.ts`). Это замыкание из 6 файлов (Б-9): без kit виды web не уложить в слой `fe-web` (UI-32, UI-33).
   - `TG/task-card.view.ts` берёт `EXAMPLE_MOMENT` и `_FALLBACK`/`_LABEL` из `TG/example-telegram.const.ts`, которым пользуется и проба — значит, нужен kit Телеграма.
   - Фаза 8 переносит в `web-kit` DOM-помощники (№11 «Решено без вопроса»), а не создаёт его.
6. **`ExamplePagesArch` ≡ `ExampleWebArch`.** `WU/example-pages.arch.ts` и `E/web/src/server/example-web.arch.ts` объявляют одинаковых поставщиков и слои. Остаётся один `ExampleWebArch`, тесты сливаются (Б-12).
7. **Тесты внутри слоёв проверяют слои.** `LayerChecker` обходит все `.ts` под `project`, включая `*.test.ts`. Значит, тест вида внутри `frontend/todo/chat/` не может брать вид соседнего модуля мимо `index`. Отсюда Б-14 (тесты сборок — в раннере) и пп. 8, 13.
8. **`chat-ui/src/view/chat-views.test.ts:12-18`** импортирует 7 видов примера относительным путём. После переезда это импорт из `packages/chat-ui` в `packages/example` мимо входа (PackageDirections). Виды берутся из реестров входа `dmg-ui/example` (`todoChatViews.screen(def)`); то же у `example-web-views.test.ts`.
9. **biome ARC-09.** Плагин `arc-09-no-env` (`biome.json:58-60`, `packages/*/src/**`) охватит `P`. Пробный прогон на `examples/` даёт ровно 3 ошибки:
   - `E/tg-bot/src/main.ts:15`;
   - `E/tg-bot/src/probe.ts:13`;
   - `E/web/src/server/main.ts:13`.

   code-02 — 0 ошибок. Прецедент `dmg-core` — исключение точки входа раннера (`!src/testing/example/runners/cli/main.ts`). Б-20.
10. **Переопределения кода смешаны.** `ExampleCodeOverrides` (`C/example-codes.types.ts`) охватывает оба модуля, а реестры — по модулю (фаза 5). Тип делится: `TodoCodeOverrides`, `UsersCodeOverrides`; `ExampleCodeOverrides` — их пересечение в раннерах.
11. **`packages/core/testing/task-state.ts`** — помощник данных примера (состояние задачи). Его импортируют тесты ядра и тесты `scode`. Он переезжает в описание (`todo/shared/`), а не остаётся в `dmg-ui/testing`, где по В-2 набора нет.
12. **`ExampleTelegramPreview`** (`TG/example-telegram-preview.ts`) сам вызывает `exampleCodes()`, то есть это сборка раннера. Он переезжает в `runners/tg-bot`, экспорт — из `dmg-ui/example`.
13. **Проверки репо — в том же коммите, что и перекладка.** Зоны `checks/` (CoreImportScanner, ExampleZoneScanner, BrowserGlobals, DomSink, docs-links, track-references, bot-token, tsconfig) перечисляют старые каталоги. Порядок плана «перекладка → NM-01» верен для `UiFileNames`, но перекладка каналов и снятие зон — один зелёный коммит (Б-3).
14. **В зонах CoreImportScanner только префиксы,** без сегмента `*`. Зоны `frontend/*/chat` и подобные требуют поддержки `*` (Б-17).
15. **Пути в шести гайдах правятся в фазе 7, а не в 9b.** Блоки `// из:` проверяет `guide-tasks`, ссылки — `docs-links`, поэтому их правит вызов, который переносит файл. В 9b остаётся API и проза.
16. **Снимки Bun пересоздаются молча.** Недостающий `.snap` создаётся заново, и тест зелёный. `__snapshots__/*.snap` переносятся `git mv` вместе с тестом, имя снимка — по новому имени теста. Критерий: новых `.snap` нет, все переименования — 100% (`git diff -M --stat`).
17. **`ExampleZoneScanner.staysInZone`** (home — два сегмента) дублирует PackageDirections (выход из пакета) и слои (выход из места). Его снимаем, остальное остаётся (Б-18).
18. **Сборки названы `.views`.** `example-dialog.views.ts`, `example-telegram.views.ts`, `example-web.views.ts` — сборки раннера, а не реестры модуля. ФР-7 перечисляет виды оболочки: `.ui-app`, `.graph`, `.arch`, `.routes`, `.placements`, `.wire`; `.views` в оболочке нет. Сборки переименовываются в файл без вида по имени функции (Б-11).
19. **У Телеграма нет `ArchApp`.** Граф Телеграма — сцена `telegramScene` (D-UI-67). Свой `.graph.ts` раннеру `tg-bot` не нужен. Слои `fe-telegram` и `telegram-kit` проверяют `ArchApp` `dialog` и `web`: все каналы объявлены в общих местах (Б-10).
20. **README web устарел.** Абзац «Раскладка каталога» в `E/web/README.md` описывает `src/{client,common,server,view}`. Переписывается в шаге 3 (текст — в Б-22).
21. **`ArchApp` проекта не один, а два** (`dialog`, `web`) с общими местами. Один граф сломал бы тесты состава поставщиков:
    - `page-graph-provider.test.ts:357` ждёт `['dmg-core','dmg-ui','dmg-ui-pages']`;
    - `chat-graph-provider.test` берёт `ExampleDialogArch.providers`.

## Границы

**Трогаем (`dmg-ui`):**
- `packages/example/` (новый);
- `packages/{core,chat-ui,tg-bot,web-ui}/testing/` — уходят `example/` и `task-state.ts`, обновляются входы `index.ts`, новый `web-ui/testing/text-views/`;
- тесты `packages/*/src/**` — только импорты;
- `examples/` удаляется целиком;
- `acceptance/`, `browser/` — импорты;
- `checks/`;
- конфиги: `package.json`, `tsconfig.json`, `biome.json`, `scripts/consumer-smoke.sh`;
- документы — только пути и ссылки, плюс строки `rules.md`, D-UI-119, D-UI-121, `debt.md`, `naming.md` §7.

**Не трогаем:**
- код (не тесты) `packages/*/src/**`, кроме `packages/core/testing/ui-file-names.ts` и его типов;
- `dmg-core`;
- прозу `naming.md` §1–§6 и §8, концепт и гайды по существу (фаза 9);
- состав учебного проекта (второй раздел, `public.ts`, `TaskLines` → `logic` — фаза 8).

**Запреты:**
- `dmg-ui/example` в коде (не тестах) `packages/*/src`;
- `dmg-ui/example` внутри `packages/example` — там импорты только относительные;
- глушение линтера, кроме Б-20 с ID в комментарии `biome.json`.

**Долг:**
- `DEBT-UI-42` меняет место (`debt.md:177`, `:179`);
- пути в `DEBT-UI-13` (`:44`), `DEBT-UI-29` (`:107`), `DEBT-UI-58` (`:232`), строки `:183`, `:212`, `:217`, `:222`, `:237` — замена по таблице;
- новый долг не ожидается (следующий — `DEBT-UI-61`).

**Документы:** `dmg-core` срез не правит. В `dmg-ui` нет `docs:impact` и `docs/index.md`, вход документации — `llms.txt` и `README.md`. Состав правок — раздел «Документы».

## Решения брифа

**Б-1. Итоговая раскладка `packages/example/`** (форма `single`, без `package.json`, D-UI-121):

```
packages/example/
  index.ts                         вход dmg-ui/example (Б-5)
  src/
    platform/ui/                   слой ui (описание)
      index.ts  example-ui.set.ts  example-subject.ts(+test)
      todo/todo.ui-module.ts
      todo/shared/                 example-tasks, task-state, task-list.screen,
                                   task-assigned.notification, task-completed.notification
      todo/plan-tasks/plan-tasks.story.ts
      todo/finish-tasks/           finish-tasks.story, task-card.screen
      todo/follow-assigned/        follow-assigned.story, assigned-tasks.screen
      todo/start-work/             start-work.story, main-menu.screen
      users/users.ui-module.ts
      users/view-user/             view-user.story, user-card.screen
    frontend/
      todo/logic/                  fe-logic: index, todo-codes(.types), shared/ finish-tasks/
                                   follow-assigned/ start-work/ (scode, ncode, task-note, тесты)
      users/logic/                 index, users-codes(.types), view-user/
      todo/chat/  users/chat/      fe-chat: index, <m>-chat.views, виды по папкам сторис
      todo/telegram/               fe-telegram: index, todo-telegram.views, shared/, finish-tasks/
      todo/web/   users/web/       fe-web: index, <m>-web.views, 7 видов
      telegram-kit/                example-moment.const.ts
      web-kit/                     6 файлов замыкания видов web
    runners/                       место runners
      example-codes.ts(.types)     сборка кода обоих модулей
      example-arch.const.ts        общие места и каналы двух ArchApp
      dialog/                      беседа в памяти: 3 ui-app, .graph, .arch(+test), сборка видов
      tg-bot/                      бот Telegram и проба (бывший examples/tg-bot)
      web/                         сервер, клиент DOM, view, сборка видов web (бывший examples/web)
```

Текстовая фикстура web — `packages/web-ui/testing/text-views/`; во вход `dmg-ui/web-ui/testing` её имена не идут.

**Б-2. Направление «тестовый код пакетов → `example`»** (D-UI-121):
- `PackageDirections`: строка `example` → `['core','chat-ui','tg-bot','web-ui']` (пример видит все пакеты);
- `core`, `chat-ui`, `tg-bot`, `web-ui` → `example` только из `testing/` и `*.test.ts`.

Первым делом, по TDD — шаг 0.

**Б-3. Два вызова migrator и три коммита:**
- A — вызов 1: описание, `logic`, `example-codes`; зелёный `check`;
- B — вызов 2 + шаг 3: каналы, раннеры, text-views, проверки репо, TST-08; зелёные `check` и `browser`;
- C — `NM-01` (шаги 4–5).

Перекладка (A, B) и `NM-01` (C) — разные коммиты, как требует план.

**Б-4. Мост между A и B.**
- В `packages/core/testing/index.ts` — временный реэкспорт имён примера из `dmg-ui/example`, включая `exampleCodes`. Его снимает вызов 2.
- В `checks/repo-file-names.test.ts` — временный `LAYOUT`: `sets: []`, `packages/example` — в `others` и `tests`. Его заменяет шаг 5.
- Если `bun test checks` после вызова 1 краснеет только из-за зон, которые не знают `packages/example/`, допустима временная зона `packages/example/` с белым списком прежней `EXAMPLE` в CoreImportScanner. Её снимает шаг 3. Другой красный — эскалация.

**Б-5. Вход `dmg-ui/example`** (`packages/example/index.ts`, `exports["./example"] = "./packages/example/index.ts"`):
- описание: всё, что экспортировал `C/index.ts` (без `exampleCodes`), плюс `taskState`, `taskRow`, `LIST_START`, `OWNER`, `TASK_PAGE_SIZE`;
- код: `todoCodes`, `usersCodes`, 7 классов кода, `exampleCodes`, `ExampleCodeOverrides`;
- каналы: `todoChatViews`, `usersChatViews`;
- раннеры: `ExampleDialogArch`, 3 `ui-app`, `exampleDialogViews`, `exampleTelegramViews`, `ExampleTelegramPreview`, `ExampleWebArch` (бывший `ExamplePagesArch`), `ExamplePagesUiAppDef`, `examplePagesRoutes`, `exampleSubjectWire`, `exampleWindowPlacements`.

Вызов 1 даёт описание, код и `exampleCodes`; вызов 2 — остальное.

**Б-6. Новые составы входов `testing`:**
- `dmg-ui/testing`: `ExamplePreview`, `MemoryUiObserver`, `UiFileNames` (+ `UiNamesLayout`);
- `dmg-ui/chat-ui/testing`: `ChatExamples`, `ExampleLimits`, `MemoryMessenger`;
- `dmg-ui/tg-bot/testing`: `MemoryBotApi`, `TestUpdates`;
- `dmg-ui/web-ui/testing`: `ManualPageClock`, `MemoryPageHistory`.

`dmg-ui/testing/fixtures` (девять имён) не меняется: `RuntimeKit` (`ui-runtime.fixture.ts`) берёт `exampleCodes` из `dmg-ui/example`. Тесты `scode` в примере берут `RuntimeKit` из `dmg-ui/testing/fixtures`. Цикла загрузки нет: код (не тесты) примера `dmg-ui/testing/fixtures` не импортирует.

**Б-7. Импорты внутри проекта — только относительные.**
- Имена описания — через `<rel>/platform/ui` (`index.ts`).
- Реестры модулей из раннеров — через каталог модуля (`../frontend/todo/logic` → `index.ts`; UI-34, UI-32).
- База Телеграма — `../chat/todo-chat.views`: тот же модуль, база канала.
- `index.ts` каталога канала экспортирует реестр модуля; `index.ts` `logic` — реестр и переопределения.

**Б-8. Каналы.**
- `chat`.
- `telegram` с `base: 'chat'`: виды только `todo` (`task-list`, `task-card`, `accented-output`), остальное — база.
- `web` — DOM; модульные виды — в `frontend/<m>/web/`, сборка и DOM-помощники — в `runners/web/`.
- `todo/chat/shared/task-lines.ts` остаётся в канале до фазы 8 (DEBT-UI-13).

**Б-9. Kit.**
- `frontend/web-kit/`: `example-screen-view.ts(.types)`, `example-views.ts(.types)`, `region-model.types.ts`, `view-texts.const.ts`. Это ровно замыкание импортов семи модульных видов web; остальные 30+ файлов `E/web/src/view/` — раннер (`runners/web/view/`), их переносит фаза 8 (№11).
- `frontend/telegram-kit/example-moment.const.ts`: `EXAMPLE_MOMENT`, `EXAMPLE_MOMENT_FALLBACK`, `EXAMPLE_MOMENT_LABEL` — вынос из `TG/example-telegram.const.ts`.
- `EXAMPLE_CHAT` и `EXAMPLE_CONTEXT` остаются в `runners/tg-bot/example-telegram.const.ts`: ими пользуется только превью.

**Б-10. Два `ArchApp` и общие места.** Файл `runners/example-arch.const.ts`:
- `EXAMPLE_CHANNELS = [{name:'chat'},{name:'telegram',base:'chat'},{name:'web'}]`;
- `EXAMPLE_PLACES = { project: <packages/example>, runners: [<P/runners>], layers }` — 9 ключей: `ui`, `fe-app`, `fe-logic`, `fe-chat`, `chat-kit`, `fe-telegram`, `telegram-kit`, `fe-web`, `web-kit`; шаблоны `{m}` — по Б-1.

`UiGraphProvider` обоих графов получает `channels: EXAMPLE_CHANNELS`. Каналы влияют только на `UiLayers` (`packages/core/src/graph/ui-graph-provider.ts:31`), граф от них не меняется. Поэтому оба `ArchApp` проверяют все слои. Места `chat-kit` и `fe-app` пусты: каталогов нет, это не нарушение.

**Б-11. Вход графа и ARC-16** (образец `dmg-core` — `src/testing/example/example.{graph,arch}.ts`).
- `runners/dialog/example-dialog.graph.ts` — `ExampleDialogGraph: GraphApp = { def, providers }` и `export default`. Поставщики переезжают сюда из `example-dialog.arch.ts`.
- `runners/web/example-web.graph.ts` — то же для web.
- `.arch.ts` = `{ ...<Graph>, ...EXAMPLE_PLACES, graphEntry: join(import.meta.dir, '<имя>.graph.ts') }`.
- Замыкание `.graph.ts` — описание, `ui-app`, маршруты и входы пакетов; виды и код в нём запрещены (`unit-checker.ts:186-212`, ось `implementation` у `fe-logic`/`fe-<канал>`/kit).

Сборки видов:
- `example-dialog.views.ts` → `example-dialog-views.ts`;
- `example-telegram.views.ts` → `example-telegram-views.ts`;
- `example-web.views.ts` → `example-web-views.ts`.

Вид `.views` — только у реестра модуля в корне канала.

**Б-12. Слияние arch-тестов web.**
- `WU/example-pages.arch.ts` удаляется.
- Из `WU/example-pages.arch.test.ts` в `runners/web/example-web.arch.test.ts` переходят 3 уникальных теста: `:29` «нет узлов приложения диалога», `:41` «вход menu — экран mainMenu…», `:48` «маршрут /menu… PG-06 молчит».
- `:15` и `:25` удаляются: они дублируют `example-web.arch.test.ts:11` и `:21`.
- Внутри `example-web.arch.test.ts` и `example-dialog.arch.test.ts:19` пара «код 0» / «ArchChecker не находит нарушений» сливается в один тест, если первый проверяет пустой список (автор решает по тексту, TST-08).

**Б-13. Acceptance остаётся в корне репо.** Импорты — `dmg-ui/example`, `dmg-ui/*/testing`. `acceptance/support/liar-assigned.scode.ts` — подмена кода для приёмки: `others` в NM-01, импорт описания — через `dmg-ui/example`.

**Б-14. Тесты сборок (E-01, E-02) — в раннерах.**
- `example-dialog-views.test.ts` (бывший `CH/example-dialog.views.test.ts`; там снимки и CH-01 через `ExampleLimits`);
- `example-telegram-views.test.ts`;
- `runners/web/example-web-views.test.ts` (бывший `E/web/src/view/example-views.test.ts`, 632 строки: импорты видов — через реестры `todoWebViews`/`usersWebViews` из каталогов модулей).

Тест вида модуля, если появится, — рядом с видом и только со своим модулем.

**Б-15. `tsconfig`.**
- Корневой `tsconfig.json`: `include` → `["packages","checks","acceptance","browser"]`, `exclude` → `["packages/example/src/runners/web/client"]`.
- `packages/example/src/runners/web/tsconfig.json`: `extends: "../../../../../tsconfig.json"`, `lib: ESNext, DOM`, `include: ["client","view","common"]`, `exclude: []`.
- `package.json` `tslint`: `tsc --noEmit && tsc --noEmit -p packages/example/src/runners/web/tsconfig.json`.
- `checks/tsconfig.test.ts` — новые пути.

**Б-16. Скрипты.**
- `example:tg` → `bun packages/example/src/runners/tg-bot/main.ts`;
- `example:tg:probe` → `bun packages/example/src/runners/tg-bot/probe.ts`;
- `example:web` → `bun packages/example/src/runners/web/server/main.ts`.

`scripts/consumer-smoke.sh` — строка импорта `dmg-ui/example` (тест сверки с `exports` уже есть, `checks/package-manifest.test.ts`).

**Б-17. CoreImportScanner.**
- Сегмент `*` в `include` зоны (один сегмент пути, по TDD).
- Новые зоны с белыми списками npm, по прежней зоне-источнику:
  - описание `P/platform/ui/` ← `EXAMPLE`;
  - `P/frontend/*/logic/` ← `EXAMPLE`;
  - `P/frontend/*/chat/` и `chat-kit` ← `CHAT_UI_TESTING` (часть примера);
  - `P/frontend/*/telegram/` и `telegram-kit` ← `TG_BOT_TESTING`;
  - `P/frontend/*/web/` и `web-kit` ← `WEB_EXAMPLE/view` с запретами браузера;
  - `P/runners/web/{client,server,common,view,testing}` ← соответствующие `WEB_EXAMPLE/*`, с теми же запретами: `client` без `server` и `testing`, `server` без `client`, `common` — только себя;
  - `P/runners/{dialog,tg-bot}` и корень `runners` ← зоны раннеров;
  - зона графа `chat-ui` (`packages/chat-ui/src/graph/`, Т-5 фазы 6).
- `dmg-ui/example` — в allowed зон `TG_BOT_TESTING`, `WEB_UI_TESTING`, `CHAT_UI_TESTING`.
- `BROWSER.allowedPaths` → `[BROWSER, P/runners/web/server]`.
- Обход репо (`core-import-scanner.test.ts:339-340`) — без `examples`.
- Тесты старых зон (`core-import-scanner.example.test.ts`, `.example-web.test.ts`) переписываются на новые зоны. Строковые фикстуры со старыми путями — `core-import-scanner.chat-ui.test.ts:34`, `:57`, `:158`, `:172`, `.web-ui.test.ts:286`, `:296`, `.layout.test.ts`.

**Б-18. Проверки репо — что снимается и что остаётся:**

| Проверка | Снимается | Где покрыто | Остаётся |
|---|---|---|---|
| `PackageDirections` | — | — | + строка `example`, направление TEST_ONLY (Б-2) |
| `PackageManifest.entries` | — | — | ключ `./example`; новый `checks/package-manifest.example.test.ts` (состав входа); составы входов `testing` по Б-6 (`package-manifest.web-ui.test.ts:208`, `:213` и др.) |
| `CoreImportScanner` | межзонные запреты внутри примера, повторяющие слои (`fe-logic` ↔ каналы, канал ↔ чужой модуль) — только относительные части (№12) | `LayerChecker` (UI-28…UI-34) в `example-*.arch.test.ts` | белые списки npm, запреты браузера, `client`/`server` web, `entriesOnly` приёмки |
| `ExampleZoneScanner` | `staysInZone` (выход относительным путём) | PackageDirections (выход из пакета) и слои (выход из места) | абсолютный путь, `grammy` только в `ADAPTER_DIR`, `ADAPTER_CLIENTS` (`main.ts`, `probe.ts`); `ZONES` → `packages/example`, `ADAPTER_DIR` → `packages/example/src/runners/tg-bot/` |
| `BrowserGlobals` | — | — | `BROWSER_ALLOWED` → `P/runners/web/client/`; зоны `['packages/']` |
| `DomSink` | — | — | `ZONES` → `['packages/example/src/runners/web/', 'packages/example/src/frontend/', 'packages/web-ui/src/client/']` |
| `docs-links` | — | — | `REQUIRED` — новые пути; обход без `examples` |
| `guide-tasks` | — | — | `// из:` — новые пути (вызовы 1, 2) |
| `track-references`, `bot-token-scanner`, `channel-decision-scanner` | — | — | каталоги без `examples`; пути в фикстурах `channel-decision-scanner.test.ts:85-95` — по таблице |

**Б-19. Тесты `scode`.** `ui-runtime.fixture` → `dmg-ui/testing/fixtures`. Тест `main-menu.scode.test.ts:56` «примеры показываются готовым видом» удаляется: дубль снимка `mainMenu start` в `example-dialog-views.test.ts`.

**Б-20. biome.** В блок `arc-09-no-env` (`biome.json:58-60`) добавить:
- `!packages/example/src/runners/tg-bot/main.ts`;
- `!packages/example/src/runners/tg-bot/probe.ts`;
- `!packages/example/src/runners/web/server/main.ts`.

Это точки входа раннеров, окружение читают по месту (ARC-09). Код-02 не меняется.

**Б-21. `UiNamesLayout` (шаг 5)** — заменяет `{sets, channels, others, tests}`:

```ts
type UiNamesLayout = {
  ui: string;                    // корень описания
  logic: string;                 // шаблон с {m}
  channels: readonly string[];   // шаблоны с {m}
  kits?: readonly string[];
  shells?: readonly string[];    // оболочки (раннеры)
  others?: readonly string[];
  tests?: readonly string[];
};
```

Простые типы, без `Parameters<typeof …>` и вычисляемых ключей. Слова каналов в `packages/core/src` запрещены (ChannelWordScanner, D-100), поэтому `UiFileNames` остаётся в `packages/core/testing/` и каналы не называет: `channels` — пути.

Строгий корень модуля: в `<ui>/<m>/` — только `<m>.ui-module.ts` и его тесты.

LAYOUT репо:
- `ui: 'packages/example/src/platform/ui'`;
- `logic: 'packages/example/src/frontend/{m}/logic'`;
- `channels: [chat, telegram, web]` — шаблоны `frontend/{m}/<канал>`;
- `kits: ['…/frontend/telegram-kit', '…/frontend/web-kit']` — только существующие: пустая зона — нарушение;
- `shells: ['packages/example/src/runners']`;
- `others: acceptance, browser, checks, packages/{core,chat-ui,tg-bot,web-ui}/{src,testing}`;
- `tests: ['packages','acceptance','checks','browser']`.

**Б-22. Тексты для документов `dmg-ui`** — без ссылок на трек, spec и фазы (`track-references`).
- README web, «Раскладка каталога»: «Раннер `web` учебного проекта: `client/` — DOM-клиент, `server/` — сервер страниц, `common/` — общие константы, `view/` — DOM-помощники раннера, в корне — оболочка (`example-pages.ui-app`, маршруты, раскладки, сборка видов). Модульные виды — `frontend/<m>/web/`, общие — `frontend/web-kit/` (D-UI-120, D-UI-121).»
- D-UI-121, п. «Текстовые представления web»: «внутренняя фикстура тестов `web-ui` (`packages/web-ui/testing/text-views/`, снимки и приёмка), не вход и не канал проекта (DEBT-UI-42)».
- D-UI-119: перечень полей `UiNamesLayout` сверить с Б-21 («Что сломано», п. 2, `decisions.md:112`).

**Б-23. TST-08** — раздел «Судьба тестов».

**Б-24. Запуск примеров в гейте.**
- `bun run example:tg:probe` без `chat_id` → код 1, строка использования или окружения; без `Cannot find module` и ошибки импорта. Bun читает `.env.development`, но проба завершается до вызовов API.
- `EXAMPLE_WEB_PORT=<свободный> EXAMPLE_WEB_DATA=$(mktemp -d) timeout 20 bun run example:web` → строка `Готов:`.

**Б-25. Номера.** Новые ID в фазе не ожидаются. Если понадобятся, следующие свободные:
- `D-UI-122`;
- `DEBT-UI-61`;
- `UI-38` (`UI-35…37` заняты фазой 8);
- `NM-02`;
- `GR-UI-08`.

## Шаги

0. **Автор пакета (Opus): `PackageDirections`** по Б-2. Сначала red: импорт `dmg-ui/example` из кода `packages/core/src` — нарушение, из `*.test.ts` и `testing/` — нет, из `packages/example` в `core` — нет. Затем таблица. Коммит вместе с A.
1. **Вызов 1, migrator flash: набор ядра и реестры модулей.**
   - `git mv` по таблице «Вызов 1»;
   - правки `mv*`;
   - новые файлы 1–5 и вход (Б-5, часть 1);
   - 39 потребителей (список ниже): имена примера — `dmg-ui/example`, `taskState` — оттуда же;
   - мост Б-4;
   - `exports["./example"]`, `consumer-smoke.sh`, ключи в `package-manifest.test.ts`;
   - пути ядра в документах (раздел «Документы», ч. 1);
   - Б-19.

   Гейт — `bun run check` зелёный → коммит A.
2. **Вызов 2, migrator flash: привязки каналов и раннеры.**
   - `git mv` по таблицам 2a–2c, правки `mv*`, `split`, `merge`, `del`;
   - новые файлы 6–14;
   - 61 потребитель (без `checks/`);
   - снятие моста Б-4 (кроме временного `LAYOUT`);
   - конфиги Б-15, Б-16, Б-20;
   - `browser/example-web.fixture.ts:2-3`;
   - документы, ч. 2.

   Правила замены импортов:
   - R1 — имена примера, раннеров и реестров → `dmg-ui/example`;
   - R2 — тесты `packages/web-ui/src/**`: `examplePagesViews` из `'../../testing'` → `'../../testing/text-views/example-pages.views'` (`page-renderer.test.ts`, `page-text-presenter.test.ts`, `app-page-views.test.ts`, `page-client.test.ts`, `page-text.test.ts`);
   - R3 — `web-ui/testing/*.test.ts` → `./text-views/…`;
   - R4 — `chat-views.test.ts:12-18`, `example-web-views.test.ts`: виды — из реестров (`todoChatViews.screen(TaskListScreenDef)` и т. п.);
   - R5 — `client-bundle*.test.ts`: `ROOT` `'../../../..'` → `'../../../../../..'`, строки путей и `FORBIDDEN_SEGMENTS` — по таблице, виртуальный вход — `import { exampleCodes } from '../example-codes'` от `P/runners/web/`;
   - R6 — `readme.test.ts` (оба): `ROOT` от нового места.

   Гейт: `lint`, `tslint`, `bun test packages acceptance` зелёные. `bun test checks` может быть красным только в проверках таблицы Б-18. Без коммита — дальше шаг 3.
3. **Автор пакета (Opus): проверки репо и TST-08.**
   - Б-17, Б-18 (сначала red на `*` и новых зонах);
   - составы входов (Б-6), `checks/package-manifest.example.test.ts`;
   - TST-08 по разделу «Судьба тестов»;
   - D-UI-121, D-UI-119 (Б-22);
   - `rules.md` «Проверки репо» (`:186-195`): новые зоны CoreImportScanner, DomSink (`:190`), ExampleZone (`:192`);
   - README web.

   Гейт — `bun run check` и `bun run browser` → коммит B.
4. **dmg-test-designer (Opus): red-тесты `UiFileNames`** (раздел «Тесты») и тест ARC-16 на реальном проекте.
5. **Автор пакета (Opus): `UiFileNames` по Б-21.**
   - LAYOUT в `checks/repo-file-names.test.ts`;
   - `naming.md` §7: таблица полей, пример потребителя, абзац `:175`;
   - строка NM-01 (`rules.md:127`) и ограничения (`:172-174`).

   Гейт — `check` → коммит C.
6. **dmg-reviewer (Opus):**
   - `git diff -M` A..C;
   - чек-лист «путь ↔ таблица» (каждая строка таблицы — переименование или удаление в diff, `mv` — 100%);
   - нет новых `.snap`;
   - критерии приёмки.

## Таблица путей

Помета `[mv*]` — перенос с правкой содержимого; `[split]`, `[merge]`, `[del]` — по Б-9 и Б-12. Без пометы — чистый `git mv` (импорты внутри правятся по Б-7, содержимое кроме импортов не меняется). Глобы: `C/**`, `CH/**`, `TG/**`, `WU/**`, `E/**`, `packages/core/testing/task-state.ts` — 225 файлов, все в таблице. Каталоги `C`, `CH`, `TG`, `WU`, `E` после фазы не существуют.

### Вызов 1 (37 файлов)

```
C:index.ts → P:platform/ui/index.ts  [mv*: без exampleCodes и ExampleCodeOverrides; + taskState]
C:example-ui.set.ts → P:platform/ui/example-ui.set.ts
C:example-subject.ts → P:platform/ui/example-subject.ts
C:example-subject.test.ts → P:platform/ui/example-subject.test.ts
C:todo/todo.ui-module.ts → P:platform/ui/todo/todo.ui-module.ts
C:todo/example-tasks.ts → P:platform/ui/todo/shared/example-tasks.ts
packages/core/testing/task-state.ts → P:platform/ui/todo/shared/task-state.ts
C:todo/task-list.screen.ts → P:platform/ui/todo/shared/task-list.screen.ts
C:todo/task-assigned.notification.ts → P:platform/ui/todo/shared/task-assigned.notification.ts
C:todo/task-completed.notification.ts → P:platform/ui/todo/shared/task-completed.notification.ts
C:todo/plan-tasks.story.ts → P:platform/ui/todo/plan-tasks/plan-tasks.story.ts
C:todo/finish-tasks.story.ts → P:platform/ui/todo/finish-tasks/finish-tasks.story.ts
C:todo/task-card.screen.ts → P:platform/ui/todo/finish-tasks/task-card.screen.ts
C:todo/follow-assigned.story.ts → P:platform/ui/todo/follow-assigned/follow-assigned.story.ts
C:todo/assigned-tasks.screen.ts → P:platform/ui/todo/follow-assigned/assigned-tasks.screen.ts
C:todo/start-work.story.ts → P:platform/ui/todo/start-work/start-work.story.ts
C:todo/main-menu.screen.ts → P:platform/ui/todo/start-work/main-menu.screen.ts
C:users/users.ui-module.ts → P:platform/ui/users/users.ui-module.ts
C:users/view-user.story.ts → P:platform/ui/users/view-user/view-user.story.ts
C:users/user-card.screen.ts → P:platform/ui/users/view-user/user-card.screen.ts
C:todo/todo-codes.ts → P:frontend/todo/logic/todo-codes.ts  [mv*: описание через ../../../platform/ui; TodoCodeOverrides → todo-codes.types.ts]
C:todo/task-list.scode.ts → P:frontend/todo/logic/shared/task-list.scode.ts
C:todo/task-list.scode.test.ts → P:frontend/todo/logic/shared/task-list.scode.test.ts
C:todo/task-assigned.ncode.ts → P:frontend/todo/logic/shared/task-assigned.ncode.ts
C:todo/task-completed.ncode.ts → P:frontend/todo/logic/shared/task-completed.ncode.ts
C:todo/task-note.ts → P:frontend/todo/logic/shared/task-note.ts
C:todo/task-card.scode.ts → P:frontend/todo/logic/finish-tasks/task-card.scode.ts
C:todo/task-card.scode.test.ts → P:frontend/todo/logic/finish-tasks/task-card.scode.test.ts
C:todo/assigned-tasks.scode.ts → P:frontend/todo/logic/follow-assigned/assigned-tasks.scode.ts
C:todo/assigned-tasks.scode.test.ts → P:frontend/todo/logic/follow-assigned/assigned-tasks.scode.test.ts
C:todo/main-menu.scode.ts → P:frontend/todo/logic/start-work/main-menu.scode.ts
C:todo/main-menu.scode.test.ts → P:frontend/todo/logic/start-work/main-menu.scode.test.ts  [mv*: −тест :56 (Б-19)]
C:users/users-codes.ts → P:frontend/users/logic/users-codes.ts  [mv*: как todo-codes; UsersCodeOverrides → users-codes.types.ts]
C:users/user-card.scode.ts → P:frontend/users/logic/view-user/user-card.scode.ts
C:users/user-card.scode.test.ts → P:frontend/users/logic/view-user/user-card.scode.test.ts
C:example-codes.ts → P:runners/example-codes.ts  [mv*: todoCodes + usersCodes из ../frontend/<m>/logic]
C:example-codes.types.ts → P:runners/example-codes.types.ts  [mv*: ExampleCodeOverrides = TodoCodeOverrides & UsersCodeOverrides]
```

**Новые файлы вызова 1:**
1. `packages/example/index.ts` (Б-5, ч. 1);
2. `P/frontend/todo/logic/index.ts`;
3. `P/frontend/todo/logic/todo-codes.types.ts`;
4. `P/frontend/users/logic/index.ts`;
5. `P/frontend/users/logic/users-codes.types.ts`.

**Потребители вызова 1 (39), правятся на месте:**
- `packages/core/src/address/`: `address-codec.test.ts`, `ui-ids.test.ts`;
- `packages/core/src/graph/`: `rules/sensitive-examples.rule.test.ts`, `rules/unsupported-field-kind.rule.test.ts`, `ui-graph-provider.test.ts`, `ui-layers.test.ts`, `ui-layers.units.test.ts`, `ui-rules.test.ts`;
- `packages/core/src/manifest/`: `exit-targets`, `notification-def`, `refresh-on`, `screen-def`, `screen-exit`, `story-def`, `story-tree`, `ui-app-def`, `ui-module-def`, `ui-set-def` (`.test.ts`);
- `packages/core/src/runtime/`: `app-code-loaders`, `code-loaders`, `instance-records`, `screen-help`, `screen-instance.refresh`, `screen-instance`, `screen-preview`, `screen-runtime.door-hint`, `screen-runtime.json`, `screen-runtime`, `screen-unit` (`.test.ts`);
- `packages/core/src/screen/`: `availability.test.ts`, `screen-logic.test.ts`;
- `packages/core/src/server/`: `api-app-dispatch`, `module-api-dispatch`, `uc-routes`, `ui-notifier`, `ui-session` (`.test.ts`);
- `packages/core/testing/`: `index.ts` (мост Б-4), `ui-app.fixture.ts`, `ui-runtime.fixture.ts`.

Плюс на месте:
- `package.json` (`exports`);
- `scripts/consumer-smoke.sh`;
- `checks/package-manifest.test.ts`;
- `checks/repo-file-names.test.ts` (Б-4);
- документы, ч. 1.

### Вызов 2a — каналы `chat` (10)

```
CH:todo-chat.views.ts → P:frontend/todo/chat/todo-chat.views.ts
CH:task-list.view.ts → P:frontend/todo/chat/shared/task-list.view.ts
CH:task-assigned.view.ts → P:frontend/todo/chat/shared/task-assigned.view.ts
CH:task-completed.view.ts → P:frontend/todo/chat/shared/task-completed.view.ts
CH:task-lines.ts → P:frontend/todo/chat/shared/task-lines.ts
CH:task-card.view.ts → P:frontend/todo/chat/finish-tasks/task-card.view.ts
CH:assigned-tasks.view.ts → P:frontend/todo/chat/follow-assigned/assigned-tasks.view.ts
CH:main-menu.view.ts → P:frontend/todo/chat/start-work/main-menu.view.ts
CH:users-chat.views.ts → P:frontend/users/chat/users-chat.views.ts
CH:user-card.view.ts → P:frontend/users/chat/view-user/user-card.view.ts
```

### Вызов 2b — `dialog`, `telegram`, text-views, оболочка web (39)

```
CH:example-dialog.ui-app.ts → P:runners/dialog/example-dialog.ui-app.ts
CH:example-trimmed.ui-app.ts → P:runners/dialog/example-trimmed.ui-app.ts
CH:example-windowed.ui-app.ts → P:runners/dialog/example-windowed.ui-app.ts
CH:example-dialog.arch.ts → P:runners/dialog/example-dialog.arch.ts  [mv*: Б-10, Б-11; MemoryMessenger из dmg-ui/chat-ui/testing]
CH:example-dialog.arch.test.ts → P:runners/dialog/example-dialog.arch.test.ts
CH:example-dialog.views.ts → P:runners/dialog/example-dialog-views.ts  [mv*: реестры из ../../frontend/<m>/chat]
CH:example-dialog.views.test.ts → P:runners/dialog/example-dialog-views.test.ts
CH:__snapshots__/example-dialog.views.test.ts.snap → P:runners/dialog/__snapshots__/example-dialog-views.test.ts.snap
TG:todo-telegram.views.ts → P:frontend/todo/telegram/todo-telegram.views.ts
TG:task-list.view.ts → P:frontend/todo/telegram/shared/task-list.view.ts
TG:accented-output.ts → P:frontend/todo/telegram/shared/accented-output.ts
TG:task-card.view.ts → P:frontend/todo/telegram/finish-tasks/task-card.view.ts
TG:example-telegram.const.ts → P:runners/tg-bot/example-telegram.const.ts  [split: EXAMPLE_MOMENT* → frontend/telegram-kit/example-moment.const.ts]
TG:example-telegram.views.ts → P:runners/tg-bot/example-telegram-views.ts  [mv*: реестры из каталогов модулей]
TG:example-telegram.views.test.ts → P:runners/tg-bot/example-telegram-views.test.ts
TG:example-telegram-preview.ts → P:runners/tg-bot/example-telegram-preview.ts
TG:example-telegram-preview.test.ts → P:runners/tg-bot/example-telegram-preview.test.ts
TG:__snapshots__/example-telegram-preview.test.ts.snap → P:runners/tg-bot/__snapshots__/example-telegram-preview.test.ts.snap
WU:todo-pages.views.ts → TV:todo-pages.views.ts
WU:users-pages.views.ts → TV:users-pages.views.ts
WU:example-pages.views.ts → TV:example-pages.views.ts
WU:example-pages.views.test.ts → TV:example-pages.views.test.ts
WU:__snapshots__/example-pages.views.test.ts.snap → TV:__snapshots__/example-pages.views.test.ts.snap
WU:task-list.view.ts → TV:task-list.view.ts
WU:task-card.view.ts → TV:task-card.view.ts
WU:assigned-tasks.view.ts → TV:assigned-tasks.view.ts
WU:main-menu.view.ts → TV:main-menu.view.ts
WU:task-assigned.view.ts → TV:task-assigned.view.ts
WU:task-completed.view.ts → TV:task-completed.view.ts
WU:user-card.view.ts → TV:user-card.view.ts
WU:task-lines.ts → TV:task-lines.ts
WU:example-pages.ui-app.ts → P:runners/web/example-pages.ui-app.ts
WU:example-pages.routes.ts → P:runners/web/example-pages.routes.ts
WU:example-subject.wire.ts → P:runners/web/example-subject.wire.ts
WU:example-subject.wire.test.ts → P:runners/web/example-subject.wire.test.ts
WU:example-window.placements.ts → P:runners/web/example-window.placements.ts
WU:example-window.placements.test.ts → P:runners/web/example-window.placements.test.ts
WU:example-pages.arch.ts → —  [del: Б-12]
WU:example-pages.arch.test.ts → P:runners/web/example-web.arch.test.ts  [merge: Б-12]
```

### Вызов 2c — раннеры `tg-bot`, `web` и виды web (139)

```
E:tg-bot/.env.example → P:runners/tg-bot/.env.example
E:tg-bot/README.md → P:runners/tg-bot/README.md  [mv*: пути и команды]
E:tg-bot/src/{example-bot.const,example-bot.test,example-bot,example-bot.types,
  example-env.const,example-env.test,example-env,example-env.types,
  example-people.test,example-people,example-probe.const,example-probe.test,
  example-probe,example-probe.types,fake-bot-api-server,fake-bot-api-server.types,
  grammy-bot-api.test,grammy-bot-api,grammy-polling.test,grammy-polling,
  grammy-polling.types,main,probe,tracing-bot-api.test,tracing-bot-api,
  tracing-bot-api.types}.ts → P:runners/tg-bot/<то же имя>.ts          (26)
E:tg-bot/src/readme.test.ts → P:runners/tg-bot/readme.test.ts  [mv*: ROOT, R6]
E:web/src/client/{app.css,body-dom.ts,body-dom.types.ts,client-texts.const.ts,
  dialog-dom.ts,dom-element.const.ts,dom-element.ts,dom-element.types.ts,
  drag-dom.ts,example-page.ts,example-page.types.ts,focus-keeper.ts,inbox-dom.ts,
  main.ts,page-layout.ts,region-dom.ts,region-dom.types.ts} → P:runners/web/client/<то же>   (17)
E:web/src/common/{example-people.const,example-people.types,example-web.const,
  example-web.types}.ts → P:runners/web/common/<то же>                 (4)
E:web/src/server/{client-bundle.const,client-bundle.domain.test,client-bundle.test,
  client-bundle,client-bundle.types,delayed-dispatch.test,delayed-dispatch,
  delayed-dispatch.types,example-data-dir.const,example-data-dir.test,example-data-dir,
  example-env.const,example-env.test,example-env,example-env.types,example-tokens.const,
  example-tokens.guard.test,example-tokens.test,example-tokens,example-web-pages.test,
  example-web-server.const,example-web-server.test,example-web-server,
  example-web-server.types,example-web-story.test,example-web.const,example-web.test,
  example-web,example-web.types,main,page-shell.const,page-shell.test,page-shell,
  page-shell.types}.ts → P:runners/web/server/<то же>                  (34; client-bundle*.test — R5)
E:web/src/server/example-web.arch.ts → P:runners/web/example-web.arch.ts  [mv*: Б-10, Б-11]
E:web/src/server/example-web.arch.test.ts → P:runners/web/example-web.arch.test.ts  [mv*: + merge Б-12]
E:web/src/testing/example-world.ts → P:runners/web/testing/example-world.ts
E:web/src/readme.test.ts → P:runners/web/readme.test.ts  [mv*: R6]
E:web/README.md → P:runners/web/README.md  [mv*: пути, «Раскладка каталога» (Б-22)]
E:web/.env.example → P:runners/web/.env.example
E:web/tsconfig.json → P:runners/web/tsconfig.json  [mv*: Б-15]
E:web/src/view/{app-example-views.ts,body-freeze.ts,control-ids.test.ts,control-ids.ts,
  drag-payload.test.ts,drag-payload.ts,drag-payload.types.ts,example-gestures.test.ts,
  example-gestures.ts,example-gestures.types.ts,example-step-place.test.ts,
  example-step-place.ts,expected.ts,form-drafts.test.ts,form-drafts.ts,
  form-drafts.types.ts,help-lines.test.ts,help-lines.ts,hotkey-press.test.ts,
  hotkey-press.ts,hotkey-press.types.ts,inbox-model.ts,inbox-model.types.ts,
  link-click.test.ts,link-click.ts,link-click.types.ts,region-controls.test.ts,
  region-controls.ts,region-frame.test.ts,region-frame.ts} → P:runners/web/view/<то же>   (30)
E:web/src/view/example-web.placements.ts → P:runners/web/example-web.placements.ts
E:web/src/view/example-web.views.ts → P:runners/web/example-web-views.ts  [mv*: реестры из ../../frontend/<m>/web]
E:web/src/view/example-views.test.ts → P:runners/web/example-web-views.test.ts  [mv*: R4, Б-14]
E:web/src/view/example-screen-view.ts → P:frontend/web-kit/example-screen-view.ts
E:web/src/view/example-screen-view.types.ts → P:frontend/web-kit/example-screen-view.types.ts
E:web/src/view/example-views.ts → P:frontend/web-kit/example-views.ts
E:web/src/view/example-views.types.ts → P:frontend/web-kit/example-views.types.ts
E:web/src/view/region-model.types.ts → P:frontend/web-kit/region-model.types.ts
E:web/src/view/view-texts.const.ts → P:frontend/web-kit/view-texts.const.ts
E:web/src/view/todo-web.views.ts → P:frontend/todo/web/todo-web.views.ts
E:web/src/view/task-list.view.ts → P:frontend/todo/web/shared/task-list.view.ts
E:web/src/view/task-assigned.view.ts → P:frontend/todo/web/shared/task-assigned.view.ts
E:web/src/view/task-completed.view.ts → P:frontend/todo/web/shared/task-completed.view.ts
E:web/src/view/task-card.view.ts → P:frontend/todo/web/finish-tasks/task-card.view.ts
E:web/src/view/assigned-tasks.view.ts → P:frontend/todo/web/follow-assigned/assigned-tasks.view.ts
E:web/src/view/main-menu.view.ts → P:frontend/todo/web/start-work/main-menu.view.ts
E:web/src/view/users-web.views.ts → P:frontend/users/web/users-web.views.ts
E:web/src/view/user-card.view.ts → P:frontend/users/web/view-user/user-card.view.ts
```

`region-frame.ts` (раннер) импортирует `exampleWebViews` и `ExamplePagesUiAppDef` — относительными путями в `runners/web/`.

**Новые файлы вызова 2:**
6. `P/frontend/todo/chat/index.ts`;
7. `P/frontend/users/chat/index.ts`;
8. `P/frontend/todo/telegram/index.ts`;
9. `P/frontend/telegram-kit/example-moment.const.ts` (split);
10. `P/frontend/todo/web/index.ts`;
11. `P/frontend/users/web/index.ts`;
12. `P/runners/example-arch.const.ts`;
13. `P/runners/dialog/example-dialog.graph.ts`;
14. `P/runners/web/example-web.graph.ts`.

В шаге 3 — ещё `checks/package-manifest.example.test.ts`.

**Потребители вызова 2 (61), правятся на месте:**
- `acceptance/`: `channels-story.test.ts`, `support/acceptance-world.ts`, `support/liar-assigned.scode.ts`, `support/page-tab.ts`;
- `browser/`: `example-web.fixture.ts` (`:2-3` → `../packages/example/src/runners/web/server/…`), `example-web-help.browser.test.ts`;
- `packages/chat-ui/src/`: `community/communities.test.ts`, `community/community-manifest.test.ts`, `conversation/conversation-notices.test.ts`, `conversation/conversation-show.test.ts`, `conversation/conversations.test.ts`, `graph/chat-graph-provider.test.ts`, `graph/rules/community-capabilities.rule.test.ts`, `graph/rules/entry-point.rule.test.ts`, `view/app-chat-views.test.ts`, `view/chat-views.test.ts` (R4);
- `packages/chat-ui/testing/`: `conversation-story.test.ts`, `index.ts` (Б-6), `limits/chat-examples.test.ts`, `limits/example-limits.test.ts`;
- `packages/core/testing/index.ts` (снятие моста);
- `packages/tg-bot/src/`: `entries/telegram-menu.test.ts`, `messenger/telegram-messenger.test.ts`, `updates/telegram-updates.test.ts`;
- `packages/tg-bot/testing/`: `index.ts` (Б-6), `telegram-back-story`, `telegram-community-story`, `telegram-disabled-story`, `telegram-fields-story`, `telegram-help-story`, `telegram-story` (`.test.ts`), `telegram-graph-scene.ts`;
- `packages/web-ui/src/client/`: `page-client.assembly`, `page-client-back`, `page-client-step`, `page-client`, `page-history-async`, `page-history-record`, `page-history`, `page-overlay`, `page-placements`, `page-step-key`, `page-text` (`.test.ts`);
- `packages/web-ui/src/graph/`: `page-graph-provider.rules`, `page-graph-provider`, `page-graph-provider.url-rules` (`.test.ts`);
- `packages/web-ui/src/server/`: `page-host.assembly`, `page-host-subject`, `page-host` (`.test.ts`);
- `packages/web-ui/src/url/`: `page-layout-urls.test.ts`, `page-urls.test.ts`;
- `packages/web-ui/src/view/`: `app-page-views`, `page-form-model`, `page-renderer`, `page-text-presenter`, `page-views` (`.test.ts`);
- `packages/web-ui/testing/`: `index.ts` (Б-6), `page-refusals-story.test.ts`, `page-socket-story.test.ts`, `page-story.test.ts`, `routed-pages.ui-app.ts`.

Плюс на месте:
- `package.json` (скрипты, `tslint`);
- `tsconfig.json`;
- `biome.json`;
- документы, ч. 2.

`checks/` (шаг 3):
- `core-import-scanner{,.chat-ui,.example,.example-web,.web-ui,.layout}.test.ts`, `core-import-scanner.ts`;
- `example-zone-scanner{,.test}.ts`, `browser-globals{,.test}.ts`, `dom-sink-scanner{,.test}.ts`;
- `docs-links.test.ts`, `track-references.test.ts`, `bot-token-scanner.test.ts`, `channel-decision-scanner.test.ts`, `tsconfig.test.ts`;
- `package-manifest*.test.ts`, `repo-file-names.test.ts`.

## Тесты (`describe` и имена — по-русски)

**`UiFileNames`, шаг 4.** Виртуальные файлы `{path,text}`, корень `src/`, раскладка по Б-21.

Принимает:
1. учебный проект целиком — читается с диска в тесте репо, а не в юните;
2. экран двух сторис в `shared/`;
3. уведомление в `shared/` и в папке сторис — место уведомления не проверяется;
4. импорт экрана через `index` — место не выводится, нарушения нет (ограничение);
5. форму monorepo с `src`.

Ловит в описании:
6. экран одной сторис в `shared/` (критерий 7);
7. экран, импортированный сторис другой папки и лежащий в папке не той сторис;
8. экран двух сторис не в `shared/`;
9. экран или уведомление в корне модуля (критерий 7);
10. любой файл в корне модуля, кроме `<m>.ui-module.ts` и его тестов (Б-21);
11. папку глубже одного уровня (критерий 7);
12. `.story` не в своей папке или в `shared/`;
13. `.scode` или `.ncode` в описании (критерий 7);
14. вид канала или оболочки в описании.

Ловит в `logic`:
15. `.scode` без пары `.screen` по тому же относительному пути (зеркало, критерий 7);
16. `.scode` в корне `logic`;
17. виды описания в `logic`;
18. глубину.

Ловит в канале:
19. `.view` без пары по пути (критерий 7);
20. `.views` не в корне канала.

Ловит в остальных зонах:
21. kit: виды UI (экран, сторис, `scode`, `view` модуля) — нарушение;
22. оболочка: только виды оболочки (`.ui-app`, `.graph`, `.arch`, `.routes`, `.placements`, `.wire`), прочие файлы без вида не флагируются;
23. `{m}` в `logic` или канале без модуля описания;
24. пустая зона — каждая из `ui`, `logic`, `channels`, `kits`, `shells`.

Место экрана выводится по относительным импортам `.story` из текста, без диска. Псевдонимы и реэкспорты не разрешаются (ФР-7).

**ARC-16 на проекте (шаг 4):**
- `ArchChecker(ExampleDialogArch)` и `(ExampleWebArch)` без нарушений (в `example-*.arch.test.ts`);
- копия `ArchApp` с `graphEntry` на сборку видов (`example-dialog-views.ts`) → ARC-16 «вход графа … доходит до реализации». Это критерий 4.

**`PackageDirections` (шаг 0) и `CoreImportScanner` `*` (шаг 3)** — red до правки.

## Судьба тестов (TST-08)

| Тест | Судьба | Что защищал → где покрыто |
|---|---|---|
| `main-menu.scode.test.ts:56` «примеры показываются готовым видом» | удалить (вызов 1) | вид примера `start` → снимок `mainMenu start` в `example-dialog-views.test.ts` |
| `example-pages.arch.test.ts:15`, `:25` | удалить (вызов 2) | код 0 и пустые нарушения `ExampleWebArch` → `example-web.arch.test.ts:11`, `:21` (тот же граф, расхождение 6) |
| `example-pages.arch.test.ts:29`, `:41`, `:48` | влить в `example-web.arch.test.ts` | — |
| пара «код 0» / «нет нарушений» в `example-web.arch.test.ts` и `example-dialog.arch.test.ts:19` | слить в один, если первый проверяет пустой список | — |
| V-03: `chat-views.test.ts:97`, `:109`, `:117`, `:127` | удалить (шаг 3) | реестр отдаёт вид экрана → L-02/L-03 `code-loaders.test.ts:113`, `:121`, `:129` и тест-связка реестра; `:168`, `:174` (over/part) — оставить |
| P-03: `page-views.test.ts:67`, `:79` | удалить (шаг 3) | то же → те же тесты |
| E-03: `example-views.test.ts:107`, `:123` (в `example-web-views.test.ts`) | удалить (шаг 3) | то же |
| E-01 (`example-views.test.ts:85`), E-02 (`example-telegram-views.test.ts`) | оставить в раннере | полнота сборки на реальном наборе; проверить, что тест не вырожден (падает на сборке без вида) |
| тесты старых зон `core-import-scanner.example{,-web}.test.ts` | переписать на новые зоны; снятые части (Б-18) удалить | межзонные запреты внутри примера → `LayerChecker` в `example-*.arch.test.ts` |
| `example-zone-scanner.test.ts`, тесты `staysInZone` | удалить | → PackageDirections, слои |

Ожидаемое число тестов:
- вызов 1: −1;
- вызов 2: −2;
- шаг 3: около −8…−20 (V-03/P-03/E-03 — −8, зоны — по факту) плюс новые тесты шагов 0 и 3;
- шаг 4: + около 25;
- файлов: −1 (`example-pages.arch.test.ts`) + новые тестовые файлы.

Рост без нового поведения объясняется в отчёте.

## Сохраняемое поведение

- **Все снимки без изменений содержимого:**
  - `example-dialog-views.test.ts.snap` (переименование вслед за тестом);
  - `example-telegram-preview.test.ts.snap`;
  - `TV/__snapshots__/example-pages.views.test.ts.snap`.

  Новых `.snap` нет.
- **Граф:** `page-graph-provider.test.ts:357` — `['dmg-core','dmg-ui','dmg-ui-pages']`; `chat-graph-provider.test` — `ExampleDialogArch.providers` с теми же поставщиками.
- **CH-01:** лимиты примеров — `ExampleLimits` в `example-dialog-views.test.ts`.
- **Тексты, кнопки, исходы сторис, приёмка на двух каналах, браузер 43/9:** без изменений.
- **Запускаемые примеры:** те же переменные окружения (`EXAMPLE_WEB_PORT`, `EXAMPLE_WEB_DATA`, токен бота), те же сообщения запуска.
- **Тесты, закрепляющие состав:**
  - `checks/package-manifest*.test.ts` (составы входов: `.web-ui.test.ts:208`, `:213` и др.) — меняются по Б-6, это ожидаемо;
  - `scripts/consumer-smoke.sh` против `exports`;
  - `checks/tsconfig.test.ts`;
  - `docs-links.test.ts` `REQUIRED`.

## Внешние зависимости

- `dmg-core` `4fb9e13`:
  - `ArchApp`, `GraphApp`, `ArchChecker`, `UnitChecker` ARC-16(б) (`src/arch/unit-checker.ts:186-212`);
  - места слоёв (`src/arch/layer-map.ts:288-299` — ключи `layers` только объявленных слоёв);
  - `ExampleAppDef` из `dmg-core/testing`;
  - домен примера `dmg-core/testing/example` — не трогаем.
- `dmg-ui`: `UiLayers` (`packages/core/src/graph/ui-layers.ts`), `UiGraphProvider`, `ChatGraphProvider`, `PageGraphProvider`, `MemoryMessenger`, `ExampleLimits`.
- **u7-school** (по тегу, вне фазы):
  - `scripts/ui-file-names.test.ts` использует `UiFileNames({sets, channels})` и сломается на новом `UiNamesLayout` при подъёме тега — правка в треке подъёма (D-UI-119, «Что сломано», п. 2);
  - `ExamplePreview`, `MemoryUiObserver`, `MemoryBotApi`, `TestUpdates` во входах остаются.

## Правила (ID)

- `NM-01`;
- `UI-28…UI-34` (слои фронта);
- `UI-06` (полнота);
- `CH-01`;
- `ARC-13`, `ARC-16` (`dmg-core`);
- `ARC-09` (Б-20);
- `CODE-02`, `CODE-04`;
- `TST-05`, `TST-08`;
- D-100 (`ChannelWordScanner`);
- D-UI-119, D-UI-120, D-UI-121.

## Документы

Пути и ссылки правятся вызовом, который переносит файл (расхождение 15).

**Ч. 1 (вызов 1, пути ядра):**
- `docs/guides/frontend-tasks.md`:
  - `:9` (ссылка), `:17` (README);
  - `// из:` на `:30`, `:40`, `:50`, `:74`, `:85`, `:125`, `:149`, `:183`, `:231`, `:265`;
- `docs/guides/story-screen-notification.md:103`, `:105`, `:107`;
- `docs/reference/naming.md:3`, `:39` (ссылки на `../../packages/core/testing/example/` → `../../packages/example/src/platform/ui/`);
- `llms.txt:16`, `:17`, `:34` (по таблице);
- `README.md:5`, `:66`, `:103`, `:105` (по таблице).

**Ч. 2 (вызов 2):**
- `frontend-tasks.md` `// из:` `:157` (`example-trimmed.ui-app`), `:208` (`example-window.placements`);
- `docs/guides/telegram.md:30`, `:167`;
- `docs/guides/web-channel.md:57`, `:100`, `:108`, `:149`, `:176`, `:200`, `:242`;
- остаток `llms.txt` и `README.md`;
- `debt.md` (раздел «Границы → Долг»);
- README раннеров.

**Шаги 3 и 5:**
- `rules.md:127` (NM-01), `:172-174` (ограничения), `:186-195` («Проверки репо»);
- D-UI-119, D-UI-121 (Б-22);
- `naming.md` §7 (`:125-177`, пример потребителя и абзац `:175`).

**Не затронуто:**
- исторические записи `decisions.md` (D-UI-62, 68, 85, 99, 102, 103, 106, 107, 111, 113, 115) — история решений, без ссылок;
- все «Проверено:» гайдов ведут на непереезжающие файлы (`acceptance/channels-story.test.ts`, story-тесты `tg-bot/testing`, `browser/*`, `web-ui/src`, `conversation-steps`);
- проза `naming.md` §1–§6, §8, концепт — фаза 9.

## Что берут следующие фазы

- **8:**
  - DEBT-UI-13: `todo/chat/shared/task-lines.ts` → `logic` модуля `todo`;
  - DOM-помощники `runners/web/view/` → `web-kit` (№11);
  - второй раздел в `users`;
  - `public.ts`;
  - UI-35…37;
  - `required(app)` — проверить на втором разделе; фильтр повторён в пяти сборках, в API ядра не выносить;
  - копия проекта во временном каталоге для критерия 2 берёт раскладку Б-1.
- **9:** проза `naming.md` (дерево §1–§6, §8 — по Б-1 и Б-21); 9b — API в гайдах (пути уже новые).
- **10:** сверка grep-критерия на релизной ветке; подъём тега `dmg-ui` в u7-school вместе со сменой `UiNamesLayout` в `scripts/ui-file-names.test.ts`.

## Вопросы

**Стратегических нет.** Формат и API для потребителей уже решены в D-UI-119 и D-UI-121 и по В-1, В-2.

**Тактические — оркестратор решает сам, рекомендации уже в Б-:**
- **Т-1. Имя раннера беседы в памяти.** A: `dialog` (по имени приложения `example-dialog`). B: `acceptance`. Рекомендую A: приёмка остаётся тестом репо (Б-13).
- **Т-2. Общие файлы раннеров (`example-codes`, `example-arch.const`).** A: корень `runners/`. B: отдельный раннер `assembly`. Рекомендую A: один потребитель-слой, без лишнего места.
- **Т-3. Имена сборок.** A: `example-<r>-views.ts` без вида. B: оставить `.views`. Рекомендую A: ФР-7 не даёт `.views` оболочке (расхождение 18).
- **Т-4. Поля `UiNamesLayout`.** A: Б-21. B: одна зона `project` с выводом из `ArchApp`. Рекомендую A: класс диск и `ArchApp` не читает.
- **Т-5. Момент Телеграма.** A: `telegram-kit`. B: дублировать константу в виде. Рекомендую A.
- **Т-6. `ExampleTelegramPreview`.** A: в раннер и во вход `example`. B: оставить в `tg-bot/testing`. Рекомендую A: он вызывает `exampleCodes()` (расхождение 12).
- **Т-7. Имя web-графа.** A: `ExampleWebArch`. B: `ExamplePagesArch`. Рекомендую A: раннер `web`.
- **Т-8. Строгость корня модуля описания.** A: только `<m>.ui-module.ts` и тесты. B: разрешить помощники. Рекомендую A: помощники — в `shared/`.
- **Т-9. Место приёмки.** A: корень репо. B: `P/runners/acceptance`. Рекомендую A.
- **Т-10. Зоны CoreImportScanner.** A: сегмент `*`. B: перечислить модули поимённо. Рекомендую A: фаза 8 добавит модуль.
- **Т-11. Помощник `required(app)`.** A: отложить до фазы 8. B: вынести сейчас. Рекомендую A.
- **Т-12. Временный мост между A и B** (Б-4). A: реэкспорт и временный LAYOUT. B: один коммит на всю перекладку. Рекомендую A: меньший шаг гейта и проще ревью.

## Критерии приёмки

1. `bun run check` и `bun run browser` в `dmg-ui` зелёные (browser 43/9). `example:tg:probe` и `example:web` стартуют по Б-24.
2. Каталогов `examples/`, `packages/{core,chat-ui,tg-bot,web-ui}/testing/example/` и файла `packages/core/testing/task-state.ts` нет.
3. `rg -nP "(?<!dmg-core)(?<!dmg-core/src)/testing/example|examples/(web|tg-bot)" packages acceptance browser checks docs llms.txt README.md package.json tsconfig.json biome.json scripts` — остатки только в исторических записях `decisions.md` (≤ D-UI-115) и в прозе `naming.md` §1–§6, §8 (фаза 9).
4. `rg "dmg-ui/example" packages/*/src -g '!*.test.ts'` пуст; `rg "dmg-ui/example" packages/example` пуст.
5. `git diff -M --stat 4e73407..` — строки таблицы `mv` — переименования 100%, новых `__snapshots__/*.snap` нет.
6. `ExampleDialogArch` и `ExampleWebArch` без нарушений (слои, ARC-16 с `.graph.ts`). Тест ARC-16 на сборке видов красный, как ожидается (критерий 4).
7. Тесты `UiFileNames` по разделу «Тесты» зелёные, `NM-01` на репо (`checks/repo-file-names.test.ts`) — с LAYOUT Б-21 (критерий 7).
8. Удаления по «Судьбе тестов» — у каждого строка «что защищал → где покрыто». Числа объяснены относительно 5365/266.
9. Коммиты: A (вызов 1 + шаг 0), B (вызов 2 + шаг 3), C (`NM-01`) — раздельно; коммиты u7-school — с SHA `dmg-ui`.
10. Документы — по разделу «Документы»; `docs-links`, `guide-tasks`, `track-references` зелёные.
## Отчёты

### Шаг 0 (автор пакета, Opus) — в коммите A `dmg-ui@9560c36`

- `PackageDirections`: строка `example` → `core`, `chat-ui`, `tg-bot`, `web-ui`; `TEST_TABLE` — пакеты видят `example` только из `testing/` и `*.test.ts`; +23 теста (red — 17 по нужным причинам).
- Замечание оркестратора для ревью: 8 тестов «example видит X» — кандидат на один табличный тест (польза на тест).

### Вызов 1 (migrator, flash) — коммит A `dmg-ui@9560c36`

- 89 ходов, $0.18, hitRate 99%, misses 1; круг доработок — 0.
- 37 переносов `git mv`, 5 новых файлов, 39 потребителей; мост Б-4 (реэкспорт, временный LAYOUT, временная зона `packages/example/src`).
- Отклонения (приняты): `TaskStateRow` тестам `scode` — из файла `task-state`; `story-screen-notification.md:3` — битая ссылка поправлена; фикстура `core-import-scanner.web-ui.test.ts:286` — новый путь; `todo.ui-module.ts` — 47% сходства из-за `organizeImports`.
- Гейт оркестратора: `check` 5387 / 0 / 266.

### Вызов 2 (migrator, flash) и шаг 3 (автор пакета, Opus) — коммит B `dmg-ui@8c8eb7c`

- Вызов 2: 186 переносов, 9 новых, 2 удалённых, 73 правленых; красные после него — ровно 21 тест зон `checks/` (таблица Б-18); `browser` 43/9, проба и `example:web` стартуют.
- Отклонения вызова 2 (приняты): пара «код 0» / «нет нарушений» в `example-web.arch.test.ts` слита (−3, а не −2); временный LAYOUT подогнан под новое дерево; `runners/example-codes.types.ts` берёт переопределения через `index` `logic` (UI-34); `client-bundle.const.ts` — новые пути; README web «Раскладка каталога» переписан уже вызовом 2.
- Шаг 3: сегмент `*` в зонах CoreImportScanner (red 52 → зелёный, мутация без `*` — 15 падений); зоны слоёв фронта, раннеров, файлов `ArchApp` по суффиксам (`.arch.ts`, `.graph.ts`, `-arch.const.ts`), зона графа `chat-ui`; мост Б-4 (зона) снят; ExampleZoneScanner без `staysInZone`; составы входов `testing` по Б-6, `checks/package-manifest.example.test.ts` (50 имён).
- Отклонения шага 3 (приняты): белые списки слоёв фронта и kit уже прежних зон-источников (только описание, ядро, вход своего канала); зона по суффиксам для файлов `ArchApp`; тест web «экран и уведомление по Def — то же представление» стал тавтологией после R4 → переписан на свежий `ExampleViews.of(…)`; фикстура `ui-file-names.test.ts:513` → `pkg/testing/limits/`.
- Удалённые тесты (TST-08):
  - V-03 (4), P-03 (2), E-03 (2) — «вне модуля», «два для» → L-02/L-03 `code-loaders.test.ts` (`UiCompleteness.module`); связка реестра — V-02, P-02, E-02 (UI-06 с именем реестра);
  - `example-pages.arch.test.ts` `:15`, `:25` → `example-web.arch.test.ts`;
  - `main-menu.scode.test.ts` «примеры показываются готовым видом» → снимок `mainMenu start`;
  - ExampleZoneScanner `staysInZone` (выход относительным путём) → PackageDirections «выходит из каталога пакета», `LayerChecker` в `example-*.arch.test.ts`;
  - CoreImportScanner «заглушки тестов ядра в проекте» → PackageDirections; старые зоны `.example`/`.example-web` — относительные выходы → PackageDirections и слои, «вход примера не берёт привязку» → белый список описания.
- E-01, E-02 не вырождены (временная правка: без реестра `users` и без `MainMenuView` — падают).
- Критерий 3 уточнён: `(?!-world)` — `runners/web/testing/example-world.ts` из таблицы Б-1 совпадает с `/testing/example`.
- Гейт оркестратора: `check` 5368 / 0 / 266; `browser` 43 / 9; `example:tg:probe` — строка использования, код 1; `example:web` — «Готов:»; снимки — три R100, новых нет.
- Шагу 5: строка `UiFileNames` в `rules.md:195` (`sets`, `examples/*`).

### Шаг 4 — red-тесты `UiFileNames` (`dmg-test-designer`, Opus) — в коммите C

- `packages/core/testing/ui-file-names.test.ts` пересмотрен целиком: 48 → 73 теста на виртуальных файлах (модуль `shop`: сторис `buy`, `browse`, общий `cart` в `shared/`); red — тип `UiNamesLayout` старый (TS2353, рантайм — `...this.layout.sets`); по смыслу проверено черновым прототипом (73/73, мутации #6–#8, #15, #23, #24 ловятся; реальное дерево с LAYOUT Б-21 — 0 нарушений).
- Сценарий 1 — существующий тест репо `checks/repo-file-names.test.ts` с LAYOUT Б-21 (шаг 5).
- ARC-16: «нет нарушений» у `ExampleDialogArch` и `ExampleWebArch` уже был (не дублировался); новый — вход графа на `example-dialog-views.ts` → ARC-16 «доходит до реализации» (`fe-chat todo`, `fe-chat users`), зелёный сразу (характеризация, критерий 4).
- TST-08: удалённых без замены нет; влиты Z2 → #22, P2 → #11, P5 «`.view` в наборе» → #14, Q1 → #24 ×5; T1–T6 — в `logic/shared` и папки сторис (строгий корень модуля).
- Добор после шага 5: +2 теста — бросок конструктора на неверный `{m}` (таблица из трёх раскладок), сторис `shared` в описании; ветка «`.views` не в корне `logic`» недостижима (перехватывает «вид чужой зоны»), держит #20 — мёртвый код `!kind.pairs` для `logic` → ревью.

### Шаг 5 — `UiFileNames` и NM-01 (автор пакета, Opus) — коммит C `dmg-ui@00a21a6`

- `UiFileNames` собирает проверки; место — `UiFilePlace`, зоны — `UiNamesZones` (`{m}` — один сегмент), вывод места экрана — `UiScreenStories` (относительные импорты `.story`), `UiDeclarations.imports()`; словарь видов: `side` → `zone`, `pairs`.
- LAYOUT репо по Б-21, файлы — весь `packages/example/src` плюс `others`, `tests`; 0 нарушений.
- `arch:check` проекта в `check`: оба `example-*.arch.test.ts` идут в `bun test` (`ArchReport.of` → `ArchChecker`), отдельный скрипт не нужен.
- Отклонения (приняты): бросок конструктора на неверный `{m}`; порядок разбора пересекающихся зон `ui`, `kits`, `shells`, `logic`, `channels`, `others` — в `naming.md`; сверх тестов — сторис `shared`, `.views` не в корне; корень зоны кода и канала по составу не проверяется — ограничение в `rules.md`; экран, перенесённый без правки импорта сторис, не ловится (ловит `tsc`).
- D-UI-119 сверен — правка не нужна.
- Гейт оркестратора: `check` 5396 / 0 / 266; `browser` 43 / 9.

### Ревью (`dmg-reviewer`, Opus), `4e73407..00a21a6`; правки — `dmg-ui@2a2da7a`

- `error` нет. Чек-лист 1–9 сходится: 225 пар таблицы — все источники ушли, цели на месте, сверх таблицы ровно 14 новых файлов; снимки R100 (`CI=true` зелёный); удаления сходятся с «Судьбой тестов»; оба `rg "dmg-ui/example"` пусты; критерий 3 — остатки только в `decisions.md` (≤ D-UI-115) и прозе `naming.md` §1/§3/§5; ссылок на трек в документах нет.
- `warning` (приняты, исправлены в `2a2da7a`):
  1. браузерные зоны web после снятия `staysInZone` и прежних `allowedPaths` пускали относительный импорт чужих каналов и раннеров (слои не ловят: раннеры — один слой) → `forbiddenPaths` (`frontend/*/chat`, `frontend/*/telegram`, `telegram-kit`, `runners/dialog`, `runners/tg-bot`), `*` в `forbiddenPaths`/`allowedPaths`; red 3 теста, +1 контрольный;
  2. `example-web.arch.test.ts` «нет узлов приложения диалога» проверял `exampleStub` → ждёт отсутствия `exampleDialog`, `exampleTrimmed`, `exampleWindowed` (мутация ловится);
  3. исключения ARC-09 в `biome.json` без причины → biome не принимает комментарии, причина — строка «Исключения и разрешённые зоны» `rules.md`.
- `nit`: лишний `ArchChecker` и `.rule('PG-06')` в `example-web.arch.test.ts` — убраны; 23 теста шага 0 `PackageDirections` → слиты (−11, поведение сохранено); ветка `!kind.pairs` — не мёртвая (её проходит `.views` #20), оставлена; `folder ?? ''` в `ui-screen-stories.ts:28` — оставлено.
- Кандидат в машинную проверку (ревьюер): отрицательная проверка «узла нет» должна падать на мутации.
- Гейт оркестратора после правок: `check` 5389 / 0 / 266; `browser` 43 / 9.
- Числа фазы относительно 5365/266: шаг 0 +23 → слияние −11; вызов 1 −1; вызов 2 −3; шаг 3 −8 (V-03/P-03/E-03) ±зоны (−8 в `checks`, +1 файл `package-manifest.example.test.ts`, −1 файл `example-pages.arch.test.ts`); шаг 4 +27 (48 → 75); правки ревью +4. Итог 5389 / 266.
- `chat-kit` не в `forbiddenPaths` web: каталога нет (пустой kit) — при появлении одна строка.
