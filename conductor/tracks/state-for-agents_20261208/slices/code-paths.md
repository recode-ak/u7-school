# Бриф среза: `dmg-core` / `code-paths` — источник путей к коду состояния

**Трек:** `state-for-agents_20261208`, Ф1. **Режим:** Спайк → Стандарт. **Спека:** ФР-0 (позиция «Код:»), ФР-1; В-5, В-9, В-10.
**Черновик:** `dmg-tech-lead` (Sonnet high), 2026-12-08; принят оркестратором без изменений решений.

## Прототип (спайк, выброшен)

- **Вопрос:** сколько промахов и коллизий у поиска файла узла по соглашению имён на u7-school?
- **Вывод:** 0 промахов и 0 коллизий из 255 узлов (module 7, Ar 16, UC 110, ER 8, Job 7, UI-модуль 8, сторис 25, экран 47, уведомление 27). Файлов с суффиксом вида без узла нет (`uc` 220 = 110 × 2, `er` 16, `job` 14, `module` 14, `ar` 16, `scode` 47, `ncode` 27, `view` 74 = 47 + 27, `story` 25). Запасной путь (вариант C) не нужен.
- **Скрипты:** `/tmp/claude-1000/s/030643924806/scratchpad/spike-code-paths/{spike.ts,spike2.ts,graph.json,result.json}`; стенд приёмки — `…/spike-code-paths/copy`.
- **Ловушки:**
  1. `dmg-core graph` без `--out` пишет в `.dmg/graph.json` рабочей копии — использовать `--out` в scratchpad.
  2. Две копии `dmg-core` (в `node_modules` проекта и worktree) в одном процессе дают рассинхрон классов. Стенд: `rsync -a --exclude data --exclude .git --exclude docs/state <копия трека>/ <scratchpad>/copy/`, затем `rm -rf node_modules/dmg-core && ln -s ~/dev/tools/dmg/state-for-agents/dmg-core node_modules/dmg-core`.
  3. Строки ER и Job лежат на странице модуля, не Ar.
- **Объём:** «Код:» у 255 узлов — около +37 КБ к ≈1,03 МБ состояния (≈ +3,6 %); учесть в промежуточном замере Ф2.

## Расхождения spec с кодом (spec поправлена)

1. **В-10:** ER и Job — строки страницы **модуля** (родитель по `id` — модуль, `domain-ids.ts:49-51`, `docs-layout.ts:244-258` `hostsOf`).
2. **ФР-9 / В-9:** добавлены Def экрана (`*.screen.ts`) и уведомления (`*.notification.ts`).
3. **Виды:** ER в графе — `eventReaction`; не путать с `domainRule`.
4. **В-9:** путь — `…/<агрегат>/<вид>/…` (MAN-10); поиск рекурсивный под каталогом слоя.

## Границы

Репо `~/dev/tools/dmg/state-for-agents/dmg-core` (ветка `state-for-agents`). Тронуть:
- новые: `src/graph/docs/code-paths.ts`, `code-paths.types.ts`, `code-lookup.ts`, `src/graph/domain/domain-code.ts`;
- правки: `src/graph/docs/graph-docs.types.ts`, `docs-layout.ts`, `state-docs.ts`, `node-text.ts`, `src/graph/domain/domain-provider.ts` (`docs()`), `src/graph/index.ts` (экспорты), `src/cli/docs-gen-command.ts`;
- тесты и вспомогательные: `src/graph/docs/docs.test-kit.ts`, `docs.fixture.ts`, тесты ниже.

**Не трогать:**
- `dmg-ui`, u7-school (Ф4, Ф5);
- формат страницы вне «Кода:» и колонки «Код» (Ф2–Ф3): маркер, свойства, `policy`, схемы, связи, каталоги;
- `gen/layout.ts` и `GenLayout` (читаем структурно, не меняем);
- `src/testing/example/**` (в т. ч. `ScreenProvider.docs()`);
- документы пакета (Ф3);
- события, ошибки, `domainRule`, действия, корни (`app`, `uiSet`, `uiApp`) — путей у них нет.

