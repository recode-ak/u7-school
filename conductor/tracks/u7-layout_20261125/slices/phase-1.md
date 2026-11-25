# Бриф среза: u7-layout / Фаза 1 — `platform/kernel` и `platform/domain` (`dmg-core` 0.6.4)

Spec — [spec.md](../spec.md) (ФР-2, ФР-10, Р-2, Р-3, Р-12), план — [plan.md](../plan.md) «Фаза 1», «Рамка». Черновик — `dmg-tech-lead` (Opus), 2026-11-25, сверен с кодом на `b086e33`; скрипты переноса и замен прогнаны на копии репо (334 R100 + 1 D; `biome check .` чист, `lint-rules` 40/40). Тактические вопросы решены оркестратором по рекомендациям (раздел «Решённые вопросы»).

## Расхождения плана и spec с кодом

| # | Что | Где | Решение |
|---|---|---|---|
| 1 | План: «число тестов = Ф0 (3728)». 4 теста `shared` в `scripts/domain-check.test.ts` защищают отменяемое поведение (TST-08); ФР-10 требует фикстуру на новый корень `platform/kernel` | `domain-check.test.ts:148,293,339,347`; ФР-10 | Критерий — **3725** = 3728 − 4 + 1, список — «Судьба тестов» |
| 2 | Критерий плана `rg "domain/src/shared\|'@u7-scl/domain/shared'" -g '!conductor/{archive,research}/**'` не может быть пуст: строку содержат `plan.md`, `spec.md`, D-90 (`decisions.md:61`), `index.md:14` | — | Заменён командой из «Критериев приёмки» (код без `*.md` и `conductor/debt`) |
| 3 | `LocalZone` экспортирует `@u7-scl/app` (`platform/app/src/index.ts:18`); его импортируют 4 файла раннера — в плане не названы. Нужна зависимость `@u7-scl/kernel` у `runners/u7-bot` и `platform/app` (`school.ts:1`) | `runners/u7-bot/src/{ui/bot/school/school-reviews.view.ts:1, core/u7-bot-ui-story.ts:1, controllers/peer-review/stories/review-render.ts:1, review-render.test.ts:2}` | В брифе |
| 4 | Скрытый дефект долга: у C-DEBT-45 Признак `ФР-6`, Корень `{platform,runners}/*/src/**`. После переноса Корень накрывает `platform/domain/src`, где есть «ФР-6а» (другое требование) → ARC-12 «долг без записи» в 3 файлах | `conductor/debt/code.md:29-30`; `domain/src/stream/student-progress.dqs.ts:70`, `student-progress.dqs.test.ts:342`, `stream/student/student.ar.ts:277` | Признак → `ФР-6(?![а-яё])` (О-3) |
| 5 | Строка `scripts/arch-check.ts:49` (`'domain/src/**/*.ts'`) удаляется, а не заменяется: `:48` `{platform,…}/*/src/**/*.ts` уже покрывает `platform/{domain,kernel}/src`, иначе файлы читаются дважды | `arch-check.ts:47-51` | В скрипте |
| 6 | ARC-02 для `kernel` на 0.6.4 ничто не проверяет (`LayerChecker` — Ф4); `TimeZoneVo` молча выпадает из DOM-14, DOM-12, CODE-02 — плагины подключены только к `domain/**` | `biome.json:662,666-674,689` | Override `platform/kernel/**` и `kernel` в трёх плагинах (О-2) |
| 7 | `checkDomainImports` считает `@u7-scl/kernel` прикладным слоем (ветка `spec.startsWith('@u7-scl/')` → ARC-06): `user.state.ts` упадёт | `scripts/domain-check.ts:120-125` | Ветка `KERNEL` (О-1) |
| 8 | `ownerOf` распознаёт домен по `parts[0] === 'domain'` — после переноса ломается ARC-04 «свой модуль через index» | `domain-check.ts:166-175` | По префиксу `DOMAIN_SRC` (О-1) |
| 9 | Пустой `domain/src/shared` после `git mv` файлов переехал бы с доменом → ARC-05 (`checkDomainDirs`) | — | `rmdir` в скрипте переноса |
| 10 | README в `domain/` нет; `bunfig` и `references` в `tsconfig` у домена нет; `scripts/domain-arch.ts` в Ф1 не меняется (`layout` из `dmg-core.json`, `root` = `platform/app/src` до Ф2) | — | — |
| 11 | spec: «`domain/` — 304 `.ts`»: из них 3 в `shared`; в `platform/domain` уходят 301 `.ts` + `package.json`, `tsconfig.json`, `pools/course.json` = 304 файла | spec:15 | Для сведения |
| 12 | Фикстура `arc-07-entry.ts.txt` разрешает несуществующий `@u7-scl/domain/shared/money`; без белого списка станет ARC-07 error | `lint-fixtures/platform/app/src/arc-07-entry.ts.txt:3` | → `@u7-scl/kernel` (в скрипте) |
| 13 | Нумерация: D-OS-5 при максимуме D-OS-2 нарушает `numbering.md` §1 «максимум + 1» (D-OS-3, D-OS-4 — только в плане) | `numbering.md:12` | Т-1: решение о `kernel` — **D-OS-3**; старый UI (план Ф3) — D-OS-5 |

## Границы

- Переезжают: `domain/` → `platform/domain` (`@u7-scl/domain`, без `src/shared`); `domain/src/shared/*` и `platform/app/src/zone/*` → `platform/kernel/src` (`@u7-scl/kernel`); `lint-fixtures/domain` → `lint-fixtures/platform/domain`.
- Правятся: конфиги корня (`package.json`, `tsconfig.json`, `dmg-core.json`, `biome.json`, `bun.lock`), `platform/domain/{package,tsconfig}.json`, `platform/app/{package.json, src/index.ts, src/school/school.ts}`, `runners/u7-bot/package.json` и 4 импорта `LocalZone`, `scripts/{arch-check,domain-check,ui-code-scanner}.ts` и тесты `scripts/{domain-check,domain-arch,ui-code-scanner,agent-gate}.test.ts`, `lint-fixtures/`, `modules/wish/src/wish/uc/create-course-wish.uc.test.ts:34`, комментарии в `modules/course/src/*/uc/*.uc.test.ts`, `conductor/debt/{code,tests,product}.md`, `conductor/architecture/decisions.md` (D-OS-2, D-OS-3, пометка в D-90), документы Т-4.
- Не трогать: `modules/*` (кроме двух названных тестов), `platform/core`, `ui/`, `runners/u7-bot` (кроме 4 импортов и `package.json`), версия `dmg-core` (0.6.4), `data/`, `graph.json`. Прочие документы — Ф6.

