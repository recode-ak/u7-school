# Бриф среза: dmg-core / Ф3 — `gen` от поставщиков

Репо `~/dev/tools/dmg/dmg-core`, HEAD `3440ca7` (Ф1 `42a899b` и Ф2 сделаны; `check` 2327 / 0 / 185). Ссылки `файл:строка` даны на HEAD. Черновик — `dmg-tech-lead` (Opus, high), 2026-11-25. Spec: ФР-1, ФР-2, ФР-6, Р-2, Р-4, Р-5, Р-12.

**Запрет авторам кода (CODE-04, ловушка Ф2):** в коде, JSDoc и комментариях пакета не ссылаться на `Р-NN` трека и на `D-113` (его ещё нет, решение пишется в Ф4). Объяснение пишется словами.

## Границы

**Код:**

| Файл | Что в нём | Правка |
|---|---|---|
| `src/gen/gen-provider.types.ts` | — | новый: `GenProvider`, `GenProviderKind`, `GenContext` (п. 1) |
| `src/gen/gen-kinds.ts` | — | новый: каталог видов «свои + поставщиков», владельцы, конфликт, USAGE (п. 4) |
| `src/gen/gen-flags.ts` | — | новый: общий разбор `--write`, `--dry-run`, `--adopt` (п. 3) |
| `src/gen/cli.ts` | `GenError` `:4–6`; `GenKind` `:16–23`; `SHAPE` `:43–54`; `USAGE` `:56–59`; разбор флагов `:66–75` | `GenError.is` (п. 2); `parseArgs` берёт флаги из `GenFlags`, тексты прежние; список своих видов и USAGE отдаёт `GenKinds` |
| `src/gen/main.ts` | `PLANNERS` `:16–25`; `runGen` `:38–79`, вывод `:48–70`, `instanceof GenError` `:73` | поиск вида до `parseArgs`, ветка вида поставщика, общий вывод итога `applyPlan` (п. 5) |
| `src/gen/layout.ts` | ctor `:81–85` (`private readonly root`); `layerDirs` `:129–136`; `describe` `:204–213` | `readonly root`; `layerNames`, `layerDir`, `layerPackage`, `describeLayers` (п. 6) |
| `src/gen/layout.types.ts` | `ModulePackage` `:2–11` | + `LayerPackage` |
| `src/gen/plan.ts` | `PlannedFile`, `PlannedEdit`, `PlannedDependency`, `GenPlan` `:3–44` | без правок, только экспорт |
| `src/gen/index.ts` | экспорты `dmg-core/gen` `:1–11` | + `GenError`, типы плана, вида, поставщика, `LayerPackage`; шапка |
| `src/cli/provider-package.ts` | `ProviderPackage` `:21–70` (JSDoc «код входа не загружается» `:22–23`) | + `kinds()`: импорт входа и проверка формы `gen` (п. 7) |
| `src/cli/dmg-core-cli.ts` | `Loaded` `:30–34`; `gen` `:143–151`; `generate` `:153–173`; `packages` `:206–216`; JSDoc класса `:36–40` | найденные поставщики — в `Loaded`; `gen` собирает `GenKinds` (п. 8) |
| `src/testing/example-provider/dmg-core.ts` | `export {};` (`:8`) | вид `example-unit` (п. 9) |

**Тесты:** `src/gen/gen-kinds.test.ts` (новый), `src/gen/main.test.ts`, `src/gen/layout.test.ts`, `src/cli/provider-package.test.ts`, `src/cli/dmg-core-cli.providers.test.ts`; при надобности — помощник в `src/cli/cli.test-kit.ts` (`installProvider` уже принимает свой `dmg-core.ts` через `files`, `:34–50`).

**Не трогать:** `src/gen/kinds/**`, `validate.ts`, `apply.ts` (план поставщика идёт через `applyPlan` как есть), `project-config.ts` (форма `layers` готова с Ф1), `PackageSet`, `PackageSource`, `Delivery`, `Marker` (Ф2), `src/cli/main.ts` (USAGE верхнего уровня `:13–18` прежний: команда `gen` печатает свой динамический USAGE сама), `src/arch/**`, `scripts/consumer-e2e.sh` (п. «Риски»), документы (Ф4).

## Решения брифа

