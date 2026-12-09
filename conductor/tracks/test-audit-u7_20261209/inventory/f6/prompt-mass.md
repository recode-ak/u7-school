# Ф6 · массовый проход по признакам — `frontend/` (удаление по точному списку)

Трек `test-audit-u7_20261209` (u7-school). Удаляешь тесты строго по списку ниже — решения уже приняты, суждение не нужно. Ничего сверх списка не удаляй и не переписывай. Нашёл, что пункт списка не совпадает с файлом (нет такого `it`, `it` проверяет другое) — не трогай его, опиши в отчёте.

Пути — от `frontend/`. Номер строки — начало `test`/`it` на HEAD (может сдвинуться после удалений выше в том же файле — ищи по имени).

Сверка оркестратора: из 129 массовых кандидатов разметки (`inventory/f6/markup.md` § 2) взяты 54; Б-20 (литерал снимка), Б-15, Б-11, двери с вычисленным адресом и выходы с собственной доступностью — к суждению по модулям.

## 1. `ncode`: транзит отказа чтения — код только возвращает `err` чтения (Б-9)

Удалить `test`:
- `courses/logic/src/answer-invite/wish-invited.ncode.test.ts:90` «отказ getStream — отказ загрузки, уведомления нет»
- `courses/logic/src/answer-invite/wish-invited.ncode.test.ts:102` «отказ чтения цели — отказ загрузки, уведомления нет (название id не подменяет)»
- `courses/logic/src/shared/wish-confirmed.ncode.test.ts:39` «отказ чтения автора — отказ загрузки, уведомления нет»
- `courses/logic/src/shared/wish-confirmed.ncode.test.ts:48` «отказ чтения курса — отказ загрузки, уведомления нет (название id не подменяет)»
- `peer-review/logic/src/read-scope-reviews/review-received.ncode.test.ts:93` «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts:99` «отказ getStream — отказ загрузки, уведомления нет»
- `peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts:108` «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `peer-review/logic/src/write-reviews/subject-invited.ncode.test.ts:71` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/choose-next/study-outcome-changed.ncode.test.ts:62` «отказ getStream — отказ загрузки, сообщения нет»
- `streams/logic/src/choose-next/study-outcome.ncode.test.ts:148` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.test.ts:47` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/decide-enrollment-request/enrollment-declined.ncode.test.ts:62` «отказ getStream — отказ загрузки»
- `streams/logic/src/manage-stream/candidate-notice.ncode.test.ts:85` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/candidate-notice.ncode.test.ts:94` «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/program-finished.ncode.test.ts:72` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/program-finished.ncode.test.ts:81` «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/stream-completed.ncode.test.ts:46` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts:37` «отказ getStream — отказ загрузки, сообщения в тему нет»
- `streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts:48` «отказ getStream — отказ загрузки, приветствия нет»
- `streams/logic/src/manage-stream/student-removed.ncode.test.ts:54` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/manage-stream/study-stalled.ncode.test.ts:45` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/reinstate-student/student-reinstated.ncode.test.ts:109` «отказ getStream — отказ загрузки, уведомления нет»
- `streams/logic/src/student-group/group-join-request.ncode.test.ts:76` «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `streams/logic/src/student-group/student-group-outsider.ncode.test.ts:78` «отказ getUsersByIds — отказ загрузки, уведомления нет»

## 2. `ncode`: «ссылок нет» — `links` не задан или возвращает `[]` без ветки (Б-9)

Удалить `test`:
- `streams/logic/src/manage-stream/stream-completed.ncode.test.ts:58` «ссылок нет: «Что дальше?» ушла с этого сообщения»
- `streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts:57` «ссылок нет: сообщение в тему видят все, кнопки ведут в личный диалог (UI-41)»
- `streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts:58` «ссылок нет: приветствие видят все (UI-41)»
- `streams/logic/src/student-group/student-group-setup.ncode.test.ts:20` «ссылок нет»

**Не трогать** `questionnaire/logic/src/fill-questionnaire/questionnaire-closed.ncode.test.ts` «курса в ownerInfo нет — ссылок нет» — у `links` там своя ветка.

## 3. `scode`: дверь без параметров — цель и параметры держит `tsc` (Б-22)

Удалить `test` (у `test.each` — весь `test.each`):
- `streams/logic/src/new-stream/stream-create.scode.test.ts:341` ««Другой модуль» — назад на выбор модуля»
- `streams/logic/src/new-stream/stream-create.scode.test.ts:353` ««Мои потоки» — переход на экран «Мои потоки» ментора»
- `streams/logic/src/new-stream/stream-module-pick.scode.test.ts:166` ««Мои потоки» — переход на экран «Мои потоки» ментора»
- `streams/logic/src/view-stream/stream-card.scode.test.ts:457` ««К моим потокам» — переход на экран «Мои потоки» ментора»
- `home/logic/src/open-menu/home-menu.scode.test.ts:150` `test.each` «дверь «%s» — переход на экран %s» (4 двери, `movedTo(screenName, {})`)

## 4. `scode`: выход «Главное меню» — выход без параметров, доступность по умолчанию (Б-22, Б-9)

Удалить `test` (у `test.each` — весь `test.each`):
- `school/logic/src/explore-school/school-hub.scode.test.ts:159` ««Главное меню» — exited с выходом mainMenu»
- `streams/logic/src/browse-streams/stream-catalog.scode.test.ts:261` ««Главное меню» — выход mainMenu»
- `streams/logic/src/review-alumni/alumni-review.scode.test.ts:459` ««Главное меню» — выход mainMenu: доступно и со строками, и с пустым списком»
- `streams/logic/src/view-stream/stream-left.scode.test.ts:56` ««Главное меню» — выход без данных»
- `streams/logic/src/view-stream/stream-card.scode.test.ts:469` ««Главное меню» — выход без данных»
- `streams/logic/src/enroll-in-stream/stream-enrolled.scode.test.ts:269` ««Главное меню» — выход без данных»
- `peer-review/logic/src/write-reviews/review-hub.scode.test.ts:336` ««Главное меню» — exited с выходом mainMenu»
- `mentoring/logic/src/my-streams/mentor-streams.scode.test.ts:385` ««Главное меню» — выход без данных»
- `courses/logic/src/wish-module/module-wish.scode.test.ts:213` ««Главное меню» — exited с выходом mainMenu»
- `courses/logic/src/answer-invite/stream-invite.scode.test.ts:336` «выход mainMenu» (и пустой после этого `describe('приглашение — «Главное меню»')`)
- `learning/logic/src/shared/study-progress.scode.test.ts:589` ««Главное меню» — исход mainMenu»
- `learning/logic/src/my-study/study-hub.scode.test.ts:1375` `test.each` «режим «%s»: «Главное меню» есть и закрывает сторис выходом mainMenu»

**Не трогать** `courses/logic/src/browse-courses/course-card.scode.test.ts` «пустой каталог — карточки нет, доступно только «Главное меню»…» и переходы «🎓 Моя учёба» в `learning` — там ветка `load` и параметр из данных.

## 5. `scode`: экран без чтений — «UC при открытии не вызываются» (Б-22; `reads: []` в манифесте)

Удалить `test`:
- `school/logic/src/explore-school/school-info.scode.test.ts:53` «UC при открытии не вызываются»
- `streams/logic/src/view-stream/stream-left.scode.test.ts:25` «открывается без чтений: данных нет, вызовов UC нет»
- `peer-review/logic/src/write-reviews/review-guide.scode.test.ts:11` «открывается без чтений: данные пусты, единственное действие — hub»

Если в файле не остаётся ни одного `test`, кроме удаляемых, — проверь: тест открытия экрана (1 к 1 «экран ↔ `scode`») должен остаться. Если удаление по списку оставляет файл пустым — **не удаляй последний** `test`, опиши в отчёте.

## 6. Пустой вход → пустой результат без своей ветки (Б-12)

Удалить `test`:
- `streams/logic/src/shared/student-sort.test.ts:117` «пустой список — пустой»
- `learning/logic/src/shared/program-tree.test.ts:60` «пустое дерево — пусто на всех уровнях»
- `streams/logic/src/shared/standing-marks.test.ts:51` «показанных положений нет — легенда пуста»
- `learning/logic/src/shared/stream-program.scode.test.ts:145` «пустой снимок — проектов нет»
- `school/logic/src/explore-school/school-hub.scode.test.ts:83` «getUsersByIds вернул пустой список — список менторов пуст, хаб открыт»

## 7. Тест читает объявление — примеры экрана (Б-7, CH-01)

- `learning/logic/src/my-study/study-hub.scode.test.ts:363` удалить «каждому примеру экрана соответствует тест загрузки и наоборот». Массив `LOADS` и прочее, что используется другими `test`, — не трогать.

## Уборка

После удалений убери ставшие неиспользуемыми константы, помощники, фикстуры и импорты в тех же файлах; пустой `describe` удали. Тест-киты (`*.test-kit.ts`, `frontend/app/src/testing.ts`) не трогай, даже если помощник там стал реже нужен. Комментарии, ссылающиеся на удалённые `test`, поправь по факту.

## Не трогай

Прод-код, другие тесты, тест-киты, `conductor/` (отчёт не пиши, только последнее сообщение), `data/`, `node_modules/`. Не коммить. Типы не ослабляй.
Команды не читают stdin: файлы — аргументами, без `$(find …)` с пустым результатом.

## Готово

- `bunx biome check --write <изменённые файлы>`, затем `bunx biome check <изменённые файлы>` — без ошибок.
- `bunx tsc --noEmit -p frontend/<модуль>/logic` для каждого затронутого пакета (courses, home, learning, mentoring, peer-review, school, streams) — без ошибок.
- `CI=true bun test ./frontend` — 0 fail; число тестов — в отчёт (до — 2017).
- Отчёт: по каждому пункту 1–7 — сделано / не совпало (что именно); итог команд.