## Решения брифа

1. **`kernel` плоский, вход один** (D-106): `platform/kernel/src/{index,time-zone,time-zone.test,local-zone,local-zone.test}.ts`. `shared/index.ts` домена переезжает (`git mv`) и становится входом `kernel`; `platform/app/src/zone/index.ts` удаляется (`git rm`), его строка — во входе `kernel`.
2. **Зависимости `kernel`**: `dmg-core` (корень, `type Timestamp`) и `valibot`. `LocalZone` берёт `TimeZoneVo` из `./time-zone`; из `platform/app` и `core` ничего не импортирует (`local-zone.ts:1-3` — 3 импорта, `time-zone.ts:1` — только `valibot`).
3. **Потребители `kernel`**: домен (`user.state.ts`), корень сборки (`school.ts`), раннер (4 файла `LocalZone`). `@u7-scl/app` больше не реэкспортирует `LocalZone`. Каждый потребитель объявляет `"@u7-scl/kernel": "workspace:*"`.
4. **`paths` домена сняты** (`tsconfig.json:27-29`): разрешение — через `exports` и ссылку `node_modules/@u7-scl/domain`, поэтому после переноса обязателен `bun install` (обновит `bun.lock`: `"domain"` → `"platform/domain"`, новый `"platform/kernel"`). Спецификаторы в коде — только `@u7-scl/domain`, `…/<m>`, `…/<m>/contract`, `…/<m>/testing`, все покрыты `exports` (`rg -o --no-filename "from '@u7-scl/domain[^']*'" -g '*.ts'`). `Bun.resolveSync` у пакета workspaces возвращает realpath — `FileChecker` без `paths` не теряет ARC-04 (проба на копии).
5. **`shared` перестаёт быть исключением в `domain-check.ts`**: `SHARED` снимается; импорт `@u7-scl/domain/shared` или каталог `shared` — ARC-04 / ARC-05 (аналог ARC-13 0.8.0).
6. **Пулы желаний** — через вход `@u7-scl/domain/wish/testing` (`export { default as coursePools } from './wish/pools/course.json'`), а не относительным путём за границу пакета (ARC-15 в Ф4).
7. **Линтер**: всё, что было на `domain/**`, — на `platform/domain/**`; где уже есть `platform/*/src/**` или `platform/**` (`biome.json:678,697,714,770`), строка домена удаляется как дубль. Белые списки: `@u7-scl/domain/shared` → `@u7-scl/kernel` (набор UI, `:195,:227`); домену открыт `@u7-scl/kernel` (`:154,:264`); у корня сборки исключение `shared` снято (`:596-597`).
8. **`git mv` и замены — скрипт оркестратора, не LLM** (deepseek.md §4.1).

## Шаги

| # | Кто | Что |
|---|---|---|
| 0 | оркестратор | Скрипт 0 → коммит `refactor(layout): Ф1 — git mv domain → platform/domain, zone и shared → platform/kernel`. Гейт между коммитами красный по природе переноса |
| 1 | оркестратор | Скрипт 1: пути, импорты, белые списки `biome`, долг, `biome check --write`. Без коммита |
| 2 | flash (`migrator`, `--label F1-kernel`) | F-1…F-6: пакет `kernel`, зависимости, вход `testing`, `bun install` |
| 3 | автор (Opus) | О-1…О-5: `domain-check.ts` по TDD, ARC-02 для `kernel` в `biome` и фикстура, C-DEBT-45, D-OS, документы Т-4; затем `bun run check`, `graph-diff`, капсула → коммиты |
| 4 | `dmg-reviewer` (Opus) | diff `-M`; сверка «путь ↔ таблица», `git diff --numstat` |

`dmg-test-designer` не вызывается: новый код — одна ветка `KERNEL`, red-тест пишет автор (О-1).

### Скрипт 0 — перенос (`bash f1-move.sh <корень>`)

```bash
#!/usr/bin/env bash
# Ф1 u7-layout: перенос git mv — отдельный коммит (R100). bash f1-move.sh <корень репо>
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- domain platform lint-fixtures)" \
  || { echo "незакоммиченные правки в domain/ platform/ lint-fixtures/ — стоп"; exit 1; }
# игнорируемое в старом месте: только domain/node_modules/.bin (bun install создаст заново)
rm -rf domain/node_modules
# 1. kernel: TimeZoneVo (domain/src/shared) и LocalZone (platform/app/src/zone)
mkdir -p platform/kernel/src
git mv domain/src/shared/time-zone.ts          platform/kernel/src/time-zone.ts
git mv domain/src/shared/time-zone.test.ts     platform/kernel/src/time-zone.test.ts
git mv domain/src/shared/index.ts              platform/kernel/src/index.ts
git mv platform/app/src/zone/local-zone.ts      platform/kernel/src/local-zone.ts
git mv platform/app/src/zone/local-zone.test.ts platform/kernel/src/local-zone.test.ts
# вход kernel один: строка `export { LocalZone }` — в коммите правок
git rm -q platform/app/src/zone/index.ts
rmdir domain/src/shared 2>/dev/null || true
rmdir platform/app/src/zone 2>/dev/null || true
test ! -e domain/src/shared && test ! -e platform/app/src/zone
# 2. домен целиком (304 файла)
git mv domain platform/domain
# 3. фикстуры линтера домена (25)
git mv lint-fixtures/domain lint-fixtures/platform/domain
test ! -e domain
```

Итог на копии: `git show -M --name-status` → 334 `R100` (5 kernel + 304 домена + 25 фикстур) и `D platform/app/src/zone/index.ts`.

### Скрипт 1 — замены (`bash f1-edit.sh <корень>`, после коммита переноса)

