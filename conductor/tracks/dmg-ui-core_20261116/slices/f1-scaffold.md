# Бриф Фазы 1: `dmg-ui-core_20261116` — каркас пакета и стык с `dmg-core`

Бриф утверждён оркестратором 2026-11-16 (черновик — `dmg-tech-lead`). Три кодовых среза, порядок: 1 и 2 — параллельно (разные репо), 3 — после обоих: он проверяет именно v0.5.1.

## Решения оркестратора по черновику

- **Именованный вход `dmg-core/testing/example`** — принят: аддитивная правка, глубокие пути продолжают работать. Это расширение согласованного релиза v0.5.1 (согласован был только `visible`), поэтому до push тега выносится Нурболату на контрольной точке фазы.
- **Номер решения пакета — `D-101`** (D-100 занят решением u7-school).
- **`dmg-core` в `devDependencies` `dmg-ui` — `file:../dmg-core`** до push тега v0.5.1; замена на `git+ssh…#v0.5.1` — обязательно до тега `v0.1.0` (Фаза 7).
- **Открытый вопрос 1 — вариант (a):** v0.5.1 не расширяется query UC `listUsers`; «поле с вариантами из данных» решает бриф Ф5.
- **Опыт оркестратора** (scratchpad, тот же результат, что у `dmg-tech-lead`): Bun ставит монорепо по git-тегу целиком, входы из `packages/core` и импорт соседа по имени пакета разрешаются в Bun и в `tsc` (`moduleResolution: bundler`).
- Срез 2 начинается до конца среза 1: каркас учебное приложение не использует; после гейта среза 1 — `bun install` в `dmg-ui`.

## Проверено до брифа (факты)

- **Установка монорепо по git-тегу.** Проверено в scratchpad на репо с корневым `package.json` (`exports` → `./packages/core/...`).
  - Bun клонирует репо целиком: в `node_modules/dmg-ui` лежат `package.json` и `packages/`. Корневой `package.json` — это и есть пакет. `files` для git-установки не работает.
  - Входы `dmg-ui` и `dmg-ui/testing` резолвятся через `exports` в `.ts` внутри `packages/core/`.
  - `devDependencies` потребителю не ставятся (устанавливаемый репо может ссылаться на несуществующий `file:`).
  - Peer `valibot` Bun ставит сам.
  - Peer `dmg-core` Bun тоже пытается поставить сам, из npm, и падает: `GET https://registry.npmjs.org/dmg-core - 404`. Рабочий порядок: `dmg-core` уже в `package.json` потребителя или в той же команде (`bun add <dmg-core git> <dmg-ui git>`).
  - Вывод для критерия 9 spec: проверка «установка по тегу в пустой каталог» делается с `dmg-core` в одной команде. Это правило идёт в README пакета.
- **Опора на `dmg-core`** (репо `~/dev/tools/dmg/dmg-core`, HEAD `45ab953` на один коммит выше `v0.5.0`; лишний коммит — только удаление дублей тестов).
  - `package.json` экспортирует `./testing` (`src/testing/index.ts`) и wildcard `./testing/example/*` → `src/testing/example/*.ts`. `*` захватывает и подкаталоги, поэтому работает `dmg-core/testing/example/app/example-app`. Smoke в `scripts/consumer-e2e.sh` использует такой же глубокий путь (`screen/screen.arch`).
  - `dmg-core/testing` (`src/testing/index.ts:11-13,27`) отдаёт `ExampleAppDef`, `ExampleArch`, `ExampleGraph`, `AwaitingBus`, `MemoryLogger`, `expectOk`, `TempDir`, `useTempDir`.
  - `ExampleApp` (`src/testing/example/app/example-app.ts`) и контракты todo/users (`todo/contract.ts`, `users/contract.ts`) доступны только глубокими путями.
  - `Trace` берётся из `dmg-core/app`, `UserCaller` — из корня `dmg-core`.
  - Проверено в scratchpad: с `file:/…/dmg-core` в `devDependencies` глубокие импорты работают в Bun. `tsc --noEmit` (TS 7.0.2, tsconfig как у `dmg-core`) тоже чист на `.ts` пакета. Bun копирует каталог, вложенного `node_modules` нет.
  - Само-ссылка `import('dmg-core/testing')` резолвится внутри репо `dmg-core`. Этим пользуется тест экспортов среза 1 и (по аналогии, `dmg-ui`) срез 2.

