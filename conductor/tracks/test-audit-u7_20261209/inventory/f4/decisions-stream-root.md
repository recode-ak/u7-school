# Решения Ф4 · stream (корень, DQS/DCS)

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.
Тестов до → после: 370 → 236 прогонов; объявлений `it`/`test`: 329 → 230 (`CI=true bun test platform/domain/src/stream/*.test.ts` — только 24 файла корня, без подкаталогов). Прод-код не менялся.

По файлам (прогонов до → после): `abandonment-recipients.dqs` 6 → 6; `alumni-review.dqs` 17 → 13; `course-mentors.dqs` 3 → 3; `group-admission.dcs` 9 → 5; `group-bases.dqs` 28 → 10; `group-exclusions.dqs` 4 → 3; `group-outsiders.dqs` 6 → 4; `own-student.dqs` 10 → 7; `passed-modules.dqs` 10 → 5; `school-day` 34 → 21; `school-student.dqs` 8 → 7; `session-switch.dcs` 7 → 6; `snapshot-diff.dqs` 31 → 21; `step-completion.dcs` 20 → 15; `stream-content-sync.dcs` 41 → 22; `stream-group-recipients.dqs` 7 → 3; `stream-launch.dcs` 8 → 7; `stream-lesson-steps.dqs` 3 → 2; `stream-members.dqs` 23 → 14; `stream-progress.dqs` 29 → 12; `stream-topic-leavers.dqs` 9 → 8; `student-progress.dqs` 49 → 36; `student-reinstatement.dcs` 7 → 5; `stream.module.student` 1 → 1 (переписан).