```bash
#!/usr/bin/env bash
# Ф1 u7-layout: замены путей, импортов и белых списков. bash f1-edit.sh <корень репо>
set -euo pipefail
cd "$1"
# --- biome.json: пути домена; где уже есть platform/*/src/** или platform/**, домен не дублируется
sed -i '/^        "domain\/src\/\*\*",$/d' biome.json
perl -0pi -e 's#"domain/\*\*",\n(\s*)"platform/\*/src/\*\*"#"platform/*/src/**"#' biome.json
sed -i 's#\["domain/\*\*", "modules/\*\*", "platform/\*\*"#["modules/**", "platform/**"#' biome.json
sed -i 's#"domain/#"platform/domain/#g' biome.json
# --- biome.json: белые списки shared → kernel
perl -0pi -e 's#("!\@u7-scl/domain/\*/contract"),\n\s*"!\@u7-scl/domain/shared",\n\s*"!\@u7-scl/domain/shared/\*\*"\n#$1\n#' biome.json
sed -i 's#, общий домен — shared (D-53)# (D-53)#' biome.json
sed -i 's#"!@u7-scl/domain/shared",#"!@u7-scl/kernel",#' biome.json
sed -i 's#^\(\s*\)"!@u7-scl/domain/\*\*",$#&\n\1"!@u7-scl/kernel",#' biome.json
sed -i 's#(ядро и define\*), core по долгу и valibot#(ядро и define*), @u7-scl/kernel, core по долгу и valibot#' biome.json
test "$(grep -c '@u7-scl/domain/shared' biome.json)" = 0
test "$(grep -c '"!@u7-scl/kernel"' biome.json)" = 4
test "$(grep -c '"domain/' biome.json)" = 0
# --- прочие конфиги
sed -i 's#"domain/src/#"platform/domain/src/#g' dmg-core.json
sed -i 's#"extends": "\.\./tsconfig\.json"#"extends": "../../tsconfig.json"#' platform/domain/tsconfig.json
sed -i '/^    "domain",$/d' package.json
sed -i '/"@u7-scl\/domain/d' tsconfig.json
# --- проверки проекта и их тесты (пути)
sed -i "/^  'domain\/src\/\*\*\/\*\.ts',\$/d" scripts/arch-check.ts
sed -i 's#`${root}/domain/src`#`${root}/platform/domain/src`#' scripts/arch-check.ts
sed -i "s#'domain/src/'#'platform/domain/src/'#; s#\`domain/src/#\`platform/domain/src/#g" scripts/domain-check.ts
sed -i "s#'domain/src/#'platform/domain/src/#g; s#: domain/src/#: platform/domain/src/#g; s#вне domain/src/#вне platform/domain/src/#" scripts/domain-check.test.ts
sed -i "s#'domain/src/wish'#'platform/domain/src/wish'#; s#домен — domain/src,#домен — platform/domain/src,#" scripts/domain-arch.test.ts
sed -i "s#'domain/src/#'platform/domain/src/#g" scripts/agent-gate.test.ts
sed -i 's#`domain/src/#`platform/domain/src/#g' modules/course/src/*/uc/*.uc.test.ts
sed -i 's#(domain/src/wish/#(platform/domain/src/wish/#' platform/domain/src/questionnaire/questionnaire/questionnaire-engine.test.ts
# --- импорты kernel
sed -i "s#from '@u7-scl/domain/shared'#from '@u7-scl/kernel'#" platform/domain/src/user/user/user.state.ts platform/app/src/school/school.ts
sed -i "s#from '@u7-scl/domain/shared'#from './time-zone'#" platform/kernel/src/local-zone.ts
sed -i "s#\(LocalZone } from \)'@u7-scl/app'#\1'@u7-scl/kernel'#" \
  runners/u7-bot/src/ui/bot/school/school-reviews.view.ts \
  runners/u7-bot/src/core/u7-bot-ui-story.ts \
  runners/u7-bot/src/controllers/peer-review/stories/review-render.ts \
  runners/u7-bot/src/controllers/peer-review/stories/review-render.test.ts
sed -i "/^export { LocalZone } from '\.\/zone';\$/d" platform/app/src/index.ts
printf "export { LocalZone } from './local-zone';\nexport { TimeZoneVo } from './time-zone';\n" > platform/kernel/src/index.ts
# --- белые списки и строки-фикстуры
sed -i "s#^  '@u7-scl/domain/shared',\$#  '@u7-scl/kernel',#" scripts/ui-code-scanner.ts
sed -i "s#import type { TimeZoneVo } from '@u7-scl/domain/shared';#import type { TimeZoneVo } from '@u7-scl/kernel';#; s#import { LocalZone } from '@u7-scl/app';#import { U7App } from '@u7-scl/app';#" scripts/ui-code-scanner.test.ts
sed -i "s#import { Money } from '@u7-scl/domain/shared/money';#import { TimeZoneVo } from '@u7-scl/kernel';#; s#, Money\]#, TimeZoneVo]#" lint-fixtures/platform/app/src/arc-07-entry.ts.txt
# --- реестры долга (ARC-12)
sed -i 's#`domain/src/#`platform/domain/src/#g; s#`platform/app/src/zone/local-zone.test.ts`#`platform/kernel/src/local-zone.test.ts`#' \
  conductor/debt/code.md conductor/debt/tests.md conductor/debt/product.md
# --- формат и порядок импортов (только безопасные правки biome)
./node_modules/.bin/biome check --write $(git diff --name-only -- '*.ts') platform/kernel/src
```

Итог на копии: 31 файл, `biome check .` — 0 ошибок, `lint-rules` 40/40; в `domain-check.test.ts` красный 1 тест («свой домен и свой прикладной пакет — через index») — чинит О-1.

### Шаг 2 — промпт flash (`bun run scripts/pi-role.ts migrator <prompt> --label F1-kernel`)

```
Трек u7-layout, Фаза 1. Бриф: conductor/tracks/u7-layout_20261125/slices/phase-1.md — прочитай целиком
один раз; скилл не нужен (механика). Связанные файлы читай одним вызовом, не перечитывай.

Состояние: перенос (git mv) закоммичен, скрипт f1-edit.sh выполнен — его правки не трогай и не откатывай.

Шаг «Шаг 2 — flash», пункты:
F-1. Создай platform/kernel/package.json — текст из брифа («Было → станет», пакет kernel) — и
     platform/kernel/tsconfig.json: {"extends": "../../tsconfig.json", "compilerOptions": {}}.
