# Бриф среза: mentoring-dmg-ui / Ф4б «Листание студентов и сравнение» (Р-22, D-OS-11)

Черновик `dmg-tech-lead` (Sonnet `high`, ≈222k, 9 мин), 2026-12-07, по коду после Ф4; приёмка — Opus (раздел «Приёмка брифа» в конце — правки поверх черновика имеют приоритет). Опора: [Ф3](./f3-students.md) (список, `StandingMarks`, `StudentRowLabel`, мир теста), [Ф4](./f4-mentoring.md) (`mentoring`: `studentOutcome`, `studentHistory`, «Хвосты Ф4»), `docs/ux.md` § 2, § 9 (D-OS-11, D-OS-10).

## Расхождения с постановкой и планом

1. **Копий листания четыре.** Точные места:
   - `frontend/streams/logic/src/view-stream-students/stream-students.scode.ts:28,99-101`, размер 20;
   - `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.ts:27,93-95`, размер 8;
   - `frontend/mentoring/logic/src/view-student-history/student-history.scode.ts:25,69-71`, размер 10;
   - `frontend/peer-review/logic/src/write-reviews/review-hub.scode.ts:34,74-78`, размер 5, `page` обязателен.

   Везде одно и то же: `pages = max(1, ceil(n/size))`, `page = min(запрошенная, pages-1)`, срез окна; `prev`/`next` в availability (`data.page > 0`, `data.page < data.pages - 1`): `stream-students:71-73`, `mentor-streams:74-76`, `student-history:50-52`, `review-hub:63-65`. `peer-review` — вне модулей трека; поведение не меняется, тесты хаба отзывов остаются.
2. **Старый монитор не даёт ничего, чего нет в `GetStreamProgress` и `GetStudentProgress`.** В строке старого монитора — маркер, имя, полоса модуля с %, «эмодзи прозвище: N мин» и кнопки ⛔ ✅ 🔄 (`monitor.ts:184-206`, `student-rows.ts:82-90`). `dominantCategory` и `medianTimeMinutes` приходят в строке домена (`stream-progress.types.ts:26-48`); правило «наибольшее число шагов, ноль — пусто» (`student-progress.dqs.ts:280-296`) совпало с прежним `dominantOf` (`student-rows.ts:90-93`). Что куда — таблица «Сведения монитора».
3. **Старых адресов списка в данных нет.** Ф3 не в релизе (`bd2e5f98e` не предок `v0.11.0`). У `streamStudents` пропадает `page`, появляется `studentId`; `data/links` и `data/conversations` прежних адресов не содержат. `dmg-data-keeper` подтверждает в Ф5.
4. **Карточка требует `getStudentProgress` одного студента.** В мире Ф3 это чтение отвечает `NOT_FOUND` (`streams-students-world.test-kit.ts:128-130`) — мир переделывается.

## Границы

- **Трогаем:**
  - **Описание** (`platform/ui/src/streams/view-stream-students/`): `stream-students.screen.ts` (экран становится карточкой); новый `stream-compare.screen.ts` (`streamCompare`); `view-stream-students.story.ts` (`screens` + сравнение, `leads` + `SetStudentOutcomeStoryDef`, `ViewStudentHistoryStoryDef`); `streams.ui-module.ts`, `platform/ui/src/index.ts`; описание действия `students` в `view-stream/stream-card.screen.ts:106-111`.
  - **Код и канал `streams`:** `frontend/streams/logic/src/view-stream-students/{stream-students,stream-compare}.scode.ts` + тесты; `streams-codes.ts`, `streams-students-world.test-kit.ts`; `shared/standing-marks*`, `shared/student-row-label*` — как есть; `frontend/streams/chat/src/view-stream-students/{stream-students,stream-compare}.view.ts` + тесты; `standing-legend.ts`, `streams-chat.views.ts`; `package.json` `fe-streams-chat`: + `@u7-scl/fe-app` (ARC-14).
  - **Общее → `frontend/app/src`:** `PageWindow` (+тест); перенос `StudyRecordStates`, `StudyStatus` (из `learning/logic/src/shared/`), `StudyStatusLines`, `ProgressBar` (из `learning/chat/src/shared/`) с тестами; импорты в `learning` и `streams`; `package.json` `fe-learning-chat`: + `@u7-scl/fe-app` (ARC-14).
  - **Замена копий листания** в `mentoring/logic`, `peer-review/logic` (расхождение 1).
  - **`mentoring` — возврат из «Итога»** (приёмка, п. 1): `toStudent` и успех `studentOutcome` → карточка студентов; `leads` `setStudentOutcome` + `ViewStreamStudentsStoryDef`.
  - **Оболочка:** `runners/u7-bot/src/ui/open-school-bot.preview.test.ts:437-456` и снимок; e2e `streams-catalog` (`:71-90`), `mentor-management` (`:87-120`), `mentoring` (`:103-152`).
