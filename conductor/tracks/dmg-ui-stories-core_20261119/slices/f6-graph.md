# Бриф Ф6: граф для PO и правила (`f6-graph`)

Черновик — `dmg-tech-lead` (Sonnet) 2026-11-19; принят orchestrator без правок. База: `dmg-ui` `b655f68` (`bun run check` зелёный: 4971 тест, 22 снимка, 228 файлов). Пути — от `~/dev/tools/dmg/dmg-ui`; ядро — `packages/core/src` (`CS/`), учебный набор — `packages/core/testing/example` (`EX/`). Следующие свободные: `D-UI-101`, `DEBT-UI-55`, `UI-26`, `UI-27` (сверено по `decisions.md`, `debt.md` — «Последний выданный ID: DEBT-UI-54», `rules.md` — последнее `UI-25`). Правка кода — только `dmg-ui`; в u7-school — `conductor/`. Версия, `UI_VERSION`, тег и push не меняются; `dmg-core` `v0.6.3` не правится. Тексты кода и решений не называют трек (`checks/track-references.test.ts`: «бриф», «Ф6», «ФР-N», «критерий N», «фаза N» запрещены) и не содержат слов канала (`checks/channel-word-scanner.ts`: `page`, `chat`, `button`, `url`, «сообщени-», «кнопк-», «страниц-», «чат», «бот» в `core/src` запрещены).

## Решения orchestrator

Приняты 2026-11-19 по рекомендациям брифа (Р1–Р11).

| Вопрос | Решение | Как переиграть |
|---|---|---|
| Объём фазы | **Одна фаза, без подсрезов** (Р9): три независимые малые части — класс дерева, два правила, свойство графа | два подсреза: 6а — дерево и `roots`, 6б — правила и документы |
| Данные для меню | Класс `StoryTree` над Def приложения в ядре (Р1); каналы его не читают до трека 2 | рендер меню беседы и страницы в этой фазе |
| Доступ в дереве | Объявленное правило (`access`, `rules`), не вычисленное (Р3) | пересмотр D-UI-94/D-UI-98 с типизацией контекста правил |
| Пример у `F.sensitive` | Правило графа `UI-26` (Р5) | пометка в гайде без правила |
| «Вид поля не поддержан» | Правило `UI-27` только для `array` / `object` верхнего уровня `input` действия и локального действия (Р6) | осознанный отказ: тихий откат на `string` |
| Доступность действия в графе | Не добавлять: читается через `invokes` → UC и `leadsTo` → сторис (Р4); DEBT-UI-53 остаётся, запись уточняется | декларация основания двери в `ActionSpec` |

Стратегических вопросов к Нурболату нет: «Утверждено» источника (граф обогащается тем, что нужно PO и аналитику; доступность не вычисляется в обход экрана; подсказка живёт в UI и видна в графе) выполняется; откат каждого решения — в одном месте.

## Расхождения spec, плана и источника с кодом

На «Утверждено» источника ни одно не влияет.

