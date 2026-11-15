# Бриф среза: dmg-core/f3-domain-provider

## Расхождения плана и spec с кодом (до red-тестов)

1. **Сценариев в `src/graph/domain-graph.test.ts` — 16 `it`, не 15** (`:161, 167, 188, 234, 245, 259, 280, 292, 304, 317, 338, 355, 367, 377, 392, 401`). Таблица ниже покрывает 16 и два сценария `def-index.test.ts:73, 81`.
2. **`buildGraph`, `DomainGraph`, `ModuleLink` в пакете не потребляет никто, кроме реэкспорта** `src/graph/index.ts:7-19` и самих `domain-graph.ts`/`domain-graph.test.ts`. `src/arch/**` работает на `DefIndex` напрямую (`arch-checker.ts:3`, `def-checker.ts:7`, `file-checker.ts:3`, `assembly-checker.ts:3`, `app-def-checker.ts:2`); CLI, `arch-report.ts`, `scripts/*` пакета, `docs`, `skills`, `llms.txt`, `README.md` имён не содержат. Переводить на подъём нечего: сверка ссылок с `dependsOn` уже живёт на `DefIndex` (ARC-04, `def-checker.ts:381`).
3. **Критерий плана `rg "buildGraph|DomainGraph|ModuleLink" src docs skills llms.txt`** в `docs`, `skills`, `llms.txt` пуст уже сейчас. Предлагаю: `rg -n "buildGraph|DomainGraph|ModuleLink|domain-graph" src docs skills llms.txt README.md` пуст.
4. **u7-school прежний граф не потребляет.** Из `dmg-core/graph` импортируется только `normalize` (`scripts/domain-check.ts:11`, 6 тестов модулей домена, `modules/course/src/course.module.serves.test.ts:3`). `DomainGraph` в `scripts/domain-check.ts:19` — локальный тип скрипта. Для Ф6 правок по API графа нет.
5. **Рабочее место `DomainProvider` из плана (`src/domain/app/`) невозможно**: ARC-11 запрещает `domain` импортировать `graph`. Место — Р-5.

## Границы

- Репо пакета `~/dev/tools/dmg/dmg-core`:
  - ядро: `src/graph/{graph,graph.types,graph-builder,graph-document,graph-document.types,graph-error.types,kind-registry.types,index}.ts` и их тесты, `graph.fixture.ts`;
  - новый каталог `src/graph/domain/`;
  - удаление `src/graph/domain-graph.ts`, `domain-graph.test.ts`;
  - `src/graph/def-index.ts` (удаление `id()`, JSDoc), `def-index.test.ts`;
  - `src/arch/def-checker.ts`, `def-checker.test.ts`, `violation.ts` (MAN-16 — если принят О-1);
  - `src/domain/contracts/module-def.ts` (только JSDoc `localId`), `module-def.test.ts:93` (только имя теста);
  - 3b: `src/cli/main.ts`, новый `src/cli/graph-command.ts`, `src/cli/main-graph.test.ts`, `src/testing/example/example.graph.ts`, `src/testing/index.ts`, `scripts/consumer-e2e.sh`;
  - документы — раздел «Документы».
- Не трогать:
  - `normalize.ts` и Def (кроме JSDoc выше); учебный домен `src/testing/example/{todo,users}` и `example.app.ts` (признаки и `scale` в образце не проставляются — тесты признаков идут на локальных Def фикстуры);
  - остальные методы `DefIndex`, `ArchChecker`, `FileChecker`, `AssemblyChecker`, `AppDefChecker`;
  - каркас `src/cli/scaffold/**` и `src/gen/**` (О-5);
  - `package.json`, `bun.lock`; `node_modules/dmg-core` и весь u7-school.
- Ядро (`graph*.ts`, `kind-registry*.ts`) не импортирует `./domain/**`, `./def-index`, `./normalize`, `../domain`, `../app`, `../arch`. Поставщик домена пользуется ядром только через `GraphProvider`, `GraphKinds`, `GraphId`.

## Решения брифа

### Ядро (решения Нурболата 1 и 3)

**Р-1. Видимость — поле узла.**

```ts
// graph.types.ts (сейчас :6-22)
type GraphNodeInput = { kind; id; label; description; visible?: boolean; props? };
type GraphNode      = { id; kind; label; description; visible: boolean; parent?: string; provider; props };
```

- Не задано поставщиком — `false` (как D-94).
- В `GraphNode` и в документе поле есть всегда, включая `false`. Место — сразу после текстов: `id, kind, label, description, visible, parent?, provider, props`.
- `mount` сохраняет значение. У ребра поля нет.
- Вариант «писать только `true`» отвергаю: читатель документа должен был бы знать умолчание. Цена — одна строка на узел (О-4).

**Р-2. Реестр видов в `Graph` и шапке.**

```ts
// kind-registry.types.ts
type GraphKindInfo = { readonly kind: string; readonly label: string; readonly description: string };
// graph.types.ts
type GraphAppInfo      = { readonly name: string; readonly version: string };            // шапка `app`
type GraphProviderInfo = { readonly name: string; readonly version: string;              // было :39-42
                           readonly nodeKinds: readonly GraphKindInfo[]; readonly edgeKinds: readonly GraphKindInfo[] };
type GraphParts        = { providers: readonly GraphProviderInfo[]; nodes; edges };       // :55-59
// graph.ts
class Graph { readonly providers: readonly GraphProviderInfo[] }                          // :21
// graph-document.ts
static of(graph: Graph, header: { app: GraphAppInfo }): GraphDocument                     // :19
```

- `Graph` несёт описания видов без схем. Схема valibot нужна только при сборке (`KindRegistry`): она не сериализуется, а две схемы нельзя сравнить по смыслу. `KindRegistry` в `Graph` не кладётся.
- `GraphBuilder.build()` (`graph-builder.ts:34`) собирает запись поставщика из `provider.kinds()`: `kind`, `label`, `description`.
- Порядок: поставщики — `name`, `version` (как сейчас, `graph.ts:40`); виды внутри записи — по `kind`, по кодовым единицам. Оба массива есть всегда, у поставщика без видов — `[]`.
- Шапка документа: виды внутри записи поставщика, узлы и рёбра раздельно — ключи `name, version, nodeKinds, edgeKinds`; у вида — `kind, label, description`. Схема свойств в шапку не пишется (решение называет три поля).

**Р-3. Сверка видов** — в `Graph.providersOf` (`graph.ts:40`), общем для `build()` и `mount()`. Новый код `GraphErrorCode` — `'kind-conflict'`.

| Случай | Итог |
|---|---|
| одноимённый вид (в своём пространстве) у поставщиков с разными `name` | `kind-conflict` |
| одинаковые `(name, version)`, списки видов равны (`kind`, `label`, `description`) | одна запись, не конфликт |
| одинаковые `(name, version)`, списки видов различаются | `kind-conflict` |
| один `name`, разные `version` | две записи, не конфликт, даже при разных текстах и составе |

- Последняя строка — следствие О-4 Ф1 (формат 1 описывает одно приложение).
- В одном `GraphBuilder` повтор вида по-прежнему ловит `KindRegistry` раньше — `duplicate-kind`.
- Текст ошибки называет вид, пространство и обоих поставщиков.

**Р-4. Чтения по узлу** (закрывает наблюдение ревьюера Ф1):

```ts
outgoing(id: string, kind?: string): readonly GraphEdge[];  // from === id
incoming(id: string, kind?: string): readonly GraphEdge[];  // to === id; id может быть внешним
```

- Порядок канонический; неизвестный `id` — `[]`.
- Через них читаются прежние обратные связи (`calledBy`, `publishers`, `subscribers`, `usedBy`); они же — вход правил поставщиков в Ф4.

**`GRAPH_FORMAT` остаётся 1** (`graph-document.ts:5`): формат до тега не публиковался. D-92 описывает итоговый формат 1.

### Поставщик домена

**Р-5. Место и состав** — подкаталог `src/graph/domain/`, экспорт из `dmg-core/graph`. Вариант «файлы прямо в `src/graph/`» отвергаю: подкаталог отделяет поставщика от ядра физически и grep-критерием.

