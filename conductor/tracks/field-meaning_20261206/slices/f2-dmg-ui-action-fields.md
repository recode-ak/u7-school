# Бриф среза: `dmg-ui` / Ф2 — форма действия из входа UC

Трек `field-meaning_20261206`, режим «Стандарт». Репо `~/dev/tools/dmg/dmg-ui`, `0.18.0` → тег `v0.19.0`. Закрывает ФР-7…ФР-10 и критерий 2 [spec](../spec.md). Черновик — `dmg-tech-lead` (Sonnet `high`), приёмка — оркестратор (Opus), 2026-12-06.

**Базовая линия** (`d2b47dc` — подъём `dmg-core` v0.13.0 и `@valibot/to-json-schema ^1.8.0` в `devDependencies`): `bun run check` зелёный — 7743 pass, 364 файла, 22 снимка; `docs:check` чист, 46 документов.

## Приёмка оркестратора (2026-12-06)

- **ПР-1.** Документы пакета (раздел «Документы») пишет `dmg-ui-author` вторым шагом после зелёного кода; `documentarian` только сверяет документы с кодом (он не правит файлы).
- **ПР-2.** Если типизация `ActionInputOf` выходит за бюджет Р-4 (вложенные условные типы глубже двух уровней, нечитаемые ошибки у потребителя), автор переходит на вариант Б (`input: ActionFields.of(uc, [...])`) без эскалации — это тоже «список полей входа UC с правкой», меняется синтаксис. Переход — в отчёт и в D-UI-151 («Отвергнуто» меняется местами).
- **ПР-3.** В-1 и В-2 — по рекомендации (оставить): смысл из домена показывают тесты на локальном UC и гайд; в примере на `fields` переходит только `assign`.
- **ПР-4.** `fields: 'all'` вместо неявного «без списка — все поля UC» (Р-А) — принято: неявное правило сломало бы действия без полей. Формулировка ФР-8 «без списка — все поля» читается как «`'all'`»; отметить в `summary.md`.
- **ПР-5.** Защита чувствительного (Р-4) — принята: «при сомнении скрыть» (D-116, D-119).

## Расхождения spec и плана с кодом

| # | Что в spec или плане | Что в коде | Как решено в брифе |
|---|---|---|---|
| Р-А | ФР-8: «без списка — все поля UC». | Действие с `uc` и без `input` — действие без полей: `complete`, `completeSelected`, `join` и др. (`ActionRun.fieldsOf`, `action-run.ts:129`). Неявное «все поля UC» сломало бы их. | Явный признак: `fields: 'all'`. Без `fields` действие остаётся как сейчас (Р-1). |
| Р-Б | ФР-8: правка поля — «подпись, тип, варианты». | Варианты — не свойство поля: `v.picklist` в схеме или `ScreenCode.choices` в коде экрана. | Отдельного ключа вариантов в правке нет: варианты — своя схема поля или код экрана (Р-3). |
| Р-В | План: «пример на форму из UC». | В `plan` `input` шире UC: приоритет, метки, срок — «учебная нагрузка» (`task-form.ts:11-13`). `create` берёт `title` из UC, но там `F.sensitive(F.string('Название задачи'))` — пример, подсказка и сообщение «Название не может быть пустым» пропали бы (~28 мест в 16 тестах). | В примере переходит только `assign` (Р-9). `create`, `plan`, `edit`, `remind`, `jumpTo` остаются на `input`. |
| Р-Г | План: `peerDependencies` `dmg-core` → `^0.13.0`. | Сейчас `^0.11.0` (`package.json:32`); README тоже отстаёт: `#v0.11.0`, «`dmg-core ^0.11.0`» (`README.md:40,46`), `dmg-ui#v0.18.0`. | Peer → `^0.13.0` и README (Р-8). |
| Р-Д | ФР-10: «потребителей три, все в u7-school». | Верно для u7-school (`stream-form.ts`, `stream-enroll.screen.ts`, `review-input.screen.ts`). В пакете `fieldHint` — 20 файлов. | В Ф2 удаляются все вхождения в пакете. |
| Р-Е | ФР-9 на примере. | Учебный модуль `dmg-core` смысла не несёт (решение Ф1, Р-9). | ФР-9 проверяют тесты с локальным UC (В-1). В примере — правка уровня экрана. |

## Границы

