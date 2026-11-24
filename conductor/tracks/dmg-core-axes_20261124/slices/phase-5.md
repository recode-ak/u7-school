# Бриф среза: dmg-core-axes / Фаза 5 — проверяющий слоёв

Черновик — `dmg-tech-lead` (Opus, high), 2026-11-24; принят оркестратором без правок, решение 14 — вариант «а». Репо пакета `~/dev/tools/dmg/dmg-core`, база `a32db36`. Пути ниже даны от корня пакета.

Фаза делится на три части, у каждой свой цикл: red → реализация → `check` + `e2e` → коммит.
- **5a — проверяющий слоёв, пока не подключён.** Тип слоя в порту, слои фреймворка, `LayerMap`/`LayerChecker`, `GenLayout.dirs()`, ARC-02 в `ArchRule`, ID слоёв поставщика в `ProviderRuleChecker`, `ScreenProvider.layers()`. `ArchChecker`, `ArchApp`, старые проверяющие и потребители не меняются.
- **5b — подключение и слом `ArchApp`.** Новый `ArchApp`, конструктор `ArchChecker`, удаление `AssemblyChecker`, `DomainEntries` и импортной части `FileChecker`. Учебное приложение (`ExampleArch`, `ScreenArch`, правки импортов, перенос `screen.arch`/`screen.test`), шаблон `arch-check`, e2e, документы с формой `ArchApp` и перенесёнными путями.
- **5c — линтер, генератор, каталог правил.** Снять группу выходов ARC-02 и резерв имён, отказ `gen module app`, `rules.md` (столбец «Проверка», карта, пробел DOM-01), `guides/project.md`, «Что сломано» D-107, `verified:`.

**Почему так режем.** Как и Ф4 (1037 строк шаблонов), фаза в одну сессию автора не влезает. В ней три разных по природе куска:
- 5a — проектирование: новый механизм и около 45 тестов. Он не подключён, поэтому старые тесты зелёные, и проверяется он только своими тестами.
- 5b — слом API одним коммитом. Тип `ArchApp` меняется, и это обязывает в том же коммите перевести всех его потребителей: учебное приложение, шаблон каркаса, e2e, `arch-report.test`, `gen/e2e.test`. Сюда же — удаление старого по таблице TST-08 и документы, ставшие ложными.
- 5c — линтер, генератор и документы. Снимать группу выходов из домена до 5b нельзя: выход из домена остался бы без проверки.

Неподключённый `LayerChecker` между 5a и 5b — не «второй механизм»: в рабочем пути `arch:check` его нет, релиза между частями нет. Ревью (`dmg-reviewer`) — после 5c, по diff `a32db36..HEAD`.

## Расхождения spec и плана с кодом

1. **Критерий плана `rg "AssemblyChecker|AssemblyPlaces" src docs` недостижим.** `docs/decisions.md` упоминает эти имена в исторических текстах (D-52 `:211,221`, D-70 `:275,277`, D-107 `:45,50,54`), а решения не переписываются. Критерий (в `plan.md` сужен): `rg "AssemblyChecker|AssemblyPlaces|DomainEntries" src docs -g '!docs/decisions.md'` — пусто.
2. **`GenLayout.dirs()` нет.** Его называют D-106 «Что сломано» (3), (9) и D-107 (1). В `src/gen/layout.ts:172-254` есть только `domainDir`, `backendDir`, `module`, `assemblyDir`, `kernelDir`. Добавляется в 5a.
3. **В `ArchRule` нет ARC-02** (`src/arch/violation.ts:2-25`), а проверяющий выдаёт ARC-02 на выход из kernel и домена (D-107). Добавляется в 5a.
4. **`ArchApp.graphEntry`.** ФР-3 и D-107 (1) называют его обязательным, но в Ф5 он не нужен: это ARC-16, а план Ф6 вводит «поле пути входа графа». В Ф5 его нет. Текст D-107 описывает итог 0.7.0 и к концу трека станет верным.
5. **D-107 «Что сломано» (5) перечисляет резерв имён `runner`, `runners`, `modules`.** В коде после Ф4 зарезервированы `backend`, `runners`: `lint-map.ts:52,69`, `rules.md:36`, `guides/project.md:116`. Правка — 5c.
6. **`example.app.ts:2-3` импортирует `./todo`, `./users` (вход `index`)**, а `gen module` пишет в AppDef `…/contract` (`src/gen/kinds/app-wiring.ts:84-87`). По D-107 файл в корне домена — слой домена без модуля и видит модули только через вход (`entry: 'contract'`), так что `ExampleArch` станет красным. Правка учебного приложения — 5b.
7. **Реализации учебного приложения импортируют свой модуль домена мимо `index` и `contract`.** D-107 (4) и таблица spec («свой модуль — `index`») делают это нарушением. Бриф Ф1 (расхождение 3) сверял только u7-school. 14 мест:
   - `backend/todo/infra/task.json-repo.ts:10` и 10 тестов `backend/todo/**`: `…/todo/state`;
   - `backend/todo/task/uc/create-task.uc.test.ts:9`: `…/todo/task/task.rules`;
   - `backend/users/infra/user.memory-repo.ts:9` и `backend/users/user/uc/get-user.uc.test.ts:13`: `…/users/user/user.state`.

   У `users/index.ts` нет экспорта `UserState`. Правка — 5b.
8. **`screen/screen.arch.ts:2` импортирует `../example.arch`** — файл вне слоёв. Если `screen/` — слой поставщика, то в `ScreenArch` это нарушение SCR-02. `screen/screen.test.ts` импортирует `./screen.arch`. См. решение 14.
9. **У ARC-04 в «Проверке» стоит `lint`** (`rules.md:45`), но линта ARC-04 нет ни в `biome.json` пакета, ни в `lint-map.ts`. С ARC-06 то же (`rules.md:47`, бриф Ф1, расхождение 1). Столбец правится в 5c.
10. **Внешний модуль сейчас проверяется по-разному в двух местах.** `FileChecker` даёт ARC-06 на импорт каталога реализации внешнего модуля из чужой реализации (`file-checker.ts:137-145`). `AssemblyChecker` такие цели пропускает и для сборки, и для раннера (`assembly-checker.ts:161-163`). Новое правило одно — решение 3. Следствие: раннер → каталог реализации внешнего модуля становится ARC-08 (раньше молча).
11. **Сборка → раннер сейчас не проверяется**: `AssemblyChecker` смотрит только цели в модулях (`assembly-checker.ts:85-97`). Таблица spec («сборка — всё выше») делает это нарушением ARC-07. Добавить в D-107 (4).
12. **Ось реализаций в D-107 («рёбра слоя поставщика со слоями оси реализаций запрещены») не уточнена.** Это могут быть слои фреймворка (`backend`, `backend-app`) или любые, включая слои поставщика с осью `implementation` (будущий `fe-app`). Решение 7.
13. **Тип слоя Ф1 (`phase-1.md:96-132`)** описывает `testEntry` строкой, а повторный экспорт — из `dmg-core/arch`. Уточнено решением 1.

## Границы

**5a, меняем:**
- новые файлы: `src/graph/source-layer.types.ts`; `src/arch/framework-layers.ts`; `src/arch/layer-map.ts` и `.types.ts`; `src/arch/layer-checker.ts`, `.types.ts` и `.test.ts`;
- `src/graph/graph-provider.ts:11-17`: `layers?()`;
- `src/graph/index.ts`: экспорт типов слоя;
- `src/arch/violation.ts:2-25`: ARC-02;
- `src/arch/source-scan.ts`: метод `projectFiles(root)`, JSDoc `:12-16`;
- `src/arch/provider-rule-checker.ts:58-89`: ID слоёв в `verified`;
- `src/arch/arch.fixture.ts`: поставщик-фикстура со слоями;
- `src/gen/layout.ts`: `dirs()`;
- `src/testing/example/screen/screen-provider.ts`: `layers()`;
- тесты: `layer-checker.test.ts`, `layout.test.ts`, `provider-rule-checker.test.ts`.

**5b, меняем:**
- `src/arch/arch-checker.ts` целиком;
- удаляем `src/arch/assembly-checker{,.types,.test}.ts` и `src/arch/domain-entries{,.types}.ts`;
- `src/arch/file-checker.ts`: уходят `:4`, `:29`, `:37` и `:128-168`, JSDoc `:19-26`; `ModuleLayout` остаётся;
- `src/arch/file-checker.test.ts`, `arch-checker.test.ts`, `arch-report.test.ts`;
- `src/arch/index.ts`: экспорт `FrameworkDirs`;
- учебное приложение:
  - `src/testing/example/example.arch.ts`;
  - `platform/domain/example.app.ts:2-3`;
  - `platform/domain/users/index.ts`;
  - 14 импортов из расхождения 7;
  - `screen/screen.arch.ts` → `example/screen.arch.ts`, `screen/screen.test.ts` → `example/screen.test.ts`;
