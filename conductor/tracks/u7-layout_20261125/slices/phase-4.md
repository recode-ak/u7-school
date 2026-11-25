# Бриф среза: u7-layout / Фаза 4 — `dmg-core` 0.8.0 и `arch:check` формы `monorepo` (`dmg-ui` 0.5.1 остаётся)

Spec — [spec.md](../spec.md): С-1, С-3, Р-2, Р-4, Р-7, Р-8, ФР-1, ФР-8, ФР-10. План — [plan.md](../plan.md): «Рамка», «Модели и усилие», «Фаза 4», «Решено без вопроса» п. 6, 9, 10, 13. Черновик — `dmg-tech-lead` (Opus), 2026-11-25, сверен с кодом на `61e36d8`; пакет — `dmg-core` `v0.8.0` (`79c0e7e`, репо `~/dev/tools/dmg/dmg-core`).

Скрипты и шаги брифа прогнаны на копии репо (scratchpad `f4/repo`), Скрипты 1 и 2 вместе с эталоном шагов 3–4 — повторно на втором чистом клоне (`f4/repo2`):
- Скрипт 1 (`f4-version.sh`) — 44 файла (13 `package.json`, `dmg-core.json`, `bun.lock`, копии агентов и `AGENTS.md`); после него красные по природе только `tsc` (6 ошибок в `scripts/domain-arch{,.test}.ts`, `scripts/gen-e2e.e2e.ts`) и `arch:check`;
- Скрипт 2 (`f4-edit.sh`) — всего 60 файлов; `f4-biome-map.ts` — 962 файла, неожиданно снятых правил 0; `biome check .` чист;
- после шагов 3–4 — `bun run check` зелёный (`dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check` 0 + 0, `gen:e2e` 5/5, `bun test` **3680 pass, 0 fail**, 360 файлов, 16,7 с), `graph-diff` против Ф0 — 0 (195 узлов, 256 рёбер), капсула 8/8, `f3-deps.ts` — 14 × «ок», `f4-mutations.ts` — 17 мутаций поймано, 1 — известный пробел (В-1).

**flash не нужен:** версия, `gen`, `biome`, фикстуры, мост и долг — скрипты оркестратора (deepseek.md §4.1); код и тесты — роли по плану. Стратегический вопрос один (В-1, пакет); дефект пакета один (Д-1, обойдён в проекте).

## Расхождения плана и spec с кодом

| # | Что | Где | Решение |
|---|---|---|---|
| 1 | План: «Версия (flash)». Замена — 13 одинаковых строк `#v0.6.4`, ключи `gen` — переименование по D-106 (1), `install` и `sync` — команды | `git grep -l 'dmg-core.git#v0.6.4' -- '*package.json'` — 13 файлов; `dmg-core.json:15-20` | **Скрипт 1** (`f4-version.sh`), flash не вызывается. **В план:** строка Ф4 таблицы моделей, задача «Версия» |
| 2 | План: «ARC-14 по списку брифа». Список пуст: `ArchChecker.of(DomainArch)` на 0.8.0 (с новым `ArchApp`) даёт 0 нарушений ARC-14/15 — зависимости выправили Ф2–Ф3 (`f3-deps.ts` — 14 × «ок»). Сырой прогон до правок — 8 строк: ARC-04 в `scripts/domain-check.test.ts` (уходит с Р-7) и 7 × ARC-16 (мост, п. 6) | прогон на копии | Шаг «ARC-14 по списку» снимается; ARC-14…16 держат тесты Т-1 и мутации |
| 3 | План п. 13, spec Р-8: «`gen:e2e` на фикстуре `Monorepo` (изолированная установка)». `Monorepo.install()` — `bun install --offline` с личным кэшем и только `workspace:*`/`file:` (`monorepo.fixture.ts:92-117` пакета); `vendor()` пишет манифест без `imports` и `peerDependencies` (`:55-80`). Проекту нужны git-зависимости (`dmg-core#v0.8.0`) и настоящий `dmg-core` с `#core/*` (`src/domain/contracts/module-def.ts:1` и ещё 9 файлов) — в фикстуру они не ставятся | `node_modules/dmg-core/src/arch/monorepo.fixture.ts` (0.8.0) | **Т-6:** `gen:e2e` — во временной копии проекта со ссылками `node_modules` (как каркас-e2e пакета, `src/cli/scaffold/project-scaffold.e2e.test.ts:56-71,527-531`); `Monorepo` — в red-тестах ARC-14/15/16 (Т-1), по назначению D-111. **В spec и план:** Р-8, п. 13 |
| 4 | Р-7 и план: «остаются `PackageEntries`, `DebtChecker`, `UiCodeScanner`». `PackageEntries` (D-UI-1: `dmg-ui` только по входам) дублирует `tsc` (`moduleResolution: bundler` соблюдает `exports`: `dmg-ui/packages/core/src/index` → TS2307) и ARC-15 (относительный путь в `node_modules/dmg-ui` из единицы). Своё у него — только относительный путь из `scripts/` в `node_modules` (скрипт корня вне единиц; путь ломается громко — TS2307 после перекладки пакета) | `scripts/package-entries.ts:17-80`, `scripts/arch-check.ts:140-157`; мутации на копии | **Т-3:** `PackageEntries` снимается (TST-08, таблица). **В план:** п. 9 «Решено без вопроса» — состав «остаётся» |
| 5 | Р-7 называет не всё, что дублирует пакет: `ArchChecker.defsOf(OpenSchoolAppDef.modules)` в `runDomainCheck` — тот же `DefChecker`, что в `ArchChecker.of(DomainArch)`; `readPackageSources` — то же, что `DebtChecker.read(...).code` (те же globs); `ExampleArch` в `ARCH_APPS` — проверка учебного приложения пакета из `node_modules`, её держит тест пакета | `scripts/arch-check.ts:41,47-63,173` | **Т-3, Т-4:** сняты вместе с Р-7 |
| 6 | План: «переопределения ARC-06 в `biome`». Карта линтера `monorepo` 0.8.0 (`LintMap.monorepo`, `rules.md` «Карта линтера») не держит ARC-06, ARC-07 **и** ARC-08 — их держит `LayerChecker`. Сняты override `biome.json:279-673` (7 × ARC-06 по модулям, ARC-07, ARC-08). Карта добавляет то, чего у проекта не было: DOM-01 и TST-07 на `backend/*/src`, `runners/assembly/src`; CODE-02 и DOM-12 на `backend/*/src`, `runners/*/src`; API-07 на UC домена | `biome.json` (30 override), `node_modules/dmg-core/src/cli/scaffold/lint-map.ts:59-68,74-198` | **Скрипт 2** (`f4-biome.ts`): свои override проекта + карта + расширения (Т-7) |
| 7 | Карта как есть даёт на проекте 338 ошибок lint: | `f4/lint-pure.json` | Т-7, Т-8, Д-1 |
| | • ARC-02 — 48: домен импортирует свои модули по имени пакета (`@u7-scl/domain/<m>/contract`, `platform/domain/src/stream/stream.module.ts:1` и др.), группа карты такого не разрешает | `lint-map.ts:90-104` | расширение `!@u7-scl/domain/**` (граница — ARC-04 `arch:check`) |
| | • TST-07 — 25: в `backend/*/src/**/*-uc.fixture.ts` (`dmg-core/testing`); карта исключает только `*.test.ts`, а тестовый код D-70 — ещё `*.fixture.ts`, `*.test-kit.ts` | `lint-map.ts:12`; `source-scan.ts:6`; `rules.md:147` пакета | **Д-1** (дефект пакета); в проекте — `!**/*.fixture.ts`, `!**/*.test-kit.ts` у TST-07 |
| | • CODE-02 — 265 в 46 файлах: `#private`/`public` в старом коде бота (`controllers`, `core`, `infra`, `legacy-ui`) и сборки; проект включал CODE-02 только на домене, kernel, наборе UI и канале (`biome.json:678-689`) | — | **Т-8:** исключение каталогов из override CODE-02 + `C-DEBT-60` |
| 8 | Карта снимает DOM-14 с `platform/kernel` (было `biome.json:674`) | `lint-map.ts:122` | расширение: DOM-14 и на `platform/kernel/src/**` (фикстура `kernel/src/dom-14`) |
| 9 | Тест линтера отбрасывает сообщения не из `ARC|DOM|ERR|API|CODE` — фикстура TST-07 молча прошла бы как «нарушений нет» | `scripts/lint-rules.test.ts:79` | Скрипт 2: `TST` в фильтр и шапку |
| 10 | Запрет `@u7-scl/domain/*/state` (DOM-01 в override домена, `biome.json:143`) недостижим: `exports` домена (`./*` → `./src/*/index.ts`) таких путей не дают — `tsc` TS2307 (мутация на копии); state чужого модуля относительным путём — ARC-04 `arch:check`. Его фикстура `task.events.ts.txt` держит мёртвый запрет | `platform/domain/package.json` (`exports`) | снимается с картой; фикстура удаляется (TST-08) |
| 11 | У `runners/u7-bot` нет `exports` (`package.json:4-6`): подпуть `@u7-scl/bot/src/…` разрешается workspace-ссылкой. ARC-15 молчит (D-108: «мимо exports» — только неразрешённый спецификатор); из канала это своё имя пакета (`UnitChecker` пропускает, `unit-checker.ts:114`) и тот же слой раннера; `tsc` молчит. Ловят только `UiCodeScanner` (канал) и ARC-14 (набор UI, необъявленный пакет) | мутация на копии | **Т-9:** `"exports": {}` у бота — подпуть по его имени не разрешается нигде (TS2307); раннер-процесс поверхности не имеет |
| 12 | В `LayerChecker` нет запрета «файл модуля домена → файл корня домена» (`@u7-scl/domain` → `index.ts` → `open-school.app.ts`): корень домена — слой `domain` (D-107), импорт внутри слоя свободен. Проект держал это в `checkDomainImports` (тест `domain-check.test.ts:404`); через `AppDef` модуль достаёт Def любого модуля мимо `dependsOn` и замыкает цикл модулей | `domain-check.ts:108-116`; мутация 9 | **В-1** (вопрос, пакет); до ответа — пробел, мутация 9 помечена `gap` |
| 13 | `gen:e2e` с полным `AppDef` проекта: агрегат `genprobe.student` даёт ERR-04 (`STUDENT_NOT_FOUND` уже у `stream`); с `AppDef` из одного `genprobe` (как сейчас, `gen-e2e.e2e.ts:98-121`) 0.8.0 даёт ARC-13 на 7 каталогах домена | прогон на копии | Т-6: `AppDef` копии после `gen module` (все модули + срез), агрегат `genprobe.probe` |
| 14 | `gen module` в `monorepo` при `gen.package` и `gen.assembly` сам пишет `@u7-scl/be-<m>` в `runners/assembly/package.json`; фабрику в `U7App` — нет: маркеров нет, файл сборки — `u7-app.ts`, а не `app.ts` (вывод — «Вставь вручную в runners/assembly/src/app.ts»). Прежний `gen:e2e` в настоящих каталогах правил бы и `runners/assembly/package.json`, не откатывая (`gen-e2e.e2e.ts:37-46` чистит только каталоги среза и строки `AppDef`) | `bun run gen module zzprobe` (dry-run) на копии | Т-6 (копия); `naming.md:39` — О-5 |
| 15 | Строка ARC-04 `conductor/architecture/rules.md:23`: «в `scripts/` полный вход модуля — только в Месте записи долга». В 0.8.0 файл вне слоёв видит модуль домена только через `contract` (D-107), отступлений у правил фреймворка нет (D-111); таких импортов в `scripts/` нет (сырой прогон) | `rules.md:23`; `decisions.md:43,100-101` пакета | О-5: строка правится |
| 16 | Копия репо без `data/fixtures` (не в git): 6 тестов (`update-stream-snapshot.test.ts`, `data-dir-audit.test.ts`) падают ENOENT | — | Только для прогона на копии: `bun run seed:fixtures` в каталоге копии. В рабочем дереве не нужно |
| 17 | `dmg-ui` 0.5.1 объявляет `peerDependencies.dmg-core: ^0.6.3` — при 0.8.0 `bun install` молчит (git-зависимость), `tsc` чист, граф тот же | `node_modules/dmg-ui/package.json` | Для сведения; снимается подъёмом `dmg-ui` 0.6.0 в Ф5 |

## Границы