## Решения брифа (тактика)

1. **Форма порта.** Необязательный метод объявления `GraphDocsKind.code?(node, lookup): readonly string[]`, тот же способ, что `section`; разрешён и у `page`, и у `row`; вызов методом объявления (`this` — объявление). Отвергнуто: только через контекст `section` (у строк раздела нет), метод поставщика целиком (делит порт надвое). Домен объявляет свои пути тем же портом: `DomainProvider.docs()` получает `code` у `module`, `aggregate`, `useCase`, `eventReaction`, `job`; особого случая `SOURCE_KINDS` больше нет.
2. **Файловая система** сканируется один раз асинхронно в `docs gen`; `StateDocs` остаётся чистым и синхронным. `CodePaths.scan(root, layout)` читает дерево, `CodePaths.of(layout, files)` строит индекс из списка — юниты без диска.
3. **Совпадение имени:** `b === name || toCamel(b) === name`, `b` — база файла `<b>.<суффикс>.ts`, `name` — последний сегмент `id`; `b` берётся только если `isKebab(b)` (`gen/naming.ts`). Обратной функции «camel → kebab» нет.
4. **Слот** — ровно один файл: один — путь пишется; ноль или больше одного — слот не пишется, промах с причиной. Ничего не выбирается из нескольких.
5. **Список «без пути»:** узел — если хотя бы один обязательный слот не дал ровно один файл; причины «нет файла», «несколько». Приёмка «≥ 95 %» — по узлам с путями ≥ 1.
6. **Порядок путей** задаёт поставщик, Def раньше реализации (`domain`, `backend`; UI: Def → код → представления). Кандидаты в причине «несколько» — по кодовым единицам (`a < b`, не `localeCompare`). Порядок входного списка файлов вывод не меняет.
7. **Формат.** Пути от корня репозитория, `/`, без `./`. Страница: строка ``Код: `p1`, `p2` `` сразу после описания, до первого `## ` (ФР-0); нет путей — строки нет. Строка ER/Job: колонка «Код» последней, если путь есть хотя бы у одной строки таблицы; пути через `, `; без пути — пустая ячейка. Остальной порядок страницы — Ф2.
8. **`external` модули** не ищутся и не входят ни в «всего», ни в список.
9. **Каталоги** событий и ошибок (`docs-catalog.ts:46`) зовут `rows` без кодов — колонки нет.
10. **Совместимость:** `new StateDocs(app)` без второго аргумента работает: `CodePaths.empty()`, «Код:» нигде.
11. **Документы** — в Ф3; предупреждения `docs:covers` на ветке до Ф3 допустимы.
12. **Повторное использование (п. 19):** `CodePaths` + `DocsLayout.code(node, lookup)`; отдельный класс «коды узлов» — при втором потребителе.
13. **Блок «Без пути…» не ограничен по длине** (в u7-school ожидается 0 строк); вернуться при шуме — оркестратор.

## Шаги по ролям

**dmg-test-designer (Red).** Тесты ниже; запуск — падают по делу (нет `CodePaths`, нет `code`, нет «Код:»).
- Новый `src/graph/docs/code-paths.test.ts`: поиск, суффиксы, префикс каталога, два кандидата, оба порядка списка файлов, `scan` на временном каталоге.
- Новый `src/graph/docs/state-docs.code.test.ts`: страница и строка, детерминизм, поставщик, совместимость.
- Обновить `src/graph/docs/state-docs.section.test.ts` (форма `code`), `src/cli/main-docs-gen.test.ts` (вывод и «Код:»), `docs.test-kit.ts` (`render(app, codePaths?)` вместо `sourceOf?`).
- Фикстура: учебное приложение `example`, раскладка по умолчанию — `new GenLayout({ ...ProjectConfig.genDefaults }, '.')` (образец — `dmg-core-cli.ts:167`). Узлы: `example/todo` (модуль), `example/todo/task` (Ar), `example/todo/createTask` (UC), `example/todo/releaseRemovedUserTasks` (ER), `example/todo/archiveDoneTasks` (Job). Файлы — как в `src/testing/example/*`, с префиксом `src/…`.

