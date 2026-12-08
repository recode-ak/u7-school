# Бриф среза Ф2: `dmg-core` — CLI, конфиг, текст и JSON

Трек `graph-queries_20261208` · [spec](../spec.md) (В-2, В-3, В-4, В-6, В-8, ФР-1…ФР-4) · [план](../plan.md) · [бриф Ф1](./f1-query-core.md) — реализовано, `dmg-core` HEAD `77fb576`, база Ф2 — 3185 pass.

Рабочая копия: `~/dev/tools/dmg/graph-queries/dmg-core`, ветка `graph-queries`. Черновик — `dmg-tech-lead` (Sonnet, 2026-12-08), решения оркестратора — «Решения по вопросам». Скрипты замера — scratchpad сессии (могут быть стёрты — не опора); в u7 ничего не записано.

## Границы

- Менять только `dmg-core`:
  - **новое:** `src/cli/query-command.ts` (+ `query-command.types.ts`), `src/cli/query-text.ts`, `src/cli/app-file.ts`.
  - **правка:** `src/cli/main.ts`, `src/cli/graph-command.ts`, `src/cli/docs-gen-command.ts`, `src/gen/project-config.ts`, `src/gen/project-config.types.ts`.
- Не трогать:
  - `src/graph/**` (ядро запросов Ф1; `StateDocs.BOUNDARY` и `docs-gen`-дерево заморожены);
  - `src/cli/app-loader.ts`, `src/cli/docs/code-scan.ts` — только переиспользовать;
  - `dmg-ui`, u7-school, документы пакета (Ф3).
- Тесты:
  - новые — `src/gen/project-config.test.ts` (дописать), `src/cli/{app-file,query-text,query-command,main-query}.test.ts`;
  - существующие `main-graph.test.ts`, `main-docs-gen.test.ts` — правки по «Сохраняемому поведению».

## Что есть сейчас

- **Схема конфига** — `ProjectConfig` в `src/gen/project-config.ts`, не в `cli-config.ts`.
  - Верхний уровень строгий: `SECTIONS` (`:21-29`), `ProjectConfig.known` (`:133-135`) отказывает на неизвестное поле.
  - Секции разбираются статическими методами (`docs` — `docsSection`, `:143`); поля — `readonly`, значения собираются в `ProjectSections` (`project-config.types.ts:52-60`).
  - `CliConfig` (`cli-config.ts`) — смысл по пакету (скилы, роли), к схеме не относится.
- **`graph <файл> [--out]`** — `GraphCommand.parse` (`graph-command.ts:56-80`).
  - Без файла — `GraphArgsError('graph: не указан файл приложения')` → код 2 + `USAGE`.
  - Конфиг не читается вообще; `AppLoader(root,'graph')`.
- **`docs gen <файл> [--check]`** — `DocsGenCommand.run` (`docs-gen-command.ts:35-52`).
  - Порядок: `parse` (без файла — `DocsGenArgsError`, `:156`, код 2), затем `ProjectConfig.read`, `place` (`docs.generated`), `AppLoader`.
  - Пути к коду: `new CodeScan(root).read(GenLayout.from(config,'.'))` (`:41-43`). Корень раскладки `'.'` — пути от корня проекта.
  - Сообщение `--check` содержит файл: `пересобери: dmg-core docs gen ${file}` (`:135`).
- **`main.ts`:** `project = graph ? GraphCommand : docs ? DocsCommand : undefined` (`:42-47`). Результат — `DocsResult` (`ok`, `messages`, `usage`, `out`).
  - `out` — в stdout при любом итоге; `messages` — stdout при `ok`, иначе stderr.
  - Код: `ok ? 0 : usage ? 2 : 1`; `USAGE` — на `usage` (`:48-56`).
- **Ф1 (готово):** `AppGraph(app).build()` / `.providers()`, `GraphIdResolver`, `NodeCodeResolver.of(providers, codePaths)`, `GraphQuery(graph, resolver)` с `show(node,{limit?})`, `whoCalls`, `impact`. Все результаты — простые данные (R-10).
- **Тесты CLI:**
  - `main-graph.test.ts`, `main-docs-gen.test.ts`, `main-docs.test.ts` — процессные (`Bun.spawnSync(['bun', MAIN, …])`), локальные `run` и `expectNoStack`.
  - `docs-command.test.ts` — тот же код в-процессе (`DocsCommand.run`). Образец раскладки «логика в-процессе + проводка процессом».
  - `useTempDir`, `put` — `cli.test-kit.ts`; `TODO_CODE` — `src/graph/docs/docs.test-kit.ts:46`.
- **Учебные входы:**
  - `src/testing/example/example.graph.ts` — домен без экранов;
  - `src/testing/example/screen/screen.graph.ts` — домен + экран `example-ui/tasks` (`uses`, `listens`, подъём к `example-ui`).

## Решения брифа

