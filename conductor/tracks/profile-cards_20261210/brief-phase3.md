# Бриф Ф3: домен — запросы карточек (курс, менторство, отзывы, студент)

**Трек:** `profile-cards_20261210` · [plan](./plan.md) · [spec](./spec.md) · [ux](./setup/ux.md) §1.2–1.4, §2. Черновик — `dmg-tech-lead`, вопросы закрыл оркестратор (ниже, «Решения оркестратора»).

## Границы

- **Входят:** `platform/domain/src/{stream,peer-review}` и реализации UC в `backend/{stream,peer-review}/src` (там `UseCaseFromDef`); `docs/state` (`bun run docs:gen`), `platform/domain/docs/stream.md`.
- **Не трогать:** `platform/ui`, `frontend/*` (Ф4); модули `course` (кроме `callers` у `getCourse`, решение 9 оркестратора), `user`; `dmg-core`, `dmg-ui`; `data/`.
- **Контракты существующих UC — только добавляющие** (новые необязательные поля): иначе `check` краснеет на экранах Ф4.
- **Режим:** Стандарт. 4 среза = 4 коммита при зелёном `bun run check`, порядок С1→С4, срезы независимы.

## Решения брифа

1. **Мост вместо слома (С3).** Новый словарь исходов — рядом со старым `outcomes`; удаление `outcomes`, `students`, `OutcomeTally`, `OutcomeCountVo` — Ф4, когда экран `profileMentoring` переедет (строка в плане Ф4).
2. **Политика везде `allowAll`** (DOM-15). `getStudentProgress` уже `allowAll`, `callers: ['user','guest']` («прогресс студентов публичен», 2026-11-28): решение «всё всем» уже выполнено, нужен закрепляющий тест (С2). Типичное время и «Бегун» отдаются без `canManage`.
3. **Порядок потоков человека** («живые первыми, затем свежие») — уже в домене: `OwnStudentDqs.ordered()` через `UserStudyDqs.build`. Правка не нужна.
4. **Отзывы по потоку — фильтры `listReviewsAbout`, не `byScope`.** Карточке нужно число одной пары (поток, роль) = `listReviewsAbout{userId, scopeId, role}.reviews.length`; экрану `profileReviews` — тот же отфильтрованный список. Сводка «Менторства»: всего — `role: 'mentor'` без `scopeId`, по потокам — группировка ответа по `scopeId`. `listScopeFacts` не меняется (отзывы всего потока, нужен `streamCard`), `getUserReviewStats` — тоже.
5. **Роль адресата вместо `direction`:** `role: 'student' | 'mentor'`; студенту адресованы `student_student` и `mentor_student`, ментору — `student_mentor`. Отображение — одно место в домене: `RECIPIENT_ROLE: Record<ReviewDirection, ReviewRole>` в `review.constants.ts`. Три копии на фронте — Ф4.
6. **Фильтр в DQS, не в репозитории:** `ReviewsAboutDqs.snapshots({scopeId?, role?})`; порты и json-репозитории не меняются.
7. **«Поток курса» = поток модуля из `course.moduleIds`** (как `profile-authoring.scode.ts` и `listCourseMentors`). По DISC-OS-37: модуль в нескольких курсах учитывается в каждом; поток модуля вне всех курсов — ни в каком.
8. **«Проведён» = стартовал, `status !== 'enrollment'`** (`active`, `completed`, `archived`). Вопрос агрегата `StreamAr.isConducted()` (DOM-04).
9. **Шаги курса** — `stream` читает `getModuleSnapshot` каждого модуля курса, сумма `lessons[].stepIds.length` (то, что видит ученик).
10. **«Модулей» в `getCourseUsage` нет:** экран берёт `listCourses.moduleIds.length` (CODE-05).
11. **Чужие чтения — в `fetch`** после Policy (API-07), по образцу `list-course-mentors.uc.ts`. Модуль без читаемого снимка пропускается без отказа UC; курса нет — `CourseErrors.NOT_FOUND` (ERR-03).
12. **Потоки — `streams.findAll()` с отбором в DQS** (в `StreamFilter` нет `moduleId`; порт не расширяем) — строкой в `stream.md`.
13. **`example` полей:** правка Def не нужна — решено Ф2 (D-UI-160); `F.timestamp(..., {example})` у `startDate` остаётся (DOM-20).

