Статус: готово, но в diff есть 3 блокера. Это три удаления тестов Policy, после которых правило ничем не защищено: мутация больше не роняет ни одного теста ни в домене, ни в `backend`. Ещё в двух местах защита осталась только в UC-тестах `backend`, а их Ф5 удаляет как Б-1.

Все пути ниже — от `platform/domain/src/`, номера строк — из `conductor/tracks/test-audit-u7_20261209/summary.md`.

| ID | файл:строка | суть | severity |
|---|---|---|---|
| §7.1, §7.5 | `stream/student/student.policy.test.ts`, строка 430 summary | Удалён `isSelf` «админ — denied» (Б-6). Мутация `isOwnedBy(uuid) \|\| subject.isAdmin()` в `isSelf` даёт 0 fail в `platform/domain` и `backend/stream`; на базе `9c56124` падал этот `it`. Защита требования «шаг и выход — только сам студент» потеряна. | blocker |
| §7.1, §7.5 | `stream/student/student.policy.test.ts`, строка 434 | У `canComplete` и `canMarkAbandoned` удалён «сам студент — denied». Названный вместо него «ментор чужого потока — denied» другую ошибку не ловит. Мутация «`isSelf` в `mentorOrAdmin`» даёт 0 fail везде, на базе — 2 fail. | blocker |
| §7.1, §7.5 | `stream/stream/stream.policy.test.ts`, строка 637 | У `canCreate` удалён «организатор школы без менторства — denied». В названном «роль MENTOR вне списка школы — denied» список школы пуст. Мутация `isSchoolMentor() \|\| isSchoolOrganizer()` даёт 0 fail в домене и `backend/stream`. | blocker |
| §7.12, §7.5 | `questionnaire/questionnaire/questionnaire.policy.test.ts` (строка 527: «admin, не респондент»); `student.policy` `canReinstate`/`canDecideRequest` «сам студент» (436–437); `review.policy` и `review-campaign.policy` «субъект окна — allowed» (552, 560) | Строку матрицы ролей убрали с уровня-владельца (Policy). Мутации ловят только UC-тесты `backend`: `AnswerUc`/`GoBackUc`/`KeepAnswerUc`/`SkipClarificationUc` «администратор — ACCESS_DENIED», `Approve`/`Decline`/`Reinstate…Uc` «сам…», `CreateReviewUc`. Их нет в «Якорях», а Ф5 снимает их как Б-1, так что уйдут оба конца пары. | major |
| §7.12 (якоря) | `summary.md`, раздел «Якоря» | Цели «где покрыто» в других фазах не занесены в якоря (§6.2 п. 7): `backend/stream/src/stream/uc/stream-students.uc.test.ts:131`; `backend/peer-review` — `get-review-occasions`, `get-campaign-recipients`, `get-my-campaigns`, `create-review.uc.test.ts`; `backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts`; `frontend/peer-review/.../review-input.scode.test.ts:265`; `frontend/streams/.../stream-create`, `stream-edit`, `stream-enroll.scode.test.ts`; `runners/u7-bot/tests/snapshot-*-compat`. | major |
| §7.1 | строка 401 (`creditStep` «hasCompleted видит зачтённый шаг») | Причина «единственный потребитель — creditStep» неверна: у `hasCompleted` ещё 5 вызовов в DCS. Покрытие при этом есть: мутация «всегда false» даёт 13 fail. | minor |
| §7.1, §7.13 | строки 367 и 783 (`moduleSign` ↔ standing в `stream-progress`) | Два шага сослались друг на друга. Строка 367 называет таблицу «исход %s… знак %s», но та проверяет `outcomeSigns`, а не `moduleSign`. В тесте `moduleSign` осталась строка `not_advanced`, и мутация «константа `not_advanced`» её не роняет. Реальная защита — `stream-progress.dqs.test.ts` («итог поставлен — passed…», «счётчики…»), но в строках они не названы и в якоря не занесены. | minor |
| §7.12 | строка 902 «Якорей» | Якорь «forCompleted(%s) → вид completed» перечисляет `unfinished`, а эту строку удалил тот же шаг (строка 553). | minor |
| бриф («Метки») | строка 618, `stream/stream/stream.marks.test.ts` | Удалён «служебное: topic.announcedAt», хотя снимок показывает только «`topic`: внутри: служебное». По брифу единственный страж метки оставляют; в отчёте шага это записано как «Дыра снимка, риск низкий», то есть отступление от брифа. | minor |
| §7.15 | строка 607 | В `summary.md` записано только удаление `hasLiveTopic` (Б-13). Снятие `export` у `TOPIC_ANNOUNCE_LEAD_MS` есть лишь в `decisions-stream-stream.md`. | minor |

