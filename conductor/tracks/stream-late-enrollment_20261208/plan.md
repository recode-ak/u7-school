# План: зачисление в идущий поток и возврат студента

**Трек:** `stream-late-enrollment_20261208` · [spec](./spec.md)
**Где:** рабочая копия `/home/nur/dev/kalki/u7-school-late-enrollment`, ветка `stream-late-enrollment` (от `main` `ad3edf5ab`). Основную копию `../u7-school`, `main` и `../u7-school-state-for-agents` (трек п. 18) не трогать. Живых данных `data/` в рабочей копии нет — тесты и seed только на `data/fixtures`. `dmg-core` и `dmg-ui` не правятся (если нужно — вопрос Нурболату). Слияние `main` → ветка — по [workflow.md](../../workflow.md) «Трек в отдельной ветке»; `docs/state/` — пересборкой `bun run docs:gen`, не руками.

**Сброс и сжатие (Нурболат, терминал, 2026-12-08):** на границе фаз — автосброс сессии (`herald self /clear --message …`) без вопроса Нурболату; сжатие между задачами — на усмотрение оркестратора, тоже без вопроса. Отменяет вопрос о сбросе из Автопилота, п. 5, и из сообщений прежних сбросов.

## Вход от п. 20а (несколько курсов и школ)

Следующий трек п. 20а заменит правило «одна живая запись» (`notStudyingElsewhere`, D-40). Чтобы он менял одно место, а не три, брифы Ф3–Ф6 обязаны (заготовка `roadmap/multi-enrollment.md` § 0 — в `main` с `90199e09c`, пп. 8–9 — `34b694335`; в ветке появится после слияния):

1. Одобрение и возврат подключают то же правило `StudentRules.rules.notStudyingElsewhere`, а не `SchoolStudentDqs.isStudent()` или `isInProgress()` в Ar, UC или экране.
2. Заявка — не живая запись: `isInProgress()` для неё `false`, второго признака «занят ли человек» не вводить.
3. Всё — по записи: новые UC и экраны берут запись по `studentId` или `streamId` (`getStudentInStream`, `OwnStudentDqs.inStream`), не `getActiveStudent` и не `getStudentByUser`; уведомления и отсчёт бездействия — на записи.
4. Запрет ФР-7 — правило потока (записи этого потока), не «у человека есть запись».
5. Группа для вернувшегося и одобренного — через основание `studying` в `GroupBasesDqs`, без отдельной ветки.
6. Тесты отказа «живая запись в другом потоке» проверяют ошибку правила (`ALREADY_STUDYING`), не текст экрана.
7. Новых текстов «ты уже учишься на другом потоке» не писать, кроме отказа самого правила.
8. Экраны записи (Ф5) — по записи потока: состояния «заявка в этом потоке» и «принят» на `stream-enroll` / `stream-enrolled` — из `getStudentInStream`, не из `getActiveStudent`. `getActiveStudent` не расширять: только прежнее «уже учишься» (`hasLiveEnrollment`).
9. Статусы в наследии (Ф3): в `getActiveStudent`, `getStudentByUser` и `SchoolStudentDqs` — только исключить заявку из живых, ничего не добавлять (п. 20а их удаляет или переписывает).

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 D-DEBT-7 и D-DEBT-12 | Стандарт — меняет поведение прохождения шагов у всех студентов | Sonnet | Sonnet | Opus | Sonnet |
| 2 Слово в идущем потоке | По образцу — расширение правки потока, один круг | Sonnet | Sonnet | Sonnet | Sonnet |
| 3 Заявка: домен и backend | Стандарт — новое доменное поведение, новые статусы, граница допуска | Opus, high | Sonnet, high | Opus | Opus |
| 4 Возврат: домен и backend | Стандарт — новый переход, отсчёт бездействия; образец — Ф3 | Sonnet, high | Sonnet | Opus | Sonnet |
| 5 Заявка: экраны и уведомления | Стандарт — первое уведомление ментору с решением; образец `decide-group-join` | Sonnet | Sonnet | Sonnet | Opus |
| 6 Возврат: экраны и уведомления | По образцу — по Ф5 | Sonnet | Sonnet | Sonnet | Sonnet |
| 7 Аудит и итог | Стандарт для аудита, остальное — оркестратор | Sonnet | — | Sonnet / оркестратор | Opus (ревью трека) |

