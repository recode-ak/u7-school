# Бриф среза: u7-layout / Фаза 5 — фронт: `dmg-ui` 0.6.0 и раскладка; патч `dmg-core` 0.8.1

Spec — [spec.md](../spec.md): Р-3, Р-4, Р-9, Р-10, Р-11, ФР-1, ФР-6…ФР-10, С-2, С-4. План — [plan.md](../plan.md): «Рамка», «Модели и усилие» (Ф5), «Фаза 5», «Решено без вопроса» п. 2, 6, 10, 13. Черновик — `dmg-tech-lead` (Opus), 2026-11-25, сверен с кодом на `fbe20e4`; пакеты — `dmg-ui` `v0.6.0` (`9577e0a`), `dmg-core` `v0.8.0` (`79c0e7e`). Источник новых задач — «Риски» и ревью брифа Ф4.

Скрипты и шаги брифа прогнаны на трёх чистых клонах (scratchpad `f5/repo` — прототип, `f5/repo2`, `f5/repo3` — повтор скриптами и патчами, деревья `repo2` и `repo3` после 5c совпали байт в байт); патч `dmg-core` — на клоне `f5/core`, его подъём — локальным тегом `v0.8.1` (`git+file://…/core.git#v0.8.1`):
- 5a (`f5-version.sh` + код и тесты 5a) — красный только `NM-01`: `dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check` (0 + 0), `gen:e2e` 5/5 зелёные, `bun test` 3679/1;
- 5b (`f5-move.sh`) — `53 R100, прочих: 0`;
- 5c (`f5-edit.sh` + код и тесты 5c) — `CI=true bun run check` зелёный, **3685 pass, 0 fail**, 361 файл, 16,8 с; новых `.snap` нет (`git ls-files '*.snap'` — 1, как в базе); `graph-diff --without presents` против Ф0 — 0 (195 узлов, 252 ребра; без флага — ровно 4 × `−presents`); капсула 8/8; `f3-deps.ts` — 16 × «ок»; `f5-biome-map.ts` — 50 файлов, 0 неожиданно снятых; `f5-mutations.ts` — 27 × «ок», (9) — «пробел» до 0.8.1;
- 0.8.1 (`dmg-core`: `bun run check` 2239/0, `bun run e2e` ok, `docs:covers --strict` чист; u7-school: `f5-core081.sh`) — `check` 3685/0, `f5-biome-map --all` — 967 файлов, 0 неожиданно снятых, мутации 28 × «ок» (9 — ARC-04), копия `dmg-core` одна.

**flash не нужен:** импорты (71 спецификатор в 24 файлах), пакеты, `workspaces`, `biome`, пути долга — скрипты оркестратора (deepseek.md §4.1). **`dmg-ui-author` не нужен:** видимое поведение не меняется (представления те же, снимок тот же). **`dmg-data-keeper` не нужен:** формат снимка беседы в `dmg-ui` 0.5.1 → 0.6.0 не менялся (расхождение 14), держит капсула. Стратегический вопрос один (В-1: тег и push `dmg-core` v0.8.1); дефект пакета новый один (Д-2, документ `dmg-ui`), Д-1 и В-1 Ф4 закрывает патч 0.8.1.

## Расхождения плана и spec с кодом

| # | Что | Где | Решение |
|---|---|---|---|
| 1 | План: «`ArchApp.layers` — автор в 5c». `UiGraphProvider` 0.6.0 требует `channels` (`tsc` TS2741) и объявляет слои фронта: без `ArchApp.layers` уже в 5a — 5 × ARC-13 «слой … без каталога» (`arch:check` красный, а промежуток допускает только `NM-01`) | `dmg-ui/packages/core/src/graph/ui-graph-provider.types.ts:18-22`; прогон 5a | **В 5a:** `layers` — от имён слоёв поставщиков (решение 3); места — каталоги назначения, файлов в них в 5a нет, нарушений нет. В 5c — только раннеры (решение 4) |
| 2 | План: «5a: файлы UI — Sonnet (`dmg-ui-author`)». Код 5a — обёртки реестров (`CodeLoaders.of(SchoolUiModuleDef)`, `ChatViews.of(SchoolUiModuleDef)`), сборки оболочки и вход графа; представления и код экранов не меняются, снимок превью тот же | `f5a-code.patch` | `dmg-ui-author` не вызывается; код 5a — «прототип брифа как реализация» (ловушки: превью и `ChatExamples` требуют сборку **набора** — `AppCodeLoaders.ofSet`, сборка приложения даёт отказ `ScreenPreview: загрузчики кода приложения openSchoolBot, а превью — набора openSchoolUi`; ARC-13 из п. 1; `gen:e2e` без поставщиков — п. 10) |
| 3 | План: «5c: flash — импорты и пакеты». Замены детерминированы картой переноса | `f5-imports.ts` | **Скрипт** (`f5-edit.sh`), flash не вызывается |
| 4 | Spec Р-9, D-OS-6, план («`testing` у `logic`»): «факты школы — `@u7-scl/fe-school/testing`». Потребителей вне пакета кода нет: граф 0.6.0 примеров не собирает (CH-01 — тест оболочки), тесты оболочки берут `TEST_SCHOOL` сборки (как сейчас превью, `open-school-bot.preview.test.ts:2`) | `school-facts.test-kit.ts:9-12` | Входа `/testing` нет; `school-facts.test-kit.ts` — рядом с `school-facts.types.ts` в `frontend/school/logic/src`. D-OS-7 уточняет D-OS-6 |
| 5 | План: «белый список набора в `biome` и `UiCodeScanner` снят (покрывают UI-28…UI-34)». Слои пакетов npm не проверяют (D-UI-117: «держит ревью»); ARC-14 ловит необъявленный пакет (`grammy`), но не подпуть объявленного (`dmg-ui/chat-ui` в нейтральном коде, `dmg-ui/server`, `dmg-ui/testing` в рабочем) и не `node:*` | `biome.json:117,149` (override D-OS-1); `ui-code-scanner.ts:26,40,110` | Пакеты проекта — слои (UI-28…UI-34) и ARC-14/15; **npm-часть остаётся** — три override D-OS-7 (решение 6). `UiCodeScanner`: белый список снят, запреты текста — и на описании и фронте (решение 7) |
| 6 | Карта линтера `monorepo` (`dmg-core`) знает только `platform/*/src`, `backend/*/src`, `runners/*/src`; `dmg-ui` своей карты не даёт. После переноса представления (были в `runners/*/src`) молча потеряли бы ARC-09, CODE-02, DOM-12, DOM-17 × 2, API-05, код экранов — ARC-09 и CODE-02 (были на `ui/*/src`) | `node_modules/dmg-core/src/cli/scaffold/lint-map.ts:65`; `biome.json:362,372` | **Скрипт** `f5-biome.ts`: шаблон `frontend/*/*/src…` рядом с каждым `runners/*/src…` карты (18 мест). **Д-2** (документ `dmg-ui`) |
| 7 | Критерий плана `rg "open-school-bot.views\|OpenSchoolCodes" scripts runners/u7-bot/src/ui/*.graph.ts`: `.` в шаблоне совпадает с `-`, а сборка представлений оболочки по `naming.md` §4 `dmg-ui` — `<имя>-views.ts` (`open-school-bot-views.ts`); данные теста сканера содержали `'../open-school-bot.views'` | `scripts/ui-code-scanner.test.ts:112` | Критерий — `rg -n "OpenSchoolCodes\|open-school-bot\.views\|assembly/school" …` (критерий 3) плюс мутация 4 (ARC-16 на сборке представлений); строка данных теста — `'../open-school-bot-views'` |
| 8 | Spec Р-10 и план: «оболочка — `runners/u7-bot/src/ui`» (критерий — `runners/u7-bot/src/ui/*.graph.ts`); в коде — `runners/u7-bot/src/ui/bot/` | 28 файлов и снимок | 5b: уровень `bot` снимается (`ui/bot/*` → `ui/*`); импорты — `f5-imports.ts`, комментарии и Места долга — `f5-edit.sh` |
| 9 | План п. 6: «мост ARC-16 снимается в Ф5 → фикстура фактов в описании». В 0.6.0 граф не собирает примеры (`examples` у `ChatGraphProvider` нет): `TEST_SCHOOL` входу графа не нужен вовсе | `open-school-bot.graph.ts:5,21-24` | Мост снимается в 5a целиком: импорт графа и `exports["./school"]` сборки (`runners/assembly/package.json:16`). `runners/assembly/src/school/index.ts` остаётся — вход каталога для `u7-app.ts:59` |
| 10 | `gen:e2e` копирует `platform/*` целиком (`gen-e2e.e2e.ts:30`): после 5c туда попал бы `platform/ui` (нужен `dmg-ui` вне `VENDORS`; в копии без поставщиков — единица без оси); каталог `ui/open-school/src` (`:85`) — место прежних раннеров | `gen-e2e.e2e.ts:30,85` | 5a: `OpenSchoolArch.at(копия, { def, providers: [] })` — граф параметром; 5c: `COPIED` — `platform/kernel`, `platform/domain`, `backend/*`; каталог копии — только `scripts` |
| 11 | Ревью Ф4: «`runners` — из `workspaces`, единица без оси — ошибка». В `workspaces` есть `authoring/*` (2 пакета, `@u7-scl/*` не импортируют) — по такому правилу им нужна ось | `package.json:54-60` | `authoring/*` — раннеры (CLI-процессы авторов): новых нарушений нет (мутации, `arch:check` 0). Т-5 |
| 12 | Задача: «патч 0.8.1 — CHANGELOG». У `dmg-core` CHANGELOG нет: релиз — `version` в `package.json`, коммит `chore(release)`, запись решения с «Что сломано» (`RELEASING.md`, `git show v0.6.4 --stat`) | `~/dev/tools/dmg/dmg-core` | D-112 (номер — по `numbering.md`: серия `D-NN` с D-102 — `dmg-core`, последняя D-111) |
| 13 | Задача: «`dmg-ui` 0.6.0 зависит от `dmg-core#v0.8.0` (git)». Это `devDependencies` (у потребителя не ставится); у потребителя — только `peerDependencies: dmg-core ^0.8.0` (`bun.lock` — запись `dmg-ui` с одними `peerDependencies`) | `dmg-ui/package.json` (v0.6.0) | При `#v0.8.1` копия `dmg-core` одна (проверено тегом на копии, критерий 12); патч `dmg-ui` не нужен |
| 14 | План: «сверка данных `dmg-data-keeper` (flash): снимок беседы 0.5.x читается в 0.6.0». Формат снимка не менялся: `git diff v0.5.1 v0.6.0 -- packages/chat-ui/src/conversation/conversation-snapshot.ts packages/chat-ui/src/conversation/conversation-store.types.ts` в репо `dmg-ui` — пусто; капсула 8/8 | `dmg-ui` | Сверка — критерием 6 (команда и капсула), роль не вызывается |
| 15 | Промежуток красного гейта «от 5a до конца 5c — только `NM-01`»: коммит переноса 5b по природе красный (`tsc` — 131 ошибка относительных импортов), как коммиты переноса Ф1–Ф3 | прогон 5b | Гейт — на коммитах 5a (только `NM-01`) и 5c (зелёный); 5b — только `git diff -M` (R100) |
| 16 | Копия репо без `data/fixtures` (не в git): 6 тестов падают ENOENT (как Ф4, расхождение 16) | — | Только для прогона на копии: `bun run seed:fixtures` в каталоге копии; в рабочем дереве не нужно |

**В план (оркестратору):** строка Ф5 «Модели и усилие» — 5a: код — прототип брифа, тесты — `dmg-test-designer` (Opus); 5c: импорты и пакеты — скрипт (flash не вызывается), код — прототип брифа, тесты — `dmg-test-designer` (Opus); патч `dmg-core` — тесты Opus, код Sonnet; `dmg-ui-author`, `dmg-data-keeper` не вызываются. Задача «Сверка данных» — критерием (расхождение 14). Критерий «`rg …`» — как критерий 3 брифа. «Решено без вопроса» п. 6 — мост снят без фикстуры (расхождение 9). Spec Р-9 — «факты школы — в пакете кода модуля, входа `/testing` нет» (расхождение 4).

## Границы

**Правятся (u7-school):**
- версия: `package.json` корня, `ui/open-school` (будущий `platform/ui`), `runners/u7-bot` (`dmg-ui#v0.6.0`), `bun.lock`; затем (0.8.1) 13 `package.json` с `dmg-core`, копии `dmg:sync`/`agents:sync` (`AGENTS.md`, `.agents-core/dmg-core-common.md`, `.agents-core/roles/dmg-*.md`, `.pi/skills/dmg-architecture/SKILL.md`);
- фронт: `ui/open-school/**` → `platform/ui/**`, `frontend/school/{logic,chat}/**` (новые `package.json`, `tsconfig.json`, `src/index.ts`); оболочка `runners/u7-bot/src/ui/**` (с `bot/` — уровнем выше); импорты переехавших файлов и их потребителей (`runners/u7-bot/src/{main.ts,bridge/*}`, `runners/u7-bot/tests/{helpers/bridge-world.ts,helpers/ui-chat-world.ts,fixtures/data-capsule/generate.ts}`, комментарии e2e-тестов);
- `runners/assembly/package.json` (`exports["./school"]` снят), `runners/u7-bot/package.json` (`@u7-scl/fe-school`, `@u7-scl/fe-school-chat`), корневой `package.json` (`workspaces`);
- проверки: `scripts/{domain-arch,arch-check,ui-code-scanner,gen-e2e.e2e,open-school.graph}.ts`, тесты `scripts/{domain-arch,arch-check,ui-code-scanner,lint-rules,ui-file-names,open-school.graph}.test.ts`; линтер — `biome.json`, `lint-fixtures/{platform/ui,frontend/school/logic,frontend/school/chat}/src/*`;
- долг: пути Мест `conductor/debt/{code,tests}.md` (C-DEBT-58, записи реестра тестов);
- документы (О-Д): `conductor/architecture/decisions.md` (D-OS-7; пометки D-OS-1, D-OS-6), `conductor/architecture/{rules,naming}.md`.

