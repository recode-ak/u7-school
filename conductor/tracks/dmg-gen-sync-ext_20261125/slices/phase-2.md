# Бриф среза: dmg-core / Ф2 — `sync` от поставщиков

Репо `~/dev/tools/dmg/dmg-core`, HEAD `42a899b` (Ф1 сделана; `check` 2288 / 0 / 182). Ссылки `файл:строка` — на HEAD. Черновик — `dmg-tech-lead` (Opus, high), 2026-11-25. Spec: Р-2, Р-3, Р-5, Р-6, Р-7, Р-14, Р-15, ФР-3, ФР-6.

## Границы

**Код:**

| Файл | Что в нём | Правка |
|---|---|---|
| `src/cli/marker.ts` | метка `dmg-core@<версия>` (`:6–7`, `:12–14`, `:17–24`) | имя пакета в метке, разбор любой метки |
| `src/cli/package-source.ts` | поставка одного пакета: `load` (`:34–69`), `common` (`:58–60`), `scan` без допуска пустого каталога (`:85–96`) | `name`, фабрика поставщика, пустые каталоги |
| `src/cli/provider-package.ts` | — | новый: поиск корня поставщика от корня проекта, `ProviderError` |
| `src/cli/package-set.ts` | — | новый: объединение пакетов, владельцы, конфликты |
| `src/cli/delivery.ts` | доставка одного пакета: ctor `:39–45`, `describe` `:95–102`, `build` `:104–133`, `staleCopies` `:136–168` | по объединению, метка по владельцу |
| `src/cli/cli-config.ts` | `defaults` `:25–35`, `parse` `:38–57` по одному пакету | по объединению |
| `src/cli/dmg-core-cli.ts` | ctor `:42–45`, `prepare` `:172–183`, `load` `:186–194`, `configError` `:208–211` | загрузка поставщиков, `ProviderError` → сообщение |
| `src/cli/scaffold/project-files.ts:58` | `new CliConfig(this.pkg)` | `new CliConfig(new PackageSet(this.pkg))` |
| `src/cli/index.ts` | экспорты `dmg-core/cli` | + `PackageSet` |
| `src/testing/example-provider/` | — | новый: фикстура-поставщик (п. 9 решений) |

**Тесты:** `src/cli/marker.test.ts`, `src/cli/package-source.test.ts`, `src/cli/provider-package.test.ts` (новый), `src/cli/package-set.test.ts` (новый), `src/cli/dmg-core-cli.test.ts`, `src/cli/dmg-core-cli.providers.test.ts` (новый), `src/cli/scaffold/project-scaffold.test.ts:193`, `src/cli/scaffold/project-scaffold.monorepo.test.ts:247`.

К списку плана добавлены `provider-package.ts`, `package-set.ts`, `scaffold/project-files.ts:58` и два теста каркаса (одна строка сборки, утверждения прежние), каталог фикстуры. **`src/cli/main.ts` правок не требует:** `DmgCoreCli` строится из поставки `dmg-core` (`main.ts:41–43`), поставщики зависят от конфига и грузятся внутри команды; USAGE прежний.

**Не трогать:** `role.ts` (`render` уже принимает метку, `role.ts:96`), `instructions-block.ts` (вставка — только `dmg-core`), `src/gen/**` (виды поставщика, загрузка кода входа — Ф3), `ProjectConfig` (форма `providers` готова, `project-config.ts:127–143`), `src/arch/**`, документы (Ф4).

## Решения брифа

1. **Корень поставщика — через его код-вход, без загрузки кода.** `ProviderPackage.find(name, projectRoot)`: `Bun.resolveSync(\`${name}/dmg-core\`, resolve(projectRoot))` → вверх от каталога найденного файла до первого `package.json` с `name === name`; дошли до корня ФС — ошибка. Код входа в Ф2 не импортируется: `sync` нужны только `skills/`, `agents/roles/`, `version`; импорт — Ф3, тем же `ProviderPackage` (поле `entry`).
   - Почему вход, а не `<пакет>/package.json`: ФР-1 уже фиксирует поиск от входа; `<пакет>/package.json` Bun разрешает в обход `exports` (проверено на `dmg-ui@0.6.0`, у него `./package.json` в `exports` нет) — нестандартная поблажка; один путь поиска для `sync` и `gen`; вход обязателен для любого поставщика (Р-2), пакет только со скилами тоже его несёт.
   - Почему имя, а не ближайший `package.json`: вход может лежать во вложенном каталоге со своим `package.json` (монорепо пакета); проверено, что `Bun.resolveSync` отдаёт реальный путь при симлинке `node_modules/<имя>`, со scoped-именем и без `exports` (`<пакет>/dmg-core.ts` в корне).
   - `gen` в `main.ts:51` зовётся с `'.'` — поэтому `resolve(projectRoot)`.

