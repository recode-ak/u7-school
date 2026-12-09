## dmg-tech-lead — находки черновика плана (вход брифов)

- Курс: авторство в state (`course.state.ts:43`, `module.state.ts:51`); `listCourses`/`listModules` уже принимают `authorId`, `status`, `allowAll` — нового UC нет.
- Ментор: `listStreams({mentorId})` — только потоки; исходы студентов — новый `getUserMentoring` (`students.findByStream`); отзывы о менторе — направление `student_mentor` (`review.state.ts:33`).
- `PersonPlaces.place(uuid, trace)` — реализация `open-school-bot.ts:90-96` игнорирует аргументы, отдаёт `school.timeZone`; пользователь — `app.callers.resolve(uuid, trace)` → `UserCaller`.
- `registerGuest`: `name` обязателен (`UserState.entries.name`); раннер подставляет «друг» (`telegram-guests.ts:152`, `open-school-bot.const.ts:52`); «друг» в тестах `telegram-guests.test.ts:104`, `telegram-guests.community.test.ts:184`.
- Ник: `ensure()` читает пользователя на каждом апдейте (`telegram-guests.ts:157-158`) — сверка там, `known.user.view().nick`.
- «Студенты» потока (`platform/ui/src/streams/view-stream-students/stream-students.screen.ts`): в `data.student` нет `userId` (есть в коде `row.userId`, `stream-students.scode.ts`); тест `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts`.
- История студента (`platform/ui/src/mentoring/view-student-history/student-history.screen.ts`): `userId` — из `progress.value.student.userId`.
- Карточка потока: `mentorId` есть в `value.mentorId`, в `data` нет (`stream-card.scode.ts:166-211`).
- Заявки: `enrollment-request.scode.ts:93-95` — нет `userId` и `nick`; `group-request.scode.ts:64-71` — `nick` есть, `userId` не выходит в данные.
- Ник ментора текстом: `frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.ts:63-67`, `frontend/courses/chat/src/answer-invite/stream-invite.view.ts:42-44`.
- «Без имени» уже встречается как подпись примеров в `platform/ui` — grep «второй копии» искать по константе, не строке.
- Тесты состава: `user.module.test.ts:14-18`, `open-school.app.test.ts:6`, `peer-review.module.test.ts` (platform и backend), `runners/assembly/tests/u7-app.oplog.test.ts:413,464-468`, `open-school-ui.set.ts`, `scripts/open-school.graph.test.ts`.
- `dmg-ui` 0.25.0 умеет: ошибка домена у поля (`catches: [{ error, field }]`, `frontend-tasks-form.md` сц. 11); кнопка-ссылка `kit.link(label, url)` в виде канала (D-UI-142); параметр экрана `params` + `at({userId})`; общий кирпич — `public.ts` канала модуля-хозяина (`shared-brick.md` §3). Показ имени с пометкой для `*.scode.ts` — класс в `frontend/app`.
- Риски: `getUserStudy` читает все записи человека (json без индексов) — замер; конфликты с `test-audit-u7` в отзывах и `frontend/`.
