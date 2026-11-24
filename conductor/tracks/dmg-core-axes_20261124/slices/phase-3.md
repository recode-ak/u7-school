# Бриф среза: dmg-core-axes / Фаза 3 — ключи `gen`

Черновик — `dmg-tech-lead` (Sonnet), 2026-11-24; принят оркестратором без правок. Репо пакета `~/dev/tools/dmg/dmg-core`, база `23ba554`. Фаза только переименовывает: значения по умолчанию прежние (смена — Ф4), проверяющий слоёв, `ArchApp`, `dirs()` — Ф5.

## Границы

**Меняем (пути от корня пакета):**
- `src/gen/layout.ts`: поля `GenLayoutSettings` (`:6-32`), `FIELDS` (`:35-42`), `defaultCompositionRoot` (`:67`), `settingsFrom` (`:83-137`), методы (`:149-226`), `describe` (`:217-225`).
- `src/arch/file-checker.ts:14`: `ModuleLayout { domain, backend }`; `dir.app` → `dir.backend` в `:80, :88, :129, :137`. Тексты нарушений не меняются.
- `src/arch/assembly-checker.ts:61, :70, :161, :166`: `dir.app` → `dir.backend` (механика; файл удаляется в Ф5).
- `src/gen/kinds/app-aggregate.ts:39, :75` (`appDir` → `backendDir`).
- `src/gen/kinds/app-wiring.ts:41, :109, :121, :123` (`compositionDir` → `assemblyDir`, `compositionPackage` → `assemblyPackage`) и тексты подсказок с `gen.compositionRoot`.
- `src/cli/scaffold/scaffold-layout.ts:43` (`compositionRoot: GenLayout.defaultCompositionRoot` → `assembly: GenLayout.defaultAssembly`), `:87` (`app:` → `backend:`), `:90` (`compositionRoot` → `assembly`). Поля `ScaffoldLayout.data` `app`/`domain`/`runner` — пути каркаса, не трогаем (Ф4).
- `src/testing/example/example.arch.ts:19`: `app:` → `backend:` в `layout`.
- `src/cli/scaffold/project-files.ts`: кода не меняет (шаблон `arch-check` зовёт `layout.module(m)`); затрагивается только тест.
- Тесты — «Потребители»; документы — «Документы».

**Не трогаем:** значения по умолчанию, каркас, `app-sources.ts`, `lint-map.ts` (Ф4); `ArchApp`, конструктор `ArchChecker`, `FrameworkDirs`, `GenLayout.dirs()` (Ф5); `docs/decisions.md` (D-106 «Что сломано» — сверить имена, не править); u7-school `dmg-core.json` (трек 3).

## Решения брифа

1. **`kernel` и `assembly` по умолчанию — только при раскладке по умолчанию** (вариант «а» вопроса 1 брифа Ф1), как сейчас `compositionRoot` (`layout.ts:171-178`): `defaults` остаются `{ domain, backend }`, значения `kernel`/`assembly` вычисляет приватный резолвер по сравнению с `defaults`.
2. **`kernel` по умолчанию в Ф3 — `src/domain/shared`** (`GenLayout.defaultKernel`): «общее под доменом» прежней раскладки — `scaffold-layout.ts:54,100` (`domain/shared/app-user`). Ф4 меняет константу на `platform/kernel`. `init` ключ `kernel` в `dmg-core.json` в Ф3 не пишет.
3. **`dirs()`/`FrameworkDirs` — в Ф5**: в Ф3 потребителя нет. Семантика для Ф5: `dirs()` бросает `Error` с именем ключа, если `assembly` или `kernel` не определены. `kernelDir(): string | undefined` — в Ф3 (симметричен `assemblyDir()`).
4. **Старые ключи — ошибка без псевдонима**, проверка в `settingsFrom` до проверки «неизвестное поле». `RENAMED = { app: 'backend', compositionRoot: 'assembly' }`.
5. **Ограничение пакета** — `gen.package — gen.backend должен оканчиваться на /src` (как с `app`, `layout.ts:128-133`); порядок проверок прежний.
6. **Имена методов:** `appDir` → `backendDir`, `compositionDir` → `assemblyDir`, `compositionPackage` → `assemblyPackage`, новый `kernelDir`; `defaultCompositionRoot` → `defaultAssembly`, новая `defaultKernel`. Остальные — без изменений.
7. **`describe()`**: «прикладной слой» → «реализация», «корень сборки» → «сборка», «(gen.compositionRoot)» → «(gen.assembly)»; новый сегмент `kernel — <путь | не задан (gen.kernel)>` перед «манифест приложения».

