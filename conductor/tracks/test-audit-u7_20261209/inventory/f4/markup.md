# Ф4 · разметка тестов `platform/kernel` + `platform/domain`

Срез: трек `test-audit-u7_20261209`, фаза Ф4. Только разметка — прод-код и сами тесты не менялись.

## Метод

Вопрос к каждому `it`: **какой реальный дефект в коде модуля упадёт на этом тесте и только на нём?** Нет такого — кандидат на удаление.

- Счёт — по декларациям `it`/`test` на файл (`/^\s*(it|test)(\.each|\.skip)?[<(]/`). Строка `it.each(...)` — один `it`; варианты таблицы (`%s`) отдельно не считаются и упомянуты в причине.
- Инвентарь `inventory/f4/tests-raw.txt` (1439 строк, 123 файла) для счёта не годится: он не видит многострочные `it.each` и 4 файла (`wish/wish/wish.state.test.ts`, `stream/stream/stream.marks.test.ts`, `stream/stream/stream.errors.test.ts`, `questionnaire/questionnaire/question.test.ts`). Счёт пересчитан по самим файлам.
- Итог: **127 файлов, 1549 `it`**: keep **1336**, масс **207**, суждение **6**.
- Пути — от `platform/`.
- Правила: пирамида и §6.3 `node_modules/dmg-core/docs/reference/testing.md`, маркеры `roadmap/debt/README.md` §3.1. `keep` = «есть свой код, удалять нечего»; не оценка качества.
- `якорь` — тест, на который ссылаются строки «где покрыто» прошлой фазы; не кандидат (помечен в §3).

Признаки, по которым вынесено «массово» (§6.3): композиция Def/модуля (Б-7), приём/отказ полей и своего picklist (Б-8), фолбэки записи и «без субъекта — denied» (Б-9), дословные литералы меток/смысла/текстов и `label` правила (Б-11), «пусто → пусто» (Б-12), «ключа нет» (Б-15), дубль (Б-6), позитивный тест типа (Б-17), таблицы статусов вокруг перехода (Б-21).

## 1. Сводка по файлам