Пути — от `platform/domain/src/stream/`. Буква — мутация прод-кода из раздела «Проверки» (до — исходные тесты, после — новые). `Ar`-владелец вопроса указан файлом. Мутации касались только DQS/DCS/`school-day.ts` корня, каждая откатывалась сразу.

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `alumni-review.dqs.test.ts`: «оба основания (выбрал «дальше», тема жива): в списке» | Б-6 | `bases.every(∈ ALUMNI_BASES)` | «только wants_to_continue (тему потока удалили): в списке» (AL4: роняет и его, и удалённый) |
| `alumni-review.dqs.test.ts`: «старая запись без completedAt берёт updatedAt» | Б-1 | `graduatedAt` | `student/student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt» (якорь Ф3, не тронут) |
| `alumni-review.dqs.test.ts`: «раньше не спрашивали, а срок не вышел — никого» | Б-12 | `toAsk(…, undefined)` = `due`, пустой `due` — та же ветка | «раньше не спрашивали — все, кому пора» (AL11) |
| `alumni-review.dqs.test.ts`: «„оставил" после вопроса: срок сдвинулся…» | Б-6 | `dueAt` из `reviewAnchor` внутри `toAsk` | «„оставить" двигает срок…» (`due`), «срок наступил после прошлого вопроса — спрашиваем» (AL1, AL9) |
| `group-admission.dcs.test.ts`: `requestJoin` «отклонённая заявка основания не даёт: повторная заявка снова ждёт решения» | Б-2 | `isAdmittedByOrganizer` у `declined` | `group-participant/group-participant.ar.test.ts`: «isAdmittedByOrganizer: заявка %s» (строка «отклонена»), «после отклонения новая заявка перезаписывает прежнюю…» |
| `group-admission.dcs.test.ts`: `noteJoined` «принятый организатором, ранее вошедший в обход: вход снимается, события нет» | Б-1 | снятие входа при `hasBasis` | `group-participant.ar.test.ts`: «основание появилось у вошедшего в обход (%s): вход снимается, события нет»; проводку организатора держит «принятый организатором — основание: тишина…» (G3) |
| `group-admission.dcs.test.ts`: `noteJoined` «одобрение по основанию (basis) само основания не даёт», «отклонённая заявка основания не даёт» | Б-2 | таблица `isAdmittedByOrganizer` | `group-participant.ar.test.ts`: «isAdmittedByOrganizer: заявка %s» (строки «одобрена по основанию», «отклонена») |
| `group-bases.dqs.test.ts`: `it.each` «%s — основание studying», строка `enrolled` | Б-21/Б-6 | `isInProgress` по статусам | `student/student.ar.test.ts` — таблица «вопросы» (`outcomeCategory`/`isInProgress`); строка `active` оставлена («живая запись — основание studying», B1) |
| `group-bases.dqs.test.ts`: «две живые записи в разных потоках — основание studying одно» | Б-12 | дубль основания | не может упасть: `some` даёт одно значение (B1 `every` роняют «все основания вместе», «живая запись») |
| `group-bases.dqs.test.ts`: `it.each` «заявка в потоке (%s) — оснований нет», строка `declined` | Б-6 | `isInProgress` у `declined` | строка `requested` оставлена («заявка в потоке — оснований нет»); таблица — `student.ar.test.ts` |
| `group-bases.dqs.test.ts`: «после одобрения заявка (active) даёт основание studying» | Б-1 | `approve` + `isInProgress` | `student.ar.test.ts`: «requested → active…» (`approve`); `active` → studying — «живая запись…» |
| `group-bases.dqs.test.ts`: `it.each` «%s с выбором %s — wants_to_continue…», строки `advanced/wants_repeat`, `not_advanced/wants_repeat` | Б-2/Б-6 | `wantsToContinue` по выбору | `student.ar.test.ts`: «wantsToContinue: %s, выбор %s»; строка `advanced/wants_next` оставлена (независимость от удалённой темы, B11) |
| `group-bases.dqs.test.ts`: `it.each` «%s без выбора (%s) — только graduate…», строки `not_advanced/undecided`, `advanced/undefined` | Б-2 | `holdsAlumniBasis` по исходам | `student.ar.test.ts`: «holdsAlumniBasis: %s, решение «%s» → %j»; оставлен `advanced/undecided` («выпускник без выбора — graduate…») |
| `group-bases.dqs.test.ts`: `it.each` «убранный организатором выпускник (%s, выбор %s)…», строки `advanced/undecided`, `not_advanced/wants_repeat` | Б-2 | решение `removed` у `holdsAlumniBasis`/`wantsToContinue` | `student.ar.test.ts`: «holdsAlumniBasis…», «wantsToContinue: %s, выбор %s, решение %s → %j»; оставлена `advanced/wants_next` — проводка обоих оснований через `holdsAlumniBasis`, а не `isGraduate` (B5: до 3, после 1) |
| `group-bases.dqs.test.ts`: `it.each` «решение «оставить» (выбор %s) основания не меняет» (2 строки) | Б-2 | `kept` не снимает основания | `student.ar.test.ts`: «holdsAlumniBasis…» и «wantsToContinue … решение %s» (строки `kept`) |
| `group-bases.dqs.test.ts`: «решение «убрать» — на записи: другая запись-выпускник человека основание держит» | Б-6 | `some` по записям | «все основания вместе» (B3 `every` роняет) |
| `group-bases.dqs.test.ts`: `it.each` «роли школы %s — school_role без записей», строки `MENTOR`, `ORGANIZER` | Б-6 | `schoolRoles.length > 0` | оставлена строка `MENTOR, ORGANIZER` (B6: роняет и её, и «все основания вместе») |
| `group-bases.dqs.test.ts`: «ушедший оснований не даёт» | Б-2 | пустые основания у `abandoned` | `student.ar.test.ts` — таблица «вопросы»; `abandoned` остаётся в «решение организатора — основание само по себе» |
| `group-bases.dqs.test.ts`: «заявку участника принял организатор — основание organizer_decision, без записей и ролей» | Б-6 | `admittedByOrganizer` | «решение организатора — основание само по себе: у ушедшего с потока остаётся» (B7) |
| `group-bases.dqs.test.ts`: «записей и ролей нет — оснований нет» | Б-12 | пустой набор | «заявка в потоке — оснований нет» (`hasBasis false`, B8) |
| `group-exclusions.dqs.test.ts`: «ушёл из обоих потоков (A и B) — одна цель исключения» | Б-6/Б-12 | одна цель при двух записях | не может упасть (одна цель на пользователя); ветка исключения — «запись выбыла, оснований нет» (E2) |
| `group-outsiders.dqs.test.ts`: «одобрение по основанию (basis) и отклонённая заявка основания не дают — виден» | Б-2 | таблица `isAdmittedByOrganizer` | `group-participant.ar.test.ts`: «isAdmittedByOrganizer: заявка %s»; проводку держит «принятый организатором — основание…» (O2) |
| `group-outsiders.dqs.test.ts`: «кандидатов нет — список пуст» | Б-12 | `flatMap/sort` по пустому | не нужно: ветки нет |
| `own-student.dqs.test.ts`: «записей нет — undefined» (`inStream`) | Б-12 | пустой цикл | «записи другого потока не берёт — undefined» (та же ветка `return newest`) |
| `own-student.dqs.test.ts`: «единственная запись потока — она сама» | Б-6 | `newest === undefined` | «среди записей разных потоков выбирает запись нужного» (W1, W2) |
| `own-student.dqs.test.ts`: «записей нет — пусто» (`ordered`) | Б-12 | `sort` пустого | не нужно: ветки нет |
| `passed-modules.dqs.test.ts`: `it.each` «запись в статусе %s — не пройден» (`unfinished`, `enrolled`, `active`, `abandoned`) | Б-21/Б-6 | `isPassed` по статусам | `student.ar.test.ts` / `student.rules.test.ts` — таблица исходов; оставлена строка `not_advanced` как отдельный `it` (M1: до 6, после 1) |
| `passed-modules.dqs.test.ts`: «прошёл один модуль, второй не завершил — только пройденный» | Б-6 | фильтр `isPassed` + поиск потока | «запись с исходом «не пройден» — модуль не пройден» (M1), «пройден другой модуль» (M2) |
| `school-day.test.ts`: «зона школы — не зона процесса: Токио (UTC+9)» (`startOf`) | Б-6 | зона в `startOf` | «зона школы решает момент: Токио…» (`startOfDayAfterMonths` идёт через `startOf`) |
| `school-day.test.ts`: «граница года» (`startOf`) | Б-6 | `parseLocal` | не свой код (`LocalZone.parseLocal`, `kernel/src/local-zone.test.ts`) |
| `school-day.test.ts`: `it.each` «… — undefined», строки «не дата» (`завтра`), «пустая строка» | Б-6 | `DAY_RE` | оставлена «дата со временем» (якорь `$`, Z6) и «несуществующий день», «месяц 13», «29 февраля в невисокосный» |
| `school-day.test.ts`: `it.each` DST, строка `America/Santiago` | Б-6 | двоичный поиск | `America/Havana` (правое окно, Z1/Z17), `Asia/Beirut` (левое окно, Z18) |
| `school-day.test.ts`: «начало дня школы → этот день», «23:59:59.999 местного → ещё тот же день», «00:00 местного → уже следующий день», «старый поток со временем (12:00 UTC…)» (`dayOf`) | Б-6/Б-1 | границы `formatInput` | `kernel/src/local-zone.test.ts` (границы суток зоны); собственная логика `dayOf` (срез + зона) — «20:00 UTC … следующий день», «Орал/Токио», «круг» |
| `school-day.test.ts`: «0 дней — начало дня самого момента» | Б-6 | `shiftDay(…, 0)` | «день момента + N дней…» (Z14) |
| `school-day.test.ts`: «день момента + N месяцев → полночь местного времени того дня» | Б-6 | базовый сдвиг | «переход через границу года», «конец месяца подрезается», «Токио» (все идут через тот же `shiftMonths`) |
| `school-day.test.ts`: `it.each` «срок %p — не положительное целое…», строки `-1`, `NaN` | Б-6 | `months < 1`, `isInteger` | строки `0` (`< 1`, Z9) и `1.5` (`isInteger`, Z8) |
| `school-student.dqs.test.ts`: `isStudent` — `new SchoolStudentDqs([], …)` (одна из двух проверок `it`) | Б-12 | пустой набор | остаётся `[REC_A2]` (абандон) — та же ветка `length > 0` (SS4) |
| `school-student.dqs.test.ts`: `isStudentOf` — проверка `SCHOOL_B` | Б-6 | `length > 0` | `SCHOOL_A`/`SCHOOL_C` (SS5) |
| `school-student.dqs.test.ts`: «только выбывшая запись в школе A — не студент школы A» | Б-6 | `live()` внутри `liveIn` | «liveIn — живые записи потоков школы» (SS2: до 2, после 1 — роняет его) |
| `session-switch.dcs.test.ts`: «у B уже живое занятие (reused): открытое по-прежнему одно, changed пуст» | Б-6 | `changed` пуст при чужих закрытых | «у других записей открытых занятий нет: changed пуст…»; `reused` — ветка `Ar.startSession`, у DCS своей нет |
| `snapshot-diff.dqs.test.ts`: «оба снимка пусты: changed=false» | Б-12 | `Object.values(...).some` по пустому | «идентичные снимки: changed=false, всё пусто» (непустые снимки — строже) |
| `snapshot-diff.dqs.test.ts`: «удалён урок целиком: lessons.removed и его шаги в steps.removed» | Б-6 | `lessons.removed`, `steps.removed` | «из непустого в пустой…» (N2, N17) — те же строки кода, зеркало «добавлен новый урок» |
| `snapshot-diff.dqs.test.ts`: «добавлен в конец: index — позиция в новом, moved пуст» | Б-6 | `steps.added` index | «добавлен в середину…» (стрőже: чужие шаги сдвинуты) |
| `snapshot-diff.dqs.test.ts`: «удалён и добавлен под новым id на то же место: removed + added» | Б-6 | комбинация `removed`+`added` | «удалён…», «добавлен в середину…» — отдельных веток нет |
| `snapshot-diff.dqs.test.ts`: «дубликат stepId в новом снимке не даёт added» | Б-6 | `StepOrder` первое вхождение | переписанное «дубликат stepId в старом снимке…» (тот же `StepOrder` для обоих снимков) |
| `snapshot-diff.dqs.test.ts`: «детерминизм: повторный расчёт даёт тот же moved, входы не меняются» | Б-16 | идемпотентность, входы не мутируются | повтор не может упасть (чистая функция); «входы не меняются» — `stream-content-sync.dcs.test.ts`: «plan не меняет переданный снимок» |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «добавлен в конец, pivot — последний: newlyAhead» | Б-6 | `before=false` | «добавлен после pivot: newlyAhead» |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «перенос в другой урок не меняет сторону: списки пусты» | Б-6 | урок в `shiftsAround` не читается | «шаг переставлен, но остался по ту же сторону pivot» (N15b) |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «удалённый шаг не попадает ни в один список» | Б-12 | цикл идёт по `newer.steps` | не может упасть: удалённых там нет |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «снимки идентичны: списки пусты» | Б-6 | `continue` без пересечения | «шаг переставлен, но остался по ту же сторону pivot» (N15, N12) |
| `step-completion.dcs.test.ts`: «шаг вне потока без занятия — STUDENT_STEP_NOT_IN_STREAM (раньше «нужно занятие»)» | Б-6 | порядок: место шага раньше `student.completeStep` | «шага нет в потоке…» (C1: до 2, после 1) |
| `step-completion.dcs.test.ts`: «запись закрыта (исход поставлен) — STUDENT_STUDY_CLOSED, «хвост» не выдаётся» | Б-1/Б-2 | `STUDY_CLOSED` раньше «повторa» | `student/student.ar.test.ts` — «запись abandoned не живая — STUDENT_STUDY_CLOSED…» и «живость проверяется раньше повтора…» (decisions-stream-student, M); проводку ошибок DCS держит «шаг в потоке, но студенту не выдан» (C10) |
| `step-completion.dcs.test.ts`: «последний шаг публикует programFinished один раз; повтор — already_completed без события» | Б-1 | события и `program_end` | `student.ar.test.ts`: «последний шаг → finished: … programFinished и sessionClosed — по одному», «повтор последнего шага → STUDENT_SESSION_REQUIRED…»; уровень `stream` — «stream: последний шаг потока» |
| `step-completion.dcs.test.ts`: «B зачтён: после перехода на C отметка C проходит без STEP_NOT_CURRENT» | Б-6 | `currentStepId` после перехода | «B зачтён синхронизацией: отметка A — текущий C…» (C7, C12) |
| `step-completion.dcs.test.ts`: «предпоследний закрыт, последний зачтён — stream и programFinished» | Б-6 | `firstOpenAfter` → `undefined` | «все дальнейшие шаги зачтены — уровень stream» (C7, C12) |
| `stream-content-sync.dcs.test.ts`: `it.each` «%s без шагов — not_started…», строка `active` | Б-6 | `hasNoSteps` | оставлена `enrolled` с проверкой `status` в payload (статус по умолчанию не ловил подмену константы) |
| `stream-content-sync.dcs.test.ts`: «7: перенесён в другой урок…», «8: перенесён, порядок относительно текущего прежний», «11: шаг перешёл «после текущего» → «перед текущим»», «12: текущий шаг перенесён и остался текущим» | Б-1 | классификация сторон `shiftsAround` | `snapshot-diff.dqs.test.ts` — «пересёк «вперёд → назад»/«назад → вперёд»», «шаг переставлен, но остался по ту же сторону pivot» (N12, N15); `behind` и зачёт — «2: шаг добавлен перед текущим…» |
| `stream-content-sync.dcs.test.ts`: «13б: удалён текущий и добавлен под новым id — блокер» | Б-6 | `pivotInNew === null` | «3: удалён текущий (последний) шаг…» (D5) |
| `stream-content-sync.dcs.test.ts`: «14: удалён пройденный — не блокер, запись остаётся, computeProgress её не считает» | Б-6/Б-1 | `removedPassed` + прогресс | «13а: …removedPassed и behind» (D17); счёт — `student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются» |
| `stream-content-sync.dcs.test.ts`: «15: добавлен перед текущим, у студента запись issued — становится completed с пометкой» | Б-1 | `creditStep` по существующей записи | `student.ar.test.ts`: «запись issued — становится completed с пометкой, issuedAt не трогается» |
| `stream-content-sync.dcs.test.ts`: «16: только переименования — renamed, affected пуст, changed=true, поток обновлён» | Б-1/Б-6 | `renamed`, замена снимка | `snapshot-diff.dqs.test.ts`: «переименование проекта и урока…»; замена — «лишний id в подтверждении…» (D23: до 8, после 3) |
| `stream-content-sync.dcs.test.ts`: «17: снимки идентичны — changed=false, ни студентов, ни события» | Б-1/Б-6 | пустой diff, `unchanged` | `snapshot-diff.dqs.test.ts`: «идентичные снимки…»; идемпотентность — «19: повторный apply…» |
| `stream-content-sync.dcs.test.ts`: `it.each` «18: поток %s — refused…», строка `archived` | Б-21 | `canSyncContent` = `from` Def | оставлена `completed` (D1) |
| `stream-content-sync.dcs.test.ts`: «19: повтор со старым списком подтверждения — успех без изменений» | Б-6 | `affected` пуст → подтверждение не нужно | «19: повторный apply…» |
| `stream-content-sync.dcs.test.ts`: `it.each` «%s не попадает в план…», строки `advanced`, `not_advanced` | Б-21 | `isInProgress` по статусам | оставлен `abandoned` (D3) |
| `stream-content-sync.dcs.test.ts`: «смесь: зачёт получает только идущий, терминальный не меняется» | Б-6 | `apply` по `plan.students` | «ушедший не попадает в план…» (D3) |
| `stream-content-sync.dcs.test.ts`: «верный набор в другом порядке — принимается» | Б-6 | `Set` подтверждения | «лишний id в подтверждении — принимается…» (D12) |
| `stream-content-sync.dcs.test.ts`: «affected пуст, подтверждение пустое — принимается», «affected пуст, но подтверждён лишний id — принимается, студент не меняется» | Б-6 | `behind.length === 0 → continue` | «1: шаг добавлен в конец — tail…» (apply без подтверждения, D13) |
| `stream-content-sync.dcs.test.ts`: «успех: поток публикует contentSynced со счётчиками, у студентов событий нет» | Б-1 | событие `Stream.replaceContent` | `stream/stream.ar.test.ts`: «из %s: пишет снимок, version растёт, событие contentSynced со счётчиками» (файл соседнего шага; зависимость — см. «Сомнения») |
| `stream-group-recipients.dqs.test.ts`: «несколько организаторов и ментор — все по разу» | Б-6 | порядок/состав | «организатор и ментор потока — оба, организаторы первыми» (R3) |
| `stream-group-recipients.dqs.test.ts`: «организатор в списке повторён — один получатель» | Б-6 | `includes` | «ментор потока — он же организатор» (R1) |
| `stream-group-recipients.dqs.test.ts`: «организаторов нет — только ментор потока», «потока и организаторов нет — пусто» | Б-12 | `[]` в `spread`/цикле | ветки нет; «потока нет — только организаторы» (R2) |
| `stream-launch.dcs.test.ts`: «поток переходит в active» | Б-6 | вызов `stream.activate` | «поток не в наборе — STREAM_NOT_ENROLLING…», «первого шага в потоке нет — поток активен…» (L6) |
| `stream-lesson-steps.dqs.test.ts`: «несколько уроков — ключ lessonId каждого» | Б-6 | цикл по урокам | «шага, которого курс не отдал, нет; урок без шагов…» (два урока в одном `it`) |
| `stream-members.dqs.test.ts`: «факт по каждому студенту: статус, settled, inProgress, neverStarted» (`facts`, 6 статусов) | Б-21/Б-6 | поля `StreamStudentFact` | слит в «facts — все записи потока…» (`neverStarted` и `userId` добавлены в проекцию; K1–K3 ловит) |
| `stream-members.dqs.test.ts`: «заявок нет — пусто» (`requests`) | Б-12 | `filter` пустого | «только ждущие заявки…» (K5) |
| `stream-members.dqs.test.ts`: «запись на студента, порядок входа, hoursSinceLastActivity» | Б-6 | `map` по участникам | «студент без шагов…», «вернувшийся…» (K17) |
| `stream-members.dqs.test.ts`: «есть шаги — hasActivity true» | Б-6 | `lastActivityAt !== undefined` | «hasActivity — по шагам, activeSince его не даёт» (K14) |
| `stream-members.dqs.test.ts`: «терминальные статусы — всегда on_track» (3 строки) → один `it` с `abandoned` | Б-21 | `isInProgress ? lagOf : on_track` | строка `abandoned` (K11) |
| `stream-members.dqs.test.ts`: «медиана: on_track по времени, но отстаёт на 30%+ → lagging» | Б-6 | порог `pace` | «lagReason…» (pace), «вернувшийся…» (K19) |
| `stream-members.dqs.test.ts`: «без шагов, activeSince 10 часов назад — отсчёт от activeSince», «activeSince раньше последнего шага — отсчёт от шага» | Б-1 | `idleSince` | `student.ar.test.ts`: `describe('idleSince')` — «шаг позднее activeSince», «activeSince позднее шага», «только activeSince — он; только шаг — шаг»; проводку `idleSince` (а не `lastActivityAt`) держит «вернувшийся…» (K9) |
| `stream-members.dqs.test.ts`: `describe` «занятие (ФР-17)»: «начатое занятие без отметки шага — не отстаёт», «только занятие, шагов нет — часы от занятия» | Б-1 | сессия в `lastActivityAt` | `student.ar.test.ts`: «lastActivityAt — максимум по шагам и lastActionAt занятий, в том числе закрытых» |
| `stream-progress.dqs.test.ts`: «пустой поток — пустой список», «пустой поток — нули» | Б-12 | `flatMap/filter` пустого | ветки нет |
| `stream-progress.dqs.test.ts`: «зачисленный без шагов — учится, не отстаёт» | Б-1 | 0 часов, 0%, `enrolled` | `stream-members.dqs.test.ts`: «студент без шагов — on_track, 0 часов»; `student-progress.dqs.test.ts`: «пустой снимок — 0/0, 0%» |
| `stream-progress.dqs.test.ts`: «отставание не пересчитывается: lag строки равен записи `StreamMembersDqs.roster`» | Б-11 | ожидание из того же прод-кода | «строка на студента потока…» (литерал `lag`), порядок и «⏳ побеждает 🛑» (сырой `lag` остаётся) |
| `stream-progress.dqs.test.ts`: «считаются только шаги снимка: пройденный шаг вне снимка не прибавляет прогресс» | Б-1 | `computeProgress` по снимку | `student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются»; передачу снимка — «строка на студента потока…» (`total: 4`) |
| `stream-progress.dqs.test.ts`: `it.each` standing — `critical`, `awaiting_outcome`, `lagging`, `on_track`, `passed`, `not_mastered`, `unfinished`, `left` | Б-6/Б-2 | `standingOf` | `lag.lagLevel`-метки держит «critical → awaiting_outcome → lagging → on_track → завершённые» (P4, P5, P12, P14, P15); `left` — «уход — left…»; `awaiting_outcome`, `passed` — «⏳ побеждает 🛑», «итог поставлен — passed…»; знаки исходов — `student.ar.test.ts` (`moduleSign`) |
| `stream-progress.dqs.test.ts`: «⏳ побеждает ⚠️…» | Б-6 | `awaitsOutcome` раньше `lagLevel` | «⏳ побеждает 🛑…» |
| `stream-progress.dqs.test.ts`: «пустой снимок: у учащегося нет «пройдено всё»…» | Б-1 | `total > 0` в `awaitsOutcome` | `student-progress.dqs.test.ts`: «пустой снимок — не ждёт, даже когда шаги студента пройдены» (S20); `progress` 0/0 — «пустой снимок — 0/0, 0%» (S1) |
| `stream-progress.dqs.test.ts`: «инвариант: total = studying + left + passed + notMastered + unfinished» | Б-16 | сумма счётчиков | следует из литералов «счётчики…»; сам по себе не может упасть там, где они зелёные (P7, P8: до 2/0, после 1/1) |
| `stream-progress.dqs.test.ts`: «студент другого потока в сводку не входит» | Б-6 | `total` по строкам | слит в «счётчики…» (чужой студент во входе, `total` 11; P18: до 1, после 1) |
| `student-progress.dqs.test.ts`: «0/4 — только начал» | Б-6 | `completed 0` | «3/4 — многопроектный» |
| `student-progress.dqs.test.ts`: `computeStepTimeStats` «нет шагов» (`timing([], WHOLE)`), «границы» — `stats(20)` | Б-12/Б-6 | пустой цикл; `deep` | «незавершённые шаги пропускаются», `stats(15)` |
| `student-progress.dqs.test.ts`: `describe` «время шага по занятиям (Р-6)»: «шаг без занятий не учитывается: не ноль, а вне статистики, медиана null» | Б-1/Б-6 | `studyTimeOf === undefined → continue` | `student.ar.test.ts`: `describe('StudentAr.studyTimeOf (Р-6)')`; `continue` — «незавершённые шаги пропускаются: все нули» |
| `student-progress.dqs.test.ts`: «медиана двух шагов (1 и 5 минут) — 3» | Б-1 | чётная медиана | `student/duration-sample.test.ts`: «чётное число — среднее двух центральных…» |
| `student-progress.dqs.test.ts`: `awaitsOutcome` «часть шагов снимка не выдана — не ждёт» | Б-6 | `completed === total` | «шаг выдан, но не пройден — не ждёт» |
| `student-progress.dqs.test.ts`: `awaitsOutcome` «пройденный шаг вне снимка не засчитывается: A–C и чужой шаг — не ждёт» | Б-1 | `computeProgress` по снимку | «частичный снимок: шаги чужих проектов не считаются» (S2) |
| `student-progress.dqs.test.ts`: `it.each` «итог поставлен (%s) — не ждёт» (`not_advanced`, `unfinished`), «ушёл из потока — не ждёт» | Б-21 | `isInProgress` | остался один «итог поставлен — не ждёт…» (`advanced`, S21: до 4, после 1) |
| `student-progress.dqs.test.ts`: «последний шаг зачтён синхронизацией — ждёт итога: состояние, а не событие» | Б-6 | `completed` по `credit` | «computeProgress считает помеченный шаг завершённым» (S22) |
| `student-progress.dqs.test.ts`: «в снимок добавили шаг — снимается; после его прохождения возвращается» | Б-16 | «состояние, а не событие» | не может упасть: чистая функция без памяти (проверяет `total`/`completed`, как «шаг выдан, но не пройден») |
| `student-progress.dqs.test.ts`: `buildStepHistory` «нет шагов — пустая история» | Б-12 | `map` пустого | ветки нет |
| `student-progress.dqs.test.ts`: `buildStepHistory` «studyMs — то же время, что у studyTimeOf…» | Б-1/Б-11 | `studyTimeOf` | `student.ar.test.ts`: `StudentAr.studyTimeOf (Р-6)`; проводку — «завершённый в занятии шаг…» (S28) |
| `student-progress.dqs.test.ts`: `buildStepHistory` «шаг без занятий — studyMs пусто, но даты есть» | Б-6 | `completedAt`/`studyMs` passthrough | «выданный, но не завершённый шаг…» |
| `stream-topic-leavers.dqs.test.ts`: «тема жива, других оснований нет — предупреждают» | Б-6 | `toWarn` не читает тему | «выбравший «дальше» не получает ничего…» (поток с живой темой, Y2, Y5); «потока без темы тоже…» |
| `student-reinstatement.dcs.test.ts`: «записей шагов нет, первый шаг снимка — текущий: он выдан в at» | Б-1 | выдача шага при `reinstate` | `student.ar.test.ts` — `reinstate` (шаг выдаётся, если записи нет); ветка DCS «текущий в снимке» — «текущий шаг в снимке…» (V1) |
| `student-reinstatement.dcs.test.ts`: «записей шагов нет, текущий вне снимка — выдан первый шаг снимка» | Б-6 | поиск первого открытого | «текущий вне снимка, ни один шаг не завершён — выдан первый шаг снимка» (V3) |
| `stream.module.student.test.ts`: «контракт не экспортирует классы и DQS (D-45)» (27 имён вручную) | Б-16 | закрытый список имён | заменён общим инвариантом, см. «Переписанные» |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `abandonment-recipients.dqs.test.ts`: `it.each` «%s + %s — сообщать некому» | строки `self+inactivity`, `self+by_mentor` → `self+inactivity`, `mentor+voluntary` | Б-6 + Б-16: `self+by_mentor` — та же ветка; `mentor+voluntary` — единственная проверка условия на `cause` во второй ветке (A1, A2: до 0, после 1) |
| `alumni-review.dqs.test.ts`: «раньше не спрашивали — все, кому пора» | `toEqual(many.due(DUE))` → `ids(many.toAsk(DUE, undefined))` = `[USER_A, USER_B]` | Б-11: ожидание из того же кода (ловило только расхождение `due` и `toAsk`); AL8 теперь роняет (до 1, после 2) |
| `own-student.dqs.test.ts`: «статус не важен: свежая выбывшая запись важнее старой завершённой» | `advanced` + `abandoned`, порядок `[старая, новая]` → `active` + `abandoned`, порядок `[новая, старая]` | Б-16: ни `advanced`, ни `abandoned` не «живые» — мутация «живая запись предпочтительнее» не падала; порядок `[старая, новая]` не отличает её от верной (W5: до 0, после 1) |
| `own-student.dqs.test.ts`: «равный enrolledAt — порядок не зависит от порядка входа» | сравнение двух порядков между собой → литерал `[first, second]` для обоих порядков, имя «по uuid по возрастанию…» | Б-16: проверка слабее заявленной — инверсия направления сравнения `uuid` проходила (W4: до 0, после 1) |
| `passed-modules.dqs.test.ts`: `it.each` «запись в статусе %s…» + таблица из двух случаев | → два отдельных `it` («запись с исходом «не пройден»…», «пройден другой модуль…») | снята таблица, оставлены строки с разной причиной (фильтр `isPassed`; поиск потока по записи) |
| `school-day.test.ts`: `it.each` «срок %p — не положительное целое…» | `[0, -1, 1.5, NaN]` → `[0, 1.5]` | Б-6: разные ветки только у `0` (`< 1`) и `1.5` (`isInteger`); `-1`, `NaN` — повтор |
| `snapshot-diff.dqs.test.ts`: «добавлен в середину: сдвиг чужих шагов не считается moved» | + `expect(result.changed).toBe(true)` | Б-16 (N6): `changed` без учёта шагов не падал, когда ушёл «добавлен в конец» — других тестов «только шаги» не было |
| `snapshot-diff.dqs.test.ts`: «перестановка двух соседних…» | «`moved` ровно один, `from/to` согласованы» (проверка по самому результату) → литерал: `moved` — `c` (3 → 2) | Б-16/T11: при равенстве НОП сохраняется более ранний шаг старого порядка — какой шаг `moved`, тест не проверял (N9: до 0, после 1) |
| `snapshot-diff.dqs.test.ts`: «перенос в другой проект с сохранением порядка…» | `lessonId` `L1`/`L2` → один `L` в обоих проектах | Б-16: при разных `lessonId` `projectId` в `samePlace` не проверялся (N7: до 0, после 1) |
| `snapshot-diff.dqs.test.ts`: «дубликат stepId в снимке — учитывается первое вхождение» | `['a','a','b'] → ['a','b']` (пусто везде) → `['a','b','a'] → ['b']`, `removed` = `a` с `index: 1` | Б-16: прежний вход не менял отчёт при любом вхождении (N10: до 0, после 1) |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «pivot нет в старом: только добавленные…» | `['a','b'] → ['x','p','y','a','b']` → `['a','b'] → ['a','x','p','y','b']`; `pivotInNew: 3`; «старые шаги не считаются» | Б-16: все старые шаги были после pivot, `pivotOld !== null` не проверялся (N13: до 0, после 1) |
| `step-completion.dcs.test.ts`: «шага нет в потоке…» | убран `expect(error.kind).toBe('validation')` | `kind` — объявление `StudentErrors`, держат тип и снимок `errors.md` (урок 7) |
| `step-completion.dcs.test.ts`: «повтор завершённого шага в новом занятии — already_completed…» | поток `small` → `multi` (есть шаги после текущего) | Б-16: в `small` после текущего шагов нет, `!hasCompleted(current)` в `issueTail` не проверялся (C4: до 0, после 1) |
| `step-completion.dcs.test.ts`: «хвостовой шаг уже выдан — в новом занятии already_completed (дубля нет)» → «текущий завершён, а хвостовой шаг уже выдан (запись прежнего формата)…» | естественный повтор → студент с завершённым текущим и выданным `NEW_S` | Б-16: в естественном сценарии `issueStep` сам делает хвост текущим, и срабатывал `!hasCompleted(current)`, а не `hasIssued` (C5: до 0, после 1) |
| `step-completion.dcs.test.ts`: «все дальнейшие шаги зачтены — stream, programFinished…» | убраны события, `closedBy`, повтор в новом занятии | Б-1: `programFinished`/`program_end`/`SESSION_REQUIRED` — `student.ar.test.ts` (L708, L592); оставлен уровень `stream` |
| `stream-content-sync.dcs.test.ts`: «2: шаг добавлен перед текущим…» | снимок `[A,B,C]` → `[A,B,C,D]`, + `tail` не задан | Б-16: следующего шага за текущим не было — `ahead.includes(next)` не проверялся (D10: до 0, после 1) |
| `stream-content-sync.dcs.test.ts`: «13в: добавлен под новым id после текущего…» | `[A,B,C,Y]` → `[A,B,Y,C,D]` (Y сразу после текущего), + `tail` не задан | Б-16: Y в конце — следующим за текущим шагом был старый `C`; `hasCompleted(current)` не проверялся (D9: до 0, после 1) |
| `stream-content-sync.dcs.test.ts`: «3», «5», «18», «лишний/недостающий id»: `kind` | убраны `expect(error.kind)` | урок 7: `kind` — объявление `StreamErrors` |
| `stream-members.dqs.test.ts`: «facts — все записи потока…» | + `neverStarted`, `userId` в проекции | слит с удалённым «факт по каждому студенту» (K3, K3b) |
| `stream-members.dqs.test.ts`: «медиана считается только по учащимся…» | `active 10 ч` + `abandoned 72 ч` → `active 1 ч`, `active 50 ч`, `abandoned 30 суток`; ожидание `['on_track','lagging','on_track']` | Б-16: прежний вход проходил и при медиане по всем (K10: до 0, после 1) |
| `stream-members.dqs.test.ts`: «hasActivity — по шагам и занятиям, activeSince его не даёт» | имя без «и занятиям» | Б-16: занятия не использовались во входе (покрыто `student.ar.test.ts`: «lastActivityAt — максимум…») |
| `stream-progress.dqs.test.ts`: «счётчики…» | `all()` с чужим студентом; `left` 1 → 3, `passed` 1 → 2, `total` 11 | Б-16: все счётчики были равны 1 — подмена одного другим не падала (P8, P16: до 0, после 1); чужой поток — P18 |
| `student-progress.dqs.test.ts`: «индексы и заголовки (1-based) и размер урока…» | `toMatchObject` без `stepIndex`/`totalSteps` → `toEqual` полной позиции | Б-16: имя «размер урока» без проверки |
| `student-progress.dqs.test.ts`: `computeStreamProjectProgress` «0/2, 1/2, 2/2» | строка `[A]` → строки `[A,B]`, `[A,C]` | Б-16: `every` → `some` по урокам и по шагам проходил (S8, S8b: до 0, после 1) |
| `student-progress.dqs.test.ts`: `buildNavigationTree` «1/2 шагов…» | + второй студент `[A done, B open, C done]` → проект `current` | Б-16: `&& !hasCurrent` не проверялся (S4: до 0, после 1) |
| `stream-topic-leavers.dqs.test.ts`: «потока нет — писать некому» | кандидат с основанием → кандидат без основания (`removed: [STREAM]`), имя «…даже когда у кандидата нет основания» | Б-16: с основанием кандидат не был «проигравшим» и без ветки `stream === undefined` (Y2: до 0, после 1) |
| `student-reinstatement.dcs.test.ts`: «текущий шаг в снимке…» | текущий `B` (первый открытый) → текущий `C` при незавершённом `B` | Б-16: текущий совпадал с первым открытым — «шаг в снимке → вернуть как есть» не отличался от поиска (V1: до 0, после 1) |
| `stream.module.student.test.ts` | закрытый список 27 имён → «контракт не экспортирует DCS, Def агрегатов и state (D-69)»: `Object.keys(contract)` не содержит имён на `Dcs`/`ArDef`/`State` | см. «Решение по `stream.module.student.test.ts`» |

## Решение по `stream.module.student.test.ts`

Остался один `it` («контракт не экспортирует классы и DQS (D-45)»), перечислял 27 имён вручную. Основание решения:
- ARC-04 (`arch:check`) проверяет, **кто** импортирует (только `contract`, `index` — для своего пакета реализации), и не проверяет, **что** экспортирует `contract.ts`: «состав — ревью» (rules.md). Снимок `docs/state` состав контракта не показывает. Значит, держит правило только этот тест.
- D-45 в части «Ar/DQS не экспортируются» заменён D-69 (Ar, Policy, DQS — «по нужде» зависимых модулей, с JSDoc, D-74); неизменным остаётся «DCS, Def агрегатов и state — нет». Прежний список спорил с D-69 (запрещал Ar/DQS) и не ловил новое имя (закрытый список: `GroupAdmissionDcs` ловился, а новый `FooDcs` — нет).
- Переписан в общий инвариант по D-69: имена на `Dcs`/`ArDef`/`State` не попадают в `Object.keys(contract)`. Проверено предикатом на `GroupAdmissionDcs`, `GroupParticipantArDef`, `StreamState` — срабатывает; на текущем контракте — 0 имён (`StreamPolicy`, `StudentStatus` не затронуты). Мутацию самого `contract.ts` не делал (файл вне DQS/DCS, соседи его читают).
- Перенос в `arch:check` — сомнение 1.

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `group-bases.dqs.test.ts`: «живая запись — основание studying», «заявка в потоке — оснований нет», «выбор «дальше» — wants_to_continue, даже когда тему потока удалили», «выпускник без выбора — graduate, пока тема потока не удалена», «убранный организатором выпускник — оба основания выпуска … сняты», «роли школы — school_role без записей», «все основания вместе…» | строки `it.each` и копии: `enrolled`, `declined`, `wants_repeat`, `not_advanced/undecided`, `advanced/undecided` (removed), `kept`, роли `MENTOR`/`ORGANIZER`, «после одобрения заявки», «две живые», «ушедший» |
| `own-student.dqs.test.ts`: «записи другого потока не берёт — undefined», «среди записей разных потоков выбирает запись нужного» | «записей нет — undefined», «единственная запись потока» |
| `passed-modules.dqs.test.ts`: «запись с исходом «не пройден» — модуль не пройден», «пройден другой модуль — только он и попадает в результат» | строки статусов, «прошёл один модуль, второй не завершил» |
| `school-day.test.ts`: «зона школы решает момент: Токио…» (`startOfDayAfterMonths`), строки `Havana`, `Beirut` | `startOf`: Токио, граница года, Santiago |
| `snapshot-diff.dqs.test.ts`: «шаг переставлен, но остался по ту же сторону pivot», «добавлен после pivot: newlyAhead» | `shiftsAround`: «перенос в другой урок…», «снимки идентичны», «добавлен в конец, pivot — последний»; `stream-content-sync.dcs.test.ts` строки 7, 8, 11, 12 (Б-1) |
| `step-completion.dcs.test.ts`: «B зачтён синхронизацией: отметка A — текущий C…», «все дальнейшие шаги зачтены — уровень stream», «шага нет в потоке…» | «после перехода на C…», «предпоследний закрыт…», «шаг вне потока без занятия» |
| `stream-content-sync.dcs.test.ts`: «1», «2», «3», «5», «6», «9», «10», «13а», «13в», «18», «19: повторный apply», «19: повтор после частичного зачёта», «20», «ушедший не попадает в план…», «affected непуст, подтверждения нет…», «лишний id…», «недостающий id…», «успех: mode sync…», «plan ничего не мутирует», «plan не меняет переданный снимок», «apply при отказе блокера не мутирует…» | удалённые строки таблицы исходов 7, 8, 11, 12, 13б, 14, 15, 16, 17, повторы 18/19, `смесь`, `порядок`, пустые `affected` |
| `stream-members.dqs.test.ts`: «facts — все записи потока…», «вернувшийся…», «hasActivity — по шагам…» | «факт по каждому студенту…», «без шагов, activeSince…», «есть шаги — hasActivity true», сессионные тесты |
| `stream-progress.dqs.test.ts`: «строка на студента потока…», «⏳ побеждает 🛑…», «итог поставлен — passed…», «critical → awaiting_outcome → … → завершённые», «счётчики…» | `it.each` standing, «пустой снимок: …», «зачисленный без шагов», «инвариант», «чужой поток в сводку» |
| `student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются», «пустой снимок — не ждёт…», «computeProgress считает помеченный шаг завершённым» | «0/4», `awaitsOutcome`: «вне снимка», «зачтён синхронизацией», «в снимок добавили шаг» |
| `student/student.ar.test.ts` (соседний шаг): «graduatedAt: у старой записи без completedAt — updatedAt» (якорь Ф3), `describe('idleSince')`, «lastActivityAt — максимум по шагам и lastActionAt занятий…», `describe('StudentAr.studyTimeOf (Р-6)')`, «holdsAlumniBasis…», «wantsToContinue … решение %s» | `alumni-review.dqs`, `stream-members.dqs`, `student-progress.dqs`, `group-bases.dqs` |
| `group-participant/group-participant.ar.test.ts` (соседний шаг): «isAdmittedByOrganizer: заявка %s», «основание появилось у вошедшего в обход (%s): вход снимается, события нет» | `group-admission.dcs`, `group-outsiders.dqs` |
| `stream/stream.ar.test.ts` (соседний шаг): «из %s: пишет снимок, version растёт, событие contentSynced со счётчиками» | `stream-content-sync.dcs`: «успех: поток публикует contentSynced…» |

