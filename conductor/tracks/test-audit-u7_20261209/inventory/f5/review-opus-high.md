# Ревью Ф5 — `dmg-reviewer`, Opus high

Постановка — `prompt-review.md`; diff `324cd7e..a14374432`; worktree отдельный; 17 мин, 117 вызовов, ≈ 242k токенов. Вердикт оркестратора: blocker 1 повторён мутацией (`canDecideRequests: isMentor || isSchoolOrganizer()` — 1216 pass по `backend/stream` и домену stream); остальные — по мутациям ревьюера (на базе роняет удалённый тест).

## Находки

| # | ID | файл:строка | суть | severity |
|---|---|---|---|---|
| 1 | §7.5, урок 13 | `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts:122`; summary «Ф5 · stream/stream» `get-stream.flags` «4 роли оба false» | удалены «организатор школы», «чужой ментор», «гость»; ссылка на `stream.policy` `canDecideRequests` неверна — UC считает `canDecideRequests`/`canReinstate` сам по `isMentor` (`get-stream.uc.ts:73-74`). `|| isSchoolOrganizer()` — 0 fail во всём репо; `canReinstate: (isMentor || isSchoolMentor()) && …` — тоже | blocker |
| 2 | §7.1, §7.5 | там же, `it.each<Status>` 3 статуса (`canReinstate`) | ссылка на `student.rules` неверна: UC вызывает `stream.isRunning()`; `stream.isRunning()` → `!stream.isEnrolling()` — 0 fail во всём репо | blocker |
| 3 | урок 13, §7.1 | `backend/course/src/step/uc/get-steps-by-lessons.uc.test.ts`; строка «автор модуля получает draft и archived…, ментор — только published» | подмена правила `get-steps-by-lessons.uc.ts:75` `canSeeUnpublished` → `canReadStepBody` — 0 fail во всём репо | blocker |
| 4 | §7.1, §7.13 | `backend/course/src/module/uc/get-module.uc.test.ts`; «опубликованный модуль: проекты-черновики видит автор, студент — нет» | D1, D2 — оба на черновом модуле; `viewFor(decision.allowed || module.isPublished())` (`get-module.uc.ts:48`) — 0 fail | major |
| 5 | §7.1, §7.13 | `backend/stream/src/stream/uc/get-stream-enrollment-key.uc.test.ts`; «завершённый поток — слово читается» | причина не из § 5.1; `if (!stream.isEnrollmentKeyEditable()) return ok({})` — 0 fail | major |
| 6 | §7.13 | `remove-stream-topics.job.test.ts`, `mark-stream-topic-finished.er.test.ts` | из `it.each(rejected, unavailable)` оставлен `rejected`; код делит `=== 'foreign'` и прочие (`remove-stream-topics.job.ts:48`, `mark-stream-topic-finished.er.ts:41`), владельца ниже нет; `|| reason === 'unavailable'` — 0 fail | major |
| 7 | §7.1 | `summary.md:1094`, `decisions-wish.md:41`; строка Б-8 `get-respondent-view` | не обновлены после `8ad9d92` («отказ пользователей» возвращён; схема выхода — тестом) | minor |
| 8 | §7.15 | `summary.md:37-38`, заголовки `:1078`, `:1143`, шапки `decisions-{wish,questionnaire}.md` | после `8ad9d92` questionnaire 70, wish 69 | minor |
| 9 | §7.1 | summary stream/stream, `get-stream-step` «замок … в обоих порядках» | обоснование «иначе `records[0]` не ловится» неверно (`seedStudents` перезаписывает по uuid); мутации живы и на базе | minor |
| 10 | §7.13 | `inactivity-sweep.job.ts:35` `findByIds(streamIds.slice(0,1))`; `list-modules.uc.ts:54` → `canReadStepBody`; проводка `OwnStudentDqs.inStream` | пробелы до фазы — дописать в `T-DEBT-27` | minor |
| 11 | §7.3, урок 7 | `skip-clarification.uc.test.ts:98`, `go-back.uc.test.ts:63`, `keep-answer.uc.test.ts:80` | литерал Def `expect(error.kind).toBe('conflict')` | minor |
| 12 | §7.8 | `backend/questionnaire/src/questionnaire.module.test.ts:50` | вторая команда `dispatch` (`getQuestionnairesByUser`) — сценарий UC | minor |
| 13 | CODE-04 | `backend/user/src/user/uc/get-telegram-addresses.uc.test.ts:15` | комментарий-история «Раньше жил в `user.module.test.ts`…» | minor |
| 14 | §7.15 | `decisions-wish.md:94` | «Дыра (малая) `isCreatedAfter`» устарела — тест есть (`wish.ar.test.ts:284`) | minor |

