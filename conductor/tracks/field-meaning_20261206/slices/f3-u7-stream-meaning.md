# Бриф среза: u7-school / Ф3 — смысл полей потока в домене, четыре формы потока на `fields`

Трек `field-meaning_20261206`, режим «Стандарт» (эталон: первый перенос смысла поля в домен, образец для Ф4 и `mentor`). Закрывает ФР-9, ФР-11, ФР-12 (поток) [spec](../spec.md). Черновик — `dmg-tech-lead` (Sonnet `high`), приёмка — оркестратор (Opus), 2026-12-06.

**Базовая линия** (`55a5852`): `bun run check` — 6291 pass; граф 512 узлов / 855 рёбер; `arch:check` без нарушений.

## Приёмка оркестратора (2026-12-06)

- Факты сверены с кодом: тексты `stream-form.ts` (Р-3), `trimmed`/`text` в `stream.state.ts:32-49`, состав `platform/ui/src/streams/shared/`.
- **В-1 → вариант А** (решено оркестратором без вопроса: ФР-3 и план требуют уточнение «пусто — убрать» во входе правки; текст для человека, переиграть — два `hint` в `edit-stream.uc.ts`). Строка «было → стало» — в `summary.md` и сводке фазы.
- **Сомнение «пример даты строкой у числа в JSON Schema»** — оставить в домене по D-119 и DOM-12; пересмотреть при первом потребителе MCP.
- **Сомнение `trimmed`/`text` в `course`, `module`, `lesson`, `step`, `user`** — вне границ; учесть при переносе форм `mentor` (заготовка следующего трека).
- Документы (раздел «Документы») — в Ф5.

## Расхождения spec и плана с кодом

| # | Что в spec или плане | Что в коде | Как решено в брифе |
|---|---|---|---|
| Р-А | План: «тексты `entries` `StreamState`»; ФР-11: «переносятся в `entries`». | Поля входов строятся не из `entries`. У `venue` и слова во входах свои обёртки в `stream/shared/stream-fields.ts`: `VenueVo` (:19), `venueChange` (:27), `enrollmentKeyInput` (:33), `enrollmentKeyChange` (:39). Пять текстов правки — локальный `text(label)` в `edit-stream.uc.ts:14`, использован на :40-44. Слово в `enrollStudent` — свой `F.sensitive(v.pipe(v.optional(v.string()), …))` (`enroll-student.uc.ts:54`). Вход правки не может взять `entries.venue` и обернуть в `nullish` (двойная обёртка). | Смысл пишется один раз там, откуда строятся и state, и входы: в `Vo` общего файла, в `trimmed` и `F.timestamp` state. Входы наследуют через `optional`/`nullish` (`FieldMeaning` читает слои обёрток). Только `EditStream` и `EnrollStudent` уточняют (Р-4). |
| Р-Б | План: «уточнения входов `CreateStream`, `EditStream`». | Создание и правка в форме UI сегодня несут одну и ту же подсказку места и слова (`stream-form.ts:38-87`). У `CreateStream` уточнений нет. | Уточняют `EditStream` (место, слово) и `EnrollStudent` (слово); `CreateStream` — без уточнений. |
| Р-В | ФР-11: «сообщения проверок … заменяют технические». | Технических сообщений полей потока два: `trimmed` даёт «Заголовок потока не может быть пустым» и «Описание потока не может быть пустым» (`stream.state.ts:10-16`, :32-33). «Место не может быть пустым» (`stream-fields.ts:23`) и «Кодовое слово не может быть пустым» (:11) уже человеческие. Формат старта «Дата и время старта: формат ДД.ММ.ГГГГ ЧЧ:ММ» (`stream-form.ts:31`) — проверка поля со своим типом (строка ISO). | В домене меняются два текста: «Название не может быть пустым» и «Описание не может быть пустым». Сообщение формата старта остаётся в UI у своей схемы. |
| Р-Г | Spec и план: «снимки превью форм совпадают» — главная страховка. | Снимки превью (`open-school-bot.preview.test.ts.snap:511-610`) — текст экранов; подпись, подсказка и пример поля туда не попадают. Подписи, подсказки и примеры форм потока не закрепляет ни один тест. Закреплены: текст замечания пустого названия (`stream-create.scode.test.ts:259-267`), имена и `initial` полей (`stream-edit.scode.test.ts:148-170`), секрет слова (`stream-enroll.scode.test.ts:290-298`), в e2e — заголовок шага «Дата и время старта» (`streams-create.e2e.test.ts:172`). | Реальная страховка — таблицы полей четырёх форм, снятые с текущего кода до правок (сценарии F1). Снимки превью остаются проверкой «не сломали экраны». |
| Р-Д | План: «`streamEnroll` через `fields`». | Форма слова — не поле входа UC: в UC слово необязательное с `F.sensitive` (`enroll-student.uc.ts:54-59`), в форме — обязательное с `F.secret`, без отвергающих проверок (D-UI-135, D-116; тест `stream-enroll.scode.test.ts:290-298`). | `fields: [{ name: 'enrollmentKey', schema: F.secret(…) }]` — свой тип, смысл из домена (ФР-9). Метка `F.secret` содержит `sensitive` — защита D-UI-151 выполнена. |
| Р-Е | ФР-11/ФР-12: тексты не меняются. | Домен ставит `nonEmpty` на `venue` и слово — в `FieldShape` формы появится `limits: { minLength: 1 }` у места и слова. | Изменение закреплено в таблицах F1 как ожидаемое (в чате не видно). |
| Р-Ж | Spec: «тексты, видимые человеку, не меняются». | ФР-3 и план требуют уточнение «пусто — убрать» для места и слова в правке; сегодня подсказка правки равна подсказке создания. | Решено Р-4; объяснено построчно в «Было → станет»; В-1 — вариант А. |

