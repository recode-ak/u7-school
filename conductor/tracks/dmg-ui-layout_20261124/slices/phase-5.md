# Бриф среза: dmg-ui / фаза 5 — реестры на модуль (5a — код экранов и исполнитель, 5b — представления и каналы)

- **Spec:** ФР-4, Р-5, критерий 5 (без CH-01).
- **План:** «Фаза 5», задачи 5a и 5b, критерии приёмки. Граница — «Фаза 6»: снятие `views`, `examples`, `presents`, `presented()`, правила графа UI-06, класс CH-01, строка UI-06 в `rules.md`, DEBT-UI-23.
- **Контракт:** D-UI-118 (`~/dev/tools/dmg/dmg-ui/docs/decisions.md:86-100`). Строка UI-06 и Б-6, Б-15 брифа фазы 3 («Номера правил», «Что из решений берут фазы 4–9»).
- **Репо и база:** `~/dev/tools/dmg/dmg-ui`, база `62b30ac`. `dmg-core` `4fb9e13` по `git+file` не меняется: реестры — рантайм `dmg-ui`.
- **Базовая линия:** `check` — 5325 pass / 0 fail / 262 файла (ревью фазы 4). `browser` — 43 pass / 9 файлов (фаза 3); оркестратор перепрогоняет его перед 5a.
- **Гейт части:** `bun run check` и `bun run browser`. Обе части трогают клиент `examples/web`: 5a — `example-page.ts`, 5b — реестр на DOM. `smoke` до тега `dmg-core` не запускается (ловушка фазы 3: требует `#v*`).
- Черновик — `dmg-tech-lead` (Opus), 2026-11-25.

## Расхождения spec/plan с кодом

1. **`UiServer` код не принимает.**
   - Загрузчики берёт `UiNotifier`: `UiServerSpec` (`packages/core/src/server/server.types.ts:78-84`) без `codes`, `UiNotifierSpec.codes` (`:88`).
   - D-UI-118 и ФР-4 называют `UiServer`. Правка текста — Б-13.
2. **`PageClient` и `ChatExamples` — потребители кода, а не представлений.**
   - `PageClientSpec` (`packages/web-ui/src/client/page-client.types.ts:54-62`): «представлений клиент не берёт».
   - `ChatExamplesSpec` (`packages/chat-ui/src/graph/chat-examples.types.ts:9-13`) — `{ set, codes, context }`.
   - План кладёт их в 5b (`plan.md:195`). На деле это 5a; в 5b остаются представления: `PageText`, `PageRenderer`, `PageTextPresenter`.
3. **Модули приложения по одним «сторис и уведомлениям» (D-UI-118) не годятся.**
   - В 19 тестовых файлах приложения UI заданы с `stories: []` и входами на экраны, например `conversation-disabled.test.ts:121-139`.
   - У таких приложений модулей не было бы, и исполнитель не открыл бы ни одного входа.
   - Решение — Б-4, вопрос — Т-2.
4. **Регулярка плана `CodeLoaders\.of\(.*Set|…` пропускает первый аргумент `set` и `scene.set`.** Таких мест семь:
   - `conversation-exit.test.ts:248`;
   - `screen-instance.test.ts:859`;
   - `screen-preview.test.ts:102`, `:374`;
   - `screen-runtime.door-hint.test.ts:164`;
   - `ui-notifier.test.ts:84`;
   - `packages/core/testing/ui-cut-scene.ts:89`.

   Настоящая гарантия — `tsc`: `AnyUiSetDef` и `AnyUiModuleDef` структурно не совместимы. Критерий дополнен (критерий 3).
5. **Реестры представлений ключуются по `id` через `UiIds(set)`** (`packages/chat-ui/src/view/chat-views.ts:194-196`, `packages/web-ui/src/view/page-views.ts:308`). У модуля набора нет, ключ — Def. Перевод `id` → Def → модуль делает сборка (Б-3).
6. **Набор целиком строка UI-06 брифа фазы 3 не покрывает.** Без приложения работают превью, исполнитель без приложения, `ChatExamples`, `ExamplePreview`. Нужна сборка набора и её тексты (Б-5).
7. **Четвёртый реестр — `ExampleViews` в `examples/web`** (`examples/web/src/view/example-views.ts:13`, реестр на DOM). ФР-4 его не называет; он передаётся поставщику графа как `views` (`example-web.arch.ts:42`). Вопрос — Т-3.
8. **`ExampleTelegramPreview` перекрывает реестр всего набора** (`packages/tg-bot/testing/example/example-telegram-preview.ts:97`, `this.views.over([spy])`). После Б-11 перекрытие делается у реестра модуля, сборка собирается заново.
9. **Снимок с экраном вне сборки даёт бросок вместо отказа.**
   - `restore` декодирует адрес по всему набору (`packages/core/src/runtime/screen-runtime.ts:59-62`), затем `codes.screen` (`:83`).
   - Экран модуля вне сборки приложения — внешние данные. Без Б-7 был бы бросок, а не отказ (ERR-01).
10. **Узел бесед собирает исполнитель лениво** — на собеседника, `conversations.ts:272-284`.
    - Сборка не той области вскрылась бы только на первом сигнале.
    - Сейчас конструктор сверяет только набор представлений (`:73-78`).
    - Решение — своя сверка в конструкторе (Б-6).
11. **`exampleCodes()` и `exampleDialogViews` построены на весь набор.**
    - Приложения без модуля `users` — `ExampleTrimmedUiAppDef`, `ExampleWindowedUiAppDef`, `ExampleStubUiAppDef`, `ExampleMenuTrimmedStubUiAppDef` (`packages/core/testing/ui-app.fixture.ts:67-80`) — при сверке области (Т-1) такую сборку не примут.
    - Решение — учебные сборки как функции области (Б-10).
12. **Граф ждёт одну сборку на три приложения.**
    - Учебный граф диалога отдаёт один реестр трём приложениям (`packages/chat-ui/testing/example/example-dialog.arch.ts:62-89`).
    - Тест `chat-graph-provider.test.ts:180-187` ждёт семь целей `presents` у каждого.
    - Мост — Б-8: граф получает сборку набора, сверка набора у поставщиков прежняя.
13. **`RuntimeKit` лежит во входе `dmg-ui/testing/fixtures`** (`packages/core/testing/fixtures.ts:8-12`), а не в `dmg-ui/testing`, как в ФР-4. Состав входа — ровно десять имён (`checks/package-manifest.chat-ui.test.ts:68-84`) — не меняется.

## Границы

**Трогаем (`dmg-ui`):**
- **Ядро:**
  - `packages/core/src/runtime/code-loaders.ts`, `screen-runtime.ts`, `screen-runtime.types.ts`, `screen-preview.ts`, `screen-preview.types.ts`;
  - новые: `module-registries.ts`, `app-code-loaders.ts`, `ui-completeness.ts` (и `.types.ts` по нужде);
  - `packages/core/src/server/server.types.ts`, `ui-notifier.ts`;
  - `packages/core/src/index.ts`.
- **Помощники ядра:**
  - `packages/core/testing/example/example-codes.ts`; новые `example/todo/todo-codes.ts`, `example/users/users-codes.ts`;
  - `ui-runtime.fixture.ts` (`RuntimeKit`), `ui-cut-scene.ts`, `ui-arch.ts` (`UiScene.module`);
  - `preview/example-preview.ts`, `preview/example-preview.types.ts`.
- **`chat-ui`:**
  - `src/view/chat-views.ts`, новый `src/view/app-chat-views.ts`, `src/view/screen-composer.ts`;
  - `src/dialog/dialog-renderer.ts`;
  - `src/conversation/conversation.types.ts`, `conversations.ts`, `conversation.ts`, `conversation-replies.ts`, `conversation-notices.ts`;
  - `src/graph/chat-graph-provider.ts`, `chat-graph-provider.types.ts`, `chat-examples.ts`, `chat-examples.types.ts`;
  - `src/graph/rules/example-limits.rule.ts`, `example-limits.types.ts`, `screen-limits.ts`;
  - `src/index.ts`;
  - `testing/example/*.views.ts`, `testing/index.ts`.