## Б-1 поимённо

- **stream/student.** approve, decline (`canDecideRequest`), reinstate (`canReinstate`) → `student.policy.test.ts`: `mentorOnly` → `mentorOrAdmin` роняет «админ, не ментор потока — denied»; `+ isSelf` — «сам студент — denied». list-enrollment-requests → `canDecideRequests + isAdmin` — домен. dismiss, keep, list-alumni-review → `canDecide + ментор школы` — домен и 8 UC.
- **stream/stream.** edit-stream, enrollment-key → `canEdit + isSchoolMentor` — домен; read-stream, sync, preview → `canManage + организатор` — домен и flags; lesson-steps → `canReadContent` — домен и UC. **get-stream.flags — 0 fail (находка 1).**
- **groups** (approve, decline, exclude, get-join-request) → `canDecide + ментор` — домен и UC.
- **course.** get-lesson, get-step → `canSeeUnpublished`: `+ isSchoolMentor` — только UC get-step ×2 (дыра домена 1, `T-DEBT-27`); `+ hasAuthorRole` — домен. **get-steps-by-lessons — 0 fail (находка 3).**
- **peer-review.** get-campaign-recipients «посторонний» → `isWindowAuthor + участник окна` — домен; ветка `myRole === undefined` маскирует (известно).
- **questionnaire.** answer, go-back, keep-answer, skip «чужой» → `isRespondent`: `|| !isAdmin()` и `|| isAdmin()` — домен и UC.
- **wish, user** — строк матрицы ролей не удаляли.

В каждом UC с удалённой матрицей — один denied с «ничего не записано» и по одной ошибке на правило.

## Выборка, smoke, полнота

- «Где покрыто»: ≈ 56 из ≈ 228 (≈ 24 %): student 14/57, stream 15/72, groups 5/14, course 10/20, user 5/11, wish 7/26, peer-review 5/11, questionnaire 7/15; мутацией 32 (15 по ролям, 17 прочих). Неверно — находки 1–7; частично — 9; остальные верно.
- Smoke: шесть модулей на json-репозиториях во временном каталоге; `dossier` без файла — верно (нет UC, ER, Job); мутация сборки роняет smoke в questionnaire, peer-review, stream, wish.
- Направление: снизу удалены только `WishAr.create` (Б-13) и проверки `subscribe`/`on` (Б-7).
- Полнота: 218 удалённых `it`, без строки — 0.
- Не просмотрено: ≈ 76 % строк (в основном stream/stream: sync, preview, progress, stream-students, edit-stream), «добавить ветку» в `list-*` UC stream, `it.each` с умолчанием — выборочно.

## Сомнение ревьюера и кандидат в скрипт

- Деление без владельца ниже (причины порта в ER/Job, признаки UC мимо Policy): «строка на класс» оставляет жить «добавить элемент в соседнюю ветку» → таблица значений остаётся у владельца деления целиком. Принято оркестратором — урок 16 брифа.
- Операторы `diff-mutants.ts`: «подмена правила той же Policy» (`rules.X` → `rules.Y`), «`|| <роль соседнего правила>`», «добавить литерал союза в `=== 'x'`» — все blocker этого ревью такого рода.

## Повторное ревью правок (Opus high, 5 мин, 114k)

Находки 1–6 и 11–13 закрыты: 12 мутаций, каждая роняет возвращённый `it`; числа и строки `summary.md`, T-DEBT-27 «вне операторов скрипта» подтверждены мутациями. Error нет; minor доправлены автором: дубль строки `чужой ментор` = `студент` (один субъект в `stream-uc.fixture.ts`), строка `enrollment` у `canReinstate` (повтор теста «признак «идёт» — от Ar»), комментарий о «одном обработчике» в `remove-stream-topics.job.test.ts`, половина «автор» и история в имени `get-steps-by-lessons`; арифметика «Пилота ролей» поправлена (строка «ментор школы, не потока» — новая, не возврат: её одну роняет `canReinstate: (isMentor || isSchoolMentor()) && …`).

Сомнение ревьюера: в `stream-uc.fixture.ts` `student`, `otherMentor`, `guestRole` — один субъект под разными именами, строки матриц дублируют друг друга незаметно → к Ф6–Ф8 (кандидат в скрипт: строки `it.each` с одинаковым субъектом).
