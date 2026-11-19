# Бриф Ф5: поле из схемы и подсказка (`f5-field`)

Черновик — `dmg-tech-lead` (Sonnet) 2026-11-19; принят orchestrator без правок. База: `dmg-ui` `b8b1491` (`bun run check` зелёный: 4768 тестов, 22 снимка). Пути — от `~/dev/tools/dmg/dmg-ui`; ядро — `packages/core/src` (`CS/`), учебный набор — `packages/core/testing/example` (`EX/`). Следующие свободные: `D-UI-100`, `DEBT-UI-54`, `UI-26` (новых правил фаза не вводит). Правка кода — только `dmg-ui`; в u7-school — `conductor/`. Версия, `UI_VERSION`, тег и push не меняются; `dmg-core` `v0.6.3` не правится. Тексты решений и кода не называют трек (`checks/track-references.test.ts`).

## Решения orchestrator

Приняты 2026-11-19 по рекомендациям брифа (Р1–Р16).

| Вопрос | Решение | Как переиграть |
|---|---|---|
| Объём фазы | **Два подсреза с гейтом между ними:** 5а (ядро, граф, набор, схема снимка беседы), 5б (каналы, приёмка, документы). Ревью одно | один прогон |
| Неподдержанный вид поля | откат на `string` без броска (Р7) | бросок `CodeDefect` при сборке |
| Булево | неявные варианты `Да` / `Нет` в ядре (Р8) | чекбокс канала по `kind` — Ф7 / трек 2 |
| Подпись поля | `v.title` → `v.description` → имя; схемы не мигрируют (Р2) | миграция всех схем на `title` |
| `kind` | обязателен; в схеме снимка беседы — умолчание `'string'` (Р11) | необязательный `kind` |
| Дата | строка ISO (`v.isoDate` и др.), `v.date()` не поддержан (Р7) | поддержка `v.date()` с проводом-сериализацией |

Стратегических вопросов к Нурболату нет: «Утверждено» источника («схемы valibot используются по максимуму; расширенная подсказка у поля, видна в графе; подсказка живёт в UI») выполняется, `dmg-core` не правится, ключ `hint` переигрывается в одном месте.

## Расхождения spec и плана с кодом

На «Утверждено» источника ни одно не влияет.

1. **JSON Schema не «теряет `v.metadata`».** D-UI-93 (`docs/decisions.md:105`) и Р-8 отвергают разбор через JSON Schema: «теряются сообщения pipe-действий и `v.metadata`». Проверено на `@valibot/to-json-schema` 1.8 через `toJsonSchema` из `dmg-core`:
   - `v.title`, `v.description`, `v.examples` и любые ключи `v.metadata` (например `hint`) попадают в узел поля;
   - `minLength`, `minimum`, `maximum`, `type: 'integer'`, `format: 'date'`, `enum`, `required` тоже попадают;
   - теряются только сообщения pipe-действий (`v.minLength(3, 'коротко')`) и разница «обёртка optional / вложенная схема».
   - Следствие: «подсказка и пределы в графе» даёт `v.metadata({ hint })` без нового кода, а описание поля для канала всё равно читает valibot напрямую (сообщения и обёртки). D-UI-93 получает пометку «уточнено D-UI-100».
2. **Подпись поля сегодня — `v.description`** (`CS/screen/action-input.ts:34-38`), UI-14 (`graph/rules/schema-field-texts.rule.ts`) требует `description` у каждого поля, а `discussion.md:146` и Р-8 называют `description` текстом для программиста. Разрешено Р2.
3. **«Поверх `schema-check.ts` и `json-schema-view.ts`».** `SchemaCheck` — только проверка значения (`schema-check.ts:13-37`). `JsonSchemaView` — чтение JSON Schema узла графа (UI-14, UI-17), не valibot. Описание поля — новый класс рядом с `SchemaCheck`; `JsonSchemaView` в Ф5 не меняется.
4. **DEBT-UI-36 неполна.** В «Месте» только `web-ui` (`page-form-model.ts`, `page-forms.ts`); приведения строки нет и в беседе: `chat-ui/src/conversation/input-draft.ts:11-13,80-86` (`answer` кладёт строку) и `fill`.
5. **«Нестроковое поле проходит схему у клиента».** Схему у клиента уже запускает `ScreenInstance` (страница: `page-client.ts:314,389` → `ScreenUnit.checkInput`). Не хватает приведения строки формы или беседы к типу поля (`PageForms.value`, `page-forms.ts:24-27`; `InputDraft.answer`/`fill`).
6. **`ActionField` лежит в снимке беседы.** `Field` в `chat-ui/src/conversation/conversation-snapshot.ts:171-181` — `v.object`, лишние ключи молча отбрасываются: без правки схемы новое поле теряется при восстановлении беседы.
7. **«Текст ошибки» уже есть** — `FieldIssue.text` из сообщения схемы (`schema-check.ts:33-35`). Статического текста ошибки в описании поля нет и не нужно (Р10).
8. **Сценарий 5 spec — «поле email».** В учебном домене email нет: сценарий — «поле с подсказкой» + «нестроковое поле» (как в таблице сценариев spec).
9. **`examples/web` не читает вид поля:** `examples/web/src/view/region-controls.ts:52-61` решает виджет сам, DOM — `client/body-dom.ts:245-256`. `kind` примеру нужен в Ф7; в Ф5 пример только не ломается.
10. **Подсказка сторис в виде экрана невозможна:** `InstanceView` о сторис не знает. Подсказка сторис — только в графе (Р4).

