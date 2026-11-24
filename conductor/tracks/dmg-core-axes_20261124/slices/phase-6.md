# Бриф среза: dmg-core-axes / Фаза 6 — единица выноса (ARC-14…ARC-16)

Черновик — `dmg-tech-lead` (Opus, high), 2026-11-24. Работа идёт в репо пакета `~/dev/tools/dmg/dmg-core`, база `056ffd0`. Пути в брифе — от корня пакета.

Фаза делится на две части. У каждой свой цикл: red → реализация → `check` + `e2e` → коммит.
- **6a — проверяющий единиц, пока не подключён.** Классификация спецификаторов, список единиц, `UnitChecker`, `SourceScan.specifiers`, `LayerMap.axesIn`, ARC-14/15/16 в `ArchRule`, фикстура мини-монорепо с настоящей установкой. `ArchChecker`, `ArchApp`, `LayerChecker` и потребители не меняются.
- **6b — подключение и слом `ArchApp.graphEntry`.** Один `LayerMap` на два проверяющих, поле `graphEntry` в `ArchApp` и у всех его потребителей (учебное приложение, шаблон `arch-check`, тесты, e2e), документы, столбец «Проверка».

Почему режем так же, как 5a/5b: в 6a около 30 тестов и три новых класса, которые проверяются только своими тестами. 6b — слом типа одним коммитом: поле обязательное, и в том же коммите переводятся все литералы `ArchApp`. Ревью (`dmg-reviewer`) — после 6b, по diff `056ffd0..HEAD`.

## Расхождения spec и плана с кодом

1. **Сканер теряет неразрешённые спецификаторы.** `SourceScan.imports` (`src/arch/source-scan.ts:47-55`) возвращает `[]`, если `resolve` (`:84-91`) поймал исключение. Относительные спецификаторы «неразрешёнными» не бывают: `path.resolve` не проверяет, есть ли файл. Это ровно то, о чём пишут D-108 и ФР-8. При изолированном линкере необъявленный пакет не разрешается, и на текущем `imports()` ARC-14 его бы не увидела. Нужен метод, который сохраняет все спецификаторы (решение 3).
2. **D-108: «Bun поднимает пакеты в общий `node_modules`» (`docs/decisions.md:58`) неточно для Bun 1.4.** Проверено. Новый lockfile получает `configVersion: 1`, и при нём линкер для workspaces по умолчанию изолированный. Это верно, даже если lockfile появился до `workspaces`: так устроен `consumer-e2e.sh` (`bun add` до `init`). В корневом `node_modules` нет `@<scope>/*`; у каждой единицы свои ссылки, только на объявленное. Необъявленный пакет workspaces не разрешается. А вот зависимости корня (`devDependencies` корня, в каркасе там и `@acme/domain`) видны из любой единицы при обходе вверх. С `--linker hoisted` видно всё. Вывод D-108 («работает в монорепо, после выноса — нет») остаётся верным, но формулировку нужно уточнить — правка в 6b.
3. **Встроенные модули Bun ≠ встроенные модули Node.** `isBuiltin` и `builtinModules` из `node:module` в Bun дают `true` для `ws` и `undici`, а также для `bun` и `bun:*`. Это не модули Node. Решение 2, текст `rules.md` — в 6b.
4. **Bun резолвит `<pkg>/package.json` мимо `exports`.** Проверено: `@t/domain/package.json` разрешается, хотя в `exports` его нет; Node так не делает. На эту поблажку опираться нельзя (решение 4).
5. **Кэш резолвера Bun живёт весь процесс.** Проверено. Если спецификатор однажды не разрешился, файл, созданный после этого, всё равно не находится. Изменённый `exports` заново не читается. Следствие для тестов: фикстура собирается целиком до первой проверки, каждый сценарий — в своём `mkdtemp`, после проверки фикстура не меняется.
6. **`graphEntry` обязателен по D-107 (1) и D-108 (2), а фикстура `nowhere` (`src/arch/arch-checker.test.ts:22`) указывает на несуществующий `project: '/нет'`.** Если проверять файл всегда, фикстура сломается. Поэтому `graphEntry` проверяется только при непустом списке единиц (решение 9).
7. **«Помощник теста не через `/testing`» (план) — не отдельная проверка.** Это ARC-15 в тестовом коде: относительный путь за границу пакета или спецификатор мимо `exports`. Тест называется так, а механизм тот же.
8. **У `@<scope>/cli` в каркасе нет `exports`** (`src/cli/scaffold/scaffold-layout.ts:136-141`). Глубокий путь в такой пакет разрешается, и ARC-15 молчит. Без `exports` любой путь — поверхность пакета (решение 6).
9. **Точный список e2e `ArchChecker на monorepo` вырастет** (`src/cli/scaffold/project-scaffold.e2e.test.ts:488-500`):
   - `platform/domain/src/probe/escape.ts` идёт относительным путём в `runners/assembly` — добавится ARC-15;
   - `runners/cli/src/probe-runner-be.ts` импортирует `@acme/be-probe`, которого `@acme/cli` не объявляет — добавится ARC-14.

   Это ожидаемо, не регресс.
10. **Каркас `monorepo` уже соблюдает ARC-14…16.** Проверено на сгенерированном каркасе, со срезом `gen module|aggregate|uc` и без него:
    - каждая единица объявляет всё, что импортирует; `dmg-core/testing` берётся из `dependencies`;
    - относительных путей за границу пакета нет;
    - `package.json` `kernel` и домена не объявляет реализаций и раннеров;
    - замыкание `scripts/school.graph.ts` → `@acme/domain` → `school.app.ts` → `*/contract` остаётся в домене;
    - лишние объявления есть (у `kernel` — `dmg-core` и `valibot`, импортов нет), но это не нарушение;
    - домен `kernel` не объявляет и не импортирует (п. 12 «Решено без вопроса»).