- `src/cli/scaffold/project-files.ts:219-254` (шаблон `arch-check`), тесты `project-scaffold.test.ts:207-224`, `.monorepo.test.ts:263-268`;
- `src/cli/scaffold/project-scaffold.e2e.test.ts:452-505` (блок ArchChecker), `src/gen/e2e.test.ts:107-160`;
- `scripts/consumer-e2e.sh:70`;
- документы 5b.

**5c, меняем:**
- `src/cli/scaffold/lint-map.ts:45-72,79-120` и `lint-map.types.ts:30-50` (`escapes`, `escapesTitle`);
- тесты `lint-map.test.ts`, e2e `SINGLE_VIOLATIONS` (`:151-159`) и `MONOREPO_VIOLATIONS` (`:293-301`);
- `src/gen/validate.ts:29-37`, `src/gen/validate.test.ts`;
- документы 5c.

**Не трогаем:**
- ARC-14…16, `graphEntry`, единицы выноса — Ф6;
- `concepts/layers.md` по существу (кроме ссылки на перенесённый `screen.arch`), `reference/layers.md` — Ф7;
- слова «прикладной», «платформа» и т.п. в сообщениях, кроме новых текстов проверяющего, — Ф8;
- `def-checker.ts`, `app-def-checker.ts`, `debt-checker.ts`, `arch-report.ts` (формат отчёта прежний);
- ARC-09 глоб `runners/*/src/main.ts` — линтер, не `ArchApp` (см. «Риски»).

## Решения брифа

1. **Тип слоя** — `src/graph/source-layer.types.ts` (тип порта рядом с `graph-rule.types.ts`; `graph` не импортирует `arch`, `arch-checker.ts:3`). Экспорт — только из `dmg-core/graph`: второй вход для одного типа не нужен.
   ```ts
   export type LayerAxis = 'platform' | 'implementation' | 'runner';
   /** `public` — вход модуля для чужого кода (`ArchApp.entry`), `index` — `index.ts` или сам каталог. */
   export type LayerEntry = 'public' | 'index';
   export type LayerAccess = {
     readonly layer: string;
     readonly entries?: readonly LayerEntry[]; // нет — любой файл
     readonly own?: readonly LayerEntry[];     // свой модуль (оба слоя по модулям)
     readonly dependsOn?: boolean;             // чужой модуль — только из dependsOn
     readonly rule?: string;                   // нет — ID слоя-импортёра
   };
   export type SourceLayer = {
     readonly name: string;
     readonly axis: LayerAxis;
     readonly perModule?: boolean;   // каталоги — шаблоны с {m}
     readonly rule: string;
     readonly sees: readonly LayerAccess[];
     readonly seenBy?: readonly LayerAccess[]; // только у слоя поставщика, только слои фреймворка
     readonly testEntry?: boolean;   // у модуля есть вход `ArchApp.testing` только для тестового кода (D-70)
   };
   ```
   `testEntry` — флаг, а не строка: имя входа одно на приложение (`ArchApp.testing`), и слои фреймворка остаются статичными данными.

2. **Слои фреймворка** — `FRAMEWORK_LAYERS` в `src/arch/framework-layers.ts` (данные, как `DOMAIN_KINDS`):

   | name | axis | perModule | rule | sees | testEntry |
   |---|---|---|---|---|---|
   | `kernel` | platform | — | ARC-02 | — | — |
   | `domain` | platform | да | ARC-02 | `kernel`; `domain` {entries `public`, dependsOn, rule ARC-04} | да |
   | `backend-app` | implementation | — | ARC-06 | `kernel`; `domain` {entries `public`} | — |
   | `backend` | implementation | да | ARC-06 | `kernel`; `backend-app`; `domain` {own `index`,`public`; entries `public`; dependsOn; rule ARC-04} | — |
   | `assembly` | runner | — | ARC-07 | `kernel`; `domain` {entries `public`}; `backend-app`; `backend` {entries `index`} | — |
   | `runner` | runner | — | ARC-08 | `assembly`; `kernel`; `domain` {entries `public`} | — |

   - Импорт внутри своего слоя свободен; у слоя по модулям — внутри своего модуля. Импорт в другой модуль того же слоя — только по записи `sees` на свой слой: у домена есть, у `backend` нет, поэтому ARC-06.
   - ID при доступе к домену из сборки и раннера — ID слоя (ARC-07/08), как сейчас: так решено по открытому вопросу 2 Ф1, и тексты e2e `project-scaffold.e2e.test.ts:495-502` прежние.

3. **Каталоги слоёв фреймворка** (`LayerMap`) — из `FrameworkDirs`, абсолютные:
   - `kernel` — `layout.kernel`.
   - `domain`:
     - по модулю `DefIndex` (замыкание по `dependsOn`, D-93) — `layout.domain` с `{m}`;
     - **корень домена** — префикс шаблона до сегмента с `{m}`. Это слой домена без модуля (D-107: «`<имя>.app.ts` — слой домена»); в `monorepo` там же вход пакета `index.ts`.
   - `backend` — по модулю шаблоном.
     - У внешнего модуля (`external`) каталог реализации есть в карте (модуль `x`), но файлы его не сканируются, а вход в него не проверяется. Это семантика D-37: реализации в приложении нет.
     - Импорт из чужой реализации — ARC-06, как в `FileChecker`. Из сборки — свободно, как в `AssemblyChecker`. Из раннера — ARC-08 (новое, расхождение 10).
   - `backend-app` — шаблон `backend` при `{m}` = `app`. Каталога нет — файлов нет, проверки молчат.
   - `assembly` — `layout.assembly`; `runner` — каждый каталог `ArchApp.runners`.
   - Файл принадлежит месту с самым глубоким каталогом.
   - Два места с одним каталогом — отказ сборки проверок (`Error`). Сюда входят:
     - модуль `app` в `AppDef` — `модуль app: каталог реализации совпадает с общим реализаций backend/app — имя зарезервировано (D-106)`;
     - раннер, совпадающий со сборкой.
   - Каталог слоя вне `ArchApp.project` — `Error`: иначе ни файлы, ни цели в нём не проверялись бы, и это прошло бы молча.
   - У слоя по модулям каталог без `{m}` — `Error` (`ArchApp.layout.domain — шаблон с {m}`).

4. **Правило доступа.** Для импорта из файла места P в цель T:
   1. Цель вне `project` или с сегментом `node_modules` в пути относительно `project` — пропуск: это пакет, его проверяют линтер и ARC-14. Сегмент ищется именно относительно `project`: у установленного пакета `ExampleArch.project` сам лежит в `node_modules`, его проверяет смоук `consumer-e2e.sh:66-80`.
   2. T вне слоёв, P в слое — нарушение с ID слоя P: «импортирует файл вне слоёв».
   3. P вне слоёв — решение 5.
   4. Тот же слой и (не по модулям, или тот же модуль, или у T нет модуля — корень слоя) — можно.
   5. Доступ — запись `P.sees` со слоем T, иначе запись `T.seenBy` со слоем P. Нет записи — нарушение с ID слоя P.
   6. Вход, если T — каталог модуля:
      - список — `own` (P и T по модулям, одно имя модуля, `own` задан), иначе `entries`;
      - вход не проверяется, если списка нет, если оба модуля внешние (`file-checker.ts:147-152`) или если T — реализация внешнего модуля;
      - цель — вход из списка (`public` → `ArchApp.entry`, по умолчанию `index`; `index` → `index` или сам каталог; `SourceScan.isEntry`, `source-scan.ts:45-48`) — можно;
      - цель — вход `testing` у слоя с `testEntry`: тестовому коду можно, рабочему — TST-07 (`SourceScan.isTest`, `:55-62`, путь от `project`);
      - иначе — нарушение `access.rule ?? ID слоя P`.
   7. Для T не по модулям с `entries` — проверка входа в каталоге слоя.
   8. `dependsOn`: у доступа `dependsOn`, у P есть модуль, модуль T — другой и не в `dependsOn` модуля P → ARC-04 (`access.rule ?? ID слоя P`). Проверяется и между внешними модулями.
   9. Корень слоя по модулям (у T нет модуля) виден везде, где виден слой: вход там не проверяется. Это AppDef и вход пакета домена.

