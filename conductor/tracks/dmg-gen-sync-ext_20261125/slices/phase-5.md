# Бриф среза: dmg-ui / Ф5 — вход поставщика `dmg-ui/dmg-core` и вид `ui-module`

Репо `~/dev/tools/dmg/dmg-ui`, HEAD `a367033` (`v0.6.0`); база — 5433 pass / 0 fail / 272 файла (ориентир, не сверял). Платформа — `dmg-core` `v0.9.0` (`834e52e`). Ссылки `файл:строка` — на эти HEAD. Spec: Р-8, Р-12, ФР-7. Режим «Стандарт»: вид — эталон для Ф6. Черновик — `dmg-tech-lead` (Opus, high), 2026-11-26.

**Расхождения с планом (внесены в план):** состав `exports` закрепляет `checks/package-manifest.test.ts:12–27` (`package-manifest.testing.test.ts` — только вход `dmg-ui/testing`); dev `dmg-core` сейчас `#v0.8.0`, подъём включает и D-112 (0.8.1); генератор — новый пакет `packages/gen` (ядро `packages/core` запрещает `node:*`, `dmg-core/gen` и слова канала); проба Ф9 — `gen ui-module courses runners/u7-bot` (раннер — аргументом).

**Запрет авторам кода (CODE-04).**
- В коде, JSDoc и тестах `dmg-ui` нельзя ссылаться на `Р-NN`, `ФР-N`, «Ф5», «бриф», «фаза N». Запись `Т-`/`С-`/`ФР-`/`Ф[0-9]`/«бриф» ловит `checks/track-references.test.ts:95–102`. `Р-NN` (кириллица) сканер не ловит — проверка `rg`.
- `D-UI-N` этого трека ещё нет (пишется в Ф7) — не ссылаться.
- Разрешено: `D-113 \`dmg-core\`` (записано, `docs/decisions.md:127` пакета `dmg-core`), D-UI-110, D-UI-117. Не больше одного `D-NN` на файл, в шапке.
- Имена в тестах — нейтральные (`@acme/*`), без `u7`.

## Границы

| Файл | Сейчас | Правка |
|---|---|---|
| `package.json` | `exports` `:16–29`; `peerDependencies.dmg-core` `^0.8.0` `:31`; dev `#v0.8.0` `:50` | peer `^0.9.0`, dev `#v0.9.0` (шаг 0); `exports["./dmg-core"]: "./packages/gen/src/index.ts"` |
| `bun.lock` | `dmg-core` `79c0e7e` `:95` | `bun install` (шаг 0) |
| `packages/gen/src/**` | — | новый пакет: вход, вид, помощники (решение 1) |
| `checks/package-directions.ts` | `TABLE` `:10–16`, `TEST_TABLE` `:19–24` | `gen: []`; в тестах `gen: ['core']` |
| `checks/core-import-scanner.ts` | зоны `standard()` `:93–…` | зона `packages/gen/src/` (решение 9) |
| `scripts/consumer-smoke.sh` | 12 входов `:3`, `:66–77`, `:80–91` | + `import * as dmgCore from 'dmg-ui/dmg-core'` и `'dmg-ui/dmg-core': dmgCore`; «тринадцати» |
| Тесты `checks/` | `package-manifest.test.ts:12–27`; `repo-file-names.test.ts:27–39`; `core-import-scanner.test.ts:295–302`; `package-directions.test.ts:126–…` | см. «Red-тесты» |

**Не трогать:**
- `packages/core|chat-ui|tg-bot|web-ui|example/**`. Учебный проект — только образец для чтения.
- Документы `docs/**`, `README.md`, `llms.txt` — это Ф7, перечень ниже.
- Версию `0.6.0` (Ф7); `skills/`, `agents/` (Ф7).
- Репо `dmg-core`: тег `v0.9.0` уже стоит, правок нет.

## Решения брифа

1. **Где код — новый пакет `packages/gen`** (вариант A, рекомендован).
   - Вход `dmg-ui/dmg-core` → `packages/gen/src/index.ts`. `PackageManifest.entries` требует цель под `packages/<пакет>/` (`checks/package-manifest.ts:34–47`).
   - Своего `package.json` у `packages/gen` нет: корень поставщика для `ProviderPackage` — корневой `package.json` `dmg-ui`.
   - Отвергнуто:
     - B — `packages/core/src/gen`: запреты ядра (см. выше);
     - C — шаблоны по пакетам каналов: три входа ради двух строк шаблона.
   - Новый пакет — строка в таблице направлений «решением» (`package-directions.ts:9`). Решение пишется в Ф7 (`D-UI-N`); до тега `v0.7.0` его перенос стоит одну-две правки.

