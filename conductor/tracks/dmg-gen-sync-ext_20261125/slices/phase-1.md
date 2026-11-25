# Бриф среза: dmg-core / Ф1 — `.dmg/` и читалка конфига

Репо `~/dev/tools/dmg/dmg-core`, HEAD `038fe42` (база `v0.8.1`). Ссылки `файл:строка` — на HEAD. Черновик — `dmg-tech-lead` (Opus, high), 2026-11-25; решения оркестратора — в «Решениях брифа» (рекомендации A приняты).

## Границы

**Код и тесты:**

| Файл | Что в нём | Вид |
|---|---|---|
| `src/gen/project-config.ts`, `.types.ts`, `.test.ts` | новые | код/тест |
| `src/gen/layout.ts` | `:6`, `:84` — JSDoc; `:67` `configFile`, `:86` чтение, `:163` префикс ошибки | код |
| `src/gen/layout.test.ts` | `:82–106`, `:116–142`, `:160–167`, `:211–226`, `:284–287`, `:346`, `:356` | тест |
| `src/gen/index.ts` | экспорты `dmg-core/gen` | код |
| `src/gen/cli.ts:33` | JSDoc | текст |
| `src/gen/cli.test.ts:50` | заголовок теста | тест |
| `src/gen/kinds/app-wiring.ts:177,191` | подсказки пользователю | код (текст) |
| `src/gen/kinds/app-wiring.test.ts:131,144` | утверждения подсказок | тест |
| `src/cli/cli-config.ts` | `:29` `file`; `:11`, `:24` JSDoc | код |
| `src/cli/dmg-core-cli.ts` | `:54`, `:163`, `:176–187`; `:172` JSDoc | код |
| `src/cli/dmg-core-cli.test.ts` | `:101,125,135,143,147,188,209,219,243–258,268–369` | тест |
| `src/cli/delivery.ts:65` | сообщение «исключи роль/скил в dmg-core.json» | код (текст) |
| `src/cli/graph-command.ts` | `:56` путь по умолчанию; `:19` JSDoc | код |
| `src/cli/main-graph.test.ts` | `:52–97,115,127,137,161,172,204` | тест |
| `src/cli/main.test.ts:100,105,109` | | тест |
| `src/cli/scaffold/project-files.ts` | `:47` `.gitignore`, `:52` путь, `:232`, `:269` текст; `:23` JSDoc; `:241–250` шаблон `arch-check.ts` | код |
| `src/cli/scaffold/init-args.ts:41`, `scaffold-layout.ts:17`, `project-scaffold.types.ts:18,78` | JSDoc | текст |
| `src/cli/scaffold/project-init.test.ts:106–107,120–124` | | тест |
| `src/cli/scaffold/project-scaffold.test.ts:30,161–162,191–211` | | тест |
| `src/cli/scaffold/project-scaffold.monorepo.test.ts:29,245–260,302` | | тест |
| `scripts/consumer-check.ts:18` | `REQUIRED` | код |
| `scripts/consumer-check.test.ts:58` | | тест |
| `scripts/consumer-e2e.sh:233–253` | `graph.json` в `graph_e2e` | код (e2e) |

К списку плана добавлены `delivery.ts`, `app-wiring.ts(.test)`, `gen/cli.ts(.test)`, `project-scaffold.types.ts`, `consumer-e2e.sh` — только текст и путь (оркестратор: принято). `src/cli/main.ts` и `project-scaffold.e2e.test.ts:450` правок не требуют.

**Не трогать:** `Delivery`, `PackageSource`, `Marker` по существу (Ф2); виды `gen` и `runGen` (Ф3); `src/arch/**` — `ArchApp` уже принимает `layers` (`src/arch/layer-checker.types.ts:20`) и проверяет их (`src/arch/layer-map.ts:191–212`, `:344–356`). Документы — Ф4.

