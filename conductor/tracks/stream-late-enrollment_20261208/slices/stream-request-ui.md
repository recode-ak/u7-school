# Бриф среза: stream-request-ui (Фаза 5 — заявка: экраны и уведомления)

**Назначение:** постановка среза UI Ф5 трека `stream-late-enrollment_20261208`. Вход в идущий поток заявкой становится видимым человеку. Студент подаёт заявку и узнаёт решение. Ментор получает уведомления о входе и решает по заявке: «Принять» одним нажатием, «Отклонить» с причиной на экране. Читают `dmg-test-designer`, `dmg-ui-author`, `dmg-api-author` (только решение 1), `dmg-reviewer`.

Spec: ФР-1, ФР-1а, ФР-2, ФР-3, критерии 6 и 7 по заявке. Режим «Стандарт»: первое уведомление ментору с решением. Образцы: `decide-group-join` (`platform/ui/src/streams/decide-group-join/`, `frontend/streams/logic/src/decide-group-join/`), `group-join-request.notification.ts`, действия уведомления в `learning/my-study/session-reminder.notification.ts`. Домен и backend — Ф3 ([бриф](./stream-request.md)). Возврат выбывшего — Ф6; общий с этим срезом экран «Студенты потока» правится последовательно.

Пути — от `/home/nur/dev/kalki/u7-school-late-enrollment`.

## Границы

- **Описание UI `platform/ui/src/streams/`:**
  - `enroll-in-stream/stream-enroll.screen.ts`, `stream-enrolled.screen.ts` — данные и примеры;
  - `shared/enroll-data.ts` — `STREAM_ENROLL_TEXTS` (:14–25), `StreamEnrollFields` (:31–59), `StreamEnrolledFields` (:62–85);
  - `view-stream/stream-card.screen.ts` — признак входа на карточке (решение 2);
  - `view-stream-students/stream-students.screen.ts` — заявки строками (решение 7);
  - новые: `decide-enrollment-request/` (`.story.ts`, `enrollment-request.screen.ts`), `shared/enrollment-request-data.ts`, четыре `*.notification.ts` (решение 6);
  - `streams.ui-module.ts` (screens, stories, notifications), `platform/ui/src/index.ts`.
- **Код и представления `frontend/streams/`:**
  - `logic/src/enroll-in-stream/stream-enroll.scode.ts`, `stream-enrolled.scode.ts`, `view-stream/stream-card.scode.ts`, `view-stream-students/stream-students.scode.ts`;
  - новые `decide-enrollment-request/enrollment-request.scode.ts` и четыре `*.ncode.ts`;
  - `logic/src/streams-codes.ts`; test-kit'ы `streams-world.test-kit.ts` (:596, `GetStudentInStream` отвечает только по `withActive`), `streams-students-world.test-kit.ts`;
  - `chat/src/enroll-in-stream/stream-enroll.view.ts`, `stream-enrolled.view.ts`, четыре новых `*.view.ts`, `chat/src/streams-chat.views.ts`.
- **Приглашение на поток (решение оркестратора 2):** `frontend/courses/logic/src/answer-invite/stream-invite.scode.ts` (:55), `frontend/courses/chat/src/answer-invite/stream-invite.view.ts` (:28) и их описание в `platform/ui/src/courses/` — доступность и текст по `acceptsEntry`.
- **Общее и учёба (решение оркестратора 3):**
  - `frontend/app/src/study-record-states.ts` (мост, решение 5), `platform/ui/src/learning/shared/study-record-state.ts`;
  - `frontend/learning/chat/src/my-study/study-hub.view.ts` (`STATE_TEXTS` :7–15);
  - тесты хаба и прогресса, которые перечисляют состояния.
- **Домен и backend — единственная правка вне UI (решение 1):** `platform/domain/src/stream/stream/uc/get-stream.uc.ts` (:54) и `backend/stream/src/stream/uc/get-stream.uc.ts` (:75). Однострочные правки test-kit'ов других модулей с литералом выхода `getStream`: `frontend/{learning,courses,mentoring,peer-review}/logic/src/*test-kit.ts`.
- **Оболочка:** `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` (:~90–125) — сторис и четыре уведомления; `open-school-bot.preview.test.ts` — снимки.
- **Домен: включить `visible: true`** у `approveEnrollmentRequest`, `declineEnrollmentRequest`, `listEnrollmentRequests` (`platform/domain/src/stream/student/uc/*.uc.ts`; комментарий «Скрыт от UI, пока его не вызывает экран» снять). Тест `platform/domain/src/stream/stream.module.student.test.ts:141–157` закрепляет `visible: false` — переписать на `true` (UI-11).
- **Не трогать:**
  - `dmg-core`, `dmg-ui`, `data/`;
  - домен заявки (Ф3), `getActiveStudent` и `getStudentByUser`, `SchoolStudentDqs` (пп. 8–9 входа 20а);
  - возврат и его UC `reinstateStudent` (Ф6; остаётся `visible: false`).

## Решения брифа

