# Бриф среза `ui` — Ф3, `dmg-ui`

**Назначение:** постановка Ф3 трека `sensitive-replay-logs_20261209` для `dmg-test-designer`, `dmg-ui-author`, автора документов и `dmg-reviewer`: новая причина `REQUEST_CONFLICT` (`executed`) в обоих каналах, нейтральный текст замечания поля из `IssueText`, проверка, что `F.service` форму и вид не затрагивает, документы, релиз `0.25.0`. Режим — «Стандарт». Черновик — `dmg-tech-lead` (Sonnet).

Репо `~/dev/tools/dmg/dmg-ui`, ветка `sensitive-replay-logs`, HEAD `0e76622` (опора `dmg-core` `^0.18.0`, `#v0.18.0`). Пути — от корня репо, ссылки `файл:строка` — на `0e76622`.

## Решения оркестратора (2026-12-09)

- Бриф принят как есть.
- Правка `dmg-core` `docs/reference/oplog.md:65` (упоминание `SECRET_ISSUE_TEXT`/`SchemaCheck.text` `dmg-ui`) — оркестратор, отдельный docs-коммит в `dmg-core` после релиза `dmg-ui`; push `dmg-core` в разрешение Нурболата не входит (разрешён только `dmg-ui`) — `herald ask` без таймаута, иначе хвост в итог трека.
- Push `dmg-ui` (ветка, `main`, тег `v0.25.0`) — разрешён Нурболатом заранее (терминал, 2026-12-09).

## Границы

Меняются:
- `packages/core/src/runtime/outcome.types.ts:25` — JSDoc `Refusal.reason`.
- `packages/core/src/runtime/refusal-text.ts` — предикат «запрос уже исполнен» (п. 2 «Решений брифа»); `reasonOf` (`:53-60`) кода не требует.
- `packages/chat-ui/src/conversation/conversation-outcomes.ts:308-340` — условие `:329-331` и JSDoc `:311-316`.
- `packages/web-ui/src/view/page-form-model.ts:150-163` — условие `:157-160`.
- `packages/core/src/schema/schema-check.ts` — `IssueText` вместо `SECRET_ISSUE_TEXT`; `SensitiveMask` и `SchemaCheck.text` уходят.
- Тесты — «Red-сценарии» и «Судьба тестов».
- Документы, `debt.md`, `package.json` (версия), README — «Документы».

Не трогать: `json-schema-view.ts`, `field-description.ts`, `action-fields.ts`, правила графа (для `F.service` кода нет — п. 3); `dmg-core`, u7-school; учебный пример `packages/example`.

## Решения брифа

1. **Новая причина — `executed`** (`dmg-core` 0.18.0 `core-errors.ts:89-103`: `picklist(['input', 'in_progress', 'executed'])`). `reasonOf` разбирает payload схемой ядра (`refusal-text.ts:53-60`): с 0.18.0 `executed` разбирается без правки кода; со старым ядром причина терялась бы (`undefined`) — поэтому опора `^0.18.0` обязательна (уже в `package.json:32,52`). Тип `Refusal.reason` — `string` (простые типы); меняется JSDoc: `input` — другой вход, `in_progress` — запрос ещё идёт, `executed` — запрос уже исполнен, ответ не хранится.
2. **Одно место знания «запрос уже исполнен».** Сейчас `reason === 'input'` проверяется в двух местах (`conversation-outcomes.ts:331`, `page-form-model.ts:159`). В `RefusalText` — статический предикат на `Refusal` (рекомендуемое имя `spent(refusal)`): код `REQUEST_CONFLICT` и причина `input` или `executed`; оба канала зовут его. Проверки кода `REQUEST_CONFLICT` переезжают внутрь предиката; `CoreErrors` в каналах остаётся для `VERSION_CONFLICT` (`conversation-outcomes.ts:322`, `page-form-model.ts:155`) — неиспользуемый импорт убрать. Импорт предиката в канал — тем же путём, каким каналы берут символы ядра `dmg-ui` (границы пакетов — линтер). Отвергнуто: два `||`-условия (дубль).
3. **`F.service` — кода в `dmg-ui` нет, только тесты.**
   - Исчерпывающих `switch` по `MarkKey` нет: `grep MarkKey packages/*/src` пуст.
   - Метки читаются по ключу: `SchemaMark('secret')`/`('sensitive')` (`field-description.ts:31,43`, `action-fields.ts:13,20-21`), JSON Schema — по `branch.secret === true`/`sensitive === true` (`json-schema-view.ts:219-221`). Ключ `service` никто не читает; `MarkedField.mark` остаётся `'sensitive' | 'secret'` (`json-schema-view.types.ts:22`).
   - Контракт «не реагирует» закрепляют тесты (Red 7–9).
   - `MARKS` в `action-fields.ts:19-22` `service` не получает: совет «сохрани метку» был бы реакцией.