## Границы

**6a, меняем:**
- новые файлы:
  - `src/arch/import-specifier.ts` и `.test.ts`;
  - `src/arch/unit-map.ts`, `.types.ts` и `.test.ts`;
  - `src/arch/unit-checker.ts`, `.types.ts` и `.test.ts`;
  - `src/arch/monorepo.fixture.ts`;
- `src/arch/source-scan.ts`: метод `specifiers`, `imports` строится поверх него; `source-scan.types.ts`: тип `SourceImport`;
- `src/arch/layer-map.ts`: метод `axesIn(dir)`;
- `src/arch/violation.ts:2-25`: `'ARC-14' | 'ARC-15' | 'ARC-16'`.

**6b, меняем:**
- `src/arch/arch-checker.ts`: `ArchApp` (`:18`), конструктор (`:38-45`), `check()` (`:68-76`);
- `src/arch/layer-checker.ts:34-42`: конструктор `(map, places)`; `layer-checker.test.ts:60` — помощник `check`;
- `src/testing/example/example.arch.ts:11-22` и `screen.arch.ts:11-15`;
- `src/cli/scaffold/project-files.ts:241-247`: шаблон `arch-check` и его JSDoc (`:229-235`);
- тесты:
  - `project-scaffold.test.ts:207-224`;
  - `project-scaffold.monorepo.test.ts:263-268`;
  - `arch-checker.test.ts:22`, `arch-report.test.ts:54,95`, `src/gen/e2e.test.ts:125` — поле `graphEntry`;
  - e2e `:435-500`;
- `scripts/consumer-e2e.sh:157,198`;
- документы 6b.

**Не трогаем:**
- логику `LayerChecker` и `LayerMap` (кроме `axesIn` и конструктора);
- `FileChecker`, `DefChecker`, `AppDefChecker`, `ProviderRuleChecker`, формат `reportArchCheck`;
- `concepts/layers.md` и `reference/layers.md` по существу — это Ф7;
- слова «платформа», «прикладной» — это Ф8;
- `tsconfig` единиц (`extends` — ручной шаг выноса, Ф7);
- шов исполнения (Р-10).

## Решения брифа

1. **Классификация спецификатора** — класс `ImportSpecifier` (`import-specifier.ts`), конструктор `(spec)`, поля `kind` и `packageName?`:

   | Спецификатор | `kind` | Пакет | ARC-14 |
   |---|---|---|---|
   | `./…`, `../…`, `.`, `..`, `/…` | `path` | — | нет; граница — ARC-15 |
   | `node:*`, `bun`, `bun:*`, встроенный по `isBuiltin` (`fs`, `fs/promises`, …) | `runtime` | — | нет |
   | `#…` | `subpath` (`imports` своего пакета) | — | нет |
   | `name`, `name/sub` | `package` | `name` | да |
   | `@s/name`, `@s/name/sub` | `package` | `@s/name` | да |

   - Собственное имя единицы — не пакет: сверка в `UnitChecker`, а не в `ImportSpecifier`, потому что классу имя единицы неизвестно. Самоссылка `@t/domain` изнутри домена разрешается (проверено).
   - `import type` и `export … from` уже ловит регулярное выражение `IMPORT` (`source-scan.ts:8-9`, `(?:type\s+)?`), отдельного учёта не нужно. `require()` не сканируется — так и сейчас.

2. **Встроенные модули — `isBuiltin` рантайма Bun**, без своего списка. Значит, `ws` и `undici` — не пакеты. Довод: `engines.bun` пакета; вынесенная единица остаётся на Bun. Строка в `rules.md` ARC-14 и в D-108 — 6b. Вариант на переигрывание — «список Node минус Bun».

3. **`SourceScan.specifiers(file): SourceImport[]`**, где `SourceImport = { spec; target: string | undefined }`; `imports()` = `specifiers` с непустой целью. Регулярное выражение одно. `LayerChecker` не меняется.

4. **«Мимо `exports`»:** пакет спецификатора — имя единицы, не своей; единица объявлена в `package.json` импортёра (в любой секции); спецификатор не разрешился → ARC-15 с подсказкой «или пакет не установлен — `bun install`».
   - Своего разбора `exports` нет. Своего поиска `node_modules/<имя>` тоже нет: без установки краснеет всё, и `tsc`, и тесты.
   - На `<pkg>/package.json` не опираемся (расхождение 4).
   - Отличие от «внешний пакет не установлен»: имя не из списка единиц → только ARC-14 по объявлению, ARC-15 никогда.
   - Необъявленная единица → только ARC-14. При изолированном линкере она не разрешается и через верный вход; после объявления следующий прогон покажет ARC-15, если вход неверный.

5. **Список единиц — `UnitMap.read(project)`:**
   - `workspaces` корневого `package.json` — массив или `{ packages }`. Глоб — `Bun.Glob('<шаблон>/package.json')` от `project`; пути с сегментом `node_modules` отбрасываются; `!шаблон` исключает.
   - Нет `package.json` или нет `workspaces` → единиц нет, ARC-14…16 молчат (`single`, `ExampleArch`, `nowhere`).
   - Из `package.json` единицы читаются `name`, `dependencies`, `peerDependencies`, `devDependencies`. `exports` не читается (решение 4).
   - Нет `name` → `Error` («`<dir>/package.json` пакета workspaces без name»).
   - Тип `Unit` (`unit-map.types.ts`): `{ dir, name, working: ReadonlySet<string>, dev: ReadonlySet<string> }`; `working` = `dependencies` ∪ `peerDependencies`.
   - Методы: `unitOf(path)` — самый глубокий каталог; `named(name)`; `units`.
   - `optionalDependencies` не учитывается (как в spec).