2. **Раскладка `packages/gen/src`** (CODE-01: файл = класс, типы — в `*.types.ts`):

   | Файл | Что | Для Ф6 |
   |---|---|---|
   | `index.ts` | `export const gen: GenProvider = { kinds: [new UiModuleKind()] }`; шапка JSDoc со ссылкой на D-113 `dmg-core` | Ф6 дописывает виды |
   | `ui-module-kind.ts` | `UiModuleKind implements GenProviderKind`: `name = 'ui-module'`, `usage = '<модуль> [<раннер>…]'`, `plan(args, { layout })`; шаблоны — приватные методы (если файл выйдет больше ~250 строк — класс `UiModuleSources` рядом) | образец формы вида |
   | `front-layout.ts` (+ `.types.ts`, `.const.ts`) | `FrontLayout(layout, module)` — три дерева модуля: каталог описания и модуля в нём, `logic`, каналы `FrontChannel { name, layer, dir, tech? }`, пакет слоя, спецификатор импорта описания из каталога; в `.const.ts` — таблица технологий каналов | **общий**: story/screen/notification кладут файлы в те же три дерева |
   | `ui-name.ts` | `UiName` — проверка kebab-case, `pascal()`, `camel()` | **общий**: имена сторис, экранов, уведомлений |
   | `root-manifest.ts` | `RootManifest.read(root)` — `package.json` корня: строка версии `dmg-ui`, покрытие каталога `workspaces` | только `ui-module` |

   Помощники окупаются: деревья модуля, импорт описания и имена нужны всем четырём видам Р-8. Отдельных тестов помощники не получают (TST-08/09): поведение проверяется через план вида. Исключение — ветка, не видимая через план.

3. **Импорты кода пакета** — только `dmg-core/gen` (`GenError` — значение, остальное — типы), `node:path`, `node:fs`. `Bun.Glob` допустим: правило ARC-09 (`biome.json:65`) ловит только `process.env` и `Bun.env`, сканер `Bun` работает только в `web-ui/src` (`browser-globals.ts:39`).
   - Ни `dmg-ui`, ни входов каналов: генератор работает с текстом и не тянет рантайм UI в процесс `gen`.
   - `GenLayout` и `GenError` не проверяются через `instanceof`.
   - Ошибки бросаются `new GenError(...)` из `dmg-core/gen`. Ядро узнаёт их по `name` (`gen-error.ts:8`).

4. **Каналы — из `layers`, не из аргументов.**
   - Канал — слой `fe-<канал>`, кроме `fe-app` и `fe-logic` (те же занятые имена, что `TAKEN_CHANNELS`, `packages/core/src/graph/ui-layers.ts:23`). Порядок — как в конфиге (`layout.layerNames()`).
   - Шаблон реестра — по таблице технологий (`front-layout.const.ts`):
     - `chat` → `ChatViews.of` из `dmg-ui/chat-ui`;
     - `web` → `PageViews.of` из `dmg-ui/web-ui`.
   - **Прочий канал (в том числе `telegram`) — без файлов, с заметкой.** Канал на базе держит только перекрытия (`naming.md:88`, `story-screen-notification.md` §10 п. 5); у `profile` и `users` в примере каталога `telegram` нет. Технологию и базу канала из `layers` не узнать: они есть в графе проекта (`UiChannelSpec`), а `gen` граф не читает.
   - Нет ни одного слоя `fe-<канал>` → `GenError`.
   - Вариант B — `GenError` на неизвестный канал. Отклонён: прецедент `dmg-core` — подсказка, а не отказ (`app-wiring.ts:122–141`).

5. **Раннер — позиционными аргументами** `ui-module <модуль> [<раннер>…]`: `<раннер>` — каталог единицы от корня (`runners/bot`). На каждый созданный пакет единицы и каждый раннер в план идёт `PlannedDependency { path: join(layout.root, <раннер>, 'package.json'), name, version: 'workspace:*' }` (форма фикстуры, `example-provider/dmg-core.ts:49–55`). Нет `package.json` у раннера — подсказка `applyPlan` «Вставь вручную».
   - Без раннера и с пакетами — заметка (текст 6).
   - Раннер при раскладке без пакетов — `GenError` (текст 7).
   - Отвергнуто:
     - B — раннер в `layers`: он стал бы слоем `ArchApp.layers` проекта (Ф8 читает `layers` целиком);
     - C — поиск раннеров по `workspaces`, зависящим от пакета описания: неявно, лишний обход.
   - **Следствие для плана:** команда пробы Ф9 — `gen ui-module courses runners/u7-bot` (`plan.md:179`, `:187`). Правку записывает оркестратор.

