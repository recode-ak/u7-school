# Итог: `dmg-ui-naming` — `dmg-ui`: структура и именование

> План, брифы `slices/` и отчёты ролей — в git до архива (`git show fc0ebdb70:conductor/tracks/dmg-ui-naming_20261120/<файл>`).

**Цель:** `dmg-ui` организован как `dmg-core` — словарь видов UI, общие правила кода, проверка имён тестом; попутно ревизия правил и тестов пакета и принцип «польза на тест». Трек завершён 2026-11-20: `dmg-ui` `v0.5.0` (`3cbcd1e`), `dmg-core` `v0.6.4` (`3c7234b`: документы, `agents/`, `skills/`, `DEBT-4`). Код u7-school не менялся.

## Сводка

- **Принцип «польза на тест»** — `testing.md` §5, TST-08 и D-105 `dmg-core`; привязка в `workflow.md`, проектных ролях, `common.md` (Ф1).
- **`naming.md` пакета `dmg-ui`** — виды и суффиксы (`.scode`/`.ncode`, `.ui-app`, `.view`), дерево набора и канала, тесты и фикстуры, отличия от `dmg-core` (Ф2, D-UI-110).
- **Ревизия** — −256 тестов без потери поведения, сужены `BrowserGlobalScanner` и `NetworkGlobalScanner`, правила графа все на месте (Ф3, D-UI-111).
- **`NM-01` и `UiFileNames`** в `dmg-ui/testing` — проверка тестом для пакета и потребителя; учебный набор ядра на соглашениях (Ф4, D-UI-112; `DEBT-4` `dmg-core`).
- **Перенос** примеров каналов и `examples/*`, `NM-01` на всё дерево (Ф5, D-UI-113).
- **Агенты** ведут на `naming.md` и `NM-01`; роль `dmg-ui-author` проверена на срезе (Ф6).
- **Выпуск** `0.5.0`, «что сломано» — D-UI-114; список по `school` — вход трека 3 (Ф7).

## Базовая линия (2026-11-20)

**`dmg-ui` `452fc00`** (`0.4.0`, без тега), `dmg-core` `v0.6.3`, Bun 1.4.4.

| Шаг `check` | Прогон 1 | Прогон 2 | Прогон 3 | Медиана |
|---|---|---|---|---|
| `lint` (biome) | 1,00 с | 0,99 с | 0,98 с | **0,99 с** |
| `tslint` (tsc ×2) | 2,03 с | 2,01 с | 1,96 с | **2,01 с** |
| `test` (`bun test`) | 7,63 с | 7,49 с | 7,52 с | **7,52 с** |
| Итого | 10,66 с | 10,49 с | 10,45 с | **10,49 с** |

- `bun test`: 5462 pass / 0 fail, 22 снимка, 17 479 `expect()`, 257 файлов.
- `bun run browser`: 38 pass / 0 fail, 103 `expect()`, 8 файлов, ≈22 с.

**u7-school `ceef525`** (`d7984a1` — создание трека, без кода):

- `bun run check` — зелёный; `CI=true bun test` — 3681 pass / 0 fail, 9 снимков, 10 072 `expect()`, 357 файлов.
- `bun run arch:check` — нарушений нет (`example`, `open-school`, `domain` — по 0).

## Удалённое и переименованное (правила, проверки, тесты)

Строка: что → что защищало → где покрыто / почему не нужно.

### Ф3 — ревизия `dmg-ui` (`b2dd1cb`, D-UI-111)

Итог: 5463 → **5231** тестов (−256 удалено, +18 red R1–R3, +6 закрывающих мутации), `expect()` 17 480 → 17 043; правил графа удалено 0 из 43 (у каждого свой тест, `UI`/`CH`/`TG` ждёт `arch:check` u7-school, `PG` — срез web). Детали по строкам — `slices/f3-audit.md`, «Перечень к удалению» и «Отчёт автора».