## Дыры, дубли вне границ, сомнения

**Дыры** (мутация не падает ни до, ни после; новых тестов не добавлял):
1. `group-outsiders.dqs.ts`: участник, которого нет в списке (`!participant.isOutsider()`: исключён или вышел), в DQS не проверен — ни одного кандидата без `outsider` или с `EXCLUDED` (O1). `isOutsider` покрыт `group-participant.ar.test.ts` («isOutsider: %s»), но проводка фильтра в `entryOf` — нет.
2. `stream-members.dqs.ts`, `requests()`: заявка чужого потока не отфильтрована тестом (K6); `roster` держится косвенно `stream-progress.dqs.test.ts`: «студент другого потока в список не попадает» (K15), `memberFacts`/`facts` фильтра по потоку не имеют.
3. `stream-members.dqs.ts`: граница «ровно 7 суток» (`> CRITICAL_AFTER_HOURS`) не проверена (K12), 4 суток — проверена.
4. `snapshot-diff.dqs.ts`: `changed` отдельно по проектам/урокам (N6b, N6c): переименование в тестах всегда сразу и проекта, и урока.
5. `school-day.ts`: правило високосного года 100/400 не проверено (Z5, тесты — 2026/2028); `date < 1`, `date > last` (Z3, Z4), `month` вне 1–12 (Z7) — эквиваленты через `parseLocal`/`dayOf(hi)`, не дыры.
6. `step-completion.dcs.ts`: `if (!issued.ok) return issued` в `issueTail` недостижимо (`hasIssued` проверен выше, C13); `done.value === 'finished' ||` — избыточно: `Ar.completeStep` возвращает `finished` ровно при `nextStepId === undefined`.
7. `student-progress.dqs.ts`: `top && top.count > 0 ? top : null` — ветка `null` недостижима (S30: если `medianMs` есть, одна из категорий не пуста).
8. `stream-content-sync.dcs.ts`: ветка `blocker.code === 'CONTENT_NOT_SYNCABLE'` в `apply` эквивалентна отказу `stream.replaceContent` (тот же код ошибки; `plan.students` при `refused` пуст) — D22 не падает; код избыточен.