**Правим (репо `dmg-ui`):**
- `packages/core/src/manifest/`: `screen-def.types.ts`, `screen-def.ts`, `screen-action.ts`; новые `action-fields.ts`, `action-fields.types.ts`, `action-fields.test.ts`; `screen-def.test.ts`.
- `packages/core/src/schema/`: `field-description.ts` и тест; удалить `field-hint.ts`; комментарии в `field-layout.ts`, `field-long.ts`, `field-when.ts` и тестах `field-layout.test.ts`, `field-when.test.ts`.
- `packages/core/src/index.ts`: убрать экспорт `fieldHint` и `FIELD_HINT_KEY` (строка 193), добавить типы нового API.
- Потребители `fieldHint` в тестах и фикстурах: `packages/core/src/graph/rules/sensitive-examples.rule.test.ts`, `packages/core/src/runtime/screen-preview.test.ts`, `packages/chat-ui/src/conversation/conversation-field-texts.test.ts`, `packages/chat-ui/testing/wizard-form.fixture.ts`.
- `checks/package-manifest.test.ts` (состав экспортов, строки 67 и 99).
- `packages/example/src/platform/ui/todo/{shared/task-form.ts, shared/task-list.screen.ts, finish-tasks/task-card.screen.ts}`; `packages/example/src/frontend/todo/logic/finish-tasks/*.scode.ts` — только если типы шага `assign` потребуют правки.
- Снимки, затронутые примером («Сохраняемое поведение»).
- `package.json`: peer `dmg-core` → `^0.13.0`. Версию `0.19.0` ставит оркестратор.
- `README.md`: версии в команде установки и диапазон peer.
- `discussion.md`: DISC-UI-30.
- Документы (раздел «Документы»).

**Не трогаем:**
- Каналы `chat-ui`, `tg-bot`, `web-ui` и их код (только тесты и фикстуры из списка выше).
- `FieldInput`, `InputForm`, `ActionInput`, `ActionRun`: форма читает `action.input`, он остаётся схемой (Р-1).
- Правила графа (новых нет), `packages/gen`, `NotificationSpec.actions` (там `input` — карта полей payload, не форма).
- `LocalSpec` (локальные действия без UC).
- `dmg-core` и u7-school; `src/testing/example` ядра.
- `docs/decisions.md`: записанные решения не правим, кроме пометки «Заменено в части» у D-UI-100.

## Решения брифа

**Р-1. Форма API: ключ `fields` в спеке действия.**
- `ActionSpec.fields?: 'all' | readonly (string | ActionFieldEdit)[]`.
- `fields` допустим только вместе с `uc` и только вместо `input`; `input` вместе с `fields` — ошибка определения.
- `ScreenAction` строит `input` сам. Остальные читатели берут `action.input`, как раньше: форма, `ActionInput`, `ActionRun.fieldsOf`, `normalize()` (`toJsonSchema(this.input)`), `schemas()` (`screen-def.ts:175`), правила графа UI-14, UI-19, UI-26, UI-27, UI-39, UI-40. Нормализованная форма и граф по структуре не меняются.
- Порядок полей формы — порядок списка; при `'all'` — порядок полей входа UC.
- Действие с `uc` без `input` и без `fields` — действие без полей, как сейчас.
- Отвергнуто: вывод «все поля UC» из одного `uc` (Р-А); помощник `input: ActionFields.of(uc, …)` (вариант Б) — запасной по типам (ПР-2).

**Р-2. Проверка при определении** (бросок `Error`, как в `ScreenDef.catchesOf`). Класс `ActionFields` (зона — сборка схемы формы действия из входа UC) вызывает `ScreenAction`, ему передаётся имя экрана для текста. Проверяется:
- `fields` без `uc`;
- `fields` вместе с `input`;
- пустой список `[]`;
- повтор имени;
- имя, которого нет во входе UC (в тексте — список доступных);
- вход UC не объект полей (`variant` и т. п.);
- правка из одного `name` без прочих ключей;
- ошибка `F.meaning` бросается как есть.

Проверки типами нет: `ActionSpec` не связывает `uc` и имена. Нового правила графа нет.

**Р-3. Правка поля `ActionFieldEdit`** — объект `{ name, meaning?, schema?, show? }`:
- `meaning` — `FieldMeaningJson` ядра (`label`, `hint`, `example`): уточнение уровня экрана.
- `schema` — своя схема поля вместо поля входа UC («свой тип»). Автор пишет в ней `v.description` (UI-14 ловит пропуск).
- `show` — показ поверх поля: `fieldLong()`, `fieldLayout('row')`, `fieldWhen(…)` (тип `v.GenericMetadata`). Условное поле UC обязано быть необязательным — UI-40.
- Варианты — своя `schema` с `v.picklist` или `ScreenCode.choices`, как сейчас. Ключа `choices` нет.