| ID | Что удалено (тестов) | Что защищало | Где покрыто / почему не нужно |
|---|---|---|---|
| U-1…U-3 | `rule-catalog.test.ts` (7) | копия `RULE_PREFIXES`; CH/TG-версии сценариев каталога | R1: цикл по всем префиксам + «префиксы в id правил кода — ровно `RULE_PREFIXES`» |
| U-4, U-28 | `core-import-scanner.{web-ui,chat-ui}.test.ts` (18 + 9) | соседи `chat-ui`/`tg-bot`/`web-ui` в зонах | `package-directions.test.ts` «таблица репо» |
| U-5 | `core-import-scanner.*` «`*.test.ts` вне зоны» (11) | `exclude: ['.test.ts']` | механика — `core-import-scanner.test.ts`; потеря `exclude` краснит «на реальном …» (мутация) |
| U-6 | `layout.test.ts` (2) | корень и подкаталог `web-ui` | те же ветки на `chat-ui`, `web-ui` (мутация по `CHANNEL_PACKAGES`) |
| U-7 | `example-web.test.ts` (1) | входов примера нет в `exports` | `package-manifest.test.ts` «ключи exports»; `entries()` бросает |
| U-8 | строки зон `core-import-scanner.*` (17) | тот же запрет другим спецификатором | один тест на строку конфигурации зоны |
| U-9…U-11 | `package-manifest*.test.ts` (16) | «резолвится», граф не в корне, помощники не экспортируются, состав `testing` | точные `toEqual` состава; R3 — точный список `dmg-ui/testing` |
| U-12, U-13 | `tsconfig.test.ts` (4), `browser-split.test.ts` (2) | `exclude`, `extends`, `lib`, `types`; шаблон bunfig; `include` | `tsc` (мутации); реальный запуск `bun test` с копией bunfig; `tsconfig.test.ts` |
| U-14…U-16 | `tg-bot` `telegram-{back,fields,help}.story.test.ts` (11) | содержание экрана в Telegram | `acceptance/channels-story.test.ts` сц. 2, 5, 6, 7; `chat-ui` `conversation-{field-texts,help}.test.ts`. Проводка Telegram (формы Bot API, 4096, ERR-07) осталась |
| U-17 | `page-url-rules.test.ts` (3) | два приложения web в одном поставщике | `page-graph-provider.test.ts` contribute и поставщики документа |
| U-18 | `network-globals.test.ts` (4) | `WebSocket`, `XMLHttpRequest`, `EventSource`, `type WebSocketLike` | `browser-globals.test.ts` (зона `tg-bot/src`); `tsc` |
| U-19 | `browser-globals.test.ts` (84) | DOM-корни, вынесенные имена, зоны × `WebSocket`, `Bun` по подкаталогам | `tsc` (TS2304/7017, проверено временным файлом) + `tsconfig.test.ts` «lib без DOM»; по одному представителю зоны (+ `core/testing`, `view/` по ревью) |
| U-21 | `example-zone-scanner.test.ts` (50) | перекрёстные произведения; фантом `grammy-bot-api.types.ts` | один представитель на класс; R2 (шаблон `grammy-*`) |
| U-22 | `examples/tg-bot/src/readme.test.ts` (1) | «Е10 не засчитывается за Е1» | тавтология: `hasRow` ищет с точкой |
| U-23 | `example-views.test.ts` (строка-ожидание) | литерал `reason` | транзит: `acceptance`, `region-controls.test.ts` |
| U-24 | `example-bot.test.ts` (1) | подсказка поля «К части» | транзит: `conversation-field-texts.test.ts`, `acceptance` |
| U-25 | `core/testing/example/todo/task-list.test.ts` (1) | описание поля `jumpTo.part` | слово в слово `screen-logic.test.ts` |
| U-26 | `page-client.test.ts` (1) | замечания по полям при `rejected` | дубль двух тестов того же файла |
| U-27 | `core-import-scanner.test.ts` (4) | формы спецификаторов, голый `path` | `module-specifiers.test.ts`; встроенный — `fs` |
| U-29 | `grammy` в зонах `CoreImportScanner` (9) | библиотека Telegram вне адаптера | `ExampleZoneScanner` на всём репо + белые списки зон |

