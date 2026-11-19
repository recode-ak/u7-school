# Бриф Ф3: цель исхода, меню и «Назад» (`f3-outcome-back`)

Черновик — `dmg-tech-lead` (Sonnet, `high`) 2026-11-19; решения orchestrator — раздел «Решения orchestrator». База: `dmg-ui` `aee3feb` (`bun run check` зелёный: 4445 тестов, 20 снимков, 209 файлов). Пути — от `~/dev/tools/dmg/dmg-ui`; ядро — `packages/core/src` (`CS/`), учебный набор — `packages/core/testing/example` (`EX/`). Следующие свободные: `D-UI-96`, `D-UI-97`, `UI-25`, `DEBT-UI-52`. Правка кода — только `dmg-ui`; u7-school — `conductor/`. Версия, `UI_VERSION` (`0.3.2`), тег и push не меняются.

## Решения orchestrator

| Вопрос | Решение | Как переиграть |
|---|---|---|
| «Назад» на странице: вариант А / Б / В | **Б** (Р6–Р8): открытие панели или окна — запись, закрытие — движение назад; совпадает с первичным решением плана («панель и окно сворачиваются в точку открытия»). Вопрос Нурболату — только если Б не поместится и понадобится А | вариант А — с согласия Нурболата, потеря — во вход трека 2 |
| Объём фазы | два подсреза с гейтом между ними: **3а** — ядро, правила, беседа, меню в беседе, набор, сценарии 2 и 6 на беседе, `D-UI-96`; **3б** — страница (порт `back`, запись, шаг и замена, выход корня), меню и маршрут, `examples/web`, сценарии 2 и 6 на странице, `D-UI-97`, `DEBT-UI-52`. У каждого — свои red-тесты (`dmg-test-designer`, Sonnet, `high`) и автор (`general-purpose`, Opus, `high`); ревью — одно после 3б | один прогон |
| Отрезная линия, если 3б не помещается | первой отрезается цель-адрес (`then: Address`, `redirects`, пересмотр UI-05/07/22) → `DEBT-UI-53` | — |
| Номер `UI-25` | занят UI-25 этого брифа; правило «экран включают только сторис его модуля» (отступление от Р-2, `summary.md`) получит следующий свободный номер при появлении | — |
| Имя поля цели исхода | **`after`**, а не `then` (далее в брифе `then` читать как `after`): biome `noThenProperty`, объект с `then` становится thenable при `await` | переименование по тестам и коду |
| Листание и фильтр — не шаги истории | принято (план: «замена — тот же экран в другом виде»); «было → стало» — в `summary.md`; объявление шага приложением — `DEBT-UI-52`, вход трека 2 | вернуть шаг на листание — правило `isStep` |

## Границы

- **Ядро.**
  - `CS/manifest/{story-def,story-def.types}.ts`: поле исхода `then`.
  - Новый `CS/manifest/exit-targets.ts` (класс `ExitTargets`), экспорт из `CS/index.ts`.
  - Граф: `CS/graph/{ui-kinds,ui-props,ui-edges,ui-nodes}.ts` (ребро `redirects`, свойство `then` исхода).
  - Правила: `CS/graph/rules/transition-outside-story.rule.ts` (UI-03), `transition-outside-app.rule.ts` (UI-05), `unreachable-screen.rule.ts` (UI-07), `orphan-reference.rule.ts` (UI-22); новое `exit-targets.rule.ts` (UI-25); `ui-rules.ts`.
  - Исполнитель (`CS/runtime/*`) **не меняется**: в `ActionOutcome` поле не добавляется (Р2).
- **Беседа (`chat-ui`).** `src/conversation/{conversation-outcomes,conversation-screens,conversation-path}.ts`; представление `MainMenuView`.
- **Страница (`web-ui`).**
  - `src/client/{page-client,page-history,page-history.types,page-history-record,page-history.const,page-browser-history}.ts`.
  - Представление `MainMenuView`, маршрут `/menu`.
  - Размещение окна для примера.
- **`tg-bot`.** Код не меняется: исход исполняет `chat-ui`. Минимум — свои тесты не ломаются.
- **Учебный набор.** `EX/todo/{start-work,plan-tasks,finish-tasks}.story.ts` (цели исходов), `EX/example-codes*` — без правок (код меню уже есть).
- **Приложения примера.**
  - Беседа: `chat-ui/testing/example/{example-dialog.app,example-trimmed.app,example-dialog.views,example-dialog.arch}.ts`, новый `main-menu.view.ts`.
  - Страница: `web-ui/testing/example/{example-pages.app,example-pages.routes,example-pages.views}.ts`, новый `main-menu.view.ts`, новое размещение окна `example-pages.placements.ts`; экспорт из `web-ui/testing/index.ts`.