6. **ARC-14 и ARC-15 по файлам.** Файлы — `SourceScan.projectFiles(project)`, только лежащие внутри единицы. Файлы корня (`scripts/`) — не единица: корень не выносится, ARC-14/15 его не касаются. Тестовый код — `SourceScan.isTest(file, testing)` (`source-scan.ts:75-82`, `TEST_FILE` `:6`; D-70): `*.test|fixture|test-kit|repo.fake.ts`, каталоги `tests/`, сам `<testing>.ts`; путь от `project`. Для импорта из файла единицы U:
   - `package`, не своё имя:
     - не в `working` и не в `dev` → ARC-14 «нет в package.json»;
     - только в `dev`, а файл — рабочий код → ARC-14 «devDependencies в рабочем коде»;
     - затем — решение 4;
   - `path`: цель вне `U.dir` → ARC-15 «за границу пакета», и в рабочем, и в тестовом коде. Неважно, в другой ли единице цель или вне единиц (общая папка помощников);
   - имя единицы разрешилось (через `exports`, у пакета без `exports` — любой путь) → можно.

7. **Ось единицы — `LayerMap.axesIn(dir): ReadonlySet<LayerAxis>`:** оси мест, чей каталог лежит внутри `dir` или содержит `dir`. Например, `platform/domain` ⊃ корень домена `platform/domain/src` и модули; `backend/app` ⊃ `backend-app`.
   - Единица платформы — среди осей есть `platform`.
   - Единица реализаций или раннеров — есть `implementation` или `runner`.
   - Ось берётся по слою, не по каталогу: `kernel` в `core/kernel` — платформа; `platform/tools` без слоёв — ни то, ни другое. Слой поставщика с осью `platform` делает единицу платформенной (будущий `platform/ui`).

8. **ARC-16:**
   - (а) `package.json` единицы платформы объявляет единицу реализаций или раннеров в любой из трёх секций → ARC-16 (по объявлению).
   - (б) Замыкание `graphEntry` — обход в ширину по `SourceScan.imports`: только разрешённые цели внутри `project` без сегмента `node_modules` (как `LayerChecker.inProject`, `layer-checker.ts:203-209`), только `.ts`, без повторов. Цель с осью `implementation` (`LayerMap.placeOf(target)?.layer.axis`) → ARC-16; глубже от неё обход не идёт. Раннеры и слои поставщиков у раннеров проходятся свободно (D-108). `import type` учитывается: регулярное выражение его не отличает, и `tsc` графа без пакета реализации не соберётся (GR-02).

9. **`ArchApp.graphEntry: string`** — абсолютный путь к файлу входа графа.
   - Обязателен в обоих профилях (D-107 (1), D-108 (2)).
   - Тип `UnitPlaces = { readonly graphEntry: string }` лежит в `unit-checker.types.ts`, наружу не экспортируется (как `LayerPlaces`). `ArchApp = GraphApp & LayerPlaces & UnitPlaces`.
   - Проверяется только при непустом списке единиц, иначе `nowhere` и `single` молчат. Файл вне `project` или его нет → `Error` «`ArchApp.graphEntry` — …».
   - Значения:
     - шаблон — `graphEntry: join(root, '${appDef.graphFile}')` (`project-files.ts:59`, тот же источник, что и файл);
     - `ExampleArch` — `join(import.meta.dir, 'example.graph.ts')`;
     - `ScreenArch` — `join(import.meta.dir, 'screen', 'screen.graph.ts')`: иначе спред унаследует вход примера.

10. **Подключение (6b).** `ArchChecker` после `ProviderRuleChecker` один раз строит `LayerMap` и передаёт его в `LayerChecker(map, app)` и `UnitChecker(map, UnitMap.read(map.project), app)`. Порядок `check()`: AppDef, Def, файлы, слои, единицы, поставщики. Почему не две карты: второй `LayerMap` дважды разбирал бы слои поставщиков. Почему не геттер: зависимость видна в конструкторе. Вызов `new LayerChecker` в тестах один — помощник `layer-checker.test.ts:60`; отказы по-прежнему бросает конструктор `LayerMap` внутри помощника.

11. **Тексты нарушений** (точные строки фиксирует `dmg-test-designer`). Файл — путь от `project` через `/`, единица — её `name`:
    - `ARC-14: <файл> (<единица>) импортирует <пакет> — нет в package.json единицы: <spec>`
    - `ARC-14: <файл> (<единица>) импортирует <пакет> из devDependencies в рабочем коде: <spec>`
    - `ARC-15: <файл> (<единица>) импортирует за границу пакета относительным путём: <spec>`
    - `ARC-15: <файл> (<единица>) импортирует <единица2> мимо exports (или пакет не установлен — bun install): <spec>`
    - `ARC-16: <dir>/package.json (<единица>) объявляет <единица2> — <реализацию|раннер>`
    - `ARC-16: вход графа <graphEntry> доходит до реализации: <файл> импортирует <слой>[ <модуль>]: <spec>`

    Порядок: (а) по каталогу единицы; затем файлы по пути, внутри файла — по импортам; затем (б) в порядке обхода.

