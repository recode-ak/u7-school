# Бриф среза: патч `dmg-core` `v0.6.3` (трек `dmg-ui-stories-core_20261119`)

Черновик — `dmg-tech-lead` (Sonnet, `high`) 2026-11-19; решения оркестратора — раздел «Решения оркестратора». База: `dmg-core` `cdeca97` (`v0.6.2`), `bun test` — **2061 pass, 0 fail, 173 файла**. Источники: D-UI-93 (`dmg-ui/docs/decisions.md`, абзац «Нужно от `dmg-core`», п. 1–4), бриф Ф1 — [f1-client-domain.md](./f1-client-domain.md). Все пути `dmg-core` ниже — от `src/testing/example/` (`EX/`), если не сказано иное.

## Решения оркестратора

| Вопрос | Решение | Как переиграть |
|---|---|---|
| С-1. Право `getUser` | Нурболат, `q_twtfktwvth` → **A**: «сам или администратор»; сценарий 2 проходит исполнитель | новый патч `dmg-core` |
| С-2. Обход Policy для `system` в `getUser` | **сам: A** — переопределить `checkPolicy` для любого `system`, формулировку `docs/guides/use-case.md:40` уточнить («…или с человеком за ним, когда право на операцию уже решил вызывающий UC, D-58»). Очевидное: вариант B даёт два UC на один смысл, что D-UI-93 уже отверг для `listTasks` | второй UC `getUserCard` — средне |
| Т-1. UI-11 в `dmg-ui` после подъёма | **сам: 1** — релиз `v0.6.3` в срезе; подъём `dmg-ui` переносится в начало Ф2 вместе с UI-модулем `users` (первый экран, читающий `getUser`). До Ф2 `dmg-ui` остаётся на `v0.6.2` | подъём с минимальным экраном в срезе — дёшево |
| Т-2…Т-6 | по рекомендациям брифа | — |
| Тег и push `v0.6.3` | Нурболат, `q_4j75sebiwc` → A: тег и push после зелёных `check` и `e2e` | — |

## Границы

**Репо `~/dev/tools/dmg/dmg-core`** (правится здесь; коммит отдельно, его SHA — в коммите `dmg-ui`; порядок — `conductor/architecture/index.md`, «Правка платформы `dmg-core`»).

Код:
- `EX/todo/contract.ts` — экспорты п. 1 + шапка (было «Ar, Policy … сюда не входят»).
- `EX/todo/index.ts` — убрать из явного списка имена, которые теперь приходят через `export * from './contract'` (`TaskAr`, `TaskPolicy`, `TaskRules`, типы `TaskCtx`/`TaskBatchCtx`/`OwnerTasksCtx`/`AssigneeCtx`, `OPEN_TASKS_LIMIT`); `TaskArDef`, `CreateTask`, `TaskError`, `TASK_BATCH_LIMIT` остаются.
- `EX/todo/task/uc/list-tasks.uc.ts:17`, `EX/todo/task/uc/list-assigned-tasks.uc.ts:22` — выход.
- `EX/app/todo/task/uc/list-tasks.uc.ts:26`, `EX/app/todo/task/uc/list-assigned-tasks.uc.ts:27-28` — только JSDoc («лишние поля отбрасывает `v.pick`» станет ложью); логика (`:33-35`, `:36-38`) не меняется.
- `EX/users/user/user.policy.ts` — **новый**, `UserPolicy`.
- `EX/users/user/uc/get-user.uc.ts` — `callers`, `visible`, `policy`, `description`.
- `EX/app/users/user/uc/get-user.uc.ts` — переопределение `checkPolicy` для системного вызова.

Тесты — «Шаги → red-тесты». Документы — `docs/decisions.md` (D-104), прочие — раздел «Документы».

Релиз: `package.json` (`version` → `0.6.3`) — отдельным коммитом `chore(release): v0.6.3 — …` по прецеденту v0.6.1/v0.6.2; тег `v0.6.3`, push `main` и тега.