**Р-1. Секция `graph` в `ProjectConfig`.**
- Форма: `"graph": { "app": "<путь файла GraphApp>" }`. Тип `GraphSection = { readonly app: string }` в `project-config.types.ts`; `ProjectSections.graph?`, `ProjectConfig.graph?`; ключ `'graph'` в `SECTIONS`; метод `ProjectConfig.graphSection`.
- Строгость как у `docs`: `known(data, ['app'], 'graph.')` → `неизвестное поле «graph.out»`.
- `app` **обязателен**, если секция есть. Секцию `{}` и `"app": ""` не принимаем: пустая секция бесполезна (в отличие от `docs: {}`). Расширение секции потом — совместимо.
- Путь — от корня проекта, проверка `pathProblem` (не абсолютный, не выходит за корень, нормальная форма) плюс запрет `/` на конце. Аргумент командной строки такой проверке не подвергается (может быть абсолютным — так сейчас).
- Тексты отказов (префикс `.dmg/config.json: `):
  - `graph — объект`;
  - `graph.app — непустой путь файла приложения` (нет поля, не строка, пусто);
  - `graph.app — файл, не каталог (убери «/» в конце)`;
  - путь вне проекта / не в нормальной форме — `graph.app — ` + текст `pathProblem`;
  - неизвестное поле — `неизвестное поле «graph.out»`.
- Секция нужна только `dmg-core`; `CliConfig`, `init`-каркас не меняются (поле необязательное).

**Р-2. Выбор файла — класс `AppFile`** (`src/cli/app-file.ts`), общий для трёх мест.
- `static pick(command, argument: string | undefined, config: ProjectConfig | undefined): string`. Приоритет: аргумент → `config.graph.app` → `AppFileError`.
- Сообщение: `<command>: не указан файл приложения (аргумент или graph.app в .dmg/config.json)`. Начало (`<command>: не указан файл приложения`) сохранено — существующие тесты `toContain` остаются зелёными.
- Каждая команда превращает `AppFileError` в `usage: true` (код 2). Ошибки флагов остаются у команд (`GraphArgsError`, `DocsGenArgsError`, `QueryArgsError`).

**Р-3. Формы команд и `USAGE`.**
- Новые строки:
  - `dmg-core show <id> [<файл>] [--json]`
  - `dmg-core who-calls <id> [<файл>] [--json]`
  - `dmg-core impact <id> [<файл>] [--json]`
- Файл — **второй позиционный аргумент**, как у `graph` и `docs gen`. Первый позиционный — `id`; третий — «лишний аргумент». Флаг `--app` не вводим. Порядок флагов свободный, повтор `--json` — ошибка ввода (как повтор `--check`).
- Строки `graph` и `docs gen` меняются на `dmg-core graph [<файл>] [--out <путь>]` и `dmg-core docs gen [<файл>] [--check]`. Это правка ожиданий в двух тестах (константы `USAGE_GRAPH`, `USAGE_GEN`) — иначе справка врёт про обязательность файла.
- Остальной `USAGE` не закреплён тестами (`grep "Использование"` по `*.test.ts` — других совпадений нет).

**Р-4. Ход `QueryCommand`** (`new QueryCommand(root, name)`, `run(argv): Promise<DocsResult>`, имена — `QueryCommand.NAMES`):
1. Разбор аргументов → ошибка ввода = `usage`.
2. `ProjectConfig.read(root)` → `ProjectConfigError` = код 1, `<name>: <сообщение>`.
3. `AppFile.pick`.
4. `new AppLoader(root, name).load(file)`; `AppGraph(app)`: `build()` и `providers()`. `graph.json` не читается (В-2).
5. `CodeScan(root).read(layout)`, где layout = `GenLayout.from(config,'.')`; без конфига — `new GenLayout({ ...ProjectConfig.genDefaults }, '.')` (как `dmg-core-cli.ts:167`).
6. `GraphIdResolver.resolve(id)`.
7. `GraphQuery(graph, NodeCodeResolver.of(providers, codePaths))`.
8. Вывод: текст (`QueryText`) или `JSON.stringify(result)`.

Коды:

| Исход | Код | Поток |
|---|---|---|
| найдено | 0 | `out` — только stdout; `messages: []`, stderr пуст |
| `unknown`, `ambiguous` | 1 | `messages` → stderr, stdout пуст |
| `invalid` id, нет id, неизвестный флаг, лишний аргумент, повтор `--json`, нет файла приложения | 2 | сообщение + `USAGE` |
| `AppLoadError`, `ProjectConfigError`, `GraphError`, `DocsGenError` (форма `docs()` поставщика) | 1 | stderr, префикс `<name>:`, без стека |

- `invalid` проверяется после загрузки графа (резолвер строится от графа) — отдельной проверки до загрузки не вводим.
- `--json` на ошибках — тот же текст в stderr, JSON не печатается.
- Тексты отказа `unknown` и `ambiguous` (stderr):
```
show: нет узла «createRevew»; ближайшие:
  example/todo/createTask — UC «Создать задачу»
show: «next» неоднозначен — 16 узлов; укажи больше сегментов id или полный id:
  <10 кандидатов — id — Вид «подпись»>
  … ещё 6
```
Без ближайших — только первая строка. Число узлов — `candidates.length + more`.

**Р-5. `graph` и `docs gen` без аргумента.**
- `graph`: конфиг читается **только если аргумента нет** — с аргументом поведение прежнее (в том числе при битом конфиге). Ошибка конфига без аргумента — код 1, `graph: .dmg/config.json: …`.
- `docs gen`: порядок — флаги (код 2) → `ProjectConfig.read` → выбор файла (код 2) → `place` (код 1) → загрузка. Без аргумента и без `graph.app` по-прежнему код 2, а не код 1 из-за `docs.generated`.
- `--check` без аргумента печатает `пересобери: dmg-core docs gen` (без файла); с аргументом — прежний текст с файлом.
- `graph.json` побайтно прежний: формат и `GraphDocument` не меняются.