Проверки: `BrowserGlobalScanner` и `NetworkGlobalScanner` сужены (дубли `tsc` и друг друга); `ExampleZoneScanner` — шаблон вместо списка (стал строже: `./grammy-*.types` из не-клиента — нарушение). Осознанная потеря: импорт `grammy` в не-тестовом `checks/*.ts` больше не ловится (реальный скан без `checks`). Исключения `BROWSER_ALLOWED`, `BROWSER_ADAPTERS`, `ADAPTER_CLIENTS`, `page-channel.const` — записаны в D-UI-111 и `rules.md`, у каждого тест «не фантом».

**Скорость `check`** (медиана трёх, `b2dd1cb`): `lint` 0,95 с, `tslint` 1,90 с, `test` 7,05 с — **9,90 с** (база 10,49 с, −6 %, в пределах шума).

### Ф4 — проверка имён `NM-01` и учебный набор ядра (`dmg-ui` `631325d`, D-UI-112; `dmg-core` `5cc1516`, DEBT-4)

Итог: 5231 → **5275** тестов (+48 `ui-file-names` — 49 написано, 1 удалён; +1 `repo-file-names` — 2 написано, 1 удалён; +2 `rule-catalog` — цикл по `RULE_PREFIXES` получил `NM`; −7 кейсов базы в `task-list`). Переименовано без потери (содержимое как есть): 7 `.code.ts` → `.scode`/`.ncode`, `liar-assigned.scode.ts` (`LiarAssignedScreenCode`), 5 тестов кода → `.scode.test.ts`, `json-boundary` → `screen-runtime.json`, `door-hint` → `screen-runtime.door-hint`, `screen-refresh` → `screen-instance.refresh`, `ui-observer` → `instance-records`, `ucs-dispatch` → `api-app-dispatch` + `module-api-dispatch`.

| Что удалено (тестов) | Что защищало | Где покрыто / почему не нужно |
|---|---|---|
| `task-list` «create.title — поле строки с подсказкой, примером, пределом» (1) | вид поля `create.title` | `screen-logic.test.ts:354` (тот же `toStrictEqual`) |
| `task-list` `test.each` «номер 0/100/'abc' — rejected с текстом схемы» (3) | тексты схемы `jumpTo.part` | `screen-logic.test.ts:383-396`; путь «вход не по схеме → rejected» — `screen-instance.test.ts:361`; дробный номер оставлен |
| `task-list` «подсказка экрана — `InstanceView.hint`» (1) | подсказка экрана в виде | `screen-preview.test.ts:384`, `:419` |
| `task-list` «open.taskId — поле выбора, подсказки нет» (1) | вид `choice` | `screen-preview.test.ts:143`, `screen-logic.test.ts:327-333` |
| `task-list` «действие jumpTo несёт подсказку действия» (1) | `ActionView.hint` | `screen-preview.test.ts:388` |
| `ui-file-names` «идентификатор NM-01» (1, новый) | константа `id` | R1 `rule-catalog.test.ts` (префикс в коде `packages/` ↔ `rules.md`) |
| `repo-file-names` «каждый каталог содержит файлы» (1, новый) | непустота зон гейта | Q1 «пустая зона — нарушение» + `toEqual([])` гейта |


**Скорость `check`** (медиана трёх, `631325d`, полное время): **10,10 с** (10,09 / 10,10 / 10,18; база Ф3 9,90 с, +2 %, в допуске ±10 %). `browser` — 38 pass.

`dmg-core` `check`: первый прогон после правки `debt.md` — 1 fail (лог не сохранён), два повтора зелёные — нестабильный тест, к срезу не относится (менялся только `debt.md`).

### Ф5 — примеры каналов и `examples/*` (`dmg-ui` `fffaaf3`, D-UI-113)

