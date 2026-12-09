# Решения Ф7 · scripts, authoring
Тестов до → после: `scripts/` 281 → 273 (26 файлов, из них новый `import-targets.test.ts` — 13 тестов; `CI=true bun test ./scripts`); `authoring/` 16 → 14 (`CI=true bun test ./authoring`). 0 fail. `bunx biome check scripts authoring/w3school/src` и `bun run tslint` — чисто.

Прод-код не менялся. Мёртвых экспортов (Б-13) не найдено. `lint-rules.test.ts`, `gen-e2e.e2e.ts`, `ui-file-names.test.ts` — не тронуты; `agent-gate.test.ts` и `ui-app-test-scanner.test.ts` — новые тесты задачи «сканер и гейт» целы.

Прогон мутаций: `scripts/mut.sh` (scratchpad `scripts/`) под `flock /tmp/claude-1000/tau7-f7-mutation.lock`: копия файла → `sed` → «до» = тесты из `HEAD` (копии `zzold-*`), «после» = текущие → откат копией → удаление копий. После всех прогонов `git diff --stat` вне тестов шага B пуст (в дереве видна правка шага A `runners/assembly/src/school/school.ts` — не моя).

## Мутации
| Буква | Мутация (файл: что) | Падает до | Падает после |
|---|---|---|---|
| I1 | `import-targets.ts`: номер строки — от начала совпадения, а не от спецификатора | `ui-code-scanner`: «многострочный import и export from…»; `legacy-ui`: «многострочный import — номер строки у from» | `import-targets`: «многострочный import — номер строки у спецификатора…» |
| I2 | `import-targets.ts`: регулярка без `(` у `import` (динамический import не разбирается) | `legacy-ui`: «динамический import()» | `import-targets`: «динамический…» |
| I3 | `import-targets.ts`: `(?:import\|export)` → `import` | `ui-code-scanner`: многострочный+`export from`; `legacy-ui`: «export * from», «export { } from» | `import-targets`: «export * from», «export { } from», «многострочный…» |
| I4 | `import-targets.ts`: `import` разбирается только с `(` (побочный `import './x'` теряется) | `legacy-ui`: «побочный import» | `import-targets`: «побочный…» |
| I5 | `import-targets.ts`: относительный путь — `join(filePath, spec)` без `dirname` | ×8 тестов обоих сканеров (в том числе «export * from») | `ui-code-scanner` ×4, `legacy-ui` core/controllers, `import-targets`: «относительный — от каталога файла…» |
| I6 | `import-targets.ts`: `byName` — префикс без `/` (`@u7-scl/bot-extra` считается раннером) | — (дыра) | `import-targets`: «npm-пакет и пакет с общим началом имени…» |
| L1 | `legacy-ui-import-scanner.ts`: `controllers` убран из `BANNED_SRC_DIRS` | `legacy-ui`: «controllers раннера» | то же (оставлен) |
| G1 | `agent-gate.ts`: `gateJobs` без значения → `1` вместо `DEFAULT_JOBS` | «по умолчанию — DEFAULT_JOBS», «неверное значение — DEFAULT_JOBS» | «не задано или неверное значение — DEFAULT_JOBS» |
| G2 | `agent-gate.ts`: `DATA_FILE_RE` без `/` в классе `[/.-]` | `dataKeeperHint`: «wish/state.ts» | то же (строка оставлена) |
| G3 | `agent-gate.ts`: `dataKeeperHint` без `!p.endsWith('.test.ts')` | — (0 fail: «stream.state.test.ts» и «wish.json-repo.test.ts» регуляркой и так не совпадают) | `dataKeeperHint`: «content-snapshot.test.ts — без подсказки» |
| G4 | `agent-gate.ts`: путь вне пакетов — `continue` вместо `full` | «корневой конфиг», «файл вне пакетов (scripts/)», «.md ролей агентов», «префикс имени пакета…» | «корневой конфиг», «.md ролей агентов», «префикс имени пакета…» |
| G5 | `agent-gate.ts`: `AGENT_DIRS` без `.agents-core/` и `.claude/agents/` | «.md ролей агентов — полный check» | то же (оставлен; три каталога — три пути в цикле) |
| D1 | `doc-links.ts`: `isChecked` без `node_modules/`, `data/`, `authoring/w3school/` | — (0 fail: дыра) | три новые строки `isChecked`: `node_modules/dmg-core/docs/a.md`, `data/notes.md`, `authoring/w3school/README.md` |
| D2 | `doc-links.ts`: `FENCE` без `\s*` (ограда без отступа) | «ограда с отступом пункта списка открывает блок кода» | то же (оставлен — не дубль «короткая и чужая ограда…», вопреки разметке) |
| D3 | `doc-links.ts`: закрытие ограды `>=` → `>` | «ограда задаёт символ и длину…», «ограда с отступом…», «блок кода ``` не проверяется» | «ограда задаёт символ и длину…», «ограда с отступом…» |
| D4 | `doc-links.ts`: `isChecked` — `.md$` → `.mdx$` | «docs/index.md — проверяется», «.claude/skills/x/SKILL.md», «.agents-core/roles/own.md» | «.claude/skills/x/SKILL.md», «.agents-core/roles/own.md» |
| C1 | `graph-id-set.ts`: `MIN_TAIL` 8 → 3 | `call-classifier`: «обход id: …повторяющийся хвост, короткий…»; `graph-id-set`: «слова словаря…» | `graph-id-set`: «слова словаря…» |
| P1 | `pi-role.ts`: `descendants` без потомков → `[root]` | «потомки на любой глубине…», «без потомков — пусто» | «потомки на любой глубине…» |
| S1 | `subagent-gate.ts`: `withGate` — ветка успеха при `code === 1` | «зелёный…», «пропуск — ответ и причина пропуска…», «сбой самого гейта…» | «зелёный…», «сбой самого гейта…» |
| S2 | `subagent-gate.ts`: `GATED_AGENTS` без `dmg-domain-author` | «роли, меняющие код — гейт нужен», «matcher хука SubagentStop…» | «matcher хука SubagentStop…» (сверка со `settings.json`) |
| B1 | `bot-only-commands.ts`: источник `[CreateStreamTopicErDef, MarkStreamTopicFinishedErDef]` → `[CreateStreamTopicErDef]` | — | — |
| B2 | `bot-only-commands.ts`: источник уведомлений UI-приложения пуст | `completeStudent` | `completeStudent` |
| B3 | `bot-only-commands.ts`: источник реакций сообщества пуст | — | — |
| B4 | `bot-only-commands.ts`: источник тем потока (`[]`) | `createStream` | `createStream` |
| PM | `pm2.config.cjs`: `env_production.NODE_ENV` → `staging` | «запуск с --env production — production» | то же (оставлен вопреки разметке) |

## Удалённые и слитые
| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`, буква мутации) / почему не нужно |
|---|---|---|---|
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «динамический import()» | Б-3 | форма импорта | `import-targets.test.ts`: «динамический…» (I2) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «побочный import» | Б-3 | форма импорта | `import-targets.test.ts`: «побочный…» (I4) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строки «export * from», «export { } from» | Б-3 | формы реэкспорта | `import-targets.test.ts`: «export * from», «export { } from» (I3) |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «пакет раннера из tests» | Б-6 | пакетный путь раннера | оставлена строка «пакет раннера из scripts» (тот же `byName`); резолвинг — `import-targets.test.ts`: «пакет раннера — каталог раннера…» |
| `legacy-ui-import-scanner.test.ts`: `it.each` строка «токен bridge через дефис» (`x-bridge-controller`) | Б-6 | токен `bridge` в имени | остались «bridge-world» (дефис) и «bridge.codes» (обрезка до точки) — ветки `nameCore` и `split('-')` те же |
| `legacy-ui-import-scanner.test.ts`: «многострочный import — номер строки у from» | Б-3 | номер строки у спецификатора | `import-targets.test.ts`: «многострочный import — …» (I1) |
| `legacy-ui-import-scanner.test.ts`: «путь в строке и комментарии без импорта — чисто» | Б-3 (перенос) | текст без импорта — не импорт | `import-targets.test.ts`: «путь в строке и комментарии без импорта — не импорт» (свойство разбора, не сканера) |
| `ui-code-scanner.test.ts`: «многострочный import и export from разбираются…» | Б-3 | номер строки у спецификатора, `export * from` | `import-targets.test.ts`: «многострочный import…», «export * from» (I1, I3) |
| `agent-gate.test.ts`: «файл вне пакетов (scripts/) — полный check» | Б-6 | `!owner` → full | «корневой конфиг — полный check» (G4) |
| `agent-gate.test.ts`: «по умолчанию — DEFAULT_JOBS» | Б-6 | не задано → `DEFAULT_JOBS` | слит в «не задано или неверное значение — DEFAULT_JOBS» (`{}` добавлен к `'0'`, `'много'`) (G1) |
| `agent-gate.test.ts`: `test.each` подсказка — строка `backend/wish/src/wish.json-repo.ts` | Б-6 | `-repo.ts` / `.repo.ts` | остались `wish.repo.ts`, `user-json-repo.ts` — те же ветки регулярки |
| `agent-gate.test.ts`: `test.each` без подсказки — строки `wish.json-repo.test.ts`, `docs/architecture/state.md`, `get… create-stream.uc.ts`; строка `stream.state.test.ts` заменена на `content-snapshot.test.ts` | Б-6 | «не совпало с регуляркой» / `.test.ts` | остались `get-module-snapshot.uc.ts` (близкий промах `snapshot`) и `content-snapshot.test.ts` — единственный путь, где исключение `.test.ts` вообще работает (G3: старые строки его не держали) |
| `agent-gate.test.ts`: «.md ролей агентов» — путь `.agents-core/common.md` | Б-6 | префикс `.agents-core/` | остался `.agents-core/roles/dmg-reviewer.md` (G5) |
| `agents-sync.test.ts`: «pi: инструменты как есть, модель pi» | Б-9 | `Role.render('pi')` | `node_modules/dmg-core/src/cli/role.test.ts`: «pi — инструменты как есть, модель pi» (`buildCopies` зовёт `renderEnv`, оно равно `render` — там же «копия среды со своей меткой…»); мутировать пакет нельзя |
| `agents-sync.test.ts`: «ошибка разбора — с путём источника» (`buildCopies`) | Б-9 | `Role.parse` бросает с путём | `role.test.ts` пакета: «нарушение формата — ошибка с путём»; перехват и сообщение — `agents-sync.test.ts`: «ошибка разбора источника — не ok, сообщение с файлом» (оставлен) |
| `call-classifier.test.ts`: строки `grep listCourses`, `grep prev` в «обход id» (и два лишних id в словаре) | Б-3 | деление словаря: повторяющийся и короткий хвост | `graph-id-set.test.ts`: «слова словаря…» (C1); у классификатора остаётся отрицание «обычное слово» (`TODO`) |
| `doc-links.test.ts`: «блок кода ``` не проверяется» | Б-6 | открытие/закрытие ограды | «ограда задаёт символ и длину…» (D3) |
| `doc-links.test.ts`: `isChecked` строка `docs/index.md` | Б-6 | `.md$` | «.claude/skills/x/SKILL.md» (D4) |
| `oplog.test.ts`: «--json: исходные записи построчно» | Б-9 | формат вывода CLI пакета | `node_modules/dmg-core/src/cli/main-oplog.test.ts`: «--json: исходные записи построчно» (флаг передаётся как есть, `oplog.ts` — те же `spawnSync` по `dmg-core oplog`) |
| `oplog.test.ts`: «нет каталога лога — код 2 и сообщение» | Б-9 | код и текст при отсутствии каталога | `main-oplog.test.ts`: «каталога нет — код 2, каталог назван»; подстановку `DB_DIR` держит «--request <id>: лента цепочки из DB_DIR/oplog» (оставлен) |
| `pi-role.test.ts`: «без потомков — пусто» | Б-12 | пустой обход | «потомки на любой глубине…» — у листьев `descendants` возвращает `[]` (P1) |
| `subagent-gate.test.ts`: «пропуск — ответ и причина пропуска, не ошибка» | Б-6 | `code === 0` → не ошибка | «зелёный — ответ субагента…» (S1) |
| `subagent-gate.test.ts`: `needsGate` — строки `dmg-domain-author`, `dmg-ui-author`; `dmg-tech-lead`, `dmg-data-keeper`; `[]` | Б-11/Б-12 | литералы `GATED_AGENTS`; пустой список | `needsGate(['migrator'])`, смешанный список, сверка с `settings.json` (S2); остались `dmg-reviewer`, `scout`, близкие по имени `domain-author`/`api-author` |
| `bot-only-commands.test.ts`: «completeStream — 🏁, сообщение в тему…» | Б-6 | `stream.stream.completed` достижим | «createStream…» (тот же `botEventOf`), «completeStudent…» (цепочка); B1, B3 одиночно этот тест не роняют — событие достижимо двумя источниками из трёх, не роняет и B2 |
| `authoring/…/args.test.ts`: «identify 'status'», «identify 'enrich'» | Б-6 | `VALID_COMMANDS.includes` | один тест «known command and pass the rest as args» (`parse html` → `args: ['html']`) |

## Переписанные и перенесённые
| Тест | Было → стало | Почему |
|---|---|---|
| `scripts/import-targets.test.ts` (новый, 13) | формы импорта, номер строки, резолвинг (относительный, пакет раннера, npm, общее начало имени), текст без импорта — `it.each` на 8 форм + 4 теста | свойство `ImportTargets` — один набор (Б-3, вердикт Ф1) |
| `legacy-ui-import-scanner.test.ts`: «нарушения» | 16 строк форм+целей → 10 строк целей (legacy-ui, bridge, core, controllers, пакет раннера, bridge-world, bridge.codes, bot-transport, test-bot-transport, bot-transport/index) | у сканера остаётся цель (зона, признак); формы — в `import-targets` |
| `legacy-ui-import-scanner.test.ts`: «без нарушений» | 7 строк, без изменений | «живой shared», `platform/core`, `abridged` — своя граница `runners/` и токена; `markdown-validator`, `update-dispatcher`, `dmg-ui`, `some-bridge` — оставлены целыми (разметка предлагала сократить до 4; `some-bridge`/`dmg-ui` те же npm-цели, что в `import-targets`, но строки дешёвые и это граница сканера) |
| `agents-sync.test.ts`: «Claude Code: инструменты…, общий блок» | полный снимок файла → метка проекта и общий блок в конце копии; `tools:` в «sync пишет копии» заменено на метку | инструменты и модель — `Role.renderEnv` пакета; своё у `buildCopies` — метка и общий блок |
| `agent-gate.test.ts`: `dataKeeperHint` без подсказки | `stream.state.test.ts` → `content-snapshot.test.ts` | прежняя строка исключение `.test.ts` не держала (G3) |
| `doc-links.test.ts`: `isChecked` «не проверяется» | +3 строки: `node_modules/…`, `data/…`, `authoring/w3school/…` | дыра охвата из разметки § 3 (D1); строки существующей таблицы, не новый тест |
| `agent-gate.test.ts`: `gateJobs` | 3 теста → 2; `{}` перенесён в «неверное значение» | G1 |

## Новые якоря (тесты, названные в «где покрыто»)
| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `scripts/import-targets.test.ts`: «многострочный import — номер строки у спецификатора…», «динамический…», «побочный…», «export * from», «export { } from», «путь в строке и комментарии без импорта — не импорт», «пакет раннера — каталог раннера…», «npm-пакет и пакет с общим началом имени…» | удалённые строки форм обоих сканеров |
| `scripts/graph-id-set.test.ts`: «слова словаря…» | строки словаря в `call-classifier.test.ts` |
| `scripts/agent-gate.test.ts`: «корневой конфиг — полный check»; «не задано или неверное значение — DEFAULT_JOBS» | `scripts/` в планировщике; значение по умолчанию |
| `scripts/doc-links.test.ts`: «ограда задаёт символ и длину…» | «блок кода ``` не проверяется» |
| `scripts/pi-role.test.ts`: «потомки на любой глубине…» | «без потомков — пусто» |
| `scripts/subagent-gate.test.ts`: «зелёный — ответ субагента…» | «пропуск…» |
| `node_modules/dmg-core/src/cli/role.test.ts`: «pi — инструменты как есть, модель pi», «нарушение формата — ошибка с путём»; `main-oplog.test.ts`: «--json…», «каталога нет — код 2, каталог назван» | удалённые тесты `agents-sync`, `oplog` (пакетный код тот же: `dmg-core/cli`, `node_modules/.bin/dmg-core`) |