F-2. В "dependencies" трёх файлов добавь "@u7-scl/kernel": "workspace:*":
     platform/domain/package.json (первой строкой), platform/app/package.json и
     runners/u7-bot/package.json (сразу после "@u7-scl/domain").
F-3. platform/domain/src/wish/testing.ts — в конец:
     /** Тесты UC модуля `wish`: пулы анкет по courseId (`course.json`). */
     export { default as coursePools } from './wish/pools/course.json';
F-4. Правка старого теста — только строка import, утверждения не меняй:
     modules/wish/src/wish/uc/create-course-wish.uc.test.ts:34
     `import coursePools from '../../../../../domain/src/wish/wish/pools/course.json';`
     → `import { coursePools } from '@u7-scl/domain/wish/testing';`
F-5. `bun install` в корне; затем ./node_modules/.bin/biome check --write <файлы F-1…F-4>.
F-6. readlink node_modules/@u7-scl/domain → ../../platform/domain; readlink node_modules/@u7-scl/kernel → ../../platform/kernel.

Не трогай: scripts/domain-check.ts и его тест, biome.json, lint-fixtures/, dmg-core.json, tsconfig.json,
conductor/, data/, node_modules/ (кроме bun install). Не коммить. Утверждения тестов не меняй.
Не ослабляй типы (as unknown as, any) ради компиляции. Нужно менять контракт или тест кажется
неверным — не правь, опиши в эскалации.

Готово:
- bun run lint — 0 ошибок; bun run tslint — 0 ошибок; bun run gen:e2e — зелёный;
- bun test — красные допустимы только в scripts/domain-check.test.ts и в scripts/arch-check.test.ts
  («репозиторий — без нарушений домена и долга») — их чинит следующий шаг; любой другой красный — опиши, не чини;
- rg -n "@u7-scl/domain/shared|domain/src/wish/wish/pools" -g '*.ts' -g '!node_modules' . → только scripts/domain-check.test.ts.
Отчёт: файлы; отклонения с причиной; итог каждой команды (pass/fail); эскалации.
```

Проверка после flash (оркестратор):
- `git diff --name-only` ⊆ файлы Скрипта 1, файлы F-1…F-4 и `bun.lock`;
- `git diff -U0 -- modules platform runners | grep -E '^[-+][^-+]' | grep -vE '^[-+]\s*(import|export|//|\*|/\*\*|"@u7-scl/kernel")'` → пусто (кроме строк `package.json`);
- `jq -r '.dependencies["@u7-scl/kernel"]' platform/{domain,app}/package.json runners/u7-bot/package.json` → `workspace:*` ×3.

### Шаг 3 — автор (Opus), суждение

- **О-1. `scripts/domain-check.ts`, TDD.**
  - Red: переписать тест `domain-check.test.ts:138` в «kernel — любому модулю домена, без dependsOn»: файл `platform/domain/src/user/user/a.ts`, текст `import { TimeZoneVo } from '@u7-scl/kernel';` → `[]`. Сейчас красный (ARC-06).
  - Green:
    - `const KERNEL = '@u7-scl/kernel'`, ветка `else if (spec === KERNEL) { /* ARC-02: kernel под доменом (D-106) */ }` перед `spec.startsWith('@u7-scl/')` (`:120`);
    - `ownerOf` (`:166-175`): домен — по префиксу `DOMAIN_SRC`, `modules/<m>` как прежде;
    - снять `SHARED` (`:26-30`, `:76`, `:193`, `:210-217`) вместе с JSDoc о `shared`.
  - Удалить 4 теста — таблица «Судьба тестов». CODE-04: комментарии только о причине.
- **О-2. ARC-02 для `kernel` в `biome.json`**, red → green:
  - red: фикстура `lint-fixtures/platform/kernel/src/arc-02.ts.txt` (`// expect: ARC-02 error`, `import { UserModuleDef } from '@u7-scl/domain/user/contract';`) — красная;
  - green: override перед блоком `ui/*/src/**` (`biome.json:177`) — `includes: ["platform/kernel/**", "!**/*.test.ts"]`, `noRestrictedImports` `error`, `group: ["**", "!dmg-core", "!valibot", "!.", "!./**"]`, `message: "ARC-02: kernel импортирует только корень dmg-core и valibot; домен и реализации не видит (D-106)"`;
  - `"platform/kernel/**"` — в `includes` плагинов `dom-14-no-clock` (`:662`), `code-02-class-members` (`:667`), `dom-12-no-iso-dates` (`:689`). На копии `LocalZone` и `TimeZoneVo` чисты.
- **О-3. C-DEBT-45** (`conductor/debt/code.md:29`): Признак `` `ФР-6` `` → `` `ФР-6(?![а-яё])` `` (у маркера в Месте всегда следует `)` или `,`).
- **О-4. D-OS-2, D-OS-3** — тексты ниже; в D-90 (`decisions.md:61`) — пометка «*Место уточнено D-OS-3: `TimeZoneVo` и `LocalZone` — `@u7-scl/kernel` (`platform/kernel`).*».
- **О-5. Документы Т-4.** Затем `bun run check`, `graph-diff` против Ф0, тест капсулы.

## Было → станет

**Пакет `kernel`**

| Было | Станет |
|---|---|
| `domain/src/shared/{index,time-zone,time-zone.test}.ts` (`@u7-scl/domain/shared`) | `platform/kernel/src/{index,time-zone,time-zone.test}.ts` |
| `platform/app/src/zone/{local-zone,local-zone.test}.ts`, вход `platform/app/src/zone/index.ts` → `@u7-scl/app` (`index.ts:18`) | `platform/kernel/src/{local-zone,local-zone.test}.ts`; `zone/index.ts` удалён |
| — | `platform/kernel/package.json`: `name` `@u7-scl/kernel`, `version` `0.1.0`, `module` `src/index.ts`, `type` `module`, `private`, `scripts` — как у домена; `dependencies` `{"dmg-core": "git+ssh://git@github.com/recode-ak/dmg-core.git#v0.6.4", "valibot": "^1.0.0"}`; `exports` `{".": "./src/index.ts"}` |
| — | `platform/kernel/tsconfig.json`: `{"extends": "../../tsconfig.json", "compilerOptions": {}}` |
| `index.ts`: `export { TimeZoneVo } from './time-zone';` | `export { LocalZone } from './local-zone';` + `export { TimeZoneVo } from './time-zone';` |

