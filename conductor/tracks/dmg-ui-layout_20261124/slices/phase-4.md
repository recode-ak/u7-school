# Бриф среза: dmg-ui / фаза 4 — слои фронта (4a — сцены без домена, 4b — слои и правила)

- **Spec:** ФР-3, таблица «Видимость слоёв», критерии 2, 3 и 6.
- **План:** «Фаза 4», задачи 4a и 4b, критерии приёмки; «Рамка» — роли, модели, гейт, TDD, мандат.
- **Контракт:** D-UI-117 и D-UI-120 (`~/dev/tools/dmg/dmg-ui/docs/decisions.md`); номера UI-28…UI-34 и строки таблицы — бриф фазы 3, «Номера правил» и «Что из решений берут фазы 4–9»; Б-5 фазы 3 (видимость `kit`) принят.
- **Опора `dmg-core`:** D-107, D-110, D-111 (`~/dev/tools/dmg/dmg-core/docs/decisions.md:84-112`).
- **Репо и база:** `~/dev/tools/dmg/dmg-ui`, база `cc4fe90`; `dmg-core` `4fb9e13` по `git+file`.
- **Базовая линия:** `check` — 5294 pass / 0 fail / 261 файл.
- **Гейт фазы:** `bun run check` `dmg-ui`.
- Черновик — `dmg-tech-lead` (Opus, high), 2026-11-25.

## Расхождения spec/plan с кодом

1. **Мест сборки сцены через `...ExampleArch` 13, а не 9.**
   - План (`plan.md:162`) называет девять:
     - `ui-arch.ts`: `packages/core/testing/ui-arch.ts:246`;
     - `telegram-graph-scene.ts`: `packages/tg-bot/testing/telegram-graph-scene.ts:76`;
     - четыре `sceneOf`:
       - `packages/chat-ui/src/graph/chat-graph-provider.test.ts:135`;
       - `packages/chat-ui/src/graph/rules/community-capabilities.rule.test.ts:107`;
       - `packages/chat-ui/src/graph/rules/entry-point.rule.test.ts:62`;
       - `packages/chat-ui/src/graph/rules/example-limits.rule.test.ts:115`;
     - три `.arch.ts`:
       - `packages/chat-ui/testing/example/example-dialog.arch.ts:38`;
       - `packages/web-ui/testing/example/example-pages.arch.ts:11`;
       - `examples/web/src/server/example-web.arch.ts:19`.
   - Ещё четыре литерала прямо в тестах:
     - `packages/chat-ui/src/graph/rules/community-capabilities.rule.test.ts:326`;
     - `packages/chat-ui/src/graph/chat-examples.test.ts:362`;
     - `examples/web/src/server/example-web.arch.test.ts:81`;
     - `packages/web-ui/src/graph/page-graph-provider.test.ts:218` — тут `ExampleArch` нужен только для `AppGraph`, проверки слоёв нет.
   - Все 13 входят в 4a (Б-6).
2. **DEBT-6 и префикс долга.**
   - `ArchApp.debt` принимает префикс только по регулярке `/^(?:[A-Z]-)?DEBT$/` (`dmg-core/src/arch/deviation-registry.ts:10`). Значит, `<X>` — одна заглавная буква: `UI-DEBT` и `DEBT-UI` не годятся.
   - Через `ArchApp.debt` записи не пропадают молча: неверный префикс даёт исключение конфигурации (`deviation-registry.ts:34-38`).
   - Молча записи теряет только `DebtChecker` (DEBT-6, `dmg-core/debt.md:51-56`). `dmg-ui` его не запускает: «записи … автоматически не сверяются» (`dmg-ui/debt.md:12`). Поэтому DEBT-6 в этой фазе не срабатывает, правка `dmg-core` не нужна.
   - Префикс проекта по D-84 — `C-DEBT` (`dmg-core/docs/decisions.md:349`, `docs/guides/project.md:68`, `:74`). Решение — Б-10.
   - Вне границ: пример `C-DEBT-UI-1` в `conductor/architecture/numbering.md` §1 не читает `DebtRegistry` (`ID_HEADING`, `dmg-core/src/arch/debt-registry.ts:7`). Вопрос — Т-3.
3. **Расхождение 12 брифа фазы 3 закрыто.**
   - Каталог слоя на диске не нужен: `LayerMap.add` его не проверяет (`dmg-core/src/arch/layer-map.ts:361`).
   - Обязателен только ключ в `ArchApp.layers`: нет ключа или пустой список — ARC-13 (`:190-214`).
   - Необязательные `fe-app` и `<канал>-kit` проект пишет ключом, а создавать каталог не обязан.
4. **Фронт ↔ бэк (критерий 2) на проекте без `layout` не проверить.**
   - Без `layout` мест `backend` и `backend-app` нет (`layer-map.ts:216-226`, `addFramework` — только при `layout`).
   - Файл в `backend/` у такого проекта «вне слоёв» и сам видит всё (`dmg-core/src/arch/layer-checker.ts:86-89`).
   - Учебный проект — `single` без `layout` (D-UI-121), поэтому пункт «фронт ↔ бэк» он не покажет и в фазе 8.
   - Решение — вариант мини-проекта с `layout` (Б-11). В бриф фазы 8 нужна поправка: этот пункт закрыт фазой 4.
5. **`node:*` запрещён в рабочих файлах `packages/{chat-ui,web-ui,tg-bot}/testing`** (`checks/core-import-scanner.ts:364-372`, `:404-412` — `forbidden.filter` оставляет `node:*`).
   - Учебным `.arch.ts` в `testing/` нельзя брать `join` из `node:path`: пути собираются из `import.meta.dir` и `import.meta.path` шаблонной строкой.
   - `telegramScene` строит сцену через `UiScene.appOf`: зона `tg-bot/testing` разрешает `dmg-ui/testing/fixtures`, а `packages/core/testing` зон не имеет.