---

## Срез 1. Релиз `dmg-core` v0.5.1 (автор — Opus)

### Границы
- Репо `~/dev/tools/dmg/dmg-core`. Отдельные коммиты по порядку «Правка платформы», в u7-school только запись SHA и тега.
- Не трогать: домен, граф, `app`, `screen/`, `kernel`. Тег ставится локально, push — только с подтверждения Нурболата.

### Решение «стабильный вход» (риск из плана)
Глубокие пути не оставлять как единственную опору. Нужен именованный вход `dmg-core/testing/example` — рекомендация.

Обоснование:
- Опора `dmg-ui/testing` рассчитана на много фаз (ФР-11, ФР-12, примеры).
- Wildcard — побочный эффект раскладки каталогов, документации о стабильности путей нет.
- Новый вход дешёвый: файл-индекс и одна строка в `exports`.
- Расширять `dmg-core/testing` не нужно: тяжёлая сборка приложения и контракты не должны попадать во все тесты.

Нужно сделать:
- Создать `src/testing/example/index.ts` с явным списком экспортов:
  - `ExampleApp`;
  - типы `ExampleAppEnv`, `ExampleAppPorts`, `ExampleUser`;
  - `ExampleAppDef`;
  - `export *` из `./todo/contract` и `./users/contract` (по D-45 это публичные контракты модулей).
- В `exports` — точный ключ `"./testing/example": "./src/testing/example/index.ts"`. Точное имя приоритетнее wildcard.
- Глубокие пути остаются работать. В `docs/reference/testing.md` сказать: стабилен только `dmg-core/testing/example`.

### Какие UC получают `visible: true`
Основание: `callers: ['user']` (человек вызывает через транспорт).

| UC | Файл | Признак |
|---|---|---|
| `createTask` | `src/testing/example/todo/task/uc/create-task.uc.ts` | `visible: true` |
| `completeTask` | `…/uc/complete-task.uc.ts` | `visible: true` |
| `listTasks` | `…/uc/list-tasks.uc.ts` | `visible: true` |
| `assignTask` | `…/uc/assign-task.uc.ts` | `visible: true` |
| `getTask` | `…/uc/get-task.uc.ts` | остаётся `false`: `callers: ['system']`, вызывается другими модулями через фасад |
| `getUser` | `src/testing/example/users/user/uc/get-user.uc.ts` | остаётся `false`: `callers: ['system']`, проверка активности |
| `removeUser` | `…/users/user/uc/remove-user.uc.ts` | остаётся `false`: `callers: ['system']`, внутренняя операция |

Модули, агрегаты, события, ошибки и правила — без признака, только UC. Поле `visible?` в `DefSpec` уже есть (D-94, `kernel/def/def.ts`), расширять `UseCaseDef` не надо.

`normalize()` примера: в `use-case-def.test.ts` и `normalize.test.ts` используются собственные Def, не `CreateTaskUcDef` и подобные. Проверить `bun test` на падения от точных снимков, прежде всего в `graph/domain/*.test.ts` и `testing/example/**`.

### Red-тесты (до правки манифестов)

**`src/graph/domain/app-graph.test.ts`** (новый `it`). Что проверяет: в документе графа учебного приложения (`new AppGraph(ExampleGraph).document('1.0.0').toJSON()`) узлы с `visible: true` — ровно `example/todo/createTask`, `example/todo/completeTask`, `example/todo/listTasks`, `example/todo/assignTask`. Остальные узлы (включая `example/todo/getTask`, `example/users/getUser`, `example/users/removeUser`) — `false`. Почему красный: сейчас у всех UC `visible` не объявлен, список пуст. Это тест на `graph.json` (формат — `AppGraph`, `DomainProvider` кладёт `visible` в поле узла).

**`src/testing/example/example-entry.test.ts`** (новый). Что проверяет:
- `package.json#exports['./testing/example']` равно `./src/testing/example/index.ts`;
- `await import('dmg-core/testing/example')` отдаёт `ExampleApp`, `ExampleAppDef`, `CreateTaskUcDef`, `CompleteTaskUcDef`, `ListTasksUcDef`, `AssignTaskUcDef`, `TaskEvents`, `TaskErrors`.

