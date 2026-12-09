# f6 — разметка тестов `frontend/`: что держит дефект, а что нет

Срез `test-audit-u7_20261209`, фаза f6. Задача — **только разметка**: ни один `*.test.ts` и ни один прод-файл не менялся.

## Метод

Вопрос к каждому `it`: «какой дефект в коде модуля сломает этот тест и только его?» Нет такого дефекта — кандидат на удаление. Проверка «а вдруг пригодится» не основание: тест, который падает от правки текста или от переименования, только тормозит.

Источники: `inventory/f6/tests-raw.txt` (151 файл, 1959 строк: 1536 `test`/`it` + 423 `describe`), `inventory/f6/snap-literals.txt` (278 литералов, дословно совпадающих со снимком превью — готовый маркер Б-20), сами тесты, прод-код среза (`*.scode.ts`, `*.ncode.ts`, `*.view.ts`, помощники `frontend/*/src/{shared,logic}/**`, манифесты `platform/ui/src/<модуль>`) и тест-киты.

Пирамида (`node_modules/dmg-core/docs/reference/testing.md` § 3, `node_modules/dmg-ui/docs/reference/testing.md`):

- **scode** — ветки загрузки, доступность по данным, исходы действий с параметрами из данных, вход в UC, отказ UC → `refused`, собственный расчёт доступности, отказ чтения, меняющий вид;
- **ncode** — только если `load`/`links` ветвятся или считают (иначе уведомление — объявление);
- **вид** — только лимиты, зона времени, усечение, ветвление по нескольким входам, экранирование;
- **помощник** — проверяется один раз у себя, у вызывающих не повторяется.

**Как читать таблицы.** Путь — от `frontend/`. Колонка «it» — число объявлений `test`/`it` в файле (один `it.each` = одно объявление, но несколько прогонов; суммы по таблице не равны числу прогонов). «массово» — число `it` файла, перечисленных в § 2, «суждение» — в § 3; остальные — «оставить».

**Якоря** (эталон разметки, не кандидаты): `peer-review/logic/src/write-reviews/review-input.scode.test.ts` (стр. 265 — текст прежнего ответа в поле ввода), `streams/logic/src/new-stream/stream-create.scode.test.ts` (подсказка «Кодовое слово»), `streams/logic/src/view-stream/stream-edit.scode.test.ts`.

**Чего в frontend нет** (проверено `grep`): `expectTypeOf` (Б-17) — ни одного; `Bun.sleep`/`setTimeout` (Б-23) — ни одного. Эти маркеры в § 2 пусты.

## § 1. Сводка по файлам (151)

