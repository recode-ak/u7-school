# Итог трека `streams-dmg-ui`

## Базовая линия (2026-11-27)

| Где | Команда | Результат |
|---|---|---|
| u7-school (`bd2c361f`) | `bun run check` | зелёный: `dmg:check`, `agents:check`, `docs:check`, biome, `tsc`, `arch:check`, `gen:e2e`, тесты |
| u7-school (`bd2c361f`) | `CI=true bun test` | 3883 pass, 0 fail (369 файлов), 80 снимков |
| u7-school (`bd2c361f`) | `bun run graph` | узлов — 263, рёбер — 389, внешних ссылок — 0 |
| пакеты | — | `dmg-ui` `0.11.0`, `dmg-core` `0.10.0` в `node_modules` |

## Пилот ролей

| Шаг | Роль, модель | Итог |
|---|---|---|
| Ф1 базовая линия | оркестратор (скрипт) | вместо flash: три команды в фоне, вызов flash дороже сверки |
| Ф1 выжимка s0 | `migrator` flash | принята: 471 строка, 21 таблица; расхождения — тест-китов 9 прямых импортёров (+6 через реэкспорт), а не 11; F-110 — без определения (ссылка на D-72); 89 ходов, hit 99%, $0.13, 5 мин |
| Ф1 бриф Ф1–Ф2 | `dmg-tech-lead` Sonnet `high` | принят без правок по существу: П-1…П-17, 8 расхождений; каркас `gen` — в Ф2 (пустой модуль граф не пропускает), спайк в) снят чтением (П-16), Q1 → A; s0 Ф2 не нужен — бриф покрыл обе фазы; ≈346k токенов, 14 мин |
| Ф1 перенос китов | `migrator` flash | зелёный с первого круга: 16 файлов, только пути; 21 ход, hit 98%, $0.017, 1,5 мин |
| Ф1 спайк сообщества | оркестратор Opus | сошёлся без правки `dmg-ui`: а1–б3 одним тестом на сборке `OpenSchoolBot` (11 проверок); находка — повтор `eventId` вызывает query повторно, операция одна; К1/К2 — в бриф Ф6; ≈25 мин |
| Ф2 каркас и Def | `dmg-ui-author` flash | Def с первого круга (3 экрана, 2 сторис, `visible` ×5), граф 283/410; эскалация: UI-07 (не UI-37) — экраны недостижимы до перехода школы, отдельный зелёный коммит невозможен → каркас закоммичен вместе с red, реализацией и переходами (как `peer-review` Ф3); 79 ходов, hit 98%, $0.15, 7 мин |
| Ф2 red | `dmg-test-designer` Sonnet `high` | 43 red `frontend/streams` (каталог 16, карточка 23, детали 4) + 4 e2e + составы по таблице брифа; эскалация — выходам карточки нужны `data {streamId}` (Def шага 1, правит автор); П-13 подтверждён — наборы из двух модулей (чужой с пустым реестром); прототип кода 42/43 зелёный в scratchpad; ≈286k токенов, 11 мин |
| Ф2 реализация и переходы | `dmg-ui-author` flash | шаги 3–4 одной сессией: 43/43 `frontend/streams`, переходы школы и отзывов, мост, `/link`; эскалация — тест дерева противоречил UI-03 (обратная связь `readScopeReviews → viewStream` даёт повторный вход) → вариант (а) «проверить повтор»; доработка — снимки +11 (80 → 91); 127 + 11 ходов, hit 98–99%, $0.20, 9 мин; `bun test` 3941/0 |
| Ф2 ревью | `dmg-reviewer` Opus | `error` нет; 4 warning (причины «Записаться» — тексты домена; карточка без пути — без выхода; дубль `rowLabel` ↔ `CatalogTitle`; `foreign` ×3), 10 minor; вне границ — `school.md` устарел, `GetActiveStudentUcDef` `allowAll` + `visible` (→ аудит Ф4); ≈211k токенов, 8 мин |
| Ф2 правки ревью | `dmg-ui-author` flash | 10 пунктов с первого круга; ветка гостя — инвариант `throw` по образцу соседей (субъект всегда есть, F-40); 91 ход, hit 99%, $0.11, 5 мин; `bun test` 3942/0 |
| Ф3 выжимка s0 | `migrator` flash | принята: 469 строк, 28 таблиц; находки — у `GetStudentProgressUcDef`, `GetStreamStepUcDef`, `GetStreamLessonStepsUcDef` нет `visible` (UI-12); статусов в резолвере потока нет — они в `learning/student-nav-resolver.ts`; судьба `view-stream.status-mark.test.ts` — в бриф; 141 ход, hit 99%, $0.24, 9 мин |
| Ф3 бриф | `dmg-tech-lead` Sonnet | принят с двумя правками: `projectId` в дереве прогресса вместо сопоставления по индексу (П-4), разметка тела шага — вариант B решён оркестратором (Q1); 8 расхождений внесены в spec/план; ≈165k токенов, 5 мин |
| Ф3 каркас и Def | `dmg-ui-author` flash | 4 экрана, `visible` ×3, `projectId`; граф 298/443; эскалация — снятие `exits.program` роняет мост (22 ошибки загрузки) → строки П-12 моста и `Routes` в тот же шаг (доработка той же сессией); правка фикстур дерева в `learning` подтверждена; 97 + 18 ходов, hit 99–100%, $0.19, 9 мин |
| Ф3 red | `dmg-test-designer` Sonnet | ≈93 теста (4 экрана, 3 класса), preview 19 случаев + 33 проверки, e2e +3; переписаны `stream-card` (`program` → `moved`) и `legacy-exits`; эскалации — API классов, префиксы «Проект N:», отказ `getStreamLessonSteps` (решены оркестратором); прототипа не было — запись отклонена классификатором; ≈198k токенов, 8 мин |
| Ф3 реализация | `dmg-ui-author` flash | зелёный с первого круга, тесты и Def не правились; `check` 4090/0, снимков 110; 115 ходов, hit 98%, $0.21, 13 мин |
| Ф3 ревью | `dmg-reviewer` Opus | 1 blocker (`StepBody`: переводы строк вне лимита — тело из коротких строк > 4096), 4 warning (кнопка студента на шаг вне дерева, 3 × TST-08), minor; безопасность чтения подтверждена; П-8 → «📖 К программе» при отсутствующем уровне; вне границ — копии `courses` (→ Ф7, Нурболат); ≈186k токенов, 8 мин |
| Ф3 правки ревью | `dmg-ui-author` flash | 14 пунктов с первого круга; первый запуск снят Claude Code из‑за нехватки памяти (гейт гонял 19 пакетов разом, пик 4,9 ГБ) → гейт по 2 пакета (`6213e82`), продолжение той же сессией; + правка оркестратора: гость урока без угадывания по тексту; тестов `frontend/streams` 139 → 164, preview 180 → 151; ≈$0.06 (снятый запуск без строки расхода) |
| Ф4 выжимка s0 | `migrator` flash | принята: 570 строк, 32 таблицы; находки — `F.sensitive` маскирует только oplog (снимок беседы `draft.values`, адрес — открыто; D-UI-100); «Покинуть учёбу» на карточке нет; исчерпание попыток — без своего кода ошибки; мир `core-education` c2 — субъект = ментор; 108 ходов, hit 98%, $0.20, 7 мин |
| Ф4 бриф | `dmg-tech-lead` Sonnet `high` | принят без правок по существу: П-1…П-14, 12 расхождений; секрет — формой экрана без правки пакета (П-1), новая находка — сырой вход команд в `data/replay` (О-1), прогресс чужого студента в Ф4 не закрыть (О-2); О-3, О-4 — оркестратор; ≈329k токенов, 14 мин |
| Ф4 каркас | `dmg-ui-author` flash | принят: 3 экрана и сторис `enrollInStream`, `to` у командных действий (UI-07, образец `want` карточки курса), сторис в `stories` приложения, мост минус `enroll`; граф 313/471 (+15/+28); красные — 5 ожидаемых тестов старого выхода; 161 ход, hit 99%, $0.23, 13 мин |
| Ф4 red | `dmg-test-designer` Sonnet `high` | принят: 4 новых файла, 15 правлено; проверен на эталоне вне репо (84/85, красный — ошибка домена); имя политики `canReadActive`; к аудиту — хэш короткого слова перебирается (слово и так в `data/streams`); киты `streams-world`, `courses-test-set` — вне границ брифа, нужны; ≈349k токенов, 13 мин |
| Ф4 домен | `dmg-domain-author` flash | принят: `notStreamMentor` + `MENTOR_CANNOT_ENROLL`, `canReadActive` (`Pick`-контексты правил), c2 — субъект `ivan`, инвариант `CAMPAIGN_SUBJECT_IS_MENTOR`, `FileReplayStore` — `inputHash`; к аудиту — `answer` в replay сырой (ответы команд — id); 0 красных кругов; 112 ходов, hit 99%, $0.12, 8 мин |
| Ф4 реализация | `dmg-ui-author` flash | принята: 3 экрана, `drop` карточки, виды, 11 снимков + `streamCard enrolled`; эскалация — страж секрета нашёл слово в корневой копии `streams.json` мира (данные потока) → вариант A оркестратора, тест пропускает файл (второй круг той же сессии); «Назад» с «Вы записаны» ведёт на экран записи (повтор — отказ `ALREADY_STUDYING`) — к ревью; 152+ ходов, hit 99%, ≈$0.21, 8 мин |
| Ф4 ревью | `dmg-reviewer` Opus `high` | 0 blocker; major — replay старого формата навсегда, ложная причина после «Назад» с «Вы записаны», 5 дублей TST-08; D-OS-9 не записан; ≈194k токенов, 6 мин |
| Ф4 аудит | `dmg-security-auditor` Opus | без злоупотреблений по 8 входам; «нужно» — replay старого формата (сырые входы на диске навсегда, проверено скриптом) → Нурболату `q_2166fpc3wh`; «желательно» — `answer` в replay сырой (`q_ty45wsit03` → A по таймауту); ≈144k токенов, 5 мин |
| Ф4 правки | flash ×2 (`dmg-test-designer` дубли, `dmg-ui-author` правки) | приняты с первого круга: дубли — $0.06, 3 мин (`ce7194a`); правки — $0.09, 4 мин (`3df3b52`); 0 красных кругов |
| Ф4 replay старого формата | `dmg-api-author` flash | `q_2166fpc3wh` → A: удаление файлов старого формата при открытии, red → green с первого круга; $0.01, 1 мин (`fc4e928`) |
| Ф5 выжимка s0 | `migrator` flash | принята: 451 строка, 21 таблица; находки — экрана кандидата и «свежих дней» нет нигде (дни — из payload события), у `markAbandoned` нет `visible` (UI-12), флага отключения доставки старой стори нет (прецеденты удаляли стори целиком), кик из группы живёт в `InactivityStory` до Ф6; 132 хода, hit 98%, $0.20, 6 мин |
| Ф5 бриф | `dmg-tech-lead` Sonnet | принят без правок по существу: П-1…П-9, 8 расхождений; три query UC вместо одного «ментор потока» (пропуск по причине — `listAbandonmentRecipients`), дни — новый UC (`roster` даёт 0 у студента без шагов), дубль — сужение `InactivityStory` до кика; О-1, О-2 → A оркестратором; ≈163k токенов, 5 мин |
| Ф5 домен и бэкенд | `dmg-domain-author` flash | принят с первого круга: 3 UC, `AbandonmentRecipientsDqs`, `inactiveDays` публичный, 15 тестов UC + DQS (TDD), `visible` — в каркас; граф 318/478; 56 ходов, hit 99%, $0.07, 4 мин |
| Ф5 каркас | `dmg-ui-author` flash | принят: сторис `manageStream` (корень дерева — вход только ссылкой уведомления, как `writeReviews`), экран `removeCandidate`, 4 `NotificationDef`, `visible` ×2; граф 326/508; 2 ожидаемых красных (заглушка кода, корни дерева); 91 ход, hit 99%, $0.14, 7 мин |
| Ф5 red | `dmg-test-designer` Sonnet | принят: экран 13, ncode ×4, тексты и снимки preview, e2e `streams-inactivity` 10 (стенд — опция `clock` у `BridgeWorld`), TST-08 по таблице брифа; находки — `learning.e2e` P3-31 ждал уведомление старого механизма (→ шаг реализации), подтверждение без имени (Def статичен — принято); ≈240k токенов, 8 мин |
| Ф5 реализация | `dmg-ui-author` flash ×2 | зелёный с первого круга: экран, ncode ×4, виды, 15 новых снимков (старые не тронуты), `InactivityStory` сужен до кика и `handleCallback`; эскалация — `peer-review-notifications.e2e` считал все строки ментора, `studentLeft` законно добавил строку → фильтр приглашений (вариант A оркестратора, доработка той же сессией); 137 + 13 ходов, hit 99–100%, $0.21, 13 мин |
| Ф5 ревью | `dmg-reviewer` Opus | 0 blocker; major ×3 — дубли TST-08 (тексты preview при снимках и `ExampleLimits`, ветки DQS в тесте UC, кик FR-6 в `test.each`); minor — номера фаз в прод-коде, типы, имена, причина `disabled` из ошибки правила, мёртвые `Routes.stream.inactivity*`; П-1, П-7, граница доверия подтверждены; ≈195k токенов, 6 мин |
| Ф5 правки ревью | `dmg-ui-author` flash | 14 пунктов с первого круга; тестов −30 +8; `CountedNoun` не подставлен (канал не зависит от `logic`, «дней» в нём нет); 112 ходов, hit 99%, $0.11, 6 мин |
| Ф6 выжимка s0 | `migrator` flash | принята; 191 ход, hit 98%, $0.30, 10 мин |
| Ф6 бриф | `dmg-tech-lead` Sonnet `high` | принят; модель упрощена — одна группа студентов школы, правка пакета не нужна (О-3); О-1, О-2 → A (Нурболат) |
| Ф6 домен и бэкенд | `dmg-domain-author` flash | с первого круга: 3 UC, 2 события, `OutsiderWatchDqs`, удалён `findStreamByTelegramGroup`; 118 ходов, hit 99%, $0.19, 8 мин |
| Ф6 каркас | `dmg-ui-author` flash | принят: граф 335/526; отклонение принято — тексты записи «группа студентов»; 60 ходов, hit 98%, $0.10, 4 мин |
| Ф6 red | `dmg-test-designer` Sonnet `high` | принят: ~100 тестов (ncode ×2, оболочка ×5 файлов, мост, e2e на 23 сценария) |
| Ф6 реализация | `dmg-ui-author` flash | зелёная с первого круга, `check` 4372 / 0; 106 ходов, hit 99%, $0.13, 8 мин `38550f5` |
| Ф6 ревью и аудит | `dmg-reviewer` Opus, `dmg-security-auditor` Opus | 0 blocker; major ×4 (D-UI-59, API-01, TST-08, CODE-04), question DOM-06; аудит — отсев повторов `RepeatSignals`, C-DEBT-63/64 |
| Ф6 правки ревью | Sonnet (D-UI-59, API-01, DOM-06) + `dmg-ui-author` flash (TST-08, CODE-04, minor) | с первого круга; `check` 4342 / 0 (дубли сокращены); flash 80 ходов, hit 99%, $0.14, 8 мин `30ebfc6` |
| Ф7 выжимка s0 | `migrator` flash | принята: 425 строк, 14 таблиц; находки — собирают контроллер 17 тестовых файлов (+`create-ui-app.ts`), а не 18; импортёров тест-китов 10, а не 11; через старые экраны — 63 теста из 186; эмиттера `stream:catalog:list` в `src` нет (только `tests/helpers/legacy-school-hub.ts`); общего пакета фронта нет; 178 ходов, hit 98%, $0.30, 10 мин |
| Ф7 бриф | `dmg-tech-lead` Sonnet `high` | принят с правками: П-1…П-12, 14 расхождений; мост `stream` «ничего не исполняет», старые менторские коды → карточка (расширение Р-13), общий код — пакет `frontend/app` (`fe-app`), `rowLabel` и схемы описания — не копии; правки — `dmg-data-keeper` только читает (тесты — red), первый пакет `fe-app` — все пять мест `naming.md:46`; О-2 → A оркестратором, О-1 — Нурболату; ≈308k токенов, 12 мин |
| Ф7 red | `dmg-test-designer` Sonnet `high` | принят: новые `stream-bridge-controller` (~75), `mentor-stream-codes` (25), `streams-bridge.e2e` (36, в т. ч. П-7 п. 1–2); переписаны `stream-lifecycle.e2e` целиком на `BridgeWorld`, e2e критерия 7 в `mentor-management`, `questionnaire-ux:189`; составы ×7; удалены сразу P5-09/10, P4-17…21, P1-36/39/40; расхождения — `student-dmg.e2e` и `main-menu:82` не удалять, через старую карточку шли и P4-09…14; ≈414k токенов, 18 мин |
| Ф7 мост | `dmg-ui-author` flash ×2 | принят со второго круга: `StreamBridgeController`, `MentorStreamCodes`, переключение `createUiApp`, удаление двух менторских сторис; эскалация — 3 ошибки red (составы якорей, путь после «Отзывы») и старый контроллер в стенде `mentor-monitor.e2e` → правки разрешены оркестратором; находка — `#resolveDelegate` старого UI исполняет один делегат: менторский код ведёт сразу на якорь (`StreamBridgeController.anchorPath`); граф 335/526; 117 ходов, hit 98%, $0.19, 10 мин |
| Ф7 данные | `dmg-data-keeper` flash | принят: миграция не нужна, бэкап — штатный `before-deploy`; совместимы сессии `stream/*`, менторские пути удалённых сторис, `short-ids`, снимки и ссылки; пробелы 1, 3 (текст в мёртвой сессии → подсказка) — e2e в шаге удаления; прод (О-1 → A, read-only): 35 сессий, `stream/*` — 3, ожидающих слова — 0, снимков — 0, ссылок на потоки — 0, менторских путей — 0; 58 ходов, hit 98%, $0.10, 4 мин |
| Ф7 удаление | `migrator` flash | принят с первого круга: папка `controllers/streams/` (12 файлов), 4 e2e и `tests/streams/`, `main-menu:189`, `Routes.stream`, кнопка «📚 Потоки» хелпера; S09 → `streams-group-wizard.md`; упоминания в 4 листах и двух README; новый `test.each` (мёртвая сессия + текст → подсказка); grep критерия 1 пуст; тестов 4447 → 4343; граф 335/526; 91 ход, hit 99%, $0.11, 8 мин |
| Ф7 общий код А | `migrator` flash | принят с первого круга: пакет `frontend/app` (`CardGuard`, `ListPlace`, `Visible`, `LevelTitle`, `CountedNoun`, `ReadStub`), 4 потребителя, подключение в 5 местах + фикстуры `domain-arch.test.ts`; отклонение принято — внутренний текст ошибки `studentRecord` по шаблону `required` (человек его не видит); тестов 479 → 470 (слиты двойники); снимки не менялись; найден нестабильный `peer-review-notifications.e2e` «never_started» — гонка двух уведомлений ментору (починка — запуск Б); 113 ходов, hit 98%, $0.18, 9 мин `92f8504` |
| Ф7 общий код Б | `migrator` flash | принят с первого круга: `GroupCommunity(handle, key, telegram)` вместо двух классов, `LeftStudentCard` — общая часть двух ncode ухода, типы `read` сошлись без приведений; отклонение принято — `open-school-community-story.test.ts` → `open-school-bot-community.test.ts` (NM-01: голова темы удалена); починена гонка ожидания в `peer-review-notifications.e2e` (2 теста; до — 1 красный из 4 гейтов, после — 4 из 4 зелёных); `check` 4345 / 0; 103 хода, hit 99%, $0.13, 16 мин `951c7cd` |