4. **`SchemaCheck` — `IssueText.of(schema, issue)`** (`dmg-core`, корень пакета). Отличия от нынешнего:
   - закрытость поля решает `IssueText` по полному пути (`v.getDotPath(issue)`), а не по ключу первого уровня; `FieldIssue.field` остаётся ключом первого уровня (`schema-check.ts:47`);
   - текст закрытого поля — «Значение не подходит (<type>[, ожидается <expected>])» (`issue-text.ts`), `received` не попадает; открытого — `issue.message` как есть;
   - **пустой путь** (`getDotPath` → `null`): нейтральный, если в схеме где-либо есть метка. Шире нынешнего: сейчас `check.run(42)` у схемы-объекта с секретом несёт текст valibot со значением (`schema-check.test.ts:48-55`, `toContain('42')`) — после правки нейтральный (ФР-3);
   - `F.sensitive` и `F.secret` — нейтрально одинаково; `F.service` текст не закрывает;
   - `SECRET_ISSUE_TEXT` и `SchemaCheck.text` удаляются (потребитель — только `schema-check.ts:48` и тест `input-form.test.ts:13`; наружу не экспортируются);
   - своего текста автора схемы нет (ФР-3).
5. **При `executed` — как при `input`, без нового вида отказа:**
   - беседа: `drop(wizard)` и вид экрана с текстом отказа ядра (`conversation-outcomes.ts:332-334`);
   - страница: `drop(page)` (`page-form-model.ts:161`); заметка области — в `PageClient` (путь общий), тест `executed` там нужен (Red 3);
   - текст отказа — `ErrorText.of(error).summary` из `dmg-core`; **не менять**.
6. Пользовательское поведение u7-school не меняется (ответов с `F.secret` нет, ФР-2).
7. **Номер решения — `D-UI-158`** (последний — `D-UI-157`, `docs/decisions.md:414`; сверить по `process/numbering.md` u7-school). Одно решение: причина, предикат, нейтральный текст, `F.service` без реакции.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `core/src/runtime/outcome.types.ts:25` | `/** Причина REQUEST_CONFLICT: input — другой вход, in_progress — запрос ещё идёт. */` | + `executed` — запрос уже исполнен, ответ не хранится; тип `string` |
| `core/src/runtime/refusal-text.ts` (`RefusalText`) | предиката нет | + статический предикат «запрос уже исполнен» (`REQUEST_CONFLICT` + `input`/`executed`); `in_progress` — не исполнен |
| `chat-ui/src/conversation/conversation-outcomes.ts:329-335` | `refusal.code === REQUEST_CONFLICT.code && refusal.reason === 'input'` | вызов предиката; ветка та же; JSDoc `:311-316` — «с другим входом или уже исполненный» |
| `web-ui/src/view/page-form-model.ts:156-162` | то же условие | вызов предиката; ветка та же; комментарий `:156` |
| `core/src/schema/schema-check.ts` | `SECRET_ISSUE_TEXT`, `SENSITIVE = new SensitiveMask()`, `static text`, `secretAt` | `IssueText.of(this.schema, issue)` в `issueOf`; лишнее удалено; JSDoc класса — «закрытые поля: нейтральный `IssueText` ядра» |
| `package.json:3` | `0.24.0` | `0.25.0` (при релизе) |

