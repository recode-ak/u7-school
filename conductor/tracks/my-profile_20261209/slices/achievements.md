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