**Правятся (`dmg-core`, репо `~/dev/tools/dmg/dmg-core`):** `src/arch/layer-checker{,.test}.ts`, `src/cli/scaffold/lint-map.ts`, `src/cli/scaffold/project-scaffold{.e2e,.monorepo}.test.ts`, `docs/decisions.md` (D-112), `docs/reference/rules.md` (ARC-04, «Карта линтера»), `docs/concepts/layers.md` (§ «Между модулями»), `verified:` в `docs/{concepts/layers,concepts/manifests,guides/project}.md`, `package.json` (`0.8.1`). Тег и push — оркестратор после ответа В-1.

**Не трогать:**
- код экранов, представлений, манифестов и оболочки по существу (меняются реестры, сборки, вход графа, импорты), утверждения тестов бота и капсулы;
- `data/`, `graph.json`, капсулу (`runners/u7-bot/tests/fixtures/data-capsule/db`);
- `dmg-ui` (патч не нужен, расхождение 13); `.agents-core/roles/dmg-ui-author.md`, `.agents-core/common.md`, `AGENTS.md` (раздел «Архитектура»), `architecture/{index,agents,ui-manifests,...}.md`, `README.md` — Ф6 (ФР-11);
- `scripts/agent-gate.test.ts` (Т-10 брифа Ф4).

## Решения брифа

1. **Реестры на модуль, сборки — в оболочке** (D-UI-118). Код модуля — класс `SchoolCodes` (`school-codes.ts`, ООП проекта): `static of(facts: SchoolFacts): CodeLoaders` = `CodeLoaders.of(SchoolUiModuleDef, [4 × CodeLoader.screen(…, async () => new (await import('./explore-school/school-<x>.scode')).School<X>ScreenCode(facts))])`. Представления модуля — `schoolChatViews = ChatViews.of(SchoolUiModuleDef, [SchoolHubView, SchoolInfoView, SchoolReviewsView, SchoolCommunityView])` (`school-chat.views.ts`; имя коллекции — `NM-01`). Оболочка: `OpenSchoolBotCodes` (`open-school-bot-codes.ts`) — `of(facts): AppCodeLoaders` (приложение `openSchoolBot` — беседа) и `ofSet(facts): AppCodeLoaders` (набор — превью и примеры CH-01), реестры — `[SchoolCodes.of(facts)]`; `openSchoolBotViews = AppChatViews.of(OpenSchoolBotUiAppDef, [schoolChatViews])` (`open-school-bot-views.ts`). `OpenSchoolBot` (`open-school-bot.ts:51,53`) — `codes: OpenSchoolBotCodes.of(school)`, `views: openSchoolBotViews`.
2. **Вход графа — описание и файлы оболочки** (Р-4, D-UI-118): `open-school-bot.graph.ts` без `TEST_SCHOOL`, `ChatExamples`, `OpenSchoolCodes`, `openSchoolBotViews`; `UiGraphProvider({ set, apps, channels: OPEN_SCHOOL_CHANNELS })`; `ChatGraphProvider({ apps: [{ app, capabilities: TELEGRAM_CAPABILITIES, entryPoints, community }] })`. `OPEN_SCHOOL_CHANNELS: readonly UiChannelSpec[] = [{ name: 'chat' }]` — в `open-school-bot.const.ts` (план п. 2). CH-01 — тест сборки представлений (`open-school-bot-views.test.ts`: `new ExampleLimits(await ChatExamples.collect({ set: OpenSchoolUiSetDef, codes: OpenSchoolBotCodes.ofSet(TEST_SCHOOL) })).check(openSchoolBotViews, TELEGRAM_CAPABILITIES)` → `[]`).
3. **`OpenSchoolArch.at(root, graph = OpenSchoolGraph)`** (5a): `layers` — по именам слоёв поставщиков `graph.providers[*].layers?.()`: `ui` → `platform/ui/src`, `fe-app` → `frontend/app/src`, `fe-logic` → `frontend/{m}/logic/src`, `fe-<канал>` → `frontend/{m}/<канал>/src`, `<канал>-kit` → `frontend/<канал>-kit/src` (пакеты `monorepo`, `naming.md` §2 `dmg-ui`); иное имя — отказ «место слоя … не известно». Канал `telegram` поверх `chat` получит места сам.
4. **Раннеры — из `workspaces`** (5c, ревью Ф4): единица (каталог с `package.json` по шаблонам `workspaces`) в каталоге слоя (`gen`: `kernel`, `domain`, `backend`, `assembly`; слои поставщиков — часть места до `/src`, `{m}` — сегмент) — не раннер; под `runners/` или `authoring/` — раннер целиком; иначе — отказ `OpenSchoolArch: единица <dir> без оси — …`. На репо: `runners = [authoring/video-summarizer, authoring/w3school, runners/u7-bot]`.
5. **Раскладка — таблица 5b** (D-UI-119, критерии Р-8 трека `school-stories-form`): одна сторис `exploreSchool` и 4 экрана — папка `explore-school/` во всех трёх деревьях; в корне модуля описания — только `school.ui-module.ts`; корни зон кода и канала — вход `index.ts` и реестр.
6. **npm-список D-OS-7 в `biome`** (расхождение 5): три override вместо двух D-OS-1 — (а) `platform/ui/src/**`, `frontend/*/logic/src/**` без тестов: `**`, кроме `dmg-ui`, `dmg-core`, `valibot`, `@u7-scl/**`, относительных; (б) `frontend/*/chat/src/**` без тестов: то же и `dmg-ui/chat-ui`; (в) тесты обеих зон: то же и `bun:test`, `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-ui/chat-ui`, `dmg-ui/chat-ui/testing`, `dmg-core/testing`. Сообщения — с ID `D-OS-7`.
7. **`UiCodeScanner`** (5c): зона пакета набора `ui/<p>/src` с белым списком снимается; новая зона `FRONT_ZONE` (`platform/ui/src/**`, `frontend/<m>/<зона>/src/**`) — только запреты текста (`MdText`, `init(resolve`, `x!:`, `AsyncLocalStorage`); канал оболочки `runners/<r>/src/ui/` — как был (прежний UI, выход за каталог, тест и `tests/`). `TEST_ENTRIES`, `PACKAGE_ENTRIES`, `DOMAIN_MODULE_ENTRY`, `packageImports`, `packageAllows`, `inside` — сняты. Шапка — 5 строк + `@see` (CODE-04).
8. **Патч `dmg-core` 0.8.1 (D-112)** — в репо пакета, до 5a (тег — по ответу В-1), подъём у потребителя — после 5c (`f5-core081.sh`):
   - `LayerChecker`: модуль слоя по модулям → корень своего слоя (`from.layer === to.layer`, `perModule`, `from.module` есть, `to.module` нет) — нарушение с ID доступа слоя к себе (у домена — ARC-04), иначе ID слоя: `<файл> (domain) импортирует корень слоя domain — соседние модули видны только через их contract.ts и по dependsOn: <spec>`; проверка — до «свой слой свободен»;
   - `LintMap`: `NOT_TESTS` — `!**/*.test.ts`, `!**/*.fixture.ts`, `!**/*.test-kit.ts` у каждой строки (тестовый код D-70, как `SourceScan`).
   У потребителя: строки карты в `biome.json` (16, последний шаблон — `!**/*.test.ts`) — с двумя новыми исключениями, обход TST-07 Ф4 снят; мутация 9 — «ок» (ARC-04).
9. **Проверки и правки — скрипты оркестратора**, суждение — роли: `f5-version.sh`, `f5-move.sh`, `f5-edit.sh` (+ `f5-imports.ts`, `f5-biome.ts`), `f5-core081.sh`; проверки — `f5-biome-map.ts`, `f5-mutations.ts`, `f3-deps.ts` (бриф Ф3, без изменений).

## Шаги

Порядок — пять линейных шагов: **(0)** патч `dmg-core` 0.8.1 в репо пакета и вопрос В-1 → **(5a)** API `dmg-ui` 0.6.0 в старых каталогах → **(5b)** перенос `git mv` → **(5c)** пакеты, слои, проверки → **(0.8.1)** подъём тега, если на В-1 есть ответ. Коммиты u7-school: 5a, 5b, 5c, 0.8.1, документы.

| # | Кто | Что |
|---|---|---|
| 0.1 | `dmg-test-designer` (Opus, high), в `~/dev/tools/dmg/dmg-core` | Т-П1, Т-П2 (ниже) — red до 0.2 |
| 0.2 | автор (Sonnet) в репо пакета | О-П1…О-П3: код из `0001-…patch` (код без тестов) поверх red; `bun run check` (2239/0), `bun run e2e`, `bun run docs:impact src/arch/layer-checker.ts src/cli/scaffold/lint-map.ts` → `verified:` (как `0002-…patch`), `bun run docs:covers --strict` чист. Коммиты `fix(arch): D-112 — модуль → корень домена ARC-04; карта линтера без тестового кода`, `docs: verified …`; **без тега** |
| 0.3 | оркестратор | вопрос В-1 (`herald ask` **без таймаута** — push); работа идёт дальше, ответ ждёт шаг 5 |
| 1 | оркестратор | 5a, версия: `bash f5-version.sh .` → «версия: 4 файлов; dmg-ui 0.6.0»; `tsc` — 17 ошибок (ожидаемо). Без коммита |
| 2 | `dmg-test-designer` (Opus, high) | Т-1…Т-5 (5a): red до шага 3 |
| 3 | оркестратор | код 5a — `git apply f5a-code.patch` (прототип брифа, ловушки — расхождение 2); автор Sonnet — только при расхождении патча с тестами. Гейт 5a: красный только `NM-01` (`bun test` 3680 pass / 1 fail — с тестом слоёв из Т-4; на прототипе, где он был в 5c, — 3679/1); `dmg:check`, `agents:check`, `lint`, `tslint`, `arch:check`, `gen:e2e` зелёные. Коммит `refactor(ui): Ф5a — dmg-ui 0.6.0: реестры на модуль, сборки оболочки, каналы графа, CH-01 тестом, мост ARC-16 снят` |
| 4 | оркестратор | 5b: `bash f5-move.sh .` → «перенос: 53 R100, прочих: 0»; коммит `refactor(layout): Ф5b — перенос фронта: platform/ui, frontend/school/{logic,chat}, оболочка src/ui (git mv)`. Гейт не гоняется (расхождение 15) |
| 5 | оркестратор | 5c: `bash f5-edit.sh . <scripts> HEAD` → «правки: 44 файлов» (`f5-imports`: 71 спецификатор в 24 файлах; `f5-biome`: 24 override) |
| 6 | `dmg-test-designer` (Opus, high) | Т-6…Т-9 (5c): red до шага 7 |
| 7 | оркестратор | код 5c — `git apply f5c-code.patch`; гейт (критерии 1–11); `bun f5-biome-map.ts . <коммит 5b>` → 50/0; `bun f5-mutations.ts .` → 0 промахов (9 — пробел); `bun f3-deps.ts .` → 16 × «ок». Коммит `refactor(layout): Ф5c — пакеты фронта @u7-scl/fe-school{,-chat}, слои и раннеры OpenSchoolArch из workspaces, biome D-OS-7, UiCodeScanner без белого списка`; строки TST-08 — `summary.md` |
| 8 | оркестратор | если В-1 = A: тег `v0.8.1` и push в репо пакета; `bash f5-core081.sh .` → «biome: строк карты 16», «dmg-core 0.8.1: 24 файлов»; гейт; `bun f5-biome-map.ts . <коммит 5c> --all` → 967/0; мутации — 9 «ок». Коммит `chore(deps): dmg-core 0.8.1 — модуль → корень домена ARC-04, карта линтера без тестового кода (D-112)` с SHA пакета. Нет ответа — шаг уходит в начало Ф8 (В-1, «без ответа») |
| 9 | оркестратор | документы О-Д (тексты — ниже), `bun run agents:sync`; коммит `docs(layout): Ф5 — D-OS-7 фронт, правила и раскладка` |
| 10 | `dmg-reviewer` (Opus, high) | diff 5a+5c (5b — только `git diff -M --stat`); таблица TST-08 против мутаций; `f5-biome-map.ts`; критерии; диф патча `dmg-core` |

**Вариант «прототип брифа как реализация»** (`agents.md` §10) берётся для 5a, 5c и патча: код полностью задан брифом и проверен на трёх клонах, а у 5a автор шёл бы не меньше двух кругов (три ловушки — расхождение 2). Тесты пишет `dmg-test-designer` независимо (патч тестов не читает); механическая подгонка тестов под API 0.6.0 (`RuntimeKit` одним аргументом, `ofSet` в превью, `channels` в сцене `arch-check`) — его же, по Т-1. Патч тестов прототипа (`f5a-tests.patch`, `f5c-tests.patch`, тесты в `0001-…patch`) — эталон для сверки отчёта, не для наложения.

### Шаг 0.1 — `dmg-test-designer`: red-тесты патча `dmg-core`

- **Т-П1. `src/arch/layer-checker.test.ts`** — «модуль → корень домена — ARC-04 (D-112)»: фикстура слоя с `domain/beta/note/note.ar.ts`, импорт `../../fixture.app` (корень слоя `domain`) → одна строка `ARC-04: … (domain) импортирует корень слоя domain — соседние модули видны только через их contract.ts и по dependsOn: ../../fixture.app`; файл корня слоя → свой модуль — без нарушения (прежнее поведение). Red: нарушения нет.
- **Т-П2. `src/cli/scaffold/project-scaffold.e2e.test.ts`** — случаи «карта линтера … срабатывает»: `backend/v/src/a/uc/do-uc.fixture.ts` и `backend/v/src/a/a.test-kit.ts` с `import … from 'dmg-core/testing'` → `ids: []`; `project-scaffold.monorepo.test.ts` — закреплённые `includes` карты с `!**/*.fixture.ts`, `!**/*.test-kit.ts`. Red: TST-07 на обоих файлах; ожидание `includes` не совпадает.

### Шаг 2 — `dmg-test-designer`: red-тесты 5a

