# Бриф среза: dmg-core/f1-graph-core

## Границы

- Репо пакета `~/dev/tools/dmg/dmg-core`, каталог `src/graph/`: только **новые** файлы ядра и дополнение `src/graph/index.ts`.
- Документы пакета: `docs/decisions.md` (новая запись D-92), `docs/concepts/manifests.md` (только `verified:`).
- Не трогать: `src/graph/domain-graph.ts`, `def-index.ts`, `normalize.ts` и их тесты; `src/arch`, `src/app`, `src/kernel`, `src/domain`, `src/cli`, `src/gen`, `src/testing`; `package.json`, `bun.lock`; `node_modules/dmg-core` в u7-school; весь u7-school.
- Ядро не импортирует `../domain`, `../app`, `../arch`, `./def-index`, `./domain-graph`, `./normalize`. Разрешено: `valibot`, `#core/kernel/**` (по факту не требуется).

## Сверка ФР-1 (уточняет объём ФР-9–11)

| Что | Статус в 0.4.0 | Где | Остаётся |
|---|---|---|---|
| (а) базовый `Def` и типы | есть, не экспортируется | класс `src/kernel/def/def.ts:22` (`normalize` :35, `schemas` :38, `describe` :43, `texts` :52); типы `src/kernel/def/def.types.ts:5,12,15,22,28`; в `src/index.ts` экспорта `kernel/def` нет (ни в одном `index.ts`). Наследник вне семейства уже работает: `src/kernel/def/def.test.ts:6-34` | Ф2: только экспорт из корня `Def`, `DefTexts`, `DefSchemas`, `DefDescription`, `NormalizedForm`, `DefOf` |
| (а) `normalize` для чужого вида | частично: рантайм готов, тип закрыт | реализация полиморфна — `src/graph/normalize.ts:89-91`; закрытое объединение `AnyDef` :46-57, перегрузки :77-88 | Ф2: одна перегрузка для любого `Def` → `NormalizedForm`; `AnyDef`/`NormalizedDef` остаются доменными |
| (а) «делает только объявленное» | частично: три приватные сверки в UoW | `assertDeclared` (emits) `src/app/uow/unit-of-work.ts:202-208`, `assertTouches` :196-200, `assertOwnModule` (MAN-13) :188-194, общий исход `violate` :210-214 (обработчик `onViolation` :59, иначе `throw`); production-режим — `src/app/operation/operation-from-def.ts:93-112`. `calls` сверяется только типом, рантайм-проверки нет: `src/app/operation/operation-from-def.test.ts:351` | Ф2: вынести «множество объявленного + исход нарушения» в публичный класс, UoW перевести на него. Тексты закреплены тестами — сохранить дословно: `src/app/uow/unit-of-work.test.ts:262,295`, `src/app/operation/operation-from-def.test.ts:464`, `src/app/use-case/use-case-from-def.test.ts:252` |
| (б) подписка внешнего слоя со следом | частично: механизм есть, точки входа нет | подписка по Def — `src/app/events/event-bus.ts:5-11`, `src/app/events/in-proc-event-bus.ts:29`; сбой обработчика → `logger.error` :55-68; конверт несёт `cause` и `correlationId` — `src/app/events/event-envelope.ts:15-23`; след из конверта — `Trace.fromEvent` `src/kernel/trace/trace.ts:112-120`; `ApiApp.dispatch(…, trace)` принимает готовый след — `src/app/api-app/api-app.ts:46-53`; всё экспортировано (`src/app/index.ts:4-12,33,39`). Но `ApiApp.subscribe()` подписывает только реакции (:102-115), шину не отдаёт (приватный `app`, :34); шина доступна в корне сборки (`src/testing/example/app/example-app.ts:70`). `AsyncLocalStorage` в `src/` нет. Отсев повторов — только у реакций (`src/app/reaction/reaction-from-def.ts:57-71`) | Ф4: класс подписки в `dmg-core/app` (обработчик получает конверт и `Trace`), точка получения, тест цепочки в логе операций, запись «отсева нет» в документах. Замечания для брифа Ф4: критерий `rg AsyncLocalStorage src` пуст уже сейчас и ничего не проверяет; `Trace.fromEvent` не несёт `channel` |
| (в) текст отказа | нет (данные для него все есть) | `DomainError.label/description` `src/kernel/errors/error.ts:17-27`; `ERROR_KINDS` :2-9; поля валидации `issues[{path,message}]` `src/kernel/errors/core-errors.ts:4-14,47-52` (собираются в `src/app/use-case/use-case-from-def.ts:338`); причина отказа доступа `denyMessage` `core-errors.ts:53-61` (из `use-case-from-def.ts:241-242`); payload авторизации — коды, не текст (:18-46) | Ф4: класс `ErrorText` целиком; новых полей в ошибках не нужно. D-14 (`docs/decisions.md:41`: «маппинг в текст — в адаптерах») потребует уточнения формулировки |

Вывод: ФР-9 — малый объём (экспорт, одна перегрузка, извлечение класса ~30 строк); ФР-10 — новый класс поверх готового механизма; ФР-11 — новый класс без изменения контрактов ошибок.

## Решения брифа

**Р-1. Состав классов (ООП, по одной зоне ответственности).**