| # | файл | вид | it | оставить | массово | суждение |
|---:|---|---|---:|---:|---:|---|
| 1 | `frontend/app/src/card-guard.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 2 | `frontend/app/src/counted-noun.test.ts` | помощник | 2 | 2 | 0 | помощник: свой уровень пирамиды — оставить |
| 3 | `frontend/app/src/level-title.test.ts` | помощник | 9 | 9 | 0 | помощник: свой уровень пирамиды — оставить |
| 4 | `frontend/app/src/list-place.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 5 | `frontend/app/src/page-window.test.ts` | помощник | 8 | 8 | 0 | помощник: свой уровень пирамиды — оставить |
| 6 | `frontend/app/src/program-title.test.ts` | помощник | 3 | 3 | 0 | помощник: свой уровень пирамиды — оставить |
| 7 | `frontend/app/src/progress-bar.test.ts` | помощник | 8 | 8 | 0 | помощник: свой уровень пирамиды — оставить |
| 8 | `frontend/app/src/row-label.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 9 | `frontend/app/src/study-record-states.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 10 | `frontend/app/src/study-status-lines.test.ts` | помощник | 9 | 9 | 0 | помощник: литералы строк — свой уровень, оставить |
| 11 | `frontend/app/src/study-status.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 12 | `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts` | вид | 4 | 2 | 2 | оставить: зона, лимиты, ветвление вида |
| 13 | `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts` | scode | 14 | 13 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 14 | `frontend/courses/logic/src/answer-invite/wish-invited.ncode.test.ts` | ncode | 6 | 4 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 15 | `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts` | scode | 10 | 7 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 16 | `frontend/courses/logic/src/browse-courses/lesson-card.scode.test.ts` | scode | 3 | 3 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 17 | `frontend/courses/logic/src/browse-courses/module-card.scode.test.ts` | scode | 4 | 4 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 18 | `frontend/courses/logic/src/browse-courses/project-card.scode.test.ts` | scode | 2 | 2 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 19 | `frontend/courses/logic/src/browse-courses/stage-card.scode.test.ts` | scode | 3 | 3 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 20 | `frontend/courses/logic/src/shared/catalog-title.test.ts` | помощник | 3 | 3 | 0 | помощник: свой уровень пирамиды — оставить |
| 21 | `frontend/courses/logic/src/shared/wish-confirmed.ncode.test.ts` | ncode | 4 | 2 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 22 | `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts` | scode | 19 | 19 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 23 | `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts` | scode | 9 | 8 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 24 | `frontend/home/chat/src/open-menu/home-menu.view.test.ts` | вид | 5 | 0 | 0 | ветки имени и справки — оставить; литералы блока и шесть отрицаний — снять |
| 25 | `frontend/home/logic/src/open-menu/home-menu.scode.test.ts` | scode | 8 | 0 | 0 | своя availability по данным — ядро файла; двери без параметров и сверка с примером — снять |
| 26 | `frontend/learning/chat/src/my-study/session-reminder.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 27 | `frontend/learning/chat/src/my-study/session-timed-out.view.test.ts` | вид | 3 | 2 | 1 | оставить: зона, лимиты, ветвление вида |
| 28 | `frontend/learning/chat/src/my-study/step-done.view.test.ts` | вид | 4 | 1 | 3 | оставить: зона, лимиты, ветвление вида |
| 29 | `frontend/learning/chat/src/my-study/study-hub.view.test.ts` | вид | 18 | 0 | 0 | зона места, окно возврата, ветки занятия — оставить; литералы и отрицания — переписать/снять |
| 30 | `frontend/learning/chat/src/my-study/study-step.view.test.ts` | вид | 6 | 6 | 0 | оставить: зона, лимиты, ветвление вида |
| 31 | `frontend/learning/chat/src/shared/program-marks.test.ts` | помощник | 6 | 6 | 0 | помощник: свой уровень пирамиды — оставить |
| 32 | `frontend/learning/chat/src/shared/program-step.view.test.ts` | вид | 5 | 3 | 2 | оставить: зона, лимиты, ветвление вида |
| 33 | `frontend/learning/chat/src/shared/session-plural.test.ts` | помощник | 2 | 2 | 0 | помощник: свой уровень пирамиды — оставить |
| 34 | `frontend/learning/chat/src/shared/session-texts.test.ts` | помощник | 5 | 5 | 0 | помощник: свой уровень пирамиды — оставить |
| 35 | `frontend/learning/chat/src/shared/step-body.test.ts` | помощник | 18 | 18 | 0 | помощник: свой уровень пирамиды — оставить |
| 36 | `frontend/learning/chat/src/shared/step-status.test.ts` | помощник | 4 | 4 | 0 | помощник: свой уровень пирамиды — оставить |
| 37 | `frontend/learning/chat/src/shared/study-progress.view.test.ts` | вид | 22 | 0 | 0 | зона, 0%, ветки примеров — оставить; дубли раскладки и литералы — снять |
| 38 | `frontend/learning/logic/src/my-study/session-reminder.ncode.test.ts` | ncode | 7 | 6 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 39 | `frontend/learning/logic/src/my-study/session-timed-out.ncode.test.ts` | ncode | 5 | 4 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 40 | `frontend/learning/logic/src/my-study/step-done.scode.test.ts` | scode | 24 | 23 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 41 | `frontend/learning/logic/src/my-study/study-hub.scode.test.ts` | scode | 89 | 84 | 2 | загрузка хаба, режимы, отказы — оставить; дверь в каталог — снять |
| 42 | `frontend/learning/logic/src/my-study/study-record-marks.test.ts` | помощник | 6 | 6 | 0 | помощник: свой уровень пирамиды — оставить |
| 43 | `frontend/learning/logic/src/my-study/study-step.scode.test.ts` | scode | 27 | 23 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 44 | `frontend/learning/logic/src/shared/program-lesson.scode.test.ts` | scode | 19 | 16 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 45 | `frontend/learning/logic/src/shared/program-project.scode.test.ts` | scode | 16 | 16 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 46 | `frontend/learning/logic/src/shared/program-step.scode.test.ts` | scode | 43 | 37 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 47 | `frontend/learning/logic/src/shared/program-tree.test.ts` | помощник | 12 | 11 | 1 | помощник: свой уровень пирамиды — оставить |
| 48 | `frontend/learning/logic/src/shared/stream-program.scode.test.ts` | scode | 15 | 14 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 49 | `frontend/learning/logic/src/shared/study-progress.scode.test.ts` | scode | 21 | 15 | 1 | чтения и стык с видом — оставить; правила `awaitsOutcome`/`StudyStatus` — снять (домен) |
| 50 | `frontend/mentoring/chat/src/my-streams/mentor-streams.view.test.ts` | вид | 5 | 3 | 2 | оставить: зона, лимиты, ветвление вида |
| 51 | `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts` | вид | 6 | 1 | 5 | оставить: зона, лимиты, ветвление вида |
| 52 | `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts` | вид | 11 | 6 | 5 | оставить: зона, лимиты, ветвление вида |
| 53 | `frontend/mentoring/chat/src/view-student-history/study-duration.test.ts` | помощник | 2 | 2 | 0 | помощник: свой уровень пирамиды — оставить |
| 54 | `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts` | scode | 31 | 19 | 4 | фильтр по субъекту, листание, дверь — оставить; двери без параметров — снять |
| 55 | `frontend/mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts` | scode | 32 | 22 | 0 | перехват отказов и «скрыто ≠ защищено» — оставить; правила доступности — в тест помощника |
| 56 | `frontend/mentoring/logic/src/view-student-history/student-history.scode.test.ts` | scode | 30 | 24 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 57 | `frontend/peer-review/logic/src/read-scope-reviews/review-received.ncode.test.ts` | ncode | 6 | 5 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 58 | `frontend/peer-review/logic/src/read-scope-reviews/scope-reviews.scode.test.ts` | scode | 26 | 26 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 59 | `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts` | ncode | 6 | 4 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 60 | `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts` | scode | 12 | 12 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 61 | `frontend/peer-review/logic/src/write-reviews/review-guide.scode.test.ts` | scode | 2 | 0 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 62 | `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts` | scode | 17 | 15 | 2 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 63 | `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts` | scode | 20 | 19 | 0 | эталон разметки (якорь) — оставить целиком |
| 64 | `frontend/peer-review/logic/src/write-reviews/subject-invited.ncode.test.ts` | ncode | 4 | 3 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 65 | `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts` | вид | 26 | 14 | 7 | усечение и ряд `nav` — оставить; литералы шагов и отрицания — снять |
| 66 | `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-closed.ncode.test.ts` | ncode | 5 | 4 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 67 | `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-continue.ncode.test.ts` | ncode | 5 | 5 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 68 | `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-invited.ncode.test.ts` | ncode | 1 | 1 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 69 | `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-warning.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 70 | `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire.scode.test.ts` | scode | 35 | 33 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 71 | `frontend/questionnaire/logic/src/shared/owner-course.test.ts` | помощник | 5 | 5 | 0 | помощник: свой уровень пирамиды — оставить |
| 72 | `frontend/questionnaire/logic/src/shared/picked-marks.test.ts` | помощник | 3 | 3 | 0 | помощник: свой уровень пирамиды — оставить |
| 73 | `frontend/school/logic/src/explore-school/school-community.scode.test.ts` | scode | 2 | 0 | 0 | открытие 1:1 со scode — оставить; «UC не зовутся» снять (§ 3) |
| 74 | `frontend/school/logic/src/explore-school/school-hub.scode.test.ts` | scode | 10 | 8 | 2 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 75 | `frontend/school/logic/src/explore-school/school-info.scode.test.ts` | scode | 3 | 2 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 76 | `frontend/school/logic/src/explore-school/school-reviews.scode.test.ts` | scode | 17 | 16 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 77 | `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts` | вид | 7 | 2 | 5 | оставить: зона, лимиты, ветвление вида |
| 78 | `frontend/streams/chat/src/choose-next/stream-next.view.test.ts` | вид | 11 | 5 | 6 | оставить: зона, лимиты, ветвление вида |
| 79 | `frontend/streams/chat/src/choose-next/study-outcome-changed.view.test.ts` | вид | 3 | 1 | 2 | оставить: зона, лимиты, ветвление вида |
| 80 | `frontend/streams/chat/src/choose-next/study-outcome.view.test.ts` | вид | 5 | 5 | 0 | оставить: зона, лимиты, ветвление вида |
| 81 | `frontend/streams/chat/src/decide-enrollment-request/enrollment-approved.view.test.ts` | вид | 1 | 1 | 0 | оставить: зона, лимиты, ветвление вида |
| 82 | `frontend/streams/chat/src/decide-enrollment-request/enrollment-declined.view.test.ts` | вид | 3 | 3 | 0 | оставить: зона, лимиты, ветвление вида |
| 83 | `frontend/streams/chat/src/decide-enrollment-request/enrollment-requested.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 84 | `frontend/streams/chat/src/decide-enrollment-request/enrollment-requests.view.test.ts` | вид | 9 | 9 | 0 | оставить: зона, лимиты, ветвление вида |
| 85 | `frontend/streams/chat/src/decide-enrollment-request/student-enrolled.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 86 | `frontend/streams/chat/src/decide-group-join/group-request.view.test.ts` | вид | 6 | 6 | 0 | оставить: зона, лимиты, ветвление вида |
| 87 | `frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.test.ts` | вид | 20 | 19 | 1 | оставить: зона, лимиты, ветвление вида |
| 88 | `frontend/streams/chat/src/enroll-in-stream/stream-enrolled.view.test.ts` | вид | 10 | 10 | 0 | оставить: зона, лимиты, ветвление вида |
| 89 | `frontend/streams/chat/src/manage-stream/inactivity-texts.test.ts` | помощник | 1 | 1 | 0 | помощник: свой уровень пирамиды — оставить |
| 90 | `frontend/streams/chat/src/manage-stream/program-finished.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 91 | `frontend/streams/chat/src/manage-stream/stream-completed.view.test.ts` | вид | 2 | 0 | 0 | вариант «день удаления есть/нет» — оставить без литералов; некролог — снять |
| 92 | `frontend/streams/chat/src/manage-stream/stream-topic-finished.view.test.ts` | вид | 1 | 0 | 1 | оставить: зона, лимиты, ветвление вида |
| 93 | `frontend/streams/chat/src/manage-stream/stream-topic-welcome.view.test.ts` | вид | 2 | 1 | 1 | оставить: зона, лимиты, ветвление вида |
| 94 | `frontend/streams/chat/src/manage-stream/student-removed.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 95 | `frontend/streams/chat/src/manage-stream/study-stalled.view.test.ts` | вид | 1 | 1 | 0 | оставить: зона, лимиты, ветвление вида |
| 96 | `frontend/streams/chat/src/manage-stream/topic-removal-soon.view.test.ts` | вид | 1 | 1 | 0 | оставить: зона, лимиты, ветвление вида |
| 97 | `frontend/streams/chat/src/reinstate-student/student-reinstated.view.test.ts` | вид | 2 | 2 | 0 | оставить: зона, лимиты, ветвление вида |
| 98 | `frontend/streams/chat/src/review-alumni/alumni-review-due.view.test.ts` | вид | 1 | 1 | 0 | оставить: зона, лимиты, ветвление вида |
| 99 | `frontend/streams/chat/src/review-alumni/alumni-review.view.test.ts` | вид | 8 | 6 | 2 | оставить: зона, лимиты, ветвление вида |
| 100 | `frontend/streams/chat/src/review-outsiders/group-outsiders.view.test.ts` | вид | 4 | 2 | 2 | оставить: зона, лимиты, ветвление вида |
| 101 | `frontend/streams/chat/src/student-group/group-join-request.view.test.ts` | вид | 3 | 3 | 0 | оставить: зона, лимиты, ветвление вида |
| 102 | `frontend/streams/chat/src/student-group/student-group-outsider.view.test.ts` | вид | 4 | 4 | 0 | оставить: зона, лимиты, ветвление вида |
| 103 | `frontend/streams/chat/src/student-group/student-group-setup.view.test.ts` | вид | 2 | 1 | 1 | оставить: зона, лимиты, ветвление вида |
| 104 | `frontend/streams/chat/src/view-stream-students/stream-compare.view.test.ts` | вид | 11 | 7 | 4 | оставить: зона, лимиты, ветвление вида |
| 105 | `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts` | вид | 15 | 11 | 4 | оставить: зона, лимиты, ветвление вида |
| 106 | `frontend/streams/chat/src/view-stream/stream-card.view.test.ts` | вид | 10 | 1 | 2 | оставить: зона, лимиты, ветвление вида |
| 107 | `frontend/streams/chat/src/view-stream/stream-edit.view.test.ts` | вид | 1 | 0 | 1 | оставить: зона, лимиты, ветвление вида |
| 108 | `frontend/streams/logic/src/browse-streams/stream-catalog.scode.test.ts` | scode | 15 | 13 | 2 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 109 | `frontend/streams/logic/src/choose-next/stream-next-chosen.scode.test.ts` | scode | 7 | 7 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 110 | `frontend/streams/logic/src/choose-next/stream-next.scode.test.ts` | scode | 28 | 28 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 111 | `frontend/streams/logic/src/choose-next/study-outcome-changed.ncode.test.ts` | ncode | 3 | 2 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 112 | `frontend/streams/logic/src/choose-next/study-outcome.ncode.test.ts` | ncode | 8 | 7 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 113 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.test.ts` | ncode | 3 | 2 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 114 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-declined.ncode.test.ts` | ncode | 4 | 3 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 115 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-request.scode.test.ts` | scode | 17 | 17 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 116 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-requested.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 117 | `frontend/streams/logic/src/decide-enrollment-request/enrollment-requests.scode.test.ts` | scode | 19 | 19 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 118 | `frontend/streams/logic/src/decide-enrollment-request/student-enrolled.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 119 | `frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts` | scode | 17 | 17 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 120 | `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts` | scode | 50 | 46 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 121 | `frontend/streams/logic/src/enroll-in-stream/stream-enrolled.scode.test.ts` | scode | 18 | 17 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 122 | `frontend/streams/logic/src/manage-stream/candidate-notice.ncode.test.ts` | ncode | 6 | 4 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 123 | `frontend/streams/logic/src/manage-stream/program-finished.ncode.test.ts` | ncode | 6 | 4 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 124 | `frontend/streams/logic/src/manage-stream/remove-candidate.scode.test.ts` | scode | 12 | 12 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 125 | `frontend/streams/logic/src/manage-stream/stream-completed.ncode.test.ts` | ncode | 4 | 2 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 126 | `frontend/streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts` | ncode | 4 | 2 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 127 | `frontend/streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts` | ncode | 4 | 2 | 2 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 128 | `frontend/streams/logic/src/manage-stream/student-group-left.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 129 | `frontend/streams/logic/src/manage-stream/student-left.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 130 | `frontend/streams/logic/src/manage-stream/student-removed.ncode.test.ts` | ncode | 3 | 2 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 131 | `frontend/streams/logic/src/manage-stream/study-stalled.ncode.test.ts` | ncode | 3 | 2 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 132 | `frontend/streams/logic/src/manage-stream/topic-removal-soon.ncode.test.ts` | ncode | 6 | 6 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 133 | `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts` | scode | 14 | 11 | 3 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 134 | `frontend/streams/logic/src/new-stream/stream-module-pick.scode.test.ts` | scode | 7 | 6 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 135 | `frontend/streams/logic/src/reinstate-student/student-reinstated.ncode.test.ts` | ncode | 5 | 4 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 136 | `frontend/streams/logic/src/review-alumni/alumni-review-due.ncode.test.ts` | ncode | 2 | 2 | 0 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 137 | `frontend/streams/logic/src/review-alumni/alumni-review.scode.test.ts` | scode | 22 | 18 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 138 | `frontend/streams/logic/src/review-outsiders/group-outsiders.scode.test.ts` | scode | 15 | 10 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 139 | `frontend/streams/logic/src/shared/standing-marks.test.ts` | помощник | 4 | 3 | 1 | помощник: свой уровень пирамиды — оставить |
| 140 | `frontend/streams/logic/src/shared/stream-student-card.test.ts` | помощник | 5 | 5 | 0 | помощник: свой уровень пирамиды — оставить |
| 141 | `frontend/streams/logic/src/shared/student-row-label.test.ts` | помощник | 5 | 5 | 0 | помощник: свой уровень пирамиды — оставить |
| 142 | `frontend/streams/logic/src/shared/student-sort.test.ts` | помощник | 8 | 7 | 1 | порядок домена — оставить; пустой список — снять |
| 143 | `frontend/streams/logic/src/student-group/group-join-request.ncode.test.ts` | ncode | 6 | 5 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 144 | `frontend/streams/logic/src/student-group/student-group-outsider.ncode.test.ts` | ncode | 6 | 5 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 145 | `frontend/streams/logic/src/student-group/student-group-setup.ncode.test.ts` | ncode | 2 | 1 | 1 | оставить: ветки `load`/`links`/действия и отказы, которые код разбирает |
| 146 | `frontend/streams/logic/src/view-stream-students/stream-compare.scode.test.ts` | scode | 30 | 25 | 1 | листание и легенда по странице — оставить; пустая таблица и число чтений — сжать |
| 147 | `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts` | scode | 55 | 53 | 0 | страницы/сортировка/легенда — оставить; число чтений — одна проводка |
| 148 | `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts` | scode | 65 | 57 | 2 | ядро модуля: права, слово потока, заявки; двери без параметров и выход — снять |
| 149 | `frontend/streams/logic/src/view-stream/stream-details.scode.test.ts` | scode | 4 | 4 | 0 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 150 | `frontend/streams/logic/src/view-stream/stream-edit.scode.test.ts` | scode | 24 | 23 | 1 | оставить: загрузка по данным, двери с параметрами, исходы действий |
| 151 | `frontend/streams/logic/src/view-stream/stream-left.scode.test.ts` | scode | 4 | 2 | 2 | оставить: загрузка по данным, двери с параметрами, исходы действий |

Итого файлов: **151**. Объявлений `it`: **1536**.

## § 2. Массовые кандидаты по маркерам

Здесь только механическое: сценарий повторяет строку кода или поведение платформы, и другого дефекта, кроме этого повторения, у него нет. Роли, статусы и матрицы — в § 3.

### 2.1 Б-9 · ncode: транзит отказа чтения — 24 `it`

Код уведомления на отказе чтения делает `if (!x.ok) return x` — одна строка ветки. Проверка «отказ → отказ загрузки» повторяет эту строку; ни один другой дефект её не ломает. Тест-двойник ветки: у платформы транзит считается объявлением.

- `frontend/courses/logic/src/answer-invite/wish-invited.ncode.test.ts:90` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/courses/logic/src/answer-invite/wish-invited.ncode.test.ts:102` — «отказ чтения цели — отказ загрузки, уведомления нет (название id не подменяет)»
- `frontend/courses/logic/src/shared/wish-confirmed.ncode.test.ts:39` — «отказ чтения автора — отказ загрузки, уведомления нет»
- `frontend/courses/logic/src/shared/wish-confirmed.ncode.test.ts:48` — «отказ чтения курса — отказ загрузки, уведомления нет (название id не подменяет)»
- `frontend/peer-review/logic/src/read-scope-reviews/review-received.ncode.test.ts:93` — «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts:99` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts:108` — «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `frontend/peer-review/logic/src/write-reviews/subject-invited.ncode.test.ts:71` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/choose-next/study-outcome-changed.ncode.test.ts:62` — «отказ getStream — отказ загрузки, сообщения нет»
- `frontend/streams/logic/src/choose-next/study-outcome.ncode.test.ts:148` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.test.ts:47` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/decide-enrollment-request/enrollment-declined.ncode.test.ts:62` — «отказ getStream — отказ загрузки»
- `frontend/streams/logic/src/manage-stream/candidate-notice.ncode.test.ts:85` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/candidate-notice.ncode.test.ts:94` — «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/program-finished.ncode.test.ts:72` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/program-finished.ncode.test.ts:81` — «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/stream-completed.ncode.test.ts:46` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts:37` — «отказ getStream — отказ загрузки, сообщения в тему нет»
- `frontend/streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts:48` — «отказ getStream — отказ загрузки, приветствия нет»
- `frontend/streams/logic/src/manage-stream/student-removed.ncode.test.ts:54` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/manage-stream/study-stalled.ncode.test.ts:45` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/reinstate-student/student-reinstated.ncode.test.ts:109` — «отказ getStream — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/student-group/group-join-request.ncode.test.ts:76` — «отказ getUsersByIds — отказ загрузки, уведомления нет»
- `frontend/streams/logic/src/student-group/student-group-outsider.ncode.test.ts:78` — «отказ getUsersByIds — отказ загрузки, уведомления нет»

### 2.2 Б-9 · ncode: «ссылок нет» — 5 `it`

`links` не задан (у платформы по умолчанию `[]`) или возвращает `[]`. Тест держит поведение платформы, а не код модуля.

- `frontend/streams/logic/src/manage-stream/stream-completed.ncode.test.ts:58` — «ссылок нет: «Что дальше?» ушла с этого сообщения»
- `frontend/streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts:57` — «ссылок нет: сообщение в тему видят все, кнопки ведут в личный диалог (UI-41)»
- `frontend/streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts:58` — «ссылок нет: приветствие видят все (UI-41)»
- `frontend/streams/logic/src/student-group/student-group-setup.ncode.test.ts:20` — «ссылок нет»
- `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-closed.ncode.test.ts:73` — «курса в ownerInfo нет — ссылок нет»

### 2.3 Б-22 · дверь/переход без параметров — 9 `it`

`movedTo('экран', {})` — адрес без параметров: и экран, и отсутствие параметров держит тип. Удалять; если экран получил параметр — tsc покажет на переходе.

- `frontend/streams/logic/src/browse-streams/stream-catalog.scode.test.ts:233` — ««Только активные» — канонический адрес без флагов»
- `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts:341` — ««Другой модуль» — назад на выбор модуля»
- `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts:353` — ««Мои потоки» — переход на экран «Мои потоки» ментора»
- `frontend/streams/logic/src/new-stream/stream-module-pick.scode.test.ts:166` — ««Мои потоки» — переход на экран «Мои потоки» ментора»
- `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:457` — ««К моим потокам» — переход на экран «Мои потоки» ментора»
- `frontend/learning/logic/src/my-study/study-hub.scode.test.ts:1351` — «записей нет: «Потоки» есть, переход — каталог потоков без параметров»
- `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts:260` — ««След. ▶️» и «◀️ Пред.» — адрес соседней страницы; канонический адрес без фильтра по умолчанию и без нулевой страницы»
- `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts:335` — «возврат на «набор и идёт» — канонический адрес без фильтра»
- `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts:372` — ««➕ Создать поток» у ментора школы — выбор модуля мастера потока; доступна и при потоках, и без них»

### 2.4 Б-22 · экран без чтений: «данных нет, UC не зовутся» — 3 `it`

Экран не имеет `reads` и не зовёт UC — это видно из объявления (Def + снимок состояния). Тест «UC не вызывались» без чтений ничего не защищает: ломать нечего.

- `frontend/school/logic/src/explore-school/school-info.scode.test.ts:53` — «UC при открытии не вызываются»
- `frontend/streams/logic/src/view-stream/stream-left.scode.test.ts:25` — «открывается без чтений: данных нет, вызовов UC нет»
- `frontend/peer-review/logic/src/write-reviews/review-guide.scode.test.ts:11` — «открывается без чтений: данные пусты, единственное действие — hub»

### 2.5 Б-20 · ожидание целиком = литерал снимка — 46 `it`

Всё ожидание `it` — строки, дословно совпадающие со снимком превью (`snap-literals.txt`), без зоны, лимита, усечения и ветвления по нескольким входам. Дословность держит снимок; тест дублирует его литералы и падает от любой правки текста дважды.

- `frontend/streams/chat/src/manage-stream/stream-topic-finished.view.test.ts:10` — «три абзаца: итог, дата удаления темы и кто останется, где выбрать»
- `frontend/streams/chat/src/manage-stream/stream-topic-welcome.view.test.ts:15` — «название, старт, место и назначение темы»
- `frontend/streams/chat/src/student-group/student-group-setup.view.test.ts:8` — «обе проблемы: заголовок, два пункта, напоминание»
- `frontend/streams/chat/src/view-stream/stream-edit.view.test.ts:23` — «заголовок с потоком и три строки с подписями — именно в этом порядке»
- `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts:48` — «пример next: заголовок, поток, выбор, что дальше — в этом порядке»
- `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts:57` — «пример lastModule: «дальше» — курс пройден»
- `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts:63` — «пример repeat: приглашение на этот модуль»
- `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts:69` — «пример undecided: срок в группе»
- `frontend/streams/chat/src/choose-next/stream-next-chosen.view.test.ts:76` — «пример noChoice: поток и «выбор не найден», без заголовка «записан»»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:43` — «выпускник с выбором: заголовок, поток, исход, три последствия и «Твой выбор» — именно в этом порядке»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:90` — «нет учёбы / нет записи: своя строка без выбора»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:140` — «исход «%s»: подпись и последствия «повторить» / «не решил»»
- `frontend/streams/chat/src/choose-next/study-outcome-changed.view.test.ts:33` — «исход %s: текст сообщения о смене итога»
- `frontend/streams/chat/src/choose-next/study-outcome-changed.view.test.ts:56` — «в конце — куда идти с вопросом об итоге»
- `frontend/streams/chat/src/review-alumni/alumni-review.view.test.ts:44` — «две строки: заголовок, строки по порядку данных (выбор — подписью), пояснение с числом месяцев в конце»
- `frontend/streams/chat/src/review-alumni/alumni-review.view.test.ts:166` — «список пуст: заголовок и «✅ Выпускников для пересмотра нет.», пояснения нет»
- `frontend/streams/chat/src/review-outsiders/group-outsiders.view.test.ts:36` — «две строки: заголовок, «— Имя (@ник), вошёл …» по порядку данных, пояснение в конце»
- `frontend/streams/chat/src/review-outsiders/group-outsiders.view.test.ts:82` — «список пуст: заголовок и «✅ Участников без основания нет.», пояснения про исключение нет»
- `frontend/streams/chat/src/view-stream-students/stream-compare.view.test.ts:63` — «строки таблицы — по подписи на студента, в порядке данных»
- `frontend/streams/chat/src/view-stream-students/stream-compare.view.test.ts:119` — «легенда — значки данных с мягкими словами через « · », по порядку данных»
- `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts:90` — «ненулевые итоги названы с числом, нулевые отсутствуют»
- `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts:145` — «строки статуса и последнего занятия выведены по данным»
- `frontend/streams/chat/src/view-stream/stream-card.view.test.ts:66` — «вправе править, слова нет: «🔑 Кодовое слово: не задано»»
- `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts:30` — «итога нет: заголовок «Итог», студент и поток, строки «Сейчас» нет»
- `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts:40` — «итог %s: «Сменить итог» и «Сейчас: %s»»
- `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts:57` — «зачислен и не начал: слова о том, что итог ставить рано»
- `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts:63` — «ушёл: слова о том, что действий нет»
- `frontend/mentoring/chat/src/set-student-outcome/student-outcome.view.test.ts:69` — «прав нет: итог ставит ментор потока»
- `frontend/mentoring/chat/src/my-streams/mentor-streams.view.test.ts:27` — «поток есть: заголовок, фильтр, легенда статусов, «Страницы» нет»
- `frontend/mentoring/chat/src/my-streams/mentor-streams.view.test.ts:49` — «%s: пустой список»
- `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:41` — «заголовок с именем, поток, «Страница» нет при одной странице»
- `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:49` — «имени нет — «студент»; страниц несколько — «Страница k из n»»
- `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:56` — «шагов нет — слова об этом»
- `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:91` — «зачтён синхронизацией: пометка вместо времени»
- `frontend/mentoring/chat/src/view-student-history/student-history.view.test.ts:107` — «места нет: «Шаг убран из программы», остальное сохранено»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:120` — «одиночный: заголовок, вопрос, список «N. ( )», приписка; выбранного нет — все пустые»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:161` — «множественный: список «N. [ ]» / «N. [x]» по chosen, приписка про «След.»»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:186` — «текстовый: списка нет, приписка прежняя»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:227` — «множественный: «[x] Другое: «текст»», а у снятой отметки уточнения не видно»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:265` — «шаг уточнения: приписка «Ты выбрал «Другое». Уточни…», список остаётся с отметкой»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:284` — «шаг уточнения множественного: в приписке — вариант с withText среди выбранных»
- `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts:304` — «текстовый вопрос с прежним ответом — «Твой прежний ответ: «…»» вместе с припиской»
- `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts:43` — «поток идёт со словом — про заявку сказано, слово названо»
- `frontend/learning/chat/src/my-study/step-done.view.test.ts:35` — «занятие закрыл конец программы: «⏱ Занятие закрыто: 1 ч 25 мин, пройдено шагов: 4» — после итога программы»
- `frontend/learning/chat/src/shared/program-step.view.test.ts:31` — «запись не учится, шаг текущий в дереве (stopped): «⏸ Остановился здесь» вместо «▶️ В процессе»»
- `frontend/learning/chat/src/my-study/session-timed-out.view.test.ts:18` — «три предложения: закрыто после часа без действий, итог занятия, можно вернуть в течение трёх часов»

