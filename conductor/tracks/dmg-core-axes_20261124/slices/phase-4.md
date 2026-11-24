# Бриф среза: dmg-core-axes / Фаза 4 — каркас и генератор по новой раскладке

Черновик — `dmg-tech-lead` (Opus), 2026-11-24; принят оркестратором, решение 5 — вариант «а». Репо пакета `~/dev/tools/dmg/dmg-core`, база `0926295`. Пути ниже даны от корня пакета.

Фаза делится на две части, у каждой свой цикл: red → реализация → `check` + `e2e` → коммит.
- **4a — `single`:** значения `GenLayout` по умолчанию и каркас `single`. Общие типы раскладки каркаса и обобщённые пути шаблонов тоже здесь. Monorepo в 4a механически переводится на новые поля, а его вывод не меняется.
- **4b — `monorepo` и карта линтера:** каркас `monorepo`, пакеты `@<scope>/{kernel,domain,assembly,cli}`, `be-<m>`. Ещё строка ARC-02 для `kernel` и домена в обоих профилях, а также scope в карте линтера.

Ревью (`dmg-reviewer`) идёт после 4b, по diff обоих коммитов.

## Расхождения spec и плана с кодом

1. **Критерий плана `rg "src/runner/|src/app/|domain/shared|modules/\*" src/cli src/gen scripts` недостижим.** Его находят `scripts/docs-check.test.ts:127-196`, `scripts/covers-check.test.ts:21-205` и `scripts/jsdoc-check.test.ts:5-53`: там `src/app/…` — исходники самого пакета (`src/app/index.ts`), к раскладке проекта отношения не имеют. Критерий (в `plan.md` сужен):
   - `rg "src/runner/|src/app/|domain/shared|modules/\*" src/cli src/gen scripts -g '!scripts/*-check.test.ts'` — пусто;
   - дополнительно `rg "app/src|modules/|domain/src|src/domain/|@acme/app\b|src/runner\b" src/cli/scaffold scripts/consumer-e2e.sh` — пусто.

   Сейчас первый `rg` находит:
   - код: `src/gen/layout.ts:61,71,82,194`, `src/cli/scaffold/scaffold-layout.ts:54,58,67,81,102`, `lint-map.ts:35,41,46,47`, `project-scaffold.types.ts:8`;
   - `scripts/consumer-e2e.sh:247`;
   - тесты: `src/gen/layout.test.ts` (12), `src/gen/main.test.ts` (5), `src/gen/kinds/app-aggregate.test.ts` (4), `app-module.test.ts` (2), `app-wiring.test.ts` (1), `src/cli/main.test.ts` (2), `dmg-core-cli.test.ts` (3), `scaffold/project-init.test.ts` (4), `project-manifest.test.ts` (2), `project-scaffold.test.ts` (17), `.monorepo.test.ts` (5), `.e2e.test.ts` (13).

   Всё это уходит в 4a и 4b.
2. **ФР-4, «kernel (тип субъекта, вход)».** У учебного приложения `kernel` без `index.ts`: `src/testing/example/platform/kernel/app-user.ts`, сборка импортирует `../../platform/kernel/app-user` (`runners/assembly/example-app.ts:15`). В `single` нет и входа домена: `entries()` для одного пакета возвращает `[]` (`app-sources.ts:59-60`). Поэтому «вход» в ФР-4 читаем как вход пакета `monorepo` (решение 5).
3. **Код `gen module` под ФР-5 менять не нужно.** Пакет `@<scope>/be-<m>` — это значение `gen.package` (`module-package.ts:17-37`). Зависимость в `package.json` сборки вписывается через `GenLayout.assemblyPackage()` (`layout.ts:224-234`, `app-wiring.ts:107-112`): `runners/assembly/src` оканчивается на `/src`, значит, `runners/assembly/package.json`. Меняются только значения `gen`, которые пишет каркас, и тесты.

## Границы

**4a, меняем:**
- `src/gen/layout.ts`: `defaults` (`:69-72`), `defaultAssembly` (`:79`), `defaultKernel` (`:82`), JSDoc (`:59-64`, `:185-199`).
- `src/cli/scaffold/project-scaffold.types.ts`:
  - `ScaffoldProfile` JSDoc (`:5-10`);
  - `ScaffoldImports` (`:41-49`): `appUser` → `kernel`;
  - `ScaffoldLayoutData` (`:65-80`): поле `app` → `assembly`, новое поле `kernel`, JSDoc `domain`.
- `src/cli/scaffold/scaffold-layout.ts`: `single()` (`:34-63`) — новые значения; `monorepo()` (`:70-133`) — только переименование полей, значения прежние: `kernel: 'domain/src/shared'`, `assembly: 'app/src'`, `imports.kernel: '@<scope>/domain/shared'`. JSDoc (`:15-20`, `:65-69`).
- `src/cli/scaffold/app-sources.ts`:
  - `files()` (`:34-56`): `${kernel}/app-user.ts`, `${assembly}/…`;
  - `entries()` (`:59-88`): вход kernel — `${kernel}/index.ts` вместо `${domain}/shared/index.ts`. Строку `export type { AppUser } from './shared'` во входе домена в 4a не трогаем;
  - `this.from.appUser` → `this.from.kernel` (`:165,221,293`);
  - JSDoc шаблона `appUser()` (`:137-141`) — «kernel приложения (D-53, D-106)» вместо «общий домен».
