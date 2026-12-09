# Решения Ф4 · stream/stream + малые агрегаты stream

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.

Тестов до → после (прогонов `CI=true bun test`): **401 → 201** (stream/stream: 306 → 135, 12 → 7 файлов; малые агрегаты: 95 → 66, 7 → 6 файлов). Прод-код: правка Б-13 в `stream/stream/stream.ar.ts` (удалён `hasLiveTopic`, у `TOPIC_ANNOUNCE_LEAD_MS` убран `export`).

Буквы мутаций: без цифры — `stream.ar.ts` и соседние файлы `stream/stream` (A…V); с цифрой (`G1`, `E5`, `R1`, `N3`, `S2`, `I1`, `M1`) — малые агрегаты и входы, см. раздел «Мутации».

Пути — от `platform/domain/src/stream/`. Буквы в скобках — мутации из раздела «Мутации». Строка `it.each` = значения таблицы.

| Агрегат / файл | до → после | примечание |
|---|---|---|
| `stream/stream.ar.test.ts` | 104 → 77 | в него слиты `stream.ar.student`, `stream.ar.topic` (Б-5), удалён `stream.ar.can` |
| `stream/stream.ar.can.test.ts` | 32 → файл удалён | 8 таблиц вопросов `can*`/`is*` |
| `stream/stream.ar.student.test.ts` | 15 → файл удалён (13 перенесены) | |
| `stream/stream.ar.topic.test.ts` | 20 → файл удалён (13 перенесены) | |
| `stream/stream.errors.test.ts` | 5 → файл удалён | |
| `stream/stream.input.test.ts` | 25 → 13 | |
| `stream/stream.marks.test.ts` | 11 → файл удалён | |
| `stream/stream.meaning.test.ts` | 11 → 2 | |
| `stream/stream.policy.test.ts` | 46 → 27 | |
| `stream/stream.rules.test.ts` | 11 → 6 | |
| `stream/stream.state.test.ts` | 23 → 7 | якоря целы |
| `stream/stream-topic-title.test.ts` | 3 → 3 | без правок |
| `enrollment-attempt/enrollment-attempt.ar.test.ts` | 27 → 23 | якорь цел |
| `group-participant/group-participant.ar.test.ts` | 43 → 28 | якорь цел |
| `group-participant/group-participant.errors.test.ts` | 4 → файл удалён | |
| `group-participant/group-participant.policy.test.ts` | 7 → 3 | |
| `group-review/group-review.ar.test.ts` | 3 → 3 | пустой `describe` убран, один тест усилен |
| `group-setup/group-setup.ar.test.ts` | 4 → 4 | убран круг `safeParse` |
| `stream-numerator/stream-numerator.ar.test.ts` | 7 → 5 | якоря целы |

## Удалённые и слитые

