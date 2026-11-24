# План: `dmg-core-axes` — оси и единица выноса в `dmg-core`

Spec — [spec.md](./spec.md). Черновик — `dmg-tech-lead` (Opus) по spec и коду пакета, 2026-11-24.

## Рамка

- **Где работаем.** Код и документы — репо `~/dev/tools/dmg/dmg-core` (база `v0.6.4`, `3c7234b`); пути `src/`, `docs/`, `scripts/` ниже — в пакете. В u7-school меняется только `conductor/`.
- **Гейт фазы** — в пакете: `bun run check`; где указано — ещё `bun run e2e`. Запускает оркестратор, отчёту исполнителя не верит. Гейт u7-school треком не затрагивается.
- **Коммиты.** Пакет — коммиты в его репо после зелёного гейта, по шагам фазы. u7-school — `plan.md` и контрольная точка фазы; SHA коммитов пакета — в сообщении контрольной точки. Push и тег — только в фазе 9, по ответу Нурболата.
- **Одна фаза — одна сессия**; на границе фазы — сброс (Автопилот, п. 5). Бриф фазы — `slices/<фаза>.md`, в начале фазы.
- **TDD:** тест до реализации; тесты затронутых файлов пересматриваются целиком, каждое удаление — строкой «что защищал → где покрыто / почему не нужно» (TST-08).
- **Мандат:** требование не ложится на решение пакета — пересмотреть решение, не обходить. Развилка «пересмотреть или обойти» — один вопрос Fable (Р-13).
- **Роли.** «Автор пакета» и «механик» — `general-purpose` с брифом фазы (перекладка фазы 2 — `migrator`); бриф — `dmg-tech-lead`; red-тесты — `dmg-test-designer`; ревью — `dmg-reviewer`; сверка документов — `documentarian`.

**Базовая линия** (пакет, `3c7234b`, 2026-11-24): `bun test` — 2082 pass, 0 fail, 176 файлов. `check` и `e2e` целиком — первая задача фазы 1.

## Модели и усилие

| Фаза | Бриф | Тесты | Реализация | Ревью |
|---|---|---|---|---|
| 1. Решения и правила | Opus, high | — | Opus, high | Opus |
| 2. Учебное приложение | Sonnet | — | Sonnet, low | Opus, только diff |
| 3. Ключи `gen` | Sonnet | автор | Opus | Opus |
| 4. Каркас и генератор | Opus | автор | Opus | Opus |
| 5. Проверяющий слоёв | Opus, high | Opus, high | Opus, high | Opus, high |
| 6. Единица выноса | Opus, high | Opus, high | Opus, high | Opus, high |
| 7. Документы | — | — | Opus (`extract-module` — high) | Opus |
| 8. Словарь | Sonnet | — | Sonnet | Opus, только diff |
| 9. Релиз и приёмка | — | — | приёмка — Fable; правки — Opus; релиз — Sonnet, low | — |

Sonnet дважды упал на гейте по одной причине — шаг перезапускается на Opus. Отступления от таблицы — строкой в «Пилот ролей» `summary.md`.

## Порядок

Фазы идут подряд. 1 — контракт для остальных. 2 не зависит от API. 3 до 4: переименование ключей отделено от смены значений по умолчанию. 5 после 4: шаблон `arch-check` каркаса опирается на новое дерево. 6 после 5: нужны новый `ArchApp`, ось слоя и каркас `monorepo`. 7 и 8 — после кода: ссылки ведут на новые файлы.

---

## Фаза 1: Решения и каталог правил [checkpoint: b70f18abe]

Только документы: решения — контракт для остальных фаз.

- [x] Task: Базовая линия пакета
    - [x] `bun run check` и `bun run e2e` на `3c7234b`; числа и время — в этот план
    - Итог (2026-11-24, Bun 1.4.4): `check` зелёный — biome 465 файлов, `tsc` чисто, `bun test` 2082 pass / 0 fail / 4168 expect / 176 файлов (8,8 с), `docs:covers` и `docs:jsdoc` чисто; всего 12,7 с. `e2e` зелёный (single `acme`, monorepo `@acme/school`), 8,9 с.
- [x] Task: Бриф фазы (`dmg-tech-lead`) — [slices/phase-1.md](./slices/phase-1.md)
    - [x] Форма типа слоя, нового `ArchApp`, ключей `GenLayout`; метод порта для слоя поставщика (Р-15); необязательный слой `backend/app` (Р-16)
    - [x] Тексты D-106…D-109 с полями «Сценарии» и «Цена», список «что сломано»
