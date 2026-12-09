# Решения Ф5 · backend/stream/src/student

Тестов до → после: 238 → 166 прогонов (`CI=true bun test ./backend/stream/src/student`, 26 файлов; объявлений `it`/`test` по `grep`: 209 → 161). Базой взят `324cd7e` (массовый проход уже внутри). Прод-код не менялся. Мёртвых экспортов (Б-13) не найдено.

По файлам (объявлений до → после): `inactivity-sweep.job` 10→7; `session-sweep.job` 2→2 (якорь, не тронут); `accept-group-leave` 5→2; `approve-enrollment-request` 11→10; `complete-step` 10→7; `complete-student` 7→5; `continue-session` 5→4; `decline-enrollment-request` 11→10; `dismiss-alumni` 8→8; `drop-student` 3→3; `end-session` 5→4; `enroll-student` 34→22; `get-student-history` 5→4; `get-student-in-stream` 4→3; `get-student-inactivity` 5→4; `get-student-progress` 9→8; `keep-alumni` 7→7; `list-alumni-review` 8→6; `list-enrollment-requests` 3→3; `list-group-exclusions` 7→6; `list-own-students` 6→4; `mark-abandoned` 4→4; `reinstate-student` 14→9; `return-session` 8→5; `set-next-preference` 11→9; `start-session` 7→5.

Пути — от репо. Домен-каталоги: `D` = `platform/domain/src/stream/`, `Ar` = `D/student/student.ar.test.ts`. Везде, где сказано «убрана строка `error.kind`», это `expect(error.kind)` (урок 7: `kind` — объявление `StudentErrors`, его держат тип и снимок). Фикстура `uc/student-uc.fixture.ts` не менялась.

## Мутации

Каждая мутация — одной командой: копия файла, правка, `bun test`, откат копией. Столбец «до» — какие тесты UC падали бы на старых строках (по логике удалённых строк); «после» — реальный прогон на текущих тестах (домен + `./backend/stream/src/student`).

