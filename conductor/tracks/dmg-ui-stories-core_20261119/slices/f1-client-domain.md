# Бриф Ф1: домен на стороне клиента (`f1-client-domain`)

Черновик — `dmg-tech-lead` (Sonnet, `high`), принят orchestrator 2026-11-19. Измерения сборки — `Bun.build` (target browser, metafile) на `dmg-ui` `1dd3388` с `dmg-core` `v0.6.2`.

## Границы

- Репо `~/dev/tools/dmg/dmg-ui`. Трогаем только:
  - новый тест сборки `examples/web/src/server/client-domain.test.ts`;
  - новый тест-прототип `packages/core/testing/client-domain.test.ts` (место — как `dmg-core-example.test.ts`);
  - по выбору автора — сегменты `dmg-core/src/testing/example/app/` и `/runner/` в `FORBIDDEN_SEGMENTS` (`examples/web/src/server/client-bundle.const.ts`) с тестами в цикле `segments` (рекомендовано: нарушение называет `ExampleApp` явно);
  - запись D-UI-93 в `docs/decisions.md`; пометка п. 1–2 в `discussion.md`.
- Код ядра, каналов, примеров не меняется. `dmg-core` в Ф1 не меняется: список «нужно от `dmg-core`» — в срез-патч между Ф1 и Ф2.
- u7-school: п. 9 `queue.md` (итог ФР-2) — orchestrator.

## Ответы разведки

### 1. Сборка

| Что собираем | Входов | Из `dmg-core/src/app/` | `node:*` | `Bun.`/`process.` |
|---|---|---|---|---|
| `import * as e from 'dmg-core/testing/example'` или использован `ExampleApp` | 108–110 | 26 (+20 из `testing/example/{app,runner}/`) | path, crypto, fs/promises, buffer, util, stream, events | есть, ~1,1 МБ |
| именованные контракты (`ListTasksUcDef`, `TaskErrors`, `GetUserUcDef`) со стабильного входа | 20 | 0 | нет | нет |
| `TaskAr`, `TaskPolicy`, `TaskRules` глубоким путём `dmg-core/testing/example/todo/index` | 22 (~60 КБ) | 0 | нет | нет |
| то же + `exampleCodes` из `dmg-ui/testing` | 97 | 0 | нет | нет |

- `ExampleApp` выкидывается tree-shaking'ом благодаря `sideEffects:false` в `dmg-core/package.json` — только при именованных импортах. Держится на сборщике → нужен тест.
- `TaskAr`, `TaskPolicy`, `TaskRules` на стабильном входе нет (`src/testing/example/index.ts:5-11` отдаёт только `todo/contract.ts`; шапка `todo/contract.ts:1-5` — «Ar, Policy сюда не входят», хотя D-69 и `docs/guides/module.md:18` разрешают их для адаптеров).
- Глубокий путь сборка пускает, но сканер `checks/core-import-scanner.ts` (зоны примера и `examples/web`) допускает только точный `dmg-core/testing/example` → нужен патч `dmg-core`.
- `TodoModuleDef` уже тянет Ar/Policy/Rules в клиентскую сборку (`task.policy.ts` среди входов `examples/web`): не хватает только имён.
- В браузер попадает `@valibot/to-json-schema` (через `AggregateDef`) — вес, не нарушение.

### 2. Восстановление объектов домена

D-72: выход query несёт state, клиент делает `TaskAr.readonly(row)` (`aggregate.ts:55`). Проверено:

- `TaskAr.readonly` на строке `listTasks` бросает (нет `createdAt`, `updatedAt`; выход `list-tasks.uc.ts:17` — 3 поля). `listAssignedTasks` — 4 поля, тоже мало.
- `getTask` отдаёт полный `TaskState`, но `callers:['system']`: браузер не вызовет, `visible` ложь (UI-12).
- Полный state из JSON восстанавливается: `canManage` — allowed у владельца и админа, denied с `denyMessage` у чужого; `withinOpenLimit.check` на 3 открытых → `TASK_TOO_MANY_OPEN {limit:3}`.

