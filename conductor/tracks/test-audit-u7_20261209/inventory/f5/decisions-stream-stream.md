# Решения Ф5 · stream / stream (`backend/stream/src/stream/`)

Тестов до → после: **274 → 146** (`CI=true bun test ./backend/stream/src/stream/`, 23 файла, 0 fail; «до» — прогон `HEAD` после массового прохода `324cd7e`, считаются строки `it.each`).

После ревью Ф5 (`review-opus-high.md`, находки 1, 2, 5, 6): 146 → 154 — возвращены роли «гость», «организатор школы» и новая «ментор школы, не потока», статусы `completed`, `archived` у `get-stream.flags` (признаки UC считаются мимо Policy, урок 16), «завершённый поток — слово читается» `get-stream-enrollment-key`, строка `unavailable` в `mark-stream-topic-finished.er` и `remove-stream-topics.job`; их строки ниже устарели — действуют `summary.md` и тесты.

Проверки: `bunx biome check backend/stream/src/stream` — чисто; `bunx tsc --noEmit -p backend/stream` — чисто; `git diff --stat` — только `*.test.ts` каталога и этот отчёт (прод-код не менялся, мутации откачены).

Пути — от репо. Домен — `platform/domain/src/stream/` (`stream/` = `stream/stream/`). Буквы мутаций — таблица ниже; «после» — какие `it` падают сейчас.

| файл | до → после |
|---|---|
| `er/create-stream-topic.er.test.ts` | 8 → 7 |
| `er/mark-stream-topic-finished.er.test.ts` | 7 → 6 |
| `job/announce-topic-removals.job.test.ts` | 4 → 4 (только комментарий) |
| `job/remove-stream-topics.job.test.ts` | 8 → 6 |
| `uc/create-stream.uc.test.ts` | 12 → 8 |
| `uc/edit-stream.uc.test.ts` | 47 → 13 (переписан целиком) |
| `uc/get-stream-enrollment-key.uc.test.ts` | 11 → 4 |
| `uc/get-stream-lesson-steps.uc.test.ts` | 17 → 6 |
| `uc/get-stream-progress.uc.test.ts` | 12 → 5 |
| `uc/get-stream-step.uc.test.ts` | 18 → 8 |
| `uc/get-stream.flags.uc.test.ts` | 35 → 14 |
| `uc/manage-stream.uc.test.ts` | 14 → 13 |
| `uc/preview-stream-content-sync.uc.test.ts` | 8 → 5 |
| `uc/read-stream.uc.test.ts` | 24 → 13 |
| `uc/stream-students.uc.test.ts` | 11 → 7 |
| `uc/sync-stream-content.uc.test.ts` | 22 → 11 |
| `list-*` (7 файлов), `list-course-mentors` | без правок: каждый `it` — своя ветка UC (поток есть / нет, сквозной случай, вызов фасада) |

Удалено/слито (строки таблицы «Удалённые и слитые», приблизительно): Б-1 ≈ 90, Б-6 ≈ 28, Б-7 ≈ 7, Б-8 = 1, Б-9 = 1 (нумератор); переписано — 9 строк таблицы «Переписанные»; новых тестов нет, но в трёх местах возвращены/добавлены строки взамен удалённых (два `it.each`-ряда `get-stream.flags`, `lesson-steps` «запись abandoned») — мутации V4, M2.

## Мутации

Прогон каждой — `bun test ./backend/stream/src/stream/ ./platform/domain/src/stream/` (мутации UC — только backend). «До» — состояние `HEAD` (проверено на тестах до моих правок логикой: удалённая строка роняла тот же `it`, где это указано), «после» — реальный прогон на текущих файлах. Мутации отката: одной командой, `git diff --stat -- platform backend/**/*.ts` после — пусто.

