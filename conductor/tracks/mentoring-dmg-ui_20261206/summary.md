# Итог трека `mentoring-dmg-ui_20261206` — хаб ментора на `dmg-ui`

> Черновик: заполняется по ходу трека, финал — Ф6.

## Базовая линия (2026-12-06, до первой правки)

| Что | Значение |
|---|---|
| `bun run check` | зелёный, 1 мин 7 с |
| `CI=true bun test` (в составе `check`) | 6306 pass / 0 fail, 533 файла, 254 снимка, 56.7 с |
| `bun run graph` | узлов — 512, рёбер — 855, внешних ссылок — 0 |
| `dmg-core` / `dmg-ui` | `0.13.0` / `0.19.0` |

## Финальный гейт (2026-12-07)

| Что | Базовая линия | После трека |
|---|---|---|
| `bun run check` (`dmg:check`, `docs --check`, biome, `tsc`, `arch:check`, `gen:e2e`, тесты) | зелёный | зелёный |
| `CI=true bun test` | 6306 pass / 0 fail, 533 файла, 254 снимка, 56.7 с | 6812 pass / 0 fail, 553 файла, 300 снимков, 57.7 с |
| `bun run graph` | 512 узлов, 855 рёбер | 563 узла, 938 рёбер, внешних ссылок 0 |

Красных нет: триаж (скоуп / промежуточное / регресс) пуст. Рост +506 тестов — новое поведение (пакетное чтение, общий экран прогресса, список и листание студентов, сравнение, модуль `mentoring`, мост `mentor`); удалённые — таблица TST-08 ниже. Прирост графа (+51 узел, +83 ребра) объяснён в «Граф по фазам»; Ф5 и Ф6 граф не меняли.

Критерии spec 1–8: grep `controllers/mentor|MentorController|student-rows|StreamDispatch` по коду пуст (1); пути до итога — e2e `mentoring`, `stream-lifecycle` (2); один экран прогресса — снимки `studyProgress` по зрителю (3); пакетное чтение — тест числа чтений `getStreamProgress`, «⏳» — снимки списка (4); подтверждения итога и снятия, отказы текстом — `student-outcome.scode.test.ts` (5); история — `student-history.scode.test.ts`, заглушки `history:*` нет (6); старые кнопки — `mentor-bridge-controller.test.ts`, e2e `mentor-bridge` (7); гейты (8). Ручная проверка на тестовом мире — по Автопилоту засчитана, кейсы M1–M7 — `release-check.md`.

## Пилот ролей