**Не трогаем:** `UsersModuleDef`, `TodoModuleDef` (состав UC тот же), `ExampleCallerResolver` (`EX/app/example-caller-resolver.ts:114-116`: роли `hasRole: () => false`), `UserAr`, `GetTaskUcDef`, `EX/users/contract.ts` (`UserPolicy`/`UserAr` наружу не выходят), ядро платформы (`src/kernel`, `src/domain`, `src/app`), в том числе `UseCaseFromDef.checkPolicy`.

**`dmg-ui`** — подъём в начале Ф2 (Т-1), перечень — «Потребители выхода». **u7-school** — только `conductor/`.

## Решения брифа

1. **Вход (п. 1) — через `todo/contract.ts`, а не новым файлом.** `docs/guides/module.md:18` и D-69/D-45 разрешают Ar, Policy и DQS в `contract.ts` с JSDoc «кто и зачем» (D-74). Стабильный `EX/index.ts` делает `export *` — без правок. Экспорты — ровно по D-UI-93. **Не экспортируем:** `TaskState` (схему и тип; D-69), `TaskArDef`, `TaskCompletionDcs`, `TaskReleaseDcs`, `TASK_BATCH_LIMIT`.
2. **Выход query (п. 2): `v.array(TaskState)`.** Схема state годна: уже в `GetTaskUcDef.output` (`EX/todo/task/uc/get-task.uc.ts:23`), `view()` отдаёт копию state (`src/domain/aggregate/aggregate.ts:146`), все поля с `description` (MAN-02). Схема наружу не экспортируется — выход выводится из Def (`OutputOf`).
3. **Выборка по субъекту сохраняется как есть:** `findActiveByOwner(this.subject(caller).uuid)` (`EX/app/todo/task/uc/list-tasks.uc.ts:33-34`), `findActiveByAssignee(…)` (`list-assigned-tasks.uc.ts:36-37`); JSON-репозиторий — `EX/app/todo/infra/task.json-repo.ts:32-35,44-49`. Без `v.pick` единственная защита — выборка, поэтому тест «чужие state не отдаются». Исполнитель получает полный state чужой задачи (`ownerId` он видел и раньше); что ему можно, решает `canManage` и сервер.
4. **`title` (`F.sensitive`) остаётся в выходе осознанно** (экран его показывает; в логе операций выход query — сводкой, D-73). Фиксируется в D-104 и в description Def.
5. **`getUser` (п. 3), по варианту A вопроса С-1.** `callers: ['system', 'user']`, `visible: true`, `policy: UserPolicy.rules.canView`, выход и `errors` без изменений (`USER_NOT_FOUND`; `ACCESS_DENIED`/`UNAUTHORIZED` — базовые, ERR-02).
   - `UserPolicy` (по образцу `EX/todo/task/task.policy.ts`): `PolicyDef.define({ name: 'user', … rules: { canView } })`; `canView = Rule.anyOf({ name: 'canView', label: 'Сам пользователь или администратор', denyMessage: 'Карточку пользователя видит сам пользователь или администратор.' }, isSelf, Rule.hasRole('admin'))`. Контекст `UserCtx = { readonly user: ReadonlyAr<UserAr> }` — совпадает с `Loaded` реализации (`EX/app/users/user/uc/get-user.uc.ts:13`). Генератора Policy нет — файл руками.
   - `isSelf` сравнивает `ctx.user.uuid` с `subject.uuid` (DOM-04); нового метода `UserAr` не нужно.
   - **`GetUserUc.checkPolicy`: `caller.kind === 'system'` → `ok()`, иначе `super.checkPolicy`** (С-2). Без этого сломались бы два системных вызова: резолвер (`example-caller-resolver.ts:25-29,100-105`, `SystemCaller` без человека) и `assignTask` (`operation-from-def.ts:128`, `assign-task.uc.ts:56-61`: субъект — владелец). Право уже решил вызывающий (резолвер; `canManage` в `assignTask`, D-58). Регрессионная защита: `EX/app/example-app.test.ts:119-146` — зелёные без правок.
   - Порядок шагов базы не меняем: `load` (NOT_FOUND) раньше Policy — как у `getTask`; существование uuid различимо по коду, uuid v4 не перебирается — принятое в D-104.
