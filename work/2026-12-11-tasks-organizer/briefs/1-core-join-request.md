# Бриф Ф1: ядро задач и заявка в группу насквозь

> Процесс — `docs/product/processes/shared/design.md`, «Бриф фазы». План — [../plan.md](../plan.md), задачи — [../tasks.md](../tasks.md), раздел «Ф1». Формат — штурм, комната новая. Шляпы: tech-lead домена и прикладного слоя, tech-lead UI и канала, test-designer обоих слоёв, data-keeper, security-auditor.
>
> **Бриф — заказ исполнителям двух комнат, spec они не читают.** Не согласны — возврат tech-lead'у своего слоя.

## 1. Цель и режим

**Что заработает.** Человек подал заявку в группу студентов. У каждого организатора школы появляется дело в «📋 Мои задачи»: кнопка с числом в главном меню и команда `/tasks`. Дела идут карточками по одной, давние первыми. Организатор принимает или отклоняет заявку прямо на карточке. После этого на месте решённой встаёт следующая карточка со строкой итога. Решённое дело уходит у всех организаторов, где бы его ни решили: на карточке или на экране заявки по ссылке уведомления.

**Истории:** «вниз» US-1, US-2, US-4; «вверх» US-1, US-4, US-5. **Критерии фазы:** К-1, К-3 (заявки), К-4, К-4а (заявки), К-5, К-6, К-9.

**Режим — новое поведение.** Одно исключение: тексты подтверждения экрана «Заявка в группу студентов» выносятся в общие константы. Это рефакторинг, поведение сохраняется (раздел 6).

**Две комнаты.**

| Комната | Что делает | Ритм, модель (план) |
|---|---|---|
| 1 — домен и бэк | модуль `task` (домен, `backend/task`, сборка), две реакции потоков по заявке, тест сборки | домен «по одному», Opus |
| 2 — UI и канал | UI-модуль `tasks` (описание, `logic`, `chat`), правка `home`, общие тексты `streams`, точка входа `/tasks`, сквозной тест бота | «по одному», Sonnet по образцу |

**Что комната 1 передаёт комнате 2 (точка передачи А):** записаны и проходят `tsc` Def-ы контракта, указанные в разделе 5.1, и константы из раздела 5.3: `@u7-scl/domain/task/contract` (`TaskModuleDef`, `ListMyTasksUcDef` с формой выхода), `STREAM_TASK_KINDS`, `StreamTaskRefs`; `TaskModuleDef` подключён в `OpenSchoolAppDef`. После этого комната 2 может начинать. Ей не нужна реализация домена до своего последнего шага, сквозного теста бота (случай U-19): к нему комната 1 должна быть закрыта гейтом.

## 2. Границы

**Трогаем:**

| Узел | Состояние сейчас | Что с ним |
|---|---|---|
| модуль `open-school/task` | нет | новый: агрегат `task`, UC `openTasks`, `closeTasks`, `listMyTasks` |
| `open-school/stream` (`StreamModuleDef`) | [docs/state/open-school/stream/index.md](../../../docs/state/open-school/stream/index.md) | `dependsOn` += `TaskModuleDef`; две новые ER; константы видов задач в контракте |
| события `joinRequested`, `joinApproved`, `joinDeclined` | [events.md](../../../docs/state/open-school/stream/events.md) | как есть; на них подписываются новые ER |
| `approveJoinRequest`, `declineJoinRequest`, `getGroupJoinRequest` | [approveJoinRequest](../../../docs/state/open-school/stream/approveJoinRequest.md), [declineJoinRequest](../../../docs/state/open-school/stream/declineJoinRequest.md), [getGroupJoinRequest](../../../docs/state/open-school/stream/getGroupJoinRequest.md) | как есть; вызываются ещё и с карточки |
| `open-school/user/getUsersByIds` | `bunx dmg-core show getUsersByIds` | как есть: имя и ник на карточке |
| UI `openSchoolUi/tasks` | нет | новый UI-модуль: сторис `viewMyTasks`, экран `myTasks` |
| UI `openSchoolUi/home/homeMenu`, `openMenu` | [homeMenu](../../../docs/state/openSchoolUi/home/homeMenu.md), [openMenu](../../../docs/state/openSchoolUi/home/openMenu.md) | действие `tasks` с числом; `leads` += `viewMyTasks` |
| UI `openSchoolUi/streams/groupRequest` | [groupRequest](../../../docs/state/openSchoolUi/streams/groupRequest.md) | только тексты подтверждения уходят в общую константу; поведение сохраняется |
| приложение UI `openSchoolBot` | `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` | сторис, вход `tasks`, точка входа `/tasks`, реестры |
| сборка `U7App` | `runners/assembly/src/u7-app.ts`, `data-layout.ts` | фабрика модуля `task`, файл `task/tasks.json` |

**Вне фазы:**

- участники без основания: `keep`, `keptAt`, `outsiderKept`, `keepOutsider`, вид `stream.groupOutsider`, действие «Оставить» — это Ф2. Константа вида `groupOutsider` в Ф1 **не заводится**;
- `syncTasks`, `findPendingRequests()`, задание сверки — Ф3. Значит, в Ф1 заявки, которые ждали до фазы, задач не получают;
- уведомления о заявке и экраны решения — без изменений (К-9);
- события модуля задач не заводятся;
- web и агент.

## 3. Было → станет

| Шаг организатора | Было | Станет |
|---|---|---|
| Узнать о заявке | уведомление «Заявка в группу студентов» со ссылкой | то же; кроме того, дело в «Моих задачах» каждого организатора |
| Вернуться к делу | искать сообщение в переписке | меню → «📋 Мои задачи (N)» или `/tasks` |
| Решить | ссылка → экран заявки → «✅ Принять» / «❌ Отклонить» | карточка → «✅ Принять заявку» / «❌ Отклонить заявку» (то же подтверждение) → на месте карточки следующая со строкой итога |
| Решил другой | узнать нельзя | дело ушло у всех; нажатие на устаревшей карточке даёт «Это дело уже решено», и карточка перечитывается |
| Всё разобрано | не видно | «Ничего не ждёт…», кнопки в меню нет |

**Устройство.** Потоки сообщают модулю задач нейтральными командами из своих реакций: `joinRequested` → `openTasks`, `joinApproved` / `joinDeclined` → `closeTasks`. Модуль задач хранит конверт: вид, исполнитель, ключ, идентификаторы владельца, статус, время. Карточку вида собирает UI-модуль `tasks`. Он читает `listMyTasks`, по виду дочитывает владельца (`getGroupJoinRequest`, `getUsersByIds`) и вызывает UC потоков. Права, правила и отказы остаются у потоков.

## 4. Что уже есть

| Берём | Где | Как |
|---|---|---|
| Образец агрегата, Def, репозитория, фейка, DCS и тестов | `node_modules/dmg-core/src/testing/example/platform/domain/todo/`, `.../backend/todo/` | агрегат `task` по образцу; «Мои» — по `list-assigned-tasks.uc.ts`; набор — по `task-completion.dcs.ts` |
| Агрегат без событий | `platform/domain/src/stream/stream-numerator/stream-numerator.ar.ts` (`events: {}`) | так же: у `task` событий, ошибок и Policy нет |
| UC «моё» с субъектом `Identified`, Policy `allowAll` | `platform/domain/src/wish/wish/uc/list-user-wishes.uc.ts`, `backend/wish/src/wish/uc/list-user-wishes.uc.ts` | `listMyTasks` — так же |
| Пакет бэка, модуль, smoke, JSON-репозиторий | `backend/wish/src/wish.module.ts`, `wish.module.test.ts`, `infra/wish.json-repo.ts`, `infra/wish.json-repo.test.ts` | `backend/task` — по ним |
| ER вызывает UC другого модуля через `this.call`, тест со `StubFacade` и повтором | `backend/wish/src/wish/er/invite-wishers.er.ts`, `invite-wishers.er.test.ts` | две ER потоков |
| Организаторы школы | `this.resolve.school.organizerIds()` (`backend/stream/src/group-participant/uc/list-school-organizers.uc.ts`) | исполнители задач в ER |
| Тест сборки «событие → ER другого модуля» | `runners/assembly/tests/u7-app.test.ts`, describe «события потока и анкет доходят до ER DMG-модуля wish» | случай D-17 |
| Экран заявки: решение, `catches`, «Профиль», загрузка подавшего | `platform/ui/src/streams/decide-group-join/group-request.screen.ts`, `frontend/streams/logic/src/decide-group-join/group-request.scode.ts` (+ `.test.ts`), `frontend/streams/chat/src/decide-group-join/group-request.view.ts` | карточка повторяет его приёмы |
| Карточка по одной с листанием | `platform/ui/src/streams/view-stream-students/student-card.screen.ts` (`prev`, `next`, `place`), `.../student-card.view.ts` (`ViewRows.join('pages', ['prev','next'])`) | листание и ряды кнопок |
| Номер страницы недоверенный, фактический — в данных | `platform/ui/src/streams/decide-enrollment-request/enrollment-requests.screen.ts` (`params.page`, `data.page`) | `page` экрана |
| Число в подписи кнопки | `frontend/streams/chat/src/view-stream/stream-card.view.ts` (строки 31–40: `«📨 Заявки (N)»`) | «📋 Мои задачи (N)» в меню |
| Кнопка по признаку из данных, отказ чтения прячет кнопку | `frontend/home/logic/src/open-menu/home-menu.scode.ts` (`study` по `hasStudy`) | `tasks` по числу дел |
| Возврат в главное меню | `platform/ui/src/school/explore-school/school-hub.screen.ts` (действие и выход `mainMenu`), `explore-school.story.ts` (исход `after: 'home'`) | `mainMenu` карточки |
| Точка входа-команда | `runners/u7-bot/src/ui/open-school-bot.const.ts` (`{ entry: 'study', via: 'menu', key: 'study' }`), `entries.study` в `open-school-bot.ui-app.ts` | `tasks` |
| Помощники фронта | `@u7-scl/fe-app`: `ProfilePerson.of`, `Visible.when`, `CardGuard` | в коде экрана |
| Ник-ссылка | `@u7-scl/fe-profile-chat/public` → `ContactLinks` | расширяется методом для ника в скобках (раздел 5.6) |
| Сквозной тест заявки | `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts`, describe «заявки на вход (BotWorld)», мир `GROUP_WORLD` | случай U-19 |