6. **Версия `dmg-ui` в `package.json` единиц** — та же строка, что у корня проекта: `dependencies['dmg-ui']`, иначе `devDependencies['dmg-ui']`. Нет ни там, ни там (или нет `package.json` корня), а единица — пакет → `GenError` (текст 8). Читается синхронно через `readFileSync(join(layout.root, 'package.json'))`, только если у какого-то слоя вида есть `package`.
   - Почему не `^<версия>`, как у `dmg-core` (`package-source.ts:100–107`): потребитель с `dmg-ui` по git-тегу получил бы `^0.7.0`, которого нет в npm, — `bun install` упадёт. В u7-school у корня `"dmg-ui": "git+ssh…#v…"` (`package.json:18`).
   - Новое поле `GenContext` не нужно: `dmg-core` не меняется.
   - Вариант B — запасной `^<версия>` из константы пакета (как `UI_VERSION`, `ui-kinds.ts:11`, с тестом сверки). Это ещё одна константа на каждый релиз.
   - `dmg-core` в зависимости единиц не попадает: созданные файлы его не импортируют (ARC-14). Он peer `dmg-ui`.

7. **`workspaces`** `GenPlan` не правит: `applyPlan` вписывает JSON только в `dependencies` (`dmg-core` `apply.ts:144–159`). На каждый каталог пакета единицы (`relative(layout.root, pkg.dir)`, через `/`) — проверка `new Bun.Glob(<шаблон>).match(<каталог>)` по `workspaces` корня (массив строк). Каталог не покрыт → заметка (текст 4). В u7-school его покрывает `frontend/*/*` (`package.json:58`).