1. **Таблица «Граф для PO и аналитика» в `discussion.md` отстаёт.** Колонка «Сейчас» («нет (Р-2)», «нет (Р-5)», «нет (Р-3)», «нет (Р-6)») устарела: рёбра `leads`, `requires`, `omits`, `redirects`, свойства `access` и `after` дали Ф2–Ф4, `hint` и схему поля — Ф5 (`graph/ui-edges.ts:62-80`, `graph/ui-nodes.ts:81-90`, тесты `graph/ui-graph-provider.test.ts:454-473, 786-826`). Правится в документах Ф6 (раздел «Документы»).
2. **Граф уже богаче, чем читает план.** От ФР-14 для ядра остаётся не «добавить рёбра», а: проекция «дерево» (рёбра есть, корня и порядка нет), два правила, свойство `roots` приложения. См. «Было → станет».
3. **«Дерево с учётом `access`» не может значить «вычисленное для субъекта».** `StorySpec.access` и `rules` только объявлены (D-UI-94, Р9 Ф4, `manifest/story-def.types.ts:39-48`); у правил бывает контекст (`TaskPolicy.rules.canManage` требует `{ task }`), собрать его для меню ядро не умеет. Дерево несёт объявленное правило; фильтр по человеку — доступность дверей (`ScreenCode.availability`, D-UI-98), которая уже в виде экрана.
4. **Триггер DEBT-UI-53 наступил** («граф для PO с доступностью действий», `debt.md:234-237`). Решение — Р4: запись уточняется, не гасится.
5. **«Вид поля не поддержан» (кандидат Р7 Ф5) частично невозможен.** `v.date()` бросает в `toJsonSchema` при сборке графа (`ARC-13`, «граф не собран») — правило его не увидит и не должно. Правилу доступны только `type: 'array'` и `type: 'object'` в свойствах входа. Проверено сборкой схемы: `array` → `{type:'array'}`, `object` → `{type:'object'}`, `union` → `anyOf` (правило их пропускает, как UI-14, `rules.md:102`), `F.sensitive(...)` → ключ `"sensitive": true` в узле поля, `v.examples` → `"examples"` в том же узле.
6. **В `core/testing` нет приложения с меню и урезанного.** `ExampleStubAppDef` (`testing/ui-app-fixture.ts:12-30`) без `startWork` и `viewUser`; полное `ExampleDialogAppDef` и урезанное `ExampleTrimmedDialogAppDef` лежат в `chat-ui/testing/example/`, ядро их не импортирует. Для двух составов в ядре — два новых помощника в `ui-app-fixture.ts` (Р7).
7. **Отрезанное действие в графе не отражено, только отрезанная сторис** (`omits`, D-UI-95); `AppReach.cuts` — решение исполнителя. Критерий spec 4 («отрезанное видно в графе») закрывается ребром `omits` и `omitted()` дерева (Р1), отдельного ребра «действие отрезано» не вводим.
8. **`ui-rules.ts:30` и `ui-rules.test.ts:9-16` жёстко пишут «UI-01…UI-25»** — правятся вместе с новыми правилами.

## Границы

- **Ядро.**
  - Новые: `CS/manifest/story-tree.ts`, `story-tree.types.ts`, `story-tree.test.ts`; `CS/graph/rules/{sensitive-examples,unsupported-field-kind}.rule.ts` и `.rule.test.ts`.
  - Правятся: `CS/graph/json-schema-view.ts` (+ тест на новые методы, если у класса есть свой — иначе тестом правил), `CS/graph/{ui-rules,ui-nodes,ui-props,ui-props.types}.ts`, `ui-rules.test.ts`, `ui-graph-provider.test.ts`; экспорт `CS/index.ts`; список входа `checks/package-manifest.test.ts:~60-95` (+ `StoryTree`).
  - Фикстуры ядра: `packages/core/testing/ui-app-fixture.ts` (два помощника, Р7).
- **Каналы** (`chat-ui`, `web-ui`, `tg-bot`), `examples/*`, учебный набор (`EX/`) — не меняются. Меню беседы и страницы, читающие дерево, — трек 2.
- **Документы:** `docs/decisions.md`, `docs/reference/rules.md`, `debt.md`, `discussion.md`, `llms.txt`, гайды (раздел «Документы»).
- **Не трогать:** размещение областей (DEBT-UI-38), вычисление доступности сторис ядром (DEBT-UI-53 остаётся открытой), вид экрана и `ActionView`, `dmg-core`, код u7-school.

## Решения брифа

