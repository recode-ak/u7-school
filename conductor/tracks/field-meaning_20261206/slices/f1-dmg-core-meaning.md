# Бриф среза: `dmg-core` / Ф1 — смысл поля в схеме

Трек `field-meaning_20261206`, режим «Стандарт». Репо `~/dev/tools/dmg/dmg-core`, `0.12.0` → тег `v0.13.0`. Закрывает ФР-1…ФР-6, критерий 1 [spec](../spec.md). Черновик — `dmg-tech-lead` (Sonnet `high`), приёмка — оркестратор (Opus), 2026-12-06.

**Приёмка оркестратора:** решения Р-1…Р-11 приняты как есть; вариант А в Р-2; В-1 — вариант (а): шесть просроченных документов сверяет `documentarian` на шаге документов, до тега.

Базовая линия: `bun test` 2779 pass (207 файлов); установлено `@valibot/to-json-schema@1.8.0`, `valibot@1.5.0`. `docs:covers --strict` на чистом `main` уже красный: 6 предупреждений «менялся позже документа» после коммита D-118 (`996732d`) — `concepts/reading-a-module.md`, `concepts/rule-placement.md`, `reference/gen.md`, `reference/naming.md`, `reference/testing.md` (В-1).

## Границы

**Правим (только `dmg-core`):**
- `src/kernel/fields/fields.ts`, `src/kernel/schema/json-schema.ts`;
- новые: `src/kernel/schema/field-meaning.ts`, `field-meaning.types.ts`, `field-meaning.const.ts`, `field-meaning.test.ts`;
- `src/index.ts` (экспорты);
- тесты `src/kernel/fields/fields.test.ts`, `src/kernel/schema/json-schema.test.ts`;
- `package.json` (peer `@valibot/to-json-schema` `^1.7.1` → `^1.8.0`) и строка peer в `bun.lock`;
- документы пакета (раздел «Документы»).

**Не трогаем:** `schema-nodes.ts`, `schema-mark.ts` (ключи меток и обход — как есть; от них зависят `docs/reference/oplog.md` и маска лога); `sensitive-mask.ts`, `def-checker.ts` (новой проверки MAN нет, Р-6); учебный модуль `src/testing/example/**` (Р-9); `dmg-ui` и u7-school (Ф2, Ф3); версию в `package.json` — меняет оркестратор на шаге тега.

## Решения

**Р-1. Что хранится в схеме.** Одно действие `v.metadata({ title?, hint?, example? })`: `title` — подпись для человека, `hint` — подсказка, `example` — скалярный пример.
- `title` и `hint` совпадают с ключами JSON Schema (ФР-5); `hint` — с ключом `fieldHint` `dmg-ui` (`field-hint.ts:4`): ФР-10 в Ф2 — перенос без смены формата.
- Описание для разработчика остаётся в `v.description(label)` (MAN-02); смысл его не заменяет, ключ `description` в метаданные не пишется.
- Отвергнуто: `v.title()` + `v.examples()` + `metadata({hint})` — три действия, а `v.examples` склеиваются (valibot `getExamples` и конвертер), уточнение примера невозможно; `examples: [x]` в метаданных — конвертер тоже склеивает массивы.
- Переиграть: ключи названы в одном месте (`field-meaning.const.ts`).

**Р-2. Форма API.**
- Второй необязательный аргумент `F.string`, `F.int`, `F.boolean`, `F.uuid`, `F.timestamp` — `F.*(описание, смысл?)`; `F.picklist(options, описание, смысл?)` — третий. `F.expectedVersion` не меняется.
- Метка для любой схемы по образцу `F.sensitive`: `F.meaning(schema, смысл)` = `v.pipe(schema, v.metadata(…))`; типы входа и выхода прежние.
- Тип смысла один для записи и чтения: `{ label?, hint?, example? }`, `example` — `string | number | boolean`. Круг замыкается: `F.meaning(ownSchema, new FieldMeaning(domainField).toJSON())` — путь ФР-9 для Ф2.
- **Вариант А (принят):** `F.*` всегда добавляют одно `v.metadata` (без смысла — `{}`): тип возврата фиксирован, JSON Schema без смысла не меняется. Вариант Б (метаданные только при смысле) — объединение типов, Ф3 ничего не даёт. Автор сверяет `tsc` и JSON Schema `F.*` без смысла до и после.
- Смысл на схеме с `transform` ставится до него: `json-schema.ts` берёт `typeMode: 'input'`, конвертер обрывается на первом `transform`.