Итог: 5275 → **5274** тестов (−1 `messengers-boundary`, −1 `acceptance` «в привязках каналов нет кода…», +1 характеризация зон `CoreImportScanner`). `repo-file-names` — на всё дерево (`sets`, `channels`, `others`, `tests`): 27 нарушений → 0. Переименовано без потери (содержимое как есть): `.app.ts` → `.ui-app.ts` ×5, `ui-*-fixture.ts` → `ui-*.fixture.ts` ×4 и `browser/example-web.fixture.ts`, `.telegram-view.ts` → `.view.ts` ×2, `.schema.ts` → `-schema.ts` ×2, `example-limits.types.ts`, 7 `*.rule.ts` `web-ui` → `src/graph/rules/`, `example-window.placements.ts`, `example-web.placements.ts`, `task-notes.view.ts` ×3 → `task-assigned` + `task-completed`, `exampleWebViews` → `example-web.views.ts`; тесты: `telegram-*-story` ×5, `example-{dialog,pages,web}.arch.test.ts`, `example-{dialog,pages}.views.test.ts` (+ `.snap`, R100), `page-graph-provider.{rules,url-rules}.test.ts`, `page-{client,host}.assembly.test.ts` (деление `page-assembly`), `testing/page-{refusals,socket}-story.test.ts`, `client-bundle.domain.test.ts`.

| Что удалено (тестов) | Что защищало | Где покрыто / почему не нужно |
|---|---|---|
| `chat-ui/testing/messengers/messengers-boundary.test.ts` (1) | подставные мессенджеры различимы возможностями | `memory-messenger.test.ts:44`, `:73` — точные `toStrictEqual` обоих наборов |
| `acceptance/channels-story.test.ts` «в привязках каналов нет кода, экранов и сторис примера» (1) с помощником `exampleOnly` | в `testing/example` каналов нет видов набора UI | `NM-01` «место» на `channels` (`chat-ui/testing`, `web-ui/testing`, рекурсивно); мутация «`stray.screen.ts` в канале» — красная |

**Скорость `check`** (медиана трёх, полное время): **9,46 с** (9,46 / 9,59 / 9,43; база Ф4 10,10 с, −6 %). `browser` — 38 pass. Мутации (суффикс, имя, место, тест-сирота, вид файла) — красные с текстом `NM-01 <проверка>`, после отката — зелено.

## Ф6 — агенты и проверка роли (u7-school `c69d8f0`, `dmg-ui` `c23668a`)

Правки: `dmg-ui-author.md`, `common.md`, скил `architecture` — ссылка на `naming.md` пакета и `NM-01` («тест, не `arch:check`; пример — `naming.md` §7»), таблиц имён нет; проектный `naming.md` «Пакет набора UI» — ссылкой на §2–§3 пакета (было: `*.code.ts`, `.app.ts`, `.const.ts`). Роли и скил `dmg-core` не правились: `dmg-architecture` ведёт только по DMG, к UI путь идёт через проектный скил → `llms.txt` `dmg-ui`. `node_modules/dmg-ui` — `0.3.2`, без `naming.md`: оговорка в `common.md` «Срез UI» ведёт в репо пакета — **убрать при подъёме `dmg-ui` в треке 3**.

**Проверка роли** (worktree `dmg-ui` от `fffaaf3`, без коммита; `dmg-ui-author`, Sonnet): экран «Выполненные задачи» + уведомление «Исполнитель снят» в `todo`, сторис «Итоги», представления `chat-ui` (гейт потянул `web-ui` и `examples/web`). Все имена, суффиксы, папки и места тестов выбраны по `naming.md` §1–§5 без подсказок: `finished-tasks.{screen,scode,scode.test}.ts`, `review-finished.story.ts`, `task-unassigned.{notification,ncode,ncode.test}.ts`, `*.view.ts`. Гейт: `bun run check` — 5283 pass, `NM-01` зелёный. Цена — 49 файлов (+545/−42): 14 тестов с жёсткими числами графа и ручными списками. Патч — в scratchpad сессии; worktree и ветка `tmp/f6-role-check` удалены, HEAD `dmg-ui` — `fffaaf3` → `c23668a`.

Пробелы и исправления:

- `naming.md` §5 не говорил, обязателен ли тест рядом → «наличие теста `NM-01` не требует — только место и форму» (`c23668a`).
- Расширение учебного набора ломает чужие тесты, точки подключения вне колонки «Точка регистрации» §1, дешёвая достижимость (UI-07) не описана → `DEBT-UI-58` (не про имена; триггер — следующее расширение набора).
- Роль один раз выполнила `git checkout` своего `.snap` во временном worktree (потерь нет); в роли запрет есть — правка не нужна.