**Правятся:**
- версия: 13 `package.json` (`#v0.8.0`), `bun.lock`, `dmg-core.json` (`gen`), копии `dmg:sync`/`agents:sync` (`.agents-core/dmg-core-common.md`, `.agents-core/roles/dmg-*.md`, `.claude/agents/*`, `.pi/agents/*`, `.pi/skills/dmg-architecture/SKILL.md`, вставка в `AGENTS.md`);
- проверки: `scripts/{domain-arch,arch-check,ui-code-scanner,gen-e2e.e2e}.ts`, тесты `scripts/{domain-arch,arch-check,ui-code-scanner,lint-rules}.test.ts`;
- линтер: `biome.json`, `lint-fixtures/`;
- мост ARC-16: `runners/assembly/package.json` (`exports["./school"]`), `runners/u7-bot/src/ui/bot/open-school-bot.graph.ts:5`;
- `runners/u7-bot/package.json` (`"exports": {}`);
- долг: `conductor/debt/code.md` (`C-DEBT-60`, строка «Последний выданный ID»);
- документы О-5: `conductor/architecture/{rules,naming}.md`, `.agents-core/roles/dmg-ui-author.md`.

**Удаляются:** `scripts/{domain-check,package-entries}{,.test}.ts`; фикстуры `lint-fixtures/backend/user/src/arc-06.ts.txt`, `lint-fixtures/runners/assembly/src/arc-07-{app,domain,entry}.ts.txt`, `lint-fixtures/runners/u7-bot/src/arc-08.ts.txt`, `lint-fixtures/platform/domain/src/m/task.events.ts.txt`.

**Новое:** `lint-fixtures/backend/wish/src/tst-07.ts.txt`, `lint-fixtures/platform/kernel/src/dom-14.ts.txt`.

**Не трогать:**
- код `platform/**`, `backend/**`, `runners/**`, `ui/**` (кроме строки импорта графа и двух `package.json` выше), утверждения их тестов;
- `scripts/agent-gate.test.ts` — имена-примеры `@u7-scl/core`, `platform/core` остаются (Т-10);
- `dmg-ui` (0.5.1), `UiCodeScanner` по существу (белый список набора и запреты канала — Ф5), `ui/open-school` (Ф5);
- `data/`, `graph.json`, капсулу (`runners/u7-bot/tests/fixtures/data-capsule/db`);
- `decisions.md` (D-OS-1, D-OS-4 называют `checkModuleImports`, `AssemblyChecker`, `DomainArch.root` — сверка в Ф6, план Ф6 «D-OS-2…D-OS-7 сверить с кодом»), прочие документы — Ф6.

## Решения брифа

1. **`ArchApp` проекта — класс `OpenSchoolArch` в `scripts/domain-arch.ts`** (Р-7, план п. 10). `static async at(root: string): Promise<ArchApp>` — то же приложение над любым корнем: над репо — `DomainArch` для `arch:check`, над мини-монорепо — в тесте Т-1, над копией — в `gen:e2e`. Поля (D-107, D-108, D-111 пакета):
   - `...OpenSchoolGraph` (`def`, `providers`), `entry: 'contract'`;
   - `project: root`; `layout: (await GenLayout.read(root)).dirs()` — `kernel`, `domain`, `backend`, `assembly` из `gen`;
   - `runners: [<root>/runners/u7-bot, <root>/ui/open-school/src]` — бот целиком (тесты и скрипты раннера под ARC-08, D-OS-6), набор UI — раннером до раскладки фронта (D-OS-1; слоя фронта в `dmg-ui` 0.5.1 нет);
   - `graphEntry: <root>/scripts/open-school.graph.ts`;
   - `debt: { root, code: DEBT_MD, idPrefix: 'C-DEBT' }` — отступлений с «Правилом» у проекта нет, поле — вход для слоёв поставщиков Ф5.

   `DomainArch = await OpenSchoolArch.at(<корень репо>)`; `DEBT_MD` — как было.
2. **`arch:check` = `ArchChecker` пакета + проверки проекта сверх него** (`runProjectChecks`): `DebtChecker` (поля записей: Признак, Корень, Погашает/Триггер) и `UiCodeScanner` (D-OS-1) по исходникам раскладки долга (`DebtChecker.read(root, DEBT_LAYOUT).code`). Снимаются `checkDomainImports`, `checkModuleImports`, `checkContractImports`, `checkDomainDirs`, `checkDomainGraph`, `domainGraphOf`, `importsOf` (переезжает в сканер), `assemblyPackages`, `readAppSources`, `readPackageSources`, `uniqueByPath`, `PackageEntries`, `ArchChecker.defsOf`, `ExampleArch` в `ARCH_APPS`. Строка отчёта — `arch:check project: нарушений — N` (было `domain`).
3. **`biome.json` — свои override проекта + карта `monorepo` + расширения** (Скрипт 2, `f4-biome.ts`; источник — `LintMap.monorepo('u7-scl')` установленного пакета). Свои: ослабления тестов, `noNonNullAssertion` бота, `data/`, `authoring/*`, D-OS-1 набора (Ф5). Расширения: ARC-02 домена `!@u7-scl/domain/**`; DOM-14 на `kernel`; TST-07 без `*.fixture.ts`, `*.test-kit.ts` (Д-1); ARC-09 и CODE-02 на `ui/*/src` (до Ф5); CODE-02 без каталогов `C-DEBT-60`; DOM-17 на `authoring/*/src`, `scripts/**` (как было).
4. **Мост ARC-16** (план п. 6): вход сборки `@u7-scl/assembly/school` (`./src/school/index.ts` — только данные школы, `@u7-scl/kernel`); вход графа берёт `TEST_SCHOOL` из него. Замыкание входа графа не доходит до `U7App` и `be-*`. Снимается в Ф5 (фикстура фактов — `@u7-scl/fe-school/testing`).
5. **Проверки и правки — скрипты оркестратора**, суждение — роли: Скрипт 1 (версия), Скрипт 2 (линтер, фикстуры, снятие файлов, мост, `exports`, долг); проверки — `f4-biome-map.ts`, `f4-mutations.ts`, `f3-deps.ts` (бриф Ф3, без изменений).

## Шаги

| # | Кто | Что |
|---|---|---|
| 1 | оркестратор | Скрипт 1: `bash f4-version.sh .` Итог: «версия: 44 файлов; dmg-core 0.8.0»; `tsc` — 6 ошибок в `scripts/domain-arch{,.test}.ts`, `scripts/gen-e2e.e2e.ts` (ожидаемо). Без коммита |
| 2 | оркестратор | Скрипт 2: `bash f4-edit.sh . <scratchpad>/scripts` (рядом `f4-biome.ts`). Итог: «overrides: своих 7, карты 16», «правки: 60 файлов»; `bun f4-biome-map.ts . HEAD` → «неожиданно снятых: 0»; `biome check .` чист. Красные по природе — импорты снятого `domain-check.ts` в `arch-check.ts`, `ui-code-scanner.ts` |
| 3 | `dmg-test-designer` (Opus, high) | Т-1…Т-4 (ниже): red показать до шага 4 |
| 4 | автор (Opus, high) | О-1…О-5 (ниже); затем `bun run check`, `graph-diff`, капсула, `f4-mutations.ts`, `f3-deps.ts` |
| 5 | оркестратор | Гейт и критерии; коммиты: `refactor(layout): Ф4 — dmg-core 0.8.0, arch:check формы monorepo (OpenSchoolArch, LayerChecker и единицы выноса вместо проверок проекта), biome по карте monorepo, мост ARC-16, C-DEBT-60` (шаги 1–4 без документов); `docs(layout): Ф4 — правила и раскладка под 0.8.0` (О-5); строки TST-08 — в `summary.md` |
| 6 | `dmg-reviewer` (Opus, high) | diff; таблица TST-08 против мутаций; `f4-biome-map.ts`; критерии 4–9 |

Промежуточных коммитов с красным гейтом нет: шаги 1–4 — одна сессия, один коммит кода. `dmg-data-keeper` не нужен: чтение данных не меняется (`data-layout.ts`, репозитории, `DB_DIR` не трогаются), держит капсула.

### Шаг 3 — `dmg-test-designer` (Opus, high): red-тесты

- **Т-1. `scripts/domain-arch.test.ts` — переписать целиком** (2 теста → 5).
  - `DomainArch.layout` — каталоги слоёв из `gen` (Р-8): `toEqual({ kernel: <ROOT>/platform/kernel/src, domain: <ROOT>/platform/domain/src/{m}, backend: <ROOT>/backend/{m}/src, assembly: <ROOT>/runners/assembly/src })`.
  - `describe('OpenSchoolArch на мини-монорепо проекта: единицы выноса')` — фикстура `Monorepo` (`dmg-core/testing`) в `beforeAll`, `dispose` в `afterAll`; `lines = ArchChecker.of(await OpenSchoolArch.at(mono.proj)).report()`, отфильтрованные по `/^ARC-(08|1[456]):/` (остальное — FileChecker/MAN по неполным модулям фикстуры, не предмет теста). Фикстура:
    - `root({ name: 'u7-school', workspaces: <workspaces корня репо> })`, `file('dmg-core.json', <текст dmg-core.json репо>)`, `file('conductor/debt/code.md', '# Долг кода\n')`;
    - единицы: `platform/kernel` (`@u7-scl/kernel`, `exports {'.'}`), `platform/domain` (`@u7-scl/domain`, `dependencies: ['@u7-scl/kernel']`, `exports` как у домена проекта без `testing`), `backend/wish` (`@u7-scl/be-wish`, `dependencies: ['@u7-scl/domain']`, `exports {'.'}`), `runners/assembly` (`@u7-scl/assembly`, `dependencies: ['@u7-scl/be-wish', '@u7-scl/kernel']`, `exports { '.', './school' }`), `runners/u7-bot` (`@u7-scl/bot`, `dependencies: ['@u7-scl/assembly']`, `devDependencies: ['@u7-scl/be-wish']`), `ui/open-school` (`@u7-scl/ui`);
    - файлы: входы `index.ts` пакетов, `platform/domain/src/wish/{index.ts, wish/wish.ar.ts}`, `runners/assembly/src/school/index.ts` (без импортов); `write('backend/wish/src/a.ts', '@u7-scl/kernel')`; `write('backend/wish/src/b.ts', '@u7-scl/domain/wish/wish/wish.ar')`; `write('runners/assembly/src/index.ts', '@u7-scl/be-wish')`; `write('runners/u7-bot/tests/helper.ts', '@u7-scl/be-wish')`; `write('runners/u7-bot/src/ui/bot/g.graph.ts', '@u7-scl/assembly', '@u7-scl/assembly/school')`; `write('scripts/open-school.graph.ts', '../runners/u7-bot/src/ui/bot/g.graph')`; затем `install()`.
  - Сценарии (по `it` на каждый):
    1. ARC-14 — `toContain('ARC-14: backend/wish/src/a.ts (@u7-scl/be-wish) импортирует @u7-scl/kernel — нет в package.json единицы: @u7-scl/kernel')`;
    2. ARC-15 — строки ARC-15 ровно одна: `backend/wish/src/b.ts (@u7-scl/be-wish) импортирует @u7-scl/domain мимо exports…`;
    3. ARC-16 — строки ARC-16 ровно одна: `ARC-16: вход графа scripts/open-school.graph.ts доходит до реализации: runners/assembly/src/index.ts импортирует backend wish: @u7-scl/be-wish` (через вход `@u7-scl/assembly`; через `@u7-scl/assembly/school` — нет: мост);
    4. ARC-08 — строки ARC-08 ровно одна, в `runners/u7-bot/tests/helper.ts` (раннер целиком, план п. 10).

    Red: импорт `OpenSchoolArch` из `./domain-arch` не существует. На эталоне — 5/5 за 0,2 с.
- **Т-2. `scripts/arch-check.test.ts`** (7 → 6):
  - удалить `describe('assemblyPackages: ARC-06 (D-53)')`;
  - «зарегистрированные приложения»: без строки `arch:check example: нарушений — 0`; «конфиг проверок…»: `ARCH_APPS.map(def.name)` → `['open-school']`, `ARCH_APPS[0]` — `{ def: OpenSchoolAppDef, entry: 'contract' }`;
  - «граф dependsOn домена»: граф — `Object.fromEntries(OpenSchoolAppDef.modules.map((m) => [m.name, normalize(m).dependsOn]))` (`normalize` из `dmg-core/graph`), ожидание прежнее;
  - «репозиторий — без нарушений домена и долга» → «…долга и кода UI»: `expect(await runProjectChecks()).toEqual([])`;
  - сцены UI-правил (CH-02/TG-05, UI-05) — без изменений (спред `DomainArch` в 0.8.0 работает).

  Red: `arch-check.ts` не загружается (снят `domain-check.ts`), `runProjectChecks` нет.