1. **Признак «вход открыт» в `getStream`.** Сейчас в выходе только `isEnrolling` — «поток в наборе» (`get-stream.uc.ts:54`, `stream.ar.ts:344`). По нему карточка прячет «Записаться» (`stream-card.scode.ts:121–126`), экран записи показывает «закрыт» (`stream-enroll.scode.ts:47`); `isEnrolling` читают и courses, и stream-edit. Вывод «идёт» из `status` в UI — пересчёт домена (D-72). Новый обязательный булев признак `acceptsEntry`: «набор или идёт — вход по записи или заявке». Реализация — `stream.isInProgress()` (`stream.ar.ts:378`), правка Ar не нужна. `isEnrolling` не меняется: в наборе — запись сразу, в идущем — заявка.
2. **Карточка потока.** «📝 Записаться» видна при `acceptsEntry`, а не `isEnrolling`. Остальное условие прежнее: не управляющий, нет живой записи в другом потоке. Свою ждущую заявку карточка не прячет: экран записи сам скажет «заявка уже подана».
3. **Экран записи `streamEnroll`.**
   - Состояние берётся из `getStudentInStream` (`OwnStudentDqs.inStream`, самая новая запись потока), пп. 3 и 8 входа 20а. Из `getActiveStudent` остаётся только `hasLiveEnrollment` («уже учишься в другом потоке»); `getActiveStudent` не расширяется.
   - Из записи потока выводятся `outcome.category` (`in_progress`, `completed`, `abandoned`, `requested`, `declined`) и `declineReason` — они есть в `StudentView` без правки. `enrolledHere` = запись потока с `inProgress`.
   - Данные: `acceptsEntry` и признак «вход заявкой» (`acceptsEntry && !isEnrolling`); поле «своя запись в потоке» (категория) и причина отказа.
   - Недоступность — текстом отказа правила, новых текстов нет (п. 7 входа 20а):
     - ждущая заявка — `StudentErrors.REQUEST_PENDING.label`;
     - выбывший — `LEFT_THIS_STREAM.label`;
     - завершивший этот поток — `FINISHED_THIS_STREAM.label`;
     - живая запись в другом потоке — `ALREADY_STUDYING.label` (как сейчас);
     - завершённый и архивный поток — `ENROLLMENT_CLOSED.label` (как сейчас).
   - Порядок причин: закрыт, затем запись этого потока, затем живая в другом потоке.
   - Отклонённая запись ничего не блокирует: вид показывает «🚫 Прошлая заявка отклонена: <причина>», можно подать заново.
   - Тексты новых состояний («Поток уже идёт — запись по заявке, решит ментор», «Заявка подана — ждёт решения», «Прошлая заявка отклонена») — в `STREAM_ENROLL_TEXTS`.
   - В идущем потоке слово спрашивается так же, как в наборе (попытки и блокировка — домен, Ф3). Подпись «набор закрыт» для идущего исчезает.
   - Действия `enterKey`/`join` остаются, третьего не нужно.
   - Исход `enrollStudent`: `enrolled` и `requested` ведут на `streamEnrolled` (мост Ф3 на `StreamEnroll` убирается — `stream-enroll.scode.ts:59–61`); `wrong_key` — на тот же экран. Исход `join` — всегда на `streamEnrolled`.
4. **Экран `streamEnrolled`.** Данные читает `getStudentInStream` вместо `getActiveStudent` (`stream-enrolled.scode.ts:63`, `reads`, описание экрана) — п. 8 входа 20а.
   - Запись `inProgress` этого потока — «Запись прошла» (как раньше). Заголовок и строка даты — от записи, не от часов: `enrolled` — «Обучение начнётся: …», `active` — «Поток идёт с …» (поздно принятый видит дату в прошлом).
   - «👥 Войти в группу» — только у `inProgress` (основание `studying` через `GroupBasesDqs`, п. 5, отдельной ветки нет).
   - `requested` — «📨 Заявка отправлена ментору — бот напишет, когда он решит»: название потока, без даты старта и группы, «🎓 Моя учёба» скрыта. «К потоку» и «Главное меню» остаются.
   - Прочее (нет записи, чужая, отклонённая, ушедшая) — данных нет, как сейчас («Запись не найдена»).