| Фаза | Шаг | Роль, модель | Расход | Итог |
|---|---|---|---|---|
| Ф1 | бриф | `dmg-tech-lead` Sonnet `high` | ≈153k, 4 мин | принят без правок; + Д-5, Д-6 по ответам Нурболата |
| Ф2 | бриф (параллельно Ф1) | `dmg-tech-lead` Sonnet `high` | ≈163k, 5 мин | принят с поправкой Р-17 |
| Ф3–Ф5 | разведка вопросов заранее | `dmg-tech-lead` Sonnet | ≈85k, 1.5 мин | 3 вопроса (2 — Нурболату), тактика — `slices/prescan-f3-f5.md` |
| Ф3 | бриф (заранее, при Ф1) | `dmg-tech-lead` Sonnet `high` | ≈204k, 7 мин | принят с поправками (Д-6, Д-7 сюда) |
| Ф4 | бриф (заранее, при Ф1) | `dmg-tech-lead` Sonnet `high` | ≈227k, 8 мин | принят с поправками (Р-16/Р-21, Р-20) |
| Ф1 | red | `dmg-test-designer` Sonnet `high` | ≈161k, 6 мин | 8 файлов; Д-6 возвращён оркестратором (в Ф3) |
| Ф1 | домен | `dmg-domain-author` Opus | ≈236k за три круга (реализация, доработка Д-4/Д-7, правки ревью), 24 мин | круги — новые решения Нурболата и warning ревью, не ошибки модели |
| Ф1 | данные | `dmg-data-keeper` Sonnet | ≈40k, 0.5 мин | миграции нет |
| Ф1 | ревью | `dmg-reviewer` Opus `high` | ≈126k, 4 мин | error 0, warning 6 → исправлены |
| Ф2 | red | `dmg-test-designer` Sonnet `high` | ≈306k, 12 мин | 13 файлов, падают по существу |
| Ф2 | поле домена | `dmg-api-author` Sonnet | ≈31k, 2 мин | с первого круга |
| Ф2 | UI | `dmg-ui-author` Sonnet | ≈192k, 14 мин | гейт зелёный с первого круга; 2 правки red (типы, ARC-12) |
| Ф2 | данные | `dmg-data-keeper` Sonnet | ≈58k, 1 мин | миграции нет |
| Ф2 | ревью | `dmg-reviewer` Opus `high` | ≈190k, 6 мин | blocker 0; major 11 (1 устройство, 10 — дубли тестов) → правка |
| Ф2 | правка ревью: домен | `dmg-domain-author` Sonnet | ≈44k, 5 мин | `lagReason`, `hasActivity` — с первого круга |
| Ф2 | правка ревью: UI | `dmg-ui-author` Sonnet | ≈52k, 7 мин | гейт зелёный с первого круга |
| Ф3 | сверка брифа с кодом | оркестратор Opus | — | + уведомление «итог изменён» (Д-7) в шаги и критерии |
| Ф3 | red | `dmg-test-designer` Sonnet `high` | ≈265k, 13 мин | 40 red по существу, 6 файлов по импорту |
| Ф3 | Д-6 + UI + уведомления | `dmg-ui-author` Sonnet | ≈177k, 9 мин | гейт зелёный с первого круга; 2 правки red (NM-01, `visible`) |
| Ф3 | данные | `dmg-data-keeper` Sonnet | ≈51k, 1 мин | миграции нет |
| Ф3 | ревью | `dmg-reviewer` Opus | ≈157k, 5 мин | error 0; warning 5 (дубли тестов), 3 вопроса, легенда → канал |
| Ф3 | правка ревью | `dmg-ui-author` Sonnet | ≈27k, 8 мин | гейт зелёный с первого круга |
| Ф4 | сверка брифа с кодом | оркестратор Opus | — | 6 уточнений (адреса, мост, `position` с заголовками, TST-09 red-агенту) |
| Ф4 | red | `dmg-test-designer` Sonnet `high` | ≈348k, 14 мин | 27 red по существу, 3 файла по импорту; зелёная сторона не проверена (заглушку отклонил классификатор) |
| Ф4 | каркас + UI + примеры | `dmg-ui-author` Sonnet | ≈304k, 15 мин | гейт зелёный с первого круга; 1 правка red (Р-20); каркас — Sonnet, а не flash: один исполнитель в дереве |
| Ф4 | правка: скрыть снятие при итоге | `dmg-ui-author` Sonnet (продолжение) | ≈10k, 4 мин | тактика оркестратора, гейт зелёный |
| Ф4 | ревью | `dmg-reviewer` Opus `high` | ≈208k, 5 мин | error 0; warning 6 (дубли тестов, TST-09 в третий раз); 3 вопроса UX — решил оркестратор |
| Ф4 | правка ревью | `dmg-ui-author` Sonnet (продолжение) | ≈35k, 6 мин | гейт зелёный с первого круга |
| Ф4б | бриф | `dmg-tech-lead` Sonnet `high` | ≈222k, 9 мин | принят с поправками (возврат из «Итога» — карточка; причина ухода — вопрос Нурболату) |
| Ф4б | подготовка: `PageWindow`, перенос 4 классов в `fe-app` | `migrator` flash ×2 | $0.042 + $0.024 | с первого круга, кругов 0 |
| Ф4б | red | `dmg-test-designer` Sonnet `high` | ≈258k, 13 мин + доработка ≈23k | 11 файлов; доработка — `nextStudentId` после итога, признаки ухода на `studyProgress` |
| Ф4б | UI + примеры + снимки | `dmg-ui-author` Sonnet | ≈200k, 9 мин | гейт зелёный с первого круга, тесты не правил |
| Ф4б | ревью | `dmg-reviewer` Opus `high` | ≈200k, 5 мин | error 3 (дубли тестов TST-08), warn 9, info 10 → правка; повтор ≈30k — закрыто, остался 1 info |
| Ф4б | правка ревью | `dmg-test-designer` + `dmg-ui-author` Sonnet (продолжения) | ≈50k + ≈15k | гейт зелёный; 2 точечные правки тестов под обязательный `signs` |
| Ф4 | данные | `dmg-data-keeper` Sonnet | — | миграции нет; старое нажатие — «Экран обновился.» |