- **Не трогаем:** `controllers/mentor/**`, `student-rows.ts`, `mentor-stream-codes.ts`, `stream-bridge-controller.ts`, `bridge.const.ts` (Ф5); экраны `learning` по существу; домен и `backend/*`; `dmg-core`/`dmg-ui`, `data/`, `dependsOn`, `entries`.

## Решения брифа

| # | Решение | Основание / как переиграть |
|---|---|---|
| 1 | Экран `streamStudents` («👥 Студенты») — **карточка**: метрики потока и один студент. Адрес `{ streamId, studentId?, showLeft? }` (`v.strictObject`). Канонический адрес без `studentId` (первый по порядку домена) и без `showLeft`. Новый экран `streamCompare` («📋 Сравнить всех»), адрес `{ streamId, sort?, showLeft?, page? }`, второй слот `screens` той же сторис `viewStreamStudents`. | Общая сторис — переход без `leads` (UI-03). Вход `/link` — на оба. |
| 2 | **Список листания — `ListPlace.of(ids, index)`** (`list-place.ts:11-21`). `ids` — `studentId` записей показанного списка в порядке `getStreamProgress` (Р-6, порядок домена); экран его не пересчитывает (DOM-18). Данные: `place: PlaceData` (позиция `index/total`, `prevId`/`nextId` — сами `studentId`). Образец — `program-lesson.scode.ts:76-93,110-111` (`CardGuard.neighbor`, `Visible.when`). Адрес — объект: состав меняется, студент остаётся на месте, позиция пересчитывается при открытии. | D-OS-11 |
| 3 | **Студент вне выборки.** (а) `studentId` нет среди записей потока → отказ `StudentErrors.NOT_FOUND` текстом, `getStudentProgress` не вызывается (адрес — недоверенные данные). (б) Есть, но скрыт фильтром (выбывший, `showLeft` не задан) → **показан**; `ids` = выбранные по фильтру + он на своём месте порядка домена. (в) `showLeft` оставляет текущего студента; `hideLeft` оставляет невыбывшего, выбывшего заменяет первым (адрес без `studentId`). (г) Показанный список пуст (все выбыли и скрыты) → блока студента и `place` нет, есть «🚪 Показать выбывших». (д) `summary.total = 0` → только «⬅️ К потоку». | Тактика; переиграть — один метод построения `ids` |
| 4 | **Чтения карточки:** `getStream` ×1 (название, `canManage`), `getStreamProgress` ×1 (строки и сводка), `getStudentProgress` ×1 (текущий; поток записи сверен по строкам, чужая запись не читается), `getUsersByIds` ×1 (только пользователь текущего студента). Не зависит от N; `getStreamMembers` — 0. **Сравнение:** `getStream` ×1, `getStreamProgress` ×1, `getUsersByIds` ×1 по пользователям страницы, `getStudentProgress` — 0. Сбой имён — «Студент» (ERR-07, как Ф3). Сбой `getStudentProgress`/`getStreamProgress` — отказ текстом. | ФР-4, критерий 4 spec |
| 5 | **Состав блока студента** — таблица «Сведения монитора»; без раскладки `studyProgress` (D-OS-11 «Отвергнуто»). Строки: заголовок `{маркер} {имя}` и позиция «i/N»; строки статуса и последнего занятия — те же слова, что на `studyProgress` (`StudyStatusLines`); `Модуль: полоса k/m, %`; `📁 Проекты: N из M`; `Проект «…» k/m` и `Урок «…»` (пока программа не пройдена; названия — `ProgramTitle.clean`); `⏱ Типичное время на шаг: N мин.` и преобладающая категория («🏃 Бегун»). Нет данных — строки нет. Подпись «**подпись:** значение» (ux § 2). | Р-22, Р-17 |
| 6 | **Состояние записи и строка статуса — те же классы, что у `studyProgress`**: `StudyRecordStates.of(student, awaitsOutcome)`, `StudyStatus.of(state, card)`. Они, `StudyStatusLines`, `ProgressBar` выносятся в `fe-app` отдельным коммитом, байт в байт, тесты переезжают (второй потребитель — D-OS-8). Слова канала в `fe-app` формально шире «`fe-app` не знает каналов» (`frontend.md:10`), прецедент — `RowLabel`; при третьем потребителе или web — пакет `chat-kit` (`naming.md:35`). | D-OS-8; переиграть — перенос двух файлов |
| 7 | **Кнопки карточки** — таблица ниже. «🎯 Итог» скрыт, если нет `canManage` (ответ `getStream`), и у выбывшего (тот же предикат, что `study-progress.scode.ts:68-69`). Роли в тестах кода не перебираются — только `canManage` да/нет (роли — тестам Policy). | `ux.md` § 2 |
| 8 | **Сравнение.** Таблица текстом, строка `StudentRowLabel.of(маркер, имя, %)` (≤ 44, Ф3) + заметка: «пауза N дн.» (`pause`, `longPause`; дни из `lag.hoursSinceLastActivity`, как `StudyStatus`) или «ждёт итога» (`awaiting_outcome`). Для `slowPace`, `onTrack`, итогов и выбывших заметки нет. Сортировки (параметр `sort`, по умолчанию «по состоянию» = порядок домена): «по прогрессу» — `progress.percent` по убыванию; «по последнему занятию» — давнее выше, без активности (`hasActivity: false`) — первые, итоги и выбывшие — в конце в порядке домена. Сортирует код по полям ответа, стабильно, класс `StudentSort` в `streams/logic/src/shared/`. Страница 20; смена сортировки и `showLeft` сбрасывают страницу; текущая сортировка — `disabled` (как фильтр «Моих потоков»). Легенда — по символам страницы (`StandingMarks.legend`, `StandingLegend`). | Р-22 |
| 9 | **`PageWindow` в `fe-app`** (`page-window.ts`, `page-window.types.ts`): `PageWindow.of(items, requestedPage \| undefined, size)` → `{ rows, page, pages, offset }` (`offset` — номер «5-й отзыв» в хабе отзывов); `PageWindow.hasPrev(page)`, `.hasNext(page, pages)`. Четыре экрана ставят свой размер и зовут класс. Переходы (`listAt`) остаются экранным. | Хвосты Ф4, D-OS-8 |
| 10 | **Направление `streams` → `mentoring` и граф.** Связь уже есть: `viewStream.leads` содержит `MyStreamsStoryDef`; встречная `mentoring` → `streams` тоже (`my-streams.story.ts`: `ViewStreamStoryDef`, `NewStreamStoryDef`). Новые рёбра `viewStreamStudents` → `setStudentOutcome`, `viewStudentHistory` и `setStudentOutcome` → `viewStreamStudents`: `start`-экраны, UI-03/UI-36 соблюдены. **`arch:check` — сразу после правки `leads`, до экранов.** | Новой связи модулей нет |
| 11 | Возврат из «Итога» — карточка студентов (приёмка, п. 1); из «Истории шагов» — как в Ф4, `studyProgress`. Тексты — D-OS-10: слов «отстаёт», «критическое отставание», «кандидат на снятие» нет (тест вида). | |
| 12 | Из `viewStreamStudents` убирается всё, что относилось к строке-кнопке: действие `open` с `row`; `StudentRowLabel` остаётся (таблица), `StandingMarks.mark` — маркер карточки. | UI-38 больше неприменим |

