# Бриф среза: dmg-ui / фаза 6 — граф без реализаций (6a) и единица выноса фронта (6b)

- **Spec:** ФР-5, ФР-9, Р-4, Р-11; критерий 4 (в части «`presents` нет» и «тест ФР-9 зелёный»), критерий 5 (CH-01).
- **План:** «Фаза 6», задачи 6a и 6b, критерии приёмки. Что за границей фазы:
  - фаза 7 — раскладка учебного проекта по слоям и `.graph.ts` раннеров. Только тогда ARC-16 держит вход графа учебного проекта (критерий 4 целиком);
  - фаза 9 — гайды, `naming.md`, концепт, `README.md`, `llms.txt`.
- **Контракт:** D-UI-118 (`~/dev/tools/dmg/dmg-ui/docs/decisions.md:86-100`) и D-UI-117, пакеты `monorepo` (`:75`).
  - Бриф фазы 3: «Номера правил» (`phase-3.md:382-383`), Б-6 (`:103-108`), расхождение 8 (`:37-39`), раздел «Фаза 6» (`:403-411`).
  - Бриф фазы 5: «Что берут следующие фазы → 6» (`phase-5.md:490-495`), Б-5 (`:150-172`), Б-8 (`:181-186`).
- **Репо и база:** `~/dev/tools/dmg/dmg-ui` `bfe38bc`. `dmg-core` `4fb9e13` по `git+file` не меняется (Б-13).
- **Базовая линия:** `check` — 5369 pass / 0 fail / 265 файлов; `browser` — 43 / 9.
- **Гейт:**
  - 6a — `bun run check` и `bun run browser`: клиент `examples/web` берёт `AppExampleViews`;
  - 6b — `bun run check`;
  - `smoke` не запускается: требует `#v*` (ловушка фазы 3).
- Черновик — `dmg-tech-lead` (Opus), 2026-11-25.

## Расхождения spec/plan с кодом

1. **Пара «модуль × канал» одна CH-01 не вызовет.**
   - ФР-5 говорит: «CH-01 — … реестры модуля, возможности мессенджера, контекст примеров → нарушения». Сценарии D-UI-118 (`decisions.md:93`) обещают, что GR-UI-01 проверяет «лимиты — тестом без оболочки».
   - Мера показа идёт через `ScreenComposer(views: AppChatViews, …)` (`packages/chat-ui/src/view/screen-composer.ts:42-48`). Ему нужна сборка области.
   - Сборка бывает только двух видов: приложение UI (`ModuleRegistries.of`) и набор (`ofSet`), с проверкой «нет реестра модуля области» (`packages/core/src/runtime/module-registries.ts:47-77`).
   - Примеры собирает `ChatExamples.collect` по всем модулям набора. Ему нужна сборка кода набора (`packages/chat-ui/src/graph/chat-examples.ts:36-41`, `packages/core/src/runtime/screen-preview.ts:33-39`).
   - Итог: у пары без реестров соседей нет ни сборки представлений, ни сборки кода. Вопрос — В-1.
2. **`StubViewProvider` — публичный помощник ребра `presents`.**
   - Он стоит во входе `dmg-ui/testing/fixtures` (`packages/core/testing/fixtures.ts:7`, `ui-graph.fixture.ts:20-65`). Состав входа — «ровно десять» (`checks/package-manifest.chat-ui.test.ts:68-84`).
   - План его не называет. Без вида ребра поставщик ломает сборку графа, поэтому помощник удаляется (Б-6): во входе остаётся девять имён.
   - `README.md:54` («десять помощников») — правка в фазе 9.
3. **Тест «правила идут в порядке ID: UI-01…UI-27»** (`packages/core/src/graph/ui-rules.test.ts:8-17`) строит сплошной ряд 1…27. После снятия правила графа UI-06 он падает. Он закрепляет состав и переписывается (раздел «Сохраняемое поведение»).
4. **Строки тестов моста сдвинулись** против брифа фазы 5:
   - «реестр другого набора» — `chat-graph-provider.test.ts:461` (было `:486`);
   - G-01 — `chat-graph-provider.test.ts:308`;
   - G-02 — `example-limits.rule.test.ts:634`;
   - `page-graph-provider.test.ts:261` — на месте.
5. **Текст строки UI-06 из брифа фазы 3 устарел** (`phase-3.md:407`, форма `UI-06: приложение <app>: …`). Берутся тексты Б-5 фазы 5: имя реестра в отказе сборки и форма набора. Они сверены с кодом: `packages/core/src/runtime/ui-completeness.ts:45-60`, тесты `app-code-loaders.test.ts:105-178`.
6. **Строка CH-01 «Срабатывает прежнее» (фаза 3) верна не целиком.**
   - Строка «возможности мессенджера не по схеме» (`example-limits.rule.ts:46-49`) пропадает: возможности приходят типом из теста, не из свойств узла графа (Б-2).
   - Появляется форма области «набор `<set>`».
   - Ограничения `rules.md:147`, `:149`, `:150`, `:155` перестают быть верны (Б-8).
7. **Формулировка D-UI-118 о входе класса.** D-UI-118 говорит, что класс получает «контекст примеров», а «примеры собирает тест». В коде контекст рендера живёт в `ChatExamples.collect({ context })` (`chat-examples.ts:37-38`). Значит, класс получает `ChatExamples` (Б-2, правка текста — Б-9).
8. **`ChatExamples` и мера CH-01 живут в `src/graph/` и во входе `dmg-ui/chat-ui`** (`packages/chat-ui/src/index.ts:41-46`). После фазы граф их не берёт, рабочий код — тоже. Остаются только тесты CH-01 — отсюда Б-3 и Б-4.
9. **Зона проверки «граф `web-ui`» разрешает `view/` ради ребра `presents`** (`checks/core-import-scanner.ts:198-206`, тест `checks/core-import-scanner.web-ui.test.ts:195-205`). После фазы это лишний доступ (Б-11).
10. **Представления Telegram на возможностях Telegram мерил только один тест** — `packages/tg-bot/testing/example/example-telegram-preview.test.ts:219-238`, через сцену графа. Без `views` у сцены он становится точным дублем `packages/tg-bot/src/graph/telegram-graph-provider.test.ts:73`: те же четыре точки `POINTS`, `:26-31`. Мера лимитов уходит в явный вызов (E-02).
11. **DEBT-UI-23 подтверждён кодом.**
    - В рабочем коде пакетов верхнеуровневый `await` есть ровно в двух местах, оба — сбор примеров для CH-01:
      - `packages/chat-ui/testing/example/example-dialog.arch.ts:26`;
      - `packages/tg-bot/testing/telegram-graph-scene.ts:38`.
    - Кроме них — только `main.ts` запускаемых примеров:
      - `examples/web/src/server/main.ts:36`;
      - `examples/tg-bot/src/main.ts:30`, `:52`, `:71`.
    - После фазы сбор идёт только в тестах, вход `dmg-ui/chat-ui/testing` грузится синхронно. Запись снимается (Б-10).
12. **`UiGraphReader.isUnder`** (`packages/core/src/graph/ui-graph-reader.ts:181-184`) нужен только `presentedBy` (`:186-197`), а тот — только правилу UI-06. Оба уходят (Б-7).
13. **Строка UI-06 стоит в таблице графа «Сторис, переходы, достижимость»** (`docs/reference/rules.md:22`), строка CH-01 — в таблице `ChatGraphProvider` (`:91`). Обе больше не правила графа (Б-8).
14. **Тест ФР-9 и подпути `dmg-ui`.**
    - ARC-15 сверяет `exports` только у единиц `workspaces` (`dmg-core/src/arch/unit-checker.ts:168-188`, `this.units.named(name)`).
    - Подпути заглушки `dmg-ui` (vendor) ARC-14/15 не проверяют. Это D-UI-117, `decisions.md:76`.
    - Поэтому «мимо `exports`» в тесте — между пакетами фронта, не к `dmg-ui`. `exports` у заглушки — только реализм установки.
15. **Критерий 4 spec целиком в фазе 6 не закрывается.**
    - Входы графа учебных `.arch.ts` после 6a не импортируют представлений: `example-dialog.arch.ts:9`, `examples/web/src/server/example-web.arch.ts:10`, `packages/web-ui/testing/example/example-pages.arch.ts:8`.
    - Но их файлы лежат вне слоёв, и ARC-16 этого не держит. Слои учебного проекта — фаза 7 («Покрытие spec»: критерий 4 → 2, 6, 7).

## Границы

**Трогаем (`dmg-ui`):**
- **Ядро:**
  - `packages/core/src/graph/ui-kinds.ts` (`:30`, `:42`, `:150-154`);
  - `ui-graph-reader.ts` (`:19`, `:181-197`);
  - `ui-rules.ts` (`:18`, `:50`);
  - удаляются `rules/screen-without-presentation.rule.ts` и `.rule.test.ts`;
  - тесты `ui-rules.test.ts`, `ui-graph-provider.test.ts:156-182`;
  - новый тест 6b — `ui-layers.units.test.ts`.