| Буква | Мутация (файл: что) | Падает до (удалённые строки) | Падает после |
|---|---|---|---|
| A | `edit-stream.uc.ts`: `change()` не передаёт `venue` | «все десять полей» | `edit-stream`: «все десять полей сразу…» |
| B | `edit-stream.uc.ts`: `load` всегда отдаёт `startDate` (нет сравнения с прежним) | «форма шлёт прежний старт…», «один прежний старт», «правка названия без старта» | `edit-stream`: «старый поток с прошедшим стартом: форма шлёт прежний старт…» |
| C | `edit-stream.uc.ts`: убрана проверка школы | `it.each` организатор/админ чужой школы | `edit-stream`: «поток чужой школы… даже для админа» |
| D | `edit-stream.uc.ts`: `edit(…, 0)` вместо `now()` | «смена слова ставит enrollmentKeyChangedAt» (дубль) | `edit-stream`: «замена слова сдвигает момент…», «null у слова…», «все десять полей» |
| Z | `edit-stream.uc.ts`: `register` всегда | «те же значения», «ничего не прислано» | `edit-stream`: «те же значения — changed: false…» |
| E1 | `stream.policy.ts`: `canEdit` без `isSchoolOrganizer` | `it.each` 3 роли правят; 3 роли видят слово; `flags` 3×статусы | **домен**: `StreamPolicy.canEdit > организатор школы, не ментор потока — allowed`; UC: `flags` «организатор школы: править может, управлять потоком — нет…» |
| E2 | `stream.policy.ts`: `canEdit` без `isAdmin` | то же | **домен**: `StreamPolicy.canEdit > админ, не ментор потока — allowed` |
| E3 | `stream.policy.ts`: `canManage` без `isAdmin` | `read-stream` `it.each` 5 ролей; `sync` «админ — ok»; `preview` «админ видит» | **домен**: `StreamPolicy.canManage > админ, не ментор потока — allowed`; UC: `flags` «админ, не ментор: оба false, canManage остаётся true» |
| E4 | `stream.ar.ts`: `edit` без `ENROLLMENT_KEY_CLOSED` | `it.each` «слово — KEY_CLOSED» (2 строки) | **домен**: `StreamAr.edit — инвариант > completed: слово — STREAM_ENROLLMENT_KEY_CLOSED` |
| E5 | `stream.ar.ts`: `edit` без `ENROLLMENT_FIELDS_LOCKED` | 4 строки `describe.each` + «слово с новым стартом» | **домен**: `статус active — слово правится, дата заперта` (2 `it`); UC: `edit` «поток идёт: название вместе с новым стартом» |
| E6 | `stream.ar.ts`: `edit` без `ARCHIVED_READONLY` | `it.each` 5 полей | **домен**: `статус archived — не меняется ничего` (4 `it`) |
| E7 | `stream.rules.ts`: `startNotInPast` `>=` → `>` | `create`/`edit` «ровно сейчас — допустим» | **домен**: `StreamRules.startNotInPast > старт ровно сейчас — допустим` |
| E8 | `stream.rules.ts`: `startNotInPast` отключено | `create`/`edit`: «минуту назад» | `create`: «минуту назад…», `edit`: «минуту назад…», **домен**: `StreamRules.startNotInPast > минуту назад…` |
| E9 | `stream.ar.ts`: `enrollmentKeyView` отдаёт `''` вместо пустого ответа | `get-stream-enrollment-key` «слова нет — пустой ответ» | **домен**: `StreamAr.enrollmentKeyView > слова нет — пустой ответ без ключа` |
| F | `create-stream.uc.ts`: в `StreamAr.create` затёрт `enrollmentKey` | «необязательные поля копируются» | `create`: «необязательные поля и слово доходят до записи как есть» |
| G | `create-stream.uc.ts`: нумератор регистрируется после потока | «конфликт версии нумератора» (+ порядок) | `create`: «первый поток школы… нумератор записан раньше потока», «нумератор уже есть…» |
| H | `stream-fields.ts`: убран `v.nonEmpty` у слова | `create` «пустое enrollmentKey — INPUT_VALIDATION» | **домен**: `stream.input.test.ts` `createStream — вход > пустое кодовое слово`, `editStream — вход > слово: пустая строка` |
| I | `get-stream.uc.ts`: `acceptsEntry` ← `isEnrolling()` | `it.each(ROWS)` статусы | `flags`: «признак от Ar, не от права: ментор и студент видят одно и то же в идущем потоке» |
| J | `stream.ar.ts`: `isInProgress` без `active` | `flags` ROWS (`active`), `student.rules` `active` | **домен**: `streamOpen > поток идёт (active) — ok`; UC: `flags` «признак от Ar…» |
| J2 | `stream.ar.ts`: `isInProgress` = «не `archived»` | `flags` ROWS (`completed`, `archived`) | **домен**: `streamOpen > поток в статусе completed — STUDENT_ENROLLMENT_CLOSED`; ER: `create-stream-topic` «поток к доставке уже завершён» |
| R | `stream.ar.ts`: `isRunning` = «не `enrollment`» | `flags` `it.each<Status>` 3 статуса (`canReinstate`) | **домен**: `streamRunning > поток завершён (completed) — STUDENT_RETURN_CLOSED` |
| K | `student.ar.ts`: `isMember` без `abandoned` | `lesson-steps` / `get-stream-step` `it.each(abandoned, advanced, not_advanced)` | **домен**: `StudentAr — вопросы > isMember: ушедший — участник потока` (+ DQS); UC: `get-stream-step` «запись abandoned», `lesson-steps` «запись abandoned» |
| M | `stream.policy.ts`: `hasIssuedStep` + `isInProgress` | `it.each(abandoned…)` | **только UC**: `get-stream-step` «студент с записью abandoned: пройденный шаг виден» (домен: нет строки — «Дыра домена») |
| M2 | `stream.policy.ts`: `isStreamStudent` — `isInProgress` вместо `isMember` | `lesson-steps` `it.each` статусы | **UC**: `lesson-steps` «запись abandoned» + `get-stream-step` «запись abandoned»; домен — нет (Дыра домена) |
| L1 | `stream.policy.ts`: `canReadContent` без `isAdmin` | `lesson-steps` «администратор видит шаги» | **домен**: `StreamPolicy.canReadContent > администратор — allowed` |
| L2 | `stream.policy.ts`: `canReadStep` без `isAdmin` | `get-stream-step` «администратор видит» | **домен**: `StreamPolicy.canReadStep > администратор: не выданный студентам шаг — allowed` |
| L3 | `stream.policy.ts`: `canReadStep` без `isStreamMentor` | `get-stream-step` «ментор потока видит» | **домен**: `canReadStep > ментор потока без роли…`; UC: `get-stream-step` «ментор потока без записи студента…» |
| L4 | `stream.policy.ts`: `canReadContent` без `isStreamMentor` | `lesson-steps` «ментор потока видит» | **домен**: `canReadContent > ментор потока без роли и списка школы…`; UC: `lesson-steps` «ментор потока без записи…» |
| OS1 | `own-student.dqs.ts`: `inStream` берёт самую старую запись | `lesson-steps`/`step` «одобренный со старой отклонённой», «в любом порядке» | **домен**: `OwnStudentDqs.inStream > несколько записей потока — самая новая…`, `статус не важен…` |
| OS2 | `own-student.dqs.ts`: `inStream` не фильтрует по потоку | `lesson-steps`/`step` «две живые записи», «в другом потоке» | **домен**: `inStream > записи другого потока не берёт`, `среди записей разных потоков выбирает нужного`; UC-тест «замок — по записи этого потока» мутацию не ловит (равный `enrolledAt` — первая запись), держит домен |
| V1 | `get-stream.uc.ts`: `canEditEnrollment` ← `isDescriptionEditable` | `flags` describe.each статусы | `flags`: «поток завершён: текст правится, слово — нет» |
| V2 | `get-stream.uc.ts`: `canEditDescription` без `canEdit` | `flags` «неуправляющие» | `flags`: «чужой ментор не вправе…», «система…» |
| V3–V5 | `get-stream.uc.ts`: `canActivate` / `canComplete` / `canArchive` без `canManage` | `V4` (`canArchive`) не ловил **никто** — дыра HEAD | теперь строки `it.each`: «неуправляющий (чужой ментор), поток enrollment / active / completed» |
| V6 | `get-stream.uc.ts`: `canReinstate` ← `isInProgress` | `flags` «в наборе — canReinstate false» (оставлен) | то же `it` |
| V7 | `get-stream.uc.ts`: `canDecideRequests` ← `canManage` | `flags` «админ, не ментор» (оставлен) | то же `it` |
| SD | `school-day.ts`: `dayOf` по UTC | `read-stream` 3 `it` «startDay» (начало дня, 12:00 UTC, границы суток) | **домен**: `SchoolDay.dayOf > 20:00 UTC…`, `зона школы решает день…`, `круг…` (+ 6 `it` `SchoolDay.*`); UC: `read-stream` «тема жива… день школы, а не UTC» |
| Q | `get-stream-members.uc.ts`: `memberFacts()` → `facts()` | — (оставлен) | `stream-students`: «заявка и отклонённая в состав не входят» |
| P | `complete-stream.uc.ts`: `facts()` → `memberFacts()` | — (оставлен, **якорь `requested`**) | `stream-students`: «ждущая заявка блокирует…» |
| SM | `stream-members.dqs.ts`: `settled` не считает `declined` завершённым | `stream-students` «заявка отклонена — поток завершается» | **домен**: `StreamMembersDqs — заявки в потоке > facts — все записи потока…` |
| O | `sync-stream-content.uc.ts`: `register(stream)` всегда | `sync` «повтор после успеха» (Ф4 Б-1) — **оставлен, свой UC** | `sync`: «повтор после успеха…» (домен `stream-content-sync.dcs` «19» держит `credited`/`unchanged`, но не условие регистрации в UC) |
| O2 | `sync-stream-content.uc.ts`: поток регистрируется раньше студентов | `writes`, «сбой посередине» | `sync`: «writes: студенты раньше потока…», «сбой записи второго студента…» |
| W1 | `get-stream-progress.uc.ts`: `build(0)` вместо `now()` | «часы сдвинулись — строка изменилась» | `progress`: «строка: пользователь, прогресс… на момент this.now()» |
| W2 | `get-stream-progress.uc.ts`: `findById` на каждого студента (N+1) | `it.each([2,5,8])` | `progress`: «на трёх студентах: findByStream = 1…» |
| N | `stream-content-sync.dcs.ts`: `apply` отдаёт `mode: 'sync'` для набора | `sync` «набор: режим replace» | **домен**: `plan — строки 5–6 > 6: поток в наборе — mode replace` |
| N2 | `stream-content-sync.dcs.ts`: `apply` не заменяет снимок в режиме `replace` | то же | **домен**: то же `it` (6) |
| N3 | `stream-content-sync.dcs.ts`: пустое подтверждение — отказ | `sync` «затронутых студентов нет — применяется с пустым списком» | **домен**: 8 `it` DCS (строки 1, 5, 6, 9, 10, 19, «ушедший…») |
| X5 | `stream-content-sync.dcs.ts`: `plan` не выбирает `replace` | `preview` «набор: план replace» | **домен**: строка `6` |
| X6 | `stream-content-sync.dcs.ts`: `canSyncContent` отключён | `preview`/`sync` «завершённый поток» | `preview`: «завершённый поток — не Err, а блокер…»; **домен**: строка `18` |
| Y2 | `stream-content-sync.dcs.ts`: нет `NEEDS_CONFIRMATION` | — (оставлен) | `sync`: «подтверждение не передано…»; домен: `apply — подтверждение` (2 `it`) |
| Y3 | `stream-content-sync.dcs.ts`: `some` → `every` в проверке подтверждения | `sync` «подтверждён не каждый затронутый» | **домен**: `apply — подтверждение > недостающий id в подтверждении…` (+8 `it` DCS) |
| Y4 | `stream-content-sync.dcs.ts`: нет блокера `SYNC_REMOVES_CURRENT_STEP` | `preview`/`sync` «удалён текущий шаг» | **домен**: строки `3`, `20`, `apply при отказе блокера…` |
| S1 | `stream.ar.ts`: `wantsTopic` без `topicRemovedAt` | — (`it.each` ER оставлен) | `create-stream-topic`: «тему уже удалили…» |
| S2 | `stream.ar.ts`: `wantsTopic` без `isInProgress` | — | `create-stream-topic`: «поток к доставке уже завершён…» |
| S3 | `stream.ar.ts`: `wantsTopic` без `topic === undefined` | — | `create-stream-topic`: «тема уже привязана…», «повторное stream.created…» |

