# Бриф среза Ф1: `dmg-core` — ядро запросов к графу

Трек `graph-queries_20261208` · [spec](../spec.md) · [план](../plan.md) · черновик — `dmg-tech-lead` (Sonnet, 2026-12-08), решения оркестратора — раздел «Решения по вопросам».

Рабочая копия: `~/dev/tools/dmg/graph-queries/dmg-core` (ветка `graph-queries` от `v0.16.2`; база — 3127 тестов, 227 файлов, `check` зелёный). Граф u7 (602 узла, 1020 рёбер) и учебного приложения (35 / 47) для справки: `/tmp/claude-1000/s/922267697043/scratchpad/u7-graph.json`, `ex-graph.json`; прототип обхода — `proto.py`, `proto2.py` там же (могут быть стёрты — не опора).

## Границы

- Менять только `dmg-core`:
  - новое: `src/graph/query/**`, `src/graph/docs/{docs-declarations,node-code-resolver}*.ts`;
  - правка: `src/graph/{kind-registry.types,graph.types,graph,index}.ts`, `src/graph/domain/domain-kinds.ts`, `src/graph/docs/{docs-layout,state-docs,state-docs.types}.ts`, `src/testing/example/screen/screen-kinds.ts`.
- Не трогать:
  - `src/cli/**` (Ф2);
  - `graph-document.ts` — пометки в `graph.json` не пишутся, формат 1 прежний;
  - `dmg-ui` (Ф4) и u7-school;
  - состав учебного приложения (узлы и рёбра) — закреплён `domain-provider*.test.ts`, `screen*.test.ts`, `main-graph.test.ts`, `docs/reference/graph.md:151`.
- Документы пакета — Ф3 (`documentarian`); `check` Ф1 их правки не требует (`docs:covers` не строгий). Перечень — «Документы».

## Расхождения spec с кодом

1. **`submitReview` в графе u7 нет.** Узлы T2: UC `open-school/peer-review/createReview`, агрегат `open-school/peer-review/review`, экран `openSchoolUi/peer-review/reviewInput`, действие `…/reviewInput/write`. Пример `open-school/review/submitReview` в В-4 — не `id`. Приёмка Ф5 и spec §5 п. 2 — на `createReview` (правка spec и плана — оркестратор).
2. **Агрегат, правила и ошибки T2 при смысле В-7 — не в `impact`:** `createReview` зависит от них, не наоборот; их даёт `show createReview`. Решено S3 (A): критерий 2 — парой `show` + `impact`.
3. **Пометка «`from` зависит от `to`» (В-15) не выражает обход полностью:** нужны различие «обращается» (`who-calls`), два направления «запускает» (`emits` вперёд, подписка назад) и подъём действия к экрану (ребра в UI-модуль нет, он достижим только через `parent`). Решения — S1, S2.
4. **Граф пометок не хранит:** `Graph.providers` держит `{kind, label, description}`; копия — `graph.ts:78-86` (`kindsOf`), сверка — `graph.ts:88-111` (`sameKinds`); `GraphDocument.kind` (`graph-document.ts:40-43`) — то же. Тесты `graph.test.ts:111-114`, `graph-document.test.ts:56` закрепляют три ключа у неразмеченных видов.
5. **В-5 — три места, не одно:** `StateDocs.codeOf`/`codeCoverage` (`state-docs.ts:81-96,165-181`), `DocsLayout.code` (`docs-layout.ts:222`), приватные `DocsLayout.declarations/checkShape/checkOwns` (`docs-layout.ts:57-146`). `DocsLayout` тяжёл для запроса (каталоги, `DocsGenError` на коллизии) — извлекается класс объявлений (R-6).
6. **Хвосты `hub`, `open` — не «десятки»:** в u7 `hub` — 3, `open` — 5; максимум — `next`/`prev` по 16 (55 неоднозначных хвостов из 474). N = 10.
7. **Учебному приложению не хватает** хвостов-дублей, циклов, «части хозяина» ниже корня, вида связи без пометки с вызывающей стороны — нужна синтетическая фикстура (шаг 1 тестов).

## Решения брифа

**R-1. Поле вида связи** — необязательное `impact?: GraphEdgeImpact`:

| Значение | Смысл | Обход |
|---|---|---|
| `calls` | `from` обращается к `to` (вызов, чтение операции); `from` зависит от `to` | `impact`: от `to` к `from`; входит в `who-calls` |
| `depends` | `from` зависит от `to` | `impact`: от `to` к `from` |
| `launches` | `from` запускает `to` (публикует событие) | группа «запускает», вперёд `from` → `to` |
| `launchedBy` | `to` запускает `from` (подписка) | группа «запускает», от `to` к `from` |
| нет поля | навигация, состав, отрицание | не обходится; только `show` |

Неизвестное значение (поставщик новее ядра) читается как «нет поля».

**R-2. Поле вида узла** — необязательное `partOfParent?: boolean`: «узел — часть хозяина (`parent`), изменение узла затрагивает хозяина». Решено S1 (A). Типы: `GraphEdgeKindSpec`, `GraphNodeKindSpec` и их `…Info` (без схемы) в `kind-registry.types.ts`; `GraphKinds`/`GraphProviderInfo` — на них; `GraphKindInfo` — прежние три поля.

**R-3. Копирование и документ.**
- `Graph.kindsOf` и `sameKinds` переносят и сверяют пометки; копируются только заданные, без ключа `undefined`; порядок ключей: `kind, label, description, impact` (`partOfParent` — так же последним у узлов).
- Расхождение только пометок у одинаковых `(name, version)` — `kind-conflict`.
- `GraphDocument` не меняется: `.dmg/graph.json` побайтно прежний.
- Пометку вида дают две версии поставщика — берётся старшая (записи отсортированы по `name, version`).

**R-4. Разметка ядра.** `DOMAIN_KINDS` (`domain-kinds.ts:91-130`): `calls` → `calls`; `touches`, `checks`, `failsWith` → `depends`; `emits` → `launches`; `subscribes` → `launchedBy`; `dependsOn` — без поля. Учебный `example-screen` (`screen-kinds.ts`): `uses` → `calls`, `listens` → `launchedBy`; вид узла `screen` — `partOfParent: true`.

**R-5. `QueryKinds`** (`src/graph/query/query-kinds.ts`) — единственное место чтения пометок и подписей видов из `Graph.providers`. В коде запросов нет имён видов связей — ни ядра, ни `dmg-ui`: только значения перечисления.

**R-6. Резолвер путей** (В-5):
- `DocsDeclarations` (`src/graph/docs/docs-declarations.ts`) — извлекается из `DocsLayout`: `static of(providers)`, `list()`, `get(kind)`; проверки формы и тексты `DocsGenError` переезжают без правки.
- `NodeCodeResolver` (`src/graph/docs/node-code-resolver.ts`): `static of(providers, codePaths?)`; `constructor(declarations, codePaths = CodePaths.empty())`; `resolve(node): NodeCode` — один вызов `code` на узел, кэш по `id`; `coverage(nodes): CodeCoverage` — перенос `codeCoverage`. `NodeCode` переезжает в `node-code-resolver.types.ts`.
- `DocsLayout` берёт у `DocsDeclarations` порядок и объявления, метод `code` у него исчезает; `StateDocs` строит резолвер в конструкторе (поставщики — `AppGraph.providers()`), `codeOf` и `codeCoverage` делегируют.
- «Путь не ищется» и «промах» — поля `NodeCode`, новых статусов нет:

| `searched` | `reasons` | Смысл |
|---|---|---|
| `false` | — | поставщик путь не ищет |
| `true` | пусто | найдено (при `optional` путей может не быть — не промах) |
| `true` | не пусто | промах, возможно частичный (`paths` непусты) |

**R-7. Разрешение `id`** — `GraphIdResolver` (`src/graph/query/graph-id-resolver.ts`), `resolve(input): IdResolution`. Порядок:
1. сегмент не по `GraphId.isSegment`, пустой ввод, `//` → `invalid`;
2. полный `id` → `found`, `match: 'full'` (побеждает хвост другого узла);
3. иначе узлы, у которых последние k сегментов (k — сегментов ввода) равны вводу: один → `found`, `match: 'tail'`; несколько → `ambiguous`; регистр значим; внешние `id` не узлы и не разрешаются;
4. иначе `unknown` с ближайшими.