- **`tg-bot`:** `testing/example/example-telegram.views.ts`, `example-telegram-preview.ts`.
- **`web-ui`:**
  - `src/view/page-views.ts`, новый `src/view/app-page-views.ts`, `page-renderer.ts`, `page-text-presenter.ts`;
  - `src/client/page-client.types.ts`, `page-text.ts`;
  - `src/graph/page-graph-provider.types.ts` (тип `views`), `src/index.ts`;
  - `testing/example/*.views.ts`.
- **`examples/web`:**
  - `src/view/example-views.ts`, новый `app-example-views.ts`, `example-web.views.ts`, `region-frame.ts`, `inbox-dom.ts`, `inbox-model.ts`;
  - `src/client/example-page.ts`;
  - `src/server/example-web.ts`, `example-web.arch.ts`;
  - `src/testing/example-world.ts`.
- **`examples/tg-bot`:** `src/example-bot.ts`.
- **Приёмка:** `acceptance/support/acceptance-world.ts`.
- **Тесты:** все места раздела «Места-потребители», тесты затронутых файлов — целиком (TST-08).
- **Проверки репо:** составы входов — `checks/package-manifest.test.ts:55-87`, `package-manifest.chat-ui.test.ts:11-36`, `:55-66`, `package-manifest.web-ui.test.ts:44-69`.
- **Документы:** `docs/decisions.md` — только D-UI-118 (Б-13).

**Не трогаем:**
- `dmg-core`;
- `UiGraphProvider`, `UiGraphReader`, вид ребра `presents`, правило графа UI-06 и его тесты (`screen-without-presentation.rule.ts`, `.test.ts`);
- поля `views` у `ChatAppSpec`/`PageAppSpec`, `examples` у `ChatGraphSpec` и тип `PagePresentedViews` — остаются (Б-8);
- `rules.md` — фаза 6; гайды, `naming.md`, `README.md`, `llms.txt` — фаза 9;
- раскладку файлов — фаза 7; `debt.md`; `package.json`, `UI_VERSION`.

**Запреты:**
- `TrackReferenceScanner`: тексты D-UI-118 и комментарии без ссылок на spec, фазы, бриф, `conductor/`.
- `ChannelWordScanner` в `packages/core/src`, включая тесты: нет `chat`, `page`, `button`, `bot` (в том числе внутри camelCase — `ChatViews`, `PageViews`), нет основ «страниц», «сообщени», «кнопк», «чат», «бот».
  - Имя реестра в отказе ядро получает параметром.
  - В комментариях ядра — «представления канала», а не «страничный клиент».

**Долг:**
- Временный мост до фазы 6 — `presented()` у сборок представлений и поля `views` у спек поставщиков графа (Б-8).
- Записи в долг нет: мост снимает фаза 6, её критерий — `rg 'presented\('` пуст.
- DEBT-UI-23 и DEBT-UI-29 не гасятся.

**Документы:** срез `dmg-core` не правит. `dmg-ui` — только D-UI-118. Гайды отстают от API до фазы 9: машинно их держит только `frontend-tasks.md` (`guide-tasks`), а его цитаты фаза не задевает (раздел «Сохраняемое поведение»).

## Решения брифа

- **Б-1. Классы и места.**

  | Класс | Пакет, файл | Роль | Ключ |
  |---|---|---|---|
  | `CodeLoaders` | ядро, `runtime/code-loaders.ts` | реестр кода модуля | Def |
  | `ChatViews` | `chat-ui`, `view/chat-views.ts` | реестр представлений модуля в мессенджере, `over` | Def |
  | `PageViews` | `web-ui`, `view/page-views.ts` | реестр представлений модуля на странице | Def |
  | `UiCompleteness` | ядро, `runtime/ui-completeness.ts` | проверка полноты, `readonly id = 'UI-06'` | — |
  | `ModuleRegistries<R>` | ядро, `runtime/module-registries.ts` | общая сборка: область, модули области, Def → реестр модуля, `UiIds` | Def |
  | `AppCodeLoaders` | ядро, `runtime/app-code-loaders.ts` | сборка кода | Def |
  | `AppChatViews` | `chat-ui`, `view/app-chat-views.ts` | сборка представлений мессенджера | `id` |
  | `AppPageViews` | `web-ui`, `view/app-page-views.ts` | сборка представлений страницы | `id` |
  | `ExampleViews`, `AppExampleViews` | `examples/web/src/view/` | реестр модуля и сборка на DOM (Т-3) | Def / `id` |

  - Имя сборки — `App` + имя реестра модуля, по прецеденту `AppReach` («состав приложения»).
  - Новые имена входов: `dmg-ui` — `AppCodeLoaders`, `ModuleRegistries`, `UiCompleteness`; `dmg-ui/chat-ui` — `AppChatViews`; `dmg-ui/web-ui` — `AppPageViews`.
  - `ModuleRegistries` и `UiCompleteness` в корне нужны пакетам каналов и примеру: одна проверка, одна маршрутизация.
- **Б-2. Реестр модуля** (форма, автор уточняет):
  - `CodeLoaders.of(module: AnyUiModuleDef, loaders: readonly CodeLoader[])`; `readonly module`; `screen(def)`, `notification(def)` — кэш и ленивая загрузка прежние.
  - `ChatViews.of(module, presenters)`; `over(presenters): ChatViews`; `module`; `screen(def)`, `notification(def)`.
  - `PageViews.of(module, presenters)`; `module`; `screen(def)`, `notification(def)`.
  - Полей `set` и методов `presented()` у реестра модуля нет.
  - Def вне модуля при поиске — бросок программисту без ID (как прежнее «вне набора»).
- **Б-3. Сборка.**
  - `ModuleRegistries<R extends { readonly module: AnyUiModuleDef }>`:
    - фабрики `of(registry: string, app, list)` и `ofSet(registry: string, set, list)`;
    - поля `set`, `app` (`undefined` у набора), `ids: UiIds`;
    - `registry(def): R` — вне сборки бросок; `find(def): R | undefined`; `registries(): readonly R[]`;
    - статический `required(scope): readonly AnyUiModuleDef[]` (Б-4).
  - Сборки каналов держат `ModuleRegistries` внутри (композиция) и повторяют API прежних реестров, чтобы потребители меняли только тип:
    - `AppCodeLoaders.of(app, modules)`, `.ofSet(set, modules)`; `set`, `app`, `has(def)`, `screen(def)`, `notification(def)`;
    - `AppChatViews` — те же фабрики; `set`, `app`, `screen(id)`, `notification(id)` (нет — бросок с `id`, как сейчас), `registry(def)`, `registries()`, `presented()` (мост, Б-8);
    - `AppPageViews` — плюс `findNotification(id)` (неизвестный `id` — `undefined`, D-UI-55).
- **Б-4. Модули области** — `ModuleRegistries.required(scope)`.
  - **Приложения:** хозяева его сторис, экранов этих сторис, его уведомлений и экранов его входов (`entries[*].address.screen`), в порядке `set.modules`.
  - **Набора:** все его модули.
  - Модуль отрезанной сторис (`AppReach.omitted`) не входит. Экраны ссылок уведомлений не входят: цель ссылки обязана быть в сторис приложения (UI-07, UI-36).
  - Это уточняет D-UI-118 «чьи сторис и уведомления» (расхождение 3). Вопрос — Т-2.