5. **Файл проекта вне слоёв** (скрипты, вход графа, `example.arch.ts`, `index.ts` учебного приложения) видит всё. Исключение — каталог модуля домена: только через `public` (ARC-04), вход `testing` — только из тестового кода (TST-07); `dependsOn` не проверяется, владельца нет. Реализации модулей из файла вне слоёв не ограничиваются: D-107 говорит «через вход модуля (`contract`)», а `contract` есть только у домена.

6. **Пакеты workspaces проверяются по разрешённому каталогу**: `SourceScan.imports` уже разрешает `Bun.resolveSync` в реальный путь (e2e `project-scaffold.e2e.test.ts:495-502` ловит `@acme/domain/probe` в `platform/domain/src/probe`). `@acme/be-<m>` из раннера — ARC-08. Неразрешимый спецификатор, как и сейчас, пропускается (`source-scan.ts:27-35`); «мимо `exports`» — Ф6.

7. **Слой поставщика (Р-15).**
   - Отказ сборки проверок (`Error` с префиксом `ARC-13:`, как у ID правил, `provider-rule-checker.ts:58-89`) — проверяется в конструкторе `LayerMap`:
     - имя слоя занято слоем фреймворка;
     - имя слоя занято другим поставщиком;
     - `sees` или `seenBy` ведёт к `backend` или `backend-app`. «Ось реализаций» здесь — слои фреймворка, расхождение 12: рёбра между слоями поставщиков решает их поставщик, это вводная для трека 2;
     - `seenBy` ведёт не на слой фреймворка;
     - `sees` ведёт к неизвестному слою.
   - Нарушение ARC-13 (не отказ):
     - объявленный слой без записи в `ArchApp.layers` — `ARC-13: слой <имя> поставщика <p> без каталога в ArchApp.layers`;
     - ключ `ArchApp.layers` без объявленного слоя — `ARC-13: ArchApp.layers.<ключ> — слой не объявлен поставщиками графа`.
   - Каталоги слоя поставщика с `{m}` — только при `perModule`; путь тот же, что у слоёв фреймворка.

8. **ID правила слоя поставщика сверяет `ProviderRuleChecker.verified`** — вместе с ID правил, по одной карте префиксов (`:61-89`). SCR-01 (правило) и SCR-02 (слой) у одного поставщика — можно. ID слоя, совпавший с ID правила, — «объявлено дважды».

9. **`ArchApp` и `LayerPlaces`.** В 5a — `src/arch/layer-checker.types.ts`:
   ```ts
   /** Каталоги слоёв фреймворка, абсолютные; `{m}` — имя модуля. Источник — `GenLayout.dirs()`. */
   export type FrameworkDirs = { readonly kernel: string; readonly domain: string; readonly backend: string; readonly assembly: string };
   export type LayerPlaces = {
     readonly project: string;
     readonly layout: FrameworkDirs;
     readonly runners: readonly string[];
     readonly layers?: Readonly<Record<string, readonly string[]>>;
     readonly entry?: string;    // по умолчанию 'index'
     readonly testing?: string;  // по умолчанию 'testing'
   };
   ```
   - `LayerChecker` — конструктор `(index: DefIndex, places: LayerPlaces, providers: readonly GraphProvider[] = [])`, метод `check(): Violation[]`.
   - В 5b `ArchApp = GraphApp & LayerPlaces` (`arch-checker.ts:19-25`). `root` удалён; `layout` — объект, поэтому старая функция `(m) => …` не скомпилируется: слом виден сразу.
   - `FrameworkDirs` экспортируется из `dmg-core/arch`. `ModuleLayout` остаётся: его возвращает `GenLayout.module`, а `FileChecker` получает `(m) => ModuleLayout`, который `ArchChecker` строит из `layout`.

10. **`ArchChecker`** — конструктор `(index: DefIndex, app?: ArchApp)` вместо 7 позиционных (`arch-checker.ts:40-55`).
    - С `app`: `AppDefChecker`, `FileChecker`, `LayerChecker`, `ProviderRuleChecker`. Без `app` — только Def.
    - `of(app)` → `new ArchChecker(DefIndex.from(app.def.modules), app)`; `defsOf` — прежний.
    - Порядок `check()`: AppDef, Def, файлы, слои, поставщики. `todos()` — прежний.

11. **`GenLayout.dirs(): FrameworkDirs`**: абсолютные пути, `{m}` сохраняется. Нет каталога `kernel` или `assembly` (свой `gen` без ключа, `dirSetting`, `layout.ts:207-218`) — `Error` через `GenLayout.fail`: `dmg-core.json: gen.kernel не задан — каталог kernel нужен проверке слоёв` (D-106 (9)).

12. **Тексты нарушений** (точные строки фиксирует `dmg-test-designer`). Место — путь от `project` через `/`; слой — его имя:
    - видимость: `<ID>: <файл> (<слой>) импортирует <слой цели>[ <модуль>]: <spec>`;
    - вход: `<ID>: <файл> (<слой>) импортирует <слой цели> <модуль> мимо <вход>.ts[ и <вход>.ts]: <spec>`;
    - `dependsOn`: `ARC-04: <файл> (<слой>) импортирует <модуль>, которого нет в dependsOn <модуль>`;
    - testing: `TST-07: <файл> (<слой>) импортирует <testing>.ts модуля <модуль> — вход только для тестового кода: <spec>`;
    - вне слоёв: `<ID>: <файл> (<слой>) импортирует файл вне слоёв: <spec>`.

    Файл до спецификатора, спецификатор в конце — регулярные выражения e2e (`:496-502`) остаются верными.

13. **Учебное приложение (5b).**
    - `ExampleArch` — литерал `FrameworkDirs` от `import.meta.dir`: `platform/kernel`, `platform/domain/{m}`, `backend/{m}`, `runners/assembly`; `project: import.meta.dir`, `runners: [runners/cli]`, `entry: 'contract'`. `GenLayout` в `testing` не тянем.
    - `example.app.ts:2-3` → `./todo/contract`, `./users/contract` (как пишет `gen`).
    - Импорты расхождения 7 → `…/todo/index`. Правило `OPEN_TASKS_LIMIT` экспортирует `contract` (D-104), его же отдаёт `index`.
    - В `users/index.ts` — `export type { UserState } from './user/user.state'`.

14. **Слой `screen` (Р-15, ФР-7).**
    - `ScreenProvider.layers()` (5a):
      ```ts
      { name: 'screen', axis: 'runner', rule: 'SCR-02', sees: [{ layer: 'assembly' }, { layer: 'kernel' }, { layer: 'domain', entries: ['public'] }] }
      ```
      Его проверяет `screen.test`: `ScreenArch` чист.
    - Конфиг проверок и приёмочный тест — вне каталога слоя. Варианты:
      - **а (принят):** `screen/screen.arch.ts` → `example/screen.arch.ts`, `{ ...ExampleArch, ...ScreenGraph, layers: { screen: [join(import.meta.dir, 'screen')] } }`; `screen/screen.test.ts` → `example/screen.test.ts`; `screen.graph.ts` остаётся — он видит только корень домена и свой слой. Урок образца совпадает с каркасом: вход графа и `arch-check` лежат в `scripts/`, вне слоёв. Глубокий путь `dmg-core/testing/example/screen/screen.arch` → `…/screen.arch` (D-106 (6) уже ломает глубокие пути; дописать в D-107).
      - б: исключение «тестовому коду слоя можно файлы вне слоёв», а `screen.arch.ts` собирается без `ExampleArch`. Отвергнуто: это исключение в проверке и дубль раскладки (`screen.arch.ts:5` — «раскладка не дублируется»).
      - в: слой — подкаталог `screen/`. Отвергнуто: переносит код образца («место прежнее», «Решено без вопроса» п. 10).

15. **Шаблон `arch-check` (5b)**, `project-files.ts:219-254`:
    ```ts
    { ...<Имя>Graph, entry: 'contract', project: root, layout: layout.dirs(), runners: [join(root, '<runner>')] }
    ```
    Поле `assembly` шаблон больше не берёт. JSDoc: «каталоги слоёв — из `dmg-core.json` (`GenLayout.dirs()`), раннеры-процессы — списком».