## Срезы

### С1. Отзывы по потоку и роли (`peer-review`)

| Было | Станет | Где |
|---|---|---|
| `listReviewsAbout {userId}` | `{userId, scopeId?, role?}`, фильтры по «и»; без них — как раньше | `platform/domain/src/peer-review/review/uc/list-reviews-about.uc.ts` |
| «направление → роль» только на фронте | `RECIPIENT_ROLE`, `ReviewRoleSchema` | `review/review.constants.ts` (или у `ReviewDirectionSchema`), экспорт `contract.ts`/`index.ts` |
| `ReviewsAboutDqs.snapshots()` | `snapshots(filter?)`, сортировка прежняя | `review/reviews-about.dqs.ts` |
| UC передаёт `userId` | UC передаёт фильтры | `backend/peer-review/src/review/uc/list-reviews-about.uc.ts` |

**Тесты:** `reviews-about.dqs.test.ts` — `scopeId`; каждая `role` (студенту — оба направления); комбинация; пусто; без фильтра — как раньше. Backend `list-reviews-about.uc.test.ts` — один тест проводки.

### С2. Данные карточки студента (`stream/student`)

Входы А и Б читают одно: `getStudentProgress(studentId)`.

| Было | Станет | Где |
|---|---|---|
| нет «Время на шагах» | `progress.studyMs?: int` (`StudentProgressDqs.studyTime()`; нет данных — нет поля) | Def `student/uc/get-student-progress.uc.ts`, backend UC |
| нет момента выпуска | `progress.graduatedAt?: Timestamp` (`StudentAr.graduatedAt()`); у живых и ушедших — нет | то же |
| `StudentCardVo` без преобладающей категории | `card.dominantCategory?: TimeCategory` — тот же `computeAvgTime().dominant`, что у строки списка | `student/student.types.ts`, `student-progress.dqs.ts` (`computeStudentCard`) |

- `graduatedAt`, а не `endedAt`: у ушедшего `endedAt` приблизителен, экран сейчас сам его скрывает — знание домена утекло в экран.
- Остальное есть: `enrolledAt`, статус, исход — `student`; положение — `card.lagLevel/lagReason/...` (карточка считается по ростеру потока, одинаково для чужой и своей записи); дни — `progress.days`; «Сейчас» — `card.currentProject/currentLesson`.
- Значок положения в заголовке не добавляется (ux §1.2: в заголовке имя и «Студент N из M»).
- `getUserStudy` не трогаем; поля-дубли — Ф4.

**Тесты:** `student-progress.dqs.test.ts` — `dominantCategory` (нет шагов со временем — нет поля). Backend `get-student-progress.uc.test.ts` — `studyMs`, `graduatedAt` (выпускник — есть, живой и ушедший — нет); закрепление «всё всем»: чужую запись читают посторонний user и guest, `card.medianTimeMinutes` и `card.dominantCategory` в ответе.

### С3. Менторство: один словарь исходов (`stream/stream`)

Сейчас два словаря: `StreamProgressSummaryVo` (`getStreamProgress`, шапка «Студентов») и корзины `StudyOutcomeVo` в `UserMentoring` (нет «ждёт итога», нет «учатся» одним числом). Единый — `StreamProgressSummary` (ux §1.3: «тот же блок, что в шапке «Студентов»»).