| Юнит | Файл | Отвечает за |
|---|---|---|
| `GraphId` (класс-значение) | `graph-id.ts` | правила `id`: сегменты, родитель, предки, приставка, канонический порядок |
| `KindRegistry` | `kind-registry.ts`, `kind-registry.types.ts` | виды узлов и рёбер, их поставщик, проверка свойств по схеме |
| `GraphBuilder` | `graph-builder.ts` | поставщики → виды → вклад → `Graph`; проверки видов и свойств |
| `Graph` (неизменяемый) | `graph.ts`, `graph.types.ts` | структурные инварианты, чтение, подъём, монтирование |
| `GraphDocument` | `graph-document.ts`, `graph-document.types.ts` | формат документа и детерминированная сериализация |
| `GraphError` | `graph-error.ts`, `graph-error.types.ts` | исключение ядра с кодом |
| `GraphProvider` (тип-порт) | `graph-provider.ts` | контракт поставщика; порт типом — как `EventBus` (`src/app/events/event-bus.ts:5`) |

Свободных функций нет. Типы — в `*.types.ts` (naming §4), `id` в типах — `string` без брендов.

**Р-2. Сигнатуры (имена — рабочие, тела не предписаны).**

```ts
// graph.types.ts
type GraphProps = Readonly<Record<string, unknown>>;
type GraphNodeInput = { kind: string; id: string; label: string; description: string; props?: GraphProps };
type GraphNode      = { id: string; kind: string; label: string; description: string; parent?: string; provider: string; props: GraphProps };
type GraphEdgeInput = { kind: string; from: string; to: string; props?: GraphProps };
type GraphEdge      = { kind: string; from: string; to: string; provider: string; props: GraphProps };
type GraphProviderInfo = { name: string; version: string };
type LiftedEdge     = { kind: string; from: string; to: string; sources: readonly GraphEdge[] };

// kind-registry.types.ts
type GraphKindSpec = { kind: string; label: string; description: string; props?: v.GenericSchema<Record<string, unknown>> };
type GraphKinds    = { nodes: readonly GraphKindSpec[]; edges: readonly GraphKindSpec[] };

// graph-provider.ts
type GraphContribution = { nodes: readonly GraphNodeInput[]; edges: readonly GraphEdgeInput[] };
type GraphProvider = { readonly name: string; readonly version: string; kinds(): GraphKinds; contribute(): GraphContribution };

class KindRegistry { register(provider: string, kinds: GraphKinds): void; node(kind): RegisteredKind | undefined; edge(kind): RegisteredKind | undefined; nodeProps(kind, props): GraphProps; edgeProps(kind, props): GraphProps }
class GraphBuilder { add(provider: GraphProvider): this; build(): Graph }
class Graph {
  readonly providers: readonly GraphProviderInfo[];
  nodes(); edges(); node(id): GraphNode | undefined; roots(); children(id); ancestors(id); externals(): readonly string[];
  liftToKind(kind: string): readonly LiftedEdge[]; liftToDepth(depth: number): readonly LiftedEdge[];
  mount(child: Graph, under: string): Graph;
}
class GraphId { static parse(text): GraphId; static root(segment): GraphId; static compare(a: string, b: string): number;
  readonly segments; child(segment); parent(): GraphId | undefined; ancestors(); prefix(depth); under(prefix: GraphId); toString() }
class GraphDocument { static of(graph: Graph, header: { app: GraphProviderInfo }): GraphDocument; toJSON(): GraphDocumentJson; serialize(): string }
class GraphError extends Error { readonly code: GraphErrorCode }
const GRAPH_FORMAT = 1;
```

Все чтения `Graph` возвращают данные в каноническом порядке (Р-7). Создание `Graph` — только `GraphBuilder.build()` и `Graph.mount()`; конструктор не входит в публичный контракт, но структурные проверки живут в одном месте, общем для сборки и монтирования.

**Р-3. Виды и поставщики.**
- Вид регистрирует один поставщик; имя вида — по правилу сегмента `id` (Р-4). Пространства видов узлов и рёбер раздельные. Повтор в своём пространстве — ошибка, включая повтор тем же поставщиком.
- Узел или ребро вида V может поставить **любой** поставщик: `provider` — кто поставил элемент, а не кто зарегистрировал вид. Основание — `system-landscape.md` §3 («вид даёт пакет-адаптер, экземпляр — манифест развёртывания»).
- `build()` двухфазный: сначала виды всех поставщиков, затем вклад — порядок `add` на результат не влияет.
- Свойства: `props` элемента — выход `v.parse` схемы вида. Вид без схемы → `props` обязан быть пустым, в элементе `props: {}`. Сообщение — `v.summarize(issues)` (образец `src/kernel/trace/trace.ts:139`). Лишние ключи ловит схема поставщика (`v.strictObject`), ядро их само не ищет.
- Имя поставщика — непустая строка (имя пакета, допускает `@scope/name`), уникально в `GraphBuilder`.
- Вариант, отложен: `contribute()` без аргументов. Если поставщику «экран» в Ф5 понадобятся `id` узлов домена — он берёт их у `DomainProvider` (решает бриф Ф3) или порт получает необязательный аргумент; формат не меняется.

