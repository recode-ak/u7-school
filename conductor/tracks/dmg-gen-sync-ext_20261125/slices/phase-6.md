# Бриф среза: dmg-ui / Ф6 — виды `story`, `screen`, `notification`

Репо `~/dev/tools/dmg/dmg-ui`, HEAD `fd460f2`; база — `check` 5485 pass / 0 fail / 277 файлов. Платформа — `dmg-core` `v0.9.0`. Spec: Р-8, ФР-7, критерий 3. Режим «По образцу»: эталон — вид `ui-module` и бриф [phase-5.md](./phase-5.md) (решения 2–3, запрет CODE-04, риски). Постановка — оркестратор, 2026-11-26.

**Запрет авторам кода (CODE-04)** — как в Ф5: в коде, JSDoc и тестах нет `Р-NN`, `ФР-N`, «Ф6», «бриф», «фаза N», `D-UI-N` этого трека; имена в тестах — `@acme/*`; спецификаторы импортов в строках тестов — только через `${…}` (иначе их ловит `PackageDirections`). Форма плана и раскладки — по признакам, не `instanceof`.

## Границы

| Файл | Правка |
|---|---|
| `packages/gen/src/index.ts` | `kinds: [ui-module, story, screen, notification]` — в этом порядке |
| `packages/gen/src/*` | новые виды и общий построитель узла модуля (решение 1); `FrontLayout`, `UiName`, `LineWidth` — дополнять, не копировать |
| `packages/gen/src/front-layout.const.ts` (+ `.types.ts`) | у `ChannelTech` — представления экрана и уведомления (решение 4) |
| `checks/package-manifest.test.ts` | тест 3 Ф5: список видов — четыре имени |

**Не трогать:** `packages/{core,chat-ui,tg-bot,web-ui,example}/**`, `docs/**`, `README.md`, `llms.txt`, `skills/`, `agents/`, версию `0.6.0` — это Ф7. Шаблоны Ф5 (`UiModuleSources`) — только если вставка вида в них не встаёт (эскалация с причиной).

## Решения

1. **Узел модуля — экран и уведомление — один построитель.** Оба — манифест в описании, код в `logic`, представление в каждом канале с шаблоном, по одному пути `<папка>/<имя>` в трёх деревьях (`naming.md` §1, строки «Экран», «Уведомление»). Различие — таблицей (`.const.ts`): суффиксы (`.screen`/`.scode`, `.notification`/`.ncode`), имя Def и кода (`ScreenDef`/`ScreenCode`, `NotificationDef`/`NotificationCode`), маркер списка модуля (`// gen:screens`, `// gen:notifications`), загрузчик (`CodeLoader.screen`, `CodeLoader.notification`), фабрика представления канала. Имя класса построителя и раскладка файлов — за автором по CODE-01. `story` собирает план из своего файла и плана экрана `start`.

2. **Аргументы** (`usage`):
   - `screen <модуль> <папка> <экран>` — `<папка>` — сторис модуля или `shared`;
   - `notification <модуль> <папка> <уведомление>` — то же;
   - `story <модуль> <сторис> <экран>` — сторис и её экран `start` в папке `<сторис>`. Сторис без экрана не собирается (`StorySpec.start` обязателен), поэтому экран `start` — аргументом.

   Отказы — `GenError`, по порядку:

   | # | Условие | Текст |
   |---|---|---|
   | 1 | аргументов меньше трёх | `Для «<вид>» нужны <что> — <вид> <usage>` (`<что>`: «модуль, папка и экран» / «модуль, папка и уведомление» / «модуль, сторис и экран») |
   | 2 | модуль, папка или имя не kebab | `<вид>: <модуль\|папка\|экран\|уведомление\|сторис> «<x>» — имя в kebab-case (a-z, 0-9, дефисы)` |
   | 3 | нет `ui` / `fe-logic` | текст `dmg-core` (`FrontLayout`), свой не пишется |
   | 4 | `story` с `<сторис>` = `shared` | `story: сторис «shared» — имя папки занято общими экранами и уведомлениями` |
   | 5 | лишние аргументы | `<вид>: лишние аргументы — <вид> <usage>` |

   Нет ни одного канала — не отказ: узел создаётся без представлений, заметка «каналов нет». Каналы без шаблона (`telegram`) — без файлов, заметка (текст 2 ниже).

