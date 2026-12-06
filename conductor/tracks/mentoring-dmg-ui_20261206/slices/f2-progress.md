# Бриф среза: mentoring-dmg-ui / Ф2 «Общий экран прогресса в `learning`»

Черновик `dmg-tech-lead` (Sonnet `high`), 2026-12-06, написан параллельно с Ф1; приёмка — Opus (оркестратор) с поправками по решениям Нурболата (Р-17 spec: строки статуса видит и студент). Опора на Ф1 ([f1-domain.md](./f1-domain.md)): `StudentProgressDqs.awaitsOutcome()`; поле признака в ответе `GetStudentProgressUcDef` добавляет этот срез, если нужно (Р6 брифа Ф1).

## Расхождения spec и плана с кодом (учтены в spec, Р-19)

1. **Встречные связи `learning` ↔ `mentoring` допустимы, но переход в чужой модуль — только на `start` сторис, связанной `leads`** (UI-03, `node_modules/dmg-ui/docs/reference/rules.md:21`); чужой экран в свою сторис включить нельзя (UI-35); ссылка уведомления и цель исхода в чужой модуль — тоже только `start` сторис (UI-36). `arch:check` запрета циклов модулей UI не имеет (цикл `learning`↔`streams` уже есть). Отсюда у общего экрана — своя сторис-вход в `learning` (сейчас `studyProgress` не `start`, `my-study.story.ts:29,37`).
2. **«Гость»** — не вид вызывающего (`callers: ['user']` у сторис), а аудитория: человек без записи в этом потоке, как `ProgramAudience` (`program-source.ts:57`).
3. **Д-2 затрагивает хаб:** «программа пройдена» хаб считает на экране (`study-hub.scode.ts:246-250`: `module.completed >= total`). Ф2 выделяет одно место состояния записи, Ф1 даёт признак домена.
4. «Ментор и гость — данных нет» (`study-progress.scode.ts:56`, view `MISSING`) — отменяемое поведение.

## Границы

- **Трогаем:**
  - `platform/ui/src/learning/` — экран, новая сторис, `learning.ui-module.ts`, `src/index.ts`;
  - `frontend/learning/{logic,chat}/src/` — код, вид, тесты экрана и хаба, реестры;
  - `platform/domain`/`backend/stream` — только если нужно поле «ждёт итога» в ответе `GetStudentProgressUcDef` (аддитивно; тогда и `learning-world.test-kit.ts`);
  - `runners/u7-bot/src/bridge/` — `learning-bridge-controller.ts`, `bridge.const.ts`, `bridge.codes.ts`;
  - `runners/u7-bot/src/ui/*.test.ts` — снимки и состав; e2e `learning-bridge.e2e.test.ts`, `study-hub.e2e.test.ts`.
- **Не трогаем:** `streams` (Ф3: список, «🏁»), `mentoring` (Ф4), старый `mentor/*` (Ф5), `dmg-core`/`dmg-ui`, `data/`.

## Решения брифа