**Р-4. `id` — путь от корня.**
- `id` = сегменты через `/`. Сегмент: `^[A-Za-z0-9][A-Za-z0-9._-]*$`, регистр значим. Этим исключены пустой сегмент, `.`, `..`, `?`; символы `:`, `@`, `#`, `?` остаются свободными на будущее. Сверено с именами домена u7-school: модуль `peer-review`, коды `TASK_ALREADY_DONE`, camelCase имён UC проходят.
- **`id` ребёнка обязан продолжать `id` родителя**: родитель = `id` без последнего сегмента, корень = один сегмент. Поставщик `parent` не задаёт; `GraphNode.parent` — производное поле. «Один родитель» гарантирован структурой, рассогласование `id` и родителя невозможно.
- Каждый собственный префикс `id` узла — узел графа; иначе ошибка `unknown-parent`. Группирующих сегментов без узла нет.
- Соотношение с FQN домена (проверка, что Ф3 ляжет; не решение Ф1): FQN — тот же путь без корня приложения с разделителем `.` (`todo.task.completed` ↔ `<app>/todo/task/completed`, `todo.completeTask` ↔ `<app>/todo/completeTask`, правило `todo.task.notDone` ↔ `<app>/todo/task/notDone`). Перевод делает поставщик, ядро точки не толкует. Точка в сегменте разрешена (имена ресурсов вроде `tasks.json`).
- `id` графа в данные не пишется: лог операций, отсев повторов и inbox строятся от `OperationRef` и `eventId`; Ф1 `src/app` не касается.
- Следствие для Ф3: сейчас агрегаты и операции лежат в разных словарях (`src/graph/domain-graph.ts:109-119`), а в едином пространстве `<app>/<module>/<name>` агрегат и UC с одним именем дадут `duplicate-node`. Решает бриф Ф3; ядру всё равно.

**Р-5. Рёбра и внешние ссылки.**
- `from` обязан быть узлом графа (любого поставщика) — иначе `unknown-source`.
- `to` — любой валидный `id`. Если он не узел, сборка не падает, `id` попадает в `graph.externals()` (уникальные, в каноническом порядке). Ядро не отличает «внешний» от «опечатки» — это дело правил проверок. Заменяет `?.<имя>` (`src/graph/def-index.ts:64,79`).
- Идентичность ребра — тройка `(kind, from, to)`. Повтор — `duplicate-edge`. Вариант «молча схлопнуть» отвергнут: свойства двух одинаковых троек могут различаться. Следствие для Ф3: `DomainProvider` сам не отдаёт дублей (прежний граф строился и по невалидным Def — `src/graph/domain-graph.test.ts:25-29`).

**Р-6. Подъём рёбер — операция чтения, в документ не пишется.**
- `liftToKind(kind)`: представитель конца — ближайший узел вида `kind` на пути от самого узла к корню, включая сам узел. Нет такого или конец внешний — конец остаётся как есть; ребро не теряется.
- `liftToDepth(depth)`: представитель — префикс `id` из `depth` сегментов; `id` короче — как есть. Работает по пути, поэтому и для внешних `id`. `depth` — целое ≥ 1, иначе `invalid-depth`.
- Результат: одна запись на тройку `(kind, from', to')`; `from' === to'` (петля, в том числе исходная) отбрасывается; `sources` — исходные рёбра этой записи. Ребро, уже лежащее на уровне, входит с `sources` из себя.
- Трактовка «с исходными рёбрами» из плана: у каждого выведенного ребра — его источники (прежний `ModuleLink` нёс `operation`, `useCase`, `event`, `reaction` — `src/graph/domain-graph.ts:20`).
- Порядок: `from'`, затем `kind`, затем `to'`; `sources` — в порядке `graph.edges()`.
- Матрёшка (приложение в приложении): `liftToKind` даёт ближайшего предка вида; уровень владельца — `liftToDepth`.

**Р-7. Канонический порядок.** Узлы — по `id` посегментно (обход дерева в глубину), сегменты сравниваются по кодовым единицам (`<`, не `localeCompare`). Рёбра — `from`, `kind`, `to`. Поставщики — `name`, `version`. Порядок объявления не сохраняется: это отличие от прежнего графа (`domain-graph.ts:107`), учесть в таблице сценариев Ф3. Вариант «порядок вставки» отвергнут: результат зависел бы от порядка `add` и шумел бы в diff.

**Р-8. Монтирование `host.mount(child, under)`** возвращает новый `Graph`, исходные не меняются.
1. `under` — узел `host`, иначе `unknown-mount`.
2. `id` каждого узла `child` получает приставку `under/`; корни `child` становятся детьми `under`.
3. В рёбрах `child`: `from` — с приставкой; `to` — с приставкой, только если он узел `child`; остальные `to` — как есть.
4. Рёбра `host` не меняются; его внешний `to`, совпавший с новым узлом, перестаёт быть внешним. Так владелец ссылается на дочернее: пишет `id` в своих координатах заранее.
5. Совпадение нового `id` с узлом `host` — `duplicate-node`.
6. Поставщики объединяются по паре `(name, version)`; `provider` элементов сохраняется.
7. Один `child` можно смонтировать под разные узлы.

**Р-9. Ошибки ядра графа.** Сбой сборки графа — ошибка конфигурации инструмента, не отказ операции: исключение, а не `Result` и не `ErrorDef` (D-13 `docs/decisions.md:39`; образцы — `ApiApp` `src/app/api-app/api-app.ts:166,179`). Один класс `GraphError extends Error` с `name = 'GraphError'` и `code` (образец класса — `VersionConflict`, `src/app/uow/repository.ts:15`). Тесты сверяют `code`, не текст (`docs/reference/testing.md` §2). Сборка падает на первой ошибке. Текст — на русском, с `id`, видом и поставщиком.