Документы проверены без замечаний. T-DEBT-15: из «Файлов» и «Дублирует» корректно убраны разобранные случаи `platform/`. T-DEBT-27: все пути существуют, названные методы есть в коде, триггер и «Дублирует: ничего» соответствуют формату. Прод-код изменён только в двух файлах: `stream.ar.ts` (Б-13) и `questionnaire.fixture.ts` (удалён `tailBranchPool`, на него больше никто не ссылается). `tsc -p platform/domain` проходит, `biome check` по изменённым файлам чистый.

Якоря прошлых фаз (Ф2, Ф3, Ф4) все существуют: проверено скриптом по HEAD. «Без субъекта», `label`, `error.kind`, «состав модуля» среди оставшихся тестов не найдены.

**Выборка:** проверено 86 строк из 416 с «где покрыто» (20,7 %).

| Раздел | Проверено | Строк всего |
|---|---|---|
| wish | 7 | 36 |
| course, user, dossier, kernel | 15 | 72 |
| stream/student | 15 | 74 |
| questionnaire | 11 | 54 |
| peer-review | 6 | 18 |
| stream/stream | 14 | 70 |
| корень stream | 18 | 92 |

Мутациями прод-кода проверено около 60 строк (67 прогонов). Каждый раз файл копировался и возвращался; в конце `git status --short` пуст. В скобках — мутация.

- **wish:**
  - «приглашаемое (%s) спрашивает…» → `wish-invitation.dcs` — верно (`kind` перевёрнут);
  - «реализуемое… реализовано» → `wish-fulfillment.dcs` «реализует желания…» — верно (`isFulfilledBy` → true);
  - «позже — да…» → `wish-selection` «активных нет…», «несколько активных…» — верно (`>` → `<`);
  - «чужое активное желание не мешает» → «%s — нет текущего» — верно (без `isOwnedBy`);
  - чтением, всё верно: «курс без пула», «из %s — WISH_NOT_CANCELLABLE», «есть активное expressed».
- **course, user, dossier, kernel:**
  - `includesModule` и `module-prerequisite` «курсы без модуля пропускаются» → `module-courses.dqs` — верно (инверсия, 11 fail);
  - «порядок урока сохраняется» → `lesson-steps` «порядок — по stepIds» — верно (`reverse`);
  - `isAuthoredBy` → `module.policy` — верно (всегда false: 2 fail, всегда true: 4 fail);
  - «%s без права — undefined» → `lesson-steps` «шаги разных модулей…» — верно (снят ранний выход);
  - `publishedOutline` порядок — верно (`reverse`); «исключает archived-проект» — верно (`!== 'draft'`);
  - `hasRole`/`isAdmin` → `user.policy` — верно (`isAdmin` → false);
  - «единственная роль SUBSCRIBER снята — GUEST» — верно (без фолбэка GUEST); «SUBSCRIBER нет — ok» — верно (без раннего выхода);
  - `time-zone` «отклоняет «»» → «+05:00» — верно (снят `regex`);
  - `local-zone` «22:30Z…» → «граница суток» — верно (`hourCycle: 'h24'`);
  - чтением, верно: `lesson-steps` «status — фактический статус».
- **stream/student:**
  - `hasCompleted` — частично (замечание выше);
  - «%s: startSession и completeStep — STUDY_CLOSED» — верно (снят страж `startSession`);
  - `inactiveDays` `Math.max` — верно (`Math.min`); `reinstate` «закрытые занятия не тронуты» — верно (`open ?? last`);
  - `moduleSign` — частично (замечание выше); `isMember` — верно (урезан `MEMBER_STATUSES`);
  - `returnSession` `closedBy` — верно; `sessionStats` — две строки верны;
  - `complete` «повтор того же исхода» — верно; `tickSession` (55,1)/(45,1) — верно (`>=` → `>`, `findIndex`);
  - чтением, верно: `canReinstate` «ментор чужого / сам / GUEST», `streamRunning`;
  - **неверно:** `canComplete` «сам студент» (блокер выше).
- **questionnaire:**
  - `idleFor` — верно (отсчёт от флагов); «непомеченный вопрос: без ключа sensitive» — верно (`sensitive: false`);
  - «одиночный без withText» — верно (`withText` игнорируется); слитый «QUESTION_NOT_CURRENT раньше INVALID_ANSWER» — верно (порядок проверок переставлен);
  - «8.5 ч…» — верно (сдвиг порога warn); «invited 4 ч» — верно (снят выход `invited`);
  - чтением, верно: «закрытая анкета… NOT_IN_PROGRESS», engine «все ответы на маршруте», view «прогресс по маршруту», state «sensitive: true»;
  - **частично:** `isRespondent` «admin» (только UC).
