# Бриф Фазы 5: `dmg-ui-core_20261116` — учебный пример и диалоговый канал

Бриф записан оркестратором 2026-11-16 (черновик — `dmg-tech-lead`, Opus). Закрывает ФР-11, ФР-12 (диалоговый канал), ФР-13 (помощник); критерии 2 и 6 (сквозной), 8 (часть: диалоговый канал), 12 (на уровне канала). Репо — `~/dev/tools/dmg/dmg-ui` (HEAD `4a28d69`, `dmg-core` по тегу `v0.6.0`; базовая линия — 504 теста в 58 файлах, зелёные — перепроверено `bun test`). Учебное приложение — `~/dev/tools/dmg/dmg-core` (HEAD `e77b23a`: DEBT-3 уточнён, не запушен). Номера решений `dmg-ui` (`D-UI-<n>`) — в Ф7; решение `dmg-core` — `D-103` (серия пакета, D-102 — последняя, `docs/decisions.md`).

## Решения оркестратора по черновику

- **Модели** — по плану фазы: `dmg-test-designer`, авторы А, Б, В (`general-purpose`) и ревью — Opus: образца примера и канала нет, срез 1 — правка платформы.
- **Стратегические С-1…С-4** заданы Нурболату через herald 2026-11-16 (`q_uqq8reo9c1`, `q_a362p3u6ot`, `q_y4vmxow868`, `q_3j7i97czwd`); ответа за 3 минуты нет — по инструкции «Автопилот» приняты рекомендованные варианты (переиграть дёшево):
  - **С-1 — (а):** три UC, DCS, правило Policy, метод репозитория; патч `0.6.1`, D-103. Переиграть: следующий патч пакета, пока тег не запушен — правка на месте.
  - **С-2 — как в рекомендации:** в ядро — `ViewChange` и `ScreenViewOf<D>`; обход в канале — повтор загрузки, декодирование `moved.address`, подписи действий; `on` узла канала на уровне `UiServer` — отложено до трека `tg-bot`. Переиграть: правки аддитивные; `reload` и `openJson` добавляются без слома.
  - **С-3 — (а):** `ScreenPreview` в корне `dmg-ui`, пример уведомления без `payload`. Переиграть: перенос класса во вход `dmg-ui/testing`.
  - **С-4 — (а):** вход `dmg-ui/testing` отдаёт пример, диалоговый канал, помощник, `MemoryUiObserver`. Переиграть: одна правка `testing/index.ts`.
- **Тактические Т-1…Т-14 приняты** как в черновике.
- **Расхождение 1 снято:** spec (Обзор, ФР-11) называет `dmg-core@0.6.1` и D-103.
- **Расхождение 2 (порядок задач плана):** red-тесты `dmg-core` (шаг 1а) входят в задачу «Релиз `dmg-core`»; задача «Red-тесты» плана — шаг 1б (`dmg-ui`). Шаги 1а и 1б идут параллельно (разные репо), затем параллельно автор А и срез 2 автора Б.
- **Коммиты.** Red-тесты срезов 3 и 4 на время коммитов K4 и K5 оркестратор выносит из дерева и возвращает (как в Ф2–Ф4).
- **Push тега `v0.6.1`** — вопрос Нурболату без таймаута после K3; до ответа `dmg-ui` собирается на `file:../dmg-core` (Т-10), K7 — после push.

## Границы

**Репо `dmg-core`** (отдельный релиз, правка по порядку «Правка платформы `dmg-core`»):
- `src/testing/example/todo/` — три Def UC, правило Policy, DCS, экспорт в `contract.ts` и `index.ts`;
- `src/testing/example/app/todo/` — три реализации UC, метод репозитория (порт, JSON, фейк), карта модуля;
- тесты, закрепляющие состав учебного модуля (список ниже);
- `docs/decisions.md` (D-103), `verified:` четырёх документов из `docs:impact`, `package.json` (`0.6.1`).

**Репо `dmg-ui`:**
- `packages/core/src/runtime/` — причина изменения у `onChange` (`ViewChange`), тип `ScreenViewOf<D>`, класс `ScreenPreview` (С-2, С-3); `src/index.ts`.
- `packages/core/testing/`:
  - **новый `example/`** — учебный пример (проект): набор UI, модуль `todo`, сторис, экраны, уведомления, их код, загрузчики кода;
  - **новый `example/dialog/`** — привязка примера к диалоговому каналу: приложение UI `exampleDialog`, представления экранов и уведомлений, сборка графа примера;
  - **новый `dialog/`** — учебный диалоговый канал (пакет канала, зародыш ничего не переносит: остаётся в `testing`);
  - **новый `preview/`** — помощник рендера примеров (ФР-13), от канала не зависит;
  - `index.ts` — вход `dmg-ui/testing` (С-4);
  - удаляются `ui-fixture.ts`, `ui-fixture-code.ts`, `ui-notification-code.ts`, `ui-two-users.test.ts` (Т-1, Т-7); `ui-runtime-fixture.ts`, `ui-arch.ts` — импорты на пример; `MemoryUiObserver` переезжает в `testing/memory-ui-observer.ts`.
- `checks/core-import-scanner.ts` (+ тест) — зоны «учебный пример», «привязка примера к каналу», «учебный канал» вместо зоны `testing/*-code.ts`; `checks/package-manifest.test.ts` — корень (`ScreenPreview`) и состав `dmg-ui/testing`.
- `package.json` — `devDependencies.dmg-core` → `#v0.6.1` (до push — `file:../dmg-core`, Т-10), `peerDependencies.dmg-core` → `^0.6.1`.
- Все тесты ядра, импортирующие фикстуру (25 файлов: `grep -rln "ui-fixture" packages checks`), — перевод на пример.

**Не трогать:** страничный канал, свой вид узла канала и правило канала (Ф6); документы `dmg-ui` — README, гайды, каталог правил (Ф7); граница JSON и С-7 (Ф6); код u7-school. Peer — только `dmg-core` и `valibot`. В `src` нет `init(`, полей с `!`, `any`, слов канала.

## Решения брифа

Умолчания по образцу и по ответам Нурболата. Стратегическое — в «Открытых вопросах» (С-1…С-4), тактическое — Т-1…Т-14.

### 1. Дополнение учебного приложения `dmg-core` (решение Нурболата, состав — С-1)

Минимум, которого хватает примеру: три UC, одно правило Policy, один DCS, один метод репозитория.

| Def (`todo/task/uc/`) | Тип, `callers`, `visible` | Вход → выход | Ошибки | Policy | События | Зачем примеру |
|---|---|---|---|---|---|---|
| `CompleteTasksUcDef` `completeTasks` «Выполнить задачи» | command, `['user']`, `visible: true`, `aggregate: TaskArDef` | `{ taskIds: uuid[] }`, `minLength(1)`, `maxLength(TASK_BATCH_LIMIT)` (константа, 10), `v.description('Задачи')` → `{}` | `TASK_NOT_FOUND`, `TASK_ALREADY_DONE`, `TASK_ARCHIVED` | новое `TaskPolicy.rules.canManageAll` | `completed` на каждую задачу | «выполнить выбранные» одной командой (расхождение 6 Ф4, design §2 п. 4) |
| `ListAssignedTasksUcDef` `listAssignedTasks` «Назначенные мне» | query, `['user']`, `visible: true` | `{}` → `v.array(v.pick(TaskState, ['uuid', 'title', 'status', 'ownerId']))` | — | `allowAll` | — | экран «Назначенные мне», чтение уведомлений от имени исполнителя (расхождение 7 Ф4) |
| `GetTaskAssigneeUcDef` `getTaskAssignee` «Исполнитель задачи» | query, `['system']`, без `visible` | `{ taskId }` → `v.object({ assigneeId: v.optional(F.uuid('исполнителя')) })` | `TASK_NOT_FOUND` | `allowAll` | — | получатели `from: 'query'` в живом `ExampleApp` (вход Ф5 из f4 стр. 597, 669) |

Состав по слоям:
- **Policy** (`todo/task/task.policy.ts`): правило `canManageAll` = `Rule.anyOf({ name: 'canManageAll', label, denyMessage }, ownsAll, Rule.hasRole('admin'))`, контекст `TaskBatchCtx = { tasks: readonly ReadonlyAr<TaskAr>[] }`. Policy вправе смотреть на несколько агрегатов (`docs/guides/policy.md:24`, D-40); участвует субъект — значит Policy (DOM-15).
- **DCS** (`todo/task-completion.dcs.ts`, `TaskCompletionDcs`): `completeAll(at): Result<readonly TaskAr[], ErrorOf<ALREADY_DONE | ARCHIVED>>` — по образцу `TaskReleaseDcs` (`todo/task-release.dcs.ts:13-41`); мутация нескольких агрегатов — DCS (DOM-06, `docs/reference/rules.md:64`). Первый отказ `TaskAr.complete` — отказ всей операции; UC регистрирует в UoW только при `ok` (сохранение без отката — D-15, `docs/reference/errors-result.md:68`: допущение учебного примера, писать в JSDoc DCS).
- **Репозиторий:** `findActiveByAssignee(userId): Promise<TaskAr[]>` — порт `app/todo/task/task.repo.ts:5-12` (рядом — `findActiveByParticipant`, `:10`), `infra/task.json-repo.ts`, `task.repo.fake.ts`; контрактный тест — `infra/task.json-repo.test.ts`.
- **Реализации** (`app/todo/task/uc/`): `CompleteTasksUc` (`load` — задачи по уникальным id, нет — `TASK_NOT_FOUND`; `execute` — DCS и `uow.register` каждой), `ListAssignedTasksUc` (`findActiveByAssignee(subject).map(view)`, как `ListTasksUc` (`app/todo/task/uc/list-tasks.uc.ts`)), `GetTaskAssigneeUc` (`findById` → `{ assigneeId: task.view().assignment?.assigneeId }`). Карта — `app/todo/todo.module.ts:22-28`.
- **Контракт:** `todo/contract.ts` — три экспорта со строками «Кто/Зачем»; `todo/index.ts` — `TaskCompletionDcs`, `TaskBatchCtx`, `TASK_BATCH_LIMIT`; `TodoModuleDef.useCases` (`todo/todo.module.ts:19-25`) — плюс три.
- **Версия:** `0.6.1` — по прецеденту D-101 (`0.5.1`: аддитивная правка `testing/example`, корень не меняется). Запись **D-103** нужна: D-101 перечисляет ровно четыре UC с `visible` — теперь шесть, и вход `dmg-core/testing/example` растёт. В тот же релиз уходит `e77b23a` (DEBT-3).
- **Push тега** — только с подтверждения Нурболата (правило трека; не по таймауту).

### 2. Учебный пример: состав (ФР-11)

Пример — бывшая фикстура Ф2–Ф4, перенесённая и доращённая (Т-1): фикстура уже покрывает почти всё из ФР-11 (`testing/ui-fixture.ts:35-270`). Имена Def и `id` прежние (`exampleUi/todo/taskList`), кроме приложения UI: `exampleConsole` → `exampleDialog`.

Раскладка (`packages/core/testing/example/`):

| Файл | Содержимое |
|---|---|
| `example-ui.set.ts` | `ExampleUiSetDef` (`exampleUi`, `app: ExampleAppDef`, модули `[TodoUiModuleDef]`) |
| `example-codes.ts` | `exampleCodes(): CodeLoaders` — ленивые `() => import('./todo/…code')` (С-4 Ф4) |
| `todo/todo.ui-module.ts` | `TodoUiModuleDef`: экраны `taskList`, `taskCard`, `assignedTasks`; сторис `planTasks`, `finishTasks`, `followAssigned`; уведомления `taskAssigned`, `taskCompleted` |
| `todo/task-list.screen.ts`, `todo/task-list.code.ts` | список задач |
| `todo/task-card.screen.ts`, `todo/task-card.code.ts` | карточка задачи |
| `todo/assigned-tasks.screen.ts`, `todo/assigned-tasks.code.ts` | назначенные мне |
| `todo/*.story.ts` | три сторис |
| `todo/task-assigned.notification.ts`, `todo/task-assigned.code.ts` | уведомление о назначении |
| `todo/task-completed.notification.ts`, `todo/task-completed.code.ts` | уведомление о выполнении |
| `todo/example-tasks.ts` | константы примеров (`TASK_A`, `TASK_B`, `OWNER`) и строка задачи (`taskRow`) |
| `dialog/example-dialog.app.ts` | `ExampleDialogAppDef` |
| `dialog/*.view.ts`, `dialog/example-dialog.views.ts` | представления диалогового канала и их реестр |
| `dialog/example-dialog.arch.ts` | `ExampleDialogArch: ArchApp` — `ExampleArch` + `UiGraphProvider` + `DialogGraphProvider` |
| `index.ts` | экспорт примера для `testing/index.ts` |

Взаимные `to` — thunk с аннотацией `(): readonly AnyScreenDef[] => [...]` (f2 стр. 592, TS7022). Код и манифесты импортируют ядро по имени `dmg-ui`, домен — `dmg-core/testing/example` (критерий 2).

#### Экраны

**`taskList` — «Мои задачи»** (`task-list.screen.ts`; было `ui-fixture.ts:35-137`):
- `params`: `v.strictObject({ page: int ≥ 0, 'Номер страницы списка, с нуля' })` — было `index` (смещение), Т-2; страница — параметр адреса, смена страницы — переход на тот же экран.
- `reads`: `[ListTasksUcDef]`; `data`: `{ tasks: TaskRow[], hasMore: boolean }` (`marked` убрано, Т-3); `TaskRow = { uuid, title, status: 'open' | 'done' }`.
- `state`: `v.strictObject({ selected: uuid[] 'Выбранные задачи' })`; `initialState` → `{ selected: [] }`.
- `load`: `listTasks` → строки без архивных → срез `[page * PAGE, (page + 1) * PAGE)`, `hasMore`; `PAGE = 2` (предел открытых задач — 3, `todo/task/task.rules.ts:10`: при 10 вторая страница недостижима).
- Действия:

| Имя | UC | Вход | `available` | Шаги → переход |
|---|---|---|---|---|
| `create` (основное, `visible`) | `createTask` | `{ title }` (`nonEmpty`) — текстовый вход | всегда | `done` → выход `created` `{ taskId }` |
| `open` | — | `{ taskId }`, варианты — `data.tasks` | есть задачи | `done` → `TaskCardScreenDef.at({ taskId })`, `to: [taskCard]` |
| `completeSelected` | `completeTasks` | — | `state.selected.length > 0` | `command` → `{ taskIds: state.selected }`; `confirm`; `done` → свой адрес (`stayed`) |
| `next` | — | — | `hasMore` | `done` → `at({ page: page + 1 })` |
| `prev` (новое) | — | — | `page > 0` | `done` → `at({ page: page - 1 })` |
| `close` (новое) | — | — | всегда | `done` → выход `closed` |

- Локальное: `toggle` `{ taskId }`, варианты — `data.tasks`; чужой id выбор не меняет (`ui-fixture-code.ts:42-55`).
- Выходы: `created` (`{ taskId }`), `closed`.
- `refresh`: `{ event: created, subject: 'ownerId' }`, `{ event: completed, subject: 'ownerId' }` (запись `archived, any: true` убрана, Т-3).
- `catches`: `[TASK_TOO_MANY_OPEN]` без шага `caught` — исход `refused` с `caught: true`, свой текст рисует представление.
- Примеры: `empty` (`page: 0`, задач нет), `full` (две задачи, одна выбрана, `hasMore: true`).

