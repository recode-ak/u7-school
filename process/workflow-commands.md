# Команды и коммиты

Справочник к [workflow.md](../conductor/workflow.md): чем проверять и как оформлять коммит.

## Команды

```bash
bun install                 # зависимости

bun run check               # гейт перед коммитом: всё ниже разом
bun run dmg:check           # копии ролей и скилов пакетов (dmg-core sync --check)
bun run agents:check        # копии ролей по средам (claude, pi)
bun run docs:check          # дерево документации: бюджеты, подписи, ссылки, ID
bun run docs:links          # ссылки и пути в кавычках во всех документах, скилах и ролях
bun run docs:gen            # пересобрать docs/state/ после правки Def; в check — с --check
bun run lint                # biome, только проверка
bun run format              # biome с автофиксом
bun run tslint              # tsc --noEmit
bun run arch:check          # правила раскладки и зависимостей
bun run gen:e2e             # шаблоны генератора пакета на конфиге проекта: срез во временной копии проходит biome, tsc, тесты, arch:check (≈ 3 с)
bun test                    # тесты; CI=true — однократно
bun test --coverage         # покрытие — сигнал, порога нет
bun run arch:check --strict  # перед релизом (release-check.md): заглушки `TODO` в label/description Def (MAN-01) — нарушения

bun run graph               # граф приложения (dmg-core graph)
bunx dmg-core impact <id>   # что затронет изменение узла; who-calls <id>, show <id> — тоже
bun run trails --worktree <копия> --since <дата>  # тропинки: обход графа против запросов
bun run scripts/agent-gate.ts   # гейт по затронутым пакетам — после субагента
```

Пакет workspace — путь каталога: `platform/<p>`, `backend/<m>`, `frontend/<m>/<слой>`, `runners/<r>`, `authoring/<p>`.

```bash
bun run test:w <путь>       # тесты пакета
bun run lint:w <путь>       # biome пакета
bun run tslint:w <путь>     # tsc пакета
bun run check:w <путь>      # все три
```

Срез удаляет или сливает тесты (аудит, перенос логики между слоями, пересмотр модуля, TST-08) — до ревью оркестратор прогоняет скрипты `scripts/test-audit/` по модулю среза (запуск и ключи — в шапке файла); находки — автору. Не в `check` и не на каждый коммит: медленно, а при добавлении тестов сравнение с базой ничего не даёт. Когда и как читать итог — «Мутации проверяют удаление», `node_modules/dmg-core/docs/reference/testing.md` § 5.

```bash
bun scripts/test-audit/diff-mutants.ts --base <sha до среза> --modules <m,…>   # мутант жив после среза, убит до — потерянная защита; жив и до — старая дыра
bun scripts/test-audit/links.ts --base <sha до среза> --section <раздел summary.md>  # «где покрыто» и «Якоря» не ссылаются на удалённое в срезе
bun scripts/test-audit/marks.ts --dirs <каталоги>   # снятие меток по одной: держит снимок, тест или никто
```

Ручная проверка бота — тестовый мир: `bun run dev:fixtures` ([test-worlds.md](./test-worlds.md)). Данные и прод — запреты в `AGENTS.md` («Данные пользователей»), каталоги и скрипты — [data.md](../docs/ops/data.md).

Ошибка `biome` или `tsc` — чинится причина: `organizeImports` — переставь импорты; `format` — переформатируй; `noUnusedVariables`/`noUnusedImports` — удали мёртвый код, а не ставь `_`; `useExhaustiveDependencies` — добавь зависимость или перепиши логику, без глушения комментарием.

## Коммит

```
<тип>(<область>): <описание по-русски>

[тело: что и почему]

Co-Authored-By: <модель> <noreply@anthropic.com>
```

| Тип | Когда |
|---|---|
| `feat` | новая функциональность |
| `fix` | исправление бага |
| `refactor` | изменение кода без смены поведения |
| `test` | только тесты |
| `docs` | только документация |
| `chore` | обслуживание, `chore(release)` — релиз |
| `wip` | передача посреди задачи при красном `check` (скил `conductor-implement`, «Остановка») |
| `conductor(plan\|checkpoint\|summary)` | отметки плана, контрольная точка, итог трека |

- Коммит — при зелёном `bun run check` (кроме `wip`); строка `Co-Authored-By` — та, что задаёт подсказка сессии агента.
- После коммита задачи — git note со сводкой (`git notes add -m "<задача, что изменено, файлы, причина>" <sha>`), затем отдельный коммит `conductor(plan)` с отметкой `[x]` и SHA ([workflow.md](../conductor/workflow.md) «Рабочий процесс задач», шаги 6–7).
- Автор — глобальная настройка git; опубликованную историю не переписывать.
- Push — только релиз ([workflow-release.md](./workflow-release.md)); промежуточные коммиты не пушатся.
