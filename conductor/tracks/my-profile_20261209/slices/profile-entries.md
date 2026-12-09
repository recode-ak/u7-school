# Бриф среза: profile/profile-entries

Фаза 11 трека `my-profile_20261209` («Входы из других модулей, общий фрагмент связи»), режим «По образцу Ф8». Образцы — `slices/profile-card.md` (Ф8), `slices/achievements.md` (Ф9), `slices/messages-ui.md` (Ф10). Ссылки `файл:строка` — на HEAD `472d25916`. Граф до среза (`.dmg/graph.json`): 684 узла, 1202 ребра (сверено). Новых UC, событий и модулей нет, домен не правится.

Уровни тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3, § 5.1; `dmg-ui` `story-screen-notification-run.md` § 9).
- Формат снимка (`runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`) проверен.
  - Тексты, порядок строк и подписи кнопок снимок держит: строка выглядит как `👤 Студент: Алия Студентова`, кнопки идут одной строкой `[✅ Принять] [❌ Отклонить]`.
  - Кнопка-ссылка показана с адресом («подпись (url)»).
  - Ссылка внутри текста (ник) снимок показывает **без адреса** (`💬 Ник: @marina_u7`). Её адрес держит `contact-links.test.ts`.
  - Ряды кнопок снимок не различает; в этом срезе рядов нет (Р-4).
- Тестами вида задаём только то, чего снимок не различает. В срезе таких поведений для видов нет (см. «Сценарии тестов»).
- Граничные случаи — классами входа, не значениями.

## Расхождения spec и плана с кодом

1. **Ф10 Р-4 («Ф11 берёт `ProfilePerson` для пяти экранов») невыполнимо как написано.** `ProfilePerson` лежит в `frontend/profile/logic` (`profile-person.ts`). UI-30 (`node_modules/dmg-ui/docs/reference/rules.md:72`): код модуля видит только свой модуль и платформу приложения (`fe-app`). Логика `streams`, `mentoring`, `courses` его не импортирует. Решение — Р-1: класс переезжает в `fe-app` (там уже `PersonLabel`, `frontend/app/src/person-label.ts`; `fe-app` зависит от `@u7-scl/domain`).
2. **Зависимости в плане (Ф11, задача 2).** Нужны `@u7-scl/fe-profile-chat` у `fe-streams-chat` (`frontend/streams/chat/package.json`) и `fe-courses-chat` (`frontend/courses/chat/package.json`). У `fe-mentoring-chat` (`frontend/mentoring/chat/package.json`) — **не нужна**: вид истории студента кирпич связи не берёт (Р-5), `PersonLabel` — из `fe-app`, он уже в зависимостях. Логические пакеты (`fe-streams`, `fe-mentoring`, `fe-courses`) уже зависят от `fe-app` — новых зависимостей нет.
3. **Пометка временного имени (spec ФР-2) в плане не упомянута.** ФР-2: на экранах первой очереди (ФР-9) временное имя помечено. Сейчас имя выводится строкой как есть:
   - `frontend/streams/chat/src/decide-enrollment-request/enrollment-request.view.ts:26-27`;
   - `frontend/streams/chat/src/decide-group-join/group-request.view.ts:22` (`GroupPerson.label`);
   - `frontend/streams/chat/src/view-stream/stream-card.view.ts:48-49` (`mentorName`);
   - `frontend/streams/chat/src/view-stream-students/stream-students.view.ts:30`;
   - `frontend/mentoring/chat/src/view-student-history/student-history.view.ts:32`.
   Срез включает `PersonLabel` на всех пяти (и на записи/приглашении по Р-3).
4. **«`userId`/`mentorId`/`nick` в данные» (план) — шире нужного.** Профиль человека экраны уже читают, нового чтения нет: `enrollment-request.scode.ts:93`, `group-request.scode.ts:66-72`, `stream-card.scode.ts:166` (`getUsersByIds([mentorId])`), `stream-students.scode.ts:274`, `student-history.scode.ts:161`, `stream-enroll.scode.ts:197`, `stream-invite.scode.ts:82`. В данные идёт один `PersonVo` (`uuid`, `name`, `nick`, `nameSource`, `directChannel`), а не набор полей (Р-2).
5. **`ContactLinks.of(person, communityUrl)` требует адрес сообщества** (`contact-links.ts`, решение Ф10). У `streams` он необязателен (`frontend/streams/logic/src/streams-facts.types.ts:4`, `streamsCodes(facts = {})`). У `courses` фактов нет вовсе (`frontend/courses/logic/src/courses-codes.ts:18`, `coursesCodes()`). Нужны правки фактов (Р-3).
6. **Место `communityUrl` в `stream-enroll` сейчас иное.** Поле `communityUrl` — необязательное, лежит отдельно от `mentor` и выставляется только при ментор-без-ника (`stream-enroll.scode.ts:~165-170`, `enroll-data.ts` поле `communityUrl`). Новый вид его требует всегда, когда есть ментор — оно уходит внутрь `mentor` (Р-2).
7. **Хвосты Ф9–Ф10 к Ф11** решены в Р-8 (оба откладываются; «второй понедельник» нельзя выровнять без правки домена).
8. **Критерий приёмки плана `grep -rn 't.me/\${' frontend`** сейчас ловит `stream-enroll.view.ts:64` и `stream-invite.view.ts:43`; после среза пусто. Тесты `stream-enroll.view.test.ts:226` пишут адрес литералом без `${`, поэтому греп их не ловит — их чистит Р-9.

## Границы

**Создаётся:**
- `frontend/app/src/profile-person.ts` и `profile-person.test.ts` (переезд из `frontend/profile/logic/src/`).
- `frontend/courses/logic/src/courses-facts.types.ts` (`CoursesFacts { communityUrl: string }`).

**Правится:**
- Описание (`platform/ui/src`):
  - `profile/shared/person-data.ts`: + `PersonContactVo` (`{ person: PersonVo, communityUrl }`), `index.ts` — экспорт.
  - `streams/decide-enrollment-request/enrollment-request.screen.ts`, `streams/shared/enrollment-request-data.ts`, `decide-enrollment-request.story.ts`.
  - `streams/decide-group-join/group-request.screen.ts`, `streams/shared/student-group-data.ts` (только `GroupRequestFields`), `decide-group-join.story.ts`.
  - `streams/view-stream/stream-card.screen.ts`, `streams/shared/stream-data.ts` (`mentorName` → `mentor`), `view-stream.story.ts`.
  - `streams/view-stream-students/stream-students.screen.ts`, `view-stream-students.story.ts`.
  - `streams/enroll-in-stream/stream-enroll.screen.ts`, `streams/shared/enroll-data.ts` (`mentor`, `communityUrl`).
  - `mentoring/view-student-history/student-history.screen.ts`, `view-student-history.story.ts`.
  - `courses/answer-invite/stream-invite.screen.ts` (+ при необходимости `invite-data.ts`).
- Код (`frontend/*/logic/src`):
  - `streams`: `decide-enrollment-request/enrollment-request.scode.ts`, `decide-group-join/group-request.scode.ts`, `view-stream/stream-card.scode.ts`, `view-stream-students/stream-students.scode.ts`, `enroll-in-stream/stream-enroll.scode.ts`, `streams-codes.ts`, `streams-facts.types.ts`.
  - `mentoring`: `view-student-history/student-history.scode.ts`.
  - `courses`: `answer-invite/stream-invite.scode.ts`, `courses-codes.ts`.
  - `profile`: только импорты `ProfilePerson` (`view-profile/profile.scode.ts`, `message-recipient.ts`, `write-message/profile-message-received.ncode.ts` и тесты) — на `@u7-scl/fe-app`.
  - Удаляется `profile/logic/src/profile-person.ts` (+ тест) после переноса.
- Виды (`frontend/*/chat/src`):
  - `streams`: `decide-enrollment-request/enrollment-request.view.ts`, `decide-group-join/group-request.view.ts`, `view-stream/stream-card.view.ts`, `view-stream-students/stream-students.view.ts`, `enroll-in-stream/stream-enroll.view.ts`.
  - `mentoring`: `view-student-history/student-history.view.ts`.
  - `courses`: `answer-invite/stream-invite.view.ts`.
- `frontend/app/src/index.ts`: экспорт `ProfilePerson`.
- Пакеты: `frontend/streams/chat/package.json`, `frontend/courses/chat/package.json` (+ `@u7-scl/fe-profile-chat: workspace:*`), `bun.lock` (только строки workspace-зависимостей).
- Оболочка: `runners/u7-bot/src/ui/open-school-bot-codes.ts` — одна строка `coursesCodes({ communityUrl: facts.communityGroup.url })`. Больше ничего в раннере.
- Тестовая обвязка: `frontend/streams/logic/src/streams-*-world.test-kit.ts` (пользователь с `nick`/`nameSource` при необходимости), `streams-test-set.test-kit.ts`, `frontend/courses/logic/src/courses-test-set.test-kit.ts` (+ факты), `courses-invites.test-kit.ts`, `frontend/mentoring/logic/src/mentoring-test-set.test-kit.ts` — без правки, если ему ничего не нужно.
- Снимки: `runners/u7-bot/src/ui/open-school-bot.preview.test.ts.snap` (`bun test -u` по одному файлу, результат просмотреть глазами).
- Тесты затронутых экранов — «Судьба существующих тестов».
- Документы — раздел «Документы».

**Не трогать:**
- `backend/**`, `platform/domain/**` (в том числе `stream`, `user`; `SchoolDay` не вытаскиваем в `contract`), `data/`, `conductor/`, `node_modules/dmg-core|dmg-ui`.
- `frontend/profile/chat/src/shared/contact-links.ts` и `public.ts` (кирпич связи не меняется; его тест тоже).
- `StreamCompareScreenDef`, `GroupOutsidersScreenDef`, уведомления `enrollmentRequested`/`groupJoinRequest`/`studentGroupOutsider`, `GroupPerson` (их ещё используют; вторая очередь входов — вне ФР-9).
- `frontend/mentoring/chat/package.json` (зависимость не нужна, расхождение 2).
- `HistoryCalendar` (Р-8).

## Решения брифа

**Р-1. `ProfilePerson` переезжает в `fe-app`** (UI-30, расхождение 1).
- Файл `frontend/app/src/profile-person.ts`; класс и API (`ProfilePerson.of(user: UserView): PersonVo`) не меняются. Имя оставляем: переименование не даёт выгоды, а правит больше файлов.
- Экспорт из `frontend/app/src/index.ts`; тест `profile-person.test.ts` переезжает вместе с классом (переезд, не новый тест).
- Прежние потребители в `frontend/profile/logic` переходят на импорт из `@u7-scl/fe-app` (их уже три файла и тесты).
- Цена: ноль новых зависимостей, 1 файл-переезд. Основание: `fe-app` — «общий код двух и более модулей» (`docs/architecture/frontend.md:10`); потребителей теперь пять модулей.
- Вариант Б (отвергнут): каждый модуль собирает `PersonVo` сам — пять копий правила «что идёт на экран, а что нет» (приватность `telegramId`).

**Р-2. Что кладём в данные.**
- Новая схема `PersonContactVo = v.object({ person: PersonVo, communityUrl })` в `platform/ui/src/profile/shared/person-data.ts` — пара, с которой работает `ContactLinks.of(person, communityUrl)`. Одно необязательное поле вместо двух связанных (нет рассогласования «человек есть, адреса нет»).
- Где нужна связь с человеком (ник-ссылка, подсказка и кнопка группы) — `PersonContactVo`; где нужно только имя и переход — `PersonVo`:

| Экран | Было | Станет |
|---|---|---|
| `enrollmentRequest` | `studentName?` | `applicant?: PersonContactVo`; `studentName` уходит |
| `groupRequest` | `name?`, `nick?` | `applicant?: PersonContactVo`; `name`/`nick` уходят из `GroupRequestFields` (поля `GroupMemberName`/`GroupMemberNick` остаются у уведомлений) |
| `streamCard` | `mentorName?` | `mentor?: PersonContactVo` |
| `streamEnroll` | `mentor?: { name, nick? }`, отдельное необязательное `communityUrl?` | `mentor?: PersonContactVo`; верхнее `communityUrl` уходит |
| `streamInvite` | `mentor?: { name, nick? }` | `mentor?: PersonContactVo` |
| `streamStudents` | `student.name` (всегда строка, при отсутствии профиля «Студент» кладёт код) | `student.person?: PersonVo`; `NO_NAME` и `name` уходят, «Студент» — в виде |
| `studentHistory` | `studentName?` | `person?: PersonVo` |

- `ProfilePerson.of(user)` кладёт и `directChannel`; экранам входа он не нужен, но поле открытое по умолчанию и безвредное. Усечённого варианта не заводим.
- Имена полей подобраны по роли человека на экране (`applicant`, `mentor`, `person`).
- Примеры: данные примеров собираются из констант с валидными `uuid` (в `enrollment-request-data.ts`, `student-group-data.ts`, `stream-data.ts`).

