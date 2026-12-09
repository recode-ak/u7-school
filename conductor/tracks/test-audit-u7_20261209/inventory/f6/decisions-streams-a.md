# Решения Ф6 · streams A (`view-stream`, `view-stream-students`, `browse-streams`, `new-stream`, `shared`)

Тестов до → после: 329 → 216 (`CI=true bun test` по подкаталогам `frontend/streams/{logic,chat}/src/{view-stream,view-stream-students,browse-streams,new-stream,shared}`: 17 файлов → 15; 0 fail). Превью: `CI=true bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` — 444 pass, 0 fail (один прогон дал 1 fail в момент чужой мутации соседнего шага, повтор через минуту — зелёный).
Удалён файл: `stream-compare.view.test.ts`, `stream-edit.view.test.ts` (всё держит снимок примера).
Проверки: `bunx biome check` по затронутым каталогам — без ошибок; `bunx tsc --noEmit -p frontend/streams/logic` и `-p frontend/streams/chat` — без ошибок. Прод-код не менялся (`git status`: только тесты и этот отчёт); мёртвых экспортов не искал (тест-киты и помощники не тронуты).

## Мутации

Все — под `flock /tmp/claude-1000/tau7-f6-mutation.lock`, одной командой, откат копией. «До» — HEAD-версия теста (без правок шага), «после» — текущая. «П:» — снимок превью `streamX имя`.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| A | `chat/view-stream/stream-card.view.ts`: время старта → `00:00` | `stream-card.view.test`: «Старт … по зоне места», «место указано…» | П: `streamCard` все 9 примеров |
| B | `stream-card.view.ts`: «не задано» → «нет» | `stream-card.view.test`: «вправе править, слова нет: не задано» | П: `streamCard organizer`, `mentorRequests` |
| C | `stream-card.view.ts`: «Заявки (N)» → N+1 | `stream-card.view.test`: «requestsCount задан…», «число из двух знаков» | П: `streamCard mentorRequests` |
| D | `stream-card.view.ts`: подпись кнопки-ссылки «Войти в группу» → `x` | `stream-card.view.test`: «адрес пришёл: одна кнопка-ссылка…» | П: `streamCard enrolled` |
| E | `stream-card.view.ts`: `if (venue !== undefined)` → `true` | `stream-card.view.test`: «место указано…; нет — строки нет» | `stream-card.view.test`: «места нет — строки «📍 Место» нет» (оставлен) |
| E2 | `stream-card.view.ts`: «не задано» без `mayEdit` | `stream-card.view.test`: «не вправе править, слова у потока нет: строки про слово нет» | П: `streamCard viewer/enrolled/graduate/otherStream/longDescription` |
| F | `chat/view-stream/stream-edit.view.ts`: текст строки «Кодовое слово» | `stream-edit.view.test`: «заголовок и три строки…» | П: `streamEdit enrolling/started/completed` |
| G1 | `stream-compare.view.ts`: `pages > 1` → `> 0` | `stream-compare.view.test`: «страница одна — строки про страницу нет» | П: `streamCompare standing/progress/activity/leftShown/longest/allLeft/empty` |
| G3 | `stream-compare.view.ts`: «Студентов пока нет» → «Студентов нет» | «студентов в потоке нет» | П: `streamCompare empty` |
| G4 | `stream-compare.view.ts`: `page + 1` → `page` | «страниц несколько — «Страница k из n»» | П: `streamCompare paged` |
| G5 | `standing-legend.ts`: слово «выбыл» → «ушёл» | «легенда — значки данных…», «легенда называет только значки данных» | П: `streamCompare activity/paged/leftShown` |
| G6 | `stream-compare.view.ts`: легенда → пустая строка | те же два «легенда» | П: `streamCompare standing/progress/activity/paged/leftShown/longest` |
| G7 | `stream-compare.view.ts`: «ждёт итога» → «отстаёт» | «заметка стоит в строке своего студента», «нет оценочного «%s»» | П: `streamCompare standing/paged` |
| G8 | `standing-legend.ts`: слово `lagging` → «отстаёт» | «нет оценочного «%s»», «легенда — значки данных…» | П: `streamCompare standing/progress/paged` |
| H1 | `stream-students.view.ts`: `total > 1` → `> 0` | «единственный студент: «1/1» не рисуется» | П: `streamStudents single` |
| H2 | `stream-students.view.ts`: итоги `> 0` → `>= 0` | «ненулевые итоги…», «итогов нет — ни одной строки итогов» | П: `streamStudents` 12 примеров; `stream-students.view.test`: «ненулевые итоги названы с числом, нулевые отсутствуют» (оставлен) |
| H3 | `stream-students.view.ts`: «мин.» → «мин» | «темп — «⏱ Типичное время на шаг: N мин.»…» | П: `streamStudents studying … longest` (9) |
| H4 | `stream-students.view.ts`: «Все студенты выбыли» → «Все выбыли» | «все выбыли и скрыты» | П: `streamStudents allLeft` |
| H6 | `stream-students.view.ts`: строка урока всегда | «нет данных — нет строки…» | П: `streamStudents awaiting/outcome/waiting` |
| H7 | `stream-students.view.ts`: строка категории всегда | «нет данных — нет строки…» | П: `streamStudents waiting` |
| H8 | `stream-students.view.ts`: строки статуса не выводятся | «строки статуса и последнего занятия…», «выбывший: признаки исхода…» | П: `streamStudents studying … longest` (9) |
| J | `stream-card.scode.ts`: `student?.inProgress` → `student !== undefined` | 8 `it`: «запись… без живой (abandoned/advanced/requested) при живой записи в другом», «заявка (requested/declined)…», «выпускник (advanced/not_advanced)», «ушедший (abandoned)» | «заявка в идущем потоке…», «запись без живой (выпускник): кнопки нет…» |
| L | `stream-card.scode.ts`: кнопка «Изменить» по `canEditDescription` одному | 0 (дыра: правка только набора не проверялась) | «правится только набор: кнопка «✏️ Изменить»» (переписанная строка) |
| R | `stream-card.scode.ts`: у `drop` убран `caught: stay` | «отказ STUDENT_NOT_STUDYING…», «отказ STUDENT_NOT_FOUND…» | «отказ STUDENT_NOT_STUDYING перехвачен…» |
| M | `stream-students.scode.ts`: у «Итог» убран `canManage` | 4 строки матрицы «canManage × положение» | «canManage false, положение on_track» (оставлена) |
| N | `stream-students.scode.ts`: «Вернуть» по `student !== undefined` | 5 строк «canReinstate true, положение %s» + «зачисленный до старта (enrolled)» | «canReinstate true, положение on_track» (оставлена) |
| N2 | `stream-students.scode.ts`: «Вернуть» без `canReinstate` | «админ, не ментор…» | «админ, не ментор…» (оставлен) |
| U2 | `stream-students.scode.ts`: «Пред.» по `place !== undefined` | «у первого скрыта «◀️ Пред.»…», «единственный студент — листания нет» | «у первого скрыта «◀️ Пред.»…» |
| T | `stream-compare.scode.ts`: легенда по `shown` (весь список) | «легенда следует за страницей» | то же |
| T3 | `stream-compare.scode.ts`: «След.» всегда видна | «◀️ Пред. скрыта на первой…», «студентов нет — таблица пуста, листания…» | «◀️ Пред. скрыта на первой…» |
| T4 | `stream-compare.scode.ts`: сортировка до страниц отключена | «сортировка — по всему показанному списку», «страница — часть отсортированного списка» | «сортировка — по всему показанному списку» |
| T5 | `stream-compare.scode.ts`: легенда по всем студентам потока | «только значки показанной страницы…», «легенда следует за страницей» | «легенда следует за страницей» |
| T2 | `stream-compare.scode.ts`: убрана заметка «ждёт итога» | «заметка у студента: ждёт итога» | то же (оставлено) |
| Y | `stream-edit.scode.ts`: у `editKey` убран `caught: stay` | «отказ статуса ENROLLMENT_KEY_CLOSED (editKey)», строки ARCHIVED_READONLY | «отказ статуса ENROLLMENT_KEY_CLOSED (форма editKey)» |
| Y2 | `stream-edit.scode.ts`: у «Убрать слово» убрана скрытость без слова | «набор, право есть: все формы доступны» (по списку имён), «право есть, слова нет: скрыто» | «право есть, слова нет: скрыто» |
| V | `stream-details.scode.ts`: убрана строка `if (!stream.ok) return stream;` | — (тест «поток не найден» не падал бы иначе, чем от `tsc`) | `tsc`: TS2339 `Property 'value' does not exist` — транзит отказа чтения вынуждён типом (то же у `stream-create`, `stream-module-pick`, `stream-catalog`, `stream-card`, `stream-students`, `stream-compare`) |

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `chat/view-stream/stream-card.view.test.ts`: ««📅 Старт: дд.мм.гггг в чч:мм (UTC+5)» по зоне места» | Б-20 | дата и время по зоне места | снимок `streamCard viewer` и др., A |
| там же: «место указано — строка «📍 Место» под стартом» — половина «место указано» теста «место указано…; нет — строки нет» | Б-20 | строка места | снимок `streamCard viewer`, A; половина «нет» осталась (переписан) |
| там же: it.each «вправе править описание» (слово задано) | Б-6 | `canEditDescription` → слово открыто | снимок `streamCard started` (право только на описание), B/E2 |
| там же: «вправе править, слова нет: «🔑 Кодовое слово: не задано»» | Б-20 | строка «не задано» | снимки `streamCard organizer`, `mentorRequests`, B; данные — `stream-card.scode.test`: «вправе править, слова нет: ключа в данных нет, признак false» |
| там же: «не вправе править, слова у потока нет: строки про слово нет» | Б-15 / Б-20 | отсутствие строки | снимки `streamCard viewer`, `enrolled`, `graduate`, E2 |
| там же: «адрес пришёл: одна кнопка-ссылка…», «адреса нет: ни кнопки, ни строки про заявку» | Б-20 | кнопка-ссылка, строка про заявку, отсутствие | снимки `streamCard enrolled` и `viewer`, D |
| там же: «requestsCount задан — подпись «📨 Заявки (N)»», «число из двух знаков — «📨 Заявки (12)»» | Б-20 / Б-6 | подпись с числом | снимок `streamCard mentorRequests`, C; «12» — тот же код без класса входа |
| `chat/view-stream/stream-edit.view.test.ts`: «заголовок с потоком и три строки…» (файл удалён) | Б-20 | четыре строки текста | снимки `streamEdit enrolling/started/completed`, F |
| `chat/view-stream-students/stream-compare.view.test.ts`: «в заголовке — название потока», «строки таблицы… в порядке данных», «заметка стоит в строке…», «нет оценочного «%s»» (5 строк), «легенда — значки данных…», «легенда называет только значки данных», «страниц несколько…», «страница одна…», «студентов в потоке нет», «все выбыли и скрыты», «строки есть — ни одного пустого состояния» (файл удалён) | Б-20 / Б-15 | весь текст сравнения | снимки `streamCompare standing/progress/activity/paged/leftShown/longest/allLeft/empty`; мутации G1, G3–G8 |
| `chat/view-stream-students/stream-students.view.test.ts`: «первая строка — заголовок…», «итогов нет — ни одной строки итогов», «заголовок блока — «значок имя» и «i/N»», «единственный студент: «1/1» не рисуется», «строки статуса и последнего занятия», «модуль — полоса… проекты», «проект и урок названы», «темп… и категория», «нет данных — нет строки…», «выбывший: признаки исхода…», три пустых состояния | Б-20 / Б-15 / Б-3 | текст карточки | снимки `streamStudents studying/single/waiting/left/allLeft/empty…`; H1, H3, H4, H6–H8; причины ухода — `study-status-lines.test.ts` (помощник) |
| `logic/view-stream/stream-card.scode.test.ts`: «поток не найден — экран закрыт отказом» | Б-9 | транзит `getStream` | вынужден типом (V) |
| там же: «две живые записи (этот поток и другой)» | Б-6 | запись берётся по потоку карточки | «студент этого потока…», «живая запись только в другом потоке», вход `getStudentInStream {streamId}` в «зритель: …» (данные) |
| там же: it.each «запись этого потока без живой (abandoned/advanced/requested) при живой записи в другом» | Б-6 | `inProgress=false` → нет `activeStudentId` | «запись без живой (выпускник): кнопки нет даже при пришедшей ссылке», «заявка в идущем потоке…», J |
| там же: it.each «поток completed/archived (acceptsEntry false)» — строка `archived` | Б-6 | `acceptsEntry=false` | строка `completed` (переписана в одиночный) |
| там же: it.each «заявка (requested/declined)» — строка `declined` | Б-6 | не-`completed` исход | строка `requested`, J |
| там же: «без живой записи, у ментора и при записи в другом потоке — скрыта» | Б-6 | «Покинуть учёбу» скрыта | списки действий в «зритель…», «живая запись только в другом потоке…», «ментор набора…», J |
| там же: «отказ прав домена (ACCESS_DENIED) не перехвачен — вид отказа» | Б-9 / урок 7 | умолчание рантайма; `denyMessage` Policy | «отказ «студенты без исхода» — текст причины показан» (одна проводка refused на действие); Policy — `platform/domain` |
| там же: it.each «завершённая запись (advanced/not_advanced)» — строка `not_advanced`, проверка порядка кнопок | Б-6 / Def | `category==='completed'`; порядок объявлен | строка `advanced` (переписана), порядок — Def |
| там же: it.each «запись enrolled/active/abandoned» — строка `enrolled` | Б-6 | не-`completed` | строки `active`, `abandoned` |
| там же: «зритель и ментор без записи: действия нет» | Б-6 | нет записи → нет действия | «зритель: …» (`canChooseNext:false` в `toStrictEqual`) |
| там же: «выпускник другого потока…» | Б-6 | чтение по потоку карточки | вход `getStudentInStream {streamId}` в «зритель: …» |
| там же: it.each «выпускник (advanced/not_advanced)/ушедший (abandoned): кнопки нет» — две из трёх строк | Б-6 | `inProgress=false` | строка `advanced`, J |
| там же: it.each «(enrolled/active) groupInviteUrl» — строка `enrolled` | Б-6 | живая запись | строка `active` |
| там же: «живая запись в другом потоке: кнопки нет», «ментор потока: кнопки нет», «организатор школы: кнопки нет» | Б-6 | нет записи этого потока → нет ссылки | «гость без записи: кнопки нет даже при пришедшей ссылке» (тот же класс входа) |
| там же: it.each «зритель / студент этого потока без права» — строка «студент» | Б-6 | флаги правки false → query слова не зван | «без права править: query не зван…» (по `canSeeKey`, роль не различается) |
| там же: «без права правки кнопки нет», «архив: кнопки нет» | Б-6 | `canEdit*=false` → «Изменить» скрыта | «зритель: …» (список без `edit`); L |
| там же: it.each «набор, правится всё» | Б-6 | кнопка при обоих правах | заменена строкой «правится только набор» (L) |
| там же: «N — длина списка без потолка: заявок 12» | Б-6 | `requestsCount = length` | «ментор, заявок 3…» |
| там же: it.each «зритель / студент: список заявок не читается» | Б-6 | `canDecideRequests=false` | «админ (canManage true, canDecideRequests false): список не читается» |
| `logic/view-stream/stream-details.scode.test.ts`: «поток не найден — экран закрыт отказом с кодом потока» | Б-9 | транзит `getStream` | V (типом) |
| `logic/view-stream/stream-edit.scode.test.ts`: «подписи и подсказки форм: тексты дословно» | Б-20 / урок 7 | подписи форм из манифеста | снимки `streamEdit …` (подписи кнопок) |
| там же: «поток идёт, слово задано: доступно» («Убрать слово») | Б-6 | `canEditEnrollment` → доступно | «набор, слово задано: доступно» |
| там же: «права правки нет: скрыто» («Убрать слово») | Б-6 | скрыто без слова | «право есть, слова нет: скрыто» (без права слово не читается — ветка недостижима; Y2 роняет только оставленный) |
| там же: it.each «кодовое слово, поток идёт» — строка `поток идёт` | Б-6 | слово как есть, версия | строка «набор» (переписана в одиночный) |
| там же: строки `ARCHIVED_READONLY` (editStart, editKey) it.each «отказ статуса» | Б-6 | `caught: stay` | `ENROLLMENT_FIELDS_LOCKED` (editStart), `ENROLLMENT_KEY_CLOSED` (editKey), Y; список ошибок — `catches` в Def |
| `logic/view-stream-students/stream-students.scode.test.ts`: «студент из адреса — он и показан, позиция «i из N»» | Б-6 / Б-3 | выбор по адресу, позиция | «адрес держит студента при смене состава», `list-place.test.ts` |
| там же: «единственный студент — листания нет» | Б-6 | нет `prevId/nextId` | «у первого скрыта «◀️ Пред.», «След. ▶️» есть; у последнего наоборот; у среднего обе», U2 |
| там же: «запись другого потока — тот же отказ» | Б-6 | студент вне потока | «записи нет в потоке — отказ «студент не найден»» |
| там же: «showLeft — выбывшие в листании вместе со всеми» | Б-6 | фильтр | «выбывшие скрыты — листание их пропускает; показаны — …» |
| там же: «все выбыли, показаны — карточка первого», «потока нет», «отказ чтения прогресса потока», «отказ чтения прогресса студента» | Б-6 / Б-9 | транзит отказов чтений | V (типом); «все выбыли и скрыты…», «выбывшие скрыты…» |
| там же: «заявок здесь нет» | Б-15 | UC заявок не зван, в данных нет поля | нет требования: объявленное (`reads`, Def) |
| там же: it.each «canManage × положение × признаки» — 7 из 10 строк | Б-6 / урок 16 | `state !== 'left'` | оставлены 3: `canManage` false, true/non-left, true/left (M) |
| там же: it.each «canReinstate true, положение» — 4 из 6 строк, «зачисленный до старта (enrolled)» | Б-6 | `state === 'left'` | оставлены `left`, `on_track`; N |
| там же: it.each «число чтений» `2, 5` | Б-6 | чтений по одному | строка `25` (переписана в одиночный) |
| там же: it.each «NOT_ABANDONED / NOT_FOUND перехвачен» — строка NOT_FOUND | Б-6 | `caught: shownCard` | NOT_ABANDONED; перечень — `catches` в Def |
| там же: it.each «RETURN_CLOSED / ACCESS_DENIED не перехвачен» — строка ACCESS_DENIED | Б-9 / урок 7 | умолчание рантайма; `denyMessage` Policy | RETURN_CLOSED (одна проводка refused) |
| там же: «листание рядом с кнопкой не затронуто» | Б-6 | `prev` + `reinstate` | «у первого скрыта…», N |
| `logic/view-stream-students/stream-compare.scode.test.ts`: «страница — часть отсортированного списка» | Б-6 | сорт до страниц | «сортировка — по всему показанному списку…», T4 |
| там же: it.each «заметки нет» — строки `passed`, `not_mastered`, `unfinished`, `left` | Б-6 | вне трёх условий `noteOf` | строки `lagging/pace`, `on_track` |
| там же: «◀️ Пред.… одна страница — листания нет», средняя страница | Б-6 | видимость кнопок | ««◀️ Пред.» скрыта на первой странице, «След. ▶️» — на последней», T3 |
| там же: «только значки показанной страницы» | Б-6 | легенда по показанным | «легенда следует за страницей», T, T5 |
| там же: «потока нет», «отказ чтения прогресса потока» | Б-9 | транзит | V |
| там же: it.each «число чтений» `2, 5` | Б-6 | чтений по одному | строка `25` |
| `logic/view-stream-students/…` «студентов нет — таблица пуста, листания…» | Б-12 | `map` по пустому, `page/pages`, `summary` | переписан под свои ветки: имена не читаются, сортировок нет |
| `logic/new-stream/stream-create.scode.test.ts`: «модуль не найден — экран закрыт отказом», «ошибка getNextStreamNumber — экран закрыт отказом», «модуль снят с публикации: MODULE_NOT_FOUND» | Б-9 | транзит отказов `getModule`/`getNextStreamNumber`; не перехваченный отказ UC | V (типом); «STREAM_START_IN_PAST ложится на поле startDate» (проводка refused на действие) |
| там же: «действия: «Создать поток», «Другой модуль», «Мои потоки»» | Def / урок 7 | подписи и состав действий | объявленное: Def + снимок `streamCreate`; `tsc` |
| `logic/new-stream/stream-module-pick.scode.test.ts`: «отказ чтения модулей закрывает экран отказом» | Б-9 | транзит | V |
| там же: проверки `refresh`/`myStreams` available, подписи кнопок из Def | Б-9 / урок 7 | умолчание рантайма, Def | снимок `streamModulePick modules` |
| `logic/browse-streams/stream-catalog.scode.test.ts`: «отказ чтения потоков закрывает экран отказом» | Б-9 | транзит | V |
| там же: «каталог пуст — данные без строк и переключателей» | Б-6 / Б-12 | нет `completed/archived` | «завершённых и архивных нет вовсе — переключателей нет» |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `stream-card.view.test.ts`: «место указано…; нет — строки нет» | две проверки → «места нет — строки «📍 Место» нет» | «место есть» — снимок; ветка «нет» примера не имеет (E) |
| там же: it.each «вправе править описание / набор» | две строки → тест «вправе править только набор» | `canEditDescription` покрыт `started`; право только на набор примера не имеет |
| там же: describe-имена, шапка | шапка названа по тому, что остаётся | Б-16 |
| `stream-students.view.test.ts` | 15 `it` и разметка данных → 2 `it` по сводке («❌ не пройден», «🟡 не освоен») | у `❌`/`🟡` в снимках `streamStudents` нет примера; `⏳/✅` — снимки |
| `stream-catalog.scode.test.ts`: «по умолчанию…» | литерал `LEGEND` (есть в снимке) → `StreamStatusMarks.legend()` | урок 7: литерал помощника не повторяется |
| там же: «завершённых и архивных нет вовсе» | убрана проверка `mainMenu` | объявлено в Def |
| `stream-module-pick.scode.test.ts`: «есть модули» | 3 действия × `available` + подписи → одна проверка «Выбрать модуль» доступна | остальное — умолчание рантайма / Def |
| `stream-card.scode.test.ts`: «Запустить», «Завершить», «В архив», «Покинуть учёбу» (подтверждение) | `toEqual` литералами Def → `toMatchObject({ kind: 'confirm' })`, UC не зван | урок 7 |
| там же: «отказ «студенты без исхода»» | литерал «есть студенты без исхода» → `StreamErrors.STUDENTS_IN_PROGRESS.label` | текст — домен |
| там же: it.each «заявка…», «завершённая запись», «acceptsEntry false», «enrolled/active» → одиночные тесты | свёрнуты до класса входа | Б-6, урок 4 |
| там же: «правится только набор / только описание: кнопка «Изменить»» | строка «всё» → «только набор»; убраны проверки отсутствия `editDescription/…` | закрыта дыра L; отсутствие — Def |
| там же: «без отзывов «Отзывы» скрыта» | полный список действий → `not.toContain('reviews')` | список повторял соседние |
| `stream-edit.scode.test.ts`: «набор, право есть: все формы доступны» | список имён → доступность трёх форм | имена — Def |
| там же: «Дата старта» (поля) | убраны подпись, подсказка, пример, формат → остался `initial` | урок 7; тексты поля — снимок/Def (подсказка «Кодовое слово» — якорь, не тронута) |
| там же: «режим правки несёт версию» («Убрать слово») | убрана `fields ?? []` | Def |
| там же: «сначала подтверждение» («Убрать слово») | литералы Def → `kind: 'confirm'` | урок 7 |
| `stream-create.scode.test.ts`: «пустое название» | убран литерал текста замечания | текст — домен (`stream.state.test`) |
| `stream-students.scode.test.ts`: «сначала подтверждение» («Вернуть») | литералы Def → `kind: 'confirm'` | урок 7 |
| там же: it.each «NOT_ABANDONED/NOT_FOUND», «RETURN_CLOSED/ACCESS_DENIED» → одиночные | оставлена одна проводка | Б-6 |
| `stream-compare.scode.test.ts`: «студентов нет — таблица пуста…» | → «имена не читаются, кнопок сортировки нет» | свои ветки `namesOf`, `sortChoice` |
| `shared/stream-student-card.test.ts` | `describe` «leftStudentCard» → «StreamStudentCard» | Б-16 |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: «вправе править, слова нет: ключа в данных нет, признак false» | удалён view «вправе править, слова нет» (B, снимки `organizer`/`mentorRequests`) |
| там же: «без права править: query не зван, в данных признак, а слова нет» | сокрытие `enrollmentKey` (см. «Сомнения») |
| там же: «запись без живой (выпускник): кнопки нет…», «заявка в идущем потоке…» | удалённые «запись без живой …» (J) |
| там же: «правится только набор: кнопка «✏️ Изменить»» | L |
| `frontend/streams/logic/src/view-stream/stream-edit.scode.test.ts`: «отказ статуса ENROLLMENT_KEY_CLOSED (форма editKey…)» | удалённые строки ARCHIVED_READONLY (Y) |
| `frontend/streams/logic/src/view-stream-students/stream-compare.scode.test.ts`: «легенда следует за страницей», «сортировка — по всему показанному списку» | удалённые «только значки…», «страница — часть списка» (T, T5, T4) |
| `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`: «canManage false/true …» (3 строки), «canReinstate true, положение %s» (2 строки) | удалённые строки матриц (M, N) |
| `frontend/streams/chat/src/view-stream/stream-card.view.test.ts`: «места нет…», «вправе править только набор…», «не вправе править, слово у потока есть…» | единственные у `view` ветки без примера (E, E2) |

