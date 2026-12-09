# Ф5 · разметка тестов `backend/` (аудит, без правок)

Срез: 152 файла `backend/**/*.test.ts`, 865 `it`/`test` (сверено с `inventory/f5/tests-raw.txt`: 865 строк `it`/`test`, `it.each` считается один раз).
Вопрос разметки — «какая ошибка в коде модуля уронит этот `it` и только его?» (`roadmap/debt/README.md` § 3.1); нет такой ошибки — кандидат.

## 0. Как считано

- Колонки «оставить / массово / суждение» размечают каждый `it` ровно один раз: **массово** — механический признак из § 2 (маркер найден в теле `it`), **суждение** — нужен разбор по месту (§ 3), **оставить** — ветка своего кода, своя проводка, границы лимитов, отбор кандидатов Job, инвариант записи.
- Признаки-маркеры искались по телу теста: `UNAUTHORIZED`, `SERVER_INTERNAL|toThrow|VersionConflict`, `safeParse|INPUT_VALIDATION`, `expectedVersion`, «ровно N»/«имена уникальны», `expectTypeOf` (последних двух в `backend/` нет; совпадения «ровно» — про число вызовов порта, не про состав).
- `it.each` по ролям/статусам сознательно **не** в § 2, а в § 3 (проверка по месту), кроме `it.each` по `expectedVersion`.
- Якоря из «Якорей» `summary.md` помечены `якорь` и не удаляются: `group-facts.collector.test.ts` («admittedByOrganizer: %s → %s»), `stream-students.uc.test.ts` (строка `requested`), `enrollment-attempt-id.test.ts` (файл), `request-group-review.job.test.ts` («повторный прогон в тот же день…»), `session-sweep.job.test.ts`.
- `backend/*/src/infra/*.json-repo.test.ts` (16 файлов, включая 7 `backend/stream`) — вне среза (Ф3): в таблице строка с «Ф3», `it` не размечаются. Исключение по брифу — собственные `it` в `review.json-repo` и `review-campaign.json-repo` (2 + 1): они попадают в § 2 (Б-9, `VersionConflict`).

## 1. Сводка