## Ф7 — сверка `school` и выпуск (u7-school `6a87ef0`, `402bc67`; `dmg-ui` `603a016`, `3cbcd1e`)

- **Список по `school`** — [dmg-ui-stories.md](../../roadmap/dmg-ui-stories.md) §5, «Имена `school`»: прогон `UiFileNames` (`dmg-ui` `615293b`, скрипт в scratchpad, только чтение) по `ui/open-school/src` и `runners/u7-bot/src/ui` — 5 нарушений (4 `.code.ts`, 1 `.app.ts`), после переименования в памяти — 0. Превью Ф2 подтвердилось. Новое: вход графа UI `scripts/open-school-ui.graph.ts` лежит вне стороны канала (`naming.md` §1) — решить в треке 3. Туда же — снятие оговорок «до подъёма `dmg-ui`» (`common.md`, скил `architecture`, проектный `naming.md`) и моста принципа после `dmg:sync`.
- **Версия `0.5.0`** — `package.json`, версии поставщиков графа, README; D-UI-114.
- **Аудит документов** (`documentarian`, Sonnet): 0 error, 1 warning, 4 nit — исправлены (`3cbcd1e`). Warning: в D-UI-113/114 две внутренние фикстуры (`ExampleMenuStubUiAppDef`, `ExampleMenuTrimmedStubUiAppDef`) были названы публичными. Nit: пример `.graph.ts` в §1 — пометка «в наборе нет»; каталог подставных портов в дереве §3; пометка «Уточнено D-UI-113» у D-UI-112; README — `CH-NN`, `TG-NN` в строке каталога правил (старое).

## Замер «до / после»

| | База (`452fc00`) | Финал (`3cbcd1e`) | Изменение |
|---|---|---|---|
| `lint`, медиана | 0,99 с | 0,93 с | −6 % |
| `tslint`, медиана | 2,01 с | 1,75 с | −13 % |
| `test`, медиана | 7,52 с | 6,91 с | −8 % |
| `check` полностью, медиана | 10,49 с | 9,73 с (9,69 / 9,73 / 9,79) | −7 % |
| `bun test` | 5462 pass, 22 снимка, 257 файлов | 5274 pass, 22 снимка, 260 файлов | −188 (−256 ревизия, +68 проверки имён и red) |
| `browser` | 38 pass | 38 pass | — |

u7-school: `check` зелёный, `CI=true bun test` — 3681 pass / 0 fail, 9 снимков, 357 файлов; `arch:check` — 0 нарушений. Совпадает с базой (`ceef525`).

## Таблица сверки `dmg-ui` ↔ `dmg-core` — итог

Строки — по брифу Ф2 (`slices/f2-naming.md` §5).

| Пункт `dmg-core` | Итог |
|---|---|
| §1 сокращения | дополнение — виды UI в `naming.md` §1, §8 |
| §1 «в тексте заглавными, в коде как слово» | совпадает |
| §2–§3 пара «контракт ↔ реализация» (MAN-10) | дополнение — пара по `<имя>` между набором и каналом (§1, §8); `NM-01` пару между пакетами не проверяет — отдано ревью |
| §4 kebab-case файлов | совпадает |
| §4 тест рядом | устранено — формы §5, проверка `NM-01 тест` |
| §4 `<file>.types.ts` (`.rule.types.ts`) | устранено (Ф5, `example-limits.types.ts`) |
| §4 Def `<Имя><Вид>Def` | устранено — проверка `NM-01 имя` (Ф4–Ф5) |
| §4 `AppDef` — `.app.ts` | устранено — приложение UI `.ui-app.ts` (Ф5) |
| §4 группы `<Агрегат>Events…` | дополнение — коллекции канала camelCase (§1, §8) |
| §4 константы UPPER_SNAKE | дополнение — `.const.ts` (§4) |
| §4 `private`, без `#private` | совпадает |
| §4 `undefined`, не `null` | совпадает |
| §5 генератор | не расхождение — форма §6 |
| CODE-01 (`FileChecker`, MAN-10) | `dmg-ui` лучше → `DEBT-4` `dmg-core` (`5cc1516`) |
| `.fixture.ts` / TST-07 | устранено (Ф5) |
| грань теста `.<грань>.test.ts` | дополнение; в `dmg-core` — список «Что дописать в `naming.md` `dmg-core`» ниже |