1. **Форма вида и поставщика** — типы без классов, в `src/gen/gen-provider.types.ts`, экспорт из `dmg-core/gen`:
   ```ts
   type GenContext = { readonly layout: GenLayout };              // места gen и layers, корень — layout.root
   type GenProviderKind = {
     readonly name: string;                                        // kebab-case, «ui-module»
     readonly usage: string;                                       // аргументы для подсказки: «<модуль>»
     plan(args: readonly string[], context: GenContext): GenPlan;  // args — позиционные после имени вида, без флагов
   };
   type GenProvider = { readonly kinds: readonly GenProviderKind[] };
   ```
   - **Вход поставщика** экспортирует именованное `export const gen: GenProvider` (вариант A, рекомендован). Нет экспорта `gen` — видов нет: поставщик только со скилами и ролями (как фикстура Ф2) законен. Имя владельца берётся из пакета (`ProviderPackage.name`), не из объекта — их нельзя развести. Вариант B — `export default { kinds }` (как вход графа, `graph-command.ts:87`). Он закрывает вход для будущих точек расширения других команд, поэтому отклонён.
   - **Разбор аргументов и план — один метод** (вариант A, рекомендован). Вид сам разбирает сырые позиционные аргументы внутри `plan` и бросает `GenError`. Вариант B — пара `parse(args): A` + `plan(a: A, ctx)`. Ему нужен параметр-тип в массиве разнородных видов, а это `any` или бивариантность методов, то есть трюк типов; ядру между разбором и планом делать нечего. Формулировка ФР-1 «разбор самим видом» выполняется в обоих вариантах.
   - **`plan` синхронный**, как свои планировщики (`main.ts:16–25`) и `applyPlan`. Если позже понадобится `Promise`, допустить его можно совместимо.
   - **`GenContext` — объект, а не голый `GenLayout`**: в Ф5 можно добавить поле (например, версии зависимостей) без смены сигнатуры.

2. **`GenError` узнаётся по признаку, не `instanceof`** (две копии `dmg-core` у потребителя: вход поставщика импортирует `GenError` из своей копии). `static is(error: unknown): error is GenError` — `error instanceof Error && error.name === 'GenError'` (`name` уже задан, `cli.ts:5`). Применяется в `runGen` (`main.ts:73`). Прочие `instanceof GenError` (`dmg-core-cli.ts:102`, каркас) ловят только свой код, их не трогать. Ошибка поставщика не `GenError` — дефект, пробрасывается со стеком, как у своих видов.

3. **Общие флаги — ядро, один код.** `GenFlags.parse(argv, usage)` → `{ positional, write, adopt }`: `--write`, `--dry-run` (последний побеждает, как `cli.ts:71–72`), `--adopt`, прочее на `--` — `GenError` «`Неизвестная опция <arg>\n<usage>`». `parseArgs` (`cli.ts:61`) строится на нём со статическим USAGE своих видов: сигнатура `(argv, layout)` прежняя (на ней стоят `cli.test.ts`, `validate.test.ts`, `pair-rule.test.ts`, `kinds/*.test.ts`), тексты и порядок проверок прежние. Аргумент вида поставщика, начинающийся с `--`, — это флаг ядра: своих опций у видов нет (ФР-1).

4. **`GenKinds` — каталог видов** (`src/gen/gen-kinds.ts`), по образцу `PackageSet` (`package-set.ts:11–65`):
   - `new GenKinds(provided = [])`, `provided` — `{ owner: string; kinds: readonly GenProviderKind[] }[]` в порядке `providers`. Свои виды — ключи `SHAPE` (`cli.ts:43–54`), владелец `dmg-core`; второго списка своих видов нет.
   - **Конфликт** (своё имя или имя другого поставщика) — `ProjectConfigError` в конструкторе, в форме Ф2 (`package-set.ts:59–61`): `.dmg/config.json: providers — вид «<x>» есть у <A> и <B>`, A — раньше по порядку (`dmg-core`, затем `providers`). Почему `ProjectConfigError`, а не `ProviderError`: `gen` не импортирует `cli` (решение Ф1), а `DmgCoreCli.configError` (`dmg-core-cli.ts:230–234`) превращает в сообщение обе ошибки. Текст по форме совпадает со скилами и ролями.
   - `find(name)` → свой вид или `{ owner, kind }` поставщика; нет — `undefined`.
   - `usage()`: без видов поставщиков — **прежний USAGE байт в байт** (`cli.ts:56–59`); с ними — тот же текст и блок:
     ```
     Виды поставщиков (dmg-core gen <вид> <аргументы> [--write] [--dry-run] [--adopt]):
       example-unit <модуль> — example-provider
     ```
     Строка «Виды: module, …» прежняя, её владелец — `dmg-core`; у видов поставщиков владелец указан в строке вида.

