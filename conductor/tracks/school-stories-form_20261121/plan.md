# План: `school-stories-form` — `school` на новую форму сторис `dmg-ui`

Spec — [spec.md](./spec.md). Вход — [dmg-ui-stories.md](../../roadmap/dmg-ui-stories.md) §5 и [итог трека 2](../../archive/dmg-ui-stories-channels_20261119/summary.md). Черновик плана дал `dmg-tech-lead` (DeepSeek flash, $0.18); spec и план приняты 2026-11-21 по таймауту herald (вопрос `q_k26q51x769`, рекомендованный «утвердить»); переиграть — правка spec/plan до старта Ф1.

## Порядок простым списком

1. Поднять `dmg-ui` до `v0.5.1` и `dmg-core` до `v0.6.4`, починить компиляцию (листание отзывов), снять оговорки «до подъёма».
2. Переименовать файлы школы по `naming.md` пакета, перенести вход графа в канал, включить `NM-01`.
3. Заменить ручное «⬅️ Назад в школу» автокнопкой «Назад» беседы.
4. Закрепить сторис и исходы школы тестом дерева, `hint`, запись долга моста про `/help`.
5. Обновить роль `dmg-ui-author` и документы проекта — образец для `courses`.
6. Финал: гейт, `summary.md`, чек-лист ручной проверки.

## Правила трека

- **Исполнитель — DeepSeek flash целиком** (pi: оркестратор и роли; Р-7 spec). Оркестратор не принимает новых решений: всё нужное — в spec (Р-1…Р-7) и в шагах ниже. Не хватает решения — вопрос Нурболату (Автопилот п. 4), не догадка.
- **Фаза — одна сессия pi.** Шаги: бриф, где указан → red-тесты (`dmg-test-designer`) → автор → гейт → ревью (`dmg-reviewer`) → правки → коммит. Где брифа нет, шаги плана и есть бриф: роль получает путь к `plan.md`, номер фазы и spec. Бриф — `./slices/f<N>-<имя>.md`.
- **Роли — субагенты pi** (`.pi/agents/`, модель по умолчанию — `.pi/subagent.json`, flash). Промпт шага — по [deepseek.md](../../architecture/deepseek.md) §3: «читай пачкой, не перечитывай», «не трогай» (`conductor/`, `data/`, `node_modules/`, репо пакетов), «не коммить», «не ослабляй типы ради тестов», «тест кажется неверным — не правь, опиши».
- **Гейт** — `bun run check` и `bun run arch:check` в корне; запускает оркестратор сам, отчёту роли не верит; после роли — `git diff --numstat` (не удалены ли проверки) и grep-критерии фазы.
- **Числа тестов** сравниваются по pass/fail, а не «не меньше базы»: удаление тестов ручного «Назад» узаконено НФР-3; каждое удаление — строка «что защищал → где покрыто» в `summary.md`.
- **Снимки** (`__snapshots__/*.snap`): сначала прогон без обновления, сверка дифа глазами, только потом `--update-snapshots` (TST-05).
- **Не трогать:** `runners/u7-bot/src/bridge/update-routes.ts` (Р-3: команды — старому); «Назад в школу» **старого** каталога потоков — `tests/bridge/school-bridge.story.test.ts`, `tests/e2e/main-menu.e2e.test.ts`, `tests/e2e/curious-showcase.e2e.test.ts` (Р-1); файлы, которые spec ФР-4 оставляет с прежним именем.
- **`dmg:sync` и `agents:sync` перезаписывают копии** (`.agents-core/dmg-core-common.md`, `.pi/skills/dmg-architecture/`, копии ролей, `AGENTS.md`): руками правится только источник, sync — после правки, проверка — `dmg:check`, `agents:check`.
- **Сбой `bun install`** (git-тег по ssh) или любая неожиданная ошибка — сначала скил `recall` (`chronicle search "<дословный текст>"`).
- **Покраснел `UiCodeScanner` после переезда графа** — эскалация Нурболату, правка сканера запрещена.
- **Push, теги, выкатка** — только `herald ask` без таймаута (НФР-4). Данные `data/` не трогаются.
- **Учёт** — таблица «Роли и модели» в `summary.md`: фаза, шаг, роль, модель, $, круги доработки, итог; расход — `.cache/pi-runs/usage.jsonl`.