**Не создаём заново:** экран заявки, правила решения, получателей-организаторов, уведомление о заявке, кирпич ника, помощники `fe-app`.

## 5. Контракты

Кода нет — только имена и формы. Генератор: `bun run gen <вид> … --write` (то же, что `bunx dmg-core gen`). Без `--write` — пробный прогон. Маркеров в `runners/assembly/src/u7-app.ts`, наборе UI и сборках оболочки нет: генератор печатает «Вставь вручную» / «Подключи …», это делается руками.

### 5.1. Домен `task` — комната 1

**Команды:**

```
bun run gen module task --write                # домен, backend/task, @u7-scl/be-task, AppDef; bun install
bun run gen aggregate task.task --write        # state, Ar, repo, фейк, json-repo; лишнее — ниже
bun run gen uc task.task open-tasks --write
bun run gen uc task.task close-tasks --write
bun run gen uc task.task list-my-tasks --write
bun run gen dcs task task-opening --write
bun run gen dqs task my-tasks --write
```

После `gen aggregate` удалить заготовки `task.events.ts`, `task.errors.ts`, `task.policy.ts` (+ тест) — по образцу `stream-numerator`. В `TaskArDef`: `events: {}`, ошибок нет.

**Файлы** (`platform/domain/src/task/`): `task.module.ts` (`TaskModuleDef`, `dependsOn: []`), `contract.ts`, `index.ts`, `task/task.state.ts`, `task/task.ar.ts`, `task/task.types.ts` (вход `open`), `task/uc/{open-tasks,close-tasks,list-my-tasks}.uc.ts`, `task-opening.dcs.ts` (+ `.types.ts`), `my-tasks.dqs.ts` (+ `.types.ts`).

**State** (`TaskState`):

- `...BaseEntityFields` — `createdAt` и есть момент открытия, отдельного `openedAt` в state нет;
- `kind` — строка `<модуль>.<имя>`; схема проверяет форму регуляркой;
- `executorId` — `F.uuid`;
- `key` — строка, ключ дела у владельца;
- `refs` — `v.record(v.string(), v.string())`, идентификаторы владельца;
- `status` — `open` | `closed`;
- `outcome?` — `done` | `declined` | `expired` | `cancelled`, только у закрытой;
- `closedAt?`.

**Ar** (`TaskAr`):

- `static open({ uuid, kind, key, refs, executorId }, at)` — новая открытая задача;
- `refresh(refs)` — у открытой заменить `refs`, `createdAt` не трогать (Р-1: возраст дела — от первого появления). У закрытой — без изменений (Р-2);
- `close(outcome, at)` — открытая → `closed`, `outcome`, `closedAt`. У закрытой — без изменений и без отказа (Р-3);
- вопросы: `isOpen()`, `isFor(kind, key)`, `isOpenedBefore(other)` (по `createdAt`, при равенстве — по `uuid`), геттер `executorId`;
- `view()` — для выхода `listMyTasks`.

**DCS `TaskOpeningDcs`** (`task-opening.dcs.ts`): вход — открытые задачи этого вида и ключа, `refs`, `executorIds`. Результат — `{ opened: TaskAr[], refreshed: TaskAr[] }`. На каждого исполнителя без открытой задачи — `TaskAr.open`, на каждого с открытой — `refresh`. Повтор исполнителя во входе даёт одну задачу. Id новых задач даёт вызывающий: фабрика `() => string`, в UC — `crypto.randomUUID`.

**DQS `MyTasksDqs`** (`my-tasks.dqs.ts`): открытые задачи исполнителя и запрошенная страница → `{ total, page, task? }`. Порядок — давние первыми (`isOpenedBefore`). Страница за краем даёт последнюю, задач нет — `page: 0` без `task`. Страница в репозиторий не уходит: выборка без порядка, порядок — правило домена (D-87).

**UC:**

| Def | Тип, `callers`, `policy` | Вход | Выход | Что делает |
|---|---|---|---|---|
| `OpenTasksUcDef` (`openTasks`) | command, `['system']`, `allowAll` | `{ kind, key, refs, executorIds: uuid[] }` | `{}` | `findOpenByKey` → `TaskOpeningDcs` → регистрация в UoW |
| `CloseTasksUcDef` (`closeTasks`) | command, `['system']`, `allowAll` | `{ kind, key, outcome }` | `{}` | `findOpenByKey` → `close` у каждой; открытых нет — ничего не пишется |
| `ListMyTasksUcDef` (`listMyTasks`) | query, `['user']`, `visible: true`, `allowAll` | `{ page?: int ≥ 0 }` | `{ total: int ≥ 0, page: int ≥ 0, task?: { taskId, kind, key, refs, openedAt } }` | исполнитель — субъект (`this.subject(caller).uuid`, тип `Identified`); `findOpenByExecutor` → `MyTasksDqs`. `openedAt` — `createdAt` задачи |

Гость без учётной записи (`GuestCaller`) отсекается `callers: ['user']`, своей Policy нет. У всех трёх `errors: []`.

**`contract.ts` экспортирует:** `TaskModuleDef`, `OpenTasksUcDef`, `CloseTasksUcDef`, `ListMyTasksUcDef`, тип выхода `listMyTasks` и схему `TaskOutcome`. У каждого экспорта — комментарий «Кто / Зачем», как в `wish/contract.ts`. `TaskAr` наружу не отдаётся.

### 5.2. Прикладной слой и сборка — комната 1

- **Пакет** `backend/task` (`@u7-scl/be-task`). `package.json` — по образцу `backend/wish`: `scripts` `lint`, `tslint`, `format`, `check`; зависимости — ровно импортируемые (ARC-14). `src/index.ts` экспортирует `createTaskModule`, `type TaskDeps`, `TaskJsonRepo`, `type TaskRepo`.
- **`TaskDeps`** = `ModuleDeps & { tasks: TaskRepo }`. Субъект модуля — `Identified`.
- **Порт** `task/task.repo.ts`: `TaskRepo = Repository<TaskAr> & { findOpenByKey(kind, key): Promise<TaskAr[]>; findOpenByExecutor(executorId): Promise<TaskAr[]> }`. Сужение — по ключам записи, признак «открыта» — `isOpen()` (D-87). Фейк — `task.repo.fake.ts`, JSON — `infra/task.json-repo.ts`.
- **Сборка** `runners/assembly/src/u7-app.ts` — фабрика `{ def: TaskModuleDef, create: (deps) => createTaskModule({ ...deps, tasks: repos.tasks }) }`, репозиторий `new TaskJsonRepo(`${dbDir}/${DATA_FILES.task}`)`. Порядок фабрик неважен: `ApiApp` сам сортирует по `dependsOn`.
- **`data-layout.ts`:** `DATA_FILES.task = 'task/tasks.json'`, `DATA_MODULES` += `TaskModuleDef`.

### 5.3. Потоки — комната 1

- **`platform/domain/src/stream/stream-tasks.const.ts`:**
  - `STREAM_TASK_KINDS = { groupJoinRequest: 'stream.groupJoinRequest' } as const` — в Ф1 только этот вид;
  - `StreamTaskRefs = { groupJoinRequest: v.object({ participantId: F.uuid('участника группы'), userId: F.uuid('подавшего заявку') }) }`.

  Оба экспортируются из `stream/contract.ts`: UI разбирает по ним `refs`.
- **`StreamModuleDef`:** `dependsOn` += `TaskModuleDef`, `reactions` += две ER ниже.
- **Две ER вместо одной `track-join-request-tasks` из плана** — без ветвления по имени события в реализации (API-01). Обе лежат в папке агрегата `group-participant`. `touches: []`: `arch:check` принимает файл ER без агрегата в папке любого агрегата.

| Def | Генератор | `on` | `calls` | Что вызывает |
|---|---|---|---|---|
| `OpenJoinRequestTasksErDef` (`openJoinRequestTasks`) | `bun run gen er stream.group-participant open-join-request-tasks --write` | `joinRequested` | `[OpenTasksUcDef]` | `openTasks({ kind: STREAM_TASK_KINDS.groupJoinRequest, key: participantId, refs: { participantId, userId }, executorIds: school.organizerIds() })` |
| `CloseJoinRequestTasksErDef` (`closeJoinRequestTasks`) | `bun run gen er stream.group-participant close-join-request-tasks --write` | `joinApproved`, `joinDeclined` | `[CloseTasksUcDef]` | `closeTasks({ kind: …groupJoinRequest, key: participantId, outcome: 'done' })` |