Ф1 и Ф2 малые — можно одной сессией ([token-economy.md](../../../process/token-economy.md) § 1).

## Фаза 1: D-DEBT-7 и D-DEBT-12 — прохождение шагов и «Что дальше?» [checkpoint: d3ab738]

- [x] Task: Базовая линия — `bun run check` и `CI=true bun test` в рабочей копии; числа — в `summary.md` 8e8f1b9
- [x] Task: Бриф — `dmg-tech-lead` e65b16c ([бриф](./slices/step-progress.md); DCS + `StreamAr.stepsAfter`, `issueTail` выводит застрявших; `nextModule` — в `next-choice-reads.ts`)
    - [x] где искать «ближайший незавершённый шаг»: `StepCompletionDcs` (порядок снимка из `StreamAr`) или метод `StreamAr`; все дальнейшие пройдены — `finished`
    - [x] `nextModule` в `frontend/streams/logic/src/choose-next/stream-next.scode.ts`: ветка `ok(undefined)`
    - [x] тесты, закрепляющие поведение: `student.ar.test.ts` (`completeStep`), `step-completion.dcs.test.ts`, `stream-next.scode.test.ts`
- [x] Task: Red — `dmg-test-designer`: «пройденный шаг впереди» (Ar и DCS; после `creditStep` нет `STEP_NOT_CURRENT`), «все дальнейшие пройдены → finished», `nextModule` при `ok(undefined)` — не «последний»; запустить, убедиться, что падают b04c905
- [x] Task: Green — `dmg-domain-author` (Opus): `StepCompletionDcs` / `StudentAr.completeStep`; правка `stream-next.scode.ts`; `bun run scripts/agent-gate.ts`, `bun run check` b04c905
- [x] Task: Живые записи — `dmg-data-keeper`: записи с `completedAhead` и текущим шагом позади; миграция не ожидается (по коду совместимо; сервер, только чтение — все случаи 0; миграция не нужна)
- [x] Task: Ревью — `dmg-reviewer`; правки (0 error, 0 major; 2 minor — оставлены с причиной в брифе; уровень `lesson` при зачтённом последнем шаге урока — хвост)
- [x] Task: Conductor - User Manual Verification 'D-DEBT-7 и D-DEBT-12 — прохождение шагов и «Что дальше?»' (Protocol in workflow.md) d3ab738

**Приёмка Ф1:** тест «пройденный шаг впереди» красный до правки и зелёный после; после зачёта синхронизацией студент отмечает шаг без `STEP_NOT_CURRENT` и переходит на ближайший незавершённый; тест `nextModule` при `ok(undefined)` — модуль не «последний»; `bun run check` зелёный. Закрывает критерии spec 9, 10.

## Фаза 2: кодовое слово в идущем потоке [checkpoint: 11da9b9]