5. **`runGen(argv, layout, print, dependencies?, kinds = new GenKinds())`** — пятый параметр необязательный, прежние вызовы (`main.test.ts:26–31`, `e2e.test.ts:80`) не меняются. Порядок:
   1. `GenFlags.parse(argv, kinds.usage())`;
   2. нет вида → `GenError(kinds.usage())`; вид не найден → `Неизвестный вид «<x>»\n<kinds.usage()>`;
   3. **свой вид** → прежний путь: `parseArgs` → `validate` → `PLANNERS` → первая строка `layout.describe()`;
   4. **вид поставщика** → `kind.plan(positional.slice(1), { layout })`. `validate` своих видов не зовётся (он про домен: `validate.ts:24–89`). Форма плана проверяется по признакам: `files` и `edits` — массивы, иначе `GenError` «`вид «<x>» (<owner>) вернул не план — нужен { files, edits }`» (ловит и `Promise`). Первая строка — `Вид «<x>» — <owner>, <layout.describeLayers()>`;
   5. общий хвост — `applyPlan(plan, { write, adopt })` и вывод `main.ts:48–70` без изменений (вынести в общий метод или функцию модуля).

   **`gen.kernel`, `gen.assembly` для вида поставщика не нужны**: ядро не зовёт `layout.dirs()` (`layout.ts:115–123`, единственное место, где они обязательны) и не печатает `describe()` с «не задана (gen.assembly)». Свои виды требуют то же, что и раньше (`app-wiring.ts:42`, `:122–141` — подсказки, а не отказ).

6. **`GenLayout`: места слоёв по модулю** (обещано брифом Ф1, п. 4):
   - `readonly root` (было `private`, `layout.ts:83`): корень проекта, от которого строятся пути (`'.'` у CLI, `main.ts:51`). Он нужен виду для файлов вне слоёв (`package.json` корня или раннера).
   - `layerNames(): string[]` — ключи `layers` в порядке конфига. Виду с каналами (`fe-<канал>`, Ф5) нужен перечень, проект перечисляет ключи явно.
   - `layerDir(layer, module): string` — `dir` с подставленным `{m}`, от `root` (как `path`, `:229–232`).
   - `layerPackage(layer, module): LayerPackage | undefined` — `{ dir, name, root }`: `dir` — место без `/src`, `name` — `package` с `{m}`, `root` — путь от `dir` к корню проекта (как `ModulePackage.root`, `:199`). Без `package` — `undefined`.
   - Слоя нет в `layers` — `GenError` «`слой «<x>» не задан в .dmg/config.json (layers)`» у `layerDir` и `layerPackage`; путь берётся из `ProjectConfig.file`. Импорт `GenError` из `./cli` — значение, `cli.ts` берёт из `layout` только тип, цикла нет.
   - `describeLayers(): string` — `слои: <имя> — <dir> (пакет <package>), <имя> — <dir>`; без слоёв — `слои не заданы (layers в .dmg/config.json)`. Шаблоны выводятся как в конфиге, без подстановки.

7. **Загрузка входа — `ProviderPackage.kinds(): Promise<readonly GenProviderKind[]>`** (поле `entry` с Ф2, `provider-package.ts:29`). `await import(this.entry)` → экспорт `gen` → проверка формы по признакам (образец — `graph-command.ts:80–95`). Тексты (`ProviderError.supply`, без «Ошибка:» в начале; тесты сверяют точное равенство):
   - импорт упал: `Ошибка поставки <имя>: вход <имя>/dmg-core не загружается — <error.message>`;
   - `gen` есть, но не `{ kinds: [...] }`, или у вида нет строковых `name`, `usage` или функции `plan`: `Ошибка поставки <имя>: вход <имя>/dmg-core — gen: нужен { kinds: [{ name, usage, plan }] }`;
   - имя вида не kebab-case (`isKebab`, `naming.ts:17`): `Ошибка поставки <имя>: вид «<x>» — имя в kebab-case (a-z, 0-9, дефисы)`;
   - повтор имени у одного поставщика: `Ошибка поставки <имя>: вид «<x>» объявлен дважды`;
   - нет экспорта `gen` → `[]`.

   JSDoc класса (`:21–24`) правится так: поиск — без загрузки кода, `kinds()` — загрузка. Вариант B — отдельный класс входа в `src/cli`. Отклонён: `entry` уже здесь, Ф2 заложила импорт сюда же (бриф Ф2, п. 1).