| # | Решение | Почему / как переиграть |
|---|---|---|
| 1 | **Один экран `studyProgress` в `learning` + новая сторис `viewStudentProgress`** (`start` = экран, `callers: ['user']`). Экран входит в `myStudy` и в новую сторис, как `streamProgram` в `viewProgram` и `myStudy`. Кнопки ментора в Ф4 ведут на старты сторис `mentoring` через `leads`. Экран-обёртка в `mentoring` отвергнут: два экрана с одним видом, нет «одного экрана» (критерий 3). | UI-03/35/36. Дёшево переиграть до Ф4 |
| 2 | Адрес — `{ studentId }`, `streamId` из `params` убирается (strictObject). Поток — из прогресса (`student.streamId`). | Р-5 spec |
| 3 | Имя экрана `studyProgress` **не меняется** (id, адреса снимков, ключ `LEGACY_EXIT_CODES`); `label` → «📊 Прогресс студента». Файлы экрана, `scode`, `view`, тесты — `git mv` в `shared/` по образцу `streamProgram`. | Читаемость графа (Р-14 `learning`) |
| 4 | Аудитория (имена как `ProgramAudience`): `student` — своя запись (`GetStudentInStreamUcDef` вернул эту же запись); `mentor` — `GetStreamUcDef.canManage` потока записи; `guest` — остальные (студент того же потока на чужой записи, ментор другого потока, организатор — Р-4). Права — только из ответов UC. | Как `ProgramSource.read` (`program-source.ts:118-141`) |
| 5 | **Данные (поправка Р-17):** `progress` обязателен (ветка «данных нет» умирает); добавляются `audience`, `streamId`, `student { name?, state }`, `watch { lagLevel, hoursSinceLastActivity }` — **у всех аудиторий, включая студента**. Имя — `GetUsersByIdsUcDef`, только для не-студента. Состояние `state` — тот же `StudyRecordState`, что в хабе. Отставание и активность — из `card` (`lagLevel`, `hoursSinceLastActivity`, `student.types.ts:241-245`). Если ⏳ — строка паузы не показывается (⏳ важнее отставания, Р5 брифа Ф1). | Р-17 spec |
| 6 | Действия: «⬅️ К учёбе» — только `student`; «📋 Поток» — всем; «🎯 Итог» (`primary`) и «📜 История шагов» — только `mentor`; «🎯 Итог» скрыт при `state = left` (выбывшему итог не ставится, возврат выбывшего вне трека); «↩️ Главное меню» — всем. Скрытое действие ядро не исполняет — тест. | «Итог» у `left` перепроверит Ф4 по домену |
| 7 | **Выходы-заглушки в Ф2:** `exits.result` и `exits.history` с данными `{ studentId }`; исходы `result`/`history` в `viewStudentProgress` (без `after`, UI-25); строки `LEGACY_EXIT_CODES` на старые коды монитора `mentor:monitor:complete:<studentId>` и `mentor:monitor:history:<studentId>` (`monitor.ts:50,67`), строки кодов — в `bridge.codes.ts`, как `STREAM_CODES`. В Ф4 заменяются на `to` + `leads` в `mentoring`, строки удаляются. | Паритет с `students`/`myStreams` карточки потока (`bridge.const.ts:178-193`) |
| 8 | `myStudy.leads` += `viewStudentProgress`: хаб `toProgress` (`study-hub.screen.ts:196-202`) подтверждает связь (UI-24); иначе новая сторис станет корнем `StoryTree`. Если UI-24 на общем экране отвергнет — `viewStudentProgress` временно корень, ловить тестом корней. | `arch:check` |
| 9 | **Мост «Мой прогресс»:** `progress:progress:<streamId>` → мост читает `GetStudentInStreamUcDef` (запись актора) через `dispatchModuleUc` → якорь `progress:<studentId>` → адрес `studyProgress`; записи нет, отказ или не uuid — хаб `hub` (как `liveStreamAnchor`). | «Мост читает только то, без чего адрес не собрать» (`controller-to-dmg-ui.md`) |
| 10 | Блок «Темп и усидчивость» (занятия, таймер, категории) видит всякий, кто видит экран — «метрики студентов публичны» (2026-11-28). | — |

### Тексты строк статуса (Р-17 spec, согласованы с Нурболатом)

Одинаковы для студента и остальных:

- `on_track` в учёбе — «🏃 Учёба идёт в темпе»;
- пауза по дням — «⚠️ Пауза в учёбе: N дн.»;
- темп ниже медианы группы — «⚠️ Темп ниже, чем у группы»;
- критично — «🛑 Долгая пауза: N дн.»;
- ждёт итога — «⏳ Программа пройдена, ждёт итога»;
- активность — «📅 Последнее занятие: N дн. назад» (меньше суток — «N ч. назад»);
- итог и выбывание — подписи по словарю `platform/domain/docs/stream.md` §5.