### Кнопки карточки

| Действие | Подпись | Показ | Куда |
|---|---|---|---|
| `prev` / `next` | ◀️ Пред. / След. ▶️ | есть `place.prevId` / `nextId`; на краях скрыты; у единственного студента листания нет | карточка `{ streamId, studentId: сосед, showLeft? }` |
| `progress` | 📊 Прогресс | есть студент | `studyProgress { studentId }` |
| `result` | 🎯 Итог | есть студент, есть `canManage`, не выбыл | `studentOutcome { streamId, studentId }` |
| `history` | 📜 История шагов | есть студент (всем, Р-20) | `studentHistory { streamId, studentId }` |
| `compare` | 📋 Сравнить всех | показанный список не пуст | `streamCompare { streamId, showLeft? }` |
| `showLeft` / `hideLeft` | 🚪 Показать / 🙈 Скрыть выбывших | только при `summary.left > 0`, по `params.showLeft` | карточка (решение 3в) |
| `toStream` | ⬅️ К потоку | всегда | `streamCard` |

Сравнение: `sortStanding`, `sortProgress`, `sortActivity` (по состоянию / прогрессу / последнему занятию), `showLeft`/`hideLeft`, `prev`/`next` (страницы), `toStudents` («⬅️ К студентам» → карточка с тем же `showLeft`). Кнопок на студента нет.

### Сведения монитора — что с ними

| Сведение (старый монитор) | Где теперь |
|---|---|
| Маркер `lagMarker` (🛑⚠️🏃 и итог ✅🟡❌🚫; `student-rows.ts:82-90`) | `StandingMarks` (+ ⏳): заголовок карточки, таблица |
| Имя; без профиля — 8 знаков id (`monitor.ts:336-338`) | имя; без профиля — «Студент» (решение Ф3) |
| Полоса модуля `k/m` и % (`monitor.ts:190-196`) | карточка — полоса и %; таблица — %; шаги проекта — `Проект «…» k/m` |
| «Эмодзи прозвище: N мин» (`monitor.ts:198-205`) | строка темпа карточки (`dominantCategory`, `medianTimeMinutes`) |
| ⛔ ✅ 🔄 в строке | «🎯 Итог» (ментору) |
| «Метрики группы» (`monitor.ts:262-280`) | шапка карточки: «Студентов N, учатся M, выбыли P» + итоги (как Ф3) |
| Две легенды; «кандидат на снятие» (`monitor.ts:291`) | таблица — легенда по символам страницы, мягкие слова; «кандидат на снятие» не переносится (D-OS-10) |
| Детали: проект, урок, последняя активность, статус (`monitor.ts:392-480`) | карточка — проект, урок, `📅 Последнее занятие`, строка статуса |
| Занятия, «закрыто таймером», категории с диапазонами, дата записи | «📊 Прогресс» (Ф2) |
| Причина ухода: «не начал / покинул сам / снят ментором» (`student-rows.ts:63-69`) | строка статуса выбывшего — всем, мягко: «🚪 Ушёл сам», «🚪 Снят ментором», «🚪 Не начинал» (приёмка, п. 3) |