5. **Мост `study-record-states.ts` (`requested → waiting`, `declined → left`) — снять.** Сейчас хаб «Моя учёба» с единственной записью-заявкой (`study-hub.scode.ts`, ветка `lines.length === 1`) пишет «⏳ Поток ещё не начался» (`study-hub.view.ts:9`), а с отклонённой — «🚪 Ты ушёл из этого потока»; оба неверны. Два состояния записи `requested` и `declined` в `StudyRecordState` (`platform/ui/src/learning/shared/study-record-state.ts`), их строки в `STATE_TEXTS` («📨 Заявка отправлена — ментор ещё не решил», «🚫 Заявка отклонена»), карта `CLOSED_STATES` — соответствие 1:1. Список хаба уже подписывает их через `StudyRecordMarks` (Ф3). Проверить потребителей состояния: `study-status*.ts`, `study-progress.scode.ts:72` (`state !== 'left'`), примеры хаба.
6. **Четыре новых уведомления** (`NotificationDef`; ER и доставщик не нужны — `UiNotifier` сам связывает событие с получателем и текстом по Def, образец `groupJoinRequest`):

   | Уведомление | Событие | Получатель | Кнопки и ссылки |
   |---|---|---|---|
   | `studentEnrolled` — «Новый студент: <имя>» | `StudentEvents.enrolled` | `from: 'query'`, `ListStreamMentorsUcDef` (`input { streamId }`, `fields ['mentorId']`; `callers: ['system']`) | ссылка на `streamStudents` потока |
   | `enrollmentRequested` — «📨 Заявка в поток «…»: <имя>» | `StudentEvents.requested` | те же менторы | действие `approve` («✅ Принять») и ссылка на экран заявки |
   | `enrollmentApproved` | `StudentEvents.requestApproved` | `from: 'payload'`, `['userId']` | ссылка на `streamEnrolled` потока |
   | `enrollmentDeclined` | `StudentEvents.requestDeclined` | `from: 'payload'`, `['userId']`; причина из payload (`reason`) | ссылка на `streamEnroll` потока |

   - Данные читаются от имени получателя (`reads`: `GetUsersByIdsUcDef`, `GetStreamUcDef`), как у `student-left`/`groupJoinRequest`. Имени нет — «Студент» (ERR-07).
   - Действие `approve`: `ApproveEnrollmentRequestUcDef`, `input { streamId: 'streamId', studentId: 'studentId' }` (поля есть в payload `requested`), `catches: [REQUEST_NOT_PENDING]`, `reply` читается вместо уведомления («✅ Заявка принята — <имя> начал учиться»). Прочие отказы (`ALREADY_STUDYING`, `ENROLLMENT_CLOSED`, `NO_STEPS`) — тостом с текстом правила, кнопки остаются (D-UI-147/150). Вход действия недоверен, право проверяет Policy UC.
   - «Отклонить» — не действие уведомления: решение с вводом причины по контракту `dmg-ui` (`story-screen-notification.md` § 3 п. 7, `docs/ux.md` § 4) — только экран по ссылке. Spec ФР-3 «кнопки Принять / Отклонить» исполняется как «✅ Принять» + ссылка на экран, где есть «❌ Отклонить».
   - Ссылка в группу в уведомлении студента — не URL: `NotificationPresenter` отдаёт только текст. Ссылка ведёт на `streamEnrolled`, где «👥 Войти в группу» и «🎓 Моя учёба» (п. 5 входа 20а).
   - Причину отказа вводит человек: экранирование MarkdownV2 и длина — примеры `markdown` и `long` (≤ 500 — домен).
   - Тексты — по `docs/ux.md` § 4 и § 9: что случилось, что это значит, к кому идти. Предложение: «✅ Ментор принял тебя в поток «X» — можно начинать. Группа и первый шаг — по кнопке.»; «🚫 Ментор отклонил заявку в поток «X»: <причина>. Можно подать заявку снова.». Формулировки автор сверяет с `ux.md` § 9.
7. **Заявки на «Студентах потока» — строками в самом экране, без нового списка.**
   - Читает `ListEnrollmentRequestsUcDef` (в `reads`) только при `canManage`; у остальных отказ чтения — блока нет. Имена — одним `getUsersByIds`.
   - Блок «📨 Заявки: N» и строки «📨 <имя>», старые первыми; действие строки (`row: list/key/label`, UI-38) открывает экран заявки. Потолок строк — константа 5, N — всего.
   - Заявки в `roster` не входят (Ф3, решение 9): листание, сводка и `summary.total` не меняются.
8. **Экран заявки `enrollmentRequest`** (`params { streamId, studentId }` — недоверенные; образец `removeCandidate`, `groupRequest`).
   - Читает `ListEnrollmentRequestsUcDef` (заявка в списке — ждёт, нет — решена), имя из `getUsersByIdsUcDef`, название потока — `getStream`. Не-ментор получает отказ чтения, экран закрыт.
   - Решённая заявка — строка «Заявка уже рассмотрена», действия скрыты (`Visible`), как у `groupRequest`.
   - `approve` — `ApproveEnrollmentRequestUcDef`; `confirm` («Студент получит сообщение», `ux.md` § 9); после решения — назад на «Студенты потока».
   - `decline` — `DeclineEnrollmentRequestUcDef`, форма через `fields: ['reason']`: подпись, подсказка («Её увидит человек, подавший заявку») и пределы 1…500 — из домена (`decline-enrollment-request.uc.ts:12–30`), своя схема не нужна. `command` собирает `streamId` и `studentId` из `params`, `reason` — из ввода. Если `dmg-ui` не допускает `confirm` у действия с `fields` (`frontend-tasks-form.md`), подтверждением служит сам ввод причины.
   - `catches`: `NOT_FOUND` и `REQUEST_NOT_PENDING` — экран остаётся и перечитывается (гонка двух решающих). Отказы правил одобрения (`ALREADY_STUDYING`, `ENROLLMENT_CLOSED`, `NO_STEPS`) не перехватываются: человек видит текст правила (пп. 6–7 входа 20а).
   - Сторис `decideEnrollmentRequest` — один экран, как `decideGroupJoin`; связь — `leads` от `viewStreamStudents` (UI-03/24). Если `row` с переходом не допускает `leads` в другую сторис — вложить экран в `viewStreamStudents` (тактика автора, проверка по графу).