**Дубли вне границ:**
- `backend/stream/src/stream/uc/sync-stream-content.uc.test.ts`, `preview-stream-content-sync.uc.test.ts` — возможные повторы отказов `SYNC_NEEDS_CONFIRMATION`/`SYNC_REMOVES_CURRENT_STEP` и плана ↔ `stream-content-sync.dcs.test.ts` (Б-1); не открывал.
- `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`, `dismiss-alumni.uc.test.ts`, `list-group-exclusions.uc.test.ts` — возможные повторы веток `AlumniReviewDqs`/`GroupExclusionsDqs`; не открывал.

**Сомнения:**
1. `stream.module.student.test.ts`: инвариант «в контракте нет `Dcs`/`ArDef`/`State`» — требование D-69, которое проверяет только этот тест. Предложение: правило `arch:check` на состав `contract.ts` (экспорт без `Dcs`/`ArDef`/`State`, Ar и DQS — с JSDoc «кто и зачем», D-74); тогда тест уходит (TST-09).
2. `school-student.dqs.test.ts`: «каждый метод отвечает массивом или булевым значением даже при двух живых записях» оставлен (не Б-17: инвариант выборки — «у человека несколько живых записей, одной «его» записи без потока нет», новый метод `first()` роняет тест, SS6). Но это требование к форме API DQS; возможно, ему место в `arch:check`/ревью, а не в тесте с обходом `prototype`.
3. `stream-content-sync.dcs.test.ts`: «успех: contentSynced…» удалён в пользу `stream/stream.ar.test.ts`; тест в каталоге соседнего шага (строка 376, уже сдвинулась) — если шаг его удалит или перепишет, `contentSynced` останется без стража.
4. Таблица исходов 1–20 в `stream-content-sync.dcs.test.ts` (имена `it` начинаются с номера строки брифа `stream-content-sync/slices/domain.md`) после удалений получила разрывы (нет 7, 8, 11, 12, 13б, 14–17). Номера — ссылка на удалённый трек; предлагаю при следующем касании убрать номера из имён.
5. `student-progress.dqs.ts`, `buildNavigationTree`: `completedLessons` считает уроки с ≥1 завершённым шагом (`completedSteps > 0`), а не завершённые уроки; имя поля и тип `NavigationTree` обещают второе. Проект, где пройден первый урок целиком, а второй не начат (и нет выданного шага), получит статус `locked`. Достижимо только без выданного шага (поток пройден до конца — тогда `completed`), поэтому, скорее, имя поля неточно; прод-код не трогал.
6. `school-day.test.ts`: `dayOf` и `startOf` почти целиком обёртки над `LocalZone` (`kernel/src/local-zone.test.ts`); собственный код — `dayParts`, `shiftDay`, `shiftMonths`, `firstMomentOf`. Оставшиеся 21 прогон — по ним; если зона получит `startOfDay(zone, day)`, тесты `dayOf`/`startOf` дублируют ядро.