| Юнит | Файл | Отвечает за |
|---|---|---|
| `DomainProvider implements GraphProvider` | `domain-provider.ts` | вклад домена: узлы и рёбра по `AppDef` |
| `DomainIds` | `domain-ids.ts` | `id` узла по Def — единственное место правил дерева |
| `DOMAIN_KINDS: GraphKinds` | `domain-kinds.ts` | таблица видов и схем свойств (данные, образец — `ERROR_KINDS`) |
| `GraphApp` (тип) | `graph-app.types.ts` | вход сборки графа приложения |
| `AppGraph` | `app-graph.ts` | `GraphApp` → `Graph` и `GraphDocument` |
| фикстура | `domain-provider.fixture.ts` | модули `notes`, `shop`, `cart` из прежнего теста и их `AppDef` |

```ts
class DomainProvider implements GraphProvider {
  constructor(app: AnyAppDef);
  readonly name: 'dmg-core'; readonly version: string;
  readonly ids: DomainIds;
  kinds(): GraphKinds; contribute(): GraphContribution;
}
class DomainIds {
  constructor(app: AnyAppDef);              // владельцы — DefIndex.from(app.modules)
  app(): string;
  module(def: AnyModuleDef): string;
  aggregate(def: AnyAggregateDef): string;
  operation(def: AnyOperationDef): string;  // UC, ER, Job
  event(def: AnyEventDef): string;
  error(def: AnyErrorDef): string;
  rule(def: AnyDomainRule): string;
}
type GraphApp = { readonly def: AnyAppDef; readonly providers?: readonly GraphProvider[] };  // имя поля — как ArchApp.def
class AppGraph {
  constructor(app: GraphApp);
  build(): Graph;                            // DomainProvider(app.def) + app.providers
  document(version: string): GraphDocument;  // шапка app: { name: def.name, version }
}
```

- **Имя поставщика** — `dmg-core`.
- **Версия поставщика** — `version` из `package.json` пакета статическим импортом JSON (`import manifest from '../../../package.json' with { type: 'json' }`).
  - Проверено в scratchpad: `tsc` с `module: Preserve` и bun принимают; `module: Preserve` стоит в пакете (`tsconfig.json`), в шаблоне каркаса (`src/cli/scaffold/project-files.ts:161`) и в u7-school (`tsconfig.json:5`).
  - Вариант «версию передаёт вызывающий» отвергаю: поставщик знает свою версию сам, как будет знать `dmg-ui`.
  - Риск: это первый JSON-импорт в `src`. Потребитель с `module`, не включающим `resolveJsonModule`, получит ошибку `tsc` на любом импорте `dmg-core/graph`. Проверяется шагом e2e (3b).
- **Корневой узел приложения** ставит `DomainProvider` из `AppDef`: `id = def.name`, вид `app`.
- **Источник Def**: `AppDef` плюс `DefIndex.from(app.modules)`. Замыкание по `dependsOn` добавляет модули `external` — они остаются узлами приложения со свойством `external: true`, как в прежнем графе (`domain-graph.ts:144`).
- **Поставщик «экран» (Ф5)** получает `DomainIds` (`provider.ids` или `new DomainIds(app)`) и зовёт `ids.operation(GetTaskUcDef)`, `ids.event(…)`. Статической функции нет: `id` зависит от приложения и владельцев.
- **Без ветвления по виду** (`kind-switch.test.ts:12-25` сканирует и подкаталог): вид узла — `def.dmg` присваиванием; обход — отдельными проходами по `m.aggregates`, `m.useCases`, `m.reactions`, `m.jobs` и полиморфными методами `OperationDef` (`aggregates()`, `calls`).
- **Свойства узла** — из `def.normalize()` выбором ключей. Def новых методов не получают.
- **Дублей не отдаёт** (Р-5 Ф1): узлы правил дедуплицируются по `id`, рёбра — по тройке. Повтор ссылки в Def (`rules: [r, r]`) сборку не роняет; о нём сообщает `arch:check`.

**Р-6. Виды узлов.** Имя вида = `dmg` Def. Узлами не становятся: `PolicyDef`, `RulesDef`, `Rule`, статусы и переходы — как в прежнем графе (`domain-graph.ts:109-119`).

| `kind` | `label` | `props` (`v.strictObject`, порядок ключей — как в нормализованной форме) |
|---|---|---|
| `app` | Приложение | `scale?: string` |
| `module` | Модуль | `external: boolean` |
| `aggregate` | Агрегат | `state`, `statuses?`, `transitions?` |
| `useCase` | UC | `exposed`, `type: 'command' \| 'query'`, `callers`, `personal`, `policy`, `input`, `output` |
| `eventReaction` | Реакция на событие | без схемы — `{}` |
| `job` | Задание | `schedule` |
| `event` | Событие | `name` (FQN), `exposed`, `payload` |
| `error` | Ошибка | `kind` (вид ошибки из `ERROR_KINDS`), `payload?` |
| `domainRule` | Доменное правило | без схемы — `{}` |

- **Что не попадает в `props`**: то, что стало полем узла (`label`, `description`, `visible`), сегментом `id` (`name`, `code`), потомком (`modules`, `aggregates`, `events`, `errors`…) или ребром (`dependsOn`, `aggregate`, `calls`, `emits`, `on`, `touches`, `scans`, `errors`, `rules`, `error` правила). Один факт — одно место.
- **`event.props.name`** — исключение: FQN события живёт в данных (шина, oplog) и не равен сегменту `id`.
- **`error.props.kind`** совпадает по имени с `kind` узла, но лежит в `props`. Имя сохранено по `NormalizedError`; переименование разошлось бы с `DomainError.kind`.
- **`transitions.rejects`** остаётся кодами ошибок внутри свойства (L2 — свойства агрегата).
- **JSON-совместимость**: ключ со значением `undefined` не пишется (`statuses`, `transitions`, `payload` ошибки, `scale`) — приём `app-def.ts:32`.
- **Схемы свойств** проверяют состав ключей и типы верхнего уровня. Вложенное (JSON Schema, дерево политики, расписание) — `v.record(v.string(), v.unknown())`: глубину гарантирует `normalize()` и его тесты.
- Свойства полные, со схемами — О-2.

**Р-7. Дерево `id`** — FQN домена с корнем приложения и `/` вместо `.` (Р-4 Ф1).

| Узел | `id` | Учебное приложение |
|---|---|---|
| приложение | `<app>` | `example` |
| модуль | `<app>/<m>` | `example/todo` |
| агрегат | `<app>/<m>/<a>` | `example/todo/task` |
| UC, ER, Job | `<app>/<m>/<op>` | `example/todo/createTask`, `example/todo/releaseRemovedUserTasks`, `example/todo/archiveDoneTasks` |
| событие | `<app>/<m>/<a>/<короткое имя>` | `example/todo/task/created` |
| ошибка | `<app>/<m>/<a>/<CODE>` | `example/todo/task/TASK_NOT_FOUND` |
| доменное правило | `<app>/<m>/<a>/<name>` по агрегату-владельцу ошибки (D-40) | `example/todo/task/withinOpenLimit` |

- Операция — ребёнок модуля, а не агрегата: ER и Job работают с несколькими агрегатами или ни с одним. Принадлежность агрегату — ребро `touches` (§8 п. 2).
- Короткое имя события — остаток FQN после `<m>.<a>.`. Если FQN не по MAN-08, сегмент — полное имя (точка в сегменте разрешена).
- **Коллизии.** Пространство модуля делят агрегаты, UC, ER, Job; пространство агрегата — события, правила, ошибки.
  - Проверено скриптом: в учебном приложении и в 7 модулях u7-school пересечений нет, все имена — валидные сегменты.
  - Совпадают только имена событий и статусов (`archived`, `removed`; в u7-school — 6 пар), но статусы не узлы.
  - Решение по умолчанию — плоское пространство плюс правило MAN-16 (Р-10). Альтернатива — О-1.
- Невалидное имя Def (не сегмент) даёт `invalid-id` ядра с местом сбоя; отдельного правила нет.

**Р-8. Виды рёбер.** `from` — тот, кто объявил ссылку в Def; свойств у рёбер домена нет (`{}`).

