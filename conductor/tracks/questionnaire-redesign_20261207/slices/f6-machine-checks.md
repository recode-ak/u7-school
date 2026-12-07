# Бриф среза: questionnaire / Ф6 «Машинные проверки» (ФР-7, критерий 8)

> Черновик — `dmg-tech-lead` (Sonnet, 2026-12-07; 77 тыс. токенов, 12 вызовов, 2 мин); приёмка — оркестратор (Opus). Режим фазы — «Стандарт» (правило без образца в пакете). Рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`, ветка `questionnaire-redesign`, база — `e652a78` (конец Ф5). [Spec](../spec.md), [план](../plan.md), [бриф Ф5](./f5-legacy-removal.md). Образец по форме — `MentorRoleScanner` (D-OS-12), `UiAppTestScanner` (TST-09); подключение — `runProjectChecks` (`scripts/arch-check.ts`).

**Приёмка оркестратора:** решения 1–9 приняты. Поправка: ID выдан сразу — **D-OS-14** (свободен в ветке и в `main`), запись в `decisions.md` и `rules.md` — коммитом брифа (DOC-07); код пишет `D-OS-14`, а не «D-OS-новый». Ложное срабатывание на закомментированный импорт допустимо (решение 5). Red — `dmg-test-designer` (Sonnet), реализация — `general-purpose` (Sonnet; скрипты проекта — не код модулей, как Ф6 меню), ревью — `dmg-reviewer` (Opus).

## Расхождения spec/плана с кодом

1. **Тесты раннера не входят в `input.code`.** `DEBT_LAYOUT.code` (`scripts/arch-check.ts:27-34`) берёт `{platform,backend,authoring,runners}/*/src/**` и `scripts/**` без `*.test.ts`; `runners/*/tests/**` не попадает, а мир `bot-world.ts` и e2e лежат там (вернуть `bridge-world` проще всего в `tests/`). Правило читает `tests/` отдельным glob (решение 3).
2. **В spec и плане нет списка «старого UI».** Состав — из «Было → станет» брифа Ф5 (решение 4).
3. **`shared/markdown-validator.ts` остался** (отклонение Ф5: оракул `shared/markdown.test.ts`, хвост Ф7). В запретный состав не входит.
4. **ФР-5 и решение 9 брифа Ф5 согласованы:** `ui-code-scanner` остаётся с D-OS-7, Ф6 добавляет запрет снятых путей поверх.

## Границы

Пишется: `scripts/` — новый сканер и тест, `import-targets.ts` (вынос), `ui-code-scanner.ts` (только переход на вынесенное), `arch-check.ts`, `arch-check.test.ts`. Документы — оркестратор.

Не трогать: `data/`, код раннера, `ui-code-scanner` в части D-OS-7 (изоляция канала, текстовые запреты), `DebtChecker`, `DEBT_LAYOUT`.

## Решения брифа

1. **Новое правило D-OS-14, а не расширение D-OS-7.** D-OS-7 ограничивает канал `runners/<r>/src/ui/` (и текст фронта); новое защищает весь раннер и `scripts/` от возврата снятого — другая зона и причина. Канал, тянущийся к `legacy-ui`, ловит и D-OS-7 (выход за каталог) — двойной отчёт на строке допустим. Общее выносится в `ImportTargets` (`scripts/import-targets.ts`): `importsOf(text)` и `target(filePath, spec)` — разрешение относительного спецификатора и пакета раннера (`<имя>/…` → `runners/<r>/…`); сейчас это `ui-code-scanner.ts:9-18` и приватные `packageTarget`/`resolve`. Перенос страхует `ui-code-scanner.test.ts`.
2. **Не `LineScanner`:** признак зависит от разрешённого пути. Класс — `LegacyUiImportScanner` (`scripts/legacy-ui-import-scanner.ts`), метод `check(files)`, вывод как у соседей.
3. **Зона:** все `input.code` (`runners/*/src`, `scripts/*.ts`, `platform`, `backend`, `frontend`, `authoring`) плюс `runners/*/tests/**/*.ts` — их читает `arch-check.ts` отдельным `Glob` по образцу `runnerPackages()`, без правки `DEBT_LAYOUT`. `*.test.ts` внутри `src` сканируются; `scripts/**/*.test.ts` не входят (`exclude`), их фикстуры — строки в памяти.
4. **Признак — цель импорта.** `importsOf` (`import`/`export … from`, динамический `import()`, `import 'x'`, многострочные). Цель: относительный спецификатор — от каталога файла (`posix`); `<имя пакета раннера>[/…]` → `runners/<r>/…`; прочие (npm, `dmg-*`, `@u7-scl/ui`) пропускаются. Цель под `runners/`; нарушение, если в нормализованном пути:
   - есть сегмент-каталог `legacy-ui`;
   - первый сегмент после `runners/<r>/src/` — `core`, `bridge` или `controllers` (`platform/core`, `authoring/*/src/core`, `dmg-core` — вне признака);
   - ядро имени любого сегмента (до первой точки), разбитое по `-`, содержит токен `bridge` (`bridge-world`, `x-bridge-controller`, `bridge.codes`; не `abridged`);
   - ядро имени файла — из `STALE_FILES`: `bot-transport`, `test-bot-transport`, `json-bot-session-repo`, `json-file-repo`, `short-id`, `legacy-bot-routes`, `create-ui-app`, `visitor-id`, `dispatch-uc`, `app-codes`, `waiting-input`.

   Имена классов (`U7BotUiApp`, `BotTransport`) не ищутся: их не получить без импорта файла из списка, а текстовый поиск ложно срабатывает на комментарии. Исключены намеренно: `markdown-validator`, `markdown`, `serialize-error`, `screen` — общие имена. Новые запреты — дописывать в `STALE_FILES`.
5. **Комментарии** не пропускаются: `importsOf` ловит только формы `from '…'`/`import '…'`; закомментированный импорт — ложное срабатывание в безопасную сторону.
6. **ID — D-OS-14** (выдан при приёмке, `decisions.md`, `rules.md`).
7. **Объект, не static-only:** `LegacyUiImportScanner` с конструктором `(runnerPackages)` по образцу `UiCodeScanner`; `BANNED_DIRS`, `STALE_FILES`, причина — константы файла (`.const.ts`, если файл > 100 строк).
8. **Строка нарушения** — как `ui-code-scanner.ts`: `<файл>:<строка>: import '<спецификатор>' — D-OS-14: <почему>`; почему — «снятый путь старого UI (legacy-ui, bridge, core, controllers, транспорт и сессии старого механизма) в раннер не возвращается; экраны и беседа — dmg-ui, `src/ui`».
9. **Прогон по дереву (`git grep`):** импортов под признак нет. Совпадения слов вне импортов — не срабатывают: `scripts/ui-app-test-scanner.test.ts:64` (строка-фикстура вне зоны), `runners/assembly/tests/u7-app.test.ts:266` (`visitorId` в данных), `runners/u7-bot/tests/fixtures/data-capsule/**` (JSON, Markdown), `runners/u7-bot/README.md`, `CHANGELOG.md`, `conductor/**`, `docs/**`, `authoring/w3school/output/**`, `shared/markdown.ts:223` (комментарий). Живые импорты из `scripts/` в раннер — `distribute-lesson.ts:64` (`shared/markdown.ts`), `open-school.graph.ts:3`, `bot-only-commands.ts:7-8` (`src/ui/*`) — чисто.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `scripts/import-targets.ts` | нет | `ImportTargets`: `importsOf`, `target` |
| `scripts/ui-code-scanner.ts` | свои `importsOf`, `packageTarget`, `resolve` | использует `ImportTargets`; поведение D-OS-7 прежнее |
| `scripts/legacy-ui-import-scanner.ts` (+ `.test.ts`) | нет | `LegacyUiImportScanner` |
| `scripts/arch-check.ts` | 3 правила проекта | + `LegacyUiImportScanner(...).check([...input.code, ...runnerTests])`; чтение `runners/*/tests/**/*.ts`; шапка и docstring `runProjectChecks` — с D-OS-14 |
| `scripts/arch-check.test.ts` | имя теста перечисляет долг, UI, MENTOR, TST-09 | + правило D-OS-14 |

## Сохраняемое поведение

- Чистое дерево: `runProjectChecks()` → `[]` (`arch-check.test.ts`).
- D-OS-7, D-OS-12, TST-09: `ui-code-scanner.test.ts`, `mentor-role-scanner.test.ts`, `ui-app-test-scanner.test.ts` зелёные без правки смысла (допустима правка импортов при выносе).

## Судьба тестов

Удалений нет; новые тесты — только на новое поведение.

## Red-сценарии (`dmg-test-designer`)

Файлы в памяти, по образцу `mentor-role-scanner.test.ts`; комментарии без «П-N»/«Р-N»/«Ф-N» (CODE-04). Проверяется строка `путь:строка` и ID `D-OS-14`; формулировка «почему» не фиксируется.

Нарушения:
1. Относительный импорт из `runners/u7-bot/src/main.ts`: `./legacy-ui/bot/ui-app`, `./bridge/transition-bridge`, `./core/ui-app`.
2. По имени пакета раннера (`@u7-scl/bot/src/legacy-ui/bot/x`, `@u7-scl/bot/src/bridge/y`) — из `scripts/*.ts` и из `runners/u7-bot/tests/…` (имена пакетов — как `ui-code-scanner.test.ts`).
3. Динамический `await import('./bridge/x')`, `import './legacy-ui/y'`, реэкспорт `export * from './core/ui-app'` и `export { A } from '../bridge/b'`, многострочный `import {\n a,\n} from './infra/bot-transport';`.
4. Имена: `../helpers/bridge-world` из `tests/e2e`, `./json-bot-session-repo`, `./short-id`, `./create-ui-app`, `../infra/legacy-bot-routes`, `tests/helpers/test-bot-transport`, `./controllers/x` под `src/`.
5. Нарушение в `src/ui/…` — есть строка с D-OS-14 (в дополнение к D-OS-7).
6. Несколько нарушений в файле — строка на каждое; номер строки многострочного импорта — строка `from`.

Не нарушения:
7. `../runners/u7-bot/src/shared/markdown.ts` из `scripts/`, `./markdown-validator` в `shared/`, `../ui/update-dispatcher`, `dmg-ui`, `dmg-core/arch`, `@u7-scl/assembly`, `some-bridge` (npm), `@u7-scl/ui`.
8. Путь в строке или комментарии без импорта: `const note = '… legacy-ui …'`, `// see ./bridge/x`.
9. `../platform/core/x` из `scripts/`, `dmg-core` — чисто.
10. `abridged.ts` — чисто.
11. Чистое дерево — `runProjectChecks()` → `[]` (есть в `arch-check.test.ts`).

Подключение к `runProjectChecks` проверяется красным прогоном вручную (критерий 2).

## Правила (ID)

D-OS-14 (новое), D-OS-7 (не дублировать), D-OS-12 и TST-09 (образец), TST-05 (линтер не глушить), TST-08, CODE-04, DOC-07, ARC-12 (новых записей долга нет).

## Документы (оркестратор)

- `decisions.md` — D-OS-14; `rules.md` — строка D-OS-14 после D-OS-12 (коммит брифа).
- В Ф7: строки D-OS-7 и NM-01 в `rules.md` (упоминают `legacy-ui`, `bridge`), D-OS-5, ARC-01, README раннера (`markdown-validator`).

## Критерии приёмки

1. `bun run arch:check` на дереве — «нарушений — 0».
2. Внесённый вручную импорт `./legacy-ui/x` в `runners/u7-bot/src/main.ts` и `./bridge-world` в `runners/u7-bot/tests/helpers/*` → `bun run arch:check` выходит с кодом 1 и строкой `<файл>:<строка>: import '…' — D-OS-14: …`; откат — снова 0.
3. Red падали по существу до реализации и зелёные после; тесты D-OS-7, D-OS-12, TST-09, `arch-check.test.ts` зелёные.
4. `bun run check` зелёный; рост тестов — только новые тесты сканера.
5. Нет static-only классов, `-ignore`, «П-/Р-/Ф-N» в комментариях тестов; `data/` не тронут.

## Отчёты

**Red** — `dmg-test-designer`, Sonnet (42 тыс. токенов, 6 вызовов, 0.7 мин): `scripts/legacy-ui-import-scanner.test.ts`, 34 теста (`test.each` нарушений и чистых случаев), имя теста чистого дерева в `arch-check.test.ts` — с D-OS-14; падение — нет модуля `./legacy-ui-import-scanner`.

**Реализация** — `general-purpose`, Sonnet (63 тыс. токенов, 6 вызовов, 2 мин; кругов 0): `ImportTargets` (`importsOf`, `byName`, `target`; `byName` открыт — D-OS-7 различает выход по имени пакета), `LegacyUiImportScanner`, подключение в `runProjectChecks` с чтением кода раннера вне раскладки долга; `UiCodeScanner` на `ImportTargets` без правки его тестов. Ручной красный прогон (критерий 2): `import './legacy-ui/x'` в `src/main.ts` и `import './bridge-world'` в `tests/helpers/bot-world.ts` → `arch:check` код 1, 2 строки D-OS-14; откат — 0.

**Ревью** — `dmg-reviewer`, Opus (63 тыс. токенов, 12 вызовов, 2.5 мин): `error` нет; 4 warn, 7 info. Приняты и закрыты одним кругом (`general-purpose`, Sonnet, 52 тыс. токенов, 1.5 мин): импорт `…/index` мимо `STALE_FILES` (red → исправлено: имя каталога), зона расширена на `runners/*/scripts/**`, свободная `core` → приватный `nameCore`, docstring `runProjectChecks`, тесты −8 (дубль «из `src/ui`», кейсы содержимого `STALE_FILES`, голые спецификаторы одной ветки, неиспользуемый пакет). Оставлены осознанно (цена — в D-OS-14): `src/core` сборки, общие имена `waiting-input`/`visitor-id`, токен `bridge` только в kebab-case, двойной `byName` в `UiCodeScanner`. Итог — 26 тестов сканера, `check` 6191/0.