## Уроки

1. **Таблицу `it.each` по статусам из Ar-вопроса в DQS-тесте (`isInProgress`, `isPassed`, `wantsToContinue`, `holdsAlumniBasis`) — на одну строку**: владелец матрицы — Ar (Б-21/Б-2). Но строка должна отличаться от значения по умолчанию и от соседнего ответа: `enrolled`/`active` одинаково «живые», а для `not_advanced` ответ отличается от `advanced` (M1).
2. **Тест, где ожидание строится вызовом того же прод-кода** (`many.due(DUE)`, `new …Dqs().roster(AT)`, `studyTimeOf(A)`, «повтор расчёта равен первому») — Б-11/Б-16: ловит только расхождение двух вызовов. Переписывать литералом.
3. **В DQS с `sort`/`filter` пустой вход и «входы не меняются» — не тесты**: ветки нет, чистая функция без памяти.
4. **Счётчики в сводке с одинаковыми значениями (1, 1, 1, 1) не ловят подмену счётчика другим** — делать разными (P8, P16).
5. **Вход, где «нужный» шаг совпадает с первым/следующим/текущим, не ловит ветку выбора** (V1, D9, D10, C4, C5): минимум одно значение между ними.
6. **Порядок входа — часть теста выбора по максимуму/предпочтению**: `[старая, новая]` не отличает «предпочесть живую» от «взять новую» (W5).

