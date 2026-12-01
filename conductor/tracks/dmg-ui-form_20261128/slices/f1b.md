# Бриф среза: `dmg-ui-form` / Ф1б «`dmg-core` — межполевые проверки и метка секрета»

Оркестратор (Opus), 2026-12-01. Spec — [../spec.md](../spec.md), план — [../plan.md](../plan.md), вход — [f1.md](./f1.md) (А-2, «Правки и повторное ревью»). Режим — Стандарт (правка платформы, новые решения `dmg-core`).

Репо: `~/dev/tools/dmg/dmg-core` (`v0.10.0`, HEAD `1c76057`, после тега — 7 коммитов документов), затем `~/dev/tools/dmg/dmg-ui` (HEAD `05acdcf`). Пути — от корня своего репо.

## Основание

- `q_5owf7n9rqu` → A (Нурболат): межполевая проверка в схеме входа UC и действия не валит перевод в JSON Schema, замечание у поля в форме — живое (Р-8).
- `q_h55w895mo1` → A (подтверждено): `F.secret` в `dmg-core` — значение не показывается даже владельцу и маскируется в логе; `F.sensitive` — только маска лога (D-86), форма подставляет такие значения как обычные.

## Факты кода (проверено оркестратором)

- `src/kernel/schema/json-schema.ts` — `convert(schema, { typeMode: 'input', errorMode: 'throw' })` из `@valibot/to-json-schema@1.8.0`. Бросают: `check`, `partial_check` (и под `v.forward` — тип действия тот же), `raw_check`, `check_items`, схема `custom`. С опцией `ignoreActions: ['check','partial_check','raw_check','check_items']` четыре проверки снимаются, JSON Schema — форма объекта без уточнения; `custom` бросает как раньше (замер скриптом).
- Вызовы `toJsonSchema`: `dmg-core` — `UseCaseDef`, `EventDef`, `ErrorDef`, `AggregateDef`, `DefChecker` (MAN-03, `src/arch/def-checker.ts:104`); `dmg-ui` — граф (`ui-nodes.ts:126…234`, `row-action.rule.ts:49`), `web-ui` `page-params.ts:21`. Одна точка правки — сам `toJsonSchema`.
- Тест MAN-03 (`def-checker.test.ts:221`) держит границу на `v.custom` — остаётся зелёным без правки.
- `F.sensitive` = `v.pipe(schema, v.metadata({ sensitive: true }))` (`src/kernel/fields/fields.ts:52`). Обход пометки — `SensitiveMask` (`sensitive-mask.ts`): `containsSensitive`, `isSensitive(schema, path)`, `branches`, `isObject`, `field`; метка читается функцией модуля `isMarked` по ключу `sensitive`. Пользователи: `RecordMask`, `FieldDiff` (`src/app/oplog`), `dmg-ui` (`FieldDescription.secret`, `SchemaCheck.secretAt`).
- `@valibot/to-json-schema` переносит `metadata` в JSON Schema ключами (`sensitive: true`) — на этом стоит `dmg-ui` UI-26 (`JsonSchemaView.sensitiveWithExamples`).
- `dmg-ui`: `InputSchema` — объектная схема; `v.pipe(v.object(…), v.forward(v.partialCheck(…), ['b']))` ей присваивается (`tsc` чисто), `entries` и `type: 'object'` у неё есть — `ActionInput.fields()` работает без правки. `SchemaCheck` кладёт замечание по `path[0]` — у `v.forward` это поле назначения.
- Признак секрета формы `dmg-ui` — один метод `FieldDescription.secret` (`field-description.ts:74`) и ключ `FieldShape.sensitive` (`field-description.types.ts:41`, схема `FormJson` — `input-form.ts:66`). Ключ появился в `05acdcf`, не выпущен.
- Последнее решение `dmg-core` — `D-114`; следующие — **`D-115`**, **`D-116`** (А-9: перепроверить перед коммитом). Последний тег `v0.10.0`; следующий свободный минор — **`0.11.0`**.

## Решения брифа

