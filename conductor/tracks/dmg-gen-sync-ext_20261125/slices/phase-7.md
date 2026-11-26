# Бриф среза: dmg-ui / Ф7 — роль, документы, `D-UI-123`, `v0.7.0`

Репо `~/dev/tools/dmg/dmg-ui`, HEAD `c1f199d`; база — `check` 5567 pass / 0 fail / 284 файла. Платформа — `dmg-core` `v0.9.0`. Spec: Р-8, Р-9, ФР-7, ФР-9, критерии 3, 6. Режим «По образцу»: постановка — оркестратор, 2026-11-26; автор — `general-purpose` Sonnet (код и тесты не трогает), сверка — `documentarian` Sonnet.

**Запрет (CODE-04)** — в документах и роли пакета нет `Р-NN`, `ФР-N`, «Ф7», «бриф», «фаза N», «трек», ссылок на незаписанные `D-NN`. Ссылки — только на записанные решения (`D-113` `dmg-core`, `D-UI-*` этого репо, включая новые `D-UI-123`, `D-UI-124`).

## Границы

| Файл | Правка |
|---|---|
| `agents/roles/dmg-ui-author.md` (новый) | роль, нейтральная к проекту (решение 1) |
| `docs/reference/naming.md` | §6 «Генератор»: снять «пока нет», виды, аргументы, маркеры, что вид не делает; §3 (или где перечислены пакеты репо) — пакет `gen` |
| `docs/reference/rules.md:191` | `PackageDirections`: пакет `gen` в таблице направлений; `CoreImportScanner` — зона `packages/gen/src` (`node:*`, `dmg-core/gen`), если её там нет |
| `docs/guides/gen-kinds.md` (новый) | гайд видов генератора (решение 2) |
| `docs/guides/story-screen-notification.md` | `:148` — `.dmg/graph.json`; §10 «добавить вид в учебный проект» — ссылка на `dmg-core gen <вид>` |
| `docs/decisions.md` | `D-UI-123` (решение 3), `D-UI-124` — итог `0.7.0` (решение 4) |
| `llms.txt`, `README.md` | вход `dmg-ui/dmg-core` (входов — тринадцать), роль в пакете, гайд видов; строка установки — тег `v0.7.0`, если тег там назван |
| `package.json` | `version` `0.7.0` — оркестратор, не автор |

**Не трогать:** `packages/**`, `checks/**`, тесты, `scripts/`. Проверка, которая краснеет из-за нового файла (`docs-links`, `bot-token-scanner` и т. п.), — эскалация с выводом, не правка проверки.

## Решения