После генератора в Def выставить `touches: []`, `emits: []`. Отказ UC задач — ответ ER (`err`) и запись в лог. Чинит его сверка Ф3.

### 5.4. Описание UI `tasks` — комната 2

**Команды** (после точки передачи А):

```
bun run gen ui-module tasks runners/u7-bot --write       # затем bun install
bun run gen story tasks view-my-tasks my-tasks --write
```

Генератор создаёт `platform/ui/src/tasks/tasks.ui-module.ts` (`TasksUiModuleDef`), `view-my-tasks/view-my-tasks.story.ts`, `view-my-tasks/my-tasks.screen.ts`, `frontend/tasks/logic/src/{tasks-codes.ts, view-my-tasks/my-tasks.scode.ts}`, `frontend/tasks/chat/src/{tasks-chat.views.ts, view-my-tasks/my-tasks.view.ts}`, пакеты `@u7-scl/fe-tasks`, `@u7-scl/fe-tasks-chat`. Руками: `scripts` в `package.json` пакетов — по образцу `frontend/school/*`; `TasksUiModuleDef` — в `modules` набора `open-school-ui.set.ts`.

**Сторис `ViewMyTasksStoryDef`** (`viewMyTasks`):

- `callers: ['user']`, `start: MyTasksScreenDef`;
- `leads: [ViewProfileStoryDef]` — переход «Профиль»;
- исход `mainMenu`: `exits: [MyTasksScreenDef.exits.mainMenu]`, `after: 'home'`;
- `label` «Мои задачи»; `goal` «чтобы решить дела, которые ждут меня».

**Экран `MyTasksScreenDef`** (`myTasks`, `label: '📋 Мои задачи'`):

- **`params`** (`v.strictObject`, все поля недоверенные):
  - `page?` — int ≥ 0, номер карточки с нуля;
  - `decided?` — `F.uuid('участника дела, решённого последним нажатием')`;
  - `alreadyDecided?` — boolean: решение отказало «уже решено».
- **`reads`:** `[ListMyTasksUcDef, GetGroupJoinRequestUcDef, GetUsersByIdsUcDef]`.
- **`data`:**
  - `total` — int ≥ 0;
  - `page` — int ≥ 0, фактический;
  - `card?` — `v.variant('kind', …)`:
    - `{ kind: 'groupJoinRequest', participantId, userId, person?: PersonVo, requestedAt?: timestamp, waitingDays: int ≥ 0 }`;
    - `{ kind: 'other', waitingDays }` — вид, который UI не знает, или `refs` не по схеме;
  - `decided?` — `{ outcome: 'approved' | 'declined', person?: PersonVo, already: boolean }`, строка итога.

  Схемы и тексты, общие с экраном заявки, — из `streams/shared/student-group-data.ts`.
- **`actions`:**

| Имя | Подпись | Вид | Примечание |
|---|---|---|---|
| `approve` | `✅ Принять заявку` | `uc: ApproveJoinRequestUcDef` | `primary` |
| `decline` | `❌ Отклонить заявку` | `uc: DeclineJoinRequestUcDef`, `confirm: GROUP_REQUEST_CONFIRM.decline` | общий текст, раздел 5.5 |
| `profile` | `👤 Профиль` | `to: ProfileScreenDef` | |
| `prev` | `◀️ Пред.` | `to: MyTasksScreenDef` | |
| `next` | `След. ▶️` | `to: MyTasksScreenDef` | |
| `mainMenu` | `↩️ Главное меню` | выход `mainMenu` | как у `schoolHub` |

- **`catches`:** `GroupParticipantErrors.REQUEST_NOT_PENDING`, `GroupParticipantErrors.NOT_FOUND`. Оба объявлены у UC действий (UI-15).
- **`examples`** — для снимков и лимитов CH-01. Тексты — образцы spec, раздел 5.7:
  - `request` — 1 из 3, имя и ник, ждёт 3 дн.;
  - `noNick`;
  - `noProfile` — «Без имени»;
  - `today` — ждёт с сегодня;
  - `noMoment` — подача не прочитана;
  - `approvedNext` — строка итога и следующая карточка;
  - `declinedLast` — строка итога и пусто;
  - `already` — «уже решено» и следующая;
  - `empty`;
  - `other`;
  - `long` — длинные имя и ник, `LONG_STUDENT_NAME`, `LONG_NICK`.

### 5.5. Правки `streams`, `home`, оболочки — комната 2

- **`platform/ui/src/streams/shared/student-group-data.ts`** += `GROUP_REQUEST_CONFIRM = { decline: { label: 'Отклонить заявку?', description: 'Человек не попадёт в группу студентов, и бот ему ничего не напишет.' } } as const`. Экран `groupRequest` берёт `confirm` отсюда: текст тот же, снимок не меняется. Тексты исключения и «Оставить» — в Ф2.
- **`HomeMenuScreenDef`:**
  - `reads` += `ListMyTasksUcDef`;
  - `data` += `tasksCount?` — int ≥ 1: «открытых дел; нет или чтение отказало — поля нет»;
  - действие `tasks: { label: '📋 Мои задачи', to: MyTasksScreenDef }` — после `study`, до `mentoring`;
  - пример `organizer` с `tasksCount: 3`.
- **`HomeMenuScreenCode`:**
  - `load` читает `listMyTasks({})`; `total > 0` → `tasksCount`;
  - доступность `tasks` — `Visible.when(data.tasksCount !== undefined)`;
  - `done` → `MyTasksScreenDef.at({})`.
- **`HomeMenuView`:** подпись `tasks` с числом — `«📋 Мои задачи (N)»`, приём `stream-card.view.ts`. Ряд — раскладка канала по умолчанию.
- **`OpenMenuStoryDef.leads`** += `ViewMyTasksStoryDef`.
- **Оболочка** `runners/u7-bot/src/ui/`:
  - `open-school-bot.ui-app.ts` — `stories` += `ViewMyTasksStoryDef`; `entries.tasks = { label: 'Мои задачи', description: 'Мои задачи — дела, которые ждут моего решения: кнопка меню и команда `/tasks`.', address: MyTasksScreenDef.at({}) }`;
  - `open-school-bot.const.ts` — `OPEN_SCHOOL_BOT_ENTRY_POINTS` += `{ entry: 'tasks', via: 'menu', key: 'tasks' }`; поправить комментарий над массивом;
  - `open-school-bot-codes.ts`, `open-school-bot-views.ts` — `tasksCodes()`, `tasksChatViews` в `of` и `ofSet`.

### 5.6. Код и вид экрана `myTasks` — комната 2

**`MyTasksScreenCode`** (`frontend/tasks/logic/src/view-my-tasks/my-tasks.scode.ts`). Конструктор `(now: () => number = Date.now)`, как у `TimeZoneScreenCode` профиля.

`load`:

1. `listMyTasks({ page: params.page ?? 0 })`. Отказ → `err`.
2. Задача вида `STREAM_TASK_KINDS.groupJoinRequest` и `refs` по `StreamTaskRefs.groupJoinRequest` → `card.kind = 'groupJoinRequest'`. Иначе — `'other'`.
3. У карточки заявки — `getGroupJoinRequest({ participantId })` → `requestedAt`. Отказ — без него.
4. При `params.decided` — `getGroupJoinRequest({ participantId: decided })`. Статус `approved` / `declined` → `data.decided` с `already = params.alreadyDecided === true`. `pending` или отказ — строки итога нет.
5. Одно `getUsersByIds` на подавшего карточки и подавшего решённой заявки → `ProfilePerson.of`. Отказ или нет профиля — без `person`.
6. `waitingDays` — календарные дни от `requestedAt` (нет — от `openedAt`) до `now()` в зоне `context.timeZone` (`LocalZone.dayOf`).

Шаги действий:

| Действие | `command` | `done` | `caught` |
|---|---|---|---|
| `approve`, `decline` | `{ participantId: card.participantId }` | `MyTasksScreenDef.at({ page: data.page, decided: participantId })` | `MyTasksScreenDef.at({ page: data.page, decided: participantId, alreadyDecided: true })` |
| `prev` | — | `at({ page: page − 1 })` | — |
| `next` | — | `at({ page: page + 1 })` | — |
| `profile` | — | `ProfileScreenDef.at({ userId: card.userId })` | — |
| `mainMenu` | — | выход `mainMenu` | — |

Доступность:

- `approve`, `decline` — только карточка `groupJoinRequest`;
- `profile` — есть `person`;
- `prev` — `page > 0`;
- `next` — `page < total − 1`.

Мёртвых веток не писать: страницу сужает домен, отказы — `catches`.

**`MyTasksView`** (`frontend/tasks/chat/src/view-my-tasks/my-tasks.view.ts`):