**Б-1. Проверки-уточнения не мешают переводу (`D-115`, уточняет MAN-03).** `toJsonSchema` снимает действия `check`, `partial_check`, `raw_check`, `check_items` (в том числе под `v.forward`): JSON Schema описывает форму входа, уточнения проверяет сервер разбором схемы. Остальное непереводимое (схема `custom`, прочие действия и схемы, которые `@valibot/to-json-schema` не знает) — по-прежнему исключение и нарушение MAN-03. Список — константа рядом с `toJsonSchema`, с комментарием «почему эти четыре». `check_items` — того же рода (уточнение без формы), включён ради единообразия; переиграть — убрать из списка.

*Отвергнуто:* `errorMode: 'warn'`/`'ignore'` — молча пропустит и `custom`, граница MAN-03 исчезнет; флаг на Def «можно уточнения» — второе место правки без пользы; пометка в JSON Schema о снятой проверке (`overrideAction` с ключом) — потребителей нет, OPTIONS и MCP показывают форму; добавить при первом потребителе. *Что сломано:* нет — схемы, которые раньше давали MAN-03 из-за проверок, теперь проходят.

**Б-2. `F.secret` (`D-116`, уточняет D-86).** `F.secret(schema)` = `v.pipe(schema, v.metadata({ sensitive: true, secret: true }))` — одна метаданная, два признака: маска лога работает без правки `SensitiveMask` и `RecordMask`, JSON Schema несёт оба ключа (UI-26 `dmg-ui` действует и на секрет). Смысл: значение не показывается никому, включая владельца (кодовое слово, пароль, токен); `F.sensitive` — персональные данные, которые владельцу показывать можно, но в лог нельзя.

**Б-3. Обход метки — один (`SchemaMark`).** Обход `SensitiveMask` (поиск метки в схеме и поддереве, путь, ветки, объект) выносится в класс `SchemaMark` (`src/kernel/schema/schema-mark.ts`) с ключом метки в конструкторе: `new SchemaMark('sensitive' | 'secret')`; методы `contains(schema)`, `at(schema, path)`, `branches(schema, ...values)`, `isObject(schema)`, `field(schema, key)` — поведение нынешних методов `SensitiveMask`, кэш `WeakMap` — на экземпляр. `SensitiveMask` держит `SchemaMark('sensitive')` и сохраняет публичный API (`apply`, `containsSensitive`, `isSensitive`, `branches`, `isObject`, `field`) — `dmg-ui@0.11` и `RecordMask`/`FieldDiff` не меняются. Экспорт входа — `SchemaMark`. Помеченная обёртка ветвей не раскрывает — как сейчас, по своему ключу. Неразбираемый вид (`lazy`…) — «содержит метку» (при сомнении скрыть), как сейчас.

*Отвергнуто:* методы `containsSecret`/`isSecret` на `SensitiveMask` — смешение зон (маска лога и сокрытие от владельца); копия обхода в `SecretMark` — два места правки; функция `F.isSecret` — ООП-правило проекта (класс с зоной).

**Б-4. `dmg-ui` переходит на `F.secret`.**

- `FieldDescription.secret(schema)` — `new SchemaMark('secret').contains(schema)`; по описанию — `source.secret === true`.
- Ключ `FieldShape.sensitive` → **`FieldShape.secret`** (и в схеме `FormJson`, комментарии типа): после разделения меток имя `sensitive` вводит в заблуждение; ключ не выпущен — переименование бесплатно.
- `FieldDescription.example()` — пример скрыт у `F.sensitive` (и, значит, у `F.secret`), как до Ф1: персональные данные в пример не идут (UI-26 и так запрещает `examples` у таких полей).
- `SchemaCheck` — маска текста замечания остаётся по `SensitiveMask.isSensitive` (секрет и персональные данные): текст отказа сервера может попасть в лог; цена — у поля `F.sensitive` человек видит «Значение не подходит» вместо текста valibot, повторяющего значение. Тексты `F.*` значение не повторяют.
- Итог: `F.sensitive` в форме — обычное поле (начальное значение подставляется в правке, есть в `toJSON()`, `fields()`, `summary()`); секрет — только `F.secret`.

**Б-5. Подъём `dmg-core` в `dmg-ui` до push.** Тег `v0.11.0` до «да» Нурболата есть только локально, а `devDependencies` `dmg-ui` ставит `dmg-core` с GitHub. Порядок: вопрос о push — сразу после тега (herald без таймаута); пока ответа нет — работа `dmg-ui` идёт на `git+file:///home/nur/dev/tools/dmg/dmg-core#v0.11.0` в рабочем дереве **без коммита**; после push — адрес GitHub, `bun install`, гейт, коммит. `peerDependencies` — `^0.11.0` (нужен `SchemaMark`).