- **Помощники ядра:** `packages/core/testing/ui-graph.fixture.ts` (`StubViewProvider` `:20-65`, шапка `:15-18`, комментарий `:78`), `packages/core/testing/fixtures.ts:7`.
- **`chat-ui`:**
  - `src/graph/chat-graph-provider.ts`, `chat-graph-provider.types.ts`;
  - `src/graph/rules/community-capabilities.rule.ts:13` (комментарий);
  - уходят из `src/graph/`: `chat-examples.ts` (+`.types.ts`, `.const.ts`, `.test.ts`), `rules/example-limits.rule.ts` (+`.types.ts`, `.const.ts`, `.rule.test.ts`), `rules/screen-limits.ts`, `rules/notification-limits.ts`, `rules/example-fit.ts`;
  - `src/view/app-chat-views.ts:31`, `:82-89`; `src/index.ts`;
  - новый каталог `testing/limits/`; `testing/index.ts`;
  - `testing/example/example-dialog.arch.ts`, `example-dialog.arch.test.ts:6-10`, `example-dialog.views.test.ts`;
  - тесты-потребители (раздел «Места-потребители»).
- **`tg-bot`:**
  - `testing/telegram-graph-scene.ts`;
  - `testing/example/example-telegram-preview.test.ts:219-238`;
  - новый `testing/example/example-telegram.views.test.ts`.
- **`web-ui`:**
  - `src/graph/page-graph-provider.ts`, `.types.ts`;
  - `src/view/app-page-views.ts:24`, `:67-74`;
  - `testing/example/example-pages.arch.ts`;
  - тесты `src/graph/page-graph-provider*.test.ts`.
- **`examples/web`:**
  - `src/view/app-example-views.ts:14-17`, `:34`, `:95-103`;
  - `src/server/example-web.arch.ts`, `.arch.test.ts`.
- **Проверки репо:**
  - `checks/package-manifest.chat-ui.test.ts` (`:3-9`, `:11-39`, `:55-84`);
  - `checks/core-import-scanner.ts:198-206`;
  - `checks/core-import-scanner.web-ui.test.ts:194-224`.
- **Документы:**
  - `docs/reference/rules.md` (Б-8);
  - `docs/decisions.md` — только D-UI-118 (Б-9);
  - `debt.md` (Б-10).

**Не трогаем:**
- `dmg-core`;
- гайды, `naming.md`, `concepts/frontend-layers.md`, `README.md`, `llms.txt` — фаза 9;
- раскладку файлов учебного примера — фаза 7;
- `package.json`, версии поставщиков (`CHAT_VERSION`, `PAGE_VERSION`, `UI_VERSION` — фаза 10);
- снимки `__snapshots__`;
- `UiCompleteness`, реестры и сборки, кроме снятия `presented()`.

**Запреты:**
- После фазы слово `presents` и `presented()` не встречаются в `packages`, `examples`, `checks` ни в коде, ни в комментариях, ни в именах тестов. Отсутствие держат точные списки видов (G-01), а не тест со словом.
- `ChannelWordScanner` в `packages/core/src`, включая тесты: в 6b каналы — `dialog`; нет `chat`, `page`, `bot`, `button`, `url`.
- `TrackReferenceScanner`: тексты `rules.md`, D-UI-118, `debt.md` и комментарии — без ссылок на spec, фазы, бриф, `conductor/`.
- Код зоны `chat-ui/testing` импортирует пакет только через `dmg-ui/chat-ui`, без относительных путей в `src` (`checks/core-import-scanner.ts:365-387`, `allowedPaths: [CHAT_UI_TESTING]`).

**Долг:**
- Гасится DEBT-UI-23.
- Мост фазы 5 (`presented()`, `views` у спек, `PagePresentedViews`) снимается целиком.
- При В-1 → A — новая запись DEBT-UI-60.

**Документы:** срез `dmg-core` не правит. `dmg-ui` — `rules.md`, D-UI-118, `debt.md`. Остальное — фаза 9 (раздел «Что берут следующие фазы»).

## Решения брифа

- **Б-1. Что снимается (6a).**

  | Где | Что |
  |---|---|
  | `chat-graph-provider.types.ts:4-5`, `:24-37` | `ChatAppSpec.views`, `ChatGraphSpec.examples`; импорты `AppChatViews`, `ChatExamples`. Станет `ChatAppSpec = { app, capabilities, entryPoints?, community? }`, `ChatGraphSpec = { apps }` |
  | `chat-graph-provider.ts` | импорт `ExampleLimitsRule` (`:31`); сверки `views.set` (`:69-73`) и `examples.set` (`:74-78`); `ExampleLimitsRule` в `rules()` (`:99-114`) — остаются CH-02, CH-03; рёбра из `views` (`:174-176`, `:180`, `:194-198`); JSDoc (`:39-47`, `:99`, `:168-172`) |
  | `page-graph-provider.types.ts:1`, `:4-8`, `:10-13` | тип `PagePresentedViews`, `PageAppSpec.views`. Станет `PageAppSpec = { app, routes }` |
  | `page-graph-provider.ts` | реэкспорт `PagePresentedViews` (`:26`); сверка `views.set` (`:49-53`); рёбра (`:73-79`); JSDoc (`:30-35`). Бросок «приложения на разных наборах UI» (`:55-57`) остаётся |
  | `app-chat-views.ts:82-89`, `app-page-views.ts:67-74`, `examples/web/src/view/app-example-views.ts:95-103` | `presented()`; комментарии `:31`, `:24`, `:14-17`, `:34` («граф» → превью / CH-01 / кадр области) |
  | `ui-kinds.ts:42`, `:150-154`, `:30` | вид ребра и его запись в `UI_KINDS`; комментарий — «`invokes`, `notifiedBy`, `reads` вправе ставить пакеты каналов» |
  | `ui-graph-reader.ts:181-197`, `:19` | `isUnder`, `presentedBy`, упоминание в JSDoc |
  | `ui-rules.ts:18`, `:50`; `rules/screen-without-presentation.rule.ts` (+ тест) | правило графа UI-06 |
  | `packages/core/testing/ui-graph.fixture.ts:20-65`; `fixtures.ts:7` | `StubViewProvider`, тип `Presented` (Б-6) |
  | `example-dialog.arch.ts:3-4`, `:9`, `:13-30`, `:65`, `:75`, `:85`, `:90` | `EXAMPLES_CONTEXT`, сбор примеров, `views`, `examples` (контекст переезжает в E-01) |
  | `telegram-graph-scene.ts:5`, `:8`, `:15`, `:20`, `:30`, `:37-42`, `:51-52`, `:68`, `:78` | `EXAMPLES`, опция `views`, импорты |
  | `example-pages.arch.ts:8`, `:38`; `example-web.arch.ts:10`, `:12-18`, `:42` | `views` |

- **Б-2. Класс CH-01.**
  - Класс `ExampleLimits`, файл `packages/chat-ui/testing/limits/example-limits.ts`, экспорт во входе `dmg-ui/chat-ui/testing`; `readonly id = 'CH-01'`.
  - API: `constructor(examples: ChatExamples)`, `check(views: AppChatViews, capabilities: MessengerCapabilities): readonly string[]`. Примеры собираются в тесте один раз, проверка — на каждую пару «сборка × возможности».
  - **Что меряется:** экраны и уведомления модулей `views.registries()`, каждый целиком. Это прежние цели: рёбра шли от `presented()` = все Def модулей сборки, `app-chat-views.ts:83-89`. Берутся примеры `examples.screens()` и `examples.notifications()` с этими `id`.
  - **Мера прежняя** (D-UI-58): `ScreenLimits` (показ с «Назад», `MessageFit` без лимита числа вариантов), `NotificationLimits`.
  - **Ссылки уведомления — из Def,** не из графа: `UiIds(views.set).findNotification(id).links()` → `{ screen: ids.screen(s), label: s.label }`. Так же их строит беседа (`conversation-replies.ts:80-84`) и прежнее ребро `links` (`packages/core/src/graph/ui-edges.ts:125`).
  - **Строки:**
    - область — `приложение <UiIds.app(app)>` у сборки приложения, `набор <set>` у сборки набора;
    - форма — `CH-01: <область>: экран <id>, пример <имя>: <проблема>` и `CH-01: <область>: уведомление <id>, пример <имя>: <проблема>`;
    - проблемы — прежние: `ScreenLimits.line`, `NotificationLimits.line`, `NOT_COMPOSED`;
    - префикс `CH-01: ` ставит сам класс: отчёта `arch:check` нет;
    - порядок прежний: экраны, затем уведомления, в порядке примеров.
  - **Броски** — ошибка программиста, без ID, ERR-07 (без значений):
    - `examples.set !== views.set` → `ExampleLimits: примеры набора <a>, а представления — <views.scopeName()>`;
    - возможности не по `MessengerCapabilitiesSchema` → `ExampleLimits: возможности мессенджера не по схеме`. Так же бросает конструктор `ChatGraphProvider` (`chat-graph-provider.ts:79-83`). Вопрос — Т-3.
  - Дефект представления — по-прежнему строка `… представление не собрало показ`, в `try` только вызов представления (`example-limits.rule.ts:121-137`).
  - Имя — вопрос Т-1.