8. **План `ui-module <m> [<раннер>…]`.** Отказы — по порядку, первый бросает `GenError`:

   | # | Условие | Текст |
   |---|---|---|
   | 1 | нет модуля | `Для «ui-module» нужен модуль — ui-module <модуль> [<раннер>…]` |
   | 2 | `<m>` не kebab | `ui-module: модуль «<m>» — имя в kebab-case (a-z, 0-9, дефисы)` |
   | 3 | нет `ui` / `fe-logic` в `layers` | текст `dmg-core`: `слой «ui» не задан в .dmg/config.json (layers)` (`layout.ts:181`); свой не пишется |
   | 4 | нет каналов | `ui-module: в layers нет каналов — нужен слой fe-<канал>` |
   | 5 | `<m>` = `app` | `ui-module: модуль «app» — каталог совпал бы со слоем fe-app, имя зарезервировано` |
   | 5 | `<m>` = `<канал>-kit` | `ui-module: модуль «<m>» — каталог совпал бы со слоем <m> канала <канал>, имя занято` (тексты как у `ui-layers.ts:179–188`) |
   | 6 | у `fe-logic` или канала с шаблоном есть `package`, у `ui` нет | `ui-module: у слоя «ui» нет package — пакеты кода и каналов импортируют описание по имени пакета (layers.ui.package)` |
   | 7 | раннер при раскладке без пакетов | `ui-module: раннер «<r>» — у слоёв модуля нет package, подключать нечего` |
   | 8 | нет строки `dmg-ui` у корня | `ui-module: dmg-ui нет в package.json корня (dependencies, devDependencies) — версия для пакетов единиц берётся оттуда` |

   **Файлы** (имена: `M = UiName.pascal`, `mm = camel`, `C = Pascal(канал)`):
   - `<ui>/<m>/<m>.ui-module.ts`:
     - `import { UiModuleDef } from 'dmg-ui';`, затем `// gen:imports`;
     - JSDoc и `export const <M>UiModuleDef = UiModuleDef.define({ name: '<m>', label: 'TODO: название модуля', description: 'TODO: что даёт модуль', screens: [ // gen:screens ], stories: [ // gen:stories ], notifications: [ // gen:notifications ] });`;
     - `TODO` в тексте ловит UI-13 (`rules.md:43`), как в `dmg-core` (`kinds/module.ts`).
   - `<logic>/index.ts`: шапка-комментарий и `export { <mm>Codes } from './<m>-codes';`.
   - `<logic>/<m>-codes.ts`:
     - `import { CodeLoaders } from 'dmg-ui';`, импорт `<M>UiModuleDef` из описания, `// gen:imports`;
     - `export const <mm>Codes = (): CodeLoaders => CodeLoaders.of(<M>UiModuleDef, [ // gen:codes ]);`.
   - Канал с технологией:
     - `<канал>/index.ts` — `export { <mm><C>Views } from './<m>-<канал>.views';`;
     - `<канал>/<m>-<канал>.views.ts` — импорт фабрики и описания, `// gen:imports`, `export const <mm><C>Views = <Фабрика>.of(<M>UiModuleDef, [ // gen:views ]);`.
   - **Импорт описания:**
     - `layerPackage('ui', m)?.name` (`@acme/ui`);
     - без пакета — относительный путь от каталога файла к каталогу `ui`, с `/` (в примере `../../../platform/ui`, `frontend/profile/logic/profile-codes.ts:5`).
   - **Пакет единицы** (слой с `package`) — по форме `dmg-core` (`kinds/module-package.ts:30–43`):
     - `<pkg.dir>/package.json`: `{ name, private: true, type: 'module', exports: { '.': './src/index.ts' }, scripts: { test: 'bun test --pass-with-no-tests' }, dependencies: { '<ui-пакет>': 'workspace:*', 'dmg-ui': <строка корня> } }`, JSON с отступом 2 и `\n`;
     - `<pkg.dir>/tsconfig.json` — `{ "extends": "<pkg.root>/tsconfig.json", "include": ["src"] }`.
   - **Не создаются:**
     - `<m>-codes.types.ts`: подменять в пустом модуле нечего, а пустой тип `{}` ловит biome. Появляется с первым экраном — автором или видом Ф6;
     - тесты: тестировать нечего;
     - `public.ts`.

   **Правка:** `{ path: <ui>/index.ts, marker: '// gen:exports', line: "export { <M>UiModuleDef } from './<m>/<m>.ui-module';" }`. Нет маркера — подсказка «Вставь вручную». Строка совпадает с образцом `platform/ui/index.ts:8`.

   **Заметки**, по порядку (пути — `relative(layout.root, …)`):
   1. `Подключи <M>UiModuleDef в modules набора UI (<ui>/<набор>.set.ts).`
   2. `Подключи реестры <mm>Codes, <mm><C>Views… к сборкам оболочки (AppCodeLoaders, AppChatViews, AppPageViews).`
   3. На пропущенный канал: `Канал «<канал>»: реестр не создан — шаблоны есть для chat (ChatViews) и web (PageViews); канал на базе держит только перекрытия (<mm><База>Views.over).`
   4. На непокрытый каталог: `Добавь «<каталог>» в workspaces package.json корня.`
   5. Если есть пакеты: `Затем bun install — чтобы пакеты единиц появились в node_modules.`
   6. Пакеты есть, раннера нет: `Раннер не указан: объяви <пакеты> (workspace:*) в package.json оболочки — или передай каталог: ui-module <m> <раннер>.`

   **Маркеры** `// gen:imports|screens|stories|notifications|codes|views|exports` — контракт для Ф6: сторис, экран и уведомление дописывают в эти места.

9. **Зона импорта `packages/gen/src/`** в `CoreImportScanner.standard()`, без `.test.ts`: `allowed: ['node:fs', 'node:path', 'dmg-core/gen']`, `allowedPaths: ['packages/gen/src']`, `forbidden` — как у соседей. Зачем: у каждого пакета есть зона, а без неё вход мог бы незаметно потянуть рантайм UI. Тест `:374` («каждая зона захватывает файл») выполняется.

## Шаги

0. **Оркестратор — подъём `dmg-core`**:
   - peer `^0.9.0`, dev `git+ssh://…/dmg-core.git#v0.9.0`, `bun install`, `bun run check`;
   - числа — в план; отдельный коммит по образцу `9577e0a`.
   - Использований `dmg-core.json` в `dmg-ui` нет. `graph.json` встречается только в названии теста `packages/core/src/graph/ui-graph-provider.test.ts:669` (сериализация, не путь) и в документе `docs/guides/story-screen-notification.md:148` (Ф7).
   - Чувствительны к D-112 (0.8.1, «модуль → корень своего слоя», `LayerChecker`):
     - `packages/example/src/runners/dialog/example-dialog.arch.test.ts`, `example-dialog.arch.layers.test.ts`;
     - `packages/core/src/graph/ui-layers.test.ts`, `ui-layers.units.test.ts`;
     - `packages/chat-ui/src/graph/chat-graph-provider.test.ts`, `…/rules/entry-point.rule.test.ts`, `…/community-capabilities.rule.test.ts`;
     - `checks/core-import-scanner.example*.test.ts`.
   - Biome-плагины между v0.8.0 и v0.9.0 не менялись.
   - Красное — эскалация до шага 1.