## Границы

**Правим:**
- Домен `platform/domain/src/stream/`:
  - `stream/stream.state.ts`, `stream/uc/edit-stream.uc.ts`, `student/uc/enroll-student.uc.ts`, `shared/stream-fields.ts`;
  - `stream/uc/create-stream.uc.ts` — только если импорт переименуется.
- Тесты домена: `stream/stream.input.test.ts` (усилить, не дублировать), новый `stream/stream.meaning.test.ts`. `stream.sensitive.test.ts` не правим: он остаётся зелёным.
- UI `platform/ui/src/streams/`:
  - `new-stream/stream-create.screen.ts`, `view-stream/stream-edit.screen.ts`, `enroll-in-stream/stream-enroll.screen.ts`;
  - удалить `shared/stream-form.ts`; новый файл схемы старта в `shared/` (Р-6);
  - разбор схем и тексты `description` самих экранов не меняем.
- Код `frontend/streams/logic/src/`:
  - `enroll-in-stream/stream-enroll.scode.ts` и тест (`key` → `enrollmentKey`);
  - тесты `new-stream/stream-create.scode.test.ts`, `view-stream/stream-edit.scode.test.ts` — таблицы полей (F1); `stream-create.scode.ts` и `stream-edit.scode.ts` — только если типы шагов потребуют.

**Не трогаем:**
- Отзыв (`review-input.screen.ts`, `peer-review`): Ф4, мост `F.meaning(…, { hint })` остаётся.
- Остальные модули и прочие `input` экранов потока — ключи строк (`stream-catalog.screen.ts:81`, `alumni-review.screen.ts:76`, `stream-module-pick.screen.ts:48`, `group-outsiders.screen.ts:62`) и `input` уведомлений.
- Паттерн `trimmed(label)` в `course`, `module`, `lesson`, `step`, `user`: чужие модули.
- `dmg-core`, `dmg-ui` (`node_modules`).
- Снимки превью (`open-school-bot.preview.test.ts.snap`): перезаписывать запрещено (`-u` нельзя).
- `data/` не читаем и не меняем: схемы и тексты, миграции нет. Состояние `StreamState` разбирается как раньше (Р-5).

## Решения брифа

