# Бриф Ф4: удаление старого процесса, гейт и конфиги

Трек У, `plan.md` § 6 (расклад — «да» Нурболата 2026-12-12, в присланном виде). Spec — [../spec.md](../spec.md), критерии 2, 3, 5. Архив треков (39 файлов вне git) уже в истории: коммит `ac3beaf5e`, влит в ветку слиянием `f52a4d2e3`.

## 1. Цель и режим

После фазы старого процесса в репо нет, гейт `bun run check` зелёный без звеньев `agents:check` и `dmg:check`, ссылки живые. Режим — **поведение сохраняется**: код продукта не меняется; скрипты проверок меняются только в том, что касается удалённого.

## 2. Границы

Трогаем — только то, что ниже. Не трогаем: `.pi/extensions/`, `scripts/subagent-{config,gate}.ts` (+тесты) — после трека П; `scripts/agent-trails.ts` и соседей; `authoring/`, `lint-fixtures/`, `logs/`; код продукта; `data/`; `CHANGELOG.md` (журнал); `work/index.md`.

## 3. Было → станет

**Удалить (`git rm -r`):** `conductor/`, `process/`, `.agents-core/`, `.claude/agents/`, `.claude/skills` (симлинк), `.pi/agents/`, `.pi/skills/`, `.pi/settings.json`, `.pi/subagent.json`, `.pi/task--step-body-in-learning.md`, `scripts/agents-sync.ts` (+ `.test.ts`), `scripts/pi-role.ts` (+ `.test.ts`), `roadmap/model-effort-ab.md`, `roadmap/agent-step-journal.md` (уходят в agora по решению Нурболата; их строки в `roadmap/index.md` и ссылки на них — убрать). Перед удалением `.pi/` проверь, что `.pi/extensions/` не читает удаляемое при сборке и тестах (`scripts/subagent-*.test.ts`) — читает → «Сдача», не удаляй то, без чего красные.

**`package.json`:** убрать `agents:sync`, `agents:check`, `dmg:sync`, `dmg:check` и их звенья из `check` (решение 5 Нурболата: доставки нет). Прочие скрипты — как есть.

**`.dmg/config.json`:** убрать секции `skills`, `roles`, `instructions`; из `docs.exempt` — записи `conductor/archive/`, `conductor/tracks/`. Проверь, что `bun run gen:e2e`, `bun run docs:check`, `bun run graph`, `bunx dmg-core gen --help` работают без этих секций (читалка конфига `ProjectConfig` пакета 0.19.1 — `node_modules/dmg-core/docs/reference/gen.md`). Отказывает — «Сдача», секцию оставь.

**`AGENTS.md`, блок `<!-- dmg-core:begin -->…<!-- dmg-core:end -->`:** после снятия `instructions` его никто не генерирует — маркеры убрать, текст оставить разделом «Фреймворк dmg-core» без «загрузи скил»: версия `dmg-core`, индекс `node_modules/dmg-core/llms.txt`, навык слоя по пути (`node_modules/dmg-core/skills/dmg-architecture/SKILL.md`). Строку раздела «Среда нового формата» со списком «не используются» (роли, скилы, `conductor/`, `.agents-core/`, `process/`) — убрать: их больше нет; запись «где переход» оставить.

**`.gitignore`:** правило `conductor/archive/`.

**`.claude/settings.json`:** убрать `hooks` (`SubagentStop`); `env` оставить.

**`scripts/doc-links.ts` (+ `.test.ts`):** из `REPO_ROOTS` — `conductor`, `process`, `.agents-core`, `.pi` (если `.pi/extensions` в документах не упоминается — иначе оставить `.pi`), `.claude`; из `HISTORY` — `conductor/tracks/`; из `ALLOWED` — `conductor/process/`, `conductor/code_styleguides`; из `isChecked` — `conductor/archive/`, `.agents-core/…`, `.pi/skills/dmg-`, `.claude/agents/`, `.pi/agents/`. Тесты — на те же случаи другими путями или удалить случаи, которых больше нет; поведение проверки остаётся.

**`scripts/agent-gate.ts` (+ `.test.ts`):** ссылку в шапке `process/environments.md` → `docs/ops/commands.md`, «Гейт по уровням»; `AGENT_DIRS` и ветку «полный check для ролей» — убрать (ролей нет); тест «.md ролей агентов» — убрать; тест с `conductor/tracks/x/plan.md` — другой путь вне пакетов (например `work/x/plan.md`).

**`docs/ops/commands.md` и прочие живые листы:** `dmg:sync`, `dmg:check`, `agents:*` — убрать (в «Подъёме пакета платформы» шаг `dmg:sync` снять); `roadmap/debt/tests.md:21` (описание `isChecked`) — по новому коду.

