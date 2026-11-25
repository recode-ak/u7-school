# План: `u7-layout` — раскладка u7-school: бэк и фронт

Spec — [spec.md](./spec.md). Черновик — `dmg-tech-lead` (Opus) по spec и коду, 2026-11-25; расхождения spec с кодом внесены в spec (С-1, Р-3, Р-8, Р-9, Р-10, ФР-1, ФР-2, ФР-10, ФР-11).

## Рамка

- **Где работаем.** u7-school; пакеты `dmg-core` и `dmg-ui` — только при найденном дефекте: правка в репо пакета, новый SHA, патч-релиз по ответу Нурболата ([index.md](../../architecture/index.md), «Правка платформы `dmg-core`»).
- **Гейт фазы** — `bun run check` в корне; на фазе фронта и в финале — `CI=true bun run check` (`bun test` молча создаёт отсутствующий снимок) и проверка, что новых `.snap` нет. Запускает оркестратор, отчёту исполнителя не верит.
- **Перенос файлов.** `git mv` по таблице брифа делает скрипт оркестратора, отдельным коммитом от правок (история файла: `git diff -M --stat` — R100). Игнорируемые каталоги в старых местах (`node_modules`, `coverage`) удаляются после переноса.
- **Сравнение графа.** `scripts/graph-diff.ts` (Ф0) — после каждой фазы против базы Ф0: идентификаторы узлов и рёбра те же (на Ф5 — без `presents`). База — `graph-0.json.gz` в папке трека (scratchpad сессионный): `gunzip -c conductor/tracks/u7-layout_20261125/graph-0.json.gz > <scratchpad>/graph-0.json && bun run graph && bun run scripts/graph-diff.ts <scratchpad>/graph-0.json graph.json`; при архиве трека файл удаляется.
- **Данные.** `data/` не трогается. Капсула данных (Ф0) — снимок беседы, сессия бота, строка oplog, прогон Job, записанные текущим кодом, — читается после каждой фазы.
- **Одна фаза — одна сессия**; на границе фазы — сброс (Автопилот, п. 5). Бриф фазы — `slices/phase-<N>.md`, в начале фазы.
- **TDD** — для нового кода (`graph-diff`, капсула, проверки проекта). Переезд тестов — только пути и импорты; изменение утверждения или удаление — строкой «что защищал → где покрыто / почему не нужно» (TST-08).
- **Коммиты** — по шагам после зелёного гейта; push и деплой — только Ф8, по ответу Нурболата (вопрос без таймаута).
- **Мандат:** требование не ложится на решение пакета — пересмотреть решение, не обходить (заготовка §0).

## Модели и усилие

| Фаза | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|
| 0. База | — | Opus (`graph-diff`, капсула) | оркестратор; капсула — `dmg-data-keeper`, Opus | Opus |
| 1. kernel, домен | Opus | — | `git mv` — скрипт; импорты, конфиги, `biome`, фикстуры линтера, долг — flash | Opus, diff `-M` |
| 2. backend, assembly | Opus, high | — | `git mv` — скрипт; импорты и пакеты — flash; данные школы и `C-DEBT-59` — Opus | Opus |
| 3. Старый UI, помощники тестов | Opus | — | `git mv` и около 530 импортов — скрипты оркестратора (`f3-imports.ts`, Т-13 брифа), flash не вызывается; `UiCodeScanner`, `TestU7App` — Opus | Opus |
| 4. `dmg-core` 0.8.0, `arch:check` | Opus, high | Opus, high (Р-7, TST-08) | версия, `gen`, `dmg:sync`, `biome`, фикстуры, мост, долг — скрипты оркестратора (Скрипты 1–2 брифа), flash не вызывается; `OpenSchoolArch`, `arch-check`, `gen:e2e` — Opus, high | Opus, high |
| 5. Фронт, `dmg-ui` 0.6.0 | Opus, high | Opus, high (`NM-01`, CH-01, патч `dmg-core`) | патч `dmg-core` 0.8.1 — код из прототипа (автор Sonnet — при расхождении); 5a, 5c — код из прототипа брифа (`agents.md` §10), автор Sonnet — при расхождении; 5b `git mv`, 5c импорты и пакеты — скрипты оркестратора; flash, `dmg-ui-author`, `dmg-data-keeper` не вызываются (бриф, расхождения 2, 3, 14) | Opus, high |
| 6. Документы | — | — | по смыслу — Opus; пути и ссылки — flash | Opus |
| 7. Приёмка документации | — | — | сверка `documentarian` — Fable; свежий читатель — Fable; правки — Opus | — |
| 8. Релиз | — | — | оркестратор | — |

- **flash** — DeepSeek через `bun run scripts/pi-role.ts migrator <prompt> --label F<N>-…` ([deepseek.md](../../architecture/deepseek.md)). После каждого запуска: `bun run check`, `git diff --numstat` (не удалены ли проверки), `git diff -M --stat`, grep-критерии брифа. Таблицы путей и списки импортов готовит скрипт брифа, а не LLM (deepseek.md §4.1).
- `dmg-data-keeper` на повторных сверках (Ф2, Ф5) — flash; спорный вердикт — Opus.
- flash дважды красный по одной причине — шаг уходит на Sonnet, затем на Opus. Отступления от таблицы — строкой в «Пилот ролей» `summary.md`; после фазы со flash — строка учёта (шаги, $, круги, замечания ревью; deepseek.md §5).

## Порядок

1. Ф0 — база, сравнение графа, капсула данных.
2. Ф1–Ф3 — бэк на `dmg-core` 0.6.4: kernel и домен → реализации и сборка → старый UI и помощники тестов.
3. Ф4 — `dmg-core` 0.8.0 при `dmg-ui` 0.5.1, `arch:check` формы `monorepo`.
4. Ф5 — фронт и `dmg-ui` 0.6.0.
5. Ф6–Ф8 — документы, приёмка документации, релиз и выкатка.