**`taskCard` — «Задача»** (было `ui-fixture.ts:140-172`):
- `params`: `{ taskId: F.uuid }`; `reads`: `[ListTasksUcDef]`; `data`: `TaskRow`; без состояния.
- Действия: `back` → `TaskListScreenDef.at({ page: 0 })`; `complete` (`completeTask`, `command` → `{ taskId }`, `available` — `status === 'open'`: **действие, недоступное по данным**; `done` → свой адрес); `assign` (`assignTask`, вход `{ assigneeId: F.uuid('исполнителя') }` — текстовый вход в диалоге; `command` → `{ taskId, assigneeId }`; `done` → свой адрес).
- `refresh`: `{ event: completed, params: { taskId: 'taskId' }, subject: 'ownerId' }`.
- Примеры: `open`, `done`.

**`assignedTasks` — «Назначенные мне»** (новый):
- `params` — пустой объект; `reads`: `[ListAssignedTasksUcDef]`; `data`: `{ tasks: TaskRow[] }`; без состояния.
- Действия: `close` → выход `closed`.
- `refresh`: `{ event: assigned, subject: 'assigneeId' }`, `{ event: unassigned, subject: 'assigneeId' }`.
- Выход `closed`. Пример `two`.
- Переходов на карточку нет: карточка читает `listTasks` владельца, исполнитель её не загрузит (расхождение 4 ниже).

#### Сторис

| Сторис | `callers` | `goal` | `start` | Экраны | Исходы ← выходы |
|---|---|---|---|---|---|
| `planTasks` «Планирование задач» | `user` | чтобы не забыть дела | `taskList` | `taskList` | `created` ← `taskList.created`; `closed` ← `taskList.closed` |
| `finishTasks` «Выполнение задач» | `user` | чтобы закрыть сделанное | `taskList` | `taskList`, `taskCard` | `created`, `closed` — те же выходы |
| `followAssigned` «Поручения» | `user` | чтобы видеть, что поручили мне | `assignedTasks` | `assignedTasks` | `done` ← `assignedTasks.closed` |

#### Уведомления

| Уведомление | Событие | Получатели | `reads` | `data` | `links` | Пример |
|---|---|---|---|---|---|---|
| `taskAssigned` «Вам назначена задача» | `todo.task.assigned` | `{ from: 'payload', fields: ['assigneeId'] }` | `listAssignedTasks` | `{ title }` | `assignedTasks` | `sample` |
| `taskCompleted` «Поручение выполнено» | `todo.task.completed` (в payload нет исполнителя) | `{ from: 'query', uc: GetTaskAssigneeUcDef, input: { taskId: 'taskId' }, fields: ['assigneeId'] }` | `listAssignedTasks` | `{ title }` | `assignedTasks` | `sample` |

Код уведомлений: `load` ищет задачу `payload.taskId` в `listAssignedTasks` получателя — название видно (расхождение 7 Ф4 закрыто); не нашлась — `TASK_NOT_FOUND` (запись `refused`, доставки нет), а не запасное «Задача» (`ui-notification-code.ts:31`). `links` → `AssignedTasksScreenDef.at({})`.

#### Приложение UI `exampleDialog` (`example/dialog/example-dialog.app.ts`)

`set: ExampleUiSetDef`, `channel: 'dmg-ui-dialog'` (константа канала, Т-11), сторис — все три, уведомления — оба, входы: `start` → `taskList.at({ page: 0 })`, `assigned` → `assignedTasks.at({})`.

#### Покрытие ФР-11

| Пункт ФР-11 | Где покрыт | Тест |
|---|---|---|
| состояние и локальное действие | `taskList.state.selected`, `toggle` | `screen-logic.test.ts` (перенос), сквозной шаг 6 |
| команда с подтверждением | `taskList.completeSelected` → `completeTasks`, `confirm` | `screen-instance.test.ts`, сквозной шаг 7 |
| действие с текстовым входом | `taskList.create` (`title`, основное), `taskCard.assign` (`assigneeId`) | `input-draft.test.ts`, сквозной шаги 2, 8 |
| поле с вариантами из данных экрана | `taskList.open`, `toggle` — `taskId` из `data.tasks` | `screen-logic.test.ts`, сквозной шаги 6, 8 |
| действие, недоступное по данным | `taskCard.complete` (`done`), `next`/`prev`, `completeSelected` (пустой выбор) | `screen-instance.test.ts`, сквозной шаг 10 |
| список по страницам (страница — параметр адреса) | `taskList.params.page`, `next`/`prev` | `address-codec.test.ts`, сквозной шаги 4–5 |
| перечитывание по событию | `taskList` (`created`, `completed` по субъекту), `taskCard` (по параметру и субъекту), `assignedTasks` (по исполнителю) | `ui-session.test.ts`, сквозной шаг 9 |
| уведомление | `taskAssigned` (`payload`), `taskCompleted` (`query`) | `ui-notifier.test.ts`, сквозной шаги 8, 10 |
| выходы и исходы | `taskList.created/closed`, `assignedTasks.closed` → исходы трёх сторис | граф примера (UI-04), сквозной шаг 2 |
| экран в двух сторис | `taskList` в `planTasks` и `finishTasks` | граф примера (`includes`) |
| сверх перечня | перехват кода (`TOO_MANY_OPEN`), основное действие (`create`), два входа, `from: 'query'` в живом приложении | граф (UI-15, UI-16, UI-07, UI-18), сквозной |

Граф примера без нарушений: UI-11 — все шесть UC с `visible` вызваны экранами (`createTask`, `completeTask`, `listTasks`, `assignTask`, `completeTasks`, `listAssignedTasks`); UI-12 — `getTaskAssignee` только на ребре `recipients`, не `reads` (решение С-6 Ф4); UI-07 — семена: входы `start`, `assigned` и `links` уведомлений; UI-06 — рёбра `presents` ставит `DialogGraphProvider`.

### 3. Фикстура против примера (TST-08) — Т-1

- **Пример заменяет фикстуру.** `ui-fixture.ts`, `ui-fixture-code.ts`, `ui-notification-code.ts` удаляются; тесты ядра импортируют пример (`testing/example/index.ts`). Одно описание вместо двух (f2 стр. 17): иначе релиз `dmg-core` 0.6.1 ломает «чистую фикстуру» (`src/graph/ui-rules.test.ts:18-28`) — два новых UC с `visible` без экрана (UI-11), и фикстуру пришлось бы доращивать до того же примера.
- **Что переезжает:** манифесты и код (с правками раздела 2), константы `TASK_A`, `TASK_B`, `OWNER`, `LIST_ID`/`CARD_ID` → `example/todo/example-tasks.ts`; сцена `UiScene.fixture()` (`ui-arch.ts:232-237`) → `ExampleDialogArch` с настоящим `DialogGraphProvider`.
- **Что остаётся:**
  - `ui-arch.ts` (`UiScene`, `ArchReport`) — минимальные сцены правил: каждая проверяет одно правило на своём наборе, пример им не заменить;
  - `ui-graph-fixture.ts`: `StubViewProvider` — для сцен UI-06 (варианты «узел под приложением», «набор целиком», которых канал не даёт); `StubSignalProvider` — UI-10 (узла канала с событием в Ф5 нет);
  - `ui-runtime-fixture.ts` (`StubUcPort`, `StubRefreshPort`, `RuntimeKit`, `jsonPorts`) — заглушки портов для тестов `runtime/`; `fixtureCodes` → `exampleCodes` с подменой; `MemoryUiObserver` → `testing/memory-ui-observer.ts` (экспорт, С-4);
  - `ui-server-fixture.ts` — заглушки сервера для `server/`.
- **Тесты с экзотикой фикстуры** (`any: true`, `marked`, `index + PAGE`, `completeSelected` первой задачей): ожидания правятся на пример; сценарий признака без аналога в примере (`any`, начальное состояние из данных) — на локальном Def в самом тесте (`UiScene.screen`/`new ScreenDef`), без потери сценария.
- **`ui-two-users.test.ts`** удаляется: его сценарий (крит. 5, 6) переходит в сквозной тест диалогового канала (Т-7, TST-08: логика переехала на уровень выше; TST-09: сквозной тест один). `json-boundary.test.ts` остаётся — это уровень порта, а не сторис.

### 4. Ядро: правки этой фазы (дыры контракта — С-2)

| Правка (`packages/core/src/`) | Суть |
|---|---|
| `runtime/outcome.types.ts`, `runtime/screen-instance.ts` | `ViewChange = { readonly cause: 'refreshed' \| 'acted' \| 'local'; readonly revision: number }`; `onChange(listener: (change: ViewChange) => void)` (`screen-instance.ts:247-252`); `notify` получает причину: `act`/`stayed` — `acted` (`:136-139`), `local` — `local` (`:188`), перечитывание — `refreshed` (`:206-208`). Слушатель без параметра совместим. |
| `runtime/outcome.types.ts` | `ScreenViewOf<D extends AnyScreenDef> = Omit<InstanceView, 'data' \| 'state'> & { readonly data?: DataOf<D>; readonly state?: StateOf<D> }` — только тип; приведение делает канал один раз в реестре (Т-12). |
| `runtime/screen-preview.ts` (+ `.types.ts`) | `ScreenPreview` (С-3): вид экрана и данные уведомления по именованному примеру без портов. |
| `runtime/screen-unit.ts`, `runtime/screen-instance.ts` | сборка `InstanceView` выносится в один внутренний класс (`InstanceViews`): им пользуются экземпляр и `ScreenPreview`; `ScreenUnit` получает метод кадра из примера (`params` и `data` по схемам, `state` — `restoreState`). |
| `index.ts` | значения: `+ScreenPreview`; типы: `+ViewChange`, `+ScreenViewOf`, `+ScreenPreviewSpec`, `+NotificationPreview`. |

Чего ядро в Ф5 **не** меняет (обход в канале, обоснование — С-2): `reload` отказавшего экземпляра, `open` по `AddressJson`, `on` на уровне `UiServer`, подписи в `ActionView`.

`ScreenPreview`:
```ts
type ScreenPreviewSpec = { readonly set: AnyUiSetDef; readonly codes: CodeLoaders };
class ScreenPreview {
  constructor(spec: ScreenPreviewSpec);                       // codes.set !== set — бросок, как у ScreenRuntime (screen-runtime.ts:23-27)
  screen(def: AnyScreenDef, example: string, context: RenderContext): Promise<InstanceView>;
  notification(def: AnyNotificationDef, example: string): NotificationPreview;
}
type NotificationPreview = { readonly notification: string; readonly data: unknown }; // id узла и данные примера
```
- `screen`: пример по имени из `def.examples` (`manifest/screen-def.ts:67`); `params`, `data` — по схемам; `state` — пример или `initialState(data)`; вид — `status: 'ready'`, `revision: 0`, `address` — `AddressCodec.encode`, действия — `present(frame, context.readOnly)` (`screen-unit.ts:142-166`). Нет примера, данные или состояние не по схеме — бросок `CodeDefect` с путями полей, без значений (ошибка программиста; в графе то же ловит UI-20). Порты, наблюдатель и `load` не зовутся.
- `notification`: пример из `def.examples` (`manifest/notification-def.ts:32`), `data` по схеме; `links` нет — у примера нет payload (С-3 б).

### 5. Диалоговый канал (`packages/core/testing/dialog/`)

Канал сервера одного процесса: один живой экран на личность, вход действия по шагам (ФР-12). Знает только публичные входы `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-core`, `dmg-core/graph`, `valibot` — не пример и не `src/` по относительному пути (зона сканера, раздел 7). Так он доказывает, что каналу хватает публичного контракта.

| Класс (файл) | Зона ответственности |
|---|---|
| `DialogChannel` (`dialog-channel.ts`) | корень канала одного приложения UI: `new DialogChannel({ app, codes, server, views, observer, identities, requestIds? })`; `person(uuid): Dialog` (один на личность), `resume(uuid, json)`, `delivery: DialogDelivery`, `renderer(): DialogRenderer`. Сборка — один проход, без `init`. |
| `Dialog` (`dialog.ts`) | диалог одной личности: `ScreenRuntime` на портах `UiSession`, один живой `ScreenInstance`, `RefTable`, текущий `InputDraft`; входящие сигналы `start(entry)`, `say(text)`, `press(ref)`; выход — `replies` (реплики диалога) и `inbox` (уведомления); `suspend(): InstanceJson`; политики исходов (таблица ниже). |
| `RefTable` (`ref-table.ts`) | короткие ссылки вариантов (`r1`, `r2`, …) → цель: действие (имя, ревизия, экземпляр), локальное действие, вариант поля, «да/нет» подтверждения, ссылка уведомления. Старые ссылки живут (как прошлые кнопки мессенджера): нажатие даёт `stale`/`closed` от ядра. |
| `InputDraft` (`input-draft.ts`) | вход по шагам: поля из `ActionView.fields` по порядку; вариант — значение `Choice.value`; текст — строка; необязательное поле — вариант «Пропустить»; конец — один `act`; `rejected` — повтор поля `issues[0].field` с текстом замечания. Типы, кроме строки и варианта, не поддерживает (Т-4). |
| `DialogViews` (`dialog-views.ts`) | реестр представлений: `DialogViews.of(set, [ScreenPresenter.for(Def, render), NotificationPresenter.for(Def, render)])`; ключ — идентичность Def через `UiIds`; приведение `InstanceView` → `ScreenViewOf<D>` — одно, с обоснованием (данные проверены схемой в исполнителе). Нет представления — бросок `Error` с `id` (правило графа UI-06 ловит это раньше). |
| `DialogReplies` (`dialog-replies.ts`) | сборка нейтральной реплики `DialogReply = { text: string; options: readonly DialogOption[] }`, `DialogOption = { ref: string; label: string }`: тело — представление, варианты — доступные действия и локальные действия с подписями из Def (`UiIds.findScreen(view.screen)`, `address/ui-ids.ts:144`), шапка — заместитель и «только чтение» из `RenderContext` (ФР-7). |
| `DialogDelivery` (`dialog-delivery.ts`) | `NotificationDelivery` (`server/server.types.ts:48-50`): реплика в `inbox` получателя, варианты — `links` (открыть как живой экран); отсев повтора по `cause.eventId` (политика канала, design §5). Живой экран не трогает. |
| `DialogIdentity` (`dialog-identity.ts`) | личность → `CallerSource` (`server.types.ts:25-29`): `subjectId` = uuid, `channel: { name: 'dmg-ui-dialog' }`, `resolve` — порт сборки `identities(uuid)`; контекст рендера — `locale`, `timeZone` личности + `RenderFlags.of(caller)` (`server/render-flags.ts:14`). |
| `DialogTraces` (`dialog-traces.ts`) | след на каждый входящий сигнал: `Trace.fromRequest({ requestId, channel })` (корень `dmg-core`, D-102); `requestIds` — порт (по умолчанию `crypto.randomUUID`, в тестах — счётчик). |
| `DialogRenderer` (`dialog-renderer.ts`) | рендер вида и уведомления в текст без живого диалога: тот же `DialogReplies`; реализует порт помощника `ExampleRenderer` (раздел 6). |
| `DialogGraphProvider` (`dialog-graph-provider.ts`) | второй поставщик графа: имя `dmg-ui-dialog`, версия — константа; `kinds()` пуст; `contribute()` — ребро `presents` (`UI_EDGE_KINDS.presents`, вход `dmg-ui/graph`) от `UiIds.app(app)` к каждому экрану и уведомлению с представлением в `DialogViews`. Своих правил нет — префикс не нужен (ARC-13). |

Политики `Dialog` по исходам ядра (`runtime/outcome.types.ts:130-149`):

| Исход | Реплика | Дальше |
|---|---|---|
| `moved` | вид нового экрана | `AddressCodec.decode(address)` (корень) → `open` → прежний `close()`; отказ декодирования — как невосстановленный адрес |
| `stayed` | вид экрана заново | ссылки нового вида |
| `exited` | подпись и описание выхода из Def (представление вправе дать своё) | вход `start` приложения |
| `confirm` | `label`, `description`; варианты «Да» / «Нет» | «Да» — тот же `act` с `confirmed: true` |
| `rejected` | текст замечания | повтор поля `issues[0].field` |
| `refused` | `refusal.text`; при `caught` — текст представления по коду | вид не меняется; если вид в отказе — вариант «Повторить» (= `open` того же адреса, С-2 п. 1) |
| `stale` | «Экран обновился» + вид заново | новые ссылки |
| `unavailable` | `closed` — «Экран уже закрыт»; `disabled`/`readOnly` — «Действие сейчас недоступно»; `unknown` — дефект канала | вид не меняется |