## Шаги

1. **Подготовка, отдельными коммитами, гейт зелёный (flash по образцу, без новых сценариев):**
   - `PageWindow` (+`page-window.test.ts`: границы окна, за концом — последняя, пусто — страница 0 из 1, ровно размер — одна, `offset`, `hasPrev`/`hasNext`); замена в четырёх экранах; тесты границ окна в экранах удаляются (таблица TST-08);
   - перенос четырёх классов в `fe-app`, импорты, `package.json` двух chat-пакетов, `bun install`; тесты переезжают, не копируются.
2. **`dmg-test-designer` (Sonnet `high`), red** — после подготовки:
   - мир: `StudentsWorld` — `getStudentProgress` отвечает по студенту (имя, состояние, карточка), `getStream` с признаком `canManage`; журнал чтений;
   - карточка (`stream-students.scode.test.ts`): первый без `studentId`; адрес с `studentId` держит студента при смене состава (добавлен впереди — тот же студент, новая позиция); порядок домена; края и единственный студент; студент скрыт фильтром — показан; чужая запись — `NOT_FOUND` без чтения прогресса; `showLeft`/`hideLeft` (решение 3в); блок по полям UC, без данных — без строки; кнопки по `canManage` да/нет × состояние (учится, ждёт итога, итог есть, зачислен, выбыл); переходы; пусто, все выбыли, потока нет, отказ имён и прогресса; **число чтений N = 2, 5, 25**: `getStreamProgress` = 1, `getStudentProgress` = 1, `getStreamMembers` = 0, `getUsersByIds` ≤ 1 и только текущий пользователь;
   - сравнение (`stream-compare.scode.test.ts`): три сортировки (стабильность, активность — решение 8), текущая `disabled`, сброс страницы, страницы по 20, выбывшие, пусто, чтения (`getStudentProgress` = 0, имена ≤ 1 по странице), `toStudents`; легенда и заметки;
   - `studentOutcome`: «⬅️» и успех ведут на карточку `{ streamId, studentId }` (правка тестов Ф4 по месту, не копия);
   - виды: карточка (шапка, итоги, строки блока, «i/N», нет кнопок на студента, нет оценочных слов), сравнение (таблица, заметки, легенда);
   - e2e (таблица TST-08); снимки — после экранов;
   - `StudentSort` — свой тест; `StandingMarks`, `StudentRowLabel` — без правок.
   - **TST-09:** в `runners/u7-bot/**/open-school-bot.ui-app.test.ts` (и любых `*.ui-app.test.ts`) **не писать** тесты схемы `params` (`strictObject`, необязательные поля, допустимые значения `sort`, отказ лишнего поля) и перечней состава (список сторис, экранов, `start`, `leads`, дерево) — ревью ловил их три фазы подряд. Это поведение `valibot` и дубль `arch:check`/графа.
   - **ARC-12 / CODE-04:** в коде и тестах нет ссылок на бриф, фазы и решения трека («Р-22», «Ф4б», «D-OS-11», «из брифа» и т. п.); описания — по смыслу.
3. **`dmg-ui-author` (Sonnet):** сначала `leads` и `arch:check`; затем экраны, сторис, `.scode`, `.view`, `StudentSort`, реестры (`streams-codes.ts`, `streams-chat.views.ts`, `streams.ui-module.ts`, `index.ts`); описание `students` карточки потока; возврат `studentOutcome`.
4. **flash:** примеры и снимки (после экранов), правка e2e по таблице; CH-01 (`ExampleLimits`) по худшему случаю.
5. **Ревью (Opus):** UI-правила, граф, TST-08/TST-09.

## Читаемость графа

1. **Входы:** карточка потока → «👥 Студенты»; `/link`; `studentOutcome`/`studentHistory` — из карточки через `leads`, как из `studyProgress`.
2. **Общие экраны:** `studyProgress`, `studentOutcome`, `studentHistory` — по одному узлу.
3. **Граф не покажет:** листание по `studentId`, «студент скрыт фильтром — показан», доступность «Итога» по `canManage` и состоянию, сортировки. Где читать: описание экранов, примеры.
4. **Прирост:** +1 экран `streamCompare`; рёбра: карточка ↔ сравнение, карточка → итог, → история, итог → карточка; `leads` +3. До: 551 / 925 (отчёт Ф4). Числа после — в отчёт автора.

## Было → станет

| Что | Было (Ф3) | Станет |
|---|---|---|
| «👥 Студенты» | список строками-кнопками, 20 на страницу | метрики потока + один студент, листание |
| Адрес | `{ streamId, page?, showLeft? }` | `{ streamId, studentId?, showLeft? }` |
| Строка студента | «{маркер} {имя} — N%» кнопкой | блок: маркер, имя, статус, полоса модуля и проектов, проект и урок, темп, последнее занятие |
| Путь до итога | поток → список → студент → «Итог» (4 нажатия) | поток → «👥 Студенты» → «🎯 Итог» (3 нажатия для первого) |
| После итога | `studyProgress` студента | карточка того же студента — дальше «След. ▶️» |
| Сравнение | нет | «📋 Сравнить всех»: таблица, 3 сортировки, выбывшие, страницы |
| Листание страниц | 4 копии расчёта | `PageWindow` в `fe-app` |