- **Б-5. `UiCompleteness`** — единственный класс с `readonly id = 'UI-06'` в ядре.
  - Конструктор: имя реестра (`CodeLoaders`, `ChatViews`, `PageViews`, `ExampleViews`) и слово записи («загрузчика» / «представления»).
  - Методы:
    - `module(module, defs)` — точное покрытие;
    - `part(module, defs)` — без чужих и двойных, для `over`;
    - `scope(scope, given)` — для сборки.
  - Бросок — одна `Error` со всеми нарушениями, строки через `\n`, порядок: нет → вне → два.
  - Тексты — строка UI-06 брифа фазы 3. Отступления (дёшево, текст отказа):
    - имя реестра есть и в отказе сборки: в одной оболочке собираются код и представления;
    - добавлена форма набора.

  ```text
  UI-06: <реестр> модуля <m>: нет <загрузчика|представления> для <имена через ", ">
  UI-06: <реестр> модуля <m>: <имена> вне модуля
  UI-06: <реестр> модуля <m>: два для <имя>
  UI-06: <реестр> приложения <app>: нет реестра модуля <m>
  UI-06: <реестр> приложения <app>: реестр модуля <m> вне приложения
  UI-06: <реестр> приложения <app>: два реестра модуля <m>
  UI-06: <реестр> набора <set>: нет реестра модуля <m>
  UI-06: <реестр> набора <set>: реестр модуля <m> вне набора
  UI-06: <реестр> набора <set>: два реестра модуля <m>
  ```
  Эти строки фаза 6 переносит в строку UI-06 `rules.md`.
- **Б-6. Где сверялся набор, сверяется область сборки** (Т-1):
  - `ScreenRuntime` (`screen-runtime.ts:27-37`): `codes.set === spec.set` и `codes.app === spec.app` (оба `undefined` — сборка набора);
  - `ScreenPreview` (`screen-preview.ts:33-39`): сборка набора того же набора;
  - `UiNotifier` (`ui-notifier.ts:41-47`): `codes.app === app`;
  - `Conversations` (`conversations.ts:71-78`): `views.app === app` (5b) и `codes.app === app` (5a, расхождение 10).
  - `ScreenRuntimeSpec`, `ScreenPreviewSpec`, `ExamplePreviewSpec` сохраняют `set` и `app?`: меняется только тип `codes`.
  - Без новой сверки: `Conversation`, `DialogRenderer`, `PageText` (сейчас не сверяют). Поставщики графа — мост, Б-8.
- **Б-7. `ScreenRuntime.restore`:** экран снимка вне сборки (`!codes.has(screen)`) — `err({ reason: 'unknownScreen', screen: <id> })`, не бросок (ERR-01). `open` с таким экраном — бросок `AppCodeLoaders` (адрес строит код). Вопрос — Т-7.
- **Б-8. Мост графа до фазы 6.**
  - `ChatAppSpec.views: AppChatViews`, `PageAppSpec.views: PagePresentedViews` — тип прежний, структурный: ему соответствуют `AppPageViews` и `AppExampleViews`.
  - Сверка `views.set !== app.set` у поставщиков прежняя (`chat-graph-provider.ts:68`, `page-graph-provider.ts:49`), область не сверяется.
  - `presented()` — у сборок представлений: `id` всех экранов и уведомлений её модулей.
  - Учебные `.arch.ts` отдают графу сборку набора. Граф, его снимки и `UI_VERSION` не меняются; правило графа UI-06 остаётся и молчит на полных реестрах.
  - Фаза 6 удаляет поле, метод и тип. Работы ей это не добавляет: удаление то же, что по плану.
- **Б-9. Помощники.**
  - `RuntimeKit(codes: AppCodeLoaders = exampleCodes())` — набор и приложение берёт из сборки; параметры `set`, `app` сняты (16 мест, Т-8).
  - `CutKit` — сборка приложения сцены или набора по `withApp`.
  - `UiScene.module` — новое поле (модуль сцены), без нового имени во входе.
  - `ExamplePreview`, `ChatExamples` — тип `codes` (сборка набора).
  - `ExampleTelegramPreview(views: AppChatViews)`: перекрытие шпионом — `views.registry(def).over([spy])`, затем `AppChatViews.ofSet` из `registries()` с заменой.
- **Б-10. Учебные реестры по модулям, на старых местах** (имена — те, что перекладывает фаза 7):
  - **Код:** `example/todo/todo-codes.ts` → `todoCodes(over)`, `example/users/users-codes.ts` → `usersCodes(over)`; `exampleCodes(over = {}, app?)` → `AppCodeLoaders`: без `app` — набора, с `app` — реестры из `ModuleRegistries.required(app)`. `ExampleCodeOverrides` прежний.
  - **Мессенджер:** `todo-chat.views.ts` → `todoChatViews`, `users-chat.views.ts` → `usersChatViews` (экспорт `dmg-ui/chat-ui/testing`, +2 имени); `exampleDialogViews(app?)` → `AppChatViews`.
  - **Telegram:** `todo-telegram.views.ts` → `todoTelegramViews = todoChatViews.over([TaskListView, TaskCardView])`, не экспортируется; `exampleTelegramViews(app?)` — из `todoTelegramViews` и `usersChatViews`.
  - **Страница** (текстовая фикстура, В-1): `todo-pages.views.ts`, `users-pages.views.ts` (не экспортируются); `examplePagesViews(app?)` → `AppPageViews`.
  - **DOM** (Т-3): `todo-web.views.ts`, `users-web.views.ts`; `exampleWebViews(app?)` → `AppExampleViews`.
  - Вопрос формы — Т-4.
- **Б-11. `over` — только у реестра модуля** (D-UI-118). У сборки перекрытия нет: вместо базового реестра в неё входит перекрытый. Тесты с `exampleDialogViews.over([…])` собирают `AppChatViews.ofSet(ExampleUiSetDef, [todoChatViews.over([…]), usersChatViews])`. Вопрос — Т-6.
- **Б-12. `ExampleViews` (`examples/web`) — по модулю в 5b** (Т-3), на `UiCompleteness` и `ModuleRegistries`, как `PageViews`. Иначе фазе 7 (механика, flash) пришлось бы менять API.
- **Б-13. D-UI-118 правится на месте в 5a** (Т-5). Это запись `0.6.0`, ещё не выпущена: имена, модули области, `UiNotifier` вместо `UiServer`. Пометка «Уточнено» на свою же запись (Б-15 фазы 3) не нужна. Текст — раздел «Правка D-UI-118». В 5b — сверка с кодом.
- **Б-14. Составы входов.**
  - `dmg-ui` +3, `dmg-ui/chat-ui` +1, `dmg-ui/chat-ui/testing` +2, `dmg-ui/web-ui` +1.
  - `dmg-ui/testing`, `fixtures` (десять), `tg-bot/testing`, `web-ui/testing` — без изменений; имена `exampleCodes`, `example…Views` прежние, у них меняется только форма.
- **Б-15. Тесты-потребители на неполных реестрах:**
  - реестр дополняется до полного по модулю — модуль сцены выносится в константу, без `SetDef.modules[0]`;
  - тест, чьё поведение отменено (нет представления у экрана), удаляется строкой TST-08;
  - под зелёное не подгонять.
  - Тексты тестов в файлах, на которые ссылается `docs/guides/frontend-tasks.md` (раздел «Сохраняемое поведение»), не переименовываются.
- **Б-16. Коммиты:** 5a и 5b — отдельно, в каждом тесты вместе с реализацией. Red-коммит не делается, как в фазах 1–4.

## Шаги

1. **5a — red-тесты** (`dmg-test-designer`, Opus): тесты L, A, R. Прогон — файлы с новым API не загружаются (нет классов), это red по сути. Зелёные охранные: K-01…K-03 после перевода на сборку.
2. **5a — реализация** (автор пакета, `general-purpose`, Opus):
   1. `UiCompleteness`, `ModuleRegistries`, `CodeLoaders` по модулю, `AppCodeLoaders`; экспорт из `packages/core/src/index.ts`.
   2. Сверка области (Б-6), `restore` (Б-7).
   3. `RuntimeKit`, `CutKit`, `UiScene.module`, `ExamplePreview`; учебные `todoCodes`, `usersCodes`, `exampleCodes(over, app?)`.
   4. Все места 5a раздела «Места-потребители»: оболочки (`example-bot.ts`, `example-web.ts`, `example-page.ts`, `example-world.ts`, `acceptance-world.ts`) — сборка приложения явно.
   5. Составы входов; D-UI-118 (Б-13).
   6. `bun run check`, `bun run browser`; критерии 3 (часть кода), 4, 6.
