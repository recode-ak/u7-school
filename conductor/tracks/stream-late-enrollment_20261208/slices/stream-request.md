# Бриф среза: stream-request (Фаза 3 — заявка в идущий поток, домен и backend)

**Назначение:** постановка среза Ф3 трека `stream-late-enrollment_20261208`. Вход в идущий поток создаёт запись-заявку. Ментор потока или админ заявку принимает (`active` с первым шагом) или отклоняет (конечный статус). Повторное слово выбывшего получает отказ. Поток с ждущей заявкой не завершить. Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-api-author`, `dmg-data-keeper`, `dmg-security-auditor`, `dmg-reviewer`.

Spec: ФР-1, ФР-1а, ФР-7, ФР-5 (поле «активен с»), критерии 1, 2, 5, «Решения оркестратора» ([spec](../spec.md)). Режим — «Стандарт». Экраны и уведомления — Ф5; возврат выбывшего — Ф4. Черновик — `dmg-tech-lead` (Opus, high); решения оркестратора по его вопросам — раздел «Решения оркестратора».

## Границы

- **Домен `platform/domain/src/stream/student/`:**
  - `student.state.ts`: `STUDENT_STATUSES` (:147–153), `StudentState` (:159–190); поле добавляется после `enrolledAt` (:163);
  - `student.types.ts`: `OutcomeCategoryVo` (:38–43);
  - `student.ar.ts`: `statuses` (:64–71), `transitions` (:72–119), `StudentView` (:151–172), `enroll` (:200–219), `outcomeCategory` (:242–254), `isInProgress` (:257), `isTerminal` (:266–269), `outcomeSigns` (:360–380), `inactiveDays` (:1017–1025);
  - `student.errors.ts`, `student.events.ts`, `student.rules.ts` (`streamEnrolling` :31–38, комментарий порядка :121–126, `StudentRules` :127–139), `student.policy.ts` (:345–377);
  - `uc/enroll-student.uc.ts` (`EnrollOutcomeVo` :12–25, `rules` :41–51, `errors` :69–77, `emits` :78);
  - новые `uc/approve-enrollment-request.uc.ts`, `uc/decline-enrollment-request.uc.ts` (образец — `uc/mark-abandoned.uc.ts`), запрос заявок (решение 17).
- **Домен потока `platform/domain/src/stream/`:**
  - `stream-members.dqs.ts` (`facts` :115–127, `roster` :134–156);
  - `stream/stream.types.ts` (`StreamStudentFact` :8–19);
  - `stream/stream.errors.ts` (`STUDENTS_IN_PROGRESS` :37–48);
  - `stream/stream.rules.ts` (описание `studentsSettled` :15–29);
  - `stream/stream.policy.ts` (`isStreamStudent` :55–61, описание :74–79);
  - `stream/uc/get-stream-members.uc.ts` (:34);
  - `stream.module.ts` (`useCases` :112–140), `contract.ts` (:123–139).
- **Модуль `wish`:** `platform/domain/src/wish/wish/er/fulfill-wish.er.ts` (:18, `on`) и его тест; backend-реакция `backend/wish/src/wish/er/fulfill-wish.er.ts` (:41) — проверить, что payload `requestApproved` подходит (решение О-1).
- **Backend `backend/stream/src/`:**
  - `student/uc/enroll-student.uc.ts` (`execute` :107–171), `student/uc/get-student-by-user.uc.ts` (:36–38);
  - новые `student/uc/approve-enrollment-request.uc.ts`, `student/uc/decline-enrollment-request.uc.ts` (образец — `student/uc/mark-abandoned.uc.ts`), запрос заявок;
  - `stream.module.ts` (карта UC, :159–170);
  - `stream/uc/get-stream-members.uc.ts` (:35–53), `stream/uc/get-stream-lesson-steps.uc.ts` (:44–51), `stream/uc/get-stream-step.uc.ts` (:56–60);
  - `student/uc/student-uc.fixture.ts` — проверить, правка не ожидается.
- **Frontend — только правки, без которых не собрать (`Record<StudentStatus,…>`):** `frontend/app/src/study-record-states.ts` (:12–19), `frontend/learning/logic/src/my-study/study-record-marks.ts` (:55–73).
- **Документ:** `platform/domain/docs/stream.md` §2 (:12–20). `docs/state/**` — только регенерацией `bun run docs:gen`.
- **Не трогать:**
  - `dmg-core`, `dmg-ui`, `data/`;
  - экраны и уведомления (`platform/ui`, `frontend/*/chat`, сценарии экранов) — Ф5;
  - возврат `abandoned → active` — Ф4;
  - `school-student.dqs.ts`, `group-bases.dqs.ts`, `own-student.dqs.ts`, `get-active-student.uc.ts`, `student.json-repo.ts` — по решениям ниже правка не нужна;
  - `peer-review` — по решению 9 правка не нужна.

## Решения брифа

1. **Статусы.** `STUDENT_STATUSES = [...MEMBER_STATUSES, 'requested', 'declined']`, где `MEMBER_STATUSES = ['enrolled', 'active', 'abandoned', ...MODULE_OUTCOMES]` — статусы участника потока. Метки в `StudentArDef.statuses`: `requested` — «Заявка», `declined` — «Заявка отклонена». Описание поля `status` в `StudentState` и комментарий над перечнем обновляются.
2. **Категории исхода.** `OutcomeCategoryVo` = `completed | abandoned | in_progress | requested | declined`. `outcomeCategory()` — единственное место «статус → категория».
3. **Вопросы `StudentAr`:**
   - `isInProgress()` не меняется: для заявки `false` (п. 2 входа 20а; второго признака «занят» нет);
   - новый `isRequested()` — заявка ждёт решения;
   - новый `isMember()` — запись участника потока: заявка и отклонённая — `false`;
   - `isTerminal()` = `!isInProgress() && !isRequested()`. Смысл: «поток не ждёт записи» — завершил, ушёл или заявка отклонена;
   - `outcomeSigns()` для `requested` и `declined` → `[]`; `neverStarted()`, `isGraduate()`, `holdsAlumniBasis()` → `false` без правки.
   - В `StudentView` новых флагов нет: Ф5 читает `outcome.category` (D-72).
4. **Состояние заявки.** `StudentAr.request(input: EnrollStudent, at)` создаёт запись: `requested`, `steps: []`, `currentStepId = firstStepId` (поле обязательно, схема не меняется), `enrolledAt = at`. Событие — `requested`.
5. **Поле «активен с» — `activeSince`:** `v.optional(F.timestamp('начала учёбы после одобрения заявки или возврата'))`.
   - Ставится при одобрении; в Ф4 — и при возврате.
   - Читает `inactiveDays`: отсчёт от позднего из `lastActivityAt()` и `activeSince`, иначе от `enrolledAt`. Отсюда же — Job `inactivitySweep` и `getStudentInactivity`.
   - `lastActivityAt()` и `roster` не меняются: отставание вернувшегося — решение Ф4.
   - `enrolledAt` заявки остаётся моментом подачи. На него опирается `OwnStudentDqs.inStream`.
6. **Переходы `StudentArDef`:**
   - `approve` (`requested → active`) и `decline` (`requested → declined`); отказ из остальных статусов — новая `REQUEST_NOT_PENDING`;
   - в `rejects` прежних переходов добавляются `requested` и `declined`: `activate` → `NOT_ENROLLED`, `drop` и `abandon` → `NOT_STUDYING`, исходы → `NOT_COMPLETABLE`.
   - Методы:
     - `approve(firstStepId, moduleId, at)`: `currentStepId = firstStepId`, `steps = [issued(firstStepId, at)]`, `activeSince = at`, `notices = []`, событие `requestApproved`. Первый шаг берётся из снимка потока в момент одобрения: синхронизация могла убрать шаг, записанный в заявку;
     - `decline(at)`: событие `requestDeclined`.
7. **События `StudentEvents`** — отдельно от `enrolled`, по образцу `joinRequested`, `joinApproved`, `joinDeclined`:
   - `requested` {studentId, userId, streamId} — для уведомления ментору в Ф5;
   - `requestApproved` {studentId, userId, streamId, moduleId};
   - `requestDeclined` {studentId, userId, streamId}.
   - При одобрении `enrolled` не публикуется; желание закрывает `requestApproved` (решение О-1).
8. **Ошибки `StudentErrors`** (kind `conflict`):
   - `REQUEST_PENDING` — «Заявка уже подана — ментор ещё не решил»;
   - `LEFT_THIS_STREAM` — «Ты уже был в этом потоке — вернуться можно через ментора» (текст spec ФР-7);
   - `REQUEST_NOT_PENDING` — «Заявка уже рассмотрена».
   - `ENROLLMENT_CLOSED`: код и `label` прежние («Набор на поток закрыт.»). Его показывает экран записи, текст решает Ф5. `description` — «Записаться можно в поток в наборе или идущий».
9. **Состав потока не включает заявки.**
   - `StreamMembersDqs.facts()` — все записи потока, для правила завершения.
   - Новый метод `memberFacts()` отдаёт только участников. Статус сужается до `MemberStatus` приёмом `MEMBER_STATUSES.find((it) => it === status)` — как `MODULE_OUTCOMES.find` в `student.ar.ts:527`.
   - `roster()` берёт только `isMember()`, поэтому `StreamProgressDqs` (экран «Студенты потока») заявок не видит.
   - `GetStreamMembersUcDef.output.students[].status` = `F.picklist(MEMBER_STATUSES)`. Форма ответа для потребителей не меняется: `peer-review` (`student-fate.dqs.ts`, `frontend/peer-review/.../review-cards.ts` `MEMBER_STATUSES`) и `stream-card.scode.ts` (`studentsCount`) не правятся.
   - Вариант «оставить `STUDENT_STATUSES` и фильтровать у читателей» отклонён: правка чужого frontend и мёртвые записи в `Record`.
10. **Завершение потока.** Правило `studentsSettled` не меняется: факт `settled = isTerminal()`, заявка не `settled` и блокирует завершение, отклонённая не блокирует. Код `STUDENTS_IN_PROGRESS` прежний. `label` — «Нельзя завершить поток: есть студенты без исхода или заявки без решения. Сначала укажите исход каждому и решите по заявкам.» Подстроку «есть студенты без исхода» проверяет `stream-card.scode.test.ts:547`. `description` и описание правила обновляются. Отдельная ошибка `REQUESTS_PENDING` отклонена: второе правило с исключением заявок из первого.
11. **Правила `enrollStudent`, порядок:** `streamOpen` → `notStreamMentor` → `notLeftThisStream` → `noPendingRequest` → `attemptsAvailable` → `notStudyingElsewhere` → `prerequisitePassed` → `streamHasSteps`; слово сверяется в `execute` последним.
    - `streamOpen` заменяет `streamEnrolling`: `stream.isInProgress()` (набор или идёт, `stream.ar.ts:373`), ошибка `ENROLLMENT_CLOSED`.
    - `notLeftThisStream` (ФР-7) — `LEFT_THIS_STREAM`, если среди `userStudents` есть запись этого потока (`belongsToStream`) с категорией `abandoned`. Это правило о записях этого потока (п. 4 входа 20а); действует и в наборе; старые `abandoned` без `abandonDetails` тоже блокируют.
    - `noPendingRequest` — `REQUEST_PENDING`, если есть запись этого потока с `isRequested()`.
    - Отклонённая запись не блокирует ничего: повторная заявка создаётся новой записью.
    - Почему такой порядок: сначала окончательные факты о записях этого потока, затем временная блокировка. Слово не тратится ни при одном отказе правила, обхода блокировки нет: сверка слова — только после `attemptsAvailable`.
    - Комментарий над `StudentRules` и в `EnrollStudentUcDef` обновляется.
12. **`execute` зачисления.** Запись попыток пары — как сейчас. Затем `stream.isEnrolling()` → `StudentAr.enroll` (исход `enrolled`), иначе → `StudentAr.request` (исход `requested`). В `EnrollOutcomeVo` добавляется вариант `{ outcome: 'requested', studentId }`. `emits: [enrolled, requested]`. `errors` дополняются `REQUEST_PENDING` и `LEFT_THIS_STREAM`.
13. **Безопасность после Ф2** (из ревью Ф2: снятие слова в `active` было безопасно, пока `enrollStudent` отказывал в идущем потоке; Ф3 это меняет).
    - Поток без слова в `active`: заявку подаёт любой пользователь. Попыток и блокировки у потока без слова нет и раньше не было.
    - Защита — решение ментора, плюс одна ждущая заявка на пару «человек–поток», плюс прежние правила (ментор, живая запись, допуск, шаги).
    - Поток со словом в `active`: неверное слово считается в ту же запись пары, блокировка действует.
    - После отказа можно сразу подать снова (spec ФР-1а). Цикл «заявка → отказ → заявка» не ограничен — риск для `dmg-security-auditor`. Ограничения и срока жизни нет (spec «За рамками»); ментор может задать слово.
14. **UC решения:**
    - имена — `approveEnrollmentRequest` и `declineEnrollmentRequest`: в модуле уже есть `approveJoinRequest`, имя `approveRequest` было бы неоднозначным;
    - `type: 'command'`, `callers: ['user']`, `visible: true`, вход `{ streamId, studentId }`, выход `{}` — как `markAbandoned`;
    - Policy — новое правило `StudentPolicy.rules.canDecideRequest = mentorOrAdmin('canDecideRequest', 'Недостаточно прав для решения по заявке')`, контекст `StudentStreamCtx`;
    - `approveEnrollmentRequest`: `rules: [notStudyingElsewhere, streamHasSteps]` (п. 1 входа 20а). `errors`: `STUDENT.NOT_FOUND`, `STREAM.NOT_FOUND`, `REQUEST_NOT_PENDING`, `ALREADY_STUDYING`, `NO_STEPS`. `emits: [requestApproved]`. Загрузка — поток, запись (`findById` + `belongsToStream`, иначе `NOT_FOUND`), `userStudents` владельца записи без самой записи. Поэтому повторное «Принять» даёт `REQUEST_NOT_PENDING` из Ar, а не `ALREADY_STUDYING`;
    - `declineEnrollmentRequest`: без правил; `errors`: `NOT_FOUND`×2, `REQUEST_NOT_PENDING`; `emits: [requestDeclined]`;
    - проверка «поток идёт» при одобрении не нужна. Заявка создаётся только в `active`, поток с ждущей заявкой не завершить (решение 10), архив — только из `completed`. Инвариант закрепляет тест завершения.
15. **Гонка одобрения с записью в другой поток.** Защиты нет, как и сейчас у двух параллельных `enrollStudent` в разные потоки: замок `VersionedRepository` атомарен только для записи одного агрегата (`node_modules/dmg-core/src/app/uow/lock.ts`), общей версии у записей человека нет. Итог гонки — две живые записи; п. 20а и так снимает правило «одна живая запись». Новый механизм не вводим. Риск — в отчёт `dmg-security-auditor` и в итог фазы.
16. **Читатели статуса — решения:**

| Читатель | Что для заявки и отклонённой | Правка |
|---|---|---|
| `SchoolStudentDqs` (`school-student.dqs.ts:15–22`) | `isInProgress` → не живые | нет (п. 9 входа 20а) |
| `GroupBasesDqs` (`group-bases.dqs.ts:46–60`) | `studying` — только `isInProgress`; выпускник — `holdsAlumniBasis` → оснований нет; после одобрения есть `studying` | нет (п. 5) |
| `OwnStudentDqs` (`own-student.dqs.ts:18–50`) | `inStream` — самая новая запись, в том числе заявка (нужно Ф5, п. 8); `ordered` — заявка в истории | нет |
| `StreamMembersDqs.facts` / `studentsSettled` | заявка: `settled: false` → блокирует; отклонённая: `settled: true` | через `isTerminal` |
| `StreamMembersDqs.roster`, `GetStreamMembers` | только `isMember()` | да (решение 9) |
| `stream-content-sync.dcs.ts:69–70` | фильтр `isInProgress` → заявки нет в плане синхронизации | нет; первый шаг берётся при одобрении (решение 6) |
| `student-progress.dqs.ts:114` `awaitsOutcome` | `isInProgress` → `false` | нет |
| `stream-progress.dqs.ts:122` | строки строятся по `roster` → заявок нет | нет |
| `student-fate.dqs.ts:38, :47` (peer-review) | состав без заявок → прежнее поведение | нет |
| `student.json-repo.ts:46–49` `findStudying` (обход) | `isInProgress` → заявка не обходится, бездействия нет | нет (схема — из `StudentArDef.state`) |
| `student.json-repo.ts:56–58` `findGraduates` | `isGraduate` → нет | нет |
| `get-active-student.uc.ts:35` | `isInProgress` → заявки нет | нет (п. 9) |
| `get-student-by-user.uc.ts:36–38` | запасной `isTerminal()` начал бы отдавать отклонённую | `isTerminal() && isMember()` (п. 9 — ничего не добавлять) |
| `get-student-inactivity.uc.ts:42` | `inProgress: false` | нет |
| `group-facts.collector.ts:65, :114` | `isGraduate` | нет |
| `stream-launch.dcs.ts:41–47` | заявок в наборе не бывает | нет |
| `stream.policy.ts:55–61` `isStreamStudent` (`canReadContent`) | сейчас любая запись в потоке даёт чтение материалов, то есть и заявка, и отклонённая | да: `student.isMember()` |
| `get-stream-lesson-steps.uc.ts:50`, `get-stream-step.uc.ts:59` | `records.find(belongsToStream)` берёт первую запись: отклонённая раньше одобренной закроет доступ | `OwnStudentDqs.inStream(streamId)` (п. 3) |
| `frontend/app/src/study-record-states.ts:12` `Record<StudentStatus>` | обязательно для сборки | мост до Ф5: `requested → 'waiting'`, `declined → 'left'` |
| `frontend/learning/.../study-record-marks.ts:56, :66` | обязательно для сборки | `MARKS`: `requested '📨'`, `declined '🚫'`; `TEXTS` — метки агрегата («Заявка», «Заявка отклонена»); комментарий «шести статусов» → «каждого статуса» |
| `frontend/mentoring/.../student-outcome-standing.ts:26` | `default` → `studying`; экран итога недостижим (заявки нет в списке) | нет; Ф5 проверяет |
| `frontend/streams/.../stream-next.scode.ts:131, :167` | `noteFor` → «учится»; недостижимо (`canChooseNext` — только `completed`) | нет |
| `frontend/streams/.../stream-card.scode.ts:192` | `category === 'completed'` | нет |
| test-kit `mentoring-world` (:155 `Partial`, :162), `streams-students-world` (:80, :262), `learning-world` (:916), `runners/u7-bot/tests/worlds/invariants.ts:67` | `Partial` или узкие типы — сборка не ломается | нет |

17. **Запрос заявок — в Ф3** (решение оркестратора: Ф5 остаётся только UI). `listEnrollmentRequests` { streamId } → `{ requests: [{ studentId, userId, requestedAt }] }` — ждущие заявки потока, старые первыми. `type: 'query'`, `visible: true`, Policy `StreamPolicy.rules.canManage` (ментор потока или админ). Читает записи потока с `isRequested()` (через `StreamMembersDqs.facts()` или запрос репозитория — на выбор автора, без нового признака). Строка в тесте-перечне UC модуля.
18. **Авторы:**
    - `dmg-domain-author` (Opus): домен, Def UC (в том числе запрос заявок), Def wish (О-1), правки frontend `Record` для сборки, `stream.md` §2;
    - `dmg-api-author` (Opus): backend — `enroll-student.uc.ts` (`execute`), три новых UC и их регистрация, `get-student-by-user.uc.ts`, `get-stream-members.uc.ts`, `get-stream-lesson-steps.uc.ts`, `get-stream-step.uc.ts`, backend wish (если нужна правка); `student.json-repo.ts` правки не требует.

## Решения оркестратора (по вопросам черновика, 2026-12-08)

Очевидные, по `process/questions.md` §2; переиграть — правкой брифа до Green.

- **О-1. Желание поздно зачисленного.** `FulfillWishErDef.on` (`platform/domain/src/wish/wish/er/fulfill-wish.er.ts:18`) слушает и `requestApproved`: payload совпадает по `userId` и `moduleId`, связь `wish → stream` уже есть. Отклонено: «одобрение публикует и `enrolled`» — у события два смысла и лишнее уведомление ментору в Ф5; «ничего не делать» — принятого приглашали бы в следующие потоки.
- **О-2. Слово своего потока от того, кому уже поставлен итог** — по spec: ФР-7 только для `abandoned`; такой человек подаёт заявку, ментор отклоняет. Расширение правила потребовало бы второго текста ошибки; случай редкий, ментор в курсе.
- **О-3. Запрос заявок — в Ф3** (решение 17).
- **О-4. Доступ к материалам** — правка `isStreamStudent` и загрузки записи в двух UC материалов принята (решение 16): без неё заявка и отклонённая читают материалы потока.

## Шаги

- **`dmg-test-designer` (red, Sonnet high)** — запустить, убедиться, что падают:
  - **Ar `student.ar.test.ts`:**
    - `request` — статус `requested`, `steps: []`, `currentStepId` — первый шаг, `enrolledAt = at`; событие `requested` единственное;
    - таблица «вопросы» (:571): строки `requested` — категория `requested`, `inProgress`, `enrolled`, `terminal` = `false`, `isRequested` = `true`, `isMember` = `false`; `declined` — категория `declined`, `terminal` = `true`, `isMember` = `false`; знаки `[]`; `view().outcome.category`;
    - `approve`: `active`, один шаг `issued` — переданный первый (не из заявки), `activeSince = at`, `notices = []`, событие `requestApproved` с `moduleId`, `enrolled` нет; `inactiveDays(at + 5 дней) = 5`, хотя `enrolledAt` на 10 дней раньше; из `enrolled`, `active`, `abandoned`, `advanced`, `declined` → `REQUEST_NOT_PENDING`, состояние прежнее;
    - `decline`: `declined`, событие `requestDeclined`; из прочих → `REQUEST_NOT_PENDING`;
    - заявка и отклонённая: `activate` → `NOT_ENROLLED`, `drop` / `markAbandoned` → `NOT_STUDYING`, `complete` → `NOT_COMPLETABLE`, `startSession` / `completeStep` → `STUDY_CLOSED`; `needsInactivityNotice` — `false` через любое число дней;
    - `inactiveDays` у восстановленной записи: `activeSince` позже последнего шага — отсчёт от `activeSince`; раньше — от шага.
  - **Правила `student.rules.test.ts`:**
    - блок `streamEnrolling` (:48–62) переписать на `streamOpen`: `enrollment` и `active` — ok; `completed` и `archived` — `ENROLLMENT_CLOSED`;
    - `notLeftThisStream`: `abandoned` в этом потоке (и без `abandonDetails`) → `LEFT_THIS_STREAM`; в другом потоке, отклонённая, заявка — ok;
    - `noPendingRequest`: заявка в этом потоке → `REQUEST_PENDING`; в другом и отклонённая — ok;
    - `notStudyingElsewhere`: заявка или отклонённая в другом потоке — ok («заявка не мешает записи в другой поток»).
  - **UC `enroll-student.uc.test.ts`:**
    - идущий поток со словом, слово верное → исход `requested` со `studentId`; записан студент `requested` без шагов; событие только `requested`; запись пары обнулена и зарегистрирована раньше студента;
    - идущий поток без слова → `requested`, записи пары нет;
    - неверное слово в идущем потоке → `wrong_key`, студента нет; набор — `enrolled`, как раньше;
    - `completed` / `archived` → `ENROLLMENT_CLOSED`, слово не тратится; тест :154 разделить: «не в наборе» больше не значит отказ;
    - ждущая заявка → `REQUEST_PENDING`, ничего не записано, слово не тратится;
    - выбывший вводит слово своего потока (набор и идущий) → `LEFT_THIS_STREAM`, новой записи нет, попытка не записана (критерий 5);
    - отклонённая в этом потоке → новая запись `requested` (в потоке две записи);
    - заявка в потоке A, запись в поток B (набор) → `enrolled`;
    - живая запись в другом потоке + идущий поток → `ALREADY_STUDYING`;
    - ментор потока в идущем потоке → `MENTOR_CANNOT_ENROLL`;
    - блокировка в идущем потоке → `TOO_MANY_ATTEMPTS`;
    - порядок: закрыт → ментор → выбывший / ждущая → блокировка → живая запись → допуск → шаги → слово (дополнить тест :184 и :311).
  - **UC `approveEnrollmentRequest` (новый):**
    - ментор потока → `active`, первый шаг — текущий первый шаг снимка, `activeSince` = «сейчас», событие `requestApproved`, `enrolled` нет;
    - админ, не ментор → ok; сам подавший и посторонний → отказ Policy, ничего не записано;
    - у владельца живая запись в другом потоке → код `ALREADY_STUDYING` (п. 6 входа 20а), ничего не записано;
    - повторное «Принять» → `REQUEST_NOT_PENDING` (не `ALREADY_STUDYING`); отклонённая → `REQUEST_NOT_PENDING`;
    - снимок без шагов → `NO_STEPS`;
    - запись чужого потока → `STUDENT_NOT_FOUND`; потока нет → `STREAM_NOT_FOUND`;
    - `getStudentInactivity` через N дней после одобрения → N.
  - **UC `declineEnrollmentRequest` (новый):**
    - ментор или админ → `declined`, событие `requestDeclined`; не ментор и не админ → отказ;
    - повтор → `REQUEST_NOT_PENDING`;
    - затем `enrollStudent` → новая запись `requested` (критерий 2).
  - **UC `listEnrollmentRequests` (новый):** ментор и админ видят только ждущие заявки своего потока (без отклонённых, одобренных и записей других потоков), старые первыми; посторонний и студент — отказ.
  - **Wish:** `fulfillWish` реагирует на `requestApproved` — желание по модулю закрыто (тест ER по образцу теста на `enrolled`).
  - **Политика `student.policy.test.ts`:** `canDecideRequest` — ментор потока, админ — allowed; ментор другого потока, студент, гость — denied.
  - **Завершение потока:**
    - `stream.rules.test.ts`: заявка → `STUDENTS_IN_PROGRESS` с `{ userId, status: 'requested' }`; одна отклонённая → ok;
    - `stream-students.uc.test.ts` (:105): `completeStream` с ждущей заявкой → отказ, после отклонения — завершается;
    - `stream.errors.test.ts`: новый текст `STUDENTS_IN_PROGRESS`.
  - **Состав и чтения:**
    - `stream-members.dqs.test.ts`: `facts()` с заявкой, `memberFacts()` и `roster()` без заявки и отклонённой;
    - `get-stream-members` / `get-stream-progress` (backend): заявки нет, `summary.total` без неё;
    - `getStudentByUser`: только заявка или только отклонённая → `NOT_FOUND`;
    - `getActiveStudent`: заявка → пусто;
    - `getStudentInStream`: самая новая — заявка;
    - `SchoolStudentDqs`: заявка → не студент;
    - `GroupBasesDqs`: заявка → оснований нет, после одобрения — `studying`;
    - `inactivity-sweep.job.test.ts`: заявка не обходится.
  - **Материалы:** `GetStreamLessonSteps` для подавшего заявку и для отклонённого → отказ `canReadContent`; одобренный со старой отклонённой записью в том же потоке → доступ.
  - **Тесты-перечни (обновить):**
    - `stream.module.student.test.ts` — `STUDENT_UC` (:16–40) += `approveEnrollmentRequest`, `declineEnrollmentRequest`, `listEnrollmentRequests` (или перечень UC потока — по месту Def);
    - `student.errors.test.ts` — в регулярку (:17) добавить `requested`, `declined`; в список кодов — новые ошибки.
- **`dmg-domain-author` (Opus):** домен по решениям 1–11, 13–17, О-1, Def трёх UC; `contract.ts`, `stream.module.ts`; `stream.policy.ts` (`isStreamStudent`); frontend `Record` (решение 16); `stream.md` §2; `bun run scripts/agent-gate.ts`.
- **`dmg-api-author` (Opus):** backend по решениям 12, 14, 16, 17, О-1; `bun run docs:gen`, гейт, `bun run check`.
- **`dmg-data-keeper`, `dmg-security-auditor`, `dmg-reviewer` (Opus)** — по плану. Предмет проверки — разделы «Живые записи» и решения 13, 15.

## Было → станет

| Было | Станет |
|---|---|
| `STUDENT_STATUSES` — 6 статусов | + `requested`, `declined`; `MEMBER_STATUSES` — прежние 6 |
| Категории `completed / abandoned / in_progress` | + `requested`, `declined` |
| `isTerminal` = `!isInProgress` | `!isInProgress && !isRequested` (отклонённая — терминальна, заявка — нет) |
| `enrollStudent` в `active` → `ENROLLMENT_CLOSED` (`streamEnrolling`) | `streamOpen`: `active` → заявка, исход `requested`, событие `requested` |
| Повторное слово выбывшего создаёт вторую запись | `LEFT_THIS_STREAM`, записи нет |
| — | `approveEnrollmentRequest`, `declineEnrollmentRequest`, `listEnrollmentRequests`, `canDecideRequest`, события `requestApproved` и `requestDeclined` |
| `fulfillWish` — на `enrolled` | на `enrolled` и `requestApproved` |
| `inactiveDays` от последнего шага или зачисления | от позднего из последнего шага и `activeSince` |
| `getStreamMembers`, `roster` — все записи потока | только участники (`MEMBER_STATUSES`) |
| `canReadContent` — любая запись в потоке | запись-участник; запись — самая новая в потоке |
| `STUDENTS_IN_PROGRESS` «…есть студенты без исхода…» | «…без исхода или заявки без решения…» |

## Сохраняемое поведение

- **Набор:**
  - исход `enrolled`, событие `enrolled` единственное, попытки, блокировка и сброс по смене слова — без изменений;
  - отказы прежнего порядка (ментор, блокировка → живая запись → допуск → шаги → слово); неверное слово — `ok(wrong_key)` с записью пары; гонка первой пачки на паре — `VERSION_CONFLICT`.
- **Тексты не меняются:** `ENROLLMENT_CLOSED`, `ALREADY_STUDYING` (в том числе «в другом потоке» при живой записи в этом же), `MENTOR_CANNOT_ENROLL`, `TOO_MANY_ATTEMPTS`. Новых текстов «уже учишься» нет (п. 7 входа 20а).
- **Код `STUDENTS_IN_PROGRESS`** и подстрока «есть студенты без исхода» (`frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:547`).
- **Экраны в Ф3 не меняются.** Экран записи по-прежнему отключает слово в идущем потоке (`stream-enroll.scode.ts:47`), поэтому пользователь не может подать заявку до Ф5. Ответ `requested` экран уводит на `StreamEnroll` (`:59–61`) — мост до Ф5.
- **Тесты, закрепляющие состав:**
  - `platform/domain/src/stream/stream.module.student.test.ts` (`STUDENT_UC`);
  - `platform/domain/src/stream/student/student.ar.test.ts:571–600` (таблица вопросов и меток);
  - `platform/domain/src/stream/student/student.rules.test.ts:40–62`;
  - `platform/domain/src/stream/student/student.errors.test.ts`;
  - `platform/domain/src/stream/stream/stream.rules.test.ts:44–80`;
  - `backend/stream/src/stream/uc/stream-students.uc.test.ts:105`;
  - `backend/stream/src/student/uc/enroll-student.uc.test.ts:110, :154, :160, :184, :311`;
  - `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:530–547`.
  - Перечней событий и UC сборки, которые сломало бы добавление, нет: `runners/assembly/tests/u7-app.oplog.test.ts:366` проверяет «содержит».
- **Пересмотр тестов целиком (TST-08):**
  - `student.rules.test.ts` — блок `streamEnrolling` удаляется: что защищал (`active` → `ENROLLMENT_CLOSED`) → отменено ФР-1, покрыто `streamOpen`;
  - `enroll-student.uc.test.ts:154` («поток не в наборе — отказ») — переписывается на `completed` / `archived`;
  - строки удалений — в `summary.md`.

## Внешние зависимости

- `GetModulePrerequisiteUcDef` (course) — как сейчас, только при подаче; при одобрении допуск не перепроверяется (п. 1 входа 20а — только «нет живой записи»).
- **Модуль `wish`:** `FulfillWishErDef.on` += `requestApproved` (О-1); backend-реакция читает `userId` и `moduleId` из payload (`backend/wish/src/wish/er/fulfill-wish.er.ts:41`).
- **`peer-review`:** `create-student-campaign.er.ts` и `StudentFateDqs` читают `getStreamMembers` → без изменений (решение 9).
- **Telegram-сообщество (`open-school-student-group.community.ts:66–75`):** реагирует на `abandoned`; основание группы для одобренного — через `GroupBasesDqs`, без новой ветки (п. 5).
- Связь `dependsOn` новая не нужна.

## Сверка с «Вход от п. 20а»

| П. | Место в коде | Как соблюдено |
|---|---|---|
| 1 | `ApproveEnrollmentRequestUcDef.rules` ← `StudentRules.rules.notStudyingElsewhere` (`student.rules.ts:78–88`) | правило, а не `SchoolStudentDqs` в Ar или UC; Ф4 подключит то же |
| 2 | `StudentAr.outcomeCategory` / `isInProgress` (`student.ar.ts:242–259`) | заявка → `requested`, `isInProgress` `false`; `isRequested` — не признак «занят», его читают только `noPendingRequest`, `isTerminal` и запрос заявок |
| 3 | новые UC: вход `{ streamId, studentId }`, `findById` + `belongsToStream`; материалы — `OwnStudentDqs.inStream` | нет `getActiveStudent` / `getStudentByUser`; события и `activeSince` — на записи |
| 4 | `notLeftThisStream` — записи этого потока (`belongsToStream(stream.uuid)`) | не «у человека есть запись» |
| 5 | `GroupBasesDqs.bases` (`group-bases.dqs.ts:48`) | `studying` у одобренного через `isInProgress`, ветки нет |
| 6 | тесты одобрения | проверяют код `ALREADY_STUDYING` |
| 7 | `StudentErrors` | новых текстов «учишься в другом потоке» нет |
| 8 | `OwnStudentDqs.inStream` (`own-student.dqs.ts:18–29`), `GetStudentInStreamUcDef` | заявка — самая новая запись потока, видна Ф5; `getActiveStudent` не расширен |
| 9 | `get-active-student.uc.ts:35`, `get-student-by-user.uc.ts:36–38`, `school-student.dqs.ts:15` | заявка не живая; `getStudentByUser` — `isTerminal() && isMember()`, отклонённая не добавлена |

## Живые записи

- Новые статусы и `activeSince` (optional) старые записи читают как есть (D-36). Миграция не ожидается.
- **Риск отката:** после выкатки, как только в `students.json` появится `requested` или `declined`, предыдущий релиз не разберёт файл: `v.parse(Rows)` бросит исключение (`student.json-repo.ts:80–83`). Откат релиза — только с ручным решением по таким записям. `dmg-data-keeper` фиксирует это в отчёте.
- Проверить на сервере, только чтение (с разрешения Нурболата):
  - старые `abandoned` без `abandonDetails` — блокируют по ФР-7 так же;
  - пары «выбывший + новая запись в том же потоке» — сколько их и что вернёт `OwnStudentDqs.inStream` (самая новая);
  - пары с двумя записями в одном потоке — `GetStreamLessonSteps` / `GetStreamStep` переходят с «первой найденной» на «самую новую»: доступ к материалам не должен пропасть.

## Правила (ID)

- DOM-02, DOM-04, DOM-07, DOM-14 (вопросы и переходы — в `StudentAr`; DQS только читает);
- D-40 (правила зачисления и одобрения — `StudentRules`), D-72 (клиенты читают категорию, а не статус), D-45 (контракт без классов), D-36;
- ERR-01, API-03;
- TST-05, TST-08;
- CODE-04 (комментарии порядка правил, `isTerminal`, моста в `study-record-states.ts`);
- `process/rules.md` — классы с API.

## Документы

`dmg-core` не правится. Проект: `platform/domain/docs/stream.md` §2 — состояния «заявка» и «отклонена», «живая запись одна» с оговоркой о заявке. Фраза «вернуться — новое зачисление (… тот же, если он ещё в наборе)» (:20) заменяется: повторно в тот же поток нельзя, возвращает ментор (Ф4). `docs/state/**` — `bun run docs:gen`.

## Критерии приёмки

- Слово (или вход без слова) в идущем потоке → запись `requested` без шагов, исход `requested`, событие `requested`; в `completed` и `archived` — `ENROLLMENT_CLOSED` (критерий 1).
- «Принять» → `active` с первым шагом, `activeSince`, бездействие от одобрения. «Отклонить» → `declined`, повторная заявка — новой записью. Одобрение при живой записи в другом потоке — `ALREADY_STUDYING`. Не ментор и не админ — отказ (критерий 2).
- Повторное слово выбывшего → `LEFT_THIS_STREAM`, новой записи нет (критерий 5). Ждущая заявка → `REQUEST_PENDING`.
- Заявка не даёт основания в группе, не обходится Job бездействия, не мешает записи в другой поток, не видна в составе и прогрессе потока, не открывает материалы.
- Поток с ждущей заявкой не завершить; с отклонённой — завершить.
- Ментор видит ждущие заявки потока (`listEnrollmentRequests`); одобрение закрывает желание по модулю.
- Тесты-перечни обновлены; удалённые тесты — строками «что защищал → где покрыто» в `summary.md`.
- Отчёты `dmg-data-keeper` и `dmg-security-auditor` без `error`; `bun run docs:gen` без лишнего diff; `bun run check` и `agent-gate` зелёные.

## Отчёты

### Red — `dmg-test-designer` (Sonnet, high)

- Новые: `backend/stream/src/student/uc/{approve,decline}-enrollment-request.uc.test.ts`, `list-enrollment-requests.uc.test.ts` (падают на импорте — UC нет).
- Изменены: домен `stream/` (Ar, state, rules, errors, policy, `stream.rules`/`errors`/`policy`, `stream-members`/`group-bases`/`own-student`/`school-student` DQS, `stream.module.student`), backend (`enroll-student`, `get-student-by-user`, `get-active-student`, `get-student-in-stream`, `stream-students`, `get-stream-progress`, `get-stream-step`, `get-stream-lesson-steps`, `inactivity-sweep`), `backend/wish/.../fulfill-wish.er.test.ts`, frontend `study-record-states.test.ts`, `study-record-marks.test.ts`.
- Red по существу: схема не принимает `requested`/`declined`, нет методов, правил, ошибок, событий, UC; tsc — 198 ошибок, только в тестах. `stream.rules.test.ts` (заявка блокирует завершение, отклонённая нет) — зелёный характеризующий: правило не меняется, решает `settled`. `stream-card.scode.test.ts` — зелёный.
- Сверх брифа: тесты моста frontend, `student.state.test.ts` (статусы, `activeSince`), охранный тест выхода `getStreamMembers`. Имена: `ListEnrollmentRequestsUc`/`Def` в `student/uc/`, строка в `STUDENT_UC`; выход `{ requests: [{ studentId, userId, requestedAt }] }`; `STREAM_NOT_FOUND` для несуществующего потока.
- TST-08: блок `streamEnrolling` → `streamOpen` (`active → ENROLLMENT_CLOSED` отменено ФР-1); `enroll-student.uc.test.ts` — «не в наборе», «закрыт раньше слова», «блокировка» переписаны с `active` на `completed`/`archived`, порядок — восемь шагов.
- Дублей вне границ нет.
- Решения оркестратора по сомнениям: имена и место запроса — принять; `inactiveDays` без шагов от `activeSince` — верное прочтение решения 5; интеграционный сценарий «одобрение → `fulfillWish`» в `runners/assembly/tests/u7-app.student.test.ts` — дописывает `dmg-api-author`.

### Green домена — `dmg-domain-author` (Opus)

- Сделано по решениям 1–11, 14, 16, 17, О-1: `MEMBER_STATUSES`/`MemberStatus`, `activeSince`, ошибки и события, `StudentAr.request/approve/decline`, `isRequested`, `isMember` (через `MEMBER_STATUSES`), `isTerminal`, `inactiveDays`; правила `streamOpen`, `notLeftThisStream`, `noPendingRequest`; `canDecideRequest`; три Def UC; `StreamMemberFact`, `memberFacts()`, `roster` по `isMember`; текст `STUDENTS_IN_PROGRESS`; `isStreamStudent && isMember`; `GetStreamMembers` — `F.picklist(MEMBER_STATUSES)`; `fulfillWish.on += requestApproved` (backend wish правки не требует); мост frontend; `stream.md` §2. Backend — только `get-stream-members.uc.ts` → `memberFacts()`.
- Типизация red-тестов поправлена без смены смысла (`it.each([...X])`, `expect<string[]>`).
- Проверки: домен, frontend, wish — 3850 pass / 0 fail; backend/stream — 11 fail (зона `dmg-api-author`); u7-bot — 1 fail (эскалация 1).
- Эскалации и решения оркестратора:
  1. `runners/u7-bot/tests/e2e/stream-lifecycle.e2e.test.ts:354` проверяет старую подстроку «Сначала укажите исход для каждого» → ожидание правит `dmg-api-author` под новый текст `STUDENTS_IN_PROGRESS`.
  2. UI-11 (`arch:check`): UC `visible: true` без экрана до Ф5 → в Ф3 три UC `visible: false` (тест модуля — ожидание правится), в Ф5 включаются вместе с экранами (пункт в брифе Ф5). Отклонены: красный `arch:check` до Ф5; правка `dmg-ui`.
  3. ARC-12 (C-DEBT-62): «(О-1)» в названии describe `backend/wish/.../fulfill-wish.er.test.ts:231` → убрать.
- Сомнения приняты: `isMember` через `MEMBER_STATUSES` (один источник с составом потока); счётчик UC в комментарии `stream.module.ts` — оставлен.

### Green backend — `dmg-api-author` (Opus)

- `enroll-student.uc.ts` (`isEnrolling` → `enroll`, иначе `request`); реализации трёх UC (`approve` — первый шаг из текущего снимка, `userStudents` без самой записи; `list` — `findByStream` + `isRequested`, давние первыми) и регистрация; `get-student-by-user` — `isTerminal() && isMember()`; материалы — `OwnStudentDqs.inStream`.
- По решениям оркестратора: три Def — `visible: false` (UI-11), тест модуля поправлен; e2e `stream-lifecycle` — новая подстрока; «(О-1)» снято из теста wish; сценарий сборки «заявка → одобрение → желание `fulfilled`» в `u7-app.student.test.ts`; `docs:gen` — 18 файлов + 3 листа UC.
- Заготовки UC — руками: `gen uc` отказывает при готовом Def (и с `--adopt`).
- Проверки (оркестратор): гейт зелёный (28 пакетов), `bun run check` — 6642 + 5 pass / 0 fail, `arch:check` 0. Коммит 323e80b.
- Сомнения — на ревью: ветвление `execute` по `stream.isEnrolling()` (API-01; альтернатива — `StudentAr.admit`); отбор и порядок заявок в UC (альтернатива — `StreamMembersDqs.requests()`).

### Живые записи — `dmg-data-keeper` (Sonnet)

- По коду: новые статусы и `activeSince` (optional) старые записи читают как есть; `abandoned` без `abandonDetails` — участник; миграция не нужна. Смена выбора записи для материалов («первая в файле» → самая новая, `OwnStudentDqs.inStream`) меняет доступ, только если у пары в одном потоке несколько записей.
- Сервер (2026-12-08, один прогон только на чтение, разрешение Нурболата — herald `q_a77f4t07hm`), `streams/students.json`: 104 записи (`abandoned` 65, `advanced` 22, `active` 14, `not_advanced` 3); неизвестных статусов, `abandoned` без деталей, `activeSince`/`requested`/`declined` — 0; пар (человек, поток) с ≥2 записями — 0; людей с ≥2 живыми — 0. Миграция не нужна, доступ к материалам ни у кого не меняется.
- **Риск отката (подтверждён):** после первой `requested`/`declined` в `students.json` предыдущий релиз падает на `v.parse(Rows)` для всех чтений студентов (данные не теряются). Перед выкаткой — `bun run backup`; откат после первой заявки — только с ручной правкой таких записей (Нурболат). → в `summary.md` трека, раздел выкатки.
- Наблюдение: при равном `enrolledAt` `inStream` берёт более раннюю в файле — на данных 0 случаев.

### Безопасность — `dmg-security-auditor` (Opus)

- `error` нет. Подмена `streamId`/`studentId`, `listEnrollmentRequests`, порядок правил `enrollStudent`, читатели статуса — обхода нет. `visible: false` — только пометка графа: три UC вызываются транспортом уже сейчас.
- **major 1 — завершение потока «заявкой по кругу»:** поток без слова в `active` + повторная заявка сразу после отказа + `studentsSettled` → скрипт не даёт завершить поток. Вопрос Нурболату (herald `q_arwh6g7two`): A — оставить, защита словом (рекомендация); B — `completeStream` отклоняет ждущие; C — пауза после отказа.
- **major 2 — выпускник подаёт заявку в свой поток:** `inStream` берёт заявку (затем отклонённую) → `ACCESS_DENIED` к материалам своего потока, ломаются «что дальше» и карточка. Подтверждено временным тестом. **Решение оркестратора (переигрывает О-2):** заявку в поток, где у человека уже есть запись-участник с итогом, запрещает правило записей этого потока — новая ошибка (итог в этом потоке уже есть); `abandoned` — по-прежнему `LEFT_THIS_STREAM`. Тогда у пары (человек, поток) заявка возможна только без записи-участника, и самая новая запись не скрывает участника.
- **minor — одобрение в завершённом потоке** (гонка `enrollStudent` ↔ `completeStream`, общего замка нет): `approveEnrollmentRequest.rules` += `streamOpen` (заявки в наборе не бывает, значит фактически «поток идёт»); тест «заявка в `completed` → одобрение запрещено». `decline` — без правил.
- info: решение 15 — принятый риск; две параллельные заявки одной пары — второе одобрение `ALREADY_STUDYING`; утечка «`studentId` в потоке» через порядок `load` → Policy — как у `markAbandoned`, состав потока открыт.

### Ревью — `dmg-reviewer` (Opus)

- `error` нет; решения 1–17, О-1…О-4 и «Вход от п. 20а» пп. 1–9 соблюдены.
- major (TST-08/09) — дубли и зеркала Def: `stream.module.student.test.ts` :168, :191, :210, :224 (порядок `rules`/`policy`/`emits`/`errors`, `safeParse` выхода `getStreamMembers`); `enroll-student.uc.test.ts` — :321, :342, :356, :411, :420, :428, :434, :598, :470, :477, `it.each` по двум статусам :172, :183, :445 (матрица — в правиле); `fulfill-wish.er.test.ts` :232, :239, :252, :280 (оставить :265 и сквозной в сборке); `student.state.test.ts:95–116` «перечни статусов».
- minor: отбор и порядок заявок в UC → `StreamMembersDqs.requests()` со вторичным ключом `uuid` (API-01); `userStudents` в `approve` — в `fetch`, не в `load` (use-case.md §3, D-58); мелкие дубли (approve :102, :163; decline :107, :157; `enroll` :386; `get-stream-step` :94; `own-student.dqs` :74, :86; `stream-members.dqs` :109; `get-student-by-user` :75; `get-active-student` :75; `group-bases.dqs` :82; `student.rules` :128, :285; `list-enrollment-requests` :95 — тест фейка); `inactivity-sweep.job.test.ts:78` и approve — шаг выдан в момент `activeSince`, тест не доказывает поле; литералы текстов в `student.errors.test.ts` :25, :37 и `student.state.test.ts:133`; `stream.md` :21, :23 — «в каждый поток», абзац о возврате — к Ф4.
- Сомнения авторов: ветвление `isEnrolling` в `enroll` — оставить (use-case.md §6); `isMember` через `MEMBER_STATUSES` — оставить; две фабрики `enroll`/`request` (aggregate.md §5) — кандидат в долг.

### Решения оркестратора — круг правок

1. Тесты — удалить всё, что ревьюер назвал (major и minor), кроме тестов, которые остаются единственным покрытием поведения после удаления; брифовые сценарии «ментор / блокировка / живая запись в идущем» покрыты тестом порядка :210 — удаляются (TST-08 сильнее раздела «Шаги»). `student.errors.test.ts` — литералы новых текстов удалить, тест «нет сырого статуса» оставить. Строки удалений — в `summary.md` (оркестратор).
2. `StreamMembersDqs.requests()` — ждущие заявки потока, давние первыми, вторичный ключ `uuid`; UC `listEnrollmentRequests` — через него.
3. `approveEnrollmentRequest`: `userStudents` — в `fetch`; `rules` += `streamOpen` (security minor; тест «заявка в `completed` → одобрение запрещено», код `ENROLLMENT_CLOSED`).
4. **Выпускник и свой поток (security major 2, переигрывает О-2):** новое правило `notFinishedThisStream` сразу после `notLeftThisStream` — запись этого потока с категорией `completed` → новая ошибка `FINISHED_THIS_STREAM` (conflict) «Ты уже прошёл этот поток — записаться в него снова нельзя»; в `EnrollStudentUcDef.rules` и `errors`, комментарий порядка. Тест UC: выпускник вводит слово своего потока → отказ, записи нет, попытка не записана; материалы выпускника не меняются.
5. `inactivity-sweep.job.test.ts:78` и тесты approve — данные, где без `activeSince` результат был бы иным, либо честное название.
6. `stream.md` :21, :23 — по ревью.
7. Две фабрики `enroll`/`request` → долг `C-DEBT` (оркестратор).
8. Завершение потока при ждущих заявках (security major 1) — ждёт ответа Нурболата (`q_arwh6g7two`, «Жди меня»).
9. **Ответ Нурболата (`q_arwh6g7two`, herald):** завершение потока — вариант A (оставить, защита словом); риск «заявка по кругу» у потока без слова — в итог фазы.
10. **Причина отказа (Нурболат, herald, дополнение spec ФР-1а):** `declineEnrollmentRequest` вход += `reason` — обязательный текст, обрезка пробелов, пустой → ошибка валидации входа; длина — до 500 символов. Хранится в записи: `StudentState.declineReason` (`v.optional`, ставится только при `decline`). Событие `requestDeclined` += `reason` (для уведомления заявителю в Ф5). `StudentAr.decline(reason, at)`. Тесты: Ar — причина в снимке и событии; UC — без причины / пустая / из пробелов → отказ, ничего не записано; с причиной — запись и событие с причиной. Повторная заявка после отказа — новая запись без `declineReason`.

### Green круга правок — `dmg-test-designer` (Sonnet) + `dmg-domain-author` (Opus)

- Тесты: дубли и зеркала Def удалены (таблица — `summary.md`); red — `requests()`, approve в `completed`, `notFinishedThisStream`, причина отказа, бездействие от `activeSince` на данных, где без поля результат иной.
- Код: `StreamMembersDqs<R>.requests()` (обобщён по образцу `OwnStudentDqs`); approve — `userStudents` в `fetch`, `rules` += `streamOpen`; `FINISHED_THIS_STREAM` и `notFinishedThisStream`; `declineReason`, `decline(reason, at)`, `requestDeclined.reason`, вход `reason` (`DeclineReasonVo`: `transform(trim)` → `nonEmpty` → `maxLength(500)`; `v.trim()` не переводится в JSON Schema — в схеме входа лимита не видно, проверяет сервер); `stream.md` §2; `docs:gen`.
- Оркестратор: `LEFT_THIS_STREAM` «вернуться можно через ментора» — оставлен (текст spec ФР-7; возврат — Ф4 того же трека, до выкатки). `declineReason` виден в выходах UC записи (заявителю — по spec).
- `bun run check` — 6614 + 5 pass / 0 fail. Коммит ec1e6ad.