| # | Вопрос | Решение | Цена / как переиграть |
|---|---|---|---|
| Р1 | Данные для меню: где, какой API | **`StoryTree`** (`CS/manifest/story-tree.ts`, рядом с `AppReach` — тот же уровень «одно решение для графа и исполнителя», D-UI-95). Над Def приложения, без субъекта и без графа. API: `StoryTree.of(app: AnyUiAppDef): StoryTree`; `roots(): readonly StoryBranch[]`; `omitted(): readonly OmittedStory[]`. `StoryBranch` — данные JSON: `id` (тот же, что у узла графа, через `UiIds`), `name`, `label`, `description`, `hint?`, `goal`, `access?: NormalizedRule`, `rules: readonly string[]`, `again: boolean`, `children: readonly StoryBranch[]`. `OmittedStory` — `{ id, from }`: отрезанная сторис и сторис приложения, из связей которой она выпала. Отвергнуто: второй обход в `UiGraphReader` (два алгоритма корня и порядка — расхождение; граф получает только `roots`, остальное читается из рёбер `leads`, `includes`) | перенос дерева в граф целиком (узел «дерево») — раздувает граф производным |
| Р2 | Порядок и корни | Корни — сторис приложения, на которые не ведёт `leads` ни одна другая сторис приложения (порядок `app.stories`); у учебного примера единственный корень `startWork`. Потомки — по `leads()` в порядке объявления, только входящие в приложение; не вошедшие — `omitted`. Сторис достижима из нескольких мест — один полный узел при первом обходе (в глубину), дальше `again: true` без `children` (Р-1 источника: «один узел»). Цикл без корня — недостижимые от корней сторис приложения становятся корнями в порядке `app.stories`, каждая со своим поддеревом; сторис не пропадает | правило «нет корня» (UI-N) — не вводим: обход всегда выдаёт каждую сторис приложения |
| Р3 | «С учётом `access`» | Узел несёт `access` (`story.access.normalize()`, с `name`, `label`, `denyMessage` правила) и `rules` — объявленное, **не вычисленное**; у дерева нет метода, принимающего субъекта. Субъект-зависимое меню — доступность дверей (`ScreenCode.availability`, D-UI-98; уже в `ActionView`). Отвергнут `StoryTree.forSubject(...)`: правило сторис требует контекста (`{ task }`), D-UI-94 оставляет форму контекста открытой, вычисление в обход экрана — второе решение о доступности рядом с дверью, расхождение которых и есть DEBT-UI-53 | типизированный `StoryDef` с контекстом правила и вычисление в ядре — отдельный срез, ломает Р9 Ф4 и D-UI-94 |
| Р4 | Кому и когда доступно **действие** | В графе не добавляется. PO читает: UC-действие — `invokes` → узел UC (`policy`, `callers`, `failsWith`); дверь — `leadsTo` → экран-старт сторис → её `access`. DEBT-UI-53 остаётся: запись переписывается («граф показывает объявленное по `invokes` и `leadsTo`; основание двери — в коде экрана»), триггер уточняется («вторая дверь с тем же правилом» или потребность PO видеть расхождение объявления и двери) | вариант Б: `access?` у действия-двери в `ActionSpec` + `action.props.access` + правило «дверь с `access`, отличным от `access` цели»; вторая декларация рядом с кодом экрана, ломает Р9 Ф4; отложен |
| Р5 | Пример у `F.sensitive` | **Правило `UI-26`**: в схеме поля (`params`, `state`, `input` действия, `input` локального, `data` выхода) есть узел с `sensitive: true` и `examples` — нарушение. Обход как у `JsonSchemaView.undescribed`: `properties` и `items`. `hint` у чувствительного поля не запрещается. Примеры экрана и уведомления вне правила: их значения в граф не попадают. Причина: пример виден в графе (D-UI-100, ревью Ф5 W2) | осознанный отказ — пометка гайда; `UI-26` в каталоге не появляется |
| Р6 | «Вид поля не поддержан» | **Правило `UI-27`**: в `properties` **верхнего уровня** схемы `input` действия и `input` локального действия поле с `type: 'array'` или `'object'` — нарушение (откат на `string` молчит и порождает вопрос, на который схема не примет ответ). `anyOf` / `oneOf` / `$ref` не разбираются (как UI-14). `params`, `state`, `data` выходов вне правила — их человек не вводит (массивы в данных экранов настоящие: `ui/open-school` `school-hub.screen.ts:28-32`). `v.date()` ловит сборка графа (`ARC-13`) | осознанный отказ — тихий откат, запись в «Ограничения» `FieldDescription` |
| Р7 | Два состава приложения для тестов | В `testing/ui-app-fixture.ts` — **`ExampleMenuStubAppDef`** (пять сторис: `startWork`, `planTasks`, `finishTasks`, `followAssigned`, `viewUser`; входы как у `ExampleStubAppDef` плюс `menu`) и **`ExampleMenuTrimmedStubAppDef`** (без `viewUser`). `ExampleStubAppDef` не меняется (33 узла и 48 рёбер в `ui-graph-provider.test.ts:55,414`) | импорт приложений из `chat-ui/testing` — ядро не знает каналов, отвергнуто |
| Р8 | Свойство графа для PO | В `props` узла `uiApp` — **`roots: readonly string[]`**: `id` корневых сторис по Р2, всегда есть (пустой массив для приложения без сторис). Считает `UiNodes.appNode` через `StoryTree`. Остальное дерево — из рёбер `includes`, `leads`, `omits`. `UI_VERSION` не поднимается | без `roots` — генератор угадывает корень по отсутствию входящих `leads` |
| Р9 | Подсрезы | Нет. Порядок: red-тесты всем набором → гейт-красный → автор (класс → свойство графа → правила → каталог) → гейт → ревью | подсрезы — см. «Решения orchestrator» |
| Р10 | Новое решение | **`D-UI-101`** «Дерево сторис приложения и правила графа для поля»: `StoryTree`, `roots`, объявленное не вычисленное; `UI-26`, `UI-27`; пометка «уточнено D-UI-101» у D-UI-94 и D-UI-100; «Отвергнуто»: вычисление доступа ядром (Р3), `forSubject`, второй обход в графе (Р1), правило «нет корня» (Р2), декларация основания двери (Р4) | — |
| Р11 | Кандидаты в чистку тестов | в `debt.md` пакета (DEBT-UI-N), не в `conductor/debt/tests.md`; в отчёте строкой, если найдутся | — |