### 2.6 Б-15 · некролог: `not.toContain` прежнего текста — 12 `it`

Проверка «такой строки нет» вместо требования. Ни один будущий дефект она не ловит (кроме возврата текста, которого уже не будет), а при переформулировке текста падает первой.

- `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts:54` — «вход закрыт (завершён или архив) — «🔒 Набор на поток закрыт.», про заявку ничего»
- `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts:240` — «поток идёт (вход заявкой) — «Записаться» доступна, текста «набор закрыт» нет; переход на экран записи»
- `frontend/streams/chat/src/view-stream/stream-card.view.test.ts:79` — «не вправе править, слова у потока нет: строки про слово нет»
- `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts:113` — «итогов нет — ни одной строки итогов»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:80` — «без подписи выбора строки «Твой выбор» нет»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:128` — «не прошёл: строки «дальше» нет, «повторить» и «не решил» есть»
- `frontend/streams/chat/src/choose-next/stream-next.view.test.ts:163` — «ещё учится: последствий нет»
- `frontend/learning/chat/src/my-study/step-done.view.test.ts:47` — «блока closed нет: строки про занятие нет, текст итога программы прежний»
- `frontend/learning/chat/src/my-study/step-done.view.test.ts:55` — «урок и проект: строки про занятие нет»
- `frontend/learning/chat/src/shared/program-step.view.test.ts:46` — «текущий шаг без занятия: строки «Занятие не начато» нет»
- `frontend/streams/chat/src/view-stream-students/stream-compare.view.test.ts:134` — «легенда называет только значки данных»
- `frontend/streams/chat/src/enroll-in-stream/stream-enroll.view.test.ts:145` — ««набор закрыт» для идущего потока не печатается»