## Шаги

- **`dmg-test-designer` (Sonnet `high`, red):** состав по зрителю (student/guest/mentor × учится / ждёт итога / итог есть / выбыл); записи нет → отказ `StudentErrors.NOT_FOUND`; ментор потока A на студенте потока B = `guest`; организатор = `guest`; число чтений (student 3, не-студент 4); скрытые «Итог»/«История» от гостя не исполняются; `left` без «Итог»; строки статуса и паузы у студента есть, тексты по разделу выше; «🎓 Моя учёба» ведёт на `{ studentId }` записи хаба; мост: старый код → адрес по записи актора, чужое/пусто/не uuid → хаб; снимки превью новых примеров.
- **Автор (`dmg-ui-author`, Sonnet):**
  1. `git mv` экрана, кода, вида и тестов в `shared/`; импорты, реестры (`learning-codes.ts`, `learning-chat.views`).
  2. `ProgressSource` (рядом с `ProgramSource`, один класс): читает по `studentId`, отдаёт аудиторию, поток, запись, прогресс.
  3. Класс состояния записи (`StudyRecordStates`): общий для хаба (`study-hub.scode.ts:48-55,236-255`) и прогресса; «ждёт итога» — признак домена (Ф1); хаб переключается на него.
  4. Сторис `viewStudentProgress` (`platform/ui/src/learning/view-student-progress/`), `leads: [ViewStream]`; `myStudy.leads` += она; регистрация в модуле и `index.ts`.
  5. Вид: заголовок по аудитории («📊 Мой прогресс — …» студенту / «📊 Прогресс — {имя} …» остальным); строки статуса, паузы и последнего занятия — у всех; раскладка прогресса одна.
  6. `toStudy`/`toStream`: `streamId` из данных (было `params.streamId`, `study-progress.scode.ts:42-47`).
- **flash:** примеры и снимки (`open-school-bot.preview.test.ts:273-279`), перенос тестов, строки `bridge.codes.ts`/`LEGACY_EXIT_CODES` — по обстоятельствам; при «Сохраняемом поведении» — Sonnet (`deepseek.md` §2).
- **`dmg-data-keeper`:** снимок беседы и ссылка `data/links/` со старым адресом `studyProgress{streamId}` (фикстуры, `data/` не читать): адрес не декодируется — отказ, не чужое; беседа не падает, человек получает начало.

## Было → стало

| Что | Было | Стало |
|---|---|---|
| Адрес `studyProgress` | `{ streamId }` (`study-progress.screen.ts:67-69`) | `{ studentId }` |
| Аудитория | своя запись; ментору/гостю `data: {}` | `student` / `mentor` / `guest`, все видят прогресс |
| Строки статуса, паузы, последнего занятия | нет (у ментора — в старом мониторе, «отстаёт / критическое отставание») | у всех, мягкие тексты (Р-17) |
| Входы | только хаб `toProgress` | хаб; сторис `viewStudentProgress` (список Ф3, «🏁» Ф3, возврат из «Итога» Ф4) |
| Кнопки | К учёбе, Поток, Меню | + «🎯 Итог», «📜 История шагов» ментору; «К учёбе» — студенту |
| `reads` | `GetStream`, `GetStudentInStream`, `GetStudentProgress` | + `GetUsersByIds` (не-студент) |
| Примеры | 6 + `foreign` | 6 (`student`) + `guestStudying`, `guestProgramDone`, `guestLeft`, `mentorStudying`, `mentorProgramDone`, `mentorOutcome`, `mentorLeft`; `foreign` удалён; «записи нет» — тест отказа |
| Мост | `progress:progress:<streamId>` → `bridge:progress:<streamId>` без чтений | → `GetStudentInStream` → `bridge:progress:<studentId>`; нет записи → хаб |
| Гость на старой кнопке «Мой прогресс» | «Страница доступна только студенту потока» | хаб («не записан») |