**Р-6. Формат текста (В-8)** — класс `QueryText` (`show(r)`, `whoCalls(r)`, `impact(r)`, `refusal(...)` → `string[]`; `static BOUNDARY`), строки без markdown.
- **Строка узла:** `<id> — <kindLabel> «<label>»` + хвост через ` · `. `parent` в тексте не печатается: у `parent` и `id` один префикс (проверено на всех 602 узлах u7, расхождений 0), хозяин виден в `id`; в `--json` он есть. Спорный пункт — «Решения оркестратору».
- **Пути (R-6 Ф1):**

| `NodeCode` | Хвост строки | Шапка (цель) |
|---|---|---|
| `searched:false`; или `searched`, причин нет и путей нет (`optional`) | ничего («не ищется») | ничего |
| путь найден (причин нет) | ` · Код: p1, p2` | `Код: p1, p2` |
| `reasons` есть, путей нет (промах) | ` · Код: не найден` | `Код: не найден — r1; r2` |
| `reasons` есть, пути есть (частично) | ` · Код: p1, p2; найдены не все` | `Код: p1; найдены не все — r1; r2` |

  Причины в строках не печатаем (по ~35 токенов на промах), только в шапке цели.
- **`show`:**
  - шапка: `Узел <id> — <Вид> «<подпись>»`, `Код: …` (по таблице), `Описание: <description>`;
  - затем секции `Исходящие связи` и `Входящие связи` (пустая секция не печатается; обе пусты — `Связей нет.`);
  - группа: `<edge.label> (<edge.kind>) — <total>` (при срезе — `— <total>, показано <n>`), строки с отступом 2;
  - срез: `  … ещё <hidden> (полный список — флаг --json)`;
  - ребро части хозяина (T1): хвост ` · из <owner.id>`; внешний конец (нет `node`): `<id> — внешняя ссылка`.
- **`who-calls`:** шапка `Кто обращается к <id> — <Вид> «<подпись>»`, `Код: …`, `Вызывающих — <total>` (ноль — `Вызывающих нет (по связям графа).`); группы как в `show`.
- **`impact`:**
  - шапка с `Код: …`;
  - `Зависят от узла — <N>` (ноль — `— нет`), под ним подзаголовки `Глубина 1`, `Глубина 2`…; строка — `<id> — <Вид> «<подпись>» · <edge.kind>` + ` · через <through>` при глубине ≥ 2; подъём к хозяину — ` · хозяин узла <through>` (без вида ребра);
  - `Узел запускает — <N>` — те же правила;
  - `Итого по видам узлов`: `  <kindLabel> — зависят N, запускает M` (нулевая часть опускается; порядок — как в `totals`, без пересортировки).
- **Последняя строка** — `QueryText.BOUNDARY`, перед ней одна пустая. Текст — D-122 дословно до «они в коде, », конец заменён на `путь — после «Код:» в строке узла.` Причина: у `StateDocs.BOUNDARY` хвост «путь — строка «Код:»», а здесь путь — хвост строки узла. `StateDocs.BOUNDARY` не меняется (тест `state-docs.order.test.ts`).
- Порядок строк и групп — как в результате Ф1 (детерминирован); `QueryText` ничего не сортирует.

**Р-7. `--json`.** `JSON.stringify(result)` одной строкой + перевод строки; результат Ф1 как есть (`show` — без `limit`), без обёртки и без границы. Граница — только в тексте (В-6). Форма результата — публичный контракт; это пойдёт в D-NN (Ф3).

**Р-8. Предел строк.** `show` в тексте — `QueryCommand.SHOW_LIMIT = 20` на группу; `--json` — без предела (R-11). `impact` и `who-calls` — **без предела** в тексте и в `--json` (T2).
- Обоснование: смысл `impact` — полнота (spec §1). На графе u7 с имитацией разметки Ф4 (`measure3.ts`): p50 = 4 строки, p90 = 8, p95 = 14, p99 = 49, максимум — 102. Свыше 20 строк — 18 узлов из 602, свыше 60 — 5 (агрегаты `stream/stream`, `stream/student`, `user/user`, ошибка `STREAM_NOT_FOUND`).
- Цена хаба: 102 строки ≈ 11,7 тыс. знаков (≈ 3,6k токенов по оценке знаков/3,2; для кириллицы реально выше), против 65–95k токенов замера T2. Дешёвый рычаг не нужен.
- Сжатие уже заложено в формат: подзаголовки глубины (вместо `[d]` в строке) и `через` только с глубины 2.
- Предел или `--depth` — только если разбор тропинок (В-10) покажет, что агенты читают лишнее.

**Р-9. Время** — см. «Замер»: свыше ~2 с нет, кэш и индекс рёбер не нужны.

## Замер времени (критерий Ф2)

Граф u7 (602 узла, 1020 рёбер) собран на лету из `scripts/open-school.graph.ts` кодом ветки (`AppGraph`, `CodeScan`, `GraphQuery`). Приложение u7 грузит поставщиков `dmg-ui` 0.23.0 / `dmg-core` 0.16.2 из его `node_modules` — они совместимы с портом. Пометки Ф4 в скрипте имитированы обёрткой над `kinds()` (`measure2.ts`, переменная `MARK`) — по таблице Ф1; результат совпал с брифом Ф1 (`stream/stream` — 102 строки, `createReview` — 5 «зависят» и 2 «запускает»). Запись u7 — только в scratchpad.