6. **`UserPolicy`/`UserAr` не экспортируются из `users/contract.ts`:** клиент не восстановит `UserAr` (выход `{ userId, active }`), экспорт без потребителя.
7. **Роль `admin` через `ExampleApp` недостижима** (резолвер без ролей) — не меняем; ветку admin проверяют тесты Policy и UC с явным `UserCaller({ uuid, hasRole: () => true })`.
8. **description `getUser`:** «Активна ли учётная запись: другим модулям (system) и человеку по праву `canView` (сам или администратор); нет пользователя — USER_NOT_FOUND». JSDoc Def (`get-user.uc.ts:9-14`) — переписать, «выход — ответ, а не state» остаётся.
9. **Релиз — два коммита:** `feat(example): …` (код + тесты + D-104 + документы) → `chore(release): v0.6.3 — …`. Для `docs:covers`: сначала коммит кода и правка документов, затем `verified: <sha>` у сверенных без правки.

### JSDoc новых экспортов `todo/contract.ts` (черновик, D-74)

Шапка: «… Def UC, события, ошибки; Ar, Policy и правила — по нужде адаптеров и клиентского кода (D-69, D-104). DCS, ArDef и схемы entity (state) сюда не входят.»

| Экспорт | JSDoc |
|---|---|
| `TaskAr` | Кто: клиентский код экранов и адаптеры. Зачем: `TaskAr.readonly(строка выхода listTasks)` — вопросы агрегата (`isOwnedBy`, `isOpen`) без запроса (D-72); `create`/`restore` вне модуля — только корень сборки и фикстуры (D-69). |
| `TaskPolicy` | Кто: клиентский код и UC модуля. Зачем: `canManage`/`canManageAll` — то же решение, что принимает сервер; клиент его только показывает, сервер перепроверяет каждый вызов. |
| `TaskRules` | Кто: клиентский код и UC модуля. Зачем: `withinOpenLimit`, `assigneeActive` — доменные правила с ошибкой и payload; клиент считает «можно ли создать» по задачам из `listTasks`. |
| `TaskCtx`, `TaskBatchCtx`, `OwnerTasksCtx`, `AssigneeCtx` | Кто: вызывающий Policy и правила. Зачем: форма контекста (`{ task }`, `{ tasks }`, `{ ownerTasks }`, `{ assignee }`). |
| `OPEN_TASKS_LIMIT` | Кто: тексты и подсказки UI. Зачем: предел открытых задач — значение правила `withinOpenLimit`, не копия. |

## Шаги

**1. `dmg-test-designer` — red-тесты** (существующие тесты с меняющимися ожиданиями переписываются красными):

- `EX/example-entry.test.ts` (расширить, `arrayContaining` оставить):
  - в составе: `TaskAr`, `TaskPolicy`, `TaskRules`, `OPEN_TASKS_LIMIT` (=3), `GetUserUcDef`;
  - **не в составе**: `TaskState`, `TaskArDef`, `TaskCompletionDcs`, `UserAr`, `UserPolicy`;
  - один сценарий «входа достаточно для правил клиента» только на именах входа: state задачи после JSON → `TaskAr.readonly` → `TaskPolicy.rules.canManage.evaluate` (владелец allowed, чужой denied) и `TaskRules.rules.withinOpenLimit.check({ ownerTasks })` на трёх открытых → `TASK_TOO_MANY_OPEN`.