## Модели и усилие

Все шаги — `deepseek-flash`, усилие среды (Р-7). Шаг, дважды упавший на гейте по одной причине, — повтор на `pro` (вместо «Sonnet → Opus» agents.md §10); не помогло — вопрос Нурболату.

| Фаза | Бриф | Red-тесты | Автор | Ревью |
|---|---|---|---|---|
| Ф1. Подъём пакетов | — | — | `migrator`; записи — `documentarian` | `dmg-reviewer` |
| Ф2. Имена и `NM-01` | — | `dmg-test-designer` | `migrator` | `dmg-reviewer` |
| Ф3. Автокнопка «Назад» | `dmg-tech-lead` | `dmg-test-designer` | `dmg-ui-author` | `dmg-reviewer` |
| Ф4. Сторис и исходы | — | `dmg-test-designer` | `dmg-ui-author`; долг — `documentarian` | `dmg-reviewer` |
| Ф5. Роль и документы | — | — | `documentarian`; роль — оркестратор | `documentarian` (сверка) |
| Ф6. Финал | — | — | оркестратор | `dmg-reviewer` по всему треку |

---

## Фаза 1. Подъём пакетов — модель: flash [checkpoint: 7b98fb9]

Цель: `dmg-ui#v0.5.1`, `dmg-core#v0.6.4`; код компилируется, видимое поведение прежнее. Форма и имена не меняются. Закрывает ФР-1, ФР-2, ФР-3 (начало), ФР-13, ФР-14, КП-1.

- [x] Task: Базовая линия (оркестратор) — по шагам `dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check`, `gen:e2e`, `CI=true bun test`, `bun run graph` (узлы и рёбра); числа — `summary.md`, раздел «Базовая линия»
- [x] Task: Версии (`migrator`) — b0f0786
    - [x] `dmg-core` → `#v0.6.4` в 12 `package.json`: корень, `platform/app`, `platform/core`, `domain`, `modules/{course,dossier,questionnaire,stream,user,wish}`, `ui/open-school`, `runners/u7-bot`
    - [x] `dmg-ui` → `#v0.5.1` в 3: корень, `ui/open-school`, `runners/u7-bot`
    - [x] `bun install`, `bun run dmg:sync`, `bun run agents:sync`; `conductor/tech-stack.md` — версии текстом; `AGENTS.md` и `.agents-core/dmg-core-common.md` руками не править (пишет `dmg:sync`)
- [x] Task: Компиляция (`migrator`) — b0f0786
    - [x] `ui/open-school/src/school/school-reviews.code.ts`: `override available(name, data)` → `override readonly availability: Partial<AvailabilityFns<Reviews>>` — `prev`: `data.index > 0 ? Availability.yes() : Availability.hidden()`, `next`: `data.index < data.total - 1 ? Availability.yes() : Availability.hidden()`; импорт `Availability`, `type AvailabilityFns` из `dmg-ui`. **Именно `hidden()`, не `when()`** (Р-5)
    - [x] `school-reviews.code.test.ts`: `action.available` → `action.availability.kind === 'available'`; ожидаемые списки действий не менять — они и есть проверка «скрыто»
    - [x] Поиском подтвердить (без правок): нет `switch` по `option.kind` / `signal.kind` в `runners/u7-bot/src`; нет экспортов, переименованных в `0.5.0` (`Example*AppDef`, `examplePageRoutes`, `examplePageViews`, `ExampleStubAppDef`); фильтры `kind !== 'back'` остаются до Ф3