## Шаги

**`dmg-test-designer`** (red; Sonnet):
1. `CS/manifest/story-tree.test.ts` — класс на двух составах (Р7) и на малых сценах:
   - полный состав: корень `startWork` с `hint`, дети `planTasks`, `finishTasks`, `followAssigned` в порядке `leads`, у `followAssigned` ребёнок `viewUser`; `id` равны `UiIds` графа; `access` у `finishTasks` — `TaskPolicy.rules.canManage.normalize()`; `rules` у `planTasks` — имена из `story.rules`; `again: false`; `omitted()` пусто;
   - урезанный состав: ветки `viewUser` нет, `omitted()` — `[{ id: viewUser, from: followAssigned }]`;
   - сторис из двух мест: первый узел полный, второй `again: true`, без `children`;
   - цикл без корня: каждая сторис приложения встречается один раз, порядок — по `app.stories`;
   - сторис без входящих `leads`, не первая в списке: корень, порядок корней — по приложению;
   - сторис без `access`: ключа нет; без `hint`: ключа нет; `of` не принимает субъекта;
   - сторис вне `app.stories`, связанная `leads`, не попадает в `roots`, попадает в `omitted`;
   - дерево JSON-безопасно: `JSON.parse(JSON.stringify(roots))` равен исходному.