1. **Роль `dmg-ui-author`** — исходник: проектная копия u7-school `/home/nur/dev/kalki/u7-school/.agents-core/roles/dmg-ui-author.md` (читать, не править). Формат — `node_modules/dmg-core/agents/README.md` «Формат `roles/<role>.md`» (`name` = имя файла, `tools` нейтральные, `model.claude: sonnet`). Копия роли у потребителя = тело + `common.md` `dmg-core` + общий блок проекта: общих правил DMG (отчёт, эскалации) роль не повторяет.
   - **Остаётся** (переписать на термины пакета): три дерева фронта и оболочка (`platform/ui`, `frontend/<m>/{logic,<канал>}`, `runners/<r>`), что читать — документы пакета по `node_modules/dmg-ui/…`, образец — учебный проект `dmg-ui/example`; правила работы (сторис или экран, `to` и `leads`, «Назад», `availability`, `hint`, импорты по слоям UI-28…UI-34, данные приложения в `Codes.of(facts)`, `reads`, адрес, `TextBuilder`, `picklist`); тесты (RuntimeKit, снимки `ExamplePreview`, TST-08, TST-09, `toStrictEqual`); ловушки Bun (`CI=true` и `.snap`, `toMatchObject`); гейт — `check` и `arch:check` проекта, `graph` — числа узлов и рёбер.
   - **Новое:** файлы нового модуля, сторис, экрана, уведомления — `dmg-core gen <вид>` (виды `dmg-ui`, сначала dry-run, затем `--write`), затем заполнить заглушки; руками — только то, чего вид не создаёт (набор, оболочка). Имя, которого нет в `naming.md`, — эскалация.
   - **Уходит в проект** (список — в отчёт автора, Ф8 переносит в `.agents-core/common.md` u7-school): `legacy-ui`, мост (`bridge/`, `LEGACY_EXIT_CODES`, `SchoolBridge`, `/start` и команды старого механизма, `UpdateRoutes`), `C-DEBT-58`, `D-OS-7`, `@u7-scl/*`, `biome.json` список npm проекта, эталон `school`, `runners/u7-bot`, `open-school-bot.*`, `conductor/`, `scripts/open-school.graph.ts`, `tests/e2e`, `DebtChecker` с `C-DEBT`, D-90 как проектное (если это `dmg-core` — остаётся), сигналы сообщества в оболочке u7-bot. Общие по сути пункты (например «граф говорит то, что объявлено» без моста) — остаются в нейтральной формулировке.
   - Проверка: `rg -n "legacy|conductor|u7|school|Open School|bridge|мост|D-OS|C-DEBT|@u7" agents/` — пусто.

2. **Гайд `docs/guides/gen-kinds.md`** — по форме соседних гайдов (шапка, разделы). Источник правды — код `packages/gen/src` и тесты (`*-kind.test.ts`, `*.example.test.ts`, `ui-module-kind.applied.test.ts`). Содержание:
   - подключение: `.dmg/config.json` — `providers: ["dmg-ui"]`, `layers` с ключами `ui`, `fe-logic`, `fe-<канал>` (место `dir` с `{m}`, `package` с `{m}`) — по `provider-extension.md` `dmg-core`; какие ключи слоёв нужны какому виду;
   - четыре вида: `ui-module <модуль> [<раннер>…]`, `story <модуль> <сторис> <экран>` (экран `start` аргументом — сторис без экрана не собирается), `screen <модуль> <папка> <экран>`, `notification <модуль> <папка> <уведомление>` (`<папка>` — сторис или `shared`); что создаёт каждый (файлы по деревьям, правки списков модуля и реестров по маркерам `// gen:imports|exports|screens|stories|notifications|views|codes`, `package.json` единиц, зависимость раннера), таблица отказов — из кода `ui-node-input.ts` и `ui-module-kind.ts`;
   - что вид не делает: уведомление без `event` (заметка в плане), заглушки `load` бросают до заполнения, `workspaces` не правится, если шаблон проекта уже покрывает место (заметка), каналы без шаблона (не `chat`, не `web`) — заметкой; `set` и оболочка — руками;
   - форма созданного кода — biome проекта (`biome check --write` после `--write`); отступ вставок — от маркера;
   - для автора видов: тест вида поставщика собирает применённый план через `DmgCoreCli.gen(…, '--write')`, так как `applyPlan` не экспортирован из `dmg-core/gen`.