- [x] Task: Решения в `docs/decisions.md` (автор пакета) `dmg-core@9d33e90`
    - [x] D-106 (оси, `kernel`, сборка, необязательное общее реализаций `backend/app`), D-107 (слои, проверяющий, слой поставщика), D-108 (единица выноса), D-109 (`GR`, «Сценарии» и «Цена», правило пересмотра)
    - [x] «Заменено» у D-02, D-04 с оговоркой: «платформа приложения» там — пакет `app`; его замыкания исполнения — теперь `backend/app`, сборка — раннеры; «Уточнено» у D-50, D-52, D-53
    - [x] Шапка `decisions.md`: цель пакета, правило «решение пересматривается, если мешает цели», поля «Сценарии» и «Цена»
- [x] Task: Каталог правил `docs/reference/rules.md` (автор пакета) `dmg-core@9d33e90`
    - [x] Строки ARC-14…ARC-16; новые формулировки ARC-02/06/07/08 — целевое состояние, новая лексика
- [x] Task: Серия `GR` в `conductor/architecture/numbering.md` (u7-school)
- [x] Task: Ревью (`dmg-reviewer`): решения против мандата — нет костылей, у каждого усложнения есть сценарий — замечаний error нет, major/minor исправлены, вопросы решены (бриф, «Ревью»)
- [x] Task: Conductor - User Manual Verification 'Фаза 1: Решения и каталог правил' (Protocol in workflow.md)

**Критерии приёмки:**
- `bun run check` пакета зелёный (ID ARC-14…16 есть в `rules.md`);
- у D-106…D-109 есть «Сценарии» (`GR-01`/`GR-02`) и «Цена»;
- серия `GR` — в `numbering.md`;
- код пакета не менялся: `git diff --stat 3c7234b -- src` пуст.

## Фаза 2: Учебное приложение в форме `single` [checkpoint: c927dac8c]

- [x] Task: Бриф (`dmg-tech-lead`): таблица «старый путь → новый» по всем файлам `src/testing/example` — [slices/phase-2.md](./slices/phase-2.md)
    - [x] `shared` → `platform/kernel`; `todo`, `users`, `example.app.ts` → `platform/domain/…`; `app/<m>` → `backend/<m>`; `app/*.ts` → `runners/assembly`; `runner` → `runners/cli`; `screen/`, `example.{arch,graph}.ts`, `index.ts` — на месте
    - [x] Пути в фигурных скобках, которые не ловит `rg` критерия: ARC-11 (`rules.md`, `testing/example/{todo,users}`), override учебного домена в `biome.json`; DOM-11 (`F.*` / `shared` → `kernel`) — бриф фазы 1, вопрос 4 и ревью
    - Сверх плана: `lint-fixtures` (21 файл), исключение ARC-09 в `biome.json`, расширенный `rg` в критериях брифа; `screen → runners/assembly` — передано фазе 5
- [x] Task: Перекладка (`migrator`) `dmg-core@23ba554`
    - [x] `git mv` по таблице; импорты внутри примера и в 30 исходниках вне его; `src/testing/index.ts`; `example.arch.ts` — каталоги в текущем API
    - [x] Ссылки в документах и `llms.txt` (скил, роли, `README.md` правок не требовали — бриф); `covers:`; `@see`; `biome.json` пакета; `lint-fixtures`; заголовок `app-sources.ts`
- [x] Task: Ревью (`dmg-reviewer`): только diff, по чек-листу «путь ↔ таблица» — error/major нет, minor исправлены (бриф, «Отчёты»)
- [x] Task: Conductor - User Manual Verification 'Фаза 2: Учебное приложение в форме single' (Protocol in workflow.md)
    - Итог: `check` — 2082 pass / 0 fail / 176 файлов, `e2e` ok, критерий `rg` пуст; `ExampleArch`, `ScreenArch` чисты

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные;
- `rg 'testing/example/(app|runner|shared|todo|users)/' src docs skills agents llms.txt README.md biome.json` пуст;
- число тестов равно базовой линии; `ExampleArch` и `ScreenArch` чисты.

## Фаза 3: Ключи `gen` [checkpoint: 15b8c0896]

- [x] Task: Бриф фазы (`dmg-tech-lead`, Sonnet) — [slices/phase-3.md](./slices/phase-3.md)
- [x] Task: Red-тесты `src/gen/layout.test.ts` (автор пакета) — 30 тестов, 24 red; коммит вместе с реализацией
    - [x] Ключи `backend`, `assembly`, `kernel`; старые `app` и `compositionRoot` — ошибка с новым именем; `package` требует `backend`, оканчивающийся на `/src`