| # | Файл | `it` | keep | масс | сужд. |
|---|---|---|---|---|---|
| 1 | `domain/src/course/course.module.test.ts` | 1 | 0 | 1 | 0 |
| 2 | `domain/src/course/course/course.ar.test.ts` | 26 | 23 | 3 | 0 |
| 3 | `domain/src/course/course/course.state.test.ts` | 18 | 16 | 2 | 0 |
| 4 | `domain/src/course/lesson-steps.dqs.test.ts` | 11 | 11 | 0 | 0 |
| 5 | `domain/src/course/lesson/lesson.ar.test.ts` | 10 | 9 | 1 | 0 |
| 6 | `domain/src/course/lesson/lesson.state.test.ts` | 4 | 2 | 2 | 0 |
| 7 | `domain/src/course/module-courses.dqs.test.ts` | 18 | 17 | 1 | 0 |
| 8 | `domain/src/course/module-prerequisite.dqs.test.ts` | 16 | 16 | 0 | 0 |
| 9 | `domain/src/course/module-snapshot.dqs.test.ts` | 22 | 22 | 0 | 0 |
| 10 | `domain/src/course/module/module.ar.test.ts` | 20 | 19 | 1 | 0 |
| 11 | `domain/src/course/module/module.policy.test.ts` | 16 | 14 | 2 | 0 |
| 12 | `domain/src/course/module/module.state.test.ts` | 10 | 2 | 8 | 0 |
| 13 | `domain/src/course/step/step.ar.test.ts` | 12 | 11 | 1 | 0 |
| 14 | `domain/src/course/step/step.state.test.ts` | 20 | 17 | 3 | 0 |
| 15 | `domain/src/dossier/categories.test.ts` | 2 | 2 | 0 | 0 |
| 16 | `domain/src/dossier/scores.test.ts` | 4 | 3 | 1 | 0 |
| 17 | `domain/src/index.test.ts` | 1 | 0 | 1 | 0 |
| 18 | `domain/src/open-school.app.test.ts` | 2 | 0 | 2 | 0 |
| 19 | `domain/src/peer-review/peer-review.module.test.ts` | 1 | 0 | 1 | 0 |
| 20 | `domain/src/peer-review/review-campaign/campaign-facts.dqs.test.ts` | 5 | 5 | 0 | 0 |
| 21 | `domain/src/peer-review/review-campaign/review-campaign.ar.test.ts` | 20 | 20 | 0 | 0 |
| 22 | `domain/src/peer-review/review-campaign/review-campaign.policy.test.ts` | 5 | 4 | 1 | 0 |
| 23 | `domain/src/peer-review/review-campaign/review-campaign.rules.test.ts` | 6 | 5 | 1 | 0 |
| 24 | `domain/src/peer-review/review-campaign/review-campaign.state.test.ts` | 1 | 1 | 0 | 0 |
| 25 | `domain/src/peer-review/review-campaign/student-fate.dqs.test.ts` | 7 | 7 | 0 | 0 |
| 26 | `domain/src/peer-review/review-campaign/uc/get-review-occasions.uc.test.ts` | 1 | 1 | 0 | 0 |
| 27 | `domain/src/peer-review/review/review-draft.dqs.test.ts` | 3 | 3 | 0 | 0 |
| 28 | `domain/src/peer-review/review/review.ar.test.ts` | 5 | 5 | 0 | 0 |
| 29 | `domain/src/peer-review/review/review.marks.test.ts` | 2 | 0 | 2 | 0 |
| 30 | `domain/src/peer-review/review/review.meaning.test.ts` | 1 | 0 | 1 | 0 |
| 31 | `domain/src/peer-review/review/review.policy.test.ts` | 5 | 4 | 1 | 0 |
| 32 | `domain/src/peer-review/review/review.rules.test.ts` | 5 | 5 | 0 | 0 |
| 33 | `domain/src/peer-review/review/review.state.test.ts` | 2 | 0 | 2 | 0 |
| 34 | `domain/src/peer-review/review/scope-reviews.dqs.test.ts` | 3 | 3 | 0 | 0 |
| 35 | `domain/src/questionnaire/questionnaire.module.test.ts` | 2 | 0 | 2 | 0 |
| 36 | `domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts` | 1 | 0 | 1 | 0 |
| 37 | `domain/src/questionnaire/questionnaire/question.test.ts` | 1 | 0 | 1 | 0 |
| 38 | `domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts` | 27 | 27 | 0 | 0 |
| 39 | `domain/src/questionnaire/questionnaire/questionnaire.ar.answer.test.ts` | 21 | 20 | 1 | 0 |
| 40 | `domain/src/questionnaire/questionnaire/questionnaire.ar.back.test.ts` | 9 | 8 | 1 | 0 |
| 41 | `domain/src/questionnaire/questionnaire/questionnaire.ar.clarification.test.ts` | 18 | 17 | 1 | 0 |
| 42 | `domain/src/questionnaire/questionnaire/questionnaire.ar.idle.test.ts` | 21 | 19 | 2 | 0 |
| 43 | `domain/src/questionnaire/questionnaire/questionnaire.ar.keep.test.ts` | 7 | 6 | 1 | 0 |
| 44 | `domain/src/questionnaire/questionnaire/questionnaire.ar.likert.test.ts` | 6 | 6 | 0 | 0 |
| 45 | `domain/src/questionnaire/questionnaire/questionnaire.ar.reanswer.test.ts` | 8 | 8 | 0 | 0 |
| 46 | `domain/src/questionnaire/questionnaire/questionnaire.ar.sensitive.test.ts` | 7 | 7 | 0 | 0 |
| 47 | `domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts` | 19 | 16 | 3 | 0 |
| 48 | `domain/src/questionnaire/questionnaire/questionnaire.ar.view.test.ts` | 25 | 25 | 0 | 0 |
| 49 | `domain/src/questionnaire/questionnaire/questionnaire.events.test.ts` | 2 | 1 | 1 | 0 |
| 50 | `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts` | 6 | 0 | 6 | 0 |
| 51 | `domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts` | 13 | 9 | 2 | 2 |
| 52 | `domain/src/questionnaire/questionnaire/questionnaire.state.test.ts` | 4 | 2 | 2 | 0 |
| 53 | `domain/src/stream/abandonment-recipients.dqs.test.ts` | 5 | 4 | 1 | 0 |
| 54 | `domain/src/stream/alumni-review.dqs.test.ts` | 17 | 17 | 0 | 0 |
| 55 | `domain/src/stream/course-mentors.dqs.test.ts` | 3 | 3 | 0 | 0 |
| 56 | `domain/src/stream/enrollment-attempt/enrollment-attempt.ar.test.ts` | 26 | 26 | 0 | 0 |
| 57 | `domain/src/stream/group-admission.dcs.test.ts` | 9 | 9 | 0 | 0 |
| 58 | `domain/src/stream/group-bases.dqs.test.ts` | 17 | 17 | 0 | 0 |
| 59 | `domain/src/stream/group-exclusions.dqs.test.ts` | 4 | 3 | 1 | 0 |
| 60 | `domain/src/stream/group-outsiders.dqs.test.ts` | 6 | 5 | 1 | 0 |
| 61 | `domain/src/stream/group-participant/group-participant.ar.test.ts` | 29 | 29 | 0 | 0 |
| 62 | `domain/src/stream/group-participant/group-participant.errors.test.ts` | 2 | 0 | 2 | 0 |
| 63 | `domain/src/stream/group-participant/group-participant.policy.test.ts` | 5 | 4 | 1 | 0 |
| 64 | `domain/src/stream/group-review/group-review.ar.test.ts` | 3 | 3 | 0 | 0 |
| 65 | `domain/src/stream/group-setup/group-setup.ar.test.ts` | 4 | 4 | 0 | 0 |
| 66 | `domain/src/stream/own-student.dqs.test.ts` | 10 | 8 | 2 | 0 |
| 67 | `domain/src/stream/passed-modules.dqs.test.ts` | 5 | 5 | 0 | 0 |
| 68 | `domain/src/stream/school-day.test.ts` | 24 | 24 | 0 | 0 |
| 69 | `domain/src/stream/school-student.dqs.test.ts` | 8 | 6 | 2 | 0 |
| 70 | `domain/src/stream/session-switch.dcs.test.ts` | 7 | 6 | 1 | 0 |
| 71 | `domain/src/stream/snapshot-diff.dqs.test.ts` | 31 | 29 | 2 | 0 |
| 72 | `domain/src/stream/step-completion.dcs.test.ts` | 20 | 20 | 0 | 0 |
| 73 | `domain/src/stream/stream-content-sync.dcs.test.ts` | 37 | 37 | 0 | 0 |
| 74 | `domain/src/stream/stream-group-recipients.dqs.test.ts` | 7 | 6 | 1 | 0 |
| 75 | `domain/src/stream/stream-launch.dcs.test.ts` | 8 | 8 | 0 | 0 |
| 76 | `domain/src/stream/stream-lesson-steps.dqs.test.ts` | 3 | 3 | 0 | 0 |
| 77 | `domain/src/stream/stream-members.dqs.test.ts` | 23 | 22 | 1 | 0 |
| 78 | `domain/src/stream/stream-numerator/stream-numerator.ar.test.ts` | 7 | 7 | 0 | 0 |
| 79 | `domain/src/stream/stream-progress.dqs.test.ts` | 22 | 21 | 1 | 0 |
| 80 | `domain/src/stream/stream-topic-leavers.dqs.test.ts` | 9 | 7 | 2 | 0 |
| 81 | `domain/src/stream/stream.module.student.test.ts` | 7 | 1 | 6 | 0 |
| 82 | `domain/src/stream/stream/stream-topic-title.test.ts` | 3 | 3 | 0 | 0 |
| 83 | `domain/src/stream/stream/stream.ar.can.test.ts` | 8 | 0 | 8 | 0 |
| 84 | `domain/src/stream/stream/stream.ar.student.test.ts` | 15 | 13 | 2 | 0 |
| 85 | `domain/src/stream/stream/stream.ar.test.ts` | 62 | 53 | 9 | 0 |
| 86 | `domain/src/stream/stream/stream.ar.topic.test.ts` | 20 | 20 | 0 | 0 |
| 87 | `domain/src/stream/stream/stream.errors.test.ts` | 1 | 0 | 1 | 0 |
| 88 | `domain/src/stream/stream/stream.input.test.ts` | 13 | 8 | 5 | 0 |
| 89 | `domain/src/stream/stream/stream.marks.test.ts` | 4 | 0 | 4 | 0 |
| 90 | `domain/src/stream/stream/stream.meaning.test.ts` | 6 | 0 | 6 | 0 |
| 91 | `domain/src/stream/stream/stream.policy.test.ts` | 40 | 35 | 5 | 0 |
| 92 | `domain/src/stream/stream/stream.rules.test.ts` | 11 | 10 | 1 | 0 |
| 93 | `domain/src/stream/stream/stream.state.test.ts` | 2 | 1 | 0 | 1 |
| 94 | `domain/src/stream/student-progress.dqs.test.ts` | 47 | 44 | 3 | 0 |
| 95 | `domain/src/stream/student-reinstatement.dcs.test.ts` | 7 | 6 | 1 | 0 |
| 96 | `domain/src/stream/student/duration-sample.test.ts` | 5 | 4 | 1 | 0 |
| 97 | `domain/src/stream/student/job/session-sweep.job.test.ts` | 2 | 1 | 1 | 0 |
| 98 | `domain/src/stream/student/single-record-reads.test.ts` | 7 | 7 | 0 | 0 |
| 99 | `domain/src/stream/student/student.ar.test.ts` | 218 | 196 | 22 | 0 |
| 100 | `domain/src/stream/student/student.errors.test.ts` | 1 | 0 | 1 | 0 |
| 101 | `domain/src/stream/student/student.marks.test.ts` | 2 | 0 | 2 | 0 |
| 102 | `domain/src/stream/student/student.policy.test.ts` | 19 | 13 | 6 | 0 |
| 103 | `domain/src/stream/student/student.rules.test.ts` | 31 | 26 | 5 | 0 |
| 104 | `domain/src/stream/student/student.state.test.ts` | 8 | 3 | 4 | 1 |
| 105 | `domain/src/user/user.module.test.ts` | 1 | 0 | 1 | 0 |
| 106 | `domain/src/user/user/user.ar.test.ts` | 13 | 11 | 2 | 0 |
| 107 | `domain/src/user/user/user.community.ar.test.ts` | 9 | 7 | 2 | 0 |
| 108 | `domain/src/user/user/user.marks.test.ts` | 2 | 0 | 2 | 0 |
| 109 | `domain/src/user/user/user.policy.test.ts` | 6 | 3 | 2 | 1 |
| 110 | `domain/src/user/user/user.rules.test.ts` | 2 | 1 | 1 | 0 |
| 111 | `domain/src/user/user/user.school-roles.test.ts` | 8 | 8 | 0 | 0 |
| 112 | `domain/src/user/user/user.state.test.ts` | 7 | 2 | 4 | 1 |
| 113 | `domain/src/wish/wish-fulfillment.dcs.test.ts` | 7 | 7 | 0 | 0 |
| 114 | `domain/src/wish/wish-invitation.dcs.test.ts` | 7 | 7 | 0 | 0 |
| 115 | `domain/src/wish/wish-next-choice.dcs.test.ts` | 13 | 13 | 0 | 0 |
| 116 | `domain/src/wish/wish-selection.dqs.test.ts` | 8 | 7 | 1 | 0 |
| 117 | `domain/src/wish/wish.module.test.ts` | 1 | 0 | 1 | 0 |
| 118 | `domain/src/wish/wish/pools/course-pool.test.ts` | 4 | 3 | 1 | 0 |
| 119 | `domain/src/wish/wish/wish-questionnaire-owner.test.ts` | 2 | 1 | 1 | 0 |
| 120 | `domain/src/wish/wish/wish.ar.test.ts` | 31 | 25 | 6 | 0 |
| 121 | `domain/src/wish/wish/wish.invited.test.ts` | 4 | 4 | 0 | 0 |
| 122 | `domain/src/wish/wish/wish.marks.test.ts` | 1 | 0 | 1 | 0 |
| 123 | `domain/src/wish/wish/wish.policy.test.ts` | 3 | 2 | 1 | 0 |
| 124 | `domain/src/wish/wish/wish.rules.test.ts` | 14 | 13 | 1 | 0 |
| 125 | `domain/src/wish/wish/wish.state.test.ts` | 4 | 2 | 2 | 0 |
| 126 | `kernel/src/local-zone.test.ts` | 27 | 24 | 3 | 0 |
| 127 | `kernel/src/time-zone.test.ts` | 3 | 1 | 2 | 0 |
| | **итого: 127 файлов** | **1549** | **1336** | **207** | **6** |