- `src/cli/scaffold/project-files.ts:220,245`: `app` → `assembly` в `archCheck()`. Форма `ArchApp` прежняя (`root`, `runners`).
- `src/cli/scaffold/lint-map.ts:31-38`: только значения `LintMap.single` (решение 9). `LintMap.monorepo` и `LintDirs` не трогаем.
- `scripts/consumer-e2e.sh:247` — строка `single`.
- Тесты: «Red-тесты 4a». Документы: «Документы 4a».

**4b, меняем:**
- `src/cli/scaffold/lint-map.types.ts:29-43`: `LintDirs` — новые `kernel` и `kernelImports`.
- `src/cli/scaffold/lint-map.ts`: строка ARC-02 для `kernel`; белый список домена пополняется `kernelImports`; `LintMap.monorepo` становится статическим методом `monorepo(scope)` (`:44-52`).
- `scaffold-layout.ts` `monorepo()` — новые значения.
- `app-sources.ts` `entries()`: вход домена без `AppUser`, вход сборки, вход kernel по новому пути.
- `scripts/consumer-e2e.sh:248` — строка `monorepo`.
- Тесты: «Red-тесты 4b». Документы: «Документы 4b».

**Не трогаем:**
- проверяющий слоёв, `ArchApp`, конструктор `ArchChecker`, `GenLayout.dirs()`/`FrameworkDirs`, `assembly-checker*.ts`, `file-checker.ts`, `src/arch/**`, `example.arch.ts` — это Ф5;
- отказ `gen module app` и снятие группы выходов ARC-02 и резерва имён — Ф5;
- ARC-14…16 — Ф6;
- словарь — Ф8: слова «прикладной», «корень сборки», «платформа» в шаблонах и сообщениях `gen` не меняем, кроме строк, которые описывают место и после фазы стали бы ложными (перечислены выше);
- `src/gen/kinds/*.ts` (решение 8), `src/testing/example/**`, `decisions.md`.

## Решения брифа

1. **Значения по умолчанию (4a)** — раскладка `single`:
   - `GenLayout.defaults = { domain: 'src/platform/domain/{m}', backend: 'src/backend/{m}' }`;
   - `defaultAssembly = 'src/runners/assembly'`;
   - `defaultKernel = 'src/platform/kernel'`.

   Резолвер «только при раскладке по умолчанию» (`layout.ts:207-218`) прежний.
2. **`init` пишет в `dmg-core.json` все ключи осей**, в порядке `FIELDS` (`layout.ts:37-45`):
   - `single`: `{ domain: 'src/platform/domain/{m}', backend: 'src/backend/{m}', kernel: 'src/platform/kernel', assembly: 'src/runners/assembly', appDef: 'src/platform/domain/<имя>.app.ts' }`;
   - `monorepo`: `{ domain: 'platform/domain/src/{m}', backend: 'backend/{m}/src', kernel: 'platform/kernel/src', domainImport: '@<scope>/domain/{m}', package: '@<scope>/be-{m}', assembly: 'runners/assembly/src', appDef: 'platform/domain/src/<имя>.app.ts' }`.

   Почему `kernel` явно. В `monorepo` раскладка своя, и без ключа `kernelDir()` вернёт `undefined`, а `dirs()` Ф5 бросит ошибку (бриф Ф3, решение 3). В `single` явный ключ делает проект независимым от следующей смены значений по умолчанию — от того же слома, что этот трек вносит в D-106 (п. 2).
3. **Имена файлов сборки прежние:** `app.ts`, `app.types.ts`, `app-caller-resolver.ts`, `app.test.ts`, `index.ts`. `AppWiring` подключает модуль через `<assembly>/app.ts` (`app-wiring.ts:41-42`). Файлы раннера прежние: `main.ts`, `runner-cli*.ts`, `runner-env*.ts`.
4. **Пакеты `monorepo` (4b)**, порядок в `packages`: kernel, domain, assembly, cli.

   | dir | name | exports | dependencies | workspace |
   |---|---|---|---|---|
   | `platform/kernel` | `@<scope>/kernel` | `{'.': './src/index.ts'}` | `dmg-core`, `valibot` | — |
   | `platform/domain` | `@<scope>/domain` | прежние 4 входа (`scaffold-layout.ts:108-113`) | `dmg-core`, `valibot` | — |
   | `runners/assembly` | `@<scope>/assembly` | `{'.': './src/index.ts'}` | `dmg-core` | `@<scope>/domain`, `@<scope>/kernel` |
   | `runners/cli` | `@<scope>/cli` | — | `dmg-core`, `valibot` | `@<scope>/domain`, `@<scope>/assembly` |

   - `workspaces: ['platform/*', 'backend/*', 'runners/*']`.
   - `rootWorkspace: ['@<scope>/domain']` — вход графа.
   - `include: ['platform/*/src', 'backend/*/src', 'runners/*/src', 'scripts']`.
   - Почему у домена нет зависимости на `kernel`, а у сборки есть: «решено без вопроса» п. 12 — зависимость на kernel объявляет тот, кто его импортирует. Сборка импортирует `AppUser`, домен и CLI в каркасе — нет.
   - Зависимость kernel на `dmg-core` и `valibot` совпадает с его белым списком: первое VO на `F.*` не потребует ручной правки. Неиспользуемая зависимость ARC-14 не нарушает.
   - CLI сохраняет `@<scope>/domain`: раннеру-процессу можно импортировать контракты домена (spec, таблица видимости), и поведение остаётся прежним.