2. **`ProviderError`** (в `provider-package.ts`, как `ProjectConfigError` в `project-config.ts`) — сообщение пользователю, без «Ошибка:». `DmgCoreCli.configError` (`dmg-core-cli.ts:208`) превращает в сообщение её и `ProjectConfigError`. Тексты (тесты — точное равенство):
   - не найден: `.dmg/config.json: providers — пакет «<имя>» не найден от корня проекта (нет входа <имя>/dmg-core)`;
   - имя не совпало: `Ошибка поставки <имя>: над входом <имя>/dmg-core нет package.json с name «<имя>»`;
   - общий блок (Р-7): `Ошибка поставки <имя>: agents/common.md — общий блок ролей несёт только dmg-core`;
   - битая роль: `Ошибка поставки <имя>: <сообщение Role.parse>` (оно уже с путём `agents/roles/<r>.md: …`, `role.ts:39`);
   - конфликт (Р-5): `.dmg/config.json: providers — скил «<s>» есть у <A> и <B>` / `… — роль «<r>» есть у <A> и <B>`; A — раньше по порядку (`dmg-core`, затем `providers` в порядке конфига).

3. **`PackageSource`: `name` и фабрика поставщика.** `readonly name`. `load(root)` — поставка `dmg-core`, `name = 'dmg-core'` константой (метка `dmg-core@…` не зависит от `name` в манифесте — Р-15). `static provider(found: ProviderPackage)` — тот же разбор `skills/`, `agents/roles/`, `version`; `name = found.name`; есть `agents/common.md` — `ProviderError`; `common = ''`, `peerDependencies`, `devDependencies` — `{}` (зависимости каркаса несёт только `dmg-core`). Нет `skills/` или `agents/roles/` — пусто, у обоих (Р-14: «нечего нести — нет каталога»; сейчас `scan` без каталога бросает, `package-source.ts:85–96`). Метод `marker(): Marker` — метка копии этого пакета.
   - Вариант B (отклонён): отдельный класс поставщика рядом с `PackageSource`. Дублирует разбор каталогов; `PackageSource` и сейчас — «что пакет поставляет в проект».

4. **`PackageSet`** — объединение поставки: `new PackageSet(core, providers = [])`; конфликт имени скила или роли (с `dmg-core` и между поставщиками) — `ProviderError` в конструкторе. API: `core`, `skillNames()`, `roleNames()` (порядок: `dmg-core`, затем поставщики), `skill(name)` → `{ files, owner }`, `role(name)` → `{ role, owner }`, `common` = `core.common`. Конфликт проверяется по **всему** содержимому пакетов, не после фильтров: `names` в конфиге — голые имена, исключить «роль x пакета A» ими нельзя (Р-5: отказ, без перезаписи). Скилы и роли — разные пространства имён.

5. **`CliConfig(packages: PackageSet)`** (вариант A, рекомендован). `defaults()` — `names` = объединение (Р-14); `parse` — проверка имён по объединению, тексты прежние (`нет скила «x» в пакете`, `cli-config.ts:44,51`). Вызов из каркаса (`project-files.ts:58`) и ctor `DmgCoreCli` (`dmg-core-cli.ts:44`, для `init` без конфига) — `new PackageSet(pkg)`: поставщиков ещё нет, JSON `init` прежний. `PackageSet` — в экспорт `dmg-core/cli`: без него публичный `CliConfig` не построить.
   - Вариант B: `CliConfig(core, providers = [])` — совместимая сигнатура, без правки тестов каркаса, но `CliConfig` строит набор сам, а `DmgCoreCli` — второй раз для `Delivery`. Потребителей `CliConfig` вне пакета нет (u7-school не использует, бриф Ф1); смена сигнатуры — в `D-113` (Ф4).