Ф1–Ф3 — на 0.6.4: на 0.8.0 старое дерево не позеленеть (С-1). Ф4 — после всех переносов бэка: ARC-13, ARC-14/15, ARC-07/08 требуют, чтобы `platform/core` уже был в раннере, а помощники тестов — без псевдонима. Ф5 — последней из кода: «API на старых каталогах (5a) → перенос (5b) → слои (5c)» сужает промежуток красного гейта до одного теста `NM-01`. Параллельно ничего: одно рабочее дерево, flash — по одному исполнителю.

---

## Фаза 0: базовая линия и инструменты сравнения [checkpoint: 3b269ab41]

- [x] Task: Базовая линия
    - [x] `bun run check` на `HEAD` (`ea924d2`): 3693 pass, 0 fail, 360 файлов, 9 снимков, 10109 `expect`; `bun test` — 16,9 с, весь `check` — 26 с
    - [x] `bun run arch:check`: example, open-school, domain — 0 нарушений; `bun run graph`: 195 узлов, 256 рёбер → `graph-0.json.gz` в папке трека
    - [x] Проба С-1 (`dmg-tech-lead`, 2026-11-25): `dmg-core#v0.8.0` + `dmg-ui#v0.5.1` — `bun install` и `tsc` чисты (spec, С-1)
- [x] Task: `scripts/graph-diff.ts` (`dmg-test-designer`, Opus — red; автор, Opus) `15719a8`
    - [x] Множество ID узлов и рёбер `(kind, from, to)`; флаг снятия `presents`; версии поставщиков и `props` не сравниваются
- [x] Task: Капсула данных (`dmg-test-designer`, Opus — роль `dmg-data-keeper` только читает) `98316b8`
    - [x] Текущим кодом во временном каталоге: снимок беседы (`FileConversationStore`), сессия бота (`JsonBotSessionRepo`), строка oplog, прогон Job → фикстура `runners/u7-bot/tests/fixtures/data-capsule/`
    - [x] Тест «капсула 0.5.0 читается, диалог продолжается» (8 сценариев); `data/` не тронут; после Ф0 капсула не перегенерируется (README)
- [x] Task: Ревью (`dmg-reviewer`, Opus) `be80a76`
    - error нет; 3 warn исправлены (Sonnet): дубли `graph-diff` сняты — 30 → 27 (TST-08, в `summary.md`: лишний/пропавший узел → «изменённый ID»; «несколько различий»; «снимается только названный вид» → «несколько видов»; CLI `props` → 0 → юнит + CLI «сам с собой»; CLI «лишний узел» → CLI «изменённый ID»); стенд капсулы сверяет `message_id`; генератор — только с `--overwrite`
    - Отложено (info): `externals` в `graph-diff` не сравниваются; геттер `dbDir` у `BridgeWorld` вместо среза строки (тест и генератор капсулы) — в Ф3 с переездом помощников
- [x] Task: Conductor - User Manual Verification 'Фаза 0: базовая линия и инструменты сравнения' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный; число тестов = база + тесты `graph-diff` и капсулы;
- `graph-diff graph-0.json graph-0.json` → 0, на изменённом ID → 1;
- тест капсулы зелёный.

## Фаза 1: `platform/kernel` и `platform/domain` (на `dmg-core` 0.6.4) [checkpoint: 542db4890]

- [x] Task: Бриф (`dmg-tech-lead`) — [slices/phase-1.md](./slices/phase-1.md)
    - [x] Таблица переносов, скрипты переноса и замен (прогнаны на копии); состав `kernel` (ФР-2); правки `scripts/domain-check.ts` (`DOMAIN_SRC`, `SHARED`, `@u7-scl/kernel`)
    - [x] Места реестров долга (и дефект C-DEBT-45); тексты D-OS-2 (форма и имена пакетов) и D-OS-3 (состав `kernel`; номер — по `numbering.md` §1, Т-1 брифа) с «Сценариями» и «Ценой»
- [x] Task: Перенос — `git mv` скриптом, отдельный коммит `864dfcd`
    - [x] `domain/` → `platform/domain` (334 R100, удалён `zone/index.ts`); `domain/src/shared/time-zone*`, `platform/app/src/zone/*` → `platform/kernel/src`
- [x] Task: Правки — Скрипт 1 брифа (оркестратор), затем flash (F-1…F-6), затем автор Opus (О-1…О-5) `412402b`
    - [x] Импорты `@u7-scl/domain/shared` и белые списки (`ui-code-scanner.ts`, `biome.json`) → `@u7-scl/kernel`; пакет `@u7-scl/kernel` (`dmg-core`, `valibot`)
    - [x] `tsconfig` новой глубины, `workspaces`, `dmg-core.json` (`gen.domain`, `appDef`), `paths` домена сняты
    - [x] `biome.json` и `lint-fixtures/domain` → `platform/domain/src/m`; пулы желаний → `@u7-scl/domain/wish/testing` (`create-course-wish.uc.test.ts:34` — ARC-15); globs `conductor/debt/*`
- [x] Task: D-OS-2, D-OS-3 в [decisions.md](../../architecture/decisions.md) `156d23e`
    - flash: 1 круг, 19 ходов, $0,02 (95 % кэша); автор Opus — `domain-check` (TDD), ARC-02 `kernel`; тестов 3725, `graph-diff` 0, капсула 8/8
- [x] Task: Ревью (`dmg-reviewer`): diff `-M` `15e3ae3`
    - error и warn нет; 8 info сняты (D-OS «Почему», пометка D-OS-1, сообщение ARC-06 для подпути `kernel` + тест, комментарии, пути в `rules`/`debt/README`/`index`/`naming`/`agents`); отчёты — в конце брифа