**Р-4. Сборка итогового поля.** Приоритет экран → вход UC → поле сущности — слоями смысла `dmg-core`: внешний слой побеждает по ключам.
- Без `schema`: поле = поле входа UC; при `meaning` сверху `F.meaning(поле, meaning)`.
- Со `schema` (ФР-9): смысл итога = `{смысл поля UC} ← {смысл своей схемы} ← {meaning правки}`, каждый следующий главнее. Итог — `F.meaning(своя схема, слитый смысл)`; пустой слитый смысл — `F.meaning` не вызывается (ядро отвергает пустой).
- С `show`: `v.pipe(итог, ...show)`.
- **Защита чувствительного.** Поле UC с меткой `F.sensitive` или `F.secret` (`SchemaMark`), а своя `schema` без метки — ошибка определения: иначе своя схема молча снимает маску и скрытие (ПР-5). Запись в D-UI-151 и тест.
- **Типы.** `InputSchemaOf` читает только `input`. Нужен `ActionInputOf<A>`: при `fields` и `uc` — объектная схема «имя → запись входа UC», для правки со `schema` — её схема. `ScreenActions<S>` использует его вместо `InputSchemaOf`, иначе `ctx.input` в шагах кода экрана — `unknown`. Типы — отдельный файл `action-fields.types.ts`, плоские. Утверждение типа «метки `meaning` и `show` вход и выход схемы не меняют» — с причиной в комментарии. Бюджет — не глубже двух уровней условных типов; иначе вариант Б (ПР-2).

**Р-5. `FieldDescription` читает смысл через ядро (ФР-7).**
- Подпись: `FieldMeaning.label` → `v.getTitle` по слоям → `v.getDescription` → имя поля.
- Подсказка: `FieldMeaning.hint` (ключ `hint` тот же, что писал `fieldHint`: `v.metadata({ hint })` в чужих схемах читается как раньше).
- Пример: `FieldMeaning.example` → первый скаляр `v.getExamples`. Фильтр чувствительного поля (`SENSITIVE.containsSensitive`) остаётся в `FieldDescription`.
- `v.title`/`v.examples` — запасное чтение для схем без смысла (ключи строк, локальные, чужие схемы). Смысл ядра главнее `v.title`/`v.examples` в той же схеме.
- Сам `FieldDescription` добавляет только показ: вид, варианты, пределы, раскладку, условия, секрет, формат даты.

**Р-6. Удаление `fieldHint` без реэкспорта.** Удалить `field-hint.ts`, `fieldHint`, `FIELD_HINT_KEY`. Замена: смысл своей схемы — `F.meaning(схема, { hint })` (или `{ label, hint, example }` вместо тройки `v.title` + `fieldHint` + `v.examples`); смысл в `F.*` — для полей домена. Потребители — таблица в «Было → станет».

**Р-7. Правило совместимости `input` ↔ UC не вводится.** Форма из `fields` совместима по построению; для `input` вручную — запись `DISC-UI-30` (после `DISC-UI-29`, `discussion.md:7`), шапку править в том же коммите.

**Р-8. `peerDependencies`.** `dmg-core` → `^0.13.0` (`package.json:32`). `README.md` — `dmg-core#v0.13.0` в команде установки, `dmg-ui#v0.19.0`, строка про диапазоны peer, строка «Версия». `devDependencies` уже подняты (`d2b47dc`).

**Р-9. Пример (`packages/example`).**
- **Переходит только `assign`** (`task-card.screen.ts:46`, ручное `F.uuid('исполнителя')` дублирует вход UC `assignTask`): `fields: [{ name: 'assigneeId', meaning: { label: 'Исполнитель', hint: 'Кому поручить задачу' } }]`. Шаг `command` в `task-card.scode.ts` продолжает брать `taskId` из `params`.
- Остальное на `input`: `create` (Р-В), `plan` (шире UC), `edit` и `remind` (без UC), `jumpTo`, ключи строк.
- В оставшихся схемах `fieldHint` + `v.title` + `v.examples` → `F.meaning(…, { label, hint, example })`: `task-form.ts`, `task-list.screen.ts` (`jumpTo`), `task-card.screen.ts` (`remind`). Тексты не меняются; структура схем (`fieldLong`, `fieldWhen`, `fieldLayout`, `v.optional`) прежняя. Проверить, что `long`, `layout`, `when` читаются через внешнюю `F.meaning` (вложенный `pipe`).
- Меняется только `assign`: подпись в снимке страницы (`example-pages.views.test.ts.snap:68`) «Идентификатор исполнителя» → «Исполнитель», появится подсказка — ожидаемое расхождение, объяснить в отчёте построчно.
- Гайды цитируют код примера (`checks/guide-tasks.ts`): блоки `// из:` в гайдах обновляются тем же шагом.