12. **Фикстура** `src/arch/monorepo.fixture.ts`, класс `Monorepo`:
    - каталог `realpathSync(mkdtemp)` (как `layer-checker.test.ts:30`): `<base>/proj` — проект, `<base>/vendor/<имя>` — внешние пакеты;
    - методы `unit(dir, manifest)`, `vendor(name, files)`, `write(path, ...specs)`, `install()`;
    - `install()` = `Bun.spawnSync([process.execPath, 'install', '--offline', '--linker', 'isolated', '--no-save'], { cwd: proj })`; код ≠ 0 → `Error` с stderr;
    - зависимости — только `workspace:*` и `file:<абсолютный путь vendor>`; пакет из реестра в фикстуре — сразу громкая ошибка (`--offline`);
    - после `install()` фикстура не меняется (расхождение 5).

13. **`consumer-e2e.sh` (6b):** `bun install --linker isolated` (`:157,198`), чтобы установка не зависела от умолчания Bun. Для `monorepo` — страж `[ -L runners/cli/node_modules/@acme/assembly ]`, иначе «e2e: monorepo — установка не изолированная». Тогда критерий «каркас `monorepo` проходит ARC-14…16 без правок» держится на настоящей изолированной установке. Проверка `bun run check` проекта там уже есть (`:210`).

14. **Роли.** Red-тесты обеих частей — `dmg-test-designer`, реализация — автор пакета; оба Opus, high.

## Фикстуры: эксперимент (Bun 1.4.4)

| Что | Итог |
|---|---|
| Мини-монорепо: 4 единицы `workspace:*` + `file:` vendor, `bun install --offline --linker isolated --no-save`, пустой `BUN_INSTALL_CACHE_DIR` | код 0, ~5 мс на установку (через `Bun.spawnSync`, с запуском процесса), lockfile не пишется |
| Зависимость из реестра (`valibot`), пустой кэш, `--offline` | `error: --offline: no cached manifest for "valibot"` — поэтому только `file:` |
| `file:` с абсолютным путём вне `project` | работает; цель разрешается в `proj/node_modules/.bun/…` — сегмент `node_modules`, слои её пропускают |
| Изолированный: из `backend/todo` (объявлен `@t/domain`) | `@t/domain`, `@t/domain/todo/contract` (шаблон `./*/contract`) — разрешаются; `@t/domain/todo/state` (мимо `exports`) — «Cannot find package '@t/domain'»; `@t/kernel` (не объявлен) — то же сообщение; `ext` (devDep домена) — не разрешается |
| `bun install` без `--linker`, новый lockfile (и lockfile, созданный до `workspaces`) | изолированный (`configVersion: 1`) |
| `--linker hoisted` | `@t/kernel` из `backend/todo` разрешается без объявления |
| Кэш резолвера | файл, созданный после неудачного разрешения, не находится; новый `exports` не читается |
| `isBuiltin` | `fs`, `fs/promises`, `node:fs`, `bun`, `bun:test`, `ws`, `undici` → `true` |

Сеть не нужна. Около 30 сценариев по своей установке каждый — меньше 1 с. Что переиспользовать из e2e каркаса:
- `sh()` (`project-scaffold.e2e.test.ts:82-93`) не нужен: установка синхронная.
- Ссылки в корневом `node_modules` (`:55-70`) для ARC-14 не годятся — это эмуляция hoisted (риск плана).
- E2e каркаса остаётся на ссылках: его зависимости `dmg-core ^0.6.4` и `valibot` из реестра офлайн не ставятся. Настоящую установку каркаса даёт `consumer-e2e.sh` (решение 13).

## Шаги

**6a:**
1. `dmg-test-designer`: «Red-тесты 6a»; запустить, убедиться, что новые тесты падают по ожидаемой причине.
2. Автор: «Границы 6a», решения 1–8, 11, 12.
3. `bun run check`, `bun run e2e`, коммит (оркестратор).

**6b:**
1. `dmg-test-designer`: «Red-тесты 6b».
2. Автор: решения 9, 10, 13; документы 6b.
3. `check`, `e2e`, коммит; `verified:` у `guides/project.md` — отдельным коммитом.

**Ревью** (`dmg-reviewer`, Opus high), diff `056ffd0..HEAD`. Проверяет:
- нет своего разбора `exports` и исключений по именам каталогов;
- ось единицы берётся только из слоёв;
- тесты ARC-14 идут на изолированной установке;
- нет утечек в Ф7 и Ф8.

## Было → станет

| Было | Станет | Часть |
|---|---|---|
| `SourceScan.imports` теряет неразрешённые (`source-scan.ts:47-55`) | + `specifiers()` с `target: undefined`; `imports()` — фильтр | 6a |
| — | `ImportSpecifier` (решение 1) | 6a |
| — | `UnitMap`, `Unit` (решение 5) | 6a |
| — | `UnitChecker`: ARC-14, ARC-15, ARC-16 (а, б) | 6a |
| `LayerMap.placeOf` (`layer-map.ts:46-48`) | + `axesIn(dir)` | 6a |
| `ArchRule` без ARC-14…16 (`violation.ts:2-25`) | + ARC-14, ARC-15, ARC-16 | 6a |
| `ArchApp = GraphApp & LayerPlaces` (`arch-checker.ts:18`) | `& UnitPlaces` (`graphEntry`) | 6b |
| `LayerChecker(index, places, providers)` строит `LayerMap` (`layer-checker.ts:34-42`) | `LayerChecker(map, places)`; `LayerMap` строит `ArchChecker` | 6b |
| `ArchChecker.check`: AppDef, Def, файлы, слои, поставщики | + единицы после слоёв | 6b |
| шаблон `arch-check`: `{ ...Graph, entry, project, layout, runners }` (`project-files.ts:241-247`) | + `graphEntry: join(root, '<graphFile>')` | 6b |
| `ExampleArch`, `ScreenArch` без входа графа | + `graphEntry` (решение 9) | 6b |
| `consumer-e2e.sh`: `bun install` (линкер по умолчанию) | `--linker isolated` + страж для `monorepo` | 6b |
| `rules.md:55-57` ARC-14…16 — `review` | `test (arch:check)` | 6b |