### stream (`stream/`)

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `stream.ar.test.ts`: «необязательные поля копируются» | Б-6 (слит) | `create` копирует необязательные поля | слит в «новый поток в статусе enrollment: поля input, в том числе необязательные…» (вход с шестью необязательными полями, `toEqual` всего снимка) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_ENROLLING…», строки `completed`, `archived` | Б-21 | `rejects` перехода `activate` | Def и снимок (`stream.md`, transitions); метод в обход перехода — «из active — STREAM_NOT_ENROLLING, state не меняется» (Q) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_ACTIVE», строки `completed`, `archived` | Б-21 | `rejects` `complete` | «из enrollment — STREAM_NOT_ACTIVE, state и события не меняются» (Q) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_COMPLETED», строка `enrollment` | Б-21 | `rejects` `archive` | «из active — STREAM_NOT_COMPLETED» (Q) |
| `stream.ar.test.ts`: «из archived — STREAM_ALREADY_ARCHIVED» | Б-21 | `rejects` `archive` по статусу `archived` | то же: один отказ на метод (Q); код — в Def |
| `stream.ar.test.ts`: «firstStepId: первый шаг первого урока со шагами» | Б-1 внутри Ar | первый шаг первого непустого урока | «firstStepId: пустые уроки пропускаются…» берёт тот же `STEP_1` из первого непустого урока и ещё роняет мутацию «не пропускать пустые» (M) |
| `stream.ar.test.ts`: «firstStepId: пустой снимок или уроки без шагов», утверждение `contentSnapshot: []` | Б-12 / Б-16 | пустой снимок → `undefined` | та же ветка «ничего не найдено» — второе утверждение «уроки без шагов» (оставлено как «firstStepId: уроки без шагов — undefined») |
| `stream.ar.test.ts`: «canSyncContent (F-80)», строки `enrollment`, `active`, `completed`, `archived` | Б-21 (самописный перечень, не `from`) | список статусов `SYNCABLE_STATUSES` | таблица статусов один раз у мутирующего метода: «replaceContent … из %s» (`enrollment`, `active`; E) и «из %s — STREAM_CONTENT_NOT_SYNCABLE» (`completed`, `archived`; E'); потребитель — `stream-content-sync.dcs.test.ts`: «18: поток %s — mode refused…» |
| `stream.ar.test.ts`: «replaceContent: статус и остальные поля не меняются» | Б-1 | остальные поля при замене снимка | «из %s: пишет снимок…» — `toEqual` всего снимка со статусом `status` |
| `stream.ar.test.ts`: «правка не публикует событий: потребителя нет» | Б-9 (отдельный `it`) | `edit` без событий | слит строкой `pullEvents() = []` в «название: changed, … событий нет» |
| `stream.ar.test.ts`: «пустая правка — unchanged» (enrollment) | Б-6 | ранний выход `touched.length === 0` | «ничего не прислано — unchanged: незачем отказывать пустой правке» (archived: проверяет и порядок — выход раньше отказа архива) |
| `stream.ar.test.ts`: «очистка слова не трогает остальные необязательные поля» | Б-15 (соседнее поле) | `delete` не задевает другие поля | слит в таблицу «null очищает необязательное поле %s…»: `toStrictEqual` всего снимка без поля (ключ `undefined` тоже ловится) |
| `stream.ar.test.ts`: «слово после правки принимает только новое (acceptsEnrollmentKey)» | Б-1 | цепочка `edit` → `acceptsEnrollmentKey` | запись слова — «замена слова сдвигает момент», «все поля сразу»; сверка — таблица `acceptsEnrollmentKey` |
| `stream.ar.test.ts`: «у потока без слова момента нет» | Б-11 | однострочный геттер `enrollmentKeyChangedAt()` | утверждение есть в «правка других полей момент не ставит и не сдвигает» и «null у поля, которого нет» |
| `stream.ar.test.ts`: «установка слова ставит момент правки» | Б-1 | `writeField` ставит `enrollmentKeyChangedAt` | «все поля сразу…» (`enrollmentKeyChangedAt: T1` в `toEqual`; G) |
| `stream.ar.test.ts`: «снятие слова тоже ставит момент» | Б-1 (слит) | снятие слова ставит момент | строка `enrollmentKey` таблицы null: `enrollmentKeyChangedAt: T1` в `toStrictEqual` (G) |
| `stream.ar.test.ts`: «то же слово (unchanged) момент не трогает» | Б-1 | ветка `unchanged` не пишет | «те же значения — unchanged…» (`toEqual` снимка — лишний ключ момента роняет) (F) |
| `stream.ar.test.ts`: «очистка слова, которого нет — unchanged, момента нет» | Б-1 | `null` у отсутствующего слова | «null у поля, которого нет — unchanged» (`goal` и `enrollmentKey`, плюс `enrollmentKeyChangedAt() = undefined`) |
| `stream.ar.test.ts`: «active: смена слова ставит момент правки», «active: снятие слова ставит момент правки», «active: то же слово момент не трогает» | Б-6 | запись слова в `active` | `writeField` статус не читает; статусы слова — «смена слова — changed, слово новое» (active, C), «completed: слово — …KEY_CLOSED» (D) |
| `stream.ar.test.ts`: «completed: отказ по слову момент не ставит» | Б-6 | отказ не пишет | часть «состояние не меняется» одного отказа «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED…» |
| `stream.ar.test.ts`: «запись без поля (старые данные) читается: момента нет, без миграции (D-36)» | Б-10 | `'enrollmentKeyChangedAt' in record` — проверка фикстуры, затем геттер | не может упасть: тест утверждал отсутствие ключа в собственной фикстуре |
| `stream.ar.test.ts`: `acceptsEnrollmentKey`, строки «пустая строка», «пробел в начале», «другое слово» | Б-6 | сверка `===` | остались «слово не введено», «другой регистр» (L: `toLowerCase`), «пробел в конце» (L: `trim`) |
| `stream.ar.test.ts`: «статус %s» × (`active`, `completed`): `%s — можно` × 5 полей (10 прогонов) | Б-6 / Б-21 | `isDescriptionEditable` (всё, кроме `archived`); запись поля от статуса не зависит | «completed: текст — можно» (B, B-обратная) |
| `stream.ar.test.ts`: «дата старта — LOCKED» для `completed` | Б-21 | `isStartEditable` = `from` `activate` | строка `active` (A) |
| `stream.ar.test.ts`: «те же дата и слово», «текст вместе с прежними датой и словом», «текст вместе с новой датой — отказ целиком» для `completed` | Б-6 | порядок фильтра `changed` и замков | те же тесты для `active` (F, A) |
| `stream.ar.test.ts`: active «очистка слова — changed», «текст вместе со сменой слова — оба записаны», «слово вместе с новой датой — отказ по дате целиком» | Б-6 / Б-1 | запись в `active` | null-таблица; «все поля сразу»; «текст вместе с новой датой — отказ целиком» (тот же `return err` до `change`) |
| `stream.ar.test.ts`: completed `%s — KEY_CLOSED`, строка «очистка слова»; «текст вместе со сменой слова — отказ целиком» | Б-6 | гард слова | «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED…» (D); атомарность — тест даты |
| `stream.ar.test.ts`: «место: null после старта убирает ключ» | Б-1 (слит) | `delete draft.venue` | строка `venue` в null-таблице (+ `venue` в «все поля сразу») |
| `stream.ar.test.ts`: archived `%s — STREAM_ARCHIVED_READONLY`, строки «цель», «аудитория», «описание», «место», «очистка слова» | Б-21 / Б-6 | гард `!isDescriptionEditable` | остались строки «название», «дата старта» (порядок перед LOCKED), «кодовое слово» (порядок перед CLOSED) (B) |
| `stream.ar.can.test.ts`: `canActivate`, `canComplete`, `canArchive` — 12 строк | Б-21 | `from` переходов | Def и снимок; потребитель — `backend/stream/src/stream/uc/get-stream.uc.ts:71–75`; метод в обход перехода — Q |
| `stream.ar.can.test.ts`: `isEnrolling` — 4 строки | Б-21 / Б-2 | `= canActivate()` | потребители: `isStartEditable` — «дата старта — LOCKED» (A); `stream-content-sync.dcs.ts:59` — `stream-content-sync.dcs.test.ts` (мутация R: 3 теста `edit` + 5 тестов DCS) |
| `stream.ar.can.test.ts`: `isRunning` — 4 строки | Б-2 / Б-21 | `status === 'active'` | потребитель `student.rules.ts:54` — `student/student.rules.test.ts`: «поток идёт (active) — ok», «поток в наборе (enrollment) — STUDENT_RETURN_CLOSED» (S: падают оба) |
| `stream.ar.can.test.ts`: `isDescriptionEditable`, `isStartEditable`, `isEnrollmentKeyEditable` — 12 строк | Б-1 (страж `edit`) | замки правки по статусу | полная таблица у мутирующего метода: `edit` — enrollment (все поля), active (слово `changed`, дата LOCKED), completed (текст `changed`, слово CLOSED), archived (READONLY) (A, B, C, D) |
| `stream.ar.student.test.ts`: `stepPlace` «пустой снимок — undefined» | Б-12 | `index === -1` | «шага нет в снимке — undefined (не исключение)» |
| `stream.ar.student.test.ts`: `stepsAfter` «последний шаг потока — пусто» | Б-12 | `slice` за концом | нет своей ветки; «шага нет в снимке — пусто» — ветка `-1` |
| `stream.ar.student.test.ts`: `stepsAfter`, второе утверждение `stepsAfter(S3)` | Б-6 | тот же обход | первое утверждение в том же `it` |
| `stream.ar.topic.test.ts`: «hasLiveTopic / topicHandle…» | Б-13 / Б-11 | `hasLiveTopic()` — **нет вызова вне тестов** (`grep` по репо); `topicHandle()` — `topic?.handle` | `hasLiveTopic` удалён из `stream.ar.ts` вместе с тестом (Б-13); `topicHandle` — через `topicPlace()` («topicPlace: место темы…») |
| `stream.ar.topic.test.ts`: «удалённая тема: isTopicRemoved, живой темы и handle нет», «isTopicRemoved: живая тема и поток без темы — false» | Б-11 | однострочный геттер `topicRemovedAt !== undefined` | состояние — снимки «markTopicRemoved» (`topicRemovedAt = at`), «releaseTopic» (`'topicRemovedAt' in state` = false) |
| `stream.ar.topic.test.ts`: `hasLiveTopic()` и `isTopicRemoved()` строками в «releaseTopic» и «markTopicRemoved» | Б-11 | дубль снимка | снимок состояния в тех же `it` |
| `stream.ar.topic.test.ts`: «topicPlace», третье утверждение (`topicRemovedAt`) | Б-6 | `topic === undefined` | второе утверждение в «topicPlace…» после правки: `topicRemovedAt` без темы |
| `stream.ar.topic.test.ts`: «TOPIC_ANNOUNCE_LEAD_MS — двое суток» | Б-11 | константа ↔ тот же литерал | окно теперь строится литералом `2 * 24 * 60 * 60 * 1000`, а не константой: «isTopicAnnounceDue: окно…» и «announceTopicRemoval в окне…» ловят правку константы (I) — раньше `OPENS` брал её же и мутация проходила |
| `stream.ar.topic.test.ts`: «isTopicAnnounceDue: срока нет, темы нет, уже напомнили», утверждение «темы нет» | Б-6 | `topic?.removeAt === undefined` | «срока нет» — та же ветка `?.` |
| `stream.ar.topic.test.ts`: «announceTopicRemoval вне окна или повтор», утверждение «повтор» | Б-1 / Б-16 | ветка `announcedAt` | `isTopicAnnounceDue` — «срока нет или уже напомнили — нет» |
| `stream.ar.topic.test.ts`: «view — тема наружу не отдаётся» (2), «view: момент напоминания наружу не отдаётся» | Б-1 (слиты) | `view()` без `topic`, `topicRemovedAt` | один `it` «внутреннее наружу не отдаётся…» в `stream.ar.test.ts` (H); `topic` убирается целиком — `announcedAt` и `handle` отдельно утверждать нечего |
| `stream.errors.test.ts`: «%s: вид %s, текст дословно» × 5 | Б-11 | `kind` и `label` ошибок | `docs/state/open-school/stream/errors.md` (вид и текст), `rejects` Def; `payload` `STUDENTS_IN_PROGRESS` — «в списке — все незавершённые…» (`stream.rules.test.ts`) |
| `stream.marks.test.ts`: «помечено: state: enrollmentKey», «enrollStudent/createStream/editStream: вход enrollmentKey», «getStreamEnrollmentKey: выход enrollmentKey» | В-1 (снимок) | метка `sensitive` | колонка «Метка» = «чувствительное» в `stream.md`, `createStream.md`, `editStream.md`, `enrollStudent.md`, `getStreamEnrollmentKey.md` |
| `stream.marks.test.ts`: «не помечено: state: topic», «listStreamTopicPlaces: выход topic» | Б-15 | «поле не помечено» | открытость по умолчанию (D-124) |
| `stream.marks.test.ts`: «служебное: topic.announcedAt», «enrollmentKeyChangedAt» | В-1 (снимок) | `F.service` | `stream.md`: «Служебные поля» → `enrollmentKeyChangedAt`; `topic`: «внутри: служебное» (частично — см. «Дыра снимка») |
| `stream.marks.test.ts`: «не служебное: topic.removeAt», «topicRemovedAt» | Б-15 | отсутствие метки | некролог: отсутствие метки — не требование |
| `stream.meaning.test.ts`: «кодовое слово: смысл как у сущности, подпись есть» | Б-11 / Б-20 | вход берёт `ENROLLMENT_KEY_MEANING`, как и state | константа ↔ та же константа; тексты — `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts` («Кодовое слово», подсказка), `…/view-stream/stream-edit.scode.test.ts` |
| `stream.meaning.test.ts`: «%s: есть подпись и подсказка», строки `result`, `rules`, `targetAudience`, `additional` | Б-6 | `textVo` | `textVo` один на все пять — оставлена строка `goal` (M); `description` — отдельный `trimmed` (M) |
| `stream.meaning.test.ts`: «createStream: название — подпись, подсказка и пример; старт — пример», «кодовое слово — подсказка и метка sensitive, примера нет», «editStream: подсказка места — с «Пусто — убрать»», «enrollStudent: подсказка слова…» | Б-20 / Б-9 | смысл в JSON Schema | тексты (подпись, подсказка, пример) — `stream-create.scode.test.ts` («Создать поток»: четыре поля…), `stream-edit.scode.test.ts` (место), `stream-enroll.scode.test.ts`; `sensitive` — снимок; перенос смысла в JSON Schema — `toJsonSchema` фреймворка (MAN-03) |
| `stream.input.test.ts`: «момент старта принимается, место и слово необязательны» | Б-8 | приём валидного входа | схема платформы |
| `stream.input.test.ts`: «поля темы из входа убраны» | Б-7 / Б-15 | `CreateStreamUcDef.input.entries` без `topic` | объявление Def; тип `CreateStream` — «completedAt, topic и topicRemovedAt во входе — ошибка типа» |
| `stream.input.test.ts`: «старт: %s — отказ схемы» (create) × 3, «без старта — отказ» | Б-8 | `F.timestamp`, обязательность | платформа / тип |
| `stream.input.test.ts`: «пустое %s — отказ с человеческим текстом», строки `название`, `описание` (create) | Б-20 | `nonEmpty` из `StreamState` | схема — `entries.title/description` из state: «отклоняет пустой заголовок», «пустое описание» (`stream.state.test.ts`) |
| `stream.input.test.ts`: «одни streamId: все поля необязательны», «все десять полей и версия принимаются» | Б-8 | приём валидного входа | схема платформы / `v.optional` |
| `stream.input.test.ts`: «%s: пустое и из пробелов — отказ с текстом пустоты, null — отказ без него» (title, description) | Б-20 + Б-16 | текст пустоты (дубль state); `null` | текст — `stream.state.test.ts`; `null` — переписан (ниже) |
| `stream.input.test.ts`: «название обрезается по краям» | Б-20 | `trim` из state | «заголовок и описание обрезаются по краям» (`stream.state.test.ts`) |
| `stream.input.test.ts`: «старт: строка дня» (edit) | Б-8 | `F.timestamp` | платформа; `null` — «startDate: null — отказ» |
| `stream.state.test.ts`: «принимает все необязательные поля», «принимает без enrollmentKey — ключа в результате нет», «принимает статус %s» × 4, «старая запись без полей темы…», «принимает тему без срока» | Б-8 / Б-15 | приём валидной записи, «ключа нет» | типы и `v.optional`, `picklist` — снимок |
| `stream.state.test.ts`: «отклоняет тему без handle» | Б-8 → переписан | обязательность `handle` | переписан на пустой `handle` (`nonEmpty` — своя схема), см. «Переписанные» |
| `stream.state.test.ts`: «отклоняет неизвестный статус», «отклоняет запись без обязательного поля %s» × 7 | Б-8 | `picklist`, обязательность | платформа / снимок (`Обязательное`) |
| `stream.rules.test.ts`: «все студенты в конечном статусе — ok» | Б-6 | ветка «нет незавершённых» | «решает признак settled, а не название статуса» (V: ветка `ok` с `settled = true`) |
| `stream.rules.test.ts`: «active блокирует: … со списком { userId, status }», «enrolled блокирует (дыра)», «ждущая заявка блокирует» | Б-6 | перенос `status` в `payload` | «в списке — все незавершённые, в порядке фактов…» (`enrolled`, `active`; V2); `requested` — `backend/stream/src/stream/uc/stream-students.uc.test.ts:131` (там `status` — вход) |
| `stream.rules.test.ts`: «отклонённая заявка не блокирует» | Б-6 | `declined` ≙ `settled = true` | правило читает только `settled`; сопоставление «заявка отклонена → settled» — у `StudentAr` (не здесь) |
| `stream.policy.test.ts`: `canCreate` «организатор школы без менторства — denied» | Б-6 | `isSchoolMentor` | «роль MENTOR вне списка школы — denied» |
| `stream.policy.test.ts`: `canManage` «ментор потока в статусе %s» × 4 | Б-6 | право от статуса не зависит | «ментор потока без роли MENTOR (по uuid) — allowed» (U) |
| `stream.policy.test.ts`: `canDecideRequests` «чужой ментор — denied» | Б-6 | одна ветка `isStreamMentor` | «админ, не ментор потока — denied» (U3) |
| `stream.policy.test.ts`: `canEdit` «ментор потока — allowed: от статуса право не зависит», «обычный пользователь — denied», «роль MENTOR записи без списка школы и не ментор потока — denied» | Б-6 | ветка «ментор» / «не из трёх» | «ментор потока без роли MENTOR (по uuid)», «чужой ментор школы, не организатор — denied» (U4) |
| `stream.policy.test.ts`: `canReadContent` «участник потока со статусом %s — allowed (любой исход)» × 5 | Б-1 | `StudentAr.isMember()` | `student/student.ar.test.ts`: «isMember: ушедший — участник потока», таблица «requested/declined… не участник»; в Policy — «студент этого потока» и «заявка в этот поток — denied» (U5) |
| `stream.policy.test.ts`: `canReadContent` «запись %s этого потока — denied» — строка `declined` | Б-6 | `isMember` | строка `requested` (переименована) |
| `stream.policy.test.ts`: `canReadContent` «ментор потока при записи-заявке в контексте — allowed» | Б-6 | `anyOf` по ментору при чужой записи | «ментор потока без роли и списка школы (по uuid) — allowed» |
| `stream.policy.test.ts`: `canReadStep` «студент со статусом %s: пройденный — allowed, не выданный — denied» × 3 | Б-1 | `isMember` по исходам | `student.ar.test.ts` (`MEMBER_STATUSES`); в Policy — «студент: шаг не выдан — denied», completed/issued |
| `group-participant.errors.test.ts`: «%s: вид %s, текст дословно» × 3, «NOT_FOUND: not_found, в payload — participantId» | Б-11 | `kind`/`label`/`payload` | `docs/state/open-school/stream/errors.md` (вид, текст) |

### enrollment-attempt

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| «uuid берётся из входа, а не вычисляется из пары» | Б-1 / круг `snapshot` | `uuid` из входа; `safeParse` снимка | якорь «пустая запись пары…» (`uuid: ATTEMPT` из входа в `toEqual`); id выводит прикладной слой (`backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts`) |
| «неудач в серии %d…», строка `[2, 1]` | Б-6 | `LIMIT - counted` | строка «неудача в серии одна — осталось две» (арифметика); значение `2 → 1` — «серия гаснет», «смена слова в момент последней неудачи» |
| «в момент lockedUntil и позже», утверждения при `WINDOW + MINUTE` | Б-6 | свободно позже срока | граница `WINDOW` в том же `it` |
| «паузы короче окна серию не рвут: 0, 10 и 20 минут» | Б-1 | цепочка записей | «третья серии…» (`failed(2)` + `at`), «за миллисекунду до конца окна…» (E1); состояние между записями — `toMatchObject` каждой |
| «после верного слова новая неудача — первая серии» | Б-1 | сброс серии | «исход accepted; были неудачи — счёт 0, момента и блокировки нет…» (E5, E6) |

### group-participant

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `requestJoin`: «после одобрения по основанию, которого уже нет: заново pending и joinRequested» | Б-6 | перезапись `request` не-ждущей заявки | «после отклонения новая заявка перезаписывает прежнюю…»: `request` целиком перезаписан, `decidedAt` и `by` не остаются |
| `requestJoin`: `expect(ar.isAdmittedByOrganizer()).toBe(true)` | Б-1 | дубль `by: 'organizer'` в `toStrictEqual` | то же `it`, снимок |
| `requestJoin`: «вход в обход заявка не трогает» | Б-15 (слит) | `requestJoin` не стирает `outsider` | слит в «основания нет: заявка pending…, вход в обход не тронут» (`restore({ outsider: LISTED })`, `toStrictEqual`; G14) |
| `noteJoined`: «заявка при входе не меняется — ни отклонённая, ни ждущая» | Б-15 (слит) | `noteJoined` не стирает `request` | слит в «основания нет: вход в обход…, заявка не тронута» (`request: PENDING`; G15) и «основание появилось у исключённого… заявка не тронута» (`DECLINED`) |
| `noteJoined`: «основание появилось…», строка `в списке` | Б-6 | ветка `outsider === undefined` | строка `исключён` (она же ловит `!isOutsider()`; G8) |
| `approve`: «%s — REQUEST_NOT_PENDING», строка «заявка одобрена по основанию» | Б-6 | `by` гард не читает | строка «заявка уже одобрена» (organizer) |
| `exclude`: `expect(error.kind).toBe('conflict')` | Б-11 | `kind` Def | снимок `errors.md` |
| `noteLeft`: «вышел из группы (%s)», строка `в списке` | Б-6 | ветка `outsider === undefined` | строка `исключён` (G12) |
| `noteLeft`: «заявку выход не трогает» | Б-15 (слит) | `noteLeft` не стирает `request` | слит в «вышел из группы (исключён)…, заявка не тронута» (G13) |
| «вопросы»: `isAdmittedByOrganizer` × 5 строк | Б-2 | `status === 'approved' && by === 'organizer'` | потребитель `requestJoin` (поле `by`): «принятый организатором подал заявку снова…» (G2), «вышел и подал заявку снова при основании…» (G3, G4), «основание есть: заявка сразу approved/basis» (G3); строка `status` — эквивалентная мутация (у `pending` и `declined` нет `by`, G5) |
| «вопросы»: `isOutsider` × 3 строки | Б-2 | `outsider && !excludedAt` | потребитель `noteJoined`: «уже в списке и не исключён…» (G7), «исключён и вошёл снова…» (G6) |
| `group-participant.policy.test.ts`: «организатор и ментор школы одновременно — allowed» | Б-6 | `anyOf` | «организатор школы по списку — allowed» |
| `group-participant.policy.test.ts`: «%s — denied», строки «студент (роль GUEST)», «роль MENTOR вне списка школы», «автор курсов» | Б-6 | одна ветка «не организатор и не админ» | строка «ментор школы — denied» (G16) |

### stream-numerator

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `nextNumber`: «вопрос ничего не меняет: снимок и версия прежние» | Б-15 | CQS: вопрос не пишет | `issue` — «первая выдача…» и «подряд: 10, 11, 12…» (N1, N3); мутация «вопрос пишет `lastNumber`» неправдоподобна: `state` вопроса доступен только на чтение |
| `issue`: утверждение `pullEvents() = []` | Б-9 | событий нет | `events: {}` в Def — тип запрещает |
| «StreamNumeratorAr.restore: запись с lastNumber: снимок тот же, версия прежняя» | Б-11 (круг) | `restore → snapshot` | якорь «записи без lastNumber…», «есть lastNumber…» |

### group-review и group-setup

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `group-review`: `describe('GroupReviewAr.restore и lastRequestedAt', () => {})` | мёртвый | пустой блок | — |
| `group-review`: `lastRequestedAt()` в двух тестах | Б-11 | однострочный геттер | `toStrictEqual` снимка с `requestedAt` |
| `group-setup`: `v.safeParse(GroupSetupArDef.state, …)` в «новая запись» | Б-8 / круг | снимок проходит схему | снимок `toStrictEqual` (якорей у `group-setup` нет) |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `stream.ar.test.ts`: «новый поток в статусе enrollment…» | вход без необязательных → вход с шестью необязательными | слит «необязательные поля копируются» |
| `stream.ar.test.ts`: «название: changed…» | + `pullEvents() = []` | слит «правка не публикует событий» |
| `stream.ar.test.ts`: «все поля сразу» | семь текстов → восемь (+ `venue`) | `venue` как значение раньше не записывался нигде (только `null`) |
| `stream.ar.test.ts`: «null очищает необязательное поле %s» | 6 полей, `field in snapshot` → 7 полей (+ `venue`), `toStrictEqual` всего снимка, у `enrollmentKey` — `enrollmentKeyChangedAt: T1` | слиты «очистка слова не трогает…», «снятие слова ставит момент», «место: null»; `toEqual` пропускал бы `undefined`-ключ |
| `stream.ar.test.ts`: `view` | три `it` про внутренние поля → один «внутреннее наружу не отдаётся…» (момент слова, `topic`, `topicRemovedAt`, `completedAt` отдаётся) | слит из `stream.ar.topic` |
| `stream.ar.test.ts`: «isTopicAnnounceDue: окно» | `OPENS = REMOVE_AT − TOPIC_ANNOUNCE_LEAD_MS` → литерал двух суток | тест брал значение из той же константы: мутация «сутки вместо двух» проходила; теперь падает (I) |
| `stream.ar.test.ts`: «invariant статус × поле» | `describe.each(['active','completed'])` × 5 полей → по одному тесту на ветку гарда (см. удалённые) | Б-21 / Б-6 |
| `stream.ar.test.ts`: `expect(error.kind)` | убран везде | литерал Def (урок 7) |
| `stream.input.test.ts`: «title/description: пустое…, null» | пустота и `null` → только `null` («%s: null — отказ (очищаются только необязательные поля)»; + `startDate`) | текст пустоты — у state; слабое `.not.toBe(message)` заменено на `success = false` (Б-16) |
| `stream.input.test.ts`: «пустое %s — отказ…» | три строки → одно «пустое кодовое слово — отказ с человеческим текстом» | `title`/`description` — state |
| `stream.state.test.ts`: `it.each<Row>` из 19 строк | → отдельные `it`; якорные имена сохранены | Б-8 / Б-15 |
| `stream.state.test.ts`: «отклоняет тему без handle» | `topic: { removeAt }` → `topic: { handle: '' }` + текст «Ссылка на тему не может быть пустой» | обязательность — платформа; `nonEmpty` с текстом — своя схема (T) |
| `stream.meaning.test.ts` | 6 `it` с `toJsonSchema` и `FieldMeaning` → один `it.each` из двух строк (`description`, `goal`) | `.not.toBe('')` убран: пустой `hint` фреймворк не допускает (`F.meaning` падает при загрузке модуля) — утверждение не могло упасть |
| `stream.rules.test.ts`: `expect(error.kind).toBe('validation')` | убран | урок 7 |
| `stream.policy.test.ts`: `denyMessage` литералом | → `toMatchObject({ allowed: false, rule: 'canReadContent' })` | текст отказа — `denyMessage` Def, не формирует правило (урок 7) |
| `group-review.ar.test.ts`: «есть кого спросить» | старт без метки, `at = T1` → старт с `requestedAt: T1`, `at = T2` | мутация `requestedAt ??= at` проходила (R1) |
| `group-participant.ar.test.ts`: «основания нет…» (requestJoin, noteJoined), «основание появилось у исключённого», «вышел из группы» | фикстура с соседним полем (`outsider: LISTED` / `request: PENDING` / `DECLINED`), `toStrictEqual` всего снимка | слиты «не трогает»-тесты |
| `group-participant.ar.test.ts`: `expect(error.kind)` | убран | урок 7 |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `stream/stream/stream.ar.test.ts`: «из active — STREAM_NOT_ENROLLING, state не меняется», «из enrollment — STREAM_NOT_ACTIVE, state и события не меняются», «из active — STREAM_NOT_COMPLETED» | Б-21: строки таблиц `rejects` Def `activate`/`complete`/`archive`; перенесены `can*` из `stream.ar.can.test.ts` |
| `stream/stream/stream.ar.test.ts`: «дата старта — STREAM_ENROLLMENT_FIELDS_LOCKED, состояние не меняется», «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED, состояние не меняется», «completed: текст — можно», «смена слова — changed, слово новое» (active), «название — STREAM_ARCHIVED_READONLY» (it.each: название, дата старта, кодовое слово) | замки `edit`; вместо таблиц `isStartEditable`, `isEnrollmentKeyEditable`, `isDescriptionEditable` |
| `stream/stream/stream.ar.test.ts`: «из %s: пишет снимок…» (`enrollment`, `active`), «из %s — STREAM_CONTENT_NOT_SYNCABLE» (`completed`, `archived`) | вместо `canSyncContent` |
| `stream/stream/stream.ar.test.ts`: «null очищает необязательное поле %s…», «все поля сразу…» | момент смены слова, `venue` |
| `stream/stream/stream.ar.test.ts`: «isTopicAnnounceDue: окно…», «announceTopicRemoval в окне…» | двое суток (значение константы) |
| `stream/stream/stream.state.test.ts`: «принимает завершение и тему со сроком удаления», «принимает момент удаления темы вместо самой темы» | якоря Ф3 `stream.json-repo`: имена без изменений |
| `stream/stream/stream.state.test.ts`: «отклоняет пустой заголовок с текстом…», «заголовок и описание обрезаются по краям» | `stream.input.test.ts`: пустота и `trim` названия/описания входа |
| `stream/student/student.rules.test.ts`: «поток идёт (active) — ok», «поток в наборе (enrollment) — STUDENT_RETURN_CLOSED» | `isRunning` (вне границ, не менял) |
| `stream/stream-content-sync.dcs.test.ts`: «6: поток в наборе — mode replace…», «18: поток %s — mode refused…» | `isEnrolling`, `canSyncContent` (вне границ, не менял) |
| `stream/group-participant/group-participant.ar.test.ts`: «принятый организатором подал заявку снова…», «вышел и подал заявку снова при основании…», «уже в списке и не исключён…», «исключён и вошёл снова…» | вопросы `isAdmittedByOrganizer`, `isOutsider` |

## Мутации

Мутировал только прод-файл своего каталога, по одной, откат сразу (`git diff --stat` после — `stream.ar.ts` только правка Б-13). Колонка — `it` после правки. «До» отдельно не прогонял: удалённые `it` защищали тот же код, а в «где покрыто» стоит буква мутации, которую роняет оставленный `it`.

| Буква | Мутация | `it` после |
|---|---|---|
| A | `isStartEditable` → `true` | «дата старта — LOCKED» (active), «текст вместе с новой датой — отказ целиком» |
| B | `isDescriptionEditable` → `true` | archived: «название», «дата старта», «кодовое слово», «прежнее слово» |
| C | `isEnrollmentKeyEditable` без `active` | «смена слова — changed, слово новое» |
| D | `isEnrollmentKeyEditable` → `true` | «completed: слово — KEY_CLOSED» |
| E / E' | `SYNCABLE_STATUSES` без `enrollment` / с `completed` | «из enrollment: пишет снимок…» / «из completed — NOT_SYNCABLE» |
| F | `edit` без фильтра `changed` | 4 теста («те же значения», «те же дата и слово», «текст вместе с прежними датой и словом», «null у поля, которого нет») |
| G | запись слова не ставит `enrollmentKeyChangedAt` | «замена слова сдвигает момент», null-таблица (`enrollmentKey`), «все поля сразу» |
| H | `view` отдаёт `enrollmentKeyChangedAt` | «внутреннее наружу не отдаётся…» |
| I | окно напоминания — сутки | «isTopicAnnounceDue: окно», «announceTopicRemoval в окне» |
| J | `complete` не пишет `topic.removeAt` | «тема жива: срок удаления…» |
| K | `markTopicRemoved` по `topicRemovedAt` | «темы не было вовсе…» |
| L | `acceptsEnrollmentKey` с `trim` / `toLowerCase` | «пробел в конце» / «другой регистр» |
| M | `firstStepId` без `length > 0`; `stepsAfter` без `Set` | «пустые уроки пропускаются» / «дубликат stepId» |
| Q | `activate` / `complete` / `archive` в обход `transition` | по два-три `it` каждого (в том числе одиночный отказ) |
| R | `isEnrolling` → `true` | 3 теста `edit` + 5 тестов `stream-content-sync.dcs.test.ts` |
| S | `isRunning` → `true` / `false` | `student.rules.test.ts`: «в наборе — RETURN_CLOSED» / «идёт — ok» |
| T | state: без `nonEmpty` у `handle`; без `trim` | «отклоняет тему с пустым handle»; «обрезаются», «отклоняет пустой заголовок» |
| U | policy: + организатор в `canManage`; + админ в `canCreate`/`canDecideRequests`; − организатор в `canEdit`; − `isMember`/`belongsToStream`/`isOwnedBy`; − `isStreamStudent` из `hasIssuedStep`; − ментор из `canReadStep` | по одному-двум `it` на мутацию (девять мутаций) |
| V | rules: `filter(() => true)`; `status !== 'advanced'`; `>` вместо `>=`; без `startDate === undefined` | «в списке — все незавершённые…», «решает признак settled», «старт ровно сейчас», «старт не менялся» |
| I-вход | input: `trim`/`nonEmpty` места, `nonEmpty` слова (create/edit), `nullish` → `optional` у семи полей, `optional` → `nullish` у `title`/`description`/`startDate` | по одному `it` (14 мутаций, все падают) |
| M-смысл | `hint` убран у `goal` (`textVo`) и у `description` (`trimmed`) | «goal / description: есть подпись и подсказка» |
| Gp | group-participant (G1–G16): `!hasBasis &&` убран; `by` константой; `isAdmittedByOrganizer` без `by`; `isOutsider` без `excludedAt`/константой; `noteJoined(true)` и `noteLeft` по `isOutsider`; гарды `approve`/`decline`; порядок `HAS_BASIS`/`NOT_OUTSIDER`; побочное стирание `request`/`outsider` в `noteLeft`/`requestJoin`/`noteJoined`; `canDecide` + ментор | по одному-трём `it`; выжила эквивалентная G5 (`isAdmittedByOrganizer` без `status === 'approved'`: у `pending`/`declined` нет `by`) |
| Ea | enrollment-attempt (E1–E12): `>=` ↔ `>` окна серии; `<`↔`<=`/`>` смены слова; `delete lockedUntil`/`lastFailureAt` убраны; блокировка не отсекает счёт; `lockedUntil` без смены слова; запись при пустой серии | по одному-шести `it`; выжили эквивалентные E11 (`attemptsLeft` без раннего выхода по блокировке) и E12 (`lockedUntil`: `at > until`) |
| Gr, Nu, Gs | group-review: `??=`, нет отсечки `count === 0`; stream-numerator: `base + 1`, `Math.max`, `issue` не пишет; group-setup: `checkedAt` не пишется | 1–2 `it` на мутацию |

## Дыры, дубли вне границ, сомнения

**Дыры (оркестратору — в долг):**
- Дыра: `StreamAr.wantsTopic()` — три условия (`topic` нет, `topicRemovedAt` нет, `isInProgress`) нигде не проверяются (`grep wantsTopic` по `*.test.ts` — пусто); единственный потребитель — ER создания темы.
- Дыра: `StreamAr.releaseTopic` на потоке без темы (ранний выход `ok()` без записи) и `attachTopic` с другим `handle` при живой теме (замена) не покрыты.
- Дыра: `StreamState.enrollmentKey` читается без `nonEmpty` (комментарий в `stream.state.ts` — «ужесточил бы чтение хранимых записей»): запись с `enrollmentKey: ''` обязана читаться, теста нет (пирамида: «отказ/приём прежней формы записи» — «Не кандидат»).
- Дыра снимка: `stream.md` показывает `topic` как «внутри: служебное» без указания поля — перестановка метки `F.service` между `topic.announcedAt` и `topic.removeAt` снимок не заметит (оба теста меток удалены; поле `enrollmentKeyChangedAt` в снимке отдельной строкой «Служебные поля»). Риск низкий.
- Дыра: `GroupParticipantAr.joinRequest()` (проекция, ветка `undefined`), `isJoinApproved/isJoinDeclined/isExcluded/outsiderSince` — тестов в домене нет (потребители — `backend/stream/src/group-participant/uc/*`, их тесты я не открывал).
- Наблюдение (не дыра): `EnrollmentAttemptAr.attemptsLeft` — ранняя `return 0` при блокировке избыточна (мутация E11 выжила: при блокировке `failures = LIMIT`, итог тот же); `lockedUntil` — граница `at >= until` не отличима от `>` из-за `countedFailures` (E12). Прод не трогал.

**Дубли вне границ:**
- `stream/student/student.rules.test.ts:55–56` — комментарий ссылается на удалённый `stream.ar.can.test.ts`; ссылку надо перенаправить на `stream.ar.test.ts` / `student.rules.test.ts` (правит автор шага `student`).
- `backend/stream/src/stream/uc/stream-students.uc.test.ts:105,131` — «студент active блокирует…», «ждущая заявка блокирует…» повторяют ветки `studentsSettled` (Б-1) ↔ `stream.rules.test.ts`: «в списке — все незавершённые…»; в UC может остаться одна проводка.
- `backend/stream/src/stream/uc/{create,edit}-stream.uc.test.ts` — содержат `не может быть пустым` / `STREAM_START_IN_PAST`: возможно повторяют схему входа (Б-18) ↔ `stream.input.test.ts`; не проверял.
- `frontend/streams/logic/src/{new-stream,view-stream,enroll-in-stream}/*.scode.test.ts` — владельцы текстов подписей и подсказок формы (Б-20); `stream.meaning.test.ts` их не повторяет.

**Сомнения:**
- Б-13: `StreamAr.hasLiveTopic()` удалён (вызовов вне теста нет — `grep` по `platform backend runners frontend`), у `TOPIC_ANNOUNCE_LEAD_MS` убран `export` (импорт был только в тесте). Больше мёртвых экспортов в `stream/stream/*.ar.ts` нет (`grep` по публичным методам `StreamAr`).
- `stream.ar.test.ts`: «completedAt, topic и topicRemovedAt во входе — ошибка типа» оставлен: негативный `@ts-expect-error` по собственному типу `CreateStream` (TST-10 разрешает негативные на «публичную гарантию фреймворка»; здесь — инвариант проекта). Предложение: оставить, пока тип не переедет в Def; решать оркестратору.
- `stream.state.test.ts`: «отклоняет пустой заголовок проекта в снимке» проверяет `ContentSnapshotVo` из `course` (`nonEmpty('Заголовок проекта…')`), собственного теста у `course/content-snapshot.ts` нет — оставлен здесь; предложение: перенести в `course` при аудите модуля.
- Мутации шли по общему дереву: окна по 1–2 с на каждую (`stream.ar.ts`, `stream.policy.ts`, `stream.rules.ts`, `stream.state.ts`, `shared/stream-fields.ts`, `uc/edit-stream.uc.ts`, `group-participant.ar.ts`, `enrollment-attempt.ar.ts`, `group-review.ar.ts`, `stream-numerator.ar.ts`, `group-setup.ar.ts`); если сосед в этот момент видел красный `stream.*`-тест — это моя мутация. В общем `scratchpad` соседний агент перезаписал мой `mut.py` — скрипты перенесены в `scratchpad/stream_stream_agent/`.

## Проверки

- `CI=true bun test platform/domain/src/stream/stream platform/domain/src/stream/{enrollment-attempt,group-participant,group-review,group-setup,stream-numerator}`: 270 pass, 0 fail (21 файл, включая `uc/`, `er/`, `job/` каталога `stream/stream`).
- `CI=true bun test backend/stream`: 756 pass, 0 fail (после удаления `hasLiveTopic`).
- `bunx biome check` по `stream/stream`, `enrollment-attempt`, `group-participant`, `group-review`, `group-setup`, `stream-numerator`: без ошибок.
- `bunx tsc --noEmit -p platform/domain`: без ошибок.
- `git diff --stat` (прод, без `*.test.ts`): `stream/stream/stream.ar.ts` — 1 вставка, 9 удалений (Б-13); остальное — тесты и этот отчёт.