**Р-10. Новое решение `D-UI-151`** (после `D-UI-150`). Перечень поломок и добавленного — «Было → станет». GR-UI не нужен.

**Р-11. Долг** не гасится и не создаётся.

## Шаги

1. **`dmg-test-designer` (Sonnet `high`) — red** по сценариям ниже. Файлы: `action-fields.test.ts` (новый), `screen-def.test.ts`, `field-description.test.ts`, один сценарий формы в `action-input.test.ts` или `input-form.test.ts`, `package-manifest.test.ts`. Локальные UC — `UseCaseDef.define` на `TaskArDef` из `dmg-core/testing/example` (образец — `uc-routes.test.ts`, `recipient-list.places.test.ts`). Красные по существу (нет `fields`, нет `ActionFields`), не опечатками.
2. **`dmg-ui-author` (Opus) — реализация по TDD:** `ActionFields` и типы → `ScreenAction` и `ScreenDef` (имя экрана в ошибках) → `FieldDescription` на `FieldMeaning` → удалить `fieldHint` и потребителей, `package-manifest.test.ts` → пример (Р-9) → peer, README. Гейт: `bun run check` целиком. Числа узлов и рёбер графа примера до и после — в отчёт.
3. **`dmg-ui-author` (продолжение) — документы** (раздел «Документы», ПР-1).
4. **`dmg-reviewer` (Opus `high`)** — по критериям, правилам и таблице TST-08; **`documentarian`** — сверка документов с кодом.
5. **Оркестратор** — `bun run check`, версия `0.19.0`, коммит, тег `v0.19.0`, `bun run smoke "git+file://$PWD#v0.19.0"`, push `main` и тега (разрешён; в авто-режиме — после «запушивай» Нурболата), `herald notify`.

### Сценарии red

TST-09: проверяется код пакета, а не valibot и не `dmg-core`.

*Сборка формы из входа UC (`action-fields.test.ts`)*
1. `fields: ['title', 'venue']` — форма из этих двух полей в порядке списка; `action.input.entries` — те же схемы входа UC; остальные поля UC в форму не попадают; разбор формы принимает подмножество.
2. `fields: 'all'` — все поля входа UC в его порядке.
3. Действие с `uc` без `fields` и `input` — `input` по-прежнему `undefined` (Р-А).
4. Правка `meaning` поверх поля UC: смысл экрана главнее. Приоритет трёх уровней на одном поле (смысл сущности, уточнение UC, правка экрана) — по ключам; уточнение `{ hint }` не стирает унаследованные `label` и `example`. Параметризованно.
5. Правка `schema` (свой тип): тип и проверка — от своей схемы (строка ISO вместо числа `F.timestamp`); смысл — слияние «поле UC ← своя схема ← `meaning`». ФР-9: подпись, подсказка и пример домена доходят до `FieldDescription` своей схемы; свой `meaning` и смысл своей схемы главнее домена.
6. Правка `show`: `fieldLong`, `fieldLayout`, `fieldWhen` читаются `FieldDescription` у поля UC; тип и пределы поля прежние.
7. Чувствительное поле UC и своя схема без метки — бросок; с `F.sensitive`/`F.secret` — проходит, `secret` остаётся, пример не отдаётся. `F.meaning` с `example` над чувствительным полем бросает, как у ядра.
8. Ошибки определения Р-2 — каждая своим сообщением с именем экрана и действия.
9. Типы (`tsc`): в шаге кода такого действия `ctx.input` — только выбранные поля; у правки со `schema` — тип своей схемы; поле вне списка не собирается (`@ts-expect-error`).

*Манифест и исполнитель*
10. `ScreenDef.normalize()`: `input` — JSON Schema производной формы с `title`/`hint`/`examples` из смысла; структура нормализованной формы прежняя.
11. Исполнение: вход формы проходит `ActionInput.check`; отказ — замечание по полям с текстами проверок домена; в UC без `command` уходит ровно выбранное подмножество.
12. `InputForm.of(action.input)` показывает подпись, подсказку и пример из смысла домена и правки.

*`FieldDescription` (`field-description.test.ts`)*
13. Подпись, подсказка, пример — из смысла: `F.string(…, { label, hint, example })`, `F.meaning`, слои `optional` и `nullish`.
14. Приоритеты Р-5: смысл главнее `v.title`/`v.examples`; без смысла `v.title`, `v.examples`, `description` — как раньше; `v.metadata({ hint })` читается.
15. Чувствительное поле: пример не отдаётся, подсказка остаётся.

*Состав пакета*
16. `Object.keys(await import('dmg-ui'))` без `fieldHint` и `FIELD_HINT_KEY`.

## Было → станет