- [x] Task: Реализация (автор пакета) `dmg-core@06429f5`, `verified:` — `c45ae41`
    - [x] `GenLayout`: каталоги реализации, сборки, `kernel`; `describe`; значения по умолчанию пока прежние (`kernel` — `src/domain/shared`)
    - [x] `ModuleLayout { domain, backend }`; потребители в `src/gen/kinds`, `src/arch`, `scaffold-layout.ts` (`project-files.ts` правок не требовал — бриф)
    - [x] `naming.md` §5; тесты затронутых файлов пересмотрены целиком
- [x] Task: Ревью (`dmg-reviewer`): error/major нет, minor исправлены; два дубля `app-module.test` перенесены к `AppWiring` — `dmg-core@0926295` (бриф, «Удалённые тесты»)
- [x] Task: Conductor - User Manual Verification 'Фаза 3: Ключи gen' (Protocol in workflow.md)
    - Итог: `check` — 2084 pass / 0 fail / 176 файлов, `e2e` ok; `rg "compositionRoot|dir\.app\b" src` — только `RENAMED` и тест на него

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные;
- тесты «`gen.app` → ошибка с подсказкой `gen.backend`» и «`gen.compositionRoot` → `gen.assembly`»;
- `rg "compositionRoot|dir\.app\b" src` находит только текст ошибки.

## Фаза 4: Каркас и генератор по новой раскладке [checkpoint: 7574d50b7]

Большая фаза (`app-sources.ts` — 1037 строк шаблонов): не уложилась в сессию — делится на `single` и `monorepo`.

- [x] Task: Бриф (`dmg-tech-lead`): файлы каркаса обоих профилей по таблице раскладки spec; карта линтера — [slices/phase-4.md](./slices/phase-4.md)
    - Части: 4a `single` (значения по умолчанию, каркас), 4b `monorepo` и карта линтера; ревью — после 4b
- [x] Task: Red-тесты каркаса и линтера (автор пакета) — 4a: 41 red, 4b: 54 red; коммит вместе с реализацией
    - [x] `project-scaffold.test`, `.monorepo.test`: пути, workspaces `platform/*`, `backend/*`, `runners/*`, пакеты `@<scope>/{kernel,domain,assembly,cli}`, `be-<m>`
    - [x] `lint-map.test`: ARC-02 для `kernel` и для домена (пропускает `kernel`)
- [x] Task: Реализация (автор пакета) — 4a `dmg-core@8a85b5d`, 4b `dmg-core@eac4528`, `verified:` — `8d0770c`
    - [x] `GenLayout.defaults`; `scaffold-layout.ts`; `app-sources.ts` (`kernel` с типом субъекта и входом, сборка, раннер CLI); `project-files.ts`
    - [x] Карта линтера со scope для `monorepo`; группа выходов пока остаётся
    - [x] `gen module`: пакет `backend/<m>` (`@<scope>/be-<m>`), зависимость в `package.json` сборки
    - [x] `scripts/consumer-e2e.sh`; `naming.md` §1 (`be`), §5; пути в `guides/project.md`
- [x] Task: Ревью (`dmg-reviewer`): error/major нет, 9 minor исправлены — `dmg-core@a32db36` (бриф, «Ревью»)
- [x] Task: Conductor - User Manual Verification 'Фаза 4: Каркас и генератор по новой раскладке' (Protocol in workflow.md)
    - Итог: `check` — 2093 pass / 0 fail / 176 файлов, `e2e` ok (оба профиля); оба `rg` критерия пусты; `src/arch`, `src/testing` не менялись

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные: оба профиля, `init` → `gen module|aggregate|uc` → `call` → `check` проекта;
- `rg "src/runner/|src/app/|domain/shared|modules/\*" src/cli src/gen scripts -g '!scripts/*-check.test.ts'` пуст (в `*-check.test.ts` `src/app/` — исходники пакета, бриф, расхождение 1); `rg -nP "(?<!platform/)domain/src|(?<![\w-])app/src|(?<!node_)modules/|src/domain/|@acme/app\b|src/runner(?![s-])" src/cli/scaffold scripts/consumer-e2e.sh` пуст (границы слов: новые пути содержат старые подстроками);
- удаления тестов — строками «что защищал → где покрыто».

## Фаза 5: Проверяющий слоёв [checkpoint: 38e83980d]

Большая фаза: делится на три части со своим циклом red → реализация → `check` + `e2e` → коммит — 5a проверяющий слоёв (не подключён), 5b подключение и слом `ArchApp`, 5c линтер, `gen module app`, `rules.md`. Ревью — после 5c.

