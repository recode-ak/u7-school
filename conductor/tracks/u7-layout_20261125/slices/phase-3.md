# Бриф среза: u7-layout / Фаза 3 — старый UI и общее в раннер, помощники тестов (`dmg-core` 0.6.4)

Spec — [spec.md](../spec.md) (ФР-4, ФР-5, ФР-9, ФР-10, Р-5, Р-9, Р-11, Р-12), план — [plan.md](../plan.md): «Рамка», «Фаза 3», «Решено без вопроса» п. 3–5, 11, 12. Черновик — `dmg-tech-lead` (Opus), 2026-11-25, сверен с кодом на `88c013c`.

Скрипты переноса и замен и шаги автора прогнаны на копии репо, Скрипты 0 и 1 — повторно на чистом клоне:
- Скрипт 0 — **48 `R100`**, 5 удалений, прочих 0;
- после Скрипта 1 — `tsc` и `lint` чисты, `arch:check` — 0 нарушений, `bun test` — **3725 pass, 0 fail**;
- после шагов автора — `bun run check` зелёный (`dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check`, `gen:e2e` 5/5, тесты 3725/0), `graph-diff` против Ф0 — 0, капсула 8/8, `f3-deps.ts` — «ок» у всех пакетов, `f3-biome-map.ts` — 48 файлов, 0 расхождений с ожидаемым, мутации критерия 8 ловятся.

**flash не нужен:** все замены импортов (около 530) делает скрипт (Т-13). Стратегических вопросов нет; тактические решены рекомендацией (раздел «Решённые вопросы»).

## Расхождения плана и spec с кодом

| # | Что | Где | Решение |
|---|---|---|---|
| 1 | План: `dmg-core/testing/example/todo/contract` → `…/platform/domain/todo/contract`. Этот путь есть только в `dmg-core` 0.8.0 (`src/testing/example/platform/domain/todo/contract.ts`); Ф3 идёт на 0.6.4 — будет TS2307 | `platform/core/src/ui/ui-app.test.ts:4`, `ui-controller.test.ts:2`; `node_modules/dmg-core/package.json` (`exports` `./testing/example/*`) | **Т-3:** стабильный вход `dmg-core/testing/example` (D-101 пакета: `export * from './todo/contract'` в 0.6.4 и `./platform/domain/todo/contract` в 0.8.0). Работает в обеих версиях; в Ф4 правка не нужна |
| 2 | Р-9 и план п. 5: «`test-app.ts` → `@u7-scl/assembly/testing`». Целиком не переезжает: он строит мир бота (`../worlds`), часы (`./test-clock`), фикстуры (`./fixture-loader`) и типизирует актора бота (`../../src/core/u7-bot-app-meta`). В сборке это импорт раннера, то есть цикл пакетов | `runners/u7-bot/tests/helpers/test-app.ts:1-17` | **Т-4:** в сборку уходит только то, что требует реализаций: `TestU7App` (`U7App` над каталогом теста и репозитории желаний и peer-review), вход `./testing`. `createTestApp` остаётся в раннере поверх `TestU7App`; `be-wish`, `be-peer-review` у раннера сняты. **В spec и план:** формулировка Р-9 и п. 5 |
| 3 | План: «около 530 импортов — flash (два вызова)». Импорты регулярны: имя → файл, псевдоним → путь из `paths`. Скрипт `f3-imports.ts` делает их детерминированно и отказывает на неизвестном имени. На копии он затронул 175 файлов: `core/shared` 98, `core/ui` 128, `bot/*` 174, `test-helpers/*` 125, `todo/contract` 2, бывший `../../shared/logger` старого UI 8 | `tsconfig.json:22-42` | **Т-13:** flash не вызывается. **В план:** строка Ф3 таблицы моделей и задачи «вызов 1/2» |
| 4 | Plan: «новые Места `C-DEBT-58`». `platform/core` есть ещё в Местах C-DEBT-41, -45, -56; в Месте C-DEBT-58 его нет. Признак проверяется **по каждому glob** Места: если добавить `runners/u7-bot/src/legacy-ui/**` без признака в одном из файлов, получим «долг погашен» (проверено мутацией) | `conductor/debt/code.md:11-12,28,76,78,93-106`; `node_modules/dmg-core/src/arch/debt-checker.ts:290-300` | Скрипт 1: пути C-DEBT-41, -45, -56. О-4: Место C-DEBT-58 `runners/u7-bot/src/legacy-ui/**` и шапка `legacy-ui/index.ts` с признаком (текст ниже); Погашает → `controllers-transition.md` (Р-5) |
| 5 | Старый UI пишет в глобальный логгер. После переноса один экземпляр — `runners/assembly/src/logger.ts:45` (`let globalLogger`). Старый UI берёт его через `@u7-scl/assembly`: связь раннер → сборка уже есть, обратной нет (на копии `rg "u7-bot\|@u7-scl/bot\|legacy-ui" runners/assembly -g '*.ts'` пуст) | `platform/core/src/ui/bot/bot-controller.ts:3-4`, `bot-ui-story.ts:3-4` и их тесты | Скрипт 1: `../../shared/logger` → `@u7-scl/assembly` (8 строк). Цикла нет (критерий 9) |
| 6 | `spyOn(Shared, 'now')` подменяет `now` через вход пакета, а `app-clock.ts` после переноса импортирует `./now` относительно. Проверено (Bun 1.4.4): подмена на пространстве имён входа доходит до прямых импортёров `./now` | `runners/assembly/src/app-clock.ts:1`; `runners/u7-bot/tests/helpers/test-clock.ts:2,23` | Пространство имён `* as Shared` → `@u7-scl/assembly` (в раннере) и `../src` (`runners/assembly/tests/u7-app.test.ts:12`). Тесты часов зелёные |
| 7 | Спецификаторы из `@u7-scl/core/shared` вне раннера: в сборке — только логгер и `now` (9 файлов); в `scripts/*` — только логгер (`test-preload`, `_course-client`, `_app`, `call-uc`). Markdown вне раннера берёт только `scripts/distribute-lesson.ts:64` — относительным путём в `platform/core` | `rg … @u7-scl/core/shared` | Скрипт 1: логгер → `@u7-scl/assembly`; `distribute-lesson.ts` → `../runners/u7-bot/src/shared/markdown.ts`. Скрипт корня — вне единиц; 0.8.0 не даёт ARC-14/15 (`unit-checker.test.ts:519` пакета) |
| 8 | Пакет `core` не объявляет `markdown-to-telegram`; сборка и раннер объявляют `@u7-scl/core` | `platform/core/src/shared/markdown.ts:1`; `runners/u7-bot/package.json:18`, `runners/assembly/package.json:25` | Скрипт 1: раннеру — `markdown-to-telegram` `^0.0.7` (как в корне); `@u7-scl/core` снят у обоих |
| 9 | Линтер: override ARC-01 `platform/core/**`; исключения `!@u7-scl/core`, `!@u7-scl/core/**` в ARC-02 (×2) и ARC-08; сообщение ARC-02 «…, core по долгу и valibot». Фикстура `task.ar.ts.txt` (`expect: none`) импортирует `@u7-scl/core/dmg` и после снятия исключения покраснела бы | `biome.json:117-131,152-153,162,283-284,293,689-690`; `lint-fixtures/platform/domain/src/m/task.ar.ts.txt:4` | Скрипт 1: override снят, исключения сняты, сообщение «…, `@u7-scl/kernel` и valibot»; фикстура → `from 'dmg-core'` (Т-9) |
| 10 | Фикстура линтера на снимаемый корень `platform/core` дублирует ARC-09 раннера: старый UI переезжает под `runners/*/src/**` | `lint-fixtures/platform/core/src/arc-09.ts.txt`; `lint-fixtures/runners/u7-bot/src/arc-09.ts.txt` | Удаляется в Скрипте 0 (TST-08). `lint-rules` 41 → 40; тестов 3726 → **3725** |
| 11 | Критерий плана `rg "@u7-scl/(core\|test-helpers)" -g '*.ts'` пуст не выполнится: | `scripts/domain-check.test.ts:137,177,217`; `scripts/agent-gate.test.ts:27-29,136,366-387`; `scripts/domain-check.ts:23,105-107` | Критерий 4 — с исключением этих двух тестов; `domain-check` не трогать (Т-11) |
| | • в `domain-check.test.ts` `@u7-scl/core` — строки-данные `checkDomainImports`/`checkModuleImports`; обе проверки Ф4 снимает (Р-7) | | |
| | • в `agent-gate.test.ts` — имена пакетов-примеров (как Т-8 Ф2) | | |
| 12 | Критерий плана «`git diff -M` по `runners/u7-bot/tests/**` — только строки `import`» противоречит п. 2 и 6 задачи (Т-4, Т-7): меняется код четырёх помощников и тестов; утверждения — нет | — | Критерий 11 — с перечнем исключений; на копии других файлов нет |
| 13 | Preload: `bunfig.toml` с `preload` есть у 7 `backend/*`, `authoring/w3school`, `platform/core`. Им нужен только `ConsoleLogger` и `VisitorId` бота, а эти пакеты не импортируют ни того, ни другого. Корневой `bunfig.toml` (гейт `bun test`) остаётся | `find . -name bunfig.toml` | Скрипт 1 удаляет 8 файлов (`core` — Скрипт 0). Остаются корень, `runners/u7-bot`, `runners/assembly` (Т-8) |
| 14 | `UiCodeScanner` запрещает прежний UI по имени `@u7-scl/(core\|bot)`. После Ф3 пакета нет, а `@u7-scl/bot/*` не разрешается (`paths` сняты, `tsc` даёт TS2307). Путь в `src/legacy-ui/` сканер видит только как «выход за каталог» | `scripts/ui-code-scanner.ts:40,113-128` | О-1 (TDD): запрет по пути `runners/<r>/src/legacy-ui/` (Т-6) |
| 15 | Отложенное ревью Ф0 (info): каталог данных мира в капсуле берётся срезом строки | `runners/u7-bot/tests/data-capsule.test.ts:39-40,53`; `tests/fixtures/data-capsule/generate.ts:77-80`; `tests/helpers/bridge-world.ts:192-195` | О-3: геттер `BridgeWorld.dbDir` (Т-7) |
| 16 | spec:25 называет числа «около»; фактически: `@u7-scl/core/ui` — 128 операторов (+1 строка-данные теста), `@u7-scl/core/shared` — 98, `@u7-scl/bot/*` — 174 (+2 строки-данные), `@u7-scl/test-helpers/*` — 125 | `f3-imports.ts --check` | Для сведения |

## Границы