## Шаги

1. Red (автор пакета, Opus): переписать `src/gen/layout.test.ts` по разделу «Red-тесты»; убедиться, что новые падают.
2. Реализация (тот же автор): `layout.ts`; механика `file-checker.ts`, `assembly-checker.ts`; потребители `kinds/app-aggregate.ts`, `kinds/app-wiring.ts`, `scaffold-layout.ts`, `example.arch.ts`; тесты потребителей; документы. `bun run check`, `bun run e2e`.
3. Ревью — `dmg-reviewer` (Opus).

## Было → станет

### Секция `gen` (`dmg-core.json`)

| Было | Станет | Валидация | По умолчанию |
|---|---|---|---|
| `domain` | `domain` | шаблон с `{m}` | `src/domain/{m}` |
| `app` | `backend` | шаблон с `{m}` | `src/app/{m}` |
| `compositionRoot` | `assembly` | путь без `{m}` | `src/app` только при раскладке по умолчанию |
| — | `kernel` | путь без `{m}` | `src/domain/shared` только при раскладке по умолчанию |
| `domainImport`, `appDef` | без изменений | — | — |
| `package` | требует `backend` на `/src` | — | — |

`FIELDS` = `['domain', 'backend', 'kernel', 'domainImport', 'package', 'assembly', 'appDef']`. `backend: string` обязательный, `kernel?`, `assembly?`.

### Тексты ошибок (префикс `dmg-core.json: `)

| Условие | Текст |
|---|---|
| ключ `app` | `gen.app переименован в gen.backend` |
| ключ `compositionRoot` | `gen.compositionRoot переименован в gen.assembly` |
| `backend` не шаблон с `{m}` | `gen.backend — шаблон пути с {m}` |
| `assembly` с `{m}` или не строка | `gen.assembly — путь каталога без {m}` |
| `kernel` с `{m}` или не строка | `gen.kernel — путь каталога без {m}` |
| `package`, `backend` без `/src` | `gen.package — gen.backend должен оканчиваться на /src` |
| прочее | без изменений |

### Методы `GenLayout`

| Было | Станет |
|---|---|
| `appDir(m)` | `backendDir(m)` |
| `module(m): { domain, app }` | `module(m): { domain, backend }` |
| `compositionDir()` | `assemblyDir()` |
| `compositionPackage()` | `assemblyPackage()` |
| — | `kernelDir(): string \| undefined` |
| `static defaultCompositionRoot` | `static defaultAssembly = 'src/app'`, `static defaultKernel = 'src/domain/shared'` |
| приват. `compositionRoot()` | приват. общий резолвер для `assembly`/`kernel` |

`describe()` по умолчанию: `Раскладка: домен — src/domain/{m}, реализация — src/app/{m}, импорт домена — относительный, сборка — src/app, kernel — src/domain/shared, манифест приложения — не задан (gen.appDef)`; своя раскладка без ключей: `…, сборка — не задана (gen.assembly), kernel — не задан (gen.kernel), …`.

`ModuleLayout` (`file-checker.ts:14`): `{ readonly domain: string; readonly backend: string }` — «домен и пакет реализации».

## Сохраняемое поведение

- Ветки `settingsFrom`, пути (`path()`), `domainImport`, `package()` (`dir` — каталог реализации без `/src`), `appDefFile()`; маркеры и подсказки генератора (имя ключа в подсказке — `gen.assembly`).
- Результат `init`/`gen` на значениях по умолчанию побайтно прежний, кроме первой строки (`describe`).
- Тесты, закрепляющие тексты: `layout.test.ts:67,69,178,225,258` (`describe`); `app-wiring.test.ts:16,59,67,92,137`; `project-scaffold.test.ts:200,207`; `project-scaffold.monorepo.test.ts:234-237`; `dmg-core-cli.test.ts:108,288,309,337`.