`IssueText.of` берёт схему целиком; метка в массиве или варианте закрывает весь элемент — совпадает с нынешним `SensitiveMask.isSensitive`.

## Шаги по ролям

1. **`dmg-test-designer`** — Red-сценарии и «Судьба тестов»; Red 1–6 падают до правки; Red 7–9 зелёные сразу (закрепление контракта «не реагирует», TST-10).
2. **`dmg-ui-author`** — `outcome.types.ts`, `refusal-text.ts`, `conversation-outcomes.ts`, `page-form-model.ts`, `schema-check.ts`; `bun run check`, `bun run smoke` зелёные.
3. **Документы** — автор (general-purpose), аудит — по желанию.
4. **`dmg-reviewer`** — «Правила» и «Критерии приёмки».
5. **Релиз `0.25.0`** — оркестратор.

## Red-сценарии (`dmg-test-designer`)

| № | Уровень | Сценарий | Файл |
|---|---|---|---|
| 1 | `RefusalText` | `of()` для `REQUEST_CONFLICT` с `reason: 'executed'` → `Refusal.reason === 'executed'`; предикат истинен для `input` и `executed`, ложен для `in_progress`, другого кода с `reason: 'input'` и отказа без причины | `core/src/runtime/refusal-text.test.ts` (новый, если файла нет) |
| 2 | беседа | как `conversation-wizard-outcomes.test.ts:691-726` для `input`, при `executed`: мастер отброшен, вид с текстом отказа, ввод не уходит повторно, новый ввод — новая форма с новым `requestId` | `chat-ui/src/conversation/conversation-wizard-outcomes.test.ts` |
| 3 | страница | `PageFormModel.settle` с `refused` + `executed`: форма забыта (новый ключ при следующем `of(state)`); `PageClient`: заметка области — текст отказа, область не перечитывается (образец `page-client.test.ts:3515-3535`) | `web-ui/src/view/page-form-model.test.ts`, `web-ui/src/client/page-client.test.ts` |
| 4 | `SchemaCheck` | поле `F.secret`: значения нет в тексте (`not.toContain`), текст нейтральный (`'Значение не подходит (' + type …`); вложенное поле и элемент массива с меткой — то же; схема-объект с меткой и пустой путь (`run(42)`) — нейтральный, значения нет | `core/src/schema/schema-check.test.ts` |
| 5 | `SchemaCheck` | поле `F.sensitive` — тот же нейтральный текст, значения нет | `schema-check.test.ts` |
| 6 | `SchemaCheck` | поле без метки — текст valibot как есть, в т.ч. рядом с меченым; схема без меток, пустой путь — текст valibot | `schema-check.test.ts` |
| 7 | JSON Schema вид | поле `F.service`: `markedPaths()`, `secretFields()`, `sensitiveWithExamples()` его не называют; `F.service(F.sensitive(x))` — только как `sensitive` | `core/src/graph/json-schema-view.test.ts` |
| 8 | форма | служебное поле: `FieldDescription` без отличий от поля без метки; видимость, готовность, шаги и сводка не зависят от метки | `core/src/form/input-form.test.ts` или `core/src/schema/field-description.test.ts` |
| 9 | правило графа | поле `F.service` с примером — нарушения UI-26 нет | `core/src/graph/rules/sensitive-examples.rule.test.ts` |

Сквозной тест на уровне экрана не нужен: критерий 3 spec — Red 4–5; `screen-instance.form.test.ts:79-90` остаётся (проводка), точный текст обновляется.