**Переезжают** (`git mv`, отдельный коммит):
- `platform/core/src/ui/**` (36 `.ts`) → `runners/u7-bot/src/legacy-ui/**`;
- `platform/core/src/shared/{markdown,markdown-validator,string-utility}{,.test}.ts` и `serialize-error.ts` (7) → `runners/u7-bot/src/shared/` (там уже `app-codes.ts`);
- `platform/core/src/shared/{logger,console-logger,now}.ts`, `console-logger.test.ts`, `now.test.ts` (5) → `runners/assembly/src/`.

**Удаляются:** `platform/core/src/shared/index.ts`, `platform/core/{package.json,tsconfig.json,bunfig.toml}`, `lint-fixtures/platform/core/src/arc-09.ts.txt`, `bunfig.toml` пакетов `backend/*` (7) и `authoring/w3school`.

**Новое:** `runners/assembly/src/testing/{index,test-u7-app}.ts`, `exports["./testing"]` сборки.

**Правятся:**
- импорты в `runners/u7-bot/{src,tests,scripts}`, `runners/assembly/{src,tests}`, `scripts/{test-preload,_course-client,_app,call-uc,distribute-lesson}.ts`;
- `runners/assembly/src/index.ts` (экспорт логгера и `now`);
- `runners/{u7-bot,assembly}/package.json`, `tsconfig.json` (`paths` сняты целиком), `biome.json`, `lint-fixtures/platform/domain/src/m/task.ar.ts.txt`, `bun.lock`;
- `scripts/ui-code-scanner{,.test}.ts`;
- `runners/u7-bot/tests/helpers/{test-app,bridge-world}.ts`, `runners/u7-bot/tests/data-capsule.test.ts`, `runners/u7-bot/tests/fixtures/data-capsule/generate.ts`;
- `runners/u7-bot/src/legacy-ui/index.ts` (шапка), `runners/u7-bot/src/context.ts:3` (комментарий);
- `conductor/debt/code.md` (C-DEBT-41, -45, -56, -58), `conductor/architecture/decisions.md` (D-OS-5, D-OS-6, пометка D-OS-1), документы Т-15.

**Не трогать:**
- `scripts/domain-check{,.test}.ts`, `scripts/agent-gate.test.ts` — Т-11;
- `platform/{domain,kernel}`, `backend/**` (кроме удаления `bunfig.toml`), `ui/`;
- утверждения тестов;
- `pm2.config.cjs` (точка входа `runners/u7-bot/src/main.ts` прежняя);
- корневой `package.json` (`workspaces` `platform/*` покрывает `kernel` и `domain`);
- версию `dmg-core` (0.6.4), `data/`, `graph.json`;
- капсулу (`fixtures/data-capsule/db`) — не перегенерировать.

Прочие документы — Ф6.

## Решения брифа

1. **Старый UI — каталог раннера `runners/u7-bot/src/legacy-ui/`** (Р-5, план п. 4).
   - Вход — `index.ts` (бывший `@u7-scl/core/ui`); раннер импортирует его относительным путём.
   - Это не слой фронта и не пакет: к нему применяются правила раннера (lint `runners/**`, ARC-08, ARC-09, `DomainArch.runners` = `runners/u7-bot/src`).
   - Временный, учтён в `C-DEBT-58` (D-OS-5).
2. **Markdown, валидатор, строки, ошибки** — в `runners/u7-bot/src/shared/` той же глубины. Относительные пути старого UI `../../shared/{markdown,markdown-validator,serialize-error,string-utility}` из `legacy-ui/<каталог>/` остаются верными. Импорты из бывшего `@u7-scl/core/shared` — пофайлово, без общего входа (Т-1).
3. **Логгер и `now`** — `runners/assembly/src/`, вход `@u7-scl/assembly` (`index.ts` экспортирует `ConsoleLogger`, `Logger`, `getGlobalLogger`, `LogLevel`, `parseLogLevel`, `setGlobalLogger`, `now`). Внутри сборки — относительные пути. Экземпляр глобального логгера один (Т-2).
4. **Помощники тестов (Р-9, D-OS-6).**
   - `@u7-scl/test-helpers/*` и `@u7-scl/bot/*` → относительные пути внутри раннера.
   - Сборка для тестов — `TestU7App` из `@u7-scl/assembly/testing`.
   - `paths` корневого `tsconfig.json` сняты все.
5. **`UiCodeScanner`** — прежний UI по пути `runners/<r>/src/legacy-ui/`, а не по имени пакета (Т-6).
6. **`git mv` и замены — скрипты оркестратора, не LLM** (deepseek.md §4.1).
   - Перенос — `f3-move.sh`; замены — `f3-edit.sh` вместе с `f3-imports.ts`.
   - Проверки — `f3-deps.ts` (ARC-14, запрет `be-*` у раннера и `@u7-scl/core`) и `f3-biome-map.ts` (Приложение).

## Шаги

| # | Кто | Что |
|---|---|---|
| 0 | оркестратор | Скрипт 0, затем коммит `refactor(layout): Ф3 — git mv platform/core → runners/u7-bot/src/legacy-ui, shared → раннер и сборка`. Гейт между коммитами красный по природе переноса |
| 1 | оркестратор | Скрипт 1 (`bash f3-edit.sh . <scratchpad>`): импорты, вход сборки, конфиги, зависимости, preload, линтер, Места долга, `biome --write`, `bun install`. Без коммита. Итог на копии: `tsc` чист, `lint` чист, тесты 3725/0, `arch:check` 0; `f3-deps` — «запрещено» только `be-wish`, `be-peer-review` у раннера (`tests/helpers/test-app.ts`), это чинит О-2 |
| 2 | автор (Opus) | О-1…О-6 (ниже); затем `bun run check`, `graph-diff`, капсула, `f3-deps.ts`, `f3-biome-map.ts`, мутации |
| 3 | оркестратор | Коммиты: `refactor(layout): Ф3 — импорты старого UI и помощников тестов, логгер в сборке, TestU7App, UiCodeScanner по пути, C-DEBT-58` (Скрипт 1 + О-1…О-4: шапка `legacy-ui/index.ts` и Место C-DEBT-58 — одним коммитом, иначе ARC-12 «долг без записи»); `docs(layout): Ф3 — D-OS-5, D-OS-6, документы` |
| 4 | `dmg-reviewer` (Opus) | diff `-M`; чек-лист «путь ↔ таблица», `git diff --numstat`, критерии 8 и 11 |

flash не вызывается (Т-13). `dmg-data-keeper` не нужен: чтение данных не меняется — `DB_DIR`, `data-layout.ts`, репозитории не трогаются, в `main.ts` только строки `import`; держит капсула. `dmg-test-designer` не вызывается: red-тест `UiCodeScanner` пишет автор (план).

### Скрипт 0 — перенос (`bash f3-move.sh <корень>`)

```bash
#!/usr/bin/env bash
# Ф3 u7-layout: перенос git mv — отдельный коммит (R100). bash f3-move.sh <корень репо>
# platform/core/src/ui → runners/u7-bot/src/legacy-ui; markdown, строки, ошибки → runners/u7-bot/src/shared;
# логгер и now → runners/assembly/src; вход shared/index.ts и конфиги пакета core — удалить (пакета нет).
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- platform/core runners lint-fixtures)" \
  || { echo "незакоммиченные правки в platform/core/ runners/ lint-fixtures/ — стоп"; exit 1; }
test ! -e runners/u7-bot/src/legacy-ui || { echo "runners/u7-bot/src/legacy-ui уже есть — стоп"; exit 1; }
for f in markdown markdown.test markdown-validator markdown-validator.test string-utility string-utility.test serialize-error; do
  test ! -e "runners/u7-bot/src/shared/$f.ts" || { echo "runners/u7-bot/src/shared/$f.ts уже есть — стоп"; exit 1; }
done
for f in logger console-logger console-logger.test now now.test; do
  test ! -e "runners/assembly/src/$f.ts" || { echo "runners/assembly/src/$f.ts уже есть — стоп"; exit 1; }
done
# 1. игнорируемое в старом месте (git mv каталога унёс бы его)
rm -rf platform/core/node_modules platform/core/coverage
test -z "$(git status --ignored --porcelain -- platform/core)" \
  || { echo "в platform/core остались игнорируемые файлы:"; git status --ignored --porcelain -- platform/core; exit 1; }
# 2. старый механизм UI (36 файлов)
git mv platform/core/src/ui runners/u7-bot/src/legacy-ui
# 3. markdown, строки, ошибки — к раннеру (глубина src/shared та же: ../../shared/* из legacy-ui/<d>/ верны)
for f in markdown markdown.test markdown-validator markdown-validator.test string-utility string-utility.test serialize-error; do
  git mv "platform/core/src/shared/$f.ts" "runners/u7-bot/src/shared/$f.ts"
done
# 4. логгер и часы — в сборку
for f in logger console-logger console-logger.test now now.test; do
  git mv "platform/core/src/shared/$f.ts" "runners/assembly/src/$f.ts"
done
# 5. вход @u7-scl/core/shared и конфиги пакета — удаляются (пакета @u7-scl/core нет)
git rm -q platform/core/src/shared/index.ts platform/core/package.json platform/core/tsconfig.json platform/core/bunfig.toml
# 6. фикстура линтера корня platform/core — дубль runners/u7-bot/src/arc-09 (TST-08, бриф)
git rm -q lint-fixtures/platform/core/src/arc-09.ts.txt
test ! -e platform/core && test ! -e lint-fixtures/platform/core
echo "перенос: $(git diff --cached -M --name-status | grep -c '^R100') R100, удалено: $(git diff --cached -M --name-status | grep -c '^D'), прочих: $(git diff --cached -M --name-status | grep -vcE '^(R100|D)' || true)"
```

Итог на копии и на чистом клоне: `перенос: 48 R100, удалено: 5, прочих: 0`. Удалены `platform/core/{bunfig.toml,package.json,tsconfig.json,src/shared/index.ts}` и `lint-fixtures/platform/core/src/arc-09.ts.txt`. Игнорируемых файлов в `platform/core` основного репо нет (`git status --ignored`).

### Скрипт 1 — замены (`bash f3-edit.sh <корень> <каталог скриптов>`, после коммита переноса)