## Границы

- **Ядро.**
  - Новые: `CS/schema/field-description.ts` и `field-description.types.ts`, `CS/schema/field-input.ts`, `CS/schema/field-hint.ts` (помощник записи подсказки), тесты рядом.
  - Правятся: `CS/screen/{action-input,action-input.types,screen-logic}.ts`; `CS/manifest/{screen-def,screen-def.types,screen-action,screen-local,story-def,story-def.types}.ts`; `CS/runtime/{outcome.types,screen-unit,instance-views}.ts`; `CS/graph/{ui-nodes,ui-props.types}.ts`; экспорты `CS/index.ts`.
- **Беседа (`chat-ui`).** `src/conversation/{input-draft,conversation-replies,conversation-snapshot}.ts`; `conversation-input.ts` — только если приведение не в `InputDraft`; тексты — `CONVERSATION_TEXTS`.
- **Страница (`web-ui`).** `src/client/page-forms.ts`, `src/view/{page-form.types,page-form-model,page-renderer}.ts`.
- **`tg-bot`.** Код не меняется: поля показывает беседа. Тесты и сцены — по необходимости.
- **Учебный набор.** `EX/todo/{task-list.screen,task-list.code}.ts`; экспорты `EX/index.ts`, `testing/index.ts`.
- **Приёмка.** `acceptance/channels-story.test.ts` (сценарий 5).
- **Документы.** `docs/decisions.md`, `debt.md`, `discussion.md`, `llms.txt`, гайды (раздел «Документы»).
- **Не трогать:** вынос контекстов превью с субъектом (Ф7), DOM `examples/web` (Ф7), размещение областей (DEBT-UI-38), правила графа (Ф6), `dmg-core`, код u7-school.

## Решения брифа

