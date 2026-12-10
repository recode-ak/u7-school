# Итог трека `test-audit-u7_20261209`

## Итог

**Цель** ([spec](./spec.md)): пересмотреть стратегию качества через тесты (ФР-0) и пройти все тесты u7-school вопросом «какая ошибка в коде уронит этот тест и только его?» (ФР-1, T-DEBT-15); попутно — контрактный набор `VersionedRepository` в `dmg-core` (T-DEBT-12), T-DEBT-24 в `dmg-ui`, T-DEBT-25, T-DEBT-26, механика C-DEBT-60 и C-DEBT-62.

**Результат:** 7118 → 4825 тестов (−32 %), 558 → 496 файлов, `bun test` 57,2 → 19,3 с, `bun run check` ≈ 68,7 → 29,4 с, 0 fail; снимки не тронуты (379). Каждое удаление — строка «что защищал → где покрыто» ниже; потери, найденные ревью и дифференциальными мутациями, возвращены. Долг T-DEBT-12, -15, -24, -25, -26, C-DEBT-60, -62 снят. Критерии spec 0–6 сверены `dmg-reviewer` (Opus) в Ф9.

**Фазы и изменения** (141 коммит u7-school от `47d0354`; checkpoint'ы — в заголовках фаз `plan.md`):

| Фаза | Что сделано |
|---|---|
| 1 Стратегия (ФР-0) | документ разбора `test-strategy.md` (вопросы В-1…В-7, чек-лист § 7); правки знания: `dmg-core` D-126, D-127, «Уровни проверки», 11 гайдов; `dmg-ui` лист «Тесты UI»; проект — каталог Б-n (`roadmap/debt/README.md` § 3.1), скил `architecture`, `process/`; свежий читатель — 15 из 15 |
| 2 Пакеты | `dmg-core`: `RepoContract` в `dmg-core/testing` (D-128), образец учебного модуля 253 → 161 и шаблоны `gen`; `dmg-ui`: T-DEBT-24; релизы с тегами, версии подняты в u7-school |
| 3 json-репозитории | 16 `*.json-repo.test.ts` на набор (+ первый тест `group-setup`), «фейк ≡ настоящий» для выборок `find*` |
| 4 `platform/` | 2127 → 1173; эталон `wish` (Opus xhigh), замер трёх ревьюеров → Ф5–Ф8 ревью Opus high + скрипты до ревью |
| 5 `backend/` | 1293 → 975; скрипты `tools/{links,diff-mutants,marks}.ts`; smoke модулей на настоящем хранилище (В-3) |
| 6 `frontend/` + ФР-2, ФР-6 | 2017 → 1314 (+1 тест `platform/ui`); ФР-2 закрыт до трека (`21a8742d4`); ФР-6 — помощники в `@u7-scl/fe-app/testing`; тест меток `platform/ui`; таблица дверей на экран |
| 7 `assembly`, `scripts/`, `authoring/` | 466 → 379; новые операторы мутаций проводки сборки |
| 8 `runners/u7-bot` + ФР-5 | 1215 → 983; e2e 272 → 73, `Bun.sleep` 112 → 35, раннер 50 → 17 с |
| 9 Механика и финал | ФР-7 (`#private` → `private`, исключения CODE-02 сняты), ФР-8 (метки требований в комментариях), снятие долга, финальный гейт, сверка критериев |

**Отклонения от плана:** ФР-2 закрыт до трека (`21a8742d4`); объём Ф3 расширен по Ф1 (фолбэки, «битая запись», «корень не массив»); ревью Ф5–Ф8 — Opus high вместо xhigh по замеру Ф4; дифференциальный прогон Ф8 не завершён (память) — заменён выборкой ревью; ФР-8 — 45 мест в 35 файлах, а не 41 файл; массовый проход flash трижды размечал шире § 6.3 — список сужал оркестратор.

**Ограничения:** правки пакетов после релизов Ф2 — без тега (`dmg-core` `569aeef`, `9cbfa57`, `497b654`; `dmg-ui` `4d1a93c`, `8421c0f`, `fa9b140`, `965ecd1`): установленные версии их не содержат, `dmg-ui` v0.26.0 («Код экрана» в `docs/reference/testing.md`) противоречит практике трека; ≈25 дыр покрытия домена — в долге (T-DEBT-27), новых тестов на непокрытое трек не писал; фронт (2247 мутантов) дифференциально не прогонялся.

**За Нурболатом:**
- выпуск тегом `dmg-core` и `dmg-ui` с правками выше и подъём версий в u7-school;
- слияние `test-audit-u7` в `main` и push;
- 5 предупреждений biome `noUnusedImports` в коде, который трек не трогал (`platform/domain/src/{questionnaire,user}/**/uc/*.uc.ts`, `platform/ui/src/{peer-review,questionnaire}/shared/*.ts`) — править ли.

**Хвосты приёмки** — [summary-tails.md](./summary-tails.md).

Тропинки: обход 286 вызовов / 798k токенов (state 147, graph 0, id 139), запрос 5 / 20k — из 6460 вызовов и 25,3M новых токенов (`--worktree` основной копии, `--since 2026-12-09`; в счёт попали и мелкие сессии вне трека). Обход — чтение страниц `docs/state/` модулей в инвентаризациях Ф1 и e2e Ф8 (A2 — 18 вызовов) и `grep` по `id` в поиске теста-владельца поведения («какой тест держит X»), а не вопрос графа «кто вызывает»; в среднем 2,8k токенов на вызов — ниже порога § 4 `process/token-economy.md`; кандидатов нет.

### Решения без ответа (Автопилот, п. 8)

| Вопрос | Варианты | Выбрано и почему | Как переиграть |
|---|---|---|---|
| В-7 (Ф1, `test-strategy.md` § 4): хранить ли ручные кейсы как кирпичики с реестром | A — не заводить, предпрогон на мире; B — реестр кирпичиков | A по таймауту, в терминале не переспрашивался: генерация дешевле хранения и поиска, живой прогон и так уезжает в пакет (п. 25) | решение записано в `roadmap/test-modes.md`; переиграть — в треке п. 25 |
| `q_oaq625rne1` (Ф8): дифференциальный прогон оболочки и сборки остановлен системой (память) после 32 из 657 | A — заменить выборкой ревью; B — перезапуск полностью | A по таймауту: потерь в 32 нет, ревью прогнало S1–S6 и 14 мутаций «где покрыто» | `bun tools/diff-mutants.ts … --jobs 1 --timeout 300` по модулю (скрипт — см. `summary-tails.md`) |
| `q_wfq43eshn1` (Ф9): куда часть T-DEBT-15 о тестах `dmg-core` | A — пункт «Аудит тестов пакета» в `discussion.md` пакета (`497b654`, без тега); B — запись долга проекта | A по таймауту: тесты пакета — вне границ spec, решение о них — у пакета | перенести пункт в `debt.md` `dmg-core` или в трек пакета |

Прочие ответы Ф1 (`test-strategy.md` § 4.0): В-1 A — со снимком тест объявление не переписывает (по таймауту, подтверждено в терминале); В-2 B — на переход успех и свой страж, один отказ на мутирующий метод; В-3 A — smoke модуля на настоящем хранилище; В-4 A — лист `dmg-ui` `docs/reference/testing.md` (по таймауту, подтверждено); В-5 — «битая запись» и «фейк ≡ настоящий» в треке, паузы — п. 25; В-6 A — образец и шаблоны `gen` в релизе Ф2 (по таймауту, подтверждено). Ф6 `q_o1tgyc4cri` — ответ Нурболата A: таблица дверей на экран. Тактические решения оркестратора (О-1 Ф2 и др.) — в брифах.

## Базовая линия (2026-12-09, ветка `test-audit-u7` от `47d0354`)

`CI=true bun test`: **7118 тестов, 558 файлов, 0 fail, 379 снимков, 14974 `expect()`; 57,2 с.**

Время шагов `bun run check` (последовательно, машина разработчика):

| Шаг | с |
|---|---|
| `dmg:check` | 0,06 |
| `agents:check` | 0,03 |
| `docs:check` | 0,29 |
| `docs:links` | 0,05 |
| `docs:gen --check` | 0,39 |
| `lint` (biome) | 2,3 |
| `tslint` (`tsc --noEmit`) | 4,3 |
| `arch:check` | 0,92 |
| `gen:e2e` | 3,1 |
| `bun test` | 57,2 |
| **итого** | ≈ 68,7 |

Из 57 с тестов 51 с — `runners/u7-bot` (e2e на `BotWorld`).

## Модули: фаза аудита, тестов до → после

Число тестов — `CI=true bun test ./<модуль>` на базовой линии.

| Модуль | Фаза | Файлов | Тестов до | Время, с | Тестов после |
|---|---|---|---|---|---|
| `platform/domain` | 4 | 125 | 2078 | 0,43 | 1150 (93 файла; ревью Ф6 — защита союзов статусов, потерянная в Ф4) |
| `platform/kernel` | 4 | 2 | 49 | 0,13 | 23 |
| `platform/ui` | 6 | 0 | 0 | — | 1 (1 файл: `streams/shared/stream-data.marks.test.ts`, Ф6 `71ebefa16` — метку `F.sensitive` не держал ни снимок, ни тест) |
| `backend/stream` | 5 | 78 | 754 | 0,50 | 530 (80 файлов; smoke +3; Ф6 +10 — признаки `get-stream`) |
| `backend/course` | 5 | 21 | 186 | 0,22 | 164 (22 файла; smoke +1) |
| `backend/user` | 5 | 11 | 69 | 0,16 | 52 (12 файлов) |
| `backend/peer-review` | 5 | 13 | 92 | 0,19 | 90 (13 файлов; smoke на json-репозиториях) |
| `backend/questionnaire` | 5 | 16 | 91 | 0,21 | 70 (16 файлов; smoke `dispatch` + `runJob`) |
| `backend/wish` | 5 | 11 | 100 | 0,21 | 69 (11 файлов; smoke на json-репозитории) |
| `backend/dossier` | 5 | 1 | 1 | 0,12 | 0 (файла нет) |
| `frontend/streams` | 6 | 75 | 829 | 0,70 | 488 (51 файл; правки ревью +28) |
| `frontend/learning` | 6 | 24 | 518 | 0,58 | 319 (23 файла; правки ревью +11) |
| `frontend/app` | 6 | 11 | 123 | 0,16 | 121 |
| `frontend/courses` | 6 | 12 | 84 | 0,35 | 66 (12 файлов) |
| `frontend/home` | 6 | 2 | 20 | 0,27 | 12 (1 файл) |
| `frontend/mentoring` | 6 | 7 | 163 | 0,35 | 96 (6 файлов) |
| `frontend/peer-review` | 6 | 8 | 116 | 0,33 | 90 |
| `frontend/questionnaire` | 6 | 8 | 129 | 0,34 | 95 |
| `frontend/school` | 6 | 4 | 35 | 0,27 | 27 |
| `runners/assembly` | 7 | 16 | 132 | 1,52 | 85 (14 файлов; тест `eventBus` возвращён до ревью — дифференциальная мутация; ревью +1) |
| `scripts/` | 7 | 27 | 318 | 2,94 | 280 (26 файлов; `import-targets.test.ts` +13, сканер и гейт +3, зона `frontend/app` и фикстуры API-05, API-07 +3; ревью +4) |
| `authoring/w3school` | 7 | 6 | 16 | 0,33 | 14 |
| `runners/u7-bot` | 8 | 80 | 1215 | 51,04 | 983 (76 файлов; e2e 272 → 73 (ревью −1), 26 → 24 файла, 46,4 → 12,6 с; `Bun.sleep` 112 → 35, в e2e 107 → 30; весь набор 50,05 → 17,00 с) |
| **итого** | | **558** | **7118** | 57,2 | **4825** (496 файлов; 19,3 с) |

Json-репозитории `backend/*/src/infra/*.json-repo.test.ts` и `sync-stream-content.uc.test.ts` — сначала Ф3 (набор `VersionedRepository`), затем аудит своего модуля.

## Удалённые и слитые тесты

«что защищал → где покрыто (файл и `it`) / почему не нужно» — по фазам.

### Ф2 · `dmg-core` `03bed7f` (набор `RepoContract`)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `task.json-repo.test.ts`: «записанный агрегат читается с той же версией» | круг записи | `RepoContract` С-1 |
| `task.json-repo.test.ts`: «две копии: вторая запись — VersionConflict» | сверка версии наследником | С-3, С-4 |
| `task.json-repo.test.ts`: «параллельные записи разных агрегатов не теряют друг друга» | замок записи | `src/app/uow/repository.test.ts:109`; соседи — С-4 |
| `task.json-repo.test.ts`: три выборки через `Bun.write` | фильтры `find*` | С-7 в `queries` (теперь и на фейке) |
| шаблон `gen aggregate`: «сохраняет и находит», «нет записи — undefined», «устаревшая версия — VersionConflict» | то же в каждом новом модуле | С-1, С-3 вызовом набора |

### Ф2 · `dmg-ui` `393a5b7` (T-DEBT-24; каждое — по мутации прод-кода)

| Тест | Что защищал | Где покрыто |
|---|---|---|
| `conversation-snapshot-disabled.test.ts`: строка `screen не целый` | атом `Count`, подключение к `disabled.screen` | `conversation-snapshot.test.ts` «мусор — не по схеме»: «дробный номер снимка»; подключение — строка «screen отрицательный» |
| `conversation-press-disabled.test.ts`: «причина длиннее ответа на нажатие — ответ один, обрезан стражем» | усечение ответа ≤ 200 | `telegram-disabled-story.test.ts`: «причина длиннее 200 единиц UTF-16…» (ловит и обход стража); `limited-messenger.test.ts`: «answer: текст обрезан по pressAnswer»; «один ответ» — остальные 11 тестов press-disabled |
| `example-telegram-preview.test.ts`: `taskList empty: … (callback_data, без disabled)` | форма кнопки отключённого | `telegram-disabled-story.test.ts`: «кнопка «🚫 Создать задачу» обычная…» (общий `TelegramKeyboard`); отсутствие `style` в перекрытии — только снимок «taskList empty» (главный владелец цвета) |
| `example-telegram-preview.test.ts`: `taskCard done: … (callback_data, без disabled)` | то же | то же; снимок «taskCard done» |

Оставлены по мутации: `ссылка не по шаблону` (единственный владелец подключения `Ref` к `disabled`), `нет name` и `нет screen` (различимы).

### Ф2 · `dmg-core` `75a6267` (образец пакета, В-6; учебный модуль 253 → 161)

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `task.ar`: round trip `snapshot` | круг снимка | П6; фреймворк (D-46) |
| `task.ar`: `complete` архивной, `archive` из `done`, `assign` архивной | таблица статусов | `complete`, `archive` — `rejects`/`from` в Def (MAN-12, `arch:check`); `assign` — свой страж `!isOpen()`, один отказ на метод остаётся (D-127: «выполненная — TASK_NOT_ASSIGNABLE»); успех `archive` из `done` — Job `archive-done-tasks` |
| `task.ar`: вопросы `isAssignedTo`, `isOwnedBy`, `isOpen`, `isActive`, `ownerId` | вопросы Ar | через потребителей: `task-release.dcs`, `task.policy`, `task.rules`, сценарии выборок `task.json-repo`; `ownerId` — геттер |
| `task.errors`, `task.events`, `task.state` (файлы) | коды, FQN, payload, `F.*`, `picklist` | П2, П7, Б-7, Б-8 — объявление; описания полей — MAN-01/02 (`arch-checker.test`: «учебный пример… без нарушений»), `make` — тесты `ErrorDef` |
| Def-тесты UC/ER в домене, оба `*.module.test.ts` домена | паспорт, `normalize`, `ArchChecker` | П5, Б-7, Б-18 — `arch-checker.test`, `state-docs.test` (`EXPECTED_PATHS`), `domain-provider.test`, `fields.test` |
| Policy «без субъекта» ×3 | правило без субъекта | `use-case-from-def.test`: «без человека (ER, Job) — … ACCESS_DENIED» |
| `user.ar`: `isActive` | вопрос Ar | `get-user.uc`: «активная — true», «удалённая — false» |
| UC `complete-task(s)`: администратор, чужая; «в архиве — TASK_ARCHIVED» | матрица ролей, статусов | `task.policy`: «администратор — allowed…»; П8 — `rejects` в Def, `task-completion.dcs` |
| UC: `UNAUTHORIZED` (6 файлов) | `callers` | `use-case-from-def.test`: «вид вызывающего не в callers → UNAUTHORIZED» |
| `complete-task`: версия «совпала» / «не прислана», `INPUT_VALIDATION` по `expectedVersion` | сверка версии, разбор входа | `use-case-from-def.test`; `fields.test` |
| `complete-tasks`: «пустой набор», «id не uuid» | разбор входа | `v.minLength(1)`, `task.policy`: «пустой набор — denied…»; `F.uuid` |
| `assign-task`: «тот же / другой исполнитель», «правило раньше перехода»; «не владелец» слит с D-58 | решения Ar, порядок | одноимённые в `task.ar`; `use-case-from-def.test`: «правило отказало → … execute не вызван»; «не владелец — ACCESS_DENIED, users не спрошен (D-58)» |
| `get-task`: «system без человека»; `list-*`: «порт спрошен по вызывающему» (слит), «задач нет» | Policy, выборка | тест фреймворка о правиле без субъекта; первый тест (чужая задача не в выходе); Б-12 |
| `get-user`: system ×2, о себе, администратор, без роли об удалённом, `USER_NOT_FOUND` до Policy, делегат ×2, гость, «query не пишет» | Policy, порядок, `callers` | «удалённая… системный вызов о другом — без Policy»; `user.policy`; `use-case-from-def.test` (порядок, заместитель); § 5.1 |
| ER: «своя и назначена себе», «задач нет», «чужая не изменена» | ветки DCS, поведение фейка | `task-release.dcs`; Б-12; Б-10 |
| Фасад: «Policy по исходному вызывающему», «ошибка UC как есть» | проводка фасада | `get-task.uc`: «по просьбе чужого — ACCESS_DENIED», «нет задачи — TASK_NOT_FOUND»; `module-facade.test`: «handle — … как есть» |
| Модуль: «собирает по карте», длинный smoke, `listTasks`/`listAssignedTasks` на реальном | состав, цепочка | `satisfies ModuleMap`; тесты UC; сценарии выборок `task.json-repo` |
| Сборка: «исполнитель не из users — через фасад», «getUser человеком» | цепочка дважды, UC одного модуля | «todo вызывает users через фасад…», `assign-task.uc`: «USER_NOT_FOUND от users как есть»; `user.policy`, `get-user.uc` |
| Шаблоны `gen`: «паспорт нормализуется», «собирает модуль», «создаётся», «привязана к своему Def», «пустой прогон», «нормализуется»; тесты шаблонов ×3 | заготовки-тавтологии | П13; тесты удалённых заготовок не нужны |

### Ф3 · json-репозитории на `RepoContract`

Общие строки (каждый файл, где тест был): «сохраняет и находит», «`findById` — `undefined`» → С-1; «`save` перезаписывает» → С-4; «устаревшая версия / две копии» → С-3, С-4; «занятый uuid» → С-2; «восстановленный без записи» → С-5; «битая запись» → С-6; «параллельные записи» → `dmg-core` `src/app/uow/repository.test.ts:109` (замок базы), соседи — С-4; фолбэк «без `updatedAt`/`version`» → не код репозитория, схема state (Б-9); «невалидный JSON» → поведение `JsonFile` (`dmg-core`); «корень не массив» (был только у `wish`) → тот же `v.parse(Rows)` в `rows()` наследника, что и битая запись: ломается вместе с С-6. Приём необязательных полей state чтением файла (round-trip записи с заполненными полями, «старая запись без поля») → не код репозитория и не своя логика схемы: `test-strategy.md` § 1, строка «state, схемы» (решено) — разбор полей исполняет фреймворк, поле держат объявление схемы и `tsc` у читателей; хранимые данные — тесты совместимости (`runners/u7-bot/tests/snapshot-*-compat.test.ts`); пробел «совместимость данных модуля `stream`» — не новый тест здесь (ревью Ф3, Б-8). Выборки без условий отбора («пустой список ids») — частный случай фильтра, ловят сценарии «отсутствующие пропускаются». Выборки `find*` → С-7 в `queries` (настоящий и фейк). Ниже — по файлам, только то, что не укладывается в общие строки.

| Файл | Тестов до → после | Фейк: выборки на `where` / `on: 'real'` | Особое |
|---|---|---|---|
| `wish/…/wish.json-repo.test.ts` | 16 → 14 | `findAllByUserAndTarget` (`isFor`) переведён с `unanswered`; `findByUser`, `findAllByKind` уже были; `on: 'real'` нет | «module не смешивается с course» → сценарий `findAllByUserAndTarget: module`; проверено мутацией `isSameTarget` и фейка |
| `course/…/course.json-repo.test.ts` | 35 → 34 | `findByIds` на `where`; `findAll` — `on: 'real'` (сортировка, `limit`) | «строгий формат», «инварианты программы (Р2)» ×8 → `platform/domain/src/course/course/course.state.test.ts` «CourseState — прежний формат записи», «CourseProgramInvariant — инварианты программы и меток»; `findAll` разложен на сценарии по случаям; «пустой список» — общий абзац |
| `course/…/lesson.json-repo.test.ts` | 16 → 14 | `findByIds` на `where` (был порядок запроса — расходился с портом, поймал набор) | «пустой список» — общий абзац |
| `course/…/module.json-repo.test.ts` | 22 → 28 | `findAll` — `on: 'real'` | рост: `findAll` — сценарий на случай (был `it` с 3–4 `expect`), в том числе 5 случаев `tags` |
| `course/…/step.json-repo.test.ts` | 18 → 14 | `findByIds` на `where` (как `lesson`) | «виды шага» → `platform/domain/src/course/step/step.state.test.ts` «StepState — виды шага»: «принимает code-шаг без content», «принимает file-шаг»; «пустой список» — общий абзац |

| `stream/…/enrollment-attempt.json-repo.test.ts` | 12 → 8 | `findByPair` — было на `where` | порт без `findById` — подклассы в тесте (`stored` → `v.parse` → `restore`); «в файле только пара…, слова нет» → `record` слова не принимает, лишние ключи отбрасывает схема (фреймворк); пустой снимок — `enrollment-attempt.ar.test.ts` «пустая запись пары…»; «одна пара — одна запись» → С-2 |
| `stream/…/group-participant.json-repo.test.ts` | 13 → 8 | `findOutsiders` — было на `where` | «ничего лишнего» → `group-participant.ar.test.ts` «пустой участник…» (`toStrictEqual`); «round-trip с заявкой и входом» → приём необязательных полей `request`, `outsider` (общий абзац, Б-8) |
| `stream/…/group-review.json-repo.test.ts` | 10 → 6 | — | «ничего лишнего» → `group-review.ar.test.ts` «пустой круг…» |
| `stream/…/group-setup.json-repo.test.ts` | — → 6 | — | новый: теста не было (Р-2) |
| `stream/…/stream.json-repo.test.ts` | 13 → 26 | `findAll` на `where` по ключам (был `unanswered`); `findTopicsDue`, `findTopicsToAnnounce`, `findByIds` — были | «completedAt, topic… читаются» → `stream.state.test.ts` «принимает завершение и тему со сроком удаления», «принимает момент удаления темы…»; рост — выборки на двух репозиториях |
| `stream/…/stream-numerator.json-repo.test.ts` | 11 → 6 | — | «гонка двух первых выдач» → С-2; «ничего лишнего» → `stream-numerator.ar.test.ts` «пустой нумератор…»; «без lastNumber» → там же «записи без lastNumber: следующий номер — основание + 1» |
| `stream/…/student.json-repo.test.ts` | 19 → 20 | `findByStream`, `findByUser` на `where`; `findStudying`, `findGraduates`, `findWithOpenSession` — вопросы Ar (были `unanswered`) | «completionSource шага: round-trip, старая запись без поля» → приём необязательного поля (общий абзац, Б-8); «занятие переживает save» → `student.state.test.ts` «открытое и закрытое занятия читаются и сохраняются при разборе»; «completedAt и решение организатора» → там же «решение %s и completedAt…»; «старая завершённая без новых полей» → `student.ar.test.ts` «graduatedAt: у старой записи без completedAt — updatedAt»; «sentAt и completionDetails читаются» → формат — схема `StudentState`, не код репозитория: `completionDetails` в снимке — `student.ar.test.ts` «StudentAr.complete», `sentAt` — поле без своей логики (Б-8) |

| `peer-review/…/review-campaign.json-repo.test.ts` | 17 → 20 | `findActiveBySubject`, `findActiveByMentor` на `where` + `isExpired(at)` (были `unanswered`) | оставлен `describe` «ключ (скоуп, субъект, вид) на записи» (2) — `write` сверяет ключ, не только uuid; `sample` выводит `subjectId` из uuid (иначе С-4 бьётся о ключ); legacy-формат → Б-9 + `review-campaign.state.test.ts` «ReviewCampaignState — форма» |
| `peer-review/…/review.json-repo.test.ts` | 20 → 24 | `findByScopes`, `findByRecipient` — `on: 'real'` (фильтр — приватная `matches`) | оставлен `describe` «пара (кампания, автор, адресат) на записи» (1); legacy → Б-9; `legacyReview()` в `review.fixture.ts` удалён (осиротел) |
| `questionnaire/…/questionnaire.json-repo.test.ts` | 15 → 26 | `findByRespondent` на `where`; `findIdle` — `where` + `isOpen()`, `idleFor(at)` (были `unanswered`) | «старая запись обоих видов… ключей нет» → `questionnaire.state.test.ts` «QuestionnaireState — старая запись с черновиком и предупреждением»; likert → там же «числовая запись и ветки kind»; рост — выборки на двух репозиториях |
| `user/…/user.json-repo.test.ts` | 26 → 26 | `findByTelegramId`, `findByIds` на `where`; `findAll` — `on: 'real'` (сортировка, `limit`) | `findAll: limit` закрепляет uuid первых записей файла (было — только длина): `RepoQuery` не умеет «любые N» |

Фейки, получившие выборки на `where` вместо `unanswered`, больше не роняют тест UC, забывший задать ответ: осознанная цена «фейк ≡ настоящий» (В-5, D-128). Ревью Ф3 (Sonnet): 0 блокеров; 2 error и 3 warning — строки «где покрыто», исправлены здесь.

У контентных Ar `course` нет `create`: `sample` — подклассом `Aggregate` через `newState` (бриф Ф3, «Агрегат без `create`»).

### Ф4 · массовый проход `platform/domain` (по признакам § 6.3)

Разметка — `inventory/f4/markup.md` (flash); в массовый проход взяты только маркеры § 6.3 после сверки оркестратором, остальное — суждением по модулям. Пути — от `platform/domain/src/`.

| Признак | Тесты | Что защищал → почему не нужно |
|---|---|---|
| Б-7, состав модуля (В-1) | `course/course.module.test.ts`, `peer-review/peer-review.module.test.ts`, `questionnaire/questionnaire.module.test.ts` (2: состав, `visible`), `user/user.module.test.ts`, `wish/wish.module.test.ts`; `stream/stream.module.student.test.ts`: «состав: агрегаты, UC…», 5 `it` «… видны UI (UI-11)» (`visible`, `type`, `callers`) | список UC, `dependsOn`, ER, Job, `visible`, `callers` → снимок `docs/state/open-school/<m>/index.md` (`docs:gen --check`), `tsc`; D-126 |
| Б-7, состав приложения | `open-school.app.test.ts` (2: «состав приложения», «dependsOn — только входящие модули») | MAN-15 (`arch:check`), снимок `docs/state/index.md` |
| Б-11, Def против литерала | `questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts` (имя, расписание), `stream/student/job/session-sweep.job.test.ts` (расписание; `SESSION_REMINDERS_MINUTES_LEFT` ↔ `[20, 10]`) | расписание — Def Job, видно в снимке («Раз в 5 минут», «Раз в 2 минуты»); пороги напоминаний — константа против себя же; поведение порогов — `stream/student/student.ar.test.ts` «таймер 60 минут: тишина на 39-й, напоминания на 40-й и 50-й…» |
| Б-9, фолбэки `BaseEntityFields` | `course/step/step.state.test.ts`: `describe` «StepState — даты и фолбэки (D-36)» (3) | фолбэк `updatedAt`/`version` — фреймворк; «новый формат проходит как есть» — приём полей (Б-8) |
| Б-9, «без субъекта — denied» | 16 `it` в `wish.policy`, `module.policy` (2), `student.policy` (4), `review-campaign.policy`, `review.policy`, `questionnaire.policy` (2), `stream.policy` (4), `group-participant.policy`; строки `undefined` в `it.each` `questionnaire.policy` (`canAccess`, `canListFor`) и в `stream.policy` «чужой ментор…» | `dmg-core` `src/domain/policy/rule.ts:106` отказывает при `subject === undefined` до правила; тест фреймворка — `use-case-from-def.test` «без человека (ER, Job) — … ACCESS_DENIED» (Ф2). Оставлен `questionnaire.policy` `hasRespondent` «системный вызов без человека» — своё правило с текстом |
| Б-11, `label` | `stream/stream/stream.policy.test.ts`: «метка правила — все три вида субъекта» | `label` — объявление правила против того же литерала |

Не взяты в массовый проход: `*.marks.test.ts` (6) — снимок показывает «чувствительное» у полей state и UC, но не `F.service`, не ветки `variant` ответа анкеты и не payload событий и ошибок: суждение по модулю.

### Ф4 · `platform/domain/src/wish` (эталон, Opus xhigh): 154 → 82

Пути — от `platform/domain/src/`. Буква в скобках — мутация прод-кода, подтвердившая «где покрыто» (таблица мутаций — в отчёте шага, `inventory/f4/decisions-wish.md`, до архива трека).

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `wish/wish.ar.test.ts`: «новое желание в статусе %s, без событий», строка `expressed` | Б-6 | `create` копирует статус из входа | код по статусу не ветвится; оставлена строка `pending`: `wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» — ловит статус-константу (S); Ф5: `WishAr.create` удалён как мёртвый экспорт вместе с этим тестом (Б-13, «Ф5 · `backend/wish`») |
| `wish/wish.ar.test.ts`: «после restore pending-желание курса с пулом снова даёт анкету» | круг `snapshot` (пирамида, «Ar» — чего не повторять) | анкета выводится из state | класс входа — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }»; анкету у восстановленного желания никто не спрашивает (единственный вызов — `backend/wish/src/wish/uc/create-course-wish.uc.ts:97`, сразу после `createForCourse`) |
| `wish/wish.ar.test.ts`: «pending module-желания — анкеты нет» | не может упасть | ветка `target.kind !== 'course'` в `questionnaire()` | проверка `kind` — сужение типа: без неё у цели-модуля `findCoursePool(target.courseId)` = `findCoursePool(undefined)` → `undefined`, тест зелёный (A: 154 из 154); состояние «модуль в pending» кодом создания недостижимо (`createForModule` — всегда `expressed`, переходов в `pending` нет) |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CONFIRMABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `confirm` | `WishArDef.transitions.confirm`: тип `RejectOf`, снимок `docs/state/open-school/wish/wish.md` (transitions), исполняет `transition`; метод в обход перехода — `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_ABANDONABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `abandon` | то же; `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_ABANDONABLE» |
| `wish/wish.ar.test.ts`: «%s → cancelled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | колбэк `() => ok()` статусы не различает, `from` — Def и снимок; успех — `wish/wish.ar.test.ts`: «expressed → cancelled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CANCELLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `cancel` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_CANCELLABLE» — ловит `cancel` в обход `transition` (P) |
| `wish/wish.ar.test.ts`: «%s → fulfilled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | `wish/wish.ar.test.ts`: «expressed → fulfilled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_FULFILLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `fulfill` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_FULFILLABLE» |
| `wish/wish.ar.test.ts`: «приглашаемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `invitationTargets()` — своя цель по виду | единственный потребитель `WishInvitationDcs.matchQuestion`: `wish-invitation.dcs.test.ts`: «course-желания — вопрос о стартовых курсах, module — о том же модуле» |
| `wish/wish.ar.test.ts`: «неприглашаемое (%s) ни о чём не спрашивает и не приглашается», строки `cancelled`, `abandoned`, `fulfilled` | Б-1 внутри Ar | статусы стража `canInvite` у `invitationTargets`/`isInvitedBy` | таблица стража — один раз, у мутирующего метода: `wish/wish.ar.test.ts`: «из %s — WISH_NOT_INVITABLE, без событий и изменений» (I); проводка стража — «неприглашаемое (pending) не приглашается, даже если цель совпала» (B); `invitationTargets` — `wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет» (E) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canConfirm` | Б-21 | статусы `canConfirm` = `from` `confirm` | Def и снимок; логика сверх статуса (вид цели) — `wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canAbandon` | Б-21 | = `from` `abandon` | Def и снимок; общий `can()` — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canCancel` | Б-21 | = `from` `cancel` | Def; потребитель — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canFulfill` | Б-21 | = `from` `fulfill` | Def; потребители — `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D), «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canInvite` | Б-1 внутри Ar (страж самописный, не Б-21) | таблица самописного стража | полная таблица у `invite`: `wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется» (`expressed`, `confirmed`; I2), «из %s — WISH_NOT_INVITABLE, без событий и изменений» (`pending`, `cancelled`, `abandoned`, `fulfilled`; I) |
| `wish/wish.ar.test.ts`: «статус не читается снаружи — только вопросы и alreadyExists (D-39)» | Б-9 (§ 6.3 «`'status' in restore`») | статус не отдаётся наружу | `'status' in ar` проверяет устройство базового `Aggregate` (state закрыт фреймворком), а не поведение модуля; геттер статуса в `WishAr` — отступление от D-39, его держит ревью |
| `wish/wish.ar.test.ts`: «реализуемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `fulfillmentTargets()` | единственный потребитель `WishFulfillmentDcs.question`: `wish-fulfillment.dcs.test.ts`: «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока» (D) |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) ни о чём не спрашивает», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `fulfillmentTargets` | `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D) |
| `wish/wish.ar.test.ts`: «реализуемое (%s) — реализовано, если его цель среди целей зачисления», строки `expressed`, `confirmed` | Б-2 | `isFulfilledBy` — да | единственный потребитель `WishFulfillmentDcs.fulfill`: `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» |
| `wish/wish.ar.test.ts`: «цели нет среди целей зачисления — не реализовано» | Б-2 | `isFulfilledBy` — нет при непризнанной цели | `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» (`otherCourse` остаётся `confirmed`), «без ответа (вопроса не было) — ничего не реализует» |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) — не реализовано даже при совпадении цели (идемпотентность)», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `isFulfilledBy` | `wish-fulfillment.dcs.test.ts`: «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «позже — да, раньше и одновременно — нет» | Б-2 | `isCreatedAfter` | единственный потребитель `WishSelectionDqs.latest`: `wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное» (C); граница «одновременно» — сомнение 6 |
| `wish/wish.invited.test.ts`: «приглашение на второй поток дописывает к первому» | Б-5, слит | дописывание `invitedStreamIds` | перенесён: `wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» |
| `wish/wish.invited.test.ts`: «повторное приглашение на тот же поток — WISH_ALREADY_INVITED, события нет» | Б-5, слит | второй страж `invite` | перенесён: `wish/wish.ar.test.ts`: тот же `it` (без `kind` — «Переписанные») |
| `wish/wish.invited.test.ts`: «уже приглашённое на этот поток желание — пустой reachQuestion, invite без приглашённых» | Б-5, слит | отсев `wasInvitedTo` в DCS | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` |
| `wish/wish.invited.test.ts`: «приглашённое на другой поток — приглашается на этот» | Б-5, слит | отсев — по своему потоку | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` (без проверки `invitedStreamIds` — «Переписанные») |
| `wish/wish.marks.test.ts`: «событие invited: addressee.telegramId не помечен» (файл удалён) | Б-15 | открытость `telegramId` | «поле не помечено» — некролог: открытость — умолчание (D-124 `dmg-core`); тест утверждал отсутствие метки, а не наличие — «Дыры снимка» нет |
| `wish/wish.state.test.ts`: «принимает валидную %s», строки «цель course», «цель module» | Б-8 | приём `variant` цели | разбор `variant` — фреймворк; форма цели — тип и снимок `wish.md` |
| `wish/wish.state.test.ts`: «отклоняет цель: %s», строки «неизвестный kind», «course без courseId» | Б-8 | отказ `variant` и обязательного `F.uuid` | разбор — фреймворк |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строки «полная запись», «список uuid потоков» | Б-8 | приём полей и необязательного `invitedStreamIds` | разбор — фреймворк; хранимые записи — `runners/u7-bot/tests/snapshot-*-compat` |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строка «запись без updatedAt и version» | Б-9 | фолбэк `BaseEntityFields` | фреймворк |
| `wish/wish.state.test.ts`: «отклоняет желание: %s», строка «не-uuid в invitedStreamIds» | Б-8 | отказ `F.uuid` | фреймворк |
| `wish/wish-questionnaire-owner.test.ts`: «чужой или битый owner (%s) — не наша анкета», строки «пустой объект», «не строка», «чужой формат», «null», «строка», «undefined» | Б-8 | отказ `v.object`, `v.string`, обязательного поля | разбор valibot — фреймворк; своя логика (порог `minLength(1)`, ветка `undefined`) — `wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» (T) |
| `wish/wish.rules.test.ts`: «желаний на цель нет — ok» | Б-12 | — | `find` по пустому списку, раннего выхода нет; ветка `ok` — `wish/wish.rules.test.ts`: «только неактивные — ok» |
| `wish/wish.rules.test.ts`: «есть активное %s — WISH_ALREADY_EXISTS со статусом существующего», строки `expressed`, `confirmed` | Б-6 | статус в payload; активность статуса | правило статус не читает, а переносит: оставлена строка `pending` — `wish/wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» (R); активность `expressed` — `wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» (Q2); `confirmed` — `wish-selection.dqs.test.ts`: «активное предпочитается более позднему неактивному» (Q1) |
| `wish/wish.rules.test.ts`: «чужое активное желание не мешает» | Б-1 | отбор по пользователю | ветка `WishSelectionDqs.current`: `wish-selection.dqs.test.ts`: «%s — нет текущего», строка «чужой пользователь и чужая цель» |
| `wish/wish.rules.test.ts`: «активное желание на другой курс не мешает» | Б-1 | отбор по цели | та же строка `wish-selection.dqs.test.ts` |
| `wish/wish.rules.test.ts`: «активное желание на модуль не мешает желанию на курс и наоборот» | Б-1 | вид цели | `wish-selection.dqs.test.ts`: «желание-модуль с тем же uuid, что у курса-цели, не считается»; «наоборот» шло с разными id — класс «другая цель» (строка выше) |
| `wish/wish.rules.test.ts`: «%s — ok» (`cancellable`), строка `confirmed` | Б-21 | `canCancel` = `from` `cancel` | Def; оставлено `wish/wish.rules.test.ts`: «expressed — ok» |
| `wish/wish.rules.test.ts`: «%s — WISH_NOT_FOUND с целью-курсом», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | то же | оставлено `wish/wish.rules.test.ts`: «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish-selection.dqs.test.ts`: «работает на ReadonlyAr — клиент решает тем же вопросом» | Б-17 | DQS принимает `ReadonlyAr` | `WishAr.readonly()` в рантайме — тот же `restore` (`dmg-core` `src/domain/aggregate/aggregate.ts:55`); тип держит `tsc` на рабочем коде (`wish/wish.rules.ts:36`, `frontend/courses/logic/src/shared/target-wish.ts:33`); класс входа — `wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)» |
| `wish/pools/course-pool.test.ts`: «для каждого курса из course.json возвращает валидный пул» | Б-11 | валидность пулов, поиск по ключу | проверял той же схемой, что `v.parse(CoursePoolsSchema, …)` при загрузке `wish/pools/course-pool.ts`: битый пул роняет импорт всех тестов модуля; удаление `v.parse` тест не ловил; поиск — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» (L) |
| `wish/pools/course-pool.test.ts`: «курс без пула — undefined» | Б-11 (однострочный геттер) | `pools[courseId]` для чужого id | `wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» (M) |

Слиты 4 теста `wish/wish.invited.test.ts` (Б-5, файл удалён): в `wish/wish.ar.test.ts` и `wish-invitation.dcs.test.ts` под теми же именами. Переписаны по Б-16 (мутация не роняла): «прежняя форма записи (courseId вместо target) — отказ» (в запись добавлен `createdAt`), ««не решил» без прежних желаний — ничего» (место `IN_COURSE`).

### Ф4 · course, user, dossier, kernel (Sonnet): 345 → 177

Пути — от `platform/domain/src/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-course-user-kernel.md`.


**course**

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `course/course/course.ar.test.ts`: «курс без этапов и пустая программа черновика восстанавливаются», «несколько этапов с разными заголовками восстанавливаются» | не может упасть | `restore` не бросает | `not.toThrow` на валидных данных: удаление `v.parse(CourseProgramInvariant…)` в конструкторе их не роняет (G1: 0 fail); `restore` вызывают все остальные тесты файла. Сама проверка конструктора — «Дыра» 1 |
| `course/course/course.ar.test.ts`: «includesModule: модуль программы — true, чужой — false» | Б-2 | `includesModule` | потребитель — `ModuleCoursesDqs.firstIncluding` и `firstPublishedIncluding`: `module-courses.dqs.test.ts`: «единственный курс с модулем», «несколько курсов с модулем…», «draft и archived пропускаются» (C: инверсия — 11 fail) |
| `course/course/course.ar.test.ts`: «%s — записи нет», строка `draft` | Б-6 | `enrollmentStart` у неопубликованного | страж один (`isPublished()`); оставлена строка `archived`: «архивный курс — записи нет» (V1) |
| `course/course/course.ar.test.ts`: «опубликованный курс без программы — записи нет» | Б-12 | пустая программа | в `enrollmentStart` нет ветки по пустой программе: `moduleIds[0]` у `[]` даёт `undefined` |
| `course/course/course.ar.test.ts`: «курс без этапов — []» | Б-12 | `phases.map` на пустом | `map` без своей ветки; курс без этапов — `placeOf` в `course/course/course.ar.test.ts`: «первый модуль…», «средний модуль…» (`noStages`) |
| `course/course/course.ar.test.ts`: «этапы по одному модулю (как у фикстурного курса fafa…)» | Б-6 | срез `stages` | класс входа — «несколько этапов: срез программы от метки до следующей» |
| `course/course/course.ar.test.ts`: «stages() отдаёт копии: правка результата не меняет курс (DOM-17)» | не может упасть | копия `moduleIds` в `stages()` | `slice` всегда создаёт новый массив — удалить копирование нельзя, не переписав метод; копии на выходе `view()` — «view() отдаёт копии moduleIds и stages (DOM-17)» (V3) |
| `course/course/course.ar.test.ts`: «единственный модуль: и первый, и последний, соседей нет» | Б-6 | `placeOf` | `isFirst`/`isLast`/отсутствие соседей — «первый модуль…», «последний модуль…» (V2) |
| `course/course/course.ar.test.ts`: `it.each` «stage: …», строка «модуль первого этапа — index 0 и track этапа» | Б-6 | `stageOfModule`, этап с track | «один этап: stage { index 0, title, track }» |
| `course/course/course.ar.test.ts`: «предыдущий модуль берётся через границу этапов (линейный порядок, flatMap)» | Б-6 | `prevModuleId` через границу этапов | `prevModuleId` — `moduleIds[index - 1]`, этапы не читает; «средний модуль: prev и next», «несколько этапов: модуль второго этапа — index 1» |
| `course/course/course.ar.test.ts`: «одно и то же для любого статуса (вариант А С1: без Policy)» | Б-6 | `view()` не зависит от статуса | перенос значения: статус в «state-форма: поля курса…» теперь `archived` (не значение по умолчанию) — ловит константу (V4) |
| `course/course/course.ar.test.ts`: «CourseView: version обязателен, как у урока и шага» | Б-6, Б-8 | обязательность `version` | одна общая `VersionOut`; оставлено у модуля: `module/module.ar.test.ts`: «JSON Schema выхода требует version…» — см. сомнение 5 |
| `course/course/course.state.test.ts`: «принимает валидный курс» | Б-8 | приём записи | разбор — фреймворк |
| `course/course/course.state.test.ts`: «отклоняет: %s», строка «пустой заголовок» | Б-6 | `nonEmpty` | оставлены «заголовок из пробелов» (обрезка + `nonEmpty`) и «пустое описание» (поле описания) |
| `course/course/course.state.test.ts`: `PhaseVo`: «принимает метку %s» (`без track`, `с track`) | Б-8 | приём необязательного `track` | разбор — фреймворк |
| `course/course/course.state.test.ts`: `PhaseVo`: «отклоняет: %s» (`пустой заголовок`, `заголовок из пробелов`) | Б-6 | `trimmed` в `PhaseVo` | тот же `trimmed` в том же файле — «заголовок из пробелов» у `CourseState`; обрезка в `PhaseVo` — «заголовок обрезается по краям» |
| `course/course/course.state.test.ts`: «программа без этапов — валидный курс» | Б-6 | положительный путь инварианта | `first === undefined` — «пустая программа без этапов — валидный черновик» |
| `course/course/course.state.test.ts`: «один этап с первого модуля» | Б-6 | положительный путь | «несколько этапов: метки в 1-м и 3-м модулях» |
| `course/course/course.state.test.ts`: «пустая программа с этапами — отказ» | Б-6 | `phases.every(includes)` | «fromModuleId вне программы — отказ» (тот же `check`) |
| `course/course/course.state.test.ts`: «первая метка не на первом модуле — отказ», второе утверждение (`[M2, M3]`) | Б-6 | тот же `check` | первое утверждение в том же `it` (S1) |
| `course/course/course.state.test.ts`: «повтор модуля в программе — отказ», второе утверждение (`[M1, M1]` с меткой) | Б-6 | тот же `check` | первое утверждение (S3) |
| `course/lesson/lesson.ar.test.ts`: «archived — undefined» | Б-2 | статус `archived` у `viewFor(false)` | страж — `isPublished`: «%s — не опубликован» (`archived`); `W1` |
| `course/lesson/lesson.ar.test.ts`: «%s виден», строки `published`, `archived` | Б-6 | `viewFor(true)` | код по статусу не ветвится; оставлена `draft`: «черновик виден» (W1) |
| `course/lesson/lesson.ar.test.ts`: «представление — состояние урока: даты числами, version, шаги» | Б-9 | `view()` базового `Aggregate` | `view()` не переопределён — фреймворк; поля — тип `LessonView` |
| `course/lesson/lesson.ar.test.ts`: «порядок урока сохраняется; пустой урок — []» | Б-2, Б-12 | `stepIds()` | единственный потребитель — `LessonStepsDqs`: `lesson-steps.dqs.test.ts`: «порядок — по stepIds урока, не по порядку steps» (F: 8 fail); копию держит «наружу — копия…» |
| `course/lesson/lesson.ar.test.ts`: «lessonId, lessonTitle, stepIds — и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` строг к лишним ключам |
| `course/lesson/lesson.state.test.ts`: «принимает валидный урок и сохраняет поля» | Б-8 | приём | разбор — фреймворк |
| `course/lesson/lesson.state.test.ts`: «отклоняет заголовок %s», строка «пустой» | Б-6 | `nonEmpty` | строка «из пробелов» |
| `course/module/module.ar.test.ts`: «автор по authorId», «чужой uuid — не автор» | Б-2 | `isAuthoredBy` | единственный потребитель — `ModulePolicy.isModuleAuthor`: `module/module.policy.test.ts`: «автор без роли AUTHOR (MENTOR) — allowed», «ментор (роль), не автор — denied», «ментор с ролью AUTHOR, но чужой модуль — denied» (A: 6 fail) |
| `course/module/module.ar.test.ts`: «archived — undefined» | Б-2 | статус `archived` | `isPublished`: «%s — не опубликован» |
| `course/module/module.ar.test.ts`: «published — виден» | Б-6 | `viewFor(false)` для опубликованного | «published: только опубликованные проекты, черновые скрыты» (виден — иначе `view?.projects` пусто) |
| `course/module/module.ar.test.ts`: «archived виден» | Б-6 | `viewFor(true)` | `draft виден целиком` (W3) |
| `course/module/module.ar.test.ts`: «представление — состояние модуля: даты числами, version» | Б-9 | `view()` | фреймворк (как у урока) |
| `course/module/module.ar.test.ts`: «без тегов — tags не задан» | Б-12 | `summary()` — деструктуризация | ветки нет |
| `course/module/module.ar.test.ts`: «карточка: … и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` |
| `course/module/module.ar.test.ts`: `publishedOutline`: «проект published: projectId, projectTitle, lessonIds» | Б-2 | отображение полей | единственный потребитель — `ModuleSnapshotDqs`: «формат: projectId, projectTitle, lessons[…]» |
| `course/module/module.ar.test.ts`: `publishedOutline`: «порядок проектов модуля сохраняется» | Б-2 | порядок | `module-snapshot.dqs.test.ts`: «проекты — в порядке модуля» (E) |
| `course/module/module.ar.test.ts`: `publishedOutline`: «порядок lessonIds проекта сохраняется» | Б-2 | порядок | `module-snapshot.dqs.test.ts`: «уроки — в порядке lessonIds проекта…» (E2) |
| `course/module/module.ar.test.ts`: `publishedOutline`: «без опубликованных проектов — []» | Б-12 | `filter` на пустом результате | ветки нет |
| `course/module/module.state.test.ts`: «принимает поля Common + projects», «принимает пустой массив projects», «принимает модуль с опциональными полями», «принимает валидный проект», «принимает проект с пустым lessonIds», «принимает опциональные goal, result, additional» | Б-8 | приём записи и необязательных полей | разбор — фреймворк |
| `course/module/module.state.test.ts`: «отклоняет заголовок %s», строка «пустой» | Б-6 | `nonEmpty` | строка «из пробелов» |
| `course/module/module.state.test.ts`: «не имеет собственных дат (вложенная сущность)» | Б-7, Б-15 | «поля нет в результате» | состав полей — объявление `ProjectEntity` и снимок |
| `course/module/module.policy.test.ts`: `canSeeUnpublished`: «подписчик, не автор — denied», «студент (пользователь с ролью GUEST) — denied» | Б-6 | роли, которых правило не различает | правило — `isAdmin`/`isModuleAuthor`; отказ — «ментор (роль), не автор — denied» и «ментор с ролью AUTHOR, но чужой модуль — denied» (роль `AUTHOR` не даёт доступ) |
| `course/module/module.policy.test.ts`: `canReadStepBody`: «подписчик — denied», «студент (GUEST) — denied» | Б-6 | роли, которых правило не различает | «роль MENTOR вне списка школы», «организатор школы без менторства» (запись с ролью GUEST) |
| `course/step/step.ar.test.ts`: «archived — undefined» | Б-2 | статус | `isPublished` |
| `course/step/step.ar.test.ts`: «%s виден», строки `published`, `archived` | Б-6 | `viewFor(true)` | `draft` (W2) |
| `course/step/step.ar.test.ts`: «text: представление — состояние шага…», «code: код и язык», «file: метаданные файла» | Б-9 | `view()` по виду шага | фреймворк; форма вида — `StepView`/`step.state.test.ts` |
| `course/step/step.ar.test.ts`: «published: uuid, description и status — и только они», проверка `Object.keys` | Б-6 | набор ключей | `toEqual` |
| `course/step/step.ar.test.ts`: «%s с правом — summary со статусом», строка `draft` | Б-6 | перенос `status` | строка `archived` (не `published`) ловит константу (H) |
| `course/step/step.ar.test.ts`: «%s без права — undefined», строки `draft`, `archived` | Б-2 | ранний выход `summaryFor` | `lesson-steps.dqs.test.ts`: «шаги разных модулей в одном уроке — решение по модулю каждого шага» (W2): без выхода — `view.uuid` бросает |
| `course/step/step.state.test.ts`: «принимает text-шаг без опциональных content, updatedAt», «…с content», «принимает code-шаг», «принимает code-шаг без language» | Б-8 | приём | фреймворк |
| `course/step/step.state.test.ts`: «принимает file-шаг без description файла» | Б-8 | необязательное поле | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет code-шаг без code», «отклоняет file-шаг без file» | Б-8 | обязательное поле варианта | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет невалидный kind», «отклоняет запись без kind» | Б-8 | отказ `variant` | фреймворк |
| `course/step/step.state.test.ts`: «отклоняет описание %s», строка «пустое» | Б-6 | `nonEmpty` | «из пробелов» |
| `course/lesson-steps.dqs.test.ts`: «status — фактический статус шага (draft и archived при canSee=true)» | Б-2 | перенос `status` | `step.ar.test.ts`: «архивный шаг с правом — summary со статусом» (H) |
| `course/lesson-steps.dqs.test.ts`: «несколько уроков — ключ lessonId каждого» | Б-6 | цикл по урокам | «урок без видимых шагов не попадает в ответ» (обрыв цикла на первом уроке уронит его) |
| `course/lesson-steps.dqs.test.ts`: «canSee=false: черновой и archived шаги пропускаются…», «canSee=true: отдаются шаги всех статусов» | Б-6 | проводка `canSee` | «шаги разных модулей в одном уроке…» — оба значения флага (H2, H3) |
| `course/module-courses.dqs.test.ts`: «архивный курс находится» | Б-6 | `firstIncluding` без фильтра статуса | «несколько курсов с модулем: первый в порядке файла, статус не важен» (архивный первым) |
| `course/module-courses.dqs.test.ts`: «модуль вне курсов — undefined» (×2: `firstIncluding`, `firstPublishedIncluding`) | Б-12 | `find` без совпадения | ранней ветки нет |
| `course/module-courses.dqs.test.ts`: «фикстурный случай С2: общий модуль a1a1… — первым берётся fafa…», «порядок массива — часть правила: переставленные курсы дают cccc…» | Б-6 | порядок файла | «несколько курсов с модулем…» (`findLast` или сортировка роняют его) |
| `course/module-courses.dqs.test.ts`: «только неопубликованные — undefined (архивный не участвует)» | Б-6 | фильтр `isPublished` | «draft и archived пропускаются» |
| `course/module-courses.dqs.test.ts`: «фикстурный случай С2: a1a1… — опубликованный fafa… идёт раньше cccc…», «…fafa… в архиве — правила расходятся» | Б-6 | выбор курса; следствия через `placeOf`/`startModuleId` | «несколько опубликованных…»; следствие для старта — «фикстурный порядок fafa…/cccc…: a1a1… не стартовый в fafa…»; расхождение правил — «draft и archived пропускаются» + «несколько курсов с модулем…» |
| `course/module-courses.dqs.test.ts`: «обратный порядок cccc…/fafa…» | Б-6 | порядок | «фикстурный порядок…» (`findLast` роняет его) |
| `course/module-prerequisite.dqs.test.ts`: «курса с этим модулем нет — допущен», утверждение с `[]` | Б-6 | ветка `course === undefined` | утверждение «курс без модуля» в том же `it` |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий пройден, прочие пройденные модули не мешают» | Б-6 | `includes` | «предыдущий модуль пройден — допущен» (I) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий ищется через границу этапов», «курс без этапов обрабатывается по линейному порядку» | Б-6, Б-2 | `placeOf().prevModuleId` | `prevModuleId` — вопрос Ar, этапы не читает; «предыдущий модуль пройден — допущен» |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий не пройден — название модуля по его uuid» (строка `it.each`) | Б-6 | название предыдущего | строка «название берётся у записи именно предыдущего модуля» |
| `course/module-prerequisite.dqs.test.ts`: «пройден другой модуль, но не предыдущий — отказ» | Б-6 | `passed.includes(prev)` | «пройден сам модуль, а не предыдущий — отказ» и «предыдущий не пройден…» (I) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий через границу этапов не пройден — отказ» | Б-6 | то же | то же |
| `course/module-prerequisite.dqs.test.ts`: «курсы без модуля пропускаются» | Б-2 | `firstIncluding` пропускает чужие | `module-courses.dqs.test.ts`: «единственный курс с модулем» (курс с чужим модулем первым) |
| `course/module-snapshot.dqs.test.ts`: «исключает archived-проект», «урок черновика-проекта не попадает, даже если опубликован» | Б-2 | фильтр проектов | вызов фильтра — `module-snapshot.dqs.test.ts`: «проект draft не попадает в снимок»; сам фильтр (draft и archived) — `module/module.ar.test.ts`: «только опубликованные проекты: draft и archived исключены» (D) |
| `course/module-snapshot.dqs.test.ts`: «исключает archived-урок опубликованного проекта» | Б-2 | статус `archived` у урока | «draft-урок опубликованного проекта пропускается…» (W4); статус — `isPublished` |
| `course/module-snapshot.dqs.test.ts`: «результат проходит ContentSnapshotVo» | Б-8 | схема снимка | форма — «формат: projectId, projectTitle, lessons[…]» (`toEqual`) и тип `ContentSnapshot` |
| `course/module-snapshot.dqs.test.ts`: «опубликованный проект без уроков остаётся с пустым lessons» | Б-12 | пустой `lessons` | «проект, где все уроки не опубликованы, остаётся с пустым lessons» |
| `course/module-snapshot.dqs.test.ts`: «stepIds урока — в порядке урока, без перестановки» | Б-6 | порядок шагов | «draft и archived шаги не попадают в stepIds урока, порядок оставшихся сохраняется» |
| `course/module-snapshot.dqs.test.ts`: «урок в двух проектах входит в оба» | Б-6 | кэш `outlines` | «урок в двух проектах: шаги отфильтрованы в обоих, пропуск перечислен один раз» |

**user**

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `user/user/user.ar.test.ts`: «непустой nick сохраняется» | Б-6 | `create` пишет `nick` | «name и nick обрезаются: снимок равен разбору состояния» (`nick: 'anna'` в снимке) |
| `user/user/user.ar.test.ts`: «hasRole: роль есть — true», «hasRole: нет роли — false» | Б-2 | `hasRole` | потребители: `isAdmin` (policy), `isAuthor` (`module.policy`), `addRole`/`removeRole` — «роль уже есть — ok без изменений», «роли нет — ok без изменений»; инверсия — `user.policy.test.ts` и `module/module.policy.test.ts` (B, B2) |
| `user/user/user.ar.test.ts`: «isAdmin: ADMIN среди нескольких ролей — true; без ADMIN — false» | Б-2 | `isAdmin` | `user/user.policy.test.ts`: «админ — allowed», «админ среди других ролей — allowed», «не админ — denied правилом canManageRoles»; `module.policy.test.ts` (B: 4 fail + 4 fail) |
| `user/user/user.marks.test.ts` (файл удалён): «state: name», «state: telegramId», «state: nick», «state: timeZone», «registerGuest: вход telegramId/name/nick», «listUsers: вход name/telegramId», «getTelegramAddresses: выход addresses[].telegramId», «ошибка TELEGRAM_ID_TAKEN: payload telegramId», «ошибка NOT_FOUND: payload без меток» | Б-15 | «поле не помечено `F.sensitive`» | некролог: открытость — умолчание (D-124 `dmg-core`), утверждения об отсутствии метки; положительных (с меткой) в файле нет — «Дыры снимка» нет |
| `user/user/user.community.ar.test.ts`: «ключ school допустим», «ключ %j вне списка — отсечён схемой» (`''`, `'other'`, `'SUBSCRIBER'`, `'School'`) | Б-8 | `picklist` | разбор — фреймворк |
| `user/user/user.community.ar.test.ts`: «повтор — ok без изменений», «прочие роли сохраняются, SUBSCRIBER добавляется последним» | Б-6 | идемпотентность и порядок `addRole` | `user.ar.test.ts`: «роль уже есть — ok без изменений», «добавляет роль…»; `joinCommunity` — делегирование с `COMMUNITY_ROLES` («school: гость получает SUBSCRIBER…») |
| `user/user/user.community.ar.test.ts`: «единственная роль SUBSCRIBER снята — остаётся GUEST», «SUBSCRIBER нет — ok без изменений», «вход, выход, вход — роль одна, version растёт на каждую смену» | Б-6 | `removeRole` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (U2), «роли нет — ok без изменений» |
| `user/user/user.policy.test.ts`: «админ среди других ролей — allowed» у `canRegisterGuest` | Б-6 | `isAdmin` | та же функция, один `it` — у `canManageRoles` |
| `user/user/user.policy.test.ts`: «роль %s — denied с прежним текстом», строки `GUEST`, `SUBSCRIBER`, `AUTHOR` (у обоих правил) | Б-6 | роли, которые правило не различает | оставлена `MENTOR`; код правила — единственная ветка «не админ» |
| `user/user/user.school-roles.test.ts`: «обе роли — оба вопроса true» | Б-6 | `includes` по двум ролям | «restore с ролью MENTOR…», «restore с ролью ORGANIZER…» |
| `user/user/user.school-roles.test.ts`: «мутация роли записи не трогает выжимку школы» | не может упасть | `addRole` не сбрасывает `rolesInSchool` | `change` меняет state, `readonly rolesInSchool` не читает; удалить копирование нельзя, не переписав класс |
| `user/user/user.state.test.ts`: «принимает все роли платформы: список ролей — часть контракта» | Б-8 | значения `picklist` ролей | список — объявление (`UserRoleName`), виден в снимке `docs/state` |
| `user/user/user.state.test.ts`: «отклоняет: неизвестная роль» (`OWNER`) | Б-8 | отказ `picklist` | фреймворк; прежняя форма (`STUDENT`) оставлена |
| `user/user/user.state.test.ts`: «запись со STUDENT отклоняется», второе утверждение (`['GUEST','STUDENT']`) | Б-6 | тот же `picklist` | первое утверждение |
| `user/user/user.state.test.ts`: «без timeZone запись принимается, поле не задано», «старая запись без timeZone через UserArDef.state — ключа timeZone нет» | Б-8, Б-15 | необязательное поле; «поля нет в результате» (T-DEBT-15: оба разбирали один `parse(record)`) | разбор — фреймворк |
| `user/user/user.state.test.ts`: «с timeZone Europe/Berlin принимается» | Б-8 | приём поля | поле `timeZone` видно в `docs/state/open-school/user/getUser.md`; логика зоны — `kernel/src/time-zone.test.ts` |
| `index.test.ts`: «вход пакета отдаёт AppDef школы» | Б-7 | `index.ts` реэкспортирует `OpenSchoolAppDef` | импорт `@u7-scl/domain` потребителями держит `tsc`; сам Def — `tsc` и снимок `docs/state` (`open-school.app.test.ts` снят массовым проходом) |

**dossier**: удалены `dossier/categories.test.ts`: «валидная связь категория↔подкатегория проходит», `dossier/scores.test.ts`: «валидный балл проходит» — Б-8, приём полей (фреймворк); оставлены инвариант связи и пороги `score` (T-DEBT-13).

**kernel** (пути — от `platform/kernel/src/`)

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `time-zone.test.ts`: «принимает «%s»», строки `Asia/Oral`, `Europe/Berlin`, `UTC`, `Etc/GMT-5` | Б-8 | приём имён | разбор — `Intl`; сквозной успех — «TimeZoneVo приводит регистр к базе IANA» (при `check` «всегда false» падает: T2); отказы — «отклоняет «Mars/Base»» (T2), «отклоняет «+05:00»» (T1) |
| `time-zone.test.ts`: «отклоняет «»» (пустая строка) | Б-6 | `regex(/^[A-Za-z]/)` | та же ветка, что «+05:00» (T1) |
| `local-zone.test.ts`: «10:00Z показывается как 15:00» | Б-6 | `formatTime` | «05:00Z ↔ 10:00 местного (вывод)» |
| `local-zone.test.ts`: «22:30Z — следующие сутки, 03:30» | Б-6 | переход суток | «граница суток: 18:59Z — 23:59, 19:00Z — уже следующий день» (J) |
| `local-zone.test.ts`: «граница суток: 23:59 местного → 18:59Z» | Б-6 | `parseLocal` | «10:00 местного ↔ 05:00Z (ввод)» |
| `local-zone.test.ts`: «граница года: 2026-12-31T20:00Z → 01.01.2027, 01:00» | Б-6 | `formatDate`/`formatTime` | своего кода на границе года нет — `Intl`; «formatDate/formatTime дополняют нулями» |
| `local-zone.test.ts`: «високосный день 2028-02-29 принимается» | Б-6 | `parseLocal` | «дата без времени — полночь местного» (класс «валидная дата»); отказ переполнения — «невалидный ввод «2026-02-31»» (K6) |
| `local-zone.test.ts`: «невалидный ввод …» — 11 из 15 строк: `2027-02-29`, `2026-13-01`, `2026-00-10`, `2026-09-00`, `2026-09-01T14:60`, `2026-09-01T14:00:30`, `2026-09-01T14:00:00.000Z`, `2026-09-01 14:00`, `2026-9-1`, `завтра`, `` | Б-6 | отказ regex и обратного форматирования | оставлены `2026-02-31` и `2026-09-01T25:00` (обратное форматирование, K6), `2026-09-01T14:00Z` (якорь `$`, K5), ` 2026-09-01` (якорь `^`, K4); `2026-9-1` не ловит мутацию `\d{1,2}` — обратное форматирование отсекает его само |
| `local-zone.test.ts`: «parseLocal ∘ formatInput — тождество» | Б-6 | обратимость | пара «10:00 местного ↔ 05:00Z (ввод)» / «(вывод)» |
| `local-zone.test.ts`: «America/Sao_Paulo (UTC-3…): 10:00 местного ↔ 13:00Z» | Б-6 | отрицательное смещение в `parseLocal`/`formatInput` | знак смещения в арифметике общий с Asia/Oral; подпись — «отрицательное смещение — ASCII-минус» |
| `local-zone.test.ts`: «Etc/GMT-5 форматирует так же, как Asia/Oral» | ICU | поведение `Intl` для зоны с обратным знаком | своей логики нет; подпись знака — «Asia/Kolkata → UTC+5:30», «отрицательное смещение — ASCII-минус» |
| `local-zone.test.ts`: `America/New_York`: «неоднозначное 01:30 — ранний момент (EDT, UTC-4)» | Б-6 (T-DEBT-15) | `Math.min` на неоднозначном | `local-zone.test.ts`: «неоднозначное местное время (перевод назад) — ранний момент, ещё UTC+2» (K2) |
| `local-zone.test.ts`: «UTC → UTC» | Б-6 (T-DEBT-15) | ветка `offset === 0` | «UTC: местное равно UTC» (`formatTime` → «(UTC)») (K) |
| `local-zone.test.ts`: «name — имя IANA» | Б-6 | `name` | «name — выход схемы: регистр как в базе IANA» |

### Ф4 · stream/student (Sonnet): 488 → 267

Пути — от `platform/domain/src/stream/student/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-stream-student.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `student.ar.test.ts`: «бездействие отсчитывается от одобрения, а не от подачи: inactiveDays(approve + 5 дней) = 5…» | Б-1 | `approve` ставит `activeSince`, `inactiveDays` считает от него | `activeSince = at` — «requested → active: один выданный шаг…» (L); счёт от `activeSince` — «activeSince без шагов — отсчёт от activeSince, а не от enrolledAt» |
| `student.ar.test.ts`: «причина ставится только при отклонении: у заявки и одобренной записи declineReason нет» | Б-15 / Б-10 | «поля нет»; половина — фикстура | не может упасть: `approve` не знает `declineReason`; успех `decline` — «requested → declined, шагов нет, activeSince не ставится» |
| `student.ar.test.ts`: «из %s — STUDENT_REQUEST_NOT_PENDING…» у `approve`, строки `enrolled`, `abandoned`, `advanced`, `not_advanced`, `unfinished`, `declined` | Б-21 | `rejects` перехода `approve` | Def и снимок; метод в обход перехода — «из active — STUDENT_REQUEST_NOT_PENDING…» (мутация Y для `drop` — тот же класс) |
| то же у `decline`, строки `enrolled`, `abandoned`, `advanced`, `not_advanced`, `unfinished`, `declined` | Б-21 | `rejects` перехода `decline` | «из active — STUDENT_REQUEST_NOT_PENDING…» у `decline` |
| `describe` «StudentAr — заявка и отклонённая не учатся»: «%s: activate — STUDENT_NOT_ENROLLED» (`requested`, `declined`) | Б-21 | `rejects` `activate` | `activate`: «из active — STUDENT_NOT_ENROLLED, состояние не меняется» |
| там же: «%s: drop и markAbandoned — STUDENT_NOT_STUDYING, события нет» | Б-21 | `rejects` `drop`/`abandon` | `drop`: «из advanced — STUDENT_NOT_STUDYING, события нет»; `markAbandoned`: «из unfinished — STUDENT_NOT_STUDYING, события нет» (Y) |
| там же: «%s: complete(%s) — STUDENT_NOT_COMPLETABLE» (6 пар) | Б-21 | `rejects` трёх переходов исхода | «из abandoned — STUDENT_NOT_COMPLETABLE, событий нет, статус прежний» |
| там же: «%s: startSession и completeStep — STUDENT_STUDY_CLOSED» | Б-21 / Б-1 | самописный страж `!isInProgress()` | у каждого метода одна проводка: `completeStep` — «запись abandoned не живая — STUDENT_STUDY_CLOSED…» (M), `startSession` — «startSession — STUDENT_STUDY_CLOSED…» в «занятие в закрытой записи» (M2); статусы стража — таблица «вопросы» (`inProgress`) |
| там же: «%s: needsInactivityNotice — false через любое число дней» | Б-1 | страж `isInProgress` в `dueNotices` | «студент не учится (abandoned) — уведомлений не требует» |
| `describe` «StudentAr.activate»: «из %s — STUDENT_NOT_ENROLLED», строки `abandoned`, `advanced`, `not_advanced`, `unfinished` | Б-21 | `rejects` `activate` | оставлена строка `active` — «из active — STUDENT_NOT_ENROLLED…» |
| `drop`: «из %s → abandoned { self, voluntary }», строка `enrolled` | Б-21 (`from`) | успех из второго статуса `from` | колбэк `drop` статус не читает; «из active → abandoned { self, voluntary }, событие abandoned» |
| `drop`: «из %s — STUDENT_NOT_STUDYING», строки `abandoned`, `not_advanced`, `unfinished` | Б-21 | `rejects` `drop` | «из advanced — STUDENT_NOT_STUDYING, события нет» (Y) |
| `markAbandoned`: «из %s, причина %s → abandoned», строки `(active, inactivity)`, `(enrolled, by_mentor)` | Б-6 | статус не читается, причина переносится | оставлены `(enrolled, inactivity)` и `(active, by_mentor)` — каждая причина по разу, константа в `cause` падает (B) |
| `markAbandoned`: «из %s — STUDENT_NOT_STUDYING», строки `abandoned`, `advanced`, `not_advanced` | Б-21 | `rejects` `abandon` | «из unfinished — STUDENT_NOT_STUDYING, события нет» |
| `reinstate`: «из abandoned (%s, %s) → active…», строки `(self, voluntary)`, `(mentor, by_mentor)` | Б-6 | `delete draft.abandonDetails` не читает причину | одна строка; без `delete` падает «из abandoned → active: причина ухода снята…» (Z12) |
| `reinstate`: «возвращённая запись снова в процессе: isInProgress, не терминальна» | Б-1 | статус `active` → вопросы | статус — «из abandoned → active…»; вопросы — таблица «вопросы» (`active`: inProgress, terminal) |
| `reinstate`: «записей шагов нет совсем — выдан шаг возобновления» | Б-6 | ветка `!hasIssued` | та же ветка и `push` — «шага возобновления нет в steps — выдан в at и стал текущим…» (прежние записи на месте — доп. проверка) |
| `reinstate`: «закрытые занятия не тронуты» | Б-1 | ветка `open === undefined` в `closeOnRecordEnd` | таблица `closeOnRecordEnd` — «закрытые занятия не трогает» в describe «исход записи закрывает открытое занятие» (D) |
| `reinstate`: «из %s — STUDENT_NOT_ABANDONED…», строки `enrolled`, `advanced`, `not_advanced`, `unfinished`, `requested`, `declined` | Б-21 | `rejects` `reinstate` | «из active — STUDENT_NOT_ABANDONED…» |
| `reinstate`: «повторный возврат — STUDENT_NOT_ABANDONED» | Б-21 | отказ из `active` — та же строка Def | «из active — STUDENT_NOT_ABANDONED…» |
| `reinstate › бездействие от возврата`: «inactiveDays(at + 5 дней) = 5…» | Б-1 | счёт от `activeSince` | `activeSince = at` — «из abandoned → active…»; счёт — «activeSince без шагов — отсчёт от activeSince…» |
| `reinstate › бездействие от возврата`: «needsInactivityNotice: в день возврата и на 4-й день — false, на 5-й — true» | Б-1 | порог 5 дней от `idleSince` | порог — «порог 5 дней: в 4 дня 23 ч уведомлять нечего, в 5 дней — пора»; точка отсчёта — `idleSince`, `inactiveDays` |
| `reinstate › idleSince`: «ни шагов, ни activeSince — undefined» | Б-1 | `idleSince() === undefined` | та же ветка `return activeSince` у «только activeSince — он»; `undefined` → `enrolledAt` — «без шагов и activeSince — от зачисления (прежнее поведение)» |
| `reinstate › повторный уход и возврат`: «markAbandoned снова ставит abandonDetails…» | Б-1 | цепочка из двух проверенных переходов | `markAbandoned` — таблица `markAbandoned`; `reinstate` — «из abandoned → active…» |
| `complete`: «смена исхода %s → %s», строки `advanced→unfinished`, `not_advanced→advanced`, `unfinished→not_advanced` | Б-6 | перенос `from`/`to` в событие | оставлены `advanced→not_advanced`, `not_advanced→unfinished`, `unfinished→advanced`: каждое значение и прежним, и новым (A) |
| `complete`: «смена исхода %s при выборе %s → %s», строка `(not_advanced, wants_repeat, advanced)` | Б-6 | `chosen !== 'undecided'` | остались `wants_next` и `wants_repeat` |
| `complete`: «повтор того же исхода %s», строки `advanced`, `unfinished` | Б-6 | ранний выход `outcome === status` | строка `not_advanced` |
| `complete`: «из %s с исходом %s — STUDENT_NOT_COMPLETABLE», 5 строк из 6 (`enrolled`×3, `abandoned`×2) | Б-21 | `rejects` трёх переходов | «из abandoned — STUDENT_NOT_COMPLETABLE, событий нет, статус прежний» |
| `moduleSign`: «исход %s — знак %s», строки `advanced`, `unfinished` | Б-1 | `OUTCOME_SIGNS` | вся карта знаков — «исход %s: завершён, терминален, выпускник с основанием, знак %s, passed %j» (3 строки; проверяет `outcomeSigns`); `moduleSign` — строка `not_advanced` и `stream-progress.dqs.test.ts` «итог поставлен — passed, а не awaiting_outcome…», «счётчики: «ждёт итога»…» (мутация знака, ревью Ф4) |
| `moduleSign`: «без исхода модуля (%s)», строки `enrolled`, `abandoned` | Б-6 | `find` не нашёл | строка `active` |
| `completeStep`: «невыданный шаг неживой записи — STUDENT_STUDY_CLOSED…» | Б-1 | порядок «живость → занятие → шаг» | живость раньше занятия — «запись abandoned не живая…» (M); живость раньше повтора — «живость проверяется раньше повтора…» |
| `completeStep`: «запись %s не живая — STUDENT_STUDY_CLOSED», строки `advanced`, `not_advanced`, `unfinished` | Б-21 / Б-1 | таблица статусов самописного стража | статусы — «вопросы» (`inProgress`); строка `abandoned` (M) |
| `completeStep — занятие`: `error.kind` | Def | — | «Переписанные» |
| `вопросы`: `isRequested` на семи статусах | Б-1 | `outcomeCategory() === 'requested'` | остались `requested` и `declined`; остальные статусы — таблица `outcomeCategory` («вопросы») |
| `вопросы`: `isMember` на пяти статусах | Б-11 | перечень повторяет `MEMBER_STATUSES` | остался `abandoned` (участник вне «живых»); не-участники — «requested/declined… не участник» |
| `вопросы`: «исход %s: «повторить» и «не решил» разрешены, «дальше» — по таблице исходов» (3 строки) | Б-1 | цепочка `choosePreference` + `wantsToContinue` | `NEXT_NOT_ALLOWED` — «not_advanced + wants_next — STUDENT_NEXT_NOT_ALLOWED…» (U); успех и значения — «advanced: выбор … → …»; `wantsToContinue` — «wantsToContinue: %s, выбор %s» (F) |
| `вопросы`: проверка `StudentArDef.statuses[status].label` в двух таблицах | Б-11 | подписи статусов | литерал Def против литерала; подписи в снимке `student.md` |
| `neverStarted`: `restore('advanced').neverStarted() === false` | Б-6 | ветка `category !== 'abandoned'` | та же ветка — `restore('active')` в том же `it` |
| `основания группы`: `isGraduate: %s`, 5 строк | Б-1 | `outcomeCategory() === 'completed'` | `completed` — таблица исходов (`isGraduate true`); не-завершённые — в таблицу «вопросы» добавлено `isGraduate false` для `enrolled`/`active`/`abandoned` (G), `requested`/`declined` — там же |
| `wantsToContinue: %s, выбор %s`, строки `not_advanced` (2) | Б-6 | статус не читается (через `holdsAlumniBasis`) | строки `advanced` |
| `wantsToContinue: %s без completionDetails (legacy)`, строка `not_advanced` | Б-6 | `?.` на поле | строка `advanced` |
| `wantsToContinue: %s не завершена…`, строки `enrolled`, `active` | Б-6 | ветка `holdsAlumniBasis` | строка `abandoned` |
| `wantsToContinue: %s, выбор %s, решение %s`, 3 строки из 5 (`wants_repeat`, `not_advanced`) | Б-6 | статус и выбор не различаются | остались `removed → false`, `kept → true` |
| `graduatedAt: %s — completedAt записи`, строка `advanced` | Б-6 | статус читает только `isGraduate` | строка `not_advanced` |
| `запись с completedAt: запись не трогает момент выпуска` (`keepInGroup`) | Б-1 | `changeRecord` не перезаписывает `completedAt` | «выбор «что дальше» не трогает completedAt и решение организатора» (I) и таблица «старая запись: %s не сдвигает graduatedAt…» (I) |
| `reviewAnchor: %s основания не держит`, строки «запись учится», «запись ушла» | Б-1 | `holdsAlumniBasis` | таблица `holdsAlumniBasis`; оставлена «убранная запись» |
| `keepInGroup`: «%s с основанием: kept…», строка `not_advanced` | Б-6 | статус не читается | строка `advanced` |
| `keepInGroup`: «unchanged», строка `active, не завершена` | Б-6 | та же ветка `!holdsAlumniBasis` | строка «убрана — окончательно» (Z5) |
| `removeFromGroup`: «%s с основанием: removed…», строка `not_advanced` | Б-6 | статус не читается | строка `advanced` |
| `removeFromGroup`: «без основания (учится): unchanged…» | Б-6 | та же ветка `!holdsAlumniBasis` | «повтор «убрать» — unchanged…» (Z6) |
| `choosePreference`: «из %s — STUDENT_NOT_COMPLETED…», строки `enrolled`, `active` | Б-6 | ветка `!isGraduate` | строка `abandoned`; порядок со `STUDENT_NEXT_NOT_ALLOWED` — «у незавершённой записи «дальше» — тоже STUDENT_NOT_COMPLETED…» (U2) |
| `choosePreference`: «not_advanced + wants_next отказывает и при уже выбранном «повторить»: прежний выбор не затёрт» | Б-1 | отказ не пишет | «not_advanced + wants_next — STUDENT_NEXT_NOT_ALLOWED…» (проверяет `snapshot` целиком) |
| `choosePreference`: «%s: выбор %s → %j — changed…», 3 строки из 6 | Б-6 | перенос `to` | остались `→ wants_next`, `→ wants_repeat`, `→ undecided` — все три значения |
| `choosePreference`: «%s: то же значение %s — unchanged», 4 строки из 5 | Б-6 | `current === preference` | одна строка `(advanced, wants_next)` |
| `choosePreference`: «%s без completionDetails (legacy)», строка `not_advanced` | Б-6 | `?? 'undecided'` | строка `advanced` |
| `choosePreference`: «после выбора %s → %j вопрос wantsToContinue() отражает новое значение» (3 строки) | Б-1 | цепочка записи и вопроса | запись — «advanced: выбор … → …» (`toMatchObject` с `completionDetails`); вопрос — «wantsToContinue: %s, выбор %s» |
| `view`: «%s: view().outcome — категория %s без признаков…» (`requested`, `declined`) | Б-1 | `outcome` для заявки | обвязка `outcome` — «state без notices плюс ответы вопросов…»; значения — таблица `outcomeCategory` |
| `бездействие`: «дрожание расписания: 5 дней минус секунды после минуты не теряет повтор» | Б-6 | `Math.floor` по дням | «повтор «через 2 дня»: через день — пусто, через два — снова» (тот же ровно двухсуточный интервал) |
| `бездействие`: «студент в статусе %s уведомлений не требует», строки `advanced`, `not_advanced` | Б-6 | страж `isInProgress` | строка `abandoned` |
| `бездействие › ждёт итога`: `it.each([5, 7])` строка `5` | Б-6 | `!awaitsOutcome` общий для обоих порогов | строка `7` (при 7 без стража сработали бы оба уведомления) |
| `creditStep`: «повторный зачёт помеченного шага — already_credited…» | Б-6 | `hasCompleted` | «запись completed — already_credited, version и updatedAt не растут» |
| `creditStep`: «обновляет version и updatedAt при зачёте» | слит | `change` | слит в «записи нет — добавляет completed с пометкой content_sync» (`toMatchObject({ version: 1, updatedAt })`) |
| `creditStep`: «hasCompleted видит зачтённый шаг» | Б-2 | вопрос `hasCompleted` | инверсию ловит «запись completed — already_credited…»; «шаг, зачтённый синхронизацией, — завершён» — потребители DCS: `step-completion.dcs.test.ts` «B зачтён синхронизацией: отметка A — текущий C…», «все дальнейшие шаги зачтены — уровень stream»; `stream-content-sync.dcs.test.ts` «повтор после частичного зачёта…» (мутация «`&& completionSource === undefined`», ревью Ф4; у вопроса 5 вызовов в DCS, а не один потребитель) |
| `помеченные записи`: «lastActivityAt: только помеченные записи — undefined» | Б-6 | `ownSteps()` | «lastActivityAt игнорирует запись с completionSource» — те же мутации (Z2) |
| `помеченные записи`: «neverStarted: помеченный + настоящее завершение — false» | Б-1 | `some(completed)` | «neverStarted: только выбывший без завершённого шага» (строка с завершённым шагом → false); фильтр `ownSteps` — «neverStarted: выбывший с единственным помеченным завершением — true» (Z) |
| `помеченные записи`: «view.steps сохраняет completionSource» | Б-11 | spread состояния | не может упасть: `view` копирует `state` целиком (`structuredClone` + rest) |
| `noteLeftGroup`: строка `active` | Б-6 | статус не читается | строка `enrolled` |
| `startSession`: «открытое занятие не больше одного при любой последовательности действий» | Б-1 | инвариант цепочки | каждый метод проверен отдельно: «при открытом с истёкшим таймером: старое закрыто timeout…», «сразу после автозакрытия: то же занятие снова открыто…», `endSession`, `continueSession` |
| `endSession`: «%s — STUDENT_SESSION_NOT_OPEN», строки «последнее занятие закрыто», «занятий нет» | Б-6 | исходы `live()` | таблица исходов — «completeStep — занятие» (3 строки); здесь строка «занятие открыто, но таймер истёк» |
| `continueSession`: те же, строки «закрыто», «таймер истёк» | Б-6 | то же | строка «занятий нет» |
| `tickSession`: «без действий %i мин…», строки `(55, 1)`, `(45, 1)` | Б-6 | перенос и фильтр `remindersSent` | `(55, 0)` — пропущенное раннее не догоняется, `(58, 2)` — отправленное не повторяется; «таймер 60 минут: …» — рабочая последовательность (T) |
| `tickSession`: «без действий 130 мин при пропуске порогов — только закрытие…» | Б-6 | закрытие по таймеру раньше напоминаний | «таймер 60 минут…» — шаг `tick(60)` и тот же приоритет |
| `tickSession`: «занятий нет (старая запись) — тика не нужно» | Б-1 | `hasOpenSession()` | «занятие закрыто — тика не нужно…»; `?? []` — «старая запись без studySessions читается: session = {}…» |
| `returnSession`: «занятие закрыто не таймером (%s)», строки `self`, `program_end`, `reconstructed` | Б-6 | `closedBy !== 'timeout'` | строка `record_closed` (V) |
| `исход записи закрывает открытое занятие`: `complete(unfinished)` | Б-6 | `closeOnRecordEnd` из `complete` | `complete(advanced)` |
| `view — блок session`: «новое занятие открыто, прежнее закрыто (%s)», строка `self` | Б-6 | `returnableUntil(last())` у открытого | строка `timeout` |
| `view — блок session`: «число шагов занятия — свои шаги внутри отрезка…» | Б-1 | `summary().steps` | «закрывает занятие самим студентом: итог со шагами внутри занятия…» (R) |
| `viewAt`: «срок не истёк: returnableUntil…» | Б-6 | `canReturn` | «граница срока включительно…», «срок истёк…» (Z4) |
| `viewAt`: «окно закрыто или нет — остальной вид записи тот же, что у view()» | не может упасть | `viewAt` и `view` — один `stateView` | `stateView(at)` общий; различие — только блок `session` (тесты выше) |
| `inactiveDays`: «activeSince позже последнего шага…», «activeSince раньше последнего шага…» | Б-1 | `Math.max` в `idleSince` | `idleSince`: «шаг позднее activeSince — момент шага», «activeSince позднее шага — activeSince» (H) |
| `creditStep — занятие`: «занятия не требует и не создаёт» | Б-6 | тот же ввод, что у «записи нет — добавляет…» | «записи нет — добавляет completed…»; не создаёт занятия — не может упасть без явного кода |
| `studyTimeOf`: «ожидание старта потока…» | Б-6 | `Math.max(from, start)` | «шаг выдан до начала занятия — считается только часть внутри занятия» |
| `studyTimeOf`: «возвращённое занятие — время целиком…» | Б-6 | `returned` кодом не читается | «шаг внутри занятия — completedAt − issuedAt в миллисекундах» |
| `studyTimeOf`: «completedAt в перерыве между занятиями — не учитывается» | Б-6 | ветка `inside` | «границы занятия включительно…» (третья проверка — за концом) |
| `sessionStats`: «занятий нет — { count: 0, unclosedPercent: null }» | Б-12 | `null` при пустой базе | «восстановленные…» (третья проверка), «идущее открытое — вне базы…» — та же ветка `closed.length === 0` |
| `sessionStats`: «закрыто «%s» — доля незакрытых %s», строки `program_end`, `record_closed` | Б-6 | `closedBy === 'timeout'` | строки `timeout` (100) и `self` (0) |
| `student.state.test.ts`: «статус %s допустим» (8 строк), «неизвестный статус — отказ» | Б-8 | `picklist` статусов | тип и снимок `student.md` |
| `student.state.test.ts`: «abandonDetails.who / .cause вне списка», «nextPreference вне списка», «статус шага вне списка», «kind уведомления вне списка» | Б-8 | `picklist` | разбор — фреймворк |
| `student.state.test.ts`: «запись без activeSince читается: поля в результате нет», «запись без studySessions читается: поля в результате нет» | Б-15 | «поля нет» | необязательность — Def; хранимые записи — набор контракта `student.json-repo` (Ф3, якоря `student.state.test.ts`) |
| `student.state.test.ts`: «activeSince читается и сохраняется при разборе», «activeSince не момент — отказ» | Б-8 | `F.timestamp`, необязательное поле | разбор — фреймворк |
| `student.policy.test.ts`: «владелец записи с ролью %s», строка `GUEST` | Б-6 | `isSelf` роль не читает | остался один `allowed` (`GUEST`) |
| `student.policy.test.ts`: «%s — denied» у `isSelf`, строки «другой студент», «админ» | Б-6 | `isOwnedBy` | остался «не владелец (даже ментор потока) — denied» |
| `student.policy.test.ts`: «отказ называет шаг, занятие и выход…» | Б-11 | `denyMessage` литералом | текст — объявление правила, правило его не формирует |
| `student.policy.test.ts`: «отказ называет решение по заявке» | Б-11 | то же | то же |
| `canComplete`/`canMarkAbandoned`: «ментор потока, студент в статусе %s — allowed» (4 строки на правило) | Б-6 | статус записи правилом не читается | строка «ментор потока — allowed» |
| то же: «сам студент — denied», «пользователь с ролью GUEST — denied» | Б-6 | `isStreamMentor` по `uuid` | «ментор чужого потока — denied» (O2, O3 — см. таблицу) |
| `canReinstate`: «ментор потока, студент в статусе %s — allowed» (4), «админ, он же ментор потока — allowed» | Б-6 | статус и роль не читаются | «ментор потока — allowed» |
| `canReinstate`: «ментор чужого потока / сам студент / GUEST — denied» | Б-6 | `isStreamMentor` | «админ, не ментор потока — denied» (O1) |
| `canDecideRequest`: те же пять строк (ментор, админ-ментор, три отказа) | Б-6 | то же | `describe.each` `canReinstate` / `canDecideRequest` (две строки на правило) |
| `student.rules.test.ts`: `streamOpen`: «поток в статусе enrollment/active — ok» (строка `active`), «completed/archived — STUDENT_ENROLLMENT_CLOSED» (строка `archived`) | Б-21 (через `isInProgress`) | статусы потока | правило перечисляет их не само: `stream.ar.can.test.ts`; остались `enrollment` (N1) и `completed`. Позже в Ф4: строка `active` возвращена — «поток идёт (active) — ok» (`student.rules.test.ts`, держит `isRunning`), `stream.ar.can.test.ts` удалён (строки ниже) |
| `streamRunning`: «поток в статусе completed/archived — STUDENT_RETURN_CLOSED» | Б-21 | то же | остался `enrollment` — отличает от `streamOpen` (N2) |
| `notStreamMentor`: вторая проверка `OTHER_MENTOR` в «записывается не ментор потока» | Б-6 | `isMentoredBy(userId)` | первая проверка — `USER` |
| `notLeftThisStream`: «записей нет — ok» | Б-12 | `some` по пустому, раннего выхода нет | «запись advanced в этом потоке — ok…» |
| `notLeftThisStream`: «выбывший из этого потока — STUDENT_LEFT_THIS_STREAM (conflict)» (с `abandonDetails`) | Б-6 | правило `abandonDetails` не читает | слит в «выбывший из этого потока (в том числе старая запись без abandonDetails)» — вариант без деталей строже |
| `notLeftThisStream`: «запись %s … ok», строки `declined`, `requested`, `unfinished` | Б-21 | `outcomeCategory() === 'abandoned'` | `outcomeCategory` — таблица «вопросы»; строка `advanced` (N3) |
| `notFinishedThisStream`: «записей нет — ok» | Б-12 | то же | «запись abandoned в этом потоке — ok» |
| `notFinishedThisStream`: «запись %s … STUDENT_FINISHED_THIS_STREAM», строки `advanced`, `not_advanced` | Б-21 | `outcomeCategory() === 'completed'` | строка `unfinished` (N3b) |
| `notFinishedThisStream`: «запись %s … ok (блокирует только исход)», строки `declined`, `requested`, `enrolled`, `active` | Б-21 | то же | строка `abandoned` |
| `noPendingRequest`: «записей нет — ok» | Б-12 | то же | «заявка в другом потоке — ok» |
| `notStudyingThisStream`: «записей нет — ok» | Б-12 | то же | «живая запись в другом потоке — ok…» |
| `notStudyingThisStream`: «живая запись %s в другом потоке — ok», строка `enrolled` | Б-6 | `belongsToStream` | строка `active` (N4) |
| `notStudyingThisStream`: «живая запись %s в этом потоке…», строка `enrolled` | Б-21 | `isInProgress()` | `isInProgress` — таблица «вопросы»; строка `active` |
| `notStudyingThisStream`: «запись %s в этом потоке — ok», строки `advanced`, `requested`, `declined` | Б-21 | то же | строка `abandoned` |
| `streamHasSteps`: строка «уроки без шагов» | Б-6 | `firstStepId() === undefined` | «в снимке нет шагов — STUDENT_NO_STEPS» (`student.rules.test.ts`); вычисление первого шага — тесты потока |
| `duration-sample.test.ts`: «один элемент — он сам» | Б-6 | нечётная ветка | «нечётное число — центральный элемент» (Q, Q2 — не затрагивает) |

### Ф4 · questionnaire (Sonnet): 241 → 139

Файлы-двойники `questionnaire.ar.{answer,back,clarification,idle,keep,likert,reanswer,sensitive,view}.test.ts` (Б-5) слиты в `questionnaire/questionnaire.ar.test.ts` по методам и удалены.

Пути — от `platform/domain/src/questionnaire/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-questionnaire-peer-review.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `questionnaire/questionnaire.ar.test.ts` (до): «флаги простоя и причина прерывания не заданы» | Б-15 | поля не заданы при создании | отсутствие поля; `createStandard` их не пишет, мутация «писать» не осмысленна; снимок целиком — «анкета сразу in_progress…» |
| там же: «событий не публикует — started только при создании (Т5)» | Б-9 («событий нет» отдельным `it`) | `start` не эмитит | слит в «выдаёт первый вопрос, статус in_progress, updatedAt = at, событий нет…» (`questionnaire.ar.test.ts`, `describe` start) |
| там же: «likert: invited → in_progress, первый вопрос по шкале Лайкерта» | Б-6 | `start` с likert-движком | `questionnaire.ar.test.ts`: «likert: kind likert, вопрос single, шкала 1–5 в options» (`start` + первый вопрос `m1`) и `describe` «(likert) — answer» (`started()`) |
| там же: «из %s — NOT_INVITED, состояние не меняется» (start), строки `completed`, `abandoned` | Б-21 | таблица `rejects` перехода `start` | `QuestionnaireArDef.transitions.start` (Def, снимок); метод в обход перехода — «из in_progress — QUESTIONNAIRE_NOT_INVITED…» (T1) |
| там же: «из %s — NOT_INVITED, события нет» (decline), строки `completed`, `abandoned` (и `in_progress` переписан) | Б-21 | таблица `rejects` `decline` | то же; «из in_progress — QUESTIONNAIRE_NOT_INVITED…» в `describe` decline (T2) |
| там же: «likert: событие abandoned с kind likert и reason declined» | Б-6 | `ref()` берёт `kind` из state | `kind` в `ref()`/`refOf` — тот же код, что у «единственное событие invited { … kind: likert … }» и «последний ответ: completed с likertScores…»: мутация D (`kind` константой) роняет их оба |
| там же: «invited → abandoned: прерывание работает и из приглашения» | Б-21 (`from`) | успех из второго статуса `from` | колбэк `abandon` статус не различает; `from` — Def и снимок; успех — «in_progress → abandoned…»; из `invited` в обход — «invited: 9 ч — закрывается…» (мутация x22: убрать `invited` из `from`) |
| `…ar.answer.test.ts`: «множественный выбор из одного кода — answerCode без запятой» | Б-6 | `join` одного элемента | ветки `join` нет; «множественный выбор массивом…» (x21: `join(';')`) |
| там же: «промежуточный ответ события не публикует» | Б-6 | `answer` без события | слит в «одиночный выбор: ответ записан…, событий нет» |
| там же: `it.each` NOT_IN_PROGRESS, строки `completed`, `abandoned` | Б-21 | самописный страж статуса `answer` | страж `!== 'in_progress'` не ветвится по статусам; одна строка — «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (A1) |
| там же: «закрытая анкета с неизвестным кодом вопроса и невалидным ответом — всё равно NOT_IN_PROGRESS» | Б-6 | порядок: статус раньше кода | та же ошибка кода (A1 и перестановка проверок) роняет «из invited — … NOT_IN_PROGRESS»: `current()` у не-in_progress бросает исключение |
| там же: «второй ответ после завершения не записан, события нет» | Б-6 | отказ на завершённой | то же «из invited…» (A1); состояние «completed» — тот же статус вне `in_progress` |
| там же: QUESTION_NOT_CURRENT — «повтор ответа на уже принятый вопрос», «закрытый вопрос с ответом, совпавшим с вариантом текущего», «код не из пула — отказ, а не исключение движка» | Б-6 | страж «текущий ли вопрос» | одна ветка стража (`!== code`); оставлен «вопрос из пула, но не текущий (впереди)» (B1) |
| там же: «чужой вопрос с невалидным ответом — QUESTION_NOT_CURRENT идёт раньше INVALID_ANSWER» | Б-6 | порядок кода и формы | слит в «вопрос из пула, но не текущий…» (`ok` — вариант q2, не текущего q1: при перестановке ответом станет INVALID_ANSWER) |
| там же: INVALID_ANSWER `it.each` (9 строк): «одиночный: пустая строка / массив вместо кода / не строка», «множественный: пустой выбор / строка вместо массива / среди кодов неизвестный», «текст: пустая строка / массив вместо строки» | Б-8 | формы `picklist`, `array`, `nonEmpty` | разбор схемы — платформа; своя логика схемы — `questionnaire-engine.test.ts`: «buildValidationSchema для text — валидирует непустую строку», «… для multiple — валидирует массив»; в Ar оставлена проводка «код не из вариантов — QUESTIONNAIRE_INVALID_ANSWER…» (строка «одиночный: код не из вариантов») |
| там же: «текущий вопрос вне маршрута ответов: %s» — строки `keepAnswer`, `skipClarification`, `goBack` | Б-6 | общий `current()` | общий путь `current()`: строка `answer` остаётся — «текущий вопрос вне маршрута ответов — не молчаливое снятие ответа» (Z); `goBack` бросает и из `getPrevious` |
| `…ar.back.test.ts`: «с 3-го вопроса: текущий — второй, hasPrevious в виде» | Б-6 | `getPrevious` на втором шаге | «со 2-го вопроса…»; `hasPrevious` — `questionnaire.ar.test.ts`: «множественный выбор: kind multiple, прогресс по маршруту, hasPrevious» (V1) |
| там же: «цепочкой до первого вопроса; на первом — NO_PREVIOUS_QUESTION» | Б-16 | имя шире проверки: цепь шагов | переписан в «на первом вопросе — NO_PREVIOUS_QUESTION…» (Y) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `abandoned` | Б-21 | страж статуса `goBack` | оставлена `completed` (A2) |
| там же: «чужой questionCode — QUESTION_NOT_CURRENT; на первом вопросе он идёт раньше NO_PREVIOUS_QUESTION» (первая часть, q2/q3) | Б-6 | страж кода у `goBack` | вторая часть (q1/q2) — единственная, которая различает порядок: «чужой questionCode на первом вопросе — QUESTION_NOT_CURRENT раньше NO_PREVIOUS_QUESTION» (B2) |
| там же: «двойное нажатие «Пред.»…» | Б-6 | страж кода | та же ветка (B2) |
| там же: «на первом вопросе с шагом — NO_PREVIOUS_QUESTION, флаг на месте» | Б-6 | тот же отказ | «на первом вопросе — NO_PREVIOUS_QUESTION, состояние и события прежние» (Y) |
| `…ar.keep.test.ts`: «в конце маршрута завершает анкету одним событием completed» | Б-6 | `proceed` → `complete` | общий `proceed`: «последний ответ: статус completed…» и «единственное событие completed…» (T4) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `abandoned` | Б-21 | страж статуса `keepAnswer` | оставлена `completed` (A4) |
| `…ar.likert.test.ts`: «ответ 6 вне шкалы 1–5 — INVALID_ANSWER» | Б-8 | `picklist` шкалы | шкала — `LIKERT_SCALE`, значения закреплены в «likert: kind likert, вопрос single, шкала 1–5 в options» (`toStrictEqual`) |
| там же: «на приглашённой анкете (не начата) — NOT_IN_PROGRESS»; «отказ от приглашения закрывает анкету: answer после decline — NOT_IN_PROGRESS» | Б-21, Б-6 | страж статуса `answer` | «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (A1) |
| `…ar.clarification.test.ts`: «одиночный без withText: шага нет, следующий вопрос» | Б-6 | `needsClarification` = false | «одиночный выбор: ответ записан…» (в `answer`): мутация J (шаг всегда включается) роняет и его |
| там же: «множественный без withText среди кодов: шага нет, следующий вопрос» | Б-6 | то же для multiple | «множественный выбор массивом…» (J) |
| там же: «пустой массив» (строка `it.each` уточнения) | Б-6 | `typeof text !== 'string'` | строка «массив кодов» (x12) |
| там же: «на последнем вопросе завершает анкету одним событием completed» (skipClarification) | Б-6 | `proceed` → `complete` | общий `proceed`; шаг снят при завершении — «на последнем вопросе уточнение завершает анкету, шаг снят» (C) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `completed` | Б-21 | страж статуса `skipClarification` | оставлена `abandoned` (A3) |
| там же: `describe` «шаг уточнения переживает восстановление из хранилища» (2 `it`) | круг `snapshot` | `restore(snapshot)` сохраняет флаг | ключ `awaitingClarification` в схеме state — `questionnaire.state.test.ts`: «запись с шагом уточнения: флаг сохраняется» (якорь, мутация S6) |
| `…ar.reanswer.test.ts`: «текстовый вопрос: новый текст заменяет прежний на месте» | Б-6 | `withEntry` | «одна запись на questionCode: позиция прежняя…» (H) |
| там же: «ответ на не текущий, но отвеченный вопрос впереди — QUESTION_NOT_CURRENT» | Б-6 | страж кода | B1 |
| там же: «тот же ответ в ветке: ответы ветки остаются, следующий base_days» | Б-1 (движок) | `retainOnRoute` без снятия | `questionnaire-engine.test.ts`: «все ответы на маршруте…» удалён тоже; логика маршрута — «цепочка: ответы q2 и q3 при q1 = b сняты…» + проводка «intensity base → intensive…» (I) |
| там же: «завершение — только в конце маршрута» (сценарий q1=a → назад → q1=b → keepAnswer) | Б-6 | сквозной сценарий | «следующий — следующий вопрос маршрута, даже если на него уже есть ответ…» (`getNextQuestion` из `answer`) и «запись нетронута, следующий вопрос — по одному…» (`keepAnswer`); фикстура `tailBranchPool` удалена |
| там же: «Лайкерт — переответ после «Пред.»: likertScores по новому ответу, без удвоения» | Б-6 | подсчёт баллов от `answers` | «последний ответ: completed с likertScores…» (x15, x16), замена записи — «одна запись на questionCode…» (H) |
| `…ar.sensitive.test.ts`: «multiple: запись с sensitive: true» и «text: запись с sensitive: true и answerText» | Б-6 | `entry()` для multiple/text | один `entry()` для всех видов; остаётся «одиночный choice помеченного вопроса…» (F) |
| там же: «непомеченный вопрос: запись без ключа sensitive» | Б-15 | ключ у непомеченного | форма записи у непомеченного вопроса — точный `toEqual` в «одиночный выбор: ответ записан…» (мутация `sensitive: false` роняет) |
| там же: «переответ: одна запись на вопрос, флаг сохранён, время новое» | Б-6 | `withEntry` + `entry` | H, F |
| `…ar.idle.test.ts`: «5 ч — приглашение продолжить, ещё не предупреждение» | Б-6 | ступень между 3 и 6 ч | «3 ч…» + нижняя граница 6 ч проверена в `needsSweep`: вход 4 ч → 5 ч (мутация x6, «Переписанные») |
| там же: «8.5 ч без warnedAt — предупреждение, не закрытие» | Б-6 | ступень между 6 и 9 ч | «6 ч…»; верхняя граница 9 ч — «needsSweep» (`8 ч` false), x7 |
| там же: «7 ч с continueInvitedAt, но без warnedAt — только предупреждение» | Б-6 | независимость флагов | «6 ч: …ступень 3 ч пропущена» и «needsSweep: … true на 6 ч» (после sweep 3 ч) |
| там же: «warnedAt и continueInvitedAt независимы; updatedAt прежний» | Б-6 | флаги не сдвигают `updatedAt` | «3 ч…», «6 ч…» (`updatedAt` T0), `needsSweep` (Q: `lastActivityAt` от флагов) |
| там же: «%s ч: Ok без флагов и событий» (invited), строка 4 | Б-6 | страж invited | оставлена 7 ч (между 6 и 9: отличает от ветки warn) (S) |
| там же: «completed/abandoned — false» (needsSweep), строка `abandoned` | Б-21 | `!isOpen()` | оставлен `completed` |
| там же: «idleFor считается от updatedAt, а не от флага» | Б-2 | `idleFor` | потребители: `needsSweep`, `sweepIdle`, `backend/questionnaire/src/infra/questionnaire.json-repo.ts:66` (`findIdle`); мутация Q (`lastActivityAt` от флагов) роняет «needsSweep: false до 3 ч; true на 3 ч…» и «9 ч с warnedAt — всё равно закрывается» |
| там же: «после принятого answer цепочка ступеней начинается заново» | Б-6 | `updatedAt` сдвигается, флаги сняты | «принятый ответ без шага сбрасывает флаги простоя и сдвигает updatedAt» (P) |
| там же: «отклонённый answer (INVALID_ANSWER/NOT_CURRENT) не сбрасывает флаги и не сдвигает updatedAt» | Б-21, слит | отказ не трогает флаги | слит: «код не из вариантов — INVALID_ANSWER, флаги простоя и updatedAt не меняются» (вход со флагами); NOT_CURRENT — B1 |
| там же: «answer на закрытую анкету флаги не трогает» | Б-6 | A1 | «из invited — NOT_IN_PROGRESS…» |
| `…ar.view.test.ts`: «вид следует за ответами: после принятого ответа — следующий вопрос» | Б-6 | вид читает state | вид и `answer` проверены отдельно: «одиночный выбор: ответ записан…» (`currentQuestionCode` q2), view-тесты |
| там же: `describe` «прогресс по маршруту, скачок при ветвлении» («ветка base», «ветка intensive») | Б-1 | `getProgress` в виде | `questionnaire-engine.test.ts`: «индекс и total считаются по активной ветке (base — 10, intensive — 9)» (E8) |
| там же: «invited Лайкерта: kind likert, inviteText и whyText» | Б-6 | `kind`, тексты пула | `kind` — «likert: kind likert…» (`toMatchObject`), тексты — «invited: тексты приглашения, без вопроса» (V7) |
| там же: «abandoned: статус, без вопроса и без completionText» | Б-6 | `status !== 'completed'` и ранний выход | «completionText в работе не показывается…» (V5), «invited…» (V10) |
| там же: «после ответа шкалой — второй вопрос с прогрессом 2 из 2» | Б-6 | likert-движок после ответа | «ответ шкалой записан кодом балла и ведёт к следующему вопросу» |
| там же: «ключей без значения нет: первый вопрос без ответа…» | Б-6 | форма вида | `toStrictEqual` в «одиночный выбор: верх, тексты пула и вопрос…» не пропускает лишних ключей, в т.ч. `undefined` |
| там же: «вид с ответом, шагом и «Пред.» проходит RespondentViewSchema» | Б-17/Б-8 | вид валиден | `respondentView(): RespondentView` — тип из той же схемы (`tsc`); UC читает выход схемой на каждом вызове |
| там же: «не меняет состояние, не публикует события, не сдвигает updatedAt» | Б-9 («не меняет / событий нет») | вопрос чистый | `respondentView` не обращается к `change`; в мутациях V* вид читается без побочного эффекта |
| там же: «in_progress без текущего вопроса», «текущий вопрос вне пула», «текущий вопрос чужой ветки» | Б-6 (общий `current()`) | дефект записи → исключение | одна проверка `current()`: те же три сценария на `answer` — `describe` «повреждённая запись» (Z) |
| `questionnaire-engine.test.ts`: «все ответы на маршруте — список без изменений» | Б-6 | `retainOnRoute` не меняет | «цепочка: ответы q2 и q3 при q1 = b сняты, порядок остальных прежний» (порядок и состав) (E6) |
| там же: «безусловный вопрос — предыдущий по пулу», «цепочка при q1 = b: перед q4 — q1» | Б-6 | `getPrevious` | «условный вопрос — предыдущий на маршруте, а не в пуле» (E7) |
| `questionnaire.events.test.ts`: «в payload нет telegramId и response; слово owner не используется» | Б-15 | некролог | состав payload — снимок `docs/state` (события) |
| `questionnaire.marks.test.ts`: `test.each` «state/startQuestionnaire/sendLikertInvite/answer/getRespondentView без метки F.sensitive» (5), «событие %s: payload.ownerInfo не помечен» (6) | Б-15, В-1 | отсутствие меток | «поле не помечено» — некролог (D-124); колонка «Метка» снимка показывает наличие |
| там же: «закрытая ветка: questionCode, answeredAt и сам флаг открыты», «открытая ветка (const: false): меток нет» | Б-15 | отсутствие меток у открытых полей | то же |
| `questionnaire.policy.test.ts`: «admin, не респондент» (`isRespondent`), «чужой ментор» (`canAccess`) | Б-6 | роль не различается | `isRespondent` смотрит только `isOf`, `canAccess` — `isRespondent` или `isAdmin`; оставлены «другой пользователь», «чужой не-админ» |
| `questionnaire.state.test.ts`: «ответ с sensitive: true читается, флаг и значения сохранены» | Б-8 | приём закрытой ветки | ветки и метки — `questionnaire.marks.test.ts`: «закрытая ветка: answerCode и answerText помечены sensitive» (мутация S7: `sensitive` не `literal(true)`) |
| `question.test.ts`: «принимает пул с минимальными полями», «принимает пул со всеми необязательными текстами», «отклоняет пул без questions» | Б-8 | приём/обязательность | разбор схемы — платформа |

### Ф4 · peer-review (Sonnet): 86 → 54

Пути — от `platform/domain/src/peer-review/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-questionnaire-peer-review.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `review-campaign/uc/get-review-occasions.uc.test.ts` (файл удалён): «запрос пользователя, открытый всем» | Б-7, Б-18 | `type: query`, `callers`, `visible` | объявление: снимок `docs/state/open-school/peer-review/getReviewOccasions.md`; тот же UC — `backend/peer-review/src/review-campaign/uc/get-review-occasions.uc.test.ts` |
| `review/review.marks.test.ts` (файл удалён): `test.each` «state/createReview/getMyReview/ReviewSnapshotSchema: text без метки» (4), «ReviewTextSchema без меток» | Б-15, В-1 | текст отзыва открыт | отсутствие меток — некролог (D-124) |
| `review/review.meaning.test.ts` (файл удалён): «createReview: подпись и подсказка непустые, метки sensitive нет, примера нет» | Б-20, Б-15 | `F.meaning` на `text` | тот же литерал подсказки закреплён формой: `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts:257` (`hint: 'Конкретно: …'`); «метки/примера нет» — Б-15 |
| `review/review.state.test.ts` (файл удалён): «три направления «кто о ком» валидны, mentor_mentor — невалидно» | Б-8 | значения своего `picklist` | значения видны в снимке `review.md`; «ментор о менторе исключена типом» |
| там же: «authorOutcome — только 4-значные проекции» | Б-8 | значения `StudentOutcomeSchema` | снимок `review.md`; сырые статусы студента закрывает тип `StudentOutcome` (мутация t2 — добавить значение: падал только удалённый тест) |
| `review-campaign/review-campaign.ar.test.ts`: цикл «subjectOutcome» по 4 исходам и проверка геттеров `scopeId/subjectId/mentorId/subjectOutcome` в «контекст stream_fate…» | Б-6, Б-11 | перенос исхода; однострочные геттеры | `toEqual` по снимку; не-значение по умолчанию — `dropped` в «участники: порядок сохранён; пустой список валиден» (a3); геттеры читают backend: `get-campaign-recipients.uc.test.ts`, `get-my-campaigns.uc.test.ts`, `create-review.uc.test.ts` (проверено мутациями `mentorId`/`scopeId` в `backend/peer-review`: падают 1 и 6 тестов) |
| там же: `expect(REVIEW_WINDOW_DAYS.streamFate).toBe(7)` и вторая проверка «later» в «expiresAt = at + 7 суток» | Б-11, Б-6 | константа ↔ литерал; перенос `at` | оставлено `T0 + 7 * DAY` (a1, a2) |
| там же: `expect(campaign.pullEvents()).toEqual([])` («выдаётся единожды») | Б-9 | `pullEvents` | механизм `Aggregate` |
| там же: `describe` «fateKind и isFor с видом судьбы» — `it.each` «исход %s → вид %s» (4) | Б-11, Б-1 | таблица `FATE_KIND_OF_OUTCOME` | `student-fate.dqs.test.ts`: «forCompleted(%s) → вид completed», «forAbandoned (dropped и never_started) → вид left» — те же 4 исхода через `fateKind()` (мутации a21–a24) |
| там же: «targetIdsFor субъекта» — строка `{ participants: [] }` | Б-6 | `[...[], mentor]` | спред без ветки; оставлена строка с участниками |
| там же: в «соученик и посторонний не авторы окна — адресатов нет» проверка `stranger` | Б-6 | `return []` | одна ветка; роли — «authorRoleOf» |
| там же: «окно открыто — expiresAt = at, окно закрыто на at, daysLeft 0, версия +1» | Б-2, Б-6 | `closeWindow` | поглощён «окно открыто — expiresAt = at, версия +1; createdAt, участники, payload и ключ не меняются; события нет» (снимок целиком, a13); `isExpired`/`daysLeft` — свои тесты |
| там же: «повторное закрытие — без изменений (идемпотентность в Ar)» | Б-6 | ранний выход | «ровно на границе (at = expiresAt)…» (a12, a9) |
| `review-campaign/review-campaign.rules.test.ts`: «кампаний на пару нет — ok» | Б-12 | `some` по пустому | ветка `ok` — «есть «ушёл» — «завершил» той же пары разрешён» |
| там же: «есть «завершил» — «ушёл» той же пары разрешён», «вид один, исход разный: never_started при dropped — ALREADY_EXISTS», «другой скоуп или другой субъект того же вида — не мешает» | Б-1, Б-6 | ключ `isFor` | `review-campaign.ar.test.ts`: «isFor: пара и вид совпали — true; другой вид — false», «isFor: другой скоуп или субъект — false при любом виде» (a18–a20) |
| `review-campaign/review-campaign.policy.test.ts`: «субъект окна — allowed», «посторонний — denied» | Б-6 | роль не различается правилом | правило — `authorRoleOf !== undefined`; роли — `review-campaign.ar.test.ts`: «authorRoleOf…»; оставлены «автор окна (ментор)» и «адресуемый соученик» (b1) |
| `review-campaign/student-fate.dqs.test.ts`: «forCompleted(unfinished) → вид completed» (строка таблицы «исход даёт вид судьбы кампании») | Б-6 | карта вида | `completed_not_passed` уже проверен строкой `not_advanced`; строка `unfinished` в таблице «исход %s → %s» (`forCompleted`) **оставлена** — одна она роняет мутацию c2 (`unfinished` → passed) |
| `review-campaign/campaign-facts.dqs.test.ts`: «ментор: единственный адресат — субъект» (recipientsWithMyReview) | Б-2 | `targetIdsFor(mentor)` | `review-campaign.ar.test.ts`: «targetIdsFor ментора — единственный адресат субъект» (a15) |
| `review/review.ar.test.ts`: проверки геттеров `campaignId/scopeId/authorId/recipientId/direction/authorOutcome/text` в «direction и снимок исхода автора сохраняются; version 0» | Б-11 | однострочные геттеры | `toEqual(stored())` по снимку (r1–r3); геттеры `authorId/recipientId/text` читают backend, остальные четыре — см. «Дыры» |
| там же: «перезапись события не создаёт» | Б-9 («событий нет» отдельным `it`) | `overwrite` без события | слит в «заменяет текст и обновляет updatedAt…; события нет» (r5) |
| `review/review.rules.test.ts`: `it.each` recipientAllowed «%s — ok»: «субъект → ментор», «субъект → соученик» | Б-1 | ветка `includes` | состав адресатов — `targetIdsFor` (Ar); оставлена «ментор → субъект» (r10, r12) |
| там же: «%s — RECIPIENT_NOT_ALLOWED»: «запрет «о себе» (субъект)», «адресат не участник кампании», «ментор о себе» | Б-1, Б-6 | отказ `includes` | оставлена «ментор → соученик» с payload (r10, r11) |
| там же: «автор не автор окна — адресатов нет, любой отказ» | Б-1 | `targetIdsFor` = [] | `review-campaign.ar.test.ts`: «соученик и посторонний не авторы окна — адресатов нет» |
| `review/review.policy.test.ts`: «субъект окна — allowed», «посторонний — denied» | Б-6 | то же, что у кампании | оставлены «автор окна (ментор)» и «адресуемый соученик» (r13) |

### Ф4 · stream/stream и малые агрегаты (Sonnet): 401 → 201

Пути — от `platform/domain/src/stream/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-stream-stream.md`.

Слияние файлов (Б-5): `stream.ar.student.test.ts`, `stream.ar.topic.test.ts` (26 `it`) — в `stream.ar.test.ts` под теми же именами, файлы удалены; удалённые из них `it` — строками ниже (строка добавлена по ревью Ф4).


**stream (`stream/`)**

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `stream.ar.test.ts`: «необязательные поля копируются» | Б-6 (слит) | `create` копирует необязательные поля | слит в «новый поток в статусе enrollment: поля input, в том числе необязательные…» (вход с шестью необязательными полями, `toEqual` всего снимка) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_ENROLLING…», строки `completed`, `archived` | Б-21 | `rejects` перехода `activate` | Def и снимок (`stream.md`, transitions); метод в обход перехода — «из active — STREAM_NOT_ENROLLING, state не меняется» (Q) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_ACTIVE», строки `completed`, `archived` | Б-21 | `rejects` `complete` | «из enrollment — STREAM_NOT_ACTIVE, state и события не меняются» (Q) |
| `stream.ar.test.ts`: «из %s — STREAM_NOT_COMPLETED», строка `enrollment` | Б-21 | `rejects` `archive` | «из active — STREAM_NOT_COMPLETED» (Q) |
| `stream.ar.test.ts`: «из archived — STREAM_ALREADY_ARCHIVED» | Б-21 | `rejects` `archive` по статусу `archived` | то же: один отказ на метод (Q); код — в Def |
| `stream.ar.test.ts`: «firstStepId: первый шаг первого урока со шагами» | Б-1 внутри Ar | первый шаг первого непустого урока | «firstStepId: пустые уроки пропускаются…» берёт тот же `STEP_1` из первого непустого урока и ещё роняет мутацию «не пропускать пустые» (M) |
| `stream.ar.test.ts`: «firstStepId: пустой снимок или уроки без шагов», утверждение `contentSnapshot: []` | Б-12 / Б-16 | пустой снимок → `undefined` | та же ветка «ничего не найдено» — второе утверждение «уроки без шагов» (оставлено как «firstStepId: уроки без шагов — undefined») |
| `stream.ar.test.ts`: «canSyncContent (F-80)», строки `enrollment`, `active`, `completed`, `archived` | Б-21 (самописный перечень, не `from`) | список статусов `SYNCABLE_STATUSES` | таблица статусов один раз у мутирующего метода: «replaceContent … из %s» (`enrollment`, `active`; E) и «из %s — STREAM_CONTENT_NOT_SYNCABLE» (`completed`, `archived`; E'); потребитель — `stream-content-sync.dcs.test.ts`: «18: поток %s — mode refused…» |
| `stream.ar.test.ts`: «replaceContent: статус и остальные поля не меняются» | Б-1 | остальные поля при замене снимка | «из %s: пишет снимок…» — `toEqual` всего снимка со статусом `status` |
| `stream.ar.test.ts`: «правка не публикует событий: потребителя нет» | Б-9 (отдельный `it`) | `edit` без событий | слит строкой `pullEvents() = []` в «название: changed, … событий нет» |
| `stream.ar.test.ts`: «пустая правка — unchanged» (enrollment) | Б-6 | ранний выход `touched.length === 0` | «ничего не прислано — unchanged: незачем отказывать пустой правке» (archived: проверяет и порядок — выход раньше отказа архива) |
| `stream.ar.test.ts`: «очистка слова не трогает остальные необязательные поля» | Б-15 (соседнее поле) | `delete` не задевает другие поля | слит в таблицу «null очищает необязательное поле %s…»: `toStrictEqual` всего снимка без поля (ключ `undefined` тоже ловится) |
| `stream.ar.test.ts`: «слово после правки принимает только новое (acceptsEnrollmentKey)» | Б-1 | цепочка `edit` → `acceptsEnrollmentKey` | запись слова — «замена слова сдвигает момент», «все поля сразу»; сверка — таблица `acceptsEnrollmentKey` |
| `stream.ar.test.ts`: «у потока без слова момента нет» | Б-11 | однострочный геттер `enrollmentKeyChangedAt()` | утверждение есть в «правка других полей момент не ставит и не сдвигает» и «null у поля, которого нет» |
| `stream.ar.test.ts`: «установка слова ставит момент правки» | Б-1 | `writeField` ставит `enrollmentKeyChangedAt` | «все поля сразу…» (`enrollmentKeyChangedAt: T1` в `toEqual`; G) |
| `stream.ar.test.ts`: «снятие слова тоже ставит момент» | Б-1 (слит) | снятие слова ставит момент | строка `enrollmentKey` таблицы null: `enrollmentKeyChangedAt: T1` в `toStrictEqual` (G) |
| `stream.ar.test.ts`: «то же слово (unchanged) момент не трогает» | Б-1 | ветка `unchanged` не пишет | «те же значения — unchanged…» (`toEqual` снимка — лишний ключ момента роняет) (F) |
| `stream.ar.test.ts`: «очистка слова, которого нет — unchanged, момента нет» | Б-1 | `null` у отсутствующего слова | «null у поля, которого нет — unchanged» (`goal` и `enrollmentKey`, плюс `enrollmentKeyChangedAt() = undefined`) |
| `stream.ar.test.ts`: «active: смена слова ставит момент правки», «active: снятие слова ставит момент правки», «active: то же слово момент не трогает» | Б-6 | запись слова в `active` | `writeField` статус не читает; статусы слова — «смена слова — changed, слово новое» (active, C), «completed: слово — …KEY_CLOSED» (D) |
| `stream.ar.test.ts`: «completed: отказ по слову момент не ставит» | Б-6 | отказ не пишет | часть «состояние не меняется» одного отказа «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED…» |
| `stream.ar.test.ts`: «запись без поля (старые данные) читается: момента нет, без миграции (D-36)» | Б-10 | `'enrollmentKeyChangedAt' in record` — проверка фикстуры, затем геттер | не может упасть: тест утверждал отсутствие ключа в собственной фикстуре |
| `stream.ar.test.ts`: `acceptsEnrollmentKey`, строки «пустая строка», «пробел в начале», «другое слово» | Б-6 | сверка `===` | остались «слово не введено», «другой регистр» (L: `toLowerCase`), «пробел в конце» (L: `trim`) |
| `stream.ar.test.ts`: «статус %s» × (`active`, `completed`): `%s — можно` × 5 полей (10 прогонов) | Б-6 / Б-21 | `isDescriptionEditable` (всё, кроме `archived`); запись поля от статуса не зависит | «completed: текст — можно» (B, B-обратная) |
| `stream.ar.test.ts`: «дата старта — LOCKED» для `completed` | Б-21 | `isStartEditable` = `from` `activate` | строка `active` (A) |
| `stream.ar.test.ts`: «те же дата и слово», «текст вместе с прежними датой и словом», «текст вместе с новой датой — отказ целиком» для `completed` | Б-6 | порядок фильтра `changed` и замков | те же тесты для `active` (F, A) |
| `stream.ar.test.ts`: active «очистка слова — changed», «текст вместе со сменой слова — оба записаны», «слово вместе с новой датой — отказ по дате целиком» | Б-6 / Б-1 | запись в `active` | null-таблица; «все поля сразу»; «текст вместе с новой датой — отказ целиком» (тот же `return err` до `change`) |
| `stream.ar.test.ts`: completed `%s — KEY_CLOSED`, строка «очистка слова»; «текст вместе со сменой слова — отказ целиком» | Б-6 | гард слова | «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED…» (D); атомарность — тест даты |
| `stream.ar.test.ts`: «место: null после старта убирает ключ» | Б-1 (слит) | `delete draft.venue` | строка `venue` в null-таблице (+ `venue` в «все поля сразу») |
| `stream.ar.test.ts`: archived `%s — STREAM_ARCHIVED_READONLY`, строки «цель», «аудитория», «описание», «место», «очистка слова» | Б-21 / Б-6 | гард `!isDescriptionEditable` | остались строки «название», «дата старта» (порядок перед LOCKED), «кодовое слово» (порядок перед CLOSED) (B) |
| `stream.ar.can.test.ts`: `canActivate`, `canComplete`, `canArchive` — 12 строк | Б-21 | `from` переходов | Def и снимок; потребитель — `backend/stream/src/stream/uc/get-stream.uc.ts:71–75`; метод в обход перехода — Q |
| `stream.ar.can.test.ts`: `isEnrolling` — 4 строки | Б-21 / Б-2 | `= canActivate()` | потребители: `isStartEditable` — «дата старта — LOCKED» (A); `stream-content-sync.dcs.ts:59` — `stream-content-sync.dcs.test.ts` (мутация R: 3 теста `edit` + 5 тестов DCS) |
| `stream.ar.can.test.ts`: `isRunning` — 4 строки | Б-2 / Б-21 | `status === 'active'` | потребитель `student.rules.ts:54` — `student/student.rules.test.ts`: «поток идёт (active) — ok», «поток в наборе (enrollment) — STUDENT_RETURN_CLOSED» (S: падают оба) |
| `stream.ar.can.test.ts`: `isDescriptionEditable`, `isStartEditable`, `isEnrollmentKeyEditable` — 12 строк | Б-1 (страж `edit`) | замки правки по статусу | полная таблица у мутирующего метода: `edit` — enrollment (все поля), active (слово `changed`, дата LOCKED), completed (текст `changed`, слово CLOSED), archived (READONLY) (A, B, C, D) |
| `stream.ar.student.test.ts`: `stepPlace` «пустой снимок — undefined» | Б-12 | `index === -1` | «шага нет в снимке — undefined (не исключение)» |
| `stream.ar.student.test.ts`: `stepsAfter` «последний шаг потока — пусто» | Б-12 | `slice` за концом | нет своей ветки; «шага нет в снимке — пусто» — ветка `-1` |
| `stream.ar.student.test.ts`: `stepsAfter`, второе утверждение `stepsAfter(S3)` | Б-6 | тот же обход | первое утверждение в том же `it` |
| `stream.ar.topic.test.ts`: «hasLiveTopic / topicHandle…» | Б-13 / Б-11 | `hasLiveTopic()` — **нет вызова вне тестов** (`grep` по репо); `topicHandle()` — `topic?.handle` | `hasLiveTopic` удалён из `stream.ar.ts` вместе с тестом (Б-13), у `TOPIC_ANNOUNCE_LEAD_MS` снят `export` (вне файла не читается); `topicHandle` — через `topicPlace()` («topicPlace: место темы…») |
| `stream.ar.topic.test.ts`: «удалённая тема: isTopicRemoved, живой темы и handle нет», «isTopicRemoved: живая тема и поток без темы — false» | Б-11 | однострочный геттер `topicRemovedAt !== undefined` | состояние — снимки «markTopicRemoved» (`topicRemovedAt = at`), «releaseTopic» (`'topicRemovedAt' in state` = false) |
| `stream.ar.topic.test.ts`: `hasLiveTopic()` и `isTopicRemoved()` строками в «releaseTopic» и «markTopicRemoved» | Б-11 | дубль снимка | снимок состояния в тех же `it` |
| `stream.ar.topic.test.ts`: «topicPlace», третье утверждение (`topicRemovedAt`) | Б-6 | `topic === undefined` | второе утверждение в «topicPlace…» после правки: `topicRemovedAt` без темы |
| `stream.ar.topic.test.ts`: «TOPIC_ANNOUNCE_LEAD_MS — двое суток» | Б-11 | константа ↔ тот же литерал | окно теперь строится литералом `2 * 24 * 60 * 60 * 1000`, а не константой: «isTopicAnnounceDue: окно…» и «announceTopicRemoval в окне…» ловят правку константы (I) — раньше `OPENS` брал её же и мутация проходила |
| `stream.ar.topic.test.ts`: «isTopicAnnounceDue: срока нет, темы нет, уже напомнили», утверждение «темы нет» | Б-6 | `topic?.removeAt === undefined` | «срока нет» — та же ветка `?.` |
| `stream.ar.topic.test.ts`: «announceTopicRemoval вне окна или повтор», утверждение «повтор» | Б-1 / Б-16 | ветка `announcedAt` | `isTopicAnnounceDue` — «срока нет или уже напомнили — нет» |
| `stream.ar.topic.test.ts`: «view — тема наружу не отдаётся» (2), «view: момент напоминания наружу не отдаётся» | Б-1 (слиты) | `view()` без `topic`, `topicRemovedAt` | один `it` «внутреннее наружу не отдаётся…» в `stream.ar.test.ts` (H); `topic` убирается целиком — `announcedAt` и `handle` отдельно утверждать нечего |
| `stream.errors.test.ts`: «%s: вид %s, текст дословно» × 5 | Б-11 | `kind` и `label` ошибок | `docs/state/open-school/stream/errors.md` (вид и текст), `rejects` Def; `payload` `STUDENTS_IN_PROGRESS` — «в списке — все незавершённые…» (`stream.rules.test.ts`) |
| `stream.marks.test.ts`: «помечено: state: enrollmentKey», «enrollStudent/createStream/editStream: вход enrollmentKey», «getStreamEnrollmentKey: выход enrollmentKey» | В-1 (снимок) | метка `sensitive` | колонка «Метка» = «чувствительное» в `stream.md`, `createStream.md`, `editStream.md`, `enrollStudent.md`, `getStreamEnrollmentKey.md` |
| `stream.marks.test.ts`: «не помечено: state: topic», «listStreamTopicPlaces: выход topic» | Б-15 | «поле не помечено» | открытость по умолчанию (D-124) |
| `stream.marks.test.ts`: «служебное: topic.announcedAt», «enrollmentKeyChangedAt» | В-1 (снимок) | `F.service` | `stream.md`: «Служебные поля» → `enrollmentKeyChangedAt`; `topic`: «внутри: служебное» (частично — см. «Дыра снимка») |
| `stream.marks.test.ts`: «не служебное: topic.removeAt», «topicRemovedAt» | Б-15 | отсутствие метки | некролог: отсутствие метки — не требование |
| `stream.meaning.test.ts`: «кодовое слово: смысл как у сущности, подпись есть» | Б-11 / Б-20 | вход берёт `ENROLLMENT_KEY_MEANING`, как и state | константа ↔ та же константа; тексты — `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts` («Кодовое слово», подсказка), `…/view-stream/stream-edit.scode.test.ts` |
| `stream.meaning.test.ts`: «%s: есть подпись и подсказка», строки `result`, `rules`, `targetAudience`, `additional` | Б-6 | `textVo` | `textVo` один на все пять — оставлена строка `goal` (M); `description` — отдельный `trimmed` (M) |
| `stream.meaning.test.ts`: «createStream: название — подпись, подсказка и пример; старт — пример», «кодовое слово — подсказка и метка sensitive, примера нет», «editStream: подсказка места — с «Пусто — убрать»», «enrollStudent: подсказка слова…» | Б-20 / Б-9 | смысл в JSON Schema | тексты (подпись, подсказка, пример) — `stream-create.scode.test.ts` («Создать поток»: четыре поля…), `stream-edit.scode.test.ts` (место), `stream-enroll.scode.test.ts`; `sensitive` — снимок; перенос смысла в JSON Schema — `toJsonSchema` фреймворка (MAN-03) |
| `stream.input.test.ts`: «момент старта принимается, место и слово необязательны» | Б-8 | приём валидного входа | схема платформы |
| `stream.input.test.ts`: «поля темы из входа убраны» | Б-7 / Б-15 | `CreateStreamUcDef.input.entries` без `topic` | объявление Def; тип `CreateStream` — «completedAt, topic и topicRemovedAt во входе — ошибка типа» |
| `stream.input.test.ts`: «старт: %s — отказ схемы» (create) × 3, «без старта — отказ» | Б-8 | `F.timestamp`, обязательность | платформа / тип |
| `stream.input.test.ts`: «пустое %s — отказ с человеческим текстом», строки `название`, `описание` (create) | Б-20 | `nonEmpty` из `StreamState` | схема — `entries.title/description` из state: «отклоняет пустой заголовок», «пустое описание» (`stream.state.test.ts`) |
| `stream.input.test.ts`: «одни streamId: все поля необязательны», «все десять полей и версия принимаются» | Б-8 | приём валидного входа | схема платформы / `v.optional` |
| `stream.input.test.ts`: «%s: пустое и из пробелов — отказ с текстом пустоты, null — отказ без него» (title, description) | Б-20 + Б-16 | текст пустоты (дубль state); `null` | текст — `stream.state.test.ts`; `null` — переписан (ниже) |
| `stream.input.test.ts`: «название обрезается по краям» | Б-20 | `trim` из state | «заголовок и описание обрезаются по краям» (`stream.state.test.ts`) |
| `stream.input.test.ts`: «старт: строка дня» (edit) | Б-8 | `F.timestamp` | платформа; `null` — тип поля `integer` без `null` в снимке `docs/state/open-school/stream/editStream.md` (тест «startDate: null — отказ» снят правками по ревью, Б-8) |
| `stream.state.test.ts`: «принимает все необязательные поля», «принимает без enrollmentKey — ключа в результате нет», «принимает статус %s» × 4, «старая запись без полей темы…», «принимает тему без срока» | Б-8 / Б-15 | приём валидной записи, «ключа нет» | типы и `v.optional`, `picklist` — снимок |
| `stream.state.test.ts`: «отклоняет тему без handle» | Б-8 → переписан | обязательность `handle` | переписан на пустой `handle` (`nonEmpty` — своя схема), см. «Переписанные» |
| `stream.state.test.ts`: «отклоняет неизвестный статус», «отклоняет запись без обязательного поля %s» × 7 | Б-8 | `picklist`, обязательность | платформа / снимок (`Обязательное`) |
| `stream.rules.test.ts`: «все студенты в конечном статусе — ok» | Б-6 | ветка «нет незавершённых» | «решает признак settled, а не название статуса» (V: ветка `ok` с `settled = true`) |
| `stream.rules.test.ts`: «active блокирует: … со списком { userId, status }», «enrolled блокирует (дыра)», «ждущая заявка блокирует» | Б-6 | перенос `status` в `payload` | «в списке — все незавершённые, в порядке фактов…» (`enrolled`, `active`; V2); `requested` — `backend/stream/src/stream/uc/stream-students.uc.test.ts:131` (там `status` — вход) |
| `stream.rules.test.ts`: «отклонённая заявка не блокирует» | Б-6 | `declined` ≙ `settled = true` | правило читает только `settled`; сопоставление «заявка отклонена → settled» — у `StudentAr` (не здесь) |
| `stream.policy.test.ts`: `canCreate` «организатор школы без менторства — denied» | Б-6 | `isSchoolMentor` | «роль MENTOR вне списка школы — denied» |
| `stream.policy.test.ts`: `canManage` «ментор потока в статусе %s» × 4 | Б-6 | право от статуса не зависит | «ментор потока без роли MENTOR (по uuid) — allowed» (U) |
| `stream.policy.test.ts`: `canDecideRequests` «чужой ментор — denied» | Б-6 | одна ветка `isStreamMentor` | «админ, не ментор потока — denied» (U3) |
| `stream.policy.test.ts`: `canEdit` «ментор потока — allowed: от статуса право не зависит», «обычный пользователь — denied», «роль MENTOR записи без списка школы и не ментор потока — denied» | Б-6 | ветка «ментор» / «не из трёх» | «ментор потока без роли MENTOR (по uuid)», «чужой ментор школы, не организатор — denied» (U4) |
| `stream.policy.test.ts`: `canReadContent` «участник потока со статусом %s — allowed (любой исход)» × 5 | Б-1 | `StudentAr.isMember()` | `student/student.ar.test.ts`: «isMember: ушедший — участник потока», таблица «requested/declined… не участник»; в Policy — «студент этого потока» и «заявка в этот поток — denied» (U5) |
| `stream.policy.test.ts`: `canReadContent` «запись %s этого потока — denied» — строка `declined` | Б-6 | `isMember` | строка `requested` (переименована) |
| `stream.policy.test.ts`: `canReadContent` «ментор потока при записи-заявке в контексте — allowed» | Б-6 | `anyOf` по ментору при чужой записи | «ментор потока без роли и списка школы (по uuid) — allowed» |
| `stream.policy.test.ts`: `canReadStep` «студент со статусом %s: пройденный — allowed, не выданный — denied» × 3 | Б-1 | `isMember` по исходам | `student.ar.test.ts` (`MEMBER_STATUSES`); в Policy — «студент: шаг не выдан — denied», completed/issued |
| `group-participant.errors.test.ts`: «%s: вид %s, текст дословно» × 3, «NOT_FOUND: not_found, в payload — participantId» | Б-11 | `kind`/`label`/`payload` | `docs/state/open-school/stream/errors.md` (вид, текст) |

**enrollment-attempt**

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| «uuid берётся из входа, а не вычисляется из пары» | Б-1 / круг `snapshot` | `uuid` из входа; `safeParse` снимка | якорь «пустая запись пары…» (`uuid: ATTEMPT` из входа в `toEqual`); id выводит прикладной слой (`backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts`) |
| «неудач в серии %d…», строка `[2, 1]` | Б-6 | `LIMIT - counted` | строка «неудача в серии одна — осталось две» (арифметика); значение `2 → 1` — «серия гаснет», «смена слова в момент последней неудачи» |
| «в момент lockedUntil и позже», утверждения при `WINDOW + MINUTE` | Б-6 | свободно позже срока | граница `WINDOW` в том же `it` |
| «паузы короче окна серию не рвут: 0, 10 и 20 минут» | Б-1 | цепочка записей | «третья серии…» (`failed(2)` + `at`), «за миллисекунду до конца окна…» (E1); состояние между записями — `toMatchObject` каждой |
| «после верного слова новая неудача — первая серии» | Б-1 | сброс серии | «исход accepted; были неудачи — счёт 0, момента и блокировки нет…» (E5, E6) |

**group-participant**

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `requestJoin`: «после одобрения по основанию, которого уже нет: заново pending и joinRequested» | Б-6 | перезапись `request` не-ждущей заявки | «после отклонения новая заявка перезаписывает прежнюю…»: `request` целиком перезаписан, `decidedAt` и `by` не остаются |
| `requestJoin`: `expect(ar.isAdmittedByOrganizer()).toBe(true)` | Б-1 | дубль `by: 'organizer'` в `toStrictEqual` | то же `it`, снимок |
| `requestJoin`: «вход в обход заявка не трогает» | Б-15 (слит) | `requestJoin` не стирает `outsider` | слит в «основания нет: заявка pending…, вход в обход не тронут» (`restore({ outsider: LISTED })`, `toStrictEqual`; G14) |
| `noteJoined`: «заявка при входе не меняется — ни отклонённая, ни ждущая» | Б-15 (слит) | `noteJoined` не стирает `request` | слит в «основания нет: вход в обход…, заявка не тронута» (`request: PENDING`; G15) и «основание появилось у исключённого… заявка не тронута» (`DECLINED`) |
| `noteJoined`: «основание появилось…», строка `в списке` | Б-6 | ветка `outsider === undefined` | строка `исключён` (она же ловит `!isOutsider()`; G8) |
| `approve`: «%s — REQUEST_NOT_PENDING», строка «заявка одобрена по основанию» | Б-6 | `by` гард не читает | строка «заявка уже одобрена» (organizer) |
| `exclude`: `expect(error.kind).toBe('conflict')` | Б-11 | `kind` Def | снимок `errors.md` |
| `noteLeft`: «вышел из группы (%s)», строка `в списке` | Б-6 | ветка `outsider === undefined` | строка `исключён` (G12) |
| `noteLeft`: «заявку выход не трогает» | Б-15 (слит) | `noteLeft` не стирает `request` | слит в «вышел из группы (исключён)…, заявка не тронута» (G13) |
| «вопросы»: `isAdmittedByOrganizer` × 5 строк | Б-2 | `status === 'approved' && by === 'organizer'` | потребитель `requestJoin` (поле `by`): «принятый организатором подал заявку снова…» (G2), «вышел и подал заявку снова при основании…» (G3, G4), «основание есть: заявка сразу approved/basis» (G3); строка `status` — эквивалентная мутация (у `pending` и `declined` нет `by`, G5) |
| «вопросы»: `isOutsider` × 3 строки | Б-2 | `outsider && !excludedAt` | потребитель `noteJoined`: «уже в списке и не исключён…» (G7), «исключён и вошёл снова…» (G6) |
| `group-participant.policy.test.ts`: «организатор и ментор школы одновременно — allowed» | Б-6 | `anyOf` | «организатор школы по списку — allowed» |
| `group-participant.policy.test.ts`: «%s — denied», строки «студент (роль GUEST)», «роль MENTOR вне списка школы», «автор курсов» | Б-6 | одна ветка «не организатор и не админ» | строка «ментор школы — denied» (G16) |

**stream-numerator**

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `nextNumber`: «вопрос ничего не меняет: снимок и версия прежние» | Б-15 | CQS: вопрос не пишет | `issue` — «первая выдача…» и «подряд: 10, 11, 12…» (N1, N3); мутация «вопрос пишет `lastNumber`» неправдоподобна: `state` вопроса доступен только на чтение |
| `issue`: утверждение `pullEvents() = []` | Б-9 | событий нет | `events: {}` в Def — тип запрещает |
| «StreamNumeratorAr.restore: запись с lastNumber: снимок тот же, версия прежняя» | Б-11 (круг) | `restore → snapshot` | якорь «записи без lastNumber…», «есть lastNumber…» |

**group-review и group-setup**

| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `group-review`: `describe('GroupReviewAr.restore и lastRequestedAt', () => {})` | мёртвый | пустой блок | — |
| `group-review`: `lastRequestedAt()` в двух тестах | Б-11 | однострочный геттер | `toStrictEqual` снимка с `requestedAt` |
| `group-setup`: `v.safeParse(GroupSetupArDef.state, …)` в «новая запись» | Б-8 / круг | снимок проходит схему | снимок `toStrictEqual` (якорей у `group-setup` нет) |

### Ф4 · корень stream, DQS/DCS (Sonnet): 370 → 236

Пути — от `platform/domain/src/stream/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-stream-root.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `alumni-review.dqs.test.ts`: «оба основания (выбрал «дальше», тема жива): в списке» | Б-6 | `bases.every(∈ ALUMNI_BASES)` | «только wants_to_continue (тему потока удалили): в списке» (AL4: роняет и его, и удалённый) |
| `alumni-review.dqs.test.ts`: «старая запись без completedAt берёт updatedAt» | Б-1 | `graduatedAt` | `student/student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt» (якорь Ф3, не тронут) |
| `alumni-review.dqs.test.ts`: «раньше не спрашивали, а срок не вышел — никого» | Б-12 | `toAsk(…, undefined)` = `due`, пустой `due` — та же ветка | «раньше не спрашивали — все, кому пора» (AL11) |
| `alumni-review.dqs.test.ts`: «„оставил" после вопроса: срок сдвинулся…» | Б-6 | `dueAt` из `reviewAnchor` внутри `toAsk` | «„оставить" двигает срок…» (`due`), «срок наступил после прошлого вопроса — спрашиваем» (AL1, AL9) |
| `group-admission.dcs.test.ts`: `requestJoin` «отклонённая заявка основания не даёт: повторная заявка снова ждёт решения» | Б-2 | `isAdmittedByOrganizer` у `declined` | `group-participant/group-participant.ar.test.ts`: «вышел и подал заявку снова при основании…» (мутация «без `by`»); `backend/stream/src/group-participant/group-facts.collector.test.ts`: «admittedByOrganizer: %s → %s» (строка «заявка одобрена по основанию, а не организатором») (перенос ссылки оркестратором: таблица вопроса снята соседним шагом как Б-2) (строка «отклонена»), «после отклонения новая заявка перезаписывает прежнюю…» |
| `group-admission.dcs.test.ts`: `noteJoined` «принятый организатором, ранее вошедший в обход: вход снимается, события нет» | Б-1 | снятие входа при `hasBasis` | `group-participant.ar.test.ts`: «основание появилось у исключённого: вход снимается, события нет, заявка не тронута» (строка «в списке» слита соседним шагом, Б-6); проводку организатора держит «принятый организатором — основание: тишина…» (G3) |
| `group-admission.dcs.test.ts`: `noteJoined` «одобрение по основанию (basis) само основания не даёт», «отклонённая заявка основания не даёт» | Б-2 | таблица `isAdmittedByOrganizer` | `group-participant.ar.test.ts`: «вышел и подал заявку снова при основании…» (мутация «без `by`»); `backend/stream/src/group-participant/group-facts.collector.test.ts`: «admittedByOrganizer: %s → %s» (строка «заявка одобрена по основанию, а не организатором») (перенос ссылки оркестратором: таблица вопроса снята соседним шагом как Б-2) (строки «одобрена по основанию», «отклонена») |
| `group-bases.dqs.test.ts`: `it.each` «%s — основание studying», строка `enrolled` | Б-21/Б-6 | `isInProgress` по статусам | `student/student.ar.test.ts` — таблица «вопросы» (`outcomeCategory`/`isInProgress`); строка `active` оставлена («живая запись — основание studying», B1) |
| `group-bases.dqs.test.ts`: «две живые записи в разных потоках — основание studying одно» | Б-12 | дубль основания | не может упасть: `some` даёт одно значение (B1 `every` роняют «все основания вместе», «живая запись») |
| `group-bases.dqs.test.ts`: `it.each` «заявка в потоке (%s) — оснований нет», строка `declined` | Б-6 | `isInProgress` у `declined` | строка `requested` оставлена («заявка в потоке — оснований нет»); таблица — `student.ar.test.ts` |
| `group-bases.dqs.test.ts`: «после одобрения заявка (active) даёт основание studying» | Б-1 | `approve` + `isInProgress` | `student.ar.test.ts`: «requested → active…» (`approve`); `active` → studying — «живая запись…» |
| `group-bases.dqs.test.ts`: `it.each` «%s с выбором %s — wants_to_continue…», строки `advanced/wants_repeat`, `not_advanced/wants_repeat` | Б-2/Б-6 | `wantsToContinue` по выбору | `student.ar.test.ts`: «wantsToContinue: %s, выбор %s»; строка `advanced/wants_next` оставлена (независимость от удалённой темы, B11) |
| `group-bases.dqs.test.ts`: `it.each` «%s без выбора (%s) — только graduate…», строки `not_advanced/undecided`, `advanced/undefined` | Б-2 | `holdsAlumniBasis` по исходам | `student.ar.test.ts`: «holdsAlumniBasis: %s, решение «%s» → %j»; оставлен `advanced/undecided` («выпускник без выбора — graduate…») |
| `group-bases.dqs.test.ts`: `it.each` «убранный организатором выпускник (%s, выбор %s)…», строки `advanced/undecided`, `not_advanced/wants_repeat` | Б-2 | решение `removed` у `holdsAlumniBasis`/`wantsToContinue` | `student.ar.test.ts`: «holdsAlumniBasis…», «wantsToContinue: %s, выбор %s, решение %s → %j»; оставлена `advanced/wants_next` — проводка обоих оснований через `holdsAlumniBasis`, а не `isGraduate` (B5: до 3, после 1) |
| `group-bases.dqs.test.ts`: `it.each` «решение «оставить» (выбор %s) основания не меняет» (2 строки) | Б-2 | `kept` не снимает основания | `student.ar.test.ts`: «holdsAlumniBasis…» и «wantsToContinue … решение %s» (строки `kept`) |
| `group-bases.dqs.test.ts`: «решение «убрать» — на записи: другая запись-выпускник человека основание держит» | Б-6 | `some` по записям | «все основания вместе» (B3 `every` роняет) |
| `group-bases.dqs.test.ts`: `it.each` «роли школы %s — school_role без записей», строки `MENTOR`, `ORGANIZER` | Б-6 | `schoolRoles.length > 0` | оставлена строка `MENTOR, ORGANIZER` (B6: роняет и её, и «все основания вместе») |
| `group-bases.dqs.test.ts`: «ушедший оснований не даёт» | Б-2 | пустые основания у `abandoned` | `student.ar.test.ts` — таблица «вопросы»; `abandoned` остаётся в «решение организатора — основание само по себе» |
| `group-bases.dqs.test.ts`: «заявку участника принял организатор — основание organizer_decision, без записей и ролей» | Б-6 | `admittedByOrganizer` | «решение организатора — основание само по себе: у ушедшего с потока остаётся» (B7) |
| `group-bases.dqs.test.ts`: «записей и ролей нет — оснований нет» | Б-12 | пустой набор | «заявка в потоке — оснований нет» (`hasBasis false`, B8) |
| `group-exclusions.dqs.test.ts`: «ушёл из обоих потоков (A и B) — одна цель исключения» | Б-6/Б-12 | одна цель при двух записях | не может упасть (одна цель на пользователя); ветка исключения — «запись выбыла, оснований нет» (E2) |
| `group-outsiders.dqs.test.ts`: «одобрение по основанию (basis) и отклонённая заявка основания не дают — виден» | Б-2 | таблица `isAdmittedByOrganizer` | `group-participant.ar.test.ts`: «вышел и подал заявку снова при основании…» (мутация «без `by`»); `backend/stream/src/group-participant/group-facts.collector.test.ts`: «admittedByOrganizer: %s → %s» (строка «заявка одобрена по основанию, а не организатором») (перенос ссылки оркестратором: таблица вопроса снята соседним шагом как Б-2); проводку держит «принятый организатором — основание…» (O2) |
| `group-outsiders.dqs.test.ts`: «кандидатов нет — список пуст» | Б-12 | `flatMap/sort` по пустому | не нужно: ветки нет |
| `own-student.dqs.test.ts`: «записей нет — undefined» (`inStream`) | Б-12 | пустой цикл | «записи другого потока не берёт — undefined» (та же ветка `return newest`) |
| `own-student.dqs.test.ts`: «единственная запись потока — она сама» | Б-6 | `newest === undefined` | «среди записей разных потоков выбирает запись нужного» (W1, W2) |
| `own-student.dqs.test.ts`: «записей нет — пусто» (`ordered`) | Б-12 | `sort` пустого | не нужно: ветки нет |
| `passed-modules.dqs.test.ts`: `it.each` «запись в статусе %s — не пройден» (`unfinished`, `enrolled`, `active`, `abandoned`) | Б-21/Б-6 | `isPassed` по статусам | `student.ar.test.ts` / `student.rules.test.ts` — таблица исходов; оставлена строка `not_advanced` как отдельный `it` (M1: до 6, после 1) |
| `passed-modules.dqs.test.ts`: «прошёл один модуль, второй не завершил — только пройденный» | Б-6 | фильтр `isPassed` + поиск потока | «запись с исходом «не пройден» — модуль не пройден» (M1), «пройден другой модуль» (M2) |
| `school-day.test.ts`: «зона школы — не зона процесса: Токио (UTC+9)» (`startOf`) | Б-6 | зона в `startOf` | «зона школы решает момент: Токио…» (`startOfDayAfterMonths` идёт через `startOf`) |
| `school-day.test.ts`: «граница года» (`startOf`) | Б-6 | `parseLocal` | не свой код (`LocalZone.parseLocal`, `kernel/src/local-zone.test.ts`) |
| `school-day.test.ts`: `it.each` «… — undefined», строки «не дата» (`завтра`), «пустая строка» | Б-6 | `DAY_RE` | оставлена «дата со временем» (якорь `$`, Z6) и «несуществующий день», «месяц 13», «29 февраля в невисокосный» |
| `school-day.test.ts`: `it.each` DST, строка `America/Santiago` | Б-6 | двоичный поиск | `America/Havana` (правое окно, Z1/Z17), `Asia/Beirut` (левое окно, Z18) |
| `school-day.test.ts`: «начало дня школы → этот день», «23:59:59.999 местного → ещё тот же день», «00:00 местного → уже следующий день», «старый поток со временем (12:00 UTC…)» (`dayOf`) | Б-6/Б-1 | границы `formatInput` | `kernel/src/local-zone.test.ts` (границы суток зоны); собственная логика `dayOf` (срез + зона) — «20:00 UTC … следующий день», «Орал/Токио», «круг» |
| `school-day.test.ts`: «0 дней — начало дня самого момента» | Б-6 | `shiftDay(…, 0)` | «день момента + N дней…» (Z14) |
| `school-day.test.ts`: «день момента + N месяцев → полночь местного времени того дня» | Б-6 | базовый сдвиг | «переход через границу года», «конец месяца подрезается», «Токио» (все идут через тот же `shiftMonths`) |
| `school-day.test.ts`: `it.each` «срок %p — не положительное целое…», строки `-1`, `NaN` | Б-6 | `months < 1`, `isInteger` | строки `0` (`< 1`, Z9) и `1.5` (`isInteger`, Z8) |
| `school-student.dqs.test.ts`: `isStudent` — `new SchoolStudentDqs([], …)` (одна из двух проверок `it`) | Б-12 | пустой набор | остаётся `[REC_A2]` (абандон) — та же ветка `length > 0` (SS4) |
| `school-student.dqs.test.ts`: `isStudentOf` — проверка `SCHOOL_B` | Б-6 | `length > 0` | `SCHOOL_A`/`SCHOOL_C` (SS5) |
| `school-student.dqs.test.ts`: «только выбывшая запись в школе A — не студент школы A» | Б-6 | `live()` внутри `liveIn` | «liveIn — живые записи потоков школы» (SS2: до 2, после 1 — роняет его) |
| `session-switch.dcs.test.ts`: «у B уже живое занятие (reused): открытое по-прежнему одно, changed пуст» | Б-6 | `changed` пуст при чужих закрытых | «у других записей открытых занятий нет: changed пуст…»; `reused` — ветка `Ar.startSession`, у DCS своей нет |
| `snapshot-diff.dqs.test.ts`: «оба снимка пусты: changed=false» | Б-12 | `Object.values(...).some` по пустому | «идентичные снимки: changed=false, всё пусто» (непустые снимки — строже) |
| `snapshot-diff.dqs.test.ts`: «удалён урок целиком: lessons.removed и его шаги в steps.removed» | Б-6 | `lessons.removed`, `steps.removed` | «из непустого в пустой…» (N2, N17) — те же строки кода, зеркало «добавлен новый урок» |
| `snapshot-diff.dqs.test.ts`: «добавлен в конец: index — позиция в новом, moved пуст» | Б-6 | `steps.added` index | «добавлен в середину…» (стрőже: чужие шаги сдвинуты) |
| `snapshot-diff.dqs.test.ts`: «удалён и добавлен под новым id на то же место: removed + added» | Б-6 | комбинация `removed`+`added` | «удалён…», «добавлен в середину…» — отдельных веток нет |
| `snapshot-diff.dqs.test.ts`: «дубликат stepId в новом снимке не даёт added» | Б-6 | `StepOrder` первое вхождение | переписанное «дубликат stepId в старом снимке…» (тот же `StepOrder` для обоих снимков) |
| `snapshot-diff.dqs.test.ts`: «детерминизм: повторный расчёт даёт тот же moved, входы не меняются» | Б-16 | идемпотентность, входы не мутируются | повтор не может упасть (чистая функция); «входы не меняются» — `stream-content-sync.dcs.test.ts`: «plan не меняет переданный снимок» |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «добавлен в конец, pivot — последний: newlyAhead» | Б-6 | `before=false` | «добавлен после pivot: newlyAhead» |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «перенос в другой урок не меняет сторону: списки пусты» | Б-6 | урок в `shiftsAround` не читается | «шаг переставлен, но остался по ту же сторону pivot» (N15b) |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «удалённый шаг не попадает ни в один список» | Б-12 | цикл идёт по `newer.steps` | не может упасть: удалённых там нет |
| `snapshot-diff.dqs.test.ts`: `shiftsAround` «снимки идентичны: списки пусты» | Б-6 | `continue` без пересечения | «шаг переставлен, но остался по ту же сторону pivot» (N15, N12) |
| `step-completion.dcs.test.ts`: «шаг вне потока без занятия — STUDENT_STEP_NOT_IN_STREAM (раньше «нужно занятие»)» | Б-6 | порядок: место шага раньше `student.completeStep` | «шага нет в потоке…» (C1: до 2, после 1) |
| `step-completion.dcs.test.ts`: «запись закрыта (исход поставлен) — STUDENT_STUDY_CLOSED, «хвост» не выдаётся» | Б-1/Б-2 | `STUDY_CLOSED` раньше «повторa» | `student/student.ar.test.ts` — «запись abandoned не живая — STUDENT_STUDY_CLOSED…» и «живость проверяется раньше повтора…» (decisions-stream-student, M); проводку ошибок DCS держит «шаг в потоке, но студенту не выдан» (C10) |
| `step-completion.dcs.test.ts`: «последний шаг публикует programFinished один раз; повтор — already_completed без события» | Б-1 | события и `program_end` | `student.ar.test.ts`: «последний шаг → finished: … programFinished и sessionClosed — по одному», «повтор последнего шага → STUDENT_SESSION_REQUIRED…»; уровень `stream` — «stream: последний шаг потока» |
| `step-completion.dcs.test.ts`: «B зачтён: после перехода на C отметка C проходит без STEP_NOT_CURRENT» | Б-6 | `currentStepId` после перехода | «B зачтён синхронизацией: отметка A — текущий C…» (C7, C12) |
| `step-completion.dcs.test.ts`: «предпоследний закрыт, последний зачтён — stream и programFinished» | Б-6 | `firstOpenAfter` → `undefined` | «все дальнейшие шаги зачтены — уровень stream» (C7, C12) |
| `stream-content-sync.dcs.test.ts`: `it.each` «%s без шагов — not_started…», строка `active` | Б-6 | `hasNoSteps` | оставлена `enrolled` с проверкой `status` в payload (статус по умолчанию не ловил подмену константы) |
| `stream-content-sync.dcs.test.ts`: «7: перенесён в другой урок…», «8: перенесён, порядок относительно текущего прежний», «11: шаг перешёл «после текущего» → «перед текущим»», «12: текущий шаг перенесён и остался текущим» | Б-1 | классификация сторон `shiftsAround` | `snapshot-diff.dqs.test.ts` — «пересёк «вперёд → назад»/«назад → вперёд»», «шаг переставлен, но остался по ту же сторону pivot» (N12, N15); `behind` и зачёт — «2: шаг добавлен перед текущим…» |
| `stream-content-sync.dcs.test.ts`: «13б: удалён текущий и добавлен под новым id — блокер» | Б-6 | `pivotInNew === null` | «3: удалён текущий (последний) шаг…» (D5) |
| `stream-content-sync.dcs.test.ts`: «14: удалён пройденный — не блокер, запись остаётся, computeProgress её не считает» | Б-6/Б-1 | `removedPassed` + прогресс | «13а: …removedPassed и behind» (D17); счёт — `student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются» |
| `stream-content-sync.dcs.test.ts`: «15: добавлен перед текущим, у студента запись issued — становится completed с пометкой» | Б-1 | `creditStep` по существующей записи | `student.ar.test.ts`: «запись issued — становится completed с пометкой, issuedAt не трогается» |
| `stream-content-sync.dcs.test.ts`: «16: только переименования — renamed, affected пуст, changed=true, поток обновлён» | Б-1/Б-6 | `renamed`, замена снимка | `snapshot-diff.dqs.test.ts`: «переименование проекта и урока…»; замена — «лишний id в подтверждении…» (D23: до 8, после 3) |
| `stream-content-sync.dcs.test.ts`: «17: снимки идентичны — changed=false, ни студентов, ни события» | Б-1/Б-6 | пустой diff, `unchanged` | `snapshot-diff.dqs.test.ts`: «идентичные снимки…»; идемпотентность — «19: повторный apply…» |
| `stream-content-sync.dcs.test.ts`: `it.each` «18: поток %s — refused…», строка `archived` | Б-21 | `canSyncContent` = `from` Def | оставлена `completed` (D1) |
| `stream-content-sync.dcs.test.ts`: «19: повтор со старым списком подтверждения — успех без изменений» | Б-6 | `affected` пуст → подтверждение не нужно | «19: повторный apply…» |
| `stream-content-sync.dcs.test.ts`: `it.each` «%s не попадает в план…», строки `advanced`, `not_advanced` | Б-21 | `isInProgress` по статусам | оставлен `abandoned` (D3) |
| `stream-content-sync.dcs.test.ts`: «смесь: зачёт получает только идущий, терминальный не меняется» | Б-6 | `apply` по `plan.students` | «ушедший не попадает в план…» (D3) |
| `stream-content-sync.dcs.test.ts`: «верный набор в другом порядке — принимается» | Б-6 | `Set` подтверждения | «лишний id в подтверждении — принимается…» (D12) |
| `stream-content-sync.dcs.test.ts`: «affected пуст, подтверждение пустое — принимается», «affected пуст, но подтверждён лишний id — принимается, студент не меняется» | Б-6 | `behind.length === 0 → continue` | «1: шаг добавлен в конец — tail…» (apply без подтверждения, D13) |
| `stream-content-sync.dcs.test.ts`: «успех: поток публикует contentSynced со счётчиками, у студентов событий нет» | Б-1 | событие `Stream.replaceContent` | `stream/stream.ar.test.ts`: «из %s: пишет снимок, version растёт, событие contentSynced со счётчиками» (файл соседнего шага; зависимость — см. «Сомнения») |
| `stream-group-recipients.dqs.test.ts`: «несколько организаторов и ментор — все по разу» | Б-6 | порядок/состав | «организатор и ментор потока — оба, организаторы первыми» (R3) |
| `stream-group-recipients.dqs.test.ts`: «организатор в списке повторён — один получатель» | Б-6 | `includes` | «ментор потока — он же организатор» (R1) |
| `stream-group-recipients.dqs.test.ts`: «организаторов нет — только ментор потока», «потока и организаторов нет — пусто» | Б-12 | `[]` в `spread`/цикле | ветки нет; «потока нет — только организаторы» (R2) |
| `stream-launch.dcs.test.ts`: «поток переходит в active» | Б-6 | вызов `stream.activate` | «поток не в наборе — STREAM_NOT_ENROLLING…», «первого шага в потоке нет — поток активен…» (L6) |
| `stream-lesson-steps.dqs.test.ts`: «несколько уроков — ключ lessonId каждого» | Б-6 | цикл по урокам | «шага, которого курс не отдал, нет; урок без шагов…» (два урока в одном `it`) |
| `stream-members.dqs.test.ts`: «факт по каждому студенту: статус, settled, inProgress, neverStarted» (`facts`, 6 статусов) | Б-21/Б-6 | поля `StreamStudentFact` | слит в «facts — все записи потока…» (`neverStarted` и `userId` добавлены в проекцию; K1–K3 ловит) |
| `stream-members.dqs.test.ts`: «заявок нет — пусто» (`requests`) | Б-12 | `filter` пустого | «только ждущие заявки…» (K5) |
| `stream-members.dqs.test.ts`: «запись на студента, порядок входа, hoursSinceLastActivity» | Б-6 | `map` по участникам | «студент без шагов…», «вернувшийся…» (K17) |
| `stream-members.dqs.test.ts`: «есть шаги — hasActivity true» | Б-6 | `lastActivityAt !== undefined` | «hasActivity — по шагам, activeSince его не даёт» (K14) |
| `stream-members.dqs.test.ts`: «терминальные статусы — всегда on_track» (3 строки) → один `it` с `abandoned` | Б-21 | `isInProgress ? lagOf : on_track` | строка `abandoned` (K11) |
| `stream-members.dqs.test.ts`: «медиана: on_track по времени, но отстаёт на 30%+ → lagging» | Б-6 | порог `pace` | «lagReason…» (pace), «вернувшийся…» (K19) |
| `stream-members.dqs.test.ts`: «без шагов, activeSince 10 часов назад — отсчёт от activeSince», «activeSince раньше последнего шага — отсчёт от шага» | Б-1 | `idleSince` | `student.ar.test.ts`: `describe('idleSince')` — «шаг позднее activeSince», «activeSince позднее шага», «только activeSince — он; только шаг — шаг»; проводку `idleSince` (а не `lastActivityAt`) держит «вернувшийся…» (K9) |
| `stream-members.dqs.test.ts`: `describe` «занятие (ФР-17)»: «начатое занятие без отметки шага — не отстаёт», «только занятие, шагов нет — часы от занятия» | Б-1 | сессия в `lastActivityAt` | `student.ar.test.ts`: «lastActivityAt — максимум по шагам и lastActionAt занятий, в том числе закрытых» |
| `stream-progress.dqs.test.ts`: «пустой поток — пустой список», «пустой поток — нули» | Б-12 | `flatMap/filter` пустого | ветки нет |
| `stream-progress.dqs.test.ts`: «зачисленный без шагов — учится, не отстаёт» | Б-1 | 0 часов, 0%, `enrolled` | `stream-members.dqs.test.ts`: «студент без шагов — on_track, 0 часов»; `student-progress.dqs.test.ts`: «пустой снимок — 0/0, 0%» |
| `stream-progress.dqs.test.ts`: «отставание не пересчитывается: lag строки равен записи `StreamMembersDqs.roster`» | Б-11 | ожидание из того же прод-кода | «строка на студента потока…» (литерал `lag`), порядок и «⏳ побеждает 🛑» (сырой `lag` остаётся) |
| `stream-progress.dqs.test.ts`: «считаются только шаги снимка: пройденный шаг вне снимка не прибавляет прогресс» | Б-1 | `computeProgress` по снимку | `student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются»; передачу снимка — «строка на студента потока…» (`total: 4`) |
| `stream-progress.dqs.test.ts`: `it.each` standing — `critical`, `awaiting_outcome`, `lagging`, `on_track`, `passed`, `not_mastered`, `unfinished`, `left` | Б-6/Б-2 | `standingOf` | `lag.lagLevel`-метки держит «critical → awaiting_outcome → lagging → on_track → завершённые» (P4, P5, P12, P14, P15); `left` — «уход — left…»; `awaiting_outcome`, `passed` — «⏳ побеждает 🛑», «итог поставлен — passed…»; знаки исходов — `student.ar.test.ts` «исход not_advanced — знак not_mastered» и строки выше этой таблицы («итог поставлен — passed…», «счётчики…») |
| `stream-progress.dqs.test.ts`: «⏳ побеждает ⚠️…» | Б-6 | `awaitsOutcome` раньше `lagLevel` | «⏳ побеждает 🛑…» |
| `stream-progress.dqs.test.ts`: «пустой снимок: у учащегося нет «пройдено всё»…» | Б-1 | `total > 0` в `awaitsOutcome` | `student-progress.dqs.test.ts`: «пустой снимок — не ждёт, даже когда шаги студента пройдены» (S20); `progress` 0/0 — «пустой снимок — 0/0, 0%» (S1) |
| `stream-progress.dqs.test.ts`: «инвариант: total = studying + left + passed + notMastered + unfinished» | Б-16 | сумма счётчиков | следует из литералов «счётчики…»; сам по себе не может упасть там, где они зелёные (P7, P8: до 2/0, после 1/1) |
| `stream-progress.dqs.test.ts`: «студент другого потока в сводку не входит» | Б-6 | `total` по строкам | слит в «счётчики…» (чужой студент во входе, `total` 11; P18: до 1, после 1) |
| `student-progress.dqs.test.ts`: «0/4 — только начал» | Б-6 | `completed 0` | «3/4 — многопроектный» |
| `student-progress.dqs.test.ts`: `computeStepTimeStats` «нет шагов» (`timing([], WHOLE)`), «границы» — `stats(20)` | Б-12/Б-6 | пустой цикл; `deep` | «незавершённые шаги пропускаются», `stats(15)` |
| `student-progress.dqs.test.ts`: `describe` «время шага по занятиям (Р-6)»: «шаг без занятий не учитывается: не ноль, а вне статистики, медиана null» | Б-1/Б-6 | `studyTimeOf === undefined → continue` | `student.ar.test.ts`: `describe('StudentAr.studyTimeOf (Р-6)')`; `continue` — «незавершённые шаги пропускаются: все нули» |
| `student-progress.dqs.test.ts`: «медиана двух шагов (1 и 5 минут) — 3» | Б-1 | чётная медиана | `student/duration-sample.test.ts`: «чётное число — среднее двух центральных…» |
| `student-progress.dqs.test.ts`: `awaitsOutcome` «часть шагов снимка не выдана — не ждёт» | Б-6 | `completed === total` | «шаг выдан, но не пройден — не ждёт» |
| `student-progress.dqs.test.ts`: `awaitsOutcome` «пройденный шаг вне снимка не засчитывается: A–C и чужой шаг — не ждёт» | Б-1 | `computeProgress` по снимку | «частичный снимок: шаги чужих проектов не считаются» (S2) |
| `student-progress.dqs.test.ts`: `it.each` «итог поставлен (%s) — не ждёт» (`not_advanced`, `unfinished`), «ушёл из потока — не ждёт» | Б-21 | `isInProgress` | остался один «итог поставлен — не ждёт…» (`advanced`, S21: до 4, после 1) |
| `student-progress.dqs.test.ts`: «последний шаг зачтён синхронизацией — ждёт итога: состояние, а не событие» | Б-6 | `completed` по `credit` | «computeProgress считает помеченный шаг завершённым» (S22) |
| `student-progress.dqs.test.ts`: «в снимок добавили шаг — снимается; после его прохождения возвращается» | Б-16 | «состояние, а не событие» | не может упасть: чистая функция без памяти (проверяет `total`/`completed`, как «шаг выдан, но не пройден») |
| `student-progress.dqs.test.ts`: `buildStepHistory` «нет шагов — пустая история» | Б-12 | `map` пустого | ветки нет |
| `student-progress.dqs.test.ts`: `buildStepHistory` «studyMs — то же время, что у studyTimeOf…» | Б-1/Б-11 | `studyTimeOf` | `student.ar.test.ts`: `StudentAr.studyTimeOf (Р-6)`; проводку — «завершённый в занятии шаг…» (S28) |
| `student-progress.dqs.test.ts`: `buildStepHistory` «шаг без занятий — studyMs пусто, но даты есть» | Б-6 | `completedAt`/`studyMs` passthrough | «выданный, но не завершённый шаг…» |
| `stream-topic-leavers.dqs.test.ts`: «тема жива, других оснований нет — предупреждают» | Б-6 | `toWarn` не читает тему | «выбравший «дальше» не получает ничего…» (поток с живой темой, Y2, Y5); «потока без темы тоже…» |
| `student-reinstatement.dcs.test.ts`: «записей шагов нет, первый шаг снимка — текущий: он выдан в at» | Б-1 | выдача шага при `reinstate` | `student.ar.test.ts` — `reinstate` (шаг выдаётся, если записи нет); ветка DCS «текущий в снимке» — «текущий шаг в снимке…» (V1) |
| `student-reinstatement.dcs.test.ts`: «записей шагов нет, текущий вне снимка — выдан первый шаг снимка» | Б-6 | поиск первого открытого | «текущий вне снимка, ни один шаг не завершён — выдан первый шаг снимка» (V3) |
| `stream.module.student.test.ts`: «контракт не экспортирует классы и DQS (D-45)» (27 имён вручную) | Б-16 | закрытый список имён | заменён общим инвариантом, см. «Переписанные» |

### Ф4 · правки по ревью (Sonnet): 1134 → 1134, kernel 22 → 23

Пути — от `platform/domain/src/`; буква в скобках — мутация из отчёта шага `inventory/f4/decisions-review-fixes.md`.

По ревью Ф4 (`inventory/f4/review-merged.md`). Возвращено 15 строк таблицы «Возвращённые» (16-я, `topic.announcedAt`, снята повторным ревью: метку держит снимок) (Policy: `isSelf`, `canComplete`, `canMarkAbandoned`, `canReinstate`, `canDecideRequest`, `canCreate`, `isRespondent`, «субъект окна» ×2; `streamOpen`/`streamRunning`, `isMember`, INVALID_ANSWER «неизвестный код», `local-zone` «пробел вместо T», «записей нет — ok» ×4, `isCreatedAfter` «одновременно», `topic.announcedAt`) — каждый роняет своя мутация, таблица «Возвращённые» отчёта шага. Б-13: удалены `UserAr.isMentor()` (вызовы в тестах `runners/assembly` и `user.school-roles` заменены на `hasRole('MENTOR')` — тестам сканер D-OS-12 это разрешает) и четыре геттера `ReviewAr`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто / почему не нужно |
|---|---|---|---|
| `questionnaire/questionnaire/questionnaire.marks.test.ts`: «state: %s — service во всех ветвях» (`warnedAt`, `continueInvitedAt`) | В-1 (урок 15) | `F.service` верхнего уровня | снимок: `docs/state/open-school/questionnaire/questionnaire.md`, «Служебные поля» обоих вариантов `in_progress` |
| `stream/student/student.marks.test.ts`: «state: notices» | В-1 (урок 15) | `F.service` у `notices` | снимок: `docs/state/open-school/stream/student.md`, «Служебные поля» → `notices`. Оставлен «studySessions[].remindersSent» (вложенное, в снимке нет — «Дыра снимка») |
| `stream/stream/stream.input.test.ts`: «null у %s — «очистить», схема принимает», строки `goal`, `result`, `rules`, `targetAudience`, `additional`, `venue`, `enrollmentKey` | Б-8 | приём `null` необязательным полем | тип поля `editStream` виден в снимке (`docs/state/…/edit-stream`); разбор — фреймворк |
| `stream/stream/stream.input.test.ts`: «%s: null — отказ», строки `title`, `description`, `startDate` | Б-8 | отказ `null` у обязательных | то же |
| `stream/group-review/group-review.ar.test.ts`: «пустой круг» — проверки `v.safeParse(…state…)` и `lastRequestedAt()` (из `it`, не весь `it`) | Б-8, Б-11 | форма записи; геттер = поле | `GroupReviewArDef.state` — фреймворк; `lastRequestedAt` — `backend/stream/src/group-review/job/request-group-review.job.test.ts`: «повторный прогон в тот же день и до срока пуст» (мутация P); как в `group-setup`: «новая запись…» |
| `peer-review/review-campaign/review-campaign.state.test.ts`: строки «контекст stream_fate», «пустой participants (адресат только ментор)» | Б-8 | приём валидной записи | разбор — фреймворк; отказы прежней формы (якорь «ReviewCampaignState — форма») остались: `stream_ended`, `exit`, списочные `participants` |
| `user/user/user.ar.test.ts`: describe «вопросы о ролях» → «isMentor: MENTOR среди нескольких ролей…» | Б-13 | `UserAr.isMentor()` | метод удалён (вызовов вне тестов нет); `hasRole` — `user.ar.test.ts` по ролям `addRole`/`removeRole` |
| `course/module-prerequisite.dqs.test.ts`: «входной модуль — допущен без пройденных модулей» | Б-5 | ветка «входной» (`prevModuleId === undefined`) | «входной модуль — запись модуля не нужна, допущен» — мутация b роняет только его; сильнее (без записей модулей) |
| `course/module-prerequisite.dqs.test.ts`: «предыдущий пройден — запись модуля не нужна, допущен» | Б-5 | ветка «пройден решает до поиска записи» | слит с «предыдущий модуль пройден — допущен», который теперь с `modules = []` (мутации a, a2); имя сохранено — на него ссылается `summary.md` (якорь, строки 277–280) |
| `course/module-prerequisite.dqs.test.ts`: «первый в порядке файла из курсов, включающих модуль» (describe «выбор курса (Т18)») | Б-1 | порядок `firstIncluding` | `course/module-courses.dqs.test.ts`: «несколько курсов с модулем: первый в порядке файла, статус не важен» (мутация d); проводку (любой статус, `firstIncluding`, а не `firstPublishedIncluding`) держит оставленный «архивный первый в файле решает» (мутация c) |
| `peer-review/review/review.ar.ts`: геттеры `campaignId`, `scopeId`, `direction`, `authorOutcome` | Б-13 | — | вызовов нет нигде (`tsc --noEmit` после удаления чист; тестов на них не было). Оставлены геттеры с вызовами: `authorId`, `recipientId` (`get-campaign-recipients`, `get-my-campaigns` через `ReviewFact`, `review.json-repo.test.ts`), `text` (`get-my-review.uc.ts`) |
| `stream/stream/stream.marks.test.ts`: «служебное: topic.announcedAt» (файл удалён) | В-1 | вложенный `F.service` у `topic.announcedAt` | снимок `docs/state/open-school/stream/stream.md`: у `topic` «внутри: служебное»; снятие метки роняет `bun run docs:gen --check` (мутация O) |
| `stream/student/student.marks.test.ts`: «state: studySessions[].remindersSent» (файл удалён) | В-1 | вложенный `F.service` | снимок `docs/state/open-school/stream/student.md`: у `studySessions` «внутри: служебное»; снятие метки роняет `docs:gen --check` |

### Ф5 · массовый проход `backend/` (по признакам § 6.3): 1310 → 1253

Разметка — `inventory/f5/markup.md` (flash); из 72 кандидатов разметки взяты 50 после сверки оркестратором (список — `inventory/f5/prompt-mass.md`), остальные 22 — суждением по модулям: `fetch` и ошибка фасада как ответ UC, `Err` чужого UC в ER (лог, oplog), ветка Job «порт не привязан», своя схема входа (`min(1)`), «версия расходится» и «версия совпадает». Пути — от `backend/`.

| Признак | Тесты | Что защищал → почему не нужно |
|---|---|---|
| Б-9, `UNAUTHORIZED` (В-1) | 37 `it` в `*.uc.test.ts`: `course` — `get-snapshot-steps` (`it.each` студент, автор, гость); `questionnaire` — `answer`, `get-questionnaires-by-user`, `get-respondent-view`, `go-back`, `keep-answer`, `skip-clarification`; `stream/group-participant` — `accept-group-join`, `accept-outsider-leave`, `approve-join-request`, `decline-join-request`, `exclude-outsider`, `get-group-invite`, `get-group-join-request`, `list-group-outsiders`, `list-group-reactions` (×3 по `for` реакций), `list-school-organizers`, `request-group-join`; `stream/stream` — `edit-stream`, `get-stream-enrollment-key`, `get-stream-progress`, `list-abandonment-recipients`, `list-course-mentors`, `list-stream-group-exclusions`, `list-stream-group-recipients`, `list-stream-mentors`, `list-stream-topic-places`, `list-topic-warning-recipients`, `sync-stream-content`; `stream/student` — `accept-group-leave`, `list-group-exclusions`; `user` — `join-community`, `leave-community` (`it.each` админ, наставник); `wish` — `cancel-wish`, `create-course-wish`, `create-module-wish`, `list-user-wishes` | допуск по `callers` — фреймворк (`use-case-from-def`), `callers` UC — в снимке `docs/state/open-school/<m>/` (`docs:gen --check`) |
| Б-9, исключение порта → `SERVER_INTERNAL` | `course/src/course/uc/get-course.uc.test.ts` «сбой репозитория — SERVER_INTERNAL…», `course/src/module/uc/get-module-snapshot.uc.test.ts` «сбой репозитория модулей…», `wish/src/wish/er/fulfill-wish.er.test.ts` «сбой вызова (исключение)…», `wish/src/wish/er/invite-wishers.er.test.ts` «сбой потоков (исключение)…» | обёртку исключения в `SERVER_INTERNAL` делает фреймворк; `Err` чужого UC в тех же ER остался (своя ответственность ER) |
| Б-9, «версия не прислана» | `stream/src/stream/uc/edit-stream.uc.test.ts`, `…/sync-stream-content.uc.test.ts`: «expectedVersion не передан — сверки нет» | сверку `expectedVersion` делает фреймворк UoW; «версия расходится» в тех же файлах — к суждению |
| Б-8, значения своего `picklist`, схема выхода (Р-4) | `stream/src/student/uc/complete-student.uc.test.ts` «исход abandoned не принимается», `…/mark-abandoned.uc.test.ts` «причина voluntary не принимается», `user/src/user/uc/join-community.uc.test.ts`, `…/leave-community.uc.test.ts` «ключ вне списка — INPUT_VALIDATION», `questionnaire/src/questionnaire/uc/get-respondent-view.uc.test.ts` «выход проходит схему выхода Def» | значения `picklist` входа (`F.picklist(['inactivity','by_mentor'])`, `MODULE_OUTCOMES`, `UserCommunityName`) — объявление Def в снимке, разбор — фреймворк; схема выхода `get-respondent-view` — не Б-8 (литералы `v.literal(true)` вида вопроса снимок не ловит): её держит возвращённый `get-respondent-view.uc.test.ts`: «на втором вопросе с «Другое» в ожидании уточнения: withText, clarifying и hasPrevious проходят схему выхода» (`8ad9d92`) |
| Б-7, `callers` и состав | `user/src/user/uc/get-users-by-ids.uc.test.ts` «без пользователя-актора (%s) — отвечает» (система, гость); `dossier/src/dossier.module.test.ts` (файл: состав пустого модуля) | `callers` и состав модуля — снимок `docs/state`, `arch:check` |

### Ф5 · `backend/stream/src/student` (Sonnet): 238 → 166

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-stream-student.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `approve-enrollment-request`: `it.each` «сам подавший заявку» / «ментор чужого потока» (2 из 3 строк) | Б-1 | Policy: чужие и сам студент не решают по заявке | `student.policy.test.ts`: `canDecideRequest` «сам студент — denied», «админ, не ментор потока — denied» (A, B, C); в UC остаётся строка «админ» (проводка Policy в Def) |
| `approve-enrollment-request`: «первый шаг выдан в момент одобрения: через 5 дней getStudentInactivity = 5…» | Б-1 / Б-5 (сквозь два UC) | `activeSince` ставится при одобрении и от него считаются дни | `Ar`: «requested → active … activeSince = at» (K), «idleSince > activeSince …», «activeSince без шагов — отсчёт от activeSince» (M, R) |
| `decline-enrollment-request`: `it.each` «сам подавший заявку» / «ментор чужого потока» (2 из 3 строк) | Б-1 | то же | то же, `canDecideRequest` (A, B, C); в UC остаётся «админ» |
| `decline-enrollment-request`: строка `it.each` `'   '` | Б-6 | `trim` + `nonEmpty` на причину | строки `''` и `'\n\t '` (V1, V2) |
| `decline-enrollment-request`: «после отклонения enrollStudent создаёт новую запись requested…» | Б-1 / Б-5 | повторная заявка после отклонения идёт новой записью без `declineReason` | `student.rules.test.ts`: `noPendingRequest` «отклонённая заявка в этом потоке — ok» (X6); `Ar`: «StudentAr.request (заявка в идущий поток)» — запись создаётся заново |
| `accept-group-leave`: «живая запись: событие leftGroup, статус не меняется» | Б-6 | событие на живой записи | «две живые записи в двух потоках школы…» — надмножество (события, статусы, версия) |
| `accept-group-leave`: «выбывший: пустой успех» | Б-1 | `liveIn` не берёт выбывших | `school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» (I) |
| `accept-group-leave`: «записи у пользователя нет — пустой успех» | Б-12 | пустой список записей | мутации нет: цикл по пустому списку; «живая запись в потоке другой школы» держит пустой исход |
| `complete-step`: `it.each` 4 статуса → `STUDY_CLOSED` (3 строки `advanced`/`not_advanced`/`unfinished`) | Б-1 | живость проверяет `isInProgress()` | `Ar`: «запись abandoned не живая — STUDENT_STUDY_CLOSED», «живость проверяется раньше повтора: …advanced…»; в UC остаётся `abandoned` |
| `complete-step`: «занятия нет — STUDENT_SESSION_REQUIRED» | Б-1 (один отказ Ar на метод) | занятие обязательно | `Ar`: `completeStep — занятие` ×4 (J1) |
| `complete-step`: «шаг выдан, но текущий другой — STEP_NOT_CURRENT» | Б-1 | текущий шаг | `Ar`: «шаг выдан, но текущий другой …» (J2) |
| `complete-step`: «не последний шаг — события нет» | Б-1 | `step` не публикует | `Ar`: «завершает шаг и выдаёт следующий → completed, события нет» |
| `complete-student`: `it.each` 3 исхода (2 строки) | Б-1 / Б-6 | исход → статус и событие `completed` | `Ar`: `StudentAr.complete` «из active с исходом %s …» (O); в UC остаётся одна строка `not_advanced` (не значение по умолчанию `run`, урок 4) |
| `complete-student`: «смена исхода: второго completed нет — outcomeChanged» | Б-1 | | `Ar`: «смена исхода %s → %s» ×3 (O) |
| `complete-student`: «смена исхода при выбранном «что дальше»: выбор сброшен» | Б-1 | | `Ar`: «смена исхода … выбор сброшен» ×2 (O, P) |
| `continue-session`: «запись закрыта — STUDENT_STUDY_CLOSED» | Б-1 | живость записи | `Ar`: «StudentAr — занятие в закрытой записи > continueSession» (H1); в UC остаётся «занятие закрыто — STUDENT_SESSION_NOT_OPEN, запись не меняется» |
| `end-session`: «запись закрыта — STUDENT_STUDY_CLOSED» | Б-1 | то же | то же, `endSession` (H2) |
| `dismiss-alumni`: `it.each` «организатор школы → ok» | Б-3 | успех организатора | остальные тесты файла (все идут от организатора); матрица права — `group-participant.policy.test.ts` (F); строка «ментор вне организаторов» осталась как проводка Policy в Def |
| `keep-alumni`: `it.each` «организатор школы → ok» | Б-3 | то же | то же |
| `drop-student`: `it.each` `enrolled` / `active` → `abandoned` (строка `enrolled`) | Б-1 / Б-6 | переход `drop` | `Ar`: «StudentAr.drop > из active …»; список `from` перехода — объявление (снимок состояния) |
| `enroll-student`: «выход — исход enrolled с id студента» | Б-6 | форма ответа | «создаёт студента enrolled» (хелпер `enrolled()` читает запись по `studentId`) (X2) |
| `enroll-student`: «ментор потока записывается в свой поток — MENTOR_CANNOT_ENROLL» | Б-1 / Б-6 | правило `notStreamMentor` в Def | «порядок: закрыт → ментор → …» (S1) |
| `enroll-student`: «ментор потока с неверным словом — слово не тратится» | Б-6 | порядок «ментор раньше слова» | тот же «порядок…» (в конце: `attempts.saved == []`) (S1, S4) |
| `enroll-student`: «ждущая заявка — REQUEST_PENDING (conflict)…» | Б-6 | правило `noPendingRequest` | «порядок…» (S3) |
| `enroll-student`: «слово идущего потока от выпускника — FINISHED_THIS_STREAM» (весь describe «выпускник своего потока») | Б-6 | `notFinishedThisStream` до слова | «порядок…» (S2) |
| `enroll-student`: «верное слово: запись пары обнулена и зарегистрирована раньше студента» (ветка requested) | Б-6 | то же, что у ветки enrolled | «после двух неудач — enrolled; серия обнулена; …» (X2b); код до ветвления `isEnrolling()` общий |
| `enroll-student`: «поток без слова — заявка без слова, записи пары нет» | Б-6 | то же | «поток без слова: слово во входе не нужно…» |
| `enroll-student`: «неверное слово — wrong_key» (ветка requested) | Б-6 | то же | «первое неверное слово — wrong_key, осталось 2…» |
| `enroll-student`: «живая запись в потоке другого модуля — enrolled» | Б-6 | `notStudyingThisStream` не смотрит на другие потоки | «живая запись в другом потоке того же модуля — исход enrolled» (строже: ловит и «блокировать при том же модуле»); `student.rules.test.ts`: `notStudyingThisStream` «живая запись в другом потоке — ok (модуль потока правилу не важен)» |
| `enroll-student`: «слово не введено у потока со словом — считается неверным» | Б-1 | `acceptsEnrollmentKey(undefined)` | `stream.ar.test.ts`: «слово задано, слово не введено — не принято» (S5) |
| `enroll-student`: «блокировка раньше допуска, но после набора и ментора» | Б-6 | порядок правил | «порядок: закрыт → ментор → … → блокировка → допуск …» (S4) |
| `enroll-student`: «записей нет — passedModuleIds пуст, отказ» | Б-6 | пустой `passedModuleIds` + отказ | «допуск спрашивают у курса по модулю потока» (`passedModuleIds: []`); отказ по вердикту — `it.each(verdicts)` |
| `get-student-history`: `it.each` «гость» / «пользователь читают — публична» | Б-7 | `callers` | объявление Def + снимок/`arch:check` |
| `get-student-inactivity`: «шаг есть — дни от последнего шага» | Б-1 | `inactiveDays` | `Ar`: «дни считаются от последней активности по шагам…», «последняя активность…» (R) |
| `get-student-in-stream`: «самая новая запись потока — заявка…» | Б-1 | выбор записи `OwnStudentDqs` | `own-student.dqs.test.ts`: «несколько записей потока — самая новая по enrolledAt» (N) |
| `get-student-progress`: «потока нет (ответ без progress): срок истёк» | Б-6 | `viewAt(now)` в ветке «без потока» | `view` считается одной строкой до ветвления — «срок истёк» с потоком (X4) |
| `list-alumni-review`: `it.each` роли (организатор ok / ментор denied) | Б-3 | право | слит в «ментор вне организаторов — ACCESS_DENIED, выборка кандидатов не вызывается» (F); успех — все остальные тесты |
| `list-alumni-review`: «пора никому — пустой список, срок школы в ответе» | Б-6 | пустой ответ | «срок берётся из зависимостей модуля, а не из константы: 12 месяцев…» (пустой список + `reviewMonths`); `alumni-review.dqs.test.ts`: «срок не вышел — нет» |
| `list-enrollment-requests`: `it.each` «посторонний» / «админ, не ментор потока» (2 из 3 строк) | Б-1 | Policy `canDecideRequests` | `stream.policy.test.ts`: `canDecideRequests` «админ, не ментор потока — denied» (E); в UC остаётся «не ментор потока» |
| `list-group-exclusions`: «ушёл, но выпускник другого потока (тема не удалена) — пусто» | Б-1 | основание `graduate` | `group-bases.dqs.test.ts`: «выпускник без выбора — graduate…», «удалена тема другого потока — graduate остаётся» (T); проводку `findByUser` держит «пользователь снова учится (другая живая запись)» |
| `list-own-students`: «записей нет — пустой список» | Б-12 | пустой вход | мутации нет (`map` над пустым списком) |
| `list-own-students`: «во входе нет userId» (`Object.keys(input.entries) == []`) | Б-7/Б-8 | форма входа | объявление Def; субъект из вызова держит «чужие записи не попадают» |
| `reinstate-student`: `it.each` 4 роли (3 строки `сам студент`, `ментор чужого потока`, `посторонний`) | Б-1 | Policy `canReinstate` | `student.policy.test.ts`: `canReinstate` «сам студент — denied», «админ, не ментор потока — denied» (A, B, C); в UC остаётся «админ» |
| `reinstate-student`: `it.each` статусы потока `enrollment`/`completed`/`archived` → RETURN_CLOSED (2 строки) | Б-1 | правило `streamRunning` | `student.rules.test.ts`: `streamRunning` «в наборе / завершён»; в UC остаётся `enrollment` — единственная строка, различающая `streamRunning` и `streamOpen` (X5) |
| `reinstate-student`: «запись в статусе requested — NOT_ABANDONED» | Б-1 | отказ Ar | `Ar`: «из active — STUDENT_NOT_ABANDONED» (повтор UC тоже остался); таблица `rejects` — объявление (мутация W не падает нигде) |
| `reinstate-student`: «согласование с контентом» (reinstate → startSession → completeStep) | Б-5 | текущий шаг удалён из снимка | `student-reinstatement.dcs.test.ts`: «текущий шаг вне снимка — …», «… ни один шаг не завершён» (Q); дальше сквозной цепочки UC нет — `STEP_NOT_IN_STREAM` проверяет `step-completion.dcs.test.ts` |
| `reinstate-student`: «бездействие от возврата: getStudentInactivity = 3» | Б-1 / Б-5 | `activeSince` при возврате | `Ar`: «reinstate … activeSince = at» (U), «idleSince» (M, R) |
| `reinstate-student`: «слово своего потока — STUDYING_THIS_STREAM» и «после нового ухода LEFT_THIS_STREAM; новый возврат разрешён» | Б-5 | цепочка enroll ↔ reinstate ↔ markAbandoned | `student.rules.test.ts`: `notStudyingThisStream`, `notLeftThisStream`; `Ar`: `reinstate` из `abandoned`; `activeSince` (U) |
| `return-session`: «занятие закрыто не таймером — NOTHING_TO_RETURN» | Б-1 | | `Ar`: `returnSession` (I2) |
| `return-session`: «начато новое занятие — SESSION_SUPERSEDED» | Б-1 | | `Ar`: `returnSession` (I3) |
| `return-session`: «запись закрыта — STUDY_CLOSED» | Б-1 | | `Ar`: «занятие в закрытой записи > returnSession» (H4) |
| `set-next-preference`: «смена выбора: «дальше» → «не решил» — changed: true» | Б-1 | | `Ar`: `choosePreference` `it.each` (три строки: «→ wants_next», «→ wants_repeat», «→ undecided») |
| `set-next-preference`: «у вызывающего своя запись и есть чужая в том же потоке — пишется только своя» | Б-6 | выбор записи по субъекту | «чужая запись того же потока не находится…» — `findByUser` и без того фильтрует по субъекту |
| `start-session`: «занятие уже идёт — reused true» | Б-1 | | `Ar`: «startSession > при открытом занятии → reused …» (L) |
| `start-session`: «запись закрыта — STUDY_CLOSED» | Б-1 | | `Ar`: «занятие в закрытой записи > startSession» (H3) |
| `inactivity-sweep.job`: строка `it.each` `declined` | Б-6 | `findStudying` не берёт неучащихся | строка `requested` (класс один — `isInProgress() == false`) |
| `inactivity-sweep.job`: «запись с «активен с» позже последнего шага» | Б-1 | `idleSince` | `Ar`: «idleSince > activeSince позднее шага — activeSince» (M) |
| `inactivity-sweep.job`: «два потока по три студента — не более двух чтений» | Б-6 | пакетное чтение потоков | «пять студентов одного потока — поток прочитан не более одного раза» (X3b) + «ждёт итога — по снимку своего потока» (X3) |
| `inactivity-sweep.job`: «возврат выбывшего: бездействие от возврата» | Б-5 | `activeSince` после `reinstate` | `Ar`: «reinstate … activeSince = at» (U), `idleSince` (M, R) |
| Все файлы: строки `expect(error.kind).toBe(...)` (approve ×2, decline, complete-step ×4, complete-student, continue, drop(нет), end, enroll ×4, history, progress, reinstate ×2, start ×2) | урок 7 | `kind` — объявление Def | строка убрана, тест остался (код проверяет `expectErr`) |

### Ф5 · `backend/stream/src/stream` (Sonnet): 274 → 154 (после ревью: +8)

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-stream-stream.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, мутация) / почему не нужно |
|---|---|---|---|
| `edit-stream`: `it.each` 3 роли правят (ментор / организатор / админ) | Б-1 | `canEdit` | `stream.policy.test.ts`: `canEdit` (ментор, организатор, админ — E1, E2); роль «ментор» остаётся в «ментор потока правит название» |
| `edit-stream`: `it.each` чужой ментор / студент → `ACCESS_DENIED` | Б-1 (слито в 1) | `canEdit` denied | остался «чужой ментор — ACCESS_DENIED»; студент — не роль правила (строк в домене нет, мутация «разрешить любому» падает на «чужой ментор») |
| `edit-stream`: `it.each` организатор / админ чужой школы | Б-6 (слито в 1) | ветка `load` | остался «поток чужой школы… даже для админа» (C) |
| `edit-stream`: «правка не публикует событий» | Б-6 | UC не публикует | слито в «ментор потока правит название» (`published` пуст) |
| `edit-stream`: «ничего не прислано — changed: false» | Б-6 | тот же `changed: false` | «те же значения — changed: false…» (Z); пустая правка — `stream.ar.test.ts`: `edit — набор` (`unchanged`) |
| `edit-stream`: `it.each` 6 полей «null очищает %s» (6 строк) | Б-6 (слито в 2) | `null` очищает | «null очищает цель» (класс `v.nullish(VO)`), «null у слова» (класс `F.meaning`, момент смены) оставлены; поля `edit` — `stream.ar.test.ts` `it.each` null (7 строк) |
| `edit-stream`: «ровно сейчас — допустим» | Б-1 | граница правила | `stream.rules.test.ts`: «старт ровно сейчас» (E7) |
| `edit-stream`: «правка названия без старта не падает „в прошлом“» | Б-6 | старый старт | «форма шлёт прежний старт…» (B) |
| `edit-stream`: «один прежний старт — changed: false» | Б-6 | то же | (B), (Z) |
| `edit-stream`: «другой прошедший момент — STREAM_START_IN_PAST» | Б-6 | правило | «минуту назад — STREAM_START_IN_PAST» (E8) |
| `edit-stream`: `describe.each(active, completed)` «тексты и место правятся», «форма шлёт всё», «новый старт — LOCKED» (6 строк) + «название вместе с новым стартом» (2) | Б-1 | инвариант «статус × поле» | `stream.ar.test.ts`: `edit — инвариант`, `статус active…` (E5); в UC остался один `edit-stream.uc.test.ts`: «поток идёт: название вместе с новым стартом — STREAM_ENROLLMENT_FIELDS_LOCKED, название не записано» |
| `edit-stream`: «новое слово записано», «очистка слова», «смена слова ставит `enrollmentKeyChangedAt`», «слово вместе с новым стартом» | Б-1 | слово в `active` | `stream.ar.test.ts`: `статус active — смена слова`, `момент смены слова` (D, E5) |
| `edit-stream`: `it.each` «новое слово» / «очистка» → `KEY_CLOSED` | Б-1 | матрица статусов | `stream.ar.test.ts`: `completed: слово — KEY_CLOSED` (E4) |
| `edit-stream`: `it.each` 5 полей → `ARCHIVED_READONLY` | Б-1 | матрица статусов | `stream.ar.test.ts`: `статус archived` (4 `it`, E6) |
| `edit-stream`: «expectedVersion совпадает — версия растёт» | Б-6 | успех версии | успех правки и `version` — «все десять полей сразу» (`version: 1`) |
| `create-stream`: «необязательные поля копируются…», «без enrollmentKey ключа в записи нет» | Б-1 → слито | копирование полей | поля — в «необязательные поля и слово доходят до записи как есть» (F, новый вид проверки, переписан); отсутствие ключа — `toEqual` главного «ментор создаёт поток» (без `enrollmentKey`); `stream.ar.test.ts`: `create` «поля input…» |
| `create-stream`: «пустое enrollmentKey — INPUT_VALIDATION» | Б-8 | `nonEmpty` слова | `stream.input.test.ts`: `createStream — вход > пустое кодовое слово` (H) — своя схема есть в домене |
| `create-stream`: «ровно сейчас — допустим» | Б-1 | граница правила | `stream.rules.test.ts` (E7) |
| `create-stream`: «конфликт версии нумератора: VERSION_CONFLICT, поток не записан» | Б-9 | `VersionConflict` → `Err` + порядок записи | порядок записи — «нумератор записан раньше потока» (G); отображение `VersionConflict` — `dmg-core` UoW |
| `get-stream-enrollment-key`: `it.each` 3 роли видят слово | Б-1 (слито в 1) | `canEdit` | остался «ментор потока видит слово»; E1, E2 |
| `get-stream-enrollment-key`: `it.each` чужой ментор / студент | Б-1 (слито) | denied | остался «чужой ментор — ACCESS_DENIED, слова в отказе нет» |
| `get-stream-enrollment-key`: «слова нет — пустой ответ без ключа» | Б-1 | `enrollmentKeyView` | `stream.ar.test.ts`: `enrollmentKeyView > слова нет` (E9) |
| `get-stream-enrollment-key`: `it.each` организатор / админ чужой школы | Б-6 (слито в 1) | `load` | остался «поток чужой школы… даже для админа» |
| `get-stream-enrollment-key`: «читает, не пишет» | Б-7 | `type: query` | объявлено в Def (`query` не регистрирует агрегаты) |
| `get-stream.flags`: `it.each(ROWS)` статус → `acceptsEntry` / `isEnrolling` (4 строки) | Б-1 | вопросы Ar | домен: `streamOpen` (`active`, `completed`), `streamRunning` (J, J2, R) + «признак от Ar…» (I) |
| `get-stream.flags`: «чужой ментор» в `it.each` «%s в идущем потоке: оба false» | Б-6 | `canDecideRequests` | тот же субъект, что «студент» (`stream-uc.fixture.ts`: `otherMentor` без ролей школы) — оставлена строка «студент» того же `it.each` |
| `get-stream.flags`: статус `enrollment` у `canReinstate` | Б-6 | `isRunning` | `get-stream.flags.uc.test.ts`: «признак «идёт» — от Ar, не от acceptsEntry: в наборе вход открыт, а вернуть нельзя» |
| `get-stream.flags`: `describe.each` 3 роли × 4 статуса (`canEditDescription`, `canEditEnrollment`) | Б-1 | `canEdit` × замки правки | роли — E1, E2; статусы — `stream.ar.test.ts` (E4–E6); оставлена проводка «поток завершён: текст правится, слово — нет» (V1) |
| `get-stream.flags`: `it.each` 3 роли «не вправе» | Б-1 (слито в 1) | `canEdit` denied | остался «чужой ментор не вправе» (V2); «система…» оставлен отдельно |
| `get-stream.flags`: «неуправляющий (чужой ментор)» (1 `it`, `active`) | **переписан**, см. ниже | `canManage &&` | — |
| `lesson-steps`: «студент потока: все шаги урока, включая draft и archived, в порядке снимка» | Б-1 | сборка `StreamLessonStepsDqs` | `stream-lesson-steps.dqs.test.ts`: «шаги урока в порядке снимка: uuid, description, status — любой статус» |
| `lesson-steps`: `it.each(abandoned, advanced, not_advanced)` | Б-1 (слито в 1) | `isMember` в `canReadContent` | оставлен «запись abandoned» (M2); `isMember` — `student.ar.test.ts` (K) |
| `lesson-steps`: «урок вне снимка в ответе отсутствует» | Б-1 | `StreamAr.lessonSteps` | `stream.ar.test.ts`: `lessonSteps > урока нет в снимке` + `dqs`: «шага, которого курс не отдал, нет; урок без шагов в ответ не попадает» |
| `lesson-steps`: `it.each` ментор / админ видят | Б-1 (слито в 1) | `canReadContent` | остался «ментор потока без записи» (L4); админ — L1 |
| `lesson-steps`: «пользователь без записи — ACCESS_DENIED» | Б-6 | denied | «живая запись вызывающего только в другом потоке — ACCESS_DENIED» (кроме того покрывает отсутствие записи) |
| `lesson-steps`: `it.each(requested, declined)` → `ACCESS_DENIED` | Б-1 | `isMember` | `stream.policy.test.ts`: `canReadContent > заявка в этот поток — denied`; `isMember` — K |
| `lesson-steps`: «одобренный со старой отклонённой записью…» (2 порядка), «две живые записи… в любом порядке» | Б-1 | выбор записи | `own-student.dqs.test.ts`: `inStream` (OS1, OS2) |
| `lesson-steps`: «Def: query только для пользователя» | Б-7 | `type`, `callers` | `callers` в снимке состояния, `type` — `tsc` |
| `get-stream-progress`: `it.each` гость / студент / ментор видят («список публичен») | Б-7 | `allowAll` | объявлено в Def |
| `get-stream-progress`: «отставание на момент запроса: часы сдвинулись» | Б-6 | `now()` | «строка: …на момент this.now()» (W1) |
| `get-stream-progress`: «в потоке только заявки — пустой список» | Б-6 | тот же отбор | «заявка и отклонённая… не видны» (K, SM) + `stream-members.dqs.test.ts` |
| `get-stream-progress`: `it.each([2,5,8])` N+1 | Б-6 (слито в 1) | один `findByStream` | «на трёх студентах…» (W2); при одном студенте N+1 не виден — взято три |
| `get-stream-step`: `it.each` ментор / админ видят шаг | Б-1 | `canReadStep` | `stream.policy.test.ts`: `canReadStep` (L2, L3); в UC оставлен `get-stream-step.uc.test.ts`: «ментор потока без записи студента видит не выданный студентам шаг» |
| `get-stream-step`: «одобренный со старой отклонённой…» | Б-1 | выбор записи | `own-student.dqs.test.ts` (OS1) |
| `get-stream-step`: «замок — по записи этого потока… в обоих порядках» | Б-6 (слито в 1) | `inStream` | один порядок оставлен; выбор записи этого потока (`inStream` → `records[0]`) не держал ни один порядок и до фазы (`seedStudents` перезаписывает по uuid) — дыра в `T-DEBT-27` |
| `get-stream-step`: «студент: шаг completed — виден», «шаг issued — виден» | Б-1 | `hasIssued` | `stream.policy.test.ts`: `canReadStep > шаг completed / issued — allowed`; первый `it` UC |
| `get-stream-step`: `it.each(abandoned, advanced, not_advanced)` | Б-6 (слито в 1) | статус записи не влияет | оставлен `abandoned` (M, K) |
| `get-stream-step`: «шаг вне снимка — STEP_NOT_FOUND, курс не спрашивается» | Б-6 | порядок в `load` | слито в «шаг вне снимка важнее замка…» (добавлена проверка «курс не спрашивается») |
| `get-stream-step`: «Def: только для пользователя» | Б-7 | `callers`, `type` | снимок состояния, `tsc` |
| `manage-stream`: «студентов нет — поток завершён» | Б-6 | успех завершения | «тема жива: completedAt…» и «срок берётся из настройки…» проверяют `completed` |
| `preview-stream-content-sync`: «набор: план replace без студентов» | Б-1 | ветка DCS | `stream-content-sync.dcs.test.ts`: строка `6` (X5) |
| `preview-stream-content-sync`: «удалён текущий шаг — блокер в плане» | Б-1 | ветка DCS | `stream-content-sync.dcs.test.ts`: строки `3`, `20` (Y4) |
| `preview-stream-content-sync`: «админ видит предпросмотр» | Б-1 | `canManage` | `stream.policy.test.ts`: `canManage > админ` (E3) |
| `read-stream`: `it.each` 5 ролей → `canManage` | Б-1 | `canManage` | `stream.policy.test.ts`: `canManage` (E3); `flags`: «управляющий», «чужой ментор», «организатор», «система» |
| `read-stream`: `it.each` организатор / админ — «ключа нет» (2 из 3 строк) | Б-6 (слито) | `view()` без слова | оставлены «студент» и «ментор потока» (разные ветки по `canManage`); `view()` — `stream.ar.test.ts` (`view`) |
| `read-stream`: «начало дня школы → этот день», «старый поток со временем (12:00 UTC)», «границы суток» | Б-1 | `SchoolDay.dayOf` | `school-day.test.ts`: `SchoolDay.dayOf` (SD); оставлен «startTime…» (проводка `formatTime`) |
| `read-stream`: «startDate в ответе остаётся моментом» | Б-6 | тип поля | «startTime…» и первый `it` (`typeof startDate`) |
| `read-stream`: «читает и система» (вторая проверка в «тема жива…») | Б-7 | `callers` | объявлено в Def |
| `sync-stream-content`: «набор: режим replace…», «затронутых студентов нет» | Б-1 | `apply` | `stream-content-sync.dcs.test.ts` (N, N2, N3) — в Ф4 были «оставить»; мутации показали, что домен их ловит |
| `sync-stream-content`: «лишний подтверждённый студент — не отказ» | Б-1 | DCS | `stream-content-sync.dcs.test.ts`: `apply — подтверждение > лишний id…` |
| `sync-stream-content`: `it.each(completed, archived)` | Б-6 (слито в 1) | `canSyncContent` | оставлен `completed` (X6); строка `18` в DCS |
| `sync-stream-content`: «удалён текущий шаг — { students }» | Б-1 | DCS | строки `3`, `20` (Y4) |
| `sync-stream-content`: «подтверждён не каждый затронутый» | Б-1 | DCS | `apply — подтверждение > недостающий id` (Y3) |
| `sync-stream-content`: «expectedVersion совпадает — применяется» | Б-6 | успех версии | успех — «идущий поток: шаг позади зачтён…» |
| `sync-stream-content`: `it.each` 2 роли видят (ментор / админ) | Б-1 | `canManage` | E3 |
| `sync-stream-content`: `it.each` 3 роли → `ACCESS_DENIED` (чужой ментор / студент / GUEST) | Б-1 (слито в 1) | denied | остался «чужой ментор» |
| `stream-students`: `it.each(noFirstStep)` (2 строки) | Б-6 (слито в 1) | «первого шага нет» | слиты в «первого шага нет — поток активен, студенты не записаны»; `stream-launch.dcs.test.ts` |
| `stream-students`: «все студенты с исходом — поток завершён», «студентов нет — завершён» | Б-6 | успех завершения | `stream.rules.test.ts`: `studentsSettled > в списке — все незавершённые…`; «студент active блокирует» (P) |
| `stream-students`: «заявка отклонена — поток завершается» | Б-1 | `settled` у `declined` | `stream-members.dqs.test.ts`: `facts — … отклонённая settled` (SM) |
| `create-stream-topic.er`: `it.each(rejected, unavailable)` | Б-6 (слито в 1) | отказ порта | оставлен `rejected`; причина только пишется в лог |
| `remove-stream-topics.job`: «поток уже в архиве — тема тоже удаляется» | Б-6 | выборка без статуса | слито в первый `it` (`due(2, 'archived')`) |

### Ф5 · `backend/stream/src/{group-*,enrollment-attempt,stream-numerator,topics}`, smoke модуля (Sonnet): 134 → 117 + 3

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-stream-groups.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `accept-outsider-leave.uc.test.ts`: `it.each` строка «исключён» (оставлена «в списке») | Б-6 | `noteLeft` снимает вход у исключённого | `group-participant.ar.test.ts`: `noteLeft > вышел из группы (исключён)` (A) |
| `approve-join-request.uc.test.ts`: `it.each` строка «уже одобрена» (оставлена «отклонена») | Б-6/Б-21 | `REQUEST_NOT_PENDING` при одобренной | `ar.test`: `approve > заявка уже одобрена…` (B) |
| `decline-join-request.uc.test.ts`: `it.each` строка «уже отклонена» (оставлена «одобрена») | Б-6/Б-21 | то же для `decline` | `ar.test`: `decline > заявка уже отклонена…` (строка того же `it.each`; мутация «decline принимает declined» ловит домен) |
| `exclude-outsider.uc.test.ts`: `it.each` строка «входа в обход нет» (оставлена «уже исключён») | Б-6 | `NOT_OUTSIDER` при отсутствии входа | `ar.test`: `exclude > входа в обход не было…` (D) |
| `approve/decline/exclude/get-group-join-request.uc.test.ts`: «ментор — ACCESS_DENIED, ничего не записано» (4 шт.) слито с «ментор и несуществующий участник — ACCESS_DENIED» в один `it` (две проверки) | Б-1 (одна проводка Policy) | проводка `canDecide` + «Policy раньше `NOT_FOUND`» | остаётся в том же файле: один `it` с обоими вызовами; матрица ролей — `group-participant.policy.test.ts` (`canDecide`: организатор/админ allowed, ментор denied) |
| `get-group-join-request.uc.test.ts`: строка `it.each` «одобрена по основанию» | Б-6 | маппинг `status` | строка «одобрена организатором» → `approved`; UC читает `request.status`, не `by` |
| `get-group-invite.uc.test.ts`: «читает и ничего не пишет» | Б-9 («событий нет» отдельным `it`) | отсутствие записей | UC без `uow.register` (query); остальные `it` проверяют ответ |
| `get-group-join-request.uc.test.ts`: «читает, не пишет» | Б-9 | то же | то же |
| `list-group-outsiders.uc.test.ts`: «читает, не пишет» | Б-9 | то же | то же |
| `list-group-outsiders.uc.test.ts`: «участников со входом в обход нет — пустой список» | Б-12 | `[]` на пустом входе | ветка не своя: `GroupOutsidersDqs` (`group-outsiders.dqs.test.ts`) |
| `list-school-organizers.uc.test.ts`: «организаторов нет — пустой список» | Б-12 | `map` по пустому | не нужно: однострочный `map` |
| `get-next-stream-number.uc.test.ts`: «отвечает и тому, кто не ментор школы» (allowAll) | Б-7 | политика `allowAll` | снимок `docs/state/open-school/stream/getNextStreamNumber.md`: `policy: без ограничений`, `callers: user` |
| `deterministic-id.test.ts`: «тот же seed — тот же id, другой — другой» | Б-6 | детерминизм/зависимость от seed | `алгоритм закреплён` — закреплённые значения для двух seed (F) |
| `group-participant-id.test.ts`: «id не совпадает с id пользователя» | Б-6 | `of` не возвращает `userId` | «другая школа — другой id» (G) |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `backend/stream/src/stream.module.test.ts`: `dispatch: listStreams ментором читает потоки с диска` | Модуль | M1 (UC не в карте), M4 (репозиторий не настоящий) |
| `…`: `subscribe: stream.created на шине — тема создана, ссылка записана в поток на диске` | Модуль | M2 (ER не подписан), M4 |
| `…`: `runJob: тема, чей срок наступил, удалена — факт записан в поток на диске` | Модуль | M3 (Job не в карте), M4 |

Репозитории — настоящие `*JsonRepo` во временном каталоге (`useTempDir`), чтение с диска — новым экземпляром; порт тем — `StreamTopicsFake` под `StreamTopicsSlot` (за портом бот). Старый `runners/u7-bot/tests/mentor/mentor.integration.test.ts` и пустой каталог `tests/mentor` удалены (в каталоге был только он); `grep -rn "tests/mentor"` — остались только упоминания в плане/спеке/стратегии/`roadmap/debt/tests.md` (T-DEBT-25 — закрыть оркестратору). Что держал старый тест (ментор видит потоки четырёх статусов) — по статусам не воспроизводится: фильтр `findAll` проверяется контрактом `RepoContract` (Ф3) и тестом UC `list-streams`; smoke проверяет проводку.

### Ф5 · `backend/course` + smoke модуля (Sonnet): 180 → 164 (UC 90 → 73 после ревью, json-repo Ф3 90, smoke +1)

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-course.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `get-courses-starting-with-module.uc.test.ts`: «модуль первый в опубликованном курсе — кандидаты, включающие его, как есть» | Б-6 | отбор по `includesModule`, порядок | «кандидаты без модуля отбрасываются» (A: падает и до, и после; «как есть» мутацию не роняла), «порядок результата — порядок courseIds» |
| `get-same-modules.uc.test.ts`: «возвращает кандидатов, равных модулю» — слит с «повторы сохраняются» | Б-6 | `filter` по равенству | слитый `it` «…; повторы сохраняются» (B) |
| `get-same-modules.uc.test.ts`: «репозитории не читаются» | Б-9 | отсутствие чтений | ответ — свойство входа: проверяют все остальные `it`; чтение не меняет ответ, его наличие — не поведение |
| `get-module-place.uc.test.ts`: «система … получает то же место, что человек» | Б-8 | `system` в `callers` | `callers: ['user','guest','system']` в Def; `callers` — в снимке `docs/state/` |
| `get-lesson.uc.test.ts`: «админ, не автор, видит DRAFT урок» | Б-1 | роль админа | `module.policy.test.ts`: `canSeeUnpublished > админ, не автор — allowed` (H) |
| `get-lesson.uc.test.ts`: «ментор (роль), не автор, DRAFT урок не видит» | Б-1 | ментор не видит черновик | `get-step.uc.test.ts`: «ментор школы — ACCESS_DENIED, canSeeUnpublished» + «DRAFT и archived шаг: ментор школы…» (J; домен J не роняет — «Дыра домена» 1); роль AUTHOR — домен (I) |
| `get-lesson.uc.test.ts`: «модуль спрашивается по moduleId урока» | Б-6 | `findById(lesson.moduleId)` | «опубликованный урок виден гостю», «автор… видит DRAFT», «модуля-владельца нет — MODULE_NOT_FOUND» (E) |
| `get-step.uc.test.ts`: «автор модуля видит DRAFT и archived шаг» | Б-6 | автор видит неопубликованное | выбор правила по статусу шага — G (ментор draft/archived); автор — домен `автор без роли AUTHOR — allowed`, UC «автор модуля — видит тело» (в неопубликованном модуле) |
| `get-step.uc.test.ts`: «ментор и роль AUTHOR» → один ментор; «автор и админ — видят тело» → один автор | Б-1 (строки `roleAuthor`, `admin`) | роли в `canSeeUnpublished` | домен: `AUTHOR… чужой — denied` (I), `админ, не автор — allowed` (H); оставлены `otherMentor` (J) и `author` |
| `get-module-snapshot.uc.test.ts`: «гость получает снимок опубликованного модуля» | Б-6 | гость + published | «снимок: проекты → уроки → stepIds (как есть)» (`anonymous`, ожидание точное) |
| `get-module-snapshot.uc.test.ts`: «system от имени ментора (роль), не автора, … ACCESS_DENIED» | Б-1 | ментор не видит черновик | `get-step` (J), домен `ментор (роль)… denied`; `SystemCaller` — рамка dmg-core |
| `get-module-snapshot.uc.test.ts`: «archived-шаг пропускается так же, как draft» | Б-1 | пропуск archived-шага | домен `module-snapshot.dqs.test.ts`: «draft и archived шаги не попадают…», «skipped: draft-шаг и archived-шаг…» (K); warn не зависит от вида пропуска (`warnSkipped` один путь) |
| `get-module-snapshot.uc.test.ts`: «снимок для ментора (роль), не автора, тот же … — права не влияют на состав» | не может упасть | независимость от прав | `ModuleSnapshotDqs(module, lessons, steps)` не принимает субъекта: ошибка выразима только сменой сигнатуры (тип) |
| `get-module-snapshot.uc.test.ts`: «шаг, которого нет в репозитории, в снимок не попадает» | Б-1 | `stepId` без шага | домен `module-snapshot.dqs.test.ts`: «stepId без шага среди переданных пропускается…» (L) |
| `list-modules.uc.test.ts`: «возвращает список опубликованных модулей» | Б-6 | `length 2` | «порядок ответа репозитория сохраняется» (3 опубликованных, точный список) |
| `get-steps-by-lessons.uc.test.ts`: «шаги урока: uuid, description и status — и только они» | Б-1 | форма элемента | домен `lesson-steps.dqs.test.ts`: «отдаёт только uuid, description и status шага» |
| `get-steps-by-lessons.uc.test.ts`: «автор модуля получает draft и archived шаги…» (половина «автор» после ревью Ф5) | Б-6 | автор видит непубликованное | `get-steps-by-lessons.uc.test.ts`: «право считается по модулю каждого шага: автор видит свои черновики и не видит чужие»; в UC оставлен «ментор (роль) получает только опубликованные шаги» (подмена правила на `canReadStepBody`) |
| `get-steps-by-lessons.uc.test.ts`: «заголовки опубликованных шагов — гостю» | Б-6 | гость читает опубликованное | `canSee.get(...)`-проводка — «модуль шага не найден — шаг пропускается» (`student`), «право считается по модулю…» |
| `get-steps-by-lessons.uc.test.ts`: «уроков нет — ни один модуль не запрашивается» | Б-12 | пустой вход | «модуль спрашивается один раз на различный moduleId» (точный список запросов) |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `backend/course/src/course.module.test.ts`: `dispatch: getCourse гостем читает курс с диска` | Модуль (smoke на настоящих `CourseJsonRepo`/`ModuleJsonRepo`/`LessonJsonRepo`/`StepJsonRepo` во временном каталоге) | S1 (UC не зарегистрирован), S2 (репозиторий курсов — фейк). ER и Job у модуля нет → `subscribe` и `runJob` не проверяются |

### Ф5 · `backend/user`, smoke модуля (Sonnet): 61 → 52

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-user.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `add-role-to-user.uc.test.ts`: «роль уже есть — ответ тот же, версия не растёт» | Б-1/Б-6 | идемпотентность `addRole` | `user.ar.test.ts`: «роль уже есть — ok без изменений» (A) |
| `add-role-to-user.uc.test.ts`: «пользователя нет — USER_NOT_FOUND с uuid» (админ) | Б-6 | `load`: нет сущности | слит с «пользователя нет и вызывает не-админ — USER_NOT_FOUND с uuid раньше Policy»: тот же отказ, добавлена проверка payload `uuid` |
| `remove-role-from-user.uc.test.ts`: «снятие последней роли оставляет GUEST» | Б-1 | fallback `GUEST` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (B) |
| `remove-role-from-user.uc.test.ts`: «роли нет — ответ тот же, версия не растёт» | Б-1/Б-6 | идемпотентность `removeRole` | `user.ar.test.ts`: «роли нет — ok без изменений» (мутацию «снимать всегда» ловит он же) |
| `register-guest.uc.test.ts`: «пустой ник не записывается» | Б-1 | `create` не пишет пустой `nick` | `user.ar.test.ts`: `it.each` «nick %j — не записывается» (C) |
| `join-community.uc.test.ts`: «прочие роли сохраняются» | Б-1/Б-6 | порядок и сохранность ролей при `addRole` | `user.ar.test.ts`: «добавляет роль…»; `user.community.ar.test.ts`: «school: гость получает SUBSCRIBER» |
| `join-community.uc.test.ts`: «повтор — ok, версия не растёт» | Б-1 | идемпотентность | `user.ar.test.ts`: «роль уже есть — ok без изменений» (A) |
| `leave-community.uc.test.ts`: «единственная роль SUBSCRIBER снята — остаётся GUEST» | Б-1 | fallback `GUEST` | `user.ar.test.ts`: «последняя роль снята — остаётся GUEST» (B) |
| `leave-community.uc.test.ts`: «SUBSCRIBER нет — ok, версия не растёт» | Б-1 | идемпотентность | `user.ar.test.ts`: «роли нет — ok без изменений» |
| `user.module.test.ts`: «getTelegramAddresses: UC над findByIds» ×2 | Б-5 | сценарии UC в тесте модуля на отдельном фейке | перенесены (не удалены) в новый `get-telegram-addresses.uc.test.ts` (там их не было — UC без теста) |
| `user.module.test.ts`: smoke «registerGuest → getUser → addRoleToUser → listUsers» | Б-5 | цепочка сценариев UC | сценарии — `*.uc.test.ts`, роли — Ar/Policy домена; остался один smoke одной команды |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `user.module.test.ts`: «smoke: registerGuest доходит до json-репозитория» | Модуль | S (регистрация UC в карте); правка `UserJsonRepo`/сборки |
| `get-telegram-addresses.uc.test.ts`: «адреса как есть, в порядке входа, одним запросом», «нет профиля — пользователя нет в ответе, без ошибки» | UC | порядок/дедуп адресов, один запрос `findByIds`, пропуск отсутствующих (перенос из module-теста на фикстуру UC) |

### Ф5 · `backend/wish`, smoke модуля, Б-13 `WishAr.create` (Sonnet): 92 → 69 (`8ad9d92` +1; json-repo Ф3 26 — только `sample` на `createForModule`; домен wish 83 → 82)

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-wish.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква) / почему не нужно |
|---|---|---|---|
| `er/fulfill-wish.er.test.ts`: «курс не включает модуль — желание не меняется» | Б-1 | ветка DCS: курс не признал | `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал…» (`otherCourse` остаётся `confirmed`), `wish.ar.test.ts`: «вид цели важен…» (M1) |
| `er/fulfill-wish.er.test.ts`: «другой модуль — желание не меняется» | Б-1 | ветка DCS: модуль не совпал | `wish.ar.test.ts`: «вид цели важен: id курса среди модулей…» (M2) |
| `er/fulfill-wish.er.test.ts`: `it.each` «%s → fulfilled…», строка `expressed` | Б-1/Б-21 | реализация из второго статуса `from` | оставлена строка `confirmed` (одна, «confirmed → fulfilled на момент часов приложения»); перечень статусов — `from` `fulfill` в Def и снимке; `wish.ar.test.ts`: «expressed → fulfilled» |
| `er/fulfill-wish.er.test.ts`: «реагирует на stream.student.requestApproved из шины» | Б-7 (доставка шиной) | `subscribe` на второе событие | доставку держит smoke `wish.module.test.ts` «subscribe: …» (S1); список событий реакции — `on` в Def и снимок |
| `er/fulfill-wish.er.test.ts`: «реагирует на stream.student.enrolled из шины» | Б-7 | то же | smoke (S1); `testing.md` § 3, строка ER: «`subscribe` — у smoke модуля» |
| `er/invite-wishers.er.test.ts`: «исторический матчинг: желание на форк курса получает приглашение» | Б-6 | то же, что «курс начинается с модуля потока», id другой | идентичность курсов решает модуль курсов (`backend/course`); в ER нет ветки по форку — стаб отвечает по id |
| `er/invite-wishers.er.test.ts`: `it.each` «цель не совпала: %s», строка «другой модуль» | Б-1/Б-6 | ветка DCS: цель-модуль не совпала | DCS `reachQuestion` «ничего не совпало — вопросов нет» и `invite` «приглашает совпавших…» (M3); `wish.ar.test.ts`: «приглашается, если цель среди совпавших; вид цели важен» |
| `er/invite-wishers.er.test.ts`: «несколько совпавших желаний — событие каждому, один вызов потока и адресов» | Б-1 | цикл приглашений и батч без повторов | DCS «приглашает совпавших…» (M6), «есть совпавшие — вопрос о потоке и адресах их пользователей без повторов» |
| `er/invite-wishers.er.test.ts`: «поток не найден — событий нет, без ошибки и без предупреждения» | Б-1 | ветка DCS: потока нет | DCS «потока нет — никого не зовём и ничего не предупреждаем» (M4) |
| `er/invite-wishers.er.test.ts`: «пользователь с несколькими желаниями без адреса — одно предупреждение» | Б-1 | дедупликация `unreachable` | DCS «нет адреса — недостижимый userId (без повторов), остальные приглашены» (M5, M9); предупреждение само — оставленный ER-тест «у адресата нет telegramId…» |
| `er/invite-wishers.er.test.ts`: «реагирует на stream.stream.created из шины» | Б-7 | `subscribe` | smoke (S1) |
| `er/confirm-wish.er.test.ts`: «реагирует на questionnaire.completed из шины» | Б-7 | `subscribe` | smoke `wish.module.test.ts` — именно это событие (S1) |
| `er/abandon-wish.er.test.ts`: «реагирует на questionnaire.abandoned из шины» | Б-7 | `subscribe` | доставку держит smoke на `confirmWish` (S1); `on` — Def и снимок |
| `er/wish-from-next-choice.er.test.ts`: ««повторить» стартовый модуль курса (isFirst)…» | Б-6 | то же, что «повторить»; отличие — флаг `isFirst`, который ни DCS, ни ER не читают | DCS ««повторить» последний или единственный модуль курса…»; `isFirst` в коде не используется |
| `er/wish-from-next-choice.er.test.ts`: ««повторить» модуль вне опубликованных курсов — желаний нет, записи нет» | Б-1 | ветка DCS: места нет | DCS ««повторить» модуль вне опубликованных курсов (места нет)…» (M7) |
| `er/wish-from-next-choice.er.test.ts`: ««дальше» после последнего модуля — желаний нет, записи нет» | Б-1 | ветка DCS: нет следующего | DCS ««дальше» после последнего модуля или вне курсов — желания нет» (M8) |
| `er/wish-from-next-choice.er.test.ts`: `it.each` «курс не ответил при выборе %s…», строка `wants_repeat` | Б-6 | `Err` чужого UC | `needsPlace` (выбор не `undecided`) — DCS; оставлена строка `wants_next` (один `Err` чужого UC на ER) |
| `er/confirm-wish.er.test.ts`, `er/abandon-wish.er.test.ts`: вторая половина «желание не pending — игнор» (`confirmed`/`abandoned` на другой курс) | Б-6/Б-21 | игнор желания в другом статусе | в тесте оставлен первый статус (`expressed`); перечень — `from` `confirm`/`abandon` в Def |
| `uc/cancel-wish.uc.test.ts`: `it.each` «отменяет %s-желание на курс», строка `confirmed` | Б-21 | отмена из второго статуса `from` | `wish.ar.test.ts`: «expressed → cancelled»; `wish.rules.test.ts`: «expressed — ok»; перечень — `from` `cancel` в Def и снимке (мутация X — 0 fail в обеих сторонах, это объявление) |
| `uc/cancel-wish.uc.test.ts`: «отменяет желание на модуль по варианту { kind: module }» | Б-6 | то же, что «отменяет желание на курс» | UC не ветвится по виду цели; поиск `findAllByUserAndTarget` в тесте подменён и цель не читает; вариант цели — Def; выбор по виду цели — `wish-selection.dqs.test.ts`, `wish.json-repo.test.ts` («findAllByUserAndTarget: module») |
| `uc/create-course-wish.uc.test.ts`: `it.each` «WISH_ALREADY_EXISTS …», строки `expressed`, `confirmed` | Б-1/Б-6 | статус в payload и активность статуса | `wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» (R); активность `confirmed` — UC create-module (Q1), DQS «активное предпочитается…» |
| `uc/create-module-wish.uc.test.ts`: `it.each` «WISH_ALREADY_EXISTS …», строки `expressed`, `pending` | Б-1/Б-6 | то же | то же (R); активность `expressed`/`pending` — Q2, `wish.ar.ts` `ACTIVE_STATUSES` |
| `uc/list-user-wishes.uc.test.ts`: «query ничего не пишет: файл не изменился» | Б-9/не может упасть | отсутствие записи | у query нет `uow` (`execute` принимает `UnitOfWork` и не использует); отдельный `it` на «записей нет» — Б-9 |
| `wish.module.test.ts`: прежний smoke на `WishRepoFake` | Б-5/Б-10 | то же, на фейке | заменён smoke на настоящем репозитории (раздел «Новые») |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» (`WishAr.create`) | Б-13 | мёртвый экспорт | вызовов вне тестов нет (отчёт `inventory/f5/decisions-wish.md`, раздел «Б-13»), метод удалён; `createForCourse`/`createForModule` держат статус и состояние создания |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `wish.module.test.ts`: «dispatch: createCourseWish пишет желание на диск» | Модуль | S2; правка сборки/репозитория (`WishJsonRepo`, файл `wishes.json`) |
| `wish.module.test.ts`: «subscribe: questionnaire.completed на шине — желание на диске подтверждено» | Модуль | S1; доставка шиной `confirmWish`, чтение/запись json |

### Ф5 · `backend/peer-review`, smoke модуля (Sonnet): 99 → 90 (json-repo Ф3 не тронуты; `Bun.sleep` из smoke убран)

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-peer-review.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `peer-review.module.test.ts`: «вертикаль: student.completed → кампания → getMyCampaigns / getCampaignRecipients» | Б-5, Б-23 | цепочка ER + 2 UC на фейках, `Bun.sleep`/`waitUntil` | доставка события — новый smoke «subscribe» (S1); `getMyCampaigns`/`getCampaignRecipients` — `get-my-campaigns.uc.test.ts`, `get-campaign-recipients.uc.test.ts`; создание — `create-student-campaign.er.test.ts` |
| `peer-review.module.test.ts`: «полный цикл: отзывы пишутся и читаются через dispatch» | Б-5 | цепочка `createReview` → 5 UC чтения | команда — smoke «dispatch» (S2); чтения — тесты UC (`list-scope-reviews`, `list-my-reviews`, `list-scope-facts`, `get-my-review`, `get-my-campaigns`); направление `mentor_student/student_student` — `review-draft.dqs.test.ts` домена |
| `get-campaign-recipients.uc.test.ts`: `it.each` строка «посторонний» (`IDS.stranger`) | Б-1 | `ACCESS_DENIED` не автору окна | `it` «адресуемый соученик» тут же (оставлен единственным denied); домен `ReviewCampaignPolicy.isWindowAuthor > адресуемый соученик…` (H) — тот же путь `authorRoleOf === undefined` |
| `create-student-campaign.er.test.ts`: «abandoned, субъект никогда не начинал → never_started» | Б-1 (ветка DCS) | `forAbandoned` → `never_started` | домен `student-fate.dqs.test.ts`: «субъект никогда не начинал (neverStarted) → never_started» (D); сквозная проводка — «две записи одного человека» (`never_started` в потоке B, D) |
| `create-student-campaign.er.test.ts`: ««завершил» уже есть — completed: Ok без записи и без события» | Б-6 | `unique` для вида `completed` | «повтор с новым eventId» (B, A: падает) + «вернувшийся» (B); `rules.unique` — домен `review-campaign.rules.test.ts` |
| `create-student-campaign.er.test.ts`: ««завершил» есть — abandoned создаёт «ушёл» (виды независимы)» | Б-6 | вид `left` не блокируется `completed` | «вернувшийся: «ушёл» есть — completed создаёт…» (обратная пара) и «две записи» (A, C); `isFor` — домен (J, K) |
| `create-student-campaign.er.test.ts`: «повторный уход после возврата и завершения — «ушёл» уже есть» | Б-6 | то же, что «ушёл уже есть» с лишним засевом | «ушёл уже есть — abandoned» (A, C) |
| `create-student-campaign.er.test.ts`: `describe subscribe`: «реагирует на student.completed и student.abandoned из шины» | Б-7 | `on` ER (объявление) | снимок `docs/state/open-school/peer-review/index.md` (`#createStudentCampaign`); доставка — smoke «subscribe» (S1) |
| `close-left-campaign.er.test.ts`: «есть только «завершил» той же пары — не трогается» | Б-6 | вид `left` в запросе | «завершил и ушёл одной пары — закрывается только «ушёл»» (F1: падает) |
| `close-left-campaign.er.test.ts`: ««ушёл» другого студента или другого потока — не трогается» | Б-1 | ключ пары в `findByFate` | аргументы ER — «открытая «ушёл»» (F2); ключ — домен `isFor: другой скоуп или субъект` (J, K) и контракт `findByFate` Ф3 |
| `close-left-campaign.er.test.ts`: `describe subscribe`: «реагирует на student.reinstated из шины» | Б-7 | `on` ER | снимок `closeLeftCampaign.md`; доставка события — smoke (S1) |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `peer-review.module.test.ts`: «dispatch: createReview автором окна пишет отзыв на диск» | Модуль | S2 (не та операция в карте), сборка `ReviewJsonRepo` |
| `peer-review.module.test.ts`: «subscribe: student.completed на шине — кампания записана на диск» | Модуль | S1 (ER не зарегистрирован), сборка `ReviewCampaignJsonRepo` |

### Ф5 · `backend/questionnaire`, smoke модуля (Sonnet): 95 → 70 (`8ad9d92` +2; без json-repo Ф3: 69 → 44)

Мутации (буквы в «где покрыто») и переписанные — `inventory/f5/decisions-questionnaire.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, мутация) / почему не нужно |
|---|---|---|---|
| `answer.uc.test.ts`: «анкета не в работе — NOT_IN_PROGRESS» | Б-1 (дубль Ф4) | страж статуса `answer`, прохождение отказа Ar | домен `questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (M1); проводку «отказ Ar наружу» держит оставленный «повтор ответа…» (M6). Правило `answer` в Ar одно на метод — один отказ на UC |
| `answer.uc.test.ts`: «вопрос не текущий — QUESTION_NOT_CURRENT» | Б-1/Б-6 | то же, второй отказ того же метода | домен: «вопрос из пула, но не текущий…» (M2); в UC остался «повтор ответа после принятия…» (последовательность ok → отказ: вторая запись не пишется) |
| `answer.uc.test.ts`: «закрытый вопрос с кодом ответа текущего — QUESTION_NOT_CURRENT» | Б-6 | повтор того же отказа | то же (M2) |
| `answer.uc.test.ts`: «ответ не подходит — INVALID_ANSWER без payload» | Б-1 | отказ `buildValidationSchema` через Ar | домен: «код не из вариантов…», «среди кодов есть неизвестный…» (M3); проводка — M6 |
| `answer.uc.test.ts`: `it.each` INPUT_VALIDATION (6): пустой код вопроса, код не задан, ответ не задан, ответ — число, массив чисел, анкета — не uuid | Б-8 | разбор `v.string()`, `nonEmpty`, `union`, `F.uuid` | платформа; своей логики нет (`nonEmpty` кода вопроса — без смысла: пустой код всё равно отдал бы QUESTION_NOT_CURRENT); значения — снимок `docs/state`; форма ответа проверяется движком — `questionnaire-engine.test.ts` (Ф4) |
| `answer.uc.test.ts`: `it.each` «чужой человек» | Б-1 | `isRespondent` не пускает чужого | домен `questionnaire.policy.test.ts`: «другой пользователь — denied» (M4) |
| `go-back`, `keep-answer`, `skip-clarification`: `it.each` INPUT_VALIDATION (3×3): пустой код вопроса, код не задан, анкета — не uuid | Б-8 | как выше | как выше |
| `go-back`, `keep-answer`, `skip-clarification`: `it.each` «чужой человек» (×3) | Б-1 | как выше | домен: «другой пользователь — denied» (M4) |
| `start-questionnaire.uc.test.ts`: «пустой пул — INPUT_VALIDATION» | Б-18 | порог `minLength(1)` пула | домен `question.test.ts`: «QuestionnairePoolSchema — пороги длины > пустой список вопросов» (M7) |
| `start-questionnaire.uc.test.ts`: «выход — questionnaireId: uuid записанной анкеты» | Б-6 | выход = uuid записи | слит в первый тест (там же запись и событие); regex `^[0-9a-f-]{36}$` — `F.uuid`, Б-8 |
| `start-by-invite.uc.test.ts`: «не публикует started (Т5)» | Б-9 («событий нет» отдельным `it`) | отсутствие события | слит в первый тест (`published` пуст после перехода) |
| `get-respondent-view.uc.test.ts`: «чтение ничего не пишет и не публикует» | Б-9 | query не пишет | вид `query` в Def (снимок); UC не регистрирует агрегат в UoW — в коде `getRespondentView` записи нет |
| `sweep-abandoned….job.test.ts`: «цепочка 3 → 6 → 9 ч» | Б-1 | ступени `sweepIdle` | домен `questionnaire.ar.test.ts`: `describe sweepIdle` (3 ч, 6 ч, 9 ч), `needsSweep`; пропуск Job — новый «повторный прогон…» (M10) |
| `questionnaire.module.test.ts`: «запуск → два ответа → завершение → список; likert → отказ; abandon; get*» | Б-5 | сценарии UC в тесте модуля | `answer`, `start-questionnaire`, `send-likert-invite`, `start-by-invite`, `abandon`, `decline-invite`, `get-*.uc.test.ts`; состав команд — Б-7 (снимок/`arch:check`) |
| `questionnaire.module.test.ts`: «Другое → пропуск → назад → оставить: каждый новый UC по разу» | Б-5 | сценарии `skip/goBack/keepAnswer` | `skip-clarification`, `go-back`, `keep-answer.uc.test.ts`; правила — `questionnaire.ar.test.ts` |

**Новые:**

| Тест | Строка пирамиды | Какую мутацию роняет |
|---|---|---|
| `questionnaire.module.test.ts`: «dispatch: startQuestionnaire пишет анкету на диск…» | Модуль | M9 (регистрация UC), сборка `QuestionnaireJsonRepo` |
| `questionnaire.module.test.ts`: «runJob: анкета, простаивающая 9 ч, закрыта…» | Модуль | M8 (регистрация Job) |
| `sweep-abandoned….job.test.ts`: «повторный прогон на той же ступени…» | Job | M10 |

### Ф5 · `backend/dossier`: тестов нет (smoke состава удалён массовым проходом)

Б-13 проверен: `SkillMappingSchema`, `SkillScoreSchema` (`platform/domain/src/dossier/`) без потребителей вне своих тестов — решение «потребитель или удалить» остаётся за треком модуля (`T-DEBT-13`); тесты инварианта связи и порогов `score` оставлены Ф4.

### Ф6 · массовый проход `frontend/` (по признакам § 6.3): 2017 → 1958

Разметка — `inventory/f6/markup.md` (flash); из 129 кандидатов разметки взяты 54 после сверки оркестратором (список — `inventory/f6/prompt-mass.md`), остальные 75 — суждением по модулям: литералы снимков в тестах видов (Б-20), «в тексте нет …» и «пустого состояния нет» на условных строках вида (ветки, а не некрологи), двери с вычисленным адресом (сброс фильтра и страницы по умолчанию), своя `availability` («➕ Создать поток»), ветки `load` рядом с выходом, `links` с ветвлением (`questionnaire-closed`). Пути — от `frontend/`.

| Признак | Тесты | Что защищал → почему не нужно |
|---|---|---|
| Б-9, транзит отказа чтения в `ncode` | 24 `test` «отказ getX — отказ загрузки…»: `courses` — `wish-invited` (×2), `wish-confirmed` (×2); `peer-review` — `review-received`, `mentor-invited` (×2), `subject-invited`; `streams` — `study-outcome-changed`, `study-outcome`, `enrollment-approved`, `enrollment-declined`, `candidate-notice` (×2), `program-finished` (×2), `stream-completed`, `stream-topic-finished`, `stream-topic-welcome`, `student-removed`, `study-stalled`, `student-reinstated`, `group-join-request`, `student-group-outsider` | код уведомления только возвращает `err` чтения (`if (!x.ok) return x`); отказ загрузки → «уведомления нет» — рантайм `dmg-ui` |
| Б-9, «ссылок нет» в `ncode` | `streams` — `stream-completed`, `stream-topic-finished`, `stream-topic-welcome`, `student-group-setup` | `links` не задан (умолчание `[]`) или `return []` без ветки; `questionnaire-closed` (ветка по `ownerInfo`) оставлен |
| Б-22, дверь без параметров | `streams` — `stream-create` «Другой модуль», «Мои потоки»; `stream-module-pick` «Мои потоки»; `stream-card` «К моим потокам»; `home` — `home-menu.scode` `test.each` «дверь «%s»» (4 двери) | цель и пустые параметры держит `tsc` (`ScreenCode<D>`, `done` ограничен `to`, схема адреса) — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| Б-22, Б-9, выход «Главное меню» | 12 `test`: `school-hub`, `stream-catalog`, `alumni-review`, `stream-left`, `stream-card`, `stream-enrolled`, `review-hub`, `mentor-streams`, `module-wish`, `stream-invite`, `study-progress`, `study-hub` (`test.each` по 3 режимам) | `done: () => Def.exits.mainMenu.with()` — выход без параметров держит `tsc`; доступность без `availability` — умолчание рантайма — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| Б-22, экран без чтений | `school-info` «UC при открытии не вызываются», `stream-left` «открывается без чтений…», `review-guide` «открывается без чтений…» | `reads: []` в манифесте (`platform/ui/src/**/<экран>.screen.ts`) — снимок `docs/state/openSchoolUi`, `arch:check` |
| Б-12, пусто → пусто | `streams/shared` — `student-sort` «пустой список», `standing-marks` «легенда пуста»; `learning/shared` — `program-tree` «пустое дерево», `stream-program.scode` «пустой снимок»; `school-hub.scode` «getUsersByIds вернул пустой список» | `map`/`filter`/поиск по пустому входу без своей ветки |
| Б-7, примеры экрана | `learning/logic/src/my-study/study-hub.scode.test.ts` «каждому примеру экрана соответствует тест загрузки и наоборот» | наличие примеров — объявление (CH-01, снимки превью); загрузки по данным примеров остались |

### Ф6 · `frontend/streams/{logic,chat}/src/{view-stream,view-stream-students,browse-streams,new-stream,shared}` (Sonnet): 329 → 216

Мутации (буквы в «где покрыто») и переписанные — `inventory/f6/decisions-streams-a.md`.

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
| там же: it.each «заявка (requested/declined)» — строка `declined` | Б-6 | не-`completed` исход | строка `requested`, J — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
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
| там же: it.each «canReinstate true, положение» — 4 из 6 строк, «зачисленный до старта (enrolled)» | Б-6 | `state === 'left'` | оставлены `left`, `on_track`; N — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| там же: it.each «число чтений» `2, 5` | Б-6 | чтений по одному | строка `25` (переписана в одиночный) |
| там же: it.each «NOT_ABANDONED / NOT_FOUND перехвачен» — строка NOT_FOUND | Б-6 | `caught: shownCard` | NOT_ABANDONED; перечень — `catches` в Def |
| там же: it.each «RETURN_CLOSED / ACCESS_DENIED не перехвачен» — строка ACCESS_DENIED | Б-9 / урок 7 | умолчание рантайма; `denyMessage` Policy | RETURN_CLOSED (одна проводка refused) |
| там же: «листание рядом с кнопкой не затронуто» | Б-6 | `prev` + `reinstate` | «у первого скрыта…», N |
| `logic/view-stream-students/stream-compare.scode.test.ts`: «страница — часть отсортированного списка» | Б-6 | сорт до страниц | «сортировка — по всему показанному списку…», T4 |
| там же: it.each «заметки нет» — строки `passed`, `not_mastered`, `unfinished`, `left` | Б-6 | вне трёх условий `noteOf` | строки `lagging/pace`, `on_track` — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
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

### Ф6 · `frontend/streams/{logic,chat}/src/` прочие сторис (Sonnet): 468 → 244

Мутации (буквы в «где покрыто») и переписанные — `inventory/f6/decisions-streams-b.md`.

#### `choose-next`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `study-outcome.view.test.ts`: 5 `it` (advanced; последний модуль; not_advanced; unfinished; «три исхода — три разных текста») | Б-20, Б-15 | тексты четырёх исходов и поздравление «Курс пройден»; «три разных» — следствие | снимки `studyOutcome advanced`, `advancedLastModule`, `notAdvanced`, `unfinished`; мутации O1 |
| `study-outcome-changed.view.test.ts`: 3 `it` (заголовок и «было → стало»; `it.each` смысл по исходу ×3; «в конце — куда идти») | Б-20 | тексты смены итога | снимки `studyOutcomeChanged advanced`, `notAdvanced`, `unfinished`, `long`, `markdown`; O2 |
| `stream-next-chosen.view.test.ts`: 5 текстов (`next`, `lastModule`, `repeat`, `undecided`, `noChoice`) + 2 `it.each` кнопок («кнопки-ссылки нет», «Назад погашен, К потоку остаётся») | Б-20, Б-15 | текст итога выбора и набор кнопок | снимки `streamNextChosen next`…`noChoice` (кнопки `[📋 К потоку]` в снимке); L |
| `stream-next.view.test.ts`: «выпускник с выбором…» | Б-20 | полный текст экрана | снимки `streamNext advanced`, `advancedChosen`; O21 |
| там же: `it.each` «строка выбора: Твой выбор: «%s».» (3) | Б-20, Б-6 | подпись выбора печатается как есть | снимки `advanced`, `advancedChosen`; `stream-next.scode.test.ts`: `it.each` «выбор %s — подпись выбора из таблицы текстов» |
| там же: «без подписи выбора строки «Твой выбор» нет»; «не прошёл: строки «дальше» нет…»; «ещё учится: последствий нет» | Б-15, Б-20 | отрицания | снимки `notAdvanced`, `unfinished`, `studying` |
| там же: `it.each` «строка-причина … напечатана как есть» (3); `it.each` «исход «%s»: своя подпись…» (2) | Б-20 | тексты строк-причин и исходов | снимки `studying`, `abandoned`, `notEnrolled`, `notAdvanced`, `unfinished` |
| `stream-next.scode.test.ts`: «запись в другом потоке не в счёт…» | Б-6 | `getStudentInStream` по `streamId` адреса | тот же файл: «прошёл (advanced), выбора не делал…» (вход чтения) |
| там же: «потока нет — экран закрыт отказом с кодом потока» | Б-9 | отказ `getStream`, код только возвращает `stream` | платформенный транзит, своей ветки нет |
| там же: `it.each` «исход %s, выбор %s: ссылки нет и она не читается» (4) | Б-15, Б-22 | экран не читает `getGroupInvite` | код его не читает; отрицание без требования |
| там же: «повторное нажатие того же выбора…»; «смена выбора: «повторить», затем «не решил»…» | Б-6 | проверяли `StreamsWorld`, а не код | `it.each` «`%s` — setNextPreference с потоком и литералом…» |
| там же: «исход %s: «повторить» записано, «дальше» остаётся отключённым» (2) | Б-6 | `wantsRepeat` доступно у непрошедшего | `it.each` доступности «не прошёл: «дальше» отключено…» + вход команды в `it.each` выбора |
| там же: «NEXT_NOT_ALLOWED перехвачен: исход сменился на «не пройден»…»; «NOT_COMPLETED перехвачен…» | Б-6 | тот же `caught: stay` | «NEXT_NOT_ALLOWED перехвачен…»; A |
| там же: ряды `it.each` (`unfinished` в доступности; `enrolled`, `abandoned`, `учится`, `зачислен`, `ушёл` в «действия скрыты») | Б-6 | код различает только флаги `canChooseNext`/`canChooseRepeat` | оставлены `not_advanced`, `записи нет`, `active`, `abandoned` в данных (там класс «причина» различается) |
| `stream-next-chosen.scode.test.ts`: «после последнего модуля курса…», «место модуля неизвестно…» | Б-3/Б-6 | ветки `NextChoiceReads.nextModule` | `stream-next.scode.test.ts`: «прошёл (advanced), выбора не делал» (isLast), «место модуля неизвестно (ok(undefined))…»; B, C |
| там же: ряд «записи нет» в `it.each` «только название» | Б-6 | `preference === undefined` | «выбора нет (запись идёт)…» |
| `study-outcome.ncode.test.ts`: `it.each` «исход %s из payload — в data.outcome» (3); `it.each` ссылок (3→1) | Б-6 | данные исходов и ссылка | «advanced, следующий модуль есть…» (теперь с чтением `getStream`), `it.each` «not_advanced/unfinished — место модуля не читается», одна ссылка; J |

#### `decide-enrollment-request`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `enrollment-approved.view.test.ts`, `enrollment-requested.view.test.ts`, `student-enrolled.view.test.ts` (по 1–2 `it`) | Б-20 | тексты уведомлений | снимки `enrollmentApproved approved`, `enrollmentRequested request`/`noName`, `studentEnrolled enrolled`/`noName`; M, N, O14, O15 |
| `enrollment-declined.view.test.ts`: 3 `it` (текст; «куда писать… нет «контакт»»; причина с разметкой и 500 символов) | Б-20, Б-15 | текст и причина как есть | снимки `enrollmentDeclined declined`, `long`, `markdown`; M |
| `enrollment-requests.view.test.ts`: 5 `it` «заявки — текст» (заголовок, «Страница i из N», нет «Страница», «Заявок нет», «нет слов «Заявок нет»») | Б-20, Б-15 | текст экрана | снимки `enrollmentRequests page1`, `last`, `single`, `empty`; O22 |
| `enrollment-declined.ncode.test.ts`: «причина с разметкой и длинная приходят как есть» | Б-6 | `reason` без обрезки | «название потока — из getStream, причина — из payload без изменений»; P |
| `enrollment-request.scode.test.ts`: «не-ментор: отказ чтения заявок…» | Б-9, Б-1 | отказ `listEnrollmentRequests` | `backend/stream/src/student/uc/list-enrollment-requests.uc.test.ts`: «не ментор потока (пользователь без роли) — ACCESS_DENIED…» (проверка — открыт названный `it`; вызов UC в тесте `frontend` — заглушка) |
| там же: «потока нет — экран закрыт отказом…» | Б-9 | отказ `getStream` | транзит |
| там же: ««Отклонить» — форма с одним полем `reason`» | урок 7, TST-09 | подпись и подсказка из `F.meaning` домена | `Def` + снимок состояния; `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts` (вход) |
| там же: «сначала подтверждение («Студент получит сообщение»)» | урок 7, TST-09 | текст `confirm` из `Def` | объявление действия в манифесте — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| там же: «пустая причина — отказ схемы домена на поле reason» | Б-1 | валидация входа | `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts`: «без причины — отказ валидации входа» |
| там же: `it.each` перехвата approve (NOT_FOUND-ряд) и decline (NOT_FOUND-ряд); `it.each` не перехвачен approve (NO_STEPS-ряд) | Б-6 | один `caught: stay` / один не перехваченный отказ | оставлены по одному на действие; E |
| `enrollment-requests.scode.test.ts`: `it.each` «заявок %i — страниц %i» (5), «страница за концом — последняя» | Б-3 | граница страниц | `frontend/app/src/page-window.test.ts` (помощник); G |
| там же: «одно чтение getUsersByIds на страницу» | Б-6 | выбор id для чтения | «имена последней страницы — одним чтением…» (id среза `rows`) |
| там же: «отказ чтения заявок закрывает экран», «админ, не ментор…», «потока нет» | Б-9, Б-1 | транзит отказов | `list-enrollment-requests.uc.test.ts`: «не ментор потока…»; `platform/domain/src/stream/stream/stream.policy.test.ts`: `describe` `StreamPolicy.canDecideRequests` (в т. ч. админ) |

#### `decide-group-join`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `group-request.view.test.ts`: «ждёт решения, имя и ник…», «профиля нет…», `it.each` «заявка %s: вместо причины…» (2), `not.toContain(REASON)` | Б-20, Б-15 | текст экрана | снимки `groupRequest pending`, `noProfile`, `approved`, `declined`; O20 |
| `group-request.scode.test.ts`: «строки итога в данных нет» | Б-15 | нет `decisionLabel` у `pending` | `toStrictEqual` в «заявка ждёт решения: имя, ник…» |
| там же: «заявки с таким адресом нет…», «отказ домена на чтении заявки…» | Б-9, Б-1 | транзит отказов | `backend/stream` `get-group-join-request` (код отказа `NOT_FOUND` — домен); транзит |
| там же: «NOT_FOUND перехвачен (участник исчез)»; «REQUEST_NOT_PENDING перехвачен (…принял раньше)» у `decline` | Б-6 | один `decide()` на оба действия | «REQUEST_NOT_PENDING перехвачен (…отклонил раньше)»; D |
| там же: «сначала подтверждение с текстами ux» | урок 7, TST-09 | текст `confirm` | `Def` + снимок состояния — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| там же: `it.each` «действий нет» (2→1); строки `toBe('✅ Принять')` у подписей; `APPROVED_LABEL`/`DECLINED_LABEL` — литералы → `GROUP_REQUEST_TEXTS` | Б-6, урок 7 | код различает `status === 'pending'` | `approved`; таблица статус → `decisionLabel` сохранена |

#### `enroll-in-stream`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `stream-enroll.view.test.ts`: 21 `it` (запрос слова и предел; остаток 2 и 1; срок блокировки и без запроса; «уже записан»; без слова/закрыт; идущий поток ×4; заявка подана; отклонена и 500 символов; `abandoned`/`completed`; blockReason ×3 + нет ×3; строка ментора с ником; нет ментора; 4 строки «строка есть») | Б-20, Б-15 | все тексты состояний | снимки `streamEnroll openKey`, `openJoin`, `wrongOnce`, `wrongTwice`, `exhausted`, `withMentor`, `withMentorNoNick`, `runningKey`, `runningJoin`, `requested`, `declined`, `declinedLong`, `declinedMarkdown`, `left`, `finished`, `closed`, `enrolledHere`; O18 |
| `stream-enrolled.view.test.ts`: 11 `it` | Б-20, Б-15, TST-09 | текст «Вы записаны», «Войти в группу», состояния; `StreamEnrolledScreenDef.label` toBe | снимки `streamEnrolled withGroup`, `withoutGroup`, `accepted`, `requested`, `notEnrolled`; O16 |
| `stream-enroll.scode.test.ts`: «потока нет…» | Б-9 | транзит | — |
| там же: «выбыл из этого потока при живой записи в другом» | Б-6 | другие записи экран не читает | «живая запись в другом потоке не мешает…» |
| там же: `mentor в данных есть: %s` (2) | Б-6 | `mentor` не зависит от статуса | «профиль ментора с ником…» |
| там же: ««Записаться» без слова: исход requested…», «верное слово: исход requested…» | Б-6 | `done` ведёт на `streamEnrolled` для любого исхода кроме `wrong_key` | ««Записаться» — enrollStudent без слова…», «верное слово — enrollStudent с этим словом…» |
| там же: «данные открытого экрана слова не содержат» | Б-6 | слово не в данных | `toStrictEqual` без `enrollmentKey` в «поток со словом, в серии…» |
| там же: «ментор открывает экран записи своего потока…»; 3 из 4 рядов `refusals` | Б-6 | `caught` не задан | оставлен `STUDENT_ENROLLMENT_CLOSED` на `join` и «те же отказы на слове» |
| там же: сокращены ряды `it.each` (`archived`; `not_advanced`/`unfinished`; `enrolled`; 4 из 5 рядов категории) | Б-6 | код видит `acceptsEntry`, `ownCategory`, `inProgress` | оставлены по одному ряду класса; H, I |
| `stream-enrolled.scode.test.ts`: «отклонённая заявка — данных нет», «запись в другом потоке…», «чужая запись…», `it.each` статусов (4→1) | Б-6 | ветка `status not in (enrolled, active, requested)` | `test.each` «запись %s (ушёл, завершил или отклонена) — данных нет, ссылка школы не раскрыта» (строка `declined` — «отклонённая заявка» возвращена задачей 4), «записи нет…» |
| там же: «записался в наборе… создана запись», «подал заявку в идущий поток…» | Б-6 (тест `EnrollWorld`, не кода) | цепочка экран → экран на фейке | данные — «запись enrolled…», «заявка requested…»; переход — `stream-enroll.scode.test.ts` ««Записаться» без слова…» |

#### `manage-stream`, `reinstate-student`, `student-group`, `review-alumni`, `review-outsiders`
| Тест | Признак | Что защищал | Где покрыто |
|---|---|---|---|
| `manage-stream/*.view.test.ts` — файлы целиком: `topic-removal-soon` (`it.each` ×3), `student-removed` (2), `program-finished` (2), `stream-topic-finished` (1), `stream-topic-welcome` (2), `study-stalled` (1), `stream-completed` (3) | Б-20, Б-15, Б-3 | тексты уведомлений; `WITH_TOPIC`/`NO_TOPIC` = снимки `streamCompleted withTopic`/`noTopic`; «выбора и приглашения нет» — отрицание; склонение дней — помощник | снимки `topicRemovalSoon advanced`/`notAdvanced`/`noDay`, `studentRemoved removed`/`otherStream`/`byMentor`, `programFinished finished`/`noName`, `streamTopicFinished finished`, `streamTopicWelcome welcome`/`noVenue`, `studyStalled first`/`repeat`, `streamCompleted withTopic`/`noTopic`; помощник — `manage-stream/inactivity-texts.test.ts` (оставлен); K, O3–O8 |
| `reinstate-student/student-reinstated.view.test.ts` (2) | Б-20, Б-15 | прогресс «0 из 12», «нет фразы» | снимки `studentReinstated reinstated`, `noProgress`; O9 |
| `student-group/student-group-outsider.view.test.ts` (4), `student-group-setup.view.test.ts` (2), `group-join-request.view.test.ts` (3) | Б-20, Б-15 | тексты | снимки `studentGroupOutsider outsider`/`noNick`/`noProfile`, `studentGroupSetup history`/`both`, `groupJoinRequest request`/`noNick`/`noProfile`; O10–O12 |
| `review-alumni/alumni-review-due.view.test.ts` (1) | Б-20 | текст | снимки `alumniReviewDue review`/`one`/`many`; O13 |
| `review-alumni/alumni-review.view.test.ts`: «две строки…», «выбор «пока не решил»», «отмеченные … «✅ »», «список пуст…» | Б-20 | текст списка | снимки `alumniReview list`, `selected`, `empty`; O19 |
| `review-outsiders/group-outsiders.view.test.ts`: «две строки…», «список пуст…» | Б-20 | текст списка | снимки `groupOutsiders list`, `empty`; O17 |
| `manage-stream/topic-removal-soon.ncode.test.ts`: `it.each` «отказ %s — отказ загрузки» (2) | Б-9 | транзит `GraduateChoice.load` | транзит, ветки нет |
| `manage-stream/program-finished.ncode.test.ts`, `candidate-notice.ncode.test.ts`: «вызовы — ровно getStream и getUsersByIds» | слияние | входы чтений | слит в первый `it` файла («имя … из чтений; вызовы — …»); S |
| `reinstate-student/student-reinstated.ncode.test.ts`: `it.each` «число — как отдал домен…» (0 из 12, 12 из 12) | Б-6 | `percent` не в данных | «название потока и прогресс «пройдено из»…» (`toStrictEqual`); Q |
| `review-alumni/alumni-review-due.ncode.test.ts` (2 `it`, файл целиком), `student-group/student-group-setup.ncode.test.ts` (1, файл целиком) | Б-9 | проводка `count` / `problems` из payload без ветвления, ссылка `at({})` без параметров | типы данных; **ничего не ловит** (см. «Сомнения») |
| `student-group/student-group-outsider.ncode.test.ts`: «одна ссылка — экран «Участники без основания» без параметров» | Б-22 | дверь без параметров | — |
| `manage-stream/remove-candidate.scode.test.ts`: «записи студента нет в потоке (NOT_FOUND)…», «сначала подтверждение с текстами старого экрана» (возвращён как проводка `confirm` без текста — ревью Ф6; остальное в строке удалено); `callsOf(markAbandoned) == []` в «К потоку» | Б-9, урок 7, Б-15 | транзит; текст `confirm` | транзит; `Def` |
| `review-alumni/alumni-review.scode.test.ts`: «отказ домена на чтении списка…» | Б-9, Б-1 | транзит | `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`: «ментор вне организаторов — ACCESS_DENIED…» |
| там же: «полная пачка: selectAll отмечает все ALUMNI_REVIEW_BATCH…» | Б-6 | `selectAll`, `dismiss` без предела | `selectAll`-тест и «с подтверждением: dismissAlumni…» (код не знает про пачку) |
| там же: «сначала подтверждение с текстами ux» | урок 7 | `confirm` | `Def` — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| там же: «отмеченный уже решён другим организатором…» | Б-1 | идемпотентность `keepAlumni` — свойство UC | `backend/stream/src/student/uc/keep-alumni.uc.test.ts`: «повтор нажатия — не ошибка…», «у человека нет записей-выпускников (записей нет вовсе или он учится) — тишина, не ошибка» |
| там же: `expect(kit.ucs.names()).toEqual(before)` в `toggle` | Б-22 | «сервер не зовётся» у локального действия | свойство рантайма локальных действий |
| `review-outsiders/group-outsiders.scode.test.ts`: «описание действия (UI-38)»; «сначала подтверждение» (возвращён как проводка `confirm` без текста — ревью Ф6; остальное в строке удалено); «отказ домена на чтении списка»; «исключили последнего»; ряды `HAS_BASIS`, `NOT_FOUND`; `rows` из «действие одно, доступно» | TST-09, урок 7, Б-9, Б-6 | объявление, `confirm`, транзит, `caught` | `Def`; `list-group-outsiders` UC; «NOT_OUTSIDER перехвачен…»; «список пуст…»; F |

### Ф6 · `frontend/learning` (Sonnet): 511 → 308

Мутации (буквы в «где покрыто») и переписанные — `inventory/f6/decisions-learning.md`.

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
| то же: `it.each` `[20, 10]` «данные — minutesLeft…» + `stub.calls == []` | Б-6/Б-22 | сквозной `minutesLeft` | переписан в одну проверку со значением 10 (проверка отсутствия чтений снята) |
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
| то же: «учится, поток завершён: streamEnded false» | Б-6 | то же ветка `state`, что у «ушёл» | «ушёл, поток завершён: streamEnded false» — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| то же: «studentId — запись студента… у записи любого состояния» | Б-6 | `studentId` | примеры sessionNone, advanced, left (`toStrictEqual` с `studentId`) |
| то же: «живая запись со шагом, занятия нет: блок есть и пуст» | Б-6 | `session: {}` | пример sessionNone (M22) |
| то же: `it.each` «блок %s переносится… как есть» ×4 | Б-6 | перенос блока | примеры sessionOpen, sessionTimedOut, sessionLast, sessionReconstructed (M22) |
| то же: `it.each` «%s: блока занятия нет, даже если ответ его прислал» — строки «программа пройдена», «итог пройден», «пройден, но не освоен», «не пройден», «учится, прогресс не прочитан» | Б-6 | `current === undefined` | оставлены строки «ушёл» (ветка `state`) и «текущего шага нет»; случай без прочитанного прогресса — «ответ getStudentProgress без progress (потока нет)…» (нет кнопок занятия) |
| то же: «режим списка: у строк блока занятия нет» | Б-6 | строки списка | примеры all, twoLive (`toStrictEqual`) |
| то же: `it.each` «занятие %s: «Начать занятие» без «Вернуть»» (self, reconstructed) | Б-6 | `returnableUntil` | «закрыто таймером, а срока возврата в ответе нет…» (тот же класс: блок без `returnableUntil`) |
| то же: «учится без текущего шага: «Программа модуля» остаётся» | Б-6 | `toProgram` при записи | «ответ getStudentProgress без progress…», «закрытая запись…» |
| то же: «две записи одного потока: поток один — кнопки нет» («Мои потоки») | Б-6 | `hasMany` | «hasMany считается по потокам, а не по записям», «поток один: кнопки нет» |
| то же: `it.each` «статус %s: состояние строки %s, подпись…» ×8 | Б-3 | состояние строки и подпись | `study-record-states.test.ts`; `study-record-marks.test.ts`; проводка — примеры all, twoLive (M21, M23) |
| то же: «записей нет: «Потоки» есть, переход — каталог потоков без параметров» | Б-22 | дверь без параметров | видимость «Потоков» — «записей нет: ни «Программы», ни «Моего потока»»; переход — тип `movedTo` — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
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
| то же: `SETS` — студент programDone, advanced, left; ментор programDone, advanced, notAdvanced, unfinished; гость programDone, advanced, left | Б-6 | `availability` зависит от `audience` и `state === 'left'` | оставлены студент studying, ментор studying, ментор left, гость studying — **ментор `notAdvanced`, `unfinished` возвращены ревью Ф6** (§ «Ф6 · правки ревью»); `advanced`, `programDone` держат снимки `studyProgress mentorOutcome`, `mentorProgramDone` (проверено мутацией) |
| то же: «основное действие ментора — «🎯 Итог»» | Б-7 | `primary` из Def | не нужно (TST-09) |
| то же: `it.each` «%s, запись «%s»: скрытое «%s» не исполняется» ×3 | Б-9 | платформа (`unavailable`) | наборы кнопок в `SETS` (скрытого действия в наборе нет) |
| то же: `it.each` «История шагов» ×4 (ментор, ментор закрыта, студент, гость) | Б-6 | `history.done` | оставлена строка «гость»; доступность — по умолчанию (платформа) |

### Ф6 · `frontend/mentoring` (Sonnet): 162 → 94

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-mentoring.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `student-outcome.scode`: «потока нет — отказ «поток не найден»» | Б-9 | проброс отказа `getStream` | O1 — `tsc`; домен/UC `getStream` — вниз |
| `student-outcome.scode`: «записи студента нет — отказ «студент не найден»» | Б-9 | проброс `getStudentProgress` | O2 — `tsc` |
| `student-outcome.scode`: «учится: три итога и снятие доступны» | Б-6 | то же, что «есть право управлять: все четыре действия доступны» | `student-outcome.scode`: «есть право управлять потоком…» (строка `kind: 'available'` на все четыре) |
| `student-outcome.scode`: «К студенту» доступно при любом положении записи | Б-9 | `toStudent` — умолчание рантайма | «выбыл: все четыре действия скрыты, остаётся «К студенту»», «права управления нет (`canManage` потока false): четыре действия скрыты, остаётся «К студенту»» |
| `student-outcome.scode`: `%s — не исполняются: ни подтверждения, ни команды` (3 строки: зачислен / выбыл / итог есть) | Б-3 (рантайм) | отключённое и скрытое не исполняется | фреймворк, § 5.1: `dmg-ui` `packages/core/src/runtime/screen-instance.test.ts` «act по действию: %s — unavailable/disabled без текста, UC не вызван»; доступность — O3, O6, O7 |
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
| `mentor-streams.scode`: «скрытая строка-действие без потоков не исполняется» | Б-3 (рантайм) | скрытое не исполняется | фреймворк, § 5.1: `dmg-ui` `screen-instance.test.ts` «act по действию: %s — unavailable/disabled без текста, UC не вызван»; `availability.open` — P11 |
| `mentor-streams.scode`: it.each «кампаний нет» (из «двери нет, hasReviews: false») | Б-12 | пустой список → `false` | P7: «среди кампаний есть подходящая» ловит `every`; «отказ чтения кампаний» — пустое `ok`-ветка |
| `mentor-streams.scode`: it.each «администратор…», «организатор школы» (из «кнопки нет по праву создания») | Б-1 | `StreamPolicy.canCreate` | `platform/domain/src/stream/stream/stream.policy.test.ts`: «админ без списка школы — denied», «организатор школы без менторства — denied»; в scode осталась строка «человек без ролей» (P8) |
| `mentor-streams.scode`: «дверь не зависит от права создания: админ с кампанией ментора…» | Б-6 | независимость дверей | «кампания с ролью mentor… дверь видна» + «право создания не выдано» (P8) |
| `mentor-streams.scode`: «➕ Создать поток у ментора школы — … `movedTo('streamModulePick', {})`» (часть «переход») | Б-22 | дверь без параметров | `tsc`; подмена цели — P12 (принято) — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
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

### Ф6 · `frontend/school` (Sonnet): 32 → 23

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-school.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `school-community.scode.test.ts`: «UC при открытии не вызываются» | Б-22 (С-14) | у экрана нет `reads`: `kit.ucs.calls` пуст | у экрана нет чтений — ошибка кода модуля не может уронить тест, кроме добавления чтения, а чтения объявлены в Def и держатся `bun run docs:gen --check` (состояние: читаемые UC; тест рёбер `reads` в `scripts/` снят в Ф7 как копия снимка); тест открытия остаётся |
| `school-hub.scode.test.ts`: «Инфо» — moved на сведения о школе | Б-22 | дверь без параметров `at({})` | адрес и отсутствие параметров — тип (`tsc`); кто куда ведёт — Def `moves` и состояние (`docs:gen --check`); подмена цели на другой экран с `{}` тестом не ловится (S1) — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| `school-hub.scode.test.ts`: «Сообщество» — moved на экран сообщества | Б-22 | то же | то же (аналог S1) — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| `school-hub.scode.test.ts`: «Потоки» — moved на каталог без флагов | Б-22 | то же | то же (S2) — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| `school-reviews.scode.test.ts`: «отказ listStreams / listScopeReviews / getReviewOccasions / getUsersByIds — экран refused» (4 строки `for`) | Б-9 | проброс отказа чтения (`return x`) без своей ветки | проверку держит `tsc`: без неё `.value` не компилируется (S4/S5); код экрана своей ветки отказа не имеет |
| `school-reviews.scode.test.ts`: «отзывов нет — доступных действий нет» | Б-6 | доступность листания при `total = 0` | та же формула `data.index < data.total - 1`, что у «одна карточка — «Пред.» и «След.» недоступны, доступных действий нет» (S3); пусто по данным — «отзывов нет — пусто» |

### Ф6 · `frontend/home` (Sonnet): 16 → 8

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-home.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `home-menu.view.test.ts`: «имя есть — «👋 Привет, имя!»…» | Б-20 | приветствие с именем | снимок home «гость» (и ещё пять) `open-school-bot-home.test.ts.snap`; H1 |
| `home-menu.view.test.ts`: «имени нет — «👋 Привет!»…» | Б-20 | ветка пустого имени | снимок home «без имени»; H2 |
| `home-menu.view.test.ts`: «справка закрыта — блока нет» | Б-15 | «блока нет» | снимки «гость»…«студент-ментор» (справка закрыта = блока в тексте нет); H4 |
| `home-menu.view.test.ts`: «справка открыта — … ровно шесть строк по порядку» | Б-20 | блок справки дословно | снимок home «справка открыта»; H3, H5 |
| `home-menu.view.test.ts`: «подписи и подсказки дверей … в блок не попадают» | Б-15 | шесть отрицаний | снимок «справка открыта» (двери — кнопками отдельно); H4 |
| `home-menu.scode.test.ts`: строка `студент и ментор` таблицы «состав дверей» | Б-6 | обе двери вместе | «студент (запись есть)» и «ментор школы» — условия независимы (две отдельные функции `availability`) |
| `home-menu.scode.test.ts`: «записи читаются один раз пустым входом; данные — как пример «студент»» | Б-10 | сверка с примером, число чтений | `hasStudy` — строка «студент» таблицы и M3; имя — «имя берётся из профиля»; вход `{}` — константа, число вызовов не видно человеку (M5 не падает после — принято) |
| `home-menu.scode.test.ts`: «записей нет — данные как пример «гость»…» | Б-10/Б-6 | сверка с примером | строка «гость» таблицы (M2, M3), «имя берётся из профиля» (M6) |

### Ф6 · `frontend/courses` (Sonnet): 78 → 63

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-courses.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `frontend/courses/chat/src/answer-invite/stream-invite.view.test.ts`: «набор без ключа — «Запись свободная.»» | Б-20 | текст ветки «набор без ключа» | снимок примера `streamInvite module` / `noMentor`, буква A |
| там же: «поток идёт со словом — про заявку сказано, слово названо» | Б-20 | текст ветки «заявка + ключ» | снимок `streamInvite running`, буква C |
| там же: «вход закрыт (завершён или архив) — «🔒 Набор на поток закрыт.», про заявку ничего» | Б-20 + Б-15 | приоритет «вход закрыт» над «идёт» | снимок `streamInvite closed` (в примере `isEnrolling: false, acceptsEntry: false`), буква B |
| `frontend/courses/logic/src/answer-invite/stream-invite.scode.test.ts`: «отказ getStream — экран закрыт отказом с кодом потока» | Б-9 | проброс отказа чтения | `return stream` — проброс; без него `tsc` TS2339 (буква E) |
| там же: «отказ чтения цели — экран закрыт отказом с кодом курса» | Б-9 | то же | то же (E) |
| там же: «отказ listUserWishes — экран закрыт отказом…» | Б-9 | то же | то же (E) |
| там же: `it.each` «поток %s (acceptsEntry false) — отключено с причиной» — строка `archived` | Б-6 | `status` кодом не различается, решает `acceptsEntry` | остаётся строка `completed` (переписана в отдельный `it`) |
| `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts`: «курса нет — экран закрыт отказом COURSE_NOT_FOUND» | Б-9 | проброс отказа `getCourse` вне списка | проброс; `tsc` (E) |
| `frontend/courses/logic/src/browse-courses/module-card.scode.test.ts`: «отказ чтения модуля — экран закрыт отказом MODULE_NOT_FOUND» | Б-9 | проброс отказа `getModule` | проброс; `tsc` (E) |
| `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`: «активное желание не первое в списке — состояние по активному…» | Б-3 | выбор активного желания (домен `WishSelectionDqs`) | `platform/domain/src/wish/wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)», буква F; код экрана берёт именно `WishSelectionDqs.current` через `TargetWish.of` |
| там же: «отказ getCourse — экран закрыт отказом с кодом курса» | Б-9 | проброс | E |
| там же: «отказ listUserWishes — экран закрыт отказом: без статуса он бессмыслен» | Б-9 | проброс | E |
| `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts`: «expressed — можно отменить, «Хочу» скрыто» | Б-6 | `TargetWish.of`/`cancel` для `expressed` на модуле — тот же код, что у курса | course-wish: «expressed — можно отменить; «Хочу» скрыто»; проводка модуля — «с подтверждением — cancelWish только с целью-модулем …» (буква G) |
| там же: «отказ getModule — …», «отказ listUserWishes — …» | Б-9 | проброс | E |

### Ф6 · `frontend/peer-review` (Sonnet): 110 → 88

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-peer-review.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `frontend/peer-review/logic/src/read-scope-reviews/scope-reviews.scode.test.ts`: «потока нет — экран refused с кодом NOT_FOUND потока, отзывы не читаются» | Б-9 | проброс отказа `getStream` | проброс (`return stream`); без него `tsc` (T) |
| там же: «отказ listScopeReviews — экран refused» | Б-9 | проброс | T |
| там же: `it.each` «отказ %s — экран refused» (`getReviewOccasions`, `getStreamMembers`, `getUsersByIds`) | Б-9 | проброс трёх чтений | T |
| `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts`: «один адресат — одна строка, без автоперехода» | Б-6 | «автоперехода» в коде нет, строки `open` = адресаты окна | «автор — ментор: адресат — студент …» (один адресат, роль ментор), «строки open — адресаты окна, ключ — userId»; буква H |
| `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts`: «карточка с total === 1 на другой странице — её адресаты не читаются» | Б-6 | чтения только по `shown` | «getStream — по одному разу на различный scopeId показанной страницы» (тот же цикл по `shown`), буква I |
| там же: «отказ getMyCampaigns — экран refused с кодом отказа» | Б-9 | проброс | T |
| `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts`: `it.each` «доступность write при %s» — строки `missing`, `noRecipient` | Б-6 | `write` скрыт при не-`open`/не-`closed` | «адресата нет в списке окна — noRecipient …» и «кампании нет (NOT_FOUND) — missing …» (`actionNames` без `write`), буква K |
| там же: `it.each` «текст из %d знаков — rejected …» — строка MAX + 1 | Б-6 / Б-3 | схема поля | строка MIN − 1 остаётся (проводка `rejected`); границы — домен/backend: `create-review.uc.test.ts` «длина MAX + 1 (3501) — INPUT_VALIDATION …», буква J1 |
| там же: `it.each` «текст из %d знаков — принят, createReview вызван» (MIN, MAX) | Б-3 | границы принятия | backend `create-review.uc.test.ts`: «длина MIN (10) / MAX (3500) — запись и событие»; пределы поля — якорь «действие write: поле «Отзыв» …»; буквы J1, J2 |
| там же: `it.each` «перехваченный отказ %s …» — строки `REVIEW_RECIPIENT_NOT_ALLOWED`, `REVIEW_CAMPAIGN_NOT_FOUND` | Б-6 | `caught` одного кода, три состояния после перечитывания | остаётся строка `REVIEW_WINDOW_CLOSED`; состояния `noRecipient`/`missing` — «адресата нет в списке окна …», «кампании нет (NOT_FOUND) …»; **но** перечень `catches` — только Def (буква U, сомнение 1) |
| там же: «guide — справка» | Б-22 | дверь без параметров (`params: {}`) | адрес держит тип `ReviewGuideScreenDef.at({})`; экран справки — `review-guide.scode.test.ts` — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| `mentor-invited.ncode.test.ts`: `it.each` исходов (3 из 4 строк) | Б-6 | перенос `subjectOutcome` в `outcome` | остаётся один `it` с исходом `dropped` (не умолчание фикстуры, урок 4), буква L1 |
| `subject-invited.ncode.test.ts`: `it.each` исходов (3 из 4 строк) | Б-6 | то же | то же, буква L2 |

### Ф6 · `frontend/questionnaire` (Sonnet): 129 → 92

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-questionnaire.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `questionnaire.view.test.ts`: «одиночный: заголовок, вопрос, список «N. ( )», приписка; выбранного нет — все пустые» | Б-20 | полный текст одиночного вопроса | снимок примера `questionnaire single`; M3 |
| то же: «одиночный: выбранный отмечен «(•)»» | Б-20 | метка `(•)` | снимки `questionnaire clarify`, `returned`; M1 |
| то же: «шкала Лайкерта — тот же вид, что у одиночного выбора» | Б-20 + Б-6 | вид не читает `kind` анкеты; текст шкалы | снимок `questionnaire scale`; M3 |
| то же: «множественный: список «N. [ ]» / «N. [x]» по chosen, приписка про «След.»» | Б-20 | `[x]`/`[ ]`, приписка | снимки `multipleMarked`, `otherMultiple`; M2 |
| то же: «множественный: отметок нет — все «[ ]»» | Б-20 | `[ ]` без отметок | снимок `questionnaire multiple`; M2 |
| то же: «текстовый: списка нет, приписка прежняя» | Б-20 | текст текстового вопроса | снимок `questionnaire text`; M4 |
| то же: «одиночный: выбранное «Другое» с уточнением — «подпись: «текст»»» | Б-20 | `Другое: «текст»` | снимок `returned` (текст "Telegram-канал"); M5 |
| то же: «выбранное «Другое» без уточнения — просто подпись» | Б-20 | ветка «уточнения нет» | снимок `clarify` (`(•) Другое` без текста); M6 |
| то же: «шаг уточнения: приписка «Ты выбрал «Другое»…», список остаётся с отметкой» | Б-20 | приписка шага уточнения | снимок `clarify`; M13 |
| то же: «без прежнего ответа строки нет» | Б-15 | «строки нет» | не нужно: снимок `text` (вопрос без прежнего ответа) показывает текст без строки; «строка есть» держит «текстовый вопрос с прежним ответом» |
| то же: `it.each` обрезка, эмодзи со смещения 79 (уточнение) и 199 (прежний ответ) | Б-6 / Б-3 | эмодзи на границе, чётность смещения | оставлены строки 78 и 198 (M11: падают обе, 79/199 не падали); сама граница графем — `TextTrimmer` в dmg-ui |
| то же: «одиночный: у выбранного на цифре «•»» | Б-20 | метка на кнопке | снимок `returned` (`[3•]`); M9 |
| то же: «текстовый вопрос: «Ответить» не кнопка…» | Б-6 | фильтр `write` | «шаг уточнения: … «Ответить» не кнопка» (тот же фильтр, M10); снимок `text` |
| то же: `it.each` «%s: автокнопки «Назад» нет, остальное на месте» (4 строки: приглашение стандартной, Лайкерта, итог, закрыта) | Б-6 | фильтр «Назад» один и тот же для всех состояний | три оставшихся теста кнопок с `back` на входе; M8 |
| `questionnaire.scode.test.ts`: «шкала Лайкерта — доступны только свои действия» (строка таблицы доступности) | Б-6 | `kind: 'likert'` у вопроса `single` не меняет доступность | строка «первый одиночный вопрос»; `kind` вида — «приглашение и итог…» (S1) |
| то же: «данные берут `question` из вида целиком…» | Б-9 | проброс `question` | вся матрица доступности читает `hasPrevious`/`clarifying` из данных (S2); `withText` кодом не трогается (см. «Дыры») |
| то же: `it.each` «шкала Лайкерта: нажатие — один answer…» | Б-6 | `pick` у шкалы | «нажатие — один answer…» (тот же вид `single`) |
| то же: гонки `pick` «анкета не в работе», «недопустимый ответ (только при дефекте)» | Б-6 | `pick.caught` | «гонка домена (вопрос уже не текущий)…»; S3. Список перехватываемых ошибок — `catches` Def |
| то же: «возврат к вопросу: сняты все отметки — picked: []…» | Б-6 | пустой `picked` в адресе | «снята последняя отметка — picked: []…» (S6) |
| то же: «След.» после возврата с изменённым набором — переответ» | Б-6 | `next` с набором | «След.» с отметками — один answer…» (S4); `answer` вместо `keepAnswer` выбирает доступность (матрица) |
| то же: `keep` «множественный, отметки не правили» | Б-6 | `keep` без `picked` | строка «одиночный» (тот же вход без `picked`); S7 |
| то же: «одиночный: «След.» (keep) перечитывает экран на следующем вопросе» | Б-3 | перечитывание после `stayed` | исход `stayed` и перечитывание — рантайм; «нажатие — один answer…» проверяет данные после перечитывания (`q2`) |
| то же: ««Пред.» на шаге уточнения — тот же goBack» | Б-6 | `prev` на уточнении | «Пред.» — один goBack…»; доступность `prev` на уточнении — таблица (S8) |
| то же: `it.each` «%s: текст сообщением — один answer с текстом уточнения…» (одиночный, множественный) | Б-6 | `write` на уточнении | «Ответить» — один answer с текстом…» (та же команда `write`; S9) |
| то же: «недопустимое уточнение (INVALID_ANSWER)…» | Б-6 | `write` + INVALID_ANSWER | «недопустимый текст (INVALID_ANSWER) — отказ у поля text» (та же `write`) |
| то же: гонка «keep», отказ `notCurrent` | Б-6 | `keep.caught` | строка `keep` (`noAnswer`) таблицы `CASES` в describe «анкета — гонки навигации и уточнения» (S10) |
| то же: `it.each` «%s без подтверждения — confirm, UC не вызван» (reconsider, decline, abandon) | Б-1 / Б-17 | `confirm` объявлен в Def экрана; код его не задаёт; литералы слов — текст Def (урок 7) | `runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts` (abandon, reconsider), `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts` (decline); S11–S13 — **возвращено ревью Ф6** (§ «Ф6 · правки ревью») |
| `questionnaire-continue.ncode.test.ts`: `it.each` «%s: получатель — respondentId из payload события» (continue, warning) | Б-1 | `recipients` объявлены в Def уведомления | беседа с анкетой: `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts`; R1 |

### Ф6 · `frontend/app` (Sonnet): 123 → 121

Мутации (буквы в «где покрыто»), переписанные, дыры и сомнения — `inventory/f6/decisions-app.md`.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it` / снимок, буква) / почему не нужно |
|---|---|---|---|
| `study-status-lines.test.ts`: «слова мягкие: ни «отстаёт», ни «критическое»» | Б-15 | «в строках нет слов…» | не нужно: сами слова проверяют строки «строка положения учёбы» (`pause`, `slowPace`, `longPause`); A2 — замена слова роняет строку, а не отрицание |
| `study-status-lines.test.ts`: «занятия не было — строки нет» | Б-6 | `lastActivity === undefined` | все строки таблиц «строка итога», «положения учёбы» и «причина ухода» подают `lastActivity = undefined`; A1 |

### Ф6 · правки ревью (возвращено)

Ревью Ф6 — `inventory/f6/review-opus-high.md`; шаги автора — бриф `slices/audit-frontend.md`, «Задача 5». Строки удаления выше помечены «возвращено ревью Ф6».

| Что возвращено | Почему | Где |
|---|---|---|
| статусы reinstate (`awaiting_outcome`, `passed`, `not_mastered`, `unfinished`, «зачисленный до старта»), «заметки нет» (`passed`, `not_mastered`, `unfinished`, `left`), `declined` у `canChooseNext`, «учится, поток завершён», `SETS` ментора `notAdvanced`/`unfinished` | урок 16: код экрана сам делит статус; мутант `\|\| <статус>` жив на HEAD, база роняет (скрипт пропускал союзы `v.picklist` и операнд с префиксом вызова — исправлено) | `stream-students.scode.test.ts` «canReinstate true, положение %s %j…»; `stream-compare.scode.test.ts` «заметки нет: %s»; `stream-card.scode.test.ts` «запись %s: canChooseNext false»; `study-hub.scode.test.ts` «учится, поток завершён: streamEnded false…»; `study-progress.scode.test.ts` `SETS` |
| `confirm` — одна проводка на действие (без текста): `enrollment-request` approve, `group-request` decline, `alumni-review` dismiss, `group-outsiders` exclude, `remove-candidate` markAbandoned, `module-wish` cancel, анкета reconsider/decline/abandon | `confirm` не в снимке состояния — снятие ничто не ловило (урок 7 — убрать литерал, не тест); `dmg-ui` `fa9b140` | «сначала подтверждение, UC не вызван» в тестах `.scode` экранов; анкета — `it.each(CASES)` |
| двери и выходы без параметров — таблица «дверь «%s» → экран» на экран (16 экранов: `school-hub`, `stream-create`, `stream-module-pick`, `stream-card`, `stream-catalog`, `stream-left`, `stream-enrolled`, `alumni-review`, `review-hub`, `review-input`, `mentor-streams`, `module-wish`, `stream-invite`, `study-progress`, `study-hub`, `home-menu`) | цель `done` не держит `tsc` (`Transition`); решение Нурболата (herald `q_o1tgyc4cri`, A); `dmg-ui` `965ecd1`, обсуждение 47 `dmg-ui` — с ним таблицы удаляются | тесты `.scode` этих экранов: `it.each` «дверь «%s» → экран» / «→ выход» |
| `get-stream.flags.uc.test.ts`: −6 строк админа и организатора (`enrollment`, `active`, `completed`) | TST-08: `\|\| isAdmin`/`isSchoolOrganizer` роняет строка `archived` | оставлены 4 строки ментора и `archived` у админа и организатора |
| `stream-enroll.scode.test.ts:558`: сняты проверки «без `limits`/`example`» | читают Def | тест метки `F.secret` оставлен |
| **Ф4, домен:** `abandonment-recipients.dqs` (`self` + `by_mentor`), `GroupParticipantAr` «после одобрения по основанию, которого уже нет: заново pending», `StudentAr` (`neverStarted` у завершившего; «не решил» у `not_advanced`/`unfinished`; `sessionStats` `record_closed`/`program_end`; `returnSession` `program_end`/`reconstructed`), `QuestionnaireAr` (`respondentView` `abandoned`; отказ `NOT_IN_PROGRESS` у `answer`, `skipClarification`, `goBack`, `keepAnswer` — таблица `invited`/`completed`/`abandoned`, одиночные слиты) | повторный прогон оператора «литерал союза» (союзы `v.picklist`, операнд без префикса вызова): 20 мутантов, на базе Ф4 `23de439` их роняли удалённые тесты домена, на HEAD с тестами `backend` — ничто (`inventory/f6/f4-lost-union.jsonl`); Ф6 — 19 кандидатов, все держит превью бота | тесты рядом с файлами в `platform/domain/src/{stream,questionnaire}/**` |

### Ф7 · массовый проход `scripts/` (вердикты Ф1 § 3.3, D-OS-17): 318 → 278

Разметка — `inventory/f7/markup.md` (flash); из 41 кандидата разметки взяты 40 (список — `inventory/f7/prompt-mass.md`); `agents-sync.test.ts` «совпадение — расхождений нет» оставлен — держит отсутствие ложного расхождения, не Б-12. Остальное — суждением по файлам.

| Признак | Тесты | Что защищал → почему не нужно |
|---|---|---|
| Ф1 § 3.3, повтор шага | `scripts/arch-check.test.ts` «зарегистрированные приложения — без нарушений», «репозиторий — без нарушений долга, кода UI, роли MENTOR…» | `arch:check` на настоящем дереве → то же делает шаг `arch:check` в `bun run check` (принцип «дерево — один шаг», `test-strategy.md` § 3.1) |
| Ф1 § 3.3, Б-11 | `scripts/arch-check.test.ts` «конфиг проверок берёт приложение из входа графа, вход для других — contract» | `ARCH_APPS` против `OpenSchoolAppDef` — тавтология конфига; подмену входа ловит шаг `arch:check` и снимок |
| Ф1 § 3.3, TST-09 | `scripts/arch-check.test.ts` «приложение без сторис — вход ведёт мимо его сторис, UI-05» | правило UI-05 `dmg-ui` на вручную собранном поставщике — тест пакета; подключение `UiGraphProvider` видно снимку (узлы UI в `docs/state/openSchoolUi`). Осталась сцена «точек входа нет → CH-02, TG-05» — поставщик без узлов |
| Ф1 § 3.3, Б-7 (D-OS-17) | `scripts/open-school.graph.test.ts` — файл (3): «bun run graph пишет граф с версией», «узлы набора, модуля, сторис…», «reads — хаб к getUsersByIds…» | копия снимка `docs/state/openSchoolUi/school/*.md` (`docs:gen --check`) с охватом 1 модуля из 8; версию `graph.json` никто не читает. Ссылка Ф6 (`school-community`, § «Ф6 · `frontend/school`») перенесена на снимок |
| Ф1 § 3.3 (D-OS-17) | `scripts/graph-diff.test.ts` — файл (27) вместе с инструментом `scripts/graph-diff.ts` | инструмент одной миграции (сравнение `graph.json`), заменён `git diff docs/state` и `docs:gen --check`; импортов и npm-скриптов не было |
| Ф1 § 3.3, Б-11 | `scripts/domain-arch.test.ts` «каталоги слоёв — из gen `.dmg/config.json`», «каталоги слоёв фронта — из layers `.dmg/config.json`» | копия `.dmg/config.json` литералом; неверный путь слоя роняет шаг `arch:check` (слои) и `gen:e2e` |
| Ф1 § 3.3, поведение пакета | `scripts/domain-arch.test.ts` «ARC-13: слой chat-kit убран из layers…», «ARC-14: реализация импортирует пакет, которого нет в её package.json», «ARC-15: подпуть домена мимо exports» | поведение `ArchChecker` `dmg-core` (`unit-checker.test.ts`, `layer-map` пакета); логика `OpenSchoolArch` (раннеры, единица без оси, ARC-08 `tests/`, ARC-16) осталась |
| Б-12 | `scripts/agent-gate.test.ts` «пустой вывод — нет путей» | `parseStatus('')`: фильтр пустых токенов проходит `agent-gate.test.ts` «пути из git status -z, включая новые и удалённые» (вывод кончается `\0`) |

### Ф7 · `runners/assembly` (Sonnet): 132 → 84 (16 → 14 файлов)

Отчёт шага — `inventory/f7/decisions-assembly.md` (36 мутаций M1–M36, буквы ниже — оттуда). Сборка: одно ребро между модулями — один тест; UC одного модуля — вниз (smoke и UC `backend/<m>`); oplog — один прогон с маской `F.sensitive`; порты сборки — юниты своих классов.

#### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `src/now.test.ts`: «spyOn(Shared, now) замораживает время» (файл удалён) | Б-10 | `Bun.spyOn` и `mockReturnValue` | `clock-offset.test.ts`: «now() процесса учитывает общий сдвиг» (M2); сквозное — `u7-app.test.ts`: «часы U7App следуют now()…» |
| `src/data-layout.test.ts`: «участники группы…», «круг пересмотра выпускников…», «нумератор потоков школы…» | Б-11 (литерал против литерала, охват 3 из 16) | подкаталог `streams/` входит в бэкап | заменены одним инвариантом «файлы данных лежат в подкаталогах, которые бэкап берёт целиком» (M1) — охватывает все 16 путей и `JOB_RUNS_FILE` |
| `src/school/school.test.ts`: «createSchool собирает валидный объект School…» | Б-7/Б-11 | `id`, `name`, группы, менторы по умолчанию | `name` — E2E «школа» (M34), группы — BotWorld (M35), менторы по умолчанию — «без переопределений менторы и организаторы — из статики школы» (M4); `id` — статика, тот же литерал в прод-коде |
| `src/school/school.test.ts`: «createSchool отдаёт организаторов, срок жизни темы 7 дней, срок пересмотра 6 месяцев, основание нумерации потоков 9» | Б-11 | четыре литерала статики | срок темы, пересмотр, основание — 7 E2E `runners/u7-bot` (M33); организаторы — «без переопределений…» (M4) |
| `src/infra/data-dir-audit.test.ts`: «ISO-строка в дате — ошибка записи…» | Б-4/Б-6 | ветка «запись не прошла `v.safeParse`»; различие — какое значение отвергла схема | ветка — «битая запись…» (M6); ISO-строка вместо даты — `dmg-core/src/kernel/fields/fields.test.ts`: «отвергает ISO без зоны», «отвергает ISO с зоной» (`F.timestamp`, тот же код у схемы `createdAt`) |
| `src/infra/file-replay-store.test.ts`: «ответ переживает рестарт: новое хранилище над тем же каталогом» | Б-6 | ответ читается из файла после открытия | «после рестарта тот же вход получает ответ, другой — конфликт входа (сверка по хэшу)» — тот же сценарий плюс конфликт (M7) |
| `src/infra/file-replay-store.test.ts`: «битый файл не старого формата остаётся» (слит) | Б-6 | битый файл не удаляется | слит в «битый файл пропускается и не мешает открытию; файл остаётся» (M8) |
| `src/infra/job-run-json-repo.test.ts`: «set пишет в файл число формата { version: 1, lastRuns }» | Б-6 | форма файла истории | форму `{ version: 1, lastRuns }` ожидают «set по существующему файлу сохраняет ключи других заданий» и «set заменяет файл целиком…» (M9) |
| `src/u7-caller-resolver.school.test.ts` (файл): «uuid из списка менторов — isSchoolMentor() true, без роли MENTOR в записи» | Б-6 | роли школы — по списку, не по записи | «роли школы — из переданного списка, оба входа» (в него добавлено `hasRole('MENTOR') === false`) (M10); состав списка — `school-roster.test.ts` |
| `src/u7-caller-resolver.school.test.ts`: «roles MENTOR вне списка — isSchoolMentor() false, пустая выжимка» | Б-6 → перенос | запись с ролью `MENTOR` вне списка не делает школьным ментором | перенесён: `u7-caller-resolver.test.ts`: «роль MENTOR в записи вне списка школы — школьных ролей нет» на заглушке `api`, без файлов (M11) |
| `src/u7-caller-resolver.test.ts`: «приложение целиком: без uuid — GuestCaller» | Б-6 | гость без uuid | «без uuid api не вызывается» — строже: ещё и вызова нет (M12) |
| `tests/u7-app.test.ts`: «query-UC модуля (DMG) отвечает через apiApp» (`getMyCampaigns`) | Б-4 | UC одного модуля (peer-review) через `dispatch` | `backend/peer-review/src/peer-review.module.test.ts`: «dispatch…» (smoke модуля); регистрацию модуля в сборке держит ребро «completeStudent → … createStudentCampaign» (M15) |
| `tests/u7-app.test.ts`: «UC рецензий — в модуле DMG» (`listScopeFacts`) | Б-7 | состав модуля | снимок `docs/state/open-school/peer-review/index.md` (`docs:gen --check`); регистрация — M15 |
| `tests/u7-app.test.ts`: «UC пользователей — в модуле DMG» | Б-7 | состав модуля | снимок `docs/state/open-school/user/index.md`; регистрация — M17 («приложение собирается…», резолвер) |
| `tests/u7-app.test.ts`: «UC курса — в модуле DMG» | Б-7 | состав модуля | снимок `docs/state/open-school/course/index.md`; регистрация — M17 и «wish вызывает course через фасад…» |
| `tests/u7-app.test.ts`: «UC wish исполняется через apiApp.dispatch» | Б-4 | UC одного модуля | `backend/wish/src/wish.module.test.ts`: «dispatch: createCourseWish пишет желание на диск»; регистрация — M16 |
| `tests/u7-app.test.ts`: «реакция исполняется (в логе операций); кампания по потоку создана» (`completeStudent` → peer-review) | Б-6 | ребро stream → peer-review | то же ребро держит один тест: `u7-app.student.test.ts`: «completeStudent → stream.student.completed → ER createStudentCampaign (peer-review)» (M15, M18); ER — `create-student-campaign.er.test.ts` |
| `tests/u7-app.student.test.ts`: «startSession → completeStep последнего шага → programFinished и sessionClosed…» | Б-4 | UC одного модуля (stream) | `backend/stream/src/student/uc/complete-step.uc.test.ts`: «последний шаг программы: level stream, публикуются programFinished и sessionClosed…» (M20) |
| `tests/u7-app.student.test.ts`: «таймер занятия на подставных часах: за 44 минуты тихо, на 60-й Job sessionSweep закрывает…» | Б-4 | Job одного модуля | `session-sweep.job.test.ts`: «повтор прогона в ту же минуту…» (60-я минута), `student.ar.test.ts`: «таймер 60 минут: тишина на 39-й…» (M21) |
| `tests/u7-app.student.test.ts`: «completeStudent(unfinished) → … createStudentCampaign» | Б-6 | ветка исхода `unfinished` того же ребра | `platform/domain/src/peer-review/review-campaign/student-fate.dqs.test.ts` (`unfinished` → `completed_not_passed`); ребро — M15/M18 |
| `tests/u7-app.student.test.ts`: «dropStudent → stream.student.abandoned → … createStudentCampaign» | Б-6/Б-7 | второе событие той же пары в тот же ER | список событий — `on` в Def и снимок `docs/state/open-school/peer-review/`; ER на «ушёл» — `create-student-campaign.er.test.ts`: ««забросил»: пустой participants, исход dropped» (M28) |
| `tests/u7-app.student.test.ts`: «неверное слово — wrong_key с остатком 2; в файле одна запись пары со счётом 1, слова нет» | Б-4 | UC одного модуля (stream) | `enroll-student.uc.test.ts`: «первое неверное слово — wrong_key, осталось 2; запись пары создана…», «ответ и запись пары не содержат введённого слова и слова потока» (M22, M23) |
| `tests/u7-app.student.test.ts`: «ещё одно неверное слово — блокировка; … STUDENT_TOO_MANY_ATTEMPTS» | Б-4 | правило домена | `student.rules.test.ts`: «блокировка идёт — STUDENT_TOO_MANY_ATTEMPTS…»; `enroll-student.uc.test.ts`: «неверное и верное слово — TOO_MANY_ATTEMPTS…» (M24) |
| `tests/u7-app.student.test.ts`: «enrollStudent в идущий поток → заявка; approveEnrollmentRequest… → requestApproved → ER fulfillWish» | Б-4/Б-6 | UC `approveEnrollmentRequest` + второе событие в тот же ER `fulfillWish` (одинаковые поля `userId`, `moduleId`) | ребро stream → wish.`fulfillWish` — «enrollStudent → stream.student.enrolled → ER fulfillWish (wish)» (M16, M18); ER — `fulfill-wish.er.test.ts` (M29); UC — `approve-enrollment-request.uc.test.ts`; `on` — Def и снимок |
| `tests/u7-app.student.test.ts`: «markAbandoned → reinstateStudent: запись active, основание studying…» | Б-4 | UC одного модуля (stream) | `reinstate-student.uc.test.ts`: «ментор потока: abandoned → active…», «событие reinstated…» (M25, M26); основание группы — `group-facts.wiring.test.ts`, `get-group-invite.uc.test.ts`; состав потока — тесты `getStreamMembers` |
| `tests/u7-app.student.test.ts`: «markAbandoned → reinstateStudent → completeStudent: «ушёл» закрыта в момент возврата…» | Б-4 | сценарий ER peer-review | `close-left-campaign.er.test.ts`: «открытая «ушёл» — одна запись…», ««завершил» и «ушёл» одной пары…» (M27), `create-student-campaign.er.test.ts`: «вернувшийся: «ушёл» есть — completed создаёт вторую кампанию…» (M28); подписку `reinstated → closeLeftCampaign` (`on` ER) держит снимок `docs:gen --check` (ревью Ф7) |
| `tests/u7-app.school.test.ts`: «выход из группы: человек и ментор потока, и организатор — одно сообщение» | Б-4 | UC одного модуля (`ListStreamGroupRecipients`), дедупликация | `stream-group-recipients.dqs.test.ts`: «ментор потока — он же организатор: один получатель» (M13); `list-stream-group-recipients.uc.test.ts`; проводка списка организаторов в модуль — 43 теста `u7-bot` (M14) |
| `tests/u7-app.school.test.ts`: «порт задан частично — второй список остаётся из статики школы» | Б-4 | ветка `createSchool` | `school.test.ts`: «переопределённые менторы не меняют организаторов», «переопределённые организаторы не меняют менторов» (M3, M4, M5) |
| `tests/u7-app.school.test.ts`: «production без порта — статичные списки школы» | Б-4 | ветка `createSchool` «без переопределения» | `school.test.ts`: «без переопределений менторы и организаторы — из статики школы» (M4); «окружение списков не задаёт…» остаётся и сверяет менторов со статикой |
| `tests/u7-app.school.test.ts`: «TestU7App без списков — тестовая школа», «TestU7App со списками мира — списки мира» | Б-10 | тест фикстуры сборки (`src/testing/test-u7-app.ts`) | организаторы фикстуры читают BotWorld-тесты `u7-bot` (M31); менторов не читает никто — см. «Дыры» (M32) |
| `tests/u7-app.oplog.test.ts`: «лог не пуст: записаны все прогнанные операции» | Б-7/Б-9 | список из 10 операций — объявление; запись лога — пакет | `jsonl-operation-log.test.ts` (пакет); проводка — новый «прогон пишет лог…» (M30) |
| `tests/u7-app.oplog.test.ts`: «отказ registerGuest (TELEGRAM_ID_TAKEN) в логе есть» | Б-9 | запись отказа в лог | `dmg-core/src/app/oplog/jsonl-operation-log.test.ts` (запись ответа с `ok: false`) |
| `tests/u7-app.oplog.test.ts`: «операции прогона успешны (кроме повтора регистрации)» | Б-15 | некролог сценария | отказ операции ловит её UC-тест |
| `tests/u7-app.oplog.test.ts`: `test.each` «в строках JSONL нет (кодовое слово)» — строки «новое слово в правке потока», «слово при создании потока» (ключ зачисления оставлен в «прогон пишет лог…») | Б-9/Б-6 | метка `F.sensitive` у `editStream.enrollmentKey`, `createStream.enrollmentKey` | метки — снимок `docs/state/open-school/stream/editStream.md`, `createStream.md` (колонка «Метка: чувствительное», `docs:gen --check`); маскирование — `dmg-core/src/app/oplog/record-mask.test.ts`: «вход: помеченное поле [redacted]…» |
| `tests/u7-app.oplog.test.ts`: «вход enrollStudent: enrollmentKey — '[redacted]'» (слит) | Б-6 | то же, что строка «ключ зачисления» | слит в «прогон пишет лог; кодовое слово в нём скрыто меткой F.sensitive» (M30) |
| `tests/u7-app.oplog.test.ts`: `test.each` «в записях $op открыто: $what» (5 строк: имя гостя, ник, telegramId, текст отзыва, ownerInfo) | Б-9 | открытые данные не маскируются (D-124) | умолчание пакета: `record-mask.test.ts`: «остальные поля записи — как есть…», `sensitive-mask.test.ts`: «схема без пометок — значение как есть» |
| `tests/u7-app.oplog.test.ts`: «пять записей answer: q1 выбор и уточнение, q2, q3 выбор и уточнение» и `test.each` «в changes записей answer нет» (3 строки) | Б-4/Б-9 | UC одного модуля (счёт моих же вызовов); маска `changes` | `backend/questionnaire/src/questionnaire.module.test.ts`, `answer.uc.test.ts`; маска `changes` по `variant` — `dmg-core/src/app/oplog/field-diff.test.ts`: «изменение помеченного поля ветки — redacted, значений нет»; метка ветки ответа — `questionnaire.marks.test.ts`: «закрытая ветка: answerCode и answerText помечены sensitive» |
| `tests/u7-app.oplog.test.ts`: «помеченный ответ в changes…», «вход answer помеченного вопроса открыт…», «код ответа и текст уточнения непомеченного q1 открыты…» | Б-9 | маска `changes` и открытость остальных полей | `field-diff.test.ts` (там же), `record-mask.test.ts`; «открыто» — умолчание пакета |

#### Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `src/data-layout.test.ts` | три литерала путей → один инвариант «файлы данных лежат в подкаталогах, которые бэкап берёт целиком» | требование — «в бэкапе», а не три конкретных пути из 16 (Б-11); список исключённых каталогов — `EXCLUDE` из `scripts/backup.sh` |
| `src/school/school.test.ts` | 6 тестов (3 `createSchool`, 3 организаторы/сроки) → 5: «без переопределений…», «переопределённые менторы не меняют организаторов», «переопределённые организаторы не меняют менторов», «переносит timeZone», «организатор — тот же uuid, что единственный ментор» | таблица веток `createSchool` теперь целиком у юнита (в сборке остались проводка порта и страж); `timeZone` и «организатор = ментор» оставлены: читателя с тестом у констант нет (M36) |
| `src/u7-caller-resolver.test.ts`: «роли школы — из переданного списка, оба входа» | + `hasRole('MENTOR') === false` | пришло из удалённого `resolver.school` 53 (M10) |
| `src/u7-caller-resolver.test.ts` | + «роль MENTOR в записи вне списка школы — школьных ролей нет» | перенос `resolver.school` 60 на заглушку `api`, без `U7App` и файлов (M11) |
| `src/infra/file-replay-store.test.ts`: «битый файл пропускается…» | + `readdir(dir)` содержит `broken.json` | слит с «битый файл не старого формата остаётся» (M8) |
| `tests/u7-app.test.ts`: «enrollStudent, createStream, startQuestionnaire, answer/abandon → fulfillWish, inviteWishers, confirmWish, abandonWish» | четыре ребра → три: «createStream, answer/abandon анкеты → inviteWishers, confirmWish, abandonWish» | ребро `enrollStudent → fulfillWish` — одно, в `u7-app.student.test.ts` (Б-16/Б-4); у `inviteWishers` в `backend/wish` теста сборки нет, у `confirmWish`/`abandonWish` — проводка анкет → wish (M16, M18) |
| `tests/u7-app.student.test.ts`: «повтор запроса с тем же requestId — сохранённый ответ, счёт не удваивается» | зависел от состояния соседних `it` (ожидал `attemptsLeft: 1`, `failures: 2`) → самостоятельный (`attemptsLeft: 2`, `failures: 1`) | после удаления «неверное слово — wrong_key…» (417) (M22) |
| `tests/u7-app.oplog.test.ts` | 12 `it` (20 исполненных) и прогон из 10 операций → «прогон пишет лог; кодовое слово в нём скрыто меткой F.sensitive» (один `enrollStudent`) + «retainDays: 90» | один прогон, одна проводка маски (M30); лишние операции прогона убраны вместе с тестами |
| `tests/u7-app.test.ts`, `u7-app.school.test.ts`, `u7-app.student.test.ts` | убраны мёртвые константы, помощники (`enroll`, сид студентов) и импорты | следствие удалений |

### Ф7 · скрипты оркестратора до ревью

- **Ссылки** (`tools/links.ts`, база `6d743b20e`): 1931 ссылка, 0 ошибок (одна — `summary.md` Ф6 на снятый `open-school.graph.test.ts` — перенесена на снимок).
- **Дифференциальные мутации** (`tools/diff-mutants.ts`): 837 мутантов (assembly 92, scripts 673, w3school 72), выжили на HEAD 388, потерянная защита 2 — `u7-app.ts:205` (`this.eventBus = bus;`): тест порта «eventBus — шина DMG: конверт доходит до подписки по Def» удалён со ссылкой «покрыто выше» (тесты бота) — **возвращён** (направление, `test-strategy.md` § 6.2 п. 6); `scripts/arch-check.ts:108` — синтаксически сломанный мутант, ложная потеря. Ловушка: копии дерева без `data/fixtures` (не в git) красят `DataDirAudit` без мутаций — все мутанты «убиты»; прогон повторён с копией фикстур.

### Ф7 · `scripts/` (Sonnet): 281 → 273 (новый `import-targets.test.ts` +13), `authoring/w3school`: 16 → 14

Отчёт шага — `inventory/f7/decisions-scripts.md` (мутации — буквы оттуда). Формы разбора импорта — один набор в `scripts/import-targets.test.ts` (вердикт Ф1, Б-3); у сканеров — цель, зона, признак. Повторы CLI `dmg-core` (`agents-sync`, `oplog`) — ссылкой на тест пакета (код тот же). `authoring/…/ai-service.test.ts` «should call DeepSeek API and return summary» сначала удалён как Б-10 и возвращён оркестратором: мок — граница, проверяется своё извлечение `choices[0].message.content`.

#### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «динамический import()» | Б-3 | форма импорта | `import-targets.test.ts`: «динамический…» (I2) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «побочный import» | Б-3 | форма импорта | `import-targets.test.ts`: «побочный…» (I4) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строки «export * from», «export { } from» | Б-3 | формы реэкспорта | `import-targets.test.ts`: «export * from», «export { } from» (I3) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «пакет раннера из tests» | Б-6 | пакетный путь раннера | оставлена строка «пакет раннера из scripts» (тот же `byName`); резолвинг — `import-targets.test.ts`: «пакет раннера — каталог раннера…» |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «токен bridge через дефис» (`x-bridge-controller`) | Б-6 | токен `bridge` в имени | остались «bridge-world» (дефис) и «bridge.codes» (обрезка до точки) — ветки `nameCore` и `split('-')` те же |
| `legacy-ui-import-scanner.test.ts`: «многострочный import — номер строки у from» | Б-3 | номер строки у спецификатора | `import-targets.test.ts`: «многострочный import — …» (I1) |
| `legacy-ui-import-scanner.test.ts`: «путь в строке и комментарии без импорта — чисто» | Б-3 (перенос) | текст без импорта — не импорт | `import-targets.test.ts`: «путь в строке и комментарии без импорта — не импорт» (свойство разбора, не сканера) |
| `ui-code-scanner.test.ts`: «многострочный import и export from разбираются…» | Б-3 | номер строки у спецификатора, `export * from` | `import-targets.test.ts`: «многострочный import…», «export * from» (I1, I3) |
| `agent-gate.test.ts`: «файл вне пакетов (scripts/) — полный check» | Б-6 | `!owner` → full | «корневой конфиг — полный check» (G4) |
| `agent-gate.test.ts`: «по умолчанию — DEFAULT_JOBS» | Б-6 | не задано → `DEFAULT_JOBS` | слит в «не задано или неверное значение — DEFAULT_JOBS» (`{}` добавлен к `'0'`, `'много'`) (G1) |
| `agent-gate.test.ts`: `test.each` подсказка — строка `backend/wish/src/wish.json-repo.ts` | Б-6 | `-repo.ts` / `.repo.ts` | остались `wish.repo.ts`, `user-json-repo.ts` — те же ветки регулярки |
| `agent-gate.test.ts`: `test.each` без подсказки — строки `wish.json-repo.test.ts`, `docs/architecture/state.md`, `get… create-stream.uc.ts`; строка `stream.state.test.ts` заменена на `content-snapshot.test.ts` | Б-6 | «не совпало с регуляркой» / `.test.ts` | остались `get-module-snapshot.uc.ts` (близкий промах `snapshot`) и `content-snapshot.test.ts` — единственный путь, где исключение `.test.ts` вообще работает (G3: старые строки его не держали) |
| `agent-gate.test.ts`: «.md ролей агентов» — путь `.agents-core/common.md` | Б-6 | префикс `.agents-core/` | остался `.agents-core/roles/dmg-reviewer.md` (G5) |
| `agents-sync.test.ts`: «pi: инструменты как есть, модель pi» | Б-9 | `Role.render('pi')` | `node_modules/dmg-core/src/cli/role.test.ts`: «pi — инструменты как есть, модель pi» (`buildCopies` зовёт `renderEnv`, оно равно `render` — там же «копия среды со своей меткой…»); мутировать пакет нельзя |
| `agents-sync.test.ts`: «ошибка разбора — с путём источника» (`buildCopies`) | Б-9 | `Role.parse` бросает с путём | `role.test.ts` пакета: «нарушение формата — ошибка с путём»; перехват и сообщение — `agents-sync.test.ts`: «ошибка разбора источника — не ok, сообщение с файлом» (оставлен) |
| `call-classifier.test.ts`: строки `grep listCourses`, `grep prev` в «обход id» (и два лишних id в словаре) | Б-3 | деление словаря: повторяющийся и короткий хвост | `graph-id-set.test.ts`: «слова словаря…» (C1); у классификатора остаётся отрицание «обычное слово» (`TODO`) |
| `doc-links.test.ts`: «блок кода ``` не проверяется» | Б-6 | открытие/закрытие ограды | «ограда задаёт символ и длину…» (D3) |
| `doc-links.test.ts`: `isChecked` строка `docs/index.md` | Б-6 | `.md$` | «.claude/skills/x/SKILL.md» (D4) |
| `oplog.test.ts`: «--json: исходные записи построчно» | Б-9 | формат вывода CLI пакета | `node_modules/dmg-core/src/cli/main-oplog.test.ts`: «--json: исходные записи построчно» (флаг передаётся как есть, `oplog.ts` — те же `spawnSync` по `dmg-core oplog`) |
| `oplog.test.ts`: «нет каталога лога — код 2 и сообщение» | Б-9 | код и текст при отсутствии каталога | `main-oplog.test.ts`: «каталога нет — код 2, каталог назван»; подстановку `DB_DIR` держит «--request <id>: лента цепочки из DB_DIR/oplog» (оставлен) |
| `pi-role.test.ts`: «без потомков — пусто» | Б-12 | пустой обход | «потомки на любой глубине…» — у листьев `descendants` возвращает `[]` (P1) |
| `subagent-gate.test.ts`: «пропуск — ответ и причина пропуска, не ошибка» | Б-6 | `code === 0` → не ошибка | «зелёный — ответ субагента…» (S1) |
| `subagent-gate.test.ts`: `needsGate` — строки `dmg-domain-author`, `dmg-ui-author`; `dmg-tech-lead`, `dmg-data-keeper`; `[]` | Б-11/Б-12 | литералы `GATED_AGENTS`; пустой список | `needsGate(['migrator'])`, смешанный список, сверка с `settings.json` (S2); остались `dmg-reviewer`, `scout`, близкие по имени `domain-author`/`api-author` |
| `bot-only-commands.test.ts`: «completeStream — 🏁, сообщение в тему…» | Б-6 | `stream.stream.completed` достижим | «createStream…» (тот же `botEventOf`), «completeStudent…» (цепочка); B1, B3 одиночно этот тест не роняют — событие достижимо двумя источниками из трёх, не роняет и B2 |
| `authoring/…/args.test.ts`: «identify 'status'», «identify 'enrich'» | Б-6 | `VALID_COMMANDS.includes` | один тест «known command and pass the rest as args» (`parse html` → `args: ['html']`) |

#### Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `scripts/import-targets.test.ts` (новый, 13) | формы импорта, номер строки, резолвинг (относительный, пакет раннера, npm, общее начало имени), текст без импорта — `it.each` на 8 форм + 4 теста | свойство `ImportTargets` — один набор (Б-3, вердикт Ф1) |
| `legacy-ui-import-scanner.test.ts`: «нарушения» | 16 строк форм+целей → 10 строк целей (legacy-ui, bridge, core, controllers, пакет раннера, bridge-world, bridge.codes, bot-transport, test-bot-transport, bot-transport/index) | у сканера остаётся цель (зона, признак); формы — в `import-targets` |
| `legacy-ui-import-scanner.test.ts`: «без нарушений» | 7 строк, без изменений | «живой shared», `platform/core`, `abridged` — своя граница `runners/` и токена; `markdown-validator`, `update-dispatcher`, `dmg-ui`, `some-bridge` — оставлены целыми (разметка предлагала сократить до 4; `some-bridge`/`dmg-ui` те же npm-цели, что в `import-targets`, но строки дешёвые и это граница сканера) |
| `agents-sync.test.ts`: «Claude Code: инструменты…, общий блок» | полный снимок файла → метка проекта и общий блок в конце копии; `tools:` в «sync пишет копии» заменено на метку | инструменты и модель — `Role.renderEnv` пакета; своё у `buildCopies` — метка и общий блок |
| `agent-gate.test.ts`: `dataKeeperHint` без подсказки | `stream.state.test.ts` → `content-snapshot.test.ts` | прежняя строка исключение `.test.ts` не держала (G3) |
| `doc-links.test.ts`: `isChecked` «не проверяется» | +3 строки: `node_modules/…`, `data/…`, `authoring/w3school/…` | дыра охвата из разметки § 3 (D1); строки существующей таблицы, не новый тест |
| `agent-gate.test.ts`: `gateJobs` | 3 теста → 2; `{}` перенесён в «неверное значение» | G1 |

### Ф7 · правки ревью (возвращено)

По ревью Ф7 (`inventory/f7/review-opus-high.md`: 1 blocker, 3 major, 9 minor); каждое — мутацией, которая на HEAD до правки не роняла ничего (таблицы «Правки ревью» в `inventory/f7/decisions-{assembly,scripts}.md`).

| Тест | Было | Что защищает | Мутация |
|---|---|---|---|
| `scripts/legacy-ui-import-scanner.test.ts`: строка «токен bridge через дефис» (`./x-bridge-controller`) | удалена как Б-6 | токен `bridge` в середине имени — свой класс входа | `.split('-').includes` → `[0] ===` |
| `runners/assembly/tests/u7-app.school.test.ts`: `isSchoolMentor()` через `app.callers` (новый, по образцу удалённого `u7-caller-resolver.school.test.ts`) | ссылка на юнит резолвера на заглушке | проводка ростера школы в `U7App.callers` | `new U7CallerResolver(dmg.api, new SchoolRoster([], []))` |
| `runners/assembly/tests/u7-app.student.test.ts`: «completeStudent → … createStudentCampaign» — усилен проверкой записи кампании | только запись реакции в логе | порт репозитория кампаний сборки | `DATA_FILES['review-campaign']` → `DATA_FILES.review` |
| `scripts/agents-sync.test.ts`: «pi: инструменты как есть, модель pi» | ссылка на тест пакета `Role` | связь «среда → каталог → `renderEnv(env)`» — код проекта | `renderEnv('claude', …)` для всех сред |
| `scripts/subagent-gate.test.ts`: «пропуск — ответ и причина пропуска, не ошибка» | Б-6 | исход «гейт пропущен» для субагента | при «пропуск» вывод гейта не добавляется |
| `scripts/ui-app-test-scanner.test.ts`, `scripts/ui-code-scanner.test.ts`: границы новых корня и зоны (прод-файлы `*.scode.ts`/`*.ncode.ts` не проверяются; к `frontend/app/src` правила канала не применяются) | нет | граница корня TST-09 и зоны D-OS-7 | корень с `scode(\.test)?`; канал раньше фронта |

Документы: якоря на тесты Ф8 (`runners/u7-bot`) и нижние тесты, названные Ф7; «второе событие в том же ER» (`requestApproved`, `reinstated`, `abandoned`) — объявление под снимком, не дыра (T-DEBT-27, вердикт ревью); DISC-OS-33 «Сейчас»; хвосты — фраза `testing.md` пакета, операторы `diff-mutants.ts`, якоря следующей фазы в `links.ts`, фикстуры в копиях дерева.

### Ф8 · A1 · e2e потоков (Opus xhigh): 118 → 31, пауз 69 → 19, 28,8 → 7,3 с

Отчёт шага — `inventory/f8/decisions-e2e-a.md` (мутации — буквы оттуда; оставленные e2e — таблица «Оставленные e2e — путь»).

#### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `stream-lifecycle.e2e`: ««🚀 Запустить» на наборе — подтверждение, «Нет» возвращает карточку…» | Б-4 | подтверждение запуска, «Нет» без вызова | `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: ««Запустить» — сначала подтверждение без вызова, с подтверждением поток идёт…»; «Нет» — вид снова — пакет `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-outcomes.test.ts`: «confirm — вопрос «подпись, описание» с «Да» и «Нет» в живом месте: «Нет» — вид снова, «Да» — исполнение» |
| `stream-lifecycle.e2e`: ««✅ Завершить» на идущем потоке — подтверждение, «Нет»…» | Б-4 | то же для завершения | `stream-card.scode.test.ts`: ««Завершить» — сначала подтверждение без вызова, с подтверждением поток завершён»; пакет — как выше |
| `stream-lifecycle.e2e`: ««Да» на подтверждении завершения — поток завершён…» | Б-6 | путь «кнопка карточки → подтверждение → UC → карточка перечитана» | оставленный ««Да» на подтверждении запуска…» (тот же путь, дальше — шаг студентам); `stream-card.scode.test.ts`: ««Завершить» — …»; `backend/stream/src/stream/uc/get-stream.flags.uc.test.ts`: «управляющий: признаки совпадают с вопросами Ar»; `backend/stream/src/stream/uc/manage-stream.uc.test.ts`: «тема жива: completedAt — сейчас…»; M15 |
| `stream-lifecycle.e2e`: «завершение с учащимся — отказ «Нельзя завершить поток… ещё учатся»…» | Б-4 | отказ правила `studentsSettled` | `backend/stream/src/stream/uc/stream-students.uc.test.ts`: «студент active блокирует: STREAM_STUDENTS_IN_PROGRESS…»; `platform/domain/src/stream/stream/stream.rules.test.ts`: «в списке — все незавершённые…»; показ — `stream-card.scode.test.ts`: «отказ «студенты без исхода» — текст причины показан, экран и данные прежние»; M2 |
| `stream-lifecycle.e2e`: ««📁 В архив» на завершённом потоке — подтверждение, «Нет»…» | Б-4 | подтверждение архива | `stream-card.scode.test.ts`: ««В архив» — сначала подтверждение без вызова, с подтверждением поток в архиве»; пакет — как выше |
| `stream-lifecycle.e2e`: ««Да» на подтверждении архива…» | Б-6 | тот же путь для архива | оставленный ««Да» на подтверждении запуска…»; `stream-card.scode.test.ts`: ««В архив» — …»; `manage-stream.uc.test.ts`: «completed → archived» |
| `stream-lifecycle.e2e`: «запуск на карточке, устаревшей после чужого запуска…» | Б-4 | отказ перехода по статусу (гонка состояний домена, не порядок апдейтов) | `manage-stream.uc.test.ts`: «из active — STREAM_NOT_ENROLLING, студенты не тронуты, ничего не записано»; `platform/domain/src/stream/stream-launch.dcs.test.ts`: «поток не в наборе — STREAM_NOT_ENROLLING…»; показ отказа — `stream-card.scode.test.ts`: «отказ «студенты без исхода»…»; M14 |
| `stream-lifecycle.e2e`: «завершение на карточке, устаревшей после чужого завершения…» | Б-4 | то же для завершения | `manage-stream.uc.test.ts`: «из enrollment — STREAM_NOT_ACTIVE…»; `platform/domain/src/stream/stream/stream.ar.test.ts`: «из enrollment — STREAM_NOT_ACTIVE, state и события не меняются»; M15 |
| `stream-lifecycle.e2e`: «чужой ментор — карточка чужого потока без кнопок…» | Б-4 | доступность по праву | `get-stream.flags.uc.test.ts`: «неуправляющий (чужой ментор), поток %s: %s false при допустимом переходе»; `platform/domain/src/stream/stream/stream.policy.test.ts`: «чужой ментор — denied, даже ментор школы»; кнопки по флагам — `stream-card.scode.test.ts`: тесты карточки по флагам (ревью Ф8, MA1 «запуск виден всегда» роняет 6 `it` карточки; названный «ментор набора: запуск…» её не ловит); `canComplete` без `canManage` — тест флагов выше (MA6) |
| `stream-lifecycle.e2e`: «админ — lifecycle-кнопки на чужом потоке есть, в «Моих потоках» его нет» | Б-4 | право админа; «Мои потоки» по ментору | `stream.policy.test.ts`: «админ, не ментор потока — allowed»; `get-stream.flags.uc.test.ts`: «админ, не ментор: оба false, canManage остаётся true»; `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts`: «читает тот, кто открыл…», «потоков нет: список пуст, строки-действия нет»; M3 |
| `streams-alumni-review.e2e`: «мир: на пересмотре трое старше срока — давние первыми…» | Б-4 | порядок и кто не подлежит (UC зовётся напрямую — не путь) | `platform/domain/src/stream/alumni-review.dqs.test.ts`: «порядок: срок по возрастанию…», «основание не только от выпуска (живая запись): не в списке»; роль школы — `backend/stream/src/group-participant/group-facts.collector.test.ts`: «у кандидата все записи его человека (и живая тоже) и факты: роли…»; срок из зависимостей — `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`: «срок берётся из зависимостей модуля…»; константа — оставленный «уведомление… → экран по ссылке…» (M10) |
| `streams-alumni-review.e2e`: «Job: организатору одно сообщение «Пора пересмотреть выпускников»…» | Б-6 (+Б-4) | доставка Job → организаторам, Алексей одно, прочим тишина, повтор Job пуст | путь и число — оставленный «уведомление «Пора пересмотреть» с числом → экран по ссылке…» (проверка числа перенесена, M21); получатели — `backend/stream/src/group-participant/uc/list-school-organizers.uc.test.ts`: «организаторы школы — по userId в порядке списка сборки» (M8); `backend/stream/src/group-review/job/request-group-review.job.test.ts`: «пора троим: одно событие requested с count 3…», «повторный прогон в тот же день и до срока пуст…»; текст — снимок `alumniReviewDue` |
| `streams-alumni-review.e2e`: ««Оставить выбранных»: исключений нет…; через срок снова в списке…» | Б-6 (+Б-4) | второе действие экрана, новый срок | путь — оставленный «…экран по ссылке…»; `frontend/streams/logic/src/review-alumni/alumni-review.scode.test.ts`: «без подтверждения: keepAlumni с отмеченными…»; `backend/stream/src/student/uc/keep-alumni.uc.test.ts`: «организатор оставляет выпускника…»; `alumni-review.dqs.test.ts`: ««оставить» двигает срок…»; `request-group-review.job.test.ts`: «не ответившие через срок: снова одно событие…»; константа — M10 |
| `streams-alumni-review.e2e`: ««Отметить всех» отмечает всю пачку…» | Б-4 | выбор всех | `alumni-review.scode.test.ts`: «selectAll без входа отмечает всех строк…»; исключение — оставленный «…экран по ссылке…» |
| `streams-alumni-review.e2e`: «убранный не возвращается в пересмотр и через неделю; вернулся по заявке…» | Б-4 | основание «решение организатора», убранный выпуск | `alumni-review.dqs.test.ts`: «основания нет вовсе — не в списке: убранный организатором…»; `platform/domain/src/stream/group-bases.dqs.test.ts`: «убранный организатором выпускник — оба основания выпуска…», «решение организатора — основание само по себе…» (M19 — e2e не падал); заявка и принятие — `request-group-join.uc.test.ts`: «основания нет, участника нет…», `approve-join-request.uc.test.ts`: «организатор школы принимает заявку…» |
| `streams-catalog.e2e`: ««👥 Студенты» карточки — карточка студентов беседы…» | Б-4 | экран студентов | `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`: «без студента в адресе показан первый по порядку домена…», «у первого скрыта «◀️ Пред.»…»; тексты — снимки `streamStudents` |
| `streams-catalog.e2e`: ««📊 Прогресс» карточки — прогресс этого студента» | Б-4 | переход на прогресс | `stream-students.scode.test.ts`: ««📊 Прогресс» — прогресс текущего студента по записи»; экран — `frontend/learning/logic/src/shared/study-progress.scode.test.ts`, снимки `studyProgress` |
| `streams-catalog.e2e`: ««📋 Сравнить всех» карточки…» | Б-4 | экран сравнения | `stream-students.scode.test.ts`: ««📋 Сравнить всех» — сравнение потока…»; `stream-compare.scode.test.ts`: «строка — значок положения, имя из профиля и процент…» |
| `streams-catalog.e2e`: «студент потока: статусы и (c/t), кнопка выданного шага…» | Б-4 | что видит студент в программе | `frontend/learning/logic/src/shared/program-lesson.scode.test.ts`: «пример student: все шаги со статусом дерева, кнопками — только пройденные и текущий…»; `stream-program.scode.test.ts`: «пример student: статусы дерева…» |
| `streams-catalog.e2e`: «гость: проекты и уроки видны, шаги — «Шаг N» без кнопок и без тел» | Б-4 | что видит гость | `program-lesson.scode.test.ts`: «гость: шаги «Шаг N» без кнопок (openSteps пуст), UC заголовков не вызывается»; `stream-program.scode.test.ts`: «гость: как у ментора — число уроков без статусов…» |
| `streams-create.e2e`: ««🛠️ Менторинг» → «➕ Создать поток» → список опубликованных модулей…» | Б-6 (+Б-4) | вход в мастер | оставленные «модуль → форма → …» и «номер потока…» (`toForm` проходит «Менторинг → Создать поток → модуль»); `frontend/streams/logic/src/new-stream/stream-module-pick.scode.test.ts`: «опубликованные модули строками…», ««Обновить список» — экран тот же…», «дверь «%s» → экран» |
| `streams-create.e2e`: «место и слово при создании видны ментору на карточке» | Б-4 | место и слово | `stream-create.scode.test.ts`: «все шесть полей модуля из данных, название, старт, место и слово из формы…»; `backend/stream/src/stream/uc/create-stream.uc.test.ts`: «необязательные поля и слово доходят до записи как есть»; `stream-card.scode.test.ts`: «вправе править, слово задано: слово в данных…»; снимки `streamCard` |
| `streams-create.e2e`: «прошедшая дата — отказ на поле «Дата и время старта»…» | Б-4 | отказ поля формы | `stream-create.scode.test.ts`: «STREAM_START_IN_PAST ложится на поле startDate, остальное цело, перехода нет»; `create-stream.uc.test.ts`: «минуту назад — STREAM_START_IN_PAST…» |
| `streams-create.e2e`: ««⬅️ Другой модуль» — назад на выбор модуля» | Б-4 | дверь формы | `stream-create.scode.test.ts`: «дверь «%s» → экран» (`otherModule`) |
| `streams-create.e2e`: ««📋 Мои потоки» с формы…» | Б-4 | дверь формы | там же (`myStreams`); список — `mentor-streams.scode.test.ts`: «по умолчанию — «набор и идёт»…» |
| `streams-create.e2e`: «админ вне списка школы по ссылке на мастер … отказ UC на отправке» | Б-4 | политика создания | `stream.policy.test.ts`: «админ без списка школы — denied (как в legacy)» (якорь Ф6); проводка — `create-stream.uc.test.ts`: «пользователь с ролью GUEST — ACCESS_DENIED…»; `/link` — оставленные `streams-catalog.e2e` «/link на карточке…», `streams-enroll.e2e` «7.» |
| `streams-create.e2e`: ««✏️ Дата старта» нетронутая: … «Ничего не изменилось»…» | Б-9 | правка без изменений | пакет `node_modules/dmg-ui/packages/chat-ui/src/wizard/wizard.test.ts`: «правка без изменений: «Ничего не изменилось», курсор остаётся на итоге»; форма — `stream-edit.scode.test.ts`: ««Дата старта»: одно поле startDate…» |
| `streams-create.e2e`: «устаревшая форма: … «Данные изменились…»…» | Б-9 | конфликт версии формы | пакет `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-wizard-outcomes.test.ts`: «заметка «Данные изменились…», затем шаг первого изменившегося поля…»; версия — `stream-edit.scode.test.ts`: «режим правки несёт версию потока», ««Дата старта»: старт из поля уходит числом с версией экрана…» |
| `streams-enroll.e2e`: «1а. «Вы записаны» → «🎓 Моя учёба»…» | Б-6 (+Б-4) | выход на хаб | путь записи — «1.»; выход — `frontend/streams/logic/src/enroll-in-stream/stream-enrolled.scode.test.ts`: «дверь «%s» → выход» (`toStudy`); хаб — `frontend/learning/logic/src/my-study/study-hub.scode.test.ts` |
| `streams-enroll.e2e`: «2. поток со словом: … верное слово сообщением — «Вы записаны»…» | Б-6 | слово сообщением → запись | «3б.» и «7.» (проходят его дальше); экран — `stream-enroll.scode.test.ts`: «поток со словом: поле слова основное и «К потоку»; «Записаться» без слова скрыта» |
| `streams-enroll.e2e`: «4. ментор открывает экран записи своего потока…» | Б-4 | отказ UC ментору | `backend/stream/src/student/uc/enroll-student.uc.test.ts`: «порядок: закрыт → ментор → выбывший → …»; `stream-enroll.scode.test.ts`: «ментор потока: экран не прячет запись (отказ даёт домен)…»; `/link` — «7.» |
| `streams-enroll.e2e`: «5. «Покинуть учёбу»: подтверждение, «Да» — прощание…, ментору уведомление» | Б-6 | путь ухода и доставка ментору | «17.» (`andreyLeaves`: карточка → «Покинуть» → «Да» → ждёт «покинул учёбу» у ментора); `stream-card.scode.test.ts`: «сначала подтверждение, UC не вызван», «с подтверждением — dropStudent…, переход на «Вы покинули учёбу»»; `abandonment-recipients.dqs.test.ts`: «self + voluntary — адресат ментор потока…»; `drop-student.uc.test.ts`: «из active → abandoned { self, voluntary }, событие abandoned» |
| `streams-enroll.e2e`: «5а. «Нет» на подтверждении — карточка как была…» | Б-4 | «Нет» | `stream-card.scode.test.ts`: «сначала подтверждение, UC не вызван»; пакет `conversation-outcomes.test.ts`: «confirm — … «Нет» — вид снова…» |
| `streams-enroll.e2e`: «3а. «К потоку» → «Записаться» блокировку не снимает…» | Б-6 | блокировка после возврата | «3б.» (тот же возврат в блокировке); `stream-enroll.scode.test.ts`: «блокировка — attemptsLeft 0 и lockedUntil из чтения…»; `enroll-student.uc.test.ts`: «неверное и верное слово — TOO_MANY_ATTEMPTS (conflict) с lockedUntil…» |
| `streams-enroll.e2e`: «10. идущий поток: … «Заявка отправлена»…» | Б-6 (+Б-4) | заявка вместо записи | «12.» (проходит его дальше); `stream-enroll.scode.test.ts`: «поток идёт — вход открыт заявкой…»; `stream-enrolled.scode.test.ts`: «заявка requested — только название и состояние…», «заявка: «🎓 Моя учёба» скрыта…» |
| `streams-enroll.e2e`: «11. ментору пришло уведомление «Заявка в поток» с «✅ Принять»…» | Б-6 | уведомление ментору и «Принять» | «12.» (тот же путь до студента); ответ на нажатие — пакет `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-notices.test.ts`: «нажатие действия: UC вызван со входом записи…»; `approve-enrollment-request.uc.test.ts`: «ментор потока: заявка → active…» |
| `streams-enroll.e2e`: «14. ментор открывает выбывшего: «↩️ Вернуть в поток» есть…» | Б-4 | доступность возврата | `stream-students.scode.test.ts`: «canReinstate true, положение %s %j: кнопка есть — %j»; путь — «17.» |
| `streams-enroll.e2e`: «15. нажатие — подтверждение…; «Нет» запись не меняет» | Б-4 | подтверждение возврата | `stream-students.scode.test.ts`: «сначала подтверждение, UC не вызван»; пакет — как выше |
| `streams-enroll.e2e`: «16. «Да» возвращает запись…» | Б-6 | эффект возврата | «17.» (жмёт «Да», ждёт уведомление студенту); `reinstate-student.uc.test.ts`: «ментор потока: abandoned → active…»; `stream-students.scode.test.ts`: «с подтверждением: reinstateStudent…», «после выполнения — тот же адрес…» |
| `streams-enroll.e2e`: «18. администратор и ментор другого потока не видят «Вернуть в поток»…» | Б-4 | право возврата | `stream-students.scode.test.ts`: «админ, не ментор: выбывший, canReinstate false…»; `get-stream.flags.uc.test.ts`: «админ, не ментор: оба false, canManage остаётся true»; `reinstate-student.uc.test.ts`: «админ, не ментор потока — ACCESS_DENIED…» |
| `streams-group.e2e`: «посторонний вступил: организатору школы — ровно одно сообщение…» | Б-6 (+Б-4) | доставка `outsiderJoined` → организаторам | путь — оставленный «экран со строкой «— Аскар…»…» (`openOutsiders` ждёт уведомление и жмёт ссылку); имя и ник — `frontend/streams/logic/src/student-group/student-group-outsider.ncode.test.ts`: «имя и ник — из профиля…»; получатели — `list-school-organizers.uc.test.ts` (M8); событие — `accept-group-join.uc.test.ts`: «основания нет, участника нет: создаётся участник…» |
| `streams-group.e2e`: «запись `abandoned` без других оснований — посторонний…» | Б-4 | выбывший — не основание | `platform/domain/src/stream/school-student.dqs.test.ts`: «isStudent — false без живых записей»; `group-admission.dcs.test.ts`: «основания нет (ни записей, ни ролей): вход в обход и событие outsiderJoined»; доставка — как выше |
| `streams-group.e2e`: «вступил человек с основанием … тишина…» | Б-4 | основание — тишина | `group-admission.dcs.test.ts`: «основание есть (живая запись студента): тишина, участник не меняется»; `accept-group-join.uc.test.ts`: «основание есть (живая запись), участника нет: тишина…»; M4 |
| `streams-group.e2e`: «повтор того же апдейта вступления…» | Б-9 | повтор апдейта | пакет `node_modules/dmg-ui/packages/chat-ui/src/community/communities.test.ts`: «повтор сигнала (тот же вид, сообщество, участник и id) — UC один раз»; домен — `group-participant.ar.test.ts`: «уже в списке и не исключён…» (M5) |
| `streams-group.e2e`: «вошёл, вышел и вошёл тем же аккаунтом…» | Б-4 | выход снимает факт входа | `accept-outsider-leave.uc.test.ts`: «вышел вошедший в обход: вход убран и записан, событий нет»; `group-participant.ar.test.ts`: «основания нет: вход в обход с since = at, событие outsiderJoined…»; оболочка — `runners/u7-bot/src/ui/repeat-signals.test.ts`: «вид и участник независимы: «вышел» → «вошёл» → «вышел» проходит…»; строка одна — `list-group-outsiders.uc.test.ts`: «основания нет: строка со своим key = participantId…» |
| `streams-group.e2e`: «вошёл и вышел: вышедшего в списке … нет» | Б-4 | уход постороннего | `accept-outsider-leave.uc.test.ts`: «вышел вошедший в обход…»; `runners/u7-bot/src/ui/open-school-communities.community.test.ts`: «studentOutsiderLeft: тот же уход (left) → acceptOutsiderLeave участника…» |
| `streams-group.e2e`: `it.each` «ушёл %s: тишина…» (гость без учёбы, выбывший, неизвестный) | Б-4 / Б-9 | уход без живой записи | `school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» и соседние `live…` (ревью Ф8, D3 «`live` — все записи» роняет их ×3); ветка UC — `accept-group-leave.uc.test.ts`: «живая запись в потоке другой школы — событий нет…» (D3 его не роняет); неизвестный — пакет `communities.test.ts`: «незнакомый без strangers — UC не вызывается, warn stranger без данных», `open-school-communities.community.test.ts`: «ни у одного сигнала нет strangers…» |
| `streams-group.e2e`: «эхо исключения (участника убрал сам бот)…» | Б-9 | эхо бота | пакет `node_modules/dmg-ui/packages/tg-bot/src/updates/telegram-signals.test.ts`: `` `chat_member от самого бота (${name}) — ничего: эхо собственной операции` `` (ban и unban) |
| `streams-group.e2e`: `it.each` «%s: из группы студентов исключён ровно один раз…» (самовыход, by_mentor) | Б-6 | исключение по уходу | оставленный «после перезапуска процесса реакция одна…» (тот же самовыход, бан и разбан ровно один); by_mentor — то же событие (`mark-abandoned.uc.test.ts`: «причина by_mentor → abandoned { mentor, cause }, событие abandoned»); цель — группа студентов (`group-exclusions.dqs.test.ts`: «запись выбыла, оснований нет — исключить пользователя записи»); бан, затем разбан — пакет `node_modules/dmg-ui/packages/tg-bot/src/community/telegram-community.test.ts`: «ban на 300 с от часов теста, затем unban только если забанен…» |
| `streams-group.e2e`: «устаревшее событие `student.abandoned` у студента, который учится…» | Б-4 | живая запись — основание | `group-exclusions.dqs.test.ts`: «ушёл из потока A, в потоке B учится — исключать некого»; `group-bases.dqs.test.ts`: «живая запись — основание studying»; M7 |
| `streams-group.e2e`: `it.each` «%s: вступление постороннего организатору не уходит…» (группа сообщества, бывшая группа потока, чужая) | Б-4 / Б-9 | чужие группы | `runners/u7-bot/src/ui/open-school-communities.test.ts`: «сигнал группы сообщества школы — школьному исполнителю», «чужая группа — школьному исполнителю…», `test.each` «соседний id…»; пакет `communities.test.ts`: «незнакомое сообщество (keys → undefined) — UC не вызывается…» |
| `streams-group.e2e`: «заявка человека с основанием: бот одобряет сам…» | Б-4 | основание для заявки | `request-group-join.uc.test.ts`: «основание есть (запись студента): заявка одобрена сама, событие joinApproved(basis)»; Telegram — та же реакция `groupJoinApproval`, что в оставленном ««Принять»…»; `list-group-reactions.uc.test.ts`: «%s — цель: сообщество и человек из состояния участника» |
| `streams-group.e2e`: «заявка без основания: организатору — ровно одно сообщение…» | Б-6 (+Б-4) | доставка `joinRequested` | путь — оставленный ««Принять»…» (`openRequest` ждёт уведомление и жмёт ссылку); `group-join-request.ncode.test.ts`: «имя и ник — из профиля…», «одна ссылка — экран заявки…»; получатели — M8; `request-group-join.uc.test.ts`: «основания нет, участника нет: … заявка ждёт решения…» |
| `streams-group.e2e`: «заявка знакомого человека без основания: … имя из профиля» | Б-4 | имя из профиля | `group-join-request.ncode.test.ts`: «имя и ник — из профиля…», «у профиля нет ника — данные только с именем» |
| `streams-group.e2e`: «повтор того же апдейта заявки…» | Б-9 | повтор апдейта | пакет `communities.test.ts`: «повтор сигнала…»; `request-group-join.uc.test.ts`: «заявка уже ждёт решения…» (M6) |
| `streams-group.e2e`: «человек подал заявку ещё раз, пока первая ждёт…» | Б-4 | одна ждущая заявка | `request-group-join.uc.test.ts`: «заявка уже ждёт решения…»; `group-participant.ar.test.ts`: «заявка уже ждёт решения, основания нет…»; M6 |
| `streams-group.e2e`: `it.each` «%s: заявка — бот на неё не отвечает…» (три группы) | Б-4 / Б-9 | чужие группы для заявок | те же нижние `it`, что у строки выше о вступлении постороннего (`open-school-communities.test.ts`, пакет `communities.test.ts`) + `runners/u7-bot/src/ui/telegram-guests.student-group.test.ts`: «заявка в группу сообщества при заданной группе студентов — не зарегистрирован…» |
| `streams-group.e2e`: «после отказа человек подал новую заявку…» | Б-4 | отказ не блокирует | `group-participant.ar.test.ts`: «после отклонения новая заявка перезаписывает прежнюю…»; `request-group-join.uc.test.ts`: «после отклонения: запись участника обновляется…, заявка снова ждёт…» |
| `streams-group.e2e`: «заявка без основания: Алексей — и ментор, и организатор — получает ровно одно…» | Б-4 | получатели — только организаторы, по разу | `list-school-organizers.uc.test.ts` (M8); повтор доставки — пакет `conversation-notices.test.ts`: «повтор по событию-причине отсеян…» |
| `streams-group.e2e`: «вошёл в обход: Алексей с двумя ролями — одно сообщение…» | Б-4 | то же для постороннего | то же |
| `streams-group.e2e`: «исключённый вошёл снова в окне…» | Б-4 (+Б-9) | повторный вход исключённого | `group-participant.ar.test.ts`: «исключён и вошёл снова: новый вход…, событие повторяется»; `accept-group-join.uc.test.ts`: «участник исключён и вошёл снова…»; эхо бана — пакет `telegram-signals.test.ts` (как выше) |
| `streams-group.e2e`: ««Нет» в подтверждении — человек остаётся в списке…» | Б-4 | «Нет» | `group-outsiders.scode.test.ts`: «сначала подтверждение, UC не вызван»; пакет `conversation-outcomes.test.ts` |
| `streams-group.e2e`: `it.each` ««Принять», Telegram отвечает %i…» (400, 403) | Б-9 | отказ Telegram в реакции | пакет `communities.test.ts`: «недоставка — warn с операцией и причиной; повтор того же события доходит»; `telegram-community.test.ts`: «отказ 403 — blocked, warn с операцией approve и методом»; UC до реакции — `approve-join-request.uc.test.ts`: «организатор школы принимает заявку…» |
| `streams-group.e2e`: ««Отклонить», Telegram отвечает 400…» | Б-9 | то же | `communities.test.ts`: «недоставка…»; `telegram-community.test.ts`: «отказ %i — %s, warn с операцией decline и методом, без id» |
| `streams-group.e2e`: ««Исключить», Telegram отвечает 400 на бан…» | Б-9 | то же, разбан не вызван | `telegram-community.test.ts`: «ban отказал (403) — blocked: unban не вызван, warn с методом и кодом»; `communities.test.ts`: «недоставка…»; `exclude-outsider.uc.test.ts`: «организатор школы исключает постороннего…» |
| `streams-inactivity.e2e`: «5-й день: студенту ровно одно сообщение «Учёба стоит»…; ментору ничего» | Б-6 (+Б-4) | доставка 5-го дня | оставленный «ссылка «Учёба стоит» открывает карточку потока» (проходит его дальше); `platform/domain/src/stream/student/student.ar.test.ts`: «5 дней без шагов (от enrolledAt): предупреждение студенту, ментору ещё нет»; `backend/stream/src/student/job/inactivity-sweep.job.test.ts`: «5 дней без шагов…»; `study-stalled.ncode.test.ts`: «данные — дни из payload…» |
| `streams-inactivity.e2e`: «7-й день: ментору ровно одно «Кандидат на снятие»…» | Б-6 (+Б-4) | доставка 7-го дня | оставленный «после снятия…» (Job 7-го дня → уведомление ментору → ссылка); `inactivity-sweep.job.test.ts`: «на 5-й — студенту; на 6-й тихо; на 7-й студенту и ментору…»; `candidate-notice.ncode.test.ts`: «имя и название — из чтений, дни и wasWarned — из payload…» |
| `streams-inactivity.e2e`: «ссылка кандидата — экран со свежими днями; «Снять с учёбы»…» | Б-6 | путь снятия | оставленный «после снятия…» (тот же путь и дальше); `remove-candidate.scode.test.ts`: «ментор: название потока, имя студента, свежие дни…», «сначала подтверждение, UC не вызван», «с подтверждением — markAbandoned…» |
| `streams-inactivity.e2e`: «самовыход: ментору ровно одно «Студент покинул учёбу»…» | Б-6 (+Б-4) | доставка `abandoned(self)` ментору | `streams-enroll.e2e`: «17.» (`andreyLeaves` ждёт «покинул учёбу» у ментора); `abandonment-recipients.dqs.test.ts`: «self + voluntary — адресат ментор потока…»; `student-left.ncode.test.ts`; снимок `studentLeft` |
| `streams-inactivity.e2e`: «снятие по усмотрению ментора (by_mentor)…» | Б-6 (+Б-4) | то же уведомление по другой причине | оставленный «после снятия…» (`studentRemoved` тому же адресату); `abandonment-recipients.dqs.test.ts`: «mentor + by_mentor — адресат сам студент…» (M9); `student-removed.ncode.test.ts`: «причина %s: byMentor выводится из payload.cause…» |
| `streams-inactivity.e2e`: «шаг сбрасывает цепочку…» | Б-4 | отсчёт от последней активности | `student.ar.test.ts`: «дни считаются от последней активности по шагам…», «lastActionAt сдвигает inactiveDays…» (M16 — e2e не падал) |
| `streams-inactivity.e2e`: «получатель без собеседника: доставки нет…» | Б-6 / Б-9 | получатель без беседы | `streams-group.e2e`: «организатор школы без Telegram…» (тот же эффект, якорь); пакет `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversations.test.ts`: «нет собеседника у получателя — warn без данных, не бросает, ничего не доставлено» |
| `streams-next.e2e`: «выпускнику с карточки открывается «Что дальше?»…» | Б-6 (+Б-4) | дверь выбора | оставленный ««🔁 Хочу повторить» записан…» (`openNext`); `stream-next.scode.test.ts`: «прошёл: три выбора и «К потоку» доступны»; `stream-card.scode.test.ts`: «запись %s: canChooseNext false — «🤔 Что дальше?» скрыта…» |
| `streams-next.e2e`: «смена на «🤔 Пока не решил» не исключает…» | Б-4 | основание `graduate` | `group-bases.dqs.test.ts`: «выпускник без выбора — graduate, пока тема потока не удалена»; `group-exclusions.dqs.test.ts`: «ушёл из потока A…» (M7); `set-next-preference.uc.test.ts`: «advanced: «повторить» записано…» |
| `streams-next.e2e`: «экран называет, что ждёт после кнопки…» | Б-4 | текст выбора по данным | `stream-next.scode.test.ts`: «прошёл, модуль не последний: название следующего модуля из курса»; снимки `streamNext` |
| `streams-next.e2e`: ««🔁 Хочу повторить», затем «🤔 Пока не решил» — желание отменено…» | Б-4 | отмена желания | `backend/wish/src/wish/er/wish-from-next-choice.er.test.ts`: ««не решил» после «повторить»: желание прошлого выбора отменено»; `platform/domain/src/wish/wish-next-choice.dcs.test.ts`: «→ «не решил»: желание прошлого выбора отменено…» (M20); ребро потоки → желания — оставленный «🎯…»; `invite-wishers.er.test.ts`: «желаний нет — никто не спрашивается, событий нет» |
| `streams-topic.e2e`: «завершение потока с темой: личное — только выпускникам без основания…» | Б-6 (+Б-4) | доставка `completed` → выпускникам | доставка — `completeTopicStream` в каждом оставленном ждёт личные Айгуль и Бауржану; адресаты — `platform/domain/src/stream/stream-topic-leavers.dqs.test.ts`: «выбравший «дальше» не получает ничего, остальные — в порядке кандидатов»; `list-topic-warning-recipients.uc.test.ts`: «тема жива, у выпускника нет другого основания — он получатель…»; снимок `streamCompleted`; константа — три оставленных (M11) |
| `streams-topic.e2e`: «поток без темы: выпускнице — личное «темы нет…»; Job её не исключает» | Б-4 | ветка «темы нет» | `stream-topic-leavers.dqs.test.ts`: «потока без темы тоже: выпускник теряет основание и без неё…»; `stream-completed.ncode.test.ts`: «живой темы нет (getStream без дня удаления) — данные без topicRemovalDay»; `remove-stream-topics.job.test.ts`: «срок не вышел, тема без срока (поток идёт), темы нет… — поток не затронут»; `mark-stream-topic-finished.er.test.ts`: «темы нет — порт не зовётся…» |
| `streams-topic.e2e`: «тема прежней группы с вышедшим сроком…» | Б-4 | чужая тема | `remove-stream-topics.job.test.ts`: «тема чужая (foreign, смена группы): привязка снята, удаления и события нет, отметки нет»; M17 |

#### Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `streams-group.e2e`: ««Отклонить»: сначала подтверждение, Telegram не тронут; «Нет» — заявка ждёт, «Да» — …» | → ««Отклонить» → «Да»: declineChatJoinRequest ровно один, на экране итог «отклонена»; человеку бот не пишет»: сняты подтверждение и ветка «Нет» с паузой | Б-4 внутри сценария-смеси: `group-request.scode.test.ts`: «сначала подтверждение, UC не вызван»; «Нет» — пакет `conversation-outcomes.test.ts`. Путь не сокращён |
| `streams-next.e2e`: ««🔁 Хочу повторить» записан — …; при уходе по другой записи Марина остаётся в группе студентов» | → без второй половины (уход по другой записи, контрольное исключение, пауза), имя сужено | отрицательный случай «не исключили» держит юнит ниже: `group-exclusions.dqs.test.ts`: «ушёл из потока A, в потоке B учится — исключать некого» (M7). Мир `NEXT_WORLD` (живые записи только для удалённых сценариев) снят — мир по умолчанию |
| `streams-alumni-review.e2e`: «экран по ссылке: строки…» | → «уведомление «Пора пересмотреть» с числом → экран по ссылке: строки…»: + `expect` «Выпускников на пересмотр: 3.» | слита проверка из удалённого «Job…»: `AlumniReviewDueNotificationCode.load` без ветвления, теста кода нет (правило `dmg-ui`), число держал только e2e (M21) |
| `stream-lifecycle.e2e` | describe «… запуск, завершение, архив» → «… запуск»; мир сужен до потока набора и зачисленного; помощники `openMyStreams`/`pressRow` слиты в `openStreamCard`, `openFromCatalog`, `changeBehindCard` сняты | остались только данные и помощники оставленного `it` |
| `streams-topic.e2e` | из мира сняты поток без темы и Фариза, мир и describe смены группы | данные удалённых сценариев |
| шапки 9 файлов | → по строке на оставленный путь (П/Д/С/Н) и граница «тексты — снимки, ветки — код экрана» с названием владельцев | бриф § «Шапка файла — граница» |

### Ф8 · A2 · прочие e2e и интеграция (Opus xhigh): 156 → 44, пауз 38 → 11, 23,2 → 11,0 с

Отчёт шага — `inventory/f8/decisions-e2e-b.md` (мутации — буквы оттуда; оставленные e2e — таблица «Оставленные e2e — путь»).

#### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `runners/u7-bot/tests/e2e/community-groups.e2e.test.ts`: «бота добавили в группу сообщества (my_chat_member): роль добавившему» | Б-4 | `my_chat_member` → SUBSCRIBER добавившему | `runners/u7-bot/src/ui/open-school-bot-community.test.ts`: «бота добавили — SUBSCRIBER получает добавивший» (D); путь grammy → диспетчер — оставленный `community-groups.e2e` (D) |
| `community-groups.e2e.test.ts`: «вступление незнакомого в группу студентов: зарегистрирован гостем, роль подписчика не выдана» | Б-4 | регистрация по `chat_member` группы студентов; отсутствие SUBSCRIBER | регистрация — `runners/u7-bot/src/ui/telegram-guests.student-group.test.ts`: «вступил незнакомый — зарегистрирован гостем с именем «Тест»»; «роль не выдана» этот `it` не держал (C → 0) — «Дыра» п. 1 |
| `runners/u7-bot/tests/e2e/courses.e2e.test.ts`: ««↩️ Главное меню» каталога — меню беседы» | Б-6 | возврат в меню кнопкой | `school.e2e.test.ts`: «сквозной: … → главное меню» (тот же путь «↩️ Главное меню» → меню беседы); дверь каталога — `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts`: «пустой каталог — … выход mainMenu»; выход в меню — `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-outcomes.test.ts`: «exited — вход home, текст выхода…» |
| `courses.e2e.test.ts`: «неизвестный код по формату — заметка «Ссылка не найдена» и меню, без падения» | Б-9 | `/start <код>` без записи в хранилище | `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-links.test.ts`: «кода нет в хранилище: заметка и вход сигнала…»; хранилище — `runners/u7-bot/src/ui/file-link-store.test.ts`: «нет файла — undefined», «get с кодом не по формату — undefined…» |
| `courses.e2e.test.ts`: «после нажатия ссылки приглашения /link отвечает ссылкой на экран» | Б-6 | `/link` на экране, открытом из уведомления | уведомление → экран — `wish-notifications.e2e.test.ts`: «нажатие ссылки открывает экран приглашения…» (W2); `/link` — `courses.e2e`: «/link на экране беседы…» |
| `runners/u7-bot/tests/e2e/dev-persona.e2e.test.ts`: «/persona <ключ>: ответ в dev-чат, беседа персоны не тронута; следующие сообщения — от новой роли» | Б-6 | переключение персоны | `runners/u7-bot/scripts/dev-persona.test.ts`: «/persona <ключ> — переключение; домен дальше видит персону», «/persona от dev: ответ команды, роль сменилась…»; команда на grammy — оставленный «порядок: /persona ждёт…»; беседа по персоне — «персона по умолчанию…» |
| `dev-persona.e2e.test.ts`: «/persona без аргумента — список ролей в dev-чат, беседе не доходит» | Б-4 | список ролей | `scripts/dev-persona.test.ts`: «/persona без аргумента — список с текущей ролью», «/persona без аргумента — список ролей, роль не меняется» |
| `dev-persona.e2e.test.ts`: «вступление dev в группу сообщества — без подмены…» | Б-6 | подмена не применяется в группах | `runners/u7-bot/src/ui/update-dispatcher.test.ts`: «подмена dev и команды панели в группах не применяются, в том числе от dev»; путь группы на grammy — `community-groups.e2e` (D) |
| `dev-persona.e2e.test.ts`: «персона-админ: ответ в dev-чат, уровень меняется» | Б-4 | `/log_level` по подменённому апдейту | `update-dispatcher.test.ts`: «автор — по подменённому апдейту, ответ — в реальный dev-чат» (E, E2) |
| `dev-persona.e2e.test.ts`: «реальный аккаунт dev среди админов, но персона нет — тишина» | Б-4 | тишина не-админу | `update-dispatcher.test.ts`: «не админ — тишина: ни ответа, ни беседы» (E2) |
| `runners/u7-bot/tests/e2e/entry.e2e.test.ts`: «повтор апдейта с тем же update_id — ничего не дублирует…» | Б-9 | отсев повтора | `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation.test.ts`: «повтор сигнала по id — действие одно…»; `…/conversations.test.ts`: «повтор сигнала после перезапуска отсеян — id в снимке»; гость не дублируется — `runners/u7-bot/src/ui/telegram-guests.test.ts`: «знакомый — registerGuest не вызван» |
| `entry.e2e.test.ts`: «/START, /start@бот x y — меню беседы» | Б-9 | разбор команд | `node_modules/dmg-ui/packages/tg-bot/src/updates/telegram-signals.test.ts`: «/Start → как /start», «/start@bot abc — то же», «параметр два слова → вход точки /start…» |
| `entry.e2e.test.ts`: «/Help@бот — справка беседы» | Б-9 | регистр и суффикс | `telegram-signals.test.ts`: «/Tasks → как /tasks», «/x@bot — суффикс бота отброшен»; справка — `node_modules/dmg-ui/packages/tg-bot/testing/telegram-help-story.test.ts`: «справка — ровно один sendMessage без кнопок…» |
| `entry.e2e.test.ts`: «/start — меню беседы» | Б-6 | `/start` → меню | `peer-review-write.e2e.test.ts`: «8. на экране ввода /start — меню беседы…»; `entry.e2e`: «регистрирует гостя…» |
| `entry.e2e.test.ts`: «/help — справка экрана беседы» | Б-9 | `/help` | `telegram-help-story.test.ts`: «справка — ровно один sendMessage…»; `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-help.test.ts`: «живой экран: ровно одна заметка со справкой экрана…» |
| `entry.e2e.test.ts`: «/cancel — экран беседы заново» | Б-9 | `/cancel` без черновика | `conversation.test.ts`: «отмена без черновика — живой экран снова» |
| `entry.e2e.test.ts`: «/link — ссылка на экран беседы» | Б-9 | `/link` | `conversation-links.test.ts`: «живой экран: одна заметка без вариантов — текст ссылки и URL строкой…»; на сборке — `courses.e2e`: «/link на экране беседы…» |
| `entry.e2e.test.ts`: «/back — шаг назад: меню беседы» | Б-9 | `/back` | `node_modules/dmg-ui/packages/tg-bot/testing/telegram-back-story.test.ts`: «/back с путём: тот же экран, что у «Назад»…»; на сборке — `wish-questionnaire.e2e`: «из pending: «Хочу» → «/back» …» |
| `entry.e2e.test.ts`: «текст — «Выбери вариант.» беседы» | Б-6 | текст на экране без полей | `entry.e2e`: ««💬 Отзывы» правит то же сообщение, текст — беседе» (тот же ответ на сборке); `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-steps.test.ts`: «основное действие без полей свободным текстом не запускается — «Выбери вариант»» |
| `entry.e2e.test.ts`: «/cancel — тишина: ни экрана, ни ответа» | Б-9 | `/cancel` без беседы | `conversation.test.ts`: «отмена без живого экрана — ничего не показывается» |
| `entry.e2e.test.ts`: «человек со старой сессией в данных: текст — меню беседы, а не ответ прежнего механизма» | Б-15 | неиспользование `data/bot` прежнего механизма | кода, читающего `data/bot`, нет (поиск по `runners`, `platform`, `backend`, `scripts`); «текст без беседы — меню» — `entry.e2e`: «текст без живого экрана — меню беседы» |
| `entry.e2e.test.ts`: `each` «%i, %s: «↩️ Главное меню» — меню беседы с заметкой…» — 4 строки: хаб школы, каталог курсов, хаб «Моя учёба», «Мои потоки» | Б-6 | «↩️ Главное меню» → меню | путь — `school.e2e`: «сквозной: … → главное меню» (один путь — указание оркестратора); дверь `mainMenu` каждого экрана: `frontend/school/logic/src/explore-school/school-hub.scode.test.ts` `each` «дверь «%s» → экран», `frontend/courses/logic/src/browse-courses/course-card.scode.test.ts` «пустой каталог — … выход mainMenu», `frontend/learning/logic/src/my-study/study-hub.scode.test.ts` `each` «дверь «%s» → экран», `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts` `each` «дверь «%s» → экран»; заметка выхода — `conversation-outcomes.test.ts`: «exited — вход home, текст выхода…» |
| `entry.e2e.test.ts`: ««↩️ Главное меню» хаба — меню беседы» | Б-6 | то же | `school.e2e`: «сквозной: … → главное меню» |
| `entry.e2e.test.ts`: «ссылка беседы, нажатая в группе, — входа в школу нет» | Б-9 | нажатие чужого чата | `node_modules/dmg-ui/packages/tg-bot/src/updates/telegram-updates.test.ts`: «нажатие чужого чата не исполняется: в группе сигнала нет…»; заглушка — `runners/u7-bot/src/ui/stale-buttons.test.ts`: «нажатие в группе, даже со старым кодом» (N) |
| `entry.e2e.test.ts`: «правка сообщения и inline-запрос — без ответа и без сбоев» | Б-9 | виды апдейтов вне беседы | `telegram-signals.test.ts`: `each` «edited_message — ничего», «вид вне TELEGRAM_ALLOWED_UPDATES — ничего»; сборка — `update-dispatcher.test.ts`: «апдейты разных видов не бросают и доходят до беседы: правки, inline, чужие виды» |
| `runners/u7-bot/tests/e2e/learning-program.e2e.test.ts`: «гость: карточка → программа (проекты без статусов) → «К потоку» → карточка» (файл удалён) | Б-6 | программа потока гостю | путь к программе на сборке — `learning-step.e2e`: «студент: шаг программы — только материал…» (W3); гость — `frontend/learning/logic/src/shared/stream-program.scode.test.ts`: «гость: как у ментора — число уроков без статусов…», ««⬅️ К потоку» — переход в карточку потока» |
| `runners/u7-bot/tests/e2e/learning-step.e2e.test.ts`: «студент: занятие из хаба — шаг только с «Выполнено» и «Завершить занятие»; отметка ведёт на следующий шаг» | Б-6 | занятие → шаг → «Выполнено» | `learning-step.e2e`: «студент: «Выполнено» — следующий шаг…»; кнопки — `frontend/learning/logic/src/my-study/study-step.scode.test.ts`: «пример inSession…» |
| `learning-step.e2e.test.ts`: «студент: после отметки в занятии программа показывает пройденный шаг с навигацией…» | Б-4 | вид пройденного шага | `frontend/learning/logic/src/shared/program-step.scode.test.ts`: «пример completed: пройденный шаг — статус, полоса урока, тело; листание, «К текущему шагу» и «К уроку»» |
| `learning-step.e2e.test.ts`: «студент: последний шаг урока — «Следующий урок» и «Завершить занятие»; завершение занятия ведёт в хаб» | Б-6 | конец урока, `EndSession` | `learning-step.e2e`: «студент: «Выполнено» — … итог урока…»; `frontend/learning/logic/src/my-study/step-done.scode.test.ts`: ««Завершить занятие» — EndSession с записью и потоком; переход в хаб этого потока»; `EndSession` на сборке — `study-session-notifications.e2e`: «занятие закрыто таймером: «Вернуть» …» |
| `learning-step.e2e.test.ts`: «ментор: на карточке шага «Выполнено» и «К текущему шагу» нет» | Б-4 | права ментора на шаге | `program-step.scode.test.ts`: «ментор при идущем занятии в ответе: листание и «📖 К уроку»» и ещё 8 `it` (K) |
| `runners/u7-bot/tests/e2e/mentoring.e2e.test.ts`: ««Мои потоки» → поток → «Студенты» → «Итог»: три нажатия до итога…, четыре действия…» | Б-6 | путь до экрана итога | `mentoring.e2e`: «итог «Не пройден»…» проходит тот же путь; четыре действия — `frontend/mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts`: «есть право управлять потоком: все четыре действия и возврат к студенту» |
| `mentoring.e2e.test.ts`: «смена итога (Марина по «След. ▶️», «пройден»)…» | Б-6 | смена итога и сообщение | `study-outcome.e2e`: «смена исхода: студенту ещё одно сообщение «итог изменён»…»; экран — `student-outcome.scode.test.ts`: «итог уже есть: три итога доступны, и текущий тоже…» |
| `mentoring.e2e.test.ts`: «администратор вне списка школы: те же действия на чужом потоке» | Б-4 | права админа | `platform/domain/src/stream/stream/stream.policy.test.ts`: «админ, не ментор потока — allowed» (L) |
| `mentoring.e2e.test.ts`: `each` прав — 2 строки (организатор, чужой ментор) | Б-4 | отказ без права управления | `student-outcome.scode.test.ts`: «права управления нет (`canManage` потока false): четыре действия скрыты…»; `stream.policy.test.ts`: «чужой ментор — denied, даже ментор школы» |
| `mentoring.e2e.test.ts`: «история шагов публична: ментор и сам студент видят одну историю…» | Б-7 | `callers` чтения истории | объявление `callers` UC истории в снимке `docs/state` (`docs:gen --check`); то же решение Ф6 для `student-history` (Б-6) — `summary.md` трека |
| `runners/u7-bot/tests/e2e/peer-review-notifications.e2e.test.ts`: «completeStudent: приглашение Марине и ментору — по одной строке…» | Б-6 | доставка двух приглашений | `peer-review-notifications.e2e`: «ссылка субъекта…», «ссылка ментора…» (W7); тексты — снимки `subjectInvited completed`, `mentorInvited completed` (`runners/u7-bot/src/ui/open-school-bot.preview.test.ts`) |
| `peer-review-notifications.e2e.test.ts`: «dropStudent: тексты «покинул» — субъекту и ментору» | Б-4 | тексты по исходу | снимки `subjectInvited dropped`, `mentorInvited left`; доставка ментору на уход — `mentoring.e2e`: «снятие…» |
| `peer-review-notifications.e2e.test.ts`: «повтор судьбы — одна кампания и по одной строке субъекту и ментору» | Б-4 | идемпотентность ER | `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts`: «повтор с новым eventId — без записей и событий (D-47)», ««ушёл» уже есть — abandoned…» (G; e2e G не ловил) |
| `peer-review-notifications.e2e.test.ts`: «состав потока недоступен — кампании нет, строк нет…» | Б-4 | деградация ER | `create-student-campaign.er.test.ts`: «состав потока недоступен — Ok, warn …» |
| `peer-review-notifications.e2e.test.ts`: «субъект без профиля — приглашение только ментору, имя запасное «студент»» | Б-4 | нет профиля субъекта | `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.test.ts`: «профиля подопечного нет (пустой ответ) — данные без имени, уведомление уходит» (S); снимок `mentorInvited noName`; нет собеседника — `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversations.test.ts`: «нет собеседника у получателя — warn…» |
| `peer-review-notifications.e2e.test.ts`: «потока нет — ни субъекту, ни ментору ничего не приходит…» | Б-9 | задача без получателя | `node_modules/dmg-ui/packages/core/src/server/ui-notifier.test.ts`: «задачи нет среди поручений получателя — TASK_NOT_FOUND, доставки нет» |
| `peer-review-notifications.e2e.test.ts`: «исход never_started — тексты субъекту и ментору» | Б-4 | исход `never_started` | `platform/domain/src/peer-review/review-campaign/student-fate.dqs.test.ts`: «субъект никогда не начинал (neverStarted) → never_started»; снимок `subjectInvited neverStarted` |
| `peer-review-notifications.e2e.test.ts`: «первая запись — адресату одна строка «автор Марина, твой студент»; перезапись — по-прежнему одна» | Б-4 | отношение автора; нет второго уведомления | `frontend/peer-review/logic/src/read-scope-reviews/review-received.ncode.test.ts`: `each` «направление %s — relation %s…»; `backend/peer-review/src/review/uc/create-review.uc.test.ts`: «события нет (без повторного уведомления)» |
| `peer-review-notifications.e2e.test.ts`: «ментор написал студенту — «автор Алексей, твой ментор»» | Б-4 | relation `mentor` | `review-received.ncode.test.ts`: `each` строка `mentor_student`; снимок `reviewReceived mentor` |
| `peer-review-notifications.e2e.test.ts`: «студент написал студенту — «автор Марина, твой соученик»» | Б-4 | relation `classmate` | `review-received.ncode.test.ts`: `each` строка `student_student`; снимок `reviewReceived classmate` |
| `peer-review-notifications.e2e.test.ts`: «автор без профиля — строка уходит без имени» | Б-4 | нет профиля автора | `review-received.ncode.test.ts`: «профиля автора нет (пустой ответ) — данные без имени, уведомление уходит»; снимок `reviewReceived noName` |
| `peer-review-notifications.e2e.test.ts`: «событие судьбы — в чате субъекта и ментора ровно одно сообщение, кнопка — ссылка беседы» | Б-6 | одно сообщение-ссылка | `peer-review-notifications.e2e`: «ссылка субъекта…», «ссылка ментора…» (нажимают ту же ссылку) |
| `peer-review-notifications.e2e.test.ts`: «createReview — адресату ровно одно уведомление «новый отзыв», кнопка — ссылка беседы» | Б-6 | то же для отзыва | `peer-review-notifications.e2e`: «нажатие ссылки — отзывы потока…» |
| `peer-review-notifications.e2e.test.ts`: «нажатие ссылки приглашения открывает кампанию беседы» | Б-6 | ссылка → кампания | `peer-review-notifications.e2e`: «ссылка субъекта — кампания…» |
| `runners/u7-bot/tests/e2e/peer-review-write.e2e.test.ts`: «12. /link на отзывах потока — ссылка; у другого человека — те же отзывы: они публичны» | Б-6 | `/link` между людьми | `courses.e2e`: «/link на экране беседы…»; отзывы по ссылке — `peer-review-notifications.e2e`: «нажатие ссылки — отзывы потока…» |
| `peer-review-write.e2e.test.ts`: «7. 5 знаков — заметка и вопрос…; /cancel при введённом — подтверждение…» | Б-4 | короткий текст, отмена ввода | `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts`: «текст короче предела — rejected по полю text, UC не вызван»; подтверждение отмены — мастер `dmg-ui` |
| `peer-review-write.e2e.test.ts`: «7а. кнопка «❌ Отмена» при введённом — то же подтверждение…» | Б-4 | то же кнопкой | то же |
| `peer-review-write.e2e.test.ts`: «11. /link на экране ввода — ссылка; у другого человека … «Кампания не найдена»…» | Б-4 | чужая кампания по ссылке | `review-input.scode.test.ts`: «чужая кампания (ACCESS_DENIED) — тот же missing»; `/link` — `courses.e2e` |
| `peer-review-write.e2e.test.ts`: «11. /link на экране кампании — ссылка; у другого человека — «Кампания не найдена»…» | Б-4 | то же на кампании | `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts`: «чужая кампания (ACCESS_DENIED) — тот же missing, что и несуществующая» |
| `peer-review-write.e2e.test.ts`: «6. «След. ▶️» — стр. 2, карточка с одним адресатом — сразу ввод…» | Б-4 | листание хаба, один адресат | `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts`: «страница 1 из семи…», ««След.» — moved на страницу + 1», «open при единственном адресате — сразу ввод отзыва ему»; ввод и возврат — оставленный «5. …» |
| `peer-review-write.e2e.test.ts`: «3. «↩️ Главное меню» хаба — меню беседы» | Б-6 | выход в меню | `school.e2e`: «сквозной: … → главное меню» |
| `runners/u7-bot/tests/e2e/school.e2e.test.ts`: «хаб → Сообщество → Назад — возврат в хаб» | Б-4 | экран сообщества и возврат | `runners/u7-bot/src/ui/open-school-bot-screens.test.ts`: «хаб → Сообщество → /back → хаб»; `frontend/school/logic/src/explore-school/school-community.scode.test.ts`: «ссылка на группу — из сведений школы, статус ready» |
| `school.e2e.test.ts`: «у школы нет отзывов — заглушка с кнопкой «Назад»» | Б-4 | пустые отзывы | `frontend/school/logic/src/explore-school/school-reviews.scode.test.ts`: «отзывов нет — пусто…»; снимок `schoolReviews empty` |
| `school.e2e.test.ts`: «имя ментора и автора не нашлось — подставляется «неизвестно»» | Б-4 | неизвестные имена | `school-reviews.scode.test.ts`: «неизвестные имена — полей name и mentor нет»; `open-school-bot.preview.test.ts`: «имён и повода нет — «неизвестно», строки повода нет»; снимок `schoolReviews unknownNames` |
| `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts`: `each` — 3 строки (`school:hub:open:~1`, `app:main-menu`, `questionnaire:fill:resume:<uuid>`) | Б-6 | классы старых кодов | оставленная строка `stream:inactivity:drop-student-confirm:<uuid>` (A); каждый класс — `runners/u7-bot/src/ui/stale-buttons.test.ts`: `each` «данные «%s» — старая кнопка» |
| `stale-buttons.e2e.test.ts`: «после заглушки меню живое: нажатие его кнопки открывает экран» | Б-6 | меню после заглушки рабочее | оставленный `stale-buttons.e2e` (меню новым сообщением); нажатие меню → экран — `school.e2e`, `courses.e2e` |
| `stale-buttons.e2e.test.ts`: «человек без записи, никогда не открывавший беседу, — зарегистрирован гостем и видит меню» | Б-6 | регистрация после заглушки | `entry.e2e`: «регистрирует гостя…»; порядок заглушка → регистрация мутацией не различается (B → 0, «Сомнения» п. 6) |
| `stale-buttons.e2e.test.ts`: «повтор того же update_id: одно меню; отказ порта на второй ответ не бросает» | Б-4 | повтор и сбой порта | `stale-buttons.test.ts`: «данные с двоеточием — один ответ … с тем же update_id…», «отказ порта на ответ — не бросает…»; повтор — `conversation.test.ts`: «повтор сигнала по id…» |
| `stale-buttons.e2e.test.ts`: «нажатие в сообщении группы: меню не открывается…» | Б-4 | группа | `stale-buttons.test.ts`: «нажатие в группе, даже со старым кодом» (N) |
| `stale-buttons.e2e.test.ts`: «нажатие, чей автор не хозяин личного чата…» | Б-4 | чужой личный чат | `stale-buttons.test.ts`: «нажатие в чужом личном чате: from.id не равен chat.id», `each` «личный чат с неположительным id %i» (N) |
| `runners/u7-bot/tests/e2e/student-dmg.e2e.test.ts`: «зачисление на поток не добавляет роль STUDENT — роли прежние» (файл удалён) | Б-15 / Б-7 | инвариант «учёба не трогает роли» | роли `STUDENT` в домене нет: `roles` — `"GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN"` (тип и снимок `docs/state/open-school/user/addRoleToUser.md`); смена роли из модуля потока — новое ребро графа к `addRoleToUser`/`joinCommunity`, красный `docs:gen --check` |
| `student-dmg.e2e.test.ts`: «завершение, самовыход и снятие «выбыл» не снимают роль STUDENT — роли прежние» | Б-15 / Б-7 | то же | то же |
| `runners/u7-bot/tests/e2e/study-hub.e2e.test.ts`: «окончивший (Марина, advanced, поток идёт)…» | Б-4 | хаб «пройден», «📋 Поток» → «Что дальше?» | `frontend/learning/logic/src/my-study/study-hub.scode.test.ts`: «пример advanced…», «учится: «📋 Поток» нет …; кнопка — у записи с итогом (путь к «Что дальше?»)»; `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: «завершённая запись этого потока: canChooseNext…, «🤔 Что дальше?» доступна»; меню — `frontend/home/logic/src/open-menu/home-menu.scode.test.ts`: `each` «%s — состав дверей»; снимок `studyHub advanced` |
| `study-hub.e2e.test.ts`: «ушедший (Андрей, обе записи закрыты)…» | Б-4 | список, порядок, «ушёл» | `study-hub.scode.test.ts`: «записей несколько, живой нет, адрес пуст: список…», «порядок строк тот же, что в ответе…», «строка списка — действие «открыть»…», «пример left…»; `stream-card.scode.test.ts`: `each` «запись %s: canChooseNext false…» (abandoned) |
| `study-hub.e2e.test.ts`: «поток завершён (Дмитрий…)…» | Б-4 | признак «поток завершён» | `study-hub.scode.test.ts`: `each` «исход, поток %s: признак «поток завершён»…», «пример streamEnded…»; снимок `studyHub streamEnded` |
| `study-hub.e2e.test.ts`: «человек без записей (Гость): кнопки «🎓 Моя учёба» в меню нет» | Б-4 | состав меню гостя | `home-menu.scode.test.ts`: `each` «%s — состав дверей» (строка «гость») |
| `study-hub.e2e.test.ts`: ««📊 Мой прогресс» (Андрей)… «⬅️ К учёбе» возвращает в хаб» | Б-4 | дверь прогресса и возврат | `study-hub.scode.test.ts`: «кнопка есть и ведёт на прогресс записи…»; `frontend/learning/logic/src/shared/study-progress.scode.test.ts`: ««К учёбе» студента — запись этого потока в хабе…» |
| `study-hub.e2e.test.ts`: ««📊 Мой прогресс» (Марина, итог «пройден»): прогресс закрытой записи виден» | Б-4 | прогресс закрытой записи | `study-progress.scode.test.ts`: «студент: три чтения…», `each` «%s, запись «%s»: кнопки %j» |
| `study-hub.e2e.test.ts`: «занятие идёт (Андрей): хаб показывает «Продолжить занятие» вместо «Начать»» | Б-4 | кнопки занятия | `study-hub.scode.test.ts`: «занятие идёт: «Продолжить занятие» и «Завершить занятие»…» (I) |
| `study-hub.e2e.test.ts`: «`/study` студента (Андрей) открывает хаб его живой записи» | Б-6 | точка входа `study` | `entry.e2e`: «/study <текст> — «Моя учёба»…» (P); точки входа — снимок `docs/state/index.md` (P) |
| `study-hub.e2e.test.ts`: «`/study` гостя: понятный ответ «не записан», как у кнопки» | Б-4 | хаб без записей | `study-hub.scode.test.ts`: «пример empty…», «записей нет: ни «Программы», ни «Моего потока»»; снимок `studyHub empty` |
| `study-hub.e2e.test.ts`: ««↩️ Главное меню» из хаба — меню беседы…» | Б-6 | выход в меню | `school.e2e`: «сквозной: … → главное меню»; дверь — `study-hub.scode.test.ts`: `each` «дверь «%s» → экран» (`mainMenu`) |
| `study-hub.e2e.test.ts`: «`/link` на хабе (Андрей): …у Марины по ней открывается её хаб» | Б-6 | ссылка на хаб другому человеку | `courses.e2e`: «/link на экране беседы — …у другого человека — тот же экран с его данными»; `study-hub.scode.test.ts`: «streamId не из записей человека (чужой, старый): как без адреса — живая запись; отказа нет»; `conversation-links.test.ts`: «экран открыт по адресу из хранилища…» |
| `runners/u7-bot/tests/e2e/study-outcome.e2e.test.ts`: «последний шаг: ментору ровно одно сообщение «пора поставить итог»…» | Б-6 | доставка `programFinished` | `study-outcome.e2e`: «ссылка сообщения открывает прогресс студента…»; получатели — `backend/stream/src/stream/uc/list-stream-mentors.uc.test.ts`: «поток есть — один ментор потока»; снимок `programFinished finished` |
| `study-outcome.e2e.test.ts`: «шаги до последнего: сообщения нет; повтор последнего шага — второго сообщения нет» | Б-4 | одно событие на конец программы | `platform/domain/src/stream/student/student.ar.test.ts`: «повтор последнего шага → STUDENT_SESSION_REQUIRED…, второго programFinished…», «завершает шаг и выдаёт следующий → completed, события нет»; `backend/stream/src/student/uc/complete-step.uc.test.ts`: «последний шаг программы: … по одному разу» |
| `study-outcome.e2e.test.ts`: `each` исходов — 2 строки (`not_advanced`, `unfinished`) | Б-4 | тексты и доступность по исходу | `frontend/streams/logic/src/choose-next/stream-next.scode.test.ts`: «не прошёл (not_advanced)…», «не пройден (unfinished)…»; `study-outcome.ncode.test.ts`: `each` «исход %s — место модуля не читается…»; снимки `studyOutcome notAdvanced`, `unfinished` |
| `study-outcome.e2e.test.ts`: «повтор того же исхода — нового сообщения нет…» | Б-4 | нет события на повтор | `student.ar.test.ts`: «повтор того же исхода — Ok, … событий нет» |
| `study-outcome.e2e.test.ts`: «итог для человека без собеседника: сообщения нет, в логе warn…» | Б-9 | нет собеседника | `conversations.test.ts`: «нет собеседника у получателя — warn без данных, не бросает, ничего не доставлено»; `runners/u7-bot/src/ui/telegram-people.test.ts`: «peerOf неизвестного uuid — undefined» |
| `study-outcome.e2e.test.ts`: «программа пройдена для потока без ментора…: тишина» | Б-4 | пустые получатели | `list-stream-mentors.uc.test.ts`: «потока нет — пустой массив, не ошибка»; `ui-notifier.test.ts`: «получатели — поля выхода UC…» |
| `runners/u7-bot/tests/e2e/study-session-notifications.e2e.test.ts`: «напоминание за 20 минут: «Продолжаю», «Завершить занятие» и ссылка на хаб» | Б-6 | состав напоминания | `study-session-notifications.e2e`: «одно нажатие «Продолжаю»…» (то же напоминание); ссылка — `frontend/learning/logic/src/my-study/session-reminder.ncode.test.ts`: «хаб учёбы потока из payload»; снимки `sessionReminder` |
| `study-session-notifications.e2e.test.ts`: ««Завершить занятие» из напоминания: занятие закрыто…» | Б-6 | `EndSession` из уведомления | `study-session-notifications.e2e`: «занятие закрыто таймером: «Вернуть» …» (нажимает «Завершить занятие» прежнего напоминания) |
| `study-session-notifications.e2e.test.ts`: ««Вернуть» после начала нового занятия — отказ «прошлое вернуть нельзя»» | Б-4 | `STUDENT_SESSION_SUPERSEDED` | `student.ar.test.ts`: «есть новое открытое занятие — STUDENT_SESSION_SUPERSEDED, запись не меняется»; проводка отказа в уведомление — оставленный «…уже закрыто…» |
| `study-session-notifications.e2e.test.ts`: ««Вернуть» после срока (3 часа) — отказ «срок возврата истёк»» | Б-4 | окно возврата | `student.ar.test.ts`: «окно возврата — 3 часа от автозакрытия…»; `backend/stream/src/student/uc/return-session.uc.test.ts`: «прошло больше 3 часов — STUDENT_RETURN_EXPIRED» (J) |
| `study-session-notifications.e2e.test.ts`: «чужая кнопка: человек, не получатель уведомления, занятие не продлевает» | Б-9 | действие из чужой беседы | `conversations.test.ts`: «ссылка действия из беседы другой личности — «Эта кнопка устарела.», UC не вызван» |
| `runners/u7-bot/tests/e2e/wish-notifications.e2e.test.ts`: «желание → открытие набора: желающему одно сообщение с курсом, потоком и ссылкой…» | Б-6 | доставка `wishInvited` | `wish-notifications.e2e`: «нажатие ссылки открывает экран приглашения…»; снимок `wishInvited course` |
| `wish-notifications.e2e.test.ts`: «автор — сам ментор курса: ему не шлют, второй ментор получает» | Б-4 | исключение автора | `platform/domain/src/stream/course-mentors.dqs.test.ts`: «mentorIds — exceptUserId исключает ментора, остальные остаются» (F); связь `exceptUserId ← userId` — снимок `docs/state/openSchoolUi/courses/wishConfirmed.md` |
| `wish-notifications.e2e.test.ts`: «открытие набора — в чат желающего ровно одно приглашение: беседа …» | Б-6 | одно сообщение | `wish-notifications.e2e`: «нажатие ссылки открывает экран приглашения…» |
| `runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts`: ««Хочу» на экране желания (после отмены прежнего желания) — то же «Приглашение»…» | Б-6 | второй вход в анкету | `wish-questionnaire.e2e`: ««Хочу» в карточке курса с анкетой…», «закрывает анкету и желание… «Хочу» снова доступно…»; `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`: «курс с анкетой: «Хочу» ведёт на «Приглашение» анкеты по её id» |
| `wish-questionnaire.e2e.test.ts`: «завершённая анкета — «Продолжить анкету» на экране желания нет» | Б-4 | экран желания confirmed | `course-wish.scode.test.ts`: «confirmed — можно отменить», «не pending — анкеты не читаются» |
| `wish-questionnaire.e2e.test.ts`: «меню; возврат через «Курсы» и «Моё желание» — на текущем вопросе, неотправленные отметки пропали…» | Б-6 | возврат в анкету | `wish-questionnaire.e2e`: «из pending: «Хочу» → «/back» → …»; отметки в адресе — `frontend/questionnaire/logic/src/fill-questionnaire/questionnaire.scode.test.ts`: «отметка — переход на тот же экран с переключённым выбором, answer не вызван» |
| `wish-questionnaire.e2e.test.ts`: «одиночный правится на месте: список, цифры одним рядом…» | Б-4 | вид одиночного вопроса | `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts`: «одиночный: подписи — номера вариантов, один ряд «digits»…», «следа в истории нет: сообщение правится на месте»; `questionnaire.scode.test.ts`: «нажатие — один answer…»; снимок `questionnaire single` |
| `wish-questionnaire.e2e.test.ts`: «текст — новым сообщением: следующий вопрос приходит новым, у прежнего кнопок нет» | Б-9 | показ после текста | `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-show.test.ts`: «после текста собеседника — новое сообщение, прежнее место — retire» |
| `wish-questionnaire.e2e.test.ts`: «множественный: «След.» только при отметках, отметка — [x] и «1✓»…» | Б-4 | множественный выбор | `questionnaire.scode.test.ts`: «возврат к множественному, сняты все отметки — ни next, ни keep…» (M; e2e M не ловил); `questionnaire.view.test.ts`: «множественный: у отмеченных «✓»…»; снимок `questionnaire multipleMarked` |
| `wish-questionnaire.e2e.test.ts`: ««Пред.» и «оставить»: прежние ответы видны…, дублей нет» | Б-4 | keep | `questionnaire.scode.test.ts`: `each` «анкета — оставить прежний ответ»; `backend/questionnaire/src/questionnaire/uc/keep-answer.uc.test.ts`: «в конце маршрута: запись цела, анкета completed, событие completed»; `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «запись нетронута, следующий вопрос…» (keepAnswer); `questionnaire.view.test.ts`: ««Пред.» и «След.» (оставить, keep…)…» |
| `wish-questionnaire.e2e.test.ts`: «переответ: назад к первому, «2» — запись одна…» | Б-4 | переответ | `questionnaire.ar.test.ts`: «одна запись на questionCode: позиция прежняя…»; `questionnaire.scode.test.ts`: ««Пред.» — один goBack…» |
| `wish-questionnaire.e2e.test.ts`: «старая кнопка: повторное нажатие по данным ответа на первый вопрос — «Экран обновился.»…» | Б-9 | устаревшая ссылка действия | `conversation.test.ts`: «устаревшая ссылка действия — вид с пометкой «Экран обновился.», UC не вызван» |
| `wish-questionnaire.e2e.test.ts`: ««Другое» с уточнением (множественный)…» | Б-4 | уточнение | `questionnaire.ar.test.ts`: «множественный: withText среди кодов — шаг…», «уточнение: строка пишется в answerText…»; `questionnaire.view.test.ts`: «шаг уточнения множественного…»; снимок `questionnaire clarify` |
| `wish-questionnaire.e2e.test.ts`: ««Пропустить» уточнение…» | Б-4 | пропуск уточнения | `questionnaire.ar.test.ts`: «на шаге: флаг снят, answerText не пишется, следующий вопрос»; `questionnaire.scode.test.ts`: ««Пропустить» — один skipClarification…» |
| `wish-questionnaire.e2e.test.ts`: «хвост по ответу: base → base_days, base_time; назад и intensive → …» | Б-4 | ветки пула | `platform/domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts`: «индекс и total считаются по активной ветке…», «ветка base: 10 кодов…», «ветка intensive: 9 кодов…», «ветка intensive: ответы base_days и base_time сняты»; `questionnaire.ar.test.ts`: «intensity base → intensive…»; пул на сборке — оставленный «нет обрезки…» |
| `runners/u7-bot/tests/wish/wish-legacy-records.integration.test.ts`: «чтение: запись без updatedAt и version видна, createdAt как есть» | Б-6 (+Б-9) | чтение наследной записи | оставленный «cancel-wish: файл переписан…» читает ту же запись (H роняет оба); фолбэк — `node_modules/dmg-core/src/domain/aggregate/aggregate-def.test.ts`: «state читает запись без updatedAt как updatedAt = createdAt», `node_modules/dmg-core/src/app/uow/repository.test.ts`: «восстановленный legacy (0), запись без version — ок» |

Итого удалено 112 прогонов: Б-4 — 54, Б-6 — 38, Б-9 — 16, Б-15 — 3, Б-7 — 1.

#### Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `stale-buttons.e2e.test.ts`: `each` по 4 старым кодам | → один `it` «подтверждение с uuid записи: один ответ, меню новым сообщением, домен не тронут, лог без данных» | классы кодов — юнит `stale-buttons.test.ts`; на сборке нужна одна проводка (A) — оставлен самый «тяжёлый» код с uuid записи |
| `entry.e2e.test.ts`: «/study <текст> — «Моя учёба»…» | `describe` «команды: регистр и @бот» → `describe` «команды и текст без экрана» (свой мир `entry-commands`) | прежний `describe` удалён целиком (Б-9) |
| `entry.e2e.test.ts`: «текст — меню беседы» | → «текст без живого экрана — меню беседы», в тот же `describe` | имя — по поведению; держит и удалённый «человек со старой сессией…» |
| `wish-legacy-records.integration.test.ts`: шапка | переписана | граница: чтение без `updatedAt`/`version` — `dmg-core` |
| шапки 15 оставленных e2e | переписаны | пути с метками П/Д/С/Н, граница «тексты — снимки, ветки — код экрана» и где лежит удалённое |
| все 15 файлов | убраны ставшие неиспользуемыми помощники, константы и миры удалённых `it`: `courses` — `openEnrollment`, `INVITE_LINK`, `MENU_HINT`; `dev-persona` — `levelChanges`, `sentMessages`, `textsOf`; `entry` — `CAPSULE`, `textsOf`, `sentCount`, `LINK_PREFIX`; `learning-step` — `pressMatching`, `NUMBERED`; `mentoring` — `toStudentsFromCatalog`; `peer-review-notifications` — `invitesOf`, `storedCampaigns`, `NEVER_STARTED_WORLD` и др.; `peer-review-write` — `PAGER_WORLD`, `linkCodeOf`, `openStreamCard`; `school` — `WORLD_WITHOUT_REVIEWS`, `WORLD_WITH_UNKNOWN_NAMES`; `stale-buttons` — `OLD_CODES`, `staleAnswers`; `study-hub` — `openHub`; `study-outcome` — `warnedNoChat`, импорты `StudentEvents`, `envelopeOf`; `study-session-notifications` — `END_REPLY`, `RETURN_WINDOW_MINUTES`; `wish-notifications` — `MENTOR_UUID`, импорт `BotWorld`; `wish-questionnaire` — `answerAll`, `beginPool`, `answerUxTo`, `buttonOf`, `codesOf`, `WISHED` и константы | мир, помощники `tests/helpers` и `tests/worlds` не менялись |

### Ф8 · B · оболочка, инфра, миры, помощники (Sonnet): 491 → 460 `it` (940 → 909 тестов)

Отчёт шага — `inventory/f8/decisions-runner.md` (мутации — буквы оттуда; оставленные e2e — таблица «Оставленные e2e — путь»).

#### Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `src/shared/markdown.test.ts`: «ссылка `[text](url)` с _ в URL — не ломается» | Б-9 | `convert()` пакета оставляет ссылку с `_` | свой код — `markdown.test.ts`: «blockquote со ссылкой — сохраняет > и ссылку» (ссылка с `_` в URL + валидатор), Ma, Mc; ветка ссылки — пакет |
| `markdown.test.ts`: «**bold** → *bold*» | Б-9 | `convert()` пакета | проводка «наш вызов дошёл до пакета» остаётся: «таблица преобразуется в список с \| разделителем» (экранированный `\|` даёт только `convert`), Ma |
| `markdown.test.ts`: «`code` сохраняется» | Б-9 | то же | то же, Ma |
| `markdown.test.ts`: «```code block``` сохраняется» | Б-9 | то же | то же; наша ветка «таблица внутри кодового блока» и «перенос в bash-блоке» остаются |
| `markdown.test.ts`: «точка экранируется» | Б-9 | экранирование `.` пакетом | Ma (после: таблица, blockquote, hard break, bash-блок) |
| `markdown.test.ts`: «! экранируется» | Б-9 | экранирование `!` пакетом | то же |
| `markdown.test.ts`: «реальный контент с blockquote + ссылкой + кодом» | Б-6 | ссылка с `_` в blockquote + код, проверка `_` через валидатор | «blockquote со ссылкой — сохраняет > и ссылку» (тот же класс входа; проверяет `valid` целиком — строже), Mc |
| `src/shared/markdown-validator.test.ts`: «экранированные "\[ \]" — OK» | Б-6 | пара `\X` вне кода | «экранированные скобки "\( \)" — OK» (та же ветка пары), Mb |
| `markdown-validator.test.ts`: «экранированный "\#" — OK» | Б-6 | то же | то же, Mb |
| `markdown-validator.test.ts`: «экранированные "\{ \}" — OK» | Б-6 | то же | то же, Mb |
| `markdown-validator.test.ts`: «\\. — invalid» | Б-6 | слепая зона `\\X` для `.` | «\\! — литеральный \ + голой ! — invalid» (та же ветка: пара `\\`, затем голый зарезервированный символ из того же набора) |
| `markdown-validator.test.ts`: «\! — корректное экранирование — valid» | Б-6 | пара `\X` | «экранированные скобки "\( \)" — OK», «\\*bold* — формально валидный жирный», Mb |
| `markdown-validator.test.ts`: «ссылка [t](https://a.b/c) — valid» | Б-6 | распознавание ссылки | «зарезервированные символы внутри URL ссылки не считаются ошибкой» (та же ветка, URL с `_ - .` — строже), Mc |
| `src/ui/open-school-bot-home.test.ts`: ««🏫 Школа» правит то же сообщение: на экране хаб школы» | Б-6 | меню → хаб правкой того же сообщения, заголовок | `open-school-bot-screens.test.ts`: «/start → «🏫 Школа» — хаб…» (надмножество: тот же вход, `editMessageText`, `message_id`, заголовок, сущности, кнопки), Mf |
| `open-school-bot-screens.test.ts`: ««Отзывы» — карточка 1/N, «След.» правит то же сообщение, последняя без «След.», «Пред.» назад» | Б-4 | счётчик «i/N», доступность «След./Пред.», правка на месте | счётчик — `school-reviews.view` + снимки `schoolReviews` (Md1); доступность и листание — `school-reviews.scode.test.ts`: «первая из трёх… / средняя… / последняя…», «След. — moved на страницу + 1» (Md2); проводка хранилища отзывов — `data-capsule.test.ts`: «След. ▶️ на отзывах из капсулы…» (Md1, Md2, Mw); правка на месте — тот же механизм, что в оставленном «/start → «🏫 Школа»» |
| `open-school-bot-screens.test.ts`: ««Назад» из отзывов — хаб, «ℹ️ Инфо» — сведения, оттуда снова хаб» | Б-4 | переходы хаб ↔ отзывы/сведения, текст сведений, автокнопка «Назад» | переход «След. → хаб» и данные — `school-hub.scode.test.ts` (хаб, «Отзывы — moved»), `school-info.scode.test.ts`; текст сведений — снимки `schoolInfo` (Md3); «Назад» на отзывах — `data-capsule`: ««Назад» на отзывах из капсулы — хаб школы» (Mf); автокнопка (D-UI-108) — `dmg-ui/chat-ui`; оставленный «хаб → Сообщество → /back → хаб» проверяет метку «Назад» |
| `open-school-bot-screens.test.ts`: «отзывы: «След.» → «Назад» → хаб — замена страницы, а не возврат на предыдущую» | Б-4 / Б-9 | переход на тот же экран с другими параметрами не растит путь | `node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-path.test.ts:800` «переход на тот же экран с другими параметрами путь не растит» (тот же код `chat-ui`, который зовёт `OpenSchoolBot`); `moved` на тот же экран — `school-reviews.scode.test.ts` |
| `src/ui/open-school-communities.community.test.ts`: «реакций ровно семь…» | Б-7 | состав реакций манифеста | `docs:gen --check` красный при потере или переименовании реакции (Dr, Dn); каждая реакция — свой `it` оставлен |
| то же: «сигналы = сигналы школы + сигналы группы студентов, в этом порядке, те же объекты» | Б-7 | состав объединения | `docs:gen --check` красный без сигналов группы студентов (Ds); порядок — Dp: не держит никто, но порядок читает только граф, и он сортируется |
| то же: «реакции = реакции группы студентов, у школы реакций нет» | Б-7 | состав реакций объединения | Dr, Ds |
| то же: «имена сигналов и реакций в объединении уникальны (CH-03)» | Б-7 | CH-03 и перечень 14 имён | Dd: красны `docs:gen --check` и `arch:check`; перечень имён — `docs:gen --check` (Dr, Ds, Dn) |
| `src/ui/open-school-bot-community.test.ts`: «вступил незнакомый — зарегистрирован гостем и стал подписчиком» | Б-6 | порядок «регистрация гостя → сигнал» на сборке `OpenSchoolBot` для `chat_member` | регистрация по `chat_member` — `telegram-guests.community.test.ts`: «вступил незнакомый — зарегистрирован гостем с именем «Тест»»; порядок — `open-school-bot-community.test.ts`: «бота добавил незнакомый…» и `open-school-bot-story.test.ts`: «незнакомый человек зарегистрирован до приёма…» (Mo) |
| `src/ui/telegram-guests.community.test.ts`: «TELEGRAM_ID_TAKEN (гонка) — успех, записи об ошибке нет» | Б-6 | ветка `ensure` для гонки | `telegram-guests.test.ts`: «TELEGRAM_ID_TAKEN (гонка)…» — тот же `ensure`, различие только в извлечении отправителя (Me) |
| `src/ui/update-dispatcher.test.ts`: «апдейты одного чата — по одному, в порядке прихода» | Б-6 | очередь чата в диспетчере | та же строка кода держат «второй апдейт группы сообщества ждёт, пока беседа держит первый», «`/persona` ждёт…», «команда админа ждёт…» (Mk); свой класс очереди — `chat-queues.test.ts` |
| `tests/worlds/equivalence.test.ts` целиком (5): ключевые пользователи / курсы / потоки / студенты / кампании и отзывы | Б-7, Б-11 | uuid-перечень мира `core-education`, «эквивалентность templates» | перечень — копия литералов `core-education.ts`: сверять не с чем (каталога `templates` нет); потребитель сущности падает на своём месте (`data-capsule`, `open-school-bot-*.test` на людях 1001/1003/1004/1005 и трёх отзывах); внутренняя целостность — `core-education.test.ts`, `invariants.test.ts` |
| `tests/worlds/minimal.test.ts`: «успешно материализуется на диск» | Б-6 | `materializeWorld('minimal')` | Mj: мутация материализации его не роняет; материализация — `materializer.test.ts`, `manifest-and-seed.test.ts`; валидность мира — оставленный «успешно проходит все инварианты мира» |
| `tests/worlds/dev-persona-world.test.ts`: «DevPersonaSwitch поддерживает персоны из мира и переключение между ними» | Б-6 | переключение персон | `scripts/dev-persona.test.ts`: «/persona <ключ> — переключение; домен дальше видит персону» (Mi); персоны мира — оставленный «извлекает персон dev-режима из мира» |

#### Переписанные и перенесённые

| Тест | Было → стало | Почему |
|---|---|---|
| `open-school-communities.community.test.ts`: «сигналов ровно четыре, и ни у одного нет strangers» | перечень имён + `strangers` → «ни у одного сигнала нет strangers…» | имена держит `docs:gen --check` (Dd, Dr, Ds, Dn); `strangers` не держит ни он, ни `arch:check`, ни исполняющий тест (Dq, Ms) |
| `open-school-communities.community.test.ts`: шапка | переписана | граница: `input` и `targets` не в состоянии (Di, Dt) — их держит этот файл |
| `tests/helpers/fixture-loader.test.ts`: «создает изолированные копии для разных тегов» | → «cleanupFixtures снимает каталог копии» | изоляцию копий по тегу держит `materializer.test.ts`: «copy-on-write раздача копий…»; удаление каталога после `cleanupFixtures` не проверял никто, кроме этого `it` (Mh) |
| `open-school-bot-screens.test.ts`, `open-school-bot-home.test.ts`, `telegram-guests.community.test.ts`, `minimal.test.ts`, `dev-persona-world.test.ts` | убраны ставшие неиспользуемыми `counterOf`, `HUB_TITLE`, `UserErrors`, `materializeWorld`, `DevPersonaSwitch`; шапка `screens` указывает, где теперь отзывы | |

### Ф8 · правки ревью (Sonnet): e2e 74 → 73

По ревью Ф8 (`inventory/f8/review-opus-high.md`: 0 blocker, 0 major, 5 minor). Документные minor (уточнение двух ссылок A1, решения по сомнениям шагов, `studentGroupSetup` в T-DEBT-27) — оркестратор.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `runners/u7-bot/tests/e2e/streams-enroll.e2e.test.ts`: «8. на экране записи /start — меню беседы; слово после этого — «Выбери вариант.», запись не создана» | Б-6 | `/start` посреди ввода — следующий текст не уходит в UC (механизм пакета, тот же у любого ввода) | `runners/u7-bot/tests/e2e/peer-review-write.e2e.test.ts`: «8. на экране ввода /start — меню беседы; текст после этого — «Выбери вариант.», в отзыв не попадает» (путь той же длины, мир богаче); тест пакета — хвост `discussion.md` `dmg-ui` |
| `runners/u7-bot/tests/e2e/school.e2e.test.ts`: «сквозной: меню → хаб → отзывы → …» — 5 литералов карточки отзыва (`🎯 Повод: завершение потока`, `✍️ От: `, `(студент, `, `👤 Кому: `, `(ментор)`) | Б-20 | текст карточки | снимок `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap` (карточки отзывов школы); `it` остался — якорь имени школы (мутация `name: 'U7 School'` → другое — падает) |

Проводка сборки после правок — 8 из 8 держатся (`inventory/f8/assembly-wiring.sh`).

### Ф8 · сомнения шагов — решения оркестратора (по вердиктам ревью, `inventory/f8/review-opus-high.md`)

| Сомнение (шаг) | Решение |
|---|---|
| `stream-lifecycle.e2e`: завершение и архив — один путь с запуском (A1) | принято: событие тем же механизмом, ниже — scode, флаги (MA6), UC; цепочка `completed` — `streams-topic.e2e` |
| паузы в оставленных «Д» (A1, A2: 30 в e2e) | оставлены (В-5): держат и «ровно одно сообщение / один бан»; замена — п. 25 очереди |
| `streams-create.e2e` «по зоне школы» (A1) | оставлен: зона школы — эффект сборки |
| «`/start` посреди ввода» в `streams-enroll.e2e` «8.» и `peer-review-write.e2e` (A1, A2) | один оставлен (правки ревью); тест пакета «команда перебивает ожидание ввода» — хвост в `discussion.md` `dmg-ui` |
| `study-hub.e2e` 12 → 1, `entry.e2e` 10 × Б-9, `student-dmg.e2e` (A2) | приняты ревью (таблица путей отчёта ревью) |
| мутация B `guests.register(update)` (A2) | эквивалентна, не дыра |
| `open-school-bot-story` «dev-чат с персоной» и `dev-persona.e2e` (B) | оставлены оба: разные уровни, dev-персона — обязанность e2e |
| `markdown.test.ts` без тестов пакета (B) | проводка и валидатор оставлены (ссылаться не на что) |
| `markdown-validator.ts` — тестовый оракул в `src/` (B) | вне границ Ф8 — хвост |
| `fixture-loader` «все ожидаемые пути» (B) | оставлен: единственный юнит записи `steps`/`lessons`/`modules`/`campaigns` |
| порядок сигналов `OPEN_SCHOOL_COMMUNITIES` (B) | не требование (граф сортирует) |

## Финальный гейт (Ф9, 2026-12-10, HEAD `ce6a64ead`)

`CI=true bun test`: **4825 тестов, 496 файлов, 0 fail, 379 снимков, 9716 `expect()`; 19,3 с** (база — 7118, 558, 14974 `expect()`, 57,2 с).

| Мера | База | После | Разница |
|---|---|---|---|
| тесты | 7118 | 4825 | −2293 (−32 %) |
| файлы тестов | 558 | 496 | −62 |
| `expect()` | 14974 | 9716 | −5258 |
| время `bun test` | 57,2 с | 19,3 с | −37,9 с |
| время `bun run check` | ≈ 68,7 с (сумма шагов) | 29,4 с (`time`, шаги параллельно не идут) | −39 с |
| снимки | 379 | 379 | 0 |

Рост времени нет (критерий spec — не больше +20 с).

**Триаж:** красного нет — категорий «скоуп трека», «промежуточное состояние», «регресс» не набралось.

- **Строка `platform/ui`:** в базе тестов не было, тест меток добавлен в Ф6 — строка таблицы «Модули» дописана сверкой критериев Ф9 (`bun test` каталог `.cache` не обходит: проба `.cache/tmp/nm-check.test.ts` в прогон не входит).
- **Шум прогона, не красное:** 4 предупреждения `[WARN] … Не удалось записать лог операции` (`ENOENT …/oplog/<дата>.jsonl`) — `UiNotifier` дописывает журнал операции мира бота после удаления его временного каталога (хвост ниже).
- Счёт по модулям (`CI=true bun test ./<модуль>`) совпал со столбцом «Тестов после» таблицы «Модули» по каждой строке; сумма — 4825, как полный прогон.

## Расхождения правил Ф1 с практикой (критерий 4а)

Правило — чек-лист `test-strategy.md` § 7, § 6, каталог Б-n (`roadmap/debt/README.md` § 3.1) и закреплённые им листы пакетов. «Уроки» — брифы фаз `slices/audit-*.md`. Собрано сверкой критериев Ф9 (`dmg-reviewer`, Opus) по отчётам ревью Ф4–Ф8; «не внесено» — пункт хвоста «уроки фаз → каталог Б-n и `testing.md` пакета» (раздел «Хвосты»).

| # | Правило Ф1 | Что показала практика (фаза, пример, источник) | Что сделано |
|---|---|---|---|
| 1 | § 7 п. 13, Б-16: оставленный тест ветки роняет мутация этой ветки | Ф4, эталон `wish`: часть оставленных тестов мутацию не ловила; строка `it.each` со значением по умолчанию пропускает мутацию «константа» (`inventory/f4/decisions-wish.md`, уроки 1, 4, 10 `slices/audit-domain.md`) | § 7 п. 3, п. 13 дополнены («эталон Ф4», `36598bf6d`); в каталог Б-n и `testing.md` пакета не внесено |
| 2 | § 7 п. 3, Б-21: таблица Def в тесте Ar — один отказ на метод | Ф4: успех из каждого статуса `from` при колбэке без ветвления — та же таблица Def; самописный страж у нескольких методов — таблица один раз, у потребителей одна проводка (уроки 2, 3) | § 7 п. 3 (`36598bf6d`); D-127 пакета («успех на переход») совпадает |
| 3 | § 7 п. 5 «матрица ролей — только в Policy» + Б-6 | Ф4: «админ / сам студент / организатор — denied» удалены как Б-6, мутация `\|\| isAdmin()` жива. Роль, которую пропускает соседнее правило той же Policy, — свой класс входа (`inventory/f4/review-merged.md` № 1–4) | тесты возвращены (`a12f4b1b3`), урок 13 в брифах Ф5–Ф8; в § 7, Б-6 и строку «Policy» `testing.md` не внесено |
| 4 | § 6.2 п. 6 (направление), Б-2 | Ф4: параллельные шаги сняли оба конца пары «вопрос ↔ потребитель» (`isInProgress`/`isRunning`, `isMember`, `isAdmittedByOrganizer`) — `review-merged.md` № 5, 6 | урок 12 (ссылка на тест, удаляемый в той же фазе, запрещена); скрипт `tools/links.ts` (Ф5, `9f3460f`); в § 6.2 и каталог не внесено |
| 5 | Б-12 «пустой вход → пустой результат» | Ф4: у кванторов `some`/`every` «записей нет — ok» — своя ветка: только пустой вход отличает `some` от `every` (`review-merged.md` № 10) | урок 14, тесты возвращены (`a12f4b1b3`); граница Б-12 в каталоге не уточнена |
| 6 | Б-11 «литерал против литерала» | Ф4 `stream/student`: `student.errors.test.ts` удалён как Б-11, а проверял требование «в `label` нет сырого статуса» — возвращён оркестратором («Пилот ролей», `stream/student`) | урок 11 («инвариант над текстами — не Б-11»); каталог Б-11 не уточнён; перенос в `arch:check` — сомнение шага Ф4 |
| 7 | В-1, § 6.3: `*.marks.test.ts` дублируют снимок | снимок не показывает вложенное `F.service`, ветки `variant`, payload событий («Ф4 · массовый проход», `review-merged.md` № 12, 13; урок 15 поправлен повторным ревью); в UI метку `F.sensitive` у `stream-data.ts:137` не держало ничего (Ф5, `tools/marks.ts`) | урок 15 «метку решать мутацией с `docs:gen --check`», скрипт `tools/marks.ts`; Ф6 — тест `platform/ui/src/streams/shared/stream-data.marks.test.ts` (`71ebefa16`), обсуждение «метки данных экрана в снимке» `dmg-ui` `8421c0f` (без тега); «Метка» для `F.service` — хвост `discussion.md` `dmg-core` |
| 8 | § 7 п. 1: ревьюер перепроверяет ≥ 20 % «где покрыто» | Ф4, замер: у трёх ревьюеров находки почти не пересеклись, blocker'ы дали дифференциальные мутации, а не чтение (`review-merged.md`, «Выводы») | скрипты до ревью `tools/{links,diff-mutants,marks}.ts` (Ф5, `9f3460f`, `8ad9d92`), `plan.md` «Общее для фаз»; не сделано: скрипты в папке трека, абзац «мутации проверяют удаление» в `testing.md` § 5 — хвост |
| 9 | § 7 п. 5–6: у UC один denied, одна ошибка на правило; код экрана — без правил домена | Ф5 blocker 1–3, major 6: UC сам делит значения (`get-stream.uc.ts` по `isMentor`, `stream.isRunning()`, причина `=== 'foreign'`) — ссылка «покрыто в домене» неверна (`inventory/f5/review-opus-high.md`); Ф6 — 5 blocker того же рода в коде экрана (`inventory/f6/review-opus-high.md`); обратный перекос — 6 лишних строк `get-stream.flags` (major Ф6) | урок 16 «деление без владельца ниже остаётся целиком» в брифах Ф5–Ф8; операторы `diff-mutants.ts` «соседнее правило», «`\|\|` роль», «литерал союза» (`c1e0a93a2`, `882903730`); повторный прогон вернул 20 потерь домена Ф4; правки `7f098d6b7`, `9a18ad375`; в § 7, Б-1 и `testing.md` не внесено |
| 10 | § 6.3, Б-22; `dmg-ui` `testing.md` «Код экрана»: «переход без параметров — цель держит `tsc`» | Ф6: `done` возвращает общий `Transition`, подмену цели не ловят `tsc`, снимок, `arch:check` (`inventory/f6/review-opus-high.md`, «вне границ») | решение Нурболата A (herald `q_o1tgyc4cri`): таблица дверей на экран (16 экранов); `dmg-ui` `965ecd1` и обсуждение пакета; каталог Б-22 и § 7 п. 10 (`882903730`); не сделано: тег `dmg-ui` — в установленном v0.26.0 прежнее правило |
| 11 | П-А «объявленное держит машина», урок 7 «литерал Def — убрать строку» | Ф6 blocker 6, major: `confirm` экрана не попадает в снимок; тесты удалены как «объявление в манифесте», держали их только тесты Ф8 | проводка на действие (все 20 `confirm` держит хотя бы один тест), `dmg-ui` `fa9b140` и обсуждение пакета (без тега); § 7 п. 10 |
| 12 | § 1.1 и `testing.md` § 3 «Сборка приложения»: «по тесту на связь модулей» | Ф7: фраза читается и «на событие», и «на пару модулей и ER»; `requestApproved → fulfillWish` записан дырой, соседние случаи — нет (`inventory/f7/review-opus-high.md`) | T-DEBT-27 выровнен («не дыры — объявление под снимком»); не сделано: фраза в `dmg-core` `docs/reference/testing.md` прежняя — хвост |
| 13 | § 1.1 «Сборка: свои порты — юнит своего класса», § 6.2 п. 6 | Ф7 major 2, 3: ветка резолвера на заглушке ≠ проводка порта в `U7App` (ростер, `DATA_FILES`); тест `eventBus` удалён со ссылкой «покрыто выше» | `eventBus` возвращён (`b409934c8`), правки `af1337fca`; операторы «аргумент → []», «ключ константы → соседний», «присваивание снято» (`10bf5f74f`); 8 потерь проводки — якоря брифа Ф8 (`inventory/f8/assembly-wiring.sh`); в пирамиду не внесено |
| 14 | Б-6 «копия соседнего теста без нового класса входа» | Ф7 blocker: токен `bridge` в середине имени — свой класс входа («позиция признака во входе»), у Б-6 такой ловушки нет | тест возвращён (`af1337fca`), оператор «`includes` → первый» (`10bf5f74f`); каталог Б-6 не уточнён |
| 15 | § 6.2 п. 7 «Якоря» | Ф4 ревью № 20, Ф7 major 4: тесты других слоёв и следующей фазы, названные в «где покрыто», не заносились в «Якоря» | якоря дописаны; `links.ts` ловит ссылку на удалённое в фазе |
| 16 | урок 12 между параллельными шагами | Ф8 minor 2: шаги A1 и A2 оставили два e2e на один механизм пакета «`/start` посреди ввода» (Б-6) | e2e 74 → 73 (`66b261d8e`); тест пакета — хвост `discussion.md` `dmg-ui` |
| 17 | Р-9: литерал из снимка — ревью, третий повтор — ratchet | Б-20 (литерал e2e есть в `__snapshots__`) повторился в Ф6–Ф8 (`inventory/f8/review-opus-high.md`, кандидаты) | хвост «счёт в DISC-OS-12»; запись в `roadmap/discussion.md` ещё не внесена |
| 18 | § 6.3 / § 6.2 п. 5: массовый проход по маркерам | разметка flash трижды шире § 6.3: Ф4, Ф5 (72 → 50), Ф6 (129 → 54) — «Пилот ролей» | список массового прохода сверяет оркестратор (`inventory/f*/prompt-mass.md`); правило не менялось |
| 19 | § 7 (чек-лист без причины находки) | Ф6: нужно различать, почему защита ушла (правила нет / не на пути / не применено / машина) | столбец «причина» у ревьюера и фильтр нового правила — `dmg-core` `9cbfa57`, CODE-05 — `569aeef` (без тега); `conductor/workflow.md` |

## Пилот ролей

Шаг → модель, усилие → итог; эскалации и смены усилия.

| Фаза · шаг | Модель, усилие | Итог |
|---|---|---|
| Ф1 · инвентаризация A | Opus, xhigh | 211 строк, 13 противоречий гайдов; 2 ошибки счёта (исправлены сверкой) — 11 мин, 242k |
| Ф1 · инвентаризация B | Sonnet, high | паузы e2e, повторы вид ↔ снимок, ручные кейсы; 3 ошибки (TST-04 «без таймеров», 25 → 21 e2e на `BotWorld`, «копии `open`») — 11 мин, 283k |
| Ф1 · инвентаризация C | Opus, xhigh | снимок закрывает довод D-67, «уровни проверки»; недооценил охват снимка — 11 мин, 254k |
| Ф1 · документ разбора | Fable, high | 17 строк сверки, 7 вопросов из ~30, 31 правка — 15 мин, 296k |
| Ф1 · правки `dmg-ui` | Opus, high | лист «Тесты UI» — 4 мин, 171k |
| Ф1 · правки `dmg-core` | Opus, high | D-126, D-127, «Уровни проверки», 11 гайдов — 8 мин, 215k |
| Ф1 · правки проекта | Sonnet, high | правки 21–30; нашёл, что `arch:check --strict` не проведён — 5 мин, 158k |
| Ф1 · ревью правок | Opus, xhigh | 3 error, 13 warning, 9 nit — 9 мин, 265k; главное — аудитор безопасности не читал снимок (В-1) |
| Ф1 · правки по ревью (пакеты) | Opus, high | все пункты — 4 мин, 111k |
| Ф1 · свежий читатель | Sonnet, по умолчанию | 15 из 15; разрыв маршрута UI — 2 мин, 111k |
| Ф2 · бриф набора (`dmg-tech-lead`) | Sonnet, high | API `RepoContract` (класс, `scenarios()` для мутантов), С-1…С-7, 13 мутантов, T-DEBT-24 по свойствам; 5 расхождений spec ↔ код, главное — `expectedVersion` вне репозитория (О-1 → А, решил оркестратор) — 7 мин, 154k |
| Ф2 · red набора (`dmg-test-designer`) | Sonnet, high | 17 тестов, 12 мутантов, красные по существу, типы чистые — 2 мин, 60k |
| Ф2 · green набора (`dmg-api-author`) | Opus, по умолчанию | все сценарии, мутанты пойманы, D-128, лист, шаблон `gen`; red не менял; одно исключение DOM-17 — 9 мин, 151k |
| Ф2 · T-DEBT-24 (`dmg-test-designer`) | Sonnet, по умолчанию | 4 теста и 1 строка удалены по мутациям, 3 кандидата брифа оставлены как единственные владельцы — 3 мин, 63k |
| Ф2 · образец пакета (`dmg-api-author`) | Opus, high | учебный модуль 253 → 161, `gen` 371 → 368, 13 гайдов; 5 сомнений, 2 — в хвосты — 15 мин, 308k |
| Ф2 · ревью `dmg-core` (`dmg-reviewer`) | Opus, по умолчанию | 0 error, 4 warning (устаревшие описания `gen`, шаблон фейка против D-128), 7 nit, 2 вопроса; перепроверено 14 из 24 строк «где покрыто» — 7 мин, 219k |
| Ф2 · ревью `dmg-ui` (`dmg-reviewer`) | Opus, по умолчанию | 0 error, 1 warning вне границ (→ DEBT-UI-71), 2 nit; 4 из 4 строк подтверждены — 2 мин, 72k |
| Ф3 · образец `wish` (`dmg-api-author`) | Sonnet, по умолчанию | 16 → 14, фейк по `isFor`, отклонений нет; проверка оркестратором (Opus) — 2 мутации пойманы |
| Ф3 · `course` (`dmg-api-author`, pi) | flash | эскалация «нет `create`» (верная; оркестратор — `newState` вместо правки пакета), второй заход — 4 файла, 91 → 90, мутация `limit` — $0.13, 49 ходов |
| Ф3 · `stream` (`dmg-api-author`, pi) | flash | 7 файлов с первого захода, 78 → 74 + 6 `group-setup`, эскалаций нет; одна неточная строка «где покрыто» (`sentAt`) поправлена оркестратором — $0.09, 32 ходов |
| Ф3 · `peer-review`, `questionnaire`, `user` (`dmg-api-author`, pi) | flash | 4 файла с первого захода, 78 → 96, эскалаций нет; своё поведение (ключ записи) оставлено верно — $0.12, 48 ходов |
| Ф3 · ревью (`dmg-reviewer`) | Sonnet | 0 блокеров, 2 error + 3 warning — все о строках «где покрыто» (приём полей state, «корень не массив», «пустой список»), код не менялся; 24 строки перепроверены — 3,5 мин, 114k |
| Ф4 · разметка `platform/` (`dmg-test-designer`, pi) | flash | 127 файлов; признаки путает (положительные переходы как Б-21, вопросы Ar как Б-8, пороги правил как Б-12) — массовый список сверен оркестратором и сужен до § 6.3 — $0.19, 70 ходов |
| Ф4 · массовый проход (`migrator`, pi) | flash | по точному списку, отклонений нет, 2078 → 2036 — $0.03, 25 ходов |
| Ф5 · разметка `backend/` (`dmg-test-designer`, pi) | flash | 152 файла, 865 `it`; массовый список снова шире § 6.3 (`fetch`, `Err` чужого UC, ветка Job как Б-9) — сужен оркестратором 72 → 50 — $0.21, 77 ходов |
| Ф5 · массовый проход (`migrator`, pi) | flash | по точному списку, отклонений нет (один лишний реэкспорт `anonymous` убран уборкой), 1310 → 1253 — $0.08, 73 хода |
| Ф5 · `backend/stream` ×3 параллельно (`dmg-test-designer`) | Sonnet | student 238 → 166 (≈266k), stream 274 → 146 (≈255k), группы 134 → 117 + smoke (≈176k); эскалаций нет; гонка мутаций на общем `stream.ar.ts` → правило `flock` в брифе |
| Ф5 · `backend/course` + smoke, `backend/user` параллельно (`dmg-test-designer`) | Sonnet | course 180 → 162 (≈147k), user 61 → 52 (≈78k); эскалаций нет; `flock` без столкновений |
| Ф5 · `backend/wish`, `peer-review`, `questionnaire` ×3 параллельно (`dmg-test-designer`); `dossier` — оркестратор | Sonnet | wish 92 → 68 (≈171k, 7 мин), peer-review 99 → 90 (≈128k, 5 мин), questionnaire 95 → 68 (≈112k, 3,5 мин); эскалаций нет; сосед перезаписал общий `mut.sh` в корне scratchpad (вреда нет) → в брифе «свой подкаталог scratchpad» |
| Ф4 · эталон `wish` (`dmg-test-designer`) | Opus, xhigh | 154 → 82, 21 мутация прод-кода подтверждает «где покрыто», 3 слабых теста переписаны (Б-16), 8 уроков → бриф и чек-лист § 7 — 18 мин, 311k |
| Ф4 · `course`, `user`, `dossier`, `kernel` (`dmg-test-designer`) | Sonnet | 345 → 177, ≈45 мутаций, 3 дыры; удалил `index.test.ts` (§ 6.3, держит `tsc`) — 11 мин, 249k |
| Ф4 · `stream/student` | Sonnet | 488 → 266, ≈45 мутаций; удалил `student.errors.test.ts` (требование Т10, не литерал Def) — возвращён оркестратором, урок 11 брифа — 13 мин, 295k |
| Ф4 · `questionnaire`, `peer-review` | Sonnet | 241 → 139, 86 → 54, 9 двойников слиты, ≈180 мутаций, 7 тестов переписаны под укус — 19 мин, 360k |
| Ф4 · `stream/stream` и малые агрегаты | Sonnet | 401 → 201, ≈100 мутаций, Б-13 `hasLiveTopic` — 17 мин, 317k |
| Ф4 · корень `stream` (DQS/DCS) | Sonnet | 370 → 236, ≈250 мутаций, 14 тестов переписаны под укус — 23 мин, 408k |
| Ф4 · сверка оркестратором | Opus | параллельные шаги сняли оба конца пары (`isAdmittedByOrganizer`: таблица Ar ↔ тесты DCS/DQS) — мутацией подтверждено, что ветку держат `requestJoin` и `GroupFactsCollector`, ссылки перенесены; урок — якоря сверять скриптом после каждой волны |
| Ф4 · ревью (замер) | Opus xhigh / Opus high / Fable high, параллельно в worktree | 8 / 10 / 18 верных находок (blocker 0 / 3 / 2), пересечение ≈ пусто; 18 / 13,5 / 31 мин, ≈ $20 / $13 / $43 — `inventory/f4/review-merged.md`; Ф5–Ф8 — Opus high и скрипты оркестратора до ревью |
| Ф4 · правки по ревью (`dmg-test-designer`) | Sonnet | 15 стражей возвращены, Б-8/Б-13/В-1 дочищены — 6,5 мин, 145k; доправка по повторному ревью — 1 мин |
| Ф4 · повторное ревью правок | Opus high | без error; урок 15 неверен для единственного вложенного `F.service` — метки решать мутацией с `docs:gen --check` — 4 мин, 111k |
| Ф5 · ревью (`dmg-reviewer`) | Opus high, скрипты до ревью | 3 blocker, 3 major, 8 minor (`inventory/f5/review-opus-high.md`); все blocker — «добавить ветку» или подмена правила, которых нет у операторов `diff-mutants.ts`; выборка ≈ 24 %, мутаций 45 — 17 мин, 242k |
| Ф5 · правки по ревью (`dmg-test-designer`) | Sonnet | 9 `it` возвращены и 1 новая строка «ментор школы, не потока» (stream +8, course +2), литерал `error.kind` ×3, smoke questionnaire — одна команда; урок 16 — 1,5 мин, 63k |
| Ф6 · разметка `frontend/` (`dmg-test-designer`, pi) | flash | 151 файл, 2017 тестов; массовый список шире § 6.3 в третий раз (Б-20 литералы снимков, Б-15 и Б-11 на условных строках вида, двери с вычисленным адресом) — сужен оркестратором 129 → 54 (`inventory/f6/prompt-mass.md`) — $0.19, 70 ходов |
| Ф6 · массовый проход (`migrator`, pi) | flash | по точному списку, отклонений нет, 2017 → 1958 — $0.05, 49 ходов |
| Ф6 · `streams` A, `streams` B, `learning` ×3 параллельно (`dmg-test-designer`) | Sonnet | streams A 329 → 216 (≈264k, 16 мин), streams B 468 → 244 (≈309k, 17 мин, 22 файла удалены — тексты видов держат снимки, мутации текста O1–O22), learning 511 → 308 (≈346k, 17 мин); эскалаций нет; сверка ссылок `links.ts` — 9 неточных имён поправлены оркестратором, 2 ложных «удалено» (строка сама называет удалённое) |
| Ф6 · mentoring+school+home, courses+peer-review, questionnaire+app ×3 параллельно (`dmg-test-designer`) | Sonnet | mentoring 162 → 94, school 32 → 23, home 16 → 8 (≈257k, 17 мин, ≈80 мутаций); courses 78 → 63, peer-review 110 → 88 (≈204k, 11 мин, 25 мутаций); questionnaire 129 → 92, app 123 → 121 (≈183k, 14 мин, 32 мутации); эскалаций нет; сверка `links.ts` — 13 неточных имён поправлены оркестратором |
| Ф7 · разметка `runners/assembly`, `scripts/`, `authoring/` (`dmg-test-designer`, pi) | flash | 49 файлов, 466 тестов; массовый список впервые почти точен (41 → 40: один «пусто → пусто» держит отсутствие ложного расхождения); одна ссылка-фикстура в тексте разметки уронила `docs:links` — поправлено оркестратором — $0.26, 132 хода |
| Ф7 · массовый проход (`migrator`, pi) | flash | по точному списку, отклонений нет (опустевшие `describe` и фикстуры убраны уборкой), 318 → 278 — $0.02, 22 хода |
| Ф7 · `runners/assembly`, `scripts/`+`authoring/` ×2 параллельно (`dmg-test-designer`) | Sonnet | assembly 132 → 84 (≈279k, 36 мин, 36 мутаций; тест порта `eventBus` удалён со ссылкой «покрыто выше» — возвращён по дифференциальной мутации); scripts 281 → 273, authoring 16 → 14 (≈190k, 16 мин, ≈25 мутаций; один Б-10 ошибочен — тест `getSummary` держал своё извлечение ответа, возвращён по замечанию оркестратора); эскалаций нет; сверка `links.ts` — 0 ошибок |
| Ф7 · ревью (`dmg-reviewer`) и правки (`dmg-test-designer`) | Opus high; Sonnet | ревью ≈264k, 13 мин, 17 мутаций: 1 blocker, 3 major — три из четырёх «проводка порта сборки» и «позиция признака» вне операторов скрипта (хвост); правки Sonnet ≈60k, 2 мин, 7 пунктов с первого захода |
| Ф8 · разметка `runners/u7-bot` (`dmg-test-designer`, pi) | flash | 79 файлов, 749 `it`, 113 пауз; массовых 2 (оба ложные: держат проводку — роняют мутации) → суждение; владельцы из разметки местами перепутаны (`open-school-bot-home.test.ts:101` не держит «↩️ Главное меню» — нашёл шаг B) — $0.30, 114 ходов |
| Ф8 · A1 e2e потоков, A2 прочие e2e (`dmg-test-designer`) ×2 параллельно с B | Opus xhigh | A1 118 → 31 (≈100k, 36 мин, 22 мутации + 5 проводки); A2 156 → 44 (≈210k, 38 мин, мутации A–T + W1–W8); эскалаций нет; одна ссылка на удалённое в фазе (отсылка к строке отчёта, не к тесту) — переформулирована оркестратором; находка B о «Главном меню» передана A на ходу |
| Ф8 · B прочие тесты раннера (`dmg-test-designer`) | Sonnet | 491 → 460 `it` (≈241k, 13 мин, мутации под `flock`); оба массовых кандидата flash оставлены по мутациям; эскалаций нет |
| Ф8 · ревью (`dmg-reviewer`) и правки (`dmg-test-designer`) | Opus high; Sonnet | ревью ≈289k, 20 мин, 25 мутаций (выборка 50 из 208 строк, 24 %; доставка — учёт `UiNotifier` по всем файлам): 0 blocker, 0 major, 5 minor — две ссылки «частично», пара Б-6 между параллельными шагами A1/A2, Б-20 в якоре; правки Sonnet ≈36k, 1 мин |

## Якоря

Тесты, названные в «где покрыто»: последующие фазы их не удаляют без переноса ссылки (`test-strategy.md` § 6.2 п. 7).

| Тест (файл: `it`) | Кто ссылается (фаза, строка удаления) |
|---|---|
| `platform/domain/src/course/course/course.state.test.ts`: `describe` «CourseState — прежний формат записи», «CourseProgramInvariant — инварианты программы и меток» | Ф3 `course.json-repo` |
| `platform/domain/src/course/step/step.state.test.ts`: «принимает code-шаг без content…», «принимает file-шаг» | Ф3 `step.json-repo` |
| `platform/domain/src/stream/stream/stream.state.test.ts`: «принимает завершение и тему со сроком удаления», «принимает момент удаления темы вместо самой темы» | Ф3 `stream.json-repo` |
| `platform/domain/src/stream/student/student.state.test.ts`: «открытое и закрытое занятия читаются…», «решение %s и completedAt читаются…» | Ф3 `student.json-repo` |
| `platform/domain/src/stream/student/student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt», `describe` «StudentAr.complete» | Ф3 `student.json-repo` |
| `platform/domain/src/stream/stream-numerator/stream-numerator.ar.test.ts`: «пустой нумератор…», «записи без lastNumber…» | Ф3 `stream-numerator.json-repo` |
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts`: «пустой участник…» | Ф3 `group-participant.json-repo` |
| `platform/domain/src/stream/group-review/group-review.ar.test.ts`: «пустой круг…» | Ф3 `group-review.json-repo` |
| `platform/domain/src/stream/enrollment-attempt/enrollment-attempt.ar.test.ts`: «пустая запись пары…» | Ф3 `enrollment-attempt.json-repo` |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.state.test.ts`: `describe` «старая запись с черновиком и предупреждением», «числовая запись и ветки kind» | Ф3 `questionnaire.json-repo` |
| `platform/domain/src/peer-review/review-campaign/review-campaign.state.test.ts`: `describe` «ReviewCampaignState — форма» | Ф3 `review-campaign.json-repo` |
| `dmg-core` `src/app/uow/repository.test.ts:109` (замок базы) | Ф2 `task.json-repo`, Ф3 общие строки |
| `backend/stream/src/group-participant/group-facts.collector.test.ts`: «admittedByOrganizer: %s → %s» (строка «заявка одобрена по основанию…») | Ф4 корень `stream` (перенос ссылки оркестратором): `group-admission.dcs`, `group-outsiders.dqs` — Ф5 не удаляет |
| `platform/domain/src/stream/student/student.ar.test.ts`: «таймер 60 минут: тишина на 39-й, напоминания на 40-й и 50-й…» | Ф4 массовый, `session-sweep.job.test.ts` |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» | Ф4 `wish`: «после restore…»; `course-pool.test.ts` «…валидный пул» |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» | Ф4 `wish`: `course-pool.test.ts` «курс без пула — undefined» |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» | Ф4 `wish`: строка `canConfirm` таблицы предикатов |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий», «из expressed — WISH_NOT_ABANDONABLE», «expressed → cancelled», «из pending — WISH_NOT_CANCELLABLE», «expressed → fulfilled», «из pending — WISH_NOT_FULFILLABLE» | Ф4 `wish`: строки Б-21 переходов |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется», «из %s — WISH_NOT_INVITABLE, без событий и изменений» | Ф4 `wish`: строка `canInvite` предикатов; строки `cancelled`/`abandoned`/`fulfilled` «неприглашаемое…» |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «неприглашаемое (pending) не приглашается, даже если цель совпала» | Ф4 `wish`: строки «неприглашаемое (%s)…» |
| `platform/domain/src/wish/wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» | Ф4 `wish`: проверка `invitedStreamIds` в DCS-тесте |
| `platform/domain/src/wish/wish/wish.rules.test.ts`: «только неактивные — ok», «есть активное — WISH_ALREADY_EXISTS со статусом существующего», «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» | Ф4 `wish`: Б-12 `unique`; строки `unique` и `cancellable`; `canAbandon`, `canCancel` |
| `platform/domain/src/wish/wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» | Ф4 `wish`: строки Б-8 разбора `ownerInfo` |
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «%s — нет текущего» (строка «чужой пользователь и чужая цель»), «желание-модуль с тем же uuid, что у курса-цели, не считается», «находит активное, даже если оно не первое (завершённые раньше)» | Ф4 `wish`: Б-1 `unique`; «работает на ReadonlyAr» |
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное», «активное предпочитается более позднему неактивному» | Ф4 `wish`: `isCreatedAfter` (Б-2); активность `confirmed` |
| `platform/domain/src/wish/wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет», «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока», «реализует желания, цели которых курс признал, и возвращает их», «без ответа (вопроса не было) — ничего не реализует», «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» | Ф4 `wish`: Б-2 `fulfillmentTargets`, `isFulfilledBy`; `canFulfill` |
| `platform/domain/src/wish/wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет», «course-желания — вопрос о стартовых курсах, module — о том же модуле» | Ф4 `wish`: Б-2 `invitationTargets` |
| `platform/domain/src/wish/wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» | Ф4 `wish`: активность `expressed` (`unique`) |
| `platform/domain/src/user/user/user.policy.test.ts`: «админ — allowed», «админ среди других ролей — allowed», «не админ — denied правилом canManageRoles» | Ф4 course, user, dossier, kernel (Sonnet): 345 → 177: `user.ar.test.ts`: `hasRole`, `isAdmin` |
| `platform/domain/src/user/user/user.ar.test.ts`: «роль уже есть — ok без изменений», «последняя роль снята — остаётся GUEST», «роли нет — ok без изменений» | Ф4 course, user, dossier, kernel (Sonnet): 345 → 177: `user.community.ar.test.ts`: повтор, выход, `GUEST`, вход-выход-вход |
| `platform/domain/src/stream/student/student.ar.test.ts`: «из active — STUDENT_REQUEST_NOT_PENDING…» (`approve`, `decline`), «из active — STUDENT_NOT_ENROLLED…», «из advanced — STUDENT_NOT_STUDYING, события нет», «из unfinished — STUDENT_NOT_STUDYING, события нет», «из active — STUDENT_NOT_ABANDONED…», «из abandoned — STUDENT_NOT_COMPLETABLE…» | Ф4 stream/student (Sonnet): 488 → 267: строки Б-21 переходов |
| `platform/domain/src/stream/student/student.ar.test.ts`: «запись abandoned не живая — STUDENT_STUDY_CLOSED…» (`completeStep`), «startSession — STUDENT_STUDY_CLOSED…» (describe «занятие в закрытой записи») | Ф4 stream/student (Sonnet): 488 → 267: `completeStep`, `startSession` вместо удалённой «заявка и отклонённая не учатся» |
| `platform/domain/src/stream/student/student.ar.test.ts`: «закрытые занятия не трогает» (describe «исход записи закрывает открытое занятие») | Ф4 stream/student (Sonnet): 488 → 267: «reinstate: закрытые занятия не тронуты» |
| `platform/domain/src/stream/student/student.ar.test.ts`: таблицы describe «вопросы» ( «%s: категория %s, inProgress …» + `isGraduate false`; «исход %s: завершён…, знак %s») | Ф4 stream/student (Sonnet): 488 → 267: `isInProgress`/`isGraduate`/`outcomeCategory`/знаки исходов — у правил (`student.rules.test.ts`), `moduleSign`, `isGraduate` |
| `platform/domain/src/stream/student/student.ar.test.ts`: «wantsToContinue: %s, выбор %s», «advanced: выбор %s → %j — changed…» | Ф4 stream/student (Sonnet): 488 → 267: `choosePreference` + `wantsToContinue` |
| `platform/domain/src/stream/student/student.ar.test.ts`: «activeSince без шагов — отсчёт от activeSince, а не от enrolledAt», «шаг позднее activeSince — момент шага», «activeSince позднее шага — activeSince» | Ф4 stream/student (Sonnet): 488 → 267: удалённые «бездействие от возврата», «activeSince позже/раньше последнего шага» |
| `platform/domain/src/stream/student/student.ar.test.ts`: «закрывает занятие самим студентом: итог со шагами внутри занятия…» | Ф4 stream/student (Sonnet): 488 → 267: `summary().steps` вместо «число шагов занятия — свои шаги внутри отрезка» |
| `platform/domain/src/stream/student/student.ar.test.ts`: «таймер 60 минут: тишина на 39-й…» | Ф4 stream/student (Sonnet): 488 → 267: якорь Ф4 массовый (`session-sweep.job.test.ts`) — оставлен без изменений |
| `platform/domain/src/stream/student/student.ar.test.ts`: «graduatedAt: у старой записи без completedAt — updatedAt», `describe` «StudentAr.complete» | Ф4 stream/student (Sonnet): 488 → 267: якоря Ф3 `student.json-repo` — оставлены |
| `platform/domain/src/stream/student/student.state.test.ts`: «открытое и закрытое занятия читаются…», «решение %s и completedAt читаются…» | Ф4 stream/student (Sonnet): 488 → 267: якоря Ф3 `student.json-repo` — оставлены |
| `platform/domain/src/stream/student/student.rules.test.ts`: «выбывший из этого потока (в том числе старая запись без abandonDetails)…» | Ф4 stream/student (Sonnet): 488 → 267: слит «выбывший из этого потока — STUDENT_LEFT_THIS_STREAM (conflict)» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS, состояние и события не меняются» | Ф4 questionnaire (Sonnet): 241 → 139: таблица NOT_IN_PROGRESS у `answer`; `likert`-варианты; «закрытая анкета с неизвестным кодом…»; «второй ответ после завершения…» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «вопрос из пула, но не текущий (впереди) — QUESTION_NOT_CURRENT раньше INVALID_ANSWER, состояние прежнее» | Ф4 questionnaire (Sonnet): 241 → 139: 5 строк QUESTION_NOT_CURRENT; «чужой вопрос с невалидным ответом…» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «текущий вопрос вне маршрута ответов — не молчаливое снятие ответа» | Ф4 questionnaire (Sonnet): 241 → 139: 3 строки `it.each` операций; три теста view «повреждённая запись» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «на последнем вопросе уточнение завершает анкету, шаг снят» | Ф4 questionnaire (Sonnet): 241 → 139: завершение у `skipClarification`, `keepAnswer` |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «одиночный выбор: ответ записан, answeredAt = at, следующий вопрос текущий, событий нет» | Ф4 questionnaire (Sonnet): 241 → 139: «промежуточный ответ события не публикует»; «одиночный без withText» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «на первом вопросе — QUESTIONNAIRE_NO_PREVIOUS_QUESTION…» | Ф4 questionnaire (Sonnet): 241 → 139: «цепочкой до первого…», «на первом вопросе с шагом…» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «код не из вариантов — QUESTIONNAIRE_INVALID_ANSWER, флаги простоя и updatedAt не меняются» | Ф4 questionnaire (Sonnet): 241 → 139: строки INVALID_ANSWER; «отклонённый answer… не сбрасывает флаги» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «likert: kind likert, вопрос single, шкала 1–5 в options» | Ф4 questionnaire (Sonnet): 241 → 139: «ответ 6 вне шкалы»; `start` likert |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «из in_progress — QUESTIONNAIRE_NOT_INVITED, состояние и события не меняются» (start, decline) | Ф4 questionnaire (Sonnet): 241 → 139: строки `completed`, `abandoned` |
| `platform/domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts`: «индекс и total считаются по активной ветке…», «цепочка: ответы q2 и q3 при q1 = b сняты…», «условный вопрос — предыдущий на маршруте…» | Ф4 questionnaire (Sonnet): 241 → 139: view-тесты ветвления; «тот же ответ в ветке»; `getPrevious` по пулу |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts`: «закрытая ветка: answerCode и answerText помечены sensitive» | Ф4 questionnaire (Sonnet): 241 → 139: `questionnaire.state.test.ts` «ответ с sensitive: true читается» |
| `platform/domain/src/peer-review/review-campaign/student-fate.dqs.test.ts`: «forCompleted(%s) → вид completed» (advanced, not_advanced; строку unfinished снял тот же шаг), «forAbandoned (dropped и never_started) → вид left» | Ф4 peer-review (Sonnet): 86 → 54: `review-campaign.ar.test.ts` `it.each` «исход %s → вид %s» |
| `platform/domain/src/peer-review/review-campaign/review-campaign.ar.test.ts`: «isFor: пара и вид совпали…», «isFor: другой скоуп или субъект…» | Ф4 peer-review (Sonnet): 86 → 54: три строки `rules.unique` |
| `platform/domain/src/peer-review/review-campaign/review-campaign.ar.test.ts`: «targetIdsFor ментора…», «authorRoleOf…» | Ф4 peer-review (Sonnet): 86 → 54: `campaign-facts.dqs.test.ts`; `review.rules.test.ts` строки recipientAllowed |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: «из active — STREAM_NOT_ENROLLING, state не меняется», «из enrollment — STREAM_NOT_ACTIVE, state и события не меняются», «из active — STREAM_NOT_COMPLETED» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: Б-21: строки таблиц `rejects` Def `activate`/`complete`/`archive`; перенесены `can*` из `stream.ar.can.test.ts` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: «дата старта — STREAM_ENROLLMENT_FIELDS_LOCKED, состояние не меняется», «completed: слово — STREAM_ENROLLMENT_KEY_CLOSED, состояние не меняется», «completed: текст — можно», «смена слова — changed, слово новое» (active), «название — STREAM_ARCHIVED_READONLY» (it.each: название, дата старта, кодовое слово) | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: замки `edit`; вместо таблиц `isStartEditable`, `isEnrollmentKeyEditable`, `isDescriptionEditable` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: «из %s: пишет снимок…» (`enrollment`, `active`), «из %s — STREAM_CONTENT_NOT_SYNCABLE» (`completed`, `archived`) | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: вместо `canSyncContent` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: «null очищает необязательное поле %s…», «все поля сразу…» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: момент смены слова, `venue` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: «isTopicAnnounceDue: окно…», «announceTopicRemoval в окне…» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: двое суток (значение константы) |
| `platform/domain/src/stream/stream/stream.state.test.ts`: «принимает завершение и тему со сроком удаления», «принимает момент удаления темы вместо самой темы» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: якоря Ф3 `stream.json-repo`: имена без изменений |
| `platform/domain/src/stream/stream/stream.state.test.ts`: «отклоняет пустой заголовок с текстом…», «заголовок и описание обрезаются по краям» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: `stream.input.test.ts`: пустота и `trim` названия/описания входа |
| `platform/domain/src/stream/student/student.rules.test.ts`: «поток идёт (active) — ok», «поток в наборе (enrollment) — STUDENT_RETURN_CLOSED» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: `isRunning` (вне границ, не менял) |
| `platform/domain/src/stream/stream-content-sync.dcs.test.ts`: «6: поток в наборе — mode replace…», «18: поток %s — mode refused…» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: `isEnrolling`, `canSyncContent` (вне границ, не менял) |
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts`: «принятый организатором подал заявку снова…», «вышел и подал заявку снова при основании…», «уже в списке и не исключён…», «исключён и вошёл снова…» | Ф4 stream/stream и малые агрегаты (Sonnet): 401 → 201: вопросы `isAdmittedByOrganizer`, `isOutsider` |
| `platform/domain/src/stream/group-bases.dqs.test.ts`: «живая запись — основание studying», «заявка в потоке — оснований нет», «выбор «дальше» — wants_to_continue, даже когда тему потока удалили», «выпускник без выбора — graduate, пока тема потока не удалена», «убранный организатором выпускник — оба основания выпуска … сняты», «роли школы — school_role без записей», «все основания вместе…» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: строки `it.each` и копии: `enrolled`, `declined`, `wants_repeat`, `not_advanced/undecided`, `advanced/undecided` (removed), `kept`, роли `MENTOR`/`ORGANIZER`, «после одобрения заявки», «две живые», «ушедший» |
| `platform/domain/src/stream/own-student.dqs.test.ts`: «записи другого потока не берёт — undefined», «среди записей разных потоков выбирает запись нужного» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: «записей нет — undefined», «единственная запись потока» |
| `platform/domain/src/stream/passed-modules.dqs.test.ts`: «запись с исходом «не пройден» — модуль не пройден», «пройден другой модуль — только он и попадает в результат» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: строки статусов, «прошёл один модуль, второй не завершил» |
| `platform/domain/src/stream/school-day.test.ts`: «зона школы решает момент: Токио…» (`startOfDayAfterMonths`), строки `Havana`, `Beirut` | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `startOf`: Токио, граница года, Santiago |
| `platform/domain/src/stream/snapshot-diff.dqs.test.ts`: «шаг переставлен, но остался по ту же сторону pivot», «добавлен после pivot: newlyAhead» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `shiftsAround`: «перенос в другой урок…», «снимки идентичны», «добавлен в конец, pivot — последний»; `stream-content-sync.dcs.test.ts` строки 7, 8, 11, 12 (Б-1) |
| `platform/domain/src/stream/step-completion.dcs.test.ts`: «B зачтён синхронизацией: отметка A — текущий C…», «все дальнейшие шаги зачтены — уровень stream», «шага нет в потоке…» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: «после перехода на C…», «предпоследний закрыт…», «шаг вне потока без занятия» |
| `platform/domain/src/stream/stream-content-sync.dcs.test.ts`: «1», «2», «3», «5», «6», «9», «10», «13а», «13в», «18», «19: повторный apply», «19: повтор после частичного зачёта», «20», «ушедший не попадает в план…», «affected непуст, подтверждения нет…», «лишний id…», «недостающий id…», «успех: mode sync…», «plan ничего не мутирует», «plan не меняет переданный снимок», «apply при отказе блокера не мутирует…» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: удалённые строки таблицы исходов 7, 8, 11, 12, 13б, 14, 15, 16, 17, повторы 18/19, `смесь`, `порядок`, пустые `affected` |
| `platform/domain/src/stream/stream-members.dqs.test.ts`: «facts — все записи потока…», «вернувшийся…», «hasActivity — по шагам…» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: «факт по каждому студенту…», «без шагов, activeSince…», «есть шаги — hasActivity true», сессионные тесты |
| `platform/domain/src/stream/stream-progress.dqs.test.ts`: «строка на студента потока…», «⏳ побеждает 🛑…», «итог поставлен — passed…», «critical → awaiting_outcome → … → завершённые», «счётчики…» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `it.each` standing, «пустой снимок: …», «зачисленный без шагов», «инвариант», «чужой поток в сводку» |
| `platform/domain/src/stream/student-progress.dqs.test.ts`: «частичный снимок: шаги чужих проектов не считаются», «пустой снимок — не ждёт…», «computeProgress считает помеченный шаг завершённым» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: «0/4», `awaitsOutcome`: «вне снимка», «зачтён синхронизацией», «в снимок добавили шаг» |
| `platform/domain/src/stream/student/student.ar.test.ts` (соседний шаг): «graduatedAt: у старой записи без completedAt — updatedAt» (якорь Ф3), `describe('idleSince')`, «lastActivityAt — максимум по шагам и lastActionAt занятий…», `describe('StudentAr.studyTimeOf (Р-6)')`, «holdsAlumniBasis…», «wantsToContinue … решение %s» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `alumni-review.dqs`, `stream-members.dqs`, `student-progress.dqs`, `group-bases.dqs` |
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts` (соседний шаг): «вышел и подал заявку снова при основании…» (мутация «без `by`»); `backend/stream/src/group-participant/group-facts.collector.test.ts`: «admittedByOrganizer: %s → %s» (строка «заявка одобрена по основанию, а не организатором») (перенос ссылки оркестратором: таблица вопроса снята соседним шагом как Б-2), «основание появилось у исключённого: вход снимается, события нет, заявка не тронута» (строка «в списке» слита соседним шагом, Б-6) | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `group-admission.dcs`, `group-outsiders.dqs` |
| `platform/domain/src/stream/stream/stream.ar.test.ts` (соседний шаг): «из %s: пишет снимок, version растёт, событие contentSynced со счётчиками» | Ф4 корень stream, DQS/DCS (Sonnet): 370 → 236: `stream-content-sync.dcs`: «успех: поток публикует contentSynced…» |
| `runners/u7-bot/tests/snapshot-*-compat` (чтение хранимых записей) | Ф4 wish: `wish.state.test.ts` «принимает %s…» (Б-8) — добавлено по ревью Ф4 |
| `backend/peer-review/src/review-campaign/uc/get-review-occasions.uc.test.ts` (файл) | Ф4 peer-review: удалённый доменный `get-review-occasions.uc.test.ts` (Б-18) |
| `backend/peer-review/src/review-campaign/uc/get-campaign-recipients.uc.test.ts`, `…/get-my-campaigns.uc.test.ts`, `backend/peer-review/src/review/uc/create-review.uc.test.ts` — читатели геттеров `ReviewCampaignAr` (мутации `mentorId`/`scopeId`) | Ф4 peer-review: `review-campaign.ar.test.ts` геттеры (Б-11) |
| `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts:257` (подсказка `text`) | Ф4 peer-review: `review.meaning.test.ts` (Б-20) |
| `frontend/streams/logic/src/new-stream/stream-create.scode.test.ts` («Кодовое слово», подсказка), `frontend/streams/logic/src/view-stream/stream-edit.scode.test.ts` | Ф4 stream/stream: `stream.meaning.test.ts` (Б-11/Б-20) |
| `backend/stream/src/stream/uc/stream-students.uc.test.ts:131` (`requested`) | Ф4 stream/stream: `stream.rules.test.ts` перенос `status` (Б-6) |
| `backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts` | Ф4 stream/stream: «uuid берётся из входа…» |
| `platform/domain/src/stream/step-completion.dcs.test.ts`: «B зачтён синхронизацией: отметка A — текущий C…», «все дальнейшие шаги зачтены — уровень stream»; `platform/domain/src/stream/stream-content-sync.dcs.test.ts`: «повтор после частичного зачёта…» | Ф4 stream/student: `creditStep` «hasCompleted видит зачтённый шаг» (Б-2) — перенос ссылки по ревью Ф4 |
| `platform/domain/src/stream/stream-progress.dqs.test.ts`: «итог поставлен — passed, а не awaiting_outcome…», «счётчики: «ждёт итога»…», «critical → awaiting_outcome → lagging → on_track → завершённые» | Ф4 stream/student `moduleSign`, корень stream standing — по ревью Ф4 |
| `backend/stream/src/group-review/job/request-group-review.job.test.ts`: «повторный прогон в тот же день и до срока пуст» | Ф4 правки по ревью (Sonnet): 1134 → 1134, kernel 22 → 23: удалённая проверка `lastRequestedAt()` в `group-review.ar.test.ts` |
| `platform/domain/src/course/module-courses.dqs.test.ts`: «несколько курсов с модулем: первый в порядке файла, статус не важен» | Ф4 правки по ревью (Sonnet): 1134 → 1134, kernel 22 → 23: удалённый порядок «выбор курса (Т18)» |
| `platform/domain/src/course/module-prerequisite.dqs.test.ts`: «предыдущий модуль пройден — допущен» (теперь без записей модулей) | Ф4 правки по ревью (Sonnet): 1134 → 1134, kernel 22 → 23: `summary.md` 277–280 (имя не менялось) |
| `platform/domain/src/stream/student/student.policy.test.ts`: `canDecideRequest` / `canReinstate` «админ…», «сам студент…» | Ф5 stream (student): approve, decline, reinstate |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `canDecideRequests` «админ, не ментор потока — denied…» | Ф5 stream (student): list-enrollment-requests |
| `platform/domain/src/stream/group-participant/group-participant.policy.test.ts`: `canDecide` «ментор школы — denied» | Ф5 stream (student): dismiss-alumni, keep-alumni, list-alumni-review |
| `platform/domain/src/stream/student/student.ar.test.ts`: «StudentAr — занятие в закрытой записи» | Ф5 stream (student): continue, end, start, return-session |
| `platform/domain/src/stream/student/student.ar.test.ts`: `returnSession`, `completeStep`, `completeStep — занятие`, `complete`, `choosePreference`, `reinstate (idleSince)` | Ф5 stream (student): return-session, complete-step, complete-student, set-next, inactivity |
| `platform/domain/src/stream/student-reinstatement.dcs.test.ts`: «текущий шаг вне снимка — …» | Ф5 stream (student): reinstate |
| `platform/domain/src/stream/school-student.dqs.test.ts`: «liveIn — живые записи потоков школы» | Ф5 stream (student): accept-group-leave |
| `platform/domain/src/stream/group-bases.dqs.test.ts`: «выпускник без выбора — graduate…», «удалена тема другого потока…» | Ф5 stream (student): list-group-exclusions |
| `platform/domain/src/stream/own-student.dqs.test.ts`: «несколько записей потока — самая новая…» | Ф5 stream (student): get-student-in-stream |
| `platform/domain/src/stream/student/student.rules.test.ts`: `noPendingRequest`, `notStudyingThisStream`, `streamRunning` | Ф5 stream (student): enroll-student, reinstate, decline |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: `acceptsEnrollmentKey` «слово не введено» | Ф5 stream (student): enroll-student |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `canEdit`, `canManage`, `canReadContent`, `canReadStep` (роли и ментор/админ) | Ф5 stream (stream): `edit-stream`, `get-stream-enrollment-key`, `get-stream.flags`, `lesson-steps`, `get-stream-step`, `read-stream`, `sync`, `preview` |
| `platform/domain/src/stream/stream/stream.ar.test.ts`: `edit — инвариант…`, `enrollmentKeyView`, `lessonSteps`, `create` | Ф5 stream (stream): `edit-stream`, `get-stream-enrollment-key`, `lesson-steps`, `create-stream` |
| `platform/domain/src/stream/stream-content-sync.dcs.test.ts`: строки `3`, `6`, `18`, `20`, `apply — подтверждение` | Ф5 stream (stream): `sync-stream-content`, `preview-stream-content-sync` |
| `platform/domain/src/stream/own-student.dqs.test.ts`: `inStream` (4 `it`) | Ф5 stream (stream): `lesson-steps`, `get-stream-step` |
| `platform/domain/src/stream/school-day.test.ts`: `SchoolDay.dayOf` | Ф5 stream (stream): `read-stream` |
| `platform/domain/src/stream/stream-members.dqs.test.ts`: `facts — … отклонённая settled` | Ф5 stream (stream): `stream-students` |
| `platform/domain/src/stream/stream/stream.input.test.ts`: `createStream — вход > пустое кодовое слово` | Ф5 stream (stream): `create-stream` |
| `platform/domain/src/stream/student/student.rules.test.ts`: `streamOpen`, `streamRunning` (`active`, `completed`) | Ф5 stream (stream): `get-stream.flags` |
| `platform/domain/src/stream/student/student.ar.test.ts`: `isMember: ушедший — участник потока` | Ф5 stream (stream): `lesson-steps`, `get-stream-step`, `get-stream-progress` |
| `platform/domain/src/stream/group-participant/group-participant.ar.test.ts`: `noteLeft > вышел из группы (исключён)…` | Ф5 stream (groups): `backend/stream/src/group-participant/uc/accept-outsider-leave.uc.test.ts` (строка «исключён») |
| `…group-participant.ar.test.ts`: `approve`/`decline`/`exclude` `it.each` статусов `…_NOT_PENDING` / `…_NOT_OUTSIDER` | Ф5 stream (groups): `approve/decline/exclude-outsider.uc.test.ts` |
| `platform/domain/src/stream/group-participant/group-participant.policy.test.ts`: `canDecide` | Ф5 stream (groups): четыре слитых `ACCESS_DENIED` |
| `backend/stream/src/deterministic-id.test.ts`: `алгоритм закреплён…` | Ф5 stream (groups): удалённый детерминизм-тест |
| `backend/course/src/step/uc/get-step.uc.test.ts`: «ментор школы — ACCESS_DENIED, canSeeUnpublished» и «DRAFT и archived шаг: ментор школы — ACCESS_DENIED…» | Ф5 course: удалённые «ментор» в `get-lesson`, `get-module-snapshot`, `get-steps-by-lessons` (J) |
| `platform/domain/src/course/module/module.policy.test.ts`: «админ, не автор — allowed», «ментор с ролью AUTHOR, но чужой модуль — denied» | Ф5 course: удалённые строки `admin`/`roleAuthor` (H, I) |
| `platform/domain/src/course/module-snapshot.dqs.test.ts`: «draft и archived шаги не попадают…», «stepId без шага…» | Ф5 course: удалённые «archived-шаг…», «шаг, которого нет…» (K, L) |
| `platform/domain/src/course/lesson-steps.dqs.test.ts`: «отдаёт только uuid, description и status шага» | Ф5 course: удалённая форма элемента |
| нет | Ф5 user: `backend/user` в «Якорях» `summary.md` не упомянут; ссылки «где покрыто» ведут в домен (`platform/domain/src/user/user/user.ar.test.ts`, `platform/domain/src/user/user/user.policy.test.ts`, `platform/domain/src/user/user/user.rules.test.ts`), чужие шаги их не удаляют |
| `platform/domain/src/wish/wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их»; `platform/domain/src/wish/wish/wish.ar.test.ts`: «вид цели важен: id курса среди модулей не реализует желание на курс» | Ф5 `backend/wish`: ER `fulfill-wish` (M1, M2) |
| `platform/domain/src/wish/wish-invitation.dcs.test.ts`: «приглашает совпавших…», «ничего не совпало — вопросов нет», «есть совпавшие — вопрос о потоке и адресах… без повторов», «потока нет — никого не зовём…», «нет адреса — недостижимый userId (без повторов)…» | Ф5 `backend/wish`: ER `invite-wishers` (M3–M6, M9) |
| `platform/domain/src/wish/wish-next-choice.dcs.test.ts`: ««повторить» модуль вне опубликованных курсов (места нет)…», ««дальше» после последнего модуля или вне курсов…», ««повторить» последний или единственный модуль курса…» | Ф5 `backend/wish`: ER `wish-from-next-choice` (M7, M8) |
| `platform/domain/src/wish/wish/wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего»; `backend/wish/src/wish/uc/create-module-wish.uc.test.ts`: «WISH_ALREADY_EXISTS при активном желании — со статусом существующего» (`confirmed`) | Ф5 `backend/wish`: строки статусов UC `create-*-wish` (R, Q1) |
| `backend/wish/src/wish.module.test.ts`: «dispatch: createCourseWish пишет желание на диск», «subscribe: questionnaire.completed на шине — желание на диске подтверждено» | Ф5 `backend/wish`: `subscribe` четырёх ER (S1) |
| `backend/wish/src/wish/er/confirm-wish.er.test.ts`: «среди завершённых желаний на ту же цель выбирает активное pending» | Ф5 `backend/wish`: проводка `WishSelectionDqs.current` в ER (C2; домен её не ловит) |
| `backend/peer-review/src/review-campaign/uc/get-campaign-recipients.uc.test.ts`: «адресуемый соученик — ACCESS_DENIED (Policy isWindowAuthor), вместо PEER_REVIEW_NOT_PARTICIPANT» | Ф5 `backend/peer-review`: строка «посторонний» |
| `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts`: ««ушёл» уже есть — abandoned…», «вернувшийся: «ушёл» есть — completed создаёт вторую кампанию…», «повтор с новым eventId — без записей и событий (D-47)», «уход из потока A, затем из потока B…» | Ф5 `backend/peer-review`: `never_started`, «завершил уже есть», «завершил есть — abandoned создаёт», «повторный уход» |
| `backend/peer-review/src/review-campaign/er/close-left-campaign.er.test.ts`: ««завершил» и «ушёл» одной пары — закрывается только «ушёл»», «открытая «ушёл» — одна запись…» | Ф5 `backend/peer-review`: «есть только завершил», «другого студента или потока» |
| `backend/peer-review/src/peer-review.module.test.ts`: «dispatch: createReview автором окна пишет отзыв на диск», «subscribe: student.completed на шине — кампания записана на диск» | Ф5 `backend/peer-review`: вертикали модуля на фейках |
| `platform/domain/src/peer-review/review-campaign/student-fate.dqs.test.ts`, `review-campaign.ar.test.ts` (`isFor`, `closeWindow`), `review-campaign.policy.test.ts` (`isWindowAuthor`) | Ф5 `backend/peer-review` (мутации D, J, K, L, H) |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…», «вопрос из пула, но не текущий…», «ответ на другой вопрос во время шага…», «код не из вариантов…», «среди кодов есть неизвестный…», `describe` `sweepIdle` | Ф5 `backend/questionnaire`: `answer` (M1–M3), Job «цепочка 3 → 6 → 9 ч» |
| `platform/domain/src/questionnaire/questionnaire/questionnaire.policy.test.ts`: `isRespondent` «другой пользователь — denied», «admin, не респондент — denied» | Ф5 `backend/questionnaire`: «чужой человек» ×4 UC (M4, M5) |
| `platform/domain/src/questionnaire/questionnaire/question.test.ts`: `describe` «QuestionnairePoolSchema — пороги длины», строка «пустой список вопросов» | Ф5 `backend/questionnaire`: `start-questionnaire` «пустой пул» (M7) |
| `backend/questionnaire/src/questionnaire/uc/answer.uc.test.ts`: «повтор ответа после принятия — отказ Ar QUESTION_NOT_CURRENT проходит наружу, второй ответ не записан»; «администратор — ACCESS_DENIED…» в `answer`, `go-back`, `keep-answer`, `skip-clarification` | Ф5 `backend/questionnaire`: проводка отказа Ar (M6), урок 13 (M5) |
| `backend/questionnaire/src/questionnaire.module.test.ts`: «dispatch: startQuestionnaire пишет анкету на диск…», «runJob: анкета, простаивающая 9 ч, закрыта…»; `backend/questionnaire/src/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts`: «повторный прогон на той же ступени — события нет, запись не пишется» | Ф5 `backend/questionnaire`: сценарии модуля (Б-5), Job (M10) |
| `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: «вправе править, слова нет: ключа в данных нет, признак false» | Ф6 streams-a: удалён view «вправе править, слова нет» (B, снимки `organizer`/`mentorRequests`) |
| там же: «без права править: query не зван, в данных признак, а слова нет» | Ф6 streams-a: сокрытие `enrollmentKey` (см. «Сомнения») |
| там же: «запись без живой (выпускник): кнопки нет…», «заявка в идущем потоке…» | Ф6 streams-a: удалённые «запись без живой …» (J) |
| там же: «правится только набор: кнопка «✏️ Изменить»» | Ф6 streams-a: L |
| `frontend/streams/logic/src/view-stream/stream-edit.scode.test.ts`: «отказ статуса ENROLLMENT_KEY_CLOSED (форма editKey…)» | Ф6 streams-a: удалённые строки ARCHIVED_READONLY (Y) |
| `frontend/streams/logic/src/view-stream-students/stream-compare.scode.test.ts`: «легенда следует за страницей», «сортировка — по всему показанному списку» | Ф6 streams-a: удалённые «только значки…», «страница — часть списка» (T, T5, T4) |
| `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`: «canManage false/true …» (3 строки), «canReinstate true, положение %s» (2 строки) | Ф6 streams-a: удалённые строки матриц (M, N) |
| `frontend/streams/chat/src/view-stream/stream-card.view.test.ts`: «места нет…», «вправе править только набор…», «не вправе править, слово у потока есть…» | Ф6 streams-a: единственные у `view` ветки без примера (E, E2) |
| `frontend/app/src/page-window.test.ts`: «номер за концом — последняя страница и её окно» | Ф6 streams-b: G (`enrollment-requests.scode`: страница за концом, границы страниц) — шаг `frontend/app` |
| `backend/stream/src/student/uc/list-enrollment-requests.uc.test.ts`: «не ментор потока (пользователь без роли) — ACCESS_DENIED…» | Ф6 streams-b: `enrollment-request.scode`, `enrollment-requests.scode` |
| `backend/stream/src/student/uc/decline-enrollment-request.uc.test.ts`: «без причины — отказ валидации входа» | Ф6 streams-b: `enrollment-request.scode`: пустая причина |
| `backend/stream/src/student/uc/list-alumni-review.uc.test.ts`: «ментор вне организаторов — ACCESS_DENIED…» | Ф6 streams-b: `alumni-review.scode` |
| `backend/stream/src/student/uc/keep-alumni.uc.test.ts`: «повтор нажатия — не ошибка…», «у человека нет записей-выпускников…» | Ф6 streams-b: `alumni-review.scode`: «отмеченный уже решён другим» |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `describe` `StreamPolicy.canDecideRequests` | Ф6 streams-b: `enrollment-requests.scode`: «админ, не ментор» |
| `frontend/streams/logic/src/choose-next/stream-next.scode.test.ts`: «прошёл (advanced), выбора не делал…», «место модуля неизвестно (ok(undefined))…» | Ф6 streams-b: `stream-next-chosen.scode` (ветки `NextChoiceReads`) |
| `frontend/streams/logic/src/decide-group-join/group-request.scode.test.ts`: «REQUEST_NOT_PENDING перехвачен (другой организатор отклонил раньше)…» | Ф6 streams-b: `decide()` у `decline` |
| Снимки превью (не правились): `streamNext *`, `streamNextChosen *`, `streamEnroll *`, `streamEnrolled *`, `enrollmentRequests *`, `groupRequest *`, `alumniReview *`, `groupOutsiders *`, `studyOutcome *`, `studyOutcomeChanged *`, `topicRemovalSoon *`, `streamCompleted *`, `studentRemoved *`, `programFinished *`, `streamTopicFinished *`, `streamTopicWelcome *`, `studyStalled *`, `studentReinstated *`, `studentGroupOutsider *`, `studentGroupSetup *`, `groupJoinRequest *`, `alumniReviewDue *`, `enrollmentApproved/Declined/Requested *`, `studentEnrolled *` | Ф6 streams-b: все удалённые `view`-тесты |
| `open-school-bot.preview.test.ts`: снимки `sessionReminder at20/at10`, `sessionTimedOut default`, `stepDone programClosed/lessonInSession/projectInSession/lessonNoSession`, `studyStep inSession/noSession/notCurrent/finished/afterSwitch`, `programStep student/completed/finished/stopped`, `studyHub` (sessionNone … withReviews, all, twoLive, empty), `studyProgress` (full … mentorLeft) | Ф6 learning: удалённые `it` view (Б-20) |
| `learning/logic/src/my-study/study-hub.scode.test.ts`: примеры programDone, sessionOpen/TimedOut/Last/Reconstructed, all, twoLive | Ф6 learning: удалённые `it` scode хаба (M17, M21, M22, M23) |
| `learning/logic/src/shared/study-progress.scode.test.ts`: примеры noCurrent, guestProgramDone, mentorProgramDone, guestLeft, mentorLeft, mentorOutcome | Ф6 learning: удалённые «ждёт итога», статус, признаки исхода (M18, M19, M20) |
| `frontend/app/src/study-record-states.test.ts`, `study-status.test.ts`, `study-status-lines.test.ts` | Ф6 learning: состояния записи и слова статуса (хаб, прогресс) |
| `platform/domain/src/stream/stream-progress.dqs.test.ts` | Ф6 learning: `awaitsOutcome` (вниз остаётся) |
| `frontend/app/src/page-window.test.ts`: «строк ровно на страницу — страница одна», «предыдущая есть у всех, кроме первой страницы», «следующая есть у всех, кроме последней…» | Ф6 mentoring: границы страниц «Мои потоки» и «История шагов» (Б-3) |
| `platform/domain/src/stream/stream/stream.policy.test.ts`: `StreamPolicy.canCreate` (админ, организатор — denied) | Ф6 mentoring: строки права создания |
| `backend/stream/src/student/uc/get-student-history.uc.test.ts`: «запись другого потока», «потока нет», «студента нет» | Ф6 mentoring: отказы чтения истории |
| `node_modules/dmg-ui/packages/core/src/runtime/screen-instance.test.ts`: «act по действию: %s — unavailable/disabled без текста, UC не вызван» — тест пакета, u7 его не защищает: ссылка — «фреймворк, § 5.1» (ревью Ф6) | Ф6 mentoring: «скрытое/отключённое не исполняется» |
| `runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`: `mentorStreams *`, `studentOutcome *`, `studentHistory *` | Ф6 mentoring: тексты экранов |
| `runners/u7-bot/src/ui/open-school-bot-home.test.ts`: снимки «Главного меню» по составам (`.snap`) | Ф6 home: текст «Главного меню» (приветствие, справка) |
| `platform/domain/src/wish/wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)» | Ф6 courses: course-wish «активное желание не первое» |
| `frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`: «expressed — можно отменить; «Хочу» скрыто» | Ф6 courses: module-wish «expressed» |
| `frontend/courses/logic/src/wish-module/module-wish.scode.test.ts`: «с подтверждением — cancelWish только с целью-модулем, stayed, затем «желания нет»» | Ф6 courses: module-wish «expressed» (проводка отмены) |
| снимки превью `streamInvite course / module / noMentor / running / closed` | Ф6 courses: три удалённых `it` view |
| `backend/peer-review/src/review/uc/create-review.uc.test.ts`: «длина %s (%d) — INPUT_VALIDATION, без записи и события» (`it.each` MIN − 1, MAX + 1), «длина %s (%d) — запись и событие» (MIN, MAX) | Ф6 peer-review: review-input: границы принятия и MAX + 1 |
| `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts`: «действие write: поле «Отзыв» …» (якорь, не менялся) | Ф6 peer-review: пределы длины в поле — падает от мутации J1/J2 |
| `frontend/peer-review/logic/src/write-reviews/review-hub.scode.test.ts`: «getStream — по одному разу на различный scopeId показанной страницы» | Ф6 peer-review: review-hub «на другой странице» |
| `frontend/peer-review/logic/src/write-reviews/review-campaign.scode.test.ts`: «автор — ментор: адресат — студент …» | Ф6 peer-review: review-campaign «один адресат» |
| `runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts`: «прерванная анкета…», «Я передумал» > закрывает анкету… | Ф6 questionnaire: `confirm` у abandon/reconsider |
| `runners/u7-bot/src/ui/open-school-bot-questionnaire.test.ts`: «Лайкерт: «Пропустить» с подтверждением…» и сценарии доставки уведомлений | Ф6 questionnaire: `confirm` у decline; `recipients` напоминаний |
| снимки превью `questionnaire single/multiple/multipleMarked/other/otherMultiple/clarify/returned/returnedMultiple/text/scale/longQuestion` | Ф6 questionnaire: тексты и метки вопросов |
| `frontend/questionnaire/chat/src/fill-questionnaire/questionnaire.view.test.ts`: «обрезка %s: эмодзи на границе не оставляет одинокого суррогата» (смещения 78 и 198) | Ф6 questionnaire: граница усечения (вид) |
| `frontend/app/src/study-status-lines.test.ts`: строки «строка положения учёбы» | Ф6 app: удалённый «слова мягкие» (A2) |
| `frontend/app/src/progress-bar.test.ts`: «процент пройденного: 2 из 3 — 67%» | Ф6 app: — |
| `runners/assembly/src/data-layout.test.ts`: «файлы данных лежат в подкаталогах, которые бэкап берёт целиком» | Ф7 `runners/assembly`: три удалённых пути `streams/…` |
| `runners/assembly/src/u7-caller-resolver.test.ts`: «роль MENTOR в записи вне списка школы — школьных ролей нет» | Ф7 `runners/assembly`: удалённый `u7-caller-resolver.school.test.ts` |
| `runners/assembly/tests/u7-app.oplog.test.ts`: «прогон пишет лог; кодовое слово в нём скрыто меткой F.sensitive» | Ф7 `runners/assembly`: десять удалённых тестов лога (маска, список операций) |
| `runners/assembly/tests/u7-app.student.test.ts`: «completeStudent → stream.student.completed → ER createStudentCampaign (peer-review)» | Ф7 `runners/assembly`: ребро stream → peer-review; три удалённых теста того же ребра (632, 316, 345) |
| `runners/assembly/tests/u7-app.student.test.ts`: «enrollStudent → stream.student.enrolled → ER fulfillWish (wish)» | Ф7 `runners/assembly`: ребро stream → wish; удалённый «approveEnrollmentRequest…» |
| `runners/assembly/src/school/school.test.ts`: «переопределённые менторы не меняют организаторов», «без переопределений менторы и организаторы — из статики школы» | Ф7 `runners/assembly`: удалённые «порт задан частично», «production без порта» |
| `scripts/import-targets.test.ts`: «многострочный import — номер строки у спецификатора…», «динамический…», «побочный…», «export * from», «export { } from», «путь в строке и комментарии без импорта — не импорт», «пакет раннера — каталог раннера…», «npm-пакет и пакет с общим началом имени…» | Ф7 `scripts/`: удалённые строки форм обоих сканеров |
| `scripts/graph-id-set.test.ts`: «слова словаря…» | Ф7 `scripts/`: строки словаря в `call-classifier.test.ts` |
| `scripts/agent-gate.test.ts`: «корневой конфиг — полный check»; «не задано или неверное значение — DEFAULT_JOBS» | Ф7 `scripts/`: `scripts/` в планировщике; значение по умолчанию |
| `scripts/doc-links.test.ts`: «ограда задаёт символ и длину…» | Ф7 `scripts/`: «блок кода ``` не проверяется» |
| `scripts/pi-role.test.ts`: «потомки на любой глубине…» | Ф7 `scripts/`: «без потомков — пусто» |
| `scripts/subagent-gate.test.ts`: «зелёный — ответ субагента…» | Ф7 `scripts/`: «пропуск…» |
| `node_modules/dmg-core/src/cli/role.test.ts`: «pi — инструменты как есть, модель pi», «нарушение формата — ошибка с путём»; `main-oplog.test.ts`: «--json…», «каталога нет — код 2, каталог назван» | Ф7 `scripts/`: удалённые тесты `agents-sync`, `oplog` (пакетный код тот же: `dmg-core/cli`, `node_modules/.bin/dmg-core`) |
| `runners/u7-bot/tests/e2e/streams-create.e2e.test.ts`: «номер потока: мастер предлагает «модуль - 10»…»; `streams-alumni-review.e2e.test.ts`; `streams-topic.e2e.test.ts` — сроки темы и пересмотра | Ф7 `runners/assembly` (M33): удалённый `school.test.ts` «createSchool отдаёт организаторов, срок жизни темы 7 дней…» — единственные читатели констант `topicLifetimeDays`, `alumniReviewMonths`, `streamNumberBase` (Ф8 — не удалять без переноса) |
| `runners/u7-bot/tests/e2e/school.e2e.test.ts`: «сквозной: меню → хаб → отзывы → …» | Ф7 `runners/assembly` (M34): удалённый «createSchool собирает валидный объект School…» — `name` школы |
| `runners/u7-bot/src/ui/open-school-bot-screens.test.ts`: «экраны школы на Telegram > /start → «🏫 Школа» — хаб…» | Ф7 `runners/assembly` (M35): группы сообщества и студентов школы |
| `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts`: «группа студентов: получатель без собеседника (BotWorld) > организатор школы без Telegram…» | Ф7 `runners/assembly` (M31): удалённые тесты `TestU7App` — организаторы мира |
| `backend/stream/src/student/uc/{complete-step,enroll-student,reinstate-student}.uc.test.ts`; `backend/peer-review/src/review-campaign/er/{close-left-campaign,create-student-campaign}.er.test.ts`; `platform/domain/src/stream/stream-group-recipients.dqs.test.ts`; `platform/domain/src/peer-review/review-campaign/student-fate.dqs.test.ts`; `platform/domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts`; `backend/{peer-review,wish}/src/*.module.test.ts` — `it`, названные в разделе «Ф7 · `runners/assembly`» | Ф7 `runners/assembly`: UC, ER, DQS и smoke одного модуля, снятые со сборки (Б-4) |
| `runners/assembly/src/u7-caller-resolver.test.ts`: «роли школы — из переданного списка, оба входа» | Ф7 `runners/assembly`: удалённый `u7-caller-resolver.school.test.ts` |
| `runners/u7-bot/src/ui/open-school-communities.test.ts`: «сигнал группы сообщества школы — школьному исполнителю», «чужая группа — школьному исполнителю: unknownCommunity пишет он, как раньше», `test.each` «соседний id…» | Ф8 e2e-a: `streams-group.e2e`: два `it.each` по трём чужим группам |
| `runners/u7-bot/src/ui/open-school-communities.community.test.ts`: «studentOutsiderLeft: тот же уход (left) → acceptOutsiderLeave участника…», «ни у одного сигнала нет strangers…» | Ф8 e2e-a: `streams-group.e2e`: «вошёл и вышел…», `it.each` «ушёл %s…» (неизвестный) |
| `runners/u7-bot/src/ui/repeat-signals.test.ts`: «вид и участник независимы: «вышел» → «вошёл» → «вышел» проходит…» | Ф8 e2e-a: `streams-group.e2e`: «вошёл, вышел и вошёл…» |
| `runners/u7-bot/src/ui/telegram-guests.student-group.test.ts`: «заявка в группу сообщества при заданной группе студентов — не зарегистрирован…» | Ф8 e2e-a: `streams-group.e2e`: `it.each` «%s: заявка — бот на неё не отвечает…» |
| `backend/stream/src/stream/uc/stream-students.uc.test.ts`: «enrolled → active с первым шагом; поток active; всё сохранено», «студент active блокирует: STREAM_STUDENTS_IN_PROGRESS…» | Ф8 e2e-a: `stream-lifecycle.e2e`: запуск (M1), отказ «студенты без исхода» |
| `backend/stream/src/stream/uc/manage-stream.uc.test.ts`: «из active — STREAM_NOT_ENROLLING…», «из enrollment — STREAM_NOT_ACTIVE…», «completed → archived» | Ф8 e2e-a: `stream-lifecycle.e2e`: устаревшая карточка, архив |
| `backend/stream/src/group-participant/uc/list-school-organizers.uc.test.ts`: «организаторы школы — по userId в порядке списка сборки» | Ф8 e2e-a: `streams-group.e2e` (5 строк получателей), `streams-alumni-review.e2e`: «Job…» (M8) |
| `backend/stream/src/group-participant/uc/request-group-join.uc.test.ts`: «заявка уже ждёт решения…», «после отклонения…», «основание есть (запись студента)…» | Ф8 e2e-a: `streams-group.e2e`: заявки (M6) |
| `backend/stream/src/group-participant/uc/accept-group-join.uc.test.ts`: «основание есть (живая запись)…», «участник уже в списке…», «участник исключён и вошёл снова…» | Ф8 e2e-a: `streams-group.e2e`: вступления (M4, M5) |
| `platform/domain/src/stream/group-exclusions.dqs.test.ts`: «ушёл из потока A, в потоке B учится — исключать некого» | Ф8 e2e-a: `streams-group.e2e`: «устаревшее событие…»; `streams-next.e2e`: «смена на «Пока не решил»…», часть «Марина остаётся» (M7) |
| `platform/domain/src/stream/abandonment-recipients.dqs.test.ts`: «self + voluntary…», «mentor + by_mentor…» | Ф8 e2e-a: `streams-inactivity.e2e`: самовыход, by_mentor (M9); `streams-enroll.e2e`: «5.» |
| `backend/stream/src/stream/job/remove-stream-topics.job.test.ts`: «тема чужая (foreign, смена группы)…», «срок не вышел, тема без срока…» | Ф8 e2e-a: `streams-topic.e2e`: смена группы (M17), поток без темы |
| `platform/domain/src/stream/stream-topic-leavers.dqs.test.ts`: «выбравший «дальше» не получает ничего…», «потока без темы тоже…» | Ф8 e2e-a: `streams-topic.e2e`: личное, поток без темы |
| `platform/domain/src/wish/wish-next-choice.dcs.test.ts`: «→ «не решил»: желание прошлого выбора отменено…»; `backend/wish/src/wish/er/wish-from-next-choice.er.test.ts`: ««не решил» после «повторить»…» | Ф8 e2e-a: `streams-next.e2e`: «…затем «Пока не решил»…» (M20) |
| `platform/domain/src/stream/student/student.ar.test.ts`: «дни считаются от последней активности по шагам…», «5 дней без шагов (от enrolledAt): предупреждение студенту, ментору ещё нет» | Ф8 e2e-a: `streams-inactivity.e2e`: сброс цепочки (M16), 5-й день |
| `frontend/streams/logic/src/view-stream/stream-card.scode.test.ts`: «запуск, завершение, архив» (4 `it`), «сначала подтверждение, UC не вызван», «запись %s: canChooseNext false…» | Ф8 e2e-a: `stream-lifecycle.e2e` (6), `streams-enroll.e2e` «5.», «5а.», `streams-next.e2e` |
| `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`: «canReinstate true, положение %s %j…», «сначала подтверждение, UC не вызван», «админ, не ментор: выбывший, canReinstate false…» | Ф8 e2e-a: `streams-enroll.e2e` «14.», «15.», «16.», «18.» |
| `frontend/streams/logic/src/review-alumni/alumni-review.scode.test.ts`: «selectAll без входа…», «без подтверждения: keepAlumni…» | Ф8 e2e-a: `streams-alumni-review.e2e`: «Отметить всех», «Оставить выбранных» |
| `frontend/learning/logic/src/shared/program-lesson.scode.test.ts`: «пример student: все шаги…», «гость: шаги «Шаг N» без кнопок…» | Ф8 e2e-a: `streams-catalog.e2e`: студент, гость |
| Пакетные `it` (`node_modules/dmg-ui/packages/chat-ui/src/community/communities.test.ts`, `…/chat-ui/src/conversation/conversation-outcomes.test.ts`, `…/chat-ui/src/conversation/conversations.test.ts`, `…/chat-ui/src/wizard/wizard.test.ts`, `…/chat-ui/src/conversation/conversation-wizard-outcomes.test.ts`, `…/tg-bot/src/updates/telegram-signals.test.ts`, `…/tg-bot/src/community/telegram-community.test.ts`) — не якоря: «фреймворк, § 5.1» (ревью Ф6) | Ф8 e2e-a: Б-9 строки выше |
| `runners/u7-bot/src/ui/open-school-bot-community.test.ts`: «бота добавили — SUBSCRIBER получает добавивший» | Ф8 e2e-b: `community-groups.e2e`: «бота добавили…» |
| `runners/u7-bot/src/ui/telegram-guests.student-group.test.ts`: «вступил незнакомый — зарегистрирован гостем с именем «Тест»» | Ф8 e2e-b: `community-groups.e2e`: «вступление незнакомого в группу студентов…» |
| `runners/u7-bot/src/ui/update-dispatcher.test.ts`: «автор — по подменённому апдейту, ответ — в реальный dev-чат» | Ф8 e2e-b: `dev-persona.e2e`: «персона-админ…» |
| `update-dispatcher.test.ts`: «не админ — тишина: ни ответа, ни беседы» | Ф8 e2e-b: `dev-persona.e2e`: «реальный аккаунт dev среди админов…» |
| `update-dispatcher.test.ts`: «подмена dev и команды панели в группах не применяются, в том числе от dev» | Ф8 e2e-b: `dev-persona.e2e`: «вступление dev в группу сообщества…» |
| `update-dispatcher.test.ts`: «апдейты разных видов не бросают и доходят до беседы: правки, inline, чужие виды» | Ф8 e2e-b: `entry.e2e`: «правка сообщения и inline-запрос…» |
| `runners/u7-bot/scripts/dev-persona.test.ts`: «/persona <ключ> — переключение…», «/persona от dev: ответ команды…», «/persona без аргумента — список с текущей ролью», «/persona без аргумента — список ролей, роль не меняется» | Ф8 e2e-b: `dev-persona.e2e`: «/persona <ключ>…», «/persona без аргумента…» |
| `runners/u7-bot/src/ui/telegram-guests.test.ts`: «знакомый — registerGuest не вызван» | Ф8 e2e-b: `entry.e2e`: «повтор апдейта с тем же update_id…» |
| `runners/u7-bot/src/ui/stale-buttons.test.ts`: `each` «данные «%s» — старая кнопка», «данные с двоеточием…», «отказ порта на ответ — не бросает…», «нажатие в группе, даже со старым кодом», «нажатие в чужом личном чате…», `each` «личный чат с неположительным id %i» | Ф8 e2e-b: `stale-buttons.e2e` (удалённые 7), `entry.e2e`: «ссылка беседы, нажатая в группе…» |
| `runners/u7-bot/src/ui/file-link-store.test.ts`: «нет файла — undefined», «get с кодом не по формату — undefined…» | Ф8 e2e-b: `courses.e2e`: «неизвестный код по формату…» |
| `runners/u7-bot/src/ui/telegram-people.test.ts`: «peerOf неизвестного uuid — undefined» | Ф8 e2e-b: `study-outcome.e2e`: «итог для человека без собеседника…» |
| `runners/u7-bot/src/ui/open-school-bot-screens.test.ts`: «хаб → Сообщество → /back → хаб» | Ф8 e2e-b: `school.e2e`: «хаб → Сообщество → Назад…» |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts`: «имён и повода нет — «неизвестно»…» и снимки наборов `subjectInvited`, `mentorInvited`, `reviewReceived`, `schoolReviews`, `studyHub`, `programFinished`, `studyOutcome`, `sessionReminder`, `wishInvited`, `questionnaire` | Ф8 e2e-b: удаления «тексты — снимки» во всех файлах шага |
| `runners/u7-bot/src/ui/open-school-bot-story.test.ts`: «апдейт dev-чата с персоной…» | Ф8 e2e-b: пара к оставленному `dev-persona.e2e`: «персона по умолчанию…» (решение B) |
| `runners/u7-bot/tests/data-capsule.test.ts`: «След. ▶️ на отзывах из капсулы правит то же сообщение…», ««Назад» на отзывах из капсулы — хаб школы» | Ф8 runner: удалённые `open-school-bot-screens.test.ts`: «Отзывы — карточка 1/N…», «След. → Назад…», «Назад из отзывов…» (мутация `DATA_FILES.review` → `.user` из таблицы брифа: остаётся падать эти `it` + `open-school-bot-reviews`) |
| `runners/u7-bot/src/ui/open-school-bot-screens.test.ts`: «/start → «🏫 Школа» — хаб…», «хаб → Сообщество → /back → хаб» | Ф8 runner: удалённый `open-school-bot-home.test.ts`: ««🏫 Школа» правит то же сообщение…» |
| `runners/u7-bot/src/ui/telegram-guests.test.ts`: «TELEGRAM_ID_TAKEN (гонка)…» | Ф8 runner: удалённый `telegram-guests.community.test.ts`: тот же |
| `runners/u7-bot/src/ui/open-school-bot-community.test.ts`: «бота добавил незнакомый…», `open-school-bot-story.test.ts`: «незнакомый человек зарегистрирован до приёма…» | Ф8 runner: удалённый `open-school-bot-community.test.ts`: «вступил незнакомый…» |
| `runners/u7-bot/src/ui/update-dispatcher.test.ts`: «второй апдейт группы сообщества ждёт…», «`/persona` ждёт…», «команда админа ждёт…» | Ф8 runner: удалённый «апдейты одного чата — по одному…» |

## Хвосты (к шагу «Хвосты приёмки»)

| Пункт | Откуда | Куда |
|---|---|---|
| `process/test-worlds.md` § 1, § 5 частично устарел (каталог `tests/fixtures/templates`, фазы миграции миров как будущие) | свежий читатель Ф1 | мелкая правка или п. 25 очереди |
| перенос в polis по `kinship.md`: каталог Б-n (Б-7 — «один тест состава», снимка нет), «Новая проверка проекта», скил `architecture`, строка `AGENTS.md`, якоря в `.agents-core/common.md` | правки проекта Ф1 | конец трека, чек-лист `kinship.md` polis |
| строка UC `testing.md` `dmg-core`: «порядок отказов — где он требование постановки» без указателя | свежий читатель Ф1 | закрыто: `dmg-core` `03bed7f` |
| `gen module` не кладёт тест состава, а проект без снимка по правилу его должен иметь | автор образца Ф2 | долг `dmg-core`: `docs gen` в каркас `init` или заготовка теста состава |
| `RepoContract.sample` требует незаписанный агрегат, а у контентных Ar (`course`, `lesson`, `module`, `step`) нет `create` — тест строит его подклассом `Aggregate` через защищённый `newState` | flash Ф3 (`course`) | `discussion.md` `dmg-core`: помощник «новый агрегат» в `dmg-core/testing` или `sample` по `restore` |
| помощника субъекта (`testUser(uuid, { admin })`) в `dmg-core/testing` нет — каждый тест собирает субъект сам | автор образца Ф2 | `discussion.md` `dmg-core` |
| `WishAr.create` вызывается только из тестов (`wish.ar.test.ts`, `sample` в `backend/wish/src/infra/wish.json-repo.test.ts:49`) | эталон Ф4 (`wish`) | сделано в Ф5 `wish`: `sample` на `createForModule`, `create` и его тест удалены (Б-13) |
| дубли вне границ: `backend/wish/src/wish/er/{fulfill-wish,invite-wishers,wish-from-next-choice}.er.test.ts` повторяют ветки DCS (Б-1), `SERVER_INTERNAL` (Б-9); `runners/u7-bot/tests/wish/wish-legacy-records.integration.test.ts` — фолбэк (Б-9) | эталон Ф4 | Ф5 `wish`, Ф8 |
| `canInvite` — рукописная копия `from` (`expressed \| confirmed`); состояние «модуль в pending» недостижимо, но стерегут два места | эталон Ф4 | `discussion.md` проекта: `invite` переходом Def или `refine` в state — правка прод-кода вне трека |
| снимок `docs/state` не называет вложенное `F.service` поименно («внутри: служебное»), ветки `variant` и payload событий и ошибок — тесты таких меток единственный страж, если снятие метки не меняет снимок (урок 15, повторное ревью Ф4) | оркестратор Ф4 | `discussion.md` `dmg-core`: колонка «Метка» для `F.service`, payload событий |
| дыры покрытия домена (≈25, мутация не роняет ни одного теста) | шаги Ф4 | `T-DEBT-27` |
| дубли вне границ в `backend/` (`course`: UC выбора курса; `stream`: `approve`/`decline-enrollment-request`, `stream-students`, `create`/`edit-stream`, `sync`/`preview-stream-content-sync`, `list-alumni-review`, `dismiss-alumni`, `list-group-exclusions`; `questionnaire`: `answer`, `go-back`, `skip-clarification`, `keep-answer` — `NOT_IN_PROGRESS`) | шаги Ф4, отчёты `inventory/f4/decisions-*.md` | Ф5 — аудит своего модуля |
| сомнения шагов: `UserAr.isMentor()`, геттеры `ReviewAr` без читателей (Б-13), `WishAr.create`; инвариант D-69 состава `contract.ts` и «в `label` нет сырого статуса» — в `arch:check`; `StudySessionLog` без своего теста; `single-record-reads` — сканер в тесте | шаги Ф4 | Ф5 (Б-13 по модулю); `discussion.md` проекта — кандидаты в `arch:check` (DISC-OS-12) |
| 5 предупреждений biome `noUnusedImports` в прод-файлах, которые трек не трогал (`platform/domain/src/{questionnaire,user}/**/uc/*.uc.ts`, `platform/ui/src/{peer-review,questionnaire}/shared/*.ts`) | `check` Ф4 | сообщить Нурболату; чужой код — без спроса не правится |
| ревью Ф4 (три ревьюера, `inventory/f4/review-merged.md`): скрипты оркестратора до ревью — сверка «где покрыто» и «Якорей» с деревом, дифференциальные мутации, снятие каждой метки из `*.marks.test.ts` с `docs:gen --check` (снимок изменился — тест дубль) (черновики `tools/*.draft.txt`) | ревью Ф4 | сделано в Ф5 (задача 4): `tools/links.ts`, `diff-mutants.ts`, `marks.ts` — запуск в шапке файлов; итог прогона — `slices/audit-backend.md` «Задача 4» |
| `platform/ui/src/streams/shared/stream-data.ts:137` — снятие `F.sensitive` не ловит ни снимок, ни тест (`tools/marks.ts`, Ф5) | скрипт меток Ф5 | Ф6 — аудит `frontend/` и `platform/ui` |
| скрипты `tools/` живут в папке трека: при архиве (spec + summary) пропадут | задача 4 Ф5 | конец трека: перенести в `scripts/` проекта (и polis по `kinship.md`) или удалить. Критерий выгоды `diff-mutants` (вопрос Нурболата Ф6): срез удаляет или сливает тесты (аудит, TST-08, перенос логики между слоями) — прогон по модулю среза до ревью, находки — автору; не в `check` и не на каждый коммит (медленно, при добавлении тестов база ничего не даёт); выжившие и на базе — старые дыры, не находки среза. Документировать при переносе, одним шагом: абзац «мутации проверяют удаление» в `testing.md` § 5 `dmg-core` (TST-08, нейтрально к инструменту: когда, как читать «потеряно / дыра до фазы / держит снимок»), команда в `process/workflow-commands.md`, условие в шаблоне брифа среза; новый вид в пирамиде не нужен |
| `diff-mutants.ts`: операторы «подмена правила той же Policy» (`rules.X` → `rules.Y`), «`\|\| <роль соседнего правила>`» (в правилах и признаках UC мимо Policy), «добавить литерал союза в `=== 'x'`» — все blocker ревью Ф5 такого рода | ревью Ф5 | до ревью Ф6: дописать операторы, прогнать на базе Ф5 |
| правило D-UI-120 (не копировать текст и кирпич между фронт-модулями) не доходило до автора представления: скил `dmg-ui` и `channel-package-view.md` о копии молчали | вопрос Нурболата Ф6 (после T-DEBT-28) | `dmg-ui` `4d1a93c` (скил, лист представления, оглавление) — без тега; выпуск тегом и подъём в u7 — с подтверждения Нурболата (конец трека) |
| фильтр «Новое правило» задним числом (вопрос Нурболата Ф6: правила не читают, свалка правил): `CODE-05` — шаг 1: покрыто частично (`DOM-09` — домен, `D-UI-120` — UI; UC и тесты без правила) → общий ID сводит их; шаг 2: машина — только тексты UI (`T-DEBT-28`); шаг 3: повторы — ФР-6 (помощники тест-китов), ФР-2 (подписи исходов), `canInvite`, `isMentor` `get-stream` → проходит. Ловушка UC «право посчитано в UC» — покрыто `API-01` → пример в гайде, без ID. Причина `isMentor` в `get-stream` (`eece5cd`): `не применено` — `API-01` без примера | Нурболат, Ф6 | `dmg-core` `569aeef`, `9cbfa57` (причина находки у ревьюера, фильтр в `writing-docs.md`), u7 `conductor/workflow.md` «причина находки»; без тега — выпуск с подтверждения |
| кандидат в машинную проверку: признак права (`can*`) в выходе UC без `XPolicy.rules` | причина `машина`, `get-stream` | счёт в DISC-OS-12 |
| перенос в polis по `kinship.md`: «причина находки» в `workflow.md` | правка процесса Ф6 | конец трека, чек-лист `kinship.md` polis |
| `dmg-core` `reference/testing.md` § 3 «Сборка приложения»: «по тесту на связь модулей» читается и как «на событие», и как «на пару модулей и ER» — дописать: второе событие в том же ER и подписка по `on` — объявление под снимком, тест сборки — один на пару модулей и ER | ревью Ф7 (сомнение) | правка знания `dmg-core` (одна фраза), без тега до релиза с подтверждения Нурболата |
| операторы `tools/diff-mutants.ts`: «подмена аргумента сборки» (пустой порт-ростер, другой ключ `DATA_FILES`), «присваивание поля снято» в конструкторе сборки, «`includes` → первый элемент» — на них в Ф7 ушли три защиты (`eventBus`, резолвер, репозиторий кампаний) и blocker `bridge` | ревью Ф7, причина `не применено` ×3 | сделано в Ф8 (`10bf5f74f`): «аргумент → []», «ключ константы → соседний», «`includes` → первый»; на базе Ф7 ловят все три потери; на HEAD Ф7 — ещё 8 потерь проводки (`DATA_FILES` 7 хранилищ, `inviteUrl`), их держат только тесты бота — якоря брифа Ф8, после Ф8 держатся (`inventory/f8/assembly-wiring.sh`) |
| `tools/links.ts`: тест следующей фазы (Ф8, `runners/u7-bot`), названный в «где покрыто», без строки «Якоря» — ошибка скрипта | ревью Ф7 (кандидат в машинную проверку) | снят в Ф8: тесты `runners/u7-bot` удаляются в самой Ф8 — ссылка на удалённое в фазе уже ошибка `links.ts` (`--dirs runners/u7-bot`); следующих фаз аудита нет |
| копии дерева `diff-mutants.ts`/`marks.ts` без `data/fixtures` (не в git) красят `DataDirAudit` без мутаций — все мутанты «убиты» ложно | прогон Ф7 | сделано в Ф8 (`10bf5f74f`): `ScratchTree` копирует `data/fixtures`, `diff-mutants.ts` перед счётом сверяет прогон без мутаций (один повтор — флап планировщика сборки под нагрузкой); `--timeout` для e2e |
| тест пакета «команда (`/start`) перебивает ожидание ввода — следующий текст не уходит в UC»: в `dmg-ui` его нет, в проекте держит один e2e | ревью Ф8 (minor 2) | `discussion.md` `dmg-ui` — конец трека, вместе с выпуском пакета |
| кандидаты в машинную проверку: (а) Б-20 — `arch:check`: литерал `toContain` в e2e есть в `__snapshots__` раннера (повторяется Ф6–Ф8); (б) наблюдатель `UiNotifier` в мирах бота и итоговая проверка «каждое уведомление `OpenSchoolBotUiAppDef` доставлено хотя бы одним тестом» (первый прогон ловит `studentGroupSetup`) | ревью Ф8 | счёт в DISC-OS-12; (б) — п. 25 очереди (миры) |
| `runners/u7-bot/src/shared/markdown-validator.ts` — тестовый оракул в `src/` (прод его не импортирует) | шаг B Ф8 | перенос в `tests/helpers/` — правка раскладки вне аудита; при следующей правке `markdown.ts` |
| дифференциальный прогон Ф8 (оболочка и сборка, 657 мутантов) остановлен системой из-за памяти после 32 (потерь нет); фронт (2247) не гонялся | Ф8, herald `q_oaq625rne1` (A по таймауту) | заменено выборкой ревью (S1–S6 операторами скрипта, 14 мутаций «где покрыто»); перезапуск — `--jobs 1 --timeout 300` по просьбе Нурболата |
| `scripts/agent-gate.ts` красит `backend/dossier` («0 test files matching»): пакет без тестов попадает в план гейта при правке домена; полный `check` зелёный | flash ФР-8 (Ф9) | мелкая правка гейта — пропуск пакета без тестов |
| `[WARN] Не удалось записать лог операции` (ENOENT `oplog`) — 4 раза в `bun test`: уведомление мира бота пишет журнал после уборки каталога | финальный гейт Ф9 | п. 25 очереди (миры бота): ждать доставку уведомлений до уборки |
| уроки фаз 1–16 и ловушки (Б-6: роль соседнего правила, позиция признака во входе; граница Б-12 у кванторов; Б-11 «инвариант над текстами»; урок 16 «деление без владельца ниже»; «мутации проверяют удаление») живут только в брифах `slices/audit-*.md` и `test-strategy.md` — архив трека их теряет | сверка критериев Ф9 (`dmg-reviewer`, warning) | перенос в каталог Б-n (`roadmap/debt/README.md` § 3.1) и `testing.md` § 5 `dmg-core`; таблица «Расхождения правил Ф1 с практикой» — какие строки не внесены |
| незатегированные правки пакетов: `dmg-core` `569aeef`, `9cbfa57`, `497b654`; `dmg-ui` `4d1a93c`, `8421c0f`, `fa9b140`, `965ecd1` — установленный `dmg-ui` v0.26.0 (`docs/reference/testing.md` «Код экрана») противоречит практике трека | сверка критериев Ф9 | выпуск пакетов — только с подтверждения Нурболата |
| обещанные записи не внесены: Б-20 → `arch:check` и наблюдатель `UiNotifier` — в DISC-OS-12 `roadmap/discussion.md`; «команда перебивает ожидание ввода» — `discussion.md` `dmg-ui` | сверка критериев Ф9 | шаг «Хвосты приёмки» |