3. **5b — red-тесты** (`dmg-test-designer`, Opus): тесты V, P, E, G.
4. **5b — реализация** (автор пакета, Opus):
   1. `ChatViews`, `AppChatViews`, `PageViews`, `AppPageViews`, `ExampleViews`, `AppExampleViews`.
   2. Потребители представлений; мост графа (Б-8); учебные реестры (Б-10); `ExampleTelegramPreview` (Б-9).
   3. Составы входов.
   4. `check`, `browser`; все критерии.
5. **Ревью** (`dmg-reviewer`, Opus):
   - одна проверка UI-06 (`UiCompleteness`), нет второго механизма полноты и исключений в проверке;
   - `over` только у модуля;
   - тексты отказов против Б-5;
   - сверка области у всех потребителей Б-6;
   - строки TST-08 против таблицы «Судьба прежних тестов»;
   - нет слов канала в ядре и ссылок на трек.
6. **Оркестратор:** гейт, коммиты 5a и 5b в `dmg-ui`, `plan.md`.

## Тесты (`describe` и имена — по-русски)

### 5a

`packages/core/src/runtime/code-loaders.test.ts` — переписывается целиком.

| # | Тест | Критерий |
|---|---|---|
| L-01 | реестр модуля без загрузчика у экрана или уведомления модуля — отказ UI-06 с именами реестра, модуля и Def (`UI-06: CodeLoaders модуля todo: нет загрузчика для taskCard, assignedTasks, mainMenu, taskAssigned, taskCompleted`) | spec 5 |
| L-02 | загрузчик Def другого модуля (`userCard`) или вне набора (`stray`) — отказ UI-06 «вне модуля» | 5 |
| L-03 | два загрузчика одного Def — отказ UI-06 «два для taskList» | 5 |
| L-04 | неполнота и лишнее сразу — один отказ, по строке `UI-06: …` на каждое нарушение | Б-5 |
| K-01 | до open загрузчик не вызван (прежний `:87`) | — |
| K-02 | загрузчик вызывается один раз на два open и два исполнителя — сборка общая (прежний `:95`) | — |
| K-03 | сбой загрузки не кэшируется (прежний `:123`) | — |

`packages/core/src/runtime/app-code-loaders.test.ts` — новый.

| # | Тест | Критерий |
|---|---|---|
| A-01 | сборка приложения без реестра модуля приложения — `UI-06: CodeLoaders приложения exampleMenuStub: нет реестра модуля users` | 5 |
| A-02 | реестр модуля вне приложения (`ExampleStubUiAppDef` + `usersCodes`) — «… вне приложения» | 5 |
| A-03 | два реестра одного модуля — «… два реестра модуля todo» | 5 |
| A-04 | сборка набора: нет реестра модуля — `UI-06: CodeLoaders набора exampleUi: нет реестра модуля users`; полная — без отказа | Б-5 |
| A-05 | модули приложения — хозяева сторис, их экранов, уведомлений и экранов входов: приложение без сторис со входом — модуль входа; модуль отрезанной сторис не входит | Б-4 |
| A-06 | код экрана и уведомления — из реестра модуля-хозяина; экран вне сборки — бросок с именами экрана и области | Б-3 |
| A-07 | `has`: экран модуля сборки — да, модуля вне сборки — нет | Б-7 |

Потребители кода:

| # | Файл | Тест |
|---|---|---|
| R-01 | `screen-runtime.test.ts` (переписан `:421`) | сборка другого набора, сборка приложения у исполнителя без приложения, сборка набора у исполнителя с приложением — бросок с именами |
| R-02 | `screen-preview.test.ts` (переписан `:306`) | сборка другого набора или сборка приложения — бросок |
| R-03 | `ui-notifier.test.ts` (переписан `:301`) | сборка другого приложения или набора — бросок |
| R-04 | `screen-runtime.test.ts` (новый) | снимок экрана модуля вне сборки — отказ `unknownScreen`, не бросок |
| R-05 | `packages/chat-ui/src/conversation/conversations.test.ts` (новый) | загрузчики другой области — бросок конструктора с именами приложений |

Ожидаемо 5a: около +10 тестов (L-04, A-01…A-07, R-04, R-05).

### 5b

| # | Файл | Тест | Критерий |
|---|---|---|---|
| V-01 | `chat-views.test.ts` (переписан) | представление экрана и уведомления модуля по Def — тот же объект | — |
| V-02 | там же | экран или уведомление модуля без представления — `UI-06: ChatViews модуля todo: нет представления для …` | 5 |
| V-03 | там же | Def другого модуля или вне набора — «вне модуля»; два на один Def — «два для» | 5 |
| V-04 | там же | `over`: представление канала перекрывает по Def, остальные — базы; база не изменилась | — |
| V-05 | там же | `over`: Def вне модуля или два в слое — отказ UI-06 | 5 |
| V-06 | `app-chat-views.test.ts` (новый) | по `id` из `UiIds` — представление модуля-хозяина; неизвестный `id` — бросок с `id` | — |
| V-07 | там же | сборка без реестра модуля приложения — отказ UI-06 с именем `ChatViews` | 5 |
| V-08 | `conversations.test.ts` (новый) | представления другой области — бросок конструктора | Б-6 |
| P-01 | `page-views.test.ts` (переписан) | представление модуля по Def | — |
| P-02 | там же | без представления — `UI-06: PageViews модуля …` | 5 |
| P-03 | там же | вне модуля; два на экран и на уведомление — UI-06 (слиты прежние `:72` и `:78`) | 5 |
| P-04 | `app-page-views.test.ts` (новый) | по `id`; `findNotification` неизвестного — `undefined`; `screen`/`notification` неизвестного — бросок с `id` | — |
| P-05 | там же | сборка без реестра модуля — UI-06 с именем `PageViews` | 5 |
| E-01 | `examples/web/src/view/example-views.test.ts` (переписаны `:63-83`) | сборка: по `id`, неизвестный — бросок или `undefined` | — |
| E-02 | там же | без представления — `UI-06: ExampleViews модуля …` | 5 |
| E-03 | там же (переписаны `:84-111`) | вне модуля, два на Def — UI-06 | 5 |
| G-01 | `chat-graph-provider.test.ts:310` (переписан) | `presents` у сборки с перекрытым реестром модуля — те же семь целей | мост |
| G-02 | `example-limits.rule.test.ts:637` (переписан) | сборка приложения `exampleWindowed` без `users`, ребро `presents` заглушки на `userCard` — CH-01 молчит | мост |

Ожидаемо 5b: около нуля: удаления — по таблице ниже, новые сборки — V-06…V-08, P-04, P-05, E-02. Отклонение больше чем на 5 тестов — объяснить в отчёте.

