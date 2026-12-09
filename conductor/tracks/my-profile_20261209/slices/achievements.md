# Бриф среза: profile/achievements

Фаза 9 трека `my-profile_20261209` («Окна достижений и «Отзывы»»), режим «По образцу Ф8». Образец — `slices/profile-card.md`. Ссылки `файл:строка` — на HEAD `6d949bdc6`. Граф до среза (`.dmg/graph.json`): 666 узлов, 1159 рёбер.

Уровни тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3, § 5.1; `dmg-ui` `story-screen-notification-run.md` § 9). Граничные случаи задаются классами входа, а не значениями. Не тестируем:
- приём и отказ `picklist`, схему входа, свойства Def (`visible`, `callers`, `type`), `error.kind`;
- состав модуля, набора и приложения (DOC-11 и `arch:check`); `scripts/ui-app-test-scanner.test.ts` запрещает читать Def как данные;
- payload и тексты чужого уровня: домен, `ReviewCardText` (его строки — тест peer-review), `StudyOutcomeText` (тест Ф8), `PersonLabel`, `ContactLinks`;
- поведение фреймворка: мастер, листание, `ViewRows`.

В коде и тестах запрещены ссылки «Р-N», «Q-N», «бриф» (CODE-04). `D-NN` пишем в первом предложении JSDoc. Моки — `mock<X['method']>`. Вне слоёв домен виден только через `contract.ts` (ARC-04). Типы — в `*.types.ts`. ООП: класс с зоной ответственности; свободная функция — только с обоснованием. `dmg-core` и `dmg-ui` не правятся. После правки экранов и Def — `bun run graph && bunx dmg-core docs gen`.

## Расхождения spec и плана с кодом

1. **Состав окна «Учёба».** Spec, абзац «Окно «🎓 Учёба» (`passport`)», вкладывает в окно «Вёл потоков: N» (через `listStreams`) и «Отзывов получено». После решения 11 и ФР-7 окон три. Поэтому «вёл потоков» уходит в «Менторство» (из `getUserMentoring`), «Отзывов получено» уже стоит на карточке. В «Учёбе» их нет. Правка spec — за orchestrator.
2. **Имя экрана `reviewsAbout`** (план Ф9) — рабочее. По правилу префикса модуля (`process/naming.md:42`, как `ProfileSettingsScreenDef`) Def — `ProfileReviewsScreenDef` (`profileReviews`). Так же окна: `ProfileStudyScreenDef` (`profileStudy`), `ProfileMentoringScreenDef` (`profileMentoring`), `ProfileAuthoringScreenDef` (`profileAuthoring`). Слово «passport» из spec не используем.
3. **Гипотеза C-DEBT-80 про `streams.findAll` со снимками контента не подтверждена.** `getUserStudy` читает `streams.json` так же полностью (`stream.json-repo.ts:35-40`, `rows()` на `:78-81`). Разбор — раздел «C-DEBT-80».
4. **Описание `ListMyReviewsUcDef` устарело.** `list-my-reviews.uc.ts:7-11`: «Ждёт модуль «Мой профиль»; в UI peer-review не используется». Фраза правится вместе с `visible: true`.
5. **Греп-критерий Ф8 №7** про `getUserMentoring` («пуст в `frontend/profile`») после Ф9 неверен: код окна «Менторство» его называет. Критерий уточняется (раздел «Критерии приёмки»).
6. **Шапка «Отзывов: N · потоков: M»** (ФР-8) берёт `M` из `getUserReviewStats` (`visible` у него уже стоит), а не считается из списка второй раз.

## Границы

**Создаётся:**
- Описание, `platform/ui/src/profile/view-profile/`: `profile-study.screen.ts`, `profile-mentoring.screen.ts`, `profile-authoring.screen.ts`, `profile-reviews.screen.ts`.
- Описание, `platform/ui/src/profile/shared/`: `study-window-data.ts`, `mentoring-data.ts`, `authoring-data.ts`.
- Код, `frontend/profile/logic/src/view-profile/`: `profile-study.scode.ts`, `profile-mentoring.scode.ts`, `profile-authoring.scode.ts`, `profile-reviews.scode.ts`, `profile-review-card.ts` (+ `.types.ts`), `profile-windows.ts` (+ типы), тесты рядом, дополнения `profile-world.test-kit.ts`.
- Канал, `frontend/profile/chat/src/view-profile/`: `profile-study.view.ts`, `profile-mentoring.view.ts`, `profile-authoring.view.ts`, `profile-reviews.view.ts`, тесты рядом.
- Тест `runners/u7-bot/tests/e2e/profile.e2e.test.ts` — дописывается (Ф8 уже создал файл).

**Правится:**
- `platform/ui/src/profile/profile.ui-module.ts`: `screens` + 4.
- `platform/ui/src/profile/view-profile/view-profile.story.ts`: `screens` + 4, `description`.
- `platform/ui/src/profile/view-profile/profile.screen.ts`: 5 действий, примеры; данные карточки не меняются.
- `platform/ui/src/index.ts`: экспорты.
- `frontend/profile/logic/src/profile-codes.ts`: 4 загрузчика.
- `frontend/profile/logic/src/view-profile/profile.scode.ts`: `actions`, `availability`.
- `frontend/profile/chat/src/view-profile/profile.view.ts`: ряды кнопок.
- `frontend/profile/chat/src/profile-chat.views.ts`: 4 вида.
- `frontend/profile/chat/package.json`: зависимость `@u7-scl/fe-peer-review-chat` (ARC-14).
- Домен — только `visible: true` у `get-user-mentoring.uc.ts` (после `callers`, `:20`), `list-reviews-about.uc.ts:19`, `list-my-reviews.uc.ts:19`, плюс JSDoc `list-my-reviews.uc.ts:7-11`.
- Тесты затронутых файлов (раздел «Судьба существующих тестов») и `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap`.
- Документы — раздел «Документы».

**Не трогать:** `backend/**`, остальной `platform/domain`, `frontend/{streams,mentoring,courses,learning,peer-review,school,questionnaire,home}` (при решении Q-1 — одно исключение), `node_modules/dmg-core|dmg-ui`, `data/`, `conductor/`, оболочку раннера вне перечисленного.

## Решения брифа

**Р-1. Окна и «Отзывы» — экраны сторис `viewProfile`, а не новые сторис.**
- `screens` сторис: карточка + `profileStudy`, `profileMentoring`, `profileAuthoring`, `profileReviews`. Образец — `viewStreamStudents` (второй экран той же сторис: `platform/ui/src/streams/view-stream-students/*.story.ts`).
- Основание: UI-03 разрешает переход действия только на экран общей сторис или на `start` сторис из `leads`. Один `start` у сторис — карточка; три окна и «Отзывы» стали бы тремя-четырьмя сторис с одним экраном и одной целью «узнать, кто человек» без своей записи UC (признаки сторис, `frontend-layers.md` п. 7).
- «Назад» окна — автокнопка беседы (в карточку). Исходов и выходов у окон нет.
- Переиграть: каждое окно — своя сторис в `leads` (+ 3–4 сторис в графе, у каждой `start` и `UI-24`).

**Р-2. Адреса.**
- Окна: `params: { userId: F.uuid }` (обязателен). Окно строки не делит по владельцу: ux § 9 — свои и чужие строки одинаковы. Карточка ведёт `Window.at({ userId: data.person.uuid })`.
- Отзывы: `params: { userId?: uuid, page: int ≥ 0 }`. Своё — `at({ page: 0 })`, чужое — `at({ userId, page: 0 })`. Своё/чужое — то же правило, что у карточки: `(params.userId ?? subject.uuid) === subject.uuid`.
- Субъект нужен только `profileReviews`; тип — `ProfileSubject`. Окна — `ScreenCode<Screen>` без субъекта.

**Р-3. Достижения: открытый набор.**
- `ACHIEVEMENT_KINDS` остаётся (`platform/ui/src/profile/shared/achievement-data.ts`). Источник — `ProfileAchievements` (`profile-achievements.ts`): студент = записи `getUserStudy`, ментор = `listStreams({ mentorId })`, автор = `listCourses`/`listModules` с `authorId` (+ `status: 'published'` у модулей).
- Эти чтения карточка делает с Ф8 (`profile.scode.ts:69-77`). `getUserMentoring` карточка по-прежнему не зовёт: достижение «ментор» строится без него, окно читает его само.
- Новый класс `ProfileWindows` (код модуля) хранит `Record<AchievementKind, имя действия карточки>`. Из него `ProfileScreenCode.availability` строит кнопки окон (`Visible.when(data.achievements.includes(kind))`). Новый вид в `ACHIEVEMENT_KINDS` без окна — ошибка `tsc`.
- Добавление «капитана»: значение набора, слово в `ACHIEVEMENT_WORDS` (`profile.view.ts:12-16`), источник в `ProfileAchievements`, строка в `ProfileWindows`, действие и экран окна, загрузчик. Карточка, `PersonVo`, строки не перестраиваются.
- Нет данных — нет достижения, нет кнопки. Это свойство `ProfileAchievements` и `availability`, а не окна.

**Р-4. Кнопки карточки.** Пять новых действий в `profile.screen.ts`:

| Действие | Подпись | Показывать, когда | Куда |
|---|---|---|---|
| `study` | 🎓 Учёба | есть достижение `student` | `ProfileStudyScreenDef.at({ userId })` |
| `mentoring` | 🧑‍🏫 Менторство | `mentor` | `ProfileMentoringScreenDef.at({ userId })` |
| `authoring` | ✍️ Авторство | `author` | `ProfileAuthoringScreenDef.at({ userId })` |
| `myReviews` | 📥 Отзывы мне | владелец и `reviewsReceived !== undefined` | `ProfileReviewsScreenDef.at({ page: 0 })` |
| `reviews` | 📥 Отзывы | не владелец и `reviewsReceived !== undefined` | `ProfileReviewsScreenDef.at({ userId, page: 0 })` |

- «Отзывы» видны и при `reviewsReceived = 0`: без этого пустое состояние ФР-8 недостижимо. Условие общее для «своих» и «чужих» — одно правило.
- `rename` и `settings` — как в Ф8 (`Visible.when(data.owner)`, `profile.scode.ts:48-53`).
- Данные карточки (`data`) не меняются.

**Р-5. Ряды кнопок (`ViewRows`) — делаем в Ф9.** Решение по сомнению автора Ф8 (`profile-card.md:470`).
- Основание: у владельца кнопок становится до шести (две правки, три окна, «Отзывы мне»; ux ориентир — до четырёх), и это первая фаза, где столбец реально длинный. Позже (Ф10: «Написать через бота», Ф11) к ним добавятся ещё. Цена сейчас — одна строка в виде; отложить дороже: раскладку придётся переделывать при каждом росте.
- В `ProfileView` (`profile.view.ts:68-73`): `ViewRows.of(kit.options).join('me', ['rename', 'settings']).join('windows', ['study', 'mentoring', 'authoring']).options`. «Отзывы» и ссылки остаются отдельными строками.
- `join` берёт только названные и присутствующие варианты, скрытые пропускает. Ф10 и Ф11 добавляют имена в существующие `join` или новый ключ, не переписывая вид.
- Риск: три подписи в ряд (особенно «🧑‍🏫 Менторство») на узком экране Telegram усекаются. Проверяется на ручной панели Ф12; запасной вариант — два ключа ряда (`study`+`mentoring`, `authoring` — со своим). Подписи спеком заданы, не сокращаем.
- Тест: один на `ProfileView` по образцу `enrollment-requests.view.test.ts:85-88` — у `rename`/`settings` общий ключ `row`, у трёх окон общий и другой, у `reviews` и `myReviews` ключа нет.

**Р-6. Окно «🎓 Учёба» (`profileStudy`).**
- Чтение одно, обязательное: `getUserStudy { userId }`. Отказ — отказ экрана.
- Данные:
  - `rows[≤ STUDY_WINDOW_ROWS_SHOWN = 10]`: `{ title?, status, cause?, enrolledAt, endedAt?, steps?: { completed, total }, studyMs? }` и `more: int` (порядок как у UC: живые первыми, затем свежие);
  - `since?`, `lastStudyAt?`, `studyDays?`, `rhythm?: { periodWeeks, activeWeeks, longestStreak }` — поля UC как есть.
- В данные не идут `percent` (процентов нет по spec; `ProgressVo` его даёт: `student.types.ts:83-90`), `studentId`, `streamId`.
- `endedAt` у ушедших (`abandoned`) не берётся: он приблизительный, дата ухода не хранится (`user-study.types.ts:21-23`). Решает код — вид слов о причинах не знает.
- Предел 10 строк — запас до лимита сообщения Telegram (4096 знаков, три строки на поток). У человека на проде записей единицы.
- Вид (факт, без оценки; строка без данных скрыта):
  - заголовок «🎓 Учёба»;
  - «📚 Потоки:» и на поток «• «название» — исход» (слова — `StudyOutcomeText`; поток не найден — «поток не найден»), строкой ниже даты «с … до …» (по зоне места), «шагов: k из n», «время на шагах: …»; «… и ещё N»;
  - группа итогов: «📅 В учёбе с», «🕐 Последнее занятие», «📆 Дней занятий: N»;
  - ритм — одной строкой «🗓 Недель с занятиями: a из p · самая долгая серия: s», только при наличии `rhythm` (домен отдаёт его от 4 недель).