| `kind` | `label` | `from → to` | Источник в Def | Прежняя связь |
|---|---|---|---|---|
| `dependsOn` | Зависит от | module → module | `ModuleDef.dependsOn` | `ModuleLink.dependsOn` |
| `touches` | Работает с агрегатом | useCase, eventReaction, job → aggregate | `OperationDef.aggregates()` | `UseCaseNode.aggregate`, `ReactionNode.touches`, `JobNode.scans` |
| `calls` | Вызывает UC | операция → useCase | `calls` | `calls`, `calledBy`, `ModuleLink.calls` |
| `emits` | Публикует | операция → event | `emits` | `EventNode.publishers` |
| `subscribes` | Подписана на | eventReaction → event | `on` | `EventNode.subscribers`, `ModuleLink.event` |
| `failsWith` | Отказывает ошибкой | useCase → error; domainRule → error | `UseCaseDef.errors`; `DomainRuleDef.error` | `ErrorNode.usedBy`; `def.error` правила |
| `checks` | Проверяет правило | useCase → domainRule | `UseCaseDef.rules` | `UseCaseNode.rules`, `DomainRuleNode.usedBy` |

- **Один вид `touches` на три источника**: различие «управляет / трогает / сканирует» несёт вид источника, `aggregates()` полиморфен. Вариант трёх видов отвергаю.
- **Направление `subscribes` — подписчик → событие.** Поднятая связь модулей идёт от модуля реакции к модулю события, обратно прежнему `ModuleLink.event` (`domain-graph.ts:216-227`). Зато все поднятые рёбра читаются одинаково — «зависит от».
- **`type` цели вызова** (`ModuleLink.calls.type`) — свойство узла-цели (`props.type`), в ребре не дублируется.
- **Рёбра к базовым ошибкам** ставятся только для объявленных в `errors` UC, как раньше (`domain-graph.ts:202`). Рёбер «каждый UC → каждая базовая ошибка» нет.

**Р-9. Внешние ссылки.**

| Было | Станет |
|---|---|
| базовая ошибка: `ErrorNode.aggregate: undefined` (`domain-graph.ts:97`) | внешний `id` `dmg-core/<CODE>` (`dmg-core/UNAUTHORIZED`); сравнение по ссылке с `CoreErrors`, как `def-checker.ts:476` |
| `?.name` — агрегат или операция вне модулей (`def-index.ts:64`) | `dmg-core/orphan/<dmg>/<name>` (`dmg-core/orphan/useCase/completeTask`) |
| `?.?.name` и модуль `'?'` — правило с ошибкой вне модулей (`def-index.ts:79`) | `dmg-core/orphan/domainRule/<name>`; узла нет, поля «модуль» нет |
| событие или ошибка вне модулей — узел без владельца (`domain-graph.ts:293-318`) | `dmg-core/orphan/event/<FQN>`, `dmg-core/orphan/error/<CODE>`; узла нет |

- Форма `dmg-core/<CODE>` — плоско под корнем поставщика. Будущий граф пакета даст корень `dmg-core` и узлы вида `error` без узла-группы. Вариант `dmg-core/errors/<CODE>` требует узла-группы.
- Сироты лежат под корнем поставщика, чтобы не пересечься с именами домена. Граф пакета таких узлов не даст — они всегда в `externals()`. Об ошибке автора сообщает MAN-06 (`def-checker.ts:143-205`).
- Сирота больше не узел: тексты Def вне модулей в граф не попадают.
- Форма зафиксирована здесь, альтернативы — О-6.

**Р-10. Правило MAN-16** (если принят О-1) — в `DefChecker` на `DefIndex` (ФР-8: правила пакета остаются на индексе), плюс строка в `ArchRule` (`violation.ts:2-23`).

- Формулировка для `rules.md`: «Имена в одном пространстве графа уникальны: в модуле — агрегаты, UC, ER, Job; в агрегате — события (короткое имя), ошибки (код), доменные правила (D-95)».
- Тексты нарушений:
  - `MAN-16: <заголовок A> и <заголовок B>: одно имя «<name>» в модуле <m>`;
  - `MAN-16: <заголовок A> и <заголовок B>: одно имя «<name>» в агрегате <m>.<a>`.
- Заголовки — существующие: `агрегат todo.task`, `op.title(m)`, `событие <FQN>`, `ошибка <CODE>`, `правило <ruleId>`.
- Без правила сборка графа падала бы `duplicate-node` при зелёном `arch:check`.

**Р-11. `DefIndex`.**
- `id()` (`def-index.ts:62-65`) удаляется: единственный потребитель — `domain-graph.ts:272, 276`.
- `ruleId()` остаётся: им пользуется заголовок MAN-01 (`def-checker.ts:514`). Форма `?.?.name` там — текст проверки, не `id` графа. JSDoc `ruleId` и шапка `def-checker.ts:492` («как в графе») правятся.
- `ModuleDef.localId` остаётся (заголовки проверок, `def-checker.ts:73` и др.). JSDoc `module-def.ts:47` «в графе» меняется на «в сообщениях проверок».

**Р-12. Связи модулей подъёмом.**
- `graph.liftToKind('module')` даёт запись на тройку `(kind, модуль, модуль)` с `sources`. Класса-замены `ModuleLink` нет — потребителей нет.
- Учебное приложение (прототип): `calls`, `dependsOn`, `failsWith`, `subscribes` — все `example/todo → example/users`.
- Новое против прежнего: видны межмодульные `failsWith` и `checks` (правило и ошибка чужого модуля в UC).
- Внешний конец подъём оставляет полным `id`. «Карта модулей» — записи, у которых `graph.node(to)?.kind` равен `module`.
- Сверка с `dependsOn` на графе не добавляется: ARC-04 остаётся на `DefIndex`, дубль запрещён TST-08.

### Команда `dmg-core graph <файл> [--out <путь>]` (3b)

**Р-13.**
- **Класс `GraphCommand`** (`src/cli/graph-command.ts`) по образцу `OplogCommand` (`oplog-command.ts:39-66`): `constructor(root: string)`, `run(argv): Promise<CliResult & { readonly usage?: true }>`. Из `dmg-core/cli` не экспортируется, как `OplogCommand`.
- **Ветка в `main.ts`** — до загрузки `PackageSource`, рядом с `oplog` (`main.ts:19-26`). Код выхода: успех — 0, ошибка ввода (`usage`) — 2 и `USAGE`, прочее — 1.
- **`USAGE`** (`main.ts:11-15`) получает четвёртую строку `dmg-core graph <файл> [--out <путь>]`. Первая строка не меняется — её закрепляет `main.test.ts:41`. Шапка-комментарий `main.ts:2-5` дополняется.
- **Файл-аргумент**: `export default { def, providers? } satisfies GraphApp`. Команда загружает его `import()` по абсолютному пути от `root`. Поставщика домена добавляет `AppGraph`, файл его не перечисляет.
- **Учебный вход** — `src/testing/example/example.graph.ts`: `export const ExampleGraph: GraphApp = { def: ExampleAppDef }` и `export default ExampleGraph`; реэкспорт `ExampleGraph` из `src/testing/index.ts` рядом с `ExampleArch` (`:14`).
- **Версия приложения** — поле `version` файла `package.json` в `root` (`process.cwd()`, как у `init` и `gen`, `main.ts:31`). Нет файла или поля — отказ, значение не выдумывается.
- **Вывод** — `graph.json` в `root`; `--out <путь>` — иной путь, недостающие каталоги создаются. Содержимое — `AppGraph.document(version).serialize()`. Времени, абсолютных путей и окружения в файле нет.
- **Сообщения** (stdout при успехе, иначе stderr):
  - `Записан: <путь> (узлов — N, рёбер — M, внешних ссылок — K)`;
  - код 2: `graph: не указан файл приложения`, `graph: неизвестный флаг <флаг>`, `graph: у флага --out нет значения`;
  - код 1: `graph: нет файла <путь>`, `graph: <путь> — нужен export default { def: AppDef, providers?: GraphProvider[] }`, `graph: в package.json проекта нет version`, `graph: <текст GraphError>` (без стека).

### Решения пакета

