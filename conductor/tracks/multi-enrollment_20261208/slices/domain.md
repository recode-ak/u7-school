# Бриф среза: stream/domain — домен и DQS (Ф1)

**Назначение:** постановка Ф1 трека `multi-enrollment_20261208`: снять правило «одна живая запись», дать DQS вопросов с областью, развести уход из группы и занятие по записям. Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-api-author`, `dmg-reviewer`.

Входы: [spec](../spec.md) (ФР-1, ФР-2, ФР-3, ФР-8; приёмки 1–4, доменная часть 10), [plan](../plan.md) Ф1, заготовка `roadmap/multi-enrollment.md` § 3–4 (удалена в конце трека, есть в git). Узлы — `docs/state/open-school/stream/` (страницы `enrollStudent`, `approveEnrollmentRequest`, `reinstateStudent`, `acceptGroupLeave`, `startSession`, `returnSession`, `leftGroup`, `sessionClosed`); путь к коду ниже — по строке «Код:».

## Расхождения spec с кодом

1. **ФР-1 не называет правило «не учится в этом потоке».** Сейчас повторную запись при живой записи в **этом же** потоке отсекает только `notStudyingElsewhere`: `student.rules.test.ts:342-351` («поток значения не имеет: живая запись в этом же потоке тоже отказ»), `enroll-student.uc.test.ts:221`, `reinstate-student.uc.test.ts:297-304` («вернувшийся: слово своего потока — ALREADY_STUDYING»). Остальные правила (`notLeftThisStream`, `notFinishedThisStream`, `noPendingRequest`, `student.rules.ts:75-137`) живую запись этого потока не ловят. Без замены снятие правила даст вторую запись в тот же поток, а приёмка 1 требует отказа. Решение 1 вводит правило.
2. **ФР-8 называет только «Начать занятие».** «Вернуть занятие» (`StudentAr.returnSession`, `student.ar.ts:1009-1036`) тоже снова открывает занятие. Если в другом потоке занятие уже идёт, открытых станет два, и инвариант приёмки 10 («открыто не больше одного») нарушится. Решение 5 охватывает и возврат.
3. **ФР-2: «остальные места условий не повторяют».** `GroupBasesDqs.bases()` проверяет `records.some(isInProgress)` (`group-bases.dqs.ts:25`), то есть повторяет `isStudent()`. Основания по школе вынесены за рамки (spec «За рамками», `roadmap/schools-system.md:71`). Там это место станет `isStudentOf(schoolId)`. В Ф1 не трогать (решение 3).

## Границы

**Правим:**
- домен `platform/domain/src/stream/`: `student/student.rules.ts`, `student/student.errors.ts`, `student/student.ar.ts` (новый метод, комментарий `noteLeftGroup`), `student/student.types.ts` (новый VO), `student/student.events.ts` (описание `sessionClosed`), `student/uc/{enroll-student,approve-enrollment-request,reinstate-student,accept-group-leave,start-session,return-session}.uc.ts`, `stream/stream.ar.ts` (вопрос о школе), `school-student.dqs.ts`, новый `session-switch.dcs.ts`, `index.ts` (экспорт DCS), комментарии D-40 в `own-student.dqs.ts`, `group-bases.dqs.ts`, `group-exclusions.dqs.ts`;
- прикладной слой `backend/stream/src/student/uc/`: `approve-enrollment-request.uc.ts`, `reinstate-student.uc.ts`, `accept-group-leave.uc.ts`, `start-session.uc.ts`, `return-session.uc.ts`;
- тесты этих файлов и `stream.module.student.test.ts`;
- сгенерированное: `bun run graph`, `bun run docs:gen` (`docs/state/`). Без этого `check` красный: в нём есть `docs:gen --check`.

**Не трогать (Ф2):** `getActiveStudent`, `getStudentByUser` (`backend/stream/src/student/uc/get-active-student.uc.ts`, `get-student-by-user.uc.ts`), Policy `canReadActive`, экраны `stream-card`, `stream-enroll`, `stream-enrolled`, e2e бота. **`StudentErrors.ALREADY_STUDYING` остаётся в группе ошибок** (`student.errors.ts:52-56`): её `label` читают `platform/ui/src/streams/enroll-in-stream/stream-enroll.screen.ts:297` и `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.ts:60`. Из `errors` трёх UC её убирают уже в Ф1 (решение 1).
**Не трогать (Ф3):** экраны занятия и хаба (строка «Занятие в потоке «A» завершено»), `platform/domain/docs/stream.md`, `school.md`, `docs/decisions.md`.
**Не трогать вообще:** `dmg-core`, `dmg-ui`, `data/`, `GroupBasesDqs` и сборщик фактов группы (школьный фильтр оснований относится к треку модуля школ).

## Решения брифа

1. **Правила записи.** Удалить `notStudyingElsewhere` (`student.rules.ts:164-179`, ключ в `RulesDef` `:235`) из `rules` и `errors` трёх UC: `enroll-student.uc.ts:61,89`, `approve-enrollment-request.uc.ts:125,138`, `reinstate-student.uc.ts:170,182`. Ввести правило `StudentRules.rules.notStudyingThisStream` (label «Не учится в этом потоке») и ошибку `StudentErrors.STUDYING_THIS_STREAM` (код `STUDENT_STUDYING_THIS_STREAM`, `kind: 'conflict'`, label «Ты уже учишься в этом потоке», description «У пользователя уже есть живая запись — зачислен или учится — в этом потоке: вторую запись в тот же поток не заводят.»). Проверка: запись пользователя в этом потоке (`belongsToStream`) и живая (`isInProgress`). Так набор «этот поток» становится полным: заявка → `noPendingRequest`, живая → новое правило, ушёл → `notLeftThisStream`, прошёл → `notFinishedThisStream`, отклонённая не мешает.
   - **Место в порядке:** сразу после `noPendingRequest`, до `attemptsAvailable`. Это следует принципу, записанному в коде (`enroll-student.uc.ts:49-53`, `student.rules.ts:212-221`): окончательные факты о записях этого потока идут раньше временной блокировки. Порядок остальных правил не меняется. Единственное наблюдаемое отличие: у человека с живой записью в этом потоке **и** блокировкой слова раньше был `TOO_MANY_ATTEMPTS`, теперь будет `STUDYING_THIS_STREAM`. Через UI это недостижимо: запись этого потока в учёбе — отдельное состояние экрана (`stream-enroll.scode.ts:51-53`).
   - Правило подключается **только к `enrollStudent`**. В одобрении и возврате второй живой записи в том же потоке не бывает: заявку в поток с живой записью не подать (новое правило), в покинутый поток — тоже (`notLeftThisStream`).
   - Описания UC переписать без «живой записи / учится в другом потоке»: `EnrollStudentUcDef.description` (`:43`) — «…что он не учится в этом потоке, не выбывал…»; `ApproveEnrollmentRequestUcDef.description` (`:117`) — без «или человек учится в другом потоке»; `ReinstateStudentUcDef.description` (`:162`) — так же. JSDoc трёх Def (`:34-38`, `:105-112`, `:152-157`) и шапку правил (`student.rules.ts:212-221`) переписать под новый порядок.
2. **`findByUser` в одобрении и возврате не нужен.** После снятия правила контекст `rules` одобрения (`streamOpen`, `streamHasSteps`) и возврата (`streamRunning`) — только `stream` из `Loaded`. Удалить `fetch` и `Fetched` в `backend/stream/src/student/uc/approve-enrollment-request.uc.ts:20-21,51-55` и `reinstate-student.uc.ts:97-98,127-131`, а также пояснения про «свою запись» (`:24-28`, `:101-104`).
3. **Форма DQS (ФР-2): записи вместе с потоками**, по образцу `PassedModulesDqs` (`passed-modules.dqs.ts:12-16`). Карту «поток → школа» не заводить: это новый тип, а потоки у вызывающих уже есть или читаются одним `streams.findByIds`.
   - `SchoolStudentDqs<R extends ReadonlyAr<StudentAr>>` — `constructor(records: readonly R[], streams: readonly ReadonlyAr<StreamAr>[])`:
     - `live(): R[]` — живые записи (`isInProgress`) в порядке входа;
     - `liveIn(schoolId: string): R[]` — живые записи, чей поток (среди переданных) принадлежит школе. Запись без своего потока среди переданных пропускается, как в `PassedModulesDqs.moduleIds()`;
     - `isStudent(): boolean` — `live()` не пуст;
     - `isStudentOf(schoolId: string): boolean` — `liveIn(schoolId)` не пуст.
   - `liveRecord()` удалить (`school-student.dqs.ts:14-17`), JSDoc класса переписать: убрать «не больше одной», `notStudyingElsewhere`, D-40.
   - Школа потока — новый вопрос `StreamAr.belongsToSchool(schoolId: string): boolean`, парный к `StudentAr.belongsToStream` (DOM-04: вопрос, а не геттер поля). Поле `schoolId` в записи не заводить (ФР-2).
   - Кто вызывает сейчас: `liveRecord()` вызывает только `AcceptGroupLeaveUc.load` (`accept-group-leave.uc.ts:61-64`) и переходит на `liveIn`. `isStudent()` вызывает только `notStudyingElsewhere` (удаляется). После Ф1 у `live`, `isStudent`, `isStudentOf` рабочих вызовов нет: это контракт для трека модуля школ (spec ФР-2, приёмка 3).
   - `GroupBasesDqs` (`group-bases.dqs.ts:25`) не переводить: см. расхождение 3.
4. **Уход из группы (ФР-3): `noteLeftGroup` на каждой живой записи школы.** Потребитель события `leftGroup` один — уведомление `studentGroupLeft` (`platform/ui/src/streams/manage-stream/student-group-left.notification.ts:26-42`). Получателей оно берёт через `ListStreamGroupRecipientsUcDef` по `streamId` из payload: это ментор потока и организаторы школы, текст называет поток. Если отметить одну запись, ментор второго потока не узнает, что его студент вышел из группы. Поэтому событие идёт по каждой живой записи: каждый ментор получает одно сообщение о своём потоке, организатор — по одному на поток, и в каждом назван свой поток. Это не дубли.
   - `AcceptGroupLeaveUc.load` (`backend/stream/src/student/uc/accept-group-leave.uc.ts:60-64`): `students.findByUser(userId)` → `streams.findByIds(уникальные streamId записей)` → `new SchoolStudentDqs(records, streams).liveIn(this.resolve.schoolId)`. `Loaded` содержит `students: readonly StudentAr[]`. `execute` для каждой записи вызывает `noteLeftGroup(at)` и `uow.register`. Пустой список даёт пустой успех, как сейчас. Цикл идёт по ответу DQS, а не по `if` над состоянием (API-01).
   - `AcceptGroupLeaveUcDef.description` (`platform/domain/src/stream/student/uc/accept-group-leave.uc.ts:18`) и JSDoc (`:6-12`): «у каждой живой записи в потоках школы публикует leftGroup». Комментарий `StudentAr.noteLeftGroup` (`student.ar.ts:784-788`): «живые записи школы выбирает вызывающий (`SchoolStudentDqs.liveIn`)».
   - Членство в группе этот UC не меняет. Член группы один на школу и человека (`GroupParticipantId.of(schoolId, userId)`), основание `studying` даёт любая живая запись (`GroupBasesDqs`). Приёмка 4 закрепляется тестами DQS группы (тесты C1, C2).
5. **ФР-8: автосмена занятия — DCS над записями человека, без события и реакции.** D-41 разбирает межмодульный побочный эффект, а здесь обе записи — агрегаты своего модуля. Поэтому это мутация нескольких агрегатов, то есть DCS (DOM-06) в одной UoW. Реакция на событие не подходит: она открыла бы окно с двумя открытыми занятиями, и UC не смог бы отдать строку для экрана.
   - **Ar:** новый метод `StudentAr.endSessionOnSwitch(at: Timestamp): Result<SessionSummary | undefined, never>`. Если занятие живое, оно закрывается ровно как в `endSession` (`student.ar.ts:963-981`): `closedBy: 'self'`, событие `sessionClosed` (`closedBy: 'self'`) с итогом, ответ — итог. Если занятие открыто, но таймер истёк (Job ещё не закрыл), оно закрывается по таймеру без события, как прежнее занятие в `startSession` (`:952-956`; `StudySessionLog.closed` сам даёт `timeout` для истёкшего, `study-session-log.ts:315-326`). Ответ — `undefined`. Если открытого занятия нет или запись не живая, изменений нет и ответ `undefined`. Новый `closedBy` не заводить: значения состояния (`STUDY_SESSION_CLOSERS`, `student.state.ts:64-70`) и события остаются прежними, данные не меняются. Описание `sessionClosed` (`student.events.ts:202`): «…сам студент (self — «Закончить» или начало занятия в другом потоке)…».
   - **DCS** `SessionSwitchDcs` (`platform/domain/src/stream/session-switch.dcs.ts`; заготовка — `bun run gen dcs stream session-switch`, сначала без `--write`): `constructor(target: StudentAr, others: readonly StudentAr[])`. Методы:
     - `startSession(at): Result<{ answer: { startedAt; reused; closedElsewhere? }; changed: readonly StudentAr[] }, ошибки StudentAr.startSession>`;
     - `returnSession(at): Result<{ answer: { idleMinutes; closedElsewhere? }; changed }, ошибки StudentAr.returnSession>`.
     - Порядок: сначала операция над `target`. При отказе сразу возвращается отказ, `others` не тронуты. Затем у каждой записи из `others` с `hasOpenSession()` вызывается `endSessionOnSwitch(at)`, запись попадает в `changed`, её итог даёт `closedElsewhere`. Момент `at` один на обе записи. Образец «DCS отдаёт изменённых, регистрирует вызывающий» — `StreamLaunchDcs.launch` (`stream-launch.dcs.ts:33-55`).
   - **VO** `ClosedElsewhereVo` в `student.types.ts`: `{ streamId: F.uuid('потока закрытого занятия'), ...SessionSummaryVo.entries }`.
   - **Def:**
     - `StartSessionUcDef` (`start-session.uc.ts:27-36`): `output` получает `closedElsewhere: v.optional(ClosedElsewhereVo)`, `emits: [StudentEvents.sessionClosed]`;
     - `ReturnSessionUcDef` (`return-session.uc.ts:26-36`): то же. JSDoc и `description` обоих — «закрывает открытое занятие в другом потоке человека с итогом, как «Закончить»».
     - Строку экрана «Занятие в потоке «A» завершено» строит Ф3 по `closedElsewhere.streamId` (название читает `GetStreamUcDef`). UC отдаёт `streamId` и итог, без названия.
   - **UC** (`backend/stream/src/student/uc/start-session.uc.ts`, `return-session.uc.ts`): `load` остаётся как есть (контекст `isSelf`). Новый `fetch` после права: `students.findByUser(student.view().userId)` без самой записи (тот же приём, что удаляется из одобрения в решении 2). `execute` вызывает DCS, затем **регистрирует сначала `changed`, потом `target`** и возвращает `answer`.
   - **Атомарность** (D-15: UoW пишет по очереди в порядке регистрации, отката нет; `node_modules/dmg-core/src/app/uow/unit-of-work.ts:120-160`):
     - конфликт версии на записи A — ничего не записано, `VERSION_CONFLICT`;
     - конфликт на B после записи A — A закрыта (`sessionClosed` опубликовано), B не открыта, `VERSION_CONFLICT`; повтор открывает B, закрывать уже нечего.
     - Порядок «сначала закрыть» гарантирует, что частичная запись не оставит двух открытых занятий. Обратный порядок оставил бы. Принятый риск — следующий абзац.
   - **Гонка:** два одновременных «Начать» в A и B с разных устройств могут открыть оба занятия (каждое читало состояние без другого). Это редкость. Следующее «Начать» или Job таймера закроет лишнее. Решение принято, в долг не записывается. Пересмотреть при общей блокировке записей человека.
   - **Почему и возврат.** Иначе приёмка 10 нарушается через кнопку «Вернуть занятие» (расхождение 2). Смысл кнопки тот же, что у «Начать»: последнее действие человека побеждает. Покажет ли уведомление `sessionTimedOut` строку о закрытии B, решает Ф3. Переиграть: убрать `returnSession` из DCS, это одна правка UC и теста.
6. **Ссылки на D-40 в комментариях DQS** заменить на DOM-07 (DQS только читает): `school-student.dqs.ts:5`, `own-student.dqs.ts:5`, `group-bases.dqs.ts:6`, плюс `group-exclusions.dqs.ts:8` — та же ошибка в том же модуле. D-40 касается правила и Policy, к выбору записей он не относится. Ссылки в `stream-group-recipients.dqs.ts:6` и `abandonment-recipients.dqs.ts:7` стоят вместе с DOM-15 и по делу — их не трогать.
7. **Экспорт.** `SessionSwitchDcs` экспортируется из `platform/domain/src/stream/index.ts`, в `contract.ts` его нет (D-45). В список «контракт не экспортирует» в `stream.module.student.test.ts:179-203` добавить `SessionSwitchDcs` и `SchoolStudentDqs`.

## Шаги

1. **`dmg-test-designer`** (Sonnet): red-тесты по списку «Критерии приёмки» ниже, удаления и переписи по таблице TST-08. Запустить, убедиться, что красные по существу (нет метода, экспорта или правила; `ALREADY_STUDYING` вместо успеха), а не из-за опечатки. Тесты C1, C2 и строки D-45 — характеризация: они зелёные сразу, и это отмечается в отчёте.
2. **`dmg-domain-author`** (Sonnet): решения 1, 3 (домен), 4 (Def и комментарии), 5 (Ar, VO, DCS, Def), 6, 7. TDD по тестам домена: `platform/domain/src/stream/**`.
3. **`dmg-api-author`** (Sonnet): решение 2, `AcceptGroupLeaveUc` (решение 4), `StartSessionUc` и `ReturnSessionUc` (решение 5). Затем `bun run graph`, `bun run docs:gen`, `bun run scripts/agent-gate.ts`, `bun run check`.
4. Строки удалённых тестов (таблица TST-08) оркестратор переносит в `summary.md` «Удалённые тесты».

## Было → станет

### Домен

| Def / класс | Было | Станет |
|---|---|---|
| `StudentRules` (`student.rules.ts`) | `notStudyingElsewhere` (`:164-179`): любая живая запись → `ALREADY_STUDYING` | правила нет; `notStudyingThisStream`: живая запись в **этом** потоке → `STUDYING_THIS_STREAM` |
| `StudentErrors` (`student.errors.ts`) | `ALREADY_STUDYING` (`:52-56`) | `ALREADY_STUDYING` остаётся до Ф2 (читают экраны); новая `STUDYING_THIS_STREAM` |
| `EnrollStudentUcDef` | `rules` … `attemptsAvailable`, `notStudyingElsewhere`, … (`:54-64`); `errors` с `ALREADY_STUDYING` | `rules` … `noPendingRequest`, `notStudyingThisStream`, `attemptsAvailable`, `prerequisitePassed`, `streamHasSteps`; `errors`: `−ALREADY_STUDYING`, `+STUDYING_THIS_STREAM` |
| `ApproveEnrollmentRequestUcDef` | `rules`: `streamOpen`, `notStudyingElsewhere`, `streamHasSteps`; `errors` с `ALREADY_STUDYING` | `rules`: `streamOpen`, `streamHasSteps`; `errors` без `ALREADY_STUDYING` |
| `ReinstateStudentUcDef` | `rules`: `streamRunning`, `notStudyingElsewhere`; `errors` с `ALREADY_STUDYING` | `rules`: `streamRunning`; `errors` без `ALREADY_STUDYING` |
| `SchoolStudentDqs` | `(records)`: `liveRecord()`, `isStudent()` | `(records, streams)`: `live()`, `liveIn(schoolId)`, `isStudent()`, `isStudentOf(schoolId)` |
| `StreamAr` | — | `belongsToSchool(schoolId): boolean` |
| `StudentAr` | `endSession` (`:963`), `noteLeftGroup` (`:789`) | новый `endSessionOnSwitch(at)`; комментарий `noteLeftGroup` |
| `SessionSwitchDcs` | — | новый: `startSession(at)`, `returnSession(at)` → `{ answer, changed }` |
| `ClosedElsewhereVo` (`student.types.ts`) | — | `{ streamId, startedAt, endedAt, durationMinutes, steps }` |
| `StartSessionUcDef` | `output {startedAt, reused}`, `emits: []` | `+closedElsewhere?`, `emits: [sessionClosed]` |
| `ReturnSessionUcDef` | `output {idleMinutes}`, `emits: []` | `+closedElsewhere?`, `emits: [sessionClosed]` |
| `AcceptGroupLeaveUcDef` | «у живой записи» | «у каждой живой записи в потоках школы» (только тексты) |
| `StudentEvents.sessionClosed` | описание self/program_end | в описание добавлено «или начало занятия в другом потоке»; схема прежняя |

### Прикладной слой (`backend/stream/src/student/uc/`)

| Реализация | Было | Станет |
|---|---|---|
| `ApproveEnrollmentRequestUc` | `fetch` → `findByUser` без самой заявки (`:51-55`) | `fetch` и `Fetched` удалены |
| `ReinstateStudentUc` | то же (`:127-131`) | `fetch` и `Fetched` удалены |
| `EnrollStudentUc` | — | без изменений: `userStudents` нужен остальным правилам, `userStreams` — `PassedModulesDqs` |
| `AcceptGroupLeaveUc` | `load`: `liveRecord()` → одна запись или `undefined` | `load`: записи + их потоки → `liveIn(resolve.schoolId)`; `execute`: `noteLeftGroup` и `register` каждой |
| `StartSessionUc` | `load` → `student.startSession` → `register` | + `fetch` (другие записи человека); `execute` → `SessionSwitchDcs.startSession` → `register(changed…)`, затем `register(target)` |
| `ReturnSessionUc` | `load` → `student.returnSession` → `register` | то же через `SessionSwitchDcs.returnSession` |

## Сохраняемое поведение

- **Запись:** коды и порядок прежних отказов не меняются (`ENROLLMENT_CLOSED` → `MENTOR_CANNOT_ENROLL` → `LEFT_THIS_STREAM` → `FINISHED_THIS_STREAM` → `REQUEST_PENDING` → [новое] → `TOO_MANY_ATTEMPTS` → `PREREQUISITE_NOT_PASSED` → `NO_STEPS`). Слово сверяется в `execute` последним, отказ правила попытку не тратит. Исходы `enrolled`, `requested`, `wrong_key` и события `enrolled` / `requested` прежние.
- **Одобрение:** повтор даёт `REQUEST_NOT_PENDING` (теперь от Ar, а не потому, что своя запись не считается). `ENROLLMENT_CLOSED`, `NO_STEPS`, `ACCESS_DENIED` прежние. Событие `requestApproved`, первый шаг из снимка.
- **Возврат:** повтор даёт `NOT_ABANDONED`. `RETURN_CLOSED` и `ACCESS_DENIED` прежние. Событие `reinstated`, шаг возобновления по `StudentReinstatementDcs`.
- **Уход из группы:** при одной живой записи — ровно одно событие `leftGroup` с прежним payload `{studentId, userId, streamId}`. Статус записи не меняется, версия +1. Выбывший или человек без записей — пустой успех без событий и записи. Вызывающий — только система (`UNAUTHORIZED` для пользователя).
- **Занятие:** если открытого занятия в других записях нет, выход `startSession` и `returnSession` побайтно прежний (`closedElsewhere` отсутствует), событий нет. Отказы `NOT_FOUND`, `STUDY_CLOSED`, `STREAM_NOT_STARTED`, `NOTHING_TO_RETURN`, `RETURN_EXPIRED`, `SESSION_SUPERSEDED`, `ACCESS_DENIED` прежние, и при отказе другие записи не трогаются.
- **Тексты для UI:** новых текстов на экранах нет. `STUDYING_THIS_STREAM.label` экран записи не показывает: запись этого потока в учёбе — отдельное состояние (`stream-enroll.scode.ts:51-53`).
- **Тесты, закрепляющие состав** (найдены grep по `*.test.ts`):
  - `platform/domain/src/stream/stream.module.student.test.ts:16-44,90-123` — список UC не меняется: новых UC нет, `getActiveStudent` и `getStudentByUser` уходят в Ф2. `:178-203` — список D-45, решение 7;
  - `platform/domain/src/stream/student/student.errors.test.ts:4-23` — список кодов без сырого статуса: добавить `STUDYING_THIS_STREAM`, по желанию автора тестов;
  - `runners/u7-bot/src/ui/open-school-communities.community.test.ts:58-62` — проводка сигнала к `acceptGroupLeave`, не меняется;
  - `runners/assembly/tests/u7-app.school.test.ts:124-158` — `leftGroup` на шине: поток теста со `schoolId` `a0000000-…01` совпадает с `U7_SCHOOL_ID` (`runners/assembly/src/school/school.ts:4`), поэтому тест остаётся зелёным. Если покраснеет — это сигнал о сверке школы, см. «Риски»;
  - `runners/assembly/tests/u7-app.student.test.ts:203` — `sessionClosed` один раз на `completeStep`, одна запись — не задет;
  - вне границ Ф1, остаются зелёными на фейках, удаляет Ф2: `frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts:293`, `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts:913` (отказ `ALREADY_STUDYING` от одобрения и возврата теперь недостижим), `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:266,453-471,848`.

## Пересмотр тестов модуля (TST-08)

| Тест | Судьба | Что защищал → где покрыто / почему не нужен |
|---|---|---|
| `student.rules.test.ts:304-351` describe `notStudyingElsewhere`: «записей нет — ok» | удалить | пустой контекст правила → аналог в describe `notStudyingThisStream` |
| там же, «только запись в статусе %s — ok» (6 статусов) | удалить | неживые записи не мешали правилу «одна живая» → правила нет; статусы этого потока проверяют свои describe (`notLeftThisStream`, `notFinishedThisStream`, `noPendingRequest`) и новое правило |
| там же, «живая запись %s — STUDENT_ALREADY_STUDYING» | удалить | одна живая запись на платформу → поведение отменено ФР-1 (TST-08, отменённое) |
| там же, «поток значения не имеет: живая запись в этом же потоке тоже отказ» | перенести | отказ при живой записи в этом потоке → describe `notStudyingThisStream`, «живая в этом потоке — STUDYING_THIS_STREAM» |
| `student.rules.test.ts:15-25` (шапка), `:48` (деструктуризация) | переписать | порядок и имя нового правила |
| `school-student.dqs.test.ts:13-26` «живая запись (%s) — студент школы, запись отдаётся» | переписать | на `live()` и `isStudent()`; `liveRecord` удалён |
| `school-student.dqs.test.ts:28-42`, `:44-46` | оставить, переписать вызовы | неживые и пустой набор: `live()` пуст, `isStudent()` false |
| `enroll-student.uc.test.ts:34-55` (шапка), `:185-233` (порядок) | переписать | `ALREADY_STUDYING` убрать; после `REQUEST_PENDING` проверить `STUDYING_THIS_STREAM` (живая запись в `STREAM`), потом `TOO_MANY_ATTEMPTS`; живая запись в `OTHER_STREAM` в цепочке больше не отказ |
| `enroll-student.uc.test.ts:452-472` «блокировка раньше допуска и живой записи» | переписать | без `studentState('active')` в `STREAM`: иначе первым сработает новое правило; суть «блокировка после набора и ментора, раньше допуска» сохраняется |
| `enroll-student.uc.test.ts:329-338` «заявка в потоке A не мешает записи в поток B» | удалить | заявка не считалась живой записью для «одна живая» → правила нет; сильнее покрывает новый B1a («живая запись в потоке другого модуля — enrolled») |
| `approve-enrollment-request.uc.test.ts:28-34` (шапка), `:124-135` | переписать | `:124` становится приёмкой 2: живая запись в другом потоке, одобрение проходит |
| `approve-enrollment-request.uc.test.ts:137` | оставить, убрать «(не ALREADY_STUDYING)» из названия | `REQUEST_NOT_PENDING` при повторе (TST-03) |
| `reinstate-student.uc.test.ts:34-39` (шапка), `:151-162` | переписать | `:151` становится приёмкой 2: живая запись в другом потоке, возврат проходит |
| `reinstate-student.uc.test.ts:110-123` «заявка в другом потоке живой записью не считается — возврат проходит» | удалить | заявка не блокировала «одна живая» → правила нет; сильнее покрывает переписанный `:151` |
| `reinstate-student.uc.test.ts:164-172` «поток не идёт раньше, чем чужая живая запись» | удалить | порядок двух правил, второго нет; `RETURN_CLOSED` — `it.each` `:139-150` |
| `reinstate-student.uc.test.ts:174` | оставить, убрать «(не ALREADY_STUDYING)» | `NOT_ABANDONED` при повторе |
| `reinstate-student.uc.test.ts:297-304` «вернувшийся: слово своего потока — ALREADY_STUDYING» | переписать | ожидать `STUDENT_STUDYING_THIS_STREAM`, новой записи нет |
| `accept-group-leave.uc.test.ts:16-19` (шапка), `beforeEach` | переписать | засеять поток `STREAM` (`streamOf`), иначе `liveIn` пуст; ссылка на тест `SchoolStudentDqs` |
| `accept-group-leave.uc.test.ts:38-78` (4 теста) | оставить | одна запись, выбывший, нет записей, `UNAUTHORIZED` |
| `group-bases.dqs.test.ts`, `group-exclusions.dqs.test.ts` | оставить, дополнить | C1, C2 |
| `group-exclusions.dqs.test.ts:35-42` | переписать в C2a | тот же сценарий, но явно с двумя потоками (приёмка 4) |
| `start-session.uc.test.ts`, `return-session.uc.test.ts` — все текущие | оставить | `toEqual({startedAt, reused})` остаётся верным: поле `closedElsewhere` отсутствует |

## Внешние зависимости

- Чужих Def и фасадов не добавляется, `dependsOn` прежний (`['user', 'course']`). `GetModulePrerequisiteUcDef` в `enrollStudent` не меняется.
- Входящие: сигнал сообщества `signal-studentLeft` → `acceptGroupLeave` (вход прежний); экраны `study-hub`, `step-done`, уведомление `session-timed-out` → `startSession` / `returnSession` (выход расширен необязательным полем, читать его начнёт Ф3).
- Порты: `StudentRepo.findByUser`, `StreamRepo.findByIds` (`backend/stream/src/stream/stream.repo.ts`) — уже есть; `resolve.schoolId` — уже в `StreamDeps` (`backend/stream/src/stream.module.ts:120`).

## Открытые вопросы

Стратегических нет. Решения, которые оркестратор может вынести Нурболату, если сочтёт смысл действия изменённым (`process/agents.md` § 9.1):
- **Решение 5, «Вернуть занятие» тоже закрывает занятие в другом потоке.** По умолчанию — да, это следует из решения постановки 3 («одно открытое занятие у человека»). Переиграть — одна правка UC и теста.
- **Решение 4, `leftGroup` по каждой живой записи:** организатор получит по сообщению на каждый поток ушедшего. По умолчанию — да: иначе ментор второго потока не узнает об уходе. Переиграть — отмечать одну запись, самую свежую по `OwnStudentDqs.ordered`.

Передача следующим фазам:
- Ф2 — удалить `StudentErrors.ALREADY_STUDYING` и фронтовые тесты из «Сохраняемого поведения»;
- Ф3 — строка экрана по `closedElsewhere`, в том числе решить, нужна ли она уведомлению `session-timed-out`. В `stream.md` про занятие (`platform/domain/docs/stream.md:81`) дописать: «открыто одно занятие у человека; начало или возврат в другом потоке закрывает прежнее с итогом, как «Закончить»». Правило `notStudyingThisStream` — в § 2 вместо «живая запись одна».

## Риски

- **Школа потоков в живых данных.** `liveIn(resolve.schoolId)` в уходе из группы впервые фильтрует потоки по `schoolId`. Если у части потоков в `data/streams.json` `schoolId` не равен `U7_SCHOOL_ID` (наследие миграций), `leftGroup` для них перестанет публиковаться, и это пройдёт молча. Кодом это не проверить, `data/` агентам закрыт. Предложение: оркестратор в Ф1, до слияния, поручает `dmg-data-keeper` чтение «все ли потоки с `schoolId` школы сборки» (только чтение; можно заодно с задачей Ф3 по `students.json`). Если расхождение найдётся — либо в Ф1 переход на `live()` (одна школа), а `liveIn` оставить треку школ, либо правка данных по протоколу опасной задачи. Это решает Нурболат.
- **Частичная запись при автосмене** — по D-15; порядок регистрации «сначала закрыть» не оставляет двух открытых занятий (решение 5).
- **Гонка двух «Начать»** — см. решение 5, принято.
- **Переходное состояние между Ф1 и Ф2:** домен разрешает вторую запись, а экран записи ещё отказывает «ты уже учишься» (`hasLiveEnrollment`). Ветка в `main` сливается целиком, на проде этого состояния не будет.

## Правила (ID)

- `dmg-core` (`node_modules/dmg-core/docs/reference/rules.md`): DOM-04 (вопрос `belongsToSchool`, а не геттер), DOM-06 (`SessionSwitchDcs`), DOM-07 (DQS только читает), DOM-14 (момент `at` — аргумент), DOM-16 (правило декларативно, ошибка своей группы), DOM-19 (выбор из набора записей — DQS), ERR-02 (ошибки правил в `errors` UC), ERR-04 (код `STUDENT_STUDYING_THIS_STREAM` уникален), API-01 (UC без `if` по состоянию: цикл по ответу DQS и DCS), API-02 (`uow.register`, без ручного `publish`), API-05, API-07 (`fetch` — после права), MAN-04 (`emits` `startSession` и `returnSession`), MAN-13, CODE-04, TST-01 (ветки `endSessionOnSwitch`), TST-03, TST-08, TST-09; решения D-15 (UoW без отката, порядок регистрации), D-45 (DCS и DQS не в контракте), D-41 (не применяется: эффект внутримодульный — записать в JSDoc DCS одной строкой).
- проект (`process/rules.md`): TST-06 (`bun run check`, `arch:check`), ARC-04 (вход домена — `contract`; DCS и DQS — через `index.ts` пакета домена).

## Документы

Срез `dmg-core` не правит, раздел пакета не применяется. Документы проекта (`stream.md`, `school.md`, `D-OS-NN`) по плану обновляет Ф3. Что передать — «Передача следующим фазам».

## Критерии приёмки

Тесты ниже пишет `dmg-test-designer` до кода. У каждого поведения один уровень, где живёт решение; у вызывающего проверяется только проводка.

**Приёмка 1 — запись (уровень: правила домена + проводка UC):**
- R1 `platform/domain/src/stream/student/student.rules.test.ts`, describe `notStudyingThisStream`: нет записей — ok; живая (`enrolled`, `active`) в другом потоке другого модуля — ok; то же в другом потоке **того же** модуля — ok; живая (`enrolled`, `active`) в этом потоке — `STUDENT_STUDYING_THIS_STREAM` (`conflict`); `abandoned`, `advanced`, `requested`, `declined` в этом потоке — ok (их отсекают свои правила).
- B1 `backend/stream/src/student/uc/enroll-student.uc.test.ts`: (a) `active` в `OTHER_STREAM` модуля `PREV_MODULE` → запись в `STREAM` (`MODULE`) — исход `enrolled`, событие `enrolled`; (b) `active` в `OTHER_STREAM` того же `MODULE` → `enrolled`; (c) переписанный тест порядка с `STUDYING_THIS_STREAM` на своём месте. Отказы `LEFT_THIS_STREAM` и `FINISHED_THIS_STREAM` уже покрыты (`:185`, `:342`), их не дублировать.

**Приёмка 2 — одобрение и возврат (уровень: UC, правило снято из Def):**
- B2 `approve-enrollment-request.uc.test.ts`: заявка в `STREAM` и `active` в `OTHER_STREAM` → `ok`, заявка `active`, событие `requestApproved`.
- B3 `reinstate-student.uc.test.ts`: выбывший в `STREAM` и `active` в `OTHER_STREAM` → `ok`, запись `active`, событие `reinstated`. Плюс `:297` → `STUDENT_STUDYING_THIS_STREAM`.

**Приёмка 3 — DQS (уровень: DQS):**
- R2 `platform/domain/src/stream/school-student.dqs.test.ts`. Фикстуры: потоки `S_A1`, `S_A2` школы A и `S_B` школы B (`streamStored(…, { uuid, schoolId })`), записи `active` в `S_A1` и `S_B`, `abandoned` в `S_A2`.
  - `live()` — две живые записи в порядке входа;
  - `isStudent()` — true; без живых — false, при пустом наборе — false;
  - `liveIn(A)` = [запись `S_A1`], `liveIn(B)` = [запись `S_B`], `liveIn(C)` = [];
  - `isStudentOf(A)` и `isStudentOf(B)` — true, `isStudentOf(C)` — false;
  - только `abandoned` в школе A — `isStudentOf(A)` false;
  - живая запись, чьего потока нет среди переданных, есть в `live()`, но нет в `liveIn`;
  - статусы `requested`, `declined` и терминальные не живые.

**Приёмка 4 — группа (уровень: DQS группы — характеризация; UC ухода — проводка):**
- C1 `group-bases.dqs.test.ts`: две живые записи в разных потоках → `bases()` = `['studying']`, основание одно (характеризация).
- C2 `group-exclusions.dqs.test.ts`: (a) ушёл из A (`abandoned`), в B `active` → `[]`; (b) обе записи `abandoned` (A и B) → одна цель `{community: STUDENT_GROUP_KEY, person: USER}` (характеризация).
- B4 `accept-group-leave.uc.test.ts`: две живые записи в двух потоках школы (`SCHOOL`) → два события `leftGroup` с `streamId` каждой, статусы прежние, версия каждой 1; живая запись в потоке другой школы (`schoolId` ≠ `deps.schoolId`) → событий нет, `saved` пуст.

**Приёмка 10, доменная часть — одно открытое занятие (уровень: Ar + DCS; UC — проводка):**
- R3 `platform/domain/src/stream/student/student.ar.test.ts`, describe `StudentAr.endSessionOnSwitch`:
  - живое занятие — закрыто `self` в `at`, событие `sessionClosed` (`closedBy: 'self'`), ответ равен итогу, который дал бы `endSession` в тот же момент;
  - открытое с истёкшим таймером — закрыто по таймеру (`endedAt` = `lastActionAt`), событий нет, ответ `undefined`;
  - открытого нет — версия прежняя, `undefined`;
  - запись закрыта (`abandoned`) — без изменений, `undefined`.
- R4 `platform/domain/src/stream/session-switch.dcs.test.ts`:
  - (a) у записи A живое занятие, `startSession` в B → A закрыта `self`, у B открытое занятие, `answer.closedElsewhere` = `{ streamId: A, …итог }`, `changed` = [A], у человека ровно одно открытое занятие;
  - (b) у A истёкшее открытое → A закрыта по таймеру, `closedElsewhere` нет, `changed` = [A];
  - (c) у других записей открытых нет → `changed` = [], `closedElsewhere` нет;
  - (d) B отказывает (`enrolled` → `STREAM_NOT_STARTED`, `abandoned` → `STUDY_CLOSED`) → A по-прежнему открыта, событий нет;
  - (e) у B уже живое занятие (`reused`) → открытых по-прежнему одно;
  - (f) `returnSession` в A при открытом занятии в B → B закрыта, A открыта, `closedElsewhere.streamId` = B; A отказывает (`RETURN_EXPIRED`) → B не тронута.
- B5 `start-session.uc.test.ts`: другая запись того же человека в `OTHER_STREAM` с живым занятием → выход с `closedElsewhere`, событие `sessionClosed` по другой записи, `env.students.saved` — сначала другая запись, потом целевая; целевая `enrolled` → `STUDENT_STREAM_NOT_STARTED`, другая не тронута, `saved` пуст.
- B6 `return-session.uc.test.ts`: возврат при живом занятии в другой записи → выход с `closedElsewhere`, другая закрыта, порядок `saved` тот же.

**Ф1 в целом:**
- `grep -rn "notStudyingElsewhere\|liveRecord" platform backend frontend runners` пуст, включая комментарии тестов (`approve-enrollment-request.uc.test.ts:30`, `reinstate-student.uc.test.ts:37`);
- `grep -rn "ALREADY_STUDYING" platform/domain/src/stream/student/uc backend/stream/src` пуст (в `student.errors.ts` и на фронте остаётся до Ф2);
- `bunx dmg-core show enrollStudent` — правила без `notStudyingElsewhere`, с `notStudyingThisStream`;
- `bun run check` зелёный. Рост числа тестов объясняется новыми сценариями R1–R4, B1–B6, C1–C2, падение — строками таблицы TST-08.

## Режим

«Стандарт» оставить: новое доменное поведение (правило, DQS, DCS с двумя агрегатами). Независимые тесты до кода здесь — часть проверки брифа. Неизвестных, которые снимает только запуск, нет, поэтому спайк не нужен.

## Решения оркестратора по брифу (2026-12-09)

1. **`notStudyingThisStream` и `STUDENT_STUDYING_THIS_STREAM`** — принято: spec запрещает повторную запись в тот же поток (Обзор, приёмка 1), а сейчас её отсекало только снимаемое правило.
2. **Риск `schoolId` потоков** — проверка данных в Ф1 не нужна: поток получает `schoolId` из сборки при создании (`create-stream.uc.ts:92`, `resolve.schoolId`), а сборщик фактов группы и исключения уже фильтруют потоки по школе (`stream.json-repo.ts:48`) — `accept-group-leave` не вводит новой зависимости от данных. Чтение `schoolId` у потоков `streams.json` добавлено к задаче `dmg-data-keeper` в Ф3.
3. **«Вернуть занятие» тоже закрывает занятие в другом потоке** и **уход из группы отмечается на каждой живой записи школы** (по сообщению ментору и организаторам на поток) — приняты как в брифе: следуют из инварианта ФР-8 и из потребителя `leftGroup`; переиграть — одна правка. Записано в `summary.md` (решения без ответа).

## Отчёт `dmg-test-designer` (Red, 2026-12-09)

Статус: готово. Red по существу проверен оркестратором: `bun test platform/domain/src/stream backend/stream/src/student` — 1485 pass / 40 fail, `session-switch.dcs.test.ts` не загружается (нет модуля). Характеризация, зелёная сразу: C1, C2a, C2b, B5b, строки D-45 в `stream.module.student.test.ts`.

- **Красные:** R1 (9, нет правила), R2 (13, нет `live`/`liveIn`/`isStudentOf`, конструктор с одним аргументом), R3 (4, нет `endSessionOnSwitch`), R4 (нет модуля), `student.errors` (2, нет `STUDYING_THIS_STREAM`), B1a, B1b, B1c, «живая в этом потоке → `STUDYING_THIS_STREAM`», B2, B3, B3b (`ALREADY_STUDYING` вместо успеха), B4a (одно событие вместо двух), B4b (школа не сверяется), B5, B6 (нет `closedElsewhere`).
- **Отклонения от брифа:** R1 — один тест «модуль потока правилу не важен» (`StudentState` не хранит `moduleId`), модули различают B1a/B1b; в тесте порядка `enroll-student` живая запись в `OTHER_STREAM` стоит на всю цепочку; `SessionSwitchDcs` возвращает `{ answer, changed }`, ключа `closedElsewhere` нет, когда закрывать нечего; ошибка типа `never` в `student.rules.test.ts:334` уйдёт с реализацией.
- Удалённые и переписанные тесты — `summary.md`, «Удалённые тесты». Дублей вне границ нет.

## Отчёт `dmg-domain-author` (Green домена, 2026-12-09)

Статус: готово. Правило `notStudyingThisStream` и ошибка `STUDYING_THIS_STREAM`; `SchoolStudentDqs(records, streams)` — `live`, `liveIn`, `isStudent`, `isStudentOf`, `liveRecord` удалён; `StreamAr.belongsToSchool`; `StudentAr.endSessionOnSwitch`; `SessionSwitchDcs(target, others)` — `startSession`/`returnSession` → `{ answer, changed }` (типы отказов — `ReturnType` методов Ar: `startSession`/`returnSession` не переходы `StudentArDef`); выход `closedElsewhere` (`ClosedElsewhereVo`) и `emits: [sessionClosed]` у `startSession`/`returnSession`; `ALREADY_STUDYING` убрана из `errors` трёх UC, в `StudentErrors` остаётся до Ф2; ссылки D-40 → DOM-07. `bun test platform/domain` — 2059 pass. Отклонение: три фронтовых теста `test.each` с `ALREADY_STUDYING` покраснели (фейк-раннер отдаёт `SERVER_INTERNAL` на необъявленную ошибку, ERR-02) — оркестратор: строки удалить (недостижимо), сделал `dmg-api-author`.

## Отчёт `dmg-api-author` (Green прикладного слоя, 2026-12-09)

Статус: готово. `accept-group-leave` — `findByUser` → потоки записей → `liveIn(resolve.schoolId)`, `noteLeftGroup` на каждой записи; `approve`/`reinstate` — `fetch` удалён; `startSession`/`returnSession` — `fetch` прочих записей, `SessionSwitchDcs`, `register(changed)` до целевой (D-15); строки `ALREADY_STUDYING` в трёх фронтовых `test.each` удалены. Гейт оркестратора: `agent-gate` зелёный, `bun run check` — 7083 pass / 0 fail, `grep notStudyingElsewhere|liveRecord` пуст. Остаток `ALREADY_STUDYING` во фронте (`stream-enroll.scode.test.ts` ~266, 453–471) — Ф2.

## Отчёт `dmg-reviewer` (ревью `0ef6200..50354b3`, 2026-12-09)

Ошибок (error) нет: инварианты ФР-8, ФР-3 и правило записи верны. Проверены ID: DOM-01, 04, 06, 07, 09, 14, 16, 19, 20; ERR-02; API-01, 02, 07; MAN-04; CODE-04; TST-01, 03, 05, 08, 09; D-15, D-45. Дублей вне границ нет.

| ID | файл:строка | суть | severity |
|---|---|---|---|
| TST-09 | `student.errors.test.ts:28` | `it` «код, conflict, текст» — тавтология | warning |
| TST-08 | `school-student.dqs.test.ts:96-120` | перебор статусов повторяет `isInProgress` | warning |
| TST-08 | `enroll-student.uc.test.ts:358` | `STUDYING_THIS_STREAM` на UC — дубль R1 и теста порядка | warning |
| TST-08 | `start-session.uc.test.ts:119-137` | B5 проверяет payload и `closedBy` — ответственность Ar (R3) | note |
| TST-08 | `session-switch.dcs.test.ts:65,88,114` | (a), (b) повторяют Ar; (d) два статуса — одна ветка | note |
| CODE-04 | `school-student.dqs.ts:6-11` | JSDoc «единственное место» не соответствует коду | note |
| CODE-04 | `start-session.uc.ts:41`, `return-session.uc.ts:41` | «чужое чтение» — неточно | note |
| — | `session-switch.dcs.ts:6-21` | сложные типы отказов в файле DCS, не в `*.types.ts` | note |
| DOM-09 | `student.ar.ts:968-986` | `endSessionOnSwitch` повторяет `endSession`, недостижимая ветка | note |
| DOM-20 | `student.types.ts:44`, `student.events.ts:202` | описания не упоминают возврат занятия | note |
| — | `session-switch.dcs.ts:74` | при нескольких открытых закрываются все, `closedElsewhere` — последнее; не записано | note |
| — | `accept-group-leave.uc.ts:48-53` | вопрос: повтор сигнала при `VERSION_CONFLICT` на второй записи | note |
| — | `approve…test.ts:138`, `reinstate…test.ts:150` | пропала запятая в названии | note |

**Решение оркестратора:** все пункты, кроме вопроса о повторе сигнала, — автору на правку (`dmg-domain-author`). Вопрос о повторе снят: сигнал сообщества после сбоя UC не повторяется (`dmg-ui`, `community-signals.ts:47` — ключ принимается до исполнения), второго сообщения ментору не будет.

## Отчёт `dmg-domain-author` (правки по ревью, 2026-12-09)

Все 11 пунктов сделаны. Отклонение — п. 10: `endSessionOnSwitch` не переиспользует `endSession` (другая сигнатура отказов), недостижимая ветка убрана, истёкшее занятие закрывается с явным `'timeout'`, как в `startSession`. Типы результата и отказов DCS — в `session-switch.types.ts` (явное объединение `ErrorOf`). Удалённые тесты — `summary.md`. Гейт оркестратора: `bun run check` — 7072 pass / 0 fail.