- **Т-3. `scripts/ui-code-scanner.test.ts`** (13 → 14): перенести «многострочный import и export from разбираются» (`domain-check.test.ts:143`) как случай сканера — в `describe` пакета набора: текст `"import {\n  A,\n  B,\n} from '@u7-scl/assembly';\nexport * from 'grammy';"` в `PKG` → 2 строки, `at(lines, PKG, 4)` со спецификатором `@u7-scl/assembly`, `at(lines, PKG, 5)` — `grammy`. Разбор тот же (регулярка переезжает без правок) — тест зелёный сразу: это перенос, не red.
- **Т-4. Сверка таблицы TST-08** (ниже) с удалёнными Скриптом 2 файлами: у каждого теста — строка; непокрытое — в отчёт (эскалация, а не правка таблицы).

### Шаг 4 — автор (Opus, high)

- **О-1. `scripts/domain-arch.ts`** — по решению 1. Снять `readdirSync`, `ASSEMBLY`, `RUNNERS`, `layout.module`, `root`. JSDoc класса — 3–4 строки (CODE-04): что за места и почему бот целиком и набор — раннером (D-OS-6, D-OS-1); шапка файла — D-107, D-108, D-111 пакета.
- **О-2. `scripts/arch-check.ts`** — по решению 2:
  - импорты: `Glob` (bun), `type ArchApp, DebtChecker, type DebtLayout, RULES_DOC, reportArchCheck` (`dmg-core/arch`), `DEBT_MD, DomainArch`, `UiCodeScanner`;
  - `ARCH_APPS = [DomainArch]`; `DEBT_LAYOUT.code` — globs прежнего `SOURCE_GLOBS`, `exclude` — `scripts/**/*.test.ts`; `DEBT_CHECKER`, `ASSEMBLY_DIR`, `runnerPackages` — как были (карта `runners/<r>/` → имя пакета без сборки — вход `UiCodeScanner`, заметка Ф3);
  - `export async function runProjectChecks(root = '.'): Promise<string[]>` — `const input = await DebtChecker.read(root, DEBT_LAYOUT)`; `[...DEBT_CHECKER.report(input), ...new UiCodeScanner(await runnerPackages(root)).check(input.code)]`;
  - `import.meta.main` — как было, с `runProjectChecks` и строкой `arch:check project: нарушений — N`.
- **О-3. `scripts/ui-code-scanner.ts`:** `type DomainFile` → `type SourceFile` из `dmg-core/arch` (та же форма `{ path, text }`); `importsOf` — функция модуля (не экспорт), регулярка `IMPORT_RE` — из `domain-check.ts:28-29` без изменений, возвращает `{ spec, line }`. Поведение сканера прежнее (14/14).
- **О-4. `scripts/gen-e2e.e2e.ts` — временная копия проекта** (Т-6). Структура:
  - `TempDir.create('u7-gen-e2e-')` (`dmg-core/testing`), `dispose` в `afterAll`;
  - копия: `package.json`, `tsconfig.json`, `dmg-core.json`, `conductor/debt/code.md`; `biome.json` с `vcs: undefined` (в копии нет git — как `lint-rules.test.ts`); пакеты `platform/*`, `backend/*` целиком без `node_modules` (`cpSync` с `filter`); `runners/assembly/package.json` и пустой `runners/assembly/src`; каталоги `runners/u7-bot`, `ui/open-school/src`, `scripts` и `scripts/open-school.graph.ts` = `export {};\n` (места `OpenSchoolArch`; поставщиков UI в копии нет);
  - `node_modules` копии — ссылки: `dmg-core`, `valibot`, `@valibot/to-json-schema`, `@types/bun`, `@types/node` → каталоги установки репо (`dirname(Bun.resolveSync('<dep>/package.json', REPO))`); `@u7-scl/<имя>` → каталоги пакетов копии (имя — из их `package.json`);
  - генератор: `bun <копия>/node_modules/dmg-core/src/cli/main.ts gen <шаг> --write` с `cwd` копии; шаги — module `genprobe`, aggregate `genprobe.probe`, uc `create-probe`, `complete-probe`, er `react-probe`, job `sweep-probes`, dcs `progress`, dqs `navigation` (агрегат `probe` — расхождение 13);
  - после `gen module` — ссылка `node_modules/@u7-scl/be-genprobe` → `backend/genprobe` («как после `bun install`»);
  - тесты (5, как были по смыслу): biome чист (`biome check` каталогов среза, бинарь репо), `tsc --noEmit` копии чист, `bun test` каталогов среза — `0 fail`, `ArchChecker.of({ ...(await OpenSchoolArch.at(копия)), def: <OpenSchoolAppDef копии после gen>, providers: [] }).check()` → `[]`, «gen module: Def — в `AppDef`, `@u7-scl/be-genprobe` — `workspace:*` в `runners/assembly/package.json` копии»;
  - шапка: копия и ссылки, рабочее дерево не меняется (ловушка K-20261027-dk6e снята). На эталоне — 5/5 за 2,2 с.
- **О-5. Документы** (их читают агенты Ф5; остальное — Ф6), затем `bun run agents:sync`:
  - `conductor/architecture/rules.md`:
    - `:16` «Что блокирует»: снять «Lint ARC-06 — ранний `warn`, `arch:check` по ARC-06/07/08 — `error`» → «ARC-04/06/07/08, ARC-13…16 — `arch:check` (`LayerChecker`, `UnitChecker` пакета); CODE-02 на старом коде раннеров не включён — `C-DEBT-60`»;
    - `:23` ARC-04: вместо «в `scripts/` полный вход модуля — только в Месте записи долга» — «файлы вне слоёв (`scripts/`, вход графа) — тоже только `contract`; отступлений у правил фреймворка нет (D-111)»;
    - `:24-26` ARC-06/07/08 — по 0.8.0: проверяющий слоёв, каталоги — `gen` (`OpenSchoolArch`), без масок lint и `DomainArch.root`; раннеры — `runners/u7-bot` целиком и `ui/open-school/src` (до Ф5);
    - новые строки: ARC-13 (каталог на месте `{m}` без модуля), ARC-14…16 (единицы — `workspaces`; раннер бота без поверхности — `exports: {}`; вход графа — `scripts/open-school.graph.ts`, мост `@u7-scl/assembly/school` до раскладки фронта);
  - `conductor/architecture/naming.md:20` — `gen:e2e` во временной копии (ссылки `node_modules`, срез `genprobe`), не в настоящих каталогах; `:39` — `gen module` при `gen.package` сам пишет `@u7-scl/be-<m>` в `runners/assembly/package.json`; фабрику в `U7App` — руками (маркеров в `u7-app.ts` нет); маски ARC-06/07 в `biome.json` больше не пополняются — объявление держит ARC-14;
  - `.agents-core/roles/dmg-ui-author.md:39` — «`dmg-ui` — только по входам» держат `tsc` (подпуть мимо `exports` — TS2307) и ARC-15; `PackageEntries` нет.

## Было → станет

**Проверки `arch:check`**

| Было (`scripts/`) | Станет |
|---|---|
| `domain-arch.ts:13-47` — `DomainArch = { ...OpenSchoolGraph, layout: (m) => layout.module(m), entry, root: runners/assembly/src, runners: runners/*/src без сборки + ui/*/src }` | `OpenSchoolArch.at(root)` — `project`, `layout: GenLayout.dirs()`, `runners: [runners/u7-bot, ui/open-school/src]`, `graphEntry`, `debt`; `DomainArch = await OpenSchoolArch.at(<репо>)` |
| `arch-check.ts:41` — `ARCH_APPS = [ExampleArch, DomainArch]` | `[DomainArch]` |
| `arch-check.ts:162-183` — `runDomainCheck`: `defsOf`, `checkContractImports`, `checkDomainDirs`, `checkDomainGraph`, `checkDomainImports`, `checkModuleImports`, долг, `PackageEntries`, `UiCodeScanner` | `runProjectChecks`: `DebtChecker` + `UiCodeScanner` по `DebtChecker.read(...).code` |
| `domain-check.ts` (248 строк) | удалён; `importsOf` — в `ui-code-scanner.ts` |
| `package-entries.ts` (81 строка) | удалён (Т-3) |
| `gen-e2e.e2e.ts` — срез в настоящих каталогах, `LAYOUT.module` (`:27`) | временная копия со ссылками `node_modules` (О-4) |

**Конфиги и пакеты**

| Файл:строка | Было | Станет |
|---|---|---|
| 13 `package.json` | `dmg-core.git#v0.6.4` | `#v0.8.0`; `dmg-ui#v0.5.1` (3) — без изменений |
| `dmg-core.json:15-20` | `domain`, `app`, `domainImport`, `appDef` | `kernel: platform/kernel/src`, `domain`, `backend: backend/{m}/src`, `assembly: runners/assembly/src`, `domainImport`, `package: @u7-scl/be-{m}`, `appDef` |
| `runners/assembly/package.json:14-17` | `exports` `.`, `./testing` | плюс `./school` → `./src/school/index.ts` (мост ARC-16) |
| `runners/u7-bot/package.json:4-6` | `exports` нет | `"exports": {}` (Т-9) |
| `runners/u7-bot/src/ui/bot/open-school-bot.graph.ts:5` | `TEST_SCHOOL` из `@u7-scl/assembly` | из `@u7-scl/assembly/school` |
| `AGENTS.md` (вставка `dmg-core`), `.agents-core/**`, `.claude/agents/*`, `.pi/{agents,skills}/**` | `dmg-core@0.6.4`, «платформа» | `dmg-core@0.8.0`, «фреймворк» (`dmg:sync`, `agents:sync`) |

**Линтер** (`biome.json`: 30 override → 23)

| Было | Станет |
|---|---|
| свои: `:39` тесты, `:56` бот `noNonNullAssertion`, `:66,75` `data/`, `:101` `authoring/*`, `:173,205` D-OS-1 набора | те же, первыми |
| `:117` ARC-02 + DOM-01 `@u7-scl/domain/*/state` домена; `:153` ARC-02 kernel; `:241` policy/rules/dcs | карта: ARC-02 kernel, ARC-02 домена (+ `!@u7-scl/domain/**`), ARC-02 + DOM-01 policy/rules/dcs (+ то же); DOM-01 `…/state` домена снят (расхождение 10) |
| `:279-594` ARC-06 × 7, `:595` ARC-07, `:647` ARC-08 | сняты — `LayerChecker` |
| `:674` DOM-14 домен + kernel, `:736` DOM-11 | карта DOM-14 (+ `platform/kernel/src/**`), DOM-11 |
| — | карта DOM-01 и TST-07 на `backend/*/src`, `runners/assembly/src` (TST-07 + `!**/*.fixture.ts`, `!**/*.test-kit.ts`) |
| `:678` CODE-02 — домен, kernel, `ui/*/src`, `runners/*/src/ui` | карта (`platform/*/src`, `backend/*/src`, `runners/*/src`) + `ui/*/src/**` − каталоги `C-DEBT-60` |
| `:690` ARC-09, `:701` DOM-12, `:707,723` DOM-17, `:742,756,774` ERR-01, API-02, API-07, API-05 | карта (только `*/src`, без тестов); ARC-09 + `ui/*/src`; DOM-17 + `authoring/*/src` (+ `scripts/**` у `state-uow`) |

`f4-biome-map.ts` на 962 файлах: снято ARC-06 (228), ARC-07 (24), ARC-08 (315), DOM-01 `…/state` (196 файлов домена), API-05/DOM-17 на тестах и вне `src` (365/31/31) — все ожидаемы; добавлено DOM-01 (137), TST-07 (116), API-07 (68 UC домена), CODE-02 (161), DOM-12 (293).

**Фикстуры линтера** (`lint-rules` 40 → 36): удалены `backend/user/src/arc-06`, `runners/assembly/src/arc-07-{app,domain,entry}`, `runners/u7-bot/src/arc-08`, `platform/domain/src/m/task.events`; новые `backend/wish/src/tst-07` (`TST-07 error`, правило карты на реализации), `platform/kernel/src/dom-14` (`DOM-14 error`, расширение проекта). Расширения ARC-02 (`@u7-scl/domain/**`), TST-07 (`*.fixture.ts`) и CODE-02 (`C-DEBT-60`) фикстур не получают: их держит настоящий код (48, 25 и 265 мест — снимешь расширение, `lint` красный).

**Долг:** `C-DEBT-60` (текст — ниже, вписывает Скрипт 2).

## Сохраняемое поведение

