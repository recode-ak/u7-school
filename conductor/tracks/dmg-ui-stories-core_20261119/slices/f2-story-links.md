# Бриф Ф2: связи, доступ и состав канала (`f2-story-links`)

Черновик — `dmg-tech-lead` (Sonnet, `high`) 2026-11-19; решения orchestrator — раздел «Решения orchestrator». База: `dmg-ui` `bbe3929` (подъём на `dmg-core` `v0.6.3` и UI-модуль `users` уже в репо). Пути — от `~/dev/tools/dmg/dmg-ui`, ядро — `packages/core/src` (`CS/`), учебный набор — `packages/core/testing/example` (`EX/`). Следующие свободные: `D-UI-94`, `UI-24`, `DEBT-UI-50`.

## Решения orchestrator

| Вопрос | Решение | Как переиграть |
|---|---|---|
| Меню в Ф2 | только в наборе (Р10); вход, маршрут, представления — Ф3 | включить меню в приложения сейчас |
| Ветка вне приложения беседы | второе приложение `ExampleTrimmedDialogAppDef` без `viewUser` (Р9); основное — с ним | поменять приложения местами |
| `userId` карточки без субъекта | мост `assignedTasks.data.assigneeId` + DEBT-UI-50, снимает Ф4 (Р12) | текстовый вход — только код экрана |
| `viewUser.access` | не объявляется: `UserPolicy` не на входе `dmg-core`, клиент `UserAr` не соберёт (Р13); патч `v0.6.4` не делаем | экспорт `UserPolicy` — патч `dmg-core` |
| Путь сценария 2 | исполнитель → «Назначенные мне» → своя карточка (Р11; право `getUser` — сам или администратор, `q_twtfktwvth`); строка spec уточняется в `summary.md` | — |
| `finishTasks.access = canManage` | только объявление; правило задачи требует контекста `{ task }` — форму контекста у сторис решает Ф4 (открытый п. 3) | другой пример `access` в Ф4 |
| Отступление от Р-2 | «экран включают только сторис его модуля» не проверяется; триггер — первая сторис с чужим экраном (`UI-25`); в `summary.md` | правило в Ф6 |
| Кандидат в чистку от подъёма | `EX/users/user-card.test.ts`, тест «пример Def подходит под схему» — повтор UI-20; автор убирает в этой фазе | — |

## Границы

Правим только `dmg-ui`; u7-school — `conductor/`, код не меняется. Версия и `UI_VERSION` (`0.3.2`) не растут, тега и push нет.

- **Манифест и граф ядра.** `CS/manifest/story-def.ts`, `story-def.types.ts`; `CS/graph/{ui-kinds,ui-props,ui-props.types,ui-nodes,ui-edges,ui-graph-reader,ui-rules}.ts`; правила `CS/graph/rules/{transition-outside-story,transition-outside-app,orphan-reference}.rule.ts` и новое `story-leads.rule.ts`.
- **Новое в ядре.** Класс `AppReach` — `CS/manifest/app-reach.ts` (читают граф и исполнитель — поэтому манифест, а не `runtime`).
- **Исполнитель.** `CS/runtime/{screen-runtime.types,screen-runtime,instance-views,action-run,screen-instance.types}.ts`.
- **Каналы — одна строка.** `packages/chat-ui/src/conversation/conversations.ts:278` и `packages/web-ui/src/client/page-client.ts:179`: передать `app` в `ScreenRuntime`. Остальное в `chat-ui`, `web-ui`, `tg-bot` не трогаем.
- **Тестовые утилиты.** `packages/core/testing/ui-arch.ts` (`UiScene.story` — поля по умолчанию).
- **Учебный набор.** `EX/todo/{assigned-tasks.screen,assigned-tasks.code,plan-tasks.story,finish-tasks.story,follow-assigned.story}.ts`; новые `EX/todo/main-menu.{screen,code}.ts`, `EX/todo/start-work.story.ts`; `EX/users/view-user.story.ts`; `example-codes{,.types}.ts`, `index.ts`.
- **Приложения примера.** `packages/chat-ui/testing/example/{example-dialog.app,example-dialog.views,example-dialog.arch}.ts` и новый `user-card.view.ts`; новое `example-trimmed.app.ts`; `packages/web-ui/testing/example/{example-pages.app,example-pages.views}.ts` и новый `user-card.view.ts`.
- **Приёмка.** `acceptance/channels-story.test.ts`.
- **Документы пакета.** `docs/decisions.md`, `docs/reference/rules.md`, `debt.md`.
- **Не трогаем.** `tg-bot` (его приложение `viewUser` не включает — действие отрезается само), `ExampleWindowedAppDef`, `routed-pages.app.ts`, `examples/*`, гайды и `llms.txt` (Ф8). Субъект, доступность и тип вида — Ф4; цель исхода, «Назад» и меню в приложениях — Ф3.