**Р-14.** Свободны D-95, D-96 и MAN-16 (поиск по `docs`, `src` пакета и `conductor/architecture`, `conductor/debt` u7-school).
- **D-92** — правка. Первая строка: «домен — поставщик (D-95)». Добавить: `visible` — поле узла; реестр видов в `Graph` и шапке; `kind-conflict` и таблица Р-3; чтения `incoming`/`outgoing`. Раздел «Открыто до тега» удаляется.
- **D-11** — пометка «уточнено D-95: уровни — глубина просмотра одного графа; L0 — подъём к модулю».
- **D-95 «Домен — поставщик графа»** (3a): суть Р-5–Р-12; отвергнутое — узлы-группы, три вида `touches`, сироты узлами, версия поставщика аргументом.
- **D-96 «Документ графа приложения: `dmg-core graph`»** (3b): `GraphApp`, `AppGraph`, источник версии, путь вывода, коды выхода.
- **MAN-16** — строка в `docs/reference/rules.md`.

## Объём и деление

**Рекомендация: 3a и 3b, внутри 3a — две точки зелёного `check`.**

| Часть | Что | Объём | Конец |
|---|---|---|---|
| 3a-1 | ядро: Р-1–Р-4 | 7 исходников, пересчёт 4 тестов ядра, около 12 новых тестов | `check` зелёный, прежний граф ещё жив |
| 3a-2 | поставщик: Р-5–Р-12, удаление `domain-graph*`, D-92, D-95, MAN-16 | 6 новых исходников, 6 новых тестов (около 40 сценариев), 2 удаления | `check` зелёный, критерий `rg` пуст |
| 3b | команда: Р-13, `example.graph.ts`, шаг e2e, D-96 | 2 новых исходника, `main.ts`, 1 тест (около 9 сценариев), `consumer-e2e.sh` | `check` и `e2e` зелёные |

- Формат решается в 3a; 3b — работа по образцу `OplogCommand`.
- Дизайнер заходит дважды в 3a: тесты поставщика пишутся на готовом API ядра (`visible`, `incoming`), а после 3a-1 есть настоящий зелёный срез.
- Одной фазой точек зелёного не будет до самого конца.
- Ревью — одно, по diff 3a и 3b, со сверкой §8. Если 3b уходит в другую сессию — ревью 3a до неё.

## Шаги

**3a-1**
1. **dmg-test-designer (S)** — red-тесты ядра (таблица «Red 3a-1»).
   - Правит только тесты и `graph.fixture.ts`; рабочие файлы не трогает.
   - Ожидаемо красное: `tsc` (нет `visible`, `nodeKinds`, `incoming`, `'kind-conflict'`) и runtime.
2. **Автор (F)** — Р-1–Р-4, экспорт `GraphAppInfo`, `GraphKindInfo` из `src/graph/index.ts`. Итог — `bun run check` зелёный.

**3a-2**
3. **dmg-test-designer (S)** — red-тесты поставщика (таблица «Red 3a-2») и фикстура.
   - Заготовки: `domain-provider.ts`, `domain-ids.ts`, `domain-kinds.ts`, `graph-app.types.ts`, `app-graph.ts` — сигнатуры Р-5, методы бросают `Error('не реализовано')`, как в Ф1.
   - `domain-graph.test.ts` не трогает.
   - Тексты MAN-16 — дословно из Р-10.
4. **Автор (F)** — реализация; удаление `domain-graph.ts`, `domain-graph.test.ts`, `DefIndex.id` и его теста; экспорт; MAN-16; JSDoc (Р-11); D-92, D-11, D-95, `rules.md`, минимум документов. Итог — `bun run check` зелёный.

**3b**
5. **dmg-test-designer (S)** — `src/cli/main-graph.test.ts`; заготовки `graph-command.ts`, `example.graph.ts`.
6. **Автор (F)** — `GraphCommand`, ветка `main.ts`, `USAGE`, реэкспорт, шаг `consumer-e2e.sh`, D-96. Итог — `bun run check` и `bun run e2e` зелёные.
7. **dmg-reviewer (F)** — ревью 3a и 3b: таблица сценариев сверена по файлам; формат сверен с §8 по семи пунктам.

### Red 3a-1 (ядро)

| Файл | Сценарии |
|---|---|
| `graph-builder.test.ts:28-39` | узел `toEqual` плюс `visible: false`; новый: `visible: true` из входа сохраняется |
| `graph.test.ts:84-85` | `providers` — имя, версия, `nodeKinds`, `edgeKinds` по `kind`, без схемы |
| `graph.test.ts` (новые) | `outgoing`/`incoming`: канонический порядок; фильтр по виду; `incoming` внешнего `id`; неизвестный `id` — `[]` |
| `graph.mount.test.ts:87-120` | ожидания `providers` пересчитаны с видами |
| `graph.mount.test.ts` (новые) | четыре строки таблицы Р-3 (вид узла и вид ребра — по одному случаю на конфликт); `visible` узлов `child` сохранён |
| `graph-document.test.ts:15-55` | `providers` в шапке с видами; ключи записи поставщика `name, version, nodeKinds, edgeKinds`; ключи вида `kind, label, description`; ключи узла — с `visible` после `description`, у корня тоже |
| `graph-builder.test.ts:96, 158` | сравнения `providers` пересчитаны |

Тесты сверяют `code`, не текст. `graph.fixture.ts` получает второго поставщика с одноимённым видом — для конфликта.

### Red 3a-2 (поставщик)

Фикстура `domain-provider.fixture.ts`:
- переезжают из `domain-graph.test.ts:24-155`: `NotesModuleDef` (плюс событие `notes.note.added` и ER `indexNote` на него — внутримодульная подписка), `ShopModuleDef`, `CartModuleDef`, `withUniqueRule`, `ruleUc`;
- `AppDef` для них: `NotesAppDef` (notes, todo, users), `ShopAppDef`, `CartAppDef` (cart, shop);
- `ScaledAppDef` со `scale: 'school'`; локальные UC и событие с `exposed: true`, Def с `visible: true`;
- UC с `CoreErrors.UNAUTHORIZED` в `errors`; модуль с Def вне модулей (сироты); UC с правилом дважды.

| Подпункт плана | Файл | Сценарии |
|---|---|---|
| корень, поставщик, признаки | `domain-provider.test.ts` | корень один — узел `app` с `id` имени приложения и `props.scale`; без `scale` ключа нет; у каждого узла и ребра `provider` равен `dmg-core`; `visible` Def — в поле узла; `exposed` — в `props` UC и события; перенос сценариев 1, 10, 11, 13, 14 |
| дерево `id` | `domain-ids.test.ts` | по строке таблицы Р-7; событие с FQN не по MAN-08 — сегмент из полного имени; сироты и базовая ошибка — формы Р-9 (перенос `def-index.test.ts:73`) |
| рёбра и обратные связи | `domain-provider.edges.test.ts` | перенос сценариев 5–9, 12, 15 через `outgoing`/`incoming` |
| связи модулей подъёмом | `domain-provider.lift.test.ts` | перенос 2, 3, 4: вызов между модулями — одна запись `calls` на пару модулей с `sources`; событие между модулями — `subscribes` от модуля реакции; подписка и `emits` внутри модуля записи не дают; правило чужого модуля — `checks` и `failsWith` cart → shop |
| внешние ссылки | `domain-provider.externals.test.ts` | базовая ошибка в `errors` UC — ребро к `dmg-core/UNAUTHORIZED`, `id` в `externals()`; операция, агрегат, событие, ошибка, правило вне модулей — сборка не падает, сироты в `externals()`; повтор ссылки в Def сборку не роняет |
| документ | `app-graph.test.ts` | учебное приложение: шапка `app` — имя и переданная версия; два прогона — одна строка (перенос 16); `JSON.parse(serialize())` строго равен `toJSON()` (`toStrictEqual` — нет `undefined` в `props`); дополнительный поставщик из `GraphApp.providers` попадает в граф |
| MAN-16 | `src/arch/def-checker.test.ts` | агрегат и UC с одним именем; UC и ER с одним именем; событие и правило одного агрегата; тексты — Р-10 |

Не тестировать (TST-09): глубину JSON Schema в `props` (покрыта `*-def.test.ts`), поведение фикстуры, литерал версии пакета.

### Red 3b (команда) — `src/cli/main-graph.test.ts`

По образцу `main-oplog.test.ts:10-18`: процесс `bun main.ts`, `cwd` — временный каталог с `package.json` (`version: '1.2.3'`); файл-вход — абсолютный путь к `example.graph.ts`.