- текст — раздел 5.7;
- ряды — `ViewRows.of(kit.options).join('decide', ['approve', 'decline']).join('pages', ['prev', 'next'])`;
- дата «8 дек.» — новый метод kernel `LocalZone.formatShortDate(at)` (`platform/kernel/src/local-zone.ts`, `Intl` `ru-RU` `{ day: 'numeric', month: 'short' }`);
- ник в скобках ссылкой — новый метод кирпича `ContactLinks.appendNickInline(text)` (`frontend/profile/chat/src/shared/contact-links.ts`): « (@ник)» ссылкой, ник недопустимого вида — ничего. Адрес строится только в кирпиче.

### 5.7. Образцы текстов (из spec, SC-1, SC-2)

Карточка заявки:

```
📋 Мои задачи · 1 из 3

🙋 Заявка в группу студентов
Алия Студентова (@aliya_s) просится в группу студентов школы.
Ждёт 3 дн. — с 8 дек.

[✅ Принять заявку] [❌ Отклонить заявку]
[👤 Профиль]
[◀️ Пред.] [След. ▶️]
[↩️ Главное меню]
```

Ветки текста карточки:

- без ника — без скобок;
- без профиля — «Без имени просится в группу студентов школы.»;
- ждёт меньше суток — «Ждёт с сегодня.»;
- подача не прочитана — «Ждёт 3 дн.» без «— с …»;
- «Ждёт» — без слов «просрочено» и цвета тревоги.

Строка итога — первым абзацем над карточкой или над пустым списком:

- `✅ Заявка принята: Алия Студентова в группе студентов.`
- `❌ Заявка отклонена: Алия Студентова.`
- `ℹ️ Это дело уже решено: заявка принята.` / `ℹ️ Это дело уже решено: заявка отклонена.`

Без профиля вместо имени — «Без имени».

Подтверждение «Отклонить» (общее с экраном заявки):

```
Отклонить заявку?
Человек не попадёт в группу студентов, и бот ему ничего не напишет.
```

Пусто:

```
📋 Мои задачи
Ничего не ждёт твоего решения. Новое дело придёт сообщением и появится здесь.

[↩️ Главное меню]
```

Неизвестный вид: «📋 Мои задачи · k из N», затем «Дело без карточки: реши его по сообщению-уведомлению. Ждёт N дн.».

Меню организатора с делами (остальное меню — как есть):

```
👋 Привет, Бахыт!
…
[🏫 Школа] [📖 Курсы] [📋 Мои задачи (3)] [🛠️ Менторинг] [👤 Профиль] [❓ Помощь]
```

Ряды задаёт канал. У человека без дел меню не меняется.

### 5.8. Контракты между комнатами и слоями

| Обещает | Кому | Что |
|---|---|---|
| домен `task` | UI `tasks`, `home` | `listMyTasks` — форма раздела 5.1; одна задача на страницу, давние первыми, страница за краем — последняя |
| домен `stream` | UI `tasks` | `STREAM_TASK_KINDS.groupJoinRequest`, `StreamTaskRefs.groupJoinRequest`; `approveJoinRequest` / `declineJoinRequest` / `getGroupJoinRequest` — как для `groupRequest` |
| UI `streams` | UI `tasks` | `GROUP_REQUEST_CONFIRM` в `student-group-data.ts` |
| `profile` (канал `chat`) | `tasks` (канал `chat`) | `ContactLinks.appendNickInline` через `public.ts` |
| kernel | каналы | `LocalZone.formatShortDate` |

## 6. Сохраняемое поведение

- **Экран «Заявка в группу студентов»:** тексты, подтверждение, `catches`, снимки примеров `groupRequest` — без изменений. Проверка — diff снимка `open-school-bot.preview.test.ts.snap` по `groupRequest` пуст.
- **Уведомление `groupJoinRequest`, правила `approve` / `decline`, гонка двух организаторов (`REQUEST_NOT_PENDING`)** — не трогаются. Существующие тесты (`streams-group.e2e.test.ts`, тесты UC заявки) зелёные без правок.

## 7. Случаи

Порядок — от очевидного к неочевидному. Уровни — по пирамидам `node_modules/dmg-core/docs/reference/testing.md` §3 и `node_modules/dmg-ui/docs/reference/testing.md` §2.

### Комната 1 — домен, прикладной слой, сборка

| # | Случай | Уровень, файл | Критерий |
|---|---|---|---|
| D-1 | `open`: открытая задача с видом, ключом, `refs`, исполнителем, `createdAt` | Ar, `task.ar.test.ts` | К-1 |
| D-2 | `close(done)`: `closed`, `outcome`, `closedAt` | Ar | К-3 |
| D-3 | повторный `close` у закрытой — без изменений (Р-3) | Ar | К-3 |
| D-4 | `refresh` у открытой — новые `refs`, `createdAt` прежний (Р-1) | Ar | К-4 |
| D-5 | `refresh` у закрытой — без изменений (Р-2) | Ar | — |
| D-6 | DCS: открытых нет → по задаче на каждого исполнителя | DCS, `task-opening.dcs.test.ts` | К-1 |
| D-7 | DCS: у исполнителя открытая есть → обновлена, новой нет (Р-1) | DCS | К-1 |
| D-8 | DCS: исполнитель повторён во входе → одна задача; исполнителей нет → ничего | DCS | — |
| D-9 | DQS: давние первыми (равный момент — по `uuid`); страница за краем — последняя; пусто — `total 0, page 0` без задачи | DQS, `my-tasks.dqs.test.ts` | К-4, К-5 |
| D-10 | Репозиторий: `RepoContract`; `findOpenByKey` без чужого вида, ключа и закрытых; `findOpenByExecutor` без чужих и закрытых — сценарии `queries` на JSON и на фейке. Закрытая не попадает в выборку, поэтому повторная заявка после отказа заводит новую задачу (Р-2) | репозиторий, `infra/task.json-repo.test.ts` | К-1 |
| D-11 | `openTasks`: созданные и обновлённые записаны в UoW, выход `{}` — один сценарий, ветки — у DCS | UC, фейк | К-1 |
| D-12 | `closeTasks`: закрыты задачи вида и ключа у всех исполнителей; открытых нет — ничего не записано | UC | К-3 |
| D-13 | `listMyTasks`: исполнитель — субъект; задачи другого исполнителя не видны (Р-5) | UC | К-4 |
| D-14 | Модуль: `openTasks` и `listMyTasks` через `dispatch` на настоящем файле во временном каталоге | smoke, `backend/task/src/task.module.test.ts` | — |
| D-15 | ER открытия: `joinRequested` → `openTasks` с видом, ключом, `refs`, исполнителями-организаторами, вызывающий — система; отказ UC задач → `err` и запись в лог; повтор события — `expectIdempotentReaction` | ER, `StubFacade<typeof TaskModuleDef>` | К-1 |
| D-16 | ER закрытия: `joinApproved` и `joinDeclined` → `closeTasks(done)` по участнику; отказ → `err` и лог | ER | К-3 |
| D-17 | Сборка: двое организаторов (`ports.school.organizers`). Заявка без основания → `listMyTasks` у обоих `total 1`. Организатор А принял (`approveJoinRequest`) → у Б `total 0` | сборка, `runners/assembly/tests/u7-app.test.ts` | К-1, К-3 |
| D-18 | Раскладка данных: `task` покрыт `DATA_FILES`, файл в подкаталоге под бэкапом | уже есть: `data-layout.test.ts` краснеет сам до правки | — |

**Не проверяем повторно:** состав модуля, `callers`, `dependsOn`, `touches` / `calls` (держат снимок `docs/state` и `arch:check`); отказ гостя (фреймворк по `callers`); порядок и пустой список в UC (держит DQS); ветки открытия в ER (держит DCS).

### Комната 2 — UI и канал