### 2.7 Б-12 · пустой вход → пустой результат — 8 `it`

`map`/`filter` по пустому списку даёт пустой — тавтология языка. Тест падает только от падения самого `map`.

- `frontend/streams/logic/src/shared/student-sort.test.ts:117` — «пустой список — пустой»
- `frontend/learning/logic/src/shared/program-tree.test.ts:60` — «пустое дерево — пусто на всех уровнях»
- `frontend/streams/logic/src/shared/standing-marks.test.ts:51` — «показанных положений нет — легенда пуста»
- `frontend/learning/logic/src/shared/stream-program.scode.test.ts:145` — «пустой снимок — проектов нет»
- `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts:78` — «кампаний нет — карточек нет, доступно только «Главное меню»»
- `frontend/school/logic/src/explore-school/school-reviews.scode.test.ts:177` — «потоков у школы нет — пусто, listScopeReviews не вызывается»
- `frontend/school/logic/src/explore-school/school-hub.scode.test.ts:83` — «getUsersByIds вернул пустой список — список менторов пуст, хаб открыт»
- `frontend/streams/logic/src/view-stream-students/stream-compare.scode.test.ts:460` — «студентов нет — таблица пуста, листания и переключателя выбывших нет; «К студентам» остаётся»

### 2.8 Б-7 · тест читает объявление — 8 `it`

Тест перечитывает состав (примеры, поля, действия, полноту примеров) — это объявление модуля: его держат тип, `arch:check` и снимок состояния (TST-09).

- `frontend/learning/logic/src/my-study/session-reminder.ncode.test.ts:60` — «примеры — at20 и at10; получатель — userId из payload; ссылка — хаб учёбы»
- `frontend/learning/logic/src/my-study/session-timed-out.ncode.test.ts:92` — «пример один — default; получатель — userId из payload; ссылка — хаб учёбы»
- `frontend/streams/logic/src/review-outsiders/group-outsiders.scode.test.ts:190` — «в списке есть строки — действие одно, доступно; строки действия — participantId и готовые подписи, по порядку списка»
- `frontend/learning/logic/src/my-study/study-hub.scode.test.ts:363` — «каждому примеру экрана соответствует тест загрузки и наоборот»
- `frontend/learning/logic/src/shared/study-progress.scode.test.ts:308` — «каждому примеру экрана соответствует тест загрузки и наоборот; «foreign» нет — записи нет отказом»
- `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts:155` — ««Создать поток»: четыре поля по порядку с подписями, подсказками и примерами, название по умолчанию — «модуль - номер», не правка; getNextStreamNumber зван с пустым входом»
- `frontend/streams/logic/src/view-stream/stream-edit.scode.test.ts:230` — ««Описание»: восемь полей, начальные значения из данных, режим правки с версией»
- `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:628` — «поле `enrollmentKey` действия ввода слова — секрет формы (F.secret), а не обычное поле; подпись и подсказка из домена, без пределов и примера»

### 2.9 Б-6 / Б-9 · транзит рантайма: одна проводка на модуль — 12 `it`

Выход в меню — платформенный транзит, одинаковый у экранов. Оставляем по одной проводке на модуль (school, streams, peer-review, courses, mentoring; home — своя), остальные — дубли.

- `frontend/school/logic/src/explore-school/school-hub.scode.test.ts:159` — ««Главное меню» — exited с выходом mainMenu»
- `frontend/streams/logic/src/browse-streams/stream-catalog.scode.test.ts:261` — ««Главное меню» — выход mainMenu»
- `frontend/streams/logic/src/review-alumni/alumni-review.scode.test.ts:459` — ««Главное меню» — выход mainMenu: доступно и со строками, и с пустым списком»
- `frontend/streams/logic/src/view-stream/stream-left.scode.test.ts:56` — ««Главное меню» — выход без данных»
- `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:469` — ««Главное меню» — выход без данных»
- `frontend/streams/logic/src/enroll-in-stream/stream-enrolled.scode.test.ts:269` — ««Главное меню» — выход без данных»
- `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts:336` — ««Главное меню» — exited с выходом mainMenu»
- `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts:385` — ««Главное меню» — выход без данных»
- `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts:213` — ««Главное меню» — exited с выходом mainMenu»
- `frontend/learning/logic/src/my-study/study-step.scode.test.ts:469` — ««🎓 Моя учёба» — переход в хаб этого потока, UC занятия не вызываются»
- `frontend/learning/logic/src/my-study/step-done.scode.test.ts:445` — ««🎓 Моя учёба» — переход в хаб этого потока на любом уровне, UC занятия не вызываются»
- `frontend/learning/logic/src/shared/program-step.scode.test.ts:702` — ««🎓 Моя учёба» — переход в хаб этого потока, UC занятия не вызываются»

### 2.10 Б-11 · тавтология — 2 `it`

Проверка не может провалиться от дефекта кода: утверждение вида «есть хотя бы одна строка» после явно переданных строк.

- `frontend/streams/chat/src/view-stream-students/stream-compare.view.test.ts:165` — «строки есть — ни одного пустого состояния»
- `frontend/streams/chat/src/view-stream-students/stream-students.view.test.ts:235` — «студент есть — ни одного пустого состояния»

### 2.11 Б-17 (`expectTypeOf`) и Б-23 (`Bun.sleep`/`setTimeout`)

Ни одного вхождения в `frontend/**/*.test.ts` — маркеры к этому срезу не применимы. Список пуст намеренно, а не пропущен.

## § 3. Суждение по файлам

Только `it`, у которых есть признак или сомнение. Порядок — по файлам, внутри — по строкам. «Оставить» без пометки = тест держит дефект своего уровня.

### `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts` (scode, 10 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 223 | «пустой каталог — карточки нет, доступно только «Главное меню»; выход mainMenu» | — | оставить | пустой каталог: карточки нет, только выход |
| 233 | «курс вне списка — читается getCourse, позиции и соседей нет, листания нет» | — | оставить | курс вне списка: читается `getCourse`, листания нет |
| 308 | «активное желание — «Моё желание» ведёт на courseWish без UC, «Хочу» скрыто» | — | оставить | активное желание: «Моё желание» без UC |

### `frontend/home/chat/src/open-menu/home-menu.view.test.ts` (вид, 5 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 41 | «имя есть — «👋 Привет, имя!», пустая строка и строка «что здесь»» | Б-20 + Б-6 (дубль :47) | слить с :47 в один `it` на ветку имени, ожидание — без литералов | `GREETING` дословно есть в снимке (`:38`); «имя есть/нет» — одна ветка вида |
| 47 | «имени нет — «👋 Привет!» и та же строка «что здесь»» | Б-20 | оставить после слияния | ветка «имени нет» — своя строка вида |
| 64 | «справка закрыта — блока «Как со мной работать:» нет» | Б-15 | удалить | «блока нет» — отрицание снимка; закрытая справка — это прежний текст, а не отсутствие блока |
| 71 | «справка открыта — после строки «что здесь» пустая строка и ровно шесть строк блока по порядку» | Б-20 (HELP_BLOCK = снимок) + «ровно шесть» | переписать: проверять «после строки „что здесь“ идёт блок справки», литералы убрать | пять литералов блока дословно в снимке (`:55`–`:60`) |
| 78 | «подписи и подсказки дверей и локальное действие в блок не попадают» | Б-15 (6 `not.toContain`) | удалить | шесть отрицаний подписей; ни одно не поймает дефект, который не поймал бы :71 |

