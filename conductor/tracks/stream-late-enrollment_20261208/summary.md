# Итог трека `stream-late-enrollment_20261208`

**Назначение:** итог трека «Зачисление в идущий поток и возврат студента» — базовая линия, сделанное по фазам, решения и отклонения. Заполняется по ходу трека.

## Базовая линия (2026-12-08, `0d5b6715b`)

- `CI=true bun run check` — зелёный.
- `bun test` — **6409 pass / 0 fail**, 529 файлов; e2e генератора — 5 pass.
- Подготовка свежей рабочей копии (без неё `check` красный): `bun run graph` — `.dmg/graph.json` в `.gitignore`, без него `docs:links` даёт 4 нарушения; `bun run seed:fixtures` — `data/fixtures/` не в git, без него падают 5 тестов `DataDirAudit`.

## Удалённые тесты

| Тест | Что защищал | Где покрыто / почему не нужен |
|---|---|---|
| `stream.ar.test.ts`: «отказ правки (слово после старта) момент не ставит» (Ф2) | слово в `active` отклоняется и не сбрасывает счёт попыток | поведение отменено (ФР-1б); «active: смена/снятие слова ставит момент», «completed: отказ по слову момент не ставит» |
| `stream.ar.test.ts`, `edit-stream.uc.test.ts`: строки «слово / очистка → `ENROLLMENT_FIELDS_LOCKED`» в `active`, `completed` (Ф2) | слово заперто после старта | поведение отменено; блоки `active` (слово правится) и `completed` (`ENROLLMENT_KEY_CLOSED`) |
| `stream-edit.scode.test.ts`: тесты формы `editEnrollment` (Ф2) | форма «✏️ Набор» | форма заменена; те же сценарии — на `editStart` и `editKey` |
| `stream-edit.scode.test.ts`: «идёт набор: формы … доступны (isEnrolling в данных)» (Ф2, ревью) | обе формы доступны в наборе | дубль «набор, право есть: все формы доступны» |
| `stream-edit.scode.test.ts`: `'editEnrollment' in actions === false` (Ф2, ревью) | отменённое имя формы | тест несуществующего поведения; подписи `editStart`/`editKey` проверяются рядом |
| `student.rules.test.ts`: блок `streamEnrolling` (Ф3) | `active` → `ENROLLMENT_CLOSED` | поведение отменено ФР-1; блок `streamOpen` (`enrollment`/`active` ok, `completed`/`archived` отказ) |
| `enroll-student.uc.test.ts`: «поток не в наборе», «закрытый набор раньше слова», «блокировка: `active` + слово → закрыт» (Ф3) | отказ в `active` | переписаны на `completed`/`archived`, затем (ревью) сведены в тест порядка правил и матрицу `streamOpen` |
| `study-record-marks.test.ts`: «таблица покрывает шесть статусов» (Ф3) | полнота таблицы подписей | переписан на «все статусы» |
| `enroll-student.uc.test.ts`: тесты сценариев идущего потока — выход `requested` (повтор хелпера), третье неверное слово, «в наборе — `enrolled`», живая запись, ментор, нет шагов, допуск, блокировка, выбывший (набор/идущий, без деталей, из другого потока), повторная заявка после отказа, `it.each` по двум статусам потока (Ф3, ревью) | правила зачисления в идущем потоке | тест порядка правил (идущий поток, все отказы по кодам), матрицы правил в `student.rules.test.ts`, «после отклонения — новая запись» в `decline-enrollment-request.uc.test.ts` (TST-08) |
| `stream.module.student.test.ts`: порядок `rules`/`policy`/`emits`/`errors` трёх Def, `safeParse` выхода `getStreamMembers` (Ф3, ревью) | состав Def | зеркала Def (TST-09); порядок — тест порядка UC; `errors`/`emits` — `arch:check`; выход — тесты `memberFacts`/`roster` |
| `fulfill-wish.er.test.ts`: четыре теста `requestApproved` (Ф3, ревью) | закрытие желания при одобрении | тот же путь кода, что `enrolled`; оставлены «из шины» и сценарий сборки «заявка → одобрение → желание `fulfilled`» |
| `student.state.test.ts`: «перечни статусов» (Ф3, ревью) | состав `MEMBER_STATUSES`/`STUDENT_STATUSES` | тавтология; схема — таблица разбора, смысл — тест `isMember` |
| `student.errors.test.ts`: литералы `label`/`description` новых ошибок и `ENROLLMENT_CLOSED` (Ф3, ревью) | тексты | тавтология (TST-09); `kind` — тесты UC и правил; «нет сырого статуса» оставлен |
| approve/decline: `it.each` «не ждущая заявка», «другой поток не мешает», «поток с заявкой не завершить»; `get-stream-step`: заявка/отклонённая → отказ; `own-student.dqs` :74, :86; `stream-members.dqs` «только заявки»; `get-student-by-user` :75; `get-active-student` :75; `group-bases.dqs` :82; `student.rules` :128, :285; `list-enrollment-requests` «заявок нет» с подменой фейка (Ф3, ревью) | дубли | матрица Ar `NOT_PENDING`, правила `notStudyingElsewhere`/`notLeftThisStream`, `stream.rules.test.ts`, `get-stream-lesson-steps`, «самая новая по `enrolledAt`», `memberFacts`/`roster`, `it.each` по статусам, `StreamMembersDqs.requests` «пусто» |
| `student-reinstatement.dcs.test.ts`: «событие reinstated — единственное», «не abandoned → NOT_ABANDONED»; `reinstate-student.uc.test.ts`: `it.each` пяти статусов → `NOT_ABANDONED` (оставлены «повтор» и `requested`), `it.each` трёх причин ухода; `stream-members.dqs.test.ts`: «без activeSince — давний шаг даёт critical», «вернувшийся: шаг 30 суток назад» слит с «медиана» (Ф4, ревью) | дубли | Ar `StudentAr.reinstate` (событие, матрица `NOT_ABANDONED`, `CAUSES`), «больше 7 суток — critical», тест медианы `roster` (TST-08) |
| `close-left-campaign.er.test.ts`: «never_started — тоже вид ушёл», «окно закрывается ровно сейчас», «событий не публикует» (слит); `review-campaign.ar.test.ts`: «окно уже закрыто (за границей)»; `review-campaign.rules.test.ts`: второй `expectErr` (`completed_not_passed` при `completed_passed`) (Ф4 peer-review, ревью) | дубли | Ar `it.each` по исходам → `fateKind()`, Ar «ровно на границе» и «повторное закрытие», первый тест ER (`published` пуст), `expectErr` `never_started` при `dropped` (TST-08) |
| `get-stream.uc.test.ts` (домен, файл), `get-stream.flags.uc.test.ts` «совпадает с вопросом Ar»; `student-enrolled`/`enrollment-requested.ncode.test.ts` «нет профиля», «отказ чтения»; describe «манифест» в четырёх `*.ncode.test.ts`; `enrollment-request.scode.test.ts` пределы причины 500/501/пробелы и подписи действий литералами Def; `stream-enroll.scode.test.ts` «после заявки — ждущая заявка», «неверное слово в идущем», «ментор — данные, а не действие», 4 случая `it.each` «mentor в данных»; `stream-card.scode.test.ts` «идёт, учится в другом», «идёт, ментор»; `stream-enrolled.scode.test.ts` «active: Моя учёба»; `stream-students.scode.test.ts` `it.each` «не-ментор»; два `not.toMatchObject` в `study-hub.scode.test.ts` (Ф5, ревью) | дубли и тавтологии | флаговая матрица `get-stream.flags.uc.test.ts`; `stream-student-card.test.ts`; `arch:check`, граф и снимки (TST-09); тест UC `decline-enrollment-request`; ветка `REQUEST_PENDING` (`withRecord('requested')`), `wrong_key` в наборе; остальные тесты карточки по ролям; тест «не-ментор: заявки не читаются вовсе» (TST-08) |