- **Выходы-state** (новые Def-тесты: `EX/todo/task/uc/list-tasks.uc.test.ts`, `list-assigned-tasks.uc.test.ts` — по образцу `EX/users/user/uc/get-user.uc.test.ts`): выход принимает массив полного `TaskState` (с `ownerId`, `assignment`, `completedAt`, `version`) без потери полей; строка выхода восстанавливается `TaskAr.readonly`; Def по-прежнему query, `callers ['user']`, `visible`.
- `EX/app/todo/task/uc/list-tasks.uc.test.ts` и `list-assigned-tasks.uc.test.ts` (переписать `toEqual` на 3/4 поля, `:56-59` и аналог): выход — полный `view()` каждой задачи; порт спрошен по субъекту; `UNAUTHORIZED` для system — сохранить.
- **«Чужие state не отдаются»** — на реальном JSON-репозитории (`EX/app/todo/todo.module.test.ts`, `makeModule()` с `TaskJsonRepo`, `:76-80`): два владельца, у каждого задача; `listTasks` владельца A не содержит uuid/`ownerId`/`title` задачи B (по `JSON.stringify` выхода); `listAssignedTasks` исполнителя — только назначенные ему, третьему пользователю — `[]`; архивные не отдаются. Smoke `:131` → полный state или `toMatchObject` подмножества.
- Прочие потребители — ожидания на 3 поля → `toMatchObject` подмножества: `EX/screen/screen.test.ts:197-199`, `EX/runner/example-cli.test.ts:70-72`. `createdAt`/`updatedAt` — часы приложения, брать из выхода.
- **Матрица Policy `getUser`:**
  - `EX/users/user/user.policy.test.ts` (новый, TST-02): сам — allowed; администратор — allowed; чужой без роли — denied `('canView', 'Карточку пользователя видит сам пользователь или администратор.')`; без субъекта — denied.
  - `EX/users/user/uc/get-user.uc.test.ts` (переписать `:11-20`): `callers ['system','user']`, `visible: true`, `errors ['USER_NOT_FOUND']`, политика `canView` в `normalize`.
  - `EX/app/users/user/uc/get-user.uc.test.ts` (переписать `:95-101`):

| Вызывающий | Цель | Ожидание |
|---|---|---|
| user, сам | себя | ok (`active`) |
| user без роли | другой | `ACCESS_DENIED`, payload `{ rule: 'canView', denyMessage }` |
| user с `hasRole` admin | другой, в том числе удалённый | ok (`active: false` для удалённого) |
| user без роли | удалённый другой | `ACCESS_DENIED` (статус не раскрыт) |
| delegate (principal — сам) | principal | ok; `readOnly` — тоже (query) |
| delegate (principal — чужой) | другой | `ACCESS_DENIED` |
| guest | любой | `UNAUTHORIZED` |
| system без человека | любой | ok (резолвер) |
| system с человеком без роли | другой | ok (`assignTask`) |
| любой | нет пользователя | `USER_NOT_FOUND` (до Policy) |

  - `EX/app/example-app.test.ts` (+1–2 теста через `ExampleApp`): человек вызывает `getUser` о себе — ok, о другом — `ACCESS_DENIED`; `:119-146` не трогать.
- Составы модулей не меняются: `EX/todo/todo.module.test.ts:15-19`, `EX/users/users.module.test.ts:8-15` — без падений.

**2. Автор (`dmg-domain-author`, Opus):** экспорты `contract.ts` (+ `index.ts`) → выходы двух query и JSDoc реализаций → `UserPolicy` → `GetUserUcDef` + `GetUserUc.checkPolicy` → D-104 → документы → `bun run check`, `bun run e2e`, `docs:covers --strict`. Комментарии по CODE-04; в `checkPolicy` — причина обхода (D-58) и ссылка на D-104.

**3. Ревью (`dmg-reviewer`, Opus):** DOM-04/05/15, ERR-02, MAN-11, TST-02/08/09, JSDoc D-74, документы, отсутствие ссылок на треки в комментариях.

## Было → станет