6. **`Delivery(packages: PackageSet, settings)`.** Ожидаемая копия несёт метку владельца (`Copy.marker`); публичное поле `marker` (`delivery.ts:36,43`) снимается — снаружи не используется (`rg "\.marker\b" src`).
   - Скил: файлы владельца, `.md` — с его меткой (`delivery.ts:110–115`).
   - Роль: `role.render(format, owner.marker(), packages.common)` — у `claude`/`pi` в конце общий блок **`dmg-core`** и у ролей поставщика (Р-7: блок один); у `neutral` — исходник с меткой владельца.
   - Общий блок `neutral` (`target.common`) — только `dmg-core`, с его меткой (`delivery.ts:127–130`).
   - `foreign` и `stale` — по любой метке (`Marker.of(text) !== undefined`): копия пакета, убранного из `providers`, — своя копия без ожидаемой → `stale`, удаляется `sync` (Р-6). Отдельного учёта «по пакету» не нужно: все метки `<x>@<v>` ставит только `dmg-core sync`.
   - `describe`: тот же пакет, другая версия — `устарела (<v1> → <v2>)` (как сейчас, `dmg-core-cli.test.ts:212`); другой пакет — `устарела (<a>@<v1> → <b>@<v2>)`; та же метка — `расходится с пакетом (правлена руками?)`.
   - Текст `файл не от dmg-core (…)` (`delivery.ts:65`) прежний: метку ставит `dmg-core sync`.

7. **`Marker` (Р-15).** `constructor(version, name = 'dmg-core')`; `readonly name`; `comment` = `<!-- <name>@<version>: сгенерировано \`dmg-core sync\` — не править -->` — для `dmg-core` строка байт в байт прежняя. `static of(text): Marker | undefined` — метка любого пакета, scoped-имя (`@acme/kit@1.0.0`) — имя `@acme/kit`. `versionOf` = `of(text)?.version`, `strip` — снимает любую метку: `scripts/agents-sync.ts:122,126` u7-school не ломается.

8. **`DmgCoreCli`: поставщики — в `load`.** После `ProjectConfig.read`: для каждого имени `providers` — `ProviderPackage.find` → `PackageSource.provider` → `new PackageSet(this.pkg, providers)` → `new CliConfig(set).parse(config)`; `Loaded` + `packages`; `prepare` — `new Delivery(loaded.packages, settings)`. `load` общий с `gen` (`dmg-core-cli.ts:140`): поставщик не найден — отказ и у `gen`, ничего не записано (Ф3 продолжит здесь же импортом входа). Без `providers` — набор из одного `dmg-core`, поведение прежнее. Вставка в инструкции — только `dmg-core`.

9. **Фикстура — `src/testing/example-provider/`**, пакет `example-provider@0.1.0`:
   - `package.json`: `name`, `version`, `private: true`, `type: module`, `exports: { "./dmg-core": "./dmg-core.ts" }`;
   - `dmg-core.ts`: шапка JSDoc «вход поставщика `example-provider` (Р-2)…» и `export {};` — Ф3 наполнит видом `gen`;
   - `skills/example-skill/SKILL.md` (frontmatter `name`, `description`, тело);
   - `agents/roles/example-author.md` (формат `Role`: `name`, `description`, `tools`).
   - Почему здесь: рядом с учебным модулем `src/testing/example` — образец для гайда Ф4 («образец — фикстура», план Ф4), уходит в поставку (`files` — `src`, без тестов; проверка «лишнее в tarball» `consumer-e2e.sh:48–55` пропускает: тестов в фикстуре нет); тесты `cli` (Ф2) и `gen` (Ф3) берут её одним путём. Не под `skills/`, `agents/` корня — их состав закрепляет `dmg-core-cli.test.ts:87–98`.
   - Тест ставит фикстуру в проект симлинком `node_modules/example-provider` → каталог фикстуры. Фикстура только читается; варианты (конфликт, `common.md`, новая версия, чужое имя) — временные пакеты в `node_modules` временного проекта.
   - Ловушка Ф3: свой `package.json` фикстуры отрезает `imports` пакета (`#core/*`) — вход импортирует `dmg-core` относительными путями.

10. **`init` пишет явные `names`** (`cli-config.ts:25–35`, `dmg-core-cli.ts:67–72`) — поставщик, добавленный позже, при явных `names` не доставляется, пока имя не дописано. Фильтры общие (ФР-3) — так и задумано; предупреждения не добавляем, в гайд Ф4 — строкой. У u7-school `names` нет — получит объединение.

## Шаги