16. **Обход проекта** — `SourceScan.projectFiles(root)`: `.ts` под `root`, кроме верхнего `node_modules` и любых путей с сегментом `node_modules`. `Bun.Glob` по умолчанию не берёт скрытые и не идёт по ссылкам на каталоги (`dot`, `followSymlinks` — `false`, `bun-types/bun.d.ts:9301,9315`). Верхний `node_modules` пропускается до обхода, а не фильтром: так его не читаем.

17. **Линтер (5c).**
    - Из `LintDirs` уходят `escapes` и `escapesTitle` (`lint-map.types.ts:46-49`), из строки домена — вторая секция (`lint-map.ts:107-118`), из `single`/`monorepo` — их значения.
    - Комментарий `:82-83` — в настоящем времени: «выход kernel по пути — `arch:check` (D-107)».
    - Резерв имён снимается полностью. Имя `app` зарезервировано по другой причине: его держат отказ `gen module app` и отказ `LayerMap` (решение 3).

18. **`gen module app` (5c)** — `validate.ts`, ветка `kind === 'module'` (`:29-37`): `GenError` `Имя модуля «app» зарезервировано: backend/app — общее реализаций (D-106)`. `--adopt` — тот же отказ.

19. **Роли.** Red-тесты всех частей — `dmg-test-designer` (как в плане), реализация — автор пакета, оба Opus, high.

## Шаги

**5a:**
1. `dmg-test-designer`: «Red-тесты 5a»; запустить, убедиться, что новые падают по ожидаемой причине.
2. Автор: реализация по «Границам 5a», решения 1–9, 11, 12, 14 (только `layers()`), 16.
3. `bun run check`, `bun run e2e`; коммит в репо пакета (оркестратор).

**5b:**
1. `dmg-test-designer`: «Red-тесты 5b» и переписанные тесты по таблице TST-08 (удаления — тем же коммитом).
2. Автор: реализация по «Границам 5b», решения 9, 10, 13–15; документы 5b.
3. `check`, `e2e`, коммит.

**5c:**
1. `dmg-test-designer`: «Red-тесты 5c».
2. Автор: решения 17, 18; документы 5c.
3. `check`, `e2e`, коммит; `verified:` у `guides/project.md` — отдельным коммитом (как `8d0770c`).

**Ревью** (`dmg-reviewer`, Opus, high): diff `a32db36..HEAD` против брифа. Проверяет:
- нет исключений в проверке по видам файлов;
- каждая строка таблицы spec — пара тестов;
- TST-08 по таблице;
- нет утечек в Ф6, Ф7, Ф8.

## Было → станет

### Проверяющие (`src/arch`)

| Было | Станет | Часть |
|---|---|---|
| `AssemblyChecker` (`assembly-checker.ts:28-170`): сборка и раннеры (ARC-07/08), реализация → сборка и раннеры (ARC-06), TST-07 | `LayerChecker` + `LayerMap` + `FRAMEWORK_LAYERS`; файлы удалены | 5a / 5b |
| `DomainEntries` (`domain-entries.ts:8-40`) | шаг 6 решения 4 в `LayerChecker`; файлы удалены | 5b |
| `FileChecker` — импорты ARC-04/06, TST-07 (`file-checker.ts:128-168`) | удалены; `FileChecker` — MAN-01 (todos), MAN-06, MAN-10, ARC-06 «нет `<m>.module.ts`» (`:80-87`) | 5b |
| `ArchApp = GraphApp & { layout: (m) => ModuleLayout, entry?, testing?, root?, runners? }` (`arch-checker.ts:19-25`) | `GraphApp & LayerPlaces` (решение 9) | 5b |
| конструктор `(index, layout?, entry, places, testing, app?, providers?)` (`:40-55`) | `(index, app?)` | 5b |
| `ArchRule` без ARC-02 | + `'ARC-02'` | 5a |
| `GraphProvider { name, version, kinds, contribute, rules? }` | + `layers?(): readonly SourceLayer[]` | 5a |
| `ProviderRuleChecker.verified` — ID правил | ID правил и слоёв, одна карта префиксов | 5a |
| `SourceScan.files(base)` | + `projectFiles(root)` | 5a |

### Учебное приложение и каркас

| Было | Станет | Часть |
|---|---|---|
| `example.arch.ts:14-19`: `layout: (m) => …`, `root`, `runners` | `project`, `layout` (`FrameworkDirs`), `runners` | 5b |
| `screen/screen.arch.ts`: `{ ...ExampleArch, ...ScreenGraph }` | `example/screen.arch.ts` + `layers: { screen: […] }` | 5b |
| `screen/screen.test.ts` | `example/screen.test.ts` (импорты `./screen/…`, `./runners/assembly/…`) | 5b |
| `ScreenProvider`: `rules()` | + `layers()` — слой `screen`, SCR-02 | 5a |
| `example.app.ts`: `./todo`, `./users` | `./todo/contract`, `./users/contract` | 5b |
| шаблон `arch-check`: `layout: (m) => layout.module(m)`, `root: join(root, '<assembly>')` | `project: root`, `layout: layout.dirs()` | 5b |
| карта линтера: домен — белый список + группа выходов; резерв `backend`, `runners` | только белый список; резерва нет | 5c |
| `gen module app` — создаёт модуль | отказ | 5c |

## Сохраняемое поведение

- ID нарушений по случаям:
  - домен ↔ домен мимо входа и вне `dependsOn` — ARC-04;
  - реализация → чужая реализация, сборка, раннер — ARC-06;
  - сборка мимо входов — ARC-07;
  - раннер → реализация и домен мимо входа — ARC-08;
  - `testing` из рабочего кода — TST-07.
- `ArchApp.entry` (по умолчанию `index`) и `ArchApp.testing` (по умолчанию `testing`).
- Тестовый код (D-70): `*.test.ts`, `*.fixture.ts`, `*.test-kit.ts`, `*.repo.fake.ts`, каталоги `tests/`, сам `testing.ts`.
- Внешний модуль: вход между двумя внешними не проверяется, `dependsOn` проверяется. Реализации нет: файлы не сканируются, вход в каталог не проверяется. Сборка видит его каталог свободно.
- Модули — из замыкания `dependsOn` (`DefIndex.from`).
- `FileChecker`: тексты MAN-06/10, ARC-06 «модуль x: нет …module.ts» (`arch-report.test.ts:111-116` сверяет строки) — прежние.
- `reportArchCheck` — формат прежний; `ArchChecker.of` бросает ARC-13 на ID правил с прежним текстом (`arch-checker.test.ts:188-196`); `defsOf`, `todos()`.
- `ArchChecker.of(ExampleArch|ScreenArch)` чист: `arch-checker.test.ts:64-66`, `screen.test`, смоук `consumer-e2e.sh:66-80`.
- Тесты, закрепляющие состав и тексты:
  - `lint-map.test.ts:12-20` (плагины) и `:121-136` (раздел «Карта линтера» называет каждый ID): строка домена остаётся, тест проходит;
  - `SINGLE_FILES` (`project-scaffold.test.ts:25-47`) и `MONOREPO_FILES` (`.monorepo.test.ts:24-55`): путь `scripts/arch-check.ts` прежний;
  - регулярные выражения ARC-07/08 в e2e (`:496-502`);
  - `consumer-e2e.sh:44` (`screen/screen.graph.ts` в tarball — файл остаётся) и `:70` (путь меняется по решению 14);
  - `scripts/docs-check.test.ts` — ссылки после переноса `screen.arch`/`screen.test` правятся в 5b;
  - `example-entry.test.ts` — вход `dmg-core/testing/example` прежний.

  Тестов, перечисляющих `ArchRule` или экспорт `dmg-core/arch`, нет (`rg` по `*.test.ts`).

## Внешние зависимости

- Чужих Def, inbound и адаптеров нет. Новых `dependsOn` нет.
- `gen` уже импортирует типы из `arch` (`layout.ts:3`): `FrameworkDirs` — так же.
- Потребители слома (ничего не правится, треки 2 и 3):
  - u7-school `scripts/domain-arch.ts:35-40` (`layout: (m) => …`, `root`);
  - `dmg-ui` `packages/core/testing/ui-arch.ts` (`{ ...ExampleArch }` — спред продолжит компилироваться);
  - глубокий путь `screen/screen.arch` — в `dmg-ui` не используется (`rg` пуст).

## Red-тесты 5a