## Что осталось за Нурболатом

- ~~Теги и push~~ — сделано по ответу (herald `q_ga2qrysvf3`, все A): `dmg-ui` `v0.4.0` на `452fc00`, `v0.5.0` на `3cbcd1e`; `dmg-core` `v0.6.4` на `3c7234b` (версия в `package.json`, `process.md` сверен с `agents/` на `90f8f43` — `docs:covers --strict` требовал); оба репо запушены, `smoke` `dmg-ui` `v0.5.0` — ok. u7-school — с релизом.
- Трек 2 `dmg-ui-stories-channels` — в его плане осталась ручная проверка Ф7 (тег `v0.4.0` теперь стоит).
- **Трек 3** (п. 4 очереди): подъём `dmg-core` и `dmg-ui`, `dmg:sync`, переименования `school` по списку, тест `NM-01` потребителя, снятие оговорок и моста.

## Что сломано в `0.5.0`

Запись для потребителя — D-UI-114 пакета (`dmg-ui` `603a016`: `package.json` и версии поставщиков графа `ui`, `chat`, `telegram`, `page` — `0.5.0`; README — установка `v0.5.0`).

- Ф4 — ничего: имена экспортов `dmg-ui/testing` не менялись, добавлены `UiFileNames` и типы `UiNamesLayout`, `UiNamesSource`, `UiNamesViolation`. Пути файлов учебного набора (`.code.ts` → `.scode.ts`/`.ncode.ts`) — не публичный API.
- Ф5 — переименованы публичные экспорты (`package.json` `exports` не менялся):
  - `dmg-ui/chat-ui/testing`: `ExampleDialogAppDef` → `ExampleDialogUiAppDef`, `ExampleTrimmedDialogAppDef` → `ExampleTrimmedUiAppDef`, `ExampleWindowedAppDef` → `ExampleWindowedUiAppDef`;
  - `dmg-ui/web-ui/testing`: `ExamplePagesAppDef` → `ExamplePagesUiAppDef`, `examplePageRoutes` → `examplePagesRoutes`, `examplePageViews` → `examplePagesViews`;
  - `dmg-ui/testing/fixtures`: `ExampleStubAppDef` → `ExampleStubUiAppDef` (`ExampleMenuStubUiAppDef`, `ExampleMenuTrimmedStubUiAppDef` — внутренние, во вход не выходят; поправлено по аудиту Ф7);
  - u7-school ни одно из этих имён не использует (`rg` вне `node_modules` и `conductor/` пуст).

## Решения без ответа Нурболата

Тактические (orchestrator по брифу Ф1, `slices/f1-test-value.md` «Решения брифа»):

- Порог покрытия «>80 %» снят в `testing.md` `dmg-core` и `workflow.md` — по ФР-10 («покрытие — сигнал, не цель»). Переиграть: вернуть строки.
- Решение — `D-105` `dmg-core` (раздел «Агенты»), признаки Б-n переезжают в `testing.md` §5 без кодов Б-n; Б-14, Б-19 остаются в проекте.
- `dmg-test-designer` удаляет сразу тест отменённого поведения и очевидный дубль; тест переезжающей логики размечает, удаляет автор в шаге переезда.
- Реестр `conductor/debt/tests.md` сохраняется урезанным (только то, что нельзя удалить сейчас); T-DEBT-20, 23 вливаются в T-DEBT-15. Причина — `scripts/arch-check.ts` ждёт файл, код u7-school в треке не меняется.
- Мост до трека 3: абзац-приоритет в `.agents-core/common.md` перекрывает старые формулировки копий ролей пакета; **убрать после `dmg:sync` в треке 3**; там же — оговорку о «Кандидат в чистку тестов» в `conductor-implement` §4.0 п.6.

