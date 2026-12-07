# Бриф Ф6: `main-menu-dmg-ui_20261207` — машинные проверки C-DEBT-65 и TST-09

Режим — «Стандарт» (правило без образца, риск ложных срабатываний): бриф → red (`dmg-test-designer`) → автор (Sonnet) → гейт → ревью (Opus). Черновик: `dmg-tech-lead` (Sonnet), 2026-12-07; приёмка — Opus, раздел «Приёмка брифа» в конце (**решения приёмки сильнее текста выше**). Spec — ФР-9, критерий 7; plan — «Фаза 6». Номера строк — HEAD `6594a54`.

## Расхождения spec/plan с кодом

1. **C-DEBT-65 сейчас уже ловит `DebtChecker`:** запись открыта, у неё Место, Признак и Корень; ARC-12 требует, чтобы признак не встречался в Корне вне Места (`node_modules/dmg-core/src/arch/debt-checker.ts:143-148`). Защита исчезнет в Ф7 с закрытием записи (ФР-10) — постоянное правило нужно к закрытию. Порядок: Ф6 вводит правило, Ф7 закрывает запись.
2. **Признак записи узок:** `isMentor\(\)|hasRole\('MENTOR'\)` не ловит `hasRole("MENTOR")`, `.roles.includes('MENTOR')`, ссылку на метод без скобок.
3. **Корень записи (`!(*.test).ts`) неполон:** в `DEBT_LAYOUT.code` (`scripts/arch-check.ts:26-34`) лежат все `.ts`, включая `*.test.ts`, `*.test-kit.ts`, `*.fixture.ts`; сканер отсекает тестовые файлы сам, как `TEST_FILE` в `scripts/ui-code-scanner.ts`.
4. **В `*.ui-app.test.ts` нарушения TST-09 есть сейчас.** Единственный файл — `runners/u7-bot/src/ui/open-school-bot.ui-app.test.ts` (4 теста, таблица ниже); пересматривается целиком (TST-08).
5. **`core/ui-app.test.ts` и `create-ui-app.test.ts` под `*.ui-app.test.ts` не подпадают** (нет точки перед `ui-app`); `legacy-ui/**/ui-app.test.ts` — тоже. Корень TST-09 — ровно `*.ui-app.test.ts` (NM-01 `dmg-ui`: `<имя>.ui-app.ts`).
6. **`conductor/architecture/ui/bot-ui-story.md:30`** называет `actor.user.isMentor()` образцом проверки прав — противоречит правилу; правка документа — Ф7.

## Границы

- **Трогаем:** новые `scripts/mentor-role-scanner.ts` (+ `.test.ts`), `scripts/ui-app-test-scanner.ts` (+ `.test.ts`); `scripts/arch-check.ts` (подключение в `runProjectChecks`); `scripts/arch-check.test.ts` (сцена на подложенном нарушении, если отличается от тестов сканеров); `scripts/ui-code-scanner.ts` — только `export` константы `TEST_FILE`, поведение то же; `runners/u7-bot/src/ui/open-school-bot.ui-app.test.ts` — пересмотр целиком.
- **Оркестратор:** строки в `conductor/architecture/rules.md` (образец — D-OS-7) и решение `D-OS-12` в `conductor/architecture/decisions.md` (см. «Приёмка брифа»).
- **Не трогаем:** `dmg-core`, `dmg-ui`; модуль `user` и `UserAr.isMentor()`; реестры долга (C-DEBT-65 закрывает Ф7); `data/`.

## Решения брифа

**Р6-1. Два класса-сканера рядом с `ui-code-scanner.ts`, не расширение `UiCodeScanner`.** Зона `UiCodeScanner` — D-OS-7 (импорты и запреты текста канала); роль MENTOR и тесты `*.ui-app.test.ts` — другие правила с другими корнями. API — `check(files: readonly SourceFile[]): string[]`, как у `UiCodeScanner`. Имена — `MentorRoleScanner`, `UiAppTestScanner`. `TEST_FILE` (`/\.test(-kit)?\.ts$/`) экспортируется из `ui-code-scanner.ts` и берётся обоими; `MentorRoleScanner` добавляет `\.fixture\.ts`. Дубль регэкспа не заводится.

**Р6-2. Формат нарушения — как у `UiCodeScanner`:** `<файл>:<строка>: <что> — <ID>: <почему>`. Тест сканера фиксирует `path:line` и ID, не формулировку «почему».