6. **Новый отказ `LayerMap` ломает обработку повторов в наборе.**
   - Сейчас повтор `id` в наборе — `GraphError`, то есть строка ARC-13 «граф не собран», а не исключение (`packages/core/src/graph/ui-graph-provider.ts:29-31`).
   - `LayerMap` бросает исключение на повтор имени модуля поставщика (`layer-map.ts:108-118`), а `UiSetDef` повторы модулей не отсекает (`packages/core/src/manifest/ui-set-def.ts:20-24`).
   - Если передать имена модулей как есть, `arch:check` набора с двумя одноимёнными модулями упадёт исключением. Решение — Б-3, тест — N-04.
7. **В `UiGraphSpec` нет каналов** (`packages/core/src/graph/ui-graph-provider.types.ts:5-8`).
   - Канал исполнения `UiAppDef.channel` — это идентификатор пакета (`'dmg-ui-dialog'` в `packages/chat-ui/src/dialog/dialog-channel.const.ts:2`, `'dmg-ui-pages'` в `packages/web-ui/src/page-channel.const.ts:2`), а не каталог проекта. Базу канала из него не вывести.
   - Каналы — отдельное поле (Б-2), как и сказано в D-UI-117.
8. **`rules.md` описывает только правила графа и имён** (`docs/reference/rules.md:3`, `:5`). Правила слоёв — не правила графа, поэтому вводный абзац и абзац префиксов правятся (Б-9).
9. **Устаревают тексты гайдов** — фаза 9, здесь не трогаются:
   - `docs/guides/channel-package.md:159-170` (`...ExampleArch`, `UiGraphProvider({ set, apps })`);
   - `docs/reference/naming.md:15`, `:17`, `:28`.

## Границы

**Трогаем (`dmg-ui`):**
- **Новые файлы:**
  - `packages/core/src/graph/ui-layers.ts` — класс `UiLayers`;
  - `packages/core/src/graph/ui-layers.test.ts` — мини-проект;
  - `packages/core/testing/scene/scene-entry.ts` — каталог и вход графа сцен (Б-6).
- **Код:**
  - `packages/core/src/graph/ui-graph-provider.ts`, `ui-graph-provider.types.ts`, `index.ts` (экспорт типа);
  - `packages/core/testing/ui-arch.ts`;
  - `packages/tg-bot/testing/telegram-graph-scene.ts`;
  - три `.arch.ts` из расхождения 1.
- **Тесты:**
  - тесты с литералами `ArchApp` и `new UiGraphProvider` (19 вызовов в 14 файлах, включая `acceptance/channels-story.test.ts:695` и `packages/core/src/graph/ui-graph-provider.test.ts:38`, `:377`, `:618`, `:848`);
  - `packages/core/src/graph/ui-graph-provider.test.ts` (отказы имён).
- **Проверки репо:** `checks/rule-catalog.ts`, `checks/rule-catalog.test.ts`.
- **Документы:** `docs/reference/rules.md`.

**Не трогаем:**
- `dmg-core`;
- `decisions.md`, `naming.md`, гайды, `llms.txt`, `README.md`, `debt.md` — фаза 9;
- реестры и поставщики каналов (`ChatGraphProvider`, `PageGraphProvider`, `TelegramGraphProvider`);
- правило графа UI-06 и `presents` — фаза 6;
- раскладку учебного набора — фаза 7;
- `package.json`, `UI_VERSION`.

**Запрет:** тексты в `rules.md` и комментарии кода не ссылаются на spec, план, фазы, бриф, `conductor/` (`TrackReferenceScanner`, `checks/track-references.ts`).

**Долг:**
- Временный мост: учебные `.arch.ts` до перекладки получают ключи слоёв на ещё не существующие каталоги, и их файлы лежат вне слоёв (Б-7).
- Записи в долг нет: состояние промежуточное и не выпускается, его закрывает фаза 7 (её критерий — `arch:check` учебного проекта чист со слоями).
- DEBT-6 `dmg-core` не гасится и не задевается (расхождение 2).

**Документы:** срез `dmg-core` не правит. `dmg-ui` — только `rules.md` (Б-9).

## Решения брифа

- **Б-1. Слои и видимость** — по D-UI-117 и Б-5 фазы 3. Каналы: `chat`, `telegram` на базе `chat`, `web`.

  | Слой | Ось | По модулям | Вход | ID | `sees` | `seenBy` |
  |---|---|---|---|---|---|---|
  | `ui` | platform | — | — | UI-28 | `kernel`; `domain` (`public`) | `runner` |
  | `fe-app` | implementation | — | — | UI-29 | `kernel`; `domain` (`public`); `ui` | `runner` |
  | `fe-logic` | implementation | имена модулей набора | — | UI-30 | `kernel`; `domain` (`public`); `ui`; `fe-app` | `runner` (`entries: ['index']`, UI-34) |
  | `fe-<к>` | implementation | имена модулей набора | `public` | UI-31 (общий для каналов) | `kernel`; `domain` (`public`); `ui`; `fe-app`; `fe-logic` (`others: 'none'`); `<к>-kit`; при базе — `fe-<база>` (`others: 'none'`) и `<база>-kit`; сам `fe-<к>` (`entries: ['public']`, UI-32, `debt: true`) | `runner` (`entries: ['index']`, UI-34) |
  | `<к>-kit` | implementation | — | — | UI-33 | `kernel`; `domain` (`public`); `ui`; `fe-app`; при базе — `<база>-kit` | `runner` |

  - Свой модуль слоя и корень слоя свободны всегда (`layer-checker.ts:114-121`): правило «свой модуль — любой файл» отдельного доступа не требует.
  - `kit` объявляется у каждого канала.
  - Цепочка баз (`a` на `b` на `c`) не запрещена и не транзитивна: канал видит только свою прямую базу.
  - Отказ имён `app` и `<канал>-kit` — Б-3.