| Было | Станет |
|---|---|
| `ActionSpec` (`screen-def.types.ts:66`): `label`, `description`, `hint`, `visible`, `input`, `uc`, `to`, `confirm`, `row`. | + `fields?: 'all' \| readonly (string \| ActionFieldEdit)[]`; `input` и `fields` взаимоисключающие. |
| `ScreenAction.input` — `spec.input` как есть (`screen-action.ts:41`). | Без `fields` — как есть; с `fields` — схема объекта из `ActionFields`; тип — `ActionInputOf<A>`. |
| `InputSchemaOf` (`screen-def.types.ts:158`) в `ScreenActions` и `ScreenLocals`. | `ScreenActions` — на `ActionInputOf`; `ScreenLocals` без изменений. |
| `ScreenDef`: `new ScreenAction(name, a)` (`screen-def.ts:86-89`). | Передаёт имя экрана для текстов ошибок. |
| `FieldDescription.label()` (:138) `v.getTitle` → `v.getDescription` → имя; `hint()` (:147) — `FIELD_HINT_KEY`; `example()` (:188) — первый скаляр `v.getExamples`. | Через `FieldMeaning` (Р-5); `v.title`/`v.examples` — запасное чтение. |
| `field-hint.ts`: `fieldHint`, `FIELD_HINT_KEY`; `index.ts:193`. | Удалены без реэкспорта. |
| peer `dmg-core ^0.11.0`. | `^0.13.0`. |
| Пример: `assign` с ручным `F.uuid('исполнителя')`. | `fields: [{ name: 'assigneeId', meaning }]`. |

**Потребители `fieldHint` в пакете и замена**

| Файл (упоминаний) | Замена |
|---|---|
| `schema/field-description.ts` (2) | Чтение смысла через `FieldMeaning` (Р-5). |
| `schema/field-description.test.ts` (15) | По таблице TST-08 ниже; остальное — `F.meaning(…, { hint })`. |
| `schema/field-layout.ts`, `field-long.ts`, `field-when.ts`, `field-layout.test.ts`, `field-when.test.ts` (1–2) | Комментарии «рядом с `v.title` и `fieldHint`» → «рядом со смыслом поля (`F.meaning`)»; `field-when.test.ts:52` («как у fieldHint») — без `fieldHint`. |
| `graph/rules/sensitive-examples.rule.test.ts:132` | `F.meaning(secret(), { hint: 'Только для связи' })`. |
| `runtime/screen-preview.test.ts:347` | `F.meaning(…, { hint: 'Сколько штук' })`. |
| `chat-ui/src/conversation/conversation-field-texts.test.ts` (5) | `F.meaning(…, { hint })`. |
| `chat-ui/testing/wizard-form.fixture.ts` (4) | `F.meaning(…, { hint })`. |
| `example/…/task-form.ts` (9), `task-list.screen.ts` (2), `task-card.screen.ts` (3) | `F.meaning(…, { label, hint, example })`. |
| `checks/package-manifest.test.ts` (2) | Убрать два имени. |
| Документы: `frontend-tasks-fields.md` (2), `frontend-tasks-form.md` (4), `frontend-tasks-status.md` (2), `story-screen-notification.md` (1), `decisions.md` (4) | Раздел «Документы». |

**Что сломано в `0.19.0` (для D-UI-151):**
1. Нет экспортов `fieldHint` и `FIELD_HINT_KEY`; замена — `F.meaning(схема, { hint })` или `F.*(описание, { hint })` из `dmg-core ≥ 0.13.0`.
2. `peerDependencies`: `dmg-core ^0.13.0`; потребитель поднимает `dmg-core` и `@valibot/to-json-schema ^1.8.0`.
3. Порядок чтения подписи, подсказки и примера: смысл ядра главнее `v.title`/`v.examples`; схемы только с `v.title`/`v.examples` читаются как раньше.
4. Новое поле `ActionSpec.fields`; тип `ScreenAction.input` у такого действия производный.

**Добавлено:** `ActionSpec.fields`, типы `ActionFieldsSpec` и `ActionFieldEdit` (без runtime-экспорта).

**Таблица TST-08 (`field-description.test.ts`, пересмотрен целиком)**

| Тест | Судьба | Что защищал → где покрыто |
|---|---|---|
| «fieldHint пишет метаданные под ключом FIELD_HINT_KEY» (:365) | удалить | Ключ `hint` и пустой аргумент → `dmg-core` `field-meaning.test.ts` (запись) и сценарий 14. |
| «fieldHint(%p): пустая подсказка — бросок» (:373) | удалить | Отказ пустого смысла — в `dmg-core`; в `dmg-ui` функции нет. |
| «hint — из fieldHint поля» (:379), «с обёрнутой схемы» (:385), «с самого необязательного поля» (:391) | слить в один параметризованный (сценарий 13) | Слои обёрток читает `FieldMeaning` (тесты `dmg-core`); здесь — что `FieldDescription` читает смысл через ядро. |
| Остальные с `fieldHint` (:233, :424, :466, :515) | переписать на `F.meaning` | Подсказка у секрета, у `choices`, у числа — то же поведение. |
| Без `fieldHint` | оставить | — |