- [x] Task: Бриф — `dmg-tech-lead`: разделить замок `ENROLLMENT_FIELDS` (`stream.ar.ts`): `enrollmentKey` правится в наборе и идущем потоке, `startDate` заперта после запуска; текст `ENROLLMENT_FIELDS_LOCKED` — о дате; `completed` / `archived` — отказ; экран и логика `stream-edit` 2337dca ([бриф](./slices/stream-key-active.md); слово в `completed` — новая `ENROLLMENT_KEY_CLOSED`; `canEditEnrollment` = «слово правится», контракт не растёт; две формы «Дата старта» и «Кодовое слово»)
- [x] Task: Red — `dmg-test-designer`: смена и удаление слова в `active` (Ar, UC `editStream`), сброс счёта попыток, `startDate` в `active` — отказ, `archived` — `ARCHIVED_READONLY`; `stream-edit.scode` в идущем потоке; запустить — падают 142ea12 (27 red; коммит вместе с Green)
- [x] Task: Green — `dmg-domain-author` (Sonnet) — `stream.ar.ts`, `stream.errors.ts`; `dmg-ui-author` — `stream-edit.screen.ts`, `stream-edit.scode.ts`, снимок; гейт, `bun run check` 142ea12 (6443 pass / 0 fail)
- [x] Task: Ревью — `dmg-reviewer`; правки 31031ae (0 error, 0 major; 7 minor — исправлены)
- [x] Task: Conductor - User Manual Verification 'Кодовое слово в идущем потоке' (Protocol in workflow.md) 11da9b9

**Приёмка Ф2:** слово меняется и убирается в идущем потоке (тесты Ar и UC); дата старта в идущем потоке — отказ с текстом о дате; смена слова сбрасывает счёт неверных попыток; снимок экрана правки идущего потока; `bun run check` зелёный. Закрывает критерий 3, часть 7.

## Фаза 3: заявка в идущий поток — домен и backend [checkpoint: a534957]

- [x] Task: Бриф — `dmg-tech-lead` (Opus, high) ([бриф](./slices/stream-request.md); `MEMBER_STATUSES` + `requested`/`declined`, `isRequested`/`isMember`, `activeSince`; UC `approveEnrollmentRequest`/`declineEnrollmentRequest`/`listEnrollmentRequests`; `fulfillWish` += `requestApproved`; материалы — только участник) edc1f58
    - [x] статусы «заявка» и «отклонена» в `STUDENT_STATUSES`; признак записи (не живая, не завершённая); `outcomeCategory` и `OutcomeCategoryVo`
    - [x] читатели статуса — каждый с решением: `SchoolStudentDqs`, `GroupBasesDqs`, `StreamMembersDqs` и `studentsSettled`, `stream-content-sync.dcs.ts`, `student-progress.dqs.ts`, `stream-progress.dqs.ts`, `student-fate.dqs.ts` (peer-review), `student.json-repo.ts` (sweep), `get-active-student.uc.ts`, `get-student-by-user.uc.ts`, `Record<StudentStatus,…>` во `frontend/app/src/study-record-states.ts`, `frontend/learning/logic/src/my-study/study-record-marks.ts`, `streams-world.test-kit.ts`, `student-outcome-standing.ts`
    - [x] `enrollStudent`: правило «набор или идёт» вместо `streamEnrolling`; исход `requested`; правила «заявка уже подана», «нет записи `abandoned` в этом потоке» (ФР-7) — до сверки слова; событие заявки отдельно от `enrolled`
    - [x] UC `approveRequest` / `declineRequest`, Policy `mentorOrAdmin`, поле «активен с», события решения
    - [x] тесты, закрепляющие состав (перечни ошибок, событий, UC) — grep по `*.test.ts`
    - [x] сверка с разделом «Вход от п. 20а» — каждый пункт с местом в коде