| # | Файл | it | оставить | массово (§2) | суждение (§3) |
|---|---|---|---|---|---|
| 1 | `backend/course/src/course/uc/get-course-by-module.uc.test.ts` | 2 | 2 | 0 | 0 |
| 2 | `backend/course/src/course/uc/get-course-enrollment.uc.test.ts` | 3 | 2 | 0 | 1 |
| 3 | `backend/course/src/course/uc/get-courses-including-module.uc.test.ts` | 4 | 4 | 0 | 0 |
| 4 | `backend/course/src/course/uc/get-courses-starting-with-module.uc.test.ts` | 4 | 4 | 0 | 0 |
| 5 | `backend/course/src/course/uc/get-course.uc.test.ts` | 3 | 2 | 1 | 0 |
| 6 | `backend/course/src/course/uc/get-module-enrollment.uc.test.ts` | 2 | 2 | 0 | 0 |
| 7 | `backend/course/src/course/uc/get-module-place.uc.test.ts` | 3 | 3 | 0 | 0 |
| 8 | `backend/course/src/course/uc/get-module-prerequisite.uc.test.ts` | 4 | 3 | 0 | 1 |
| 9 | `backend/course/src/course/uc/get-same-modules.uc.test.ts` | 3 | 3 | 0 | 0 |
| 10 | `backend/course/src/course/uc/list-courses.uc.test.ts` | 3 | 2 | 0 | 1 |
| 11 | `backend/course/src/infra/course.json-repo.test.ts` | 0 | Ф3 | — | — |
| 12 | `backend/course/src/infra/lesson.json-repo.test.ts` | 0 | Ф3 | — | — |
| 13 | `backend/course/src/infra/module.json-repo.test.ts` | 0 | Ф3 | — | — |
| 14 | `backend/course/src/infra/step.json-repo.test.ts` | 0 | Ф3 | — | — |
| 15 | `backend/course/src/lesson/uc/get-lesson.uc.test.ts` | 9 | 9 | 0 | 0 |
| 16 | `backend/course/src/module/uc/get-module-snapshot.uc.test.ts` | 18 | 17 | 1 | 0 |
| 17 | `backend/course/src/module/uc/get-module.uc.test.ts` | 5 | 5 | 0 | 0 |
| 18 | `backend/course/src/module/uc/list-modules.uc.test.ts` | 6 | 6 | 0 | 0 |
| 19 | `backend/course/src/step/uc/get-snapshot-steps.uc.test.ts` | 6 | 4 | 1 | 1 |
| 20 | `backend/course/src/step/uc/get-steps-by-lessons.uc.test.ts` | 8 | 8 | 0 | 0 |
| 21 | `backend/course/src/step/uc/get-step.uc.test.ts` | 9 | 9 | 0 | 0 |
| 22 | `backend/dossier/src/dossier.module.test.ts` | 1 | 0 | 1 | 0 |
| 23 | `backend/peer-review/src/infra/review-campaign.json-repo.test.ts` | 2 | Ф3 | — | — |
| 24 | `backend/peer-review/src/infra/review.json-repo.test.ts` | 1 | Ф3 | — | — |
| 25 | `backend/peer-review/src/peer-review.module.test.ts` | 2 | 2 | 0 | 0 |
| 26 | `backend/peer-review/src/review-campaign/er/close-left-campaign.er.test.ts` | 8 | 8 | 0 | 0 |
| 27 | `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts` | 15 | 14 | 1 | 0 |
| 28 | `backend/peer-review/src/review-campaign/uc/get-campaign-recipients.uc.test.ts` | 4 | 3 | 0 | 1 |
| 29 | `backend/peer-review/src/review-campaign/uc/get-my-campaigns.uc.test.ts` | 6 | 6 | 0 | 0 |
| 30 | `backend/peer-review/src/review-campaign/uc/get-review-occasions.uc.test.ts` | 1 | 1 | 0 | 0 |
| 31 | `backend/peer-review/src/review/uc/create-review.uc.test.ts` | 7 | 7 | 0 | 0 |
| 32 | `backend/peer-review/src/review/uc/get-my-review.uc.test.ts` | 2 | 2 | 0 | 0 |
| 33 | `backend/peer-review/src/review/uc/list-my-reviews.uc.test.ts` | 4 | 4 | 0 | 0 |
| 34 | `backend/peer-review/src/review/uc/list-scope-facts.uc.test.ts` | 2 | 2 | 0 | 0 |
| 35 | `backend/peer-review/src/review/uc/list-scope-reviews.uc.test.ts` | 1 | 1 | 0 | 0 |
| 36 | `backend/questionnaire/src/infra/questionnaire.json-repo.test.ts` | 0 | Ф3 | — | — |
| 37 | `backend/questionnaire/src/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts` | 3 | 3 | 0 | 0 |
| 38 | `backend/questionnaire/src/questionnaire.module.test.ts` | 2 | 2 | 0 | 0 |
| 39 | `backend/questionnaire/src/questionnaire/uc/abandon.uc.test.ts` | 3 | 3 | 0 | 0 |
| 40 | `backend/questionnaire/src/questionnaire/uc/answer.uc.test.ts` | 12 | 8 | 2 | 2 |
| 41 | `backend/questionnaire/src/questionnaire/uc/decline-invite.uc.test.ts` | 2 | 2 | 0 | 0 |
| 42 | `backend/questionnaire/src/questionnaire/uc/get-questionnaires-by-user.filters.uc.test.ts` | 1 | 1 | 0 | 0 |
| 43 | `backend/questionnaire/src/questionnaire/uc/get-questionnaires-by-user.uc.test.ts` | 3 | 2 | 1 | 0 |
| 44 | `backend/questionnaire/src/questionnaire/uc/get-questionnaire.uc.test.ts` | 2 | 2 | 0 | 0 |
| 45 | `backend/questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts` | 7 | 5 | 2 | 0 |
| 46 | `backend/questionnaire/src/questionnaire/uc/go-back.uc.test.ts` | 6 | 3 | 2 | 1 |
| 47 | `backend/questionnaire/src/questionnaire/uc/keep-answer.uc.test.ts` | 6 | 3 | 2 | 1 |
| 48 | `backend/questionnaire/src/questionnaire/uc/send-likert-invite.uc.test.ts` | 1 | 1 | 0 | 0 |
| 49 | `backend/questionnaire/src/questionnaire/uc/skip-clarification.uc.test.ts` | 6 | 3 | 2 | 1 |
| 50 | `backend/questionnaire/src/questionnaire/uc/start-by-invite.uc.test.ts` | 3 | 3 | 0 | 0 |
| 51 | `backend/questionnaire/src/questionnaire/uc/start-questionnaire.uc.test.ts` | 4 | 4 | 0 | 0 |
| 52 | `backend/stream/src/deterministic-id.test.ts` | 2 | 2 | 0 | 0 |
| 53 | `backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts` | 2 | 2 | 0 | 0 |
| 54 | `backend/stream/src/enrollment-attempt/uc/get-enrollment-attempts.uc.test.ts` | 6 | 6 | 0 | 0 |
| 55 | `backend/stream/src/group-participant/group-facts.collector.test.ts` | 9 | 8 | 0 | 1 |
| 56 | `backend/stream/src/group-participant/group-facts.wiring.test.ts` | 1 | 0 | 0 | 1 |
| 57 | `backend/stream/src/group-participant/group-participant-id.test.ts` | 4 | 4 | 0 | 0 |
| 58 | `backend/stream/src/group-participant/uc/accept-group-join.uc.test.ts` | 7 | 6 | 1 | 0 |
| 59 | `backend/stream/src/group-participant/uc/accept-outsider-leave.uc.test.ts` | 4 | 2 | 1 | 1 |
| 60 | `backend/stream/src/group-participant/uc/approve-join-request.uc.test.ts` | 6 | 4 | 1 | 1 |
| 61 | `backend/stream/src/group-participant/uc/decline-join-request.uc.test.ts` | 6 | 4 | 1 | 1 |
| 62 | `backend/stream/src/group-participant/uc/exclude-outsider.uc.test.ts` | 9 | 7 | 1 | 1 |
| 63 | `backend/stream/src/group-participant/uc/get-group-invite.uc.test.ts` | 8 | 7 | 1 | 0 |
| 64 | `backend/stream/src/group-participant/uc/get-group-join-request.uc.test.ts` | 7 | 4 | 1 | 2 |
| 65 | `backend/stream/src/group-participant/uc/list-group-outsiders.uc.test.ts` | 6 | 5 | 1 | 0 |
| 66 | `backend/stream/src/group-participant/uc/list-group-reactions.uc.test.ts` | 4 | 1 | 1 | 2 |
| 67 | `backend/stream/src/group-participant/uc/list-school-organizers.uc.test.ts` | 3 | 2 | 1 | 0 |
| 68 | `backend/stream/src/group-participant/uc/request-group-join.uc.test.ts` | 7 | 6 | 1 | 0 |
| 69 | `backend/stream/src/group-review/group-review-id.test.ts` | 4 | 4 | 0 | 0 |
| 70 | `backend/stream/src/group-review/job/request-group-review.job.test.ts` | 7 | 7 | 0 | 0 |
| 71 | `backend/stream/src/group-setup/job/check-student-group.job.test.ts` | 4 | 3 | 1 | 0 |
| 72 | `backend/stream/src/infra/enrollment-attempt.json-repo.test.ts` | 0 | Ф3 | — | — |
| 73 | `backend/stream/src/infra/group-participant.json-repo.test.ts` | 0 | Ф3 | — | — |
| 74 | `backend/stream/src/infra/group-review.json-repo.test.ts` | 0 | Ф3 | — | — |
| 75 | `backend/stream/src/infra/group-setup.json-repo.test.ts` | 0 | Ф3 | — | — |
| 76 | `backend/stream/src/infra/stream.json-repo.test.ts` | 0 | Ф3 | — | — |
| 77 | `backend/stream/src/infra/stream-numerator.json-repo.test.ts` | 0 | Ф3 | — | — |
| 78 | `backend/stream/src/infra/student.json-repo.test.ts` | 0 | Ф3 | — | — |
| 79 | `backend/stream/src/stream/er/create-stream-topic.er.test.ts` | 5 | 3 | 0 | 2 |
| 80 | `backend/stream/src/stream/er/mark-stream-topic-finished.er.test.ts` | 6 | 5 | 0 | 1 |
| 81 | `backend/stream/src/stream/job/announce-topic-removals.job.test.ts` | 4 | 4 | 0 | 0 |
| 82 | `backend/stream/src/stream/job/remove-stream-topics.job.test.ts` | 7 | 6 | 0 | 1 |
| 83 | `backend/stream/src/stream-numerator/stream-numerator-id.test.ts` | 4 | 4 | 0 | 0 |
| 84 | `backend/stream/src/stream-numerator/uc/get-next-stream-number.uc.test.ts` | 4 | 4 | 0 | 0 |
| 85 | `backend/stream/src/stream/uc/create-stream.uc.test.ts` | 12 | 8 | 2 | 2 |
| 86 | `backend/stream/src/stream/uc/edit-stream.uc.test.ts` | 31 | 13 | 4 | 14 |
| 87 | `backend/stream/src/stream/uc/get-stream-enrollment-key.uc.test.ts` | 8 | 4 | 1 | 3 |
| 88 | `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts` | 14 | 9 | 0 | 5 |
| 89 | `backend/stream/src/stream/uc/get-stream-lesson-steps.uc.test.ts` | 13 | 10 | 0 | 3 |
| 90 | `backend/stream/src/stream/uc/get-stream-progress.uc.test.ts` | 9 | 6 | 1 | 2 |
| 91 | `backend/stream/src/stream/uc/get-stream-step.uc.test.ts` | 14 | 11 | 0 | 3 |
| 92 | `backend/stream/src/stream/uc/list-abandonment-recipients.uc.test.ts` | 3 | 2 | 1 | 0 |
| 93 | `backend/stream/src/stream/uc/list-course-mentors.uc.test.ts` | 4 | 2 | 2 | 0 |
| 94 | `backend/stream/src/stream/uc/list-stream-group-exclusions.uc.test.ts` | 3 | 2 | 1 | 0 |
| 95 | `backend/stream/src/stream/uc/list-stream-group-recipients.uc.test.ts` | 3 | 2 | 1 | 0 |
| 96 | `backend/stream/src/stream/uc/list-stream-mentors.uc.test.ts` | 3 | 2 | 1 | 0 |
| 97 | `backend/stream/src/stream/uc/list-stream-topic-places.uc.test.ts` | 4 | 3 | 1 | 0 |
| 98 | `backend/stream/src/stream/uc/list-topic-warning-recipients.uc.test.ts` | 3 | 2 | 1 | 0 |
| 99 | `backend/stream/src/stream/uc/manage-stream.uc.test.ts` | 10 | 10 | 0 | 0 |
| 100 | `backend/stream/src/stream/uc/preview-stream-content-sync.uc.test.ts` | 8 | 4 | 0 | 4 |
| 101 | `backend/stream/src/stream/uc/read-stream.uc.test.ts` | 16 | 13 | 0 | 3 |
| 102 | `backend/stream/src/stream/uc/stream-students.uc.test.ts` | 10 | 9 | 0 | 1 |
| 103 | `backend/stream/src/stream/uc/sync-stream-content.uc.test.ts` | 20 | 9 | 5 | 6 |
| 104 | `backend/stream/src/student/job/inactivity-sweep.job.test.ts` | 10 | 9 | 0 | 1 |
| 105 | `backend/stream/src/student/job/session-sweep.job.test.ts` | 2 | 2 | 0 | 0 |
| 106 | `backend/stream/src/student/uc/accept-group-leave.uc.test.ts` | 6 | 5 | 1 | 0 |
| 107 | `backend/stream/src/student/uc/approve-enrollment-request.uc.test.ts` | 11 | 10 | 0 | 1 |
| 108 | `backend/stream/src/student/uc/complete-step.uc.test.ts` | 10 | 9 | 0 | 1 |
| 109 | `backend/stream/src/student/uc/complete-student.uc.test.ts` | 8 | 6 | 1 | 1 |
| 110 | `backend/stream/src/student/uc/continue-session.uc.test.ts` | 5 | 5 | 0 | 0 |
| 111 | `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts` | 11 | 9 | 0 | 2 |
| 112 | `backend/stream/src/student/uc/dismiss-alumni.uc.test.ts` | 8 | 7 | 0 | 1 |
| 113 | `backend/stream/src/student/uc/drop-student.uc.test.ts` | 3 | 2 | 0 | 1 |
| 114 | `backend/stream/src/student/uc/end-session.uc.test.ts` | 5 | 5 | 0 | 0 |
| 115 | `backend/stream/src/student/uc/enroll-student.uc.test.ts` | 34 | 33 | 0 | 1 |
| 116 | `backend/stream/src/student/uc/get-student-history.uc.test.ts` | 5 | 4 | 0 | 1 |
| 117 | `backend/stream/src/student/uc/get-student-inactivity.uc.test.ts` | 5 | 5 | 0 | 0 |
| 118 | `backend/stream/src/student/uc/get-student-in-stream.uc.test.ts` | 4 | 4 | 0 | 0 |
| 119 | `backend/stream/src/student/uc/get-student-progress.uc.test.ts` | 9 | 9 | 0 | 0 |
| 120 | `backend/stream/src/student/uc/keep-alumni.uc.test.ts` | 7 | 6 | 0 | 1 |
| 121 | `backend/stream/src/student/uc/list-alumni-review.uc.test.ts` | 8 | 7 | 0 | 1 |
| 122 | `backend/stream/src/student/uc/list-enrollment-requests.uc.test.ts` | 3 | 2 | 0 | 1 |
| 123 | `backend/stream/src/student/uc/list-group-exclusions.uc.test.ts` | 8 | 7 | 1 | 0 |
| 124 | `backend/stream/src/student/uc/list-own-students.uc.test.ts` | 6 | 6 | 0 | 0 |
| 125 | `backend/stream/src/student/uc/mark-abandoned.uc.test.ts` | 5 | 3 | 1 | 1 |
| 126 | `backend/stream/src/student/uc/reinstate-student.uc.test.ts` | 14 | 11 | 0 | 3 |
| 127 | `backend/stream/src/student/uc/return-session.uc.test.ts` | 8 | 8 | 0 | 0 |
| 128 | `backend/stream/src/student/uc/set-next-preference.uc.test.ts` | 11 | 8 | 0 | 3 |
| 129 | `backend/stream/src/student/uc/start-session.uc.test.ts` | 7 | 7 | 0 | 0 |
| 130 | `backend/stream/src/topics/stream-topics.slot.test.ts` | 3 | 2 | 1 | 0 |
| 131 | `backend/user/src/infra/user.json-repo.test.ts` | 0 | Ф3 | — | — |
| 132 | `backend/user/src/user.module.test.ts` | 3 | 3 | 0 | 0 |
| 133 | `backend/user/src/user/uc/add-role-to-user.uc.test.ts` | 5 | 5 | 0 | 0 |
| 134 | `backend/user/src/user/uc/get-user-by-telegram-id.uc.test.ts` | 2 | 2 | 0 | 0 |
| 135 | `backend/user/src/user/uc/get-users-by-ids.uc.test.ts` | 5 | 4 | 1 | 0 |
| 136 | `backend/user/src/user/uc/get-user.uc.test.ts` | 2 | 2 | 0 | 0 |
| 137 | `backend/user/src/user/uc/join-community.uc.test.ts` | 6 | 4 | 2 | 0 |
| 138 | `backend/user/src/user/uc/leave-community.uc.test.ts` | 6 | 4 | 2 | 0 |
| 139 | `backend/user/src/user/uc/list-users.uc.test.ts` | 2 | 2 | 0 | 0 |
| 140 | `backend/user/src/user/uc/register-guest.uc.test.ts` | 4 | 4 | 0 | 0 |
| 141 | `backend/user/src/user/uc/remove-role-from-user.uc.test.ts` | 5 | 5 | 0 | 0 |
| 142 | `backend/wish/src/infra/wish.json-repo.test.ts` | 0 | Ф3 | — | — |
| 143 | `backend/wish/src/wish/er/abandon-wish.er.test.ts` | 7 | 7 | 0 | 0 |
| 144 | `backend/wish/src/wish/er/confirm-wish.er.test.ts` | 8 | 8 | 0 | 0 |
| 145 | `backend/wish/src/wish/er/fulfill-wish.er.test.ts` | 12 | 9 | 2 | 1 |
| 146 | `backend/wish/src/wish/er/invite-wishers.er.test.ts` | 15 | 11 | 3 | 1 |
| 147 | `backend/wish/src/wish/er/wish-from-next-choice.er.test.ts` | 8 | 7 | 1 | 0 |
| 148 | `backend/wish/src/wish.module.test.ts` | 1 | 1 | 0 | 0 |
| 149 | `backend/wish/src/wish/uc/cancel-wish.uc.test.ts` | 6 | 4 | 1 | 1 |
| 150 | `backend/wish/src/wish/uc/create-course-wish.uc.test.ts` | 9 | 5 | 3 | 1 |
| 151 | `backend/wish/src/wish/uc/create-module-wish.uc.test.ts` | 7 | 4 | 2 | 1 |
| 152 | `backend/wish/src/wish/uc/list-user-wishes.uc.test.ts` | 3 | 2 | 1 | 0 |
| — | **Итого: 152 файла** | **865** | **695** | **72** | **95** |