| # | Вопрос | Решение | Цена / как переиграть |
|---|---|---|---|
| Р1 | Где записывается подсказка поля | **`v.metadata({ hint })` через помощник `fieldHint(text)`** (одно место, где называется ключ; `FIELD_HINT_KEY = 'hint'`), в pipe поля рядом с `v.title`, `v.examples`, `v.description`. Граф получает `hint` без кода. Отвергнуты: `v.description` (занят программистом, UI-14); карта `fields: { имя: { hint } }` в `ActionSpec` (вторая карта ключей, отрыв от схемы вопреки Р-8); `v.metadata` без помощника (опечатка в ключе молчит) | на «без помощника» — удалить `field-hint.ts`; на карту — правка Def и ридера. Ключ `hint` в JSON Schema — публичный формат графа |
| Р2 | Подпись | `v.title` (поле, затем обёрнутая схема) → `v.description` → имя. Существующие схемы не мигрируют; новые поля набора пишут `v.title`. UI-14 не меняется | строгое «только `title`» — срез с правкой всех схем |
| Р3 | Одно поле подсказки или разные (ФР-13) | **Одно имя `hint`:** `StorySpec`, `ScreenSpec`, `ActionSpec`, `LocalSpec`, поле (метаданные). Необязательное, непустое. У `confirm`, исходов и выходов подсказки нет | развести имена — типы и граф |
| Р4 | Где видна | Экран: `InstanceView.hint?`; действие, локальное: `ActionView.hint?`, `LocalView.hint?`; поле: `ActionField.hint?`; сторис — только граф (`props.hint`). Граф: `props.hint` у story, screen, action, local; `props.input.properties.<поле>.hint` — из JSON Schema. Нет подсказки — нет ключа | подсказка сторис в виде — когда вид узнает о сторис (Ф6, меню) |
| Р5 | Класс описания поля | **`FieldDescription`** (`CS/schema/field-description.ts`): читает valibot, не знает UI и экрана; `describe(): FieldShape`. `ActionInput.fields()` использует его (уходят `wrappedOf` и цепочка подписи). Выход — данные JSON (едут в снимок беседы и провод страницы) | перенос в `dmg-core` по триггеру второго потребителя (`dmg-cli`, `queue.md` п. 9) |
| Р6 | Класс ввода | **`FieldInput`** (`CS/schema/field-input.ts`) над данными поля (`kind`, `limits`), без valibot: `value(raw: string): ChoiceValue` — приведение; `limitsText(): string \| undefined` — «от 1 до 99, целое». **Число:** строка по `^[+-]?\d+(\.\d+)?$` после `trim` → `Number`; иначе строка как есть. Остальные виды — строка как есть. Не приведённое отвергает схема своим текстом (`v.number('Введите число')`) | приведение у канала — дубли в каналах; отвергнуто |
| Р7 | Виды | `FieldKind = 'string' \| 'number' \| 'boolean' \| 'date' \| 'choice'`. `number` (`limits.integer` — `v.integer`), `boolean`, `picklist` / `enum` / union литералов → `choice`; дата — `v.pipe(v.string(), v.isoDate())` (также `isoDateTime`, `isoTimestamp`), значение — строка ISO. `v.date()` не поддержан (`toJsonSchema` бросает, провод — JSON). Неподдержанное (массив, объект, `v.date()`) — откат на `string` без броска (D-UI-47); правило «вид не поддержан» — кандидат Ф6. `choices` кода экрана повышают вид до `choice` (`ScreenLogic.fields`) | бросок при сборке заденет схемы тестов с массивом |
| Р8 | Булево и выбор по схеме | `boolean` — неявные варианты `Да` (`true`) и `Нет` (`false`) в `ActionInput.fields()`, `kind` остаётся `boolean`. `picklist` без `choices` кода — варианты из `options` (`value` = `label`). Каналы работают на существующих `choices`; `choices` кода перекрывают оба | чекбокс по `kind` — Ф7 / трек 2 |
| Р9 | Пределы и пример | `FieldLimits = { min?, max?, integer?, minLength?, maxLength? }`: `min` / `max` — `v.minValue` / `v.maxValue` (числа); `minLength` / `maxLength` — `minLength` / `maxLength` / `length` / `nonEmpty` (1). Пределов даты нет. Пример — первый скаляр `v.examples` (`example?: string \| number \| boolean`). **У поля с `metadata({ sensitive: true })` (`F.sensitive`) пример не отдаётся** | пределы даты, `pattern` — по потребителю |
| Р10 | Текст ошибки | `FieldIssue.text` (сообщение схемы); статического текста в описании нет | статический `errors` — когда канал захочет показывать до ввода |
| Р11 | `kind` обязателен | `ActionField.kind` обязателен; правятся ~20 литералов в 6 тестах. Схема снимка беседы читает `kind` с умолчанием `'string'` — старый снимок восстанавливается. Лимиты длины `hint`, `example`, пределов — константами рядом с `Label` в схеме снимка | необязательный — каждый канал пишет `?? 'string'` |
| Р12 | Показ | Беседа: `Введите: <подпись>` (у `choice` — `Выберите: …`), затем подсказка, `Пример: …`, пределы (`FieldInput.limitsText`); пустые части опускаются. Страница: `PageFormField` получает `kind`, `hint?`, `example?`, `limits?`; `PageRenderer` добавляет подсказку и пример к строке поля | вид поля в DOM примера — Ф7 / трек 2 |
| Р13 | Учебный набор (сценарий 5) — **сделано как `jumpTo` с полем `part`** (сканер слов канала; «Отчёты», 5а) | `taskList.create.title`: `v.title('Название задачи')`, `fieldHint('Коротко: что нужно сделать')`, `v.examples(['Купить хлеб'])` — поле с подсказкой. Новое действие `taskList.goToPage` — нестроковое поле: `page: v.pipe(v.number('Введите номер страницы'), v.integer(), v.minValue(1, 'Страницы начинаются с первой'), v.maxValue(99, 'Не больше 99'), v.title('Страница'), v.examples([2]), fieldHint('Номер страницы списка, с первой'), v.description('…'))`; без UC, `done: TaskListScreenDef.at({ page: input.page - 1 })`. Подсказки — у `goToPage`, экрана `taskList`, сторис `startWork`. Булево, дата и выбор — тестами ядра на встроенных схемах | отдельный экран — больше правил и тестов без пользы |
| Р14 | DEBT-UI-36 | погашена: запись удаляется (`debt.md`), строка про вид поля в `docs/guides/web-channel.md:172` убирается; ссылки в `discussion.md` — «решено D-UI-100» | — |
| Р15 | DEBT-UI-2 (сверка) | не гасится: `FieldIssue.text` — `issue.message` valibot с эхом введённого, пока открыт DEBT-3 `dmg-core` (проверено — открыт). Запись правится: ссылка на `FieldDescription`; «Ф5 показывает `issues` у поля человеку — автору значения; для нестроковых полей автор задаёт сообщение схемы». Новой записи нет | нейтральные тексты по `issue.received` — отвергнуто |
| Р16 | Подсрезы | 5а — ядро (описание, подсказка, вид, граф), схема снимка беседы, набор, `FieldInput` с тестами; 5б — приведение в `InputDraft` и `PageForms`, показ, сценарий 5, документы. Схема снимка — в 5а (`kind` обязателен ломает снимок) | одна фаза (~25 файлов) — не рекомендуется |