## Решения брифа

| № | Решение | Как переиграть |
|---|---|---|
| Р1 | **`leads` — функция-thunk**, как `ScreenAction.to` (`CS/manifest/screen-action.ts:22,37`): `leads?: () => readonly AnyStoryDef[]`, у класса `readonly leads` (по умолчанию `() => []`). Цикл «A ведёт в B, B в A» с массивом невозможен (TDZ). Цена — аннотация возврата (TS7022). | массив — правка двух файлов манифеста и 4 сторис |
| Р2 | **`access?: AnyRule`, `rules?: readonly AnyDomainRule[]`** — ссылки на объекты домена (`TaskPolicy.rules.canManage`, `TaskRules.rules.withinOpenLimit`), как `policy` и `rules` у UC. В Ф2 только **объявляются**: вычисление требует субъекта (Ф4, ФР-8). | — |
| Р3 | **`callers` у сторис остаются**: `callers` — вид вызывающего, `access` — субъект и права (как у UC, D-UI-11). UI-01 не пересматривается. | замена — `story-def*`, `ui-props`, UI-01, 4 сторис |
| Р4 | **Граф — три новых вида рёбер `dmg-ui`:** `leads` (сторис → сторис), `requires` (сторис → доменное правило, id `DomainIds.rule`), `omits` (приложение UI → отрезанная сторис). `access` — свойство узла сторис `access?: NormalizedRule` (как `policy` UC). | переименование — `ui-kinds.ts` и тесты |
| Р5 | **Один узел у сторис из нескольких мест** — уже даёт `UiIds.story` (`CS/address/ui-ids.ts:36-39`); `UiEdges` ставит по ребру `leads` от каждого источника. Тест — сцена с двумя источниками одной цели. | — |
| Р6 | **Сверка `leads` с переходами — правило UI-24**, не `UiSetDef.define`: переходы видны только в графе. Заявленная связь без перехода — UI-24; переход на чужую сторис без связи — UI-03. | проверка в `UiSetDef.define` |
| Р7 | **«Переход ведёт в сторис T» = экран-цель — `start` сторис T из `leads` сторис источника.** Общий `start` у `planTasks` и `finishTasks` подтверждает обе связи одним переходом. | любой экран T |
| Р8 | **Состав канала решает ядро — `AppReach.of(app)`:** `cuts(screen, action)` — у действия есть `to`, нет `uc`, и ни один экран-цель не входит в экраны сторис приложения; `omitted()` — сторис из `leads` сторис приложения, которых в приложении нет. Один класс на граф (`omits`) и исполнитель. `ScreenRuntimeSpec.app?` необязателен (превью и фикстура без приложения ничего не режут). `InstanceViews` не кладёт отрезанное в `InstanceView.actions`, `ActionRun` отвечает `unavailable: unknown`. Представления каналов решения не принимают (ФР-10). | признак в виде — Ф4 меняет вид |
| Р9 | **Беседа: основное `ExampleDialogAppDef` включает `viewUser`, новое `ExampleTrimmedDialogAppDef` (`exampleTrimmed`) — без него.** Представления общие `exampleDialogViews`; в `ExampleDialogArch` — рядом с `ExampleWindowedAppDef`. Сценарий 3 — на урезанном и на странице. | поменять местами |
| Р10 | **Меню — только в наборе.** Корневая сторис `startWork`: экран `mainMenu` (`reads: []`, `data: {}`, действия `tasks` → `taskList`, `assigned` → `assignedTasks`, `close`, выход `closed`, пример), `leads: [planTasks, finishTasks, followAssigned]`. Вход меню, маршрут `/menu`, представления, снятие исключения входа из UI-03 — Ф3 (D-UI-15, порт выхода D-UI-90 остаётся). | включить в приложения сейчас |
| Р11 | **Ход вперёд сценария 2: исполнитель из «Назначенные мне» открывает свою карточку.** Роли `admin` в `ExampleApp` нет; карточка владельца исполнителю — `ACCESS_DENIED` (путь «скрыто» — Ф4). Шага «карточка задачи» нет. | — |
| Р12 | **Мост `userId`:** `assignedTasks.data.assigneeId?: uuid` — исполнитель из назначения первой строки (`state.assignment.assigneeId` из `listAssignedTasks`; пусто, когда поручений нет). Действие `openAssignee` (`to: [UserCardScreenDef]`, `available` ⇔ `assigneeId` задан) ведёт на `userCard`. DEBT-UI-50, снимает Ф4 (`userId` из субъекта). Отвергнуто: текстовый вход uuid, карточка владельца. | текстовый вход — только код экрана |
| Р13 | **Примеры доступа и правил:** `planTasks.rules = [TaskRules.rules.withinOpenLimit]`, `finishTasks.access = TaskPolicy.rules.canManage`; `viewUser.access` не объявляем. | — |