- **Б-3. Мера переезжает в `packages/chat-ui/testing/limits/`.**
  - Файлы: `screen-limits.ts`, `notification-limits.ts`, `example-fit.ts`, `example-limits.const.ts`, `example-limits.types.ts` (`NoticeLink`), `example-limits.ts`.
  - Классы не меняются, кроме импортов через `dmg-ui/chat-ui`: `ScreenComposer`, `MessageFit`, `TextBuilder`, `MessengerCapabilitiesSchema`, типы `Message`, `LimitCut`, `MessengerCapabilities`, `ViewMessage`, `AppChatViews`. Всё это есть во входе, `packages/chat-ui/src/index.ts:62-115`.
  - `VIEW_TEXTS` больше не нужен: подпись ссылки берётся из Def.
  - Каталог `src/graph/rules/` после фазы — CH-02, CH-03.
- **Б-4. `ChatExamples` — во вход `dmg-ui/chat-ui/testing`.**
  - Переезжают в `testing/limits/` файлы `chat-examples.ts`, `.types.ts`, `.const.ts`, `.test.ts`.
  - Экспорт — `ChatExamples` и типы `ChatExamplesSpec`, `ChatScreenExample`, `ChatNotificationExample`.
  - JSDoc (`chat-examples.ts:21-26`) — «примеры набора для CH-01 (`ExampleLimits`): вид экрана по примеру — `Promise`, собирает тест».
  - Вопрос — Т-2.
- **Б-5. Вызов CH-01 в тестах единиц учебного примера.**
  - **E-01** — `packages/chat-ui/testing/example/example-dialog.views.test.ts`:
    - контекст примеров переезжает из `example-dialog.arch.ts:17-23` (с `exampleSubject`, D-UI-99);
    - на трёх приложениях `exampleDialogViews(app)` с возможностями из `example-dialog.arch.ts:66`, `:76`, `:86` — нарушений нет.
  - **E-02** — новый `packages/tg-bot/testing/example/example-telegram.views.test.ts`: примеры с `EXAMPLE_CONTEXT` (`example-telegram.const.ts:22-28`), `exampleTelegramViews(ExampleDialogUiAppDef)` на `TELEGRAM_CAPABILITIES` — нарушений нет.
  - Тест сцены `example-telegram-preview.test.ts:219-238` удаляется как дубль `telegram-graph-provider.test.ts:73` (Т-7).
- **Б-6. `StubViewProvider` удаляется** вместе с типом `Presented`. Во входе `dmg-ui/testing/fixtures` — девять имён. `StubSignalProvider` остаётся, комментарий `:78` без ссылки на удалённый класс.
- **Б-7. `UiGraphReader`:** `presentedBy` и `isUnder` удаляются (расхождение 12). Остальные запросы читатель отдаёт правилам UI-03, UI-05, UI-07, UI-25.
- **Б-8. `rules.md`.**
  - **Новый раздел `## Проверки единицы`** — перед «Правила имён файлов» (`:112`). Строки UI-06 и CH-01 переезжают туда из `:22` и `:91`. Вопрос места — Т-4.
  - **Вводный абзац раздела:**

    > UI-06 и CH-01 граф не читают: их проверяет код единицы — модуля, канала, оболочки ([D-UI-118](../decisions.md)). UI-06 — отказ конструкторов реестров модуля и сборок (класс `UiCompleteness`, вход `dmg-ui`): текст броска, по строке на нарушение. CH-01 — класс `ExampleLimits` (вход `dmg-ui/chat-ui/testing`), его `check` вызывает тест единицы и получает строки. В отчёте `arch:check` строк UI-06 и CH-01 нет. `<реестр>` — `CodeLoaders`, `ChatViews`, `PageViews` или реестр канала проекта; `<область>` — `приложение <app>` или `набор <set>`; `<n>`, `<m>` — номера сообщения и варианта с 1; `<лимит>` — `text` или `textWithOptions`.

  - **Строка UI-06:**

    ```markdown
    | UI-06 | Реализация модуля и сборка реестров полны | реестр кода или представлений модуля: у экрана или уведомления модуля нет загрузчика или представления, запись на Def вне модуля, две записи на один Def; сборка приложения UI или набора: у модуля области нет реестра, реестр модуля вне области, два реестра одного модуля. Модули приложения — хозяева его сторис и их экранов, его уведомлений и экранов его входов | `UI-06: <реестр> модуля <m>: нет <загрузчика\|представления> для <имена через ", ">` · `UI-06: <реестр> модуля <m>: <имена> вне модуля` · `UI-06: <реестр> модуля <m>: два для <имя>` · `UI-06: <реестр> приложения <app>: нет реестра модуля <m>` · `… реестр модуля <m> вне приложения` · `… два реестра модуля <m>` · `UI-06: <реестр> набора <set>: нет реестра модуля <m>` · `… реестр модуля <m> вне набора` · `… два реестра модуля <m>` |
    ```

  - **Строка CH-01:**

    ```markdown
    | CH-01 | Пример экрана и уведомления укладывается в лимиты мессенджера | у экранов и уведомлений модулей сборки представлений области: показ примера экрана (с «Назад», сборщиком показа), подогнанный стражем лимитов без лимита числа вариантов, обрезал бы текст сообщения (последнее с вариантами — по `textWithOptions`, остальные — по `text`) или подпись варианта (`options.label`); текст уведомления длиннее `text` (без ссылок) или `textWithOptions` (со ссылками), подпись экрана-цели ссылки длиннее `options.label`, ссылок уведомления больше `options.max` (беседа их не раскладывает — лишние отбросит страж); представление бросило или вывело показ не по правилам сборщика | `CH-01: <область>: экран <id>, пример <имя>: сообщение <n> длиннее лимита <лимит> (<длина> из <предел> <единица>)`; `…: сообщение <n>, вариант <m>: подпись длиннее лимита (…)`; `CH-01: <область>: уведомление <id>, пример <имя>: текст длиннее лимита <лимит> (…)`; `…: ссылка на <id экрана>: подпись длиннее лимита (…)`; `…: ссылок больше лимита (<n> из <max>)`; `…, пример <имя>: представление не собрало показ` |
    ```

  - **Правки вокруг:**
    - `:3` — фраза «UI-06 и CH-01 граф не читают — раздел «Проверки единицы»».
    - `:5`, префиксы:
      - `UI` — «правила ядра, слоёв фронта и полноты реестров (`UiCompleteness`)»;
      - `CH` — «правила общей части мессенджеров (`ChatGraphProvider`) и лимиты примеров (`ExampleLimits`, вход `dmg-ui/chat-ui/testing`)».
    - `:7` — исключение CH-01 снимается, остаётся UI-20.
    - `:87` — вводный абзац мессенджеров без CH-01: нет «цели показа — из рёбер», «подписи ссылок», «примеры собирает `ChatExamples.collect` до сборки графа», плейсхолдеров CH-01.
  - **Ограничения:**
    - `:147` → «**CH-01 меряет модули сборки целиком.** Экраны и уведомления модуля сборки приложения меряются и вне сторис приложения: реестр модуля полон по модулю (UI-06). Модуль вне сборки CH-01 не видит.»
    - `:149` → «**Дефект кода экрана при превью — бросок `ChatExamples.collect`, а не строка CH-01.** Код экрана примера, бросивший в `ScreenPreview`, отклоняет сбор примеров: падает тест единицы. Строку «представление не собрало показ» даёт только представление беседы.»
    - `:150` → «**Охват CH-01 и CH-02 разный.** CH-01 меряет сборку, которую передал тест, на переданных возможностях; CH-02 — узлы `chatEntry` всех приложений UI графа, в том числе без `chatMessenger`.»
    - `:155` → «**CH-03 молчит при свойствах не по схеме.** Свои узлы `chatMessenger` поставщик ставит только по схеме: возможности не по схеме — бросок конструктора `ChatGraphProvider` (D-UI-57); узел не по схеме в чужом графе правило пропускает молча.» Остаток про `chatSignal` и `chatReaction` — прежний.
    - `:142-146`, `:148` — без изменений.
  - **`RuleCatalog`:**
    - ID в коде: `UI-06` — `packages/core/src/runtime/ui-completeness.ts:14`, `CH-01` — `packages/chat-ui/testing/limits/example-limits.ts`. Каталог кода — `packages/**/*.ts` без тестов (`checks/rule-catalog.test.ts:198-204`), каталог `testing/` в него входит.
    - Префикс `CH` уже в `RULE_PREFIXES` (`checks/rule-catalog.ts:10`): правило «новый префикс — тем же коммитом» не задето.
    - Удаление `ExampleLimitsRule` и появление `ExampleLimits` — в одном коммите, иначе гейт красный.