**Р-3. Чтение — класс `FieldMeaning`** (`src/kernel/schema/field-meaning.ts`; зона — ключи смысла, чтение и запись смысла в схему).
- `new FieldMeaning(schema).toJSON()` → `{ label?, hint?, example? }`; ключи — только заданные, значения непустые.
- Запись — статический метод, его применяют `F.*` и `F.meaning`; ключи называются только в классе (опечатка `v.metadata({ hnit })` молчала бы).
- Обход слоёв от внешнего к внутреннему через `unwrapped` (`schema-nodes.ts:66`): у `pipe` — `pipe[0]`, у `optional`/`nullable`/`nullish`/`exact_optional`/… — `wrapped`; так читаются несколько слоёв и вложенные `pipe`.
- Каждый ключ независим: берётся значение самого внешнего слоя, где ключ есть — уточнение `{ hint }` не стирает унаследованные `label` и `example`. Внутри одного pipe побеждает позднее действие. В объект, массив, `variant` класс не спускается.
- Метаданные после `transform` класс видит, JSON Schema — нет; фиксируется тестом (Р-5).
- Источник для `FieldDescription` в Ф2 (`dmg-ui`, `field-description.ts:140-198`: подпись — `v.getTitle`/`v.getDescription`, подсказка — `getMetadata(layer).hint` по слоям, пример — первый скаляр `v.getExamples`). Запасная подпись из `description` — показ, остаётся в `dmg-ui`.

**Р-4. Уточнение во входе UC** — отдельного API нет: повторный `F.meaning(поле, { … })` поверх поля сущности, внешний слой побеждает по ключам. Пример и подсказка заменяются, а не склеиваются. Образец для поля, которое в сущности `v.optional`, а во входе правки `v.nullish`: `F.meaning(v.pipe(v.nullish(field), v.description(...)), { hint: 'Пусто — убрать' })` (случай `venueChange`, `enrollmentKeyChange` u7-school). `v.description` на внешнем слое nullable-поля обязателен (MAN-02 смотрит `prop.description` свойства, `def-checker.ts` ~130–150).

**Р-5. JSON Schema (`json-schema.ts`).**
- Подпись → `title`, подсказка → `hint` (конвертер ≥1.8.0 переносит ключи `metadata`), пример → `examples: [example]`.
- Единственная доработка — `overrideAction` в `toJsonSchema`: для `metadata` с ключом `example` заменить `examples` на `[example]` и убрать сырой `example`; прочие действия — обычным путём. Без хука внешний слой дал бы `examples: ['A','B']` или лишний `example`.
- Проба на 1.8.0 (scratchpad): вложенные слои → внешние `title`, `hint`, `examples` из одного значения; у `v.nullish` смысл внешнего слоя наверху, внутреннего — в `anyOf[0]`; у `v.optional` слои сливаются; после `transform` метки нет. На 1.7.1 `hint` теряется — тест `hint` защищает от отката.
- Смысл внутреннего слоя из `anyOf[0]` наверх не поднимается: потребителей нет. Переиграть — `overrideSchema` при первом потребителе MCP/OPTIONS.
- Перенос `sensitive`, `secret`, `hint` — свойство `^1.8.0`, своего кода нет.
- JSDoc `json-schema.ts:24-25` называет `F.timestamp` примером `transform` — устарело, заменить пример.
- Peer `^1.8.0`: `package.json:44` и `bun.lock:13` (`bun install`). `init --profile` и тесты каркаса берут диапазон из `package.json`.

