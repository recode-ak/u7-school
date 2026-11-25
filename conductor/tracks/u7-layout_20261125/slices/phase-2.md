# Бриф среза: u7-layout / Фаза 2 — `backend/<m>` и `runners/assembly` (`dmg-core` 0.6.4)

Spec — [spec.md](../spec.md) (ФР-3, ФР-4, ФР-10, Р-2, Р-3, Р-6, Р-11, Р-12), план — [plan.md](../plan.md) «Фаза 2», «Рамка», «Решено без вопроса». Черновик — `dmg-tech-lead` (Opus, high), 2026-11-25, сверен с кодом на `f53fd65`. Скрипты переноса и замен прогнаны на копии репо: Скрипт 0 — 286 `R100`, 0 прочих; после Скрипта 1, шага flash и правки О-1 — `dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check`, `gen:e2e` зелёные, `bun test` — **3726 pass, 0 fail**, `graph-diff` — 0, капсула 8/8. Стратегических вопросов нет; тактические решены рекомендацией (раздел «Решённые вопросы»).

## Расхождения плана и spec с кодом

| # | Что | Где | Решение |
|---|---|---|---|
| 1 | План: «логгер и часы из `platform/core/src/shared` — в сборку» в Ф2. Старый UI в `core` пишет в глобальный логгер относительными импортами, а ARC-01 запрещает `core` импортировать любой `@u7-scl/*`, кроме себя. Перенос логгера сейчас = `core → @u7-scl/assembly` (ARC-01, платформа зависит от раннера) или вторая копия `globalLogger` (`setGlobalLogger` в `main.ts` не дойдёт до старого UI — логи молча пропадут). Импорты `now` в раннере смешаны с `md*` в одной строке (`progress.ts`, `create-stream.ts`, `bot-transport.ts`, `json-file-repo.ts`) — их пришлось бы делить дважды, в Ф2 и в Ф3 | `biome.json:117-131`; `platform/core/src/ui/bot/bot-controller.ts:3-4`, `bot-ui-story.ts:3-4`; 35 файлов раннера с `Logger`/`now` из `@u7-scl/core/shared` | **Т-1:** `logger.ts`, `console-logger.ts`, `now.ts` (с тестами) переезжают в Ф3 вместе со старым UI; в Ф2 сборка ещё зависит от `@u7-scl/core` (только `/shared`). `app-clock.ts` (часы сборки) уже в `platform/app` и переезжает сейчас. **В план:** строку Ф2 поправить, в Ф3 добавить перенос логгера и `now` в `runners/assembly/src` |
| 2 | `DomainArch.runners` строится обходом `readdirSync('runners')`: после переноса `runners/assembly/src` попадает в раннеры → `arch:check` даёт ARC-08 ×7 (сборка импортирует `be-*`), а ARC-07 молча выключается (корень сборки в `skip` своих же раннеров, `AssemblyChecker` 0.6.4) | `scripts/domain-arch.ts:20-25,39`; `node_modules/dmg-core/src/arch/assembly-checker.ts:54-64` | О-1: сборка исключена из `RUNNERS`. Проверено на копии: ARC-08 — 0; мутация ловит ARC-07 |
| 3 | Lint ARC-08 висит на `runners/**`: сборка получила бы правило раннера, которого у `platform/app` не было | `biome.json:653` | Скрипт 1: `["runners/**", "!runners/assembly/**"]` (Т-2); набор override каждого перенесённого `.ts` — тот же (скрипт `f2-biome-map.ts`: 248 файлов, 0 расхождений) |
| 4 | `assemblyPackages` читает жёсткий путь `platform/app/package.json` — после переноса ENOENT; сборка находится обходом `runners/*` | `scripts/arch-check.ts:66-77` | Скрипт 1 |
| 5 | У `@u7-scl/course` нет `exports` (только `module`); после снятия `paths` `tsc` не находит пакет: `TS2307 '@u7-scl/be-course'` (проверено) | `modules/course/package.json:1-18`; `tsconfig.json:25` | F-1: `"exports": {".": "./src/index.ts"}` |
| 6 | План: «необъявленные `@u7-scl/domain`, `dmg-core`, `valibot`, `openai` у `authoring/w3school`». По скрипту: у `w3school` не объявлен только `openai`; `@u7-scl/domain`/`dmg-core`/`valibot` не объявлены у пяти реализаций и сборки; лишние `be-*` — у `peer-review`, `stream`, `wish` и раннера | таблица «Зависимости (ARC-14)» | F-2 по таблице |
| 7 | План: «снять неиспользуемые `be-*` у раннера» — `be-wish` и `be-peer-review` используются: репозитории в помощнике тестов | `runners/u7-bot/tests/helpers/test-app.ts:3-4` | Остаются до Ф3 (Р-9: `test-app` → `@u7-scl/assembly/testing`); снимаются 4 других |
| 8 | План: скрипты `distribute-*`, `update-stream-snapshot`, `list-lessons` — на `@u7-scl/assembly`. Они не импортируют `@u7-scl/app`: идут через `scripts/_app.ts` и `_course-client.ts`. Напрямую импортируют 3 скрипта | `scripts/{_app,call-uc,data-audit}.ts` | Меняются три; остальные — без правок |
| 9 | spec:25 «`@u7-scl/app` — 40 импортов»: в `.ts` — 36 файлов (30 раннера, 3 скрипта, 3 строки-фикстуры в тестах `scripts/`), в одном — подпуть `@u7-scl/app/u7-app` (строка теста) | `rg -c "@u7-scl/app" -g '*.ts'` | Для сведения |
| 10 | Глобальная замена `'@u7-scl/<m>'` ломает 2 теста `planGate`: в `agent-gate.test.ts` это имена пакетов-примеров (`ws('user', …)` даёт `@u7-scl/user`), а не импорты | `scripts/agent-gate.test.ts:22-32` | Файл исключён из замены имён; пути `modules/` → `backend/` в нём меняются (как `domain/src` в Ф1) |
| 11 | План: «число тестов = Ф0». Ф1 закончилась на 3726 (Ф0 — 3728); в Ф2 тесты не удаляются и не добавляются | `summary.md` | Критерий — **3726** |
| 12 | `platform/core` не объявляет `markdown-to-telegram`; раннер импортирует псевдоним `@u7-scl/test-helpers` (36 файлов) | `platform/core/src/shared/markdown.ts`; `runners/u7-bot/tests/**` | Ф3 (план Ф3 — оба пункта); в Ф2 не трогать |
| 13 | Игнорируемые каталоги в старых местах (основной репо): `modules/{course,stream,user}/node_modules`, `modules/{peer-review,user}/coverage`; у `platform/app` — нет. `git mv` каталога унёс бы их в `backend/` | `git status --ignored --porcelain modules platform/app` | `rm -rf` в Скрипте 0 до переноса, проверка — пустой `--ignored` |
| 14 | В фикстуре домена `@u7-scl/user` (пример «домен импортирует прикладной слой») | `lint-fixtures/platform/domain/src/m/arc-02.ts.txt:2` | → `@u7-scl/be-user` (Скрипт 1) |
| 15 | После переноса файлы `runners/assembly/src` читают и `readPackageSources`, и `readAppSources`: нарушение ARC-04 в сборке печатается дважды. У `runners/u7-bot/src` так было и раньше | `scripts/arch-check.ts:47-49,80-91,161` | Не правится: `checkContractImports` снимается в Ф4 (Р-7) |

## Границы

- Переезжают (`git mv`, отдельный коммит): `modules/<m>` (7 пакетов, 253 файла) → `backend/<m>`; `platform/app` (23 файла: `src/`, `tests/`, `bunfig.toml`, `package.json`, `tsconfig.json`) → `runners/assembly`; `lint-fixtures/modules` (6) → `lint-fixtures/backend`; `lint-fixtures/platform/app` (4) → `lint-fixtures/runners/assembly`.
- Правятся: `package.json` всех `backend/*`, `runners/{assembly,u7-bot}`, `authoring/w3school`; корневые `package.json` (`workspaces`), `tsconfig.json` (`paths` модулей и `@u7-scl/app`), `dmg-core.json` (`gen.app`), `biome.json`, `bun.lock`; импорты `@u7-scl/app`/`@u7-scl/<m>` (36 + 3 файла `.ts`, 5 фикстур `.ts.txt`); `scripts/{domain-arch,domain-check,arch-check}.ts` и тесты `scripts/{domain-check,domain-arch,arch-check,agent-gate,subagent-gate,ui-code-scanner}.test.ts`; комментарии `backend/wish/src/wish/uc/create-{course,module}-wish.uc.test.ts`; `conductor/debt/{code,tests,README}.md`; `conductor/architecture/decisions.md` (D-OS-4); документы Т-9.
- Не трогать: `platform/core` (логгер, часы, markdown, старый UI — Ф3), `platform/{domain,kernel}`, `ui/`, утверждения тестов, `bunfig.toml`/`preload` (Ф3), псевдонимы `paths` `@u7-scl/core/*`, `@u7-scl/bot/*`, `@u7-scl/test-helpers/*` (Ф3), корневой `package.json` кроме `workspaces`, `pm2.config.cjs` (точка входа `runners/u7-bot/src/main.ts` прежняя), версия `dmg-core` (0.6.4), `data/`, `graph.json`. Прочие документы — Ф6.