- **Б-9. D-UI-118 правится на месте в 6a** — по прецеденту Б-13 фазы 5: запись `0.6.0` не выпущена.
  - **Пункт «CH-01» (`:91`) заменяется:**

    > - **CH-01** — проверка единицы тестом: класс `ExampleLimits` во входе `dmg-ui/chat-ui/testing` (`readonly id = 'CH-01'`) получает примеры набора (`ChatExamples`: их собирает тест — `ChatExamples.collect`, `await`, в своём контексте рендера), в `check` — сборку представлений мессенджера области (приложение UI или набор) и возможности мессенджера и возвращает нарушения `CH-01: …`. Меряются экраны и уведомления модулей сборки; подпись ссылки уведомления — `label` экрана-цели из Def. Сборка `ArchApp` синхронна. Мера прежняя (D-UI-58): показ экрана сборщиком показа с «Назад», подгонка стражем `MessageFit`, уведомление строкой. Возможности не по схеме — бросок `ExampleLimits` и конструктора `ChatGraphProvider` (D-UI-57); строки «возможности мессенджера не по схеме» нет.

  - **«Сценарии» (`:93`), часть GR-UI-01** (при В-1 → A):

    > GR-UI-01 — вынесенная пара «модуль × канал» полноту проверяет сама — конструктором реестра модуля, без оболочки и чужого графа; лимиты мессенджера (CH-01) меряет тест на сборке приложения UI или набора, у пары без оболочки такой сборки нет (DEBT-UI-60).

  - **«Цена» (`:94`)** — в конец: «пара без оболочки лимитов не меряет (DEBT-UI-60)».
  - **«Переиграть» (`:96`)** — в конец: «CH-01 у пары без оболочки — сборка области одного модуля у сборок представлений и кода и сбор примеров по ней; исполнитель и беседа такую сборку не принимают».
  - **«Что сломано» (`:98`):**
    - в (3) — `StubViewProvider` из `dmg-ui/testing/fixtures`;
    - (4) заменяется: «(4) CH-01 — не правило `ChatGraphProvider.rules()`, а класс `ExampleLimits` во входе `dmg-ui/chat-ui/testing`: строк CH-01 в отчёте `arch:check` нет, проверку вызывает тест; `ChatExamples` и его типы — из `dmg-ui/chat-ui` во вход `dmg-ui/chat-ui/testing`; строки «возможности мессенджера не по схеме» нет.»
  - При В-1 → B «Сценарии» не меняются, «Цена» и «Переиграть» — по B.
- **Б-10. `debt.md`.**
  - DEBT-UI-23 (`:76-80`) удаляется. Строка «где покрыто» — в отчёт и `summary.md`: «сборка `ArchApp` синхронна: CH-01 — тест единицы (`ExampleLimits`, E-01, E-02), верхнеуровневого `await` в рабочем коде пакетов нет (критерий 5)».
  - При В-1 → A — новая запись, «Последний выданный ID» `:5` → `DEBT-UI-60`:

    ```markdown
    ### DEBT-UI-60: лимиты мессенджера у пары «модуль × канал» без оболочки
    - **Место:** `packages/chat-ui/testing/limits/example-limits.ts` (`ExampleLimits.check`), `packages/core/src/runtime/module-registries.ts` (области `of`, `ofSet`) — меряется только сборка приложения UI или набора.
    - **Суть:** вынесенная пара «модуль × канал» без реестров соседних модулей сборки области не соберёт: лимиты своих представлений она меряет только в тесте оболочки. Полноту (UI-06) она держит сама.
    - **Триггер:** первый вынос фронт-модуля в свой репозиторий (GR-UI-01).
    - **Погашает:** сборка области одного модуля у `AppChatViews` и `AppCodeLoaders` и сбор примеров по модулям области; исполнитель, `UiNotifier`, беседа и страничный клиент такую сборку не принимают.
    ```

  - Номер — по `conductor/architecture/numbering.md` (серия `DEBT-UI` — `dmg-ui`, `debt.md`).
- **Б-11. Граф `web-ui` не видит `view/`.** Из `allowedPaths` зоны `PAGE_GRAPH` (`checks/core-import-scanner.ts:198-206`) убирается `PAGE_VIEW`, комментарий `:198-200` правится. Тест `core-import-scanner.web-ui.test.ts:195` — без импорта из `view/`; в список нарушений (`:213-219`) — `import type { PageViews } from '../view/page-views';`. Зона графа `chat-ui` отдельно не заводится (Т-5).
- **Б-12. Тест единицы выноса (6b).**
  - **Файл** `packages/core/src/graph/ui-layers.units.test.ts` — грань файла `ui-layers.ts`, `naming.md` §5. Вопрос — Т-6.
  - **Фикстура** `Monorepo` из `dmg-core/testing`. Сигнатуры сверены с `node_modules/dmg-core/src/arch/monorepo.fixture.ts`:
    - `create()`, `root(manifest)`, `unit(dir, manifest)`, `vendor(name, files?, exports?)`, `write(path, ...specs)`, `file(path, text)`, `install()`, `dispose()`, поля `proj`, `base`;
    - тип `FixtureManifest`: `name`, `exports`, `workspaces`, секции зависимостей — имена;
    - vendor ставится как `file:`, единицы — `workspace:*`.
    - Каждый тест — свой `Monorepo.create()` в `beforeEach`, `dispose()` в `afterEach`. Фикстура пишется целиком до `install()`: кэш резолвера Bun, `monorepo.fixture.ts:20-26`.
  - **Заглушка** `vendor('dmg-ui', { 'index.ts': 'export {};\n' }, { '.': './index.ts' })`.
  - **Корень** — `root({ workspaces: [...] })` явным списком каталогов (Т-8):

    | Каталог | Пакет (Р-11) | Слой | `exports` | Зависимости |
    |---|---|---|---|---|
    | `platform/ui` | `@t/ui` | `ui` | `.` → `./src/index.ts` | `dmg-ui` |
    | `frontend/app` | `@t/fe-app` | `fe-app` | `.` | `@t/ui`, `dmg-ui` |
    | `frontend/todo/logic` | `@t/fe-todo` | `fe-logic` todo | `.` | `@t/ui`, `@t/fe-app`, `dmg-ui` |
    | `frontend/users/logic` | `@t/fe-users` | `fe-logic` users | `.` | `@t/ui`, `dmg-ui` |
    | `frontend/todo/dialog` | `@t/fe-todo-dialog` | `fe-dialog` todo | `.`, `./public` → `./src/public.ts` | `@t/fe-todo`, `@t/ui`, `@t/dialog-kit`, `@t/fe-users-dialog`, `dmg-ui` |
    | `frontend/users/dialog` | `@t/fe-users-dialog` | `fe-dialog` users | `.`, `./public` | `@t/fe-users`, `@t/ui`, `@t/dialog-kit`, `dmg-ui` |
    | `frontend/dialog-kit` | `@t/dialog-kit` | `dialog-kit` | `.` | `@t/ui`, `dmg-ui` |
    | `runners/shell` | `@t/shell` | раннер | `.` | все пакеты выше |

  - **Файлы:**
    - `platform/ui/src/index.ts` → `dmg-ui`;
    - `frontend/todo/logic/src/index.ts` → `@t/ui`, `@t/fe-app`;
    - `frontend/todo/dialog/src/index.ts` → `@t/fe-todo`, `./list`;
    - `frontend/todo/dialog/src/list.ts` → `@t/ui`, `@t/dialog-kit`, `@t/fe-users-dialog/public`;
    - `frontend/users/dialog/src/{index,public}.ts`;
    - `runners/shell/src/app.graph.ts` → `@t/ui`, `./todo.ui-app`;
    - `runners/shell/src/todo.ui-app.ts` → `@t/ui`;
    - `runners/shell/src/main.ts` → `@t/fe-todo`, `@t/fe-users`, `@t/fe-todo-dialog`, `@t/fe-users-dialog`, `@t/dialog-kit`.
  - **`ArchApp`** — как `miniApp` (`ui-layers.test.ts:68-93`), без `layout`:
    - `def: ExampleAppDef`;
    - `UiGraphProvider({ set: ExampleUiSetDef, apps: [], channels: [{ name: 'dialog' }] })`;
    - `project: repo.proj`, `runners: [<proj>/runners/shell/src]`;
    - `layers` — `ui`, `fe-app`, `fe-logic` (`frontend/{m}/logic/src`), `fe-dialog` (`frontend/{m}/dialog/src`), `dialog-kit`, каждый — каталог `src` пакета;
    - `graphEntry: <proj>/runners/shell/src/app.graph.ts`.
  - **Проверка:** `ArchChecker.of(app).check()` с отбором по `v.rule` ∈ {ARC-13…ARC-16, UI-28…UI-34}, строки — `v.format()`.
- **Б-13. `dmg-core` не меняется.**
  - Нужного API хватает: `Monorepo`, `ArchChecker`, `ArchApp`.
  - Каждый случай 6b нужное нарушение даёт:
    - ARC-16 (а) — `unit-checker.ts:65-82`;
    - ARC-16 (б) — `:190-219`, обход в ширину с проходом раннеров;
    - ARC-15 — `:168-188`;
    - ARC-14 — `:138-166`.
  - Если U-01 даст ложное нарушение (например, импорт по имени пакета не размещается в слое при изолированном линкере) — это дефект `dmg-core` и эскалация оркестратору: новый SHA с гейтом `dmg-core` («Рамка» плана). Обходить в `dmg-ui` нельзя.