`src/arch/layer-checker.test.ts`. Фикстура — временный проект:
- каталоги `kernel/`, `domain/{m}`, `backend/{m}`, `runners/assembly`, `runners/cli`;
- модули `AlphaModuleDef` → `BetaModuleDef` (`arch.fixture.ts`), `entry: 'contract'`;
- чистое дерево по таблице spec: домен → kernel и `beta/contract`; реализация → свой `index` и `contract`, kernel; сборка → `backend/<m>` (`index`), `domain/<m>/contract`, kernel; раннер → сборка, kernel, `contract`.

На каждую строку таблицы видимости spec — разрешённый и запрещённый импорт:

| Строка spec | Разрешено (нет нарушений) | Запрещено → ID |
|---|---|---|
| `kernel` | свои файлы | → домен, реализация, сборка, раннер относительным путём — ARC-02 (риск Ф4 «относительный выход kernel») |
| домен | → kernel; → `beta/contract` (в `dependsOn`); свой модуль глубоко | → реализация, сборка, раннер — ARC-02; → `beta/item/…` — ARC-04 «мимо contract.ts»; `beta` → `alpha` — ARC-04 «нет в dependsOn» |
| `backend/app` | реализация → `backend/app`; сборка → `backend/app`; `backend/app` → kernel, `contract` | `backend/app` → реализация модуля, сборка, раннер — ARC-06; раннер → `backend/app` — ARC-08; домен и kernel → `backend/app` — ARC-02 |
| реализация | → kernel, `backend/app`, свой `index` и `contract`, `beta/contract` | → чужая реализация, сборка, раннер — ARC-06; → свой домен глубоко — ARC-04 (новое, D-107 (4)); → `beta/…` глубоко и вне `dependsOn` — ARC-04 |
| сборка | → `backend/<m>` (вход), `contract`, kernel, `backend/app` | → реализация мимо `index` — ARC-07; → домен мимо `contract` — ARC-07; → раннер — ARC-07 (новое) |
| раннер-процесс | → сборка, kernel, `contract` | → реализация (и её `index`) — ARC-08 (**критерий плана**); → `backend/app` — ARC-08; → домен мимо `contract` — ARC-08 |

Сверх таблицы:
- «каталога `backend/app` нет — проверки молчат» — чистое дерево без `backend/app`, нарушений нет (одним тестом с «чистое дерево — без нарушений»);
- TST-07:
  - тестовый код домена, реализации, сборки и раннера (`.test`, `.fixture`, `.test-kit`, `.repo.fake`, `tests/`, сам `testing.ts`) импортирует `beta/testing` — нет нарушений;
  - рабочий код этих слоёв — TST-07;
  - тестовый код мимо `contract` и `testing` — ARC-04 или ID слоя;
  - `ArchApp.testing: 'fixtures'` — `testing.ts` уже не вход;
- вход из `ArchApp`: `contract` — вход, `index` — мимо; без `entry` — наоборот;
- внешний модуль:
  - `external → external` — вход не проверяется;
  - `external → Def` и `Def → external` — ARC-04;
  - `dependsOn` между внешними — ARC-04;
  - файлы реализации внешнего модуля не сканируются;
  - сборка → реализация внешнего модуля глубоко — нет нарушений;
  - сборка → домен внешнего модуля мимо входа — ARC-07;
- модуль из замыкания `dependsOn` (не корневой) проверяется;
- самый глубокий каталог:
  - реализация внутри каталога сборки — слой `backend`;
  - раннер внутри сборки — `runner`;
  - слой поставщика внутри раннера — слой поставщика;
- модуль домена `kernel` — слой домена, не kernel (риск Ф4);
- модуль `app` в индексе — `Error` (решение 3); каталог слоя вне `project` — `Error`; шаблон по модулям без `{m}` — `Error`;
- корень домена:
  - `<имя>.app.ts` → `alpha/contract` — нет нарушений; → `alpha/…` глубоко — ARC-04; → реализация — ARC-02;
  - сборка → `domain/<имя>.app` — нет нарушений;
- файл вне слоёв:
  - `scripts/x.ts` → домен глубоко — ARC-04; → `testing` из рабочего кода — TST-07; → реализация и сборка — нет нарушений;
  - реализация → `scripts/x` — ARC-06 «файл вне слоёв»;
- пакеты:
  - `node_modules/@acme/be-alpha` — ссылка на `backend/alpha` с `package.json` (`name`, `exports`); раннер → `@acme/be-alpha` — ARC-08;
  - настоящий пакет в `node_modules` проекта — пропуск; цель вне `project` — пропуск;
- место: два раннера `runners/a/src/main.ts`, `runners/b/src/main.ts` различаются путём от `project`;
- слои поставщика:
  - **раннер → реализация — ARC-08 и `screen` → реализация — SCR-02 одним `LayerChecker`** (настоящий `new ScreenProvider(ExampleAppDef, [])`, `layers: { screen: [tmp/screen] }`; критерий плана);
  - объявленный слой без записи в `layers` — ARC-13; ключ `layers` без слоя — ARC-13;
  - `seenBy: [{ layer: 'runner' }]`: раннер → слой поставщика — можно; сборка → он же — ARC-07;
  - отказ (`Error` ARC-13):
    - имя слоя `domain`;
    - один `views` у двух поставщиков;
    - `sees` к `backend`; `seenBy` к `backend-app`;
    - `seenBy` к слою другого поставщика;
    - `sees` к неизвестному слою.

Остальные тесты 5a:
- `src/gen/layout.test.ts`, `dirs()`:
  - по умолчанию — абсолютные `src/platform/kernel`, `src/platform/domain/{m}`, `src/backend/{m}`, `src/runners/assembly`;
  - своя раскладка с ключами — значения ключей;
  - без `kernel` — `Error` с `gen.kernel`; без `assembly` — `Error` с `gen.assembly`.
- `src/arch/provider-rule-checker.test.ts`:
  - ID слоя не по форме — отказ;
  - префикс пакета у слоя — отказ;
  - префикс слоя занят правилом другого поставщика — отказ;
  - ID слоя = ID правила того же поставщика — «объявлено дважды»;
  - правило SCR-01 и слой SCR-02 одного поставщика — можно.
- `src/arch/arch.fixture.ts`: `LayerProvider(name, layers)` — поставщик-фикстура без вклада.

## Red-тесты 5b

- `arch-checker.test.ts`:
  - `:37-44` «с раскладкой» — через `new ArchChecker(index, app)`, `layout` с `{m}`;
  - `:68-79` «пустой домен» — спред полей `ExampleArch`;
  - `:81-117` «вход модуля из приложения» — новый список: появятся `example.app.ts`, файлы вне слоёв (`index.ts`, `screen/*`) с ARC-04, новые тексты;
  - новый «слой поставщика без каталога — ARC-13 в `of()`».
- `ArchChecker.of(ExampleArch)` и `ScreenArch` чисты: красные до правок решения 13.
- `project-scaffold.test.ts:207-224` и `.monorepo.test.ts:263-268`: `project: root`, `layout: layout.dirs()`, `runners: [join(root, '…/cli…')]`; нет `root: join(` и `layout.module`.
- e2e `ArchChecker на monorepo` (`:452-505`):
  - новый `ArchApp`;
  - ссылка `node_modules/@acme/be-probe` → `backend/probe`; `runners/cli/src/probe-runner-be.ts` → `@acme/be-probe` — ARC-08;
  - `platform/domain/src/probe/escape.ts` → `../../../../runners/assembly/src/app` — ARC-02 (выход по пути в настоящем каркасе);
  - ожидание — точный список из четырёх.
- `src/gen/e2e.test.ts:107-127` (`probeApp`) и `arch-report.test.ts:30-49,72-83`: новая форма `ArchApp` — компиляция, без новых случаев.

## Red-тесты 5c

- `lint-map.test.ts`: строка ARC-02 домена — одна секция `imports` (белый список), без группы выходов (`toHaveLength(1)` или `toEqual`).
- `validate.test.ts`: «module: имя app зарезервировано — отказ».
- e2e: удаление случаев выхода по таблице TST-08.

## TST-08 — судьба тестов затронутых файлов