### `frontend/home/logic/src/open-menu/home-menu.scode.test.ts` (scode, 8 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 63 | «состав дверей по человеку: %s» | Б-1? нет — своя availability по данным | оставить, свести таблицу к 3 входам | `hasStudy` из `listOwnStudents`, «Менторинг» из субъекта — решение экрана, не правило домена |
| 94 | «человека нет (субъект не определён) — состав гостя, имя пустое, без отказа» | — | оставить | ветка «субъекта нет»: состав гостя, имя пустое, без броска |
| 105 | «записи читаются один раз пустым входом; данные — как пример «студент»» | Б-10 (сверка с примером Def) | переписать в одну проводку без сверки чтений | пример — объявление (TST-09); число чтений видит `RuntimeKit`; ветка `hasStudy` покрыта :63/:118 |
| 118 | «записей нет — данные как пример «гость»: имя из профиля субъекта, записей нет» | — | оставить | ветка «записей нет» из пустого ответа |
| 124 | «имя берётся из профиля субъекта» | — | оставить | сборка данных из субъекта |
| 132 | «отказ listOwnStudents скрывает только «Моя учёба»: экран готов, остальные двери на месте, дефекта нет» | — | оставить | отказ чтения меняет вид — не кандидат |
| 150 | «дверь «%s» — переход на экран %s» | Б-22 | удалить | четыре двери без параметров — адрес держит тип `movedTo` |
| 166 | ««Помощь» переключает показ справки туда и обратно; сначала справка закрыта» | — | оставить | локальное действие экрана (переключение `state.help`) |

### `frontend/learning/chat/src/my-study/study-hub.view.test.ts` (вид, 18 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 50 | «заголовок, название потока, состояние, «завершён» и прогресс — именно в этом порядке» | Б-20 (3 литерала) + порядок абзацев | переписать: порядок блоков проверять по данным, литералы убрать | порядок — свойство вида, но тексты дословно в снимке |
| 68 | «состояние %s — строка «%s»» | Б-20 (6 литералов), матрица состояний | оставить как матрицу «состояние → строка», ожидание — по `StudyRecordStates`, не литералами | словарь состояний домена; литералы строк дублируют снимок |
| 90 | «в одном режиме печатается одна строка состояния» | Б-11 (тавтология) | удалить | утверждение «есть хотя бы одна из перечисленных строк» после явно переданного состояния |
| 107 | «названия потока нет: «Поток: без названия»» | Б-20 | оставить (ветка «названия нет») | ветка подстановки, литерал один |
| 116 | «поток завершён (streamEnded): строка «🏁 Поток завершён.»; не завершён — строки нет» | Б-20 + Б-15 (два входа) | проверить только ветку «streamEnded» | одна строка + отрицание; отрицание — некролог |
| 125 | «прогресс модуля — «📊 Прогресс: [полоса] c/t»; без module строки нет» | Б-20 + Б-15 | оставить одну ветку «module есть» | прогресс печатает вид; «строки нет» — отрицание |
| 152 | «заголовок и приглашение выбрать поток; строки идут кнопками — в текст не попадают» | Б-20 | оставить | режим списка: строки не печатаются видом (кнопки) |
| 158 | ««не записан» и абзац про каталог — без названия потока и без состояния» | Б-20 | оставить | режим «записей нет» |
| 200 | «блока занятия нет (запись не учится или шага нет): строк занятия нет» | Б-15 (`not.toMatch(/Занятие/)`) | удалить | отрицание по слову «занятие» — ловит только возврат слова, которого не будет |
| 206 | «занятия нет: группа занятия «Сейчас: ⏸ Занятие не начато» — отдельным абзацем после группы учёбы» | Б-20 (3 литерала) | оставить: ветка «занятия нет» и абзац | свойство вида — абзац после группы учёбы |
| 219 | «занятие идёт: «Сейчас: ▶️ Занятие идёт с 19:40 (UTC+5)» — время начала по зоне места, даты нет в те же сутки» | зона места + сутки | оставить | зона Asia/Oral и «даты нет в те же сутки» — не покрыть снимком |
| 233 | «занятие началось в одни сутки зоны, а последнее действие — в другие: к времени добавляется дата дд.мм.гггг» | зона места (граница суток) | оставить | граница суток в зоне |
| 249 | «закрыто по таймеру, окно возврата открыто: итог занятия и срок «до 22:40 (UTC+5)»» | зона места + срок возврата | оставить | окно возврата и зона |
| 261 | «последнее занятие закрыто (%s): дата, длительность, шаги, возврата нет» | матрица `closedBy` self/program_end | оставить одну ветку | два значения дают один текст — второй вход не нужен |
| 274 | «закрыто по таймеру, окна возврата уже нет (его отсёк UC): «Последнее занятие:» без срока возврата» | — | оставить | ветка «окна возврата нет» (его отсёк UC) |
| 289 | «восстановленное занятие «последним» не показывается (начало оценено по медиане): как «занятия нет»» | — | оставить | ветка `reconstructed`: «последним» не показывается |
| 298 | «идёт новое занятие, а прежнее закрыто таймером (окна уже нет): только строка «идёт»» | — | оставить | приоритет «идёт» над «последним» |
| 325 | «дверь — отдельной кнопкой вне рядов: ключа ряда нет, место между «Поток» и «Мои потоки»» | Б-7 (читает `NAMES` порядка Def) | переписать в проверку «дверь вне рядов», порядок не перечислять | порядок — объявление Def (TST-09) |

### `frontend/learning/chat/src/shared/study-progress.view.test.ts` (вид, 22 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 109 | «пример full: заголовок, прогресс по модулю, прогресс по проекту, темп и дата — именно в этом порядке» | Б-20 (12 литералов) + порядок | оставить порядок блоков, литералы убрать | пример `full` — снимок |
| 131 | «категории времени — отдельная группа «Шаги по времени:» через абзац после темпа» | Б-20 | оставить | своя группа «Шаги по времени:» |
| 145 | «пример noCurrent: программа пройдена — блока «Прогресс по проекту» нет, остальное на месте» | Б-20 (3) + Б-15 | оставить ветку noCurrent | отрицание блока — некролог |
| 156 | «пример noTime: медианы нет — строки «Типичное время» нет, категории с нулями печатаются» | Б-20 (4) | оставить ветку noTime | медианы нет — своя ветка |
| 167 | «урока нет, проект есть: строка «📝 Урок» не печатается» | Б-20 | оставить | ветка «урока нет, проект есть» |
| 179 | «даты записи нет — строки «В обучении» нет» | Б-20 | оставить | ветка «даты записи нет» |
| 190 | «дата записи — по зоне места: 22:00 UTC 25 августа в Уральске уже 26-е» | зона места (граница суток) | оставить | UTC → Asia/Oral |
| 213 | «пример withSessions: «🗓 Занятий: 12» и «⏱ Закрыто таймером: 25% занятий» — сразу под заголовком «Темп и усидчивость», до времени на шаг» | Б-20 + порядок | оставить | порядок блоков темпа |
| 222 | «пример noClosed: занятия есть, закрытых нет — та же подпись «Закрыто таймером», значение «пока не считается», без процента» | Б-20 | оставить | ветка `noClosed`: «пока не считается» |
| 230 | «пример noSessions: «🗓 Занятий: 0», доли нет — ни процента, ни «пока не считается»» | Б-20 | оставить | ветка `noSessions`: занятий 0, доли нет |
| 237 | «доля 0% при закрытых занятиях — «Закрыто таймером: 0% занятий», а не «не считается»» | граница 0% | оставить | 0% при закрытых — не «не считается» |
| 245 | «подпись времени на шаг — без уточнения «(по занятиям)»» | Б-20 | оставить | подпись времени на шаг |
| 255 | «студент: «📊 Мой прогресс — {поток}» первой строкой, без имени» | Б-20 | оставить | заголовок по аудитории |
| 261 | «%s: «📊 Прогресс — {имя}» первой строкой, поток в тексте» | матрица (2 входа) | оставить | свой вход — аудитория |
| 272 | «%s: имени нет — заголовок с потоком, без «undefined»» | матрица | оставить | свой вход |
| 286 | «студент, ментор и гость: те же строки прогресса, различаются только заголовок и строки статуса» | Б-4 (раскладка не зависит от аудитории) | удалить | держит вид, а не данные; та же раскладка проверена на `full` (:109) |
| 296 | «пример mentorStudying — та же раскладка прогресса, что у full» | Б-4 | удалить | дубль :109 на другом примере |
| 310 | «строки статуса и последнего занятия выведены по данным — слова в `StudyStatusLines`» | Б-20 + Б-4 | оставить одну строку | строки статуса — помощник `StudyStatusLines` (§ 5) |
| 317 | «строки статуса одни и те же у студента, ментора и гостя» | Б-4 | удалить | «одни и те же у трёх аудиторий» — свойство, а не дефект |
| 329 | «состояние %s: подпись итога и «не освоен / не пройден»» | матрица | оставить | свой вход |
| 347 | «ушёл: признаки исхода переданы в строку состояния — причина ухода названа» | Б-1 (признаки исхода — домен) | оставить: одно значение признака | правило ухода — домен; экран только передаёт |
| 359 | «ждёт старта потока (`waiting`): строк статуса нет» | Б-15 | удалить | «строк статуса нет» — отрицание |

### `frontend/learning/logic/src/my-study/study-hub.scode.test.ts` (scode, 89 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 1494 | «ответ getStudentProgress без progress (потока нет): хаб открыт, module и currentStep нет» | — | оставить | `getStudentProgress` без `progress`: хаб открыт, данных нет |
| 1558 | «записей нет: прогресс не читается» | — | оставить | записей нет — прогресс не читается |
| 1635 | «отказ чтения кампаний скрывает только дверь: запись и её кнопки на месте» | — | оставить | отказ кампаний скрывает только дверь отзывов |

### `frontend/learning/logic/src/my-study/study-step.scode.test.ts` (scode, 27 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 534 | «без closedStreamId: поля closedElsewhere нет, чтений чужого потока нет» | — | оставить | без `closedStreamId` поля нет, чужой поток не читается |
| 543 | «поток из closedStreamId не читается: экран готов, строки нет» | — | оставить | поток из `closedStreamId` не читается |
| 556 | «closedStreamId равен текущему потоку: строки нет, лишнего чтения нет» | — | оставить | `closedStreamId` = текущий: строки нет |