**Автор (Opus, Green).** TDD по порядку: `CodePaths` и типы → `CodeLookup` → порт и `DocsLayout.code` → `DomainCode` и `DomainProvider.docs()` → `StateDocs`/`NodeText` → `DocsGenCommand`. `bun run check` пакета.

**dmg-reviewer.** Границы (нет правок формата Ф2–Ф3), CODE-04, нет хелперов-функций, детерминизм, `docs gen --check` в `bun run check` не краснеет от списка.

## Было → станет

Домен и граф — без изменений (слой документации).

| Что | Было | Станет |
|---|---|---|
| Источник путей | `SourceOf = (node) => string \| undefined` (`state-docs.ts:14`), `SOURCE_KINDS` только `module` (`:24-26`), `DocsGenCommand.sources()` (`docs-gen-command.ts:160-184`): `<domainDir>/<m>.module.ts`, `Bun.file().exists()` | класс `CodePaths` (индекс файлов + раскладка), `code?` у объявлений видов; домен и поставщики — одним механизмом |
| Страница модуля | `Def: \`…\`` между фактами и описанием (`node-text.ts:75-77`) | `Код:` после описания: domain и backend `<m>.module.ts` |
| Страница UC, Ar | пути нет | UC: Def и реализация; Ar: `*.ar.ts` |
| Строка ER, Job | `Узел\|Описание\|Свойства\|Связи` (`node-text.ts:61-73`) | + колонка `Код` (domain и backend) |
| `docs gen` | одна строка итога (`docs-gen-command.ts:77-81`) | первая строка прежняя; при промахах — блок «Без пути к коду» |
| Порт `GraphDocsKind` | `kind`, `layout?`, `section?` (`graph-docs.types.ts:19-25`) | + `code?(node, lookup)`; `lookup` — `GraphDocsCode` |
| `StateDocs` | `new StateDocs(app, sourceOf?)` | `new StateDocs(app, codePaths?)`; `files()` без изменений; + `codeCoverage()` |

### Классы и сигнатуры

**`graph-docs.types.ts` (порт):**
```ts
export type GraphDocsPlace = 'domain' | 'backend' | { readonly layer: string };
export type GraphDocsCodeQuery = {
  readonly place: GraphDocsPlace;
  readonly module: string;      // подставляется в {m}
  readonly name: string;        // имя узла (последний сегмент id)
  readonly suffix: string;      // 'uc', 'er', 'job', 'ar', 'module', 'ui-module', 'story', 'screen', 'notification', 'scode', 'ncode', 'view'
  readonly within?: string;     // подпапка каталога места
  readonly optional?: boolean;  // отсутствие — не промах; «несколько» — всегда промах
};
export interface GraphDocsCode { find(query: GraphDocsCodeQuery): readonly string[]; } // 0 или 1 путь
```
`GraphDocsKind` + `code?(node: GraphNode, lookup: GraphDocsCode): readonly string[]`.

**`code-paths.types.ts`:**
```ts
export type CodeLayout = {            // структурно совместим с GenLayout; graph не импортирует gen
  domainDir(module: string): string;
  backendDir(module: string): string;
  layerDir(layer: string, module: string): string;
  layerNames(): string[];
};
export type CodeMiss = { readonly id: string; readonly reasons: readonly string[] };
export type CodeCoverage = { readonly total: number; readonly misses: readonly CodeMiss[] };
```

**`CodePaths`** (`code-paths.ts`, экспорт из `dmg-core/graph`):
- `static of(layout, files)` — индекс по суффиксу; пути от корня через `/`; порядок не влияет.
- `static empty()` — ничего не найдено.
- `static async scan(root, layout)` — по каталогам раскладки (domain, backend, каждый слой; `{m}` → `*`) собирает `**/*.ts` через `DirScan` (`src/cli/dir-scan.ts`); без `/node_modules/`; нормализует разделители; без дублей.
- `lookup(): CodeLookup` — свежий поиск на один узел.