## 2. Массовые кандидаты по маркерам

Строка `it.each` — один `it`; причина у группы одна, поэтому указан маркер и вид дубля, а не число вариантов таблицы.

### Б-7 — композиция Def/модуля, состав, видимость, декларация полей входа

- `domain/src/course/course.module.test.ts:7` «17 UC, ER и Job нет, зависит от user»
- `domain/src/index.test.ts:4` «вход пакета отдаёт AppDef школы»
- `domain/src/open-school.app.test.ts:5` «состав приложения: входящие модули»
- `domain/src/open-school.app.test.ts:17` «dependsOn модулей — только входящие модули; у dossier пуст»
- `domain/src/peer-review/peer-review.module.test.ts:6` «8 UC, 2 ER (создание и закрытие окна «ушёл»), dependsOn user и stream»
- `domain/src/questionnaire/questionnaire.module.test.ts:35` «состав: зависит от user, 12 UC, один Job, ER нет»
- `domain/src/questionnaire/questionnaire.module.test.ts:45` «видимые экранам UC — ответ, возврат, оставить ответ, пропуск уточнения, отказ, чтение вида, списка и приглашения; служебные скрыты»
- `domain/src/user/user.module.test.ts:6` «без зависимостей, 10 UC, ER и Job нет»
- `domain/src/wish/wish.module.test.ts:6` «состав: dependsOn, UC и ER»
- `domain/src/stream/stream.module.student.test.ts:123` «чтения экранов видны UI (UI-11): заявка и список посторонних, ссылка в группу, номер потока»
- `domain/src/stream/stream.module.student.test.ts:130` «список студентов потока и история шагов видны UI (UI-11) — их читают экраны; оба открыты гостю и пользователю и оба — чтения»
- `domain/src/stream/stream.module.student.test.ts:144` «решение по заявке: approve и decline — команды пользователя, запрос заявок — чтение; все три видны UI (UI-11) — их вызывают экран заявки и действие уведомления»
- `domain/src/stream/stream.module.student.test.ts:161` «возврат выбывшего: команда пользователя, видна UI (UI-11) — её вызывает кнопка «Вернуть в поток» на «Студентах потока»»
- `domain/src/stream/stream.module.student.test.ts:169` «команды занятия видны UI (UI-11, UI-12): экраны учёбы и действия уведомлений вызывают их от имени человека»
- `domain/src/stream/stream.module.student.test.ts:176` «контракт не экспортирует классы и DQS (D-45)»
- `domain/src/course/module/module.state.test.ts:96` «не имеет собственных дат (вложенная сущность)»
- `domain/src/stream/stream/stream.input.test.ts:51` «поля темы из входа убраны: поток создаётся без них»
- `domain/src/questionnaire/questionnaire/question.test.ts:21` «принимает пул с минимальными полями»
- `domain/src/questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts:10` «имя и расписание — интервал раз в 5 минут»
- `domain/src/course/step/step.state.test.ts:40` «запись нового формата (числа, version) проходит как есть»
- `domain/src/stream/stream/stream.ar.test.ts:52` «необязательные поля копируются»
- `domain/src/questionnaire/questionnaire/questionnaire.events.test.ts:29` «в payload нет telegramId и response; слово owner не используется»
- `domain/src/stream/student/job/session-sweep.job.test.ts:12` «расписание — раз в 2 минуты, первый прогон при старте»

_Ветка: 23 `it`._

### Б-8 — приём/отказ полей схемы, перечисление своего picklist (variant-ветки не трогаем)

- `domain/src/course/course/course.state.test.ts:37` «принимает валидный курс»
- `domain/src/course/course/course.state.test.ts:75` «без track»
- `domain/src/course/lesson/lesson.state.test.ts:26` «принимает валидный урок и сохраняет поля»
- `domain/src/course/lesson/lesson.state.test.ts:46` «пустой»
- `domain/src/course/module/module.state.test.ts:31` «принимает поля Common + projects»
- `domain/src/course/module/module.state.test.ts:35` «принимает пустой массив projects»
- `domain/src/course/module/module.state.test.ts:50` «принимает модуль с опциональными полями»
- `domain/src/course/module/module.state.test.ts:69` «принимает валидный проект»
- `domain/src/course/module/module.state.test.ts:73` «принимает проект с пустым lessonIds»
- `domain/src/course/module/module.state.test.ts:79` «принимает опциональные goal, result, additional»
- `domain/src/user/user/user.state.test.ts:30` «принимает все роли платформы: список ролей — часть контракта»
- `domain/src/user/user/user.state.test.ts:46` «без timeZone запись принимается, поле не задано»
- `domain/src/user/user/user.state.test.ts:57` «с timeZone Europe/Berlin принимается»
- `domain/src/stream/stream/stream.input.test.ts:31` «момент старта принимается, место и слово необязательны»
- `domain/src/stream/stream/stream.input.test.ts:69` «без старта — отказ»
- `domain/src/stream/stream/stream.input.test.ts:92` «одни streamId: все поля необязательны («не прислано = не менять»)»
- `domain/src/stream/stream/stream.input.test.ts:96` «все десять полей и версия принимаются»
- `domain/src/user/user/user.community.ar.test.ts:14` «ключ school допустим»
- `domain/src/user/user/user.community.ar.test.ts:18` «ключ %j вне списка — отсечён схемой»
- `domain/src/user/user/user.ar.test.ts:93` «hasRole: роль есть — true»
- `domain/src/user/user/user.ar.test.ts:97` «hasRole: нет роли — false»
- `domain/src/peer-review/review/review.state.test.ts:35` «три направления «кто о ком» валидны, mentor_mentor — невалидно»
- `domain/src/peer-review/review/review.state.test.ts:55` «authorOutcome — только 4-значные проекции»
- `domain/src/wish/wish/wish.state.test.ts:19` «цель course»
- `domain/src/wish/wish/wish.state.test.ts:51` «полная запись»
- `domain/src/course/lesson/lesson.ar.test.ts:17` «%s — не опубликован»
- `domain/src/course/module/module.ar.test.ts:29` «%s — не опубликован»
- `domain/src/course/step/step.ar.test.ts:25` «%s — не опубликован»
- `domain/src/course/course/course.ar.test.ts:53` «%s — не опубликован»
- `domain/src/course/course/course.ar.test.ts:70` «%s — записи нет»
- `domain/src/stream/stream/stream.ar.student.test.ts:85` «пустой снимок — undefined»
- `domain/src/stream/student/student.state.test.ts:102` «activeSince читается и сохраняется при разборе»
- `domain/src/stream/student/student.state.test.ts:109` «activeSince не момент — отказ»
- `domain/src/questionnaire/questionnaire/questionnaire.state.test.ts:135` «ответ с sensitive: true читается, флаг и значения сохранены»
- `kernel/src/time-zone.test.ts:8` «принимает «%s»»
- `kernel/src/time-zone.test.ts:15` «отклоняет «%s»»

_Ветка: 36 `it`._

### Б-9 — фолбэки записи и «без субъекта — denied»