- [x] Task: Записи (`documentarian`) — 971365e
    - [x] `summary.md`, раздел «Что пакет сломал фактически»: по пунктам D-UI-109 и D-UI-114 — касается / не касается и почему
    - [x] ФР-13: снять «до подъёма — в репо пакета» — `.agents-core/common.md` («Срез UI»), `.pi/skills/architecture/SKILL.md` (строка режима UI), `conductor/architecture/naming.md` («Пакет набора UI»); убрать мост «польза на тест» — абзац-приоритет в `.agents-core/common.md`, оговорку «Кандидат в чистку тестов» в `.pi/skills/conductor-implement/SKILL.md` §4.0 п. 6; `bun run agents:sync`; `grep -c "TST-08" .agents-core/dmg-core-common.md` ≥ 1
- [x] Task: Гейт, ревью фазы (`dmg-reviewer`), правки, коммит — aac2ac0
- [x] Task: Conductor - User Manual Verification 'Фаза 1' (Protocol in workflow.md) — aac2ac0

Критерии фазы: `grep -rn "v0.3.2\|v0.6.2" --include=package.json . --exclude-dir=node_modules` — пусто; `node_modules/dmg-ui/package.json` — `0.5.1`; `bun run check` и `arch:check` — код 0; `CI=true bun test` — 0 fail; снимки не изменились; `bun run graph` строится; в диффе нет переименований и удалённых действий.

## Фаза 2. Имена по `naming.md` и `NM-01` — модель: flash [checkpoint: bf2cf89]

Цель: 0 нарушений `NM-01` по коду и тестам школы; вход графа — на стороне канала. Закрывает ФР-4, ФР-5, Р-6, Р-9, КП-3.

- [x] Task: Red-тест `NM-01` (`dmg-test-designer`) — 1510e66 — `scripts/ui-file-names.test.ts` по образцу `naming.md` §7 пакета: `new UiFileNames({ sets: ['ui/open-school/src'], channels: ['runners/u7-bot/src/ui'] })` по файлам `.ts` зон → `[]`; зона `tests` — по Р-9 spec (каталоги тестов на их итоговом месте; зона без файлов — нарушение «зона»). Красный до правок: 12 нарушений (4 × `.code.ts`, `open-school-bot.app.ts`, 7 тестов «без файла рядом»)
- [x] Task: Переименования (`migrator`, `git mv`) — 1510e66
    - [x] `ui/open-school/src/school/school-{hub,info,community,reviews}.code{,.test}.ts` → `.scode{,.test}.ts`; импорты — `ui/open-school/src/open-school-codes.ts`
    - [x] `runners/u7-bot/src/ui/bot/open-school-bot.app.ts` → `open-school-bot.ui-app.ts`, `OpenSchoolBotAppDef` → `OpenSchoolBotUiAppDef` (файл, `open-school-bot.ts`, граф, `scripts/arch-check.test.ts`)
    - [x] `scripts/open-school-ui.graph.ts` → `runners/u7-bot/src/ui/bot/open-school-bot.graph.ts`, класс `OpenSchoolUiGraph` → `OpenSchoolBotGraph`; импорты внутри — `./…`; потребители — `scripts/open-school.graph.ts`, `scripts/arch-check.test.ts`; скрипт `graph` в `package.json` не меняется
    - [x] Тесты — по таблице ФР-4 spec (`git mv` 7 файлов из `runners/u7-bot/tests/{ui,bridge}` в `runners/u7-bot/src/{ui/bot,bridge}`), поправить только пути импорта; `tests/ui` и `tests/bridge` пусты; ссылки на старые пути — `grep -rn "tests/ui/\|tests/bridge/" --include=*.ts --include=*.md . --exclude-dir=node_modules --exclude-dir=archive`, поправить (кроме `conductor/archive/`)