**Б-7. Межполевое замечание в форме — живое и производное** (Р-8 spec: «замечание на поле, когда заполнены все участники»; находка red `dmg-ui`: в Ф1 форма проверяет при вводе поле в одиночку, межполевое правило всплывает только в `submit()`). `InputForm` после каждого изменения значений смотрит полную проверку схемы (`ActionInput.check` над текущими значениями и введёнными секретами): замечание с полем, которое заполнено и не имеет собственного замечания (`checkFields` по полю чист), — межполевое; оно видно в `fields()[].issues` этого поля и блокирует готовность (`issue`). Замечание **не хранится** в `FormState` и `toJSON()` — пересчитывается из значений: правка любого участника снимает его или переносит; после `fromJson` вычисляется снова. Пустое обязательное поле замечания не получает (его держит `required`); `v.check` без `partialCheck` срабатывает, когда валидна вся схема, — это поведение valibot, форма его не меняет. Текст секрета маскирует `SchemaCheck`. Переиграть: хранить замечание и снимать по правке участника — нужен список участников, которого valibot не отдаёт.

**Б-6. Не входит.** Правило графа «`F.secret` в выходе UC» и прочие проверки утечки секрета — нет потребителя; DEBT-8 (отсев повторов хранит ответ без маски) касается и `F.secret` — без правки, риск в `D-116`. `enrollmentKey` школы на `F.secret` — Ф7.

## Шаги

1. **Red `dmg-core` (`dmg-test-designer` Sonnet):** сценарии 1–6.
2. **Реализация `dmg-core` (`migrator` flash, `--cwd dmg-core`):** Б-1…Б-3, документы (ниже); гейт `bun run check`; без коммита — коммит делает оркестратор.
3. **Ревью (`dmg-reviewer` Opus).**
4. **Версия `dmg-core` (flash, механика):** `0.11.0`, `bun run check`, коммит релиза с «Что сломано: нет» и тег локально; **push `main` и тега — herald без таймаута**.
5. **Red `dmg-ui` (`dmg-test-designer` Sonnet) на `git+file`** (Б-5): сценарии 7–11; пересмотр тестов секрета в `field-description.test.ts`, `input-form.test.ts`, фикстуре `ui-form.fixture.ts`, `schema-check.test.ts` (TST-08).
6. **Подъём и реализация `dmg-ui` (flash, `--cwd dmg-ui`):** Б-4, зависимости; гейт `bun run check`, `bun run smoke`; после push — адрес GitHub и коммит (оркестратор).

## Сценарии для red

`dmg-core`:

1. `toJsonSchema`: объект с `v.check` на объекте, с `v.forward(v.partialCheck(…), […])`, с `v.rawCheck`, массив с `v.checkItems`, поле с `v.check` — переводятся; JSON Schema равна схеме без проверки.
2. `toJsonSchema`: `v.custom` — бросает как раньше (граница MAN-03).
3. `DefChecker`: UC со входом `v.pipe(v.object(…), v.forward(v.partialCheck(…)))` — нарушений MAN-03 нет.
4. `F.secret`: разбор и тип выхода — как у схемы; `SensitiveMask.apply` маскирует; `containsSensitive` — да.
5. `SchemaMark('secret')`: `contains` — да для `F.secret` под обёртками (`optional`, `nullable`, `pipe` поверх), нет для `F.sensitive`; `at(schema, path)` — поле объекта. `SchemaMark('sensitive')` — да для обоих. Обход не дублировать тестами: существующие `sensitive-mask.test.ts` остаются регрессией.
6. JSON Schema поля `F.secret` несёт `secret: true` и `sensitive: true`.

`dmg-ui`:

7. `FieldDescription`: `F.secret` → `secret: true` (под обёртками — таблица из нынешних тестов `sensitive`); `F.sensitive` → ключа `secret` нет, примера нет.
8. `ScreenLogic.fields`: `defaults` поля `F.sensitive` → `initial` (как обычное); `F.secret` → `assigned`, без `initial`.
9. `InputForm`: поле `F.sensitive` в правке — начальное значение подставлено, есть в `toJSON().values`, `fields()[].value`, `summary()`; секрет `F.secret` — как в Ф1 (сценарии 7–9 f1.md на новой метке).
10. `InputForm` с `v.forward(v.partialCheck([['a'],['b']], …), ['b'])` (Б-7): заполнено одно — замечания нет; оба и нарушают — замечание у `b` сразу после ввода (текст схемы), готовность блокирует `issue` `b`; правка `a` (не `b`) снимает замечание — готово; `toJSON()` замечания не несёт, после `fromJson` оно снова есть.
11. Граф: учебный экран с действием на такой схеме собирается, нарушений нет; `SchemaCheck` — текст замечания поля `F.sensitive` скрыт, как и у `F.secret`.

## Документы

`dmg-core`:

- `docs/decisions.md` — `D-115` (Б-1: *Почему*, *Отвергнуто*, *Что сломано: нет*, *Переиграть*), `D-116` (Б-2, Б-3; *Отвергнуто* — B и C вопроса `q_h55w895mo1`, варианты Б-3; риск DEBT-8);
- `docs/reference/rules.md` — MAN-03: «проверки-уточнения в JSON Schema не попадают (D-115)»;
- `docs/reference/oplog.md` §2 — абзац про `F.secret` (маскируется как `F.sensitive`; отличие — сокрытие от владельца, решают потребители);
- `docs/reference/manifests.md` — строка о `F.*`, если там перечисляются поля; JSDoc `F.secret`, `SchemaMark`, `toJsonSchema`;
- `llms.txt` — если перечисляет экспорт ядра; `bun run check` (в нём `docs:check`, `docs:covers`, `docs:jsdoc`) зелёный.

`dmg-ui`: `D-UI-135` — секрет формы — `F.secret`, `F.sensitive` — обычное поле; JSDoc `FieldDescription.secret`, `FieldShape.secret`. Гайды — Ф6.

## Критерии приёмки

1. `dmg-core`: тесты 1–6 зелёные, `def-checker.test.ts` MAN-03 зелёный без правки; `bun run check` зелёный.
2. `git grep -n "errorMode" src` в `dmg-core` — по-прежнему только `'throw'`.
3. `git grep -n "isMarked\|metadata.sensitive\|sensitive ===" src/kernel/schema` — обход метки один (`schema-mark.ts`).
4. `dmg-ui`: `git grep -n "\.sensitive\b" packages/*/src -- ':!*.test.ts'` — только JSON Schema (`json-schema-view.ts`); `FieldShape` ключа `sensitive` нет.
5. `dmg-ui`: тесты 7–11 зелёные, `bun run check`, `bun run smoke` зелёные; `package.json` — `dmg-core` `#v0.11.0` и `^0.11.0`, адрес GitHub.
6. Новых зависимостей нет. Номера `D-115`/`D-116` проверены перед коммитом.
7. Push и тег — после «да» Нурболата.

## Правила (ID)

`dmg-core` `rules.md`: MAN-03, CODE-04, TST-05, TST-08, ARC-13. Решения: D-86 (уточняется), D-114 (последнее). `dmg-ui`: UI-26, D-UI-135.

## Риски

- Ослабление JSON Schema: потребитель OPTIONS/MCP увидит форму без межполевого правила — сервер всё равно отклонит; записано в `D-115`.
- Вынос обхода (`SchemaMark`) — регрессия маски лога: держат `sensitive-mask.test.ts`, `record-mask`, сквозной `example-app.test.ts`.
- Б-5: забыть вернуть адрес GitHub — критерий 5.

## Отчёты

<!-- отчёты автора, ревьюера — ниже по мере работы -->

### Red `dmg-core` — `dmg-test-designer` (Sonnet), 2026-12-01

Новые: `src/kernel/schema/json-schema.test.ts` (6), `schema-mark.test.ts` (14); изменены `fields.test.ts` (+4, `F.secret`), `def-checker.test.ts` (+1, MAN-03). Красные — 11 и ошибка импорта `./schema-mark`, все по отсутствию API; `v.custom` — зелёный. Удалений TST-08 нет; теста состава экспорта в `dmg-core` нет. Приёмка: `SchemaMark.at` — булево (как `isSensitive`); помеченная по своему ключу обёртка — не объект, по чужому — раскрывается.

