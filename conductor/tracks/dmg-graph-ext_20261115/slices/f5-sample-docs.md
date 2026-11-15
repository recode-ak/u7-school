# Бриф среза: dmg-core/f5-sample-docs

## Расхождения плана и spec с кодом (до red-тестов)

1. **Пишет документы не `documentarian`.** По описанию роли (`.claude/agents/documentarian.md:12`) он только читает и выдаёт список расхождений. Задача плана «S (`documentarian`) — сверка … и простановка `verified:` …; справочник графа, гайд …» на деле делится на три шага:
   - аудит `documentarian` (S);
   - автор документов (O): новые документы, правки, `verified:`, хвосты JSDoc;
   - повторный аудит `documentarian` перед релизом — это критерий 8 spec.
2. **Документов с предупреждением `docs:covers` — 14, строк предупреждений — 25.** План называл «17 + `concepts/manifests.md`». Пересчитано запуском `bun run docs:covers` на `d456083`, перечень — в разделе «Документы». После коммита образца добавятся предупреждения `reference/testing.md` (`src/testing/**`); прочие `covers:` образец не задевает (`docs:impact`: `concepts/manifests.md`, `reference/testing.md`).
3. **ФР-13 частично закрыт в Ф2–Ф4:**
   - решения D-92…D-99 (`docs/decisions.md:300-403`);
   - правила ARC-13, MAN-15, MAN-16 (`docs/reference/rules.md:53,97,98`);
   - признаки в `reference/manifests.md:24-26`, строки графа под таблицей §4 (`:55-56`);
   - строка про `graph` в `guides/project.md:39`, строка про `EventSubscriber` в `guides/event-reaction.md:20`.

   Чего нет:
   - справочника графа и гайда расширения;
   - строк в `llms.txt` и в скиле `dmg-architecture`;
   - факта про `ErrorText` вне D-99: в `reference/errors-result.md` его нет, `transport.md:73` пишет «текстом из `label`/`denyMessage`»;
   - самой команды `graph` в `README.md`: есть только строка подпути `:99`, отдельного «раздела команд» в README нет.
4. **`rules.md` и решения в Ф5 менять не нужно.** Новых правил пакета нет: `SCR-01` — правило учебного поставщика, его префикс не входит в `RULE_RE` (`scripts/docs-check.ts:27`). Новых D-NN нет. Свободный номер — D-100 (`git grep` пуст).
5. **ФР-9 закрыт не полностью.** `DeclaredSet` «которым пользуются и `UnitOfWork`, и расширение», но вне UoW им никто не пользуется (`src/app/uow/declared-set.ts`). Образец это закрывает (Р-5).
6. **Обещание брифа Ф4 о ребре к событию.** В `f4-extension-points.md:109`, Р-7: «связь с событием рисует поставщик (Ф5)». Поэтому кроме `uses` нужен вид ребра `listens` (Р-2).
7. **Конфиг проверок собирается тремя способами:**
   - D-97 (`docs/decisions.md:362`): «конфиг проверок собирается из входа графа (`{ ...ExampleGraph, layout }`)»;
   - `src/testing/example/example.arch.ts:10-19` собирает его из `def: ExampleAppDef`;
   - каркас `init` ведёт два списка: `scripts/arch-check.ts` с `def:` (`src/cli/scaffold/project-files.ts:239-245`) и отдельный вход графа (`:268`).

   Из-за последнего поставщик с правилами, добавленный в `providers` входа графа, как советует шаблон (`:265`), в `arch:check` молча не попадает (Т-1).
8. **Порядок коммитов для критерия плана.** Критерий «`git diff --stat src/graph src/arch` за задачу образца пуст» требует, чтобы правка JSDoc `src/graph/domain/graph-app.types.ts:6` ушла в коммит документов, а не образца. Правка только в комментарии, на свежесть `docs:covers` она не влияет (`lastCodeChangeAt`, `scripts/covers-check.ts:96-112`).
9. **Критерий плана `grep -rn "ARC-13\|graph.json\|AppDef" docs/reference llms.txt` слабый:** `ARC-13` и `AppDef` он находит уже сейчас (`rules.md`, `manifests.md`, `naming.md`). Замена — критерии 9–10 ниже.
10. **Что требует `docs:covers --strict`.** Код выхода 1 при любом предупреждении «менялся позже документа» или ошибке пути (`scripts/covers-check.ts:115-118`). Обычный `check` предупреждения пропускает. `--strict` — п. 1 чек-листа `RELEASING.md`. Документ свеж с позднего из двух моментов: коммита своей правки и коммита из `verified:`. Значит:
    - правленый документ свеж сам;
    - нетронутый документ получает `verified: <последний коммит кода>`, и этот коммит должен быть позже всех коммитов кода фазы.
11. **Устаревшие строки про конфиг:** `llms.txt:45` и `README.md:74` описывают `ArchApp` как «модули и их раскладку», без `AppDef` и входа графа (наблюдение ревью Ф2, `f2-app-def.md:433`).

## Границы

- Репо пакета `~/dev/tools/dmg/dmg-core`, база `d456083` (2025 тестов).
- **Образец (коммит A):**
  - новый каталог `src/testing/example/screen/**`;
  - `src/testing/example/example.arch.ts` (Р-7);
  - `scripts/consumer-e2e.sh` (Р-8).
- **Каркас (коммит A2, только при Т-1 = Б):** `src/cli/scaffold/project-files.ts` (`archCheck()`), ожидания `'def: AcmeAppDef'` в `project-scaffold.test.ts:221` и `project-scaffold.monorepo.test.ts:250`, строка `docs/guides/project.md:38`.
- **Документы (коммит B):** `docs/**`, `llms.txt`, `README.md`, `skills/dmg-architecture/SKILL.md`, JSDoc `src/graph/domain/graph-app.types.ts:6`.
- **Выпуск (коммит R):** `package.json` — только `version`.
- **Не трогать:**
  - ядро графа и `src/graph/**` (кроме JSDoc в коммите B);
  - `src/arch/**`, `src/app/**`, `src/kernel/**`, `src/domain/**`;
  - `example.app.ts`, `example.graph.ts`;
  - учебный домен `todo/`, `users/` и `example/app/**`: файлы в `app/` расширят точный список в `arch-checker.test.ts:86-108`;
  - `src/testing/index.ts` (Т-2), `bun.lock`, весь u7-school.

## Решения брифа

Прототип в scratchpad собран без правки пакета: граф с экраном, `SCR-01` в отчёте `reportArchCheck` с кодом 1, цепочка в логе операций, `dmg-core graph` дважды с совпавшим `sha256`. Сигнатура `dispatch` из Р-5 проверена `tsc` вместе с `@ts-expect-error` на чужой модуль и неверный вход.

**Р-1. Состав `src/testing/example/screen/`.** Импорты — только публичные входы `#core/index`, `#core/app/index`, `#core/graph/index`, `#core/arch/index`, плюс учебные `../todo/contract`, `../example.app`, `../example.arch`, `../app/example-caller-resolver`, `../shared/app-user`. Это доказывает, что расширение делается снаружи пакета.

| Файл | Что |
|---|---|
| `screen-def.ts`, `screen-def.types.ts` | `ScreenDef extends Def` (ФР-9), `AnyScreenDef`, `ScreenSpec` |
| `screen-kinds.ts` | `SCREEN_PROVIDER`, `SCREEN_ROOT`, `SCREEN_KINDS` — данные, как `DOMAIN_KINDS` |
| `screen-provider.ts` | `ScreenProvider implements GraphProvider` |
| `screen-rule.ts` | `ScreenWithoutUcRule implements GraphRule` (`SCR-01`) |
| `screen-session.ts` | `ScreenSession` — подписка и вызовы только объявленного |
| `tasks.screen.ts` | `TasksScreenDef` — манифест экрана |
| `tasks-screen.ts` | `TasksScreen` — код экрана: обновляет список по событию |
| `screen.graph.ts` | `ScreenGraph: GraphApp` и `export default` — вход `dmg-core graph` |
| `screen.arch.ts` | `ScreenArch: ArchApp` |
| `screen.test.ts` | приёмочный тест (раздел «Red») |

Суффиксы `.uc.ts`, `.er.ts`, `.ar.ts` не использовать: на них висят плагины biome примера.

**Р-2. Поставщик «экран».**
- Имя поставщика — `example-screen`, версия — константа `'1.0.0'`. У настоящего поставщика это версия его пакета, как `DomainProvider.version` (`src/graph/domain/domain-provider.ts:27`).
- Виды узлов: `uiApp` («Приложение UI») — корень, и `screen` («Экран»). Виды рёбер: `uses` («Вызывает UC»), `listens` («Слушает событие»). Схем свойств нет, `props` равен `{}`.
- Отдельный корень `SCREEN_ROOT = 'example-ui'`: по `system-landscape.md` §3 приложение UI — не часть доменного приложения. Под корнем `example` экраны столкнулись бы с именами модулей (`duplicate-node` → нарушение ARC-13 «граф не собран»).
- `id` экрана — `example-ui/<name>`. Узел `example-ui` — это само приложение UI, а не группа по виду, которую D-95 отверг.
- Ссылки на домен идут только через `new DomainIds(app)`: `ids.operation(uc)` даёт `example/todo/listTasks`, `ids.event(e)` — `example/todo/task/created` (`src/graph/domain/domain-ids.ts:38-44`).
- `contribute()` без аргументов, как требует порт (`src/graph/graph-provider.ts:11-17`): приложение передаётся в конструктор.