- **Т-1. API 0.6.0 в существующих тестах** (переписаны, утверждения прежние):
  - 4 × `ui/open-school/src/school/school-<x>.scode.test.ts` — `new RuntimeKit(AppCodeLoaders.ofSet(OpenSchoolUiSetDef, [SchoolCodes.of(facts)]))` вместо двух аргументов;
  - `open-school-bot.preview.test.ts` — `codes = () => OpenSchoolBotCodes.ofSet(TEST_SCHOOL)`;
  - `scripts/arch-check.test.ts:76` — сцены UI-правил: `UiGraphProvider({ …, channels: [{ name: 'chat' }] })`.
- **Т-2. CH-01 — тест сборки представлений** `runners/u7-bot/src/ui/bot/open-school-bot-views.test.ts` (новый): решение 2 → `[]`. Red: `openSchoolBotViews` — не `AppChatViews`, `OpenSchoolBotCodes` нет.
- **Т-3. `scripts/open-school.graph.test.ts:74`** — тест «presents» удалить (ребра нет в 0.6.0; полноту представлений держит конструктор `ChatViews.of`, UI-06 — мутация 27).
- **Т-4. `scripts/domain-arch.test.ts`** — «каталоги слоёв фронта — по именам слоёв поставщиков»: `DomainArch.layers` → `{ ui: [<ROOT>/platform/ui/src], 'fe-app': [<ROOT>/frontend/app/src], 'fe-logic': [<ROOT>/frontend/{m}/logic/src], 'fe-chat': [<ROOT>/frontend/{m}/chat/src], 'chat-kit': [<ROOT>/frontend/chat-kit/src] }`. Red: `layers` нет. (На прототипе тест лежит в `f5c-tests.patch` — по смыслу 5a.)
- **Т-5. `scripts/ui-file-names.test.ts` — NM-01 на новую раскладку** (`UiNamesLayout` 0.6.0): `LAYOUT = { ui: 'platform/ui/src', logic: 'frontend/{m}/logic/src', channels: ['frontend/{m}/chat/src'], shells: ['runners/u7-bot/src/ui', 'runners/u7-bot/src/bridge'] }`; файлы — `Bun.Glob('<dir>/**/*.ts').scanSync(ROOT)` по `['platform/ui/src', 'frontend', 'runners/u7-bot/src/ui', 'runners/u7-bot/src/bridge']` (glob с `{…/…}` в Bun не работает); ожидание `[]`. **Красный до 5c** — единственный допустимый (каталогов ещё нет: зона без файлов — нарушение).

### Шаг 6 — `dmg-test-designer`: red-тесты 5c

- **Т-6. `scripts/domain-arch.test.ts`** (5 + 1 из Т-4 → 8):
  - мини-монорепо: `platform/ui` (`@u7-scl/ui`, `exports {'.'}`) вместо `ui/open-school`; `runners/assembly` — `exports` только `'.'`, без `src/school/index.ts`; `runners/u7-bot/src/ui/g.graph.ts` → `@u7-scl/assembly`, `@u7-scl/ui`; `scripts/open-school.graph.ts` → `../runners/u7-bot/src/ui/g.graph`; `workspaces` — из репо;
  - ARC-16 — «…через вход сборки, но не через описание `@u7-scl/ui`» (строка прежняя, одна);
  - новый: `app.runners` → `[<proj>/runners/u7-bot]` (раннеры из `workspaces`; сборка и описание — слои);
  - новый `describe('OpenSchoolArch: единица без оси')`: `Monorepo` с единицей `platform/zz` → `rejects.toThrow('единица platform/zz без оси')`.
  Red: `runners` — прежний список (`ui/open-school/src`), отказа нет.
- **Т-7. `scripts/ui-code-scanner.test.ts`** (14 → 12): снять 3 теста белого списка пакета набора (запрещённые импорты, разрешённые, тестовые входы); многострочный разбор — на файле канала (`../../../core/x`, `../../../controllers/y` → 2 строки); запреты текста — циклом по `[CHANNEL, UI, FRONT]`, `UI = platform/ui/src/school/explore-school/a.ts`, `FRONT = frontend/school/chat/src/explore-school/a.view.ts`; строка данных `'../open-school-bot.views'` → `'../open-school-bot-views'` (расхождение 7). Red: `FRONT` без нарушений.
- **Т-8. Фикстуры линтера** (36 → 40), `lint-rules.test.ts` — шаблон сообщения с `D-OS`:
  - `lint-fixtures/frontend/school/logic/src/d-os-7.ts.txt` — `import … from 'dmg-ui/chat-ui'` → D-OS-7;
  - `lint-fixtures/frontend/school/chat/src/d-os-7.ts.txt` — `dmg-ui/tg-bot` → D-OS-7;
  - `lint-fixtures/platform/ui/src/d-os-7.test.ts.txt` — `node:fs` в тесте → D-OS-7;
  - `lint-fixtures/frontend/school/chat/src/arc-09.ts.txt` — `process.env.BOT_TOKEN` → ARC-09 (карта на `frontend/*/*/src`).
  Red: override D-OS-7 нет (до `f5-biome.ts` — шаг 5 их уже ставит; тогда red — только по `D-OS` в шаблоне сообщения).
- **Т-9. Сверка таблицы TST-08** с удалёнными тестами: у каждого — строка; непокрытое — эскалация.

## Было → станет

**Перенос (5b, `f5-move.sh`, 53 R100)**

| Было | Станет |
|---|---|
| `ui/open-school/{package.json,tsconfig.json,src/index.ts,src/open-school-ui.set.ts}` | `platform/ui/…` (те же имена) |
| `ui/open-school/src/school/school.ui-module.ts` | `platform/ui/src/school/school.ui-module.ts` |
| `ui/open-school/src/school/{explore-school.story,school-{hub,info,reviews,community}.screen}.ts` | `platform/ui/src/school/explore-school/…` |
| `ui/open-school/src/open-school-codes.ts` | `frontend/school/logic/src/school-codes.ts` |
| `ui/open-school/src/school/school-facts.{types,test-kit}.ts` | `frontend/school/logic/src/…` |
| `ui/open-school/src/school/school-<x>.scode{,.test}.ts` (8) | `frontend/school/logic/src/explore-school/…` |
| `runners/u7-bot/src/ui/bot/open-school-bot.views.ts` (в 5a — реестр модуля) | `frontend/school/chat/src/school-chat.views.ts` |
| `runners/u7-bot/src/ui/bot/school/school-<x>.view.ts` (4) | `frontend/school/chat/src/explore-school/…` |
| `runners/u7-bot/src/ui/bot/*` (28 и `__snapshots__/`) | `runners/u7-bot/src/ui/*` |

**Код (5a)**

| Файл:строка | Было | Станет |
|---|---|---|
| 3 `package.json` (`:21` бота и др.) | `dmg-ui.git#v0.5.1` | `#v0.6.0` |
| `ui/open-school/src/open-school-codes.ts` | `OpenSchoolCodes` — `CodeLoaders` набора | `SchoolCodes.of(facts)` — `CodeLoaders.of(SchoolUiModuleDef, …)` (решение 1) |
| `runners/u7-bot/src/ui/bot/open-school-bot.views.ts` | `ChatViews` набора | `schoolChatViews = ChatViews.of(SchoolUiModuleDef, […])` |
| — | — | `open-school-bot-codes.ts` (`OpenSchoolBotCodes.of/ofSet`), `open-school-bot-views.ts` (`AppChatViews.of`) |
| `open-school-bot.const.ts` | — | `OPEN_SCHOOL_CHANNELS` |
| `open-school-bot.graph.ts:5,21-24` | `TEST_SCHOOL` моста, `views`, `examples` | решение 2 |
| `open-school-bot.ts:51,53` | `OpenSchoolCodes`, представления набора | `OpenSchoolBotCodes.of(school)`, `openSchoolBotViews` |
| `runners/assembly/package.json:16` | `"./school"` | снят (мост ARC-16) |
| `scripts/domain-arch.ts:31` | `at(root)`, без `layers` | `at(root, graph)`, `layers` (решение 3); `runners` прежние |
| `scripts/gen-e2e.e2e.ts` | `OpenSchoolArch.at(копия)` | `at(копия, { def, providers: [] })` |

**Пакеты и проверки (5c)**

| Файл:строка | Было | Станет |
|---|---|---|
| `package.json:58` `workspaces` | `ui/*` | `frontend/*/*` |
| `frontend/school/logic/package.json` | — | `@u7-scl/fe-school`: `@u7-scl/domain`, `@u7-scl/ui`, `dmg-core`, `dmg-ui`; `exports {'.'}` |
| `frontend/school/chat/package.json` | — | `@u7-scl/fe-school-chat`: `@u7-scl/domain`, `@u7-scl/kernel`, `@u7-scl/ui`, `dmg-ui` |
| `platform/ui/package.json` | `dmg-core` | снят (кода нет; ARC-14 обратного не проверяет — `f3-deps.ts`) |
| `platform/ui/src/index.ts` | Def и реестр кода | только Def |
| `runners/u7-bot/package.json` | — | `@u7-scl/fe-school`, `@u7-scl/fe-school-chat` |
| `scripts/domain-arch.ts` | `runners` списком | из `workspaces` (решение 4) |
| `scripts/ui-code-scanner.ts:26,40,110` | зона пакета набора, белый список | `FRONT_ZONE`, только запреты текста (решение 7) |
| `scripts/gen-e2e.e2e.ts:30,85` | `platform/*`; каталог `ui/open-school/src` | `platform/kernel`, `platform/domain`, `backend/*`; только `scripts` |
| `scripts/arch-check.ts:26` | долг: `{platform,backend,authoring,runners,ui}/*/src/**/*.ts` | `{platform,backend,authoring,runners}/*/src/**/*.ts` + `frontend/*/*/src/**/*.ts` |
| `conductor/debt/{code,tests}.md` | Места `runners/u7-bot/src/ui/bot/…`, `ui/open-school/…` | новые пути |

**Линтер** (`biome.json`: 23 override → 24)

| Было | Станет |
|---|---|
| `:117,149` — D-OS-1 белый список набора (код и тесты) | три override D-OS-7 (решение 6) |
| `:362,372` — ARC-09 и CODE-02 с `ui/*/src/**` | без `ui/*/src/**`; у 18 шаблонов `runners/*/src…` — пара `frontend/*/*/src…` |
| бот `noNonNullAssertion: off` на `runners/u7-bot/**` | у представлений во `frontend/*/chat` правило снова действует (`!` в них нет — `lint` чист) |

`f5-biome-map.ts` (50 переехавших файлов, до → после): снято только D-OS-1 (описание и код) и `noNonNullAssertion=off` (канал) — ожидаемо; добавлено D-OS-7.

## Сохраняемое поведение

- Бот, данные, граф, капсула — без изменений: экраны, представления, тексты, кнопки те же; утверждения тестов бота меняются только в CH-01 (новый тест) — `git diff <5b> <5c> -- 'runners/u7-bot/**/*.test.ts' | grep '^[-+].*expect('` → пусто; снимок превью тот же (`.snap` не новый, `CI=true`).
- Граф: `graph-diff --without presents` против Ф0 — 0 (195 узлов, 252 ребра); без флага — ровно 4 × `−presents` (ребро снято в 0.6.0, D-UI-118).
- Формат снимка беседы — тот же (расхождение 14); капсула 8/8.
- `arch:check` строже: слои фронта (UI-28…UI-34), раннеры из `workspaces`; пробел — только (9) до 0.8.1.
- **Тесты, закрепляющие состав:**
  - `scripts/ui-file-names.test.ts` — раскладка NM-01 (Т-5);
  - `scripts/domain-arch.test.ts` — `layout`, `layers`, `runners` (Т-4, Т-6);
  - `scripts/lint-rules.test.ts` — число тестов = число фикстур (36 → 40);
  - `scripts/open-school.graph.test.ts` — узлы UI (−1 тест `presents`);
  - `scripts/arch-check.test.ts:76` — сцена UI с `channels`;
  - `runners/u7-bot/src/ui/open-school-bot.ui-app.test.ts`, `open-school-bot-screens.test.ts` — состав приложения и экранов (не меняются).

**Судьба тестов (TST-08)** — мутации `f5-mutations.ts` (номер в скобках)

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `open-school.graph.test.ts:74` «представления — ребро presents» | удалён | ребра нет в 0.6.0; полнота представлений модуля — конструктор `ChatViews.of` (UI-06, 27) |
| — | новый | `open-school-bot-views.test.ts`: CH-01 (перенесён из графа: `ChatGraphProvider` 0.6.0 примеров не собирает; 26) |
| `ui-code-scanner`: «пакет набора — запрещённые импорты» | удалён | пакеты проекта — UI-28 (20), UI-30 (21), UI-31 (22), UI-34 (23), ARC-14/15; подпуть бота — TS2307 (15); npm — lint D-OS-7 (фикстуры Т-8) |
| `ui-code-scanner`: «пакет набора — разрешённые импорты» | удалён | настоящий код фронта — `arch:check` и `lint` чисты |
| `ui-code-scanner`: «тестовые входы в тестах пакета» | удалён | override тестов D-OS-7 (фикстура `platform/ui/src/d-os-7.test.ts`) |
| `ui-code-scanner`: многострочный разбор (на пакете набора) | переписан | тот же разбор — на файле канала |
| `ui-code-scanner`: запреты текста | переписан (+1) | циклом по трём зонам (канал, описание, фронт) |
| `domain-arch`: мини-монорепо, ARC-16 через мост | переписаны | `platform/ui`, мост снят (Т-6) |
| — | новые | `domain-arch`: слои (Т-4), раннеры из `workspaces`, единица без оси (Т-6; 25); `lint-rules`: 4 фикстуры (Т-8); kernel → домен — мутация (19), не тест |

Итог: **3680 → 3685** (−1 граф, +1 CH-01; сканер −3 +1; `domain-arch` +3; `lint-rules` +4). Рост без нового поведения объяснён: CH-01 — перенос, `domain-arch` и фикстуры — новые проверки (слои, раннеры, D-OS-7).

## Внешние зависимости