| Что | Время |
|---|---|
| загрузка файла приложения (import + поставщики) | 160–190 мс |
| `AppGraph.build()` | 44–55 мс |
| `CodeScan` (≈1400 `.ts`, раскладка u7 со слоями) | 8 мс |
| `GraphIdResolver` | < 1 мс |
| `impact stream/stream` (102+0 строк) | 7–11 мс |
| `impact createReview`, `show`, `who-calls` | < 1 мс |
| `impact` на **всех** 602 узлах подряд | 132 мс; максимум на узел — 3 мс |
| процесс целиком (скрипт: bun + import + граф + скан + запрос) | 0,26–0,28 с |
| учебное приложение (`screen.graph.ts`), тот же скрипт | 0,10 с |
| для сравнения `bun main.ts graph … --out <scratchpad>` на u7 | 0,31–0,52 с |
| для сравнения `docs gen --check` на u7 | 0,87–0,93 с (251 файл) |

- **Вывод:** запрос ≈ 0,3 с, запас к порогу ~2 с — в 5–6 раз. Скан файлов — 8 мс, не съедает выигрыш. Обход зовёт `Graph.incoming/outgoing` на узел (O(E)): максимум 3 мс — индекс не нужен. Мера не принимается; в `summary` трека — «не потребовалась».
- **Побочная проверка:** `docs gen --check` веткой на u7 даёт «расхождений нет (251)» — рефакторинг Ф1 не изменил дерево состояния u7.
- **Замер после реализации (в приёмку Ф2):** из каталога u7, только чтение — `time bun ~/dev/tools/dmg/graph-queries/dmg-core/src/cli/main.ts impact stream/stream scripts/open-school.graph.ts > /dev/null` (3 прогона) и то же для `createReview`. До Ф4 строки UI не появятся (нет пометок `dmg-ui` 0.23.0); время сопоставимо. После Ф5 — `time bunx dmg-core impact stream/stream` без пути. `bun run graph` в u7 не запускать (пишет файл).

## Образцы вывода (учебное приложение `screen.graph.ts`; файлы кода есть у `createTask` и агрегата `task`)

`dmg-core show createTask`
```
Узел example/todo/createTask — UC «Создать задачу»
Код: src/platform/domain/todo/task/uc/create-task.uc.ts, src/backend/todo/task/uc/create-task.uc.ts
Описание: Добавляет открытую задачу в список вызывающего.

Исходящие связи
Проверяет правило (checks) — 1
  example/todo/task/withinOpenLimit — Доменное правило «Открытых задач меньше предела»
Публикует (emits) — 1
  example/todo/task/created — Событие «Задача создана»
Отказывает ошибкой (failsWith) — 1
  example/todo/task/TASK_TOO_MANY_OPEN — Ошибка «Слишком много открытых задач»
Работает с агрегатом (touches) — 1
  example/todo/task — Агрегат «Задача» · Код: src/platform/domain/todo/task/task.ar.ts

Входящие связи
Вызывает UC (uses) — 1
  example-ui/tasks — Экран «Мои задачи»

Карта графа: что есть и кто с кем связан. Логики внутри узлов (ветвления, порядок проверок), значений (сроки, лимиты), текстов интерфейса, вызовов вне графа (скрипты) и тестов здесь нет — они в коде, путь — после «Код:» в строке узла.
```

`dmg-core show example/todo/task` (фрагмент; в тексте срез на группу 20, здесь для образца 3)
```
Входящие связи
Работает с агрегатом (touches) — 10, показано 3
  example/todo/archiveDoneTasks — Задание «Архивировать выполненные задачи» · Код: не найден
  example/todo/assignTask — UC «Назначить задачу» · Код: не найден
  example/todo/completeTask — UC «Выполнить задачу» · Код: не найден
  … ещё 7 (полный список — флаг --json)
```

`dmg-core who-calls example/users/getUser` (промах — отличается от «не ищется»)
```
Кто обращается к example/users/getUser — UC «Пользователь»
Код: не найден — нет `*.uc.ts` для «getUser» под src/platform/domain/users; нет `*.uc.ts` для «getUser» под src/backend/users
Вызывающих — 1

Вызывает UC (calls) — 1
  example/todo/assignTask — UC «Назначить задачу» · Код: не найден

<граница>
```

`dmg-core impact createTask`
```
Затронуто изменением example/todo/createTask — UC «Создать задачу»
Код: src/platform/domain/todo/task/uc/create-task.uc.ts, src/backend/todo/task/uc/create-task.uc.ts

Зависят от узла — 2
Глубина 1
  example-ui/tasks — Экран «Мои задачи» · uses
Глубина 2
  example-ui — Приложение UI «Приложение UI» · хозяин узла example-ui/tasks

Узел запускает — 1
Глубина 1
  example/todo/task/created — Событие «Задача создана» · emits

Итого по видам узлов
  Событие — запускает 1
  Экран — зависят 1
  Приложение UI — зависят 1

<граница>
```
(`impact example/users/user/removed` — глубина 2: `… · emits · через example/todo/releaseRemovedUserTasks`; у экрана `example-ui/tasks` в «запускает» через `listens` нет — дедуп Ф1.)

## Шаги

**`dmg-test-designer`** (красные тесты; красные из-за отсутствующих `app-file`, `query-command`, `query-text` и неизвестного поля `graph` у `ProjectConfig`; заглушек не писать). Один уровень на поведение:

| Поведение | Уровень |
|---|---|
| схема секции | `ProjectConfig` |
| выбор файла (аргумент → конфиг → отказ) | `AppFile` |
| формат текста, границы, пометки путей | `QueryText` |
| ввод, коды, `--json`, граф на лету, пути из раскладки | `QueryCommand` (в-процессе) |
| коды выхода, потоки, `USAGE` | `main-query.test.ts` (процесс) |
| проводка «без аргумента» у `graph`, `docs gen` | `main-graph`, `main-docs-gen` |
| разрешение `id`, запросы, пути | Ф1 — не повторять |