Стратегические (Ф2, herald `q_rhxggxv90f`, по таймауту 180 с — рекомендованные; до Ф4 переигрываются правкой текста `naming.md` и `D-UI-110`, после — скриптом переименования):

- Суффикс кода экрана и уведомления → A `.scode` / `.ncode` (B `.screen-code` / `.notification-code`, C оставить `.code`). Причина: короткие, один суффикс — один вид.
- Представления в канале → A один `.view` (B `.sview` / `.nview`). Причина: класс всегда `<Имя>View`, вид — по имени манифеста.
- Приложение UI → `.ui-app.ts`, `<Имя>UiAppDef`; `.set.ts` остаётся. Причина: `.app.ts` занят `AppDef` домена; `.ui-set` поменял бы `name`, id графа и снимки.
- Расхождения документов без кода → A: долг `dmg-core` только по коду (`DEBT-4`, Ф4); список «что дописать в `naming.md` `dmg-core`» (`.fixture.ts`, грань теста, тесты темы, `.const.ts`) — здесь, правка отдельным треком (B — дописать сейчас).

Тактические Ф2 (бриф `slices/f2-naming.md`, «Отклонения от плана», «Решения брифа»): `.guard.test.ts` закрепляется как грань теста `<файл>.<грань>.test.ts` (план: переименовать); `tg-bot` `*.story.test.ts` → `*-story.test.ts` (план: закрепить); `.schema.ts` → `-schema.ts`; `ui-*-fixture.ts` → `.fixture.ts` (TST-07). Переиграть — правкой брифа до Ф4–Ф5.

Тактические Ф3 (бриф `slices/f3-audit.md`, «Решения orchestrator»): `PG-01…07` оставлены (ждёт срез web); табличные тесты словарей (`channel-word`, `dom-sink`, `channel-decision`, `readme` «пункт N») не сливаются — не дубли; `grammy-*.types` из не-клиента — нарушение (строже, осознанно). Переиграть — правкой `checks/` отдельной задачей.

Ф4 (herald `q_gsglicyx6w`, по таймауту): **проверка имён для потребителя** — A: класс `UiFileNames` в `dmg-ui/testing`, диск не читает, потребитель читает файлы в своём тесте (B — вход `dmg-ui/testing/names` с обходом каталогов; C — `dmg-ui/arch`). Почему A: новых входов нет, вход собирается в браузер — `node:fs` ломает клиент примера. Переиграть: вход B поверх того же класса — дёшево.

Тактические Ф4 (бриф `slices/f4-name-check.md`, «Решения orchestrator», ревью): одно правило `NM-01` с пятью проверками; вид — из текста регэкспом (слепые пятна — в `rules.md`); строгая тема теста — голова `<тема>.ts` или `<тема>.<вид>.ts`, кроме `.types`, `.const`, `.fixture`, `.test-kit`, `.ui-module`, `.set`; `sets` и `channels` сами включают проверку тестов; таблица видов — `ui-file-names.const.ts` (бриф: `.kinds.ts`); разбор текста и форма теста — внутренние `UiDeclarations`, `UiTestPlace`. Переиграть — правкой класса.

## Что дописать в `naming.md` `dmg-core` (отдельный трек)

- `.fixture.ts` — место и форма помощников тестов (TST-07 знает, `naming.md` нет).
- Грань теста `<файл>.<грань>.test.ts` (`event-def.define.test.ts`, `project-scaffold.e2e.test.ts`).
- Тест темы `<тема>-<что>.test.ts` и сквозной тест без своего файла.
- `.const.ts` — место экспортируемых констант.

## Роли и модели