**Р-6. Пример у `F.sensitive` / `F.secret` — исключение при построении схемы.**
- `F.sensitive(schema)` и `F.secret(schema)` бросают `Error`, если смысл поля (по слоям) содержит `example`; `F.meaning(schema, { example })` бросает, если `SchemaMark('sensitive').contains(schema)` (видна и вложенная метка; `secret` несёт `sensitive: true`, D-116). Текст — что и где: `F.sensitive: у чувствительного поля не бывает примера — уберите example`.
- Запись бросает и при: пустом или из пробелов `label`/`hint`; примере-строке из пробелов; нечисловом примере (`NaN`, `Infinity`); пустом смысле `{}`.
- Почему при построении, а не в `ArchChecker`: ошибка видна при импорте модуля в любом тесте; проверка по JSON Schema зависит от версии конвертера у потребителя (на 1.7.1 слепа — та же дыра, что у UI-26). Новый `MAN-NN` не нужен. Вариант Б (ещё и в `ArchChecker`) отвергнут — второй механизм (ARC-12).
- Не покрыто: сырой `v.pipe(F.sensitive(x), v.examples([...]))` и пример у детей чувствительного объекта — их ловит UI-26 `dmg-ui`. Фильтр по `sensitive` остаётся в `FieldDescription`.

**Р-7. Сообщения проверок поля в `F.*` не вводятся.** Автор домена пишет их аргументами valibot (`v.nonEmpty('…')`, `v.minLength(n, '…')`); ФР-11 — правка текстов u7-school (Ф3, Ф4), не API ядра.

**Р-8. Правило текстов — `DOM-20`, проверка `review`.** Машинной проверки нет: список слов даёт ложные срабатывания. Ratchet — при повторяющемся замечании ревьюера.

**Р-9. Учебный модуль не меняем:** правка `TaskState.title` или `CreateTaskUcDef` потребовала бы переверки трёх документов. Образец смысла — в `state.md` и тестах.

**Р-10. Нумерация** (`conductor/architecture/numbering.md`): `D-119` (максимум D-118), `DOM-20` (максимум DOM-19, `rules.md:83`); совпадений в трёх репо нет. `GR-NN` не нужен.

**Р-11. Долг** не гасится и не создаётся; срез аддитивный.

## Шаги

1. **`dmg-test-designer` (Sonnet `high`) — red-тесты** по сценариям ниже; все красные до реализации.
2. **`dmg-domain-author` (Opus) — реализация:** `FieldMeaning`, типы и константы ключей; `F.meaning`; второй аргумент `F.*`; проверки Р-6; `overrideAction`; экспорты `FieldMeaning` и типа данных смысла в `src/index.ts` (имена по `naming.md`; типы — `.types.ts`, константы — `.const.ts`); peer `^1.8.0`, `bun install`; JSDoc до 6 строк, `D-119` в первом предложении юнита (CODE-04), CODE-02.
3. **`dmg-reviewer` (Opus `high`)** — по критериям приёмки и правилам.
4. **`documentarian`** — раздел «Документы» и сверка шести просроченных документов (В-1).
5. **Оркестратор** — гейт, коммит, версия `0.13.0`, тег, push, `herald notify`.

### Сценарии red

Файлы: `field-meaning.test.ts` (новый), `fields.test.ts`, `json-schema.test.ts`. TST-09: проверяется код модуля, а не valibot.

*Запись и чтение*
1. `F.string('Название', { label, hint, example })`: чтение — `{ label, hint, example }`, `v.getDescription` — «Название». Без второго аргумента — `{}`.
2. Смысл принимают `F.string`, `F.int`, `F.boolean`, `F.uuid`, `F.timestamp` (вторым) и `F.picklist` (третьим), параметризованно; разбор и описание не меняются.
3. `F.meaning` на произвольной схеме (`v.pipe(v.string(), v.description('…'), v.transform(trim))`): метка до `transform`; разбор и тип выхода те же (тест типа на `InferOutput`).
4. Смысл переживает `v.pick`, `State.entries.x` в новом `v.object`, `v.omit`, `v.partial`, `v.optional`, `v.nullish`, `v.nullable`, `v.optional(v.nullable(…))`, `v.pipe(v.nullish(поле), v.description)` (параметризованно).
5. Слои: внешний побеждает по ключам; уточнение `{ hint }` сохраняет `label` и `example` сущности; уточнение `{ example }` заменяет пример; два слоя `optional`/`nullish`; вложенные `pipe`; в одном pipe побеждает позднее действие.
6. Чтение — простые данные: `JSON.parse(JSON.stringify(x))` равно `x`, нет ключей со значением `undefined`; пустая или из пробелов строка в сырых метаданных не читается; смысл детей объекта не поднимается на объект.
7. Запись отказывает: пустой `label`/`hint`, пустой смысл `{}`, нечисловой пример (`NaN`, `Infinity`).