Прочих удалений тестов нет.

## Сохраняемое поведение

- Все действия без `fields` — как раньше; 15 ключей строк u7-school и остальные `input` примера не меняются.
- `InputForm`, `ActionInput`, `ActionRun` (форма, ввод, готовность, итог, отправка) не меняются: читают `action.input`.
- `NormalizedAction` и свойства узла графа те же; числа узлов и рёбер графа примера прежние.
- `FieldDescription`: секрет — только `F.secret` (D-UI-135); условие, раскладка, длинный текст, разбор `v.title`/`v.examples` — как раньше.
- Снимки: меняется только страница `assign` (`example-pages.views.test.ts.snap:68`); остальные 21 совпадают, иначе — построчное объяснение.
- JSON Schema поля с `F.meaning` равна прежней от `v.title` + `v.examples` + `fieldHint` (`title`, `hint`, `examples`): `ui-graph-provider.test.ts:453` и подобные — без правок.
- Тесты состава: `checks/package-manifest.test.ts:67,99` — убрать два имени; тесты с полным списком ключей `ScreenAction`/`NormalizedAction` не должны упасть — автор проверяет `grep` по `*.test.ts`.

## Внешние зависимости

- `dmg-core` v0.13.0: `F.meaning`, `F.*(…, смысл)`, `FieldMeaning` (`new FieldMeaning(schema).toJSON()`), `FieldMeaningJson`, `SchemaMark`. Ядро не меняем.
- `@valibot/to-json-schema ^1.8.0` — в `devDependencies`.
- u7-school (Ф3, Ф4) поднимает пакет после тега и использует `fields` и правку `schema`.

## Читаемость графа

- Видно: узел действия несёт `input` как JSON Schema — теперь с `title`, `hint`, `examples` из домена; ребро `invokes` к UC то же; новых узлов и рёбер нет.
- Не видно: что форма производная от UC и какие поля вырезаны. Способ узнать — ключ `fields` в манифесте, гайд, тест.

## Открытые вопросы

Стратегических нет. В-1 и В-2 решены приёмкой (ПР-3):

- **В-1.** Смысл из домена в примере — показывают тесты на локальном UC и гайд (А); смысл в учебном модуле `dmg-core` (Б) — не в этом треке.
- **В-2.** В примере на `fields` — только `assign`; расширение требует правки доменных текстов `dmg-core`.

## Правила (ID `rules.md` пакета `dmg-ui`)

- **Графа:** UI-13, UI-14 (у своей `schema` — `description`), UI-19, UI-26, UI-27, UI-39, UI-40.
- **Проверки пакета:** `TrackReferenceScanner` (`checks/track-references.ts`) отвергает слова трека («бриф», «Ф2», «фаза N», «критерий N», `ФР-N`, `conductor/`, `u7-school`) в коде, тестах и документах — писать «у потребителя», «проект-потребитель». `channel-word-scanner` — без слов каналов в ядре.
- **Имена:** `action-fields.ts`, `action-fields.types.ts` по `checks/repo-file-names.test.ts`.
- **`dmg-core`:** DOM-12, DOM-20, CODE-02, CODE-04, TST-08, TST-09, TST-10. Класс с зоной ответственности; свободная функция — с обоснованием.

## Документы

В `dmg-ui` нет `covers:` и `docs:impact` (DISC-UI-27), список — по «Что куда писать» `docs/writing-docs.md`.