Перечитывание: `onChange` с `cause: 'refreshed'` — новая реплика с видом (проактивное обновление живого экрана); `acted`/`local` — реплику даёт сам обработчик сигнала, `onChange` не дублирует.

Свободный текст без ожидаемого поля — основному действию (`view.primary`): текст заполняет первое поле входа, остальные — по шагам. Нет основного — «Выберите вариант».

#### Контракт канала (ФР-8) — как его выполняет диалоговый канал

Таблица ФР-8 из f4 (стр. 423–436), столбец «как в диалоге»:

| Обязанность канала | Опора ядра | Диалоговый канал | Правка ядра |
|---|---|---|---|
| представления экранов, выходов, уведомлений | `InstanceView`, `ActionOutcome`, `DeliveredNotification`; `presents` | `DialogViews` + `DialogReplies`; выход — тексты Def | `ScreenViewOf<D>` (тип) |
| сбор входа | `view.actions[].fields`, `primary` | `InputDraft`, свободный текст — основному | нет |
| показ перехода, подтверждения, отвергнутого входа | `moved`/`stayed`/`exited`, `confirm`, `rejected.issues` | таблица политик | нет (`moved` — декодирование каналом) |
| хранение экземпляров и состояния | `ScreenInstance`, `snapshot()`/`restore()` | один живой экземпляр; `suspend()`/`resume()` | нет |
| личность → `Caller` | `CallerSource` | `DialogIdentity` | нет |
| след на входящий сигнал | `trace` в `open`/`act` | `DialogTraces` на `start`/`say`/`press` | нет |
| устаревшее действие, невосстановленный адрес | `stale`, `AddressRejection` | «Экран обновился»; отказ `resume`/ссылки — вход `start` | нет |
| доставка уведомлений, отсев повторов | `NotificationDelivery`, `cause.eventId` | `DialogDelivery` в `inbox`, отсев по `eventId` | нет |
| свои узлы и правила, сигналы канала | второй поставщик, `UiServer.nodes`, `UcPort` | `DialogGraphProvider` (только `presents`); сигналов нет | нет; вид узла и правило — Ф6 (Т-9) |
| вход приложения UI | `UiAppDef.entries` | `start(entry)` по имени входа | нет |
| проактивное обновление живого экрана | `onChange` | реплика на `refreshed` | `ViewChange` (С-2 п. 3) |

### 6. Помощник рендера примеров (ФР-13)

`packages/core/testing/preview/example-preview.ts`, от канала не зависит:
```ts
type ExampleRenderer = {
  screen(view: InstanceView): string;
  notification(notification: NotificationPreview): string;
};
class ExamplePreview {
  constructor(spec: { set: AnyUiSetDef; codes: CodeLoaders; renderer: ExampleRenderer; context?: RenderContext });
  screen(def: AnyScreenDef, example: string): Promise<string>;   // ScreenPreview.screen → renderer.screen
  notification(def: AnyNotificationDef, example: string): string;
}
```
- Представление канала помощник получает портом `ExampleRenderer`: диалоговый канал отдаёт `channel.renderer()` (`DialogRenderer`), страничный (Ф6) — свой; `context` по умолчанию — `ru-RU`, `Asia/Oral`, без заместителя.
- Снимок — `toMatchSnapshot()` в тесте (`__snapshots__/` в репо, Т-13); сам помощник `bun:test` не импортирует.
- Без примера с данным именем, с данными не по схеме — бросок (как `ScreenPreview`).

### 7. Зоны импортов (`checks/core-import-scanner.ts:19-66`)

Зона «код экрана» (`testing/*-code.ts`, `:54-63`) заменяется тремя:

| Зона | Файлы | Разрешено | Запрещено |
|---|---|---|---|
| учебный пример (критерий 2) | `packages/core/testing/example/**`, кроме `example/dialog/` и `*.test.ts` | `valibot`, `dmg-core`, `dmg-ui`, `dmg-core/testing/example`; относительные — внутри `example/` | `dmg-core/app`, `/graph`, `/arch`, `dmg-core/testing`, `dmg-ui/*` (кроме корня), `node:`, `bun:`, относительные в `packages/core/src` и `testing/dialog` |
| привязка примера к каналу | `packages/core/testing/example/dialog/**` | плюс `dmg-ui/graph`, `dmg-core/graph`, `dmg-core/arch`, `dmg-core/testing` (сборка `ExampleDialogArch`); относительные — `example/`, `testing/dialog/` | `node:`, `bun:`, относительные в `packages/core/src` |
| учебный канал | `packages/core/testing/dialog/**` | `valibot`, `dmg-core`, `dmg-core/graph`, `dmg-ui`, `dmg-ui/server`, `dmg-ui/graph` | относительные в `packages/core/src` и `testing/example`; `node:`, `bun:` |

`preview/` — зона учебного канала без `dmg-ui/server` (помощник от сервера не зависит).

### 8. Вход `dmg-ui/testing` (С-4)

`packages/core/testing/index.ts`:
- **пример:** Def набора, модуля, экранов, сторис, уведомлений; `exampleCodes`; `ExampleDialogAppDef`, `exampleDialogViews`, `ExampleDialogArch`;
- **диалоговый канал:** `DialogChannel`, `DialogViews`, `ScreenPresenter`, `NotificationPresenter`, `DialogGraphProvider`, `DialogRenderer`; типы `Dialog`, `DialogReply`, `DialogOption`, `DialogChannelSpec`;
- **помощник:** `ExamplePreview`, тип `ExampleRenderer`;
- **наблюдатель:** `MemoryUiObserver`.

Не экспортируются: `StubUcPort`, `StubRefreshPort`, `RuntimeKit`, `jsonPorts`, `UiScene`, `ArchReport`, `StubViewProvider`, `StubSignalProvider`, заглушки сервера — внутренние помощники тестов ядра.

## Шаги

Модель фазы — Opus (план). Порядок коммитов — раздел «Коммиты»; `check` зелёный после каждого.

1. **`dmg-test-designer`** — red-тесты:
   - (а) в `dmg-core` — срез 1 (раздел ниже); прогон: новые падают, остальное зелёное;
   - (б) в `dmg-ui` — срезы 2–4; тесты на пример и канал падают на отсутствующих модулях; перевод старых тестов на пример — не его работа (это рефакторинг автора Б).
2. **Автор А** (`general-purpose`, Opus) — релиз `dmg-core` 0.6.1 (срез 1): код, документы, версия, тег локально. Оркестратор задаёт Нурболату push (`herald ask` без таймаута).
3. **Автор Б** (`general-purpose`, Opus) — ядро (срез 2), затем пример вместо фикстуры (срез 3). Срез 2 может идти параллельно с автором А: от новых UC не зависит.
4. **Автор В** (`general-purpose`, Opus) — диалоговый канал, привязка примера, помощник, вход `dmg-ui/testing` (срез 4). Идёт после Б.
5. **Ревью** (`dmg-reviewer`, Opus): `CODE-01…04`, `TST-*`, `typescript.md`, ARC-13, нейтральность (канал — только публичные входы; в `src` нет слов канала); по `dmg-core` — DOM-05, DOM-06, DOM-15, API-01, API-03, API-05, MAN-01, MAN-02, MAN-11, ERR-02.
6. Гейт — `bun run check` `dmg-ui` и `bun run check && bun run e2e` `dmg-core`, запускает оркестратор.

Задачи плана → шаги:

| Задача плана | Шаг |
|---|---|
| Релиз `dmg-core` | 1а, А |
| Red-тесты | 1б |
| Учебный пример | Б (срез 3) |
| Диалоговый канал | В |
| Помощник рендера | Б (`ScreenPreview`), В (`ExamplePreview`, снимки) |

### Коммиты

| # | Репо | Что | Тесты в коммите |
|---|---|---|---|
| K1 | `dmg-core` | `feat(example)`: три UC, DCS, правило Policy, метод репозитория, тесты состава | срез 1 |
| K2 | `dmg-core` | `docs`: D-103, `verified:` четырёх документов | — |
| K3 | `dmg-core` | `chore(release)`: `0.6.1`; тег `v0.6.1` локально; push — после подтверждения | — |
| K4 | `dmg-ui` | `feat(runtime)`: `ViewChange`, `ScreenViewOf`, `ScreenPreview` на нынешней фикстуре | срез 2 |
| K5 | `dmg-ui` | `feat(testing)`: `dmg-core` 0.6.1 (`file:../dmg-core` до push, Т-10), пример вместо фикстуры, перевод тестов ядра, зоны «учебный пример» и «привязка», граф примера (на время — со `StubViewProvider` «набор целиком») | срез 3 |
| K6 | `dmg-ui` | `feat(testing)`: диалоговый канал, представления примера, `DialogGraphProvider` (граф примера — на нём), сквозной тест, удаление `ui-two-users.test.ts`, помощник и снимки, вход `dmg-ui/testing`, зона «учебный канал» | срез 4 |
| K7 | `dmg-ui` | `chore(deps)`: `dmg-core` по тегу `#v0.6.1` (после push) | — |

Red-тесты своего коммита не имеют: входят в коммиты авторов; тесты следующего среза на время коммита оркестратор выносит из дерева (как в Ф2–Ф4). K4 до K5 опирается на фикстуру: тесты `ScreenPreview` берут её экран `taskList` (пример `full`), в K5 они переводятся вместе с остальными.

## Срез 1. `dmg-core` 0.6.1 — red-тесты и автор А

Тесты — рядом с кодом, по образцу учебного модуля (`docs/guides/use-case.md:128`, TST-04, TST-09).

| Файл (`src/testing/example/`) | Сценарии |
|---|---|
| `app/todo/task/uc/complete-tasks.uc.test.ts` | все задачи выполнены, по событию `completed` на каждую; одна выполнена → `TASK_ALREADY_DONE`, ничего не записано; одна чужая → `ACCESS_DENIED`; нет задачи → `TASK_NOT_FOUND`; админ — чужие можно; повтор id — одна задача |
| `app/todo/task/uc/list-assigned-tasks.uc.test.ts` | назначенные вызывающему (не свои) без архивных; чужие назначения не видны |
| `app/todo/task/uc/get-task-assignee.uc.test.ts` | `SystemCaller` получает `assigneeId`; задача без исполнителя → `{}`; нет задачи → `TASK_NOT_FOUND`; человек → `UNAUTHORIZED` (`callers`) |
| `todo/task-completion.dcs.test.ts` | все открытые → все выполнены; выполненная в наборе → отказ первой ошибкой |
| `todo/task/task.policy.test.ts` (+) | `canManageAll`: владелец всех — да; одна чужая — нет; админ — да |
| `app/todo/infra/task.json-repo.test.ts` (+) | `findActiveByAssignee`: назначенные, без архивных; фейк — тот же контракт |

Тесты, закрепляющие состав учебного модуля (правятся осознанно, grep `assignTask|AssignTaskUcDef` по `*.test.ts`):
- `todo/todo.module.test.ts:12-18` — `useCases` (+3); `:64` — `toHaveLength(19)` → 22;
- `src/graph/domain/app-graph.test.ts:54-63` — точный список UC с `visible` (+`completeTasks`, `listAssignedTasks`), имя теста «у четырёх» → «у шести»;
- `example-entry.test.ts:10-23` — `arrayContaining`: не падает, добавить три новых Def;
- `src/graph/domain/domain-provider.edges.test.ts:27-43`, `:120-132` — `arrayContaining`: не падают.

Плюс: `bun run docs:impact` по путям среза дал `docs/concepts/domain.md`, `docs/concepts/reading-a-module.md`, `docs/concepts/rule-placement.md`, `docs/reference/testing.md` — сверить и обновить `verified:` (без этого `docs:covers` в `check` красный, прецедент `a644ac6`); `e2e` — ArchChecker на `ExampleArch` (`scripts/consumer-e2e.sh`) без нарушений.

Критерии среза: `bun run check && bun run e2e` `dmg-core` зелёные; D-103 записан; `version` = `0.6.1`; тег локально.

## Срез 2. Ядро (автор Б, K4)

| Файл (`packages/core/src/`) | Тест |
|---|---|
| `runtime/outcome.types.ts`, `runtime/screen-instance.ts` — `ViewChange` | `screen-refresh.test.ts`: перечитывание → `cause: 'refreshed'` и ревизия; `screen-instance.test.ts`: `stayed` → `acted`, `local` → `local` |
| `runtime/screen-preview.ts`, `.types.ts`; внутренний `InstanceViews` | новый `runtime/screen-preview.test.ts`: пример `full` → вид `ready`, данные, состояние, доступность и варианты из кода; пример без `state` → `initialState`; `readOnly` гасит действия с `uc`; нет примера → бросок с именем; данные не по схеме → бросок с путём поля, без значения; порты не зовутся; уведомление → `id` и данные; `codes.set !== set` → бросок |
| `index.ts` | `checks/package-manifest.test.ts:31-…` — точный список корня `+ScreenPreview` |

Критерии среза: тесты зелёные на фикстуре; `runtime/` не импортирует `dmg-core/app`, `/graph`; `ScreenInstance.view()` и `ScreenPreview` собирают вид одним классом.

## Срез 3. Пример вместо фикстуры (автор Б, K5)

- Пример по разделу 2; `exampleCodes()` с подменой кода (`{ list?, card?, assigned?, assignedNote?, completedNote? }`) — замена `fixtureCodes` (`ui-runtime-fixture.ts:166-187`).
- Перевод 25 тестов ядра и `ui-arch.ts`, `ui-runtime-fixture.ts` на пример (раздел 3); экзотика фикстуры — на локальных Def.
- Тесты, правка которых ожидается (закрепляют состав):
  - `src/graph/ui-graph-provider.test.ts:269` (22 ребра `dmg-ui`), `:427` (7 действий), списки видов и `id` с `exampleConsole` (10 вхождений) — пересчёт на пример;
  - `src/graph/ui-rules.test.ts:18-28` → граф примера (`ExampleDialogArch`, на время K5 — со `StubViewProvider` «набор целиком»);
  - `src/graph/rules/visible-without-screen.rule.test.ts:11-21` — точный список UI-11 сцены (+`completeTasks`, `listAssignedTasks`), `:24-37` — «без нарушения» с вызовом двух новых UC;
  - `src/address/ui-ids.test.ts`, `src/manifest/*.test.ts` — имена и состав модуля `todo` (`+assignedTasks`, `+followAssigned`, `+taskCompleted`);
  - `src/screen/screen-logic.test.ts`, `src/runtime/*.test.ts` — `page` вместо `index`, `completeSelected` → `completeTasks` с `taskIds`;
  - `checks/core-import-scanner.test.ts:178-…` (зона `*-code.ts`) → зоны «учебный пример» и «привязка»; `:271-273` реальное дерево — ноль.
- Новые: `testing/example/example-graph.test.ts` — граф примера: `reportArchCheck` код 0, строки «нарушений нет» (критерий фазы); `ui-graph-provider.test.ts` — ребро `recipients` → `example/todo/getTaskAssignee` у `taskCompleted` на графе примера.
- `testing/dmg-core-example.test.ts:82-93` — цикл по четырём UC не падает; добавить два новых (опора на 0.6.1).

Критерии среза: `bun run check` зелёный; `ui-fixture*.ts` нет; число сценариев не меньше базового (перенос, не удаление: тесты экзотики — на локальных Def); граф примера без нарушений.

## Срез 4. Диалоговый канал и помощник (red — 1б, автор В, K6)