| Вариант | Цена | Итог |
|---|---|---|
| **A.** Выход `listTasks` = массив `TaskState`; клиент `TaskAr.readonly(row)` | патч `dmg-core`; в браузер уходят `ownerId`, `assignment`, `completedAt`, `version` (`version` нужен для D-57); правка фикстур `StubUcPort.answer(ListTasksUcDef, …)` (~15 файлов, напр. `ui-runtime-fixture.ts:147`) | **принят** |
| B. Новый query UC рядом с `listTasks` | аддитивно (прецедент D-103), но два UC на один смысл | отвергнут |
| C. Частичный restore (нули в `createdAt`/`updatedAt`) | ложные данные в Ar | отвергнут |
| D. Клиентская копия `isOwnedBy`/`isOpen` | второй источник правила (D-69, DOM-18) | отвергнут |

Принцип D-UI-93: выход query «для правил клиента» несёт state, из которого Ar восстановим (схема state или надмножество). Какие поля безопасны — решение автора домена по сценарию (D-72). Новых механизмов в `dmg-ui` нет.

### 3. Субъект

- Сервер: вызывающий строится на каждый вызов (`CallerSource.resolve(trace)` → резолвер проекта; учебный `ExampleCallerResolver.resolve` → `UserCaller({uuid, hasRole})`). Субъект Policy — `caller.subject()` (у заместителя — замещаемый), `person()` — исходный человек. Код экрана видит только `Place`; `RenderContexts.of(uuid, trace)` собирает `RenderContext` = место + `delegate`/`readOnly`.
- Беседа зовёт `RenderContexts.of` на каждое открытие и показ (`conversation-screens.ts:227,315`) — субъект свежий, in-process.
- Страница получает `RenderContext` один раз в `hello` (`page-host.ts:70`, `page-messages.ts:95`, схема строгая).
- **Решение:** субъект — часть контекста вызова (ФР-8).
  - Беседа: объект из `Caller.subject()` как есть.
  - Страница: `hello.context` получает необязательное поле `subject` (JSON); сервер строит его функцией проекта `toWire(subject)`, клиент восстанавливает `revive(wire)` проекта (`PageClientSpec`); тип один на оба канала.
  - Wire — строгая схема valibot проекта, только то, что читают правила (учебный: `{uuid, roles}` → `{uuid, hasRole}`). Профиль и почта не уходят; у заместителя уходит субъект-принципал, `person` — нет.
  - Смена роли: объект неизменяем, заменяется целиком — беседа на следующем показе, страница — новое соединение или серверное сообщение `context` (механизм — бриф Ф4). В D-UI-93 — направление «новый субъект = новый контекст».
  - Проверка в UI — только показ; сервер перепроверяет каждый вызов.
- Учебному набору патч ради субъекта не нужен (`ExampleUser = {uuid, hasRole('admin')}`). Типизация субъекта у `ScreenCode` — Ф4.

### 4. Сценарий 6 на `MemoryPageHistory`

Сегодня закреплено поведение, совпадающее с болью источника: `PageHistory.isStep` (`page-history.ts:122`) — любое изменение адресов областей = `push`. Тесты `page-client.test.ts:3735`, `:3954`, `:4336`, `:4354`, `page-history.test.ts`: открытие окна — запись, закрытие — ещё запись, `history.back()` возвращает окно. Новый порт не нужен. В Ф1 сценарий не пишем; в D-UI-93 — ссылка на эти тесты как «пересматриваются в Ф3». Беседа по D-UI-53 уже даёт школу.

### 5. Глубина правок каналов при смене типа вида