- **`examples/web`.** Минимальное DOM-представление `mainMenu` без управления: иначе UI-06 в `ExampleWebArch`, как у `userCard` в Ф2 (`examples/web/src/view/user-card.view.ts`). Кнопки и полное тело — Ф7.
- **Приёмка.** `acceptance/channels-story.test.ts`.
- **Тестовые утилиты.** `packages/core/testing/ui-arch.ts` (`UiScene.story` — поле `then`), при необходимости сцена для UI-25.
- **Документы пакета.** `docs/decisions.md`, `docs/reference/rules.md`, `debt.md`, одна строка в `discussion.md`.
- **Не трогаем.** `ExampleWindowedAppDef`; `routed-pages.app.ts`; гайды и `llms.txt` (Ф8); субъект, доступность, тип вида (Ф4); поле и подсказка (Ф5).

## Решения брифа

| № | Решение | Как переиграть |
|---|---|---|
| Р1 | **Цель исхода — поле `then` исхода сторис.** `OutcomeSpec.then?: 'back' \| 'home' \| Address`; по умолчанию `back`. `back` — туда, откуда пришёл, с перечитыванием; `home` — вход `start` приложения (`CONVERSATION_HOME`, `PAGE_HOME`); адрес — свой экран или «другое место» (`TaskListScreenDef.at({ page: 0 })`). **Отступление от Р-3:** вместо «стартового экрана сторис» — адрес: у `start` бывают обязательные параметры (`taskList` — `page`). `normalize()` исхода всегда несёт `then` (`'back' \| 'home' \| { screen, params }`), умолчание видно в графе. | `start` вместо адреса — поле с параметрами по умолчанию у `StorySpec` |
| Р2 | **Решает ядро — класс `ExitTargets`** (`CS/manifest/exit-targets.ts`, рядом с `AppReach`): `ExitTargets.of(app).of(screen, exit)` → `{ kind: 'back' } \| { kind: 'home' } \| { kind: 'at', address }`. Берутся сторис **приложения**, чьи исходы ссылаются на выход; сторис нет или приложения нет — `back`. Каналы только исполняют (ФР-10). Поле в `ActionOutcome.exited` не кладём: сломало бы десятки `toEqual({ kind: 'exited', exit })`. | поле `then` в исходе `exited` — правка `action-run.ts:143-166` и тестов исходов |
| Р3 | **Выход, привязанный к исходам нескольких сторис, — одна цель.** `taskList.closed`/`created` лежат и в `planTasks`, и в `finishTasks`: канал не знает, какая сторис «идёт» (D-UI-6, Р-3). Расхождение целей — новое правило **UI-25**, по приложению. | цель на выходе экрана, а не на исходе — правка `ScreenExit` |
| Р4 | **`back` = предыдущее место, а не «начало сторис».** Беседа — верхний элемент пути (D-UI-53), страница — предыдущая запись истории. Уточнение «снимать, пока верхний экран входит в экраны сторис выхода» отложено; триггер — сторис из трёх экранов с выходом не на первом. Записать в D-UI-96. | беседа: цикл в `ConversationScreens` по `story.screens` |
| Р5 | **Беседа, исполнение.** Приёмник выхода (D-UI-90) спрашивается **первым**, как сейчас. Затем по цели: `back` — верх пути через `restore` (перечитывание, текст выхода — заметкой перед видом одним показом, как в D-UI-54); путь пуст — вход `home`; `restore` не удался — заметка и `home` (`conversation-screens.ts:147-162`). `home` — прежний `ConversationScreens.home` (`:192`). Адрес — открыть без записи в путь; если экран адреса есть в пути, путь режется до него (`conversation-path.ts:28-40`). Ветка «`exited` → `home`» в `conversation-outcomes.ts:142-148` заменяется вызовом нового метода `ConversationScreens` с целью. Существующие тесты беседы (путь пуст, сторис нет) не меняются. | — |
| Р6 | **Страница: шаг и замена.** Шаг (новая запись истории): (а) в корневой области сменился **экран**; (б) **открылась панель или окно** над тем же местом. Замена: параметры или состояние того же экрана (листание, выбор), любые изменения внутри открытой панели или окна. **Закрытие** панели или окна, если текущую запись положило их открытие, — **движение назад по истории**, новой записи нет. Если запись не «открывающая» (перезагрузка, ссылка) — замена. Переход из слоя на другой экран корня заменяет запись открытия. «Что считать шагом, объявляет приложение страниц» — не делаем, `DEBT-UI-52`. | вариант А; «каждое изменение — шаг» — сценарий 6 не решается |
| Р7 | **Что нужно порту истории.** (1) `PageHistoryPort.back(): Promise<void> \| void` (`MemoryPageHistory.back()` уже подходит, `memory-page-history.ts:73-75`; `PageBrowserHistory` — `history.back()`, в `PageBrowserWindow.history` добавить `back()`). (2) В записи два необязательных поля: `depth` (сколько своих записей позади) и `over` (запись положило открытие слоя). Версия записи остаётся 1: нет поля — `depth` 0, `over` ложь. (3) Ключ «места» для различения шага — новый член `PageHistoryPage`; история не знает имён областей. Новый метод порта, не новый порт. | вариант А: порт без `back` |
| Р8 | **Страница: исход.** Корневая область, цель `back`: при `depth > 0` и записи без `over` — `history.back()` через порт (запись предыдущего места восстановит `restore` с перечитыванием), иначе вход `start` (`page-client.ts:596-615`). Панель или окно: выход закрывает слой (по Р6 — движением назад); для `home` и адреса слой закрывается, а цель открывается в корне как при `moved`. Заметка выхода при движении назад на корне может не показываться — при расхождении: во вход трека 2. Перечитывание под слоем: источник живой и перечитывается по событиям; `reload` у экземпляра не добавляем. | — |
| Р9 | **Меню в приложениях.** Вход `menu` (`MainMenuScreenDef.at({})`, подпись «Начать работу») и сторис `startWork` — в основные приложения беседы и страницы и в `ExampleTrimmedDialogAppDef`. Вход `start` остаётся списком. Маршрут страницы `/menu` (`entry: 'menu'`). `ExampleWindowedAppDef` и `routed-pages.app.ts` без меню. Telegram: `menu` в `ENTRY_POINTS` примера не добавляем. | сделать `menu` входом `start` — перепись тестов на `home` |
| Р10 | **Цели исходов в наборе.** `startWork.outcomes.closed.then = 'home'`; `planTasks.created.then` и `finishTasks.created.then` = `TaskListScreenDef.at({ page: 0 })` (одинаково, Р3). Остальные — умолчание `back`: `viewUser.done`, `followAssigned.done`, `planTasks.closed`, `finishTasks.closed`. Поведение примера на входе `start` не меняется. | другие примеры — только набор и снимки |
| Р11 | **«Окно над списком задач» нового экрана не требует:** окно — `taskCard` в области `modal` (`{ screen: TaskCardScreenDef, region: 'modal' }`), действия — `complete` и `assign`, закрытие — `client.close('modal')` или действие `back` («К списку»). Размещение — экспорт `exampleWindowPlacements` в `web-ui/testing`; `ExamplePagesAppDef` и умолчание «из корня — в панель» не меняются. В беседе окна нет: путь меню → список → карточка → «К списку» → «Назад» → меню (D-UI-53). | новый экран-окно — только набор |
| Р12 | **Порт выхода D-UI-90 без изменений** (первый в цепочке, `exit-handoff.ts`); тест при непустом пути (принял — путь сброшен, цель не исполняется; не принял — цель по Р5). | — |