- `dmg-ui` 0.6.0 (`9577e0a`): `UiGraphProvider({ set, apps, channels })` и `layers()` (`packages/core/src/graph/ui-graph-provider.types.ts:18-22`), `CodeLoaders.of`, `AppCodeLoaders.of/ofSet`, `ChatViews.of`, `AppChatViews.of/ofSet`, `RuntimeKit(codes)`, `ScreenPreview`/`ExamplePreview` (сборка набора), `ExampleLimits` и `ChatExamples.collect` (`dmg-ui/chat-ui/testing`), `UiNamesLayout`, `UiChannelSpec` (`dmg-ui/graph`); D-UI-117…D-UI-119 пакета. Формат `ConversationSnapshot` — как 0.5.1.
- `dmg-core` 0.8.0: `ArchApp.layers`, `GenLayout.read(root).dirs()`, `LayerChecker`, `UnitChecker`, `Monorepo`; 0.8.1 — `LayerChecker` (корень слоя), `LintMap` (D-112).
- Bun 1.4.4: `workspaces` с `frontend/*/*` (двухуровневый шаблон) — установка и ссылки `@u7-scl/fe-*` проверены; `Bun.Glob` с `{a/b,c}` — не работает (Т-5).
- Новых `dependsOn`, межмодульных вызовов, контрактов нет. Новых npm-зависимостей нет (пакеты фронта — `workspace:*` и те же теги).

## Решённые вопросы

Стратегический — один (В-1). Тактические:

- **Т-1. Прототип как реализация для 5a, 5c, патча; тесты — независимо** (`agents.md` §10). *Переиграть:* автор Opus по TDD.
- **Т-2. `dmg-ui-author` и `dmg-data-keeper` не вызываются; flash не вызывается** (расхождения 2, 3, 14). *Переиграть:* роль по строке плана.
- **Т-3. Входа `@u7-scl/fe-school/testing` нет** (расхождение 4). *Переиграть:* `exports["./testing"]` и `TEST_SCHOOL` оболочки оттуда — при втором потребителе.
- **Т-4. Слои — в 5a** (расхождение 1). *Переиграть:* —
- **Т-5. `authoring/*` — раннеры** (расхождение 11). *Переиграть:* отдельная ось утилит (`OpenSchoolArch` — без `authoring/` в `RUNNER_DIRS` и отказ).
- **Т-6. Уровень `ui/bot` снят** (расхождение 8). *Переиграть:* `src/ui/bot/` — 1 строка `f5-move.sh`, `LAYOUT.shells`.
- **Т-7. npm-список — D-OS-7 lint** (решение 6). *Переиграть:* снять три override — держит ревью.
- **Т-8. Карта линтера на `frontend/*/*/src`** (расхождение 6, Д-2). *Переиграть:* после строки карты в `dmg-ui` — шаблоны оттуда.
- **Т-9. Мост ARC-16 снят без фикстуры** (расхождение 9). *Переиграть:* —
- **Т-10. Коммиты 5a / 5b / 5c / 0.8.1 / документы** (расхождение 15). *Переиграть:* 5a+5b+5c одним коммитом (тогда `git log --follow` теряет R100 при правках).
- **Т-11. Факты школы в превью и CH-01 — `TEST_SCHOOL` сборки** (как превью сейчас). *Переиграть:* `schoolFactsFixture()` кода модуля.

**В план и spec (оркестратору):** см. абзац под таблицей расхождений; Ф6 — `AGENTS.md` (`ui/*` → фронт), `architecture/index.md`, роль `dmg-ui-author`, `common.md`, скил — по D-OS-7.

## Стратегические вопросы

**В-1. Тег и push `dmg-core` v0.8.1** (патч D-112 готов в репо пакета, шаг 0.2).
- *Для кого важно:* платформа (правило «модуль не видит корень домена» и карта линтера без ложных TST-07 — для любого проекта на `dmg-core`); программист (машина ловит `AppDef` из модуля — мутация 9; обход TST-07 в `biome.json` проекта снят).
- *Что делает патч:* `LayerChecker` — импорт корня своего слоя из модуля — ARC-04; карта линтера — без `*.fixture.ts`, `*.test-kit.ts`. Ломает только код, нарушающий ARC-04 (у u7-school таких мест нет — `arch:check` 0).
- *Варианты:*
  - **A (рекомендую)** — тег `v0.8.1` и push в `recode-ak/dmg-core`, подъём в Ф5 (шаг 8; 24 файла, 3685 тестов, мутация 9 — «ок»);
  - B — коммит без тега до Ф8: u7-school на 0.8.0, мутация 9 — пробел, обход TST-07 остаётся; подъём — в начале Ф8 вместе с выкаткой.
- *Без ответа:* push — без таймаута (правило: push только по ответу); фаза закрывается без шага 8 (вариант B до ответа), шаг 8 — первым в Ф6 или Ф8, когда ответ придёт.

## Дефекты пакета

**Д-2 (`dmg-ui`, документ). Раскладка фронта не говорит, что проекту нужна карта линтера на `frontend/*/*/src`.**
- *Симптом:* после переноса представлений из `runners/*/src` во `frontend/*/chat/src` карта `monorepo` `dmg-core` (только `platform/*/src`, `backend/*/src`, `runners/*/src` — `lint-map.ts:65`) молча снимает с них ARC-09, CODE-02, DOM-12, DOM-17, API-05 (расхождение 6).
- *Место:* `dmg-ui` `docs/guides/` (раскладка `monorepo`, D-UI-117) и `naming.md` §2 — нет строки о линтере; `dmg-core` `LintMap` фронта не знает (ему и не нужно — фронт объявляет `dmg-ui`).
- *Правка (Ф7 или трек пакета):* строка в гайде `dmg-ui`: «карта линтера проекта — шаблоны `frontend/*/*/src` рядом с `runners/*/src`» или карта фронта в `dmg-ui` (`LintMap.front`). В проекте сейчас — `f5-biome.ts` (18 шаблонов).

Д-1 и В-1 Ф4 закрывает D-112 (0.8.1).

## Правила (ID `rules.md`)

`dmg-ui` 0.6.0: UI-06, UI-28…UI-34, CH-01 (`ExampleLimits`), NM-01; D-UI-117…D-UI-119. `dmg-core` 0.8.0/0.8.1: ARC-02, ARC-04 (D-112), ARC-08, ARC-09, ARC-12, ARC-13…16, CODE-02, CODE-04, TST-06, TST-07, TST-08; D-70, D-107, D-108, D-111, D-112.

Проект: D-OS-7 (новое, заменяет D-OS-1), D-OS-5, D-OS-6 (уточняется); `conductor/architecture/rules.md` — строки ниже.

## Тексты документов (О-Д; вписывает оркестратор, шаг 9)

**`conductor/architecture/decisions.md` — после D-OS-6:**

```
**D-OS-7. Фронт — описание `platform/ui` (`@u7-scl/ui`), код и каналы модулей — `frontend/<m>/<зона>` (`@u7-scl/fe-<m>`, `@u7-scl/fe-<m>-<канал>`); сборки — в оболочке раннера.** Заменяет D-OS-1; опирается на D-OS-2 (форма `monorepo`) и D-UI-117…D-UI-119 пакета `dmg-ui` 0.6.0; уточняет D-OS-6 (факты школы).
- Описание `platform/ui/src`: Def набора, UI-модулей, сторис и экранов; кода нет. Код модуля — `frontend/<m>/logic/src` (`@u7-scl/fe-<m>`: реестр `<M>Codes.of(facts)`, код экранов, тип и тестовые данные сборки); канал — `frontend/<m>/chat/src` (`@u7-scl/fe-<m>-chat`: реестр `<m>ChatViews`, представления). Папка сторис — в каждом из трёх деревьев.
- Оболочка канала — `runners/<r>/src/ui/` (без уровня `bot/`): приложение UI, точки входа, сборки `AppCodeLoaders`/`AppChatViews` (приложения — беседа; набора — превью и CH-01), вход графа. Факты школы — данными при сборке кода (`TEST_SCHOOL` сборки в тестах оболочки); входа `@u7-scl/fe-<m>/testing` нет, пока потребитель один.
- Проверяют: слои фронта `dmg-ui` (UI-28…UI-34) и единицы (ARC-14…16) — `arch:check` (`OpenSchoolArch.layers` — по слоям поставщиков, `runners` — единицы `workspaces` под `runners/`, `authoring/`; единица без оси — отказ); npm-импорты — lint D-OS-7 (описание и код — `dmg-ui`, `dmg-core`, `valibot`, `@u7-scl/*`, свои файлы; канал — ещё `dmg-ui/chat-ui`; тесты — ещё `bun:test` и тестовые входы `dmg-ui`, `dmg-core`): слои пакетов npm не проверяют; запреты текста и прежний UI каналу оболочки — `UiCodeScanner`; карта линтера — и на `frontend/*/*/src` (Д-2 брифа Ф5).
- *Почему:* экраны и код одни для всех каналов, канал модуля переносится в другой раннер без оболочки; граф видит описание и оболочку, а не реализации (ARC-16, мост снят).
- *Сценарии:* GR-UI-01 — второй канал (`web`) добавляет `frontend/<m>/web` и оболочку своего раннера, описание и код не меняются; GR-UI-02 — раннер бота уходит с оболочкой, модули фронта остаются.
- *Цена:* три пакета на модуль вместо одного набора; npm-список — в `biome.json` проекта, не в пакете.
- *Отвергнуто:* набор целиком в `ui/<приложение>` (D-OS-1) — канал жил в раннере, код и описание в одном пакете (UI-28 нарушен); белый список `UiCodeScanner` — дубль слоёв.
- *Переиграть:* вход `/testing` кода модуля — при втором потребителе фактов; npm-список — в пакет `dmg-ui`, если появится.

orchestrator (spec трека `u7-layout`, Р-9…Р-11, ФР-6…ФР-10), 2026-11-25.
```

`D-OS-1` — в конец абзаца: `*Заменено D-OS-7 (2026-11-25, трек u7-layout Ф5).*`; `D-OS-6`, пункт «Фикстуры домена…» — `факты школы — тестовые данные кода модуля (`frontend/school/logic/src/school-facts.test-kit.ts`), входа `/testing` нет (D-OS-7)`.

**`conductor/architecture/rules.md`:**
- `:15` «Что блокирует»: «пакеты набора UI и канал на `dmg-ui`» → «описание и пакеты фронта (`platform/ui`, `frontend/*/*`) и оболочка канала»; добавить «UI-28…UI-34 — `arch:check` (слои `dmg-ui`)»;
- `:23` ARC-04: «пакету набора UI `ui/*` — тоже, плюс корень `@u7-scl/domain`» → «фронту (`platform/ui`, `frontend/*/*`) — тоже, плюс корень `@u7-scl/domain`»; хвост «`arch:check` 0.8.0 этого не ловит (пробел…)» → «ARC-04, `LayerChecker` `dmg-core` 0.8.1 (D-112)» — только после шага 8;
- `:26` ARC-08: «`runners/u7-bot` целиком … и пока пакет набора UI `ui/open-school/src`» → «единицы `workspaces` под `runners/`, `authoring/` целиком (`OpenSchoolArch.runners`, D-OS-7); единица без оси — отказ `arch:check`»;
- `:28` ARC-14…16: «мост — вход `@u7-scl/assembly/school` …» → «вход графа видит описание `@u7-scl/ui` и оболочку, сборок представлений нет (D-UI-118)»;
- `:29` ARC-09: `ui/*/src` → `frontend/*/*/src`; «в коде на `dmg-ui`» — без изменений;
- `:30` строка `D-OS-1` → `D-OS-7`: «описание и код модуля фронта импортируют из npm только `dmg-ui` (корень), `dmg-core`, `valibot`; канал — ещё `dmg-ui/chat-ui`; тесты — ещё `bun:test` и тестовые входы — lint; пакеты проекта — слои UI-28…UI-34; канал оболочки (`runners/*/src/ui/`) не импортирует прежний UI (`src/legacy-ui/`) и файлы раннера вне `src/ui/` (тесту — открыт `runners/<r>/tests/`); фронт и оболочка — без `MdText`, `init(resolve)`, полей с `!`, `AsyncLocalStorage` — `UiCodeScanner`»;
- новая строка `NM-01`: «имена и места файлов UI — `scripts/ui-file-names.test.ts` (`UiNamesLayout`: описание, код, канал `chat`, оболочка `runners/u7-bot/src/{ui,bridge}`)».

**`conductor/architecture/naming.md` `:25-32`** — раздел «Пакет набора UI» → «Фронт»: три дерева (D-OS-7), имена пакетов `@u7-scl/ui`, `@u7-scl/fe-<m>`, `@u7-scl/fe-<m>-<канал>`; `package.json` и `tsconfig.json` нового пакета фронта — как `frontend/school/*` (`extends: ../../../tsconfig.json`), `workspaces` — `frontend/*/*` уже есть; оболочка — `runners/<r>/src/ui/`; раскладка — `naming.md` пакета `dmg-ui` §2–§5 (NM-01).

## Риски

- **Ответ В-1 задержится:** фаза закрывается без 0.8.1 (мутация 9 — пробел, обход TST-07 в `biome.json`); `f5-core081.sh` ждёт ровно 13 `package.json` и 16 строк карты — новый пакет с `dmg-core` до подъёма сменит числа (скрипт откажет громко).
- **Промежуток 5a→5c:** `NM-01` красный; 5b по природе не собирается — 5a, 5b, 5c одной сессией, без push.
- **`f5-imports.ts` и правки 5c** опираются на коммит переноса (`HEAD` — 5b): между 5b и 5c — никаких коммитов; скрипт проверяет.
- **Двухуровневый `workspaces`** (`frontend/*/*`): сервер (Ф8) — `bun install --frozen-lockfile` проверен на копии; pm2 точку входа не меняет.
- **npm-список D-OS-7 не видит транзитивное** (через `@u7-scl/*`) — так и задумано: пакеты проекта держат слои.
- **`noNonNullAssertion`** снова действует на представлениях во `frontend/*/chat`: при будущей правке представлений с `!` — исправлять код, не глушить.
- **Сканер** больше не видит импорты пакетов фронта; если слои `dmg-ui` 0.6.x ослабнут — ловят мутации 20–24 (держать набор в Ф6–Ф8).