## Сохраняемое поведение

- Студенту раскладка прогресса не меняется (снимки `full`, `noCurrent`, `noTime`, `withSessions`, `noClosed`, `noSessions` — те же, кроме `params`, `audience` и **добавленных строк статуса** по Р-17).
- Закрытая запись видна как живая (`study-progress.scode.test.ts:164`). Нет снимка потока — отказ «поток не найден» (`:185`).
- Отказы домена — текстом экрана. Дата записи — по зоне места.
- Тесты состава, правятся в Ф2: `open-school-bot.ui-app.test.ts` (`:47-`, `:137-166`, `:191-220`), `open-school-bot.preview.test.ts:273-279`, `learning-bridge-controller.test.ts` (`:44,189-190,220-224,359-372,402`), `bridge.const.test.ts`, `legacy-exits.test.ts`, e2e `learning-bridge.e2e.test.ts:159-181`, `study-hub.e2e.test.ts`.

## Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `study-progress.scode.test.ts:175-183` «ментор: данных нет» | удалить | отменено → тест аудитории `mentor` |
| `:204-210` «данных нет: ни одного действия» | удалить | отменено → тест состава действий по аудитории |
| `:151-162`, `:212-226` | переписать | вход `studentId`, `streamId` из данных |
| `:60-139` примеры и загрузка | переписать | матрица примеров |
| `:140-148`, `:164-173`, `:185-195`, `:228` | оставить | занятия, закрытая запись, отказ потока, главное меню |
| `study-progress.view.test.ts:40-178` | оставить | единая раскладка — критерий 3 |
| `:180-190` «foreign / данных нет» | удалить | `progress` обязателен → тест отказа в коде |
| новые | добавить | заголовки по аудитории, строки статуса у всех |
| `learning-bridge-controller.test.ts` блок прогресса | переписать | с чтением записи |
| `learning-bridge.e2e.test.ts:171-181` | переписать | гость → хаб «не записан» |
| `study-hub.scode.test.ts` | правка `toProgress` | адрес с `studentId` |

## Внешние зависимости

- Домен (читаем): `GetStudentProgressUcDef` (`allowAll`, `user`/`guest`), `GetStreamUcDef` (`canManage`), `GetStudentInStreamUcDef`, `GetUsersByIdsUcDef`; Ф1 — «ждёт итога».
- `streams`: Ф3 ведёт список и «🏁» на `viewStudentProgress`; Ф2 в `streams` ничего не меняет.
- `mentoring`: в Ф4; до этого — выходы-заглушки (решение 7).

## Правила (ID)

UI-02, UI-03, UI-04, UI-05, UI-06, UI-07, UI-16, UI-20, UI-23, UI-24, UI-25, UI-28…UI-34, UI-35, UI-36 (`node_modules/dmg-ui/docs/reference/rules.md`); NM-01; CH-01; ERR-07, TST-08 (`conductor/architecture/rules.md`). Проект: класс вместо хелпера (`ProgressSource`, `StudyRecordStates`), типы — в `*.types.ts`.

## Документы

`dmg-core`/`dmg-ui` не правятся. `controller-to-dmg-ui.md` «Мост-контроллер `learning`» — Ф6. Граф (Р-14): `bun run graph` после реализации, строка в `summary.md` (+1 сторис, экран — узел в двух сторис).

## Критерии приёмки

1. `check`, `arch:check`, `dmg:check`, `graph` зелёные; число узлов и рёбер в отчёте.
2. Один экран `studyProgress` у студента и ментора; снимки `full` и `mentorStudying` — одна раскладка прогресса; строки статуса у обоих, тексты по Р-17.
3. Аудитории и скрытые действия: ментор другого потока, организатор, студент того же потока — `guest` (без «Итог»).
4. `params` экрана без `streamId`; все `StudyProgressScreenDef.at({ streamId` заменены.
5. Мост: старый код → адрес по записи актора; чужое/пусто → хаб; сессия и снимок со старым адресом не падают (`dmg-data-keeper`).
6. Тесты базовой линии зелёные либо удалены по таблице TST-08; рост объяснён.