Проверка — `arrayContaining`, а не точный список (TST-09, чтобы не падать от каждой правки контракта). Красный: входа и файла нет.

### Что ещё трогает релиз
- `package.json`: `version` → `0.5.1`, новый `exports`. Тест `app-graph.test.ts:18` сравнивает версию поставщика с `package.json` — подстроится сам.
- `scripts/consumer-e2e.sh`: в smoke добавить `import { ExampleApp } from 'dmg-core/testing/example'` и в список обязательных файлов tarball — `src/testing/example/index.ts`.
- `docs/decisions.md`: новая запись `D-101`. Номера сквозные, D-100 уже занят решением u7-school про `dmg-ui` (`conductor/architecture/decisions.md:65`) — `D-101` свободен. Содержание: UC примера с `visible`, вход `testing/example`, версия `0.5.1`.
- CHANGELOG в `dmg-core` нет (он есть только в u7-school). `RELEASING.md`: `debt.md` без записей «до релиза».
- Документы с `covers:` (`bun run docs:impact …` на пути среза):

| Документ | Что делать |
|---|---|
| `docs/reference/testing.md` (`covers: src/testing/**`) | добавить вход `testing/example` как стабильный; обновить `verified: <sha>` |
| `docs/concepts/domain.md` (`src/testing/example/todo/**`) | прочитать: если в тексте есть манифесты UC примера, поправить; иначе только `verified` |
| `docs/concepts/reading-a-module.md` | то же |
| `docs/concepts/rule-placement.md` | то же |
| `README.md` (таблица входов, строка про `dmg-core/testing`, ~стр. 103) | добавить строку `dmg-core/testing/example` |
| `llms.txt` (стр. 47, учебный модуль) | добавить упоминание входа |
| `docs/guides/graph-extension.md` (`covers: screen/**`) | не затронут: `screen/` не меняется |

- Порядок: коммит кода и тестов → коммит документов с `verified: <sha кода>` (как в `docs: reference/testing.md … (verified: 2a1cfe3)`) → `chore(release): v0.5.1` → локальный тег. Гейт релиза: `bun run check`, `bun run e2e`, `bun run docs:covers --strict` (сейчас чистый).

### Критерии приёмки
- `bun run check`, `bun run e2e`, `bun run docs:covers --strict` в `dmg-core` — код 0.
- Оба red-теста сначала красные, потом зелёные. Число тестов не меньше базовой линии плюс 2 и больше.
- `git grep -n "visible: true" src/testing/example/todo src/testing/example/users` — ровно 4 строки, и только у UC из таблицы.
- Тег `v0.5.1` локально, `package.json.version === "0.5.1"`.
- Push репо и тега — не выполнен до подтверждения.

### Правила
`CODE-01` (имя `example-entry.test.ts`, индекс-файл), `CODE-03` (`typescript.md`), `CODE-04` (комментарии), `TST-06`, `TST-08` (не дублировать проверку `visible` на разных уровнях), `TST-09` (состав — `arrayContaining`). `ARC-13` не применимо (правил поставщика нет).

---

## Срез 2. Каркас репо `dmg-ui` (автор — Sonnet)

### Границы
- Репо `~/dev/tools/dmg/dmg-ui` (клонирует оркестратор; `recode-ak/dmg-ui`, пустое). В u7-school ничего не менять.
- Каталоги: `packages/core/src` (вход `.`), `packages/core/testing` (вход `./testing`), корневой `checks/` (сканеры и их тесты).

### Раскладка
```
package.json  tsconfig.json  biome.json  .gitignore  LICENSE (MIT)  README.md (одна строка; полный — Ф14)  bun.lock (коммитить)
packages/core/src/index.ts            // export {}; с комментарием, что наполняет Ф2
packages/core/testing/index.ts        // export {}; тот же комментарий
checks/                               // структурные проверки репо
```
Алиасов `imports` не заводить: внутри пакета относительные пути. Алиас на каталог пакета позволил бы соседу обойти вход. Если автор введёт алиасы, `PackageDirections` обязан их ловить.