9. **`StudentView.outcome.category`.** Категории `requested`/`declined` уже в домене (Ф3). Новые читатели Ф5 — `streamEnroll`, `streamEnrolled`. Прочие читатели (`stream-card.scode.ts:192` — только `completed`; `student-outcome-standing.ts:26`) не меняются: заявка не проходит в их списки. Проверить тестом карточки (заявка → `canChooseNext` false).
10. **Примеры и снимки (критерий 7).** `streamEnroll` — идущий со словом, идущий без слова, заявка подана, отклонена с причиной, выбывший, завершивший; `streamEnrolled` — заявка подана, принят (идёт), запись в наборе (как раньше); `streamStudents` — с заявками, с потолком; `enrollmentRequest` — ждёт, решена, без профиля, длинное имя; приглашение на идущий поток. Уведомления — пример на вариант и `markdown`/`long`. Все — в `open-school-bot.preview.test.ts` (списки примеров явные: :233–235, :342–346, :422–426, :486–510).
11. **Файлы и генератор.** Заготовки — `bun run gen` без `--write` (`gen-kinds.md`), имена — NM-01 (`scripts/ui-file-names.test.ts`). Реестры: `streams.ui-module.ts`, `platform/ui/src/index.ts`, `streams-codes.ts`, `streams-chat.views.ts` (UI-06), `open-school-bot.ui-app.ts` (stories и notifications). `visible: true` без подключённого экрана роняет граф по UI-11 — экран и `visible` меняются одним коммитом.

## Решения оркестратора (по вопросам черновика, 2026-12-08)

1. **Признак `getStream` — A:** обязательное поле `acceptsEntry`; в test-kit'ах `learning`, `courses`, `mentoring`, `peer-review` — по строке в литерал выхода. `v.optional` (B) — контракт врёт; чтение `status` в UI (C) — нарушает D-72.
2. **Приглашение на поток — A (расширить границу):** `stream-invite` в `courses` переходит на `acceptsEntry` — иначе путь по приглашению в идущий поток обрывается на «🔒 Набор на поток закрыт» (spec ФР-2). Один экран, текст — по образцу `streamEnroll` («Поток уже идёт — запись по заявке, решит ментор»), без новых текстов отказа.
3. **Хаб «Моя учёба» — в Ф5:** задача плана прямо требует пересмотра моста; заявка, показанная как «ждёт старта», — ошибка пути человека.

## Дополнение Нурболата (терминал, 2026-12-08): ник ментора на экране записи

Человек без слова или с вопросом связывается с ментором сам, средствами Telegram. **Кнопки нет** — только строка с ником (Нурболат: кнопка не нужна, если виден ник).

- `streamEnroll` (и в наборе, и в идущем потоке): строка «Вопросы по записи — ментору: <имя> (t.me/<nick>)» — по образцу приглашения на поток (`frontend/courses/chat/src/answer-invite/stream-invite.view.ts:25`; данные — `stream-invite.scode.ts:82–98`: `GetUsersByIdsUcDef` по `stream.mentorId`, `profile.nick`, допуск `allowAll`). Текст сверить с `docs/ux.md` § 9.
- Ника нет — строка без скобок с ником (как в приглашении); профиль не прочитан — строки нет. Смотрит управляющий потоком — строки нет.
- Строка видна во всех состояниях экрана, где показан поток (в том числе «заявка подана», «отклонена», «выбыл» — `LEFT_THIS_STREAM` зовёт к ментору).
- Ник — в данных экрана (`mentor { name, nick? }`, как у приглашения); новых текстов отказа нет.
- Примеры: с ником, без ника. Тесты: ник в данных и в тексте, без ника — без скобок, управляющий — строки нет.

## Шаги

- **`dmg-test-designer` (Red, Sonnet):** запустить, убедиться, что падают.
  - `getStream` (UC домена и backend): `acceptsEntry` true в наборе и в идущем, false в `completed`/`archived`.
  - `stream-card.scode.test`: «Записаться» видна в идущем потоке без живой записи в другом; скрыта у ментора, при живой записи в другом потоке и вне набора/хода. Заявка на `canChooseNext` не влияет.
  - `stream-invite.scode.test` (courses): идущий поток — «Записаться» доступна, нет «набор закрыт»; `completed`/`archived` — как раньше.
  - `stream-enroll.scode.test` (test-kit: `getStudentInStream` со статусом записи): идущий поток — слово доступно, нет «закрыт»; ждущая заявка — отключено текстом `REQUEST_PENDING`; выбывший — `LEFT_THIS_STREAM`; завершивший — `FINISHED_THIS_STREAM`; отклонённая — доступно, причина в данных; живая в другом потоке — `ALREADY_STUDYING` (из `getActiveStudent`, вызван один раз, без расширения); исходы `requested` и `enrolled` — переход на `streamEnrolled`, `wrong_key` — на себя; слова нет ни в данных, ни в адресе.
  - `stream-enrolled.scode.test`: набор — «Запись прошла» (группа только при `inProgress`); `active` — «поток идёт»; `requested` — «заявка отправлена», без группы и «Моей учёбы»; отклонённая и чужая — данных нет.
  - `streamStudents`: у ментора — заявки строками (старые первыми, потолок, N всего); у не-ментора, при отказе чтения и при пустом списке — блока нет; строка ведёт на экран заявки; листание и сводка не меняются.
  - `enrollment-request.scode.test`: ждёт — «Принять» и «Отклонить»; решена или чужая — действий нет; `approve` — UC с `streamId`, `studentId`, переход назад; `decline` — `reason` из ввода, пустая причина — отказ схемы домена; `ALREADY_STUDYING` и прочие правила не перехвачены (код ошибки, не текст — п. 6 входа 20а); `REQUEST_NOT_PENDING`/`NOT_FOUND` — экран перечитан; не-ментор — отказ чтения.
  - Уведомления: `*.ncode.test` (данные; получатель-запрос менторов с `streamId` из payload; ссылки `studentEnrolled` → `streamStudents`, `enrollmentRequested` → экран заявки, `enrollmentApproved` → `streamEnrolled`, `enrollmentDeclined` → `streamEnroll`; нет профиля — «Студент»); `*.view.test` (тексты, причина с MarkdownV2, длинная причина); действие `approve` — `input` из payload (граф, UI-42), `catches`.
  - Хаб и мост: состояния `requested`/`declined` в `StudyRecordStates.of`, `STATE_TEXTS`, `study-hub.scode.test` (единственная запись-заявка — свой текст), `study-record-states.test.ts`.
  - Перечни: `stream.module.student.test.ts:141–157` — `visible: true`; `open-school-bot.preview.test.ts` — новые примеры и снимки.
  - E2E (`runners/u7-bot/tests/e2e/streams-enroll.e2e.test.ts`): идущий поток, слово → «Заявка отправлена»; ментору пришло уведомление с «Принять»; нажатие принимает; студент получил «принял» и видит группу.