## Дыры, дубли вне границ, сомнения
- **Дыра:** `ImportTargets` не разбирает `require(...)` (регулярка берёт только `import`/`export … from`/`import()`), а бриф перечисляет `require` среди форм. Теста нет — пока нечего закреплять; если запрет должен ловить `require`, это правка кода, а не теста.
- **Дыра:** `AIService.getSummary` — ветка «пустой ответ → null + `console.error`» тестом не закрыта (успешный путь и ошибка API закрыты).
- **Дыра:** `-repo\.ts` в `DATA_FILE_RE` — мёртвая альтернатива (`[/.-]repo\.ts` уже совпадает с `-repo.ts`); тест её отличить не может. Прод-код, не трогал.
- **Дыра:** `.agents-core/dmg-*` без `roles/` (необязательная группа `(roles\/)?` в `isChecked`) не проверяется.
- Расхождения с разметкой (разметка ошибалась, оставлено): `doc-links` «ограда с отступом» (D2 — не дубль), `pm2-config` «запуск с --env production» (PM — `env_production` держит только он), `bot-only-commands` строка уведомлений и сообщества — отдельных тестов на источник нет (B1, B3 не роняют ничего: цель достижима несколькими путями; это не тест, а свойство данных).
- `course-service.test.ts: should parse course and generate output` — оставлен: проверяет запись `intro.md`, которой `should get parsed courses…` не касается. Оба теста пишут `test-w3s-data/` и `test-output/` в каталог пакета (не во временный) — вне пользы теста, правка автору (перевод на `TempDir`).
- Дубль вне границ: нет. `agent-trails.test.ts`, `trail-*`, `transcript-reader`, `update-stream-snapshot`, `ui-app-test-scanner`, `ui-file-names`, `mentor-role-scanner`, `domain-arch`, `arch-check`, `course-client`, `subagent-config`, `graph-id-set`, `sidebar-parser`, `markdown-converter`, `enrichment-service` — пересмотрены целиком, оставлены без правок (каждый тест держит свою ветку, разметка «оставить» подтверждена).
- Сомнение: `bot-only-commands` теперь не держит по одному тесту на каждый из трёх источников событий бота (уведомления, сообщество, темы потока) — только createStream (темы) и completeStudent (уведомления). Достаточно, пока нет требования «каждый источник по отдельности».