## Сохраняемое поведение

- Публичность: карточка и сравнение читаются всеми; различается только «🎯 Итог» (`canManage`).
- Порядок Р-6, значки, мягкие слова, сводка по всему потоку (не по фильтру), итоги — только ненулевые, выбывшие скрыты по умолчанию, окончившие и ждущие итога видны.
- Отказ — текстом; потока нет — отказ, а не пусто.
- «🏁» ведёт на `studyProgress` — не меняется. Старые коды монитора — прежний монитор до Ф5.
- Тесты, закрепляющие состав: `open-school-bot.preview.test.ts:437-456`, снимки, `open-school-bot-views.test.ts`, `open-school-bot-screens.test.ts`, `open-school-bot.ui-app.test.ts`, `stream-card.scode.test.ts` (переход `students` не меняется), `scripts/arch-check.test.ts`, `scripts/ui-file-names.test.ts`.

### Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| Ф3 scode: шапка и сводка (`:110-135`) | переписать под карточку | сводка по всему потоку → карточка и сравнение |
| порядок строк «экран не сортирует» (`:137`) | переписать | порядок домена → порядок листания и сортировка «по состоянию» |
| подпись строки, «Студент» (`:147-172`) | подпись — сравнение; «Студент» — карточка | `StudentRowLabel` остаётся |
| легенда (`:185-215`) | перенести в сравнение | легенда по странице |
| фильтр «выбывшие» (`:221-290`) | перенести в оба | видимость, кнопки, сброс страницы |
| страницы (`:296-390`) | в сравнение; «за концом» и границы окна — `page-window.test.ts` | окно страницы, края |
| состояния, отказы (`:393-455`) | переписать на оба экрана | пусто, все выбыли, отказ |
| чтения N=2,5,25 (`:458-505`) | переписать | карточка: 1/1/0/≤1; сравнение: 1/0/0/≤1 |
| строка → прогресс (`:508-519`) | удалить | строки-кнопки нет → «📊 Прогресс» в тестах карточки |
| `student-row-label.test.ts`, `standing-marks.test.ts` | оставить | — |
| Ф3 вид (`stream-students.view.test.ts`) | переписать | итоги, пустые состояния — карточка; легенда — сравнение |
| `mentor-streams.scode.test.ts:221,230`; `student-history.scode.test.ts:308,317`; `review-hub.scode.test.ts:209,219` | удалить | границы окна и «за концом» → `page-window.test.ts`; в экране остаются размер, `prev`/`next`, фильтр |
| `streams-catalog.e2e:71-90` | переписать | гость: карточка, нет кнопок на студента; «📊 Прогресс» → прогресс |
| `mentor-management.e2e:87-120` | переписать | карточка студента → «⬅️ К потоку» |
| `mentoring.e2e:103-152` | переписать | три нажатия; студент по имени — «След. ▶️» до имени; после итога — карточка |

## Внешние зависимости

Читаем (`stream`/`user`, без новых `dependsOn`): `GetStreamUcDef`, `GetStreamProgressUcDef`, `GetStudentProgressUcDef` (в `reads` карточки), `GetUsersByIdsUcDef`. Входящие: `streamCard.students`, `studentOutcome`. Исходящие: `studyProgress`, `studentOutcome`, `studentHistory`, `streamCard`. Побочных эффектов нет.

## Коды моста для Ф5 (`mentor:monitor:*`)

| Старый код | Ведёт на |
|---|---|
| `view-stream-mentor:students:<streamId>` (`mentor-stream-codes.ts:50`), `students` в `monitorPath` (`stream-bridge-controller.ts:98`), `mentor:monitor:students:<streamId>` | `streamStudents { streamId }` |
| `mentor:monitor:students-all:<streamId>` | `streamStudents { streamId, showLeft: true }` |
| `view-stream-mentor:student-detail:<studentId>` (`:51`), `student-detail` (`:99`), `mentor:monitor:detail:<studentId>` | `studyProgress { studentId }` (в коде нет `streamId`) |
| `mentor:monitor:history`, `complete`, `complete-confirm(-confirm)`, `mark-abandoned(-confirm):<studentId>` | `studyProgress { studentId }` |

До Ф5 все ведут в старый монитор.

## Правила (ID)

UI-01…UI-07, UI-11, UI-24, UI-35, UI-36, UI-37, UI-38 (строка-кнопка убрана), NM-01 (`stream-compare.*`), CH-01, DOM-18, ERR-07, ARC-12, ARC-14, TST-08, TST-09, CODE-04, D-72 (признаки `canManage`, не роли); проект: D-OS-8, D-OS-10, D-OS-11, класс вместо хелпера, типы в `*.types.ts`, без `!`-полей и `MdText`.