**Итог Ф5 по DeepSeek:** 6 запусков flash (s0, домен+бэкенд, каркас, реализация ×2, правки ревью) ≈ $0.73, 0 красных кругов гейта; `error` ревью по шагам flash — 0 (major ×3 — дубли тестов red/реализации, сняты с первого круга). Бриф, red — Sonnet; ревью — Opus. Находки: пропуск уведомления по причине — `system`-UC с пустым ответом (`listAbandonmentRecipients`), а не `err` в `load`; частичный перенос уведомлений — старая стори сужается до того, что `dmg-ui` ещё не делает (кик); новое уведомление на общем событии меняет счёт строк в чужих e2e (`peer-review-notifications`). Тестов 4186 → 4250, снимков 123 → 138, граф 315/474 → 326/508.

**Итог Ф4 по DeepSeek:** 7 запусков flash (s0, каркас, домен, реализация ×2, дубли, правки, replay) ≈ $0.91, 0 красных кругов гейта; `error` ревью по шагам flash — 0 (major — ложная причина после «Назад», снят с первого круга). Бриф, red — Sonnet `high`; ревью и аудит — Opus. Находки: `F.sensitive` маскирует только oplog — секрет держит форма экрана (D-OS-9); сырой вход команд в `data/replay` (хэш, удаление старого формата). Тестов 4090 → 4186, снимков 111 → 123, граф 301/446 → 315/474.