| Артефакт | Было | Станет |
|---|---|---|
| `EX/todo/contract.ts` | Def UC, события, ошибки; шапка «Ar, Policy … сюда не входят» | + `TaskAr`, `TaskPolicy`, `TaskRules`, 4 типа контекстов, `OPEN_TASKS_LIMIT` с JSDoc; шапка исправлена |
| `EX/index.ts` | `export *` контрактов todo/users | без правок |
| `ListTasksUcDef.output` | `v.array(v.pick(TaskState, ['uuid','title','status']))` | `v.array(TaskState)` |
| `ListAssignedTasksUcDef.output` | `v.array(v.pick(TaskState, ['uuid','title','status','ownerId']))` | `v.array(TaskState)` |
| выборка этих UC | по `caller.subject().uuid` | без изменений |
| `GetUserUcDef` | `callers ['system']`, без `visible`, `policy: allowAll` | `callers ['system','user']`, `visible: true`, `policy: UserPolicy.rules.canView` |
| `GetUserUc` | без Policy-ветвления | `checkPolicy`: system → `ok`, иначе база |
| `UserPolicy` | нет | `EX/users/user/user.policy.ts`, правило `canView` |
| `docs/decisions.md` | до D-103 | + D-104 |
| `package.json` version | 0.6.2 | 0.6.3 (релизный коммит) |

## Сохраняемое поведение

- `ExampleCallerResolver` и `assignTask` вызывают `getUser` системно — результат тот же (`EX/app/example-app.test.ts:119-146`, `:189-258`, oplog-запись `getUser` от `from.kind: 'app'` `:224-244`).
- Выборка «свои задачи» / «назначенные мне», архивные не отдаются, гость и система получают `UNAUTHORIZED` у `listTasks`/`listAssignedTasks` (`list-tasks.uc.test.ts:84-91`).
- Тестов не меньше 2061; убранные и переписанные — списком в отчёте автора.
- Кандидат в чистку (TST-08): сценарий «правила клиента по входу» в `example-entry.test.ts` частично дублирует `task.policy.test.ts`/`task.rules.test.ts` и прототип `dmg-ui` `client-domain.test.ts`; оставляем один краткий сценарий (достаточность входа).

## Потребители выхода и подъём в `dmg-ui` (начало Ф2, Т-1)

**`dmg-core`:**
- Код: `EX/screen/tasks-screen.ts:13,37-40,50` (тип `OutputOf<ListTasksUcDef>` — меняется сам), `EX/runner/example-cli.ts:57,106`, `example-caller-resolver.ts:100-105`, `assign-task.uc.ts:56-61`.
- Тесты: `EX/app/todo/task/uc/list-tasks.uc.test.ts:56-59`, `list-assigned-tasks.uc.test.ts`, `EX/app/todo/todo.module.test.ts:126-131`, `EX/screen/screen.test.ts:197-199,203-215`, `EX/runner/example-cli.test.ts:70-72`, `EX/users/user/uc/get-user.uc.test.ts:11-20`, `EX/app/users/user/uc/get-user.uc.test.ts:95-101`.

**`dmg-ui` (база `d952dfa`):**
- Зависимость: `package.json:30` (peer `^0.6.2` → `^0.6.3`), `:48` (dev `#v0.6.2` → `#v0.6.3`), `bun.lock`.
- Глубокий путь → стабильный вход: `examples/web/src/server/client-domain.test.ts:7,19`; `packages/core/testing/client-domain.test.ts:28-33,36-40`.
- `packages/core/testing/client-domain.test.ts:145-157` — тест «строка выхода `listTasks` — не state: `readonly` бросает» **инвертируется**; `rowsOnWire` (`:80-92`) можно перевести на `listTasks`.
- Реальный сервер: `acceptance/channels-story.test.ts:90,98` (зелёный), `packages/core/testing/dmg-core-example.test.ts:42` (проверить).
- Подставные ответы `listTasks` (3 поля), `StubUcPort.answer` не типизирован — зелёные без правки: `packages/core/testing/ui-runtime-fixture.ts:29-32,147` (`TASKS`), `web-ui/src/client/page-client.test.ts:89-93`, `page-text.test.ts:30-34`, `chat-ui/src/conversation/conversation.test.ts:211-217,287,716,721`, `web-ui/src/view/page-form-model.test.ts:169-174,323-`, `core/src/runtime/screen-instance.test.ts:396-,410-,559-`, `screen-runtime.test.ts:57,270`, `screen-refresh.test.ts:115-210`. При подъёме правится только общий `TASKS` фикстуры, остальное — когда код экрана начнёт строить Ar из строки (Ф4).
- **UI-11:** `visible: true` у `getUser` без экрана даёт нарушение в графе примера (`packages/chat-ui/testing/example/example-graph.test.ts:17-24`, `examples/web/src/server/example-web-graph.test.ts:35`, `chat-graph-provider.test.ts:119`, `page-graph-provider.test.ts`) — поэтому подъём идёт вместе с UI-модулем `users` в Ф2.
- `getUser` в `chat-ui/src/community/communities.test.ts:1443` — `system` остаётся в `callers`, поведение не меняется.

