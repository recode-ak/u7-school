# Решения Ф6 · learning
Тестов до → после: 511 → 308 (`CI=true bun test ./frontend/learning`; было 24 файла, стало 23: удалён `session-reminder.view.test.ts`). Превью: `CI=true bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` — 444 pass, 0 fail (снимок не тронут). `bunx biome check` по 21 изменённому файлу — чисто; `bunx tsc --noEmit -p frontend/learning/chat` и `-p frontend/learning/logic` — без ошибок.

Прод-код не менялся (мёртвых экспортов нет: `SessionTexts.summary`/`closedOnProgramEnd`/`duration` используются кодом вида). Тест-киты не трогал.

Счёт «511 → 308» — по раскрытым строкам `test.each`. Удалено ≈ 200 раскрытых `it` (в том числе 3 строки удалённого файла и по строкам таблиц `each`), переписано 14, добавлено 0 (переписанные сложились из удалённых/слитых).

## Мутации
Прогон каждой: `bun test ./frontend/learning` + превью; мутация, прогон и откат — одной командой под `flock /tmp/claude-1000/tau7-f6-mutation.lock`; `git diff --stat` после — только тесты. «До» — на исходных тестах (снято до правок), «после» — на новых. Падают `it`, названные в графе; «снимок X» — `снимки примеров … набора X` в превью.

| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| M1 | `chat/shared/session-texts.ts`: `reminder` — «через 20 минут» вместо данных | `session-reminder.view` «за 10 минут…», «число минут — из данных…»; снимок sessionReminder at10 | снимок sessionReminder at10 |
| M2 | `session-texts.ts`: окно возврата `returnMinutes / 60` → `/ 30` | `session-timed-out.view` «три предложения…»; `session-texts` «окно кратно часу»; снимок sessionTimedOut default | снимок sessionTimedOut default |
| M3 | `session-texts.ts`: `summary` «Занятие …» → «Урок …» | `session-timed-out.view` «три предложения…», «предложения идут в этом порядке»; `session-texts` «итог одной формулировкой»; снимок sessionTimedOut default | снимок sessionTimedOut default |
| M4 | `session-texts.ts`: `closedOnProgramEnd` «закрыто» → «завершено» | `step-done.view` «занятие закрыл конец программы…»; `session-texts` «блок конца программы…»; снимок stepDone programClosed | снимок stepDone programClosed |
| M5 | `chat/shared/step-status.ts`: `STOPPED_TEXT` → «Стоп» | `program-step.view` «запись не учится… (stopped)»; `step-status` «текущий шаг не учащейся записи…»; снимок programStep stopped | `step-status` «текущий шаг не учащейся записи…»; снимок programStep stopped |
| M6 | `chat/shared/step-card-text.ts`: `SESSION_ROOT` → «🎓 Урок» | `study-step.view` «корень крошек…», «closedElsewhere в данных…»; снимки studyStep inSession, noSession, notCurrent, finished, afterSwitch | снимки studyStep ×5 |
| M7 | `chat/shared/program-crumbs.ts`: `PROGRAM_ROOT` → «📖 Программа» | `program-step.view` «корень крошек — «📖 Программа модуля»» (удалённый) | снимки programProject ×2, programLesson ×3, programStep ×… (17 падений) |
| M8 | `step-card-text.ts`: текст строки «Занятие в потоке … завершено.» → «закрыто.» | `study-step.view` «closedElsewhere в данных…»; снимок studyStep afterSwitch | снимок studyStep afterSwitch |
| M9 | `chat/my-study/study-hub.view.ts`: «🏁 Поток завершён.» печатается всегда | `study-hub.view` «поток завершён (streamEnded)…»; «заголовок, название потока…»; снимки studyHub ×12 | снимки studyHub ×12 (все примеры записи, кроме streamEnded) |
| M10 | `study-hub.view.ts`: `STATE_TEXTS.advanced` → «✅ Пройден.» | `study-hub.view` состояние `advanced`…; «заголовок, название потока…»; снимки studyHub advanced, streamEnded | снимки studyHub advanced, streamEnded |
| M11 | `session-texts.ts`: время начала занятия — по `lastActionAt` | `study-hub.view` «занятие идёт…», «занятие началось в одни сутки…», «идёт новое занятие…»; снимок studyHub sessionOpen | `study-hub.view` «занятие началось в одни сутки…», «идёт новое занятие…»; снимок studyHub sessionOpen |
| M12 | `study-hub.view.ts`: «Выбери поток, чтобы открыть:» → «Выбери:» | `study-hub.view` «заголовок и приглашение выбрать поток…»; снимки studyHub all, twoLive | снимки studyHub all, twoLive |
| M13 | `chat/shared/study-progress.view.ts`: заголовок студента без «Мой» | `study-progress.view` «студент: «📊 Мой прогресс…»»; снимки studyProgress full, noCurrent, noTime, withSessions, noClosed, noSessions | снимки studyProgress ×6 |
| M14 | `study-progress.view.ts`: в `StudyStatusLines.of` вместо `signs` — `[]` | `study-progress.view` «ушёл: признаки исхода…»; снимки studyProgress guestLeft, mentorLeft | снимки studyProgress guestLeft, mentorLeft |
| M15 | `study-progress.view.ts`: «Шаги по времени:» через строку, а не абзац | `study-progress.view` «категории времени — отдельная группа…», «пример full…»; снимки studyProgress ×13 | снимки studyProgress ×13 |
| M16 | `step-card-text.ts`: «Статус:» через строку, а не абзац | `program-step.view` «крошки и «Статус:» разделены пустой строкой» (удалённый) | снимки programStep student, completed, finished, stopped, longText, … (20 падений) |
| M17 | `logic/my-study/study-hub.scode.ts`: `awaitsOutcome ?? false` → `false` | `study-hub.scode` ««ждёт итога» — признак домена…», пример programDone | `study-hub.scode` пример programDone |
| M18 | `logic/shared/study-progress.scode.ts`: `StudyRecordStates.of(student, false)` | `study-progress.scode` «ждёт итога…», примеры noCurrent, guestProgramDone, mentorProgramDone | примеры noCurrent, guestProgramDone, mentorProgramDone |
| M19 | `study-progress.scode.ts`: `StudyStatus.of('studying', card)` | `study-progress.scode` «учится: статус и последнее занятие…», примеры ×5 | примеры noCurrent, guestProgramDone, guestLeft, mentorProgramDone, mentorOutcome, mentorLeft |
| M20 | `study-progress.scode.ts`: `signs: []` | `study-progress.scode` «ушёл: признаки исхода…», примеры guestLeft, mentorLeft | примеры guestLeft, mentorLeft |
| M21 | `study-hub.scode.ts`: подпись строки списка без названия потока | `study-hub.scode` `each` «статус %s: состояние строки %s…» ×8, примеры all, twoLive | примеры all, twoLive; «повторная запись в тот же поток: в списке одна строка…» |
| M22 | `study-hub.scode.ts`: блок `session` записи заменён `{}` | `study-hub.scode` «блок %s переносится… как есть» ×4, примеры sessionOpen/TimedOut/Last/Reconstructed, действия занятия | примеры sessionOpen/TimedOut/Last/Reconstructed, действия занятия, кнопки занятия |
| M23 | `study-hub.scode.ts`: состояние строки списка — всегда `studying` | `study-hub.scode` `each` «статус %s…» ×8 и 4 примера/правила | пример all, «записей несколько, живой нет…», «all: true и одна запись…», «повторная запись…» |
| M24 | `study-hub.scode.ts`: живая запись — `status === 'active'`, а не `inProgress` | «зачисленная, но не начавшая запись…», «живая «учится» и живая «зачислен»…» | «зачисленная, но не начавшая запись — тоже живая…» (одна из двух оставлена) |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква мутации) / почему не нужно |
|---|---|---|---|
| `chat/my-study/session-reminder.view.test.ts` (файл целиком): `it.each` «за %i минут…» (20, 10) | Б-20 | текст напоминания: «через N минут», призыв «Продолжаю» | снимки sessionReminder at20, at10 (M1) |
| то же: «число минут — из данных, константа таймера не печатается» | Б-15 | отсутствие «20»/«60» | снимок sessionReminder at10 (M1): жёстко зашитое число роняет его |
| `chat/my-study/session-timed-out.view.test.ts`: «три предложения: закрыто после часа…» | Б-20 | три фразы текста | снимок sessionTimedOut default (M2, M3) |
| то же: «предложения идут в этом порядке» | Б-20 | порядок фраз | тот же снимок целиком (M3) |
| `chat/my-study/step-done.view.test.ts`: «занятие закрыл конец программы: «⏱ Занятие закрыто…» — после итога программы» | Б-20 | литерал блока и его место | снимок stepDone programClosed (M4) |
| то же: «урок и проект: строки про занятие нет» | Б-15 | данные без `closed` — утверждение нельзя нарушить | снимки stepDone lessonInSession, projectInSession, lessonNoSession |
| `chat/my-study/study-step.view.test.ts`: «корень крошек — «🎓 Занятие», а не «Программа модуля» (P1)» | Б-20 + Б-15 | корень крошек шага занятия | снимки studyStep inSession, noSession (M6) |
| то же: «пример noSession: строка «Занятие не начато» с подсказкой» | Б-20 | строка без занятия | снимок studyStep noSession (M6) |
| то же: «занятие идёт: строки «Занятие не начато» нет» | Б-15 | отрицание | снимок studyStep inSession (M6) |
| то же: «closedElsewhere в данных: строка о завершённом занятии стоит над карточкой» | Б-20 | литерал и позиция | снимок studyStep afterSwitch (M8) |
| то же: «closedElsewhere нет: строки о завершённом занятии нет» | Б-15 | отрицание | снимки studyStep inSession/noSession (без строки) |
| `chat/shared/program-step.view.test.ts`: «запись не учится… (stopped): «⏸ Остановился здесь» вместо «▶️ В процессе»» | Б-20 + Б-3 | подпись статуса остановки | снимок programStep stopped (M5); `step-status.test.ts` «текущий шаг не учащейся записи…» |
| то же: «текущий шаг без занятия: строки «Занятие не начато» нет» | Б-15 | отрицание | снимки programStep student, completed (без строки; см. M16 для структуры карточки) |
| то же: «корень крошек — «📖 Программа модуля»» | Б-20 | корень крошек | снимки programStep mentor, student… (M7) |
| то же: «крошки и «Статус:» разделены пустой строкой» | Б-20 | абзац между крошками и статусом | снимки programStep student, completed, finished, stopped (M16) |
| `chat/my-study/study-hub.view.test.ts`: «заголовок, название потока, состояние, «завершён» и прогресс — именно в этом порядке» | Б-20 | порядок блоков записи | снимок studyHub streamEnded (M9, M10) |
| то же: `it.each` «состояние %s — строка «%s»», строки studying, waiting, programDone, advanced, notAdvanced, unfinished, left | Б-20 | словарь состояний | снимки studyHub sessionNone, waiting, programDone, advanced, notAdvanced, unfinished, left (M10); строки requested, declined оставлены — примера нет |
| то же: «в одном режиме печатается одна строка состояния» | Б-11 | «есть одна из перечисленных» после явно переданного состояния | не нужно (тавтология) |
| то же: «поток завершён (streamEnded): строка «🏁 Поток завершён.»; не завершён — строки нет» | Б-20 + Б-15 | ветка `streamEnded` | снимок studyHub streamEnded + остальные примеры записи без строки (M9: падают 12 снимков) |
| то же: «прогресс модуля — «📊 Прогресс: …»; без module строки нет» (положительная половина) | Б-20 | полоса прогресса | снимки studyHub sessionNone…; отрицательная половина оставлена отдельным `it` — «module нет — строки прогресса нет» (примера нет) |
| то же: «заголовок и приглашение выбрать поток; строки идут кнопками…» | Б-20 | режим списка | снимки studyHub all, twoLive (M12) |
| то же: ««не записан» и абзац про каталог…» | Б-20 | режим «записей нет» | снимок studyHub empty |
| то же: «блока занятия нет (запись не учится или шага нет): строк занятия нет» | Б-15 | отрицание | снимки studyHub advanced, left, waiting (без блока); данные без `session` задаёт код (`study-hub.scode` «блока занятия нет…») |
| то же: «занятия нет: группа занятия «Сейчас: ⏸ Занятие не начато» — отдельным абзацем» | Б-20 | группа занятия при `session: {}` | снимок studyHub sessionNone |
| то же: «занятие идёт: «Сейчас: ▶️ Занятие идёт с 19:40 (UTC+5)»…» | Б-20 + Б-15 | время начала по зоне места, без даты | снимок studyHub sessionOpen (M11); граница суток остаётся отдельным `it` |
| то же: «закрыто по таймеру, окно возврата открыто: итог занятия и срок «до 22:40 (UTC+5)»» | Б-20 | строка «Последнее занятие» с возвратом | снимок studyHub sessionTimedOut |
| то же: `it.each` «последнее занятие закрыто (%s)…» (self, program_end) | Б-20 + Б-6 | «Последнее занятие: 04.12.2026, 1 ч 25 мин…»; код различает только `timeout`/`reconstructed` — `self` и `program_end` один класс | снимок studyHub sessionLast (self) |
| то же: «восстановленное занятие «последним» не показывается» | Б-20 + Б-15 | ветка `reconstructed` | снимок studyHub sessionReconstructed |
| `chat/shared/study-progress.view.test.ts`: «пример full: …именно в этом порядке» | Б-20 | раскладка прогресса | снимок studyProgress full (M13, M15) |
| то же: «категории времени — отдельная группа «Шаги по времени:» через абзац» | Б-20 | абзац перед группой | снимки studyProgress full и др. (M15) |
| то же: «пример noCurrent: …блока «Прогресс по проекту» нет» | Б-20 + Б-15 | пройденная программа | снимок studyProgress noCurrent |
| то же: «пример noTime: медианы нет…» | Б-20 + Б-15 | нет медианы | снимок studyProgress noTime |
| то же: «пример withSessions: …», «пример noClosed: …», «пример noSessions: …» | Б-20 + Б-15 | блок занятий в темпе | снимки studyProgress withSessions, noClosed, noSessions |
| то же: «подпись времени на шаг — без уточнения «(по занятиям)»» | Б-20 | подпись | снимки studyProgress full, withSessions |
| то же: «студент: «📊 Мой прогресс — {поток}» первой строкой, без имени» | Б-20 | заголовок студента | снимки studyProgress full… (M13) |
| то же: `it.each` «%s: «📊 Прогресс — {имя}» первой строкой…» (mentor, guest) | Б-20 + Б-6 | заголовок ментора и гостя: одна ветка `audience !== 'student'` | снимки studyProgress mentorStudying, guestStudying |
| то же: «студент, ментор и гость: те же строки прогресса…» | Б-4 | раскладка не зависит от аудитории | снимки studyProgress full/mentorStudying/guestStudying (одинаковая раскладка видна в трёх) |
| то же: «пример mentorStudying — та же раскладка, что у full» | Б-4 | то же | то же |
| то же: «строки статуса и последнего занятия выведены по данным — слова в `StudyStatusLines`» | Б-20 + Б-3 | проводка статуса | снимки studyProgress withSessions/guestStudying (пауза, долгая пауза); слова — `frontend/app/src/study-status-lines.test.ts` |
| то же: «строки статуса одни и те же у студента, ментора и гостя» | Б-4 | свойство вида | снимки studyProgress (три аудитории) |
| то же: `it.each` ««%s»: одна подпись по словарю домена сверх раскладки, статуса нет» (advanced, notAdvanced, unfinished, left) | Б-3 | слова итога | `frontend/app/src/study-status-lines.test.ts`; проводка — снимки studyProgress mentorOutcome, guestLeft, mentorLeft (M14) |
| то же: «ушёл: признаки исхода переданы…» | Б-20 | причина ухода | снимки studyProgress guestLeft «Ушёл сам», mentorLeft «Снят ментором» (M14) |
| то же: «ждёт старта потока (`waiting`): строк статуса нет» | Б-15 | отрицание | не нужно; `study-status.test.ts` (`NO_STATUS`) |
| `chat/shared/session-plural.test.ts`: `hours` 25; `minutes` 11, 21, 22, 25 | Б-6 | тот же закрытый `form` | оставлены часы 1, 2, 5, 11, 21, 22 и минуты 1, 2, 5 (формы слов минут) |
| `chat/shared/session-texts.test.ts`: «итог одной формулировкой» | Б-20 | «Занятие 1 ч 25 мин, пройдено шагов: 4» | снимок sessionTimedOut default (M3) |
| то же: «блок конца программы — тот же итог с заголовком» | Б-20 | «⏱ Занятие закрыто: …» | снимок stepDone programClosed (M4) |
| то же: «окно кратно часу — часы со склонением» | Б-20 | «в течение 3 часов» | снимок sessionTimedOut default (M2); ветка «не кратно» остаётся |
| то же: `duration` 0, 120 | Б-6 | границы часов | оставлены 45 (нет часов), 60 (ровно час), 85 (час и минуты) |
| `chat/shared/step-status.test.ts`: «stopped не задан или false: «▶️ В процессе»» | Б-6 | дубль строки `current` таблицы | «%s — «%s»» (`current`), параметр по умолчанию |
| `chat/shared/step-body.test.ts`: «текст в 10000 знаков…» | Б-6 | тот же путь `take`, что 3101 | «3101 знак — обрезка до 3100 и пометка…» |
| то же: «шаг с кодом без языка — тоже блок кода» | Б-6 | `language` не используется | «шаг с кодом — один блок кода…» |
| то же: «код короче 3100 — пометки нет» | Б-15 | отрицание | «шаг с кодом — один блок кода…» (`toEqual` без пометки), «ровно 3100 знаков — без пометки» |
| `logic/my-study/session-reminder.ncode.test.ts`: «примеры — at20 и at10; получатель…» | Б-7 | состав манифеста | не нужно (TST-09: тип и снимок состояния) |
| то же: «действия — «Продолжаю» и «Завершить занятие», в этом порядке» | Б-7 | то же | то же |
| то же: «continue: «▶️ Продолжаю»…», «end: «⏹ Завершить занятие»…» | Б-7 | подписи, `uc`, `input`, `reply`, `catches` манифеста | то же; `reply` ≤ 200 знаков держит страж `LimitedMessenger` пакета |
| то же: «ответы на нажатие — тост до 200 знаков, без «60»» | Б-7/Б-15 | то же | то же |
| то же: `it.each` `[20, 10]` «данные — minutesLeft…» + `stub.calls == []` | Б-6/Б-22 | сквозной `minutesLeft` | переписан в одну проверку со значением 10 (без «чтений нет») |
| `logic/my-study/session-timed-out.ncode.test.ts`: «пример один — default; получатель…» | Б-7 | состав манифеста | не нужно (TST-09) |
| то же: «одно действие return: «↩️ Я занимался — вернуть»…» | Б-7 | манифест | не нужно |
| то же: «другой таймер занятия: returnMinutes не зависит от idleMinutes» | Б-6 | подмена полей | первый `it` (idle 60, window 180 — разные значения, подмена видна) |
| `logic/my-study/study-hub.scode.test.ts`: «единственная запись — заявка (%s)» (requested, declined) | Б-1/Б-3 | отображение статуса в состояние | `frontend/app/src/study-record-states.test.ts` «закрытая запись %s — состояние %s» |
| то же: «живая «учится» и живая «зачислен» — тоже две живые: список» | Б-6 | `live.length > 1` | пример twoLive; «зачисленная, но не начавшая запись — тоже живая» (M24) |
| то же: «all: true, записей нет — «записей нет», а не пустой список» | Б-6 | all при пустом ответе | пример empty (та же ветка `chosen === undefined`, `lines.length === 0`) |
| то же: «streamId не из записей…, живой нет и записей несколько: как без адреса — список» | Б-6 | возврат к правилу при чужом `streamId` | «две живые и streamId не из записей…» и «streamId не из записей человека (чужой, старый): как без адреса — живая запись…» |
| то же: «streamId при пустых записях: «записей нет»» | Б-6 | то же | пример empty |
| то же: «повторная запись при живой в том же потоке…» | Б-6 | `lines()` берёт первую | «повторная запись в тот же поток: в списке одна строка…», «…хаб открывает самую новую…» |
| то же: «брошенные и снятые записи — в списке, не отфильтрованы» | Б-6 | нет фильтра | пример all (запись `left` в списке), M23 |
| то же: «живая запись, пройдены не все шаги: учится, есть текущий шаг» | Б-6 | `currentStep`, `module` | примеры sessionNone, sessionOpen (`toStrictEqual`) |
| то же: «живая запись, пройдены все шаги: программа пройдена — module полный, текущего шага нет» | Б-6 | то же | пример programDone (M17) |
| то же: ««ждёт итога» — признак домена, а не счёт шагов на экране» | Б-1 | `awaitsOutcome` из ответа UC | пример programDone (M17); домен: `platform/domain/src/stream/stream-progress.dqs.test.ts` (`awaitsOutcome`); `study-record-states.test.ts` «учится, признак домена %s» |
| то же: «в дереве нет шагов (total 0): не «программа пройдена»» | Б-1 | `awaitsOutcome` пустого снимка | домен `stream-progress.dqs.test.ts` (пустой снимок не ждёт); экран признак не считает |
| то же: «исход, потока в ответе нет: streamEnded false» | Б-6 | `stream` undefined | слит в «названия потока в ответе нет…» (добавлено `streamEnded: false`) |
| то же: «учится, поток завершён: streamEnded false» | Б-6 | то же ветка `state`, что у «ушёл» | «ушёл, поток завершён: streamEnded false» |
| то же: «studentId — запись студента… у записи любого состояния» | Б-6 | `studentId` | примеры sessionNone, advanced, left (`toStrictEqual` с `studentId`) |
| то же: «живая запись со шагом, занятия нет: блок есть и пуст» | Б-6 | `session: {}` | пример sessionNone (M22) |
| то же: `it.each` «блок %s переносится… как есть» ×4 | Б-6 | перенос блока | примеры sessionOpen, sessionTimedOut, sessionLast, sessionReconstructed (M22) |
| то же: `it.each` «%s: блока занятия нет, даже если ответ его прислал» — строки «программа пройдена», «итог пройден», «пройден, но не освоен», «не пройден», «учится, прогресс не прочитан» | Б-6 | `current === undefined` | оставлены строки «ушёл» (ветка `state`) и «текущего шага нет»; «прогресс не прочитан» — «ответ getStudentProgress без progress…» (нет кнопок занятия) |
| то же: «режим списка: у строк блока занятия нет» | Б-6 | строки списка | примеры all, twoLive (`toStrictEqual`) |
| то же: `it.each` «занятие %s: «Начать занятие» без «Вернуть»» (self, reconstructed) | Б-6 | `returnableUntil` | «закрыто таймером, а срока возврата в ответе нет…» (тот же класс: блок без `returnableUntil`) |
| то же: «учится без текущего шага: «Программа модуля» остаётся» | Б-6 | `toProgram` при записи | «ответ getStudentProgress без progress…», «закрытая запись…» |
| то же: «две записи одного потока: поток один — кнопки нет» («Мои потоки») | Б-6 | `hasMany` | «hasMany считается по потокам, а не по записям», «поток один: кнопки нет» |
| то же: `it.each` «статус %s: состояние строки %s, подпись…» ×8 | Б-3 | состояние строки и подпись | `study-record-states.test.ts`; `study-record-marks.test.ts`; проводка — примеры all, twoLive (M21, M23) |
| то же: «записей нет: «Потоки» есть, переход — каталог потоков без параметров» | Б-22 | дверь без параметров | видимость «Потоков» — «записей нет: ни «Программы», ни «Моего потока»»; переход — тип `movedTo` |
| то же: «запись выбрана адресом среди нескольких: прогресс — выбранной записи» | Б-6 | `recordAt(data)` | выбор записи — «streamId из записей выбирает её…»; `studentId` из данных — «кнопка есть и ведёт на прогресс записи…» |
| то же: «запись выбрана адресом среди нескольких: вход действия — запись и поток выбранной записи» | Б-6 | то же | то же; входы действий — ««Начать занятие» — StartSession с записью и потоком…», ««Завершить занятие» — EndSession с записью и потоком…», ««Вернуть занятие» — ReturnSession с записью и потоком…» |
| то же: `it.each` «запись «%s»: кнопка есть и ведёт на прогресс» (учится, ушёл) | Б-6 | один класс | оставлена одна проверка (учится) |
| то же: «записей нет: прогресс не читается» | Б-6 | `chosen === undefined` | «прогресс в режиме списка не читается…» (та же ветка) |
| то же: «primary ни у одного действия» | Б-7 | объявление Def | не нужно (TST-09) |
| то же: `it.each` «порядок кнопок учащегося при нескольких потоках, %s» ×3 | Б-7 | порядок = Def | наборы — «занятие: доступные кнопки» (own availability) |
| то же: «кнопки записей нет: «Потоки», меню» | Б-7/Б-9 | порядок и доступность меню | «записей нет: ни «Программы», ни «Моего потока»» (`toStreams`) |
| то же: «отказ listOwnStudents пробрасывается» | Б-9 | `return own` | остаётся «отказ чтения записей по-прежнему закрывает экран; кампании при этом не читаются» (порядок чтений) |
| `logic/my-study/study-record-marks.test.ts`: «таблица покрывает все статусы домена» | Б-7 | состав таблицы теста | не нужно (`Record<StudentStatus, …>` в коде держит тип) |
| то же: `it.each` «очень длинное название, статус %s» ×8 | Б-6 | усечение независимо от статуса | «название точно по остатку…», «название на знак длиннее остатка…» |
| `logic/my-study/step-done.scode.test.ts`: `it.each` «закрыто иначе (%s)» (self, timeout, reconstructed) | Б-6 | `closedBy !== 'program_end'` | оставлена строка timeout |
| то же: «блока closed нет у урока и проекта, даже если…» | Б-15 | отрицание, ветки по `level` раздельны | примеры lessonInSession, projectInSession (`toStrictEqual` без `closed`) |
| то же: «повторное открытие тем же адресом — те же данные» | Б-11 | детерминизм чтения | не нужно |
| то же: `it.each` «%s: не студент потока…» (outsider, mentor) | Б-6 | `audience !== 'student'` | оставлена строка guest; аудитории — `program-step.scode` «посторонний…», «ментор…» |
| то же: «🎓 Моя учёба — … UC занятия не вызываются» (часть «UC не вызываются») | Б-22 | отрицание вызовов | переписан: оставлен переход с `streamId` из адреса |
| `logic/my-study/study-step.scode.test.ts`: `it.each` «пример noSession — текущий шаг, %s» (закрыто самим) | Б-6 | `completion.sessionOpen === false` | оставлен «пример noSession — текущий шаг, занятия нет: только «Начать занятие»» |
| то же: `it.each` «пример notCurrent … %s» (занятия нет) | Б-6 | `toCurrent` | оставлена строка «занятие идёт» |
| то же: `it.each` «%s: исход refused с caught…» — коды STEP_NOT_CURRENT, SESSION_REQUIRED | Б-7 | состав `catches` экрана | оставлен STUDY_CLOSED (проводка «отказ UC → refused»); `catches` — Def |
| то же: «прочие отказы домена не перехвачены: caught false» | Б-9 | платформа решает по `catches` | не нужно |
| то же: «🎓 Моя учёба — UC занятия не вызываются» (часть «UC не вызываются») | Б-22 | отрицание | переписан (см. «Переписанные») |
| `logic/shared/program-lesson.scode.test.ts`: «метки статуса контента…» (черновик и архив у ментора) | Б-15 | отсутствие 🚧/🗄 | данные ментора — «ментор: заголовки шагов…» (`toStrictEqual`) |
| то же: «урок найден — «К программе» скрыт» | Б-15 | отрицание | «последний урок проекта…» (`toEqual(['openStep','prev'])`) |
| то же: «отказ чтения заголовков шагов у ментора — экран закрыт отказом» | Б-9 | `return list` | не нужно (проброс); см. «Сомнения» |
| `logic/shared/program-project.scode.test.ts`: «проекта нет в снимке (устаревший адрес) — карточка открыта, данных нет» | Б-6 | `at === undefined` | «проекта нет в снимке — остаётся «📖 К программе»…» (`data == {}`) |
| то же: «проект найден — «К программе» скрыт» | Б-15 | отрицание | «первый проект…» (`toEqual(['openLesson','next'])`) |
| `logic/shared/program-step.scode.test.ts`: «отказ getStreamStep после найденного шага» | Б-9 | `if (!step.ok) return step` | не нужно (проброс); см. «Сомнения» |
| то же: «архивный шаг открывается без метки 🗄 и «В архиве»» | Б-15 | отрицание | «шаг с кодом…», пример mentor |
| то же: «статус публикации draft не виден студенту…» | Б-15 | тело file у студента | «шаг-файл: тело file с именем файла» (ментор); статус — пример completed |
| то же: «статус публикации archived не виден студенту…» | Б-15 | то же | примеры student, completed |
| то же: «запись закрыта, а в ответе осталось занятие: completion нет» | Б-6 | `student.inProgress` | «шаг, текущий в дереве: completion нет — запись не учится» |
| то же: «пройденный шаг при закрытой записи: stopped нет» | Б-6 | `stopped` только у `current` | пример closed (`toStrictEqual` без `stopped`) |
| то же: «текущий шаг живой записи: stopped нет» | Б-6 | то же | примеры student, noSession (`toStrictEqual` без `stopped`) |
| то же: «ментор: «Моей учёбы» нет, completion в данных нет» | Б-15 | отрицание | «шаг с кодом…» (`toEqual(['prev','next','toLesson'])`) |
| то же: «единственный шаг урока — листания нет, место 1 из 1» | Б-6 | `prevId`/`nextId` | пример completed (нет `prev`), «текущий шаг перед закрытым» (нет `next`) |
| то же: «студент: «Пред.» ведёт на пройденный шаг без проверки доступа» | Б-6 | `prev.done` | ««След.» и «Пред.» — тот же экран с соседним шагом» |
| то же: «студент вне текущего шага: переход — на текущий шаг дерева» | Б-6 | `toCurrent.done` | ««К текущему шагу» на другом уроке и проекте: адрес целиком из дерева» (различает все три id) |
| то же: «студент: «📖 К уроку» есть на любом шаге с данными» | Б-6 | `toLesson` при `step` | `toEqual` наборов в примерах student, completed, finished, closed |
| то же: `it.each` «текущий шаг, %s: листание и «К уроку»» ×3 | Б-6 | кнопки не зависят от занятия | примеры student, noSession-состояние: «текущий шаг, занятия нет…» |
| то же: `it.each` «не текущий (пройденный) шаг, %s» ×2 | Б-6 | то же | пример completed |
| то же: ««К программе» студенту — только когда шага нет» | Б-6 | `toProgram` | «пример missing: закрытый шаг студента…» (`['toCurrent','toProgram']`) |
| то же: ««К программе» при данных шага не показывается» | Б-15 | отрицание | `toEqual` наборов в примерах |
| то же: ««🎓 Моя учёба» — у студента, когда текущего шага нет…» | Б-6 | `toStudy` | примеры finished, closed; «шаг, текущий в дереве, при закрытой записи…» |
| то же: ««🎓 Моя учёба» нет на текущем шаге живой записи…» | Б-15 | отрицание | `toEqual` наборов |
| то же: «🎓 Моя учёба — UC занятия не вызываются» (часть) | Б-22 | отрицание | переписан |
| `logic/shared/stream-program.scode.test.ts`: «поток не найден — экран закрыт отказом с кодом потока» | Б-9 | `return err` чтения | не нужно (проброс) |
| то же: «отказ getStudentProgress у студента потока — STUDENT_NOT_FOUND» | Б-9 | то же | не нужно |
| то же: «действия: открыть проект и «К потоку»» | Б-7 | состав действий | не нужно (TST-09) |
| `logic/shared/study-progress.scode.test.ts`: «каждому примеру экрана соответствует тест загрузки и наоборот» | Б-7 | состав примеров | не нужно (TST-09) |
| то же: `it.each` «%s: профиля студента нет» (guest) | Б-6 | `nameOf` | оставлена строка mentor |
| то же: «ждёт итога — признак домена…» | Б-1 | `awaitsOutcome` | примеры noCurrent, guestProgramDone, mentorProgramDone (M18); домен `stream-progress.dqs.test.ts` |
| то же: «учится: статус и последнее занятие выбирает по карточке — правила в `StudyStatus`» | Б-1 | `StudyStatus.of` | примеры (все с `status`/`lastActivity`, `toStrictEqual`; M19); `frontend/app/src/study-status.test.ts` |
| то же: «закрытая запись (ушёл): прогресс виден, как у живой» | Б-6 | прогресс не зависит от состояния | примеры guestLeft, mentorLeft (`toStrictEqual`, весь `progress`) |
| то же: «ушёл: признаки исхода записи переданы в данные как есть» | Б-6 | `signs` | примеры guestLeft («Ушёл сам»), mentorLeft («Снят ментором») (M20) |
| то же: «записи нет: отказ домена «студент не найден», остальное не читается» | Б-9 | `return progress` | не нужно (проброс) |
| то же: «потока записи нет: отказ «поток не найден»» | Б-9 | `return stream` | не нужно |
| то же: `SETS` — студент programDone, advanced, left; ментор programDone, advanced, notAdvanced, unfinished; гость programDone, advanced, left | Б-6 | `availability` зависит от `audience` и `state === 'left'` | оставлены студент studying, ментор studying, ментор left, гость studying |
| то же: «основное действие ментора — «🎯 Итог»» | Б-7 | `primary` из Def | не нужно (TST-09) |
| то же: `it.each` «%s, запись «%s»: скрытое «%s» не исполняется» ×3 | Б-9 | платформа (`unavailable`) | наборы кнопок в `SETS` (скрытого действия в наборе нет) |
| то же: `it.each` «История шагов» ×4 (ментор, ментор закрыта, студент, гость) | Б-6 | `history.done` | оставлена строка «гость»; доступность — по умолчанию (платформа) |