### Что пересматривается в правилах и решениях

| Что | Как | Текст нарушения |
|---|---|---|
| **D-UI-15 / UI-03** | Исключение экрана-входа снято: `reader.sources(source, UI_EDGE_KINDS.entry)` (`transition-outside-story.rule.ts:26`) удаляется, меню — обычная корневая сторис со связями. Семена UI-07 (`entry`, `links`) не меняются. | прежний: `действие <id> ведёт на экран <цель>, с которым у экрана нет общей сторис и который не старт сторис из связей сторис` |
| **UI-05** | Добавляется цель исхода-адрес: экран вне сторис приложения, если сторис в нём. | новый: `приложение <app>: сторис <id> направляет исход <имя> на <экран>, которого нет в его сторис` |
| **UI-07** | Ребро `redirects` (сторис → экран) идёт в замыкание достижимости. | прежний |
| **UI-22** | Экран из `then` вне набора — как `leads` на сторис вне набора. | `сторис <id> направляет исход <имя> на экран <экран>, которого нет в наборе` |
| **UI-25** (новое) | Выход экрана, привязанный к исходам нескольких сторис приложения с разными целями. Читает свойство `then` и рёбра `redirects`, по приложению. | `приложение <app>: выход <имя> экрана <экран> привязан к исходам сторис <а>, <б> с разными целями` |
| D-UI-53, D-UI-54 | Пометка «уточнено D-UI-96»: выход — не всегда «в начало»; путь пуст — по-прежнему. | — |
| D-UI-81, D-UI-82 | Пересмотр в D-UI-97: правило шага — Р6; «`isStep`: любое изменение адреса — шаг» заменено (`page-history.ts:131-133`). D-UI-82: помощника пути в ядре по-прежнему нет, `back()` порта — не помощник. | — |
| D-UI-12, D-UI-13 | Пометка: ребро `redirects`; правил ядра 25. | — |

## Шаги

Порядок: **3а** red-тесты → автор → гейт → коммит `dmg-ui` (промежуточный, без отметки фазы) → **3б** red-тесты → автор → гейт → ревью фазы → правки → коммит.

### 3а — ядро, правила, беседа

**Red-тесты (`dmg-test-designer`, Sonnet, `high`;** TST-04: 10–20 строк, TST-05: без глушения, TST-08: переписанные — списком; без «трек», «фаза», ссылок на сценарии в комментариях — `checks/track-references`).