## Судьба прежних тестов полноты (TST-08)

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `code-loaders.test.ts:74` набор без загрузчика | → L-01 | неполнота кода → по модулю |
| `:87`, `:95`, `:123` | остаются (K-01…K-03) | ленивость, общий промис, сбой без кэша |
| `:107` два загрузчика | → L-03 | — |
| `:113` вне набора | → L-02 | плюс Def соседнего модуля |
| `screen-runtime.test.ts:421` другой набор | → R-01 | сверка набора → сверка области |
| `screen-runtime.test.ts:427` приложение другого набора | остаётся | — |
| `screen-preview.test.ts:306`, `ui-notifier.test.ts:301` | → R-02, R-03 | то же |
| `chat-examples.test.ts:269` загрузчики другого набора | остаётся (форма вызова) | бросок `ScreenPreview` |
| `chat-views.test.ts:59` | → V-01 + V-06 | поиск разделён: модуль по Def, сборка по `id` |
| `chat-views.test.ts:70` | → V-03 | — |
| `chat-views.test.ts:85`, `:101` | → V-04, V-05 | — |
| `chat-views.test.ts:119` `presented` после `over` | удалить | состав целей `presents` → `chat-graph-provider.test.ts:180`, G-01; `presented` у модуля снят (D-UI-118) |
| `chat-graph-provider.test.ts:329` нет представления карточки — UI-06 в отчёте | удалить | неполный реестр больше не собрать → V-02; правило графа UI-06 — `screen-without-presentation.rule.test.ts` до фазы 6 |
| `chat-graph-provider.test.ts:486` реестр другого набора | остаётся (мост, форма вызова) | уходит в фазе 6 с `views` |
| `example-limits.rule.test.ts:580` CH-01 молчит на экране без представления | удалить | такой сборки не собрать → V-02 |
| `example-limits.rule.test.ts:637` цель `presents` без представления | → G-02 | ветка «цель вне сборки» в мосте ещё жива |
| `page-views.test.ts:34` | → P-01 + P-04 | — |
| `page-views.test.ts:52` `presented` | удалить | → `page-graph-provider.test.ts:195`, `:338` |
| `page-views.test.ts:60` `presented` пуст | удалить | отменённое поведение: у модуля с экранами реестр не пуст |
| `page-views.test.ts:64` | → P-03 | — |
| `page-views.test.ts:72`, `:78` | слиты в P-03 | — |
| `page-views.test.ts:91`, `:97` нет представления — бросок с `id` | → P-04 (неизвестный `id` у сборки) и P-02 (неполный модуль) | — |
| `page-graph-provider.test.ts:261` реестр другого набора | остаётся (мост) | — |
| `example-telegram-preview.test.ts:50`, `:59` | остаются (сборки по `id`) | тождество перекрытых и общих представлений |
| `example-telegram-preview.test.ts:70` `presented` — тот же состав | удалить | `over` у модуля не добавляет Def вне модуля (V-05), состав сборки — модули набора |
| `example-views.test.ts:52` набор реестра | остаётся (`set` сборки) | — |
| `example-views.test.ts:56` `presented` равен текстовому, 7 | удалить | полноту обоих даёт конструктор (V-02, E-02) |
| `example-views.test.ts:63-83` | → E-01 | — |
| `example-views.test.ts:84-111` | → E-03 | — |
| `example-views.test.ts:113` карточка и список — разные, `presented` | удалить | неполного реестра не собрать; тождество — E-01 |
| `examples/web/src/server/example-web.arch.test.ts:69` нет представления карточки — UI-06 | удалить | как `chat-graph-provider.test.ts:329` → E-02 |
| `screen-without-presentation.rule.test.ts` (весь) | остаётся | правило графа живо до фазы 6 |

## Места-потребители (`62b30ac`)

**5a — `CodeLoaders.of` (33 вызова):**
- код: `packages/core/testing/example/example-codes.ts:19`, `packages/core/testing/ui-cut-scene.ts:89`;
- тесты ядра:
  - `packages/core/src/runtime/code-loaders.test.ts:63`, `:82`, `:109`, `:119`, `:130`;
  - `screen-instance.test.ts:859`;
  - `screen-preview.test.ts:102`, `:374`;
  - `screen-runtime.door-hint.test.ts:164`;
  - `screen-runtime.test.ts:109`, `:444`;
  - `packages/core/src/server/ui-notifier.test.ts:84`;
- тесты `chat-ui`:
  - `conversation-disabled.test.ts:157`, `conversation-exit.test.ts:248`, `conversation-field-texts.test.ts:196`, `conversation-help.test.ts:321`, `conversation-input.test.ts:223`, `conversation-outcomes.test.ts:597`, `conversation-path.test.ts:379`, `conversation-press-disabled.test.ts:360`, `conversation-show.test.ts:559`, `conversation-snapshot-disabled.test.ts:252`, `conversation-steps.test.ts:154`, `conversation.test.ts:280`;
  - `graph/chat-examples.test.ts:176`, `graph/chat-graph-provider.test.ts:550`, `graph/rules/example-limits.rule.test.ts:409`;
- тесты `tg-bot`: `testing/telegram-help-story.test.ts:167`;
- тесты `web-ui`: `src/client/page-client-subject.test.ts:159`, `page-client.test.ts:2943`, `:3677`, `:5548`, `page-forms.test.ts:89`.

**5a — тип `codes` (сверка области — Б-6):**
- ядро:
  - `screen-runtime.types.ts:12` и `screen-runtime.ts:27-37`;
  - `screen-preview.types.ts:7` и `screen-preview.ts:33-39`;
  - `server.types.ts:88` и `ui-notifier.ts:41-47`, `:143`;
- `chat-ui`:
  - `conversation.types.ts:399` и `conversations.ts:71-78`, `:272-284`;
  - `chat-examples.types.ts:11` и `chat-examples.ts:37`;
- `web-ui`: `page-client.types.ts:62` и `page-client.ts:194-202`;
- помощники:
  - `packages/core/testing/preview/example-preview.types.ts:69` и `example-preview.ts:37`;
  - `ui-runtime.fixture.ts:158-172` (`RuntimeKit`), `ui-cut-scene.ts:88-101`;
  - `packages/tg-bot/testing/example/example-telegram-preview.ts:33-36`;
- оболочки (сборка приложения явно):
  - `examples/tg-bot/src/example-bot.ts:62-99`;
  - `examples/web/src/server/example-web.ts:52-63`;
  - `examples/web/src/client/example-page.ts:66-68`;
  - `examples/web/src/testing/example-world.ts:83-118`;
  - `acceptance/support/acceptance-world.ts:92`, `:173-264`.

**5a — `exampleCodes(` (89 вызовов).** Список — `rg -n 'exampleCodes\(' packages examples acceptance browser`. Аргумент `app` нужен там, где сборку берёт `UiNotifier`, `Conversations`, `PageClient` или `RuntimeKit` с приложением.

**5a — `new RuntimeKit(` с набором вторым аргументом:**
- ядро: `screen-runtime.door-hint.test.ts:163`, `screen-runtime.test.ts:449`, `screen-instance.test.ts:862`;
- `web-ui`: `page-forms.test.ts:88`;
- `chat-ui`: `conversation-input.test.ts:222`, `conversation-steps.test.ts:153`, `conversation-snapshot-disabled.test.ts:255`, `conversation-press-disabled.test.ts:365`, `conversation-disabled.test.ts:156`, `conversation.test.ts:279`, `conversation-field-texts.test.ts:195`, `conversation-help.test.ts:327`, `conversation-exit.test.ts:254`, `conversation-show.test.ts:558`, `conversation-outcomes.test.ts:606`.

**5b — `ChatViews.of`:**
- код: `packages/chat-ui/testing/example/example-dialog.views.ts:12`;
- тесты `chat-ui`:
  - `conversation-disabled.test.ts:148`, `conversation-exit.test.ts:265`, `conversation-field-texts.test.ts:159`, `conversation-help.test.ts:285`, `conversation-input.test.ts:196`, `conversation-outcomes.test.ts:433`, `conversation-path.test.ts:358`, `conversation-press-disabled.test.ts:244`, `conversation-show.test.ts:397`, `conversation-snapshot-disabled.test.ts:235`, `conversation-steps.test.ts:146`, `conversation.test.ts:198`, `:662`;
  - `graph/chat-examples.test.ts:347`, `graph/chat-graph-provider.test.ts:330`, `:493`;
  - `graph/rules/example-limits.rule.test.ts:423`, `:581`, `:638`;
  - `view/chat-views.test.ts:45`, `:78-80`, `view/screen-composer-disabled.test.ts:148`, `:337`, `:354`, `view/screen-composer.test.ts:155`;
- тесты `tg-bot`: `testing/telegram-help-story.test.ts:170`.