**`CodeLookup implements GraphDocsCode`** (`code-lookup.ts`): `find(query)`; `misses()` — причины по порядку вызовов: «слой «X» не задан в layers»; «нет `*.<suffix>.ts` для «<name>» под <dir>»; «несколько `*.<suffix>.ts` для «<name>»: a, b». Слой не из `layerNames()` — промах, не исключение.

**`DomainCode`** (`domain/domain-code.ts`) — таблица «вид → слоты», метод `of(node, lookup)`: `module` (`domain` + `backend`, суффикс `module`), `aggregate` (`domain`, `ar`), `useCase`/`eventReaction`/`job` (`domain` + `backend`, `uc`/`er`/`job`; модуль — сегмент 1, имя — последний).

**`DocsLayout`:** `code(node, lookup)` (по образцу `section`, `docs-layout.ts:140-143`); `hasCode(kind)`; `checkShape` — `code` не функция → `DocsGenError`; у `layout: 'row'` разрешён.

**`StateDocs`:** `constructor(app, codePaths = CodePaths.empty())`; приватно `codeOf(node)` — `DocsLayout.code` с `codePaths.lookup()`, фильтр строк, без дублей, порядок сохранён, кэш по `id`; `codeCoverage()` — по узлам видов с `code`, кроме `external`-модулей; `misses` по `id` в кодовых единицах. `MARKER`, `files()` — без изменений.

**`NodeText`:** `meta(node, code)` — строка `Код:` после описания; `rows(nodes, links, codes?)` — колонка «Код» только при `codes` и хотя бы одном пути.

**`DocsGenCommand`:** `sources()` удаляется; вместо — `CodePaths.scan(this.root, GenLayout.from(config, '.'))`. Вывод:
```
docs gen: docs/state/ — файлов N, записано W, удалено R
docs gen: путь к коду найден не у всех узлов — K из N
  open-school/course/getCourse — нет `*.uc.ts` для «getCourse» под backend/course/src
```
Блок — и в `--check`, только при `K > 0`; код выхода от списка не зависит.

## Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `state-docs.test.ts:284` «ссылка на Def исходником — только у module…» | удалить | путь у `module`, нет у остальных, пусто без источника → `state-docs.code.test.ts` (сц. 1, 5, 11) |
| `main-docs-gen.test.ts:162` «модуль с `<m>.module.ts` — строка Def:» | переписать | «Код:» у модуля, UC (пара), Ar; список промахов |
| `main-docs-gen.test.ts:101,114,148` — `stdout.trim()` одна строка | подправить | сверка первой строки; остальное — тест списка |
| `state-docs.section.test.ts` | дополнить | `code` не функция → `DocsGenError`; у `row` разрешён |
| `docs.test-kit.ts` `render(app, sourceOf?)` | изменить | `render(app, codePaths?)` |
| прочие `state-docs.*`, `docs-catalog.test.ts`, `screen-docs.test.ts`, тесты `dmg-ui` | оставить | без «Кода» страницы не меняются |

## Сценарии для red-тестов