Кто импортирует сейчас — `rg -c "@u7-scl/domain/shared" -g '!node_modules' -g '!conductor/**' .` и `rg -c "import (type )?\{ LocalZone \} from '@u7-scl/app'" -g '*.ts' -g '!node_modules' .`:

| Файл:строка | Импортов | Станет |
|---|---|---|
| `domain/src/user/user/user.state.ts:1` | 1 | `@u7-scl/kernel` |
| `platform/app/src/school/school.ts:1` | 1 (type) | `@u7-scl/kernel` |
| `platform/app/src/zone/local-zone.ts:1` | 1 | `./time-zone` |
| `runners/u7-bot/src/ui/bot/school/school-reviews.view.ts:1`, `core/u7-bot-ui-story.ts:1`, `controllers/peer-review/stories/review-render.ts:1` (type), `review-render.test.ts:2` | по 1 (`LocalZone` из `@u7-scl/app`) | `@u7-scl/kernel` |
| `scripts/ui-code-scanner.ts:28` (белый список) | 1 | `'@u7-scl/kernel'` |
| `scripts/ui-code-scanner.test.ts:57` / `:91` (строки-фикстуры) | 1 / 1 | `@u7-scl/kernel` / `import { U7App } from '@u7-scl/app'` (смысл «канал видит сборку» сохранён) |
| `scripts/domain-check.test.ts:142,351` | 2 | О-1 (переписать / удалить) |
| `biome.json:195,227,596,597` | 4 | Скрипт 1 |
| `lint-fixtures/platform/app/src/arc-07-entry.ts.txt:3` | 1 | `@u7-scl/kernel` |

**Конфиги и проверки**

| Файл:строка | Было | Станет |
|---|---|---|
| `package.json:57` | `"domain",` в `workspaces` | удалено (`platform/*` покрывает `platform/{domain,kernel}`) |
| `tsconfig.json:27-29` | 3 `paths` `@u7-scl/domain*` | удалены (остальные `paths` — Ф3) |
| `domain/tsconfig.json:2` | `"extends": "../tsconfig.json"` | `"../../tsconfig.json"` |
| `domain/package.json` `dependencies` | `dmg-core`, `valibot` | `+ "@u7-scl/kernel": "workspace:*"` |
| `platform/app/package.json`, `runners/u7-bot/package.json` | — | `+ "@u7-scl/kernel": "workspace:*"` |
| `platform/app/src/index.ts:18` | `export { LocalZone } from './zone';` | удалено |
| `dmg-core.json:16,19` | `gen.domain` `domain/src/{m}`, `gen.appDef` `domain/src/open-school.app.ts` | `platform/domain/src/…` (ключи 0.6.4; `gen.kernel` — с 0.7.0, Ф4) |
| `bun.lock:38,273` | `"domain"`, `workspace:domain` | `bun install`: `platform/domain`, `+platform/kernel` |
| `biome.json:141,247-249,662,667,689,726,733-737,747-752` | `domain/**…` | `platform/domain/**…` |
| `biome.json:678,697,714,770` | `domain/**` / `domain/src/**` рядом с `platform/*/src/**` / `platform/**` | строка удалена (дубль) |
| `biome.json:150-159,260-269` (ARC-02 домена) | без `kernel` | `+ "!@u7-scl/kernel"`, в сообщении `@u7-scl/kernel` |
| `biome.json:195,227` (D-OS-1) | `"!@u7-scl/domain/shared"` | `"!@u7-scl/kernel"` |
| `biome.json:595-599` (ARC-07) | исключение `shared`, `shared/**`; «общий домен — shared» | исключения сняты |
| `biome.json` новый override и плагины | — | О-2 |
| `scripts/arch-check.ts:49` / `:154` | `'domain/src/**/*.ts'` / `${root}/domain/src` | удалено / `${root}/platform/domain/src` |
| `scripts/domain-check.ts:21` | `DOMAIN_SRC = 'domain/src/'` | `'platform/domain/src/'` |
| `scripts/domain-check.ts:26-30,76,193,210-217` | `SHARED` | снят (О-1) |
| `scripts/domain-check.ts:120` | `@u7-scl/*` → ARC-06 | `+ ветка KERNEL` (О-1) |
| `scripts/domain-check.ts:166-175` | `parts[0] === 'domain'` | по `DOMAIN_SRC` (О-1) |
| `scripts/domain-arch.ts` | — | не меняется |
| `scripts/domain-arch.test.ts:11,13` | `domain/src` | `platform/domain/src` |
| `scripts/agent-gate.test.ts:317,318,322,328` | `domain/src/…` (примеры; `DATA_FILE_RE` от пути не зависит, `agent-gate.ts:236`) | `platform/domain/src/…` |
| `lint-fixtures/domain/src/m/*` (25) | — | `lint-fixtures/platform/domain/src/m/*` (`git mv`) |
| `lint-fixtures/platform/kernel/src/arc-02.ts.txt` | — | новая (О-2) |
| `modules/wish/src/wish/uc/create-course-wish.uc.test.ts:34` | `../../../../../domain/src/wish/wish/pools/course.json` | `{ coursePools } from '@u7-scl/domain/wish/testing'` |
| `domain/src/wish/testing.ts` | `WishAr`, `WishState`, `WishStatus` | `+ coursePools` |
| `modules/course/src/{module,lesson,step,course}/uc/*.uc.test.ts` (комментарии), `questionnaire-engine.test.ts:237` | `domain/src/…` | `platform/domain/src/…` |
| `conductor/debt/code.md:44,46,68,70` | `domain/src/…` (C-DEBT-50, C-DEBT-55) | `platform/domain/src/…` |
| `conductor/debt/code.md:29` | Признак `ФР-6` | `ФР-6(?![а-яё])` (О-3) |
| `conductor/debt/tests.md:16,22` | `domain/src/…`, `platform/app/src/zone/local-zone.test.ts` | `platform/domain/src/…`, `platform/kernel/src/local-zone.test.ts` |
| `conductor/debt/product.md:16` | `domain/src/stream/…` | `platform/domain/src/…` |
| `bunfig`, `preload` | у домена и `kernel` нет; корневой `bunfig.toml` — для всех | без изменений (Ф3) |

## Сохраняемое поведение