- Бот, данные, граф, капсула — без изменений: код `platform/**`, `backend/**`, `runners/**`, `ui/**` меняется одной строкой импорта (`open-school-bot.graph.ts:5`); `graph-diff` против Ф0 — 0; капсула 8/8.
- `arch:check` строже, не слабее: каждая снятая проверка — строкой таблицы TST-08 с мутацией; единственный пробел — В-1.
- `UiCodeScanner` — прежние правила и строки (14/14); вход — те же файлы (globs раскладки долга = прежний `SOURCE_GLOBS`).
- Время: `bun test` 16,7 с (Ф0 16,9), `check` 24 с (Ф0 26), `gen:e2e` 2,2 с.
- **Тесты, закрепляющие состав:**
  - `scripts/arch-check.test.ts:20-38` — имена `ARCH_APPS` и строки отчёта (Т-2);
  - `scripts/arch-check.test.ts:50-62` — граф `dependsOn` домена (Т-2, ожидание прежнее);
  - `scripts/lint-rules.test.ts` — число тестов = число фикстур (40 → 36);
  - `scripts/domain-arch.test.ts` — каталоги `gen` (Т-1);
  - `scripts/open-school.graph.test.ts` — узлы UI (без изменений; провайдер версии `dmg-core` в графе — 0.8.0, `graph-diff` версии не сравнивает).

  Тестов вне `scripts/`, перечисляющих проверки или `exports` пакетов, нет (`rg "domain-check|package-entries|assemblyPackages|runDomainCheck" -g '*.test.ts'` на копии — пусто).

**Судьба тестов (TST-08)**

Мутации — `f4-mutations.ts` (номер в скобках), все на копии ловятся, кроме (9).

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `domain-check`: «корень модуля из dependsOn без подпути», «подпуть index чужого модуля» (`:18,31`) | удалены | чужой модуль домена мимо `contract` → ARC-04 `LayerChecker` (7) |
| `domain-check`: «импорт модуля вне dependsOn» (`:43`) | удалён | → ARC-04, `others: 'dependsOn'` (6) |
| `domain-check`: «внутренности чужого модуля», «/state не публичный» (`:52,84`) | удалены | относительный путь — ARC-04 (7); `@u7-scl/domain/<m>/state` не разрешается (`exports`) — TS2307 |
| `domain-check`: «contract публичным» пакетом и относительно, «kernel — любому модулю» (`:64,74,153`) | удалены | разрешённые импорты: `contract` пакетом и `kernel` — настоящий код домена (`stream.module.ts:1`, `user.state.ts`) и `arch-check.test.ts` «без нарушений»; `contract` относительным путём в домене не встречается — покрывает тест `LayerChecker` пакета (уточнено по ревью) |
| `domain-check`: «прикладной пакет модуля», «ui / infra / apps», «@u7-scl/assembly, маркер DEBT не спасает» (`:96,108,121`) | удалены | lint ARC-02 (белый список домена, фикстура `platform/domain/src/m/arc-02`; 17), `arch:check` ARC-14 и ARC-02 по пути (8, 16); у правил фреймворка отступлений нет (D-111) |
| `domain-check`: «core без маркера DEBT — не ошибка» (`:133`) | удалён | отменённое поведение: пакета `@u7-scl/core` нет (Ф3) |
| `domain-check`: «многострочный import и export from» (`:143`) | перенесён | разбор переехал в `UiCodeScanner` → `ui-code-scanner.test.ts` (Т-3); разбор слоёв — `SourceScan` пакета |
| `domain-check`: «подпуть kernel — ARC-06 с понятным сообщением» (`:163`) | удалён | lint ARC-02 (`!@u7-scl/kernel` — только вход; 17) и ARC-15 «мимо exports» (16) |
| `domain-check`: «файлы вне platform/domain/src/<m>/ игнорируются», «файлы вне backend/ не проверяются» (`:176,250`) | удалены | охват снятых функций |
| `domain-check`: «testing чужого модуля из dependsOn», «testing модуля на Def» (`:185,192`) | удалены | тестовый код видит `testing` там же, где `contract` (D-70, `LayerChecker`); настоящие тесты и `*.fixture.ts` реализаций — «без нарушений» |
| `domain-check`: «пакет нового раннера из списка», «корень сборки — ARC-06», «раннеры пакетом и относительным путём» (`:204,223,236`) | удалены | реализация → сборка/раннер — ARC-06 по каталогу цели, плюс ARC-14/ARC-15 (10); каталог нового раннера вне `ArchApp.runners` — файл вне слоёв: импорт в него из слоя — тоже нарушение с ID слоя (D-107) |
| `domain-check`: «платформа, домен и пакеты модулей — без нарушений» (`:213`) | удалён | настоящий код реализаций — «без нарушений» |
| `domain-check`: `checkDomainGraph` — «DAG», «цикл — ARC-05 с путём», «неизвестный модуль» (`:259,263,269`) | удалены | цикл — `DefChecker` ARC-05 (`def-checker.ts:430` пакета) в `ArchChecker.of`; модуль из `dependsOn` вне состава — `AppDefChecker` (`app-def-checker.ts:74-84`) |
| `domain-check`: `domainGraphOf` «прямые зависимости» (`:293`) | удалён | помощник снят; граф домена — `arch-check.test.ts` через `normalize` (Т-2) |
| `domain-check`: `checkDomainDirs` — «каждый каталог — модуль», «каталог без ModuleDef» (`:304,308`) | удалены | ARC-13 «каталог по шаблону без модуля» (D-111; 13, 18) |
| `domain-check`: `checkContractImports` — «модуль на Def снаружи», «state, export from и import()» (`:320,346`) | удалены | ARC-08 раннеров (код и тесты) и набора UI, ARC-07 сборки, ARC-04 реализаций (11, 12, 14); `export … from` и `import()` — `SourceScan` пакета |
| `domain-check`: «свой домен и свой прикладной пакет — через index» (`:334`) | удалён | реализация видит свой модуль через `index` и `contract` (`layers.md` §2 пакета); настоящий код — «без нарушений» |
| `domain-check`: «scripts/ — вне ARC-04: полный вход разрешён» (`:359`) | удалён | отменённое поведение: файл вне слоёв — только `contract` (D-107), отступлений нет (D-111); в `scripts/` таких импортов нет |
| `domain-check`: файлы приложения домена — «AppDef и вход пакета…», «корень домена и файлы вне домена…» (`:378,416`) | удалены | настоящие `open-school.app.ts`, `index.ts`, `scripts/*` — «без нарушений» |
| `domain-check`: «файл приложения: чужой модуль только через contract», «неизвестный каталог» (`:392,427`) | удалены | ARC-04 и ARC-13 (18) |
| `domain-check`: «файл модуля импортирует корень пакета домена — ARC-04» (`:404`) | удалён | **не покрыто 0.8.0** — В-1; мутация (9) помечена `gap` |
| `package-entries` (7) | удалены | подпуть `dmg-ui` мимо `exports` — `tsc` TS2307; относительный путь в `node_modules/dmg-ui` из единицы — ARC-15; из `scripts/` — не покрыто (скрипт корня вне единиц, путь ломается громко); `import 'dmg-ui/x'` ради побочного эффекта — `tsc` не проверяет, падает при загрузке; разбор `exports` и «похожее имя» — снятый класс |
| `arch-check`: `assemblyPackages` (`:41`) | удалён | помощник `checkModuleImports`; ARC-06 по каталогу цели (10) |
| `arch-check`: «зарегистрированные приложения», «конфиг проверок», «граф dependsOn», «репозиторий без нарушений» | переписаны | Т-2: без `ExampleArch` (дубль теста пакета), граф через `normalize`, `runProjectChecks` |
| `domain-arch`: «раскладка проекта» | переписан | `layout` — `FrameworkDirs` из `gen` (Т-1) |
| `domain-arch`: «фикстура: раннер импортирует прикладной пакет — ARC-08» | переписан | каталог раннера вне `project` в 0.8.0 — исключение `LayerMap`; → Monorepo: тест раннера бота → ARC-08 (Т-1) |
| `lint-rules`: `backend/user/src/arc-06`, `runners/assembly/src/arc-07-{app,domain,entry}`, `runners/u7-bot/src/arc-08` | удалены | override сняты; ARC-06/07/08 — `LayerChecker` (14); `@u7-scl/be-user/infra` из раннера — ARC-14, после объявления — ARC-15 (входа `./infra` у `be-user` нет); разрешимый подпуть (`@u7-scl/be-wish/infra`) — ARC-08 |
| `lint-rules`: `platform/domain/src/m/task.events` (DOM-01 `@u7-scl/domain/user/state`) | удалён | недостижимый запрет: такого входа нет (TS2307, расхождение 10) |
| — | новые | `lint-rules`: `backend/wish/src/tst-07`, `platform/kernel/src/dom-14`; `domain-arch`: ARC-14, ARC-15, ARC-16 (мост), ARC-08 на мини-монорепо (Т-1); `ui-code-scanner`: многострочный импорт (перенос) |

Итог: **3725 → 3680** (−37 `domain-check`, −7 `package-entries`, −1 `assemblyPackages`, −6 фикстур линтера; +2 фикстуры, +3 `domain-arch`, +1 перенос в сканер). Рост проверок без роста тестов: ARC-13…16 и слои — тесты пакета.

## Внешние зависимости

- `dmg-core` 0.8.0:
  - `ArchApp` = `GraphApp & LayerPlaces & UnitPlaces & DebtPlaces` (`src/arch/arch-checker.ts:24`, `layer-checker.types.ts`, `unit-checker.types.ts`, `deviation-registry.types.ts`);
  - `GenLayout.read(root).dirs()` (`src/gen/layout.ts:200-208`; ключи `gen` — `:37-45`, `gen.app` — ошибка с новым именем `:48-51`);
  - `LayerChecker`, `UnitChecker` (`unit-checker.ts`: ARC-16 (а) `:64-81`, ARC-15 `:121-182`, ARC-16 (б) `:185-215`), `DefChecker` ARC-05, `AppDefChecker`, `DebtChecker`, `SourceFile`;
  - `Monorepo`, `TempDir` (`dmg-core/testing`); `LintMap.monorepo` — только в скрипте оркестратора (путь в `node_modules`, не вход пакета);
  - `dmg:sync` — роли и скил 0.8.0.
- `dmg-ui` 0.5.1 — без изменений (С-1): берёт из `dmg-core` корень, `/app`, `/graph`.
- Bun 1.4.4: установка в репо — hoisted (`node_modules/.bun` нет), ARC-14 — по спецификатору, ARC-15 — по разрешению; `exports: {}` — подпуть по имени не разрешается (`Bun.resolveSync`, `tsc` — TS2307).
- Новых `dependsOn`, межмодульных вызовов, контрактов нет. Новых npm-зависимостей нет.

## Решённые вопросы

Стратегический — один (В-1, ниже). Тактические решены по рекомендации `dmg-tech-lead`:

- **Т-1. `OpenSchoolArch.at(root)` вместо константы** — одно приложение для репо, мини-монорепо теста и копии `gen:e2e`; места — от корня. *Переиграть:* константа `DomainArch` и копия полей в тесте/e2e.
- **Т-2. `ui/open-school/src` — в `runners`** до Ф5 (план): слоя фронта в 0.5.1 нет; набор вне слоёв видел бы реализации свободно. *Переиграть:* — (Ф5 переносит набор в `platform/ui` и `frontend/*`).
- **Т-3. `PackageEntries` снимается** (расхождение 4). *Переиграть:* вернуть `scripts/package-entries{,.test}.ts` из истории и вызов в `runProjectChecks`.
- **Т-4. `ExampleArch`, `defsOf`, `readPackageSources` сняты** (расхождение 5). *Переиграть:* строка в `ARCH_APPS`.
- **Т-5. Мост ARC-16 — вход `@u7-scl/assembly/school`** (план п. 6). *Переиграть:* фикстура фактов в описании фронта (Ф5).
- **Т-6. `gen:e2e` — временная копия со ссылками, не `Monorepo`** (расхождение 3). *Переиграть:* e2e только `gen aggregate`/`gen uc` на существующем модуле в настоящих каталогах (план п. 13).
- **Т-7. Расширения карты линтера** (расхождения 7–8): `!@u7-scl/domain/**` у ARC-02 домена (48 импортов по имени пакета; границу держит ARC-04), DOM-14 на `kernel`, `ui/*/src` у ARC-09 и CODE-02 (до Ф5), DOM-17 на `authoring`/`scripts`. *Переиграть:* домен на относительные импорты (48 строк скриптом) и чистая карта.
- **Т-8. CODE-02 на старом коде раннеров не включается, `C-DEBT-60`** (265 мест, 46 файлов). *Переиграть:* замена `#x` → `private x` скриптом отдельным треком и снятие исключений.
- **Т-9. `"exports": {}` у раннера бота** (расхождение 11). *Переиграть:* снять поле — подпути снова разрешаются, держит только `UiCodeScanner`.
- **Т-10. `scripts/agent-gate.test.ts` не трогается:** `core`/`platform/core` — имена-примеры топологии гейта; замена на `kernel` меняет порядок в ожидании `loadWorkspaces` (`:377`, проверено) — правка утверждения ради имени. Критерий Ф3 «`@u7-scl/core` в `*.ts` пуст» — с этим исключением навсегда. *Переиграть:* `core` → `be-app` (порядок сортировки прежний), 1 `sed`.
- **Т-11. Фикстуры линтера** — только на правила без опоры в настоящем коде (TST-07 на реализации, DOM-14 на kernel); расширения ARC-02/TST-07/CODE-02 держит код. *Переиграть:* по фикстуре на расширение (+3 теста).
- **Т-12. Один коммит кода** после зелёного гейта (шаги 1–4), документы — вторым. *Переиграть:* коммит Скрипта 1 отдельно (красный гейт: `tsc` в трёх файлах).
- **Т-13. D-OS в Ф4 нет:** решения фазы — применение Р-7/Р-8 и тактика (здесь); знание для агентов — в `rules.md`/`naming.md` (О-5). Фронт получает D-OS-7, как в плане. *Переиграть:* D-OS-7 «проверки проекта на 0.8.0», фронт — D-OS-8.