Юниты, `CodePaths.of(layout, [...])` без диска:
1. UC с файлами в domain и backend → `example/todo/createTask.md`: ``Код: `src/platform/domain/todo/task/uc/create-task.uc.ts`, `src/backend/todo/task/uc/create-task.uc.ts` ``; после описания, до первого `## `; Def раньше реализации.
2. UC без файлов → «Код:» нет; `codeCoverage().misses` содержит `example/todo/createTask`, причина «нет `*.uc.ts`».
3. UC только с domain → один путь; в `misses` — причина слота backend.
4. Два кандидата в одном слоте → слот не пишется; причина «несколько …» с обоими путями по кодовым единицам; одинаково при любом порядке входа.
5. Модуль: domain и backend `todo.module.ts` → оба на `example/todo/index.md`; `external: true` — не в `total` и `misses`.
6. Ar: `…/task/task.ar.ts` → «Код:» на странице агрегата.
7. ER и Job строкой: колонка «Код» в таблицах страницы модуля; без единого пути — колонки нет; путь у одной строки — у другой пустая ячейка.
8. Детерминизм: два прогона равны; перестановка входного списка — те же файлы.
9. Поставщик (фикстура `shop`): `code` через `{ place: { layer }, module, name, suffix, within }`; слой не в `layers` → промах, без исключения; `optional: true` — отсутствие не промах, «несколько» — промах; `code` у `row`; `code` не функция → `DocsGenError`; `code` вида не из `kinds()` — прежняя ошибка.
10. `code(node, lookup)` вызывается методом объявления (`this` — объявление).
11. Совместимость: `new StateDocs(app)` — «Код:» нигде, `misses` — все узлы с `code`.
12. `misses` по `id`; причины в порядке слотов.
13. `code-paths.test.ts`: `b === name` и `toCamel(b) === name`; суффикс с дефисом (`ui-module`); `*.uc.test.ts` не берётся; каталог `a/b` не принимает `a/bc/`; `within`; `scan` на временном каталоге (`{m}`=`*`, без `node_modules`, нет каталога — пусто, пути через `/`).
14. `main-docs-gen.test.ts`: проект с файлами → «Код:» модуля и UC, код 0; без файлов → первая строка прежняя, блок «Без пути…», код 0; `--check` код 0 и блок после итога; повтор — дерево побайтно то же.

## Сохраняемое поведение

- Дерево файлов, пути страниц, маркер, свойства, связи, каталоги, `--check`, «чужой файл» — без изменений.
- Первая строка вывода `docs gen` — прежняя.
- `dmg-ui` зовёт `new StateDocs(app).files()` (`packages/core/src/graph/ui-docs.test.ts:123`, `chat-graph-provider.test.ts:596`, `page-graph-provider.test.ts:370`, `packages/core/testing/ui-docs.fixture.ts:55`) — без правок.
- Детерминизм (D-121): ни времени, ни абсолютных путей, порядок по кодовым единицам.

## Внешние зависимости

- Порт `GraphProvider.docs` (D-121) растёт необязательным `code?`; поставщики без `code` не ломаются; запись — Ф3 (D-NN, уточнение D-121).
- `dmg-ui` (Ф4) объявит `code` у `story`, `screen`, `notification`, `uiModule` через `{ place: { layer: … } }`.
- `GenLayout` читается структурно (`CodeLayout`).

## Правила

CODE-01, CODE-02, CODE-03, CODE-04, TST-05, TST-06, TST-08, TST-09, MAN-10, DOC-11. Без свободных функций-хелперов; типы — в `*.types.ts`.

## Документы (Ф3)

`reference/state.md` («Код:», список «без пути»), `guides/graph-extension.md` (`code?`, `GraphDocsCode.find`, `optional`), `reference/graph.md` (порт `docs`), `decisions.md` (D-NN — уточнение D-121); прочие — сверить `verified:`.

## Критерии приёмки

1. `bun run check` `dmg-core` зелёный.
2. На фикстуре: UC с двумя файлами — «Код:» с двумя путями; без файла — строки нет, узел в `misses` и в выводе `docs gen`; два кандидата — слот не пишется, причина с обоими путями.
3. Стенд (копия u7-school со ссылкой на worktree): первая строка вывода прежнего формата; «Код:» у 7 модулей, 16 Ar, 110 UC; колонка «Код» у ER (8) и Job (7); путь у ≥ 95 % (ожидается 100 %); каждый путь существует; повтор — «записано 0».
4. `docs gen --check` на стенде после записи — код 0; список промахов не влияет на код выхода.
5. `bun run check` `dmg-ui` на core трека без правок — зелёный.
6. Тесты: удалён 1, переписан 1, подправлено 3, ≈20 новых; таблица в `summary.md`.
7. Нет `SourceOf`, `SOURCE_KINDS`, `DocsGenCommand.sources()`.
8. Прибавка «Кода:» к объёму состояния — в промежуточный замер Ф2.