| Буква | Мутация (файл: что) | Падает до (удалённые строки UC) | Падает после |
|---|---|---|---|
| A | `student.policy.ts`: `mentorOnly` + `isAdmin` | UC approve/decline/reinstate: строка «админ» | `student.policy.test.ts`: `canReinstate`/`canDecideRequest` «админ, не ментор потока — denied»; UC approve, decline, reinstate: «админ, не ментор потока — ACCESS_DENIED» (по одному) |
| B | `student.policy.ts`: `isStreamMentor` пропускает сам студент | UC approve/decline/reinstate: «сам студент / сам подавший» | `student.policy.test.ts`: `canComplete`, `canMarkAbandoned` «сам студент … — denied», `canReinstate`/`canDecideRequest` «сам студент — denied» |
| C | `student.policy.ts`: `isStreamMentor` всегда true | UC approve/decline/reinstate: чужой ментор, посторонний, админ; complete-student, mark-abandoned: чужой ментор | домен: 8 `it` Policy (чужой ментор, админ, сам студент); UC: `CompleteStudentUc`, `MarkAbandonedUc` «ментор чужого потока», `Reinstate`/`Decline`/`Approve` «админ» |
| D | `stream.policy.ts`: `canDecideRequests` + `isStreamStudent` | list-enrollment-requests «студент потока» | 0 (правило читает только `stream`; студент в тесте UC — обычный не-ментор, мутация не отличима) — см. «Переписанные» |
| E | `stream.policy.ts`: `canDecideRequests` + `isAdmin` | list-enrollment-requests «админ» | `stream.policy.test.ts`: «админ, не ментор потока — denied: решения по заявкам не за админом» |
| F | `group-participant.policy.ts`: `canDecide` пропускает всех | dismiss/keep/list-alumni: таблица права (ментор ACCESS_DENIED) ×3 | `group-participant.policy.test.ts`: «ментор школы — denied»; UC: `DismissAlumniUc`, `KeepAlumniUc`, `ListAlumniReviewUc` «ментор вне организаторов — ACCESS_DENIED» (по одному — проводка Policy в Def каждого UC) |
| H1 | `student.ar.ts`: `continueSession` без `STUDY_CLOSED` | continue-session «запись закрыта» | `Ar`: «StudentAr — занятие в закрытой записи > continueSession — STUDENT_STUDY_CLOSED» |
| H2 | `student.ar.ts`: `endSession` без `STUDY_CLOSED` | end-session «запись закрыта» | `Ar`: «… > endSession — STUDENT_STUDY_CLOSED» |
| H3 | `student.ar.ts`: `startSession` без `STUDY_CLOSED` | start-session «запись закрыта» | `Ar`: «… > startSession — STUDENT_STUDY_CLOSED» |
| H4 | `student.ar.ts`: `returnSession` без `STUDY_CLOSED` | return-session «запись закрыта» | `Ar`: «… > returnSession — STUDENT_STUDY_CLOSED» |
| I | `school-student.dqs.ts`: `liveIn` без фильтра живых | accept-group-leave «выбывший» | `school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» |
| I1 | `student.ar.ts`: `returnSession` без занятий — Ok | return-session «закрыто не таймером» (смежно) | `Ar`: «StudentAr.returnSession > занятий нет — STUDENT_NOTHING_TO_RETURN» |
| I2 | `student.ar.ts`: `returnSession` — закрытое не таймером проходит | return-session «STUDENT_NOTHING_TO_RETURN» | `Ar`: «returnSession > занятие закрыто не таймером (record_closed) — …», «значимо только последнее занятие …», 2 `it` в «reinstate > закрытое занятие не возобновляется» |
| I3 | `student.ar.ts`: `returnSession` без `SESSION_SUPERSEDED` | return-session «начато новое занятие» | `Ar`: «returnSession > есть новое открытое занятие — STUDENT_SESSION_SUPERSEDED …» |
| J1 | `student.ar.ts`: `completeStep` без `SESSION_REQUIRED` | complete-step «занятия нет» | `Ar`: 5 `it` («повтор последнего шага → STUDENT_SESSION_REQUIRED…», «completeStep — занятие» ×4) |
| J2 | `student.ar.ts`: `completeStep` без `STEP_NOT_CURRENT` | complete-step «шаг выдан, но текущий другой» | `Ar`: «шаг выдан, но текущий другой — STUDENT_STEP_NOT_CURRENT …» |
| K | `student.ar.ts`: `approve` без `activeSince` | approve «первый шаг выдан в момент одобрения: getStudentInactivity = 5» | `Ar`: «requested → active: один выданный шаг … activeSince = at …»; UC approve «ментор потока: заявка → active … activeSince — «сейчас»» (осталась в UC) |
| L | `student.ar.ts`: `startSession` — `reused` всегда false | start-session «занятие уже идёт — reused true» | `Ar`: «startSession > при открытом занятии → reused …», «граница таймера: … → reused» |
| M | `student.ar.ts`: `idleSince` — без `Math.max` | inactivity-sweep «активен с позже последнего шага» | `Ar`: «idleSince > activeSince позднее шага — activeSince» |
| R | `student.ar.ts`: `idleSince` — только `activeSince` | get-student-inactivity «шаг есть — дни от последнего шага»; inactivity-sweep «активен с…» | `Ar`: 2 `it` «idleSince», «дни считаются от последней активности по шагам…», «последняя активность: completedAt важнее issuedAt…», «lastActionAt сдвигает inactiveDays…»; UC: `GetStudentProgressUc` «отставание в card» |
| N | `own-student.dqs.ts`: `inStream` — первая запись, не новейшая | get-student-in-stream «самая новая запись потока — заявка» | `own-student.dqs.test.ts`: «несколько записей потока — самая новая по enrolledAt …» |
| O | `student.ar.ts`: `complete` всегда `completed` (без `outcomeChanged`) | complete-student «смена исхода» и «смена исхода при выбранном «что дальше»» | `Ar`: 6 `it` `StudentAr.complete` («смена исхода %s → %s» ×3, «… при выборе …» ×2, «… невыбранном …») |
| P | `student.ar.ts`: `complete` без события сброса выбора | complete-student «смена исхода при выбранном «что дальше»» | `Ar`: «смена исхода … при выборе wants_next / wants_repeat … выбор сброшен» ×2 |
| Q | `student-reinstatement.dcs.ts`: возврат всегда на прежний шаг | reinstate «согласование с контентом» | `student-reinstatement.dcs.test.ts`: «текущий шаг вне снимка — текущим становится первый незавершённый…», «текущий вне снимка, ни один шаг не завершён…» |
| S1–S3 | `enroll-student.uc.ts` (Def): убрано правило `notStreamMentor` / `notFinishedThisStream` / `noPendingRequest` | enroll «ментор потока записывается в свой поток», «ментор … неверным словом», «ждущая заявка», «выпускник своего потока» | `EnrollStudentUc — отказы > порядок: закрыт → ментор → …` (по одному на каждое из трёх); тесты правил домена Def-проводку не держат |
| S4 | `enroll-student.uc.ts` (Def): `attemptsAvailable` раньше `notStreamMentor` | enroll «блокировка раньше допуска, но после набора и ментора» | тот же «порядок: закрыт → ментор → …» |
| S5 | `stream.ar.ts`: `acceptsEnrollmentKey` принимает `undefined` | enroll «слово не введено у потока со словом» | `stream.ar.test.ts`: «StreamAr.acceptsEnrollmentKey > слово задано, слово не введено — не принято» |
| T | `group-bases.dqs.ts`: убрано основание `graduate` | list-group-exclusions «выпускник другого потока (тема не удалена)» | `group-bases.dqs.test.ts`: «выпускник без выбора — graduate …», «удалена тема другого потока — graduate остаётся», «все основания вместе …» |
| U | `student.ar.ts`: `reinstate` без `activeSince` | reinstate «бездействие от возврата», «слово своего потока» (activeSince) | `Ar`: «reinstate > из abandoned → active … activeSince = at …»; UC reinstate «ментор потока: abandoned → active … activeSince — «сейчас»» |
| V1 | `decline-enrollment-request.uc.ts` (домен): без `trim` | decline: `'   '`, `'\n\t '`, «обрезается» | UC: `'\n\t '`, «причина обрезается по краям» (строка `'   '` — тот же класс, что `'\n\t '`) |
| V2 | то же: без `nonEmpty` | decline: все три пустые строки | UC: `''` и `'\n\t '` |
| W | `student.ar.ts`: `reinstate.rejects.requested` → другая ошибка | reinstate «запись в статусе requested — NOT_ABANDONED» | 0 — таблица `rejects` и `from` — объявление перехода (снимок состояния, TST-09); см. «Дыры» |
| X1 | `student.ar.ts`: `choosePreference` без ветки `unchanged` | set-next «повтор того же значения» | `Ar`: «то же значение — unchanged …»; UC: «повтор того же значения — changed: false…» (остался: ветка UC `unchanged → changed:false`) |
| X2 | `enroll-student.uc.ts` (backend): `studentId` в ответе случайный | enroll «выход — исход enrolled с id студента» | UC: «создаёт студента enrolled …» (хелпер `enrolled()` читает запись по `studentId`), «событие enrolled», «чужой userId…», «живая запись в другом потоке того же модуля» |
| X2b | `enroll-student.uc.ts` (backend): запись пары не регистрируется | enroll requested-вариант «верное слово: запись пары обнулена…», «поток без слова» | 8 `it` UC (блоки «неверное слово», «блокировка», «верное слово», «гонка», «разные пары») |
| X3 | `inactivity-sweep.job.ts`: поток первого студента на всех | — (строка не менялась) | Job «ждёт итога» — по снимку своего потока |
| X3b | `inactivity-sweep.job.ts`: поток читается на каждого студента | inactivity-sweep «два потока по три студента» | Job «пять студентов одного потока — поток прочитан не более одного раза» |
| X4 | `get-student-progress.uc.ts`: `view()` вместо `viewAt(now)` | progress «потока нет — срок истёк» и «поток есть» | UC «окно возврата на «сейчас» > срок истёк — returnableUntil нет» (`viewAt` вызывается один раз до ветвления по потоку) |
| X5 | `reinstate-student.uc.ts` (домен Def): `streamOpen` вместо `streamRunning` | reinstate it.each `enrollment`/`completed`/`archived` | UC «поток в наборе (enrollment) — STUDENT_RETURN_CLOSED» (остался один, потому что `streamOpen` и `streamRunning` различаются только на `enrollment`) |
| X6 | `student.rules.ts`: `noPendingRequest` считает `declined` | decline «после отклонения enrollStudent создаёт новую запись» | `student.rules.test.ts`: «noPendingRequest > отклонённая заявка в этом потоке — ok…»; UC enroll «порядок: …» |

Инцидент с параллельным соседом: в 1 из прогонов мутации S5 мой откат совпал по времени с мутацией соседнего шага в том же `stream.ar.ts` — файл остался в моём мутированном состоянии (одна строка `acceptsEnrollmentKey`). Я заметил по `git status platform`, вернул `git checkout -- platform/domain/src/stream/stream/stream.ar.ts` (в файле был только мой hunk). Соседу шага `stream/` стоит перепроверить свои мутации по `stream.ar.ts`. Дальше бэкап имел уникальное имя на процесс, `stream.ar.ts` я не трогал.

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `approve-enrollment-request`: `it.each` «сам подавший заявку» / «ментор чужого потока» (2 из 3 строк) | Б-1 | Policy: чужие и сам студент не решают по заявке | `student.policy.test.ts`: `canDecideRequest` «сам студент — denied», «админ, не ментор потока — denied» (A, B, C); в UC остаётся строка «админ» (проводка Policy в Def) |
| `approve-enrollment-request`: «первый шаг выдан в момент одобрения: через 5 дней getStudentInactivity = 5…» | Б-1 / Б-5 (сквозь два UC) | `activeSince` ставится при одобрении и от него считаются дни | `Ar`: «requested → active … activeSince = at» (K), «idleSince > activeSince …», «activeSince без шагов — отсчёт от activeSince» (M, R) |
| `decline-enrollment-request`: `it.each` «сам подавший заявку» / «ментор чужого потока» (2 из 3 строк) | Б-1 | то же | то же, `canDecideRequest` (A, B, C); в UC остаётся «админ» |
| `decline-enrollment-request`: строка `it.each` `'   '` | Б-6 | `trim` + `nonEmpty` на причину | строки `''` и `'\n\t '` (V1, V2) |
| `decline-enrollment-request`: «после отклонения enrollStudent создаёт новую запись requested…» | Б-1 / Б-5 | повторная заявка после отклонения идёт новой записью без `declineReason` | `student.rules.test.ts`: `noPendingRequest` «отклонённая заявка в этом потоке — ok» (X6); `Ar`: «StudentAr.request (заявка в идущий поток)» — запись создаётся заново |
| `accept-group-leave`: «живая запись: событие leftGroup, статус не меняется» | Б-6 | событие на живой записи | «две живые записи в двух потоках школы…» — надмножество (события, статусы, версия) |
| `accept-group-leave`: «выбывший: пустой успех» | Б-1 | `liveIn` не берёт выбывших | `school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» (I) |
| `accept-group-leave`: «записи у пользователя нет — пустой успех» | Б-12 | пустой список записей | мутации нет: цикл по пустому списку; «живая запись в потоке другой школы» держит пустой исход |
| `complete-step`: `it.each` 4 статуса → `STUDY_CLOSED` (3 строки `advanced`/`not_advanced`/`unfinished`) | Б-1 | живость проверяет `isInProgress()` | `Ar`: «запись abandoned не живая — STUDENT_STUDY_CLOSED», «живость проверяется раньше повтора: …advanced…»; в UC остаётся `abandoned` |
| `complete-step`: «занятия нет — STUDENT_SESSION_REQUIRED» | Б-1 (один отказ Ar на метод) | занятие обязательно | `Ar`: `completeStep — занятие` ×4 (J1) |
| `complete-step`: «шаг выдан, но текущий другой — STEP_NOT_CURRENT» | Б-1 | текущий шаг | `Ar`: «шаг выдан, но текущий другой …» (J2) |
| `complete-step`: «не последний шаг — события нет» | Б-1 | `step` не публикует | `Ar`: «завершает шаг и выдаёт следующий → completed, события нет» |
| `complete-student`: `it.each` 3 исхода (2 строки) | Б-1 / Б-6 | исход → статус и событие `completed` | `Ar`: `StudentAr.complete` «из active с исходом %s …» (O); в UC остаётся одна строка `not_advanced` (не значение по умолчанию `run`, урок 4) |
| `complete-student`: «смена исхода: второго completed нет — outcomeChanged» | Б-1 | | `Ar`: «смена исхода %s → %s» ×3 (O) |
| `complete-student`: «смена исхода при выбранном «что дальше»: выбор сброшен» | Б-1 | | `Ar`: «смена исхода … выбор сброшен» ×2 (O, P) |
| `continue-session`: «запись закрыта — STUDENT_STUDY_CLOSED» | Б-1 | живость записи | `Ar`: «StudentAr — занятие в закрытой записи > continueSession» (H1); в UC остаётся «занятие закрыто — STUDENT_SESSION_NOT_OPEN, запись не меняется» |
| `end-session`: «запись закрыта — STUDENT_STUDY_CLOSED» | Б-1 | то же | то же, `endSession` (H2) |
| `dismiss-alumni`: `it.each` «организатор школы → ok» | Б-3 | успех организатора | остальные тесты файла (все идут от организатора); матрица права — `group-participant.policy.test.ts` (F); строка «ментор вне организаторов» осталась как проводка Policy в Def |
| `keep-alumni`: `it.each` «организатор школы → ok» | Б-3 | то же | то же |
| `drop-student`: `it.each` `enrolled` / `active` → `abandoned` (строка `enrolled`) | Б-1 / Б-6 | переход `drop` | `Ar`: «StudentAr.drop > из active …»; список `from` перехода — объявление (снимок состояния) |
| `enroll-student`: «выход — исход enrolled с id студента» | Б-6 | форма ответа | «создаёт студента enrolled» (хелпер `enrolled()` читает запись по `studentId`) (X2) |
| `enroll-student`: «ментор потока записывается в свой поток — MENTOR_CANNOT_ENROLL» | Б-1 / Б-6 | правило `notStreamMentor` в Def | «порядок: закрыт → ментор → …» (S1) |
| `enroll-student`: «ментор потока с неверным словом — слово не тратится» | Б-6 | порядок «ментор раньше слова» | тот же «порядок…» (в конце: `attempts.saved == []`) (S1, S4) |
| `enroll-student`: «ждущая заявка — REQUEST_PENDING (conflict)…» | Б-6 | правило `noPendingRequest` | «порядок…» (S3) |
| `enroll-student`: «слово идущего потока от выпускника — FINISHED_THIS_STREAM» (весь describe «выпускник своего потока») | Б-6 | `notFinishedThisStream` до слова | «порядок…» (S2) |
| `enroll-student`: «верное слово: запись пары обнулена и зарегистрирована раньше студента» (ветка requested) | Б-6 | то же, что у ветки enrolled | «после двух неудач — enrolled; серия обнулена; …» (X2b); код до ветвления `isEnrolling()` общий |
| `enroll-student`: «поток без слова — заявка без слова, записи пары нет» | Б-6 | то же | «поток без слова: слово во входе не нужно…» |
| `enroll-student`: «неверное слово — wrong_key» (ветка requested) | Б-6 | то же | «первое неверное слово — wrong_key, осталось 2…» |
| `enroll-student`: «живая запись в потоке другого модуля — enrolled» | Б-6 | `notStudyingThisStream` не смотрит на другие потоки | «живая запись в другом потоке того же модуля — исход enrolled» (строже: ловит и «блокировать при том же модуле»); `student.rules.test.ts`: `notStudyingThisStream` «живая запись в другом потоке — ok (модуль потока правилу не важен)» |
| `enroll-student`: «слово не введено у потока со словом — считается неверным» | Б-1 | `acceptsEnrollmentKey(undefined)` | `stream.ar.test.ts`: «слово задано, слово не введено — не принято» (S5) |
| `enroll-student`: «блокировка раньше допуска, но после набора и ментора» | Б-6 | порядок правил | «порядок: закрыт → ментор → … → блокировка → допуск …» (S4) |
| `enroll-student`: «записей нет — passedModuleIds пуст, отказ» | Б-6 | пустой `passedModuleIds` + отказ | «допуск спрашивают у курса по модулю потока» (`passedModuleIds: []`); отказ по вердикту — `it.each(verdicts)` |
| `get-student-history`: `it.each` «гость» / «пользователь читают — публична» | Б-7 | `callers` | объявление Def + снимок/`arch:check` |
| `get-student-inactivity`: «шаг есть — дни от последнего шага» | Б-1 | `inactiveDays` | `Ar`: «дни считаются от последней активности по шагам…», «последняя активность…» (R) |
| `get-student-in-stream`: «самая новая запись потока — заявка…» | Б-1 | выбор записи `OwnStudentDqs` | `own-student.dqs.test.ts`: «несколько записей потока — самая новая по enrolledAt» (N) |
| `get-student-progress`: «потока нет (ответ без progress): срок истёк» | Б-6 | `viewAt(now)` в ветке «без потока» | `view` считается одной строкой до ветвления — «срок истёк» с потоком (X4) |
| `list-alumni-review`: `it.each` роли (организатор ok / ментор denied) | Б-3 | право | слит в «ментор вне организаторов — ACCESS_DENIED, выборка кандидатов не вызывается» (F); успех — все остальные тесты |
| `list-alumni-review`: «пора никому — пустой список, срок школы в ответе» | Б-6 | пустой ответ | «срок берётся из зависимостей модуля, а не из константы: 12 месяцев…» (пустой список + `reviewMonths`); `alumni-review.dqs.test.ts`: «срок не вышел — нет» |
| `list-enrollment-requests`: `it.each` «посторонний» / «админ, не ментор потока» (2 из 3 строк) | Б-1 | Policy `canDecideRequests` | `stream.policy.test.ts`: `canDecideRequests` «админ, не ментор потока — denied» (E); в UC остаётся «не ментор потока» |
| `list-group-exclusions`: «ушёл, но выпускник другого потока (тема не удалена) — пусто» | Б-1 | основание `graduate` | `group-bases.dqs.test.ts`: «выпускник без выбора — graduate…», «удалена тема другого потока — graduate остаётся» (T); проводку `findByUser` держит «пользователь снова учится (другая живая запись)» |
| `list-own-students`: «записей нет — пустой список» | Б-12 | пустой вход | мутации нет (`map` над пустым списком) |
| `list-own-students`: «во входе нет userId» (`Object.keys(input.entries) == []`) | Б-7/Б-8 | форма входа | объявление Def; субъект из вызова держит «чужие записи не попадают» |
| `reinstate-student`: `it.each` 4 роли (3 строки `сам студент`, `ментор чужого потока`, `посторонний`) | Б-1 | Policy `canReinstate` | `student.policy.test.ts`: `canReinstate` «сам студент — denied», «админ, не ментор потока — denied» (A, B, C); в UC остаётся «админ» |
| `reinstate-student`: `it.each` статусы потока `enrollment`/`completed`/`archived` → RETURN_CLOSED (2 строки) | Б-1 | правило `streamRunning` | `student.rules.test.ts`: `streamRunning` «в наборе / завершён»; в UC остаётся `enrollment` — единственная строка, различающая `streamRunning` и `streamOpen` (X5) |
| `reinstate-student`: «запись в статусе requested — NOT_ABANDONED» | Б-1 | отказ Ar | `Ar`: «из active — STUDENT_NOT_ABANDONED» (повтор UC тоже остался); таблица `rejects` — объявление (мутация W не падает нигде) |
| `reinstate-student`: «согласование с контентом» (reinstate → startSession → completeStep) | Б-5 | текущий шаг удалён из снимка | `student-reinstatement.dcs.test.ts`: «текущий шаг вне снимка — …», «… ни один шаг не завершён» (Q); дальше сквозной цепочки UC нет — `STEP_NOT_IN_STREAM` проверяет `step-completion.dcs.test.ts` |
| `reinstate-student`: «бездействие от возврата: getStudentInactivity = 3» | Б-1 / Б-5 | `activeSince` при возврате | `Ar`: «reinstate … activeSince = at» (U), «idleSince» (M, R) |
| `reinstate-student`: «слово своего потока — STUDYING_THIS_STREAM» и «после нового ухода LEFT_THIS_STREAM; новый возврат разрешён» | Б-5 | цепочка enroll ↔ reinstate ↔ markAbandoned | `student.rules.test.ts`: `notStudyingThisStream`, `notLeftThisStream`; `Ar`: `reinstate` из `abandoned`; `activeSince` (U) |
| `return-session`: «занятие закрыто не таймером — NOTHING_TO_RETURN» | Б-1 | | `Ar`: `returnSession` (I2) |
| `return-session`: «начато новое занятие — SESSION_SUPERSEDED» | Б-1 | | `Ar`: `returnSession` (I3) |
| `return-session`: «запись закрыта — STUDY_CLOSED» | Б-1 | | `Ar`: «занятие в закрытой записи > returnSession» (H4) |
| `set-next-preference`: «смена выбора: «дальше» → «не решил» — changed: true» | Б-1 | | `Ar`: `choosePreference` `it.each` (три строки: «→ wants_next», «→ wants_repeat», «→ undecided») |
| `set-next-preference`: «у вызывающего своя запись и есть чужая в том же потоке — пишется только своя» | Б-6 | выбор записи по субъекту | «чужая запись того же потока не находится…» — `findByUser` и без того фильтрует по субъекту |
| `start-session`: «занятие уже идёт — reused true» | Б-1 | | `Ar`: «startSession > при открытом занятии → reused …» (L) |
| `start-session`: «запись закрыта — STUDY_CLOSED» | Б-1 | | `Ar`: «занятие в закрытой записи > startSession» (H3) |
| `inactivity-sweep.job`: строка `it.each` `declined` | Б-6 | `findStudying` не берёт неучащихся | строка `requested` (класс один — `isInProgress() == false`) |
| `inactivity-sweep.job`: «запись с «активен с» позже последнего шага» | Б-1 | `idleSince` | `Ar`: «idleSince > activeSince позднее шага — activeSince» (M) |
| `inactivity-sweep.job`: «два потока по три студента — не более двух чтений» | Б-6 | пакетное чтение потоков | «пять студентов одного потока — поток прочитан не более одного раза» (X3b) + «ждёт итога — по снимку своего потока» (X3) |
| `inactivity-sweep.job`: «возврат выбывшего: бездействие от возврата» | Б-5 | `activeSince` после `reinstate` | `Ar`: «reinstate … activeSince = at» (U), `idleSince` (M, R) |
| Все файлы: строки `expect(error.kind).toBe(...)` (approve ×2, decline, complete-step ×4, complete-student, continue, drop(нет), end, enroll ×4, history, progress, reinstate ×2, start ×2) | урок 7 | `kind` — объявление Def | строка убрана, тест остался (код проверяет `expectErr`) |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `approve`/`decline`/`reinstate`: «админ, не ментор потока — ACCESS_DENIED» | `it.each` 3–4 роли → один `it` («админ») | Б-1: матрица в `student.policy.test.ts`; остаётся проводка Policy и «ничего не записано» |
| `list-enrollment-requests`: «студент потока» | `it.each` 3 роли → один `it`, название «не ментор потока (пользователь без роли)» | в данных `owner` не имеет записи в потоке, мутация D не отличима (правило читает только `stream`); название теперь честное, мутация «пропустить всех» его роняет |
| `dismiss`/`keep`/`list-alumni-review`: denied | `it.each` «организатор ok / ментор denied» → один `it` «ментор вне организаторов — ACCESS_DENIED, ничего не записано» (в `list-alumni` слит с «выборка не вызывается») | Б-3: таблица в трёх файлах; matrix — `group-participant.policy.test.ts` |
| `complete-step`: «повтор завершённого шага — already_completed, запись не пишется» | добавлено `expect(env.students.saved).toEqual([])` | Б-16: имя обещало «запись не пишется», проверки не было; ветка `already_completed` без `uow.register` — собственный код UC |
| `complete-step`: STUDY_CLOSED | `it.each` 4 статуса → один `abandoned` | Б-1 |
| `complete-student`: исход | `it.each` 3 исхода → один `not_advanced` с `moduleId` потока | Б-1; значение не по умолчанию |
| `drop-student` | `it.each` `enrolled`/`active` → один `it` на умолчательной записи `active` | Б-1 |
| `mark-abandoned`: причина | `it.each` `inactivity`/`by_mentor` → один `by_mentor` | Б-6 (`cause` — одна ветка входа; две строки остаются в `Ar`) |
| `reinstate`: возврат | `it.each([['ментор потока', mentor]])` (одна строка) → обычный `it` | оформление |
| `reinstate`: статусы потока | `it.each` 3 → один `enrollment` (см. X5) | Б-1 |
| `get-student-progress`: «окно возврата» | функция `sessionAt(now, streamId?)` → `sessionAt(now)`; комментарий поправлен | `viewAt(now)` вызывается до ветвления по потоку |
| `decline-enrollment-request`: схема причины | `it.each` `''`/`'   '`/`'\n\t '` → `''`/`'\n\t '` | Б-6; схема остаётся в UC (в домене тестов `trim`/`nonEmpty` для входа нет — см. «Дыры») |
| `inactivity-sweep.job`: «заявка не обходится» | `it.each` `requested`/`declined` → один `requested` | Б-6 |
| `enroll-student`: «живая запись в другом потоке того же модуля» | перенесён из блока «заявка» в «успех» (там он стоял без смысла, ожидает `enrolled`) | точное название блока |
| `complete-student`, шапка | комментарий переписан под оставшиеся сценарии | |

