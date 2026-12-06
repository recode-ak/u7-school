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