5. **Вход `kernel` — вариант «а»:** `index.ts` только в `monorepo` (вход пакета, `exports '.'`). `single` — как учебное приложение: `app-user.ts` без `index.ts`, сборка импортирует `../../platform/kernel/app-user`. Образец совпадает с `init` (Р-9), а в `single` входов нет ни у домена, ни у сборки. Отвергнуто «б» (`index.ts` в обоих): `single` расходится с учебным приложением, правка уходит за границы (Ф2).
6. **Импорты шаблонов:**
   - `single`: `kernel: '../../platform/kernel/app-user'`, `app: '../assembly/app'`, `appTypes: '../assembly/app.types'`, `scriptImport: '../src/platform/domain/<имя>.app'`, `moduleEntry: 'src/backend/<m>/index.ts'`;
   - `monorepo`: `kernel: '@<scope>/kernel'`, `app` и `appTypes: '@<scope>/assembly'`, `scriptImport: '@<scope>/domain'`, `moduleEntry: '@<scope>/be-<m> (backend/<m>/src/index.ts)'`.
7. **Шаблон `arch-check` в Ф4 сохраняет старую форму `ArchApp`** (`project-files.ts:241-247`), меняются только пути:
   - `single`: `root: join(root, 'src/runners/assembly')`, `runners: [join(root, 'src/runners/cli')]`;
   - `monorepo`: `'runners/assembly/src'`, `['runners/cli/src']`.

   Старый проверяющий работает и на новых путях. `FileChecker` смотрит только импорты в каталоги модулей (`file-checker.ts:131-171`), поэтому импорт `kernel` из домена его не задевает. У `AssemblyChecker` сборка и раннер — разные каталоги, `skip` прежний (`assembly-checker.ts:55-66`). Префикс места в сообщении теперь `assembly/…` и `cli/…` (общий предок — `runners`, `:67`); e2e сверяет только регулярное выражение (`project-scaffold.e2e.test.ts:450-455`). Форму `{ project, layout: layout.dirs(), runners, graphEntry }` вводит Ф5.
8. **Код `src/gen/kinds/*` не меняется** (расхождение 3). Тесты `gen` с явной своей раскладкой (`MONO`, `CUSTOM` в `app-wiring.test.ts:11-24`, `app-module.test.ts:45-50`, `app-aggregate.test.ts:164,226`) проверяют поведение на произвольных путях — их не трогаем. Меняются тесты на `GenLayout.defaults` и фикстура, названная по профилю: `module-package.test.ts:6-11` `MONOREPO` (4b).
9. **Карта линтера.**
   - 4a, `LintMap.single`: `domain: 'src/platform/domain'`, `app: ['src/backend', 'src/runners/assembly']`, `sources: ['src']`, `main: 'src/runners/cli/main.ts'`, `escapes: ['backend', 'runners']`, `escapesTitle: 'реализации и раннеры (src/backend, src/runners)'`.
   - 4b, `LintDirs` пополняется полями `kernel: string` и `kernelImports: readonly string[]` (спецификаторы kernel для белого списка домена).
   - Первой строкой `of()` идёт ARC-02 для `kernel`: `includes: ['<kernel>/**']`, белый список как у домена (`'**', '!dmg-core', '!valibot', '!.', '!..', '!./**', '!../**'`), сообщение `ARC-02: kernel приложения импортирует только корень dmg-core (ядро и Def-классы) и valibot`. Группы выходов у kernel нет: выход по пути видит проверяющий Ф5, а группу Ф5 и так снимает.
   - Домен: в белый список добавляется `!<kernelImports>` — только сам вход, без `/**`: так «вход один» держит линтер. Сообщение: `ARC-02: домен импортирует только корень dmg-core (ядро и Def-классы), valibot и kernel приложения`. Группа выходов домена остаётся до Ф5.
   - `LintMap.monorepo(scope)`: `kernel: 'platform/kernel/src'`, `domain: 'platform/domain/src'`, `kernelImports: ['@<scope>/kernel']`, `app: ['backend/*/src', 'runners/assembly/src']`, `sources: ['platform/*/src', 'backend/*/src', 'runners/*/src']`, `main: 'runners/*/src/main.ts'`, `escapes: ['backend', 'runners']`, `escapesTitle: 'реализации и раннеры (backend, runners)'`.
   - `single`: `kernel: 'src/platform/kernel'`, `kernelImports: []` — домен импортирует kernel относительным путём, он уже в белом списке.
   - Каталоги kernel и домена не пересекаются, порядок секций biome ни на что не влияет.
   - Зарезервированные имена модулей домена — `backend`, `runners` (оба профиля).
10. **Почему карта линтера целиком в 4b:** `LintDirs` общий для профилей. Строка kernel в 4a легла бы в `monorepo` на старый `domain/src/shared` поверх строки домена. В 4b каталоги не пересекаются, переходного состояния нет.
11. **Монорепо в 4a не меняется:** `git diff` коммита 4a по `project-scaffold.monorepo.test.ts` и по monorepo-частям `project-scaffold.e2e.test.ts` (`:47-51`, `:250-349`, `:405-604`) пуст, и они зелёные.

## Шаги

**4a** (автор пакета, Opus):
1. Red: тесты по разделу «Red-тесты 4a». Запустить и убедиться, что новые падают по ожидаемой причине.
2. Реализация по «Границам 4a»; документы 4a.
3. `bun run check`, `bun run e2e`; коммит в репо пакета (оркестратор).

**4b** (тот же автор):
1. Red по разделу «Red-тесты 4b».
2. Реализация, документы 4b.
3. `check`, `e2e`; коммит; `verified:` у `guides/project.md` — отдельным коммитом.

**Ревью** (`dmg-reviewer`, Opus) после 4b: diff `0926295..HEAD` против брифа. Утечек в Ф5/Ф6/Ф8 нет; TST-08 по таблице; критерии `rg`.