- Данных нет (участий нет): «Участий в потоках пока нет.» и ничего больше.
- Время — класс `StudyDuration` (`Q-1`); числа и склонение «недель» — `CountedNoun` (`fe-app`), при нехватке формы — константа в виде.
- Даты показываются по зоне читателя (D-90), а счётчики дней и недель считает домен по зоне школы (spec): это допущение записано в рисках.

**Р-7. Окно «🧑‍🏫 Менторство» (`profileMentoring`).**
- Чтения: `getUserMentoring { userId }` (обязательное; ровно один раз), `listReviewsAbout { userId }` (декоративное).
- Данные:
  - `total` — потоков вёл; `byStatus: { status, count }[]` — по статусам потока в порядке набор → идёт → завершён → архив, нулевые не отдаются;
  - `since?` — старт первого потока; `until?` — только если каждый поток завершён (последнее `completedAt`);
  - `people?` — различных студентов; `outcomes[]` — исходы всех студентов (`OutcomeCountVo` как есть);
  - `streams.rows[≤ MENTORING_ROWS_SHOWN = 5]`: `{ title, status, startDate, completedAt?, students, outcomes[] }`, `more`;
  - `reviewsAsMentor?: int ≥ 1` — число отзывов с `direction === 'student_mentor'` среди `listReviewsAbout`; 0 или отказ чтения — поля нет.
- В данные не идут идентичности студентов (их нет и в UC), `streamId`.
- Вид: заголовок; «Вёл потоков: N» и разбивка по статусам словами `StreamStatusMarks.label` (`fe-app`); период; «Студентов всего: N»; исходы строкой на корзину «пройден — 8» (`StudyOutcomeText`); потоки (название, статус, даты, студентов, корзины); «Отзывов как ментору: N».
- Без сравнений, мест и процентов.
- Цена: при значимом росте `students.json` дороже `getUserStudy`, но запрос идёт только при открытии окна. Разбор — раздел «C-DEBT-80».

**Р-8. Окно «✍️ Авторство» (`profileAuthoring`).**
- Чтения обязательные: `listCourses({ authorId })` (без `status` — опубликованные, `list-courses.uc.ts:12-13`) и `listModules({ authorId, status: 'published' })`. `limit` не задаём (`listModules` режет до отбора видимых). Отказ любого — отказ экрана: окно и есть эти данные, частично показывать его нельзя.
- Данные: `courses: { titles[≤ 10], total }`, `modules: { titles[≤ 10], total }`. Больше десяти — «… и ещё N». Описание, этапы курсов и `status` не идут (`stages` в ответе тяжёлые).
- Вид: «📚 Курсов: N» и список названий, «🧩 Модулей: N» и список; пустой список скрыт. Оба пусты — «Опубликованных курсов и модулей пока нет.»

**Р-9. Экран «Отзывы» (`profileReviews`).**
- Чтения:
  - свой — `listMyReviews {}` (без `filter`), чужой — `listReviewsAbout { userId }`; оба — один список «новые сверху»;
  - `getUserReviewStats { userId }` (декоративное: нет — без «· потоков: M»);
  - для показанной страницы: `getReviewOccasions { campaignIds: [campaignId] }`, `getUsersByIds` (автор, адресат, ментор повода), `getStream { streamId: scopeId }` (название и старт потока).
- Один отзыв на страницу; номер больше последнего — последний (как `school-reviews.scode.ts`: `index = min(page, total - 1)`).
- Листание — действия `prev`/`next` с `Availability.hidden()` на краях; `done` → тот же экран с `page ± 1` и тем же `userId`. Образец — `school-reviews.scode.ts:34-47` и `school-reviews.view.ts:27`.
- Отказ чтений: все, кроме `getUserReviewStats` и `getStream`, — отказ экрана (как `schoolReviews`). Поток не найден → карточка без названия и «Учёба с» (`ReviewCardText` это умеет).
- Данные: `owner`, `review?: ReviewCard`, `index`, `total`, `streams?`. `ReviewCard` — общий фрагмент `platform/ui/src/peer-review/shared/review-card.ts`.
- Вид: заголовок «📥 Отзывы мне» / «📥 Отзывы»; «Отзывов: N · потоков: M» (без `M`, если нет); при N > 1 — «· i/N» (как у школы); карточка — `new ReviewCardText(LocalZone.of(context.timeZone)).appendTo(text, card)` из `@u7-scl/fe-peer-review-chat/public` (как `school-reviews.view.ts:21-24`); ряд `pages` из `prev`/`next` через `ViewRows`.
- Пусто: своё — «📭 Тебе пока не написали ни одного отзыва.»; чужое — нейтрально «📭 Отзывов об этом человеке пока нет.» (пол неизвестен).
- Автор отзыва виден: снимок отдаётся целиком (Q-1 брифа `reviews-about` = А).

**Р-10. Сборка карточки отзыва.**
- `ProfileReviewCard` (логика профиля) собирает `ReviewCard` из снимка, повода, имён и потока. Состав: шапка повода (контекст, поток, ментор, «учёба с» — старт потока, если он не позже итога), автор (роль и исход автора для автора-студента), адресат (роль по направлению; статус — только если адресат — субъект повода, `subjectOutcome`).
- Статус одногруппника-адресата из состава потока не читаем (`getStreamMembers` — лишнее чтение).
- Вариант B (общий `ReviewCardOf` из `peer-review` в `fe-app`) вне границ — `Q-2`.
- Это третья копия сборки (`school-reviews.scode.ts:152-164`, `frontend/peer-review/logic/src/read-scope-reviews/review-cards.ts`) — кандидат в долг (ID выдаёт orchestrator).

**Р-11. Решения о человеке — методом-вопросом `Ar` (DOM-18).** В Ф9 новых решений о субъекте нет.
- «Свой профиль» — сравнение `uuid`, а не состояние записи. Субъект остаётся `ProfileSubject = { uuid }` (`profile-subject.types.ts`). Достижения — из ответов UC.
- Если понадобится решить по записи субъекта — вопрос у `UserAr` (как `isNameDefault()` в `home-subject.types.ts:9-10`): `ReadonlyAr` не имеет геттеров, только методы-вопросы и `snapshot()`/`view()`.
- Чужие люди в Ф9 приходят DTO (`UserView` через `getUser`), и признак временного имени читается как поле `PersonVo.nameSource` — это показ, не решение.

**Р-12. Слова исхода (пункт 8).** Новых копий Ф9 не добавляет: окна «Учёба» и «Менторство» берут `StudyOutcomeText` (`frontend/profile/chat/src/shared/study-outcome-text.ts`).
- Три места слов исхода: `study-outcome-text.ts` (все исходы участника), `frontend/streams/chat/src/choose-next/outcome-words.ts:7-11` (три итога модуля, уведомление), `frontend/app/src/study-status-lines.ts:17-19` (эмодзи-строки с «Модуль пройден…»).
- Срез им не мешает. Сводить после Ф9, не раньше: после слияния `main` с `test-audit-u7`, которому принадлежат `frontend/streams` и общие тексты. Место — `fe-app`: общая таблица слов исхода, `OutcomeWords` и `StudyOutcomeText` становятся тонкими обёртками или удаляются. Запись — в Ф12 (кандидат в долг).

**Р-13. Второй «понедельник» (`mondayOf`) — откладываем.**
- `HistoryCalendar.mondayOf` (`frontend/mentoring/logic/src/view-student-history/history-calendar.ts:109-112`) работает над строкой дня в зоне места и не знает моментов; `SchoolDay.weekNumber` (`school-day.ts:129-131`) принимает момент и зону школы.
- Выровнять — значит дать общему коду `LocalZone` (`platform/kernel`) вопрос «понедельник дня» и перевести на него `HistoryCalendar` и домен. Это правка `kernel`, `frontend/mentoring`, домена — вне границ Ф9 и без пользы для окон.
- Ф9 `frontend/mentoring` не трогает. Остаётся строкой «Дубль вне границ» в отчёте и в «Для хвостов приёмки»; естественный момент — Ф11 (там правится вид истории студента).

**Р-14. `visible: true`** (UI-11 требует вызывающего экрана): `getUserMentoring` — окно «Менторство»; `listReviewsAbout`, `listMyReviews` — `profileReviews` (и `listReviewsAbout` в «Менторстве»).

**Р-15. Генератор:**
```
bun run gen screen profile view-profile profile-study --write
bun run gen screen profile view-profile profile-mentoring --write
bun run gen screen profile view-profile profile-authoring --write
bun run gen screen profile view-profile profile-reviews --write
bun install
```
Затем руками: `profile-codes.ts`, заполнение заглушек, экспорты, подключение видов, зависимость `fe-peer-review-chat`. Заглушки `TODO`/`load` — `arch:check` красный (UI-13), пока не заполнены.

## Шаги

1. **`dmg-test-designer` (Sonnet, high) — Red.** Команды Р-15 (каркас с заглушками), тесты и тестовые данные по таблице «Сценарии тестов и владельцы», правки существующих тестов по «Судьбе существующих тестов». Подтвердить красный прогон по каждому новому и изменённому файлу. Удаления — строкой «что защищал → где покрыто».
2. **`dmg-ui-author` (Sonnet) — Green.** Def окон и «Отзывов»; действия карточки; коды, `ProfileWindows`, `ProfileReviewCard`; виды; ряды кнопок; `visible: true` в трёх Def + JSDoc; подключения; `bun install`. Затем `bun run check`, `bun run arch:check`, `bun run graph && bunx dmg-core docs gen`. Числа узлов и рёбер до/после — в отчёт.
3. **`dmg-reviewer` (Opus, high).** Сверка по рёбрам графа среза, чеклист `frontend-tasks-status.md` § 5, ux § 9 (строки владельца и других одинаковы; факты без оценок), приватность, UI-32, DOM-18, удаления тестов по таблице.

## Было → станет

### Описание (`platform/ui`)

| Было | Станет |
|---|---|
| `ProfileUiModuleDef.screens`: `profile`, `profileSettings` (`profile.ui-module.ts:16-19`) | + `profileStudy`, `profileMentoring`, `profileAuthoring`, `profileReviews` |
| `ViewProfileStoryDef.screens: [ProfileScreenDef]` (`view-profile.story.ts:22-25`) | + 4 экрана (Р-1); `description` дополняется окнами и отзывами |
| `ProfileScreenDef.actions`: `rename`, `settings` (`profile.screen.ts:121-142`) | + `study`, `mentoring`, `authoring`, `myReviews`, `reviews` (Р-4); `data`, `reads`, `params` без изменений; примеры `own`, `other`, `manyStreams` содержат достижения — снимки получают кнопки |
| — | `ProfileStudyScreenDef`: `params { userId }`; `reads [GetUserStudyUcDef]`; `data` Р-6; примеры `full`, `minimal` (только `since`), `empty` |
| — | `ProfileMentoringScreenDef`: `reads [GetUserMentoringUcDef, ListReviewsAboutUcDef]`; `data` Р-7; примеры `full`, `oneStream`, `noReviews` |
| — | `ProfileAuthoringScreenDef`: `reads [ListCoursesUcDef, ListModulesUcDef]`; `data` Р-8; примеры `both`, `coursesOnly`, `empty` |
| — | `ProfileReviewsScreenDef`: `params { userId?, page }`; `reads [ListMyReviewsUcDef, ListReviewsAboutUcDef, GetUserReviewStatsUcDef, GetReviewOccasionsUcDef, GetStreamUcDef, GetUsersByIdsUcDef]`; `data` Р-9; `actions { prev, next }`; примеры `ownSingle`, `otherMiddle`, `ownEmpty`, `otherEmpty` |
| — | `shared/`: `STUDY_WINDOW_ROWS_SHOWN`, `MENTORING_ROWS_SHOWN`, `AUTHORING_TITLES_SHOWN` и Vo окон; экспорт из `index.ts` |
| `visible` не стоит у `getUserMentoring`, `listReviewsAbout`, `listMyReviews` | `visible: true` (Р-14) |

### Код (`frontend/profile/logic`)

| Было | Станет |
|---|---|
| `ProfileCodes.of`: 2 загрузчика (`profile-codes.ts:19-36`) | + 4 (`CodeLoader.screen` для каждого окна и «Отзывов») |
| `ProfileScreenCode`: `actions rename, settings`; `availability rename, settings` (`profile.scode.ts:43-53`) | + `actions` пяти новых; `availability` окон из `ProfileWindows` (по `data.achievements`) и отзывов (по `owner` и `reviewsReceived`); `load` без изменений |
| — | `ProfileWindows` (`Record<AchievementKind, имя действия>`); `ProfileStudyScreenCode`, `ProfileMentoringScreenCode`, `ProfileAuthoringScreenCode`, `ProfileReviewsScreenCode` (`load`, `actions prev/next`, `availability`); `ProfileReviewCard` |

### Канал (`frontend/profile/chat`)

| Было | Станет |
|---|---|
| `ProfileView`: `kit.message(text, kit.options, links)` (`profile.view.ts:68-73`) | `kit.message(text, ViewRows…options, links)` (Р-5) |
| `profileChatViews`: 2 вида | + `ProfileStudyView`, `ProfileMentoringView`, `ProfileAuthoringView`, `ProfileReviewsView` |
| `package.json` без `fe-peer-review-chat` | + `"@u7-scl/fe-peer-review-chat": "workspace:*"` |
| `public.ts`: `ContactLinks` | без изменений (виды наружу не выходят, UI-32) |

### Оболочка и домен