- **`dmg-test-designer`** (Sonnet, high): фикстура (п. 9) и все тесты ниже, включая правку прежних тестов — автор тестов не правит (ловушка Ф1). Запуск — красные по существу (нет модулей `provider-package`, `package-set`, нет `PackageSource.provider`).
- **Автор** (Opus): `Marker` → `PackageSource` (`name`, `provider`, пустые каталоги, `marker()`) → `ProviderPackage`, `ProviderError` → `PackageSet` → `CliConfig` → `Delivery` → `DmgCoreCli`, `project-files.ts:58`, `index.ts`. Затем `bun run check` и `bun run e2e` (в поставку уходит каталог со своим `package.json`).
- **`dmg-reviewer`** (Opus).

### Red-тесты

`marker.test.ts` (совместимость, Р-15):
1. `new Marker('1.2.3').comment` — строка прежняя целиком (литерал в тесте).
2. `new Marker('0.7.0', 'dmg-ui')`: `comment` содержит `dmg-ui@0.7.0`; `Marker.of(mark(text))` → `name` `dmg-ui`, `version` `0.7.0`; `versionOf` → `0.7.0`.
3. scoped: `new Marker('1.0.0', '@acme/kit')` → `of` даёт `@acme/kit` и `1.0.0`.
4. `strip` снимает метку чужого пакета — круг `mark → strip` без потерь; текст без метки — `of` → `undefined`.

`package-source.test.ts`:
5. `provider` на фикстуре: `name` `example-provider`, `version` `0.1.0`, скил `example-skill`, роль `example-author`, `common` `''`, зависимости `{}`.
6. `agents/common.md` у поставщика → `ProviderError` (текст п. 2).
7. битая роль поставщика → `ProviderError` «Ошибка поставки <имя>: agents/roles/…».
8. нет `skills/` и `agents/roles/` → пустые скилы и роли (поставщик); `load` — то же.
9. `load` → `name` `dmg-core`.
10. Перенос (TST-08): `describe('PackageSource')` из `dmg-core-cli.test.ts:74–99` («читает версию, скилы, роли и общий блок», «настоящий пакет: роли фреймворка и скил») — сюда; в `dmg-core-cli.test.ts` удалить.

`provider-package.test.ts` (новый):
11. симлинк `node_modules/example-provider` → `root` — реальный каталог фикстуры, `entry` — её `dmg-core.ts`.
12. пакета нет → текст «не найден».
13. вход во вложенном каталоге со своим `package.json` другого имени → корень — пакет с нужным `name`.
14. нигде нет `package.json` с этим `name` → текст «над входом … нет package.json».

`package-set.test.ts` (новый):
15. без поставщиков — имена = имена `dmg-core`, владелец — `dmg-core`.
16. с фикстурой — объединение в порядке «`dmg-core`, поставщики»; `skill`/`role` возвращают владельца.
17. роль с именем роли `dmg-core` → отказ «роль «x» есть у dmg-core и example-provider»; то же для скила.
18. два поставщика с одним скилом → отказ с обоими именами в порядке `providers`.

`dmg-core-cli.providers.test.ts` (новый; хелперы — как в `dmg-core-cli.test.ts:10–72`; `node_modules` проекта ставится **до** первого вызова CLI — п. «Риски»):
19. `providers: ['example-provider']`, без `names`: `sync` ok; скил и роль фикстуры с меткой `example-provider@0.1.0`, копии `dmg-core` — с `dmg-core@1.0.0`; роль фикстуры (`claude`) кончается общим блоком `dmg-core`; `check` ok.
20. цель `neutral`: `Marker.strip(копия роли фикстуры)` = исходник фикстуры; файл общего блока — только блок `dmg-core`.
21. фильтры: `roles.names: ['alpha', 'example-author']`, `skills.names: ['example-skill']` — доставлены только они; имя, которого нет ни в одном пакете, — прежний текст `нет роли «x» в пакете`.
22. поставщик убран из `providers` → `check`: `копия без источника` для его роли и каталога скила; `sync` удаляет их, копии `dmg-core` на месте.
23. новая версия поставщика (временный пакет `0.1.0` → `0.2.0`) → `устарела (0.1.0 → 0.2.0)`; `sync` обновляет.
24. роль сменила владельца (была у поставщика, поставщик убран, такая же роль появилась у временного `dmg-core`) → `устарела (example-provider@0.1.0 → dmg-core@1.0.0)`.
25. конфликт с `dmg-core` (временный `dmg-core` с ролью `example-author`) и между поставщиками — `sync` и `check` не ok, текст п. 2, ничего не записано (`snapshot` до и после).
26. поставщик не установлен → `sync`, `check`, `gen` — отказ «не найден», ничего не записано.
27. поставщик с `agents/common.md` → отказ, ничего не записано.