- [x] Task: Red — `dmg-test-designer` (high): сценарии критериев 1, 2, 5 spec, «заявка не мешает записи в другой поток», «поток с заявкой не завершить», допуск; запустить — падают 323e80b (коммит вместе с Green)
- [x] Task: Green — `dmg-domain-author` (Opus): состояние, правила, Ar, UC, события, ошибки, читатели статуса 323e80b
- [x] Task: Green — `dmg-api-author`: backend (`student.json-repo.ts`, сборка модуля); гейт, `bun run check` 323e80b (6647 pass / 0 fail; три UC `visible: false` до Ф5 — UI-11)
- [x] Task: Живые записи — `dmg-data-keeper`: новые статусы и поле, старые `abandoned` без `abandonDetails`, повторные записи выбывших в одном потоке в данных; миграция не ожидается — иначе протокол опасной задачи (сервер, только чтение: 104 записи, все случаи 0; миграция не нужна; риск отката после первой заявки — в итог)
- [x] Task: Безопасность — `dmg-security-auditor`: допуск решения по заявке, подача без обхода попыток и блокировки, гонка одобрения с записью в другой поток (0 error; major: выпускник и свой поток → `FINISHED_THIS_STREAM`; «заявка по кругу» → Нурболат: A, защита словом; minor: approve в `completed` → `streamOpen`) ec1e6ad
- [x] Task: Ревью — `dmg-reviewer` (Opus); правки ec1e6ad (0 error; 4 major TST-08/09 — дубли удалены; minor — `requests()` в DQS, `fetch`; причина отказа — дополнение Нурболата; долг C-DEBT-76)
- [x] Task: Conductor - User Manual Verification 'Заявка в идущий поток — домен и backend' (Protocol in workflow.md) a534957

**Приёмка Ф3:** слово в идущем потоке → «заявка» без шагов; в `completed` / `archived` — отказ; «Принять» → `active` с первым шагом, бездействие от одобрения; «Отклонить» → «отклонена», повторная заявка — новой записью; одобрение при живой записи в другом потоке, повторная заявка при ждущей, повторное слово выбывшего, не ментор и не админ — отказы; заявка не даёт основания в группе и не мешает записи в другой поток; поток с ждущей заявкой не завершить; отчёты data-keeper и security без `error`; `bun run check` зелёный. Закрывает критерии 1, 2, 5.

## Фаза 4: возврат выбывшего — домен и backend [checkpoint: e0b6c6513]

- [x] Task: Бриф — `dmg-tech-lead` (Sonnet, high) 927a68d ([бриф](./slices/student-return.md); `reinstate`/`reinstateStudent`/`reinstated`, правило `streamRunning` («поток идёт» = `active`), DCS `StudentReinstatementDcs` — текущий шаг вне снимка, `idleSince` для `inactiveDays` и `roster`, занятие до `activeSince` не возвращается), со сверкой «Вход от п. 20а»: переход `abandoned → active` (условия — поток идёт, нет живой записи в другом потоке), UC возврата с `mentorOrAdmin`, событие «студент возвращён», снятие `abandonDetails`, сброс `notices`, «активен с» и `inactiveDays`, закрытое занятие не возобновляется
- [x] Task: Red — `dmg-test-designer`: критерий 4 spec, sweep не снимает вернувшегося; запустить — падают ea72066 (~50 red; коммит вместе с Green)
- [x] Task: Green — `dmg-domain-author` (Opus); `dmg-api-author` — backend; гейт, `bun run check` ea72066 (6704 pass / 0 fail; `reinstateStudent` `visible: false` до Ф6)
- [x] Task: Живые записи — `dmg-data-keeper`; безопасность — `dmg-security-auditor` (допуск возврата) (сервер, только чтение: формат не меняется, миграция не нужна; возвращаема 1 запись, у неё есть кампания отзывов — О-1; шагов «позади» 0 — долг О-2 не нужен; security — 0 error/major, minor oplog взят)
- [x] Task: Ревью — `dmg-reviewer`; правки 4fa0490e1 (0 error, 0 major; 7 minor TST-08/05, CODE-04 — взяты, дубли удалены; 6693 pass / 0 fail)
- [x] Task: Кампания отзывов вернувшегося (`peer-review`, решение Нурболата `q_r6wbywv6g5`: B) — дополнение брифа `dmg-tech-lead`, Red, Green, ревью: вернувшийся и завершивший поток получает окно отзывов «завершил» (сейчас `ReviewCampaignRules.unique` — одна кампания на пару поток+студент) fd11b73, ca3f525, 2746ed7e5 (окно «ушёл» закрывается при возврате — решение Нурболата в терминале; ключ по виду судьбы; данные: миграция не нужна; ревью и security — 0 error/major; 6728 pass / 0 fail)
- [x] Task: Conductor - User Manual Verification 'Возврат выбывшего — домен и backend' (Protocol in workflow.md) e0b6c6513