Булев `available` в `ActionView` (`outcome.types.ts:50`) и `LocalView` (`:58`). Читают: core — `screen-unit.ts:178-189,197`, `screen-instance.ts:173`, `action-run.ts:67`, `screen-logic.ts:106`, `screen-code.ts:59`; chat-ui — 3 места; web-ui — 4; example web — 2; tg-bot — 0 (через composer chat-ui). Тесты: 44 строки в 8 файлах (core 20/3, chat-ui 6/2, web-ui 18/3, tg-bot 0). Вывод: переходник «три ответа → булев» в core первым шагом Ф4 уместен.

### 6. Разбор схемы в описание поля (ФР-2)

Подтверждено: `dmg-ui`, `packages/core/src/schema/`, отдельный класс без знания UI, читает valibot напрямую (как `ActionInput.fields()`, `action-input.ts:30`). JSON Schema не годится: теряются сообщения pipe-действий и `v.metadata`. Релиз `dmg-core` ФР-2 не требует. Перенос в `dmg-core` — по триггеру второго потребителя (`dmg-cli`). DEBT-UI-2 зависит от DEBT-3 `dmg-core` — сверка Ф5.

## Шаги

1. **`dmg-test-designer`:**
   - Тест сборки `examples/web/src/server/client-domain.test.ts` на `ClientBundle.build({entry, files})` (виртуальный вход, как `client-bundle.test.ts:132-139`; `ClientBundle` не менять).
     - Зелёный: вход импортирует `TaskAr`, `TaskPolicy`, `TaskRules` из `dmg-core/testing/example/todo/index` и `exampleCodes` из `dmg-ui/testing` и **использует** их в `export const`. Проверки: `ClientBundle.violations(bundle)` пусто; в `inputs` есть `task.policy.ts`, `task.rules.ts`, `task.ar.ts`; нет `dmg-core/src/app/` и `testing/example/{app,runner}/`; `bundle.outputs === 1`.
     - Красный 1: тот же вход + `import { readFileSync } from 'node:fs'; export const f = readFileSync;` → нарушение называет `node:fs`.
     - Красный 2: `import { ExampleApp } from 'dmg-core/testing/example'; export const a = ExampleApp;` → нарушения `dmg-core/src/app/`, `node:*`, `Bun.`/`process.`.
     - После патча `dmg-core` глубокий путь заменить стабильным входом.
   - Прототип `packages/core/testing/client-domain.test.ts` (TST-04: тесты 10–20 строк, без таймеров):
     1. Сервер: `ExampleApp` (`mode:'test'`, `useTempDir`, как `dmg-core-example.test.ts`) создаёт задачи, state — через `getTask` от `SystemCaller`.
     2. «Провод»: `JSON.parse(JSON.stringify(state))`.
     3. Клиент: `TaskAr.readonly(row)`; `TaskPolicy.rules.canManage.evaluate(subject, {task})` для владельца, чужого и админа (субъект по wire `{uuid, roles}` → `revive`); `TaskRules.rules.withinOpenLimit.check({ownerTasks})` на 3 открытых → ошибка с `ErrorText.of(error).summary`.
     4. Смена роли: другой `revive` — другое решение.
     5. Доказательство: `TaskAr.readonly` на строке выхода `listTasks` бросает.
     6. Сервер перепроверяет: `completeTask` от чужого → `ACCESS_DENIED`.
   - Импорты Ar/Policy/Rules в тестах — глубокий путь (тесты вне зон сканера). После Ф4 дубли с тестами помощников — кандидат TST-08.
2. **Автор (Opus):** тесты зелёные; D-UI-93; пометка п. 1–2 в `discussion.md`; список «нужно от `dmg-core`» в D-UI-93.
3. **Аудит (Sonnet):** перечень в критерии 5.
4. **Ревью (Opus).**

## Было → станет

Продуктового кода в Ф1 нет. Артефакты: 2 теста, D-UI-93, пометка в `discussion.md`. Видимое поведение не меняется.

