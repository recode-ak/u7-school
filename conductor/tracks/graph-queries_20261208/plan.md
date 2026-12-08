# План: запросы к графу — `show`, `impact`, `who-calls`

Трек `graph-queries_20261208` · [spec](./spec.md) · черновик — `dmg-tech-lead` (2026-12-08), расхождения внесены в spec (В-3, В-5, В-7, В-15, ФР-2, ФР-3а, ФР-5а).

**Где работать — только ветки `graph-queries`:**
- u7-school — `../u7-school-graph-queries`; `main` и основную копию не трогать, включая `conductor/` (параллельный трек `stream-late-enrollment` сливается в `main`);
- `dmg-core` — `~/dev/tools/dmg/graph-queries/dmg-core` (от `v0.16.2`);
- `dmg-ui` — `~/dev/tools/dmg/graph-queries/dmg-ui` (от `v0.23.0`).

Push тегов, слияние в `main`, выкатка — только с подтверждения Нурболата, без срока.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| Ф1 ядро запросов | Стандарт — API пакета, порт видов графа | `dmg-tech-lead` Sonnet, high | `dmg-test-designer` Sonnet, high | автор Opus | `dmg-reviewer` Opus |
| Ф2 CLI и конфиг | Стандарт — CLI и формат конфига пакета | Sonnet, high | Sonnet | автор Opus (`main.ts`, конфиг) | Sonnet, high |
| Ф3 документы и релиз `dmg-core` | По образцу — документы по коду, релиз по `RELEASING.md` | оркестратор | — | `documentarian` Sonnet, low | Sonnet |
| Ф4 `dmg-ui`: разметка связей | По образцу — поле задано Ф1, один круг автора | оркестратор | Sonnet | автор Sonnet | Sonnet |
| Ф5 u7-school: тропинки и подъём | Стандарт (скрипт) + По образцу (документы, подъём) | Sonnet | Sonnet | автор Sonnet; подъём — оркестратор | Sonnet |
| Ф6 замер и итог | без кода — замер по протоколу | оркестратор | — | субагенты замера Sonnet и Opus | Opus (итог) |

Ф3 и Ф4 малые — допустимо одной сессией.

## Фаза 1: `dmg-core` — ядро запросов [checkpoint: d348de0]

- [x] Task: Подготовка и базовая линия `bd80fb1`
    - [x] worktree и ветка `graph-queries` в `dmg-core` от `v0.16.2`; `bun install` в рабочей копии u7-school трека
    - [x] базовая линия: `bun run check` и `CI=true bun test` в u7-school и `dmg-core` — числа в `summary.md`
- [x] Task: Бриф Ф1 (`dmg-tech-lead`) `58cafe6` — [slices/f1-query-core.md](./slices/f1-query-core.md)
    - [x] набор связей «зависят от X» и «X запускает» сверить на T2 (`createReview`) по графу u7 (`bun run graph`, только чтение) и на учебном приложении
    - [x] форма поля вида связи (В-15) в порту видов графа; разметка связей ядра; резолвер путей, вынесенный из `StateDocs` (В-5); разрешение `id` (В-4)
- [x] Task: Red-тесты (`dmg-test-designer`) на `src/testing/example` `7cb6c83` (dmg-core `011e02a`)
    - [x] каждый вид связи из В-7; связь без пометки не обходится
    - [x] разрешение `id`: полный, хвост, неоднозначный (обрезанный список), неизвестный (ближайшие)
    - [x] глубина, циклы, детерминированный порядок, группа «запускает», `who-calls` с хозяином (`parent`)
    - [x] запуск — падают
- [x] Task: Реализация (автор) `7cb6c83` (dmg-core `011e02a`): `GraphQuery` (`show`, `whoCalls`, `impact`) и разрешение `id` в `src/graph/query/`, поле вида связи и разметка ядра, общий резолвер путей; `StateDocs` на нём
- [x] Task: Ревью (`dmg-reviewer`) и правки по `error` `7cb6c83` (dmg-core `011e02a`, `77fb576`)
- [x] Task: Conductor - User Manual Verification 'Фаза 1: dmg-core — ядро запросов' `d348de0` (Protocol in workflow.md)