## Сохраняемое поведение

- Нарушения `LayerChecker` (ARC-02/04/06/07/08, TST-07, ARC-13) — те же тексты и порядок; выход `imports()` не меняется.
- `ArchChecker.of(ExampleArch|ScreenArch)` чист (`arch-checker.test.ts:81`, `screen.test.ts`, смоук `consumer-e2e.sh:66-87`): `project` примера — без `package.json`, единиц нет.
- `single`: ARC-14…16 молчат — e2e каркаса `single` и `consumer-e2e.sh` (`profile_e2e single`).
- Каркас `monorepo` чист: e2e `arch:check без нарушений` (`project-scaffold.e2e.test.ts:121-125`, `:615-619`) и `bun run check` в `consumer-e2e.sh:210` — без правок шаблонов (расхождение 10).
- `reportArchCheck` — прежний формат; `defsOf`, `todos()`.
- Тесты, закрепляющие состав и тексты:
  - `project-scaffold.test.ts:207-224` и `.monorepo.test.ts:263-268` — строки шаблона (+ ожидание `graphEntry`);
  - точный список e2e `:488-500` (+2, расхождение 9);
  - `SINGLE_FILES` и `MONOREPO_FILES` — пути не меняются;
  - `scripts/docs-check.test.ts` — ID ARC-14…16 в `rules.md` уже есть.

  Тестов, перечисляющих `ArchRule`, нет (`rg` по `*.test.ts`).

## Внешние зависимости

- Чужих Def, inbound и адаптеров нет; новых `dependsOn` нет.
- Потребители слома (ничего не правится, треки 2 и 3): u7-school `scripts/domain-arch.ts` (уже сломан Ф5), сцены `dmg-ui` `{ ...ExampleArch, … }` — `graphEntry` придёт спредом.
- Входы графа u7-school (`scripts/open-school.graph.ts:3` импортирует код раннера) и `dmg-ui` при переходе на `monorepo` получат ARC-16 (б), если цепочка «раннер → сборка → реализация» достижима. Это намерение D-108 — передать в `summary.md` как «что сломано» для треков 2 и 3.

## Red-тесты 6a

Файл — `src/arch/unit-checker.test.ts`. Фикстура — `Monorepo`:
- единицы: `platform/kernel` (`@t/kernel`); `platform/domain` (`@t/domain`, `exports` как в каркасе `scaffold-layout.ts:120-125`, зависит от `@t/kernel`); `backend/alpha` (`@t/be-alpha`: `@t/domain`, dev `ext-dev`, peer `ext-peer`); `runners/assembly` (`@t/assembly`); `runners/cli` (`@t/cli`);
- корень: `devDependencies` — `root-ext`;
- vendor: `ext-a`, `ext-dev`, `ext-peer`, `root-ext`, `@v/scoped`;
- раскладка: `platform/domain/src/{m}`, `backend/{m}/src`, `platform/kernel/src`, `runners/assembly/src`; раннер — `runners/cli/src`;
- модули: `AlphaModuleDef` → `BetaModuleDef` (`arch.fixture.ts`);
- вход графа — `scripts/app.graph.ts` → `@t/domain`;
- проверка: `new UnitChecker(new LayerMap(…), UnitMap.read(proj), places).check()`.

| Правило | Тест | Ждём |
|---|---|---|
| ARC-14 | рабочий код импортирует необъявленный внешний пакет (в том числе `export … from`, `import()`) | ARC-14 «нет в package.json» |
| ARC-14 | необъявленный пакет, который разрешается через корень (`root-ext`) — по спецификатору, не по разрешению | ARC-14 |
| ARC-14 | необъявленная единица (`@t/kernel` из `backend/alpha`; в изолированном не разрешается) | только ARC-14, без ARC-15 |
| ARC-14 | необъявленный `import type` | ARC-14 |
| ARC-14 | `devDependencies` в рабочем коде | ARC-14 «devDependencies в рабочем коде» |
| ARC-14 | `devDependencies` в тестовом коде: `.test.ts`, `.fixture.ts`, `tests/`, `testing.ts` | нет |
| ARC-14 | `peerDependencies` из рабочего кода | нет |
| ARC-14 | `@v/scoped/sub` при объявленном `@v/scoped` — нет; при необъявленном — ARC-14 с именем `@v/scoped` | пара |
| ARC-15 | рабочий код: относительный путь в другую единицу | ARC-15 «за границу пакета» |
| ARC-15 | тестовый код: относительный путь в общую папку вне единиц (`test-utils/`) — помощник теста не через `/testing` | ARC-15 |
| ARC-15 | мимо `exports`: объявлен `@t/domain`, спецификатор `@t/domain/src/alpha/alpha.state` | ARC-15 «мимо exports» |
| ARC-15 | помощник теста мимо `/testing`: тест → `@t/domain/src/alpha/alpha.fixture` — ARC-15; → `@t/domain/alpha/testing` — нет | пара |
| ARC-15 | вход из `exports`, в том числе шаблоны `./*/contract`, `./*` | нет |
| ARC-16 (а) | `package.json` домена объявляет `@t/be-alpha` (`dependencies`), `@t/cli` (`devDependencies`) | ARC-16 ×2 |
| ARC-16 (а) | единица платформы — по оси слоя: `kernel` в `core/kernel` объявляет реализацию — ARC-16; `platform/tools` без слоёв объявляет реализацию — нет; единица со слоем поставщика с осью `platform` (`LayerProvider`) объявляет раннер — ARC-16 | три случая |
| ARC-16 (б) | вход графа → `./helper` (вне слоёв и единиц) → `@t/be-alpha` | ARC-16 «доходит до реализации» |
| ARC-16 (б) | вход графа → реализация только через `import type` | ARC-16 |
| ARC-16 (б) | вход графа → слой поставщика с осью `runner` | нет (замыкание — только до реализаций) |
| ARC-16 (б) | цикл импортов в замыкании; цель в `node_modules` и вне `project` | без зацикливания, без нарушений |
| без нарушений | `node:fs`, `fs`, `fs/promises`, `bun`, `bun:test` | нет |
| без нарушений | `#imports` (поле `imports` в `package.json` единицы) | нет |
| без нарушений | собственное имя (`@t/domain` изнутри домена) | нет |
| без нарушений | объявленный `import type` | нет |
| без нарушений | файл вне единиц (`scripts/`) импортирует необъявленное и уходит относительным путём в единицу | нет ARC-14/15 |
| `single` | те же нарушения в проекте без `workspaces`; проект без `package.json` | ARC-14…16 нет |
| отказ | единица без `name`; `graphEntry` вне `project` или файла нет (при единицах) | `Error` |