| Документ | Что обновить |
|---|---|
| `docs/decisions.md` | **D-UI-151** после D-UI-150: «Форма действия из входа UC: `fields`, смысл поля из ядра; `fieldHint` удалён». Что решено (Р-1…Р-5), *Почему*, *Отвергнуто* (неявное «все поля» от `uc`; помощник `input: ActionFields.of`; правило совместимости `input` ↔ UC; ключ вариантов; молчаливый перенос метки `sensitive`), *Что сломано в `0.19.0`*, *Цена*, *Переиграть*. D-UI-100 — «*Заменено D-UI-151 в части `fieldHint`*». |
| `docs/guides/frontend-tasks-fields.md` | Сценарий 7: смысл поля из домена (`F.*`, `F.meaning`), `fields` у действия с UC, правка экрана; блок `jumpTo` (`F.meaning`) сверить со строками примера; «Решения»: + D-UI-151. |
| `docs/guides/frontend-tasks-form.md` | Сценарий 10: блоки `REASON_SCHEMA`, `LABELS_SCHEMA`, `plan` (по строкам примера); `fieldHint` → `F.meaning`; «форма шире UC — `input`, иначе `fields`»; `assign` как правка экрана; `fieldWhen` — «рядом со смыслом поля». |
| `docs/guides/frontend-tasks-status.md` | Строки :22, :62 — смысл поля, `fields`. |
| `docs/guides/story-screen-notification.md` | §3 п. 2 (действие, `input`), блок «Подпись, подсказка, пример» (:103-113): `F.meaning`, `fields`, приоритет трёх уровней, сообщения проверок поля — в домене. |
| `agents/roles/dmg-ui-author.md` | :44 — пример даты в смысле, а не `v.examples`; `fieldHint`, если упомянут. |
| `README.md` | Команда установки, диапазон peer, версия (на релизе). |
| `discussion.md` | **DISC-UI-30** + «Последний выданный ID: DISC-UI-30». |
| `docs/reference/rules.md`, `llms.txt`, `docs/index.md`, скил `dmg-ui` | Сверить; «форма ввода выводится из схемы входа действия» дополнить «или из входа UC (`fields`)». |

**Черновик `DISC-UI-30`:**
```
### DISC-UI-30. Правило совместимости `input` действия и входа UC
- **Откуда:** решение о форме действия «из входа UC», 2026-12-06.
- **Суть:** форма из `fields` совместима с UC по построению: имена и типы берутся из входа UC. Форма, объявленная вручную (`input`), с UC не сверяется: поле вне входа UC и несовпадение типов всплывают только в `command` кода экрана или отказом UC. Хочется правила графа: поля `input` — подмножество входа UC, а различия объявлены явно.
- **Сейчас:** `input` — любая схема-объект (UI-19); связь с UC проверяют только код экрана (`command`) и UC при исполнении. Различие обязательно бывает: форма шире UC («нагрузка» экрана), поля со своим типом (строка ввода вместо момента времени).
- **Открыто:** правило графа «`input` ⊆ вход UC, расхождения — только в `fields`» и что делать с формами, которые шире UC намеренно. Цена — правило, миграция форм потребителей на `fields` и явный признак «форма шире UC»; без правила форма вручную остаётся допустимой. Триггер — первая ошибка расхождения `input` и UC в боевом коде или второй потребитель с формами вручную.
```

## Критерии приёмки

1. `bun run check` зелёный (lint, `tsc` обоих проектов, все тесты, `docs:check`); число тестов отклоняется от 7743 только по сценариям 1–16 и таблице TST-08.
2. `grep -rn "fieldHint\|FIELD_HINT_KEY\|field-hint" packages checks acceptance browser docs agents skills README.md llms.txt` пусто, кроме пометки D-UI-100 и поломки в D-UI-151.
3. `Object.keys(await import('dmg-ui'))` без `fieldHint`, `FIELD_HINT_KEY`; новых runtime-экспортов нет.
4. Сценарии 1–16 красные по существу, затем зелёные; сценарий 9 проверяет `tsc`.
5. Пример: `assign` на `fields`; `create`, `plan`, `edit`, `remind`, `jumpTo` на `input` с `F.meaning`; снимки совпадают, кроме `example-pages.views.test.ts.snap:68` (объяснено построчно); `guide-tasks` зелёный.
6. Приоритет экран → вход UC → поле сущности и ФР-9 — тесты на локальном UC; защита чувствительного — тест.
7. `peerDependencies.dmg-core` — `^0.13.0`; README и версия соответствуют.
8. D-UI-151 с «Что сломано», «Цена», «Отвергнуто», «Переиграть»; DISC-UI-30 и шапка; слов трека в пакете нет.
9. `git diff --stat` в границах; `FieldInput`, `InputForm`, `ActionInput`, `ActionRun`, каналы, правила графа и `dmg-core` без изменений.
10. Версия `0.19.0`, тег `v0.19.0`, `smoke` зелёный; push — оркестратор после ревью.

## Риски

- Типы `ActionInputOf`: сложный вывод — нечитаемые ошибки у потребителя (ПР-2).
- `long`, `layout`, `when` внутри слоя под `F.meaning`: если `v.getMetadata` внешнего слоя до них не доходит — обход слоёв, как в `FieldMeaning`; ловят сценарии 6 и 12.
- Форма из UC несёт тексты ошибок домена, а не экрана — в пакете видно только на локальных UC.
- Снимок страницы `assign` меняется; остальные — построчная страховка.
- `TrackReferenceScanner` и `channel-word-scanner` на словах в документах и комментариях.