**Документы для Ф4, перечнем:**
- `dmg-core.json`: `README.md` (3), `agents/README.md` (2), `skills/dmg-architecture/SKILL.md` (1), `docs/concepts/layers.md` (1), `docs/reference/layers.md` (1), `docs/guides/project.md` (4), `docs/reference/naming.md` (3), `docs/guides/index.md` (1); `docs/decisions.md` (3) — история, остаётся.
- `graph.json`: `README.md`, `llms.txt`, `docs/index.md`, `docs/concepts/manifests.md`, `docs/reference/manifests.md`, `docs/reference/graph.md` (2), `docs/guides/project.md` (2), `docs/guides/extract-module.md`, `docs/guides/graph-extension.md`.
- `project-config.ts` — в `covers:` (`docs/guides/project.md`, `docs/reference/naming.md` §5); строка о конфиге в «Что куда» `docs/index.md`; `docs:impact` по срезу: `docs/concepts/reading-a-module.md`, `docs/guides/app.md`, `docs/guides/project.md`, `docs/reference/graph.md`.

## Решения брифа

1. **Класс чтения — `ProjectConfig`**, `src/gen/project-config.ts`, типы — `project-config.types.ts`, экспорт из `dmg-core/gen` (`cli` импортирует `gen`, не наоборот; потребители уже берут `GenLayout` из `dmg-core/gen`). Шапка `src/gen/index.ts:1` — «конфиг и раскладка проекта».

   Публичный API:
   ```ts
   class ProjectConfigError extends Error {}            // сообщение — пользователю
   class ProjectConfig {
     static readonly dir = '.dmg';
     static readonly file = '.dmg/config.json';
     static readonly graphFile = '.dmg/graph.json';
     static readonly legacyFile = 'dmg-core.json';
     static readonly genDefaults: GenLayoutSettings;     // перенос из GenLayout.defaults
     static read(root: string): Promise<ProjectConfig | undefined>; // нет файла — undefined; legacy — ошибка
     static parse(json: unknown): ProjectConfig;          // форма; ProjectConfigError с полем
     readonly providers: readonly string[];               // нет — []
     readonly layers: Readonly<Record<string, LayerPlace>>; // нет — {}
     readonly gen: GenLayoutSettings;                     // нет — по умолчанию
     readonly skills?: { names?: readonly string[]; dirs?: readonly string[] };
     readonly roles?: { names?: readonly string[]; targets?: readonly RoleTarget[] };
     readonly instructions?: string | null;               // null — не вставлять
     layout(root: string): GenLayout;                     // gen + layers
   }
   type LayerPlace = { readonly dir: string; readonly package?: string }; // Р-12
   ```
   `RoleTarget` переезжает в `project-config.types.ts`; `dmg-core/cli` реэкспортирует.

2. **Где какая проверка.** `ProjectConfig` — форма всех секций, строго на каждом уровне: сюда переходят проверки формы из `CliConfig.parse` (`cli-config.ts:48–91`, `:97–136`) и разбор `gen` из `GenLayout.settingsFrom` (`layout.ts:37–51`, `:98–160`); тексты прежние, меняется префикс файла. `CliConfig` — смысл по пакету (значения по умолчанию, есть ли скил/роль в пакете; в Ф2 — объединение поставщиков). Сигнатура — `CliConfig.parse(config: ProjectConfig): CliSettings`, `defaults()` прежний. Строже становится только `GenLayout.read` (сейчас читает лишь `gen`, `layout.ts:89`). Конфиг u7-school проходит — тест-регрессия.

3. **Без цикла `layout ↔ project-config`.** Разбор `gen` и значения по умолчанию — в `project-config.ts`; `layout.ts` импортирует `ProjectConfig` в одну сторону. `GenLayout.read(root)` = `(await ProjectConfig.read(root))?.layout(root) ?? new GenLayout(ProjectConfig.genDefaults, root)`. `GenLayout.defaults`, `defaultKernel`, `defaultAssembly` остаются (`scaffold-layout.ts:43–50`, `cli-config.ts:42`); `defaults` — ссылка на `ProjectConfig.genDefaults`. **`GenLayout.settingsFrom` удаляется** (вариант A), его тесты переезжают в `project-config.test.ts` — перенос, не копия (TST-08).

4. **`GenLayout` и слои.** Конструктор `(settings, root, layers = {})`; метод `layerDirs(): Record<string, string[]>` — абсолютные пути, `{m}` сохраняется — значение `ArchApp.layers` (ФР-4); `ArchApp` конфиг не читает. Места по модулю (`layerDir`, `layerPackage`) — Ф3. `describe()` не меняется.