Отклонение от плана: брифы Ф2–Ф4 написаны в начале трека (по просьбе Нурболата — вопросы до его ухода); брифы следующих фаз сверяются с кодом в начале фазы. Д-6 перенесён из Ф1 в Ф3 (текст уведомления о снятии причину не различал); добавлены Д-5, Д-7. Ф2: примеры и снимки сделал тот же Sonnet-автор UI, что и экран (flash не звали — снимки шли с «Сохраняемым поведением» студента, `deepseek.md` §2); выбор строки статуса по ревью перенесён из вида в код экрана, причина отставания — аддитивно в домене (`lagReason`, `hasActivity`).
Ф3: Д-6 (одна ветка DQS по готовому тесту), уведомления, примеры и снимки — тот же Sonnet-автор UI, а не flash: один исполнитель в дереве, один круг; легенда списка по ревью — значки в коде экрана, слова в виде канала (D-100), как строки статуса Ф2.

## Граф по фазам

| После | Узлов | Рёбер | Прирост |
|---|---|---|---|
| базовая линия | 512 | 855 | — |
| Ф1 | 515 | 861 | 2 UC, событие `outcomeChanged`; рёбра агрегатов, ошибок, `emits`, `allowAll` |
| Ф2 | 518 | 866 | сторис `viewStudentProgress`, экран `studyProgress` во второй сторис, класс состояния `StudyRecordState` |
| Ф3 | 527 | 881 | сторис `viewStreamStudents`, экран `streamStudents`, уведомление `studyOutcomeChanged`, связи на `getStreamProgress`, прогресс студента и поток; выход `students` карточки удалён |
| Ф4 | 551 | 925 | UI-модуль `mentoring`: 3 сторис, 3 экрана; связи `streams`/`learning` → `mentoring` (`to` вместо выходов `myStreams`, `result`, `history`); чтения истории и итога; `CompleteStudentUcDef` видим |
| Ф4б | 563 | 938 | экран `streamCompare`, класс `StudentSort`; связи `viewStreamStudents` ↔ `setStudentOutcome`, → `viewStudentHistory`; ушли действие `open` строки и переходы итога на `studyProgress` |

## Тесты: удалено (TST-08)