- [x] Task: Conductor - User Manual Verification 'Фаза 1: kernel и домен' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный, тестов 3726 (= Ф0 − 4 TST-08 + 1 фикстура `kernel` + 1 тест по ревью; [summary.md](./summary.md)); `lint-rules.test.ts` зелёный на новых путях;
- каталога `domain/` в корне нет; `rg -nP "(?<!platform/)domain/src|@u7-scl/domain/shared|app/src/zone" -g '!node_modules' -g '!conductor/{archive,research,tracks}/**' -g '!*.md' .` пуст (критерии 1–10 брифа);
- `graph-diff` против Ф0 — 0; капсула зелёная.

## Фаза 2: `backend/<m>` и `runners/assembly` [checkpoint: 8c943407f]

- [x] Task: Бриф (`dmg-tech-lead`, high) — [slices/phase-2.md](./slices/phase-2.md)
    - [x] Таблица: `modules/<m>` → `backend/<m>` (`@u7-scl/be-<m>`), `platform/app` (с `tests/`) → `runners/assembly`; `app-clock` — в сборку; логгер и `now` — Ф3 (ARC-01, Т-1 брифа)
    - [x] Данные школы (`U7_SCHOOL_STATIC`, `TEST_SCHOOL`) — в сборке, текст `C-DEBT-59` с триггером; D-OS-4
    - [x] `dependencies` по ARC-14 (необъявленные `@u7-scl/domain`, `dmg-core`, `valibot`, `openai` у `authoring/w3school`); снять неиспользуемые `be-*`
- [x] Task: Перенос — `git mv` скриптом, отдельный коммит `cd261db`
    - 286 R100 (7 реализаций, сборка с `tests/`, 10 фикстур линтера); игнорируемые `node_modules`, `coverage` удалены до переноса
- [x] Task: Правки — Скрипт 1 брифа (оркестратор), flash (F-1…F-5), О-1 (оркестратор) `f47e48d`
    - [x] `@u7-scl/app` → `@u7-scl/assembly` (40 и скрипты `_app`, `call-uc`, `data-audit`, `distribute-*`, `update-stream-snapshot`, `list-lessons`); `@u7-scl/<m>` → `@u7-scl/be-<m>`
    - [x] `gen.app` → `backend/{m}/src`; `domain-arch.ts` (`root`), `domain-check.ts`; `biome` `modules/*` → `backend/*`; `lint-fixtures`; globs долга
    - [x] Удалить игнорируемые каталоги в старых местах (Скрипт 0)
    - [x] `dependencies` по таблице ARC-14 брифа; `DomainArch.runners` без сборки (ARC-08/ARC-07, Т-2)
- [x] Task: `C-DEBT-59` в `conductor/debt/code.md`; D-OS-4; документы Т-9 `53360fd`
    - flash: 1 круг, 19 ходов, $0,03; не добавил `valibot` сборке при отчёте «добавлен» — поправил оркестратор; тестов 3726, `graph-diff` 0, капсула 8/8, override `biome` — 0 расхождений на 248 файлах, мутации ARC-07 и ARC-06 ловятся
- [x] Task: Сверка данных (`dmg-data-keeper`, flash): `data-layout.ts`, `DB_DIR`, капсула
    - «чтение данных не изменилось»: `data-layout`, `infra/*`, домен — R100; `DB_DIR` — только `import`; капсула 8/8; `backend` и сборка — 698/0; 30 ходов, $0,04
- [x] Task: Ревью (`dmg-reviewer`)
    - error и major нет; 7 minor и 2 вопроса сняты (тексты долга и решения, ARC-09/ARC-08 в `rules`/`index`, эталон в `agents.md`, комментарии `infra`, маска ARC-07 `be-dossier`, `naming.md` «Новый прикладной пакет»); отчёты — в конце брифа
- [x] Task: Conductor - User Manual Verification 'Фаза 2: реализации и сборка' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный, тестов 3726 (= конец Ф1; удалений и новых нет);
- каталогов `modules/`, `platform/app` нет; `rg "@u7-scl/app['/]" -g '*.ts'` пуст;
- `C-DEBT-59` в реестре, `DebtChecker` чист; `graph-diff` — 0; капсула зелёная.

## Фаза 3: старый UI и общее — в раннер; помощники тестов [checkpoint: bdda31bc6]

- [x] Task: Бриф (`dmg-tech-lead`) — [slices/phase-3.md](./slices/phase-3.md)
    - [x] `platform/core/src/ui` → `runners/u7-bot/src/legacy-ui/`; markdown, строки, ошибки из `core/shared` — в раннер; `@u7-scl/core` удалён; новые Места `C-DEBT-58`
    - [x] `logger.ts`, `console-logger.ts`, `now.ts` с тестами → `runners/assembly/src`, вход `@u7-scl/assembly`; импорты `Logger`, `ConsoleLogger`, `LogLevel`, `get/setGlobalLogger`, `parseLogLevel`, `now` и `spyOn(Shared, 'now')` → `@u7-scl/assembly` (перенесено из Ф2, Т-1 брифа Ф2)
    - [x] `UiCodeScanner`: старый UI — по пути, а не по имени пакета
    - [x] Помощники тестов (Р-9); все `paths` корневого `tsconfig.json` сняты; `dmg-core/testing/example/todo/contract` → `dmg-core/testing/example` (стабильный вход 0.6.4 и 0.8.0; глубокий путь — только 0.8.0, Т-3 брифа)
    - [x] D-OS-5 (старый UI), D-OS-6 (помощники тестов)