- [x] Task: Бриф (`dmg-tech-lead`, Opus high) — [slices/phase-5.md](./slices/phase-5.md)
    - [x] Тип слоя: имя, ось, каталоги или шаблон `{m}`, ID правила, видимость и вход, условие `dependsOn`, вход только для тестового кода
    - [x] Слои фреймворка из `GenLayout`; слой поставщика по Р-15
    - [x] Таблица судьбы тестов `assembly-checker.test.ts` и `file-checker.test.ts`
    - Сверх плана: `graphEntry` — Ф6; учебное приложение правится шире (`example.app.ts` → `contract`, 14 импортов реализаций мимо `index`, `screen.arch`/`screen.test` → `example/`, решение 14 «а»)
- [x] Task: Red-тесты по таблице видимости spec (`dmg-test-designer`) — на каждую строку разрешённый и запрещённый импорт
    - 5a: 76 тестов (`layer-checker.test` 67, `provider-rule-checker.test` +5, `layout.test` +4) — коммит вместе с реализацией `dmg-core@ec9dc13`
    - 5b: TST-08 −30 (`assembly-checker.test` 17, импортные `file-checker.test` 13), +1 ARC-13 в `of()`; переписаны arch-checker, arch-report, project-scaffold{,.monorepo,.e2e}, gen/e2e; перенос `screen.test.ts` — коммит вместе с реализацией `dmg-core@bea5bea`
    - 5c: `lint-map.test` переписан (одна секция домена), +1 `validate` (`gen module app`), −4 e2e выхода домена (TST-08) — коммит вместе с реализацией `dmg-core@b1d3f9a`
    - [x] Раннер-процесс → реализация (ARC-08); реализация → сборка, раннер, чужая реализация (ARC-06); сборка → реализация мимо входа (ARC-07)
    - [x] Домен и `kernel` → реализация; `backend/app` → реализация модуля, раннер-процесс → `backend/app` — нарушения; реализация → `backend/app` разрешено; каталога `backend/app` нет — проверки молчат; `gen module app` — отказ; чужой модуль мимо `contract` и вне `dependsOn` (ARC-04); `testing` в рабочем коде (TST-07)
    - [x] Внешний модуль; самый глубокий каталог; слой поставщика на `screen` (`SCR-02`); объявленный слой без каталога
    - [x] Имя слоя поставщика совпадает со слоем фреймворка или другого поставщика — отказ; ребро слоя поставщика с осью реализаций (`sees`/`seenBy`) — отказ; `seenBy` только на слои фреймворка (ARC-13, D-107)
    - [x] Пакет workspaces — по разрешённому каталогу (`@<scope>/be-<m>` из раннера → ARC-08); файл вне слоёв → слой модуля мимо `contract` (ARC-04); слой → файл проекта вне слоёв — нарушение слоя-импортёра
- [x] Task: Реализация (автор пакета) `dmg-core@ec9dc13`, `bea5bea`, `b1d3f9a`, `verified:` — `068c795`
    - 5a `dmg-core@ec9dc13` — проверяющий слоёв, не подключён; `check` 2169/0, `e2e` ok
    - 5b `dmg-core@bea5bea` — проверяющий слоёв подключён, `ArchApp = GraphApp & LayerPlaces`, AssemblyChecker и импорты FileChecker удалены, шаблон arch-check по новой форме; `check` 2140/0, `e2e` ok
    - 5c `dmg-core@b1d3f9a` — линтер без группы выходов и резерва, отказ `gen module app`, rules.md/project.md/naming.md/D-107; `verified:` project.md — `dmg-core@068c795`; `check` 2137/0, `e2e` ok
    - [x] Проверяющий слоёв в `src/arch`; удалить `assembly-checker*.ts`, импортную часть `FileChecker`, `DomainEntries` — по брифу
    - [x] Новый `ArchApp`: каталоги из `GenLayout`, корень проекта, явный список раннеров, каталоги слоёв поставщиков
    - [x] `example.arch.ts`, `screen.arch.ts`, слой в `screen-provider.ts`; шаблон `arch-check` каркаса
    - [x] Снять группу выходов ARC-02 и зарезервированные имена модулей (`lint-map.ts`, `rules.md`)
    - [x] `rules.md` (ARC-02/04/06/07/08, столбец «Проверка»); `guides/graph-extension.md` — слой поставщика
- [x] Task: Ревью (`dmg-reviewer`) — правки `dmg-core@056ffd0`; `check` 2144/0, `e2e` ok
    - 1 error (ненормализованный `project` — слои молча не проверялись), 4 warn, 5 note; повторное ревью — закрыто; таблица решений — бриф «Ревью»