**Р6-3. Построчный разбор, строки-комментарии пропускаются** (начинаются с `//`, `*`, `/*`) — для пояснений вроде «не `isMentor()`». Строки-литералы не разбираются; AST не нужен.

**Р6-4. Подключение:** в `runProjectChecks` — `new MentorRoleScanner().check(input.code)` и `new UiAppTestScanner().check(input.code)` рядом с `UiCodeScanner`.

### Правило «роль MENTOR записи» (C-DEBT-65)

- **Ловит построчно:** `\.isMentor\b` (вызов или ссылка); `.hasRole(` с литералом `MENTOR` в любых кавычках; `.roles.includes(` с литералом `MENTOR`.
- **Не ловит сознательно:** `isSchoolMentor()` — источник прав; `rolesInSchool.includes('MENTOR')` (не `.roles.`, и в `user`); `roles.push('MENTOR')` в `runners/assembly/src/school/school-roster.ts:27` — сборка субъекта из списка школы, не чтение роли записи.
- **Корень:** файлы `input.code` вне тестовых (`TEST_FILE`, `.fixture.ts`). **Исключение:** путь начинается с `platform/domain/src/user/`; `backend/user/src/` в исключение не входит (чтений там нет).

### Правило TST-09

- **Корень:** `**/*.ui-app.test.ts` из `input.code`; сейчас один файл.
- **Смысл:** `*.ui-app.ts` — чистое описание без логики; тест рядом, читающий Def как данные, проверяет состав или схему Def — ровно класс, который ревью `mentoring-dmg-ui` находило трижды (Ф2–Ф4: `screens.map`, `.stories`, `ids.screen(...)`, `Object.keys(…Def.entries)`, `toHaveLength(8)`, дерево корней; удалены в `f9c186d85`, `ee27405ca`).
- **Признак — чтение Def как данных** (набор — в «Приёмке брифа»), `Object.(keys|values|entries)(` над `…Def`, `ids.(screen|story|notification)(`. **Разрешено:** `…Def.at(…)` — адрес для сценария.
- **Остаётся ревью:** тавтология, тест фикстуры, тест фреймворка; TST-09 в `rules.md` пакета — `review`; машина закрывает только повторяющийся класс.

## Прогон признаков по текущему дереву

**Роль MENTOR** (`platform backend frontend runners`, без тестовых файлов): срабатывания только в `platform/domain/src/user/user/user.ar.ts:104-105` (определение `isMentor`) — исключение. Нарушений нет. Остальные `'MENTOR'` вне тестов — данные: `user.state.ts:7`, `user.ar.ts:45,120`, `school-roster.ts:27`, fixtures и test-kit. Тесты (исключены): `user.ar.test.ts`, `user.school-roles.test.ts`, `u7-caller-resolver.school.test.ts`, `create-ui-app.test.ts`.

**TST-09** — `open-school-bot.ui-app.test.ts`:

| Строка | Тест | Признак | Что защищал → где покрыто |
|---|---|---|---|
| 17 | `entries.study`: адрес и «`/study` в описании» | `…Def.entries` | состав входов Def → `/study` — `bridge/update-routes.test.ts:237`, вход — граф (CH-02, TG-05). Удалить |
| 26 | `Object.keys(ExploreSchoolStoryDef.outcomes)` = `['mainMenu']` | `…Def.outcomes` | состав исходов → граф и `bridge/bridge.const.test.ts` (исходы против кода моста). Удалить |
| 32 | `ExploreSchoolStoryDef.normalize()`: `hint ≠ description` | `…Def.normalize` | текст Def (D-UI-100) → UI-13 ловит пустые тексты; «≠ описание» — ревью и кандидат в правило пакета (см. «Приёмка брифа»). Удалить |
| 39 | `Object.values(SchoolHubScreenDef.actions)`: имена дверей, подсказки | `…Def.actions` | состав и порядок действий → граф (UI-06), снимки примеров хаба; подсказки — как стр. 32. Удалить |

После пересмотра в файле не остаётся тестов — файл удаляется.

**Вне `*.ui-app.test.ts`** (сканер не смотрит, границы не расширяются): `core/ui-app.test.ts`, `create-ui-app.test.ts`, `bridge/bridge.const.test.ts:23`, `bridge/legacy-exits.test.ts`, `platform/domain/src/open-school.app.test.ts:18-19`.

## Шаги