| Было | Станет |
|---|---|
| `OpenSchoolBotUiAppDef.stories`, `OpenSchoolBotCodes`, `OpenSchoolBotViews` | без изменений: новые экраны — в существующих `viewProfile`, `ProfileCodes`, `profileChatViews` |
| `get-user-mentoring.uc.ts:20`, `list-reviews-about.uc.ts:19`, `list-my-reviews.uc.ts:19` — без `visible` | `visible: true` в каждом |

## Сохраняемое поведение

- Строки карточки Ф8 не меняются (текст и порядок); добавляются только кнопки.
- Карточка читает те же шесть чтений, `getUserStudy` один раз, `getUserMentoring` не зовёт (`profile.scode.test.ts:169-200`), `limit` не задан.
- Отказ любого из пяти декоративных чтений карточки скрывает свою строку или достижение, `faults` пуст; `USER_NOT_FOUND` у `getUser` — отказ экрана.
- Владелец видит «✏️ Имя» и «⚙️ Настройки»; чужой их не видит.
- Данные карточки не зависят от `owner`, кроме самого флага.
- «Назад» — автокнопка беседы; `/link` на `ProfileScreenDef.at({ userId })` работает как раньше.
- Время всех экранов — в зоне места (D-90); домен считает дни и недели по зоне школы.

## Внешние зависимости

- **Def чужих модулей (читаются; правится только `visible`):**
  - `stream`: `getUserStudy`, `getUserMentoring`, `getStream`;
  - `peer-review`: `listMyReviews`, `listReviewsAbout`, `getUserReviewStats`, `getReviewOccasions`;
  - `course`: `listCourses`, `listModules`;
  - `user`: `getUsersByIds`.
- Все `callers` включают `user`, UI-01 выполнен для `['user']`.
- **Inbound:** вызывающих из других UI-модулей нет (Ф11); новых `dependsOn` нет.
- **Через `public`:** `ReviewCardText` из `@u7-scl/fe-peer-review-chat/public` (файл `frontend/peer-review/chat/src/public.ts`). `review-texts.ts` не импортируется.
- **`fe-app`:** `Visible`, `PersonLabel`, `StreamStatusMarks`, `CountedNoun` — есть.
- **Платформа (`dmg-ui` 0.25.0):** `ViewRows` есть, потребностей, блокирующих срез, нет.
- **Соседний трек `test-audit-u7`** (`main`, не слит; `git log my-profile..main` пуст на момент брифа) переписывает `school-reviews.view.ts` ↔ `review-texts.ts` (его ФР-2). Риск конфликта: единственная точка контакта — сигнатура `ReviewCardText` (`new ReviewCardText(zone).appendTo(text, card)`). Перед Green — `git log main -- frontend/peer-review frontend/school` и `herald inbox`; при слиянии аудита перечитать `public.ts`. Не копировать `review-texts.ts`, `OUTCOME_LABELS`, `SIDE_LABELS`.
- **Долг:**
  - C-DEBT-80 — разбор ниже;
  - кандидаты в долг (ID по `process/numbering.md`; последний выданный — D-DEBT-22): «третья сборка `ReviewCard`» (Р-10); «слова исхода в трёх местах» (Р-12); «второй понедельник» (Р-13).

## C-DEBT-80: почему `getUserMentoring` дороже одного разбора записей

**Путь.** `GetUserMentoringUcDef` (`platform/domain/src/stream/stream/uc/get-user-mentoring.uc.ts`) → `GetUserMentoringUc.execute` (`backend/stream/src/stream/uc/get-user-mentoring.uc.ts:34-41`) → `streams.findAll({ mentorId })`, затем `students.findByStreams(ids)`, затем `new UserMentoringDqs(own, records).build()` (`platform/domain/src/stream/user-mentoring.dqs.ts:75-95`).

Для `getUserStudy` (`backend/stream/src/student/uc/get-user-study.uc.ts:36-41`): `students.findByUser`, `streams.findByIds`, `UserStudyDqs.build`.

| Чтение | `getUserStudy` | `getUserMentoring` | Вес |
|---|---|---|---|
| `students.json` | `findByUser` (`student.json-repo.ts:47-49`) → `select` (`:79-83`) → `rows()` (`:85-88`): `JsonFile.read` + `JSON.parse` + `v.parse(Rows, raw)` по всем записям | `findByStreams` (`:42-45`) → тот же `select` и `rows()` | одинаков (~75% valibot, ~25% `JSON.parse`; Ф2); фильтр идёт после разбора, поэтому файл парсится целиком в обоих |
| `StudentAr.restore` | только записи человека (≈ единицы) | все записи потоков ментора (R), в том числе не участники | растёт с R |
| `streams.json` | `findByIds` (`stream.json-repo.ts:35-40`): `rows()` целиком (`:78-81`) + `restore` по найденным | `findAll` (`:42-51`): `rows()` целиком; `filter` до `restore` | одинаков: оба парсят снимки контента всех потоков |
| DQS | `UserStudyDqs`: O(записи человека) | `UserMentoringDqs.participants()` (`user-mentoring.dqs.ts:125-136`) на каждый поток обходит все R записей, плюс `view()` и `OwnStudentDqs` | O(S×R), S — потоки ментора |

**Замер** (scratchpad `/tmp/claude-1000/s/293271527634/scratchpad/bench/{b,d}.ts`, копия `data/fixtures`, `data/` не читался; репозитории напрямую, без `U7App.dispatch`, медиана 15 прогонов, мс):

| Набор | `findByUser` | `findByStreams` | `UserMentoringDqs` | `getUserMentoring` целиком |
|---|---|---|---|---|
| 5 000 записей по 4 КБ, ментор 7×30 (R = 210) | 431 | 454 | 37 | 521 |
| 5 000 записей по 4 КБ, ментор 7×300 (R = 2 100) | 426 | 604 | 349 | 1 023 |
| 5 000 записей по ~7 КБ (15 занятий), ментор 7×300 | 648 | 861 | 457 | 1 481 |
| `streams.findAll`, 100 потоков по 27 КБ (2,8 МБ) | — | — | — | 71 |

**Вывод.**
- Гипотеза про `streams.findAll` со снимками контента не подтверждена: тот же полный разбор делает и `getUserStudy`; файл потоков на проде невелик (фикстуры: 57 КБ на 7 потоков; худший случай 100 потоков × 27 КБ = 71 мс).
- «Лишняя» цена `getUserMentoring` — не файл, а R: число записей в потоках ментора. Для разбора она добавляет `restore` R записей и DQS с обходом S×R. Ф2-замер 1,4 с для «10×30» при 5 000 записей у меня не воспроизвёлся (+0,09 с над `findByUser`); 1,0–1,5 с получается при ~2 100 записях ментора (около 40% файла). Различие условий (`dispatch`, политика, объём занятий) не исключено.
- **Прод** (`summary.md:96`): 104 записи, 1,9 МБ. Разбор файла ~30–40 мс, R ≤ 104, DQS < 10 мс, потоки ≤ 71 мс. Итог `getUserMentoring` на проде порядка 50–120 мс, запрос идёт по нажатию на кнопку окна, а не при открытии карточки.
- **Достаточно для прода — правка до `visible: true` не нужна.** Условие приёмки Ф9 выполняется этим разбором.
- Правка `participants()` (один проход с группировкой по `streamId` вместо S обходов) — дешёвая, но до триггера не нужна; в Ф9 домен не трогаем (границы). Предлагаем orchestrator дописать в C-DEBT-80:
  - «Причину»: цена `getUserMentoring` = разбор файла + restore R + DQS O(S×R);
  - критерий снятия: замер при 2 000 записей у ментора;
  - триггер прежний (`students.json` > ~3 000 записей или 20 МБ).

## Сценарии тестов и владельцы