*Чувствительное*
8. `F.sensitive(F.string('x', { example }))` и `F.secret(…)` бросают; `F.meaning(F.sensitive(…), { example })` бросает; `F.meaning(объект с чувствительным ребёнком, { example })` бросает; с `label`/`hint` без примера — проходят; порядок вызова не важен.

*JSON Schema (на установленной версии конвертера)*
9. Объект с `F.string('x', { label, hint, example })`: свойство несёт `title`, `hint`, `examples: [example]` и `description`; без смысла этих ключей нет, JSON Schema состояния без смысла — прежняя.
10. Уточнение входа: `examples` из одного, внешнего значения; `title`, `hint` — внешние; унаследованный `title` остаётся, если во внешнем слое его нет.
11. `v.nullish`: смысл внешнего слоя наверху, внутреннего — в `anyOf[0]`; `v.optional` — один уровень.
12. До `transform` метка в JSON Schema есть, после — нет, а `FieldMeaning` её читает.
13. `F.sensitive` + `hint`: `sensitive: true`, `hint`, нет `examples`; `F.secret` + `hint` — `secret` и `sensitive`. Дописать `hint` в существующий блок «JSON Schema поля несёт secret и sensitive» `fields.test.ts`, не дублируя.
14. Хук не задевает прочее: `check`/`partial_check` снимаются, `v.custom` бросает — существующие тесты `json-schema.test.ts` зелёные без правок.

## Было → станет

| Было | Станет |
|---|---|
| `fields.ts:4-34` — `F.timestamp/uuid/string/int/boolean/picklist(label)` ставят только `v.description` | + необязательный смысл (второй аргумент, у `picklist` — третий) → `v.metadata({title,hint,example})` |
| `fields.ts:52,62` — `sensitive`/`secret` = `v.metadata({sensitive…})` | + проверка «у поля нет примера» (Р-6) |
| `fields.ts:71-80` — `F = { uuid, timestamp, string, int, boolean, picklist, expectedVersion, sensitive, secret }` | + `meaning` |
| `json-schema.ts:28-34` — `convert(schema, { typeMode:'input', errorMode:'throw', ignoreActions })` | + `overrideAction`: `example` → `examples:[example]` |
| `src/index.ts` | + `FieldMeaning` и тип данных смысла |
| `package.json:44` — peer `^1.7.1` | `^1.8.0` (и `bun.lock`) |

Def, события, ошибки не меняются.

## Сохраняемое поведение

- Вызовы `F.*` без смысла: тот же разбор, `description`, JSON Schema.
- Разбор схем: `metadata` в `~run` пропускается.
- `F.sensitive`/`F.secret`: маска лога; `sensitive-mask.test.ts`, `schema-mark.test.ts`, `record-mask.test.ts`, `field-diff.test.ts` без правок.
- `withEntityDefaults`: JSON Schema обёрнутой схемы равна исходной.
- D-115: `check` снимается, `custom` бросает.
- MAN-02: `description` у каждого поля обязателен.

**Тесты, закрепляющие JSON Schema и состав:** `fields.test.ts` (блоки «JSON Schema» и `F.secret`, через `toMatchObject` — ключи добавляются свободно), `json-schema.test.ts` (D-115), `use-case-def.test.ts:104`, `aggregate-def.test.ts:108`, `event-def.test.ts:41`, `error-def.test.ts:71`, `app-graph.test.ts` — сравнивают с `toJsonSchema(тот же вход)`, без смысла форма не меняется. Тестов на состав `F` и экспортов нет. **TST-08:** `fields.test.ts` и `json-schema.test.ts` пересмотрены целиком — удалений нет.