Ядро:
- `CS/manifest/story-def.test.ts`: `then` по умолчанию `back`; `home`; адрес даёт `{ screen, params }`; имена выходов исхода прежние.
- `CS/manifest/exit-targets.test.ts` (новый): нет приложения — `back`; нет сторис — `back`; цель сторис приложения; сторис вне приложения не считается; две сторис с одной целью (`planTasks`/`finishTasks`); цель-адрес; выход без исхода — `back`.
- `CS/graph/ui-graph-provider.test.ts`: свойство `then` исхода; ребро `redirects` только у адреса.
- `transition-outside-story.rule.test.ts` (UI-03): экран-вход с переходом на чужую сторис без `leads` — нарушение; с `leads` на `start` — зелёный; меню → `tasks`/`assigned` зелёные.
- `exit-targets.rule.test.ts` (UI-25): расхождение — нарушение с текстом; согласие — зелёный; расхождение вне приложения не в счёт.
- `transition-outside-app.rule.test.ts` (UI-05): цель-адрес вне сторис приложения — нарушение; внутри — нет.
- `orphan-reference.rule.test.ts` (UI-22): `then` на экран вне набора — нарушение.
- `unreachable-screen.rule.test.ts` (UI-07): экран, достижимый только по `then`, — зелёный.
- `CS/graph/ui-rules.test.ts:8` — порядок `UI-01…UI-25`.
- Набор: цели `then` по Р10, граф примера без нарушений (`example-graph.test.ts` в `chat-ui`).

Беседа (`chat-ui`, `conversation-outcomes.test.ts` и тесты беседы на сцене со сторис; существующие сцены без сторис не меняются):
- `exited` при непустом пути, цель `back`: восстановлен верх пути, он же живой; путь снят; текст выхода перед видом одним сообщением; данные перечитаны.
- Путь пуст — вход `home` (прежний тест `:737`).
- Верх пути не восстановился — заметка и `home`; путь снят.
- Цель `home` при непустом пути — путь сброшен, вход `home`.
- Цель-адрес — экран открыт, путь прежний; адрес в пути — путь обрезан до него.
- Порт выхода: принял при непустом пути — путь сброшен, цель не исполнена; не принял — цель по Р5.
- `conversation-path.test.ts`: новый метод среза пути (если автор вводит).
- Меню как вход беседы: `enter('menu')`, варианты «Мои задачи», «Назначенные мне», «Закрыть».

Приёмка (`acceptance/channels-story.test.ts`), беседа:
- **Сценарий 2, основная беседа.** A: «Назначенные мне» → «Карточка исполнителя» → «Закрыть» → снова «Назначенные мне» (путь снят); пока A на карточке, B назначает ему вторую задачу — после возврата в списке две (перечитывание). Урезанная беседа — без шага «туда».
- **Сценарий 6, беседа.** Меню → «Мои задачи» → «Открыть задачу» → «Выполнить» → «К списку» → «Назад» — меню.
- **Порт выхода.** При непустом пути принятый выход путь сбрасывает.
- `ArchReport.of(ExampleDialogArch)` без нарушений.

**Автор (`general-purpose`, Opus, `high`)** — ядро, правила, беседа, меню в приложениях беседы, набор, `D-UI-96`, пометки D-UI-12/13/15/53/54, `rules.md` (UI-03 «Ограничения» `:107`, UI-05, UI-07, UI-22, UI-25).

### 3б — страница

**Red-тесты (`dmg-test-designer`, Sonnet, `high`).**
- `page-history.test.ts`: правило шага по Р6 — смена экрана корня — запись; открытие панели или окна — запись с `over`; листание, выбор, действия внутри слоя — замена; закрытие слоя при `over` — вызов `back()`, записи нет; без `over` — замена; переход из слоя на другой экран корня — замена записи открытия; запись не пишется до конца движения назад; `depth` растёт и читается из записи.
- `page-history-record.test.ts`: `depth` и `over` пишутся и читаются; нет полей — `0`/ложь; мусор — прежнее поведение.
- `page-browser-history.test.ts`: `back()` зовёт `history.back()` окна.
- `page-client.test.ts`: переписанные блоки «история: шаг и замена» (`:3639-3760`) и «Назад и Вперёд» (`:3870-3990`, `:4028`) по Р6; новые — выход в корне при `depth > 0` (возврат, перечитывание), при `depth` 0 (вход `start`), выход в панели и окне (закрытие движением назад), цели `home` и адрес.
- `memory-page-history.test.ts`: `back()` как член порта, `await` ждёт обработчиков.
- Граф примера страниц без нарушений (`example-pages-graph.test.ts`, PG-06 с `/menu`).