`dmg-core-cli.test.ts`: прежние сценарии без `providers` — без изменений (характеризация «как раньше»), кроме переноса п. 10.

`scaffold/project-scaffold.test.ts:193`, `project-scaffold.monorepo.test.ts:247`: `new CliConfig(new PackageSet(pkg))`, утверждения прежние.

**TST-08.** Удалений по смыслу нет. Перенос: `dmg-core-cli.test.ts:74–99` → `package-source.test.ts` (защищал разбор поставки пакета; место — модуль `PackageSource`, сценарии CLI его не проверяют). Смена сборки в двух тестах каркаса — без смены утверждений. Число тестов = 2288 + новые; перенос числа не меняет.

## Было → станет

| Класс | Было | Станет |
|---|---|---|
| `Marker` | только `dmg-core@<v>` (`marker.ts:6–14`) | `(version, name = 'dmg-core')`; `of` — любая метка; `versionOf`, `strip` — любая метка |
| `PackageSource` | поставка `dmg-core`; без каталога — исключение | + `name`, `provider(found)` (без `common`, без зависимостей, `common.md` — отказ), `marker()`; без каталога — пусто |
| `ProviderPackage` | — | `find(name, projectRoot)` → `{ name, root, entry }`; `ProviderError` |
| `PackageSet` | — | объединение, владельцы, конфликты (Р-5) |
| `CliConfig` | `(pkg: PackageSource)` | `(packages: PackageSet)`; `defaults`, `parse` — по объединению |
| `Delivery` | `(pkg, settings)`, одна метка | `(packages, settings)`; метка владельца у копии; `describe` с именем пакета при смене владельца |
| `DmgCoreCli` | `load` → конфиг и настройки одного пакета | `load` → + поставщики, набор; `ProviderError` → сообщение |
| `dmg-core/cli` | `CliConfig`, `Marker`, `PackageSource`, … | + `PackageSet` |

## Сохраняемое поведение

- Без `providers`: копии, метки, тексты находок, JSON `init`, коды выхода — как сейчас (`dmg-core-cli.test.ts:101–297`, `main.test.ts:32–43`).
- Метка `dmg-core@<v>` байт в байт; `Marker.strip`, `new Marker(version)`, `Role.render(format, marker)` — прежние сигнатуры (u7-school: `scripts/agents-sync.ts:14,122,126`, `scripts/agents-sync.test.ts:179`; `role.test.ts:6`).
- `foreign`: файл без метки на месте копии не трогается, `sync` не ok (`dmg-core-cli.test.ts:241–252`).
- Вставка в инструкции — версия `dmg-core` (`instructions-block.ts:21`).
- Закрепляют состав: роли и скил `dmg-core` (`dmg-core-cli.test.ts:87–98`, после переноса — `package-source.test.ts`) — фикстура вне `skills/`, `agents/` корня; состав tarball (`consumer-e2e.sh:41–55`); `REQUIRED` (`consumer-check.ts:18`) — не меняется.

## Внешние зависимости

- u7-school: `Marker`, `Role` из `dmg-core/cli` (`scripts/agents-sync.ts:14`) — совместимо (п. 7). `CliConfig`, `Delivery` не использует. После Ф8 копия `dmg-ui-author` в `.agents-core/roles/` — с меткой `dmg-ui@0.7.0`, общий блок — прежний `dmg-core-common.md`.
- `dmg-ui`: пока без `skills/`, `agents/` и входа `dmg-core` — поставщиком станет в Ф5, Ф7.
- Bun: `Bun.resolveSync` — единственная новая точка опоры (без новых зависимостей).

## Открытые вопросы

Стратегических нет.

## Правила

`CODE-01` (файл = класс; ошибка рядом с классом — как `ProjectConfigError`), `CODE-02`, `CODE-03`, `CODE-04`; `TST-04`, `TST-05`, `TST-06`, `TST-08`, `TST-09`. Решения пакета: D-62 (префикс ролей пакета), D-105, D-66, D-67.

## Документы