## Решения брифа

1. **Пакеты.** `backend/<m>` — `@u7-scl/be-<m>` (D-OS-2, `naming.md` §1 `dmg-core`), `runners/assembly` — `@u7-scl/assembly`; каталоги — полным словом. `tsconfig.json` пакетов не меняются: глубина та же (`../../tsconfig.json`); `bunfig.toml` — тоже (`../../scripts/test-preload.ts`).
2. **Сборка — корень приложения, а не раннер.** `DomainArch.root` = `runners/assembly/src`; `DomainArch.runners` — раннеры без сборки (О-1); lint ARC-08 — `runners/**` без `runners/assembly/**`; ARC-07 (lint и `AssemblyChecker`) — на `runners/assembly/src/**`. `checkModuleImports` (ARC-06): каталог корня и раннеров — `^runners/`, пакеты — обходом `runners/*/package.json` (`@u7-scl/assembly`, `@u7-scl/bot`).
3. **`paths` модулей и `@u7-scl/app` сняты** (`tsconfig.json:25-34`, 10 строк): разрешение — по `exports` и ссылкам `node_modules/@u7-scl/*` (нужен `bun install`). Спецификаторы в коде — только `@u7-scl/be-<m>`, `@u7-scl/be-<m>/infra` (фикстуры линтера) и `@u7-scl/assembly`: всё покрыто `exports` после F-1 (`be-course`). Псевдоним `@u7-scl/questionnaire/api` вёл в несуществующий вход, импортёров нет.
4. **Зависимости (ARC-14)** — по таблице скрипта `f2-deps.ts`: каждый пакет объявляет то, что импортирует; реализации не объявляют друг друга (ARC-06: связь — фасады через `deps`). Версии — как у соседей: `valibot` `^1.0.0` (`backend/course`, `platform/kernel`), `openai` `^6.49.0` (корень), `dmg-core` — тег `#v0.6.4`.
5. **Линтер**: `"modules/` → `"backend/`, `"platform/app/src/**"` → `"runners/assembly/src/**"`; группы ARC-06 и ARC-07 — `@u7-scl/be-<m>`, `@u7-scl/be-<m>/**`; сообщения ARC-07 называют вход `@u7-scl/be-<m>`, сообщения ARC-06 — имена модулей (как были). Где у `platform/app` правило шло через `platform/*/src/**` или `platform/**`, у `runners/assembly` его даёт `runners/*/src/**` или `runners/**` (ARC-09, DOM-17 ×2, API-05) — набор override на каждом файле прежний (`f2-biome-map.ts`).
6. **`gen`**: `gen.app` → `backend/{m}/src`; `gen.package` и `gen.compositionRoot` не задаются (Р-8 — Ф4, ключи 0.8.0): `gen module` по-прежнему не создаёт пакет; `gen:e2e` создаёт и убирает `backend/genprobe` (проверено).
7. **Данные школы** (`U7_SCHOOL_STATIC`, `TEST_SCHOOL`, Р-6) переезжают с `school/` сборки без правок; учёт — `C-DEBT-59`; D-OS-4.
8. **`git mv` и замены — скрипты оркестратора, не LLM** (deepseek.md §4.1); таблицы импортов и зависимостей — скрипты `f2-deps.ts`, `f2-biome-map.ts` (приложение).

## Шаги

| # | Кто | Что |
|---|---|---|
| 0 | оркестратор | Скрипт 0 → коммит `refactor(layout): Ф2 — git mv modules → backend, platform/app → runners/assembly`. Гейт между коммитами красный по природе переноса |
| 1 | оркестратор | Скрипт 1: имена пакетов, импорты, конфиги, `biome`, проверки проекта, долг, `biome check --write`. Без коммита |
| 2 | flash (`migrator`, `--label F2-backend`) | F-1…F-5: `exports` `be-course`, зависимости по таблице, `bun install`, проверки |
| 3 | автор (Opus) | О-1…О-5: `DomainArch.runners` (red — `arch-check.test.ts:20`), `C-DEBT-59`, D-OS-4, документы Т-9; затем `bun run check`, `graph-diff`, капсула, `f2-deps.ts`, `f2-biome-map.ts` → коммит(ы) |
| 4 | `dmg-data-keeper` (flash, `--label F2-data`) | Сверка данных — раздел «Сверка данных» |
| 5 | `dmg-reviewer` (Opus) | diff `-M`; чек-лист «путь ↔ таблица», `git diff --numstat`, мутации критерия 8 |

`dmg-test-designer` не вызывается: нового поведения нет; единственная правка логики (О-1) держится существующим тестом `arch-check.test.ts:20` («зарегистрированные приложения — без нарушений»), он красный после Скрипта 1.

### Скрипт 0 — перенос (`bash f2-move.sh <корень>`)

```bash
#!/usr/bin/env bash
# Ф2 u7-layout: перенос git mv — отдельный коммит (R100). bash f2-move.sh <корень репо>
# modules/<m> → backend/<m>, platform/app → runners/assembly, фикстуры линтера — следом.
# Логгер и часы platform/core/src/shared остаются до Ф3 (бриф, Т-1).
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- modules platform/app lint-fixtures)" \
  || { echo "незакоммиченные правки в modules/ platform/app/ lint-fixtures/ — стоп"; exit 1; }
test ! -e backend && test ! -e runners/assembly \
  || { echo "backend/ или runners/assembly уже есть — стоп"; exit 1; }
# 1. игнорируемое в старых местах (git mv каталога унёс бы его с собой): node_modules, coverage
rm -rf modules/*/node_modules modules/*/coverage platform/app/node_modules platform/app/coverage
test -z "$(git status --ignored --porcelain -- modules platform/app)" \
  || { echo "в modules/ или platform/app остались игнорируемые файлы:"; git status --ignored --porcelain -- modules platform/app; exit 1; }
# 2. реализации модулей (253 файла)
mkdir -p backend
for m in course dossier peer-review questionnaire stream user wish; do
  git mv "modules/$m" "backend/$m"
done
rmdir modules
# 3. сборка (23 файла, с tests/ и bunfig.toml)
git mv platform/app runners/assembly
# 4. фикстуры линтера (6 + 4)
git mv lint-fixtures/modules lint-fixtures/backend
git mv lint-fixtures/platform/app lint-fixtures/runners/assembly
test ! -e modules && test ! -e platform/app && test ! -e lint-fixtures/modules && test ! -e lint-fixtures/platform/app
echo "перенос: $(git diff --cached -M --name-status | grep -c '^R100') R100, прочих — $(git diff --cached -M --name-status | grep -vc '^R100' || true)"
```

Итог на копии (с подложенными `modules/user/node_modules/.bin`, `modules/peer-review/coverage/x`): `перенос: 286 R100, прочих — 0`; `git show -M --name-status` — 286 `R100` (253 + 23 + 10).

### Скрипт 1 — замены (`bash f2-edit.sh <корень>`, после коммита переноса)