Ссылок на тесты, удаляемые в этой же фазе, нет; ссылок на тесты соседних модулей `frontend` нет (кроме `list-place.test.ts`, `study-status-lines.test.ts` в `frontend/app` — помощники, их шаг вне streams).

## Дыры, дубли вне границ, сомнения

**Сомнение § 6.3 — сокрытие `enrollmentKey`.** Сверено. Сокрытие по праву держат: `stream-card.scode.test.ts` «без права править: query не зван, в данных признак, а слова нет» (в данных ключа нет; `JSON.stringify(view)` без слова; `getStreamEnrollmentKey` не вызван — единственный тест строки `canSeeKey ? read(...) : undefined`), «вправе править, слово задано» (query вызван с потоком), «вправе править, слова нет», «отказ query у вправе править — не фатален», «только описание правится: слово тоже читается». На стороне вида — «не вправе править, слово у потока есть: только «🔑 Запись по кодовому слову», слова нет» (`stream-card.view.test.ts`, оставлен) плюс снимки `streamCard mentor/organizer/started/viewer`. Удалённые view-проверки «слова нет → строки нет» и «не задано» покрыты снимками (B, E2). Второй конец: `stream-edit.scode.test.ts` — слово читается только вправе править («права правки нет: форм нет, query слова не зван» — оставлен). Пометка `F.sensitive` на поле (`platform/ui/src/streams/shared/stream-data.ts`) — не проверена ни одним тестом `frontend` и не должна; в `platform/ui` теста нет (дыра ниже).