## Было → станет

### Каркас `single` (4a): 21 файл → 21

| Было | Станет |
|---|---|
| `.gitignore`, `package.json`, `tsconfig.json`, `biome.json`, `dmg-core.json`, `scripts/arch-check.ts`, `scripts/<имя>.graph.ts` | те же |
| `src/domain/<имя>.app.ts` | `src/platform/domain/<имя>.app.ts` |
| `src/domain/shared/app-user.ts` | `src/platform/kernel/app-user.ts` |
| `src/app/{app,app.types,app-caller-resolver,app.test}.ts` | `src/runners/assembly/{…}.ts` |
| `src/runner/{main,main.test,runner-cli,runner-cli.types,runner-cli.test,runner-env,runner-env.types,runner-env.test}.ts` | `src/runners/cli/{…}.ts` |

`USAGE` и пример в `main.ts` — `bun src/runners/cli/main.ts` (`app-sources.ts:539,934`).

### Каркас `monorepo` (4b): 30 файлов → 32

| Было | Станет |
|---|---|
| корневые 7 файлов | те же |
| `domain/{package.json,tsconfig.json}` | `platform/domain/{…}` (`extends: ../../tsconfig.json`) |
| `domain/src/index.ts` (AppDef + `AppUser` из `./shared`) | `platform/domain/src/index.ts` — только `export { <Имя>AppDef } from './<имя>.app'` |
| `domain/src/<имя>.app.ts` | `platform/domain/src/<имя>.app.ts` |
| `domain/src/shared/index.ts` | `platform/kernel/src/index.ts` — `export type { AppUser } from './app-user'` |
| `domain/src/shared/app-user.ts` | `platform/kernel/src/app-user.ts` |
| — | `platform/kernel/{package.json,tsconfig.json}` |
| `app/{package.json,tsconfig.json}`, `app/src/{index,app,app.types,app-caller-resolver,app.test}.ts` | `runners/assembly/…` (`@<scope>/assembly`) |
| `runners/cli/…` (10 файлов) | те же пути; зависимость `@<scope>/app` → `@<scope>/assembly` |

### `gen module` в `monorepo` (4b, только значения `gen`)

| Было | Станет |
|---|---|
| `modules/<m>/{package.json,tsconfig.json,src/…}`, имя `@<scope>/<m>` | `backend/<m>/…`, имя `@<scope>/be-<m>`, `extends: ../../tsconfig.json`, зависимости `dmg-core`, `valibot`, `@<scope>/domain` |
| `app/package.json` ← `"@<scope>/<m>": "workspace:*"` | `runners/assembly/package.json` ← `"@<scope>/be-<m>": "workspace:*"` |
| `app/src/app.ts`: `import { create<M>Module, … } from '@<scope>/<m>'` | `runners/assembly/src/app.ts`: `… from '@<scope>/be-<m>'` |

### `GenLayout.describe()` по умолчанию (4a)

`Раскладка: домен — src/platform/domain/{m}, реализация — src/backend/{m}, импорт домена — относительный, сборка — src/runners/assembly, kernel — src/platform/kernel, манифест приложения — не задан (gen.appDef)`

## Сохраняемое поведение

- Раннер каркаса: `whoami`, `call`, делегирование, коды выхода 0/1/2/3, тексты ошибок ввода. Тесты каркаса (`app-sources.ts:328-415,468-503,729-925,969-1035`) меняются только в путях импорта.
- Маркеры `// gen:imports`, `// gen:modules`, `// gen:repos:<m>`; «Вставь вручную…»; подсказки `gen.assembly`/`gen.appDef`; `bun install` после `gen module` в `monorepo`.
- `init`: коллизия — ошибка, ничего не записано; слияние существующего `package.json`; `overrides` для tarball (`project-init.test.ts:130-160`).
- Формат `describe()` — меняются только значения.
- Тесты, закрепляющие состав и тексты:
  - списки `SINGLE_FILES` (`project-scaffold.test.ts:25-47`) и `MONOREPO_FILES` (`.monorepo.test.ts:24-55`);
  - список плагинов (`lint-map.test.ts:11-24`);
  - «Карта линтера» в `rules.md` называет каждый ID строки `LintMap.single` (`lint-map.test.ts:67-82`): строка kernel — тот же ID ARC-02, тест проходит;
  - регулярные выражения ARC-07/08 (`project-scaffold.e2e.test.ts:450-455`);
  - `grep` в `consumer-e2e.sh:186-235`.

  Тестов вне затронутых файлов, закрепляющих состав каркаса, нет: `scripts/lint-rules.test.ts` проверяет `biome.json` самого пакета, а не `LintMap`; `consumer-check.ts` не смотрит `gen`.

## Потребители

- `GenLayout.defaults`, `defaultAssembly`, `defaultKernel`: `cli-config.ts:42`, `scaffold-layout.ts:42-43`, тесты `src/gen/**`. Публичный `dmg-core/gen` — слом D-106 (2) уже записан. u7-school держит явную секцию `gen` и остаётся на старом теге (трек 3).
- `ScaffoldLayoutData`/`ScaffoldImports`: `app-sources.ts`, `project-files.ts`, `scaffold-layout.ts` — только внутри пакета.
- `LintMap.monorepo`: `scaffold-layout.ts:131`, `lint-map.test.ts:13`.

## Red-тесты 4a

- `src/gen/layout.test.ts`:
  - значения по умолчанию: `:31-35`, `:46-55`, `:64-69`, `:71-78`, `:134-142`, `:251-253`, `:261-272` (имя теста: `src/platform/kernel`), `:311-316`;
  - `:42` — `fromDir` `src/backend/…` (косметика под критерий).