- `domain/src/course/step/step.state.test.ts:30` «нет updatedAt и version → updatedAt = createdAt, version = 0»
- `domain/src/course/step/step.state.test.ts:57` «нет updatedAt и version → дефолты у шага kind=%s»
- `domain/src/stream/stream/stream.policy.test.ts:60` «без субъекта — denied»
- `domain/src/stream/stream/stream.policy.test.ts:91` «без субъекта (гость-вызывающий) — denied»
- `domain/src/stream/stream/stream.policy.test.ts:169` «без субъекта (гость-вызывающий) — denied»
- `domain/src/stream/stream/stream.policy.test.ts:278` «без субъекта — denied»
- `domain/src/stream/student/student.policy.test.ts:49` «без субъекта (гость) — denied»
- `domain/src/stream/student/student.policy.test.ts:88` «без субъекта (гость-вызывающий) — denied»
- `domain/src/stream/student/student.policy.test.ts:120` «без субъекта (гость-вызывающий) — denied»
- `domain/src/stream/student/student.policy.test.ts:160` «без субъекта (гость-вызывающий) — denied»
- `domain/src/course/module/module.policy.test.ts:64` «без субъекта (гость) — denied»
- `domain/src/course/module/module.policy.test.ts:119` «без субъекта (гость) — denied»
- `domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts:49` «без субъекта — denied»
- `domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts:63` «без субъекта — denied»
- `domain/src/peer-review/review/review.policy.test.ts:47` «без субъекта — denied»
- `domain/src/peer-review/review-campaign/review-campaign.policy.test.ts:50` «без субъекта (гость, system) — denied»
- `domain/src/stream/group-participant/group-participant.policy.test.ts:49` «без субъекта (гость-вызывающий) — denied»
- `domain/src/wish/wish/wish.policy.test.ts:41` «без субъекта (гость, system без человека) — denied»

_Ветка: 18 `it`._

### Б-11 — дословные литералы: метки F.sensitive/F.service, смысл полей, тексты ошибок, label правила