- **Б-14. Коммиты:**
  - 6a и 6b — отдельно, тесты вместе с реализацией. Red-коммит не делается, как в фазах 1–5.
  - 6b — только тест: на чистом коде он зелёный сразу. Это характеристика проверок `dmg-core` на раскладке Р-11, а не новое поведение. Случай, который не ловится, — эскалация по Б-13.
- **Б-15. Числа.**
  - 6a: около −11 тестов (удалено 15, добавлено 4), 265 файлов (−1 `screen-without-presentation.rule.test.ts`, +1 `example-telegram.views.test.ts`; переносы число не меняют).
  - 6b: +6 тестов, +1 файл.
  - Расхождение больше чем на 4 теста — объяснить в отчёте.

## Шаги

1. **6a — red-тесты** (`dmg-test-designer`, Opus):
   - тесты C, E, G, переписанные по таблице «Судьба»;
   - перенос `example-limits.rule.test.ts` → `testing/limits/example-limits.test.ts` и `chat-examples.test.ts` → `testing/limits/` (`git mv`, затем правка);
   - red по сути: нет `ExampleLimits`, правило UI-06 и вид ребра ещё на месте (G-01, G-02 красные), спеки ещё требуют `views`.
2. **6a — реализация** (автор пакета, Opus):
   1. `testing/limits/` (Б-2, Б-3, Б-4), экспорт `testing/index.ts`; `src/index.ts` без `ChatExamples`.
   2. Снятие по Б-1, Б-6, Б-7.
   3. Потребители (раздел «Места-потребители»): спеки сцен и тестов без `views` и `examples`; сбор примеров `await` остаётся только в тестах CH-01.
   4. `rules.md` (Б-8), D-UI-118 (Б-9), `debt.md` (Б-10), зона проверки (Б-11).
   5. `bun run check`, `bun run browser`; критерии 1–8.
3. **6b — тест** (`dmg-test-designer`, Opus, high): U-01…U-06 по Б-12; `bun run check`; критерии 9–10.
4. **Ревью** (`dmg-reviewer`, Opus):
   - снятое по Б-1, нет второго механизма показа в графе;
   - тексты CH-01 и UI-06 против Б-2 и Б-8;
   - строки TST-08 против таблицы «Судьба»;
   - нет слов канала в ядре, нет ссылок на трек;
   - D-UI-118 против кода.
5. **Оркестратор:** В-1 до старта 6a (herald, таймаут), гейт, коммиты 6a и 6b, `plan.md`.

## Тесты (`describe` и имена — по-русски)

### 6a

`packages/chat-ui/testing/limits/example-limits.test.ts` — переписан из `src/graph/rules/example-limits.rule.test.ts`, вызовы класса вместо `ArchReport`:

| # | Тест | Было |
|---|---|---|
| C-01 | текст экрана длиннее textWithOptions — строка CH-01 с приложением, экраном, примером и номером сообщения | `:181` |
| C-02 | та же сборка на просторных возможностях — нарушений нет | `:194` |
| C-03 | первое сообщение длиннее text — нарушение с номером 1, последнее в лимите | `:205` |
| C-04 | последнее сообщение длиннее textWithOptions при допустимом text — нарушение с номером 2 | `:227` |
| C-05 | подпись варианта длиннее options.label — нарушение с номером варианта | `:247` |
| C-06 | вариантов больше options.max — нарушения нет: число вариантов раскладывает беседа | `:279` |
| C-07…C-11 | уведомление: без ссылок — text; со ссылкой — textWithOptions; подпись экрана-цели ссылки — со ссылкой на экран; ссылок больше options.max — `CH-01: приложение noteChat: уведомление noteUi/desk/call, пример sample: ссылок больше лимита (2 из 1)`; ровно options.max — нарушения нет. Ссылки и подписи — из Def | `:465`…`:511` |
| C-12…C-14 | представление экрана бросило; вывод не по правилам сборщика; представление уведомления бросило — строка без данных и текста броска | `:521`, `:540`, `:560` |
| C-15 | текст нарушения не содержит текста примера и данных вида (ERR-07) | `:577` |
| C-16 | возможности мессенджера не по схеме — бросок без значений возможностей | переписан `:599` |
| C-17 | модуль вне сборки не меряется: сборка exampleWindowed без users на тесных лимитах — строк об exampleUi/users/userCard нет | заменяет G-02 (`:634`) |
| C-18 | примеры другого набора, чем сборка, — бросок с именами обоих наборов | перенесён из `chat-graph-provider.test.ts:526` |
| C-19 | сборка набора — область «набор exampleUi» в строке CH-01 | новый |

`packages/chat-ui/testing/limits/chat-examples.test.ts` — перенос. Семь тестов без изменений. `:346` переписан: «пропущенный пример даёт строку UI-20, CH-01 о нём молчит, а пример по схеме меряет». UI-20 — из `ArchReport.of(UiScene.appOf(ProbeUiSetDef, [ProbeAppDef]))`, CH-01 — из `ExampleLimits`.

| # | Файл | Тест |
|---|---|---|
| E-01 | `packages/chat-ui/testing/example/example-dialog.views.test.ts` | CH-01: учебный пример в лимитах мессенджеров трёх приложений — нарушений нет |
| E-02 | `packages/tg-bot/testing/example/example-telegram.views.test.ts` (новый) | CH-01: перекрытие Telegram в лимитах TELEGRAM_CAPABILITIES — нарушений нет |
| G-01 | `packages/core/src/graph/ui-graph-provider.test.ts:156` (переписан) | виды поставщика в документе: узлы и рёбра — точный список рёбер без вида показа |
| G-02 | `packages/core/src/graph/ui-rules.test.ts:8` (переписан) | правила графа по порядку ID: UI-01…UI-27 без UI-06 — полноту держат конструкторы реестров |
| G-03 | `packages/chat-ui/src/graph/chat-graph-provider.test.ts:637` (переписан) | правила поставщика — ровно CH-02 и CH-03 |
| G-04 | `packages/chat-ui/src/graph/rules/community-capabilities.rule.test.ts:210` (переписан) | свойства chatMessenger не по схеме — check не бросает, CH-03 молчит |
| G-05 | `checks/core-import-scanner.web-ui.test.ts:213-219` (+1 случай) | `import type { PageViews } from '../view/page-views';` в графе канала — нарушение |

Ожидаемо 6a: около −11 (Б-15).

### 6b

`packages/core/src/graph/ui-layers.units.test.ts`, `describe('единица выноса фронта: monorepo на пакетах Р-11', …)`:

| # | Тест | Ожидаемая строка |
|---|---|---|
| U-01 | пакеты ui, fe-<m>, fe-<m>-<канал>, fe-app, <канал>-kit и оболочка; канал модуля берёт соседа через public, раннер — реестры через index — ARC-13…ARC-16 и UI-28…UI-34 без нарушений | `[]` |
| U-02 | описание объявляет реализацию фронта (`@t/ui` → `@t/fe-todo` в dependencies) — ARC-16 | `ARC-16: platform/ui/package.json (@t/ui) объявляет @t/fe-todo — реализацию` |
| U-03 | вход графа доходит до представления (`app.graph.ts` → `@t/fe-todo-dialog`) — ARC-16 | `ARC-16: вход графа runners/shell/src/app.graph.ts доходит до реализации: runners/shell/src/app.graph.ts импортирует fe-dialog todo: @t/fe-todo-dialog` |
| U-04 | вход графа и сборка реестров в одном файле (`app.graph.ts` → `./main`) — ARC-16 на код экранов и представления | строки ARC-16 с `runners/shell/src/main.ts импортирует fe-logic todo: @t/fe-todo` и `… fe-dialog todo: @t/fe-todo-dialog` |
| U-05 | канал модуля импортирует чужой модуль мимо exports (`@t/fe-users-dialog/src/card`) — ARC-15 | `ARC-15: frontend/todo/dialog/src/list.ts (@t/fe-todo-dialog) импортирует @t/fe-users-dialog мимо exports (или пакет не установлен — bun install): @t/fe-users-dialog/src/card` |
| U-06 | необъявленная зависимость (`list.ts` → `@t/dialog-kit` без записи в package.json) — ARC-14 | `ARC-14: frontend/todo/dialog/src/list.ts (@t/fe-todo-dialog) импортирует @t/dialog-kit — нет в package.json единицы: @t/dialog-kit` |

Тексты взяты из `unit-checker.ts:22`, `:74-77`, `:146-151`, `:180-186`, `:207-211`. Тест-дизайнер сверяет их прогоном; в каждом красном случае отбор — по `rule` и файлу, как `linesOf` (`ui-layers.test.ts:109-115`).