3. **`D-UI-123. Генератор видов UI — пакет gen и вход dmg-ui/dmg-core`** — по форме D-UI-116 (поля *Что сломано*, *Сценарии*, *Цена*, *Почему*, *Переиграть*). Суть:
   - новый пакет-каталог `packages/gen` без своего `package.json`; вход `./dmg-core` → `packages/gen/src/index.ts`, `export const gen: GenProvider` (контракт — D-113 `dmg-core`); направления: `gen` → только `dmg-core/gen` и `node:*`, к соседям не обращается; ядро `packages/core` генератора не знает;
   - `peerDependencies.dmg-core` — `^0.9.0` (вход поставщика, `.dmg/config.json`);
   - виды и аргументы (решение 2), версия `dmg-ui` единиц — строка корня проекта, каналы — слои `fe-<канал>` из `layers`, шаблоны — `chat` и `web`;
   - тактические решения: экран `start` аргументом `story`; уведомление без `event`; заглушки `load` с броском; проверка формы — `biome check` на применённом плане (тесты пакета);
   - *Сценарии* — новый канал с шаблоном (строка таблицы технологий `front-layout.const.ts`), вид `set` или оболочки (ещё один вид в `kinds`), смена раскладки `naming.md` (шаблоны и тест образца вместе);
   - *Переиграть*: дёшево — вид добавляется или меняется в одном пакете; `applyPlan` во входе `dmg-core/gen` упростил бы тесты видов (кандидат в правку `dmg-core`).
   - *Почему:* файлы UI-видов писались руками по таблице `naming.md`, ошибки имени ловил только `NM-01` после записи. Нурболат, 2026-11-25.

4. **`D-UI-124. Что сломано в 0.7.0 и что добавлено`** — по форме D-UI-122: опора `dmg-core ^0.9.0` (конфиг проекта — `.dmg/config.json`, `dmg-core.json` — отказ; граф — `.dmg/graph.json`); добавлено без поломки — вход `dmg-ui/dmg-core` с видами (D-UI-123), роль `dmg-ui-author` в пакете (доставка `dmg-core sync` с меткой `dmg-ui@0.7.0` при `providers: ["dmg-ui"]`; проектная копия без метки — «foreign» для `sync`, её удалить в одном шаге с `sync`), гайд видов. Тег `v0.7.0` пересказывает эту запись.

## Шаги

1. Автор (`general-purpose` Sonnet): роль, документы, `D-UI-123`, `D-UI-124` по решениям 1–4; `bun run check` — зелёный. Отчёт: файлы, список «уходит в проект» (решение 1), отступления.
2. Оркестратор: `check`; `documentarian` Sonnet — сверка документов и роли с кодом `packages/gen/src` (только читает); правки — оркестратор.
3. Оркестратор: `version` `0.7.0`, `check`, коммит; тег `v0.7.0`, push `main` и тега.

## Критерии приёмки

- `bun run check` зелёный; тестов — база (5567 / 284), прод-код не тронут (`git diff --stat packages checks` пуст).
- `rg -n "пока нет" docs/reference/naming.md` — не про генератор; `rg -n "[^/.]graph\.json" docs README.md llms.txt` — только история в `decisions.md`.
- `rg` решения 1 по `agents/` — пусто; `D-UI-123`, `D-UI-124` записаны; тег `v0.7.0` запушен.

## Отчёты (сводка оркестратора)

**Автор (`general-purpose`, Sonnet).** Один круг, без эскалаций; `check` 5567 / 0 / 284. Новые: `agents/roles/dmg-ui-author.md`, `docs/guides/gen-kinds.md`; правки: `naming.md` §3, §6, `rules.md` (`PackageDirections`, `CoreImportScanner` — зона `gen` в `checks/` уже была), `story-screen-notification.md` (`:148`, §10), `decisions.md` (`D-UI-123`, `D-UI-124` — в конце раздела «Раскладка фронта и единица выноса»), `README.md`, `llms.txt`. Отступления (приняты): «бриф» в роли → «постановка среза»; ссылки `D-UI-*` и пути в роли — текстом (роль копируется в проект); поле «Отвергнуто» в `D-UI-123`; тег `dmg-core` в строке установки README `#v0.8.0` → `#v0.9.0`.