Строки «Ф3» — 16 файлов инфраструктуры (13 без собственных `it`, 3 с `it`); их 3 `it` в сумму колонок не входят: 695 + 72 + 95 + 3 = 865.
## 2. Массовые кандидаты — по признаку

Каждый признак — «проверка поведения платформы/объявления, а не кода модуля». Удаляется в шаге массового прохода; тест объявления заменяют `tsc`, `arch:check` и снимок `docs/state` (TST-09).

### Б-9 · `UNAUTHORIZED` (гость / не-system / без субъекта) — 37

- `course/src/step/uc/get-snapshot-steps.uc.test.ts:89` — «it.each (таблица случаев)»
- `questionnaire/src/questionnaire/uc/answer.uc.test.ts:192` — «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/get-questionnaires-by-user.uc.test.ts:60` — «гость — UNAUTHORIZED»
- `questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts:87` — «гость — UNAUTHORIZED»
- `questionnaire/src/questionnaire/uc/go-back.uc.test.ts:98` — «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/keep-answer.uc.test.ts:115` — «гость — UNAUTHORIZED, ничего не записано»
- `questionnaire/src/questionnaire/uc/skip-clarification.uc.test.ts:133` — «гость — UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/accept-group-join.uc.test.ts:136` — «не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/accept-outsider-leave.uc.test.ts:75` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/approve-join-request.uc.test.ts:110` — «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/decline-join-request.uc.test.ts:106` — «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/exclude-outsider.uc.test.ts:144` — «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/get-group-invite.uc.test.ts:101` — «вызывающий — гость: UNAUTHORIZED, ссылки нет»
- `stream/src/group-participant/uc/get-group-join-request.uc.test.ts:109` — «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/list-group-outsiders.uc.test.ts:100` — «вызывающий — гость: UNAUTHORIZED, ничего не записано»
- `stream/src/group-participant/uc/list-group-reactions.uc.test.ts:117` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/list-school-organizers.uc.test.ts:46` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/group-participant/uc/request-group-join.uc.test.ts:147` — «не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано»
- `stream/src/stream/uc/edit-stream.uc.test.ts:66` — «гость не допущен (callers: user) — UNAUTHORIZED»
- `stream/src/stream/uc/get-stream-enrollment-key.uc.test.ts:69` — «гость не допущен (callers: user) — UNAUTHORIZED»
- `stream/src/stream/uc/get-stream-progress.uc.test.ts:87` — «вызывающий system не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-abandonment-recipients.uc.test.ts:54` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-course-mentors.uc.test.ts:115` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-group-exclusions.uc.test.ts:67` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-group-recipients.uc.test.ts:56` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-mentors.uc.test.ts:43` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-stream-topic-places.uc.test.ts:59` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/list-topic-warning-recipients.uc.test.ts:62` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:256` — «анонимный вызывающий — UNAUTHORIZED»
- `stream/src/student/uc/accept-group-leave.uc.test.ts:76` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `stream/src/student/uc/list-group-exclusions.uc.test.ts:132` — «не-system вызывающий не допущен — UNAUTHORIZED»
- `user/src/user/uc/join-community.uc.test.ts:86` — «it.each (таблица случаев)»
- `user/src/user/uc/leave-community.uc.test.ts:84` — «it.each (таблица случаев)»
- `wish/src/wish/uc/cancel-wish.uc.test.ts:129` — «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/create-course-wish.uc.test.ts:261` — «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/create-module-wish.uc.test.ts:167` — «вызывающий guest — UNAUTHORIZED, ничего не записано»
- `wish/src/wish/uc/list-user-wishes.uc.test.ts:60` — «вызывающий guest — UNAUTHORIZED»

### Б-9 · сбой порта, исключение, версия репозитория (`SERVER_INTERNAL`, `toThrow`, `VersionConflict`) — 16 в срезе + 2 строки файлов Ф3

- `course/src/course/uc/get-course.uc.test.ts:50` — «сбой репозитория — SERVER_INTERNAL, а не COURSE_NOT_FOUND»
- `course/src/module/uc/get-module-snapshot.uc.test.ts:271` — «сбой репозитория модулей — SERVER_INTERNAL, а не MODULE_NOT_FOUND»
- `peer-review/src/infra/review-campaign.json-repo.test.ts:169` — «дубль ключа с другим uuid — VersionConflict, файл не изменён» *(файл Ф3)*
- `peer-review/src/infra/review.json-repo.test.ts:222` — «дубль пары с другим uuid — VersionConflict, файл не изменён» *(файл Ф3)*
- `peer-review/src/review-campaign/er/create-student-campaign.er.test.ts:298` — «отказ UC состава потока — отказ реакции, ничего не записано»
- `stream/src/stream/uc/create-stream.uc.test.ts:207` — «конфликт версии нумератора: VERSION_CONFLICT, поток не записан, события нет»
- `stream/src/stream/uc/list-course-mentors.uc.test.ts:101` — «ошибка фасада курсов — ответ UC»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:311` — «it('сбой записи второго студента: поток со старым снимком; п»
- `stream/src/topics/stream-topics.slot.test.ts:38` — «повторная привязка — исключение: дефект сборки, а не рабочий случай»
- `wish/src/wish/er/fulfill-wish.er.test.ts:271` — «отказ вызова → ошибка, ничего не записано, лог и запись в oplog»
- `wish/src/wish/er/fulfill-wish.er.test.ts:286` — «сбой вызова (исключение) → SERVER_INTERNAL, ничего не записано»
- `wish/src/wish/er/invite-wishers.er.test.ts:308` — «отказ курсов → ошибка, ничего не опубликовано, лог и запись в oplog»
- `wish/src/wish/er/invite-wishers.er.test.ts:331` — «сбой потоков (исключение) → SERVER_INTERNAL, ничего не опубликовано»
- `wish/src/wish/er/invite-wishers.er.test.ts:342` — «отказ пользователей → ошибка, ничего не опубликовано»
- `wish/src/wish/er/wish-from-next-choice.er.test.ts:190` — «it.each: wants_next · wants_repeat»
- `wish/src/wish/uc/create-course-wish.uc.test.ts:163` — «сбой анкеты — ошибка фасада как ответ UC, желание не записано»
- `wish/src/wish/uc/create-course-wish.uc.test.ts:245` — «сбой фасада курсов — ошибка как есть, ничего не записано»
- `wish/src/wish/uc/create-module-wish.uc.test.ts:156` — «сбой фасада курсов — ошибка как есть, ничего не записано»

### Б-9 · `expectedVersion` (три случая версии) — 6

- `stream/src/stream/uc/edit-stream.uc.test.ts:489` — «expectedVersion не совпадает — VERSION_CONFLICT, ничего не записано»
- `stream/src/stream/uc/edit-stream.uc.test.ts:503` — «expectedVersion совпадает — правка применена, версия растёт»
- `stream/src/stream/uc/edit-stream.uc.test.ts:514` — «expectedVersion не передан — сверки нет»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:208` — «expectedVersion не совпадает — VERSION_CONFLICT, ничего не записано»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:223` — «expectedVersion совпадает — применяется»
- `stream/src/stream/uc/sync-stream-content.uc.test.ts:229` — «expectedVersion не передан — сверки нет»

### Б-8 · схема: `safeParse`/`INPUT_VALIDATION` на платформенных полях и своих `picklist` — 10

- `questionnaire/src/questionnaire/uc/answer.uc.test.ts:166` — «it.each (таблица случаев)»
- `questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts:63` — «выход проходит схему выхода Def»
- `questionnaire/src/questionnaire/uc/go-back.uc.test.ts:79` — «it.each (таблица случаев)»
- `questionnaire/src/questionnaire/uc/keep-answer.uc.test.ts:96` — «it.each (таблица случаев)»
- `questionnaire/src/questionnaire/uc/skip-clarification.uc.test.ts:114` — «it.each (таблица случаев)»
- `stream/src/stream/uc/create-stream.uc.test.ts:104` — «пустое enrollmentKey — INPUT_VALIDATION: слово не «слова нет»»
- `stream/src/student/uc/complete-student.uc.test.ts:121` — «исход abandoned не принимается — INPUT_VALIDATION»
- `stream/src/student/uc/mark-abandoned.uc.test.ts:62` — «причина voluntary не принимается — INPUT_VALIDATION»
- `user/src/user/uc/join-community.uc.test.ts:72` — «ключ вне списка — INPUT_VALIDATION, роль не выдана»
- `user/src/user/uc/leave-community.uc.test.ts:70` — «ключ вне списка — INPUT_VALIDATION, роли не тронуты»

### Б-7 / Б-9 · объявление и фолбэк — 3

- `stream/src/group-setup/job/check-student-group.job.test.ts:84` — «порт не привязан (сборка без бота) / мессенджер недоступен → прогон пуст» — фолбэк слота (Б-9)
- `user/src/user/uc/get-users-by-ids.uc.test.ts:63` — «система / гость — отвечает без пользователя-актора» — держит `callers` (Б-7)
- `dossier/src/dossier.module.test.ts:10` — «состав: UC, ER и Job нет» — тест объявления модуля (Б-7): модуль пуст, то же держат `tsc` и `arch:check`

**Итого массово: 72** = 37 + 16 + 6 + 10 + 3; ещё 2 строки — в файлах Ф3 (в колонку «массово» не входят). Не найдено в `backend/`: Б-11 (`label`/`kind`/`schedule` против литерала), Б-7 «ровно N»/«имена уникальны» (совпадения «ровно» — про число вызовов порта), Б-17 (`expectTypeOf`), Б-15-некрологи (`not.toHaveProperty` здесь — «ключа нет в записи», а не переезд).

## 3. Суждение — по файлам

Только `it` с признаком или сомнением — 95 из 865 (в таблице 89 строк: две строки `edit-stream.uc.test.ts` перечисляют по четыре `it` из `describe.each('active'|'completed')`); остальные — «оставить» из § 1. Пути — от `backend/`. «Решение» — что делает автор в шаге правок: удалить / слить (оставить одну строку правила) / переписать / оставить.

### `course`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `course/uc/get-course-enrollment.uc.test.ts:49` | «схема выхода: enrollable: true без startModuleId — отказ» | Б-8, но `refine` свой | оставить | своя логика схемы выхода остаётся (Б-8: «своя логика `refine`/`transform`»); держит только этот `it` |
| `course/uc/get-module-prerequisite.uc.test.ts:73` | «схема выхода: previous-not-passed без title — отказ» | Б-8, но `refine` свой | оставить | то же |
| `course/uc/list-courses.uc.test.ts:54` | `it.each` 4 строки «фильтры уходят в репозиторий как есть» | Б-6 (строка таблицы = `it`) | слить в 1 | класс входа один — набор полей фильтра; ошибка «поле потерялось» одна |
| `step/uc/get-snapshot-steps.uc.test.ts:74` | «пустой вход — пустой список, репозиторий не спрашивается» | Б-12 | удалить | без раннего возврата поведение то же, значит ни одна мутация не падает; вызов порта держит `it:79` |

### `peer-review`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `review-campaign/uc/get-campaign-recipients.uc.test.ts:85` | `it.each`: «адресуемый соученик» / «посторонний» — `ACCESS_DENIED` политики | Б-1 (матрица ролей) | слить в 1 | `peer-review` Policy окна; оставить одну строку — отказ приходит от `isWindowAuthor`, а не от UC |

### `questionnaire`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `uc/answer.uc.test.ts:121` | «анкета не в работе — `QUESTIONNAIRE_NOT_IN_PROGRESS`» | Б-1 (правило Ar) — **известный долг Ф4** | оставить | это уже **одна** проводка правила: `questionnaire.ar.test.ts:327` «из invited — `QUESTIONNAIRE_NOT_IN_PROGRESS`». Долг Ф4 («`NOT_IN_PROGRESS` в `answer`/`go-back`/`skip-clarification`/`keep-answer`») закрыт: у `go-back`/`keep-answer`/`skip-clarification` свои ошибки правил (`NO_PREVIOUS_QUESTION`, `NO_ANSWER_TO_KEEP`, `CLARIFICATION_NOT_PENDING`) — по одной на правило |
| `uc/answer.uc.test.ts:180` | `it.each`: «чужой человек» / «администратор» — `ACCESS_DENIED` | Б-1 (матрица ролей) | слить в 1 | `questionnaire.policy.test.ts:42,49` держит обе строки `isRespondent` |
| `uc/go-back.uc.test.ts:90` | то же (`чужой` / `админ` → `ACCESS_DENIED`) | Б-1 | слить в 1 | там же |
| `uc/keep-answer.uc.test.ts:107` | то же | Б-1 | слить в 1 | там же |
| `uc/skip-clarification.uc.test.ts:125` | то же | Б-1 | слить в 1 | там же |

### `stream` · `group-participant`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `group-participant/group-facts.collector.test.ts:127` | `it.each`: запись участника / одобрил организатор / одобрено по основанию / отклонена | ветки своего сборщика; **якорь** | оставить | `summary.md` «Якоря»: строку «заявка одобрена по основанию…» Ф5 не удаляет (ссылаются `group-admission.dcs`, `group-outsiders.dqs`) |
| `group-participant/group-facts.wiring.test.ts:130` | `test.each(CASES)` — таблица проводок коллектора | проводка (некрологом не является) | оставить | одна строка таблицы = один UC, чей ответ коллектор читает; класс входа у строк разный |
| `group-participant/uc/accept-outsider-leave.uc.test.ts:39` | `it.each`: «в списке» / «исключён» — одна ветка входа в обход | Б-6 | слить в 1 | два состояния одной ветки (`outsider: LISTED/EXCLUDED`) |
| `group-participant/uc/approve-join-request.uc.test.ts:82` | `it.each`: «уже одобрена» / «отклонена» → `GROUP_PARTICIPANT_REQUEST_NOT_PENDING` | Б-6/Б-21 | слить в 1 | одно правило «заявка не ждёт решения» |
| `group-participant/uc/decline-join-request.uc.test.ts:78` | то же | Б-6/Б-21 | слить в 1 | там же |
| `group-participant/uc/exclude-outsider.uc.test.ts:80` | `it.each`: «входа нет» / «уже исключён» → `GROUP_PARTICIPANT_NOT_OUTSIDER` | Б-6 | слить в 1 | одно правило |
| `group-participant/uc/get-group-join-request.uc.test.ts:44` | `it.each` 4 статуса заявки → `pending/approved/declined` | своя логика выхода | оставить | маппинг состояния в вид ответа — не правило и не роль |
| `group-participant/uc/get-group-join-request.uc.test.ts:81` | `it.each`: «участника нет» / «нет заявки» → `GROUP_PARTICIPANT_NOT_FOUND` | Б-6 | слить в 1 | одна ошибка, два состояния |
| `group-participant/uc/list-group-reactions.uc.test.ts:97` | `it.each(hit)` — цели из состояния участника | ветки отбора | оставить | разные входы одного преобразования (сообщество / человек) |
| `group-participant/uc/list-group-reactions.uc.test.ts:107` | `it.each(miss)` — «… — пусто» | Б-6 | слить в 1 | «нет цели — пусто»: одна ветка |

### `stream` · `stream/er`, `stream/job`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `stream/er/create-stream-topic.er.test.ts:38` | `it.each`: тема уже привязана / тему удалили / поток завершён → «порт не зовётся» | ветки стража ER | оставить | три разных условия, каждое — своя мутация |
| `stream/er/create-stream-topic.er.test.ts:58` | `it.each(['rejected','unavailable'])` — исход отказа порта тем | Б-6 | слить в 1 | исходы одного обработчика (`rejected` / `unavailable` различает слот, код один) |
| `stream/er/mark-stream-topic-finished.er.test.ts:71` | то же | Б-6 | слить в 1 | там же |
| `stream/job/remove-stream-topics.job.test.ts:115` | то же | Б-6 | слить в 1 | там же |

### `stream` · `stream/uc`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `create-stream.uc.test.ts:83` | «необязательные поля копируются, место и `enrollmentKey` сохраняются» | Б-1 (создание Ar) | удалить | `stream.ar.test.ts:44` «поля input, в том числе необязательные» |
| `create-stream.uc.test.ts:98` | «без `enrollmentKey` ключа в записи нет» | Б-1 | удалить | то же (`null`/отсутствие у Ar) |
| `edit-stream.uc.test.ts:45` | `it.each` 3 роли правят | Б-1 (`StreamPolicy.canEdit`) | удалить | `stream.policy.test.ts:105–127` — весь набор ролей |
| `edit-stream.uc.test.ts:56` | `it.each`: чужой ментор / студент → `ACCESS_DENIED` | Б-1 | слить в 1 | единственный denied в UC остаётся один |
| `edit-stream.uc.test.ts:96` | `it.each`: организатор / админ на потоке чужой школы | своя логика UC (школа) | слить в 1 | проверка «чужой поток — не найден» — одна ветка, не роль |
| `edit-stream.uc.test.ts:204` | `it.each` 6 полей: «`null` очищает %s» | Б-6 | слить в 1 | один обработчик поля, класс входа один (`null`); ветки `edit` — `stream.ar.test.ts:504,528` |
| `edit-stream.uc.test.ts:317,340,360,373` | `describe.each('active','completed')` — тексты правятся / форма шлёт всё / новый старт `STREAM_ENROLLMENT_FIELDS_LOCKED` / название вместе с новым стартом | Б-1 (инвариант «статус × поле») | удалить 3, оставить 1 (`:360` — одна ошибка правила) | `stream.ar.test.ts:602–728` — владелец инварианта |
| `edit-stream.uc.test.ts:391,405,416,424` | «новое слово записано» / «очистка слова» / «`enrollmentKeyChangedAt` = момент правки» / «слово вместе с новым стартом» | Б-1 | удалить 3, оставить 1 (`:416` — «`now` доходит до агрегата») | `stream.ar.test.ts:542–571` (момент смены слова), `:614–678` (слово в `active`) |
| `edit-stream.uc.test.ts:441` | `it.each`: «новое слово» / «очистка» → `STREAM_ENROLLMENT_KEY_CLOSED` | Б-1 | удалить | `stream.ar.test.ts:679` |
| `edit-stream.uc.test.ts:466` | `it.each` 5 полей → `STREAM_ARCHIVED_READONLY` | Б-1 (матрица статусов) | удалить | `stream.ar.test.ts:692–728` |
| `get-stream-enrollment-key.uc.test.ts:32` | `it.each` 3 роли видят слово | Б-1 | слить в 1 | право читать слово — Policy (`canReadContent`/`canEdit`) |
| `get-stream-enrollment-key.uc.test.ts:59` | `it.each`: чужой ментор / студент → `ACCESS_DENIED` | Б-1 | слить в 1 | то же |
| `get-stream-enrollment-key.uc.test.ts:85` | `it.each`: организатор / админ на потоке чужой школы → `STREAM_NOT_FOUND` | своя логика UC (школа) | слить в 1 | одна ветка |
| `get-stream.flags.uc.test.ts:87` | `it.each(ROWS)`: статус → `acceptsEntry` / `isEnrolling` | Б-1 (вопрос Ar) | удалить | признаки считает `StreamAr` (`acceptsEntry`, `isOngoing`), `stream.ar.test.ts` |
| `get-stream.flags.uc.test.ts:141` | `it.each` 4 роли «оба false» в идущем потоке | Б-1 | слить в 1 | права — `stream.policy.test.ts:67–89` |
| `get-stream.flags.uc.test.ts:157` | `it.each<Status>(3)` | Б-1 (статусы) | удалить | то же |
| `get-stream.flags.uc.test.ts:196` | `it.each(STATUSES)` | Б-1 (статусы) | удалить | то же |
| `get-stream.flags.uc.test.ts:213` | `it.each` 3 роли «не вправе» | Б-1 | слить в 1 | то же |
| `get-stream-lesson-steps.uc.test.ts:86` | `it.each` 3 статуса записи — описания шагов | Б-1 (`canReadContent`) | оставить 1 | `stream.policy.test.ts:135–155` — владелец; в UC остаётся одна проводка |
| `get-stream-lesson-steps.uc.test.ts:122` | `it.each`: ментор / админ видят | Б-1 | слить в 1 | там же |
| `get-stream-lesson-steps.uc.test.ts:134` | `it.each`: `requested` / `declined` → `ACCESS_DENIED` | Б-1 | оставить 1 | `stream.policy.test.ts:144` «заявка в этот поток — denied» |
| `get-stream-progress.uc.test.ts:77` | `it.each`: гость / студент / ментор видят — «список публичен» | Б-7 (`callers`) | удалить | «открыт всем» объявлено в Def; держат `tsc` и `arch:check` |
| `get-stream-progress.uc.test.ts:190` | `it.each([2,5,8])` — счёт вызовов порта на N студентов | защита от N+1 | слить в 1 | свойство «один `findByStream`» не зависит от числа студентов |
| `get-stream-step.uc.test.ts:86` | `it.each`: ментор / админ видят шаг | Б-1 | слить в 1 | `stream.policy.test.ts:213` (`canReadStep`) |
| `get-stream-step.uc.test.ts:158` | `it.each` 3 статуса (ушедший/выпускник/не-выпускник) | Б-1 | удалить | то же |
| `get-stream-step.uc.test.ts:167` | `it.each`: ментор / админ видят не выданный шаг | Б-1 | слить в 1 | то же |
| `preview-stream-content-sync.uc.test.ts:70` | «набор: план `replace` без студентов» | Б-1 (ветка DCS) | удалить | `stream-content-sync.dcs.test.ts:169` (строка 6) |
| `preview-stream-content-sync.uc.test.ts:79` | «завершённый поток — блокер `CONTENT_NOT_SYNCABLE` в плане» | Б-1 | удалить | `stream-content-sync.dcs.test.ts:244` (строка 18) |
| `preview-stream-content-sync.uc.test.ts:89` | «удалён текущий шаг — блокер в плане» | Б-1 | удалить | `stream-content-sync.dcs.test.ts:290` (строка 20) |
| `preview-stream-content-sync.uc.test.ts:99` | «админ видит предпросмотр» | Б-1 | удалить | остаётся `:103` «чужой ментор — `ACCESS_DENIED`» |
| `read-stream.uc.test.ts:77` | `it.each` 5 ролей → `canManage` | Б-1 (`StreamPolicy.canManage`) | удалить | `stream.policy.test.ts:67–89` |
| `read-stream.uc.test.ts:107` | `it.each` 3 роли видят вид | Б-1 | слить в 1 | `stream.policy.test.ts:105–127` |
| `read-stream.uc.test.ts:244` | `it.each(filterCases)` — фильтр списка | своя проводка фильтра | оставить | класс входа у строк разный (`status`, `mentorId`, …), ловится разными мутациями |
| `stream-students.uc.test.ts:69` | `it.each(noFirstStep)`: «студент в стенде» / «студентов нет» | Б-6 | слить в 1 | одна ветка «первого шага нет»; `stream-launch.dcs.test.ts:81` |
| `sync-stream-content.uc.test.ts:109` | «лишний подтверждённый студент — не отказ» | Б-1 | удалить | `stream-content-sync.dcs.test.ts:346` |
| `sync-stream-content.uc.test.ts:129` | `it.each('completed','archived')` → `CONTENT_NOT_SYNCABLE` | Б-1 | оставить 1 | `stream-content-sync.dcs.test.ts:244`; в UC — одна проводка |
| `sync-stream-content.uc.test.ts:168` | «подтверждён не каждый затронутый» → `STREAM_SYNC_NEEDS_CONFIRMATION` | Б-1 | удалить | `stream-content-sync.dcs.test.ts:353` |
| `sync-stream-content.uc.test.ts:237` | `it.each` 2 роли видят | Б-1 | слить в 1 | `stream.policy.test.ts:67–89` |
| `sync-stream-content.uc.test.ts:244` | `it.each` 2 роли → `ACCESS_DENIED` | Б-1 | оставить 1 | то же |
| `sync-stream-content.uc.test.ts:294` | «повтор после успеха: `credited` пуст, поток не записан» | Б-1 | удалить | `stream-content-sync.dcs.test.ts:260` (строка 19) |

### `stream` · `student`, `group-setup`, `topics`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `student/job/inactivity-sweep.job.test.ts:70` | `it.each('requested','declined')` — запись не обходится | отбор кандидатов Job (не кандидат) | слить в 1 | одна ветка отбора; 30 дней проверяются один раз |
| `student/uc/approve-enrollment-request.uc.test.ts:113` | `it.each` 3 роли → `ACCESS_DENIED` | Б-1 (`StudentPolicy`) | слить в 1 | `student.policy.test.ts:58–83` (решение по заявке: ментор / админ / чужой / сам студент) |
| `student/uc/complete-step.uc.test.ts:122` | `it.each` 4 статуса → `STUDENT_STUDY_CLOSED` | Б-1 (переход Ar) | оставить 1 | `student.ar.test.ts` — владелец; в UC одна проводка |
| `student/uc/complete-student.uc.test.ts:47` | `it.each` 3 исхода: запись и событие | Б-1 (`StudentAr.complete`) | оставить 1 | там же, «исход %s: завершён…» |
| `student/uc/decline-enrollment-request.uc.test.ts:84` | `it.each`: `''` / `'   '` / `'\n\t '` → отказ валидации | своя логика схемы входа (`trim`, `min(1)`) | переписать: перенести в `stream.input.test.ts`, здесь — один `it` «пустая причина — `INPUT_VALIDATION`» | своя логика схемы живёт на уровне «Схема» (`stream.input.test.ts`) |
| `student/uc/decline-enrollment-request.uc.test.ts:116` | `it.each` 3 роли → `ACCESS_DENIED` | Б-1 | слить в 1 | `student.policy.test.ts:58–83` |
| `student/uc/dismiss-alumni.uc.test.ts:159` | `it.each`: организатор `ok` / ментор `ACCESS_DENIED` | Б-3 (тело одинаково в трёх файлах) | удалить здесь | та же таблица в `keep-alumni.uc.test.ts:127` и `list-alumni-review.uc.test.ts:159`; правило — `AlumniReview` Policy |
| `student/uc/drop-student.uc.test.ts:37` | `it.each('enrolled','active')` → `abandoned` | Б-1 (переход Ar) | оставить 1 | `student.ar.test.ts` «из active — …» |
| `student/uc/enroll-student.uc.test.ts:610` | `it.each(verdicts)` → `STUDENT_PREREQUISITE_NOT_PASSED { moduleTitle }` | своя логика отображения вердикта курса | оставить | разные вердикты дают разный `moduleTitle` — проверка ветки преобразования |
| `student/uc/get-student-history.uc.test.ts:63` | `it.each`: гость / пользователь читают — «публична» | Б-7 (`callers`) | удалить | объявление Def + `arch:check` |
| `student/uc/keep-alumni.uc.test.ts:127` | таблица права (см. `dismiss-alumni`) | Б-3 | удалить | покрыто в `list-alumni-review.uc.test.ts:159` |
| `student/uc/list-alumni-review.uc.test.ts:159` | таблица права «организатор / ментор вне организаторов» | Б-3 | **оставить** (первый из трёх) | здесь правило читается как «кто видит список» |
| `student/uc/list-enrollment-requests.uc.test.ts:86` | `it.each` 3 роли → `ACCESS_DENIED` | Б-1 | слить в 1 | `student.policy.test.ts` / `stream.policy.test.ts` (решение по заявкам) |
| `student/uc/mark-abandoned.uc.test.ts:40` | `it.each('inactivity','by_mentor')` — причина → `abandonDetails` | Б-6 | слить в 1 | класс входа один (`cause` из `picklist`) |
| `student/uc/reinstate-student.uc.test.ts:75` | `it.each([['ментор потока', mentor]])` — одна строка | оформление | оставить | проводка успеха; таблица из одной строки безвредна, но `it.each` не нужен |
| `student/uc/reinstate-student.uc.test.ts:111` | `it.each` 4 роли → `ACCESS_DENIED` | Б-1 | слить в 1 | `student.policy.test.ts:58–83` (`canReinstate`) |
| `student/uc/reinstate-student.uc.test.ts:123` | `it.each('enrollment','completed','archived')` → `STUDENT_RETURN_CLOSED` | Б-1 | оставить 1 | правило в Ar/`student-reinstatement.dcs`; в UC одна проводка |
| `student/uc/set-next-preference.uc.test.ts:103` | `it.each('not_advanced','unfinished')` — «повторить» допустимо | Б-1 (`choosePreference`) | слить в 1 | `student.ar.test.ts` «wantsToContinue: %s, выбор %s» |
| `student/uc/set-next-preference.uc.test.ts:136` | `it.each` те же статусы → `STUDENT_NEXT_NOT_ALLOWED` | Б-1 | оставить 1 | комментарий теста уже ссылается на «матрицу правил — `StudentAr.choosePreference`» |
| `student/uc/set-next-preference.uc.test.ts:191` | `it.each`: завершённая раньше / позже — выбор пишется в запись потока | порядок записей (гонка) | оставить | порядок выдачи репозитория меняет результат — своя ошибка «взял первую живую» |

### `wish`

| стр | it | признак | вероятное решение | основание |
|---|---|---|---|---|
| `er/fulfill-wish.er.test.ts:137` | `it.each('expressed','confirmed')` → `fulfilled` | Б-1 (ветки Ar/DCS) | оставить 1 | `wish.ar.test.ts` «expressed → fulfilled»; **известный долг Ф4**: ER повторяет ветки DCS (Б-1) |
| `er/invite-wishers.er.test.ts:182` | `it.each`: «курс не начинается с модуля» / «другой модуль» — цель не совпала | Б-6 | слить в 1 | одно условие «цель не совпала», два примера |
| `uc/cancel-wish.uc.test.ts:76` | `it.each('expressed','confirmed')` — отмена | Б-1 (`WishAr.cancel`) | оставить 1 | `wish.ar.test.ts`; в UC одна проводка |
| `uc/create-course-wish.uc.test.ts:180` | `it.each` 3 статуса → `WISH_ALREADY_EXISTS` | Б-1 (`wish.rules` `unique`) | оставить 1 | `wish.rules.test.ts` «есть активное — `WISH_ALREADY_EXISTS` со статусом существующего» |
| `uc/create-module-wish.uc.test.ts:121` | то же | Б-1 | оставить 1 | там же |

## 4. Б-1 — пары «UC/ER backend ↔ тест домена»

Где свойство живёт в домене (`platform/domain/src/…`), UC/ER обязан оставить **одну** проводку: ошибка домена стала ответом UC и запись не изменилась. Что дублируется сейчас и что останется — по парам:

| UC/ER backend | Владелец в домене | Что дублируется в UC | Что остаётся в UC |
|---|---|---|---|
| `student/uc/approve-enrollment-request`, `decline-enrollment-request` | `student/student.policy.test.ts` (`canDecideRequests`), `student/student.ar.test.ts` | матрица ролей (3–4 строки `it.each`), `STUDENT_REQUEST_NOT_PENDING` по статусам | один denied + исход записи заявки и события `approved`/`declined` |
| `student/uc/reinstate-student` | `student/student.policy.test.ts`, `student-reinstatement.dcs.test.ts` | 4 роли → `ACCESS_DENIED`; 3 статуса потока → `STUDENT_RETURN_CLOSED` | одна проводка отказа + выбор текущего шага (DCS) и запись |
| `student/uc/complete-step`, `complete-student`, `drop-student`, `mark-abandoned`, `keep-alumni`, `set-next-preference` | `student/student.ar.test.ts`, `stream/step-completion.dcs.test.ts`, `stream/student-progress.dqs.test.ts` | переходы по статусам (`advanced/not_advanced/unfinished/abandoned`, `enrolled/active`, 3 исхода завершения) | одна проводка на UC: правило отказалось → ответ с кодом; исход и событие записаны |
| `student/uc/dismiss-alumni`, `keep-alumni`, `list-alumni-review` | `stream/alumni-review.dqs.test.ts`, `student/student.policy.test.ts` | одна и та же таблица права «организатор / ментор вне организаторов» в трёх файлах (Б-3) | одна таблица в `list-alumni-review.uc.test.ts:159` |
| `stream/uc/edit-stream`, `manage-stream`, `read-stream`, `get-stream.flags` | `stream/stream/stream.policy.test.ts` (`canManage`, `canEdit`, `canReadContent`) | матрицы ролей: `read-stream:77` (5 ролей × `canManage`), `:107`, `flags:141,213`, `edit-stream:45,56` | по одной проводке: «право есть → 200», «права нет → `ACCESS_DENIED`» |
| `stream/uc/edit-stream` | `stream/stream/stream.ar.test.ts`, `stream.rules.test.ts`, `stream.input.test.ts` | «статус × поле» (`:317–373`), слово/`enrollmentKeyChangedAt` (`:391–424`), `ARCHIVED_READONLY` (5 полей), `STREAM_ENROLLMENT_KEY_CLOSED` | одна проводка правила (напр. `:360` — «новый старт при активном»: отказ целиком, ничего не записано) |
| `stream/uc/get-stream.flags` | `stream/stream/stream.ar.test.ts` (`acceptsEntry`, `isOngoing`) | `it.each(ROWS)` и `it.each(STATUSES)` — статус → пара флагов | одна проводка вида ответа (флаги берутся у Ar) |
| `stream/uc/stream-students` | `stream-launch.dcs.test.ts` (`studentsSettled`), `stream/student/student.rules.test.ts` | набор кандидатов на запуск, «первого шага нет» | проводка отказа (якорь: строка `requested`) |
| `stream/uc/sync-stream-content`, `preview-stream-content-sync` | `stream/stream-content-sync.dcs.test.ts`, `snapshot-diff.dqs.test.ts` | план (`rows`, `replace`), блокеры `CONTENT_NOT_SYNCABLE` / `SYNC_REMOVES_CURRENT_STEP`, `STREAM_SYNC_NEEDS_CONFIRMATION`, учёт `credited` | одна-две проводки: форма `Ok`/`Err` и одна несущая ветка отказа (тело — в DCS) |
| `stream/uc/get-stream-step`, `get-stream-lesson-steps` | `stream/stream.policy.test.ts` (`canReadContent`, `canReadStep`), `stream-lesson-steps.dqs.test.ts` | 3 статуса записи + роли (ментор/админ/`requested`/`declined`) | одна проводка на UC (доступ есть / доступа нет) |
| `stream/uc/enroll-student` | `stream/enrollment-attempt/enrollment-attempt.ar.test.ts`, `passed-modules.dqs.test.ts`, `student/student.rules.test.ts` | счёт попыток, `lockedUntil`, порядок проверок «закрыт → ментор → выбывший → прошедший», допуск по `passedModuleIds` | порядок проверок (`:186`) и события (`requested`/`enrolled`, якоря) остаются — это код UC |
| `stream/group-participant/uc/*` (10 файлов) | `stream/group-participant.ar.test.ts`, `group-admission.dcs.test.ts`, `group-outsiders.dqs.test.ts` | состояния заявки/участника в `it.each` (approve/decline/exclude/accept-outsider-leave) | одна-две проводки на UC, включая несущую (`GROUP_PARTICIPANT_*_NOT_FOUND` → `group-outsiders.dqs`) |
| `peer-review/review-campaign/uc/get-campaign-recipients`, `get-my-campaigns` | `review-campaign/review-campaign.policy.test.ts`, `campaign-facts.dqs.test.ts` | «адресуемый соученик / посторонний», автор окна | одна проводка: `ACCESS_DENIED` от Policy + список из DQS |
| `peer-review/review/uc/create-review`, `get-my-review`, `list-my-reviews` | `review/review.ar.test.ts`, `review.rules.test.ts`, `review.policy.test.ts` | правила отправки/видимости по ролям, границы оценок | границы лимитов по брифу остаются (не кандидат) |
| `questionnaire/uc/answer`, `go-back`, `keep-answer`, `skip-clarification` | `questionnaire/questionnaire.policy.test.ts`, `questionnaire.ar.test.ts`, `questionnaire-engine.test.ts` | роли (`:180`, `go-back:90`, `keep:107`, `skip:125`) и правила анкеты | по одной проводке на правило (`QUESTIONNAIRE_NOT_IN_PROGRESS` — уже одна) |
| `wish/er/fulfill-wish`, `invite-wishers`, `wish-from-next-choice` | `wish/wish-fulfillment.dcs.test.ts`, `wish-invitation.dcs.test.ts`, `wish-next-choice.dcs.test.ts`, `wish.rules.test.ts` | ветки сценария по статусам и «цель не совпала» | проводка `Err`/события (якоря Ф4: лог и oplog) |
| `course/uc/*` (10 файлов) | `course/module-prerequisite.dqs.test.ts`, `module-snapshot.dqs.test.ts`, `lesson-steps.dqs.test.ts`, `course/course.ar.test.ts` | собственно расчёт (место, допуск, порядок шагов, пропуск `draft`) | проводка ответа и своя схема выхода (`refine` — Б-8-исключение) |

## 5. Модули: smoke

| модуль | `*.module.test.ts` | что содержит | репозиторий | вердикт |
|---|---|---|---|---|
| `course` | **нет** | — | — | находка: `createCourseModule` (UC + ER + Job) не собирается ни одним тестом; `course.module.ts` есть. Дешёвый smoke: один UC через `StubFacade` |
| `dossier` | есть, 1 `it` | только состав: `useCases`/`reactions`/`jobs` пусты | нет (чистая сборка) | тест объявления (Б-7) → удалить; модуль пуст, `tsc` и `arch:check` держат то же |
| `peer-review` | есть, 2 `it` | вертикаль на **фейках** (`ReviewRepoFake`, `ReviewCampaignRepoFake`): `student.completed` из шины → кампания «завершил»; полный цикл отзывов (`create-review` → `list-scope-reviews`) | фейк | оставить: это единственная проверка, что реакция и Job привязаны к шине/модулю; репозиторий фейковый (Б-5: реальный JsonRepo не участвует) |
| `questionnaire` | есть, 2 `it` | smoke каждого UC на **реальном** репозитории во временном каталоге | реальный (tmp) | оставить |
| `stream` | **нет** | — | — | находка: `createStreamModule` не собирается ни одним тестом (27 UC, 15 ER/Job); смоук — один UC через `StubFacade` |
| `user` | есть, 3 `it` | `getTelegramAddresses` (адреса из репозитория) + smoke `registerGuest` → `getUser` → `addRole` → `listUsers` на **реальном** репозитории | реальный | оставить |
| `wish` | есть, 1 `it` | smoke `createCourseWish` на `WishRepoFake` + `StubFacade` (курсы, анкеты) | фейк | оставить (проводка зависимостей), но модуль — 4 UC + 4 ER, один UC не покрывает сборку ER |

Нет smoke у `course` и `stream` — регресс «реакция/Job не привязана к модулю» там ловит только `arch:check`; это не кандидат на удаление, а пробел (вне правок Ф5 — предложение автору Ф6).

## 6. Грубые дубли между файлами и сомнения

### Дубли между файлами

| Пара (файл:стр) | Что дублируется | Решение |
|---|---|---|
| `student/uc/dismiss-alumni:159` ↔ `keep-alumni:127` ↔ `list-alumni-review:159` | одна таблица права AlumniReview (Б-3) | оставить `list-alumni-review`, в двух других удалить |
| `student/uc/approve-enrollment-request:113` ↔ `decline-enrollment-request:116` | 3 роли → `ACCESS_DENIED` (StudentPolicy) | слить в одну строку в каждом, тело — в `student.policy.test.ts` |
| `stream/uc/edit-stream:45` ↔ `sync-stream-content:237` ↔ `preview-stream-content-sync:99` ↔ `read-stream:107` | «ментор/админ видят» (`canEdit`/`canManage`/`canReadContent`) | по одной строке на файл, матрица — в `stream.policy.test.ts` |
| `stream/uc/get-stream-step:86,167` ↔ `get-stream-lesson-steps:122,134` | одинаковые роли на один и тот же шаг | по одной строке в каждом файле |
| `stream/uc/get-stream-enrollment-key:32,59` ↔ `read-stream:107` ↔ `flags:141,213` | «кто вправе видеть поле вида» | одна матрица в `stream.policy.test.ts` |
| `questionnaire/uc/answer:180` ↔ `go-back:90` ↔ `keep-answer:107` ↔ `skip-clarification:125` | `ACCESS_DENIED` чужому/админу в 4 UC (Б-3) | по одной строке (`isRespondent` — в policy) |
| `stream/group-participant/uc/approve-join-request:82` ↔ `decline-join-request:78` | статусы заявки → `..._NOT_PENDING` | по одной строке |
| `wish/uc/create-course-wish:180` ↔ `create-module-wish:121` | 3 статуса → `WISH_ALREADY_EXISTS` | по одной строке (правило — `wish.rules.test.ts`) |
| `stream/stream/er/create-stream-topic:58` ↔ `mark-stream-topic-finished:71` ↔ `job/remove-stream-topics:115` | `it.each(['rejected','unavailable'])` — исходы слота тем (Б-4: один и тот же умный конструктор) | одна строка в одном файле (кто держит слот — `create-stream-topic`) |
| `course/uc/get-module-place:…` ↔ `get-module-enrollment` ↔ `get-same-modules` | одинаковые «нет данных → пусто» по модели | оставить по одной; кандидаты «отсутствие → пусто» на `some`/`every` не трогаем |

### Сомнения и находки

1. `stream/stream/job/announce-topic-removals.job.test.ts:13` — комментарий ссылается на удалённый `stream.ar.topic.test.ts` (теперь `stream.ar.test.ts`). Это **не тест**, а ложная навигация: правки в рамках шага правок (одна строка комментария), удалять файл не нужно.
2. `backend/wish/src/infra/wish.json-repo.test.ts:49` — образец для схемы через `WishAr.create` (Б-13: «фикстура через метод агрегата»). Файл Ф3, здесь не размечается — передать в Ф3.
3. `stream/uc/get-stream-progress.uc.test.ts:190` (`it.each([2,5,8])`) — защита от N+1: свойство одно, но три строки дают три прогона; я оставил «слить в 1». Если автор считает, что число студентов может влиять на батчинг — вернуть обоснование.
4. `student/uc/enroll-student.uc.test.ts:186` («порядок: закрыт → ментор → выбывший → прошедший») — не кандидат, но самый дорогой `it` в файле (5 исходов в одном теле); при правках не сливать с соседними.
5. `stream/uc/edit-stream.uc.test.ts` — 31 `it`, из них 14 в § 3 и 4 массово; после правок от файла остаётся ~10 `it`. Файл стоит переписать целиком, а не построчно (иначе останутся «полу-проводки» без владельца).
6. `course/uc/get-course-enrollment.uc.test.ts:49` и `get-module-prerequisite:73` — схемы выхода со своим `refine`: оставлены как Б-8-исключение. Если `refine` переедет в Def — тесты удаляются вместе с ним.
7. `backend/dossier/src/*` — единственный тест модуля-пустышки; после удаления у `dossier` не остаётся ни одного `backend`-теста. Это ожидаемо (нет UC/ER/Job), но снимок `docs/state` должен остаться зелёным.
8. `peer-review.module.test.ts` и `wish.module.test.ts` — smoke на фейках; `questionnaire`/`user` — на реальных репозиториях. Смешение подходов (Б-5) не мешает: smoke-тест модуля проверяет проводку, а не хранилище.
9. `stream/uc/get-stream-step.uc.test.ts:158` и `:167` — статусы «ушедший/выпускник» дублируют `student-reinstatement.dcs`; ошибка в DCS уронит и тест домена, и этот `it` — то есть признак Б-1 подтверждён.
10. `stream/uc/create-stream.uc.test.ts:104` («пустое `enrollmentKey` — `INPUT_VALIDATION`») и `student/uc/decline-enrollment-request.uc.test.ts:84` (пустые причины) — оба про пустую строку в своей схеме; первый оставлен (массовый маркер Б-8 под сомнением: `min(1)` может оказаться в `stream.input.test.ts`), второй перенесён в § 3 как «переписать».