Сверх таблицы:
- `import-specifier.test.ts` — таблица решения 1 (по `kind` — один тест-таблица; имя пакета у scoped и с подпутём);
- `unit-map.test.ts`: `workspaces` массивом и `{ packages }`; исключение `!`; самый глубокий каталог; `node_modules` не единица.

Счёт: около +30. Это сигнал — итог `pass` в отчёт.

## Red-тесты 6b

- e2e `ArchChecker на monorepo` (`:435-500`): `graphEntry: join(project, 'scripts/acme.graph.ts')`; точный список из шести — прежние четыре, ARC-15 `escape.ts` и ARC-14 `probe-runner-be.ts` (`@acme/be-probe` не объявлен в `@acme/cli`).
- `project-scaffold.test.ts:207-224` и `.monorepo.test.ts:263-268`: строка `graphEntry: join(root, 'scripts/<имя>.graph.ts')`.
- `arch-checker.test.ts:22`, `arch-report.test.ts:54,95`, `gen/e2e.test.ts:125`: поле `graphEntry` (компиляция, без новых случаев).
- `layer-checker.test.ts:60`: помощник через `LayerMap` (0 тестов).
- Отдельного теста проводки в `arch-checker.test` нет: её держит точный список e2e (TST-08, без дубля).

## TST-08 — судьба тестов

Удалений нет. Переписываются:
- помощник `layer-checker.test.ts:60` — новый конструктор;
- ожидания шаблона (`project-scaffold{,.monorepo}.test.ts`) — дописывается строка;
- точный список e2e `:488-500` — +2 ожидаемых нарушения;
- литералы `ArchApp` в `arch-checker.test`, `arch-report.test`, `gen/e2e.test` — поле.

Дубли вне границ: не найдены.

## Риски

- **Регулярное выражение `IMPORT`** ловит текст импорта в комментариях и строках (например, генераторы кода в проекте) — в `monorepo` это ложная ARC-14. Алиасы `tsconfig` `paths` (`@/x`) разбираются как пакеты — тоже ARC-14; выход — `#imports`. В D-108, раздел «Чего машина не проверяет», — 6b.
- **Двойной обход проекта** (`LayerChecker` + `UnitChecker`): время `arch:check` замерить в треке 3, общий кэш чтения — только при нужде.
- **Модуль не в `AppDef`:** у его `backend/<m>` нет слоя, оси нет, и ARC-16 (а) его не видит. Сейчас `gen module` сразу вписывает модуль в `AppDef`.
- **`<testing>.ts` — тестовый код (D-70):** его пакеты допустимы в `devDependencies`. Потребителю вынесенного пакета `devDependencies` владельца не ставятся. Строка в гайде `extract-module` (Ф7) — см. вопрос 1.
- **Кэш резолвера Bun в тестах** (расхождение 5) — правило фикстуры, решение 12.
- **Умолчание линкера Bun может смениться** — в фикстуре и e2e он задан явно.

## Открытые вопросы

Стратегических нет: цель, сценарии GR-01/02, связи модулей и поведение для пользователя не меняются; слом уже описан в D-107 (1) и D-108 (2). Тактические решены рекомендацией (оркестратор принял все шесть по рекомендации, 2026-11-24):

1. **`<testing>.ts` и `devDependencies`** (риск выше).
   - а — по D-70, тестовый код (рекомендую: одно определение тестового кода; строка в гайде выноса Ф7);
   - б — вход `<testing>.ts` для ARC-14 считается рабочим кодом.
2. **Встроенные модули** — `isBuiltin` Bun (рекомендую) или список Node (`ws`, `undici` станут пакетами).
3. **«Мимо `exports`» без поиска установленного пакета** (решение 4): одно сообщение с подсказкой. Переиграть — поиск `node_modules/<имя>` вверх от единицы.
4. **Корень монорепо — не единица** (решение 6). Переиграть — проверять корень как единицу с `devDependencies`.
5. **`graphEntry` обязателен, но проверяется только при единицах** (решение 9). Переиграть — ARC-16 (б) и в `single`; это правит текст D-108 и `rules.md`.
6. **Единица со слоями разных осей** — платформа, если среди её слоёв есть платформенный; цель — если есть реализация или раннер (решение 7). Переиграть — отдельное нарушение «единица на двух осях».