2. `ui-graph-provider.test.ts` — `props.roots` узла `uiApp` на обоих составах; согласие дерева с графом: каждая пара «родитель → ребёнок» — ребро `leads`, каждый `omitted` — ребро `omits` от приложения, `roots` равны корням дерева; `ExampleStubAppDef` — `roots` по фикстуре, счёт узлов и рёбер не меняется.
3. Пункты ФР-14 → тест (таблица «Было → станет»): дерево; кто и когда — `access` в узле дерева и `props.access` сторис (существующий тест `:786` остаётся); исход — `props.outcomes[].after` и `redirects` (существующие, `:270, :467`); поле — существующие тесты Ф5 (`:384-411`) + новый «вид читается из JSON Schema: число → `type: 'number'`, булево → `boolean`, дата → `format: 'date'`, выбор → `enum`»; отрезано — `omits` + `omitted()`.
4. `rules/sensitive-examples.rule.test.ts` (`UI-26`) — по образцу `schema-field-texts.rule.test.ts`: нарушение в `input` действия, в `params`, в `state`, в `input` локального действия, в `data` выхода, вложенное поле в `v.object` и поле в `v.array(...)` (путь через точку и `[]`); без нарушения: `F.sensitive` без `examples`, `examples` без `F.sensitive`, `F.sensitive` с `hint`; текст нарушения точный; `report.code === 1`.
5. `rules/unsupported-field-kind.rule.test.ts` (`UI-27`) — нарушение: массив и объект на верхнем уровне `input` действия и локального; без нарушения: число, булево, `picklist`, ISO-дата, `union` из литералов, массив в `params` / `data` / `state`, вложенный объект внутри `v.object` верхнего поля, `v.optional(v.string())`; текст точный.
6. `ui-rules.test.ts` — порядок `UI-01…UI-27`, 27 правил.
7. `checks/package-manifest.test.ts` — список входа получает `StoryTree`; `checks/rule-catalog.test.ts` не меняется (красный, пока каталог не дописан).
8. Граф учебного набора без нарушений — `testing/example/example-graph.test.ts` (существует; `UI-26`, `UI-27` на примере зелёные).

**Автор** (`general-purpose`, Sonnet): `StoryTree` и типы (классы, ООП; обход — приватные методы, без функций-помощников), `JsonSchemaView` (+ `sensitiveWithExamples(prefix)`, `unsupportedFields()` — читают `properties` и `items`, как `undescribed`), два правила, `UiRules` (порядок), `roots` в `UiAppProps` / `UI_PROPS.uiApp` / `UiNodes.appNode`, экспорт, фикстуры, каталог и решения. Шапки классов — «зачем» (CODE-04). В тексте кода и документов нет слов трека и слов канала.

**Ревью** (`dmg-reviewer`, Sonnet): `StoryTree` не вычисляет доступ и не знает субъекта; дерево и граф согласованы тестом, а не вторым алгоритмом; правила читают только граф; `UI-26` не ловит `hint`; `UI-27` не ловит `params`, `state`, `data`; тексты решения и кода не называют трек; формулировки каталога и текст нарушения в коде совпадают.

**Модели.** Sonnet на всех шагах. Opus и `high` не нужны: платформенных решений нет, образец — `AppReach` (класс) и `SchemaFieldTextsRule` (правило). Обход дерева с циклом и повтором — единственное нетривиальное место; закрепляется тестами до реализации.

## Было → станет

### Строки таблицы «Граф для PO и аналитика» (ядро)

| Пункт ФР-14 | Узел / ребро / свойство сейчас | Чего нет | Тест |
|---|---|---|---|
| Дерево возможностей по каналу | рёбра `includes` (приложение → сторис), `leads` (сторис → сторис), `entry` (`graph/ui-edges.ts:62-80, 108-116`) | проекции «дерево» и правила корня | `story-tree.test.ts` (п. 1); `props.roots` и согласие с рёбрами (п. 2) |
| Кому и когда доступна сторис | `props.access`, ребро `requires` к правилу домена; тесты `ui-graph-provider.test.ts:774-799` | то же в дереве меню; для действия — через `invokes` и `leadsTo` (Р4) | дерево несёт `access` и `rules` (п. 1); существующие тесты остаются |
| Куда ведёт исход | `props.outcomes[].after` (`back`, `home`, адрес), ребро `redirects`; тесты `:270-282, :467-473` | — (дано Ф3) | существующие; в п. 3 — ссылка в отчёте |
| Описание поля и подсказки | `props.hint` у story, screen, action, local; `props.input.properties.<поле>` с `hint`, `title`, `examples`, `minimum`, `maximum`, `type`, `format`, `enum`; тесты `:333-411` (Ф5) | запрет `examples` у `F.sensitive` (Р5); тихий откат на `string` (Р6); подсказка сторис — только в графе, дереву меню нужна (Р1) | `UI-26`, `UI-27` (п. 4–5); `hint` в узле дерева (п. 1); вид из JSON Schema (п. 3) |
| Что отрезано в канале | ребро `omits`, `leadsTo` у действия; тесты `:801-826` | «откуда» выпала сторис; ребра «действие отрезано» не вводим | `omitted()` и согласие с `omits` (п. 1–2) |