**Критерии приёмки Ф1:**
- `bun run check` `dmg-core` зелёный; новые тесты были красными до реализации.
- В коде запросов нет имён связей `dmg-ui` (`grep -rn "invokes\|leadsTo\|catches\|reads" src/graph/query` пуст).
- Тесты `state-docs.*` и `code-paths.*` без правки ожиданий — `docs gen` ведёт себя как прежде.
- Удалённые или слитые тесты — строки TST-08.

## Фаза 2: `dmg-core` — CLI, конфиг, текст и JSON [checkpoint: d0ca2d4]

- [x] Task: Бриф Ф2 (`dmg-tech-lead`): секция `graph.app`, формат текста и `--json`, строка границы, предел `show`, замер времени скана файлов `c4ceaee` — [slices/f2-cli.md](./slices/f2-cli.md)
- [x] Task: Red-тесты (`dmg-test-designer`) `main-*.test.ts` `27943c7` (dmg-core `f8d4576`)
    - [x] коды 0/1/2 и `USAGE`; граф на лету; путь из конфига, аргумент перекрывает
    - [x] текст и `--json`; строка границы — последняя; пути к коду; одинаковый вывод двух прогонов
    - [x] конфиг: отказ на неизвестное поле секции `graph`; `graph` и `docs gen` без аргумента
    - [x] запуск — падают
- [x] Task: Реализация (автор) `27943c7` (dmg-core `f8d4576`): `src/cli/query-command.ts`, ветка в `main.ts`, `ProjectConfig` с секцией `graph`; `AppLoader` и `CodeScan` переиспользуются
- [x] Task: Ревью (`dmg-reviewer`) и правки по `error` `27943c7` (dmg-core `f8d4576`)
- [x] Task: Conductor - User Manual Verification 'Фаза 2: dmg-core — CLI, конфиг, текст и JSON' `d0ca2d4` (Protocol in workflow.md)

**Критерии приёмки Ф2:**
- `check` зелёный; `bunx dmg-core show|who-calls|impact <id>` работают на учебном приложении без аргумента файла.
- Время запроса на учебном приложении и на u7 (только чтение) записано; свыше ~2 с — мера из брифа принята.

## Фаза 3: `dmg-core` — документы и релиз 0.17.0 [checkpoint: 4c3ab27]

- [x] Task: Документы (`documentarian`, по `docs:impact` путей Ф1–Ф2) — [slices/f3-docs.md](./slices/f3-docs.md) (dmg-core `fe7b77e`)
    - [x] лист `reference` о запросах и оглавление; `docs-format.md` § 7 (секция `graph`); гайд проекта и графа
    - [x] `agents/common.md` — строка маршрута рядом с абзацем «Состояние — карта» (В-9)
    - [x] решение D-NN (серия — по `process/numbering.md`): запросы, поле вида связи, секция конфига, несовместимость с прежним `dmg-core` — D-123
- [x] Task: Ревью документов — сверка `documentarian` вместо `dmg-reviewer` (diff — только документы и JSDoc) (dmg-core `fe7b77e`)
- [x] Task: Релиз: версия 0.17.0, `bun run check && bun run e2e && bun run docs:covers --strict`, коммит, локальный тег `v0.17.0` (dmg-core `3cad240`)
- [x] Task: Push ветки и тега `dmg-core` — вопрос Нурболату без срока (`q_gbu1o30wga` → A: тег и ветка `graph-queries`; `main` `dmg-core` — слить при завершении трека, Ф6) `3cad240`
- [x] Task: Conductor - User Manual Verification 'Фаза 3: dmg-core — документы и релиз 0.17.0' `4c3ab27` (Protocol in workflow.md)

**Критерии приёмки Ф3:** `docs:covers --strict` без предупреждений, `e2e` зелёный, строка маршрута в `agents/common.md`, тег `v0.17.0`.

## Фаза 4: `dmg-ui` — разметка связей, релиз 0.24.0 [checkpoint: 3ce4077]