- [x] Task: Гейт (`bun run graph`, `arch:check` — канал теперь под `UiCodeScanner`), ревью фазы, правки, коммит — bf2cf89
    - Решение Нурболата 2026-11-21 (herald `q_sz1gvy6epv`, вариант B): `UiCodeScanner` уточняется — `*.test.ts` канала может выходить относительным путём только в `runners/<r>/tests/` (вместо эскалации «импорт `tests/helpers` запрещён»); правка проверки + тест `scripts/ui-code-scanner.test.ts`
- [x] Task: Conductor - User Manual Verification 'Фаза 2' (Protocol in workflow.md) — верификация оркестратора в git-notes коммита bf2cf89 (ручные проверки считаются пройденными — Автопилот п. 2)

Критерии фазы: тест `NM-01` зелёный; `find ui/open-school/src runners/u7-bot/src/ui \( -name "*.code.ts" -o -name "*.app.ts" \)` — пусто; `find runners/u7-bot/tests/ui runners/u7-bot/tests/bridge -name "*.ts"` — пусто; число тестов `CI=true bun test` — как до переезда; `grep -rn "open-school-ui.graph\|OpenSchoolUiGraph\|OpenSchoolBotAppDef" --include=*.ts . --exclude-dir=node_modules` — пусто; `check`, `arch:check` — 0; число узлов и рёбер графа — как в базе.

## Фаза 3. «Назад» — автокнопка беседы — модель: flash [checkpoint: ea354c2]

Цель: ручного «⬅️ Назад в школу» нет; возврат — автокнопка «Назад» и `/back` (D-UI-108). Закрывает ФР-6, ФР-7, ФР-10, КП-4, часть КП-5.

- [x] Task: Бриф `f3-back.md` (`dmg-tech-lead`) — по шагам ниже и текущему коду: точные строки, «было → стало» видимого поведения, список удаляемых тестов — `slices/f3-back.md`
- [x] Task: Red-тесты (`dmg-test-designer`)
    - [x] `runners/u7-bot/src/ui/bot/open-school-bot-screens.test.ts` (переехал в Ф2): «⬅️ Назад в школу» → «Назад»; новые — «Отзывы → След. → Назад → хаб» (листание — замена) и «хаб → Сообщество → `/back` → хаб» (беседа напрямую, без моста)
    - [x] `runners/u7-bot/tests/e2e/school.e2e.test.ts`: «⬅️ Назад в школу» → «Назад»
    - [x] Удалить проверки ручного возврата: блоки действия `hub` в `school-{info,community,reviews}.scode.test.ts`; ожидания списков действий — без `hub`. Каждое удаление — строка для `summary.md`
    - [x] `open-school-bot.preview.test.ts` — проверку «варианта `back` нет» переписать, не удалять: после ревью — по тесту «путь не пуст — ровно один «Назад»» на экран (TST-08: отрицание удалённого имени и плечо «путь пуст» сняты)
- [x] Task: Реализация (`dmg-ui-author`)
    - [x] Def: снять `actions.hub` у `school-info.screen.ts`, `school-reviews.screen.ts`, `school-community.screen.ts` (+ ставший лишним импорт `SchoolHubScreenDef`)
    - [x] Код экранов: снять шаг `hub` в `school-{info,reviews,community}.scode.ts`
    - [x] Представления: `kit.message(...)` без своей карты вариантов (дефолт `ViewKit` — `this.options`) в `school/school-{info,reviews,community}.view.ts`; комментарии о «втором Назад» убрать
    - [x] Снимки: прогон без обновления, дифф — только ушедшая строка `[⬅️ Назад в школу]` (в примерах путь пуст — «Назад» не появляется); затем обновить
- [x] Task: Гейт, ревью фазы, правки, коммит — 13d5d3942; ревью `dmg-reviewer`: 1 error (тест-некролог) + 2 warn + 2 note, error и notes закрыты правками оркестратора; в `summary.md` — «было → стало» и «`back` экрана вне пути — без ответа» (ФР-10)
- [x] Task: Conductor - User Manual Verification 'Фаза 3' (Protocol in workflow.md) — верификация оркестратора в git-notes коммита ea354c2 (ручные проверки считаются пройденными — Автопилот п. 2)