## Правила (ID rules.md)

ARC-14, ARC-15, ARC-16; ARC-13 (отказы `LayerMap` — без изменений); ARC-02/04/06/07/08, TST-07 (не регресс); CODE-01, CODE-02, CODE-04; TST-05, TST-06, TST-08, TST-09. Решения: D-70, D-106, D-107, D-108, D-109 (Р-10).

## Документы

`bun run docs:impact` по путям среза даёт: `concepts/layers.md`, `concepts/manifests.md`, `guides/graph-extension.md`, `guides/project.md`, `reference/testing.md`.

**6b:**
- `reference/rules.md:55-57`: «Проверка» — `test (arch:check)`; ARC-14 — «встроенные модули рантайма (`isBuiltin` Bun)».
- `decisions.md` D-108:
  - `:58` — уточнить «общий `node_modules`» (расхождение 2);
  - «Чего машина не проверяет»: `require()`, импорты в комментариях и строках, алиасы `paths`, `optionalDependencies`;
  - «Что сломано» (2): `graphEntry` и в `ExampleArch`/`ScreenArch`, шаблон `arch-check`.
- `README.md:75`, `guides/project.md:38`, `guides/app.md:35`, `guides/graph-extension.md:53`, `reference/naming.md:131-146` (`SchoolArch`): форма `ArchApp` + `graphEntry`.
- `guides/project.md`, раздел `monorepo` (`:16`): одна строка — «пакет объявляет всё, что импортирует; между пакетами — имя и `exports` (ARC-14…16)». `verified:` — отдельным коммитом.

Не затронуто:
- `concepts/layers.md`, `concepts/manifests.md`, `reference/testing.md` — сверка `verified:` и «Сценарии роста» в Ф7 (их предупреждения `docs:covers` — уже хвост Ф7);
- `llms.txt:47` (`{ ...ExampleGraph, layout, … }`) верен;
- скил и роли — Ф8.

## Критерии приёмки

**6a:**
- `bun run check` и `bun run e2e` зелёные.
- Тесты таблицы «Red-тесты 6a» есть и зелёные: у каждой строки ID в имени теста.
- Установка настоящая: в `monorepo.fixture.ts` есть `--linker`, `isolated`, `--offline`; `rg "symlinkSync" src/arch/unit-checker.test.ts src/arch/monorepo.fixture.ts` пуст.
- Не подключён:
  - `rg "UnitChecker|UnitMap" src -g '!src/arch/unit-*' -g '!src/arch/monorepo.fixture.ts'` пуст;
  - `git diff 056ffd0 -- src/arch/arch-checker.ts src/arch/layer-checker.ts src/cli src/testing` пуст.

**6b (итог фазы):**
- `check` и `e2e` зелёные: каркас `monorepo` проходит ARC-14…16 без правок на изолированной установке (страж `consumer-e2e.sh`).
- На каждое нарушение критерия 3 spec для этой фазы — именованный тест с ID:
  - необъявленная зависимость — ARC-14;
  - относительный путь за границу пакета — ARC-15;
  - мимо `exports` — ARC-15;
  - `platform/*` от реализации — ARC-16.
- В `single` нарушений ARC-14…16 нет: тест «`single` молчит», `ArchChecker.of(ExampleArch|ScreenArch)` чист, e2e `single`.
- `rg -n "graphEntry" src/cli/scaffold/project-files.ts src/testing/example/example.arch.ts src/testing/example/screen.arch.ts` — 3 файла.
- `rg -n '^\| ARC-1[456] .*\| test \(arch:check\) \|$' docs/reference/rules.md` — 3 строки.
- e2e `ArchChecker на monorepo` — точный список из шести.
- `docs:covers` без новых предупреждений у `guides/project.md` и `guides/graph-extension.md`.
- Итог `pass` и разница с 2144 — в отчёт (около +30).


## Отчёты

### 6a — `dmg-core@476092d`

**Red-тесты** (`dmg-test-designer`, Opus high): 44 теста — `import-specifier` 2, `unit-map` 7, `unit-checker` 35; фикстура `Monorepo` (`root`, `unit`, `vendor`, `write`, `file`, `install`, `dispose`; запись после `install()` — `Error`; окружение установки — только `BUN_INSTALL_CACHE_DIR`, ARC-09 запрещает `process.env` в `.fixture.ts`). Сверх таблицы: «раннеры проходятся», «относительный путь внутри своей единицы», «порядок» — каждый ловит мутацию. Отказ «единица без `name`» — в `unit-map.test` (владелец — `UnitMap`). Корень фикстуры объявляет `@t/domain`, `@t/be-alpha` в `devDependencies` — иначе вход графа их не разрешит. Тексты отказов: `ArchApp.graphEntry — файл вне ArchApp.project: <путь>`, `ArchApp.graphEntry — нет файла: <путь>`, `<dir>/package.json пакета workspaces без name`.