### `package.json` (точное содержимое полей)
```json
{
  "name": "dmg-ui",
  "version": "0.1.0",
  "description": "Ядро UI на манифестах поверх dmg-core: сторис, экран, уведомление; каналы — отдельные подпути.",
  "license": "MIT",
  "author": "Nur",
  "type": "module",
  "sideEffects": false,
  "repository": { "type": "git", "url": "git+ssh://git@github.com/recode-ak/dmg-ui.git" },
  "engines": { "bun": ">=1.3.1" },
  "exports": {
    ".": "./packages/core/src/index.ts",
    "./testing": "./packages/core/testing/index.ts"
  },
  "peerDependencies": { "dmg-core": "^0.5.1", "valibot": "^1.5.0" },
  "scripts": {
    "test": "bun test",
    "lint": "biome check .",
    "format": "biome check . --write",
    "tslint": "tsc --noEmit",
    "check": "bun run lint && bun run tslint && bun test"
  },
  "devDependencies": {
    "@biomejs/biome": "2.5.13",
    "@types/bun": "latest",
    "@valibot/to-json-schema": "^1.7.1",
    "dmg-core": "file:../dmg-core",
    "typescript": "^7.0.2",
    "valibot": "^1.5.0"
  }
}
```
- Поля `dependencies` нет. Версии dev-зависимостей — как в `dmg-core`.
- `@valibot/to-json-schema` в devDependencies нужен, потому что это peer самого `dmg-core`. Потребитель `dmg-ui` ставит его для `dmg-core`. В peer `dmg-ui` не заводить: spec говорит «других peer нет», и дело потребителя.
- Версия `0.1.0` — будущий тег, как делает `dmg-core`. `scripts` без `e2e` (критерий 9 — поздняя фаза).

**`dmg-core` в devDependencies: `file:../dmg-core` сейчас.**
- Обоснование: срез 1 даёт только локальный тег, `git+ssh://git@github.com/recode-ak/dmg-core.git#v0.5.1` до push тега не ставится. `file:` проверен — копирует каталог, глубокие и новые входы работают.
- После push тега `v0.5.1` заменить на `git+ssh://git@github.com/recode-ak/dmg-core.git#v0.5.1` и `bun install`. Заменить обязательно до тега `v0.1.0` — пункт в чек-лист финальной фазы. Peer-спецификатор `^0.5.1` не менять.
- Каждая правка `dmg-core` при `file:` подтягивается только `bun install` (RELEASING.md).

### `tsconfig.json`
Копия `dmg-core/tsconfig.json`, `include` → `["packages", "checks"]`. Остальное без изменений: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `types: ["bun","node"]`, `module: Preserve`, `moduleResolution: bundler`.

### `biome.json`
Основа из `dmg-core/biome.json`: formatter (пробелы, 2), linter `recommended`, одинарные кавычки, `organizeImports`, `root: true`, `vcs.enabled: false`, override для `**/*.test.ts` (`noUnusedVariables`, `noExplicitAny`, `noNonNullAssertion` — off).

Плагины пакета (путь `./node_modules/dmg-core/biome-plugins/…`):
- `code-02-class-members.grit` на `packages/**`, `checks/**`, без тестов;
- `arc-09-no-env.grit` на `packages/*/src/**`, без тестов.

Все остальные `dmg-core`-специфичные overrides (DOM-*, ERR-*, API-*, ARC-10/11, TST-07 по путям example) не копировать. Импорты ядра проверяют тесты среза (ниже), `noRestrictedImports` не дублировать (TST-08).

### Red-тесты (в `checks/`, рядом с каждым классом свой `*.test.ts`)
Классы с зоной ответственности, без россыпи функций (требование проекта, CODE-02: `private`/`protected`, без `public` и `#`).

| Класс (файл) | Зона ответственности |
|---|---|
| `SourceFile` + `SourceTree` (`source-tree.ts`) | файл (`path`, `text`, номера строк) и чтение каталога `.ts` во временный набор. Фикстура — `SourceFile.of(path, text)` в памяти или `TempDir` |
| `PackageManifest` (`package-manifest.ts`) | чтение корневого `package.json`: `exports`, `peerDependencies`, `dependencies`; соответствие входа каталогу пакета |
| `ChannelWordScanner` (`channel-word-scanner.ts`) | слова канала |
| `CoreImportScanner` (`core-import-scanner.ts`) | импорты ядра |
| `PackageDirections` (`package-directions.ts`) | направления между пакетами-каталогами |