- [x] Task: Перенос — `git mv` скриптом, отдельный коммит `b2aeec9`
    - 48 R100 + 5 D (вход `core/shared`, конфиги пакета, фикстура `platform/core/arc-09`); игнорируемые `node_modules` удалены до переноса
- [x] Task: Правки — Скрипт 1 брифа (оркестратор; flash не вызывается, Т-13)
    - [x] `@u7-scl/core/ui` (128), `@u7-scl/core/shared` (98), `@u7-scl/bot/*` (174), `@u7-scl/test-helpers/*` (125) → относительные пути и `@u7-scl/assembly`; скрипты `test-preload`, `distribute-lesson`, `_course-client`, `_app`, `call-uc`
    - [x] `paths` сняты; `dependencies` раннера (без `be-*` и `core`, с `markdown-to-telegram`) и сборки; `preload` — корень, раннер и сборка; `biome` (ARC-01 `core` снят); пути долга C-DEBT-41, -45, -56
- [x] Task: Автор (Opus): `UiCodeScanner` по путям (TDD); `TestU7App` → `@u7-scl/assembly/testing`; геттер `BridgeWorld.dbDir`; C-DEBT-58; D-OS-5, D-OS-6; документы Т-15 `be57fe1`, `66ce3df`
    - код О-1…О-3 — автор Opus (red О-1 показан); долг, D-OS, документы — оркестратор по текстам брифа; 3725/0, `graph-diff` 0, капсула 8/8, `f3-deps` 14 × ок, `f3-biome-map` 48/0, мутации 8(а)–(г) ловятся
- [x] Task: Ревью (`dmg-reviewer`)
    - error: канал импортировал старый UI по имени пакета раннера (`@u7-scl/bot/src/legacy-ui/…` разрешается workspace-ссылкой) → сканер запрещает имена всех раннеров, кроме сборки (TDD, 2 круга с повторным ревью); warn: Место C-DEBT-58 называло прежний пакет; info: «Цена» D-OS-5, импорты `_app.ts`; отчёты — в конце брифа
- [x] Task: Conductor - User Manual Verification 'Фаза 3: старый UI и помощники тестов' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный, тестов 3725 (= Ф2 − 1 фикстура линтера `platform/core`, TST-08); `git diff -M` по `runners/u7-bot/tests/**` — только строки `import`, кроме `helpers/{test-app,bridge-world}.ts`, `data-capsule.test.ts`, `fixtures/data-capsule/generate.ts` (утверждения не меняются);
- `rg '"paths"' tsconfig.json` пуст; каталога `platform/core` нет; `rg "@u7-scl/(core|test-helpers)" -g '*.ts'` пуст, кроме имён-примеров `scripts/{agent-gate,domain-check}.test.ts` (`domain-check` снят в Ф4; `agent-gate.test.ts` — бессрочно, Т-10 брифа Ф4);
- `graph-diff` — 0; капсула зелёная.

## Фаза 4: `dmg-core` 0.8.0 и `arch:check` формы `monorepo` (`dmg-ui` 0.5.1 остаётся) [checkpoint: 01beb6d43]

- [x] Task: Бриф (`dmg-tech-lead`, high) — [slices/phase-4.md](./slices/phase-4.md)
    - [x] `ArchApp` проекта: `project`, `layout: GenLayout.dirs()`, `runners` (`runners/u7-bot` целиком и пока `ui/open-school/src`), `graphEntry`, `debt`; секция `gen` (Р-8)
    - [x] Разбор Р-7 с таблицей TST-08: снимаются `checkDomainImports`, `checkModuleImports`, `checkContractImports`, `checkDomainDirs`, `checkDomainGraph`, `assemblyPackages`, `readAppSources`, `PackageEntries` (дубль `tsc` и ARC-15, Т-3), `ExampleArch`, переопределения ARC-06/07/08 в `biome`; остаются `DebtChecker`, `UiCodeScanner`; тестов 3725 → 3680
    - [x] `biome` по карте линтера `monorepo` (+ расширения, `C-DEBT-60`); `gen:e2e` — во временной копии со ссылками `node_modules`, `Monorepo` — в red-тестах (Т-6)
    - [x] Мост ARC-16: `TEST_SCHOOL` во входе графа (`open-school-bot.graph.ts:5`) — вход `@u7-scl/assembly/school` до Ф5
- [x] Task: Версия (Скрипт 1 брифа, оркестратор; flash не нужен): `#v0.8.0` во всех `package.json`, `bun install`, `bun run dmg:sync`, `bun run agents:sync`, ключи `gen` `8b51fb8`
- [x] Task: Red-тесты (`dmg-test-designer`, Opus high): на проекте ловятся ARC-14 (необъявленный импорт), ARC-15 (путь за границу), ARC-16 (`be-*` во входе графа); тесты снятых проверок — удаление со строкой TST-08 `8b51fb8`
    - red 0/3 (нет `OpenSchoolArch`, `./domain-check`); патч прототипа не читал; Т-4 — все снятые тесты в таблице
- [x] Task: Правки (Скрипт 2 брифа, оркестратор): `biome.json`, `lint-fixtures`, снятие `domain-check`/`package-entries`, мост ARC-16, `exports: {}` бота, `C-DEBT-60` `8b51fb8`
- [x] Task: Реализация (вариант «прототип брифа как реализация», `agents.md` §10; автор не вызывался): `domain-arch.ts` (`OpenSchoolArch`), `arch-check.ts` (`runProjectChecks`), `ui-code-scanner.ts`, `gen-e2e.e2e.ts`; документы О-5 (список ARC-14 пуст — расхождение 2 брифа) `8b51fb8`, `c9c4a66`
    - код — 4 прод-файла `reference-author.patch` поверх независимых тестов: 25/0; 3680/0, `graph-diff` 0, капсула 8/8, мутации 17 × ок + 9 пробел (В-1, `q_910v7jb6lk` → патч 0.8.1 в Ф5)