1. **`dmg-test-designer`** (Sonnet, high): тесты ниже и правки данных в `checks/`.
   - `node_modules` временного проекта собирается до первого вызова CLI: промах `Bun.resolveSync` кэшируется.
   - Ожидаемо красное по существу: нет `packages/gen/src/*`, нет `exports["./dmg-core"]`, нет строк в таблице направлений и зоне.
2. **Автор** (Opus):
   - порядок: `UiName` → `FrontLayout` (+ `.types`, `.const`) → `RootManifest` → `UiModuleKind` → `index.ts` → `exports` → `PackageDirections` → зона `CoreImportScanner` → `consumer-smoke.sh`;
   - затем `bun run check`;
   - тесты не правит, расхождение теста с брифом — эскалация.
3. **`dmg-reviewer`** (Opus):
   - CODE-04 (`rg -n "Р-[0-9]|ФР-|D-UI-12[3-9]" packages/gen checks`);
   - TST-08: нет дублей между тестами плана и CLI, помощники отдельно не тестируются;
   - шаблоны — по форме примера и biome (2 пробела, одинарные кавычки, запятые в конце).

### Red-тесты

`checks/package-manifest.test.ts`:
1. `:12–27` — список ключей `exports` с `./dmg-core`, название теста обновить (смена утверждения — строкой в `summary.md`).
2. `:35–53` — без правок; зеленеет после правки smoke-скрипта.
3. Новый: состав `dmg-ui/dmg-core` — `Object.keys(await import('dmg-ui/dmg-core'))` равно `['gen']`, `gen.kinds.map((k) => k.name)` равно `['ui-module']`. Тест лежит в `checks/`: из `packages/gen/src` свой вход импортировать нельзя (`package-directions.ts:89–90`).

`checks/package-directions.test.ts`, «таблица репо» (`:126–…`):
4. `packages/gen/src/f.ts` → `dmg-ui` — нарушение (нет направления).
5. `packages/gen/src/f.test.ts` → `dmg-ui/testing` — разрешено.

`checks/core-import-scanner.gen.test.ts` (новый, по образцу `.chat-ui.test.ts`), плюс `'packages/gen'` в цикле `core-import-scanner.test.ts:295–302`:
6. `node:path`, `node:fs`, `dmg-core/gen` — разрешены; `dmg-ui`, `dmg-ui/chat-ui`, `dmg-core/cli` — нарушения.

`checks/repo-file-names.test.ts:27–39` — `'packages/gen/src'` в `others` (данные).

`packages/gen/src/ui-module-kind.test.ts`. Раскладка — `GenLayout.from(ProjectConfig.parse({ layers }), root)`, `root` — временный каталог с `package.json` (`workspaces: ['platform/*','frontend/*/*','runners/*']`, `dependencies['dmg-ui']`). Слои: `ui` (`platform/ui/src`, `@acme/ui`), `fe-app`, `fe-logic` (`frontend/{m}/logic/src`, `@acme/fe-{m}`), `fe-chat`, `fe-telegram`, `fe-web` (то же с `-{канал}`), `chat-kit`:
7. `courses runners/bot`:
   - точный список относительных путей файлов: 1 + 4 (`logic`) + 4 × 2 (`chat`, `web`) — 13; `telegram` нет;
   - правка `index.ts`;
   - три `PlannedDependency` в `runners/bot/package.json`;
   - заметки 1, 2, 3, 5 — точным списком.
8. `package.json` и `tsconfig.json` единицы `logic` — поля решения 8; `dmg-ui` — строка корня. Отдельный случай — строка из `devDependencies`.
9. Тексты:
   - импорт описания `@acme/ui`;
   - `ChatViews.of` из `dmg-ui/chat-ui`, `PageViews.of` из `dmg-ui/web-ui`;
   - все маркеры решения 8 на месте.