## Переписанные
| Тест | Было → стало | Почему |
|---|---|---|
| `chat/my-study/session-timed-out.view.test.ts`: «таймер занятия — из данных (idleMinutes)…» | убрано `not.toContain('60 минут')`; шапка ссылается на снимок | Б-15; ветка «idleMinutes из данных» не различима снимком (60 = константа) |
| `chat/my-study/step-done.view.test.ts`: «блока closed нет…» | три `toContain`/`not.toContain` → «с блоком отличается ровно одной строкой» | Б-15: утверждение вместо отрицания; снимка у ветки нет |
| `chat/my-study/study-hub.view.test.ts`: «прогресс модуля — …без module строки нет» | положительная половина ушла в снимки; осталось «module нет — строки прогресса нет» | Б-20/Б-15; примера без `module` нет |
| то же: «закрыто по таймеру, окна возврата уже нет…» | убрано `not.toContain('закрыто —')` | Б-15: точное `toContain` строки уже исключает |
| то же: «идёт новое занятие, а прежнее закрыто таймером» | `not.toContain('Последнее занятие')` → `lines.at(-1)` равна строке «идёт» | Б-15: положительное утверждение; примера с `open` и `last` вместе нет |
| то же: «дверь — отдельной кнопкой вне рядов…» | убрано `toEqual(NAMES)` порядка Def; проверены ряды `writeReviews`, `toStream` (нет) и `toProgram` (`study`) | Б-7: порядок кнопок — объявление Def |
| `chat/shared/study-progress.view.test.ts` (файл переписан) | осталось 5 `it`: «урока нет, проект есть», «даты записи нет», зона места, «доля 0%», «ментор, имени студента нет: «Прогресс студента (…)»» | остальное — снимки; хелперы (`Variant`, `viewerData`, `allLinesOf`) убраны; в «доля 0%» убрано `not.toContain('не считается')` (Б-15); в «имени нет» — одна аудитория и `toBe` заголовка вместо `not.toContain('Мой'/'undefined')` |
| `chat/shared/program-step.view.test.ts` | остался один `it` про ряды кнопок; файл-помощники `linesOf`, `textOf` убраны | остальное — снимки programStep; ряды в снимке одной строкой — их различает только вид |
| `chat/my-study/study-step.view.test.ts` | остался один `it` про след истории | остальное — снимки studyStep (M6, M8) |
| `logic/my-study/session-reminder.ncode.test.ts` | `it.each [20, 10]` → один `it` (10), без `stub.calls == []` | Б-6/Б-22 |
| `logic/my-study/session-timed-out.ncode.test.ts` | убрано `stub.calls == []` | Б-22 |
| `logic/my-study/step-done.scode.test.ts` | «закрыто иначе»: три строки → timeout; «не студент потока»: три → guest; «Моя учёба» без `callsOf` | Б-6, Б-22 |
| `logic/my-study/study-step.scode.test.ts` | «Моя учёба» без `callsOf`; `it.each` отказов → один `it` (STUDY_CLOSED) | Б-22; Б-7 |
| `logic/my-study/study-hub.scode.test.ts` | «названия потока в ответе нет» + `streamEnded: false` (слит); «Мой прогресс» — один `it` вместо двух строк; блока занятия нет — две строки | Б-6 |
| `logic/shared/program-step.scode.test.ts` | «черновик-файл открывается без метки 🚧» → «шаг-файл: тело file с именем файла» (без `not.toContain('🚧')`); «Моя учёба» без `callsOf` | Б-16/Б-15; Б-22 |
| `logic/shared/study-progress.scode.test.ts` | «История шагов» и «профиля нет» — по одной строке | Б-6 |