```bash
#!/usr/bin/env bash
# Ф2 u7-layout: замены путей, имён пакетов и импортов. bash f2-edit.sh <корень репо>
# После коммита переноса (f2-move.sh). Зависимости package.json (ARC-14) и bun install — шаг flash.
set -euo pipefail
cd "$1"
M='course|dossier|peer-review|questionnaire|stream|user|wish'
# `modules/` как путь, а не хвост `node_modules/` или `.modules`
P_MOD='(?<![\w.\/-])modules/'
# --- 1. имена пакетов и строки зависимостей workspace
for m in course dossier peer-review questionnaire stream user wish; do
  sed -i "s#\"name\": \"@u7-scl/$m\"#\"name\": \"@u7-scl/be-$m\"#" "backend/$m/package.json"
done
sed -i 's#"name": "@u7-scl/app"#"name": "@u7-scl/assembly"#' runners/assembly/package.json
perl -pi -e "s#\"\@u7-scl/($M)\": \"workspace:\*\"#\"\@u7-scl/be-\$1\": \"workspace:*\"#; s#\"\@u7-scl/app\": \"workspace:\*\"#\"\@u7-scl/assembly\": \"workspace:*\"#" \
  backend/*/package.json runners/*/package.json
# --- 2. импорты и строки-фикстуры в коде (.ts) и фикстурах линтера (.ts.txt)
# agent-gate.test.ts — имена пакетов-примеров, не импорты: не трогаем
FILES=$(rg -l --hidden -g '*.ts' -g '*.ts.txt' -g '!node_modules' -g '!conductor/**' -g '!scripts/agent-gate.test.ts' -e "@u7-scl/app\b" -e "@u7-scl/($M)\b" . || true)
# @u7-scl/app — только как имя пакета (не @u7-scl/app-что-то)
perl -pi -e "s#\@u7-scl/app(?![\w-])#\@u7-scl/assembly#g; s#(['\"])\@u7-scl/($M)(?=['\"/])#\$1\@u7-scl/be-\$2#g" $FILES
# --- 3. конфиги корня
sed -i 's#^    "modules/\*",$#    "backend/*",#' package.json
sed -i 's#"app": "modules/{m}/src"#"app": "backend/{m}/src"#' dmg-core.json
# paths: модули и @u7-scl/app сняты — разрешение по exports пакетов (остальные paths — Ф3)
perl -0pi -e 's#\n\s*"\@u7-scl/(?:course|stream|wish|wish/infra|questionnaire|questionnaire/api|app)": \["\./(?:modules|platform/app)/[^"]+"\],##g; s#\n\s*"\@u7-scl/questionnaire/infra": \[\n\s*"\./modules/questionnaire/src/infra/index\.ts"\n\s*\],##' tsconfig.json
test "$(grep -c 'modules/\|platform/app' tsconfig.json)" = 0
# --- 4. biome.json: пути, имена прикладных пакетов, ARC-08 без сборки
perl -pi -e "s#\"$P_MOD#\"backend/#g; s#\"platform/app/src/\*\*\"#\"runners/assembly/src/**\"#g" biome.json
perl -pi -e "s#\"\@u7-scl/($M)(\"|/\*\*\")#\"\@u7-scl/be-\$1\$2#g; s#через вход \@u7-scl/($M) #через вход \@u7-scl/be-\$1 #g" biome.json
# ARC-08 (раннер — через appApi) — не для сборки: корень собирает реализации (ARC-07)
perl -0pi -e 's#"includes": \["runners/\*\*"\],(\n\s*"linter": \{\n\s*"rules": \{\n\s*"style": \{\n\s*"noRestrictedImports": \{\n\s*"level": "warn")#"includes": ["runners/**", "!runners/assembly/**"],$1#' biome.json
test "$(grep -c '"modules/\|platform/app' biome.json)" = 0
test "$(grep -cE "\"@u7-scl/($M)[\"/]" biome.json)" = 0
test "$(grep -c '"!runners/assembly/\*\*"' biome.json)" = 1
# --- 5. проверки проекта и их тесты
perl -pi -e "s#$P_MOD#backend/#g" scripts/domain-check.ts scripts/domain-check.test.ts scripts/domain-arch.test.ts \
  scripts/agent-gate.test.ts scripts/subagent-gate.test.ts scripts/ui-code-scanner.test.ts
perl -pi -e 's#platform/app/#runners/assembly/#g' scripts/domain-check.test.ts
sed -i 's#\bMODULES_DIR\b#BACKEND_DIR#g' scripts/domain-check.ts
sed -i 's#^const ASSEMBLY_DIR = /^(platform\\/app|runners)\\//;$#const ASSEMBLY_DIR = /^runners\\//;#' scripts/domain-check.ts
sed -i 's#прикладной слой — modules#прикладной слой — backend#; s#файлы вне modules/#файлы вне backend/#' scripts/domain-arch.test.ts scripts/domain-check.test.ts
sed -i "s#root: join(ROOT, 'platform/app/src'),#root: join(ROOT, 'runners/assembly/src'),#" scripts/domain-arch.ts
perl -pi -e "s#'\{platform,modules,authoring,runners,ui\}/\*/src/\*\*/\*\.ts'#'{platform,backend,authoring,runners,ui}/*/src/**/*.ts'#" scripts/arch-check.ts
perl -0pi -e "s#/\*\* Имена пакетов корня сборки и раннеров \(\`platform/app\`, \`runners/\*\`\) — ARC-06\. \*/#/** Имена пакетов корня сборки и раннеров (\`runners/*\`, сборка — \`runners/assembly\`) — ARC-06. */#; s#  // Glob Bun не разворачивает \`/\` внутри \`\{…\}\` — корень и раннеры отдельно\.\n  const paths = \['platform/app/package\.json'\];#  const paths: string[] = [];#" scripts/arch-check.ts
sed -i "s#\['@u7-scl/app', '@u7-scl/bot'\]#['@u7-scl/assembly', '@u7-scl/bot']#" scripts/arch-check.test.ts
test "$(grep -c 'platform/app\|modules/' scripts/arch-check.ts scripts/domain-arch.ts scripts/domain-check.ts | awk -F: '{s+=$2} END {print s}')" = 0
# --- 6. комментарии в коде модулей
perl -pi -e "s#\`$P_MOD#\`backend/#g" backend/wish/src/wish/uc/create-module-wish.uc.test.ts backend/wish/src/wish/uc/create-course-wish.uc.test.ts
# --- 7. реестры долга (ARC-12) и README долга (проверяемый код)
perl -pi -e "s#$P_MOD#backend/#g; s#platform/app/#runners/assembly/#g; s#\(\`platform/app\`\)#(\`runners/assembly\`)#g" conductor/debt/tests.md
perl -pi -e "s#\{platform,modules,authoring,runners,ui\}/\*/src#{platform,backend,authoring,runners,ui}/*/src#; s#\`$P_MOD#\`backend/#g" conductor/debt/README.md
# --- 8. формат и порядок импортов (только безопасные правки biome)
./node_modules/.bin/biome check --write biome.json $(git diff --name-only -- '*.ts' '*.json' | grep -v '^conductor/') >/dev/null
```

Итог на копии: 66 файлов; `biome check .` — 0 ошибок; `lint-rules` 41/41; `tsc` — 1 ошибка `TS2307 '@u7-scl/be-course'` (чинит F-1). После F-1…F-5: `tsc` чист, `bun test` — 3725 pass, 1 fail (`arch-check.test.ts:20`, ARC-08 ×7 на сборке — чинит О-1); после О-1 — 3726 pass.

### Шаг 2 — промпт flash (`bun run scripts/pi-role.ts migrator <prompt> --label F2-backend`)

```
Трек u7-layout, Фаза 2. Бриф: conductor/tracks/u7-layout_20261125/slices/phase-2.md — прочитай
разделы «Шаги» (шаг 2) и «Было → станет» («Зависимости (ARC-14)») одним вызовом; скилл не нужен
(механика). Связанные файлы читай пачкой, не перечитывай.

Состояние: перенос (git mv) закоммичен, скрипт f2-edit.sh выполнен — его правки не трогай и не откатывай.

Пункты:
F-1. backend/course/package.json — добавь "exports": {".": "./src/index.ts"} после "dependencies"
     (как у backend/user/package.json).
F-2. "dependencies" — ровно по таблице брифа «Зависимости (ARC-14)», колонка «Станет», для 10 файлов:
     backend/{course,dossier,peer-review,questionnaire,stream,user,wish}/package.json,
     runners/assembly/package.json, runners/u7-bot/package.json, authoring/w3school/package.json.
     Ключи внутри dependencies — по алфавиту. Другие поля package.json не меняй.
F-3. `bun install` в корне; затем ./node_modules/.bin/biome check --write <файлы F-1, F-2>.
F-4. readlink node_modules/@u7-scl/{be-course,be-wish,assembly} → ../../backend/course,
     ../../backend/wish, ../../runners/assembly; ls node_modules/@u7-scl | grep -E '^(app|course|wish)$' → пусто.
F-5. bunx tsc --noEmit — 0 ошибок.

Не трогай: scripts/, biome.json, tsconfig.json, dmg-core.json, lint-fixtures/, conductor/, data/,
файлы .ts (ни одного), node_modules/ (кроме bun install). Не коммить. Не ослабляй типы ради компиляции.
Пакет импортирует то, чего нет в таблице, или таблица кажется неверной — не правь, опиши в эскалации.

Готово:
- bun run lint — 0 ошибок; bun run tslint — 0 ошибок;
- bun test — красный допустим только «arch:check > зарегистрированные приложения — без нарушений»
  (scripts/arch-check.test.ts, ARC-08 на runners/assembly) — его чинит следующий шаг; любой другой красный — опиши, не чини;
- git diff --name-only -- '*.ts' → то же, что до шага (flash .ts не меняет).
Отчёт: файлы; отклонения с причиной; итог каждой команды (pass/fail); эскалации.
```