**5b — `PageViews.of`:** `packages/web-ui/testing/example/example-pages.views.ts:12`; `packages/web-ui/src/view/page-views.test.ts:35`, `:53`, `:61`, `:67`, `:75`, `:84`, `:92`, `:98`.

**5b — `ExampleViews.of`:** `examples/web/src/view/example-web.views.ts:12`, `example-views.test.ts:88-118`.

**5b — `.over(` у реестра набора:**
- `conversation-path.test.ts:750`;
- `conversation-show.test.ts:1102`, `:1163`, `:1241`;
- `chat-graph-provider.test.ts:311`;
- `example-limits.rule.test.ts:162`, `:236`, `:503`, `:522`, `:542`;
- `chat-views.test.ts:88`, `:113-115`, `:122`;
- `packages/tg-bot/src/messenger/telegram-messenger.test.ts:1066`;
- `packages/tg-bot/testing/example/example-telegram.views.ts:10`, `example-telegram-preview.ts:97`.

**5b — `.presented(`:**
- мост, остаётся у сборок: `chat-graph-provider.ts:193`, `page-graph-provider.ts:74`, `example-limits.rule.ts:63`;
- снимается: `chat-views.ts:190`, `page-views.ts:353`, `example-views.ts:71`;
- тесты: `chat-views.test.ts:124`, `:127`, `page-views.test.ts:55`, `:61`, `example-telegram-preview.test.ts:71-72`, `example-views.test.ts:57-60`, `:119`.

**5b — тип реестра представлений:**
- `chat-ui`:
  - `dialog-renderer.ts:35-49`, `screen-composer.ts:44-71`, `screen-limits.ts:22`;
  - `example-limits.rule.ts:27-31`, `:61-103`, `example-limits.types.ts:7`;
  - `chat-graph-provider.types.ts:27`, `chat-graph-provider.ts:57-68`, `:103-106`;
  - `conversation.types.ts:377`, `:401`, `conversations.ts:292`, `conversation.ts:82-104`, `conversation-replies.ts:52-56`, `conversation-notices.ts:17`, `:53`;
- `web-ui`: `page-renderer.ts:35-57`, `page-text-presenter.ts:21-22`, `page-text.ts:21-23`, `:57`, `page-graph-provider.types.ts:5-13`, `page-graph-provider.ts:42-49`;
- `examples/web`: `region-frame.ts:10`, `:32`, `:124`, `:156`, `inbox-dom.ts:3`, `:12`, `inbox-model.ts:2`, `:6`, `example-page.ts:18`, `:127`, `example-web.arch.ts:10`, `:42`;
- `examples/tg-bot/src/example-bot.ts:69`; `acceptance/support/acceptance-world.ts:175`.

## Было → станет

| Где | Было | Станет |
|---|---|---|
| `CodeLoaders` (`code-loaders.ts:48-123`) | `of(set, loaders)`, полнота по набору, бросок без ID | `of(module, loaders)`, `UiCompleteness` (UI-06), `module` |
| `ChatViews` (`chat-views.ts:148-222`) | `of(set)`, ключ `id`, `screen(id)`, `over`, `presented()`, полнота не проверялась | `of(module)`, ключ Def, `screen(def)`, `over` модуля, отказ UI-06 |
| `PageViews` (`page-views.ts:296-363`) | `of(set)`, ключ `id`, `findNotification`, `presented()` | `of(module)`, ключ Def, отказ UI-06 |
| сборки | — | `ModuleRegistries`, `AppCodeLoaders`, `AppChatViews`, `AppPageViews`, `AppExampleViews` |
| проверка UI-06 | правило графа (`screen-without-presentation.rule.ts:11`) | плюс `UiCompleteness` (`readonly id = 'UI-06'`); правило графа — до фазы 6 |
| `ScreenRuntime`, `ScreenPreview`, `UiNotifier`, `Conversations` | сверка набора | сверка области; `restore` вне сборки — `unknownScreen` |
| `ChatAppSpec.views`, `PageAppSpec.views` | `ChatViews`, `PagePresentedViews` | `AppChatViews`, `PagePresentedViews` (мост) |
| `RuntimeKit` | `(codes, set, app?)` | `(codes)` |
| учебные | `exampleCodes(over)`, константы `example…Views` на набор | реестры модулей + `exampleCodes(over, app?)`, `example…Views(app?)` |

## Правка D-UI-118 (5a, Б-13)

Пункт «Сборка реестров приложения UI» заменяется:

> - **Сборка реестров** — в оболочке: `AppCodeLoaders` (ядро), `AppChatViews` (`chat-ui`), `AppPageViews` (`web-ui`) на общей сборке ядра `ModuleRegistries`. Область сборки — приложение UI (`of(app, реестры)`) или набор целиком (`ofSet(set, реестры)`: превью и исполнитель без приложения). Модули приложения (`ModuleRegistries.required`) — хозяева его сторис и их экранов, его уведомлений и экранов его входов; модули набора — все. Нет реестра у модуля области, реестр модуля вне области, два реестра одного модуля — отказ с ID UI-06 и именами модулей. `id` экрана и уведомления сборка считает по `UiIds` набора. Потребители принимают сборку своей области — где сверялся набор, сверяется область: `ScreenRuntime` и страничный клиент, `UiNotifier`, узел бесед, `ScreenPreview`, помощники `ExamplePreview` и `RuntimeKit`. Снимок экрана вне сборки — отказ адреса `unknownScreen`. Набор UI (`UiSetDef`) остаётся одним описанием фронта.

В пункт «UI-06» — в конец:

> Проверка — класс `UiCompleteness` ядра (`readonly id = 'UI-06'`), его вызывают конструкторы реестров модуля и сборок.

В пункт «Реестр модуля» — в конец:

> Сборка перекрытия не делает: перекрытый реестр модуля входит в неё вместо базового.

В «Что сломано» пункт (2) заменяется:

> (2) `ScreenRuntime`, `UiNotifier`, узел бесед, `PageClient`, `ScreenPreview`, `ExamplePreview` принимают сборку своей области, рендереры канала — сборку представлений; `RuntimeKit(codes)` берёт набор и приложение из сборки; `exampleCodes(over, app?)` и учебные `example…Views(app?)` — функции области.

## Сохраняемое поведение

- **Ленивость кода:** загрузка при первом обращении, общий промис у исполнителей, сбой не кэшируется (K-01…K-03).
- **Граф не меняется** (Б-8): цели `presents` у трёх приложений диалога — семь (`chat-graph-provider.test.ts:180-187`), у страниц — `page-graph-provider.test.ts:195`, `:338`, у DOM — `example-web.arch.test.ts:49`, `:61`. `UI_VERSION`, узлы и рёбра прежние; `arch:check` учебных `.arch.ts` чист.
- **Снимки** `__snapshots__` (`chat-ui/testing/example`, `web-ui/testing/example`, `tg-bot/testing/example`, `core/testing/preview`) — без изменений.
- **Тексты и поведение показа:** `ChatViews: нет представления экрана <id>` остаётся у сборки для неизвестного `id`; `findNotification` неизвестного — `undefined` (D-UI-55).
- **Тесты, на которые ссылается `docs/guides/frontend-tasks.md`, не переименовываются** (`guide-tasks`): `acceptance/channels-story.test.ts`, `packages/web-ui/src/client/page-client.test.ts` («перезагрузка на промежуточной записи»), `packages/chat-ui/src/conversation/conversation-steps.test.ts`, `packages/tg-bot/testing/telegram-{help,disabled,back,fields}-story.test.ts`, `browser/*.browser.test.ts`.
- **Тесты состава входов** (правятся по Б-14):
  - `checks/package-manifest.test.ts:55-87` (`dmg-ui`);
  - `checks/package-manifest.chat-ui.test.ts:11-36` (`CHAT_UI`), `:55-66` (`chat-ui/testing`);
  - `checks/package-manifest.web-ui.test.ts:44-69` (`WEB_UI`).