- [x] Task: Ревью (`dmg-reviewer`, high) `379674d`
    - error нет; major — таблица `gen` в `naming.md`; minor — `biome` (скрипты бота, порядок), JSDoc, `gen:e2e` из `GenLayout`, фикстура; вопросы: `runners` списком → Ф5, граф `dependsOn` → тест домена; отчёты — в конце брифа
- [x] Task: Conductor - User Manual Verification 'Фаза 4: dmg-core 0.8.0 и arch:check' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный на `dmg-core` 0.8.0; `arch:check` без нарушений; `dmg:check` чист;
- мутации дают ARC-14, ARC-15, ARC-16;
- `graph-diff` против Ф0 — 0 (кроме версии поставщика); убыль тестов — таблицей TST-08; капсула зелёная.

## Фаза 5: фронт — `dmg-ui` 0.6.0 и раскладка [checkpoint: cdc932d0a]

**Промежуток красного гейта:** от коммита 5a до конца 5c, в одной сессии; красный только тест `NM-01` (`scripts/ui-file-names.test.ts`) — red-тест целевой раскладки. Push запрещён.

- [x] Task: Бриф (`dmg-tech-lead`, high) — [slices/phase-5.md](./slices/phase-5.md)
    - прототип на трёх клонах: 5a — красный только `NM-01`; 5c — `CI=true check` 3685/0, `graph-diff --without presents` 0, капсула 8/8, мутации 28 (9 — пробел до 0.8.1); 0.8.1 — копия `dmg-core` одна; вопрос В-1 (`q_xv9e2o6tsn`, без таймаута); Д-2 (документ `dmg-ui`) — Ф7
    - [x] Таблица путей: `platform/ui/src/school/{school.ui-module.ts, explore-school/}` (сторис и 4 экрана — Р-8 не выполнен ни у одного); `frontend/school/logic/src` (`.scode`, `school-codes.ts`, `school-facts.types.ts`, `testing`); `frontend/school/chat/src` (`.view.ts`, реестр, `index.ts`); оболочка — `runners/u7-bot/src/ui`
    - [x] Каналы `[{ name: 'chat' }]`; каталоги `fe-app`, `chat-kit` в `ArchApp.layers` — названы, пусты
    - [x] CH-01 — `ExampleLimits` в тесте оболочки; формат `ConversationSnapshot` 0.6.0 — сверка
    - [x] D-OS-7 (фронт; D-OS-1 — «Заменено»)
    - [x] `OpenSchoolArch.runners` — из `workspaces`, единица без оси — ошибка; мутация «kernel → домен относительным путём» (ревью Ф4, «Риски» брифа)
    - [x] Снять мост ARC-16 (`exports["./school"]` сборки, импорт графа), `ui/open-school/src` из `OpenSchoolArch.runners`, `ui/*/src` из override ARC-09/CODE-02 (бриф Ф4, «Риски»)
- [x] Task: Патч `dmg-core` 0.8.1 (В-1 брифа Ф4: модуль домена не импортирует корень домена — `LayerChecker`; Д-1: карта линтера исключает `*.fixture.ts`, `*.test-kit.ts`) в репо пакета; тег и push — вопрос Нурболату без таймаута; затем снять обход TST-07 в `biome.json` и пометку `gap` мутации 9
    - [x] D-112 в репо пакета без тега: red Т-П1, Т-П2 (`dmg-test-designer`, Opus high — 4 падения по существу), код и документы из прототипа; `check` 2239/0, `e2e` ok, `covers --strict` чист — `0237dac`, `b307667` (`dmg-core`)
    - [x] тег `v0.8.1` (`b307667`) и push — В-1 = A (Нурболат, 2026-11-25, `q_xv9e2o6tsn`), после ревью; подъём `f5-core081.sh` (24 файла; обход TST-07 в `biome.json` снят — 16 строк карты с `*.fixture.ts`, `*.test-kit.ts`); `CI=true check` 3690/0, `biome-map --all` 967/0, мутации 28 × ок (9 — ARC-04); `rules.md` ARC-04 — D-112
- [x] Task: 5a — API (автор, Opus; файлы UI — Sonnet, `dmg-ui-author`)
    - red Т-1…Т-5 (`dmg-test-designer`, Opus high; +1 тест отказа сверх брифа); код — `f5a-code.patch` прототипа; 3681/1 (только `NM-01`) `5c5e4f0`
    - [x] `#v0.6.0`; `CodeLoaders.of(SchoolUiModuleDef)`, `ChatViews.of(SchoolUiModuleDef)`, сборки `AppCodeLoaders`, `AppChatViews`
    - [x] `ChatGraphProvider` без `views` и `examples`; вход графа — описание и оболочка (Р-4), мост `@u7-scl/assembly/school` снят
    - [x] `RuntimeKit`, `ExamplePreview` на сборке; новый тест `NM-01` (`UiNamesLayout`) — red
- [x] Task: 5b — перенос: `git mv` скриптом вместе с `__snapshots__`, отдельный коммит `f9d1ea6`
    - 53 R100, прочих 0; гейт не гоняется (бриф, расхождение 15)
- [x] Task: 5c — пакеты и слои `f64892b`
    - `f5-edit.sh` (44 файла, flash не вызывался); red Т-6…Т-9 (`dmg-test-designer`, Opus high); код — `f5c-code.patch`; `CI=true check` 3686/0, `.snap` новых нет, `arch:check` 0, `graph-diff --without presents` 0, капсула 8/8, мутации без промаха (9 — пробел), `biome-map` 50/0, `f3-deps` 16 × ок; TST-08 — `summary.md`
    - [x] flash: импорты и пакеты `@u7-scl/ui`, `@u7-scl/fe-school`, `@u7-scl/fe-school-chat`; `workspaces` `frontend/*/*`
    - [x] автор (Opus): `ArchApp.layers`, `UiGraphProvider({ set, apps, channels })`; белый список набора в `biome` и `UiCodeScanner` снят (покрывают UI-28…UI-34, строка TST-08); пересмотр `open-school.graph.test.ts` (`presents`) и `arch-check.test.ts`