- `src/cli/scaffold/project-scaffold.test.ts`:
  - `SINGLE_FILES` (`:25-47`); `:86`; `:170` (`'../src/platform/domain/acme.app'`); `:191-210` (`gen` с `kernel`, `assembly`, `appDef` по решению 2);
  - `:224-225` (`root`/`runners` по решению 7); `:232`, `:245` (пути);
  - `:299-302`: `rmSync('src/runners/cli')`;
  - новый тест «сборка импортирует `AppUser` из kernel»: в `src/runners/assembly/app.ts` есть `import type { AppUser } from '../../platform/kernel/app-user';`; в `src/runners/cli/main.ts` — `from '../assembly/app'`.
- `src/cli/scaffold/project-scaffold.e2e.test.ts`, `SINGLE_VIOLATIONS` (`:137-247`):
  - `src/domain/v/*` → `src/platform/domain/v/*`, `src/app/v/*` → `src/backend/v/*`;
  - относительные пути к state: `../../../../platform/domain/v/a/a.state` из `uc/`, `../../../platform/domain/v/a/a.state` из `a/` и `infra/`;
  - `escape.ts`: `../../../runners/assembly/app`, `../../../runners/cli/runner-cli`, `../../../backend/v/m` → `['ARC-02']`;
  - новый `src/runners/assembly/wire.ts` (`StubFacade` из `dmg-core/testing`) → `['TST-07']`: сборка в каталогах DOM-01/TST-07 `single`.
- `src/cli/scaffold/project-init.test.ts:99,115,117` — `src/runners/assembly/app.ts`, `src/runners/cli/main.ts`.
- `src/cli/main.test.ts:47` (`src/backend/todo/todo.module.ts`), `:69` (`src/runners/cli/main.ts`).
- `src/cli/dmg-core-cli.test.ts:108` (новые значения по умолчанию), `:272-277`.
- `src/gen/main.test.ts:79-170`: раскладка «как у single» — `assembly: 'src/runners/assembly'` и пути `app.ts`.
- `src/gen/kinds/app-aggregate.test.ts:127,186-198`, `app-module.test.ts:117-136`, `app-wiring.test.ts:19,45,86-88`: пути и относительные импорты от `src/runners/assembly` (`../../backend/<m>`, `../../platform/domain/<m>/contract`); `appDef` `src/platform/domain/acme.app.ts`.
- `src/cli/scaffold/project-manifest.test.ts:47,51`: данные слияния `bun src/runners/cli/main.ts` (косметика под критерий).

## Red-тесты 4b

- `src/cli/scaffold/lint-map.test.ts`:
  - строка kernel в `LintMap.single` (`includes` `src/platform/kernel/**`, белый список без пакетов scope, сообщение решения 9);
  - домен `LintMap.monorepo('acme')` пропускает `!@acme/kernel`, но не `!@acme/kernel/**`;
  - kernel `monorepo` не пропускает `@acme/domain`;
  - scope из аргумента: `monorepo('other')` → `!@other/kernel`;
  - цикл «каждый плагин» — только `single` (TST-08).
- `src/cli/scaffold/project-scaffold.monorepo.test.ts`:
  - `MONOREPO_FILES`;
  - scope `@acme/{kernel,domain,assembly,cli}`;
  - workspaces `['platform/*', 'backend/*', 'runners/*']`;
  - пакеты по решению 4, точный `toEqual` для каждого `package.json`;
  - `tsconfig`: `include`; у четырёх пакетов `extends: ../../tsconfig.json`;
  - `dmg-core.json` по решению 2 (`package: '@acme/be-{m}'`);
  - `arch-check`: `runners/assembly/src`, `runners/cli/src`;
  - `AppDef` и `school` → `platform/domain/src/…`;
  - вход домена без `AppUser`;
  - вход kernel — `export type { AppUser } from './app-user'`;
  - вход сборки — `export { App } from './app'`;
  - `import type { AppUser } from '@acme/kernel'` в `runners/assembly/src/app.ts`;
  - `@acme/assembly` в `main.ts` и `runner-cli.ts`;
  - `biome.json`: `includes` ARC-09 `['platform/*/src/**', 'backend/*/src/**', 'runners/*/src/**', '!runners/*/src/main.ts', '!**/*.test.ts']`, ERR-01 содержит `backend/*/src/**/*.uc.ts`.
