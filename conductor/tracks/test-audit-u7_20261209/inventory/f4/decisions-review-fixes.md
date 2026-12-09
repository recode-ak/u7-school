# Решения Ф4 · правки по ревью

Тестов до → после: `CI=true bun test platform/domain platform/kernel` — 1159 pass, 0 fail (после правок); `CI=true bun test platform/domain` — 1136 pass, 0 fail; `backend/stream backend/peer-review backend/questionnaire` — 957 pass, 0 fail.

Пути — от `platform/domain/src/` (кроме отмеченных). «Мутация» — временная правка прод-кода с прогоном `bun test platform/domain platform/kernel` и откатом (буква → таблица «Мутации»).

## Возвращённые

| Пункт | Тест (файл: `it`) | Мутация (буква) |
|---|---|---|
| 1 | `stream/student/student.policy.test.ts`: `isSelf` — «админ, не владелец — denied» | A: `isOwnedBy(…) \|\| subject.isAdmin()` в `isSelf` |
| 1 | там же: `canComplete`, `canMarkAbandoned` — «сам студент, не ментор и не админ — denied» | B: `isSelf`-ветка добавлена в `mentorOrAdmin` |
| 1 | там же: `canReinstate`, `canDecideRequest` — «сам студент — denied» | D: то же в `mentorOnly` |
| 2 | `stream/stream/stream.policy.test.ts`: `canCreate` — «организатор школы без менторства — denied» | C: `isSchoolMentor() \|\| isSchoolOrganizer()` |
| 3 | `questionnaire/questionnaire/questionnaire.policy.test.ts`: `isRespondent` — «admin, не респондент — denied» | E: `isOf(uuid) \|\| isAdmin()` |
| 3 | `peer-review/review/review.policy.test.ts`: `isCampaignAuthor` — «субъект окна — allowed» | F: `authorRoleOf(…) === 'mentor'` |
| 3 | `peer-review/review-campaign/review-campaign.policy.test.ts`: `isWindowAuthor` — «субъект окна — allowed» | G: то же |
| 4 | `stream/student/student.rules.test.ts`: `streamOpen` — «поток идёт (active) — ok» | H: `isInProgress` без `active` (`stream.ar.ts`) |
| 4 | там же: `streamRunning` — «поток завершён (completed) — STUDENT_RETURN_CLOSED» | I: `isRunning` → `!== 'enrollment'` |
| 5 | `stream/student/student.ar.test.ts`: «isMember: выпускник (исход модуля) — участник потока» (`advanced`) | J: `isMember` без исходов модуля (фильтр `MEMBER_STATUSES` на `enrolled/active/abandoned`) |
| 6 | `questionnaire/questionnaire/questionnaire.ar.test.ts`: новый describe «answer — множественный выбор»: «среди кодов есть неизвестный» (`['fe','alien']` на q2 из `mixedPool`) | K: `every → some` в `questionnaire-engine.ts` |
| 7 | `platform/kernel/src/local-zone.test.ts`: строка `2026-09-01 14:00` в цикле «невалидный ввод» | L: `T` → `[T ]` в `LOCAL_RE` |
| 8 | `stream/student/student.rules.test.ts`: «записей пользователя нет — ok» у `notLeftThisStream`, `notFinishedThisStream`, `noPendingRequest` | M1, M2, M3: `some → every` |
| 8 | `peer-review/review-campaign/review-campaign.rules.test.ts`: `unique` — «кампаний нет — ok» | M4: `some → every` |
| 9 | `wish/wish/wish.ar.test.ts`: describe «isCreatedAfter — порядок создания»: «созданное одновременно — не «позже»» | N: `>` → `>=` |
| 10 | отменён доправкой (см. «Удалённые и слитые») | — |

## Мутации (все откатом, `git diff` по прод-файлам чист, кроме двух удалений Б-13)