Проверка после flash (оркестратор):
- `git diff --name-only` ⊆ файлы Скрипта 1, F-1/F-2 и `bun.lock`;
- `bun <scratchpad>/f2-deps.ts .` (текст — «Приложение») → `ок` у всех, кроме `platform/core` (`markdown-to-telegram`) и `runners/u7-bot` (`@u7-scl/test-helpers`, только тесты) — оба Ф3;
- `git diff -U0 HEAD -- '*.ts' ':!scripts' | grep -E '^[-+][^-+]' | grep -vE "^[-+]\s*(import |export |\} from '|//|\*|/\*\*|(type )?[A-Za-z_]+,$)"` → пусто (в коде пакетов изменились только импорты и комментарии).

### Шаг 3 — автор (Opus), суждение

- **О-1. `DomainArch.runners` без сборки** (`scripts/domain-arch.ts:15-25,39`).
  - Red: после Скрипта 1 — `arch-check.test.ts:20` (`ARC-08: раннер runners/assembly/src/u7-app.ts импортирует прикладной пакет course …` ×7).
  - Green: константа сборки (`join(ROOT, 'runners/assembly/src')`) — она же `root`; `RUNNERS` отбрасывает её после `.map(…)`; JSDoc `RUNNERS` — «`runners/*` без сборки». Новый тест не нужен: интеграционный `arch-check.test.ts:20` держит обе стороны (сборка в раннерах — ARC-08; без О-1 ARC-07 на сборке выключен — мутация критерия 8).
- **О-2. `C-DEBT-59`** — текст ниже, в конец `conductor/debt/code.md`; шапка «Последний выданный ID: C-DEBT-59» — тем же коммитом.
- **О-3. D-OS-4** — текст ниже, в `decisions.md` после D-OS-3.
- **О-4. Документы Т-9**, затем `bun run agents:sync`.
- **О-5.** `bun run check`, `graph-diff` против Ф0, тест капсулы, `f2-deps.ts`, `f2-biome-map.ts`, мутации критерия 8 → коммиты (`refactor(layout): Ф2 — пакеты be-*, сборка …`; `docs(layout): Ф2 — C-DEBT-59, D-OS-4`).

## Было → станет

**Пакеты**

| Было | Станет |
|---|---|
| `modules/<m>` (`@u7-scl/<m>`), 7 | `backend/<m>` (`@u7-scl/be-<m>`) |
| `platform/app` (`@u7-scl/app`): `src/{index,u7-app,u7-app.types,u7-caller-resolver,app-clock,data-layout}.ts`, `src/school/`, `src/infra/{data-dir-audit,file-replay-store,job-run-json-repo}.ts`, `tests/u7-app{,.oplog,.student}.test.ts` | `runners/assembly` (`@u7-scl/assembly`), те же файлы; вход — `src/index.ts` (`exports` `"."`) |
| `platform/core/src/shared/{logger,console-logger,now}.ts` | без изменений в Ф2 (Т-1) → `runners/assembly/src` в Ф3 |
| `modules/course/package.json` — без `exports` | `"exports": {".": "./src/index.ts"}` (F-1) |

**Зависимости (ARC-14)** — по `bun f2-deps.ts <корень>` (код и тесты пакета, спецификатор → пакет; встроенные `node:*`, `bun:*` и своё имя — не пакеты). Неизменные строки не перечислены.

| Пакет | Импортирует, не объявлено | Объявлено, не импортирует | Станет (`dependencies`) |
|---|---|---|---|
| `backend/course` | — | — | без изменений (`@u7-scl/domain`, `dmg-core`, `valibot`) |
| `backend/dossier` | `@u7-scl/domain` (`dossier.module.ts`) | — | `@u7-scl/domain`, `dmg-core` |
| `backend/peer-review` | `@u7-scl/domain` (28 файлов), `dmg-core` (26) | `@u7-scl/be-stream` | `@u7-scl/domain`, `dmg-core`, `valibot` |
| `backend/questionnaire` | `valibot` (`infra/questionnaire.json-repo.ts`) | — | `@u7-scl/domain`, `dmg-core`, `valibot` |
| `backend/stream` | — | `@u7-scl/be-user`, `@u7-scl/be-course` | `@u7-scl/domain`, `dmg-core`, `valibot` |
| `backend/user` | `valibot` (`user/user.repo.ts`, `infra/user.json-repo.ts`, тест) | — | `@u7-scl/domain`, `dmg-core`, `valibot` |
| `backend/wish` | `@u7-scl/domain` (22), `valibot` (2) | `be-course`, `be-questionnaire`, `be-stream`, `be-user` | `@u7-scl/domain`, `dmg-core`, `valibot` |
| `runners/assembly` | `valibot` (`infra/file-replay-store.ts`, `infra/data-dir-audit.ts`) | — | прежние (`@u7-scl/core`, `@u7-scl/domain`, `@u7-scl/kernel`, 7 `@u7-scl/be-*`, `dmg-core`) + `valibot` |
| `runners/u7-bot` | `@u7-scl/test-helpers` (псевдоним, Ф3) | `be-course`, `be-questionnaire`, `be-stream`, `be-user` | без этих четырёх; `be-wish`, `be-peer-review` остаются (`tests/helpers/test-app.ts:3-4`, до Ф3); `@u7-scl/app` → `@u7-scl/assembly` (Скрипт 1) |
| `authoring/w3school` | `openai` (`src/core/ai-service.ts`) | — | `cheerio`, `openai` `^6.49.0`, `turndown` |
| `platform/core` | `markdown-to-telegram` (`shared/markdown.ts`) | — | без изменений (Ф3) |

Версии: `dmg-core` — `git+ssh://git@github.com/recode-ak/dmg-core.git#v0.6.4`, `valibot` — `^1.0.0`, `@u7-scl/*` — `workspace:*`.

**Импорты** — `rg -l "@u7-scl/app\b" -g '*.ts' -g '!node_modules' .` (36) и `rg -nP "['\"]@u7-scl/(course|dossier|peer-review|questionnaire|stream|user|wish)['\"/]" -g '*.ts' -g '*.ts.txt' -g '!node_modules' .`:

| Где | Было | Станет |
|---|---|---|
| `runners/u7-bot/{src,tests}/**` — 30 файлов | `@u7-scl/app` | `@u7-scl/assembly` |
| `scripts/{_app,call-uc,data-audit}.ts` | `@u7-scl/app` | `@u7-scl/assembly` |
| `platform/app/src/u7-app.ts:1-41` | `@u7-scl/<m>` ×7 | `@u7-scl/be-<m>`; порядок импортов — `biome --write` |
| `runners/u7-bot/tests/helpers/test-app.ts:3-4` | `@u7-scl/peer-review`, `@u7-scl/wish` | `@u7-scl/be-peer-review`, `@u7-scl/be-wish` |
| `runners/u7-bot/src/ui/bot/open-school-bot.graph.ts:5` (вход графа) | `TEST_SCHOOL` из `@u7-scl/app` | из `@u7-scl/assembly` (мост ARC-16 — Ф4, снятие — Ф5) |
| строки-фикстуры: `scripts/domain-check.test.ts:100-129,202-254`, `scripts/ui-code-scanner.test.ts:26,29,89-91,219` | `@u7-scl/app`, `@u7-scl/app/u7-app`, `@u7-scl/user`, `@u7-scl/wish`, `modules/…`, `../../../../platform/app/src/u7-app` | `@u7-scl/assembly…`, `@u7-scl/be-…`, `backend/…`, `../../../../runners/assembly/src/u7-app` |
| `ui/open-school/src/school/school-facts.test-kit.ts:11` (комментарий) | `@u7-scl/app` | `@u7-scl/assembly` |
| `lint-fixtures/{backend/user/src/arc-06,runners/assembly/src/arc-07-app,runners/assembly/src/arc-07-entry,runners/u7-bot/src/arc-08,platform/domain/src/m/arc-02}.ts.txt` | `@u7-scl/{course/domain,wish/infra,wish,user/infra,user}` | `@u7-scl/be-…` |

**Конфиги и проверки**