```bash
#!/usr/bin/env bash
# Ф3 u7-layout: замены импортов, конфиги, зависимости, линтер, долг. bash f3-edit.sh <корень репо> <каталог скриптов>
# После коммита переноса (f3-move.sh). Суждение (UiCodeScanner, TestU7App, dbDir, C-DEBT-58, D-OS) — шаг автора.
set -euo pipefail
cd "$1"; T="$2"
# --- 1. импорты: @u7-scl/core/{ui,shared}, @u7-scl/bot/*, @u7-scl/test-helpers/*, todo/contract
bun "$T/f3-imports.ts" .
# --- 2. вход сборки: логгер и часы
cat >> runners/assembly/src/index.ts <<'TS'
export { ConsoleLogger } from './console-logger';
export type { Logger } from './logger';
export {
  getGlobalLogger,
  LogLevel,
  parseLogLevel,
  setGlobalLogger,
} from './logger';
export { now } from './now';
TS
# --- 3. прочие пути и упоминания
sed -i "s#'\.\./platform/core/src/shared/markdown\.ts'#'../runners/u7-bot/src/shared/markdown.ts'#" scripts/distribute-lesson.ts
sed -i 's#^// Единый тип сессии из @u7-scl/core (владелец — BotTransport, не Grammy)$#// Единый тип сессии старого механизма UI (владелец — BotTransport, не Grammy)#' runners/u7-bot/src/context.ts
# --- 4. tsconfig.json: все paths сняты (разрешение — exports пакетов и относительные пути)
perl -0pi -e 's#,\n\s*"paths": \{.*?\n    \}##s' tsconfig.json
test "$(grep -c '"paths"' tsconfig.json)" = 0
# --- 5. dependencies (ARC-14): раннер — без core и be-*, с markdown-to-telegram; сборка — без core
bun -e '
const edit = async (p, f) => { const j = await Bun.file(p).json(); f(j); await Bun.write(p, JSON.stringify(j, null, 2) + "\n"); };
const sort = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
await edit("runners/u7-bot/package.json", (j) => {
  for (const k of ["@u7-scl/core", "@u7-scl/be-wish", "@u7-scl/be-peer-review"]) delete j.dependencies[k];
  j.dependencies["markdown-to-telegram"] = "^0.0.7";
  j.dependencies = sort(j.dependencies);
});
await edit("runners/assembly/package.json", (j) => { delete j.dependencies["@u7-scl/core"]; });
'
# --- 6. preload — только корень, раннер и сборка (план, «Решено без вопроса» п. 11)
git rm -q backend/*/bunfig.toml authoring/w3school/bunfig.toml
# --- 7. biome.json: ARC-01 (platform/core) снят; исключения core в ARC-02/ARC-08 сняты
perl -0pi -e 's#\n    \{\n      "includes": \["platform/core/\*\*"\],.*?\n    \},##s' biome.json
perl -0pi -e 's#\n\s*"!\@u7-scl/core",\n\s*"!\@u7-scl/core/\*\*",##g' biome.json
sed -i 's#@u7-scl/kernel, core по долгу и valibot#@u7-scl/kernel и valibot#' biome.json
test "$(grep -c 'u7-scl/core\|platform/core\|core по долгу' biome.json)" = 0
sed -i "s#^import { Err, Ok } from '@u7-scl/core/dmg';#import { Err, Ok } from 'dmg-core';#" lint-fixtures/platform/domain/src/m/task.ar.ts.txt
# --- 8. реестр долга: Места старого UI (C-DEBT-41, -45, -56)
perl -pi -e 's#platform/core/src/ui/#runners/u7-bot/src/legacy-ui/#g; s#`platform/core/src/\*\*`#`runners/u7-bot/src/legacy-ui/**`#g' conductor/debt/code.md
test "$(grep -c 'platform/core' conductor/debt/code.md)" = 0
# --- 9. формат и порядок импортов (только безопасные правки biome)
./node_modules/.bin/biome check --write biome.json $(git diff --name-only -- '*.ts' '*.json' | grep -v '^conductor/') >/dev/null || true
./node_modules/.bin/biome check biome.json $(git diff --name-only -- '*.ts' '*.json' | grep -v '^conductor/') >/dev/null
# --- 10. ссылки workspace
bun install >/dev/null
test ! -e node_modules/@u7-scl/core
echo "правки: $(git status --porcelain | wc -l) файлов"
```

`f3-imports.ts` (кладётся рядом, вызывает его шаг 1):

```ts
#!/usr/bin/env bun
/**
 * Ф3 u7-layout: замена импортов прежнего пакета `@u7-scl/core` и псевдонимов `paths`.
 *   bun f3-imports.ts <корень репо>          — правит файлы, печатает сводку
 *   bun f3-imports.ts <корень репо> --check  — только сводка, файлы не меняются
 * После коммита переноса (f3-move.sh). Правила:
 *  - `@u7-scl/core/ui` → относительный путь к `runners/u7-bot/src/legacy-ui` (вход index);
 *  - `@u7-scl/core/shared` → по именам: логгер и `now` — `@u7-scl/assembly` (внутри сборки —
 *    относительно `runners/assembly/src/<файл>`), markdown, валидатор, строки, ошибки —
 *    относительно `runners/u7-bot/src/shared/<файл>`; `* as X` — вход сборки;
 *  - относительный путь в `src/shared/{logger,console-logger,now}` раннера (бывший `../../shared/logger`
 *    старого UI) → `@u7-scl/assembly`;
 *  - `@u7-scl/bot/<x>`, `@u7-scl/test-helpers/<x>` → относительный путь по прежним `paths`;
 *  - `dmg-core/testing/example/todo/contract` → стабильный вход `dmg-core/testing/example` (D-101 пакета).
 * Не трогает: node_modules, conductor, `scripts/*.test.ts` (там спецификаторы — строки-данные тестов).
 * Неизвестное имя или псевдоним — ошибка (код 1), файлы не пишутся.
 */
import { existsSync } from 'node:fs';
import { posix } from 'node:path';
import { Glob } from 'bun';

const root = process.argv[2] ?? '.';
const checkOnly = process.argv.includes('--check');

const ASM = 'runners/assembly/';
const BOT = 'runners/u7-bot/';
const LOGGER_FILE: Record<string, string> = {
  Logger: 'logger', LogLevel: 'logger', getGlobalLogger: 'logger', setGlobalLogger: 'logger',
  parseLogLevel: 'logger', ConsoleLogger: 'console-logger', now: 'now',
};
const BOT_SHARED_FILE: Record<string, string> = {
  escapeMarkdown: 'markdown', MdText: 'markdown', md: 'markdown', mdCodeBlock: 'markdown',
  mdConcat: 'markdown', mdInlineCode: 'markdown', mdJoin: 'markdown', mdRaw: 'markdown',
  safeConvert: 'markdown', MarkdownIssue: 'markdown-validator',
  MarkdownValidationResult: 'markdown-validator', assertMarkdownV2Safe: 'markdown-validator',
  MarkdownV2ValidationError: 'markdown-validator', validateMarkdownV2: 'markdown-validator',
  serializeError: 'serialize-error', truncateByWords: 'string-utility',
};
/** Прежние `paths` корневого tsconfig.json: псевдоним → путь без расширения. */
const BOT_ALIAS: [RegExp, string][] = [
  [/^@u7-scl\/bot\/(u7-bot-controller|u7-bot-ui-story|u7-bot-app-meta|dispatch-uc|u7-menu)$/, `${BOT}src/core/$1`],
  [/^@u7-scl\/bot\/(app|courses|streams|learning|mentor)\/(.+)$/, `${BOT}src/controllers/$1/$2`],
  [/^@u7-scl\/test-helpers\/(.+)$/, `${BOT}tests/helpers/$1`],
];

const rel = (file: string, target: string): string => {
  let r = posix.relative(posix.dirname(file), target).replace(/\/index$/, '');
  if (r === 'index') r = '.';
  return r.startsWith('.') ? r : `./${r}`;
};
const exists = (p: string) =>
  ['.ts', '/index.ts'].some((ext) => existsSync(`${root}/${p}${ext}`));