Критерии фазы: `grep -rn "Назад в школу" ui/ runners/u7-bot/src/ui` — пусто (прочие вхождения — «⬅️ Назад в школу» **старого** каталога потоков, Р-1: `controllers/`, `tests/e2e/main-menu`, `curious-showcase`); `grep -rn "kind !== 'back'" runners/u7-bot/src` — пусто; тесты «Назад» и `/back` зелёные; `OPEN_SCHOOL_BOT_TEXTS` без изменений; `check`, `arch:check` (CH-01) — 0.

## Фаза 4. Сторис и исходы — модель: flash [checkpoint: fd7930e]

Цель: форма сторис школы закреплена тестом; запись долга моста про `/help`. Закрывает ФР-8, ФР-9, КП-6, часть КП-5.

- [x] Task: Red-тесты (`dmg-test-designer`) — 96fe226
    - [x] `runners/u7-bot/src/ui/bot/open-school-bot.ui-app.test.ts` (план называл `.graph.test.ts`): `StoryTree.of(OpenSchoolBotUiAppDef).roots()` — одна сторис `exploreSchool`, `children` пуст, `omitted()` пуст; исходы `ExploreSchoolStoryDef` — `['streams', 'mainMenu']` в порядке объявления, выходы — с хаба, `after` не задан (Р-1, Р-2); подсказки сторис и действий-переходов хаба (D-UI-100). Имя — по предмету: тест проверяет приложение UI, а не вход графа (`naming.md` §5)
    - [x] `runners/u7-bot/src/bridge/bridge.const.test.ts` — экраны и имена выходов исходов против ключей `LEGACY_EXIT_CODES`. Вынесено из теста графа: `UiCodeScanner` (D-OS-1) закрывает каналу `ui/` относительный выход за свой каталог, а мост — вторая половина раннера; правило не правилось (эскалация `dmg-test-designer`, решение оркестратора)
- [x] Task: Реализация (`dmg-ui-author`) — 96fe226 — `explore-school.story.ts` и `school-hub.screen.ts`: `hint` сторис и трёх действий-переходов хаба (`reviews`, `community`, `info`), текст для человека, не пересказ `description` и `label` (D-UI-100); `goal` в форме «чтобы…» (проверено, не менялось); `leads` не добавлены (в приложении одна сторис); у выходов `streams` и `mainMenu` подсказки нет
- [x] Task: Долг — b9d392e — C-DEBT-58 в `conductor/debt/code.md`: «Место» — вход графа `runners/u7-bot/src/ui/bot/open-school-bot.graph.ts`; «Причина» — `/back` и `/cancel` — сигналы беседы (TG-04), `update-routes.ts` отдаёт любую команду старому механизму, `/help` — общая справка старого; «Критерий снятия» — `/help` идёт беседе (D-UI-107), тест моста переписать на неё. Комментарий CODE-04 — у теста «/help при живом экране школы» в `runners/u7-bot/src/bridge/school-bridge-story.test.ts`, без ID долга (ARC-12). Запись сделал оркестратор: роль `documentarian` в проекте только читает
- [x] Task: Гейт, `bun run graph` — узлы (195) и рёбра (256) в `summary.md`; ревью фазы (0 error; 4 warn и 8 note — все закрыты правками оркестратора, кроме предложения пакету про `NM-01`), коммиты — 96fe226, b9d392e, e39e6c7
- [x] Task: Conductor - User Manual Verification 'Фаза 4' (Protocol in workflow.md) — верификация оркестратора в git-notes коммита fd7930e (ручные проверки считаются пройденными — Автопилот п. 2)

Критерии фазы: тест дерева зелёный; `bun run graph` — код 0; `grep -A25 "C-DEBT-58" conductor/debt/code.md | grep -c help` ≥ 1; `check`, `arch:check` — 0.