5. **Форма `layers` (Р-12).** Объект; запись — только ключи `dir`, `package` (иначе «неизвестное поле «layers.<имя>.<ключ>»»); `dir`, `package` — непустые строки; при `package` `dir` оканчивается на `/src` (как `gen.package`, `layout.ts:149`); `{m}` в `package` — только при `{m}` в `dir`. Имена слоёв и `{m}` против `perModule` проверяет `arch` (`layer-map.ts:87`, `:191–212`, `:350–352`).

6. **Форма `providers`.** Массив непустых строк без повторов; `dmg-core` в списке — отказ. В Ф1 только разбирается (`sync`, `gen` — Ф2, Ф3).

7. **Старое имя (Р-11, Р-13).** `ProjectConfig.read` первым делом проверяет `dmg-core.json`: есть — `ProjectConfigError` «`dmg-core.json переименован в .dmg/config.json — перенеси файл`», даже если новый тоже есть. Сообщение — из констант, литерал только в `legacyFile`. Битый JSON → `.dmg/config.json: <сообщение>` (обёртка из `dmg-core-cli.ts:180–186` переезжает в `read`).

8. **`ProjectConfigError`.** `DmgCoreCli` превращает её в сообщение (как сейчас в `settings()`), остальное — дефект. Её же бросает `CliConfig` («нет скила/роли»). Без префикса «Ошибка:» (`dmg-core-cli.test.ts:258–263`).

9. **Константы пути — только в `ProjectConfig`.** `CliConfig.file` и `GenLayout.configFile` удаляются (вариант A; u7-school их не использует); места (`dmg-core-cli.ts:54,163,176`, `project-files.ts:52`, `delivery.ts:65`, `app-wiring.ts:177,191`) берут `ProjectConfig.file`.

10. **`DmgCoreCli`: одно чтение на команду.** `settings(root)` = `ProjectConfig.read` + `CliConfig.parse`. `gen`: legacy → отказ (не тихий откат к раскладке по умолчанию); нет файла → `defaults()`, как раньше (`dmg-core-cli.ts:126–127`). `sync`, `check`: нет файла → «нет .dmg/config.json — запусти dmg-core init». `GenLayout` для `gen` — `config.layout(root)`.

11. **`init` без `--profile`.** `ProjectConfig.read` до любой записи; legacy → `{ok:false}`, ничего не записано, `.dmg/` нет. Нет файла → `mkdir(.dmg, {recursive:true})` и `defaults()` в `.dmg/config.json` (JSON прежний, без `providers` и `layers`). Есть → только `sync`.

12. **`init --profile`.** Та же проверка legacy в `DmgCoreCli.init` до `ProjectInit`. Каркас пишет `.dmg/config.json` (`applyPlan` создаёт каталог, `apply.ts:163`); существующий — коллизия. `.gitignore` каркаса: `node_modules/\ndata/\n.dmg/graph.json\n`. Шаблон `arch-check.ts` (`project-files.ts:241–250`): `layers: layout.layerDirs(),`, JSDoc — «из `.dmg/config.json`». Скрипт `graph` (`:127`) прежний, JSDoc входа графа (`:269`) — `.dmg/graph.json`.

13. **`graph`.** По умолчанию `out = ProjectConfig.graphFile` (каталог создаётся, `graph-command.ts:113`); `--out` и USAGE прежние. Конфиг `graph` не читает — legacy-отказа нет, как у `oplog`: «любая команда» Р-13 = «любая команда, читающая конфиг» (оркестратор: принято, тактика; `sync --check` и `arch:check` в гейте проекта откажут).

## Шаги

- **`dmg-test-designer`** (Sonnet, high): red-тесты по списку ниже и правка утверждений прежних тестов; запуск — красные по существу.
- **Автор** (Opus): `ProjectConfig` и типы → перенос разбора `gen` → `GenLayout.read`, `layerDirs` → `CliConfig.parse(config)` → `DmgCoreCli` (`init`, `settings`) → `graph-command`, `project-files`, тексты → `consumer-check`, `consumer-e2e.sh`. Затем `bun run check` и `bun run e2e`.
- **`dmg-reviewer`** (Opus).