Оставил по причине «не дубль»:
- `get-student-progress`: `awaitsOutcome` true/false — две строки без значения по умолчанию (константа в любую сторону роняет одну из них).
- `set-next-preference`: `it.each` `not_advanced`/`unfinished` «повторить допустимо» и `it.each` тех же статусов «NEXT_NOT_ALLOWED» — **обратно к исходному виду** (см. «Дыры»: в домене матрица только `advanced` и `not_advanced + wants_next`).
- `list-group-exclusions`: «запись убрана организатором при пересмотре — исключение» — `group-exclusions.dqs.test.ts` держит только `abandoned`; случай `advanced + removed` в домене не покрыт.
- `enroll-student`: порядок отказов (`:169`) — не сливал (рекомендация разметки § 6 п. 4); гонка первой пачки; `it.each(verdicts)` (разные `moduleTitle` — разные ветки отображения).
- `return-session`, `start-session`: «автосмена занятия» в каждом UC отдельно — разные классы, разные вызовы `SessionSwitchDcs`; порядок записи «сначала другая, потом целевая» (D-15) — собственный код UC.
- `set-next-preference`: `it.each` «завершённая раньше / позже» — отличают `students[0]` от `students.at(-1)`; `inStream` берёт нужную.

## Новые

Нет.

## Новые якоря (тесты, названные в «где покрыто»)