| Статус | Поля | Код CLI (Ф2) |
|---|---|---|
| `found` | `node`, `match` | 0 |
| `ambiguous` | `candidates` — первые 10 по `GraphId.compare` (`id`, `kind`, `kindLabel`, `label`), `more` — сколько не показано | 1 |
| `unknown` | `nearest` — до 5, те же поля | 1 |
| `invalid` | `reason` | 2 |

Ближайшие (без зависимостей): по последним k сегментам без учёта регистра; ярус 0 — подстрока в одну из сторон; ярус 1 — Левенштейн ≤ max(2, floor(длина/3)); порядок — (ярус, расстояние, `GraphId.compare`). Метрика — приватный статический метод.

**R-8. Подъём к хозяину.** Узел вида `partOfParent`, достигнутый обходом (и сама цель), добавляет `parent` как затронутый, глубина +1; от хозяина обход идёт дальше по связям и подъёмам. Корни не поднимаются.

**R-9. Определения.**
- Глубина — минимальное число шагов от X (связь или подъём).
- Циклы — множество посещённых; X в строки не попадает; предшественник строки (`through`) — минимальный по `GraphId.compare` среди узлов предыдущего слоя, при равенстве — по виду ребра, подъём последним.
- Строки — по (глубина, `GraphId.compare`). Группы `show` и `who-calls` — по виду ребра (код-единицы), внутри — по `id` второго конца.
- «Запускает»: только от X, без запуска от зависимых и без каскада через `calls`; шаг вперёд — исходящие `launches` и входящие `launchedBy`; узел из «зависят» в «запускает» не дублируется; подъёмов нет.

**R-10. Результат — простые данные** (без Map, классов, ключей `undefined`): `--json` (Ф2) отдаёт как есть, текст рисуется из той же структуры.

**R-11. Предел строк `show`** — в ядре: `show(node, { limit? })` режет каждую группу до `limit` и ставит `hidden`; без `limit` — всё. Ф2: текст — 20 на группу, `--json` без предела.

**R-12. Тесты** — «Шаги»; `state-docs.*`, `code-paths.*`, `graph*.test.ts`, `domain-provider*.test.ts` — только добавление, ожидания не правятся.

## Сверка набора связей на T2 (граф u7)

| Вид | Откуда → куда (рёбер) | Пометка |
|---|---|---|
| `calls` (ядро) | ER→UC 8, UC→UC 10 | `calls` |
| `touches` | UC/ER/Job → агрегат 125 | `depends` |
| `failsWith` | UC → ошибка 129, правило → ошибка 15 | `depends` |
| `checks` | UC → правило 17 | `depends` |
| `emits` | UC/ER/Job → событие 44 | `launches` |
| `subscribes` | ER → событие 9 | `launchedBy` |
| `dependsOn` | модуль → модуль 10 | нет |
| `invokes` (`dmg-ui`) | действие, действие уведомления, сигнал чата → UC 57 | `calls` (Ф4) |
| `reads` | экран, уведомление, реакция чата → UC 177 | `calls` (Ф4) |
| `recipients` | уведомление → UC 14 | `calls` (Ф4) |
| `catches` | экран, действие уведомления → ошибка 53 | `depends` (Ф4) |
| `includes` | сторис→экран 52, приложение→сторис 25, приложение→уведомление 27 | `depends` (Ф4) |
| `requires` | сторис → правило (0) | `depends` (Ф4) |
| `notifiedBy` | уведомление, реакция чата → событие 34 | `launchedBy` (Ф4) |
| `refreshedBy` | экран → событие 1 | `launchedBy` (Ф4) |
| `leadsTo`, `leads`, `links`, `redirects`, `entry`, `omits`, `chatEnters`, `chatOpens` | навигация, вход, отрицание | нет (Ф4) |

Виды узлов `partOfParent` в u7 (Ф4; chat-виды — `dmg-ui-chat`, `packages/chat-ui/src/graph/chat-kinds.ts`): `action`, `notificationAction`, `screen`, `story`, `notification`, `chatSignal`, `chatReaction`. Без подъёма: `uiModule`, `uiApp`, `uiSet`, вся доменная часть.

**`impact createReview`** (прототип, после Ф4): действие `reviewInput/write` (1) → экран `reviewInput` (2, подъём) → сторис `writeReviews` (3, `includes`) и UI-модуль `openSchoolUi/peer-review` (3, подъём) → приложение UI `openSchoolBot` (4); запускает: событие `review/created` (1) → уведомление `reviewReceived` (2).

