# План: генерация документации из графа и перенос документации u7-school

**Трек:** `docs-from-graph_20261207` · [spec](./spec.md)
**Где:** u7-school — `/home/nur/dev/kalki/u7-school-docs-from-graph`, ветка `docs-from-graph`; `dmg-core`, `dmg-ui` — ветки `docs-from-graph` в git worktree `~/dev/tools/dmg/docs-from-graph/dmg-core`, `~/dev/tools/dmg/docs-from-graph/dmg-ui` (имя каталога — как у пакета: проверки `ClientBundle` ищут `dmg-core/src/` в пути) (с 2026-12-08; основные каталоги `~/dev/tools/dmg/dmg-*` — на `main`, в них работают другие сессии — не трогать); в worktree `dmg-ui` `node_modules/dmg-core` — симлинк на worktree `dmg-core`, `bun install` там не запускать до тега. Пакеты в u7-school — локальной связкой до Ф6, с Ф6 — по тегам `dmg-core` `v0.15.0`, `dmg-ui` `v0.22.0` ([platform-edit.md](../../../process/platform-edit.md)); теги и push — только с подтверждения Нурболата. `main`, `../u7-school`, `../u7-school-questionnaire` не трогать.

## Модели и усилие

| Фаза | Режим | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|---|
| 1 `dmg-core` | Стандарт — API пакета и порт поставщика | Sonnet, high (с замером В-7) | Sonnet, high | Opus | Opus |
| 2 `dmg-ui` | Стандарт — раздел поставщика по порту Ф1 | Sonnet, high | Sonnet | flash (Sonnet, если порт отклоняется от образца) | Opus |
| 3 u7-school | По образцу — конфиг, скрипт, ссылки; один круг | оркестратор | Sonnet (проверка `--check`) | flash; первый `docs gen` — оркестратор | Opus |
| 4 перенос: слияние и разрезы | Стандарт — разрез смешанных листов требует суждения | Sonnet, high (таблица «путь → путь») | — (проверки) | Opus (разрезы) | Opus |
| 5 перенос: механика и приёмка | Прототип-исполнение — перенос целиком задан таблицей Ф4 и скриптом | — | Sonnet (скрипт ссылок, грепы) | скрипт + оркестратор; остаток — flash | Opus + свежий читатель |
| 6 итог | — | — | — | оркестратор | — |

## Фаза 1: `dmg-core` — порт раздела, общий рендер, `docs gen` [checkpoint: 98413e1]

- [x] Task: Базовая линия — `bun run check` и `CI=true bun test` в u7-school (рабочая копия трека) и в `dmg-core`; числа — в `summary.md` e8dd9e8
- [x] Task: Ветка `docs-from-graph` в `dmg-core` от `v0.14.0` (dmg-core 343df2c)
- [x] Task: Замер графа u7-school (В-7) и бриф среза — `dmg-tech-lead` ed9ebf3 ([бриф](./slices/dmg-core-docs-gen.md))
    - [x] собрать граф (`bun run graph`), посчитать узлы по видам и модулям, решить «страница на UC или таблица на модуль» порогом; список видов для L1
    - [x] бриф: необязательный метод порта `GraphProvider` для разделов страницы; общий класс загрузки приложения, вынесенный из `GraphCommand`; рендер L0/L1/L2 и каталоги `events.md`, `errors.md`; запись и `--check` через `DocsSettings`; черновик `D-NN`
- [x] Task: Red — `dmg-test-designer`: детерминизм (повтор без diff), `--check` при расхождении (код и список файлов), отказ без `docs.generated`, узел без `description` — пометка, фиктивный поставщик с разделом, узел неизвестного вида — общим рендером, стабильные имена и порядок (dmg-core 5c1979a, вместе с green)
- [x] Task: Green — автор (Opus) по TDD; `bun run check` `dmg-core` (dmg-core 5c1979a; D-121 — оркестратор)
- [x] Task: Документы пакета — `documentarian`: `docs-format.md` (вид «генерируемое», команда), гайд поставщика, `D-NN` в `decisions.md`, `llms.txt` (dmg-core 3eed43a, c564d3f)
- [x] Task: Ревью — `dmg-reviewer`; правки (dmg-core 93f9015)
- [x] Task: Conductor - User Manual Verification 'dmg-core — порт раздела, общий рендер, docs gen' (Protocol in workflow.md) 98413e1