`bun run docs:impact` по путям среза: `docs/guides/project.md` (`covers: src/cli/scaffold/**` — правка `project-files.ts:58` только сборки, поведение каркаса прежнее → `verified` после сверки), `docs/reference/testing.md` (`covers: src/testing/**` — фикстура). По плану документы — Ф4; перечень для Ф4:
- гайд расширения `gen`/`sync`: `providers`, поиск по входу `<пакет>/dmg-core`, метка `<пакет>@<версия>`, конфликты, `stale`, общий блок только `dmg-core`, явные `names` после `init` (п. 10); образец — `src/testing/example-provider`;
- `agents/README.md:59` — формат метки `<пакет>@<версия>`;
- `docs/reference/testing.md` — фикстура-поставщик рядом с учебным модулем;
- `D-113` — смена сигнатуры `CliConfig`, `PackageSet` в `dmg-core/cli`.

## Критерии приёмки

- `bun run check` и `bun run e2e` зелёные; тестов = 2288 + новые (перенос числа не меняет).
- Фикстура: скил и роль доставлены с меткой `example-provider@0.1.0`; конфликт (с `dmg-core` и между поставщиками) — отказ с обоими владельцами, ничего не записано; поставщик убран — `stale`, `sync` удаляет; `agents/common.md` у поставщика — ошибка.
- `new Marker('x').comment` — прежняя строка; `Marker.strip` снимает метку любого пакета.
- Прежние тесты `delivery`/`marker`/`package-source`/`dmg-core-cli` без `providers` — без смены утверждений (кроме переноса п. 10 и сборки в двух тестах каркаса).
- `rg "\.marker\b" src/cli` — нет обращений к полю `Delivery.marker`; `src/gen/**` не менялся.

## Риски

- **Кэш резолвера Bun:** промах `Bun.resolveSync` в каталоге кэшируется на процесс — пакет, поставленный в `node_modules` после первого промаха, не находится (проверено). В тестах `node_modules` проекта собирается до первого вызова; «поставили после» в одном корне не моделировать.
- Свой `package.json` фикстуры в `src/` — проверить `bun pm pack` (`e2e`) и `tsc` (фикстура в `include: src`).
- Явные `names` после `init` скрывают роли нового поставщика — п. 10, в гайд.

## Отчёты (сводка оркестратора)

**Red (`dmg-test-designer`).** Сценарии 1–27 покрыты, сверх брифа добавлено 5 тестов, перенос `describe('PackageSource')` сделан. Выполнимость проверена прототипом в scratchpad. Запуск: `src/cli` — 211 pass / 21 fail / 5 файлов не собираются.

**Реализация (Opus).** Сделано по решениям 1–10. Отступления от брифа:
- `package-set.types.ts` (CODE-01);
- фабрики `ProviderError.supply/config`;
- `DirScan` (`dir-scan.ts`) вместо двух `scan` — по ревью;
- типы `ProviderManifest`/`CoreManifest` — по ревью.

`check` 2327 / 0, `e2e` ok.

**Ревью (`dmg-reviewer`, Opus), круг 1.** 0 error, 5 major:
- CODE-04 — `Р-NN` в коде пакета;
- TST-08 — четыре дубля тестов.

Также minor: имя `Copy.owner`, дубль `scan`, экспорт типов, широкий `catch`, нет проверки `version`. Всё принято и закрыто, в том числе вынос хелперов в `cli.test-kit.ts`.

**Ревью, круг 2.** 2 minor:
- тип `Manifest` против проверки `version`;
- `*.test-kit.ts` попадал в tarball — исключён в `files`.

Оба закрыты. Info: снято утверждение `toContain` в прежнем тесте `marker`, это согласованное отступление (`summary.md`).

**Итог.** `dmg-core` `3440ca7`: `check` 2327 / 0 / 185 файлов, `e2e` ok, `docs:jsdoc` чисто. `docs:covers` warn `docs/guides/project.md` — на Ф4. Дублей вне границ нет.

**Для Ф3 и Ф4.**
- Вход фикстуры импортирует `dmg-core` относительными путями.
- Кэш промахов `Bun.resolveSync`: `node_modules` ставить до первого вызова.
- Перечень документов для Ф4 — раздел «Документы» выше. В `D-113` записать: `CliConfig(PackageSet)`, экспорт `PackageSet`, `OwnedSkill`, `OwnedRole`, `ProviderPackage`.