## Решения Нурболата
- 2026-12-06: история шагов публичная (Р-20 spec) — в Ф2 кнопка «📜 История шагов» остаётся у ментора (выход-заглушка в старый монитор, который сам по себе только менторский); у всех аудиторий она появляется в Ф4 вместе с экраном истории.

- 2026-12-06: строки статуса и паузы — **и студенту**, тексты мягкие и общие для всех (набор «Пауза») — Р-17 spec.

## Red — отчёт `dmg-test-designer` (Sonnet `high`, ≈306k, 12 мин)

Файлы: `get-student-progress.uc.test.ts` (`progress.awaitsOutcome` — 6), `learning-world.test-kit.ts` (`withWatch`, `withAwaitsOutcome`, `withViewerRecord`, `withPerson`; состояния итога), `study-progress.scode.test.ts` (переписан: 13 примеров, аудитории, число чтений, матрица кнопок, отказы), `study-progress.view.test.ts` (заголовок по аудитории, строки статуса у всех, одна раскладка), `study-hub.scode.test.ts` (`toProgress` → `{ studentId }`, ⏳ — признак домена), `open-school-bot.ui-app.test.ts` (сторис `viewStudentProgress`, params strict, выходы), `open-school-bot.preview.test.ts` (+7 кейсов, `foreign` удалён), `learning-bridge-controller.test.ts` (мост через `getStudentInStream`), `legacy-exits.test.ts`, `bridge.const.test.ts`, e2e `learning-bridge`, `study-hub`.

TST-08: удалены «ментор: данных нет», «данных нет: ни одного действия» (scode), `foreign` и «данных нет» (view), снимок `foreign`; прежний «прогресс без чтений» моста заменён блоком «запись актора из кода». Дублей вне границ нет.

Допущения автору (зафиксированы тестами):
1. Признак — `GetStudentProgressUcDef.output.progress.awaitsOutcome` (внутри `progress`: без потока признак не определён). Принято оркестратором.
2. `data = { audience, streamId, student: { name?, state }, watch: { lagLevel, hoursSinceLastActivity }, progress }`; у студента ключа `name` нет.
3. Примеры: `full`, `noCurrent`, `noTime`, `withSessions`, `noClosed`, `noSessions`, `guestStudying`, `guestProgramDone`, `guestLeft`, `mentorStudying`, `mentorProgramDone`, `mentorOutcome`, `mentorLeft`; params `{ studentId: STUDENT_RECORD }`.
4. Действия по порядку: `toStudy`, `toStream`, `result`, `history`, `mainMenu`; `primary = result`; скрытое — `unavailable/disabled`.
5. Исходы `mainMenu`, `result`, `history` — в `viewStudentProgress` и `myStudy` (UI-04), без `after`.
6. Чтения: студент — 3; гость — 4 (+ `getUsersByIds`); ментор — `getStudentInStream` не требуется (как `ProgramSource.read`).
7. Пауза по дням — при `hours > 96`, N дн. = `round(h/24)`; ⏳ вытесняет паузу; у итога и `left` строк паузы нет.
8. Мост: `progress:progress:<streamId>` → `GetStudentInStreamUcDef` → `learning:bridge:progress:<studentId>`.
9. Снимки студента меняются (строки статуса, заголовок) — `bun test -u` и просмотр глазами.

Отклонение: файлы тестов экрана остались в `my-study/` — `git mv` в `shared/` делает автор. «Организатор» и «ментор другого потока» на уровне UC — одна строка таблицы гостя.

## Отчёт автора домена (`dmg-api-author` Sonnet, ≈31k, 2 мин)