Все возвращают `Violation { file, line, text }`.

**1. `checks/package-manifest.test.ts`** — экспорты входов:
- ключи `exports` ровно `['.', './testing']`, цели существуют на диске;
- `await import('dmg-ui')` и `await import('dmg-ui/testing')` резолвятся (само-ссылка по имени пакета);
- `dependencies` нет, `peerDependencies` ровно `dmg-core` и `valibot`.

Красный: файлов и класса нет.

**2. `checks/channel-word-scanner.test.ts`** — «в ядре нет слов канала».

Что сканируется: весь `packages/core/src/**/*.ts`, включая комментарии, строки и сами `*.test.ts` ядра. Исключений и пометок нет. `packages/core/testing` не сканируется (там живут учебные каналы, ФР-12). `.md` не сканируется.

Способ: текст режется на слова (границы — не-буква/цифра, camelCase, snake, kebab), регистр не важен, сравнение по целым словам.

Список (предложение):
- сообщение: `сообщен*` (русские формы) — без английского `message`: оно есть в `ErrorTextField.message` (D-99) и в `Error.message`;
- кнопка: `кнопк*`, `button`;
- страница: `страниц*`, `page`;
- URL: `url`, `uri`, `href`, `http`, `https`, `webhook`, `deeplink`;
- Telegram и мессенджеры: `telegram`, `телеграм*`, `slack`, `whatsapp`, `discord`, `tg`, `chat`, `чат*`, `бот` и его падежи (точное слово, а не подстрока — «работа» не срабатывает).

Не запрещать: `ссылка`/`link` (ссылка на Def — понятие ядра), `web`/`браузер` (spec говорит «исполняется и в браузере»), `callback`, `message` (см. выше). Список — константа класса, расширяется решением в `decisions` пакета.

Тесты:
- каждое слово группы на подложенной фикстуре даёт нарушение с `файл:строка`;
- нейтральный текст (в том числе «работа», `curl`, `ссылка на Def`) не срабатывает;
- слово в комментарии и в строковом литерале срабатывает;
- через `TempDir` с файлом `кнопка.ts` и сканом того же кода чтения, что у `src`;
- на реальном `packages/core/src` — ноль нарушений.

Красный: класса нет. Сам файл сканера лежит вне `packages/core/src`, там слова допустимы.

**3. `checks/core-import-scanner.test.ts`** — «ядро не импортирует `node:` и `bun:`»:
- Для `packages/core/src/**` (кроме `*.test.ts`) запрещены: `node:*`, `bun:*`, голые встроенные модули Node (`fs`, `path`, … по `node:module#builtinModules`), `require(…)`, `export … from` и `import()` с теми же спецификаторами.
- Дополнительно запрещены `dmg-core/testing`, `dmg-core/testing/*`, `dmg-core/gen`, `dmg-core/cli` (TST-07). Разрешены: `valibot`, `dmg-core`, `dmg-core/graph`, `dmg-core/app`, `dmg-core/arch`, относительные пути. Ядро будет пользоваться `/graph` (поставщик, Ф3) и `/app` (серверная часть, Ф4) — оговорка «исполнитель не импортирует `/app`» живёт в тесте Ф4, не здесь.
- Оговорка про `testing`: `packages/core/testing/**` и `*.test.ts` — можно (`node:`, `bun:`, `dmg-core/testing`, `dmg-core/app`: временные каталоги, учебные каналы, JSON-граница). Тест это закрепляет: фикстура `node:fs` в `testing/` и в `*.test.ts` — без нарушений.
- Фикстуры: все формы импорта; `bun:test` в ядре; `valibot`/`dmg-core`/`./x` проходят.
- На реальном `src` — ноль нарушений.
- Класс принимает набор зон с разрешёнными и запрещёнными спецификаторами — чтобы Ф4 добавила «код экранов примера» без переписывания.