### Red-тесты

`src/gen/project-config.test.ts` (новый):
1. Нет файлов → `undefined`.
2. `.dmg/config.json` с `providers`, `layers` (`{m}`, `package`), `gen` → значения как есть, шаблоны не раскрыты.
3. Есть `dmg-core.json` → отказ с обоими путями; оба файла → тот же отказ.
4. Неизвестное поле верхнего уровня → `.dmg/config.json: неизвестное поле «extra»`.
5. `providers`: не массив строк, повтор, `dmg-core` → отказ с полем.
6. `layers`: не объект; лишний ключ («layers.ui.root»); `dir` не строка; `package` без `/src` у `dir`; `{m}` в `package` без `{m}` в `dir` → отказ.
7. Битый JSON → префикс `.dmg/config.json:`.
8. Конфиг формы u7-school (`skills.dirs`, `roles.targets` neutral, `instructions`, семь ключей `gen`) разбирается.
9. Перенесённые тесты секции `gen` из `layout.test.ts:74–106`, `:154–167`, `:207–226`, `:281–287` — с новым префиксом.

`src/gen/layout.test.ts`: `read` из `.dmg/config.json` (переписать `:116–142`); `read` при `dmg-core.json` → отказ; `layerDirs()` абсолютные, `{m}` сохранён, без `layers` → `{}`; `:346`, `:356` — новый префикс.

`src/cli/dmg-core-cli.test.ts`: `init` пишет `.dmg/config.json` (объект `:101–109` прежний); `init` при legacy → не ok, legacy не тронут, `.dmg/` нет; `sync`, `check`, `gen` при legacy → отказ с новым путём, `gen` ничего не пишет; «нет .dmg/config.json — запусти dmg-core init» (`:143–149`); `providers: []` и `layers` → `sync` ok; префиксы `:243–254`, `:363–369`; текст `:209`.

`src/cli/main.test.ts`: `--dry-run` → «Будет создан: .dmg/config.json»; тест коллизии `:104–111` — на два: коллизия `.dmg/config.json` и legacy `dmg-core.json` → код 1, каталог как до запуска.

`src/cli/main-graph.test.ts`: по умолчанию `.dmg/graph.json` (`:52`, `:81`); при отказах `.dmg/graph.json` нет (`:97–204`).

`src/cli/scaffold/project-init.test.ts`: коллизия на `.dmg/config.json` (`:105–125`).

`project-scaffold(.monorepo).test.ts`: список файлов — `.dmg/config.json`; `.gitignore` с `.dmg/graph.json`; разбор через `ProjectConfig.parse` и `CliConfig.parse`; `arch-check.ts` содержит `layers: layout.layerDirs()`.

`scripts/consumer-check.test.ts:58` — `REQUIRED[0]` = `.dmg/config.json`; `app-wiring.test.ts:131,144` — новый путь в подсказке; `cli.test.ts:50` — заголовок.

**TST-08.** Утверждения меняются только путём и префиксом. Удаление со смыслом одно: «коллизия `dmg-core.json`» (`project-init.test.ts:105–125`, `main.test.ts:104–111`) — защищал «каркас не затирает конфиг» → покрыто коллизией `.dmg/config.json`, старый файл закрывает legacy-отказ `DmgCoreCli`. Тесты `settingsFrom` — перенос.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `gen/layout.ts` | читает `dmg-core.json`, берёт `gen` (`:85–95`); разбирает `gen` (`:98–160`); `configFile` (`:67`) | `read` через `ProjectConfig`; хранит `layers`; `layerDirs()`; без `settingsFrom`, `configFile` |
| `gen/project-config.ts` | — | `ProjectConfig`, `ProjectConfigError`: файл, legacy, форма секций, константы `.dmg/` |
| `gen/index.ts` | `GenLayout`, `GenLayoutSettings`, `ModulePackage` | + `ProjectConfig`, `ProjectConfigError`, `LayerPlace` |
| `cli/cli-config.ts` | форма и смысл, `parse(json)`, `file` | смысл по пакету, `parse(config: ProjectConfig)` |
| `cli/dmg-core-cli.ts` | `settings()` читает файл (`:173–188`); `init` пишет в корень (`:54–58`) | `ProjectConfig.read`; `init` — legacy-отказ, `mkdir .dmg` |
| `cli/graph-command.ts` | `out = 'graph.json'` (`:56`) | `ProjectConfig.graphFile` |
| `cli/delivery.ts:65`, `gen/kinds/app-wiring.ts:177,191` | литерал `dmg-core.json` | `ProjectConfig.file` |
| `scaffold/project-files.ts` | `CliConfig.file`, `.gitignore` с `graph.json`, `arch-check` без `layers` | `ProjectConfig.file`, `.dmg/graph.json`, `layers: layout.layerDirs()` |
| `scripts/consumer-check.ts` | `REQUIRED` с `dmg-core.json` | `.dmg/config.json` |
| `scripts/consumer-e2e.sh` | `graph.json` | `.dmg/graph.json` |