| # | Случай | Уровень, файл | Критерий |
|---|---|---|---|
| U-1 | Открытие: карточка заявки — `total`, `page`, `person`, `requestedAt`, `waitingDays`; одно чтение `getUsersByIds` | код экрана, `my-tasks.scode.test.ts` на `RuntimeKit` | К-4 |
| U-2 | Дел нет → без `card` | код экрана | К-5 |
| U-3 | Номер за краем → `data.page` из ответа домена | код экрана (одна строка: сужение держит D-9) | К-4 |
| U-4 | Профиля нет или чтение имени отказало → карточка без `person` | код экрана | К-4 |
| U-5 | Подача не прочитана → без `requestedAt`, дни — от `openedAt` | код экрана | К-4 |
| U-6 | Дни по зоне: подача в 23:30 по Уральску, сейчас 08:00 следующего дня → 1; та же подача, но в UTC — 0 | код экрана, `now` и `context.timeZone` заданы | К-4 |
| U-7 | «Принять»: вход UC `{ participantId }` из `refs`, переход — та же страница с `decided` | код экрана (`ucs.calls`) | К-4, К-4а |
| U-8 | «Отклонить»: `kind: 'confirm'`, UC не вызван; после подтверждения — вход UC и переход с `decided` | код экрана | К-4а |
| U-9 | Отказ `REQUEST_NOT_PENDING` и `NOT_FOUND` → переход с `decided` и `alreadyDecided` (таблица на два кода) | код экрана | К-4а |
| U-10 | `decided`: заявка принята / отклонена → `data.decided` с исходом и именем; `pending` или отказ чтения → строки итога нет | код экрана | К-4 |
| U-11 | Доступность — таблица: решения скрыты у пустой и у `other`; `prev` скрыт на первой; `next` скрыт на последней; `profile` скрыт без `person` | код экрана | К-4 |
| U-12 | Двери — таблица: `profile` → профиль подавшего; `prev` / `next` → страница ±1 без `decided`; `mainMenu` → выход | код экрана | — |
| U-13 | Неизвестный вид или `refs` не по схеме → карточка `other` | код экрана | — |
| U-14 | Меню: `total > 0` → `tasksCount`, `tasks` видна; `0` или отказ чтения → скрыта; `tasks` → `myTasks` | код экрана, `home-menu.scode.test.ts` | К-6 |
| U-15 | `LocalZone.formatShortDate`: «8 дек.»; граница суток по зоне | юнит kernel, `local-zone.test.ts` | К-4 |
| U-16 | `ContactLinks.appendNickInline`: допустимый ник — « (@ник)» ссылкой; недопустимый — ничего | юнит, `contact-links.test.ts` | К-4 |
| U-17 | Тексты карточки, строки итога, пусто, меню с числом | снимки примеров (`open-school-bot.preview.test.ts`), CH-01 по `long` | К-4, К-5, К-6 |
| U-18 | Меню команд бота: `/tasks` «Мои задачи» | правка ожидания в `open-school-bot-story.test.ts` (строка ~223) | К-6 |
| U-19 | **Путь организатора** (мир с двумя организаторами по образцу `GROUP_WORLD`):<br>1. Заявка Аскара → у А в меню «📋 Мои задачи (1)».<br>2. `/tasks` → карточка; «✅ Принять заявку» → `approveChatJoinRequest` ровно один; на экране «✅ Заявка принята: …» и «Ничего не ждёт».<br>3. У Б `/tasks` → «Ничего не ждёт», кнопки в меню нет. | сквозной, `runners/u7-bot/tests/e2e/tasks.e2e.test.ts` | К-1, К-3, К-5, К-6 |
| U-20 | `groupRequest` без изменений | diff снимка пуст, раздел 6 | К-9 |

**Не проверяем повторно:**

- права и отказы решения — у домена потоков;
- тексты дословно в коде экрана и сквозном тесте — это снимки;
- «UC при открытии не вызываются»;
- манифесты как данные (TST-09);
- гонка двух организаторов в сквозном тесте: её держат U-9 и тест UC `REQUEST_NOT_PENDING`;
- отказ `listMyTasks` → отказ экрана: это умолчание платформы.

**Покрытие критериев:**

| Критерий | Случаи |
|---|---|
| К-1 | D-1, D-6, D-7, D-10, D-15, D-17, U-19 |
| К-3 (заявки) | D-2, D-3, D-12, D-16, D-17, U-19 |
| К-4 | D-9, D-13, U-1 … U-7, U-10 … U-12, U-15 … U-17 |
| К-4а | U-8, U-9, U-10 |
| К-5 | D-9, U-2, U-17, U-19 |
| К-6 | U-14, U-17, U-18, U-19 |
| К-9 | раздел 6, U-20 |

## 8. Критерии приёмки фазы и правила

**Критерии фазы** (из spec):

- **К-1** — заявка видна в «Моих задачах» каждого организатора, пока ждёт;
- **К-3 (заявки)** — принята или отклонена → дело ушло у всех, где бы ни решали;
- **К-4** — карточки по одной, давние первыми, «k из N», кто, сколько ждёт, кнопки решения; после решения — следующая;
- **К-4а (заявки)** — те же права, подтверждение и отказы, что на экране заявки; решено другим → «уже решено» и перечитывание;
- **К-5** — пусто сказано прямо, в том числе после последнего решения;
- **К-6** — кнопка меню с числом, когда дела есть; `/tasks` открывает всегда;
- **К-9** — уведомление, экран заявки, правила и гонка — как были.

**Гейт:**

- шаг — `bun test <файл>`;
- комната — `bun run scripts/agent-gate.ts`;
- после обеих комнат — `bun run check`. В него входит `docs:gen --check`: снимок `docs/state` обновить через `bun run docs:gen`.

**Правила.**

- Домен и прикладной слой:
  - DOM-06 (DCS открытия);
  - D-87 / API-03 (признак «открыта» — вопрос Ar, выборки по ключам);
  - API-01 (ER без ветвления);
  - API-04, MAN-05, MAN-14 (вызов задач — `this.call` по `calls`, только `system`);
  - MAN-06 (у задачи событий нет);
  - MAN-13 (`touches: []` у ER потоков);
  - MAN-15 (`TaskModuleDef` в `AppDef`);
  - ARC-04, ARC-06, ARC-14 (контракты, пакеты, зависимости);
  - TST-01 (Ar), TST-08;
  - ERR-01.
- UI:
  - UI-03, UI-24 (`leads` подтверждены переходами);
  - UI-07 (достижимость: вход `tasks`, меню);
  - UI-13, UI-14 (тексты и `description` полей `params`);
  - UI-15 (`catches`);
  - UI-16 (`primary`);
  - UI-19 (`params` строгие);
  - UI-06 (реестры);
  - UI-32 (`ContactLinks` — только через `public.ts`);
  - UI-37 (модуль `tasks` открыт только из меню — раздел);
  - CH-01 (пример `long`);
  - NM-01;
  - D-OS-7 (импорты фронта);
  - TST-09.

## 9. Данные

*data-keeper.*

- **Новое:** `data/task/tasks.json` (`DATA_FILES.task`). Это живые данные, git их не защищает. Каталог `task/` попадает в бэкап целиком (`data-layout.test.ts`). Пишет файл только приложение: реакции потоков и `openTasks` / `closeTasks`.
- **Существующее не меняется:** state `group-participant` и остальные записи в Ф1 не трогаются (`keptAt` — Ф2). Миграции нет.
- **Разработка и проверка — только `DB_DIR=./data/fixtures`** (указание Нурболата). Ждущие заявки фикстур задач в Ф1 не получат: сверки ещё нет. Для ручной проверки нужна новая заявка.
- **Откат:** вернуть код и удалить `task/tasks.json`. Записи других модулей не меняются.
- **Тесты:** временные каталоги (`createTestApp`, `BotWorld`), не `data/`.

## 10. Доступ

*security-auditor.*

| Вход | Что открыто | Злоупотребление | Итог |
|---|---|---|---|
| `listMyTasks` | исполнитель — субъект, входа исполнителя нет | чужие задачи прочитать нельзя; гость отсечён `callers` | закрыто |
| `openTasks` / `closeTasks` | только `system` | из UI и скриптов-людей не вызвать | закрыто |
| `params.page` | недоверенный | за краем → последняя (D-9) | закрыто |
| `params.decided`, `alreadyDecided` | недоверенные, ссылку `/link` можно переслать | строка итога строится только по статусу, прочитанному у владельца с правами смотрящего (`getGroupJoinRequest`, `canDecide`). Ложного «принята» не будет; не организатору чтение отказывает, и строки нет. По пересланной ссылке видна правда о статусе — то же, что на экране заявки | приемлемо |
| `approve` / `decline` с карточки | вход UC — из `refs` задачи на сервере, не из сообщения | права и статус перепроверяет Policy `canDecide` и Ar владельца (Р-6) | закрыто |
| след | решения пишет журнал операций UC потоков, команды задач — тоже (`system`) | — | есть |

Находок нет. Новое раскрытие — имя и ник подавшего организатору; оно уже есть в уведомлении и на экране заявки.

## 11. Не покрыто платформой

Проверено по коду `dmg-ui` (`screen-code.types.ts`, `action-run.ts`, `conversation-outcomes.ts`, `outcome.types.ts`). Платформу не правим.

1. **Ответ на действие экрана.** Платформа не умеет:
   - у действия экрана нет ответа текстом. `done` даёт только переход, `reply` есть лишь у действия уведомления (D-UI-147). Подставить имя в ответ на нажатие нельзя;
   - ожидаемый отказ **с** шагом `caught` перечитывает экран молча, без текста. **Без** `caught` беседа показывает текст отказа над **неперечитанным** экраном, то есть над устаревшей карточкой с кнопками.

   *Решение tech-lead'а UI — обойти.* Строка итога приходит данными следующего экрана по параметрам адреса `decided` / `alreadyDecided` и сверяется чтением владельца. Тот же приём, что строка итога на экране заявки, но с именем. Обход приемлем и проще заявки. Случай первый, его стоит записать: кандидат в обсуждение «обход: ответ действия экрана — строкой итога через параметр адреса» (`roadmap/discussion.md`) — запишет менеджер работы.
2. **Имя в тексте `confirm`** — как в плане: подтверждение постоянное, имя стоит на карточке над вопросом.
3. **Живое перечитывание карточки при решении другого организатора** (`refresh` по `joinApproved`) не делаем. Реакция задач и перечитывание экрана идут после одного события без порядка, и карточка могла бы перечитаться до закрытия задачи. Spec требует «уходит при следующем открытии», а гонку держат `catches`.

## 12. Риски