| Файл:строка | Было | Станет |
|---|---|---|
| `package.json:57` | `"modules/*"` | `"backend/*"` (`runners/*` уже покрывает `runners/assembly`) |
| `tsconfig.json:25-34` | 8 `paths` на `modules/*` и `@u7-scl/app` | удалены (Р-2; остальные `paths` — Ф3) |
| `dmg-core.json:17` | `"app": "modules/{m}/src"` | `"backend/{m}/src"` (ключ 0.6.4; `gen.backend` — Ф4) |
| `bun.lock` | `workspace:modules/…`, `workspace:platform/app` | `bun install` (F-3): `backend/…`, `runners/assembly`, имена `be-*`, `assembly` |
| `biome.json:307,350,393,436,476,519,562` (ARC-06) | `modules/<m>/**`; группы `@u7-scl/<m>` | `backend/<m>/**`; группы `@u7-scl/be-<m>` |
| `biome.json:605-651` (ARC-07) | `platform/app/src/**`; группы `@u7-scl/<m>/**`; «через вход `@u7-scl/<m>`» | `runners/assembly/src/**`; `@u7-scl/be-<m>/**`; «через вход `@u7-scl/be-<m>`» |
| `biome.json:653` (ARC-08) | `["runners/**"]` | `["runners/**", "!runners/assembly/**"]` |
| `biome.json:700,717,733,756-758,771-774,782,788` | `modules/…` | `backend/…` |
| `scripts/domain-arch.ts:15-25,39` | `RUNNERS` — все `runners/*`; `root` — `platform/app/src` | `RUNNERS` без сборки (О-1); `root` — `runners/assembly/src` |
| `scripts/arch-check.ts:48` | `{platform,modules,authoring,runners,ui}/*/src/**/*.ts` | `{platform,backend,…}` |
| `scripts/arch-check.ts:66-72` | `assemblyPackages`: `['platform/app/package.json']` + `runners/*` | только `runners/*/package.json` |
| `scripts/domain-check.ts:135,138,141,169` | `MODULES_DIR = 'modules/'`; `ASSEMBLY_DIR = /^(platform\/app\|runners)\//` | `BACKEND_DIR = 'backend/'`; `/^runners\//` |
| `scripts/arch-check.test.ts:42` | `['@u7-scl/app', '@u7-scl/bot']` | `['@u7-scl/assembly', '@u7-scl/bot']` |
| `scripts/domain-arch.test.ts:11,14,29` | `modules/wish/src` | `backend/wish/src` |
| `scripts/{agent-gate,subagent-gate}.test.ts` | пути-примеры `modules/…` | `backend/…` (имена `@u7-scl/user` и др. в `agent-gate` — без изменений) |
| `lint-fixtures/modules/**` (6), `lint-fixtures/platform/app/src/*` (4) | — | `lint-fixtures/backend/**`, `lint-fixtures/runners/assembly/src/*` (`git mv`) |
| `conductor/debt/tests.md:10,22,23` | `modules/…`, `platform/app/…`, «(`platform/app`)» | `backend/…`, `runners/assembly/…` |
| `conductor/debt/README.md:46,107` | `{platform,modules,…}/*/src`; `` `modules/…` `` | `{platform,backend,…}`; `` `backend/…` `` |
| `conductor/debt/code.md` | Корни `{platform,runners}/*/src/**` (C-DEBT-41, -45) | без изменений: накрывают `runners/assembly/src`, как накрывали `platform/app/src` |
| `conductor/debt/code.md` | — | `C-DEBT-59` (О-2) |
| `runners/assembly/src/infra/data-dir-audit.test.ts:14` | `import.meta.dir` + `../../../../data/fixtures` | без изменений: глубина та же |
| `bunfig.toml` пакетов, `scripts/test-preload.ts`, `pm2.config.cjs` | — | без изменений (`preload` — Ф3) |

## Сохраняемое поведение

- Бот, данные, граф, капсула — без изменений. Код пакетов меняется только строками `import`/`export` и комментариями (проверка после flash). Идентификаторы модулей, агрегатов, UC и пути `DATA_FILES` (`data-layout.ts`) прежние: домен не трогается. В идентификаторах узлов графа путей и имён пакетов нет (`graph-0.json.gz`: 0 вхождений `modules/`, `platform/app`, `@u7-scl/app`).
- Все тесты переезжают R100; меняются только строки-фикстуры в `scripts/*.test.ts`. Подмена часов `spyOn(Shared, 'now')` (`runners/u7-bot/tests/helpers/test-clock.ts:23`, `platform/app/tests/u7-app.test.ts:737` и др.) не задета: `now` остаётся в `@u7-scl/core/shared`.
- `U7App` в режиме не `production` берёт менторов из `TEST_SCHOOL` (`platform/app/src/u7-app.ts:85-87`) — переезжает как есть (в Причине `C-DEBT-59`).
- Тексты lint ARC-07 меняются (имя входа `@u7-scl/be-<m>`); фикстуры сверяют только префикс ID (`scripts/lint-rules.test.ts:90`).
- Тесты, закрепляющие состав и пути: `scripts/arch-check.test.ts:41-43` (`assemblyPackages` — имена), `:20` (интеграция `ArchChecker`), `:60` (`runDomainCheck` = `[]`); `scripts/domain-arch.test.ts:11` (`DomainArch.layout` — путь реализации); `lint-rules.test.ts` — имена 10 тестов меняются с путями фикстур, число (41) — нет. Все — в границах, правит Скрипт 1.

**Судьба тестов (TST-08)**

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| тесты `backend/*`, `runners/assembly/{src,tests}` (перенос) | без правок, R100 | — |
| `scripts/domain-check.test.ts` — ARC-06 `checkModuleImports` (`:202-254`), ARC-04/06 домена (`:100-129`) | только строки | — ; в тесте «относительный путь в корень и раннеры» оба пути теперь под `runners/` — одна ветка `ASSEMBLY_DIR`, но ожидания разные (сборка и раннер) — оставлен |
| `scripts/arch-check.test.ts:42`, `domain-arch.test.ts:11-29`, `ui-code-scanner.test.ts`, `agent-gate.test.ts`, `subagent-gate.test.ts` | только строки | — |
| `scripts/lint-rules.test.ts` (10 фикстур) | пути фикстур | — |

Удалений и новых тестов нет. Итог: **3726** (= конец Ф1).

## Внешние зависимости

- `dmg-core` 0.6.4: `ArchChecker`/`AssemblyChecker` (`root`, `runners` — D-52), `GenLayout` (ключ `gen.app`), `DebtChecker` (ARC-12), biome-плагины по путям `biome.json`.
- Новых `dependsOn` и межмодульных вызовов нет; контракты не меняются. Внешние входы прежние, меняются имена пакетов (`@u7-scl/assembly`, `@u7-scl/be-*`).
- `bun install` — git-зависимости `dmg-core#v0.6.4`, `dmg-ui#v0.5.1` из кэша; `openai` уже в корне (дедуп). Ошибка сети — эскалация, не обход.

## Сверка данных (`dmg-data-keeper`, flash, `--label F2-data`)

Только чтение кода и тестов; `data/` не читать и не трогать. Проверить и доложить:

1. `git diff -M <sha переноса>~1..HEAD -- runners/assembly/src/data-layout.ts runners/assembly/src/infra backend/*/src/infra platform/domain` — только строки `import` (у `data-layout.ts`, `platform/domain` — пусто).
2. Источники `DB_DIR` не изменились: `runners/u7-bot/src/config.ts:34-35,129`, `runners/u7-bot/src/main.ts:43,54,73,80,107`, `scripts/_app.ts:47`, `scripts/data-audit.ts:8`, `scripts/oplog.ts:24`, `pm2.config.cjs` (`cwd: __dirname`, `script` — `runners/u7-bot/src/main.ts`) — `git diff` по ним пуст или только `import`.
3. Пути от каталога кода (`import.meta.dir`, `__dirname`) в перенесённом коде: `rg -n "import\.meta\.dir|__dirname" backend runners/assembly` → только `runners/assembly/src/infra/data-dir-audit.test.ts:14` (глубина та же); `bun test runners/assembly/src/infra/data-dir-audit.test.ts` — зелёный.
4. `bun test runners/u7-bot/tests/data-capsule.test.ts` — 8/8 (снимок беседы, сессия, oplog, Job — записи Ф0 читаются).
5. `bun test runners/assembly backend` — зелёные (репозитории на временных каталогах).

Вердикт: «чтение данных не изменилось» или список расхождений.

## Решённые вопросы

Стратегических нет. Тактические решены по рекомендации `dmg-tech-lead`:

- **Т-1. Логгер и `now` — в Ф3, не в Ф2** (расхождение 1): ARC-01 и один экземпляр `globalLogger`; деление смешанных импортов — один раз, в Ф3, вместе с 98 импортами `@u7-scl/core/shared`. Назначение не меняется (D-OS-3: сборка). *Переиграть:* перенос в Ф2 требует исключения ARC-01 для `platform/core` → `@u7-scl/assembly` на одну фазу — не рекомендуется.
- **Т-2. Сборка — не раннер в проверках**: `DomainArch.runners` и lint ARC-08 без `runners/assembly`. *Переиграть:* вернуть `runners/**` в lint (сейчас сборка его проходит, но правило не её); `RUNNERS` без фильтра невозможен — ARC-08 ×7 и выключенный ARC-07.
- **Т-3. `paths` модулей и `@u7-scl/app` сняты в Ф2**, как домен в Ф1; `be-course` получает `exports`. *Переиграть:* вернуть 8 строк `paths` с путями `backend/…`.
- **Т-4. `be-wish`, `be-peer-review` у раннера** остаются до Ф3 (`test-app.ts`). *Переиграть:* — (снятие — Ф3 по плану).
- **Т-5. Версии новых строк** — как у соседей (`valibot` `^1.0.0`, `openai` `^6.49.0`); корневой `package.json` не трогается (корень — не единица выноса). *Переиграть:* выровнять `valibot` на `^1.5.0` одной заменой.
- **Т-6. Признак `C-DEBT-59` — `U7_SCHOOL_STATIC`, без Корня** (весь проверяемый код): новое использование данных школы где угодно — «долг без записи» (проверено мутацией на копии). `U7_SCHOOL_ID` — не признак: это `schoolId` потоков в данных и значение по умолчанию мира тестов (`runners/u7-bot/tests/worlds/builder.ts:277`). *Переиграть:* признак `\bU7_SCHOOL_(STATIC|ID)\b` + Место `runners/u7-bot/tests/worlds/builder.ts`, `runners/assembly/src/index.ts`.
- **Т-7. Сообщения ARC-06 в `biome`** называют модули (`пакет course …`), ARC-07 — входы (`@u7-scl/be-<m>`). *Переиграть:* текст сообщений — одна замена.
- **Т-8. `agent-gate.test.ts`**: имена пакетов-примеров (`@u7-scl/user`) не переименовываются — тест про граф зависимостей, не про имена. *Переиграть:* переименовать и имена в `ws(…)`.
- **Т-9. Документы в Ф2** — только читаемые агентами Ф3–Ф5 (как Т-4 Ф1; правит автор, О-4):
  - `conductor/architecture/rules.md:24` (ARC-06: `backend/<m>` — `@u7-scl/be-<m>`), `:25` (ARC-07: `@u7-scl/assembly` — `runners/assembly/src`, `DomainArch.root`; ARC-08 к сборке не применяется);
  - `conductor/architecture/index.md:13` (сборка `@u7-scl/assembly`, `runners/assembly`), `:15` (`backend/<m>/src`, `@u7-scl/be-<m>`), `:24` (корень сборки — `runners/assembly`; `zone/` снят ещё в Ф1 — `LocalZone` в `@u7-scl/kernel`);
  - `conductor/architecture/naming.md:14` (`app` — `backend/{m}/src`), `:23` («как у `backend/*`»), `:33-35` («Новый прикладной пакет»: каталог `backend/<m>/`, `name` — `@u7-scl/be-<m>`, `exports` — `"."`, зависимости — что импортирует, ARC-14: `@u7-scl/domain` `workspace:*`, `dmg-core` — тег, `valibot` при схемах);
  - `conductor/architecture/agents.md:13-14`, `conductor/workflow.md:217,219` (`backend/<m>`, `platform/domain`);
  - `.agents-core/common.md:25` (`backend/wish/src`), `.agents-core/roles/dmg-ui-author.md:40` (`@u7-scl/assembly`), `.pi/skills/architecture/SKILL.md:22` (`backend/<m>/src`, `@u7-scl/assembly`), `.pi/skills/conductor-implement/SKILL.md:106` (`backend/<m>`); затем `bun run agents:sync`.

  Остальное — Ф6: `AGENTS.md:28`, `README.md:33-36`, `runners/u7-bot/README.md:14,23`, `docs/backup.md:39`, `conductor/architecture/system-landscape.md:77`, `backend/dossier/README.md` (`domain/src/dossier`), roadmap. `backend/stream/src/analysis.md` — история, не правится.
- **Т-10. `MODULES_DIR` → `BACKEND_DIR`** в `domain-check.ts` — имя по каталогу.
- **Т-11. Число тестов** → 3726 (расхождение 11).
- **Т-12. `gen.package`, `gen.compositionRoot` в 0.6.4 не задаются** (Р-8 — Ф4). *Переиграть:* `gen.package: "@u7-scl/be-{m}"` — тогда `gen:e2e` требует `bun install` после `gen module` (риск плана).

**В план (оркестратору):** Ф2, строка брифа «логгер и часы … — в сборку» → «`app-clock` — в сборку; логгер и `now` — Ф3 (ARC-01)»; Ф3, пункт брифа — «`logger.ts`, `console-logger.ts`, `now.ts` с тестами → `runners/assembly/src`, вход `@u7-scl/assembly`; импорты `Logger`, `ConsoleLogger`, `LogLevel`, `get/setGlobalLogger`, `parseLogLevel`, `now` и `spyOn(Shared, 'now')` → `@u7-scl/assembly`»; критерий Ф2 «число тестов = Ф0» → «3726».

## Текст долга (в конец `conductor/debt/code.md`; шапка — «Последний выданный ID: C-DEBT-59»)