`GetStudentProgressUcDef.output.progress.awaitsOutcome` (`F.boolean`) — Def в `platform/domain`, значение — `StudentProgressDqs.awaitsOutcome()` в UC `backend/stream`. 6 red зелёные. `docs/stream.md` раздела ответов UC нет — без правки.

## Отчёт автора UI (`dmg-ui-author` Sonnet, ≈192k, 14 мин)

1. `git mv` экрана, кода, вида и тестов `studyProgress` в `shared/`; импорты и реестры.
2. `ProgressSource` (`logic/src/shared/progress-source.ts`, типы рядом): `getStudentProgress` (нет записи — отказ сразу) → `getStream` (`canManage` → `mentor`) → иначе `getStudentInStream` (та же запись — `student`, иначе `guest`) → `getUsersByIds` не студенту (отказ — без имени); без `progress` — `STREAM_NOT_FOUND`.
3. `StudyRecordStates.of(student, awaitsOutcome)` (`logic/src/shared/study-record-states.ts`), хаб переключён — счёт шагов на экране убран.
4. Сторис `viewStudentProgress` (`leads: [ViewStream]`), `myStudy.leads` += она; регистрация в модуле, `index.ts`, `open-school-bot.ui-app.ts`; выходы `result`/`history` `{ studentId }`; `bridge.codes.ts` — `MENTOR_MONITOR_CODES`, строки `LEGACY_EXIT_CODES`.
5. Вид: заголовок по аудитории («📊 Мой прогресс — {поток}» / «📊 Прогресс — {имя} ({поток})» / без имени «📊 Прогресс студента (…)»); строки статуса — класс `StudyStatusLines` (`chat/src/shared/study-status-lines.ts`); подписи итога «✅ Модуль пройден», «☑️ Модуль пройден, но не освоен», «⏹ Модуль не пройден», «🚪 Ушёл из потока»; «📅 Последнее занятие» — только при `studying`/`programDone`.
6. `toStudy`/`toStream` — `streamId` из данных; мост `progress:progress:<streamId>` → `getStudentInStream` → `progress:<studentId>`, иначе хаб; warn — только код.
7. 13 примеров, `foreign` удалён; снимки студента — только добавленные строки статуса.
8. `student-dmg.test-kit.ts` — `awaitsOutcome` по смыслу.

Отклонения: схема `StudyRecordState` вынесена в `platform/ui/src/learning/shared/study-record-state.ts` (цикл импорта хаб ↔ прогресс давал `ReferenceError`); правка red `open-school-bot.ui-app.test.ts` (`data ?? v.never()`, TS2345); ссылки «Р-17», «D-OS-10», «Р-5» убраны из двух тестов (`arch:check` ARC-12). Граф: 518 / 866 (+3 узла: сторис, экран во второй сторис, класс состояния).

## `dmg-data-keeper` (Sonnet)

Миграции нет. Старый адрес `studyProgress{streamId}` в снимке беседы и в `data/links/` не декодируется (`strictObject`, `invalidParams`) → «Прежний экран не восстановлен — начнём сначала» / «Ссылка не найдена», вход home; чужая запись невозможна (значение не переносится; подмена — `NOT_FOUND`). `data` экрана в снимок не пишется — новые поля в `data/` не попадают; схема `StudyRecordState` перенесена без правок (флаг гейта «формат хранения» — ложный, по имени файла). Старые коды `progress:progress:<streamId>` — мост читает запись актора, чужое не отдаёт. Резервная копия срезу не нужна. Предложенный тест `AddressCodec.decode` со старым адресом не добавлен (решение оркестратора): путь покрыт `v.is` в `open-school-bot.ui-app.test.ts` и тестами `dmg-ui` (`conversations`, `conversation-path`, `conversation-links`).

## Ревью (`dmg-reviewer` Opus `high`, ≈190k, 6 мин)