**Приёмка Ф4:** возврат `abandoned → active` с прежними шагами и текущим шагом; бездействие от возврата (тест `inactiveDays` и sweep); отказы — поток не идёт, есть живая запись в другом потоке, не ментор и не админ; закрытое занятие не возобновляется; `bun run check` зелёный. Закрывает критерий 4.

## Фаза 5: заявка — экраны и уведомления [checkpoint: 4e7a2f9af]

- [x] Task: Бриф — `dmg-tech-lead`, со сверкой «Вход от п. 20а» (п. 8) d7f39b2 ([бриф](./slices/stream-request-ui.md); признак `acceptsEntry` в `getStream`; приглашение на поток и хаб «Моя учёба» — в границе; «Отклонить» — экран с причиной, в уведомлении только «✅ Принять»; 4 уведомления через `NotificationDef`): UC `approveEnrollmentRequest`, `declineEnrollmentRequest`, `listEnrollmentRequests` из Ф3 включить `visible: true` вместе с экранами (UI-11): экраны `stream-enroll`, `stream-enrolled` (заявка в идущий поток; состояния — из записи потока), заявки на «Студентах потока» и экран решения (образец `decide-group-join`), уведомления ментору (запись в наборе, заявка), студенту (одобрение со ссылкой в группу, отказ — с причиной ментора); на экране решения «Отклонить» — форма с обязательной причиной; получатели — менторы потока; действия в уведомлении — по контракту `dmg-ui`, иначе ссылка на экран решения
- [x] Task: Red — `dmg-test-designer`: логика экранов и уведомлений, снимки; запустить — падают 4ec76bf (104 red + 9 «нет модуля»; коммит вместе с Green)
- [x] Task: Green — `dmg-ui-author`; гейт, `bun run check` 4ec76bf (`dmg-api-author` — `acceptsEntry` в `getStream`; 6933 pass / 0 fail; ник ментора строкой — дополнение Нурболата)
- [x] Task: Ревью — `dmg-reviewer` (Opus); правки 627c3f9f4 (0 blocker; 6 major TST-08/09 и ~20 minor — взяты; безопасность — 0 error/major; 6900 pass / 0 fail)
- [x] Task: Conductor - User Manual Verification 'Заявка — экраны и уведомления' (Protocol in workflow.md) 4e7a2f9af

**Приёмка Ф5:** в идущем потоке экран ввода слова не показывает «набор закрыт», после слова — «Заявка отправлена ментору»; ментор получает уведомление о записи в наборе и о заявке, решает с экрана; студент получает одобрение (со ссылкой в группу) или отказ; в наборе — «Запись прошла», как раньше; снимки; `bun run check` зелёный. Закрывает критерии 6, 7 по заявке.

## Фаза 6: возврат — экраны и уведомления [checkpoint: e88a6100b]