- **Б-2. `UiGraphSpec.channels: readonly UiChannelSpec[]` — поле обязательное.**
  - Тип: `UiChannelSpec = { readonly name: string; readonly base?: string }` в `ui-graph-provider.types.ts`, `export type` из `dmg-ui/graph`.
  - `[]` — проект или сцена без каналов: объявлены только `ui`, `fe-app`, `fe-logic`.
  - Вызовы только для `AppGraph` получают `channels: []`.
  - Вопрос — Т-1.
- **Б-3. Отказы сборки `UiGraphProvider` (исключение в конструкторе, без ID — Б-10 фазы 3):**
  - UI-модуль `app`;
  - UI-модуль `<к>-kit` для объявленного канала `<к>` (модуль `chat-kit` без канала `chat` допустим);
  - канал `app` или `logic` — его слой совпал бы с `fe-app` или `fe-logic`;
  - канал объявлен дважды;
  - база не объявлена или совпадает с самим каналом.

  Текст называет имя модуля или канала и занятый слой. Имена модулей в `perModule` — без повторов (`[...new Set(...)]`): тогда повтор модуля остаётся `GraphError` в `contribute()`, то есть ARC-13 «граф не собран», а не исключением `LayerMap` (расхождение 6). Вопрос — Т-5.
- **Б-4. Класс `UiLayers`** (`packages/core/src/graph/ui-layers.ts`), по образцу `UiRules`.
  - Конструктор `(set: AnyUiSetDef, channels: readonly UiChannelSpec[])` проверяет имена по Б-3, `list(): readonly SourceLayer[]` отдаёт слои.
  - `UiGraphProvider` создаёт его в конструкторе, `layers()` возвращает `list()`.
  - ID в коде — только литералом `rule: 'UI-NN'`, без констант: иначе `RuleCatalog` их не видит.
- **Б-5. Каталоги задаёт проект** (D-UI-117).
  - Помощник «стандартных каталогов» в публичном API не вводится. Внутренний помощник — только у сцен (Б-6). Вопрос — Т-2.
  - Раскладка мини-проекта и сцен (корень — `project`):
    - `platform/ui`;
    - `frontend/app`;
    - `frontend/{m}/logic`;
    - `frontend/{m}/<к>`;
    - `frontend/<к>-kit`;
    - раннер `runners/shell`.
- **Б-6. Сцена без домена — одна форма в `UiScene.appOf`** (`ui-arch.ts:240-249`); подпись прежняя: `(set, apps, providers)`.
  - Форма:
    - `def: ExampleAppDef` — как было у `ExampleArch`, поведение сохраняется;
    - `providers: [new UiGraphProvider({ set, apps, channels: [] }), ...providers]`;
    - `project: SCENE_DIR` (`packages/core/testing/scene`), `runners: []`;
    - `graphEntry: <SCENE_DIR>/scene-entry.ts`;
    - с 4b — `layers` для `ui`, `fe-app`, `fe-logic` внутри `SCENE_DIR` (каталогов нет);
    - без `layout` и `entry`.
  - `scene-entry.ts` — комментарий по CODE-04 («вход графа сцен: поставщиков сцена собирает в памяти») и `export {};`.
  - Через `UiScene.appOf` строятся сцены всех мест расхождения 1, кроме `page-graph-provider.test.ts:218`: ему достаточно `{ def: ExampleAppDef, providers }`.
  - Локальные `sceneOf` остаются тонкими обёртками: они добавляют точки входа, сцену собирает `appOf`.
  - Новых имён во входе `dmg-ui/testing/fixtures` нет: состав закреплён тестом (раздел «Сохраняемое поведение»).
  - Отвергнуто:
    - временный каталог на процесс — мусор в `/tmp` и запись на диск при импорте помощника;
    - каталог `packages/core/testing` целиком — обход около 60 файлов на каждый отчёт.
- **Б-7. Учебные `.arch.ts` до перекладки.**
  - `def: ExampleAppDef`, `project: import.meta.dir`, `runners: []`, `graphEntry: import.meta.path` — сам `.arch.ts`; D-UI-113 «без `.graph.ts`» до фаз 6–7.
  - С 4b:
    - `channels` — канал привязки: `[{ name: 'chat' }]` у `example-dialog`, `[{ name: 'web' }]` у `example-pages` и `example-web`;
    - `layers` — ключи пяти слоёв на пути `${import.meta.dir}/…` (каталогов нет).
  - Файлы примеров остаются вне слоёв (Долг). Без `node:path` (расхождение 5). Вопрос — Т-4.
- **Б-8. `RuleCatalog` читает ID слоёв.**
  - `CODE_ID` становится `\b(?:id\s*=|rule\s*:)\s*'(RULE_ID)'` (`checks/rule-catalog.ts:18-20`), комментарий `checkRules` обновляется.
  - Тест «префиксы в id правил кода» (`rule-catalog.test.ts:82-95`) и `RULE_PREFIXES` не меняются: префикс прежний, `UI`.
- **Б-9. `rules.md`.**
  - Новый раздел `## Слои фронта` — после «Форма манифестов», перед `## Правила страничного канала` (`rules.md:55`).
  - Правится вводный абзац `:3` и абзац префиксов `:5`. Тексты — ниже, сверены с сообщениями `LayerChecker` (`layer-checker.ts:93-105`, `:156-163`, `:194-202`).