## Судьба прежних тестов (TST-08)

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `screen-without-presentation.rule.test.ts:19` нет ни одного ребра | удалить | полнота представлений приложения → `chat-views.test.ts:83` (V-02), `app-chat-views.test.ts:121` (V-07), `page-views.test.ts:59`, `example-views.test.ts:93`; правило графа снято (D-UI-118) |
| `:29` экран представлен, уведомление — нет | удалить | → `chat-views.test.ts:83` (экран и уведомление без представления) |
| `:37` канал показывает набор по умолчанию | удалить | отменённое поведение: представления «на весь набор» нет, реестр — на модуль |
| `:43` представление ставит узел под приложением | удалить | отменённое: рёбер показа нет |
| `:55` экран вне сторис приложения не требует представления | удалить | отменённое: UI-06 — по модулю целиком (строже) → `chat-views.test.ts:83` |
| `:67` представление первого приложения не закрывает второе | удалить | полнота на приложение → `app-chat-views.test.ts:121`, `app-code-loaders.test.ts:105` |
| `ui-rules.test.ts:8` | → G-02 | состав правил ядра |
| `ui-graph-provider.test.ts:156` | → G-01 | состав видов ядра |
| `chat-graph-provider.test.ts:178` рёбра от трёх приложений | удалить | цели показа в графе → рёбер нет (D-UI-118); полнота — V-02, V-07 |
| `:242` один поставщик…, заглушки представления нет | переписать | без условия о `StubViewProvider` (класса нет) |
| `:275` среди правил CH-01 и CH-02 | удалить (дубль) | состав `rules()` статичен → G-03 (`:637`) |
| `:308` (G-01 фазы 5) перекрытый реестр — те же семь целей | удалить | мост фазы 5; перекрытие в сборке → `app-chat-views.test.ts:129` |
| `:461` реестр представлений другого набора | удалить | поля нет; сверку области держат потребители (`conversations.test.ts`, V-08) |
| `:526` набор примеров другой | → C-18 | сверка набора примеров переехала в класс |
| `:637` ровно CH-01, CH-02, CH-03 | → G-03 | — |
| `example-limits.rule.test.ts:181`…`:577` (15) | → C-01…C-15 | мера прежняя, вызов — класс |
| `example-limits.rule.test.ts:599` строка о возможностях не по схеме | → C-16 | отменённое: возможности — тип теста, не свойства узла; не по схеме — бросок |
| `example-limits.rule.test.ts:634` (G-02 фазы 5) | → C-17 | «цель вне сборки не меряется» → «модуль вне сборки не меряется» |
| `chat-examples.test.ts` (8) | перенос; `:346` переписан | — |
| `community-capabilities.rule.test.ts:210` | → G-04 | часть CH-01 отменена → C-16, `chat-graph-provider.test.ts:484` (бросок конструктора) |
| `page-graph-provider.test.ts:195` семь рёбер | удалить | → `page-views.test.ts:59`, `app-page-views.test.ts:81` (полнота конструктором) |
| `page-graph-provider.test.ts:261` реестр другого набора | удалить | поля нет |
| `page-graph-provider.test.ts:338` маршруты, рёбра двух приложений | переписать | без рёбер показа: маршруты и `opens` каждого приложения — свои |
| `examples/web/src/server/example-web.arch.test.ts:37` рёбра к пяти экранам и двум уведомлениям | удалить | полнота DOM → `example-views.test.ts:93`, `:180` |
| `example-web.arch.test.ts:49` второго ребра нет | удалить | «два для» → `example-views.test.ts:123` |
| `example-telegram-preview.test.ts:220` CH-01…CH-03 и TG — код 0 | удалить (дубль) | граф Telegram на тех же точках → `telegram-graph-provider.test.ts:73`; лимиты представлений Telegram → E-02 |
| `checks/package-manifest.chat-ui.test.ts:38`, `:55`, `:68` | переписать | составы входов по Б-4, Б-6 |
| `core-import-scanner.web-ui.test.ts:195` | переписать | без `view/` в разрешённых (Б-11) |

## Места-потребители (`bfe38bc`)

**Поля `views` и `examples` у спек графа:**
- `chat-ui`:
  - `testing/example/example-dialog.arch.ts:26-30`, `:61-91`;
  - `src/graph/chat-graph-provider.test.ts:53-64`, `:83`, `:101-112`, `:136-141`, `:452-537`, `:622-640`;
  - `src/graph/rules/entry-point.rule.test.ts:18`, `:29-31`, `:43`, `:50`, `:67`;
  - `src/graph/rules/community-capabilities.rule.test.ts:25`, `:31-41`, `:86`, `:94`, `:112`, `:323`;
  - `src/community/community-manifest.test.ts:16`, `:27`, `:96`, `:101`;
  - `src/graph/chat-examples.test.ts:39`, `:351-381`.
- `tg-bot`:
  - `testing/telegram-graph-scene.ts:4-16`, `:37-42`, `:51-52`, `:68`, `:78`;
  - `testing/example/example-telegram-preview.test.ts:219-238`;
  - тесты правил TG — только через `telegramScene` (`src/graph/rules/telegram-*.rule.test.ts`, `src/graph/telegram-graph-provider.test.ts`), правки не нужны.
- `web-ui`:
  - `testing/example/example-pages.arch.ts:8`, `:38`;
  - `src/graph/page-graph-provider.test.ts:25`, `:29`, `:145-168`, `:225-229`, `:245-279`, `:303-317`, `:338-380`;
  - `page-graph-provider.rules.test.ts:32-34`, `:120-129`;
  - `page-graph-provider.url-rules.test.ts:107`, `:131`, `:191-194`, `:343-348`, `:750-755`.
- `examples/web/src/server/example-web.arch.ts:10`, `:12-18`, `:42`; `example-web.arch.test.ts:9-20`, `:37-53`.

**Вид ребра и чтение:**
- ядро:
  - `ui-kinds.ts:30`, `:42`, `:150-154`;
  - `ui-graph-reader.ts:19`, `:181-197`;
  - `ui-rules.ts:18`, `:50`;
  - `rules/screen-without-presentation.rule.ts`;
  - `testing/ui-graph.fixture.ts:15-65`, `:78`;
  - `testing/fixtures.ts:7`;
- `chat-ui/src/graph/rules/example-limits.rule.ts:57-70`.

**`presented()`:** `app-chat-views.ts:82-89`, `app-page-views.ts:67-74`, `app-example-views.ts:95-103`; чтение — `chat-graph-provider.ts:194`, `page-graph-provider.ts:74`, `example-limits.rule.ts:63`.

**`ChatExamples` и `ExampleLimitsRule`:** `packages/chat-ui/src/index.ts:41-46`; `chat-graph-provider.ts:31`, `:102-110`; `chat-graph-provider.types.ts:5`, `:33-37`; тесты — выше.

**Составы входов:**
- `checks/package-manifest.chat-ui.test.ts`:
  - `:11-36` (`CHAT_UI` без `ChatExamples`);
  - `:55-66` (`chat-ui/testing` плюс `ChatExamples`, `ExampleLimits`);
  - `:68-84` (`fixtures` — девять, без `StubViewProvider`; имя теста «ровно девять»);
- шапка `:3-9`, имя теста `:39`.

**Проверки репо:** `checks/core-import-scanner.ts:198-206`; `checks/core-import-scanner.web-ui.test.ts:194-224`.

## Было → станет

| Где | Было | Станет |
|---|---|---|
| `ChatAppSpec` / `ChatGraphSpec` | `{ app, views, capabilities, entryPoints?, community? }` / `{ apps, examples }` | `{ app, capabilities, entryPoints?, community? }` / `{ apps }` |
| `ChatGraphProvider.rules()` | CH-01, CH-02, CH-03 | CH-02, CH-03 |
| `PageAppSpec` | `{ app, views: PagePresentedViews, routes }` | `{ app, routes }` |
| граф | рёбра показа от каждого приложения ко всем Def модулей сборки | рёбер показа нет, вида нет в `UI_KINDS` |
| UI-06 | правило графа + `UiCompleteness` | только `UiCompleteness` (конструкторы) |
| CH-01 | `ExampleLimitsRule` (`GraphRule`) в `ChatGraphProvider`, примеры — до графа, `await` в `.arch.ts` | `ExampleLimits` в `dmg-ui/chat-ui/testing`, вызов — тест единицы; `ArchApp` синхронен |
| `ChatExamples` | `dmg-ui/chat-ui`, `src/graph/` | `dmg-ui/chat-ui/testing`, `testing/limits/` |
| `dmg-ui/testing/fixtures` | десять имён, с `StubViewProvider` | девять |
| сборки `App*Views` | `presented()` (мост) | нет |
| строки CH-01 | `CH-01: приложение <app>: …` (префикс — от отчёта), «возможности не по схеме» строкой | `CH-01: приложение <app>: …` или `CH-01: набор <set>: …` (префикс — от класса), возможности не по схеме — бросок |
| тест ФР-9 | — | `ui-layers.units.test.ts`, U-01…U-06 |

## Сохраняемое поведение