| Фаза | Тест | Что защищал → где покрыто |
|---|---|---|
| Ф2 | `study-progress.scode.test.ts` «ментор: данных нет», «данных нет: ни одного действия» | отменено (Р-5) → аудитории `mentor`/`guest`, матрица кнопок |
| Ф2 | `study-progress.view.test.ts` `foreign`, «данных нет»; снимок `foreign` | `progress` обязателен → тест отказа в коде экрана |
| Ф2 | `get-student-progress.uc.test.ts` 4 из 6 `awaitsOutcome` | правило → `student-progress.dqs.test.ts`; передачу поля держат 2 теста |
| Ф2 | `study-progress.view.test.ts` строки статуса ×3 аудитории | один прогон + «одинаковы у всех» |
| Ф2 | `open-school-bot.preview.test.ts` блок «кнопки по зрителю» | снимки 13 примеров, тесты вида и кода |
| Ф2 | `open-school-bot.ui-app.test.ts` выходы, состав сторис, UI-25, UI-04 | `arch:check`, `StoryTree`; оставлен «params строго `{ studentId }`» |
| Ф2 | `bridge.const.test.ts` выходы `studyProgress` | `legacy-exits.test.ts` |
| Ф2 | `legacy-exits.test.ts` «result/history не по схеме» | общий тест `ExitCodeById` |
| Ф2 | `study-hub.scode.test.ts`, `study-progress.scode.test.ts` таблицы «статус → состояние» | `study-record-states.test.ts` |
| Ф2 | `study-progress.scode.test.ts`: `sessions` как есть; отставание ×3; «записи нет» у ментора/гостя; «Поток»/«Меню» ×3 | примеры `withSessions`/`noClosed`; таблица статуса (5 кейсов); отказ для студента; по одному тесту на действие |
| Ф2 | `learning-bridge-controller.test.ts` «отказ чтения записи: хаб» | тест warn (хаб + код) |
| Ф2 | e2e `learning-bridge`, `study-hub`: проверки строк статуса и кнопок | тесты кода и вида; сценарии оставлены |
| Ф3 | `abandonment-recipients.dqs.test.ts` `mentor`+`by_mentor` в «сообщать некому» | отменено (Р-15) → тест «адресат — студент» |
| Ф3 | `legacy-exits.test.ts` «карточка → students → монитор» | выход отменён переходом → `stream-card.scode.test.ts`, `bridge.const.test.ts` |
| Ф3 | `open-school-bot.ui-app.test.ts`: схема адреса `streamStudents`, состав `studyOutcomeChanged`, `start`/`leads` `viewStreamStudents` (новые red) | UI-19, UI-06, UI-23/24 в `arch:check`; дерево приложения; e2e и снимки |
| Ф3 | `stream-students.scode.test.ts` «40-значное имя» (новый red) | `student-row-label.test.ts` |
| Ф3 | `list-abandonment-recipients.uc.test.ts` `by_mentor` (новый red) | DQS-тест; e2e `streams-inactivity` |
| Ф3 | `study-outcome-changed.view.test.ts` «три исхода — три текста»; ncode `test.each` по исходам (новые red) | `test.each` вида; один тест ncode (данные + одно чтение) |
| Ф3 | e2e `streams-catalog` «Назад», «⬅️ К потоку» | переходы `stream-students.scode.test.ts`, e2e `mentor-management` |
| Ф4 | `legacy-exits.test.ts` выходы `myStreams` трёх экранов, `result`/`history` `studyProgress` | выходы отменены переходами → scode `to` трёх экранов `streams` и `studyProgress`; две строки в «неизвестный выход: не принят» |
| Ф4 | `study-progress.scode.test.ts` «история скрыта студенту и гостю» | отменено (Р-20) → «📜 История шагов» у всех аудиторий |
| Ф4 | `open-school-bot.ui-app.test.ts` «дерево приложения», состав `learning` (экраны, сторис, `leads`), «`studyHub` — восемь экранов», «программа в обеих сторис», «`stepDone` в `myStudy`», схема `params` `studyProgress` | граф и `arch:check` (UI-02, UI-06, UI-07, UI-19, UI-24, UI-37); старые адреса — `legacy-exits`, снимки бесед |
| Ф4 | `student-outcome.scode.test.ts` (новые red): 4 роли без прав, админ ×3 (дубль ментора), «причина снятия одна», «К студенту без прав», подписи по словарю | один тест «нет `canManage`»; «есть право»; `by_mentor` — тест снятия; подписи — снимки и e2e; роли — тесты Policy домена |
| Ф4 | `student-history.scode.test.ts` (новые red): публичность ×2, сводный «все виды строк» | один тест публичности; пять тестов видов строк |
| Ф4 | `mentor-streams.scode.test.ts` (новый red): «листания нет» в «потоков нет» | «листание скрыто, одна страница» |
| Ф4б | `mentor-streams`, `student-history`, `review-hub` scode: границы окна, «номер за концом» (6) | `page-window.test.ts` |
| Ф4б | `stream-students.scode.test.ts` (Ф3): «список публичен», «строка → прогресс»; e2e `streams-catalog` «строка списка → прогресс» | различие — только `canManage` (таблица кнопок); переход `progress` карточки |
| Ф4б | новые red: сортировки в `stream-compare.scode`, значки/состояния/статусы в карточке, слова статуса и причины ухода в видах, таблица статусов `study-progress.scode`, e2e листания и «итог последнему», «нет `open`», «отключённая не исполняется» (и `mentor-streams:306`) | `student-sort.test.ts`, `study-status.test.ts` (новый), `study-status-lines.test.ts`, `study-record-states.test.ts`, `standing-marks.test.ts`; по одному случаю проводки в экранах |

## Решения без ответа (Автопилот)

| Вопрос | Варианты | Выбрано и почему | Как переиграть |
|---|---|---|---|
| Причина ухода выбывшего (Ф4б, herald `q_4slxlhuuqo`) | A — всем мягко («🚪 Ушёл сам / Снят ментором / Не начинал»); B — только `canManage`; C — не показывать | A по таймауту: данные публичны по умолчанию, значок 🚫 и так виден всем, «не обеднять» | `StudyStatusLines` (`frontend/app`) — одна ветка `signs`, снимки `studyProgress` и карточки |