- **Б-10. Префикс реестра отступлений — `C-DEBT`** (D-84: «`C-DEBT` — проект»).
  - Реестр мини-проекта — `<tmp>/debt/code.md`, запись `### C-DEBT-1` с полями Место (glob от корня реестра, `proj/frontend/todo/chat/**`), Правило (`UI-32`), Признак, Корень, Причина, Триггер — по образцу `dmg-core/src/arch/arch-checker.test.ts:246-262`.
  - `ArchApp.debt = { root: <tmp>, code: 'debt/code.md', idPrefix: 'C-DEBT' }`.
  - Где закреплено:
    1. константа теста мини-проекта;
    2. строка UI-32 в `rules.md` (префикс `DEBT` или `<буква>-DEBT`);
    3. «Что берёт фаза 8» ниже.
  - Серия `DEBT-UI` — реестр разработки пакета, в `ArchApp.debt` не передаётся. `DebtChecker` в `dmg-ui` не запускается, поэтому DEBT-6 не срабатывает.
- **Б-11. Фронт ↔ бэк — вариант мини-проекта с `layout`.**
  - Параметры: `def: ExampleAppDef`, `entry: 'contract'`, `layout` — `platform/kernel`, `platform/domain/{m}`, `backend/{m}`, `runners/assembly`.
  - `FileChecker` даёт шум: ARC-06 «нет файла модуля», MAN-10. Строки сверяются по файлу-импортёру, а не всем отчётом.
- **Б-12. Мини-проект — `ExampleUiSetDef`** (модули `todo` и `users`), `apps: []`.
  - Правила графа по приложениям молчат. Если правила набора дадут строки, тест сверяет только `UI-28…UI-34`, `ARC-02`, `ARC-06`, `ARC-12`, `ARC-13`.
  - Временный каталог — `useTempDir` из `dmg-core/testing`, путь через `realpathSync`, как `arch-checker.test.ts:229`.
  - Файлы — по образцу `put` (`arch-checker.test.ts:238-243`): относительный импорт разрешается без файла-цели (`dmg-core/src/arch/source-scan.ts:49-51`).
- **Б-13. TST-08.** Удалений не ожидается. Тесты затронутых файлов пересматриваются целиком; дублирующих слоёв в них нет.
- **Б-14. Коммиты.** 4a — отдельным коммитом. 4b — тесты вместе с реализацией одним коммитом (red-коммит отдельно не делается, как в фазах 1–2).

## Шаги

1. **4a — автор пакета** (`general-purpose`, Opus). Рефакторинг под зелёными тестами, новых тестов нет:
   1. `scene/scene-entry.ts`; `UiScene.appOf` по Б-6; комментарий шапки `ui-arch.ts:36-38` — «сцена без домена», а не «из `ExampleArch`».
   2. `telegramScene`, четыре `sceneOf` и литералы `community-capabilities.rule.test.ts:326`, `chat-examples.test.ts:362`, `example-web.arch.test.ts:81` — через `UiScene.appOf`; `page-graph-provider.test.ts:218` — `{ def: ExampleAppDef, providers }`.
   3. Три `.arch.ts` — по Б-7, пока без `channels` и `layers`; комментарии «домен `ExampleArch`» (`example-dialog.arch.ts:33`, `example-pages.arch.ts:10`) поправить.
   4. `rg -n '\.\.\.ExampleArch' packages examples acceptance` — пусто; `bun run check` — 5294 pass / 261 файл.
2. **4b — red-тесты** (`dmg-test-designer`, Opus, high): список «Тесты 4b». Прогон — красные все, кроме разрешающих (V-01, V-03, V-05, V-07, V-10, V-12; при пустом `layers()` они зелёные — это охранные тесты) и N-03.
3. **4b — реализация** (`general-purpose`, Opus, high):
   1. `UiChannelSpec`, `UiGraphSpec.channels`; `UiLayers` по Б-1, Б-3, Б-4; `UiGraphProvider.layers()`.
   2. `channels` — во всех 19 вызовах `new UiGraphProvider`.
   3. `layers` — в `UiScene.appOf` и трёх `.arch.ts` по Б-6 и Б-7.
   4. `RuleCatalog` по Б-8; `rules.md` по Б-9.
   5. `bun run check` зелёный; число тестов — база + новые, удалений нет.
4. **Ревью** (`dmg-reviewer`, Opus, high):
   - таблица Б-1 против D-UI-117 и Б-5 фазы 3;
   - нет исключений в проверке и второго списка отступлений;
   - ID слоёв — литералами;
   - тексты `rules.md` против сообщений `LayerChecker`;
   - нет ссылок на трек.
5. **Оркестратор:** гейт, коммиты 4a и 4b в `dmg-ui`, `plan.md`; Т-3 — `numbering.md`.

## Тесты 4b (именованные, `describe` и имена — по-русски)

`packages/core/src/graph/ui-layers.test.ts`, мини-проект во временном каталоге (Б-12). Строки таблицы видимости — по паре «разрешённый / запрещённый».