**Р-1. Где живёт смысл (уровень сущности).**
- Смысл — один раз, как значение `v.pipe(F.meaning(v.string(), { label, hint, example? }), v.description(…), …)`: метка внутри первого элемента `pipe`, `description` снаружи на том же уровне, что сегодня (MAN-02, `FieldMeaning` читает вложенный `pipe`).
- Для полей с `transform` (`title`, `description`, `venue`) метка стоит **до** `v.transform` (иначе JSON Schema её не увидит, D-119).
- `title` и `description` — в `trimmed(label, noun, meaning)` state: `description` (разработчику) остаётся «Заголовок потока» / «Описание потока», сообщение — «{noun} не может быть пустым».
- `startDate` — вторым аргументом `F.timestamp('начала потока', { … })`.
- Пять текстов (`goal`, `result`, `rules`, `targetAudience`, `additional`) — пять `Vo` (`GoalVo` …) в `shared/stream-fields.ts` из одной непубличной фабрики. Фабрика заменяет два `text(label)` (в `stream.state.ts` и в `edit-stream.uc.ts`) — обоснование для CODE-02: общий конструктор, один владелец. Запись state: `v.pipe(v.optional(GoalVo), v.description(…))`; правка: `v.pipe(v.nullish(GoalVo), v.description('… ; null — очистить'))`.
- `VenueVo`, `EnrollmentKeyVo` получают метку смысла внутри.

**Р-2. `enrollmentKey` в state.**
- Не подменять на `EnrollmentKeyVo`: `nonEmpty` ужесточил бы чтение хранимых записей. Остаётся `F.sensitive(text(…))`; смысл — копия `F.meaning(…, new FieldMeaning(EnrollmentKeyVo).toJSON())` (приём D-119 «своя схема берёт смысл поля»), без `example` (у чувствительного поля примера нет).

**Р-3. Тексты (дословно из `stream-form.ts`; не менять).**

| Поле | label | hint | example |
|---|---|---|---|
| `title` | Название потока | Так поток увидят студенты в каталоге | Fullstack JavaScript — зима |
| `description` | Описание | О чём поток и что в нём происходит | — |
| `startDate` | Дата и время старта | Когда первое занятие — по времени школы | 05.12.2026 19:00 |
| `venue` | Место | Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока | ул. Щукина, 5 |
| `enrollmentKey` | Кодовое слово | Слово увидят менторы и организаторы школы на карточке потока. Пусто — запись без слова | — |
| `goal` | Цель | Чего достигнет студент | — |
| `result` | Результат | Что студент получит на выходе | — |
| `rules` | Правила | Как проходит обучение | — |
| `targetAudience` | Аудитория | Для кого поток | — |
| `additional` | Дополнительно | Всё, что не вошло выше | — |

- Пример даты — строкой показа (DOM-12, D-UI-146): в JSON Schema поля-числа `examples` будет строкой — допустимо по D-119.
- «на карточке потока» — слово продукта, не канала (DOM-20); формулировку не менять.

**Р-4. Уточнения входов.**
- `EditStream.venue`: `F.meaning(venueChange, { hint: 'Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока. Пусто — убрать место' })`.
- `EditStream.enrollmentKey`: `F.meaning(enrollmentKeyChange, { hint: 'Слово увидят менторы и организаторы школы на карточке потока. Пусто — убрать слово: запись станет свободной' })`. Подпись и пример наследуются; примера у слова нет.
- `EnrollStudent.enrollmentKey`: `F.meaning(<текущее F.sensitive(…)>, { label: 'Кодовое слово', hint: 'Слово выдаёт ментор потока — символ в символ' })`. Свой вход, не наследник state, поэтому `label` задаётся явно — из общей константы смысла кодового слова (одно значение, не дубль строки).
- `CreateStream` и остальные поля `EditStream` — без уточнений.

**Р-5. Что не меняется в разборе.**
- `trim` и `nonEmpty` остаются в тех же местах; `transform` по-прежнему стоит до `nonEmpty`.
- Форма из `fields` получает разбор полей UC: значение названия обрезается и проверяется до отправки, текст замечания — домена. Раньше форма не обрезала («   » доходило до UC и отказывалось там).
- `EnrollmentKeyVo` и `VenueVo` не получают новых проверок.