**Итог Ф2 по DeepSeek:** 4 запуска flash ($0.47, ≈29 мин), 0 красных кругов гейта; `error` ревью по шагам flash — 0. Red и ревью — Claude.

**Итог Ф3 по DeepSeek:** 5 запусков flash (s0, каркас ×2, реализация, правки ×3 + снятый) ≈ $0.70, 0 красных кругов гейта; `error` ревью по шагам flash — 1 (blocker `StepBody`, снят с первого круга). Бриф, red — Sonnet; ревью — Opus. Находка процесса: гейт по всем пакетам сразу исчерпывал память машины — `environments.md`, «Память».

## Хвосты (к разбору в конце трека)

- **Общий код фронта `courses` ↔ `streams`** (D-OS-8: вынос при втором потребителе, «в треке `streams`»): копии в `frontend/streams/logic/src/shared/` — `CardGuard`, `ListPlace`, `ProgramTitle` (третья копия правил очистки: `CatalogTitle`, `rowLabel`), `Visible`, `CountedNoun`; `ProgramPlace` ≈ `ItemPlace`. Нурболат 2026-11-28 (`q_ayam1w1k8m` → B): задачей Ф7, форма пакета — бриф Ф7 по всем копиям.
- **Разметка тела шага** — `StepBody` в `frontend/streams/chat`; общее место — когда тела шагов понадобятся `learning` или придёт tg-rich (бриф Ф3, Q1).
- **`foreign` ×3 в наборах тестов** — помощник `CodeLoaders.unused(module)` в `dmg-ui/testing` (ревью Ф2) → `discussion.md` пакета.
- **Маска `F.sensitive` ответа команды в отсеве повторов** (аудит Ф4; `q_ty45wsit03` → A по таймауту): `FileReplayStore` хранит ответ как есть — ответы анкет (`selectedAnswers`) сутки в `data/replay`; маска ответа и входа — в `dmg-core` (D-56, вариант C О-1) → долг пакета `dmg-core` при закрытии трека.
- **CODE-04 `D-NN` не в первом предложении JSDoc** — повтор Ф2 и Ф3; кандидат в машинную проверку (ревью Ф3).
- **Два сообщения ментору на самовыход** (ревью Ф5): «Студент покинул учёбу» (`studentLeft`) и приглашение отзывов `peer-review` на одно событие `abandoned` — как и в старом механизме; объединять ли — вопрос UX (`docs/ux.md`).
- **`ReadStub` ×3** в тест-китах фронта (`courses`, `peer-review`, `streams`) — кандидат в `dmg-ui/testing`; к выносу общего кода Ф7 (ревью Ф5).
- **Кандидат в машинную проверку TST-08** (ревью Ф5, повтор с `peer-review`): точный текст в preview-тесте при снимке того же примера; «≤4096» при `ExampleLimits`.