```ts
export class ScreenProvider implements GraphProvider {
  readonly name = SCREEN_PROVIDER; readonly version = '1.0.0';
  constructor(app: AnyAppDef, screens: readonly AnyScreenDef[]);
  kinds(): GraphKinds; contribute(): GraphContribution; rules(): readonly GraphRule[];
}
```

Узлы — корень (`visible: false`) и по узлу на экран: `label`, `description`, `visible` берутся из Def. Рёбра: `uses` к каждому UC из `screen.uses`, `listens` к каждому событию из `screen.listens`.

**Р-3. Правило `SCR-01` «экран без UC».** Префикс `SCR` — свой по ARC-13 (не пакетный, принадлежит одному поставщику). Метод `check(graph)`: узлы вида `screen`, у которых `graph.outgoing(id, 'uses')` пуст. Текст дословно: `экран <id> не вызывает ни одного UC`. В отчёте: `SCR-01: экран example-ui/about не вызывает ни одного UC`. Отбор узлов по `kind` — это запрос к графу, а не ветвление по виду Def (D-48). `kind-switch.test.ts` `testing` не сканирует.

**Р-4. `ScreenDef`** — наследник `Def` (`src/kernel/def/def.ts:24`) со своим `dmg` и `static define`, по образцу видов домена.

```ts
// screen-def.types.ts
export type ScreenSpec<N extends string> = DefSpec<N> & {
  readonly uses: readonly AnyUseCaseDef[];
  readonly listens?: readonly AnyEventDef[];
};
// normalize() → { dmg: 'screen', name, label, description, visible, uses: имена UC, listens: имена событий }
```

Ссылки — именами, как в `EventReactionDef` (`src/domain/contracts/event-reaction-def.ts:60-63`).

**Р-5. `ScreenSession` — `EventSubscriber` + `DeclaredSet`.**

```ts
export class ScreenSession<U extends Identified> {
  constructor(screen: AnyScreenDef, context: Pick<AppContext, 'bus' | 'logger'>, api: ApiApp<U>);
  on<D extends AnyEventDef>(def: D, handler: TracedHandler<D>): () => void;
  dispatch<M extends AnyModuleDef, D extends M['useCases'][number] & AnyUseCaseDef>(
    module: M, def: D, input: InputOf<D>, caller: Caller<U>, trace: Trace,
  ): Promise<Result<OutputOf<D>, UseCaseErrorOf<D>>>;
  close(): void;
}
```

- Подписчик — `new EventSubscriber(context, 'screen:<name>')`: `source` в логе сбоя.
- Сверка через `DeclaredSet` по идентичности Def, без обработчика: синхронный `throw` до вызова. Тексты дословно:
  - `экран tasks не объявил событие todo.task.completed` — в `on`;
  - `экран tasks не объявил UC completeTask` — в `dispatch`.
- Вызов: `api.dispatch(module, UseCaseDef.commandOf(def, input), caller, trace)`. Это ARC-08: адаптер ходит только через приложение.
- `close()` снимает все подписки сессии.

**Р-6. Вызывающего выбирает `TasksScreen` (D-98, С-4 Ф4).**

```ts
export class TasksScreen {
  constructor(session: ScreenSession<ExampleUser>, callers: ExampleCallerResolver);
  open(): void;    // TaskEvents.created → callers.resolve(payload.ownerId, trace) → listTasks
  items(): OutputOf<typeof ListTasksUcDef>;  // последний показанный список; до события — []
  close(): void;
}
```

- След — второй аргумент обработчика. Вызывающий — владелец задачи через резолвер, с тем же `trace`.
- Подписка `Caller` не создаёт. `SystemCaller` из внешнего слоя ставится только явно, с `from.kind: 'app'` (D-51).
- Ошибка резолвера или UC оставляет список прежним. Исключение обработчика пишет в лог `EventSubscriber`.
- Манифест экрана: `TasksScreenDef = ScreenDef.define({ name: 'tasks', label: 'Мои задачи', description: 'Список задач пользователя; обновляется, когда задача создана.', visible: true, uses: [ListTasksUcDef, CreateTaskUcDef], listens: [TaskEvents.created] })`.

**Р-7. Конфиг проверок — в одном виде.**
- `example.arch.ts`: `ExampleArch: ArchApp = { ...ExampleGraph, entry, layout, root, runners }`. Это ровно форма D-97, поэтому текст D-97 не меняется.
- `screen.graph.ts`: `ScreenGraph: GraphApp = { def: ExampleAppDef, providers: [new ScreenProvider(ExampleAppDef, [TasksScreenDef])] }`.
- `screen.arch.ts`: `ScreenArch: ArchApp = { ...ExampleArch, ...ScreenGraph }` — проверки примера плюс поставщик, раскладка не дублируется.
- Что заденет: поля `ExampleArch` прежние, поэтому зелёными без правки остаются `arch-checker.test.ts:63-108`, `arch-report.test.ts:51-142` и smoke в e2e. Предупреждение о свежести появится только у `reference/testing.md` (`src/testing/**`).

**Р-8. Поставка.**
- `src/testing/example/**` целиком уже входит в tarball (`package.json` `files`), тесты примера там разрешены (`scripts/consumer-e2e.sh:44-50`).
- Подпуть `dmg-core/testing/example/screen/screen.arch` уже открыт шаблоном `"./testing/example/*"`. Экспорт из `dmg-core/testing` не добавляется (Т-2).
- e2e:
  - строка `src/testing/example/screen/screen.graph.ts` в списке `need` (`:39-41`);
  - в `smoke.ts` (`:59-68`) — `ArchChecker.of(ScreenArch).check()` пуст, импорт из `dmg-core/testing/example/screen/screen.arch`.

## Объём и деление, шаги по ролям

Коммиты A → (A2) → B → R; после каждого `check` зелёный. Писатель в каждый момент один.

| # | Роль, модель | Что | Конец |
|---|---|---|---|
| 1 | `dmg-test-designer` S | red `screen.test.ts` по таблице ниже. Заготовки по Р-1–Р-6 (методы бросают `Error('не реализовано')`); `ScreenGraph`, `ScreenArch` — рабочие данные | красное по делу (runtime); `lint` зелёный |
| 2 | автор по образцу S (дважды красный по одной причине — O) | Р-1–Р-8; тесты не правит; в репо ничего не эмитит | коммит A; `check`, `e2e` зелёные; `git diff --stat d456083..A -- src/graph src/arch` пуст |
| 2a | `dmg-test-designer` S → автор S | только при Т-1 = Б: пересчитать два ожидания в тестах каркаса (red), затем шаблон и строка `project.md:38` | коммит A2; `check`, `e2e` зелёные |
| 3 | `documentarian` S, параллельно с шагами 1–2 (только чтение) | аудит 14 документов, входов (`llms.txt`, `docs/index.md`, скил, `README.md`) и ссылок u7-school по таблице «Документы»; список расхождений | отчёт |
| 4 | автор документов O | новые `reference/graph.md` и `guides/graph-extension.md`, правки по отчёту шага 3 и таблице «Документы», JSDoc `graph-app.types.ts:6`; `verified: <A или A2>` нетронутым документам | коммит B; `check`, `docs:covers --strict`, `docs:jsdoc` зелёные |
| 5 | `documentarian` S | повторный аудит перед релизом, диапазон `d456083..B` | «без расхождений»; найденное правит шаг 4 |
| 6 | `dmg-reviewer` O | ревью `d456083..B`; приёмка по критериям spec 1, 2, 7, 8; формат сверен с §8 (документ графа не менялся); замечания error/warn исправлены | ревью 0 error |
| 7 | O | выпуск по разделу «Выпуск» | тег отправлен |

- Новые документы пишет O, а не S: гайд и справочник новые, без образца, и перечисляют факты формата.
- Если доработка шага 6 меняет код, нужен новый коммит кода, а `verified:` переставляется на него (иначе `--strict` красный).

## Red — `src/testing/example/screen/screen.test.ts`

Данные — во временном каталоге (`useTempDir` или `mkdtemp`), порты — `AwaitingBus`, `MemoryLogger`, часы `T0`, как в `example-app.test.ts:48-61`. Негативный экран — локальный `AboutScreenDef` (`uses: []`) в тесте.