## Сохраняемое поведение

- Проект без `providers` и `layers` — как до трека, кроме пути: те же значения по умолчанию, JSON `init`, первая строка `gen`, тексты ошибок полей (меняется префикс).
- `gen` без конфига — раскладка по умолчанию; `sync`, `check` без конфига — отказ с подсказкой `init`.
- `init` не перезаписывает конфиг (`dmg-core-cli.test.ts:117–139`); каркас без перезаписи.
- `graph --out`, коды выхода, USAGE (`main.ts:13–18`) — прежние.
- Закрепляют состав: `REQUIRED` (`consumer-check.test.ts:57–66`), списки файлов каркаса, порядок ключей `gen` (`project-scaffold.test.ts:203`, `.monorepo.test.ts:259`).

## Внешние потребители

u7-school: `scripts/domain-arch.ts:33` (`GenLayout.read`), `scripts/gen-e2e.e2e.ts:24`, `scripts/agents-sync.ts:14` (`Marker`, `Role` — не затронуты). `CliConfig` u7-school не использует.

## Правила

`CODE-01` (файл = класс, типы в `*.types.ts`), `CODE-02`, `CODE-03`, `CODE-04` (JSDoc до 6 строк; `docs:jsdoc`); `TST-04`, `TST-05`, `TST-06`, `TST-08`, `TST-09`; `ARC-13`. Решения пакета: D-106, D-107, D-96, D-59.

## Критерии приёмки

- `bun run check` и `bun run e2e` зелёные; тестов = база (2239) + новые; переносы числа не меняют.
- Проект с `dmg-core.json`: `init` (с `--profile` и без), `sync`, `sync --check`, `gen`, `GenLayout.read` — отказ с текстом про `.dmg/config.json`, ничего не записано.
- `init` и каркас пишут `.dmg/config.json`; `graph` без `--out` — `.dmg/graph.json`.
- `rg "dmg-core\.json" src scripts` — только `ProjectConfig.legacyFile`, JSDoc о переименовании и тесты отказа.
- Нет цикла импортов `layout.ts ↔ project-config.ts`.

## Риски

- Цикл импортов (TDZ static-полей) — п. 3.
- `gen` откатывается к умолчаниям при legacy — п. 10, тест.
- Строже `GenLayout.read`: `arch:check` потребителя падает на ошибке в `skills`/`roles` — у u7-school конфиг валиден, регрессия есть.
- u7-school на `v0.9.0` без переноса конфига — красный гейт; перенос с подъёмом (Ф8).
- `.dmg/graph.json` под `biome check` каркаса (`vcs.enabled: false`) — как и прежний `graph.json`.

---

## Отчёт `dmg-test-designer` (Sonnet, high)