## Шаги

### 5а — ядро, граф, набор, снимок

**`dmg-test-designer`** (red):
1. `CS/schema/field-description.test.ts` — вид, подпись (цепочка), обязательность, пределы, пример, `hint`: строка, число (целое / пределы), булево, дата ISO, picklist, enum / union литералов, optional / exact_optional / nullish с обёрнутой схемой, `F.sensitive`, `F.uuid`, `F.timestamp`, `F.expectedVersion`; откат на `string` для массива и `v.date()`.
2. `field-input.test.ts` — `value` («3» → 3, «3.5», «abc» остаётся строкой, пустое, `-1`, «1e3», «0x10», «1,5»), `limitsText`.
3. Подсказка у сторис, экрана, действия, локального: `Normalized*` и `ScreenDef` / `StoryDef`.
4. Вид: `ActionView.hint`, `LocalView.hint`, `InstanceView.hint`, `ActionField` с `kind` / `hint` / `example` / `limits`.
5. Граф: `props.hint` у story / screen / action / local; `props.input.properties.<поле>.hint`, `title`, `minimum`, `maximum` (`ui-graph-provider.test.ts` на учебном наборе).
6. Схема снимка беседы: поля `Field` туда и обратно; старый снимок без `kind` читается; лимиты длины.
7. Учебный набор: `goToPage` (экран, код, вид, `at({ page })`).

**Автор** (Sonnet; Р1 — `high`): `FieldDescription`, `FieldInput`, `fieldHint`; `ActionInput.fields()` на них; `ScreenLogic.fields` (повышение до `choice`); `hint` в Def, `Normalized*`, виды, граф; схема снимка; экспорты; учебный набор; переписать тесты по списку.

### 5б — каналы, приёмка, документы

**`dmg-test-designer`** (red):
1. `InputDraft`: «3» → число, «abc» — строка, шаг черновика с `choice` / `boolean`.
2. `PageForms.input`: число, булево по подписи варианта, пустое необязательное.
3. Тексты беседы и `PageRenderer`: подсказка, пример, пределы; пустые части опускаются.
4. **Сценарий 5 в `acceptance/channels-story.test.ts`** (код экранов и набор один):
   - вид поля (подпись, `hint`, `example`, пределы, `kind: 'number'`) одинаков в `ActionView` беседы и страницы;
   - беседа: `goToPage` → вопрос с подсказкой и примером → «abc» → замечание схемы её текстом → «2» → список страницы 2;
   - страница: `submit('main', 'goToPage', { page: '2' })` → адрес `page: 1`; `{ page: '0' }` → `rejected`, замечание у поля, форма и поле остались;
   - поле строки (`create.title`) с подсказкой в обоих каналах;
   - в графе тот же `hint` и пределы (JSON Schema узла действия);
   - тест не знает канальных реализаций экрана.

**Автор:** `InputDraft` и `PageForms` через `FieldInput`; тексты и вид в каналах; `PageFormField` / `PageForm`; приёмка; документы.

### Ревью (`dmg-reviewer`, Sonnet)

Одно, после 5б. Проверка: слой `schema/` не знает UI; нет канального кода экрана; ключ `hint` не дублируется; эхо введённого в `issues` не уходит в лог.

## Было → станет

### Ядро: описание поля

| Было | Станет |
|---|---|
| `ActionField { name, label, optional, choices?, initial? }` (`CS/screen/action-input.types.ts:9-16`) | `ActionField = Omit<FieldShape, 'options'> & { choices?, initial? }`; `FieldShape` (`CS/schema/field-description.types.ts`): `name`, `label`, `kind: FieldKind`, `optional`, `hint?`, `example?`, `limits?: FieldLimits`, `options?: readonly string[]` (только picklist) |
| Подпись — `v.description` поля → обёрнутой → имя (`action-input.ts:30-41`) | `FieldDescription`: `title` → `description` → имя; обёртка и pipe — на двух уровнях |
| Все поля — строки; `kind` нет | `FieldKind`: `string`, `number`, `boolean`, `date`, `choice` |
| Подсказки нет | `fieldHint(text)` = `v.metadata({ hint: text })` |
| `ActionInput.fields()` разбирает схему сам | делегирует `FieldDescription`; неявные варианты булева и picklist |
| `ScreenLogic.fields` (`screen-logic.ts:127-152`) | то же + `kind: 'choice'` при `choices` кода |
| Приведения нет | `FieldInput` (`value`, `limitsText`) |