| Было | Станет | Где |
|---|---|---|
| `UserMentoringRow.outcomes`, `students` | **+** `breakdown: StreamProgressSummary` (мост — старые поля до Ф4) | `user-mentoring.types.ts` |
| `UserMentoringSummary {people, outcomes}` | **+** `breakdown` — сумма по потокам | то же |
| `UserMentoringDqs.build()` | `build(at)`; `breakdown` строки = `StreamProgressDqs(stream, записи потока).build(at).summary` | `user-mentoring.dqs.ts` |
| нет сложения сводок | `StreamProgressSummaries.sum(list)` — один класс | `stream-progress-summary.ts` (+ тест) |
| UC не знает «сейчас» | передаёт `this.now()` (DOM-14) | `backend/stream/src/stream/uc/get-user-mentoring.uc.ts` |

- Инварианты суммы: `total = studying + left + passed + notMastered + unfinished`, `awaitingOutcome ⊂ studying`.
- «Студентов: N» = `breakdown.total`, совпадает с шапкой «Студентов» того же потока (не дедуплицировать записи человека; повторная запись в поток запрещена доменом).
- Отзывы о менторе `stream` отдать не может (`peer-review` зависит от `stream`): собирает экран из `listReviewsAbout` (С1).
- Описание Def `getUserMentoring` — «разбивка как у `getStreamProgress`».

**Тесты:** `user-mentoring.dqs.test.ts` — добавить `breakdown` строки (равенство с `StreamProgressDqs` по тому же набору, один тест) и итоговую сумму; «корзины исходов» оставить до Ф4. Новый `stream-progress-summary.test.ts` — сумма, пустой список, инвариант. Backend `get-user-mentoring.uc.test.ts` — передача `now`.

### С4. Авторство: `getCourseUsage(courseId)` (`stream/stream`)

| Было | Станет | Где |
|---|---|---|
| экран считает потоки сам по `listStreams({})` (все статусы) | UC `getCourseUsage` — `query`, `allowAll`, `callers: ['user','guest']`, `visible: true`, `aggregate: StreamArDef`, `calls: [GetCourseUcDef, GetModuleSnapshotUcDef]`, `errors: [CourseErrors.NOT_FOUND]` | `stream/stream/uc/get-course-usage.uc.ts` |
| — | вход `{courseId}`; выход `CourseUsageVo {steps, streams, schools, mentors}` (числа ≥ 0; `schools`/`mentors` — различные id проведённых потоков курса) | `course-usage.types.ts` |
| — | `CourseUsageDqs(streams).usage(moduleIds, stepsByModule)`; отбор через `StreamAr.moduleId()`/`isConducted()` | `course-usage.dqs.ts` |
| — | `StreamAr.isConducted()` | `stream/stream.ar.ts` |
| — | backend: `load` — `streams.findAll()`; `fetch` — `getCourse`, затем `getModuleSnapshot` по модулям; `execute` — DQS | `backend/stream/src/stream/uc/get-course-usage.uc.ts`, `backend/stream/src/stream.module.ts`, `platform/domain/src/stream/{stream.module.ts,contract.ts,index.ts}` |

`StreamModuleDef.dependsOn` уже содержит `CourseModuleDef`; событий нет, репозитории не меняются.

**Тесты:** `stream.ar.test.ts` — `isConducted` по четырём статусам (параметризованно). `course-usage.dqs.test.ts` — только модули из `moduleIds`; набор не считается, `active/completed/archived` считаются; различные школы и менторы; модуль в двух курсах — в каждом; поток вне курса не считается; сумма шагов; пустой курс — нули. Backend `get-course-usage.uc.test.ts` (образец `list-course-mentors.uc.test.ts`) — проводка чтений `course`, `NOT_FOUND` курса, модуль без снимка пропущен, guest разрешён. `single-record-reads.test.ts` остаётся зелёным.

## Сохраняемое поведение

- Выходы существующих UC совместимы: всё добавляется необязательным.
- `listReviewsAbout` без фильтров — тот же список и порядок.
- `getStreamProgress`, строки «Студентов» не меняются.
- `getUserStudy`, `getUserReviewStats`, `listMyReviews` не меняются.

## Расхождения spec/ux с кодом