Мутации E4–E9 на `stream.ar.ts` шли параллельно с мутацией соседнего шага (в прогонах постоянно красен `StreamAr.acceptsEnrollmentKey > слово задано, слово не введено`, это не моё); после их завершения `git diff` по `stream.ar.ts` пуст.

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, мутация) / почему не нужно |
|---|---|---|---|
| `edit-stream`: `it.each` 3 роли правят (ментор / организатор / админ) | Б-1 | `canEdit` | `stream.policy.test.ts`: `canEdit` (ментор, организатор, админ — E1, E2); роль «ментор» остаётся в «ментор потока правит название» |
| `edit-stream`: `it.each` чужой ментор / студент → `ACCESS_DENIED` | Б-1 (слито в 1) | `canEdit` denied | остался «чужой ментор — ACCESS_DENIED»; студент — не роль правила (строк в домене нет, мутация «разрешить любому» падает на «чужой ментор») |
| `edit-stream`: `it.each` организатор / админ чужой школы | Б-6 (слито в 1) | ветка `load` | остался «поток чужой школы… даже для админа» (C) |
| `edit-stream`: «правка не публикует событий» | Б-6 | UC не публикует | слито в «ментор потока правит название» (`published` пуст) |
| `edit-stream`: «ничего не прислано — changed: false» | Б-6 | тот же `changed: false` | «те же значения — changed: false…» (Z); пустая правка — `stream.ar.test.ts`: `edit — набор` (`unchanged`) |
| `edit-stream`: `it.each` 6 полей «null очищает %s» (6 строк) | Б-6 (слито в 2) | `null` очищает | «null очищает цель» (класс `v.nullish(VO)`), «null у слова» (класс `F.meaning`, момент смены) оставлены; поля `edit` — `stream.ar.test.ts` `it.each` null (7 строк) |
| `edit-stream`: «ровно сейчас — допустим» | Б-1 | граница правила | `stream.rules.test.ts`: «старт ровно сейчас» (E7) |
| `edit-stream`: «правка названия без старта не падает „в прошлом“» | Б-6 | старый старт | «форма шлёт прежний старт…» (B) |
| `edit-stream`: «один прежний старт — changed: false» | Б-6 | то же | (B), (Z) |
| `edit-stream`: «другой прошедший момент — STREAM_START_IN_PAST» | Б-6 | правило | «минуту назад — STREAM_START_IN_PAST» (E8) |
| `edit-stream`: `describe.each(active, completed)` «тексты и место правятся», «форма шлёт всё», «новый старт — LOCKED» (6 строк) + «название вместе с новым стартом» (2) | Б-1 | инвариант «статус × поле» | `stream.ar.test.ts`: `edit — инвариант`, `статус active…` (E5); в UC остался один `edit-stream.uc.test.ts`: «поток идёт: название вместе с новым стартом — STREAM_ENROLLMENT_FIELDS_LOCKED, название не записано» |
| `edit-stream`: «новое слово записано», «очистка слова», «смена слова ставит `enrollmentKeyChangedAt`», «слово вместе с новым стартом» | Б-1 | слово в `active` | `stream.ar.test.ts`: `статус active — смена слова`, `момент смены слова` (D, E5) |
| `edit-stream`: `it.each` «новое слово» / «очистка» → `KEY_CLOSED` | Б-1 | матрица статусов | `stream.ar.test.ts`: `completed: слово — KEY_CLOSED` (E4) |
| `edit-stream`: `it.each` 5 полей → `ARCHIVED_READONLY` | Б-1 | матрица статусов | `stream.ar.test.ts`: `статус archived` (4 `it`, E6) |
| `edit-stream`: «expectedVersion совпадает — версия растёт» | Б-6 | успех версии | успех правки и `version` — «все десять полей сразу» (`version: 1`) |
| `create-stream`: «необязательные поля копируются…», «без enrollmentKey ключа в записи нет» | Б-1 → слито | копирование полей | поля — в «необязательные поля и слово доходят до записи как есть» (F, новый вид проверки, переписан); отсутствие ключа — `toEqual` главного «ментор создаёт поток» (без `enrollmentKey`); `stream.ar.test.ts`: `create` «поля input…» |
| `create-stream`: «пустое enrollmentKey — INPUT_VALIDATION» | Б-8 | `nonEmpty` слова | `stream.input.test.ts`: `createStream — вход > пустое кодовое слово` (H) — своя схема есть в домене |
| `create-stream`: «ровно сейчас — допустим» | Б-1 | граница правила | `stream.rules.test.ts` (E7) |
| `create-stream`: «конфликт версии нумератора: VERSION_CONFLICT, поток не записан» | Б-9 | `VersionConflict` → `Err` + порядок записи | порядок записи — «нумератор записан раньше потока» (G); отображение `VersionConflict` — `dmg-core` UoW |
| `get-stream-enrollment-key`: `it.each` 3 роли видят слово | Б-1 (слито в 1) | `canEdit` | остался «ментор потока видит слово»; E1, E2 |
| `get-stream-enrollment-key`: `it.each` чужой ментор / студент | Б-1 (слито) | denied | остался «чужой ментор — ACCESS_DENIED, слова в отказе нет» |
| `get-stream-enrollment-key`: «слова нет — пустой ответ без ключа» | Б-1 | `enrollmentKeyView` | `stream.ar.test.ts`: `enrollmentKeyView > слова нет` (E9) |
| `get-stream-enrollment-key`: «завершённый поток — слово читается» | Б-6 | право не зависит от статуса | у `canEdit` статуса нет (`stream.policy.ts`); мутация «добавить проверку статуса» в UC не вводится |
| `get-stream-enrollment-key`: `it.each` организатор / админ чужой школы | Б-6 (слито в 1) | `load` | остался «поток чужой школы… даже для админа» |
| `get-stream-enrollment-key`: «читает, не пишет» | Б-7 | `type: query` | объявлено в Def (`query` не регистрирует агрегаты) |
| `get-stream.flags`: `it.each(ROWS)` статус → `acceptsEntry` / `isEnrolling` (4 строки) | Б-1 | вопросы Ar | домен: `streamOpen` (`active`, `completed`), `streamRunning` (J, J2, R) + «признак от Ar…» (I) |
| `get-stream.flags`: `it.each` 4 роли «оба false в идущем потоке» | Б-1 (слито в 1) | `canDecideRequests` | остался «студент в идущем потоке: оба false» (V7); `canDecideRequests` — `stream.policy.test.ts` |
| `get-stream.flags`: `it.each<Status>` 3 статуса (`canReinstate`) | Б-1 | `isRunning` | `student.rules.test.ts` (R); в UC остался `get-stream.flags.uc.test.ts`: «признак «идёт» — от Ar, не от acceptsEntry: в наборе вход открыт, а вернуть нельзя» (V6) |
| `get-stream.flags`: `describe.each` 3 роли × 4 статуса (`canEditDescription`, `canEditEnrollment`) | Б-1 | `canEdit` × замки правки | роли — E1, E2; статусы — `stream.ar.test.ts` (E4–E6); оставлена проводка «поток завершён: текст правится, слово — нет» (V1) |
| `get-stream.flags`: `it.each` 3 роли «не вправе» | Б-1 (слито в 1) | `canEdit` denied | остался «чужой ментор не вправе» (V2); «система…» оставлен отдельно |
| `get-stream.flags`: «неуправляющий (чужой ментор)» (1 `it`, `active`) | **переписан**, см. ниже | `canManage &&` | — |
| `lesson-steps`: «студент потока: все шаги урока, включая draft и archived, в порядке снимка» | Б-1 | сборка `StreamLessonStepsDqs` | `stream-lesson-steps.dqs.test.ts`: «шаги урока в порядке снимка: uuid, description, status — любой статус» |
| `lesson-steps`: `it.each(abandoned, advanced, not_advanced)` | Б-1 (слито в 1) | `isMember` в `canReadContent` | оставлен «запись abandoned» (M2); `isMember` — `student.ar.test.ts` (K) |
| `lesson-steps`: «урок вне снимка в ответе отсутствует» | Б-1 | `StreamAr.lessonSteps` | `stream.ar.test.ts`: `lessonSteps > урока нет в снимке` + `dqs`: «шага, которого курс не отдал, нет; урок без шагов в ответ не попадает» |
| `lesson-steps`: `it.each` ментор / админ видят | Б-1 (слито в 1) | `canReadContent` | остался «ментор потока без записи» (L4); админ — L1 |
| `lesson-steps`: «пользователь без записи — ACCESS_DENIED» | Б-6 | denied | «живая запись вызывающего только в другом потоке — ACCESS_DENIED» (кроме того покрывает отсутствие записи) |
| `lesson-steps`: `it.each(requested, declined)` → `ACCESS_DENIED` | Б-1 | `isMember` | `stream.policy.test.ts`: `canReadContent > заявка в этот поток — denied`; `isMember` — K |
| `lesson-steps`: «одобренный со старой отклонённой записью…» (2 порядка), «две живые записи… в любом порядке» | Б-1 | выбор записи | `own-student.dqs.test.ts`: `inStream` (OS1, OS2) |
| `lesson-steps`: «Def: query только для пользователя» | Б-7 | `type`, `callers` | `callers` в снимке состояния, `type` — `tsc` |
| `get-stream-progress`: `it.each` гость / студент / ментор видят («список публичен») | Б-7 | `allowAll` | объявлено в Def |
| `get-stream-progress`: «отставание на момент запроса: часы сдвинулись» | Б-6 | `now()` | «строка: …на момент this.now()» (W1) |
| `get-stream-progress`: «в потоке только заявки — пустой список» | Б-6 | тот же отбор | «заявка и отклонённая… не видны» (K, SM) + `stream-members.dqs.test.ts` |
| `get-stream-progress`: `it.each([2,5,8])` N+1 | Б-6 (слито в 1) | один `findByStream` | «на трёх студентах…» (W2); при одном студенте N+1 не виден — взято три |
| `get-stream-step`: `it.each` ментор / админ видят шаг | Б-1 | `canReadStep` | `stream.policy.test.ts`: `canReadStep` (L2, L3); в UC оставлен `get-stream-step.uc.test.ts`: «ментор потока без записи студента видит не выданный студентам шаг» |
| `get-stream-step`: «одобренный со старой отклонённой…» | Б-1 | выбор записи | `own-student.dqs.test.ts` (OS1) |
| `get-stream-step`: «замок — по записи этого потока… в обоих порядках» | Б-6 (слито в 1) | `inStream` | один порядок оставлен (первой идёт чужой поток, иначе `records[0]` не ловится) |
| `get-stream-step`: «студент: шаг completed — виден», «шаг issued — виден» | Б-1 | `hasIssued` | `stream.policy.test.ts`: `canReadStep > шаг completed / issued — allowed`; первый `it` UC |
| `get-stream-step`: `it.each(abandoned, advanced, not_advanced)` | Б-6 (слито в 1) | статус записи не влияет | оставлен `abandoned` (M, K) |
| `get-stream-step`: «шаг вне снимка — STEP_NOT_FOUND, курс не спрашивается» | Б-6 | порядок в `load` | слито в «шаг вне снимка важнее замка…» (добавлена проверка «курс не спрашивается») |
| `get-stream-step`: «Def: только для пользователя» | Б-7 | `callers`, `type` | снимок состояния, `tsc` |
| `manage-stream`: «студентов нет — поток завершён» | Б-6 | успех завершения | «тема жива: completedAt…» и «срок берётся из настройки…» проверяют `completed` |
| `preview-stream-content-sync`: «набор: план replace без студентов» | Б-1 | ветка DCS | `stream-content-sync.dcs.test.ts`: строка `6` (X5) |
| `preview-stream-content-sync`: «удалён текущий шаг — блокер в плане» | Б-1 | ветка DCS | `stream-content-sync.dcs.test.ts`: строки `3`, `20` (Y4) |
| `preview-stream-content-sync`: «админ видит предпросмотр» | Б-1 | `canManage` | `stream.policy.test.ts`: `canManage > админ` (E3) |
| `read-stream`: `it.each` 5 ролей → `canManage` | Б-1 | `canManage` | `stream.policy.test.ts`: `canManage` (E3); `flags`: «управляющий», «чужой ментор», «организатор», «система» |
| `read-stream`: `it.each` организатор / админ — «ключа нет» (2 из 3 строк) | Б-6 (слито) | `view()` без слова | оставлены «студент» и «ментор потока» (разные ветки по `canManage`); `view()` — `stream.ar.test.ts` (`view`) |
| `read-stream`: «начало дня школы → этот день», «старый поток со временем (12:00 UTC)», «границы суток» | Б-1 | `SchoolDay.dayOf` | `school-day.test.ts`: `SchoolDay.dayOf` (SD); оставлен «startTime…» (проводка `formatTime`) |
| `read-stream`: «startDate в ответе остаётся моментом» | Б-6 | тип поля | «startTime…» и первый `it` (`typeof startDate`) |
| `read-stream`: «читает и система» (вторая проверка в «тема жива…») | Б-7 | `callers` | объявлено в Def |
| `sync-stream-content`: «набор: режим replace…», «затронутых студентов нет» | Б-1 | `apply` | `stream-content-sync.dcs.test.ts` (N, N2, N3) — в Ф4 были «оставить»; мутации показали, что домен их ловит |
| `sync-stream-content`: «лишний подтверждённый студент — не отказ» | Б-1 | DCS | `stream-content-sync.dcs.test.ts`: `apply — подтверждение > лишний id…` |
| `sync-stream-content`: `it.each(completed, archived)` | Б-6 (слито в 1) | `canSyncContent` | оставлен `completed` (X6); строка `18` в DCS |
| `sync-stream-content`: «удалён текущий шаг — { students }» | Б-1 | DCS | строки `3`, `20` (Y4) |
| `sync-stream-content`: «подтверждён не каждый затронутый» | Б-1 | DCS | `apply — подтверждение > недостающий id` (Y3) |
| `sync-stream-content`: «expectedVersion совпадает — применяется» | Б-6 | успех версии | успех — «идущий поток: шаг позади зачтён…» |
| `sync-stream-content`: `it.each` 2 роли видят (ментор / админ) | Б-1 | `canManage` | E3 |
| `sync-stream-content`: `it.each` 3 роли → `ACCESS_DENIED` (чужой ментор / студент / GUEST) | Б-1 (слито в 1) | denied | остался «чужой ментор» |
| `stream-students`: `it.each(noFirstStep)` (2 строки) | Б-6 (слито в 1) | «первого шага нет» | слиты в «первого шага нет — поток активен, студенты не записаны»; `stream-launch.dcs.test.ts` |
| `stream-students`: «все студенты с исходом — поток завершён», «студентов нет — завершён» | Б-6 | успех завершения | `stream.rules.test.ts`: `studentsSettled > в списке — все незавершённые…`; «студент active блокирует» (P) |
| `stream-students`: «заявка отклонена — поток завершается» | Б-1 | `settled` у `declined` | `stream-members.dqs.test.ts`: `facts — … отклонённая settled` (SM) |
| `create-stream-topic.er`: `it.each(rejected, unavailable)` | Б-6 (слито в 1) | отказ порта | оставлен `rejected`; причина только пишется в лог |
| `mark-stream-topic-finished.er`: `it.each(rejected, unavailable)` | Б-6 (слито в 1) | отказ порта | то же |
| `remove-stream-topics.job`: `it.each(rejected, unavailable)` | Б-6 (слито в 1) | отказ порта | то же |
| `remove-stream-topics.job`: «поток уже в архиве — тема тоже удаляется» | Б-6 | выборка без статуса | слито в первый `it` (`due(2, 'archived')`) |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `edit-stream.uc.test.ts` целиком | 47 → 13 `it`; шесть `describe` → 6 | файл резался целиком (Ф4, замечание 5); остались: проводка Policy, `NOT_FOUND`, школа, сквозное копирование полей, `now`, «те же значения» (`register` только при `changed`), `null` у цели и слова, старт, один отказ Ar, версия |
| `edit-stream`: «ментор правит название» | 3 роли → ментор + «события не публикуются» | роли — в `stream.policy.test.ts`; событие слито |
| `get-stream.flags`: «неуправляющий (чужой ментор)» | один `it` в `active` → `it.each` из 3 строк (`enrollment/canActivate`, `active/canComplete`, `completed/canArchive`) | на HEAD мутация V4 (`canArchive` без `canManage`) не падала ни в одном тесте: каждая строка `canManage && …` нужна своим статусом; урок 4 |
| `sync-stream-content`: «сбой записи второго студента» | `expectErr(…, 'SERVER_INTERNAL')` → `expect(failed.ok).toBe(false)` | Б-9/урок 7: код платформы в `it` убран, сценарий ФР-8а (поток со старым снимком, повтор доводит) оставлен (O2) |
| `create-stream`: «необязательные поля…» | два `it` (поля + «без ключа») → один «необязательные поля и слово доходят до записи как есть» | без ключа — `toEqual` главного `it` |
| `get-stream-lesson-steps`: «запись abandoned» | возвращён одним `it` взамен трёх строк (`abandoned`, `advanced`, `not_advanced`) | урок 13: в домене у `canReadContent` нет строки исхода (M2) |
| `get-stream-step`: «замок — по записи этого потока» | цикл по двум порядкам → один (чужой поток первым) | второй порядок не ловил `records[0]` |
| `edit`/`create`/`manage`/`step`/`progress`: `error.kind` | `expect(…kind).toBe(…)` убран | урок 7 (литерал Def) |
| `announce-topic-removals.job.test.ts:13` | комментарий: `stream.ar.topic.test.ts` → `platform/domain/src/stream/stream/stream.ar.test.ts` | ссылка на удалённый файл (Ф4) |