| `code` | Когда |
|---|---|
| `duplicate-provider` | имя поставщика уже добавлено |
| `duplicate-kind` | вид узла или ребра уже зарегистрирован |
| `unknown-kind` | элемент незарегистрированного вида |
| `invalid-props` | свойства не по схеме вида; свойства у вида без схемы |
| `invalid-id` | `id` узла или конец ребра не по правилам сегмента; имя вида не по правилу |
| `duplicate-node` | `id` уже есть (сборка, монтирование) |
| `unknown-parent` | префикс `id` не узел графа |
| `unknown-source` | `from` ребра не узел графа |
| `duplicate-edge` | тройка `(kind, from, to)` повторилась |
| `unknown-mount` | узла монтирования нет |
| `invalid-depth` | глубина подъёма не целое ≥ 1 |

**Р-10. Документ графа, формат 1.**

```jsonc
{
  "format": 1,
  "app": { "name": "…", "version": "…" },
  "providers": [{ "name": "…", "version": "…" }],
  "externals": ["…"],
  "nodes": [{ "id", "kind", "label", "description", "parent"?, "provider", "props" }],
  "edges": [{ "kind", "from", "to", "provider", "props" }]
}
```

- Порядок ключей — как выше, задаётся построением объекта (приём `normalize`: «порядок ключей фиксирован», `src/graph/normalize.ts:72-76`). `parent` у корня отсутствует. `props` есть всегда, у вида без схемы — `{}`.
- Массивы — в каноническом порядке (Р-7). `externals` — производное от рёбер, пишется по ФР-5.
- Ключи внутри `props` ядро не пересортировывает: порядок задаёт схема вида и поставщик.
- `serialize()` = `JSON.stringify(json, null, 2)` + `\n`.
- `app` — данные вызывающего; ядро не сверяет его с корнем (вид «приложение» ядру неизвестен, сверка — Ф3).
- Выведенные рёбра в документ не входят. Чтения документа обратно в `Graph` в Ф1 нет; документ для этого самодостаточен.

**Р-11. Экспорт.** `package.json` уже ведёт `./graph` на `src/graph/index.ts` — не менять. В `src/graph/index.ts` добавить: классы `Graph`, `GraphBuilder`, `GraphDocument`, `GraphError`, `GraphId`, `KindRegistry`; константу `GRAPH_FORMAT`; типы Р-2, `GraphDocumentJson`, `GraphErrorCode`. Прежние экспорты (`src/graph/index.ts:4-33`) сохранить: `normalize` импортируют шаблоны генератора (`src/gen/kinds/operation.ts:76`, `src/gen/kinds/module.ts:56`). Обновить шапку-комментарий файла.

**Р-12. Имя `GraphBuilder`.** В `src/graph/domain-graph.ts:130` есть приватный неэкспортируемый `class GraphBuilder`. Новый публичный живёт в `graph-builder.ts`, конфликта импортов нет, старый уходит в Ф3. Рабочее имя сохраняется.

**Р-13. Решение пакета — D-92 «Формат графа».** Нумерация сквозная с проектом (`docs/decisions.md:3`); последний в пакете — D-89, в u7-school — D-91; D-92 и выше нигде не встречаются. Автор Ф1 добавляет запись D-92 (суть Р-3–Р-10 в 5–8 строк), JSDoc классов ядра ссылается на неё (CODE-04). `AppDef` и признаки — D-93, D-94 в Ф2. Номера резервирует оркестратор. `ARC-13` свободен: последний — ARC-12.

## Шаги

1. **dmg-test-designer (S)** — фикстура `src/graph/graph.fixture.ts` и red-тесты по списку ниже.
   - Вариант (рекомендация): вместе с тестами создать `*.types.ts` по Р-2 и заготовки классов без логики (методы бросают `Error('не реализовано')`) — тогда `tslint` зелёный, а каждый тест падает на своём ожидании.
   - Альтернатива: только тесты, красное — отсутствующий модуль. Решает оркестратор.