### `frontend/learning/logic/src/shared/program-lesson.scode.test.ts` (scode, 19 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 154 | «студент: шаг снимка без узла в дереве — строкой без статуса и без кнопки» | — | оставить | шаг снимка без узла дерева — без статуса и кнопки |
| 177 | «гость: шаги «Шаг N» без кнопок, UC заголовков не вызывается» | Б-4/Б-11 (гость: «UC заголовков не вызывается») | оставить без «UC не вызывается» | отрицание про UC — платформенное; кнопок нет — своё |
| 380 | «запись закрыта (ушёл): статусы шагов по дереву читаются, currentStep и кнопки нет» | — | оставить | запись закрыта: статусы по дереву, кнопок нет |

### `frontend/learning/logic/src/shared/program-step.scode.test.ts` (scode, 43 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 171 | «архивный шаг открывается без метки 🗄 и «В архиве»» | — | оставить | архивный шаг студенту без метки 🗄 |
| 327 | «текущий шаг перед закрытым: nextId в данных нет — «След.» нет, «Пред.» есть» | — | оставить | `nextId` нет — «След.» нет |
| 398 | «пример closed: пройденный шаг — тело и статус есть, completion и currentStep нет» | — | оставить | пример closed: `completion` нет |
| 474 | «ментор: «Моей учёбы» нет, completion в данных нет» | — | оставить | ментору «Моей учёбы» нет |
| 659 | ««К программе» при данных шага не показывается: ни студенту, ни ментору» | — | оставить | «К программе» при данных шага не показывается |

### `frontend/learning/logic/src/shared/study-progress.scode.test.ts` (scode, 21 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 409 | ««ждёт итога» — признак домена, а не счёт шагов на экране: пройдено всё, но домен «не ждёт» — учится; шаги остались, но домен «ждёт» — программа пройдена» | Б-1 (`awaitsOutcome` — домен) | удалить: правило проверяет домен | `platform/domain/src/stream/stream-progress.dqs.test.ts:405` |
| 421 | «учится: статус и последнее занятие выбирает по карточке прогресса — правила в `StudyStatus`» | Б-1 (`StudyStatus`) | удалить | `frontend/app/src/study-status.test.ts`, `study-status-lines.test.ts` |
| 443 | «ушёл: признаки исхода записи переданы в данные как есть — причину ухода назовёт вид» | — | оставить | признаки исхода переданы как есть — стык с видом |
| 541 | ««К учёбе» студента — запись этого потока в хабе, поток из данных, а не из адреса» | — | оставить | дверь с параметром из данных (запись в хабе) |
| 549 | ««Поток» — карточка потока записи» | — | оставить | дверь с параметром (карточка потока) |

### `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts` (scode, 31 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 150 | «только потоки субъекта: чужие потоки в списке не появляются при любом фильтре» | — | оставить | только потоки субъекта — фильтрация по данным |
| 186 | «администратор без своих потоков — пусто, чужие потоки не показываются» | — | оставить | админ без потоков — пусто |
| 243 | ««◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней; одна страница — листания нет» | листание (крайние страницы) | оставить | края листания — свойство кода, не помощника |
| 345 | «потоков нет: список пуст, строки-действия нет, создание и выход живы» | — | оставить | потоков нет: создание и выход живы |
| 395 | «%s: двери экрана» | — | оставить | дверь не зависит от права создания |
| 418 | «%s: дверь отзывов» | — | оставить | свой вход фильтра |
| 443 | «отказ чтения кампаний скрывает только дверь: экран открыт, список потоков на месте» | — | оставить | отказ кампаний скрывает только дверь |
| 460 | «дверь не зависит от права создания: админ с кампанией ментора видит её без «➕ Создать поток»» | — | оставить | админ с кампанией ментора видит дверь |

### `frontend/mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts` (scode, 32 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 266 | «учится: три итога и снятие доступны» | Б-1 (`OutcomeAvailability`) | оставить одну проводку | правила доступности — `outcome-availability.ts`, своего теста нет (§ 5) |
| 274 | «зачислен и ещё не начал: итоги отключены с причиной «нельзя завершить», снятие доступно» | Б-1 | перенести в тест помощника | причина «нельзя завершить» — правило `OutcomeAvailability` |
| 285 | «выбыл: все четыре действия скрыты, остаётся «К студенту»» | Б-1 | оставить | «выбыл» — четыре действия скрыты |
| 291 | «итог уже есть (%s): итоги доступны, снятие скрыто» | Б-1 (матрица по положению) | свести к одному представителю | положения — домен |
| 303 | ««К студенту» доступно при любом положении записи» | — | оставить | «К студенту» при любом положении |
| 316 | «%s: доступные действия» | матрица | оставить одну ветку | свой вход — команда |
| 472 | «NOT_STUDYING: адрес перечитан, снятие скрыто» | — | оставить | NOT_STUDYING: адрес перечитан, снятие скрыто |
| 508 | «отказ политики (ACCESS_DENIED) не перехвачен: исход отказа, перехода и перечитывания нет — «скрыто» политику не заменяет» | — | оставить | отказ политики не перехвачен — важное различие «скрыто ≠ защищено» |
| 528 | «отказ политики при снятии не перехвачен» | — | оставить | отказ политики при снятии |
| 573 | ««⬅️ К студенту» — карточка студентов на этой записи, без вызова команд» | — | оставить | возврат к студенту без команд |

### `frontend/mentoring/logic/src/view-student-history/student-history.scode.test.ts` (scode, 30 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 308 | «шага нет в программе (позиции нет): места в строке нет, остальное — как есть» | — | оставить | шага нет в программе: места нет, остальное есть |
| 319 | «завершён вне занятий: времени на шаг нет, дата завершения есть» | — | оставить | завершён вне занятий: времени нет, дата есть |
| 350 | ««◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней; одна страница — листания нет» | листание | оставить | края листания |
| 404 | «шагов нет: список пуст, страница одна, листания и режимов нет, «К студенту» остаётся» | — | оставить | шагов нет: страница одна, режимов нет |
| 447 | «по умолчанию — по 10 шагов: ни дня, ни недели в данных; кнопка этого режима скрыта, две другие есть» | — | оставить | по умолчанию по 10 шагов |
| 459 | «в режиме %s скрыта только его кнопка» | — | оставить | смена режима — свой вход |

### `frontend/mentoring/logic/src/view-student-history/study-duration.test.ts` (помощник, 0 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|

### `frontend/peer-review/logic/src/write-reviews/review-guide.scode.test.ts` (scode, 2 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 25 | «hub — хаб с первой страницы» | — | оставить | дверь с параметром (первая страница) |

### `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts` (scode, 20 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 253 | «действие write: поле «Отзыв» с подсказкой смысла и пределами длины, без секрета и примера» | якорь (не кандидат) | оставить | эталон разметки (стр. 265 в теле `it`): текст прежнего ответа в поле ввода |

### `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts` (вид, 26 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 244 | «длинное уточнение режется с «…», а короткое остаётся целиком» | лимит усечения | оставить | усечение с «…» — граница |
| 318 | «длинный прежний ответ режется с «…»» | лимит усечения | оставить | длинный прежний ответ режется |
| 335 | «усечение по пределу %i: эмодзи на границе» | Б-15 | удалить | «строки нет» — отрицание |
| 366 | «без прежнего ответа строки нет» | Б-15 | удалить | «без прежнего ответа строки нет» — отрицание |
| 460 | «шаг уточнения: «Пред.» и «Пропустить» — один ряд «nav»; «Ответить» не кнопка» | раскладка ряда `nav` | оставить | ряд кнопок — свойство вида |

### `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire.scode.test.ts` (scode, 35 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 179 | «вопрос: данные по виду; одно чтение getRespondentView» | — | оставить | вопрос: данные по виду, одно чтение |
| 268 | «текстовый: chosen нет, даже с прежним ответом» | — | оставить | текстовый: `chosen` нет даже с прежним ответом |

### `frontend/school/logic/src/explore-school/school-community.scode.test.ts` (scode, 2 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 21 | «ссылка на группу — из сведений школы, статус ready» | — | оставить | открытие 1:1 со scode: данные из сведений школы (D-UI-108) |
| 30 | «UC при открытии не вызываются» | Б-22 | удалить | экран без `reads` и UC: держит объявление; снимок состояния + `scripts/open-school.graph.test.ts` (T-DEBT-15) |

### `frontend/streams/chat/src/manage-stream/stream-completed.view.test.ts` (вид, 2 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 22 | «тема есть / темы нет — тексты ux дословно» | Б-20 (`WITH_TOPIC`/`NO_TOPIC` = снимки) | оставить как проверку варианта, ожидание — по константам вида, не литералами | вариант «дата удаления есть/нет» — логика вида; дословность держит снимок |
| 35 | «выбора и приглашения в тексте нет: они — в итоге модуля и на экране «Что дальше?»» | Б-15 | удалить | отрицания «Хочу учиться дальше»/«приглашение»: «итог приходит другим уведомлением» — объявление событий |

### `frontend/streams/chat/src/view-stream/stream-card.view.test.ts` (вид, 10 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 38 | «место указано — строка «📍 Место» под стартом; нет — строки нет» | Б-4 (`stream-card.scode` держит признак места) | удалить | наличие/отсутствие строки места — решение scode |
| 47 | «%s, слово задано: строка «🔑 Кодовое слово»» | матрица права × слово | оставить одну ветку | три входа дают две строки |
| 72 | «не вправе править, слово у потока есть: только «🔑 Запись по кодовому слову», слова нет» | — | оставить | «не вправе править, слово есть»: только пометка про запись по слову |
| 112 | «адрес пришёл: одна кнопка-ссылка «👥 Войти в группу» и строка про заявку отдельной строкой; адреса в тексте нет» | — | оставить | ссылка-кнопка «Войти в группу» и отсутствие адреса в тексте (UI-41) |
| 121 | «адреса нет: ни кнопки (ключа links нет), ни строки про заявку» | Б-15 | удалить | «ни кнопки, ни строки» — отрицание |
| 144 | «requestsCount задан — подпись «📨 Заявки (N)», прочие кнопки не тронуты» | Б-20 | оставить | подпись «Заявки (N)» |
| 151 | «число из двух знаков — «📨 Заявки (12)»» | Б-20 | оставить | двузначное число |