## Документы (правит оркестратор)

- `conductor/architecture/decisions.md`: D-OS-11 «Сейчас» (студенты потока), D-OS-8 «Уточнено» (`PageWindow`, `StudyRecordStates`, `StudyStatus`, `StudyStatusLines`, `ProgressBar` в `fe-app`);
- `conductor/architecture/frontend.md:10`: список `fe-app` и оговорка про слова канала;
- `docs/ux.md` § 2: «студенты потока» в примерах листания; `release-check.md`, `controller-to-dmg-ui.md` — Ф6; `plan.md` Ф5: коды моста — таблица выше.

## Критерии приёмки

1. `check`, `arch:check` (UI-37, UI-24, UI-36, ARC-14), `dmg:check`, `graph` зелёные; узлы и рёбра до/после.
2. Число чтений N = 2, 5, 25: карточка — `getStreamProgress` 1, `getStudentProgress` 1, `getUsersByIds` ≤ 1, `getStreamMembers` 0; сравнение — 1 / 0 / ≤ 1 / 0.
3. «👥 Студенты» — метрики и один студент, кнопок на каждого нет; `grep "row:" platform/ui/src/streams/view-stream-students` пуст. До итога первого студента от «Мои потоки» — три нажатия (e2e `mentoring`), до остальных — плюс «След. ▶️»; после итога — та же карточка.
4. `grep -rn "Math.ceil" frontend/*/logic/src` не находит расчёта страниц вне `PageWindow`; четыре экрана на `PageWindow`.
5. «🎯 Итог» скрыт без `canManage` и у выбывшего (тесты); «📜 История шагов» и «📊 Прогресс» — у всех.
6. Края листания, студент вне выборки (скрыт фильтром — показан; чужая запись — отказ), все выбыли, пусто — тесты.
7. Сравнение: три сортировки, выбывшие, страницы; нет кнопок на студента.
8. Снимки на каждый пример; `ExampleLimits` зелёный. Примеры карточки: учится (ментор), учится (без `canManage`), ждёт итога (ментор, первый), итог есть (ментор, последний), выбыл (`showLeft`), единственный студент, без профиля, самое длинное имя/проект/урок, все выбыли, пусто, зачислен до старта. Сравнение: по состоянию, по прогрессу, по последнему занятию, вторая страница, выбывшие показаны, все выбыли, пусто.
9. `grep -rniE "отстаёт|критическое отставание|кандидат на снятие" platform/ui/src/streams frontend/streams` пуст; `grep -rnE "Р-[0-9]+|Ф4б|D-OS-" frontend platform/ui/src runners/u7-bot/src --include=*.ts` не находит новых.
10. Тесты базовой линии зелёные либо по таблице TST-08; число тестов — сигнал.

## Приёмка брифа (Opus, 2026-12-07)

Черновик принят с правками:

1. **Возврат из «Итога» — карточка студентов** (было в черновике: `studyProgress`, сомнение `tech-lead`). Ментор ставит итоги подряд: итог → карточка того же студента → «След. ▶️». `toStudent` и успех `studentOutcome` → `streamStudents { streamId, studentId }`; `leads` `setStudentOutcome` + `viewStreamStudents` (связь `mentoring` → `streams` уже есть, UI-37 без роста). «📜 История шагов» не трогаем: она публичная, студент приходит в неё из своего прогресса. Из «🏁» → прогресс → итог → карточка: итог виден в маркере и строке статуса, потери нет. Тесты `studentOutcome` правятся по месту.
2. **Слова канала в `fe-app`** — принято (решение 6): прецедент `RowLabel`, новый пакет ради двух классов — нет; оговорка в `frontend.md`.
3. **Причина ухода** — вопрос Нурболату (herald `q_4slxlhuuqo`): A — всем мягко, B — только `canManage`, C — не показывать. Рекомендован A (данные публичны по умолчанию; значок 🚫 и так виден всем; «не обеднять»). **Решено: A** (по таймауту, 2026-12-07; переиграть — одна правка `StudyStatusLines` и снимков). Затрагивает `StudyStatusLines` (общая строка статуса — и на `studyProgress`), данные — `StudentView.outcome.signs`, домен не меняется.
   Шаг: red — тесты строки статуса выбывшего по признаку причины (три варианта + «🚪 Ушёл из потока», если причины нет) в тесте `StudyStatusLines`; автор — правка `StudyStatusLines` (после переноса в `fe-app`) и чтение признака из данных `studyProgress`/карточки; снимки `studyProgress` с выбывшим меняются ожидаемо.

## Подготовка (flash, `migrator`)