## Внешние зависимости

- `@valibot/to-json-schema` peer `^1.7.1` → `^1.8.0` (подъём стоящей; в u7-school — `tech-stack.md` в Ф3).
- Контракт для Ф2: тип данных смысла (`label`, `hint`, `example`), `new FieldMeaning(schema).toJSON()`, `F.meaning`, ключи JSON Schema `title`/`hint`/`examples`.

## Открытые вопросы

Стратегических нет.
- **В-1** — `docs:covers --strict` красный на чистом `main` (6 документов, D-118). Принято (а): сверка и `verified: <sha>` — шаг `documentarian`, до тега.
- **В-2** — peer `^1.8.0` даёт потребителю на 1.7.1 предупреждение; решено spec (ФР-5), в «Что сломано» D-119: «потребитель поднимает `@valibot/to-json-schema` до `^1.8.0`; на 1.7.1 в JSON Schema пропадают `hint`, `sensitive`, `secret`».

## Правила (ID `rules.md` пакета)

DOM-11 (`F.*` — единственный способ базовых полей), DOM-12 (даты; пример даты — строка показа), MAN-02, MAN-03 (метка после `transform` в JSON Schema не попадает — не нарушение), ARC-02, ARC-11 (`kernel` не импортирует `app`, `graph`, `arch`; без цикла), ARC-12, CODE-01, CODE-02, CODE-04, TST-08, TST-09, TST-10; UI-26 `dmg-ui` — справка.

**Новое DOM-20** (проверка `review`, строка после DOM-19):
> Тексты смысла поля (`label`, `hint`, `example`) и сообщения проверок поля пишутся в домене, нейтрально к каналу: без слов канала («нажмите», «кнопка», «в боте»), без эмодзи и разметки, с точки зрения пользователя — что человек хочет получить, а не как устроено поле.

## Документы

`docs:impact` на путях среза называет `docs/guides/state.md`; прочее — по таблице `docs/writing-docs.md`.

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | **D-119** после D-117 в разделе «Вызовы, границы и проверки»: «Смысл поля задаётся в схеме (`F.*(описание, смысл)`, `F.meaning`); читает его `FieldMeaning`, в JSON Schema — ключи `title`/`hint`/`examples`». Уточняет D-86, D-115. Почему (Р-1), Отвергнуто (словарь смысла; `v.title`+`v.examples`; проверка примера только по графу), Что сломано (В-2), Цена (peer `^1.8.0`; `overrideAction`; метка после `transform` теряется), Переиграть (подъём смысла из `anyOf`) |
| `docs/reference/rules.md` | DOM-20 |
| `docs/guides/state.md` | §2: смысл вторым аргументом `F.*`, `F.meaning`, метка до `transform`, пример, уточнение во входе — тот же вызов, у `F.sensitive`/`F.secret` примера нет; §4 — пункт DOM-20 |
| `docs/reference/manifests.md` | §3: смысл поля, ключи `title`/`hint`/`examples` в JSON Schema (MAN-03), peer ≥1.8.0 |
| `docs/guides/use-case.md` | одна фраза у «схемы входа и выхода»: вход наследует смысл, уточнение — `F.meaning`; сверить и обновить `verified` |
| `docs/reference/oplog.md` | §2 «Пример и подсказка поля»: подсказка — в домене, пример у `F.sensitive`/`F.secret` запрещён при определении (D-119) |
| шесть документов В-1 | сверить с D-118 и поставить `verified: <sha>` или поправить |
| `llms.txt`, `docs/index.md`, скил, роли, `RELEASING.md` | не затронуты (сверить) |

## Критерии приёмки

