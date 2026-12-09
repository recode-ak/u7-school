# Решения Ф4 · stream/student

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.
Тестов до → после: 488 → 267 (`CI=true bun test platform/domain/src/stream/student/` по восьми файлам; в каталоге по префиксу есть чужие `student-*.dqs.test.ts`, их не считаю); объявлений `it`/`test`: 287 → 226; файлов: 8 → 7 (`student.errors.test.ts` удалён).

> Оркестратор (после шага): `student.errors.test.ts` возвращён (требование Т10, урок 11 брифа) — итог 267; строки 102, 129, 187 ниже — решение шага, отменённое оркестратором.

По файлам (прогонов / объявлений): `student.ar` 362 → 210 / 218 → 177; `student.state` 23 → 5 / 8 → 3; `student.policy` 38 → 12 / 15 → 7; `student.rules` 50 → 26 / 31 → 26; `duration-sample` 5 → 4; `student.errors` 1 → 0; `student.marks` 2 → 2; `single-record-reads` 7 → 7.

Пути — от `platform/domain/src/stream/student/`. Буква в скобках — мутация прод-кода из раздела «Проверки». Строка `it.each` = значения таблицы. Везде, где в «Переписанных» сказано «убран `kind`» — это `expect(error.kind)`: `kind` — объявление `StudentErrors`, его держат тип и снимок `errors.md`.

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `student.ar.test.ts`: «бездействие отсчитывается от одобрения, а не от подачи: inactiveDays(approve + 5 дней) = 5…» | Б-1 | `approve` ставит `activeSince`, `inactiveDays` считает от него | `activeSince = at` — «requested → active: один выданный шаг…» (L); счёт от `activeSince` — «activeSince без шагов — отсчёт от activeSince, а не от enrolledAt» |
| `student.ar.test.ts`: «причина ставится только при отклонении: у заявки и одобренной записи declineReason нет» | Б-15 / Б-10 | «поля нет»; половина — фикстура | не может упасть: `approve` не знает `declineReason`; успех `decline` — «requested → declined, шагов нет, activeSince не ставится» |
| `student.ar.test.ts`: «из %s — STUDENT_REQUEST_NOT_PENDING…» у `approve`, строки `enrolled`, `abandoned`, `advanced`, `not_advanced`, `unfinished`, `declined` | Б-21 | `rejects` перехода `approve` | Def и снимок; метод в обход перехода — «из active — STUDENT_REQUEST_NOT_PENDING…» (мутация Y для `drop` — тот же класс) |
| то же у `decline`, строки `enrolled`, `abandoned`, `advanced`, `not_advanced`, `unfinished`, `declined` | Б-21 | `rejects` перехода `decline` | «из active — STUDENT_REQUEST_NOT_PENDING…» у `decline` |
| `describe` «StudentAr — заявка и отклонённая не учатся»: «%s: activate — STUDENT_NOT_ENROLLED» (`requested`, `declined`) | Б-21 | `rejects` `activate` | `activate`: «из active — STUDENT_NOT_ENROLLED, состояние не меняется» |
| там же: «%s: drop и markAbandoned — STUDENT_NOT_STUDYING, события нет» | Б-21 | `rejects` `drop`/`abandon` | `drop`: «из advanced — STUDENT_NOT_STUDYING, события нет»; `markAbandoned`: «из unfinished — STUDENT_NOT_STUDYING, события нет» (Y) |
| там же: «%s: complete(%s) — STUDENT_NOT_COMPLETABLE» (6 пар) | Б-21 | `rejects` трёх переходов исхода | «из abandoned — STUDENT_NOT_COMPLETABLE, событий нет, статус прежний» |
| там же: «%s: startSession и completeStep — STUDENT_STUDY_CLOSED» | Б-21 / Б-1 | самописный страж `!isInProgress()` | у каждого метода одна проводка: `completeStep` — «запись abandoned не живая — STUDENT_STUDY_CLOSED…» (M), `startSession` — «startSession — STUDENT_STUDY_CLOSED…» в «занятие в закрытой записи» (M2); статусы стража — таблица «вопросы» (`inProgress`) |
| там же: «%s: needsInactivityNotice — false через любое число дней» | Б-1 | страж `isInProgress` в `dueNotices` | «студент не учится (abandoned) — уведомлений не требует» |
| `describe` «StudentAr.activate»: «из %s — STUDENT_NOT_ENROLLED», строки `abandoned`, `advanced`, `not_advanced`, `unfinished` | Б-21 | `rejects` `activate` | оставлена строка `active` — «из active — STUDENT_NOT_ENROLLED…» |
| `drop`: «из %s → abandoned { self, voluntary }», строка `enrolled` | Б-21 (`from`) | успех из второго статуса `from` | колбэк `drop` статус не читает; «из active → abandoned { self, voluntary }, событие abandoned» |
| `drop`: «из %s — STUDENT_NOT_STUDYING», строки `abandoned`, `not_advanced`, `unfinished` | Б-21 | `rejects` `drop` | «из advanced — STUDENT_NOT_STUDYING, события нет» (Y) |
| `markAbandoned`: «из %s, причина %s → abandoned», строки `(active, inactivity)`, `(enrolled, by_mentor)` | Б-6 | статус не читается, причина переносится | оставлены `(enrolled, inactivity)` и `(active, by_mentor)` — каждая причина по разу, константа в `cause` падает (B) |
| `markAbandoned`: «из %s — STUDENT_NOT_STUDYING», строки `abandoned`, `advanced`, `not_advanced` | Б-21 | `rejects` `abandon` | «из unfinished — STUDENT_NOT_STUDYING, события нет» |
| `reinstate`: «из abandoned (%s, %s) → active…», строки `(self, voluntary)`, `(mentor, by_mentor)` | Б-6 | `delete draft.abandonDetails` не читает причину | одна строка; без `delete` падает «из abandoned → active: причина ухода снята…» (Z12) |
| `reinstate`: «возвращённая запись снова в процессе: isInProgress, не терминальна» | Б-1 | статус `active` → вопросы | статус — «из abandoned → active…»; вопросы — таблица «вопросы» (`active`: inProgress, terminal) |
| `reinstate`: «записей шагов нет совсем — выдан шаг возобновления» | Б-6 | ветка `!hasIssued` | та же ветка и `push` — «шага возобновления нет в steps — выдан в at и стал текущим…» (прежние записи на месте — доп. проверка) |
| `reinstate`: «закрытые занятия не тронуты» | Б-1 | ветка `open === undefined` в `closeOnRecordEnd` | таблица `closeOnRecordEnd` — «закрытые занятия не трогает» в describe «исход записи закрывает открытое занятие» (D) |
| `reinstate`: «из %s — STUDENT_NOT_ABANDONED…», строки `enrolled`, `advanced`, `not_advanced`, `unfinished`, `requested`, `declined` | Б-21 | `rejects` `reinstate` | «из active — STUDENT_NOT_ABANDONED…» |
| `reinstate`: «повторный возврат — STUDENT_NOT_ABANDONED» | Б-21 | отказ из `active` — та же строка Def | «из active — STUDENT_NOT_ABANDONED…» |
| `reinstate › бездействие от возврата`: «inactiveDays(at + 5 дней) = 5…» | Б-1 | счёт от `activeSince` | `activeSince = at` — «из abandoned → active…»; счёт — «activeSince без шагов — отсчёт от activeSince…» |
| `reinstate › бездействие от возврата`: «needsInactivityNotice: в день возврата и на 4-й день — false, на 5-й — true» | Б-1 | порог 5 дней от `idleSince` | порог — «порог 5 дней: в 4 дня 23 ч уведомлять нечего, в 5 дней — пора»; точка отсчёта — `idleSince`, `inactiveDays` |
| `reinstate › idleSince`: «ни шагов, ни activeSince — undefined» | Б-1 | `idleSince() === undefined` | та же ветка `return activeSince` у «только activeSince — он»; `undefined` → `enrolledAt` — «без шагов и activeSince — от зачисления (прежнее поведение)» |
| `reinstate › повторный уход и возврат`: «markAbandoned снова ставит abandonDetails…» | Б-1 | цепочка из двух проверенных переходов | `markAbandoned` — таблица `markAbandoned`; `reinstate` — «из abandoned → active…» |
| `complete`: «смена исхода %s → %s», строки `advanced→unfinished`, `not_advanced→advanced`, `unfinished→not_advanced` | Б-6 | перенос `from`/`to` в событие | оставлены `advanced→not_advanced`, `not_advanced→unfinished`, `unfinished→advanced`: каждое значение и прежним, и новым (A) |
| `complete`: «смена исхода %s при выборе %s → %s», строка `(not_advanced, wants_repeat, advanced)` | Б-6 | `chosen !== 'undecided'` | остались `wants_next` и `wants_repeat` |
| `complete`: «повтор того же исхода %s», строки `advanced`, `unfinished` | Б-6 | ранний выход `outcome === status` | строка `not_advanced` |
| `complete`: «из %s с исходом %s — STUDENT_NOT_COMPLETABLE», 5 строк из 6 (`enrolled`×3, `abandoned`×2) | Б-21 | `rejects` трёх переходов | «из abandoned — STUDENT_NOT_COMPLETABLE, событий нет, статус прежний» |
| `moduleSign`: «исход %s — знак %s», строки `advanced`, `unfinished` | Б-1 | `OUTCOME_SIGNS` | вся карта знаков — «исход %s: завершён, терминален, выпускник с основанием, знак %s, passed %j» (3 строки); `moduleSign` — строка `not_advanced` |
| `moduleSign`: «без исхода модуля (%s)», строки `enrolled`, `abandoned` | Б-6 | `find` не нашёл | строка `active` |
| `completeStep`: «невыданный шаг неживой записи — STUDENT_STUDY_CLOSED…» | Б-1 | порядок «живость → занятие → шаг» | живость раньше занятия — «запись abandoned не живая…» (M); живость раньше повтора — «живость проверяется раньше повтора…» |
| `completeStep`: «запись %s не живая — STUDENT_STUDY_CLOSED», строки `advanced`, `not_advanced`, `unfinished` | Б-21 / Б-1 | таблица статусов самописного стража | статусы — «вопросы» (`inProgress`); строка `abandoned` (M) |
| `completeStep — занятие`: `error.kind` | Def | — | «Переписанные» |
| `вопросы`: `isRequested` на семи статусах | Б-1 | `outcomeCategory() === 'requested'` | остались `requested` и `declined`; остальные статусы — таблица `outcomeCategory` («вопросы») |
| `вопросы`: `isMember` на пяти статусах | Б-11 | перечень повторяет `MEMBER_STATUSES` | остался `abandoned` (участник вне «живых»); не-участники — «requested/declined… не участник» |
| `вопросы`: «исход %s: «повторить» и «не решил» разрешены, «дальше» — по таблице исходов» (3 строки) | Б-1 | цепочка `choosePreference` + `wantsToContinue` | `NEXT_NOT_ALLOWED` — «not_advanced + wants_next — STUDENT_NEXT_NOT_ALLOWED…» (U); успех и значения — «advanced: выбор … → …»; `wantsToContinue` — «wantsToContinue: %s, выбор %s» (F) |
| `вопросы`: проверка `StudentArDef.statuses[status].label` в двух таблицах | Б-11 | подписи статусов | литерал Def против литерала; подписи в снимке `student.md` |
| `neverStarted`: `restore('advanced').neverStarted() === false` | Б-6 | ветка `category !== 'abandoned'` | та же ветка — `restore('active')` в том же `it` |
| `основания группы`: `isGraduate: %s`, 5 строк | Б-1 | `outcomeCategory() === 'completed'` | `completed` — таблица исходов (`isGraduate true`); не-завершённые — в таблицу «вопросы» добавлено `isGraduate false` для `enrolled`/`active`/`abandoned` (G), `requested`/`declined` — там же |
| `wantsToContinue: %s, выбор %s`, строки `not_advanced` (2) | Б-6 | статус не читается (через `holdsAlumniBasis`) | строки `advanced` |
| `wantsToContinue: %s без completionDetails (legacy)`, строка `not_advanced` | Б-6 | `?.` на поле | строка `advanced` |
| `wantsToContinue: %s не завершена…`, строки `enrolled`, `active` | Б-6 | ветка `holdsAlumniBasis` | строка `abandoned` |
| `wantsToContinue: %s, выбор %s, решение %s`, 3 строки из 5 (`wants_repeat`, `not_advanced`) | Б-6 | статус и выбор не различаются | остались `removed → false`, `kept → true` |
| `graduatedAt: %s — completedAt записи`, строка `advanced` | Б-6 | статус читает только `isGraduate` | строка `not_advanced` |
| `запись с completedAt: запись не трогает момент выпуска` (`keepInGroup`) | Б-1 | `changeRecord` не перезаписывает `completedAt` | «выбор «что дальше» не трогает completedAt и решение организатора» (I) и таблица «старая запись: %s не сдвигает graduatedAt…» (I) |
| `reviewAnchor: %s основания не держит`, строки «запись учится», «запись ушла» | Б-1 | `holdsAlumniBasis` | таблица `holdsAlumniBasis`; оставлена «убранная запись» |
| `keepInGroup`: «%s с основанием: kept…», строка `not_advanced` | Б-6 | статус не читается | строка `advanced` |
| `keepInGroup`: «unchanged», строка `active, не завершена` | Б-6 | та же ветка `!holdsAlumniBasis` | строка «убрана — окончательно» (Z5) |
| `removeFromGroup`: «%s с основанием: removed…», строка `not_advanced` | Б-6 | статус не читается | строка `advanced` |
| `removeFromGroup`: «без основания (учится): unchanged…» | Б-6 | та же ветка `!holdsAlumniBasis` | «повтор «убрать» — unchanged…» (Z6) |
| `choosePreference`: «из %s — STUDENT_NOT_COMPLETED…», строки `enrolled`, `active` | Б-6 | ветка `!isGraduate` | строка `abandoned`; порядок со `STUDENT_NEXT_NOT_ALLOWED` — «у незавершённой записи «дальше» — тоже STUDENT_NOT_COMPLETED…» (U2) |
| `choosePreference`: «not_advanced + wants_next отказывает и при уже выбранном «повторить»: прежний выбор не затёрт» | Б-1 | отказ не пишет | «not_advanced + wants_next — STUDENT_NEXT_NOT_ALLOWED…» (проверяет `snapshot` целиком) |
| `choosePreference`: «%s: выбор %s → %j — changed…», 3 строки из 6 | Б-6 | перенос `to` | остались `→ wants_next`, `→ wants_repeat`, `→ undecided` — все три значения |
| `choosePreference`: «%s: то же значение %s — unchanged», 4 строки из 5 | Б-6 | `current === preference` | одна строка `(advanced, wants_next)` |
| `choosePreference`: «%s без completionDetails (legacy)», строка `not_advanced` | Б-6 | `?? 'undecided'` | строка `advanced` |
| `choosePreference`: «после выбора %s → %j вопрос wantsToContinue() отражает новое значение» (3 строки) | Б-1 | цепочка записи и вопроса | запись — «advanced: выбор … → …» (`toMatchObject` с `completionDetails`); вопрос — «wantsToContinue: %s, выбор %s» |
| `view`: «%s: view().outcome — категория %s без признаков…» (`requested`, `declined`) | Б-1 | `outcome` для заявки | обвязка `outcome` — «state без notices плюс ответы вопросов…»; значения — таблица `outcomeCategory` |
| `бездействие`: «дрожание расписания: 5 дней минус секунды после минуты не теряет повтор» | Б-6 | `Math.floor` по дням | «повтор «через 2 дня»: через день — пусто, через два — снова» (тот же ровно двухсуточный интервал) |
| `бездействие`: «студент в статусе %s уведомлений не требует», строки `advanced`, `not_advanced` | Б-6 | страж `isInProgress` | строка `abandoned` |
| `бездействие › ждёт итога`: `it.each([5, 7])` строка `5` | Б-6 | `!awaitsOutcome` общий для обоих порогов | строка `7` (при 7 без стража сработали бы оба уведомления) |
| `creditStep`: «повторный зачёт помеченного шага — already_credited…» | Б-6 | `hasCompleted` | «запись completed — already_credited, version и updatedAt не растут» |
| `creditStep`: «обновляет version и updatedAt при зачёте» | слит | `change` | слит в «записи нет — добавляет completed с пометкой content_sync» (`toMatchObject({ version: 1, updatedAt })`) |
| `creditStep`: «hasCompleted видит зачтённый шаг» | Б-2 | вопрос `hasCompleted` | единственный потребитель — `creditStep`; инверсию ловит «запись completed — already_credited…» |
| `помеченные записи`: «lastActivityAt: только помеченные записи — undefined» | Б-6 | `ownSteps()` | «lastActivityAt игнорирует запись с completionSource» — те же мутации (Z2) |
| `помеченные записи`: «neverStarted: помеченный + настоящее завершение — false» | Б-1 | `some(completed)` | «neverStarted: только выбывший без завершённого шага» (строка с завершённым шагом → false); фильтр `ownSteps` — «neverStarted: выбывший с единственным помеченным завершением — true» (Z) |
| `помеченные записи`: «view.steps сохраняет completionSource» | Б-11 | spread состояния | не может упасть: `view` копирует `state` целиком (`structuredClone` + rest) |
| `noteLeftGroup`: строка `active` | Б-6 | статус не читается | строка `enrolled` |
| `startSession`: «открытое занятие не больше одного при любой последовательности действий» | Б-1 | инвариант цепочки | каждый метод проверен отдельно: «при открытом с истёкшим таймером: старое закрыто timeout…», «сразу после автозакрытия: то же занятие снова открыто…», `endSession`, `continueSession` |
| `endSession`: «%s — STUDENT_SESSION_NOT_OPEN», строки «последнее занятие закрыто», «занятий нет» | Б-6 | исходы `live()` | таблица исходов — «completeStep — занятие» (3 строки); здесь строка «занятие открыто, но таймер истёк» |
| `continueSession`: те же, строки «закрыто», «таймер истёк» | Б-6 | то же | строка «занятий нет» |
| `tickSession`: «без действий %i мин…», строки `(55, 1)`, `(45, 1)` | Б-6 | перенос и фильтр `remindersSent` | `(55, 0)` — пропущенное раннее не догоняется, `(58, 2)` — отправленное не повторяется; «таймер 60 минут: …» — рабочая последовательность (T) |
| `tickSession`: «без действий 130 мин при пропуске порогов — только закрытие…» | Б-6 | закрытие по таймеру раньше напоминаний | «таймер 60 минут…» — шаг `tick(60)` и тот же приоритет |
| `tickSession`: «занятий нет (старая запись) — тика не нужно» | Б-1 | `hasOpenSession()` | «занятие закрыто — тика не нужно…»; `?? []` — «старая запись без studySessions читается: session = {}…» |
| `returnSession`: «занятие закрыто не таймером (%s)», строки `self`, `program_end`, `reconstructed` | Б-6 | `closedBy !== 'timeout'` | строка `record_closed` (V) |
| `исход записи закрывает открытое занятие`: `complete(unfinished)` | Б-6 | `closeOnRecordEnd` из `complete` | `complete(advanced)` |
| `view — блок session`: «новое занятие открыто, прежнее закрыто (%s)», строка `self` | Б-6 | `returnableUntil(last())` у открытого | строка `timeout` |
| `view — блок session`: «число шагов занятия — свои шаги внутри отрезка…» | Б-1 | `summary().steps` | «закрывает занятие самим студентом: итог со шагами внутри занятия…» (R) |
| `viewAt`: «срок не истёк: returnableUntil…» | Б-6 | `canReturn` | «граница срока включительно…», «срок истёк…» (Z4) |
| `viewAt`: «окно закрыто или нет — остальной вид записи тот же, что у view()» | не может упасть | `viewAt` и `view` — один `stateView` | `stateView(at)` общий; различие — только блок `session` (тесты выше) |
| `inactiveDays`: «activeSince позже последнего шага…», «activeSince раньше последнего шага…» | Б-1 | `Math.max` в `idleSince` | `idleSince`: «шаг позднее activeSince — момент шага», «activeSince позднее шага — activeSince» (H) |
| `creditStep — занятие`: «занятия не требует и не создаёт» | Б-6 | тот же ввод, что у «записи нет — добавляет…» | «записи нет — добавляет completed…»; не создаёт занятия — не может упасть без явного кода |
| `studyTimeOf`: «ожидание старта потока…» | Б-6 | `Math.max(from, start)` | «шаг выдан до начала занятия — считается только часть внутри занятия» |
| `studyTimeOf`: «возвращённое занятие — время целиком…» | Б-6 | `returned` кодом не читается | «шаг внутри занятия — completedAt − issuedAt в миллисекундах» |
| `studyTimeOf`: «completedAt в перерыве между занятиями — не учитывается» | Б-6 | ветка `inside` | «границы занятия включительно…» (третья проверка — за концом) |
| `sessionStats`: «занятий нет — { count: 0, unclosedPercent: null }» | Б-12 | `null` при пустой базе | «восстановленные…» (третья проверка), «идущее открытое — вне базы…» — та же ветка `closed.length === 0` |
| `sessionStats`: «закрыто «%s» — доля незакрытых %s», строки `program_end`, `record_closed` | Б-6 | `closedBy === 'timeout'` | строки `timeout` (100) и `self` (0) |
| `student.state.test.ts`: «статус %s допустим» (8 строк), «неизвестный статус — отказ» | Б-8 | `picklist` статусов | тип и снимок `student.md` |
| `student.state.test.ts`: «abandonDetails.who / .cause вне списка», «nextPreference вне списка», «статус шага вне списка», «kind уведомления вне списка» | Б-8 | `picklist` | разбор — фреймворк |
| `student.state.test.ts`: «запись без activeSince читается: поля в результате нет», «запись без studySessions читается: поля в результате нет» | Б-15 | «поля нет» | необязательность — Def; хранимые записи — набор контракта `student.json-repo` (Ф3, якоря `student.state.test.ts`) |
| `student.state.test.ts`: «activeSince читается и сохраняется при разборе», «activeSince не момент — отказ» | Б-8 | `F.timestamp`, необязательное поле | разбор — фреймворк |
| `student.errors.test.ts`: «тексты переходов и выбора «что дальше» не содержат сырого статуса (Т10)» (файл удалён) | Б-7 | регулярка по `label` объявления, список из 14 кодов вручную | объявление держат снимок `errors.md` и ревью; тест не ловил новых кодов (список закрытый) |
| `student.policy.test.ts`: «владелец записи с ролью %s», строка `GUEST` | Б-6 | `isSelf` роль не читает | остался один `allowed` (`GUEST`) |
| `student.policy.test.ts`: «%s — denied» у `isSelf`, строки «другой студент», «админ» | Б-6 | `isOwnedBy` | остался «не владелец (даже ментор потока) — denied» |
| `student.policy.test.ts`: «отказ называет шаг, занятие и выход…» | Б-11 | `denyMessage` литералом | текст — объявление правила, правило его не формирует |
| `student.policy.test.ts`: «отказ называет решение по заявке» | Б-11 | то же | то же |
| `canComplete`/`canMarkAbandoned`: «ментор потока, студент в статусе %s — allowed» (4 строки на правило) | Б-6 | статус записи правилом не читается | строка «ментор потока — allowed» |
| то же: «сам студент — denied», «пользователь с ролью GUEST — denied» | Б-6 | `isStreamMentor` по `uuid` | «ментор чужого потока — denied» (O2, O3 — см. таблицу) |
| `canReinstate`: «ментор потока, студент в статусе %s — allowed» (4), «админ, он же ментор потока — allowed» | Б-6 | статус и роль не читаются | «ментор потока — allowed» |
| `canReinstate`: «ментор чужого потока / сам студент / GUEST — denied» | Б-6 | `isStreamMentor` | «админ, не ментор потока — denied» (O1) |
| `canDecideRequest`: те же пять строк (ментор, админ-ментор, три отказа) | Б-6 | то же | `describe.each` `canReinstate` / `canDecideRequest` (две строки на правило) |
| `student.rules.test.ts`: `streamOpen`: «поток в статусе enrollment/active — ok» (строка `active`), «completed/archived — STUDENT_ENROLLMENT_CLOSED» (строка `archived`) | Б-21 (через `isInProgress`) | статусы потока | правило перечисляет их не само: `stream.ar.can.test.ts`; остались `enrollment` (N1) и `completed` |
| `streamRunning`: «поток в статусе completed/archived — STUDENT_RETURN_CLOSED» | Б-21 | то же | остался `enrollment` — отличает от `streamOpen` (N2) |
| `notStreamMentor`: вторая проверка `OTHER_MENTOR` в «записывается не ментор потока» | Б-6 | `isMentoredBy(userId)` | первая проверка — `USER` |
| `notLeftThisStream`: «записей нет — ok» | Б-12 | `some` по пустому, раннего выхода нет | «запись advanced в этом потоке — ok…» |
| `notLeftThisStream`: «выбывший из этого потока — STUDENT_LEFT_THIS_STREAM (conflict)» (с `abandonDetails`) | Б-6 | правило `abandonDetails` не читает | слит в «выбывший из этого потока (в том числе старая запись без abandonDetails)» — вариант без деталей строже |
| `notLeftThisStream`: «запись %s … ok», строки `declined`, `requested`, `unfinished` | Б-21 | `outcomeCategory() === 'abandoned'` | `outcomeCategory` — таблица «вопросы»; строка `advanced` (N3) |
| `notFinishedThisStream`: «записей нет — ok» | Б-12 | то же | «запись abandoned в этом потоке — ok» |
| `notFinishedThisStream`: «запись %s … STUDENT_FINISHED_THIS_STREAM», строки `advanced`, `not_advanced` | Б-21 | `outcomeCategory() === 'completed'` | строка `unfinished` (N3b) |
| `notFinishedThisStream`: «запись %s … ok (блокирует только исход)», строки `declined`, `requested`, `enrolled`, `active` | Б-21 | то же | строка `abandoned` |
| `noPendingRequest`: «записей нет — ok» | Б-12 | то же | «заявка в другом потоке — ok» |
| `notStudyingThisStream`: «записей нет — ok» | Б-12 | то же | «живая запись в другом потоке — ok…» |
| `notStudyingThisStream`: «живая запись %s в другом потоке — ok», строка `enrolled` | Б-6 | `belongsToStream` | строка `active` (N4) |
| `notStudyingThisStream`: «живая запись %s в этом потоке…», строка `enrolled` | Б-21 | `isInProgress()` | `isInProgress` — таблица «вопросы»; строка `active` |
| `notStudyingThisStream`: «запись %s в этом потоке — ok», строки `advanced`, `requested`, `declined` | Б-21 | то же | строка `abandoned` |
| `streamHasSteps`: строка «уроки без шагов» | Б-6 | `firstStepId() === undefined` | строка «снимок пуст»; вычисление первого шага — тесты потока |
| `duration-sample.test.ts`: «один элемент — он сам» | Б-6 | нечётная ветка | «нечётное число — центральный элемент» (Q, Q2 — не затрагивает) |