- Бот, данные, граф, капсула — без изменений. `TimeZoneVo` — тот же объект схемы в `UserState.timeZone` (`user.state.ts:58`) и `School.timeZone`; чтение `users.json` не меняется. В идентификаторах узлов графа путей нет (`graph-0.json.gz`: 0 вхождений `domain/src`).
- `time-zone.test.ts`, `local-zone.test.ts` и все тесты домена переезжают R100 без правок.
- Тексты lint ARC-02 и ARC-07 меняются; фикстуры сверяют только префикс ID (`scripts/lint-rules.test.ts:76`).
- `domain/src/index.test.ts` сверяет, что `import('@u7-scl/domain')` и `./open-school.app` — один объект: без `bun install` (старая ссылка → `../../domain`) упадёт.
- Тесты состава: `scripts/arch-check.test.ts:41` (`assemblyPackages`) — в Ф1 не меняется; `:62` (`runDomainCheck` = `[]`) — интеграционная проверка фазы; `lint-rules.test.ts` — имена 25 тестов меняются с путями фикстур, число — нет; `open-school.app.test.ts` — без изменений.

**Судьба тестов (TST-08)**

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `domain-check.test.ts:138` «общий домен shared — любому модулю…» | переписать | общий VO доступен любому модулю → теперь `@u7-scl/kernel` (ветка `KERNEL`) |
| `:148` «общий домен shared сам модули не импортирует — ARC-04» | удалить | «общее не видит модулей» → `kernel` вне домена; запрет — lint ARC-02 (`lint-fixtures/platform/kernel/src/arc-02.ts.txt`) |
| `:293` «shared — не модуль, ModuleDef не нужен» | удалить | исключение ARC-05 отменено; каталог без ModuleDef — тест «каталог без ModuleDef — ARC-05» (`:287`) |
| `:339` «общий код домена (shared) — тоже только contract» | удалить | та же ветка, что «модуль на Def снаружи — только через contract» (`:320`) |
| `:347` «общий домен shared снаружи — напрямую» | удалить | отменённое поведение: `@u7-scl/domain/shared` нет, `@u7-scl/kernel` вне `DOMAIN_PKG` |
| `lint-rules`: `platform/kernel/src/arc-02.ts` | новый | фикстура на новый корень (ФР-10) |
| прочие `scripts/*.test.ts` выше | только пути и строки | — |

Итог: 3728 − 4 + 1 = **3725**.

## Внешние зависимости

- `dmg-core` 0.6.4: `GenLayout` (ключи `domain`, `app`, `domainImport`, `appDef`), `ArchChecker` (`FileChecker` разрешает импорты через `Bun.resolveSync`), `DebtChecker` (ARC-12).
- Новых `dependsOn` и межмодульных вызовов нет; чужие контракты не меняются. Новый внешний вход — только `@u7-scl/domain/wish/testing` (+`coursePools`, TST-07: тестам).
- `bun install` — git-зависимости `dmg-core#v0.6.4` и `dmg-ui#v0.5.1` из кэша; ошибка сети — эскалация, не обход.

## Решённые вопросы

Стратегических нет. Тактические решены оркестратором по рекомендации `dmg-tech-lead`:

- **Т-1. Номер решения о `kernel`** → **D-OS-3** (`numbering.md` §1: максимум + 1; префикс `D-OS` — u7-school, `numbering.md:24`). Резерв плана сдвигается: старый UI (Ф3) — D-OS-5. *Переиграть:* переименовать номер в `decisions.md` и плане до Ф6.
- **Т-2. C-DEBT-45** → сужается Признак (`ФР-6(?![а-яё])`), а не Корень: охват `platform/app` (будущей сборки) сохраняется.
- **Т-3. Плагины на `kernel`** → DOM-14, DOM-12, CODE-02 подключаются (D-106: `kernel` чист, как домен); ARC-09, DOM-17, API-05 он получает через `platform/*/src/**` и `platform/**`.
- **Т-4. Документы в Ф1** — только описывающие изменённые проверки или читаемые агентами Ф2–Ф5:
  - `conductor/architecture/rules.md:22` (ARC-02: + `@u7-scl/kernel` — `platform/kernel`) и `:28` (D-OS-1: `shared` → `@u7-scl/kernel`);
  - `conductor/debt/README.md:46,57` (снять `` `domain/src` ``: покрыто `platform/*/src`) и `:107` (`platform/domain/src/…`);
  - `conductor/architecture/index.md:14`;
  - `.agents-core/common.md:25` (`platform/domain/src/wish`) + `bun run agents:sync`;
  - `.pi/skills/architecture/SKILL.md:22`.

  Остальное (`naming.md`, `agents.md`, `README.md`, `modules/dossier/README.md`, roadmap) — Ф6.
- **Т-5. Форма `coursePools`** → реэкспорт JSON как есть: тест меняется только строкой `import`.
- **Т-6. Число тестов** → 3725; критерий плана поправлен.

## Тексты решений (в `decisions.md`, после D-OS-1)

