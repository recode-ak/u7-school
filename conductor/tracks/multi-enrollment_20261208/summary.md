# Итог трека `multi-enrollment_20261208`

**Назначение:** итог трека «Несколько курсов одновременно»: базовая линия, сделанное по фазам, удалённые тесты, решения и отклонения. Заполняется по ходу трека.

## Базовая линия (2026-12-09, `93a2870`, ветка `multi-enrollment`)

- `bun run check` — зелёный.
- `CI=true bun test` — **7060 pass / 0 fail**, 555 файлов, 377 снимков; e2e генератора — 5 pass.
- Подготовка свежей рабочей копии (без неё `check` красный): `bun run graph` (`.dmg/graph.json` в `.gitignore`, иначе 4 нарушения `docs:links`) и `bun run seed:fixtures` (`data/fixtures/` не в git, иначе падают 5 тестов `DataDirAudit`).

## Удалённые тесты

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| `student.rules.test.ts`: «только запись в статусе %s — ok» (6 статусов) (Ф1) | неживые записи не мешали правилу «одна живая» | правила нет; статусы этого потока — свои describe (`notLeftThisStream`, `notFinishedThisStream`, `noPendingRequest`, `notStudyingThisStream`) |
| `student.rules.test.ts`: «живая запись %s — ALREADY_STUDYING» (Ф1) | одна живая запись на платформу | поведение отменено ФР-1 |
| `student.rules.test.ts`: «живая в этом же потоке — отказ» (Ф1) | повтор в тот же поток | перенесён в describe `notStudyingThisStream` |
| `school-student.dqs.test.ts`: три теста `liveRecord` (Ф1) | выбор единственной живой записи | метод удалён (ФР-2); переписаны на `live`/`isStudent`/`liveIn`/`isStudentOf` |
| `enroll-student.uc.test.ts`: «заявка в потоке A не мешает записи в поток B» (Ф1) | заявка — не живая запись для «одна живая» | правила нет; сильнее — B1a (живая запись в другом потоке → `enrolled`) |
| `reinstate-student.uc.test.ts`: «заявка в другом потоке живой записью не считается» (Ф1) | то же для возврата | правила нет; B3 (живая в другом потоке — возврат проходит) |
| `reinstate-student.uc.test.ts`: «поток не идёт раньше, чем чужая живая запись: RETURN_CLOSED» (Ф1) | порядок двух правил | второго правила нет; `RETURN_CLOSED` — `it.each` по статусам потока |
| `approve-enrollment-request.uc.test.ts`, `reinstate-student.uc.test.ts`: «живая запись в другом потоке — ALREADY_STUDYING» (Ф1) | отказ по «одна живая» | переписаны в B2, B3 (ok) — приёмка 2 |
| `group-exclusions.dqs.test.ts`: «снова учится (другая живая запись)» (Ф1) | нет исключения при другой живой записи | переписан в C2a с двумя потоками (приёмка 4) |
| `enrollment-request.scode.test.ts`, `stream-students.scode.test.ts`, `stream-enroll.scode.test.ts`: строки `ALREADY_STUDYING` в `test.each` «отказ правила не перехвачен» (Ф1) | показ кода `ALREADY_STUDYING` на экранах одобрения, возврата и записи | недостижимо: UC больше не объявляют ошибку (ФР-1); экраны с ней удаляются в Ф2; остальные коды в тех же `test.each` |
| `student.errors.test.ts`: «STUDYING_THIS_STREAM: код, conflict, текст» (Ф1, ревью) | константа ошибки | тавтология (TST-09); строка в `for` «без сырого статуса», `kind` — тесты UC |
| `school-student.dqs.test.ts`: `it.each` по 6 неживым и 2 живым статусам (Ф1, ревью) | классификация статусов в DQS | повтор `StudentAr.isInProgress` (`student.ar.test.ts`); выбор DQS — тесты с `REC_A1`, `REC_A2` |
| `enroll-student.uc.test.ts`: «живая запись в этом потоке — STUDYING_THIS_STREAM (conflict)» (Ф1, ревью) | отказ повтора в тот же поток | R1 в `student.rules.test.ts` и тест порядка правил в том же файле |
| `session-switch.dcs.test.ts`: (d) второй статус отказа цели; проверки `closedBy` и событий в (a), (b); `start-session.uc.test.ts` B5 — payload `sessionClosed` и `closedBy` (Ф1, ревью) | закрытие занятия в другой записи | одна ветка DCS — первый случай (d); что закрыл Ar — R3 (`endSessionOnSwitch` в `student.ar.test.ts`) |
| `stream-card.scode.test.ts`: «ответ без потока» (Ф2) | данные при пустом поле `stream` ответа `getActiveStudent` | UC удалён; запись зрителя — из `getStudentInStream` (K1–K3) |
| `stream-enroll.scode.test.ts`: `ALREADY_STUDYING` в `blockReason`; два «закрытый важнее живой» (одно из них — «закрытый поток важнее живой записи — причина как у карточки») (Ф2) | отказ «ты уже учишься» и его порядок с закрытым входом | поведение отменено ФР-4; порядок «вход закрыт → запись этого потока» — оставшиеся тесты `blockReason` |
| `stream-enroll.scode.test.ts`: дубль порядка `LEFT_THIS_STREAM` (Ф2) | выбывший из потока при живой записи в другом | E2 — один тест `LEFT_THIS_STREAM` |
| `stream-enroll.view.test.ts`: две строки `test.each` с `hasLiveEnrollment` (Ф2) | подсказка про слово скрыта при живой записи | поле удалено; условия вида держат тесты «слово спрашивается», «подать нельзя — слова нет» |
| `stream-program.scode.test.ts`: «запись читается по потоку…: getActiveStudent не зовётся» (Ф2) | экран программы не читает единственную запись | UC удалён; чтение по потоку — тест «студент другого потока»; возврат UC ловит `single-record-reads.test.ts` |
| `get-active-student.uc.test.ts` (5 тестов, 7 случаев) и `get-student-by-user.uc.test.ts` (6) целиком (Ф2) | выбор единственной записи по `userId`, право чтения по `userId` | UC отменены ФР-4; запись потока и «чужая недоступна» — `get-student-in-stream.uc.test.ts:81`, выбор записи потока — `own-student.dqs.test.ts`; возврат такого UC — `single-record-reads.test.ts` |
| `student.policy.test.ts`: describe `canReadActive` (5) (Ф2) | право читать живую запись по `userId` | правило удалено вместе с потребителями |

## Пилот ролей

## Решения без ответа Нурболата

Тактические решения оркестратора, Нурболату не выносились; переиграть — одна правка.

| Вопрос | Варианты | Выбрано и почему | Как переиграть |
|---|---|---|---|
| Повторная запись в тот же поток после снятия `notStudyingElsewhere` (Ф1) | новое правило · разрешить | новое правило `notStudyingThisStream` (`STUDENT_STUDYING_THIS_STREAM`): spec запрещает повтор в тот же поток | — |
| «Вернуть занятие» при открытом занятии в другом потоке (Ф1) | закрыть другое · не трогать | закрыть, как «Начать занятие»: иначе два открытых занятия (ФР-8) | убрать автосмену из `returnSession` |
| Уход из группы при нескольких живых записях (Ф1) | отметить все записи школы · одну | все: потребитель `leftGroup` пишет ментору потока — ментор каждого потока узнаёт; организатор получает по сообщению на поток | отмечать одну запись в `accept-group-leave` |