### Ядро: подсказка Def и вид

| Было | Станет |
|---|---|
| `ActionSpec` / `LocalSpec` (`screen-def.types.ts`) без подсказки | `hint?: string` (тип `HintText`); `ScreenAction.hint`, `ScreenLocal.hint`; `normalize()` кладёт `hint`, только если есть |
| `ScreenSpec`, `StorySpec` без подсказки | `hint?: string`; `ScreenDef.hint`, `StoryDef.hint`; `NormalizedScreen.hint?`, `NormalizedStory.hint?` |
| `ActionView { name, availability, fields, confirm? }`, `LocalView`, `InstanceView` (`outcome.types.ts:52-82`) | + `hint?` у каждого; заполняют `InstanceViews.view`, `ScreenUnit.present` |
| Граф: `props` без подсказки | `UiStoryProps.hint?`, `UiScreenProps.hint?`, `UiActionProps.hint?`, `UiLocalProps.hint?` (`ui-nodes.ts:90-210`, `ui-props.types.ts`) |
| Граф: схема входа — `toJsonSchema(action.input)` | то же; `hint`, `title`, `examples`, `minimum` / `maximum` приходят из неё |

### Каналы

| Было | Станет |
|---|---|
| `Field` в `conversation-snapshot.ts:171-181`: `name`, `label`, `optional`, `choices?`, `initial?` | + `kind` (умолчание `'string'`), `hint?`, `example?`, `limits?` с границами длины |
| `InputDraft.answer` / `fill` — строка (`input-draft.ts:80-86,147-151`); шапка «числа и даты не поддержаны» | число приводит `FieldInput`; шапка переписана |
| `ConversationReplies.field` (`conversation-replies.ts:289-292`): `Введите/Выберите: <подпись>` | + подсказка, пример, пределы |
| `PageForms.value` (`page-forms.ts:24-27`): варианты → строка | варианты → значение; иначе `FieldInput.value`; шапка переписана |
| `PageFormField { name, label, optional, choices?, value, issues }` (`page-form.types.ts:7-17`) | + `kind`, `hint?`, `example?`, `limits?` |
| `PageFormModel.field` (`page-form-model.ts:86-102`), `PageRenderer.field` (`page-renderer.ts:79-86`) | передают и показывают |

### Учебный набор

| Было | Станет |
|---|---|
| `create.title`: `v.description('Название задачи')` | + `v.title`, `fieldHint`, `v.examples` |
| `taskList.actions`: `open`, `create`, `completeSelected`, `next`, `prev`, `close` | + `goToPage` (Р13); подсказка у экрана `taskList` и сторис `startWork` |

## Сохраняемое поведение

- Подпись существующих полей не меняется (`description`, если нет `title`); тексты без подсказки идентичны.
- Поле без подсказки: в виде и в графе нет ключа `hint`.
- Отказ на неверный ввод — `rejected` с `issues` прежней формы; текст — сообщение схемы.
- Выбор по `choices` кода экрана и `initial` — как раньше. UI-14 не меняется.
- Старые снимки беседы читаются (Р11).
- Доступность Ф4, цель исхода и «Назад» не затронуты.

**Переписываемые тесты** (по grep; designer дополняет по красным):
- Литералы `ActionField` (≈20 мест, 6 файлов): `chat-ui/src/conversation/{conversation-snapshot,input-draft}.test.ts`, `core/src/screen/{screen-logic,action-input}.test.ts`, `web-ui/src/view/page-form-model.test.ts`, `examples/web/src/view/example-views.test.ts` — дополняются `kind` и прочим.
- Тексты «Введите: Название задачи» (поле `create.title` с подсказкой): `chat-ui/src/conversation/{conversations,conversation-path,conversation-outcomes,conversation-input}.test.ts`, `web-ui/src/client/page-client.test.ts`, `web-ui/src/view/page-form-model.test.ts`, снимок `web-ui/testing/example/__snapshots__/example-preview.test.ts.snap`.
- Списки действий `taskList` (новое `goToPage`): `acceptance/channels-availability.test.ts`, `examples/web/src/view/{example-gestures,example-views,region-frame}.test.ts`, `web-ui/src/{view/page-form-model,client/page-client,client/page-text}.test.ts`, `web-ui/testing/page-story.test.ts`, `core/src/{graph/ui-graph-provider,runtime/screen-preview,runtime/screen-instance,manifest/screen-def,screen/screen-logic}.test.ts`, `core/testing/example/todo/task-list.test.ts`, `chat-ui/src/conversation/ref-table.test.ts`. Точный состав — по красным.

Снимков в базе 22; меняется ожидаемо только `example-preview`.

## Внешние зависимости