**Р-6. Формы (`fields`).**
- `streamCreate.create`: `fields: ['title', { name: 'startDate', schema: START_INPUT }, 'venue', 'enrollmentKey']` — порядок как сейчас.
- `streamEdit.editDescription`: `fields: ['title', 'venue', { name: 'description', show: [fieldLong()] }, { name: 'goal', show: [fieldLong()] }, …result, rules, targetAudience, additional]` — порядок как сейчас (восемь полей).
- `streamEdit.editEnrollment`: `fields: [{ name: 'startDate', schema: v.optional(START_INPUT) }, 'enrollmentKey']`.
- `streamEnroll.enterKey`: `fields: [{ name: 'enrollmentKey', schema: ENROLLMENT_KEY_INPUT }]`, где `ENROLLMENT_KEY_INPUT` — `F.secret(v.pipe(v.string(), v.description('Кодовое слово набора: домен сравнивает его строго, без обрезки пробелов и смены регистра')))`; без `v.title`, `hint` и отвергающих проверок (D-UI-135). Label и hint приходят из `EnrollStudent` (Р-4).
- `START_INPUT` — свой тип старта: `v.pipe(v.string(), v.isoTimestamp('Дата и время старта: формат ДД.ММ.ГГГГ ЧЧ:ММ'), v.description('Момент старта потока: дата и время первого занятия'))` — без `v.title`, `v.examples`, `hint`; `biome-ignore lint/plugin: DOM-12` переезжает вместе со схемой. Файл — `platform/ui/src/streams/shared/stream-start.ts`; если `NM-01` отвергнет имя — автор переименует по `scripts/ui-file-names.test.ts`.
- Ключ формы слова: `key` → `enrollmentKey` в `catches` экрана (`stream-enroll.screen.ts:77`), в `stream-enroll.scode.ts:56`, в тестах.
- `catches` `START_IN_PAST` → `startDate`: поле остаётся во входе формы.
- Ручных `v.title`/`v.examples`/`F.meaning` в `platform/ui/src/streams` после среза нет.

**Р-7. Сообщения.** Только два текста (Р-В); остальные уже человеческие. DOM-20: домен пишет по правилу (без канала, эмодзи, разметки).

**Р-8. Типы шагов.** `input` в `command` шагов — вывод `ActionInputOf` (Ф2). `input.venue`, `input.enrollmentKey` и пр. типизируются как раньше; `Date.parse(input.startDate)` остаётся (свой тип старта — строка).

## Шаги

0. **Оркестратор** — базовая линия (числа выше).
1. **`dmg-test-designer` (Sonnet `high`) — тесты**, сценарии ниже. Характеризация F1 пишется по текущему коду: строки, которые после среза должны измениться (Р-Е, Р-Ж, rename), — сразу с целевыми значениями, они красные «по существу»; остальные зелёные (страховка). Красные доменные сценарии D1–D4. Все — до реализации.
2. **`dmg-domain-author` (Opus) — домен:** `stream-fields.ts` (смысл в `Vo`, пять `Vo` текстов), `stream.state.ts` (`trimmed` с человеческим сообщением, `F.timestamp(…, смысл)`, смысл слова), `edit-stream.uc.ts` (убрать локальный `text`, уточнения Р-4), `enroll-student.uc.ts`. Гейт: `bun test platform/domain/src/stream backend/stream`, затем `bun run check`.
3. **`dmg-ui-author` (flash, по образцу брифа Ф2 и этого брифа) — формы:** `stream-start.ts`, три экрана на `fields`, удалить `stream-form.ts`, `stream-enroll.scode.ts` и тесты (`key` → `enrollmentKey`). Гейт: `bun run check`, `arch:check`, `dmg:check`, `graph`, `git diff --stat runners/u7-bot/src/ui/__snapshots__` пусто, e2e `runners/u7-bot/tests/e2e/streams-*.e2e.test.ts`.
4. **`dmg-reviewer` (Opus)** — по критериям, правилам и таблице TST-08.
5. **Оркестратор** — гейт, коммит файлов трека, ручная проверка на тестовом мире (мастер потока, правка потока, запись) — по плану.