8. **`DmgCoreCli`: вход импортирует только `gen`.** `Loaded` получает найденные поставщики (`ProviderPackage[]` из `packages`, `:206–216`; второй раз `find` не зовётся). `gen` после `load` для каждого поставщика по порядку вызывает `kinds()` → `new GenKinds(...)` → `generate(argv, layout, kinds)` → `runGen(..., kinds)`. `ProviderError` и `ProjectConfigError` превращаются в сообщение через `configError`: ничего не записано, `ok: false`.
   - **`sync` и `check` вход не импортируют** (вариант A, рекомендован). Им нужны только каталоги и версия (бриф Ф2, п. 1), а код поставщика при доставке ролей не исполняется. Сломанный вход ломает `gen`, но не `sync`. Вариант B — импорт в общем `load` — даёт одинаковые отказы во всех командах ценой исполнения чужого кода в `sync`.
   - Сломанный вход или конфликт видов отказывают и своим видам (`gen module …`) — так же, как ненайденный поставщик в Ф2 (`dmg-core-cli.providers.test.ts:311`). Каталог видов собирается целиком до разбора.
   - Без конфига (`loaded === undefined`) и без `providers` — `new GenKinds()`, поведение прежнее.

9. **Фикстура — вид `example-unit`** (`src/testing/example-provider/dmg-core.ts`, пишет `dmg-test-designer`). Импорты `dmg-core` — **относительными путями** (`../../gen/index`): свой `package.json` фикстуры отрезает `#core/*`. Шапка JSDoc — «вход поставщика: скилы, роли и вид `gen`». Ссылки `@see` — на `dmg-core-cli.providers.test.ts` и `gen/main.test.ts`.
   - `export const gen: GenProvider = { kinds: [{ name: 'example-unit', usage: '<модуль>', plan }] }`.
   - Аргументов не ровно один — `GenError` «`Для «example-unit» нужен один аргумент — <модуль>`».
   - Файл `<layerDir('example-unit', m)>/index.ts` с текстом `export const unit = '<m>';\n`.
   - Если `layerPackage('example-unit', m)` задан, в план добавляются:
     - файл `<pkg.dir>/package.json` — `{ name, private: true, type: 'module', exports: { '.': './src/index.ts' } }`, JSON с отступом 2 и `\n`;
     - `PlannedDependency { path: join(layout.root, 'package.json'), name: pkg.name, version: 'workspace:*' }` — образец «зависимости раннера»;
     - `notes: ['Затем bun install — чтобы пакет единицы появился в node_modules.']`.
   - Слой в конфиге тестов: `"layers": { "example-unit": { "dir": "units/{m}/src", "package": "@acme/{m}-unit" } }`. Фикстура использует `layers` и `package` (Р-12) и не использует `gen`.

10. **Критерий плана «ядро `gen` не знает видов `dmg-ui`»:** `rg -n "ui-module|'story'|'screen'|'notification'|dmg-ui" src/gen src/cli --glob '!*.test.ts'` — пусто (на HEAD пусто, совпадения есть только в тестах `marker.test.ts:37–54`, `kinds/app-*.test.ts`).

## Шаги

- **`dmg-test-designer`** (Sonnet, high): фикстура (п. 9) и все тесты ниже. Правки прежних тестов и `cli.test-kit.ts` тоже делает он: автор тесты не правит. `node_modules` временного проекта собирается **до** первого вызова CLI или `ProviderPackage.find`, потому что промах `Bun.resolveSync` кэшируется на процесс. Временные входы поставщиков самодостаточны: без импорта `dmg-core` (из `/tmp` он не резолвится), «чужой» `GenError` — свой класс в тексте входа. Запуск должен дать красные по существу: нет `gen-kinds`, `gen-flags`, экспортов `GenProvider`, `GenError.is`, `GenLayout.layer*`, `ProviderPackage.kinds`.
- **Автор** (Opus): `gen-provider.types.ts` → `GenError.is` → `GenFlags`, `parseArgs` на нём → `GenLayout` (`root`, `layer*`, `describeLayers`), `LayerPackage` → `GenKinds` → `runGen` → `index.ts` → `ProviderPackage.kinds` → `DmgCoreCli`. Затем `bun run check` и `bun run e2e`. Фикстуру и тесты не правит; расхождение тест ↔ бриф — эскалация. Запрет `Р-NN` и `D-113` в коде — см. шапку.
- **`dmg-reviewer`** (Opus): CODE-04 (`Р-NN`), TST-08 (дубли между `main.test.ts`, `gen-kinds.test.ts` и сквозными CLI-тестами), критерий п. 10.

### Red-тесты

