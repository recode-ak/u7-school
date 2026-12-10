# Бриф Ф4: экраны и представления (профиль, карточка студента, отзывы, часовой пояс) + чистка мостов Ф3

**Трек:** `profile-cards_20261210` · [plan](./plan.md) · [spec](./spec.md) · [ux](./setup/ux.md) §1 · [brief-phase3](./brief-phase3.md). Режим — UI (`dmg-ui` v0.27.0) + чистка домена. Черновик — `dmg-tech-lead`, принят оркестратором (стратегических вопросов нет). Срезы идут по одному: red → автор → коммит.

## Границы

- **Входят:** `platform/ui/src/{profile,streams,peer-review}`; `frontend/{profile,streams,peer-review,mentoring}/{logic,chat}/src`; `frontend/app/src` (общие классы); `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и `__snapshots__`; домен и backend `stream`, `peer-review` (только чистка); `platform/ui/docs/profile.md`, `docs/state`.
- **Не трогать:** `dmg-core`/`dmg-ui` (блокеров пакета нет), `data/`, `roadmap/test-modes/*.case.js` (обновит Ф5), `conductor/`.
- **Режим:** 5 срезов = 5 коммитов при зелёном `bun run check` и `bun run docs:gen`. Порядок С1→С5; С2 и С3 зависят от С1 (параметры `profileReviews`), С4 и С5 независимы. Каждый срез удаляет свои мосты сразу.

## Решения брифа

1. **Один экран `studentCard`** (ux §1.2, вопрос 1-A): `stream-students.screen.ts` → `student-card.screen.ts` (`streams/view-stream-students`), `StreamStudentsScreenDef` → `StudentCardScreenDef`; `profileStudy` удаляется. Входы: А — «👥 Студенты» (`streamCard`, `student-enrolled.ncode`, `student-outcome.scode`, `stream-compare.scode` — меняют `StreamStudentsScreenDef.at` на `StudentCardScreenDef.at`), Б — «🎓 Студенчество» профиля.
2. **Params одним `v.strictObject`** (UI-19 запрещает union): `{streamId?, userId?, studentId?, showLeft?}`. Режим — по `userId`: есть — вход Б, нет — А (`streamId` обязателен; нет ни того ни другого — `StudentErrors.NOT_FOUND`). **Отклонение от ux §1.2:** ключ листания входа Б — `studentId` (запись), а не `streamId`: соседа даёт тот же `place.prevId/nextId`, у человека одна запись на поток.
3. **Читает карточка** (`getStudentProgress` одинаково для А и Б, `allowAll`, «всё всем»):
   - А: `getStream`, `getStreamProgress` (порядок, разбивка), `getStudentProgress`, `getUsersByIds`, `listReviewsAbout{userId: студент, scopeId: streamId, role: 'student'}` (декоративно; число = `reviews.length`).
   - Б: `getUserStudy` (порядок потоков, `summary`: «Учится с», «Последнее занятие», дни, ритм), `getStream` показанного потока (название, `canManage`, `canReinstate`), `getStudentProgress`, `listReviewsAbout`, `ProfileAchievements.load(…, 'student')` — кнопки окон «Менторство» и «Авторство» (`ProfileWindows.switches`).
4. **`getUserStudy.streams[]` сжимается до `{studentId, streamId}`.** Дубли (`title`, `enrolledAt`, `endedAt`, `status/cause`, `steps`, `studyMs`) есть в `getStudentProgress` и `getStream`. Читатель полей — только `profile-study.scode.ts:rowOf`. `ProfileAchievements` берёт `streams.length`; `summary` не меняется. Правка: `user-study.types.ts`, `user-study.dqs.ts`, backend `get-user-study.uc.ts`.
5. **`medianTimeMinutes`/`dominantCategory` удаляются из `StreamProgressRow`** (`stream-progress.types.ts`, `stream-progress.dqs.ts`, их тесты, фикстура `streams-students-world.test-kit.ts`). Читатель — `stream-students.scode.ts`, переходит на `card.*` из `getStudentProgress`. `StudentCardVo` остаётся (`learning`).
6. **Общий блок «статус и разбивка потока»** (`addSummary` из `stream-students.view.ts`) — класс `StreamBreakdownLines` в `frontend/app/src` (строки текста; образец — `study-status-lines.ts`), с тестом. Читают `studentCard` (А) и `profileMentoring`. `OUTCOME_LINES` переезжает туда.
7. **`RECIPIENT_ROLE` и `AUTHOR_ROLE`.** Копии `SIDES` (`review-cards.ts`, `profile-review-card.ts`) и `RELATIONS` (`review-received.ncode.ts`) держат и сторону автора. Добавить `AUTHOR_ROLE: Record<ReviewDirection, ReviewRole>` рядом с `RECIPIENT_ROLE` (`review.constants.ts`, экспорт `contract.ts`; тест рядом); `SIDES` — из пары констант, `RELATIONS` выводится из пары. `school-reviews.scode.ts` (`filter: { direction: 'student_mentor' }`) — фильтр репозитория, не трогать.
8. **Участие автора — только курсы** (ux §1.1, вопрос 3-A): `ParticipationVo.author` → `{courses}`; `ProfileAchievements`: автор = `courses > 0`, чтение `ListModulesUcDef` уходит; `ParticipationText` без «модулей».
9. **Менторство:** одно чтение `listReviewsAbout{userId, role:'mentor'}`; «Отзывов о менторе» = `reviews.length`, по потоку — отбор по `scopeId` в коде экрана. «Студентов: N» = `breakdown.total`. «👥 Студенты» — только `canManage` потока: `getStream` показанного потока декоративно (отказ — кнопка скрыта).
10. **Авторство:** `getCourseUsage(shown.courseId)` — только для показанной карточки; «Модулей» = `course.moduleIds.length` (CODE-05). Курсы — `listCourses{authorId}`. `getCourseUsage` → `visible: true` в этом срезе. Кнопка «Отзывы» автора не объявляется.
11. **Часовой пояс** — экран `timeZone` вместо `profileSettings` на механизме D-UI-159: `pick` (`row: {list:'zones', key:'timeZone', label:'city', line:'line', chosen:'current'}`, `uc: SetTimeZoneUcDef`), `write` (`primary: 'write'`, `input {timeZone}` с `trim` и проверкой зоны, как `knownZone`), представление `ScreenPresenter.of(def, { choices: { pick: 'numbers' } })` (образец — `questionnaire.view.ts`). Строку `line` («Уральск (UTC+5): Asia/Oral») собирает `load` через `TimeZoneChoices.rows(now, current)`. 10 зон → ряды 5+5. `customZone`, `resetZone`, `profileSettings` снимаются. «Сейчас» без зоны — «по времени школы (Уральск, UTC+5)»: школа = `TIME_ZONE_DATA[0]`.
12. **№ 21 (форма имени)** закрыт платформой Ф2 (D-UI-160). Код не правится; в С1 — один сквозной тест бота: в форме имени нет «Пример:» и «След.». Не получилось — эскалация.
13. **Тест-граница:** тексты — снимки примеров (`open-school-bot.preview.test.ts`), ветки — `.scode.test.ts`; `.view.test.ts` — только то, чего снимок не различает (ряды кнопок, ветвление по режиму). Литералов текста примеров в тестах нет (TST-09).

## Шаги (все срезы)

- **dmg-test-designer:** red — `.scode.test.ts` на `RuntimeKit`: `load`, доступность, исходы действий; точечные `.view.test.ts` по п. 13; примеры и снимки не пишет; тесты доменной чистки — удаление, а не red.
- **dmg-ui-author:** `Def` экрана и примеры → код → представление → реестры (`profile-codes.ts`, `streams-codes.ts`, `*-chat.views.ts`, `open-school-bot-*.ts`) → `bun run docs:gen`, `bun test -u` для снимков (читать diff `.snap`), `bun run check`.
- **Читаемость графа:** входы `studentCard` — `streamCard`, `profile`, `student-enrolled`, `student-outcome`, `stream-compare`; экран живёт в модуле `streams`, профиль ведёт на него действием `to` — проверить, разрешён ли переход между UI-модулями (`arch:check`) первым красным С2; иначе — через `start` сторис `viewStreamStudents` с адресом `userId`. Граф не покажет режим А/Б, условия доступности «Отзывы/Итог/Вернуть/Студенты», скрытые «Отзывы» автора — это в `description` экранов и именованных примерах. Числа узлов и рёбер до/после — в отчёт автора.

## Срезы

### С1. Отзывы по потоку и роли + карточка профиля (№ 17, № 21-проверка)

| Было | Станет | Где |
|---|---|---|
| `profileReviews {userId?, page}`; свои — `listMyReviews`, чужие — `listReviewsAbout`; шапка «потоков: M» из `getUserReviewStats` | `{userId, streamId, role, page}`; всегда `listReviewsAbout{userId, scopeId: streamId, role}`; `owner` и `streams` из данных уходят | `platform/ui/src/profile/view-profile/profile-reviews.screen.ts`, `frontend/profile/{logic,chat}/src/view-profile/profile-reviews.*` |
| `profile`: первая строка «Это твой профиль»/«Профиль пользователя», «📥 Отзывы мне»/«📥 Отзывы», число отзывов | без первой строки, без отзывов; `GetUserReviewStatsUcDef` из `reads`/`load` убирается; «⚙️ Настройки» — до С5 | `profile.screen.ts`, `profile.scode.ts`, `profile.view.ts` |
| три копии «направление → роль» | `RECIPIENT_ROLE`/`AUTHOR_ROLE` (решение 7) | `review-cards.ts`, `review-received.ncode.ts`, `profile-review-card.ts`, `review.constants.ts` |
| `getUserReviewStats`, `listMyReviews` | **удаляются** со схемой `UserReviewStatsSchema`, `ReviewsAboutDqs.stats()`, backend UC, тестами, регистрацией в `peer-review.module.ts`; `ReviewFilterSchema` остаётся | `platform/domain/src/peer-review/…`, `backend/peer-review/src/…` |

Тесты: `profile.scode.test.ts` — убрать ветки отзывов/первой строки; `profile.view.test.ts` — тест первой строки удалить (TST-08); `profile-reviews.scode.test.ts` — переписать под `{streamId, role}` (ветка `owner` уходит); тесты удаляемых UC и `ReviewsAboutDqs.stats` — удалить; `profile-review-card.test.ts` — роли через константы.

### С2. `studentCard` (ux §1.2, № 18)

| Было | Станет | Где |
|---|---|---|
| `streamStudents` и `profileStudy` | `studentCard`: А — шапка потока и «Студент i из N»; Б — рамка «Учится с…, Последнее занятие, Дней занятий, Недель с занятиями: 24 из 36» и «Поток i из N». Общие строки: «Поток», «Положение», «Зачисление», «Выпуск» (`graduatedAt`), «Шаги», «Проекты», «Время на шагах» (`studyMs`), «Последнее занятие», «Сейчас», «Отзывы: N»/«Отзывов нет», «Типичное время на шаг · категория» | `platform/ui/src/streams/view-stream-students/student-card.screen.ts`; `frontend/streams/{logic,chat}/src/view-stream-students/student-card.{scode,view}.ts` |
| `profileStudy`, `ProfileStudyView`, `study-data.ts`/`study-window-data.ts` | удалить; `profile.study` → `StudentCardScreenDef.at({userId})` | `platform/ui/src/profile/…`, `frontend/profile/…`, `profile-codes.ts`, `profile-chat.views.ts` |
| кнопки А: «👤 Профиль», «📋 Сравнить всех», «🚪 Показать/Скрыть выбывших», «⬅️ К потоку»; по праву «🎯 Итог», «↩️ Вернуть» | + «📥 Отзывы» (оба входа, при `reviews > 0`, → `profileReviews {userId, streamId, role:'student'}`); в Б — окна «🧭 Менторство», «✍️ Авторство»; «Итог/Вернуть/Прогресс/История» в обоих входах (`canManage`/`canReinstate` из `getStream`) | `student-card.screen.ts` |
| `StreamProgressRow.median*`, `dominant*` | удалить (решение 5) | домен и тесты |
| `getUserStudy.streams[]` | сжать (решение 4) | `user-study.*`, backend |

Тесты: `stream-students.scode.test.ts` → `student-card.scode.test.ts`: ветки А сохраняются; добавить Б (порядок потоков, соседи, режим по `userId`, окна, «Отзывы» при `>0`, отказ `getStream` → кнопки управления скрыты); `profile-study.scode.test.ts` удалить (поведение — в Б); `profile-windows.test.ts`, `window-card.test.ts` — пересмотреть; `study-outcome-text.*` — удалить, если нет читателей. `stream-students.view.test.ts` → `student-card.view.test.ts`: ряды кнопок и ветвление А/Б. Снимки: прежние примеры → `byStream*`, плюс `byPerson`, `byPersonFinished`, `byPersonLeft`, `withReviews`; `ProfileStudyScreenDef` убрать из `open-school-bot.preview.test.ts`. Домен: тесты полей-дублей `user-study.dqs.test.ts`, `get-user-study.uc.test.ts` — удалить (покрыты Ф3).

### С3. «🧭 Менторство» (ux §1.3, № 20)

| Было | Станет | Где |
|---|---|---|
| сводка только на первой карточке; корзины `outcomes`, `students` | сводка на каждой карточке: «Вёл потоков», «Идёт сейчас», «Студентов за все потоки», разбивка `summary.breakdown` (`StreamBreakdownLines`), «Отзывов о менторе»; карточка потока: название, статус, «Старт/Завершён», «Студентов» = `breakdown.total` + разбивка, «Отзывы: N»/«Отзывов нет» | `profile-mentoring.screen.ts`, `shared/mentoring-data.ts` (`OutcomeBucketVo` удалить), `profile-mentoring.{scode,view}.ts` |
| — | «📥 Отзывы» (→ `profileReviews {userId, streamId, role:'mentor'}`), «👥 Студенты» (→ `studentCard{streamId}`, только `canManage`), «🔎 Поток» (→ `streamCard`), окна | там же |
| `UserMentoringRow.outcomes`/`students`, `UserMentoringSummary.outcomes`, `OutcomeTally`, `OutcomeCountVo` | **удалить**; `breakdown` обязательный в строке и итогах | `user-mentoring.types.ts`, `user-mentoring.dqs.ts`, `get-user-mentoring.uc.ts` |

Тесты: `user-mentoring.dqs.test.ts` — «корзины исходов» удалить (счёт у `StreamProgressDqs`, инвариант — `stream-progress-summary.test.ts`); остаются «`breakdown` = `StreamProgressDqs`» и «сумма»; `get-user-mentoring.uc.test.ts` — без `outcomes/students`; `profile-mentoring.scode.test.ts` переписать: сводка на каждой карточке, отзывы по потоку, `canManage` → «Студенты», декоративность `listReviewsAbout`/`getStream`. `StudyOutcomeVo` остаётся.

### С4. «✍️ Авторство» (ux §1.4, № 19)

| Было | Станет | Где |
|---|---|---|
| курсы и модули; число потоков — `listStreams({})` по `moduleIds` | только курсы; «Курс N из M» при M>1; «Модулей», «Шагов», «Потоков проведено», «Школ», «Менторов» из `getCourseUsage` (декоративно; `listCourses` — обязательное) | `profile-authoring.screen.ts` (`authoring-data.ts`), `profile-authoring.{scode,view}.ts` |
| `getCourseUsage` `visible: false` | `visible: true` | `platform/domain/src/stream/stream/uc/get-course-usage.uc.ts` |
| `participation.author {courses, modules}` | `{courses}` (решение 8) | `participation-data.ts`, `profile-achievements*.ts`, `participation-text.ts` |

Тесты: `profile-authoring.scode.test.ts` — переписать (только курсы, `getCourseUsage` только для показанного, отказ декоративен, автор одних модулей окна не получает); `profile-achievements.test.ts`, `participation-text.test.ts`, `profile.scode.test.ts` — без модулей.

### С5. «🕐 Часовой пояс» (ux §1.5–1.6, № 22–23)

| Было | Станет | Где |
|---|---|---|
| `profileSettings` («⚙️ Настройки»: `setZone`, `customZone`, `resetZone`) | `timeZone` (решение 11); в `profile` кнопка владельца «🕐 Часовой пояс» | `platform/ui/src/profile/edit-profile/time-zone.screen.ts`, `edit-profile.story.ts`, `profile.screen.ts`, `frontend/profile/{logic,chat}/src/edit-profile/time-zone.*` |
| `TimeZoneChoices.list()` | `rows(at, current)`: `{timeZone, city, line, current}` | `time-zone-choices.ts` (+ тест) |

Тесты: `profile-settings.scode.test.ts` → `time-zone.scode.test.ts`: `load` (зона задана / нет / вне списка), `pick` и `write` остаются на экране и вызывают `setTimeZone`; `time-zone-choices.test.ts` — под `rows`; `profile-settings.view.test.ts` удалить. Снимки — `unset`, `set`, `custom`, `list`. Первым красным — «неизвестная зона в `write` даёт замечание, человек остаётся на экране» (ux §3 п.4). Не даёт — эскалация (запасной путь — доменная ошибка `setTimeZone`, правка контракта `user`).

## Сохраняемое поведение

- Карточка студента А: порядок, фильтр выбывших, `canManage`/`canReinstate`, «Итог → следующий студент», «Вернуть → та же карточка», тексты положения (`StudyStatusLines`).
- `profile`: имя («Без имени»), ник/подсказка «как связаться», «В школе с», участие; «✏️ Имя» только владельцу; окна по участию.
- Данные пользователей не меняются; миграций нет.

## Расхождения ux/spec с кодом

1. ux §2 «Профиль»: `listCourses` нужен `ProfileAchievements` («Автор — N курсов»).
2. ux §1.2 вход Б `{userId, streamId?}` — в коде `studentId` (решение 2).
3. ux §1.3 «Студентов за все потоки» = `summary.breakdown.total` (человек в двух потоках — дважды).
4. ux §1.5: без «Своя зона»/«По зоне школы» «зона не задана» из UI не восстановить (домен сброс сохраняет).
5. spec п.2: у владельца свои отзывы тоже через `listReviewsAbout` (`listMyReviews` удалён).
6. Описания экранов `profile`, `profileStudy`, `profileMentoring` устаревают — переписать.

## Правила

UI-11, UI-14, UI-19, UI-20, NM-01, CODE-02, CODE-04, CODE-05, DOM-04, DOM-18, API-05, ERR-07, TST-04, TST-08, TST-09; D-OS-7, D-UI-148, D-UI-154, D-UI-159, D-UI-160.

## Документы

- `platform/ui/docs/profile.md` — карточки, окна, `studentCard`, часовой пояс.
- `platform/domain/docs/stream.md` — `getUserStudy`, `getUserMentoring`, `StreamProgressRow` после сжатия; документ `peer-review` — `RECIPIENT_ROLE`/`AUTHOR_ROLE`, удаление `getUserReviewStats`/`listMyReviews`.
- `docs/state` — `bun run docs:gen` в каждом срезе; `CHANGELOG.md` — Ф5.
- `roadmap/test-modes/my-profile-recheck.case.js` — обновляет Ф5.

## Критерии приёмки

- **Гейт:** каждый из 5 коммитов — зелёный `bun run check`; рост числа тестов объяснён.
- **Грепы после Ф4 (пусто):** `StreamStudentsScreenDef|ProfileStudyScreenDef|ProfileSettingsScreenDef|OutcomeTally|OutcomeCountVo|GetUserReviewStatsUcDef|ListMyReviewsUcDef|UserReviewStats` по `platform frontend backend runners scripts`; `medianTimeMinutes` — только `StudentCardVo`/`learning`; карт `student_mentor:` вне домена и `school-reviews.scode`; `v.optional` у `breakdown` в `user-mentoring.types.ts`.
- **Поведение:** `studentCard` по входам А/Б — scode; текст — снимки; «Отзывы» — только при `>0`; «Студенты» менторства — только `canManage`; `getCourseUsage` — лишь для показанного курса, `visible: true`; зоны — `pick`/`write` на одном экране.
- № 17, 18, 19, 20, 21, 23 — срезы С1, С2, С4, С3, С1, С5; № 22 — кейс Ф5.

## Хвосты (вне границ)

- Ф3-хвосты (дубль подсчёта шагов, два определения «потока курса») — не трогаются.
- `TIME_ZONE_DATA[0]` как «зона школы» — неявная связь; появятся факты школы в `ProfileFacts` — вынести туда.

## Решения по ходу (оркестратор)

- **С1 + С3 — один коммит.** После С1 экран `profileReviews` недостижим (UI-07, `arch:check`): кнопки отзывов ушли из `profile`, вход дают карточки окон. С3 (менторство) меньше С2 и даёт вход первым; `StreamBreakdownLines` появляется в С3, С2 его переиспользует.
- Документа `peer-review` в `platform/domain/docs` нет — `AUTHOR_ROLE` и удаление UC видны в `docs/state`.
- **С2:** `ProfileAchievements`/`ProfileWindows` → `fe-app` (не связь `fe-streams → fe-profile`). Вход из `streams` в окна профиля — сторис `viewMentoring`/`viewAuthoring`/`viewReviews` со стартом-окном (UI-03 пускает только на старт, UI-35 — свои экраны), экраны окон → `profile/shared` (NM-01).
- **На ревью С2:** положение записи во входе Б — `StandingMarks.standingOf` (копия классификации, DOM-18?); у выбывшего в `byPersonLeft`/`byStreamLeft` видны текущие проект и урок (ux: «Сейчас» — только живое участие); имя теста в `student-progress.dqs.test.ts` («строки списка»).
- e2e `streams-group` упал по таймауту хука под нагрузкой (load 8) — ловушка K-20261124-qllg; отдельно и на повторе зелёный.
- **С4+С5 — один коммит** (оба малые, общие файлы профиля). Строка `UTC` в списке — «UTC»; «по времени школы» — из первой строки списка; кнопка `write` скрыта (как «Ответить» анкеты).
- **На ревью С5:** неизвестная зона открывает мини-форму повторного ввода — пока она жива, число текстом идёт ей, а не выбору (механизм `dmg-ui`, так было и с `customZone`); «зона не задана» из UI не восстановить.