1. **`src/gen/project-config.test.ts`** (дописать, образец — `describe('parse: docs')`, `:494`):
   - в `'пустой объект'` (`:95`) добавить `config.graph` → `undefined`;
   - `describe('parse: graph')`:
     - форма `{graph:{app:'scripts/x.graph.ts'}}` разобрана как есть;
     - отказы по таблице: `graph: 1` и массив; `{}`; `app` — пусто, число; абсолютный, `../x`, `./x.ts`, `a//b`; `dir/` на конце; неизвестное `graph.out` — тексты Р-1;
     - секция читается из файла вместе с прочими (образец `:528`).
2. **`src/cli/app-file.test.ts`:**
   - аргумент побеждает `graph.app`;
   - конфиг без аргумента;
   - конфига нет и аргумента нет — `AppFileError` с префиксом команды (`show`, `graph`, `docs gen`) и словами `graph.app`;
   - конфиг без секции `graph` — тот же отказ.
3. **`src/cli/query-text.test.ts`** (в-процессе, без диска):
   - тексты строит `GraphQuery` на `screen.graph` + `CodePaths.of(layout, TODO_CODE…)`; для owner, внешнего конца, части хозяина — `queryGraph()` из `src/graph/query/query.fixture.ts` (импортировать, не копировать);
   - **три полных текста** `toBe` — образцы выше: `show createTask`, `who-calls getUser`, `impact createTask`;
   - `show` с `limit` — заголовок группы «показано», строка «… ещё N»;
   - пути: `searched:false` (событие) — без «Код:»; промах — `Код: не найден` в строке и причины только в шапке; частичный путь; `optional` без путей — как «не ищется»;
   - `owner` → `из <owner.id>`; внешний конец; подъём → `хозяин узла`; `через` только с глубины 2;
   - пустые группы (`Зависят от узла — нет`, `Вызывающих нет`, `Связей нет.`);
   - последняя строка — `QueryText.BOUNDARY`, перед ней пустая; начинается с `Карта графа: что есть и кто с кем связан`.
4. **`src/cli/query-command.test.ts`** (в-процессе, `new QueryCommand(root, name).run(argv)`; образец — `docs-command.test.ts`):
   - **0:** найден по полному `id` и по хвосту (`createTask`); stdout, `messages` пуст.
   - **1:**
     - неизвестный `id` — ближайшие в `messages`;
     - неоднозначный — 10 кандидатов и «ещё M» (фикстура с общим хвостом `next`; сборка через entry-файл с `contribute`, как `writeEntry` в `main-docs-gen.test.ts`);
     - нет файла — префикс `show:`;
     - битый конфиг (`graph.out`) — префикс команды, без стека;
     - `GraphError` — один тест (образец `main-graph.test.ts` «GraphError»).
   - **2 (`usage`):** нет `id`; `invalid` `id` (пробел внутри, `//`); неизвестный флаг; лишний третий аргумент; повтор `--json`; ни аргумента, ни `graph.app` (сообщение содержит `graph.app`).
   - **Граф на лету:** в проекте лежит мусорный `.dmg/graph.json` (не JSON) — команда успешна; два entry-файла с разным составом дают разный ответ.
   - **Файл:** `graph.app` в конфиге без аргумента; конфиг указывает на несуществующий файл, аргумент перекрывает.
   - **`--json`:**
     - `JSON.parse(out)` равен `GraphQuery(...).show/whoCalls/impact` (для всех трёх команд);
     - `show --json` на группе > 20 — `hidden: 0`, а текст — срез до 20;
     - в `--json` нет «Карта графа»;
     - единственная строка stdout.
   - **Срез 20 в тексте:** entry-файл с провайдером, который даёт > 20 рёбер `uses` в один UC (цикл внутри исходника entry-файла, образец `writeEntry`); проверить «… ещё N» и что `impact` тех же рёбер печатает все строки.
   - **Пути:**
     - файлы `TODO_CODE` в проекте (`put`) → `Код:` с обоими путями у UC, у события строки без «Код:»;
     - без файлов → `Код: не найден` у UC;
     - конфиг `gen.domain/backend` с нестандартной раскладкой и файлами там — пути найдены (проводка `GenLayout.from(config,'.')`);
     - без `.dmg/config.json` — раскладка по умолчанию.
   - **Детерминизм:** два прогона дают одинаковые stdout для текста и `--json`.
   - Не повторять `AppLoader` «экспорт не той формы» (`main-graph.test.ts`) — один отказ «нет файла».
5. **`src/cli/main-query.test.ts`** (процесс; 5–6 тестов проводки `main.ts`):
   - `show/who-calls/impact <id> <EXAMPLE>` — код 0, stderr пуст, stdout оканчивается строкой границы;
   - неизвестный `id` — код 1, stderr с «нет узла», stdout пуст;
   - `--json` — одна строка, парсится;
   - неизвестный флаг — код 2, в stderr три новые строки `USAGE` (`dmg-core show <id> [<файл>] [--json]` и аналогичные);
   - без аргумента файла при `graph.app` в конфиге — код 0.