### Сценарии red

TST-09: проверяется код проекта (тексты и состав смысла полей потока), а не valibot и не `dmg-core`.

*Домен (`dmg-test-designer`, `stream.meaning.test.ts` + усиление `stream.input.test.ts`)*
- D1. Смысл сущности: для `title`, `description`, `startDate`, `venue`, `enrollmentKey`, `goal`, `result`, `rules`, `targetAudience`, `additional` `new FieldMeaning(StreamState.entries[имя]).toJSON()` содержит `label` и `hint`; `example` — у `title`, `startDate`, `venue`, нет у `enrollmentKey`. Точные тексты здесь не закрепляются (их держит F1 через формы).
- D2. Наследование и уточнение: смысл поля `CreateStreamUcDef.input.entries[имя]` совпадает со смыслом сущности; у `EditStreamUcDef` — то же для `title`, `description`, `startDate` и пяти текстов; `venue` и `enrollmentKey` правки: `label` и `example` те же, `hint` отличается и содержит «Пусто — убрать»; `EnrollStudentUcDef.input.entries.enrollmentKey`: `label` равен сущности, `hint` — «Слово выдаёт ментор потока — символ в символ». Параметризованно.
- D3. Сообщения (усилить существующие «… — отказ» в `stream.input.test.ts`): `issues[0].message` равен «Название не может быть пустым», «Описание не может быть пустым», «Место не может быть пустым», «Кодовое слово не может быть пустым» для входов создания и правки и для `StreamState`; null у названия/описания правки — отказ без сообщения-пустоты (как сейчас).
- D4. JSON Schema на версии потребителя (`@valibot/to-json-schema ^1.8.0`, ФР-5): `toJsonSchema(CreateStreamUcDef.input).properties` — у `title` есть `title`, `hint`, `examples`; у `startDate` — `examples`; у `enrollmentKey` есть `hint` и метка `sensitive`, `examples` нет; у `EditStreamUcDef` `venue.hint` содержит «Пусто — убрать»; `EnrollStudentUcDef` `enrollmentKey.hint` — текст ввода слова.
- D5. `stream.sensitive.test.ts` остаётся зелёным без правок.

*Формы (`dmg-test-designer`, в существующих файлах `frontend/streams/logic/src/…`)*
- F1. Таблицы `FieldShape` (имя, подпись, вид, `optional`, `nullable`, подсказка, пример, `long`, `secret`, `format`, пределы) через `actionOf(screen, …).fields`. Расширяются существующие `toMatchObject` на `[{ name, initial }]` (`stream-edit.scode.test.ts:148-170`) и добавляются такие же в `stream-create.scode.test.ts` и `stream-enroll.scode.test.ts`. Не новые тесты, а усиление. Целевые значения:
  - `streamCreate.create`: `title`, `startDate`, `venue`, `enrollmentKey` с текстами Р-3; `venue` и слово — `limits.minLength 1`; `startDate` — вид `date`, формат `timestamp`.
  - `editDescription`: восемь полей в порядке Р-6; `venue` и `goal…additional` — `nullable`, `optional`; `description` и пять текстов — `long`; `venue.hint` — с «Пусто — убрать».
  - `editEnrollment`: `startDate` (optional, дата), `enrollmentKey` (nullable, optional, `hint` с «Пусто — убрать слово…»; `limits.minLength 1`).
  - `enterKey`: имя `enrollmentKey`, `secret: true`, подпись «Кодовое слово», `hint` «Слово выдаёт ментор потока — символ в символ», без пределов и примера.
  - Красными будут только строки: `limits` у места и слова, `hint` правки места и слова, имя поля слова. Остальное — зелёное сразу.
