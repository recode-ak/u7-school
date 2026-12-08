# Бриф среза: student-return (Фаза 4 — возврат выбывшего, домен и backend)

**Назначение:** постановка среза Ф4 трека `stream-late-enrollment_20261208`. Ментор потока или админ возвращает выбывшего студента (`abandoned` → `active`) в идущий поток. Шаги и текущий шаг сохраняются, причина ухода и маркеры уведомлений снимаются, бездействие считается от возврата. Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-api-author`, `dmg-data-keeper`, `dmg-security-auditor`, `dmg-reviewer`.

Spec: ФР-4, ФР-5, ФР-7 (последствия), критерий 4, «За рамками» (возврат самим студентом — нет). Режим — «Стандарт», образец — [stream-request.md](./stream-request.md). Экраны, кнопка и уведомления — Ф6; Ф4 только домен и backend.

Все пути относительно рабочей копии `/home/nur/dev/kalki/u7-school-late-enrollment`.

## Границы

- **Домен `platform/domain/src/stream/student/`:**
  - `student.ar.ts`:
    - `StudentArDef.transitions` (:76) — новый переход;
    - новый метод `reinstate`, рядом с `approve` (:572) и `markAbandoned` (:625);
    - `inactiveDays` (:1155) и новый вопрос `idleSince`;
    - `closeOnRecordEnd` (:1117) — используется повторно;
    - `returnSession` (:953) — правка только через `StudySessionLog`;
  - `student.events.ts` — событие `reinstated`;
  - `student.errors.ts` — `NOT_ABANDONED`, `RETURN_CLOSED`;
  - `student.rules.ts` — правило `streamRunning`, описание порядка над `StudentRules`, описание `notStudyingElsewhere` (:~140);
  - `student.policy.ts` — `canReinstate`;
  - `study-session-log.ts` — `of` (:83) и `returnableUntil` (:196);
  - новый `uc/reinstate-student.uc.ts`.
- **Домен потока `platform/domain/src/stream/`:**
  - новый `student-reinstatement.dcs.ts` (образец — `step-completion.dcs.ts`), экспорт из `index.ts` (не из `contract.ts`, D-45);
  - `stream-members.dqs.ts` — `roster` (:105–127);
  - `stream/stream.ar.ts` — вопрос `isRunning()` (рядом с `isInProgress` :373);
  - `stream.module.ts` — `useCases` (:102–) и счётчик UC в комментарии (:83);
  - `contract.ts` — экспорт Def.
- **Backend `backend/stream/src/`:** новый `student/uc/reinstate-student.uc.ts` (образец — `approve-enrollment-request.uc.ts`), карта UC в `stream.module.ts` (:~160).
- **Документ:** `platform/domain/docs/stream.md` §2. `docs/state/**` — только `bun run docs:gen`.
- **Не трогать:**
  - `dmg-core`, `dmg-ui`, `data/`;
  - экраны, уведомления, `platform/ui`, `frontend/*` (Ф6);
  - `peer-review` и `wish` (решение О-1 ниже);
  - `StreamContentSyncDcs`, `student.json-repo.ts`, `inactivity-sweep.job.ts`, `GroupBasesDqs`, `SchoolStudentDqs` — правка не нужна;
  - `getActiveStudent` и `getStudentByUser` — не расширять (п. 9 входа 20а).

## Решения брифа

1. **Имена: `reinstate`, не `return`.** В модуле уже есть `returnSession` (возврат закрытого по таймеру занятия) и поле `returned` у занятия — «return» было бы неоднозначным. Имена:
   - переход и метод Ar — `reinstate`;
   - UC — `reinstateStudent` («Вернуть студента в поток»);
   - событие — `reinstated` («Студент возвращён в поток»);
   - Policy — `canReinstate`.
2. **«Поток идёт» = статус `active`, не набор.**
   - Опора на spec: ФР-1 пишет «в наборе или идёт» и различает эти состояния, ФР-4 — «поток идёт». Ф6 по плану показывает кнопку «только при идущем потоке».
   - В наборе `abandoned` перейти в `active` не может: `active` до запуска не бывает, а `enrolled` — не цель перехода по ФР-5.
   - `streamOpen` (набор или идёт, ошибка «Набор закрыт») не подходит. Нужны:
     - `StreamAr.isRunning()` — вопрос `status === 'active'` (по образцу `isEnrollmentKeyEditable`, :359);
     - правило `StudentRules.rules.streamRunning` с ошибкой `StudentErrors.RETURN_CLOSED` (kind `conflict`, label «Вернуть студента можно, пока поток идёт»), контекст `Pick<EnrollStudentCtx, 'stream'>`.
   - Последствие, принятое по spec: выбывший в наборе не вернётся ни словом (ФР-7 действует и в наборе), ни ментором, пока поток не запущен. После запуска ментор возвращает.
3. **Переход `StudentArDef.transitions.reinstate`:** `from: ['abandoned']`, `to: 'active'`; `rejects` для остальных семи статусов (`enrolled`, `active`, `advanced`, `not_advanced`, `unfinished`, `requested`, `declined`) — новая ошибка `NOT_ABANDONED` (kind `conflict`, «Нельзя вернуть студента: он не выбывал»). `rejects` существующих переходов не меняются — `abandoned` в них уже есть. Повторное «Вернуть» даёт `NOT_ABANDONED` из Ar, а не `ALREADY_STUDYING`: `userStudents` берётся без самой записи (как в `approve`).
4. **Метод `StudentAr.reinstate(resumeStepId, at)`.** Шаг возобновления выбирает вызывающий (решение 6), Ar не знает снимка. Действия:
   - `abandonDetails` снимается — требование ФР-5, поле `v.optional`; снятие через `delete draft.abandonDetails` или `undefined` — выбор автора. Прежняя причина остаётся только в событиях и oplog;
   - `notices = []`;
   - `activeSince = at`;
   - `currentStepId = resumeStepId`; если записи этого шага нет в `steps`, добавляется `issued` с `issuedAt = at` — по образцу `issueStep` и `approve`;
   - **открытое занятие закрывается** через `closeOnRecordEnd(draft, at)` без события. Защита от порчи данных: у `abandoned` открытого занятия быть не должно (`drop` и `markAbandoned` его закрывают), но тест «открытое занятие у закрытой записи (порча данных)» `student.ar.test.ts:1877` признаёт такие записи. Без закрытия после возврата Job `sessionSweep` начал бы тикать чужое старое занятие;
   - событие `reinstated`.
   Остальное не меняется: `steps` (кроме выдачи шага возобновления); `completedAt` и `declineReason` у `abandoned` не бывают.
5. **«Закрытое занятие не возобновляется» — что такое занятие в модели.**
   - Занятие — элемент `StudentState.studySessions`: журнал `StudySessionLog` (`study-session-log.ts`). Уход закрывает открытое занятие причиной `record_closed` или, если таймер истёк, `timeout`.
   - `returnSession` возвращает последнее занятие, закрытое по `timeout`, в окне «таймер + 3 часа» (`returnableUntil`, :196; `canReturn`). После ухода и возврата в пределах этого окна старое занятие можно было бы «вернуть» — это нарушает ФР-5.
   - Правило: занятие, закончившееся не позже `activeSince`, не возвращается. Один источник правила — `StudySessionLog`:
     - `StudySessionLog.of(state)` принимает ещё и `activeSince` (`Pick<StudentState, 'studySessions' | 'steps' | 'activeSince'>`);
     - `returnableUntil` отдаёт `undefined`, если `session.endedAt <= activeSince`.
     Так отказывают и `returnSession` (`NOTHING_TO_RETURN`), и блок `session.returnableUntil` во view — кнопки «Вернуть занятие» у вернувшегося нет.
   - Для одобренной заявки (Ф3) занятий до `activeSince` нет — поведение не меняется.
   - Студент начинает новое занятие сам: `startSession` работает у `active` как обычно.
6. **Согласование с контентом после ухода — DCS `StudentReinstatementDcs(stream, student).reinstate(at)`.**
   - Проблема: `StreamContentSyncDcs.plan` берёт только `isInProgress()` (`stream-content-sync.dcs.ts:69–70`). Пока студент вне потока, синхронизация его не видит: не блокируется удалением его текущего шага (`SYNC_REMOVES_CURRENT_STEP`) и не зачитывает шаги «позади». Вернувшийся может оказаться с `currentStepId` вне снимка — тогда `completeStep` даёт `STEP_NOT_IN_STREAM`, и студент застрял бы навсегда. Отдельно: `hasNoSteps()` у `abandoned` (запись без выданных шагов, если на запуске снимок был пуст).
   - Правило DCS: `current = student.currentStepId()`.
     - Если `stream.stepPlace(current) !== undefined` — `resumeStepId = current` (прогресс сохраняется как есть).
     - Иначе — `resumeStepId` = первый шаг снимка, не завершённый студентом: `[firstStepId, ...stepsAfter(firstStepId)].find(!hasCompleted)`.
     - Если такого нет (все завершены или снимок пуст) — `resumeStepId = current`, ничего не чиним. Состояние «ждёт итога» валидно, ментор поставит исход (`StudentProgressDqs.awaitsOutcome`).
   - Затем DCS вызывает `student.reinstate(resumeStepId, at)`. Логики по статусам в UC нет (API-01).
   - Отклонены: «ничего не делать и завести долг» (застрявший студент — ручная правка данных) и «отказать в возврате» (у ментора нет другого пути).
   - Не входит: при возврате зачесть шаги, вставленные в программу «позади» текущего, пока студент отсутствовал (как синхронизация делает живым). Решение О-2 ниже.
7. **Правила UC.** Порядок: Policy → `load` (поток, запись) → `fetch` (`userStudents`) → правила → `execute`.
   - `rules: [streamRunning, notStudyingElsewhere]` — окончательный факт о потоке раньше факта о записях человека.
   - `notStudyingElsewhere` — то же правило, что у зачисления и одобрения (п. 1 входа 20а), а не `SchoolStudentDqs.isStudent()` и не `isInProgress()` в Ar или UC. Заявка (`requested`) в другом потоке живой записью не считается — наследуется из Ф3.
   - `streamHasSteps` не нужно: шаг возобновления выдаёт DCS по записи (решение 6).
   - Допуск к модулю не перепроверяется (как при одобрении).
8. **Policy** — `StudentPolicy.rules.canReinstate = mentorOrAdmin('canReinstate', 'Недостаточно прав для возврата студента в поток')`, контекст `StudentStreamCtx` (образец — `canDecideRequest`, `student.policy.ts:92`). Ментор чужого потока и сам студент отказ получают на Policy, до `fetch` и правил.
9. **UC `reinstateStudent`.**
   - `type: 'command'`, `callers: ['user']`, `visible: false` до экрана Ф6 (UI-11; `arch:check` красный при `visible: true` без экрана — прецедент Ф3).
   - Вход `{ streamId: F.uuid, studentId: F.uuid('записи студента') }` (п. 3 входа 20а), выход `{}`.
   - `errors`: `STUDENT.NOT_FOUND`, `STREAM.NOT_FOUND`, `STUDENT.NOT_ABANDONED`, `STUDENT.RETURN_CLOSED`, `STUDENT.ALREADY_STUDYING`. `emits: [StudentEvents.reinstated]`.
   - Backend `ReinstateStudentUc`:
     - `load` как в `ApproveEnrollmentRequestUc` — поток, затем `students.findById` + `belongsToStream`, иначе `NOT_FOUND`;
     - `fetch` — `userStudents` владельца без самой записи (не в `load`: use-case.md §3, D-58);
     - `execute` — `new StudentReinstatementDcs(stream, student).reinstate(this.now())`, при отказе вернуть его, затем `uow.register`.
10. **Событие `StudentEvents.reinstated`** — «Студент возвращён в поток», payload `{ studentId, userId, streamId }` (как `requested`). `moduleId` не нужен: желание закрывает `enrolled`/`requestApproved`, уход его не отменяет; следующие экраны читают модуль через поток. Потребители в Ф4:
    - **никого нового**: группа — через `GroupBasesDqs` (`studying` — `isInProgress`, `group-bases.dqs.ts:48`), pull, без ветки (п. 5 входа 20а);
    - Ф6 подключает уведомление студенту «Ментор вернул тебя…» (шаг N из M — по запросу прогресса) и ссылку в группу. Человек мог быть исключён из группы реакцией `studentExclusion` на `abandoned` (`open-school-student-group.community.ts:66–75`), поэтому ссылка нужна;
    - желания не затрагиваются: `fulfillWish` слушает `enrolled` и `requestApproved`, `abandoned` желание не отменяет.
11. **Бездействие: `inactiveDays`, `idleSince`, Job и `roster`.**
    - Новый вопрос `StudentAr.idleSince(): Timestamp | undefined` — «точка отсчёта бездействия»: позднее из `lastActivityAt()` и `activeSince`; нет ни того, ни другого — `undefined`.
    - `inactiveDays(at)` = `floor((at - (idleSince() ?? enrolledAt)) / DAY_MS)`. Результат совпадает с формулой Ф3 для всех прежних случаев — меняется только форма.
    - Job `inactivitySweep` (`needsInactivityNotice` → `dueNotices` → `inactiveDays`) не меняется: у возвращённого `notices = []` и `activeSince = at` — первое предупреждение студенту через 5 дней после возврата, ментору — через 7. **Job сам никого не снимает**, он шлёт уведомления; «Job снял бы сразу» в spec означает уведомления «давно не занимаешься» и «кандидат на снятие».
    - `StreamMembersDqs.roster` (:105–127) считает `hoursSinceLastActivity` от `idleSince()` вместо `lastActivityAt()`. Без этого «Студенты потока» показали бы только что вернувшегося как `critical` (> 7 суток), хотя ментор вернул его сейчас; `lag` читают сортировка и метки экранов (`student-sort.ts:63`, `study-status.ts:41`). Сохраняется: `hasActivity` — по `lastActivityAt() !== undefined`; запись без шагов и без `activeSince` — 0 часов, как сейчас. Закрывает отложенное решение 5 брифа Ф3; одобренные заявки не меняются (шаг выдан в момент `activeSince`).
    - `lastActivityAt()` не меняется.
12. **ФР-7 после возврата — правило `notLeftThisStream` не мешает.** Оно смотрит категорию `abandoned` записей этого потока (`student.rules.ts:68–77`); возвращённая запись — `in_progress`.
    - Слово своего потока у вернувшегося даёт `ALREADY_STUDYING` (своя живая запись), новой записи нет.
    - Повторный уход (`drop` или `markAbandoned`) снова ставит `abandonDetails`, `LEFT_THIS_STREAM` снова блокирует слово; новый возврат разрешён (лимита нет — spec «За рамками»), `activeSince` обновляется.
    - Текст `LEFT_THIS_STREAM` («вернуться можно через ментора») становится правдой с этой фазой (UC) и Ф6 (кнопка); до выкатки трека они идут вместе.
13. **Читатели статуса `abandoned` — решения** (переход назад):

| Читатель | Что при возврате | Правка |
|---|---|---|
| `outcomeCategory`, `isInProgress`, `isTerminal` (`student.ar.ts:315–363`) | запись снова `in_progress`, не терминальна: поток с вернувшимся не завершить, пока нет исхода | нет |
| `outcomeSigns`, `neverStarted` | считаются только при `abandoned`; после возврата `[]` / `false` | нет |
| `StudentView` | `abandonDetails` исчезает; читателей поля вне Ar нет | нет |
| `GroupBasesDqs` (`group-bases.dqs.ts:46–60`) | `studying` снова есть; `listGroupExclusions` по запоздавшему `abandoned` не исключит | нет |
| `SchoolStudentDqs`, `getActiveStudent`, `getStudentByUser`, `OwnStudentDqs.inStream`, `listOwnStudents` | запись снова живая (п. 9 входа 20а) | нет |
| `StreamMembersDqs.facts/memberFacts` | `abandoned` → `active`; `settled: false`; `studentsSettled` блокирует завершение до исхода | нет |
| `StreamMembersDqs.roster`, `StreamProgressDqs.standingOf` (`stream-progress.dqs.ts:122`), `StudentProgressDqs.awaitsOutcome` | `left` снимается; `lag` от `idleSince` (решение 11); прошедший всю программу до ухода — «ждёт итога» | `roster` — да |
| `stream-content-sync.dcs.ts:69–70` | вернувшийся снова в плане синхронизации; пока был вне — не учитывался | решение 6 |
| `student.json-repo.ts` `findStudying`, `inactivity-sweep.job.ts`, `session-sweep.job.ts` | вернувшийся обходится; `notices = []`, `activeSince` (решения 4, 11) | нет |
| `create-student-campaign.er.ts` + `StudentFateDqs` (`peer-review`) | кампания «о судьбе» по `abandoned` уже создана; на пару (поток, студент) она одна (`ReviewCampaignRules.unique`) | срез peer-review (ключ по виду судьбы, окно «ушёл» закрывается возвратом) |
| `student-left.notification`, `student-removed.notification`, `study-outcome`, `stream-left.screen` | слушают `abandoned`, отработали раньше; возврат — Ф6 | нет |
| `frontend/*` (`study-record-states.ts`, `study-record-marks.ts`, `student-outcome-standing.ts`, `stream-next.scode.ts`, `stream-card.scode.ts`, test-kit) | читают состояние на момент запроса; переход назад ничего не ломает | нет |
| `fulfill-wish.er.ts` (`wish`) | желание закрыто при `enrolled`/`requestApproved`; возврат не открывает его заново | нет |

14. **Авторы.** `dmg-domain-author` (Opus): домен, DCS, Def UC, `StreamAr.isRunning`, `StudySessionLog`, `roster`, `stream.md`. `dmg-api-author` (Opus): `ReinstateStudentUc`, карта UC, сценарий сборки в `runners/assembly/tests/u7-app.student.test.ts` (по образцу «заявка → одобрение → желание»), `docs:gen`, гейт.

## Решения оркестратора (по вопросам черновика, 2026-12-08)

- **О-1. Кампания отзывов `peer-review` у вернувшегося.** `create-student-campaign.er.ts` по `abandoned` создаёт окно отзывов «о судьбе ушедшего»; `ReviewCampaignRules.unique` пускает одну кампанию на пару (поток, студент). **Решения Нурболата:** `q_r6wbywv6g5` — B, чинить в этом треке отдельной задачей Ф4; в терминале (2026-12-08) — окно «ушёл» при возврате закрывать. Постановка — раздел «Срез peer-review» ниже. В основном срезе `peer-review` не трогался.
- **О-2. Шаги «позади», вставленные в программу, пока студент был вне потока, — не зачитываются при возврате.** Долг — после чисел `dmg-data-keeper` («Живые записи», пп. 4–5): ненулевые — запись `D-DEBT` в `roadmap/debt/product.md`, нулевые — строка в итог фазы без долга.
- **О-3. «Поток идёт» = `active`** (решение 2) — по spec ФР-4 и плану Ф6; в spec не вносится, следствие для набора — в итог фазы.

## Шаги

- **`dmg-test-designer` (red, Sonnet)** — запустить, убедиться, что падают:
  - **Ar `student.ar.test.ts`** (новый `describe('StudentAr.reinstate')`, образец — `approve` :97):
    - из `abandoned` (с `abandonDetails` любой из трёх причин): `active`, `abandonDetails` нет, `notices = []`, `activeSince = at`, шаги и `currentStepId` прежние, событие `reinstated` единственное;
    - шаг возобновления отсутствует в `steps` → выдан в `at` и текущий; записей шагов нет совсем → выдан `resumeStepId`;
    - открытое занятие закрыто `record_closed` без события; закрытые занятия не тронуты;
    - из `enrolled`, `active`, `advanced`, `not_advanced`, `unfinished`, `requested`, `declined` → `NOT_ABANDONED`, состояние и события прежние;
    - `inactiveDays`: `abandoned` с последним шагом 20 дней назад, `reinstate(at)`, `inactiveDays(at + 5 дней) = 5`; `needsInactivityNotice` — `false` в день возврата и на 4-й день, `true` на 5-й;
    - `idleSince`: позднее из шага и `activeSince`; пусто — `undefined`;
    - повторный уход после возврата: `markAbandoned` снова ставит `abandonDetails`, повторный `reinstate` снова проходит, `activeSince` обновлён;
    - `returnSession` / `view().session.returnableUntil`: занятие, закрытое по `timeout` до `activeSince`, внутри окна 3 часов — `NOTHING_TO_RETURN` и нет `returnableUntil`; занятие, закрытое после `activeSince`, — возвращается как раньше.
  - **DCS `student-reinstatement.dcs.test.ts`:** текущий шаг в снимке → шаги и текущий прежние; текущий вне снимка → первый незавершённый шаг снимка, выдан; все шаги снимка завершены и текущий вне снимка → текущий прежний; записей шагов нет → выдан первый шаг; пустой снимок — без падения.
  - **Правила `student.rules.test.ts`:** `streamRunning` — `active` ok; `enrollment`, `completed`, `archived` → `RETURN_CLOSED`.
  - **Policy `student.policy.test.ts`:** `canReinstate` — в `describe.each` (:~55) рядом с `canComplete`/`canMarkAbandoned` (ментор потока, админ — allowed; ментор чужого потока, сам студент, гость — denied).
  - **`stream.ar.test.ts` / `stream.ar.can.test.ts`:** `isRunning()` — `true` только у `active`.
  - **`stream-members.dqs.test.ts`:** `roster` — вернувшийся (шаг давно, `activeSince` недавно) `on_track` и малые `hoursSinceLastActivity`; без `activeSince` — как раньше; `hasActivity` не меняется.
  - **UC `reinstate-student.uc.test.ts` (backend):**
    - ментор потока и админ → `active`, шаги и текущий шаг прежние, `activeSince` = «сейчас», `notices = []`, `abandonDetails` нет, событие `reinstated`; уход по каждой из причин (`voluntary`, `inactivity`, `by_mentor`);
    - сам студент, ментор чужого потока, посторонний → отказ Policy, ничего не записано;
    - поток `enrollment`, `completed`, `archived` → `RETURN_CLOSED`;
    - у владельца живая запись в другом потоке → код `ALREADY_STUDYING` (п. 6 входа 20а), ничего не записано; заявка в другом потоке — возврат проходит;
    - повтор → `NOT_ABANDONED` (не `ALREADY_STUDYING`); запись `active`, `requested`, `declined`, исход — `NOT_ABANDONED`;
    - запись чужого потока → `STUDENT_NOT_FOUND`; потока нет → `STREAM_NOT_FOUND`;
    - текущий шаг удалён из снимка (`replaceContent`) → после возврата текущий — первый незавершённый, студент отмечает шаг (`completeStep`) без `STEP_NOT_IN_STREAM`;
    - `getStudentInactivity` через N дней после возврата → N (не от последнего шага);
    - через `enrollStudent` после возврата: слово своего потока → `ALREADY_STUDYING`; после нового ухода → `LEFT_THIS_STREAM`.
  - **Job `inactivity-sweep.job.test.ts`:** запись `abandoned` (причина `inactivity`, маркеры `notices` есть, последний шаг давно) → `reinstateStudent` → прогон в день возврата и на 4-й — событий нет; на 5-й — `inactivityWarning`. Данные подобрать так, чтобы без `activeSince` и без сброса `notices` результат был иным.
  - **Сборка `runners/assembly/tests/u7-app.student.test.ts`:** сквозной сценарий `markAbandoned` → `reinstateStudent` → запись `active`, основание `studying` у `GroupBasesDqs`, состав потока показывает `active`.
  - **Тесты-перечни:**
    - `stream.module.student.test.ts` — `STUDENT_UC` (:16–43) += `reinstateStudent`;
    - `student.errors.test.ts` — в список кодов (:7–18) += `NOT_ABANDONED`, `RETURN_CLOSED`;
    - `visible` нового UC отдельным тестом не закрепляется (зеркало Def, TST-09; страж — `arch:check`, UI-11).
- **`dmg-domain-author` (Opus):** домен по решениям 1–12, Def UC, DCS, `StreamAr.isRunning`, `StudySessionLog`, `roster`, `contract.ts`, `index.ts`, `stream.module.ts` (счётчик UC в комментарии :83 — +1), `stream.md` §2; `bun run scripts/agent-gate.ts`.
- **`dmg-api-author` (Opus):** `ReinstateStudentUc`, регистрация в `backend/stream/src/stream.module.ts`, сценарий сборки; `bun run docs:gen`, гейт, `bun run check`.
- **`dmg-data-keeper`, `dmg-security-auditor`, `dmg-reviewer`** — по плану; предмет проверки — разделы «Живые записи» и «Безопасность».

## Было → станет

| Было | Станет |
|---|---|
| `abandoned` — конечный статус («обратно не снимается», `stream.md:23`) | переход `reinstate`: `abandoned → active`, событие `reinstated` |
| у `StudentArDef.transitions` нет перехода назад | `reinstate` + ошибка `NOT_ABANDONED` |
| `StreamAr`: «идёт» — только через `canComplete()` | `isRunning()` |
| правила записи: `streamOpen` (набор или идёт) | + `streamRunning` («поток идёт») с `RETURN_CLOSED` |
| `inactiveDays` считает по формуле с `activeSince` внутри | `idleSince()` — один вопрос; `inactiveDays` и `roster` от него |
| `roster`: `hoursSinceLastActivity` — от последнего шага или занятия | от `idleSince()` (вернувшийся не «отстаёт» в день возврата) |
| `StudySessionLog.returnableUntil` не знает, когда студент вернулся | занятие, закончившееся не позже `activeSince`, не возвращается |
| возврат только ручной правкой `students.json` | UC `reinstateStudent` (`visible: false` до Ф6) |
| `StudentPolicy` | + `canReinstate` |
| DCS | + `StudentReinstatementDcs` |

## Сохраняемое поведение

- Все переходы кроме нового, их `rejects`, тексты ошибок `STUDENT.*`, события `abandoned` и остальные — без изменений. `drop` и `markAbandoned` по-прежнему закрывают открытое занятие и ставят `abandonDetails`.
- Ф3 и прежнее: `activeSince` у одобренных заявок и Job `inactivitySweep` по ним; `notLeftThisStream` блокирует выбывших (в том числе после повторного ухода); `LEFT_THIS_STREAM` и тексты не меняются.
- Состав потока (`getStreamMembers`), прогресс и материалы выбывшего до возврата — как сейчас: `abandoned` — участник (`isMember`), читает материалы.
- Экраны Ф4 не меняет: кнопки возврата в UI нет (Ф6), UC `visible: false`.
- Тесты, закрепляющие состав:
  - `platform/domain/src/stream/stream.module.student.test.ts` (`STUDENT_UC`; тест «состав» :87–116 падает без `reinstateStudent`);
  - `platform/domain/src/stream/student/student.errors.test.ts` (:7–18);
  - `student.policy.test.ts:62–67` (`describe.each` по правилам) — дополняется;
  - перечней событий и точных списков статусов, которые сломало бы добавление события или перехода, нет (`runners/assembly/tests/u7-app.oplog.test.ts:366` проверяет «содержит»); граф и `docs/state/**` пересобирает `docs:gen`.
- **Пересмотр тестов целиком (TST-08).** Удалений не ожидается: тестов «выбывший не может вернуться» нет; матрицы `NOT_STUDYING` из `abandoned` (`student.ar.test.ts:314`, :350) остаются верными; тест порчи данных (:1877) остаётся — закрепляет защиту `reinstate` от открытого занятия у `abandoned`. Автору красных тестов — пересмотреть `student.ar.test.ts` (разделы «занятие в закрытой записи» :1852, «исход записи закрывает открытое занятие» :2261), `stream-members.dqs.test.ts`, `inactivity-sweep.job.test.ts` на дубли с новыми; число тестов — сигнал.

## Внешние зависимости

- **Чужие Def не меняются.** Связь `dependsOn` новая не нужна.
- **Telegram-сообщество (`open-school-student-group.community.ts:66–75`):** реагирует на `abandoned`; ответной реакции на `reinstated` нет — основание `studying` вернётся само (`GroupBasesDqs`). Отправка ссылки в группу — Ф6.
- **`peer-review`:** `create-student-campaign.er.ts` слушает `completed` и `abandoned`; возврат не меняет его контракт. Возврат закрывает окно «ушёл» и меняет ключ уникальности — раздел «Срез peer-review».
- **`wish`:** `fulfill-wish.er.ts` на `enrolled` и `requestApproved`; возврат не затрагивает.

## Сверка с «Вход от п. 20а»

| П. | Место в коде | Как соблюдено |
|---|---|---|
| 1 | `ReinstateStudentUcDef.rules` ← `StudentRules.rules.notStudyingElsewhere` (`student.rules.ts:~137`) | то же правило, что у зачисления и одобрения; в Ar, DCS и UC нет `SchoolStudentDqs` и `isInProgress()` для этого условия |
| 2 | `StudentAr.outcomeCategory` / `isInProgress` (`student.ar.ts:315–340`) | второго признака «занят» нет: вернувшийся — `in_progress`; `idleSince` — про бездействие, не про «занят» |
| 3 | вход UC `{ streamId, studentId }`, `findById` + `belongsToStream` | `getActiveStudent` / `getStudentByUser` не используются; событие и `activeSince` — на записи |
| 4 | `notLeftThisStream` (`student.rules.ts:68`) — записи этого потока | не меняется; тесты решения 12 |
| 5 | `GroupBasesDqs.bases` (`group-bases.dqs.ts:48`) | основание `studying` у возвращённого через `isInProgress`, ветки нет |
| 6 | тесты UC | проверяют код `ALREADY_STUDYING` |
| 7 | `StudentErrors` | новых текстов «учишься в другом потоке» нет; `RETURN_CLOSED` и `NOT_ABANDONED` — о других условиях |
| 8 | — (экраны Ф6) | для Ф6: состояние «выбыл / вернуть» — по записи потока: `getStreamMembers` (`studentId`, статус) и `getStudentInStream`, не `getActiveStudent` |
| 9 | `get-active-student.uc.ts:35`, `get-student-by-user.uc.ts:36–38`, `school-student.dqs.ts:15` | не расширяются; возвращённый появляется в них как живая запись без правок |

## Живые записи

- Формат state **не меняется**: статус `active`, поля `abandonDetails`, `notices`, `activeSince` (Ф3) уже есть и `v.optional`. Миграция не ожидается. Откат релиза уже ограничен Ф3 (`requested`/`declined`); Ф4 новых блокирующих значений не добавляет.
- `dmg-data-keeper` — на сервере, только чтение, с разрешения Нурболата; числа без идентификаторов:
  1. `abandoned` по причине (`voluntary`, `inactivity`, `by_mentor`, без `abandonDetails`) и по статусу потока (`enrollment`, `active`, `completed`, `archived`) — сколько возвращаемо (только в `active`).
  2. Из них: с непустыми `notices`; с открытым занятием (последнее без `endedAt`); с `steps: []`; с `activeSince` (ожидание — 0).
  3. Возвращаемые, у которых владелец уже имеет живую запись в другом потоке (возврат дал бы `ALREADY_STUDYING`) — для информации.
  4. Возвращаемые, у которых `currentStepId` не входит в текущий `contentSnapshot` потока (решение 6): ожидание — 0.
  5. Возвращаемые, у которых в снимке есть шаги до текущего, не завершённые студентом (вставка контента, пока был вне потока) — вес О-2.
  6. Для возвращаемых — есть ли кампания отзывов (`peer-review`) по паре (поток, студент) — вес О-1.
- Ожидание: п. 2 — 0 для открытого занятия и `activeSince`; п. 4 — 0. Отличное от нуля — доклад Нурболату, но не правка данных: код возврата чинит эти случаи (решения 4, 6).

## Безопасность (`dmg-security-auditor`)

- **Допуск возврата:** `canReinstate = mentorOrAdmin` — только ментор потока этой записи и админ. Проверить: сам студент (в том числе вернуть себя), ментор другого потока, пользователь без роли, гость — отказ на Policy; ничего не записано, события нет.
- **Чужая запись и подмена:** вход `{ streamId, studentId }`; ментор потока B с `streamId = B` и `studentId` записи потока A — `STUDENT_NOT_FOUND` (`belongsToStream`). Порядок `load` → Policy даёт ту же утечку «`studentId` есть в потоке», что у `markAbandoned` и Ф3 — не новое.
- **Возврат в неидущем потоке:** `enrollment`, `completed`, `archived` → `RETURN_CLOSED`. Гонка «возврат ↔ `completeStream`» (общего замка нет): вернувшийся остался бы `active` в завершённом потоке. Окно то же, что у `approve` ↔ `completeStream` в Ф3; оценить, принять или предложить защиту.
- **Гонка возврата с записью в другой поток:** две живые записи (как в Ф3); п. 20а снимает «одна живая запись». Принятый риск — подтвердить.
- **Идемпотентность:** повторный и параллельный «Вернуть» — одна смена статуса, одно событие (`NOT_ABANDONED`, `VersionedRepository`).
- **Воля студента:** возврат не требует согласия студента (ФР-4: причина ухода значения не имеет, включая `voluntary`). Студент снова вправе выйти (`dropStudent`); цикл «уход → возврат» не ограничен (spec «За рамками»). Уведомление студенту — Ф6; до выкатки трека фазы идут вместе.
- **След:** `abandonDetails` снимается; прежняя причина остаётся только в событиях и oplog — подтвердить, что oplog содержит `abandoned` и `reinstated` с `studentId`.

## Правила (ID)

- DOM-02, DOM-04, DOM-06 (DCS), DOM-07, DOM-14 (часы — аргумент `at`);
- API-01 (UC без `if` по состоянию; решение — в DCS и Ar), API-03, ERR-01;
- D-40 (правила записи — `StudentRules`), D-45 (контракт без классов и DCS), D-58 (`fetch` после права), D-72 (клиенты читают категорию, не статус), D-36 (старые записи читаются);
- UI-11 (UC без экрана — `visible: false`);
- TST-05, TST-08, TST-09 (не зеркалить Def);
- CODE-04 (комментарии порядка правил, причины `idleSince` и защиты от порчи данных);
- `process/rules.md` — классы с API (`StudentReinstatementDcs`, вопросы `isRunning`, `idleSince`), без новых функций-хелперов.

## Документы

- `dmg-core` не правится.
- `platform/domain/docs/stream.md` §2: фраза «Уход ставится один раз и обратно не снимается» (:23) заменяется. Новый смысл: ушедшего возвращает ментор потока или админ, пока поток идёт и у человека нет живой записи; запись снова «учится» с прежними шагами, причина ухода снимается, бездействие считается от возврата («активен с» — общее с одобрением заявки); занятие, закрытое при уходе, не возобновляется, студент начинает новое. Абзац про «Живую запись» (:21) дополнить: возврат проверяет её так же, как одобрение. Фраза «Повторно записаться… не может» остаётся.
- `docs/state/**` — только `bun run docs:gen`.
- Остальные документы по `covers:`: `docs:impact` по путям среза — автор домена; кроме `stream.md` — «не затронуто, потому что описание статусов и `docs/state` генерируются».

## Критерии приёмки

- `reinstateStudent`: `abandoned → active` с теми же шагами и текущим шагом; `abandonDetails` снят, `notices = []`, `activeSince` = момент возврата, событие `reinstated` единственное (критерий 4).
- Бездействие от возврата: тест `inactiveDays` (Ar) и сквозной через `getStudentInactivity` и Job — вернувшегося не предупреждают в день возврата и на 4-й день, первое предупреждение — на 5-й; `roster` не помечает его отстающим.
- Отказы: поток не `active` (`RETURN_CLOSED`, включая набор); живая запись в другом потоке (`ALREADY_STUDYING`); не ментор и не админ — Policy; запись не `abandoned` (`NOT_ABANDONED`); запись чужого потока и несуществующий поток — `NOT_FOUND`.
- Закрытое занятие не возобновляется: `returnSession` по занятию, закрытому до возврата, — `NOTHING_TO_RETURN`; открытое занятие у `abandoned` закрывается при возврате.
- Текущий шаг вне снимка и запись без шагов не оставляют студента застрявшим (тесты DCS и UC).
- Повторный уход и возврат работают; слово своего потока у вернувшегося — `ALREADY_STUDYING`, после нового ухода — `LEFT_THIS_STREAM`.
- Поток с вернувшимся без исхода не завершить (`studentsSettled`) — характеризационная проверка при существующем тесте завершения.
- Тесты-перечни обновлены; `check` и `agent-gate` зелёные, `docs:gen` без лишнего diff; число тестов выросло только на новое поведение; удалённых тестов нет (иначе — строка «что защищал → где покрыто» в `summary.md`).
- Отчёты `dmg-data-keeper` (нет `error`; числа по пп. 1–6 «Живых записей») и `dmg-security-auditor` без `error`.

## Расхождения spec ↔ код (из черновика)

1. ФР-5 «шаги и текущий шаг сохраняются» не учитывает, что `StreamContentSyncDcs.plan` исключает не-`in_progress` (`stream-content-sync.dcs.ts:69–70`): текущий шаг выбывшего может выпасть из снимка — решение 6.
2. ФР-4 «поток идёт» vs `streamOpen` («набор или идёт») — отдельное правило `streamRunning` (решение 2); следствие для набора в spec не названо.
3. ФР-5 «закрытое занятие не возобновляется» vs `returnSession` (окно 3 часа после автозакрытия) — решение 5.
4. ФР-5 «Job снял бы вернувшегося сразу»: `InactivitySweepJob` никого не снимает — шлёт предупреждения; смысл тот же, на критерии не влияет.
5. `platform/domain/docs/stream.md:23` («обратно не снимается») противоречит ФР-5 — правка в этой фазе.
6. Отложенное решение 5 брифа Ф3 (`roster` для вернувшегося) закрыто решением 11.

## Передача в Ф6/Ф7

- Ф6: `visible: true` у `reinstateStudent` вместе с экраном (UI-11); кнопка у выбывшего (`outcome.category`, D-72) и только при `stream.status === 'active'`; подтверждение; уведомление студенту «Ментор вернул тебя…» (шаг N из M — из прогресса) со ссылкой в группу — нужна, потому что `studentExclusion` мог исключить его из группы.
- Ф7 (аудит ментора): если возвращает админ, ментор потока не получает уведомления о возврате — пробел для аудита.

## Срез peer-review (Ф4, задача О-1)

**Назначение:** вернувшийся ментором студент, завершивший поток, получает окно отзывов «завершил», хотя по уходу кампания уже была; при возврате окно «ушёл» закрывается. Решения Нурболата: `q_r6wbywv6g5` — чинить в треке отдельной задачей Ф4; терминал — закрывать окно «ушёл» при возврате. Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-api-author`, `dmg-data-keeper`, `dmg-reviewer`. Режим — «Стандарт». Черновик — `dmg-tech-lead` (Sonnet, high).

### Что есть сейчас

- ER `createStudentCampaign` (`backend/peer-review/src/review-campaign/er/create-student-campaign.er.ts:35–86`) слушает `completed` и `abandoned`: `findBySubject(scopeId, subjectId)` — одна кампания пары (`:48`) → `ReviewCampaignRules.rules.unique` (`:49–53`), отказ — успех без записи (`:54`) → состав потока, `StudentFateDqs`, `ReviewCampaignAr.create`.
- Правило `unique` (`platform/domain/src/peer-review/review-campaign/review-campaign.rules.ts:20–31`) сверяет пару через `ReviewCampaignAr.isFor` (`review-campaign.ar.ts:179`).
- Ключ (скоуп, субъект) продублирован в хранилище: `ReviewCampaignJsonRepo.write` (`backend/peer-review/src/infra/review-campaign.json-repo.ts:82–93`) при дубле — `VersionConflict`. `write` умеет обновлять (строки с тем же `uuid` заменяются, версию сверяет `VersionedRepository`), но теста обновления кампании нет — кампании сейчас только создаются.
- «Вид судьбы» в state не хранится; есть `payload.subjectOutcome` — `completed_passed`, `completed_not_passed`, `dropped`, `never_started` (`shared/campaign-fields.ts:11–14`): две группы «завершил» и «ушёл».
- У `ReviewCampaignAr` нет мутирующих методов; статуса нет, окно закрывается временем: `isExpired(at)` = `at >= expiresAt`, `daysLeft`, `findActiveBySubject` / `findActiveByMentor` (`at < expiresAt`, `json-repo.ts:65–78`), правило `ReviewRules.windowOpen`.
- Отзыв ссылается на кампанию по `campaignId`, хранит снимок `authorOutcome`; повод в карточке — `getReviewOccasions` по `campaignId` (`openedAt` = `createdAt`).
- Прецедент изменения агрегата без события — `ReviewAr.overwrite(text, at)` (`review.ar.ts:~87`).
- Читатели, не предполагающие «одна кампания на поток»: `getMyCampaigns`, хаб отзывов (`review-hub.scode.ts:77–125`), дверь «Написать отзывы» (`study-hub.scode.ts:166–173`), `getReviewOccasions`, `school-reviews.scode.ts:84`.
- Закрытое окно уже обработано экранами: `WINDOW_CLOSED_TEXT` (`frontend/peer-review/chat/src/write-reviews/review-input.view.ts:40`, `review-campaign.view.ts:20`), `REVIEW_WINDOW_CLOSED` в `review-input.scode.ts`.
- Затронутые тесты: `review-campaign.rules.test.ts:28–60`; ER-тест `create-student-campaign.er.test.ts:192–207` (сидит `dropped`, ждёт no-op на `completed()` — закрепляет отменяемое поведение); `review-campaign.json-repo.test.ts:110–118`; `platform/domain/src/peer-review/peer-review.module.test.ts:8–12` (`reactions`); инвариант тест-миров `runners/u7-bot/tests/worlds/invariants.ts:19–24`.

### Границы

- **Домен `platform/domain/src/peer-review/`:**
  - `shared/campaign-fields.ts` — `FateKind`, `FATE_KIND_OF_OUTCOME` (экспорт через `state.ts:4`; в `contract.ts` — только если нужен снаружи, D-45);
  - `review-campaign/review-campaign.ar.ts` — `fateKind()`, `isFor` с видом, новый `closeWindow(at)`;
  - `review-campaign/review-campaign.rules.ts` — `unique` с видом;
  - `review-campaign/review-campaign.errors.ts` — только `description` у `ALREADY_EXISTS` (payload прежний);
  - `review-campaign/er/create-student-campaign.er.ts` — только `description`;
  - **новый** `review-campaign/er/close-left-campaign.er.ts` — Def `closeLeftCampaign`;
  - `peer-review.module.ts` — `reactions: [CreateStudentCampaignErDef, CloseLeftCampaignErDef]`, комментарий модуля (ER — 2); `contract.ts` — экспорт Def;
  - `review-campaign.state.ts` и описание `ReviewCampaignArDef` — формулировка про окно («Документы»).
- **Backend `backend/peer-review/src/`:** порт `review-campaign.repo.ts` — `findByFate`; `review-campaign.repo.fake.ts`; `infra/review-campaign.json-repo.ts` — `findByFate` и ключ в `write`; `er/create-student-campaign.er.ts` — `findByFate` по виду из имени события; **новый** `er/close-left-campaign.er.ts`; `peer-review.module.ts` — карта `reactions`.
- **Сборка (тест):** сценарий в `runners/assembly/tests/u7-app.student.test.ts`.
- **Документы:** `roadmap/discussion.md` DISC-OS-8 «Сейчас» (`:56`); бриф Ф4 (решение 13, «Внешние зависимости»); `docs/state/**` — только `bun run docs:gen`.
- **Не трогать:** `dmg-core`, `dmg-ui`, `data/`; `StudentEvents` и модуль `stream` (`reinstated` уже в contract); `ReviewCampaignEvents` (payload `created` прежний, новых событий нет); `Review*` (агрегат, правила, UC, тексты `WINDOW_CLOSED`); экраны, уведомления, `platform/ui`, `frontend/*`; `dependsOn` `peer-review` (`UserModuleDef`, `StreamModuleDef`).

### Решение — A + B

**A — ключ уникальности по тройке (поток, студент, вид судьбы).** `FateKind = 'completed' | 'left'`, выводится из `payload.subjectOutcome` картой `FATE_KIND_OF_OUTCOME: Readonly<Record<StudentOutcome, FateKind>>` (новый исход не скомпилируется без вида).

1. `ReviewCampaignAr.fateKind()` (DOM-04) и `isFor(scopeId, subjectId, fateKind)`.
2. `unique`: контекст `{ scopeId, subjectId, fateKind, campaigns }`; правило само фильтрует `campaigns` по `isFor` с видом. `label`/`description` — с видом.
3. ER `createStudentCampaign`: вид — из имени события (`completed` → `completed`, `abandoned` → `left`), ранняя идемпотентная проверка — до чтения состава потока; `campaigns.findByFate(scopeId, subjectId, fateKind)`, остальное прежнее.
4. `ReviewCampaignJsonRepo.write` — `VersionConflict` по ключу из трёх частей (вид — через `ReviewCampaignAr`, один источник).
5. Сохраняется: повтор события того же вида — одна кампания (e2e «повтор судьбы» `runners/u7-bot/tests/e2e/peer-review-notifications.e2e.test.ts:~330–355`); повторный уход после возврата новой кампании «ушёл» не создаёт (Q2).

Вид не хранится в state: выводится из `subjectOutcome`, миграции и второго источника правды нет (D-36).

**B — возврат закрывает окно «ушёл».**

1. `ReviewCampaignAr.closeWindow(at): Result<void, never>` (DOM-02, DOM-14): окно открыто (`at < expiresAt`) — `change(at, draft => draft.expiresAt = at)`, `createdAt`/`participants`/`payload` не меняются; окно уже закрыто — `ok()` без изменений (идемпотентность — в Ar, не в ER).
2. ER `closeLeftCampaign`: `on: [StudentEvents.reinstated]` (из `@u7-scl/domain/stream/contract`), `touches: [ReviewCampaignArDef]`, `calls: []`, `emits: []`; `react`: `findByFate(streamId, userId, 'left')` → нет — `ok()` (событие обогнало создание или состав был недоступен); есть — `ar.closeWindow(this.now())` → `uow.register`.
3. **Событие не вводится:** читателей нет (окно читают по времени), прецедент — `ReviewAr.overwrite`.
4. Закрывается только кампания `left` этой пары; `completed` и чужие пары не затрагиваются.
5. Написанные отзывы остаются; новые в закрытом окне — отказ существующим `windowOpen` (`REVIEW_WINDOW_CLOSED`).

**Отклонены:** C («`unique` знает, что уход снят») — без смены ключа в хранилище не работает, со сменой это A; явное поле `fate` в state — дублирует `subjectOutcome`, нужна миграция; удаление кампании и отзывов при возврате — сироты-отзывы и потеря чувствительных данных; событие «окно закрыто» — читателей нет.

### Что видят рецензенты

- **Студент сразу после возврата:** кампания «ушёл» уходит из `findActiveBySubject` — пропадает из хаба «Написать отзывы»; дверь в «Моей учёбе» (`study-hub.scode.ts:166–173`) гаснет, если других живых окон нет; в открытой форме ввода сохранение даёт `REVIEW_WINDOW_CLOSED` → существующий `WINDOW_CLOSED_TEXT`.
- **Ментор:** карточка «Отзыв: <имя>» (`findActiveByMentor`) пропадает.
- **Написанные отзывы:** остаются (кампания не удаляется, повод работает, `authorOutcome` — снимок), читаются в `listScopeReviews`, `listMyReviews`, профиле.
- После завершения потока вернувшимся — обычные приглашения «завершил» и новая кампания пары со своим `subjectOutcome`.
- Текст `REVIEW_WINDOW_CLOSED` («срок кампании истёк») при досрочном закрытии буквально неточен; случай редкий (открытая форма в момент возврата) — `ReviewErrors.WINDOW_CLOSED` не меняем (чужой срез, ключи снимков UI).

### Шаги

- **`dmg-test-designer` (red, Sonnet)** — запустить, убедиться, что падают:
  - **`review-campaign.ar.test.ts`:** `it.each` по четырём исходам → `fateKind()`; `isFor` с совпадающим и несовпадающим видом; `closeWindow`: открытое окно → `expiresAt = at`, `isExpired(at)`, `daysLeft(at) = 0`, версия +1, прочее прежнее, событий нет; окно закрыто (в том числе ровно на границе) → без изменений; повторный — без изменений. «Окно закрыто досрочно → `windowOpen` отказ» — одним случаем в `review.rules.test.ts` или не добавлять, если существующие тесты правила покрывают (дубль не плодить).
  - **`review-campaign.rules.test.ts`:** нет кампаний — ok; того же вида — `ALREADY_EXISTS`; `completed` при `left` — ok; `left` при `completed` — ok; `never_started` при `dropped` — `ALREADY_EXISTS`; другой скоуп/субъект не мешают.
  - **`student-fate.dqs.test.ts`** (одна проверка): `forCompleted(...).outcome` → вид `completed`, `forAbandoned(...).outcome` → `left` — страж согласия «вид из события в ER» и «вид из исхода в Ar».
  - **ER `create-student-campaign.er.test.ts`:** `abandoned` при `dropped` — no-op; `completed` при `completed` — no-op; **`completed` при `dropped`** (вернувшийся) — вторая кампания (тот же `scopeId`/`subjectId`, исход по `forCompleted`, участники — соученики без ушедших, `created` одно, прежняя не пересохраняется); `abandoned` повторно после `completed` — no-op.
  - **ER `close-left-campaign.er.test.ts` (новый, backend):** `reinstated` + открытая `left` → одна запись, `expiresAt = now`, версия +1, событий нет; окно уже закрыто → без записи; кампании нет → `ok`; только `completed` той же пары → не трогается; `left` другого студента/потока — не трогаются; повтор с новым `eventId` — `expectIdempotentReaction`; `subscribe` на `StudentEvents.reinstated` из шины (образец `create-student-campaign.er.test.ts:248`).
  - **`review-campaign.json-repo.test.ts`:** две кампании пары разных видов — обе сохранены; второй того же вида — `VersionConflict`, файл не изменён (`:110` остаётся); `findByFate` — нужного вида и `undefined`; **обновление:** `save` → `closeWindow` → `save` — одна запись, версия +1, `expiresAt` обновлён, остальные записи на месте, `findActiveBySubject` её не возвращает; `findBySubject` (`:82`) не меняется.
  - **Сборка `runners/assembly/tests/u7-app.student.test.ts`** (образец `waitReaction` `:184–199`): `markAbandoned` → кампания `left`, окно открыто; `reinstateStudent` → у неё `expiresAt` = момент возврата; `completeStudent` → две кампании пары (`dropped`, `completed_*`), у второй адресаты-соученики.
  - **Перечни:** `platform/domain/src/peer-review/peer-review.module.test.ts:10` — `reactions: ['createStudentCampaign', 'closeLeftCampaign']`, название «… 2 ER …» (`:6`). Других перечней, ломающихся от нового ER, нет (grep по `*.test.ts`).
  - **Судьба тестов (TST-08):** ER `:192` «кампания окна уже есть — Ok…» — переписать (поведение «одна на пару при любом виде» отменено; дубль того же вида — новые тесты и «повтор с новым eventId» `:209`); rules `:35`, `:47`, json-repo `:110`, `:82`, e2e «повтор судьбы» — оставить.
  - Число тестов — сигнал: рост ~25–30, все на новое поведение.
- **`dmg-domain-author` (Opus):** `FateKind`, `FATE_KIND_OF_OUTCOME`, `fateKind()`, `isFor`, `closeWindow`; `unique`, описания (`unique`, `ALREADY_EXISTS.description`, `CreateStudentCampaignErDef.description`); `CloseLeftCampaignErDef` (заготовка — `bun run gen er peer-review.review-campaign closeLeftCampaign`, сначала без `--write`; label «Закрыть окно отзывов об уходе вернувшегося»), `peer-review.module.ts`, `contract.ts`; формулировки про окно; payload `ALREADY_EXISTS` не меняется; гейт.
- **`dmg-api-author` (Opus):** `findByFate` (порт, JSON-repo, fake), ключ в `write`; `CloseLeftCampaignEr`, правка `CreateStudentCampaignEr`, карта модуля; сценарий сборки; комментарий к `findBySubject` в порту — «первая кампания пары; для идемпотентности по виду — `findByFate`» (CODE-04); `bun run docs:gen`, гейт, `bun run check`.

### Было → станет

| Было | Станет |
|---|---|
| ключ кампании — (скоуп, субъект) | (скоуп, субъект, вид судьбы) |
| `isFor(scopeId, subjectId)` | `isFor(scopeId, subjectId, fateKind)` + `fateKind()` |
| `unique` ctx: `{scopeId, subjectId, campaigns}` | + `fateKind` |
| порт: `findBySubject` | + `findByFate`; `findBySubject` остаётся |
| `JsonRepo.write`: дубль по паре → `VersionConflict` | по тройке |
| одна кампания на пару | не более одной каждого вида: «ушёл» и «завершил» |
| `ReviewCampaignAr` неизменяема, окно — только время | + `closeWindow(at)`: досрочное закрытие возвратом |
| `reactions: [createStudentCampaign]` | + `closeLeftCampaign` (на `StudentEvents.reinstated`) |
| вернувшийся видит окно «ушёл» до 7 суток | окно закрыто в момент возврата |

### Сохраняемое поведение

- Уведомления, экраны, Policy, `Review*`, UC и события `peer-review` — без изменений.
- Пара с одним видом — как раньше (повтор события и доставки, повторный уход, повторное «завершил»; DISC-OS-8 — исправленный исход того же вида — остаётся открытым).
- Окно 7 суток от создания, участники, адресация, формулы `daysLeft`/`isExpired` — прежние; меняется только `expiresAt` при возврате.
- Тест-мир `invariants.ts`: 5.1 (`expiresAt > createdAt`) — возврат всегда позже создания кампании; `dropped` при `advanced` дал бы `CAMPAIGN_FATE_MISMATCH`, но мир «вернулся и завершил» не строится — правка не нужна.
- Откат релиза безопасен: формат не меняется; старый код читает обе кампании пары, реакции на `reinstated` не знает.

### Живые записи

Формат state **не меняется** (`expiresAt` — существующее поле); миграция и отдельный бэкап не нужны. После выкатки код перезапишет `expiresAt` у кампании `left` вернувшегося, если окно открыто. Backfill для прошлых ручных возвратов не делается (Q4).

`dmg-data-keeper` (сервер, только чтение, числа без идентификаторов):
1. 66 кампаний по `payload.subjectOutcome` и по виду; неизвестные исходы — ожидание 0.
2. Пар (поток, студент) с >1 кампанией — ожидание 0.
3. Возвращаемая запись и её кампания: исход, `createdAt`, `expiresAt` (окно открыто?), число отзывов и авторы (студент/ментор).
4. **Кампании «ушёл» с открытым окном у студентов с живой записью** — число и срок; ожидание 0, ненулевое — доклад Нурболату.
5. Студенты `completed`-категории с кампанией пары вида «ушёл» (след прошлого ручного возврата) — ожидание 0, ненулевое — доклад без правки данных.
6. Для п. 5 — сколько без кампании «завершил».

### Правила (ID)

D-40, DOM-16; DOM-02, DOM-04, DOM-14, DOM-19 (карта вида — в `shared`); API-01 (ER техничны; в `closeLeftCampaign` ветка — только «кампании нет»), API-02, API-03, D-47 (идемпотентность реакции), MAN-04, MAN-05, MAN-13; D-45 (контракт расширяется только Def реакции); D-36; ERR-06; TST-05, TST-08, TST-09; CODE-04 (причина ключа по виду, порядок ранней проверки, почему `closeWindow` без события); `process/rules.md` — классы с API, без хелперов.

### Документы

- Формулировка «окно закрывается временем, статус не хранится»: `review-campaign.ar.ts:25–28` (комментарий над Def), `:~98–102` (JSDoc класса), `ReviewCampaignArDef.description` (`:~32`), `review-campaign.state.ts:~16–19`. Новый смысл: окно закрывается временем (`expiresAt`); досрочно — возвратом студента, который сдвигает `expiresAt` на момент возврата; статуса «закрыта» нет, источник — `expiresAt`.
- `roadmap/discussion.md:56` (DISC-OS-8 «Сейчас»): «не более одной кампании каждого вида судьбы («ушёл», «завершил») на пару (поток, студент); при возврате окно «ушёл» закрывается». DISC-OS-8 остаётся открытым.
- Бриф Ф4: решение 13 (строка `create-student-campaign.er.ts`) и «Внешние зависимости» (`peer-review`) — ссылка на этот раздел (оркестратор).
- `docs/state/**` — только `docs:gen`. `docs:impact` в u7-school нет — документы ищутся вручную.

### Критерии приёмки

- `abandoned` → `reinstated` → `completed`: две кампании пары — «ушёл» (окно закрыто в момент возврата, если было открыто) и «завершил» (новая, `created` один раз, адресаты — соученики без ушедших).
- После возврата у студента нет окна «ушёл» в «Написать отзывы», у ментора — карточки; новые отзывы в этом окне — `REVIEW_WINDOW_CLOSED`; написанные читаются.
- Повтор `reinstated`, `completed`, `abandoned` (новый `eventId`) — без записей и событий; повторный уход после возврата — без новой кампании.
- Естественно закрытое окно возвратом не перезаписывается.
- Дубль ключа из трёх частей — `VersionConflict`, файл не изменён; разные виды пары — оба сохранены; обновление кампании — одна запись, версия +1.
- Кампании и отзывы до правки читаются; формат `peer-review/campaigns.json` не изменён.
- Нет правок вне границ; ER-тест `:192` переписан; перечень `peer-review.module.test.ts:10` обновлён; `check`, гейт зелёные; `docs:gen` без лишнего diff.
- Отчёт `dmg-data-keeper` без `error`, числа пп. 1–6 (п. 4 — отдельной строкой).

### Решения по вопросам среза

- **Q1 — Нурболат (терминал, 2026-12-08): закрывать окно «ушёл» при возврате** (вариант B; рекомендация была «оставить»). Отзывы и кампания не удаляются. Принятые риски: `reinstated` раньше создания кампании «ушёл» — закрывать нечего, окно откроется на 7 суток (окно гонки — секунды, возврат — отдельное действие ментора); текст `REVIEW_WINDOW_CLOSED` не меняется.
- **Q2 — оркестратор: нет** новой кампании «ушёл» при повторном уходе (одна каждого вида на пару).
- **Q3 — оркестратор:** `findBySubject` оставить с пояснением, добавить `findByFate`; переименование в `listBySubject` — не здесь (3 места вне модуля).
- **Q4 — оркестратор:** backfill кампаний «завершил» для прошлых ручных возвратов не делается.

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet, high)

Черновик принят целиком; открытый вопрос (кампания отзывов) — О-1 (Нурболат: B), остальное — О-2, О-3.

### Red — `dmg-test-designer` (Sonnet)

~50 red по 11 файлам (Ar 27, правила 4, Policy 9, `isRunning` 4, `roster` 3, Job 1, сборка 1, перечни 2; DCS и UC — файлы не грузились без модулей). Удалений нет. Динамические импорты в Job и сборке — только ради red, в Green заменены статическими.

### Green домена — `dmg-domain-author` (Opus)

Решения 1–11 сделаны; `platform/domain` check 2019 pass / 0 fail. Отклонения (приняты оркестратором): DCS — `stream.hasStep(current)` вместо `stepPlace(...) !== undefined`; label правила `streamRunning` — «Поток идёт», текст о возврате — у `RETURN_CLOSED`; исправлены данные red-теста `roster` «вернувшийся не тянет медиану» (арифметическая ошибка: сосед 2 ч → 50 ч), тест отличает `idleSince` от `lastActivityAt`. Находка: `docs:impact` в u7-school нет (только в репо пакетов) — документы искались вручную; затронут только `stream.md` §2.

### Green backend — `dmg-api-author` (Opus)

`ReinstateStudentUc` по образцу `ApproveEnrollmentRequestUc` (`gen uc --adopt` отказал — Def уже был, файл руками), карта UC. Тест сборки: ARC-04 снят — основание `studying` проверяется через публичный UC `getGroupInvite`. `docs:gen` — 6 файлов `docs/state`. `check` — 6704 pass / 0 fail. Коммит `ea7206613`.

### Живые записи — `dmg-data-keeper` (Sonnet; сервер, только чтение, разрешение Нурболата в терминале)

Формат state не меняется, миграция и отдельный бэкап не нужны (бэкап — перед выкаткой трека ради Ф3). 104 записи: `abandoned` 65 (`inactivity` 53, `by_mentor` 11, `voluntary` 1; без `abandonDetails` 0); в `completed`-потоках 64, в `active` — 1 (возвращаема). У возвращаемой: `notices` непусты, открытого занятия, `steps: []`, `activeSince`, живой записи в другом потоке, шага вне снимка, шагов «позади» — 0; **кампания отзывов по паре есть** (О-1 — реальный случай). О-2: 0 случаев — долг не заводится.

### Безопасность — `dmg-security-auditor` (Sonnet)

0 error, 0 major. Подтверждены принятые риски: гонка возврат ↔ `completeStream` (как approve в Ф3), гонка с записью в другой поток (до п. 20а), утечка «`studentId` есть в потоке» (load → Policy, как `markAbandoned`), возврат без согласия студента (ФР-4). Minor: (1) тест сборки не проверяет след в oplog — **взято**; (2) нет теста параллельного возврата, (3) нет теста `callers` (system, `readOnly`) — не взяты: механизмы `dmg-core` (`VersionedRepository`, допуск по `callers`), общие для всех мутаций.

### Ревью — `dmg-reviewer` (Sonnet)

0 error, 0 major, 7 minor, 1 question. Minor TST-08/TST-05/CODE-04 — все взяты в круг правок: дубли DCS-теста с Ar, `it.each` статусов и причин ухода в UC-тесте, дубль `roster` «без activeSince», слияние двух тестов вернувшегося в `roster`, строгая проверка `notices` (`toEqual([])`), ссылки на нумерацию брифа в шапках тестов. Question (порядок Policy → `fetch` не закреплён тестом UC) — не взят: порядок задаёт базовый класс UC `dmg-core`, закреплён его тестами (D-58).

### Срез peer-review — постановка `dmg-tech-lead` (Sonnet, high)

Вариант A (ключ по виду судьбы) рекомендован; Q1 — Нурболат выбрал закрывать окно «ушёл» при возврате (рекомендация была «оставить»), постановка дополнена (B). Q2–Q4 — оркестратор по рекомендациям. Коммит постановки `fd11b737f`.

### Срез peer-review — Red `dmg-test-designer` (Sonnet)

31 red + новый файл ER закрытия; ER-тест `:192` переписан на три (виды). Трактовка «`abandoned` при существующей только „завершил“ создаёт „ушёл“» — подтверждена оркестратором.

### Срез peer-review — Green домена `dmg-domain-author` (Opus)

90 pass / 0 fail в `peer-review` домена. Отклонение: `gen er` отказал (red-тест реализации уже существует) — Def по шаблону `ReactionTemplate` вручную. Находка: генератор не даёт заготовку, если red опережает его — флаг «пропускать существующие» в `dmg-core` (хвост).

### Срез peer-review — Green backend `dmg-api-author` (Opus)

`findByFate`, ключ из трёх частей в `write`, `CloseLeftCampaignEr`, правка `CreateStudentCampaignEr`. Отклонение (принято): в `CloseLeftCampaignEr` ветка `version !== storedVersion` — UoW пишет зарегистрированный агрегат и без изменений; прецедент `abandon.uc.ts:50`; правка `UnitOfWork` в `dmg-core` (пропускать неизменённые) — хвост. Эскалация: два e2e (`mentoring`, `study-hub`) — в мире у Андрея кампания «завершил» в активном потоке, его уход теперь создаёт «ушёл» с приглашением; оркестратор: вариант A — тесты ждут приглашение и ищут сообщения по тексту, мир не трогать, + проверка приглашения ментору. `check` 6732 / 0. Коммит `ca3f52596`.

### Срез peer-review — живые записи `dmg-data-keeper` (Sonnet; сервер, только чтение, разрешение Нурболата в терминале)

66 кампаний: «завершил» 17, «ушёл» 49 (`dropped` 39, `never_started` 10); пар с >1 кампанией — 0; открытых окон «ушёл» — 0; у возвращаемой записи кампания `dropped`, окно закрыто по времени, отзывов 0 — первый возврат `campaigns.json` не изменит; следов прошлых ручных возвратов (п. 5) — 0. Миграция и бэкап не нужны.

### Срез peer-review — безопасность `dmg-security-auditor` (Sonnet)

0 error, 0 major. Minor 1 (гонка `reinstated` до создания «ушёл») и 2 (повторный уход без нового окна) — уже принятые риски Q1, Q2; minor 3 (тест чужой пары) — покрыт тестом «чужие студент и поток».

### Срез peer-review — ревью `dmg-reviewer` (Sonnet)

0 error, 0 major; minor TST-08 (5 дублей), JSDoc модуля, недостижимая ветка `if (!closed.ok)` — взяты. Question `findBySubject` — оставить (Q3). Question «`abandoned` обработан после `reinstated`» — принятый риск: возврат требует записанного `abandoned`, событие ухода публикуется раньше; окно гонки — сбой/повтор доставки ER создания.