**В план и spec (оркестратору):** Ф4 — строка моделей (версия — скрипт, flash не нужен), задача «Версия»; «Решено без вопроса» п. 9 (`PackageEntries`, `ExampleArch` сняты), п. 13 (`gen:e2e` — копия; `Monorepo` — в red-тестах); spec Р-8 (`gen:e2e`), Р-7 (`package-entries.ts` — снят как дубль `tsc`/ARC-15); критерий Ф3 «`@u7-scl/core` в `*.ts`» — исключение `scripts/agent-gate.test.ts` бессрочно (Т-10); Ф5 — снять мост (`exports["./school"]`, импорт графа), `ui/open-school/src` из `runners`, `ui/*/src` из override ARC-09/CODE-02 (`f4-biome.ts`, блок 2).

## Стратегические вопросы

**В-1. Модуль домена импортирует корень домена (`AppDef`) — `arch:check` 0.8.0 этого не видит.**
- *Для кого важно:* программист (через `AppDef` модуль достаёт Def любого модуля мимо `dependsOn`, образуется цикл модулей); платформа (правило D-45, которое проект держал своей проверкой, в общем проверяющем слоёв отсутствует).
- *Симптом:* `platform/domain/src/wish/zz.ts` с `import { OpenSchoolAppDef } from '@u7-scl/domain'` — `arch:check` чист (мутация 9). Было — ARC-04 (`domain-check.ts:108-116`, тест `:404`).
- *Место в пакете:* `LayerChecker` — корень домена относится к слою `domain` (D-107, `decisions.md:43`; `layer-map.ts:398`), импорт внутри слоя свободен.
- *Варианты:*
  - **A (рекомендую)** — патч `dmg-core` 0.8.1: в `LayerChecker` файл модуля домена не импортирует файлы корня домена (ARC-04, «модуль не импортирует корень домена»), тест в `layer-checker.test.ts`; вместе с Д-1. Ф4 идёт без ожидания: пробел — мутацией 9 (`gap`); подъём тега — в Ф5 или до Ф8, мутация 9 переходит в «ок».
  - B — принять пробел: держит ревью.
  - C — оставить в проекте узкую проверку (одна функция от `checkDomainImports`) до патча — второй проверяющий слоёв рядом с пакетом (против Р-7 и D-107).
- *Без ответа:* A — исправить дёшево (патч пакета и тег), данных и выкатки не касается.
- **Решено (2026-11-25, `q_910v7jb6lk`, по таймауту): A.** Патч `dmg-core` 0.8.1 (В-1 + Д-1) — задача Ф5; тег и push пакета — по ответу Нурболата без таймаута.

**Способ переноса прототипа (вопрос Нурболата, тот же `q_910v7jb6lk`, по таймауту): A.** `dmg-test-designer` пишет red-тесты независимо (патч не читает); оркестратор показывает red, затем накладывает код из `reference-author.patch` (без его тестов); автор Opus — только при расхождении патча с тестами или брифом. Переиграть: автор заново по TDD, как в Ф3.

## Дефекты пакета

**Д-1. Карта линтера: TST-07 (и прочие строки) исключают только `*.test.ts`, а тестовый код D-70 — ещё `*.fixture.ts`, `*.test-kit.ts`.**
- *Симптом:* `biome check` проекта на карте `monorepo` — 25 ложных `TST-07` в `backend/*/src/**/*-uc.fixture.ts` (`import … from 'dmg-core/testing'`); `arch:check` эти файлы считает тестовыми.
- *Место:* `src/cli/scaffold/lint-map.ts:12` (`NOT_TESTS`), строка TST-07 `:139-158`; противоречит `src/arch/source-scan.ts:6` (`TEST_FILE`) и `docs/reference/rules.md:147` (TST-07: тестовый код — `*.test.ts`, `*.fixture.ts`, `*.test-kit.ts`, фейки, `tests/`). Свой `biome.json` пакета обходит это руками (`!src/app/app.fixture.ts`, `biome.json:252`).
- *Правка:* исключения тестового кода карты — `!**/*.test.ts`, `!**/*.fixture.ts`, `!**/*.test-kit.ts` (хотя бы у DOM-01/TST-07 реализаций); фикстура `*.fixture.ts` с `dmg-core/testing` в `project-scaffold.e2e.test.ts` («карта линтера … срабатывает»); строка в «Карта линтера» `rules.md`.
- *В проекте сейчас:* `!**/*.fixture.ts`, `!**/*.test-kit.ts` в override TST-07 (`f4-biome.ts`, блок 2); снимается с патчем.

## Текст долга (`conductor/debt/code.md`; вписывает Скрипт 2)