**4. `checks/package-directions.test.ts`** — направления между пакетами:
- Таблица направлений — константа `PackageDirections` (сейчас `{ core: [] }`); пакет → пакеты, на которые разрешено ссылаться.
- Правила: сосед импортируется только по имени входа из `exports` корня (`dmg-ui`, позже `dmg-ui/tg-bot`); относительный путь, выходящий из каталога пакета (`../../tg-bot/src/x`), — нарушение; путь вглубь чужого пакета (`dmg-ui/packages/…`, `dmg-ui/src/…`) — нарушение; вход пакета, на который нет направления в таблице, — нарушение (вход `dmg-ui/tg-bot` из `core`); пакет, чьего каталога нет в таблице, — нарушение «обнови таблицу».
- Тесты: фикстура на двух пакетах в памяти (`packages/a`, `packages/b`) — каждое нарушение красное, `import 'dmg-ui'` и внутрипакетный `./x` — зелёные; реальный репо — ноль нарушений.
- Таблицу направлений использует и `PackageManifest` для сопоставления «вход → каталог пакета».

### Что делает каркас зелёным
Файлы выше + классы; `bun install`, `bun run check` зелёный. Любой tsc/biome-дефект в `checks/` — править причину.

### Критерии приёмки
- Четыре красных набора до реализации, зелёные после; `bun run check` пакета — код 0.
- Тест слов канала красен на подложенной фикстуре (находит) и зелёный на `packages/core/src`.
- `git grep -n '"dependencies"' package.json` пусто; `peerDependencies` ровно `dmg-core` и `valibot`.
- В `packages/core/src` нет `node:`/`bun:`/`dmg-core/testing` (подтверждает тест, а не grep).
- Установка в scratchpad: `bun add file:<dmg-core> git+file://<репо>#<ref>` ставит `dmg-ui` и даёт `import 'dmg-ui'` и `'dmg-ui/testing'` (ручная проверка автора, не часть `check`).

### Правила
`CODE-01` (kebab-имена, класс на файл), `CODE-02`, `CODE-03` (`typescript.md`: простые типы, типы — в `*.types.ts`), `CODE-04`, `TST-04` (изолированные короткие тесты), `TST-06`, `TST-07` (ядро не берёт `dmg-core/testing`), `TST-08` (линтер не дублирует тесты импортов), `ARC-09` (плагин). `ARC-13` не применимо в Ф1 (правил поставщика ещё нет).

---

## Срез 3. Проверка опоры (автор — Sonnet, `dmg-ui`)

### Границы
`packages/core/testing/dmg-core-example.test.ts` (одна новая зона файлов, без изменения `src`). Входы только публичные: `dmg-core`, `dmg-core/app`, `dmg-core/graph`, `dmg-core/testing`, `dmg-core/testing/example` (вход, введённый срезом 1). Глубоких путей `dmg-core/testing/example/*` в коде `dmg-ui` быть не должно — `git grep -n "dmg-core/testing/example/" packages` пусто.

### Red-тест
`packages/core/testing/dmg-core-example.test.ts`. Что проверяет (один сквозной сценарий и один тест на граф):
1. `ExampleApp` из `dmg-core/testing/example` собирается с `{ mode: 'test', dataDir: <TempDir>, users: [A, B] }`, портами `AwaitingBus`, `MemoryLogger` и фиксированными часами (как в `screen.test.ts`).
2. Пользователь A через `callers.resolve` и `api.dispatch(TodoModuleDef, CreateTaskUcDef.command(...), caller, Trace)` создаёт задачу; `listTasks` у A возвращает одну, у B — пустой список (два пользователя: изоляция).
3. В `<dataDir>/oplog/*.jsonl` есть запись `createTask`.
4. `new AppGraph(ExampleGraph).build()` — узлы `example/todo/createTask`, `completeTask`, `listTasks`, `assignTask` с `visible: true` (проверяет, что в среде именно v0.5.1).

Почему красный: до среза 1 нет входа `dmg-core/testing/example` и признака `visible`; до каркаса нет файла.

Оговорка по `TST-09` (тест проверяет не платформу): это сознательный контрактный тест опоры, который требуют spec и план (критерии Ф1). В шапке теста — комментарий по `CODE-04` со ссылкой на это отклонение. Других тестов поведения `dmg-core` не заводить.