## Фаза 5. Роль и документы — образец для `courses` — модель: flash [checkpoint: 1ebb0b2]

Цель: роль и документы описывают новую форму и критерии «сторис или экран». Закрывает ФР-11а, ФР-11, ФР-12, КП-7.

- [x] Task: Роль (оркестратор) — `.agents-core/roles/dmg-ui-author.md` — 01dd758:
    - [x] в правило «Структура — от модели `dmg-ui`» — критерии «сторис или экран» из spec (раздел «Сторис или экран», Р-8) дословно по смыслу, со ссылкой на школу как пример «экраны»
    - [x] правило «Переходы — явные действия… Лишний вариант `back` представление убирает» → Р-2 и ФР-6: переход между сторис `dmg-ui` — действие `to` + связь `leads`; выход — только в старый механизм через мост; «Назад» — автокнопка беседы, представление вариант `back` не убирает; подсказки `hint` (D-UI-100); отключённое показывается с причиной (D-UI-105), скрытое — `Availability.hidden()`
    - [x] «Переход контроллера — через мост»: `/start`, команды и меню команд держит старый механизм, `/help` беседы до снятия моста недостижим (Р-3)
    - [x] образцы — файлы школы с новыми именами (`.scode.ts`, `.ui-app.ts`, `open-school-bot.graph.ts`)
    - [x] `bun run agents:sync`
- [x] Task: Документы — писал оркестратор (у роли `documentarian` в проекте только чтение) — 01dd758 — `conductor/architecture/ui-manifests.md` (образцы — новые имена); `conductor/architecture/ui/controller-to-dmg-ui.md` (§2 — критерии «сторис или экран» (Р-8) с разбором школы; что добавляет переход: `to` + `leads`, без ручного «Назад»; тесты UI — рядом с файлом по `naming.md` §5 (Р-9); §1 «Мост» — `/help`); `conductor/roadmap/dmg-ui-design.md` — пометка «модель до рефакторинга сторис, текущая — пакет `dmg-ui` `0.5.1`»
- [x] Task: Сверка (`documentarian`) — документы и роль против кода фазы 1–4; `error` — в правки — 3 прохода: 2 error + 11 warn, затем 1 error (`defineScreen`), затем 1 error (зона `tests` в `NM-01` — конфиг проекта передаёт только `sets` и `channels`); всё закрыто правками, итог — `error: 0`
- [x] Task: Гейт, коммит — 01dd758 (роль и документы), 303352581 (итоги фазы в `summary.md`); `check` — 3691 pass / 0 fail, `arch:check` — 0, `agents:check` — 0
- [x] Task: Conductor - User Manual Verification 'Фаза 5' (Protocol in workflow.md) — верификация оркестратора в git-notes коммита 1ebb0b2 (ручные проверки считаются пройденными — Автопилот п. 2)

Критерии фазы: `grep -rn "Лишний вариант\|представление убирает" .agents-core .pi/agents .claude/agents` — пусто; `grep -rn "open-school-ui.graph\|Назад в школу\|OpenSchoolBotAppDef" conductor/architecture .agents-core` — пусто; `agents:check` — 0; `documentarian` без `error`.

## Фаза 6. Финал — модель: flash

Цель: трек сдан. Закрывает КП-2, КП-8.