6. **`main-graph.test.ts`:**
   - константа `USAGE_GRAPH` → `dmg-core graph [<файл>] [--out <путь>]` (правка ожидания — контракт Р-3);
   - `graph.app` без аргумента → файл побайтно равен выводу с аргументом (один тест);
   - конфиг с `graph.app` на несуществующий файл: без аргумента — код 1, путь назван; с аргументом — успех (проверяет «аргумент перекрывает» и ленивое чтение конфига);
   - битый конфиг без аргумента — код 1, `graph: .dmg/config.json: …`.
7. **`main-docs-gen.test.ts`:**
   - константа `USAGE_GEN` → `dmg-core docs gen [<файл>] [--check]`;
   - без аргумента при `graph.app` — то же дерево, что с аргументом;
   - конфиг на несуществующий файл + аргумент — успех;
   - `--check` без аргумента — последняя строка `…; пересобери: dmg-core docs gen` без файла.
8. Красное: `bun test src/cli src/gen/project-config.test.ts` — падают только новые и две константы. Число тестов — сигнал: ожидается ≈ +45; рост объяснён новыми командами и секцией.

**Автор** (по порядку):
1. `ProjectConfig`: `graph` в `SECTIONS`, `graphSection`, поля и типы.
2. `AppFile`, `AppFileError`.
3. `QueryText`.
4. `QueryCommand` + `query-command.types.ts` (`QueryName`, `QueryArgs`).
5. `GraphCommand`, `DocsGenCommand` — файл необязателен, `AppFile`, порядок Р-5.
6. `main.ts` — ветка и `USAGE`.
7. `bun run check`; `grep -rn "invokes\|leadsTo\|catches\|reads" src/cli/query* src/cli/app-file*` пуст.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/gen/project-config.ts:21-29,133-145` | 7 секций, `known(data, SECTIONS,'')` | + `'graph'`, `graphSection` по Р-1, поле `ProjectConfig.graph?` |
| `src/gen/project-config.types.ts:52-60` | `ProjectSections` без `graph` | + `GraphSection`, `ProjectSections.graph?` |
| `src/cli/app-file.ts` (+ `.test.ts`) | нет | `AppFile.pick`, `AppFileError` |
| `src/cli/graph-command.ts:56-80` | файл обязателен, конфиг не читается | `file?` → при отсутствии конфиг + `AppFile` → usage-код 2 |
| `src/cli/docs-gen-command.ts:35-52,135,140-160` | `parse` требует файл до чтения конфига | файл необязателен; порядок Р-5; сообщение `--check` без файла |
| `src/cli/query-command.ts`, `query-command.types.ts` | нет | Р-4 |
| `src/cli/query-text.ts` | нет | Р-6, `BOUNDARY` |
| `src/cli/main.ts:6,16-24,42-47` | `USAGE` без запросов; ветка `graph`/`docs` | комментарий; 3 строки команд, `[<файл>]` у `graph` и `docs gen`; ветка `QueryCommand.NAMES.includes(command)` |
| `main-graph.test.ts:9`, `main-docs-gen.test.ts:22` | константы справки | правка по Р-3 |

## Сохраняемое поведение

- `graph <файл>` и `docs gen <файл>` с аргументом — как прежде; `.dmg/graph.json` побайтно прежний; дерево `docs gen` прежнее (проверено на u7: `--check` — «расхождений нет (251)»).
- Тесты `main-graph.test.ts`, `main-docs-gen.test.ts`, `main-docs.test.ts`, `docs-command.test.ts`, `state-docs.*`, `code-paths.*`, `app-loader.test.ts` зелёные. Меняются только две константы справки (Р-3).
- Отказы «нет файла», «экспорт не той формы», `GraphError`, `DocsGenError` — прежние тексты с префиксами `graph:` и `docs gen:`; для запросов префикс — имя команды.
- Без аргумента и без `graph.app` код 2 и `USAGE` у `graph` и `docs gen` остаются.
- Тесты, закрепляющие состав и ключи конфига: `project-config.test.ts:112` (`extra`) — зелёный; `cli-config.test.ts`, `scaffold/project-scaffold*.test.ts` не затронуты (секция необязательна).
- Другие тесты со справкой не найдены: проверен `grep "Использование"` и `USAGE`.
- Удалённых тестов нет; пересечение: проводка «без аргумента» проверяется по одному тесту на команду, правило выбора — один раз в `AppFile`.
- Прежний `dmg-core` читает `.dmg/config.json` с секцией `graph` как «неизвестное поле» и падает — известная несовместимость (В-3, D-NN в Ф3).

## Внешние зависимости

- Ф1-API: `AppGraph.build()/providers()`, `GraphIdResolver`, `GraphQuery`, `NodeCodeResolver.of`, результаты `ShowResult`/`WhoCallsResult`/`ImpactResult`; `AppLoader`, `CodeScan`, `GenLayout`, `ProjectConfig`.
- Чужие модули, `dmg-ui`, новые npm-зависимости — нет. Новых связей и контрактов вне `dmg-core` нет.

## Решения по вопросам

Стратегических нет. Тактика — оркестратор, 2026-12-08, по рекомендациям черновика (переиграть дёшево, до релиза Ф3):

1. Файл приложения у запросов — второй позиционный аргумент (Р-3), флага `--app` нет.
2. `graph.app` обязателен, если секция есть (Р-1).
3. `parent` в тексте не печатается: хозяин — префикс `id` (602 из 602 узлов u7), в `--json` поле есть. ФР-2 этим выполнен; если тропинки покажут, что агенты ищут подпись хозяина, — добавить в `who-calls`.
4. Граница — только в тексте, в `--json` нет.
5. Отказы `unknown` и `ambiguous` — stderr, код 1.
6. Предела `impact` нет (Р-8; закрывает T2 брифа Ф1).
7. `docs gen --check` без файла — `пересобери: dmg-core docs gen`.
8. Состав (`children`) в `show` модуля и агрегата — не в треке (В-7: `show` — рёбра); сигнал — тропинки (В-10). Хвост приёмки — `discussion.md` `dmg-core`.
9. `arch-check` (D-97) на `graph.app` — хвост приёмки, `discussion.md` `dmg-core`.

Разбиение тестов: логика — в-процессе (`query-command.test.ts`), проводка — 5–6 процессных (`main-query.test.ts`); план «`main-*.test.ts`» этим выполнен. Ориентир «≈ +45 тестов» — потолок, не цель: по TST-08/TST-09 один тест на поведение, перечни — таблицей в одном тесте.

## Правила (ID `rules.md` пакета)

CODE-01 (типы в `*.types.ts`, имена по `naming.md`), CODE-02 (`private`, без `public`), CODE-03 (без `any`, `as`, `!`; `undefined` вместо `null`), CODE-04 (JSDoc ≤ 6 строк, `D-NN` в первом предложении — D-92, D-96, D-121; нового `D-NN` до Ф3 нет), TST-05, TST-06, TST-07, TST-08, TST-09. Классы с зоной ответственности, свободных функций нет; существующая практика командных классов с `private static` — сохранить.

## Документы (только перечень — Ф3, `documentarian`)

`bun run docs:impact src/cli/main.ts src/cli/query-command.ts src/cli/query-text.ts src/cli/app-file.ts src/gen/project-config.ts src/cli/graph-command.ts src/cli/docs-gen-command.ts` вернул: `docs/guides/provider-extension.md`, `docs/reference/docs-format.md`, `docs/reference/gen.md`, `docs/reference/graph.md`, `docs/reference/state.md`.

| Документ | Что |
|---|---|
| `reference/graph.md` § 7 (`dmg-core graph`) | необязательный `<файл>`, `graph.app`; лист о запросах и оглавление; `covers:` новых `src/cli/query-*.ts`, `app-file.ts`, `src/graph/query/**` (иначе `docs:covers --strict` в Ф3 не пройдёт) |
| `reference/docs-format.md` § 7 | перечень секций конфига: `graph` |
| `reference/state.md` (`docs gen`, `:19`) | необязательный `<файл>`, источник — `graph.app` |
| `reference/gen.md` | проверить: секция `graph` рядом с `gen.appDef` (манифест без поставщиков — другое) |
| `guides/provider-extension.md` | проверить упоминания входа графа |
| `decisions.md` | новый `D-NN` — запросы, поле вида связи, секция конфига, несовместимость с прежним `dmg-core`; JSON как публичный контракт |
| `agents/common.md` | строка маршрута (В-9) |
| Что куда писать (`docs/writing-docs.md:53`) | формат графа и команда `graph` → `reference/graph.md`; секция `gen` → `reference/gen.md`; контракт или компромисс → `decisions.md` |

## Критерии приёмки

1. `bun run check` `dmg-core` зелёный; новые тесты были красными до реализации; в `check` включены `docs:covers` (не строгий) и `docs:jsdoc`.
2. Секция `graph`: принимается `{app}`; отказ на неизвестное поле, пустую секцию, путь вне проекта, `/` на конце — `project-config.test.ts` (уровень схемы; в CLI не дублируется).
3. `show`/`who-calls`/`impact <id>` без файла в аргументе работают при `graph.app` в конфиге (код 0); аргумент перекрывает конфиг; нет файла ни там, ни там — код 2 и `USAGE`.
4. Коды 0/1/2 и потоки — `main-query.test.ts` (процесс); логика — `query-command.test.ts`.
5. Текст: границы, пометки пути («не ищется» ≠ «промах»), образцы выше — `query-text.test.ts`; последняя строка — граница; в `--json` границы нет.
6. `.dmg/graph.json` и дерево `docs gen` — побайтно прежние; существующие тесты зелёные (кроме двух констант справки).
7. Время: записано в итоге Ф2 (замер выше, ≈0,3 с; повторить командой из раздела «Замер» после реализации).
8. `grep -rn "invokes\|leadsTo\|catches\|reads" src/cli/query* src/cli/app-file*` пуст.

---


## Отчёт `dmg-tech-lead` (Sonnet, high; 53 вызова, ≈197k, 9,5 мин)

- Замер на u7 — кодом ветки, пометки Ф4 имитированы обёрткой `kinds()`; совпало с брифом Ф1 (`stream/stream` — 102, `createReview` — 5 + 2). Скрипты — scratchpad (`measure2.ts`, `measure3.ts`). `docs gen --check` веткой на u7 — «расхождений нет (251)».
- Сомнения: п. 3 (`parent`) — решён выше; `show` без состава — п. 8.
- Навигация: схема конфига — `src/gen/project-config.ts`, а не `cli-config.ts` (там смысл по пакету); бриф Ф1 не влез в одно чтение.

## Отчёт `dmg-test-designer` (Sonnet; 23 вызова, ≈118k, 4,5 мин)

- Новое: `src/cli/{app-file,query-text,query-command,main-query}.test.ts` (3 + 14 + 17 + 5); дописаны `project-config.test.ts` (+3, таблица отказов Р-1 в одном тесте), `main-graph.test.ts` (+3), `main-docs-gen.test.ts` (+3); правка ожиданий — только `USAGE_GRAPH`, `USAGE_GEN` и `config.graph` в «пустой объект». Всего ≈ +48.
- Красный прогон: 779 pass / 21 fail, 4 файла не грузятся (нет `app-file`, `query-text`, `query-command`); 14 — «неизвестное поле «graph»»; 8 — константы справки и новая проводка `graph`/`docs gen`. `tsc` — только ошибки ненаписанного кода. Проверено оркестратором.
- Расхождение образца: порядок «Итого по видам» — по `totals` Ф1 (`kind`), образец выше поправлен.
- Допущения для автора (оркестратор принял): `QueryText` — экземпляр, `show/whoCalls/impact` → `string[]` с пустой строкой и `BOUNDARY` в конце, `BOUNDARY` статический; `QueryCommand.NAMES` = `['show','who-calls','impact']`, `QueryName` — из `query-command.types.ts`; пустые случаи — «Вызывающих нет (по связям графа).», «Зависят от узла — нет» и «Узел запускает — нет» (обе строки), «Связей нет.»; цели `graph.app` в тестах — внутри проекта (абсолютный путь схема отвергает).
- TST-08: удалений нет.

## Отчёт автора (`general-purpose`, Opus; 28 + 2 вызова, ≈137k, 10 мин)

- Новое: `src/cli/{app-file,query-text,query-command,query-command.types}.ts`; правка: `src/gen/project-config{,.types}.ts`, `src/cli/{graph-command,docs-gen-command,main}.ts`. `check` — 3234 pass (база 3185, +49), `tsc` и biome чисты; `grep` имён `dmg-ui` — пусто.
- Замер (u7, только чтение, до Ф4): `impact stream/stream` — 260 мс ×3 (43 строки без пометок `dmg-ui`), `impact createReview` — 240–250 мс; учебное `show createTask` — 50–70 мс. Мера (кэш, индекс) не нужна.
- Правка теста: `query-command.test.ts:123,128` — ввод `createRevew` → `createTsk`: порог Левенштейна Ф1 (≤ 3 для 11 знаков) не даёт ближайших на учебном графе; образец брифа был из u7.
- Отклонения (оркестратор принял): `unknown` без ближайших — одна строка `show: нет узла «x»`; хвост «Код:» — последним в строке узла; пустое `description` и пустые `totals` не печатаются; `invalid` id — `usage` с текстом резолвера.
- biome `noStaticOnlyClass` на `AppFile` → решение оркестратора: экземпляр `new AppFile(command).pick(argument, config)` (в пакете нет static-only классов, конфиг biome не трогаем).
- Для Ф3: JSDoc новых классов ссылается на D-92 — заменить на новый D-NN; `QueryText.BOUNDARY` ≠ `StateDocs.BOUNDARY` хвостом; `graph` с аргументом конфиг не читает, запросы и `docs gen` читают всегда (битый конфиг — код 1); `--json` — публичный контракт; сообщение «не указан файл приложения (аргумент или graph.app в .dmg/config.json)»; прежний `dmg-core` на секции `graph` падает.

## Отчёт ревьюера (`dmg-reviewer`, Sonnet, high; 17 вызовов, ≈94k, 2 мин)

`error` — нет. Сохраняемое поведение, коды и потоки, `--json`, детерминизм, секция `graph`, CODE-01…03, `grep` — без замечаний. Дубль вне границ — нет.

| ID | файл:строка | суть | severity | решение оркестратора |
|---|---|---|---|---|
| TST-05 | `main-docs-gen.test.ts:535-551` | порядок Р-5 (файл до `place`) не закреплён: `project()` всегда задаёт `docs.generated` | major | тест «нет файла, нет `graph.app`, нет `docs.generated` → 2» |
| TST-05 | `query-command.ts:77` | ветка `DocsGenError` (код 1) без теста | question | строка в тесте «сбои загрузки» |
| TST-09 | `query-command.test.ts:89` | «NAMES — три команды» — тавтология | minor | удалить |
| TST-08 | `query-text.test.ts:147-162` | «граница» — дубль полных текстов | minor | удалить |
| TST-08 | `query-text.test.ts:216-223` | событие без «Код:» — дубль :84 и таблицы хвостов | minor | удалить |
| TST-09 | `query-command.test.ts:214-216` | фрагмент `'show: '` не отличает причину | minor | содержательные фрагменты |
| CODE-04 | `project-config.test.ts:723` | имя теста ссылается на пункт брифа | minor | «тексты отказов» |
| CODE-03 | `app-file.test.ts:17` | `as Error` | minor | `instanceof Error` |
| CODE-04 | `app-file.ts:7`, `query-command.ts:21`, `query-text.ts:19` | D-92 не про этот код | question | D-96 (файл приложения, загрузчик), D-122 (граница); в Ф3 — новый D-NN |

## Круг правок автора (Opus; 4 вызова, ≈10k, 1 мин)

Пункты 1–7 сделаны: тест порядка Р-5 (`docs gen` без файла и без конфига → 2), ветка `DocsGenError` в «сбоях загрузки», содержательные фрагменты ошибок ввода, имена и `instanceof`, JSDoc D-96/D-122 (и у `ProjectConfig.graphSection`). Удалены 3 теста среза до коммита (в историю не попали): «NAMES — три команды», «граница», «событие без «Код:»» — покрыты полными текстами и `main-query.test.ts`. `check` — 3232 pass. Коммит `dmg-core` `f8d4576`.