### Что пересматривается в правилах (`docs/reference/rules.md`)

| Правило | Что делаем | Текст нарушения |
|---|---|---|
| UI-01 | без изменений (Р3) | прежний |
| UI-03 | `leadsTo` на экран без общей сторис допустим, если цель — `start` сторис из `leads` сторис экрана-источника. Исключение для экрана-входа — до Ф3 | `действие <id> ведёт на экран <цель>, с которым у экрана нет общей сторис и который не старт сторис из связей сторис` |
| UI-05 | переход на экран вне сторис приложения не нарушение, если ветка отрезана: цель — `start` сторис T, T в `leads` сторис приложения с экраном-источником, T нет в приложении (`omits`). Вход на чужой экран — нарушение | прежний; о переходе — «и не заявлен в связях сторис» |
| UI-07 | логика прежняя; тест «меню — единственный вход, остальное достижимо» | прежний |
| UI-22 | нарушение и для ребра `requires` во внешний конец: правило в `rules` сторис не проверяет ни один UC | `сторис <id> требует правило «<имя>», которого нет в графе: его не проверяет ни один UC` |
| **UI-24** (новое) | связь `leads` без подтверждения: ни один экран сторис-источника не переходит на `start` сторис-цели | `сторис <id>: связь с <сторис> не подтверждена переходом на её стартовый экран <экран>` |

## Шаги

**1. `dmg-test-designer` — red-тесты** (Sonnet, `high`; TST-04: 10–20 строк, TST-05: без глушения).

Ядро:
- `CS/manifest/story-def.test.ts`: `leads` по умолчанию `[]`, `access`/`rules` пусты; `normalize()` даёт имена `leads`, `rules`, свёрнутый `access`; **`def.access === TaskPolicy.rules.canManage`** (ссылка), в свойствах узла — `canManage.normalize()`.
- `CS/graph/ui-graph-provider.test.ts`: рёбра `leads`, `requires`, `omits`; **у `viewUser` один узел и два входящих `leads` в сцене с двумя источниками**; свойство `access` узла сторис.
- `CS/graph/rules/story-leads.rule.test.ts` (UI-24): зелёный; связь без перехода — нарушение с текстом; переход на не-`start` экран цели не подтверждает; два источника одной цели; общий `start`.
- `transition-outside-story.rule.test.ts` (UI-03): на `start` сторис из `leads` — без нарушения; на не-`start` экран — нарушение; без `leads` — нарушение.
- `transition-outside-app.rule.test.ts` (UI-05): отрезанная ветка — без нарушения; та же цель без связи — нарушение; цель в приложении — без нарушения.
- `orphan-reference.rule.test.ts` (UI-22): `rules` с правилом без UC — нарушение; `leads` на сторис вне набора — нарушение.
- `unreachable-screen.rule.test.ts` (UI-07): меню — единственный вход.
- `CS/manifest/app-reach.test.ts` (новый): `cuts` — без `uc`, цели вне приложения; не отрезано при `uc`, при цели в приложении, при смешанных целях, при переходе на свой экран; без `app` ничего не отрезано; `omitted()`.
- `CS/runtime/screen-runtime.test.ts`, `screen-instance.test.ts`: в `InstanceView.actions` отрезанного нет; `act` по его имени — `unavailable: unknown`.
- `CS/graph/ui-rules.test.ts:8` — порядок `UI-01…UI-24`.
- Учебный набор (как `EX/users/user-card.test.ts`): `mainMenu` и примеры, переходы `tasks` и `assigned`, `openAssignee`.