Приёмка, страница:
- **Сценарий 2.** `ExamplePagesAppDef`, `MemoryPageHistory('/assigned')`, `boot()`: `openAssignee` — карточка в `side`; `close` — карточка закрыта, `main` тот же экран и объект, позиция истории та же, записей вперёд не добавилось; перечитывание — по событию назначения.
- **Сценарий 6.** `MemoryPageHistory('/menu')`: `tasks` (запись), `open` с `exampleWindowPlacements` (окно в `modal`, запись `over`), `complete` и `assign` в окне (замены), закрытие — `client.close('modal')`, затем вариант с `back` окна; `history.back()` — `mainMenu` в корне, окна нет. Отдельно: «Назад» при открытом окне закрывает его.

**Автор (`general-purpose`, Opus, `high`)** — порт `back`, запись, шаг и замена, выход корня, меню и маршрут `/menu`, `examples/web` (DOM `mainMenu` без управления), `D-UI-97`, пометки D-UI-81/82, `DEBT-UI-52`, `discussion.md` п. 4.

### Ревью (`dmg-reviewer`, Opus, `high`) — одно, после 3б

UI-блок `rules.md`, D-UI-11/15/53/54/81/82/90, ФР-10 (цель решает `ExitTargets`, не канал), TST-08, `tg-bot` не тронут; diff `aee3feb..HEAD` пакета.

## Было → станет

| Артефакт | Было | Станет |
|---|---|---|
| `OutcomeSpec` (`story-def.types.ts:11-15`) | `label`, `description`, `exits` | + `then?: 'back' \| 'home' \| Address` |
| `NormalizedOutcome` (`:39-41`) | `exits` | + `then` (всегда) |
| `UI_PROPS.story.outcomes` (`ui-props.ts`) | имя, тексты, выходы | + `then` |
| Рёбра графа | `leads`, `requires`, `omits` и прежние | + `redirects` (сторис → экран, у исхода-адреса) |
| Правила | UI-01…UI-24 | + UI-25; пересмотрены UI-03, UI-05, UI-07, UI-22 |
| `ConversationOutcomes.settle`, `case 'exited'` (`conversation-outcomes.ts:142`) | приёмник, иначе `screens.home(trace, lead)` | приёмник, иначе цель из `ExitTargets` → метод `ConversationScreens` |
| `ConversationScreens.back` (`conversation-screens.ts:147`) | «Назад» вариантом | то же + общий шаг с `lead` для выхода |
| `PageClient.exited` (`page-client.ts:596`) | корень — `open(start)`, слой — `clear` | цель из `ExitTargets`; корень — `history.back()` при `depth > 0` без `over`; слой — закрытие (движение назад при `over`) |
| `PageHistory.isStep` (`page-history.ts:131`) | любое изменение адресов — шаг | Р6 |
| `PageHistoryPort`, `PageBrowserWindow.history` (`page-history.types.ts:14,42`) | `current`, `push`, `replace`, `onTraverse` | + `back()` |
| Запись истории (`page-history-record.ts`) | `{ version: 1, regions }` | + необязательные `depth`, `over` |
| `PageHistoryPage` (`page-history.types.ts:29`) | `url`, `snapshot`, `places`, `loading` | + ключ «места» |
| Приложения беседы, страницы | вход `start`, `assigned` | + вход `menu`, сторис `startWork`; `ExampleTrimmedDialogAppDef` — тоже |
| `web-ui/testing` | `ExamplePagesAppDef`, маршруты, `MemoryPageHistory` | + маршрут `/menu`, `MainMenuView`, `exampleWindowPlacements` |
| Набор | `then` нет | + цели по Р10 |
| Снимки | — | до трёх новых `mainMenu start` (беседа, страница, Telegram — сверить); существующие не меняются |

## Сохраняемое поведение

- Существующие сценарии приёмки и 4445 тестов базы; сцены беседы без сторис и без пути (прежнее «в начало»); экраны на входе `start` и `assigned`.
- Порт выхода D-UI-90 и его тесты (`conversation-outcomes.test.ts:751-820`, `conversations.test.ts:1682+`).
- Отключённое в Telegram скрыто; `tg-bot` не правится.
- **Тесты, падающие по построению** (проверить grep по `*.test.ts`, в том числе вне модуля):
  - Состав правил и ядра: `CS/graph/ui-rules.test.ts:8`, `story-def.test.ts`, `ui-graph-provider.test.ts`, `transition-outside-story.rule.test.ts` (тест исключения входа), `ui-set-def`/`ui-module-def`/`ui-app-def`/`code-loaders`.
  - Состав приложений беседы: `chat-graph-provider.test.ts`, `chat-examples.test.ts`, `example-limits.rule.test.ts:109`, `entry-point.rule.test.ts`, `example-graph.test.ts`, `conversations.test.ts`, `conversation-show.test.ts`, `conversation-notices.test.ts`, `example-preview.test.ts`; Telegram — `telegram-menu.test.ts`, `examples/tg-bot/src/example-bot.test.ts:179`.
  - Состав приложения страниц: `page-graph-provider.test.ts:47`, `page-rules.test.ts:106`, `page-url-rules.test.ts` (PG-06, `/menu`), `page-urls.test.ts`, `page-client.test.ts:5520`, `example-pages-graph.test.ts`, `example-preview.test.ts`; `examples/web/src/server/{example-web-graph,example-web.arch}.ts`.
  - **Правило истории (переписываются):** `page-history.test.ts` (`:192-380`); `page-client.test.ts` — `:3669`, `:3684`, `:3695`, `:3706`, `:3715`, `:3726`, `:3738`, `:3923-3970`, `:4028`; `examples/web/src/server/example-web-story.test.ts:324` (при Б остаётся зелёным); `page-browser-history.test.ts` (в подставное окно — `back`).