- [x] Task: Conductor - User Manual Verification 'Фаза 5: Проверяющий слоёв' (Protocol in workflow.md)

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные; `ArchChecker.of(ExampleArch|ScreenArch)` чист;
- `rg "AssemblyChecker|AssemblyPlaces|DomainEntries" src docs -g '!docs/decisions.md'` пуст (в решениях — исторический текст, бриф, расхождение 1);
- тесты «раннер-процесс импортирует реализацию → ARC-08» и «слой поставщика `screen` → реализация → `SCR-02`» — одним проверяющим;
- у каждого прежнего теста ARC-04/06/07/08 и TST-07 есть новый или строка «где покрыто».

## Фаза 6: Единица выноса — ARC-14…ARC-16 [checkpoint: f57123f3d]

Делится на две части: 6a проверяющий единиц (не подключён), 6b подключение и `ArchApp.graphEntry`. Ревью — после 6b.

- [x] Task: Бриф (`dmg-tech-lead`): классификация спецификаторов; поле пути входа графа; ось слоя для ARC-16; фикстуры на настоящей установке workspaces — [slices/phase-6.md](./slices/phase-6.md)
    - Части: 6a проверяющий единиц (не подключён), 6b подключение и `ArchApp.graphEntry`; ревью — после 6b
    - Фикстура — `bun install --offline --linker isolated`, зависимости `workspace:*` и `file:` (сеть не нужна, ~5 мс); `consumer-e2e.sh` — линкер явно
- [x] Task: Red-тесты на мини-монорепо во временном каталоге (`dmg-test-designer`)
    - 6a: 44 теста (`unit-checker` 35, `unit-map` 7, `import-specifier` 2), фикстура `Monorepo` на изолированной установке — коммит вместе с реализацией `dmg-core@476092d`
    - 6b: новых нет; переписаны e2e `ArchChecker на monorepo` (список из шести), шаблон `arch-check`, помощник `layer-checker.test`, литералы `ArchApp` — коммит вместе с реализацией `dmg-core@f13ce53`
    - [x] ARC-14: необъявленная зависимость; `devDependencies` в рабочем коде
    - [x] ARC-15: относительный путь за границу пакета (рабочий и тестовый код); импорт мимо `exports`; помощник теста не через `/testing`
    - [x] ARC-16: `package.json` платформы объявляет реализацию; вход графа тянет реализацию
    - [x] Без нарушений: встроенные модули, `#imports`, собственное имя пакета, `import type`; `single` — проверки молчат
- [x] Task: Реализация (автор пакета)
    - 6a `dmg-core@476092d` — `ImportSpecifier`, `UnitMap`, `UnitChecker`, `SourceScan.specifiers`, `LayerMap.axesIn`, не подключён; `check` 2188/0, `e2e` ok
    - 6b `dmg-core@f13ce53` — подключён, `ArchApp.graphEntry`, один `LayerMap`, `consumer-e2e.sh` на изолированной установке со стражем; `verified:` project.md — `dmg-core@82051a4`; `check` 2188/0, `e2e` ok
    - [x] Проверяющий единиц в `src/arch`, подключение в `ArchChecker`; шаблон `arch-check` каркаса
    - [x] `rules.md` — столбец «Проверка»
- [x] Task: Ревью (`dmg-reviewer`) — правки `dmg-core@0db67fb`; `check` 2190/0, `e2e` ok
    - блокеров нет; 1 major (непокрытые ветки `exported`), 6 minor, 2 question; повторное ревью — закрыто; таблица решений — бриф «Ревью»
- [x] Task: Conductor - User Manual Verification 'Фаза 6: Единица выноса' (Protocol in workflow.md)
    - Итог: `check` — 2190 pass / 0 fail, `e2e` ok (оба профиля; `monorepo` — изолированная установка со стражем); каркас `monorepo` чист без правок шаблонов; `single` молчит

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные: каркас `monorepo` проходит ARC-14…16 без правок;
- на каждое нарушение из критерия 3 spec — именованный тест с ID;
- в `single` нарушений ARC-14…16 нет.

## Фаза 7: Документы — оси, сценарии роста, гайды [checkpoint: c0937d2b3]

Бриф и итог — [slices/phase-7.md](./slices/phase-7.md).

- [x] Task: Concept и reference (автор пакета) `dmg-core@d073fcc`
    - [x] `concepts/layers.md`: схема, «Как это работает», «Сценарии роста» (правило Р-10, статусы `GR-01`, `GR-02`), «Почему так» строками «правило → сценарий → `D-NN`»
    - [x] `reference/layers.md` §1, §2 (таблица видимости слоёв), §5, §6