### Задача подъёма (Ф2, первая задача; решения orchestrator)

Репо `~/dev/tools/dmg/dmg-ui`, база `4a001bb`. Автор — `general-purpose` (Sonnet, `high`), по образцу; TDD: сначала переписанные и новые тесты красные, затем реализация.

1. **Зависимость:** peer `^0.6.3`, dev `#v0.6.3`, `bun install` (обновлённый `bun.lock`).
2. **Глубокий путь → стабильный вход** `dmg-core/testing/example` в двух `client-domain.test.ts`; тест «строка выхода `listTasks` — не state» **инвертируется** в «строка выхода `listTasks` восстанавливается `TaskAr.readonly`»; `rowsOnWire` — по возможности через настоящий `listTasks`.
3. **Фикстуры:** общий `TASKS` в `packages/core/testing/ui-runtime-fixture.ts` — полный state задачи. Прочие подставные ответы не трогаются (Ф4).
4. **UI-модуль `users` — минимальный, только в наборе** `ExampleUiSetDef` (в приложения UI беседы, страницы и Telegram не входит — UI-06, UI-07 его не видят; ссылку из «Назначенных мне» и место в приложениях даёт бриф Ф2): экран `userCard` (`params: { userId }`, `reads: [GetUserUcDef]`, данные — выход `getUser`, действие `close` → выход `closed`, пример), код экрана `UserCardScreenCode` (загрузка `getUser` по `params.userId`), сторис `viewUser` (`callers: ['user']`, `start` и единственный экран — `userCard`, исход по выходу `closed`), `UiModuleDef` `users`, загрузчик в `exampleCodes` и поле подмены в `ExampleCodeOverrides`, экспорт из `testing/example/index.ts`. Раскладка — как `todo/`: `packages/core/testing/example/users/`.
5. **Ожидания «visible у шести UC»** → семь (`getUser`): `packages/core/testing/dmg-core-example.test.ts`, текст DEBT-UI-14 в `debt.md`. Снимки графа, затронутые новым модулем, — обновить осознанно (сверить diff снимка: только узлы `users`).
6. **Гейт:** `bun run check` пакета зелёный; тестов не меньше 4365 + новые; изменённые и инвертированные — списком в отчёте.

Правила: UI-01, UI-02, UI-04, UI-11, UI-12, UI-13, UI-14, UI-19, UI-20, UI-23; TST-08.

## Внешние зависимости

Нет: чужих Def, inbound-событий, новых `dependsOn` и npm-пакетов. `users → todo` недопустима (цикл, ARC-05).

## Правила (ID `docs/reference/rules.md`)

D-69, D-72, D-45, D-74, D-58, D-43, D-101, D-103, D-57; ARC-04, ARC-05, DOM-01, DOM-04, DOM-05, DOM-15, DOM-17, DOM-18, MAN-02, MAN-11, MAN-14, ERR-02, ERR-03, API-01, API-05, API-07, TST-02, TST-04, TST-05, TST-08, TST-09, CODE-04. Новых правил нет.

## Документы

По `docs:impact`:
- `docs/concepts/domain.md` — по смыслу не затронут → `verified: <sha кода>`.
- `docs/concepts/reading-a-module.md:30` — «Контракт … Def UC, события и ошибки» дополнить «и Ar, Policy, правила по нужде адаптеров (D-69, D-104)».
- `docs/reference/testing.md:55` — состав входа `dmg-core/testing/example`: + Ar, Policy, правила задач, `OPEN_TASKS_LIMIT`.