3. **Файлы** (`X` — `UiName.pascal(<имя>)`, `x` — `camel`; `<ui>` = `FrontLayout.moduleDir()`; `<logic>` = `logicDir`; `<канал>` — `dir` канала с шаблоном):
   - **экран** `<ui>/<папка>/<экран>.screen.ts`: `import { ScreenDef } from 'dmg-ui'`, `import * as v from 'valibot'`; JSDoc; `export const XScreenDef = ScreenDef.define({ name: 'x', label: 'TODO: …', description: 'TODO: …', reads: [], data: v.object({}), exits: { done: { label: 'TODO: …', description: 'TODO: …' } } })`. Выход `done` — у каждого экрана: на него ссылается исход сторис.
   - **уведомление** `<ui>/<папка>/<имя>.notification.ts`: `NotificationDef.define({ name, label: 'TODO…', description: 'TODO…', /* TODO-комментарий: событие домена */ recipients: { from: 'payload', fields: [] }, reads: [], data: v.object({}) })` — **без `event`**: событие домена генератор не знает (раскладка `layers` о домене молчит). Файл не соберётся `tsc` до заполнения — это сознательно и сказано заметкой 4. Отвергнуто: аргумент события (`TaskEvents.assigned`) — источник импорта всё равно неизвестен; заглушка `undefined as never` — падение при импорте вместо ошибки сборки.
   - **код** `<logic>/<папка>/<имя>.scode.ts` | `.ncode.ts`: импорт базы из `dmg-ui`, `import type { <Def> }` из описания (`FrontLayout.uiImport(<каталог файла>)`); `export class XScreenCode extends ScreenCode<typeof XScreenDef>` | `XNotificationCode extends NotificationCode<typeof XNotificationDef>` с телом `override async load(): Promise<never> { throw new Error('TODO: …'); }`. Без `load` `ScreenUnit` бросает дефект только при открытии, а `NotificationCode.load` абстрактный; заглушка с броском собирается и не тянет `dmg-core` (`ok`) в зависимости единицы (ARC-14).
   - **представление** `<канал>/<папка>/<имя>.view.ts` на канал с шаблоном: `export const XView = <Фабрика>.for(<Def>, () => <Def>.label);` — импорт фабрики из входа канала, Def — из описания. Фабрики — решение 4.
   - **сторис** `<ui>/<сторис>/<сторис>.story.ts`: импорт `StoryDef` и экрана `start` (`./<экран>.screen`), затем `// gen:imports`; `StoryDef.define({ name, label: 'TODO…', description: 'TODO…', callers: ['user'], goal: 'TODO: чтобы …', start: XScreenDef, screens: [ XScreenDef, // gen:screens ], outcomes: { done: { label: 'TODO…', description: 'TODO…', exits: [XScreenDef.exits.done] } } })`. Маркеры `// gen:imports`, `// gen:screens` — контракт для `screen` в эту же папку.
   - Тестов, `public.ts`, `<m>-codes.types.ts` вид не создаёт (как Ф5).

4. **Фабрики представлений** — в таблице технологий канала (`CHANNEL_TECHS`): `chat` — `ScreenPresenter`, `NotificationPresenter` (`dmg-ui/chat-ui`); `web` — `PagePresenter`, `PageNotePresenter` (`dmg-ui/web-ui`). Новые поля `ChannelTech` — с JSDoc.

