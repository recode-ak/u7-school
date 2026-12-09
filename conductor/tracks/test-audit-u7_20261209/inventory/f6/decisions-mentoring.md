# Решения Ф6 · mentoring
Тестов до → после: 162 → 94 (`CI=true bun test ./frontend/mentoring`). `CI=true bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и `open-school-bot-home.test.ts` — 0 fail. biome и `tsc --noEmit` (`frontend/mentoring/logic`, `frontend/mentoring/chat`) чисты. Прод-код не менялся. Файл вида `student-history.view.test.ts` удалён целиком.

## Мутации
Общие файлы (`frontend/app/src/page-window.ts`, вид + прогон превью) — под `flock /tmp/claude-1000/tau7-f6-mutation.lock`, мутация+прогон+откат одной командой; `git diff` прод-кода после — пусто. «До» — старые тесты (копия `HEAD`), «после» — текущие. Длинные имена `it` сокращены.

### Итог (`student-outcome.scode.ts`, `outcome-availability.ts`, `student-outcome.view.ts`)
| Буква | Мутация | Падает до | Падает после |
|---|---|---|---|
| O3 | `OutcomeAvailability.outcome`: у `completed` итоги отключены | «итог уже есть (×3)», «смена итога (×3)», «повтор текущего итога (×3)» | «итог уже есть: три итога доступны…» |
| O4 | `abandon.done` → всегда карточка текущего | «abandon: после успеха … следующего студента» | то же |
| O5 | `OUTCOME_OF.notAdvanced` → `unfinished` | «notAdvanced с подтверждением…», «смена итога (notAdvanced)» | «notAdvanced с подтверждением: completeStudent…» |
| O6 | снятие доступно и при `completed` | «итог уже есть ×3», «итог есть: снятие скрыто — не исполняются» | «итог уже есть: три итога доступны…» |
| O7 | убрана проверка `canManage` | «права управления нет…» | «права управления нет…» |
| O8 | у `abandon` убран `caught` | «NOT_STUDYING», «NOT_FOUND при команде снятия» | «NOT_STUDYING: адрес перечитан» |
| O1 | `tsc`: убрано `if (!stream.ok) return stream;` | «потока нет — отказ» | `tsc` TS2339 (`.value`) |
| O2 | `tsc`: убрано `if (!progress.ok) return progress;` | «записи студента нет», «NOT_FOUND при команде ×2» | `tsc` TS2339 |
| K1 | `platform/ui/.../student-outcome.screen.ts`: убран `confirm` у «Не пройден» | «сначала подтверждение «студент получит сообщение»» (×1) и производные | «%s: сначала подтверждение, команды нет» (новая форма, см. «Дыры»); `docs:gen --check` — **молчит** |
| SO1–SO8 | `student-outcome.view.ts`: `CHANGE_TITLE`, `STATE_NOTES.enrolled/left`, `studentName ?? …`, текст «нет прав», `CURRENT_LABELS.not_advanced`/`.advanced` перепутаны, `canManage` отброшен | соответствующие `it` вида | `CURRENT_LABELS.not_advanced` — «итог not_advanced: «Сменить итог»…»; остальное — снимки превью `studentOutcome completed/enrolled/noName/viewer/left` |

### «Мои потоки» (`mentor-streams.scode.ts`, `mentor-streams.view.ts`)
| Буква | Мутация | Падает до | Падает после |
|---|---|---|---|
| P1 | `mentorId = 'x' + subject.uuid` (и `P1b` — константный MENTOR) | 16 `it` | 13 `it` (в т. ч. «читает тот, кто открыл», «по умолчанию…»); P1b ловит «читает тот, кто открыл» |
| P3, P4 | `prev`/`next` всегда доступны | «◀️ Пред. скрыта… одна страница» | «◀️ Пред. скрыта… (края — PageWindow, здесь проводка)» |
| P5 | умолчание фильтра `'all'` вместо `'live'` | 7 `it` | 5 `it` |
| P6 | `listAt` всегда пишет `filter` | 3 `it` | те же 3 |
| P7 | `some` → `every` у кампаний | «кампаний нет», «среди кампаний есть подходящая» | «среди кампаний есть подходящая» |
| P8 | `create` доступна всегда | 3 `it` права создания + «дверь не зависит от права создания» | «право создания не выдано…» |
| P9 | «Завершённые» → фильтр `all` | «переключатель completed» | то же |
| P10 | `filterChoice` не скрывает текущий | 5 `it` | 4 `it` («текущий фильтр … скрыт» ×4) |
| P11 | убрана `availability.open` | «потоков нет…», «скрытая строка-действие не исполняется» | «потоков нет: список пуст, строки-действия нет» |
| P12 | «Создать поток» ведёт на другой экран | «➕ Создать поток — выбор модуля» | 0 — принято (Б-22), см. сомнения |
| P2 | `tsc`: убрано `if (!active.ok) return active;` | «отказ чтения (второго при live)» | `tsc` TS2339 |
| PW1 | `page-window.ts`: `ceil` → `floor` (общий файл) | 9 `it` (mentor-streams + student-history) | 7: `page-window.test.ts` ×4 + оба экрана |
| V1–V6 | `mentor-streams.view.ts`: слова фильтров (`live`, `completed`, `archived`), `pages > 1`, условие легенды, слова пустого списка | соответствующие `it` | `live/completed` — снимки `mentorStreams live/completed/empty/withReviews`; `archived`, пустой `completed` — оставленные `it` вида |

### История шагов (`student-history.scode.ts`, вид, `page-window.ts`)
| Буква | Мутация | Падает до | Падает после |
|---|---|---|---|
| H1 | порядок «свежие сверху» убран | 3 `it` | 3 `it` |
| H4 | `prev` всегда доступна | 5 `it` (в т. ч. «действий управления нет») | 4 `it` |
| H5 | `pageAt` всегда пишет `view` | 3 `it` | те же 3 |
| H8 | «По дням» ведёт на `week` | «смена режима» | то же |
| H11 | `viewChoice` без проверки «пусто» | 3 `it` пустой истории | те же 3 |
| H13 | `streamId` в чтении истории искажён | 31 `it` | почти все (вход UC проверяют оставленные) |
| H14 | `tsc`/пробел: убрано `if (!progress.ok) return undefined` в `nameOf` | 0 | 0 при запуске; `tsc` падает на `progress.value` — **ветка отказа чтения прогресса без теста** |
| H2h, H3h, H0 | `tsc`: убраны `if (!history.ok)…`, `if (!stream.ok)…`, `if (!users.ok)…` | «записи нет», «потока нет», «запись другого потока» | `tsc` TS2339 |
| PW2 | `page-window.ts`: `hasNext` → `page < pages` | 5 `it` | `page-window.test.ts` «следующая есть у всех…» + 4 `it` экранов |
| W1–W19 | вид: `page + 1`, `part + 1`, суммы недели, `credited/studyMs > 0`, `credited`, `place ?? REMOVED`, время суток, «ещё не пройден», «День:» без дня недели, «по дням», «Шагов пока не выдавали», «студент», порядок шагов, зона `UTC`, перенос строки дней, `pages >= 1` | 17 из 19 — `it` вида | **все 19** — снимки превью `studentHistory full/paged/removed/noName/empty/day/longDay/week` (проверено прогоном превью) |
| SD1, SD2 | `study-duration.ts`: `<` → `<=`; `round` → `floor` | — | SD1 — `frontend/mentoring/chat/src/view-student-history/study-duration.test.ts`: «%i мс — «%s»» (строка 3600000); **SD2 не падает** (дыра: округление) |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `student-outcome.scode`: «потока нет — отказ «поток не найден»» | Б-9 | проброс отказа `getStream` | O1 — `tsc`; домен/UC `getStream` — вниз |
| `student-outcome.scode`: «записи студента нет — отказ «студент не найден»» | Б-9 | проброс `getStudentProgress` | O2 — `tsc` |
| `student-outcome.scode`: «учится: три итога и снятие доступны» | Б-6 | то же, что «есть право управлять: все четыре действия доступны» | `student-outcome.scode`: «есть право управлять потоком…» (строка `kind: 'available'` на все четыре) |
| `student-outcome.scode`: «К студенту» доступно при любом положении записи | Б-9 | `toStudent` — умолчание рантайма | «выбыл: все четыре действия скрыты, остаётся «К студенту»», «права управления нет (`canManage` потока false): четыре действия скрыты, остаётся «К студенту»» |
| `student-outcome.scode`: `%s — не исполняются: ни подтверждения, ни команды` (3 строки: зачислен / выбыл / итог есть) | Б-3 (рантайм) | отключённое и скрытое не исполняется | `node_modules/dmg-ui/packages/core/src/runtime/screen-instance.test.ts` (исход `unavailable/disabled`); доступность — O3, O6, O7 |
| `student-outcome.scode`: убраны циклы `act(скрытое)` из «права управления нет…» | Б-3 | то же | то же |
| `student-outcome.scode`: «смена итога…» ×3 (advanced / notAdvanced / unfinished) | Б-6 | команда с новым итогом у записи с другим итогом | код не зависит от прежнего итога: доступность — «итог уже есть» (O3), команда — «<итог> с подтверждением…» (O5) |
| `student-outcome.scode`: «повтор текущего итога…» ×3 | Б-6 | то же | то же |
| `student-outcome.scode`: «с подтверждением: студент получит сообщение…» — **замена**, см. «Переписанные» | — | — | — |
| `student-outcome.scode`: «зачисленного, ещё не начавшего, снять можно» | Б-6 | снятие у `enrolled` | «зачислен и ещё не начал: итоги отключены с причиной «нельзя завершить», снятие доступно» (доступность), «с подтверждением — markAbandoned…» (команда) |
| `student-outcome.scode`: «NOT_FOUND при команде %s» ×2 | Б-6 | `caught → reread` | «NOT_COMPLETABLE…» (итог) и «NOT_STUDYING…» (снятие) — O8; сам код ошибки в `catches` — Def |
| `student-outcome.scode`: «⬅️ К студенту — карточка студентов на этой записи, без вызова команд» | Б-6 | `toStudent` | «К студенту остаётся на текущем, даже если следующий назван» (строже) |
| `student-outcome.scode`: it.each `enrolled`/`active` «итога нет» (две из трёх строк) | Б-6 | `current` отсутствует | «поток, имя студента и итога ещё нет… «Сейчас» нет» (`active`); оставлена строка `abandoned` |
| `student-outcome.scode`: it.each «итог уже есть (%s)» — `notAdvanced`, `unfinished` | Б-6 | положение `completed` | оставлена `advanced`; `current` по итогам — «итог уже поставлен (%s)» ×3 |
| `mentor-streams.scode`: «фильтр live в адресе — то же, что без фильтра» | Б-6 | `?? 'live'` | «по умолчанию — «набор и идёт»…», P5 |
| `mentor-streams.scode`: «только потоки субъекта: чужие потоки не появляются при любом фильтре» | Б-6 | фильтр по `mentorId` — в стабе | вход `mentorId` — «по умолчанию», «фильтр %s — одно чтение со статусом, в списке только такие потоки», «фильтр all — одно чтение без статуса, порядок домена сохранён, экран не сортирует», P1; «читает тот, кто открыл» (P1b) |
| `mentor-streams.scode`: «администратор без своих потоков — пусто» | Б-6 | пустой список у другой роли | «потоков нет: список пуст, строки-действия нет»; код роль не различает |
| `mentor-streams.scode`: «отказ чтения (второго при live) закрывает экран» | Б-9 | проброс отказа `listStreams` | P2 — `tsc` |
| `mentor-streams.scode`: «потоков %i — страниц %i» (8→1, 9→2) | Б-3 | граница страниц | `frontend/app/src/page-window.test.ts`: «строк ровно на страницу — страница одна»; «по 8 строк… страниц три» — размер страницы; PW1 |
| `mentor-streams.scode`: «◀️ Пред. скрыта…» — убраны «средняя» и «одна страница» | Б-3 | края `PageWindow` | `page-window.test.ts`: «предыдущая есть у всех, кроме первой», «следующая есть… одна страница — краёв два»; здесь остались «первая»/«последняя» (P3, P4) |
| `mentor-streams.scode`: «без фильтра в адресе текущий — «набор и идёт»» | Б-6 | умолчание фильтра в доступности | «текущий фильтр live скрыт…» + «по умолчанию…» (`data.filter` = `live`) |
| `mentor-streams.scode`: «скрытая строка-действие без потоков не исполняется» | Б-3 (рантайм) | скрытое не исполняется | `screen-instance.test.ts` (dmg-ui); `availability.open` — P11 |
| `mentor-streams.scode`: it.each «кампаний нет» (из «двери нет, hasReviews: false») | Б-12 | пустой список → `false` | P7: «среди кампаний есть подходящая» ловит `every`; «отказ чтения кампаний» — пустое `ok`-ветка |
| `mentor-streams.scode`: it.each «администратор…», «организатор школы» (из «кнопки нет по праву создания») | Б-1 | `StreamPolicy.canCreate` | `platform/domain/src/stream/stream/stream.policy.test.ts`: «админ без списка школы — denied», «организатор школы без менторства — denied»; в scode осталась строка «человек без ролей» (P8) |
| `mentor-streams.scode`: «дверь не зависит от права создания: админ с кампанией ментора…» | Б-6 | независимость дверей | «кампания с ролью mentor… дверь видна» + «право создания не выдано» (P8) |
| `mentor-streams.scode`: «➕ Создать поток у ментора школы — … `movedTo('streamModulePick', {})`» (часть «переход») | Б-22 | дверь без параметров | `tsc`; подмена цели — P12 (принято) |
| `student-history.scode`: «гость, студент этой записи и ментор потока видят одно и то же» | Б-6 | публичность, роль не влияет | код роль не различает; данные — «история читается одним вызовом с потоком и записью; название потока — из getStream, имя — из профиля студента» |
| `student-history.scode`: «действий управления нет: итог и снятие здесь не предлагаются» | Б-7 | состав действий | действия — Def и `docs:gen --check` |
| `student-history.scode`: «записи нет — отказ «студент не найден»» | Б-9 | проброс `getStudentHistory` | `tsc` (H2h); UC — `backend/stream/src/student/uc/get-student-history.uc.test.ts`: «студента с таким идентификатором нет — STUDENT_NOT_FOUND» |
| `student-history.scode`: «запись другого потока: домен отвечает «не найден»…» | Б-9 | то же | `get-student-history.uc.test.ts`: «запись другого потока — STUDENT_NOT_FOUND, а не её история» |
| `student-history.scode`: «потока нет — отказ «поток не найден»» | Б-9 | проброс `getStream` | `tsc` (H3h); `get-student-history.uc.test.ts`: «потока нет — STREAM_NOT_FOUND» |
| `student-history.scode`: «завершён вне занятий: времени на шаг нет» | Б-6 | `studyMs` опущен | «зачтён синхронизацией: признак есть, времени на шаг нет» (тот же `studyMs: undefined`) |
| `student-history.scode`: «шагов %i — страниц %i» (10→1, 11→2) | Б-3 | граница страницы | `page-window.test.ts`; PW1 |
| `student-history.scode`: «◀️ Пред. скрыта…» — убраны «средняя» и «одна страница» | Б-3 | края | как у «Мои потоки» (H4, PW2) |
| `student-history.scode`: «по неделям: листание сохраняет режим» | Б-6 | `view` из данных в `pageAt` | «След.» у `steps` («первая страница — без номера»), «по дням: листание сохраняет режим» — тот же `data.view`; H5 |
| `mentor-streams.view`: «поток есть: заголовок, фильтр, легенда статусов, «Страницы» нет» | Б-20 | текст примера | снимок `mentorStreams live`; V1, V2, V3 |
| `mentor-streams.view`: it.each «фильтр %s — «Показаны: %s»» — `live`, `completed`, `all` | Б-20 | слова фильтров | снимки `mentorStreams live / completed / all`; V1, V4. Строка `archived` оставлена (примера нет) |
| `mentor-streams.view`: «страниц несколько — «Страница k из n»» | Б-20 | `pages > 1` | снимок `mentorStreams all` (текст "Страница: 2 из 3"); V2 |
| `mentor-streams.view`: it.each «потоков нет, фильтр live — …» + "легенды нет" | Б-20/Б-15 | пустой `live` | снимок `mentorStreams empty`; V3. Строки `all`, `completed`, `archived` оставлены (нет примера), без "легенды нет" |
| `student-outcome.view`: «итога нет: заголовок «Итог», студент и поток, «Сейчас» нет» | Б-20 | текст | снимок `studentOutcome studying`; SO1 |
| `student-outcome.view`: it.each «итог %s: «Сменить итог» и «Сейчас: %s»» — `advanced` | Б-20 | `Сейчас: ✅ Пройден` | снимок `studentOutcome completed`; SO1, SO6 |
| `student-outcome.view`: «имени нет — «Студент»» | Б-20 | подпись по умолчанию | снимок `studentOutcome noName`; SO3 |
| `student-outcome.view`: «зачислен и не начал…», «ушёл…», «прав нет…» | Б-20 | слова положения и прав | снимки `studentOutcome enrolled / left / viewer`; SO2, SO7, SO4, SO8 |
| `student-history.view` — весь файл: «заголовок с именем…», «имени нет — «студент»; страниц несколько», «шагов нет», «пройденный шаг…», «не пройден…», «зачтён синхронизацией», «места нет…», «порядок шагов — как в данных», it.each «режим %s — «Показано: %s»» ×3, «по дням: строка дня…», «по неделям: строка недели…» | Б-20/Б-4 | весь текст истории, зона, суммы недели | снимки `studentHistory full / paged / removed / noName / empty / day / longDay / week`; W1–W19 (каждая мутация падает на снимке) |
| `study-duration.test`: строка `20 мин.` | Б-6 | минуты | строка `59 мин.` той же ветки; SD1 |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `student-outcome.scode`: «права управления нет…» | без циклов `act(скрытое)`; имя без «скрытые не исполняются» | рантайм (dmg-ui) |
| `student-outcome.scode`: it.each «итог уже есть (%s)» ×3 → один `it` на `advanced` | Б-6 | положение `completed` |
| `student-outcome.scode`: it.each «запись «%s» — итога нет» ×3 → «выбыл — итога в данных нет» | строка `abandoned` | ветка `left` |
| `student-outcome.scode`: «подтверждение» — **новый** блок `итог — подтверждение`: it.each по четырём действиям «сначала подтверждение, команды нет» | заменяет 3+1 `it` с литералом «студент получит сообщение» / описанием | урок 7: литерал Def убран, `kind: 'confirm'` и «команд нет» оставлены; K1 — `confirm` не в снимке состояния |
| `student-outcome.scode`: шапка | убрано «правила…»/«с подтверждением: студент получит сообщение» | отражает оставшееся |
| `mentor-streams.scode`: «потоков нет…» | без `arrayContaining(['create','mainMenu','completed','all'])` | Б-9: умолчание рантайма |
| `mentor-streams.scode`: «➕ Создать поток у ментора школы» | без `act(create)`; «доступна и при потоках, и без них» → одна строка | Б-22, «без» — тот же `subject` |
| `mentor-streams.scode`: «по праву создания» | it.each ×3 → один `it` «человек без ролей школы» | Б-1 |
| `student-history.scode`: «история читается одним вызовом…» | + проверка `streamTitle`/`studentName` (из удалённого «публичность») | Б-16: имя шире проверки |
| `mentor-streams.view.test`, `student-outcome.view.test` | см. «Удалённые»: остались ветки без примера; ожидание в `student-outcome.view` — `StudentOutcomeScreenDef.actions.*.label` вместо литерала (урок 7) | снимок владеет текстом |

## Новые якоря
| Тест | На кого ссылается |
|---|---|
| `frontend/app/src/page-window.test.ts`: «строк ровно на страницу — страница одна», «предыдущая/следующая есть…» | границы страниц «Мои потоки» и «История шагов» (Б-3) |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `StreamPolicy.canCreate` (админ, организатор — denied) | строки права создания |
| `backend/stream/src/student/uc/get-student-history.uc.test.ts`: «запись другого потока», «потока нет», «студента нет» | отказы чтения истории |
| `node_modules/dmg-ui/packages/core/src/runtime/screen-instance.test.ts` | «скрытое/отключённое не исполняется» |
| `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`: `mentorStreams *`, `studentOutcome *`, `studentHistory *` | тексты экранов |

## Дыры, дубли вне границ, сомнения
- **Дыра:** `confirm` у действий «Итог» (K1) не входит в снимок состояния (`docs:gen --check` прошёл при снятом `confirm`) — подтверждение держит только тест кода экрана. Если для объявлений нужен общий контроль — задача `docs:gen`/`arch:check`, не теста.
- **Дыра:** `StudentHistoryScreenCode.nameOf`: ветка отказа/пустоты `getStudentProgress` (имя пропущено) не покрыта — мир всегда отдаёт запись. H14 — не падает.
- **Дыра:** `StudyDuration.of` — округление не проверено (SD2: `round` → `floor` проходит); в тестах только целые минуты.
- **Дыра:** `StreamStatusMarks` (`frontend/app/src/stream-status.ts`) без собственного теста; значки статусов проверяются лишь в «подпись строки — значок статуса потока и название» (`mentor-streams.scode`) и в легенде превью.
- **Дыра:** `OutcomeAvailability`, `StudentOutcomeStanding`, `HistoryCalendar`, `StepPlace` без своих тестов — их покрывают тесты экранов, матрица `OutcomeAvailability` оставлена в `student-outcome.scode` (разметка предлагала `outcome-availability.test.ts`; перенос — отдельным шагом, если оркестратор решит; он сократил бы ещё ~5 `it`).
- **Сомнение (Б-22):** подмена цели двери (P12) не ловится ни тестами, ни `tsc` — как S1/S2 в `school`. Сохранены двери с параметрами из данных и константой-поведением (`reviewHub {page:0}`).
- **Сомнение:** разметка помечала «возврат на «набор и идёт» — канонический адрес без фильтра» как Б-22; оставлен: пустой адрес — результат `listAt` (опущенное умолчание), P6 падает только на нём и «листание …».
- **Сомнение:** «Главное меню» для `mentoring` удалён массовым проходом (`1c96d75b8`); проводки выхода в модуле нет.
- **Сомнение (урок 12):** на `open-school-bot.preview.test.ts` теперь опирается весь текст «История шагов» (удалён view-тест целиком) — при ослаблении превью в Ф8 текст остаётся без теста.