| Тест | Часть | Решение | Что защищал → где покрыто |
|---|---|---|---|
| `assembly-checker.test.ts:76` «чистая раскладка» | 5b | удалить | → `layer-checker.test` «чистое дерево — без нарушений» |
| `:81` «без корня сборки и раннеров — проверять нечего» | 5b | удалить | отменённое поведение: `root` удалён, каталог сборки обязателен (D-107 (1)) |
| `:88` ARC-07 домен мимо входа | 5b | удалить | → «сборка → домен мимо contract — ARC-07» |
| `:96` ARC-07 реализация мимо `index` | 5b | удалить | → «сборка → реализация мимо index — ARC-07» |
| `:107` файлы реализаций внутри корня — не корень | 5b | удалить | → «самый глубокий каталог: реализация внутри сборки» |
| `:117` зависимость через `dependsOn` проверяется | 5b | удалить | → «модуль из замыкания dependsOn проверяется» |
| `:126` внешний: реализация не проверяется, домен — только вход | 5b | удалить | → «сборка → реализация внешнего глубоко — нет; → домен внешнего мимо входа — ARC-07» |
| `:145` ARC-08 импорт реализации — даже `index` | 5b | удалить | → «раннер → реализация (и её index) — ARC-08» |
| `:161` ARC-08 домен мимо входа | 5b | удалить | → «раннер → домен мимо contract — ARC-08» |
| `:172` testing: тестовому коду раннера и корня, рабочему — TST-07 | 5b | удалить | → TST-07 по слоям домен, реализация, сборка, раннер |
| `:187` раннер внутри каталога сборки | 5b | удалить | → «самый глубокий каталог: раннер внутри сборки» |
| `:202` ARC-06 реализация → корень и раннер | 5b | удалить | → «реализация → сборка, раннер — ARC-06» |
| `:221` общий домен, свой и чужой пакет — не дело этой проверки | 5b | удалить | разрешённое → «реализация → kernel, backend/app — можно»; чужая реализация → «реализация → чужая реализация — ARC-06» |
| `:238` без корня — только раннеры | 5b | удалить | отменённое поведение (`root` удалён) |
| `:255` внешний: реализация не проверяется (D-37) | 5b | удалить | → «файлы реализации внешнего модуля не сканируются» |
| `:265` раннеры с одним basename различаются путём | 5b | удалить | → «место — путь от project» |
| `:284` только раннеры — путь от общего предка | 5b | удалить | отменённое: общего предка нет, место от `project` → тест выше |
| `file-checker.test.ts:91` «чистая раскладка» | 5b | переписать | без импорта `../../../beta` (импорты — не дело `FileChecker`) |
| `:126` ARC-04 мимо `index.ts` | 5b | удалить | → «домен → beta глубоко — ARC-04» |
| `:137` вход задаёт приложение (`contract`) | 5b | удалить | → «вход из ArchApp: contract / index» |
| `:183`, `:188`, `:193`, `:198` матрица внешних модулей | 5b | удалить | → те же 4 случая в `layer-checker.test` |
| `:210` модуль вне `dependsOn` | 5b | удалить | → «beta → alpha — ARC-04 нет в dependsOn» |
| `:240`, `:260`, `:276`, `:287` TST-07 (4 теста) | 5b | удалить | → TST-07 в `layer-checker.test` (те же 4 смысла) |
| `:297` ARC-06 импорт чужой реализации | 5b | удалить | → «реализация → чужая реализация — ARC-06» |
| `:330` внешний: реализация и импорты в ней не проверяются | 5b | удалить | импорты → «файлы реализации внешнего не сканируются»; без MAN-10 — `:318` |
| `arch-checker.test.ts:37`, `:68`, `:81` | 5b | переписать | форма `ArchApp` и конструктор; `:81` — новый список |
| `arch-report.test.ts:30-49`, `:72-83` | 5b | переписать | только форма `ArchApp` |
| e2e `SINGLE_VIOLATIONS` `escape-runners.ts`, `escape-backend.ts` (`:151-159`) | 5c | удалить | линтер больше не ловит относительный выход домена (группа снята, D-107) → «домен → реализация, сборка, раннер — ARC-02» (`layer-checker.test`) и e2e `escape.ts` в блоке ArchChecker (5b) |
| e2e `MONOREPO_VIOLATIONS` то же (`:293-301`) | 5c | удалить | то же |

Остаются без изменений: `file-checker.test.ts:55`, `:80` (todos), `:102`, `:112` (MAN-10), `:308`, `:318` (ARC-06 файл модуля, внешний). Перенос `screen.test.ts` число тестов не меняет.

Счёт (база 2093): 5a — около +45; 5b — около −30 (−17 `assembly-checker`, −13 `file-checker`, +1 `arch-checker`, +0 e2e — новые ожидания в том же тесте); 5c — −4 e2e, +1 `lint-map`, +1 `validate`. Это сигнал: итог `pass` по каждой части — в отчёт.

Дубли вне границ: не найдены.

## Риски

- **Обход всего проекта** (решение 16) читает и каталоги данных: у u7-school `data/` — много файлов, хоть и не `.ts`. Время `arch:check` проверить в треке 3; при нужде — не обходить каталоги из `.gitignore` (решение пересматривается там, не здесь).
- **Реальные пути.** `Bun.resolveSync` отдаёт реальный путь, `path.resolve` для относительных — нет. Если `project` лежит за ссылкой (macOS `/var` → `/private/var`), пакеты workspaces не попадут в каталоги. Сейчас работает: Linux, e2e `:495-502`. Не правим.
- **Свои раскладки** с шаблоном домена вида `src/{m}/domain` дают корень домена `src`: всё, что не забрал более глубокий слой, становится доменом. u7-school (`domain/src/{m}`) и каркас не затронуты.
- **Слои поставщика с осью `implementation`** (будущий `fe-app`) решение 7 не ограничивает. Трек 2 проверит, держит ли это «сторона не видит чужую» (передать в `summary.md`).
- **ARC-09** — глоб `runners/*/src/main.ts` по-прежнему исключает и `runners/assembly/src/main.ts`. Риск Ф4 ждал списка раннеров от Ф5, но `ArchApp.runners` biome не видит. Остаётся; кандидат в `summary.md`, не в долг: файла `main.ts` в сборке каркас не создаёт.
- e2e долгий; красный шаг разбирать отдельным `bun test src/cli/scaffold/project-scaffold.e2e.test.ts`, как в Ф4.
- **Риски Ф4 закрываются:**
  - относительный выход kernel — 5a, `layer-checker.test`;
  - модуль домена `kernel` — 5a, тест; резерва нет — 5c;
  - `gen module app` — 5c;
  - группа выходов и резерв — 5c.

## Открытые вопросы

Стратегических нет: цель, сценарии и связи модулей не меняются, слом уже описан в D-106 и D-107. Тактика решена: решения 1–19. Для ревью:
1. Раннер → каталог реализации внешнего модуля теперь ARC-08 (расхождение 10). Переиграть — пропускать цели внешней реализации для всех слоёв; это одна ветка в шаге 6 решения 4.
2. Решение 14: вариант «а». Переиграть на «в» — перенести код образца в подкаталог.
3. `ArchApp.layers` с ключом без слоя — нарушение, а не отказ (решение 7). Переиграть — `Error` в конструкторе `LayerMap`.

## Правила (ID rules.md)

ARC-02, ARC-04, ARC-06, ARC-07, ARC-08, ARC-13, TST-07, MAN-01, MAN-06, MAN-10 (`FileChecker`), CODE-01, CODE-02, CODE-04, TST-05, TST-06, TST-08, TST-09. Решения: D-37, D-45, D-70, D-93, D-97, D-104, D-106, D-107.

## Документы

`bun run docs:impact` по исходникам фазы даёт:
- `docs/concepts/layers.md` (`src/arch/**`);
- `docs/concepts/manifests.md` (`src/graph/**`, `src/arch/**`);
- `docs/guides/graph-extension.md` (`graph-provider.ts`, `provider-rule-checker.ts`, `violation.ts`, `screen/**`);
- `docs/guides/project.md` (`src/cli/scaffold/**`);
- `docs/reference/graph.md` (`src/graph/**`);
- `docs/reference/testing.md` (`src/testing/**`).

По «Что куда» (`docs/index.md:76-84`): правило — `reference/rules.md`; способ сделать слой поставщика — `guides/graph-extension.md`; контракт и слом — `decisions.md`; порт — `reference/graph.md`.

**5b:**
- `guides/graph-extension.md`:
  - новый шаг «Слой исходников» после шага 4: `layers?()` — имя, ось, ID со своим префиксом, `sees`, `seenBy` только к слоям фреймворка; каталоги — `ArchApp.layers`;
  - шаг 5 (`:42`): `{ ...<Имя>Graph, entry, project, layout: layout.dirs(), runners, layers }`;
  - «Образец» (`:52`) и §7 (`:77`): новые пути `screen.arch.ts`, `screen.test.ts`;
  - чеклист: ARC-13 для слоёв;
  - ловушки:
    - имя слоя занято, ребро к реализациям, `seenBy` не на фреймворк — отказ в `ArchChecker.of`;
    - нет каталога — ARC-13;
    - конфиг проверок или вход графа в каталоге слоя → «файл вне слоёв»;
  - `covers:` + `src/graph/source-layer.types.ts`.
