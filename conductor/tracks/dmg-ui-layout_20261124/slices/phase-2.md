# Бриф среза: dmg-core / фаза 2 — отступление через долг, проект без каталогов фреймворка, ARC-16 в `single`, документы

Spec: Р-3 (в, г, д, е), стыки С-3, С-5, С-7, С-8, ФР-1, критерии 1, 3, 4. План: «Фаза 2», «Решено без вопроса» п. 5–7. Бриф фазы 1: Т-1 (Р-3 в–е — решение `D-111`), Т-3 (каталог по шаблону `{m}` без модуля — ARC-13, «Что сломано» в `D-111`), отчёт ревьюера (что ушло в 2b). Репо `~/dev/tools/dmg/dmg-core`, база `41f0623`. Базовая линия: 2215 pass / 0 fail / 179 файлов; `e2e` — ok; `docs:covers --strict` — **красный уже на базе** (см. расхождение 11). Черновик — `dmg-tech-lead` (Opus, high), 2026-11-24.

Части: **2a** — код и тесты (коммит 1), **2b** — документы (коммит 2). Гейт фазы: `bun run check`, `bun run e2e`, `bun run docs:covers --strict`.

## Решения оркестратора по вопросам брифа

Тактические, по рекомендациям `dmg-tech-lead` (дёшево переиграть до тега `0.8.0`):

- **В-1 → A.** `ArchApp.debt` сверяет только отступления от правил слоёв поставщика; `DebtChecker` остаётся отдельной проверкой проекта. Spec Р-3в («реестр — вход `arch:check`, а не второй список») выполняется: реестр один, `arch:check` его читает.
- **Старые записи `decisions.md` с треком** (D-36, D-48, D-49…D-80) — вне границ; правятся только D-106…D-109, как в плане.

## Расхождения spec/plan с кодом

1. **Форма «домен пакетом» (план п. 5) ложится.** `ArchApp.layout` читают только `ArchChecker` — для `FileChecker` (`src/arch/arch-checker.ts:50`, `:68-75`) — и `LayerMap.locate` (`src/arch/layer-map.ts:217-241`). Больше потребителей поля нет ни в `dmg-core`, ни в `dmg-ui`, ни в u7-school (поиск `\.layout\b`). Форма — необязательный `layout`: нет поля — нет мест фреймворка и нет `FileChecker` (Б-7). Название red-теста плана «Проект без `layout`» этому соответствует.
2. **«Импорт пакета домена слоями не проверяется» — уже так.** Цель вне `project` или под `node_modules` пропускается (`layer-checker.ts:65`, `source-scan.ts:75-80`), неразрешённый спецификатор отбрасывается (`source-scan.ts:61-65`), тест на форме с `layout` есть (`layer-checker.test.ts:809`). Кода не нужно, только тест на форме без `layout` (R32).
3. **У нарушения нет места.** У `Violation` есть только `rule` и `message` (`src/arch/violation.ts:46-56`). Файл импортёра знает только `LayerChecker`, и только внутри текста (`layer-checker.ts:212-214`).
4. **Реестр долга.** Разбор записей (`DebtRegistry`) приватный (`src/arch/debt-checker.ts:42-168`). Заголовок разбирается только как `(?:[A-Z]-)?DEBT-\d+` (`:14`): префикс вида `DEBT-UI` не читается, и записи молча пропадают. Реестр `dmg-ui` написан в другом формате (Место, Суть, без Признака) и `DebtChecker` не сверяется (`dmg-ui/debt.md:17`). Поэтому сопоставлению нужны только поля Место и Правило, а `idPrefix` сверяется с формой (Б-3, Б-4).
5. **«Правило явно разрешает отступление» и общие ID.** Слои и доступы одного поставщика могут делить ID (`provider-rule-checker.ts:57-60`, `:125-128`). Запись реестра ссылается на ID, поэтому разрешение — свойство ID: если ID с отступлением делят доступ с `debt` и слой или доступ без него, это отказ (Б-2).
6. **ARC-16 в `single` молчит.** При пустом списке единиц `UnitChecker.check()` возвращает `[]`, а `graphEntry` даже не читается (`src/arch/unit-checker.ts:45`). Старое поведение закрепляют `unit-checker.test.ts:548-563`. Литералы `ArchApp` в `single`, у которых `graphEntry` указывает на несуществующий файл: `arch-checker.test.ts:44`, `arch-report.test.ts:60`, `:102`, `src/gen/e2e.test.ts:126`. После правки они получат исключение. Замыкание `ExampleArch` и `ScreenArch` в `single` чистое: проверено прогоном обхода по `LayerMap` — 29 и 35 файлов, нарушений нет.
7. **Фикстура `Monorepo`.** Лежит в `src/arch/monorepo.fixture.ts:26`. JSDoc класса нет — только шапка `//`. `vendor()` пишет `package.json` без `exports` (`:54-69`), а ФР-9 spec хочет «заглушку `dmg-ui` с `exports`» (Б-10). Прецедент экспорта фикстуры из `dmg-core/testing` уже есть: `src/testing/index.ts:3-10` — `../app/app.fixture`.
8. **Критерий 1 spec: «отступление на образце `screen`».** Ссылка `screen-code` на себя своего ID не имеет (`src/testing/example/screen/screen-provider.ts:86`): нарушение идёт под `SCR-03`, ID слоя. Нужен свой ID доступа с отступлением — `SCR-04` (Б-11).
9. **Каталог по шаблону без модуля (Т-3).** Такой проверки нет. Место ей — `LayerMap.issues` (`layer-map.ts:33`, `:52`, `:189-213`). Новая проверка меняет вывод `layer-checker.test.ts:1194`: там каталог `pages/beta` — это и есть такой каталог.
10. **D-106…D-109 называют трек** (`docs/decisions.md:40`, `:54`, `:68`, `:82`). Старые записи тоже: D-36 (`:149`), D-48 (`:201`) и записи от D-49 до D-80 (`:210`–`:380`). Они вне границ среза — см. «Вне границ».
11. **`docs:covers --strict` красный на базе:** `concepts/layers.md`, `concepts/manifests.md`, `reference/graph.md`, `reference/testing.md` отстали ещё после фазы 1 (коммит `41f0623`). 2b обязан их закрыть, иначе гейт фазы не пройдёт.
12. **Документы уже расходятся с кодом фазы 1.** `guides/graph-extension.md:52` описывает `dependsOn` у `LayerAccess` — его нет с D-110; `:62` — слой `screen` «ось раннеров, видит сборку». `rules.md:54` (ARC-13) не говорит про ID доступа и отказы D-110. Всё это — 2b.
13. **«В `single` проверки единиц молчат»** — после Р-3д это верно только частично: `guides/project.md:15`, `guides/extract-module.md:21`, `concepts/layers.md:55`, `reference/layers.md:30`, `rules.md:57`.

## Границы