| # | Тест | Критерий spec |
|---|---|---|
| V-01 | `ui`: свой каталог — без нарушений | 2 |
| V-02 | `ui` → `fe-logic`, `fe-chat`, `chat-kit`, `fe-app`, раннер — UI-28 на каждый импорт | 2: описание → реализация |
| V-03 | `fe-app` → `ui` — без нарушений | 2 |
| V-04 | `fe-app` → `fe-logic`, `chat-kit`, раннер — UI-29 | 2 |
| V-05 | `fe-logic todo`: свой модуль (любой файл), `ui`, `fe-app` — без нарушений | 2 |
| V-06 | `fe-logic todo` → `fe-logic users`, `fe-chat todo`, `chat-kit` — UI-30 | 2: `logic` → чужой `logic` |
| V-07 | `fe-chat todo`: свой модуль, свой `fe-logic`, `ui`, `fe-app`, `chat-kit`, `fe-chat users/public.ts`; `fe-telegram todo` → `fe-chat todo` и `chat-kit` — без нарушений | 2 |
| V-08 | `fe-chat todo` → `fe-logic users` («виден только свой модуль»), `fe-web todo`, `web-kit`, `fe-telegram todo`; `fe-telegram todo` → `fe-chat users` — UI-31 | 2: внутренности чужого модуля, другой канал |
| V-09 | `fe-chat todo` → `fe-chat users/user-card.view` мимо `public.ts`, без реестра — UI-32 | 2, 3 (без записи) |
| V-10 | `chat-kit` → `ui`, `fe-app`; `telegram-kit` → `chat-kit` — без нарушений | 2 |
| V-11 | `chat-kit` → `fe-chat todo`, `fe-logic todo`, `telegram-kit`, `web-kit` — UI-33 | 2: `kit` → модуль |
| V-12 | раннер → `ui`, `fe-app`, `chat-kit`, `frontend/todo/logic/index.ts`, `frontend/todo/chat/index.ts` — без нарушений | 2 |
| V-13 | раннер → `frontend/todo/logic/<файл>`, `frontend/todo/chat/<файл>`, `frontend/todo/chat/public.ts` — UI-34 «мимо index.ts» | 2: раннер → реестр мимо входа |
| V-14 | вариант с `layout` (Б-11): `fe-logic` → `platform/domain/todo/contract.ts` — без нарушений; → `platform/domain/todo/<файл>` — UI-30 «мимо contract.ts» | 2 (контракты домена) |
| V-15 | вариант с `layout`: `ui`, `fe-app`, `fe-logic`, `fe-chat`, `chat-kit` → `backend/todo` или `backend/app` — UI-28, UI-29, UI-30, UI-31, UI-33 | 2: фронт → бэк |
| V-16 | вариант с `layout`: `backend/todo` → `fe-logic`, `backend/app` → `fe-app` — ARC-06; `platform/domain/todo`, `platform/kernel` → `ui` — ARC-02 | 2: бэк → фронт |
| D-01 | V-09 с `ArchApp.debt` `C-DEBT` и записью «Правило: UI-32» на `proj/frontend/todo/chat/**` — нарушений нет | 3 |
| D-02 | запись «Правило: UI-31» на импорт другого канала — UI-31 остаётся, плюс ARC-12 «правило UI-31 отступления не допускает» | 3 (только UI-32, D-UI-120) |
| S-01 | `UiScene` (`appOf` с набором сцены): в отчёте `arch:check` нет строк ARC-13 и ARC-16 | критерий плана «сцены без ARC-13» |

`packages/core/src/graph/ui-graph-provider.test.ts`, новый `describe` про имена модулей и каналов:

| # | Тест | Критерий |
|---|---|---|
| N-01 | UI-модуль `app` — отказ сборки, в тексте имя модуля и слой `fe-app` | 6 |
| N-02 | UI-модуль `chat-kit` при канале `chat` — отказ сборки | 6 |
| N-03 | UI-модуль `chat-kit` без канала `chat` — сборка проходит | 6 (граница) |
| N-04 | два UI-модуля с одним именем — в `arch:check` ARC-13 «граф не собран», не исключение | расхождение 6 |
| C-01 | канал `app` или `logic` — отказ: имя занято слоем | Б-3 |
| C-02 | канал объявлен дважды — отказ | Б-3 |
| C-03 | база канала не объявлена или равна самому каналу — отказ | Б-3 |

`checks/rule-catalog.test.ts`:

| # | Тест |
|---|---|
| R-01 | ID слоя `rule: 'UI-28'` в коде без записи — нарушение в файле кода |
| R-02 | ID слоя `rule: 'UI-28'` и строка таблицы — нарушений нет |

Ожидаемо: +28 тестов, +1 файл → около 5322 pass / 262 файла. Слияние или деление тестов тест-дизайнером допустимо — со строкой «что покрыто».

## Было → станет

| Где | Было | Станет |
|---|---|---|
| `UiGraphSpec` (`ui-graph-provider.types.ts:5-8`) | `{ set, apps }` | `{ set, apps, channels: readonly UiChannelSpec[] }` |
| `UiGraphProvider` (`ui-graph-provider.ts:19-50`) | `kinds`, `contribute`, `rules` | плюс `layers()`; отказы Б-3 в конструкторе |
| `UiLayers` | — | слои по модулям набора и каналам (Б-1) |
| `UiScene.appOf` (`ui-arch.ts:240-249`) | `...ExampleArch` (домен с `layout` из `dmg-core`) | сцена без домена: `SCENE_DIR`, `runners: []`, `graphEntry`, `layers` (Б-6) |
| `telegramScene` (`telegram-graph-scene.ts:63-84`), четыре `sceneOf`, три литерала в тестах | `...ExampleArch` | `UiScene.appOf(set, apps, [...])` |
| три `.arch.ts` | `...ExampleArch` | свой `project`, `graphEntry`, `channels`, `layers` (Б-7) |
| `RuleCatalog.CODE_ID` (`rule-catalog.ts:18-20`) | `id = 'XX-NN'` | `id = 'XX-NN'` или `rule: 'XX-NN'` |
| `rules.md` | UI-01…UI-27 (правила графа) | плюс раздел «Слои фронта», UI-28…UI-34 |

## Тексты `rules.md`

**Абзац `:3` (замена первого предложения и вставка второго):**

> **Назначение:** проверяемые правила графа UI, слоёв фронта и имён файлов UI. Правило графа — тип `GraphRule` (`dmg-core/graph`): получает собранный граф и возвращает строки нарушений. Правило слоя фронта (UI-28…UI-34) — ID слоя или доступа, который объявляет `UiGraphProvider.layers()`: импорты файлов проверяет `arch:check` `dmg-core`, граф правило не читает.

Остаток абзаца `:3` — прежний.