## Судьба существующих тестов

| Файл:строка | Что | Судьба |
|---|---|---|
| `core/src/schema/schema-check.test.ts:5-17` | вложенное поле без метки | остаётся |
| `…:28-30, 38-41, 72-74, 101-103` | точный текст `'Значение не подходит'` у `F.secret`/variant/union/`F.sensitive` | переписать на нейтральный `IssueText` + `not.toContain(значение)` |
| `…:44-55` «замечание без ключа у схемы-объекта с секретом — исходный текст» (`toContain('42')`) | отменённое поведение | удалить (TST-08), заменить Red 4 (пустой путь); строка в `summary.md` |
| `…:80-93` обычное поле рядом с секретом | | остаётся (= Red 6) |
| `core/src/form/input-form.test.ts:13, 1466-1468` | импорт и ожидания `SECRET_ISSUE_TEXT` | переписать на нейтральный текст ядра; проверка «значений нет в полях и `toJSON`» остаётся |
| `…:1135` `TEXT = 'Значение не подходит'` | | перепроверить использования в блоке `1132-1300`, точный текст — обновить |
| `core/src/runtime/screen-instance.form.test.ts:86` | `text: 'Значение не подходит'` | нейтральный текст (`not.toContain(SENT)` `:88` уже есть) |
| `chat-ui/…/conversation-wizard-outcomes.test.ts:691-726` (`input`) | | остаётся; `executed` — параметром (`test.each(['input','executed'])`), не копией |
| `…:728-745` `in_progress` | | остаётся |
| `web-ui/src/view/page-form-model.test.ts:821-830` и тест `input` | | остаются; `executed` — параметром рядом с `input` |
| `web-ui/src/client/page-client.test.ts:3515-3535` | | остаётся; `executed` — параметр |

## Сохраняемое поведение

- `VERSION_CONFLICT`, `in_progress`, отказ с полем из `catches`, отказ без мастера — как есть.
- Текст отказа при `input`/`executed` — главная строка `ErrorText` ядра; `Refusal.text`, `caught`, `field` — прежние.
- `FieldIssue` — `{ text }` или `{ field, text }`, `field` — ключ первого уровня.
- Текст замечания открытого поля — как у valibot.
- `FieldDescription.secret` и скрытие значения в форме — без изменений.

## Внешние зависимости

`dmg-core` 0.18.0: `CoreErrors.REQUEST_CONFLICT` (`executed`), `IssueText` (корень), `F.service`, `MarkKey` с `'service'`.

## Правила (ID `rules.md`)

CODE-04, TST-05, TST-08, TST-10, ERR-07, UI-26. Предикат — статический метод `RefusalText`, не свободная функция.

## Документы

| Документ | Что |
|---|---|
| `docs/decisions.md` | `### D-UI-158` после `D-UI-157` (форма как у D-UI-157: *Почему*, *Отвергнуто*, *Переиграть*, *Что сломано*): `executed` как `input` в обоих каналах через предикат `RefusalText`; `SchemaCheck` — нейтральный `IssueText` у `F.sensitive`/`F.secret`, пустой путь нейтральный; `F.service` без реакции; уточняет D-UI-135, D-UI-20. *Что сломано:* опора `dmg-core ^0.18.0`; текст замечания закрытого поля `Значение не подходит (<type>…)`; пустой путь схемы с меткой — нейтральный; `executed` сбрасывает форму. *Отвергнуто:* два `||` в каналах; свой текст автора схемы |
| `docs/guides/channel-package.md:73, 81` | `refused` беседы: «с другим входом (`input`) или уже исполненный (`executed`)»; страница: `input` или `executed` |
| `docs/guides/channel-package-boundary.md:55` | + «или запрос уже исполнен, ответ с секретом не хранится (`executed`)» |
| `docs/guides/web-channel-client.md:82` | `input` или `executed` |
| `docs/decisions.md:443, 799, 950` | не править (история) |
| `debt.md` | DEBT-UI-2 (`:25-29`) — удалить; DEBT-UI-31 (`:98-102`) — только набор символов идентификаторов клиента: убрать `command-replay.ts` из «Места» и хвост о логе повтора из «Погашает» (ФР-4 закрыт в Ф1) |
| `README.md:41, 98` | `0.24.0` → `0.25.0`; в «Что сломано» в начало: «в `0.25.0` (с `0.24.0`) — опора `dmg-core ^0.18.0`; текст замечания поля с `F.sensitive`/`F.secret` — `Значение не подходит (<тип>…)`; отказ `REQUEST_CONFLICT` с `reason: 'executed'` сбрасывает форму и мастер, как `input`; `F.service` на форму не влияет — D-UI-158 (`docs/decisions.md` dmg-ui);» |
| `docs/index.md`, `llms.txt` | если перечисляют решения по номерам (`grep D-UI-157`) — добавить `D-UI-158` |