### Ядро и граф

| Было | Станет |
|---|---|
| `AppReach.omitted()` — отрезанные сторис, без «откуда» и без дерева (`manifest/app-reach.ts:44-48`) | `StoryTree.of(app)`: `roots()`, `omitted()` с `from`; `AppReach` не меняется |
| `UiAppProps { set, channel, entries }` (`graph/ui-props.types.ts:~92`, схема `ui-props.ts:84-88`) | + `roots: readonly string[]` (Р8) |
| Правила `UI-01…UI-25` (`graph/ui-rules.ts:30-60`) | + `UI-26` (`SensitiveExamplesRule`), `UI-27` (`UnsupportedFieldKindRule`) в конце списка |
| `JsonSchemaView`: `undescribed`, `isObject`, `isStrict`, `fields` (`graph/json-schema-view.ts`) | + `sensitiveWithExamples`, `unsupportedFields` |
| `ui-app-fixture.ts`: `ExampleStubAppDef` | + `ExampleMenuStubAppDef`, `ExampleMenuTrimmedStubAppDef` |

### Каталог правил

| ID | Правило | Срабатывает, если | Текст нарушения | Тест с нарушением |
|---|---|---|---|---|
| UI-26 | У поля с `F.sensitive` нет `examples` | в схеме `params`, `state`, `input`, `local.<имя>.input` или `exit.<имя>.data` узел поля помечен `sensitive: true` и несёт `examples` (пример виден в графе, D-UI-100) | `<id>: у поля <путь> схемы <params\|state\|input\|local.<имя>.input\|exit.<имя>.data> с F.sensitive есть examples` | `sensitive-examples.rule.test.ts` |
| UI-27 | Вид поля входа поддержан вводом человека | поле первого уровня схемы `input` действия или локального действия — `type: 'array'` или `type: 'object'` | `<id>: поле <имя> схемы <input\|local.<имя>.input> имеет вид <array\|object>, которого нет у ввода человека (string, number, boolean, date, choice)` | `unsupported-field-kind.rule.test.ts` |

В «Ограничения правил» (`rules.md:96+`): `UI-26` — не смотрит значения примеров экрана и уведомления (в граф не попадают) и `hint`; не обходит `anyOf` / `oneOf`. `UI-27` — только верхний уровень, не смотрит `anyOf` / `oneOf` / `$ref`; `v.date()` до правил не доходит (бросок сборки графа). Пересмотренных правил нет: `UI-13` и `UI-14` не меняются.

## Сохраняемое поведение

- Граф учебного набора и приложений: **33 узла, 48 рёбер** (`ui-graph-provider.test.ts:55,414`), порядок ключей `props` экрана; снимков не меняется.
- `UiAppProps` получает один ключ; тест `:284-305` (props приложения) дописывается `roots` — единственная ожидаемая правка существующего теста.
- Вид экрана, `ActionView`, исполнитель, каналы, примеры не затронуты; DEBT-UI-38 не тронут.
- `UI-14` и `UI-13` — как в Ф5.
- Тесты, закрепляющие состав: `ui-rules.test.ts`, `checks/package-manifest.test.ts`, `checks/rule-catalog.test.ts`, счёт узлов и рёбер в `ui-graph-provider.test.ts`.
- Кандидатов в чистку нет; на дубли `ui-graph-provider.test.ts` (подсказки и рёбра Ф5) смотреть при добавлении п. 3.

## Внешние зависимости

- `dmg-core` `v0.6.3`: `NormalizedRule`, `Graph`, `GraphRule`, `toJsonSchema`, `F` — без правок.
- `valibot` — уже есть; новых пакетов нет.
- Внутри `dmg-ui`: `StoryTree` читает `AnyUiAppDef`, `AnyStoryDef`, `UiIds`; граф берёт его в `UiNodes`; каналы не читают.