- **`dmg-api-author`:** `acceptsEntry` в `getStream` (домен Def + `backend/stream/src/stream/uc/get-stream.uc.ts:75`), `visible: true` трём UC (backend-правки не нужны — UC из Ф3).
- **`dmg-ui-author` (Green, Sonnet):** описание, код и представления по решениям 2–10 и решению оркестратора 2; реестры по решению 11; `bun run docs:gen`; гейт; `bun run check`.
- **`dmg-reviewer` (Opus):** UI-правила (раздел «Правила»), решения 1 и 5, формулировки по `ux.md`, тексты отказов, совпадение с примерами.

## Было → станет

| Путь | Было | Станет |
|---|---|---|
| Студент, карточка идущего потока | «Записаться» нет | «Записаться» видна (решение 2) |
| Студент, приглашение на идущий поток | «🔒 Набор на поток закрыт» | «Записаться» — запись по заявке |
| Студент, `streamEnroll`, идущий | «Набор закрыт», слово отключено (`stream-enroll.scode.ts:47`) | слово или «Записаться» доступны; заявка подана / отклонена — по записи потока |
| Студент, верное слово в идущем | исход `requested` → обратно на `streamEnroll` (мост Ф3, :59–61) | `streamEnrolled` «📨 Заявка отправлена ментору — бот напишет, когда он решит» |
| Студент, решение | — | уведомление: принят → ссылка на `streamEnrolled` с «Войти в группу» и «Моя учёба»; отклонён → причина и ссылка на `streamEnroll` |
| Студент, хаб «Моя учёба» | заявка — «ждёт старта», отклонена — «ушёл» (мост) | «📨 Заявка отправлена…», «🚫 Заявка отклонена» |
| Ментор, запись в наборе | уведомления нет | «Новый студент: <имя>» со ссылкой на «Студенты потока» |
| Ментор, заявка | уведомления нет | «📨 Заявка…» с «✅ Принять» и ссылкой на экран; заявки строками на «Студентах потока» |
| Ментор, решение | — | экран заявки: «✅ Принять» с подтверждением, «❌ Отклонить» с обязательной причиной; отказы правил — их тексты |
| `getStream` | только `isEnrolling` | + `acceptsEntry` |
| UC заявок | `visible: false` | `visible: true`, экраны их вызывают |

## Сохраняемое поведение