- `src/cli/scaffold/project-scaffold.e2e.test.ts`:
  - `WORKSPACES` (`:47-51`): `@acme/kernel` → `platform/kernel`, `@acme/domain` → `platform/domain`, `@acme/assembly` → `runners/assembly`, `@acme/cli` → `runners/cli`;
  - `MONOREPO_VIOLATIONS`: `domain/src/v` → `platform/domain/src/v`; `package.ts` → `@acme/assembly`; `escape-runners.ts` → `../../../../runners/assembly/src/app` и `../../../../runners/cli/src/runner-cli`; `escape-modules.ts` → `escape-backend.ts` (`../../../../backend/v/src/m`); `modules/v/src` → `backend/v/src` (state: `../../../../../platform/domain/src/v/a/a.state` из `uc/`, `../../../../platform/domain/src/v/a/a.state` из `infra/`); `app/src/{wire,env,members}.ts` → `runners/assembly/src/…`, `wire.ts` — `@acme/be-v/a/a.repo.fake`;
  - новые случаи kernel:

    | Путь | Импорт | Ожидание |
    |---|---|---|
    | `single` `src/platform/kernel/io.ts` | `node:fs` | ARC-02 |
    | `single` `src/platform/kernel/app.ts` | `dmg-core/app` | ARC-02 |
    | `single` `src/platform/kernel/allowed.ts` | `dmg-core` + `valibot` | нет |
    | `single` `src/platform/domain/v/kernel.ts` | `../../kernel/app-user` | нет |
    | `monorepo` `platform/kernel/src/io.ts` | `node:fs` | ARC-02 |
    | `monorepo` `platform/kernel/src/domain.ts` | `@acme/domain` | ARC-02 |
    | `monorepo` `platform/domain/src/v/kernel.ts` | `@acme/kernel` | нет |
    | `monorepo` `platform/domain/src/v/kernel-deep.ts` | `@acme/kernel/src/app-user` | ARC-02 |

  - ArchChecker (`:405-458`): `runners/assembly/src/probe-root{,-bad}.ts`, раннер — `@acme/assembly`, `root: runners/assembly/src`;
  - срез `gen` (`:460-604`): `runners/assembly/src/app.ts`, `platform/domain/src/acme.app.ts`, `runners/assembly/package.json` изменены; `from '@acme/be-todo'`; `dependencies` `{'@acme/be-todo': 'workspace:*'}`; `backend/todo/package.json` name `@acme/be-todo`; вход `backend/todo/src/index.ts`; ссылка `backend/todo` → `node_modules/@acme/be-todo`.
- `src/cli/scaffold/project-init.test.ts:140-145` — workspaces.
- `src/gen/kinds/module-package.test.ts:6-11` — `MONOREPO`: `platform/domain/src/{m}`, `backend/{m}/src`, `@acme/be-{m}`; ожидания путей и имени в тестах файла.

## TST-08 — судьба тестов затронутых файлов

Остальные тесты затронутых файлов защищают живое поведение и переписываются только в путях.

| Тест | Часть | Решение | Что защищал → где покрыто |
|---|---|---|---|
| `project-scaffold.test.ts:267-273` «CallerResolver — результат с отказом делегирования» | 4a | удалить | строку сигнатуры в `app.types.ts` → e2e «tsc чист» (резолвер реализует `CallerResolver`) и «тесты каркаса зелёные» (`app.test.ts` «заявка на делегирование — DELEGATION_DENIED disabled» через `expectErr`) |
| `.monorepo.test.ts:86-91` «пути — от переданного root» | 4b | удалить | `join(root, …)` в `ProjectScaffold.plan()` не зависит от профиля → `project-scaffold.test.ts:83-88` |
| `.monorepo.test.ts:260-262` «.gitignore содержит graph.json» | 4b | удалить | `ProjectFiles.root()` один на профили → `project-scaffold.test.ts:161-163` |
| `.monorepo.test.ts:286-296` «acme.app.ts — маркеры» | 4b | удалить | шаблон `AppSources.appDef()` один на профили → `project-scaffold.test.ts:231-242`; путь — `MONOREPO_FILES`; имя со scope — `:298-310` |
| `.monorepo.test.ts:318-325` «app.ts — маркеры» | 4b | удалить | шаблон `AppSources.app()` один → `project-scaffold.test.ts:244-251`; работа маркеров в `monorepo` — e2e срез `gen` |
| `.monorepo.test.ts:245-258` «arch-check.ts» | 4b | сузить до `root`/`runners` | остальные `toContain` повторяют `project-scaffold.test.ts:212-229` (шаблон один) |
| `e2e` `domain/src/v/escape-app.ts` | 4b | удалить | относительный выход из домена в сборку → `escape-runners.ts` (сборка теперь под `runners/`, та же группа `**/../runners/**`) |
| `lint-map.test.ts:11-24`, итерация `monorepo` | 4b | удалить | строки-плагины `LintMap.of` не зависят от каталогов → итерация `single` |

Дубли вне границ: не найдены.

## Критерии приёмки

**4a:**
- `bun run check` и `bun run e2e` зелёные. `e2e`: `single` — `init` → `gen module|aggregate|uc` → `call` → `check` проекта; `monorepo` — прежняя раскладка.
- `git diff 0926295 -- src/cli/scaffold/project-scaffold.monorepo.test.ts` пуст (решение 11).
- `rg "src/runner/|src/app/|domain/shared" src/gen src/cli -g '!*monorepo*' -g '!*e2e*'` — находит только `scaffold-layout.ts` в `monorepo()`, `lint-map.ts` в `LintMap.monorepo` и строку `monorepo` в e2e.

**4b (итог фазы):**
- `bun run check` и `bun run e2e` зелёные: оба профиля, `init` → `gen module|aggregate|uc` → `call` → `check` проекта.
- Пусто: `rg "src/runner/|src/app/|domain/shared|modules/\*" src/cli src/gen scripts -g '!scripts/*-check.test.ts'` и `rg "app/src|modules/|domain/src|src/domain/|@acme/app\b|src/runner\b" src/cli/scaffold scripts/consumer-e2e.sh`.
- Тесты:
  - «kernel импортирует `node:fs` / `dmg-core/app` / `@acme/domain` → ARC-02»;
  - «домен импортирует `@acme/kernel` — нет нарушения, `@acme/kernel/src/…` → ARC-02»;
  - `gen module todo` в `monorepo` создаёт `@acme/be-todo` в `backend/todo` и вписывает его в `runners/assembly/package.json`.
- Удаления — по таблице TST-08. Рост числа тестов (база 2084) — на новые случаи kernel (+8 e2e, +3–4 `lint-map`) и `wire.ts` сборки; убыль — 8 строк таблицы. Итог `pass` — в отчёт.
- Не трогали: `rg "AssemblyChecker|ArchApp" src/cli/scaffold/project-files.ts` — прежняя форма с `root`; `git diff 0926295 -- src/arch src/testing` пуст.