- **peer-review:**
  - «исход %s → вид %s» → `student-fate` — верно (`never_started` → completed);
  - `campaign-facts` «ментор: единственный адресат» — верно; «автор не автор окна» — верно;
  - две строки `rules` `isFor` — верно;
  - **частично:** `review.policy` «субъект окна» (только `CreateReviewUc`).
- **stream/stream:**
  - `isRunning` — верно; `canSyncContent` — верно (+completed); `TOPIC_ANNOUNCE_LEAD_MS` — верно (1 сутки);
  - `acceptsEnrollmentKey` — верно (`trim` и `toLowerCase`); `isEnrolling` — верно (всегда false); «снятие слова ставит момент» — верно;
  - `isAdmittedByOrganizer` — верно (без `by`); вариант «без status» — эквивалентная мутация, как и сказано в строке;
  - `isOutsider` — верно; `enrollment-attempt` «после верного слова…» — верно;
  - чтением, верно: `stream.rules` `requested`, `canReadContent` × 5, Б-13 `grep`;
  - **неверно:** `canCreate` «организатор» (блокер выше).
- **корень stream:**
  - три строки `group-admission`/`group-outsiders` → `group-participant` и `group-facts.collector` — верно (без `by`);
  - `passed-modules` по статусам — верно (`isPassed` + unfinished/active); `school-day` Santiago — верно (`lo` +1000, окно /4); `school-day` «пустая строка», «не дата» — верно (чтением);
  - `content-sync` 15 — верно; `stream-members` `idleSince` — верно; «удалён урок целиком» — верно; «терминальные — on_track» — верно;
  - `stream-progress` standing — частично (`moduleSign`);
  - чтением, верно: медиана → `duration-sample`, `graduatedAt` (якорь Ф3), `snapshot-diff` 7/8/11/12, `step-completion` «запись закрыта», `content-sync` «успех», `group-recipients`, `reinstatement`, `stream-launch`, `own-student`.

**Полнота:**
- Число тестов сходится с таблицей «Модули»: `CI=true bun test` даёт `platform/domain` 1134 (94 файла), `platform/kernel` 22. База `9c56124`: 2036 + 49 = 2085. По разделам суммы тоже сходятся: 2085 → 1156.
- Удалённых `it` без строки найдено: 0. Сверял по JUnit-отчётам базы и HEAD: 1117 имён исчезло или переименовано, 949 нашлись в `summary.md` и отчётах шагов автоматически. Из оставшихся 168 около 40 проверены вручную: все — строки `it.each` с перечнем значений или переписанные тесты.

**Не просмотрено:**
- около 128 из 168 нераспознанных скриптом имён (по виду — те же развёртки `it.each`);
- п. 3 сплошь не пройден: оставшиеся тесты смотрел выборочно (Policy-тесты, таблицы статусов в `*.ar.test.ts`, остатки литералов Def и фреймворка), а `student.ar.test.ts` (210 `it`) и `questionnaire.ar.test.ts` (89) — не целиком;
- комментарии в diff по CODE-04 не проверял.

**Проверки:**
- `CI=true bun test platform/domain`: 1134 pass; `platform/kernel`: 22 pass;
- база посчитана на копии `9c56124` (`git archive` в scratchpad);
- `bunx tsc --noEmit -p platform/domain`: 0 ошибок; `bunx biome check` по 91 изменённому файлу: чисто;
- 67 мутационных прогонов; `git -C <WT> status --short` в конце пуст.

**Кандидат в машинную проверку:** §7.12, якоря. Нужен скрипт трека: все пути и `it` из столбца «где покрыто» есть в «Якорях» и существуют в HEAD. Уровень — тест скрипта проекта; сверка оркестратором такое уже ловила (строка 841).

**Сомнение:** бриф, правило Policy «роли, которые код правила не различает, — одна строка (Б-6)». Из-за него удалены все три блокера. Предлагаю исключение: роль, которую пропускает соседнее правило той же Policy (админ, сам студент, организатор), остаётся отдельной строкой в каждом правиле, которое её не пропускает. Выгода — матрица ролей целиком у владельца, Ф5 может спокойно снимать UC-матрицы. Цена — 5–8 строк в тестах Policy. Предлагаю вернуть строки к рядам 430, 434, 436–437, 527, 552, 560, 637 и поправить бриф до Ф5.

**Навигация:** нет.