const STMT = /^(import|export)(\s+type)?\s+(\{[^}]*\}|\*\s+as\s+[\w$]+)\s+from\s+(['"])([^'"]+)\4;?/gm;
const errors: string[] = [];
const touched: string[] = [];
const pending: [string, string][] = [];
const tally: Record<string, number> = {};
const count = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };

for await (const file of new Glob('**/*.ts').scan({ cwd: root, dot: false })) {
  if (file.includes('node_modules/') || file.startsWith('conductor/')) continue;
  if (/^scripts\/.*\.test\.ts$/.test(file)) continue;
  const text = await Bun.file(`${root}/${file}`).text();
  const inAsm = file.startsWith(ASM);
  const inBot = file.startsWith(BOT);
  const out = text.replace(STMT, (whole, kw: string, typeKw: string | undefined, clause: string, _q, spec: string) => {
    const head = `${kw}${typeKw ?? ''}`;
    // относительный путь в бывший логгер раннера (старый UI: ../../shared/logger)
    if (spec.startsWith('.') && inBot) {
      const target = posix.normalize(posix.join(posix.dirname(file), spec));
      const m = /^runners\/u7-bot\/src\/shared\/(logger|console-logger|now)$/.exec(target);
      if (m) { count('rel-logger'); return `${head} ${clause} from '@u7-scl/assembly';`; }
      return whole;
    }
    if (spec === 'dmg-core/testing/example/todo/contract') {
      count('example'); return `${head} ${clause} from 'dmg-core/testing/example';`;
    }
    if (spec === '@u7-scl/core/ui') {
      if (!inBot) { errors.push(`${file}: @u7-scl/core/ui вне раннера`); return whole; }
      count('core/ui'); return `${head} ${clause} from '${rel(file, `${BOT}src/legacy-ui/index`)}';`;
    }
    for (const [re, to] of BOT_ALIAS) {
      if (re.test(spec)) {
        const target = spec.replace(re, to);
        if (!inBot) errors.push(`${file}: ${spec} вне раннера`);
        if (!exists(target)) errors.push(`${file}: ${spec} → ${target} — файла нет`);
        count(spec.startsWith('@u7-scl/bot/') ? 'bot/*' : 'test-helpers/*');
        return `${head} ${clause} from '${rel(file, target)}';`;
      }
    }
    if (/^@u7-scl\/(bot|test-helpers)(\/|$)/.test(spec)) {
      errors.push(`${file}: неизвестный псевдоним ${spec}`); return whole;
    }
    if (spec !== '@u7-scl/core/shared') return whole;
    count('core/shared');
    if (clause.startsWith('*')) {
      return `${head} ${clause} from '${inAsm ? rel(file, `${ASM}src/index`) : '@u7-scl/assembly'}';`;
    }
    const names = clause.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
    const groups = new Map<string, string[]>();
    for (const n of names) {
      const bare = n.replace(/^type\s+/, '').split(/\s+as\s+/)[0]!;
      let target: string | undefined;
      if (LOGGER_FILE[bare]) target = inAsm ? rel(file, `${ASM}src/${LOGGER_FILE[bare]}`) : '@u7-scl/assembly';
      else if (BOT_SHARED_FILE[bare]) {
        if (!inBot) errors.push(`${file}: ${bare} (markdown раннера) вне раннера`);
        target = rel(file, `${BOT}src/shared/${BOT_SHARED_FILE[bare]}`);
      } else errors.push(`${file}: неизвестное имя ${bare} из @u7-scl/core/shared`);
      if (target) groups.set(target, [...(groups.get(target) ?? []), n]);
    }
    return [...groups].map(([t, ns]) => `${head} { ${ns.join(', ')} } from '${t}';`).join('\n');
  });
  if (out !== text) { touched.push(file); pending.push([file, out]); }
}
for (const e of errors) console.error(`ошибка: ${e}`);
console.log(`файлов: ${touched.length}; ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if (errors.length) { console.error('файлы не записаны'); process.exit(1); }
if (!checkOnly) for (const [f, t] of pending) await Bun.write(`${root}/${f}`, t);
```

Итог на копии и на чистом клоне:
- `f3-imports.ts`: `файлов: 175; core/shared 98, bot/* 174, core/ui 128, test-helpers/* 125, example 2, rel-logger 8`;
- `правки: 192 файлов`;
- `tsc --noEmit` — 0 ошибок; `bun run lint` — 0 ошибок;
- `bun test` — 3725 pass, 0 fail; `arch:check` — 0 нарушений;
- `bun.lock` — минус 13 строк (`@u7-scl/core` и его workspace), плюс `markdown-to-telegram` у раннера;
- `f3-deps.ts` — только у `runners/u7-bot`: `запрещено: @u7-scl/be-peer-review, @u7-scl/be-wish (tests/helpers/test-app.ts)`, это чинит О-2.

Порядок импортов после разбиения выправляет `biome --write`: например, `ConsoleLogger` в `scripts/call-uc.ts` сливается с импортом `@u7-scl/assembly`.

Если скрипт падает с «ошибка: …», файлы не пишутся. Тогда оркестратор правит карту (`LOGGER_FILE`, `BOT_SHARED_FILE`, `BOT_ALIAS`) и запускает снова; flash не нужен.

### Шаг 2 — автор (Opus), суждение

- **О-1. `UiCodeScanner`: прежний UI — по пути (TDD).** Файлы: `scripts/ui-code-scanner{,.test}.ts`.
  - **Red.** Тест «`@u7-scl/core/ui` — нарушение» (`ui-code-scanner.test.ts:79-87`) переписать: «прежний UI раннера `src/legacy-ui/` — нарушение «прежний UI», и в тесте канала». Три случая, по строке на файл:
    - `CHANNEL`: `import type { BotSession } from '../../../legacy-ui';` (вход каталога);
    - `CHANNEL`: `import type { DialogState } from '../../../legacy-ui/bot/types';`;
    - `runners/u7-bot/src/ui/bot/a.test.ts`: `import { UiApp } from '../../legacy-ui/ui-app';` (тест канала: исключение `tests/` на него не распространяется).

    Ожидания: в каждой строке `D-OS-1`, «не импортирует прежний UI» и спецификатор. На копии до правки красный: строка — «не выходит относительным путём за свой каталог».
  - **Данные тестов** (утверждения не меняются):
    - из `FORBIDDEN` пакета (`:27`) — снять случай `@u7-scl/core/shared`;
    - в тесте `:99` — снять случай `@u7-scl/bot/shared/routes`; переименовать тест в «выход относительным путём за каталог канала (`core/`, `controllers/` раннера) — нарушения»;
    - в «файл вне зон» (`:212`) — `'@u7-scl/core/shared'` → `'../../shared/markdown'`;
    - шапка теста — `(\`runners/<r>/src/legacy-ui/\`, D-OS-5)` вместо имён пакетов.
  - **Green** (`ui-code-scanner.ts`):
    - константу `LEGACY_UI` (`:40`) снять;
    - `runnerTests` заменить на `runnerOf(channel)` → `runners/<r>/`;
    - в `channelImports` неотносительный спецификатор сразу пропускается; относительный внутри `${runner}src/legacy-ui/` даёт «канал UI не импортирует прежний UI»; затем прежние ветки «внутри канала» и «тест → `${runner}tests/`»;
    - `inside` принимает и сам каталог: ``return `${target}/`.startsWith(dir)`` — импорт `../legacy-ui` ведёт во вход `index`;
    - JSDoc и шапку — про путь `src/legacy-ui/` и D-OS-5.

    На копии: 13/13; число тестов прежнее.
- **О-2. `TestU7App` и `createTestApp`** (Т-4). Красный до шага — `f3-deps.ts` «запрещено» (в Ф4 то же даст ARC-08 на тестах раннера).
  - `runners/assembly/src/testing/test-u7-app.ts`: `export class TestU7App`, поля `readonly app: U7App; wishRepo: WishJsonRepo; reviewCampaignRepo: ReviewCampaignJsonRepo; reviewRepo: ReviewJsonRepo`, конструктор `(dbDir: string)`. Внутри — код, перенесённый из `test-app.ts:88-108`: `U7App` с `mode: 'test'`, группами и менторами `TEST_SCHOOL`, логгер `ConsoleLogger`; пути репозиториев — `DATA_FILES` (`wish`, `review-campaign`, `review`). Тот же путь, что `fixtures.peerReview.*` (`getPathsForDbDir`, `tests/worlds/materializer.ts:99-112`). JSDoc — 3–4 строки: «второй экземпляр над теми же файлами, без кеша; тест раннера проверяет сохранённое, не импортируя реализаций (ARC-08, D-OS-6)».
  - `runners/assembly/src/testing/index.ts` — реэкспорт; `runners/assembly/package.json` — `exports["./testing"]: "./src/testing/index.ts"`; затем `bun install`.
  - `runners/u7-bot/tests/helpers/test-app.ts`:
    - импорты `be-*` и `ConsoleLogger` снять, взять `type U7App, type U7CallerResolver` из `@u7-scl/assembly` и `TestU7App` из `@u7-scl/assembly/testing`;
    - поля `TestApp` — `TestU7App['wishRepo']` и т. д.;
    - тело — `const { app, wishRepo, reviewCampaignRepo, reviewRepo } = new TestU7App(fixtures.dbDir)`.

    Сигнатуры `createTestApp` и `TestApp` прежние; 42 потребителя не меняются.
  - Новый тест не нужен: код перенесён, поведения нет. Держат `tests/helpers/test-app.test.ts` (4) и потребители (e2e peer-review, wish-flow).
- **О-3. `BridgeWorld.dbDir`** (Т-7):
  - `tests/helpers/bridge-world.ts:192-195` — геттер `get dbDir(): string` (`this.parts.app.fixtures.dbDir`, JSDoc «каталог данных мира (`DB_DIR` бота)»); `conversations` строится от него;
  - `tests/data-capsule.test.ts:39-40,53` — `dbDirOf` и импорт `OPEN_SCHOOL_BOT_CONVERSATIONS` снять, `join(world.dbDir, 'bot')`;
  - `tests/fixtures/data-capsule/generate.ts:77-80` — `const dbDir = world.dbDir;`. Генератор не запускать (README капсулы).

  На копии капсула 8/8.
- **О-4. `C-DEBT-58`** — текст ниже, тем же коммитом, что шапка `legacy-ui/index.ts`.
- **О-5. D-OS-5, D-OS-6** (тексты ниже) — в `decisions.md` после D-OS-4; к D-OS-1 — пометка (ниже).
- **О-6. Документы Т-15**, затем `bun run agents:sync`.

## Было → станет

**Файлы и пакеты**

| Было | Станет |
|---|---|
| `platform/core` (`@u7-scl/core`, входы `./ui`, `./shared`) | нет; `node_modules/@u7-scl/core` нет |
| `platform/core/src/ui/**` — 36 `.ts`: `bot/*`, `content-nav/*`, `pagination/*`, `ui-app`, `ui-controller`, `ui-story`, `ui-event-context`, `event-subscription`, `types`, `index` | `runners/u7-bot/src/legacy-ui/**`, те же файлы; `index.ts` — плюс шапка с признаком C-DEBT-58 |
| `platform/core/src/shared/{markdown,markdown-validator,string-utility}{,.test}.ts`, `serialize-error.ts` | `runners/u7-bot/src/shared/` |
| `platform/core/src/shared/{logger,console-logger,now}.ts`, `console-logger.test.ts`, `now.test.ts` | `runners/assembly/src/`; `now.test.ts` (`import * as Shared from './index'`) — без правок: теперь проверяет подмену через вход сборки |
| `platform/core/src/shared/index.ts` | удалён; имена — из `@u7-scl/assembly` (логгер, `now`) и из файлов `src/shared/*` раннера |
| `runners/assembly/src/index.ts` | плюс экспорт `ConsoleLogger`, `Logger`, `getGlobalLogger`, `LogLevel`, `parseLogLevel`, `setGlobalLogger`, `now` |
| — | `runners/assembly/src/testing/{index,test-u7-app}.ts`, вход `@u7-scl/assembly/testing` (О-2) |

**Импорты** (`f3-imports.ts`; число — операторы `import`/`export … from`)

| Где | Было | Станет |
|---|---|---|
| `runners/u7-bot/{src,tests}` — 128 | `@u7-scl/core/ui` | `…/legacy-ui` относительно |
| `runners/u7-bot/**` — логгер и `now` | `@u7-scl/core/shared` | `@u7-scl/assembly` |
| `runners/u7-bot/**` — markdown, валидатор, `truncateByWords`, `serializeError` | `@u7-scl/core/shared` | `…/shared/{markdown,markdown-validator,string-utility,serialize-error}` относительно |
| `runners/assembly/{src,tests}` — 9 файлов | `@u7-scl/core/shared` | `./logger`, `./console-logger`, `./now`, `../src` (`* as Shared` в `tests/u7-app.test.ts:12`) |
| `runners/u7-bot/src/legacy-ui/bot/{bot-controller,bot-ui-story}{,.test}.ts` — 8 | `../../shared/logger` | `@u7-scl/assembly` |
| `runners/u7-bot/**` — `* as Shared` (`test-clock.ts:2`, `progress.test.ts:3`, `controller.stream-group.test.ts:2`, `peer-review-smoke.e2e.test.ts:3`) | `@u7-scl/core/shared` | `@u7-scl/assembly` |
| `runners/u7-bot/{src,tests}` — 174 | `@u7-scl/bot/{u7-bot-controller,u7-bot-ui-story,u7-bot-app-meta,dispatch-uc,u7-menu}`, `@u7-scl/bot/{app,courses,streams,learning,mentor}/*` | `src/core/*`, `src/controllers/<c>/*` относительно |
| `runners/u7-bot/tests/**` — 125 | `@u7-scl/test-helpers/*` | `tests/helpers/*` относительно |
| `legacy-ui/{ui-app,ui-controller}.test.ts` | `dmg-core/testing/example/todo/contract` | `dmg-core/testing/example` |
| `scripts/{test-preload,_course-client,_app,call-uc}.ts` | `@u7-scl/core/shared` | `@u7-scl/assembly` |
| `scripts/distribute-lesson.ts:64` | `../platform/core/src/shared/markdown.ts` | `../runners/u7-bot/src/shared/markdown.ts` |
| `runners/u7-bot/src/context.ts:3` (комментарий) | «из @u7-scl/core» | «старого механизма UI» |

**Конфиги, зависимости, проверки**

| Файл:строка | Было | Станет |
|---|---|---|
| `tsconfig.json:22-42` | 14 `paths` (`@u7-scl/core/*`, `@u7-scl/bot/*`, `@u7-scl/test-helpers/*`) | ключа `paths` нет |
| `runners/u7-bot/package.json:16-18` | `@u7-scl/be-peer-review`, `@u7-scl/be-wish`, `@u7-scl/core` | сняты; плюс `markdown-to-telegram` `^0.0.7`. Итог: `@u7-scl/{assembly,domain,kernel,ui}`, `dmg-core`, `dmg-ui`, `grammy`, `markdown-to-telegram`, `valibot` |
| `runners/assembly/package.json:14-26` | `@u7-scl/core`; `exports` `"."` | `@u7-scl/core` снят; `exports` `"."`, `"./testing"` (О-2) |
| `bunfig.toml` пакетов `backend/*` (7), `authoring/w3school`, `platform/core` | `preload = ["../../scripts/test-preload.ts"]` | удалены; остаются `./bunfig.toml`, `runners/{u7-bot,assembly}/bunfig.toml` |
| `scripts/test-preload.ts:9-10` | `@u7-scl/core/shared`; `../runners/u7-bot/src/core/visitor-id` | `@u7-scl/assembly`; `VisitorId` — как было |
| `biome.json:116-131` (ARC-01 `platform/core/**`) | override | снят |
| `biome.json:152-153,283-284,689-690`; `:162,293` | `!@u7-scl/core`, `!@u7-scl/core/**`; «…, core по долгу и valibot» | сняты; «…, `@u7-scl/kernel` и valibot» |
| `lint-fixtures/platform/domain/src/m/task.ar.ts.txt:4` | `from '@u7-scl/core/dmg'` | `from 'dmg-core'` |
| `lint-fixtures/platform/core/src/arc-09.ts.txt` | фикстура | удалена (TST-08) |
| `scripts/ui-code-scanner.ts:19-21,40,113-133` | `runnerTests`, `LEGACY_UI` по имени | `runnerOf`, запрет `src/legacy-ui/` по пути (О-1) |
| `conductor/debt/code.md:11-12` (C-DEBT-41), `:28` (C-DEBT-45), `:76,78` (C-DEBT-56: Место и Корень) | `platform/core/src/ui/…`, Корень `platform/core/src/**` | `runners/u7-bot/src/legacy-ui/…`, Корень `runners/u7-bot/src/legacy-ui/**` |
| `conductor/debt/code.md:93-106` (C-DEBT-58) | Место без старого UI | плюс `runners/u7-bot/src/legacy-ui/**`; Погашает, Критерий снятия (О-4) |
| `bun.lock` | workspace `platform/core` | нет (`bun install`) |
| `scripts/domain-check{,.test}.ts`, `agent-gate.test.ts` | `@u7-scl/core` (ветка `PLATFORM`, строки-данные, имена-примеры) | без изменений (Т-11) |

## Сохраняемое поведение

- Бот, данные, граф, капсула — без изменений.
  - Код меняется только строками `import`/`export` и комментариями, кроме перечня критерия 11.
  - Точка входа и `pm2.config.cjs` прежние. Источники `DB_DIR` (`config.ts`, `main.ts`, `scripts/_app.ts`) — только `import`.
  - В идентификаторах узлов графа путей пакетов нет; вход графа (`open-school-bot.graph.ts`) старый UI не импортирует; `graph-diff` — 0.
- Один глобальный логгер (`runners/assembly/src/logger.ts:45`): `setGlobalLogger` в `main.ts` доходит до старого UI и контроллеров, как раньше. Уровень тестов (`ConsoleLogger.defaultLevel`, preload) — тот же класс.
- Подмена часов (`TestClock`, `spyOn(Shared, 'now')`) действует на `appClock` сборки и на `now` раннера (расхождение 6); тесты часов зелёные. Подмена `getGlobalLogger` в `controller.stream-group.test.ts:277` — через вход сборки.
- Старый UI под правилами раннера: lint ARC-08 (`runners/**`), ARC-09, DOM-17 и API-05 (как на `platform/*`); правило проекта ARC-01 снято. Сюда же `noNonNullAssertion: off` override `runners/u7-bot/src/**` — так весь код раннера. CODE-02 и текстовые запреты `UiCodeScanner` на `src/legacy-ui/` не распространяются: это не канал (`runners/*/src/ui/**`). Проверка — `f3-biome-map.ts`.
- Время `bun test` прежнее (22,8 с против 23,2 с), хотя preload загружает вход сборки.
- **Тесты, закрепляющие состав:**
  - `scripts/arch-check.test.ts:20` (интеграция: старый UI теперь в раннерах — 0 нарушений), `:41-43` (`assemblyPackages` — прежние имена);
  - `scripts/lint-rules.test.ts` — 41 → 40 тестов по числу фикстур;
  - `scripts/ui-code-scanner.test.ts` — 13 тестов, число прежнее.

  Тестов, перечисляющих экспорты `@u7-scl/assembly` или пакеты `workspaces`, нет: `agent-gate.test.ts` строит свои пакеты-примеры.

**Судьба тестов (TST-08)**

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| перенесённые тесты `legacy-ui/**`, `src/shared/*.test.ts`, `runners/assembly/src/{console-logger,now}.test.ts` (R100) | только строки `import` | — |
| `lint-rules`: `platform/core/src/arc-09.ts: ARC-09` | удалён | ARC-09 на корне `platform/core` → корня нет; старый UI под `runners/*/src/**` — `lint-fixtures/runners/u7-bot/src/arc-09.ts.txt` |
| `ui-code-scanner`: «`@u7-scl/core/ui` — нарушение» | переписан | запрет прежнего UI каналу → «прежний UI раннера `src/legacy-ui/` — нарушение «прежний UI», и в тесте канала» (пакета нет, запрет — по пути) |
| `ui-code-scanner`: «прежний UI раннера `@u7-scl/bot` и выход…» — случай `@u7-scl/bot/shared/routes` | случай снят, тест переименован | псевдонима `@u7-scl/bot/*` нет (`paths` сняты, `tsc` TS2307; в Ф4 — ARC-15); выходы в `core/`, `controllers/` — в том же тесте |
| `ui-code-scanner`: «каждый запрещённый импорт…» (пакет) — случай `@u7-scl/core/shared` | случай снят | пакета нет; импорт не из белого списка покрыт остальными 8 случаями (`@u7-scl/bot/…`, относительный путь в раннер) |
| `ui-code-scanner`: «файл вне зон не проверяется» | данные | `@u7-scl/core/shared` → `../../shared/markdown`; утверждение прежнее |
| `data-capsule.test.ts` (8) | помощник `dbDirOf` снят | утверждения прежние; 8/8 |
| `tests/helpers/test-app.test.ts` (4) и потребители `createTestApp` | без изменений | держат `TestU7App` |

Итог: **3725** (= 3726 − 1 фикстура линтера). Новых тестов нет. Red О-1 — переписанный тест.

## Внешние зависимости

- `dmg-core` 0.6.4:
  - `ArchChecker`/`AssemblyChecker` (`root`, `runners` — `scripts/domain-arch.ts:15-25`);
  - `DebtChecker` — признак по каждому glob Места (`src/arch/debt-checker.ts:290-300`);
  - стабильный вход `dmg-core/testing/example` (`src/testing/example/index.ts:9`, D-101);
  - biome-плагины.
- Bun 1.4.4: `spyOn` на пространстве имён входа доходит до прямых импортёров модуля (проверено отдельным тестом в scratchpad).
- Ориентиры 0.8.0 (Ф4): файлы корня вне единиц (`scripts/`) не дают ARC-14/15 и при относительном пути в единицу (`src/arch/unit-checker.test.ts:519` пакета); помощники тестов между единицами — через вход `/testing` владельца (ARC-15).
- Новых `dependsOn`, межмодульных вызовов, контрактов нет. Новая связь пакетов одна: старый UI внутри раннера → `@u7-scl/assembly`; ребро раннер → сборка было и раньше.
- `bun install`: `markdown-to-telegram` есть в корне (дедуп), git-зависимости — из кэша. Ошибка сети — эскалация.

## Решённые вопросы

Стратегических нет. Тактические решены по рекомендации `dmg-tech-lead`:

- **Т-1. Markdown и прочее — `runners/u7-bot/src/shared/`, той же глубины, импорты пофайлово.** Пути старого UI `../../shared/*` не меняются; общего входа «shared раннера» нет. *Переиграть:* `shared/index.ts` с реэкспортом — одна замена спецификаторов скриптом.
- **Т-2. Логгер и `now` — прямо в `runners/assembly/src/`, вход — корень `@u7-scl/assembly`** (план). Цикла нет: сборка раннер не видит (критерий 9). *Переиграть:* подкаталог `src/log/` и вход `./log` — если preload или скриптам понадобится не загружать `U7App` (сейчас время то же).
- **Т-3. `dmg-core/testing/example` вместо глубокого пути** (расхождение 1). *Переиграть:* глубокий путь 0.8.0 — в Ф4, но не нужен.
- **Т-4. `test-app.ts` разделён:** `TestU7App` → `@u7-scl/assembly/testing`, `createTestApp` (мир, часы, актор бота) — в раннере; `be-wish`, `be-peer-review` у раннера сняты. *Переиграть:* вернуть репозитории в `test-app.ts`, а `be-*` — в зависимости раннера; в Ф4 это ARC-08 на тестах раннера, нужна запись долга.
- **Т-5. Помощники раннера — относительными путями, без `exports` бота `./testing/*`** (план, п. 5): ими пользуется только раннер. *Переиграть:* `exports` `./testing/*` и замена путей скриптом — когда помощник понадобится второму пакету.
- **Т-6. `UiCodeScanner`: прежний UI — каталог `runners/<r>/src/legacy-ui/`**, проверка по имени `@u7-scl/(core|bot)` снята: `core` нет, `@u7-scl/bot/*` не разрешается. *Переиграть:* вернуть запрет `@u7-scl/bot` по имени — одна ветка.
- **Т-7. Геттер `BridgeWorld.dbDir` — в Ф3** (ревью Ф0, info): помощник и так правится. Меняется код теста, а не утверждения — исключение критерия 11. *Переиграть:* оставить срез строки — откат трёх мест.
- **Т-8. Preload:** остаются корень (гейт `bun test`), `runners/u7-bot`, `runners/assembly`; 9 прочих `bunfig.toml` удалены — их пакеты не используют ни логгер, ни `VisitorId`. `test-preload.ts` берёт логгер из `@u7-scl/assembly` (ФР-4), `VisitorId` — относительным путём в раннер, как раньше. *Переиграть:* вернуть файлы `bunfig.toml`.
- **Т-9. Линтер:** ARC-01 и исключения `@u7-scl/core` сняты, фикстура `task.ar` → `dmg-core`. Старый UI получает правила раннера (`f3-biome-map.ts`). *Переиграть:* отдельный override для `legacy-ui` (запрет `@u7-scl/*`, кроме сборки) — не нужен, держат ARC-08 и `UiCodeScanner`.
- **Т-10. Фикстура `platform/core/src/arc-09` удалена** (TST-08). *Переиграть:* `git mv` в `lint-fixtures/runners/u7-bot/src/legacy-ui/` — дубль.
- **Т-11. `domain-check` и `agent-gate.test` не трогаются.** `checkDomainImports` и `checkModuleImports` с их строками `@u7-scl/core` снимает Ф4 (Р-7); в `agent-gate.test` — имена-примеры (Т-8 Ф2). *Переиграть:* снять ветку `PLATFORM` (`domain-check.ts:23,105-107`) и тест «core без маркера DEBT» сейчас — TST-08 «отменённое поведение».
- **Т-12. `C-DEBT-58` расширен, а не новая запись:** долг один — бот на двух механизмах UI (Р-5). *Переиграть:* отдельная запись `C-DEBT-60` «старый механизм UI в раннере» с признаком в шапке — не рекомендуется.
- **Т-13. flash не вызывается:** замены — по таблице и карте имён, скрипт детерминирован, проверен на двух клонах. *Переиграть:* — (если скрипт откажет, правится его карта).
- **Т-14. Число тестов** → 3725.
- **Т-15. Документы в Ф3 — только читаемые агентами Ф4–Ф5** (как Т-9 Ф2; правит автор, О-6):
  - `conductor/architecture/rules.md`:
    - `:21` ARC-01 — «платформа — `dmg-core`; общего пакета приложения нет: логгер и часы — сборка, markdown — раннер (D-OS-3); старый UI — `runners/u7-bot/src/legacy-ui` (D-OS-5)»;
    - `:22` ARC-02 — снять «импорт `@u7-scl/core` — только в Месте…»;
    - `:28` D-OS-1 — «канал не импортирует прежний UI раннера (`runners/<r>/src/legacy-ui/`, по пути) и файлы раннера вне `src/ui/`…»;
  - `conductor/architecture/index.md:13` («`@u7-scl/core` — только `ui` и `shared`…» → «старый UI — `runners/u7-bot/src/legacy-ui` (D-OS-5); логгер и часы — `@u7-scl/assembly`»), `:27` (остаток: «старый UI в раннере — до снятия моста, C-DEBT-58»);
  - `.agents-core/roles/dmg-ui-author.md:11` (`@u7-scl/core/ui` → `runners/<r>/src/legacy-ui`), `:39` (запрет канала — `src/legacy-ui/` и файлы раннера вне `src/ui/`; `shared` домена → `@u7-scl/kernel`);
  - `.pi/skills/architecture/SKILL.md:16` (`@u7-scl/core/ui` → `runners/u7-bot/src/legacy-ui`);
  - `conductor/workflow.md:219` (`platform/core` → `runners/assembly`);
  - пометка D-OS-1 в `decisions.md` (ниже);
  - затем `bun run agents:sync`.

  Остальное — Ф6:
  - `AGENTS.md` (оси «платформа (`core`, `app`)»), `README.md`, `runners/u7-bot/README.md`, `conductor/tech-stack.md`;
  - `conductor/architecture/ui/{bot-architecture,bot-controller,bot-test,bot-ui-story,controller-to-dmg-ui}.md` (в `bot-test.md:35` — `TestU7App`);
  - `conductor/guides/bot-ui-concept.md`, `conductor/roadmap/{controllers-transition,dmg-ui-design,dmg-ui-entry,project-layout,questionnaire-redesign}.md`, `conductor/roadmap.md`, `conductor/queue.md`;
  - `runners/u7-bot/src/controllers/courses/content-nav.md`.

**В план (оркестратору):** см. список в начале отчёта.

## Текст долга (`conductor/debt/code.md`, C-DEBT-58; тем же коммитом, что шапка `legacy-ui/index.ts`)

В «Место» — последним пунктом:

```
  - `runners/u7-bot/src/legacy-ui/**` — сам старый механизм UI (D-OS-5): контроллер, story, сессии, навигация по контенту; признак — в шапке `index.ts`
```

«Погашает» и «Критерий снятия» (начало):

```
- **Погашает:** этап 3 перехода на `dmg-ui` — трек последнего переводимого контроллера бота (`mentor`, [controllers-transition.md](../roadmap/controllers-transition.md))
- **Критерий снятия:** апдейты принимает только `dmg-ui`; каталога `runners/u7-bot/src/legacy-ui/` нет; `src/bridge/`, … (дальше — как было)
```

Шапка `runners/u7-bot/src/legacy-ui/index.ts` (до первой строки `export`):

```ts
/**
 * Старый механизм UI бота (D-OS-5): контроллеры, story, сессии, навигация
 * по контенту. Живёт в раннере, пока на нём есть контроллеры; уходит со
 * снятием моста перехода на `dmg-ui`.
 */
```

Проверено на копии: `arch:check` чист; без «моста перехода» в шапке — `ARC-12: C-DEBT-58: долг погашен (\`runners/u7-bot/src/legacy-ui/**\`)`. Шапка, Место и пути C-DEBT-41, -45, -56 не называют прежний пакет — критерий Ф6 их не задевает.

## Текст решений (в `decisions.md`, после D-OS-4)

**D-OS-5. Старый механизм UI — каталог раннера бота `runners/u7-bot/src/legacy-ui/`; пакета `@u7-scl/core` нет.** Опирается на D-OS-3 (что из бывшего `core/shared` куда) и D-OS-4 (логгер — в сборке); уточняет D-OS-1 (запрет прежнего UI каналу — по пути).
- `runners/u7-bot/src/legacy-ui/` — бывший `platform/core/src/ui`: контроллер, story, сессии, навигация по контенту, пагинация, события UI. На нём работают контроллеры бота до перехода на `dmg-ui`. Вход — `index.ts`, раннер импортирует его относительным путём.
- Из бывшего `platform/core/src/shared`:
  - markdown (`md`, `MdText`), валидатор MarkdownV2, `truncateByWords`, `serializeError` — `runners/u7-bot/src/shared/`: нужны только раннеру и `scripts/distribute-lesson.ts`;
  - логгер (`Logger`, `ConsoleLogger`, глобальный логгер) и `now` — `runners/assembly/src`, вход `@u7-scl/assembly`. Старый UI, контроллеры и `main.ts` пишут в один глобальный логгер сборки: раннер видит сборку, сборка раннер — нет.
- Старый механизм — не слой фронта (`ArchApp.layers` его не называет): к нему применяются правила раннера (lint `runners/**`, ARC-08, ARC-09). Канал `dmg-ui` (`runners/<r>/src/ui/`) его не импортирует — `UiCodeScanner` по пути `runners/<r>/src/legacy-ui/`. Временно: `C-DEBT-58`, снятие — с переходом последнего контроллера (`controllers-transition.md`).
- *Почему:* старым механизмом пользуется только бот. Пакет на оси платформы приложения — второй механизм UI рядом с `dmg-ui` там, куда смотрят вынесенный модуль и граф; рядом с мостом (`src/bridge/`) он живёт в том же раннере и под тем же долгом.
- *Сценарии:* GR-01 — вынесенный модуль и сборка не тянут markdown и старый UI: в платформе приложения их нет (раньше `@u7-scl/core` объявляли сборка и раннер). GR-02 — граф строится из платформы без старого UI (`graph-diff` — 0). GR-UI-02 — канал уходит с оболочкой раннера, старый механизм — вместе с раннером бота, описание фронта его не держит.
- *Цена:*
  - раннер крупнее: 36 файлов старого UI и 7 файлов markdown;
  - правило ARC-01 проекта снято: канал от старого UI отделяют ARC-08 и `UiCodeScanner` (по пути и по имени пакета раннера), а импорты самого `legacy-ui` в остальной раннер (`../core/…`, `../controllers/…`) не проверяются — сейчас он берёт только `../../shared/*` и логгер сборки; временно, до снятия по C-DEBT-58;
  - старый UI видит сборку (логгер);
  - второму раннеру-мессенджеру старый механизм недоступен без копии (не нужен: новые экраны — на `dmg-ui`).
- *Отвергнуто:*
  - пакет `@u7-scl/legacy-ui` — отдельная единица выноса, `exports` и строки зависимостей для механизма одного потребителя, который уйдёт;
  - каталог `frontend/legacy` — не слой фронта `dmg-ui`, `ArchApp.layers` его не опишет (ARC-13);
  - логгер в раннере рядом со старым UI — сборке и `scripts/*` пришлось бы видеть раннер;
  - своя копия логгера у старого UI — `setGlobalLogger` в `main.ts` не дошёл бы до него, логи пропали бы молча.
- *Переиграть:* имя каталога — замена путей скриптом; вынос в пакет — `package.json`, `exports` и импорты по имени.

orchestrator (spec трека `u7-layout`, Р-5, ФР-5), 2026-11-25.

**D-OS-6. Помощники тестов — у владельца: внутри пакета — относительным путём, между пакетами — вход `/testing` владельца; псевдонимов `paths` нет.** Опирается на D-OS-2 (ARC-15) и заготовку трека (§3.4 п. 4); уточняет D-OS-1 (тест канала и `runners/<r>/tests/`).
- Миры (`tests/worlds`), транспорт, часы (`TestClock`), фикстуры и `createTestApp` бота — в `runners/u7-bot/tests/`. Код и тесты раннера берут их относительным путём (бывший `@u7-scl/test-helpers/*`); код раннера друг на друга — тоже (бывший `@u7-scl/bot/*`).
- Сборка для тестов — `TestU7App` (`@u7-scl/assembly/testing`): боевой `U7App` над каталогом теста и репозитории проверки (желания, кампании и отзывы peer-review). Раннер проверяет сохранённое, не импортируя реализаций: `be-*` у раннера не объявлены.
- Фикстуры домена — `@u7-scl/domain/<m>/testing`; факты школы — `@u7-scl/fe-school/testing` (раскладка фронта).
- Корневой `tsconfig.json` без `paths`; preload тестов (`scripts/test-preload.ts`) — у корня, раннера и сборки.
- *Почему:* единица тестируется сама и уносит свои помощники (сценарии трека СР-1, СР-3). Псевдоним во внутренности пакета после выноса ведёт в никуда, и ARC-15 его не видит.
- *Сценарии:* GR-01 — тесты вынесенного `be-<m>` и сборки не ссылаются на раннер бота, тесты раннера — на реализации (ARC-08 для `runners/u7-bot` целиком, `dmg-core` 0.8.0). GR-UI-02 — раннер бота уходит со своими мирами и помощниками.
- *Цена:*
  - относительные пути длиннее (`../../../tests/helpers/…`) и меняются при переносе файла — переносы делает скрипт;
  - `TestU7App` — ещё один вход сборки, репозитории `be-*` для тестов проходят через него;
  - `createTestApp` над `TestU7App` — две ступени.
- *Отвергнуто:*
  - `test-app.ts` целиком в сборку — он строит мир, часы и актора бота: сборка видела бы раннер (цикл пакетов);
  - вход бота `./testing/*` — помощниками раннера пользуется только раннер;
  - `be-wish`, `be-peer-review` в `devDependencies` раннера — ARC-08 на тестах раннера;
  - псевдоним `@u7-scl/test-helpers` — путь во внутренности пакета (ARC-15).
- *Переиграть:* вход бота `./testing/*` — `exports` и замена путей скриптом; без `TestU7App` — репозитории обратно в раннер с записью долга по ARC-08.

orchestrator (spec трека `u7-layout`, Р-9, ФР-9), 2026-11-25.

Пометка в конец D-OS-1: *Уточнено D-OS-5 и D-OS-6 (2026-11-25): прежний UI — каталог `runners/<r>/src/legacy-ui/`, `UiCodeScanner` запрещает его каналу по пути (пакета `@u7-scl/core` нет); `tests/helpers/test-app.ts` берёт сборку для тестов из `@u7-scl/assembly/testing`, прежнего UI не импортирует.*

## Правила (ID `rules.md`)

`dmg-core` 0.6.4:
- ARC-01 — правило проекта для `platform/core` снято (Т-9);
- ARC-07 — логгер и `TestU7App` в корне сборки: lint `runners/assembly/src/**`, `DomainArch.root`;
- ARC-08 — старый UI в раннере: lint `runners/**`, `DomainArch.runners`;
- ARC-09, ARC-12 (C-DEBT-41, -45, -56, -58), TST-08, CODE-04.

Ориентиры 0.8.0 (Ф4): ARC-14 (`f3-deps.ts`), ARC-15 (вход `/testing`, `scripts/` вне единиц), ARC-16 (вход графа не видит ни `legacy-ui`, ни `assembly/testing`).

Проект: D-OS-1, D-OS-3, D-OS-4; `conductor/architecture/rules.md` (строки ARC-01, ARC-02, D-OS-1).

## Риски

- **Подмена `now` через вход:** держится поведением `spyOn` Bun на реэкспорте (расхождение 6). При смене Bun тесты часов покраснеют заметно, а не молча.
- **Порядок коммитов:** шапка `legacy-ui/index.ts` без Места C-DEBT-58 даёт ARC-12 «долг без записи» (Корень `runners/u7-bot/src/**`), поэтому они идут одним коммитом (шаг 3).
- **Линтер молча меняет правила** на переехавших файлах. Держат `f3-biome-map.ts` (ожидаемая разница: минус ARC-01; раннеру — плюс ARC-08 и `noNonNullAssertion: off`; сборке — плюс ARC-07), `test` в Скрипте 1 и мутации критерия 8.
- **Предупреждения ARC-08 в lint** на старом UI — уровень `warn`, как у всего раннера; новых нет (`lint` чист).
- **Сервер (Ф8):** после `checkout` каталог `platform/core` может остаться с игнорируемым `node_modules` — удалить при выкатке; `bun install --frozen-lockfile` уберёт ссылку `@u7-scl/core`.
- **Ф5:** перенос `runners/u7-bot/src/ui/bot/*` меняет относительные пути тестов канала к `tests/helpers` — пересчёт скриптом брифа Ф5 (по образцу `f3-imports.ts`, `rel()`).

## Документы

Срез не правит `dmg-core`: `docs:impact` не нужен. Проектные — по Т-15; остальное — Ф6. Решения — D-OS-5, D-OS-6, пометка D-OS-1; долг — `C-DEBT-58` (и пути C-DEBT-41, -45, -56).

## Критерии приёмки

1. `bun run check` зелёный; `bun test` — **3725 pass, 0 fail** (= 3726 − 1 фикстура линтера, таблица TST-08 — в `summary.md`); `lint-rules` — 40.
2. Коммит переноса:
   - `git show -M --name-status <sha> | grep -c '^R100'` → **48**;
   - `grep -c '^D'` → **5** (`lint-fixtures/platform/core/src/arc-09.ts.txt`, `platform/core/{bunfig.toml,package.json,tsconfig.json,src/shared/index.ts}`);
   - прочих строк — 0.
3. Каталоги и файлы:
   - `test ! -e platform/core && test ! -e lint-fixtures/platform/core && test ! -e node_modules/@u7-scl/core`;
   - `ls runners/u7-bot/src/legacy-ui` → `bot content-nav event-subscription.ts index.ts pagination types.ts ui-app.test.ts ui-app.ts ui-controller.test.ts ui-controller.ts ui-event-context.ts ui-story.ts`;
   - `ls runners/assembly/src/{logger,console-logger,now}.ts runners/assembly/src/testing/{index,test-u7-app}.ts` — есть;
   - `find . -name bunfig.toml -not -path '*/node_modules/*' | sort` → `./bunfig.toml ./runners/assembly/bunfig.toml ./runners/u7-bot/bunfig.toml`.
4. Псевдонимы и прежний пакет:
   - `rg -c '"paths"' tsconfig.json` → пусто;
   - `rg -n "@u7-scl/(core|test-helpers)|@u7-scl/bot/" -g '*.ts' -g '*.ts.txt' -g '!node_modules' -g '!scripts/{agent-gate,domain-check,ui-code-scanner}.test.ts' .` → пусто;
   - `rg -n "@u7-scl/core" scripts/ui-code-scanner.test.ts` → пусто (`@u7-scl/bot/shared/routes` там остаётся данными белого списка пакета);
   - `rg -n "@u7-scl/core|platform/core" -g '*.json' -g '*.toml' -g '!node_modules' -g '!conductor/**' .` → пусто;
   - `rg -n "platform/core" conductor/debt/` → пусто;
   - `rg -c '@u7-scl/core' bun.lock` → пусто.
5. `readlink node_modules/@u7-scl/assembly` → `../../runners/assembly`; `bun -e "await import('@u7-scl/assembly/testing')"` в корне — без ошибки.
6. ARC-14: `bun f3-deps.ts .` → `ок` у всех 14 пакетов, код выхода 0 (у `runners/u7-bot` нет `be-*` и `@u7-scl/core`, есть `markdown-to-telegram`).
7. Линтер: `bun f3-biome-map.ts . <sha переноса>~1` → «файлов: 48, расхождений с ожидаемым: 0»; `rg -n 'u7-scl/core|platform/core|core по долгу' biome.json` → пусто.
8. `bun run arch:check` — 0 нарушений. Мутации (временный файл или строка, затем удалить или вернуть; `git status` без `zz`):
   - (а) `runners/u7-bot/src/legacy-ui/zz.ts`: `import { WishJsonRepo } from '@u7-scl/be-wish';` и `import { X } from '@u7-scl/be-wish/infra';` → `ARC-08: раннер runners/u7-bot/src/legacy-ui/zz.ts импортирует прикладной пакет wish` (×2) в `arch:check` и `! ARC-08` в `biome lint`;
   - (б) в конец `runners/assembly/src/logger.ts` — `import { WishAr } from '@u7-scl/domain/wish';` → `ARC-07: корень сборки runners/assembly/src/logger.ts …` в `arch:check` и `× ARC-07` в `biome lint`;
   - (в) `runners/u7-bot/src/ui/bot/zz.ts`: `import type { DialogState } from '../../legacy-ui/bot/types';` → `D-OS-1: канал UI не импортирует прежний UI`;
   - (г) в шапке `legacy-ui/index.ts` убрать «моста перехода» → `ARC-12: C-DEBT-58: долг погашен`.

   Все четыре проверены на копии.
9. Цикла нет и логгер один:
   - `rg -n "u7-bot|@u7-scl/bot|legacy-ui" runners/assembly -g '*.ts'` → пусто;
   - `rg -ln "let globalLogger" -g '*.ts' -g '!node_modules' .` → только `runners/assembly/src/logger.ts`.
10. `graph-diff` против Ф0 — 0 (команда — «Рамка» плана); `bun test runners/u7-bot/tests/data-capsule.test.ts` — 8/8.
11. Код меняется только импортами, кроме перечня:

    ```
    git add -N runners/assembly/src/testing && git diff -U0 <sha переноса> -- '*.ts' | awk '/^\+\+\+ b\//{f=substr($0,7)} /^[-+][^-+]/{print f"\t"$0}' | grep -vP "\t[-+]\s*(import |export |\} from '|//|\*|/\*\*|(type )?[A-Za-z_\$][\w\$]*,$)" | cut -f1 | sort -u; git reset -q runners/assembly/src/testing
    ```

    Ожидается ровно `runners/assembly/src/testing/test-u7-app.ts`, `runners/u7-bot/tests/{data-capsule.test.ts,fixtures/data-capsule/generate.ts,helpers/bridge-world.ts,helpers/test-app.ts}`, `scripts/ui-code-scanner{,.test}.ts` (на копии — так; после коммита `add -N`/`reset` не нужны). В `*.test.ts` раннера `git diff --numstat` — утверждения (`expect(`) не тронуты: `git diff -U0 <sha переноса> -- 'runners/**/*.test.ts' | grep -E '^[-+].*expect\('` → пусто.
12. `C-DEBT-58` с Местом `runners/u7-bot/src/legacy-ui/**` и ссылкой на `controllers-transition.md`; D-OS-5 и D-OS-6 в `decisions.md` с полями «Почему», «Сценарии» (GR-01, GR-02, GR-UI-02), «Цена», «Отвергнуто», «Переиграть»; пометка D-OS-1; документы Т-15; `agents:check` чист.

---

## Приложение: скрипты проверок (оркестратор кладёт в scratchpad сессии)

`f3-deps.ts` — таблица ARC-14 «импорт → пакет» (как `f2-deps.ts`; плюс код выхода, `testing/**` как тест, запрет `be-*` у раннера и `@u7-scl/core`):

```ts
#!/usr/bin/env bun
/**
 * Ф3 u7-layout: таблица ARC-14 «импорт → пакет» по workspaces корня (как f2-deps.ts).
 *   bun f3-deps.ts <корень репо> [--json]
 * Для каждого пакета: спецификаторы всех .ts (код и тесты, без node_modules) → имя пакета;
 * встроенные (node:module isBuiltin, bun, bun:*) и своё имя пропускаются.
 * «нет» — импорт рабочего кода без строки в dependencies/peerDependencies;
 * «нет (только тесты)» — импорт только из тестов без строки ни в одном поле;
 * «лишн» — объявлен, но не импортируется (кроме @types/*, typescript).
 * Тест — *.test.ts, *.test-kit.ts, *.e2e.ts, tests/**, testing/** (вход /testing пакета).
 * Ф3: отдельно — импорт @u7-scl/be-* из runners/u7-bot (ARC-08) и @u7-scl/core где угодно.
 * Код выхода 1 — есть «нет», «лишн» или запрещённое.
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
const isTest = (f: string) => /\.test\.ts$|\.test-kit\.ts$|\.e2e\.ts$|(^|\/)tests\/|(^|\/)testing\//.test(f);
const report: Record<string, { missing: string[]; missingTestOnly: string[]; unused: string[]; banned: string[] }> = {};
let bad = 0;
for (const dir of dirs.sort()) {
  const pkg = await Bun.file(`${root}/${dir}/package.json`).json();
  const prodDeclared = new Set(Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies }));
  const declared = new Set([...prodDeclared, ...Object.keys(pkg.devDependencies ?? {})]);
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
  const fmt = ([n, u]: [string, { files: Set<string> }]) => `${n} (${u.files.size}: ${[...u.files].slice(0, 2).join(', ')})`;
  const banned = [...used].filter(([n]) => n === '@u7-scl/core' || (dir === 'runners/u7-bot' && n.startsWith('@u7-scl/be-')));
  const r = {
    missing: [...used].filter(([n, u]) => u.prod && !prodDeclared.has(n)).map(fmt),
    missingTestOnly: [...used].filter(([n, u]) => !u.prod && !declared.has(n)).map(fmt),
    unused: [...declared].filter((n) => !used.has(n) && !n.startsWith('@types/') && n !== 'typescript'),
    banned: banned.map(fmt),
  };
  report[dir] = r;
  if (r.missing.length || r.missingTestOnly.length || r.unused.length || r.banned.length) bad++;
}
if (asJson) console.log(JSON.stringify(report, null, 2));
else for (const [dir, r] of Object.entries(report)) {
  const parts = [r.missing.length ? `нет: ${r.missing.join('; ')}` : '', r.missingTestOnly.length ? `нет (только тесты): ${r.missingTestOnly.join('; ')}` : '', r.unused.length ? `лишн: ${r.unused.join(', ')}` : '', r.banned.length ? `запрещено: ${r.banned.join('; ')}` : ''].filter(Boolean);
  console.log(`${dir}\t${parts.length ? parts.join(' | ') : 'ок'}`);
}
process.exit(bad === 0 ? 0 : 1);
```

`f3-biome-map.ts` — набор override `biome.json` на каждом перенесённом `.ts` до и после. Override сравниваются по подписи: число override меняется, ARC-01 снят.

```ts
#!/usr/bin/env bun
/**
 * Ф3 u7-layout: набор override biome на каждом перенесённом .ts — до и после.
 *   bun f3-biome-map.ts <корень репо> <коммит до переноса>
 * В Ф3 число override меняется (снят ARC-01 `platform/core/**`), поэтому override
 * сравниваются не по номеру, а по подписи: плагины, правила и ID из сообщений.
 * Файлы .ts platform/core/** коммита «до» сопоставляются новым путям; для каждого —
 * разница подписей «до» (biome.json коммита) и «после» (рабочий biome.json).
 * Ожидаемая разница — по группе (EXPECTED); иная — расхождение, код выхода 1.
 * includes: шаблоны по порядку, `!` снимает совпадение (как в biome 2).
 */
import { Glob } from 'bun';

const [root = '.', before = 'HEAD~1'] = process.argv.slice(2);
const git = (args: string[]) => Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString();
type Override = { includes?: string[]; plugins?: string[]; linter?: { rules?: Record<string, unknown> } };
const oldCfg = JSON.parse(git(['show', `${before}:biome.json`])) as { overrides: Override[] };
const newCfg = (await Bun.file(`${root}/biome.json`).json()) as { overrides: Override[] };
const SHARED_TO_BOT = /^platform\/core\/src\/shared\/(markdown|markdown\.test|markdown-validator|markdown-validator\.test|string-utility|string-utility\.test|serialize-error)\.ts$/;
const SHARED_TO_ASM = /^platform\/core\/src\/shared\/(logger|console-logger|console-logger\.test|now|now\.test)\.ts$/;
const map = (f: string): [string, 'bot' | 'asm'] | undefined => {
  if (f.startsWith('platform/core/src/ui/')) return [f.replace('platform/core/src/ui/', 'runners/u7-bot/src/legacy-ui/'), 'bot'];
  if (SHARED_TO_BOT.test(f)) return [f.replace('platform/core/src/shared/', 'runners/u7-bot/src/shared/'), 'bot'];
  if (SHARED_TO_ASM.test(f)) return [f.replace('platform/core/src/shared/', 'runners/assembly/src/'), 'asm'];
  return undefined; // index.ts — удалён
};
/** Ожидаемое: снят ARC-01 платформы core; раннер — ARC-08 и noNonNullAssertion: off, сборка — ARC-07. */
const EXPECTED: Record<'bot' | 'asm', { lost: string[]; gained: string[] }> = {
  bot: { lost: ['ARC-01'], gained: ['ARC-08', 'style.noNonNullAssertion=off'] },
  asm: { lost: ['ARC-01'], gained: ['ARC-07'] },
};
const matches = (includes: string[], path: string) => {
  let hit = false;
  for (const p of includes) {
    if (p.startsWith('!')) { if (new Glob(p.slice(1)).match(path)) hit = false; }
    else if (new Glob(p).match(path)) hit = true;
  }
  return hit;
};
/** Подпись override: плагины; правила — ID из сообщений или `группа.правило=уровень`. */
const sig = (o: Override): string[] => {
  const out = (o.plugins ?? []).map((p) => `plugin:${p.split('/').pop()}`);
  for (const [group, rules] of Object.entries(o.linter?.rules ?? {})) {
    for (const [rule, conf] of Object.entries(rules as Record<string, unknown>)) {
      const ids = [...JSON.stringify(conf).matchAll(/"message":"([A-Z]+-\d+):/g)].map((m) => m[1]!);
      if (ids.length) out.push(...ids);
      else out.push(`${group}.${rule}=${typeof conf === 'string' ? conf : JSON.stringify(conf).slice(0, 40)}`);
    }
  }
  return out;
};
const set = (cfg: { overrides: Override[] }, path: string) =>
  new Set(cfg.overrides.flatMap((o) => (o.includes && matches(o.includes, path) ? sig(o) : [])));
const files = git(['ls-tree', '-r', '--name-only', before, 'platform/core']).split('\n').filter((f) => f.endsWith('.ts'));
let diff = 0; let checked = 0;
for (const f of files) {
  const m = map(f);
  if (!m) continue;
  checked++;
  const [to, group] = m;
  const a = set(oldCfg, f); const b = set(newCfg, to);
  const lost = [...a].filter((x) => !b.has(x)).sort();
  const gained = [...b].filter((x) => !a.has(x)).sort();
  const exp = EXPECTED[group];
  // из ожидаемых приобретений — только те, которых у файла ещё не было (тестам noNonNullAssertion уже снят `**/*.test.ts`)
  const expGained = exp.gained.filter((x) => !a.has(x)).sort();
  if (JSON.stringify(lost) !== JSON.stringify([...exp.lost].sort()) || JSON.stringify(gained) !== JSON.stringify(expGained)) {
    diff++; console.log(`${f} → ${to}: −[${lost}] +[${gained}]`);
  }
}
console.log(`файлов: ${checked}, расхождений с ожидаемым: ${diff}`);
process.exit(diff === 0 ? 0 : 1);
```

Итог на копии: `файлов: 48, расхождений с ожидаемым: 0`; `f3-deps.ts` после О-2 — 14 × `ок`, код выхода 0.
---

## Отчёты

### dmg-tech-lead (Opus), бриф

Черновик прогнан на двух копиях (scratchpad `repo`, `repo2`): Скрипт 0 — 48 R100 + 5 D; после Скрипта 1 и О-1…О-6 — `check` зелёный, 3725/0, `graph-diff` 0, капсула 8/8, `f3-deps` 14 × ок, `f3-biome-map` 0 расхождений, 4 мутации ловятся. flash не нужен (Т-13); стратегических вопросов нет.

### Автор (Opus), О-1…О-3

О-1 — TDD (red: «не выходит относительным путём за свой каталог» вместо «не импортирует прежний UI», 12/1 → 13/0); второй случай теста — отдельный файл канала `school/b.view.ts`, все три сканируются одним вызовом с привязкой `файл:строка` (строже брифа). О-2 — `TestU7App` + `exports["./testing"]`, `test-app.ts` поверх него, сигнатуры прежние. О-3 — геттер `BridgeWorld.dbDir`. `check` 3725/0, `f3-deps` 14 × ок, капсула 8/8, мутация 8(в), критерий 11 — 7 файлов. Оркестратор: `graph-diff` 0, `f3-biome-map` 48/0, мутации 8(а), (б), (г) ловятся.

### Ревью (`dmg-reviewer`, Opus)

| severity | Где | Суть | Решение |
|---|---|---|---|
| error | `scripts/ui-code-scanner.ts:117` | Неотносительный спецификатор пропускается: `@u7-scl/bot/src/legacy-ui/…` разрешается workspace-ссылкой (у раннера нет `exports`), `tsc` и сканер молчат; прежде запрещал `LEGACY_UI` | автор: запрет имени пакета своего раннера в канале + случаи в тестах (TDD), мутация (д) |
| warn | `conductor/debt/code.md:102` | Место C-DEBT-58 называет прежний пакет — покраснит критерий Ф6 | текст брифа |
| info | D-OS-5 «Цена» | ARC-08 и сканер не держат импорты `legacy-ui` в остальной раннер | формулировка уточнена (принято до C-DEBT-58), override не вводится |
| info | `scripts/_app.ts:8-10` | два импорта `@u7-scl/assembly` подряд | автор: слиты |
| info | `ui-code-scanner.ts` `inside` | импорт самого каталога пакета больше не нарушение; теста нет | принято: `tsc` не даст несуществующий вход |

Повторное ревью: error закрыт; новое — warn: проверялось только имя своего раннера (канал второго раннера с `@u7-scl/bot/src/legacy-ui/…` проходил) → автор (TDD): сверка со всеми именами `runners/*/package.json`, кроме сборки, `LEGACY_UI_DIR` — любой раннер; info: сообщение «относительным путём» для импорта по имени — не меняется (утверждения других тестов), абзац шапки JSDoc — переформатирован. Мутация (д) `@u7-scl/bot/src/legacy-ui/bot/types` в канале → D-OS-1 «прежний UI».

Дублей вне границ нет. Кандидат в машинную проверку — запрет раннеров по имени пакета (сделан в сканере).