- F2. Rename: `stream-enroll.scode.test.ts` — `input: { enrollmentKey }` (`:66`), поле `enrollmentKey` (`:295`, название теста `:291`), `field: 'enrollmentKey'` (`:349`), комментарий `:28`.
- F3. Типы (`tsc` в гейте): `input.enrollmentKey` в `stream-enroll.scode.ts` — красный, пока форма на `key`.

## Было → станет

**Домен**

| Было | Станет |
|---|---|
| `trimmed(label)` — сообщение «`${label}` не может быть пустым» (`stream.state.ts:10-16`); `title: trimmed('Заголовок потока')`, `description: trimmed('Описание потока')` (:32-33). | `trimmed(label, noun, meaning)`: смысл — `F.meaning` до `transform`; сообщение «Название не может быть пустым» / «Описание не может быть пустым». |
| `startDate: F.timestamp('начала потока')` (:34). | + смысл: подпись, подсказка, пример «05.12.2026 19:00». |
| `VenueVo`, `venueChange`, `enrollmentKeyInput`, `enrollmentKeyChange` — без смысла. | `VenueVo`, `EnrollmentKeyVo` несут смысл; обёртки наследуют. |
| Тексты: `text(label)` в state и в `edit-stream.uc.ts:14` — без смысла. | Пять `Vo` текстов со смыслом; общая непубличная фабрика; `text` в двух местах удалены. |
| `enrollmentKey` state: `F.sensitive(text('Кодовое слово для зачисления'))`. | + смысл копией из `EnrollmentKeyVo` (Р-2). |
| `EditStream`: `venue: venueChange`, `enrollmentKey: enrollmentKeyChange`. | `F.meaning(…, { hint })` — «Пусто — убрать …» (Р-4). |
| `EnrollStudent.enrollmentKey: F.sensitive(…)`. | + `F.meaning(…, { label, hint })`. |

**Формы**

| Было | Станет |
|---|---|
| `stream-create.screen.ts:69-74`: `input` — 4 поля вручную. | `fields: [...]` (Р-6). |
| `stream-edit.screen.ts:82-91` — 8 полей вручную; :100-103 — 2 поля. | Два списка `fields`; описание и тексты — `show: [fieldLong()]`; старт — свой тип `START_INPUT`. |
| `stream-enroll.screen.ts:46-60`: `input` с `key: F.secret(F.meaning(v.pipe(…v.title…)))`; `catches` с `field: 'key'`. | `fields: [{ name: 'enrollmentKey', schema: ENROLLMENT_KEY_INPUT }]`; `catches` — `enrollmentKey`. |
| `shared/stream-form.ts` — 11 схем, мост `F.meaning`, ручные `v.title`, `v.examples`. | Удалён; остаётся `shared/stream-start.ts` со своим типом старта. |
| `stream-enroll.scode.ts:56`: `enrollmentKey: input.key`. | `enrollmentKey: input.enrollmentKey`. |

**Поля по уровням**

| Поле | Форма | Смысл сущности | Уточнение входа | Правка экрана |
|---|---|---|---|---|
| `title` | create; editDescription | `trimmed` state | — | имя |
| `description` | editDescription | `trimmed` state | — | `show: [fieldLong()]` |
| `startDate` | create; editEnrollment | `F.timestamp` state | — | `schema: START_INPUT` (в правке `v.optional`) |
| `venue` | create; editDescription | `VenueVo` | `EditStream`: «Пусто — убрать место» | имя |
| `enrollmentKey` | create; editEnrollment; enterKey | `EnrollmentKeyVo` / state-копия | `EditStream`: «Пусто — убрать слово…»; `EnrollStudent`: ввод слова | enterKey — `schema: F.secret(…)` |
| `goal`, `result`, `rules`, `targetAudience`, `additional` | editDescription | пять `Vo` | — | `show: [fieldLong()]` |

**Единственные видимые различия (построчно)**
1. Подсказка места в форме «Описание»: «… Увидят студенты при записи и в теме потока» → «… Увидят студенты при записи и в теме потока. Пусто — убрать место».
2. Подсказка слова в форме «Набор»: «… Пусто — запись без слова» → «… Пусто — убрать слово: запись станет свободной».
3. Пробельное название «   » теперь отвергается формой («Название не может быть пустым»), а не UC.
4. `limits.minLength: 1` у места и слова в данных формы (в чате не показывается).