### Критерии приёмки
- Тест зелёный в составе `bun run check` пакета; число тестов не меньше суммы среза 2 плюс 1.
- `bun run check` (в частности `tslint`) принимает импорты из `dmg-core`: тип-проверка исходников пакета в `node_modules` чиста.
- Нет глубоких путей (см. выше), нет `node:`/`bun:` вне `packages/core/testing`.

### Правила
`CODE-01`, `CODE-03`, `CODE-04` (шапка с отклонением от `TST-09`), `TST-04`, `TST-06`.

---

## Сводные критерии Фазы 1
- `dmg-core`: `check`, `e2e`, `docs:covers --strict` зелёные, тег `v0.5.1` локально, push не выполнен.
- `dmg-ui`: `bun run check` зелёный; нет `dependencies`; слова канала — красный на фикстуре, зелёный на `src`; направления и импорты проверены.
- Опора: тест среза 3 зелёный; в `dmg-ui` нет глубоких путей `dmg-core/testing/example/*`.
- Базовая линия (числа) — рамка оркестратора.

## Открытые вопросы (не блокируют)

1. **Поле с вариантами из данных в учебном примере (ФР-11).** В учебном приложении нет query UC со списком пользователей. Выбор исполнителя для `assignTask` (`assigneeId`) не из чего взять. Варианты:
   - (a) не расширять v0.5.1; задачу «поле с вариантами из данных» решает бриф Ф-примера на других данных или выбором статуса;
   - (b) добавить в v0.5.1 query UC `users.listUsers` (`callers: ['user']`, `visible: true`).
   Рекомендация: (a). Релиз `dmg-core` дёшев, при настоящей нужде будет v0.5.2.
2. **Замена `file:../dmg-core` на тег.** Делается после push тега; момент push решает Нурболат. Рекомендация: push `dmg-core` и тега `v0.5.1` сразу после гейта среза 1, чтобы Ф2…Ф4 работали по тегу, а не по `file:`.
3. **Номер решения `D-101` в `dmg-core`.** Нумерация сквозная с u7-school; D-100 уже занят, `D-101` брать нужно и в u7-school не занимать для другого решения.

## Расхождения spec с кодом
- **Критерий 9 spec** («установка по тегу в пустой каталог и импорт входов работают»): `bun add git+ssh…dmg-ui` без предустановленного `dmg-core` падает с 404 в npm (peer `dmg-core` ищется в реестре). Критерий верен только при установке вместе с `dmg-core`. Уточнить формулировку; правило «ставить вместе» — в README пакета.
- **ФР-1:** peer «только `dmg-core` и `valibot`» — но сам `dmg-core` требует peer `@valibot/to-json-schema` (`package.json` `dmg-core`). Потребитель обязан ставить его сам; в README пакета — перечислить обе зависимости `dmg-core`.
- **ФР-11 и учебное приложение:** «поле с вариантами из данных экрана» без UC со списком не реализуется (вопрос 1).
- **ФР-11:** «UC учебного приложения получают признак» — не все: три из семи (`getTask`, `getUser`, `removeUser`) остаются `false` (`callers: ['system']`).

---

## Итог фазы (2026-11-16)

**Состояние репо** (`dmg-core` запушен с тегом `v0.5.1`; `dmg-ui` — локально):

| Репо | Коммиты | Гейт |
|---|---|---|
| `dmg-core` | `26822fa` код и тесты, `a644ac6` документы (`verified`), `a334e73` README, `ff26778` релиз, тег `v0.5.1` | `check` — 2031 pass, 0 fail; `e2e: ok`; `docs:covers --strict` чистый |
| `dmg-ui` | `59daf0e` каркас, `aaf9640` тест опоры, `5e1c4ea` правки по ревью, `d6483fa` `dmg-core` по тегу | `check` — 138 pass, 0 fail, 7 файлов |