**Реализация** (автор, Opus high): `check` 2188/0 (+44 к 2144), `e2e` ok; критерии «не подключён» выполнены. Решения сверх брифа:
1. ARC-15 по относительному пути — `units.unitOf(target) !== unit` (ловит и уход во вложенную единицу и абсолютный `/…`); цель — `resolve(dirname, spec)` без резолвера.
2. `devDependencies` в рабочем коде + неразрешённая единица — два нарушения (ARC-14 и ARC-15); тестом не покрыто — ревью.
3. ARC-16 (а): объявления из `working ∪ dev`, имена по порядку, себя пропускает; единица на осях реализаций и раннеров — реализация.
4. ARC-16 (б): цель без расширения — `<цель>.ts`, затем `<цель>/index.ts`; `inProject` продублирован из `LayerChecker` (в 6a его не трогать) — в 6b перенести в `SourceScan`.
5. `graphEntry` проверяется в `check()`, только при единицах; каталог — «нет файла».
6. `UnitMap`: шаблоны без `./` и `/` в конце, не-строки отбрасываются, единицы по `dir`.
7. `SpecifierKind` — приватный алиас (`naming.md`: экспортируемые типы — в `*.types.ts`).
8. Файлы внешних модулей (`foreign`, D-37) `UnitChecker` не пропускает, в отличие от `LayerChecker`; бриф молчит — ревью.

### 6b — `dmg-core@f13ce53`, `verified:` `guides/project.md` — `82051a4`

**Red-тесты** (`dmg-test-designer`, Opus high): новых тестов нет (2188). Переписаны: e2e `ArchChecker на monorepo` — точный список из шести (+ARC-15 `escape.ts`, +ARC-14 `probe-runner-be.ts`); ожидание строки `graphEntry` в шаблоне `arch-check` обоих профилей; помощник `layer-checker.test` — `new LayerChecker(map, at)`; литералы `ArchApp` — поле. E2e каркаса остаётся на ссылках: ARC-14 по спецификатору и ARC-15 по пути возникают и так; «мимо `exports`» держат `unit-checker.test` и `consumer-e2e.sh`. Шапка e2e уточнена (ссылки = hoisted).

**Реализация** (автор, Opus high): `check` 2188/0, `e2e` ok; мутация стража (`--linker hoisted`) — выход 1 «e2e: monorepo — установка не изолированная». Решения сверх брифа:
1. `LayerChecker(map, Pick<LayerPlaces, 'entry' | 'testing'>)`; `inProject` — одно место, `SourceScan.inProject` (дубль 6a снят).
2. D-108 «Что сломано»: «общий `node_modules`» → «hoisted или зависимости корня»; «`single` не затронут» → «в `single` новых нарушений нет — только поле `graphEntry`».

**Отклонение:** в `consumer-e2e.sh` второй `bun install` — сразу после `gen` (иначе ARC-15 на `@acme/be-todo`: `gen` вписывает зависимость, установка шла после `arch:check`). E2e повторяет порядок гайда (`guides/project.md`: `bun install` после `gen module`). Для пользователя: в `monorepo` после `gen module` без `bun install` красный и `arch:check` (с подсказкой `bun install`).

## Ревью (`dmg-reviewer`, Opus high, diff `056ffd0..82051a4`)

Блокеров нет. Своего разбора `exports` нет, ось единицы — только из слоёв, ARC-14…16 — на изолированной установке, утечек в Ф7 нет, удалений тестов нет, дублей вне границ нет; D-108 и `rules.md` точны.

| # | Замечание | Severity | Решение |
|---|---|---|---|
| 1 | `exported` (`unit-checker.ts:166-178`): не покрыты ветки «единица только в `dev` мимо `exports`» и «объявленный внешний пакет не разрешился → без ARC-15» | major | два теста (автор) |
| 2 | `UnitChecker` не пропускает файлы внешних модулей (`foreign`, D-37) — верно, но не записано | minor | строка D-108 + тест |
| 3 | D-108: на неразрешённый спецификатор молчат все проверки слоёв, не только ARC-08; «после объявления и `bun install`» | minor | правка D-108 |
| 4 | `guides/project.md` §7: после `gen module` без `bun install` красный и `arch:check` | minor | строка ловушки |
| 5 | тест «ARC-14: объявленный import type» — без своей мутации (TST-09) | minor | удалить, строка TST-08 |
| 6 | `FixtureManifest` в файле класса (CODE-01, `naming.md`) | minor | в `*.types.ts` |
| 7 | «платформа», «единица платформы» в новых текстах `unit-checker` | minor | в инвентарь Ф8 |
| 8 | замыкание ARC-16 (б) не идёт по `.js`/`.tsx` | question | строка «Чего машина не проверяет» |
| 9 | `paths` в `tsconfig` на `src` единицы — «мимо `exports`» разрешится, ARC-15 молчит | question | там же |

**Правки** — `dmg-core@0db67fb` (автор 6b): замечания 1–6, 8, 9 закрыты; +3 теста (ветка `dev` мимо `exports` — два нарушения; объявленный внешний пакет не разрешился — без ARC-15; файл внешнего модуля, D-37 — ARC-14), −1; мутации M1–M3 роняют каждая свой тест; `check` 2190/0, `e2e` ok. Повторное ревью — закрыто, новых замечаний нет (кроме строки TST-08 ниже).

**Удалённые тесты (TST-08):**

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| `unit-checker.test` «ARC-14: объявленный import type» | объявленный пакет через `import type` не даёт нарушения | «ARC-14: необъявленный import type» (`import type` сканируется и считается) и «ARC-15: входы из exports … — можно» (объявленный `@t/domain` чист); регулярное выражение одно для `import` и `import type` — своей мутации нет (TST-09) |

**Флак вне фазы:** `scripts/covers-check.test.ts:215` «каждый путь covers находит файлы» под нагрузкой полного `bun test` иногда превышает 5 с (читает историю git); отдельно и в повторах зелёный, Ф6 его не трогала — хвост Ф9.