**Абзац `:5`:** «`UI` — правила ядра» → «`UI` — правила ядра и слоёв фронта».

**Раздел после «Форма манифестов»:**

```markdown
## Слои фронта

Правила слоёв проверяет `arch:check` `dmg-core` по слоям, которые объявляет `UiGraphProvider.layers()` ([D-UI-117](../decisions.md)): каналы проекта (имя и база) — параметр поставщика, каталоги слоёв — `ArchApp.layers` проекта. Текст нарушения — от проверяющего слоёв `dmg-core`: `<файл>` — путь от `ArchApp.project`, `<слой>[ <модуль>]` — слой цели и её модуль.

| ID | Правило | Срабатывает, если | Текст нарушения |
|---|---|---|---|
| UI-28 | Описание фронта не видит реализаций и раннеров | файл слоя `ui` импортирует файл вне `kernel` и контрактов домена: реализацию фронта или бэка, раннер, файл вне слоёв | `UI-28: <файл> (ui) импортирует <слой>[ <модуль>]: <спецификатор>` · `… импортирует файл вне слоёв: <спецификатор>` |
| UI-29 | Общее фронта видит только платформу приложения | файл `fe-app` импортирует модуль фронта, `kit`, бэк, раннер или файл вне слоёв | `UI-29: <файл> (fe-app) импортирует <слой>[ <модуль>]: <спецификатор>` |
| UI-30 | Код модуля видит свой модуль и платформу приложения | файл `fe-logic` импортирует код другого модуля, канал, `kit`, бэк, раннер, файл вне слоёв или модуль домена мимо его входа | `UI-30: <файл> (fe-logic) импортирует <слой>[ <модуль>]: <спецификатор>` · `… мимо <вход>.ts: <спецификатор>` |
| UI-31 | Канал модуля видит свой модуль, свой канал и его базу | файл `fe-<канал>` импортирует другой канал или его `kit`, код или канал-базу чужого модуля, бэк, раннер или файл вне слоёв | `UI-31: <файл> (fe-<канал>) импортирует <слой>[ <модуль>]: <спецификатор>` · `… импортирует <слой> <модуль> — виден только свой модуль: <спецификатор>` |
| UI-32 | Чужой модуль того же канала — только через публичный вход | файл `fe-<канал>` импортирует файл чужого модуля того же канала, кроме `public.ts`; снимается записью реестра долга кода проекта с полем «Правило» `UI-32` (`ArchApp.debt`, префикс `DEBT` или `<буква>-DEBT`; [D-UI-120](../decisions.md), ARC-12) | `UI-32: <файл> (fe-<канал>) импортирует fe-<канал> <модуль> мимо public.ts: <спецификатор>` |
| UI-33 | Общее канала не видит модулей фронта | файл `<канал>-kit` импортирует модуль фронта, `kit` другого канала, кроме базы, бэк, раннер или файл вне слоёв | `UI-33: <файл> (<канал>-kit) импортирует <слой>[ <модуль>]: <спецификатор>` |
| UI-34 | Оболочка берёт код и представления модуля через вход | файл раннера импортирует файл `fe-logic` или `fe-<канал>`, кроме `index.ts`, в том числе `public.ts` | `UI-34: <файл> (runner) импортирует <слой> <модуль> мимо index.ts: <спецификатор>` |
```

## Сохраняемое поведение

- **Число тестов.**
  - 4a — 5294 pass / 261 файл, без новых и удалённых.
  - 4b — база + новые из «Тесты 4b»; удалений нет.
- **Тесты точных строк `arch:check`** (`'arch:check example: нарушений — 0'`, `'arch:check: нарушений нет'`) — зелёные в 4a и 4b. Вместе с S-01 они держат критерий «нет ARC-13»:
  - `packages/chat-ui/testing/example/example-dialog.arch.test.ts:18-25`;
  - `packages/web-ui/testing/example/example-pages.arch.test.ts:15-26`;
  - `examples/web/src/server/example-web.arch.test.ts:37-48`.
- **ARC-13 «граф не собран» остаётся строкой, а не исключением:** `packages/core/src/graph/ui-graph-provider.test.ts:722-757`; поведение `ui-graph-provider.ts:29-31` (Б-3, N-04).
- **`report.rule('ARC-13')` пуст:** `packages/chat-ui/src/graph/rules/entry-point.rule.test.ts:280`, `:299`; `community-capabilities.rule.test.ts:295`.
- **Тесты, закрепляющие состав:**
  - вход `dmg-ui/testing/fixtures` — ровно десять имён: `checks/package-manifest.chat-ui.test.ts:68-80`. Новых экспортов нет (Б-6);
  - `checks/rule-catalog.test.ts:172-178` (строки `rules.md` ↔ ID в коде), `:82-95` (`RULE_PREFIXES`);
  - `checks/repo-file-names.test.ts` — NM-01: имя `scene-entry.ts` без UI-суффикса;
  - зоны `CoreImportScanner` — нет `node:*` в `packages/*/testing` (расхождение 5);
  - `checks/track-references.test.ts` — тексты `rules.md`.
- **Граф не меняется:** слои ядро графа не читает (`dmg-core/src/graph/graph-provider.ts:18`); `UI_VERSION`, узлы, рёбра и снимки прежние.
- **Цитаты гайдов `// из:`** (`guide-tasks`) указывают на файлы, которые фаза не трогает.

## Внешние зависимости