## Новые

Новых тестов нет (smoke модуля — шаг соседа, отдельная строка брифа).

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `canEdit`, `canManage`, `canReadContent`, `canReadStep` (роли и ментор/админ) | `edit-stream`, `get-stream-enrollment-key`, `get-stream.flags`, `lesson-steps`, `get-stream-step`, `read-stream`, `sync`, `preview` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: `edit — инвариант…`, `enrollmentKeyView`, `lessonSteps`, `create` | `edit-stream`, `get-stream-enrollment-key`, `lesson-steps`, `create-stream` |
| `platform/domain/src/stream/stream-content-sync.dcs.test.ts`: строки `3`, `6`, `18`, `20`, `apply — подтверждение` | `sync-stream-content`, `preview-stream-content-sync` |
| `platform/domain/src/stream/own-student.dqs.test.ts`: `inStream` (4 `it`) | `lesson-steps`, `get-stream-step` |
| `platform/domain/src/stream/school-day.test.ts`: `SchoolDay.dayOf` | `read-stream` |
| `platform/domain/src/stream/stream-members.dqs.test.ts`: `facts — … отклонённая settled` | `stream-students` |
| `platform/domain/src/stream/stream/stream.input.test.ts`: `createStream — вход > пустое кодовое слово` | `create-stream` |
| `platform/domain/src/stream/student/student.rules.test.ts`: `streamOpen`, `streamRunning` (`active`, `completed`) | `get-stream.flags` |
| `platform/domain/src/stream/student/student.ar.test.ts`: `isMember: ушедший — участник потока` | `lesson-steps`, `get-stream-step`, `get-stream-progress` |