## Сохраняемое поведение

- Снимки превью `streamCreate` (full, bare), `streamEdit` (enrolling, started), `streamEnroll` (8 примеров) совпадают байт в байт: `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` без `-u`, `git diff --stat` по снимкам пусто.
- Порядок полей: create — `title`, `startDate`, `venue`, `enrollmentKey`; editDescription — `title`, `venue`, `description`, `goal`, `result`, `rules`, `targetAudience`, `additional`; editEnrollment — `startDate`, `enrollmentKey`.
- Типы значений и режимы: старт — строка ISO, в UC уходит `Date.parse`; `venue` и слово — необязательные (в правке `null` очищает), слово — не секрет в create/edit, секрет в enterKey.
- Тексты замечаний формы: пустое название — «Название не может быть пустым» (`stream-create.scode.test.ts:266` остаётся зелёным); у слова тексты замечаний скрыты маской «Значение не подходит» (`SECRET_ISSUE_TEXT`).
- Отказ `START_IN_PAST` ложится на `startDate`; `TOO_MANY_ATTEMPTS` — на `enrollmentKey`.
- 15 ключей строк и навигации `input` и `input` уведомлений не меняются.
- `catches`, `exits`, `primary`, `description`, `hint` экранов и действий — как есть.
- Граф: те же 512 узлов / 855 рёбер; в JSON Schema входов появляются `title`, `hint`, `examples`; у слова — `hint` и `sensitive`, `examples` нет (UI-26 не нарушен).
- Тесты состава модуля (перечни ошибок, событий, UC) не трогаем.
- TST-08: удалений нет; слабые «— отказ» усиливаются проверкой текста; таблицы `toMatchObject` расширяются; тест «поле key — секрет» переименован без смены смысла.

## Внешние зависимости

- `dmg-core` v0.13.0: `F.meaning`, `F.*(…, смысл)`, `FieldMeaning`, `toJsonSchema`; `dmg-ui` v0.19.0: `ActionSpec.fields`, `fieldLong`. Ничего не правим.
- Новых `dependsOn` нет; чужие контракты UC по структуре не меняются.

## Открытые вопросы

- **В-1. Подсказки правки места и слова** — решено: вариант А (см. «Приёмка оркестратора»).

## Правила (ID)

- **`dmg-core`:** DOM-11, DOM-12, DOM-20, MAN-02, MAN-03, D-119, D-86, D-116, CODE-02, CODE-04, TST-05, TST-08, TST-09, TST-10.
- **`dmg-ui`:** D-UI-151, D-UI-135, D-UI-146; графа: UI-13, UI-14, UI-19, UI-26, UI-27, UI-39, UI-40.
- **Проект:** D-72, D-OS-7, NM-01, `conductor/architecture/rules.md`, `conductor/architecture/frontend.md`.

## Документы

В срез не входят; обновляет Ф5 (`documentarian`):
- `conductor/architecture/ui/controller-to-dmg-ui.md:64` — образец `streamEnroll`: `key` → `enrollmentKey`, `fields` вместо ручной схемы.
- `conductor/architecture/decisions.md:260` — строка про `F.secret(v.pipe(v.string(), v.title, fieldHint, v.description))` и `catches` `key`.
- `conductor/roadmap/dmg-ui-form.md` — сверка упоминаний ручных схем форм.
- `platform/domain/docs/stream.md`, `platform/ui/docs/` — сверка, правка не ожидается.

## Критерии приёмки