- [x] Task: Сверка данных — критерием 6 брифа (выполнен): формат `ConversationSnapshot` 0.5.1 → 0.6.0 не менялся (`git diff` в репо `dmg-ui` пуст), капсула 8/8; роль не вызывается (расхождение 14)
- [x] Task: Документы О-Д (шаг 9 брифа, оркестратор): D-OS-7 в `decisions.md` (D-OS-1 — «Заменено», D-OS-6 — факты школы), `rules.md` (D-OS-7, NM-01, ARC-04/08/09/14…16), `naming.md` «Фронт»; ARC-04 «пробел» — до шага 8
- [x] Task: Ревью (`dmg-reviewer`): diff `-M`, чек-лист «путь ↔ таблица» `2e44c70`
    - error нет; 5 warn (npm-список D-OS-7 и новый канал → `naming.md`; TST-08 «тестовые входы», override (а), мутация 15 → 4 фикстуры Sonnet, каждая доказана поломкой) и 7 info (текст D-OS-7, CODE-04, данные сканера; `rootViolation` и `project-files.ts:202` — оставлено) — отчёты в конце брифа
- [x] Task: Conductor - User Manual Verification 'Фаза 5: фронт и dmg-ui 0.6.0' (Protocol in workflow.md)

**Критерии приёмки:**
- `CI=true bun run check` зелёный, новых `.snap` нет;
- каталога `ui/` нет; критерий 3 брифа (`rg -n "OpenSchoolCodes|open-school-bot\.views|assembly/school" …`) пуст, мутация 4 ловится;
- `graph-diff --without presents` против Ф0 — 0;
- `NM-01` и UI-28…UI-37 без нарушений; тесты бота и капсула зелёные без изменения утверждений.

## Фаза 6: документы проекта [checkpoint: d56db7861]

- [x] Task: Документы по смыслу (оркестратор, Opus) `9524394`
    - [x] ФР-11: `AGENTS.md` (оси и пути), `architecture/*`, `ui/*`, `tech-stack.md`, `README.md`, `runners/u7-bot/README.md`, `docs/backup.md`, заготовки `dmg-gen-sync-ext.md`, `controllers-transition.md`; заодно `debt/README.md` (раскладка `DebtChecker`), `backend/dossier/README.md`, комментарии D-OS-1 → D-OS-7 в оболочке и мосте
    - [x] D-OS-2…D-OS-7 сверены с кодом: в D-OS-3, D-OS-4 ссылки на снятые проверки (`checkDomainDirs`, `AssemblyChecker`, `DomainArch.root`, мост `TEST_SCHOOL`, `be-*` у раннера) заменены на `LayerChecker`, `OpenSchoolArch`, ARC-16; у всех — «Сценарии» и «Цена». `C-DEBT-58` — Место (с `legacy-ui`, Ф3) и «Погашает» (`controllers-transition.md`) уже верны, пути Места существуют
    - [x] Роль `.agents-core/roles/dmg-ui-author.md` (три дерева D-OS-7, оболочка, импорты по слоям UI-28…UI-34), `.agents-core/common.md`, `.pi/skills/architecture/SKILL.md`; `agents:sync`
- [x] Task: Пути и ссылки — скриптами оркестратора, flash не вызывался `9ee9208`
    - `sed` по таблице путей (старый UI, `platform/app`, `domain/src`, `modules/peer-review`); проверка существования путей в обратных кавычках (scratchpad `paths.ts`) — остаток только история (`decisions.md`, `project-layout.md`, `dmg-ui-stories.md`) и пути пакетов `docs/…`; проверка относительных ссылок (`links.ts`) — 0 битых, кроме шаблонов скилов conductor; имена снятых файлов и проверок из брифов Ф1–Ф5 — `DomainArch` в `dmg-ui-entry.md`
- [x] Task: Ревью (`dmg-reviewer`, Opus)
    - D-OS-3, D-OS-4 и критерий rg — верны. 2 error: образец `dmg-ui` в роли и `common.md` — несуществующий `packages/*/testing/example` → `packages/example/src` (вход `dmg-ui/example`). 8 warn: `@u7-scl/bot/<подпуть>` в `ui/bot-{ui-story,controller}.md`, `modules/dossier` в `roadmap.md`, скил `conductor-implement`, гейт роли по префиксам → «`arch:check` код 0», несуществующие `assertResponseMarkdownSafe`/`assertBotResponseValid` в `bot-test.md`, «legacy-кода нет» в `AGENTS.md`, `D-OS-1` в коде проверок — сообщение `UiCodeScanner` и комментарии → `D-OS-7` (тест сканера red → green, оркестратор: замена строки). info сняты: импорты и новые документы `dmg-ui` 0.6 в роли, «оболочка» вместо «канала», реестры модуля и сборки приложения, каталоги слоёв назначает проект, `SchoolCodes.of(facts)` — отступление от `naming.md` §1 `dmg-ui` записано в `naming.md` «Фронт»; вне ФР-11 оставлены исторические `backend/stream/src/analysis.md`, `metrics/digital-passport.md`
- [x] Task: Conductor - User Manual Verification 'Фаза 6: документы проекта' (Protocol in workflow.md)