5. **Правки** (`PlannedEdit`; `group` — по целевому файлу: не встал импорт — элемент списка тоже в «Вставь вручную»):

   | Файл | Маркер | Строка |
   |---|---|---|
   | `<ui>/<m>.ui-module.ts` | `// gen:imports`, затем `// gen:screens\|stories\|notifications` | `import { <Def> } from './<папка>/<имя>.<вид>';` и `<Def>,` |
   | `<ui-слой>/index.ts` | `// gen:exports` | `export { <Def> } from './<m>/<папка>/<имя>.<вид>';` — дословно как в `platform/ui/index.ts` примера |
   | `<папка>/<папка>.story.ts` (экран не в `shared`) | `// gen:imports`, `// gen:screens` | импорт экрана и `XScreenDef,` |
   | `<logic>/<m>-codes.ts` | `// gen:imports` (два: `CodeLoader` из `dmg-ui` и Def из описания), `// gen:codes` | загрузчик `CodeLoader.screen\|notification(<Def>, async () => new (await import('./<папка>/<имя>.<scode\|ncode>')).<Код>())` в форме biome |
   | `<канал>/<m>-<канал>.views.ts` | `// gen:imports`, `// gen:views` | `import { XView } from './<папка>/<имя>.view';` и `XView,` |

   - **Отступ элемента — от строки маркера** в целевом тексте: содержимое файла того же плана (`story` → экран `start`) или файл на диске. Нет текста или маркера — отступ формы шаблона Ф5 (правка всё равно уйдёт в подсказку). `applyPlan` отступ не подгоняет (передача Ф5).
   - **Слияние импорта** с уже импортированным источником (`CodeLoader` к `CodeLoaders`, Def к `<M>UiModuleDef` из того же спецификатора) делает `ImportBlock` `dmg-core`: именованные импорты одного источника и одного `type`-режима сливаются, длинный список переносится (`import-block.ts:82–98`, `import-order.ts:93–98`). Проверено чтением кода — тест 6 закрепляет на применённом плане.
   - Экран `start` у `story`: правки экрана в файл сторис уже есть в шаблоне — в плане их нет или `applyPlan` пропускает как `present`; за автором, тест 6 закрепляет итог без дублей.

6. **Заметки**, по порядку:
   1. экран в `shared`: `Экран в shared: добавь XScreenDef в screens сторис, которые его открывают.`;
   2. на канал без шаблона: `Канал «<канал>»: представление не создано — шаблоны есть для chat и web; канал на базе держит только перекрытия.`; каналов нет — `Каналов в layers нет: представления не созданы.`;
   3. экран вне `start`: `Открой XScreenDef действием-переходом (to) с экрана сторис — иначе он недостижим (UI-07).`;
   4. уведомление: `Заполни event (событие домена) в <путь от корня> — без него файл не соберётся.`;
   5. сторис: `Подключи XStoryDef к stories приложения UI (*.ui-app.ts) или к leads другой сторис; callers: ['user'] — поправь, если сторис для guest или system.`

   Тексты — ориентир; дословную форму закрепляет дизайнер, расхождение с брифом — в отчёт.

## Шаги

1. **`dmg-test-designer`** (Sonnet, high) — тесты ниже. Ожидаемо красное: нет файлов видов и полей `ChannelTech`.
2. **Автор** (`general-purpose`, Sonnet): таблица узла и `ChannelTech` → построитель узла → `ScreenKind` → `NotificationKind` → `StoryKind` → `index.ts`; затем `bun run check`. Тесты не правит: расхождение теста с брифом — эскалация в отчёте.
3. **`dmg-reviewer`** (Sonnet): CODE-04 (`rg -n "Р-[0-9]|ФР-|Ф6|D-UI-12[3-9]" packages/gen checks`), TST-08 (нет дублей между тестами видов и Ф5), CODE-01, форма шаблонов.

### Red-тесты

Раскладка — как тесты Ф5 (`GenLayout.from(ProjectConfig.parse({ layers }), root)`, слои теста 7 Ф5: `ui`, `fe-app`, `fe-logic`, `fe-chat`, `fe-telegram`, `fe-web`, `chat-kit`, с `package`).