```
### C-DEBT-60: CODE-02 не включён на старом коде раннеров
- **Место:** `runners/u7-bot/src/controllers/**`, `runners/u7-bot/src/core/**`, `runners/u7-bot/src/infra/**`, `runners/u7-bot/src/legacy-ui/**`, `runners/assembly/src/**` — `#private` и `public` в классах (46 файлов, 265 мест на 2026-11-25); override CODE-02 в `biome.json` исключает эти каталоги, хотя карта линтера `monorepo` `dmg-core` включает все `runners/*/src`
- **Признак:** `(this\.#|^\s+((static|readonly|async|get|set|override)\s+)*#)[a-zA-Z_]|^\s+public\s`
- **Корень:** `runners/*/src/**`
- **Причина:** до `dmg-core` 0.8.0 проект включал CODE-02 только на домене, kernel, наборе UI и канале бота (`runners/*/src/ui`); карта `monorepo` включает правило на весь код раннеров. Замена `#x` → `private x` — правка кода 46 файлов бота и сборки, а трек `u7-layout` переносит код без правок (spec, «Нефункциональные требования»).
- **Триггер:** первая правка класса в файле Места (его `#`/`public` заменяются, Место сужается) или снятие старого механизма UI (C-DEBT-58)
- **Критерий снятия:** в override CODE-02 нет исключений `!runners/…` — как в карте линтера; признака в Месте нет
```

Проверено на копии: `arch:check` чист; `#x` в канале (`runners/u7-bot/src/ui/bot/zz.ts`) — `ARC-12: C-DEBT-60: долг без записи — …:2` и `× CODE-02` в `biome lint`; `#x` в `runners/u7-bot/src/infra/` — CODE-02 молчит (Место).

## Правила (ID `rules.md`)

`dmg-core` 0.8.0: ARC-02 (lint kernel и домена; выход по пути — `arch:check`), ARC-04, ARC-05 (`DefChecker`), ARC-06, ARC-07, ARC-08, ARC-12 (`DebtChecker`, `ArchApp.debt`), ARC-13, ARC-14, ARC-15, ARC-16, TST-06, TST-07, TST-08, CODE-02 (`C-DEBT-60`), CODE-04; решения D-106…D-111, D-70.

Проект: D-OS-1 (`UiCodeScanner`, набор — раннером до Ф5), D-OS-4 (сборка — `gen.assembly`), D-OS-6 (бот целиком в `runners`); `conductor/architecture/rules.md` — строки ARC-04, ARC-06…08, ARC-13…16 (О-5).

## Риски

- **Пробел В-1** до патча пакета: модуль → `AppDef` машиной не держится.
- **Молчаливое ослабление линтера:** держат `f4-biome-map.ts` (962 файла, снятое — только по списку `EXPECTED_LOST`), фикстуры и настоящий код под расширениями.
- **`f4-biome.ts` читает внутренний файл пакета** (`node_modules/dmg-core/src/cli/scaffold/lint-map.ts`, не вход `exports`) — одноразовый скрипт оркестратора; при другой версии пакета `EXPECT` отказывает с кодом 1.
- **Копия `gen:e2e`** копирует `platform/*` и `backend/*` целиком: новый пакет с внешней зависимостью сверх `VENDORS` упадёт в `tsc` копии — громко, с именем пакета; правка — строка `VENDORS`.
- **Сервер (Ф8):** `bun install --frozen-lockfile` берёт `dmg-core#v0.8.0` (git); `exports: {}` бота точку входа `runners/u7-bot/src/main.ts` (pm2, путь) не затрагивает.
- **`f4-biome-map.ts` видит правила, а не шаблоны внутри них** (ревью): белый список ARC-02 `kernel` из карты допускает `..`/`../**`, прежний — нет; выход `kernel` → домен ловит `LayerChecker` (ARC-02, ARC-15 — мутация ревьюера). В Ф5 — мутация «kernel → домен относительным путём» в набор.
- **`OpenSchoolArch.runners` задан списком** (ревью): новый раннер или пакет `ui/*` вне списка — вне слоёв, импорт `be-*` из него (объявленный) не ловят ни ARC-08, ни ARC-14, ни ARC-16. В Ф5 (переделка `runners`/`layers`) — собирать раннеры из `workspaces` и давать ошибку на единицу без оси.
- **Ф5:** снять мост и `ui/*/src` из override (блок 2 `f4-biome.ts`), иначе после переноса набора они станут мёртвыми шаблонами (молча).

## Документы

Срез не правит `dmg-core`: `docs:impact` не нужен. Проектные — О-5; прочее (D-OS-1, D-OS-4 — упоминания `checkModuleImports`, `AssemblyChecker`, `DomainArch.root`; `roadmap/dmg-ui-entry.md:116`) — Ф6.

## Критерии приёмки

1. `bun run check` зелёный на `dmg-core` 0.8.0; `bun test` — **3680 pass, 0 fail** (таблица TST-08 — в `summary.md`); `lint-rules` — 36; `gen:e2e` — 5/5; `grep -c '"version": "0.8.0"' node_modules/dmg-core/package.json` → 1.
2. Версия и `gen`:
   - `git grep -c 'dmg-core.git#v0.8.0' -- '*package.json' | wc -l` → 13; `git grep 'dmg-core.git#v0.6' -- '*package.json'` → пусто; `dmg-ui.git#v0.5.1` — 3;
   - `bun -e 'console.log(Object.keys((await Bun.file("dmg-core.json").json()).gen).join())'` → `kernel,domain,backend,assembly,domainImport,package,appDef`;
   - `bun run dmg:check` и `bun run agents:check` чисты; `grep -c 'dmg-core@0.8.0' AGENTS.md` → 1.
3. Снятые проверки:
   - `test ! -e scripts/domain-check.ts -a ! -e scripts/package-entries.ts`;
   - `rg -n "domain-check|package-entries|assemblyPackages|readAppSources|runDomainCheck|checkDomain|checkModuleImports|checkContractImports|ExampleArch|layout\.module|DomainArch\.root" scripts runners platform backend ui -g '*.ts'` → пусто.
4. `bun run arch:check` → `arch:check open-school: нарушений — 0`, `arch:check: нарушений нет`, `arch:check project: нарушений — 0`.
5. Мутации: `bun f4-mutations.ts .` → «мутаций с промахом: 0» (17 × «ок», 9 — «пробел»); в том числе ARC-14 (1), ARC-15 (2, 3), ARC-16 (4 — мост снят: 7 строк `runners/assembly/src/u7-app.ts импортирует backend …`; 5 — `package.json` домена). `git status --porcelain --untracked-files=all | grep zz-mut` → пусто.
6. Линтер:
   - `bun f4-biome-map.ts . <sha до Ф4>` → «неожиданно снятых: 0»;
   - `rg -c '"ARC-0[678]:' biome.json` → пусто; `rg -c 'be-course|be-wish' biome.json` → пусто;
   - `bun -e 'const c=await Bun.file("biome.json").json(); console.log(c.overrides.length)'` → 23.
7. Мост и раннер:
   - `rg -n "from '@u7-scl/assembly'" runners/u7-bot/src/ui/bot/open-school-bot.graph.ts` → пусто; `… '@u7-scl/assembly/school'` — 1;
   - `bun -e 'console.log(JSON.stringify((await Bun.file("runners/u7-bot/package.json").json()).exports))'` → `{}`;
   - `bun -e "await import('@u7-scl/assembly/school')"` — без ошибки.
8. ARC-14 по пакетам: `bun f3-deps.ts .` (бриф Ф3) → 14 × «ок».
9. `C-DEBT-60` в реестре, «Последний выданный ID: C-DEBT-60»; `DebtChecker` чист (критерий 4).
10. `graph-diff` против Ф0 — 0 (команда — «Рамка» плана); `bun test runners/u7-bot/tests/data-capsule.test.ts` — 8/8.
11. Код вне `scripts/` — только `open-school-bot.graph.ts:5`: `git diff --stat <sha до Ф4> -- platform backend runners ui ':!*package.json'` → один файл, 1 строка.
12. Документы О-5 и `agents:check` чист; `rg -n "checkModuleImports|DomainArch\.root|маски ARC-06" conductor/architecture/{rules,naming}.md` → пусто.

---

## Приложение: скрипты (оркестратор кладёт в scratchpad сессии)

Эталон шагов 3–4 (код и тесты, прогнанные на двух клонах) — `f4/reference-author.patch` в scratchpad брифа; для сверки ревьюером и оркестратором, а не для копирования ролями.

### Скрипт 1 — версия (`bash f4-version.sh <корень>`)

```bash
#!/usr/bin/env bash
# Ф4 u7-layout, шаг 1: dmg-core 0.8.0 (dmg-ui 0.5.1 остаётся), секция gen по ключам 0.8.0, установка, копии агентов.
#   bash f4-version.sh <корень репо>
# После шага красные по природе: tsc — scripts/domain-arch{,.test}.ts, scripts/gen-e2e.e2e.ts (GenLayout.module снят, D-106);
# arch:check — DomainArch.layout. Их чинят шаги 3–4 брифа.
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- '*package.json' dmg-core.json bun.lock)" \
  || { echo "незакоммиченные правки в package.json/dmg-core.json/bun.lock — стоп"; exit 1; }
# --- 1. версия во всех package.json (13: корень, platform/*, backend/*, runners/*, ui/*)
files=$(git ls-files '*package.json' | xargs grep -l 'dmg-core.git#v0.6.4')
test "$(echo "$files" | wc -l)" = 13 || { echo "ожидалось 13 package.json с #v0.6.4:"; echo "$files"; exit 1; }
echo "$files" | xargs sed -i 's/dmg-core\.git#v0\.6\.4/dmg-core.git#v0.8.0/'
test -z "$(git grep -l 'dmg-core.git#v0.6' -- '*package.json')"
test "$(git grep -c 'dmg-ui.git#v0.5.1' -- '*package.json' | wc -l)" = 3
# --- 2. dmg-core.json: gen по ключам 0.8.0 (D-106: app → backend; kernel, assembly, package — новые)
bun -e '
const p = "dmg-core.json"; const j = await Bun.file(p).json();
const old = j.gen;
if (old.app !== "backend/{m}/src" || old.domain !== "platform/domain/src/{m}") throw new Error("gen не тот: " + JSON.stringify(old));
j.gen = {
  kernel: "platform/kernel/src",
  domain: old.domain,
  backend: old.app,
  assembly: "runners/assembly/src",
  domainImport: old.domainImport,
  package: "@u7-scl/be-{m}",
  appDef: old.appDef,
};
await Bun.write(p, JSON.stringify(j, null, 2) + "\n");'
# --- 3. установка и копии агентов
bun install >/dev/null
grep -q '"version": "0.8.0"' node_modules/dmg-core/package.json
bun run dmg:sync >/dev/null
bun run agents:sync >/dev/null
bun run dmg:check >/dev/null && bun run agents:check >/dev/null
echo "версия: $(git status --porcelain | wc -l) файлов; dmg-core $(bun -e 'console.log((await Bun.file("node_modules/dmg-core/package.json").json()).version)')"
```

Итог на обоих клонах: `версия: 44 файлов; dmg-core 0.8.0`; `tsc` — 6 ошибок в `scripts/domain-arch.ts:43`, `scripts/domain-arch.test.ts:12`, `scripts/gen-e2e.e2e.ts:27` (`GenLayout.module` снят).

### Скрипт 2 — правки (`bash f4-edit.sh <корень> <каталог скриптов>`, после Скрипта 1)

```bash
#!/usr/bin/env bash
# Ф4 u7-layout, шаг 2: детерминированные правки — biome по карте monorepo, фикстуры линтера, снятие
# проверок Р-7 (файлы), мост ARC-16, exports раннера бота, C-DEBT-60.
#   bash f4-edit.sh <корень репо> <каталог скриптов>
# После f4-version.sh. Красные по природе до шагов 3–4: scripts/arch-check.ts и ui-code-scanner.ts
# импортируют снятый domain-check.ts. Суждение (OpenSchoolArch, arch-check, gen:e2e, тесты) — шаги 3–4.
set -euo pipefail
cd "$1"; T="$2"
# --- 1. biome.json по карте линтера monorepo (f4-biome.ts), формат
bun "$T/f4-biome.ts" "$PWD"
./node_modules/.bin/biome format --write biome.json >/dev/null
# --- 2. фикстуры линтера: ARC-06/07/08 — arch:check (LayerChecker); DOM-01 `@u7-scl/domain/*/state` — недостижим (TS2307)
git rm -q lint-fixtures/backend/user/src/arc-06.ts.txt \
  lint-fixtures/runners/assembly/src/arc-07-app.ts.txt \
  lint-fixtures/runners/assembly/src/arc-07-domain.ts.txt \
  lint-fixtures/runners/assembly/src/arc-07-entry.ts.txt \
  lint-fixtures/runners/u7-bot/src/arc-08.ts.txt \
  lint-fixtures/platform/domain/src/m/task.events.ts.txt
cat > lint-fixtures/backend/wish/src/tst-07.ts.txt <<'EOF'
// expect: TST-07 error
import { MemoryRepo } from 'dmg-core/testing';

export const a = MemoryRepo;
EOF
cat > lint-fixtures/platform/kernel/src/dom-14.ts.txt <<'EOF'
// expect: DOM-14 error
export const today = () => new Date();
EOF
# тест линтера видит и TST-* (карта 0.8.0 включает TST-07 на реализации и сборку)
sed -i 's#/^(ARC|DOM|ERR|API|CODE)-\\d+:/#/^(ARC|DOM|ERR|API|CODE|TST)-\\d+:/#; s#(rules.md: ARC, DOM, ERR, API, CODE)#(rules.md: ARC, DOM, ERR, API, CODE, TST)#' scripts/lint-rules.test.ts
test "$(grep -c 'CODE|TST)' scripts/lint-rules.test.ts)" = 1
# --- 3. Р-7: снимаемые проверки проекта и их тесты (TST-08 — таблица брифа)
git rm -q scripts/domain-check.ts scripts/domain-check.test.ts scripts/package-entries.ts scripts/package-entries.test.ts
# --- 4. мост ARC-16: факты школы во входе графа — через вход данных школы, без U7App (до Ф5)
bun -e '
const edit = async (p, f) => { const j = await Bun.file(p).json(); const r = f(j) ?? j; await Bun.write(p, JSON.stringify(r, null, 2) + "\n"); };
await edit("runners/assembly/package.json", (j) => {
  if (JSON.stringify(Object.keys(j.exports)) !== JSON.stringify([".", "./testing"])) throw new Error("exports сборки не те");
  j.exports = { ".": j.exports["."], "./school": "./src/school/index.ts", "./testing": j.exports["./testing"] };
});
// раннер бота — без поверхности: подпуть по его имени не разрешается (tsc TS2307, ARC-15)
await edit("runners/u7-bot/package.json", (j) => {
  if (j.exports !== undefined) throw new Error("у раннера уже есть exports");
  const out = {}; for (const [k, v] of Object.entries(j)) { out[k] = v; if (k === "private") out.exports = {}; } return out;
});'
sed -i "s#^import { TEST_SCHOOL } from '@u7-scl/assembly';\$#import { TEST_SCHOOL } from '@u7-scl/assembly/school';#" runners/u7-bot/src/ui/bot/open-school-bot.graph.ts
test "$(grep -c "@u7-scl/assembly/school'" runners/u7-bot/src/ui/bot/open-school-bot.graph.ts)" = 1
# --- 5. C-DEBT-60: CODE-02 не включён на старом коде раннеров (исключения override — f4-biome.ts)
sed -i 's/^\*\*Последний выданный ID:\*\* C-DEBT-59$/**Последний выданный ID:** C-DEBT-60/' conductor/debt/code.md
grep -q 'Последний выданный ID:\*\* C-DEBT-60' conductor/debt/code.md
cat >> conductor/debt/code.md <<'EOF'

### C-DEBT-60: CODE-02 не включён на старом коде раннеров
- **Место:** `runners/u7-bot/src/controllers/**`, `runners/u7-bot/src/core/**`, `runners/u7-bot/src/infra/**`, `runners/u7-bot/src/legacy-ui/**`, `runners/assembly/src/**` — `#private` и `public` в классах (46 файлов, 265 мест на 2026-11-25); override CODE-02 в `biome.json` исключает эти каталоги, хотя карта линтера `monorepo` `dmg-core` включает все `runners/*/src`
- **Признак:** `(this\.#|^\s+((static|readonly|async|get|set|override)\s+)*#)[a-zA-Z_]|^\s+public\s`
- **Корень:** `runners/*/src/**`
- **Причина:** до `dmg-core` 0.8.0 проект включал CODE-02 только на домене, kernel, наборе UI и канале бота (`runners/*/src/ui`); карта `monorepo` включает правило на весь код раннеров. Замена `#x` → `private x` — правка кода 46 файлов бота и сборки, а трек `u7-layout` переносит код без правок (spec, «Нефункциональные требования»).
- **Триггер:** первая правка класса в файле Места (его `#`/`public` заменяются, Место сужается) или снятие старого механизма UI (C-DEBT-58)
- **Критерий снятия:** в override CODE-02 нет исключений `!runners/…` — как в карте линтера; признака в Месте нет
EOF
# --- 6. ссылки workspace (exports сборки и бота)
bun install >/dev/null
./node_modules/.bin/biome check --write biome.json runners/assembly/package.json runners/u7-bot/package.json dmg-core.json >/dev/null
echo "правки: $(git status --porcelain | wc -l) файлов"
```

Итог на обоих клонах: `overrides: своих 7, карты 16`, `правки: 60 файлов`; `biome check .` чист; `f4-biome-map.ts` — 0 неожиданно снятых.

`f4-biome.ts` (вызывает шаг 1 Скрипта 2):

```ts
#!/usr/bin/env bun
/**
 * Ф4 u7-layout: overrides biome.json по карте линтера `monorepo` dmg-core 0.8.0.
 *   bun f4-biome.ts <корень репо>
 * Источник карты — `LintMap.monorepo('u7-scl')` установленного пакета (тот же
 * код, что пишет `init --profile monorepo`). Свои overrides проекта, которых в
 * карте нет, остаются как были и стоят первыми (по подписи includes):
 * ослабления тестов, `noNonNullAssertion` раннера бота, контент `data/`,
 * `authoring/*`, D-OS-1 набора UI (снимает Ф5). Снимаются прежние строки карты
 * 0.6.4 (ARC-02 домена и kernel, DOM-*, плагины) и ARC-06/07/08 — их держит
 * `arch:check` (`LayerChecker`). Расширения проекта поверх карты — блок 2 (`add`, `!@u7-scl/domain/**`).
 * Отказ (код 1): не найден свой override или строка карты не та, что ожидается.
 */
const root = process.argv[2] ?? '.';
const { LintMap } = await import(`${root}/node_modules/dmg-core/src/cli/scaffold/lint-map.ts`);
type Override = { includes: string[]; plugins?: string[]; linter?: any };
const cfg = await Bun.file(`${root}/biome.json`).json();
const fail = (m: string): never => { console.error(`f4-biome: ${m}`); process.exit(1); };

// --- 1. свои overrides проекта — по includes (порядок прежний)
const OWN = [
  '["**/*.test.ts"]',
  '["runners/u7-bot/src/**"]',
  '["data/fullstack-js/**/mentor-files/**/manifest.json"]',
  '["data/fullstack-js/**/mentor-files/**/*.js"]',
  '["authoring/w3school/src/**","authoring/video-summarizer/src/**"]',
  '["ui/*/src/**","!**/*.test.ts","!**/*.test-kit.ts"]',
  '["ui/*/src/**/*.test.ts","ui/*/src/**/*.test-kit.ts"]',
];
const own = OWN.map((inc) => cfg.overrides.find((o: Override) => JSON.stringify(o.includes) === inc) ?? fail(`нет своего override ${inc}`));

// --- 2. карта monorepo и расширения проекта
const map: Override[] = LintMap.monorepo('u7-scl').overrides();
const sig = (o: Override) => [...(o.plugins ?? []).map((p) => p.split('/').pop()), ...[...JSON.stringify(o).matchAll(/"message":"([A-Z]+-\d+):/g)].map((m) => m[1])].join(',');
const EXPECT = ['ARC-02', 'ARC-02', 'ARC-02,DOM-01', 'dom-14-no-clock.grit', 'dom-11-base-fields.grit', 'DOM-01', 'DOM-01,TST-07',
  'arc-09-no-env.grit', 'code-02-class-members.grit', 'dom-12-no-iso-dates.grit', 'dom-17-snapshot-repo-only.grit',
  'dom-17-state-uow-only.grit', 'err-01-no-throw.grit', 'api-02-no-manual-publish.grit', 'api-07-no-call-in-load.grit', 'api-05-step-methods.grit'];
if (JSON.stringify(map.map(sig)) !== JSON.stringify(EXPECT)) fail(`карта не та: ${map.map(sig).join(' | ')}`);
const NOT_TESTS = '!**/*.test.ts';
/** Вставить шаблоны includes перед `!**\/*.test.ts` (он всегда последний у карты). */
const add = (o: Override, ...globs: string[]) => { o.includes.splice(o.includes.indexOf(NOT_TESTS), 0, ...globs); };
/** Домен импортирует свои модули по имени пакета (`@u7-scl/domain/<m>/contract`): границу держит ARC-04 `arch:check`. */
for (const i of [1, 2]) {
  const ban = map[i].linter.rules.style.noRestrictedImports.options.patterns[0];
  if (!ban.message.startsWith('ARC-02:')) fail(`строка ${i}: нет ARC-02`);
  ban.group.push('!@u7-scl/domain/**');
}
// DOM-14 и на kernel, как было (карта — только домен)
add(map[3], 'platform/kernel/src/**');
// TST-07: тестовый код D-70 — и *.fixture.ts, *.test-kit.ts (карта исключает только *.test.ts — дефект пакета)
add(map[6], '!**/*.fixture.ts', '!**/*.test-kit.ts');
// набор UI ui/* — до Ф5 (platform/ui, frontend/*): ARC-09 и CODE-02, как было
add(map[7], 'ui/*/src/**');
add(map[8], 'ui/*/src/**', '!runners/u7-bot/src/controllers/**', '!runners/u7-bot/src/core/**',
  '!runners/u7-bot/src/infra/**', '!runners/u7-bot/src/legacy-ui/**', '!runners/assembly/src/**'); // C-DEBT-60
// DOM-17: инструменты авторов и скрипты, как было
add(map[10], 'authoring/*/src/**');
add(map[11], 'authoring/*/src/**', 'scripts/**');
cfg.overrides = [...own, ...map];
await Bun.write(`${root}/biome.json`, `${JSON.stringify(cfg, null, 2)}\n`);
console.log(`overrides: своих ${own.length}, карты ${map.length}`);
```

### Проверка линтера — `bun f4-biome-map.ts <корень> <коммит до Ф4>`

```ts
#!/usr/bin/env bun
/**
 * Ф4 u7-layout: какие правила biome потерял и получил каждый .ts проекта при
 * переходе на карту линтера `monorepo` (как f3-biome-map.ts, но по всем файлам).
 *   bun f4-biome-map.ts <корень репо> <коммит до>
 * Подпись override — плагины и ID из сообщений (`ARC-02`, `DOM-01`, …) или
 * `группа.правило=уровень`. Файлы — `git ls-files '*.ts'` без lint-fixtures.
 * Сводка: правило → число файлов, где оно снято / добавлено, с примером; затем
 * сверка с ожидаемым (EXPECTED): снятое — только ARC-06/07/08 (их держит
 * `arch:check`) и правила вне `src` и на тестовом коде (карта их не включает);
 * иное снятое — расхождение, код выхода 1.
 */
import { Glob } from 'bun';

const [root = '.', before = 'HEAD'] = process.argv.slice(2);
const git = (args: string[]) => Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString();
type Override = { includes?: string[]; plugins?: string[]; linter?: { rules?: Record<string, unknown> } };
const oldCfg = JSON.parse(git(['show', `${before}:biome.json`])) as { overrides: Override[] };
const newCfg = (await Bun.file(`${root}/biome.json`).json()) as { overrides: Override[] };
const matches = (includes: string[], path: string) => {
  let hit = false;
  for (const p of includes) {
    if (p.startsWith('!')) { if (new Glob(p.slice(1)).match(path)) hit = false; }
    else if (new Glob(p).match(path)) hit = true;
  }
  return hit;
};
const sig = (o: Override): string[] => {
  const out = (o.plugins ?? []).map((p) => p.split('/').pop()!.replace(/\.grit$/, ''));
  for (const [group, rules] of Object.entries(o.linter?.rules ?? {})) {
    for (const [rule, conf] of Object.entries(rules as Record<string, unknown>)) {
      const ids = [...JSON.stringify(conf).matchAll(/"message":"([A-Z]+-\d+):/g)].map((m) => m[1]!);
      if (ids.length) out.push(...new Set(ids));
      else out.push(`${group}.${rule}=${typeof conf === 'string' ? conf : JSON.stringify(conf).slice(0, 30)}`);
    }
  }
  return out;
};
const set = (cfg: { overrides: Override[] }, path: string) =>
  new Set(cfg.overrides.flatMap((o) => (o.includes && matches(o.includes, path) ? sig(o) : [])));
const isTest = (f: string) => /\.(test|fixture|test-kit)\.ts$/.test(f) || /(^|\/)tests\//.test(f);
const inSrc = (f: string) => /^(platform|backend|runners|ui|authoring)\/[^/]+\/src\//.test(f);
/** Снятое, которое ожидается: правило → предикат файла. */
const EXPECTED_LOST: Record<string, (f: string) => boolean> = {
  'ARC-06': (f) => f.startsWith('backend/'),
  'ARC-07': (f) => f.startsWith('runners/assembly/'),
  'ARC-08': (f) => f.startsWith('runners/'),
  // прежний запрет `@u7-scl/domain/*/state` в домене: exports домена таких путей не дают (TS2307), state чужого модуля — ARC-04 `arch:check`
  'DOM-01': (f) => f.startsWith('platform/domain/src/') && !/\.(policy|rules|dcs)\.ts$/.test(f),
  // старая карта: плагины на `runners/**`, `backend/**`, `platform/**` целиком — новая только `*/src` без тестов
  'api-05-step-methods': (f) => isTest(f) || !inSrc(f),
  'dom-17-snapshot-repo-only': (f) => isTest(f) || !inSrc(f),
  'dom-17-state-uow-only': (f) => isTest(f) || (!inSrc(f) && !f.startsWith('scripts/')),
};
const files = git(['ls-files', '*.ts']).split('\n').filter((f) => f && !f.startsWith('lint-fixtures/'));
const lost = new Map<string, string[]>();
const gained = new Map<string, string[]>();
const put = (m: Map<string, string[]>, k: string, f: string) => m.set(k, [...(m.get(k) ?? []), f]);
let bad = 0;
for (const f of files) {
  const a = set(oldCfg, f); const b = set(newCfg, f);
  for (const x of a) if (!b.has(x)) {
    put(lost, x, f);
    if (!EXPECTED_LOST[x]?.(f)) { bad++; console.log(`неожиданно снято: ${x} — ${f}`); }
  }
  for (const x of b) if (!a.has(x)) put(gained, x, f);
}
const show = (title: string, m: Map<string, string[]>) => {
  console.log(title);
  for (const [k, fs] of [...m].sort()) console.log(`  ${k}: ${fs.length} (${fs.slice(0, 2).join(', ')})`);
};
show('снято:', lost);
show('добавлено:', gained);
console.log(`файлов: ${files.length}, неожиданно снятых: ${bad}`);
process.exit(bad === 0 ? 0 : 1);
```

Итог на копии: снято ARC-06 (228), ARC-07 (24), ARC-08 (315), DOM-01 (196), api-05 (365), dom-17 ×2 (31) — все по `EXPECTED_LOST`; добавлено DOM-01 (137), TST-07 (116), api-07 (68), code-02 (161), dom-12 (293); `файлов: 962, неожиданно снятых: 0`.

### Мутации — `bun f4-mutations.ts <корень> [номер…]`

```ts
#!/usr/bin/env bun
/**
 * Ф4 u7-layout: мутации — подложенное нарушение ловит `arch:check` (или tsc).
 *   bun f4-mutations.ts <корень репо> [номер…]
 * Каждая мутация пишет временный файл `zz-mut.ts` (или правит строку файла),
 * запускает `bun run arch:check`, ищет ожидаемые строки и откатывает правку.
 * Ожидания — подстроки строк отчёта (ID и место). Код выхода 1 — мутация не
 * поймана или после отката `git status` не чист в затронутых путях.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.argv[2] ?? '.';
const only = process.argv.slice(3).map(Number);
type Mutation = {
  id: number;
  what: string;
  /** Новый файл: путь → текст; правка: путь → [было, стало]. */
  files?: Record<string, string>;
  edits?: Record<string, [string, string]>;
  expect: string[];
  tool?: 'arch' | 'tsc' | 'lint';
  /** Известный пробел: строк с этой подстрокой быть не должно (появились — пробел закрыт, обнови бриф). */
  gap?: string;
};
const M: Mutation[] = [
  // --- ARC-14…16 (критерий плана)
  { id: 1, what: 'ARC-14: be-wish импортирует kernel без строки в package.json',
    files: { 'backend/wish/src/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel';\nexport const a = TimeZoneVo;\n" },
    expect: ['ARC-14: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует @u7-scl/kernel — нет в package.json единицы'] },
  { id: 2, what: 'ARC-15: подпуть домена мимо exports',
    files: { 'backend/wish/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish/wish/wish.ar';\nexport const a = WishAr;\n" },
    expect: ['ARC-15: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует @u7-scl/domain мимо exports'] },
  { id: 3, what: 'ARC-15 и ARC-06: относительный путь в соседний пакет реализации',
    files: { 'backend/wish/src/zz-mut.ts': "import { x } from '../../user/src/index';\nexport const a = x;\n" },
    expect: ['ARC-15: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует за границу пакета относительным путём', 'ARC-06: backend/wish/src/zz-mut.ts'] },
  { id: 4, what: 'ARC-16: вход графа через вход сборки (мост снят)',
    edits: { 'runners/u7-bot/src/ui/bot/open-school-bot.graph.ts': ["from '@u7-scl/assembly/school';", "from '@u7-scl/assembly';"] },
    expect: ['ARC-16: вход графа scripts/open-school.graph.ts доходит до реализации: runners/assembly/src/u7-app.ts импортирует backend wish'] },
  { id: 5, what: 'ARC-16: package.json домена объявляет реализацию',
    edits: { 'platform/domain/package.json': ['"@u7-scl/kernel": "workspace:*",', '"@u7-scl/be-wish": "workspace:*",\n    "@u7-scl/kernel": "workspace:*",'] },
    expect: ['ARC-16: platform/domain/package.json (@u7-scl/domain) объявляет @u7-scl/be-wish — реализацию'] },
  // --- покрытие снятых проверок (таблица TST-08)
  { id: 6, what: 'checkDomainImports: модуль вне dependsOn',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { WishModuleDef } from '@u7-scl/domain/wish/contract';\nexport const a = WishModuleDef;\n" },
    expect: ['ARC-04: platform/domain/src/user/zz-mut.ts'] },
  { id: 7, what: 'checkDomainImports: чужой модуль мимо contract (пакетом и относительно)',
    files: { 'platform/domain/src/stream/zz-mut.ts': "import { CourseModuleDef } from '@u7-scl/domain/course';\nimport { CourseAr } from '../course/course/course.ar';\nexport const a = [CourseModuleDef, CourseAr];\n" },
    expect: ['ARC-04: platform/domain/src/stream/zz-mut.ts', "course/course/course.ar"] },
  { id: 8, what: 'checkDomainImports: домен → реализация относительным путём',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { x } from '../../../../backend/user/src/index';\nexport const a = x;\n" },
    expect: ['ARC-02: platform/domain/src/user/zz-mut.ts', 'ARC-15: platform/domain/src/user/zz-mut.ts'] },
  { id: 9, what: 'checkDomainImports: модуль → корень пакета домена (цикл через AppDef) — ПРОБЕЛ 0.8.0, вопрос В-1',
    files: { 'platform/domain/src/wish/zz-mut.ts': "import { OpenSchoolAppDef } from '@u7-scl/domain';\nexport const a = OpenSchoolAppDef;\n" },
    expect: [], gap: 'platform/domain/src/wish/zz-mut.ts' },
  { id: 10, what: 'checkModuleImports: реализация → сборка и раннер',
    files: { 'backend/user/src/zz-mut.ts': "import { U7App } from '@u7-scl/assembly';\nimport { m } from '../../../runners/u7-bot/src/main';\nexport const a = [U7App, m];\n" },
    expect: ['ARC-14: backend/user/src/zz-mut.ts (@u7-scl/be-user) импортирует @u7-scl/assembly', 'ARC-06: backend/user/src/zz-mut.ts', 'ARC-15: backend/user/src/zz-mut.ts'] },
  { id: 11, what: 'checkContractImports: раннер (код и тест) и набор UI → вход модуля мимо contract',
    files: {
      'runners/u7-bot/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nexport const a = WishAr;\n",
      'runners/u7-bot/tests/zz-mut.test.ts': "import { WishAr } from '@u7-scl/domain/wish';\nexport const a = WishAr;\n",
      'ui/open-school/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nexport const a = WishAr;\n",
    },
    expect: ['ARC-08: runners/u7-bot/src/zz-mut.ts', 'ARC-08: runners/u7-bot/tests/zz-mut.test.ts', 'ARC-08: ui/open-school/src/zz-mut.ts'] },
  { id: 12, what: 'checkContractImports: реализация → чужой модуль мимо contract',
    files: { 'backend/stream/src/zz-mut.ts': "import { CourseAr } from '@u7-scl/domain/course';\nexport const a = CourseAr;\n" },
    expect: ['ARC-04: backend/stream/src/zz-mut.ts'] },
  { id: 13, what: 'checkDomainDirs: каталог домена без модуля',
    files: { 'platform/domain/src/zz-mut/index.ts': 'export const a = 1;\n' },
    expect: ['ARC-13: каталог platform/domain/src/zz-mut по шаблону слоя domain'] },
  { id: 14, what: 'biome ARC-06/07/08 → слои: реализация → соседняя, сборка → вход модуля и подпуть реализации, раннер → infra',
    files: {
      'backend/user/src/zz-mut.ts': "import { x } from '@u7-scl/be-course';\nexport const a = x;\n",
      'runners/assembly/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nimport { WishJsonRepo } from '@u7-scl/be-wish/infra';\nexport const a = [WishAr, WishJsonRepo];\n",
      'runners/u7-bot/src/zz-mut.ts': "import { WishJsonRepo } from '@u7-scl/be-wish/infra';\nexport const a = WishJsonRepo;\n",
    },
    expect: ['ARC-06: backend/user/src/zz-mut.ts', 'ARC-07: runners/assembly/src/zz-mut.ts', 'ARC-08: runners/u7-bot/src/zz-mut.ts'] },
  { id: 16, what: 'checkDomainImports: подпуть kernel и пакет сборки из домена — ARC-15/ARC-14 (arch) и ARC-02 (lint, мутация 17)',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel/time-zone';\nimport { U7App } from '@u7-scl/assembly';\nexport const a = [TimeZoneVo, U7App];\n" },
    expect: ['ARC-15: platform/domain/src/user/zz-mut.ts (@u7-scl/domain) импортирует @u7-scl/kernel мимо exports', 'ARC-14: platform/domain/src/user/zz-mut.ts (@u7-scl/domain) импортирует @u7-scl/assembly'] },
  { id: 17, what: 'то же — lint ARC-02 (белый список домена)', tool: 'lint',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel/time-zone';\nimport { U7App } from '@u7-scl/assembly';\nexport const a = [TimeZoneVo, U7App];\n" },
    expect: ['ARC-02: домен импортирует только корень dmg-core'] },
  { id: 18, what: 'checkDomainImports (файл приложения домена): чужой модуль мимо contract, неизвестный каталог',
    files: {
      'platform/domain/src/zz-mut.ts': "import { WishAr } from './wish/wish/wish.ar';\nimport { x } from './zz-mut-dir/x';\nexport const a = [WishAr, x];\n",
      'platform/domain/src/zz-mut-dir/x.ts': 'export const x = 1;\n',
    },
    expect: ['ARC-04: platform/domain/src/zz-mut.ts (domain) импортирует domain wish мимо contract.ts', 'ARC-13: каталог platform/domain/src/zz-mut-dir'] },
  // --- раннер без поверхности: подпуть по имени бота (tsc, exports {})
  { id: 15, what: 'подпуть @u7-scl/bot/src/… из канала и набора UI — TS2307 (exports {} раннера)', tool: 'tsc',
    files: {
      'runners/u7-bot/src/ui/bot/zz-mut.ts': "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';\nexport type A = DialogState;\n",
      'ui/open-school/src/zz-mut.ts': "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';\nexport type A = DialogState;\n",
    },
    expect: ["runners/u7-bot/src/ui/bot/zz-mut.ts(1,34): error TS2307", "ui/open-school/src/zz-mut.ts(1,34): error TS2307"] },
];

const run = (tool: 'arch' | 'tsc' | 'lint', files: string[]) => {
  const cmd = tool === 'arch' ? ['bun', 'run', 'arch:check']
    : tool === 'tsc' ? ['./node_modules/.bin/tsc', '--noEmit']
    : ['./node_modules/.bin/biome', 'lint', '--max-diagnostics=none', ...files];
  const p = Bun.spawnSync(cmd, { cwd: root });
  return p.stdout.toString() + p.stderr.toString();
};
let bad = 0;
for (const m of M.filter((x) => only.length === 0 || only.includes(x.id))) {
  const undo: (() => void)[] = [];
  for (const [path, text] of Object.entries(m.files ?? {})) {
    const abs = join(root, path);
    const dir = dirname(abs); const madeDir = !existsSync(dir);
    mkdirSync(dir, { recursive: true }); writeFileSync(abs, text);
    undo.push(() => rmSync(madeDir ? dir : abs, { recursive: true, force: true }));
  }
  for (const [path, [from, to]] of Object.entries(m.edits ?? {})) {
    const abs = join(root, path); const was = readFileSync(abs, 'utf8');
    if (!was.includes(from)) { console.log(`${m.id}: нет строки «${from}» в ${path}`); bad++; continue; }
    writeFileSync(abs, was.replace(from, to)); undo.push(() => writeFileSync(abs, was));
  }
  let out = '';
  try { out = run(m.tool ?? 'arch', Object.keys(m.files ?? {})); } finally { for (const u of undo.reverse()) u(); }
  const missed = m.expect.filter((e) => !out.includes(e));
  if (m.gap !== undefined && out.includes(m.gap)) missed.push(`пробел закрыт: ${m.gap} в отчёте`);
  const lines = out.split('\n').filter((l) => /zz-mut|^ARC-1[46]|TS2307|ARC-02:/.test(l));
  console.log(`${missed.length ? 'НЕ ПОЙМАНО' : m.gap ? 'пробел' : 'ок'}\t${m.id}. ${m.what}`);
  for (const l of lines.slice(0, 6)) console.log(`\t  ${l.slice(0, 200)}`);
  if (missed.length) { bad++; for (const e of missed) console.log(`\t  нет: ${e}`); }
}
const dirty = Bun.spawnSync(['git', 'status', '--porcelain', '--untracked-files=all'], { cwd: root }).stdout.toString()
  .split('\n').filter((l) => l.includes('zz-mut'));
if (dirty.length) { bad++; console.log(`после отката остались: ${dirty.join(', ')}`); }
console.log(`мутаций с промахом: ${bad}`);
process.exit(bad === 0 ? 0 : 1);
```

Итог на обоих клонах: 17 × «ок», (9) — «пробел» (В-1), `мутаций с промахом: 0`; после прогона `zz-mut` в `git status` нет.

`f3-deps.ts` — без изменений, текст — в Приложении брифа Ф3; итог на копии — 14 × «ок».

## Отчёты

### dmg-tech-lead (Opus, high), бриф

Прототип на двух клонах: Скрипты 1–2 и эталон шагов 3–4 — `check` зелёный, 3680/0, `graph-diff` 0, капсула 8/8, `f3-deps` 14 × ок, `f4-biome-map` 0 неожиданных, мутации 17 × ок + 9 (пробел В-1). flash не нужен. Стратегический вопрос В-1, дефект пакета Д-1.

### Исполнение (оркестратор)

Вариант «прототип брифа как реализация» (`agents.md` §10; `q_910v7jb6lk`, A по таймауту). Скрипт 1 — 44 файла, 6 ожидаемых ошибок `tsc`; Скрипт 2 — 60 файлов, `biome check` чист. `dmg-test-designer` (Opus, high) — Т-1…Т-4 независимо от патча: red — 0/3 (нет `OpenSchoolArch`, нет `./domain-check`), Т-4 — все 37 + 7 + 1 + 6 снятых тестов в таблице. Код — `git apply --include` четырёх прод-файлов `reference-author.patch`: 25/0 без правок тестов; `check` 3680/0. Документы О-5 — оркестратор.

### Ревью (`dmg-reviewer`, Opus, high)

| severity | Где | Суть | Решение |
|---|---|---|---|
| major | `naming.md:10-15` | таблица `gen` — ключи 0.6.4 | оркестратор: семь ключей 0.8.0 |
| minor | `naming.md:20` | «меняешь одно — меняй и другое» устарело (`layout` — из `gen`) | оркестратор: переписано |
| question | `domain-arch.ts:31` | `runners` списком: новый раннер молча вне слоёв | задача Ф5 (из `workspaces`, ошибка на единицу без оси); «Риски» |
| question | `arch-check.test.ts:37-51` | граф `dependsOn` — дубль тестов домена, своё — `dossier: []` и состав | автор (Sonnet): утверждение — в `open-school.app.test.ts`, тест из `scripts/` снят (195 → 195) |
| question | `domain-arch.test.ts:100-112` | ARC-14 и ARC-15 проверяют одну проводку `project` | оставлены оба (Т-1 брифа; 0,2 с) |
| minor | `biome.json:413-421, 490` | DOM-17/API-05 сняты со скриптов бота | автор: `runners/u7-bot/scripts/**` в расширения |
| minor | `biome.json:185-203` | ARC-02 `kernel` допускает `..` (из карты), `biome-map` шаблоны не видит | держит `LayerChecker` (мутация ревьюера); «Риски», мутация — Ф5 |
| minor | `biome.json:396-406` | порядок `includes` DOM-17 | автор: `authoring/*/src/**` выше исключений |
| minor | `arch-check.ts:1-10`, `gen-e2e.e2e.ts:1-14` | шапки JSDoc длинные (CODE-04) | автор: 5 строк + `@see` |
| minor | `gen-e2e.e2e.ts:30-33` | пути среза строками | автор: из `GenLayout.read` |
| minor | бриф, TST-08 `:64,74,153` | «contract относительным путём — настоящий код» неверно | оркестратор: покрытие — тест `LayerChecker` пакета |
| minor | `domain-arch.test.ts:62-66` | у бота в фикстуре нет `exports: {}` | автор: добавлено |

Подтверждено: код — по решениям 1–2 и О-1…О-4; подгонки тестов под код не найдено; TST-08 полна (пробелы — В-1 и `scripts/` → `node_modules`); 23 override, свои — байт в байт, CODE-02 ↔ `C-DEBT-60`; `gen:e2e` изолирован. Повторное ревью не нужно (error нет). После правок: `check` 3680/0, `f4-biome-map` 0.

**Дубль вне границ:** `scripts/arch-check.test.ts:37-51` (граф `dependsOn`) — в области трека, снят в `379674d` (TST-08 — `summary.md`).