| Файл (`packages/core/testing/`) | Сценарии |
|---|---|
| `dialog/input-draft.test.ts` | поля по порядку, один `act` в конце; вариант — значение `Choice.value`; необязательное — «Пропустить»; `rejected` → повтор поля из `issues[0].field` |
| `dialog/ref-table.test.ts` | ссылка → цель с ревизией и экземпляром; неизвестная ссылка → нет цели |
| `dialog/dialog.test.ts` (на `RuntimeKit` с заглушками портов) | `moved` → новый живой экран, прежний закрыт, старая ссылка → «Экран уже закрыт»; `confirm` → «Да» вызывает UC, «Нет» — нет; старая ссылка после перечитывания → `stale` → «Экран обновился»; `refused` при загрузке → «Повторить» открывает заново; свободный текст → основное действие; `exited` → реплика выхода и вход `start`; `onChange(refreshed)` → проактивная реплика, `acted` — без дубля |
| `dialog/dialog-resume.test.ts` | `suspend` → `resume` — тот же адрес и выбор; мусор → вход `start` |
| `dialog/dialog-delivery.test.ts` | реплика в `inbox`, живой экран не тронут; повтор `eventId` — без второй реплики; ссылка уведомления → живой экран |
| `dialog/dialog-graph-provider.test.ts` | `presents` от `exampleDialog` к каждому экрану и уведомлению с представлением; без представления → UI-06 в отчёте `arch:check` |
| `example/example-graph.test.ts` (правка K5) | граф примера с `DialogGraphProvider` — нарушений нет |
| `preview/example-preview.test.ts` | снимки: `taskList` `empty` и `full`, `taskCard` `done` (действие недоступно), `assignedTasks` `two`, уведомления `taskAssigned` и `taskCompleted` `sample` — через `DialogRenderer`; заместитель с `readOnly` — шапка и без действий с `uc` (ФР-7) |
| `testing/dialog-story.test.ts` | **сквозной** (один, TST-09) — ниже |
| `checks/core-import-scanner.test.ts` (+) | зона «учебный канал»: относительный импорт в `src/` и в `example/` — нарушение; `dmg-ui/server` разрешён; `preview/` без `dmg-ui/server` |
| `checks/package-manifest.test.ts` (+) | состав `dmg-ui/testing` (`arrayContaining` раздела 8); заглушек портов во входе нет |

**Сквозной сценарий сторис на диалоговом канале** (`testing/dialog-story.test.ts`; мир — `ExampleApp` с пользователями A и B во временном каталоге, `AwaitingBus`, `ApiAppDispatch`, `UiServer`, `UiNotifier` с `channel.delivery`, `DialogChannel` с `identities = (uuid) => example.callers`, счётчик `requestIds`):
1. B: `start('assigned')` — живой экран «Назначенные мне», пусто.
2. A: `start('start')` — «Мои задачи», пусто; `say('Хлеб')` → основное `create` → выход `created`: реплика «Задача создана», снова вход `start`.
3. A: `say('Молоко')`, `say('Сыр')` — три задачи, на странице две, вариант «Дальше».
4. A: «Дальше» → `taskList` `page: 1` («Сыр»); старая ссылка «Дальше» → «Экран уже закрыт».
5. A: «Назад» → `page: 0`.
6. A: «Отметить задачу» → вариант «Хлеб»; ещё раз → «Молоко» (локальное, выбор в реплике).
7. A: «Выполнить выбранные» → подтверждение → «Да» → `completeTasks` → `stayed`, обе `done`, «Выполнить выбранные» недоступно.
8. A: «Открыть задачу» → «Сыр» → карточка; «Назначить» → поле «исполнитель» → `say(B)` → `stayed`.
9. B: живой экран «Назначенные мне» перечитан (проактивная реплика с «Сыр»); в `inbox` B — «Вам назначена задача: Сыр» с вариантом «Назначенные мне»; у A экран не перечитан событием B.
10. A: «Выполнить» на карточке → `done`, «Выполнить» недоступно по данным; в `inbox` B — «Поручение выполнено: Сыр» (получатель из `getTaskAssignee` под `SystemCaller`).

Проверки в конце (критерий 6, бывший `ui-two-users`):
- лог операций: `listAssignedTasks` B с причиной `event` и `correlationId` запроса назначения (`r-…` A); `getTaskAssignee` с вызывающим `system`; `listTasks` B нет;
- ревизии: экран A не менялся от событий B; экран B — ревизия 2;
- `inbox` A пуст; у B ровно две реплики (отсева повтора не потребовалось).

Критерии среза: все тесты зелёные; `ui-two-users.test.ts` удалён; канал не импортирует `src/` и `example/` по относительному пути (сканер); граф примера без нарушений на настоящих `presents`; снимки примеров в репо.

## Было → станет

| Было | Станет |
|---|---|
| `TodoModuleDef.useCases` — 5 UC (`todo/todo.module.ts:19-25`), `visible` у четырёх (D-101) | 8 UC, `visible` у шести; `TaskCompletionDcs`, `canManageAll`, `findActiveByAssignee` (D-103) |
| `dmg-core` `#v0.6.0`, peer `^0.6.0` (`package.json`) | `#v0.6.1`, peer `^0.6.1` |
| фикстура `testing/ui-fixture*.ts` (без экспорта, Т-18 Ф2) | учебный пример `testing/example/` во входе `dmg-ui/testing` |
| `completeSelected` — `completeTask` первой выбранной (`ui-fixture-code.ts:57-68`, Т-6 Ф4) | `completeTasks` с `taskIds: state.selected` |
| `taskAssigned` читает `listTasks`, название — запасное (`ui-notification-code.ts:23-31`) | читает `listAssignedTasks` получателя; плюс `taskCompleted` с `from: 'query'` |
| `index` (смещение) и `PAGE = 10` (`ui-fixture.ts:40-45`, `ui-fixture-code.ts:18`) | `page` и `PAGE = 2`, `prev` |
| `onChange(listener: () => void)` (`screen-instance.ts:247`) | `onChange(listener: (change: ViewChange) => void)` |
| `InstanceView.data`/`state` — `unknown` (`outcome.types.ts:175-176`) | плюс тип `ScreenViewOf<D>` |
| примеры только в Def и графе (имена, UI-20) | `ScreenPreview` (ядро) + `ExamplePreview` (`testing`) + снимки |
| `presents` — только `StubViewProvider` (`ui-graph-fixture.ts:210-251`) | `DialogGraphProvider`; заглушка — для сцен UI-06 |
| сквозной `ui-two-users.test.ts` на исполнителях | сквозной `dialog-story.test.ts` на диалоговом канале |
| зона сканера «код экрана» `testing/*-code.ts` (`core-import-scanner.ts:54-63`) | зоны «учебный пример», «привязка», «учебный канал» |
| вход `dmg-ui/testing` пуст (`testing/index.ts:1-2`) | пример, диалоговый канал, помощник, `MemoryUiObserver` |

## Сохраняемое поведение

- Контракты Ф2–Ф4 не меняются: `ScreenDef`, `Address`, `AddressCodec`, `ScreenLogic`, `Transition`, порты `UcPort`/`RefreshPort`, `ActionOutcome`, `InstanceView`, серверная часть, правила UI-01…UI-23. `onChange` расширяется совместимо (слушатель без параметра работает).
- Порядок `act` (f4, решение 8), очередь, ревизия, подписка до загрузки, объединение сигналов, тексты дефектов без значений — без изменений.
- Тесты, закрепляющие состав (правятся осознанно, по одному месту):
  - `dmg-core`: `todo/todo.module.test.ts:12-18`, `:64`; `src/graph/domain/app-graph.test.ts:54-63`;
  - `dmg-ui`: `checks/package-manifest.test.ts:31-…` (точный список корня), `:12-19` (ключи `exports` — не меняются); `src/graph/ui-rules.test.ts:7-16` (23 правила — не меняется), `:18-28` (чистая фикстура → граф примера); `src/graph/ui-graph-provider.test.ts:269`, `:427`; `src/graph/rules/visible-without-screen.rule.test.ts:17-21`; `checks/core-import-scanner.test.ts:178-…`, `:271`.
- Остаются зелёными без правки: `checks/channel-word-scanner.test.ts:128` (только `src`), `checks/package-directions.test.ts:118` (всё в `packages/core`), `src/runtime/json-boundary.test.ts` (порты), тесты `server/` на заглушках.
- Вне границ, падающих тестов нет: u7-school `dmg-core` 0.6.1 не ставит.

## Внешние зависимости

- **Корень `dmg-core`:** `Trace` (D-102), `Result`/`ok`/`err`, `ErrorText`, `AnyUseCaseDef`, `AnyEventDef`, `F`.
- **`dmg-core/graph`** (канал, привязка): `GraphProvider`, `GraphContribution`, `GraphKinds`.
- **`dmg-core/arch`, `dmg-core/testing`** (привязка, тесты): `ArchApp`, `reportArchCheck`, `ExampleArch`, `AwaitingBus`, `MemoryLogger`, `useTempDir`, `testUuid`.
- **`dmg-core/testing/example`** 0.6.1: `ExampleApp` (`callers.resolve`, `api`), `ExampleAppDef`, `CreateTaskUcDef`, `CompleteTaskUcDef`, `CompleteTasksUcDef`, `ListTasksUcDef`, `ListAssignedTasksUcDef`, `AssignTaskUcDef`, `GetTaskAssigneeUcDef`, `TaskEvents`, `TaskErrors`.
- **`dmg-ui/server`** (канал): `UiServer`, `UiSession` (тип), `UiNotifier`, `ApiAppDispatch`, `RenderFlags`, `CallerSource`, `NotificationDelivery`, `DeliveredNotification`.
- **`dmg-ui/graph`** (канал): `UI_EDGE_KINDS`.
- Новых npm-пакетов нет.

## Открытые вопросы

### Стратегические (решает Нурболат)

- **С-1. Состав и версия дополнения учебного приложения `dmg-core`.** Решение «дополнить» принято; вопрос — форма Def (API `dmg-core/testing/example`) и версия.
  - (а) три UC раздела 1 (`completeTasks` через DCS и `canManageAll`, `listAssignedTasks`, `getTaskAssignee` с `allowAll` и `callers: ['system']`), метод `findActiveByAssignee`, патч `0.6.1`, D-103;
  - (б) то же, минорная `0.7.0`: вход `testing/example` вырос;
  - (в) уже: без пакетного UC — `completeSelected` остаётся «первая выбранная» (противоречит design §2 п. 4).

  **Рекомендация:** (а) — прецедент D-101 (`0.5.1`). Переиграть после трека: имя или форма UC — следующий патч, тег неизменен; до вехи `school` потребителей кроме `dmg-ui` нет — дёшево. Push тега — с подтверждения, не по таймауту.

- **С-2. Дыры контракта канала из ревью Ф4 (f4 стр. 866).** Каждая — правка ядра или обход в канале:
  1. повтор загрузки отказавшего экземпляра (`screen-instance.ts:198-205`: `refresh` при снятой подписке ничего не делает) — **обход**: канал открывает тот же адрес заново («Повторить»); у web то же действие. Альтернатива — `ScreenInstance.reload(trace)` с переподпиской;
  2. `moved.address` — `AddressJson`, `open` ждёт `Address` (`outcome.types.ts:131`, `screen-runtime.ts:34`) — **обход**: `AddressCodec` уже в корне (`index.ts:4-8`), канал декодирует так же, как ссылку уведомления (внешние данные). Альтернатива — `ScreenRuntime.openJson(json): Promise<Result<ScreenInstance, AddressRejection>>`;
  3. `onChange` без причины — **правка ядра**: `ViewChange` (раздел 4), совместимо. Обход флагом «идёт своё действие» держится на порядке микрозадач очереди — хрупко; мессенджер без правки сообщений (WhatsApp) и web отличают проактивное обновление по причине;
  4. `view.data`/`state` — `unknown` — **тип ядра** `ScreenViewOf<D>` без рантайма, приведение — одно в реестре канала. Альтернатива — только в канале (повторится в Ф6);
  5. `on` узла канала только у сессии личности — **отложить** до трека `tg-bot` (сигнал «вступил в группу»): в Ф5 и Ф6 узлов-сигналов нет;
  6. подписи действий — **обход** через `UiIds.findScreen` (публичный); в гайд Ф7.

  **Рекомендация:** как указано (правки 3 и 4 — аддитивные; 1, 2, 6 — обход; 5 — отложить). Переиграть дёшево: всё аддитивно, контракт до `school` правится релизом с записью в решениях (spec, нефункциональные).