## Фаза 2 — кодовое слово в идущем потоке

Замок по полю: дата старта — только в наборе, слово — в наборе и в идущем потоке; в `completed` — новая `ENROLLMENT_KEY_CLOSED`, текст `ENROLLMENT_FIELDS_LOCKED` — только о дате. `canEditEnrollment` теперь «слово правится» — форма вывода `getStream` не меняется. Экран `streamEdit`: «✏️ Дата старта» и «✏️ Кодовое слово» вместо «✏️ Набор» (решение оркестратора: без дубля поля слова в двух формах). `check` — 6442 pass / 0 fail. Для Ф3: снятие слова в `active` безопасно, пока `enrollStudent` отказывает в идущем потоке; Ф3 меняет это правило — вход без слова станет заявкой (ФР-1).

## Фаза 3 — заявка в идущий поток (домен и backend)

Вход в идущий поток — заявка: статусы `requested` и `declined` (не участники; `MEMBER_STATUSES` — прежние 6), `activeSince` — бездействие от одобрения. Правила записи: `streamOpen` → ментор → `notLeftThisStream` (ФР-7) → `notFinishedThisStream` → `noPendingRequest` → попытки → живая запись → допуск → шаги → слово. UC `approveEnrollmentRequest` (правила `streamOpen`, `notStudyingElsewhere`, `streamHasSteps`), `declineEnrollmentRequest` (обязательная причина ≤ 500 — дополнение Нурболата, `declineReason`, `requestDeclined.reason`), `listEnrollmentRequests` — `visible: false` до экранов Ф5 (UI-11). Состав потока, прогресс и материалы — только участники; поток с ждущей заявкой не завершить. `fulfillWish` слушает и `requestApproved`. `CI=true bun test` — 6614 pass / 0 fail.