| Фаза | Шаг | Роль | Модель, усилие | Итог |
|---|---|---|---|---|
| Ф1 | бриф `f1-test-value` | `dmg-tech-lead` | Sonnet, `high` | принят без правок |
| Ф1 | автор `dmg-core` | `general-purpose` | Opus | `eabeaa5`, 4 отступления от брифа (в брифе) |
| Ф1 | ревью `dmg-core` | `dmg-reviewer` | Sonnet, `high` | 1 warning + 6 nit, исправлены (`90f8f43`) |
| Ф1 | автор u7-school | `general-purpose` | Sonnet | 9 файлов + `agents:sync`, гейт зелёный |
| Ф1 | ревью u7-school и `dmg-ui` | `dmg-reviewer` | Sonnet, `high` | 2 warning + 4 nit, исправил orchestrator |
| Ф2 | бриф `f2-naming` | `dmg-tech-lead` | Sonnet, `high` | принят; 5 отклонений от плана, 4 вопроса |
| Ф2 | автор `dmg-ui` | `general-purpose` | Opus | 2 прохода, `dmg-ui` `5e0eb5f` |
| Ф2 | ревью `dmg-ui` | `dmg-reviewer` | Opus, `high` | 0 error, 7 warning, 9 nit — исправлены во втором проходе |
| Ф2 | аудит ссылок | `documentarian` | Sonnet | 1 medium (в Ф5), 3 low — исправлены |
| Ф3 | бриф `f3-audit` | `dmg-tech-lead` | Sonnet, `high` | принят; 2 решения orchestrator, вопрос PG снят |
| Ф3 | red-тесты и сверка | `dmg-test-designer` | Sonnet, `high` | R1–R3; 5 поправок брифа мутациями, 9 новых кандидатов |
| Ф3 | автор | `general-purpose` | Sonnet, `high` | −256 / +4, 2 прохода, `dmg-ui` `b2dd1cb` |
| Ф3 | ревью | `dmg-reviewer` | Opus, `high` | 0 error, 3 warning (2 выживших мутации), 11 nit — исправлены |
| Ф4 | бриф `f4-name-check` | `dmg-tech-lead` | Sonnet, `high` | принят; 8 расхождений плана с кодом, Q1 → A по таймауту |
| Ф4 | red-тесты и таблица TST-08 | `dmg-test-designer` | Sonnet, `high` | 45 + 2 + R3; прототип — ровно 18 нарушений; 4 дубля `task-list` |
| Ф4 | автор | `general-purpose` | Opus | 2 прохода (первый оборван сбоем сети на финальном прогоне), `dmg-ui` `631325d`, `dmg-core` `5cc1516` |
| Ф4 | ревью | `dmg-reviewer` | Opus, `high` | 0 error, 2 warning, 11 nit, 2 question — исправлены во втором проходе |
| Ф5 | бриф `f5-transfer` | `dmg-tech-lead` | Sonnet | принят; 9 расхождений, вопросов нет; прогон `UiFileNames` на копии дерева — 27 → 0 |
| Ф5 | red-тесты и таблица TST-08 | `dmg-test-designer` | Sonnet | R1 (27), R2 ×2, C1; удалить только `messengers-boundary`, `page-assembly` — разделить |
| Ф5 | автор | `general-purpose` | Sonnet | 1 проход + правки по ревью, `dmg-ui` `fffaaf3` |
| Ф5 | ревью | `dmg-reviewer` | Sonnet, `high` | 0 error, 0 warning, 2 nit, 1 question — исправлены (фикстуры `…UiAppDef`) |
| Ф6 | бриф `f6-agents` | `dmg-tech-lead` | Sonnet | принят; +проектный `naming.md`, оговорка `node_modules` 0.3.2, worktree |
| Ф6 | правки агентов | orchestrator | Opus | документы, режим текущей сессии (план: Sonnet-автор) — `c69d8f0` |
| Ф6 | проверка роли | `dmg-ui-author` | Sonnet | имена верны без подсказок; 2 пробела → `naming.md` §5, `DEBT-UI-58` |
| Ф6 | ревью | `dmg-reviewer` | Sonnet | 0 error, 0 warning, 4 nit — исправлены (оговорка `node_modules` в скиле и проектном `naming.md`) |
| Ф7 | список по `school`, выпуск | orchestrator | Opus | прогон `UiFileNames` по школе, `0.5.0`, D-UI-114 (план: Sonnet-автор — документы, режим текущей сессии) |
| Ф7 | аудит документов | `documentarian` | Sonnet | 0 error, 1 warning, 4 nit — исправлены (`3cbcd1e`) |