- [x] Task: worktree и ветка `graph-queries` в `dmg-ui` от `v0.23.0`; `dmg-core` → `v0.17.0` — [slices/f4-ui-kinds.md](./slices/f4-ui-kinds.md); база на 0.17.0 — 7838 pass
- [x] Task: Red-тест (`dmg-test-designer`): `impact` и `who-calls` на учебном UI-приложении пакета — действие → экран → сторис, `reads`, `catches`, навигация не обходится; запуск — падает (22 fail) `083407b`
- [x] Task: Реализация (автор): пометки своих видов связей и видов узлов `partOfParent` (В-15), включая chat-виды `dmg-ui-chat` `083407b`
- [x] Task: Ревью (`dmg-reviewer`); решение D-UI-NN; релиз 0.24.0, локальный тег; push — вопрос Нурболату без срока — D-UI-157; `q_2edafw3vll` → A: тег и ветка `graph-queries`, `main` `dmg-ui` — слить при завершении трека; `smoke` по тегу ok `e2d9bb7`
- [x] Task: Conductor - User Manual Verification 'Фаза 4: dmg-ui — разметка связей, релиз 0.24.0' `3ce4077` (Protocol in workflow.md)

**Критерии приёмки Ф4:** `check` `dmg-ui` зелёный; каждый вид связи `dmg-ui` размечен или явно оставлен без пометки, виды узлов — с `partOfParent` или без (тест-перечень); тег `v0.24.0`.

## Фаза 5: u7-school — тропинки, правила, подъём [checkpoint: bc5d64de9]

- [x] Task: Бриф Ф5 (`dmg-tech-lead`): формат транскриптов — проверить на реальных файлах `~/.claude/projects/-home-nur-dev-kalki-u7-school-state-for-agents/` (сессии и `subagents/agent-*.jsonl`, поля usage) — [slices/f5-trails.md](./slices/f5-trails.md); стратегических вопросов нет
- [x] Task: Red-тесты (`dmg-test-designer`) скрипта на маленьких фикстурах JSONL: классы вызовов (обход: `docs/state/`, `grep` по `id` графа, `graph.json`; запрос: `show`/`impact`/`who-calls`), токены, образцы команд, ничего не пишет на диск; запуск — падают (32 теста) `8ad50ba`
- [x] Task: Реализация (автор): `scripts/agent-trails.ts` — чтение транскриптов, классификатор, отчёт (классы с зоной ответственности) — 37 pass, `check` 6446 pass; `state-for-agents`: обход 112 из 187 вызовов, запрос 0 `8ad50ba`
- [x] Task: Правила (оркестратор): раздел «Тропинки» в `process/token-economy.md` (В-10–В-12); шаг в «Завершении трека» `conductor/workflow.md`; `roadmap/tool-demand.md` не заводить до первой записи `5dd6e42`; проверить, нужна ли правка в polis (`kinship.md`) — родственный: не нужно сейчас (polis на `dmg-core` 0.14.0, без `docs/state/` и запросов; шаг и скрипт — при подъёме polis на 0.17.0+), строка в `summary.md`
- [x] Task: Подъём (оркестратор): `dmg-core#v0.17.0`, `dmg-ui#v0.24.0`; секция `graph.app` в `.dmg/config.json`, скрипты `graph`/`docs:gen` без аргумента; `bun install`, `bun run dmg:sync`, `bun run docs:gen`; строка «что есть сейчас» в `AGENTS.md`; `bun run check` `e57ac9f` — плюс `agents:sync` (копии ролей), `llms.txt`, `docs/tech-stack.md`; `check` 6409 pass; `impact` на T2 — приложение в `summary.md`
- [x] Task: Ревью (`dmg-reviewer`) и правки по `error` — 0 error, 1 major (сегменты grep в кавычках, `id` занижен), 4 minor, 1 question — все взяты кругом red → автор; `id` 7 → 13 `81afec0bd`
- [x] Task: Conductor - User Manual Verification 'Фаза 5: u7-school — тропинки, правила, подъём' `bc5d64de9` (Protocol in workflow.md)