**Трогаем** (всё в `dmg-core`):
- 2a, типы: `src/graph/source-layer.types.ts` (`LayerAccess.debt`), `src/arch/layer-checker.types.ts` (`layout?`), `src/arch/violation.ts` (`file?`), новый `src/arch/deviation-registry.types.ts` (`ArchDebt`, `DebtPlaces`, `DeviationInput`), `src/arch/index.ts` (экспорт `ArchDebt`).
- 2a, код: новый `src/arch/debt-registry.ts` (вынос `DebtRegistry`), `src/arch/debt-checker.ts` (импорт вместо приватного класса), новый `src/arch/deviation-registry.ts`, `arch-checker.ts`, `layer-map.ts`, `layer-checker.ts`, `unit-checker.ts`, `provider-rule-checker.ts`, `monorepo.fixture.ts`, `monorepo.fixture.types.ts`, `src/testing/index.ts`; образец — `src/testing/example/screen/screen-provider.ts`.
- 2a, тесты: новые `src/arch/deviation-registry.test.ts`, `src/arch/monorepo.fixture.test.ts`; `arch-checker.test.ts`, `arch-report.test.ts`, `layer-checker.test.ts`, `provider-rule-checker.test.ts`, `unit-checker.test.ts`, `src/gen/e2e.test.ts` (только фикстура `graphEntry`); `scripts/consumer-e2e.sh` (шаг smoke).
- 2b: документы по таблице «Документы».

**Не трогаем:**
- `file-checker.ts`, `def-checker.ts`, `app-def-checker.ts`, `unit-map.ts`, `source-scan.ts`: код прежний — `FileChecker` просто не запускается.
- `debt-checker.test.ts`: поведение `DebtChecker` прежнее, вынос класса тестов не меняет.
- `src/gen/**` и `src/cli/scaffold/**` (кроме фикстуры `src/gen/e2e.test.ts`): шаблон `scripts/arch-check.ts` каркаса прежний.
- `debt.md` пакета, `version` в `package.json`, `dmg-ui`, u7-school.

**Запрет:** в `src`, `docs`, `skills`, `agents`, `llms.txt`, `README.md` не появляются новые упоминания `dmg-ui` и `frontend`; документы не ссылаются на трек, фазы и `conductor/`.

**Долг:** срез не гасит записей `debt.md` и не добавляет новых; временных мостов нет.

**Вне границ** (кандидаты, не трогать): старые записи `decisions.md` с упоминанием трека (расхождение 10); в u7-school `domain/src/shared` станет нарушением ARC-13 при переходе на `0.8.0` (треки 3–4; с D-106 согласуется — его место `kernel`).

## Решения брифа

- **Б-1. Место у нарушения.** `Violation` получает необязательное `readonly file?: string` — абсолютный путь файла. Конструктор: `new Violation(rule, message, file?)`; `format()` прежний. Поле ставит `LayerChecker` у каждого нарушения импорта: «вне слоёв», «нет доступа», «мимо входа», TST-07, `others` (`layer-checker.ts:71`, `:95`, `:155`, `:164`, `:189`, `:202`). Отвергнуто: место у всех нарушений, включая ARC-14/15, — снимается только слой поставщика; место «файл + импорт» по Признаку — см. Б-3.
- **Б-2. Явное разрешение — `LayerAccess.debt?: true`** (`dmg-core/graph`): «нарушение доступа снимается записью долга (ARC-12)».
  - Отказы сборки проверок (ARC-13) в `ProviderRuleChecker.verified`, как и сверка ID доступа (D-110):
    - `debt` без своего `rule`;
    - ID с `debt` делят доступ с `debt` и слой или доступ без `debt`. Учёт — в `ProviderIds`, порядок обхода прежний: правила, слой, его доступы.
  - `ProviderRuleChecker` отдаёт `readonly debtIds: ReadonlySet<string>`. У слоёв фреймворка `debt` нет, поэтому ARC-02/04/06/07/08 и TST-07 не снимаются никогда.
  - `debt` у `seenBy` допустим.
  - Отвергнуто: флаг у `SourceLayer` — тогда снималось бы и «нет доступа» (другой канал, реализация), а spec запрещает другой канал; метод порта `GraphProvider.deviations?()` со списком ID — второй список рядом со слоями; флаг у нарушения без согласования ID — один ID был бы и снимаемым, и нет, а запись реестра называет ID.
