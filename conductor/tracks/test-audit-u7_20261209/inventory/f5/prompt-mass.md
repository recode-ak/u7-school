# Ф5 · массовый проход по признакам — `backend/` (удаление по точному списку)

Трек `test-audit-u7_20261209` (u7-school). Удаляешь тесты строго по списку ниже — решения уже приняты, суждение не нужно. Ничего сверх списка не удаляй и не переписывай. Нашёл, что пункт списка не совпадает с файлом (нет такого `it`, `it` проверяет другое) — не трогай его, опиши в отчёте.

Пути — от `backend/`. Номер строки — начало `it` на HEAD (может сдвинуться после удалений выше в том же файле — ищи по имени).

## 1. `UNAUTHORIZED` — допуск по `callers` проверяет фреймворк, `callers` видны в снимке `docs/state` (Б-9, В-1)

Удалить `it` (у `it.each` — весь `it.each`, все строки таблицы в нём только про `UNAUTHORIZED`):
- `course/src/step/uc/get-snapshot-steps.uc.test.ts:89` «%s не допущен (callers: system) — UNAUTHORIZED»
- `questionnaire/src/questionnaire/uc/answer.uc.test.ts:192` «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/get-questionnaires-by-user.uc.test.ts:60` «гость — UNAUTHORIZED»
- `questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts:87` «гость — UNAUTHORIZED»
- `questionnaire/src/questionnaire/uc/go-back.uc.test.ts:98` «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/keep-answer.uc.test.ts:115` «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/skip-clarification.uc.test.ts:133` «гость — UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/accept-group-join.uc.test.ts:136` «не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/accept-outsider-leave.uc.test.ts:75` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/approve-join-request.uc.test.ts:110` «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/decline-join-request.uc.test.ts:106` «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/exclude-outsider.uc.test.ts:144` «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/get-group-invite.uc.test.ts:101` «вызывающий — гость: UNAUTHORIZED, ссылки нет»
- `stream/src/group-participant/uc/get-group-join-request.uc.test.ts:109` «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/list-group-outsiders.uc.test.ts:100` «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/list-group-reactions.uc.test.ts:117` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/list-school-organizers.uc.test.ts:46` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/request-group-join.uc.test.ts:147` «не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано»
- `stream/src/stream/uc/edit-stream.uc.test.ts:66` «гость не допущен (callers: user) — UNAUTHORIZED»
- `stream/src/stream/uc/get-stream-enrollment-key.uc.test.ts:69` «гость не допущен (callers: user) — UNAUTHORIZED»
- `stream/src/stream/uc/get-stream-progress.uc.test.ts:87` «вызывающий system не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-abandonment-recipients.uc.test.ts:54` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-course-mentors.uc.test.ts:115` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-group-exclusions.uc.test.ts:67` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-group-recipients.uc.test.ts:56` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-mentors.uc.test.ts:43` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-topic-places.uc.test.ts:59` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-topic-warning-recipients.uc.test.ts:62` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:256` «анонимный вызывающий — UNAUTHORIZED»
- `stream/src/student/uc/accept-group-leave.uc.test.ts:76` «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/student/uc/list-group-exclusions.uc.test.ts:132` «не-system вызывающий не допущен — UNAUTHORIZED»
- `user/src/user/uc/join-community.uc.test.ts:86` «%s (UserCaller) отклонён по callers — UNAUTHORIZED»
- `user/src/user/uc/leave-community.uc.test.ts:84` «%s (UserCaller) отклонён по callers — UNAUTHORIZED»
- `wish/src/wish/uc/cancel-wish.uc.test.ts:129` «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/create-course-wish.uc.test.ts:261` «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/create-module-wish.uc.test.ts:167` «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/list-user-wishes.uc.test.ts:60` «вызывающий guest — UNAUTHORIZED»

Если `it.each` из списка содержит строку не про `UNAUTHORIZED` — удали только строки `UNAUTHORIZED`, остальное не трогай, опиши в отчёте.

## 2. Исключение порта → `SERVER_INTERNAL` — обёртку исключения делает фреймворк (Б-9)

Удалить `it`:
- `course/src/course/uc/get-course.uc.test.ts:50` «сбой репозитория — SERVER_INTERNAL, а не COURSE_NOT_FOUND»
- `course/src/module/uc/get-module-snapshot.uc.test.ts:271` «сбой репозитория модулей — SERVER_INTERNAL, а не MODULE_NOT_FOUND»
- `wish/src/wish/er/fulfill-wish.er.test.ts:286` «сбой вызова (исключение) → SERVER_INTERNAL, ничего не записано»
- `wish/src/wish/er/invite-wishers.er.test.ts:331` «сбой потоков (исключение) → SERVER_INTERNAL, ничего не опубликовано»

**Не трогать** соседние `it` «отказ вызова → ошибка…», «отказ курсов → ошибка…», «отказ пользователей → ошибка…» — это `Err` чужого UC, своя ответственность ER.

## 3. «Версия не прислана — сверки нет» — поведение платформы (Б-9)

Удалить `it`:
- `stream/src/stream/uc/edit-stream.uc.test.ts:514` «expectedVersion не передан — сверки нет»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:229` «expectedVersion не передан — сверки нет»

## 4. Разбор входа и выхода по схеме Def — значения своего `picklist`, схема выхода (Б-8, Р-4)

Удалить `it`:
- `questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts:63` «выход проходит схему выхода Def»
- `stream/src/student/uc/complete-student.uc.test.ts:121` «исход abandoned не принимается — INPUT_VALIDATION»
- `stream/src/student/uc/mark-abandoned.uc.test.ts:62` «причина voluntary не принимается — INPUT_VALIDATION»
- `user/src/user/uc/join-community.uc.test.ts:72` «ключ вне списка — INPUT_VALIDATION, роль не выдана»
- `user/src/user/uc/leave-community.uc.test.ts:70` «ключ вне списка — INPUT_VALIDATION, роли не тронуты»

## 5. Тест читает объявление — `callers` и состав модуля (Б-7, В-1)

- `user/src/user/uc/get-users-by-ids.uc.test.ts:63` — удалить `it.each` «без пользователя-актора (%s) — отвечает (peer-review invite)».
- `dossier/src/dossier.module.test.ts` — удалить файл целиком (единственный `it` — состав пустого модуля). Обычным `rm`, не `git rm`.

## Уборка

После удалений убери ставшие неиспользуемыми константы, помощники, фикстуры субъектов (`anonymous`, `guest`, `GuestCaller`, `SystemCaller` и т. п.) и импорты; пустой `describe` удали. Комментарии, ссылающиеся на удалённые `it`, поправь по факту.

## Не трогай

Прод-код, другие тесты, `conductor/` (кроме отчёта — его не пиши, только последнее сообщение), `data/`, `node_modules/`. Не коммить. Типы не ослабляй.

## Готово

- `bunx biome check --write <изменённые файлы>` (форматирование и неиспользуемые импорты), затем `bunx biome check <изменённые файлы>` — без ошибок.
- `bunx tsc --noEmit -p backend/<модуль>` для каждого затронутого модуля (course, questionnaire, stream, user, wish, dossier) — без ошибок.
- `CI=true bun test ./backend` — 0 fail; число тестов — в отчёт (до — 1310).
- Отчёт: по каждому пункту 1–5 — сделано / не совпало (что именно); итог команд.