**Критерии приёмки:**
- `check` зелёный (`agents:check`);
- `rg -nP "(?<!src/)ui/open-school|(?<!node_)modules/[a-z-]+/src|platform/(app|core)|(?<!platform/)domain/src|@u7-scl/(core|app|test-helpers)|runners/u7-bot/src/ui/bot" AGENTS.md README.md docs conductor .agents-core .pi/skills runners/u7-bot/README.md -g '!conductor/{archive,research,tracks}/**' -g '!conductor/architecture/decisions.md' -g '!conductor/roadmap/project-layout.md'` пуст (D-OS-2…D-OS-6 называют прежние места как историю; заготовка `project-layout.md` — «откуда», снимается в Ф8). Уточнено в Ф6: прежняя строка ловила новые пути (`platform/domain/src`, `node_modules/dmg-core/src`, `src/ui/open-school-bot`) и живой `runners/u7-bot/tests/helpers`, а `runners/u7-bot/src/ui/bot` пропускала;
- у D-OS-2…D-OS-7 есть «Сценарии» (`GR-NN`, `GR-UI-NN`) и «Цена».

## Фаза 7: приёмка документации [checkpoint: 9ccd12ff9]

- [x] Task: Сверка документов проекта с кодом (`documentarian`, Fable) `8a2f260`
    - 34 расхождения (2 — документы пакетов, 1 — код: лишние `exports` `be-wish`, `be-questionnaire`); отчёт — [slices/phase-7.md](./slices/phase-7.md)
- [x] Task: Свежий читатель (Fable, не модель-автор; без заготовки и сессии) — 12 вопросов заготовки §6 по документам `dmg-core`, `dmg-ui` и проекта; ответы — `slices/phase-7.md` `8a2f260`
    - 12/12 сходятся с §3 (таблица сверки в брифе); 9 — высокая уверенность, 7, 8, 11 — неполны из-за пробелов документов проекта (закрыты правками)
- [x] Task: Правки по расхождениям (Opus); правки пакетов — только дефекты, через их репо и SHA `8a2f260`
    - проект — скриптом замен (22 файла); Д-2 — `dmg-ui` `a367033` (`naming.md` «Линтер»), карта линтера — `dmg-core` `038fe42`; теги — нет (`q_t3wgwcc19g` = A, со следующим релизом пакетов); `packageRepo` в `agent-gate.ts` (мёртвая ветка `file:` с D-61) — вне трека, Нурболату
- [x] Task: Таблица трассировки «сценарий → решение → документ → проверка» — в `summary.md`
    - СР-1…СР-9 → GR/GR-UI, решения пакетов и D-OS, документы, проверки — без пустых клеток; затраты Ф7, вывод — agents.md §10
- [x] Task: Conductor - User Manual Verification 'Фаза 7: приёмка документации' (Protocol in workflow.md)

**Критерии приёмки:**
- 12 из 12 ответов сходятся с §3 заготовки и ведут к документу и решению;
- в таблице трассировки нет пустых клеток.

## Фаза 8: релиз и выкатка [checkpoint: см. коммит архива]

- [x] Task: Финальный гейт и сравнение с базовой линией
    - [x] `CI=true bun run check` на `31e3906`: 3690 pass, 0 fail, 361 файл, 9 снимков, новых `.snap` нет; `graph-diff` против Ф0 без `presents` — 0 (195 узлов, 252 ребра; −4 `presents`, D-UI-118); капсула 8/8
    - [x] Число тестов Ф0 3693 → итог 3690; удалённые тесты — таблица TST-08 в `summary.md`
- [x] Task: Вопрос Нурболату без таймаута: тег, push, деплой
    - `q_wez1kfd470` (Нурболат, 2026-11-25): тег и push — A; `WEBHOOK_SECRET` — A, агент по ssh; деплой — «потом, ночью»
    - найдено на проде (чтение): `BOT_MODE=webhook` без `WEBHOOK_SECRET` — новый код не стартовал бы; `COMMUNITY_GROUP_ID` ≠ `STUDENT_GROUP_ID`; `data/conversations/` нет; доступ к GitHub по ssh есть
- [x] Task: Релиз (оркестратор): `CHANGELOG.md` `[0.6.0]` `c78649d`, `bash scripts/release.sh 0.6.0 …` — `e04e02d`, тег `v0.6.0`, push `a618af8..e04e02d` (check в скрипте 3690/0)
    - [x] `WEBHOOK_SECRET` (`openssl rand -hex 32`) дописан в `/srv/u7-school/.env.production`; значение не выводилось, временная копия файла удалена; бот 0.5.0 не перезапускался
- [x] Task: Выкатка по ответу: `bash scripts/deploy.sh 0.6.0` (бэкап `before-deploy` — сам скрипт)
    - по слову Нурболата («деплой сейчас», 2026-11-25), агент по ssh: бэкап `data/backup/2026-11-25T144142Z-before-deploy` (14/14), `v0.6.0`, `bun install --frozen-lockfile` — 175 пакетов; старт 14:41:48 UTC — `Webhook установлен`, режим webhook; через 25 с — online, 0 рестартов, новых ошибок нет; `getWebhookInfo` — 0 в очереди, ошибок нет
- [x] Task: Smoke: `pm2 status` и логи — агент; экран школы, старый контроллер (курсы), продолжение диалога после рестарта — Нурболат в Telegram
    - агент: `Webhook установлен`, режим webhook, online, 0 рестартов, ошибок нет; Нурболат — «smoke пройден» (2026-11-25)
    - после выкатки (по указанию): `UW_AUDIT_IGNORE_u7_school` снят из server-ops `common.env` (`bun audit --production` — 0), `chmod 600` `.env.production` и `.env.development`