| # | Сценарий | Ожидание (дословно) |
|---|---|---|
| 1 | вид Def | `normalize(TasksScreenDef)` равно `{ dmg: 'screen', name: 'tasks', label: 'Мои задачи', description: 'Список задач пользователя; обновляется, когда задача создана.', visible: true, uses: ['listTasks', 'createTask'], listens: ['todo.task.created'] }` |
| 2 | вид узла и ребро к UC от своего поставщика | в `new AppGraph(ScreenGraph).build()`: `node('example-ui/tasks')` → `kind: 'screen'`, `parent: 'example-ui'`, `provider: 'example-screen'`, `visible: true`, `props: {}`; `outgoing('example-ui/tasks', 'uses').map(e => e.to)` → `['example/todo/createTask', 'example/todo/listTasks']`, у каждого ребра `provider` — `'example-screen'`; `outgoing(…, 'listens')` → `['example/todo/task/created']`; в `providers` — `example-screen` с `nodeKinds` `screen`, `uiApp` и `edgeKinds` `listens`, `uses`; `externals()` → `[]` |
| 3 | образец чист | `ArchChecker.of(ScreenArch).check()` → `[]` |
| 4 | «экран без UC» в отчёте | `reportArchCheck([{ ...ScreenArch, providers: [new ScreenProvider(ExampleAppDef, [TasksScreenDef, AboutScreenDef])] }], push)` → код `1`, среди строк есть `SCR-01: экран example-ui/about не вызывает ни одного UC`. Формат отчёта целиком не повторять (TST-08: `arch-report.test.ts`) |
| 5 | подписка вызывает UC, цепочка в логе операций | `TasksScreen.open()` до `createTask` владельца с `requestId`, затем `await bus.delivered()`: `items()` — `[{ uuid: <taskId>, title: 'Хлеб', status: 'open' }]`; у записи `listTasks` в `oplog/2026-10-01.jsonl` `trace` равен `{ cause: { kind: 'event', eventId: <eventId created> }, correlationId: requestId }`; `logger.records` → `[]` |
| 6 | только объявленные UC (`DeclaredSet`) | `session.dispatch(TodoModuleDef, CompleteTaskUcDef, …)` бросает `экран tasks не объявил UC completeTask` |
| 7 | только объявленные события | `session.on(TaskEvents.completed, …)` бросает `экран tasks не объявил событие todo.task.completed` |
| 8 | документ графа детерминирован | `new AppGraph(ScreenGraph).document('1.0.0').serialize()` дважды, второй раз с новым `ScreenProvider`, — строки равны; в `toJSON().providers` имена `['dmg-core', 'example-screen']`; узлов и рёбер без `provider` нет |