**Р-3. Связь с человеком — кирпич `ContactLinks`, без правок кирпича.**
- Применяется на пяти экранах, где человек — адресат связи: `enrollmentRequest`, `groupRequest`, `streamCard` (ментор), `streamEnroll` (ментор), `streamInvite` (ментор). Это ровно места ФР-12.
- Вид строит `ContactLinks.of(data.<x>.person, data.<x>.communityUrl)` и вызывает уже существующие методы:
  - ник-строка `appendNick(text)` — сразу под строкой человека (`👤 Студент:`, `👤 Ментор:`, `Кто:`);
  - без ника `appendHint(text)` — отдельным абзацем в конце текста (перед пояснительной фразой экрана, в карточке — перед строкой «Войти в группу»);
  - `links(kit)` — кнопка «👥 Группа сообщества» без ника; в карточке потока идёт перед кнопкой «Войти в группу» (общий список ссылок).
- Имя человека — `PersonLabel.of(person)` из `fe-app`. Для временного имени ник уже в подписи (`· @ник`), строка ника повторит его: допускаем, это известный вопрос Ф8 (`summary.md`, «Для хвостов приёмки»), оценка — на ручной панели Ф12.
- Не добавляем метод «ник или подсказка» в `ContactLinks`: три вызова тривиальны, тест на композицию двух проверенных методов — TST-08.
- Адрес сообщества в данных:
  - `StreamsFacts.communityUrl` — **обязательным** (`streams-facts.types.ts:4`); `streamsCodes(facts: StreamsFacts)` без значения по умолчанию. Вызывающих два (оболочка `open-school-bot-codes.ts:39`, тест-набор `streams-test-set.test-kit.ts:46`), оба уже передают адрес.
  - Фабрики передают его в конструкторы `EnrollmentRequestScreenCode`, `GroupRequestScreenCode`, `StreamCardScreenCode` (как уже у `StreamEnrollScreenCode`; конструктор `communityUrl: string`).
  - `courses`: новый `CoursesFacts` (файл `courses-facts.types.ts`), `coursesCodes(facts: CoursesFacts)`, конструктор `StreamInviteScreenCode(communityUrl)`; оболочка `open-school-bot-codes.ts:38` передаёт `facts.communityGroup.url`; тест-набор `courses-test-set.test-kit.ts:37` — константу.
- Вариант Б (отвергнут): на приглашении только ник-ссылка без запасного пути. Тогда `ContactLinks.of` пришлось бы вызывать без адреса (решение Ф10 «адрес обязателен» нарушается) либо заводить вход «только ник». Выигрыш — не править `courses`; потеря — спек ФР-12 («тот же фрагмент»), у ментора без ника студент остаётся без пути связи. Цена варианта А — три маленькие правки (`CoursesFacts`, оболочка, тест-набор).
- Длинная подсказка без ника (`CONTACT_TEXTS.noNick`) на карточке потока видна каждому зрителю, у чьего ментора нет ника — риск перегрузки карточки; проверить на ручной панели Ф12 (раздел «Риски»).

**Р-4. Действие «👤 Профиль» на пяти экранах входа.**
- Одинаковое определение на каждом экране: `label` «👤 Профиль», `hint` «Посмотреть профиль», `description` — одна фраза о том, чей профиль и что открывает; `to: (): readonly AnyScreenDef[] => [ProfileScreenDef]`.
  - Экраны: `enrollmentRequest`, `groupRequest`, `streamCard`, `streamStudents`, `studentHistory`.
  - Подпись общая, как у уведомления Ф10: человек назван строкой выше; уточнение «ментора»/«студента» не нужно. На ручной панели Ф12 проверить, не путается ли с «👤 Профиль» главного меню.
- Код: `profile: { done: ({ data }) => ProfileScreenDef.at({ userId: <person>.uuid }) }`, где `<person>` — `data.applicant.person`, `data.mentor.person`, `data.student.person`, `data.person`. `CardGuard.required` (как `shown(data)` у `stream-students.scode.ts`) — на случай вызова без человека.
- Доступность: `Visible.when(<person> !== undefined)`. Это наличие данных, а не решение о человеке (DOM-18). Профиль не прочитан (пустой ответ, отказ чтения — ERR-07) — кнопка скрыта, экран открыт.
- Без «не показывать на себя»: ментор, открывший свою карточку потока, получит кнопку на собственный профиль (открывается карточка владельца, ничего не ломается). Правило «не себе» потребовало бы признака в данных; не окупается. На ручной панели Ф12 — оценить.
- Сторис: в `leads` пяти сторис добавляется `ViewProfileStoryDef` — `DecideEnrollmentRequestStoryDef`, `DecideGroupJoinStoryDef`, `ViewStreamStoryDef`, `ViewStreamStudentsStoryDef`, `ViewStudentHistoryStoryDef`. UI-03: переход в чужой модуль допустим на `start` сторис из `leads`; UI-36: цель — `ProfileScreenDef`, `start` `viewProfile`. UI-24 подтверждается переходом.
- Рядов (`ViewRows`) не вводим и существующие не меняем: кнопка отдельной строкой. Пользы от рядов на этих экранах нет (Ф9: «ряды сейчас ноль пользы»), снимок рядов не различает, значит и теста на них нет.
- Кнопки «✉️ Написать» на этих экранах нет (Q-1 Ф10).

**Р-5. История студента и «Студенты потока» — без `ContactLinks`.**
- Это экраны учёбы, а не связи; ФР-12 перечисляет заявку в поток, заявку в группу, карточку потока и места «ник ментора текстом». ФР-9 для истории и «Студентов» требует только вход в профиль. Профиль даёт связь по кнопке.
- Только `PersonLabel` (пометка временного имени, ФР-2) и действие «👤 Профиль». Ник в данных идёт внутри `PersonVo` (нужен `PersonLabel`).
- Следствие: `fe-mentoring-chat` на `fe-profile-chat` не зависит, `communityUrl` в `mentoring` не нужен, `mentoringCodes()` не меняется.
- Фолбэк «Студент» (`stream-students.scode.ts:42`, `:275-276`) и «студент» (`student-history.view.ts:32`) переезжают в вид: нет `person` — слово по умолчанию. Код больше не подставляет текст за вид.

**Р-6. Цена чтений — новых нет, N+1 нет.**
- Каждый из семи экранов уже читает `getUsersByIds` по одному человеку (ссылки в расхождении 4). Меняется только то, что с ответом делает код (`ProfilePerson.of` вместо `.name`/`.nick`).
- «Студенты потока» показывает одного студента с листанием, а не список: одно чтение `getUsersByIds([userId])` на открытие, N+1 невозможен. Охраняет это существующий тест `stream-students.scode.test.ts:702` (`test.each([2, 5, 25])` — «имя — только текущего»), правок не требует.
- `getUser` и чтение ника ментора/студента отдельно не добавляются: ник идёт в том же ответе `getUsersByIds`.

**Р-7. Примеры (D-80, UI-20, лимиты сборки).**
- По одному примеру `temporary` (имя по умолчанию, `nameSource: 'default'`) на каждый вид, который теперь зовёт `PersonLabel`: `enrollmentRequest`, `groupRequest`, `streamCard`, `streamStudents`, `studentHistory`, `streamEnroll`, `streamInvite`. Это единственный способ проверить проводку `PersonLabel` в виде (подпись — снимок).
- По примеру «без ника» там, где есть `ContactLinks` и его нет: `enrollmentRequest`, `groupRequest`, `streamCard` (у `streamEnroll` и `streamInvite` он есть — `withMentorNoNick`, `stream-invite.screen.ts:~131`).
- Существующие примеры переводятся на новую форму данных, подписи и `description` примеров — без «имя/ник» там, где теперь `person`.
- CH-01: длинные примеры (`long` у `enrollmentRequest`, `longDescription` у `streamCard`) обязаны уложиться в лимит сообщения с добавленными строками (ник, подсказка, `communityUrl`). Укладывание проверяет сборка примеров; при переполнении — уменьшить пример, а не `DESCRIPTION_LIMIT` (его правка — отдельное решение).

**Р-8. Кандидаты Ф11 — оба откладываются.**
1. **Второй «понедельник» `HistoryCalendar.mondayOf`** (`frontend/mentoring/logic/src/view-student-history/history-calendar.ts:~95`) при `SchoolDay.weekNumber`: **не включаем**. Основания:
   - `SchoolDay` не экспортируется из `contract` стрима (`grep` по `platform/domain/src/stream/contract.ts` пуст): вынести — правка контракта чужого модуля, вне границ (ARC-04).
   - `weekNumber(at)` даёт номер недели числом, а экрану истории нужны даты понедельника и воскресенья (`WeekPage.from/to`, `calendar.weekPages`). Совпадения вида нет — потребовался бы новый вход в домене.
   - Зоны разные: история считает дни по зоне человека (`LocalZone.of(context.timeZone)`), `SchoolDay` — по зоне школы. Замена сменила бы поведение (границы недели у человека восточнее школы).
   - `mondayOf` — чистая арифметика над строкой `ГГГГ-ММ-ДД`, с `SchoolDay.weekNumber` у неё общее только слово «неделя с понедельника». Дублирования правила нет.
   - Итог: запись в `roadmap/debt` или `summary.md` (за orchestrator): «`mondayOf` и `SchoolDay.weekNumber` — разные операции; свести можно, если домен отдаст `weekStartOf(day)` по зоне пользователя; триггер — третье место, где считается неделя».
2. **Общий класс источников достижений** (`profile.scode.ts` и `profile-message-received.ncode.ts`: четыре чтения и четыре флага, ~8 строк): **не включаем**. Основания:
   - К входам Ф11 не относится: ни один из семи экранов достижений не читает; класс живёт в `frontend/profile/logic`, а Ф11 правит там только импорты.
   - Дубль малый, один владелец правила «отказ декоративного чтения» уже есть — `ProfileAchievements`; разные порты чтения (экран `read` и уведомление `read`) не позволяют вынести без обёртки.
   - Выгода при третьем потребителе (окно, второе уведомление) — тогда окупится. До этого — запись «кандидат» в `summary.md` Ф12.

**Р-9. Судьба тестов — по принципу владельца.** Подробно — раздел «Судьба существующих тестов». Короткое правило для Red: тест, чьё единственное утверждение — текст строки или кнопки, которую держит снимок примера, удаляется; переписываются только тесты с формой данных и поведением кода.

**Р-10. Пакеты.**
- В `package.json` `fe-streams-chat` и `fe-courses-chat` — `"@u7-scl/fe-profile-chat": "workspace:*"` (по образцу `fe-school-chat` → `fe-peer-review-chat`). Импорт — только `@u7-scl/fe-profile-chat/public` (UI-32).
- Симлинки `node_modules/@u7-scl/*` уже есть; нужно обновить `bun.lock` (строки workspace-зависимостей). `bun install` — только если он проходит без сети и без правок чужих зависимостей; если падает (напр. зависимости `git+ssh` у `dmg-*`) — эскалация, `bun.lock` руками не править.
- `ProfileScreenDef` и `ViewProfileStoryDef` берутся из `@u7-scl/ui` (описание), не из пакетов фронта (`platform/ui/src/index.ts:98-103` уже экспортирует).

**Р-11. Генератор.** Не нужен: новых экранов и сторис нет, только правки существующих (`bun run gen` не запускать).

**Р-12. e2e в Ф11 нет.** Проводку «ментор → заявка → профиль → отзывы» по плану берёт Ф12 (`plan.md`, Ф12, задача e2e). Ф11 на боевой сборке `visible` и подключения не меняет (действия — на уже подключённых экранах; профиль доступен по `allowAll`). Существующие e2e проходят: текстовых утверждений об изменяемых строках в `runners/u7-bot/tests/e2e` нет (греп по «👤 Студент»/«👤 Ментор»/«Вопросы по записи»/«Кто:»/«t.me/» — пусто).

## Шаги

1. **`dmg-test-designer` (Sonnet, high) — Red.**
   - Переезд `ProfilePerson`: тестировщик переносит только тест `profile-person.test.ts` в `frontend/app/src/` (красный до Green — класса там ещё нет) и правит импорты `ProfilePerson` в тестах `frontend/profile/logic` на `@u7-scl/fe-app`; класс переносит автор (прод-код — не тестировщика; поправка orchestrator).
   - Данные и логика: по таблице «Сценарии тестов и владельцы». Править ожидания форм данных существующих тестов; новые тесты — только строки таблицы.
   - Судьба существующих тестов — по таблице ниже; удаления с записью «что защищал → где покрыто».
   - Тестовые миры (`streams-*-world.test-kit.ts`, `courses-invites.test-kit.ts`) — дополнить `nick`/`nameSource` только там, где без этого не собрать класс входа.
   - Подтвердить красный прогон по каждому новому и изменённому файлу.
   - Не писать тестов на текст строк (снимки), ссылку-ник (`contact-links.test.ts`), пометку временного имени (`person-label.test.ts`), состав модулей.