**Ожидаемое по замеру T2 → откуда в графе:**

| Ожидается | Откуда |
|---|---|
| агрегат `review`, правила `windowOpen`, `recipientAllowed`, ошибки `REVIEW_WINDOW_CLOSED`, `REVIEW_RECIPIENT_NOT_ALLOWED`, `REVIEW_CAMPAIGN_NOT_FOUND` | `show createReview` (исходящие), S3 |
| экран `reviewInput`, перехватывающий ошибки | `impact REVIEW_WINDOW_CLOSED` |
| событие `review/created`, уведомление `reviewReceived` | «запускает» от `createReview` |
| действие `write`, экран, сторис, UI-модуль, приложение UI | зависящие от `createReview` |
| UC `getMyReview`, экраны чтения отзывов | `impact review` |
| экраны `reviewCampaign`, `reviewHub` | **пропуск `impact`** — навигация; `show reviewInput` (входящие `leadsTo`) |
| `getCampaignRecipients`, `getMyCampaigns` | **пропуск** — `hasMyReview` читается внутри `campaign-facts.dqs.ts`, ребра на `review` нет |
| тексты, код экрана, тесты, снимки, логика | вне графа — граница «карта, а не код» |

Учебное приложение: `impact example/users/getUser` → `assignTask` (1); `impact example/todo/createTask` → экран `example-ui/tasks` (1), приложение `example-ui` (2), запускает `task/created` (1), экран через `listens` в «запускает» не дублируется; `impact example/users/user/removed` → запускает реакцию `releaseRemovedUserTasks` (1), `archived`, `unassigned` (2); `impact example/todo/task` → 10 UC/ER/Job (1), экран (2), приложение (3); `impact example/users` → пусто (только `dependsOn`).

## Сигнатуры и формы результата

```ts
class NodeCodeResolver {
  static of(providers: readonly GraphProvider[], codePaths?: CodePaths): NodeCodeResolver;
  resolve(node: GraphNode): NodeCode;                    // {searched, paths, reasons}
  coverage(nodes: readonly GraphNode[]): CodeCoverage;
}
class GraphIdResolver {
  constructor(graph: Graph);
  resolve(input: string): IdResolution;
}
class GraphQuery {
  constructor(graph: Graph, codes?: NodeCodeResolver);  // без резолвера поля `code` нет
  show(node: GraphNode, options?: ShowOptions): ShowResult;
  whoCalls(node: GraphNode): WhoCallsResult;
  impact(node: GraphNode): ImpactResult;
}

QueryRef   = { id; kind; kindLabel; label }
QueryNode  = QueryRef & { parent?: QueryRef; code?: NodeCode }
QueryEdge  = { kind; label }
EdgeEnd    = { id; node?: QueryNode; owner?: QueryRef }   // node нет у внешнего конца; owner — часть-источник (T1)
EdgeGroup  = { edge: QueryEdge; total: number; ends: EdgeEnd[]; hidden: number }
ShowResult = { node: QueryNode & { description }; outgoing: EdgeGroup[]; incoming: EdgeGroup[] }
WhoCallsResult = { target: QueryNode; total: number; groups: { edge: QueryEdge; callers: QueryNode[] }[] }
ImpactRow  = { node: QueryNode; depth: number; through: string; edge?: QueryEdge }  // edge нет у подъёма
ImpactResult = { target: QueryNode; dependents: ImpactRow[]; launches: ImpactRow[];
                 totals: { kind; kindLabel; dependents: number; launches: number }[] }
```

Методы принимают найденный `GraphNode` (после `GraphIdResolver`) — неизвестный `id` не требует нового кода в `GraphErrorCode`.

## Шаги

**`dmg-test-designer`** — красные тесты по API выше (красные из-за отсутствующих импортов; заглушек не писать). Файлы рядом с кодом:

1. Фикстура `src/graph/query/query.fixture.ts` (образец — `graph.fixture.ts`, `docs.fixture.ts`): синтетический поставщик с нейтральными именами видов; строк `invokes`, `leadsTo`, `catches`, `reads` нет нигде в `src/graph/query` (осторожно с `threads`, `spreads`). Состав: все значения `impact`, значение вне перечисления (приведением типа), вид без поля (навигация); вид узла `partOfParent` на два уровня (часть экрана → экран → модуль без пометки); цикл по `depends` и по паре `launches`/`launchedBy`; ≥12 узлов с общим хвостом `next` и пара `stream/stream` + `stream`; ребро на внешний `id`; узел с несколькими входящими из разных слоёв (минимальная глубина, предшественник).
2. `graph-id-resolver.test.ts`: полный `id`; хвост из 1 и 2 сегментов; полный побеждает хвост другого; неоднозначный — первые 10 и `more`, порядок; неизвестный — ближайшие (подстрока раньше расстояния, порядок, ≤ 5), опечатка в регистре; `invalid` (пустой, `//`, пробел); внешний `id` — `unknown`.
3. Порт — добавить в существующие файлы, ожидания не править: `graph.test.ts` — пометки доходят до `providers` с порядком ключей, у вида без пометок ключей три; `graph.mount.test.ts` — `kind-conflict` при расхождении только пометок; `domain-provider.test.ts` — таблица «вид связи → пометка» для семи видов ядра (один тест состава, TST-09); `screen.test.ts` — разметка `uses`, `listens`, `screen`; `graph-document.test.ts` — документ с размеченными видами без полей пометок.
4. `graph-query.show.test.ts` на учебном приложении: `show example/todo/createTask` — исходящие группы `checks`, `emits`, `failsWith`, `touches`, входящая `uses` от экрана `tasks` с `parent` `example-ui`, подписи видов, порядок; `limit` — `show example/todo/task` с пределом 3 (`total`, `hidden`); корень без рёбер; `description` цели; внешний конец без `node` (фикстура); рёбра частей у хозяина с `owner` (T1, фикстура).
5. `graph-query.who-calls.test.ts`: `who-calls example/users/getUser` — `assignTask` через `calls`, `parent` модуль; `who-calls example/todo/createTask` — экран `tasks` через `uses`, `parent` `example-ui`; агрегат и событие — пусто; группировка по виду ребра; на фикстуре: `depends` не в `who-calls`, значение вне перечисления не обходится.
6. `graph-query.impact.test.ts` — по каждому значению поля: `calls` (`getUser` → `assignTask`); `depends` — транзитивно до экрана и приложения (`impact withinOpenLimit`: `createTask` 1, экран 2, приложение 3); `launches` (`createTask` → `created`); `launchedBy` (`impact user/removed`, цепочка 1 → 2); вид без пометки не обходится (`impact example/users`, навигация на фикстуре); подъём к хозяину (экран → `example-ui`; на фикстуре два уровня и подъём от самой цели); минимальная глубина и `through` (`impact example/todo/task`: экран на 2 через `createTask`, не `listTasks`); цикл терминируется, цели в строках нет; дедуп «запускает» и «зависят»; порядок и два прогона одинаковы; `totals`; пути к коду пробрасываются (одна проводка).
7. `src/graph/docs/node-code-resolver.test.ts` — 3–4 теста: три состояния `NodeCode` (R-6); `coverage` совпадает с прежним `codeCoverage`; `NodeCodeResolver.of` без индекса — все искомые узлы промахи. Сценарии `state-docs.code.test.ts` не переносить (ожидания `state-docs.*` заморожены) — строка TST-08 «не перенесено — почему» в отчёт.
8. Красное: `bun test src/graph/query src/graph/docs/node-code-resolver.test.ts` падает; новые тесты порта падают.