- **Набор.** «Запись прошла», исход `enrolled`, тексты `STREAM_ENROLL_TEXTS` (кроме новых), попытки, блокировка, остаток попыток, `TOO_MANY_ATTEMPTS` на поле слова — как сейчас.
- **Слово не в адресе и не в снимке:** схема поля `F.secret`, без `confirm` и `row` у `enterKey`; тесты :368–396 `stream-enroll.scode.test.ts` сохраняются.
- **Отказы правил** для ментора потока (`MENTOR_CANNOT_ENROLL` и т. п.) — из домена, на экране, как сейчас (:397–470).
- **Тексты отказов** `ENROLLMENT_CLOSED`, `ALREADY_STUDYING`, `REQUEST_PENDING`, `LEFT_THIS_STREAM`, `FINISHED_THIS_STREAM` не меняются; новых «уже учишься» нет.
- **`getActiveStudent`, `getStudentByUser`** не меняются (пп. 8–9 входа 20а).
- **Группа и «Моя учёба»** на `streamEnrolled` — только для `inProgress`-записи этого потока.
- **Листание «Студентов потока»,** сводка, `summary.total` — без заявок.
- **Приглашение на поток** в наборе и в `completed`/`archived` — как сейчас.
- **Тесты, закрепляющие состав** (grep по `*.test.ts`):
  - `platform/domain/src/stream/stream.module.student.test.ts:141–157` (`visible: false` → `true`);
  - `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts` (:135 «набор закрыт», :202–235 причины, :237 «живая запись в этом потоке», :281–326 переходы) — источник «в этом потоке» `getActiveStudent` → `getStudentInStream`;
  - `stream-enrolled.scode.test.ts` (:41–127 — все через `withActive`);
  - `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts` (:227, :259–281, :623);
  - `frontend/streams/chat/src/enroll-in-stream/*.view.test.ts`;
  - `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts`, `stream-invite.view.test.ts`;
  - `frontend/app/src/study-record-states.test.ts`, `study-status*.test.ts`, `study-hub.view.test.ts`, `study-hub.scode.test.ts`, `study-progress.scode.test.ts` (если перечисляют состояния);
  - `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и снимки;
  - тесты `getStream` с литералом выхода — test-kit'ы других модулей.
- **TST-08, судьба тестов.** «Набор закрыт — `isEnrolling` false» остаётся, но «закрыт» = `!acceptsEntry` (`completed`/`archived`), идущий — отдельный сценарий. «Живая запись в этом потоке (`withActive`)» — переписать на запись потока. Мост Ф3 «`requested` → на `StreamEnroll`» удаляется: поведение отменено. Каждое удаление — строкой в `summary.md`.

## Внешние зависимости

- Чтения домена: `getStudentInStream` (`allowAll`, `visible: true`), `listEnrollmentRequests` (Ф3), `getGroupInvite`, `getUsersByIds`, `getStream`, `listStreamMentors` (`['system']`).
- События: `StudentEvents.enrolled`, `requested`, `requestApproved`, `requestDeclined` (все в домене); `enrolled` сейчас без UI-потребителя.
- Модуль `wish`: ER `fulfillWish` слушает `requestApproved` (Ф3) — не затрагивается.
- Новых `dependsOn` нет.

## Сверка с «Вход от п. 20а»

| П. | Место в Ф5 | Как соблюдено |
|---|---|---|
| 1 | Ф5 не вызывает правила | `approveEnrollmentRequest` с `notStudyingElsewhere` — Ф3; экран только вызывает UC |
| 2 | не касается | заявка не живая запись; новых признаков «занят» нет |
| 3 | `streamEnroll`, `streamEnrolled` — `getStudentInStream`; `enrollmentRequest`, `streamStudents` — `listEnrollmentRequests` по `streamId`; уведомления — `studentId`/`streamId` из payload | `getActiveStudent`/`getStudentByUser` для новых состояний не используются |
| 4 | не касается | ФР-7 — правило потока Ф3 |
| 5 | `streamEnrolled`: группа — `getGroupInvite` при `inProgress` записи потока | отдельной ветки нет |
| 6 | тесты `enrollmentRequest`: `ALREADY_STUDYING` — по коду, не по тексту | |
| 7 | недоступность записи — `…label` ошибок домена | нового текста «уже учишься» нет |
| 8 | `streamEnroll`, `streamEnrolled` | `getActiveStudent` — только `hasLiveEnrollment` |
| 9 | не касается | наследие не расширяется |

## Правила (ID)

- `dmg-ui`: UI-01 (`callers` сторис), UI-02/03/05/07/24 (достижимость и связь сторис), UI-06 (реестры кода и представлений), UI-11, UI-12 (действие уведомления вызывает UC для человека), UI-13/14 (тексты и `description` полей), UI-15 (`catches` объявлены у UC), UI-19, UI-20 (примеры проходят схемы), UI-36 (ссылка в чужой модуль — только `start`; автору проверить по графу ссылку `streams` → `learning`), UI-38 (строка списка), UI-42 (форма действия уведомления); слои UI-28…34.
- Проект: D-72 (признаки от домена, UI не считает), DOM-18, ERR-07 («Студент» без профиля), NM-01, TST-08/09, CODE-04, D-OS-7 (импорты фронта); TDD, `bun run check`.

## Документы

- `docs/state/**` — пересборка `bun run docs:gen`, не руками.
- `docs/ux.md` — не затронуто: § 4 и § 9 описывают одношаговое действие в уведомлении и экран для решения с вводом.
- `platform/domain/docs/stream.md` § 2 — не затронуто; признак `getStream` — в описании UC.
- `docs/architecture/ui-module.md` — правка не требуется.

## Критерии приёмки

1. `bun run check` зелёный; удалённые и слитые тесты — в `summary.md` строками «что защищал → где покрыто».
2. В идущем потоке экран записи не показывает «набор закрыт»; верное слово (или «Записаться» без слова) даёт «📨 Заявка отправлена ментору — бот напишет, когда он решит». В наборе — «Запись прошла», как раньше (критерий 6 spec, вход).
3. Ждущая заявка, выбывший, завершивший поток, живая запись в другом потоке блокируют повторную запись текстом отказа правила; отклонённая запись не блокирует.
4. Ментор получает «Новый студент» при записи в наборе и уведомление с «✅ Принять» и ссылкой при заявке; нажатие принимает заявку через UC (критерий 6 spec, ментор).
5. «Отклонить» — только с причиной; студент получает отказ с причиной и ссылкой на `streamEnroll`; принятый — уведомление со ссылкой на `streamEnrolled` с «Войти в группу» и «Моя учёба».
6. На «Студентах потока» у управляющего видны заявки строками; у остальных — нет; листание и сводка без изменений.
7. Приглашение на идущий поток ведёт к записи по заявке, а не к «набор закрыт».
8. `visible: true` у трёх UC; граф (`arch:check`, UI-11) зелёный.
9. `getActiveStudent` и `getStudentByUser` не изменены (`git diff` по ним пуст); состояния «заявка» и «принят» — не из `getActiveStudent`.
10. Хаб «Моя учёба»: единственная запись-заявка показывает свой текст, а не «ждёт старта» и «ушёл».
11. Снимки примеров (критерий 7 spec): экран после заявки, заявки на «Студентах потока», экран заявки, приглашение на идущий поток, четыре уведомления; E2E «слово → заявка → «Принять»» зелёный.

## Расхождения spec ↔ код

- **ФР-2 «слово в идущем потоке принимается»:** карточка прячет «Записаться» вне набора (`stream-card.scode.ts:121–126`), `getStream` не отдаёт признака «идёт» (`get-stream.uc.ts:54`) — решение 1; то же у приглашения (`stream-invite.scode.ts:55`) — решение оркестратора 2.
- **ФР-2 «ссылка в группу в уведомлении»:** `NotificationPresenter` возвращает только текст, URL-кнопки нет — ссылка через экран `streamEnrolled`.
- **ФР-3 «кнопки Принять / Отклонить»:** в уведомлении — только «Принять» (одношаговое действие); «Отклонить» требует ввода причины — экран.
- **ФР-3 «ментор в курсе записи»:** уведомления на `enrolled` в коде нет — четыре новых уведомления, а не правка существующих.
- **ФР-1а «заявки видны на «Студентах потока»»:** состав потока заявок не содержит (Ф3, решение 9) — отдельное чтение `listEnrollmentRequests`.
- **Мост Ф3 `waiting`/`left` на хабе** даёт неверные тексты — решение 5.

## Передача в Ф6/Ф7

- **Ф6:** «Студенты потока» уже правится в Ф5 (блок заявок); Ф6 добавляет «↩️ Вернуть в поток» с подтверждением у выбывшего — последовательно. Уведомление о возврате — по образцу `enrollmentApproved` (ссылка на `streamEnrolled`). `streamEnrolled` для возвращённого (`active`) показывает «поток идёт»; текст «Ментор вернул тебя…» — Ф6.
- **Ф7 (аудит уведомлений ментора):** добавлены «запись в наборе» и «заявка»; не закрыто — уведомление ментору, если решает админ; уход сам и снятие (`studentLeft`, `studentRemoved`) уже есть; уведомления ментору об итоге студента нет — проверить.
- **В итог:** «Принять» в уведомлении без подтверждения (`ux.md` § 3 допускает; § 9 требует подтверждения у действий с экрана — оно на экране заявки); возможный шум менторам при массовой записи в наборе — решение Нурболата «ментор в курсе каждого входа».

## Отчёты

### Бриф — `dmg-tech-lead` (Sonnet)

Готово; файлов не менял, `check` не запускал (бриф без кода). Три вопроса оркестратору (признак `getStream`, приглашение на поток, хаб) — решены выше. Сомнение: признак «идёт» требует правки выхода `getStream` и test-kit'ов четырёх модулей — принято (A). Навигация: уведомления и действия → `node_modules/dmg-ui/docs/guides/story-screen-notification.md` § 3 п. 7 и «Действия уведомления», `docs/ux.md` § 4, § 9; события → уведомление — `NotificationDef` и `UiNotifier`, ER не нужен.

### Red — `dmg-test-designer` (Sonnet)

104 red по существу (нет поля, модуля, текста, перехода, кнопки «Записаться» в идущем) + 9 «Cannot find module» (новые файлы); чужих падений нет; `biome` чисто, `tsc` — только «нет экспорта/поля» от ненаписанной реализации. Ник ментора — строкой (`mentor { name, nick? }`), тесты URL-кнопки убраны.

**Имена данных (выбор Red, закреплены `toStrictEqual` — Green следует им или правит тест точечно):** `streamEnroll` — `acceptsEntry`, `entryByRequest`, `ownCategory`, `declineReason`, `mentor { name, nick? }`; `streamEnrolled` — `enrolled.state` (`enrolled | active | requested`; у заявки только `state`, `title`); `streamCard`, `streamInvite` — `acceptsEntry`; `streamStudents` — `requests { total, rows[{ studentId, label }] }`; `enrollmentRequest` — `streamTitle`, `studentName?`, `requestedAt?`, `pending`, `decisionLabel?` (решённая — `REQUEST_NOT_PENDING.label`); уведомления — `{ studentName?, streamTitle }` (`studentEnrolled`, `enrollmentRequested`), `{ streamTitle }` (`enrollmentApproved`), `{ streamTitle, reason }` (`enrollmentDeclined`). Файлы уведомлений и экрана — `frontend/streams/{logic,chat}/src/decide-enrollment-request/` (`student-enrolled`, `enrollment-requested`, `enrollment-approved`, `enrollment-declined`, `enrollment-request`); классы `…NotificationCode`, `…View`, Def `…NotificationDef`, `EnrollmentRequestScreenDef`.

**Test-kit'ы:** `streams-world` — `acceptsEntry`, статусы `requested`/`declined`, `enrollStudent` в идущем → запись-заявка, ответы `listEnrollmentRequests`/`approve`/`decline`, `withRequests`, `withDeclinedRecord`, `withDecideRefusal`, `withMentorNick`; `streams-students-world` — профили заявителей; `acceptsEntry` в kit'ах `learning`, `courses`, `mentoring`, `peer-review`.

**Судьба тестов (TST-08):** «набор закрыт» (enroll, card, invite) — сужены до `completed`/`archived`, идущий — отдельный сценарий; «живая запись в этом потоке» и все тесты `streamEnrolled` — переписаны с `withActive` на запись потока; мост `study-record-states` и `visible: false` — переписаны (поведение отменено). Дублей вне границ нет.

**Автору Green:** примеры и снимки `open-school-bot.preview.test.ts` (список — решение брифа 10 + ник есть/нет); экранирование MarkdownV2 — примерами `markdown`/`long` и снимками; `decline` в тесте экрана — с `confirmed: true`, `approve` — `kind: 'confirm'`, «Студент получит сообщение»; тексты одобрения/отказа — `toContain` по ключевым фразам брифа. `study-progress.scode` («Итог» скрыт только при `left`) — не меняется: экран для заявки недостижим (решение оркестратора).

### Green — `dmg-api-author` (Sonnet)

`acceptsEntry: F.boolean(…)` в выходе `getStream` (Def) и `stream.isInProgress()` в backend (`enrollment | active` — проверено); `isEnrolling` не менялся; потребители не сломаны.

### Green UI — `dmg-ui-author` (Sonnet)

Решения 2–11, решения оркестратора 1–3 и дополнение Нурболата сделаны; `visible: true` у трёх UC вместе с экранами. `check` (оркестратор) — 6933 pass / 0 fail, 367 снимков; `arch:check` 0; `docs:gen` — шесть новых страниц `docs/state/`.

**Решения автора (приняты оркестратором):** «Отклонить» без `confirm` — подтверждением служит ввод причины (E2E 13 закрепляет решение сразу после ввода; `ux.md` § 9 — подтверждение у действия о человеке, здесь его роль играет обязательная причина); `reply` «Принять» — статичный «✅ Заявка принята — студент начал учиться.»; данные `studentEnrolled`/`enrollmentRequested` — через `LeftStudentCard.data` (форма payload та же); тексты экрана заявки, блока «📨 Заявки: N» и второй строки уведомления ментору — от автора, проверит ревью по `ux.md`. `StudyRecordState` — только тип UI, не хранится (`agent-gate` предупредил о формате хранения — ложное: вне `frontend`/`platform/ui` не встречается), `dmg-data-keeper` не нужен.

**Правки тестов Red:** `mentor` в трёх `toStrictEqual` `stream-enroll.scode.test.ts` (мир по умолчанию отдаёт профиль ментора — тесты противоречили друг другу); `[...def.reads].sort()` (readonly, `tsc`); список примеров `open-school-bot.preview.test.ts` и `state: 'enrolled'` в тесте даты.

**Снимки:** изменён один — `streamCard longDescription` (кнопка «📝 Записаться» у идущего потока, задумано); 36 новых.

### Безопасность — `dmg-security-auditor` (Sonnet)

0 error, 0 major. Проверено: `visible: true` не обходит Policy (`canManage`/`canDecideRequest`); вход «Принять» — из payload домена, UC сверяет `belongsToStream` и Policy нажавшего; получатели — `listStreamMentors` (`system`) и `userId` владельца записи; экран заявки с недоверенными `params` не раскрывает существование записи; на `streamEnroll` в данные попадают только `name`/`nick` ментора (`getUsersByIds` и раньше отдавал профиль по uuid — приглашение на поток); причина отказа экранируется транспортом, ≤ 500 — UC. **Minor, приняты без правки (оркестратор):** `NOT_FOUND` до Policy в approve/decline (Ф3, uuid не угадать); причина отказа без `F.sensitive` — данные публичны по умолчанию, причина не секретна.

### Ревью — `dmg-reviewer` (Opus)

0 blocker; 6 major (TST-08/09: ослабленный `toStrictEqual` под фейк, молчаливый `return` в E2E 13, дубли `LeftStudentCard` и пределов причины, тест фейка, тесты схемы `getStream`) и ~20 minor (дубли тестов, тесты состава Def в `*.ncode.test.ts`, CODE-04, запасная ветка `startDate`, `canApply` во виде, тексты: «к кому идти» в отказе, глагол мужского рода, «Студент: Студент», потолок заявок без пояснения, точки, имя `LeftStudentCard`) — все взяты, возвращены автору. Решения оркестратора: тесты манифеста в `*.ncode.test.ts` удаляются (TST-09; образец `session-reminder` не продолжаем); потолок заявок 5 → 3 с подписью «показаны первые 3» (сомнение ревью: 10 кнопок против `ux.md` § 2). **Вне границ → хвост Ф7:** `reply` действия уведомления в `dmg-ui` — статичная строка, после «Принять» не видно, кого приняли (предложение в `discussion.md` `dmg-ui`: шаблон `reply` из данных уведомления). **Кандидат в машинную проверку:** тесты состава Def в `*.ncode.test.ts` (TST-09).