`src/gen/layout.test.ts`:
1. `layerNames` — порядок конфига; без `layers` — `[]`.
2. `layerDir` — `{m}` подставлен, путь от корня; слой без `{m}` — каталог как есть; слоя нет — `GenError` с текстом п. 6.
3. `layerPackage` — `{ dir: <без /src>, name, root: '../..' }`; слой без `package` — `undefined`; слоя нет — тот же отказ.
4. `describeLayers` — со слоем и пакетом; без слоёв.

`src/gen/gen-kinds.test.ts` (новый; поставщики — объекты в тесте):
5. Без поставщиков `usage()` равен прежнему USAGE (литерал двух строк в тесте).
6. С поставщиком в `usage()` есть блок п. 4, `find` возвращает владельца и вид, свой вид находится.
7. Вид поставщика `module` → отказ «вид «module» есть у dmg-core и a»; два поставщика с видом `x` → «есть у a и b» в порядке входа.

`src/gen/main.test.ts` (вид фикстуры — `import { gen } from '../testing/example-provider/dmg-core'`; свои — в тесте):
8. Dry-run `example-unit stream` при слое с пакетом:
   - первая строка `Вид «example-unit» — example-provider, слои: example-unit — units/{m}/src (пакет @acme/{m}-unit)`;
   - «Будет создан» для `units/stream/src/index.ts` и `units/stream/package.json`;
   - без `package.json` в корне — «Вставь вручную в …/package.json, dependencies: "@acme/stream-unit": "workspace:*"»;
   - заметка про `bun install`, «Это dry-run…»;
   - ничего не записано, нет строки «Раскладка:», нет упоминаний `gen.assembly` и `gen.kernel`, каталога домена нет и отказа нет.
9. `--write`: файлы созданы; в существующем `package.json` корня — зависимость `workspace:*` («Изменён»).
10. `--adopt`: существующий `units/stream/package.json` → «Пропущен … (уже есть)», `index.ts` создан.
11. Слоя `example-unit` в раскладке нет → `Ошибка: слой «example-unit» не задан в .dmg/config.json (layers)`, код 1, ничего не записано.
12. Вид получает позиционные аргументы после имени без флагов: `['note', 'a', 'b', '--write']` → `plan` видит `['a', 'b']`, запись выполнена.
13. «Чужой» `GenError` (свой класс с `name = 'GenError'` в тесте) из `plan` → `Ошибка: <текст>`, код 1.
14. `plan` вернул `Promise` или `{}` → текст п. 5.4, код 1.
15. С поставщиком:
    - неизвестный вид → `Ошибка: Неизвестный вид «x»` и блок «Виды поставщиков» со строкой `example-unit <модуль> — example-provider`;
    - без вида → тот же USAGE;
    - `example-unit stream --bogus` → `Неизвестная опция --bogus` и тот же USAGE.

`src/cli/provider-package.test.ts` (`describe('ProviderPackage.kinds')`):
16. Фикстура → один вид `example-unit`, `usage` `<модуль>`.
17. Вход `export {};` → `[]`.
18. Вход бросает при импорте (`throw new Error('boom')`) → `Ошибка поставки p: вход p/dmg-core не загружается — boom`.
19. Форма: `gen = { kinds: {} }`, вид без `plan`, `name` не строка → текст формы п. 7 (таблица случаев одним тестом).
20. Имя `Bad_Kind` → текст kebab; два вида `x` у одного поставщика → «объявлен дважды».

`src/cli/dmg-core-cli.providers.test.ts` (`describe('gen: поставщики')`):
21. Фикстура и слой п. 9, `gen(root, ['example-unit', 'stream', '--write'])` → `ok`, файлы есть, в сообщениях «Создан: …» (критерий 1 spec, `gen`).
22. С поставщиком свой вид работает как раньше: `gen module todo --write` → `ok`, вид фикстуры на это не влияет.
23. Временный поставщик с видом `module` → `{ ok: false, messages: ['.dmg/config.json: providers — вид «module» есть у dmg-core и p'] }`, снимок до и после равен; два временных поставщика с видом `x` → текст с обоими в порядке `providers`.
24. Сломанный вход (п. 18):
    - `gen` → `ok: false`, текст п. 7, ничего не записано;
    - `sync` с тем же поставщиком → `ok`: `sync` вход не импортирует (п. 8).
25. Неизвестный вид с фикстурой → в сообщении строка вида с владельцем.

Прежние тесты не меняются: `cli.test.ts` (контракт `parseArgs`, в том числе `:67` «Неизвестный вид» — сужение до своего вида остаётся в `parseArgs`), `main.test.ts` и `e2e.test.ts` (без `kinds`), `dmg-core-cli.test.ts:262–…` (`gen` без поставщиков), `main.test.ts:52–64` в `src/cli` (процесс, `Неизвестный вид «widget»`), `dmg-core-cli.providers.test.ts:311` («не найден» и у `gen`).