- Сверка с базой — списком убранных и переписанных тестов в отчёте автора; тестов не меньше 4445 за вычетом убранных дублей (TST-08).

## Внешние зависимости

`dmg-core v0.6.3` — без изменений. Новых `dependsOn`, пакетов и правок `dmg-core` нет. Внешний потребитель порта истории — `examples/web` (`PageBrowserHistory(env.browser)`, `example-page.ts:64`): окно браузера `back()` имеет.

## Правила (ID `rules.md`)

D-UI-6, D-UI-11, D-UI-12, D-UI-13, D-UI-15, D-UI-53, D-UI-54, D-UI-81, D-UI-82, D-UI-90, D-UI-91, D-UI-93, D-UI-94, D-UI-95; UI-01…UI-07, UI-22, UI-23, UI-24, **UI-25**; CH-01, CH-02, PG-02, PG-06; TST-04, TST-05, TST-08, CODE-04.

## Документы

- `docs/decisions.md`:
  - **`D-UI-96`** «Цель исхода: `then`, `ExitTargets`, UI-25; меню — корневая сторис; снято исключение входа» (3а). Р1…Р5, Р9, Р10, Р12; пересмотр UI-03/05/07/22; отвергнуто: поле в `ActionOutcome`, `start` вместо адреса.
  - **`D-UI-97`** «Страница: шаг и замена, движение назад, `back()` порта, `depth` и `over`» (3б). Пересмотр D-UI-81 и D-UI-82; Р6…Р8.
  - Пометки: D-UI-12, D-UI-13, D-UI-15, D-UI-53, D-UI-54 (3а), D-UI-81, D-UI-82 (3б).
- `docs/reference/rules.md`: UI-03 (таблица и «Ограничения» `:107` — исключение входа убрать), UI-05, UI-07, UI-22, UI-25 и «Ограничения» к нему; `checks/rule-catalog` зелёный.
- `debt.md`: `DEBT-UI-52` — приложение страниц не объявляет, что считать шагом; «Назад» на настоящем браузере (асинхронный `history.back()`) не проверялся; «Последний выданный ID» — тем же коммитом.
- `discussion.md`: открытый п. 4 — пометка «решено D-UI-96/97».
- Ф8: `docs/guides/channel-package.md` (таблица исходов `:56`, путь `:113`), «Сторис, экран, уведомление», `llms.txt`.

## Критерии приёмки

1. `ExitTargets` отвечает по сторис приложения: умолчание `back`, `home`, адрес; расхождение целей — UI-25 с текстом нарушения.
2. Беседа: выход при непустом пути возвращает на верх пути с перечитыванием; путь пуст — `home`; порт выхода первый и покрыт тестом при непустом пути.
3. Страница: смена экрана корня — шаг; листание, выбор и действия внутри слоя — замена; открытие слоя — запись `over`; закрытие — движение назад без новой записи; корневой выход при `depth > 0` возвращает назад, иначе — `start`.
4. Сценарий 2 зелёный на основной беседе и странице туда и обратно (перечитывание проверено); урезанная беседа — без шага «туда».
5. Сценарий 6 зелёный на странице («Назад» после закрытия окна — меню; «Назад» при открытом окне закрывает его) и в беседе.
6. Меню — обычная корневая сторис: вход `menu` и маршрут `/menu`, исключение входа из UI-03 снято, `ArchReport` без нарушений на всех приложениях примера и в `examples/web`.
7. Тест на каждое новое и пересмотренное правило (UI-03, UI-05, UI-07, UI-22, UI-25); порядок `UI-01…UI-25`; `checks/rule-catalog` зелёный.
8. `bun run check` пакета зелёный; убранные и переписанные тесты и новые снимки — списком; `tg-bot` — без правок кода.
9. D-UI-96, D-UI-97, `DEBT-UI-52`, пометки записаны; временное поведение для человека — во входе трека 2 в `summary.md`.

## Риски

- **Объём** — отсюда 3а/3б и отрезная линия (цель-адрес).
- **Асинхронное движение назад в настоящем браузере:** на подставной истории `back()` ждёт обработчиков, в `PageBrowserHistory` — нет; запись во время движения блокируется до его конца. Проверка — трек 2.
- **Снятие исключения входа (D-UI-15)** ломает потребителя, у которого вход ведёт на чужие сторис без `leads`; `school` затронет подъём в треке 3.
- **UI-25:** потребитель с одним выходом в двух сторис с разными целями получит новое нарушение.
- **Мост Р12 Ф2** (`assigneeId`, DEBT-UI-50) остаётся в сценарии 2 до Ф4.