- **`dmg-core@4fb9e13` без изменений**, нового SHA нет. Используется:
  - `SourceLayer` и `LayerAccess`: `perModule` списком, `entry`, `others: 'none'`, `rule`, `debt`;
  - `seenBy` к `runner`;
  - `ArchApp` без `layout`, `ArchApp.debt`;
  - `graphEntry` в `single`;
  - `ArchChecker`, `reportArchCheck`;
  - из `dmg-core/testing`: `useTempDir`, `ExampleAppDef`.

  Проверено по коду:
  - ID слоя делят несколько слоёв (UI-31, UI-34), доступы с `debt` — со своим ID (UI-32): `dmg-core/src/arch/provider-rule-checker.ts:150-161`;
  - доступ поставщика к `runner` в `seenBy` допустим: `layer-map.ts:143-148`;
  - `others: 'none'` между двумя слоями по модулям поставщика допустим: `layer-map.ts:162-185`.
- **DEBT-6:** триггер «следующая правка `DebtChecker`» не наступает.
- **Чужих Def, inbound и адаптеров нет.**

## Правила (ID)

- `dmg-core`: D-84, D-107, D-110, D-111; ARC-02, ARC-06, ARC-12, ARC-13, ARC-16; TST-08, CODE-04.
- `dmg-ui`: D-UI-34 (`fixtures`), D-UI-113, D-UI-117, D-UI-120, D-UI-121; UI-28…UI-34, NM-01.
- Проверки репо: `RuleCatalog`, `CoreImportScanner`, `PackageDirections`, `TrackReferenceScanner`, `repo-file-names`.

## Что берут следующие фазы

- **6:** `graphEntry` учебных `.arch.ts` — на `.graph.ts` без представлений (ARC-16).
- **7:**
  - реальные каталоги слоёв учебного проекта вместо пустых ключей (Б-7);
  - Т-6 — каталог модуля фронта вне `logic` и каналов: зона модуля NM-01 (только `logic` и каналы);
  - имя каталога сцен — под новые зоны NM-01.
- **8:**
  - тест отступления на учебном проекте — префикс `C-DEBT` (Б-10);
  - пункт «фронт ↔ бэк» критерия 2 закрыт мини-проектом этой фазы (расхождение 4).
- **9:**
  - `naming.md` (каналы, слои, отказ имён каналов);
  - `channel-package.md:159-170`, `naming.md:15`, `:17`, `:28`;
  - в «Что сломано в `0.6.0`»: `UiGraphSpec.channels` обязателен; `ExampleDialogArch` и `ExamplePagesArch` — без `layout`, `project` — каталог примера;
  - D-UI-117: цикл баз каналов (`a` на `b`, `b` на `a`) — «допустимо» или отказ сборки (ревью фазы 4).

## Вопросы

**Тактические — оркестратор решает сам:**

- **Т-1. `channels` обязательное или нет.**
  - **A (рекомендую):** обязательное, `[]` — явно. Тип не даёт забыть каналы.
  - B: необязательное, по умолчанию `[]`. Проект, забывший каналы, получает код каналов вне слоёв без отказа.
- **Т-2. Публичный помощник стандартных каталогов фронта.**
  - **A (рекомендую):** нет. Каталоги задаёт проект (D-UI-117), помощник — только внутри сцен. Вернуться при генераторе (п. 9 очереди).
  - B: метод `UiGraphProvider` с раскладкой `single` и `monorepo` — второй источник раскладки рядом с `GenLayout` `dmg-core`.
- **Т-3. Пример `C-DEBT-UI-1` в `conductor/architecture/numbering.md` §1** — `DebtRegistry` такой ID не читает (расхождение 2).
  - **A (рекомендую):** оркестратор правит §1: пример суффикса — на `D-UI-1` или `GR-UI-01`, и строка о префиксе долга кода `dmg-core`.
  - B: оставить.
- **Т-4. Пустые каталоги слоёв у учебных `.arch.ts` до фазы 7.**
  - **A (рекомендую):** принять (Б-7). Иное невозможно: каталог слоя обязан лежать в `project` (`layer-map.ts:368-370`), а у `ExampleArch` `project` — пакет `dmg-core`.
  - B: учебные `.arch.ts` без `UiGraphProvider` до фазы 7 — ломает их тесты и образец.
- **Т-5. Отказы имён каналов (Б-3).**
  - **A (рекомендую):** ввести. Без них «база — сам канал» проходит молча, остальное `dmg-core` отказывает непонятным текстом.
  - B: только отказы модулей из spec.
- **Т-6. Каталог модуля фронта вне `logic` и каналов** (`frontend/todo/misc/x.ts`) — файл вне слоёв. Проверка ARC-13 «каталог по шаблону без модуля» смотрит один сегмент `{m}` (`layer-map.ts:257-290`).
  - **A (рекомендую):** в бриф фазы 7 — зона модуля NM-01 (только `logic` и каналы).
  - B: углубить эту проверку в `dmg-core` — новый SHA и гейт `dmg-core`.

**Стратегических нет.** Развилок «пересмотреть решение или обойти» не возникло: D-UI-117 и D-UI-120 ложатся на API `dmg-core` без обходов.

## Критерии приёмки

1. `bun run check` `dmg-ui` зелёный после 4a (5294 pass / 261 файл) и после 4b (база + тесты V, D, S, N, C, R; удалений нет — `git diff --numstat cc4fe90` без удалённых тестов).
2. `rg -n '\.\.\.ExampleArch' packages examples acceptance` — пусто.
3. Именованные тесты V-01…V-16, D-01, D-02, S-01, N-01…N-04, C-01…C-03, R-01, R-02 есть и зелёные: `bun test packages/core/src/graph/ui-layers.test.ts packages/core/src/graph/ui-graph-provider.test.ts checks/rule-catalog.test.ts`.
4. `rg -c "rule: 'UI-(2[89]|3[0-4])'" packages/core/src/graph/ui-layers.ts` — 7 разных ID; `rg -c '^\| UI-(2[89]|3[0-4]) \|' docs/reference/rules.md` — `7`.
5. Нет ARC-13 в отчётах сцен: S-01 и три теста точных строк `.arch.ts` зелёные.
6. Префикс:
   - `rg -n "idPrefix: 'C-DEBT'" packages/core/src/graph/ui-layers.test.ts` — есть;
   - `rg -n 'DEBT-UI' packages/core/src/graph/ui-layers.ts packages/core/src/graph/ui-layers.test.ts` — пусто;
   - строка UI-32 в `rules.md` называет `<буква>-DEBT`.