1. `bun run check` и `bun run e2e` зелёные; рост тестов объяснён сценариями 1–14, удалений нет.
2. Peer `@valibot/to-json-schema` — `^1.8.0` в `package.json` и `bun.lock`.
3. `src/index.ts` экспортирует `FieldMeaning` и тип данных смысла; в `F` есть `meaning`.
4. Сценарии 1–14 сначала красные, затем зелёные; тест `hint` в JSON Schema идёт на установленной версии.
5. `F.sensitive`/`F.secret` с примером бросают; с `label`/`hint` — нет.
6. `docs:covers --strict` чистый; `state.md`, `oplog.md` обновлены или помечены.
7. D-119 и DOM-20 записаны, в D-119 есть «Что сломано» и «Цена».
8. `git diff --stat` в «Границах»; `schema-nodes.ts`, `schema-mark.ts`, `sensitive-mask.ts`, `def-checker.ts`, `src/testing/example/**` без изменений.
9. Тег `v0.13.0`, push `main` и тега — оркестратор после ревью и гейта.

## Риски

- Вариант А меняет кортеж `SchemaWithPipe` у `F.*`: сломать u7-school может только через `typeof` сложных выражений — страхует `check` Ф3.
- Потребитель на 1.7.1 получит JSON Schema без `hint`, `sensitive`, `secret` — страхуют peer и подъём в Ф2/Ф3.
- Сырой `v.examples` у `F.sensitive` ядро не ловит — только UI-26.
- Смысл после `transform` читается классом, но не JSON Schema — закреплено сценарием 12 и правилом в гайде.

## Сомнения и навигация (от `dmg-tech-lead`)

- MAN-02 для nullable-поля: `undocumented` читает `prop.description` только у свойства — у `v.nullish(F.string(…))` без внешнего `v.description` проверка жалуется. Вне границ; кандидат в `discussion.md` пакета (разбор — «Хвосты приёмки»).
- В шапке `decisions.md` пакета нет строки «последний выданный ID» — номер взят по заголовкам.

## Отчёты

### Автор (`dmg-domain-author`, Opus), 2026-12-06

Сделано по брифу: `FieldMeaning` (+ `.types.ts`, `.const.ts`), `F.meaning`, смысл последним аргументом `F.*`, проверки Р-6, `overrideAction` `examplesOfOne`, экспорты, peer `^1.8.0`. 2850 pass, `tsc` чист; `docs:check` красный до записи D-119 (документы — оркестратор). Две правки red-тестов ради `tsc` без ослабления: `not.toContain(undefined)`; хелпер `property()` → `JsonSchema | undefined`. Сомнения: `lazy` считается чувствительным (принято, D-116); `FieldMeaningMetadata` через mapped type (исправлено по ревью).

### Ревью (`dmg-reviewer`, Opus `high`), 2026-12-06

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| D-119 Р-6 | `field-meaning.ts:32`, `index.ts:163` | публичный `FieldMeaning.action` пишет пример поверх `F.sensitive` в обход проверки | warning | исправить до тега: запись — внутренний юнит, наружу только чтение |
| Р-6 | `fields.ts:115-119` | сырые `v.metadata`/`v.examples` и пример в поддереве не ловятся | note | принято; класс назван в D-119 «Цена» |
| — | `fields.ts:109-110` | `F.meaning` на `lazy` бросает с текстом про чувствительное поле | note | уточнить текст |
| TST-09 | `json-schema.test.ts:85-88` | `property()` молча даёт `undefined` — тест «после transform» вхолостую | note | хелпер роняет тест |
| DOM-12 | `field-meaning.test.ts:100` | пример `F.timestamp` числом | note | строкой показа |
| TST-08 | `json-schema.test.ts:121-144` | шесть строк «без смысла — прежняя» — цена Р-2 | note | оставить |
| TST-08 | `field-meaning.test.ts:34-36, 272-282` | мелкие пересечения, разные пути | note | оставить |
| простые типы | `field-meaning.types.ts:18-20` | mapped type с `as` | note | плоский литерал |
| CODE-04 | `field-meaning.ts:29-30, 40` | пересказ сигнатуры в JSDoc | note | убрать |

### Документы (`documentarian`, Sonnet), 2026-12-06

Расхождений с кодом нет. Миноры: обратные ссылки «Уточнено D-119» в D-86 и D-115, D-119 в «Назначении» `oplog.md` — сделано; комментарий `sensitive-mask.ts:29` («после `transform` (`F.timestamp`)») — вне границ, хвост. В-1: шесть документов верны, `verified: 996732d` (`dmg-core` `db0d0ca`).