**Приёмка Ф1:** `bun run check` `dmg-core` зелёный; тест на фиктивном поставщике — раздел на странице его вида, неизвестный вид — общим рендером; повторный `docs gen` без diff; `--check` — ненулевой код и файлы при расхождении; отказ без `docs.generated` с понятным текстом; в `src/**` нет `u7`/`open-school` (НФР-2); `D-NN` записан, `docs --check` пакета зелёный; порог В-7 и список видов — в брифе.

## Фаза 2: `dmg-ui` — разделы экрана, сторис, уведомления [checkpoint: fc14da1]

- [x] Task: Ветка `docs-from-graph` в `dmg-ui`; `dmg-ui` на локальный `dmg-core` Ф1 (dmg-ui от `v0.21.1` 537f6c8; `node_modules/dmg-core` → симлинк на `~/dev/tools/dmg/dmg-core`, копия тега — в scratchpad; `check` зелёный, 7775 тестов)
- [x] Task: Бриф — `dmg-tech-lead`: какой поставщик регистрирует `screen`, `story`, `notification` (ядро `dmg-ui/graph` или `chat-ui`), формат разделов, Mermaid переходов сторис (`startsFrom`, действия), черновик `D-UI-NN` 8c270aea8 ([бриф](./slices/dmg-ui-docs.md))
- [x] Task: Red — `dmg-test-designer`: экран (имя, `description`, примеры, действия → UC и переходы), сторис (вход, экраны, Mermaid), уведомление (событие-источник, получатель, экран); виды `chat*` без раздела — общим рендером (dmg-ui c935b9e, вместе с green)
- [x] Task: Green — автор (flash; Sonnet при отклонении от порта); `bun run check` `dmg-ui` (dmg-ui c935b9e; D-UI-155 — оркестратор; 7850 тестов)
- [x] Task: Документы пакета — `documentarian`: `D-UI-NN`, гайд, кандидат `ScreenPreview` в `discussion.md` `dmg-ui` (dmg-ui 966564a, D-UI-155, DISC-UI-41; dmg-core 3b3e702 — пример раздела в `state.md`)
- [x] Task: Ревью — `dmg-reviewer`; правки (dmg-ui eaf7013; 0 error, 4 major, все приняты; −16 тестов-повторов — таблица в `summary.md`)
- [x] Task: Conductor - User Manual Verification 'dmg-ui — разделы экрана, сторис, уведомления' (Protocol in workflow.md) fc14da1

**Приёмка Ф2:** `bun run check` `dmg-ui` зелёный; на фикстурном графе у трёх видов — ожидаемые факты, Mermaid детерминирован; зависимость от `dmg-core` — только публичный порт; новых npm-зависимостей нет (НФР-1); `D-UI-NN` записан.

## Фаза 3: подключение в u7-school [checkpoint: 5a3b05d]