7. `rg -n "from 'node:" packages/chat-ui/testing packages/web-ui/testing packages/tg-bot/testing -g '!*.test.ts'` — без новых вхождений.
8. `dmg-core` не менялся: в `package.json` `dmg-core` — `#4fb9e139a48c08b57a455ed2ec758be6a2abbbc0`; `git -C ~/dev/tools/dmg/dmg-core status --short` пуст.
9. `git -C ~/dev/tools/dmg/dmg-ui diff --stat cc4fe90 -- docs` — только `docs/reference/rules.md`.
10. Ревью без `error`: нет исключений в проверке и второго списка отступлений; ID слоёв — литералами; тексты `rules.md` совпадают с сообщениями `LayerChecker`.

## Решения оркестратора

- Т-1…Т-6 → A (рекомендованные; тактика, переиграть дёшево). Т-3 — правка `conductor/architecture/numbering.md` §1 в коммите брифа.

## Отчёты

<!-- отчёты авторов и ревьюера — сюда по ходу фазы -->

### 4a — автор пакета (Opus), `dmg-ui@3a17420`

- 13 мест `...ExampleArch` → `UiScene.appOf` / `{ def: ExampleAppDef, providers }`; новый `packages/core/testing/scene/scene-entry.ts`; `SCENE_DIR` из `import.meta.dir`, без `node:path`.
- Три `.arch.ts` по Б-7 без `channels`/`layers`.
- Сверх брифа: комментарий шапки `example-dialog.arch.test.ts:6`.
- Замечено: комментарий «Привязке нужны `ExampleArch`» в `checks/core-import-scanner.ts:235`, `:367` устарел — поправить в 4b; `ui-server.fixture.ts` с `node:*` — до фазы, зона `core/testing` не под запретом.
- Гейт оркестратора: `check` 5294 pass / 0 fail / 261 файл; `rg '\.\.\.ExampleArch'` пусто.

### 4b — red-тесты (`dmg-test-designer`, Opus, high)

- +30 тестов (C-01 и C-03 разделены надвое): `ui-layers.test.ts` (V-01…V-16, D-01, D-02, S-01), `ui-graph-provider.test.ts` (N-01…N-04, C-01…C-03), `rule-catalog.test.ts` (R-01, R-02). Red: 24 по сути + NM-01 (нет `ui-layers.ts`); зелёные охранные V-01, V-03, V-05, V-07, V-10, N-03.
- Ожидания мини-проекта проверены на временной копии с поддельным `layers()` по Б-1 — 18/18 зелёные (тексты совпадают с `LayerChecker`).
- Отступления (приняты оркестратором):
  - каналы в тестах — `dialog`, `voice` на базе `dialog`, `site` (не `chat`/`telegram`/`web`): `ChannelWordScanner` запрещает слова канала в `packages/core/src` (D-100); то же — для `ui-layers.ts`;
  - V-12 красный до реализации: строки по импортёру без фильтра ID — ловит ARC-08 при забытом `seenBy: runner`;
  - S-01 требует ключи `ui`, `fe-app`, `fe-logic` в `app.layers` сцены; N-04 — `perModule` `fe-logic` без повтора.

### 4b — реализация (автор пакета, Opus, high), `dmg-ui@d62bb72`

- `UiLayers` (`packages/core/src/graph/ui-layers.ts`): константы доступов `PLATFORM`, `SHELL`, `SHELL_ENTRY` (UI-34 — один литерал); отказы Б-3 — в конструкторе, текст «слои фронта: …».
- `channels` — `[]` в вызовах ради `AppGraph`; учебные: `example-dialog` — `chat`, `example-pages`/`example-web` — `web`; `telegramScene` — через `UiScene.appOf`.
- `RuleCatalog.CODE_ID` по Б-8; комментарии `core-import-scanner.ts` → `ExampleAppDef`; `rules.md` по Б-9, сверено с `LayerChecker`.
- Тесты не правились; все 30 red зелёные с первого прогона.
- Гейт оркестратора: `check` 5324 pass / 0 fail / 262 файла; критерии 2, 4 (7 ID / 7 строк), 8, 9 — сходятся.

### Ревью (`dmg-reviewer`, Opus, high), `cc4fe90..d62bb72`

- `error` нет; таблица слоёв, отказы Б-3, литералы ID, тексты `rules.md`, отсутствие ссылок на трек, 4a — сходятся.
- `warning` (все — тактика, приняты):
  1. разрешающая сторона «видит `kernel` и контракты домена» проверена только у `fe-logic` → тест для `ui`, `fe-app`, `fe-<к>`, `kit`;
  2. «`ui`: импорт своего каталога» слеп (свободен в `LayerChecker.sameLayer`) → удалить, заменяется п. 1;
  3. фронт ↔ бэк по ARC-06 `UiLayers` не может разрешить → оставить как сквозной сценарий композиции, отметить в имени.
- `nit`: формы «вне слоёв»/«мимо» — у любого слоя (фраза в `rules.md`); цепочка баз без теста (тест); JSDoc учебных `.arch.ts` > 6 строк (сжать); `core-import-scanner.ts` вне «Трогаем» — согласовано.
- В фазу 9: цикл баз (`a` на `b`, `b` на `a`) не отказывается — явно «допустимо» или отказ в D-UI-117.
- Кандидат в машинную проверку: CODE-04 (длина JSDoc без `@see`).