**D-OS-2. Форма проекта — `monorepo`: каталог оси — пакет `workspaces`; имена пакетов — по осям `dmg-core`.** Опирается на D-106, D-108 пакета `dmg-core` и раскладку фронта `dmg-ui` 0.6.0; уточняет D-OS-1 (имя `@u7-scl/ui` остаётся за описанием фронта).
- Каждый каталог оси — пакет со своим `src/` и `package.json`. Платформа приложения: `platform/kernel` (`@u7-scl/kernel`), `platform/domain` (`@u7-scl/domain`), `platform/ui` (`@u7-scl/ui`). Реализации: `backend/<m>` (`@u7-scl/be-<m>`), `frontend/school/logic` (`@u7-scl/fe-school`), `frontend/school/chat` (`@u7-scl/fe-school-chat`). Раннеры: `runners/assembly` (`@u7-scl/assembly`), `runners/u7-bot` (`@u7-scl/bot`).
- `backend/app` (`@u7-scl/be-app`), `frontend/app` (`@u7-scl/fe-app`), `frontend/chat-kit` (`@u7-scl/chat-kit`) — только когда найдётся общее; имя модуля `app` зарезервировано.
- Каждый импорт другого пакета объявлен в `package.json` единицы (ARC-14). Между единицами — только имя пакета и вход из `exports` (ARC-15): псевдонимов `paths` во внутренности пакетов и относительных путей за границу пакета нет.
- Scope `@u7-scl` прежний; `authoring/*` — инструменты авторов вне осей. Проверяет `arch:check` (ARC-14…16, с `dmg-core` 0.8.0). Переезд — по фазам трека `u7-layout`.
- *Сценарии:* GR-01 — пакет `be-<m>` уходит в сервис с объявленными зависимостями и не тянет соседей относительным путём. GR-02 — граф и контракты строятся из `platform/*` без реализаций. GR-UI-01 — пара «модуль × канал» (`fe-school-chat`) — свой пакет со своими зависимостями. GR-UI-02 — оболочка канала в раннере, представления — в пакетах модулей.
- *Цена:* пакетов больше (`kernel`, 7 `be-*`, `assembly`, 2 пакета фронта школы); каждый новый импорт — строка `package.json` и `bun install`; правка экрана трогает 2–3 пакета; при первом выносе пакеты `platform/*` публикуются в приватный реестр (git-зависимость Bun берёт репозиторий целиком).
- *Отвергнуто:* форма `single` — ARC-14 и ARC-15 молчат, единица выноса не видна, а `workspaces` уже есть. Прежние имена `@u7-scl/<m>` для реализаций — `be-` закреплено пакетом (`naming.md` §1 `dmg-core`), а `<m>` — имя модуля домена. Канал `telegram` у фронт-модуля — представления школы сделаны на `chat-ui`, перекрытий Telegram нет (spec, «Отступления»). Псевдонимы `paths` — после выноса ведут в никуда.
- *Переиграть:* имена — дёшево до выкатки (замена импортов скриптом); форма — дорого.

orchestrator (spec трека `u7-layout`, Р-2, Р-3), 2026-11-25.

**D-OS-3. `kernel` приложения — `TimeZoneVo` и `LocalZone`; логгер и часы — в сборке, markdown, строки и ошибки — в раннере.** Уточняет D-90 (место VO и сервиса зоны) и D-OS-1 (белый список набора UI: `@u7-scl/domain/shared` → `@u7-scl/kernel`).
- `platform/kernel` (`@u7-scl/kernel`) — фундамент под доменом (D-106): `TimeZoneVo` (бывший `domain/src/shared`) и `LocalZone` (бывший `platform/app/src/zone`, чистый, через `Intl`). Один вход `src/index.ts`, зависимости — корень `dmg-core` и `valibot`.
- Домен, сборка, раннеры и фронт берут их из `@u7-scl/kernel`. `kernel` не видит домен и реализации: ARC-02; до `dmg-core` 0.8.0 — lint (override `platform/kernel/**`, фикстура `lint-fixtures/platform/kernel`); чистота — DOM-14, DOM-12, ARC-09.
- Каталога `shared` в домене нет: каталог домена без `ModuleDef` — ARC-05 (`checkDomainDirs`; с 0.8.0 — ARC-13).
- Не в `kernel`: логгер и часы (`appClock`) — ввод-вывод и выбор технологии → сборка; markdown, строки, ошибки `@u7-scl/core/shared` нужны только раннеру → `runners/u7-bot`; данные школы → сборка (Р-6 трека); субъект-Ar (`UserAr`) — в контракте `user` (D-106).
- Новое в `kernel` — только чистое и нужное хотя бы двум осям.
- *Сценарии:* GR-02 — реализация на другом языке берёт VO зоны из платформы приложения, а не из сборки. GR-01 — вынесенный `user` (`UserState.timeZone`) уносит `TimeZoneVo` зависимостью от `kernel`, без сборки. GR-UI-01 — представления фронт-модуля (`school-reviews.view.ts`, канал `chat`) показывают время через `LocalZone` без сборки: канал видит `kernel` (`naming.md` `dmg-ui`, раскладка фронта).
- *Цена:* ещё один пакет и строка зависимости у каждого потребителя (домен, сборка, раннер, позже фронт). Сервис `LocalZone` лежит рядом с VO, и граница «только чистое» держится линтером, а не каталогом.
- *Отвергнуто:* `domain/src/shared` на месте — каталог без модуля (ARC-13 0.8.0) и второе общее место рядом с `kernel`. `LocalZone` в сборке (как в D-90) — тогда фронту и каналу пришлось бы видеть сборку (UI-28, ARC-08). Логгер и часы в `kernel` — ввод-вывод в платформе приложения (ARC-03). Весь `@u7-scl/core/shared` в `kernel` — домен и фронт им не пользуются, а вынесенный модуль тянул бы markdown раннера.
- *Переиграть:* перенос файла и строка `exports` — дёшево.

orchestrator (plan, «Решено без вопроса» п. 3), 2026-11-25, трек `u7-layout`.

Реестр сценариев: GR-01 и GR-02 — `concepts/layers.md` `dmg-core` ≥ 0.7.0 (у потребителя — с Ф4; сейчас `~/dev/tools/dmg/dmg-core/docs/concepts/layers.md:70-71`); GR-UI-01…07 — `docs/concepts/frontend-layers.md:70-76` `dmg-ui` 0.6.0.

## Правила (ID `rules.md`)

`dmg-core` 0.6.4: ARC-02, ARC-03 (`kernel` и домен), ARC-04, ARC-05 (`checkDomainDirs`, `checkContractImports`), ARC-06, ARC-07 (белый список корня сборки), ARC-09, DOM-12, DOM-14, CODE-02 (плагины на `kernel`), ARC-12 (реестры долга), TST-07 (вход `testing`), TST-08, CODE-04.

Ориентиры 0.8.0: ARC-13 («каталог без модуля»; в 0.6.4 ARC-13 означает другое), ARC-14, ARC-15 (`create-course-wish.uc.test.ts:34`).

Проект: D-OS-1 (белый список набора UI), D-90, D-53, `conductor/architecture/rules.md` (строки ARC-02 и D-OS-1).

## Риски