- Дыра: пометка `F.sensitive` у `enrollmentKey` в `platform/ui/src/streams/shared/stream-data.ts` не имеет теста (область `platform/ui`, не `frontend`). Ссылка в `summary.md` Ф4 «sensitive — снимок» неверна: снимков `sensitive` в `.snap` превью нет.
- Дыра: кнопка «✏️ Изменить» по `canEditEnrollment` одному — теперь покрыта (L); у `stream-card.view` ветка «право на слово есть, ключа нет, `requiresEnrollmentKey=true`» (ни одна из строк `if/else`) без теста и без примера.
- Дыра: `stream-edit.scode` `editDescription` — `caught: stay` ни одним тестом (при удалении ARCHIVED_READONLY-строк остались `editStart`, `editKey`, `clearKey`).
- Дыра: `StreamStatusMarks.label/mark/legend` (`frontend/app/src/stream-status.ts`) не имеет своего теста; подпись статуса `active/completed/archived` в карточке держит единственный тест «подпись статуса — по статусу потока» (оставлен).
- Дыра: `stream-card.scode` — `canEditEnrollment`-only для чтения слова (`canSeeKey`) не проверено, только `description`-only.
- Сомнение: `stream-catalog.scode.test.ts` «Только активные» — `movedTo('streamCatalog', {})` помечен разметкой Б-22, но адрес без параметров здесь — **сброс флагов** (код мог бы вернуть `at({...params})`, тип бы принял), поэтому тест оставлен. Если правило Б-22 жёсткое — удалить в следующем проходе.
- Сомнение: `shared/stream-student-card.test.ts` — «отказ getStream», «отказ getUsersByIds» оставлены как единственный владелец транзита для 6+ ncode в `streams/logic/src/{manage-stream,decide-enrollment-request}` (шаг «streams B» удаляет их по Б-9 со ссылкой «вниз»). Помощник не удалял; ссылка из B на этот файл — допустима.
- Дубль вне границ: `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts` «Создать поток»: четыре поля… ↔ `stream-edit.scode.test.ts` «Описание»: восемь полей… — одни и те же подписи, подсказки, примеры полей Def (название, место) в двух файлах; не тронуты (якоря, `summary.md` Ф4 `stream.meaning.test.ts`).
- Дубль вне границ: `frontend/streams/logic/src/enroll-in-stream/stream-enroll.scode.test.ts` «поле `enrollmentKey`… секрет формы» — владельцем подписи/подсказки слова остаётся Def; шаг «streams B».