## Потребители

`rg -n "compositionRoot|compositionDir|compositionPackage|appDir|defaultCompositionRoot|ModuleLayout|dir\.app|gen\.app" src docs README.md llms.txt skills agents scripts` — `scripts`, `skills`, `agents`, `llms.txt` пусты.

Код — «Границы». Без правок: `arch-checker.ts:9,20,42`, `arch/index.ts:18`, `cli-config.ts:42,93` (проверить, что ошибка старого ключа доходит через `parse`, образец — `dmg-core-cli.test.ts:362`), `dmg-core-cli.ts:142`.

Тесты (замена `app:` → `backend:`, `compositionRoot` → `assembly`, имён методов): `src/gen/{layout,cli,e2e,pair-rule,validate,main}.test.ts`, `src/gen/kinds/{aggregate,service,operation,module,app-module,app-aggregate,app-wiring,module-package}.test.ts`, `src/cli/dmg-core-cli.test.ts`, `src/cli/scaffold/project-scaffold{,.monorepo}.test.ts`, `src/arch/{arch-checker,arch-report,file-checker,assembly-checker}.test.ts`.

## Red-тесты `src/gen/layout.test.ts`

Новые:
1. `gen.app` → `gen.app переименован в gen.backend` (значение не важно).
2. `gen.compositionRoot` → `gen.compositionRoot переименован в gen.assembly`.
3. Старый ключ проверяется раньше неизвестного поля: `{ app: 'p/{m}', root: '.' }` — ошибка про `app`.
4. `gen.assembly`: `'app/src'` принимается; `'a/{m}'`, `1` → `gen.assembly — путь каталога без {m}` (заменяет тест `compositionRoot`, `:182-192`).
5. `gen.kernel`: `'platform/kernel'` принимается; `'k/{m}'`, `1` → `gen.kernel — путь каталога без {m}`.
6. `gen.package` без `/src` у `backend` → `gen.package — gen.backend должен оканчиваться на /src` (замена `:138-140`).
7. `{ backend: 'src/app' }` → `gen.backend — шаблон пути с {m}`.
8. `kernelDir`: заданный ключ — от корня; по умолчанию — `src/domain/shared`; своя раскладка без ключа — `undefined`.
9. `assemblyDir`/`assemblyPackage` — переименованные тесты `:195-220`.
10. `describe` — сегменты `kernel — …`, `(gen.kernel)`, `(gen.assembly)`.
11. `GenLayout.read` с `dmg-core.json` со старым ключом бросает ту же ошибку (один сквозной тест).

Переписать (ключи и слова): `:6-15`, `:18-32`, `:53-63`, `:65-72`, `:74-97`, `:104-119`, `:121-179`, `:222-228`, `:254-262`.

**TST-08:** удалений нет — все тесты защищают живое поведение; `:182-192` и `:210-220` переименовываются. Дублей вне границ нет.

## Критерии приёмки

- `bun run check` и `bun run e2e` пакета зелёные.
- Тесты «`gen.app` → `gen.backend`», «`gen.compositionRoot` → `gen.assembly`», `package` без `/src` у `backend`.
- `rg "compositionRoot|dir\.app\b" src` — только текст ошибки (`RENAMED` в `layout.ts`) и тесты на него.
- Пусто: `rg "appDir\b|compositionDir|compositionPackage|defaultCompositionRoot" src docs README.md llms.txt skills agents scripts`; `rg "прикладной слой — " src/gen/layout.ts`.
- `rg "gen\.(app|compositionRoot)\b" docs README.md llms.txt skills agents` — только строка «переименовано» в `naming.md`.
- Число тестов растёт (новое поведение), остальные — только переименование.

## Документы

`bun run docs:impact` по изменённым исходникам → `concepts/layers.md`, `concepts/manifests.md`, `concepts/reading-a-module.md`, `guides/app.md`, `guides/project.md`.