- **Линтер молча теряет правила**: глоб `domain/**` не совпадёт с новыми путями без ошибки. Держат 25 фикстур в `lint-fixtures/platform/domain/src/m`, фикстура `kernel` и `test "$(grep -c '"domain/' biome.json)" = 0` в скрипте.
- **ARC-12**: устаревшие глобы Мест и `ФР-6` в `platform/domain` (расхождение 4); ловят `arch-check.test.ts:62` и `arch:check`.
- **Ссылки `node_modules/@u7-scl/*`**: без `bun install` `tsc` и тесты разрешают домен по старой ссылке. `bun.lock` коммитится; на сервере (Ф8) — `--frozen-lockfile`.
- **Порядок импортов**: после переименования `organizeImports` красный — закрыто `biome check --write` в конце Скрипта 1.
- **Пустые каталоги** `domain/src/shared`, `platform/app/src/zone` — `rmdir` в Скрипте 0, иначе ARC-05.
- **Дубли `SOURCE_GLOBS`** — строка `arch-check.ts:49` удаляется.
- **`gen:e2e`** создаёт `platform/domain/src/genprobe`, уборка по `GenLayout`; до переноса — `test ! -e domain/src/genprobe`.
- **Комментарии в тестах `modules/course/*`** уже ссылались на несуществующий `domain/src/module/…`: путь меняется, неточность остаётся (вне границ, Ф6).

## Документы

Срез не правит `dmg-core`: `docs:impact` не нужен. Проектные — по Т-4; остальное — таблица путей Ф6. Решения — D-OS-2, D-OS-3 и пометка в D-90.

## Критерии приёмки

1. `bun run check` зелёный; `bun test` — **3725 pass, 0 fail** (3728 − 4 TST-08 + 1 фикстура; список — «Судьба тестов», строкой в `summary.md`).
2. Коммит переноса: `git show -M --name-status <sha> | grep -E '^[A-Z]' | grep -v '^R100'` → только `D platform/app/src/zone/index.ts`; `R100` — 334.
3. `test ! -e domain && test ! -e platform/app/src/zone && test ! -e platform/domain/src/shared`; `ls platform/kernel/src` → `index.ts local-zone.test.ts local-zone.ts time-zone.test.ts time-zone.ts`.
4. `rg -nP "(?<!platform/)domain/src|@u7-scl/domain/shared|app/src/zone" -g '!node_modules' -g '!conductor/{archive,research,tracks}/**' -g '!*.md' .` → пусто; то же по `conductor/debt/{code,tests,product}.md` (без `@u7-scl/…`) → пусто.
5. `rg -n '"domain",|\./domain/|"domain/' package.json tsconfig.json dmg-core.json biome.json platform/domain/tsconfig.json` → пусто; `readlink node_modules/@u7-scl/{domain,kernel}` → `../../platform/{domain,kernel}`.
6. Импорты `kernel`: `rg -n "from '" platform/kernel/src -g '!*.test.ts' | rg -v "from '(dmg-core|valibot|\./[a-z-]+)'"` → пусто; в `lint-rules` есть `platform/kernel/src/arc-02.ts: ARC-02` и 25 тестов `platform/domain/src/m/*`.
7. `bun run arch:check` — 0 нарушений (`open-school`, `domain`, долг); `bun run gen:e2e` — зелёный.
8. `graph-diff` против Ф0 — 0 (команда — «Рамка» плана); `bun test runners/u7-bot/tests/data-capsule.test.ts` — зелёный.
9. D-OS-2 и D-OS-3 в `decisions.md` с полями «Сценарии» (GR-01, GR-02, GR-UI-01, GR-UI-02) и «Цена»; в D-90 — пометка об уточнении.
10. После шага flash `git diff --numstat` не показывает удалённых проверок: удаления в `*.test.ts` — только строки импорта, путей и 4 теста из таблицы TST-08.

---

## Отчёты

**Скрипты оркестратора.** Скрипт 0 → `864dfcd` (334 R100 + `D platform/app/src/zone/index.ts`). Скрипт 1 — 31 файл, `biome check .` чист.

**flash (F-1…F-6), `--label F1-kernel`.** Готово, 1 круг, 19 ходов, $0,02 (кэш 95 %). Отклонения: `biome --write` поставил `coursePools` первой строкой `wish/testing.ts` (сортировка реэкспортов); проверочный `rg` дал третье попадание — комментарий с `platform/domain/src/wish/wish/pools` (критерий 4 его не ловит). `bun test`: 3726 pass, 2 ожидаемых fail (О-1, О-3). Проверки оркестратора после шага — чистые.

**Автор (Opus), О-1 и О-2.** Red: переписанный тест `kernel` — ARC-06; фикстура `kernel` — Received `undefined`. Green: ветка `KERNEL`, `ownerOf` по `DOMAIN_SRC`, `SHARED` снят, 4 теста удалены; override ARC-02 `platform/kernel/**`, плагины DOM-14, CODE-02, DOM-12. `bun test` — 3725 pass. О-3…О-5 (долг, D-OS, документы) — оркестратор. Коммиты `412402b`, `156d23e`.

**Ревью (`dmg-reviewer`, Opus).** error — 0, warn — 0, info — 8; дублей вне границ нет. Все пункты чек-листа «путь ↔ таблица» выполнены, перенос — чистый R100, проверки `domain-check` не ослаблены (после снятия `SHARED` — строже), `leadingTicks` `DebtChecker` берёт Признак C-DEBT-45 без пояснения.

| ID | файл | суть | severity | решение |
|---|---|---|---|---|
| — (D-109) | `decisions.md` D-OS-2, D-OS-3 | нет поля *Почему* | info | добавлено |
| — | `decisions.md` D-OS-1 | нет пометки «уточнено D-OS-3» | info | добавлена |
| — | `decisions.md` D-OS-3 | в «чистоте» пропущен CODE-02 | info | добавлен |
| CODE-04 | `platform/domain/src/wish/testing.ts:1-5` | шапка без `coursePools` | info | исправлено (Sonnet) |
| CODE-04 | `scripts/domain-check.ts:26,118` | неточный комментарий, D-106 дважды | info | исправлено (Sonnet) |
| ARC-06 | `scripts/domain-check.ts:117-123` | подпуть `kernel` — текст о прикладном слое | info | своё сообщение, тест (red проверен оркестратором) |
| — | `rules.md:27` (ARC-09) | «lint на `domain`» | info | исправлено |
| — | `debt/README.md:46,107` | нет `ui` в «Проверяемом коде»; Б-18 — старый путь | info | исправлено |

Вне границ, поднято из Ф6 (читают агенты Ф2–Ф5 при `bun run gen`): `index.md:26`, `naming.md:13,16,41`, `agents.md:82` — исправлено.