Проверка — `bun run docs:check`.

## Риски

- Текст закрытого поля теперь с `type`/`expected` — читаемость хуже, утечки нет; один формат в `dmg-core` (ФР-3).
- Пустой путь нейтрален шире прежнего; на `received` в таком замечании рассчитывал только `schema-check.test.ts:55`.
- Новый канал может не вызвать предикат — JSDoc предиката и `channel-package.md` это закрывают.

## Критерии приёмки

- `grep -rn "SECRET_ISSUE_TEXT\|SchemaCheck.text" packages docs` пуст (кроме истории в `decisions.md`).
- `grep -rn "reason === 'input'" packages/*/src` — только внутри предиката `RefusalText`.
- Red 2–6 красные до правки, зелёные после; Red 7–9 зелёные; `json-schema-view.ts`, `field-description.ts`, `action-fields.ts` не менялись.
- `grep -n "dmg-core" package.json` — `^0.18.0` и `#v0.18.0`; версия `0.25.0`.
- `bun run check`, `bun run smoke`, `bun run docs:check` зелёные.
- `debt.md`: DEBT-UI-2 нет, DEBT-UI-31 — только набор символов; README — `0.25.0`; `D-UI-158` есть.
- Тег `v0.25.0`.

## Отчёты

### Red — `dmg-test-designer` (Sonnet), 2026-12-09

**Статус:** готово. `bun test` dmg-ui — 7852 pass / 25 fail; `tsc` — только TS2339 «`spent` нет на `RefusalText`».

- Red 1 — `core/src/runtime/refusal-text.test.ts` (новый): причина `executed` доходит до `Refusal.reason` (зелёный — ядро 0.18.0 разбирает); `RefusalText.spent` — 6 тестов, red (метода нет).
- Red 2 — `conversation-wizard-outcomes.test.ts`: `test.each(['input','executed'])` × мессенджеры, red для `executed` (мастер не отброшен).
- Red 3 — `page-form-model.test.ts` red для `executed`; `page-client.test.ts` `executed` зелёный до правки (заметка из текста отказа, перечитывание — только при `VERSION_CONFLICT`) — закрепление, красный канала страницы даёт `page-form-model`.
- Red 4–6 — `schema-check.test.ts`: нейтральный текст `F.secret`/`F.sensitive` (литералы сверены с `IssueText.of`: `(regex)`, `(string, ожидается string)`, пустой путь `(object, ожидается Object)`, `(partial_check)`), red; открытое поле и схема без меток — зелёные.
- Red 7–9 — `json-schema-view.test.ts`, `field-description.test.ts`, `input-form.test.ts`, `sensitive-examples.rule.test.ts`: `F.service` без реакции, зелёные.
- Переписаны: `input-form.test.ts` (`SECRET_ISSUE_TEXT` → `'Значение не подходит (regex)'`, `partialCheck` → `(partial_check)`), `screen-instance.form.test.ts:86` → `(regex)`; удалён `schema-check.test.ts` «замечание без ключа у схемы-объекта с секретом — исходный текст» (→ Red 4).
- **Сомнение:** тест беседы проверяет вид точным текстом `ErrorText` для `input` и `executed`; разойдутся тексты — разделить. Не берём сейчас: текст не меняется (бриф п. 5).
- **Навигация:** нет.