## Документы

`bun run docs:impact` по исходникам фазы даёт только `docs/guides/project.md` (`covers: src/cli/scaffold/**`, `verified: 5302112`). Остальное — документы без `covers:`, где пути раскладки стали бы ложными.

**4a:**
- `reference/naming.md` §5 (`:109-117`): значения по умолчанию — `src/platform/domain/{m}`, `src/backend/{m}`, `src/runners/assembly`, `src/platform/kernel`.
- `reference/naming.md` §2 `:49`: строку `<domain>/shared/` заменить — поля и VO приложения, общие для модулей, лежат в `kernel` приложения (`gen.kernel`, D-106).
- `guides/project.md`:
  - столбец `single` и пути `:15`, `:37`, `:40-43`, `:46`;
  - `:116` — резерв имён `single` (`backend`, `runners`);
  - `:107` — `TODO` в `app-user.ts` kernel.
- `reference/rules.md`, «Карта линтера»: столбец `single` (`:17-24`), абзац о резерве (`:35`) — часть `single`.
- `guides/state.md:16`: `<domain>/shared/` → `kernel` приложения.
- `README.md:42,56`.

**4b:**
- `reference/naming.md` §1: строка `be` — backend, имя пакета реализации модуля `@<scope>/be-<m>`; каталог полным словом `backend/<m>`; своё имя — `gen.package` (Р-14).
- `reference/naming.md` §5: пример `package` `@acme/be-{m}`; JSON-пример (`:121`) — раскладка `monorepo` решения 2.
- `guides/project.md`:
  - столбец `monorepo`: `:16`, `:37-43`, `:46`, `:79`;
  - `:88`: `"@<scope>/be-<m>": "workspace:*"` в `runners/assembly/package.json`;
  - `:115` (`@<scope>/be-<m>`), `:116`;
  - `verified:` — SHA коммита реализации 4b, отдельным коммитом, как `c45ae41` в Ф3.
- `reference/rules.md`:
  - новая строка «ARC-02 | только `dmg-core`, `valibot` и свои файлы | `kernel` приложения | `src/platform/kernel` | `platform/kernel/src`»;
  - строка ARC-02 домена: ещё `kernel` (в `monorepo` — `@<scope>/kernel`, только вход), выход — в реализации и раннеры;
  - столбец `monorepo`;
  - `:33`: `<domain>/shared` → `kernel`.
- `README.md:44`.

Не затронуто:
- `guides/app.md` — `covers` `app-wiring.ts`, файл не меняется;
- `concepts/*`, `reference/layers.md` — Ф7;
- `llms.txt`, `skills/`, `agents/` — путей каркаса нет (`rg` по ним пуст);
- `decisions.md` — D-106 «Что сломано» (2), (4) уже совпадает с решениями 1–4.

## Риски

- `project-scaffold.e2e.test.ts` долгий (biome, tsc, `bun test` во временных проектах) и связывает `gen`, каркас и `arch`. Его прогоняют обе части и Ф5–Ф6. Красный шаг разбирать по логам `run_logged` из `consumer-e2e.sh` и по отдельному `bun test src/cli/scaffold/project-scaffold.e2e.test.ts`, без полного `check`.
- Шаблон `arch-check` в Ф4 сохраняет старую форму `ArchApp` (решение 7). Ф5 переписывает его вместе с `ArchApp`. Если старый проверяющий на новых путях даст ложные срабатывания, это эскалация: обход в `AssemblyChecker` запрещён (Ф5).
- Между Ф4 и Ф5 не ловятся:
  - относительный выход kernel в домен, реализации и раннеры (белый список kernel разрешает `../**`);
  - `gen module app` (резерв `backend/app`);
  - модуль домена с именем `kernel`.

  Внутри трека релиза между фазами нет.
- Глоб ARC-09 `runners/*/src/main.ts` исключает и `runners/assembly/src/main.ts`, если такой файл появится. Сборка — не раннер-процесс; точный список раннеров даст Ф5 (`ArchApp.runners`).
- Изолированный линкер Bun в `consumer-e2e.sh`: каждый пакет должен объявить, что импортирует (сборка — `@<scope>/kernel`, `@<scope>/domain`; CLI — `@<scope>/assembly`). Иначе `bun run check` проекта красный сразу после `init`. Решение 4 под это и написано.

## Правила (ID rules.md)

ARC-02 (линтер kernel и домена), ARC-07/ARC-08 (пути шаблона `arch-check`, тексты прежние), ARC-09, DOM-01, TST-07 (каталоги карты), CODE-04, TST-05, TST-06, TST-08. Решения: D-106 (раскладка, `be`), D-52, D-53 (место `AppUser`), D-70.

## Открытые вопросы

Стратегических нет. Тактика решена: решения 2, 4, 5 (вариант «а»), 7, 9. Для ревью: если `kernel` в `single` должен иметь `index.ts` (вариант «б»), правка — один файл шаблона, импорт `kernel` в `single` и, за границами, учебное приложение (Ф2).

## Отчёты

### Автор пакета (Opus), 4a — `dmg-core@8a85b5d`