### `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts` (scode, 50 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 351 | «блокировка — слово отключено с причиной «закрыта на 15 минут», «К потоку» доступна; время экран не форматирует» | Б-1 (причина блокировки — домен) | оставить одну проводку «причина в данных» | правило попыток/таймаута — `student.rules.ts` |
| 488 | «отклонённая заявка ничего не блокирует: слово и «Записаться» доступны, причина — в данных» | — | оставить | отклонённая заявка ничего не блокирует — своя ветка |
| 571 | «профиль ментора не прочитан (отказ чтения или пустой ответ) — mentor в данных нет, экран открыт и работает как прежде» | — | оставить | профиль ментора: отказ и пустой ответ дают одно — без `mentor` |

### `frontend/streams/logic/src/manage-stream/study-stalled.ncode.test.ts` (ncode, 3 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|

### `frontend/streams/logic/src/review-alumni/alumni-review.scode.test.ts` (scode, 22 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 92 | «строки — по порядку ответа: человек, имя, поток, выпуск и выбор; срок школы рядом; чтение пустым входом» | — | оставить | строки по порядку ответа |
| 149 | «список пуст — данные без строк, профили не читаются; срок школы на месте» | — | оставить | список пуст — профили не читаются |
| 287 | «строки есть, ничего не отмечено — оба отключены с причиной «Отметь выпускников в списке»» | — | оставить | ничего не отмечено — оба действия отключены с причиной |

### `frontend/streams/logic/src/review-outsiders/group-outsiders.scode.test.ts` (scode, 15 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 70 | «строки — по порядку ответа: участник, готовая подпись, имя, ник и момент входа; чтение пустым входом» | — | оставить | строки по порядку ответа, чтение пустым входом |
| 141 | «список пуст — данные без строк, действие «Исключить» скрыто; профили не читаются» | — | оставить | список пуст — профили не читаются |
| 251 | «исключили последнего — список пуст, действий нет» | — | оставить | исключили последнего |
| 270 | «NOT_OUTSIDER перехвачен (строку уже убрали): экран перечитан, строки нет, отказа нет» | — | оставить | NOT_OUTSIDER перехвачен |

### `frontend/streams/logic/src/view-stream-students/stream-compare.scode.test.ts` (scode, 30 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 460 | «студентов нет — таблица пуста, листания и переключателя выбывших нет; «К студентам» остаётся» | Б-12? нет — таблица пуста при данных | оставить без дублей | см. м-7 в § 2 для чистого случая |
| 472 | «все выбыли и скрыты — таблица пуста, а «Показать выбывших» есть» | — | оставить | все выбыли и скрыты: таблица пуста, переключатель есть |
| 480 | «потока нет — отказ «не найден», а не пустая таблица» | — | оставить | потока нет — отказ |
| 522 | «студентов %i: чтения — по одному на поток и прогресс» | число чтений (3 входа) | оставить одну проводку | то же, что в `stream-students` |

### `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts` (scode, 55 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 632 | «потока нет — отказ «не найден», а не пустая карточка» | — | оставить | потока нет — отказ, а не пустая карточка |
| 702 | «студентов %i: прогресс и имя — по одному чтению» | число чтений (3 входа) | оставить одну проводку | число чтений — свойство кода экрана; прогнать на одном входе |

### `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts` (scode, 65 it)

| стр | it | признак | решение | основание |
|---:|---|---|---|---|
| 374 | «ментор набора: запуск и «К моим потокам», «Записаться» скрыта» | — | оставить | доступность действий по правам и статусу (запуск набора) |
| 959 | «вправе править, слово задано: слово в данных, query зван один раз с потоком» | — | оставить | ветка «вправе править + слово задано»: query зван, слово в данных |
| 978 | «вправе править, слова нет: ключа в данных нет, признак false» | — | оставить | ветка «слова нет»: ключа в данных нет (`F.sensitive`-поле не подставлено пустым) |
| 988 | «только описание правится (идущий поток): слово тоже читается» | — | оставить | ветка «правится только описание»: слово всё равно читается |
| 1003 | «%s без права: query не зван, в данных признак, а слова нет» | — | оставить | ветка «без права»: query не зван, слова нет даже в JSON вида |
| 1022 | «отказ query у вправе править — не фатален: карточка открыта, слова нет» | — | оставить | отказ query не фатален — своя ветка обработки отказа |

### 3.x Все 32 файла `*.ncode.test.ts`: остальные `it`

Транзит отказа и «ссылок нет» вынесены в § 2 (2.1, 2.2). Остальные `it` этих файлов — свои ветки загрузки, ссылки, действия и разбор отказов, которые код уведомления действительно делает; удалять нечего, но всё это — один экран объявления, поэтому в § 3 подробно не разбираются:

- `frontend/courses/logic/src/answer-invite/wish-invited.ncode.test.ts` — :56, :73, :116, :132
- `frontend/courses/logic/src/shared/wish-confirmed.ncode.test.ts` — :27, :57
- `frontend/learning/logic/src/my-study/session-reminder.ncode.test.ts` — :26, :43, :69, :76, :88, :100
- `frontend/learning/logic/src/my-study/session-timed-out.ncode.test.ts` — :33, :53, :72, :101
- `frontend/peer-review/logic/src/read-scope-reviews/review-received.ncode.test.ts` — :43, :61, :71, :82, :107
- `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts` — :48, :74, :85, :122
- `frontend/peer-review/logic/src/write-reviews/subject-invited.ncode.test.ts` — :40, :61, :82
- `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-closed.ncode.test.ts` — :22, :36, :53, :67
- `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-continue.ncode.test.ts` — :27, :44, :52, :71, :79
- `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-invited.ncode.test.ts` — :13
- `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire-warning.ncode.test.ts` — :21, :31
- `frontend/streams/logic/src/choose-next/study-outcome-changed.ncode.test.ts` — :42, :76
- `frontend/streams/logic/src/choose-next/study-outcome.ncode.test.ts` — :58, :75, :91, :104, :117, :133, :162
- `frontend/streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.test.ts` — :32, :60
- `frontend/streams/logic/src/decide-enrollment-request/enrollment-declined.ncode.test.ts` — :33, :50, :75
- `frontend/streams/logic/src/decide-enrollment-request/enrollment-requested.ncode.test.ts` — :38, :51
- `frontend/streams/logic/src/decide-enrollment-request/student-enrolled.ncode.test.ts` — :39, :52
- `frontend/streams/logic/src/manage-stream/candidate-notice.ncode.test.ts` — :46, :64, :75, :108
- `frontend/streams/logic/src/manage-stream/program-finished.ncode.test.ts` — :43, :53, :64, :95
- `frontend/streams/logic/src/manage-stream/stream-completed.ncode.test.ts` — :25, :38
- `frontend/streams/logic/src/manage-stream/stream-topic-finished.ncode.test.ts` — :21, :47
- `frontend/streams/logic/src/manage-stream/stream-topic-welcome.ncode.test.ts` — :19, :40
- `frontend/streams/logic/src/manage-stream/student-group-left.ncode.test.ts` — :38, :51
- `frontend/streams/logic/src/manage-stream/student-left.ncode.test.ts` — :40, :53
- `frontend/streams/logic/src/manage-stream/student-removed.ncode.test.ts` — :34, :65
- `frontend/streams/logic/src/manage-stream/study-stalled.ncode.test.ts` — :31, :59
- `frontend/streams/logic/src/manage-stream/topic-removal-soon.ncode.test.ts` — :37, :55, :69, :83, :93, :108
- `frontend/streams/logic/src/reinstate-student/student-reinstated.ncode.test.ts` — :55, :73, :92, :122
- `frontend/streams/logic/src/review-alumni/alumni-review-due.ncode.test.ts` — :21, :35
- `frontend/streams/logic/src/student-group/group-join-request.ncode.test.ts` — :34, :48, :56, :64, :90
- `frontend/streams/logic/src/student-group/student-group-outsider.ncode.test.ts` — :33, :47, :58, :66, :92
- `frontend/streams/logic/src/student-group/student-group-setup.ncode.test.ts` — :12

## § 4. Б-1: пары «scode ↔ тест домена»

Тест экрана повторяет правило, которое уже проверено в домене: у экрана остаётся одна проводка («правило сказало X → поле/кнопка в данных Y»), матрица значений — у владельца.

| scode-тест | что повторяет | владелец правила (тест) |
|---|---|---|
| `streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:351` «блокировка — слово отключено с причиной „закрыта на 15 минут“» | причина и срок блокировки попыток | `platform/domain/src/stream/student/student.rules.ts` → `student.rules.test.ts` |
| `streams/logic/src/choose-next/stream-next.scode.test.ts` (матрицы `advanced`/`not_advanced`/`unfinished`) | доступность выбора «что дальше» | `platform/domain/src/stream/student/student.ar.ts` (`canChooseNext`) → `student.ar.test.ts` |
| `streams/logic/src/choose-next/stream-next-chosen.scode.test.ts:105` | допустимые выборы и их последствия | `.../student/uc/set-next-preference.uc.ts` → `student.ar.test.ts` |
| `streams/logic/src/enroll-in-stream/stream-enrolled.scode.test.ts:121` (матрица исходов) | что означает исход записи | `student.state.ts` / `student.ar.ts` |
| `streams/logic/src/view-stream-students/stream-students.scode.test.ts` (матрицы статусов, :441/:507/:753/:895) | словарь студенческих состояний | `student.state.ts` → `student.ar.test.ts` |
| `learning/logic/src/shared/study-progress.scode.test.ts:409` «ждёт итога — признак домена» | `awaitsOutcome()` | `platform/domain/src/stream/stream-progress.dqs.ts` → `stream-progress.dqs.test.ts` |
| `learning/logic/src/shared/study-progress.scode.test.ts:421` | `StudyStatus` | `frontend/app/src/study-status.test.ts` (+ `study-status-lines.test.ts`) |
| `mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts:266/:274/:285/:291` | доступность итогов по положению записи | `frontend/mentoring/logic/src/set-student-outcome/outcome-availability.ts` — **своего теста нет**, см. § 5 |
| `questionnaire/logic/src/fill-questionnaire/questionnaire.scode.test.ts:239` (прежний ответ → отметки) | правила отметок множественного выбора | `frontend/questionnaire/logic/src/shared/picked-marks.ts` — свой тест есть |

## § 5. Б-4/Б-3: пары «вид ↔ scode» и «помощник ↔ вызывающий»

### 5.1 Вид повторяет решение scode (Б-4)