Итого: объявлений 287 → 226 (−61): `student.ar` −41, `student.state` −5, `student.policy` −8, `student.rules` −5, `student.errors` −1 (файл), `duration-sample` −1; прогонов 488 → 266 (−222, из них строки `it.each`).

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `student.ar.test.ts`: «из active — STUDENT_REQUEST_NOT_PENDING…» (`approve`, `decline`) | `it.each` 7 → одна строка; убран `kind` | Б-21; один отказ на мутирующий метод |
| `activate`/`drop`/`markAbandoned`/`reinstate`/`complete`: таблицы отказов | `it.each` → одна строка каждая | Б-21 |
| `markAbandoned`: «из %s, причина %s → abandoned { mentor, cause }» | 4 строки → `(enrolled, inactivity)`, `(active, by_mentor)` + комментарий | переносимое значение — не первое и не константа (B) |
| `OUTCOME_PAIRS` | 6 пар → цикл из 3 | каждое значение и прежним, и новым (A) |
| `reinstate`: «из abandoned → active: …» | `it.each(CAUSES)` 3 строки → один `it` | Б-6 |
| `complete`: «повтор того же исхода — Ok…» | `it.each` 3 → один `it` (`not_advanced`) | Б-6 |
| `moduleSign`: две таблицы | → два `it` по одной строке | Б-1: знаки целиком проверены через `outcomeSigns` |
| `вопросы`: таблица `requested`/`declined` и `OUTCOME_TABLE` | убрана колонка подписи, проверка `statuses[status].label` | Б-11; литерал Def против литерала |
| `вопросы`: первая таблица (`enrolled`, `active`, `abandoned`) | добавлено `expect(ar.isGraduate()).toBe(false)` | принимает `isGraduate`-строки статусов (G): без неё мутация `isGraduate` ловилась только удалёнными строками |
| `isRequested`, `isMember` | цикл по статусам → по две/одной проверке | Б-1 / Б-11 |
| `view`: «state без notices плюс ответы вопросов: outcome, inProgress, enrolled, neverStarted, passed» | имя «…учащийся — inProgress, не passed» → по проверке | Б-16: запись — `abandoned`, не «учащийся» |
| `view — блок session`: «новое занятие открыто, прежнее закрыто по таймеру…» | `it.each(['self','timeout'])` → один `it` | Б-6 |
| `endSessionOnSwitch`: «живое занятие закрыто самим студентом в at…» | ожидание `reference.endSession(at)` (тот же прод-код) → литерал `{ startedAt, endedAt, durationMinutes: 35, steps: 0 }` | Б-11: ожидание считало тот же прод-код; теперь итог падает вместе с `endSession` независимо |
| `completeStep`, `completeStep — занятие`, `занятие в закрытой записи`, `returnSession` (EXPIRED, SUPERSEDED), `choosePreference` (NOT_COMPLETED, NEXT_NOT_ALLOWED), `endSession`, `continueSession`, `complete`, `reinstate`, `activate` | убрано `expect(error.kind)` | Def |
| `creditStep`: «записи нет — добавляет completed с пометкой content_sync» | + `toMatchObject({ version: 1, updatedAt: SYNC_AT })` | слит с «обновляет version и updatedAt при зачёте» |
| `tickSession`: «без действий %i мин…» | 4 строки → `(55, 0)`, `(58, 2)` | Б-6 |
| `student.state.test.ts` | остались: «решение %s и completedAt читаются…» (якорь Ф3), «открытое и закрытое занятия читаются…» (якорь Ф3), «занятие: $title — отказ» (`refine` `endedAt`/`closedBy`) | Б-8, Б-15 |
| `student.policy.test.ts` | матрицу заменили: `isSelf` (владелец / не владелец); `describe.each` `canComplete`, `canMarkAbandoned` (ментор — allowed, админ-не-ментор — allowed, чужой ментор — denied); `describe.each` `canReinstate`, `canDecideRequest` (ментор — allowed, админ-не-ментор — denied) | Б-6, Б-11; по строке на ветку `isStreamMentor`/`isAdmin` |
| `student.rules.test.ts` | по правилам — по строке на исход; `streamOpen`: ok-строка `active` → `enrollment` (с `active` мутация `isInProgress → isRunning` не падала); убраны `kind` | Б-21 через `can*`; урок 1, 8 |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `student.ar.test.ts`: «из active — STUDENT_REQUEST_NOT_PENDING…» (`approve`, `decline`), «из active — STUDENT_NOT_ENROLLED…», «из advanced — STUDENT_NOT_STUDYING, события нет», «из unfinished — STUDENT_NOT_STUDYING, события нет», «из active — STUDENT_NOT_ABANDONED…», «из abandoned — STUDENT_NOT_COMPLETABLE…» | строки Б-21 переходов |
| `student.ar.test.ts`: «запись abandoned не живая — STUDENT_STUDY_CLOSED…» (`completeStep`), «startSession — STUDENT_STUDY_CLOSED…» (describe «занятие в закрытой записи») | `completeStep`, `startSession` вместо удалённой «заявка и отклонённая не учатся» |
| `student.ar.test.ts`: «закрытые занятия не трогает» (describe «исход записи закрывает открытое занятие») | «reinstate: закрытые занятия не тронуты» |
| `student.ar.test.ts`: таблицы describe «вопросы» ( «%s: категория %s, inProgress …» + `isGraduate false`; «исход %s: завершён…, знак %s») | `isInProgress`/`isGraduate`/`outcomeCategory`/знаки исходов — у правил (`student.rules.test.ts`), `moduleSign`, `isGraduate` |
| `student.ar.test.ts`: «wantsToContinue: %s, выбор %s», «advanced: выбор %s → %j — changed…» | `choosePreference` + `wantsToContinue` |
| `student.ar.test.ts`: «activeSince без шагов — отсчёт от activeSince, а не от enrolledAt», «шаг позднее activeSince — момент шага», «activeSince позднее шага — activeSince» | удалённые «бездействие от возврата», «activeSince позже/раньше последнего шага» |
| `student.ar.test.ts`: «закрывает занятие самим студентом: итог со шагами внутри занятия…» | `summary().steps` вместо «число шагов занятия — свои шаги внутри отрезка» |
| `student.ar.test.ts`: «таймер 60 минут: тишина на 39-й…» | якорь Ф4 массовый (`session-sweep.job.test.ts`) — оставлен без изменений |
| `student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt», `describe` «StudentAr.complete» | якоря Ф3 `student.json-repo` — оставлены |
| `student.state.test.ts`: «открытое и закрытое занятия читаются…», «решение %s и completedAt читаются…» | якоря Ф3 `student.json-repo` — оставлены |
| `student.rules.test.ts`: «выбывший из этого потока (в том числе старая запись без abandonDetails)…» | слит «выбывший из этого потока — STUDENT_LEFT_THIS_STREAM (conflict)» |

## Дыры, дубли вне границ, сомнения

**Дыры:**
- Дыра снимка (`student.marks.test.ts`, оставлены оба `it`): снимок `docs/state` не показывает `F.service` — «state: notices (маркеры уведомлений о бездействии)» и «state: studySessions[].remindersSent (последнее напоминание)» — единственный страж меток (`docs/state/open-school/stream/student.md` показывает `notices` без метки в колонке «Метка»).
- Дыра: `StudentAr.enroll` — событие `enrolled` (payload `moduleId`) в домене не проверяется (`enroll` тестирует только снимок); покрыто сквозным `backend/stream/src/student/uc/enroll-student.uc.test.ts:132,343`. Домен: проверки нет.
- Дыра: `StudentView.outcome` у `declined`/`requested` в `view()` отдельно не проверяется (`signs: []`, `category`) — после Б-1 осталось косвенно: таблица `outcomeCategory`, обвязка `outcome` в «state без notices плюс ответы вопросов…» (только `abandoned`/`enrolled`). Поведение `view()` для заявки держат `outcomeSigns`/`outcomeCategory` (тот же код).
- Дыра: `completeStep` — ветка `STEP_NOT_ISSUED` внутри `change` (`target === undefined`) недостижима (шаг найден выше); проверки нет, ветка — страховка.

**Дубли вне границ:**
- `backend/stream/src/student/uc/approve-enrollment-request.uc.test.ts:138`, `decline-enrollment-request.uc.test.ts:131` — «повтор — STUDENT_REQUEST_NOT_PENDING» ↔ `student.ar.test.ts`: «из active — STUDENT_REQUEST_NOT_PENDING…» (Б-21/Б-1: переход `approve`/`decline` Def; в UC — проводка и состояние прежнее, может остаться).
- `backend/stream/src/student/uc/get-student-inactivity.uc.test.ts` — вероятный повтор порогов 5/7 дней (`inactiveDays`, `needsInactivityNotice`) из `student.ar.test.ts` «порог 5 дней…» (Б-1) — не открывал.

**Сомнения:**
1. `student.ar.test.ts` (177 `it` в одном файле) — 3-я часть вычислений живёт в `StudySessionLog` (`study-session-log.ts`), у которого нет своего теста: `live`, `settledLast`, `returnableUntil`, `stats`, `timeIn`, `tick`, `summary` проверяются только через `StudentAr`. Альтернатива: тест `StudySessionLog` (класс публичный) и в Ar оставить проводку — таблицы «занятий нет / закрыто / таймер истёк» (`completeStep — занятие`), `studyTimeOf`, `sessionStats` уехали бы туда. Цена — перенос ~25 `it` и разбиение файла (предложение разметки § 5 п. 2). Выгода — Ar-тест перестаёт быть тестом двух классов.
2. `StudentAr.isMember` читает `MEMBER_STATUSES` (state): тест «ушедший — участник» — единственная проверка true-ветки; если таблицу участников поменять в `student.state.ts`, поймает только он и ревью. Альтернатива — убрать `isMember` и фильтровать по `MEMBER_STATUSES` у потребителей (`stream-members.dqs`) — выпадает тест.
3. `single-record-reads.test.ts` — тест кода самого теста (`SingleRecordReadScan` лежит в тесте, 6 `it` проверяют сканер) и один тест по `StreamModuleDef.useCases`. Оставлен целиком («Движки и утилиты»), но это кандидат в `arch:check`-правило: сканер перенесётся в `scripts/arch/`, 6 `it` станут его тестами, а сквозной — проверкой. Цена — правка вне домена.
4. `student.errors.test.ts` удалён: правило «в `label` нет сырого статуса (Т10)» было регуляркой по закрытому списку из 14 кодов. Если правило требование — оно должно быть `arch:check` (все `label` проекта), а не ручным списком.
5. `student.policy.test.ts`: `canDecideRequest` проверяется на `requested` записи в прежней версии, теперь — на `active`: правило статус не читает; если появится ветка по статусу, потребуется вернуть.
6. `OUTCOME_TABLE` (3 строки) повторяет `OUTCOME_SIGNS` и `isPassed` — единственная таблица знаков исходов; `moduleSign` ссылается на неё. Если знак поменяется в `OUTCOME_SIGNS`, упадут обе таблицы вместе — намеренно (Б-1 допущен, чтобы не терять `outcomeSigns` по умолчанию).

## Уроки

1. **`streamOpen` с одной строкой `ok`.** Правило через `isInProgress()` проверяет `enrollment`; `active` у него случайно проходит и под `isRunning()`. При сжатии таблицы Б-21 строку надо выбирать по отличию от соседнего правила (`streamRunning`), а не первую (мутация N1/N2).
2. **Таблица `closeOnRecordEnd` — у мутирующих методов (`drop`, `markAbandoned`, `complete`), не у `reinstate`.** Проводка `reinstate` — один `it` с занятием; «закрытые не тронуты» — один раз.
3. **Самописный страж `isInProgress` в пяти методах занятия** (`startSession`, `completeStep`, `endSession`, `continueSession`, `returnSession`) — по одной проводке на метод; таблица статусов стража — `outcomeCategory` («вопросы»). То же правило, что в `wish` (`canInvite`).
4. **Порядок отказов — требование:** тесты «живость раньше повтора / занятие раньше «не выдан»» ловят только перестановку проверок, статусные таблицы — нет (U2, M). Оставлены.
5. **Ожидание из того же прод-кода** (`expected = reference.endSession(at)`) — не тест: ловит только расхождение двух вызовов одного метода; переписано литералом (Б-11).

## Проверки

- `CI=true bun test platform/domain/src/stream/student/` — 266 pass, 0 fail (до: 488 по восьми файлам).
- `bunx biome check --write` → `bunx biome check` по `platform/domain/src/stream/student/*.test.ts` — без ошибок; `bunx tsc --noEmit -p platform/domain` — пусто.
- Мутации прод-кода: по одной, откат копией; «до» — оригиналы тестов (копия `zz-orig.*.test.ts`, удалены), «после» — новые. `git status` каталога — только тесты и этот файл.

| | Мутация | До | После |
|---|---|---|---|
| A | `OUTCOME_TRANSITIONS.advanced = 'notAdvance'` | 3 `it`: «из active с исходом advanced», «not_advanced → advanced», «unfinished → advanced» | 2 `it`: «из active с исходом advanced», «unfinished → advanced» |
| B | `markAbandoned`: `cause` константа `by_mentor` | 3 `it` | 1: «(enrolled, inactivity)» |
| C | `reinstate` без `closeOnRecordEnd` | «открытое занятие (порча данных) закрыто record_closed…» | то же |
| D | `closeOnRecordEnd` без раннего выхода | 34 `it` | 18 `it`, среди них «закрытые занятия не трогает» |
| F | `wantsToContinue` — только `wants_next` | 9 `it` (в том числе удалённые) | 1: «wantsToContinue: advanced, выбор wants_repeat» |
| G | `isGraduate` = `!== 'in_progress'` | 6 `it` | 5 `it`: таблица «вопросы» (`abandoned`, `requested`, `declined`), «wantsToContinue: abandoned не завершена», «из abandoned — STUDENT_NOT_COMPLETED» |
| H | `idleSince`: `Math.max` → `Math.min` | 6 `it` | 2 `it`: «шаг позднее activeSince», «activeSince позднее шага» |
| I | `changeRecord`: `completedAt = at` | 4 строки таблицы «старая запись» | то же |
| K | `noticeInactivity` без `facts` | «ждёт итога» (`noticeInactivity`) | то же |
| L | `approve` без `activeSince` | «requested → active…» | то же |
| M | `completeStep` без проверки живости | 8 `it` | 2 `it`: «запись abandoned не живая…», «живость проверяется раньше повтора…» |
| M2 | `startSession` без проверки живости | 3 `it` | «startSession — STUDENT_STUDY_CLOSED…» |
| N1 | `streamOpen` = `isRunning` | «enrollment (набор или идёт) — ok» | «enrollment (набор) — ok» |
| N2 | `streamRunning` = `isInProgress` | «в статусе enrollment…» | «в наборе (enrollment)…» |
| N3 | `notLeftThisStream`: `!== 'in_progress'` | 4 строки | «запись advanced в этом потоке — ok» |
| N3b | `notFinishedThisStream`: `isPassed()` | 2 строки | «запись с исходом модуля…» (строка `unfinished`) |
| N4 | `notStudyingThisStream` без `belongsToStream` | 2 строки | «живая запись в другом потоке — ok» |
| N5 | `noPendingRequest`: считает и `declined` | «отклонённая заявка в этом потоке — ok» | то же |
| N6 | `attemptsAvailable`: `attempt!.` | «записи попыток нет — ok» | то же |
| N7 | `streamHasSteps` инверсия | 3 `it` | 2 `it` |
| O1 | `mentorOnly` + `isAdmin` | «админ, не ментор — denied» ×2 | то же ×2 |
| O2 | `mentorOrAdmin` без `isAdmin` | «админ, не ментор — allowed» ×2 | то же ×2 |
| O3 | `isSelf` инверсия | 6 `it` | 2 `it` |
| P | схема занятия без `check` | 2 строки | 2 строки |
| Q | `median`: `sort()` без компаратора | «чётное число…» | то же |
| Q2 | `median` чётная = `low` | «чётное число…» | то же |
| R | `summary` считает зачтённые синхронизацией | «закрывает занятие самим студентом…», «число шагов занятия…» | «закрывает занятие самим студентом…» |
| T | `tick`: `findLastIndex` → `findIndex` | 4 `it` | 3 `it`: «таймер 60 минут…», «55 мин, отправлено 0», «пороги считаются от снимка idleMinutes» |
| U | `choosePreference` без `NEXT_NOT_ALLOWED` | 4 `it` | 1 `it`: «not_advanced + wants_next…» |
| U2 | `NEXT_NOT_ALLOWED` раньше `NOT_COMPLETED` | «у незавершённой записи «дальше»…» | то же |
| V | `returnableUntil` для любого `closedBy` | 6 `it` | 3 `it`: «закрыто не таймером (record_closed)», «значимо только последнее занятие», «view: занятие закрыто вручную» |
| W | `stats`: `reconstructed` в базе | «восстановленные…» | то же |
| Y | `drop` через `change` в обход `transition` | 8 `it` | 2 `it`: «из active → abandoned…», «из advanced — STUDENT_NOT_STUDYING» |
| Z (Z2) | `lastActivityAt` по всем шагам | 3 `it` | 2 `it`: «lastActivityAt игнорирует…», «открытое занятие и lastActivityAt не меняет» |
| Z3 | `continueSession` без сброса `notices` | «continueSession сбрасывает notices» | то же |
| Z4 | `canReturn`: `<` вместо `<=` | 4 `it` | 4 `it` |
| Z5 | `keepInGroup` без проверки основания | 2 `it` | «убрана — окончательно: unchanged…» |
| Z6 | `removeFromGroup` без проверки основания | 2 `it` | «повтор «убрать» — unchanged…» |
| Z7 | `creditStep` меняет `currentStepId` | «currentStepId и notices не меняются…» | то же |
| Z8–Z10 | `view` отдаёт `studySessions` / `alumniReview` / `notices` | по 1 `it` | по 1 `it` (те же) |
| Z12 | `reinstate` без `delete draft.abandonDetails` | 4 строки | «из abandoned → active: причина ухода снята…» |

Мёртвых экспортов (Б-13) в каталоге не найдено; прод-код не менялся.