- `reference/graph.md:15`: «необязательный `layers?()` — слои исходников для `arch:check` (D-107; ядро не читает)».
- `guides/project.md:38`: строка `scripts/arch-check.ts` — новая форма.
- `reference/naming.md:131-138`: пример `SchoolArch` — `project`, `layout: layout.dirs()`, `runners`.
- `README.md:75`: форма `ArchApp`.
- `guides/app.md:34-35`: `runners` и каталоги из `layout`, не `root`.
- `guides/index.md:25`: `screen.test.ts`.
- `concepts/layers.md:52`: ссылка на `screen.arch.ts` — только путь (остальное — Ф7).

**5c:**
- `reference/rules.md`:
  - «Карта линтера»: строка ARC-02 домена (`:18`) — без «относительного выхода»;
  - абзац резерва (`:36`) заменить на «Выход kernel и домена в реализации, сборку и раннеры по пути, в том числе относительному, — `arch:check` (проверяющий слоёв, D-107); в IDE не подсвечивается»;
  - пробел DOM-01 (`:34`): «из `kernel` приложения — `arch:check` (ARC-02: kernel не видит домен)»;
  - «Проверка»:
    - ARC-02 (`:43`) — `lint (пакеты) + test (arch:check: выход по пути)`;
    - ARC-04 (`:45`) — `test (arch:check) + review (состав contract.ts)`;
    - ARC-06 (`:47`) — `test (arch:check)`;
    - ARC-07/08 (`:48-49`) — прежние;
    - ARC-13 (`:54`) — `test`.
- `guides/project.md:116`: вместо резерва — «модуль `app` — `gen module` отказывает: имя занято общим реализаций `backend/app` (D-106)»; `verified:` — SHA коммита 5c, отдельным коммитом.
- `decisions.md` D-107 «Что сломано»:
  - (5) резерв `backend`, `runners`;
  - в (4) дописать: сборка → раннер; раннер → реализация внешнего модуля; файлы вне слоёв видят модуль домена только через вход, слой → файл вне слоёв — нарушение; `ArchRule` + ARC-02;
  - новый (9): `dmg-core/testing/example/screen/screen.arch` → `…/screen.arch`.

  Итог «что сломано» подводит Ф9.

Не затронуто:
- `concepts/layers.md` по существу и `reference/layers.md` — Ф7;
- `concepts/manifests.md` (`:30,40` верны: `ArchChecker` проверяет и правила поставщиков) — сверка `verified:` в Ф7;
- `reference/testing.md` (`:53` верно: TST-07 в `arch:check`) — Ф7;
- `llms.txt:47` (`{ ...ExampleGraph, layout, … }` верно), скил, роли — Ф8.

Предупреждения `docs:covers` у `concepts/*`, `reference/testing.md`, `reference/graph.md` — хвост до Ф7 (`--strict` — Ф9).

## Критерии приёмки

**5a:**
- `bun run check` и `bun run e2e` зелёные.
- Тесты есть и зелёные: все строки таблицы «Red-тесты 5a», в том числе «раннер → реализация — ARC-08 и `screen` → реализация — SCR-02 одним `LayerChecker`».
- Не подключён: `rg "LayerChecker|LayerMap" src -g '!src/arch/layer-*'` — пусто; `git diff a32db36 -- src/arch/arch-checker.ts src/arch/assembly-checker.ts src/arch/file-checker.ts src/cli src/testing/example/example.arch.ts src/testing/example/screen/screen.arch.ts` — пусто.

**5b:**
- `check` и `e2e` зелёные; `ArchChecker.of(ExampleArch|ScreenArch)` чист (`arch-checker.test`, `screen.test`, смоук `consumer-e2e.sh`).
- `rg "AssemblyChecker|AssemblyPlaces|DomainEntries" src docs -g '!docs/decisions.md'` — пусто; файлы `assembly-checker*`, `domain-entries*` удалены.
- `rg "imports\(" src/arch/file-checker.ts` — пусто.
- `rg "layout\.module\(m\)|root: join" src/cli/scaffold docs README.md` — пусто.
- e2e ArchChecker на monorepo: ARC-07, ARC-08 (мимо `contract`), ARC-08 (`@acme/be-probe`), ARC-02 (выход домена по пути).
- У каждого прежнего теста ARC-04/06/07/08 и TST-07 — строка таблицы TST-08.
- `bun run docs:covers` без новых предупреждений у `guides/graph-extension.md`.

**5c (итог фазы):**
- `check` и `e2e` зелёные: оба профиля, `init` → `gen module|aggregate|uc` → `call` → `check` проекта.
- `rg "escapes|escapesTitle" src` — пусто; `rg -n "зарезервирован" docs/reference/rules.md docs/guides/project.md` — только имя `app`.
- Тесты «`gen module app` — отказ» и «строка ARC-02 домена — одна секция».
- Столбец «Проверка» ARC-02/04/06/13 — по разделу «Документы».
- Удаления — по таблице TST-08; итог `pass` и разница с базой 2093 — в отчёт.

## Отчёты

### Red-тесты 5a (`dmg-test-designer`, Opus high)

- Файлы: `src/arch/layer-checker.test.ts` (новый, 67), `provider-rule-checker.test.ts` (+5, один — страж SCR-01 + SCR-02, зелёный сразу), `src/gen/layout.test.ts` (+4 `dirs()`), `arch.fixture.ts` — `LayerProvider(name, layers, rules?)`.
- Red (гейт оркестратора): `bun test src/arch src/gen` — 443 pass, 9 fail, 1 error (`layer-checker.test.ts` — нет модулей). После реализации ожидается 2169 pass.
- Порядок нарушений: по пути файла от `project`, внутри файла — по импортам, у одного импорта вход раньше `dependsOn`. Импортёр вне слоёв — метка `(вне слоёв)`.
- Сверх брифа (по его решениям): раннер → реализация внешнего — ARC-08; реализация → реализация внешнего — ARC-06; отказ «раннер = сборка»; `entries` к слою не по модулям; `sees` к слою другого поставщика; состав `FRAMEWORK_LAYERS`. `LayerMap` напрямую не тестируется — отказы через `LayerChecker`.
- Точные тексты нарушений и отказов — в тестах (решение 12 зафиксировано тестами).

### Автор пакета (Opus high), 5a — `dmg-core@ec9dc13`

- Green (гейт оркестратора): `check` 2169 pass / 0 fail / 177 файлов (2093 + 76); `e2e` ok. `docs:covers` — два прежних предупреждения (`graph-extension.md` — 5b, `reference/graph.md` — Ф7).
- Критерий «не подключён»: `rg "LayerChecker|LayerMap" src -g '!src/arch/layer-*'` пуст; diff по `arch-checker.ts`, `assembly-checker.ts`, `file-checker.ts`, `src/cli`, `example.arch.ts`, `screen.arch.ts` пуст.
- Red-тесты не менялись.
- Доопределено (тестами не закреплено): ARC-13 из `LayerMap.issues` идут в отчёте первыми; `OUTSIDE_ACCESS` (решение 5) и `IMPLEMENTATION_LAYERS` (решение 7) — данные в `framework-layers.ts`; лишние отказы `LayerMap` — слой объявлен поставщиком дважды, `{m}` у слоя поставщика не по модулям; у слоя поставщика по модулям корня нет (корень только у домена); сверка ID — внутренний класс `ProviderIds` в `provider-rule-checker.ts`.

### Red-тесты 5b (`dmg-test-designer`, Opus high)