- **Граф кроме рёбер показа — прежний:** узлы, остальные рёбра, свойства `chatMessenger` (`chat-graph-provider.test.ts:157`, `:285`), версии поставщиков.
- **`arch:check` учебных `.arch.ts` чист:** `example-dialog.arch.test.ts:18`, `example-web.arch.test.ts:23`, `:33`, `example-pages.arch.test.ts:15`, `:25`.
- **Броски конструкторов прежние, тексты не меняются:**
  - `ChatGraphProvider` — повтор приложения, возможности не по схеме, точка на несуществующий вход (`chat-graph-provider.test.ts:449`, `:484`, `:504`);
  - `PageGraphProvider` — повтор, разные наборы (`page-graph-provider.test.ts:255`, `:272`).
- **Строки CH-01 сборки приложения дословно прежние** (C-01…C-15 сверяют регулярками старых тестов); CH-02, CH-03, PG, TG, правила UI графа не меняются.
- **Снимки** `__snapshots__` — без изменений.
- **Тесты, на которые ссылается `docs/guides/frontend-tasks.md`, не переименовываются** (`guide-tasks`): `acceptance/channels-story.test.ts`, `conversation-steps.test.ts`, `page-client.test.ts`, `page-overlay.test.ts`, `telegram-{back,disabled,fields,help}-story.test.ts`, `browser/*.browser.test.ts`. Фаза их не трогает.
- **Тесты, закрепляющие состав** (grep по `*.test.ts` всего репо):
  - меняются по брифу:
    - `checks/package-manifest.chat-ui.test.ts:11-36`, `:55-66`, `:68-84`;
    - `packages/core/src/graph/ui-rules.test.ts:8-17`;
    - `ui-graph-provider.test.ts:156-182`;
    - `chat-graph-provider.test.ts:275`, `:637`;
    - `checks/core-import-scanner.web-ui.test.ts:194-224`;
  - не меняются:
    - `page-graph-provider.test.ts:144`, `:163`;
    - `checks/package-manifest.web-ui.test.ts`;
    - `checks/rule-catalog.test.ts:101-113` (`RULE_PREFIXES` прежний), `:198-204` (строки `rules.md` ↔ ID в коде — должен остаться зелёным).
- **Проверки репо:**
  - `ChannelWordScanner` — ядро, включая `ui-layers.units.test.ts`;
  - `CoreImportScanner` — зона `chat-ui/testing` для `testing/limits/`;
  - NM-01 (`checks/repo-file-names.test.ts`) — зона `channels` для `packages/chat-ui/testing`: файлы без вида, тест рядом;
  - `TrackReferenceScanner`, `DocsLinkChecker` — у перенесённых файлов нет ссылок из документов (`rg 'graph/rules/|graph/chat-examples|ui-graph.fixture' docs README.md llms.txt` — пусто).

## Внешние зависимости

- **`dmg-core@4fb9e13` без изменений:**
  - `dmg-core/testing` — `Monorepo`, тип `FixtureManifest` (`node_modules/dmg-core/src/testing/index.ts:11-15`), `ExampleAppDef`;
  - `dmg-core/arch` — `ArchChecker.of(app).check()` → `Violation` (`rule`, `file`, `format()`), тип `ArchApp`;
  - ARC-14…ARC-16 — `src/arch/unit-checker.ts`;
  - `UnitMap` читает `workspaces` через `Bun.Glob(<шаблон>/package.json)` (`unit-map.ts:33-37`).
- **Внутри `dmg-ui`:** `chat-ui/testing` → `dmg-ui/chat-ui`, `dmg-ui`; `tg-bot/testing` → `dmg-ui/chat-ui/testing` (`ChatExamples`, `ExampleLimits`). Направления прежние (`PackageDirections`).
- Чужих Def, inbound и адаптеров нет.

## Правила (ID)

- `dmg-core`: ARC-13, ARC-14, ARC-15, ARC-16, TST-08, CODE-04, ERR-07.
- `dmg-ui`:
  - правила: UI-06, UI-20, UI-28…UI-34, CH-01, CH-02, CH-03, NM-01;
  - решения: D-UI-57, D-UI-58, D-UI-60, D-UI-99, D-UI-100 (слова канала), D-UI-117, D-UI-118.
- Проверки репо: `RuleCatalog`, `ChannelWordScanner`, `CoreImportScanner`, `PackageManifest`, `PackageDirections`, `TrackReferenceScanner`, `DocsLinkChecker`, `GuideTaskChecker`, `repo-file-names`.
- Новые номера:
  - DEBT-UI-60 — только при В-1 → A;
  - новых `D-UI`, правил и префиксов нет: `CH` уже в `RULE_PREFIXES`, `numbering.md` §2.

## Что берут следующие фазы

- **7:**
  - E-01 и E-02 переезжают вместе с учебным проектом. При В-1 → A они живут в тесте раннера (оболочки): в слое `fe-<канал>` тест модуля не возьмёт реестр соседа мимо `public.ts` (UI-32).
  - `.arch.ts` → `<имя>.graph.ts` раннеров со слоями — ARC-16 держит вход графа (критерий 4 целиком).
  - Зона графа `chat-ui` в `CoreImportScanner` — при пересмотре зон (Т-5).
- **9:**
  - `channel-package.md:132` (ребро показа), `:162` (`ChatExamples` из корня);
  - `messenger-package.md:75` (спека с `examples`), `:81`, `:143`;
  - `web-channel.md:200` (`PagePresentedViews`);
  - `naming.md:96` (`example-limits.rule.ts`);
  - `llms.txt:12` (ребро показа), `:23` (UI-01…UI-27 — UI-06 не правило графа);
  - `README.md:54` («десять» → «девять»);
  - `concepts/frontend-layers.md:13` (GR-UI-01: «единица проверяет себя тестом (UI-06, CH-01, NM-01) без оболочки» — при В-1 → A уточнить по DEBT-UI-60);
  - пометки D-UI-34, D-UI-69 о составе `fixtures`;
  - «Что сломано в `0.6.0`» — `StubViewProvider`, перенос `ChatExamples`, `ExampleLimits`;
  - найдено в 6a и ревью: `channel-package.md:35`, `:118-122`, `:139`, `:151`, `:167`, `:236`, `:247` (абзац CH-01: «сцена меняет одно поле `ChatAppSpec`»); `messenger-package.md:26`, `:75` (DEBT-UI-23); `web-channel.md:197`; D-UI-58 (`decisions.md:301`, DEBT-UI-23).
- **10:** удалённые тесты фазы — списком в `summary.md` (таблица «Судьба»); `dmg-core`: у нарушений ARC-14…16 `Violation.file` пуст (`unit-checker.ts`, `new Violation(rule, message)`).

## Вопросы

**Стратегический:**

- **В-1. Лимиты мессенджера у фронт-модуля, вынесенного без оболочки** (расхождение 1).
  - **Ситуация.** Команда раздела «Задачи» уносит свой фронт мессенджера в отдельный репозиторий (GR-UI-01). Полноту своих реестров она проверяет сама. А чтобы померить, влезают ли её экраны в лимиты Telegram (CH-01), сегодня нужна сборка всего приложения или всего набора — с реестрами чужих модулей, которых у неё нет. Лимиты она увидит только в тесте оболочки, у команды канала.
  - **Для кого важно:**
    - **программист раздела** — узнает о слишком длинном тексте позже, в чужом репозитории;
    - **платформа** — честность обещания GR-UI-01 в D-UI-118 и концепте.
  - **A (рекомендую): CH-01 на сборке приложения или набора, как задано в фазе 5.**
    - Пара без оболочки лимитов не меряет: запись DEBT-UI-60 с триггером «первый реальный вынос».
    - Текст D-UI-118 приводится к правде (Б-9).
    - Цена — ноль сейчас.
    - Переиграть дёшево: B добавляется сверху, без слома (новая область сборки и сбор примеров по ней).
  - **B: область «один модуль» сейчас.**
    - `ofModule(set, реестр)` у `AppChatViews` и `AppCodeLoaders`; превью и `ChatExamples.collect` принимают её; исполнитель, `UiNotifier`, беседа и страничный клиент её отвергают — иначе второй путь сборки обходит отказ «вне приложения» (замечание ревью фазы 5, `phase-5.md:624`).
    - Цена: ещё одна часть фазы, около 12 тестов, правка сверки области у шести потребителей.
    - Выгода — GR-UI-01 полон для CH-01 уже в `0.6.0`, хотя вынос вживую не проверяется (Р-14).
  - **C: класс принимает реестры модуля без сборки.**
    - Нужен второй способ найти представление по `id` рядом со сборкой.
    - Не рекомендую: второй механизм.
  - Без ответа — A (решение по таймауту допустимо: исправить после трека дёшево, без данных и выкатки).

**Тактические — оркестратор решает сам, рекомендации уже в Б-:**

- **Т-1. Имя класса CH-01.**
  - **A (рекомендую):** `ExampleLimits` — по прецеденту `ExamplePreview` (примеры Def), файл продолжает `example-limits.*`.
  - B: `ChatExampleLimits`.
  - C: `MessengerLimits`.
  - Переиграть дёшево до тега.