`packages/gen/src/<вид>-kind.test.ts` (по виду):
1. Точный список путей файлов плана: экран — 1 + 1 + 2 (`chat`, `web`), `telegram` нет; уведомление — так же; сторис — 1 + план экрана.
2. Правки — точный список `{ path, marker, line, group }` (решение 5); элемент `// gen:codes` — для короткого и длинного имени (перенос biome).
3. Тексты: базы и фабрики (решения 3–4), импорт описания `@acme/ui` и относительный без пакета, `TODO` в `label`/`description`, у уведомления нет `event`.
4. Заметки — точным списком по случаям решения 6.
5. Отказы 1–5 — таблица случаев одним тестом на вид (`GenError.is`, `message`).

`packages/gen/src/<грань>.test.ts` — **применённый план** (имя и голова — по `naming.md` §5, выбор за дизайнером): временный проект, `applyPlan(ui-module courses, { write: true })`, затем `story courses browse course-list`, `screen courses browse course-card`, `screen courses shared course-badge`, `notification courses shared course-opened` — каждый `applyPlan(…, { write: true })`:
6. Подсказок (`hints`) нет; `courses-codes.ts` — один импорт из `dmg-ui` (`CodeLoader, CodeLoaders`) и один из `@acme/ui`; в сторис `browse` — оба экрана в `screens`, импорт экрана `start` один.
7. **`UiFileNames` по всем файлам проекта — `[]`** (зоны — как тест 10 Ф5).
8. **Форма biome:** каждый `.ts` проекта — неподвижная точка `biome check --stdin-file-path=<путь>` бинаря репо (`node_modules/.bin/biome`; проба `format` через stdin — 90 мс на файл). Путь для `--stdin-file-path` — под зоной, где действует конфиг репо (выбор за дизайнером, в отчёт). Не выходит `check` — `format`, с причиной в отчёте. Инвариант ширины Ф5 (`ui-module-kind.test.ts`, «ширина строк») этим покрыт: удалить по TST-08 со строкой в отчёте, если тест 8 охватывает и файлы `ui-module`.

`packages/gen/src/<вид>-kind.example.test.ts` — образец, раскладка `single` учебного проекта (как тест 14 Ф5):
9. `screen profile check-profile profile-summary`, `story profile check-profile profile-summary`, `notification todo shared task-assigned`: пути — ровно файлы примера, каждый есть на диске; экспорты-значения каждого файла — те же, что у примера; строка правки `// gen:exports` дословно есть в `platform/ui/index.ts` примера.

`checks/package-manifest.test.ts`:
10. Тест 3 Ф5 — `gen.kinds.map((k) => k.name)` равно `['ui-module', 'story', 'screen', 'notification']` (смена утверждения — строкой в отчёте).

**TST-08.** Помощники отдельно не тестируются; связка с ядром CLI — тесты Ф5 (`ui-module-kind.cli.test.ts`), повтор для новых видов не нужен. Ориентир — 5485 + ~30.

## Было → станет

| Элемент | Было | Станет |
|---|---|---|
| Виды `dmg-ui/dmg-core` | `ui-module` | + `story`, `screen`, `notification` |
| `ChannelTech` | фабрика реестра, вход, сборка | + фабрики представлений экрана и уведомления |
| Проверка формы | инвариант ширины (Ф5) | `biome check` на применённом плане |

## Сохраняемое поведение

- План `ui-module` и его тексты — тесты Ф5 без смены утверждений (кроме возможного удаления инварианта ширины, тест 8).
- Состав `exports`, направления пакетов, зона `CoreImportScanner` `packages/gen/src` — без правок (новые импорты — только `node:*` и `dmg-core/gen`).

## Правила

`dmg-core`: CODE-01, CODE-02, CODE-03, CODE-04, ARC-14 (созданные файлы не тянут новых зависимостей единиц), TST-04, TST-05, TST-08, TST-09; D-113 (контракт вида). `dmg-ui`: NM-01, UI-13 (`TODO`), UI-07 (заметка 3), D-UI-110.

## Документы

Ф7 (`naming.md` §6, гайд видов, `llms.txt`, `D-UI-N`) дописывает: виды, аргументы, маркеры сторис, уведомление без `event`, `biome check` как проверка формы.

## Критерии приёмки