Без `covers:`, руками:
- `docs/decisions.md` — **D-104**.
- `docs/guides/use-case.md:96` — выход `v.array(TaskState)`, выборка по субъекту; `:40` — формулировка про `checkPolicy` (С-2).
- `docs/guides/facade.md:35` — `getUser`: `callers: ['system','user']`, Policy `canView`, ответ `{ userId, active }`.
- `docs/guides/module.md:18,30-31` — образец контракта: `todo/contract.ts` отдаёт Ar/Policy/Rules с JSDoc.
- `docs/guides/policy.md:49` — `user.policy.ts` (`canView`, `Rule.anyOf` + `Rule.hasRole`) вторым образцом.
- `README.md:104` и `llms.txt:47` — состав входа `dmg-core/testing/example`.
- `docs/index.md`, `docs/process.md`, `docs/reference/rules.md`, `debt.md` — без правок.

### D-104 (черновик)

**D-104. Учебное приложение: вход отдаёт Ar, Policy и правила задач; query задач отдают state; `getUser` открыт человеку по праву.** Версия `0.6.3`. Уточняет D-101 и D-103; опирается на D-69, D-72.
- **Вход.** `dmg-core/testing/example` (через `todo/contract.ts`) отдаёт `TaskAr`, `TaskPolicy`, `TaskRules`, типы `TaskCtx`, `TaskBatchCtx`, `OwnerTasksCtx`, `AssigneeCtx` и `OPEN_TASKS_LIMIT` — клиентскому коду адаптеров (домен на фронте, D-72). Схема и тип state, `TaskArDef` и DCS остаются внутри модуля (D-69).
- **Выход query.** `listTasks` и `listAssignedTasks` отдают `TaskState` (раньше 3 и 4 поля): строка восстанавливается `TaskAr.readonly`, `version` годится для D-57. Выборка прежняя — по субъекту вызывающего: чужие state не отдаются. Исполнитель видит state чужой задачи — что он вправе с ней делать, решает `canManage` и сервер. `title` (`F.sensitive`) уходит открытым текстом: маска действует только в логе; поле оставлено осознанно — его показывает экран.
- **`getUser`.** `callers: ['system', 'user']`, `visible: true`, Policy `UserPolicy.canView` — сам пользователь или администратор (участник общей задачи не входит: модуль `users` не зависит от `todo`). Системный вызов проходит без Policy: право на операцию решил вызывающий (резолвер, `assignTask`, D-58) — `GetUserUc` переопределяет `checkPolicy`. Существование uuid различимо по коду отказа (`USER_NOT_FOUND`/`ACCESS_DENIED`), как у `getTask`.
- **Отвергнуто:** вход глубокими путями (D-101); второй query UC под клиента рядом с `listTasks` (два UC на один смысл, D-UI-93); `getUser` с `allowAll` для человека — чужой пользователь читается по uuid; право «участник общей задачи» — требует `users → todo` (цикл).

*Почему:* внешнему пакету (`dmg-ui`, домен на клиенте, D-UI-93) нужно собрать Ar и посчитать правила по ответу query, а карточке пользователя в UI-модуле — открытый человеку `getUser`.

## Критерии приёмки