```
### C-DEBT-59: данные школы U7 — в коде сборки
- **Место:** `runners/assembly/src/school/*.ts` — `U7_SCHOOL_STATIC` (название, зона, описание, адрес, телефон, менторы школы U7), фабрика `createSchool` и `TEST_SCHOOL` поверх неё, реэкспорт и тест
- **Признак:** `\bU7_SCHOOL_STATIC\b`
- **Причина:** школа на платформе одна (U7, Уральск); её сведения — константа кода, из окружения приходят только группы Telegram, сайт и менторы (`U7AppEnv`). Правка адреса или телефона — релиз и выкатка; вторая школа не помещается: `U7App` строит одну `School`, а `U7_SCHOOL_ID` — `schoolId` потоков в данных. `TEST_SCHOOL` (тесты, вход графа, менторы режима `development` в `U7App`) собран той же фабрикой поверх данных U7.
- **Триггер:** вторая школа на платформе или правка сведений школы (адрес, контакты, менторы, описание) без релиза
- **Критерий снятия:** сведения школы приходят в сборку из конфигурации или хранилища (у каждой школы свои), `U7_SCHOOL_STATIC` в коде нет; `TEST_SCHOOL` — фикстура тестового входа, а не данные U7
```

Проверено на копии: `arch:check` чист; признак изменён — «долг погашен»; признак в новом файле сборки — «долг без записи — runners/assembly/src/zz.ts:1».

## Текст решения (в `decisions.md`, после D-OS-3)

**D-OS-4. Сборка — `runners/assembly` (`@u7-scl/assembly`): корень приложения, а не раннер-процесс; сведения школы — в сборке до второй школы.** Опирается на D-50, D-52, D-106 пакета `dmg-core`; уточняет D-OS-2 (место сборки и реализаций) и D-OS-3 (что в сборке).
- `runners/assembly` — корень сборки: `U7App` (контекст DMG, модули через `ApiApp` пакета по `dependsOn`, шина, планировщик Job), резолвер `Caller` (`U7CallerResolver`), раскладка `DB_DIR` (`data-layout.ts`), файловые адаптеры портов пакета (`infra/*`), часы `appClock`, сведения школы (`school/`); логгер — тоже сюда (D-OS-3). Раннер-процесс `runners/u7-bot` и `scripts/*` получают приложение через `@u7-scl/assembly`.
- Сборка — не раннер: её импорты проверяет ARC-07 (домен — только `contract`, реализация — только вход `@u7-scl/be-<m>`), ARC-08 к ней не применяется (`DomainArch.root`, а не `runners`; lint ARC-08 — `runners/**` без `runners/assembly/**`). Реализации сборку не видят (ARC-06: `checkModuleImports`, `AssemblyChecker`).
- Реализации `backend/<m>` (`@u7-scl/be-<m>`) объявляют только то, что импортируют (ARC-14): `@u7-scl/domain`, `dmg-core`, `valibot`; друг друга не объявляют — связь через фасады `deps` (ARC-06).
- Сведения школы (`U7_SCHOOL_STATIC`: название, зона, описание, адрес, контакты, менторы) — константа сборки; из окружения — группы, сайт, менторы. Временно: `C-DEBT-59`, триггер — вторая школа или правка сведений без релиза.
- *Почему:* сборка выбирает технологии и состав процесса — знание о запуске, а не о домене (`concepts/layers.md` `dmg-core`); сведения одной школы — данные запуска: в домене или `kernel` они ушли бы с вынесенным модулем и попали бы в граф.
- *Сценарии:* GR-01 — вынесенный `be-<m>` уходит без сборки и соседей: в его `package.json` — только платформа приложения, `dmg-core` и `valibot`; сервис объявляет свою сборку. GR-02 — граф и контракты строятся без сборки и её данных (вход графа берёт `TEST_SCHOOL` из сборки — мост до раскладки фронта, план трека `u7-layout`).
- *Цена:* сборка зависит от всех 7 `be-*`; раннер до переезда помощников тестов зависит от `be-wish`, `be-peer-review`; вторая школа или новый адрес — правка кода и релиз (`C-DEBT-59`); `DomainArch.runners` исключает сборку явно — новый каталог в `runners/` попадает в раннеры автоматически.
- *Отвергнуто:* сборка в `platform/app` (как было) — ось платформы приложения не знает технологий (D-106) и по ARC-16 не объявляет реализаций. Сборка внутри раннера бота (`runners/u7-bot/src/app`) — `scripts/*` и второму раннеру пришлось бы видеть раннер бота. Сведения школы в окружении (`.env`) — многострочные тексты и список менторов в переменных хуже кода, вторую школу это не даёт. Модуль `school` в домене сейчас — новое поведение, трек его не вводит (Р-11).
- *Переиграть:* имя и каталог сборки — замена импортов скриптом, дёшево до выкатки; сведения школы — по триггеру `C-DEBT-59`.

orchestrator (spec трека `u7-layout`, Р-6, ФР-4), 2026-11-25.

## Правила (ID `rules.md`)

`dmg-core` 0.6.4: ARC-01 (`core` → только `core`; Т-1), ARC-04 (`checkContractImports`), ARC-06 (реализации не видят друг друга и сборку: lint по модулю, `checkModuleImports`, `AssemblyChecker`), ARC-07 (корень сборки: lint `runners/assembly/src/**`, `DomainArch.root`), ARC-08 (раннеры без сборки), ARC-09, DOM-17, API-02, API-05, API-07, ERR-01 (плагины на `backend/**`), ARC-12 (`C-DEBT-59`, глобы `tests.md`), TST-08, CODE-04.

Ориентиры 0.8.0 (Ф4): ARC-14 (таблица зависимостей), ARC-15 (вход `exports` у `be-course`), ARC-16 (`TEST_SCHOOL` во входе графа).

Проект: D-OS-2, D-OS-3, D-50, D-52, D-53, `conductor/architecture/rules.md` (строки ARC-06, ARC-07).

## Риски

- **Линтер молча теряет правила** на `backend/**` и `runners/assembly/**`: держат 10 фикстур на новых путях (`lint-rules` 41/41), `test`-строки в Скрипте 1 (0 вхождений `"modules/`, `platform/app`, `@u7-scl/<m>` в `biome.json`) и `f2-biome-map.ts` (набор override на каждом из 248 `.ts` — прежний).
- **ARC-07 выключен без ошибки**, если сборка окажется в `DomainArch.runners` (расхождение 2): мутация критерия 8.
- **Ссылки `node_modules/@u7-scl/*`**: без `bun install` пакеты `be-*` и `assembly` не разрешаются (`TS2307`); `bun.lock` коммитится; на сервере (Ф8) — `--frozen-lockfile`, а `modules/` и `platform/app` с игнорируемыми `node_modules` после `checkout` остаются — удалить при выкатке (в бэкап и workspaces они не входят).
- **Порядок импортов** после переименования (`be-*` сортируются раньше `core`, `domain`) — `biome check --write` в конце Скрипта 1.
- **`gen:e2e`** создаёт `backend/genprobe` и убирает его по `GenLayout`; перед прогоном — `test ! -e backend/genprobe`.
- **Глобальная замена имён** задела бы имена-примеры (`agent-gate.test.ts`) — файл исключён; `@u7-scl/app` заменяется только как имя целиком (`(?![\w-])`).

## Документы

Срез не правит `dmg-core`: `docs:impact` не нужен. Проектные — по Т-9; остальное — таблица путей Ф6. Решение — D-OS-4; долг — `C-DEBT-59`.

## Критерии приёмки

1. `bun run check` зелёный; `bun test` — **3726 pass, 0 fail**; удалений и новых тестов нет.
2. Коммит переноса: `git show -M --name-status <sha> | grep -E '^[A-Z][0-9]*\s' | grep -vc '^R100'` → 0; `R100` — 286.
3. `test ! -e modules && test ! -e platform/app && test ! -e lint-fixtures/modules && test ! -e lint-fixtures/platform/app`; `ls backend` → `course dossier peer-review questionnaire stream user wish`; `ls runners` → `assembly u7-bot`.
4. `rg -nP "@u7-scl/app(?![\w-])|(?<![\w./-])modules/[a-z{<*]|platform/app" -g '!node_modules' -g '!conductor/{archive,research,tracks}/**' -g '!*.md' -g '!bun.lock' .` → пусто; `rg -c '"@u7-scl/app"|workspace:modules|workspace:platform/app' bun.lock` → пусто; `rg -nP "(?<![\w./-])modules/|platform/app" conductor/debt/{code,tests,product}.md` → пусто (план: `rg "@u7-scl/app['/]" -g '*.ts'` — частный случай).
5. `rg -nP "['\"]@u7-scl/(course|dossier|peer-review|questionnaire|stream|user|wish)['\"/]" -g '!node_modules' -g '!conductor/**' -g '!*.md' -g '!scripts/agent-gate.test.ts' .` → пусто; `readlink node_modules/@u7-scl/{assembly,be-wish}` → `../../runners/assembly`, `../../backend/wish`; `rg -c '"paths"' tsconfig.json` → 1, без `modules/` и `platform/app`.
6. ARC-14: `bun f2-deps.ts .` → `ок` у всех пакетов, кроме `platform/core` (`markdown-to-telegram`) и `runners/u7-bot` (`@u7-scl/test-helpers`, только тесты) — оба Ф3.
7. Линтер: `bun f2-biome-map.ts . <sha переноса>~1` → «расхождений: 0»; в `lint-rules` есть `backend/user/src/arc-06.ts: ARC-06`, `runners/assembly/src/arc-07-app.ts: ARC-07`, всего 41.
8. `bun run arch:check` — 0 нарушений; мутации (файл во временной правке, затем удалить): в `runners/assembly/src/zz.ts` — `import { WishAr } from '@u7-scl/domain/wish'` и `import { WishJsonRepo } from '@u7-scl/be-wish/infra'` → две строки ARC-07 в `arch:check open-school` и `× ARC-07` в `biome lint`; в `backend/user/src/zz.ts` — `import { U7App } from '@u7-scl/assembly'` → ARC-06 (`AssemblyChecker` и `checkModuleImports`). `bun run gen:e2e` — зелёный, `backend/genprobe` после прогона нет.
9. `graph-diff` против Ф0 — 0 (команда — «Рамка» плана); `bun test runners/u7-bot/tests/data-capsule.test.ts` — 8/8; вердикт `dmg-data-keeper` — «чтение данных не изменилось».
10. `C-DEBT-59` в `conductor/debt/code.md`, «Последний выданный ID: C-DEBT-59», `DebtChecker` чист; D-OS-4 в `decisions.md` с полями «Почему», «Сценарии» (GR-01, GR-02), «Цена», «Отвергнуто», «Переиграть».
11. После flash и автора: `git diff -U0 <sha переноса>..HEAD -- '*.ts' ':!scripts' | grep -E '^[-+][^-+]' | grep -vE "^[-+]\s*(import |export |\} from '|//|\*|/\*\*|(type )?[A-Za-z_]+,$)"` → пусто; `git diff --numstat` по `*.test.ts` — равные `+`/`−` (только строки).

---

## Приложение: скрипты проверок (оркестратор кладёт в scratchpad сессии)

`f2-deps.ts` — таблица ARC-14 «импорт → пакет»:

```ts
#!/usr/bin/env bun
/**
 * Ф2 u7-layout: таблица ARC-14 «импорт → пакет» по workspaces корня.
 *   bun f2-deps.ts <корень репо> [--json]
 * Для каждого пакета: спецификаторы всех .ts (код и тесты, без node_modules) → имя пакета;
 * встроенные (node:module isBuiltin, bun, bun:*) и своё имя пропускаются.
 * «нет» — импорт без строки в dependencies/devDependencies/peerDependencies;
 * «лишн» — объявлен, но не импортируется (кроме @types/*, typescript).
 * «только тесты» — импорт только из *.test.ts / *.test-kit.ts / tests/ (достаточно devDependencies).
 */