- `bun run check` зелёный; тестов — база + новые.
- Все виды Р-8 генерируют файлы без нарушений `NM-01` (тест 7) и в форме biome (тест 8); образец совпадает с примером (тест 9).
- `git diff --stat packages/{core,chat-ui,tg-bot,web-ui,example}` пуст; `rg -n "instanceof" packages/gen/src --glob '!*.test.ts'` пуст; CODE-04 `rg` пуст.

## Открытые вопросы

Стратегических нет. Тактические решены выше; до тега `v0.7.0` пересмотр каждого — одна-две правки: экран `start` аргументом `story` (реш. 2); уведомление без `event` (реш. 3); заглушка `load` с броском (реш. 3); `callers: ['user']` по умолчанию (реш. 3).

## Отчёты (сводка оркестратора)

**Red (`dmg-test-designer`, Sonnet high).** Новые `packages/gen/src/{screen,notification,story}-kind{,.example}.test.ts`, `ui-module-kind.applied.test.ts`; правки `ui-module-kind.test.ts` (удалён блок «ширина строк»), `checks/package-manifest.test.ts` (тест 3). Запуск: 51 pass / 10 fail / 6 файлов не грузятся — красные по существу; ~+88 тестов (таблицы отказов и заметок — по тесту на строку).
- Отклонения: `applyPlan` не экспортируется из `dmg-core/gen` — применённый план строится через `DmgCoreCli.gen(…, '--write')` (как `.cli`-тест Ф5); `biome check` через stdin непригоден (без `--write` всегда «not fixed», с `--write` молчит lint) — тест 8 гонит `biome check --config-path=<репо>` по `.ts` временного проекта, один процесс; помощники тестов продублированы в трёх `*-kind.test.ts` — `.fixture.ts` в `packages/gen/src` попал бы в зону сканера без `dmg-core/testing`.
- Сверх брифа: порядок «импорты раньше элементов», отступ от маркера на диске, план без каналов и без `package`, уведомление в папке сторис (без правок сторис), порядок отказов, экран в `shared`.
- Удалено (TST-08): «UiModuleKind — ширина строк» (2 теста) — строки шаблонов `ui-module` ≤ 80 → покрыто тестом 8 (`biome check` на файлах `ui-module` с длинным именем).

**Реализация (`general-purpose`, Sonnet).** Один круг, без эскалаций, тесты без правок. Новые: `ui-node-plan.ts` (`UiNodePlan`), `ui-node-sources.ts`, `ui-node-input.ts` (разбор и отказы), `ui-node.{types,const}.ts`, `module-edits.ts` (`ModuleEdits` — правки описания модуля, общие для узла и сторис), `story-sources.ts`, `marker-indent.ts`, `planned-edits.ts` (`group`, порядок), `import-lines.ts`; виды `{screen,notification,story}-kind.ts`. Отступления (приняты): из `UiModuleKind`/`UiModuleSources` вынесены `UiName.listed` и `ImportLines` без смены поведения; текст заглушки `load` — один, без имени (иначе перенос biome); `group` — у всех правок, равен пути файла; у `story` правок экрана `start` в файл сторис нет. `check` — 5567 / 0 / 284 (`dmg-ui` `c1f199d`).

**Ревью (`dmg-reviewer`, Sonnet).** 0 error, 0 major. Minor закрыты: порядок строк импорта в `codeEdits` зависел от сортировки (строятся раздельно); правки модуля повторялись в `story` (`ModuleEdits`); однострочные обёртки встроены. Оставлены: мелкие классы `PlannedEdits`, `MarkerIndent`; `UiName.listed` не по владельцу; флаг `type` у `LineWidth.importOf`; таблицы отказов и заметок повторены в трёх тестах видов (по брифу), помощники тестов продублированы — `.fixture.ts` в `packages/gen/src` попал бы в зону сканера.

**Передача в Ф7 (документы):** виды, аргументы, маркеры `// gen:imports|screens` сторис, уведомление без `event`, заглушки `load`, проверка формы `biome check` применённого плана; `applyPlan` не экспортирован из `dmg-core/gen` — тестам видов поставщика нужен `DmgCoreCli` (кандидат в правку `dmg-core`).