- `domain/src/stream/stream/stream.marks.test.ts:15` «state: enrollmentKey»
- `domain/src/stream/stream/stream.marks.test.ts:45` «state: topic»
- `domain/src/stream/stream/stream.marks.test.ts:61` «topic.announcedAt (отсев повторного напоминания)»
- `domain/src/stream/stream/stream.marks.test.ts:74` «topic.removeAt»
- `domain/src/user/user/user.marks.test.ts:14` «state: name»
- `domain/src/user/user/user.marks.test.ts:58` «ошибка NOT_FOUND: payload без меток (ветка telegramId union)»
- `domain/src/stream/student/student.marks.test.ts:17` «state: notices (маркеры уведомлений о бездействии)»
- `domain/src/stream/student/student.marks.test.ts:21` «state: studySessions[].remindersSent (последнее напоминание)»
- `domain/src/wish/wish/wish.marks.test.ts:9` «событие invited: addressee.telegramId не помечен»
- `domain/src/peer-review/review/review.marks.test.ts:12` «state: text»
- `domain/src/peer-review/review/review.marks.test.ts:33` «ReviewTextSchema без меток»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:15` «state: ownerInfo»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:41` «событие %s: payload.ownerInfo не помечен»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:56` «state: %s — service во всех ветвях, где оно есть»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:87` «закрытая ветка: answerCode и answerText помечены sensitive»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:95` «закрытая ветка: questionCode, answeredAt и сам флаг открыты»
- `domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:104` «открытая ветка (const: false): меток нет»
- `domain/src/stream/stream/stream.meaning.test.ts:25` «кодовое слово: смысл как у сущности, подпись есть»
- `domain/src/stream/stream/stream.meaning.test.ts:32` «description»
- `domain/src/stream/stream/stream.meaning.test.ts:55` «createStream: название — подпись, подсказка и пример; старт — пример»
- `domain/src/stream/stream/stream.meaning.test.ts:64` «createStream: кодовое слово — подсказка и метка sensitive, примера нет»
- `domain/src/stream/stream/stream.meaning.test.ts:72` «editStream: подсказка места — с «Пусто — убрать»»
- `domain/src/stream/stream/stream.meaning.test.ts:78` «enrollStudent: подсказка слова — текст ввода слова, метка sensitive, примера нет»
- `domain/src/peer-review/review/review.meaning.test.ts:11` «createReview: подпись и подсказка непустые, метки sensitive нет, примера нет»
- `domain/src/stream/stream/stream.errors.test.ts:7` «START_IN_PAST»
- `domain/src/stream/student/student.errors.test.ts:5` «тексты переходов и выбора «что дальше» не содержат сырого статуса (Т10)»
- `domain/src/stream/group-participant/group-participant.errors.test.ts:8` «REQUEST_NOT_PENDING»
- `domain/src/stream/group-participant/group-participant.errors.test.ts:20` «NOT_FOUND: not_found, в payload — participantId»
- `domain/src/stream/stream/stream.policy.test.ts:125` «метка правила — все три вида субъекта»
- `domain/src/stream/student/student.policy.test.ts:53` «отказ называет шаг, занятие и выход: правило читают completeStep, UC занятия и dropStudent»
- `domain/src/stream/student/student.policy.test.ts:166` «отказ называет решение по заявке»
- `domain/src/user/user/user.policy.test.ts:21` «админ среди других ролей — allowed»
- `domain/src/user/user/user.policy.test.ts:42` «админ среди других ролей — allowed»

_Ветка: 33 `it`._

### Б-12 — «пусто → пусто» и «нет данных → пусто»

- `domain/src/stream/abandonment-recipients.dqs.test.ts:43` «потока нет — пусто, даже когда по таблице адресат был бы ментор»
- `domain/src/stream/group-exclusions.dqs.test.ts:61` «записи нет — исключать некого»
- `domain/src/stream/group-outsiders.dqs.test.ts:113` «кандидатов нет — список пуст»
- `domain/src/stream/own-student.dqs.test.ts:35` «записей нет — undefined»
- `domain/src/stream/own-student.dqs.test.ts:86` «записей нет — пусто»
- `domain/src/stream/school-student.dqs.test.ts:55` «isStudent — false без живых записей и при пустом наборе»
- `domain/src/stream/stream-group-recipients.dqs.test.ts:53` «потока и организаторов нет — пусто»
- `domain/src/stream/stream-members.dqs.test.ts:153` «заявок нет — пусто»
- `domain/src/stream/stream-progress.dqs.test.ts:339` «пустой поток — нули»
- `domain/src/stream/stream-topic-leavers.dqs.test.ts:85` «потока нет — исключать некого»
- `domain/src/stream/stream-topic-leavers.dqs.test.ts:138` «потока нет — писать некому»
- `domain/src/stream/student-progress.dqs.test.ts:107` «пустой снимок — 0/0, 0%»
- `domain/src/stream/student-progress.dqs.test.ts:314` «нет завершённых → null/null»
- `domain/src/stream/student-progress.dqs.test.ts:497` «нет шагов — пустая история»
- `domain/src/stream/session-switch.dcs.test.ts:84` «у других записей открытых занятий нет: changed пуст, closedElsewhere нет»
- `domain/src/stream/student-reinstatement.dcs.test.ts:113` «пустой снимок — без падения: студент active, текущий прежний»
- `domain/src/stream/snapshot-diff.dqs.test.ts:20` «идентичные снимки: changed=false, всё пусто»
- `domain/src/stream/snapshot-diff.dqs.test.ts:334` «снимки идентичны: списки пусты»
- `domain/src/stream/student/duration-sample.test.ts:5` «пустая выборка — undefined»
- `domain/src/wish/wish-selection.dqs.test.ts:82` «нет желаний — нет текущего»
- `domain/src/wish/wish/pools/course-pool.test.ts:45` «курс без пула — undefined»
- `domain/src/wish/wish/wish-questionnaire-owner.test.ts:15` «пустой объект»
- `domain/src/course/module-courses.dqs.test.ts:96` «модуль вне курсов — undefined»
- `domain/src/stream/stream/stream.rules.test.ts:32` «все студенты в конечном статусе — ok»
- `domain/src/wish/wish/wish.rules.test.ts:33` «желаний на цель нет — ok»
- `domain/src/peer-review/review-campaign/review-campaign.rules.test.ts:45` «кампаний на пару нет — ok»
- `domain/src/user/user/user.rules.test.ts:12` «держателя telegramId нет — ok»
- `domain/src/stream/student/student.rules.test.ts:122` «записей нет — ok»
- `domain/src/stream/student/student.rules.test.ts:174` «записей нет — ok»
- `domain/src/stream/student/student.rules.test.ts:221` «записей нет — ok»
- `domain/src/stream/student/student.rules.test.ts:271` «записи попыток нет — ok»
- `domain/src/stream/student/student.rules.test.ts:305` «записей нет — ok»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.idle.test.ts:118` «%s ч: Ok без флагов и событий»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.idle.test.ts:149` «%s — false»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.answer.test.ts:159` «%s — QUESTIONNAIRE_NOT_IN_PROGRESS, состояние и события не меняются»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.back.test.ts:88` «%s — QUESTIONNAIRE_NOT_IN_PROGRESS»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.clarification.test.ts:239` «%s — QUESTIONNAIRE_NOT_IN_PROGRESS»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.keep.test.ts:135` «%s — QUESTIONNAIRE_NOT_IN_PROGRESS»

_Ветка: 38 `it`._

### Б-15 — «ключа/поля нет в разобранном состоянии» (негология структуры)

- `domain/src/stream/student/student.state.test.ts:95` «запись без activeSince читается: поля в результате нет»
- `domain/src/stream/student/student.state.test.ts:119` «запись без studySessions читается: поля в результате нет»
- `domain/src/user/user/user.state.test.ts:52` «старая запись без timeZone через UserArDef.state — ключа timeZone нет»
- `domain/src/questionnaire/questionnaire/questionnaire.state.test.ts:126` «ответ без ключа sensitive (legacyStandard) читается, ключ в выходе не появляется»

_Ветка: 4 `it`._

### Б-6 — дубль внутри файла или с соседним тестом

- `domain/src/course/module/module.state.test.ts:39` «пустой»
- `domain/src/stream/stream/stream.ar.student.test.ts:100` «шага нет в снимке — пусто»
- `domain/src/dossier/scores.test.ts:33` «подкатегория другой категории — ошибка»
- `kernel/src/local-zone.test.ts:164` «неоднозначное 01:30 — ранний момент (EDT, UTC-4)»
- `kernel/src/local-zone.test.ts:182` «UTC → UTC»
- `kernel/src/local-zone.test.ts:196` «name — выход схемы: регистр как в базе IANA»

_Ветка: 6 `it`._

### Б-17 — позитивный тест типа («возвращает массив или булево»)

- `domain/src/stream/school-student.dqs.test.ts:113` «каждый метод отвечает массивом или булевым значением даже при двух живых записях»

_Ветка: 1 `it`._

### Б-21 — `it.each` по статусам вокруг перехода: отказы автоматические

- `domain/src/stream/stream/stream.ar.can.test.ts:77` «статус ${row.status} → ${row.canActivate}»
- `domain/src/stream/stream/stream.ar.can.test.ts:85` «статус ${row.status} → ${row.canComplete}»
- `domain/src/stream/stream/stream.ar.can.test.ts:93` «статус ${row.status} → ${row.isRunning}»
- `domain/src/stream/stream/stream.ar.can.test.ts:101` «статус ${row.status} → ${row.canArchive}»
- `domain/src/stream/stream/stream.ar.can.test.ts:109` «статус ${row.status} → ${row.isEnrolling}»
- `domain/src/stream/stream/stream.ar.can.test.ts:117` «статус ${row.status} → ${row.isDescriptionEditable}»
- `domain/src/stream/stream/stream.ar.can.test.ts:127` «статус ${row.status} → ${row.isStartEditable}»
- `domain/src/stream/stream/stream.ar.can.test.ts:135` «статус ${row.status} → ${row.isEnrollmentKeyEditable}»
- `domain/src/stream/stream/stream.ar.test.ts:95` «из %s — STREAM_NOT_ENROLLING, state не меняется»
- `domain/src/stream/stream/stream.ar.test.ts:120` «из %s — STREAM_NOT_ACTIVE»
- `domain/src/stream/stream/stream.ar.test.ts:140` «из %s — STREAM_NOT_COMPLETED»
- `domain/src/stream/stream/stream.ar.test.ts:147` «из archived — STREAM_ALREADY_ARCHIVED»
- `domain/src/stream/stream/stream.ar.test.ts:305` «из %s — STREAM_CONTENT_NOT_SYNCABLE (conflict), state и события не меняются»
- `domain/src/stream/stream/stream.ar.test.ts:622` «%s — можно»
- `domain/src/stream/stream/stream.ar.test.ts:725` «%s — STREAM_ENROLLMENT_KEY_CLOSED (conflict), состояние не меняется»
- `domain/src/stream/stream/stream.ar.test.ts:771` «%s — STREAM_ARCHIVED_READONLY (conflict), состояние не меняется»
- `domain/src/wish/wish/wish.ar.test.ts:213` «из %s — WISH_NOT_CANCELLABLE»
- `domain/src/wish/wish/wish.ar.test.ts:228` «из %s — WISH_NOT_FULFILLABLE»
- `domain/src/wish/wish/wish.ar.test.ts:280` «из %s — WISH_NOT_INVITABLE, без событий и изменений»
- `domain/src/wish/wish/wish.ar.test.ts:342` «%s — только %p»
- `domain/src/wish/wish/wish.ar.test.ts:378` «нереализуемое (%s) ни о чём не спрашивает»
- `domain/src/wish/wish/wish.ar.test.ts:405` «нереализуемое (%s) — не реализовано даже при совпадении цели (идемпотентность)»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts:118` «из %s — QUESTIONNAIRE_NOT_INVITED, состояние не меняется»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts:167` «из %s — QUESTIONNAIRE_NOT_INVITED, события нет»
- `domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts:217` «на completed — QUESTIONNAIRE_NOT_ACTIVE»
- `domain/src/course/course/course.ar.test.ts:236` «одно и то же для любого статуса (вариант А С1: без Policy)»
- `domain/src/stream/student/student.ar.test.ts:136` «из %s — STUDENT_REQUEST_NOT_PENDING, состояние и события не меняются»
- `domain/src/stream/student/student.ar.test.ts:185` «из %s — STUDENT_REQUEST_NOT_PENDING, состояние и события не меняются»
- `domain/src/stream/student/student.ar.test.ts:204` «%s: activate — STUDENT_NOT_ENROLLED, состояние не меняется»
- `domain/src/stream/student/student.ar.test.ts:213` «%s: drop и markAbandoned — STUDENT_NOT_STUDYING, события нет»
- `domain/src/stream/student/student.ar.test.ts:224` «%s: complete(%s) — STUDENT_NOT_COMPLETABLE»
- `domain/src/stream/student/student.ar.test.ts:239` «%s: startSession и completeStep — STUDENT_STUDY_CLOSED»
- `domain/src/stream/student/student.ar.test.ts:251` «%s: needsInactivityNotice — false через любое число дней»
- `domain/src/stream/student/student.ar.test.ts:292` «из %s → abandoned { self, voluntary }, событие abandoned»
- `domain/src/stream/student/student.ar.test.ts:314` «из %s — STUDENT_NOT_STUDYING, события нет»
- `domain/src/stream/student/student.ar.test.ts:326` «enrolled»
- `domain/src/stream/student/student.ar.test.ts:350` «из %s — STUDENT_NOT_STUDYING»
- `domain/src/stream/student/student.ar.test.ts:400` «из abandoned (%s, %s) → active: причина ухода снята, notices пусты, activeSince = at, шаги и текущий шаг прежние»
- `domain/src/stream/student/student.ar.test.ts:478` «enrolled»
- `domain/src/stream/student/student.ar.test.ts:618` «из active с исходом %s — Ok, nextPreference undecided, первая постановка публикует completed»
- `domain/src/stream/student/student.ar.test.ts:702` «enrolled»
- `domain/src/stream/student/student.ar.test.ts:719` «advanced»
- `domain/src/stream/student/student.ar.test.ts:862` «запись %s не живая — STUDENT_STUDY_CLOSED, состояние и события не меняются»
- `domain/src/stream/student/student.ar.test.ts:1795` «студент в статусе %s уведомлений не требует»
- `domain/src/stream/student/student.ar.test.ts:1943` «из %s: событие leftGroup с полями записи, статус не меняется»
- `domain/src/stream/student/student.ar.test.ts:2098` «%s — STUDENT_STUDY_CLOSED, запись и события не меняются»
- `domain/src/stream/student/student.ar.test.ts:2178` «занятий нет»
- `domain/src/stream/student/student.ar.test.ts:2204` «живое занятие закрыто самим студентом в at: sessionClosed, ответ — итог как у endSession»

_Ветка: 48 `it`._


## 3. Суждение по файлам

### 3.1 Требуют решения (не массово и не «оставить как есть»)

| Файл | Строка | `it` | Маркер | Вероятное решение | Основание |
|---|---|---|---|---|---|
| `domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts` | 81 | «%s — denied» (`it.each`: чужой гость, чужой ментор, без субъекта) | Б-9 / Б-6 | переписать: оставить «чужой гость», убрать «без субъекта» и «чужой ментор» | правило читает только `uuid` респондента — обе строки та же ветка; «без субъекта» — ветка фреймворка (Б-9) |
| `domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts` | 106 | «%s — denied» (`it.each`: чужой список, без субъекта) | Б-9 | переписать: оставить «чужой список» | то же правило «свой/ADMIN», субъект-`undefined` — фреймворк |
| `domain/src/stream/stream/stream.state.test.ts` | 64 | `it.each` из 19 строк (обязательные поля, статусы, тема, trim, тексты issue) | Б-8 / Б-9 / Б-6 | переписать: оставить 3 якорные строки (тема со сроком, момент удаления темы, completedAt) + свои правила темы (handle обязателен, пустые title/description с текстом) и trim; убрать перечисление статусов, «ключа нет» и «без обязательного поля» | статусы и обязательность держат тип и `state` в `docs/state`; якоря названы брифом; тексты issue — своя обработка отказа (DOM-20) |
| `domain/src/stream/student/student.state.test.ts` | 31 | `it.each` из 13 строк (8 статусов, 5 отказов picklist) | Б-8 | переписать: оставить по одному отказу на своё перечисление (`abandonDetails.who`, `nextPreference`, статус шага, `kind` уведомления), статусы убрать | перечисление значений держит тип `StudentStatus`; отказы `abandonDetails` — пара полей, своё правило |
| `domain/src/user/user/user.state.test.ts` | 36 | «пустой roles / неизвестная роль / ник из пробелов — отказ» (`it.each`) | Б-8 / своё | переписать: оставить «roles пуст — отказ» и «ник из пробелов — отказ», убрать неизвестную роль | непустой список ролей и `trim` ника — своя логика схемы; неизвестная роль — picklist (Б-8) |
| `domain/src/user/user/user.policy.test.ts` | 27 | «роль %s — denied с прежним текстом» (`it.each` 4 роли) | Б-6 / Б-11 | переписать: одна строка «не админ — denied» без `label`/текста | правило читает `ADMIN`; 4 роли — варианты одного ветвления, текст — литерал (Б-11) |

### 3.2 T-DEBT-15: разбор по одному `it`

**`kernel/src/local-zone.test.ts`** (27; keep 24, масс 3)

| Строка | `it` | Решение | Основание |
|---|---|---|---|
| 10 | 10:00 местного ↔ 05:00Z (ввод) | keep | свой `parseLocal` — перевод ввода формы в момент |
| 16 | 05:00Z ↔ 10:00 местного (вывод) | keep | свой `formatTime` |
| 23 | 10:00Z показывается как 15:00 | keep | смещение зоны в выводе |
| 29 | 22:30Z — следующие сутки, 03:30 | keep | переход суток в выводе |
| 35 | граница суток: 18:59Z / 19:00Z | keep | граница дня — своё правило |
| 44 | граница суток: 23:59 местного → 18:59Z | keep | обратная граница, свой разбор |
| 50 | граница года | keep | перенос года в форматировании |
| 56 | `dayOf` — местный календарный день | keep | свой метод, потребитель — `school-day`/Job |
| 61 | `formatDate`/`formatTime` дополняют нулями | keep | свой `pad2` |
| 69 | дата без времени — полночь местного | keep | ветка разбора «только дата» |
| 73 | високосный день 2028-02-29 | keep | своя проверка существования даты |
| 94 | невалидный ввод → `undefined` | keep | отказ парсера — контракт метода |
| 99 | `parseLocal ∘ formatInput` — тождество | keep | ловит рассогласование двух своих функций, не выразимое типом |
| 106 | UTC: местное равно UTC | keep | граница «нет смещения» |
| 116 | `America/Sao_Paulo` | keep | отрицательное смещение без летнего времени |
| 126 | `Etc/GMT-5` как `Asia/Oral` | keep | алиасы IANA — своё прочтение |
| 138 | зимой (январь) UTC+1 | keep | своя логика через ICU (см. §6 п. 9) |
| 145 | летом (июль) UTC+2 | keep | то же, другая половина года |
| 152 | несуществующее местное время → `undefined` | keep | свой отказ вместо round-trip |
| 156 | неоднозначное местное время — ранний момент | keep | свой выбор ветки |
| 164 | неоднозначное 01:30 — ранний момент (EDT) | масс Б-6 | та же ветка, что 156, другие данные |
| 174 | `Asia/Kolkata` → UTC+5:30 | keep | получасовое смещение — свой формат |
| 178 | отрицательное смещение — ASCII-минус | keep | свой формат знака |
| 182 | UTC → UTC | масс Б-6 | дубль 106 |
| 188 | неизвестная зона — бросает `Error` | keep | свой отказ, потребитель — `LocalZone`-конструктор |
| 192 | `name` — имя IANA | keep | вход конструктора |
| 196 | `name` — выход схемы: регистр как в IANA | масс Б-6 | дубль `kernel/src/time-zone.test.ts:20` |

**`domain/src/course/step/step.state.test.ts`** (20; keep 17, масс 3)

| Строка | `it` | Решение | Основание |
|---|---|---|---|
| 30 | нет `updatedAt`/`version` → фолбэки | масс Б-9 | фолбэк `BaseEntityFields` (TST-09) |
| 40 | запись нового формата проходит как есть | масс Б-7 | декларация формы, ничего не проверяет |
| 57 | дефолты у шага `kind=%s` (`it.each`) | масс Б-9 | тот же фолбэк, три варианта ветки |
| 74 | text-шаг без `content`/`updatedAt` | keep `якорь` | «StepState — виды шага» (бриф) |
| 80 | text-шаг с `content` | keep `якорь` | то же |
| 85 | code-шаг | keep `якорь` | вариант модели, различим только тестом |
| 91 | code-шаг без `language` | keep `якорь` | необязательность внутри ветки |
| 95 | code-шаг без `content` (так в данных) | keep `якорь` | защищает реальную запись данных |
| 101 | file-шаг | keep `якорь` | вариант модели |
| 107 | file-шаг без `description` файла | keep `якорь` | необязательность внутри ветки |
| 112 | file-шаг с файлом нулевого размера | keep | свой порог `size ≥ 0` |
| 117 | code-шаг без `code` — отказ | keep | обязательность поля ветки — своё правило варианта |
| 121 | code-шаг с пустым `code` — отказ | keep | `trim` + `minLength` — своя логика |
| 125 | file-шаг без `file` — отказ | keep | обязательность ветки |
| 129 | file-шаг с отрицательным размером | keep | свой числовой порог |
| 134 | file без имени или с пустым MIME | keep | своё правило вложенного объекта |
| 141 | невалидный `kind` | keep | дискриминатор ветки — то, что держит вариант |
| 145 | запись без `kind` | keep | то же |
| 151 | пустое описание — отказ | keep | `trim` → `minLength` — своя логика |
| 158 | описание обрезается по краям | keep | `transform` — своя логика |

**`domain/src/user/user/user.state.test.ts`** (7; keep 2, масс 4, сужд. 1)

| Строка | `it` | Решение | Основание |
|---|---|---|---|
| 18 | имя обрезается по краям | keep | `transform(trim)` |
| 23 | запись со `STUDENT` отклоняется | keep | инвариант миграции ролей — нигде больше не выражен |
| 30 | принимает все роли платформы: список ролей — часть контракта | масс Б-8 | перечисление держит тип `UserRole` |
| 36 | `it.each`: пустые роли / неизвестная роль / ник из пробелов | сужд. (§3.1) | смешаны своё правило и picklist |
| 46 | без `timeZone` принимается, поле не задано | масс Б-8 | необязательное поле |
| 52 | старая запись: ключа `timeZone` нет | масс Б-6 | дубль 46 |
| 57 | с `timeZone` `Europe/Berlin` принимается | масс Б-8 | приём значения `TimeZoneVo` (её же тест — `kernel/src/time-zone.test.ts`) |

**`domain/src/stream/snapshot-diff.dqs.test.ts`** (31; keep 29, масс 2)

| Строка | `it` | Решение | Основание |
|---|---|---|---|
| 20 | идентичные снимки: `changed=false`, всё пусто | масс Б-12 | «пусто → пусто» |
| 28 | оба снимка пусты: `changed=false` | keep | отдельная ветка «снимков нет вовсе» (не то же, что выше: там есть содержимое) |
| 32 | из пустого в непустой: добавлены проект, урок, шаги | keep | основной путь `added` |
| 49 | из непустого в пустой: удалены, позиции из старого | keep | ветка `removed` |
| 65 | переименование проекта и урока | keep | ветка `renamed`, шаги не затронуты |
| 89 | добавлен урок в существующий проект | keep | вложенность `lessons.added` |
| 103 | удалён урок целиком: `lessons.removed` и шаги | keep | каскад удаления — своё правило |
| 119 | добавлен в конец: `index` в новом, `moved` пуст | keep | расчёт позиции |
| 129 | добавлен в середину: сдвиг чужих не считается `moved` | keep | граница «сдвиг ≠ перенос» |
| 137 | удалён: `index` из старого | keep | позиция удалённого |
| 146 | удалён и добавлен под новым id | keep | пара `removed`+`added` |
| 157 | шаг ушёл в начало: `moved` один, `from`/`to` | keep | основной путь `moved` |
| 170 | перестановка соседних: `moved` ровно один | keep | минимальность `moved` |
| 180 | перенос в другой урок | keep | смена `lessonId` |
| 196 | перенос в другой проект | keep | смена `projectId` |
| 210 | перенос урока: `moved` его шагов | keep | каскад переноса |
| 226 | дубликат `stepId` в старом — первое вхождение | keep | своё правило терпимости к порче данных |
| 233 | дубликат в новом не даёт `added` | keep | вторая половина того же правила |
| 239 | детерминизм: повторный расчёт | keep | чистота DQS — своё обещание |
| 256 | добавлен перед pivot: `newlyBehind` | keep | ветка pivot |
| 265 | добавлен после pivot: `newlyAhead` | keep | ветка pivot |
| 274 | добавлен в конец, pivot — последний | keep | граница pivot |
| 281 | порядок списков — по новому снимку | keep | порядок — часть ответа |
| 292 | пересёк «вперёд → назад» | keep | смена стороны |
| 301 | пересёк «назад → вперёд» | keep | обратная смена |
| 310 | переставлен, но та же сторона — списки пусты | keep | отрицание ветки |
| 316 | перенос в другой урок не меняет сторону | keep | сочетание двух правил |
| 327 | удалённый не попадает в списки | keep | третье множество |
| 334 | снимки идентичны: списки пусты | масс Б-6 | дубль 20 по для pivot-выхода |
| 343 | pivot нет в старом: только добавленные | keep | вырожденный вход |
| 351 | pivot нет в новом: списки пусты | keep | вырожденный вход |

### 3.3 Почему остальное «оставить» (по видам, не по файлам)

| Вид / семейство | Файлы | Основание keep |
|---|---|---|
| Ar: переходы | `stream/stream.ar.test.ts`, `wish/wish.ar.test.ts`, `course/course.ar.test.ts`, `course/module/module.ar.test.ts`, `course/step/step.ar.test.ts`, `course/lesson/lesson.ar.test.ts`, `stream/group-participant/group-participant.ar.test.ts`, `stream/enrollment-attempt/enrollment-attempt.ar.test.ts`, `stream/group-review/*`, `stream/group-setup/*`, `stream/stream-numerator/*`, `user/user.ar.test.ts`, `user/user.community.ar.test.ts`, `peer-review/review-campaign/review-campaign.ar.test.ts`, `peer-review/review/review.ar.test.ts` | эффект перехода (что записано, какое событие, порядок) — владелец поведения; отказы таблицей — единственное место, где проверяется код отказа |
| Ar: свои охранники и вычисления | `stream/student/student.ar.test.ts` (кроме Б-21), `stream/stream.ar.topic.test.ts`, `stream/stream.ar.student.test.ts`, `course/course/course.ar.test.ts` (`stages`, `firstModule`, `stepsOfStage`) | `choosePreference`, `issueStep`, `completeStep`, `creditStep`, сессии, тема, порядок обхода снимка — своего кода нет ни в одном другом тесте |
| DQS/DCS | `stream/*.dqs.test.ts`, `stream/*.dcs.test.ts`, `course/*.dqs.test.ts`, `peer-review/**/*.dqs.test.ts`, `wish/*.dcs.test.ts`, `wish/wish-selection.dqs.test.ts` | каждая ветка — своё вычисление (порядок, фильтр, счётчик, режим отказа); потребитель — UC или экран |
| Rules | `stream/student/student.rules.test.ts`, `stream/stream/stream.rules.test.ts`, `wish/wish/wish.rules.test.ts`, `review/rules`, `review-campaign/rules`, `user/user.rules.test.ts` | пороги и таблицы вердиктов (5/7 дней, 15 минут, 3 часа, окно 7 суток) — значения, не выводимые из типа |
| Policy | `stream/stream.policy`, `stream/student.policy`, `course/module.policy`, `questionnaire/questionnaire.policy`, `user/user.policy`, `wish/wish.policy`, `review*` | матрица «свой/чужой/роль» — своё правило; удалены только «без субъекта» и литералы |
| State | `course/course.state`, `course/module/module.state`, `course/lesson/lesson.state`, `course/step/step.state`, `stream/stream.state`, `stream/student/student.state`, `user/user.state`, `questionnaire/questionnaire.state`, `wish/wish.state`, `review/review.state`, `review-campaign/review-campaign.state` | оставлены `transform`/`refine`/инварианты (программа курса, `Kind`-ветки, пара `endedAt`/`closedBy`, `sensitive`) и отказы прежней формы записи |
| Движки и утилиты | `questionnaire/questionnaire-engine.test.ts`, `stream/school-day.test.ts`, `stream/student/duration-sample.test.ts`, `stream/student/single-record-reads.test.ts`, `dossier/*.test.ts`, `kernel/src/local-zone.test.ts`, `kernel/src/time-zone.test.ts` | алгоритм (маршрут анкеты, день школы, медиана, инвариант выборки, зоны) — своего кода вне теста нет |
| Курсы/доступ | `course/module-snapshot.dqs.test.ts`, `course/lesson-steps.dqs.test.ts`, `course/module-courses.dqs.test.ts`, `course/module-prerequisite.dqs.test.ts` | фильтры публикации и порядок — своя логика DQS |

## 4. Б-18: пары «домен ↔ бэкенд-модуль»

Инвентарь этой фазы — только `platform/`; сторона бэкенда в Ф4 не читалась, поэтому ниже — пары-кандидаты с указанием, что сверять в Ф-бэкенде. Ни одна не удалена.

| Домен-сторона | Что проверяет | Пара в бэкенде (сверить) | Что будет, если дубль подтвердится |
|---|---|---|---|
| `domain/src/stream/stream/stream.module.student.test.ts:89` | состав `StreamModuleDef` (агрегаты, UC, реакции, Job, `dependsOn`) | модульный тест `backend/stream` (если есть) | оставить только доменный (он назван «единственный тест состава», TST-08) |
| `domain/src/questionnaire/questionnaire/questionnaire.state.test.ts` (комментарий в шапке ссылается на `questionnaire.json-repo.test.ts`) | фолбэк `updatedAt`/`version` при чтении записи | `questionnaire.json-repo.test.ts` | в домене фолбэк не тестировать — он `BaseEntityFields` (Б-9), держит репозиторий |
| `domain/src/stream/student/student.state.test.ts:95,119` | «поля нет в разобранном состоянии» (`activeSince`, `studySessions`) | тесты репозитория студентов | убрать в домене (Б-15), оставить на записи |
| `domain/src/course/course/course.state.test.ts:64` | прежний формат этапа (`moduleIds` вместо `fromModuleId`) — отказ | тест репозитория/чтения курсов | один из двух; предпочтительно — на чтении файла |
| `domain/src/wish/wish/wish.state.test.ts:83` | legacy `courseId` вместо `target` — отказ | тест репозитория желаний | то же |
| `domain/src/index.test.ts` | `AppDef` совпадает с объявленным | тест входа `backend` (`AppDef`) | оставить один (скорее бэкенд — он собирает приложение) |
| `domain/src/stream/stream/stream.input.test.ts:115` | `null` у поля = «очистить» | UC `editStream` в бэкенде (проводка входа) | в бэкенде — одна проводка, полностью — здесь |
| `domain/src/user/user/user.policy.test.ts`, `questionnaire/questionnaire/questionnaire.policy.test.ts` | матрица «свой/ADMIN» | тесты UC, где Policy вызывается | в UC — одна проводка (`denied`), матрица — только здесь |

## 5. Грубые дубли внутри среза

| Дубль | Где | Что с ним |
|---|---|---|
| 8 тестов состава/композиции | `domain/src/index.test.ts`, `domain/src/open-school.app.test.ts`, `peer-review/peer-review.module.test.ts`, `wish/wish.module.test.ts`, `course/course.module.test.ts`, `user/user.module.test.ts`, `questionnaire/questionnaire.module.test.ts` (2 `it`) | TST-08 разрешает **один** тест состава на проект — он уже есть: `stream/stream.module.student.test.ts:89`. Остальные — масс Б-7 |
| `time-zone.test.ts:20` ↔ `local-zone.test.ts:196` | регистр имени зоны приводится к базе IANA | оставить в `time-zone` (владелец `TimeZoneVo`) |
| `local-zone.test.ts:106` ↔ `:182` | «UTC → UTC» | одна строка |
| `local-zone.test.ts:156` ↔ `:164` | неоднозначное местное время → ранний момент | одна строка |
| `dossier/scores.test.ts:33` ↔ `dossier/categories.test.ts:15` | связь «подкатегория принадлежит категории» | оставить в `categories` (владелец связи) |
| `course/module/module.state.test.ts:39` ↔ `:46` | пустой заголовок после `trim` | одна строка |
| `user/user/user.state.test.ts:46` ↔ `:52` | `timeZone` отсутствует | одна строка |
| `stream/snapshot-diff.dqs.test.ts:20` ↔ `:334` | «ничего не изменилось → пустые списки» (общий и pivot-выход) | одна строка |
| `stream/own-student.dqs.test.ts:35` ↔ `:86` | «записей нет → пусто» у двух методов | одна строка на метод, но проверять `undefined`/`[]` разом |
| `stream/stream/stream.state.test.ts` строки «ключа нет» ↔ `stream/student/student.state.test.ts:95` | «необязательного поля нет в разобранном состоянии» | Б-15 целиком, масс |
| `stream/student/student.state.test.ts:31` (8 статусов) ↔ `stream/student/student.ar.test.ts:204,213,224` | одни и те же статусы в отказах перехода | статусы — в Ar (там ветвление), в state — нет |
| `stream/stream/stream.marks.test.ts:45` ↔ `stream/stream/stream.meaning.test.ts` | обе — декларация меток/смысла полей | удаляются вместе (Б-11) |
| `course/course/course.state.test.ts:102` ↔ `:106` | «программа без этапов» — два входа одного инварианта | один тест с двумя входами |
| `questionnaire/questionnaire/questionnaire.state.test.ts:126` ↔ `:135` | ответ с `sensitive` и без — форма одного поля | Б-8/Б-15, масс |

## 6. Сомнения

1. `domain/src/wish/wish/pools/course-pool.test.ts` читает живой `data/courses/*.json` (файлы под git, но это данные проекта). Правка курса в контенте роняет доменный тест, а по правилу «тесты репозиториев — на фикстурах» такого быть не должно. Альтернатива: перенести проверку пула на чтение записи (там уже есть `course.json-repo`) → тест перестаёт зависеть от контента; цена — домен теряет проверку «у каждого курса в данных пул валиден».
2. `domain/src/stream/student/student.ar.test.ts` — 218 `it` в одном файле: суждение по одному `it` дорого, а часть тем (сессии, бездействие, зачёт синхронизации) живёт независимо. Альтернатива: разделить на 4 файла по теме (сессии, бездействие, зачёт/синхронизация, исходы/группа) → разметка и точечные прогоны дешевле; цена — правка заголовков и потеря `git`-истории файла.
3. Политики проверяют отказ через `toEqual(denied('rule', 'текст'))`, то есть `label` и текст отказа закреплены литералом. Это ровно то, что §6.3 называет массовым (Б-11), но «отказ проверяй кодом» требует видеть правило. Альтернатива: `{allowed: false, rule}` в проверке, тексты — в тестах экранов → меньше правок при смене формулировок; цена — тексты остаются без теста (сейчас они «закреплены»).
4. «Без субъекта — denied» встречается в политиках 14 раз (по 3–4 на файл). Правило §6.3 удаляет их массово, но именно эта строка — единственная, где `undefined` доходит до правила. Альтернатива: один тест на модуль («политики модуля не падают и отказывают без субъекта», через `Object.values`) → одна проверка вместо 14; цена — при добавлении правила ветка `undefined` не проверится автоматически.
5. Табличные `it.each` по статусам (Б-21, 48 строк в §2) дублируют карту `rejects` в Def: сам отказ с кодом проверяется только здесь. Альтернатива в стратегии: «один параметризованный тест перехода, который читает карту `rejects` из Def и прогоняет её» → таблица не переписывается руками; цена — тест частично повторяет реализацию (риск тавтологии, Б-11), поэтому в разметке оставлено как есть, к решению автора.
6. Числовые пороги схем (`file.size ≥ 0`, `estimatedMinutes ≥ 1`, `score 1..5`) и `trim` формально попадают под «приём и отказ полей» (§6.3), но типами не выражаются. В разметке они оставлены (keep). Предлагаю в `test-strategy.md` §6.3 развести «приём поля» и «порог значения» — иначе следующая фаза удалит их как масс.
7. `domain/src/stream/stream/stream.ar.can.test.ts` — 8 `it`-таблиц по 4 статусам (32 утверждения о булевых геттерах). Если это «таблица переходов» (тогда нужна целиком), она дублирует `state`; если объявление — удаляется вся. В разметке — масс Б-21; решение стоит принять до правки, потому что от него зависит, останется ли в домене хоть одна проверка `canActivate`/`canComplete`.
8. `kernel/src/local-zone.test.ts` держит поведение ICU Bun (`Europe/Berlin` DST, `Asia/Kolkata` +5:30, `Pacific/Apia` в `school-day`): обновление рантайма уронит тесты без правки нашего кода. Альтернатива: оставить по одной зоне на класс (положительная, отрицательная, получасовая) → меньше зависимости от ICU; цена — переходы DST перестанут проверяться в двух половинах года.
9. Четыре файла отсутствуют в `inventory/f4/tests-raw.txt` (`wish/wish/wish.state.test.ts`, `stream/stream/stream.marks.test.ts`, `stream/stream/stream.errors.test.ts`, `questionnaire/questionnaire/question.test.ts`), а многострочные `it.each` инвентарь не видит вовсе (1439 против 1549). Альтернатива: пересобрать инвентарь парсером, который склеивает многострочные объявления, и хранить его в треке → следующие фазы не пересчитывают вручную; цена — правка скрипта инвентаря и перегенерация файла.
10. `stream/student/student.policy.test.ts` и `stream/stream/stream.policy.test.ts` вместе — 59 `it`, из них 12 «без субъекта» и 4 «label правила». После масс-чистки в них останется ~40 строк матрицы, много из которых отличаются только ролью субъекта. Стоит решить, нужна ли матрица «каждая роль × каждое правило» или достаточно по одному «чужому» на правило — сейчас в разметке матрица оставлена целиком (keep), потому что роль читается по-разному (`MENTOR` в списке школы, менторство по `uuid`, организатор).