- **С-3. Помощник рендера: где строится вид примера.**
  - (а) класс ядра `ScreenPreview` в корне `dmg-ui` (раздел 4): вид собирается тем же классом, что у экземпляра; пригоден не только для тестов — превью для PO (design §7) и каталог экранов web;
  - (б) только в `dmg-ui/testing`: помощник берёт юнит из `codes.screen(def)` и сам собирает `InstanceView` — ~20 строк сборки вида повторяются.

  Подвопрос (б'): пример уведомления без payload, поэтому `links` в превью нет. Добавить `payload?` в `NotificationExampleSpec` (форма Def Ф2)? Рекомендация — нет: ссылки рисуются в живом сквозном тесте; поле аддитивно, вернуть с треком `tg-bot`, если снимку нужны варианты.

  **Рекомендация:** (а) и без `payload`. Переиграть дёшево: перенос класса между входами, потребителей до `school` нет.

- **С-4. Публичный состав входа `dmg-ui/testing`.** (а) пример, диалоговый канал, помощник, `MemoryUiObserver` (раздел 8), заглушки портов и сцены правил — внутри; (б) плюс заглушки портов (`StubUcPort`, `RuntimeKit`) для тестов исполнителя у пакетов каналов; (в) только пример, канал — не экспортировать до трека `tg-bot`.

  **Рекомендация:** (а): каналу-потребителю нужен образец канала и пример, а заглушки — деталь тестов ядра. Переиграть дёшево: экспорт добавляется или снимается одной правкой, тест состава — `arrayContaining`.

### Тактические (умолчание принимает оркестратор)

- **Т-1.** Пример заменяет фикстуру (раздел 3). Альтернатива — фикстура для тестов ядра плюс отдельный пример: два описания одного (f2 стр. 17), фикстура всё равно правится из-за UI-11 после 0.6.1.
- **Т-2.** Параметр `page` вместо `index`, `PAGE = 2`, действие `prev`. Альтернатива — оставить `index` (меньше правок тестов), но ФР-11 говорит «страница».
- **Т-3.** Из примера убраны `refresh any: true` (аудит Ф4 №6: сигнал всем — учебный пример не показывает его как норму) и `marked`/начальное состояние из данных (искусственно); их сценарии — на локальных Def в тестах.
- **Т-4.** Диалог собирает строку и вариант; число, дата, файл — не поддержаны (тип поля из Def — f4 Т-2). В примере таких полей нет.
- **Т-5.** Политики диалога — таблица раздела 5.
- **Т-6.** Отсев повтора доставки — `Set` `eventId` в `DialogDelivery` (без предела: учебный канал).
- **Т-7.** `ui-two-users.test.ts` удаляется, сценарий — в сквозном тесте диалога.
- **Т-8.** `StubViewProvider` и `StubSignalProvider` остаются для сцен UI-06 и UI-10.
- **Т-9.** Свой вид узла (точка входа) и правило канала — в страничном канале Ф6, как в плане: маршрут — естественная точка входа, канал переедет в `web-ui` вместе с узлом и правилом. Альтернатива — команда диалога в Ф5 (разгружает Ф6).
- **Т-10.** До push тега `dmg-core` — `devDependencies` `file:../dmg-core` (прецедент `d6483fa`), затем K7 на тег.
- **Т-11.** Имена: приложение UI `exampleDialog`, канал и поставщик `dmg-ui-dialog`, UC `completeTasks`, `listAssignedTasks`, `getTaskAssignee`, DCS `TaskCompletionDcs`, правило `canManageAll`, константа `TASK_BATCH_LIMIT = 10`.
- **Т-12.** Приведение `InstanceView` → `ScreenViewOf<D>` — одно, в `DialogViews`, с комментарием-обоснованием (`typescript.md`, `as`).
- **Т-13.** Снимки — `toMatchSnapshot()` в `__snapshots__/` рядом с тестом, в репо; инлайн-снимки не используются (длинный текст реплик).
- **Т-14.** Пример и канал — в `packages/core/testing/`, не в `examples/` корня (design §1 зовёт так запускаемые примеры): ФР-11 и ФР-12 требуют вход `dmg-ui/testing`.

## Расхождения spec, design и плана с кодом

1. **Spec, Обзор и ФР-11:** «поверх `dmg-core@0.6.0`», «признак — релиз `dmg-core` v0.5.1» — после С-1 опора `0.6.1` с тремя UC; поправить spec до кода фазы.
2. **Plan, Ф5:** «Релиз `dmg-core`» стоит до red-тестов, но red-тесты `dmg-core` нужны внутри задачи релиза (TDD, прецедент Ф1). Порядок шагов — по разделу «Шаги».
3. **Фикстура:** выход `closed` списка (`ui-fixture.ts:104-107`) ни одно действие не возвращает: в рантайме недостижим, держится только графом (UI-04). В примере — действие `close`.
4. **Фикстура:** `taskAssigned` ссылается на `taskCard` (`ui-fixture.ts:228`), а карточка грузится через `listTasks` владельца (`ui-fixture-code.ts:133-143`): получатель ссылку не откроет (`TASK_NOT_FOUND`). В примере ссылка ведёт на `assignedTasks`.
5. **Фикстура:** при `PAGE = 10` и пределе 3 открытых задач (`task.rules.ts:10`) действие `next` в живом приложении недостижимо.
6. **`UiIds`** не ищет уведомление по `id` (`address/ui-ids.ts:144-146` — только `findScreen`): канал строит свою карту в `DialogViews`. Кандидат в ядро — когда понадобится второму каналу (Ф6).
7. **D-101 `dmg-core`** перечисляет «ровно четыре» UC с `visible`; тест `app-graph.test.ts:54` закрепляет это — D-103 уточняет, D-101 не переписывается.
8. **Design §1:** «запускаемые примеры — в `examples/`», ФР-11/12 — «в `dmg-ui/testing`» (Т-14).
9. **f3 стр. 324:** `UiGraphReader` пакетам каналов не понадобился — `DialogGraphProvider` ставит рёбра по `UiIds` и `UI_EDGE_KINDS`; вход `dmg-ui/graph` не расширяется.

## Правила (ID `rules.md`)

- Пакет `dmg-ui`: CODE-01…04, `typescript.md` (простые типы, `as` с обоснованием, типы в `*.types.ts`); TST-04, TST-05, TST-08, TST-09, TST-10; ERR-01 (ошибка программиста — бросок, внешний вход — `Result`), ERR-06; ARC-04, ARC-08 (канал — только публичные входы), ARC-13 (поставщик без правил — без префикса); нейтральность: сканер слов на `src` — ноль; правила трека (нет `init(`, `!`, `any`).
- Учебное приложение `dmg-core`: DOM-05, DOM-06, DOM-15, DOM-17 (`view()`), API-01, API-03, API-05, MAN-01, MAN-02, MAN-04, MAN-11, MAN-13, ERR-02, ERR-04; D-15 (UoW без отката) — допущение DCS; D-59 (документы и `verified:`).
- u7-school: TST-08 и кандидаты в чистку — строкой в отчёте (реестр `conductor/debt/tests.md` ведёт оркестратор).

## Документы

Срез правит `dmg-core`:
- `docs:impact` по путям среза 1 → `docs/concepts/domain.md`, `docs/concepts/reading-a-module.md`, `docs/concepts/rule-placement.md`, `docs/reference/testing.md`: сверить (состав UC, DCS как второй образец рядом с `TaskReleaseDcs`, правило Policy над набором) и обновить `verified:`; если текст не меняется — «сверено, не затронуто» с новым SHA.
- `docs/decisions.md` — D-103 (раздел «Учебное приложение», после D-101/D-102): состав, `visible` у шести UC, `getTaskAssignee` — системный UC с `allowAll` как образец получателей уведомления; *почему* — учебный пример `dmg-ui`.
- `docs/guides/policy.md:22-24`, `docs/guides/repo.md:17` — образцы ссылаются на `TaskReleaseDcs`; добавить ссылку на `TaskCompletionDcs` — по желанию автора, не обязательно.
- `README.md:104`, `llms.txt:47` — перечисляют вход `dmg-core/testing/example` без UC: не затронуты.
- `debt.md` — DEBT-3 уточнён в `e77b23a`, уходит в релиз.

Документы `dmg-ui` (гайды «Сторис, экран, уведомление», «Пакет канала», решения по С-1…С-4 Ф5) — Ф7. Вход для Ф7 из этой фазы: обход дыр 1, 2, 6 (С-2) — в гайд «Пакет канала»; `ViewChange` и `ScreenViewOf`; политики диалога как образец; Т-4 (типы полей).

## Вход для Ф6

- `ExamplePreview` и `ExampleRenderer` — страничный канал реализует свой рендерер (критерий 8).
- Граф примера: второе приложение UI `examplePages`; свой вид узла и правило — Т-9.
- `UiIds` без поиска уведомления (расхождение 6) — если странице нужно, правка ядра.
- С-7 (подписка и `node` за границей JSON) — бриф Ф6.

## Критерии приёмки Фазы 5

- `dmg-core`: `bun run check && bun run e2e` зелёные; `0.6.1`, D-103, `verified:` четырёх документов; тег `v0.6.1` — локально, push только после подтверждения Нурболата.
- `dmg-ui`: `bun run check` зелёный; тестов не меньше 504 за вычетом удалённых дублей, перечисленных в отчёте автора (TST-08), плюс новые; сценарии фикстуры перенесены.
- Граф примера (`ExampleDialogArch`: `ExampleArch` + `UiGraphProvider` + `DialogGraphProvider`) — `reportArchCheck` код 0, рёбра `presents` — от поставщика `dmg-ui-dialog`.
- Сквозной тест сторис на диалоговом канале зелёный: шаги 1–10; лог операций — `listAssignedTasks` B с причиной `event` и цепочкой запроса A, `getTaskAssignee` от `system`; событие A не перечитывает экран B и наоборот; уведомления прочитаны от имени B.
- Примеры экрана (не меньше двух) и уведомления (не меньше одного) рендерятся `ExamplePreview` через `DialogRenderer`, снимки в репо.
- Тест импортов (критерий 2): код и манифесты `testing/example/` (кроме `example/dialog/`) импортируют только `dmg-ui`, `valibot`, корень `dmg-core`, `dmg-core/testing/example`; канал не импортирует `src/` и `example/` по относительному пути; реальное дерево — ноль нарушений.
- В репо нет `testing/ui-fixture*.ts`, `testing/ui-notification-code.ts`, `testing/ui-two-users.test.ts`; `grep -rn "ui-fixture" packages checks` пуст.
- В `src` нет `init(`, полей с `!`, `any`; сканер слов канала на `src` — ноль; `dmg-core/app` — только в `src/server/`.
- `package.json`: peer — ровно `dmg-core` (`^0.6.1`) и `valibot`; `dependencies` нет.

## Итог red-тестов среза 1 (2026-11-16) — `dmg-core`, шаг 1а

`dmg-test-designer` (Opus). Прогон оркестратора: 2028 pass, 13 fail, 4 файла не загружаются (нет модулей) — красное только по отсутствию Def и реализации.

- **Новые** (`src/testing/example/`): `app/todo/task/uc/complete-tasks.uc.test.ts`, `list-assigned-tasks.uc.test.ts`, `get-task-assignee.uc.test.ts`, `todo/task-completion.dcs.test.ts`.
- **Изменённые:** `todo/task/task.policy.test.ts` (`canManageAll`), `app/todo/infra/task.json-repo.test.ts` (`findActiveByAssignee`), состав модуля — `todo/todo.module.test.ts` (22 Def), `src/graph/domain/app-graph.test.ts` («у шести»), `example-entry.test.ts`; `src/testing/memory-repo.test.ts` — `MemoryTaskRepo` получил метод порта.
- **Сверх таблицы брифа** (гайд `use-case.md` §8): `UNAUTHORIZED` у трёх UC, `TASK_ARCHIVED` у `completeTasks`, границы входа (`[]`, 11 id, не uuid → `INPUT_VALIDATION` по `taskIds`).
- **Решения по месту (приняты):** фейк репозитория — `findActiveByAssignee` через `unanswered`, контракт проверяет тест JSON-репозитория; конструктор `new TaskCompletionDcs(tasks)` — по образцу `TaskReleaseDcs`; новые UC — в конце `useCases`; события `completed` — в порядке `taskIds`.
- **Кандидат в чистку тестов:** `src/testing/memory-repo.test.ts` — `MemoryTaskRepo` повторяет `TaskRepoFake` (репо `dmg-core`; в реестр долга пакета — при релизе, на усмотрение Нурболата).

## Итог среза 1 (2026-11-16) — `dmg-core` `be07ff1`, `9c6f49a`, `d2abb90`, тег `v0.6.1` локально

Автор А (`general-purpose`, Opus). Гейт оркестратора: `bun run check` — 2059 pass, 0 fail, 173 файла (biome, `tsc`, `docs:covers`, `docs:jsdoc` чистые); `bun run e2e` — `e2e: ok`. Ожидания red-тестов не менялись. Отклонений от брифа и эскалаций нет.

- **K1 `be07ff1`:** Def и реализации трёх UC, `TaskCompletionDcs`, `canManageAll` с `TaskBatchCtx`, `findActiveByAssignee` (порт, JSON, фейк), карта модуля, экспорты.
- **K2 `9c6f49a`:** D-103; `rule-placement.md`, `guides/policy.md` — новые образцы; `verified: be07ff1` у четырёх документов.
- **K3 `d2abb90`:** `package.json` → `0.6.1` (CHANGELOG у пакета нет).
- **Решения по месту:** `TASK_BATCH_LIMIT` — в файле Def `complete-tasks.uc.ts`; отказ `completeAll` — `RejectOf<typeof TaskArDef, 'complete'>`; выход `getTaskAssignee` — `v.optional(TaskAssignmentVo.entries.assigneeId)`; повторы id снимает `new Set(taskIds)` с сохранением порядка, первый отсутствующий id — `TASK_NOT_FOUND { taskId }` до Policy.
- **Авторам `dmg-ui`:** стабильный вход `dmg-core/testing/example` отдаёт `CompleteTasksUcDef`, `ListAssignedTasksUcDef`, `GetTaskAssigneeUcDef` (и прежние Def, `TaskEvents`, `TaskErrors`, `ExampleApp`, `ExampleAppDef`); `TASK_BATCH_LIMIT`, `TaskCompletionDcs`, `TaskBatchCtx` в него не входят. Формы: `completeTasks` — `{ taskIds: uuid[1..10] }` → `{}`, ошибки `TASK_NOT_FOUND`, `TASK_ALREADY_DONE`, `TASK_ARCHIVED`, `ACCESS_DENIED`, событие `todo.task.completed { taskId, ownerId }` на каждую; `listAssignedTasks` — `{}` → `Array<{ uuid, title, status, ownerId }>`; `getTaskAssignee` — `{ taskId }` → `{ assigneeId? }`, человек — `UNAUTHORIZED`.
- **Push** `main` и тега — вопрос Нурболату `q_92phq9zjf9` (без таймаута).

## Итог red-тестов срезов 2–4 (2026-11-16) — `dmg-ui`, шаг 1б

`dmg-test-designer` (Opus). Прогон оркестратора на полном наборе: 510 pass, 39 fail (31 тест и 8 незагруженных файлов) — красное только по отсутствию кода; нетронутые тесты зелёные. Тесты срезов 3 и 4 вынесены из дерева до своих коммитов (scratchpad сессии, `red-f5/s3`, `red-f5/s4`); на срезе 2 — 503 pass, 5 fail, 1 файл не загружается.

- **Срез 2 (K4):** `src/runtime/screen-refresh.test.ts` (+1, `refreshed`), `src/runtime/screen-instance.test.ts` (+2, `acted`, `local`), `checks/package-manifest.test.ts` (`ScreenPreview` в корне); новый `src/runtime/screen-preview.test.ts` (11 тестов на фикстуре, пример без `state` и не по схеме — на локальном Def).
- **Срез 3 (K5), новые файлы:** `testing/example/example-graph.test.ts` (3: отчёт без нарушений; у `taskCompleted` `recipients` → `getTaskAssignee`, `reads` → `listAssignedTasks`; `getTaskAssignee` — только на `recipients`), `checks/core-import-scanner.example.test.ts` (17: зоны «учебный пример» и «привязка»).
- **Срез 4 (K6), новые файлы:** `checks/core-import-scanner.dialog.test.ts` (14), `checks/package-manifest.testing.test.ts` (3), `testing/dialog/dialog.test.ts` (12), `dialog-resume.test.ts` (4), `dialog-delivery.test.ts` (3), `dialog-graph-provider.test.ts` (3), `testing/preview/example-preview.test.ts` (9, из них 7 со снимками), `testing/dialog-story.test.ts` (1 сквозной, шаги 1–10).

**Отклонения (приняты):** тесты канала импортируют его относительным путём (`../index`, `./index`) — `package-directions` запрещает вход из его же каталога; `dialog.test.ts` — на настоящем мире (`ExampleApp`, `UiServer`), а не на `RuntimeKit`: `DialogChannel` принимает `server`; граф примера с `DialogGraphProvider` — в `dialog-graph-provider.test.ts`, `example-graph.test.ts` в K6 не правится.

**Решения оркестратора по эскалациям:**
1. `dialog/input-draft.test.ts` и `dialog/ref-table.test.ts` пишет автор В по TDD вместе с API `InputDraft` и `RefTable` (порядок нескольких полей, «Пропустить» — на локальном Def).
2. `new DialogGraphProvider({ app, views })`; сценарий «без представления → UI-06 в отчёте» дописывает автор В.
3. Контракт, принятый тестами (дополняет разделы 2 и 5): `exampleDialogViews` — значение; `replies` и `inbox` — массивы `DialogReply`; `resume(uuid, json)` действует на тот же `person(uuid)`; неудачный `resume` открывает вход `start`; недоступные действия в варианты реплики не попадают; текст рендерера содержит подписи вариантов; имена `FollowAssignedStoryDef`, `TaskCompletedNotificationDef`; подпись `back` — «К списку».

**Авторам:**
- Б: `ScreenPreview` бросает `CodeDefect` на отсутствующий пример уведомления и на `state` не по схеме; вид содержит `context` и `primary`; в K5 `screen-preview.test.ts` и `testing/dmg-core-example.test.ts:82-93` переводятся вместе с остальными.
- В: сквозной тест опирается на порядок записи JSON-репозитория (запись переносит задачу в конец: после шага 7 на первой странице «Сыр» и «Хлеб»); после «Выполнить выбранные» вариант исчезает — код сбрасывает или фильтрует выбор; тексты на вхождение — «Задача создана», «Экран уже закрыт», «Экран обновился», «Действие сейчас недоступно», «Выберите вариант», «Вам назначена задача», «Поручение выполнено»; подписи — «Да», «Нет», «Повторить», «Назначенные мне»; снимки создаёт первый зелёный прогон.

## Итог среза 2 (2026-11-16) — `dmg-ui` `297759c` (K4)

Автор Б (`general-purpose`, Opus). Гейт оркестратора: `bun run check` — biome 197 файлов, `tsc` чистый, 518 pass, 0 fail, 59 файлов. Ожидания red-тестов не менялись, эскалаций нет.

- **Новые** (`packages/core/src/runtime/`): `screen-preview.ts`, `screen-preview.types.ts`, `instance-views.ts` (внутренний `InstanceViews` — сборка вида в одном месте), `example-check.ts` (внутренний `ExampleCheck` — пример по имени и проверка по схеме; им пользуются `ScreenUnit` и `ScreenPreview`).
- **Изменённые:** `outcome.types.ts` (`ViewChange`, `ScreenViewOf`), `screen-instance.ts`, `screen-unit.ts` (`exampleFrame(name)`), `index.ts`.
- **Решения по месту:**
  1. `onChange` — две сигнатуры: `(listener: (change: ViewChange) => void)` и `(listener: () => void)`: тесты передают `resolve` промиса, его параметр с `ViewChange` не совместим.
  2. `exampleFrame`: `state` примера проверяется по схеме (не по схеме — `CodeDefect`); `state` нет — `initialState`. `restoreState` молча подменил бы испорченное состояние.
  3. Тексты дефектов: `Экран <name>, пример <ex>: data не по схеме (поля: first)`, `Экран <name>: нет примера <ex>`; для уведомления — `Уведомление <name>…`; только имена полей.
  4. Загрузчики кода от другого набора — обычный `Error`, как у `ScreenRuntime`.
- **Сигнатуры для следующих шагов:**
  - `new ScreenPreview({ set, codes })`; `screen(def, example, context): Promise<InstanceView>` (ошибка — отклонённый промис); `notification(def, example): NotificationPreview` (синхронно), `NotificationPreview = { notification: string; data: unknown }`;
  - `ViewChange = { cause: 'refreshed' | 'acted' | 'local'; revision: number }` — ревизия после изменения (у `local` — прежняя);
  - `ScreenViewOf<D> = Omit<InstanceView, 'data' | 'state'> & { data?: DataOf<D>; state?: StateOf<D> }`.

## Итог среза 3 (2026-11-16) — `dmg-ui` `d4cc701` (K5)

Автор Б (`general-purpose`, Opus). Гейт оркестратора: `bun run check` — biome 219 файлов, `tsc` чистый, 537 pass, 0 fail, 61 файл (было 518 + 20 red; −9 слитых дублей, +8 новых). Граф примера — `reportArchCheck` код 0. Код `packages/core/src` (не тесты) не менялся; ожидания red-тестов не правились.

- **Новые:** `testing/example/` — `example-ui.set.ts`, `example-codes.ts` (+`.types.ts`), `index.ts`; `todo/` — три `*.screen.ts` и `*.code.ts`, три `*.story.ts`, два `*.notification.ts` с кодом, `task-note.ts` (общий класс двух уведомлений), `example-tasks.ts`, `todo.ui-module.ts`; `dialog/example-dialog.app.ts`, `dialog/example-dialog.arch.ts`; `testing/memory-ui-observer.ts`.
- **Удалены:** `testing/ui-fixture.ts`, `ui-fixture-code.ts`, `ui-notification-code.ts`.
- **Изменены:** `package.json` и `bun.lock` (dev `file:../dmg-core`, peer `^0.6.1`), `testing/ui-runtime-fixture.ts`, `testing/ui-arch.ts`, `checks/core-import-scanner.ts` (+`.types.ts`), 30 файлов тестов.

**Слитые и вынесенные сценарии (TST-08):**

| Сценарий | Что сделано |
|---|---|
| `ui-rules.test.ts` «чистая фикстура: нарушений нет» | слит с `example-graph.test.ts` (тот же отчёт на графе примера) |
| `core-import-scanner.test.ts`, блок «код экрана `*-code.ts`» (8 тестов) | слит с `core-import-scanner.example.test.ts` (те же запреты на зоне примера) |
| `refresh-on` «any — перечитать всем»; `screen-def` форма `any: true` | локальный Def (Т-3) |
| `ui-graph-provider`: props ребра `refreshedBy` с `any` | покрыт сценой «две записи refresh на одно событие»; на примере — запись по `assigneeId` |
| `screen-logic` `restoreState` → начальное состояние из данных | локальный код `DoneSelectedCode`, ожидание прежнее |

**Новые тесты (+8):** `screen-logic` (выбраны только выполненные → `completeSelected` недоступно; `prev` по `hasPrev`), `notification-def` (`from: 'query'`), `ui-notifier` (нет среди поручений → `TASK_NOT_FOUND`, доставки нет), `dmg-core-example` (`getTaskAssignee` без `visible`), `screen-def` (форма `any`), сканер (две проверки `allowedPaths`).

**Ожидания, закрепляющие состав (старое → новое):** `ui-graph-provider` — узлов 15 → 21, действий 7 → 10, рёбер 22 → 33; `exampleConsole` → `exampleDialog`, `dmg-ui-console` → `dmg-ui-dialog`, вход `assigned`; `index` → `page`; `completeSelected` — `completeTasks { taskIds }`; UI-11 — 3 → 5 строк; модуль `todo` — `+assignedTasks`, `+followAssigned`, `+taskCompleted`; `ui-notifier` — чтение `listAssignedTasks`; `ui-two-users` — B читает `listTasks` только по запросу, `listAssignedTasks` — по событию; `dmg-core-example` — шесть UC с `visible`.

**Временная заглушка `presents` (снять в K6):** `example/dialog/example-dialog.arch.ts` импортирует `StubViewProvider` из `../../ui-graph-fixture`; в зонах сканера — поле `allowedPaths` (белый список относительных путей), у зоны привязки — временное исключение `BINDING_STUB`. Автор В заменяет заглушку на `DialogGraphProvider`, удаляет `BINDING_STUB`, добавляет зону «учебный канал» (`allowedPaths: [CHANNEL]`).

**Отклонения, принятые оркестратором:**
- данные `taskList` — плюс `hasPrev: boolean`: у `available(name, data, state)` нет параметров адреса (ФР-3: доступность — функция данных и состояния);
- `completeSelected` берёт выбранные открытые задачи (`TaskListScreenCode.openSelected`); после `stayed` выбор остаётся, действие гаснет;
- `initialState()` без параметра; `open` и `toggle` доступны при непустом списке;
- `TaskRows`, `TaskNote` — классы с экземпляром (biome запрещает классы из одних статических методов);
- классы кода из `example/index.ts` не экспортируются (ленивая загрузка); тесты берут их из `example/todo/*.code.ts`.

**Открытый вопрос к контрольной точке (С-5, не блокирует):** сканер слов канала проверяет и `*.test.ts` в `src`, а Т-2 вводит параметр `page` и слова «страница списка» — 24 нарушения в тестах ядра. Автор обошёл, не ослабляя сканер: адрес списка в тестах ядра — константа `LIST_START`, проверки параметров перенесены на `taskCard.taskId`, тексты примера — «Следующая/Предыдущая часть списка», «Список своих задач с начала»; описание параметра «Номер страницы списка» осталось в `testing/` (сканер туда не смотрит). Варианты: (а) оставить; (б) исключить `*.test.ts` из сканера слов; (в) разрешить слово для листания списка. До ответа — (а).

**Автору В — экспорты `example/index.ts`:** Def — `ExampleUiSetDef`, `TodoUiModuleDef`, `TaskListScreenDef`, `TaskCardScreenDef`, `AssignedTasksScreenDef`, `PlanTasksStoryDef`, `FinishTasksStoryDef`, `FollowAssignedStoryDef`, `TaskAssignedNotificationDef`, `TaskCompletedNotificationDef`, `ExampleDialogAppDef`; `ExampleDialogArch`, `DIALOG_CHANNEL = 'dmg-ui-dialog'`; `exampleCodes(over?)`, тип `ExampleCodeOverrides { list?, card?, assigned?, assignedNote?, completedNote? }`; константы `TASK_A`, `TASK_B`, `OWNER`, `TASK_PAGE_SIZE = 2`, `LIST_ID`, `CARD_ID`, `ASSIGNED_ID`, `LIST_START`, `taskRow`, тип `TaskRow`.
- Подписи `taskList`: `open` «Открыть задачу», `create` «Создать задачу» (основное), `completeSelected` «Выполнить выбранные» (подтверждение «Выполнить выбранные задачи?»), `next` «Дальше», `prev` «Назад», `close` «Закрыть»; локальное `toggle` «Отметить задачу»; выходы `created` «Задача создана», `closed` «Список закрыт».
- `taskCard`: `back` «К списку», `complete` «Выполнить», `assign` «Назначить» (поле `assigneeId`). `assignedTasks`: `close` «Закрыть», выход `closed` «Поручения просмотрены», пример `two`.
- Входы `ExampleDialogAppDef`: `start` «Мои задачи», `assigned` «Назначенные мне». Уведомления: «Вам назначена задача», «Поручение выполнено», данные `{ title }`, ссылка `assignedTasks.at({})`.
- Вход `testing/index.ts` пока пуст — состав делает срез 4.

## Итог среза 4 (2026-11-16) — `dmg-ui` `008c55c` (K6)

Автор В (`general-purpose`, Opus). Гейт оркестратора: `bun run check` — biome 253 файла, `tsc` чистый, 593 pass, 0 fail, 70 файлов (было 537 + 49 red; +7 модульных `input-draft` и `ref-table`, +1 сценарий UI-06, −1 `ui-two-users`). Граф `ExampleDialogArch` — `reportArchCheck` код 0, пять рёбер `presents` от поставщика `dmg-ui-dialog`. Код `packages/core/src` не менялся. Снимков 7, просмотрены оркестратором.

- **Новые:** `testing/dialog/` — `dialog.ts`, `dialog.types.ts`, `dialog-channel.ts`, `dialog-channel.const.ts`, `ref-table.ts`, `input-draft.ts`, `dialog-views.ts` (+`.types.ts`), `dialog-replies.ts`, `dialog-delivery.ts`, `dialog-identity.ts`, `dialog-traces.ts`, `dialog-renderer.ts`, `dialog-graph-provider.ts` (+`.types.ts`), `index.ts`, тесты `input-draft.test.ts`, `ref-table.test.ts`; `testing/example/dialog/` — `task-list.view.ts`, `task-card.view.ts`, `assigned-tasks.view.ts`, `task-notes.view.ts`, `task-lines.ts`, `example-dialog.views.ts`; `testing/preview/` — `example-preview.ts` (+`.types.ts`), `index.ts`, `__snapshots__/`.
- **Изменены:** `checks/core-import-scanner.ts` (зоны канала и `preview/`, `BINDING_STUB` удалён), `testing/index.ts` (раздел 8), `example/index.ts`, `example/dialog/example-dialog.arch.ts` (настоящий `DialogGraphProvider`), `example/dialog/example-dialog.app.ts`.
- **Удалён:** `testing/ui-two-users.test.ts`.

**Правки red-тестов (решения оркестратора):**
1. `dialog/dialog.test.ts` — в логе операций `input: { title: '[redacted]' }`: `title` помечен `F.sensitive` в учебном приложении, red-тест ждал открытое значение; название проверяется по реплике.
2. `dialog-story.test.ts` — шаг 0: B открывает `start`, A создаёт задачу, экран B не перечитан (ревизия прежняя, реплик нет) — обратный случай фильтра по субъекту из `ui-two-users` (критерий 6, TST-08). Пересчитано: реплик B на шаге 1 — 1 → 2, на шаге 9 — 2 → 3; `listTasks` у B — «нет записей» → ровно одна, по запросу (`request:r-1`).

**Находки о контракте канала (вход для брифа Ф6 и гайда «Пакет канала»):**
1. Подписи действий: в `AnyScreenDef` нет `actions` и `locals` — канал берёт подписи через `UiIds.findScreen(id).normalize()` с кэшем; тянет сборку JSON Schema. Кандидат в ядро — `label` в `ActionView` и `LocalView`.
2. `UiIds` не ищет уведомление по `id` — `DialogViews` держит свою карту.
3. `RenderFlags.of` требует готового `Caller` — лишний `resolve` на каждое открытие экрана.
4. В `CallerSource` нет места личности (язык, часовая зона) — опция `place` в `DialogChannelSpec` (по умолчанию `ru-RU`, `Asia/Oral`).
5. Обходы С-2 сработали: `moved` декодируется `AddressCodec`, «Повторить» открывает тот же адрес.
6. Ядро спрашивает подтверждение раньше проверки входа: канал сначала собирает поля, потом «Да/Нет», на «Да» — `act` с тем же входом и `confirmed: true`.

**Решения по месту (приняты):** конструктор `DialogChannel` бросает на чужой канал приложения, `views.set !== app.set`, отсутствие входа `start`; `ScreenPresenter.for(def, render, caught?)` — свои тексты отказов по коду (в примере — `TOO_MANY_OPEN`); текст выхода — только из Def; «Экран уже закрыт» и «Действие сейчас недоступно» — без вариантов; неизвестная ссылка — «Такого варианта нет.»; отсев уведомлений — по ключу «уведомление + получатель + `eventId`»; `notify` и `resume` — методы `Dialog`; тексты политик — `DIALOG_TEXTS`; одно `as` — в `ScreenPresenter.text` (Т-12), данные уведомления — `v.parse` по схеме.

**Вход для Ф6:** `ExampleRenderer = { screen(view: InstanceView): string; notification(n: NotificationPreview): string }`; `new ExamplePreview({ set, codes, renderer, context? })` — нужен только корень `dmg-ui`. Образцы для страничного канала: `DialogViews` (одно приведение), `DialogGraphProvider` (`presents` по `views.presented()`), `DialogIdentity`, `DialogTraces`, сборка вариантов `DialogReplies.options()`, таблица политик `Dialog.settle`; `InputDraft` и `RefTable` — только диалогу.

## Аудит безопасности и ревью фазы (2026-11-16)

`dmg-security-auditor` (модель роли) и `dmg-reviewer` (Opus) по diff `dmg-ui` `4a28d69..008c55c` и `dmg-core` `e77b23a..d2abb90`. Аудит: `error` — 0, `warn` — 9, `info` — 6; ревью: `error` — 0, `warn` — 10, `info` — 14. Все `warn` аудита — «опасно как образец» для пакета канала.

### Решения оркестратора — доработка одним заходом

**`dmg-ui` (автор В):**
1. Вход примера и вход привязки разделены: `testing/example/index.ts` — только пример, `testing/example/dialog/index.ts` — привязка; тесты ядра не загружают канал.
2. Сканер: у зоны «учебный пример» относительный импорт в `example/dialog/` — нарушение; тест.
3. Вторая перегрузка `ScreenInstance.onChange(() => void)` убрана; тесты — `() => resolve()` (решение по месту среза 2 отменено).
4. JSDoc учебного канала называет допущения: нет очереди сигналов, `RefTable` без предела, нет `close`, личность — только из аутентифицированной личности транспорта (аудит №8), сырой текст схемы в реплике отвергнутого входа (аудит №7).
5. ERR-06: исчерпывающие `switch` по `ActionOutcome` и `LocalOutcome`.
6. `DialogRenderer` создаётся без канала и сервера; тест превью — без `ExampleApp` и `UiServer`.
7. `dialog-story.test.ts`: чтения B — точным `toEqual`; возвращена проверка «свой экран перечитан своим событием».
8. Дубли тестов убраны (отчёт графа примера — один; броски «нет примера» — в тестах `ScreenPreview`).
9. Аудит №4: ссылки `choice` и `skip` привязаны к полю; устаревшая ссылка — «Действие сейчас недоступно», `skip` на обязательном поле не бросает.
10. Аудит №6: свободный текст идёт основному действию, только если заполняет его поле; основное без полей текстом не запускается.
11. `DialogDelivery`: ключ отсева — после успешного `notify`.

**`dmg-core` (автор А):** `canManageAll` на пустом наборе — denied (аудит №2, тест); JSDoc `GetTaskAssigneeUcDef` — ответ человеку не возвращается (аудит №3); убрана тавтология `expect(TASK_BATCH_LIMIT).toBe(10)` (TST-09).

**Не правится в Ф5 (вход для Ф6, Ф7):**
- аудит №1 — оракул `TASK_NOT_FOUND` против `ACCESS_DENIED` в `completeTasks`: порядок «загрузка → Policy» — шаблон платформы (тот же у `getTask`); в гайд «Пакет канала» и экранам школы — не различать «нет» и «не твоё» там, где идентификатор угадывается;
- аудит №5 — предел `RefTable` и отсева `eventId`: учебный канал, названо в JSDoc; предел или TTL — трек `tg-bot`;
- аудит №7 — `InputRejection.text` несёт сообщение valibot: запись долга `dmg-ui` при заведении реестра в Ф7 (вход Ф4);
- аудит №9 — тесты `guest`, заместителя, `system` с человеком у новых UC учебного приложения: не добавляются (допуск `callers` проверяет платформа), кроме Policy-теста на пустой набор;
- аудит, info — `restore` с ревизией у `MAX_SAFE_INTEGER` (ядро Ф4): запись долга в Ф7;
- ревью, info — экран «Назначенные мне» не перечитывается по `completed` (в payload нет исполнителя): известное ограничение примера, в гайд Ф7;
- находки автора В о контракте канала (подписи в `ActionView`, поиск уведомления в `UiIds`, `RenderFlags` без готового `Caller`, место личности в `CallerSource`) — бриф Ф6.

**Кандидаты в чистку тестов** (реестр долга `dmg-ui` заводится в Ф7): `packages/core/testing/dmg-core-example.test.ts:82-102` — повторяет `dmg-core` `app-graph.test.ts:54` (оставлен как проверка опоры на внешний пакет); `dmg-core` `src/testing/memory-repo.test.ts` — `MemoryTaskRepo` повторяет `TaskRepoFake`.

### Отчёт аудита

### Аудит безопасности Фазы 5 (dmg-ui-core): dmg-core e77b23a..d2abb90, dmg-ui 4a28d69..008c55c

Итог: error — 0; warn — 9; info — 6. Злоупотребления «из коробки» нет: допуск UC держит, личность в уведомлениях читается от имени получателя. Остальное — образцы, которые унесут в Telegram и школу.

Пути: DC = ~/dev/tools/dmg/dmg-core/src/testing/example, DU = ~/dev/tools/dmg/dmg-ui/packages/core

| № | файл:строка | суть | как злоупотребить | sev | опасно само / образец |
|---|---|---|---|---|---|
| 1 | DC/app/todo/task/uc/complete-tasks.uc.ts:load (~30-36) + DC/todo/task/uc/complete-tasks.uc.ts | load идёт до Policy и отдаёт TASK_NOT_FOUND (payload taskId) на первое отсутствующее; на чужое существующее — ACCESS_DENIED только после загрузки всего набора | Отправить [uuid] и смотреть код: NOT_FOUND vs ACCESS_DENIED = оракул существования чужой задачи; порядок набора ещё и выбирает, какой отказ увидишь | warn | Само — слабо (uuid v4 не угадать, тот же шаблон у getTask); как образец — опасно для идентификаторов, которые угадать можно (числа, имена). Решение: в load не отличать «нет» и «не твоё» (один отказ) либо Policy до загрузки по владельцу из запроса |
| 2 | DC/todo/task/task.policy.ts:20-26 (ownsAll) | `every` на пустом наборе = true → Policy пропускает пустой набор; защита только схемой input (minLength(1)) | Любой путь к Policy мимо схемы (другой UC, фасад, тест) с `tasks: []` получает allowed | warn | Образец; само — не достижимо. Нужны: `tasks.length > 0 &&` в правиле и тест `canManageAll(user, batch())` → denied |
| 3 | DC/todo/task/uc/get-task-assignee.uc.ts + todo/contract.ts («другие модули и каналы (system)») | `allowAll` без человека; UC отдаётся контрактом другим модулям. System-вызов с человеком за ним (person) и из пользовательского потока тоже проходит | Модуль, вызванный пользователем, дёргает фасад getTaskAssignee(taskId) и возвращает ответ пользователю: исполнитель любой задачи + NOT_FOUND как оракул | warn | Само — нет (в приложении так не вызывается); образец — защита держится на соглашении «получатель не эхо-ется». Тестов на system+person, guest, заместителя нет |
| 4 | DU/testing/dialog/dialog.ts:ask/follow (choice, skip), dialog.types.ts RefTarget | Ссылки `choice`/`skip` хранят draft, но не имя поля. Старая кнопка предыдущего шага при нажатии заполняет ТЕКУЩЕЕ поле значением чужого шага | Нажать старую «choice» (значение taskId) на шаге assigneeId — assigneeId = taskId; старый «Пропустить» на обязательном поле — draft.skip() бросает Error наружу из press (необработанное исключение в обработчике бота) | warn | Само — вред только себе (UC всё равно проверит). Как образец — Telegram-кнопки живут вечно, ошибка станет массовой + падение обработчика. Привязать ссылку к полю, несовпадение — «Действие сейчас недоступно». Тестов на устаревшие choice/skip нет |
| 5 | DU/testing/dialog/ref-table.ts, dialog-delivery.ts (seen) | RefTable не стирается, хранит ScreenInstance (закрытые тоже); seen-множество доставки без предела (Т-6 признан только для delivery) | Долгий диалог/поток уведомлений — рост памяти процесса; в боте с множеством пользователей — отказ в обслуживании | warn | Образец; в учебном канале осознанно, но унесут как есть. Нужен предел/TTL и очистка при replace |
| 6 | DU/testing/dialog/dialog.ts:say (~58-76), primary() | Свободный текст исполняет основное действие. Если у primary нет полей (`draft.done()` сразу), ЛЮБОЙ текст запускает действие без ввода; у taskList primary=create — любой текст создаёт задачу | Случайное сообщение, команда, пересланный текст создают задачи / запускают primary; для разрушающего primary — без confirm исполнится | warn | Само — слабо (UC авторизован; в примере primary=create). Образец — опасный: primary с побочным эффектом + свободный текст. Правило: free text — только primary с полем; для fieldless — вариант выбора. Теста «fieldless primary + текст» нет |
| 7 | DU/testing/dialog/dialog.ts:rejected (~265-280); schema/schema-check.ts:issueOf | В реплику идёт issue.text = сырое сообщение valibot («Expected string but received …», «Invalid format: Expected /регулярка/ but received "…"», литералы enum) | Прислать ввод, получить в ответе исходники регулярки, перечень допустимых значений, эхо ввода; в Telegram унесут как есть | warn | Само — раскрывает устройство схемы, не данные. Нужны человеческие message в схемах (как `nonEmpty('Название не может быть пустым')`) или канал показывает общий текст, если сообщение не авторское |
| 8 | DU/testing/dialog/dialog-channel.ts:person/resume, dialog.types.ts (identities), dialog-identity.ts | Личность = `uuid` аргументом; порт `identities(uuid)` превращает любой uuid в Caller без доказательства. Тесты передают `() => example.callers` | В боевом канале uuid берётся из данных запроса — `person(uuid).press(...)` действует от имени любого. `resume(uuid, json)` — снимок любого | warn | Само — нет (учебный). Образец: нужна явная граница — uuid только из аутентифицированной личности транспорта (Telegram user id → хранилище привязок); сказать в JSDoc/доках канала. Теста «две личности: ссылка/диалог чужого не достижимы; снимок чужого под другим uuid» нет (безопасность держит UC при load: карточка ищет задачу в списке вызывающего → NOT_FOUND, это хороший образец, но не проверено тестом) |
| 9 | DC/app/todo/task/uc/complete-tasks.uc.test.ts | Нет тестов: guest, заместитель (в т.ч. readOnly), system c человеком; Policy-тест на пустой набор; NOT_FOUND vs ACCESS_DENIED на одном id | — | warn | Пути без теста (см. ниже) |

#### info (6)
- I1 DU/testing/dialog/dialog-identity.ts:context — вызывающий не разрешился: delegate=false, readOnly=false, т.е. UI показывает действия доступными; сервер всё равно откажет (только подсказка вида, не допуск).
- I2 DU/src/runtime/screen-runtime.ts:restore — revision из снимка принимается до MAX_SAFE_INTEGER; revision+1 затем «замерзает» на 2^53, и stale-проверка ссылок перестаёт срабатывать. Вред: только себе, снимок — доверенное хранилище; валидировать верхний предел.
- I3 DC/todo/task-completion.dcs.ts — запись набора не атомарна (D-15, признано в D-103): при сбое посреди фиксации часть задач выполнена, части событий нет. Допущение примера; для школы — не переносить для денег/прав.
- I4 DC/todo/task/uc/list-assigned-tasks.uc.ts — описание «задачи других владельцев», код отдаёт и свои, назначенные себе (тест json-repo это фиксирует); в выход идёт ownerId — исполнитель узнаёт uuid владельца (задумано). Расхождение описания с кодом — поправить текст.
- I5 DU/testing/dialog/dialog-delivery.ts — ключ отсева ставится до `dialog.notify`; бросок в notify теряет уведомление навсегда (повтор отсеивается). Ключ — join через пробел.
- I6 DU/testing/dialog/dialog.ts:follow (local) — ссылки локальных действий не проверяют ревизию (в ActTarget она есть, в local — нет); пример безопасен только потому, что toggle сам сверяет taskId с данными (`data.tasks.some`). Для чужого кода — правило: локальное действие защищается кодом.

#### Что проверено и держит (без находок)
- completeTasks: порядок load → Policy; Policy над всем набором (смесь своих и чужих — ACCESS_DENIED, без записи); повтор id — `new Set`; предел 10 и пустой набор — схема; admin — разрешён; ALREADY_DONE/ARCHIVED — после Policy, до записи; system — UNAUTHORIZED. Отказ ничего не пишет (регистрация в UoW только при ok).
- listAssignedTasks: исполнитель — `this.subject(caller).uuid` (без субъекта бросок, `undefined === undefined` в where недостижим); выход ограничен `v.pick`; тест на чужие назначения есть.
- getTaskAssignee: `callers:['system']`, не `visible`; user → UNAUTHORIZED (тест). Недоступен из экранов: у экранов нет UC в reads.
- Уведомления: название берётся из `listAssignedTasks` ОТ ИМЕНИ получателя (TaskNote.titleIn): кто задачу не видит как исполнитель — название не получит; нет исполнителя / задача удалена / переназначена → пусто или TASK_NOT_FOUND → доставки нет (fail-closed). taskAssigned — то же.
- Диалог: ссылки per-личность (RefTable в Dialog, ссылки чужого диалога не существуют, внешняя ссылка → «Такого варианта нет»); старый action по закрытому экземпляру — closed, по обновлённому — stale; повторное «Да» — stale/closed (двойного исполнения нет); ссылка уведомления открывает адрес под вызывающим получателя, ссылки только из links() (проверка в UiNotifier).
- Отказы: в реплику идёт только `ErrorText.summary` (без payload/полей), код не показывается; в observer значений нет.
- resume: адрес декодируется кодеком, состояние — схемой экрана, чужие id в selected отсекает `openSelected`; не восстановлен → вход start.
- ScreenPreview/ExamplePreview: порты, наблюдатель и load не зовутся; тексты CodeDefect — имена экрана/примера/полей без значений; `Object.hasOwn` против прототипа.
- Секретов, F.sensitive-полей нового типа, путей в `data/` нет.

#### Пути без теста
1. completeTasks: guest, заместитель (в т.ч. readOnly), system с человеком (DC complete-tasks.uc.test.ts).
2. TaskPolicy.canManageAll на пустом наборе (ownsAll) — должен быть denied.
3. getTaskAssignee: system с person, guest, заместитель; listAssignedTasks: guest/заместитель.
4. completeTasks: один чужой существующий id vs один несуществующий (оракул) — зафиксировать решение тестом.
5. Dialog: устаревшие `choice`/`skip` ссылки на другом шаге (п. 4); fieldless primary + свободный текст (п. 6); нажатие ссылки/resume под другой личностью (п. 8); текст отказа rejected без эха схемы (п. 7); бросок notify при отсеве (I5); resume с revision = MAX_SAFE_INTEGER (I2).
6. Delivery: получатель без исполнителя / удалённая задача — «доставки нет» (поведение есть, теста в диалоге нет).

### Отчёт ревью

### Ревью Фазы 5 `dmg-ui-core_20261116`: учебный пример и диалоговый канал

Diff: `dmg-ui` 4a28d69..008c55c (297759c, d4cc701, 008c55c); `dmg-core` e77b23a..d2abb90 (be07ff1, 9c6f49a, d2abb90).
Прочитано целиком: весь не-тестовый код diff в обоих репо; тесты — diff `src/**/*.test.ts`, `dialog-story`, `dialog`, `dialog-delivery`, `dialog-resume`, `dialog-graph-provider`, `example-preview` (+снимки), `example-graph`, тесты `dmg-core` среза 1, тесты сканера (`example`, частично `dialog`).
Не дочитаны построчно: `input-draft.test.ts`, `ref-table.test.ts`, `package-manifest.testing.test.ts`, `core-import-scanner.dialog.test.ts` (только названия тестов), `screen-preview.test.ts` (только названия).

Шкала: error = blocker, warn = major, info = minor / question / вне границ.

#### Замечания

| ID | файл:строка | суть | severity |
|---|---|---|---|
| — (TST-05, решение f2 о раздельной фикстуре) | dmg-ui `packages/core/testing/example/index.ts:5-10` | Вход примера реэкспортирует привязку (`ExampleDialogAppDef`, `ExampleDialogArch`, `exampleDialogViews`). Из-за этого каждый тест ядра, который импортирует `../../testing/example`, загружает и диалоговый канал (`ScreenRuntime`, `dmg-ui/server`), и `dmg-core/testing`, и `dmg-ui/graph`. Комментарий в `src/screen/screen-logic.test.ts:14` («импорты — только manifest/, screen/ и учебный пример, без исполнителя») стал неверным. Это ломает прежнее намерение: фикстуру делили ради того, чтобы тесты чистой логики не тянули исполнитель (бывший `ui-notification-code.ts`). Нужно отдельно держать вход примера и вход привязки. | warn |
| — (критерий 2, ARC-08) | dmg-ui `checks/core-import-scanner.ts:81` | `allowedPaths: [EXAMPLE]` у зоны «учебный пример» покрывает и `example/dialog/`. Значит, код и манифесты примера могут импортировать привязку по относительному пути и через неё дотянуться до канала, `dmg-ui/server`, `dmg-ui/graph`, `dmg-core/arch`. Запрет из критерия 2 обходится одним `../dialog/…`, и в `core-import-scanner.example.test.ts` такого случая нет. | warn |
| CODE-03 (`typescript.md`, простые типы) | dmg-ui `packages/core/src/runtime/screen-instance.ts:229-231` | Перегрузку `onChange(listener: () => void)` в публичном API ядра добавили только ради тестов, которые передают `resolve` промиса. Слушатель без параметра и так совместим с `(change: ViewChange) => void`. Теперь `resolve` в рантайме получает `ViewChange`, хотя по типу должен `void`, то есть тип расходится со значением. Проще обернуть в тестах `() => resolve()`. Перегрузку принял оркестратор (решение по месту 1 среза 2), решать вызывающему. | warn |
| — (вопрос брифа о каноне канала) | dmg-ui `packages/core/testing/dialog/dialog.ts:29-35`, `ref-table.ts:3-7`, `dialog-channel.ts:16-21` | В JSDoc не описаны допущения учебного канала. (1) У `Dialog` нет очереди сигналов: параллельные `say`/`press` делят `active`/`live`, а проактивная реплика `onChange` может вклиниться между вопросом поля и ответом; сериализовать вызовы должен вызывающий. (2) `RefTable` растёт без предела и держит закрытые `ScreenInstance` в целях ссылок. (3) У `Dialog` и `DialogChannel` нет `close`: подписка живого экрана и `Map` диалогов не освобождаются. Названо только про `DialogDelivery` (Т-6). | warn |
| ERR-06 | dmg-ui `packages/core/testing/dialog/dialog.ts:200`, `:259` | `switch` по `ActionOutcome` и `LocalOutcome` написан без исчерпывающей ветки по умолчанию (`never`). Если в ядре появится новый исход, канал-образец молча ничего не ответит, и пакеты каналов скопируют эту дыру. | warn |
| — (ФР-13, вход Ф6) | dmg-ui `packages/core/testing/dialog/dialog-channel.ts:89-91`, `preview/example-preview.test.ts:33-52` | `DialogRenderer` получить можно только из `DialogChannel` (`DialogReplies` наружу не выходит). Поэтому снимок примера собирает `ExampleApp` во временном каталоге, `UiServer` и канал целиком, хотя рендеру нужны только `DialogViews`. Помощник рендера фактически привязан к серверу, и страничный канал в Ф6 повторит эту схему. | warn |
| TST-08 (перенос без ослабления) | dmg-ui `packages/core/testing/dialog-story.test.ts:232-235` | `readsB` проверяется через `toContain('event:<цепочка>')`. Перечитывание экрана B и чтение уведомления — оба `listAssignedTasks` B с одной цепочкой, так что проверку закроет любое из двух. В прежнем `ui-two-users` было точное `toEqual` и отдельная проверка перечитывания своего экрана по своему событию в логе (`listReads(A)` содержит `event:r-create`). В новом сквозном тесте второго нет совсем. | warn |
| TST-08 | dmg-ui `packages/core/testing/example/example-graph.test.ts:16-24` | Дубль теста `dialog/dialog-graph-provider.test.ts:60-68`: тот же `ArchReport.of(ExampleDialogArch)`, тот же код 0, те же строки. | warn |
| TST-08 | dmg-ui `packages/core/testing/preview/example-preview.test.ts:118-135` | «Нет примера экрана/уведомления — бросок» повторяет правила вызываемого `ScreenPreview` (`src/runtime/screen-preview.test.ts:194`, `:234`): помощник только пробрасывает бросок. | warn |
| TST-09 | dmg-core `src/testing/example/app/todo/task/uc/complete-tasks.uc.test.ts:161-163` | `expect(TASK_BATCH_LIMIT).toBe(10)` — тавтология: значение константы проверяется самой константой. Предел уже проверяют тесты «ровно предел» и «больше предела». | warn |
| — (ФР-11, перечитывание) | dmg-ui `packages/core/testing/example/todo/assigned-tasks.screen.ts:31-34` | «Назначенные мне» показывает статус задачи, но по `completed` не перечитывается: в payload нет исполнителя. На шаге 10 сквозного теста у B живой экран показывает «Сыр» открытой, а во входящих уже лежит «Поручение выполнено». Учебный пример учит перечитыванию, а этот экран устаревает. Нужно либо назвать ограничение, либо не показывать статус. | info |
| — | dmg-core `src/testing/example/todo/task/uc/list-assigned-tasks.uc.ts` (description), dmg-ui `assigned-tasks.screen.ts:14` | Описание «задачи других владельцев» неточно: выборка `findActiveByAssignee` владельца не исключает, и задача, назначенная владельцем самому себе, тоже попадёт. Это вопрос к автору. | info |
| API-01 | dmg-core `src/testing/example/app/todo/task/uc/get-task-assignee.uc.ts:35` | В `execute` UC ветка по состоянию (`assignment ? … : {}`). Это только форма выхода, но решение можно перенести в `view()` или вопрос Ar. | info |
| CODE-04 | dmg-core `src/testing/example/todo/task-completion.dcs.ts:6-11` | `D-15` стоит не в первом предложении JSDoc. Кроме того, JSDoc DCS пересказывает поведение UC («UC регистрирует только при ok»). | info |
| CODE-04 | dmg-ui `checks/core-import-scanner.ts:21-34` | JSDoc `standard()` занимает 14 строк без `@see`. | info |
| — | dmg-ui `testing/example/todo/task-assigned.code.ts:17-27`, `task-completed.code.ts:17-27` | Тела двух классов уведомлений одинаковы, отличается только Def. | info |
| — | dmg-ui `packages/core/testing/dialog/dialog.ts:167` | Если все поля входа необязательны и пропущены, канал шлёт `input: undefined`, а не `{}`. Схема `v.object` такой вход может отвергнуть. Сценария в тестах нет (вопрос). | info |
| — | dmg-ui `packages/core/testing/dialog/dialog.ts:145-147` | На «Нет» подтверждения канал показывает вид `target.instance`, даже если этот экземпляр уже не живой (пользователь успел уйти). | info |
| — | dmg-ui `packages/core/src/runtime/screen-unit.ts:159-164` | Если у Def нет схемы `state`, `exampleFrame` молча игнорирует `example.state`. | info |
| — | dmg-ui `packages/core/testing/dialog-story.test.ts:136-161` | Комментарии шагов идут в порядке 0, 2, 1, 3, а бриф нумерует 1…10. Читать трудно. | info |
| TST-04 | dmg-ui `dialog-story.test.ts:96-110`, `dialog/dialog.test.ts:96-105` | `settle` ждёт по таймеру (`Bun.sleep(2)`, 5 «тихих» тиков). Это риск нестабильности, и проверки «не перечитан» могут пройти ложно, если реплика опоздает больше чем на ~10 мс. | info |
| — | dmg-ui `packages/core/testing/dialog/dialog.test.ts:198` | Слабая проверка `repeated.text.length > 0`: тест не проверяет, что повторно спрошено то же поле и что в тексте есть замечание. | info |
| — | dmg-ui `package.json` (`devDependencies.dmg-core`) | Всё ещё `file:../dmg-core`: K7 ждёт push тега. Установка по тегу до K7 не проверена (это известно, Т-10). | info |
| TST-09 | dmg-ui `packages/core/testing/dmg-core-example.test.ts:82-102` | Тест повторяет `dmg-core` `src/graph/domain/app-graph.test.ts:54` (состав `visible`). Это опора на зависимость, оставлено осознанно, но кандидат в чистку. | info |

#### По существу

1. **Перевод тестов ядра на пример (d4cc701).** Сверил таблицу «Слитые и вынесенные» с удалёнными блоками: `ui-rules` «чистая фикстура» перешла в `example-graph`; восемь тестов зоны `*-code.ts` — в `core-import-scanner.example.test.ts` (те же запреты плюс `dmg-ui/*` и относительный путь в канал); `any` — на локальном Def в `refresh-on` и `screen-def`; `restoreState` из данных — `DoneSelectedCode` с прежним ожиданием. Утраченных сценариев не нашёл. Проверки параметров перенесены со списка на карточку (из-за сканера слов, С-5) и не ослаблены. Ослабление одно — в сквозном (п. 2).
2. **Сквозной `dialog-story.test.ts`.** Критерий 6 закрыт: чтение от имени B по событию, `getTaskAssignee` под `system`, экран B не перечитан событием A (шаг 0), ревизии. Но `ui-two-users` заменён не без потерь: проверка лога стала `toContain` и не отличает перечитывание экрана от чтения уведомления, а перечитывание своего экрана по своему событию в логе больше не проверяется (warn выше).
3. **ФР-11.** Все пункты есть в примере и в тестах по таблице брифа: выбор и `toggle`; `completeSelected` с подтверждением; текстовый вход (`create`, `assign`); варианты из `data.tasks`; `complete` недоступно у выполненной; `page` в адресе; `next`/`prev`; перечитывание по субъекту и параметру; два уведомления (`payload` и `query`); выходы и исходы трёх сторис; `taskList` в двух сторис. Оговорка: «Назначенные мне» не перечитывается по выполнению (info).
4. **`onChange`, `InstanceViews`, `ExampleCheck`.** Сборка вида вынесена без изменения поведения: тело `view()` и сборка `ready` совпадают с прежними, `readOnly` берётся из того же контекста, а ревизия у `local` прежняя, как в брифе. Дублей нет: `ExampleCheck` общий у `ScreenUnit.exampleFrame` и `ScreenPreview.notification`. Скрытое изменение одно: слушатели теперь получают аргумент. Вторая перегрузка — уступка тестам (warn).
5. **Канал как образец.** `replace` правильно снимает слушатель до `close`, а фильтр `this.live === instance` гасит запоздавшие `refreshed`. Хрупко и не описано: нет очереди сигналов `Dialog`; рост `RefTable` и удержание закрытых экземпляров; нет `close` у диалога и канала; `switch` без исчерпывающей ветки; рендерер достаётся только через канал с сервером. Отсев `eventId` описан как неограниченный (Т-6), это ок.

#### dmg-core (учебное приложение)

Проверены DOM-05, DOM-06, DOM-15, DOM-17, API-01, API-03, API-05, MAN-01, MAN-02, MAN-04, MAN-11, MAN-13, ERR-02, ERR-04, D-59, D-103. Нарушений нет, кроме info выше. D-103 соответствует коду: восемь UC, `visible` у шести, `canManageAll`, `TaskCompletionDcs` с допущением D-15, `findActiveByAssignee` с признаком у Ar (D-87). `verified:` обновлён у четырёх документов из `docs:impact`; `policy.md` изменён по тексту, его `verified:` не трогали, и по D-59 это допустимо.

#### Кандидаты в чистку тестов

- Кандидат в чистку тестов: `packages/core/testing/example/example-graph.test.ts:16` — дублирует `dialog-graph-provider.test.ts:60` (отчёт `arch:check` графа примера).
- Кандидат в чистку тестов: `packages/core/testing/preview/example-preview.test.ts:118-135` — дублирует броски `ScreenPreview` (`src/runtime/screen-preview.test.ts:194`, `:234`).
- Кандидат в чистку тестов: `packages/core/testing/dmg-core-example.test.ts:82-102` — дублирует `dmg-core` `app-graph.test.ts:54` (состав `visible`).
- Кандидат в чистку тестов: dmg-core `src/testing/memory-repo.test.ts` — `MemoryTaskRepo` повторяет `TaskRepoFake` (уже в итоге red-тестов среза 1).

Итог: error — 0, warn — 10, info — 14. Фаза принимаема после решения по warn; срочно стоит закрыть 1–2 (связь примера с каналом, дыра сканера) и описать допущения канала в JSDoc.

## Итог доработки по аудиту и ревью (2026-11-16) — `dmg-ui` `7a5f7ab`; `dmg-core` `517415a`, `4d37cab`

Гейт оркестратора: `dmg-ui` `bun run check` — biome 255 файлов, `tsc` чистый, 597 pass, 0 fail, 71 файл (было 593; +7 новых, −3 дубля); граф примера без нарушений, снимки не изменились. `dmg-core` `bun run check` — 2059 pass, 0 fail; `bun run e2e` — `e2e: ok`. Повторное ревью не запускалось: `error` не было.

**`dmg-ui` (автор В), по пунктам решений:**
1. `testing/example/index.ts` — только пример; привязка — `testing/example/dialog/index.ts`; `testing/index.ts` собирает оба. `example-dialog.app.ts` берёт имя канала из `dialog/dialog-channel.const.ts` (канал не грузится). Тесты ядра, которым нужен `ExampleDialogAppDef` (`ui-ids`, `ui-app-def`, `ui-notifier`, `ui-graph-provider`), импортируют его из `example/dialog/example-dialog.app`.
2. Сканер: у зоны «учебный пример» — `forbiddenPaths: [BINDING]`; тесты на импорт `../dialog/…` из файла примера и из `example/index.ts`.
3. `ScreenInstance.onChange(listener: (change: ViewChange) => void)` — одна сигнатура; `json-boundary.test.ts` — `() => resolve()`.
4. JSDoc допущений — `Dialog`, `RefTable`, `DialogChannel`, `DialogIdentity`.
5. `Dialog.unknown(outcome: never)` — исчерпывающая ветка обоих `switch`, бросок.
6. `new DialogRenderer(views)`; `preview/example-preview.test.ts` — без `ExampleApp`, `UiServer`, временного каталога.
7. `dialog-story.test.ts`: чтения B — `toEqual(['request:r-5', 'event:<назначение>', 'event:<назначение>', 'event:<выполнение>'])`; у A чтение `listTasks` с причиной события своей команды `completeTasks` (по `created` чтения в логе нет: список после выхода сторис открывается заново).
8. Удалены дубли: «граф примера на настоящих presents — нарушений нет» из `dialog-graph-provider.test.ts`; блок «ошибка в примере» из `example-preview.test.ts`.
9. Ссылки `choice` и `skip` хранят имя поля; чужой черновик или поле, «Пропустить» на обязательном поле — «Действие сейчас недоступно» и текущий вопрос заново, без исключения. Тесты — новый `dialog/dialog-steps.test.ts` на локальных Def.
10. Свободный текст — основному действию, только если заполняет его первое поле; иначе «Выберите вариант». Тесты — `dialog-steps.test.ts`.
11. `DialogDelivery`: ключ отсева — после успешной доставки; тест — после броска повтор того же `eventId` доставляется.

Не тронуты `info` ревью вне списка: `input: undefined` при всех пропущенных полях, «Нет» на неживом экземпляре, нумерация шагов сюжета.

**`dmg-core` (автор А):** правило `hasTasks` («Набор задач не пуст»), `canManageAll = Rule.allOf(hasTasks, Rule.anyOf({ name: 'canManageAll', … }, ownsAll, Rule.hasRole('admin')))` — на пустом наборе отказ с `rule: 'hasTasks'`, на чужой задаче — `canManageAll`; тест «пустой набор — denied владельцу и администратору»; JSDoc `GetTaskAssigneeUcDef`; тавтология удалена; D-103 — фраза о пустом наборе; `verified: 517415a` у четырёх документов. Тег `v0.6.1` (локальный, не запушен) перенесён с `d2abb90` на `4d37cab`.

## Вход для следующих фаз

**Ф6 (бриф `f6-page-channel.md`):** С-7 и вводные Нурболата (f4); находки автора В о контракте канала (итог среза 4, п. 1–4, 6); `ExampleRenderer` и `ExamplePreview`; второе приложение UI `examplePages`, свой вид узла и правило канала (Т-9); привязка страничного канала — свой вход рядом с `example/dialog/`; зоны сканера по образцу (`allowedPaths`, `forbiddenPaths`).

**Ф7:** обходы С-2 и допущения учебного канала — в гайд «Пакет канала»; `ViewChange`, `ScreenViewOf`, `ScreenPreview`; оракул «нет» против «не твоё» (аудит №1); граница личности канала (аудит №8); реестр долга `dmg-ui`: `InputRejection.text`, `restore` с ревизией у `MAX_SAFE_INTEGER`, кандидаты в чистку тестов; ограничение примера — «Назначенные мне» не перечитывается по `completed`; номера решений `D-UI-<n>` для С-1…С-4 этой фазы.

**Хвост закрыт (2026-11-16):** Нурболат подтвердил push повторно (`q_rainlgo0it`); `main` и тег `v0.6.1` (`4d37cab`) запушены в `recode-ak/dmg-core`; K7 — `dmg-ui` `c2cd994` (`devDependencies.dmg-core` → `#v0.6.1`), `bun run check` — 597 pass, 0 fail. Открытых вопросов фазы нет.

**С-5 — (а), ответ Нурболата** (herald `q_3kmgx5ibzp`, 2026-11-16): сканер слов не меняется, обход автора остаётся.

**Push `dmg-core` `v0.6.1`:** Нурболат ответил «пушить» (`q_92phq9zjf9`) до правок по аудиту; события ответов herald в сессию не дошли — ответ прочитан из состояния вопроса. Тег с тех пор перенесён на `4d37cab`, поэтому push переспрошен.

**Граница фаз** (`q_oldii6ktdb`): ответ Нурболата — закрыть хвост фазы и сообщить о готовности к сбросу; Фаза 6 начинается в новой сессии.