- [x] Task: Гайды (автор пакета) `dmg-core@d073fcc`
    - [x] `guides/app.md`, `guides/project.md` — сборка в раннерах, новая раскладка
    - [x] Новый `guides/extract-module.md`: шапка «вживую не проверено»; по шагам — что держит проверка и что пишется руками; раздел `GR-02`
    - [x] `DEBT-5` в `debt.md`; цель пакета в `README.md`; индексы, `llms.txt`
- [x] Task: Проверка ID сценариев (автор пакета, TDD) `dmg-core@5fcb820`: `checkScenarios` в `docs-check`, реестр — таблица «Сценарии роста»; +4 теста (red → green), необъявленный `GR-99` ловится
- [x] Task: Сверка `verified:` у документов, устаревших после фаз 2–6 — `dmg-core@269f105`, `b879272`
    - Хвосты Ф5 (ревью): `concepts/layers.md:50` («импорты корня сборки и раннеров» — теперь все слои), `reference/layers.md` без таблицы видимости (D-107 ссылается), D-107 (6) — пустой список каталогов тоже ARC-13, `graph-extension.md:52` — `entries` и у слоя не по модулям; ARC-08 раннер → другой раннер-процесс свободен — решить (GR-01) или строка в D-107; несуществующий `project` — пустой обход без сигнала; `docs:covers`: `concepts/{layers,manifests,reading-a-module,rule-placement}.md`, `reference/testing.md`
    - Итог: все закрыты. Раннер → раннер — строка в D-107 и `reference/layers.md` §2 (раннеры — один слой; границу пакетов держат ARC-14/15; GR-01 — о модулях). Несуществующий `project` — исключение `LayerMap` (`269f105`, +1 тест; три теста на «пустом проекте» `/нет` — во временном каталоге), строка в «Что сломано» D-107. `docs:covers --strict` чист; `check` 2195/0
- [x] Task: Ревью (`dmg-reviewer`) — правки `dmg-core@cb7599f`; `check` 2195/0, `e2e` ok
    - error нет; 3 major (`transport.md` обещал удалённый модуль, ARC-16 «без раннеров» ×2), 8 minor; повторное ревью — закрыто; таблица — бриф
- [x] Task: Conductor - User Manual Verification 'Фаза 7: Документы' (Protocol in workflow.md)
    - Итог: `check` — 2195 pass / 0 fail, `e2e` ok, `docs:covers --strict` чист, `rg 'пакет приложения'` пуст, `GR-99` ловится

**Критерии приёмки:**
- `bun run check` зелёный; `bun run docs:covers --strict` без предупреждений;
- `rg -n 'пакет приложения' docs/reference/layers.md docs/concepts/layers.md` пуст;
- тест проверки документов ловит необъявленный `GR-99`.

## Фаза 8: Словарь [checkpoint: 47249194b]

Бриф и итог — [slices/phase-8.md](./slices/phase-8.md).

- [x] Task: Список замен с контекстом (`dmg-tech-lead`) — [slices/phase-8.md](./slices/phase-8.md)
    - [x] «платформа» → «фреймворк» или «платформа приложения»; «прикладной пакет модуля» → «пакет реализации модуля»; «входные адаптеры» → «раннеры»
    - [x] Файлы: остальные документы, JSDoc, сообщения проверок и CLI, `package.json.description`, `llms.txt`, скил, роли, `process.md`, `index.md`, шаблоны каркаса
- [x] Task: Замены и тесты, которые сверяют тексты сообщений (механик) `dmg-core@55ea74c`, `verified:` — `6d8d208`; `check` 2195/0, `e2e` ok, `covers --strict` чист
    - Сверх плана: хвост Ф9 (флак `covers-check.test`) стал стабильным красным и блокировал коммит — свой таймаут 30 с у контрактного теста `dmg-core@10badcd` (тест честно обходит историю git; кэш истории — лишний код)
    - Хвост ревью Ф4: `docs/reference/naming.md:56,70` — заполнитель `<app>/<m>/` → `<backend>/<m>/`
    - Хвост ревью Ф6: «платформа», «единица платформы» в `src/arch/unit-checker.ts:26,64` и `unit-checker.test.ts` → «платформа приложения»
    - Хвост ревью Ф7: `DEBT-5` упомянут в `transport.md` и `extract-module.md`, а `debt.md` не входит в tarball — «шов не реализован (реестр долга пакета, DEBT-5)» или оставить
    - Хвост ревью Ф7 (Р-10): «модуль можно вынести, меняется только транспорт», «готов к выносу» — `docs/guides/facade.md:25`, `docs/concepts/uc-path.md:52`, `docs/concepts/transport.md:58`, `docs/concepts/domain.md:77`, `README.md:27` → «предусмотрено (D-28), шва нет — `DEBT-5`»