**Сверка (`documentarian`, Sonnet).** 2 error, 6 warn, 3 info — закрыты оркестратором:
- роль: `LocalZone`, `MdText`, `<M>Codes.of(facts)` — понятия проекта, в пакете нет → «по зоне места беседы (`place`)», «без ручной разметки», реестр `<m>Codes(…)`; гейт — нейтрально (`check` проекта, `ArchApp`, `dmg-core graph`);
- гайд: `node:*` → `node:fs`, `node:path` (и в `D-UI-123`); отказы `ui-module` («нужен модуль», хвост раннеров не ограничен, свой порядок); `package` у `ui` — только имя для импорта; версия `dmg-ui` читается при наличии `package`; ссылки внутри `node_modules` → пути текстом;
- `D-UI-123`: тесты вне зоны импортов, `PackageDirections` разрешает им только ядро; `D-UI-124`: «foreign» → «файл проекта на месте копии `sync` не перезаписывает (ошибка)»;
- README: пример smoke `#v0.7.0`, строка «что сломано в `0.7.0`» → `D-UI-124`.

**Релиз.** `dmg-ui` `c8a4293` (документы), `5d8d3df` (версия `0.7.0`: `package.json`, `UI_VERSION`, `CHAT_VERSION`, `TELEGRAM_VERSION`, `PAGE_VERSION`); `check` 5567 / 0 / 284; тег `v0.7.0` (аннотированный, пересказ `D-UI-124`), push `main` и тега.

**Передача в Ф8 — специфика u7-school из роли в `.agents-core/common.md`** (список автора, дословно по смыслу):
1. Слои по D-OS-7 в терминах проекта: `@u7-scl/*`, список npm по слоям в `biome.json`, ссылки на `conductor/architecture/decisions.md` D-OS-7 и `naming.md` «Фронт».
2. Эталон `school`: `platform/ui/src/school/`, `frontend/school/{logic,chat}`, `explore-school`; пример «экраны — школа: хаб и три экрана».
3. Оболочка `runners/u7-bot/src/ui/`: `open-school-bot.{ui-app,graph}.ts`, `open-school-bot-{codes,views}.ts`, `OpenSchoolBotGraph`, вход `bun run graph` — `scripts/open-school.graph.ts`.
4. Мост: `runners/u7-bot/src/bridge/`, `LEGACY_EXIT_CODES` (`bridge.const.ts`), `SchoolBridge`, `SchoolBridgeController`, «чей апдейт» (`UpdateRoutes`).
5. Следствия моста: `/start`, команды и меню — у старого механизма; `/back`, `/cancel` на живом экране не работают, `/help` — справка старого; экран с вводом текста — эскалация.
6. Старый UI: запрет `runners/<r>/src/legacy-ui` (D-OS-5), «старый механизм не меняешь», файлы раннера вне `src/ui/`, тесту оболочки открыт `runners/<r>/tests/`.
7. Долг: `C-DEBT-58`, `conductor/debt/code.md`, `DebtChecker` и `C-DEBT-N`, `conductor/debt/README.md` §3.1; точка входа графа, которую держит старый механизм, — комментарий «долг моста перехода».
8. Сигналы сообщества: `runners/u7-bot/src/ui/open-school-bot.community.ts`, действие — UC от имени системы.
9. Тесты: сценарий через мост (`school-bridge-story.test.ts`), e2e `runners/u7-bot/tests/e2e/school.e2e.test.ts`, каталог `tests/` вне зон `NM-01`.
10. Понятия проекта, снятые сверкой: `LocalZone` по зоне места (D-90), `MdText`, данные школы через `<M>Codes.of(facts)` (тип данных сборки), `@u7-scl/assembly` в пакетах фронта не импортировать; ссылка D-80 (примеры вместо спеки).
11. Гейт проекта: `bun run check`, `bun run arch:check` (`UiCodeScanner`, D-OS-7), `bun run graph`.

**Кандидаты в правку `dmg-core`** (в итог трека): `applyPlan` во входе `dmg-core/gen` (тесты видов поставщика идут через `DmgCoreCli.gen(…, '--write')`); экспорт `LineWidth`-подобного переноса и `PACKAGE_TEST` (Ф5); `provider-extension.md:110` — `layout.root` назван абсолютным, CLI передаёт `'.'` (Ф5).