## Сомнения и навигация (от `dmg-tech-lead`)

- `ActionFieldEdit` с тремя необязательными ключами — предложение; запасной — без `show`, `schema` как функция от поля UC. Выбран объект: манифест остаётся данными без замыканий.
- MAN-02 для nullable-поля (сомнение Ф1) касается и производных форм — проверить в Ф3 на u7-school.
- В шапке `docs/decisions.md` нет «последнего выданного ID» — номер по максимуму в файле.
- Запрет слов трека в документах пакета не описан в `process.md` — только `checks/track-references.test.ts:48`.

## Отчёты

### Автор (`dmg-ui-author`, Opus), 2026-12-06

- `bun run check` зелёный: 7780 pass (+37 = 33 сценария `action-fields.test.ts` + 4 по TST-08: −6, +10), 22 снимка, `docs:check` чист (46). Вариант Б не понадобился: `ActionInputOf` в бюджете, оба `@ts-expect-error` сценария 9 срабатывают.
- Граф примера: dialog 96 узлов / 138 рёбер, web 80 / 109 — до и после; разница только в JSON Schema `assigneeId` (`title`, `hint`). JSON Schema схем на `F.meaning` побайтно прежняя.
- Снимки: одна строка `example-pages.views.test.ts.snap:68` — «Идентификатор исполнителя: ____» → «Исполнитель: ____ — Кому поручить задачу» (`assign` на `fields`).
- Решения сверх брифа: своя `schema` чувствительного поля обязана нести ту же метку (`F.secret` ⇒ `F.secret`); форма — `v.object` даже при `strictObject` входа UC; третий аргумент конструктора `ScreenAction` (имя экрана) обязателен — в «Что сломано» D-UI-151; `ActionInputOf` экспортируется как тип; `checklist.md` примера — подпись «Исполнитель».
- Правки red-тестов: время `'2026-12-31T10:00'` (`v.isoDateTime()` без секунд); блок «исполнение» — свой мир `AppDef`/`ModuleDef` вместо `UiScene` (UC вне модулей приложения давал `SERVER_INTERNAL`); ожидания не менялись.
- `grep` критерия 2: только `docs/decisions.md` — D-UI-100 (заголовок, текст, пометка), D-UI-138/139 (записанные решения), D-UI-151.
- Сомнение: имя вне входа UC в `fields` ловится при определении экрана, не типом (связь `uc` ↔ имена глубже бюджета) — в «Цене» D-UI-151.
- Расход: 215k токенов, 108 вызовов, 11,8 мин, один круг.

### Документы (`documentarian`, Sonnet), 2026-12-06

Расхождений с кодом нет. Миноры: (1) README и D-UI-151 говорят `0.19.0`, `package.json` — `0.18.0` — закрывает релиз; (2) `story-screen-notification.md:113` советует «вымышленный» пример у `F.sensitive`, а `F.meaning` с `example` у такого поля бросает — уточнить (пример через смысл недопустим, `v.examples` ловит UI-26) — правка автору; (3) `frontend-tasks-form.md:118-124` — пример `v.title('Дни')` из фикстуры: запасное чтение, верно — оставлено.

### Ревью (`dmg-reviewer`, Opus `high`), 2026-12-06

error 0. major 2: строгая защита секрета (`F.secret` ⇒ своя `F.secret`) без теста; дубль в `field-description.test.ts:401`. minor: межслойный приоритет (смысл внутреннего слоя главнее внешнего `v.title`) не записан; последствия `v.object` (теряются `strictObject`, `rest`, проверки уровня объекта) не в «Цене»; `show` пропускает метаданные смысла в обход `F.meaning`; пробелы тестов (пример домена в свою схему, защита под обёртками, тип при `'all'`); пример с секундами; README без третьего аргумента `ScreenAction`. question: своя помеченная схема + `example` домена — тупик (`F.meaning` бросает, автору нечего убрать). Отступления автора 1–5 приняты (`checklist.md` — вынужденно). Граница доверия: пути снять маску не найдено. Расход: 151k токенов, 26 вызовов, 4,6 мин.

**Решения оркестратора по ревью:** все major и minor — автору; тупик — `example` не переносится в помеченную свою схему, ошибки `F.meaning` переоборачиваются именами экрана и действия; `show` на определении отвергает действия смысла (`title`, `description`, `examples`, `metadata` с `label`/`hint`/`example`/`title`/`examples`) — один путь записи смысла. Правки — тот же автор (Opus): граница доверия, контекст шага у него (как в Ф1; план — flash).