- `valibot` ^1.5 (`v.title`, `v.examples`, `v.metadata`, `v.getTitle`, `v.getMetadata`, `v.getExamples`, `isoDate`) — уже есть; новых пакетов нет.
- `dmg-core` `v0.6.3`: `toJsonSchema`, `F`, `DefTexts` — без правок; `DefTexts` не получает `hint`: подсказка живёт в спеках `dmg-ui`.
- Внутри `dmg-ui`: ядро → каналы по `CS/index.ts`; каналы не импортируют друг друга.

## Правила (ID `rules.md`)

- **Платформа:** CODE-04 (шапки `FieldDescription` / `FieldInput` — «зачем»), TST-08 (тесты переносятся, а не копируются), ERR-06 (`never` в `switch` по `FieldKind`), MAN-03, DOM-11 (`F`).
- **`dmg-ui`:** UI-14 (не меняется), UI-11 / UI-13 — косвенно (`hint` в `props`). Остальное `UI` / `CH` / `TG` исполняет `bun run arch:check`.
- **Решения пакета:** D-UI-93 (пометка «уточнено»), D-UI-47 (беседа собирает вход по шагам; число приводится), D-UI-29 (клиент недоверен: подсказка и пределы — только показ), D-UI-98 (вид без булева признака).
- **Новые:** `D-UI-100` — описание поля и подсказка (`FieldDescription`, `FieldInput`, `v.metadata({ hint })`; подсказка у сторис, экрана, действия), с «Отвергнуто» и пометкой у D-UI-93. Новых правил `UI` нет. `DEBT-UI-54` — только если появится долг.

## Документы

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | D-UI-100; пометки у D-UI-93, D-UI-47, D-UI-29 |
| `debt.md` | удалить DEBT-UI-36; правка DEBT-UI-2 (Р15) |
| `discussion.md` | п. 5 «Открыто» → «решено D-UI-100»; Р-8 и строка про `description` в «Что даёт ядро» — пометка |
| `llms.txt` | строка про описание поля и `fieldHint` |
| `docs/guides/story-screen-notification.md` | как писать поле: `title`, `fieldHint`, `v.examples`, сообщения схемы, дата ISO; подсказка у сторис, экрана, действия |
| `docs/guides/channel-package.md` | что получает канал в `ActionField`; приведение строки (`FieldInput`); показ пределов |
| `docs/guides/web-channel.md` | строку про DEBT-UI-36 (`:172`) заменить; `PageFormField` с новыми полями |
| `docs/guides/messenger-package.md` / `telegram.md` | «не затронуто» — проверить `bun run docs:impact` (`covers:`) |
| `docs/reference/rules.md` | не затронуто |
| u7-school | `conductor/queue.md` п. 9 — итог Ф5 (класс в `dmg-ui`, перенос в `dmg-core` по триггеру `dmg-cli`) — orchestrator |

## Критерии приёмки

1. `bun run check` пакета зелёный; тестов не меньше 4768 минус перенесённые; переписанные и убранные — списком.
2. `FieldDescription` покрыт по каждому виду, обязательности, пределам, примеру, подсказке, подписи по цепочке и откату на `string`.
3. `FieldInput`: число из строки; не число остаётся строкой и отвергается схемой её текстом.
4. Вид экрана: `InstanceView.hint`, `ActionView.hint`, `LocalView.hint`, `ActionField` с `kind`, `hint`, `example`, `limits`.
5. Граф: `hint` в `props` сторис, экрана, действия, локального; `hint`, `title`, `minimum`, `maximum` — в `props.input.properties.<поле>` (тест на учебном наборе).
6. Снимок беседы: новые поля туда-обратно; снимок без `kind` читается.
7. Сценарий 5 в `acceptance/channels-story.test.ts` зелёный на беседе и странице.
8. DEBT-UI-36 удалена; DEBT-UI-2 сверена записью; D-UI-100 написана; пометки D-UI-93 / D-UI-47 / D-UI-29.
9. `bun run arch:check` без нарушений; в `CS/schema/` нет импорта UI; новых зависимостей нет.

## Риски

- **Широта правок тестов:** `goToPage` и обязательный `kind` меняют ≈20 файлов тестов; страховка — гейт после 5а.
- **Снимки беседы на проде** u7-school (`data/conversations/`): при будущем подъёме `dmg-ui` старые снимки должны читаться — умолчание `kind` (Р11), тест обязателен.
- **Эхо введённого в `issues`** (DEBT-3 `dmg-core`): показ человеку допустим, в лог канал их не кладёт — ревью.
- **Длина подсказки и примера** в сообщении мессенджера — существующая обрезка беседы; лимит в схеме снимка не должен отвергать снимок целиком из-за длинной подсказки.
- **Приведение числа** для «1e3», «0x10», «+5», «1,5» — фиксируется тестами `FieldInput`.
- **`examples/web`** не показывает подсказку и вид в DOM до Ф7 — в `summary.md`.
- **Кандидаты в чистку тестов:** сценарии приведения в `page-form-model` / `page-forms` переносятся в `field-input.test.ts` (TST-08).