Ссылок на `backend`-тесты соседних шагов нет (урок 12 соблюдён); домен Ф4 не менялся.

## Дыры, дубли вне границ, сомнения

**Дыры домена**
- `StreamPolicy.canReadContent` / `isStreamStudent` (`stream.policy.ts`): исход записи (`abandoned`, `advanced`, `not_advanced`) не проверен — единственная строка `active`. Мутация M2 (`isMember` → `isInProgress`) роняет только UC `lesson-steps`/`get-stream-step` «запись abandoned» (оставлены, урок 13).
- `StreamPolicy.canReadStep` / `hasIssuedStep`: то же — решение Нурболата «статус записи на замок не влияет» держит только UC `get-stream-step` «запись abandoned» (M).
- `StreamAr.wantsTopic()` (три условия): домен не проверяет, держит только `create-stream-topic.er.test.ts` `it.each` (S1–S3); Ф4 уже записал дыру — подтверждаю, что ER-тест не удалён и это его единственная защита.

**Дыры UC (на HEAD)**
- `GetStreamUc.canArchive` без `canManage` не ловил никто (V4) — закрыто переписыванием `it.each`, долг не нужен.
- `CompleteStreamUc.fetch` и `GetStreamMembersUc` выбирают `facts()` / `memberFacts()`; закрыто якорем `requested` (P) и «заявка и отклонённая в состав не входят» (Q).