## Открытые вопросы

Стратегических нет. Для orchestrator (тактика, записать в `summary.md`):
1. Меню беседы и страницы, читающие `StoryTree`, и показ `hint` сторис — вход трека 2; Ф7 канальных реализаций не добавляет.
2. «Кому доступно действие» PO читает через `invokes` и `leadsTo`; готовая связь — вариант Б Р4 (срез после трека).

## Правила (ID `rules.md`)

- **Платформа:** CODE-04, TST-08 (кандидаты — в `debt.md` пакета), ERR-06, MAN-03.
- **`dmg-ui`:** UI-13 и UI-14 — не меняются; новые `UI-26`, `UI-27`; UI-22 — косвенно; D-UI-94, D-UI-95, D-UI-98, D-UI-100.
- **Новые:** `D-UI-101`, `DEBT-UI-55` — только если появится долг.

## Документы

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | `D-UI-101`; пометки «уточнено D-UI-101» у D-UI-94 и D-UI-100 |
| `docs/reference/rules.md` | `UI-26`, `UI-27`; «Ограничения правил»; строка «UI-01…UI-25» при наличии |
| `debt.md` | DEBT-UI-53: «Суть» и «Триггер» по Р4 |
| `discussion.md` | таблица «Граф для PO и аналитика»: колонка «Сейчас» по факту; остаётся: доступность действия по основанию — DEBT-UI-53, размещение областей — DEBT-UI-38; «Открыто» — дерево и меню решено D-UI-101 (рендер меню — канал, трек 2) |
| `llms.txt` | `StoryTree`, `UI-26`, `UI-27`; число правил `UI` |
| `docs/guides/story-screen-notification.md` | дерево сторис для меню (`roots`, `hint`, `access` — объявлено, не вычислено); абзац про `F.sensitive` — «правило `UI-26` ловит `examples`» |
| `docs/guides/channel-package.md` | строка-ссылка: меню канала строится из `StoryTree`; вид `array` / `object` не поддержан (`UI-27`) |
| `docs/guides/web-channel.md`, `messenger-package.md`, `telegram.md` | проверить: не затронуты |
| u7-school | `summary.md` — решения, отступление Р4, вход трека 2 — orchestrator |

## Критерии приёмки

1. `bun run check` пакета зелёный; тестов не меньше 4971 плюс новые; переписанные и убранные — списком (ожидаемые переписанные: `ui-rules.test.ts`, props приложения в `ui-graph-provider.test.ts`, `package-manifest.test.ts`).
2. По каждому пункту ФР-14 есть тест.
3. Дерево строится на двух составах, `omitted()` согласуется с `omits`, `roots` в графе — с корнями дерева; цикл и повтор сторис покрыты.
4. `StoryTree` не вычисляет доступ: `access` как `story.access.normalize()`; метода с субъектом нет.
5. У каждого нового правила — ID в `rules.md`, текст нарушения, запись в «Ограничения» и тест с нарушением; `ui-rules.test.ts` — `UI-01…UI-27`.
6. Граф учебного набора без нарушений; `arch:check` пакета без нарушений.
7. DEBT-UI-38 не тронуто; каналы, `examples/*`, `EX/` не изменены (`git diff --stat` по этим путям пуст).
8. `D-UI-101` написана, пометки у D-UI-94 и D-UI-100; DEBT-UI-53 переписана; `discussion.md` — по факту; `docs-links` и `track-references` зелёные.
9. Отступления и вход трека 2 — в `summary.md`.

## Риски

- **Корень дерева.** Несколько равноправных корней — норма; вырожденный цикл — запасной обход Р2, закреплён тестом.
- **Счётчики графа.** `roots` — свойство: 33 узла и 48 рёбер сохраняются.
- **Слова канала в ядре.** Тексты правил — нейтрально («вид поля», «ввод человека»).
- **`UI-27` и школа.** В `ui/open-school` входов действий с массивами или объектами нет; проверяется финальным гейтом Ф8.
- **`examples` в узле обёртки** (`optional`, `nullable`) правило `UI-26` не увидит — в «Ограничения».
- **Дерево как контракт канала.** `StoryBranch` публичен; поля по минимуму.