## Проверки

- `CI=true bun test platform/domain/src/stream/*.test.ts` — 236 pass, 0 fail (24 файла; до: 370 pass).
- `ls platform/domain/src/stream/*.test.ts | xargs bunx biome check` — без ошибок; `bunx tsc --noEmit -p platform/domain` — пусто; `--noUnusedLocals` по тестам корня — чисто (удалены `U2`, `L1`, `L2`, `UNKNOWN`, импорты).
- Мутации: скрипт-харнесс (в scratchpad), по одной, прод-файлы корня (`*.dqs.ts`, `*.dcs.ts`, `school-day.ts`), откат сразу; «до» — копии исходных тестов (`zz-orig.*`, удалены), «после» — новые. `git status` каталога после: прод-код корня не изменён (в `stream/stream.ar.ts` — правка соседнего шага, не моя). Всего около 250 мутаций, ниже — те, что определяют «где покрыто» и решения.

| | Мутация | До | После |
|---|---|---|---|
| A1/A2 | `abandonment-recipients`: убрана проверка `cause` у `mentor` / `who` у `self` | 0 | 1: «mentor + voluntary — сообщать некому» |
| B1/B3 | `group-bases`: `some` → `every` (studying / graduate) | 6 / 7 | 2 / 2: «роли школы», «все основания вместе» |
| B4 | `isGraduate` без `!` у `removedTopicStreamIds` | 12 | 5 |
| B5 | `isGraduate` через `isGraduate()` вместо `holdsAlumniBasis()` | 3 | 1: «убранный организатором выпускник…» |
| B9 | `removedTopicStreamIds.has(streamId)` → `size > 0` | 1 | 1: «удалена тема другого потока — graduate остаётся» |
| G1/G2/G3/G4/G5 | `group-admission`: `!hasBasis` в `requestJoin` / `noteJoined`; `admittedByOrganizer: false`; `records` → `[]`; вызван другой метод | 3 / 6 / 2 / 2 / 3 | 2 / 3 / 1 / 2 / 2 |
| E1–E3 | `group-exclusions`: убран выход `left === undefined` / `hasBasis`; записи только `left` | 1 / 1 / 1 | 1 / 1 / 1 |
| O1 | `group-outsiders`: убран `!participant.isOutsider() ||` | 0 | 0 (дыра 1) |
| O2–O4 | `admittedByOrganizer: false`; убран `if (hasBasis)`; сортировка по `since` наоборот | 1 / 2 / 1 | 1 / 2 / 1 |
| W1–W7 | `own-student`: убран `belongsToStream`; `>` → `<`; убран «живые первыми»; uuid наоборот; «живая предпочтительнее» в `inStream`; `enrolledAt` наоборот; `return 0` вместо uuid | 2 / 2 / 1 / 0 / 0 / 2 / 1 | 2 / 2 / 1 / 1 / 1 / 2 / 1 |
| M1–M4 | `passed-modules`: убран `isPassed`; `streams[0]`; без `Set`; убран `undefined` | 6 / 2 / 1 / 1 | 1 / 2 / 1 / 1 |
| SS1–SS7 | `school-student`: `live` без фильтра; `liveIn` без `live()`; без школы; `>= 0` ×2; метод `first()`; без `belongsToStream` | 4 / 2 / 2 / 1 / 3 / 1 / 2 | 3 / 1 / 2 / 1 / 1 / 1 / 2 |
| X1–X6 | `session-switch`: убран `hasOpenSession`; `res.value !== undefined → true`; убран `changed.push`; убраны ранние `return` обоих методов; вызван `startSession` вместо `returnSession` | 2 / 1 / 3 / 1 / 1 / 2 | 1 / 1 / 3 / 1 / 1 / 2 |
| N1–N4 | `snapshot-diff`: фильтры `added` проектов, `removed` проектов, `removed`/`added` уроков | 3 / 2 / 4 / 4 | 3 / 2 / 3 / 4 |
| N6 | `changed` без `steps` | 1 | 1: «добавлен в середину…» (assert `changed`) |
| N7 | `samePlace` без `projectId` | 0 | 1: «перенос в другой проект … тем же lessonId» |
| N9 | НОП: `>=` → `>` в разборе равенства | 0 | 1: «перестановка двух соседних…» |
| N10 | `StepOrder` без «первое вхождение» | 0 | 1: «дубликат stepId в старом снимке…» |
| N12/N13/N15 | `shiftsAround`: `!==` вместо `===`; убран `pivotOld !== null`; `continue` при любом `old` | 9 / 0 / 2 | 5 / 1 / 2 |
| C1 | `step-completion`: убран отказ «шага нет в потоке» | 2 | 1 |
| C3/C3b/C3c | `transitionAfter`: убран `lesson` / `project`; `lastLessonInProject` без `lastInLesson` | 3 / 2 / 2 | 3 / 2 / 2 |
| C4 | `issueTail`: убран `!hasCompleted(current)` | 0 | 1: «повтор завершённого шага в новом занятии…» |
| C5 | `issueTail`: убран `hasIssued(tailStepId)` | 0 | 1: «текущий завершён, а хвостовой шаг уже выдан…» |
| C7/C8/C12 | `firstOpenAfter` без `hasCompleted`; `stepsAfter(current)[0]`; `stepsAfter(stepId)[0]` | 6 / 1 / 5 | 4 / 1 / 3 |
| D1–D5 | `content-sync`: убраны `canSyncContent`, `isEnrolling`, фильтр `isInProgress`, `hasNoSteps`, `pivotInNew === null` | 2 / 1 / 4 / 2 / 4 | 1 / 1 / 1 / 1 / 3 |
| D6–D8 | `behind` без `filter(open)`; `completedAhead: []`; `tail` не убирается из `ahead` | 1 / 1 / 1 | 1 / 1 / 1 |
| D9/D10 | `tail` без `hasCompleted(current)` / без `ahead.includes(next)` | 0 / 0 | 1 / 1 |
| D11/D12 | убран блокер `SYNC_REMOVES_CURRENT_STEP`; `some` → `every` по подтверждению | 3 / 18 | 3 / 8 |
| D13–D15 | убраны `behind.length === 0 → continue`, фильтр `affected`, вызов `creditStep` | 12 / 14 / 5 | 6 / 8 / 2 |
| D22 | убрана ветка `CONTENT_NOT_SYNCABLE` в `apply` | 0 | 0 (эквивалент, дыра 8) |
| D23 | убран `replaceContent` | 8 | 3 |
| R1–R3 | `stream-group-recipients`: без дедупликации; потока нет — падение; порядок ментор/организаторы | 2 / 2 / 3 | 1 / 1 / 1 |
| L1–L6 | `stream-launch`: убран отказ `activate`; `isEnrolled → false`; `hasNoSteps && isInProgress`; убран `firstStepId === undefined`; `changed.push` всегда; нет `activate` | 1 / 2 / 1 / 1 / 2 / 3 | 1 / 2 / 1 / 1 / 2 / 2 |
| AL1/AL4/AL8 | `alumni-review`: `dueAt <= at` → `<`; из `ALUMNI_BASES` убран `wants_to_continue`; сортировка по `userId` наоборот | 9 / 2 / 1 | 7 / 1 / 2 |
| AL2, AL3, AL5–AL7, AL9–AL13 | убран `bases.length === 0`; `every` → `some`; `>` → `<` у выбора выпуска и якоря; сортировка по сроку; `toAsk` (`&&`, только одно из условий, `<` вместо `<=`, без ветки «не спрашивали»); `graduated === undefined`; `one !== undefined` | по 1–3 | по 1–3 (все ловятся) |
| K1/K2/K3 | `stream-members`: `settled`/`inProgress`/`neverStarted` из другого вопроса | 3 / 3 / 1 | 2 / 2 / 1 |
| K5/K9/K14/K19 | `requests` без `isRequested`; `roster` по `lastActivityAt`; `hasActivity: true`; порог `pace` | 2 / 2 / 3 / 3 | 1 / 1 / 2 / 2 |
| K7/K8/K11/K13/K16–K18/K20/K21 | порядок заявок; uuid при равенстве; `lagOf` для всех; граница 4 суток; фильтр `isMember`; `0` часов без шагов; `lagReason` | по 1–2 | по 1–2 (все ловятся) |
| K6, K12 | `requests` без `belongsToStream`; `> 7 суток` → `>=` | 0 / 0 | 0 / 0 (дыры 2, 3) |
| K10 | медиана по всем, а не по учащимся | 0 | 1: «медиана считается только по учащимся…» |
| P1–P7 | `stream-progress`: `left`; sign; `awaitsOutcome`; RANK; сортировка; сводка | 4 / 6 / 5 / 1 / 1 / 3 / 2 | 3 / 3 / 3 / 1 / 1 / 3 / 1 |
| P8/P16 | `left`/`notMastered` считаются как `passed` | 0 / 0 | 1 / 1: «счётчики…» (разные значения) |
| P11/P18 | убран `if (!lag)`; `total` по `students` | 2 / 1 | 1 / 1 |
| S1–S3 | `student-progress`: `percent` без `total > 0`; без `inSnapshot`; `issued → locked` | 1 / 2 / 3 | 1 / 1 / 3 |
| S4 | проект `completed` без `!hasCurrent` | 0 | 1: «1/2 шагов…» (второй студент) |
| S5–S7, S9–S16 | `some` вместо `every`, `NO_PROGRESS`, `find`, индексы, сортировка, `credited`, границы времени | 1–3 | 1–3 |
| S8/S8b | `computeStreamProjectProgress`: `some` по урокам / шагам | 0 / 0 | 1 / 1: «0/2 (пока не пройдены все уроки проекта)…» |
| S20/S21/S22 | `awaitsOutcome`: без `total > 0`; без `isInProgress`; `computeProgress` без `credited` | 1 / 4 / 2 | 1 / 1 / 1 |
| S28/S29 | `studyMs: 0`; `medianMinutes` в секундах | 5 / 4 | 3 / 3 |
| V1 | `reinstatement`: убран «текущий в снимке» | 0 | 1: «текущий шаг в снимке…» |
| V3/V6 | поиск без `first`; `reinstate` с `currentStepId` | 2 / 3 | 1 / 2 |
| Y2 | `topic-leavers`: убран `stream === undefined` в `toWarn` | 0 | 1: «потока нет — писать некому…» |
| Y3/Y5 | набор «тема удалена» без потока; `losers` наоборот | 5 / 6 | 4 / 5 |
| Z1/Z1b/Z16–Z18 | `school-day`: окно поиска 4 ч / 1 ч; `>` вместо `>=`; без правого / левого окна | 1 / 3 / 3 / 2 / 1 | 1 / 3 / 3 / 2 / 1 |
| Z6/Z8–Z10/Z14/Z15 | якорь `$`; `Number.isInteger` / `< 1`; подрезка месяца; `shiftDay(…,0)`; UTC вместо `dayOf` | 1 / 2 / 1 / 2 / 2 / 1 | 1 / 1 / 1 / 2 / 2 / 1 |
| CM1–CM5 | `course-mentors` (тесты не менялись): `Set`, `exceptUserId`, `courseIds`, фильтр модулей | 1 / 1 / 2 / 1 / 2 | 1 / 1 / 2 / 1 / 2 |