1. **`dmg-test-designer`, red** (форма `scripts/ui-code-scanner.test.ts`: файлы в памяти, `at(lines, path, line)`):
   - `MentorRoleScanner`: нарушение — `isMentor()` в политике и в коде экрана, `hasRole('MENTOR')`, `hasRole("MENTOR")`, `.roles.includes('MENTOR')`; без нарушений — `isSchoolMentor()`, тот же вызов в `*.test.ts`, `*.test-kit.ts`, `*.fixture.ts`, в `platform/domain/src/user/…`, в строке-комментарии (`//`, `*`), `roles.push('MENTOR')`.
   - `UiAppTestScanner`: нарушение — каждая форма признака; без нарушений — `Def.at({})`, файл не `*.ui-app.test.ts` (в том числе `core/ui-app.test.ts`).
   - номер строки в выводе — у места нарушения;
   - `scripts/arch-check.test.ts`: «репозиторий — без нарушений» сохраняется; сцена подключения — если отличается от тестов сканеров;
   - пересмотр `open-school-bot.ui-app.test.ts` по таблице (удаление файла).
   - red падают по существу (нет класса, нет подключения).
2. **Автор (Sonnet)** — классы, регэкспы, общая `TEST_FILE`, подключение в `runProjectChecks`. Роль — «Приёмка брифа».
3. **Гейт:** `bun run arch:check`, `CI=true bun test scripts/`, `bun run check`.
4. **Ревью (`dmg-reviewer`, Opus):** ложные срабатывания на всём дереве, формат сообщения, ОО-форма, пропуск комментариев, согласие строк `rules.md` с признаками.

## Было → станет

| Было | Станет |
|---|---|
| `runProjectChecks`: `DEBT_CHECKER` + `UiCodeScanner` | + `MentorRoleScanner` + `UiAppTestScanner` |
| `TEST_FILE` — локальная константа `ui-code-scanner.ts` | `export const TEST_FILE` |
| `open-school-bot.ui-app.test.ts`: 4 теста по Def | удалён (TST-08, таблица выше) |
| защита от `isMentor()` — открытая запись C-DEBT-65 | постоянное правило `arch:check` (D-OS-12) |
| TST-09 — только ревью | + машинный признак для класса «состав и схема Def в `*.ui-app.test.ts`» |

## Сохраняемое поведение

- `arch:check` зелёный на дереве: `scripts/arch-check.test.ts:35-38` («репозиторий — без нарушений…») сохраняется.
- Поведение бота не меняется.

## Кандидат из ревью Ф5: `ФР-N` в `runners/**` (Корень C-DEBT-62)

Прогон признака C-DEBT-62 по `runners/*/src`: 59 строк, из них 23 — `legacy-ui` (уходит с C-DEBT-58); вне `legacy-ui` — 36 строк в 10 файлах (`bot-transport*`, анкета `controllers/questionnaire/stories/*`, `core/u7-bot-ui-story.test.ts`, `bridge/transition-bridge.community.test.ts`, `ui/open-school-bot-story.test.ts`, `runners/assembly/src/infra/file-replay-store.test.ts`). Расширение Корня потребует дописать пути в Место — правка реестра. **Не в Ф6:** к ФР-9 отношения нет, большая часть — старый механизм. Хвост — Ф7 (правка записи C-DEBT-62: Корень `runners/**`, триггер — первая правка файла) или `summary-tails.md`.

## Правила (ID)

C-DEBT-65, D-OS-12 (предмет), TST-09 (предмет), TST-08 (пересмотр файла целиком), TST-05 (без глушений), ARC-12, NM-01, CODE-04 (комментарии без ссылок на трек и бриф), D-OS-7 (зона `UiCodeScanner` не меняется). ООП проекта: классы с зоной ответственности, без свободных функций.

## Критерии приёмки

1. `bun run arch:check` зелёный; `runProjectChecks()` возвращает `[]`.
2. На подложенном нарушении оба правила ловятся: сообщение — `path:line` с `D-OS-12` и `TST-09`.
3. Исключения работают: тесты, test-kit, fixture, модуль `user`, строки-комментарии, `isSchoolMentor()`, `roles.push('MENTOR')`, `Def.at(…)`, файлы не `*.ui-app.test.ts`.
4. `open-school-bot.ui-app.test.ts` удалён; строки «что защищал → где покрыто» — в `summary.md` (TST-08).
5. `CI=true bun test scripts/` и `bun run check` зелёные; рост числа тестов — только тесты сканеров.
6. Код сканеров — классы с API `check(...)`, без свободных функций, комментарии по CODE-04.
7. В `conductor/architecture/rules.md` — строки обоих правил; `D-OS-12` — в `decisions.md`.

## Приёмка брифа (Opus, 2026-12-07)