- **`StudentGroupCommunity` ≈ `OpenSchoolCommunity`** (ревью Ф6): порты двух групп отличаются одной константой ключа — один класс с ключом параметром; бриф Ф6 запретил трогать школьный — к выносу общего Ф7 или при закрытии трека.
- **`StudentGroupLeftNotificationCode` ≈ `StudentLeftNotificationCode`** (ревью Ф6): `load` и `links` дословно — второй потребитель (D-OS-8), к выносу общего кода Ф7.
- **Манифест сообщества по ключу, а не только по виду сигнала** (бриф Ф6 О-3): из-за этого две `Communities` и `OpenSchoolCommunities` — в `discussion.md` пакета `dmg-ui` при закрытии трека.
- **CODE-04 — ссылки на П-N/О-N брифа и «п. 12а» в прод-коде** (ревью Ф6, повтор Ф3): расширить признак C-DEBT-62 на `П-\d|О-\d` — кандидат в машинную проверку.

## Удалённые и сокращённые тесты

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `legacy-exits.test.ts` «хаб → streams» | передача хаба в старый каталог | выхода нет: переход — `school-hub.scode.test.ts`, состав выходов — `bridge.const.test.ts` |
| `legacy-exits.test.ts` «toStream с потоком» | выход отзывов в старую карточку | переход — `scope-reviews.scode.test.ts`, состав — `bridge.const.test.ts` |
| `legacy-exits.test.ts` «toStream без данных / не по схеме» | разбор данных выхода | разбор `ExitCodeById` — тест «выход с данными не по схеме или без данных» того же файла (курс, приглашение) |
| `transition-bridge-story.test.ts` «обратно к потокам» | погашение хаба, путь `app/menu` | дубль «обратно в меню» того же файла |
| `transition-bridge-story.test.ts` «Назад в школу каталога» | кнопка старого каталога | поведение отменено (кнопки нет); «Назад» каталога → хаб — `school.e2e.test.ts` |
| `streams-catalog.e2e.test.ts` `/link` на каталоге (сокращение ревью) | `/link` экрана без параметров | механизм ссылок — `courses-bridge.e2e`, `peer-review-bridge.e2e` (тест 12); `/link` карточки с параметром — тот же файл |
| `peer-review-bridge.e2e.test.ts` «Студенты» и якорь после «К потоку», `school.e2e.test.ts` строки каталога (сокращение проверок) | состав карточки и каталога в e2e | `streams-catalog.e2e.test.ts` |
| `open-school-bot.preview.test.ts` — текстовые тесты `streamEnroll` (`openKey`, `openJoin`, `wrongOnce`/`wrongTwice`, `exhausted`, подпись `join`), `streamEnrolled` (`withGroup`, `withoutGroup`, `notEnrolled`, варианты), `streamLeft`, «Покинуть учёбу» карточки (ревью Ф4) | тексты и варианты экранов записи и ухода | снимки тех же примеров (снимок печатает текст и подписи вариантов); остались граница суток и «нет варианта `enterKey`» |
| `stream-enroll.scode.test.ts` «Записаться с карточки сбрасывает счётчик» | сброс попыток | `stream-card.scode.test.ts` (`attempts: 0`), счётчик — `test.each([0,1,2])` того же файла |
| `stream-enroll.scode.test.ts` «слово строго: пробел, регистр, пусто» → заменён «слово уходит в вызов как введено» | строгость сравнения | `enrollmentKeyAccepted` в `student.rules.test.ts` |
| `legacy-exits.test.ts` «enroll карточки и приглашения не принят» | приёмник не берёт снятые выходы | «чужой экран или неизвестный выход: не принят» того же файла |
| `core-education.test.ts` «субъект кампании ≠ ментор» | мир без самоменторства | инвариант `CAMPAIGN_SUBJECT_IS_MENTOR` + «violations пусто» |
| `get-active-student.uc.test.ts` «админ читает чужую запись» | `canReadActive` для админа | матрица `student.policy.test.ts` |
| `courses-bridge.e2e.test.ts` «📝 Записаться приглашения → экран записи» | переход приглашения | `streams-enroll.e2e.test.ts` №6 |