- [x] Task: Ревью (`dmg-reviewer`): только diff — правки `dmg-core@f93e2ed`, `791343a`; `check` 2194/0, `e2e` ok
    - 2 major (`facade.md` обещал подключаемый транспорт; контрактный тест covers — дубль `docs:covers`, удалён по TST-08), 9 minor, 1 question («адаптер входа» → «раннер»); повторное ревью — закрыто; таблица — бриф
- [x] Task: Conductor - User Manual Verification 'Фаза 8: Словарь' (Protocol in workflow.md)
    - Итог: `check` — 2194 pass / 0 fail (−1: контрактный тест covers, TST-08), `e2e` ok, `docs:covers --strict` чист; `rg 'платформ'` — только «платформа приложения», D-02, D-04, D-106 стр. 33/40, цитата прежнего ARC-07 (D-52, стр. 217); `прикладной пакет|входной адаптер|адаптер входа` — только D-02, D-106:33; `dmg-ui` новых нет

**Критерии приёмки:**
- `bun run check` и `bun run e2e` зелёные;
- `rg -i 'платформ' docs skills agents README.md llms.txt package.json src` — только «платформа приложения» и текст заменённых решений (список вхождений — в отчёт);
- `rg -i 'прикладн\w* пакет|входн\w* адаптер' docs skills agents src` пуст;
- новых упоминаний `dmg-ui` нет: `git diff 3c7234b | rg '^\+.*dmg-ui'` пуст.

## Фаза 9: Релиз и приёмка документации

Бриф и итог — [slices/phase-9.md](./slices/phase-9.md).

- [x] Task: Сверка документов пакета с кодом (`documentarian`, Fable) — error нет; 3 major, 9 minor, 7 пробелов «Что сломано»
- [x] Task: Приёмка документации — свежий читатель (Fable, не модель-автор) только по документам пакета отвечает на два вопроса критерия 7 spec; ответы сверяются с Р-3 и Р-10
    - Итог: оба ответа сходятся с Р-3, Р-10 и ведут к `concepts/layers.md`, `guides/extract-module.md`, D-106, D-108; 8 замечаний — в «Правки»
- [x] Task: Правки по расхождениям; итоговый «что сломано» в D-106…D-109 (автор пакета, Opus) `dmg-core@ee04f80`, `4b7733c`, `957c2e5`
    - Эскалация: шов удалённого модуля есть (прокси-фабрика над `ModuleApi`) — `DEBT-5` сужен, шов — в `extract-module.md` §4 (решение 13); `GenLayout.module()` удалён (решение 14)
- [x] Task: Финальный гейт и сравнение с базовой линией
    - [x] `bun run check`, `bun run e2e`, `bun run docs:covers --strict`; числа тестов до и после, убыль — по списку
    - Итог (`957c2e5`): `check` 2193 pass / 0 fail / 179 файлов (база 2082 / 176), `e2e` ok, `covers --strict` чист; убыль — таблицы TST-08 брифов Ф3, Ф4, Ф5, Ф6, Ф8, Ф9 → `summary.md`
    - ~~Хвост Ф6: флак `covers-check.test.ts:215`~~ — закрыт в Ф8: тест удалён как дубль шага `docs:covers` (`dmg-core@f93e2ed`); строка «удалённые тесты» в `summary.md` — из брифа Ф8
- [x] Task: Релиз (Sonnet low) `dmg-core@0d16cd6`, тег `v0.7.0`
    - [x] `version` `0.7.0`, чек-лист `RELEASING.md` п. 1; п. 4 — установка из git в пустой каталог → `init --profile single` → `check` 28/0, своей копии `valibot` нет
    - [x] Тег `v0.7.0` и push — вопрос Нурболату без таймаута (`q_ah7xkqj5hj`, A); `main` `3c7234b..0d16cd6` и тег в `origin`
- [x] Task: Итог трека
    - [x] `summary.md`: сделанное, «что сломано» для треков 2 и 3, решения без ответа, удалённые тесты, «Пилот ролей»
    - [x] Заготовка `roadmap/project-layout.md`: отметка трека 1 и отступлений; `tracks.md`, `queue.md`; архив
- [x] Task: Conductor - User Manual Verification 'Фаза 9: Релиз и приёмка документации' (Protocol in workflow.md)
    - Итог: `check` 2193/0, `e2e` ok, `covers --strict` чист; ответы читателя ведут к `concepts/layers.md`, `guides/extract-module.md`, D-106, D-108; `version` 0.7.0, тег после ответа Нурболата