- успех: код 0, `graph.json` в `cwd`, строка `Записан:`; шапка — `format` 1, `app` `{ example, 1.2.3 }`, поставщик `dmg-core` с версией из `package.json` пакета; первый узел — `example` вида `app`; у всех узлов и рёбер есть `provider`;
- два прогона — файлы побайтно равны;
- `--out sub/g.json` — файл там, каталог создан;
- без файла, неизвестный флаг, `--out` без значения — код 2, сообщение, `USAGE`;
- файла нет; экспорт не той формы; нет `version`; `GraphError` (второй поставщик с видом `module`) — код 1, сообщение Р-13, без стека.

Временные файлы-входы пишет тест, импорт пакета — абсолютным путём к `src/index.ts`. Фикстурные `.ts` в `src/cli` не заводить: попадут в поставку.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/graph/graph.types.ts` | узел без `visible`; `GraphProviderInfo` — имя и версия | Р-1, Р-2; новый `GraphAppInfo` |
| `src/graph/graph.ts` | `providers` без видов; чтений по узлу нет; `mount` виды не сверяет (`:208-232`) | Р-2–Р-4 |
| `src/graph/graph-builder.ts:34-52`, `graph-document*.ts`, `graph-error.types.ts`, `kind-registry.types.ts` | — | запись поставщика с видами; `visible` в узле; `'kind-conflict'`; `GraphKindInfo` |
| `src/graph/domain-graph.ts`, `domain-graph.test.ts` | `buildGraph`, `DomainGraph`, `ModuleLink`, 9 типов узлов | удалены |
| `src/graph/domain/*` | нет | Р-5 |
| `src/graph/def-index.ts:62-65` | `id()` с `?.name` | удалён |
| `src/graph/index.ts` | шапка «граф домена L0/L1/L2», реэкспорт `:7-19` | реэкспорт удалён; плюс `DomainProvider`, `DomainIds`, `DOMAIN_KINDS`, `AppGraph`, `GraphApp`, `GraphAppInfo`, `GraphKindInfo`; шапка обновлена |
| `src/arch/def-checker.ts`, `violation.ts` | 14 правил | плюс MAN-16 |
| `src/cli/main.ts`, `graph-command.ts` | команд: `init`, `sync`, `gen`, `oplog` | плюс `graph` |
| `src/testing/example/example.graph.ts`, `src/testing/index.ts` | нет | `ExampleGraph` |
| `scripts/consumer-e2e.sh:57-76` | `smoke.ts` без графа | `version` в `package.json` потребителя; `bunx dmg-core graph node_modules/dmg-core/src/testing/example/example.graph.ts` дважды, `sha256sum` равны; `jq`: первый узел вида `app`, у всех узлов и рёбер есть `provider` |

### Прежний сценарий → новый тест

Порядок в ожиданиях — канонический (узлы по `id`, рёбра `from, kind, to`), а не порядок объявления (Р-7 Ф1). Имена тестов — рабочие.

| № | Прежний сценарий (`domain-graph.test.ts`) | Новый тест | Примечание |
|---|---|---|---|
| 1 | `:161` модули — замыкание по `dependsOn` | `domain-provider.test.ts` «модули — дети корня: замыкание состава по dependsOn» | `dependsOn` — ребро (№ 2). Проверка «нет `facade`» отдельно не переносится: закрыта точным списком ключей `props` модуля (№ 13) |
| 2 | `:167` связи: `dependsOn` и поток событий | `domain-provider.lift.test.ts` «связи модулей учебного приложения» | направление события обратное; плюс запись `failsWith` |
| 3 | `:188` связь `calls`, вид цели | там же «вызов между модулями: запись на пару модулей, sources — операция → UC» | `type` — из `props` узла-цели; 5 прежних связей стали 2 записями с 4 и 1 источником |
| 4 | `:234` события внутри модуля связи не дают | там же «подписка и публикация внутри модуля связи не дают» | в фикстуре появилась настоящая внутримодульная подписка — раньше её не было |
| 5 | `:245` UC → агрегат и обратная | `domain-provider.edges.test.ts` «UC → агрегат: touches; обратная — входящие агрегата» | |
| 6 | `:259` операции → UC, `calledBy` | там же «операции → UC: calls; обратная — входящие calls» | |
| 7 | `:280` ER и Job → агрегат | там же «ER и Job → агрегат: touches; обратные — по виду источника» | `scans` и `touches` — один вид |
| 8 | `:292` событие: владелец, публикаторы, подписчики | там же «событие: родитель — агрегат; входящие emits и subscribes» | владелец — `parent` |
| 9 | `:304` ошибка: владелец и кто объявляет | там же «ошибка: родитель — агрегат; входящие failsWith; вид ошибки в props» | |
| 10 | `:317` доменное правило | `domain-provider.test.ts` «узел правила — под агрегатом-владельцем ошибки»; `edges` «UC → правило: checks; правило → ошибка: failsWith» | полная форма `def` заменена полями узла |
| 11 | `:338` правила с одним `name` у двух агрегатов | `domain-provider.test.ts` «правила с одним name у двух агрегатов — два узла» | |
| 12 | `:355` правило чужого модуля | `edges` «правило чужого модуля: один узел у владельца ошибки, checks от UC обоих модулей» | поле `module` заменено предком |
| 13 | `:367` узлы содержат нормализованные Def | `domain-provider.test.ts` «свойства узла — ключи props по видам» (`it.each`, 9 видов, точные `Object.keys`) | модуль узла — `ancestors` |
| 14 | `:377` статусы, переходы, ошибки агрегата | там же «агрегат: statuses и transitions в props; ошибки — дети» | |
| 15 | `:392` ошибки операций у UC | `edges` «ошибки UC — исходящие failsWith» | порядок — по `id` ошибки |
| 16 | `:401` JSON детерминирован | `app-graph.test.ts` «два прогона — одна строка»; для файла — `main-graph.test.ts` | |
| — | `def-index.test.ts:73` `id`, `?.name` | `domain-ids.test.ts` (путь и сироты); `externals` «операция вне модулей» | `DefIndex.id` удалён |
| — | `def-index.test.ts:81` `ruleId`, `?.?.orphan` | остаётся на месте (заголовок проверок); графовая половина — `domain-ids.test.ts` «id правила; ошибка вне модулей — сирота» | не дубль: разные юниты и разные формы |

Остальные тесты `def-index.test.ts` (`:43, 49, 59, 67`) — без изменений.

## Сверка с §8 `system-landscape.md` (итоговый формат)

| Пункт §8 | Как закрыт после Ф3 |
|---|---|
| 1. Ядро не знает слоёв; домен на общих основаниях; у узла известен поставщик | `DomainProvider` идёт через тот же порт `GraphProvider`; ядро не импортирует `./domain/**` (критерий); у всех элементов домена `provider: 'dmg-core'`; виды — в `Graph` и шапке |
| 2. Один родитель, корней несколько; прочие группировки — рёбра | дерево Р-7; операция — ребёнок модуля, связь с агрегатом — ребро `touches`; узлов-групп нет; второй корень `dmg-core` — у графа пакета, в графе приложения это внешние `id` |
| 3. Подъём — общая операция | связи модулей — `liftToKind('module')`, приложений — `liftToKind('app')`; `ModuleLink` удалён; обратные связи — `incoming` |
| 4. `id` — путь; монтирование; ссылка вне графа | `id` домена — FQN с корнем приложения; базовые ошибки и сироты — внешние `id`; монтирование сверяет виды (`kind-conflict`). Привязка внешних при монтировании — вне трека (О-2 Ф1) |
| 5. Шапка: формат, приложение и версия, поставщики | `format: 1`; `app` — имя `AppDef` и версия из `package.json` проекта; поставщики с версиями и видами; сверх §8 — `externals` |
| 6. Публичность UC и событий, видимость узла, масштаб приложения | `visible` — поле узла; `exposed` — `props` видов `useCase` и `event`; `scale` — `props` вида `app`. Два прочтения по `exposed` — О-3 |
| 7. Проверки принимают правила любого поставщика | не в этой фазе (Ф4); вход таких правил готов — `Graph` с `incoming`/`outgoing` |

## Сохраняемое поведение

- **`DefIndex`** — `from`, `modules`, `operations`, `moduleOf`, `aggregateOf`, `ruleId` — без изменений. Тексты всех существующих нарушений `arch:check` прежние, включая заголовок `правило ?.?.<name>`.
- **`normalize`** и экспорты `Normalized*`, `AnyDef` из `dmg-core/graph` не меняются: их импортируют шаблоны генератора (`src/gen/kinds/operation.ts:76`, `module.ts:56`, закреплено `src/gen/kinds/module.test.ts:52`) и u7-school.
- **Граф строится по невалидным Def**: повтор ссылки, Def вне модулей, внешний модуль — без исключения. Исключение — только коллизия имён (MAN-16) и имя не по правилу сегмента.
- **Модули `external`** — узлы приложения.
- **Правило, на которое не ссылается ни один UC**, в граф не попадает — как раньше (`domain-graph.ts:186`).
- **Тесты, закрепляющие состав:**
  - `src/arch/kind-switch.test.ts:12-25` — сканирует `graph/**` с подкаталогом: без `switch` по `.kind`/`.dmg`/`.op`, сравнений `.dmg ===`, индекса `[x.dmg]`;
  - `src/cli/main.test.ts:38-42` — подстрока первой строки `USAGE`;
  - `src/cli/main-oplog.test.ts:112-135` — `USAGE` при ошибке `oplog`: ветку `oplog` не трогать;
  - `scripts/docs-check.test.ts` — ID правил из кода и документов есть в `rules.md` (MAN-16), пути `@see` живые (при удалении `domain-graph.test.ts` проверить `@see`);
  - `docs:covers` — `docs/concepts/manifests.md` покрывает `src/graph/**` и `src/arch/**`: будет предупреждение о свежести до `verified:`;
  - `scripts/consumer-e2e.sh:44-53` — «лишнее в tarball»: тесты `src/graph/domain/*.test.ts` исключает `package.json:14` (`**`); фикстура и `example.graph.ts` в поставку попадают — так и нужно;
  - `src/arch/arch-checker.test.ts:63-108` — учебный пример без нарушений и точный список файлов с импортом контрактов: `example.graph.ts` лежит вне каталогов раскладки, в список не попадёт (как `example.app.ts`).
- Тестов, закрепляющих список экспортов `dmg-core/graph` или перечень команд CLI целиком, нет.
- **Задел Ф6 (u7-school):** прежний граф не потребляется; `normalize` не меняется. Новое — `AppDef` школы, файл-вход `GraphApp`, скрипт `bun run graph`; в корневом `package.json` поле `version` есть (`0.5.0`). Прогноз по Def 0.4.0: 172 узла, 230 рёбер, внешних нет, коллизий нет.

## Внешние зависимости

- `valibot` (peer): `v.strictObject`, `v.optional`, `v.record`, `v.picklist` — схемы свойств видов.
- `package.json` пакета — статический импорт JSON (Р-5).
- Новых зависимостей нет. Def, шина, UoW, oplog не затрагиваются; `id` графа в данные не пишется.

## Открытые вопросы

- **О-1. Пространство имён `id`.** Агрегат и операция с одним именем в модуле, событие и правило одного агрегата дают один `id`.
  - А: плоское пространство (`id` = FQN) плюс правило MAN-16 в `arch:check`. В учебном приложении и u7-school нарушений нет.
  - Б: узлы-группы (`…/task/events/created`, `…/todo/useCases/createTask`). Ограничений на имена нет, но `id` перестаёт быть FQN, добавляется 3–4 узла на модуль и агрегат, группировка по виду повторяет `kind`.
  - Рекомендация и умолчание — А. Оговорка: имена событий и статусов совпадают почти у каждого агрегата — если статусы когда-то станут узлами, им понадобится своё место.
- **О-2. Свойства узлов — полные или тонкие.**
  - А: всё из нормализованной формы, что не стало полем, сегментом, потомком или ребром, включая JSON Schema и дерево политики. `graph.json` u7-school — около 620 КБ.
  - Б: только признаки и скаляры — около 114 КБ; схемы потребители берут из Def.
  - Рекомендация и умолчание — А: §4 называет контрактом «UC и события со схемами», прежние сценарии 13–14 требуют этих данных, файл не коммитится.
- **О-3. Публичность — свойство вида или поле ядра.** §8 п. 6 перечисляет её рядом с видимостью; решение Нурболата закрыло только видимость.
  - А: `props.exposed` у видов `useCase` и `event` (буква D-94 и ФР-7).
  - Б: общее поле узла `exposed`, как `visible` — срез «контракт» тогда не зависит от соглашений видов, но поле есть у узлов, где публичность не определена.
  - Рекомендация и умолчание — А.
- **О-4. `visible: false` в документе** — писать всегда (умолчание, Р-1) или только `true`.
- **О-5. Каркас `init`: файл-вход графа и скрипт `graph`.** ФР-5 этого не требует.
  - А: не делать в треке; e2e проверяет команду на учебном входе из `node_modules`.
  - Б: шаблон `<имя>.graph.ts`, скрипт `graph` и `version` в `package.json` каркаса (сейчас поля нет — `project-files.ts:115-134`), шаг в e2e обоих профилей — отдельной задачей S в 3b.
  - Рекомендация — Б (`bun run graph` из коробки, e2e на настоящем проекте); умолчание без ответа — А.
- **О-6. Форма внешних `id`** (решение Нурболата задало корень `dmg-core/…`, форму — нет).
  - Базовые ошибки: `dmg-core/<CODE>` (умолчание) или `dmg-core/errors/<CODE>` с узлом-группой в графе пакета.
  - Def вне модулей: `dmg-core/orphan/<dmg>/<name>` (умолчание) или не ставить такие рёбра вовсе — тогда ФР-3 («вместо нынешнего `?.<имя>`») выполняется только для базовых ошибок.

Риск к сведению: приложение с именем `dmg-core` проходит MAN-15 (`app-def-checker.ts:53`) и столкнулось бы с корнем поставщика; правка MAN-15 в границы не входит.

## Правила (ID `docs/reference/rules.md`)

- ARC-10, ARC-11 (поставщик лежит в `graph`, домен о нём не знает).
- MAN-06 (Def вне модуля — источник сирот), MAN-08 (FQN события — основа короткого имени), MAN-15 (имя приложения — сегмент `id`), MAN-16 (новое), ERR-04.
- CODE-01 (kebab-case, тест рядом, типы в `*.types.ts`), CODE-02, CODE-03, CODE-04 (JSDoc до 6 строк, D-92, D-95, D-96 — в шапке юнита).
- TST-04, TST-05, TST-06, TST-08 (сценарий в одном файле — таблица переноса), TST-09, TST-10.
- Решения: D-13 (исключение `GraphError`), D-40, D-42, D-48 (без ветвления по виду), D-59, D-92–D-96.
- Проектные: ООП вместо хелперов, простые типы, без новых зависимостей.

## Документы

`bun run docs:impact` по путям среза: `docs/concepts/manifests.md`, `layers.md`, `domain.md`, `docs/guides/module.md`, `docs/reference/testing.md`.

| Документ | Ф3 |
|---|---|
| `docs/decisions.md` | D-92 (правка), D-11 (пометка), D-95 — 3a; D-96 — 3b |
| `docs/reference/rules.md` | строка MAN-16 |
| `docs/reference/manifests.md` §4 (`:48-55`) | таблица уровней верна по смыслу; под ней две строки: граф строит `DomainProvider` (D-95), связи L0 — подъём. Справочник графа — Ф5 |
| `README.md:99` | строка подпути `dmg-core/graph`: ядро графа, поставщик домена, нормализация, `DefIndex` |
| `docs/concepts/manifests.md` (`covers: src/graph/**, src/arch/**`) | по смыслу не затронут (п. 5 и схема говорят об уровнях просмотра); `verified:` — оркестратор после коммита среза. Переписывается в Ф5 |
| `docs/concepts/layers.md`, `domain.md`, `docs/guides/module.md` | не затронуты: правка — MAN-16 и JSDoc `localId`; предупреждение о свежести снимает `documentarian` в Ф5 |
| `docs/reference/testing.md` (`covers: src/testing/**`) | не затронут: `ExampleGraph` — не хелпер тестов; `verified:` в Ф5 |
| `docs/reference/oplog.md`, `docs/guides/project.md` | не затронуты: `oplog-command.ts` и `scaffold/**` не правятся |
| `llms.txt`, скил `dmg-architecture`, справочник графа, гайд расширения, раздел команд `README.md`, `transport.md:71` | Ф5 (ФР-13) |

Таблица «Что куда» `docs/index.md`: новых документов в Ф3 нет.

## Критерии приёмки

1. После 3a-1, 3a-2 и 3b — `bun run check` зелёный; после 3b — `bun run e2e` зелёный. Тестов не меньше базовой линии после Ф2.
2. `rg -n "buildGraph|DomainGraph|ModuleLink|domain-graph" src docs skills llms.txt README.md` пуст.
3. `rg -n "from '(\./domain/|\./(def-index|normalize)|\.\./(domain|app|arch))" src/graph/graph*.ts src/graph/kind-registry*.ts` пуст.
4. `rg -n "'\?\.|\`\?\." src/graph` находит только `ruleId` (`def-index.ts`, `def-index.test.ts`).
5. Каждая строка таблицы «Прежний сценарий → новый тест» имеет тест в названном файле; ревьюер сверяет по списку.
6. `src/arch/kind-switch.test.ts` зелёный; новый код `kind-conflict` покрыт тестом по `code`.
7. `dmg-core graph` на `example.graph.ts` дважды — `sha256sum` совпадает; первый узел — вид `app`; `jq '[.nodes[], .edges[]] | map(select(.provider == null)) | length'` даёт 0; у узлов UC и событий есть `props.exposed`, у каждого узла — `visible`; в шапке у поставщика `nodeKinds` и `edgeKinds`.
8. `git diff --stat package.json bun.lock` пуст; `git diff --stat src/cli/scaffold src/gen src/graph/normalize.ts src/testing/example/todo src/testing/example/users` пуст.
9. `grep -n "D-95\|D-96" docs/decisions.md` и `grep -n "MAN-16" docs/reference/rules.md` находят записи; в D-92 нет раздела «Открыто до тега»; `bun run docs:covers` без ошибок (предупреждения о свежести допустимы до Ф5).
10. Отчёт ревьюера содержит сверку с §8 по семи пунктам; пункты 1–6 закрыты, оставшееся — только О-2 Ф1 (привязка внешних) и принятые ответы на О-1…О-6.

---

## Решения оркестратора (2026-11-15)

- **Деление — 3a-1 (ядро), 3a-2 (поставщик домена), 3b (команда `graph`)**, как рекомендует бриф; план это допускает. Ревью — одно, по diff всех частей.
- **О-4 — `visible` пишется в документ всегда**, включая `false` (как `props`: читателю не нужно знать умолчание).
- **Расхождения 1–5 приняты:** сценариев 16; критерий `rg` заменён (критерий 2 брифа); место поставщика — `src/graph/domain/`.
- **3a-1 не зависит от открытых вопросов** (Р-1–Р-4 закрыты решениями Нурболата по Ф1) — идёт сразу.
- **Ответы Нурболата (2026-11-15) — открытых вопросов нет:**
  - О-1 — **А**: плоское пространство `id` (FQN) и правило MAN-16 (Р-7, Р-10 действуют как написаны).
  - О-2 — **А**: свойства узлов полные, со схемами (Р-6).
  - О-3 — **А**: `props.exposed` у видов `useCase` и `event`; поля ядра нет.
  - О-6 — базовая ошибка `dmg-core/<CODE>`, Def вне модулей `dmg-core/orphan/<dmg>/<name>` (Р-9 как написан).
  - О-5 — **Б**: каркас `init` получает файл-вход графа `<имя>.graph.ts`, скрипт `graph` и `version` в `package.json`; шаг e2e — в обоих профилях. Отдельная задача S в 3b. Следствия для брифа: `src/cli/scaffold/**` и его тесты входят в границы 3b (строка «Не трогать» про каркас — только для 3a); критерий 8 читать без `src/cli/scaffold`; шаг `consumer-e2e.sh` — `bun run graph` на проекте каркаса обоих профилей (дважды, `sha256sum` равны) вместо входа из `node_modules`; `docs/guides/project.md` дополняется строкой о файле-входе.
- **Авторам:** ничего не эмитить в репо (никаких `tsc --declaration`, пробных файлов) — только scratchpad.

## Отчёты

### 3a-1 — dmg-test-designer (Sonnet), коммит пакета `9359248` (`wip`)

Правил только 4 теста ядра и `graph.fixture.ts`. Новых тестов 22: `graph-builder` — 1, `graph` — 10 (виды в `providers`, `outgoing`/`incoming`), `graph.mount` — 9 (`visible` при монтировании; 8 на сверку видов Р-3), `graph-document` — 2; пересчитано 8. `bun test`: 1865 pass / 29 fail — только четыре файла тестов ядра; `lint` зелёный; `tsc` красный в них же и в фикстуре.

- Один новый тест зелёный уже сейчас и должен таким остаться: «разные виды у разных name — не конфликт».
- В фикстуре: `toyInfo(version?)`, `visibleNode`, `rivalKinds`, `rivalProvider` (второй поставщик с одноимёнными видами `dept` и `uses`).
- Тест порядка видов использует имена `B`, `a`, `b` — правилу сегмента они соответствуют.
- Текст ошибки `kind-conflict` проверяется по подстрокам (вид и оба поставщика) помимо `code`.

### 3a-1 — автор (Fable), коммит пакета `2732f5c`

Р-1–Р-4 реализованы, тесты не правились. `bun run check` зелёный: 1894 pass / 0 fail (было 1865 + 29 красных), `lint`, `tsc`, `docs:jsdoc` без замечаний; критерий 3 (импорты ядра) пуст.

- **Сверка видов** — `Graph.providersOf`: записи с одной `(name, version)` сливаются после сравнения списков (`sameKinds`), затем у каждого вида проверяется единственный владелец по имени поставщика (`kindOwners`). Версии одного поставщика между собой не сверяются.
- **Нормализация записи поставщика** (три поля вида, порядок по `kind`) — только в `Graph`: `GraphBuilder` передаёт виды как объявил поставщик, схема свойств в `Graph` не попадает.
- **`outgoing`/`incoming`** — фильтр по каноническому списку рёбер, как `children()`; индекса по узлу нет. Если правила поставщиков в Ф4 упрутся в скорость — добавить индекс, API не изменится.
- **`GraphKindSpec`** теперь `GraphKindInfo & { props? }` — описание вида в одном типе.

### 3a-2 — dmg-test-designer (Sonnet), вошло в коммит пакета `a031eac`

Заготовки пяти юнитов, фикстура `domain-provider.fixture.ts`, шесть файлов тестов в `src/graph/domain/` (72 теста) и блок MAN-16 в `src/arch/def-checker.test.ts` (4 теста). До реализации: 74 красных по делу, `lint` и `tsc` зелёные. Все 16 строк таблицы переноса и две строки `def-index` имеют тест в названном файле (сверено оркестратором по файлам).

- Приложения фикстуры: `NotesAppDef`, `TodoOnlyAppDef`, `ShopAppDef`, `CartAppDef`, `ScaledAppDef`, `PortalAppDef` (признаки и базовая ошибка), `OrphanageAppDef` (сироты), `DupAppDef` (повтор правила), `LegacyAppDef` (событие не по MAN-08, внешний модуль).
- Решения дизайнера: порядок заголовков в тексте MAN-16 — порядок обхода (агрегат, затем UC, ER, Job; в агрегате — события, ошибки, правила); пара «ошибка и событие/правило» в MAN-16 не покрыта (в брифе её нет); тексты видов (`label`, `description`) не проверяются — только имена.

### 3a-2 — автор (Fable), коммит пакета `a031eac`

Р-5–Р-12 реализованы, тесты не правились. `bun run check` зелёный: 1953 pass (1894 + 76 новых − 16 сценариев `domain-graph.test.ts` − 1 тест `DefIndex.id`). Критерии 2, 3, 4, 8 брифа выполнены.

Отклонения от брифа:
- **`DefIndex.eventLocalName`** — новый метод (короткое имя события). Нужен в двух местах: `DomainIds.event` и MAN-16; без него правило дерева и проверка коллизий разошлись бы. `checkFqn` (MAN-08) не тронут.
- **`DOMAIN_PROVIDER`** — константа имени поставщика (`domain-kinds.ts`, экспорт из `dmg-core/graph`): она же корень внешних `id`.
- **Два `DefIndex`** на приложение — в `DomainProvider` и в `DomainIds`: конструктор `DomainIds(app)` зафиксирован Р-5, делить индекс значило бы менять сигнатуру.
- **Ключи свойств** перечислены в `DomainProvider` (выбор из `normalize()`) и в схемах `DOMAIN_KINDS`: расхождение ловит сборка (`invalid-props`) и тест ключей.
- **`verified:`** в `docs/concepts/manifests.md` в Ф3 не ставится: документ ждёт сверки и по изменениям Ф2 (`src/domain/contracts/**`), её делает `documentarian` в Ф5.

Учебное приложение: 30 узлов, 36 рёбер, внешних нет, документ ≈ 40 КБ.

### 3b — dmg-test-designer (Sonnet) и автор (Fable), коммит пакета `bc7c5a6`

Дизайнер: `src/cli/main-graph.test.ts` (10 тестов по списку «Red 3b», все красные до реализации), заготовка `graph-command.ts`, рабочий `example.graph.ts`. Автор: `GraphCommand`, ветка `main.ts` и строка `USAGE`, реэкспорт `ExampleGraph`, D-96. `bun run check` — 1963 pass, `bun run e2e` — ok.

- **Пути в сообщениях** — как введены (`Записан: graph.json`, `Записан: sub/g.json`, `graph: нет файла <аргумент>`): абсолютных путей в выводе нет.
- **Форма экспорта** проверяется по признакам (`def.dmg`, `providers` — массив), а не `instanceof`: файл проекта и CLI могут получить разные экземпляры пакета.
- **Сверх Р-13:** четвёртая ошибка ввода — `graph: лишний аргумент <x>` (второй позиционный аргумент), код 2.
- **Шаг e2e** с командой — на проекте каркаса обоих профилей (О-5 Б), в задаче каркаса.

### 3b — каркас `init` (Sonnet, автор по образцу), коммит пакета `3d85807`

О-5 Б: оба профиля создают `scripts/<имя>.graph.ts` (`export default { def: <Имя>AppDef } satisfies GraphApp`), скрипт `graph` и `version: 0.1.0` в `package.json`, строку `graph.json` в `.gitignore`. 13 тестов каркаса были красными до реализации; `check` — 1969 pass, `e2e` — ok (гейт перезапущен оркестратором).

- **Место файла-входа** — `scripts/`, рядом с `arch-check.ts` (решение оркестратора): файл импортирует `dmg-core/graph` и `AppDef`, домену и корню сборки он не принадлежит. Путь — поле `ScaffoldAppDef.graphFile`.
- **Слияние `version`**: `ProjectManifest.merge` считает `version` умолчанием каркаса — версия проекта сохраняется без конфликта (иначе `init` на проекте с версией обрывался бы).
- **e2e**: `graph_e2e` в конце `profile_e2e` — два прогона `bun run graph`, равный `sha256sum`, корень вида `app`, поставщик у всех элементов, виды в шапке, `props.exposed` у UC.
- Существующий `.gitignore` проекта `init` не дописывает (прежнее поведение: коллизия).

### Ревью Ф3 — dmg-reviewer (Fable), diff пакета `754fda7..3d85807`; доработка — коммит `153b602`

**Итог: 0 error, 6 warn, 16 note.** Все warn закрыты в `153b602` (`check` — 1975 pass, `e2e` — ok). Решений Нурболата не потребовалось.

| № | ID | файл:строка | суть | severity | что сделано |
|---|---|---|---|---|---|
| 1 | MAN-16 | `src/arch/def-checker.ts:486` | два `ModuleDef` с одним именем в замыкании `dependsOn` давали `duplicate-node` при зелёном `arch:check` | warn | MAN-16 расширено: пространство приложения — модули замыкания; `rules.md`, D-95 |
| 2 | критерий 5, TST-05 | `src/graph/domain/domain-provider.test.ts:108` | сценарий 11 ослаблен: нет связи «UC → правило своего агрегата» | warn | проверка входящих `checks` обоих правил |
| 3 | Р-13, TST-06 | `src/cli/graph-command.ts:67` | ветка «лишний аргумент» без теста | warn | тест добавлен |
| 4 | MAN-16, TST | `src/arch/def-checker.ts:500` | «ошибки (код)» и правило двух UC без теста | warn | два теста |
| 5 | TST-09 | `src/graph/domain/domain-provider.fixture.ts:482` | внешний модуль — узел с `external: true` — без проверки | warn | тест добавлен |
| 6 | TST | `src/graph/def-index.ts:66` | у `DefIndex.eventLocalName` нет теста веток | warn | тест в `def-index.test.ts` |

Note, исправленные заодно: флаг с одним дефисом принимался за файл (9); текст `kind-conflict` при разном составе видов (22); шапка `example.graph.ts` ссылалась на D-95 вместо D-96 (14); история вместо знания в фикстуре и в D-92 (15, 16); фраза D-95 о правиле с базовой ошибкой (11).

Note, оставленные как наблюдения:
- **7.** Агрегат, перечисленный в двух модулях и без операций, даёт `duplicate-node` при зелёном `arch:check` (с операциями ловит MAN-13).
- **8.** Сырой стек вместо строки `graph: …`: файл-вход бросает при импорте, элемент `providers` не поставщик, `package.json` — невалидный JSON, `--out` указывает на каталог. Файл при этом не пишется.
- **10.** Два `ErrorDef` с одним кодом в агрегате дают и ERR-04, и MAN-16; два разных `ModuleDef` с одним именем в составе — и MAN-15, и MAN-16.
- **12.** Приложение с именем `dmg-core` столкнётся с корнем поставщика (риск записан выше; правка MAN-15 вне границ).
- **13.** Сравнение `.dmg !== 'app'` в `graph-command.ts` — проверка ввода CLI, вне `kind-switch.test` (принято).
- **К §8:** `provider` элемента — имя без версии; `incoming`/`outgoing` — линейный проход без индекса.
- **Кандидаты в чистку тестов (TST-08, TST-09)** — на триаж финального гейта: версия поставщика сверяется в трёх тестах (17); «первый узел — корень вида `app`» — на четырёх уровнях (18); ключи записи поставщика — в `graph.test.ts` и `graph-document.test.ts` (19); `toContain('providers')` в тестах каркаса проверяет текст комментария (20); «девять узлов и семь рёбер» проверяет таблицу данных (21).

**Сценарии:** 16 строк таблицы переноса и две строки `def-index` найдены в названных файлах; ослаблен был только № 11 — восстановлен.

**Сверка с §8 `system-landscape.md`:**

| Пункт §8 | Как закрыт | Расхождение |
|---|---|---|
| 1. Ядро не знает слоёв; домен на общих основаниях; поставщик известен | `DomainProvider implements GraphProvider`, добавляется тем же `GraphBuilder.add`; ядро не импортирует `./domain/**`; у всех элементов `provider`; виды — в `Graph.providers` и шапке | нет |
| 2. Один родитель, корней несколько; прочее — рёбра | `parent` из `id`; операция — ребёнок модуля, с агрегатом связана `touches`; узлов-групп нет | нет |
| 3. Подъём — общая операция | связи модулей — `liftToKind('module')`, обратные — `incoming` | нет |
| 4. `id` — путь; монтирование; ссылка вне графа | FQN под корнем приложения; базовые ошибки и сироты — внешние `id`; `mount` сверяет виды по таблице Р-3 | нет; привязка внешних при монтировании — вне трека (О-2 Ф1) |
| 5. Шапка: формат, приложение и версия, поставщики | `format: 1`; `app` — имя `AppDef` и `version` из `package.json`; поставщики с видами; сверх §8 — `externals` | нет |
| 6. Публичность, видимость, масштаб | `visible` — поле узла; `exposed` — `props` видов `useCase` и `event`; `scale` — `props` вида `app` | нет |
| 7. Проверки принимают правила поставщиков | Ф4; вход готов — `incoming`, `outgoing` | — |

**Критерии приёмки 1–10** — выполнены (критерий 7 проверен запуском команды во временном каталоге; критерий 9 — без `verified:`, он в Ф5). **Отклонения авторов** (`DefIndex.eventLocalName`, `DOMAIN_PROVIDER`, два `DefIndex`, ключи свойств в двух местах, «лишний аргумент», файл-вход в `scripts/`, умолчание `version`) — приняты.