1. **ID сообщения роли MENTOR — `D-OS-12`, не `C-DEBT-65`.** Запись долга закрывается в Ф7 и удаляется («знание, а не история»): сообщение со ссылкой на закрытую запись осиротеет. Оркестратор заводит решение **D-OS-12** «Права ментора — список школы (`isSchoolMentor()`); роль MENTOR записи пользователя — данные профиля, вне модуля `user` не читается; проверяет `MentorRoleScanner`» (`decisions.md`, по `platform/domain/docs/school.md`) и строку в `rules.md`. Сообщение: `<файл>:<строка>: <найденное> — D-OS-12: права ментора даёт isSchoolMentor() (список школы); роль MENTOR записи — данные профиля, вне модуля user её не читают`.
2. **Набор признака TST-09 — узкий** (открытый пункт 1 черновика): `\w+Def\.(entries|outcomes|actions|screens|stories|notifications|modules|params|leads|normalize)\b`, плюс `Object\.(keys|values|entries)\(` над `…Def`, плюс `\bids\.(screen|story|notification)\(`. `set` и `start` не берутся (неясный смысл, риск ложных); расширение — по ревью.
3. **Тесты подсказок (стр. 32, 39) удаляются**, а не переносятся: «подсказка ≠ описание и подпись» — проверка текста Def, не кода модуля (TST-09 пакета); место ей — правило графа пакета. Кандидат «UI-13: `hint` совпадает с `description` или `label`» — запись в `discussion.md` `dmg-ui` в Ф7 (вместе с /help и О-2). Файл удаляется целиком.
4. **Автор — `general-purpose` на Sonnet** с этим брифом: `scripts/` — инфраструктура проверок, не домен (`dmg-domain-author`, предложенный черновиком, не подходит по зоне) и не UI. Требования к коду — из раздела «Правила (ID)» и `conductor/architecture/agents.md` (ООП, CODE-04, простые типы).
5. **`bot-ui-story.md:30`** (`isMentor()` как образец) и **C-DEBT-62 → `runners/**`** — в Ф7 к документам и долгу.

## Отчёты ролей

- **Red (`dmg-test-designer`, Sonnet):** `scripts/mentor-role-scanner.test.ts`, `scripts/ui-app-test-scanner.test.ts` (13 тестов, +1 по ревью), падали по существу (модулей нет); `open-school-bot.ui-app.test.ts` удалён, «где покрыто» сверено; сцена подключения в `arch-check.test.ts` не добавлена — `runProjectChecks` читает реальное дерево, подключение держит «репозиторий — без нарушений» и гейт.
- **Реализация (`general-purpose`, Sonnet):** `MentorRoleScanner`, `UiAppTestScanner`, `export TEST_FILE`, подключение в `runProjectChecks`. Отступление: признак `isMentor` сужен до `[.]isMentor\b(?!\(\s*[^)\s])` — на дереве `campaign.isMentor(userId)` (peer-review: `review-campaign.ar.ts:212`, `review-draft.dqs.ts:24,27`) — чужой метод; `[.]` — чтобы текст шаблона не ловил сам себя (`scripts/**` в корне).
- **Проверка оркестратора:** подложенные `u.isMentor()` в `backend/user/src` и `XDef.entries` в `*.ui-app.test.ts` — `arch:check` падает с `D-OS-12` и `TST-09` (критерий 7 spec).
- **Ревью (`dmg-reviewer`, Opus):** `error` нет. `warn`: (1) нет теста «`isMentor(userId)` — не нарушение» → добавлен; (2) дубль построчного обхода и `COMMENT_LINE` между сканерами → общий `LineScanner` (`scripts/line-scanner.ts`), мёртвая проверка `TEST_FILE` в `UiAppTestScanner` снята; (3) `rules.md`/D-OS-12 не отражали сужение `isMentor` и `.roles.` → поправлено. `info`, принятые как есть: пропуски узкого признака (псевдоним Def, деструктуризация, `.roles.some`) — расширение по ревью; многострочный `campaign.isMentor(\n userId)` дал бы ложное срабатывание (на дереве нет); подключение сканеров к `runProjectChecks` тестом не защищено (как и `UiCodeScanner`). Ссылки `school.md:98` (C-DEBT-65 → D-OS-12) и `bot-ui-story.md:30` (`isMentor()` как образец) поправлены в Ф6. Переименование `campaign.isMentor` → `hasMentor` (убрало бы эвристику) не взято: правка модуля `peer-review` вне границ, эвристика по аргументу корректна (у `UserAr.isMentor()` параметров нет).