| Риск | Что будет | Что делаем |
|---|---|---|
| Реакция задач упала (сбой записи) | задача не открылась или не закрылась. В Ф1 закрытая у владельца, но открытая задача даёт на карточке «уже решено» при каждом нажатии, пока Ф3 её не закроет | лог ER (D-15, D-16); чинит сверка Ф3; Ф1 без Ф3 не выпускается (один трек) |
| Задача открыта, а заявка уже не ждёт (событие ещё в пути) | кнопки видны, нажатие → «уже решено» | U-9 |
| `dependsOn` потоков на `task` задевает существующие тесты модуля `stream` | фабрики тестов без фасада задач | вызов фасада идёт только из новых ER; падение — дописать `StubFacade` в фикстуру |
| Снимки превью и меню меняются | diff `.snap` | новые примеры `myTasks`, `homeMenu.organizer`; `groupRequest` без diff (U-20) |
| Подсказки генератора про `app.ts` и маркеры | генератор печатает путь `runners/assembly/src/app.ts` | правка руками в `u7-app.ts` (раздел 5.2) |

## 13. Решено без человека

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Имя в ответе после решения (SC-1.3) | ответа действия у экрана нет; строка итога с именем — первым абзацем следующей карточки по `decided`, статус сверяется чтением владельца | заявка `dmg-ui` «ответ действия экрана», когда обходов станет больше |
| «Это дело уже решено» и перечитывание | шаг `caught` → тот же экран с `alreadyDecided`; строка «ℹ️ Это дело уже решено: заявка принята / отклонена.» | убрать `caught` — текст по коду из `ScreenPresenter.caught`, но карточка не перечитается |
| Одна ER `track-join-request-tasks` (план) или две | две: `openJoinRequestTasks`, `closeJoinRequestTasks` — без ветвления по событию (API-01) | слить в одну с ветвлением |
| Где листание задач | `MyTasksDqs` в домене; репозиторий отдаёт открытые без порядка (D-87). Контракт `listMyTasks` — как в плане | страница в выборке репозитория — при росте числа задач |
| `openedAt` в state | не храним: момент открытия — `createdAt` базы; в выходе `listMyTasks` поле `openedAt` есть | своё поле в state — правка схемы, данных ещё нет |
| Исход закрытия по заявке | `done` и при одобрении, и при отказе, и при `by: basis` | исход по `by` и по событию — правка ER |
| Ник на карточке | в скобках ссылкой, как в образце spec. Новый метод `ContactLinks.appendNickInline`: адрес строится только в кирпиче | строка «💬 Ник: @…» `appendNick`, как на экране заявки |
| «Ждёт N дн.» — от чего и по какой зоне | от момента подачи заявки (нет — от открытия задачи), календарные дни в зоне места `context.timeZone`. В ней экраны показывают все даты; у человека без своей зоны это зона школы. При сверке Ф3 открытие позже подачи, и «0 дн. — с 8 дек.» было бы неверно | от `openedAt` и зоны школы — правка `load` |
| Дата «с 8 дек.» | `LocalZone.formatShortDate` в kernel (одно место форматов) | `formatDate` «08.12.2026» |
| Кнопка возврата | `↩️ Главное меню` + выход `after: 'home'`, как в разделах школы и каталога; в образце spec «🏠 Меню», такой кнопки в беседе нет | сменить подпись |
| Вид, который UI не знает | карточка `other` без кнопок, «реши по сообщению-уведомлению» | дефект вместо карточки |

## 14. Вопросы

Человеку — нет: стратегического в брифе нет, расхождений с утверждённым планом по сути нет. Уточнения плана — в разделе 13.

Наверх (менеджеру работы):

- записать кандидата из раздела 11 п. 1 в `roadmap/discussion.md`;
- после комнаты 1 отметить точку передачи А.

## 15. Вердикты

Заключительный круг, итоговая версия.

- **tech-lead домена и прикладного слоя:** согласен — границы и «было → станет» по домену; контракт `task` (state, Ar, DCS, DQS, три UC) и `stream` (две ER, константы видов) с командами генератора; образцы — учебный `todo`, `stream-numerator`, `wish`. Отступления от плана (две ER, листание в DQS, `createdAt`) — в разделе 13, контракт `listMyTasks` с планом совпадает.
- **tech-lead UI и канала:** согласен — по трём вопросам плана проверено кодом. Имени в ответе действия нет — обход строкой итога (раздел 11). Действие экрана с UC другого модуля и `catches` выразимо: `caught` нужен для перечитывания. Карточка по одной — по `studentCard` и `enrollmentRequests`; число в подписи — по `stream-card.view.ts`. Тексты — из spec, отступления — в разделе 13.
- **test-designer (домен и прикладной слой):** согласен — D-1…D-18 от очевидного к неочевидному, по одному уровню на случай: ветки — DCS и DQS, проводка — UC, ER, сборка. Каждый критерий Ф1 закрыт. Повторы между уровнями сняты.
- **test-designer (UI):** согласен — U-1…U-20. Ветки и двери — код экрана, тексты — снимки, путь — один сквозной тест. Строку итога держат U-7…U-10. Замечание → tech-lead UI: U-6 зависит от `now` в конструкторе кода экрана; это записано в разделе 5.6, развилки нет. Снято.
- **data-keeper:** согласен — новый файл `task/tasks.json` под бэкапом, существующие записи не меняются, миграции нет, откат — удалить файл, разработка — фикстуры.
- **security-auditor:** согласен — новые входы (`listMyTasks`, `params.page`, `decided`, `alreadyDecided`, действия карточки) разобраны в разделе 10. Команды задач — только `system`. Строка итога сверяется чтением с правами смотрящего. Находок нет.

Возражений нет. Бриф достаточен, чтобы обе комнаты работали без spec.

## Сдача — комната 1

*Комната 1 (домен, прикладной слой, сборка): эстафета test-designer → developer, ритм «по одному» группами родственных случаев (Ar, DCS, DQS, репозиторий, UC, ER, сборка, раскладка). Режим — новое поведение.*

**Что сделано.**

- Модуль `task`: `TaskArDef`/`TaskAr` (`open`, `refresh`, `close`, `isOpen`, `isFor`, `isOpenedBefore`, `executorId`, `view`), `TaskOpeningDcs`, `MyTasksDqs`, UC `openTasks`, `closeTasks`, `listMyTasks`; контракт `@u7-scl/domain/task/contract` (`TaskModuleDef`, три Def UC, `MyTasksPage` — тип выхода `listMyTasks`, `TaskOutcome`). `TaskModuleDef` — в `OpenSchoolAppDef`.
- Пакет `@u7-scl/be-task`: порт `TaskRepo`, фейк, `TaskJsonRepo`, три UC, `createTaskModule`, smoke модуля.
- Потоки: `stream-tasks.const.ts` (`STREAM_TASK_KINDS`, `StreamTaskRefs`) в контракте; ER `openJoinRequestTasks`, `closeJoinRequestTasks` (Def и реализация), `StreamModuleDef.dependsOn` += `TaskModuleDef`.
- Сборка: фабрика и репозиторий в `U7App`, `DATA_FILES.task = 'task/tasks.json'`, `DATA_MODULES` += `TaskModuleDef`; снимок `docs/state` обновлён (`docs:gen`).
- Точка передачи А — в коммите комнаты 1.

**Случаи.** D-1…D-18 закреплены: Ar — `task.ar.test.ts` (5), DCS — `task-opening.dcs.test.ts` (4), DQS — `my-tasks.dqs.test.ts` (3), репозиторий — `infra/task.json-repo.test.ts` (`RepoContract`, выборки на JSON и фейке), UC — по файлу на UC (1 + 2 + 1), smoke — `task.module.test.ts`, ER — `open-join-request-tasks.er.test.ts` (3), `close-join-request-tasks.er.test.ts` (3), сборка — `u7-app.test.ts`, describe «заявка в группу открывает и закрывает задачи организаторов», раскладка — `data-layout.test.ts` без правки (покраснел от `DATA_MODULES`, позеленел от `DATA_FILES.task`). Красные до кода — все, кроме smoke модуля (см. отступления).

**Отступления от брифа — с причиной.**

1. **`visible: true` у `listMyTasks` не поставлен.** С ним `arch:check` красный по UI-11 (UC для человека без экрана), а экран — комната 2. Правило проекта `process/agents.md`: «`visible: true` у UC ставится в фазе экрана-потребителя (UI-11)». **Комната 2 ставит `visible: true` вместе с экраном `myTasks`** — в Def оставлен комментарий.
2. **Жизненный цикл в `TaskArDef`.** Бриф: ошибок нет. Платформа: поле `status` требует `statuses` и `transitions`, статус меняет только `transition`, а переход из `open` требует отказа для `closed` ошибкой своей группы (MAN-12). Сделано без ошибок: `close: { from: ['open', 'closed'], to: 'closed', rejects: {} }`, метод `close` у закрытой возвращает `ok` до перехода (Р-3). В снимке переход читается «из open и closed».
3. **`refresh(refs, at)`** — с моментом: `change` двигает `updatedAt`, часов в домене нет (DOM-14).
4. **`static open` → `Result<TaskAr, never>`** (DOM-02, как `create` в образце). Имя `open`, а не `create*` (DOM-19) — как в брифе; прецедент в проекте — `StudentAr.enroll`, `request`.
5. **`findById` в порте `TaskRepo`** сверх брифа — его требует `RepoContract`.
6. **Smoke модуля написан после кода UC** — фабрику модуля создал генератор, проводка уже работала; красного не было.
7. Имена методов, которых нет в брифе: `TaskOpeningDcs.apply(request, newId, at)`, `MyTasksDqs.page(requested)`; типы — `task-opening.types.ts` (`TaskOpeningRequest`, `TaskOpening`), `my-tasks.types.ts` (`MyTasksSlice`), вид выхода — `TaskView` в `task.state.ts`.