- **Т-2. `ChatExamples`.**
  - **A (рекомендую):** во вход `dmg-ui/chat-ui/testing`: рабочему коду он не нужен (Б-4).
  - B: остаётся в корне, каталог `src/examples/`.
  - Переиграть дёшево: экспорт.
- **Т-3. Возможности не по схеме у `ExampleLimits`.**
  - **A (рекомендую):** бросок, как у `ChatGraphProvider`.
  - B: строка `CH-01: <область>: возможности мессенджера не по схеме`.
- **Т-4. Место строк UI-06 и CH-01 в `rules.md`.**
  - **A (рекомендую):** новый раздел «Проверки единицы».
  - B: строки на прежних местах в таблицах графа (как было в тексте брифа фазы 3).
- **Т-5. Зоны графа в `CoreImportScanner`.**
  - **A (рекомендую):** ужесточить только зону `web-ui` (Б-11); зону `chat-ui/src/graph` не заводить — пересмотр зон в фазе 7.
  - B: завести и её сейчас.
- **Т-6. Место теста 6b.**
  - **A (рекомендую):** `packages/core/src/graph/ui-layers.units.test.ts` — грань `ui-layers.ts`.
  - B: сценарий `packages/core/testing/frontend-unit-story.test.ts`.
- **Т-7. `example-telegram-preview.test.ts:220`.**
  - **A (рекомендую):** удалить как дубль, E-02 — в новом файле теста сборки Telegram.
  - B: переписать на месте.
- **Т-8. `workspaces` фикстуры 6b.**
  - **A (рекомендую):** явный список каталогов.
  - B: шаблоны `platform/*`, `frontend/*`, `frontend/*/*`, `runners/*`. Поведение Bun на каталоге без `package.json` под шаблоном (`frontend/todo`) не проверено.

## Критерии приёмки

1. `bun run check` и `bun run browser` зелёные после 6a; `bun run check` — после 6b. Число тестов — база 5369 плюс и минус по Б-15. Каждое удаление — строкой в отчёте по таблице «Судьба»; `git diff --numstat bfe38bc` проверен на удалённые тесты.
2. Пусто:
   - `rg -n "presents|presentedBy|presented\(\)" packages examples checks`;
   - `rg -n "PagePresentedViews|StubViewProvider|ExampleLimitsRule|ScreenWithoutPresentationRule|isUnder|ExampleLimitsSpec" packages examples checks`;
   - `rg -n "ChatExamples" packages/chat-ui/src` (Т-2 → A).
3. `rg -n "readonly id = 'CH-01'" packages` — только `packages/chat-ui/testing/limits/example-limits.ts`; `rg -n "readonly id = 'UI-06'" packages` — только `packages/core/src/runtime/ui-completeness.ts`.
4. Тесты C-01…C-19, E-01, E-02, G-01…G-05 есть и зелёные. Критерий 5 spec (CH-01 ловит превышение лимита тестом единицы) — C-01, C-03, C-07.
5. `rg -n "^(export )?(const|let) [^=]+= await |^await " packages examples -g '!*.test.ts'` — только `examples/web/src/server/main.ts`, `examples/tg-bot/src/main.ts`. В `debt.md` нет DEBT-UI-23; «Последний выданный ID» равен максимуму (`rule-catalog.test.ts:221`).
6. Составы входов:
   - `dmg-ui/chat-ui` — без `ChatExamples`;
   - `dmg-ui/chat-ui/testing` — плюс `ChatExamples`, `ExampleLimits`;
   - `dmg-ui/testing/fixtures` — девять имён.
7. `rules.md`: строки UI-06 и CH-01 по Б-8, `checks/rule-catalog.test.ts:198` зелёный. D-UI-118 по Б-9: `awk '/^\*\*D-UI-118\./,/^\*\*D-UI-119\./' docs/decisions.md | rg -iw 'фаз|spec|бриф|conductor'` — пусто. `git -C ~/dev/tools/dmg/dmg-ui diff --stat bfe38bc -- docs` — только `docs/decisions.md`, `docs/reference/rules.md`.
8. `dmg-core` не менялся: в `package.json` — `#4fb9e139a48c08b57a455ed2ec758be6a2abbbc0`; `git -C ~/dev/tools/dmg/dmg-core status --short` пуст.
9. 6b: U-01…U-06 есть и зелёные; U-01 — без нарушений ARC-13…ARC-16 и UI-28…UI-34; в `ui-layers.units.test.ts` нет слов канала (`ChannelWordScanner` зелёный).
10. Тест ФР-9 зелёный (критерий 4 spec, часть «тест ФР-9»); `Monorepo` — из `dmg-core/testing`, своей фикстуры мини-монорепо в `dmg-ui` нет.
11. Ревью без `error`:
    - нет второго механизма показа в графе и исключений в проверке;
    - тексты CH-01 и UI-06 по Б-2 и Б-8;
    - удаления против таблицы «Судьба»;
    - в ядре нет слов канала.

## Решения оркестратора

- Т-1…Т-8 → A (рекомендации брифа; тактика, переиграть дёшево до тега).
- Эскалация red-тестов 6a: ссылка `docs/guides/channel-package.md:247` на перенесённый `example-limits.rule.test.ts` — автор 6a меняет её на `testing/limits/example-limits.test.ts`; критерий 7 допускает этот файл в `docs`, абзац о CH-01 — фаза 9.
- В-1 → A по таймауту (herald `q_zsythtsdy0`): CH-01 на сборке приложения или набора, DEBT-UI-60, D-UI-118 по Б-9. Переиграть — B сверху, без слома.

## Отчёты

### 6a — red-тесты (`dmg-test-designer`, Opus)

- C-01…C-19, перенос `chat-examples.test.ts` (`:346` переписан), E-01, E-02 (новый файл), G-01…G-05, составы входов; потребители — на спеки без `views`/`examples`. Красные по сути: нет экспорта `ChatExamples`/`ExampleLimits`, UI-06 и вид ребра на месте, спеки требуют `views`.
- Удалено 15 (по таблице «Судьба»), добавлено 4 → ожидается 5358 pass / 265 файлов (совпадает с Б-15).
- Отклонения: C-01 проверяет и `id === 'CH-01'`; C-09, C-16, C-18 — строка целиком; C-17 сверяется и со сборкой набора; C-12 — один вызов на одну сборку; область «приложение» — через `AppChatViews.of(<app>, …)`.
- Эскалация — ссылка `channel-package.md:247` («Решения оркестратора»). Дублей вне границ нет.

### 6a — реализация (автор пакета, Opus), `dmg-ui@6f28acf`

- По Б-1…Б-11; `check` 5358 pass / 265 файлов, `browser` 43/9 (прогон оркестратора); grep-критерии 2, 3, 5–8 выполнены; red-тесты не правились.
- Отклонения: `ExampleLimits.check` → `string[]` (red-тест `chat-examples.test.ts:382` не проходит tsc с `readonly`); путь импорта `ScreenLimits` в `src/view/screen-composer-disabled.test.ts:14` (потребитель вне списка); подпись ссылки `channel-package.md:247`; `rules.md:3` — текстом, без якоря.
- В фазу 9: `messenger-package.md:75` (`examples` у спеки, DEBT-UI-23), упоминание DEBT-UI-23 в D-UI-58, абзац CH-01 в `channel-package.md:247`.

### 6b — тест (`dmg-test-designer`, Opus, high), `dmg-ui@38b0bac`

- `ui-layers.units.test.ts`, U-01…U-06 зелёные с первого прогона; `check` 5364 pass / 266 файлов (прогон оркестратора). U-01 проверен временными нарушениями (UI-32, UI-34, ARC-14 сработали), проверочный файл удалён.
- U-04 даёт пять строк ARC-16 (все реализации из `main.ts`), тест сверяет список целиком.
- Отклонения: у нарушений ARC-14…16 из `UnitChecker` поле `Violation.file` пусто — отбор по `rule` и префиксу строки; `describe` без «Р-11» (ссылка на spec); пустые `src/index.ts` у пакетов без файлов в Б-12 и `card.ts` для U-05.
- Находка `dmg-core` (`Violation.file` у ARC-14…16) — в сверку фазы 10.

### Ревью (`dmg-reviewer`, Opus), `bfe38bc..38b0bac`

- 0 error, 1 warning, 4 nit. Снятое по Б-1 — целиком, второго механизма показа нет; тексты CH-01 и UI-06 совпадают с кодом; 15 удалений сверены с «где покрыто» (сдвиги: бросок «не по схеме» — `chat-graph-provider.test.ts:335`, сверка области — `conversations.test.ts:1191`, `:1199`); импорт src-теста из `testing` допустим.
- Принято к правке: warning — плейсхолдер `<m>` занят дважды и неопределённые `<длина>`, `<предел>`, `<единица>`, `<max>` в `rules.md`; nit — якорь `rules.md:3`, `readonly` у `ExampleLimits.check`, `linesOf` (файл — только с правилом), закреплённый красный случай UI-32 в 6b (U-07).
- Вне границ → фаза 9 (раздел «Что берут следующие фазы»). Дублей вне границ нет.