10. **`UiFileNames` по плану — `[]`**. Файлы — `.ts` плана `{ path: relative(root, …), text }`. Зоны — из того же литерала `layers`: `ui: 'platform/ui/src'`, `logic: 'frontend/{m}/logic/src'`, `channels` — только каналы с файлами (`chat`, `web`); `kits` и `shells` не задаются. Пустых зон так нет. Модули `courses` и `my-courses` (дефис проверяет `pascal`/`camel`).
11. `workspaces: ['frontend/*/logic']` → заметка 4 для `chat` и `web`, не для `logic`.
12. Без раннера → заметка 6, `dependencies` нет.
13. Отказы 1, 2, 4–8 — таблица случаев одним тестом, сравнение по `message` (`GenError.is`). Отказ 3 — по одному на `ui` и `fe-logic`: виден текст `dmg-core`.

`packages/gen/src/ui-module-kind.example.test.ts` — образец. Раскладка `single` учебного проекта от корня репо: слои — литерал по `packages/example/src/runners/example-arch.const.ts:27–37` с префиксом `packages/example/src/`, без `package`:
14. План `profile`:
    - пути — ровно `profile.ui-module.ts`, `logic/{index,profile-codes}.ts`, `{chat,web}/index.ts`, `{chat,web}/profile-{chat,web}.views.ts`, и каждый есть на диске;
    - у каждого файла — те же экспорты-значения (`export const|class|function` и `export { x }` без `export type`), что у файла примера;
    - импорт описания — `'../../../platform/ui'`, как в примере;
    - в обоих текстах есть `.of(ProfileUiModuleDef,`;
    - строка правки дословно есть в `platform/ui/index.ts`;
    - файлов `telegram` нет, заметка 3 есть (у `profile` в примере каталога `telegram` нет).

`packages/gen/src/ui-module-kind.cli.test.ts` — сквозной через `dmg-core/cli`: `new DmgCoreCli(await PackageSource.load(<корень репо>/node_modules/dmg-core))`, временный проект с `.dmg/config.json` (`providers: ['dmg-ui']`, `layers` теста 7), `node_modules/dmg-ui` — симлинк на корень репо:
15. Dry-run `['ui-module','courses','runners/bot']`:
    - `ok`;
    - первая строка начинается с `Вид «ui-module» — dmg-ui, слои:`;
    - есть «Будет создан…»;
    - ничего не записано.
    Это критерий плана «`dmg-ui/dmg-core` резолвится потребителем».
16. `--write`: файлы созданы, в `runners/bot/package.json` — три зависимости `workspace:*`.
17. Без модуля → `ok: false`, `Ошибка: Для «ui-module» нужен модуль …`. Проверяет, что ядро узнаёт `GenError` вида по имени.

Проверки двух копий `dmg-core` в `dmg-ui` нет. Чужой `GenError` по `name` закрыт тестом 13 Ф3 в `dmg-core`, повтор здесь — TST-08.

**TST-08.**
- Удалений нет.
- Смена утверждения — только тест 1.
- Уровни: план и тексты — `ui-module-kind.test.ts`; образец — `.example.test.ts`; связка с ядром — `.cli.test.ts` (только запись, отказ и резолв); вход и `exports` — `checks/`.
- Ориентир числа — 5433 + ~20.

## Было → станет

| Элемент | Было | Станет |
|---|---|---|
| `dmg-core` | peer `^0.8.0`, dev `#v0.8.0` | `^0.9.0`, `#v0.9.0` |
| `exports` | 12 входов | + `./dmg-core` → `packages/gen/src/index.ts` |
| Пакеты репо | `core`, `chat-ui`, `tg-bot`, `web-ui`, `example` | + `gen` (направления: `[]`, в тестах `core`) |
| Генератор UI | «пока нет» (`docs/reference/naming.md:168`) | вид `ui-module`; общие `FrontLayout`, `UiName` для Ф6 |
| Smoke | 12 входов | 13 |

## Сохраняемое поведение

- Все прежние входы и их состав. Закрепляют:
  - `package-manifest.test.ts:12–27` (меняется), `:55–91` (`dmg-ui`), `:93–110`;
  - `package-manifest.testing.test.ts` (`dmg-ui/testing`);
  - `package-manifest.{chat-ui,example,web-ui}.test.ts`.
- Нет `dependencies` (`:112–114`) и peer — ровно `dmg-core`, `valibot` (`:116–121`): вид не добавляет зависимостей пакету.
- Состав закрепляют:
  - новый тест 3 — Ф6 дописывает виды в его список;
  - `core-import-scanner.test.ts:374–386` (зона с файлами);
  - `repo-file-names.test.ts` (NM-01 на коде `gen`).
  - Вне границ среза таких тестов нет.