- **Не меняются:**
  - `package-manifest.testing.test.ts:8-40` (`dmg-ui/testing`);
  - `package-manifest.chat-ui.test.ts:68-84` (`fixtures`, десять имён);
  - `:101-110` (`tg-bot/testing`);
  - `package-manifest.web-ui.test.ts:206-218` (`web-ui/testing`).
- **Проверки репо:**
  - `RuleCatalog` — строка UI-06 есть, ID в коде теперь в двух классах; повтор допустим, `inCode` — `Set` (`checks/rule-catalog.ts:43`);
  - `ChannelWordScanner` — ядро; `CoreImportScanner` — зоны `view/` и `graph/` `web-ui`, `examples/web/src/view/`;
  - NM-01: `todo-codes.ts` без вида; `*.views.ts` — camel, на `Views`; файлы классов — kebab-имя класса.
- **Сценарии и приёмка на двух каналах** — `acceptance/channels-story.test.ts`, `*-story.test.ts`: поведение прежнее, меняется только сборка.

## Внешние зависимости

- `dmg-core@4fb9e13` без изменений, нового SHA нет: реестры в `dmg-core` не участвуют.
- Чужих Def, inbound и адаптеров нет.
- Межпакетно внутри `dmg-ui`: `chat-ui`, `web-ui`, `examples` берут `ModuleRegistries` и `UiCompleteness` из корня `dmg-ui` — направление прежнее (`PackageDirections`).

## Правила (ID)

- `dmg-core`: TST-08, CODE-04, ERR-01.
- `dmg-ui`: D-UI-7, D-UI-14, D-UI-50, D-UI-55, D-UI-67, D-UI-77, D-UI-85, D-UI-100 (слова канала), D-UI-118; UI-06, NM-01.
- Проверки репо: `RuleCatalog`, `ChannelWordScanner`, `CoreImportScanner`, `PackageManifest`, `TrackReferenceScanner`, `GuideTaskChecker`, `repo-file-names`.
- Новых номеров (`D-UI`, `DEBT-UI`, `UI`) нет (`conductor/architecture/numbering.md`).

## Что берут следующие фазы

- **6:**
  - снять `ChatAppSpec.views`, `PageAppSpec.views`, `ChatGraphSpec.examples`, `presented()` у `AppChatViews`, `AppPageViews`, `AppExampleViews`, тип `PagePresentedViews`, рёбра `presents`, правило графа UI-06 и его тесты;
  - тесты моста: `chat-graph-provider.test.ts:486`, G-01, G-02, `page-graph-provider.test.ts:261`;
  - строка UI-06 `rules.md` — тексты Б-5;
  - класс CH-01 — на `AppChatViews.registries()`;
  - DEBT-UI-23.
- **7:**
  - реестры модулей — в `frontend/<m>/logic/<m>-codes.ts` и `frontend/<m>/<канал>/<m>-<канал>.views.ts` с `index.ts`; сборки — в раннеры. Имена уже даны (Б-10): `todoCodes`, `todoChatViews`, `todoTelegramViews`, `todoPagesViews`, `todoWebViews`;
  - пути `example/todo/todo-codes.ts` — в таблицу путей.
- **8:** `TaskLines` → `logic` (DEBT-UI-13); проверить, что `required` верен при втором разделе.
- **9:**
  - гайды и справочник:
    - `channel-package.md:41`, `:108-122`, `:132`, `:162`;
    - `messenger-package.md:10`, `:27`;
    - `story-screen-notification.md:107`;
    - `telegram.md:114`;
    - `web-channel.md:40`, `:57`, `:200`;
    - `naming.md:15`, `:20`, `:22-24`, `:44`, `:102`, `:123`;
    - `README.md:59`;
  - «Что сломано в `0.6.0`»: `RuntimeKit(codes)`, функции области учебных сборок, сверка области у потребителей.

## Вопросы

**Тактические — оркестратор решает сам:**

- **Т-1. Сверка области у потребителей** (Б-6).
  - **A (рекомендую):** где сверялся набор, сверяется область (приложение или набор). Отказ «реестр модуля вне приложения» тогда не обойти сборкой набора. Цена — аргумент `app` у учебных помощников (расхождение 11).
  - B: сверять только набор. Меньше правок тестов, но оболочка с `ofSet` минует проверку лишних реестров.

  Переиграть дёшево: снять сверку.
- **Т-2. Модули приложения** (Б-4).
  - **A (рекомендую):** хозяева сторис и их экранов, уведомлений и экранов входов.
  - B: только сторис и уведомления, как в тексте D-UI-118. Тогда 19 тестовых файлов с `stories: []` получают сторис.
  - C: A плюс экраны ссылок уведомлений.
- **Т-3. `ExampleViews` (`examples/web`).**
  - **A (рекомендую):** по модулю в 5b (Б-12).
  - B: в фазе 8 — тогда перекладка фазы 7 несёт реестр на набор, а NM-01 и раскладка — модульные.
- **Т-4. Форма учебных сборок.**
  - **A (рекомендую):** функции области `exampleCodes(over, app?)`, `example…Views(app?)`; имена входов прежние.
  - B: константы на каждое приложение — больше имён во входах.
- **Т-5. D-UI-118.**
  - **A (рекомендую):** правка на месте в 5a: запись `0.6.0` не выпущена.
  - B: пометка «Уточнено» (Б-15 фазы 3).
  - C: в фазе 9.
- **Т-6. `over`.**
  - **A (рекомендую):** только у реестра модуля (D-UI-118).
  - B: ещё и у сборки, делегатом — второй путь перекрытия.
- **Т-7. Снимок вне сборки** (Б-7).
  - **A (рекомендую):** `unknownScreen`.
  - B: бросок — нарушает ERR-01 для внешних данных.
- **Т-8. `RuntimeKit`.**
  - **A (рекомендую):** `(codes)`, набор и приложение — из сборки.
  - B: прежние `(codes, set, app?)` со сверкой — двойной источник.

**Стратегических нет.** D-UI-118 ложится на код без обхода: Т-2 и Т-5 уточняют невыпущенную запись, а не пересматривают решение.

## Критерии приёмки

1. `bun run check` и `bun run browser` `dmg-ui` зелёные после 5a и после 5b. Число тестов — база (5325) плюс новые из «Тестов», минус удалённые по таблице TST-08; каждое удаление — строкой в отчёте; `git diff --numstat 62b30ac` проверен на удалённые тесты.
2. Именованные тесты L-01…L-04, K-01…K-03, A-01…A-07, R-01…R-05, V-01…V-08, P-01…P-05, E-01…E-03, G-01, G-02 есть и зелёные. Критерий 5 spec (без CH-01) — L-01, V-02, P-02, E-02, A-01.
3. Обе выборки пусты:
   - `rg 'CodeLoaders\.of\(.*Set|ChatViews\.of\(.*Set|PageViews\.of\(.*Set' packages examples`;
   - `rg -n '\b(CodeLoaders|ChatViews|PageViews|ExampleViews)\.of\([^,)]*(Set|\bset\b)' packages examples acceptance browser`.
4. `rg -n "readonly id = 'UI-06'" packages` — `packages/core/src/runtime/ui-completeness.ts` и `packages/core/src/graph/rules/screen-without-presentation.rule.ts` (до фазы 6).
5. `rg -n 'presented\(' packages examples -g '!*.test.ts'` — только `app-chat-views.ts`, `app-page-views.ts`, `app-example-views.ts`, `chat-graph-provider.ts`, `page-graph-provider.ts`, `example-limits.rule.ts`.
6. Составы входов по Б-14; `dmg-ui/testing/fixtures` — десять имён.
7. `dmg-core` не менялся: в `package.json` — `#4fb9e139a48c08b57a455ed2ec758be6a2abbbc0`; `git -C ~/dev/tools/dmg/dmg-core status --short` пуст.
8. `git -C ~/dev/tools/dmg/dmg-ui diff --stat 62b30ac -- docs` — только `docs/decisions.md`; в правке D-UI-118 нет `UiServer` среди потребителей кода, `rg -iw 'фаз|spec|бриф|conductor'` по записи пуст.
9. Ревью без `error`:
   - одна проверка полноты (`UiCompleteness`), без исключений в проверке и второго механизма;
   - `over` только у модуля;
   - сверка области у всех потребителей Б-6;
   - тексты отказов по Б-5;
   - в ядре нет слов канала.