- **`md-F4b-prep1` — `PageWindow`** [50e2b33] ($0.042, 32 хода): класс и тест в `fe-app` (тип `PageWindowData<T>`), четыре экрана на нём. Удалены тесты границ окна (покрыто `page-window.test.ts`): `mentor-streams` — «вторая страница — 9…16; последняя — остаток», «номер за концом — последняя страница»; `student-history` — те же два; `review-hub` — «страница за концом — последняя», «пять карточек ровно — одна страница» (размер 5 держат тесты «страница 0/1 из семи»). Тестов 683 → 685 в затронутых пакетах.
- **`md-F4b-prep2` — перенос классов** [e9e446c] ($0.024, 25 ходов): `StudyRecordStates`, `StudyStatus`, `StudyStatusLines`, `ProgressBar` → `fe-app` (`R100`), `fe-learning-chat` + `@u7-scl/fe-app`; тестов 569 = 569. Сомнение: одноимённый `StudyStatusData` в `study-status.ts` и `study-status-lines.ts` — наружу отданы только классы; при внешнем потребителе типов — переименовать один.

## Red — отчёт `dmg-test-designer` (Sonnet `high`, ≈258k, 13 мин)

Файлы: `stream-students.scode.test.ts` (переписан), `stream-compare.scode.test.ts` (новый), `shared/student-sort.test.ts`, `stream-students.view.test.ts`, `stream-compare.view.test.ts`, `streams-students-world.test-kit.ts` (расширен: `getStudentProgress` по записи, `withStudents`, `withoutProgressCalc`), `student-outcome.scode.test.ts` (по месту), `frontend/app/src/study-status-lines.test.ts` (новый), e2e `streams-catalog`, `mentor-management`, `mentoring`. TST-09 и ARC-12 соблюдены.

**Ожидается от автора (имена из тестов):**
- Карточка: данные `streamTitle`, `summary`, `student?`, `place?`; `student` — `studentId`, `name`, `mark`, `state`, `status?`, `lastActivity?`, `signs`, `module`/`projects` `{completed,total}`, `currentProject? {title,completed,total}`, `currentLesson? {title}`, `medianMinutes?`, `category? {emoji,name}`. Действия `prev`, `next`, `progress`, `result`, `history`, `compare`, `showLeft`, `hideLeft`, `toStream`. Запись без расчётов → `STREAM_NOT_FOUND` (как `ProgressSource`).
- Сравнение: адрес `{streamId, sort?: 'standing'|'progress'|'activity', showLeft?, page?}` («по состоянию» — адрес без `sort`); действия `sortStanding`, `sortProgress`, `sortActivity`, `prev`, `next`, `showLeft`, `hideLeft`, `toStudents`; данные `streamTitle`, `summary`, `sort`, `students: {label, note?}[]`, `legend`, `page`, `pages`; `note` — `{kind:'pause', days}` (`Math.round(часы/24)`) | `{kind:'awaitsOutcome'}`.
- `StudentSort.of(rows, sort)` — стабильно, вход не меняется.
- `StudyStatusLines.of(state, status, lastActivity, signs?)`: приоритет `never_started` → `left_voluntarily` → `removed_by_mentor` → «Ушёл из потока».

**TST-08:** удалены «список публичен» (мир не моделирует актора — тест не мог упасть; различие держит `canManage` в таблице кнопок), «строка → прогресс» (scode и e2e — строки-кнопки нет, переход `progress` карточки); остальное перенесено или переписано по таблице брифа.

**Решения оркестратора по сомнениям red:**
1. **После итога — следующий студент, а не тот же.** Домен ставит завершивших в конец: «итог → та же карточка → След.» вёл бы не к следующему ждущему. `studentOutcome` получает необязательный `nextStudentId` (сосед по карточке до итога); `result` карточки передаёт `place.nextId`; успех → карточка `nextStudentId`, без него — текущего; «⬅️ К студенту» — всегда текущий. Из «🏁» (через прогресс) соседа нет — карточка того же студента. Переиграть — убрать параметр, одна правка экрана итога и тестов.
2. **Признаки ухода на `studyProgress`** — тесты scode и вида дописываются (общая строка статуса).

Доработка red (≈23k сверх, 1.5 мин): `nextStudentId` в тестах итога, карточки и e2e `mentoring` (итог последнему — его карточка, «След.» нет); `withSigns` в `LearningWorld`, `signs` в данных и виде `studyProgress` (4 + 4 теста).

## Отчёт автора (`dmg-ui-author` Sonnet, ≈200k, 9 мин)

Red зелёные без правки тестов; `check` 6862 теста; `arch:check`, `dmg:check` чисто; граф 551/925 → 563/938. Файлы: описание карточки и `stream-compare.screen.ts` (11 и 8 примеров), `leads` двух сторис, адрес `studentOutcome` + `nextStudentId?`, `study-progress.screen.ts` (`student.signs`), код `streams` (карточка, сравнение, `StudentSort`), виды, `StudyStatusLines` (+ `signs?`), `studyProgress` передаёт признаки, preview — 19 примеров и снимки (`studyProgress` без изменений).

Отклонения: `canManage` — поле данных карточки; `summary` сравнения — `{total, left}`; схема места объявлена локально (у `learning` своя копия, модули по общей схеме не связаны); `place` у единственного студента есть, «i/N» рисуется при `total > 1`; «**Проект «…»:** k/m»; сортировки — один ряд, страницы — рядом. Сомнения: два `StudyStatusData` в `fe-app`; «кандидат на снятие» остаётся только в экранах `remove-candidate`/`candidate-notice` (вне среза).