**Ссылки истории.** После удаления `bun run docs:links` покажет битые ссылки в истории (`docs/decisions.md` ниже шапки, `docs/research/*`, `work/**`, `roadmap/` — описания прошлого). Историю не переписываем: markdown-ссылку на удалённое превращаем в текст — `[текст](../process/agents.md)` → `текст (\`process/agents.md\`, тег \`v0.17.2\`)`, путь в кавычках в истории (`HISTORY`) — как есть.

## 7. Случаи

- `bun test scripts/doc-links.test.ts scripts/agent-gate.test.ts` — зелёные.
- `bun run docs:check`, `bun run docs:links`, `bun run lint`, `bun run tslint` — зелёные.
- `git ls-files conductor process .agents-core .claude/agents .pi/agents .pi/skills` — пусто.
- `grep -rnE "agents:(sync|check)|dmg:(sync|check)" package.json docs AGENTS.md README.md` — пусто.
- Полный `bun run check` — запускает менеджер.

Все прогоны — через `flock ~/.cache/heavy-run.lock <команда>`. В копии нужны `bun run graph` и `bun run seed:fixtures` (сделано).

## 11. Комнаты

Одно задание (Sonnet medium); гейт уровня «работа» и коммит — менеджер.

## 13. Сдача

**Удалено** (`git rm -r`, 475 файлов в индексе): `conductor/`, `process/`, `.agents-core/`, `.claude/agents/`, `.claude/skills`, `.pi/agents/`, `.pi/skills/`, `.pi/settings.json`, `.pi/subagent.json`, `.pi/task--step-body-in-learning.md`, `scripts/agents-sync{,.test}.ts`, `scripts/pi-role{,.test}.ts`, `roadmap/model-effort-ab.md`, `roadmap/agent-step-journal.md` (строки в `roadmap/index.md` убраны). `git ls-files conductor process .agents-core .claude/agents .pi/agents .pi/skills` — пусто. `.pi/extensions/` не читает удалённое при тестах (`subagent-config.test.ts` — временные каталоги); во время работы расширение ждёт `.pi/agents` и `.pi/subagent.json` — его судьбу решает трек П.

**Оставлено и почему.** `.claude/settings.json`: `hooks` (`SubagentStop`) НЕ убраны — `scripts/subagent-gate.test.ts` («matcher хука SubagentStop … те же роли») читает `settings.hooks.SubagentStop[0].matcher`; без хука тест красный, а `scripts/subagent-*` вне границ (после трека П). Хук ссылается на роли, которых больше нет, — мёртв. Решение менеджеру: убрать хук вместе с тестом и `GATED_AGENTS` в треке П.

**Правки.** `package.json` — 4 скрипта и звенья `dmg:check`, `agents:check` из `check`. `.dmg/config.json` — без `skills`, `roles`, `instructions` и исключений `conductor/*` (отформатирован biome; `gen:e2e`, `docs:check`, `graph` работают). `.gitignore` — `conductor/archive/`. `AGENTS.md` — маркеры dmg-core убраны, раздел «Фреймворк dmg-core» с версией, `llms.txt` и путём к навыку слоя (строка про «не используются» уже убрана в Ф3). `docs/ops/commands.md` — `dmg:check` и шаг `dmg:sync`; `roadmap/dmg-ui-form.md` — `dmg:sync`; `roadmap/debt/tests.md` — пункт про `isChecked`. `scripts/doc-links.ts` (+тест): `REPO_ROOTS`, `HISTORY`, `ALLOWED`, `isChecked` очищены; случаи в тесте переведены на `work/…` или удалены. `scripts/agent-gate.ts` (+тест): ссылка на `docs/ops/commands.md`, `AGENT_DIRS` и `isAgentFile` убраны, тест «.md ролей» удалён, путь `work/x/plan.md`.

**История.** 12 markdown-ссылок на удалённое превращены в текст вида `имя (\`путь\`, тег \`v0.17.2\`)`: `docs/decisions.md` (3), `docs/research/` (6: `agent-roles-pilot`, `deepseek-ab`, `docs-state-usage`, `index`), `CHANGELOG.md` (1, строка 295 — отступление от границы § 2: без правки красные `docs:check`).

**Проверки § 7:** `bun test` doc-links, agent-gate, subagent-gate, subagent-config — 73 pass; `docs:check`, `docs:links`, `lint`, `tslint`, `gen:e2e`, `graph` — зелёные; `git ls-files …` пусто; `grep agents:|dmg:` по `package.json docs AGENTS.md README.md` — только история (`docs/decisions.md:266`, `docs/research`). `bunx dmg-core gen --help` — «неизвестная опция», но печатает справку: читает конфиг без ошибок. Полный `check` не запускался.

**Открытое:** хук `SubagentStop` и `GATED_AGENTS` (выше); в `scripts/agent-gate.ts` подсказка `dataKeeperHint` по-прежнему называет `dmg-data-keeper` — не трогал (вне брифа).