## Документы

Срез правит `dmg-core` (патч 0.8.1): `bun run docs:impact src/arch/layer-checker.ts src/cli/scaffold/lint-map.ts` в репо пакета → `docs/concepts/layers.md`, `docs/concepts/manifests.md`, `docs/guides/project.md`.

| Документ пакета | Что |
|---|---|
| `docs/decisions.md` | D-112 (Сценарии GR-01, Цена, Отвергнуто, Переиграть, Что сломано, Почему) — перед «## Доменный API» |
| `docs/reference/rules.md` | ARC-04 — «модуль не импортирует корень своего слоя (D-112)»; «Карта линтера» — исключения тестового кода D-70 |
| `docs/concepts/layers.md` | § «Между модулями»: корень слоя модулю закрыт; `verified:` |
| `docs/concepts/manifests.md`, `docs/guides/project.md` | не затронуты по сути (поведение манифестов и раскладки то же); `verified:` — новый SHA (`docs:covers --strict`) |
| `docs/index.md` «Что куда» | не затронуто: новых видов документов нет |

Проектные — О-Д (выше); прочее (`AGENTS.md`, `architecture/index.md`, `agents.md`, `ui-manifests.md`, роль `dmg-ui-author`, `common.md`, скил) — Ф6.

## Критерии приёмки

1. `CI=true bun run check` зелёный; `bun test` — **3685 pass, 0 fail** (на 0.8.0 и на 0.8.1; таблица TST-08 — в `summary.md`); `lint-rules` — 40; `gen:e2e` — 5/5; `git ls-files '*.snap' | wc -l` → 1.
2. Версии: `git grep -c 'dmg-ui.git#v0.6.0' -- '*package.json' | wc -l` → 5 (корень, `platform/ui`, `frontend/school/{logic,chat}`, бот), `#v0.5` — пусто; `grep '"version"' node_modules/dmg-ui/package.json` → 0.6.0; `find . -path '*/node_modules/*/node_modules/dmg-core'` → пусто. После шага 8: `dmg-core.git#v0.8.1` — 13, `#v0.8.0` — пусто.
3. Старое снято: `test ! -e ui`; `rg -n "(^|[^/])ui/open-school|src/ui/bot/|OpenSchoolCodes|open-school-bot\.views|assembly/school" scripts runners frontend platform conductor/debt -g '*.ts' -g '*.md' -g '!scripts/ui-code-scanner.test.ts'` → пусто (данные сканера — пути зоны канала, не ссылки; `(^|[^/])` — чтобы не ловить `src/ui/open-school-bot`); `rg -n '"./school"' runners/assembly/package.json` → пусто.
4. `bun run arch:check` → `open-school: нарушений — 0`, `нарушений нет`, `project: нарушений — 0`.
5. Мутации: `bun f5-mutations.ts .` → «мутаций с промахом: 0» (27 × «ок», 9 — «пробел»; после шага 8 — 28 × «ок»); `git status --porcelain --untracked-files=all | grep zz-mut` → пусто.
6. Граф и данные: `graph-diff --without presents` против Ф0 — 0 (команда — «Рамка» плана); без флага — 4 × `−presents`; `bun test runners/u7-bot/tests/data-capsule.test.ts` — 8/8; `git -C ~/dev/tools/dmg/dmg-ui diff v0.5.1 v0.6.0 -- packages/chat-ui/src/conversation/conversation-snapshot.ts packages/chat-ui/src/conversation/conversation-store.types.ts` → пусто.
7. Линтер: `bun f5-biome-map.ts . <коммит 5b>` → 50 файлов, «неожиданно снятых: 0»; после шага 8 — `--all` → 967, 0; `rg -c 'ui/\*/src' biome.json` → пусто; overrides — 24; `rg -c 'D-OS-1' biome.json` → пусто.
8. Пакеты: `bun f3-deps.ts .` → 16 × «ок»; `bun -e 'console.log((await Bun.file("package.json").json()).workspaces.join())'` → `platform/*,backend/*,frontend/*/*,runners/*,authoring/*`.
9. Раскладка: `git diff -M --name-status <5a> <5b> | grep -vc '^R100'` → 0, `grep -c '^R100'` → 53; `ls frontend/school/{logic,chat}/src/explore-school platform/ui/src/school/explore-school` — 8 + 4 + 5 файлов.
10. Оболочка: `rg -n "TEST_SCHOOL|ChatExamples|openSchoolBotViews|SchoolCodes" runners/u7-bot/src/ui/open-school-bot.graph.ts` → пусто; `rg -n "channels: OPEN_SCHOOL_CHANNELS" runners/u7-bot/src/ui/open-school-bot.graph.ts` → 1.
11. Утверждения тестов бота: `git diff <5a~1> <5c> -- 'runners/u7-bot/**/*.test.ts' | grep -E '^[-+]\s.*expect\(' ` — только в `open-school-bot-views.test.ts`.
12. Патч `dmg-core`: в репо пакета `bun run check` 2239/0, `bun run e2e` ok, `bun run docs:covers --strict` чист; `package.json` — 0.8.1; тег — только по ответу В-1.
13. Документы О-Д; `bun run agents:check` чист; `rg -n "ui/open-school|ui/\*/src|assembly/school" conductor/architecture/{rules,naming}.md` → пусто.

---

## Артефакты прототипа

Скрипты и патчи — в scratchpad сессии `dmg-tech-lead` (каталог сессионный: оркестратору — скопировать `f5/scripts/` и `f5/out/` в scratchpad своей сессии до шага 1):

- скрипты: `…/scratchpad/f5/scripts/{f5-version.sh,f5-move.sh,f5-edit.sh,f5-imports.ts,f5-biome.ts,f5-biome-map.ts,f5-mutations.ts,f5-core081.sh,f3-deps.ts}`;
- патчи u7-school: `…/scratchpad/f5/out/{f5a-code,f5a-tests,f5c-code,f5c-tests}.patch` (`git apply` поверх шагов 1 и 5 соответственно);
- патч `dmg-core`: `…/scratchpad/f5/out/dmg-core-0.8.1/{0001-fix-arch-D-112-0.8.1,0002-docs-verified-87c59de-manifests-project-layers-D-112}.patch` (`git am` на `v0.8.0`).

## Приложение: скрипты


### `f5-version.sh`

```bash
#!/usr/bin/env bash
# Ф5 u7-layout, шаг 5a (версия): dmg-ui 0.6.0 в трёх package.json, установка. bash f5-version.sh <корень>
# После шага красные по природе: tsc (реестры на модуль, ChatGraphProvider без views/examples,
# UiGraphProvider с channels, UiNamesLayout) — их чинят патчи 5a.
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- '*package.json' bun.lock)" || { echo "незакоммиченные правки в package.json/bun.lock — стоп"; exit 1; }
files=$(git ls-files '*package.json' | xargs grep -l 'dmg-ui.git#v0.5.1')
test "$(echo "$files" | wc -l)" = 3 || { echo "ожидалось 3 package.json с dmg-ui#v0.5.1:"; echo "$files"; exit 1; }
echo "$files" | xargs sed -i 's/dmg-ui\.git#v0\.5\.1/dmg-ui.git#v0.6.0/'
bun install >/dev/null
grep -q '"version": "0.6.0"' node_modules/dmg-ui/package.json
test -z "$(find . -path '*/node_modules/dmg-ui/node_modules/dmg-core' | head -1)" || { echo "вторая копия dmg-core у dmg-ui"; exit 1; }
echo "версия: $(git status --porcelain | wc -l) файлов; dmg-ui $(bun -e 'console.log((await Bun.file("node_modules/dmg-ui/package.json").json()).version)')"
```

### `f5-move.sh`

```bash
#!/usr/bin/env bash
# Ф5 u7-layout, шаг 5b: перенос git mv — отдельный коммит (R100). bash f5-move.sh <корень репо>
# Набор UI ui/open-school → описание platform/ui (папка сторис explore-school) и код модуля
# frontend/school/logic; представления школы → frontend/school/chat; оболочка бота
# runners/u7-bot/src/ui/bot/* → runners/u7-bot/src/ui/ (с __snapshots__). Новые файлы
# (package.json, tsconfig, index.ts пакетов фронта) и импорты — шаг 5c.
set -euo pipefail
cd "$1"
test -z "$(git status --porcelain -- ui runners/u7-bot/src/ui)" \
  || { echo "незакоммиченные правки в ui/ или runners/u7-bot/src/ui — стоп"; exit 1; }
for d in platform/ui frontend; do test ! -e "$d" || { echo "$d уже есть — стоп"; exit 1; }; done
test -z "$(git status --ignored --porcelain -- ui runners/u7-bot/src/ui)" \
  || { echo "игнорируемые файлы в старых местах:"; git status --ignored --porcelain -- ui runners/u7-bot/src/ui; exit 1; }
U=ui/open-school; S=$U/src/school; B=runners/u7-bot/src/ui/bot
mv_() { mkdir -p "$(dirname "$2")"; git mv "$1" "$2"; }
# 1. описание фронта — @u7-scl/ui: набор, UI-модуль, папка сторис explore-school (сторис и 4 экрана)
mv_ $U/package.json platform/ui/package.json
mv_ $U/tsconfig.json platform/ui/tsconfig.json
mv_ $U/src/index.ts platform/ui/src/index.ts
mv_ $U/src/open-school-ui.set.ts platform/ui/src/open-school-ui.set.ts
mv_ $S/school.ui-module.ts platform/ui/src/school/school.ui-module.ts
mv_ $S/explore-school.story.ts platform/ui/src/school/explore-school/explore-school.story.ts
for s in hub info reviews community; do
  mv_ $S/school-$s.screen.ts platform/ui/src/school/explore-school/school-$s.screen.ts
done
# 2. код модуля school — @u7-scl/fe-school: реестр, сведения школы, код экранов с тестами
mv_ $U/src/open-school-codes.ts frontend/school/logic/src/school-codes.ts
mv_ $S/school-facts.types.ts frontend/school/logic/src/school-facts.types.ts
mv_ $S/school-facts.test-kit.ts frontend/school/logic/src/school-facts.test-kit.ts
for s in hub info reviews community; do
  mv_ $S/school-$s.scode.ts frontend/school/logic/src/explore-school/school-$s.scode.ts
  mv_ $S/school-$s.scode.test.ts frontend/school/logic/src/explore-school/school-$s.scode.test.ts
done
# 3. представления school в канале chat — @u7-scl/fe-school-chat: реестр и представления
mv_ $B/open-school-bot.views.ts frontend/school/chat/src/school-chat.views.ts
for s in hub info reviews community; do
  mv_ $B/school/school-$s.view.ts frontend/school/chat/src/explore-school/school-$s.view.ts
done
# 4. оболочка бота: ui/bot/* → ui/ (уровень bot лишний — оболочка канала и есть src/ui)
for f in $(git ls-files $B); do mv_ "$f" "runners/u7-bot/src/ui/${f#$B/}"; done
test -z "$(git ls-files ui $B)" || { echo "в ui/ или $B остались файлы git"; exit 1; }
find ui $B -depth -type d -empty -delete
test ! -e ui && test ! -e $B || { echo "остались ui/ или $B:"; find ui $B 2>/dev/null; exit 1; }
echo "перенос: $(git diff --cached -M --name-status | grep -c '^R100') R100, прочих: $(git diff --cached -M --name-status | grep -vc '^R100' || true)"
```

### `f5-edit.sh`