error (blocker) — 0. Права без утечки: аудитория только из ответов UC, скрытые «Итог»/«История» → `unavailable`, мост берёт id записи из ответа домена. `StudyRecordState` в `shared/`, защита `data === undefined` в виде — верно.

major, возвращены тем же шагом:
- выбор строки статуса в виде (`study-status-lines.ts`) повторяет порог домена 96 ч → **решение оркестратора:** причина отставания (`pause`/`pace`) и признак «активности не было» — аддитивно в домене (`LagInfoVo`, карточка), выбор строки — в коде экрана, вид — только тексты;
- дубли тестов TST-08/09: строки статуса ×3 аудитории (view), блок превью `:430-562`, `ui-app.test.ts:293-358` (схема, UI-25/UI-04 = `arch:check`), `bridge.const.test.ts:70-81`, `legacy-exits.test.ts:146-173`, `get-student-progress.uc.test.ts:205-235` (6 → 2), хаб `:634-640,659-666`, `StudyRecordStates` в двух экранах, scode `:278,:415,:457,:556,:589`, e2e — проверки состава.

question → решения оркестратора:
- «📅 Последнее занятие» без активности давало «1 ч. назад» — строка не показывается, если активности не было; подпись «занятие» (метрика — активность) оставлена: текст согласован (Р-17);
- отказ чтения своей записи (`progress-source.ts:84`) — зритель `guest`, экран не отказывает;
- старый якорь `learning:bridge:progress:<streamId>` — по `dmg-data-keeper` в `data/` не пишется; если встретится — отказ `NOT_FOUND`, не чужое.

minor — тем же шагом: ERR-07 комментарий у `getUsersByIds`, CODE-04 (ссылки на бриф/фазы в тестах, устаревший JSDoc вида), CODE-03 (`heading(audience: string)`), ментор — ровно 3 чтения, опечатка `выб[ыл]`, тест ветки `waiting`, дубль моста `:281-286`.

Кандидат в машинную проверку: CODE-04 (ссылки «брифа» и «Ф<n>» в коде) — хвост.

## Правка по ревью — второй круг

**Домен (`dmg-domain-author` Sonnet, ≈44k, 5 мин):** `LagReasonVo` — `lagReason?: 'pause' | 'pace'` в `LagInfoVo` (значит и `RosterEntryVo`) и `StudentCardVo`, только при `lagging` (часы → `pause`, медиана → `pace`); `hasActivity: boolean` (обязательное) там же; `lagLevel()` → `lagOf()` в `stream-members.dqs.ts`; `StreamProgressDqs` отдаёт `lag` целиком. Red перед кодом — 5 падений. `get-student-progress.uc.test.ts`: 6 тестов `awaitsOutcome` → 2 («ждёт / не ждёт»), правило — `student-progress.dqs.test.ts`.

**UI (`dmg-ui-author` Sonnet, ≈52k, 7 мин):** класс `StudyStatus.of(state, card)` (`logic/src/shared/study-status.ts`) — данные экрана `status?: { kind: 'onTrack'|'pause'|'slowPace'|'longPause'|'awaitsOutcome', days? }`, `lastActivity?: { hours }` (поле `watch` убрано); только при `studying`/`programDone`; ⏳ важнее отставания. Вид (`StudyStatusLines`) — только тексты; порога 96 ч в UI нет. «📅 Последнее занятие» — нет при `hasActivity: false` (пример `noSessions`). Отказ `getStudentInStream` → `guest`. Правило состояния записи — один тест `study-record-states.test.ts`. CODE-04/03, ментор — ровно 3 чтения, тесты `waiting` и «активности не было».

Удалённые тесты (TST-08) — таблица в `summary.md` трека, раздел «Тесты: удалено (TST-08)».

Гейт, `check` (6471 pass), `arch:check`, `dmg:check` — зелёные; граф 518 / 866. Повторное ревью не запускалось: error не было, правки warning сверены оркестратором (порог 96 в UI отсутствует, ссылки на бриф в файлах среза убраны).