**Решения без ответа (оркестратор):** О-1 желание закрывается по `requestApproved` (не публиковать `enrolled` при одобрении); О-2 переиграно аудитом — выпускник не подаёт заявку в свой поток (`FINISHED_THIS_STREAM`), иначе терял доступ к материалам; О-3 запрос заявок — в Ф3; О-4 материалы — только участник; UI-11 — три UC `visible: false` до Ф5; две фабрики `enroll`/`request` — долг C-DEBT-76. Переиграть — правкой брифа Ф5 или отдельной задачей.

**Решения Нурболата:** завершение потока при ждущих заявках — оставить (защита словом; `q_arwh6g7two`); причина отказа обязательна и приходит заявителю.

**Риски:** гонка «одобрение ↔ запись в другой поток» без защиты (как у двух записей; п. 20а снимает «одна живая запись»); «заявка по кругу» у потока без слова мешает завершить поток — обход: ментор задаёт слово. **Выкатка:** после первой `requested`/`declined` в `students.json` предыдущий релиз не читает студентов (`v.parse`) — перед выкаткой `bun run backup`, откат после первой заявки — только с ручной правкой таких записей.

**Для Ф4:** правило возврата — `notStudyingElsewhere` (п. 1 входа 20а); `activeSince` при возврате; текст `LEFT_THIS_STREAM` обещает возврат через ментора — Ф4 его даёт. **Для Ф5:** включить `visible: true` трём UC; форма отказа с причиной; `StudentView.outcome.category` для заявки; мост `study-record-states` (`requested → waiting`, `declined → left`) пересмотреть.


## Фаза 4 — возврат выбывшего (домен и backend)

UC `reinstateStudent` (ментор потока или админ, `visible: false` до Ф6): `abandoned → active` с прежними шагами и текущим шагом, `abandonDetails` снимается, `notices = []`, `activeSince` — момент возврата; правила `streamRunning` («поток идёт» = `active`, ошибка `RETURN_CLOSED`) и `notStudyingElsewhere` (п. 1 входа 20а); повтор — `NOT_ABANDONED`. DCS `StudentReinstatementDcs`: текущий шаг выпал из программы, пока студент был вне потока, — продолжает с первого незавершённого. Бездействие — от `idleSince()` (позднее из последней активности и `activeSince`): `inactiveDays`, Job предупреждений и «отставание» в `roster`. Занятие, закончившееся до возврата, не возвращается (`StudySessionLog`). Событие `reinstated` — потребитель в Ф4 только `peer-review`.

**Срез peer-review (решения Нурболата: чинить в треке; окно «ушёл» закрывать при возврате).** Кампания отзывов уникальна по (поток, студент, вид судьбы «ушёл»/«завершил»): вернувшийся и завершивший получает окно «завершил». ER `closeLeftCampaign` на `reinstated` закрывает открытое окно «ушёл» (`ReviewCampaignAr.closeWindow` сдвигает `expiresAt`); написанные отзывы остаются. Формат хранения не меняется — вид выводится из `subjectOutcome`.

**Решения оркестратора:** имена `reinstate`/`reinstated` (не `return` — занято `returnSession`); возврат в наборе закрыт (spec «поток идёт»; выбывший в наборе возвращается после запуска); шаги «позади», вставленные в программу во время отсутствия, не зачитываются — на проде 0 случаев, долг не заводится; повторный уход после возврата новой кампании «ушёл» не создаёт (Q2); `findBySubject` остаётся (Q3); backfill кампаний для прошлых ручных возвратов нет (Q4); e2e `mentoring`/`study-hub` поправлены под новое приглашение «ушёл» (мир не менялся).