- Новый `src/gen/project-config.test.ts` (49 тестов, из них 8 перенесены из `layout.test.ts`); правлены `layout`, `gen/cli`, `app-wiring`, `dmg-core-cli`, `main`, `main-graph`, `project-init`, `project-scaffold(.monorepo)`, `consumer-check`. Новых ≈55, переписанных ≈40 (путь/префикс), удалённых — 8 тестов `settingsFrom` (перенос).
- Red (оркестратор проверил): `bun test src/gen src/cli scripts/consumer-check.test.ts` — 386 pass / 34 fail, четыре файла — «Cannot find module project-config».
- TST-08:

  | Что | Защищал | Где покрыто |
  |---|---|---|
  | `layout.test.ts`: 8 тестов `settingsFrom` | форма и ошибки `gen` | перенос в `project-config.test.ts`, «parse: gen», префикс `.dmg/config.json:` |
  | `layout.test.ts`: 3 теста `read` (`:116–144`) | чтение `gen` и ошибка старого ключа | переписаны на `.dmg/config.json`; + legacy-отказ, строгость `read` |
  | `main.test.ts:104–111`, `project-init.test.ts:105–125` (коллизия `dmg-core.json`) | каркас не затирает конфиг | коллизия `.dmg/config.json`; legacy-отказ `DmgCoreCli.init` до `ProjectInit` |
  | тесты формы `skills`/`roles` через `CliConfig` | форма секций | `ProjectConfig`; в CLI — `format`, `common`, `extra`, «нет скила/роли» |

- Замечания: тест `init --profile` при legacy на старом коде падает на `peerDependencies … @valibot/to-json-schema` (доходит до каркаса) — позеленеет при legacy-проверке до `ProjectInit`. Тексты ошибок `providers`, `layers.<имя>.dir/package` — `toStartWith` префикса, формулировка за автором. Шаблон `arch-check.ts`: проверяются `layout: layout.dirs(),` и `layers: layout.layerDirs(),` — обе строки. `consumer-e2e.sh` — автору. Дубль вне границ — нет.

## Решение оркестратора после реализации

Автор: при `ProjectConfig.layout()` цикл `layout ↔ project-config` неизбежен. Решение — метода нет, раскладку строит `GenLayout.from(config, root)`; тест `from` перенесён в `layout.test.ts`.

## Отчёт автора (Opus)

`project-config(.types).ts` — `ProjectConfig`, `ProjectConfigError`, `RoleTarget`, `LayerPlace`, секции; `layout.ts` — `from`, `read` через `ProjectConfig`, `layerDirs()`, `defaults` → `ProjectConfig.genDefaults` (копия при передаче); `CliConfig.parse(config)`; `DmgCoreCli.load()` (был `settings()`), legacy-отказ до записи в `init`/`init --profile`/`gen`/`sync`/`check`; `graph` → `.dmg/graph.json`; каркас; `consumer-check`, `consumer-e2e.sh`. Тексты отказов `providers`, `layers.<имя>.*` — свои (префиксные тесты).

## Отчёт ревьюера (Opus)

| ID | файл:строка | суть | severity |
|---|---|---|---|
| TST-08 | `dmg-core-cli.test.ts:293` | `format`, `common` формы — только через CLI; `extra` — дубль | warn → закрыто (перенос) |
| TST-08 | `dmg-core-cli.test.ts:403` | три правила `gen` у вызывающего | warn → закрыто (один сквозной) |
| TST-08 | `layout.test.ts:105, :121` | два теста проброса отказа | warn → закрыто (один) |
| TST-08 | `project-config.test.ts:102` | дубль `parse` | warn → удалён |
| TST-09 | `project-config.test.ts:41` | константы — тавтология | warn → удалён |
| TST-09 | `layout.test.ts:138` | `toBe` ссылок — деталь реализации | warn → удалён |
| CODE-04 | `project-config.ts:17, :27`, `layout.ts:50` | комментарии пересказывают код | info → закрыто |
| CODE-01 | `dmg-core-cli.ts:186` | `settings()` возвращает `Loaded` | info → `load()` |
| — | `layout.ts:66`, `dmg-core-cli.ts:145` | общий изменяемый `genDefaults` | info → копия |
| — | scaffold-тесты `:205`, `:261` | поглощённое утверждение | info → удалено |

Подтверждено: сохраняемое поведение, legacy-отказ во всех читающих командах, цикла нет, конфиг u7-school разбирается, перенос `settingsFrom` — не копия. Дубль вне границ — нет.

**Итог Ф1:** `dmg-core` `42a899b`; `check` 2288 / 0 / 182 (база 2239 + 49), `e2e: ok`.