**Критерии приёмки Ф5:**
- `check` зелёный; роли в `.agents-core/roles` содержат строку маршрута после sync.
- `bunx dmg-core impact createReview` без пути выдаёт всё затронутое из ответов замера 2026-12-08, что есть в графе (spec §5 п. 2); вывод — в приложение к итогу, пропуски — с причиной.
- Скрипт на транскриптах `state-for-agents` выдаёт по сессиям вызовы и токены «обход» с образцами.

## Фаза 6: замер T2 и итог [checkpoint: f8c94e991]

- [x] Task: Замер: роль `dmg-tech-lead` на T2, Sonnet и Opus, протокол «Как повторить замер» ([docs-state-hint-2026-12.md](../../../docs/research/docs-state-hint-2026-12.md)); сессия — в рабочей копии трека после sync; две пары: П1 — промпт дословно («не запускай скрипты» заблокировал запросы), П2 — без «скрипты»
- [x] Task: Разбор скриптом ФР-7: «до» (`state-for-agents`) против «после»; качество — по чек-листу первого замера
- [x] Task: Дополнение в `docs-state-hint-2026-12.md` с цифрами против базы (Sonnet 78k / 9, Opus 95k / 22)
- [x] Task: Финальный гейт против базовой линии; `summary.md`; хвосты приёмки; удаление `roadmap/graph-queries.md` и записи кандидата в `tracks.md`, п. 19 очереди — вычеркнуть; 6447 pass; хвосты — `summary-tails.md` (DISC-25 `dmg-core` `43a23c5`, C-DEBT-78); классификатор тропинок `889f78667`
- [~] Task: Слияние: `main` → ветка после слияния `stream-late-enrollment`, конфликты `conductor/` — здесь; ветка → `main` и релиз — по решению Нурболата
    - [x] `dmg-ui`: ветка `graph-queries` → `main` (`q_2edafw3vll` → A); локальный `main` впереди origin на `b7ec154` (трек `stream-late-enrollment`) — учесть; без конфликтов, `check` 7849 pass `7bd35e3`
    - [x] `dmg-core`: ветка `graph-queries` → `main` (решение Нурболата, Ф3: `q_gbu1o30wga` → A); локальный `main` впереди origin на `be229d3` (трек `stream-late-enrollment`) — учесть; без конфликтов, `check` 3232 pass `9be5b78`
    - [ ] push `main` пакетов и u7-school `graph-queries` → `main` — за Нурболатом (`q_dg8oz7u3kn`); `stream-late-enrollment` в `main` ещё нет
- [x] Task: Conductor - User Manual Verification 'Фаза 6: замер T2 и итог' `f8c94e991` (Protocol in workflow.md)

**Критерии приёмки Ф6:** токены и вызовы роли против базы — или причина, если не ниже; список затронутого не уже базового; скрипт показывает, что агент сам звал запросы (сдвиг «обход → запрос», spec §5 п. 3–4).

## Покрытие spec §5

| Критерий | Фазы |
|---|---|
| 1 — запросы работают, тесты | Ф1, Ф2 (учебное), Ф4 (UI), Ф5 (u7) |
| 2 — `impact` на T2 | Ф5, закрепление — Ф6 |
| 3 — замер | Ф6 |
| 4 — сдвиг на транскриптах | Ф5 (скрипт), Ф6 (данные) |
| 5 — решения, документы, правило | Ф3, Ф4, Ф5 |
| 6 — релизы и подъём, ядро нейтрально | Ф1 (grep), Ф3, Ф4, Ф5 |

## Риски

- Набор связей `impact` даёт шум или пропуски — сверка на T2 в брифе Ф1.
- Поле вида связи и секция конфига — публичный контракт; прежний `dmg-core` на новом конфиге падает — в решении.
- Скан файлов съедает выигрыш — замер в Ф2.
- Шум замера ±20 %: «не ниже базы» может не выполниться — допустимый итог с причиной.
- Конфликты `conductor/` при слиянии после `stream-late-enrollment`.