- [x] Task: Итог трека
    - [x] заготовка `project-layout.md` снята (правило [tracks.md](../../tracks.md): завершение трека-наследника — заготовка удаляется): §3 — в документах пакетов и проекта (приёмка Ф7, 12/12), отступления треков 3–4 — spec, «Отступления»; ссылки — на итоги в архиве
    - [x] `summary.md` (сделано, за Нурболатом, решённое без ответа, пилот ролей, учёт flash, затраты Ф8); `tracks.md`, `queue.md`, `roadmap.md`; архив
- [x] Task: Conductor - User Manual Verification 'Фаза 8: релиз и выкатка' (Protocol in workflow.md)

**Критерии приёмки:**
- все гейты зелёные; убыль тестов объяснена списком;
- тег и деплой — после ответа Нурболата; smoke пройден.

---

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1 | 4 (`dmg-core`), 5 (`dmg-ui`, промежуток) |
| ФР-2 | 1 |
| ФР-3 | 2 |
| ФР-4 | 2; 3 (`_course-client`, `test-preload`, `distribute-lesson`) |
| ФР-5 | 3 |
| ФР-6, ФР-7 | 5 |
| ФР-8 | 0 (`graph-diff`), 4 (ARC-14…16, долг), 5 (слои, `NM-01`, Р-4) |
| ФР-9 | 3, 5 (факты школы — в `logic`, без `/testing`) |
| ФР-10 | 1–5 (`biome`, фикстуры, долг), 4 (Р-7), 5 (белый список набора) |
| ФР-11 | 1–5 (D-OS по месту), 6 |
| ФР-12 | 7 |
| ФР-13 | 8 |
| ФР-14 | 8 |
| Критерий 1 | 1, 2, 3, 5 |
| Критерий 2 | 5, 8 |
| Критерий 3 | 4, 5 |
| Критерий 4 | 3, 4 |
| Критерий 5 | 4 (мост), 5 |
| Критерий 6 | каждая фаза; капсула — 0, 2, 5 |
| Критерий 7 | 2 (`C-DEBT-59`), 3 (`C-DEBT-58`), 6 |
| Критерий 8 | 7 |
| Критерий 9 | 8 |

## Риски

- **Молчаливая потеря линтера.** Шаблоны `biome` не находят новых путей — ошибки нет; держится фикстурами `lint-fixtures/` на каждом новом корне.
- **Устаревшие globs долга** роняют ARC-12 в каждой фазе с переносами — правка `conductor/debt/*` входит в шаг flash.
- **`gen:e2e` в `monorepo`:** `gen module` создаёт пакет, которому нужен `bun install` — e2e на изолированной установке (`Monorepo` из `dmg-core/testing`).
- **`ConversationSnapshot` в 0.6.0** не описан в D-UI-122 — капсула ловит расхождение до выкатки.
- **Потеря истории файлов:** перенос и правка в одном коммите → R < 100; критерий ревью — `git diff -M --stat`.
- **Объём Ф3** (около 530 импортов) — два вызова flash; утверждения тестов не меняются — проверка по `git diff`.
- **Сервер:** после `checkout` остаются игнорируемые `node_modules` в старых каталогах; `bun install --frozen-lockfile` перестраивает ссылки `@u7-scl/*`.
- **Дефект пакета** (форма `monorepo` у потребителя проверяется впервые): правка в репо пакета, новый SHA, патч по ответу Нурболата — до Ф8.

## Решено без вопроса

Вопрос → выбор → как переиграть.

1. Порядок версий → бэк на 0.6.4, затем `dmg-core` 0.8.0 при `dmg-ui` 0.5.1, затем `dmg-ui` 0.6.0 с фронтом (проба С-1) → если на Ф4 0.5.1 сломается, Ф4 и Ф5 объединяются с промежутком.
2. Канал фронт-модуля → `chat` (`frontend/school/chat`, `@u7-scl/fe-school-chat`) → переименовать каталог и пакет, добавить канал `telegram` с перекрытием.
3. `kernel` → `TimeZoneVo` + `LocalZone`; логгер и часы — сборка; markdown, строки, ошибки — раннер → перенос файла и `exports`.
4. Старый UI → `runners/u7-bot/src/legacy-ui/` → переименовать каталог.
5. Помощники бота → относительные импорты внутри раннера; `TestU7App` (сборка и репозитории проверки) → `@u7-scl/assembly/testing`, `createTestApp` (мир, часы, актор бота) — в раннере → `exports` бота `./testing/*`.
6. Мост ARC-16 в Ф4 → вход `@u7-scl/assembly/school`, снят в Ф5a без фикстуры: граф 0.6.0 примеров не собирает (бриф Ф5, расхождение 9) → фикстура фактов в описании.
7. Капсула данных → тест характеризации в раннере → сверка `dmg-data-keeper` чтением без теста.
8. `graph-diff` → ID и рёбра; версии и `props` (в том числе `section`) — нет → флаг сравнения `props`.
9. Р-7 → состав «снимается / остаётся» — по Ф4: остаются `DebtChecker`, `UiCodeScanner`; `PackageEntries` и `ExampleArch` сняты (бриф Ф4, Т-3, Т-4) → вернуть проверку из истории git.
10. `ArchApp.runners` → `runners/u7-bot` целиком (ARC-08 и для тестов раннера) → только `src`.
11. Неиспользуемые зависимости `be-*` и `preload` вне раннера и сборки → удаляются → вернуть строки `package.json` и `bunfig`.
12. `git mv` → скриптом оркестратора по таблице, не LLM → —.
13. `gen:e2e` → временная копия проекта со ссылками `node_modules` (`Monorepo` ставит только `workspace:*` офлайн — git-зависимости не ставятся; `Monorepo` — в red-тестах ARC-14…16; бриф Ф4, Т-6) → e2e только `gen aggregate`/`gen uc` на существующем модуле.