## Риски

- Прибавка объёма к бюджету −30 %.
- Совпадение по `toCamel(b)` у разных kebab-имён — «несколько», слот пропускается с причиной.

---

## Отчёт Red (`dmg-test-designer`, Sonnet high, 35 вызовов, ≈142k, 7 мин)

- Новые: `src/graph/docs/code-paths.test.ts`, `src/graph/docs/state-docs.code.test.ts`; правки: `docs.test-kit.ts`, `state-docs.section.test.ts`, `state-docs.test.ts`, `src/cli/main-docs-gen.test.ts`; `docs.fixture.ts` без правок (объявления `code` у `shop` — из тестов через `options.docs`).
- Красное (оркестратор перепроверил): 298 pass / 8 fail — два файла не грузятся (нет `./code-paths`), `code` не функция не бросает, 5 тестов CLI («Код:», блок «путь к коду…», пересборка при появлении файла).
- Сверх брифа: кэш `code` по `id` (один вызов на узел).
- Решения теста (приняты оркестратором): ячейка «Код» — пути в обратных кавычках через `, `; причины — точно по брифу; строка блока — `  <id> — <причины>`; заголовок `docs gen: путь к коду найден не у всех узлов — K из N`.
- **Решение оркестратора:** потомки `external`-модуля (агрегаты и пр.) тоже не ищутся и не входят ни в «всего», ни в промахи.
- Сомнение: `docs.test-kit.ts` импортирует `GenLayout`/`ProjectConfig` из `gen` — проверить `ArchChecker` в `bun run check`.

## Отчёт Green (автор `general-purpose`, Opus, 50 вызовов, ≈156k, 6,6 мин)

- Новые: `code-paths.types.ts` (`CodeLayout`, `CodeFile`, `CodeMiss`, `CodeCoverage`), `code-lookup.ts` (`CodeLookup`, `normalize`), `code-paths.ts` (`of`, `empty`, `scan`, `lookup`), `domain/domain-code.ts`; правки по брифу; `SourceOf`, `SOURCE_KINDS`, `sources()` удалены. Тесты Red не правились.
- Гейт (оркестратор): `bun run check` `dmg-core` — 3023 pass / 0 fail; `docs:covers` — 4 предупреждения (до Ф3).
- Стенд u7-school: «Код:» у 7 модулей, 16 Ar, 110 UC; колонка у 8 ER и 7 Job; 280 путей, все существуют; блока «без пути» нет (100 %); повтор — «записано 0»; `--check` — код 0. Прибавка «Кода» домена — ≈18,6 КБ (≈ +1,8 % байт).
- `dmg-ui` на core трека (копия в scratchpad со ссылкой): `check` — 7839 pass. В worktree `dmg-ui` `node_modules/dmg-core` — копия 0.15.0, не симлинк (связка — задача Ф4).
- Сомнения автора — на ревью: импорт `cli`/`gen` из `graph`; знание о `external`-модуле в `StateDocs`; блок промахов только при успешном итоге; текст причины при `empty()`.

## Отчёт ревью (`dmg-reviewer`, Opus, 20 вызовов, ≈109k, 4 мин)

0 блокеров; major — 3 (TST-08: потомки `external`-модуля не защищены тестом; дубли `code-paths.test.ts:45,87`; дубли уровней `main-docs-gen:251`, `state-docs.code:120,131,271`); minor — 3 (комментарий о зависимости от `gen`, `D-37` в `//`, типы не в `*.types.ts`); question — экспорт `CodeLookup`, `scan` — первый IO в `src/graph`, знание о домене в `StateDocs`.

**Решения оркестратора (тактика):** `scan` → `src/cli` (граф без IO); «не ищется» — через порт (`code?` → `undefined`), `external`-модуль и потомки решает `DomainCode`; дубли удалить; типы в `*.types.ts`; `CodeLookup` наружу — только тип; блок промахов при отказе — оставить, описать в Ф3 (`reference/state.md`).