## Отчёты

**3а. Тесты (`dmg-test-designer`, Sonnet, `high`).** Red: 4455 pass, 31 fail, 1 error (нет `exit-targets`); `tsc` — 6 ошибок от отсутствующего кода (сверено orchestrator). Новые: `CS/manifest/exit-targets.test.ts` (11), `CS/graph/rules/exit-targets.rule.test.ts` (6), `chat-ui/src/conversation/conversation-exit.test.ts` (10); дополнены `story-def` (+5), `ui-graph-provider` (+2), UI-03/05/07/22, `chat-ui/testing/example/example-graph.test.ts` (+2), приёмка (+5: сценарий 2 и 6 на беседе, меню, порт выхода); `UiScene.exiting`, `UiScene.outcome`. Переписаны: форма сторис, виды и счёт рёбер (45 → 47), состав правил (24 → 25), UI-03 «вход — исключение» → нарушение, `conversation-path.test.ts` (сцена получила сторис с `after: 'home'`). Допущения: поле `after` (принято), сигнатура `ExitTargets.of(app?).of(screen, exit)`, тексты UI-05/22/25, место `redirects` среди видов рёбер. Снимки `mainMenu` — за автором. Кандидатов в чистку нет. Ловушки: `checks/channel-word-scanner` запрещает `page`/`страниц` в `packages/core/src`; CH-02 требует точки входа `menu` в `example-dialog.arch.ts`.

**3а. Автор (`general-purpose`, Opus, `high`).** Зелёный с первого раза: `check` — 4499 pass, 21 снимок (+`mainMenu start` беседы, прежние не изменились), 212 файлов; сверено orchestrator. `ExitTargets` (при разных целях одного выхода — первая сторис приложения; записано в D-UI-96 и «Ограничения» UI-25), ребро `redirects`, свойство `after`; UI-03 без исключения входа, UI-05/07/22 по брифу, UI-25 (`ExitTargetsRule`); беседа — `ConversationScreens.exited`, `stepBack`, `ConversationPath.cut` (`leave` на нём, +2 теста); меню и `startWork` в основном и урезанном приложениях беседы, `MainMenuView`, точки `menu` в `example-dialog.arch.ts`. D-UI-96; пометки у D-UI-6, 12, 13, 15, 53, 54, 94 (6 и 94 — сверх брифа: в D-UI-94 стояло «исключение входа прежнее»). Переписаны (TST-08, убранных нет): ожидание `settled()` в сценарии 6 беседы приёмки (гонка теста), сравнение сторис каналов без `StartWorkStoryDef` (до 3б), `exit-targets.test.ts` без `toEqual` на объединении типов, перечни состава (`chat-graph-provider`, CH-02, `example-limits`, 9 тестов `tg-bot` с `MENU_POINT` из сцены, `package-manifest`). Кандидаты в чистку: фильтр `StartWorkStoryDef` в приёмке — снять в 3б; `MENU_POINT` в сценах Telegram. Наблюдение: в `examples/tg-bot` у `ExampleDialogAppDef` вход `menu` без точки (Р9), `arch:check` у примера нет — CH-02 там не ловится; → Ф7 (примеры на новой форме). Коммит `dmg-ui 508e498`.

**3б. Тесты (`dmg-test-designer`, Sonnet, `high`).** Red: 4465 pass, 78 fail, 2 error (нет `example-pages.placements`, экспорта `exampleWindowPlacements` — приёмка не грузится); `tsc` — 20 ошибок от отсутствующего кода (сверено orchestrator). Выполнимость проверена наброском прод-кода в копии пакета вне репо (зелёно, кроме DOM `mainMenu` в `examples/web`). Новые и переписанные: `page-history` (блок шага переписан, +9), `page-history-record` (+17), `page-browser-history` (+3), `memory-page-history` (+2), `page-client` (выход сторис и цель +7, листание и метки +3, слои, `/menu`; переписаны 11 тестов шага и «Назад», помощник `paged()` → `stepped()`), состав (`example-pages-graph` +2, новый `example-pages.placements.test.ts`, превью `mainMenu`, PG, `package-manifest.web-ui`, `example-views` 6 → 7), приёмка — сценарий 2 (2) и 6 (4) на странице, фильтр `StartWorkStoryDef` снят. **Контракт для автора:** `PageHistoryPage.place()` — id экрана корня; `PageHistoryRecord.write(snapshot, { depth?, over? })`, `marks(record)`; умолчания не пишутся; `PageHistory` читает метки из `port.current().record`, закрытие слоя при `over` — `port.back()` с блокировкой замен до `traversed`; переход из слоя на другой корень — замена записи открытия без `over`; выход слоя с `home`/адресом — цель в корне, затем закрытие слоя; корневой `back` — `depth > 0` и не `over`, иначе `start`; `exampleWindowPlacements = [{ TaskCardScreenDef → modal }]`, меню первой сторис приложения страниц, маршрут `menu` `/menu`. В сценарии 6 тест добавляет `TaskListScreenDef → main` к размещениям (умолчание «из корня — в панель» затёрло бы меню). Кандидат в чистку: `page-client` «закрыть панель Назадом» и `example-web-story.test.ts:324` — оставлены (второй — сквозной на сокете).