## Ревью (`dmg-reviewer` Opus `high`, ≈200k, 5 мин)

Поведение и безопасность адреса по брифу: решение 3 (а–д), чтения (критерий 2), «🎯 Итог» по `canManage` и не у выбывшего, `nextStudentId` (карточка сверяет его заново — чужую запись не прочитать), `PageWindow` на четырёх экранах, TST-09 и ARC-12 соблюдены; `check` 6872, `arch:check` 0, граф 563/938. Отклонения автора приняты (кроме `signs: []` во всех примерах `studyProgress`).

- **error ×3 (TST-08):** тесты вызывающего повторяют правила вызываемых — сортировки в `stream-compare.scode.test.ts` (= `student-sort.test.ts`), значки/состояния/статусы в `stream-students.scode.test.ts` (у `StudyStatus` в `fe-app` своего теста нет), слова статуса и причины ухода в `stream-students.view.test.ts` (причины — в трёх местах). → `dmg-test-designer`: по одному случаю проводки, таблицы правил — в `study-status.test.ts` / `study-status-lines.test.ts` (переносом, вместе с дублями из `learning`).
- **warn:** e2e сверх таблицы TST-08 (листание, сравнение, «итог последнему») — оставить одну проводку сравнения; «нет действия `open`» (не может упасть); `reread` с `nextStudentId` без теста; пример `paged` сравнения (3 строки на средней странице, худший случай CH-01 не покрыт); соседи в примерах карточки ссылаются на самого студента; у `studyProgress` нет выбывшего с причиной; свободные функции `addStudent`, `noteText` без обоснования.
- **info:** `D-72` не в первом предложении JSDoc; `signs?` необязателен (новый вызывающий молча потеряет причину) → обязательный; тест «единственный студент» на данных, которых код не выдаёт; фикстура проверяет фикстуру; «отключённая сортировка не исполняется» (и `mentor-streams.scode.test.ts:306`) — проверка фреймворка; на пустой таблице видны сортировки.
- **Решения оркестратора:** все `error`/`warn` и дешёвые `info` — правка в срезе (тесты — `dmg-test-designer`, затем код и примеры — `dmg-ui-author`); сортировки на пустой таблице скрыть. `showLeft` теряется на круге «карточка → итог → карточка» — оставить: «Итог» у выбывших скрыт, скрытый фильтром студент всё равно показывается. Граф «до» 551/925 — по отчёту Ф4 (не 551/938, опечатка вызова).
- **Хвосты:** схема места — три локальные копии (`courses/shared` `PlaceFields`, `learning` `ProgramPlace`, `streams` карточка) → общий `PlaceFields` рядом с `ListPlace`/`PlaceData` — в долг; кандидат в машинную проверку — «тест отсутствия действия, которого нет в Def».

## Правка ревью и итог (2026-12-07)

- Тесты (`dmg-test-designer`, продолжение): дубли сведены к проводке; таблицы правил — `frontend/app/src/study-status.test.ts` (новый, 12), `study-status-lines.test.ts` (27); e2e — одна проводка сравнения; тест `reread` с `nextStudentId`; `signs` во всех вызовах явно.
- Код и примеры (`dmg-ui-author`, продолжение): `signs` обязательный (`StudyStatusLines.of`, схема `studyProgress`); выбывшие примеры `studyProgress` с причиной; `paged` — 20 длинных строк с заметками и легендой из 8 значков; соседи в примерах согласованы; обоснование свободных функций; `D-72` из JSDoc убран; сортировки скрыты на пустой таблице.
- Повторное ревью (Opus, ≈30k): `error`/`warn` закрыты. Осталось `info`: «сортировки скрыты на пустой таблице» держат только снимки `empty`/`allLeft` — без теста кода (хвост).
- Коммит среза `bb0c11c`; `check` 6840 pass (6718 до фазы: +122 — карточка, сравнение, `StudentSort`, `PageWindow`, `study-status`), `arch:check`/`dmg:check` чисто, граф 563/938.

## Хвосты Ф4б (для `summary-tails.md`)

- **Схема места листания — три копии** (`courses/shared` `PlaceFields`, `learning` `ProgramPlace`, `streams` карточка студентов) → общая рядом с `ListPlace`/`PlaceData` — в долг.
- **Тест «сортировки скрыты на пустой таблице»** (`stream-compare.scode.test.ts` «студентов нет»/«все выбыли») — одна строка, info повторного ревью.
- **Машинная проверка:** «тест отсутствия действия, которого нет в Def» (`not.toContain('<имя>')`) — ловится статически; рядом с кандидатом TST-09 (Ф4).
- **Два `StudyStatusData`** в `fe-app` (`study-status.ts`, `study-status-lines.ts`) — переименовать один при внешнем потребителе типов.
- **`showLeft` теряется на круге «карточка → итог → карточка»** — оставлено (итог у выбывших скрыт).