| тест вида | что дублирует | где покрыто |
|---|---|---|
| `streams/chat/src/view-stream/stream-card.view.test.ts:38` (строка «📍 Место» есть/нет) | признак места в данных | `stream-card.scode.test.ts` |
| `streams/chat/src/view-stream/stream-card.view.test.ts:66` («слово не задано» при праве правки) | ветку «право есть, слова нет» | `stream-card.scode.test.ts:978` |
| `streams/chat/src/view-stream-students/stream-students.view.test.ts:145` «строки статуса и последнего занятия выведены по данным» | выбор строки статуса | `stream-students.scode.test.ts` + `study-status-lines.ts` |
| `learning/chat/src/shared/study-progress.view.test.ts:310` (то же) | то же | `study-progress.scode.test.ts` + `study-status-lines.ts` |
| `learning/chat/src/shared/study-progress.view.test.ts:286/:296/:317` «раскладка не зависит от аудитории» | раскладку, проверенную на `full` (:109) | `study-progress.view.test.ts:109` + scode |
| `learning/chat/src/my-study/study-hub.view.test.ts:313` (порядок дверей по `NAMES`) | порядок действий Def | `platform/ui/src/learning/**` (Def) + снимок состояния |
| `home/chat/src/open-menu/home-menu.view.test.ts` (состав дверей) | доступность дверей | `home-menu.scode.test.ts:63/:94` — вид её не перепроверяет |
| `streams/chat/src/choose-next/study-outcome.view.test.ts:36/:46` (что предлагается после исхода) | выбор ветки исхода | `study-outcome-changed.ncode` / scode «что дальше» |

### 5.2 Помощник проверен у себя, у вызывающих повторяется (Б-3)

| помощник (свой тест) | вызывающие, где то же повторено |
|---|---|
| `app/src/study-status-lines.ts` (`study-status-lines.test.ts`) | `study-progress.view.test.ts:310`, `stream-students.view.test.ts:145` |
| `app/src/study-record-states.ts` (`study-record-states.test.ts`) | `study-hub.view.test.ts:68` (матрица «состояние → строка») |
| `app/src/study-status.ts` (`study-status.test.ts`) | `study-progress.scode.test.ts:421` |
| `app/src/page-window.ts` / `list-place.ts` | матрицы страниц в `stream-students`, `stream-compare`, `mentor-streams`, `student-history` |
| `app/src/row-label.ts` | `stream-students.scode`, `mentor-streams.scode` |
| `app/src/card-guard.ts` | все карточки (`course-card`, `module-card`, `lesson-card`, `project-card`, `stage-card`, `stream-card`, `study-step`) |
| `app/src/counted-noun.ts` | `program-project.scode`, `stream-program.scode`, `study-hub` |
| `app/src/progress-bar.ts` | `study-hub.view`, `study-progress.view` |
| `app/src/level-title.ts`, `program-title.ts` | `program-step.view`, `program-lesson/project.scode` |
| `learning/chat/src/shared/step-body.ts` (`step-body.test.ts`) | усечение 3100/2000 повторять в `program-step`/`study-step` не нужно |
| `learning/chat/src/shared/session-texts.ts` (`session-texts.test.ts`) | строки занятия в `study-hub.view`/`study-progress.view` |
| `learning/chat/src/shared/session-plural.ts` | `session-reminder.view`, `session-timed-out.view` |
| `learning/logic/src/shared/program-tree.ts` (`program-tree.test.ts`) | «дерево пусто → пусто» в `program-*`/`stream-program` |
| `learning/logic/src/shared/student-sort.ts` | порядок строк в `stream-students.scode` |
| `streams/logic/src/shared/standing-marks.ts` | легенда в `stream-students`/`mentor-streams` |
| `streams/logic/src/shared/student-row-label.ts` | подписи строк там же |
| `streams/logic/src/shared/stream-student-card.ts` (`stream-student-card.test.ts`) | 3 ncode (`student-left`, `student-group-left`, …) делегируют `links` |
| `questionnaire/logic/src/shared/owner-course.ts` | `questionnaire-closed.ncode` (курс из `ownerInfo`) |
| `questionnaire/logic/src/shared/picked-marks.ts` | `questionnaire.scode.test.ts:239/:248/:387` |
| `courses/logic/src/shared/catalog-title.ts` | `course-card`/`lesson-card` заголовки крошек |
| `mentoring/chat/src/view-student-history/study-duration.ts` | `student-history.view` (длительность шага) |
| `streams/chat/src/manage-stream/inactivity-texts.ts` | `study-stalled.view` (дни паузы) |

### 5.3 Сомнение по тест-китам

Киты задают роли, чей вход различается только именем: `SchoolTestSet.codes` / `SCHOOL_FACTS`, `HomeWorld` / `personOf` / `subjectContext`, `StreamsWorld.withActive|withMembers|withKeyedStream`, `editable()` / `withKeyQuery`. Это не тесты, но матрицы, построенные на них, часто проверяют одно и то же разными словами (`зритель` vs `студент этого потока` в `stream-card.scode.test.ts:1003`, `гость/студент/ментор` в `student-history.scode.test.ts:157`). Предложение — § 6.4.

## § 6. Дубли и сомнения

### 6.1 Отчётные дубли внутри модуля

- «„Главное меню“ — выход» — 9 файлов, 5 модулей (`school-hub:159`, `stream-catalog:261`, `stream-left:56`, `stream-card:469`, `stream-enrolled:269`, `alumni-review:459`, `review-hub:336`, `mentor-streams:385`, `module-wish:213`). Платформенный транзит: оставить по одной на модуль.
- «Карточка этого потока» / «К потоку» — 6 файлов модуля streams (`stream-left:44`, `stream-enroll`, `stream-enrolled`, `stream-next`, `stream-next-chosen`, `remove-candidate`). Один и тот же переход `movedTo(streamCard, {streamId})` с параметром из данных: держать в двух местах достаточно (одна дверь «с данными», одна «без»).
- «„🎓 Моя учёба“ — переход … UC занятия не вызываются» — 3 файла (`study-step:469`, `step-done:445`, `program-step:702`); фраза про UC — платформенная.
- «Профиля нет (пустой ответ) — данные без имени, уведомление уходит» — 5 ncode (`wish-confirmed:57`, `candidate-notice:75`, `program-finished:64`, `student-group-left`… ) плюс `stream-student-card.test.ts:47`; и рядом «в ответе чужой профиль — имя не берётся» (`group-join-request:64`, `student-group-outsider:66`) — **та же ветка** `if (user === undefined) return ok({})`, второй `it` не нужен.
- «Профиль ментора не прочитан (отказ *или* пустой ответ)» — `stream-invite.scode:150` и `:157`: две ветки, один результат, `mentor` в данных нет.
- «Отказ чтения кампаний скрывает только дверь» — `home-menu.scode:132` (записи), `study-hub.scode:1635` (кампании), `mentor-streams.scode:443` (кампании): три похожих `it`, но каждый — про свой экран и своё чтение; сводить не нужно, признак общий.

### 6.2 Сомнения по отдельным `it`

- `streams/logic/src/shared/study-progress.scode.test.ts:308` «каждому примеру экрана соответствует тест загрузки и наоборот» — тест про тесты: падает от правки объявления, а не от дефекта кода. Кандидат на удаление вместе с `test.each` по примерам (:284), если примеры уже держит снимок состояния.
- `streams/logic/src/new-stream/stream-create.scode.test.ts:155` и `streams/logic/src/view-stream/stream-edit.scode.test.ts:230` — перечисляют поля формы с подписями и подсказками: держит `Def` + снимок состояния (TST-09), но эти два `it` — единственное место, где проверено, что форма собирается из `Def`, а не литералов в коде экрана. Решение в § 3 — «переписать в проводку», не «удалить».
- `streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:628` — `secret: true` у поля ввода слова: объявление поля действия. То же, что `review-input.scode.test.ts:253` (там — «без секрета», якорь). Одинаковых проверок две, обе про объявление — это и есть причина, по которой `stream-enroll` стоит держать, а `review-input` объявлен якорем.
- `learning/logic/src/my-study/study-hub.scode.test.ts:363` «полнота примеров» — тест на объявление, не на код.
- `mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts` — 41 `it`, из них больше половины — матрица «положение записи × действие». Доступность считает `outcome-availability.ts`, у которого **нет своего теста**: сейчас единственное покрытие помощника — этот scode. Пока теста нет, матрицу удалять нельзя (иначе правило останется непокрытым); рекомендую перенести её в `outcome-availability.test.ts`, а в scode оставить по одной проводке на действие.
- `streams/logic/src/view-stream-students/stream-compare.scode.test.ts:460` и `stream-students.scode.test.ts:632` — «пусто» и «потока нет»: первое — `map` по пустому (Б-12), второе — отказ, который перепутать с пустым списком легко; оставить только второе.

### 6.3 Сокрытие `enrollmentKey` (обязательный пункт)

`F.sensitive` в `platform/ui/src/streams/shared/stream-data.ts:137` помечает единственное поле — `enrollmentKey` потока («читает только вправе править, иначе поля нет»). Пометку как таковую (что она вообще есть у поля) **не проверяет ни один** тест frontend: `grep` по `sensitive` в `frontend/**/*.test.ts` пуст, а `platform/ui` своих тестов на это поле не содержит.

Сокрытие по роли проверяют:

- `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:1003` — «зритель / студент этого потока без права: query не зван, в данных признак, а слова нет» (включая `JSON.stringify(view)` без значения);
- `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:978` — «вправе править, слова нет: ключа в данных нет, признак false»;
- `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts:1022` — «отказ query у вправе править — не фатален: карточка открыта, слова нет»;
- `frontend/streams/logic/src/view-stream/stream-card.view.test.ts:66` и `:79` — что вид не печатает строку про слово, когда слова нет (вид получает только данные, сам ничего не читает);
- `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts:628` — обратная сторона: поле ввода слова помечено секретом формы (`F.secret`), «без пределов и примера».

Итог: сокрытие `enrollmentKey` **по роли** покрыто (3 `it` scode + 2 `it` вида), а **сама пометка `F.sensitive`** — ни одним тестом. Если пометка нужна (журнал/док не должен печатать поле), её место — тест `platform/ui`, а не frontend; в этом срезе — «ни один».

### 6.4 Дубли вне границ (строкой, без правки)

- Дубль вне границ: `platform/ui/src/streams/shared/stream-data.ts` — тесты `platform/ui` не покрывают `F.sensitive`; правится в своём репо (`process/platform-edit.md`).
- Дубль вне границ: `frontend/learning/chat/src/shared/session-texts.test.ts` и `session-plural.test.ts` — обе про формулировки длительности; возможно слияние, но это не границы f6.

### 6.5 Сомнение по процессу

Все массовые кандидаты § 2 — 129 `it` из 1536 (Б-20 — 46, Б-9 — 29, Б-6/Б-22 — 24, Б-15 — 12, Б-12 — 8, Б-7 — 8, Б-11 — 2). Если удалять их пачкой, снимок превью остаётся единственным местом, где зафиксированы тексты: значит, снимок должен обновляться тем же срезом, иначе тексты «уезжают» без единого красного теста. Это цена удаления Б-20 — и её стоит назвать явно, прежде чем снимать 44 `it`.