```bash
#!/usr/bin/env bash
# Ф5 u7-layout, шаг 5c (детерминированная часть): пакеты фронта, workspaces, импорты после
# переноса, разнос символов описания и кода, пути в комментариях и в Местах долга, biome по
# слоям фронта, раскладка долга arch:check. Суждение (OpenSchoolArch, UiCodeScanner, их тесты,
# мутации) — шаг 5c автора. bash f5-edit.sh <корень репо> <каталог скриптов> <коммит переноса>
set -euo pipefail
cd "$1"; T="$2"; MOVE="$3"
test -z "$(git status --porcelain)" || { echo "рабочее дерево не чистое — стоп"; exit 1; }
test "$(git log -1 --format=%H "$MOVE")" = "$(git log -1 --format=%H HEAD)" || { echo "HEAD — не коммит переноса — стоп"; exit 1; }
DMG_CORE=$(bun -e 'console.log((await Bun.file("platform/ui/package.json").json()).dependencies["dmg-core"])')
DMG_UI=$(bun -e 'console.log((await Bun.file("platform/ui/package.json").json()).dependencies["dmg-ui"])')
# --- 1. пакеты кода и канала модуля school (D-UI-117, naming.md §2 dmg-ui)
pkg() { # <каталог> <имя> <dependencies через пробел>
  local dir=$1 name=$2; shift 2
  mkdir -p "$dir/src"
  printf '{\n  "extends": "../../../tsconfig.json",\n  "compilerOptions": {}\n}\n' > "$dir/tsconfig.json"
  DIR="$dir" NAME="$name" DEPS="$*" CORE="$DMG_CORE" UI="$DMG_UI" bun -e '
const deps = {};
for (const d of process.env.DEPS.split(" ")) deps[d] = d === "dmg-core" ? process.env.CORE : d === "dmg-ui" ? process.env.UI : d === "valibot" ? "^1.5.0" : "workspace:*";
const j = { name: process.env.NAME, version: "0.1.0", module: "src/index.ts", type: "module", private: true,
  scripts: { test: "bun test", lint: "bunx biome check .", tslint: "tsc --noEmit", format: "bunx biome check . --write", check: "bun run lint && bun run tslint && bun test" },
  dependencies: deps, exports: { ".": "./src/index.ts" } };
await Bun.write(`${process.env.DIR}/package.json`, JSON.stringify(j, null, 2) + "\n");'
}
pkg frontend/school/logic @u7-scl/fe-school @u7-scl/domain @u7-scl/ui dmg-core dmg-ui
pkg frontend/school/chat @u7-scl/fe-school-chat @u7-scl/domain @u7-scl/kernel @u7-scl/ui dmg-ui
cat > frontend/school/logic/src/index.ts <<'TS'
// Код UI-модуля `school` (D-UI-117): реестр кода экранов для сборок оболочки
// (UI-34) и сведения о школе, которые код получает при сборке.

export { SchoolCodes } from './school-codes';
export type { SchoolFacts } from './school-facts.types';
TS
cat > frontend/school/chat/src/index.ts <<'TS'
// Канал `chat` UI-модуля `school` (D-UI-117): реестр представлений модуля
// для сборок оболочки (UI-34).

export { schoolChatViews } from './school-chat.views';
TS
cat > platform/ui/src/index.ts <<'TS'
// Описание фронта платформы (D-UI-117): Def набора, UI-модулей, сторис и
// экранов. Код экранов и представления — пакеты фронта `@u7-scl/fe-*`.

export { OpenSchoolUiSetDef } from './open-school-ui.set';
export { ExploreSchoolStoryDef } from './school/explore-school/explore-school.story';
export { SchoolCommunityScreenDef } from './school/explore-school/school-community.screen';
export { SchoolHubScreenDef } from './school/explore-school/school-hub.screen';
export { SchoolInfoScreenDef } from './school/explore-school/school-info.screen';
export { SchoolReviewsScreenDef } from './school/explore-school/school-reviews.screen';
export { SchoolUiModuleDef } from './school/school.ui-module';
TS
# --- 2. workspaces: ui/* → frontend/*/* (пакет — каталог модуля × зона, D-108 dmg-core)
bun -e '
const p = "package.json"; const j = await Bun.file(p).json();
if (JSON.stringify(j.workspaces) !== JSON.stringify(["platform/*","backend/*","ui/*","runners/*","authoring/*"])) throw new Error("workspaces не те: " + j.workspaces);
j.workspaces = ["platform/*", "backend/*", "frontend/*/*", "runners/*", "authoring/*"];
await Bun.write(p, JSON.stringify(j, null, 2) + "\n");'
# зависимости (ARC-14): оболочка собирает реестры модулей школы; описанию dmg-core не нужен (кода нет)
bun -e '
const edit = async (p, f) => { const j = await Bun.file(p).json(); f(j); const d = j.dependencies; j.dependencies = Object.fromEntries(Object.keys(d).sort().map((k) => [k, d[k]])); await Bun.write(p, JSON.stringify(j, null, 2) + "\n"); };
await edit("runners/u7-bot/package.json", (j) => { j.dependencies["@u7-scl/fe-school"] = "workspace:*"; j.dependencies["@u7-scl/fe-school-chat"] = "workspace:*"; });
await edit("platform/ui/package.json", (j) => { if (!j.dependencies["dmg-core"]) throw new Error("у описания нет dmg-core"); delete j.dependencies["dmg-core"]; });'
git add -A frontend platform/ui package.json runners/u7-bot/package.json
# --- 3. относительные импорты после переноса (карта — коммит переноса)
bun "$T/f5-imports.ts" . "$MOVE"
# разнос символов: код и сведения школы — из @u7-scl/fe-school, а не из описания
f=runners/u7-bot/src/ui/open-school-bot-codes.ts
grep -q "^import { OpenSchoolUiSetDef, SchoolCodes, type SchoolFacts } from '@u7-scl/ui';$" $f
sed -i "s#^import { OpenSchoolUiSetDef, SchoolCodes, type SchoolFacts } from '@u7-scl/ui';\$#import { SchoolCodes, type SchoolFacts } from '@u7-scl/fe-school';\nimport { OpenSchoolUiSetDef } from '@u7-scl/ui';#" $f
# --- 4. пути в комментариях кода и в Местах долга (ARC-12)
git ls-files 'runners/*.ts' | xargs grep -l 'src/ui/bot/' | xargs -r sed -i 's#src/ui/bot/#src/ui/#g'
sed -i 's#runners/u7-bot/src/ui/bot/#runners/u7-bot/src/ui/#g; s#ui/open-school/src/school/school-community.scode.test.ts#frontend/school/logic/src/explore-school/school-community.scode.test.ts#g' conductor/debt/code.md conductor/debt/tests.md
test -z "$(grep -nE '(^|[^/])ui/open-school|src/ui/bot/' conductor/debt/*.md)"
# --- 5. biome: слои фронта (f5-biome.ts), раскладка долга arch:check
bun "$T/f5-biome.ts" "$PWD"
sed -i "s#'{platform,backend,authoring,runners,ui}/\*/src/\*\*/\*.ts',#'{platform,backend,authoring,runners}/*/src/**/*.ts',\n    'frontend/*/*/src/**/*.ts',#" scripts/arch-check.ts
grep -q "'frontend/\*/\*/src/\*\*/\*.ts'," scripts/arch-check.ts
# --- 6. установка (ссылки workspace) и формат
bun install >/dev/null
./node_modules/.bin/biome check --write . >/dev/null || true
echo "правки: $(git status --porcelain | wc -l) файлов"
```

### `f5-imports.ts`

```ts
#!/usr/bin/env bun
/**
 * Ф5 u7-layout, шаг 5c: относительные импорты после переноса 5b.
 *   bun f5-imports.ts <корень репо> <коммит переноса>
 * Карта «было → стало» — переименования коммита переноса (`git diff -M`).
 * Каждый относительный спецификатор (`import`, `export … from`, `import()`)
 * файла, который переехал или ссылается на переехавший, разрешается от
 * прежнего места файла к прежнему месту цели (дерево до переноса), цель — по
 * карте на новое место. Цель в той же единице (ближайший `package.json`) —
 * относительный путь в прежней форме (каталог — без `/index`); в другой —
 * имя её пакета (вход `.`: символ отдаёт `index.ts` единицы); файл вне
 * единиц (`scripts/`) — относительный путь, как прежде. Входы пакетов
 * описания и фронта пишет шаг 5c — их скрипт пропускает.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

const [root = '.', commit = 'HEAD'] = process.argv.slice(2);
const git = (args: string[]) =>
  Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString();
const moves = new Map<string, string>();
for (const line of git(['diff', '-M', '--name-status', `${commit}~1`, commit]).split('\n')) {
  const [status, from, to] = line.split('\t');
  if (status === 'R100' && from && to) moves.set(from, to);
}
const back = new Map([...moves].map(([a, b]) => [b, a]));
const oldFiles = new Set(git(['ls-tree', '-r', '--name-only', `${commit}~1`]).split('\n'));
const SKIP = new Set([
  'platform/ui/src/index.ts',
  'frontend/school/logic/src/index.ts',
  'frontend/school/chat/src/index.ts',
]);
const RE = /(\bfrom\s*|\bimport\s*\(\s*|^\s*import\s*)(['"])(\.{1,2}\/[^'"\n]*)\2/gm;
const resolveOld = (dir: string, spec: string) => {
  const base = posix.normalize(posix.join(dir, spec));
  for (const ext of ['', '.ts', '/index.ts']) {
    if (oldFiles.has(base + ext)) return { path: base + ext, dirForm: ext === '/index.ts' };
  }
  return undefined;
};
const unitOf = (file: string): string => {
  let d = dirname(file);
  while (d !== '.' && !existsSync(join(root, d, 'package.json'))) d = dirname(d);
  return d;
};
const nameOf = (unit: string): string =>
  JSON.parse(readFileSync(join(root, unit, 'package.json'), 'utf8')).name;
const files = git(['ls-files', '*.ts'])
  .split('\n')
  .filter((f) => f && !f.startsWith('lint-fixtures/') && !SKIP.has(f));
let changed = 0;
let specs = 0;
for (const file of files) {
  const oldFile = back.get(file) ?? file;
  const text = readFileSync(join(root, file), 'utf8');
  const next = text.replace(RE, (all, head: string, q: string, spec: string) => {
    const old = resolveOld(dirname(oldFile), spec);
    if (old === undefined) return all;
    if (!moves.has(old.path) && !moves.has(oldFile)) return all;
    const target = moves.get(old.path) ?? old.path;
    const tu = unitOf(target);
    const fu = unitOf(file);
    let out: string;
    // файл вне единиц (`scripts/`, корень) ссылается относительным путём, как прежде
    if (tu === fu || fu === '.') {
      const to = old.dirForm ? dirname(target) : target.replace(/\.ts$/, '');
      out = posix.relative(dirname(file), to);
      if (!out.startsWith('.')) out = `./${out}`;
    } else out = nameOf(tu);
    if (out === spec) return all;
    specs++;
    return `${head}${q}${out}${q}`;
  });
  if (next !== text) {
    writeFileSync(join(root, file), next);
    changed++;
  }
}
console.log(`импорты: ${specs} спецификаторов в ${changed} файлах; переносов R100: ${moves.size}`);
```

### `f5-biome.ts`

```ts
#!/usr/bin/env bun
/**
 * Ф5 u7-layout: overrides biome.json под раскладку фронта.
 *   bun f5-biome.ts <корень репо>
 * 1. Белый список набора `ui/*` (D-OS-1, два своих override) снимается: пакеты
 *    проекта держат слои фронта (UI-28…UI-34) и ARC-14/15 `arch:check`. Остаётся
 *    то, чего слои не проверяют, — пакеты npm (D-UI-117: «держит ревью»): три
 *    override D-OS-7 — описание и код модуля, канал `chat`, их тесты.
 * 2. Карта линтера `monorepo` dmg-core 0.8.0 не знает `frontend/`: каждый шаблон
 *    `runners/*\/src…` карты получает пару `frontend/*\/*\/src…` (код фронта —
 *    как прежде представления в раннере); `ui/*\/src/**` из ARC-09 и CODE-02 снят
 *    (описание — `platform/*\/src` карты).
 * Отказ (код 1): не найден override или шаблон, который ожидается.
 */
const root = process.argv[2] ?? '.';
type Override = { includes: string[]; plugins?: string[]; linter?: any };
const cfg = await Bun.file(`${root}/biome.json`).json();
const fail = (m: string): never => { console.error(`f5-biome: ${m}`); process.exit(1); };
const key = (o: Override) => JSON.stringify(o.includes);
// --- 1. белый список набора → npm-списки D-OS-7
const OLD = ['["ui/*/src/**","!**/*.test.ts","!**/*.test-kit.ts"]', '["ui/*/src/**/*.test.ts","ui/*/src/**/*.test-kit.ts"]'];
const at = cfg.overrides.findIndex((o: Override) => key(o) === OLD[0]);
if (at < 0 || key(cfg.overrides[at + 1]) !== OLD[1]) fail('нет override белого списка набора ui/*');
const NPM = ['**', '!dmg-ui', '!dmg-core', '!valibot', '!@u7-scl/**', '!.', '!./**', '!../**'];
const TESTS = ['!bun:test', '!dmg-ui/testing', '!dmg-ui/testing/fixtures', '!dmg-ui/chat-ui', '!dmg-ui/chat-ui/testing', '!dmg-core/testing'];
const ban = (group: string[], message: string) => ({
  linter: { rules: { style: { noRestrictedImports: { level: 'error', options: { patterns: [{ group, message }] } } } } },
});
const PROD = ['!**/*.test.ts', '!**/*.test-kit.ts'];
const npm: Override[] = [
  { includes: ['platform/ui/src/**', 'frontend/*/logic/src/**', ...PROD],
    ...ban(NPM, 'D-OS-7: описание и код модуля фронта берут из npm только dmg-ui, dmg-core, valibot; пакеты проекта — по слоям фронта') },
  { includes: ['frontend/*/chat/src/**', ...PROD],
    ...ban([...NPM, '!dmg-ui/chat-ui'], 'D-OS-7: канал chat модуля берёт из npm только dmg-ui, dmg-ui/chat-ui, dmg-core, valibot; пакеты проекта — по слоям фронта') },
  { includes: ['platform/ui/src/**/*.test.ts', 'platform/ui/src/**/*.test-kit.ts', 'frontend/*/*/src/**/*.test.ts', 'frontend/*/*/src/**/*.test-kit.ts'],
    ...ban([...NPM, ...TESTS], 'D-OS-7: тесты фронта добавляют к npm-списку только тестовые входы') },
];
cfg.overrides.splice(at, 2, ...npm);
// --- 2. карта: frontend рядом с runners; ui/*/src снят
let paired = 0;
let dropped = 0;
for (const o of cfg.overrides as Override[]) {
  if (!o.plugins && !JSON.stringify(o.linter ?? {}).includes('"message":"')) continue;
  const next: string[] = [];
  for (const inc of o.includes) {
    if (inc === 'ui/*/src/**') { dropped++; continue; }
    next.push(inc);
    if (inc.startsWith('runners/*/src')) { next.push(inc.replace('runners/*/src', 'frontend/*/*/src')); paired++; }
  }
  o.includes = next;
}
if (dropped !== 2) fail(`ui/*/src/** снят ${dropped} раз, ожидалось 2 (ARC-09, CODE-02)`);
if (JSON.stringify(cfg).includes('ui/*/src')) fail('остался шаблон ui/*/src');
await Bun.write(`${root}/biome.json`, `${JSON.stringify(cfg, null, 2)}\n`);
console.log(`overrides: ${cfg.overrides.length}; npm D-OS-7: 3 вместо 2; frontend рядом с runners: ${paired}; ui/*/src снят: ${dropped}`);
```

### `f5-biome-map.ts`

```ts
#!/usr/bin/env bun
/**
 * Ф5 u7-layout: правила biome на каждом перенесённом .ts — до (старый путь,
 * biome.json коммита переноса) и после (новый путь, рабочий biome.json).
 *   bun f5-biome-map.ts <корень репо> <коммит переноса>
 *   bun f5-biome-map.ts <корень репо> <коммит до> --all   (подъём 0.8.1: все .ts на месте;
 *     снятое ожидается только на `*.fixture.ts`, `*.test-kit.ts` — тестовом коде D-70)
 * Карта путей — переименования коммита переноса. Подпись override — плагины и
 * ID из сообщений (`ARC-09`, `D-OS-7`) или `группа.правило=уровень`. Снятое
 * ожидается только по списку EXPECTED_LOST (по зоне нового пути); иное снятое —
 * расхождение, код выхода 1. Добавленное печатается сводкой.
 */