D-UI-93 (следующий свободный; в `dmg-core` следующий — D-104) записывает:
- домен на клиенте = выход query, из которого Ar восстановим (вариант A), правила считает клиент;
- субъект — контекст вызова, wire через `hello` и `revive` проекта; смена роли = новый субъект;
- сборка: вход и условия tree-shaking, тест;
- ФР-2: класс в `dmg-ui`, перенос по триггеру;
- пересматриваются в Ф3: D-UI-81, D-UI-82.

## Сохраняемое поведение

- 4365 тестов и 20 снимков зелёные.
- `client-bundle.test.ts` не меняется, если сегменты не добавляются; добавленные — с тестами в цикле `segments`.
- `dmg-core` `example-entry.test.ts` — `arrayContaining`: добавление экспортов безопасно.

## Список «нужно от `dmg-core`» (срез-патч до Ф2 → `v0.6.3`; тег и push — вопрос Нурболату без таймаута)

1. Стабильный вход `src/testing/example/index.ts` (через `todo/contract.ts`, D-69, JSDoc «кто и зачем», D-74) отдаёт `TaskAr`, `TaskPolicy`, `TaskRules`, типы `TaskCtx`, `TaskBatchCtx`, `OwnerTasksCtx`, `AssigneeCtx`, `OPEN_TASKS_LIMIT`, схему и тип `TaskState`. Шапка `todo/contract.ts:1-5`; тест — `example-entry.test.ts`.
2. Выход `ListTasksUcDef` (`list-tasks.uc.ts:17`): `v.array(TaskState)` вместо `v.pick(…, ['uuid','title','status'])`.
3. Для UI-модуля `users` (Ф2): `GetUserUcDef` — `callers:['system']`, `visible` не задан → UI-01, UI-12, UNAUTHORIZED. Нужно `callers:['system','user']` и `visible:true` (точная форма — патч-срез; подтверждает бриф Ф2 — фиксируется сейчас, чтобы патч был один).
4. Решение `D-104` в `docs/decisions.md` `dmg-core`; документы — по `docs:impact` (напр. `docs/guides/module.md:18`).

## Открытые вопросы

Стратегических (меняющих «Утверждено» источника) нет. Решено брифом, переигрывается дёшево:
- субъект в `hello.context` полем, а не отдельным query UC (ФР-8 — контекст вызова);
- вариант A: поля state уходят в браузер; для `school` — решение по D-72 на каждом агрегате;
- механизм смены роли на странице — Ф4.

## Правила (ID)

- `dmg-core`: D-72, D-69, D-44, D-45, D-39, D-57, D-101, D-103; DOM-18, DOM-01, DOM-05, DOM-16, ARC-04, TST-04, TST-05, TST-07, TST-08, TST-09 (тест платформы — отклонение с пометкой, как `dmg-core-example.test.ts`), CODE-04.
- `dmg-ui`: D-UI-11, D-UI-41, D-UI-53, D-UI-81, D-UI-82, D-UI-85, D-UI-89, D-UI-90, D-UI-91; UI-01, UI-12. Новых правил в Ф1 нет; следующий свободный — `UI-24`.

## Документы

- `dmg-ui`: `docs/decisions.md` (D-UI-93), `discussion.md` (п. 1–2 решены; удаление — Ф8). `llms.txt`, гайды — Ф8.
- u7-school: `queue.md` п. 9 (orchestrator).
- Документы `dmg-core` — в патч-срезе.

## Критерии приёмки

1. Оба теста зелёные; тест сборки красный на подложенном `node:fs` и на использованном `ExampleApp`.
2. Прототип: решения владельца, чужого и админа; текст отказа правила лимита; `readonly` на строке `listTasks` бросает; смена роли меняет решение; сервер отказывает чужому `completeTask`.
3. D-UI-93 отвечает на п. 1–2 источника, ссылается на D-72; список «нужно от `dmg-core`» в нём.
4. `bun run check` `dmg-ui` зелёный, тестов не меньше базы.
5. Аудит без `error`: что уходит в `hello.subject` (uuid и роли, не профиль); что в `TaskState` (`ownerId`, `assignment`, `title` — `F.sensitive` маскирует только лог, не транспорт); не раскрывают ли `denyMessage` и `payload` ошибки правил лишнего; сервер перепроверяет каждый вызов.