**Все ли крайние случаи.** Да по брифу: обычный путь, повтор (`close` закрытой, `refresh` закрытой, повтор исполнителя, повтор события), пусто (исполнителей нет, открытых нет, задач нет), край страницы, чужой исполнитель, отказ фасада задач. Не закреплена регулярка формы `kind` в схеме state — в «Случаях» её нет; сломанная регулярка пропустит вид неверной формы, кандидат в тест схемы.

**Нет ли лишних тестов.** Нет: ветки — в DCS и DQS, UC и ER проверяют проводку одним сценарием и отказ; сборка — одна цепочка «заявка → две задачи → решение → задачи нет». В `closeTasks` строка «чужое дело не тронуто» пересекается с выборкой `findOpenByKey` (D-10), но ловит другое — что UC передаёт в выборку вид и ключ из входа.

**Сомнения для ревьюера.**

- Идемпотентность ER открытия проверена на стабе фасада: «состояние» — множество входов `openTasks`. Тест ловит недетерминированный вход (время, id события), но не повторную запись — её держит DCS (`refresh` вместо новой задачи).
- Переход `close` из `closed` в Def (п. 2): допустимо ли так обходить требование отказа, или платформе нужен переход без отказа — вопрос `dmg-core`, не наш.
- Подсказка гейта «затронут формат хранения — вызови `dmg-data-keeper`»: файл новый, существующих записей нет; вердикт data-keeper — раздел 9 брифа, отдельно не звали.

**Гейт.** `bun run scripts/agent-gate.ts` → полный `check` (затронут `bun.lock`). Красный только `docs:check`: DOC-06 в `roadmap/discussion.md:7` — «Последний выданный ID» DISC-OS-37 меньше записи DISC-OS-41. Файл комната не трогала, правка из коммита `ec1f472d1`; не правлено. Остальные шаги полного `check` прогнаны по одному — зелёные: `docs:links`, `docs:gen --check`, `lint`, `tslint`, `arch:check`, `gen:e2e`, `bun test` (5384 pass).

**Хвосты.**

- `gen module` пишет в `backend/task/package.json` `dmg-core: ^0.19.1` из npm — `bun install` падает с 404 (ловушка K-20261028-cint); исправлено по образцу `backend/wish`.
- Свежая рабочая копия: без `bun run graph` красный `docs:links`, без `bun run seed:fixtures` — `DataDirAudit` (ловушка K-20261208-ccrd). Подготовка worktree к гейту не описана в `implementation.md`.
- Бриф обещал `TaskArDef` без ошибок и без жизненного цикла при поле `status`: правило платформы «статус — только через `transition`, отказ на каждый статус вне `from`» брифу не попалось — стоит строкой в гайде агрегата «агрегат со статусом без отказов».
- Бриф ставил `visible: true` в комнату домена, а правило проекта — в фазу экрана: tech-lead'у брифа стоит сверяться с `process/agents.md`.

**Вердикты.**

- **test-designer (домен и прикладной слой):** согласен — D-1…D-18 закреплены на уровнях брифа, красные до кода (кроме smoke, отступление 6), повторов между уровнями нет; замечание — регулярка `kind` без теста → tech-lead.
- **developer (домен, прикладной слой, сборка):** согласен — контракт и точка передачи А по брифу, образцы `todo`, `stream-numerator`, `wish`; отступления 1–7 с причинами; `visible: true` у `listMyTasks` — за комнатой 2.

## Сдача — комната 2

*Комната 2 (UI и канал): эстафета test-designer → developer, ритм «по одному» группами родственных случаев (kernel, кирпич ника, открытие экрана, карточка без части сведений, дни по зоне, незнакомое дело, строка итога, решение, доступность и двери, меню, снимки, сквозной). Режим — новое поведение.*

**Что сделано.**

- Описание: UI-модуль `tasks` (`TasksUiModuleDef` в наборе), сторис `viewMyTasks` (исход `mainMenu` → `home`, `leads: [viewProfile]`), экран `myTasks` — `params`, `reads`, `data` с `card` по `kind`, шесть действий, `catches`, 11 примеров по разделу 5.4. `ListMyTasksUcDef.visible: true` (передача комнаты 1). `GROUP_REQUEST_CONFIRM` в `student-group-data.ts`, экран заявки берёт подтверждение оттуда. Меню: `reads` += `listMyTasks`, `tasksCount`, действие `tasks` после `study`, пример `organizer`; `openMenu.leads` += `viewMyTasks`. Оболочка: сторис и вход `tasks` в `openSchoolBot`, точка `/tasks`, реестры `tasksCodes()`, `tasksChatViews`.
- Код: `MyTasksScreenCode` (`load`, шаги, доступность по разделу 5.6), `HomeMenuScreenCode` (число дел, `Visible.when`, дверь), `MyTasksView` (тексты 5.7, ряды `decide`, `pages`), подпись «📋 Мои задачи (N)» в `HomeMenuView`, `LocalZone.formatShortDate`, `ContactLinks.appendNickInline`.
- Пакеты `@u7-scl/fe-tasks`, `@u7-scl/fe-tasks-chat`: `scripts` и зависимости — по образцу `frontend/streams/*`.
- Снимок `docs/state` обновлён (`docs:gen`).

**Случаи.** U-1…U-20 закреплены:

- U-15 — `local-zone.test.ts` (2); U-16 — `contact-links.test.ts` (1 + строка в таблице недопустимых ников);
- U-1…U-13 — `frontend/tasks/logic/src/view-my-tasks/my-tasks.scode.test.ts` (21 сценарий на мире `tasks-world.test-kit.ts`, набор — `tasks-test-set.test-kit.ts`);
- U-14 — `home-menu.scode.test.ts`: describe «Мои задачи» (3) и строка двери `tasks`;
- U-17 — 11 снимков `myTasks` в `open-school-bot.preview.test.ts`, снимок `homeMenu organizer` в `open-school-bot-home.test.ts`, CH-01 — пример `long`;
- U-18 — ожидание `publishMenu` в `open-school-bot-story.test.ts`;
- U-19 — `runners/u7-bot/tests/e2e/tasks.e2e.test.ts`;
- U-20 — diff `.snap` только добавляет: снимки `groupRequest` не изменились.

Красные до кода — все, кроме названных в отступлениях 5 и 6.

**Отступления от брифа — с причиной.**

1. **U-6 — другие моменты.** В брифе: подача 23:30 по Уральску, сейчас 08:00 следующего дня, в Уральске 1, в UTC 0. Арифметика не сходится: 18:30Z и 03:00Z следующего дня — разные сутки и в UTC, там тоже 1. Взято «сейчас — 00:30 следующего дня по Уральску» (19:30Z того же дня): в Уральске 1, в UTC 0. Смысл случая — дни считаются по зоне места — сохранён.
2. **`tasksCodes(facts?: TasksFacts)`** с необязательными часами `now` (`tasks-facts.types.ts`), а не `tasksCodes()` без аргументов. Причина: U-6 и «Ждёт N дн.» требуют заданных часов, а тест кода экрана идёт через настоящий реестр. Образец — `streamsCodes({ communityUrl })`, `ProfileFacts`. Оболочка вызывает `tasksCodes()`, часы системные.
3. **Сквозной тест — свой мир `TASKS_WORLD`**: `core-education` плюс второй организатор «Бахыт» и «Аскар» с ником. `GROUP_WORLD` объявлен в файле `streams-group.e2e.test.ts`, и организатор в нём один. Мир объявлен в файле теста, как `GROUP_WORLD`; общие миры не менялись.
4. **Снимок `homeMenu organizer` — в `open-school-bot-home.test.ts`**, как у остальных примеров меню: там снимки по составам субъекта, ментор — чтобы «Менторинг» был, как в образце 5.7. В `WITHOUT_SNAPSHOT` превью — строка с причиной.
5. **Зелёные сразу:**
   - U-4 и U-6 — поведение пришло с кодом U-1 по приёму экрана заявки;
   - «Отклонить — сначала подтверждение» и «средняя из трёх — листание в обе стороны» — умолчание платформы, одна проводка по пирамиде;
   - U-18 покраснел на шаге описания: точка `tasks` в константах — манифест. Тест после этого поправлен.
6. **U-19 написан после кода** и позеленел с первого прогона: по брифу это последний шаг, а вся проводка к нему уже была. Без числа в меню у первого организатора и без закрытия дела у второго он краснеет.
7. **Мелочи вида, которых нет в 5.7:**
   - заголовки «📋 Мои задачи · k из N» и «🙋 Заявка в группу студентов» — жирным, как заголовок экрана заявки;
   - у незнакомого дела меньше суток — «Ждёт с сегодня.», та же фраза, что у заявки;
   - пример `long` подан 5 авг., чтобы «128 дн.» сходились с датой.

**Все ли крайние случаи.** Да по брифу:

- обычный путь, пусто, страница за краем, первая и последняя страница;
- нет профиля, отказ чтения профилей, заявка не прочитана, незнакомый вид, `refs` не по схеме;
- строка итога: принята, отклонена, уже решено, без профиля, заявка ждёт, не прочитана;
- оба кода `catches`; отказ `listMyTasks` в меню.

Отказ `listMyTasks` на экране не проверен — умолчание платформы, как и решил бриф.

**Нет ли лишних тестов.** Нет:

- ветки — только в тесте кода экрана, тексты — только в снимках;
- сквозной — один путь: число в меню, `/tasks`, решение, Telegram, дело ушло у второго;
- в меню — три новых сценария и одна строка двери; существующие сценарии меню не правились: мир по умолчанию отвечает «дел нет».

Пересечение одно: «одно чтение профилей» проверено в U-1 и в строке итога. Это разные входы: один подавший и двое в одном чтении.

**Сомнения для ревьюера.**

- `GROUP_REQUEST_CONFIRM` не вынесен в `@u7-scl/ui/index.ts`: им пользуется только описание в том же пакете.
- Дни ожидания — разность местных дат `dayOf` как полуночей UTC. Переход часов на результат не влияет; отдельного класса не заводил: подсчёт один.
- U-9 задаёт отказ ответом UC (`kit.ucs.answer`), а не состоянием мира: проверяется перехват кода, а не гонка — гонку держит домен.

**Гейт.** `bun run scripts/agent-gate.ts` → полный `check` (затронут `bun.lock`) — зелёный, 37,6 с. Перед гейтом — `bun run graph` и `bun run docs:gen`; посев фикстур не понадобился: `data/fixtures` уже был.

**Хвосты.**

- `bun test <файл> -u -t <имя>` обновляет один снимок, но **удаляет из `.snap` все прочие** снимки файла, которых фильтр не коснулся. Восстановлено полным `-u` по файлу, diff проверен: только добавления. Кандидат в ловушки chronicle.
- В брифе U-6 неверная арифметика моментов — случай с числами стоит пересчитывать при записи.
- `gen ui-module` создаёт `package.json` пакетов без `lint`/`tslint`/`check` и без нужных зависимостей, а пакеты в `runners/u7-bot/package.json` дописывает не по алфавиту. Бриф это предупреждал; правка руками.
- Подготовка worktree к гейту (`bun run graph`) по-прежнему не описана в `implementation.md`: хвост комнаты 1 повторился.

**Вердикты.**

- **test-designer (UI и канал):** замечание — U-1…U-20 закреплены на уровнях брифа, ветки — код экрана, тексты — снимки, путь — один сквозной; моменты U-6 заменены, потому что арифметика брифа не сходилась (отступление 1) → tech-lead UI.
- **developer (UI и канал):** согласен — описание и код по разделам 5.4–5.6, тексты 5.7, образцы `groupRequest`, `studentCard`, `stream-card.view`, `schoolHub`; отступления 2–4 и 7 с причинами; `visible: true` у `listMyTasks` поставлен вместе с экраном.

## Сдача — исправления по ревью

*Комната исправлений Ф1. Слои — UI и домен. Эстафета test-designer → developer, ритм «по одному». Находки 1, 2 и 5 ревью [../reviews/1-core-join-request.md](../reviews/1-core-join-request.md) и находка 4 — по решению tech-lead'а домена. Режим: находка 1 — дефект, 2 и 4 — поведение сохраняется, 5 — недостающий тест.*

**Находка 1 — гонка перечитывания после своего решения.**

- `load` экрана `myTasks` сначала читает дело из адреса. Если оно решено (заявка не `pending`), а `listMyTasks` вернул его задачу на этой странице, экран её пропускает. Задача не входит в счёт: `total − 1`. На её месте встаёт соседняя: следующая, а у последней — предыдущая. Для этого нужно второе чтение `listMyTasks`. Если дело было единственным — дел нет. Метод `MyTasksScreenCode.page`.
- Опора — статус дела у владельца, а не порядок событий. «k из N», «Пред.» и «След.» строятся из одних и тех же `total` и `page`, поэтому остаются согласованными.
- **Меню не защищается.** Кнопку «📋 Мои задачи (N)» читает отдельный экран. Человек попадает туда отдельным нажатием, и в его адресе решённого дела нет. К этому моменту реакция давно отработала. Защищать там нечего: заводить в меню адрес решённого дела — лишняя связь ради окна в микросекунды.
- Тест кода экрана `my-tasks.scode.test.ts`, describe «реакция потоков ещё не закрыла задачу решённого дела». Таблица на три строки: первое из трёх, последнее из трёх, единственное. Мир получил `settleLate`: статус сменился, задача осталась в выдаче. До правки тест красный по делу: `total` 3 вместо 2.
- В таблице «строки итога нет» добавлено ожидание `total: 3`. Оно ловит пропуск карточки у дела, которое ещё ждёт.
- Сквозной `tasks.e2e.test.ts`. Проверка экрана решившего больше не зависит от реакции: её держит код экрана. Реакции открытия и закрытия тест дожидается явно — `waitUntil` по `listMyTasks` первого организатора (дело открылось) и второго (дело закрылось). Чтение идёт через `apiApp.dispatch`, по образцу `streams-group.e2e.test.ts`. 5 прогонов из 5 — зелёные.

**Находка 2 — вид в адресе строки итога.**

- **Форма параметра — два плоских поля:** `decidedKind` (`picklist(['groupJoinRequest'])`, имена как у карточек) и `decidedKey` (`F.uuid`, ключ дела у владельца). `decided` заменён. Почему не объект или `variant`: адрес экрана в web переводится в URL, а `PageParams` (`dmg-ui/web-ui`) принимает только строку, целое и булево. Вложенный параметр сломал бы экран в web. Ключ без вида — строки итога нет (строка в таблице теста).
- **Строка итога в `data` — `variant('kind', [GroupJoinRequestDecided])`.**
- Код экрана: `settled(params)` → `switch (decidedKind)` → `settledJoinRequest`. Ветка вида отдаёт задачу дела (вид задачи и ключ) для пропуска и строку итога без человека. Человек подставляется общим `getUsersByIds`.
- Представление: `decidedLine` → `switch (decided.kind)` → `joinDecidedLine`.
- **Ф2 добавляет `groupOutsider` своими ветками, общее не трогает:**
  - имя в `DecidedKind`;
  - схема `GroupOutsiderDecided` в `variant`;
  - `case` с методом `settledOutsider` в коде;
  - `case` с `outsiderDecidedLine` в виде.
- Снимки `.snap` не изменились. Снимок `docs/state` (`myTasks.md`) обновлён через `docs:gen`.

**Находка 4 — `TaskAr.open` → `TaskAr.create`** (DOM-19, решение tech-lead'а домена). Переименованы метод, вызов в `TaskOpeningDcs` и тесты: Ar, DCS, DQS, репозиторий. Имена UC (`openTasks`) не трогались. Поведение то же, тесты зелёные до правки и после.

**Находка 5 — регулярка `kind`.** Добавлен `task.state.test.ts`, один случай: вид без модуля (`groupJoinRequest`) отвергнут схемой `TaskArDef.state`. Запись взята из `TaskAr.create`, перед отказом проверено, что она проходит схему. Красный проверен мутацией: регулярку заменил на `/^.+$/` — тест упал, затем регулярка возвращена.

**Отступления.**

1. Бриф (5.4, 5.6) называл параметр `decided`. Теперь это `decidedKind` + `decidedKey` (находка 2): иначе вид не уложить в URL web.
2. `data.decided` получил поле `kind`. Тексты те же.

**Все ли крайние случаи.** Пропуск проверен в трёх положениях: первое, последнее, единственное. Дело ждёт — пропуска нет. Ключ без вида — нет ни строки итога, ни пропуска. «Уже решено» (`alreadyDecided`) идёт тем же путём: ветка одна, отдельной строки нет.

**Нет ли лишних тестов.** Нет. Сквозной не повторяет гонку: её держит код экрана, сквозной только дожидается реакций.

**Сомнения для ревьюера.**

- Пропуск сработает, только если задача решённого дела стоит на той же странице. Так и бывает: `done` ведёт на `data.page`. Но если между двумя чтениями `listMyTasks` в одном `load` реакция успеет закрыть задачу, второе чтение придёт по новому списку. Тогда для не последней карточки покажется не соседняя, а следующая за ней. Решённое дело при этом не показывается, «k из N» согласованы, пропущенное дело доступно по «Пред.». Третье чтение ради этого окна не добавлял.
- `switch` с одной веткой в коде и в виде сейчас выглядит лишним. Это заготовка расширения, о которой просил tech-lead.

**Гейт.** `bun run scripts/agent-gate.ts` — зелёный, 82 с (затронутые пакеты и `arch:check`). Перед ним — `bun run docs:gen`. `graph` и `seed:fixtures` не понадобились.

**Хвосты.** Нет.

**Вердикты.**

- **test-designer (UI и домен):** согласен. Гонка воспроизведена кодом экрана: красный до правки по счёту, зелёный после. Сквозной развязан с порядком реакций. Регулярка `kind` закреплена, проверено мутацией.
- **developer (UI и домен):** согласен. Пропуск решённого дела опирается на статус у владельца. Вид дела — в адресе и в строке итога, плоскими полями из-за URL web. `TaskAr.create` по DOM-19. Отступления 1–2 — с причиной.