## Отчёты

### 5а. Red-тесты (`dmg-test-designer`, Sonnet)

Готово; прод-код не тронут. `bun test`: 4758 pass, 49 fail из 4807 (226 файлов) — все красные по делу (нет модулей `field-description`, `field-input`, `field-hint`; нет `hint`, `kind`, `goToPage`). `biome` чисто, `tsc` — только отсутствующий API.

- Новые: `core/src/schema/field-description.test.ts` (подпись по цепочке, обязательность, виды и откат на `string`, пределы, `fieldHint`, пример, `F.*`), `field-input.test.ts` (приведение числа — 19 случаев, прочие виды, `limitsText`).
- Дополнены: `core/src/screen/{action-input,screen-logic}.test.ts`, `core/src/manifest/{screen-def,story-def}.test.ts`, `core/src/runtime/screen-preview.test.ts`, `core/src/graph/ui-graph-provider.test.ts`, `core/testing/example/todo/task-list.test.ts`, `chat-ui/src/conversation/conversation-snapshot.test.ts` (≈27 случаев схемы `Field`).
- Три теста «нет подсказки — нет ключа» в `screen-def` и `story-def` зелёные вхолостую до реализации.
- Ожидаемые к переписке: литералы `ActionField` без `kind`, круг снимка беседы, `normalize()` `taskList`, счёт узлов и рёбер графа, тексты «Введите: Название задачи», списки действий `taskList` — автор по красным.
- Кандидатов в чистку нет.

Решения orchestrator по вопросам designer: сигнатуры `new FieldDescription(name, entry).describe()`, `new FieldInput({ kind, limits? })`; подпись title(поле) → title(обёрнутое) → description(поле) → description(обёрнутое) → имя; `options` — только у picklist; лимит `hint` и `example` в схеме снимка — `MAX_LABEL_LENGTH` (подсказка длиннее 1024 в коде экрана сделает снимок невосстановимым — допущено, такой подсказки не бывает; переиграть — проверка длины в `fieldHint` и `normalize`); `limitsText` для длины строки — тесты пишет автор до кода («от 1 до 100 символов», «не короче 3 символов», «не длиннее 100 символов»).

### 5а. Автор (`general-purpose`, Sonnet, `high`) — `dmg-ui 82000a1`

Готово; гейт orchestrator зелёный: 4922 теста, 22 снимка. Прод-код: `schema/{field-description,field-description.types,field-description.const,field-input,field-hint}.ts`; `ActionInput.fields()` на `FieldDescription`; `hint` в спеках, Def, `Normalized*`, видах и `props` графа (включая `graph/ui-props.ts` — схемы `props`, в брифе не значились); схема `Field` снимка беседы; учебный набор.

Отступления (приняты orchestrator):
1. `FIELD_KINDS` — отдельный `schema/field-description.const.ts`, `FieldKind` выведен из него (picklist схемы снимка без дубля литералов).
2. **Действие учебного набора — `jumpTo` с полем `part`, не `goToPage` / `page` из Р13:** сканер слов канала (`checks/channel-word-scanner.test.ts`) запрещает «page», «страниц-» в `core/src`. Первая версия автора прятала имя за константой `LIST_JUMP` — отвергнуто orchestrator как обход проверки; тексты — «К части», «Часть». Параметр экрана `page` прежний.
3. Изменился и снимок `tg-bot` (кнопка «К части» сдвинула `callback_data`).
4. `limitsText` — плюс «ровно N символов» при равных пределах.
5. **Пустая подсказка** ловится правилом графа UI-13 (`filled-texts.rule.ts`: пусто, пробелы, «TODO»), как `label` и `description` — Def пакета пустых текстов не отвергают; `fieldHint('')` бросает сразу (у поля нет узла графа). Формулировка UI-13 в `docs/reference/rules.md` — в 5б.

Переписанные тесты (смысл сохранён, удалённых нет): `checks/package-manifest`, `core/src/screen/{action-input,screen-logic}`, `core/src/manifest/{screen-def,story-def}`, `core/src/graph/ui-graph-provider` (33 узла, 17 действий), `core/src/runtime/{screen-preview,screen-instance}`, `chat-ui/src/conversation/{conversation-snapshot,input-draft}`, `web-ui/src/view/page-form-model`, `examples/web/src/view/example-views`, `examples/tg-bot/src/example-bot`, `core/testing/example/todo/task-list`. Снимки: `chat-ui`, `web-ui`, `tg-bot` `example-preview` — новая кнопка и форма «Часть: ____ [К части]».