**3б. Автор (`general-purpose`, Opus, `high`).** Зелёный с первого раза: `check` — 4561 pass, 22 снимка (+`mainMenu start` страницы), 213 файлов; сверено orchestrator. Порт `back()` (окно, `PageBrowserHistory` — без ожидания `popstate`, `MemoryPageHistory`), `place()`, типы `PageHistoryMarks`, `PageHistoryLayout`; `PageHistoryRecord.write(snapshot, marks)`, `marks()`; `PageHistory.stepped` по Р6 (отложенная смена места на записи `over` — флаг `leaving`), `returnable()`, `back()`; `PageClient.exited` по `ExitTargets` (Р8). Пример страниц: вход `menu`, `StartWorkStoryDef` первой, `/menu`, `MainMenuView` (текст `''` — заголовок даёт рамка), `exampleWindowPlacements`. `examples/web`: тело `MenuBody` без управления. D-UI-97, пометки у D-UI-81, 82 и (сверх брифа) в D-UI-93; DEBT-UI-52; `discussion.md` п. 4. Переписаны по построению: `region-frame.test.ts` (`case 'menu'`), `example-web-graph.test.ts` (рёбра `presents`). Наблюдения: заметка выхода в слое теряется при движении назад (как и на корне); при нескольких одновременных шагах отложенная смена места решается после всех (неточность рода D-UI-81); в `examples/web` ссылка `/menu` ведёт на пустое тело (кнопки — Ф7).

**Ревью (`dmg-reviewer`, Opus, `high`).** `error` нет; 7 warning, 4 info. Сходится: UI-03/05/22/25 с тестами нарушений и текстами `rules.md`, D-UI-96/97 и пометки, D-UI-90 (порт первый, тесты при непустом пути), цель решает ядро, глобалов браузера в ядре нет, `tg-bot` — только тесты. Warning: (1) закрытие не того слоя (окно поверх панели, закрыли панель → `back()` открывает панель снова); (2) изменения корня под слоем (листание) теряются при закрытии слоя движением назад; (3) ветка «`over` при `depth` 0» без теста; (4) `page-client.test.ts:4783` потерял проверку `state`; (5) `turns()` в приёмке — 100 микрозадач вслепую; (6) UI-07 без теста нарушения по `redirects`; (7) выход слоя с адресом и `home` на `start` без тестов. Info: JSDoc `exited`, имя `to` в `UiScene.outcome`, разное поведение каналов при неизвестном экране выхода, `/menu` в `examples/web` без записи долга. Кандидаты в чистку: `page-client.test.ts:3801`, `:4522` (повтор `:3761`); приёмка порта выхода; `example-web-story.test.ts:325`.

**Решения orchestrator по ревью.** Всё — правкой автора 3б: (1) движение назад — только при закрытии слоя, положившего запись `over`; (2) если корень изменился после записи `over`, закрытие слоя — замена со снятым `over`, иначе — движение назад (правило — в D-UI-97); (3)–(7) — тесты, (5) — явный сигнал вместо счёта микрозадач; info — все: неизвестный экран выхода → `back` в `ExitTargets` для обоих каналов, DEBT-UI-51 дополняется телом меню. Чистка: `:3801` и `:4522` убираются; приёмка порта выхода (критерий брифа) и сквозной тест на сокете остаются.

**Правки по ревью (автор 3б, Opus, `high`).** `PageHistory` помнит слой, положивший запись `over`, и состояние под ним: закрытие другого слоя или закрытие после изменения корня — замена (red → green, 4 теста + характеризация «перечитывание той же ревизии идёт назад»); тест «`over` при `depth` 0»; `page-client.test.ts:4783` — проверка `state` возвращена; `MemoryPageHistory.settled()` вместо `turns()` (+2 теста); UI-07 — тест нарушения по `redirects` (мутацией проверен); выход слоя с адресом и `home` на `start` — тесты, код поправлен (корень на цели не открывается заново, слой закрывается как при `back`), D-UI-97 дополнен; `ExitTargets.find(id, exit)` — неизвестный экран → `back` для обоих каналов (+2 теста), пометка у D-UI-96; JSDoc `exited`, `UiScene.outcome(…, after)`; DEBT-UI-51 дополнен меню. Добавлено 13, убрано 2 (дубли `:3801`, `:4522`), переписан 1. Повторное ревью не требуется (`error` не было). Итог — `dmg-ui c7a3117`: `check` — 4572 pass, 22 снимка, 213 файлов; u7-school `check` — 3681 pass.