## Новые якоря (тесты, названные в «где покрыто»)
Ссылки на снимки превью (`runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`, владелец текста — D-80) и на `it` своего модуля; тест другого модуля `frontend` — только `frontend/app` (поставщик помощников).

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `open-school-bot.preview.test.ts`: снимки `sessionReminder at20/at10`, `sessionTimedOut default`, `stepDone programClosed/lessonInSession/projectInSession/lessonNoSession`, `studyStep inSession/noSession/notCurrent/finished/afterSwitch`, `programStep student/completed/finished/stopped`, `studyHub` (sessionNone … withReviews, all, twoLive, empty), `studyProgress` (full … mentorLeft) | удалённые `it` view (Б-20) |
| `learning/logic/src/my-study/study-hub.scode.test.ts`: примеры programDone, sessionOpen/TimedOut/Last/Reconstructed, all, twoLive | удалённые `it` scode хаба (M17, M21, M22, M23) |
| `learning/logic/src/shared/study-progress.scode.test.ts`: примеры noCurrent, guestProgramDone, mentorProgramDone, guestLeft, mentorLeft, mentorOutcome | удалённые «ждёт итога», статус, признаки исхода (M18, M19, M20) |
| `frontend/app/src/study-record-states.test.ts`, `study-status.test.ts`, `study-status-lines.test.ts` | состояния записи и слова статуса (хаб, прогресс) |
| `platform/domain/src/stream/stream-progress.dqs.test.ts` | `awaitsOutcome` (вниз остаётся) |