- Ядро `packages/core` не меняется: слова канала и импорты ядра прежние.

## Внешние зависимости

- **`dmg-core/gen` v0.9.0:**
  - `GenError`, типы `GenProvider`, `GenProviderKind`, `GenContext`, `GenPlan`, `PlannedFile`, `PlannedEdit`, `PlannedDependency`, `LayerPackage` (`src/gen/index.ts`);
  - `GenLayout.root`, `layerNames`, `layerDir`, `layerPackage` (`layout.ts:85`, `:141–161`);
  - `ProjectConfig.parse`, `GenLayout.from` — тесты.
  - **`dmg-core/cli`** — только в тестах: `DmgCoreCli`, `PackageSource`; `ProviderPackage` оттуда — только тип.
  - Правок `dmg-core` нет.
- **Расхождение в документах `dmg-core`, вне границ:** `docs/guides/provider-extension.md:110` называет `layout.root` «абсолютным корнем», а CLI передаёт `'.'` (`src/cli/main.ts:51`). Вид строит пути `join`/`relative` от `root` и от этого не зависит. Поправить при следующей правке `dmg-core`.
- **Передача в Ф8 (u7-school, `.dmg/config.json`):**
  - пакеты нужны у `ui` (`@u7-scl/ui`), `fe-logic` (`@u7-scl/fe-{m}`) и `fe-chat` (`@u7-scl/fe-{m}-chat`). Иначе отказ 6 или относительный импорт между пакетами (ARC-15);
  - места — строго как `placeOf` (`scripts/domain-arch.ts:101–110`).
- **Передача в Ф9:** команда `gen ui-module courses runners/u7-bot` (решение 5).

## Открытые вопросы

Стратегических нет. Тактические решены выше вариантами с рекомендацией; до тега `v0.7.0` пересмотр каждого стоит одну-две правки:
1. Пакет `packages/gen` вместо ядра (реш. 1).
2. Каналы из `layers` и шаблоны только `chat`/`web` (реш. 4).
3. Раннер аргументом (реш. 5); правка команды Ф9 в `plan.md` — за оркестратором.
4. Версия `dmg-ui` из корня, без запасного варианта (реш. 6).
5. Без `<m>-codes.types.ts` (реш. 8).

## Правила

- `dmg-core`: CODE-01, CODE-02 (плагин `code-02-class-members.grit`, `biome.json:54`), CODE-03, CODE-04, ARC-09 (`arc-09-no-env.grit`), ARC-14 и ARC-15 (зависимости созданных единиц — ровно их импорты), TST-04, TST-05, TST-06, TST-08, TST-09.
- `dmg-ui`: NM-01 (план и код `gen`), UI-13 (`TODO` в текстах), UI-34 (входы `index.ts`), UI-28…UI-33 (слои), D-UI-110, D-UI-117.
- `dmg-core`: D-113 (контракт вида: признаки, синхронный `plan`, флаги — у ядра).

## Документы

Срез `dmg-core` не правит — `docs:impact` не нужен. Документы `dmg-ui` — Ф7, перечень:
- `docs/reference/naming.md` — §6 «пока нет» (`:168`) снять, вид `ui-module`, аргументы, маркеры; §3 — пакет `gen`;
- гайд видов генератора;
- `llms.txt`, `README.md` — вход `dmg-ui/dmg-core`;
- `docs/guides/story-screen-notification.md:148` — `.dmg/graph.json`;
- `D-UI-N`: пакет `gen` и направления, вход `./dmg-core`, peer `^0.9.0`, решения 4–8.

## Критерии приёмки

- `bun run check` зелёный на `dmg-core` `v0.9.0`; тестов — база шага 0 + новые, удалений нет.
- `dmg-ui/dmg-core` резолвится: тест 3 и сквозной тест 15. В dry-run `ui-module` раскладка совпадает с `naming.md` (тесты 7, 14).
- `UiFileNames` по плану — `[]` (тест 10).
- Ядро `packages/core` не тронуто (`git diff --stat packages/core` пуст).
- `rg -n "Р-[0-9]|ФР-[0-9]|D-UI-12[3-9]" packages/gen checks scripts` — пусто.
- В `packages/gen/src` нет `instanceof` (`rg -n "instanceof" packages/gen/src --glob '!*.test.ts'` — пусто).