Каналы (минимум):
- `chat-ui` (`conversation*.test.ts`): в приложении без `viewUser` у «Назначенные мне» нет варианта «Карточка исполнителя»; в основном — есть.
- `web-ui` (`page-client.test.ts`): то же для области страницы.

Приёмка — `acceptance/channels-story.test.ts`, **сценарий 3 на двух каналах**: `base()` — `users: [A, B]` (`testUuid(2)`); B создаёт задачу и назначает на A (`CreateTaskUcDef`, `AssignTaskUcDef` через `example.api.dispatch`). A: в беседе (`ExampleTrimmedDialogAppDef`) «Назначенные мне» без варианта карточки; на странице (`ExamplePagesAppDef`, вход `assigned`) — есть. **Ход вперёд сценария 2:** на странице и в основной беседе нажатие даёт `userCard` с `active: true`. Возврат и «Назад» — Ф3. `ArchReport.of(ExampleDialogArch)` без нарушений на трёх приложениях беседы.

**2. Автор (`general-purpose`, Opus, `high`)** — ядро (`StoryDef`, `AppReach`, граф, UI-24, пересмотр UI-03/05/22), исполнитель, одна строка `app` в `conversations.ts:278` и `page-client.ts:179`, учебный набор и приложения примера, записи `D-UI-94`, `D-UI-95`, каталог правил, `DEBT-UI-50`; кандидат в чистку от подъёма. Комментарии по CODE-04, без слов «трек», «фаза» и ссылок на сценарии (`checks/track-references`, `checks/rule-catalog`, `checks/docs-links`).

**3. Ревью (`dmg-reviewer`, Opus, `high`):** UI-блок `rules.md`, D-UI-11/15/93, ФР-10 («решения нет в каналах»), TST-08, правки каналов — ровно по одной строке; diff подъёма `bbe3929` — тоже.

## Было → станет

| Артефакт | Было | Станет |
|---|---|---|
| `StorySpec`/`StoryDef` (`CS/manifest/story-def.ts:21-29`) | `callers, goal, start, screens, outcomes` | + `leads` (thunk), `access?`, `rules?` |
| `NormalizedStory` (`story-def.types.ts:44-52`) | без связей | + `leads: string[]`, `rules: string[]`, `access?: NormalizedRule` |
| `UiStoryProps`, `UI_PROPS.story` (`ui-props.ts:50-56`) | `callers, goal, start, outcomes` | + `access?` (`nested`) |
| `UI_EDGE_KINDS`/`UI_KINDS` | 11 видов рёбер | + `leads`, `requires`, `omits` |
| `UiEdges.list` (`ui-edges.ts:34-62`) | `includes` | + `leads`, `requires` у сторис, `omits` у приложения |
| `ScreenRuntimeSpec` | набор, код, порты | + `app?: AnyUiAppDef` |
| `InstanceViews.ready` (`instance-views.ts:36`) | все действия | без отрезанных |
| `assignedTasks` | `close`, данные `{ tasks }` | + `openAssignee`, `data.assigneeId?`, пример; комментарий «переходов нет» заменить |
| Набор (`EX/`) | `todo` (3 сторис) и `users` | + `mainMenu`, `startWork`; `leads` у `startWork`, `followAssigned → viewUser`; `rules` у `planTasks`, `access` у `finishTasks` |
| Приложения | без `viewUser` | основное беседы и страницы — с `viewUser` (+ `UserCardView`); `ExampleTrimmedDialogAppDef` без него; windowed и tg — без изменений |
| Правила | UI-01…UI-23 | + UI-24; пересмотрены UI-03, UI-05, UI-22 |