1. `bun run check` зелёный (рост числа тестов — только D1–D4, F1, без удалений), `arch:check`, `dmg:check`, `graph` — 512 узлов / 855 рёбер, нарушений нет.
2. `test ! -e platform/ui/src/streams/shared/stream-form.ts`; `grep -rn "fieldHint\|v\.title\|v\.examples\|F\.meaning" platform/ui/src/streams` пусто; `grep -rn "STREAM_[A-Z_]*_SCHEMA" platform frontend runners` пусто.
3. Поля слова `key` в `frontend/streams` нет; `catches` `TOO_MANY_ATTEMPTS` указывает `enrollmentKey`.
4. `grep -n "Заголовок потока не может\|Описание потока не может" platform/domain/src` пусто.
5. Сценарии D1–D4 и F1–F3 красные по существу до реализации, затем зелёные; `stream.sensitive.test.ts` зелёный без правок.
6. `git diff --stat runners/u7-bot/src/ui/__snapshots__` пусто; e2e потока зелёные.
7. `git diff --stat` в границах; отзыв, `dmg-core`, `dmg-ui` не тронуты.
8. Видимые различия — ровно четыре из «Было → станет».

## Риски

- JSON Schema на версии потребителя: D4 идёт на `@valibot/to-json-schema ^1.8.0` проекта.
- Вложенный `pipe` с `F.meaning` и `description` снаружи: если MAN-02 или `FieldMeaning` не прочитают внутренний слой, гейт и D1 это поймают; запасной вариант — копия смысла через `new FieldMeaning(…).toJSON()` в `F.meaning` внешнего `pipe`.
- `transform` в схемах формы: выход формы уже обрезан; `StreamAr.edit` на тех же значениях версию не растит — как раньше.
- Выкатка: незавершённый ввод слова в беседе при перезапуске прервётся фразой «Ввод прервался — начни заново.» (черновик ссылается на ключ `key`); секрет в снимок не попадает.
- Пример даты строкой на числовом поле в JSON Schema — допустимо по D-119 и DOM-12.

## Сомнения и навигация (от `dmg-tech-lead`)

- Пример даты строкой в JSON Schema числа → альтернатива: пример у поля формы; рекомендация — оставить в домене (принято).
- `trimmed`/`text` повторяется в `course`, `module`, `lesson`, `step`, `user` — вне границ; учесть при `mentor`.
- Подписи, подсказки и примеры форм потока не закреплены ни снимками превью, ни `scode`-тестами. Путь к `FieldShape` — `actionOf(screen, …).fields` (образец `stream-edit.scode.test.ts:148`). Ошибки `fields` — `node_modules/dmg-ui/packages/core/src/manifest/action-fields.ts`; D-UI-151 — `node_modules/dmg-ui/docs/decisions.md:859`; D-119 — `node_modules/dmg-core/docs/decisions.md:808`.

## Отчёты

### Тесты (`dmg-test-designer`, Sonnet `high`), 2026-12-06

55 fail по существу (D1–D4, F1–F2), 378 pass; `tsc` чист (F3 ловит `tslint` после правки экрана); удалений нет.

### Домен (`dmg-domain-author`, Opus), 2026-12-06

Один круг, 1674 pass в домене и `backend/stream`. Отступление: общая константа `ENROLLMENT_KEY_MEANING` вместо копии `new FieldMeaning(…)` (Р-2) — принято. `dmg-data-keeper`: совместимо, миграция и бэкап не нужны.

### Формы (`dmg-ui-author`, flash), 2026-12-06

Один круг, отступлений нет; check 6336 pass; граф 512/855; снимки не тронуты; `stream-start.ts` принят NM-01.

### Ревью (`dmg-reviewer`, Opus), 2026-12-06

blocker 0, major 1, minor 6, question 1. Решения оркестратора: дубли и тавтологии удалить (state — текст в `stream.state.test.ts`; D1/D2 — оставить копию смысла слова, смысл не показанных формой полей, D4); ссылку «CODE-02» у `textVo` убрать (правило о членах класса); JSDoc `ENROLLMENT_KEY_INPUT` уточнить; подсказки правки собрать из констант; видимое различие 3 — классом в `summary.md`. Сделано flash одним кругом — `e36133709`. Принято без правки: `anyOf[0]` JSON Schema правки несёт прежнюю подсказку — ограничение D-119 («подъём смысла из anyOf — нет потребителей»).