## Риски

- **Кэш `Bun.resolveSync`** в CLI-тесте: `node_modules` собирать до первого вызова, каталог — свой на каждый тест.
- **Формат созданного кода** — по biome примера. Проверки biome на плане нет: настоящая сверка — Ф9 (dry-run) и первый `--write` у потребителя.
- **Ф6, вставка импорта в непустой импорт:** `CodeLoader` к уже импортированному `CodeLoaders` из `dmg-ui` — как `ImportBlock` `dmg-core` поведёт себя с двумя импортами из одного модуля, не проверено. Проверить первым в Ф6. В Ф5 неиспользуемый `CodeLoader` не импортировать (`noUnusedImports`).
- **Объявление в шаблоне:** имена в шаблонах — только через `${…}`. Литерал `export const XUiModuleDef = UiModuleDef.define(` в коде `gen` NM-01 сочтёт объявлением вида (`ui-declarations.ts:16`).
- **Пустой модуль в наборе** даёт UI-13 (`TODO`) — это сознательно. Заметка 1 — подключать при заполнении.

## Отчёты (сводка оркестратора)

**Red (`dmg-test-designer`, Sonnet high).** Файлы: правки `checks/{package-manifest,package-directions,core-import-scanner,repo-file-names}.test.ts`; новые `checks/core-import-scanner.gen.test.ts`, `packages/gen/src/ui-module-kind{,.example,.cli}.test.ts`. Запуск: 5433 pass / 14 fail / 276 файлов, 2 файла не стартуют (нет `./ui-module-kind`) — красные по существу. Отклонения: поле файла плана — `content` (в тесте 10 → `{ path, text }`); тесты 7 и 13 разбиты по случаям; сверх брифа — приоритет `dependencies` над `devDependencies`, `*.test.ts` вне зоны `gen`. Прочтения, закреплённые тестами: заметка 3 — литерал `<База>`, заметка 1 — литерал `<набор>`; заметка 6 — пакеты через `, `; `tsconfig.json` — как `module-package.ts` `dmg-core`; порядок файлов и зависимостей не закреплён. Тесты 7–17 на реализации не проверялись (заглушку запретил классификатор).

**Реализация (`general-purpose`, Opus).** Три круга.
- Круг 1 — эскалация: спецификаторы в строках тестов давали нарушения `PackageDirections`. Дизайнер вынес их в `${…}`.
- Круг 2 — перенос строк по ширине 80 по форме biome. Новый `LineWidth`; дизайнер добавил инвариант ширины.
- Круг 3 — импорт и реэкспорт одного имени biome всегда склеивает в строку. Инвариант их пропускает.

Отступления (приняты): шаблоны — в `UiModuleSources`; `reason` `package-directions` начинается с «нет направления»; `dmg-ui` в шаблонах — через константу. `check` — 5481 / 0 / 276.

**Ревью (`dmg-reviewer`, Opus).** 0 error, 2 major, 6 minor, 4 info.
- Major (TST-08: тест имени и `usage`, `.of(ProfileUiModuleDef,` в образце) — удаляются дизайнером.
- Minor:
  - `LineWidth` расходится с biome с имени ~43 букв;
  - константы не у владельца;
  - `D-UI-121` в `package-directions.ts`;
  - `covers` для `./` и `{ packages }`;
  - битый `package.json` корня → `GenError`;
  - случай `'a'` в тесте ширины.
  Всё правится в круге 4.

**Передача в Ф6:**
- отступ маркеров `// gen:screens|stories|notifications|views|codes` зависит от формы. `applyPlan` вставляет строки без подгонки — отступ брать от маркера, иначе поправит biome `--write` у потребителя. `// gen:imports` и `// gen:exports` идут через `ImportBlock` — от отступа не зависят;
- JSDoc biome не переносит: у очень длинного имени модуля строка может выйти за 80.

**Передача в Ф7 (документы):** `docs/reference/rules.md:191` — пакет `gen` в таблице `PackageDirections`.

**Вне границ (`dmg-core`):**
- `LineWidth` и `PACKAGE_TEST` повторяют внутренние `src/gen/wrap.ts` (`fit`, `list`) и `kinds/module-package.ts:15`. Их экспорт из `dmg-core/gen` упростил бы вид — при следующей правке `dmg-core`;
- `provider-extension.md:110`: `layout.root` назван абсолютным, а CLI передаёт `'.'`.