**Автор** — по порядку:
1. Порт: `kind-registry.types.ts`, `graph.types.ts`, `graph.ts` (`kindsOf`, `sameKinds`), `index.ts`.
2. Разметка: `domain-kinds.ts`, `screen-kinds.ts`.
3. `DocsDeclarations`, `NodeCodeResolver`; `StateDocs` и `DocsLayout` на них — `state-docs.*`, `code-paths.*` зелёные без правки.
4. `QueryKinds`, `GraphIdResolver`.
5. `ImpactWalk` (обход), `GraphQuery`.
6. Экспорт в `src/graph/index.ts`.
7. `bun run check`; `grep -rn "invokes\|leadsTo\|catches\|reads" src/graph/query` пуст.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/graph/kind-registry.types.ts:4-19` | виды без пометок | + `GraphEdgeImpact`, `GraphEdgeKindSpec` (`impact?`), `GraphNodeKindSpec` (`partOfParent?`), их `…Info` |
| `src/graph/graph.types.ts:55-62` | `GraphProviderInfo` — `GraphKindInfo[]` | `GraphNodeKindInfo[]`, `GraphEdgeKindInfo[]` |
| `src/graph/graph.ts:78-111` | копия и сверка трёх полей | + пометки, ключи только заданные |
| `src/graph/domain/domain-kinds.ts:91-130` | 7 видов ребра без пометок | R-4 |
| `src/testing/example/screen/screen-kinds.ts` | без пометок | R-4 |
| `src/graph/docs/docs-layout.ts:57-146,222` | приватные проверки объявлений, `code` | в `DocsDeclarations`; `code` уходит |
| `src/graph/docs/state-docs.ts`, `state-docs.types.ts` | `codeOf`, `codeCoverage`, `NodeCode` | делегируют `NodeCodeResolver`; `NodeCode` переезжает |
| `src/graph/query/*` | нет | `query-kinds.ts`, `graph-id-resolver.ts`, `impact-walk.ts`, `graph-query.ts`, `graph-query.types.ts`, фикстура, тесты |
| `src/graph/docs/*` | нет | `docs-declarations.ts`, `node-code-resolver.ts`, `node-code-resolver.types.ts` |
| `src/graph/index.ts` | — | экспорт `GraphQuery`, `GraphIdResolver`, `NodeCodeResolver`, `DocsDeclarations`, типов результата |

## Сохраняемое поведение

- `docs gen` побайтно прежний: `state-docs.*` (12 файлов), `code-paths.test.ts`, `docs-catalog.test.ts`, `main-docs-gen.test.ts` — без правки ожиданий.
- Тесты состава и ключей выдерживают добавление (у неразмеченных видов три ключа): `graph.test.ts:111-114`, `graph-document.test.ts:56`, `domain-provider.test.ts:57-78`, `state-docs.meaning.test.ts:89`, `graph-builder.test.ts:118-124`, `graph.mount.test.ts:112`, `screen.test.ts:139`; `docs/reference/graph.md:151` — «35 узлов, 47 рёбер».
- `docs:check`, `docs:covers`, `docs:jsdoc` зелёные; JSDoc ≤ 6 строк, `D-NN` в первом предложении (D-92, D-95, D-121, D-122); новая запись D-NN — Ф3.

## Внешние зависимости

- `dmg-ui` 0.23.0 не меняется. До Ф4 `impact` на u7 неполон (нет пометок `dmg-ui`) — на `check` Ф1 не влияет.
- Ф4: пометки `invokes`, `reads`, `recipients` → `calls`; `catches`, `includes`, `requires` → `depends`; `notifiedBy`, `refreshedBy` → `launchedBy`; `partOfParent` — виды узлов выше; без пометки — навигация и вход; тест-перечень; правка и в `dmg-ui-chat`.
- Новых npm-зависимостей нет.

## Решения по вопросам

- **S2. Форма поля вида связи** — перечисление из четырёх значений (R-1), а не булево «зависит от». Очевидное (оркестратор): булево не различает вызов (`who-calls`) и направление «запускает» без имён видов в ядре (D-100). Переиграть — правка порта до релиза Ф3.
- **T1. Рёбра частей у хозяина в `show`** — да: `show <экран>` показывает, какие UC вызывают его действия; рёбра частей в группах хозяина с `owner`. Тактика.
- **T2. Предел `impact` на хабах** (u7: `stream/stream` — 102 строки) — бриф Ф2.
- **T3. `submitReview` → `createReview`** в spec и плане — оркестратор.
- **T4. По сомнениям red-автора (оркестратор):** `totals` — по `kind` (код-единицы), строки только у видов с ненулевым числом; «старшая версия» поставщика в R-3 — бо́льшая версия (последняя запись после сортировки по `name, version`), тест не обязателен; T1 — только прямые части хозяина и их исходящие рёбра (входящие рёбра частей и части частей — нет); `through` на глубине 1 — `id` цели; фикстура `query.fixture.ts` вправе импортировать `src/testing/example`.
- **S1. Подъём к хозяину** — A (Нурболат, 2026-12-08, herald `q_1qj3qf4q0y`): поле `partOfParent` на виде узла (R-2, R-8); Ф4 размечает и виды узлов.
- **S3. Состав `impact`** — A (Нурболат, там же): `impact` по В-7 без третьей группы; критерий 2 — парой `show` + `impact`, маршрут ролей советует оба.

## Правила (ID `rules.md` пакета)

CODE-01, CODE-02, CODE-03 (без `any`, `as`, `!`, `public`; `undefined` вместо `null`), CODE-04 (JSDoc ≤ 6 строк, `D-NN` в первом предложении), TST-05, TST-06, TST-07 (фикстуры — `*.fixture.ts`), TST-08, TST-09. Классы с зоной ответственности, свободных функций не вводить.

## Документы (Ф3, `documentarian`)

`docs/reference/graph.md` (поля `impact`, `partOfParent`; пометки не в документе; колонка пометок у видов ребра; `kind-conflict`), `docs/reference/state.md` (`DocsDeclarations`, `NodeCodeResolver`, «не ищется» и «промах»), `docs/guides/graph-extension.md` (разметка своих видов, образец `screen-kinds.ts`), проверить `docs/reference/testing.md`, `docs/concepts/manifests.md`; `decisions.md`, `docs-format.md`, лист CLI, `agents/common.md` — Ф3.

## Критерии приёмки

1. `bun run check` `dmg-core` зелёный; новые тесты были красными до реализации.
2. `grep -rn "invokes\|leadsTo\|catches\|reads" src/graph/query` пуст (включая тесты и фикстуру).
3. `state-docs.*`, `code-paths.*`, `docs-catalog.test.ts`, `main-docs-gen.test.ts` — прежние ожидания, зелёные.
4. Поведение на одном уровне: пометки — порт (`graph*.test.ts`), разметка ядра — `domain-provider.test.ts`, примера — `screen.test.ts`; семантика запросов — `GraphQuery`; разрешение `id` — `GraphIdResolver`; пути — `NodeCodeResolver`, у `GraphQuery` одна проводка.
5. Покрыты: каждое значение `impact` и его отсутствие, подъём к хозяину, цикл, глубина, порядок, дедуп, «запускает», `who-calls` с `parent`, четыре исхода разрешения `id`.
6. Удалённых тестов нет; рост — только новое поведение.

## Риски

- Детерминизм: слои обхода сортировать перед расширением; два прогона в тесте.
- `DocsDeclarations` — крупный перенос (~100 строк), страхует `state-docs.*`.
- Хабы — до 100 строк в `impact` (Ф2, T2).

## Отчёт `dmg-test-designer` (Sonnet, high; 40 вызовов, ≈183k, 10 мин)

- Новое: `src/graph/query/query.fixture.ts` (поставщик `query-toy`, `queryGraph()`, `exampleGraph()`), `graph-id-resolver.test.ts`, `graph-query.{show,who-calls,impact}.test.ts`, `src/graph/docs/node-code-resolver.test.ts`; дописаны `graph.fixture.ts` (`MarkedToyKinds`), `graph.test.ts`, `graph.mount.test.ts`, `graph-document.test.ts`, `domain-provider.test.ts`, `screen.test.ts`.
- Красный прогон: 3129 pass / 12 fail (5 — нет модулей `graph-query`, `graph-id-resolver`, `node-code-resolver`; 7 — порт и разметка по существу); +2 охранных зелёных (`graph.test.ts` — три ключа без `undefined`; `graph-document.test.ts` — документ без пометок). `tsc` — 46 ожидаемых ошибок (нет модулей и полей). `grep` имён `dmg-ui` в `src/graph/query` — пусто.
- TST-08: сценарии `state-docs.code.test.ts` не перенесены — ожидания `state-docs.*` заморожены, после делегирования они же ловят регрессию резолвера; в `node-code-resolver.test.ts` 5 тестов по API.
- Сомнения 1–7 — разобраны в T4 и правке «9 → 10».

## Отчёт автора (`general-purpose`, Opus; 41 вызов, ≈157k, 6,5 мин)

- `check` зелёный с первого круга: 3194 pass / 0 fail (база 3127; +53 теста запросов, +5 резолвера, +9 порта и разметки), `tsc` чист, `grep` имён `dmg-ui` в `src/graph/query` — пусто; ожидания `state-docs.*`, `code-paths.*`, `docs-catalog`, `main-docs-gen` не менялись.
- Порт: `GraphEdgeImpact`, `GraphNodeKindInfo/Spec` (`partOfParent?`), `GraphEdgeKindInfo/Spec` (`impact?`); `Graph.nodeKindsOf`/`edgeKindsOf`, `sameKinds` сверяет пометки.
- Разметка: `domain-kinds.ts` (R-4), `screen-kinds.ts`.
- Пути: `DocsDeclarations`, `NodeCodeResolver`; `DocsLayout` без `code` и проверок объявлений; `StateDocs` делегирует.
- Запросы: `QueryKinds`, `GraphIdResolver`, `ImpactWalk`, `GraphQuery`; экспорт — без `QueryKinds`, `ImpactWalk`.
- Отклонения: файлы типов `graph-id-resolver.types.ts`, `impact-walk.types.ts` (CODE-01); `state-docs.types.ts` удалён (пустел); конструктор `DocsLayout(graph, declarations, catalogs)` — `docs()` поставщиков не вызывается дважды.
- Для Ф3 (документы): новая сигнатура `DocsLayout`, удаление `DocsLayout.code`, перенос `NodeCode`. Для брифа Ф2: обход зовёт `Graph.incoming/outgoing` на каждый узел — O(E); на хабах может понадобиться индекс.

## Отчёт ревьюера (`dmg-reviewer`, Opus; 29 вызовов, ≈132k, 5 мин)

`error` — нет. Отклонения автора приняты все три. Детерминизм, критерий `grep`, `docs gen` побайтно прежний, границы (TST-05) — без нарушений.

| ID | файл:строка | суть | severity | решение оркестратора |
|---|---|---|---|---|
| — | `graph-id-resolver.ts:145-160` | предки короче k сегментов вытесняют опечатку из ближайших | major | исключить узлы короче k, тест на `createTsk` |
| TST-08 | `graph.test.ts:174` | дубль :98-117 | major | удалить |
| TST-08 | `graph-id-resolver.test.ts:42, :94` | одна ветка | major | оставить один |
| TST-08 | `graph-query.show.test.ts:56` | дубль :18/:72 | major | удалить |
| TST-08 | `graph-query.impact.test.ts:182` | следует из :166 | major | удалить |
| TST-08 | `impact.test.ts:126`, `:58`/`:138`, `who-calls.test.ts:232`, `show.test.ts:91`/`:107`, `node-code-resolver.test.ts:51` | пересечения | minor | слить или удалить |
| — | `graph-query.ts:94-97` | контракт `whoCalls.total` не закреплён | question | «разных вызывающих» + тест |
| — | `graph-query.ts:134-140` | T1/T4 не закреплены тестом | minor | один тест |
| — | `impact-walk.ts:296-297` | «подъём последним» не покрыт | minor | тест, если дёшево |
| — | `impact.test.ts:274-275` | порядок `totals` не защищён | minor | не пересортировывать |
| CODE-04 | `query-kinds.ts:8-9` | «старшая» при текстовой сортировке | minor | «последняя по тексту версии» |
| CODE-01 | `query-kinds.ts:41-45` | ещё одна копия `compareText` | minor | общий компаратор, если доступен |
| CODE-04 | `graph.ts:48-50` | ширина строки комментария | minor | поправить |

Дубль вне границ (в области трека — удаляется отдельным коммитом): `state-docs.code.test.ts:97,106,250-275` (промахи и `codeCoverage` — теперь у `NodeCodeResolver`); `code-paths.test.ts:172` + `state-docs.code.test.ts:336` + `node-code-resolver.test.ts:51` (optional-слот) — убирается уровень резолвера.

## Круг правок автора (Opus; 16 вызовов, ≈30k, 3 мин)

Пункты 1–14 сделаны: ближайшие без узлов короче k (тест `createTsk`); `whoCalls.total` — разных вызывающих (тест); T1 и «подъём последним» закреплены тестами (фикстура +1 узел, +3 ребра); порядок `totals` без пересортировки; дубли удалены или слиты; `QueryKinds.compare` убран — виды сортирует `GraphId.compare` (имя вида — сегмент); копии `compareText` в `DocsDeclarations` (имена поставщиков с `/`) и `DocsLayout` (пути) оставлены — общий компаратор без правки контракта не выходит. `check` — 3185 pass. Коммиты `dmg-core`: `011e02a` (срез), `77fb576` (дубли `state-docs.code`).