**TST-08.** Удалений и переносов нет. Разделение уровней:
- форма и тексты входа — `provider-package.test.ts`;
- конфликты и USAGE — `gen-kinds.test.ts`;
- путь вида и вывод — `main.test.ts`;
- в CLI — сквозные сценарии: запись, конфликт без записи, сломанный вход в `gen` и в `sync`.

Сценарии конфликта на уровне CLI сводятся к одному тесту (23), не к повтору 7. Число тестов — 2327 + новые.

## Было → станет

| Элемент | Было | Станет |
|---|---|---|
| `GenError` | класс в `cli.ts:4`, не экспортирован, ловится `instanceof` (`main.ts:73`) | + `static is` по `name`; экспорт `dmg-core/gen` |
| Флаги `gen` | цикл в `parseArgs` (`cli.ts:66–75`) | `GenFlags.parse(argv, usage)`; `parseArgs` на нём |
| Каталог видов | `SHAPE` и статический `USAGE` (`cli.ts:43–59`), `PLANNERS` (`main.ts:16–25`) | `GenKinds`: свои и поставщиков, владельцы, конфликт, `usage()` |
| `runGen` | `(argv, layout, print, deps?)`, только свои виды | + `kinds?`; ветка вида поставщика, общий вывод |
| `GenLayout` | `private root`; `layerDirs()` для `arch` | `readonly root`; `layerNames`, `layerDir`, `layerPackage`, `describeLayers` |
| `ProviderPackage` | `find` → `{ name, root, entry }`, вход не грузится | + `kinds()`: импорт входа, форма `gen` |
| `DmgCoreCli.gen` | `load` → раскладка → `runGen` | `load` (+ найденные поставщики) → `kinds()` → `GenKinds` → `runGen` |
| `dmg-core/gen` | `GenLayout`, `GenLayoutSettings`, `ModulePackage`, `ProjectConfig`, `ProjectConfigError`, типы секций | + `GenError`, `GenPlan`, `PlannedFile`, `PlannedEdit`, `PlannedDependency`, `GenProvider`, `GenProviderKind`, `GenContext`, `LayerPackage` |
| Фикстура `dmg-core.ts` | `export {};` | вид `example-unit` |

**Изменённые тексты подсказки** (только при поставщиках с видами; без них всё байт в байт прежнее):
- USAGE `gen` (`cli.ts:56–59`) — + блок «Виды поставщиков (dmg-core gen <вид> <аргументы> [--write] [--dry-run] [--adopt]):» и строки `  <вид> <usage> — <пакет>`. Он входит во все ошибки, к которым дописан USAGE на уровне `runGen`: нет вида, «Неизвестный вид», «Неизвестная опция». Ошибки разбора своего вида (`cli.ts:83–107`) дописывают прежний статический USAGE своих видов.
- Первая строка вывода вида поставщика — `Вид «<x>» — <пакет>, слои: …` вместо `Раскладка: …`.
- USAGE верхнего уровня (`main.ts:13–18`) не меняется.

## Сохраняемое поведение

- Без `providers` или без видов у поставщиков: вывод, коды выхода и тексты `gen` прежние (`gen/main.test.ts`, `gen/cli.test.ts`, `gen/e2e.test.ts`, `cli/main.test.ts:52–64`, `dmg-core-cli.test.ts:262–…`). Первая строка своих видов — `describe()` (`layout.ts:204`).
- Свои виды: `validate`, подсказки сборки и `AppDef`, `PackageDefectError` → «Ошибка поставки dmg-core (переустанови пакет)» (`dmg-core-cli.ts:163–171`) — прежние.
- `applyPlan`: коллизия — ничего не записано; `--adopt` пропускает `index.ts`, `contract.ts`, `package.json`, `tsconfig.json` по имени (`apply.ts:23–28`), это действует и на план поставщика.
- `sync`, `check`: поведение Ф2 без изменений, вход поставщика не исполняется.
- Закрепляют состав: литерал USAGE (тест 5); `rg` п. 10; список экспортов `dmg-core/gen` тестом не закреплён. Тестов, перечисляющих виды `gen` вне `src/gen`, нет (`rg "Виды:" src scripts` — только `cli.ts`).

## Внешние зависимости