import { Glob } from 'bun';

const [root = '.', move = 'HEAD', mode] = process.argv.slice(2);
const all = mode === '--all';
const git = (args: string[]) => Bun.spawnSync(['git', ...args], { cwd: root }).stdout.toString();
type Override = { includes?: string[]; plugins?: string[]; linter?: { rules?: Record<string, unknown> } };
const oldCfg = JSON.parse(git(['show', `${move}:biome.json`])) as { overrides: Override[] };
const newCfg = (await Bun.file(`${root}/biome.json`).json()) as { overrides: Override[] };
const matches = (includes: string[], path: string) => {
  let hit = false;
  for (const p of includes) {
    if (p.startsWith('!')) { if (new Glob(p.slice(1)).match(path)) hit = false; }
    else if (new Glob(p).match(path)) hit = true;
  }
  return hit;
};
const sig = (o: Override): string[] => {
  const out = (o.plugins ?? []).map((p) => p.split('/').pop()!.replace(/\.grit$/, ''));
  for (const [group, rules] of Object.entries(o.linter?.rules ?? {})) {
    for (const [rule, conf] of Object.entries(rules as Record<string, unknown>)) {
      const ids = [...JSON.stringify(conf).matchAll(/"message":"([A-Z]+(?:-[A-Z]+)?-\d+):/g)].map((m) => m[1]!);
      if (ids.length) out.push(...new Set(ids));
      else out.push(`${group}.${rule}=${typeof conf === 'string' ? conf : JSON.stringify(conf).slice(0, 30)}`);
    }
  }
  return out;
};
const set = (cfg: { overrides: Override[] }, path: string) =>
  new Set(cfg.overrides.flatMap((o) => (o.includes && matches(o.includes, path) ? sig(o) : [])));
const zone = (f: string) =>
  f.startsWith('platform/ui/') ? 'ui' : /^frontend\/[^/]+\/logic\//.test(f) ? 'logic'
    : /^frontend\/[^/]+\/chat\//.test(f) ? 'chat' : f.startsWith('runners/u7-bot/src/ui/') ? 'shell' : 'other';
/** Снятое, которое ожидается: белый список набора (D-OS-1) — его место заняли слои и D-OS-7; у представлений — ослабление раннера `noNonNullAssertion: off` (правило стало строже). */
const EXPECTED_LOST: Record<string, string[]> = {
  ui: ['D-OS-1'], logic: ['D-OS-1'], chat: ['style.noNonNullAssertion=off'], shell: [], other: [],
};
const moves: [string, string][] = all
  ? git(['ls-files', '*.ts']).split('\n').filter((f) => f && !f.startsWith('lint-fixtures/')).map((f) => [f, f])
  : git(['diff', '-M', '--name-status', `${move}~1`, move]).split('\n')
    .map((l) => l.split('\t')).filter(([s, a, b]) => s === 'R100' && a?.endsWith('.ts') && b).map(([, a, b]) => [a!, b!]);
const TEST_CODE = /\.(fixture|test-kit)\.ts$/;
const lost = new Map<string, number>(); const gained = new Map<string, number>();
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
let bad = 0;
for (const [from, to] of moves) {
  const z = zone(to); const a = set(oldCfg, from); const b = set(newCfg, to);
  for (const x of a) if (!b.has(x)) {
    bump(lost, `${all ? to.split('/')[0] : z} ${x}`);
    if (all ? !TEST_CODE.test(to) : !EXPECTED_LOST[z]!.includes(x)) { bad++; console.log(`неожиданно снято: ${x} — ${from} → ${to}`); }
  }
  for (const x of b) if (!a.has(x)) bump(gained, `${all ? to.split('/')[0] : z} ${x}`);
}
const show = (t: string, m: Map<string, number>) => { console.log(t); for (const [k, n] of [...m].sort()) console.log(`  ${k}: ${n}`); };
show('снято:', lost); show('добавлено:', gained);
console.log(`файлов: ${moves.length}, неожиданно снятых: ${bad}`);
process.exit(bad === 0 ? 0 : 1);
```

### `f5-mutations.ts`

```ts
#!/usr/bin/env bun
/**
 * Ф5 u7-layout: мутации — подложенное нарушение ловит `arch:check` (или tsc,
 * biome, тест). Ф4 (1–18) на раскладке фронта + слои фронта, единица без оси,
 * kernel → домен по пути, CH-01, UI-06, NM-01 (19–28).
 *   bun f5-mutations.ts <корень репо> [номер…]
 * Каждая мутация пишет временный файл `zz-mut.ts` (или правит строку файла),
 * запускает `bun run arch:check`, ищет ожидаемые строки и откатывает правку.
 * Ожидания — подстроки строк отчёта (ID и место). Код выхода 1 — мутация не
 * поймана или после отката `git status` не чист в затронутых путях.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = process.argv[2] ?? '.';
const only = process.argv.slice(3).map(Number);
/** С 0.8.1 (D-112 `dmg-core`) модуль → корень домена — ARC-04; до — известный пробел В-1. */
const core = (await Bun.file(join(root, 'node_modules/dmg-core/package.json')).json()).version as string;
const rootBanned = Bun.semver.satisfies(core, '>=0.8.1');
type Mutation = {
  id: number;
  what: string;
  /** Новый файл: путь → текст; правка: путь → [было, стало]. */
  files?: Record<string, string>;
  edits?: Record<string, [string, string]>;
  expect: string[];
  tool?: 'arch' | 'tsc' | 'lint' | 'test';
  /** Файл теста для `tool: 'test'`. */
  test?: string;
  /** Известный пробел: строк с этой подстрокой быть не должно (появились — пробел закрыт, обнови бриф). */
  gap?: string;
};
const M: Mutation[] = [
  // --- ARC-14…16 (критерий плана)
  { id: 1, what: 'ARC-14: be-wish импортирует kernel без строки в package.json',
    files: { 'backend/wish/src/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel';\nexport const a = TimeZoneVo;\n" },
    expect: ['ARC-14: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует @u7-scl/kernel — нет в package.json единицы'] },
  { id: 2, what: 'ARC-15: подпуть домена мимо exports',
    files: { 'backend/wish/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish/wish/wish.ar';\nexport const a = WishAr;\n" },
    expect: ['ARC-15: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует @u7-scl/domain мимо exports'] },
  { id: 3, what: 'ARC-15 и ARC-06: относительный путь в соседний пакет реализации',
    files: { 'backend/wish/src/zz-mut.ts': "import { x } from '../../user/src/index';\nexport const a = x;\n" },
    expect: ['ARC-15: backend/wish/src/zz-mut.ts (@u7-scl/be-wish) импортирует за границу пакета относительным путём', 'ARC-06: backend/wish/src/zz-mut.ts'] },
  { id: 4, what: 'ARC-16: вход графа импортирует сборку представлений оболочки',
    edits: { 'runners/u7-bot/src/ui/open-school-bot.graph.ts': ["import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';", "import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';\nimport { openSchoolBotViews } from './open-school-bot-views';\nexport const zzMut = openSchoolBotViews;"] },
    expect: ['ARC-16: вход графа scripts/open-school.graph.ts доходит до реализации: runners/u7-bot/src/ui/open-school-bot-views.ts импортирует fe-chat school: @u7-scl/fe-school-chat'] },
  { id: 5, what: 'ARC-16: package.json домена объявляет реализацию',
    edits: { 'platform/domain/package.json': ['"@u7-scl/kernel": "workspace:*",', '"@u7-scl/be-wish": "workspace:*",\n    "@u7-scl/kernel": "workspace:*",'] },
    expect: ['ARC-16: platform/domain/package.json (@u7-scl/domain) объявляет @u7-scl/be-wish — реализацию'] },
  // --- покрытие снятых проверок (таблица TST-08)
  { id: 6, what: 'checkDomainImports: модуль вне dependsOn',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { WishModuleDef } from '@u7-scl/domain/wish/contract';\nexport const a = WishModuleDef;\n" },
    expect: ['ARC-04: platform/domain/src/user/zz-mut.ts'] },
  { id: 7, what: 'checkDomainImports: чужой модуль мимо contract (пакетом и относительно)',
    files: { 'platform/domain/src/stream/zz-mut.ts': "import { CourseModuleDef } from '@u7-scl/domain/course';\nimport { CourseAr } from '../course/course/course.ar';\nexport const a = [CourseModuleDef, CourseAr];\n" },
    expect: ['ARC-04: platform/domain/src/stream/zz-mut.ts', "course/course/course.ar"] },
  { id: 8, what: 'checkDomainImports: домен → реализация относительным путём',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { x } from '../../../../backend/user/src/index';\nexport const a = x;\n" },
    expect: ['ARC-02: platform/domain/src/user/zz-mut.ts', 'ARC-15: platform/domain/src/user/zz-mut.ts'] },
  { id: 9, what: `checkDomainImports: модуль → корень пакета домена (цикл через AppDef) — ${rootBanned ? 'ARC-04 (D-112, 0.8.1)' : 'ПРОБЕЛ 0.8.0, В-1'}`,
    files: { 'platform/domain/src/wish/zz-mut.ts': "import { OpenSchoolAppDef } from '@u7-scl/domain';\nexport const a = OpenSchoolAppDef;\n" },
    ...(rootBanned
      ? { expect: ['ARC-04: platform/domain/src/wish/zz-mut.ts (domain) импортирует корень слоя domain'] }
      : { expect: [], gap: 'platform/domain/src/wish/zz-mut.ts' }) },
  { id: 10, what: 'checkModuleImports: реализация → сборка и раннер',
    files: { 'backend/user/src/zz-mut.ts': "import { U7App } from '@u7-scl/assembly';\nimport { m } from '../../../runners/u7-bot/src/main';\nexport const a = [U7App, m];\n" },
    expect: ['ARC-14: backend/user/src/zz-mut.ts (@u7-scl/be-user) импортирует @u7-scl/assembly', 'ARC-06: backend/user/src/zz-mut.ts', 'ARC-15: backend/user/src/zz-mut.ts'] },
  { id: 11, what: 'checkContractImports: раннер (код и тест) → вход модуля мимо contract (код фронта — 21)',
    files: {
      'runners/u7-bot/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nexport const a = WishAr;\n",
      'runners/u7-bot/tests/zz-mut.test.ts': "import { WishAr } from '@u7-scl/domain/wish';\nexport const a = WishAr;\n",
    },
    expect: ['ARC-08: runners/u7-bot/src/zz-mut.ts', 'ARC-08: runners/u7-bot/tests/zz-mut.test.ts'] },
  { id: 12, what: 'checkContractImports: реализация → чужой модуль мимо contract',
    files: { 'backend/stream/src/zz-mut.ts': "import { CourseAr } from '@u7-scl/domain/course';\nexport const a = CourseAr;\n" },
    expect: ['ARC-04: backend/stream/src/zz-mut.ts'] },
  { id: 13, what: 'checkDomainDirs: каталог домена без модуля',
    files: { 'platform/domain/src/zz-mut/index.ts': 'export const a = 1;\n' },
    expect: ['ARC-13: каталог platform/domain/src/zz-mut по шаблону слоя domain'] },
  { id: 14, what: 'biome ARC-06/07/08 → слои: реализация → соседняя, сборка → вход модуля и подпуть реализации, раннер → infra',
    files: {
      'backend/user/src/zz-mut.ts': "import { x } from '@u7-scl/be-course';\nexport const a = x;\n",
      'runners/assembly/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nimport { WishJsonRepo } from '@u7-scl/be-wish/infra';\nexport const a = [WishAr, WishJsonRepo];\n",
      'runners/u7-bot/src/zz-mut.ts': "import { WishJsonRepo } from '@u7-scl/be-wish/infra';\nexport const a = WishJsonRepo;\n",
    },
    expect: ['ARC-06: backend/user/src/zz-mut.ts', 'ARC-07: runners/assembly/src/zz-mut.ts', 'ARC-08: runners/u7-bot/src/zz-mut.ts'] },
  { id: 16, what: 'checkDomainImports: подпуть kernel и пакет сборки из домена — ARC-15/ARC-14 (arch) и ARC-02 (lint, мутация 17)',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel/time-zone';\nimport { U7App } from '@u7-scl/assembly';\nexport const a = [TimeZoneVo, U7App];\n" },
    expect: ['ARC-15: platform/domain/src/user/zz-mut.ts (@u7-scl/domain) импортирует @u7-scl/kernel мимо exports', 'ARC-14: platform/domain/src/user/zz-mut.ts (@u7-scl/domain) импортирует @u7-scl/assembly'] },
  { id: 17, what: 'то же — lint ARC-02 (белый список домена)', tool: 'lint',
    files: { 'platform/domain/src/user/zz-mut.ts': "import { TimeZoneVo } from '@u7-scl/kernel/time-zone';\nimport { U7App } from '@u7-scl/assembly';\nexport const a = [TimeZoneVo, U7App];\n" },
    expect: ['ARC-02: домен импортирует только корень dmg-core'] },
  { id: 18, what: 'checkDomainImports (файл приложения домена): чужой модуль мимо contract, неизвестный каталог',
    files: {
      'platform/domain/src/zz-mut.ts': "import { WishAr } from './wish/wish/wish.ar';\nimport { x } from './zz-mut-dir/x';\nexport const a = [WishAr, x];\n",
      'platform/domain/src/zz-mut-dir/x.ts': 'export const x = 1;\n',
    },
    expect: ['ARC-04: platform/domain/src/zz-mut.ts (domain) импортирует domain wish мимо contract.ts', 'ARC-13: каталог platform/domain/src/zz-mut-dir'] },
  // --- раннер без поверхности: подпуть по имени бота (tsc, exports {})
  { id: 15, what: 'подпуть @u7-scl/bot/src/… из оболочки и канала модуля — TS2307 (exports {} раннера)', tool: 'tsc',
    files: {
      'runners/u7-bot/src/ui/zz-mut.ts': "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';\nexport type A = DialogState;\n",
      'frontend/school/chat/src/zz-mut.ts': "import type { DialogState } from '@u7-scl/bot/src/legacy-ui/bot/types';\nexport type A = DialogState;\n",
    },
    expect: ["runners/u7-bot/src/ui/zz-mut.ts(1,34): error TS2307", "frontend/school/chat/src/zz-mut.ts(1,34): error TS2307"] },
  // --- Ф5: kernel по пути, слои фронта, единица без оси (arch:check)
  { id: 19, what: 'kernel → домен относительным путём (ревью Ф4: белый список ARC-02 карты пускает ../**)',
    files: { 'platform/kernel/src/zz-mut.ts': "import { OpenSchoolAppDef } from '../../domain/src/index';\nexport const a = OpenSchoolAppDef;\n" },
    expect: ['ARC-02: platform/kernel/src/zz-mut.ts (kernel) импортирует domain: ../../domain/src/index', 'ARC-15: platform/kernel/src/zz-mut.ts (@u7-scl/kernel) импортирует за границу пакета относительным путём'] },
  { id: 20, what: 'UI-28: описание → код модуля фронта',
    files: { 'platform/ui/src/school/zz-mut.ts': "import { SchoolCodes } from '@u7-scl/fe-school';\nexport const a = SchoolCodes;\n" },
    expect: ['UI-28: platform/ui/src/school/zz-mut.ts (ui) импортирует fe-logic school: @u7-scl/fe-school', 'ARC-14: platform/ui/src/school/zz-mut.ts (@u7-scl/ui) импортирует @u7-scl/fe-school'] },
  { id: 21, what: 'UI-30: код модуля → вход домена мимо contract, сборка, канал',
    files: { 'frontend/school/logic/src/zz-mut.ts': "import { WishAr } from '@u7-scl/domain/wish';\nimport { U7App } from '@u7-scl/assembly';\nimport { schoolChatViews } from '@u7-scl/fe-school-chat';\nexport const a = [WishAr, U7App, schoolChatViews];\n" },
    expect: ['UI-30: frontend/school/logic/src/zz-mut.ts (fe-logic) импортирует domain wish мимо contract.ts', 'UI-30: frontend/school/logic/src/zz-mut.ts (fe-logic) импортирует assembly', 'UI-30: frontend/school/logic/src/zz-mut.ts (fe-logic) импортирует fe-chat school'] },
  { id: 22, what: 'UI-31: канал модуля → реализация бэка; свой код модуля путём — только ARC-15',
    files: { 'frontend/school/chat/src/zz-mut.ts': "import { x } from '@u7-scl/be-wish';\nimport { SchoolCodes } from '../../logic/src/school-codes';\nexport const a = [x, SchoolCodes];\n" },
    expect: ['UI-31: frontend/school/chat/src/zz-mut.ts (fe-chat) импортирует backend wish', 'ARC-15: frontend/school/chat/src/zz-mut.ts (@u7-scl/fe-school-chat) импортирует за границу пакета относительным путём: ../../logic/src/school-codes'] },
  { id: 23, what: 'UI-34: раннер → внутренности кода модуля мимо index',
    files: { 'runners/u7-bot/src/zz-mut.ts': "import { SchoolCodes } from '../../../frontend/school/logic/src/school-codes';\nexport const a = SchoolCodes;\n" },
    expect: ['UI-34: runners/u7-bot/src/zz-mut.ts (runner) импортирует fe-logic school мимо index.ts', 'ARC-15: runners/u7-bot/src/zz-mut.ts (@u7-scl/bot)'] },
  { id: 24, what: 'ARC-16: package.json описания объявляет реализацию фронта',
    edits: { 'platform/ui/package.json': ['"@u7-scl/domain": "workspace:*",', '"@u7-scl/domain": "workspace:*",\n    "@u7-scl/fe-school": "workspace:*",'] },
    expect: ['ARC-16: platform/ui/package.json (@u7-scl/ui) объявляет @u7-scl/fe-school — реализацию'] },
  { id: 25, what: 'единица workspaces без оси — отказ OpenSchoolArch',
    files: { 'platform/zz-mut/package.json': '{ "name": "@u7-scl/zz-mut" }\n' },
    expect: ['OpenSchoolArch: единица platform/zz-mut без оси'] },
  // --- Ф5: проверки единицы фронта в тестах (CH-01, UI-06) и NM-01
  { id: 26, what: 'CH-01: текст хаба за лимитом Telegram — тест сборки представлений', tool: 'test', test: 'runners/u7-bot/src/ui/open-school-bot-views.test.ts',
    edits: { 'frontend/school/chat/src/explore-school/school-hub.view.ts': ['.text(data.description);', '.text(data.description.repeat(500));'] },
    expect: ['CH-01:'] },
  { id: 27, what: 'UI-06: реестр представлений модуля без экрана — отказ конструктора', tool: 'test', test: 'runners/u7-bot/src/ui/open-school-bot-views.test.ts',
    edits: { 'frontend/school/chat/src/school-chat.views.ts': ['  SchoolCommunityView,\n', ''] },
    expect: ['UI-06'] },
  { id: 28, what: 'NM-01: код экрана в корне кода модуля, без пары в описании', tool: 'test', test: 'scripts/ui-file-names.test.ts',
    files: { 'frontend/school/logic/src/zz-mut.scode.ts': "import { ScreenCode } from 'dmg-ui';\nexport abstract class ZzMutScreenCode extends ScreenCode {}\n" },
    expect: ['NM-01'] },
];

const run = (m: Mutation, files: string[]) => {
  const tool = m.tool ?? 'arch';
  const cmd = tool === 'arch' ? ['bun', 'run', 'arch:check']
    : tool === 'tsc' ? ['./node_modules/.bin/tsc', '--noEmit']
    : tool === 'test' ? ['bun', 'test', `./${m.test}`]
    : ['./node_modules/.bin/biome', 'lint', '--max-diagnostics=none', ...files];
  const p = Bun.spawnSync(cmd, { cwd: root });
  return p.stdout.toString() + p.stderr.toString();
};
let bad = 0;
for (const m of M.filter((x) => only.length === 0 || only.includes(x.id))) {
  const undo: (() => void)[] = [];
  for (const [path, text] of Object.entries(m.files ?? {})) {
    const abs = join(root, path);
    const dir = dirname(abs); const madeDir = !existsSync(dir);
    mkdirSync(dir, { recursive: true }); writeFileSync(abs, text);
    undo.push(() => rmSync(madeDir ? dir : abs, { recursive: true, force: true }));
  }
  for (const [path, [from, to]] of Object.entries(m.edits ?? {})) {
    const abs = join(root, path); const was = readFileSync(abs, 'utf8');
    if (!was.includes(from)) { console.log(`${m.id}: нет строки «${from}» в ${path}`); bad++; continue; }
    writeFileSync(abs, was.replace(from, to)); undo.push(() => writeFileSync(abs, was));
  }
  let out = '';
  try { out = run(m, Object.keys(m.files ?? {})); } finally { for (const u of undo.reverse()) u(); }
  const missed = m.expect.filter((e) => !out.includes(e));
  if (m.gap !== undefined && out.includes(m.gap)) missed.push(`пробел закрыт: ${m.gap} в отчёте`);
  const lines = out.split('\n').filter((l) => /zz-mut|^ARC-1[46]|TS2307|ARC-02:|CH-01|UI-06|NM-01/.test(l));
  console.log(`${missed.length ? 'НЕ ПОЙМАНО' : m.gap ? 'пробел' : 'ок'}\t${m.id}. ${m.what}`);
  for (const l of lines.slice(0, 6)) console.log(`\t  ${l.slice(0, 200)}`);
  if (missed.length) { bad++; for (const e of missed) console.log(`\t  нет: ${e}`); }
}
const dirty = Bun.spawnSync(['git', 'status', '--porcelain', '--untracked-files=all'], { cwd: root }).stdout.toString()
  .split('\n').filter((l) => l.includes('zz-mut'));
if (dirty.length) { bad++; console.log(`после отката остались: ${dirty.join(', ')}`); }
console.log(`мутаций с промахом: ${bad}`);
process.exit(bad === 0 ? 0 : 1);
```

### `f5-core081.sh`

```bash
#!/usr/bin/env bash
# Ф5 u7-layout: подъём dmg-core 0.8.1 (D-112: модуль → корень домена — ARC-04; карта линтера
# исключает весь тестовый код). После тега v0.8.1 (ответ Нурболата). bash f5-core081.sh <корень> [спецификатор]
# Спецификатор по умолчанию — git+ssh…#v0.8.1; для прогона на копии — git+file://<bare>#v0.8.1.
set -euo pipefail
cd "$1"; SPEC="${2:-git+ssh://git@github.com/recode-ak/dmg-core.git#v0.8.1}"
test -z "$(git status --porcelain)" || { echo "рабочее дерево не чистое — стоп"; exit 1; }
files=$(git ls-files '*package.json' | xargs grep -l 'dmg-core.git#v0.8.0')
test "$(echo "$files" | wc -l)" = 13 || { echo "ожидалось 13 package.json с dmg-core#v0.8.0:"; echo "$files"; exit 1; }
echo "$files" | xargs sed -i "s|git+ssh://git@github.com/recode-ak/dmg-core.git#v0.8.0|$SPEC|"
bun install >/dev/null
grep -q '"version": "0.8.1"' node_modules/dmg-core/package.json
test -z "$(find . -path '*/node_modules/*/node_modules/dmg-core' -o -path './*/*/node_modules/dmg-core' | grep -v '^./node_modules/dmg-core$' || true)" \
  || { echo "вторая копия dmg-core"; exit 1; }
# biome: строки карты (последний шаблон — !**/*.test.ts) — как у карты 0.8.1; обход TST-07 Ф4 снят
bun -e '
const p = "biome.json"; const c = await Bun.file(p).json();
const EXTRA = ["!**/*.fixture.ts", "!**/*.test-kit.ts"]; let n = 0;
for (const o of c.overrides) {
  if (o.includes.at(-1) !== "!**/*.test.ts") continue;
  o.includes = [...o.includes.filter((g) => !EXTRA.includes(g)), ...EXTRA]; n++;
}
if (n !== 16) throw new Error(`строк карты ${n}, ожидалось 16`);
await Bun.write(p, JSON.stringify(c, null, 2) + "\n");
console.log(`biome: строк карты ${n} — без тестового кода D-70`);'
./node_modules/.bin/biome format --write biome.json >/dev/null
bun run dmg:sync >/dev/null && bun run agents:sync >/dev/null
bun run dmg:check >/dev/null && bun run agents:check >/dev/null
echo "dmg-core 0.8.1: $(git status --porcelain | wc -l) файлов"
```

`f3-deps.ts` — приложение брифа Ф3 без изменений (копия — `scripts/f3-deps.ts`).

---

## Отчёты (вписаны оркестратором)

**Шаг 0.1 (`dmg-test-designer`, Opus high).** Т-П1 — `layer-checker.test.ts` («модуль → корень домена — ARC-04 (D-112), корень → модуль — без нарушения»); Т-П2 — `project-scaffold.e2e.test.ts` (`do-uc.fixture.ts`, `a.test-kit.ts` → `[]`), `project-scaffold.monorepo.test.ts` (`includes` с двумя исключениями). Red 4/193 по существу. Код и документы `0001-…patch` наложены без тестов; `verified:` — `0237dac` (SHA прототипа `87c59de` заменён). `dmg-core`: `0237dac`, `b307667`.

**Шаг 2 (`dmg-test-designer`, Opus high).** Т-1…Т-5 по брифу; сверх брифа — отказ `OpenSchoolArch.at` «место слоя … не известно» (ветка решения 3). Red 10 файлов: нет `SchoolCodes`, `./open-school-bot-codes`, `ChatExamples` у графа; NM-01 — по существу. После `f5a-code.patch` — 3681/1 (только NM-01), `5c5e4f0`.

**Шаг 6 (`dmg-test-designer`, Opus high).** Т-6…Т-9 по брифу; в тест раннеров добавлена единица `authoring/tool` (ветка `authoring/` решения 4). Red 4 по существу (+3 фикстуры — шаблон `D-OS`). После `f5c-code.patch` — `CI=true check` 3686/0, `f64892b`.

**Шаг 10 (`dmg-reviewer`, Opus high).** error нет. 5b — 53 R100; критерии 3, 11 — ок; `biome.json` — ни одно правило не выпало; подгонки тестов под код не найдено (оговорка: бриф писан по прототипу); тест сверх брифа оправдан; D-OS-7 сходится с кодом; патч `dmg-core` — `toOwnRoot` до `sameLayer`, положительные TST-07 в e2e остались.
- warn: npm-список D-OS-7 только на `logic`/`chat` — новый канал и `frontend/{app,<канал>-kit}` молча без запретов → `naming.md` «Фронт», список «Новый канал модуля» (оркестратор); машинная сверка «слой `fe-*` ↔ override» — кандидат, не заведён (канал один);
- warn: TST-08 «тестовые входы» — разрешение `*.test-kit.ts` не держало ничего, «TST-07» неверно → фикстура `expect: none`, строка исправлена; override (а) — фикстура только на `logic` → `platform/ui/src/d-os-7-grammy`; `node:fs`, `dmg-ui/testing/fixtures` — фикстуры (`dmg-test-designer`, Sonnet; каждая доказана поломкой `biome.json`); мутация 15 и UI-28 описание → сборка — в строке TST-08;
- info: `chat-ui` в тестах описания и кода — текст D-OS-7 и `rules.md` дополнены (override не сужен: проще); `*.fixture.ts` фронта строже D-70 — оставлено (дыры нет); `unitPattern` без `/src` — громкий отказ, оставлено; CODE-04 — ссылки на бриф в `domain-arch.test.ts` и D-OS-7 → D-OS-7 / Ф7; данные сканера без `bot/`; `dmg-core` `rootViolation` — ветка «без dependsOn» недостижима (корень без модуля в `LayerMap` — только у `domain`), это обобщение на слой по модулям, а не мёртвый код — оставлено; `project-files.ts:202` (ослабление стиля тестов) — `*.fixture.ts`/`*.test-kit.ts` не добавлять (D-112 — о карте, не о стиле).