| Буква | Мутация | Падают `it` (весь `platform/domain` + `platform/kernel`) |
|---|---|---|
| A | `isSelf`: `… \|\| isAdmin()` | 1 — «админ, не владелец — denied» (до возврата — 0) |
| B | `mentorOrAdmin` + владелец записи | 2 — `canComplete`/`canMarkAbandoned` «сам студент…» |
| D | `mentorOnly` + владелец записи | 2 — `canReinstate`/`canDecideRequest` «сам студент — denied» |
| C | `canCreate` + организатор | 1 — «организатор школы без менторства — denied» |
| E | `isRespondent` + админ | 1 |
| F, G | `authorRoleOf === 'mentor'` | по 1 — «субъект окна — allowed» |
| H | `Stream.isInProgress` без `active` | 1 — `streamOpen` «поток идёт (active)» |
| I | `Stream.isRunning` → `!== 'enrollment'` | 1 — `streamRunning` «completed» |
| J | `isMember` без исходов модуля | 5: новый тест и 4 `StreamProgressDqs.build` (косвенно); новый тест — единственный прямой |
| K | `every → some` | 1 — «среди кодов есть неизвестный» |
| L | `[T ]` в `LOCAL_RE` | 1 — «невалидный ввод «2026-09-01 14:00»» |
| M1–M3 | `some → every` у трёх правил | по 1 — «записей пользователя нет — ok» |
| M4 | `some → every` в `unique` | 1 |
| N | `>` → `>=` | 1 |
| O | без `F.service` у `topic.announcedAt` | домен: 0; `docs:gen --check`: расхождение в `stream.md` (и так же для `studySessions[].remindersSent` → `student.md`) |
| P | `lastRequestedAt()` → `undefined` (проверка удалённого пункта 13) | домен: 0; `backend/stream`: 1 — `RequestGroupReviewJob`: «повторный прогон в тот же день и до срока пуст» |
| a | `ModulePrerequisiteDqs`: поиск записи раньше проверки «пройден» | 1 — «предыдущий модуль пройден — допущен» |
| a2 | проверка «пройден» отключена | 1 — тот же |
| b | убрана ветка «входной модуль» | 1 — «входной модуль — запись модуля не нужна, допущен» |
| c | `firstIncluding` → `firstPublishedIncluding` | 1 — «статус курса не важен: архивный первый в файле решает» |
| d | `firstIncluding` — обратный порядок | 2 — `module-courses.dqs.test.ts`: «несколько курсов с модулем…» и «архивный первый…» |

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `questionnaire/questionnaire/questionnaire.marks.test.ts`: «state: %s — service во всех ветвях» (`warnedAt`, `continueInvitedAt`) | В-1 (урок 15) | `F.service` верхнего уровня | снимок: `docs/state/open-school/questionnaire/questionnaire.md`, «Служебные поля» обоих вариантов `in_progress` |
| `stream/student/student.marks.test.ts`: «state: notices» | В-1 (урок 15) | `F.service` у `notices` | снимок: `docs/state/open-school/stream/student.md`, «Служебные поля» → `notices`. «studySessions[].remindersSent» удалён доправкой, см. ниже |
| `stream/stream/stream.marks.test.ts`: «служебное: topic.announcedAt» (файл удалён) | В-1 | вложенный `F.service` у `topic.announcedAt` | снимок `docs/state/open-school/stream/stream.md`: у `topic` «внутри: служебное»; снятие метки роняет `bun run docs:gen --check` (мутация O) |
| `stream/student/student.marks.test.ts`: «state: studySessions[].remindersSent» (файл удалён) | В-1 | вложенный `F.service` | снимок `docs/state/open-school/stream/student.md`: у `studySessions` «внутри: служебное»; снятие метки роняет `docs:gen --check` |
| `stream/stream/stream.input.test.ts`: «null у %s — «очистить», схема принимает», строки `goal`, `result`, `rules`, `targetAudience`, `additional`, `venue`, `enrollmentKey` | Б-8 | приём `null` необязательным полем | тип поля `editStream` виден в снимке (`docs/state/…/edit-stream`); разбор — фреймворк |
| `stream/stream/stream.input.test.ts`: «%s: null — отказ», строки `title`, `description`, `startDate` | Б-8 | отказ `null` у обязательных | то же |
| `stream/group-review/group-review.ar.test.ts`: «пустой круг» — проверки `v.safeParse(…state…)` и `lastRequestedAt()` (из `it`, не весь `it`) | Б-8, Б-11 | форма записи; геттер = поле | `GroupReviewArDef.state` — фреймворк; `lastRequestedAt` — `backend/stream/src/group-review/job/request-group-review.job.test.ts`: «повторный прогон в тот же день и до срока пуст» (мутация P); как в `group-setup`: «новая запись…» |
| `peer-review/review-campaign/review-campaign.state.test.ts`: строки «контекст stream_fate», «пустой participants (адресат только ментор)» | Б-8 | приём валидной записи | разбор — фреймворк; отказы прежней формы (якорь «ReviewCampaignState — форма») остались: `stream_ended`, `exit`, списочные `participants` |
| `user/user/user.ar.test.ts`: describe «вопросы о ролях» → «isMentor: MENTOR среди нескольких ролей…» | Б-13 | `UserAr.isMentor()` | метод удалён (вызовов вне тестов нет); `hasRole` — `user.ar.test.ts` по ролям `addRole`/`removeRole` |
| `course/module-prerequisite.dqs.test.ts`: «входной модуль — допущен без пройденных модулей» | Б-5 | ветка «входной» (`prevModuleId === undefined`) | «входной модуль — запись модуля не нужна, допущен» — мутация b роняет только его; сильнее (без записей модулей) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий пройден — запись модуля не нужна, допущен» | Б-5 | ветка «пройден решает до поиска записи» | слит с «предыдущий модуль пройден — допущен», который теперь с `modules = []` (мутации a, a2); имя сохранено — на него ссылается `summary.md` (якорь, строки 277–280) |
| `course/module-prerequisite.dqs.test.ts`: «первый в порядке файла из курсов, включающих модуль» (describe «выбор курса (Т18)») | Б-1 | порядок `firstIncluding` | `course/module-courses.dqs.test.ts`: «несколько курсов с модулем: первый в порядке файла, статус не важен» (мутация d); проводку (любой статус, `firstIncluding`, а не `firstPublishedIncluding`) держит оставленный «архивный первый в файле решает» (мутация c) |
| `peer-review/review/review.ar.ts`: геттеры `campaignId`, `scopeId`, `direction`, `authorOutcome` | Б-13 | — | вызовов нет нигде (`tsc --noEmit` после удаления чист; тестов на них не было). Оставлены геттеры с вызовами: `authorId`, `recipientId` (`get-campaign-recipients`, `get-my-campaigns` через `ReviewFact`, `review.json-repo.test.ts`), `text` (`get-my-review.uc.ts`) |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `stream/stream/stream.policy.test.ts`, `stream/student/student.policy.test.ts`, `questionnaire/questionnaire/questionnaire.policy.test.ts`, `course/module/module.policy.test.ts`: все отказы | `….allowed).toBe(false)` → `toMatchObject({ allowed: false, rule: '<правило>' })` | п. 14, урок 7; `describe.each` у `student.policy` получил имя правила из таблицы |
| `stream/stream/stream.input.test.ts`: шапка | убрано упоминание `null` как «очистить» | комментарий по факту |
| `questionnaire/questionnaire/questionnaire.marks.test.ts`, `stream/student/student.marks.test.ts`: шапки | комментарии: что снимок показывает «Служебные поля» верхнего уровня; здесь остались вложенные и `variant` | п. 11 |
| `user/user/user.school-roles.test.ts`: два `it` | `ar.isMentor()` → `ar.hasRole('MENTOR')`; имя второго: «… — роли MENTOR нет» | `isMentor` удалён (Б-13); тест держит «роль записи ≠ ментор школы» |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `backend/stream/src/group-review/job/request-group-review.job.test.ts`: «повторный прогон в тот же день и до срока пуст» | удалённая проверка `lastRequestedAt()` в `group-review.ar.test.ts` |
| `course/module-courses.dqs.test.ts`: «несколько курсов с модулем: первый в порядке файла, статус не важен» | удалённый порядок «выбор курса (Т18)» |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий модуль пройден — допущен» (теперь без записей модулей) | `summary.md` 277–280 (имя не менялось) |