- **u7-school:** `GenLayout.read`, `layerDirs` (`scripts/domain-arch.ts:10,33`), `scripts/gen-e2e.e2e.ts:18` — совместимо, новые методы только добавляются. `runGen` и `parseArgs` наружу не экспортированы.
- **`dmg-ui` (Ф5):** вход `dmg-ui/dmg-core` с `export const gen: GenProvider` пишется по фикстуре; места — `layout.layerDir/layerPackage/layerNames`; зависимость раннера — `PlannedDependency`. Для Ф5 открыто:
  - где раннер: в `layers` или в аргументе вида;
  - `workspaces` корня: `GenPlan` умеет править JSON только в `dependencies` (`apply.ts:144–159`). Если шаблон не покрывает место, это подсказка в `notes` (Р-12: в u7-school покрыто `frontend/*/*`);
  - версии `dmg-core`/`dmg-ui` в `package.json` единиц: из корня проекта через `layout.root` или через новое поле `GenContext`.
- **Bun:** `import()` `.ts` из `node_modules` и по реальному пути симлинка. Модуль кэшируется по пути — у временных проектов пути разные.

## Открытые вопросы

Стратегических нет. Тактические решены выше вариантами с рекомендацией: экспорт `gen` (п. 1); один метод `plan` (п. 1); импорт входа только в `gen` (п. 8). Их пересмотр до тега `v0.9.0` стоит одну-две правки и тесты.

## Правила

`CODE-01` (файл = класс, типы — в `*.types.ts`), `CODE-02`, `CODE-03`, `CODE-04` (без `Р-NN` и `D-113`, JSDoc до 6 строк или с `@see`; `docs:jsdoc`); `ARC-10` (фикстура импортирует пакет относительно); `TST-04`, `TST-05`, `TST-06`, `TST-08`, `TST-09` (тест проверяет ядро на фикстуре, а не саму фикстуру: свои тексты фикстуры отдельно не тестируются). Решения пакета: D-106, D-107 (раскладка и слои), D-96 (вход по признакам — образец `graph-command.ts`), D-59.

## Документы

`bun run docs:impact` по путям среза (`src/gen/{main,cli,layout,layout.types,index,plan,gen-kinds,gen-flags,gen-provider.types}.ts`, `src/cli/{dmg-core-cli,provider-package}.ts`, `src/testing/example-provider/dmg-core.ts`) → `docs/reference/testing.md` (`covers: src/testing/**`). У `src/gen/main.ts`, `cli.ts` и `layout.ts` нет `covers:` ни в одном документе, `docs:covers` даст только warn. По плану документы — Ф4. Перечень для Ф4:
- **Гайд расширения `gen`/`sync`**, раздел `gen`:
  - экспорт `gen: GenProvider` из `<пакет>/dmg-core`;
  - `GenProviderKind` (`name` kebab-case, `usage`, синхронный `plan(args, { layout })`);
  - общие флаги — ядро, своих опций у вида нет;
  - `GenError` узнаётся по `name`; форма и план — по признакам, `instanceof` не применять (две копии);
  - `layout.root`, `layerNames`, `layerDir`, `layerPackage`; `layers` в конфиге проекта;
  - `gen.kernel`/`gen.assembly` не нужны; `layout.dirs()` виду не звать;
  - конфликт видов — отказ; сломанный вход ломает `gen`, но не `sync`;
  - образец — `src/testing/example-provider/dmg-core.ts` (относительные импорты допустимы только внутри репо пакета).
- **`docs/reference/naming.md` §5** (`:96–…`): виды поставщиков в `dmg-core gen`, блок USAGE, первая строка вида поставщика; `covers:` для `src/gen/{main,cli,gen-kinds,gen-flags,layout}.ts` — по решению documentarian.
- **`docs/reference/testing.md`** — вид фикстуры-поставщика.
- **`llms.txt`**, «Что куда» `docs/index.md` — гайд расширения.
- **`D-113`** — публичный API `dmg-core/gen`:
  - `GenError` (+ `is`), типы плана, `GenProvider`, `GenProviderKind`, `GenContext`, `LayerPackage`;
  - `GenLayout.root` открыт;
  - `ProviderPackage.kinds()`;
  - импорт входа только в `gen`.
  - Записи Ф2 (`CliConfig(PackageSet)` и др.) тоже идут в `D-113`.

## Критерии приёмки

- `bun run check` и `bun run e2e` зелёные; тестов — 2327 + новые, удалений нет.
- Прежние тесты `gen` и `cli` без изменений (TST-08 выше); без поставщиков USAGE и вывод байт в байт прежние (тест 5).
- Критерий 1 spec в части `gen`:
  - вид фикстуры в dry-run печатает план и ничего не пишет, с `--write` создаёт файлы и правит `package.json` корня;
  - конфликт «вид поставщика = свой вид» и «вид A = вид B» — отказ с обоими владельцами, ничего не записано.