| Документ | Что делать |
|---|---|
| `reference/naming.md` §5 (`:111-136`) | таблица: `backend`, `assembly`, новая строка `kernel`; `package` — «требует `backend` на `/src`»; пример JSON — `"backend"`; строка «старые `app` и `compositionRoot` — ошибка с новым именем»; значения прежние |
| `guides/project.md:37,38,88,90` | `compositionRoot` → `assembly`, `gen.compositionRoot` → `gen.assembly` |
| `guides/app.md`, `concepts/*`, `reference/layers.md`, `README.md`, `llms.txt` | ключей `gen` нет — не затронуто; `verified:` сверить по `docs:covers` |
| `decisions.md`, `skills/`, `agents/` | не трогаем |

## Правила (ID rules.md)

CODE-04, TST-05, TST-06, TST-08, TST-09; ARC-06/ARC-07 — только механика `dir.app` → `dir.backend`. Новых ID нет.

## Открытые вопросы

Нет. Оговорка для ревью: если `kernel` должен быть без значения по умолчанию — правка одной строки `defaultKernel` и теста 8.

## Отчёты

### Автор пакета (Opus) — `dmg-core@06429f5`, `c45ae41`

- Red: `layout.test.ts` 26 → 30 тестов, 24 red по ожидаемым причинам. Старые ключи 1–3 — один тест; 6, 7 — дописаны в тесты ошибок. Тест порядка — `{ root: '.', app }`: неизвестное поле первым, поэтому старые ключи проверяются отдельным проходом.
- Green: `check` 2086 pass / 0 fail (база 2082 + 4), `e2e` ok. Ошибка старого ключа доходит через `CliConfig.parse` (проверено вручную; путь тот же `settingsFrom`).
- Отступления: `src/gen/kinds/app-module.ts:19`, `operation.ts` — тоже звали `appDir`, в «Границах» брифа не было (без них не собирается); подсказка генератора — «Корень сборки не задан (gen.assembly …)», сменён только ключ.
- По ревью: «сборка — не задана (gen.assembly)» (род); `appModule` → `backendModule` в `operation.ts`.
- `verified: 06429f5` — `concepts/{layers,manifests,reading-a-module}`, `guides/{app,module,use-case}`, `reference/testing`: ключей `gen` и `ModuleLayout` в них нет. Предупреждения `guides/graph-extension.md`, `reference/graph.md` — хвост Ф2 (перенос `screen/`), на задачу сверки `verified:` Ф7.

### Ревью (`dmg-reviewer`, Opus)

error и major нет; diff соответствует брифу, утечек в Ф4/Ф5 нет. minor: род в `describe` — исправлен; `appModule` — исправлен; неполный список потребителей брифа — принято (отступление автора); `verified:` — отдельный коммит `c45ae41`. Подсказка «Корень сборки» согласуется с ARC-07 (синоним, D-50), словарь — Ф8.

Дубли вне границ (область трека — удаляются отдельным коммитом, TST-08): `app-module.test.ts:143` ↔ `app-wiring.test.ts:159`; `app-module.test.ts:158` ↔ `app-wiring.test.ts:431,440,450`, `main.test.ts:101`.

### Удалённые тесты (`dmg-core@0926295`, для `summary.md`)

`planAppModule` своей логики подключения нет — передаёт `AppWiring.moduleEdits()`, `moduleDependencies()`, `moduleNotes()`; проверки, которых не было у владельца, перенесены в `app-wiring.test.ts`. Итог: 2084 pass (база 2082 + 4 новых − 2 дубля).

| Тест | Что защищал → где покрыто |
|---|---|
| `app-module.test.ts` «gen.package, корень сборки не на /src — зависимость вручную с каталогом» | зависимость не вписывается, подсказка с каталогом `app` и `bun install` → `app-wiring.test.ts` «корень сборки не на /src — зависимость вручную с каталогом» (добавлены пустой `moduleDependencies()`, текст «с каталогом app», `bun install`) |
| `app-module.test.ts` «своя раскладка без gen.assembly — правок нет, общая подсказка» | правок нет → `app-wiring.test.ts` «своя раскладка без assembly и appDef — правок нет»; подсказка `gen.assembly`/`gen.appDef` → «без assembly и appDef — общая подсказка…»; элемент списка, вход пакета, контракт, пустые зависимости → «без assembly — подсказка без правок: элемент списка, вход пакета, контракт»; ложного `src/app/app.ts` нет → `main.test.ts:101` |