## Отчёты

### `dmg-test-designer` (Sonnet)

- Файлы: `examples/web/src/server/client-domain.test.ts` (3 теста), `packages/core/testing/client-domain.test.ts` (6 тестов); 9 pass по отдельности, biome и tsc чисты.
- «Краснота» проверена временной поломкой: без проверки `node:*` падают красные 1 и 2; без запретных сегментов — красный 2; без роли admin в wire — сценарии 2 и 4; `completeTask` от владельца — сценарий 6; две задачи вместо трёх — сценарий 3.
- Расхождения с брифом:
  1. `getTask` от голого `SystemCaller` → `ACCESS_DENIED`: `canManage` требует субъекта; нужен `new SystemCaller(ref, ownerCaller)`. Чтение в обход субъекта невозможно.
  2. `violations` печатает regex-источник (`Bun\.`, `process\.`), проверка — по этим подстрокам.
  3. `ExampleApp` ловится уже сегментом `dmg-core/src/app/`; сегменты `testing/example/{app,runner}/` — ради явного имени в нарушении.
- Гейт orchestrator: 4372 pass, 2 fail — `track-references` (упоминание «Ф1» в коде) и `rule-catalog` (ссылка на ещё не записанное D-UI-93). Переданы автору.

### Автор (`general-purpose`, Opus, `high`)

- Убраны ссылки на трек из тестов; D-UI-93 в `docs/decisions.md` (раздел «Граница с клиентом»); пометки п. 1–2 в `discussion.md`; сегменты `dmg-core/src/testing/example/app/` и `/runner/` в `FORBIDDEN_SEGMENTS` + 4 теста в цикле `segments`. `check`: 4378 pass.

### Аудит (`dmg-security-auditor`, Sonnet)

`error` нет. Warning: предупреждение про `F.sensitive` (уходит в браузер, `title`); выход query для клиента — выборка по субъекту; нет теста «`getTask` без человека — `ACCESS_DENIED`». Info: `denyMessage` и `payload` лишнего не раскрывают — принцип записать; тест «`toWire` не отдаёт лишнего» — Ф4; тест сборки прогонять при подъёме тега `dmg-core`.

### Ревью (`dmg-reviewer`, Opus)

- `error`: в перечне п. 1 экспорт схемы и типа `TaskState` противоречит D-69 → убран.
- `warning`: уточнение D-UI-11 (субъект — да, вызывающий — нет); D-UI-72, D-UI-88 и DEBT-UI-44 (личность в `hello`); формат (*Почему*, «Уточняет»); `person()` → `actor` у заместителя; «система читает от имени человека» — только учебный `getTask`; `GetUserUcDef` с `allowAll` даёт перебор uuid; слабая проверка текста отказа.
- Вопрос: `listAssignedTasks` тоже не восстанавливается → orchestrator: включить в тот же патч.
- Кандидат в чистку: сценарии правил в прототипе дублируют тесты `dmg-core` → DEBT-UI-49 `dmg-ui` (перенесено из T-DEBT-21: реестр u7-school сверяет только файлы проекта).

### Правки (автор, Opus)

Все 15 пунктов ревью и аудита сделаны: перечень без `TaskState`, `listAssignedTasks` в п. 2, Policy для `getUser`, принцип о тексте отказа, `F.sensitive`; пометки у D-UI-11, 72, 88; DEBT-UI-44 — погашен частично; тест «`getTask` без человека»; текст отказа — литералом. `check` orchestrator: 4379 pass, 0 fail, 20 снимков. Коммит `dmg-ui` `d952dfa`.