### Реализация `dmg-core` — `migrator` (flash), 2026-12-01

Два запуска: `F1b-core-author` ($0.07, 45 ходов) и `F1b-core-review-fix` ($0.04). Отклонения приняты: `SchemaMark.marked`, `option` (нужны маскированию без копии обхода); служебный разбор узлов — `schema-nodes.ts` (вход пакета не видит); `manifests.md` — строка о JSON Schema, иначе противоречила D-115. Гейт 2769 / 0.

### Ревью — `dmg-reviewer` (Opus), 2026-12-01

Блокеров нет. major: кэш обхода стал на экземпляр (`SensitiveMask` создаётся на каждую операцию и запись агрегата) → экземпляр `SchemaMark('sensitive')` — константа модуля; D-115/D-116 в шапке реестра → в конец «Вызовы, границы и проверки». minor: «Уточняет» — в тело; помощники → `schema-nodes.ts`; экспорт `MarkKey`; `schema-mark.test.ts` 14 → 5 (TST-08). Не берём: дубль границы `v.custom` в `json-schema.test.ts` и `def-checker.test.ts` — разные уровни, бриф требует оба. Правки проверены оркестратором (grep-критерии, гейт); повторное ревью не нужно — механика.

Коммиты `dmg-core`: `aa01e64` (срез), `55653e3` (релиз `0.11.0`, тег локально, лёгкий — как прежние). Push — `q_si60tm8oak`, без таймаута.

### Red `dmg-ui` — `dmg-test-designer` (Sonnet), 2026-12-01

На `git+file` локального тега (Б-5). Изменены `field-description.test.ts` (секрет → `F.secret`, +2 на `F.sensitive`), `schema-check.test.ts` (+1), `input-form.test.ts` (секрет → `F.secret`; describe «`F.sensitive` в форме», «межполевая проверка» — 8), `screen-logic.test.ts` (+1), фикстура `ui-form.fixture.ts` (действия `contact`, `range`); новый `graph/cross-field-check.test.ts` (2, зелёный на `0.11.0`). Удалений TST-08 нет, кроме слитого «замечание снимается правкой `b` после `submit()`».

**Находка red → Б-7:** межполевое замечание при вводе не появлялось (форма проверяет поле в одиночку) — расходится с Р-8 spec; тесты сценария 10 переписаны под Б-7 (живое, производное, не в `toJSON`). Красные: Б-4 (ключ `secret`) и Б-7 (3 теста).

Push `dmg-core` — `q_si60tm8oak` → A, `main` и `v0.11.0` опубликованы; `dmg-ui` переведён на адрес GitHub до реализации.

### Реализация `dmg-ui` — `dmg-ui-author` (flash), ревью Opus, 2026-12-01

`F1b-ui-author` ($0.08): Б-4, Б-7 (`crossIssues` — кэш по ссылке `state`). Эскалация NM-01: тест графа без головы темы → переименован оркестратором в `ui-nodes.cross-field.test.ts`. Ревью Opus — блокеров и major нет; minor: отказ сервера, совпадающий с живым межполевым замечанием, «залипал» → `reject()` его не хранит; тесты — маска секрета в межполевом замечании, отказ без дубля; мёртвое действие фикстуры `range` удалено; тест `ActionInput` — в свой модуль; дубли `field-description` слиты. Не берём: двойная полная проверка в `submit()` — одна лишняя проверка на отправку. `F1b-ui-review-fix` ($0.02). Гейт 5917 / 0, `smoke` ok. Коммит `dmg-ui` `aba7800`.

**Вход брифов следующих фаз:**

- Ф2 (скрытые поля): `crossIssues` и `ActionInput.check` — скрытые срезаются до проверки, иначе межполевое замечание ляжет на скрытое поле.
- Ф3/Ф5: межполевое замечание приходит в `fields()[].issues` сразу после ввода участника — канал показывает его у поля-адресата (не у того, что ввели).
- Ф7: `enrollmentKey` школы — `F.sensitive` → `F.secret`; поля `F.sensitive` в формах школы станут обычными (начальное значение подставляется).