- Red: 41 (28 unit — старые значения и пути; 13 случаев e2e карты линтера `single`). Тесты `main.test.ts` с явной раскладкой «как у single» прошли сразу.
- Green (гейт оркестратора): `check` 2085 pass / 0 fail / 176 файлов (2084 − 1 TST-08 + 1 «сборка импортирует AppUser из kernel» + 1 e2e `wire.ts` → TST-07); `e2e` ok. Предупреждения `docs:covers` — прежний хвост Ф2.
- Критерии 4a: diff `.monorepo.test.ts` пуст; в e2e изменён только `SINGLE_VIOLATIONS`; `rg` 4a пуст (строже: в `monorepo()` путь — шаблон `${domain}/shared`); `src/arch`, `src/testing`, `kinds/*.ts` не менялись.
- Удалён (TST-08): `project-scaffold.test.ts` «CallerResolver — результат с отказом делегирования».
- Отступления: JSDoc `appUser()` — D-53, D-106 в первом предложении (CODE-04), шаблон общий — JSDoc `app-user.ts` monorepo тоже изменился; `README.md:73` (пути `gen module` по умолчанию); `layout.test.ts:80-85,106,123-132,147` — под новые значения и критерий; JSDoc `GenLayout` сжат (CODE-04); проверка порядка ключей `gen` в тесте `dmg-core.json`.

### Автор пакета (Opus), 4b — `dmg-core@eac4528`, `verified:` — `8d0770c`

- Red: 54 (24 unit — `monorepo.test` 18, `lint-map.test` 5, `project-init.test` 1; 30 случаев e2e — каркас monorepo, kernel, карта линтера, ArchChecker, срез `gen`). `module-package.test` с явной раскладкой прошёл сразу.
- Green (гейт оркестратора): `check` 2093 pass / 0 fail (2085 + 8: lint-map +5 −1, monorepo.test +1 −4, e2e +8 −1); `e2e` ok, оба профиля.
- Критерии: первый `rg` пуст; `git diff 8a85b5d -- src/arch src/testing` пуст; `ArchApp` в шаблоне — прежняя форма. Второй `rg` буквально не пуст: `domain/src` — подстрока `platform/domain/src`, `modules/` — `node_modules/`, `src/runner\b` ловит `runner-cli`. Пуст вариант с границами: `rg -nP "(?<!platform/)domain/src|(?<![\w-])app/src|(?<!node_)modules/|src/domain/|@acme/app\b|src/runner(?![s-])" src/cli/scaffold scripts/consumer-e2e.sh` — принят как критерий.
- Удалены (TST-08) — по строкам 4b таблицы; `arch-check.ts` сужен до `root`/`runners`.
- Отступления: `lint-map.test` +5 (отдельный тест сообщения и белого списка домена); тест CLI — `peerDependencies.valibot` вместо `expect.any`; JSDoc входов домена (D-93) и kernel (D-53, D-106), сжат JSDoc `ScaffoldLayout.monorepo` (CODE-04); белый список kernel и домена — константа `PLATFORM_ONLY`; в пример `naming.md` §5 добавлен `appDef`.

### Ревью (`dmg-reviewer`, Opus) — diff `0926295..8d0770c`

error и major нет; утечек в Ф5/Ф6/Ф8 нет; раскладка и пакеты совпадают со spec и решением 4; карта линтера совпадает с `rules.md`. 9 minor исправлены — `dmg-core@a32db36` (`check` 2093 pass, `e2e` ok): дубли `lint-map.test` удалены (вопрос ревью — решено удалить); e2e — `b.policy.ts` с импортом kernel (`[]`), выходы `single` по файлам на группу; CODE-04 в JSDoc (`D-04` убран, `D-106` скобкой); `README.md:88`; строка `be` в `naming.md` §1 — по форме таблицы, описание абзацем. Вне границ: `naming.md:56,70` (`<app>/<m>/`) — Ф8, словарь.

Дубли вне границ: не найдены.

### Удалённые тесты (для `summary.md`)

| Тест | Что защищал → где покрыто |
|---|---|
| `project-scaffold.test.ts` «CallerResolver — результат с отказом делегирования» | сигнатура в `app.types.ts` → e2e «tsc чист» и «тесты каркаса зелёные» (`app.test.ts` «заявка на делегирование — DELEGATION_DENIED») |
| `.monorepo.test.ts` «пути — от переданного root» | `join(root, …)` не зависит от профиля → `project-scaffold.test.ts` |
| `.monorepo.test.ts` «.gitignore содержит graph.json» | `ProjectFiles.root()` один → `project-scaffold.test.ts` |
| `.monorepo.test.ts` «acme.app.ts — маркеры» | шаблон `appDef()` один → `project-scaffold.test.ts`; имя со scope — `.monorepo.test.ts` |
| `.monorepo.test.ts` «app.ts — маркеры» | шаблон `app()` один → `project-scaffold.test.ts`; маркеры в monorepo — e2e срез `gen` |
| `.monorepo.test.ts` «domain/src/index.ts экспортирует AppDef» | слит → «вход домена — только AppDef приложения, без AppUser» |
| `.monorepo.test.ts` «arch-check.ts» | сужен до `root`/`runners`; остальное → `project-scaffold.test.ts` |
| e2e `domain/src/v/escape-app.ts` | выход домена в сборку → `escape-runners.ts` (группа `runners`) |
| `lint-map.test.ts` итерация `monorepo` в «каждый плагин» | строки-плагины не зависят от каталогов → итерация `single` |
| `lint-map.test.ts` «monorepo: kernel не видит домен» | → e2e `platform/kernel/src/domain.ts` → ARC-02; форма списка — «single: строка kernel первой» |
| `lint-map.test.ts` «monorepo: домен видит вход @<scope>/kernel, но не подпути» | → e2e `platform/domain/src/v/kernel.ts` (нет нарушения), `kernel-deep.ts` → ARC-02 |