## Кто читает `StoryDef` сегодня

| Читатель | Путь | Что ломается |
|---|---|---|
| Граф: узлы, рёбра | `CS/graph/ui-nodes.ts:79-100`, `ui-edges.ts:38-41,57` | меняются |
| Правила | `story-callers.rule.ts:11` (UI-01), `story-form.rule.ts:11` (UI-23), `exit-without-outcome.rule.ts:12` (UI-04), `filled-texts.rule.ts:41` (UI-13), `screen-without-story.rule.ts` (UI-02) | не ломаются |
| `UiIds`, модуль, приложение | `CS/address/ui-ids.ts:36-39`, `ui-module-def.ts:23,37`, `ui-app-def.ts:31,47` | тесты, фиксирующие свойства |
| Тестовые утилиты | `packages/core/testing/ui-arch.ts:83` (`UiScene.story`) | поля необязательные |
| `chat-ui`, `web-ui`, `tg-bot` (`src/`) | `StoryDef` не читают | ничего |
| `tg-bot/testing` | `telegram-graph-scene.ts` | действие отрезается, `arch:check` зелёный |
| Учебный набор | 4 сторис `EX/todo`, `EX/users` | правим `leads/access/rules` |

## Сохраняемое поведение

- Существующие сценарии приёмки и 4383 теста базы.
- В основном приложении беседы и странице меняется только «Назначенные мне» (одно действие).
- **Тесты состава набора и приложений** падают по построению, переписываются: `CS/graph/ui-graph-provider.test.ts` (узлы, рёбра, действия), `ui-set-def.test.ts`, `ui-module-def.test.ts`, `ui-app-def.test.ts`, `code-loaders.test.ts`, `chat-examples.test.ts`, `page-urls.test.ts`, `page-url-rules.test.ts` (PG-06), проверить `chat-graph-provider.test.ts`, `page-graph-provider.test.ts`, `examples/web/src/server/example-web-graph.test.ts`; снимки превью (`assignedTasks two` — новая кнопка, новые снимки `mainMenu`) — сверять построчно.
- Убранные и переписанные тесты — списком в отчёте автора.

## Внешние зависимости

`dmg-core` `v0.6.3` — `TaskPolicy`, `TaskRules`, `OPEN_TASKS_LIMIT`, `GetUserUcDef`, `ListAssignedTasksUcDef` (стабильный вход). Новых `dependsOn`, пакетов и правок `dmg-core` нет.

## Правила

D-UI-6, D-UI-11, D-UI-15 (исключение входа до Ф3), D-UI-90, D-UI-91, D-UI-93; UI-01…UI-07, UI-11, UI-13, UI-14, UI-20, UI-22, UI-23, **UI-24**; CH-01, CH-02, PG-02/PG-06; TST-04, TST-05, TST-08, CODE-04. Записи: `D-UI-94` «Сторис: связи (`leads`), доступ (`access`), правила (`rules`), UI-24; `callers` остаются; пересмотр UI-03/05/22»; `D-UI-95` «Состав канала: отрезанное действие не показывает ядро (`AppReach`), `omits` в графе»; пометки у D-UI-6 и D-UI-15 («уточнено D-UI-94»). `DEBT-UI-50` — мост `assigneeId` (погашает субъект в контексте экрана); «Последний выданный ID» — тем же коммитом.

## Документы

`docs/decisions.md` (D-UI-94, D-UI-95, пометки), `docs/reference/rules.md` (UI-24, пересмотренные UI-03, UI-05, UI-22 — таблица и «Ограничения правил», пункт про UI-03 на `:106`), `debt.md`. Гайды, `llms.txt`, `discussion.md` — Ф8.

## Критерии приёмки

1. Связь даёт ребро `leads`; у сторис из двух мест один узел и два входящих ребра.
2. `access` и `rules` — ссылки на `TaskPolicy` и `TaskRules` (равенство ссылок), копий правил в UI нет; `rules` с правилом без UC — UI-22.
3. Действие, ведущее только в сторис вне приложения, не показано в `InstanceView.actions` и недоступно по сигналу; `omits` и `leadsTo` видны в графе; `ArchReport.of(ExampleDialogArch)` без нарушений на трёх приложениях беседы.
4. UI-24, UI-03, UI-05, UI-22 — тесты с нарушением и зелёные; UI-07 — тест меню; `checks/rule-catalog` зелёный.
5. Сценарий 3 зелёный на беседе (урезанное приложение) и странице; ход вперёд сценария 2 — на странице и в основной беседе.
6. `bun run check` пакета зелёный, тестов не меньше 4383; убранные и переписанные — списком.