- Файлы: удалён `assembly-checker.test.ts` (−17); переписаны `file-checker.test.ts` (−13 импортных, по строкам TST-08 → `layer-checker.test`), `arch-checker.test.ts` (+1 ARC-13 в `of()`), `arch-report.test.ts`, `project-scaffold{,.monorepo,.e2e}.test.ts`, `gen/e2e.test.ts`; перенос `example/screen/screen.test.ts` → `example/screen.test.ts`; `consumer-e2e.sh:70` → `dmg-core/testing/example/screen.arch`.
- Red (гейт оркестратора): `bun test` — 2116 pass / 15 fail / 1 error (нет `./screen.arch`); падения — старая форма `ArchApp` (`this.layout` — функция), старый шаблон arch-check, `@see` на удалённый тест и ссылка `graph-extension.md` на старый путь. Ожидания проверены на копии с наброском реализации (`tsc` чист, 2137 + 3 теста документов). После реализации ожидается 2140 pass.
- Отклонения от брифа: «пустой домен» — каталоги `/нет/…` из фикстуры `nowhere`, а не поля `ExampleArch` (иначе реализации todo/users вне слоёв → ARC-07); пути ARC-06 в отчётах — из шаблона `layout` (`/нет/домена/broken/broken.module.ts`); 14 импортов расхождения 7 оставлены автору (решение 13, одним куском); e2e на monorepo — точный список из четырёх, `@acme/be-probe` — ссылкой `node_modules/@acme/be-probe` → `backend/probe`.
- Страж `ArchChecker.of(ExampleArch)` чист сейчас; при подключении без решения 13 — 16 нарушений (14 импортов + 2 из `example.app.ts`).

### Автор пакета (Opus high), 5b — `dmg-core@bea5bea`

- Green (гейт оркестратора): `check` 2140 pass / 0 fail / 176 файлов; `e2e` ok (смоук через `dmg-core/testing/example/screen.arch`). Red-тесты не менялись.
- `docs:covers` после коммита: предупреждения `graph-extension.md` и `reference/graph.md` сняты; новые — `concepts/reading-a-module.md`, `concepts/rule-placement.md` (задеты 14 правок импортов `backend/todo/**`, текст сверен — импортов не описывает); прежние — `concepts/manifests.md`, `reference/testing.md`. Всё `concepts/*` и `testing.md` — на сверку `verified:` в Ф7.
- Критерии: `rg "AssemblyChecker|AssemblyPlaces|DomainEntries" src docs -g '!docs/decisions.md'` пуст; `rg "imports\(" src/arch/file-checker.ts` пуст; `rg "layout\.module\(m\)|root: join"` находит только проверки отсутствия в `project-scaffold{,.monorepo}.test.ts`.
- Доопределено (тестами не закреплено): `ProviderRuleChecker` строится раньше `LayerChecker` (неверный ID — отказ до разбора мест слоёв); шаблон `layout` → `ModuleLayout` для `FileChecker` — приватный статический `ArchChecker.modules(dirs)`; наружу из `dmg-core/arch` — только тип `FrameworkDirs`, `LayerPlaces` не экспортируется; слитые импорты из одного модуля (`{ TaskAr, type TaskState }`).
- `decisions.md` (D-107, в т. ч. пункт о глубоком пути `screen.arch`) — в 5c.

### Red-тесты 5c (`dmg-test-designer`, Opus high)

- Файлы: `lint-map.test.ts` — тест «домен: сообщение называет kernel приложения» переписан в «домен: одна секция — белый список с kernel приложения, без группы выходов» (`toEqual` строки ARC-02; +0 вместо +1 брифа — без дубля); `validate.test.ts` — «module: имя app зарезервировано — отказ, и с --adopt» (`toBe` текста решения 18); `project-scaffold.e2e.test.ts` — удалены `escape-runners.ts`, `escape-backend.ts` в `SINGLE_VIOLATIONS` и `MONOREPO_VIOLATIONS` (−4, покрыто `layer-checker.test` «домен → реализация, сборка, раннер — ARC-02» и e2e `escape.ts` 5b).
- Red (гейт оркестратора): `bun test` — 2135 pass / 2 fail (оба red по существу: вторая секция `escapes`; нет отказа). После реализации ожидается 2137 pass.

### Автор пакета (Opus high), 5c — `dmg-core@b1d3f9a`, `verified:` — `068c795`

- Green (гейт оркестратора): `check` 2137 pass / 0 fail / 176 файлов; `e2e` ok. Итог фазы: 2093 → 2137 (5a +76, 5b −29, 5c −3). Red-тесты не менялись.
- `docs:covers`: пять прежних предупреждений на Ф7 (`concepts/manifests.md` ×2, `concepts/reading-a-module.md`, `concepts/rule-placement.md`, `reference/testing.md`); у `guides/project.md` — нет.
- Критерии: `rg "escapes|escapesTitle" src` пуст; «зарезервирован» в `rules.md`/`project.md` — только `project.md:116` про `app`; остатков «относительного выхода» и резерва `backend`, `runners` вне `decisions.md` нет.
- Сверх брифа: `reference/naming.md:102` — отказ `gen module app` в справочнике генератора; D-107 (9) упоминает и перенос `screen.test.ts` (входит в tarball); D-107 (4) дополнен новыми нарушениями ARC-07/08/04/TST-07.

### Ревью (`dmg-reviewer`, Opus high), `a32db36..068c795`

Итог: фаза по брифу, TST-08 соблюдён (17 + 13 + 4 удалённых теста сверены — поведение покрыто `layer-checker.test` или отменено). Замечания и решения оркестратора:

| sev | суть | решение |
|---|---|---|
| error | `LayerChecker` сравнивает пути с сырой строкой `project`, а `LayerMap` — с `resolve(project)`: `project` с `/` на конце, относительный или `.` — 0 нарушений вместо 23 | править: нормализовать в `LayerMap`, тест |
| warn | ID слоя в общей `ProviderIds` — два слоя поставщика с одним ID получают отказ, хотя у фреймворка это норма (ARC-02, ARC-06); решение 8 запрещает только совпадение с ID правила | править: ID слоёв сверять с ID правил, не между собой |
| warn | доступ к `domain` без `entries` — `testing` чужого модуля из рабочего кода проходит (TST-07 «нигде») | править: вход `testing` проверяется независимо от `entries` |
| warn | ветки `LayerMap` без тестов: слой поставщика `perModule`, отказ «`{m}` только у слоя по модулям», «объявлен дважды» | править: тесты |
| warn (TST-08) | `arch-checker.test.ts:101` перечисляет 23 файла образца — дубль юнита | свести к проверке проводки `entry` |
| note (TST-08) | `arch-checker.test.ts:245` ARC-13 в `of()` — дубль `layer-checker.test.ts:846`, проводку держит `screen.test.ts:160` | удалить |
| warn | `decisions.md:43` D-107: «слой по модулям» вместо «модуль домена» | править |
| note | `layers: { screen: [] }` — тихий пропуск | править: пустой список = нет каталога (ARC-13) |
| note | `Р-15` (ID spec трека) в коде пакета, CODE-04 | убрать ID |
| note | `graph-extension.md` шаг 5 — поля `SourceLayer`/`LayerAccess` не описаны | дописать |
| note | несуществующий `project` — пустой обход без сигнала | не править: на нём фикстура `nowhere`; при ненужности — Ф7 |
| note | подстановка `{m}` трижды (`arch-checker`, `layer-map`, `gen/layout`) | не править (рефакторинг без пользы для поведения) |
| note | ARC-08: раннер → другой раннер-процесс свободен (один слой `runner`), не регресс | на Ф7: решить «раннеры не видят друг друга» (GR-01) или строка в D-107 |
| вне границ | `concepts/layers.md:50` устарел; `reference/layers.md` без таблицы видимости, а D-107 ссылается на него | Ф7 |

Открытые вопросы брифа 1–3 — рекомендация ревьюера «оставить» по всем трём (ARC-08 для раннера → реализация внешнего; решение 14 «а»; ключ без слоя — нарушение). Принято.
Кандидат в машинную проверку: CODE-04 — ID требований spec (`Р-NN`) в коде пакета (второй случай, прецедент `domain-ids.test.ts`).

### Правки ревью (автор пакета, Opus high) — `dmg-core@056ffd0`; повторное ревью

- Все принятые пункты сделаны по TDD (red до правки: `[]` вместо нарушений или отказ «объявлен дважды»); ветки `LayerMap` (perModule, `{m}` не по модулям, слой дважды) — тесты сразу зелёные, код верен. `ProviderIds` — `rule()`/`layer()`; `undeclared` — `Object.hasOwn`.
- Гейт оркестратора: `check` 2144 pass / 0 fail; `e2e` ok. `docs:covers` — добавилось `concepts/layers.md` (Ф7).
- Повторное ревью: все 9 пунктов закрыты, новых error/warn нет; 3 note — на Ф7 (текст отказа «объявлен дважды» при совпадении с ID правила; D-107 (6) про пустой список; `graph-extension.md:52`).