Домен — ниже по пирамиде, вне Ф5 не удаляется. Ссылок на `it` соседних шагов `backend/` нет.

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `student.policy.test.ts`: `canDecideRequest` / `canReinstate` «админ…», «сам студент…» | approve, decline, reinstate |
| `stream.policy.test.ts`: `canDecideRequests` «админ, не ментор потока — denied…» | list-enrollment-requests |
| `group-participant.policy.test.ts`: `canDecide` «ментор школы — denied» | dismiss-alumni, keep-alumni, list-alumni-review |
| `student.ar.test.ts`: «StudentAr — занятие в закрытой записи» | continue, end, start, return-session |
| `student.ar.test.ts`: `returnSession`, `completeStep`, `completeStep — занятие`, `complete`, `choosePreference`, `reinstate (idleSince)` | return-session, complete-step, complete-student, set-next, inactivity |
| `student-reinstatement.dcs.test.ts`: «текущий шаг вне снимка — …» | reinstate |
| `school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» | accept-group-leave |
| `group-bases.dqs.test.ts`: «выпускник без выбора — graduate…», «удалена тема другого потока…» | list-group-exclusions |
| `own-student.dqs.test.ts`: «несколько записей потока — самая новая…» | get-student-in-stream |
| `student.rules.test.ts`: `noPendingRequest`, `notStudyingThisStream`, `streamRunning` | enroll-student, reinstate, decline |
| `stream.ar.test.ts`: `acceptsEnrollmentKey` «слово не введено» | enroll-student |

Якоря `summary.md` с путями в `backend/stream/src/student/` — `session-sweep.job.test.ts` (оба `it`) — не тронуты.

## Дыры, дубли вне границ, сомнения

Дыры домена (тест оставлен в `backend`, записать в долг):
- `StudentAr.choosePreference`: матрица статусов — в `student.ar.test.ts` только `advanced` (успех, три значения) и `not_advanced + wants_next → NEXT_NOT_ALLOWED`; `unfinished + wants_next`, `not_advanced`/`unfinished + wants_repeat` (успех) в домене не проверяются. Держат `set-next-preference.uc.test.ts` (две `it.each`). Мутация «запретить `wants_repeat` для не прошедшего» в домене не падает.
- `GroupExclusionsDqs`: случай «исключать при снятом организатором выпускнике (запись `advanced` + `alumniReview.removed`)» — только `list-group-exclusions.uc.test.ts` (в `group-exclusions.dqs.test.ts` лишь `abandoned`).
- Схема входа `DeclineEnrollmentRequestUcDef` (`trim`, `nonEmpty`, `maxLength(500)`): тестов в домене нет (в `stream.input.test.ts` нет такого входа); живут в `decline-enrollment-request.uc.test.ts` (Б-18: «своя логика схемы — оставить и записать»). Предложение разметки § 3 «перенести в `stream.input.test.ts`» — работа с доменом, вне этого шага.
- `reinstate.rejects` (таблица «статус → код отказа»): мутация W («requested → другая ошибка») не падает нигде; `from`/`rejects` — объявление перехода, и держит его, по TST-09, снимок состояния. Если снимок не содержит коды отказов по статусам — это дыра снимка, а не теста UC; удалённая строка UC («запись в статусе requested») защищала только таблицу.
- `StreamPolicy.canDecideRequests`: нет строки «студент этого потока» — в UC её нет тоже (данные `owner` не студент потока); отдельной дырой не считаю, но «студент потока» в тестах Policy не представлен.

Сомнения:
- Ссылки на `it` соседних шагов отсутствуют: все «где покрыто» — домен.
- Мутация S5 в `stream.ar.ts` совпала по времени с мутацией соседнего шага (см. «Инцидент» выше): файл вернул `git checkout --` (чистый hunk). Соседу — проверить, что его прогоны не видели моей мутации.
- Тесты Job: нет «сбоя одной записи» (по брифу — остаётся для Job); у обоих Job исполнитель `job.forEach` платформенный — его изоляцию сбоя держит тест `dmg-core`, свой сценарий не добавлял (прод-код и тесты Job здесь без собственного `try`).

Дубли вне границ: нет.

## Проверки

- `bunx biome check --write backend/stream/src/student` → `bunx biome check backend/stream/src/student`: 0 ошибок, 0 предупреждений.
- `bunx tsc --noEmit -p backend/stream`: без ошибок.
- `CI=true bun test ./backend/stream/src/student`: 166 pass / 0 fail (было 238).
- Домен, затронутый мутациями (`platform/domain/src/stream/`): после откатов `git status platform` пуст (мутировались только `student.policy.ts`, `stream.policy.ts`, `group-participant.policy.ts`, `student.ar.ts`, `school-student.dqs.ts`, `own-student.dqs.ts`, `group-bases.dqs.ts`, `student-reinstatement.dcs.ts`, `student.rules.ts`, `enroll-student.uc.ts`, `reinstate-student.uc.ts`, `decline-enrollment-request.uc.ts`, `stream.ar.ts`, и backend `enroll-student.uc.ts`, `inactivity-sweep.job.ts`, `get-student-progress.uc.ts`).