- План вида поставщика идёт через `applyPlan`: `--adopt` пропускает существующий `package.json` (тест 10).
- `rg` п. 10 — пусто; `rg -n "Р-[0-9]|D-113" src --glob '!*.test.ts'` — пусто.
- `src/gen` не импортирует `src/cli` (`rg -n "from '\.\./(\.\./)?cli/" src/gen` — пусто; `'../cli'` из `kinds/` — это `src/gen/cli.ts`).

## Риски

- **Кэш `Bun.resolveSync`**: промах кэшируется на процесс. `node_modules` собирается до первого поиска, сценарий «поставили после» не моделируется (`cli.test-kit.ts:31–33`).
- **Две копии `dmg-core`**: `GenError` и форма проверяются по признакам (п. 2, 5, 7); `GenLayout` передаётся экземпляром копии CLI, и вид не должен проверять его через `instanceof`. Настоящая проверка двух копий — Ф5 (`dmg-ui` со своей dev-копией) и Ф9 (dry-run в u7-school). `e2e` её не даёт: фикстура с относительными импортами работает только на месте (симлинк), а копия в `node_modules` её сломала бы. Поэтому в `consumer-e2e.sh` вида поставщика нет.
- **Сломанный поставщик блокирует свои виды `gen`**: это сознательно (п. 8), сообщение называет пакет.
- **Порядок проверок флагов**: `gen --bogus` без вида должен дать «Неизвестная опция», как сейчас (`cli.ts:66–78`). Поэтому флаги разбираются до поиска вида (п. 5.1).
- **Фикстура в поставке**: `dmg-core.ts` фикстуры уходит в tarball (`files: src`), его относительные импорты в установленном пакете резолвятся на месте. `e2e` проверяет только состав tarball (`consumer-e2e.sh:41–55`, тестов в фикстуре нет), загрузку входа фикстуры у потребителя он не проверяет.

## Отчёты (сводка оркестратора)

**Red (`dmg-test-designer`).** Сценарии 1–25 покрыты, сверх брифа — `gen-flags.test.ts` (3 теста) и тест `root`. Выполнимость проверена прототипом в scratchpad (605 / 0). Запуск: `src/gen src/cli` — 547 pass / 21 fail / 3 файла не собираются. Прежние тесты не менялись.

**Реализация (Opus).** По решениям 1–10, без эскалаций. Отступления:
- `GenError` — в `src/gen/gen-error.ts`, реэкспорт из `cli.ts` (иначе цикл значений `cli` ↔ `gen-flags`); `layout.ts`, `gen-flags.ts`, `index.ts` импортируют из `./gen-error`;
- `src/gen/gen-kinds.types.ts` (`ProvidedKinds`, `OwnedKind`) — CODE-01; `GenKinds` из `dmg-core/gen` не экспортируется;
- вид с пустым `usage` — строка подсказки без двойного пробела;
- `GenLayout.place` ищет слой через `Object.hasOwn`: `gen toString x` теперь — «Неизвестный вид» (было — проходило `in SHAPE`).

`check` 2364 / 0 / 187, `e2e` ok, `rg`-критерии — пусто.

**Ревью (`dmg-reviewer`, Opus).** 0 error. Отступления автора приняты. Замечания:
- major TST-08 — `gen-flags.test.ts` дублирует `cli.test.ts` (тесты 1 и 3 удалены, тест 2 «последний флаг побеждает» оставлен);
- minor TST-08/09 — транзит строки подсказки по трём уровням, тавтология `root`, предусловие `instanceof`, `--write` вида поставщика — удалены; ветка пустого `usage` без теста — добавлен кейс в `gen-kinds.test.ts`;
- info — дубль JSDoc `root` (исправлен); асинхронный `plan` бросает → необработанное отклонение (принято, в гайд Ф4).

Кандидат в машинную проверку: запрет `Р-NN` трека и незаписанных `D-NN` в `src` без тестов — повторяется с Ф2.

**Итог.** `dmg-core` `9665ad5`: `check` 2359 / 0 / 187 (2327 + 32), `e2e` ok. `docs:covers` warn — `testing.md` (Ф4) и четыре прежних. Дублей вне границ нет.

**Для Ф4.** Перечень документов — раздел «Документы» выше; плюс в гайд — «`plan` синхронный; `Promise` — отказ формы плана». **Для Ф5** — открытые вопросы раздела «Внешние зависимости» (`dmg-ui`): место раннера, `workspaces` корня, версии в `package.json` единиц.

