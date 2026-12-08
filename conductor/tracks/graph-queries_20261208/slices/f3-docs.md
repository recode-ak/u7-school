# Бриф Ф3: `dmg-core` — документы и релиз 0.17.0

Трек `graph-queries_20261208` · [spec](../spec.md) · [план](../plan.md) · режим «По образцу», бриф — оркестратор.

Рабочая копия: `~/dev/tools/dmg/graph-queries/dmg-core`, ветка `graph-queries`, база Ф3 — `f8d4576` (`check` 3232 pass). Диапазон кода трека — `37b4565..f8d4576` (`v0.16.2` → Ф2).

## Границы

- Править: `docs/**`, `llms.txt` (если меняется вход), `agents/common.md`, JSDoc (только комментарии) в `src/cli/{app-file,query-command,query-text,graph-command}.ts`, `src/gen/project-config.ts`, `src/graph/query/**` — замена ссылок на решение.
- Не трогать: код и тесты (кроме JSDoc выше), `package.json` (версию ставит оркестратор), u7-school, `dmg-ui`, `.agents-core` проекта.
- Не коммитить — коммитит оркестратор.

## Вводные (факты кода — проверять по коду, не по брифу)

Ф1 (подробно — [f1-query-core.md](./f1-query-core.md) «Сигнатуры», «Документы», отчёт автора):
- порт видов графа: поле вида связи `impact` (`calls` — входит в `who-calls`, `depends`, `launches`, `launchedBy`; нет поля — связь не обходится) и вида узла `partOfParent`; `kind-conflict` — в том числе по пометкам; пометки в `graph.json` не пишутся (формат 1 прежний);
- запросы: `GraphQuery` (`show`, `whoCalls`, `impact`), `GraphIdResolver` (полный `id`, хвост, неоднозначный, неизвестный с ближайшими); экспорт — `dmg-core/graph`;
- пути к коду: `DocsDeclarations`, `NodeCodeResolver` (`searched`/`reasons`: «не ищется» ≠ «промах»); новая сигнатура `DocsLayout(graph, declarations, catalogs)`, `DocsLayout.code` удалён, `NodeCode` — в `node-code-resolver.types.ts`.

Ф2 ([f2-cli.md](./f2-cli.md) «Решения брифа», «Документы», отчёт автора):
- `.dmg/config.json`, секция `graph.app` — `app` обязателен в секции, путь от корня проекта; отказ на неизвестное поле, пустую секцию, путь вне проекта;
- `dmg-core graph [<файл>]`, `docs gen [<файл>]` — файл из `graph.app`, если аргумента нет; `graph` с аргументом конфиг не читает, запросы и `docs gen` читают всегда (битый конфиг — код 1);
- `dmg-core show|who-calls|impact <id> [<файл>] [--json]`; коды 0 / 1 / 2 (`USAGE`);
- `--json` — результат Ф1 как есть, публичный контракт, без строки границы; текст — последняя строка — граница `QueryText.BOUNDARY` (отличается от `StateDocs.BOUNDARY` хвостом);
- прежний `dmg-core` на конфиге с секцией `graph` падает (неизвестное поле) — несовместимость.

## Шаги

1. **Решение D-123** в `docs/decisions.md` (серия `D-NN` с D-102 — `dmg-core`, `process/numbering.md` u7-school; D-123 свободен) — сверху над D-122, по образцу D-121/D-122: запросы к графу (`show`, `who-calls`, `impact`) как уточнение D-96/D-121; поле вида связи `impact` и вида узла `partOfParent` (ядро нейтрально к `dmg-ui`, D-100); секция конфига `graph.app`; `--json` — публичный контракт; что сломано — прежний `dmg-core` на секции `graph`.
2. **JSDoc:** ссылки на D-96 (`AppFile`, `QueryCommand`, `ProjectConfig.graphSection`) и D-122 (`QueryText`, его `BOUNDARY`) → D-123; в `src/graph/query/**` — проверить, на что ссылаются, при необходимости → D-123. CODE-04: JSDoc ≤ 6 строк, `D-NN` в первом предложении.
3. **Документы** (что куда — `docs/writing-docs.md`; формат — `docs/reference/docs-format.md`):
   - лист `reference` о запросах (CLI, вывод текста и `--json`, разрешение `id`, смысл `impact`/`who-calls`/`show`, предел `show`) — новый или раздел `reference/graph.md`, на твой выбор по `writing-docs.md`; `covers:` должен охватить `src/graph/query/**`, `src/cli/query-*.ts`, `src/cli/app-file.ts`; вход — `docs/reference/index.md` и `docs/index.md`;
   - `reference/graph.md`: поля `impact`, `partOfParent`, колонка пометок у видов ребра ядра, `kind-conflict`; § команды `graph` — необязательный `<файл>`, `graph.app`;
   - `reference/state.md`: `DocsDeclarations`, `NodeCodeResolver`, «не ищется» и «промах»; `docs gen [<файл>]`;
   - `reference/docs-format.md` § 7 — секция `graph` в перечне секций конфига;
   - `guides/graph-extension.md` — разметка своих видов (образец `src/testing/example/screen/screen-kinds.ts`);
   - проверить: `reference/gen.md`, `guides/provider-extension.md`, `reference/testing.md`, `concepts/manifests.md` — правка не нужна → `verified: <sha HEAD>` во front-matter;
   - `agents/common.md` — строка маршрута рядом с абзацем «Состояние — карта» (стр. 25): «что затронет изменение, кто вызывает» — `dmg-core impact`/`who-calls <id>` до чтения страниц состояния (В-9 spec).