### Ф7: удаление старого механизма потоков (red — `dmg-test-designer`; удаляет `migrator`)

Сокращения: `CAT` — `frontend/streams/logic/src/browse-streams/stream-catalog.scode.test.ts`; `CARD`, `DET`, `PRG`, `PPRJ`, `PLES`, `PSTP` — `…/view-stream/{stream-card,stream-details,stream-program,program-project,program-lesson,program-step}.scode.test.ts`; `ENR`, `ENRD` — `…/enroll-in-stream/{stream-enroll,stream-enrolled}.scode.test.ts`; `RC` — `…/manage-stream/remove-candidate.scode.test.ts`; `TREE` — `…/shared/program-tree.test.ts`; `SCAT`, `SENR`, `SINA`, `LIFE`, `BRG` — `runners/u7-bot/tests/e2e/{streams-catalog,streams-enroll,streams-inactivity,stream-lifecycle,streams-bridge}.e2e.test.ts`; `BSB`, `MSC` — `runners/u7-bot/src/bridge/{stream-bridge-controller,mentor-stream-codes}.test.ts`; `MON` — `runners/u7-bot/src/controllers/mentor/stories/monitor.test.ts`; `KERN` — `platform/kernel/src/local-zone.test.ts`. Номер — строка `test(...)`.

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `controllers/streams/controller.test.ts` :46, :63 | реестр передаёт коды каталога и карточки в сторис | реестра нет; `BSB` «каталог», «карточка», `BRG` `catalog:list`, `view-stream:view` |
| `stream-catalog.story.test.ts` :35, :71 | состав каталога по умолчанию | `CAT:62`, `CAT:164` |
| `stream-catalog.story.test.ts` :107, :138 | переключатели «завершённые», «все» | `CAT:85/115/218/230`, `BRG` каталог ×3 |
| `stream-catalog.story.test.ts` :164, :177 | пустой каталог, пусто при завершённых | `CAT:190`, `CAT:203` |
| `stream-catalog.story.test.ts` :198 | «Назад в школу» последней строкой | кнопки нет, выход `mainMenu` — `CAT:272` |
| `stream-catalog.story.test.ts` :215 | спецсимволы в подписи | `dmg-ui` не экранирует подписи; длина — `CAT:134` |
| `view-stream.story.test.ts` :156, :212, :222, :234 | поля карточки (ментор, студенты, модуль) | `CARD:77/133/151`, `BRG` карточка |
| `view-stream.story.test.ts` :170, :182 | старт по зоне школы, граница суток | `KERN`, `ENRD:39`, `SENR:112`, снимок preview |
| `view-stream.story.test.ts` :199 | нет «Уведомить о наборе» | действия нет в `StreamCardScreenDef`; `CARD:303` |
| `view-stream.story.test.ts` :244, :259 | публичные кнопки, «Записаться» гостю | `CARD:199/264/345/353/403`, `SCAT:48`, `SENR:112` |
| `view-stream.story.test.ts` :271, :589 | ментор без lifecycle на публичной карточке; `student-detail` вместо монитора | отменено: одна карточка по правам (Р-4), монитор — `mentor` (Р-9); `CARD:290/303/323`, `MON:240` |
| `view-stream.story.test.ts` :289, :319, :682 | программа: проекты, пустой снимок, корень | `PRG:60/113/175`, `SCAT:144` |
| `view-stream.story.test.ts` :333, :348, :358 | детали, заглушка, «Назад к потоку» | `DET:23/60`, `BRG` `details`; возврат — общая «Назад» беседы |
| `view-stream.story.test.ts` :370 | карточка без id | `CARD:188`, `BRG` → каталог |
| `view-stream.story.test.ts` :393, :407, :421 | публичный список студентов, карточка студента | `MON:263/541`, `BRG` `students`, `student-detail`, `SCAT:71` |
| `view-stream.story.test.ts` :445, :468, :494, :509, :534, :555, :572 | запись: без слова, экран слова, отказ, «Отмена», верное/неверное слово, исчерпание | `ENR:136/157/249/263/275/300/379/428`, `SENR:112/143/159`, `BRG` `enroll`, `cancel`, «неверное слово» |
| `view-stream.story.test.ts` :715, :739 | коды уроков проекта; тело шага зрителю закрыто | `PPRJ:156`, `PSTP:225`, `SCAT:201` |
| `view-stream.story.test.ts` :801, :820, :837, :852, :867 | «Отзывы» по фактам, отказ и исключение чтения фактов | `CARD:77/173/277/411`, `SCAT:48` |
| `view-stream.status-mark.test.ts` :97, :122, :139, :161, :176 | отметки статуса шагов, источник — снимок потока | `PLES:86/189`, `PPRJ:60`, `PSTP:70/119/131` |
| `inactivity.story.test.ts` :98, :120, :211 | старый confirm ухода, исполнение, отказ | `CARD:569/584/598`, `SENR:206`, `BRG` `drop-student` |
| `inactivity.story.test.ts` :141, :173, :187 | старый confirm снятия, запись не найдена, исполнение | `RC:99/139/158`, `SINA:154`, `BRG` → каталог |
| `stream-nav-resolver.test.ts` :82, :114, :154, :201, :236 | адреса листания уровней программы | `PRG:60`, `PPRJ:60/136`, `PLES:86/166`, `PSTP:70/225/236`, `TREE` |
| `mentor/stories/view-stream-mentor.test.ts` :162, :189, :207 | менторская карточка по статусу | `CARD:290/303/323/423`, `LIFE` P4-09/10/13 |
| `view-stream-mentor.test.ts` :226 | программа закрыта не-ментору | отменено: программа публична (D-72); тела — `PSTP:225` |
| `view-stream-mentor.test.ts` :253, :291, :314 | переопределённый список студентов (⛔✅, 🔄, права) | недостижим с Ф2; `MON:240` и тесты 🔄/`canManage`, `mentor-monitor.e2e` |
| `view-stream-mentor.test.ts` :335, :355, :371, :396, :413, :433 | завершение и архив: подтверждения, отказы | `CARD:445/482/519`, `LIFE` P4-10…15 |
| `mentor/stories/activate-stream.test.ts` :33, :55, :64 | «Поток запущен», отказ, без id | `CARD:423`, `LIFE` P4-09/15, `MSC` |
| `tests/e2e/curious-showcase.e2e.test.ts` (17) | путь гостя: каталог, тумблеры, порядок групп, карточка, программа, детали, студенты, «Записаться», заглушки, «не найден» | `CAT:85/100/115/164/170/190/203/218/230/244`, `CARD:188/199/264/277/290`, `PRG:113/124`, `PPRJ:175`, `PLES:273`, `PSTP:142/225`, `DET:23/60`, `ENR:235`, `SENR:191`, `SCAT:48/71/201`, `MON:269/569`, `BRG`; P3-43 «Неизвестная команда» каталога отменено — каталог (`BRG`, `BSB`) |
| `tests/e2e/inactivity.e2e.test.ts` (8) | старые confirm ухода и снятия, отказы, самовыход | `RC:56/99/127/139/175`, `CARD:555/584/598`, `SINA:154`, `SENR:206`, `BRG`; P8-16 «Неизвестная команда» отменено — каталог |
| `tests/e2e/stream-enroll.e2e.test.ts` (10) | запись: без слова, слово, попытки, «Отмена», отказы домена | `SENR:112/143/159`, `ENR:96/116/136/157/170/188/249/263/275/300/379/428`, `BRG` `enroll`, `cancel` |
| `tests/e2e/pagination.e2e.test.ts` :82 | длинная программа, листание | `PPRJ:115/121/136`, `TREE`, `BRG` «24 проекта» |
| `tests/streams/catalog.integration.test.ts` :50 | переключатель каталога | `CAT:218`, `BRG` |
| `tests/streams/view-stream.integration.test.ts` :75, :84, :93, :151, :159, :192 | карточка гостя, не найден, сквозной путь, студенты, слово, предыдущий модуль | `CARD:188/199/277`, `SCAT:48/144`, `MON`, `SENR:143`, `ENR:263/379` |
| `tests/streams/view-stream.integration.test.ts` :116 | сжатие UUID в `callback_data` | `src/infra/bot-transport.test.ts:233/269/1478` |
| `admin.e2e` P5-09, P5-10 | админ на старой карточке, тело шага по правам | `LIFE` P4-69, `CARD:290/303/323`, `PSTP:70/225` (D-72) |
| `mentor-management.e2e` P4-17…P4-21 | программа, заглушка, «нет прав», не найден, детали ментора | `PPRJ`/`PLES`/`PSTP`, `PRG:113/124`, `CARD:188`, `DET:23/60`, `SCAT:144`; «нет прав» отменено (D-72) |
| `mentor-management.e2e` :107 | «Мои потоки» → поток → студенты | переписан: e2e критерия 7 spec на `BridgeWorld` того же файла |
| `main-menu.e2e` :189 | `app:main-menu` из каталога потоков | `SCAT:48` |
| `transport.e2e` P1-36, P1-39, P1-40 | правка на месте, сжатие UUID, восстановление после рестарта (через старую карточку) | `bot-transport.test.ts:233/269/599/1478`, `bot-transport-persist.test.ts:340/427` |