**Критерии приёмки:**
- `bun run check`, `bun run e2e`, `docs:covers --strict` зелёные;
- оба ответа читателя ведут к `concepts/layers.md`, `guides/extract-module.md` и D-106, D-108;
- `package.json` `version` = `0.7.0`; тег поставлен после ответа Нурболата.

---

## Покрытие spec

| Требование | Фаза |
|---|---|
| ФР-1 | 1 (решения, пометки), 5 (ARC), 7 (concept, reference) |
| ФР-2 | 8; `be` в `naming.md` — 4 |
| ФР-3 | 3 (ключи), 4 (значения по умолчанию), 5 (`ArchApp`) |
| ФР-4 | 4 |
| ФР-5 | 3, 4 |
| ФР-6 | 2; слой `screen` — 5 |
| ФР-7 | 5; карта линтера — 4, 5 |
| ФР-8 | 6 |
| ФР-9 | 1 (шапка `decisions.md`), 7 |
| ФР-10 | 4 (пути `project.md`), 7 |
| ФР-11 | 2 (пути), 8 (слова) |
| ФР-12 | 9 |
| ФР-13 | 1 (`numbering.md`), 9 (заготовка) |
| Критерий 1 | 4; повторно 5, 6, 9 |
| Критерий 2 | 3 |
| Критерий 3 | 5 (раннер → реализация), 6 (остальное) |
| Критерий 4 | 5 |
| Критерий 5 | 2 |
| Критерий 6 | 8 |
| Критерий 7 | 9 |
| Критерий 8 | 1 (решения, `numbering.md`), 7 (статусы `GR`, `DEBT-5`) |
| Критерий 9 | 9 |

## Риски

- `project-scaffold.e2e.test.ts` долгий и связывает `gen`, каркас и `arch` в одном `bun test`: его трогают фазы 3–6.
- Тесты ARC-14 на ссылках вместо настоящей установки дают ложную уверенность — фикстуры фазы 6 ставятся по-настоящему.
- После 0.7.0 у потребителей ломаются: u7-school — ключи `dmg-core.json`, `ArchApp`, путь `testing/example/todo/contract` (трек 3); второй потребитель — `ArchApp` (трек 2). До своих треков оба остаются на старом теге.
- `docs:covers --strict`: после переносов заново сверяется около 30 документов.
- Слово «платформа» остаётся в тексте заменённых решений — оговорка в D-04 обязательна.

## Решено без вопроса

Вопрос → выбранное → как переиграть.

1. Как поставщик приносит слой → объявляет имя и видимость, каталоги задаёт проект (Р-15) → изменить порт и `ArchApp` до перехода потребителей.
2. Импортная часть `FileChecker` → в проверяющий слоёв → вернуть в `FileChecker`.
3. Пакеты npm проверяют линтер и ARC-14, не слои → добавить в тип слоя поле пакетов.
4. Группа выходов ARC-02 и зарезервированные имена модулей снимаются → вернуть группу в карту линтера.
5. Общее реализаций над доменом — необязательный пакет `backend/app` (`be-app`, Р-16), по пакету на сторону; имя модуля `app` зарезервировано; файл принадлежит слою с самым глубоким каталогом → снять слой: он необязателен.
6. Раннеры-процессы в `ArchApp` — явный список → ключ `runners` в `gen`.
7. «Мимо `exports`» — по неразрешённому спецификатору единицы → свой разбор `exports`, если Bun окажется мягче.
8. ARC-16 — `package.json` единиц платформы и замыкание входа графа → ограничиться `package.json`.
9. Четыре решения D-106…D-109 → слить в одно.
10. `guides/app.md` сохраняет имя; `screen/` — один слой поставщика на прежнем месте → разделить в треке 2.
11. Тесты единицы из её каталога отдельной проверкой не добавляются (Р-10) → шаг в e2e.
12. Зависимость на `kernel` объявляют только единицы, которые его импортируют → объявлять везде.
13. Шов удалённого модуля есть (прокси-фабрика над `ModuleApi`, Ф9, эскалация автора) → `DEBT-5` сужен, шов — в гайде выноса «пишется руками, вживую не проверено», теста шва в пакете нет (`q_99t0hwfjk8`, A по таймауту; Р-10) → тест шва (два `ApiApp`, JSON-транспорт) или готовый класс прокси-фабрики.
14. `GenLayout.module()` — вызывающих нет, JSDoc ложен → удалён (Ф9, `dmg-core@ee04f80`, «Что сломано» D-106) → вернуть метод.