4. **Проверка:** `bun run check` и `bun run docs:covers --strict` — без предупреждений (сейчас 11 warn).

## Критерии приёмки

- `docs:covers --strict` — 0 warn; `check` зелёный.
- Каждый факт — одно место; норма — в `reference`, обоснование — в `decisions.md`.
- `grep -rn "D-96\|D-122" src/cli/{app-file,query-command,query-text}.ts src/graph/query` — только там, где ссылка по делу (не о запросах).
- Строка маршрута в `agents/common.md`.

## Отчёт

Список правленых файлов (что в каждом), решения по выбору места листа, сомнения; числа `check` и `docs:covers --strict`.

---

## Отчёт автора (`general-purpose` в роли `documentarian`, Sonnet; 40 вызовов, ≈136k, 4,5 мин)

- D-123 в `decisions.md` над D-122 (смысл запросов, пометки `impact`/`partOfParent`, `graph.app`, `--json` — контракт, коды, «Цена», «Отвергнуто», «Что сломано»).
- JSDoc → D-123: `AppFile`, `QueryCommand`, `ProjectConfig.graphSection`, `QueryText` и `BOUNDARY`; `src/graph/query/**` (было D-92, 7 файлов); `GraphCommand` — `(D-96, D-123)`. `kind-registry.types.ts` (`GraphEdgeImpact`, был D-92) — вне списка брифа, поправил оркестратор.
- Новый лист `reference/graph-query.md` (88 строк; `graph.md` уже 154 при бюджете 150 — отдельный лист), вход — `reference/index.md`; `docs/index.md` — оглавление разделов, не трогался.
- `graph.md` (пометки, `kind-conflict`, нет пометок в `graph.json`, § 7 `graph [<файл>]`), `state.md` (`docs gen [<файл>]`, `DocsDeclarations`, `NodeCodeResolver`, «не ищется» ≠ «промах»), `docs-format.md` § 7 (секция `graph`), `graph-extension.md` (разметка своих видов, образец `SCREEN_KINDS`), `agents/common.md` (строка маршрута в «Где искать» + абзац «Состояние — карта»).
- `verified: f8d4576` — `manifests.md`, `provider-extension.md`, `testing.md`, `gen.md` (без правки по существу) и правленые листы.
- `check` 3232 pass; `docs:covers --strict` 0 warn (было 11) — проверено оркестратором.

## Сверка `documentarian` (Sonnet; 19 вызовов, ≈81k, 1,5 мин)

`error` и `major` — нет. Коды, `--json`, предел `show`, разрешение `id`, виды `impact`, «не ищется» ≠ «промах», `graph.app`, пометки ядра, «один факт — одно место», `verified` четырёх листов без правки — сходятся с кодом.

| файл | суть | severity | решение оркестратора |
|---|---|---|---|
| `decisions.md` D-123 | «без предела не читается» путает | minor | переписано |
| `decisions.md` | «Версия 0.17.0» при `0.16.2` | minor | версия поднята релизом |
| `guides/graph-extension.md:39` | пропущена запятая | minor | поправлено |
| `reference/graph-query.md:80` | неполный перечень полей `--json` (`description`, `node`, `owner`) | minor | дописано |
| `reference/graph-query.md:60` | нет случая «найдены не все» | minor | дописано |
| `reference/graph-query.md` `covers:` | нет `kind-registry.types.ts` | minor | добавлено |
| `graph-command.ts` | две `D-NN` в шапке | minor | отклонено: CODE-04 — «юнит на нескольких решениях перечисляет их там же» |

Правки — оркестратор (мелкие, без автора). Гейт релиза: `docs:covers --strict` поймал `docs/process.md` (`covers: agents/**`) после правки `agents/common.md` — таблицы маршрута в нём нет, `verified: fe7b77e`. `check` 3232 pass, `e2e` ok, `docs:covers --strict` чист. Коммиты `dmg-core`: `fe7b77e` (документы), `3cad240` (релиз, тег `v0.17.0` локально).