- [x] Task: Бриф — `dmg-tech-lead`: «↩️ Вернуть в поток» у выбывшего на «Студентах потока» с подтверждением, уведомление студенту «Ментор вернул тебя…» с шагом N из M и ссылкой в группу 3c5961c ([бриф](./slices/student-return-ui.md); `canReinstate` в `getStream`, «выбывший» = `state === 'left'`, уведомление `studentReinstated` — «пройдено N из M шагов» из `progress.module` (ФР-6 поправлена), ссылка на `streamEnrolled`; хвосты: текст `ALREADY_STUDYING` для ментора, заголовок `streamEnrolled`)
- [x] Task: Red — `dmg-test-designer`; запустить — падают (25 red + 2 «нет модуля» + preview; коммит вместе с Green)
- [x] Task: Green — `dmg-ui-author`; гейт, `bun run check` 1e06292 (`dmg-api-author` — `canReinstate`, `visible: true`; эскалация: 2 теста ждали `moved` на тот же адрес — `dmg-ui` даёт `stay`, тесты поправлены; 6953 pass / 0 fail)
- [x] Task: Ревью — `dmg-reviewer`; правки e1ffdb6 (0 error, 0 major; minor TST-08, CODE-04 — взяты; безопасность — 0 error/major; 6951 pass / 0 fail)
- [x] Task: Conductor - User Manual Verification 'Возврат — экраны и уведомления' (Protocol in workflow.md) e88a6100b

**Приёмка Ф6:** кнопка возврата только у выбывшего и только при идущем потоке, с подтверждением; студент получает уведомление со своим шагом и ссылкой в группу; снимки; `bun run check` зелёный. Закрывает критерии 6, 7 по возврату.

## Фаза 7: аудит уведомлений ментора и итог [checkpoint: итог трека]

- [x] Task: Аудит — `dmg-tech-lead`: уведомления ментора по жизни записи (запись, заявка, уход сам, снятие за бездействие, возврат, итог) — что было, что добавлено; мелкий пробел — закрыть задачей здесь, крупный — вопрос Нурболату или долг
    - [x] итог: мелких пробелов нет; вопрос `q_14y49usfv6` — Нурболат: админа из решения заявки и возврата исключить; окно «ушёл» — как есть (написанный отзыв остаётся, иначе кампания закрыта)
- [x] Task: Срез `mentor-only-decisions` ([бриф](./slices/mentor-only-decisions.md)) — Red `dmg-test-designer`; Green `dmg-domain-author` (домен + строка backend), `dmg-ui-author` (экран, test-kit'ы); гейт, `check`; ревью `dmg-reviewer` + `dmg-security-auditor` (допуск UC) eece5cd
- [x] Task: Долг: снять D-DEBT-4, D-DEBT-7, D-DEBT-12 из `roadmap/debt/product.md`; заготовку `roadmap/stream-late-enrollment.md` удалить (ссылки на неё — в `queue.md`, долге, `multi-enrollment.md` — снять или перевести на архив трека); трек в `tracks.md` — `[x]` d970ef5
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж по workflow; `docs:gen` без diff (6954 / 0)
- [x] Task: Итог — `summary.md` (аудит — критерий 8; удалённые тесты — строки «что защищал → где покрыто»), хвосты приёмки → `summary-tails.md`, архив по workflow 09abc72
- [x] Task: Conductor - User Manual Verification 'Аудит уведомлений ментора и итог' (Protocol in workflow.md) 

**Приёмка Ф7:** аудит в `summary.md`; записи долга сняты; финальный гейт без регрессов; ручной правки состояния для этих случаев больше нет. Закрывает критерии 8, 11.

## Покрытие spec

1, 2, 5 → Ф3; 3 → Ф2; 4 → Ф4; 6 → Ф5, Ф6; 7 → Ф2, Ф5, Ф6; 8 → Ф7; 9, 10 → Ф1; 11 → Ф7.

## Порядок и риски

- Ф1 первой: правит `completeStep`, который трогают Ф3 и Ф4. Ф2 независима (агрегат потока). Ф3 → Ф4 (поле «активен с»). Ф5 после Ф3, Ф6 после Ф4; Ф5 и Ф6 последовательно (общий экран «Студенты потока»).
- Читателей статуса много (Ф3): пропуск одного — заявка станет «живой» или «завершённой» не там; бриф перечисляет каждого с решением.
- Параллельный трек п. 18 правит `docs/state/` — при слиянии пересборка.
- Живые данные — `dmg-data-keeper` в Ф1, Ф3, Ф4; миграция — только по протоколу опасной задачи.