**Дубли вне границ**: нет.

**Сомнения**
- `slices/audit-backend.md`, «Решения по видам» (UC: «Сбой порта / исключение → `SERVER_INTERNAL` — удалить») → `sync-stream-content.uc.test.ts` «сбой записи второго студента» — не единичный отказ порта, а требование ФР-8а (порядок записи, поток со старым снимком, повтор доводит; мутация O2). Я оставил сценарий, убрав `SERVER_INTERNAL` → альтернатива: удалить целиком, оставив `writes: студенты раньше потока` (тоже O2) → выгода удаления — минус один тест; цена — пропадает проверка «поток не записан, пока упал студент» и сквозной повтор.
- `sync-stream-content`: «повтор после успеха» (Ф4 пометил Б-1 → `dcs «19»`) оставлен: мутация O (`register` всегда) домен не ловит — условие регистрации потока лежит в UC.
- Ф4 «оставить» для `sync` «набор: replace» и «затронутых студентов нет» — удалены: мутации N, N2, N3 роняют строки DCS `6`, `5`, `9`, `10`, `19`.
- `get-stream-step` / `lesson-steps` зависят от `backend/stream/src/student/uc/student-uc.fixture` (сосед); сами `it` соседа не названы в «где покрыто».
- В `stream.ar.ts` в моих прогонах E4–E9 параллельно висела мутация соседнего шага (`acceptsEnrollmentKey`); после её отката файл чист (`git diff --stat` по `platform` — пусто).