- [x] Task: Ревью всего трека (`dmg-reviewer`) по диффу от базовой линии; правки — 0 error, 1 warn (граница «прямые импорты» в D-OS-1 — дописана), 7 note (3 закрыты: опечатка и `omits` в `ui-manifests.md`, имя теста в `debt/tests.md`; 4 — пометки), коммит b0a1f6b
- [x] Task: Финальный гейт — `bun run check`, `CI=true bun test`, `arch:check`, `bun run graph`; числа против базовой линии — 3691 pass / 0 fail (360 файлов, 9 снимков, 10107 expect) против 3681 / 357 / 9 / 10072; `arch:check` — 0; граф 195 / 256 / 0 против 198 / 259 / 0; `dmg-ui#v0.5.1`, `dmg-core#v0.6.4`
- [x] Task: `summary.md` — базовая линия и итог; «было → стало» (ФР-3); удалённые тесты «что защищал → где покрыто» (НФР-3); узлы и рёбра графа (КП-6); роли и модели с $; «что осталось за Нурболатом»: push и выкатка (НФР-4), откат пакета сбросит беседы с записью `disabled` (НФР-2), кандидат в очередь «главное меню на `dmg-ui`» (Р-1), предложение критериев Р-8 в `discussion.md` пакета `dmg-ui`
- [x] Task: Чек-лист ручной проверки на тестовом мире (`bun run dev:fixtures`, agents.md §9.1) — в `summary.md`: хаб → Инфо/Отзывы/Сообщество → «Назад»; листание отзывов (крайние кнопки скрыты); `/back`; `/help` на экране школы — справка старого; «Потоки» и «Главное меню» — экраны старого новым сообщением; старая кнопка — текст «Наберите /start»
- [x] Task: Завершение трека по [workflow.md](../../workflow.md) «Завершение трека», `herald notify` со сводкой — архив `conductor/archive/school-stories-form_20261121/` (spec и summary), реестр и очередь обновлены
- [x] Task: Conductor - User Manual Verification 'Фаза 6' (Protocol in workflow.md) — чек-лист ручной проверки в `summary.md`; ручные проверки считаются пройденными (Автопилот п. 2): чек-лист снят с кода и тестов, прогон в мессенджере остаётся за Нурболатом (нужен живой бот и токен)

Критерии фазы: КП-2 зелёный; в `summary.md` все разделы задачи 3 и чек-лист; `git status` чист.

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1, ФР-2, ФР-13, ФР-14, КП-1 | Ф1 |
| ФР-3 | Ф1 (поведение прежнее) + Ф3 и Ф6 («было → стало») |
| ФР-4, ФР-5, Р-6, КП-3 | Ф2 |
| ФР-6, ФР-7, ФР-10, КП-4 | Ф3 |
| ФР-8, ФР-9, КП-6 | Ф4 |
| КП-5 | Ф3 (беседа: «Назад», `/back`) + Ф4 и существующие тесты моста (`/help`, `/start`) |
| ФР-11а, ФР-11, ФР-12, КП-7 | Ф5 |
| Р-8 (школа — одна сторис) | Ф4 (тест дерева) + Ф5 (критерии) |
| КП-2, КП-8 | Ф6 (база — Ф1) |
| НФР-1 | каждая фаза (гейт перед коммитом) |
| НФР-2, НФР-4 | Ф6 («что осталось за Нурболатом») |
| НФР-3 | Ф3 (список удалений) + Ф6 |

## Риски исполнителя flash

| Риск | Чем закрыт |
|---|---|
| `Availability.when(false, …)` вместо `hidden()` → «🚫 ◀️ Пред.» | Ф1 называет `hidden()`; тесты `school-screens.story.test.ts` краснеют |
| `tests:` в конфиге `UiFileNames` → ложные нарушения | Ф2: только `sets` и `channels` |
| `--update-snapshots` без сверки | правило трека «Снимки» |
| `hub` снят наполовину (Def без кода или наоборот) | Ф3 перечисляет три слоя; `ScreenUnit` бросает при рассинхроне |
| правка копий вместо источника → затёрто `sync` | правило трека о `dmg:sync` / `agents:sync` |
| «починка» `UiCodeScanner` после переезда графа | правило трека: эскалация |
| правка «Назад в школу» старого каталога потоков | правило трека «Не трогать» |
| коммит `graph.json` | не в git — числа только в `summary.md` |
| переезд тестов с правкой их содержимого | Ф2: только `git mv` и пути импорта; число тестов до и после равно |
| разбиение школы на сторис «для образца» | Р-8: критерии не выполнены — одна сторис |