2. **`dmg-ui-author` (Sonnet) — Green.** Объём (7 экранов, факты, пакеты, `bun.lock`) — не для flash (решение orchestrator).
   - `PersonContactVo`, схемы данных, действия, `leads`, примеры (Р-7).
   - Код пяти экранов + приглашение/запись; факты (`StreamsFacts` обязателен, `CoursesFacts`, оболочка); виды на `PersonLabel`/`ContactLinks`; пакеты; `bun.lock`.
   - `bun run graph && bunx dmg-core docs gen`; снимки `bun test -u` по `open-school-bot.preview.test.ts`, дифф снимков просмотреть глазами (изменяются все примеры семи экранов + новые).
   - `bun run check`, `bun run arch:check`. Числа графа до/после — в отчёт.
3. **`dmg-reviewer` (Opus, high).**
   - Граф среза («Читаемость графа»), UI-30/31/32/36, DOM-18, приватность (`telegramId`), лишние тесты по таблице, ux § 9 («строки владельца и других одинаковы» неприменимо — проверить, что пометка временного имени и ник одинаковы для всех читателей), ручные проверки Ф12 из «Рисков».

## Было → станет

### Описание (`platform/ui`)

| Было | Станет |
|---|---|
| `PersonVo` + `MessageFormData { person, communityUrl }` (`profile/shared/person-data.ts`, `message-data.ts`) | + `PersonContactVo { person: PersonVo, communityUrl }` (форма данных входов); `MessageFormData` не трогаем |
| `EnrollmentRequestFields.studentName` (`enrollment-request-data.ts:10`) | `applicant?: PersonContactVo` |
| `GroupRequestFields { name, nick, … }` (`student-group-data.ts:24`) | `applicant?: PersonContactVo`, остальное то же |
| `StreamCardFields.mentorName?` (`stream-data.ts:29`) | `mentor?: PersonContactVo` |
| `StreamEnrollFields.mentor {name,nick?}`, `communityUrl?` (`enroll-data.ts`) | `mentor?: PersonContactVo`; `communityUrl` уходит |
| `StreamInviteScreenDef.data.mentor {name,nick?}` (`stream-invite.screen.ts:59-65`) | `mentor?: PersonContactVo` |
| `StreamStudentsScreenDef.data.student.name: string` (`stream-students.screen.ts:172`) | `student.person?: PersonVo`; `name` уходит |
| `StudentHistoryScreenDef.data.studentName?` (`student-history.screen.ts:148`) | `person?: PersonVo` |
| 5 экранов без перехода в профиль | + действие `profile` (Р-4) у `enrollmentRequest`, `groupRequest`, `streamCard`, `streamStudents`, `studentHistory` |
| `leads` пяти сторис без профиля (`decide-enrollment-request.story.ts:28` и аналоги) | + `ViewProfileStoryDef` |
| Примеры: `studentName`, `mentorName`, `name`/`nick`, `mentor { name, nick }` | `applicant`/`mentor`/`person` по Р-2; + `temporary`, `noNick` (Р-7) |

### Код (`frontend/*/logic`)

| Было | Станет |
|---|---|
| `ProfilePerson` в `frontend/profile/logic/src/profile-person.ts` | в `frontend/app/src/profile-person.ts`, экспорт `@u7-scl/fe-app` |
| `EnrollmentRequestScreenCode.load`: `studentName: name` (`enrollment-request.scode.ts:93-103`) | `applicant: { person: ProfilePerson.of(user), communityUrl }` при найденном профиле; конструктор `(communityUrl)`; `actions.profile`, `availability.profile` |
| `GroupRequestScreenCode.load`: `name`, `nick` (`group-request.scode.ts:70-71`) | `applicant`; конструктор `(communityUrl)`; `actions.profile`, `availability.profile` |
| `StreamCardScreenCode`: `mentorName` (`stream-card.scode.ts:181`, `:211`) | `mentor`; конструктор `(communityUrl)`; `actions.profile`, `availability.profile` |
| `StreamStudentsScreenCode.nameOf` возвращает строку с запасным `NO_NAME` (`:42`, `:272-277`) | возвращает `PersonVo \| undefined`; `NO_NAME` удалён; `actions.profile` (на `userId` показанного студента), `availability.profile` |
| `StudentHistoryScreenCode.nameOf` возвращает имя (`:154-165`) | возвращает `PersonVo \| undefined`; `actions.profile`, `availability.profile` |
| `StreamEnrollScreenCode.mentorOf` кладёт `{ name, nick? }` и условный `communityUrl` (`stream-enroll.scode.ts:~165-170`, `:194-208`) | `mentor: { person: ProfilePerson.of(user), communityUrl }` при прочитанном профиле, иначе поля нет |
| `StreamInviteScreenCode.load`: `mentor { name, nick? }` (`stream-invite.scode.ts:93-101`) | то же `{ person, communityUrl }`; конструктор `(communityUrl)` |
| `StreamsFacts.communityUrl?` и `streamsCodes(facts = {})` (`streams-facts.types.ts:4`, `streams-codes.ts`) | обязательное, без значения по умолчанию; `facts.communityUrl` в 4 конструктора (+ `StreamEnroll`) |
| `coursesCodes()` | `coursesCodes(facts: CoursesFacts)` |

### Канал (`frontend/*/chat`)

| Было | Станет |
|---|---|
| `enrollment-request.view.ts:26-27`: `👤 Студент: {studentName}` | `👤 Студент: {PersonLabel}` + ник-строка (есть ник) или подсказка в конце + `links` |
| `group-request.view.ts:22`: `Кто: {GroupPerson.label(name,nick)}` | `Кто: {PersonLabel}` + ник-строка/подсказка + `links`; `GroupPerson` в этом виде не используется |
| `stream-card.view.ts:48-49`: `👤 Ментор: {mentorName}` | `👤 Ментор: {PersonLabel}` + ник-строка; без ника — подсказка и кнопка группы (перед «Войти в группу») |
| `stream-students.view.ts:30`: `{mark} {student.name}` | `{mark} {person ? PersonLabel : 'Студент'}` |
| `student-history.view.ts:32`: `— {studentName ?? 'студент'}` | `— {person ? PersonLabel : 'студент'}` |
| `stream-enroll.view.ts:62-68`: `ментору: {name} (t.me/{nick})`, иначе ссылка «в сообществе школы» | `ментору: {PersonLabel}` + ник-строка (есть ник) или подсказка + кнопка группы (нет ника) |
| `stream-invite.view.ts:41-45`: `👤 Ментор: {name} (t.me/{nick})` | `👤 Ментор: {PersonLabel}` + ник-строка/подсказка + `links` |
| `STREAM_ENROLL_TEXTS.communityAsk` (`enroll-data.ts:~36`) | не используется после среза — удалить (остальные ссылки на `mentorAsk` остаются) |

### Оболочка

| Было | Станет |
|---|---|
| `coursesCodes()` (`open-school-bot-codes.ts:38`) | `coursesCodes({ communityUrl: facts.communityGroup.url })` |
| Остальное | без изменений: набор, реестры и `OpenSchoolBotViews` подключают модули целиком |

## Сохраняемое поведение

- Профиль не прочитан (пустой ответ, отказ `getUsersByIds`, ERR-07) — экран открыт, строки человека нет, кнопки «👤 Профиль» нет. Тексты «Студент»/«студент» остаются в виде.
- Решённая заявка в поток (`pending: false`) — без человека, без ника и без кнопки профиля, как сегодня без имени.
- Управляющий потоком (`canManage`) не видит ментора на экране записи: `mentor` не читается (`stream-enroll.scode.ts:~155` — управляющий).
- Заявка в группу в любом статусе показывает человека, если профиль есть (`approved`/`declined` в снимках — «Кто:…»).
- Остальные действия экранов, порядок, подтверждения, отказы, `catches`, `refresh`, листание «Студентов» и фильтр «выбывшие» — без изменений.
- Права: «Профиль» открывает любой зарегистрированный (spec, решение 5); `GetUsersByIdsUcDef` — `allowAll`, как до среза.
- Уведомления `enrollmentRequested`, `groupJoinRequest`, `studentGroupOutsider` и «Участники без основания» — без изменений (имя/ник как раньше).

## Внешние зависимости

- **Def чужих модулей (читаются, правок нет):**
  - `user`: `GetUsersByIdsUcDef` (уже читается семью экранами).
  - `stream`: `GetStreamUcDef`, `ListEnrollmentRequestsUcDef`, `GetGroupJoinRequestUcDef`, `GetStudentProgressUcDef`, `GetStreamProgressUcDef`, `GetStudentHistoryUcDef` — без изменений.
- **Описание чужого UI-модуля:** `ProfileScreenDef` (`params.userId`) и `ViewProfileStoryDef` из `@u7-scl/ui`.
- **Кирпичи:**
  - `ContactLinks` — `@u7-scl/fe-profile-chat/public` (канал → канал, UI-32).
  - `PersonLabel`, `ProfilePerson` — `@u7-scl/fe-app`.
- **Inbound:** вызывающих извне нет; `profile` получает входы из пяти сторис.
- **Платформа (`dmg-ui` 0.25.0, не править):** блокеров нет.

## Сценарии тестов и владельцы