## Дыры, дубли вне границ, сомнения
- **Дыра:** ветки `getStreamStep`/`getStreamLessonSteps`: «отказ чтения после найденного шага — экран закрыт отказом, а не показ без тела» (ERR-07) — теперь не закреплён нигде; проброс `return step`/`return list` по брифу Б-9. Если проглоченный отказ — реальный риск, нужен один `it` на экран или правило ядра.
- **Дыра примера:** у `studyHub` нет примеров состояний `requested`, `declined`, записи без `module` и записи без названия потока; ветки закреплены `it` вида и `study-hub.scode.test.ts`; у `studyProgress` нет примера «имени студента нет» и «урока нет, проект есть».
- **Сомнение:** `study-step.scode.test.ts` «отказы с причиной человеку» сведены к одной строке: `caught` берётся из манифеста/Def, код экрана подписей не выбирает; подписи отказов в `StudyStepView.caught` проверяются снимками беседы.
- **Сомнение:** `step-body.test.ts` оставлен почти целиком (помощник — юнит своего кода), но литерал `NOTE` совпадает со снимками `programStep longText/longCode` (Б-20 для помощника не применял).
- **Сомнение:** в `stream-program.scode.test.ts` «24 проекта — все строкой на экране» оставлен (проверяет нумерацию и очистку названий через `ProgramTitle`, чей юнит лежит в `frontend/app`); при выносе Б-3 — кандидат на удаление.
- **Дубль вне границ:** `frontend/streams/…` (чужой шаг): не смотрел. `chat/shared/session-texts.test.ts` и `session-plural.test.ts` — обе про формулировки длительности, возможное слияние, но не менял (в границах шага, разные классы: `duration` и склонение).
- Лишние ссылки в test-kit (`learning-world.test-kit.ts`): после удаления `it` у `PROGRAM_SUBJECTS`/`STUDENT`/`MENTOR` часть экспортов стала использоваться реже — кит не трогал.