**Не удаляются (расхождения брифа, red):** `student-dmg.e2e` — единственный тест инварианта «роль `STUDENT` не добавляется и не снимается» (стенд без контроллеров); `main-menu.e2e:82` — состав меню гостя (охраняет пустое меню моста); `questionnaire-ux.e2e:189` — переписан на мастер «Создать поток» (переключение диалога больше нигде не проверено); `stream-lifecycle.e2e` — переписан целиком на `BridgeWorld` (через старую менторскую карточку шли и P4-09…14).

### Ф7: общий код фронта (`migrator` flash, переезд в `frontend/app`)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `frontend/streams/logic/src/shared/counted-noun.test.ts` (18) | формы «урок/шаг» 1, 2–4, 5+, 11–14 | `frontend/app/src/counted-noun.test.ts` (11): одна матрица по `MODULES` + кейс «уроки и шаги — те же формы»; числа-двойники (4≡2, 12≡11, 15≡5, 101≡21) — одно правило |
| `frontend/courses/chat/src/shared/counted-noun.test.ts` (10) | формы «модуль/проект» | переехал в тот же `fe-app/src/counted-noun.test.ts` |
| `frontend/courses/logic/src/shared/catalog-title.test.ts` (15 → 5) | очистка декора, номер, `fit`, граница слова | общие 10 кейсов — `fe-app/src/level-title.test.ts` (`test.each` по двум стилям); в модуле — префиксы «Курс/Этап/Модуль» и значок статуса |
| `frontend/streams/logic/src/shared/program-title.test.ts` (22 → 12) | то же для программы потока | общие 10 кейсов — тот же `level-title.test.ts`; в модуле — префиксы с номером, снятие значка статуса, прогресс в подписи, крошки |
| `runners/u7-bot/src/ui/student-group-community.test.ts` (11, файл) | ключ `students` ↔ группа, чужие группы и ключи, делегирование `uuidOf`/`peerOf` | `ui/group-community.test.ts` (23): те же кейсы по двум ключам (`school`, `students`) + «ключи домена не разошлись с контрактами»; школьный ключ впервые под тестом |
| `student-group-left.ncode.test.ts`: «профиля нет», «отказ `getStream`», «отказ `getUsersByIds`» | общие ветки чтения ухода | `student-left.ncode.test.ts` (та же общая часть `LeftStudentCard`); помощник — `shared/left-student-card.test.ts` |