**Отчёты авторов (сжато).**
- Срез 1: отклонений от брифа нет; прежние тесты от признака `visible` не упали. Замечание автора: комментарий к `RemoveUserUcDef` в `users/contract.ts` («Кто: транспорт и сценарии приложения») расходится с `callers: ['system']` — чужой текст, не правлен.
- Срез 2: `noStaticOnlyClass` снят по причине — `SourceTree` с конструктором, разбор спецификаторов вынесен в класс `ModuleSpecifiers`; в override тестов `biome.json` нет `noNonNullAssertedOptionalChain` (в брифе его не было).
- Срез 3: красный прогон «нет входа» у автора не воспроизвёлся (копия `dmg-core` в `node_modules` уже была новой); оркестратор подтвердил его отдельно — копия репо с `dmg-core#v0.5.0`: `Cannot find module 'dmg-core/testing/example'`. Вызывающий типизирован `PersonCaller<ExampleUser>`: `UserCaller` результату `callers.resolve` не присваивается.

**Ревью (`dmg-reviewer`, Opus): `error` нет.** Решения оркестратора:

| Находка | Решение |
|---|---|
| `import()` с шаблонной строкой обходит оба сканера | исправлено (`5e1c4ea`) |
| формы слов канала (`buttons`, `URLs`, `bot`, `кнопок`, `tg2`) не ловились | исправлено: вид сопоставления у слова — основа или точное с множественным числом |
| ядро могло взять свой `testing` (TST-07) | исправлено: запрет `dmg-ui/testing` и относительного пути в `packages/core/testing` |
| зона импортов — только список запретов | исправлено: белый список ядра (`valibot`, `dmg-core`, `/graph`, `/app`, `/arch`) |
| импорт входа из его собственного каталога | нарушение; `dmg-ui` из `packages/core/testing` разрешён — пример и учебные каналы пользуются ядром как потребитель |
| фикстура направлений вела мимо соседнего пакета | исправлено |
| чтение диска проверялось трижды (TST-08), ручной `mkdtemp` (D-84) | `source-tree.test.ts` на `useTempDir`; дисковые сценарии сканеров удалены |
| README `dmg-core`: образец `screen` по глубокому подпути против D-101 | исправлено (`a334e73`): образец — исходники |
| `// from 'node:fs'` в комментарии считается импортом | оставлено: ошибка в безопасную сторону |
| абсолютный путь и алиас `#…` в направлениях | оставлено: алиасов в пакете нет (бриф их запрещает) |
| точный список `exports` в тесте манифеста; первый `it` в `example-entry.test.ts` | оставлено: состав входов меняется решением, тест — его фиксация |

**Удалённые сценарии → где покрыты:** дисковые сценарии трёх сканеров → `checks/source-tree.test.ts`; формы импорта (`require`, `export from`, `export *`, динамический `import`) в тестах сканеров → `checks/module-specifiers.test.ts`.

## Вопросы Нурболату на контрольной точке

> Ответы (2026-11-16): 1 — принято; 2 — `dmg-core` (`main`, тег `v0.5.1`) запушен, `dmg-ui` переведён на тег (`d6483fa`) и не пушится до релиза; 3 — принято, критерий 9 spec уточнён; 4 — список принят; 5 — принято.

1. **Состав v0.5.1.** Согласован был `visible`; добавлены вход `dmg-core/testing/example` и решение D-101. Подтвердить до push.
2. **Push:** `dmg-core` (`main` + тег `v0.5.1`) и `dmg-ui` (`main`, первые коммиты).
3. **Критерий 9 spec.** `bun add <dmg-ui>` без `dmg-core` в той же команде падает: peer `dmg-core` ищется в npm (404). Предложение — уточнить формулировку: «установка по тегу вместе с `dmg-core`», правило — в README пакета.
4. **Список слов канала.** Запрещены: сообщение, кнопка / `button`, страница / `page`, `url`, `uri`, `href`, `http(s)`, `webhook`, `deeplink`, `telegram`, `slack`, `whatsapp`, `discord`, `tg`, `chat`, чат, бот / `bot`. Не запрещены: `message` (`ErrorText`, `Error.message`), ссылка / `link`, `web`, браузер, `callback`.
5. **ФР-11, поле с вариантами из данных.** В учебном приложении нет query UC со списком пользователей; принят вариант «без расширения `dmg-core`», решает бриф Ф5 (при нужде — v0.5.2).