1. ux §2, вход Б: политика `getStudentProgress` уже `allowAll` — нужен только тест.
2. ux §2, вход А: строк «Зачисление», «Выпуск», «Время на шагах» в данных «Студентов» нет — их дают С2 и С1.
3. ux §1.2: «Типичное время… только управляющему» — устарело (решение «всё всем»); код и не ограничивал. Исправлено в `ux.md`.
4. ux §2, Менторство: словарей два — сводит С3.
5. ux §2, Авторство: шаги знает `course` (снимки модулей), `stream` читает через `getModuleSnapshot`.
6. ux §2, Профиль: `getUserReviewStats`, `listMyReviews` пока читают экраны — Ф4.
7. spec п.4: «Потоков проведено» — теперь без набора (сейчас экран считает все статусы); по замыслу spec.
8. plan Ф3: «снять `example`» — решено Ф2.

## Решения оркестратора (вопросы брифа, тактика)

1. Поток курса — прямое совпадение `moduleId ∈ course.moduleIds` (не `getSameModules`).
2. Шаги курса — `getModuleSnapshot` из `stream` (не новый UC в `course`).
3. «Проведён» — стартовал (≠ набор).
4. Поля-дубли `getUserStudy.streams[]` — решает Ф4.
5. Чистка после Ф4 — строкой в плане Ф4.
6. Фильтр — `role`, не `direction`.
7. `graduatedAt`, не `endedAt`.
8. Значка положения в заголовке карточки нет (ux §1.2).
9. **`getCourse` получает `'system'` в `callers`** (red-тесты С4): межмодульный вызов идёт через фасад, а он принимает только Def с `system`. Чтение и так `allowAll` и открыто всем — утечки нет; правка контракта `course` добавляющая, одна строка. Подходящего системного чтения `moduleIds` курса нет (`getCourseEnrollment` даёт только стартовый модуль).
10. `CourseUsageDqs.usage(moduleIds, stepsByModule)` — `stepsByModule: Record<string, number>`; модуль без снимка — 0 шагов, его потоки считаются.

## Правила

DOM-04, DOM-07, DOM-09, DOM-14, DOM-15, DOM-18, DOM-20, API-01, API-05, API-07, ERR-02/03, CODE-02, CODE-04, CODE-05, TST-04, TST-08, TST-09.

## Документы

- `platform/domain/docs/stream.md` — «поток курса», «проведён», шаги курса, разбивка менторства, `findAll` с отбором в DQS.
- `docs/state` — `bun run docs:gen` в каждом срезе.
- DISC-OS-37 (`roadmap/discussion.md`) — строка «Сейчас» о `getCourseUsage`; обсуждение остаётся открытым.

## Критерии приёмки

- **С1:** `listReviewsAbout {userId, scopeId, role}` — только отзывы потока и роли адресата, порядок прежний (уровень DQS; UC — один тест проводки).
- **С2:** `getStudentProgress` отдаёт `progress.studyMs`, `progress.graduatedAt`, `card.dominantCategory`; чужой и guest читают те же поля. Политика не правится.
- **С3:** `getUserMentoring` отдаёт `breakdown` у строки и в итогах, равный `getStreamProgress.summary` того же потока; старые поля на месте до Ф4.
- **С4:** `getCourseUsage` отвечает по определениям «поток курса» и «проведён»; модуль без снимка пропущен; `stream.md` обновлён.
- **Фаза:** четыре коммита, у каждого зелёный `bun run check`; `platform/ui` и `frontend/*` не тронуты.

## Сомнения (вне границ, в «Хвосты»)

- Подсчёт шагов снимка в четырёх местах (`course-usage.dqs.ts`, `student-progress.dqs.ts`, `stream.ar.ts` ×2) — вынести правило «что считать шагом снимка» к владельцу типа.
- Два определения «потока курса»: `listCourseMentors` (`getCoursesIncludingModule`, любой статус) против `getCourseUsage` (`moduleIds`, проведён).
- «Направление → роль» в трёх копиях на фронте — Ф4 переводит на `RECIPIENT_ROLE`.