## Правки ревью

Прод-код не менялся; «падает до» — на HEAD со старыми тестами мутация проходит (по ревью), «после» — прогон правленого файла с мутацией, возврат копией.

| Тест | Что сделано | Мутация | Падает до | Падает после |
|---|---|---|---|---|
| `legacy-ui-import-scanner.test.ts` «токен bridge в середине имени через дефис» | возвращена строка `it.each` (`./x-bridge-controller`) | `.split('-').includes(BANNED_TOKEN)` → `.split('-')[0] === BANNED_TOKEN` | нет (18 pass) | да: 1 fail |
| `ui-app-test-scanner.test.ts` «файл не *.ui-app.test.ts — не проверяется» | в таблицу добавлены прод-файлы `*.scode.ts`, `*.ncode.ts` | `UI_TEST = /\.(ui-app\.test\|scode(\.test)?\|ncode(\.test)?)\.ts$/` | нет | да: 1 fail |
| `ui-code-scanner.test.ts` «frontend/app/src — правила канала не применяются» | новый `it`: выходы за каталог из `frontend/app/src` — не нарушение | `CHANNEL_ZONE` + `frontend\/app\/src\/` **вместе с** проверкой канала раньше `FRONT_ZONE` в `fileLines` (одна замена `CHANNEL_ZONE` без смены порядка эквивалентна: `FRONT_ZONE` проверяется первым) | нет | да: 1 fail |
| `agents-sync.test.ts` «pi: инструменты как есть, модель pi» | возвращён тест из базы | `role.renderEnv(env, …)` → `role.renderEnv('claude', …)` | нет | да: 1 fail |
| `subagent-gate.test.ts` «пропуск — ответ и причина пропуска, не ошибка» | возвращён тест из базы, плюс `toStartWith(answer)` | в `withGate` при «пропуск» вывод гейта не добавляется | нет | да: 1 fail |