2. **Автор (F)** — реализация классов, `src/graph/index.ts`, запись D-92, `verified:` в `docs/concepts/manifests.md`; полный `bun run check`.
3. **dmg-reviewer (F)** — ревью; сверка с §8 по таблице ниже, пункт за пунктом.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/graph/domain-graph.ts`, `def-index.ts`, `normalize.ts` и тесты | граф домена L0–L2, `?.`-идентификаторы | без изменений (Ф3) |
| `src/graph/index.ts` | экспорт прежнего графа | плюс экспорт ядра (Р-11) |
| `graph-id.ts`, `graph-error.ts`, `kind-registry.ts`, `graph-provider.ts`, `graph-builder.ts`, `graph.ts`, `graph-document.ts`, их `*.types.ts` | нет | новые |
| `graph.fixture.ts` | нет | игрушечный поставщик для тестов ядра (образцы имён — `src/domain/contracts/contracts.fixture.ts`, `src/arch/arch.fixture.ts`) |
| `docs/decisions.md` | последний D-89 | плюс D-92 |

Старые тесты: все остаются, ни один не переносится и не удаляется (перенос сценариев графа — Ф3).

## Сценарии red-тестов

Имена файлов — «тест рядом», тема через точку (образцы: `use-case-def.result.test.ts`, `error-def.define.test.ts`).

**Фикстура `graph.fixture.ts`.** Класс `ToyProvider implements GraphProvider`, конструктор принимает имя, версию, виды и вклад.
- Виды узлов поставщика `toy@1.0.0`: `shop`, `dept` (без схемы), `item` (`v.strictObject({ price: v.number() })`).
- Виды рёбер: `uses` (без схемы), `ships` (`v.strictObject({ days: v.number() })`).
- Узлы: `shop`, `shop/food`, `shop/food/bread`, `shop/food/milk`, `shop/tools`, `shop/tools/saw`; второй корень `depot`, `depot/stock`, `depot/stock/pallet`.
- Рёбра `uses`: `bread→milk`, `bread→saw`, `milk→saw`, `shop/tools→shop/food`, `saw→vendor/catalog/blade` (внешний). Ребро `ships {days: 2}`: `saw→depot/stock/pallet`.
- Хозяин для монтирования: `chain`, `chain/branches` и ребро `uses`: `chain/branches → chain/branches/shop/tools/saw`.

**Группа 1 — узел, ребро, виды, свойства** (`kind-registry.test.ts`, `graph-builder.test.ts`)
- узел после сборки несёт `kind`, `id`, `label`, `description`, `props`; ребро — `kind`, `from`, `to`, `props`;
- свойства по схеме сохраняются; вид без схемы даёт `props: {}`;
- повторная регистрация вида узла — `duplicate-kind` (тем же и другим поставщиком); то же для вида ребра;
- одно имя у вида узла и вида ребра — не ошибка;
- узел или ребро незарегистрированного вида — `unknown-kind`;
- свойства не по схеме (неверный тип, нет обязательного ключа, лишний ключ при `strictObject`, свойства у вида без схемы) — `invalid-props`, для узла и ребра;
- вид, зарегистрированный позже добавленным поставщиком, доступен раньше добавленному.

**Группа 2 — родитель, корни, поставщик** (`graph-id.test.ts`, `graph.test.ts`, `graph-builder.test.ts`)
- `GraphId`: разбор, `child`, `parent`, `ancestors`, `prefix`, `under`; невалидные сегменты (пустой, `..`, с пробелом, с `?`, ведущий `/`) — `invalid-id`;
- `GraphId.compare`: `a` < `a/b` < `a-b` (посегментно, не по строке);
- `parent` узла — `id` без последнего сегмента, у корня поля нет; `ancestors` — от родителя к корню; `children`;
- родитель вне графа (нет узла-префикса) — `unknown-parent`;
- два корня (`shop`, `depot`) — `roots()` отдаёт оба;
- повтор `id` — `duplicate-node` (в том числе от двух поставщиков);
- у узла и ребра `provider` — имя поставившего; узел чужого вида от второго поставщика несёт его имя; `graph.providers` — оба с версиями;
- повтор имени поставщика — `duplicate-provider`.

**Группа 3 — подъём** (`graph.lift.test.ts`)
- `liftToKind('dept')`: `bread→saw` и `milk→saw` дают одно ребро `shop/food→shop/tools` с двумя `sources`;
- `bread→milk` (внутри отдела) — петля, в результате нет;
- ребро, уже лежащее на уровне (`shop/tools→shop/food`), входит с `sources` из себя;
- `kind` при подъёме не смешиваются: `ships` остаётся отдельным ребром `shop/tools→depot/stock`;
- конец без предка нужного вида и внешний конец остаются как есть, ребро не теряется;
- `liftToKind('shop')`: внутренние связи магазина — петли; остаются `shop→depot` и `shop→vendor/catalog/blade`;
- `liftToDepth(1)`: внешний конец усечён до `vendor`; `liftToDepth(0)` — `invalid-depth`;
- порядок результата и `sources` канонический и не зависит от порядка добавления рёбер;
- `graph.edges()` после подъёма не изменился.

**Группа 4 — внешние ссылки** (`graph-builder.test.ts`, `graph.test.ts`)
- **«внешняя ссылка не роняет сборку»**: ребро к `vendor/catalog/blade` — `build()` не бросает, ребро есть в `edges()`;
- `externals()` — ровно внешние `id`, без повторов, в каноническом порядке; пусто, если внешних нет;
- ребро от неизвестного узла — `unknown-source`;
- невалидный `to` — `invalid-id`;
- повтор тройки `(kind, from, to)` — `duplicate-edge`.

**Группа 5 — монтирование** (`graph.mount.test.ts`)
- внутренние `id` получают приставку: `shop/food/bread` → `chain/branches/shop/food/bread`;
- внешний `vendor/catalog/blade` остаётся как есть и остаётся в `externals()`;
- **«смонтированный граф сохраняет связность»**: у каждого ребра `from` — узел; каждое прежде внутреннее ребро дочернего указывает на узел; `ancestors('chain/branches/shop/food/bread')` доходит до `chain/branches` и `chain`; подъём по результату даёт те же связи отделов с приставкой;
- ребро хозяина к `chain/branches/shop/tools/saw` до монтирования внешнее, после — разрешено и из `externals()` ушло;
- `provider` элементов сохранён; поставщики объединены без повторов;
- монтирование под несуществующий узел — `unknown-mount`; совпадение `id` — `duplicate-node`;
- `host` и `child` после монтирования не изменились.

**Группа 6 — документ** (`graph-document.test.ts`)
- шапка: `format === GRAPH_FORMAT`, `app` (имя, версия), `providers` с версиями, `externals`;
- узлы и рёбра: состав и порядок ключей (`Object.keys`), `parent` отсутствует у корня, `props` есть всегда;
- два прогона сборки дают одинаковую строку `serialize()`;
- поставщики и вклад в другом порядке — та же строка;
- строка заканчивается `\n`, `JSON.parse` возвращает `toJSON()`;
- поднятых рёбер в документе нет.

Не тестировать (TST-09): разбор схем valibot сверх одного случая на ветку, поведение фикстуры.

## Сверка с §8 `system-landscape.md`

| Пункт §8 | Как закрыт в формате Ф1 |
|---|---|
| Ядро не знает слоёв; узлы и рёбра приносят поставщики; у узла известен поставщик | `KindRegistry` + порт `GraphProvider`; `provider` у узла и ребра; ядро не импортирует `domain` (критерий grep). «Домен на общих основаниях» — Ф3 |
| Один родитель, корней несколько; прочие группировки — рёбра | родитель выводится из `id` (Р-4); `roots()`; особых «группировочных» рёбер у ядра нет — это виды поставщиков. Плоскости §2 — поддеревья от разных корней, отдельного поля нет |
| Подъём рёбер к предкам — общая операция | `liftToKind`, `liftToDepth` (Р-6); в документ не пишется |
| `id` — путь от корня; монтирование; ссылка вне графа допустима | Р-4, Р-8, Р-5. Два прочтения «внешние остаются как есть» — О-2 |
| Шапка: версия формата, приложение и версия, поставщики | Р-10; сверх §8 — `externals` (по ФР-5). Шапка после монтирования — О-4, перечень видов — О-5 |
| Публичность UC и событий, видимость узла, метка масштаба | публичность и масштаб — свойства видов (`props`), приходят в Ф2–Ф3. **Видимость — два прочтения, О-1** |
| Проверки архитектуры принимают правила любого поставщика | вне Ф1 (Ф4); `Graph` с его чтением — вход такого правила |

## Сохраняемое поведение

- Прежний граф, `DefIndex`, `normalize` и их тесты не меняются; существующие экспорты `dmg-core/graph` остаются.
- Тесты, закрепляющие состав и затрагивающие новые файлы:
  - `src/arch/kind-switch.test.ts:12,18-25` сканирует весь `src/graph`. В ядре запрещены `switch (x.kind)`, сравнения `.dmg ===` / `.op ===`, индекс `[x.dmg]`. Сравнение `node.kind === kind` допустимо.
  - `docs:covers`: `docs/concepts/manifests.md` покрывает `src/graph/**` — новый код даст предупреждение о свежести, пока не обновлён `verified:`.
  - `package.json` `files` исключает из поставки только `*.test.ts`; `graph.fixture.ts` попадёт в пакет, как `contracts.fixture.ts`.
- Тестов, закрепляющих список экспортов `dmg-core/graph`, нет (поиск по `*.test.ts` и `scripts/`).
- Базовая линия пакета: 1718 pass, 147 файлов (`summary.md` трека).

## Внешние зависимости

- `valibot` (peer, установлен 1.5.0): `v.GenericSchema`, `v.safeParse`, `v.summarize`. `@valibot/to-json-schema` в Ф1 не нужен.
- Новых зависимостей нет. Def чужих модулей, шина, inbox не затрагиваются.

## Открытые вопросы

- **О-1. Видимость узла пользователю (§8 п. 6, ФР-7) — поле ядра или свойство вида?** §8 называет её в списке «закладывается в ядро», ФР-7 — «у любого Def».
  - А: общее необязательное поле узла `visible`, одинаковое для всех поставщиков. Срез «за кулисами» тогда не зависит от соглашений видов.
  - Б: каждый вид несёт признак в `props`.
  - Рекомендация — А. Без ответа до red-тестов: Ф1 идёт без поля, вопрос обязателен в брифе Ф3 (до тега формат открыт).
- **О-2. «Внешние остаются как есть» при монтировании.** Внешняя ссылка дочернего записана в координатах, которых он не знает; после монтирования соседа она сама не разрешится.
  - А: буквально, как в Р-8. Привязка внешних (`billing` → `net/apps/billing`) позже добавится параметром `mount`, формат не меняется.
  - Б: привязка сейчас.
  - Рекомендация и умолчание — А (spec, «За рамками»: монтирование как функция).
- **О-3. Место узлов базовых ошибок ядра (`CoreErrors`) в графе** — решает Ф3, но ограничивает `mount`. Сейчас у таких ошибок `aggregate: undefined` (`src/graph/domain-graph.ts:97`).
  - А: узлы под корнем приложения — при монтировании дублируются.
  - Б: внешние `id` под корнем поставщика (`dmg-core/…`), узлы даёт граф пакета — не дублируются, Ф1 менять не надо.
  - В: общий корень, сливаемый при монтировании, — нужен параметр `mount` уже в Ф1.
  - Рекомендация и умолчание — Б. Оговорка: у приложений на разных версиях платформы набор базовых ошибок может различаться.
- **О-4. Шапка после монтирования.** `Graph` несёт поставщиков, но не приложение. У дочернего теряются версия приложения и то, какая версия поставщика относится к его узлам. Р-8 допускает две версии одного имени.
  - А: формат 1 описывает одно приложение; сводный документ позже получает необязательное поле шапки `mounts`. Совместимо.
  - Б: записывать сведения о частях сейчас.
  - Рекомендация и умолчание — А.
- **О-5. Перечень видов в шапке.** ФР-5 требует только «поставщики с версиями». Генератору документации и просмотрщику (этапы 3–5) нужны `label` вида и, возможно, JSON Schema свойств без кода поставщика.
  - А: строго по ФР-5.
  - Б: у записи поставщика — его виды (`kind`, `label`, `description`).
  - Рекомендация — Б до тега `v0.5.0`. Умолчание для Ф1 — А; решение — к брифу Ф3.
- **О-6. Свойства у ребра.** ФР-2 называет ребро как `kind`, `from`, `to`, но говорит «вид узла или ребра со схемой свойств»; §8 молчит.
  - А: у вида ребра необязательная схема, как у узла (Р-2).
  - Б: рёбра без свойств.
  - Рекомендация и умолчание — А: буква ФР-2, задел для рёбер размещения.
- **О-7. Стабильность `id` (к сведению, следствие Р-4).** Перенос узла под другого родителя меняет его `id` — ссылки из других графов и отпечатки контрактов увидят это как удаление и добавление. Прямое следствие «`id` — путь от корня»; альтернатива (независимый `parent`) противоречит ФР-3. Рекомендация — принять.

## Правила (ID `docs/reference/rules.md`)

- ARC-10 (ядро импортирует только своё и peer), ARC-11 (`kernel` и `domain` не импортируют `graph` — обратного импорта не заводить).
- CODE-01 (kebab-case, тест рядом, типы в `*.types.ts`), CODE-02 (`private`/`protected`, без `#` и `public`), CODE-03 (`docs/reference/typescript.md`: без `any`, `as` — с обоснованием, `undefined`, не `null`), CODE-04 (JSDoc до 6 строк, D-92 в первом предложении).
- TST-04, TST-05, TST-06, TST-08 (сценарий в одном файле: проверки сборки — у `GraphBuilder`, чтение — у `Graph`), TST-09, TST-10 (тесты типов не нужны).
- Решения: D-13 (исключение для ошибок сборки), D-48 (без ветвления по виду — `kind-switch.test.ts`), D-59 (документы), D-12.
- Проектные ограничения: ООП вместо хелперов, простые типы, без новых зависимостей.

## Документы

`bun run docs:impact src/graph/graph.ts src/graph/index.ts` → `docs/concepts/manifests.md`.

| Документ | Что сделать в Ф1 |
|---|---|
| `docs/decisions.md` | новая запись D-92 «Формат графа» (контракт — по таблице «Что куда» `docs/index.md`) |
| `docs/concepts/manifests.md` | не затронут по смыслу: домен до Ф3 строит прежний граф, п. 5 верен. После сверки — `verified: <sha>` |
| `docs/reference/manifests.md` §4, `README.md:99`, `llms.txt`, скил `dmg-architecture`, справочник графа, гайд расширения | не затронуты: прежний граф действует до Ф3; пишутся в Ф5 |

## Критерии приёмки

1. `bun test src/graph`, `bun run lint`, `bun run tslint` зелёные; полный `bun run check` зелёный, тестов не меньше 1718.
2. `rg -n "внешняя ссылка не роняет сборку|смонтированный граф сохраняет связность" src/graph` находит оба теста.
3. `git diff --stat package.json bun.lock` пуст.
4. `git diff --stat src/graph/domain-graph.ts src/graph/def-index.ts src/graph/normalize.ts src/graph/domain-graph.test.ts src/graph/def-index.test.ts src/graph/normalize.test.ts` пуст.
5. `rg -n "from '(\.\./(domain|app|arch)|\./(def-index|domain-graph|normalize))" src/graph/graph*.ts src/graph/kind-registry*.ts` пуст.
6. `src/arch/kind-switch.test.ts` зелёный.
7. Каждый код Р-9 покрыт тестом, тесты сверяют `code`.
8. `grep -n "D-92" docs/decisions.md` находит запись; `bun run docs:covers` без ошибок.
9. Отчёт ревьюера содержит сверку с §8 по семи пунктам.


---

## Решения оркестратора (2026-11-15)

- **Шаг 1 — с заготовками.** `dmg-test-designer` вместе с тестами и фикстурой создаёт `*.types.ts` по Р-2 и заготовки классов без логики (методы бросают `Error('не реализовано')`): `tslint` зелёный, каждый тест падает на своём ожидании. Логику пишет только автор.
- **Открытые вопросы.** Ф1 идёт по умолчаниям брифа: О-1 — без поля `visible` в ядре; О-2 — А; О-3 — Б (ядро не меняется); О-4 — А; О-5 — А; О-6 — А; О-7 — принять. О-1, О-3, О-5 — Нурболату до брифа Ф3 (вместе с решением о модели Ф3); до тега `v0.5.0` формат открыт, правка ядра по ответу — в Ф3.
- **D-92** «Формат графа» — номер закреплён за этой записью; D-93 (`AppDef`), D-94 (признаки) — Ф2.
- **К брифу Ф4:** критерий `rg "AsyncLocalStorage" src` выполняется уже на `5e5da64` — заменить на проверяемый; `Trace.fromEvent` не несёт `channel`; `calls` в рантайме не сверяется.
- **К брифу Ф3:** прежних форм внешней ссылки три (`?.name`, `?.?.name`, модуль `'?'`); порядок объявления заменён каноническим (Р-7); агрегат и UC с одним именем в одном модуле дадут `duplicate-node` (Р-4).

## Решения Нурболата (2026-11-15) — идут в бриф Ф3

- **О-1 — видимость узла: поле ядра.** Общее необязательное поле узла, одинаковое у всех поставщиков; правка ядра — в Ф3.
- **О-3 — базовые ошибки пакета: внешние `id` под корнем поставщика `dmg-core/…`.** Узлы даёт граф пакета; при монтировании не дублируются.
- **О-5 — виды в шапке и сверка.** `Graph` несёт реестр видов, шапка документа перечисляет виды поставщика (`kind`, `label`, `description`), монтирование отказывает при конфликте одноимённых видов. Правка ядра — в Ф3.
- **Модель Ф3 — Fable** (бриф, автор, ревью), как в плане.

## Отчёты

### dmg-test-designer (Sonnet)

93 red-теста в 7 файлах `src/graph/*.test.ts`, фикстура `graph.fixture.ts`, типы по Р-2 и заготовки классов. Все 11 кодов Р-9 покрыты по `code`. Допущения сверх брифа (приняты): `GraphId.prefix(n)` длиннее `id` → сам `id`; `root`/`child` бросают `invalid-id`; `nodeProps`/`edgeProps` неизвестного вида → `unknown-kind`; плохое имя вида → `invalid-id`; `GraphBuilder.add` бросает `duplicate-provider` сразу; `Graph.providers` отсортированы.

### Автор (Fable)

Классы ядра реализованы, экспорт по Р-11, запись D-92. `bun run check`: 1813 pass / 0 fail (база 1718). Правка теста: `graph.lift.test.ts` «результат не зависит от порядка добавления рёбер» сравнивал графы разных поставщиков — теперь один поставщик, сравнение полное (ревьюер подтвердил: не ослаблен). Добавлены 2 теста. Решения вне брифа:

- пустое имя поставщика → `invalid-id`; версия не проверяется;
- `GraphId.prefix` при глубине не целое ≥ 1 → `invalid-depth`;
- не заданные `props` при виде со схемой → схема получает `{}`;
- `ancestors`/`children` для `id` вне графа → `[]`;
- конструктор `Graph` технически публичен, в контракт не входит (`GraphParts`, `GraphNodeDraft` не экспортируются);
- `mount` с невалидным `under` → `unknown-mount`; две версии одного поставщика — две записи;
- `build()` можно вызывать повторно;
- `GraphError.at(place, action)`, `GraphId.isSegment`/`isDepth`.

### dmg-reviewer (Fable)

Блокирующих нет. Сверка с §8: пункты 1–5 соответствуют; 6 (признаки) и 7 (правила поставщиков) — не в этой фазе; по видимости буква §8 пока расходится (О-1 открыт).

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| D-59 | `docs/concepts/manifests.md:10` | `verified:` не обновлён | warn | оркестратор — отдельным коммитом после коммита среза |
| — | `src/graph/graph.types.ts` | поля элементов не `readonly`, граф меняется через `graph.node(id).kind = …` | warn | автор: `readonly`-поля, без `Object.freeze` |
| TST-08 | `graph-builder.test.ts:52-99` | дубли сценариев реестра | warn | автор: один сквозной сценарий на узел и ребро |
| TST-09 | `graph-document.test.ts:115-125` | тест повторяет реализацию; сравнение через двойную сериализацию | info | автор: убрать, сравнивать с `toJSON()` |
| — | `graph.ts:228` | внешний `to` дочернего, совпавший с узлом хозяина, молча разрешается | info | закрепить тестом и D-92 |
| — | `graph.ts:208-232` | `mount` не сверяет виды двух графов | info | открыто до тега, вместе с О-5 (Ф3) |
| — | `graph.ts:180-201` | `liftToKind` и `liftToDepth` расходятся на неразрешённом конце | info | оговорить в D-92 |
| — | `kind-registry.ts:91-98` | свойства не обязаны быть JSON-совместимыми | info | D-92: отвечает схема вида |
| — | `graph-error.ts:17-24` | `GraphError.at` теряет `cause` | info | автор |
| TST-04 | тесты подъёма, монтирования, сборки | 4 заявленных поведения без теста | info | автор: добавить |
| CODE-03 | `graph.test.ts:54` | `!` без обоснования | info | автор |
| CODE-04 | `docs/decisions.md:301` | D-92: нет `label` вида, не названы открытые вопросы | info | автор |

**К брифу Ф3 (наблюдения ревьюера):** каждому виду Def нужна valibot-схема свойств; чтений по узлу (входящие/исходящие рёбра) у `Graph` нет; `liftToKind('module')` даёт запись на каждый вид ребра, сводную связь собирает правило; ссылку на модуль вне графа подъём оставит полным `id`; событие и правило одного агрегата делят пространство имён; прежние `?.name`/`?.?.name` путём невыразимы; корневой узел приложения обязан кто-то поставить.