## Риски

- **Снимки и перечни состава** — сверка построчно; новые экраны не меняют чужие снимки.
- **Цикл типов** `leads` (TS7022) — thunk с аннотацией.
- **`omits` по транзитивности:** только прямые `leads` сторис приложения.
- **Мост Р12** живёт до Ф4; если Ф4 переставят после Ф3 — остаётся в сценарии 2 Ф3.

## Отчёты

**Тесты (`dmg-test-designer`, Sonnet, `high`).** Red: 4387 pass, 39 fail, 3 error (нет `app-reach`, `main-menu`, `ExampleTrimmedDialogAppDef`); `tsc` — 43 ошибки от отсутствующего кода. Новые: `story-leads.rule.test.ts` (7), `app-reach.test.ts` (12), `EX/todo/main-menu.test.ts` (6), `EX/todo/assigned-tasks.test.ts` (5), сцена `packages/core/testing/ui-cut-scene.ts`; дополнены `story-def`, `ui-graph-provider`, UI-03/05/22, `screen-runtime`, `screen-instance`, приёмка (`users: [A, B]`, сценарий 3 и ход вперёд сценария 2). Допущения (сигнатуры `AppReach`, имена экспортов, текст UI-05, `omits` у windowed) приняты orchestrator. Кандидаты в чистку — тест меню UI-07, `conversation-reach.test.ts`, блок `page-client.test.ts` (повтор приёмки) — удалены автором по решению orchestrator.

**Автор (`general-purpose`, Opus, `high`).** Зелёный: `check` — 4447 pass, 20 снимков, 209 файлов (3 прогона подряд). Ядро, граф (31 узел, 45 рёбер), UI-24, пересмотр UI-03/05/22, исполнитель (`app?`, отрезанное — вне `actions`, `unavailable: unknown`), каналы — по строке `app`, набор, приложения, D-UI-94, D-UI-95 (+ пометки у D-UI-6, D-UI-12, D-UI-13, D-UI-15), DEBT-UI-50. Удалены по TST-08: пример `user-card`, тест меню UI-07, `conversation-reach.test.ts`, блок `page-client.test.ts`. Снимки — только `assignedTasks two` (chat, web, tg). Отступления (приняты): `cuts` — каждый экран-цель вне сторис приложения и в экранах отрезанной сторис (иначе в приложении без сторис отрезались бы все переходы и UI-05 молчал); приёмка считает только `getUser` от `user` (резолвер зовёт системно). **Эскалация** `examples/web` (UI-06 у `userCard` в `ExampleWebArch`) — orchestrator: вариант A, DOM-представление `UserCardView` без кнопки в `AssignedBody` (кнопка — Ф7). Кандидат в чистку: `chat-graph-provider.test` и `example-limits.rule.test` — одна сцена UI-06.

**Ревью (`dmg-reviewer`, Opus, `high`).** 1 `error`: после удаления блока `page-client.test.ts` (решение orchestrator) отрезание на странице ничем не проверялось — тест на урезанном страничном приложении возвращён, orchestrator проверил мутацией (без строки `app,` — 2 падения). 7 warning: `cuts` шире UI-05 (оставлено, записано в D-UI-95, тест «не `start`»), тест броска «приложение другого набора», текст карточки в приёмке беседы и тело `user` в `examples/web`, 5 групп дублей (TST-08/09) удалены или слиты. 7 info исправлены: `primary` не отдаётся, если отрезано; D-UI-13 и D-UI-94 уточнены; DEBT-UI-51 (DOM-карточка недостижима). Итог — `dmg-ui aee3feb`: `check` — 4445 pass, 20 снимков, 209 файлов. Кандидат в машинную проверку: TST-09 — перечни состава учебного набора в тестах Def и экранов повторяются от среза к срезу.