- **Б-3. Запись отступления** — запись реестра долга кода с полем `**Правило:**` — ID в бэктиках, один или несколько.
  - Сопоставление читает только Место (glob'ы от `ArchDebt.root`) и Правило.
  - Признак, Корень, Причина, Погашает или Триггер сверяет `DebtChecker`, как прежде, если проект его запускает.
  - Запись без поля Правило — обычный долг кода, сопоставление её не видит.
  - Отвергнуто: Признак сверяется со спецификатором импорта — формат стал бы зависеть от поля `DebtChecker`, а реестр без Признака (как у `dmg-ui`) не подошёл бы; новое поле «Импорт».
- **Б-4. Вход реестра — `ArchApp.debt?: ArchDebt`.**
  - Тип: `ArchDebt = { readonly root: string; readonly code: string; readonly idPrefix: string }`:
    - `root` — абсолютный корень путей Места (корень репо);
    - `code` — путь реестра от `root`, как `DebtRegistryPaths.code`;
    - `idPrefix` — как у `DebtCheckerOptions`.
  - `ArchApp = GraphApp & LayerPlaces & UnitPlaces & DebtPlaces`, где `DebtPlaces = { readonly debt?: ArchDebt }`, в `deviation-registry.types.ts` (CODE-01). Экспорт `ArchDebt` — из `dmg-core/arch`.
  - Реестр читается в конструкторе `ArchChecker`. Отказы — исключения, как отказы мест `LayerMap`:
    - `ArchApp.debt — нет реестра: <абс. путь>`;
    - `ArchApp.debt.idPrefix — DEBT или <X>-DEBT: <значение>`;
    - `ArchApp.debt.root — ArchApp.project вне корня: <project>`.
  - Отвергнуто: абсолютный путь реестра без `root` — в учебном проекте поставщика `project` не корень репо, а Место пишется от корня репо; `root` по умолчанию `project` — тихое несовпадение путей; запуск `DebtChecker` внутри `ArchChecker` — см. «Вопросы оркестратору», В-1.
- **Б-5. Сопоставление — `DeviationRegistry`** (`src/arch/deviation-registry.ts`).
  - API: `static read(debt: ArchDebt, project: string): DeviationRegistry` — реестр и `.ts`-файлы проекта (`SourceScan.projectFiles`) с диска; `constructor(input: DeviationInput)` — чистый, `DeviationInput = { md; idPrefix; root; files }`, `files` — абсолютные пути файлов проекта; `apply(violations: readonly Violation[], debtIds: ReadonlySet<string>): Violation[]`.
  - Порядок по записи:
    1. Glob Места не находит ни одного файла проекта (пути — от `root`) — glob не этого приложения. Если таких glob'ов нет вовсе, запись не сверяется: несколько `ArchApp` с одним реестром.
    2. Правило без ID — `ARC-12: <ID>: поле Правило без ID`.
    3. ID из Правила вне `debtIds` — `ARC-12: <ID>: правило <R> отступления не допускает — нарушение остаётся`, по строке на ID.
    4. Снимается нарушение, у которого `rule` из Правила ∩ `debtIds` и `file` (от `root`) совпал с glob Места этого приложения.
    5. Glob Места этого приложения, на котором ничего не снято, — `ARC-12: <ID>: отступление <R[, R]> не нашло нарушения (\`<glob>\`) — сними glob или закрой запись`.
  - Отвергнуто: молча пропускать правило без разрешения — нарушение осталось бы без объяснения.
- **Б-6. Вынос `DebtRegistry`** в `src/arch/debt-registry.ts` (экспорт внутри пакета, не из `dmg-core/arch`); `DebtChecker` его импортирует. Поведение прежнее.
- **Б-7. Проект без каталогов фреймворка — `LayerPlaces.layout?: FrameworkDirs`.**
  - Нет `layout`: `LayerMap.locate` не добавляет `kernel`, корень и модули домена, `backend`, `backend-app`, `assembly`, а также не делает отказ имени модуля `app` (`layer-map.ts:218`) — каталога `backend/app` нет; `ArchChecker` не создаёт `FileChecker` (`check()` и `todos()` без него).
  - Раннеры, слои поставщиков (в том числе `perModule: true` по модулям `AppDef`), единицы, `AppDef`, Def и правила поставщиков проверяются как прежде. Доступ слоя поставщика к `domain` или `kernel` без мест — не ошибка: слои фреймворка объявлены, у них просто нет каталогов.
  - Отвергнуто: флаг `ArchApp.domain: 'package'` (план п. 5) — два поля об одном; необязательный каждый каталог `layout` — частичные формы без сценария; дискриминант `layout: { kind: 'package' }`.
- **Б-8. ARC-16 в `single`.** `UnitChecker.check()` без единиц делает только `closure(this.graphEntry())`. Отказы `graphEntry` (вне `project`, нет файла) действуют в обеих формах. ARC-14, ARC-15 и ARC-16 (а) в `single` молчат. Текст нарушения прежний. JSDoc `UnitChecker` и `ArchApp` (`arch-checker.ts:16-21`, `:39-44`) — «проверяется в обеих формах». Отвергнуто: отдельный класс замыкания — тесты переехали бы без изменения поведения (TST-08).
- **Б-9. Каталог по шаблону без модуля — ARC-13 в `LayerMap.issues`** (после «без каталога» и «ключ без слоя»).
  - Шаблоны — `layout.domain`, `layout.backend` и каталоги слоёв поставщика по модулям.
  - Корень шаблона — путь до сегмента с `{m}`, как `rootOf`. Кандидат — подкаталог корня, имя которого подходит под сегмент (`{m}` → `(.+)`); скрытые и `node_modules` не берутся.
  - Нарушение — если имя не модуль слоя и внутри кандидата (или в нём самом) нет каталога ни одного слоя: так `backend/app` (общее реализаций) и каталог слоя не по модулям в общем корне — не нарушение.
  - Одна строка на каталог. Порядок: шаблоны домена, `backend`, затем слоёв поставщиков по объявлению, внутри шаблона — по имени. Тексты:
    - `ARC-13: каталог <путь от project> по шаблону слоя <слой> — <имя> не модуль слоя`;
    - при общем корне: `ARC-13: каталог <путь> по шаблону слоёв <a>, <b> — <имя> не модуль этих слоёв`.
  - Отвергнуто: свой ID для слоёв фреймворка (ARC-06 «1:1 с модулем») — Т-3; исключение `app` по имени — каталог `backend/app` и так слой.
- **Б-10. `Monorepo` во входе `dmg-core/testing`.** `src/testing/index.ts` реэкспортирует `Monorepo` и типы `FixtureManifest`, `FixtureSection` из `../arch/monorepo.fixture*` — по прецеденту `app.fixture`. Файл остаётся на месте. Шапка `//` становится JSDoc класса — до 6 строк, `@see src/arch/unit-checker.test.ts`, ловушка кэша резолвера Bun остаётся. `vendor(name, files?, exports?: Readonly<Record<string, string>>)` — `exports` пишется в `package.json` внешнего пакета. Отвергнуто: перенос в `src/testing/` — перемещение без смены поведения; отдельный вход `dmg-core/testing/monorepo`.
- **Б-11. Образец `screen`.** Ссылка `screen-code` на себя — `{ layer: 'screen-code', entries: ['public'], rule: 'SCR-04', debt: true }`. Импорт чужого экрана мимо `public.ts` — `SCR-04` с разрешённым отступлением; остальное в `screen-code` — по-прежнему `SCR-03`. JSDoc `layers()` — `D-111`. Пути и ключи `ScreenArch` прежние.
- **Б-12. Решения (2b).** `D-111` — текст ниже. Пометки «*Уточнено D-111:* …» в конце D-84, D-107, D-108. В D-106…D-109 из *Почему* убирается «Трек `dmg-core-axes` u7-school, » — остаётся «Нурболат, 2026-11-24.».
- **Б-13. Документы — 2b**, по таблице «Документы»; в 2a — только JSDoc (CODE-04). Код 2a ссылается на `D-111` до того, как 2b его запишет: `D-NN` в `src` не проверяется (`scripts/docs-check.ts` сверяет ссылки документов и `@see`).

## Шаги

### 2a — код и тесты (коммит 1)

1. **`dmg-test-designer`** (Opus, high) — тесты R19–R40, переписка по «Судьбе тестов», шаг R41 в `scripts/consumer-e2e.sh`. Прогон `bun test src/arch src/testing/example src/gen` должен быть красным. Ожидаемые причины:
   - нет модулей `deviation-registry`;
   - `debt`, `layout?` и `exports` у `vendor` ничего не меняют;
   - `single` не читает `graphEntry`;
   - проверки каталогов без модуля нет;
   - `SCR-03` вместо `SCR-04`.

   `tsc` красный на литералах без `layout` и с `debt` — это ожидаемо.

   - **`src/arch/deviation-registry.test.ts`** (чистый вход `DeviationInput`, нарушения — `new Violation(id, msg, file)`).
     - `describe('DeviationRegistry: сопоставление нарушений с записями (ARC-12)')`:
       - R19 `нарушение с ID записи в файле вне Места остаётся`
       - R20 `нарушение другого ID в файле Места остаётся`
       - R21 `glob Места без снятого нарушения — ARC-12 «не нашло нарушения», другой glob записи снимает`
       - R22 `запись без поля Правило — не отступление: не снимает и не сверяется`
       - R23 `поле Правило без ID — ARC-12`
       - R24 `Место не находит файлов проекта — запись другого приложения: не сверяется`
     - `describe('DeviationRegistry: отказ конфигурации')` — через `read`, во временном каталоге:
       - R25 `реестра нет — отказ`
       - R26 `idPrefix не DEBT и не <X>-DEBT — отказ`
       - R27 `ArchApp.project вне debt.root — отказ`
   - **`src/arch/provider-rule-checker.test.ts`**, `describe('ProviderRuleChecker: отступление доступа (ARC-13)')`:
     - R28 `debt у доступа без своего rule — отказ`
     - R29 `ID с debt делят доступ с debt и слой или доступ без него — отказ`
   - **`src/arch/arch-checker.test.ts`** (временный проект, `ArchChecker.of`).
     - `describe('ArchChecker: отступление через долг')`:
       - R30 `образец screen: чужой экран мимо public.ts с записью Правило SCR-04 — без нарушений` (без `layout`; `screen/`, `screen-code/{tasks,card}`, `card` — локальный `ScreenDef`, как в R6 фазы 1; реестр `debt.md` во временном корне)
       - R31 `запись на ARC-06 не подавляет: ARC-06 остаётся, ARC-12 «отступления не допускает»` (с `layout`; модули без Def-операций, `bareModule`-образ, файлы `<m>.module.ts` в домене и `backend`; `backend/a/x.ts` → `../b/b.module`)
     - `describe('ArchChecker: проект без layout')`:
       - R32 `домен пакетом: экран над пакетом домена — без нарушений, файлы модулей не проверяются` (`ExampleAppDef`, `ScreenProvider`, раннер `runners/cli`, пакет `node_modules/@acme/domain` импортирован из `screen/` и раннера; `check()` пуст — ни одной ARC-06 «нет файла модуля»)
       - R33 `домен пакетом: слои поставщика проверяются — описание → исполнение SCR-02`
   - **`src/arch/unit-checker.test.ts`**, `describe` переименован в `'UnitChecker: single — единиц нет, ARC-14, ARC-15 и ARC-16 (а) молчат'`:
     - R34 (переписан `:548`) `single: вход графа доходит до реализации — ARC-16, ARC-14, ARC-15 и ARC-16 (а) молчат`
     - R35 (переписан `:560`) `single без package.json: нет файла входа графа — отказ`
     - R36 `single: вход графа доходит до слоя поставщика на оси реализаций — ARC-16` (`LayerProvider` со слоем `axis: 'implementation'`)
   - **`src/arch/layer-checker.test.ts`**, `describe('LayerMap: каталог по шаблону без модуля (ARC-13)')`:
     - R37 `каталог по шаблону слоя фреймворка без модуля — ARC-13; backend/app — не нарушение` (`cleanTree` + `domain/ghost/x.ts`, `backend/ghost/x.ts`, `backend/app/x.ts`)
     - R38 `каталог, где лежит каталог другого слоя, — не нарушение; лишний каталог общего корня — одна строка` (`front/{m}/logic` — модули `a`, `b`; `front/{m}/chat` — модуль `a`; `front/kit` — слой не по модулям; `front/ghost/x.ts`)
     - R39 `скрытый каталог и node_modules на месте {m} — не нарушение`
   - **`src/arch/monorepo.fixture.test.ts`** (новый):
     - R40 `vendor с exports: подпуть из exports разрешается, мимо — нет` (`Bun.resolveSync` из `proj` после `install()`)
   - **`scripts/consumer-e2e.sh`**, smoke:
     - R41 `import { Monorepo } from 'dmg-core/testing'` — `typeof Monorepo === 'function'`, иначе выход 1 с сообщением `consumer: dmg-core/testing не отдаёт Monorepo`
   - **Ожидаемые тексты** (окончательную форму фиксирует тест, автор подстраивается):
     - R21: `ARC-12: DEBT-1: отступление SCR-04 не нашло нарушения (\`<glob>\`) — сними glob или закрой запись`;
     - R23: `ARC-12: DEBT-1: поле Правило без ID`;
     - R31: `ARC-06: backend/a/x.ts (backend) импортирует backend b: ../b/b.module` и `ARC-12: DEBT-1: правило ARC-06 отступления не допускает — нарушение остаётся`;
     - R25–R27 — тексты Б-4;
     - R28: `ARC-13: доступ sees <слой> слоя <имя> поставщика <p> — debt без своего rule`;
     - R29: `ARC-13: <доступ или слой> — ID <id> делят доступ с debt и слой или доступ без него`;
     - R33: `SCR-02: screen/<файл> (screen) импортирует screen-code tasks: <spec>`;
     - R34, R36: `ARC-16: вход графа <путь> доходит до реализации: <файл> импортирует <слой[ модуль]>: <spec>`;
     - R35: `ArchApp.graphEntry — нет файла: <путь>`;
     - R37–R38 — тексты Б-9.
2. **Автор пакета** (`general-purpose`, Opus, high), по порядку:
   1. Типы: `LayerAccess.debt` (`source-layer.types.ts`, JSDoc поля — одна строка), `layout?` (`layer-checker.types.ts:15`), `Violation.file`, `deviation-registry.types.ts`, экспорт `ArchDebt`.
   2. Вынос `DebtRegistry` (Б-6); `bun test src/arch/debt-checker.test.ts` — зелёный без правок.
   3. `ProviderRuleChecker`: отказы Б-2, `debtIds`.
   4. `LayerChecker`: `file` у нарушений (Б-1).
   5. `LayerMap`: форма без `layout` (Б-7), каталоги без модуля (Б-9).
   6. `UnitChecker`: замыкание в `single` (Б-8).
   7. `DeviationRegistry` (Б-5); подключение в `ArchChecker`: чтение в конструкторе, `apply` над всеми нарушениями `check()`, строки ARC-12 — в конец; JSDoc порядка `check()`.
   8. `ScreenProvider` (Б-11).
   9. `Monorepo` (Б-10), реэкспорт из `src/testing/index.ts`.
   10. Фикстуры тестов, на которые влияет `graphEntry` в `single` («Судьба тестов»).
   11. `bun run check`, `bun run e2e`. Каждое изменение ожидаемого вывода в чужих тестах из-за Б-9 — строкой в отчёте: файл, тест, причина.

   Генератора для этих файлов нет — правка по образцу; комментарии — CODE-04, `D-111` — в шапке юнита.
3. Коммит 2a — оркестратор после зелёного гейта; SHA — в план.

### 2b — документы (коммит 2)

4. **Автор пакета** (Opus): таблица «Документы», текст `D-111` — ниже. `bun run check` и `bun run docs:covers --strict`. Коммит 2b — оркестратор; в diff 2b нет `src/` и `scripts/`.
5. **`dmg-reviewer`** (Opus) — после 2b, по обоим коммитам. Что сверить:
   - бриф;
   - мандат: нет второго списка исключений, нет тихого пропуска, правила фреймворка не снимаются;
   - нет упоминаний `dmg-ui` и `frontend`;
   - `D-111` совпадает с кодом;
   - документы совпадают с кодом фазы 1 (расхождение 12).

## Было → станет

**Типы `dmg-core/graph`, `dmg-core/arch`**

| Было | Станет |
|---|---|
| `LayerAccess` без флага отступления (`source-layer.types.ts:21-31`) | `debt?: true` — нарушение доступа снимается записью долга; требует своего `rule` (ARC-13) |
| `LayerPlaces.layout: FrameworkDirs` (`layer-checker.types.ts:15`) | `layout?: FrameworkDirs`; нет — проект без каталогов фреймворка |
| `ArchApp = GraphApp & LayerPlaces & UnitPlaces` | `& DebtPlaces`: `debt?: ArchDebt` (`root`, `code`, `idPrefix`) |
| `Violation(rule, message)` | `Violation(rule, message, file?)`; `file` — абсолютный путь у нарушений импорта |
| `dmg-core/testing` без `Monorepo` | `Monorepo`, `FixtureManifest`, `FixtureSection`; `vendor(name, files?, exports?)` |

**Классы `src/arch`**

| Было | Станет |
|---|---|
| `DebtRegistry` приватный в `debt-checker.ts:42-168` | `debt-registry.ts`; `DebtChecker` и `DeviationRegistry` — его пользователи |
| — | `DeviationRegistry`: `read(debt, project)`, `new (input)`, `apply(violations, debtIds)` |
| `ArchChecker`: `FileChecker` всегда (`arch-checker.ts:50`) | только при `layout`; при `debt` — `DeviationRegistry` над `check()`, строки ARC-12 — последними |
| `ProviderRuleChecker.verified` — ID правил, слоёв, доступов | плюс отказы `debt` (Б-2); `debtIds` |
| `LayerMap.locate` — места фреймворка всегда (`layer-map.ts:217-241`) | без `layout` — только раннеры и слои поставщиков |
| `LayerMap.issues` — «без каталога», «ключ без слоя» | плюс «каталог по шаблону без модуля» (Б-9) |
| `UnitChecker.check()` — `[]` без единиц (`unit-checker.ts:45`) | без единиц — замыкание входа графа (ARC-16 б); `graphEntry` проверяется всегда |
| `LayerChecker` — нарушения без места | у нарушений импорта `file` |

**Образец `src/testing/example`**

| Было | Станет |
|---|---|
| `screen-provider.ts:86` — `{ layer: 'screen-code', entries: ['public'] }`, нарушение — `SCR-03` | `{ …, rule: 'SCR-04', debt: true }`; мимо `public.ts` — `SCR-04` |

## Текст D-111

Вставляется в `docs/decisions.md` после D-110, перед `## Доменный API` (`:99`).

```markdown
**D-111. Отступление от правила слоя — записью долга; проект без каталогов фреймворка; вход графа и в `single`; каталог по шаблону без модуля.** Версия `0.8.0`. Уточняет D-84, D-107, D-108.
- **Отступление записью долга.** Правило слоя поставщика разрешает отступление явно: доступ `LayerAccess` с `debt: true` и своим `rule`. Отступление — запись реестра долга кода (D-84) с полями «Правило» (ID доступа) и «Место» (glob'ы файлов-импортёров от корня реестра): нарушение с этим ID в файле из Места снимается. Реестр — вход `arch:check` (`ArchApp.debt`: корень путей Места, путь реестра от него, префикс ID), а не второй список исключений: у нарушения импорта есть место — файл импортёра (`Violation.file`), по нему оно сопоставляется с записью. Запись сверяет приложение, в чьём `project` лежат файлы её Места. Glob Места без снятого нарушения, ID без разрешения в «Правиле» (в том числе ARC-02/04/06/07/08 и TST-07: у слоёв фреймворка `debt` нет) и «Правило» без ID — нарушение ARC-12; неразрешённое нарушение при этом остаётся. Прочие поля записи (Признак, Корень, Причина, Погашает или Триггер) сверяет `DebtChecker`, как прежде; запись без «Правила» — обычный долг кода.
- **Отступление — свойство ID.** `debt` без своего `rule` и ID, который делят доступ с `debt` и слой или доступ без него, — отказ сборки проверок (ARC-13): запись называет ID, и он разрешает отступление везде или нигде.
- **Проект без каталогов фреймворка** — `ArchApp` без `layout`: домен — пакет (вынесенная единица поставщика, сцены тестов поставщика). Мест `kernel`, домена, `backend`, `backend/app` и сборки нет; проверка файлов модулей (`FileChecker`: файл модуля ARC-06, MAN-06, MAN-10, тексты Policy) не запускается; `AppDef`, Def, раннеры, слои и правила поставщиков, единицы проверяются как прежде. Импорт пакета домена слоями не проверяется: пакеты npm слои не проверяют (D-107).
- **Вход графа и в `single`.** Замыкание входа графа по локальным импортам не доходит до реализаций (ARC-16) и без единиц; `graphEntry` проверяется в обеих формах — нет файла или он вне `project`, исключение. ARC-14, ARC-15 и проверка `package.json` единиц платформы приложения (ARC-16) в `single` молчат: единиц нет.
- **Каталог по шаблону без модуля** — нарушение ARC-13: подкаталог на месте `{m}` шаблона слоя по модулям (домен, `backend`, слой поставщика), имя которого не модуль слоя и в котором нет каталога другого слоя (`backend/app` — общее реализаций; каталог слоя не по модулям рядом с шаблоном). Одна строка на каталог.
- **Фикстура мини-монорепо** `Monorepo` — во входе `dmg-core/testing` с типами `FixtureManifest`, `FixtureSection`; внешний пакет фикстуры объявляет `exports`. Тест своей единицы выноса поставщик пишет на ней.
- **Образец** — учебный поставщик `screen`: чужой экран из исполнения `screen-code` — только через `public.ts`, нарушение — `SCR-04` с разрешённым отступлением.
- *Сценарии:* GR-01 — граница модулей поставщика держится машиной и при отступлении: исключение видно в реестре с местом и причиной и уходит вместе с записью; вынесенная единица, у которой домен — пакет, проверяет свои слои сама; тест единицы выноса поставщика стоит на той же фикстуре, что и проверки пакета. GR-02 — граф строится без реализаций в обеих формах проекта.
- *Цена:* проект с отступлениями передаёт реестр в `ArchApp.debt`, запись получает поле «Правило»; поставщик выделяет разрешающее правило отдельным ID доступа; в `single` нужен существующий файл входа графа внутри `project`; каталоги прежней раскладки на месте `{m}` (`<домен>/shared`) переносятся в `kernel` или удаляются.
- *Отвергнуто:* список исключений в `ArchApp` или у поставщика — второй список рядом с реестром долга. Отступление по признаку в тексте файла (как долг кода) — импорт сверялся бы с регуляркой, а не с нарушением, и запись не узнала бы, что нарушения больше нет. Флаг отступления у слоя — снималось бы и «нет доступа» (реализация, чужая сторона). Флаг «домен пакетом» рядом с `layout` — два поля об одном. Замыкание входа графа только тестом единицы выноса — граф без реализаций держался бы лишь в `monorepo`. Своя фикстура мини-монорепо у поставщика — вторая копия установки Bun с её ловушками кэша.

*Что сломано.* (1) `ArchApp.layout` (`LayerPlaces`, `dmg-core/arch`) необязателен: код, читающий его из `ArchApp`, получает `FrameworkDirs | undefined`. (2) `single`: новое нарушение ARC-16 — вход графа доходит до реализации (`backend`, `backend-app`, слой поставщика на оси реализаций); `graphEntry` вне `project` или без файла — исключение и без единиц (раньше в `single` не читался): сцена, которая задаёт свой `project` и наследует чужой `graphEntry`, получает исключение. (3) Новое нарушение ARC-13 — каталог на месте `{m}` без модуля, у слоёв фреймворка тоже (`backend/<лишний>`, `<домен>/shared`). (4) Новые отказы сборки проверок ARC-13: `debt` без `rule`; ID с `debt` у слоя или доступа без `debt`. (5) Учебный поставщик `screen`: импорт чужого экрана мимо `public.ts` — `SCR-04` вместо `SCR-03`. (6) С `ArchApp.debt` — новые нарушения ARC-12 в `arch:check` и исключения конфигурации: нет реестра, `idPrefix` не `DEBT` и не `<X>-DEBT`, `project` вне `root`. (7) Новые поля: `Violation.file`, `LayerAccess.debt`, `ArchApp.debt`; `Monorepo.vendor` — третий параметр `exports`.

*Почему:* поставщику со своими модулями нужно отступление «когда очень нужно» без списка исключений в проверке, проверка проекта, у которого домен — пакет (вынесенная единица, сцены правил поставщика), и граф без реализаций, верный в обеих формах проекта; фикстура мини-монорепо была внутренней — тест единицы выноса поставщику пришлось бы писать на её копии. Нурболат, 2026-11-24.
```

Пометки (в конец записи):
- D-84: «*Уточнено D-111:* реестр долга кода — вход `arch:check` для отступлений от правил слоёв поставщика (`ArchApp.debt`, поле «Правило»).»
- D-107: «*Уточнено D-111:* `layout` необязателен — проект без каталогов фреймворка; каталог по шаблону `{m}` без модуля — ARC-13; доступ с `debt` снимается записью долга.»
- D-108: «*Уточнено D-111:* замыкание входа графа (ARC-16) — и в `single`.»

Сценарии GR-01 и GR-02 — реестр `docs/concepts/layers.md:70-71`.

## Сохраняемое поведение

- Тексты нарушений и отказов фаз 1 и 0.7.0 прежние: ARC-02/04/06/07/08, TST-07, «вне слоёв», ARC-13 (все прежние), ARC-14/15/16. Единственная смена ID — `SCR-04` вместо `SCR-03` на импорте чужого экрана мимо `public.ts` (Б-11).
- `DebtChecker`: форматы, тексты, порядок — без изменений, `debt-checker.test.ts` не меняется.
- `ArchApp` с `layout` — прежние места, `FileChecker` и отказы, плюс ARC-13 Б-9. `monorepo` — прежний порядок `UnitChecker`.
- `ArchChecker.of(ExampleArch)` и `ArchChecker.of(ScreenArch)` пусты (`screen.test.ts:160`, smoke `consumer-e2e.sh`). Замыкание в `single` проверено на обоих.
- Тесты, закрепляющие состав:
  - `layer-checker.test.ts:179-201` (`FRAMEWORK_LAYERS`) — `debt` у слоёв фреймворка не появляется, тест не меняется;
  - `screen.test.ts:137-139`, `:143-156` (виды, поставщики) — без изменений;
  - список файлов tarball в `consumer-e2e.sh:41-49` — `monorepo.fixture.ts` в поставке (это не `.test.ts`), проверка «лишнего» (`:51-57`) его не ловит;
  - `src/testing/example/example-entry.test.ts` — вход `dmg-core/testing/example` не меняется;
  - `ArchRule` (`violation.ts:1-29`) не меняется — ARC-12 уже в нём.
- Вне границ: сцены `dmg-ui` (`{ ...ExampleArch, providers }`, `packages/core/testing/ui-arch.ts`, `packages/tg-bot/testing/telegram-graph-scene.ts:75-82`) сохраняют `project` и `graphEntry` учебного приложения — замыкание чистое, сцены не ломаются; `packages/core/src/graph/ui-graph-provider.test.ts:689-702` — только граф.

## Судьба тестов (TST-08)

| Файл / тест | Судьба | Почему |
|---|---|---|
| `unit-checker.test.ts:548` «ARC-14…16: те же нарушения в проекте без workspaces» | переписать → R34 | отменено «ARC-16 в `single` молчит»; остаётся «ARC-14, ARC-15, ARC-16 (а) молчат», ожидается строка ARC-16 (б) |
| `unit-checker.test.ts:560` «ARC-14…16: проект без package.json, вход графа не проверяется» | переписать → R35 | отменено «вход графа не проверяется»; теперь отказ без файла |
| `unit-checker.test.ts:566-582` (отказы `graphEntry`, `monorepo`) | оставить | R35 — та же проверка без единиц, не дубль формы |
| `layer-checker.test.ts:1194` «perModule списком: модуль AppDef не из списка…» | переписать ожидание | `pages/beta` — каталог по шаблону без модуля: плюс строка ARC-13 первой; смысл прежний |
| `layer-checker.test.ts:1317` «образец screen: исполнение видит описание…» | переписать ожидание | первая строка — `SCR-04` вместо `SCR-03` (Б-11); заодно держит «без записи — нарушение» критерия 3 spec |
| `arch-checker.test.ts:29-45` фикстура `nowhere` | переписать фикстуру | `graphEntry` в `single` читается — пустой файл `broken.graph.ts` во временном каталоге; ожидания тестов прежние |
| `arch-report.test.ts:60`, `:102` (`draft`, `broken`) | переписать фикстуру | то же; ожидания прежние |
| `src/gen/e2e.test.ts:126` `probeApp` | переписать фикстуру | файл `genprobe.graph.ts` пишется в `beforeAll`; ожидания прежние |
| прочие тесты с изменившимся выводом из-за Б-9 | переписать ожидание | автор перечисляет в отчёте; удалять каталог из фикстуры — только если он случайный, а не предмет теста |
| `debt-checker.test.ts` — все | оставить | вынос `DebtRegistry` поведение не меняет |
| `provider-rule-checker.test.ts`, `layer-checker.test.ts` — остальные | оставить | поведение сохраняется |
| `screen.test.ts` — все | оставить | `ScreenArch` чист, `debt` не задан |

Удалений нет. Новых тестов в `bun test` — 20 (R19–R33, R36–R40); R34 и R35 переписаны; R41 — шаг `e2e`. Ожидаемый итог — 2235 pass, 0 fail.

## Внешние зависимости

- Чужих модулей и Def нет — всё внутри `dmg-core`. Новых зависимостей npm нет.
- Потребители (вне границ, сведения для их брифов):
  - `dmg-ui` 3a — SHA фазы 2;
  - фаза 4 — сцены без `layout` со своим `project` требуют `graphEntry` внутри `project` (Б-8); мини-проект слоёв фронта с `debt` у доступа к чужому модулю того же канала и реестром во временном каталоге (`idPrefix` — `DEBT` или `<X>-DEBT`, Б-4);
  - фаза 6 — `Monorepo` из `dmg-core/testing`, заглушка `dmg-ui` — `vendor('dmg-ui', files, exports)`;
  - фаза 8 — тест отступления на копии учебного проекта.
- u7-school на `0.6.4` не затрагивается. При переходе (треки 3–4): `domain/src/shared` — ARC-13 (Б-9); `DomainArch` в `single`/`monorepo` — `graphEntry` должен существовать.

## Вопросы оркестратору

- **В-1. Сверяет ли `arch:check` весь реестр долга или только отступления.**
  - A (рекомендую): `ArchApp.debt` — только отступления от правил слоёв поставщика (Б-4, Б-5); `DebtChecker` остаётся отдельной проверкой проекта, как сейчас (u7-school `scripts/arch-check.ts:114-123`). Плюсы: минимальный API; вход `DebtChecker` другой (glob'ы кода, реестры тестов и продукта, один на репо, а не на приложение); проводка проектов не меняется.
  - B: `ArchApp.debt` принимает `DebtLayout` и `DebtCheckerOptions`, `ArchChecker` запускает `DebtChecker` сам. Плюс: один вход. Минусы: при нескольких `ArchApp` с одним реестром строки дублируются; `ArchApp` разрастается; потребители переписывают проводку.

  Переиграть дёшево до тега `0.8.0`: одно поле и подключение.

## Правила (ID rules.md)

ARC-12 (основное: отступление), ARC-13 (отказы `debt`, каталог без модуля), ARC-16 (`single`), ARC-14 и ARC-15 (молчат в `single`), ARC-02/04/06/07/08 и TST-07 (не снимаются), CODE-01 (`*.types.ts`), CODE-04, TST-08, TST-09, D-59 (`covers:`, `verified:`), D-84, D-107, D-108, D-110.

## Документы

`bun run docs:impact` по путям 2a: `concepts/layers.md`, `concepts/manifests.md`, `guides/extract-module.md`, `guides/graph-extension.md`, `reference/graph.md`, `reference/testing.md`. Документ с `covers:`, который 2b правит, перестаёт отставать; остальные получают `verified: <SHA 2a>`.

| Документ | 2b |
|---|---|
| `docs/decisions.md` | `D-111` после D-110; пометки «Уточнено D-111» у D-84, D-107, D-108; D-106…D-109 — *Почему* без трека (`:40`, `:54`, `:68`, `:82`) |
| `docs/reference/rules.md` | ARC-12: отступление — поле «Правило», `ArchApp.debt`, что нарушение; проверка — ещё `arch:check`. ARC-13: ID доступа сверяется, отказы D-110 (`others`, `entry`, имя модуля) и D-111 (`debt`), каталог на месте `{m}` без модуля. ARC-16: «В `single` — только замыкание входа графа (D-111)» |
| `docs/guides/graph-extension.md` | `covers` + `src/testing/example/screen-code/**`. Шаг 5: `perModule` списком, `entry`, `others` вместо `dependsOn` (`:52`), ID доступа, `debt` и запись долга. Шаг 6: `ArchApp` без `layout` (проект без домена), `debt`. §4 «Образец» (`:62-63`): два слоя — `screen` (платформа, `SCR-02`), `screen-code` (реализации, `SCR-03`, `SCR-04` с отступлением). §5: ARC-12, ARC-16. §6 ловушки: отказы D-110, каталог без модуля, «не нашло нарушения», `graphEntry` в `single` |
| `docs/reference/layers.md` | §2: слой поставщика по своим модулям и вход слоя (D-110); вход графа — ARC-16 в обеих формах (`:30`); проект без `layout`; отступление доступа записью долга; каталог на месте `{m}` без модуля — ARC-13 |
| `docs/concepts/layers.md` | п. 6 (отступление — запись долга, правила фреймворка — нет), п. 7 (`:55`, `single`), п. 8 (`ArchApp.debt`); образец `:58` — `screen-code`; «Почему так»: строки «→ GR-01, GR-02 → D-110» и «→ GR-01, GR-02 → D-111» |
| `docs/reference/testing.md` | `Monorepo` в перечне хелперов `dmg-core/testing` (`:56`): мини-монорепо на изолированной установке Bun, `vendor` с `exports`, ловушка кэша |
| `docs/guides/project.md` | `:15` — в `single` молчат ARC-14, ARC-15 и ARC-16 (а), вход графа проверяется; «Учёт долга» (`:59`) — отступления слоёв поставщика через `ArchApp.debt` |
| `docs/guides/extract-module.md` | `:21` — то же уточнение про `single` |
| `docs/reference/manifests.md` | `:56` — в перечне `ArchChecker`: отступления по реестру долга (ARC-12) |
| `docs/guides/index.md` | `:5` — «расширение графа и проверок — `example/screen/`, `example/screen-code/`» |
| `docs/index.md` | `:56` — `Monorepo` в строке `testing.md` |
| `llms.txt` | `:37` — образец `src/testing/example/screen/` и `screen-code/` |
| `README.md` | `:105` — строка `dmg-core/testing`: `screen-code/`, `Monorepo` |
| `docs/concepts/manifests.md`, `docs/reference/graph.md` | содержание не затронуто (слои — только упоминание порта, `graph.md:15`) — `verified: <SHA 2a>` |
| `skills/dmg-architecture/SKILL.md`, `reference/naming.md` | не затронуто: `ArchApp.layout` из `GenLayout.dirs()` для проекта с доменом — прежнее |

## Критерии приёмки

1. `bun run check` `dmg-core` зелёный после 2a и после 2b; `bun run e2e` — ok (с шагом R41); `bun run docs:covers --strict` — код 0 после 2b.
2. Тесты R19–R40 под этими именами и зелёные; итог — 2235 pass, 0 fail, удалённых 0; переписаны только тесты из «Судьбы тестов» и перечисленные автором по Б-9.
3. `ArchChecker.of(ScreenArch).check()` пуст; у ссылки `screen-code` на себя — `rule: 'SCR-04', debt: true`.
4. `git -C ~/dev/tools/dmg/dmg-core diff 41f0623 -- src docs skills agents llms.txt README.md | rg '^\+.*(dmg-ui|frontend)'` — пусто.
5. `rg -n "Трек \`dmg-core-axes\`" docs/decisions.md` — пусто; `awk '/^\*\*D-111/,/^## /' docs/decisions.md | rg -i 'dmg-ui|frontend|conductor|трек|фаз'` — пусто; в `D-111` есть «Сценарии», «Цена», «Отвергнуто», «Что сломано», «Почему»; у D-84, D-107, D-108 — «Уточнено D-111».
6. `rg -c "В \`single\` не действует" docs/reference/rules.md` — `2` (ARC-14, ARC-15).
7. `rg -n 'Monorepo' src/testing/index.ts` — есть; `rg -n 'screen-code' docs/guides/graph-extension.md docs/guides/index.md llms.txt README.md` — в каждом файле; в `covers` `graph-extension.md` — `src/testing/example/screen-code/**`.
8. Коммитов в `dmg-core` после `41f0623` — два: `git diff --stat <2a>..<2b> -- src scripts` пуст.
9. `version` в `package.json` — `0.7.0`.

## Отчёты

*(дописываются по ходу: тест-дизайнер, автор, ревьюер)*

### Тест-дизайнер (`dmg-test-designer`, Opus, high)

R19–R40 под именами брифа: `deviation-registry.test.ts` (новый, R19–R27), `provider-rule-checker.test.ts` (R28–R29), `arch-checker.test.ts` (R30–R33), `unit-checker.test.ts` (R34–R36, describe переименован), `layer-checker.test.ts` (R37–R39), `monorepo.fixture.test.ts` (новый, R40); R41 — шаг smoke в `scripts/consumer-e2e.sh`. Переписаны ожидания `layer-checker.test.ts:1194`, `:1317`; фикстуры `graphEntry` (`arch-checker`, `arch-report`, `gen/e2e`) — пустые файлы входа, зелёные уже сейчас. Удалений нет. Red: 2212 pass / 15 fail / 2227 тестов / 181 файл (проверено оркестратором); R39 — охранный, зелёный. Ожидаемый итог — 2235 pass.

Неясности → решение тест-дизайнера: `apply` — оставшиеся нарушения в исходном порядке, ARC-12 — после; «Правило» без ID — только «без ID»; «Правило» без разрешённых ID — только «отступления не допускает» (шаг 5 Б-5 не срабатывает при пустом пересечении с `debtIds`); R29 называет второй элемент пары по порядку обхода, два доступа с `debt` на одном ID допустимы; R26 — отказ на `DEBT-UI`; R30 сначала проверяет нарушение без `debt`; в R30/R31 `root ≠ project`; `file` у строк ARC-12 не проверяется.

Доработка R22 (по эскалации автора): хелпер `entry` на явный `undefined` подставлял «Правило: SCR-04» — параметр `rule: string | null`, R22 передаёт `null`; ожидание прежнее.

### Автор пакета (`general-purpose`, Opus, high) — `dmg-core@4ab3899`

По пунктам 1–11 брифа без отступлений по сути. Выбрано самим: порядок отказов `read()` — `idPrefix`, `project` вне `root`, нет реестра; `apply` сверяет glob со всеми исходными нарушениями (две записи на одно нарушение — без лишних «не нашло»); ID в «Правиле» — токены в бэктиках без проверки формы, в тексте «не нашло» — только разрешённые ID; каталог без модуля — «в кандидате или им самим не лежит каталог слоя» (равносильно Б-9); шаблоны группируются по корню. Места фреймворка — `LayerMap.addFramework()` (только при `layout`), каталоги без модуля — `strays()`. Изменения ожиданий из-за Б-9 — нет, кроме `:1194`; `unit-checker.test.ts` — хелпер `dirs(): FrameworkDirs` (тип `layout?`), ожидание прежнее. Кандидаты в дубль кода (не тесты): форма `(?:[A-Z]-)?DEBT` в `deviation-registry.ts` и `debt-registry.ts`; приватные `title(place)` в `layer-checker.ts` и `unit-checker.ts` (было до фазы) — на ревью.

Итог (проверено оркестратором): `check` зелёный — 2235 pass / 0 fail / 181 файл; `e2e` — ok (с R41); `docs:covers --strict` — красный до 2b (`concepts/layers.md`, `concepts/manifests.md`, `reference/graph.md`, `reference/testing.md`); упоминаний `dmg-ui`/`frontend`/трека нет; `version` `0.7.0`.

### Автор пакета, 2b (`general-purpose`, Opus, high) — `dmg-core@eaa30f2`

По таблице «Документы», 15 файлов (`docs/`, `llms.txt`, `README.md`); `src/`, `scripts/` не тронуты. D-111 — под код `4ab3899`: `exports` у `vendor` необязателен; Место — по `.ts`-файлам `project`; ARC-12 последними; «нет доступа» и «вне слоёв» не снимаются (ID слоя без `debt`); без `layout` имя `app` не зарезервировано; порядок отказов конфигурации — как в коде. Пометка D-84 — отдельным абзацем (строка *Почему* D-84 содержит старое упоминание трека с `dmg-ui` — критерий 4). Вне таблицы: «не связан со слоями реализаций» → «…реализаций фреймворка» (`rules.md` ARC-13, `reference/layers.md:33`, шаг 5 `graph-extension.md`) — после D-110 `screen-code` сам на оси реализаций. `verified: 4ab3899` у правленых и сверенных документов.

Итог (проверено оркестратором): `check` — 2235 pass / 0 fail; `docs:covers --strict` — код 0; `e2e` — ok; `git diff --stat 4ab3899..eaa30f2 -- src scripts` пуст.

### Ревьюер (`dmg-reviewer`, Opus) — правки в `dmg-core@4fb9e13`

Без `error`; мандат соблюдён (реестр один — `ArchApp.debt`; тихого пропуска нет; ARC-02/04/06/07/08 и TST-07 не снимаются по построению — префиксы пакета зарезервированы, ID слоя не может быть ID с `debt`; глушения нет); D-111 и документы совпадают с кодом; расхождение 12 фазы 1 закрыто. Внесено в `4fb9e13`: тест R42 «`others: 'none'` с `debt` и записью — нарушение снято» (тест-дизайнер); CODE-04 — `D-NN` в первом предложении (`violation.ts`, `provider-rule-checker.ts`, `debt-registry.ts`); `ArchChecker` — `debtIds` вместе с реестром одним полем (недостижимое условие убрано); ловушка `graph-extension.md` §6 (`debt` — только приложению с поставщиком ID записи, иначе ложная ARC-12); ARC-12 `rules.md` — устаревший glob ловит `DebtChecker`. Вне границ (было до фазы): `DebtChecker` не сверяет `idPrefix` — запись `DEBT-6` в `debt.md` пакета (отступление от «срез не добавляет записей»: находка ревью, знание — в реестр). Оставлено: `monorepo.fixture.test.ts` (TST-09 — публичный API `dmg-core/testing`); дубль `title(place)` в `layer-checker.ts`/`unit-checker.ts` — был до фазы, место — `LayerMap`, отдельным коммитом при случае. Кандидат в машинную проверку: CODE-04 (позиция `D-NN`) — второй раз.

Итог: 2236 pass / 0 fail / 181 файл; `check`, `docs:covers --strict`, `e2e` — зелёные.