**Принятые риски:** гонки возврат ↔ `completeStream` и возврат ↔ запись в другой поток (как одобрение в Ф3; п. 20а); событие `reinstated` раньше создания кампании «ушёл» (сбой/повтор доставки ER) — окно «ушёл» откроется на 7 суток у вернувшегося; текст `REVIEW_WINDOW_CLOSED` («срок истёк») при досрочном закрытии буквально неточен.

**Живые данные (сервер, только чтение):** возвращаема 1 запись (поток `active`, уход `voluntary`); её кампания «ушёл» закрыта по времени — первый возврат данные кампаний не изменит. Миграций нет.

**Для Ф6:** `visible: true` у `reinstateStudent` вместе с кнопкой (UI-11); кнопка — по `outcome.category`, при `stream.status === 'active'`; уведомление студенту со ссылкой в группу (`studentExclusion` мог исключить его). **Для Ф7 (аудит ментора):** возврат админом не уведомляет ментора потока.

**Хвосты (для `summary-tails.md`):** `docs:impact` в u7-school нет (агентам указано в брифах и ролях) — поправить роль/бриф-шаблон или добавить скрипт; `gen er`/`gen uc` не дают заготовку, если red-тест уже существует (флаг «пропускать существующие» — `discussion.md` `dmg-core`); `UnitOfWork` пишет неизменённый агрегат — ER/UC проверяют `version !== storedVersion` (`close-left-campaign.er.ts`, `abandon.uc.ts`) — предложение в `discussion.md` `dmg-core`.

## Фаза 5 — заявка: экраны и уведомления

Вход в идущий поток виден человеку: признак `acceptsEntry` в `getStream` (набор или идёт) открывает «Записаться» на карточке, экране записи и в приглашении. `streamEnroll`/`streamEnrolled` — по записи потока (`getStudentInStream`); блокировки — тексты отказов правил (`REQUEST_PENDING`, `LEFT_THIS_STREAM`, `FINISHED_THIS_STREAM`, `ALREADY_STUDYING`), отклонённая не блокирует. После заявки — «📨 Заявка отправлена ментору». Ник ментора строкой «Вопросы по записи — ментору: <имя> (t.me/<ник>)» (дополнение Нурболата: без кнопки). Ментору — «Новый студент» (набор) и «📨 Заявка» с «✅ Принять» и ссылкой на экран заявки; «❌ Отклонить» — на экране, с обязательной причиной; заявки строками на «Студентах потока» (потолок 3). Студенту — «принят» (ссылка на `streamEnrolled` с группой) и «отклонён» с причиной. Хаб «Моя учёба» — состояния `requested`/`declined` вместо моста. `visible: true` у трёх UC Ф3. `LeftStudentCard` → `StreamStudentCard`. `check` — 6900 pass / 0 fail.

**Решения оркестратора:** `acceptsEntry` обязательный (не `optional`, не `status` в UI — D-72); приглашение на поток и хаб — в границе Ф5; «Отклонить» без `confirm` (подтверждение — ввод причины); тесты манифеста в `*.ncode.test.ts` не пишем (TST-09); потолок заявок 3 с подписью; minor аудита (`NOT_FOUND` до Policy, причина без `F.sensitive`) — без правки.

**Для Ф6:** «Студенты потока» уже с блоком заявок — кнопка возврата рядом, последовательно; уведомление о возврате — по образцу `enrollmentApproved`; `streamEnrolled` для `active` уже показывает «Поток идёт с …». **Для Ф7 (аудит):** добавлены «запись в наборе» и «заявка»; админ, решивший заявку, ментора не уведомляет; уведомления ментору об итоге студента нет — проверить.

**Хвосты (для `summary-tails.md`):** `reply` действия уведомления в `dmg-ui` — статичная строка: после «✅ Принять» каждое уведомление ментора становится одинаковым «Заявка принята», при нескольких заявках не видно, кого приняли — предложение в `discussion.md` `dmg-ui` (шаблон `reply` из данных); тесты состава Def в `*.ncode.test.ts` повторяются от среза к срезу (`session-reminder`, `questionnaire-continue`) — кандидат в машинную проверку TST-09.