Не тестировать (TST-08/09): подъём рёбер, отписку и `close()` `EventSubscriber`, лог сбоя обработчика — всё это покрыто в Ф1 и Ф4.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/testing/example/screen/**` | — | Р-1–Р-6 и приёмочный тест |
| `src/testing/example/example.arch.ts:10-19` | `def: ExampleAppDef` | `{ ...ExampleGraph, entry, layout, root, runners }` |
| `scripts/consumer-e2e.sh:39-41, 59-68` | smoke `ExampleArch` | плюс `screen.graph.ts` в `need`, `ScreenArch` в smoke |
| `src/graph/domain/graph-app.types.ts:6` | «Имя поля `def` — как у `ArchApp.def`» | строка удалена или «`ArchApp` расширяет этот тип (D-97)» (коммит B) |
| `docs/reference/graph.md`, `docs/guides/graph-extension.md` | — | новые |
| `package.json:3` | `0.4.0` | `0.5.0` (коммит R) |

## Сохраняемое поведение

- **`src/arch/arch-checker.test.ts:63-108`:** учебный пример без нарушений, точный список файлов с импортом `contract` в домене, `app/`, корне сборки и раннере. Образец лежит вне каталогов, которые сканирует `ExampleArch`, — в `app/` и `runner/` ничего не добавлять.
- **`src/arch/arch-report.test.ts:51-142`** — отчёт без поставщиков с правилами байт в байт прежний.
- **`src/arch/kind-switch.test.ts:12-40`** (`graph`, `arch`, `gen`) — новых `switch` по `.kind`/`.dmg` нет.
- **`scripts/consumer-e2e.sh:44-50`** «лишнее в tarball» — тесты в поставке только в `src/testing/example/`.
- **`scripts/docs-check.test.ts`** — направление ссылок:
  - `reference/graph.md` ссылается только на `reference/` и `decisions.md`;
  - гайд — на `guides/`, `concepts/`, `reference/` и образцы `src/testing/example/**`, но не на `decisions.md` (D-NN — только текстом);
  - ID правил — только пакетные, из `rules.md`.
- **`scripts/covers-check.ts`** — коммит из `verified:` обязан существовать.
- `main-graph.test.ts:8` (`example.graph.ts`), `domain-ids.test.ts`, `domain-provider*.test.ts` (`ExampleAppDef`) — состав `ExampleAppDef` и `ExampleGraph` не меняется.
- `example-app.test.ts:298-354` (D-98, критерий 5 spec) — без правки. **Кандидат в чистку тестов (TST-08):** `example-app.test.ts:298` — цепочку «событие → UC в логе операций» повторяет сценарий 5 образца; триаж на финальном гейте.
- `normalize.test.ts:353-366` — игрушечный `ScreenDef` в самом тесте, с образцом не связан.
- При Т-1 = Б: `project-scaffold.test.ts:221` и `project-scaffold.monorepo.test.ts:250` пересчитываются, а не удаляются.

## Внешние зависимости

Новых npm-зависимостей нет. Образец потребляет только публичный API пакета:
- `Def`, `UseCaseDef.commandOf`, `Caller`, `Identified` — корень;
- `EventSubscriber`, `TracedHandler`, `DeclaredSet`, `ApiApp`, `AppContext`, `Trace` — `dmg-core/app`;
- `GraphProvider`, `GraphRule`, `GraphKinds`, `DomainIds`, `AppGraph` — `dmg-core/graph`;
- `ArchApp` — `dmg-core/arch`;

и учебный домен через вход `contract`.

## Документы

Таблица «Что куда» `docs/index.md` пакета: правило → `reference/`, способ сделать артефакт → `guides/`, поток → `concepts/`, контракт → `decisions.md`.

**Новые (автор O):**

| Файл | Содержание | `covers:` |
|---|---|---|
| `docs/reference/graph.md` — «Граф приложения» | документ формата 1 (`format`, `app`, `providers` с `nodeKinds`/`edgeKinds`, `externals`, `nodes`, `edges`; поля узла и ребра; порядок и детерминизм); `id`-путь (`GraphId`: сегмент, `/`, родитель); коды `GraphError` (`graph-error.types.ts`, 12 кодов); подъём и монтирование; поставщик домена: дерево `id`, таблица видов узлов и рёбер из `DOMAIN_KINDS` (`domain-kinds.ts:118-231`), внешние `id` `dmg-core/<CODE>` и `dmg-core/orphan/<dmg>/<name>`; команда `dmg-core graph <файл> [--out]` (коды выхода 0/1/2, сообщения). Ссылки — D-92, D-95, D-96; правила формата в решениях не сокращать | `src/graph/**`, `src/cli/graph-command.ts` |
| `docs/guides/graph-extension.md` — «Расширение графа и проверок» | по `guides/_template.md`: когда (пакет-поставщик: UI, адаптер); команда — генератора нет; образец `example/screen/*`; шаги: вид Def на `Def`, поставщик (`kinds`, `contribute`, свой корень, ссылки через `DomainIds`), правило (`GraphRule`, ID по ARC-13), вход графа и `ArchApp = { ...Graph, layout }`, подписка (`EventSubscriber`, вызывающего выбирает обработчик, отсева повторов нет, `close`), `DeclaredSet`, текст отказа `ErrorText`; чеклист: ARC-08, ARC-13, CODE-01, CODE-04, TST-08; ловушки: вид, одноимённый с видом домена (`kind-conflict`), узлы под корнем приложения (`duplicate-node` → ARC-13), бросок в правиле, payload `F.sensitive` во внешний канал, данные события в тексте исключения; как тестировать — `screen.test.ts` | `src/graph/graph-provider.ts`, `src/graph/graph-rule.types.ts`, `src/graph/kind-registry*.ts`, `src/graph/domain/domain-ids.ts`, `src/graph/domain/graph-app.types.ts`, `src/arch/provider-rule-checker.ts`, `src/app/events/event-subscriber*.ts`, `src/app/uow/declared-set*.ts`, `src/kernel/def/**`, `src/kernel/errors/error-text*.ts`, `src/testing/example/screen/**` |

Строки в `docs/index.md`:
- «Начни отсюда» (`:23-31`): `| Расширить граф и проверки (пакет-поставщик) | [guides/graph-extension.md](./guides/graph-extension.md) → [reference/graph.md](./reference/graph.md) |`;
- «Документы → reference» (`:44-54`): `- [graph.md](./reference/graph.md) — граф приложения: документ graph.json, ядро, поставщик домена (дерево id, виды, рёбра, внешние id), команда dmg-core graph`;
- «Что куда» (`:76-81`): `| формат графа (документ, виды и id домена, команда graph) | reference/graph.md |`;
- `:3` — образец расширения `example/screen`.

**Правки существующих (автор O):**

| Документ | Что |
|---|---|
| `docs/guides/index.md:5`, таблица `:9-24` | раскладка: вход графа `example.graph.ts`, расширение `screen/`; строка «расширение графа и проверок \| graph-extension.md \| `screen/screen-provider.ts`, `screen/screen.test.ts`» |
| `docs/reference/manifests.md` §4 `:55-56`, §5 `:59` | ссылка на `graph.md`; `ArchChecker` — и правила поставщиков графа (ARC-13) |
| `docs/reference/errors-result.md` | факт `ErrorText`: таблица `kind` → `summary`/`fields` (сейчас только в D-99) |
| `docs/reference/transport.md:71, 73` | MCP resources — документ графа (`graph.md`); текст tool — `ErrorText` |
| `docs/guides/errors.md:45` | ловушка «Текст экрана в `label`»: текст по умолчанию — `ErrorText`, адаптер вправе свой (D-99, ERR-05) |
| `docs/guides/project.md:39` | поставщик с правилами: `ArchApp` собирается из входа графа, ссылка на `graph-extension.md` (при Т-1 = Б — и строка `:38`) |
| `docs/decisions.md` | без новых D-NN; D-97 `:362` верен после Р-7 |
| `docs/reference/rules.md` | не затронут: ARC-13, MAN-15, MAN-16 уже есть |
| `llms.txt` | «Контракты» — строка `graph.md`; «Гайды» `:34` — `graph-extension.md`; `:45` — `AppDef` (`example.app.ts`), вход графа (`example.graph.ts`), `ArchApp`, расширение `example/screen/` |
| `skills/dmg-architecture/SKILL.md` | §1 или §3: пакет-расширение (виды, правила, подписка, текст отказа) → `guides/graph-extension.md`, формат → `reference/graph.md`; §4: правила поставщика — свой префикс (ARC-13) |
| `README.md` | `:45-56` — `bun run graph` (graph.json); `:74` — `ArchApp`: `AppDef` + раскладка, из входа графа; подпути `:97-103`: корень — `Def`, `ErrorText`; `app` — `EventSubscriber`, `DeclaredSet`; `arch` — правила поставщиков; `testing` — `ExampleAppDef`, `ExampleGraph`, `ExampleArch`, образец `testing/example/screen/*`; `cli` — команды `graph`, `oplog` |

**Сверка `docs:covers` (вывод на `d456083`; аудит — `documentarian`, правка — автор):**

| Документ | Чей код позже документа | Ф5 |
|---|---|---|
| `concepts/aggregate-lifecycle.md` | `src/app/uow/**` (`DeclaredSet`, `754fda7`), `src/app/events/**` (`EventSubscriber`, `2e18463`) | затронут: строка в п. 6 `:37` — внешняя подписка inbox не занимает, отсева нет (D-98) |
| `concepts/domain.md` | `src/domain/**`, `src/kernel/def/**` (`AppDef`, признаки — `be97dc0`; `a031eac`) | затронут: строка — состав приложения в `AppDef` (D-93), у `:39` или в таблице `:43` |
| `concepts/errors.md` | `src/kernel/errors/**` (`ErrorText`) | затронут: строка о тексте по умолчанию (D-99, D-14) |
| `concepts/layers.md` | `src/arch/**`, `module-def*` | затронут: п. 6 `:50` — `AppDef` (MAN-15) и правила поставщиков (ARC-13); п. 4 `:48` — UI подписывается через `EventSubscriber` |
| `concepts/manifests.md` (6 строк) | `src/domain/contracts/**`, `src/graph/**`, `src/arch/**` и др. | затронут: схема `:27-29` и п. 5 `:38` — граф собирают поставщики, корень — приложение, уровни — подъём; `ArchChecker` — и правила поставщиков |
| `guides/errors.md` | `src/kernel/errors/**` | затронут (`:45`, выше) |
| `concepts/reading-a-module.md` | `src/gen/kinds/app-wiring.ts` (`754fda7`) | только `verified:`: подключение модуля документ не описывает |
| `concepts/rule-placement.md` | `src/domain/policy/**`, `rules/**` (`visible`) | только `verified:` |
| `guides/aggregate.md`, `guides/job.md`, `guides/policy.md` | `*-def.ts` (`visible`) | только `verified:`: факт — в `reference/manifests.md:26` |
| `guides/events.md`, `guides/use-case.md` | `event-def`, `use-case-def` (`exposed`) | только `verified:`: факт `exposed` — в `reference/manifests.md:26`, дублировать не надо |
| `reference/testing.md` | `src/testing/**` (`example.*`, `index.ts`; после A — `screen/`) | только `verified:`: образцы — не хелперы тестов (так же решено в Ф3) |

Нетронутые документы получают `verified: <A или A2>`. Причина пишется в коммит B: «сверены после Ф2–Ф5».

## Выпуск (шаг 7, O)

1. Проверить:
   - в `docs/decisions.md` и `debt.md` нет записей «до релиза» (сейчас нет);
   - `git status` чистый, ветка `main`.
2. `version` в `package.json` → `0.5.0`. Больше к версии ничего не привязано:
   - тесты читают `manifest.version` (`src/cli/package-source.test.ts:26`);
   - шапки скилов собирает `sync` из версии пакета (`src/cli/marker.ts:13`);
   - `DomainProvider.version` берётся из `package.json` (`:27`);
   - в `llms.txt` версии нет; `CHANGELOG` у пакета нет.
3. Гейт: `bun install && bun run check && bun run e2e && bun run docs:covers --strict && bun run docs:jsdoc` (п. 1 `RELEASING.md`). `--strict` в гейте обязателен.
4. Коммит `chore(release): v0.5.0 — ядро графа и точки расширения (D-92…D-99): AppDef, признаки, поставщики, ARC-13, EventSubscriber, ErrorText` — по образцу `c254383`, с attribution.
5. `git tag v0.5.0` — лёгкий тег, как `v0.4.0`. Затем `git push origin main && git push origin v0.5.0`: push разрешён Нурболатом, remote `github-kalki:recode-ak/dmg-core.git`.
6. П. 4 `RELEASING.md`: установка из git в scratchpad:
   - `bun add valibot @valibot/to-json-schema`;
   - `bun add git+ssh://git@github.com/recode-ak/dmg-core.git#v0.5.0`;
   - `bunx dmg-core init --profile single && bun install && bun run check && bun run graph`.

   По тегу ставится содержимое репо, а не tarball.

## Задел Ф6 (u7-school)

- `#v0.5.0`, `dmg:sync` (новый скил, `llms.txt`), `agents:sync`; версия в `AGENTS.md` («Модули пишутся на `dmg-core@0.4.0`»).
- `scripts/graph.ts` школы и конфиг проверок из него: `{ ...SchoolGraph, layout, … }` по D-97 и Р-7, тот же вид, что в образце и (при Т-1 = Б) в каркасе.
- `dmg-ui-entry.md` (ФР-15): что готово для `dmg-ui` — гайд `graph-extension.md`, образец `example/screen` (вид на `Def`, поставщик со своим корнем приложения UI, правило со своим префиксом по ARC-13, `ScreenSession` = `EventSubscriber` + `DeclaredSet`), `ErrorText`. Там же вопрос имён видов: `dmg-ui` выбирает свои; с образцом они в одном графе не встречаются.
- Ссылки u7-school на документы пакета (`AGENTS.md`, роли, `conductor/architecture/`) — п. 6 аудита `documentarian` в Ф6.

## Открытые вопросы

**Стратегических нет.** Формат и API решены в Ф1–Ф4. Если по Т-2 выбрать Б (новый публичный экспорт), вопрос становится стратегическим.

**Тактические (оркестратор решает сам):**
- **Т-1. Каркас `init`: один список поставщиков.**
  - А — каркас не трогать; `project.md:39` и гайд описывают ручной шаг «`ArchApp` из входа графа».
  - Б — шаблон `scripts/arch-check.ts` импортирует вход графа и собирает `{ ...graph, entry, layout, root, runners }`. Цена — S, около 20 строк: `project-files.ts:219-249`, два пересчитанных ожидания в тестах каркаса, строка `project.md:38`, e2e как есть.

  Рекомендация — Б: иначе совет шаблона «добавляй в `providers`» (`:265`) молча не доходит до `arch:check`, а Нурболат выбрал один список (С-1 Ф4). Умолчание — А (поведение каркаса не меняется).
- **Т-2. Экспорт образца из `dmg-core/testing`.** А — нет: подпуть `testing/example/*` уже открыт. Б — `ScreenGraph`, `ScreenArch`, как `ExampleGraph`. Рекомендация и умолчание — А.
- **Т-3. Имена.** Поставщик `example-screen`, виды `uiApp`/`screen`/`uses`/`listens`, корень `example-ui`, префикс `SCR`. Альтернатива корню — `screens` (нейтральнее, но это группа, а D-95 группы отверг). Рекомендация — как в Р-2.
- **Т-4. `ErrorText` в образце.** А — нет: ФР-12 не требует, гайд называет класс текстом. Б — `TasksScreen.notice` с текстом отказа. Рекомендация — А.
- **Т-5. Экран под ARC-08** (`ScreenArch.runners` с каталогом `screen/`). Рекомендация — нет (YAGNI).
- **Т-6. Повторный аудит `documentarian` (шаг 5).** Рекомендация — делать: это критерий 8 spec «без расхождений».

## Правила (ID `docs/reference/rules.md`)

- ARC-04/07/08: вход `contract`, адаптер вызывает только через `api.dispatch`.
- ARC-13: свой префикс `SCR`.
- MAN-01: тексты Def непустые.
- CODE-01 (типы — в `*.types.ts`), CODE-02, CODE-03, CODE-04 (JSDoc до 6 строк, D-NN — в шапке юнита).
- TST-04, TST-05, TST-06, TST-08, TST-09, TST-10.
- Решения: D-48 (без ветвления по виду), D-51, D-59 (документы, `covers:`/`verified:`), D-92–D-99.
- Проектные: ООП, простые типы, без новых зависимостей, знание вместо истории.

## Критерии приёмки

1. Коммит A: `bun run check` и `bun run e2e` зелёные; тестов не меньше 2025 + новые; `git diff --stat d456083..A -- src/graph src/arch` пуст (критерий 1 spec, критерий плана).
2. `bun test src/testing/example/screen` зелёный, сценарии 1–8 таблицы «Red» с текстами дословно. Нарушение `SCR-01: экран example-ui/about не вызывает ни одного UC` видно в отчёте `reportArchCheck`, код 1 (критерий 1 spec).
3. `rg -nP "from '#core/(?!index'|app/index'|graph/index'|arch/index'|testing/example/)" src/testing/example/screen -g '!*.test.ts'` пуст: образец берёт только публичный API.
4. Критерий 2 spec, пакет: `bun src/cli/main.ts graph src/testing/example/screen/screen.graph.ts --out <scratch>/g1.json` и то же в `g2.json` дают совпавший `sha256sum`. `jq` подтверждает: `.nodes[0].kind == "app"`; в `[.nodes[],.edges[]]` нет элементов без `provider`; в `providers` есть `example-screen`. Зелёный `graph_e2e` обоих профилей.
5. Критерий 7 spec: в том же `g1.json` все узлы `useCase` и `event` имеют `props.exposed`, у всех узлов есть `visible`; `rg -n "layout|runners|root" src/domain/contracts/app-def*.ts -g '!*.test.ts'` пуст.
6. `bun run docs:covers --strict` — код 0, строк `warn:` нет; `bun run docs:jsdoc` без предупреждений; `grep -n "ArchApp.def" src/graph/domain/graph-app.types.ts` пуст.
7. `docs/reference/graph.md` и `docs/guides/graph-extension.md` существуют с `covers:`. `grep -n "graph-extension" llms.txt docs/index.md docs/guides/index.md skills/dmg-architecture/SKILL.md` находит 4 файла; `grep -n "reference/graph.md" llms.txt docs/index.md` — 2; `grep -n "graph.json" docs/reference/graph.md README.md` находит записи.
8. Отчёт `documentarian` (шаг 5) — без расхождений; ревью — 0 error, warn закрыты; критерий 8 spec.
9. `jq -r .version package.json` → `0.5.0`; `git tag --points-at HEAD` → `v0.5.0`; `git ls-remote origin refs/tags/v0.5.0` не пуст; `git status -sb` — `main` без «впереди».
10. `git diff d456083..HEAD -- package.json bun.lock` — только `version` (в диапазоне есть и коммит `6a4f84e` — запись `DEBT-3` в `debt.md`, к критерию он не относится).

---

## Решения оркестратора (2026-11-16)

- **Расхождения 1–11 приняты.** Задачи Ф5 в плане переписаны по таблице «Объём и деление»: документы пишет автор на Opus, `documentarian` даёт два аудита (до и после).
- **Стратегических вопросов нет** — к Нурболату вопросов по Ф5 нет.
- **Тактические вопросы:**
  - Т-1 — **Б**: шаблон `scripts/arch-check.ts` каркаса собирает конфиг проверок из входа графа — один список поставщиков, как выбрал Нурболат (С-1 Ф4); отдельный коммит A2 (red → green, e2e).
  - Т-2 — **А**: из `dmg-core/testing` образец не экспортируется (подпуть `testing/example/*` открыт).
  - Т-3 — имена по Р-2: поставщик `example-screen`, виды `uiApp`, `screen`, `uses`, `listens`, корень `example-ui`, префикс `SCR`.
  - Т-4 — **А**: `ErrorText` в образец не входит.
  - Т-5 — нет: экран под ARC-08 не ставится.
  - Т-6 — повторный аудит `documentarian` перед релизом делается.
- **База фазы** — `d456083`; после неё в пакете есть коммит `6a4f84e` (только `debt.md`, запись `DEBT-3`).
- **Авторам:** ничего не эмитить в репо (никаких `tsc --declaration`, пробных файлов) — только scratchpad; коммитит только оркестратор.

---

## Отчёт автора образца (шаги 1–2, коммит A `34aa418`)

- Red (`dmg-test-designer`, Sonnet): 8 сценариев, все красные по делу; `Trace` берётся из `#core/app/index`; `ScreenSession.on`/`dispatch` бросают синхронно — `dispatch` не `async`.
- Автор (Sonnet): Р-1–Р-8 без отклонений по существу; тест не правил. `check` — 2033 теста, `e2e: ok`; `git diff --stat d456083..34aa418 -- src/graph src/arch` пуст. Документ графа образца — 32 узла, 39 рёбер, два прогона равны.
- Отличие от брифа: `smoke.ts` в `consumer-e2e.sh` проверяет оба конфига (`ExampleArch` и `ScreenArch`) одним списком нарушений — шире Р-8, принято.

## Отчёт `documentarian` (шаг 3, аудит на `6a4f84e`)

`docs:covers` — 14 документов, 25 строк; `docs:jsdoc` чист. D-92…D-99 и `rules.md` (ARC-13, MAN-15, MAN-16) с кодом сходятся. Все 14 вердиктов таблицы «Сверка `docs:covers`» подтверждены: 6 «затронут», 8 «только `verified:`».

**Расхождения (править автору документов):**

| Документ:строка | Что в коде | Что править | severity |
|---|---|---|---|
| `reference/manifests.md:52-54` (таблица §4) | статусы и переходы — в `props` агрегата, узлами не становятся (D-95, `domain-kinds.ts:18-90`); в L1 нет `domainRule`, в L2 нет правил и ошибок операций | §4 — «уровни — глубина подъёма» (`liftToKind('module')`, `liftToDepth`) со ссылкой на `graph.md`; узлы и рёбра не дублировать | error |
| `concepts/manifests.md:27,38` | граф строят поставщики (`DomainProvider` по `AppDef`) | п. 5 и схема: корень — приложение, узлы и рёбра приносят поставщики, уровни — подъём | error |
| `README.md:48` | `gen module` пишет в файл `AppDef` (`gen.appDef`), не в `arch-check.ts` | «(корень сборки, файл `AppDef`, зависимость пакета модуля)» | error |
| `reference/transport.md:71` | L0/L1/L2 вместо документа графа | «MCP resources — документ графа», ссылка на `graph.md` | warn |
| `reference/transport.md:72` (в брифе — `:73`) | `ErrorText.of`: `access` — `denyMessage`, прочие — `label`, у `validation` — `fields` | «текстом по умолчанию — `ErrorText`» | warn |
| `reference/errors-result.md` §2 (после `:32`) | `ErrorText` (`src/index.ts:148`) описан только в D-99 | таблица `kind` → `summary`/`fields` (`error-text.ts:17-37`); пустой `label` или вид вне `ERROR_KINDS` → `SERVER_INTERNAL` | warn |
| `README.md:74`, `llms.txt:45` | `ArchApp = GraphApp & { layout, … }` (`arch-checker.ts:19`) | `AppDef` и раскладка, как в `example.graph.ts` и `example.arch.ts` | warn |
| `README.md:102` | `src/testing/index.ts` экспортирует `ExampleAppDef`, `ExampleArch`, `ExampleGraph` | дописать экспорты | warn |
| `README.md:103` | `GraphCommand`, `OplogCommand` из `src/cli/index.ts` не экспортируются | не писать как API; команды CLI `bunx dmg-core`: `init`, `sync`, `gen`, `oplog`, `graph` | warn |
| `README.md:45-56` | нет `bun run graph` и `graph.json` | строка в быстрый старт | warn |
| `docs/guides/index.md:5`, таблица `:9-22` | нет `example.graph.ts` и расширения | по таблице брифа | warn |
| `skills/dmg-architecture/SKILL.md` §1–4 | нет расширения графа, `EventSubscriber`, `ErrorText`, ARC-13; в §3 нет `delegation` в списке видов | строки по брифу; `delegation` — заодно | warn |
| `reference/manifests.md:62` (§5; в брифе — `:59`), ссылки §4 — `:56-57` | `ArchChecker` — ещё `AppDefChecker` (MAN-15) и правила поставщиков (ARC-13) | по брифу | warn |
| `reference/manifests.md:11` | `AppDef.define({ …, visible?, scale?, modules })` | дописать `visible?` | note |
| `llms.txt:17`, `docs/index.md:48` | «граф L0/L1/L2» в описании `manifests.md` | после правки §4 — «граф», плюс строка `graph.md` | note |
| `guides/project.md:98` | у `arch-check.ts` маркеров нет | убрать из перечня (делает шаг 2a) | note |
| `reference/naming.md:132` | пример `ArchApp` с `def:` напрямую | фраза про вход графа (D-97) | note |
| `src/app/uow/declared-set.ts:5` | в шапке три ссылки (D-28, D-93, MAN-13), CODE-04 — одна `D-NN` | оставить одну `D-NN` (коммит B, только комментарий) | note |

**Поправки к плану содержания новых документов:**

- `DOMAIN_KINDS` — `domain-kinds.ts:17-130` (узлы `:18-90`, рёбра `:91-129`), не `:118-231`. Узлов 9: `app`, `module`, `aggregate`, `useCase`, `eventReaction`, `job`, `event`, `error`, `domainRule`; рёбер 7: `dependsOn`, `touches`, `calls`, `emits`, `subscribes`, `failsWith`, `checks`. Схемы `props` строгие: `app{scale?}`, `module{external}`, `useCase{exposed,type,callers,personal,policy,input,output}`, `event{name,exposed,payload}`, `error{kind,payload?}`, `job{schedule}`, `aggregate{state,statuses?,transitions?}`; у `eventReaction`, `domainRule` и рёбер `props` — `{}`.
- Документ: `format`, `app{name,version}`, `providers[{name,version,nodeKinds[],edgeKinds[]}]`, `externals[]`, `nodes[]`, `edges[]`. Узел: `id`, `kind`, `label`, `description`, `visible`, `parent?` (у корня нет), `provider`, `props`. Ребро: `kind`, `from`, `to`, `provider`, `props`. Описание вида: `kind`, `label`, `description` (`graph-document.ts:48-82`).
- Чтения графа (`graph.ts:215-298`): `nodes`, `edges`, `node`, `roots`, `children`, `ancestors`, `outgoing`, `incoming`, `externals`, `liftToKind`, `liftToDepth`, `mount`. Порт `GraphProvider`: `name`, `version`, `kinds()`, `contribute()`, `rules?()`; `GraphBuilder` двухфазный (`add` → `build`).
- 12 кодов `GraphError` — таблицей (в `decisions.md` полного перечня нет): `duplicate-provider`, `duplicate-kind`, `kind-conflict`, `unknown-kind`, `invalid-props`, `invalid-id`, `duplicate-node`, `unknown-parent`, `unknown-source`, `duplicate-edge`, `unknown-mount`, `invalid-depth`.
- `DomainIds`: `app`, `module`, `aggregate`, `operation`, `event`, `error`, `rule`. Внешние `id`: `dmg-core/<CODE>`, `dmg-core/orphan/<dmg>/<name>` (событие — по FQN, ошибка — по коду).
- Команда `graph` (`graph-command.ts`): выход 0 — `Записан: <путь> (узлов — N, рёбер — M, внешних ссылок — K)`; выход 2 и `USAGE` — `graph: не указан файл приложения`, `graph: неизвестный флаг <x>` (в т.ч. `--out=путь`), `graph: лишний аргумент <x>`, `graph: у флага --out нет значения`; выход 1 — `graph: нет файла <файл>`, `graph: <файл> — нужен export default { def: AppDef, providers?: GraphProvider[] }`, `graph: в package.json проекта нет version`, `graph: <текст GraphError>`. Версия приложения — из `package.json` каталога запуска; каталоги `--out` создаются.
- **Ловушки гайда — исправить:** вид, одноимённый с видом домена, в одном `AppGraph` даёт `duplicate-kind` (`kind-registry.ts:60`), а поставщик с именем `dmg-core` — `duplicate-provider` (`graph-builder.ts:28`); `kind-conflict` — только при монтировании и сверке графов (`graph.ts:107,124`), ему место в `reference/graph.md`. `duplicate-node` → ARC-13 — только если у какого-то поставщика есть правила (`provider-rule-checker.ts:35`); иначе `GraphError` виден только в `dmg-core graph` (код 1).
- **В гайд добавить:** `TracedHandler` и след `Trace.fromEvent`; сбой обработчика — `logger.error(source, 'обработчик события <имя> упал: …')` без payload; `rules?()` необязателен, правила берутся только у `providers`, у `DomainProvider` их нет; несобранный граф при наличии правил — нарушение ARC-13 «граф … не собран», правила не выполняются; исключение в `check` правила не перехватывается; ID правила проверяется при создании `ArchChecker` (`^[A-Z][A-Z0-9]+-\d{2}$`), отказ — исключение, `reportArchCheck` его не ловит.
- `covers:` гайда дополнить: `src/arch/violation.ts`, `src/graph/graph-error*.ts`, `src/graph/graph.ts`, `src/graph/graph-builder.ts`.
- Счёт предупреждений: `concepts/manifests.md` — 7 строк, `concepts/layers.md` — 2.

## Отчёт автора каркаса и документов (шаги 2a и 4)

- **Шаг 2a (Sonnet, коммит A2 `c2cf28c`):** шаблон `scripts/arch-check.ts` обоих профилей импортирует вход графа (`import <Имя>Graph from './<имя>.graph'`) и собирает `{ ...<Имя>Graph, entry, layout, root, runners }`. Пересчитаны три ожидания тестов каркаса: два по брифу и «имя со scope» (`project-scaffold.monorepo.test.ts`, вне брифа). `gen module` пишет в файл `AppDef` — новая форма его не задевает. `docs/guides/project.md:38,98` — под новый вид. Шапку шаблона (строка длиннее 80) подровнял оркестратор.
- **Шаг 4 (Opus, коммит B `e49f492`):** новые `reference/graph.md` (152 строки) и `guides/graph-extension.md` (75 строк); все строки таблиц брифа и аудита сделаны; `verified: c2cf28c` — восьми документам. `docs:covers --strict` после коммита — без предупреждений (проверено автором на клоне и оркестратором после коммита).
- **Факты кода вне брифа и аудита (вошли в `graph.md`):** `Записан: <путь>` печатает `--out` как передан; `invalid-id` возникает и при пустом имени поставщика (`GraphBuilder.add`); `duplicate-kind` — и при повторе вида у того же поставщика; `--out -x` даёт «у флага --out нет значения».

## Отчёт `documentarian` (шаг 5, повторный аудит на `e49f492`)

Повторный аудит документов `dmg-core` на HEAD `e49f492`. Расхождений уровня error и warn нет, есть 3 заметки (note).

**Механика**
- `bun run docs:covers --strict` даёт код выхода 0 (`echo $?` самой команды, без конвейера), предупреждений нет.
- `bun run docs:jsdoc` даёт код 0, чисто.
- `bun test scripts/docs-check.test.ts`: 19 pass, 0 fail.
- `docs:impact` по `git diff --name-only d456083..e49f492`, части вне документов (`src`, `scripts`, `debt.md`), вернул `aggregate-lifecycle`, `concepts/manifests`, `guides/graph-extension`, `guides/project`, `reference/graph`, `reference/testing`. Все шесть правлены или сверены в диапазоне.
- `covers:` новых документов покрывают описанный код. `graph.md`: `src/graph/**` и `src/cli/graph-command.ts`. `graph-extension.md` дополнен по таблице первого аудита: `violation.ts`, `graph-error*`, `graph.ts`, `graph-builder.ts`.
- Направление ссылок соблюдено. `graph.md` ссылается только на `decisions.md`, `rules.md` и себя. `graph-extension.md` на `decisions.md` не ссылается, `D-NN` в нём только текстом. Ссылки на образцы идут на `src/testing/example/**`.

**Новые документы**

`docs/reference/graph.md`: сверил каждый факт с кодом, расхождений нет.
- Поля документа, узла и ребра сходятся с `graph-document.ts:41-80`.
- Правило сегмента `id` и порядок `a < a/b < a-b` сходятся с `graph-id.ts:11,52`.
- Все 12 кодов `GraphError` бросаются, условия сходятся с `graph-id.ts:18,55,81`, `kind-registry.ts:52,59,77,86,93`, `graph-builder.ts:24,27`, `graph.ts:106-191,284,300`.
- Чтения `Graph`, `liftToKind`/`liftToDepth`/`mount` и сверка видов при соединении графов сходятся с `graph.ts:215-320`.
- Порт `GraphProvider` сходится с `graph-provider.ts`, `rules?()` необязателен.
- 9 видов узлов и 7 видов рёбер со схемами `props` сходятся с `domain-kinds.ts:17-130`.
- Дерево `id` и внешние `dmg-core/<CODE>` и `dmg-core/orphan/<dmg>/<name>` сходятся с `domain-ids.ts:38-100`. События на orphan идут по FQN, ошибки по коду.
- Условие «правило — узел, только если на него ссылается UC» сходится с `domain-provider.ts:131`.
- `graph-command.ts`: все сообщения и коды выхода дословно сходятся. Я запустил команду. Вывод `Записан: … (узлов — 32, рёбер — 39, внешних ссылок — 0)`, код 0. Без файла код 2, нет файла код 1. Первый узел `example`, последние `example-ui` и `example-ui/tasks`.

`docs/guides/graph-extension.md`: сверил с кодом, расхождений нет.
- Сигнатуры и поведение сходятся с `event-subscriber.ts`, `declared-set.ts`, `error-text.ts` и `provider-rule-checker.ts:14,47-72`.
- Ловушки подтверждены. `duplicate-kind` и `duplicate-provider` возникают в одном `GraphBuilder`, `kind-conflict` только при `mount`. Нарушение ARC-13 «граф не собран» и граф без правил, где `check()` возвращает `[]`, описаны верно. Исключение на неверном ID идёт из `ArchChecker.of` (`arch-checker.ts:70`), `reportArchCheck` его не ловит.
- Образец `screen/**` соответствует шагам 1-8 (`screen-def.ts`, `screen-kinds.ts`, `screen-provider.ts`, `screen-rule.ts`, `screen-session.ts`, `screen.graph.ts`, `screen.arch.ts`). Сообщения `SCR-01` и отказов сходятся с кодом. ID `ARC-04/08`, `ARC-13`, `CODE-01/04`, `TST-08/09` есть в `rules.md`.

**Строки таблицы первого аудита**

Все 17 строк закрыты, каждую сверил с кодом.
- `manifests.md` §4 (уровни как подъём, ссылка на `graph.md`) и §5 (MAN-15, ARC-13), `visible?` в `AppDef.define`.
- `concepts/manifests.md` п. 5 и схема.
- `README`: `:48` (файл `AppDef`), `:74` (`AppDef` и вход графа), `bun run graph`, подпуть корня (`Def`, `ErrorText` экспортируются из `src/index.ts:127,148`), подпути `app`, `testing` (`ExampleAppDef`/`ExampleGraph`/`ExampleArch`, `src/testing/index.ts:13-15`) и `cli` (`init`, `sync`, `gen`, `oplog`, `graph` по `main.ts:17`).
- `transport.md` (документ графа, `ErrorText`).
- `errors-result.md` (таблица `ErrorText` сходится с `error-text.ts:17-37`, `SERVER_INTERNAL` — «Внутренняя ошибка»).
- `llms.txt:45` и `docs/index.md`.
- `guides/index.md`.
- `SKILL.md`: п. 6, `delegation` (гайд существует), `graph-extension`, ARC-13.
- `naming.md:129-135` (пример на `...SchoolGraph`).
- `project.md` (`arch-check` собирается из входа графа, что сходится с `project-files.ts:219-250`). Фраза про маркеры уточнена и верна.
- JSDoc `declared-set.ts` (одна `D-NN`, D-93) и `graph-app.types.ts` (D-97).

Поправки к плану содержания приняты: диапазон `domain-kinds.ts`, 9 узлов и 7 рёбер, ловушки гайда, `TracedHandler`, формулировка про лог сбоя без payload. Ссылки на `D-92`…`D-99`, `D-14` есть в `decisions.md`.

**Правленые документы**
- Новых фактов без опоры в коде нет.
- Противоречий между документами нет: факт про отказ по умолчанию (`ErrorText`) одинаков в `concepts/errors.md`, `guides/errors.md`, `errors-result.md` и `transport.md`. Факт про подписку без отсева повторов одинаков в `aggregate-lifecycle`, гайде и D-98.
- «Истории» вместо знания в новых и правленых документах нет. Упоминаний «раньше», фаз, трека или `ФР-` в документах не нашёл.

**Восемь документов с `verified: c2cf28c`**
- Это `reading-a-module`, `rule-placement`, `guides/aggregate`, `guides/job`, `guides/policy`, `guides/events`, `guides/use-case` и `reference/testing`.
- Код после прежней сверки (`visible`, `exposed`, `app-wiring`, `src/testing/**`) в них не описан. В первых семи слов `visible`, `exposed` и подключения модуля нет.
- В `testing.md` по одному утверждению с раздела сверил с `src/testing/index.ts`. `testAppContext`, `RecordingBus`, `MemoryBus`, `MemoryRepo`, `StubFacade`, `expectIdempotentReaction` и `MemoryLogger` экспортируются. Образцы там не описаны.
- Между `c2cf28c` и HEAD в `src` менялись только два комментария: `declared-set.ts` и `graph-app.types.ts`.

**Входы**
- `graph.md` и `graph-extension.md` находимы через `llms.txt`, `docs/index.md` (начало, перечень `reference`, «Что куда»), `guides/index.md`, `SKILL.md` и `README.md`.
- Устаревшего не осталось. Поиск `L0`, `L1/L2`, `buildGraph`, `DomainGraph`, `ModuleLink`, `ArchApp['modules']` по `docs`, `llms.txt`, `README`, `skills` и `src` даёт только `D-11` в `decisions.md` (история с пометкой «Уточнено D-95», так и должно быть) и два теста каркаса, проверяющих отсутствие `ArchApp['modules']`. Описаний `ArchApp` с `modules:` нет.

**Замечания**

| документ:строка | что в коде | что править | severity |
|---|---|---|---|
| `src/testing/example/screen/screen-def.ts:11` | JSDoc ссылается на `ФР-9` — идентификатор требования из u7-school, в пакете и его документах он нигде не определён | заменить ссылку на `D-NN` или убрать (CODE-04) | note |
| `docs/guides/errors.md:45` | факт про `denyMessage` и `fields` повторяет `errors-result.md` §2 и `concepts/errors.md`; формулировки сходятся, расхождения нет | оставить как есть или сократить до ссылки на `errors-result.md` §2 | note |
| `docs/guides/app.md:34` | «`ArchApp.def` ссылается на него»; в `example.arch.ts` `def` приходит через `...ExampleGraph` (`example.arch.ts:10`) | не ошибка (поле `def` у `ArchApp` есть); можно уточнить «через вход графа» при следующей правке | note |

**Вердикт:** без расхождений (0 error, 0 warn, 3 note).

## Отчёт `dmg-reviewer` (шаг 6, ревью `d456083..e49f492`)

**Счёт: error — 0, warn — 4, note — 10.** Блокеров для релиза нет. Все команды критериев зелёные, включая `bun run e2e` (`e2e: ok`). Но замечания warn по брифу (шаг 6: «warn закрыты») нужно закрыть до шага 7. Три из четырёх — в `tasks-screen.ts`, и это то, что авторы `dmg-ui` скопируют первым.

Статус: готово
Отклонения: нет
Эскалации: нет. Все warn исправляются внутри границ среза (`src/testing/example/screen/**`). Но если код поменяется, `verified:` у `reference/testing.md` и гайда придётся переставить на новый коммит, иначе `docs:covers --strict` станет красным (п. 173 брифа).

### Замечания

| ID | файл:строка | суть | severity |
|---|---|---|---|
| — (D-98, D-51 по духу) | `src/testing/example/screen/tasks-screen.ts:20-24` | У экрана «Мои задачи» нет своего пользователя. На **любое** `created` он берёт вызывающим владельца события (`callers.resolve(payload.ownerId)`) и показывает его список. Если подписчик один на канал или приложение (D-98), экран пользователя X покажет задачи Y, причём от имени Y, который ничего не запрашивал. Образец учит самозванству. Нужно: экран знает пользователя сессии и реагирует только на его события (или вызывает от его имени); сценарий 5 при этом останется зелёным. Бриф Р-6 заложил это сам, автор шёл по брифу. | warn |
| — | `src/testing/example/screen/tasks-screen.ts:19-34` | Гонка: два события подряд дают два параллельных `listTasks`, и список берётся у ответа, пришедшего последним, а не у последнего запроса. Устаревший список затирает свежий. Повторный `open()` удваивает подписку, отписка из `on` выбрасывается. Пример для копирования должен применять только последний запрос и защищаться от повторного `open`. | warn |
| ERR-06 | `src/testing/example/screen/tasks-screen.ts:25,33` | `Err` резолвера и UC молча отбрасывается (`return` / `if (res.ok)`). То, что список не меняется, — решение Р-6, но в коде нет ни ветки по умолчанию, ни следа в логе, ни комментария с причиной. Копирующий получит «проглоченные» отказы. | warn |
| CODE-04 | `src/testing/example/screen/screen-def.ts:11` | `(ФР-9)` — ID требования трека u7-school в коде пакета, по сути тот же `TR-NN`, который запрещён. Для читателя пакета он ничего не значит. Это единственное вхождение `ФР` в `src/`. | warn |
| — (D-51) | `src/testing/example/screen/screen.test.ts:206-210` | В тесте 6 вызывающий — `SystemCaller` с выдуманным `from: { kind: 'useCase', module: 'admin', name: 'purge' }`. Для внешнего слоя D-51/D-98 допускают только `kind: 'app'`. На результат не влияет (бросок раньше), но тест — образец «как тестировать»; подойдёт пользователь из сценария 5. | note |
| TST-04 | `src/testing/example/screen/screen.test.ts:80-110, 160-202` | Сценарии 2 и 5 — около 30 и 43 строк против 10–20. Для приёмочного теста объяснимо; сценарий 2 можно разбить на «узел» и «рёбра и виды». | note |
| TST-09 | `src/testing/example/screen/screen.test.ts:125-126` | «Узлов и рёбер без `provider` нет» проверяет сборщик ядра, а не поставщика: `provider` ставит `GraphBuilder`, и это покрыто в Ф1. Ожидание по брифу, к удалению не обязательно. | note |
| CODE-04 | `src/testing/example/example.arch.ts:5-9` | `D-97` стоит в третьем предложении JSDoc; юнит на нескольких решениях перечисляет их в первом (там уже D-45). | note |
| CODE-04 | `src/testing/example/screen/screen-kinds.ts:6` | «приложение UI не часть доменного приложения (D-95)»: в D-95 этого нет. Источник — `system-landscape.md` §3 u7-school, на него из пакета не сослаться. Убрать ссылку или указать решение, где это сказано. | note |
| CODE-01 | `src/cli/scaffold/project-files.ts:221,227` | Имя `…Graph` — `replace(/AppDef$/, '')`. Ошибку это не вносит: `APP_NAME` `^[a-z][a-z0-9-]*$` (`project-scaffold.ts:13`) закрывает случай невалидной константы из ревью Ф2, а `constant` всегда `${toPascal}AppDef`. Но факт выводится строковой хирургией в шаблоне, а не лежит рядом с `constant` в `ScaffoldLayout.appDef`. Путь `./${appDef.name}.graph` повторяет `graphFile` вторым источником (страхует e2e обоих профилей). | note |
| — | `docs/reference/graph.md:117` | `kind-conflict` описан только при `mount`, а D-92 говорит «при сборке и монтировании», и конструктор публичного `Graph` (`graph.ts:73-74`) сверяет тоже. Через `GraphBuilder` код недостижим (раньше срабатывают `duplicate-kind` и `duplicate-provider`). С §8 противоречия нет. | note |
| — | `docs/reference/graph.md:15`, `docs/guides/graph-extension.md:39-40` | Не описана форма вклада. У `GraphNodeInput` поля `kind, id, label, description, visible?, props?`, `parent` и `provider` не передаются. У `GraphEdgeInput` — `kind, from, to, props?`. Тип схемы `props` (valibot) тоже не назван. Без IDE или кода это приходится угадывать. В «Ловушки» гайда стоит добавить два пункта из warn выше: вызывающий — пользователь канала, а не владелец события; гонка асинхронных обработчиков. | note |
| — | `docs/decisions.md` (D-95) | Изменения `v0.4.0..HEAD`, ломающие API, не названы поимённо: из `dmg-core/graph` убраны `buildGraph`, `DomainGraph`, `ModuleLink`, `*Node`, а у `DefIndex` убран `id`. D-95 говорит только «отдельной структуры графа домена нет». `ArchApp.name`/`modules` → `def` описаны в D-93; `visible`/`exposed` в `normalize()` — в D-94. Рекомендую перечислить удалённое в сообщении коммита релиза. | note |

Без замечаний проверено:
- **Правила:** ARC-04/07/08 (только `contract`, `api.dispatch`), ARC-13 (`SCR-01`, свой корень `example-ui`), MAN-01, MAN-07 (ссылки объектами, в форме — именами), CODE-01 (типы в `*.types.ts`), CODE-02, TST-05, TST-08 (кроме кандидата ниже), TST-10 (тестов типов нет).
- **Решения и бриф:** D-48 (отбор по `kind` — запрос к графу), D-97 (`{ ...Graph, … }` в образце и каркасе), Р-1–Р-8.
- **Типизация и тексты:** `dispatch` типизирован хорошо: `D extends M['useCases'][number] & AnyUseCaseDef` плюс `InputOf`/`UseCaseErrorOf`. В текстах исключений и правила только имена из манифеста и `id` узла, данных события нет.
- **Тест:** 8 сценариев таблицы «Red», тексты дословно, ожидания не ослаблены (сценарий 2 сверяет узел целиком — строже брифа).
- **Тесты каркаса** пересчитаны и стали строже: добавлены `not.toContain('def:')` и `not.toContain('AcmeAppDef')`.

### Приёмка

| критерий | команда | итог |
|---|---|---|
| бриф 1 / spec 1, 8 | `bun run check` | зелёный: biome, tsc, 2033 теста (2025 + 8), `docs:covers`, `docs:jsdoc` |
| бриф 1 / spec 8 | `bun run e2e` | `e2e: ok`, код 0 (оба профиля, `graph_e2e`, smoke `ExampleArch` + `ScreenArch`) |
| бриф 1 / spec 1 | `git diff --stat d456083..34aa418 -- src/graph src/arch` | пусто |
| бриф 2 / spec 1 | `bun test src/testing/example/screen` | 8 pass; `SCR-01: экран example-ui/about …` в отчёте, код 1 |
| бриф 3 | `rg -nP "from '#core/(?!index'\|…)" src/testing/example/screen -g '!*.test.ts'` | пусто |
| бриф 4 / spec 2 | `graph … --out g1.json` и `g2.json`, `sha256sum` | совпали (`c9636f48…`); 32 узла, 39 рёбер, 0 внешних |
| бриф 4 | `jq`: `.nodes[0].kind=="app"`; элементы без `provider`; `providers` | `true`; 0; `["dmg-core","example-screen"]` |
| бриф 5 / spec 7 | `jq`: `useCase`/`event` без `props.exposed`; узлы без `visible` | 0; 0 |
| бриф 5 / spec 7 | `rg -n "layout\|runners\|root" src/domain/contracts/app-def*.ts` | пусто |
| бриф 6 | `bun run docs:covers --strict` (код самой команды) | код 0, `warn:` нет |
| бриф 6 | `bun run docs:jsdoc`; `grep "ArchApp.def" graph-app.types.ts` | код 0; пусто |
| бриф 7 | `covers:` в двух новых документах; `grep graph-extension` / `reference/graph.md` / `graph.json` | есть; 4 файла; 2 файла; `graph.md` — 2, `README.md` — 1 |
| п. 5 задачи | `git diff --stat d456083..e49f492 -- src/graph` | только `graph-app.types.ts` (1+/1−, JSDoc) |
| §8 и D-92/D-95 против `graph.md` | сверка документа и ключей `g1.json` | совпадает: поставщик у узла, один родитель, несколько корней, подъём, `id`-путь, монтирование, внешние ссылки, шапка, `exposed`/`visible`/`scale`, правила любого поставщика. Порядок ключей узла и ребра в файле — как в таблице. Расхождений уровня error нет |
| tarball | `package.json` `files` + проверка e2e на лишнее | лишнего нет; тесты только в `src/testing/example/**` (так задумано, Р-8) |
| бриф 8 / spec 8 | повторный аудит `documentarian` (шаг 5) | мной не проверялось: отчёта шага 5 в брифе нет |
| бриф 9–10 | — | не применимы до шага 7 (`version` пока `0.4.0`) |

### Документы (п. 6)

`reference/graph.md` полон по брифу: формат, `id`, 12 кодов, подъём и монтирование, виды домена, команда.

Гайд `graph-extension.md` укладывается в шаблон (75 строк), шаги 1–8 соответствуют образцу. Написать по нему расширение без чтения кода ядра почти можно. Не хватает формы вклада (`GraphNodeInput`/`GraphEdgeInput`) и двух ловушек из warn выше (см. note к `graph.md:15`).

### Наблюдения для Ф6

- `scripts/domain-arch.ts:51` u7-school собирает `ArchApp` с `modules: DOMAIN_MODULES` — на `v0.5.0` это ломается. Нужны `SchoolAppDef` (D-93), `gen.appDef` в `dmg-core.json` и конфиг `{ ...SchoolGraph, layout, … }` (D-97, как в образце и каркасе).
- `scripts/gen-e2e.e2e.ts:91` тоже передаёт `modules:` — сверить с новым `ArchApp`.
- `normalize()` теперь всегда отдаёт `visible`, у UC и событий ещё `exposed` (D-94). Ожидания тестов домена u7-school на `normalize` (6 тестов модулей и `modules/course/src/course.module.serves.test.ts`) придётся пересчитать, а не ослаблять.
- Удалённые `buildGraph`/`DomainGraph` u7-school не потребляет (сверено в брифе Ф3); `DomainGraph` в `scripts/domain-check.ts` — локальный тип.
- `AGENTS.md`: строка «`dmg-core@0.4.0`», `dmg:sync`, `agents:sync`.
- Для `dmg-ui-entry.md`: если warn по `TasksScreen` не исправят до релиза, предупредить `dmg-ui`, что образец экрана берёт вызывающим владельца события и что у него гонка ответов.

Кандидат в чистку тестов: `src/testing/example/app/example-app.test.ts:299` — цепочку «событие → UC в oplog с причиной-событием и `correlationId`» повторяет сценарий 5 `src/testing/example/screen/screen.test.ts:160`.
Кандидат в чистку тестов: `src/testing/example/screen/screen.test.ts:125-126` — «без `provider` нет» повторяет гарантию `GraphBuilder` (Ф1).

Логи прогонов:
- `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/7399221e-24b5-4a63-8fc0-71078657b5e8/scratchpad/check.log`
- `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/7399221e-24b5-4a63-8fc0-71078657b5e8/scratchpad/e2e.log`
- `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/7399221e-24b5-4a63-8fc0-71078657b5e8/scratchpad/g1.json`
- `/tmp/claude-1000/-home-nur-dev-kalki-u7-school/7399221e-24b5-4a63-8fc0-71078657b5e8/scratchpad/g2.json`

Дерево `~/dev/tools/dmg/dmg-core` после всех прогонов чистое.