## Решения оркестратора

- Т-1…Т-8 → A (рекомендованные; тактика, переиграть дёшево). Стратегических нет — вопросов Нурболату не задаётся.
- `PageClient` и `ChatExamples` — в 5a (расхождение 2), а не в 5b, как в плане: они потребители кода.

## Отчёты

<!-- отчёты авторов и ревьюера — сюда по ходу фазы -->

### 5a — red-тесты (`dmg-test-designer`, Opus)

- Файлы: `code-loaders.test.ts` (переписан), `app-code-loaders.test.ts` (новый), `screen-runtime.test.ts`, `screen-preview.test.ts`, `ui-notifier.test.ts`, `chat-ui/.../conversations.test.ts` (R-05 — дописан в существующий файл).
- +29 тестов вместо ~10 (принято оркестратором): один сценарий — один тест; сверх таблицы — позитивный реестр модуля, поиск вне модуля (Б-2), «вне набора» и сводный отказ сборки набора (Б-5), поля `set`/`app` сборки, пять случаев `required` (Б-4), «сборка другого приложения» у `ScreenRuntime`.
- Red по сути: нет модулей `app-code-loaders`, `module-registries`, `todo-codes`, `users-codes`; сверки области нет. Зелёные охранные: R-01 «другой набор», R-02 «другой набор» (теперь по тексту).
- Удалений нет; переписаны → L-01…L-03, R-01…R-03 (таблица TST-08 брифа).
- `tsc`: 24 ошибки — только от ненаписанного API.

### 5a — реализация (автор пакета, Opus), `dmg-ui@0b85398`

- Классы по Б-1…Б-3: `UiCompleteness` (`readonly id = 'UI-06'`, `module`/`part`/`scope`), `ModuleRegistries<R>` (`of`/`ofSet`, `registry`/`find`/`registries`, `scopeName`, `required`), `AppCodeLoaders`, `CodeLoaders.of(module, …)` со статическим `CodeLoaders.completeness`.
- Отступления (приняты оркестратором, тактика):
  1. первый аргумент `ModuleRegistries.of`/`ofSet` — объект `UiCompleteness`, а не строка имени: одна проверка на вид реестра служит и модулю, и сборке;
  2. `UiCompleteness.scope(scope, required, given)` — модули области параметром, без цикла импортов с `ModuleRegistries`;
  3. `AppCodeLoaders.scopeName()` — текст области для бросков потребителей;
  4. `acceptance-world.ts`: `WorldOptions.codes` — `ExampleCodeOverrides`, сборку мир строит на каждое приложение (одна сборка на два канала не проходит сверку области); в `channels-story.test.ts` — только аргументы двух вызовов;
  5. фикстура `RosterAppDef` (`page-client.test.ts`) получила вход `profile`: без него модуль `cards` вне области по Б-4.
- ~50 тестовых файлов — механика перевода на сборку; удалений нет.
- Гейт оркестратора: `check` 5354 pass / 0 fail / 263 файла; `browser` 43 / 9; критерии 3 (`CodeLoaders`), 4, 7, 8 — сходятся.
- Для 5b: слово «представления» — статическим полем реестра, как `CodeLoaders.completeness`; `part()` — для `over`; сверка `views.app === app` в `Conversations` — рядом с `codes.app`.

### 5b — red-тесты (`dmg-test-designer`, Opus)

- Файлы: `chat-views.test.ts`, `app-chat-views.test.ts` (новый), `page-views.test.ts`, `app-page-views.test.ts` (новый), `examples/web/src/view/example-views.test.ts`, `conversations.test.ts` (V-08), `chat-graph-provider.test.ts` (G-01), `example-limits.rule.test.ts` (G-02), `example-telegram-preview.test.ts`, `example-web.arch.test.ts`.
- +16 тестов вместо ~0 (принято): один сценарий — один тест; сверх таблицы — поиск Def вне модуля у трёх реестров, `set`/`app` сборок, `registry`/`registries`, перекрытый и двойной «база + over» реестр в сборке (Б-11), UI-06 сборки у `AppExampleViews`.
- Удалены (TST-08): `chat-views` «presented после over» → `chat-graph-provider.test.ts:180`, G-01; `chat-graph-provider` «нет представления карточки — UI-06 в отчёте» → V-02, правило графа — `screen-without-presentation.rule.test.ts`; `example-limits` «экран без представления — CH-01 молчит» → V-02; `page-views` `presented` (2) → `page-graph-provider.test.ts:195`, `:338` / отменено; `example-telegram-preview` `presented` → V-05; `example-views` `presented` (2) → V-02, E-02, E-01; `example-web.arch` «нет представления карточки» → E-02.
- Сверх файлов таблицы: `example-views.test.ts` — `exampleWebViews` → `exampleWebViews()` (5 мест); фикстура `node` в `conversations.test.ts` — опция `views` по области приложения.
- `tsc`: 61 ошибка — только от ненаписанного API.

### 5b — реализация (автор пакета, Opus), `dmg-ui@3abf090`

- По Б-1…Б-3, Б-5, Б-6, Б-8…Б-12, Б-14, Б-15; red-тесты не правились.
- Отступления (приняты оркестратором):
  1. `ExampleTelegramPreview` пересобирает сборку в той же области (`of(app)` или `ofSet`), а не только `ofSet`;
  2. `RegionFrame` держит сборку `exampleWebViews()` полем экземпляра, `titleOf` — метод;
  3. критерий 5: `presented(` ещё в `page-graph-provider.types.ts` — тип `PagePresentedViews` (мост до фазы 6);
  4. фильтр `ModuleRegistries.required(app)` повторён в пяти учебных функциях — кандидат на общий помощник в фазе 7;
  5. `Conversations`: сверка `views.app !== app` вместо `views.set !== app.set`.
- Гейт оркестратора: `check` 5370 pass / 0 fail / 265 файлов; `browser` 43 / 9; критерии 3, 4, 5, 7, 8 — сходятся; снимков в diff нет.

### Ревью (`dmg-reviewer`, Opus), `62b30ac..3abf090`

- `error` нет; одна проверка UI-06 (`UiCompleteness`), `over` только у модуля, сверка области у всех потребителей Б-6, `required` (Б-4), мост Б-8, удаления против таблицы TST-08 — сходятся; критерии 3–7 перепроверены.
- `warning`: `app-chat-views.test.ts` «реестр модуля вне приложения» — дубль A-02 → удалить (принято).
- `nit` (решения оркестратора):
  - V-03, P-03, E-03 повторяют правила `UiCompleteness.module` (L-02, L-03) → в фазу 7: правила в одном месте, у остальных реестров — тест на связку;
  - `AppPageViews` без `registry`/`registries`/`scopeName` — потребителей нет, принято как отступление от Б-3 (YAGNI);
  - JSDoc `restore` (`screen-runtime.ts:65`) и `over` (`chat-views.ts:48`) — перенос строк (принято);
  - шаблон сборки с `todoChatViews.over` ×5 в `example-limits.rule.test.ts` → локальный помощник (принято);
  - префиксы отказов поиска у сборок (`ChatViews:` и т.п.) — оставить, тексты сохранены по брифу.
- Фильтр `required(app)` в пяти учебных функциях — приемлем до фазы 7; в публичный API ядра не выносить (второй путь сборки обошёл бы отказ «вне приложения»).
- Удалён тест (TST-08, для `summary.md` фазы 10): «AppChatViews: реестр модуля вне приложения» — защищал отказ «вне приложения» сборки → покрыт A-02 (`app-code-loaders.test.ts`), связка `of` с `ChatViews.completeness` — соседний тест V-07.