import { isBuiltin } from 'node:module';
import { Glob } from 'bun';

const root = process.argv[2] ?? '.';
const asJson = process.argv.includes('--json');
const rootPkg = await Bun.file(`${root}/package.json`).json();
const dirs: string[] = [];
for (const w of rootPkg.workspaces as string[]) {
  for await (const p of new Glob(`${w}/package.json`).scan(root)) dirs.push(p.replace(/\/package\.json$/, ''));
}
const RE = /(?:^|[\s;])(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/gm;
const pkgOf = (s: string) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0]!);
const isTest = (f: string) => /\.test\.ts$|\.test-kit\.ts$|\.e2e\.ts$|(^|\/)tests\//.test(f);
const report: Record<string, { missing: string[]; missingTestOnly: string[]; unused: string[] }> = {};
for (const dir of dirs.sort()) {
  const pkg = await Bun.file(`${root}/${dir}/package.json`).json();
  const declared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies }));
  const used = new Map<string, { prod: boolean; files: Set<string> }>();
  for await (const f of new Glob('**/*.ts').scan({ cwd: `${root}/${dir}` })) {
    if (f.includes('node_modules/')) continue;
    const text = await Bun.file(`${root}/${dir}/${f}`).text();
    for (const m of text.matchAll(RE)) {
      const spec = m[1] ?? m[2]!;
      if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('#')) continue;
      if (isBuiltin(spec) || spec === 'bun' || spec.startsWith('bun:')) continue;
      const name = pkgOf(spec);
      if (name === pkg.name) continue;
      const u = used.get(name) ?? { prod: false, files: new Set() };
      if (!isTest(f)) u.prod = true;
      u.files.add(f);
      used.set(name, u);
    }
  }
  const missing = [...used].filter(([n]) => !declared.has(n));
  report[dir] = {
    missing: missing.filter(([, u]) => u.prod).map(([n, u]) => `${n} (${u.files.size}: ${[...u.files].slice(0, 2).join(', ')})`),
    missingTestOnly: missing.filter(([, u]) => !u.prod).map(([n, u]) => `${n} (${u.files.size}: ${[...u.files].slice(0, 2).join(', ')})`),
    unused: [...declared].filter((n) => !used.has(n) && !n.startsWith('@types/') && n !== 'typescript'),
  };
}
if (asJson) console.log(JSON.stringify(report, null, 2));
else for (const [dir, r] of Object.entries(report)) {
  const parts = [r.missing.length ? `нет: ${r.missing.join('; ')}` : '', r.missingTestOnly.length ? `нет (только тесты): ${r.missingTestOnly.join('; ')}` : '', r.unused.length ? `лишн: ${r.unused.join(', ')}` : ''].filter(Boolean);
  console.log(`${dir}\t${parts.length ? parts.join(' | ') : 'ок'}`);
}
```

`f2-biome-map.ts` — набор override `biome.json` на каждом перенесённом `.ts` до и после:

```ts
#!/usr/bin/env bun
/**
 * Ф2 u7-layout: набор override biome на каждом перенесённом файле — до и после.
 *   bun f2-biome-map.ts <корень репо> <коммит до переноса>
 * Файлы .ts modules/**, platform/app/** коммита «до» сопоставляются новым путям
 * (backend/**, runners/assembly/**); для каждого — номера override biome.json «до»
 * и рабочего biome.json «после» (порядок override не меняется). Код выхода 1 — есть расхождение.
 * includes: шаблоны по порядку, `!` снимает совпадение (как в biome 2).
 */
import { Glob } from 'bun';

const [root = '.', before = 'HEAD~1'] = process.argv.slice(2);
const git = (args: string[]) => Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString();
const oldCfg = JSON.parse(git(['show', `${before}:biome.json`]));
const newCfg = await Bun.file(`${root}/biome.json`).json();
const MAP: [RegExp, string][] = [[/^modules\//, 'backend/'], [/^platform\/app\//, 'runners/assembly/'], [/^lint-fixtures\/modules\//, 'lint-fixtures/backend/'], [/^lint-fixtures\/platform\/app\//, 'lint-fixtures/runners/assembly/']];
const files = git(['ls-tree', '-r', '--name-only', before, 'modules', 'platform/app']).split('\n').filter((f) => f.endsWith('.ts'));
const matches = (includes: string[], path: string) => {
  let hit = false;
  for (const p of includes) {
    if (p.startsWith('!')) { if (new Glob(p.slice(1)).match(path)) hit = false; }
    else if (new Glob(p).match(path)) hit = true;
  }
  return hit;
};
const set = (cfg: { overrides: { includes?: string[] }[] }, path: string) =>
  cfg.overrides.flatMap((o, i) => (o.includes && matches(o.includes, path) ? [i] : [])).join(',');
if (oldCfg.overrides.length !== newCfg.overrides.length) {
  console.log(`число override: ${oldCfg.overrides.length} → ${newCfg.overrides.length}`);
}
let diff = 0;
for (const f of files) {
  const to = MAP.reduce((p, [re, rep]) => p.replace(re, rep), f);
  const a = set(oldCfg, f);
  const b = set(newCfg, to);
  if (a !== b) { diff++; console.log(`${f} [${a}] → ${to} [${b}]`); }
}
console.log(`файлов: ${files.length}, расхождений: ${diff}`);
process.exit(diff === 0 ? 0 : 1);
```

---

## Отчёты

**Скрипты оркестратора.** Скрипт 0 → `cd261db` (286 R100, 0 прочих; игнорируемые `node_modules`, `coverage` удалены до переноса). Скрипт 1 — 66 файлов, без отклонений.

**flash (F-1…F-5), `--label F2-backend`.** 1 круг, 19 ходов, $0,03 (кэш 95 %). Отклонение, не названное в отчёте: строка `valibot` у `runners/assembly` в отчёте «добавлена», в файле — нет; поймал `f2-deps.ts`, исправил оркестратор (одна строка, `bun install` без изменений lockfile). Прочие проверки после шага — чистые.

**О-1…О-5 — оркестратор** (одна строка фильтра и тексты брифа; red — существующий `arch-check.test.ts:22`, ARC-08 ×7). `check` 3726/0, `arch:check` 0, `gen:e2e` зелёный, `graph-diff` 0, капсула 8/8, `f2-biome-map.ts` — 0 расхождений на 248 файлах, мутации ARC-07 (сборка) и ARC-06 (`be-user` → сборка) ловятся. Коммиты `f47e48d`, `53360fd`.

**Сверка данных (`dmg-data-keeper`, flash, `--label F2-data`).** 30 ходов, $0,04. Вердикт — «чтение данных не изменилось»: `data-layout.ts`, `infra/*`, репозитории `backend/*` — R100 или только `import`; `DB_DIR` — без изменений; `import.meta.dir` — одно вхождение, глубина та же; капсула 8/8; `backend` и сборка — 698/0. Путь миграции и бэкап не нужны.

**Ревью (`dmg-reviewer`, Opus).** error и major — 0; проверки не ослаблены; дублей вне границ нет.

| ID | файл | суть | severity | решение |
|---|---|---|---|---|
| — | `debt/code.md` C-DEBT-59, `decisions.md` D-OS-4 | «из окружения — … сайт»: в `U7AppEnv` сайта нет | minor | «сайт» снят |
| — | `rules.md:27` (ARC-09) | `modules/*/src` | minor | `backend/*/src` |
| — | `agents.md:82` | эталон — `modules/wish/src` | minor | `backend/wish/src` |
| — | `index.md:17` | «входные адаптеры — `runners/*`» без исключения сборки | minor | «без сборки `runners/assembly`» |
| CODE-04 | `backend/{user,course}/src/infra/index.ts:1` | старые имена пакетов в комментарии | minor | `@u7-scl/be-*` |
| CODE-04 | `scripts/domain-arch.ts:15` | `D-OS-4` в JSDoc константы | minor | оставлено: так устроен весь файл (D-OS-1, D-45/52) |
| — | `scripts/domain-arch.ts:38` | длинная строка JSDoc | minor | перенесена |
| ARC-07 | `biome.json` | нет группы `@u7-scl/be-dossier/**` (так было и до среза) | question | добавлена; мутация `be-dossier/dossier.module` ловится |
| ARC-14 | `naming.md` «Новый прикладной пакет» | не сказано объявить `be-<m>` у сборки и пополнить маски ARC-06/07 | question | дописано |
| вне границ | `workflow.md:356` | `modules/stream/src/ui/bot/ui-spec.md` — устарел до среза | — | Ф6 (критерий `rg` Ф6 его ловит) |