- [x] Task: Локальная связка `dmg-core` и `dmg-ui` веток трека в рабочей копии (`platform-edit.md`) 5ed8ccd (симлинки `node_modules/dmg-{core,ui}` → worktree; копии тегов — в scratchpad; `dmg:sync`; `check` 6178 pass)
- [x] Task: Red — проверка: `docs:gen --check` падает при ручной правке файла в `docs/state/` d13ae1814 (ручная проверка гейта: до конфига — код 1 с подсказкой; правка `stream/index.md` → `изменён: …`, код 1; пересборка → 0. Тест в u7-school не заводим — повтор `main-docs-gen.test.ts` пакета)
- [x] Task: Green — `.dmg/config.json` `docs.generated: ["docs/state/"]`; скрипт `bun run docs:gen` (файл приложения `scripts/open-school.graph.ts`), `--check` — в `bun run check` рядом с `docs:check`; первый `docs gen`, `docs/state/` закоммичено d13ae1814 (240 файлов, 21 195 строк; повтор без diff; `check` 6178 pass)
- [x] Task: Концепции и вход: `platform/domain/docs/{course,stream}.md`, `platform/ui/docs/school.md` — «Текущее состояние» ссылкой на `docs/state/<m>/`, перечней UC и экранов нет; `docs/index.md`, `llms.txt` — на состояние c2ab3935c (и доменный `school.md`, оглавления концепций)
- [x] Task: Ревью — `dmg-reviewer`; размер `docs/state/` (файлы, строки) — в `summary.md` 2e6571926 (0 error, 0 major, 4 minor — закрыты; dmg-core 015fe91; вопрос о тегах — задача Ф6)
- [x] Task: Conductor - User Manual Verification 'Подключение в u7-school' (Protocol in workflow.md) 5a3b05d

**Приёмка Ф3:** `docs gen` повторно — `git diff --exit-code docs/state/` чист; `bun run check` падает на устаревшем состоянии и зелёный после пересборки; в концепциях нет перечней UC и экранов; `bun run check` зелёный.

## Фаза 4: перенос — слияние, таблица, разрезы [checkpoint: 6d28f88]

- [x] Task: `git merge main` в ветку (ФР-9, [workflow.md](../../workflow.md) «Трек в отдельной ветке»); конфликты, полный `bun run check`; статус релиза этапа 3 — в `summary.md` 01082440f (конфликты `queue.md`, `tracks.md`; `docs/state/` пересобран; 6363 pass; этап 3 выкачен в `0.14.0`)
- [x] Task: Бриф переноса — `dmg-tech-lead`: таблица «путь → путь» по ВП-2 и ФР-10 (все файлы `conductor/` кроме машинерии треков), место `architecture/ui/ui-module.md`, список мест ссылок (скилы и копии, роли, `AGENTS.md`, `.dmg/config.json`, `.ts`), скрипт замен 19ed56eab ([бриф](./slices/docs-transfer.md); `ui-module.md` → `docs/architecture/`; ссылки на архив — на каталог трека)
- [x] Task: Разрез смешанных листов (Opus): `vision.md`, `docs-strategy.md` (Статус и roadmap этап 4 — к В-2), `ui-manifests.md` — по признаку «как устроено» / «что планируем» 953865e84 (половины «что планируем» — `*-roadmap.md` рядом; `roadmap.md` этап 4 — к В-2; `check` 6363 pass)
- [x] Task: Conductor - User Manual Verification 'Перенос — слияние, таблица, разрезы' (Protocol in workflow.md) 6d28f88

**Приёмка Ф4:** ветка содержит `main`, `check` зелёный; таблица покрывает каждый файл `conductor/` вне машинерии треков; разрезанные листы — без смеси, `docs-strategy.md` и roadmap приведены к В-2.

## Фаза 5: перенос — механика, ссылки, приёмка [checkpoint: e5e2c86]