1. `bun run check` в `~/dev/tools/dmg/dmg-core` зелёный (lint, `tsc`, `bun test`, `docs:covers`, `docs:jsdoc`); тестов не меньше 2061, убранные и переписанные — списком; `bun run docs:covers --strict` без предупреждений.
2. `bun run e2e` зелёный.
3. Red-тесты были красными до реализации; на `UserPolicy.canView` — allowed и denied (TST-02); матрица `getUser` полная; «чужие state не отдаются» — на реальном JSON-репозитории.
4. Стабильный вход содержит `TaskAr`, `TaskPolicy`, `TaskRules`, `OPEN_TASKS_LIMIT` и **не** содержит `TaskState`, `TaskArDef`, `UserAr`, `UserPolicy`.
5. `EX/app/example-app.test.ts:119-146` зелёные без правок; нет `if` по полям state в реализациях (API-01); JSDoc новых экспортов «кто и зачем».
6. D-104 в `docs/decisions.md`; документы обновлены либо `verified`; ссылок на трек в комментариях кода нет.
7. Релиз: отдельный коммит `chore(release): v0.6.3`; тег и push после зелёных `check` и `e2e` (подтверждено, `q_4j75sebiwc`) и ответа по С-1.

## Риски

- **С-1** меняет форму Policy `getUser`; до ответа релиз не выполняется.
- **Выход query без `v.pick`:** безопасность держится только на выборке; тест «чужие state не отдаются» обязателен.
- **Состав стабильного входа:** `export *` двух контрактов — конфликт имён при росте; сейчас пересечений нет.

## Отчёты

**Тесты (`dmg-test-designer`, Sonnet).** Red: 2063 pass, 25 fail, 1 error (нет модуля `user.policy`); `tsc` — 7 ошибок от отсутствующей реализации. Переписаны: `app/todo/task/uc/list-tasks.uc.test.ts`, `list-assigned-tasks.uc.test.ts` (полный `view()`), `app/todo/todo.module.test.ts` (smoke — `toMatchObject` с `ownerId`, «чужие state не отдаются» на `TaskJsonRepo`), `screen/screen.test.ts`, `runner/example-cli.test.ts`, `users/user/uc/get-user.uc.test.ts`, `app/users/user/uc/get-user.uc.test.ts` (матрица из 10 строк); новые — Def-тесты двух query, `user.policy.test.ts`, сценарии `example-entry.test.ts` и `example-app.test.ts`. Ничего не удалено.

**Автор (`dmg-domain-author`, Opus).** Зелёный: `check` — 2092 pass, `e2e: ok`. Отступления (приняты ревью): `src/graph/domain/app-graph.test.ts` — «visible у семи UC»; JSDoc `GetUserUcDef` в `users/contract.ts` и комментарий `app/example-caller-resolver.ts:28` — прежние тексты стали бы ложью; в `GetUserUc` — четвёртый параметр типа `ExampleUser`.

**Подъём `dmg-ui` (`general-purpose`, Sonnet, `high`) — `dmg-ui bbe3929`.** `check` — 4383 pass, 20 снимков, 205 файлов (+18). Модуль `users` (`userCard`, `viewUser`) — только в наборе. Инвертирован тест «строка `listTasks` — не state»; `rowsOnWire` — через `listTasks`. Ожидания состава набора правлены в 7 файлах вне перечня (граф ядра, UI-11, `ui-set-def`, `code-loaders`, `chat-examples`, `page-urls`, PG-06). Отступление: фикстура `TASKS` не тронута — `TaskRows` читает три поля (принято orchestrator). Снимки не менялись. Кандидаты в чистку (в Ф2 — автору): `packages/core/testing/example/users/user-card.test.ts`, тест «пример Def подходит под схему» — повтор UI-20; `client-domain.test.ts:93-132` — DEBT-UI-49; `dmg-core-example.test.ts:82-102` — DEBT-UI-14. Ревью — в ревью фазы 2.

**Ревью (`dmg-reviewer`, Opus).** `error` нет. Выборка по субъекту и обход `checkPolicy` проверены тестами по-настоящему. Warning: D-104 не упоминает расширение D-43; `docs/reference/caller.md:38` не обновлён; CODE-04 — позиция `D-NN` в двух JSDoc. Info: пересказ кода в JSDoc `GetUserUc`, `UserCtx` без потребителя. Кандидаты в чистку убраны в срезе: у `dmg-core` нет реестра долга тестов, а реестр u7-school сверяет только файлы проекта (ARC-12). Кандидат в машинную проверку: позиция `D-NN` в JSDoc (CODE-04), повторилось трижды.