| Поведение | Владелец | Файл | Сценарии (классы входа) |
|---|---|---|---|
| Сборка человека для экрана (приватность `telegramId`, необязательные поля) | `ProfilePerson` | `frontend/app/src/profile-person.test.ts` | переезд существующего теста; новых нет |
| Человек и адрес сообщества в данных входа | scode экрана | существующий тест данных каждого из 7 экранов | правка ожидания: `person` равен `ProfilePerson.of(запись)`, `communityUrl` — из конструктора; профиль не прочитан (пусто / отказ) — поля нет (существующие тесты, формы заменить) |
| Действие «Профиль»: виден при известном человеке, скрыт без него; ведёт на `ProfileScreenDef` с `userId` человека | scode экрана | 5 файлов: `enrollment-request.scode.test.ts`, `group-request.scode.test.ts`, `stream-card.scode.test.ts`, `stream-students.scode.test.ts`, `student-history.scode.test.ts` | в каждом: один `test.each` доступности (человек известен — доступно; не прочитан — скрыто; для заявки в поток ещё «решена» — скрыто) и один тест перехода (`done` → `profile` с `userId` человека, не записи студента/заявки!). Итого ≈ 10 тестов |
| «Студенты потока»: нет `person` — поля `name` нет, «Студент» не подставляется кодом | scode | `stream-students.scode.test.ts:259`, `:641` | переписать оба ожидания (`person` отсутствует); ветки «нет профиля» и «отказ чтения» остаются как две причины (см. судьбу) |
| Число чтений «Студентов» | scode | `stream-students.scode.test.ts:702` | без правок (сторож N+1) |
| Ник-ссылка, подсказка без ника, кнопка группы | `ContactLinks` | `frontend/profile/chat/src/shared/contact-links.test.ts` | без правок |
| Пометка временного имени | `PersonLabel` | `frontend/app/src/person-label.test.ts` | без правок |
| Тексты строк, порядок, кнопка «👤 Профиль», кнопка «👥 Группа сообщества (url)», пометка на `temporary` | снимки `ExamplePreview` | `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | + примеры Р-7 (по `temporary` — 7, `noNick` — 3); существующие снимки 7 экранов обновляются; тестов вида нет |
| Подключение пакетов, `leads`, переходы между модулями | `arch:check` | — | UI-24, UI-30/31/32, UI-36, UI-37; тестов нет |
| Состав действий и пакетов | `docs/state` (DOC-11) | — | тест состава не пишем |

**Не тестируем:**
- тексты строк «Ментор:», «Студент:», «Кто:», пометку временного имени, подсказку без ника, подпись «👥 Группа сообщества» (снимки; `PersonLabel`, `ContactLinks`);
- что ник — ссылка на `t.me`: правило кирпича (`contact-links.test.ts`), строка с ником в виде видна снимком; греп-критерий 1 ловит возврат к `t.me/${`;
- ряды кнопок (рядов нет);
- свойства Def (`label`, `description`, `to`), состав действий и сторис, `leads` — `arch:check`;
- отказ `ProfileScreenDef` для несуществующего `userId` — тест экрана `profile`;
- `ProfilePerson` отдельно на каждом экране (транзит — `profile-person.test.ts`; на экране проверяем только, что `person` собран им: сравнение с `ProfilePerson.of(запись)`, не с полным литералом);
- `communityUrl` пустой/кривой — адрес из `facts` приходит из конфигурации раннера (`config.test.ts`);
- decided-ветки там, где у экрана уже есть тест «решена — действий решения нет»: проверка скрытия `profile` входит в тот же `test.each`.

**Оценка (сигнал).**
- Новых тестов ≈ 10 (профиль-действие ×5 × 2) + 0 на переезд.
- Удалений ≈ 10–12 (таблица ниже).
- Итог числа тестов: около нуля или ниже. Рост без нового поведения не ожидается.
- Новых снимков ≈ 10 (7 `temporary` + 3 `noNick`); существующих обновляется ≈ 45 (примеры семи экранов).

## Судьба существующих тестов

| Файл:тест | Решение | Что защищал → где покрыто / почему |
|---|---|---|
| `frontend/profile/logic/src/profile-person.test.ts` | перенос (git mv) в `frontend/app/src/` | приватность `telegramId` и ролей, необязательные поля → тот же тест на новом месте |
| `frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.test.ts:228` «ментор с ником — … (t.me/<ник>)» | удалить | формат старой строки с адресом в тексте → снимок `streamEnroll withMentor`; ник-ссылка — `contact-links.test.ts` |
| то же `:237` «ника нет, есть communityUrl — ссылка на сообщество» | удалить | ссылка на сообщество без ника → снимок `streamEnroll withMentorNoNick` (адрес виден как «(url)» кнопки) |
| то же `:254` «ментора в данных нет — строки нет» | удалить | отсутствие строки → снимки `openKey`/`openJoin` без строки про ментора |
| то же `:259-270` `test.each` «строка есть: идущий поток / заявка подана / выбыл / записан» | оставить, переписать данные (`mentor: { person, communityUrl }`, текст строки по новой форме) | класс входа «строка про ментора не зависит от состояния записи» — снимки показывают её только на нескольких состояниях |
| `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:548-609` (6 тестов о `mentor`/`communityUrl`) | переписать, часть слить | `mentor` = `{ person, communityUrl }`; `getUsersByIds` по `mentorId` потока; профиль не прочитан (отказ/пусто) — `mentor` нет; управляющий — `mentor` нет и профиль не читается; удалить: «у профиля нет ника — `communityUrl` в данных» (`:559`) и «есть ник — `communityUrl` нет» (`:565`) — отменённое поведение (адрес теперь внутри `mentor` всегда) |
| `stream-enroll.scode.test.ts:92`, `:135`, `:158` (`mentor: { name }`, `communityUrl`) | правка ожиданий | форма данных |
| `frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts:83-139` | правка ожиданий (`:91`, `:109`); тесты `:106`, `:122` оставить | форма `applicant`; «профиль пуст» и «отказ чтения» — две причины одного исхода, обе нужны (ERR-07) |
| `enrollment-request.scode.test.ts:192`, `:205` (доступность решения) | оставить | не затронуты |
| `frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts:60-120` | правка ожиданий (`:61`, `:80`, `:92`, `:103`) | форма `applicant`; «нет ника» теперь класс `ProfilePerson` → тест `:80` («у профиля нет ника — данные без ника») удалить: защищал отсутствие поля `nick` → `profile-person.test.ts` (необязательные поля) |
| `frontend/streams/chat/src/decide-group-join/group-request.view.test.ts:33`, `:44`, `:54`, `:60-81` (5 прогонов) | удалить | точные строки «Кто: Имя (@ник)», порядок строк, «имя без скобок», «нет профиля», итог принято/отклонено → снимки `groupRequest pending / noProfile / approved / declined` и новые `noNick`, `temporary` |
| то же `:84` «момент — по зоне школы на границе суток» и `:93` «данных нет — только подпись» | оставить | класс «23:30 UTC — уже следующие сутки» снимок не различает; `data === undefined` — не пример |
| `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:96`, `:180`, `:195` | правка | `mentorName: MENTOR_NAME` → `mentor: { person: ProfilePerson.of(запись), communityUrl }`; `'mentorName' in data` → `'mentor' in data`; `:180`/`:195` остаются (две причины «профиль не прочитан») |
| `frontend/streams/chat/src/view-stream/stream-card.view.test.ts` | без правок | про ментора утверждений нет (проверено); ряды `about`/`manage`/`exits` не меняем |
| `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts:205-241` (блок: `name`), `:259`, `:641` | правка | ожидание `name` → `person`; `:259`/`:641` — «нет `person`» (две причины: пустой ответ и отказ чтения), оставить оба |
| `stream-students.scode.test.ts:702` «число чтений» | без правок | сторож N+1 |
| `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts:128-140` («заголовок блока — значок имя и место i/N», «единственный студент») | правка данных (`person`), тест `:136` («место из одного — `1/1` не рисуется») оставить; `:128` — только если проверяет подпись имени, тогда удалить (дубль снимка `streamStudents studying`); оставить проверку места «i/N» | место «i/N» из `index/total` — снимки показывают его на примерах `studying`/`single`; решает Red по факту: удалить тест, если он сводится к строке `🏃 Имя  2/3` |
| `frontend/mentoring/logic/src/view-student-history/student-history.scode.test.ts:166`, `:206`, `:221`, `:419` | правка | `studentName` → `person` (`ProfilePerson.of`), `'studentName' in data` → `'person' in data` |
| `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:42` «заголовок с именем, поток, «Страница» нет» | удалить | заголовок и «Поток: …» → снимок `studentHistory full`; «Страница» отсутствует → снимок `full`/`removed` без строки |
| то же `:51` «имени нет — «студент»; страниц несколько — «Страница k из n»» | оставить, разделить мысленно: часть «страниц несколько» → снимок `paged`; часть «имени нет» нужна только если нет примера без человека | Red: добавить пример `noPerson` (человека нет) вместо теста; тогда тест удалить целиком; «студент» при пустом `person` держит снимок |
| `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts:109`, `:141` | правка | `mentor` по новой форме; заголовок `:124` убрать «у ментора нет ника — ключа nick нет» (класс `ProfilePerson`) |
| `stream-invite.scode.test.ts:150`, `:157` | оставить | две причины «профиль не прочитан» |
| `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts` | без правок | про ментора тестов нет (проверено): условие записи |
| `frontend/profile/logic` тесты (`profile.scode.test.ts`, `message-recipient.test.ts`, `…ncode.test.ts`) | правка импорта `ProfilePerson` | поведение не меняется |
| `contact-links.test.ts`, `person-label.test.ts`, `direct-channel-gate.test.ts` | без правок | кирпичи не затронуты |
| `runners/u7-bot/tests/e2e/*` | без правок | утверждений о строках среза нет |
| тесты состава модулей, UC, набора | не пишем | `grep -rn "StreamsUiModuleDef\|OpenSchoolUiSetDef.modules" --include=*.test.ts frontend runners platform scripts` — тестов состава нет; состав держат `docs/state` (DOC-11) и `arch:check` |
| `streams-test-set.test-kit.ts`, `courses-test-set.test-kit.ts` | дополнить | передача `communityUrl` в фабрики кода (courses — новая) |

## Читаемость графа

1. **Входы.**
   - `leads`: `decideEnrollmentRequest`, `decideGroupJoin`, `viewStream`, `viewStreamStudents`, `viewStudentHistory` → `openSchoolUi/profile/viewProfile` (5 рёбер).
   - `leadsTo`: `enrollmentRequest/profile`, `groupRequest/profile`, `streamCard/profile`, `streamStudents/profile`, `studentHistory/profile` → `openSchoolUi/profile/profile` (5 рёбер).
   - `includes`: экран → новое действие (5).
   - Новых `reads`, `invokes`, `catches` нет.
2. **Достижимость (UI-07).** Не меняется: все экраны достижимы по прежним входам. `profile` получает новые входы из пяти сторис; в UI-37 `profile` — раздел (вход из меню), нарушения нет.
3. **Чего граф не покажет — способ узнать:**
   - что `userId` в адресе — это `uuid` человека, а не запись студента или заявки: `description` действия и тест перехода;
   - что кнопка скрыта без человека: `availability` в тесте; `description` действия;
   - что ссылка на ментора/студента — через `ContactLinks`: описание экрана и снимки; в графе пакетные зависимости `fe-streams-chat → fe-profile-chat` (UI-32 видит `arch:check`);
   - где `communityUrl` берётся из фактов: JSDoc фабрики `streamsCodes`/`coursesCodes`.
4. **Числа.** До: 684 узла, 1202 ребра (сверено). Ожидание: +5 узлов (действия) ≈ 689; рёбра +15 (`includes` 5, `leadsTo` 5, `leads` 5) ≈ 1217. Автор приносит числа после `bun run graph` и объясняет расхождение.
5. **UI-37.** Новых модулей нет.

## Открытые вопросы

Стратегических нет. Решено в брифе как тактика (переиграть дёшево):
- перенос `ProfilePerson` в `fe-app` (Р-1) — иначе UI-30;
- отказ от `ContactLinks` на истории и «Студентах» (Р-5);
- два кандидата Ф9–Ф10 отложены (Р-8) — запись в долг/`summary.md` за orchestrator;
- кнопка «👤 Профиль» без правила «не себе» (Р-4) и подпись общая на всех экранах — проверка на ручной панели Ф12.

Правки плана и spec для orchestrator:
- план Ф11, задача 2: зависимость `fe-mentoring-chat` не нужна (расхождение 2); добавить «перенос `ProfilePerson` в `fe-app`»;
- план Ф11, критерий: к греп-пункту добавить п. 2–4 критериев ниже;
- `summary.md`, «Для хвостов приёмки»: строки Ф9 (`mondayOf` — «в Ф11») и Ф10 (общий класс источников достижений) заменить на «рассмотрено в Ф11, отложено» с ссылкой на Р-8.

## Правила (ID `rules.md`)

- `dmg-ui`: UI-03, UI-07, UI-14, UI-20, UI-24, UI-28…UI-34 (UI-30 — код модуля не берёт чужой модуль; UI-31, UI-32 — канал → `public.ts`), UI-36, UI-37, CH-01, NM-01 (`scripts/ui-file-names.test.ts`).
- `dmg-core` и проект: ARC-04, ARC-12, CODE-01, CODE-02, CODE-04, TST-01, TST-04, TST-05, TST-06, TST-08, TST-09, DOC-11, DOM-18 (решение о человеке — не по полю данных; «есть человек» — наличие данных), ERR-07 (декоративное чтение).
- Решения: D-OS-8 (общий код — `fe-app`), D-OS-10, D-UI-120 (`public.ts`), D-80 (примеры).
- Ограничения кода: типы — в `*.types.ts` (`CoursesFacts`); ООП, свободных функций нет; «Р-N»/«Q-N»/«бриф» в коде и тестах запрещены; `D-NN` — в первом предложении JSDoc; JSDoc Def не пересказывает `description`; моки — `mock<X['method']>`; у `Ar` нет геттеров.

## Документы

Срез `dmg-core` и `dmg-ui` не правит; `bun run docs:impact` не нужен.
- `bun run graph && bunx dmg-core docs gen`: страницы семи экранов, сторис, модулей `streams`, `mentoring`, `courses`, `profile`; `bunx dmg-core docs gen --check` — без расхождений.
- `docs/architecture/frontend.md:10` и `docs/architecture/ui-module.md:61`: в список общего кода `fe-app` добавить `ProfilePerson` (`PersonLabel`-исключение для слов чата — не расширяется: `ProfilePerson` слов чата не содержит).
- `frontend/streams/logic/src/streams-facts.types.ts` — комментарий поля: «обязателен: вопросы по записи и связь с человеком».
- Ф12 (`documentarian`): `platform/ui/docs/profile.md` — входы из семи экранов; `docs/ux.md` § 9 — пометка временного имени на входах; `roadmap/my-profile.md` — вторая очередь входов осталась без изменений.
- Ф12 (хвосты): записи `summary.md` по Р-8 (два кандидата); ручная панель по «Рискам».

## Критерии приёмки

Поведение проверяется на одном уровне; греп «пусто» — с `--exclude=*.test*`, где иное не сказано.
1. **Критерий 5 spec — все входы.**
   - Код пяти экранов: «Профиль» скрыт без человека и ведёт на `ProfileScreenDef` с `userId` человека — 5 тестов (`scode`).
   - Тексты, кнопка «👤 Профиль», ник и «Группа сообщества» — снимки.
   - Сторис и переходы — `bun run arch:check` зелёный (UI-24, UI-30, UI-31, UI-32, UI-36).
2. **Ник ментора — ссылкой, без `t.me/` в тексте.** `grep -rnF 't.me/${' frontend platform --include=*.ts --exclude=*.test*` — пусто; в семи видах нет `.nick`, `studentName`, `mentorName`: `grep -nE "\.nick|studentName|mentorName|mentor\.name|applicant\.name|data\.name" frontend/streams/chat/src/decide-enrollment-request/enrollment-request.view.ts frontend/streams/chat/src/decide-group-join/group-request.view.ts frontend/streams/chat/src/view-stream/stream-card.view.ts frontend/streams/chat/src/view-stream-students/stream-students.view.ts frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.ts frontend/courses/chat/src/answer-invite/stream-invite.view.ts frontend/mentoring/chat/src/view-student-history/student-history.view.ts` — пусто.
3. **Слои и пакеты.**
   - `grep -rnE "@u7-scl/fe-profile['\"/]" frontend/streams frontend/mentoring frontend/courses --include=*.ts --include=package.json` — пусто (логика не берёт `fe-profile`).
   - `grep -rn "fe-profile-chat" frontend/streams/chat/package.json frontend/courses/chat/package.json` — по одной строке; в `frontend/mentoring/chat/package.json` — пусто.
   - Импорт кирпича: `grep -rn "fe-profile-chat" frontend/streams/chat/src frontend/courses/chat/src --include=*.ts --exclude=*.test*` — только `…/public`.
4. **Приватность.** `grep -rn "telegramId" frontend/streams frontend/mentoring frontend/courses platform/ui/src/streams platform/ui/src/mentoring platform/ui/src/courses --exclude=*.test* --exclude=*test-kit*` — пусто.
5. **Старое убрано.** `grep -rn "NO_NAME\|mentorName\|studentName" frontend/streams/logic/src frontend/streams/chat/src frontend/mentoring platform/ui/src/streams platform/ui/src/mentoring/view-student-history --exclude=*.test*` — пусто (кроме уведомления, у которого `studentName` в `ENROLLMENT_REQUEST_EXAMPLE` — проверить, что остаётся только в нём); `communityAsk` в `platform/ui/src/streams/shared/enroll-data.ts` удалён.
6. **Фабрики.** `streamsCodes` без значения по умолчанию; `grep -rn "coursesCodes()" frontend runners` — пусто (всюду с фактами).
7. **Переезд.** `ls frontend/profile/logic/src/profile-person*` — нет; `grep -rn "'\./profile-person'\|\"\./profile-person\"\|\.\./profile-person" frontend/profile` — пусто; `frontend/app/src/index.ts` экспортирует `ProfilePerson`.
8. **Код и тесты чисты.** `grep -rnE "Р-[0-9]+|Q-[0-9]+|брифа" <изменённые файлы среза>` — пусто (включая тесты); `grep -rn "'Без имени'" platform/ui/src frontend --exclude=*.test*` — не новее среза (в метках примеров; критерий Ф7 не нарушается: подпись примера `temporary` — не значение).
9. **Границы.** `git diff --stat`: без `backend/`, `data/`, `platform/domain/`, `conductor/`, `frontend/profile/chat/src/shared/contact-links.ts` и `public.ts`, `frontend/mentoring/chat/package.json`; в раннере только `open-school-bot-codes.ts`.
10. **Граф и состав.** `bun run arch:check` зелёный; `bun run graph` — числа до/после (684/1202 → ≈689/≈1217) в отчёт; `bunx dmg-core docs gen --check` — расхождений нет; `scripts/ui-file-names.test.ts` зелёный.
11. **Тесты.** `bun run check` зелёный; число тестов — сигнал (ожидание: около нуля, +≈10 новых, −≈10–12 удалённых по таблице); у каждого удаления есть строка «что защищал → где покрыто».
12. **Снимки.** `bun test -u` прогнан только по `open-school-bot.preview.test.ts`; дифф просмотрен: изменились только примеры семи экранов и добавлены `temporary`/`noNick`.

## Риски

- **`bun install` и `bun.lock`.** Добавление `workspace:*` требует обновить lock. Ф4 отмечал падение `bun install` из-за пакетов из git (`discussion.md` кандидат). Не проходит — эскалация, lock руками не править.
- **Лимит сообщения карточки потока (CH-01).** Описание обрезается по 3000 знаков (`stream-card.view.ts:6-9`, `DESCRIPTION_LIMIT`), к строкам карточки добавляются ник-строка и абзац подсказки (≈ 200 знаков). Пример `longDescription` может не уложиться — уменьшить пример или предел (второе — отдельное решение Нурболата-через-orchestrator; по умолчанию — пример).
- **Дубль ника у временного имени:** `PersonLabel` («· @ник») и строка «💬 Ник: @ник». Допущено (Р-3), оценка на ручной панели Ф12 (как открытый вопрос Ф8).
- **Подсказка «Ника нет…» на карточке потока** показывается каждому зрителю при менторе без ника (абзац в сообщении каталога). Перегруз — на панели Ф12; запасной вариант — подсказка только на экранах решений, а на карточке — одна кнопка группы.
- **Кнопка «👤 Профиль» без «не себе».** Ментор на своей карточке увидит её. Допустимо, проверить на панели.
- **Подпись «👤 Профиль»** на экранах входа совпадает с дверью главного меню; различает контекст (человек назван строкой выше). Переименование — одна константа на экран.
- **Параллельный трек `test-audit-u7`** (`frontend/`, `runners/u7-bot/src/ui`): проверено — `main` не сдвинулся с базы `47d0354`. Перед Green — `git log main`, `herald inbox`; `docs/state` и снимки при конфликте перегенерировать.
- **Тестовые миры.** Пять `*-world.test-kit.ts` (streams/courses/mentoring) строят пользователей по-своему; если запись без `nameSource`/`nick` не позволяет собрать «временное имя» и «без ника» — расширить мир минимально, не плодить новых обвязок.
- **Цена чтений:** без роста (Р-6); триггер пересмотра — появление в «Студентах» списка с именами всех студентов (тогда `getUsersByIds` один раз на список, а не на строку).

## Отчёты

### Red — dmg-test-designer

Red готов, прод-код не тронут. Все `*.scode.test.ts` и `profile-person.test.ts` красные на уровне модуля: нет экспорта `ProfilePerson` из `@u7-scl/fe-app`. По существу изменённых и новых утверждений я их не проверил: ни один тест не дошёл до выполнения. Временную копию класса в `fe-app` для проверки я сделал, но классификатор прав её запретил, и я не стал обходить запрет.

## Файлы

**Перенос `ProfilePerson`**
- `frontend/app/src/profile-person.test.ts` — перенесён из `frontend/profile/logic/src/` (2 теста, поведение прежнее).
  - Импорт `personOf` из обвязки профиля заменён локальной записью `UserView` с теми же полями. `fe-app` не может брать обвязку чужого модуля (UI-30).
  - Старый файл удалён.
- `frontend/profile/logic/src/message-recipient.test.ts` — импорт `ProfilePerson` теперь из `@u7-scl/fe-app`. Остальные тесты профиля `ProfilePerson` не импортируют.

**Тесты кода** (`frontend/*/logic/src`)
- `streams/decide-enrollment-request/enrollment-request.scode.test.ts` — форма `applicant`; блок «Профиль».
- `streams/decide-group-join/group-request.scode.test.ts` — форма `applicant`; блок «Профиль».
- `streams/view-stream/stream-card.scode.test.ts` — форма `mentor`; блок «Профиль».
- `streams/view-stream-students/stream-students.scode.test.ts` — `student.person`; блок «Профиль».
- `streams/enroll-in-stream/stream-enroll.scode.test.ts` — `mentor: { person, communityUrl }`.
- `mentoring/view-student-history/student-history.scode.test.ts` — `person`; блок «Профиль».
- `courses/answer-invite/stream-invite.scode.test.ts` — `mentor: { person, communityUrl }`.

**Тесты видов** (`frontend/*/chat/src`)
- `streams/chat/.../stream-enroll.view.test.ts`, `group-request.view.test.ts`, `stream-students.view.test.ts`.
- `mentoring/chat/.../student-history.view.test.ts`.

**Тестовые обвязки**
- `streams-world.test-kit.ts`: `mentorView()` и `requestProfiles()` стали публичными. Они нужны, чтобы собрать ожидание `ProfilePerson.of(запись)`.
- `streams-group-world.test-kit.ts`: экспорт `profileOf` и `PersonSeed`.
- `streams-students-world.test-kit.ts`: новый экспорт `studentProfileOf(i, name)`. Литерал записи вынесен из `answer`. Роль `'STUDENT'` заменена на `'GUEST'`: `'STUDENT'` не входит в тип ролей, и `tsc` на этом упал.
- `mentoring-world.test-kit.ts`: экспорт `profileOf(uuid, name)`, литерал вынесен.
- `courses-test-set.test-kit.ts`: константа `COMMUNITY_URL` и `coursesCodes({ communityUrl: COMMUNITY_URL })`.
- `streams-test-set.test-kit.ts`: правок не нужно, адрес он уже передаёт.

## Тесты в числах

| | Определений | Что |
|---|---|---|
| Новые | 16 | «Профиль»: enrollment-request 4 (доступен; скрыт при решённой заявке; скрыт при пустом профиле; переход), group-request 3 (`test.each` из 3 статусов, скрыт, переход), stream-card 3, stream-students 3, student-history 3 |
| Изменённые | 19 | enrollment-request 3, group-request 3, stream-card 3, stream-students 4, stream-enroll.scode 4 (3 данных + блок ментора), student-history 3, stream-invite 2, stream-enroll.view `test.each` 1 (данные и текст строки), message-recipient (импорт) |
| Перенесённые | 2 | `profile-person.test.ts` |
| Удалённые | 14 | таблица ниже |

Новых определений 16 при ожидании около 10. Лишнее я убрал: «профиль не прочитан (отказ чтения)» в пяти файлах дублирует тесты данных, где отказ и пустой ответ уже дают «человека нет».

## Удаления

| Файл:тест | Что защищал | Где покрыто |
|---|---|---|
| `stream-enroll.view.test.ts` «ментор с ником — … (t.me/<ник>)» | формат старой строки с адресом в тексте | снимок `streamEnroll withMentor`; ссылка-ник — `contact-links.test.ts` |
| `stream-enroll.view.test.ts` «ника нет, есть communityUrl — ссылка на сообщество» | ссылка на сообщество без ника | снимок `streamEnroll withMentorNoNick` |
| `stream-enroll.view.test.ts` «ментора в данных нет — строки нет» | отсутствие строки | снимки `openKey` и `openJoin` |
| `stream-enroll.scode.test.ts` «у профиля нет ника — communityUrl в данных» | старое поведение (отдельное условное поле) | отменено: адрес теперь всегда внутри `mentor`; без ника покрыт данными «поток без слова» |
| `stream-enroll.scode.test.ts` «есть ник — communityUrl нет» | старое поведение | отменено |
| `group-request.scode.test.ts` «у профиля нет ника — данные без ника» | отсутствие поля `nick` | `profile-person.test.ts` («без необязательных полей») |
| `group-request.view.test.ts` «ждёт, имя и ник» | «Кто: Имя (@ник)» и порядок строк | снимок `groupRequest pending` |
| `group-request.view.test.ts` «ника нет — имя без скобок» | то же | снимок и новый пример `noNick` |
| `group-request.view.test.ts` «профиля нет» | строка без человека | снимок `groupRequest noProfile` |
| `group-request.view.test.ts` `test.each` принята/отклонена | итог вместо причины | снимки `groupRequest approved` и `declined` (2 прогона, считаю одним определением) |
| `stream-students.view.test.ts` «заголовок блока — значок имя и место i/N» | строка `🏃 Имя  2/3` | снимок `streamStudents studying` |
| `stream-students.view.test.ts` «единственный студент — 1/1 не рисуется» | место из одного не рисуется | снимок `streamStudents single`. Бриф предлагал оставить, но снимок показывает ровно это. |
| `student-history.view.test.ts` «заголовок с именем, поток, Страница нет» | заголовок и «Поток: …» | снимок `studentHistory full` |
| `student-history.view.test.ts` «имени нет — студент; страниц несколько» | «студент» и «Страница: 2 из 3» | снимки `studentHistory noName` и `paged` |

Оставлены без правок по брифу: `group-request.view.test.ts` — «граница суток» и «данных нет». В `stream-students.view.test.ts` в `STUDENT` поле `name` заменено на `person`.

Сценарии, которые должны пережить перенос, — переносимый `profile-person.test.ts` и сторож «число чтений» в `stream-students.scode.test.ts` (без правок).

## Красный прогон

- `profile-person.test.ts`: `Cannot find module './profile-person'`, 0 pass, 1 fail.
- `message-recipient.test.ts` и все 6 `*.scode.test.ts` (enrollment-request, group-request, stream-card, stream-students, stream-enroll, student-history, stream-invite): `SyntaxError: Export named 'ProfilePerson' not found in .../fe-app/src/index.ts`, 0 pass, 1 fail на файл.
- `tsc`: пакеты `streams-logic` и `mentoring-logic` не дают ошибок, кроме отсутствующего экспорта `ProfilePerson`. Пакет `courses-logic` дополнительно даёт `TS2554 courses-test-set.test-kit.ts(40,20): Expected 0 arguments, but got 1` — нет `CoursesFacts`, это красное от отсутствующего прод-кода. Пакет `profile-logic` и `fe-app` дают только отсутствие `./profile-person`.
- `stream-enroll.view.test.ts`: 4 теста красные (`toContain` — вид ещё читает `mentor.name`, а не `mentor.person`). Остальные тесты файла зелёные.
- Зелёные: `group-request.view.test.ts` 2 pass, `stream-students.view.test.ts` 13 pass, `student-history.view.test.ts` 11 pass (форма данных в них не менялась).
- `biome check frontend` чистый. Строк «Р-N», «Q-N», «бриф» в тестах и обвязках нет.

## Эскалации

Нет. Единственная заминка: классификатор запретил временный экспорт `ProfilePerson` в `fe-app`, поэтому проверка красных причин по существу отложена до зелёного шага.

## Что автору учесть

1. `ProfilePerson` переносится в `frontend/app/src/profile-person.ts` и экспортируется из `index.ts`. Сам файл для `profile-person.test.ts` должен лежать рядом: `./profile-person`. Удалить `frontend/profile/logic/src/profile-person.ts` и поправить три импортёра (`profile.scode.ts`, `message-recipient.ts`, `profile-message-received.ncode.ts`).
2. В тестах пяти экранов хелпер `actionNames` исключает действие `profile`. Он нужен в enrollment-request, group-request, stream-card и student-history, где остались полные списки действий (в `stream-students.scode.test.ts` его нет — там такие списки только на пустом экране без человека). Поэтому порядок `profile` в Def экранов тестами не задан. В блоке «Профиль» действие проверяется через `actionOf(screen, 'profile')`.
3. Переход проверяется как `movedTo('profile', { userId })`. Берётся uuid человека (`APPLICANT`, `MENTOR`, `studentUserOf(1)` у показанного второго студента, `STUDENT_USER`), а не записи заявки или студента.
4. «Студенты потока»: нет профиля, значит в блоке нет ни `person`, ни `name`. Фолбэк «Студент» и `NO_NAME` уходят в вид.
5. Данные видов в тестах:
   - `stream-enroll.view.test.ts` ждёт строку `Вопросы по записи — ментору: Алия Нурланова` при `mentor: { person: { uuid, name, nick }, communityUrl }`. Отдельной строки ника внутри `linesOf` тест не проверяет.
   - В `stream-enroll.view.test.ts` и `group-request.view.test.ts` заглушка набора показа — `{ message, options: [] }`. Если `ContactLinks` потребует больше возможностей kit, дополнять заглушку придётся на шаге Green.
6. Примеры `noPerson` для `studentHistory` и `streamStudents` добавлять не нужно: уже есть `noName` (в обоих снимках «студент»/«Студент»). Достаточно перевести их на «человека нет». Новые примеры `temporary` и `noNick` — по Р-7.
7. Снимки не обновлялись: правку `.snap` оставляю автору.

Файлы: все пути выше — от `/home/nur/dev/kalki/u7-school-my-profile/frontend/`.

### Green — dmg-ui-author

**Статус: код среза готов, гейт красный.** Красных 7 тестов из 7564. Причина у всех — тесты и обвязка (Red не закончен), а не прод-код. Править тесты я не вправе, поэтому это эскалация (ниже).

## Файлы

**Описание (`platform/ui/src`)**
- `profile/shared/person-data.ts`:
  - добавлены `PersonContactVo` и `PERSON_EXAMPLE_COMMUNITY`;
  - экспорт `PersonContactVo` добавлен в `index.ts`.
- `streams/shared`:
  - `enrollment-request-data.ts`: `applicant`.
  - `student-group-data.ts`: `GroupRequestFields.applicant`.
  - `stream-data.ts`: `mentor`.
  - `enroll-data.ts`: `mentor: PersonContactVo`. Верхнее `communityUrl` и `communityAsk` удалены.
- Экраны с действием `profile`, примерами `temporary` и `noNick`:
  - `enrollment-request.screen.ts`, `group-request.screen.ts`, `stream-card.screen.ts`: `temporary` и `noNick`.
  - `stream-students.screen.ts`, `student-history.screen.ts`: `temporary`. У них вместо `noNick` остался `noName`.
  - `stream-enroll.screen.ts`, `stream-invite.screen.ts`: данные на `PersonContactVo` и `temporary`. Действия `profile` у них нет (Р-4).
- В `leads` пяти сторис добавлен `ViewProfileStoryDef`. В `decide-group-join.story.ts` у сторис раньше не было `leads` — добавлен.

**Код (`frontend/*/logic/src`)**
- `streams`: пять scode, `streams-codes.ts` (`streamsCodes(facts: StreamsFacts)` без значения по умолчанию), `streams-facts.types.ts` (`communityUrl` обязателен).
- `mentoring`: `student-history.scode.ts`.
- `courses`: `stream-invite.scode.ts`, `courses-codes.ts`, новый `courses-facts.types.ts`.
- `profile`: три импорта `ProfilePerson` переведены на `@u7-scl/fe-app`.

**Канал (`frontend/*/chat`)**
- Семь видов на `PersonLabel` и `ContactLinks`: пять в `streams` и по одному в `mentoring` и `courses`. Из `streams` задеты заявка, заявка в группу, карточка потока, «Студенты» и запись.
- В `streams/chat` и `courses/chat` добавлена зависимость `@u7-scl/fe-profile-chat` (`package.json`).

**Оболочка и прочее**
- Переезд: `frontend/app/src/profile-person.ts` — через `git mv`, переименование уже в индексе. Экспорт добавлен в `frontend/app/src/index.ts`.
- `runners/u7-bot/src/ui/open-school-bot-codes.ts`: одна строка `coursesCodes({ communityUrl: facts.communityGroup.url })`.
- `bun.lock`: через `bun install --lockfile-only`, без сети, добавились ровно 2 строки workspace-зависимости.
- `docs/architecture/frontend.md` и `ui-module.md`: `ProfilePerson` добавлен в список общего кода `fe-app`.
- `docs/state`: перегенерирован.
- Снимок `.snap`: обновлён, см. ниже.

`gen` не запускал.

## Граф

- До: 684 узла, 1202 ребра.
- После: **689 узлов, 1212 рёбер**.
- Расхождение с брифом: ожидалось ≈1217. Действия не соединены с экраном ребром `includes`, это просто узлы. В графе `leads` и `leadsTo` по 5 новых рёбер (проверил по `graph.json`), итого +10, а не +15. Читаемость графа не страдает.

## Тесты по полному `bun run check`

- **7557 pass, 7 fail** (7564 тестов, 599 файлов).
- Шаги до `bun test` зелёные: `dmg:check`, `agents:check`, `docs`, `docs:links`, `docs gen --check`, `lint`, `tslint`.
- `bun run arch:check` зелёный (0 нарушений).
- `bun run scripts/agent-gate.ts` красный по тем же 7 тестам. Один раз он ещё показал расхождение `docs gen` после переименования примера; я пересобрал граф и docs, расхождение ушло.

## Эскалации: что сломано в тестах и как чинить (нужен тестировщик)

1. **Пять тестов «Профиль ведёт на …» падают с `SERVER_INTERNAL`.**
   - Файлы: `enrollment-request.scode.test.ts`, `group-request.scode.test.ts`, `stream-card.scode.test.ts`, `stream-students.scode.test.ts`, `student-history.scode.test.ts`.
   - Причина: в тестовых наборах нет модуля `profile`, и `ProfileScreenDef.at()` не строится.
   - Правка:
     - В `frontend/streams/logic/src/streams-test-set.test-kit.ts` и `frontend/mentoring/logic/src/mentoring-test-set.test-kit.ts` добавить `ProfileUiModuleDef` в `modules`.
     - Добавить `foreign(ProfileUiModuleDef)` в реестр.
   - Проверка: я на минуту применил эту правку к `streams`-набору, `bun test frontend/streams/logic` дал 653 pass, 0 fail, и вернул файл. `mentoring`-набор не проверял. Причина у него та же.
2. **`runners/u7-bot/src/ui/open-school-bot.preview.test.ts`, тест «карточка потока у ментора: … рядами».**
   - Кнопка «👤 Профиль» встала отдельной строкой между рядами «Детали/Студенты/Отзывы» и «Запустить/Изменить».
   - Правка: добавить `['👤 Профиль'],` перед `['🚀 Запустить', '✏️ Изменить']`.
3. **В том же файле таблицы `cases` не содержат новых примеров, поэтому снимков для них нет.**
   - Тесты вида — это перечисление `[экран, пример]`, автоматом примеры не подхватываются.
   - Нужно добавить:
     - `StreamInviteScreenDef 'temporary'`;
     - `StreamCardScreenDef 'noNick'` и `'temporary'`;
     - `StreamEnrollScreenDef 'temporary'`;
     - `GroupRequestScreenDef 'noNick'` и `'temporary'`;
     - `EnrollmentRequestScreenDef 'noNick'` и `'temporary'`;
     - `'temporary'` в списки `StreamStudentsScreenDef` и `StudentHistoryScreenDef`.
   - Затем прогнать `bun test -u` по этому файлу. Итого 10 новых снимков (7 `temporary`, 3 `noNick`; у `streamEnroll` и `streamInvite` `noNick` уже есть).
   - Я пробовал применить эти правки временно, классификатор запретил — не обходил.
   - После добавления снимки новых примеров появятся.
   - Не проверено: лимит CH-01 для новых примеров. Сообщения заявки и карточки с ником и подсказкой проверит только сборка этих снимков. `long` и `longDescription` в существующих снимках укладываются.
4. **`runners/u7-bot/tests/e2e/streams-group.e2e.test.ts:769`.**
   - Тест ждёт строку `Аскар (@askar_zh)`. Теперь экран пишет `Кто: Аскар` и `💬 Ник: @askar_zh`. Это не таймаут.
   - Греп Р-12 этого утверждения не нашёл (искали «Кто:», а строка `Аскар (@…)` без него).
   - Правка: ожидать `Кто: Аскар` и `Ник: @askar_zh`.

## Снимок

- Существующие примеры обновились: 60 hunks в `.snap`, +85 / −47 строк. Затронуты только семь экранов.
  - Ник стал отдельной строкой `💬 Ник: @…`, `(t.me/…)` в тексте исчез.
  - Кнопка `[👤 Профиль]` добавлена на пяти экранах входа.
  - Без ника появились подсказка и кнопка «👥 Группа сообщества (url)» (`streamInvite module`, `streamEnroll withMentorNoNick`).
- Новых записей нет — см. пункт 3 выше.

## Греп-критерии 2–9

- **2.** `grep t.me/${` пусто. Грепы по семи видам (`.nick`, `studentName`, `mentorName`, `mentor.name`, `applicant.name`, `data.name`) пусты.
- **3.** `fe-profile` в логике пуст. `fe-profile-chat` есть по одной строке в `streams/chat` и `courses/chat`, в `mentoring/chat` нет. Импорты только `…/public`, 5 файлов.
- **4.** `telegramId` — пусто.
- **5.** Греп не пуст. Остальные совпадения — чужие экраны и уведомления, которых срез не трогал, но греп их ловит:
  - `remove-candidate`, `student-outcome`;
  - `program-finished` и другие уведомления;
  - `NO_NAME` в других экранах.
  - В семи затронутых экранах остались только константа `ENROLLMENT_REQUEST_EXAMPLE.studentName` (её читают уведомления) и `name: EXAMPLE.studentName` в `enrollment-request.screen.ts:30`.
  - `communityAsk` удалён.
- **6.** `coursesCodes()` пусто. `streamsCodes(facts: StreamsFacts)` без значения по умолчанию.
- **7.** `profile-person*` в `profile/logic` нет, старых импортов нет, экспорт в `index.ts` есть.
- **8.** «Р-N», «Q-N», «бриф» в файлах диффа пусто. `'Без имени'` встречается только в метках чужих примеров.
- **9.** В `backend/`, `data/`, `platform/domain/`, `contact-links.ts` и `public.ts`, `mentoring/chat/package.json` правок нет. В раннере правлен только `open-school-bot-codes.ts` и `.snap`. В `conductor` диф — отчёт Red в брифе, не мой.

## Отступления от брифа

- Пример у `streamEnroll` назван `temporary` (как у остальных), а не `mentorTemporary`.
- В `decide-group-join.story.ts` создан `leads`: раньше его не было.
- `mentorOf` в `stream-enroll.scode.ts` стал нестатическим методом: ему нужен `communityUrl` из конструктора.
- `ProfileUiModuleDef` в тестовые наборы не добавлял (эскалация, пункт 1).

## Сомнение

- **`runners/u7-bot/src/ui/open-school-bot.preview.test.ts` → таблицы примеров перечисляются руками** → новый пример в Def без записи в таблицу остаётся без снимка, и этого никто не замечает. Альтернатива — тест «каждый пример каждого экрана набора имеет снимок». Выгода: срезы вроде этого не теряют снимки молча. Цена: один тест обхода и перенос таблицы на авто-перечисление.

### Red — правки по эскалации Green

`bun run check` зелёный: 7574 pass, 0 fail, 425 снимков. `bun run scripts/agent-gate.ts` тоже зелёный.

**Что поправлено**
1. **Наборы тестов.** В `frontend/streams/logic/src/streams-test-set.test-kit.ts` и `frontend/mentoring/logic/src/mentoring-test-set.test-kit.ts` добавлены `ProfileUiModuleDef` в `modules` и `foreign(ProfileUiModuleDef)` в реестр. Все пять тестов «Профиль ведёт на …» теперь проходят.
2. **Ряды карточки потока.** Порядок проверил по реальному результату: `['👤 Профиль']` стоит отдельной строкой между рядом `['📋 Детали', '👥 Студенты', '💬 Отзывы']` и рядом `['🚀 Запустить', '✏️ Изменить']`. Ожидание в `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` поправлено.
3. **Новые примеры в `cases` того же файла.** Добавлены по таблице: 3 `noNick` (`enrollmentRequest`, `groupRequest`, `streamCard`) и 7 `temporary` (те же три экрана плюс `streamStudents`, `studentHistory`, `streamEnroll`, `streamInvite`). Появилось 10 новых снимков, `bun test` их записал.
   - Новые снимки просмотрел. Пометка «(имя ещё не указано) · @ник» есть везде. Строка «💬 Ник» есть там, где есть ник. В `noNick`: подсказка, «👥 Группа сообщества (url)» и «👤 Профиль». Сообщение карточки потока с подсказкой в лимит укладывается: сборка примеров прошла.
   - На `temporary` ник повторяется дважды: в подписи и в строке «💬 Ник» (на `streamStudents` и `studentHistory` строки ника нет). Это допущено в брифе, оценка на ручной панели Ф12.
4. **e2e.** В `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts:769` вместо `'Аскар (@askar_zh)'` теперь два независимых `toContain`: `'Аскар'` и `'@askar_zh'`. Тест проверяет, что имя и ник из профиля дошли до экрана, а не формат строки. Строку 987 (`Аскар (@askar_zh)` на другом экране, «Участники без основания») не трогал: она проходит.

**Красные причины Red.** Пересчитать их по существу тестами нельзя: на коде автора все изменённые scode-тесты уже зелёные. Прогнал пакеты без красных:

| Пакет | pass |
|---|---|
| `streams/logic` | 653 |
| `mentoring/logic` | 128 |
| `courses/logic` | 80 |
| `profile/logic` | 151 |
| `app` | 135 |
| `streams/chat` | 178 |
| `mentoring/chat` | 30 |

Тестов, которые проходят вхолостую, не нашёл. Новые проверки данных сравнивают `applicant`, `mentor` и `person` с `ProfilePerson.of(запись)` и с адресом сообщества, поэтому старая форма данных их бы провалила. Сами тесты «Профиль» упали с `SERVER_INTERNAL` по причине, которую вы назвали, из-за набора, а не из-за кода.

**Файлы** (от `/home/nur/dev/kalki/u7-school-my-profile`):
- `frontend/streams/logic/src/streams-test-set.test-kit.ts`
- `frontend/mentoring/logic/src/mentoring-test-set.test-kit.ts`
- `runners/u7-bot/src/ui/open-school-bot.preview.test.ts`
- `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`
- `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts`

### Ревью — dmg-reviewer

Статус: готово. Ошибок (`error`) нет: поведение не сломано, приватность соблюдена, границы пакетов чистые. Нашёл пять `warn` и восемь `info`. Главный `warn` касается тестов: «Профиль» проверяется параллельными тестами, а фильтр в старых тестах это действие скрывает. Второй важный `warn` — `profile` молча перестал быть разделом. В `docs/state` это видно, а в брифе не объяснено.

Корень путей: `/home/nur/dev/kalki/u7-school-my-profile`. Diff: `git diff 4fa3fce48 6aa8c374d -- . ':!conductor'`, 89 файлов. Прочитал всё, кроме двух мест:
- страницы `docs/state` смотрел выборочно: `index.md`, `profile/*`, `decideGroupJoin.md`, `enrollmentRequest.md`, `studentHistory.md`, `streams/index.md`;
- в снимке `.snap` смотрел все изменённые и новые записи плюс записи, на которые ссылаются удаления.

## Замечания

| # | ID | файл:строка | суть | severity | адресат | предложение |
|---|---|---|---|---|---|---|
| 1 | TST-08 | `frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts:55`, `:189`, `:199` | Фильтр `actionNames` убирает `profile`, поэтому старый тест `:189` «заявка %s: действий нет» стал ложным: на решённой заявке «👤 Профиль» есть, это видно и в снимках `approved`/`declined`. Новый `test.each` `:199` гоняет те же три статуса второй раз. | warn | тестировщик | Убрать фильтр. В `:172` ждать `['approve','decline','profile']`, в `:189` — `['profile']` и переименовать в «действий решения нет». Новый `test.each` `:199` удалить. |
| 2 | TST-08 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts:243`, `:251` | «Профиль доступен» и «решена → скрыт» повторяют вход двух существующих тестов (`:203` «заявка ждёт: Принять/Отклонить доступны», `:216` «решена — действий решения нет»). | warn | тестировщик | Добавить `profile` в проверки `:203` и `:216`, два новых определения удалить. |
| 3 | TST-08 | `stream-students.scode.test.ts:722`, `student-history.scode.test.ts:425`, `group-request.scode.test.ts:214`, `enrollment-request.scode.test.ts:261` | «Профиль скрыт при пустом профиле» поднимает тот же мир, что существующий тест данных «профиля нет — человека нет» (`stream-students:259`, `student-history:207`, `group-request` «пустой ответ», `enrollment-request:117`). | warn | тестировщик | Дописать проверку `availability` в существующий тест данных, отдельное определение удалить. Вместе с п. 1–2 новых определений станет около 9–10 вместо 16, как и ждал бриф. Тесты перехода (5) и «скрыт без ментора» у карточки потока оставить: у `streamCard` нет примера без ментора, снимок этого не показывает. |
| 4 | TST-08 | `frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.test.ts:224-241` | Оставленный и переписанный `test.each` «строка есть: идущий поток / заявка подана / выбыл / записан» целиком повторяет снимки `runningKey`/`runningJoin`, `requested`, `left`, `enrolledHere`: во всех четырёх есть «Вопросы по записи — ментору: …». Основание брифа («снимки показывают её только на нескольких состояниях») неверно. | warn | тестировщик | Удалить блок `describe` вместе с константами `LINE` и `mentor`. Строка судьбы: «строка про ментора в четырёх состояниях → снимки `runningKey`, `requested`, `left`, `enrolledHere`». |
| 5 | TST-09 / D-126 | `docs/state/index.md:163`, `docs/state/openSchoolUi/profile/index.md:45-48` | У модуля `profile` пропало `section: true`: из раздела он стал вспомогательным. По `UiSections` (D-UI-119) раздел — это модуль, где есть сторис, в которую ведут только корневые. Теперь в `viewProfile` ведут пять не корневых сторис. Бриф («Читаемость графа», п. 2: «`profile` — раздел, нарушения нет») ошибся, автор изменение не назвал. UI-37 проходит: источников два, `streams` и `mentoring`. Но если пропадёт вход из `mentoring`, `arch:check` упадёт. На работу бота `section` не влияет, он есть только в графе и документах. | warn | автор / orchestrator | Записать в отчёт и в `summary.md`: «`profile` — вспомогательный, источники `streams`, `mentoring`». Удобно ли, что модуль из меню считается вспомогательным, — вопрос в `discussion.md` `dmg-ui`, если это мешает. |
| 6 | CODE-04 | `platform/ui/src/streams/shared/enrollment-request-data.ts:8-9`; `enrollment-request.scode.test.ts:117` (заголовок теста) | Написано «профиля нет — … вид пишет «Студент»», но вид без `applicant` строки не пишет вовсе, см. снимок `enrollmentRequest noProfile`. Утверждение было ложным и раньше, срез переписал эти строки и ошибку оставил. | info | автор (JSDoc), тестировщик (заголовок) | «Профиля нет — строки человека нет». |
| 7 | — | `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts:764` | Заголовок говорит «итог «принята» без действий», а после принятия на экране остаётся «👤 Профиль». Проверки проходят, потому что смотрят только на отсутствие `APPROVE`/`DECLINE`. Сама правка `:769` (два `toContain`) нормальная: e2e держит проводку имени и ника, формат строки держит снимок. | info | тестировщик | «итог «принята», действий решения нет». |
| 8 | CODE-04 | `frontend/app/src/profile-person.ts:5` | JSDoc «Человек для экрана и уведомления профиля» после переезда устарел: потребителей теперь пять модулей. | info | автор | «Человек для строк экранов и уведомлений». |
| 9 | CODE-04 | `platform/ui/src/profile/shared/person-data.ts:18` | JSDoc `PersonVo` перечисляет поля без `directChannel`. Поле давно в схеме, но теперь уходит в данные семи чужих экранов. | info | автор | Дописать «и признак личного канала». |
| 10 | — (ООП, проект) | `contactOf` в 5 файлах: `group-request.screen.ts:37`, `enrollment-request.screen.ts:36`, `stream-enroll.screen.ts:68`, `stream-card.screen.ts:54`, `stream-invite.screen.ts:36` | Одна и та же функция примеров повторена пять раз. Константа `PERSON_EXAMPLE_COMMUNITY` для неё уже общая. | info | автор | Одна сборка примера рядом с `PERSON_EXAMPLE_COMMUNITY` (`person-data.ts:48`) — заодно константа перестанет разрывать пару `const PersonVo` / `type PersonVo`. Можно отложить. |
| 11 | — | `platform/ui/src/streams/view-stream-students/stream-students.screen.ts:36` | `personOf` возвращает `Record<string, unknown>` и теряет тип `PersonVo`. Схему примера всё равно ловит UI-20. | info | автор | Тип `PersonVo`. |
| 12 | CODE-04 | `platform/ui/src/streams/decide-group-join/decide-group-join.story.ts:9` | «профиль подавшего — связь `leads` на `viewProfile`» пересказывает код на строке `leads` ниже. | info | автор | Убрать фразу. |
| 13 | — (UX, Ф12) | `ContactLinks` `CONTACT_TEXTS.noNick` на экранах `enrollmentRequest` и `groupRequest` | Подсказка «…если вы учитесь в одном потоке, — в группе потока» написана для студента. Здесь её читают ментор или организатор о человеке, который ещё не в потоке или группе. Кирпич менять вне границ. | info | orchestrator → ручная панель Ф12 | Добавить в «Риски» Ф12 рядом с перегрузом карточки и двойным ником. |

Мелочь без отдельной строки: в пяти видах повторяется проверка `data.x !== undefined && contact !== undefined`. Второе условие нужно только для сужения типа, на поведение не влияет.

## Сверка с брифом

- **Р-1, Р-10:** выполнены.
  - Переезд `ProfilePerson` — 100% similarity, экспорт из `fe-app`. Три импортёра в `profile` переведены, старых путей нет.
  - Зависимость `fe-profile-chat` только у `streams/chat` и `courses/chat`. Импорты — только `…/public` (UI-32). `bun.lock` — ровно 2 строки.
- **Р-2:** формы данных совпадают с таблицей брифа. `PersonContactVo` лежит в `person-data.ts`, у `streamStudents` и `studentHistory` — `PersonVo` без адреса.
- **Р-3, Р-5:** `ContactLinks` стоит на пяти экранах, `PersonLabel` — на семи. Фолбэки «Студент»/«студент» перенесены в вид. `communityAsk` удалён. `StreamsFacts.communityUrl` обязателен, `CoursesFacts` вынесен в `*.types.ts`. Оболочка правлена одной строкой.
- **Р-4:** действие «👤 Профиль» есть на пяти экранах. В `leads` пяти сторис — `ViewProfileStoryDef`; у `decideGroupJoin` `leads` создан. Это допустимое отступление: раньше `leads` у этой сторис не было.
- **Р-6:** новых чтений нет, сторож N+1 (`stream-students.scode.test.ts`, `test.each([2,5,25])`) не тронут.
- **Р-7, CH-01:** добавлены 7 `temporary` и 3 `noNick`, все в `cases`. Снимки новые: пометка временного имени есть, двойной ник на `temporary` (кроме `streamStudents`/`studentHistory`) допущен брифом. Подсказка без ника на карточке потока стоит перед «Войти в группу», кнопка «👥 Группа сообщества» — перед «Войти в группу». Лимиты по `arch:check` в порядке.
- **Р-11:** выполнено, генератор не запускался.
- **Р-12:** e2e всё-таки поменялся (`:769`). Отступление обоснованное: греп брифа не поймал строку без «Кто:».
- **Отступления автора** (имя `temporary`, `leads` у `decideGroupJoin`, `mentorOf` стал нестатическим, наборы тестов правил тестировщик) — принимаю.
- **Документы:** `frontend.md`, `ui-module.md` и комментарий `streams-facts.types.ts` обновлены, `docs/state` перегенерирован. Не хватает объяснения смены `section` (п. 5).
- **Критерии приёмки 2–9:** по диффу подтверждаю. «Р-N»/«бриф» в диффе не встречаются, моков в диффе нет.

## Граф: 684/1202 → 689/1212 вместо ожидаемых +15 рёбер

Сверил по `.dmg/graph.json`:
- **Узлы +5:** пять действий `…/profile`, у каждого `parent` — его экран. «Действие экрана» в `docs/state`: 222 → 227.
- **Рёбра +10:**
  - 5 `leads` — из `decideEnrollmentRequest`, `decideGroupJoin`, `viewStream`, `viewStreamStudents`, `viewStudentHistory` в `viewProfile`;
  - 5 `leadsTo` — из `…/profile` в `profile/profile`.
- **Почему не +15:** бриф ждал 5 рёбер `includes` от экрана к действию, но в графе `dmg-ui` действие привязано к экрану свойством `parent`, ребра нет. Пример: у `streams/enrollmentRequest` исходящих рёбер только `reads` и `catches`. По D-UI-??: «Действие — узел под экраном». Объяснение автора верное.
- **Входы:** `startsFrom` у `viewProfile` перечисляет все пять действий.
- **Чего брифом не предусмотрено:** смена `section` у `profile` (п. 5).

## UI-30/31/32/36, DOM-18, ARC-04, приватность

- **UI-30:** логика `streams`/`mentoring`/`courses` берёт только `@u7-scl/fe-app` и описание `@u7-scl/ui` (`ProfileScreenDef`). `fe-app` импортирует только `@u7-scl/ui` (тип) и домен — нарушений нет.
- **UI-31/32:** каналы берут `ContactLinks` только из `@u7-scl/fe-profile-chat/public`.
- **UI-36 / UI-03:** переход — на `ProfileScreenDef`, это `start` сторис `viewProfile`. Сторис стоит в `leads`.
- **DOM-18:** доступность везде вида `Visible.when(<person> !== undefined)` — это наличие данных, решения о человеке нет. `done` берёт `uuid` человека через `CardGuard.required`. Тесты перехода проверяют `uuid` человека, а не запись.
- **ARC-04:** чужие контракты не правились.
- **Приватность:**
  - `telegramId` и `roles` в данные не уходят: `ProfilePerson.of` собирает `uuid`, `name`, `nick?`, `nameSource?`, `directChannel?`. Защита — перенесённый `profile-person.test.ts`.
  - `directChannel` (в том числе `blocked`) теперь лежит в данных экранов чужих людей и в снимке беседы. Бриф это допустил как безвредное и открытое по умолчанию — согласен, но см. п. 9.
- **ux § 9:** пометка временного имени и ник одинаковы для всех читателей — `PersonLabel` и `ContactLinks` от зрителя не зависят.

## Тесты: удаления и новые определения

**Удаления из таблицы Red (14):** покрытие сверил по `.snap`, все защищены.
- `streamStudents studying` — «🏃 Алия Сеитова 2/3»;
- `single` — «1/1» не рисуется;
- `studentHistory full` — без «Страница»;
- `noName` — «— студент»;
- `paged` — «Страница: 2 из 3»;
- `groupRequest pending` / `noProfile` / `approved` / `declined` / `noNick`;
- `streamEnroll withMentor` / `withMentorNoNick` / `openKey` / `openJoin` (в последних двух строки про ментора нет);
- «нет ника» в `group-request.scode` → `profile-person.test.ts`;
- два теста `communityUrl` в `stream-enroll.scode` — защищали отменённое поведение.

**Новые 16 определений:** превью идёт через `OpenSchoolBotCodes`, то есть доступность в снимке считает настоящий код. Это подтверждают:
- снимки `noProfile` и `noName` — там нет «👤 Профиль»;
- `dmg-ui/discussion.md:106`.

Поэтому снимок видит «есть/нет кнопки». Владелец доступности по `story-screen-notification-run.md` § 9 — тест кода экрана, так что сами проверки уместны. Лишнее другое: они разнесены по отдельным определениям поверх тех же сценариев, которые уже есть в файлах (п. 1–3). Тесты перехода (5) снимок не различает — они нужны.

## Сомнение автора: таблица `cases` перечисляется руками

**Что уже защищено:** в `arch:check` для каждого примера набора работают UI-20 (пример проходит схемы) и CH-01 (пример рендерится через представления и влезает в лимиты). Пример без записи в `cases` не останется непроверенным по схеме, падению вида и лимиту.

**Чего нет:** регрессии текста. Изменение строк такого примера никто не увидит, и проверки полноты `cases` в проекте нет.

**Оценка:** это долг, а не `discussion`: поведение понятно, способ ясен, решение дешёвое.

**Рекомендация (по умолчанию):** запись в `roadmap/debt/tests.md` с решением «тест полноты»:
- обойти `OpenSchoolUiSetDef.modules → screens/notifications → examples`;
- сверить с объединением всех таблиц `cases` файла и явным списком «без снимка, причина»;
- автоматически перечислять не нужно: в файле группы с разными субъектами.

Цена — один тест. Сделать можно в Ф12 или отдельным срезом.

**Для `dmg-ui`:** если `ExamplePreview` получит обход примеров набора, это кандидат в `dmg-ui/discussion.md`. Обязательным это не считаю.

## Дубль вне границ

- `frontend/streams/chat/src/student-group/group-person.ts` (и его тест) — второй формат человека «Имя (@ник)» рядом с `PersonLabel` + `ContactLinks`. Его ещё используют `groupOutsiders` и уведомления второй очереди. Бриф держит их вне Ф11; свести при второй очереди входов.
- `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts:987` — строка `Аскар (@askar_zh)` на «Участниках без основания» повторяет снимок `groupOutsiders`. Как проверка проводки она допустима, отмечаю только для сведения.

## Проверенные ID

UI-03, UI-07, UI-20, UI-24, UI-30, UI-31, UI-32, UI-35, UI-36, UI-37, CH-01, DOM-18, ARC-04, ERR-07, CODE-04, TST-05, TST-08, TST-09, DOC-11, D-126, D-OS-8. Кроме того — проектные правила: ООП, `*.types.ts`, моки.

## Кандидат в машинную проверку

1. TST-08 «тест кода или вида повторяет снимок превью» повторяется третий срез подряд (Ф9, Ф10, Ф11). Машиной это не поймать. Реалистичная автоматизация на уровне теста — проверка полноты `cases` (см. выше). Дубли с кодом остаются на ревью.
2. Хелпер, который фильтрует действие из `actionNames` (п. 1), — повод добавить в чеклист ревью строку «фильтр действий в хелпере теста — признак параллельного теста».

## Итог

- Сделано: ревью диффа; сверка графа (`.dmg/graph.json`), снимков (`.snap`), `docs/state` и `UiSections` в `dmg-ui`.
- Отклонения: нет.
- Проверки: `git diff`/`git show`; python-разбор `.dmg/graph.json` (счёт и виды рёбер, рёбра от `enrollmentRequest`, `leads` в `viewProfile`); выборка записей `.snap`. `bun run check` и `arch:check` не перезапускал, опираюсь на зелёный гейт из вызова.
- Эскалации: нет.
- Сомнения:
  - Бриф, «Читаемость графа», п. 2 и п. 4 → ожидания по `section` и по `includes` неверны → в образце брифа UI проверять `section` модуля-цели по `UiSections` и не считать `includes` к действиям → в будущих брифах числа графа сойдутся, а смена вида модуля станет видна до Green.
  - Бриф, «Судьба тестов», строка `stream-enroll.view.test.ts:259` → основание «оставить» неверно (п. 4) → до решения «оставить» сверять `.snap` грепом → меньше лишних тестов.
- Навигация: смысл `section` модуля → в `rules.md` нет, нашёл в `node_modules/dmg-ui/packages/core/src/graph/ui-sections.ts`. Считает ли превью доступность кодом → `node_modules/dmg-ui/discussion.md:106` и снимки `noProfile`.

### Red — правки по ревью

Принял пункты 1, 2, 3, 4, 6 (заголовок) и 7. Прод-код не трогал. `bun run scripts/agent-gate.ts` зелёный (check в 21 пакете, включая `frontend/*`, `platform/ui` и `runners/u7-bot`).

Первый прогон гейта упал на 3 тестах `runners/u7-bot/tests/worlds/manifest-and-seed.test.ts` («логирует активный мир при наличии world.json»). Отдельно файл дал 6 pass, повторный полный гейт зелёный. Вероятно, это пересечение с параллельным прогоном автора по общему каталогу в /tmp, но причину я не выяснял.

Все пути ниже от `/home/nur/dev/kalki/u7-school-my-profile/`.

**Правки**

1. **`frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts`**
   - Фильтр `profile` в `actionNames` убран.
   - «Принять и отклонить доступны» теперь ждёт `['approve','decline','profile']`.
   - Решённая заявка ждёт `['profile']`, тест переименован «действий решения нет — остаётся строка итога и «Профиль»».
   - Остальные три проверки «после решения действий нет» тоже стали `['profile']`: без фильтра там осталась только эта кнопка.
   - `test.each` доступности и отдельный «скрыт при пустом профиле» удалены.
   - Проверка `not.toContain('profile')` дописана в тест данных «профиля нет (пустой ответ)».
2. **`frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts`**
   - В «заявка ждёт» `profile` добавлен в цикл доступности. В «решена или чужая» добавлена проверка, что `profile` нет.
   - Новые тесты «ждёт, доступен», «решена, скрыт» и «пустой профиль, скрыт» удалены. Остался только тест перехода.
   - Проверка скрытия дописана в тест данных. Фильтра `actionNames` в этом файле не было. Заголовок теста: «профиля нет — строки человека нет».
3. **Остальные файлы по пункту 3**
   - `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`: отдельный «скрыт при пустом профиле» удалён, проверка добавлена в «профиля нет — человека в блоке нет».
   - `frontend/mentoring/logic/src/view-student-history/student-history.scode.test.ts`: то же. Фильтр убран, полные списки теперь `['byDay','byWeek','profile','toStudent']` и `['profile','toStudent']`.
   - `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: фильтр убран, `'profile'` добавлен после `'students'` во все 6 полных списков. Это порядок из Def, прогон его подтвердил. Тест «скрыт без ментора» и тест перехода оставлены.
   - Тесты перехода во всех пяти файлах оставлены.
4. **`frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.test.ts`**: `describe` «строка про ментора» удалён вместе с `LINE` и `mentor`. Строку держат снимки `runningKey`, `requested`, `left`, `enrolledHere`.
7. **`runners/u7-bot/tests/e2e/streams-group.e2e.test.ts`**: заголовок теста «Принять» теперь «…на экране итог «принята», действий решения нет; человеку бот не пишет».

**Число определений** (по файлам, до → после)

| Файл | До | После |
|---|---|---|
| `group-request.scode.test.ts` | 7 (блок «Профиль», считая 3 прогона `test.each` отдельно) | 1 определение в блоке: остался только переход; тесты вне блока без изменений |
| `enrollment-request.scode.test.ts` | 4 в блоке «Профиль» | 1 (переход) |
| `stream-students.scode.test.ts` | 3 в блоке «Профиль» | 2 |
| `student-history.scode.test.ts` | 3 | 2 |
| `stream-card.scode.test.ts` | 3 | 3 (менялись только списки) |
| `stream-enroll.view.test.ts` | 1 `describe` с `test.each` | удалён |

Определений удалено 8: group-request 2, enrollment-request 3, stream-students 1, student-history 1, `stream-enroll.view` 1. Новых определений нет. Итого относительно состояния до ревью `streams/logic` даёт 645 pass (было 653), `mentoring/logic` 127 (было 128), `streams/chat` 174 (было 178).

### Green — правки по ревью

Принял п. 6, 8, 9, 10, 11, 12. Тесты не трогал. Гейт зелёный: `bun run scripts/agent-gate.ts` — 21 пакет, `check` без ошибок. `arch:check` — 0 нарушений. Граф прежний: 689 узлов, 1212 рёбер. `docs gen` ничего не записал, `docs/state` не изменился. Сверх этого прогнал `open-school-bot.preview.test.ts` — 490 pass, 0 fail, так что `.snap` остался прежним.

- **п. 6**, `platform/ui/src/streams/shared/enrollment-request-data.ts`: в JSDoc теперь «Профиля нет — строки человека нет»; слова про «Студент» убраны.
- **п. 8**, `frontend/app/src/profile-person.ts`: «Человек для строк экранов и уведомлений».
- **п. 9**, `platform/ui/src/profile/shared/person-data.ts`: в JSDoc `PersonVo` добавлен «признак личного канала». Пару `const PersonVo` / `type PersonVo` не трогал.
- **п. 10**: пять локальных `contactOf` заменены одним статическим методом `PersonContactExample.of(person)`.
  - Класс лежит в `person-data.ts` рядом с `PERSON_EXAMPLE_COMMUNITY` и `PersonContactVo`.
  - Вместо свободной функции — класс со статическим методом: так принято в проекте (ООП, как `ProfilePerson` и `PersonLabel`), готовой константы-примера для варьируемого человека нет.
  - Локальные `contactOf` и импорты `PERSON_EXAMPLE_COMMUNITY` убраны из `group-request.screen.ts`, `enrollment-request.screen.ts`, `stream-enroll.screen.ts`, `stream-card.screen.ts`, `stream-invite.screen.ts`.
  - `PersonContactExample` пока не экспортирован из `platform/ui/src/index.ts`: примеры живут внутри описания, снаружи он не нужен.
- **п. 11**, `stream-students.screen.ts`: `personOf` теперь `(i, fields: Partial<PersonVo>) => PersonVo`.
- **п. 12**, `decide-group-join.story.ts`: из JSDoc убрана фраза про `leads` на `viewProfile`.