- [x] Task: Проверочный скрипт ссылок (`dmg-test-designer`): каждый путь в обратных кавычках и относительная ссылка существуют; грепы старых путей — сначала красные bc0d4f92e (`bun run docs:links`, 14 тестов; база — 87 нарушений, грепы — 134 строки; в `check` — в части D)
- [x] Task: Перенос по частям — `git mv` + замены путей скриптом в одном коммите на часть: `roadmap/` (с `debt/`), `process/` (с `content/`, тестовыми мирами), `docs/` (`architecture/`, `decisions.md`, `product/`, `tech-stack.md`, `ops/`, `research/`); скилы и копии, роли, `AGENTS.md`, `.dmg/config.json`, комментарии `.ts`; `agents:check`, `docs --check` на каждой части 944c45fb9 799e514e8 9a506c815 (A/B/C; Р-2 — в A; `check` 6379 pass; `docs:links` 87 → 35, остаток — в D)
- [x] Task: Входы: тонкий `conductor/index.md` (скилы conductor находят `product`, `tech-stack`, `workflow`); корневой `llms.txt` (L0) → `docs/`, `process/`, `conductor/`, `roadmap/`, `docs/state/`; `AGENTS.md` ссылается на него; оглавления `process/`, `docs/`, `roadmap/index.md` 47d087d3d (`docs:links` — в `check`, 0 нарушений; `reach.ts` — 0 архивных документов в дереве; `check` 6380 pass)
- [x] Task: Приёмка — параллельно `documentarian` (документы ↔ код) и свежий читатель: замер пути входа на пяти задачах `docs-tree` против 48 491 токена; хвосты — по workflow 16a52d972 (свежий читатель — 8/8 с первого оглавления; `documentarian` — 2 error, 8 major закрыты; замер — 53 726 > планки → задача сжатия)
- [x] Task: Сжатие пути входа до ≤ 48 491 токена (решение Нурболата `q_97r1osnlun`, B): замер после переноса — 53 726 (до переноса 54 587); прирост с `docs-tree` — `docs/ux.md` (914 → 3 198), роли, `frontend.md`, `naming.md`; знание не теряется — в листы по DOC-03 8cec5d1a3 (44 294 токена; `AGENTS.md` 2432 → ~1100, общий блок ролей — разделы по адресатам; `check` 6383 pass)
- [x] Task: Ревью — `dmg-reviewer`; правки 0520df0b1 (0 error, 2 major — адресация общего блока по уровню заголовка, ссылка «Данные пользователей»; minor закрыты; `check` 6405 pass, замер 44 197)
- [x] Task: Conductor - User Manual Verification 'Перенос — механика, ссылки, приёмка' (Protocol in workflow.md) e5e2c86

**Приёмка Ф5:** `grep` старых путей (`conductor/architecture/`, `conductor/roadmap`, `conductor/guides`, `conductor/research`, `conductor/debt`, перенесённые `conductor/*.md`) — ноль вне `conductor/archive/`; в `conductor/` — `tracks/`, `archive/`, `tracks.md`, `queue.md`, `workflow.md`, `phase-modes.md`, `index.md`; скрипт ссылок — ноль битых; `docs --check`, `agents:check`, `bun run check` зелёные; замер ≤ 48 491 токена; `git status data/` пуст (НФР-3).

## Фаза 6: итог [checkpoint: 4364dc592]

- [x] Task: Теги `dmg-core` и `dmg-ui` веток трека и подъём `#vX.Y.Z` в u7-school вместо локальной связки ([platform-edit.md](../../../process/platform-edit.md), шаги 3–4) — с подтверждения Нурболата; до слияния ветки в `main` 36914c16f (`q_81sg7lnsxx` — A; dmg-core `v0.15.0` a23a6ec, dmg-ui `v0.22.0` 101fba7; `check` 6405 pass)
- [x] Task: Финальный гейт — `CI=true bun test` против базовой линии, триаж по workflow 36914c16f (6405 pass / 0 fail, база 6178; триаж не нужен)
- [x] Task: Хвосты приёмки → `summary-tails.md`; заготовки `docs-from-graph.md`, `docs-layout.md` удалить, кандидат `[?]` в `tracks.md` снять; roadmap этап 4 — строка о сделанном e619edd6a (dmg-core 908f041, 7dce7cc; DISC-OS-1 закрыт)
- [x] Task: `summary.md` (с решениями без ответа), `tracks.md` `[x]`, `queue.md` п. 17 — вычеркнуть 39b7bc062
- [x] Task: Conductor - User Manual Verification 'Итог' (Protocol in workflow.md) 4364dc592

## Риски

- Объём `docs/state/` в git и шум diff — порог В-7 в Ф1; `--check` в `check` ловит любое незавершённое изменение графа.
- Детерминизм: порядок `Map`, время, абсолютные пути — в рендер не попадают (тест Ф1).
- Конфликты переноса с правками выкатки этапа 3 — `git merge main` перед Ф4 и повторно перед слиянием ветки.
- Копии скилов и роли ломаются тихо — `agents:check` на каждой части Ф5.