### Green — `dmg-ui-author` (Sonnet), 2026-12-09 — dmg-ui `41bb050`

**Статус:** готово после эскалации. `bun run check` — 7877 pass / 0 fail; smoke ok.

- `outcome.types.ts` (JSDoc `executed`), `refusal-text.ts` (`static spent`), `conversation-outcomes.ts` и `page-form-model.ts` (вызов `spent`, `CoreErrors` остался для `VERSION_CONFLICT`), `schema-check.ts` (`IssueText.of`; `SECRET_ISSUE_TEXT`, `SensitiveMask`, `text`, `secretAt` удалены).
- **Эскалация → решение оркестратора:** каналы берут символы ядра из корня `dmg-ui`, `RefusalText` там не было — экспорт `RefusalText` из `core/src/index.ts` принят; автор по разрешению добавил `'RefusalText'` в `checks/package-manifest.test.ts` (состав входа). README «что сломано» — новый публичный класс в корне.
- Критерии grep: `SECRET_ISSUE_TEXT`/`SchemaCheck.text` — только история `decisions.md`; `reason === 'input'` — только в `spent`.
- Отклонения, сомнение, навигация, дубли — нет.

### Документы — general-purpose (Sonnet), 2026-12-09 — dmg-ui `77a1fc0`

`D-UI-158`, `channel-package.md`, `channel-package-boundary.md`, `web-channel-client.md`, `debt.md` (DEBT-UI-2 удалён, DEBT-UI-31 сужен), README `0.25.0`. Оркестратор поправил в `D-UI-158`: ответ не хранится только при `F.secret` (автор написал `F.sensitive`/`F.secret`), *Почему* — один формат ядра (D-124 `dmg-core`). `dmg-core` `oplog.md:65` — `e5d7ee1` (`main`, запушен).

### Ревью — `dmg-reviewer` (Opus), 2026-12-09 — diff `0e76622..41bb050`, правки — dmg-ui `0501b0b`

Блокирующих нет; утечки значения закрытого поля нет; `executed` = `input` в обоих каналах. Решения:
- TST-08 — принято: удалены склейка «обычное поле рядом с секретом», дубли `IssueText` `dmg-core` в `schema-check.test.ts` (массив, вариант/union, оба пустых пути, схема без меток), два теста `F.service` в `sensitive-examples.rule.test.ts` (покрыто `json-schema-view.test.ts`), `executed` в `page-client.test.ts` (покрыто `page-form-model.test.ts`), кейс `SERVER_INTERNAL` в `refusal-text.test.ts`; точный литерал `IssueText` в `input-form.test.ts` и `screen-instance.form.test.ts` → «замечание есть, значения нет»; комментарии — CODE-04.
- Экспорт `RefusalText` из корня (вопрос ревьюера, отдельный класс исхода запроса) — **не берём:** каналы уже берут символы ядра из корня; отдельный класс ради одного предиката — лишняя сущность; сузить можно при следующем сломе API.
- ERR-07 вне границ (`ScreenDef.at`, `ScreenExit.with` — бросок с `v.summarize` несёт `received`) → `DEBT-UI-70` `dmg-ui`.
- Навигация ревьюера: `IssueText` нашёл grep по `node_modules/dmg-core/src`, не через `llms.txt` — `llms.txt` `dmg-core` ссылается на гайд полей и `oplog.md`, где `IssueText` назван; мелочь, не берём.
- `bun run check` — 7866 pass / 0 fail.