### 5б. Red-тесты (`dmg-test-designer`, Sonnet)

Готово; прод-код не тронут. `bun test`: 4943 pass, 31 fail из 4974 (+52 теста) — все по делу (число не приводится, нет подсказки в вопросе беседы и строке формы, нет полей `PageFormField`); ранее зелёные не покраснели. `biome`, `tsc` чисто.

- `chat-ui/src/conversation/input-draft.test.ts` (приведение ответа, 13), `conversation-field-texts.test.ts` (новый, 10: вопрос по частям, выбор и булево, отказ схемы).
- `web-ui/src/client/page-forms.test.ts` (8), `web-ui/src/view/page-form-model.test.ts` (5), `page-renderer.test.ts` (новый, 7).
- `acceptance/channels-story.test.ts` — сценарий 5 (8): вид `jumpTo.part` одинаков на двух каналах, беседа «abc» → замечание → «2» → часть 2, страница `moved` / `rejected`, `create.title` с подсказкой, граф.
- Формат: беседа — `Введите: <подпись>` / `Выберите: …`, затем строки подсказки, `Пример: …`, `Пределы: …`; страница — `  Часть: ____ — подсказка; Пример: …; Пределы: …`; нет частей — прежняя строка.

Решения orchestrator: «не короче 1 символов» → согласование слова «символ» с числом, `minLength: 1` без `maxLength` — «не пустое» (тесты — автор до кода); формат строки страницы принят; вид поля беседы в приёмке читается из `draft.fields` снимка (сведение приёмки — Ф7); дубли приведения числа в `page-forms` и `input-draft`, повторяющие `field-input.test.ts`, удаляет автор (TST-08), оставляя по одному тесту провода; `create` в сценарии 5 — в своём мире без задач (лимит открытых).

### 5б. Автор (`general-purpose`, Sonnet)

Готово; гейт orchestrator зелёный: 4971 тест, 22 снимка, 228 файлов. Прод-код: `FieldInput.limitsText` — согласование «символ» с числом, «не пустое» (тесты до кода); `InputDraft.answer` и `PageForms.value` приводят через `FieldInput` (варианты побеждают); вопрос беседы и строка формы страницы показывают подсказку, `Пример: …`, `Пределы: …`; `PageFormField` + `kind`, `hint?`, `example?`, `limits?`.

- Удалены дубли `field-input.test.ts` (TST-08): 2 в `page-forms.test.ts`, 3 в `input-draft.test.ts`; провод «3» → число оставлен.
- Переписаны: `chat-ui` `conversation-input` (2 ожидания), `conversation-outcomes` (3) — строка «Пределы»; `page-form-model` — у `create.title` предел `{ minLength: 1 }` настоящий (ошибка designer).
- Снимок: только `web-ui` `example-preview` (строки полей с описанием).
- Документы пакета: D-UI-100, пометки D-UI-93/47/29; DEBT-UI-36 удалена, DEBT-UI-2 переписана; `discussion.md` п. 5 и Р-8; UI-13 в `rules.md`; `llms.txt`; гайды `story-screen-notification`, `channel-package`, `web-channel`. `messenger-package`, `telegram` — не затронуты (поиск пуст; скрипта `docs:impact` в пакете нет).

### Ревью фазы (`dmg-reviewer`, Sonnet)

`error` нет; 3 warning, 5 info. Подтверждено: `schema/` не знает UI; `hint` — один ключ `FIELD_HINT_KEY`; цепочка подписи и обёртки; `F.sensitive` скрывает пример в виде и снимке; старый снимок беседы читается; в лог уходят только имена полей отказа (эхо не утекает); документы сходятся с кодом.

| # | Замечание | Решение |
|---|---|---|
| W1 | `FieldInput.value`: 400 цифр → `Infinity` проходит `v.number()`, в JSON — `null` | исправить: не конечное — строка, тест |
| W2 | пример и подсказка `F.sensitive` видны в графе через JSON Schema входа | записать в D-UI-100 и гайде (пример у чувствительного поля — вымышленный); правило графа — кандидат Ф6 |
| W3 | комментарий над `FieldLimits` в схеме снимка противоречит поведению | переписать |
| I4 | приватные типы в файлах классов | вынести в `.types.ts` |
| I5 | повторный экспорт типов из `field-description.ts` | убрать |
| I6 | сборка «подсказка / пример / пределы» в двух каналах | принято: каналы не импортируют друг друга; вынос в ядро — при третьем канале |
| I7 | UI-13 дважды в гайде | свести |
| I8 | union из пустого массива → `choice` без вариантов | проверка `length > 0`, тест |

Кандидаты в чистку (удаляются сразу, TST-08): `input-draft.test.ts` — «необязательное «7»» и «дата — строка как есть».