## Отчёты

### Red-тесты (`dmg-test-designer`, Sonnet)

Файлы: `testing/ui-app-fixture.ts` (`ExampleMenuStubAppDef`, `ExampleMenuTrimmedStubAppDef`; в графе — `exampleMenuStub`, `exampleMenuTrimmedStub`), новые `CS/manifest/story-tree.test.ts` (18), `CS/graph/rules/sensitive-examples.rule.test.ts` (11), `CS/graph/rules/unsupported-field-kind.rule.test.ts` (10); правлены `ui-graph-provider.test.ts` (блок «дерево приложения», вид поля из JSON Schema), `ui-rules.test.ts`, `checks/package-manifest.test.ts`. Orchestrator сверил: 4931 pass, 17 fail, 2 errors — по делу (нет модуля `story-tree` — 2 errors, гасят весь `ui-graph-provider.test.ts`; 13 — правила `UI-26`/`UI-27`; 1 — состав `UI-01…UI-27`; 1 — `StoryTree` во входе). Переписаны: props приложения (+ `roots`), `ui-rules.test.ts`, `package-manifest.test.ts`. П. 8: `example-graph.test.ts` лежит в `chat-ui/testing/example/`, не менялся — должен остаться зелёным; учебный набор ядра проверяется тестами «учебный набор» в файлах правил. Кандидатов в чистку нет.

Допущения — решены orchestrator: типы `StoryBranch`, `OmittedStory` — в `story-tree.types.ts`; у `again: true` — `children: []`; `optional(array)` — нарушение `UI-27`; пункт «вложенный объект внутри верхнего поля» снят (противоречит Р6); путь `UI-26` — `filter.pin`, `pins[]`. Самоссылка `a → a` не считается входящим `leads` от другой сторис — `a` корень, повтор — `again`; отрезанная сторис из двух мест — одна запись `omitted` (по ребру `omits`), `from` — первая по обходу.

### Автор (`general-purpose`, Sonnet)

Зелёный с первого раза; orchestrator сверил `bun run check`: 5024 теста, 22 снимка; `git diff` по каналам, `examples/*`, `EX/` пуст. Новые: `CS/manifest/story-tree.ts`, `story-tree.types.ts`, `CS/graph/json-schema-view.types.ts` (`UnsupportedField`), `CS/graph/rules/{sensitive-examples,unsupported-field-kind}.rule.ts`. Правлены: `index.ts` (`StoryTree`, `StoryBranch`, `OmittedStory`), `json-schema-view.ts`, `ui-nodes.ts`, `ui-props.ts`, `ui-props.types.ts` (`roots` между `channel` и `entries`), `ui-rules.ts`; документы — `decisions.md` (D-UI-101, пометки у D-UI-94 и D-UI-100), `rules.md`, `debt.md` (DEBT-UI-53 переписана), `discussion.md`, `llms.txt`, два гайда. Тесты не правились и не убраны. Отступления: у пакета нет скрипта `arch:check` — критерий 6 закрывается тестами правил на учебном наборе и `chat-ui/testing/example/example-graph.test.ts` (зелёный); `omitted().id` — `UiIds.target` (сторис вне набора получает внешний id без броска). Кандидатов в чистку нет; `DEBT-UI-55` не выдан.

### Ревью фазы (`dmg-reviewer`, Sonnet) — `dmg-ui 1897dc6`

`error` нет. 2 warning — исправлены (`dmg-test-designer`): тест самоссылки `a → a` (сцена `[a, b]`, порядок корней ловит снятие условия `lead !== story` — проверено мутацией) и тест одной записи `omitted` для сторис вне приложения из двух мест (`from` — первая по обходу). 2 info — приняты: общий каркас обхода схем в `UI-26`/`UI-27` выносится в `UiGraphReader` при третьем правиле над схемами полей; `omitted().id` через `UiIds.target` — по отчёту автора. Итог: 5026 тестов, 22 снимка. Кандидатов в чистку нет.