| Поведение | Владелец | Файл | Сценарии (классы входа) |
|---|---|---|---|
| Нет данных — нет достижения; три — три | `ProfileAchievements` | `profile-achievements.test.ts` (Ф8) | без изменений; кнопки окон строятся от этого результата |
| Кнопки окон по достижениям | `ProfileScreenCode` | `profile.scode.test.ts` | таблица наборов достижений (нет / только студент / все три) → видимые `study`/`mentoring`/`authoring`; новый вид без окна ловит `tsc`, не тест |
| Кнопки «Отзывы» | то же | то же | владелец с известным числом (и 0) → `myReviews`; чужой → `reviews`; число неизвестно → ни одной |
| Переходы | то же | то же | окно → `at({ userId: person.uuid })`; свои отзывы → `at({ page: 0 })` без `userId`; чужие → `at({ userId, page: 0 })` |
| Цена карточки | то же | то же | без изменений: шесть чтений, `getUserStudy` один раз, `getUserMentoring` не зовётся |
| Ряды кнопок | `ProfileView` | `profile.view.test.ts` | у `rename`/`settings` общий ключ `row`; у окон — свой общий; у отзывов нет |
| Окно «Учёба»: данные | `ProfileStudyScreenCode` | `profile-study.scode.test.ts` | `getUserStudy` один раз с `{ userId }`; строка по классам исхода (живая / пройден / ушёл — у ушедшего нет конца); нет шагов / нет времени → полей нет; ритм нет → нет; больше предела → `more`; в данных нет `percent` и идентификаторов |
| Окно «Учёба»: вид | `ProfileStudyView` | `profile-study.view.test.ts` | полные данные → факты в порядке; поле без данных → строки нет; `rows: []` → «Участий … нет» |
| Окно «Менторство»: данные | `ProfileMentoringScreenCode` | `profile-mentoring.scode.test.ts` | `getUserMentoring` один раз; `byStatus` без нулевых; `until` только если все потоки завершены; `reviewsAsMentor` считает только `student_mentor`; 0 или отказ `listReviewsAbout` → поля нет; отказ `getUserMentoring` → отказ экрана; предел и `more` |
| Окно «Менторство»: вид | `ProfileMentoringView` | `profile-mentoring.view.test.ts` | полные данные; нет `reviewsAsMentor`/`until` → строк нет; нет потоков → пусто; исходы словами `StudyOutcomeText` |
| Окно «Авторство»: данные | `ProfileAuthoringScreenCode` | `profile-authoring.scode.test.ts` | вызовы `{ authorId }` и `{ authorId, status: 'published' }` без `limit`; названия; предел и `more`; отказ любого — отказ экрана |
| Окно «Авторство»: вид | `ProfileAuthoringView` | `profile-authoring.view.test.ts` | оба списка; только курсы; пусто |
| «Отзывы»: источник | `ProfileReviewsScreenCode` | `profile-reviews.scode.test.ts` | без `userId` и `userId` = свой → `listMyReviews` без `filter`, `owner: true`; чужой → `listReviewsAbout { userId }`, `owner: false` |
| «Отзывы»: листание | то же | то же | страница в пределах / за концом → последняя (`index`); `prev` скрыта на первой, `next` на последней; `done` держит `userId` |
| «Отзывы»: пусто | то же | то же | свой и чужой: `review` нет, `total: 0`, остальных чтений нет |
| «Отзывы»: чтения шапки | то же | то же | `getUserReviewStats` отказал → экран готов без `streams`; `getStream` не нашёл → карточка без потока; отказ `getReviewOccasions`/`getUsersByIds` → отказ экрана |
| Сборка карточки отзыва | `ProfileReviewCard` | `profile-review-card.test.ts` | повод есть/нет; старт потока раньше / позже итога; автор-студент с исходом, автор-ментор без; адресат — субъект повода → статус, иначе без; имя не найдено → без имени |
| «Отзывы»: вид | `ProfileReviewsView` | `profile-reviews.view.test.ts` | шапка «Отзывов: N · потоков: M» и без `M`; «· i/N» при N > 1; заголовки свой/чужой; пусто свой/чужой; текст карточки подтянулся (проводка, строки `ReviewCardText` не повторять); ряд `pages` |
| Тексты | оболочка: снимки `ExamplePreview` | `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | + примеры четырёх новых экранов (3 + 3 + 3 + 4); снимки карточки обновлены (кнопки) |
| Проводка на боевой сборке | e2e | `runners/u7-bot/tests/e2e/profile.e2e.test.ts` | свой профиль с учёбой → «🎓 Учёба» → «Назад» → «📥 Отзывы мне» (пусто или карточка) → «Назад»; проверяет `visible` трёх UC и подключение; остальное — Ф12 |

Оценка (сигнал): ≈ 75 деклараций (≈ 100 прогонов): `profile.scode` +8, `ProfileView` +1, окна 4+4+3+3 по коду и виду, «Отзывы» 11+6+6, снимки +13, e2e +1. Рост — новое поведение.

**Не тестируем:** приём и отказ `picklist`, свойства Def, `error.kind`, payload чужого уровня, поведение `ViewRows`, мастера и листания фреймворка, состав модуля и приложения (DOC-11 и `arch:check`), слова `ReviewCardText`, `StudyOutcomeText`, `PersonLabel`, `ContactLinks`.

## Судьба существующих тестов

| Файл | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `frontend/profile/logic/src/view-profile/profile.scode.test.ts` (21) | оставить, один переписать | тест «владельцу — «Имя» и «Настройки»; чужому — ни одного действия» (`:84-90`) защищал состав действий; у чужого теперь есть кнопки → заменяется таблицей видимости (владелец, чужой, достижения, число отзывов); остальные (чья карточка, строки одинаковы, данные, цена чтений, отказы, форма имени, переход в настройки) — без изменений |
| `frontend/profile/chat/src/view-profile/profile.view.test.ts` (7) | оставить, дополнить | + тест рядов; остальные — строки карточки и связь, не меняются |
| `profile-achievements.test.ts`, `time-zone-choices.test.ts`, `profile-settings.scode.test.ts` | без изменений | поведение Ф8 не затронуто |
| `contact-links.test.ts`, `study-outcome-text.test.ts`, `person-label.test.ts` | без изменений | кирпичи Ф8; окна их только применяют |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | дополнить | прежние кейсы остаются, снимки шести примеров карточки обновляются (добавлены кнопки); + кейсы новых экранов |
| `runners/u7-bot/tests/e2e/profile.e2e.test.ts` (2) | дополнить | + один сценарий окон и отзывов |
| `open-school-bot-home.test.ts`, `stale-buttons.e2e.test.ts` | без правок | меню Ф9 не меняет |
| тесты состава модулей, UC, набора, приложения | не пишем | `grep -rn "OpenSchoolUiSetDef.modules\|ProfileUiModuleDef.screens" --include=*.test.ts frontend runners platform` — состав держат `docs/state` (DOC-11) и `arch:check`; единственный тест состава проекта без `docs.generated` не нужен |

## Читаемость графа

1. **Входы.** `profile` → действия `study`, `mentoring`, `authoring` → окна; `profile` → `myReviews`/`reviews` → `profileReviews`; `profileReviews` → `prev`/`next` → он же. Все пять экранов — в `viewProfile` (общая сторис, UI-03). Внешних `entries` и ссылок уведомлений нет.
2. **Достижимость.** Окна и «Отзывы» достижимы по переходам действий от карточки (UI-07). Входы из других модулей идут по-прежнему на `start` сторис — карточку (UI-36, Ф11).
3. **Чего граф не покажет** — способ узнать:
   - какие кнопки окон видны и почему (`data.achievements` в коде) — `description` действий, `profile.scode.test.ts`;
   - свой/чужой в «Отзывах» (`listMyReviews` или `listReviewsAbout`) — `description` экрана, `profile-reviews.scode.test.ts`;
   - какие чтения отзывов декоративны (`getUserReviewStats`, `getStream`) — `description` экрана, тесты «чтения шапки»;
   - что карточка не зовёт `getUserMentoring`, а окно зовёт один раз — тесты цены;
   - раскладку рядов (`ViewRows`) — `profile.view.test.ts`;
   - сборку `ReviewCard` — `profile-review-card.test.ts`.
4. **Числа.** До: 666 узлов, 1159 рёбер. Ожидание: +4 экрана, +7 действий (5 карточки, `prev`, `next`) → ≈ 677 узлов; рёбра: `includes` +4, `reads` ≈ 11, `leadsTo` +5 → ≈ 1179. Автор приносит числа после `bun run graph` и объясняет расхождение.
5. **UI-37 (Ф11).** Без изменений: `profile` по-прежнему «раздел» до появления входов из `streams`, `mentoring`, `courses`.

## Открытые вопросы

Стратегических нет. Два вопроса тактические и относятся к правкам вне границ среза — до Red нужно решение вызывающего (по умолчанию А).

**Q-1. Время на шагах: `StudyDuration` живёт в `frontend/mentoring/chat/src/view-student-history/study-duration.ts`** (`StudyDuration.of(ms)`, три потребителя в этом модуле; `public.ts` у `mentoring/chat` нет), а окну «Учёба» нужен тот же формат.
- **А (рекомендация по умолчанию):** перенести класс и тест в `fe-app` (в `index.ts` + `docs/architecture/frontend.md:10`, `ui-module.md:61` — список общих классов) и поправить три импорта в `frontend/mentoring/chat`. Вне границ Ф8–Ф9, но три строки импорта и `git mv`; `test-audit-u7` модуль `mentoring` тоже может переписывать — свериться перед Green.
- Б: копия формата (≈ 8 строк) в `frontend/profile/chat` — запрещённый дубль («не копируй»); допустимо только как временный мост с записью в долг.
- В: `public.ts` в `mentoring/chat` — новая публичная поверхность ради одного класса, не рекомендуется.

**Q-2. Сборка карточки отзыва (Р-10).**
- **А (по умолчанию):** свой класс `ProfileReviewCard` в логике профиля (в границах), запись в долг «три сборщика `ReviewCard`».
- Б: вынести `ReviewCardOf`/`ReviewFeed` из `frontend/peer-review/logic/src/read-scope-reviews/review-cards.ts` в `fe-app` и перевести `peer-review` и `school`. Вне границ и ровно там, где `test-audit-u7` правит ФР-2; делать после слияния аудита.

## Правила (ID `rules.md`)

- `dmg-ui`: UI-01, UI-03, UI-05, UI-07, UI-11, UI-12, UI-13, UI-14, UI-17, UI-19, UI-20 (примеры по схемам), UI-21, UI-23, UI-24, UI-25, UI-27, UI-28…UI-34 (слои; UI-30 — логика профиля не берёт код `peer-review`; UI-32 — `ReviewCardText` только через `public`), UI-35, UI-36, UI-37 (граница Ф11), CH-01, NM-01 (`scripts/ui-file-names.test.ts`).
- `dmg-core` и проект: ARC-04, ARC-09, ARC-12, ARC-14, ARC-15, CODE-01, CODE-02, CODE-04, TST-01, TST-04, TST-05, TST-06, TST-08, TST-09, DOC-11, DOM-18 (решения по `Ar` — вопросом); D-OS-7, D-OS-8, D-OS-10 (факты и открыто), D-OS-14, D-UI-120, D-UI-148 (`ViewRows`), D-90 (`LocalZone`), D-80 (примеры), D-124.

## Документы

Срез `dmg-core` не правит; `bun run docs:impact` не нужен.
- `docs/state` — `bun run graph && bunx dmg-core docs gen`: новые страницы экранов профиля, правка страниц `getUserMentoring`, `listReviewsAbout`, `listMyReviews`, карточки.
- При Q-1 = А — `docs/architecture/frontend.md:10`, `docs/architecture/ui-module.md:61` (+ `StudyDuration` в списке `fe-app`).
- Ф12 (`documentarian`): `platform/ui/docs/profile.md` + строка в `index.md`, `docs/ux.md` § 9 (окна: факты без мест и процентов); кандидаты в долг — «третья сборка `ReviewCard`», «слова исхода в трёх местах», «второй понедельник».
- Orchestrator: правка C-DEBT-80 (`roadmap/debt/code.md:143-149`) по разбору выше; строки «Для хвостов приёмки» (Р-12, Р-13).

## Критерии приёмки

Поведение проверяется на одном уровне; сборка и e2e — только проводка. Греп «пусто» — с `--exclude=*.test*`, где иное не сказано.
1. **Достижения и окна (критерий 5а).** `profile-achievements.test.ts` и таблица видимости в `profile.scode.test.ts` — нет данных — нет достижения и кнопки; все три — три окна. Окна — `profile-*.view.test.ts`; e2e — проводка.
2. **Окна — только факты (критерий 6).** `grep -rniE "percent|процент|%|рейтинг|лучше|хуже" frontend/profile/chat/src platform/ui/src/profile --exclude=*.test*` пусто; в данных окна «Учёба» нет `percent`, `studentId`, `streamId` (тест); строка без данных скрыта (тесты видов).
3. **«Отзывы» (критерий 7).** Тесты `profile-reviews.*`: свой — `listMyReviews`, чужой — `listReviewsAbout`; листание; пусто свой и чужой; карточка — `ReviewCardText`.
4. **Цена карточки.** Тест Ф8 «цена чтений» зелёный без правок; `grep -rn "getUserMentoring" frontend/profile/logic/src/view-profile/profile.scode.ts platform/ui/src/profile/view-profile/profile.screen.ts` пусто; `getUserMentoring` зовёт только `profile-mentoring.scode.ts` (один раз, тест).
5. **C-DEBT-80.** Разбор выше принят; запись в долге обновлена orchestrator; правки репозиториев и DQS в срезе нет (`git diff --stat` без `backend/`, `platform/domain/src/stream/*.dqs.ts`).
6. **Границы.** `git diff --stat` без `backend/`, `data/`; `platform/domain` — три строки `visible: true` и JSDoc `list-my-reviews.uc.ts`; `frontend/` — только `profile`, `app` (при Q-1 = А — плюс три импорта `mentoring/chat`).
7. **Приватность.** `grep -rn "telegramId" frontend/profile platform/ui/src/profile frontend/app --exclude=*.test* --exclude=*test-kit*` пусто; в данных «Менторства» нет идентичностей студентов.
8. **Общий код отзывов.** `grep -rn "review-texts\|review-cards\|OUTCOME_LABELS\|SIDE_LABELS" frontend/profile` пусто; `grep -rn "fe-peer-review" frontend/profile --include=*.ts` — только `…/public`.
9. **Код и тесты чисты.** `grep -rnE "Р-[0-9]+|Q-[0-9]+|брифа" frontend/profile frontend/app platform/ui/src/profile` пусто (включая тесты); `grep -rn "'Без имени'" platform/ui/src/profile frontend/profile frontend/app --exclude=*.test*` пусто.
10. **Ряды кнопок.** `profile.view.test.ts` закрепляет ключи рядов; решение — Р-5.
11. **Граф.** `bun run arch:check` зелёный (UI-07, UI-11 у трёх UC есть вызывающий, UI-24, UI-30, UI-32); `bun run graph` — числа до/после в отчёт; `bunx dmg-core docs gen` — `docs/state` без расхождений; `scripts/ui-file-names.test.ts` зелёный.
12. **`bun run check` зелёный;** число тестов — сигнал (оценка выше).

## Риски

- **Три кнопки окон в ряд** на узком экране Telegram усекаются («🧑‍🏫 Менторство»). Проверка — ручная панель Ф12; запасной вариант — два ключа ряда (Р-5).
- **Сообщение > 4096 знаков** у человека с десятками потоков: пределы строк (10 / 5 / 10) и «… и ещё N» — страховка; листания окон нет (на проде записей единицы на человека).
- **Даты по зоне читателя, счётчики по зоне школы** (spec, ФР-7): день и неделя могут не совпасть в пограничные часы; допущение принято.
- **Третья сборка `ReviewCard`** (Р-10): расхождение трёх копий при дальнейших правках; страховка — `profile-review-card.test.ts` и запись в долг.
- **Конфликт с `test-audit-u7`** (ФР-2) по `ReviewCardText`: см. «Внешние зависимости».
- **Тяжёлое чтение при росте** — C-DEBT-80, триггер в долге; на проде запас на два порядка.
- **`getStream` на странице отзыва** читает `streams.json` целиком на каждое листание (≈ до 71 мс на 100 потоков): допустимо, листание — действие человека; при росте — кэш `StreamJsonRepo` (отдельный долг, не этой фазы).
- **«Отзывов как ментору» из `listReviewsAbout`** читает все отзывы человека ради одного числа; при росте `reviews.json` заменить счётчиком в DQS (`getUserReviewStats` с разбивкой) — вне Ф9.

## Решения orchestrator по брифу

- **Q-1 → А** (тактическое): `StudyDuration` переносится в `fe-app` (`git mv` класса и теста, экспорт из `index.ts`, три импорта в `frontend/mentoring/chat`, строки в `docs/architecture/frontend.md` и `ui-module.md`). Риск конфликта с `test-audit-u7` в `frontend/mentoring` — дешёвый (перенос файла), перед Green — `git log main -- frontend/mentoring frontend/peer-review frontend/school`.
- **Q-2 → А** (тактическое): `ProfileReviewCard` в логике профиля; «третья сборка `ReviewCard`» — кандидат в долг, ID выдаётся в Ф12 вместе с остальными кандидатами (Р-10, Р-12, Р-13).
- **Расхождение 1** — spec поправлен (окно «Учёба» без «Вёл потоков» и «Отзывов получено»).
- **C-DEBT-80** — разбор принят: правка до `visible: true` у `getUserMentoring` не нужна; «Причина» и критерий снятия в `roadmap/debt/code.md` дополнены.

## Отчёты
### Red — dmg-test-designer (Sonnet)

Статус: готово. Красный прогон подтверждён по каждому новому и изменённому файлу, тесты красные по существу. Эскалаций нет. Прод-код не писал, кроме каркаса генератора и переноса `StudyDuration`. `conductor/` не трогал, ничего не коммитил.

Одно ограничение: прототип реализации в репозитории мне запретили, поэтому работу тестов на реальном коде я не прогонял. Допущения о фреймворке (`act` → `moved`, `availability`, `refusal.code`) взяты из зелёных тестов-образцов `school-reviews.scode.test.ts` и `profile.scode.test.ts`. Автору при Green стоит смотреть на падения как на возможную правку теста с сообщением мне.

#### Что сделано

**Каркас.**
- Выполнены четыре команды `bun run gen screen profile view-profile {profile-study,profile-mentoring,profile-authoring,profile-reviews} --write` и `bun install` (без изменений).
- Генератор сам подключил экраны в `profile.ui-module.ts`, `view-profile.story.ts` (`screens`), `platform/ui/src/index.ts`, `profile-codes.ts` (4 загрузчика), `profile-chat.views.ts` и создал 12 файлов-заглушек (`*.screen.ts`, `*.scode.ts`, `*.view.ts`).
- Заглушки Def: `label` и `description` «TODO», `data: v.object({})`, нет `params`, `reads`, `actions`. Их заполняет автор.
- Q-1 → А: `git mv` класса и его теста `frontend/mentoring/chat/src/view-student-history/study-duration{,.test}.ts` → `frontend/app/src/`. Добавлен экспорт `StudyDuration` в `frontend/app/src/index.ts`. Два импорта в `frontend/mentoring/chat/src/view-student-history/{history-step-text,week-summary-text}.ts` теперь из `@u7-scl/fe-app` (в брифе «три», на деле два потребителя). Тест `study-duration.test.ts` (6) зелёный на новом месте, `frontend/mentoring` и `frontend/app`: 290 pass, 0 fail.
- Документы `docs/architecture/frontend.md:10` и `ui-module.md:61` не правил — это шаг автора по брифу.

**Новые файлы.**

| Файл | Тестов | Что проверяет |
|---|---|---|
| `frontend/profile/logic/src/view-profile/profile-study.scode.test.ts` | 12 | одно чтение `getUserStudy {userId}`; отказ экрана; строки по классам исхода (живой, пройден, ушёл без конца, поток не найден); `percent`, `studentId` и `streamId` не идут; итоги как у домена; поле без данных не отдаётся; предел 10 и `more` |
| `…/profile-mentoring.scode.test.ts` | 18 | чтения по одному разу; `byStatus` в порядке набор → идёт → завершён → архив без нулевых; `since` и `until`; `people` и `outcomes`; строки и предел 5; `reviewsAsMentor` только по `student_mentor`; 0 или отказ → поля нет; отказ `getUserMentoring` → отказ экрана; пустая сводка |
| `…/profile-authoring.scode.test.ts` | 8 | вызовы `{authorId}` и `{authorId, status:'published'}` без `limit`; названия, `total`, предел 10; отказ любого чтения |
| `…/profile-reviews.scode.test.ts` | 28 | свои/чужие источники; `index` и номер за концом; повод, поток и имена только для показанного; собранная карточка; пусто; шапка и поток; отказы; `prev`/`next` (доступность и переходы с `userId` и без) |
| `…/profile-review-card.test.ts` | 18 | `people`; шапка повода (есть/нет, старт раньше/позже/равно итогу, потока нет); роли по направлению; статусы автора и адресата; имя не найдено; текст и время |
| `frontend/profile/chat/src/view-profile/profile-study.view.test.ts` | 10 | порядок фактов; даты по зоне; «с … до …» у завершённого; шаги и время; «… и ещё N»; строки без данных скрыты; пусто; без `%` |
| `…/profile-mentoring.view.test.ts` | 12 | заголовок; разбивка по статусам; период; студенты и исходы; потоки; `more`; строки без данных скрыты; пусто; без `%` |
| `…/profile-authoring.view.test.ts` | 5 | списки; только курсы; только модули; «… и ещё N»; пусто |
| `…/profile-reviews.view.test.ts` | 10 | заголовки свои/чужие; «Отзывов: N · потоков: M» и без `M`; «· i/N»; карточка подтянулась; ряд `pages`; пусто свои/чужие |
| `frontend/profile/chat/src/profile-view.test-kit.ts` | — | прогон вида без канала: `messageOf`, `linesOf`, `action` (моки `mock<ViewKit['…']>`) |

**Изменённые файлы.**
- `frontend/profile/logic/src/view-profile/profile.scode.test.ts`: теперь 36 тестов вместо 21 (20 оставлены, 1 удалён и заменён 16 новыми, см. TST-08).
- `frontend/profile/chat/src/view-profile/profile.view.test.ts`: 8 вместо 7. Добавлен тест рядов; `render` принимает `options`.
- `frontend/profile/logic/src/profile-world.test-kit.ts`: `ProfileWorld` расширен.
  - Методы: `withStudy(rows, summary?)`, `withReviews(received, streams?)`, `withMentoring`, `withReviewsAbout`, `withMyReviews`, `withStream`, `withCourseTitles`, `withModuleTitles`. `withCourses(n)` и `withModules(n)` теперь отдают названия «Курс n» и «Модуль n».
  - Ответы мира: `getUserMentoring`, `listReviewsAbout`, `listMyReviews`, `getReviewOccasions`, `getStream`, `getUsersByIds`.
  - Экспорты: `reviewOf`, `mentoringRow`, `streamIdOf`, `campaignIdOf`, `AUTHOR`, `MENTOR`, `SETTLED_AT`, `STREAM_START`, `WORLD_NAMES`.
- `runners/u7-bot/src/ui/open-school-bot.preview.test.ts`: +13 кейсов (study `full`, `minimal`, `empty`; mentoring `full`, `oneStream`, `noReviews`; authoring `both`, `coursesOnly`, `empty`; reviews `ownSingle`, `otherMiddle`, `ownEmpty`, `otherEmpty`).
- `runners/u7-bot/tests/e2e/profile.e2e.test.ts`: +1 сценарий в новом `describe`. Marina (telegram 1007, одна запись в «JS Core — Поток 2», один полученный отзыв от Андрея): профиль → «🎓 Учёба» (поток виден) → «Назад» (карточка) → «📥 Отзывы мне» (виден текст «Работать в паре было легко») → «Назад» (карточка).

#### Красный прогон

| Файл | pass / fail | Причина падения |
|---|---|---|
| `profile.scode.test.ts` | 23 / 13 | нет действий `study`, `mentoring`, `authoring`, `myReviews`, `reviews`. Проходят 20 старых и 3 «отрицательных» (нет кнопок при нет достижений и при неизвестном числе отзывов). Вхолостую проходят, на зелёном осмысленны |
| `profile-study.scode.test.ts` | 0 / 12 | заглушка `load` бросает TODO |
| `profile-mentoring.scode.test.ts` | 0 / 18 | то же |
| `profile-authoring.scode.test.ts` | 0 / 8 | то же |
| `profile-reviews.scode.test.ts` | 0 / 28 | то же |
| `profile-review-card.test.ts` | 0 / 1 error | `Cannot find module './profile-review-card'` |
| `profile.view.test.ts` | 7 / 1 | тест рядов: у вида нет `ViewRows`, `row` не стоит |
| `profile-study.view.test.ts` | 2 / 8 | заглушка показывает `label` «TODO». 2 вхолостую: «нет шагов и времени», «только since» |
| `profile-mentoring.view.test.ts` | 3 / 9 | то же. 3 вхолостую (строки без данных) |
| `profile-authoring.view.test.ts` | 0 / 5 | то же |
| `profile-reviews.view.test.ts` | 1 / 9 | то же. 1 вхолостую («отзыв один — `· i/N` нет») |
| `open-school-bot.preview.test.ts` | 453 / 13 | у новых экранов нет примеров |
| `profile.e2e.test.ts` | 2 / 1 | в карточке нет кнопок «🎓 Учёба» и «📥 Отзывы мне» (падение в `expect(labels)`) |
| `study-duration.test.ts` (перенос) | 6 / 0 | зелёный |

- `scripts/`: 374 pass, 1 fail — `arch:check` (заглушки Def, UI-13). Ожидаемо до Green.
- `biome check` по моим файлам чист. В `platform/ui/src` два предупреждения `noUnusedImports` в `peer-review/shared/review-card.ts` и `questionnaire/shared/questionnaire-data.ts` — не мои.
- `tsc --noEmit` в `frontend/profile/{logic,chat}`: только ошибки от заглушек Def (`Property … does not exist on type '{}'`, `'string' not assignable to 'undefined'` в `at({userId})`, `TS2344` в `DataOf`) и «нет модуля `./profile-review-card`». В `runners/u7-bot`, `frontend/app`, `frontend/mentoring/chat` — чисто.
- Литералы данных во view-тестах объявлены с аннотацией `: Data`, в `test.each` стоит `as const`. После заполнения Def TS2769 быть не должно.
- Снимки `.snap` не тронуты. Новые 13 снимков создаст `bun test` у автора. Шесть снимков карточки Ф8 (`profile own|ownTemporary|other|otherNoNick|newcomer|manyStreams`) сейчас зелёные: они станут красными после Green (кнопки), автор обновляет их `bun test -u` и проверяет, что в них добавились только кнопки.

#### API, который зафиксировали тесты (автору следовать)

**Общее.**
- Имена экранов: `profileStudy`, `profileMentoring`, `profileAuthoring`, `profileReviews`. Экспорты `Profile{Study,Mentoring,Authoring,Reviews}ScreenDef` из `@u7-scl/ui`.
- Окна: `params { userId }` обязателен. `profileReviews`: `params { userId?, page }`.
- Окна и «Отзывы» — экраны сторис `viewProfile`.

**Карточка (`ProfileScreenDef`).**
- Действия: `study`, `mentoring`, `authoring`, `myReviews`, `reviews`. Порядок — после `rename` и `settings`, как в Р-4.
- Видимость:
  - окна — по `data.achievements` одинаково для владельца и чужого;
  - `myReviews` — владелец при `reviewsReceived !== undefined` (в том числе 0);
  - `reviews` — чужой при том же условии;
  - число неизвестно (`getUserReviewStats` отказал) → обеих кнопок нет.
- Переходы:
  - окна → `at({ userId: person.uuid })`;
  - `myReviews` → `at({ page: 0 })`, без `userId`;
  - `reviews` → `at({ userId, page: 0 })`.
- Данные карточки не менялись.

**Данные окон (имена полей зафиксированы).**
- Учёба: `rows[{ title?, status, cause?, enrolledAt, endedAt?, steps?: { completed, total }, studyMs? }]`, `more`, `since?`, `lastStudyAt?`, `studyDays?`, `rhythm?: { periodWeeks, activeWeeks, longestStreak }`.
  - Итоги берутся из `summary` ответа `getUserStudy`.
  - `endedAt` не берётся у `abandoned`. Из `steps` убран `percent`. Нет `studentId` и `streamId`.
  - Без участий данные равны ровно `{ rows: [], more: 0 }`.
- Менторство: `total`, `byStatus[{ status, count }]`, `since?` (минимальный `startDate`), `until?`, `people?`, `outcomes[]`, `streams: { rows, more }`, `reviewsAsMentor?`.
  - Строка: `{ title, status, startDate, completedAt?, students, outcomes }`, без `streamId`.
  - `until` — максимум `completedAt`, только если все потоки завершены.
  - Без потоков данные равны ровно `{ total: 0, byStatus: [], outcomes: [], streams: { rows: [], more: 0 } }`.
- Авторство: `{ courses: { titles, total }, modules: { titles, total } }`, titles ≤ 10.
  - Вызовы `listCourses {authorId}` и `listModules {authorId, status:'published'}` без `limit`.
  - Пустой список = `{ titles: [], total: 0 }`.
- Отзывы: `{ owner, review?, index, total, streams? }`.
  - `review` — `ReviewCard`. `streams` — из `getUserReviewStats.streams`, поле отсутствует при его отказе.
  - Пусто: `review` нет, `index: 0`, `total: 0`, чтений повода, имён и потока нет.
  - Чтение повода — `getReviewOccasions {campaignIds:[campaignId]}`, потока — `getStream {streamId: scopeId}`, имён — один `getUsersByIds` по людям показанного отзыва.
  - Порядок: повод читается до имён (мент повода идёт в список имён).
  - Отзывы идут в порядке домена (код не пересортировывает).
  - Свои — `listMyReviews` с `{}`, чужие — `listReviewsAbout {userId}`.
  - «Свой» = `(params.userId ?? subject.uuid) === subject.uuid`.
  - `prev`/`next` ведут на `at({ page: index ± 1 })` и добавляют `userId` только для чужих.

**`ProfileReviewCard`** (`frontend/profile/logic/src/view-profile/profile-review-card.ts`, типы — `.types.ts`).
- `ProfileReviewCard.of({ recipientId: string, review: ReviewSnapshot }, occasion?: ReviewOccasions['occasions'][number])`.
- `.people: string[]` — автор, адресат, ментор повода, без повторов.
- `.build(names: ReadonlyMap<string, string>, stream?: { title: string; startDate: number }): ReviewCard`.
- Правила:
  - шапка: `context`, `stream?`, `mentor?`, `studiedFrom?` (если `stream.startDate <= openedAt`, включительно), `settledAt = openedAt`;
  - роли из направления: `student_mentor` → автор студент, адресат ментор; `mentor_student` → автор ментор, адресат студент; `student_student` → оба студенты;
  - статус автора-студента — `review.authorOutcome`;
  - статус адресата-студента — `occasion.subjectOutcome`, только если `recipientId === occasion.subjectId`;
  - иначе статуса нет; имя не найдено → ключа `name` нет.

**Тексты видов (зафиксированы строки).**
- Учёба:
  - заголовок `🎓 Учёба`;
  - `📚 Потоки:`, затем строка `• «название» — ${StudyOutcomeText.of(row)}`; без названия — `• поток не найден — …`;
  - у потока в тексте есть `с дд.мм.гггг`, у завершённого `с … до …`, `шагов: k из n`, `время на шагах: ${StudyDuration.of(ms)}`;
  - `… и ещё N`;
  - после потоков `📅 В учёбе с: дата`, `🕐 Последнее занятие: …дата…`, `📆 Дней занятий: N`, `🗓 Недель с занятиями: a из p · самая долгая серия: s`;
  - без участий ровно две строки: заголовок и `Участий в потоках пока нет.`.
- Менторство:
  - заголовок `🧑‍🏫 Менторство`;
  - `Вёл потоков: N`;
  - статусы `${StreamStatusMarks.label(status)} — N`;
  - период `📅 Период: с … до …` (без `до`, если нет `until`);
  - `Студентов всего: N`;
  - исходы `${StudyOutcomeText.of(bucket)} — N`;
  - потоки: `«название»` и `студентов: N`;
  - `… и ещё N`;
  - `Отзывов как ментору: N`;
  - без потоков две строки: заголовок и `Потоков пока нет.`.
- Авторство:
  - заголовок `✍️ Авторство`;
  - `📚 Курсов: N`, `• «название»`, `🧩 Модулей: N`;
  - `… и ещё N` после списка своего раздела;
  - пустой раздел скрыт;
  - оба пусты — две строки: заголовок и `Опубликованных курсов и модулей пока нет.`.
- Отзывы:
  - заголовок `📥 Отзывы мне` (свои) или `📥 Отзывы` (чужие);
  - при N > 1 к заголовку добавляется ` · i/N`;
  - строка `Отзывов: N · потоков: M` (без потоков — `Отзывов: N`);
  - карточка через `ReviewCardText`;
  - `prev` и `next` в одном ряду;
  - пусто свои — `📭 Тебе пока не написали ни одного отзыва.`, чужие — `📭 Отзывов об этом человеке пока нет.`, строки `Отзывов:` нет.
- Во всех окнах нет `%`.

**`ProfileView`.** Ряды: `rename` и `settings` — общий ключ `row`; `study`, `mentoring`, `authoring` — другой общий; `myReviews` и `reviews` без `row`.

**Предел строк** в тестах — литералы: 10 (окно «Учёба»), 5 (потоки «Менторства»), 10 (названия «Авторства»).

#### Судьба тестов (TST-08)

| Файл → тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `profile.scode.test.ts` → «владельцу — «Имя» и «Настройки»; чужому — ни одного действия» | удалён, заменён | защищал состав действий; чужой теперь видит кнопки. Покрыто таблицами: набор кнопок владельца и чужого, окна по достижениям, «Отзывы» по числу, число неизвестно, переходы |
| `profile.scode.test.ts` → остальные 20 | оставлены без правок | чья карточка, строки одинаковы, данные, приватность, цена чтений (6 чтений, `getUserStudy` один раз, `getUserMentoring` не зовётся), отказы, форма имени, переход в настройки |
| `profile.view.test.ts` → 7 прежних | оставлены | строки владельца и чужого, скрытие пустых, «Отзывов: 0», связь |
| `profile.view.test.ts` → добавлен 1 | новый | ряды кнопок |
| `profile-achievements`, `time-zone-choices`, `profile-settings.scode`, `contact-links`, `study-outcome-text`, `person-label` | без изменений | кирпичи Ф8 |
| `open-school-bot.preview.test.ts` → прежние кейсы | оставлены | снимки карточки обновит автор (`-u`) |
| `study-duration.test.ts` | перенесён `git mv`, без правок | формат времени; теперь в `fe-app` |
| `open-school-bot-home.test.ts`, `stale-buttons.e2e.test.ts` | без правок | меню не менялось |
| вне брифа | не писал | тесты `picklist`, свойств Def, `error.kind`, `ViewRows` как механизма (тест порядка кнопок после `join` удалил на этапе черновика), строк `ReviewCardText`/`StudyOutcomeText`/`PersonLabel`, состава модуля и сторис |

- Сценарии, которые должны пережить Green: «цена чтений карточки» (6 чтений, один `getUserStudy`), строки карточки Ф8 без изменений, владелец видит `rename`/`settings`, чужой не видит.
- Расхождений с эталоном поведения по существующим зелёным тестам нет.

#### Прочее

- Сомнение: `ProfileReviewCard.people` и ввод `getUsersByIds` проверяются на двух уровнях. Карточка владеет списком людей, экран — тем, что читается только для показанного отзыва. Это проводка, а не дубль логики.
- ARC-14: `fe-profile-chat` читает в тестах `@u7-scl/fe-app` (уже в `package.json`). `fe-peer-review-chat` в тестах не импортируется, зависимость добавит автор по брифу.
- Расхождение брифа с кодом: потребителей `StudyDuration` в `mentoring/chat` два, а не три.
- Дубль вне границ: `ProfileReviewCard` — третья копия сборки `ReviewCard` (`school-reviews.scode.ts`, `peer-review/logic/src/read-scope-reviews/review-cards.ts`). Кандидат в долг по Q-2.
- Основные файлы тестов:
  - `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/profile-world.test-kit.ts`
  - `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/view-profile/profile.scode.test.ts`
  - `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/view-profile/profile-reviews.scode.test.ts`
  - `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/view-profile/profile-review-card.test.ts`
  - `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/chat/src/profile-view.test-kit.ts`
  - `/home/nur/dev/kalki/u7-school-my-profile/runners/u7-bot/tests/e2e/profile.e2e.test.ts`

### Green — dmg-ui-author (Sonnet)

**Статус: почти готово, одна эскалация по red-тесту.** Все тесты зелёные, кроме двух в `profile-review-card.test.ts` (причина ниже). Из-за них `bun run check` и `agent-gate` красные на шаге `bun test`. Остальные шаги `check` зелёные.

#### Эскалации

**Два теста в `frontend/profile/logic/src/view-profile/profile-review-card.test.ts` не могут стать зелёными.**
- Падают:
  - «карточка отзыва — шапка повода > повода нет — шапки нет» (`:84`);
  - «карточка отзыва — люди для чтения имён > повода нет — автор и адресат» (`:64`).
- Причина: помощник теста `cardOf` объявлен как `(recipientId, review = reviewOf(1), occasion: Occasion | undefined = occasionOf())`. Вызов `cardOf(OWNER, reviewOf(1), undefined)` подставляет значение по умолчанию, и повод всё равно есть.
- Результат: в карточке есть `occasion`, а в `people` лишний `MENTOR`. Код `ProfileReviewCard.of(input, undefined)` при настоящем `undefined` отдаёт то, что ждут тесты. Это проверено по коду; отдельно прогнать «без повода» не удалось.
- Предложение для test-designer: убрать значение по умолчанию у `occasion`. Например, сделать второй параметр объектом `{ review?, occasion? }` и проверять `'occasion' in options`. Либо добавить отдельный помощник `cardWithoutOccasion`.
- Правок в тесте я не делал.

#### Сделано

**Описание (`platform/ui/src`)**
- Заполнил Def четырёх экранов: `profile/view-profile/profile-{study,mentoring,authoring,reviews}.screen.ts`. В каждом: `label`, `description`, `hint`, `params`, `reads`, `data`, примеры.
- Примеры: 3+3+3+4, их имена совпадают с кейсами снимков. У `profileReviews` есть действия `prev` и `next`. У каждого — `to: [ProfileReviewsScreenDef]`, как у `stream-students`. Заглушки `exits` убрал.
- Новые `profile/shared/study-window-data.ts`, `mentoring-data.ts`, `authoring-data.ts`: константы (10 / 5 / 10) и Vo окон.
- `profile.screen.ts`: пять действий (`study`, `mentoring`, `authoring`, `myReviews`, `reviews`) и описание экрана. `data` и примеры не менял.
- `view-profile.story.ts`: поправил `description`. Экраны сторис уже подключил генератор.
- `index.ts`: экспортировал только то, что используют коды (три константы и `MENTORING_STATUSES`).
- Домен: `visible: true` у `getUserMentoring`, `listReviewsAbout`, `listMyReviews`. В JSDoc `list-my-reviews.uc.ts` убрал фразу «Ждёт модуль… не используется».

**Код (`frontend/profile/logic/src/view-profile`)**
- Новые:
  - `profile-study.scode.ts`, `profile-mentoring.scode.ts`, `profile-authoring.scode.ts`, `profile-reviews.scode.ts`;
  - `profile-review-card.ts` и `.types.ts`;
  - `profile-windows.ts` и `.types.ts`.
- `profile.scode.ts`: `actions` пяти новых кнопок, `availability` через `ProfileWindows.availability()`, «Отзывы мне» и «Отзывы» по `owner` и `reviewsReceived !== undefined`. `load` не менял.
- `profile-codes.ts` подключил генератор.

**Канал (`frontend/profile/chat`)**
- Четыре вида: `profile-{study,mentoring,authoring,reviews}.view.ts`.
- `profile.view.ts`: `ViewRows` с рядами `me` (`rename`, `settings`) и `windows` (`study`, `mentoring`, `authoring`); «Отзывы» отдельно.
- `package.json`: добавил `@u7-scl/fe-peer-review-chat: workspace:*`, выполнил `bun install` (изменился `bun.lock`). Импорт только `…/public`.

**Оболочка и документы**
- Снимки: `bun test -u` только для `open-school-bot.preview.test.ts`. Добавлено 13 новых. Старые 5 из 6 карточек изменились, и только добавлением строки кнопок. Сверил парсером старого и нового `.snap`:
  - `own`: `🎓 Учёба`, `🧑‍🏫 Менторство`, `📥 Отзывы мне`;
  - `ownTemporary`: `📥 Отзывы мне`;
  - `other`: `🎓 Учёба`, `🧑‍🏫 Менторство`, `📥 Отзывы`;
  - `otherNoNick`: `🎓 Учёба`, `✍️ Авторство`, `📥 Отзывы`;
  - `manyStreams`: `🎓 Учёба`, `🧑‍🏫 Менторство`, `✍️ Авторство`, `📥 Отзывы`.
- `newcomer` не изменился: у него нет достижений и числа отзывов, кнопок нет. В брифе ждали шесть, фактически пять. Порядок ключей в `.snap` сделал сам `bun`, поэтому diff шумный.
- `docs/architecture/frontend.md` и `ui-module.md`: добавил `StudyDuration` в список общих классов `fe-app`.
- `docs/state` пересобрал (`bun run graph && bunx dmg-core docs gen`): 4 новые страницы экранов и 14 обновлённых.

#### Отклонения и решения вне брифа

1. **Прочие правки по брифу.**
   - `until` в «Менторстве»: условие «у каждого потока есть `completedAt`», значение — максимум. По статусу не проверял: архивный поток без завершения конец периода не закрывает.
   - «Последнее занятие» показываю датой без времени (`formatDate`).
   - Детали потока (даты, шаги, время, студенты, корзины исходов) идут строкой ниже заголовка с отступом из двух пробелов.
2. **Типы строк окон.** `StudyWindowRowVo` и `MentoringRowVo` наружу не экспортируются, коды берут тип из `DataOf<Screen>`.
3. **Приведение типа в `ProfileWindows.availability()`.** Одно `as Record<WindowAction, WindowAvailability>`. Ключи берутся из `Record<AchievementKind, WindowAction>`, пропуска нет. Новый вид без окна ловит `tsc`.
4. **`getUserReviewStats` в «Отзывах».** Читается всегда, в том числе при пустом списке, и параллельно со списком.
5. **Слова в комментариях.** Убрал «процент», «процентов» из комментариев `platform/ui/src/profile` и `frontend/profile/chat/src`, чтобы греп критерия 2 был пуст.
6. **Нет `docs/state` в git-статусе как ожидалось.** `.dmg/graph.json` не отслеживается, поэтому разбивку рёбер по типам «до» взять неоткуда (числа ниже).

#### Проверки

| Проверка | Результат |
|---|---|
| `bun run arch:check` | 0 нарушений |
| `bun run graph` | **677 узлов, 1181 ребро** (до: 666 / 1159; ожидание брифа ≈677 / ≈1179) |
| `bunx dmg-core docs gen` | расхождений нет (284 файла) |
| `dmg:check`, `docs:check`, `docs:links`, `gen:e2e` | зелёные |
| `bun run tslint` | чисто |
| `bun run lint` | 4 предупреждения `noUnusedImports` в чужих файлах (`send-likert-invite`, `list-users`, `peer-review/shared/review-card`, `questionnaire-data`); мои файлы чисты |
| `bun run check` и `agent-gate` | красные только на `bun test`: 7566 pass, 2 fail (оба в `profile-review-card.test.ts`) |
| `bun test` для `frontend/profile/chat` | 62 pass, 0 fail |
| `bun test` для `frontend/profile/logic` | 137 pass, 2 fail |
| Тесты окружения (preview) | 466 pass |

- **Расхождение графа с брифом.** Узлы совпали (+11: 4 экрана и 7 действий). Рёбер на 2 больше: 22 новых против ожидаемых ≈20. Разница — `prev` и `next` ведут на тот же экран `profileReviews`, у каждого своё ребро `leadsTo`. Я прикинул разбивку по счёту (11 `reads` + 5 `leadsTo` карточки + 2 самоперехода + 4 `includes`), но по типам рёбер её не проверял.
- Греп-критерии 2, 4, 7, 8, 9 пусты. `getUserMentoring` не упоминается ни в `profile.scode.ts`, ни в `profile.screen.ts`.

#### Правки red-тестов

Нет. Тесты, их тестовые данные и мир не менялись. Менялся только `.snap`, и только через `bun test -u`.

#### Сомнения

- `profile-review-card.test.ts` → значение по умолчанию у `occasion` (см. эскалацию) → переписать помощник → два теста станут проверять то, что задумывалось, и без него «повода нет» не проверяется вообще.
- `ProfileReviewCard` — третья сборка `ReviewCard` (`school-reviews.scode.ts` и `peer-review/logic/.../review-cards.ts`) → кандидат в долг по решению Q-2.
- В `list-my-reviews.uc.ts` остался `@see roadmap/my-profile.md`; существует ли файл, не проверял.

#### Файлы
- Описание: `/home/nur/dev/kalki/u7-school-my-profile/platform/ui/src/profile/` (`view-profile/*.screen.ts`, `shared/{study-window,mentoring,authoring}-data.ts`), `/home/nur/dev/kalki/u7-school-my-profile/platform/ui/src/index.ts`.
- Код: `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/view-profile/`.
- Канал: `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/chat/src/view-profile/`, `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/chat/package.json`.
- Оболочка и снимки: `/home/nur/dev/kalki/u7-school-my-profile/runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`.
- Домен: `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/stream/stream/uc/get-user-mentoring.uc.ts`, `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/peer-review/review/uc/list-reviews-about.uc.ts`, `/home/nur/dev/kalki/u7-school-my-profile/platform/domain/src/peer-review/review/uc/list-my-reviews.uc.ts`.
- Документы: `/home/nur/dev/kalki/u7-school-my-profile/docs/architecture/frontend.md`, `/home/nur/dev/kalki/u7-school-my-profile/docs/architecture/ui-module.md`.

### Эскалация Green → Red (dmg-test-designer)

`profile-review-card.test.ts`: помощник `cardOf` с `occasion = occasionOf()` по умолчанию проглатывал явный `undefined` — два теста «повода нет» не проверяли отсутствие повода. Тестировщик добавил `cardWithoutOccasion`, прод-код не менялся; `frontend/profile/logic` — 139 pass. Гейт orchestrator: полный `check` зелёный.

### Ревью — dmg-reviewer (Opus, high)

Статус: готово

Код среза profile/achievements (Ф9) по поведению, границам, приватности, UI-30/UI-32, DOM-18 и ARC-04 замечаний не вызывает. Греп-критерии брифа пусты, граф сходится по рёбрам, снимки карточки изменились только строкой кнопок.

Перед коммитом есть одна существенная проблема — TST-08. Тесты видов четырёх новых экранов почти целиком повторяют тексты снимков примеров. Это и есть основной перебор числа тестов: новых около 151 при оценке брифа около 100. Перечень сценариев видов задал сам бриф (таблица «Сценарии тестов и владельцы»), но с оценкой 4+4+3+3, а Red расширил её до 10/12/5/10 повторами снимков. Остальное — мелочи и вопросы.

Severity: blocker/major → error, minor → warn, question → info. Blocker нет.

Корень worktree: `/home/nur/dev/kalki/u7-school-my-profile`; пути ниже — от него.

#### Замечания

| ID | severity | файл:строка | суть | что сделать |
|---|---|---|---|---|
| TST-08 (dmg-ui `story-screen-notification-run.md` § 9: «точечная проверка рядом — только то, чего снимок текста не различает, а не повтор текста снимка») | error | frontend/profile/chat/src/view-profile/profile-study.view.test.ts:54-136 | Все 10 тестов повторяют снимки `profileStudy full/minimal/empty` (`open-school-bot.preview.test.ts.snap`): порядок фактов, «Последнее занятие», «с … до …», шаги и время, «… и ещё N», «поток не найден», скрытые строки, пустое состояние. Тест «нет `%`» холостой: в данных нет поля процента, это держат греп критерия 2 и тест кода `profile-study.scode.test.ts:65`. Чего снимок не различает, тут нет: все даты в зоне не пересекают сутки. | Удалить, по строке «что защищал → снимок `profileStudy <пример>`». Если нужен тест зоны (D-90) — один, с моментом, который в UTC и Asia/Oral попадает на разные даты. |
| TST-08 | error | frontend/profile/chat/src/view-profile/profile-mentoring.view.test.ts:67-139, 148-151 | 11 из 12 тестов повторяют снимки `profileMentoring full/oneStream/noReviews`: заголовок, статусы, период с «до» и без, студенты и исходы, потоки, «ещё N», отзывы и их отсутствие, отсутствие `people` (в `noReviews`). Тест «нет `%`» холостой. Не покрыто снимком только «Потоков пока нет.» (:142-146): у Def нет примера с `total: 0`. | Удалить 11 тестов со строками «→ снимок». «Потоков пока нет» оставить или заменить примером `empty` в `profile-mentoring.screen.ts` (тогда удалить и его). |
| TST-08 | error | frontend/profile/chat/src/view-profile/profile-authoring.view.test.ts:20-89 | Все 5 тестов повторяют снимки `profileAuthoring both/coursesOnly/empty`. «Только модули» — та же ветка `section`, что и «только курсы». | Удалить со строками «→ снимок»; «только модули» — «та же ветка, что `coursesOnly`». |
| TST-08 | error | frontend/profile/chat/src/view-profile/profile-reviews.view.test.ts:39-49, 57-74, 87-104 | 8 из 10 тестов повторяют снимки `profileReviews ownSingle/otherMiddle/ownEmpty/otherEmpty`: заголовки, «Отзывов: N · потоков: M», «· 2/3», «/ нет» при одном отзыве, проводка карточки, пустые состояния. Снимок не различает только два места: «без потоков» (:51) и ряд `pages` (:76). Снимок печатает кнопки одной строкой независимо от `row`. | Оставить два теста, остальные удалить со строками «→ снимок». |
| TST-08 | warn | profile-study.scode.test.ts:172-185; profile-mentoring.scode.test.ts:213-224; profile-authoring.scode.test.ts:88-104 | Предел строк проверяется тремя значениями, из которых два — один класс («больше предела»): SHOWN+1 и SHOWN+4/+3/+5. Бриф: «граничные случаи — классами входа, а не значениями». | Оставить по два случая: «ровно предел» и «больше предела». |
| TST-08 | warn | frontend/profile/logic/src/view-profile/profile.scode.test.ts:126-145 | Таблица кнопок «Отзывы» проверяет 0 и 5 для владельца и для чужого. 5 — тот же класс «число известно», ноль — его граница из Р-4. | Убрать случаи с 5 (2 прогона). |
| TST-08 | warn | profile-mentoring.scode.test.ts:84-111 | Тест «статусы… нулевые не отдаются» (:84) нулевых статусов не содержит, все четыре есть. Отсев нулей проверяет только соседний тест (:103). | Слить в один тест: порядок и пропуск нуля на одном наборе. |
| TST-08 | warn | profile-review-card.test.ts:217-224; profile-reviews.scode.test.ts:117-155 | Перенос `text`/`writtenAt` проверен дважды: в тесте карточки и в `toStrictEqual` проводки экрана (:135). Список `userIds` для `getUsersByIds` (:129-132) повторяет `ProfileReviewCard.people` (card test :56-72). | Удалить «текст и время» из теста карточки (покрыто проводкой экрана). В тесте экрана для имён проверять только факт одного вызова, а состав — у владельца `people`. |
| TST-08 | warn | profile-authoring.scode.test.ts:81-86 | «Только курсы — у модулей пусто» — та же `listOf`, что и в тесте названий, отдельного класса нет. | Удалить: покрыто тестом «названия курсов и модулей» (:68). |
| TST-04 | warn | profile-study.scode.test.ts:123-130 | Имя теста обещает «шагов и времени нет», но у `studyRow` их нет и на входе. Проверяется только отсутствие названия. | Переименовать в «поток не найден — названия нет» или дать на вход шаги, если домен так отдаёт. |
| — (дубль помощника, TST-08) | warn | frontend/profile/chat/src/view-profile/profile.view.test.ts:53-70 | Свой `render` повторяет новый `messageOf` из `profile-view.test-kit.ts`. Второй прогон вида в одном модуле. | Перевести `profile.view.test.ts` на `messageOf`/`action` из test-kit. |
| — (общий код, D-OS-8) | warn | frontend/profile/logic/src/view-profile/profile-reviews.scode.ts:58-59, 82 | Прижим номера к последнему и края листания написаны заново, хотя в `fe-app` есть `PageWindow` (`of`/`hasPrev`/`hasNext`, «номер за концом — последняя»; используют review-hub, student-history, enrollment-requests). Бриф дал образцом `school-reviews.scode.ts`, у которого та же копия. | Взять `PageWindow.of(reviews, page, 1)` и его края; поведение и тесты не меняются. Решает оркестратор: дёшево, но бриф выбрал другой образец. |
| CODE-04 | warn | platform/ui/src/profile/view-profile/profile-reviews.screen.ts:38-44 (и в меньшей мере profile-study.screen.ts:23-28) | JSDoc Def почти дословно пересказывает `description` (свои/чужие, `listMyReviews`/`listReviewsAbout`, номер за концом). Повтор замечания Ф8 (`profile.screen.ts`). | Сжать до 1–2 строк о том, чего нет в `description`. |
| чеклист `frontend-tasks-status.md` § 5 («у экрана и действий — `hint`») | warn | platform/ui/src/profile/view-profile/profile-reviews.screen.ts:94-103 | У `prev`/`next` нет `hint`, хотя у образца `scope-reviews.screen.ts:94,99` он есть. | Добавить `hint` обоим действиям. |
| — (типы в `*.types.ts`) | warn | profile-reviews.scode.ts:24 | Тип `Params` объявлен в файле кода. Бриф: «Типы — в `*.types.ts`». | Вынести в `profile-reviews.types.ts` или брать тип параметров из `ProfileReviewsScreenDef`. |
| — | info | frontend/profile/chat/src/view-profile/profile-reviews.view.ts:25 | Заголовок «📥 Отзывы мне» — литерал, повтор `ProfileScreenDef.actions.myReviews.label`. В Ф8 заголовок «Настройки» брали из Def, одно место. | По желанию — брать из Def. |
| — | info | frontend/profile/logic/src/view-profile/profile-windows.types.ts:5 | `WindowAction` — литералы, не привязанные к ключам действий `ProfileScreenDef`. Через spread в `availability` лишний ключ `tsc` не ловит. Переименование действия всё же поймает литерал `actions` в `profile.scode.ts`. | Можно вывести тип из ключей действий Def; не блокирует. |
| — | info | profile-review-card.test.ts:107-113 | «Старт ровно в момент итога» — граничное значение, а не класс. Оставить можно: фиксирует «включительно» из Р-10. | — |
| — | info | runners/u7-bot/tests/e2e/profile.e2e.test.ts:1041-1078 (по diff) | Бриф писал, что e2e «проверяет `visible` трёх UC». Сценарий проходит только `listMyReviews`; `getUserMentoring` и `listReviewsAbout` держит `arch:check` (UI-11/UI-12). | Поправить формулировку в брифе или сводке; тест не трогать. |

Итог TST-08. Новых прогонов: логика 99 (8+18+18+28+15+12), канал 38 (5+12+10+10+1), снимков 13, e2e 1 — всего 151. Тестов фреймворка, `picklist`, свойств Def и строк `ReviewCardText`/`StudyOutcomeText` нет. Payload чужого уровня не проверяется; холостые проверки — только «нет `%`» в двух видах. Если снять повторы снимков (около 34) и лишние значения (около 8), останется около 109, это близко к оценке брифа. Удаление в Red — одно, тест «владельцу — «Имя» и «Настройки»; чужому — ни одного действия». Сверено: состав кнопок владельца покрыт `profile.scode.test.ts:70-86` (точный набор `['myReviews','rename','settings']` и `['reviews']`), «чужой без действий» — отменённое поведение. Строка таблицы верна. Эскалация Green→Red (`cardWithoutOccasion`) проверена: оба теста «повода нет» теперь передают настоящий `undefined`.

#### Отклонения автора от брифа

Все принимаю.

1. **`until` по `completedAt`, а не по статусу.** Принимаю: так точнее. Архивный поток без завершения не закрывает период, а снимок `full` (архивный поток) правильно даёт «с …» без «до».
   - **«Последнее занятие» — датой.** Принимаю: Р-6 точности не задавал, дата по зоне места (D-90).
   - **Детали потока — строкой ниже с отступом.** Принимаю: по снимкам читается лучше.
2. **`StudyWindowRowVo`/`MentoringRowVo` не экспортируются.** Принимаю: коды берут тип через `DataOf<Screen>`, наружу экспортированы только константы и `MENTORING_STATUSES`. Полноту статусов держит `tsc` через `rowOf` (`status: row.status` в picklist Vo).
3. **Приведение `as` в `ProfileWindows.availability()`.** Принимаю: комментарий объясняет причину (CODE-04), полноту ключей даёт `Record<AchievementKind, WindowAction>`. Привязка к Def — info выше.
4. **`getUserReviewStats` читается всегда и параллельно списку.** Принимаю. Буква таблицы сценариев брифа («пусто — остальных чтений нет») расходится, но тест закрепляет только отсутствие повода, имён и потока, а лишнее чтение счётчика дешевле второго последовательного шага. Мелочь: в пустом состоянии `streams` попадает в данные, но вид его не показывает. Это безвредно.
5. **Убраны слова «процент» из комментариев.** Принимаю: смысл сохранён («доли пройденного нет»), греп критерия 2 пуст.
6. **Числа графа без разбивки «до».** Разбивку «после» сверил сам (см. ниже). Расхождение с брифом (1181 против ≈1179) объясняется двумя самопереходами `prev`/`next` → `profileReviews`: бриф их не учёл.

Перенос `StudyDuration` (Q-1 → А). `git mv` — similarity 100%, класс и тест без правок. Экспорт — `frontend/app/src/index.ts:13`. Потребителей в `frontend/mentoring/chat` два (`history-step-text.ts`, `week-summary-text.ts`), а не три, как в брифе, — Red это отметил. Импорты — из `@u7-scl/fe-app`, старых `./study-duration` не осталось. `docs/architecture/frontend.md:10` и `ui-module.md:61` дополнены. Замечаний нет.

#### Сверка по брифу

- **Граф (рёбра среза).** `.dmg/graph.json` (свежий, 23:52) — 677 узлов и 1181 ребро. Новых узлов 11: 4 экрана и 7 действий (`profile/{study,mentoring,authoring,myReviews,reviews}`, `profileReviews/{prev,next}`). Новых рёбер 22:
  - `includes` — 4: `viewProfile` → четыре экрана, общая сторис (UI-03, Р-1);
  - `leadsTo` — 7: окна → свои экраны, `myReviews`/`reviews` → `profileReviews`, `prev`/`next` → `profileReviews`;
  - `reads` — 11: `profileStudy` → `getUserStudy`; `profileMentoring` → `getUserMentoring`, `listReviewsAbout`; `profileAuthoring` → `listCourses`, `listModules`; `profileReviews` → шесть UC из Р-9.

  Внешних `entries` нет, у `profile` нет ребра на `getUserMentoring` (критерий 4). `docs/state` — изменения объявленного все из брифа: «открыт человеку» у трёх UC, обратные ссылки «Читает UC», описания `profile` и `viewProfile`, 4 новые страницы.
- **Чеклист `frontend-tasks-status.md` § 5.**
  - `owner` — показ, а не право: оба UC отзывов `allowAll`, `listMyReviews` берёт адресата из субъекта; скрытие через `Visible.when`.
  - Листание подписано «◀️ Пред.»/«След. ▶️», не «Назад».
  - Условий по каналу нет. `hint` есть у экранов и у пяти действий карточки, нет у `prev`/`next` (warn выше).
- **ux § 9.** Окна субъекта не знают: строки владельца и чужого одинаковы. «Отзывы» различаются только заголовком и обращением в пустом состоянии (Р-9). Сам список один и тот же: оба UC в бэке зовут `reviews.findByRecipient` и `ReviewsAboutDqs`. Тексты — только факты, без оценок, мест, сравнений и процентов. «Самая долгая серия» — число из домена, не сравнение.
- **Приватность.** В данных «Менторства» только числа и корзины, без идентичностей студентов и `streamId`. В данных «Учёбы» нет `percent`/`studentId`/`streamId` — тест `profile-study.scode.test.ts:65`. `telegramId` есть только в тестах. Автор отзыва виден по решению брифа `reviews-about`.
- **UI-30/UI-32.** Логика профиля не импортирует код `peer-review`. Канал берёт только `@u7-scl/fe-peer-review-chat/public` (`ReviewCardText`). `public.ts` экспортирует только его, в `package.json` пакета есть `exports["./public"]`. Зависимость добавлена в `frontend/profile/chat/package.json`, `bun.lock` — одна строка.
- **DOM-18.** Решения — по полям готовых ответов UC (`achievements`, `direction`, `subjectId`, `completedAt`) и сравнением `uuid` (Р-11). Ветвлений по `view()`/state агрегатов нет. Замечаний нет.
- **ARC-04.** Домен — только через `@u7-scl/domain/<m>/contract`, `ReviewCard` — общий фрагмент `platform/ui` (как у `school-reviews.screen.ts`).
- **CODE-04.** JSDoc ≤ 6 строк или с `@see`; ссылок «Р-N/Q-N/брифа» нет; `@see roadmap/my-profile.md` существует. Повтор `description` в JSDoc Def — warn выше.
- **ООП и типы.** `ProfileWindows`, `ProfileReviewCard`, `StudyWindowText`, `MentoringWindowText` — классы с зоной ответственности. Типы — `profile-windows.types.ts`, `profile-review-card.types.ts`; исключение — `Params` (warn).
- **Критерии приёмки** (греп я запустил сам):
  - 2 — пусто;
  - 4 — пусто; `GetUserMentoringUcDef` есть только в `profile-mentoring.{screen,scode}`, его тесте и test-kit; тест цены Ф8 без правок (`profile.scode.test.ts:278`);
  - 6 — по `git status`: нет `backend/`, `data/`; в `platform/domain` — 3 × `visible: true` и JSDoc `list-my-reviews.uc.ts`; во `frontend/` — `profile`, `app` и два импорта `mentoring/chat`;
  - 7 — пусто;
  - 8 — `review-texts|review-cards|OUTCOME_LABELS|SIDE_LABELS` пусто; `fe-peer-review` — только `…/public`;
  - 9 — оба грепа пусты, включая тесты;
  - 10 — `profile.view.test.ts:159-188`;
  - снимки — шесть примеров карточки: изменились пять, и только строкой кнопок (сверил парсером `.snap` HEAD против рабочего дерева), `newcomer` не изменился; добавлено 13 снимков.
- **Документы.** `frontend.md`, `ui-module.md`, `docs/state` — обновлены. Остальное (Ф12, оркестратор) в шаг автора не входило.

Проверенные ID: TST-04, TST-05, TST-08, TST-09, CODE-04, DOM-18, ARC-04, ARC-14, UI-03, UI-30, UI-32 (глазами), D-OS-8, D-OS-10, D-90, D-UI-120, D-UI-148, ux § 9, чеклист `frontend-tasks-status.md` § 5.

#### Дубль вне границ

- `frontend/school/logic/src/explore-school/school-reviews.scode.ts:46-58, 79` — та же самодельная пара «прижим номера и края листания», вместо `PageWindow` из `fe-app`.
- `ProfileReviewCard` — третья сборка `ReviewCard` (`school-reviews.scode.ts`, `frontend/peer-review/logic/src/read-scope-reviews/review-cards.ts`) — уже кандидат в долг (Р-10, Q-2).
- Слова исхода в трёх местах (Р-12) и второй «понедельник» `HistoryCalendar.mondayOf` (Р-13) — без изменений, кандидаты Ф12.

#### Итог

Коммитить можно после чистки тестов видов (TST-08, error): удалить около 34 повторов снимков и около 8 лишних значений в тестах кода, каждое — строкой «что защищал → снимок или тест». Перечень сценариев видов задал бриф, так что решает оркестратор; рекомендую чистить сейчас: правка только в тестах одного модуля, поведение не теряется. Остальные warn (`PageWindow`, `hint` у листания, JSDoc Def, `Params` в `*.types.ts`) дешёвые, их можно сделать в тот же заход.

- Кандидат в машинную проверку: CODE-04 (JSDoc над `ScreenDef.define` пересказывает `description`) — уже второй срез подряд. Уровень — test: правило сканера Def «JSDoc Def не длиннее 2 строк без `@see`».
- Проверки (запускал сам):
  - `git status`, `git diff HEAD`, просмотр всех новых файлов;
  - `bun test` по каждому тесту `frontend/profile/{logic,chat}` и `frontend/app/src/study-duration.test.ts` — все зелёные, числа выше;
  - греп-критерии 2, 4, 6–9;
  - разбор `.dmg/graph.json` и `bunx dmg-core show profileReviews`;
  - сравнение старого и нового `.snap` парсером (копия HEAD в scratchpad).

  Полный `check` не запускал: гейт зелёный по брифу вызова.
- Эскалации: нет.
- Сомнение: таблица «Сценарии тестов и владельцы» в брифе → строки «Окно …: вид» требуют проверять тексты, которые уже держат снимки примеров (dmg-ui § 9) → в брифах Ф10–Ф11 задавать виду только то, чего снимок не различает (ряды, ссылки, варианты без примера), а тексты отдавать снимкам → около −30 тестов на срез такого размера и правка текста в одном месте вместо двух.
- Навигация: правило «точечная проверка не повторяет снимок» → `node_modules/dmg-ui/docs/guides/story-screen-notification-run.md` § 9; общий помощник листания → `frontend/app/src/page-window.ts` (нашёл грепом по списку `fe-app` в `frontend.md:10`).

### Чистка тестов по ревью — dmg-test-designer (Sonnet)

Чистка выполнена по пунктам 1–11 ревью. Прод-код и файлы автора (`profile-reviews.scode.ts`, `profile-reviews.screen.ts`, `profile-study.screen.ts`, `profile-reviews.view.ts`, `profile-reviews.types.ts`) не трогал.

#### Удалённые тесты

| Тест | Что защищал | Где покрыто |
|---|---|---|
| `profile-study.view.test.ts`, файл удалён целиком (10 тестов: порядок фактов, последнее занятие датой, даты потока, шаги и время, «… и ещё N», поток не найден, нет шагов, только `since`, пусто, нет `%`) | тексты окна «Учёба» | снимки `profileStudy full`, `minimal`, `empty` |
| `profile-mentoring.view.test.ts`, 11 из 12 (заголовок, статусы, период, студенты и исходы, потоки, «… и ещё N», отзывы как ментору, без `until`, без отзывов, без студентов, нет `%`) | тексты окна «Менторство» | снимки `profileMentoring full`, `oneStream`, `noReviews` |
| `profile-authoring.view.test.ts`, файл удалён целиком (5 тестов: порядок списков, только курсы, только модули, «… и ещё N», пусто) | тексты окна «Авторство» | снимки `profileAuthoring both`, `coursesOnly`, `empty`; «только модули» — та же ветка, что `coursesOnly` |
| `profile-reviews.view.test.ts`, 8 из 10 (заголовки свои и чужие, «Отзывов: N · потоков: M», «· i/N» и отсутствие `/`, карточка подтянулась, пусто свои и чужие) | тексты экрана «Отзывы» | снимки `profileReviews ownSingle`, `otherMiddle`, `ownEmpty`, `otherEmpty` |
| `profile.scode.test.ts`, 2 случая с 5 отзывами (владельцу, чужому) | видимость «Отзывов мне» и «Отзывов» | остались случаи с 0 отзывов: класс «число известно» |
| `profile-study.scode.test.ts`, случай `SHOWN + 4` | предел строк | остались «ровно предел» и «больше предела» |
| `profile-mentoring.scode.test.ts`, случай `SHOWN + 3` | предел строк | остались «ровно предел» и «больше предела» |
| `profile-mentoring.scode.test.ts` → «нет архивных и набора — их в разбивке нет» | пропуск нулевых статусов | слит с тестом порядка статусов (п. 7), см. ниже |
| `profile-authoring.scode.test.ts`, случай `SHOWN + 5` | предел названий | остались «ровно предел» и «больше предела» |
| `profile-authoring.scode.test.ts` → «только курсы — у модулей пусто» | пустой список модулей | тест «названия курсов и модулей как у домена и их число» |
| `profile-review-card.test.ts` → «текст и время отзыва — как в снимке» | `text` и `writtenAt` | проводка экрана: тест «карточка собрана из отзыва, повода, имён и потока» в `profile-reviews.scode.test.ts` |

#### Остальные правки

- **Оставлено во view-тестах.**
  - `profile-mentoring.view.test.ts`: один тест «нет потоков — только заголовок и «Потоков пока нет.»». У Def нет примера с `total: 0`.
  - `profile-reviews.view.test.ts`: два теста — «потоков в данных нет — «Отзывов: N» без потоков» и «Пред.» и «След.» одним рядом. Тест зоны D-90 для окна «Учёба» не добавлял.
- **Слияние (п. 7).** В `profile-mentoring.scode.test.ts` один тест «статусы по порядку; нулевой (завершён) не отдаётся». Набор из архива, двух идущих и набора, порядок и пропуск нуля проверяются вместе.
- **`profile-study.scode.test.ts` (п. 10).** Тест переименован в «поток не найден — названия нет».
- **`profile-reviews.scode.test.ts` (п. 8).** Для имён проверяется один вызов `getUsersByIds` (`toHaveLength(1)`). Состав людей остаётся за `ProfileReviewCard.people`. Убрал неиспользуемые импорты `AUTHOR` и `MENTOR`.
- **`profile.view.test.ts` (п. 11).** Свой `render` заменён тонкой обёрткой над `messageOf`, `linesOf` берётся из `profile-view.test-kit.ts`. Тест рядов остался без изменений.

#### Прогон

- `bun test frontend/profile`: 159 pass, 0 fail.
- `bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` (без `-u`): 466 pass, 0 fail. `.snap` я не правил: он уже изменён автором.
- `biome check --write frontend/profile`: чисто.
- Число тестов: удалено 42. View-тесты 37 → 3, scode-тесты и тест карточки на 8 меньше. Остальные файлы профиля без изменений.

### Правки по ревью — dmg-ui-author (Sonnet)

Все пять пунктов сделаны, тесты не трогал. `bun run scripts/agent-gate.ts` зелёный (полный `check`), `tsc` чисто.

1. **`PageWindow`.** В `frontend/profile/logic/src/view-profile/profile-reviews.scode.ts` номер и прижим к последней странице считает `PageWindow.of(reviews, params.page, 1)`. Края листания: `PageWindow.hasPrev(data.index)` и `PageWindow.hasNext(data.index, data.total)`. Поведение прежнее.
2. **`hint` у `prev`/`next`.** В `platform/ui/src/profile/view-profile/profile-reviews.screen.ts` добавил «Вернуться к более новому отзыву» и «Показать более ранний отзыв» (как в `scope-reviews.screen.ts`).
3. **JSDoc Def.** Сжал у `profile-reviews.screen.ts` и `profile-study.screen.ts` до 1–2 строк о том, чего нет в `description`.
4. **Тип `Params`.** Теперь `ParamsOf<Screen>` из `dmg-ui`, отдельного типа в файле кода нет.
5. **Заголовок «Отзывы мне».** В `frontend/profile/chat/src/view-profile/profile-reviews.view.ts` берётся из `ProfileScreenDef.actions.myReviews.label`.

Граф остался 677 узлов и 1181 ребро. `docs gen` обновил одну страницу `docs/state`, расхождений нет.

Красных тестов в чужих файлах нет. Два теста `profile-review-card.test.ts` из моей прежней эскалации в этом прогоне зелёные, значит тестировщик их уже поправил.