## Дыры, дубли вне границ, сомнения

- Отклонение от брифа (п. 15): удаление `UserAr.isMentor()` сломало `tsc` в `runners/assembly/src/u7-caller-resolver.school.test.ts` (два `subject?.isMentor()`; бриф считает «вызовов вне тестов нет»). Правка за пределами модуля, минимальная: `isMentor()` → `hasRole('MENTOR')` — смысл проверок прежний (роль записи без выжимки школы). Скан D-OS-12 (`scripts/mentor-role-scanner.ts`) оставлен: он защищает от возврата метода.
- Отклонение: в брифе п. 6 назван файл `questionnaire.ar.answer.test.ts`, его нет (слит при Ф4) — строка добавлена отдельным `describe` в `questionnaire.ar.test.ts` (в нём нет `it.each` для INVALID_ANSWER).
- п. 10 отменён доправкой по повторному ревью: `stream.marks.test.ts` удалён, `student.marks.test.ts` удалён целиком (см. «Удалённые и слитые»).
- Сомнение: у `isMember` (J) возвращённый тест не единственный страж — мутацию ловят и 4 теста `StreamProgressDqs`; прямой он только по классу входа (исход модуля). Оставлен по прямому указанию брифа.
- Дыры снимка нет: когда вложенное служебное поле в объекте одно, снимок показывает «внутри: служебное» (`topic` в `stream.md`, `studySessions` в `student.md`), а снятие `F.service` роняет `docs:gen --check`. Ошибочная запись «Дыра снимка» у `remindersSent` исправлена.
- Git: `stream.marks.test.ts` удалён через `git rm` (в индексе — удаление); историю не менял.
- Проверки: `bunx biome check --write` по изменённым — чисто (3 warnings — прежние `noUnusedImports` в `*.uc.ts`, не мои); `bunx tsc --noEmit` — чисто (кроме `conductor/…/tools/diff-mutants.draft.ts`, не моё); `bun run docs:gen --check` — расхождений нет.
