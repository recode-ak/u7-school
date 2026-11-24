# Бриф среза: dmg-core / фаза 1 — слой по модулям поставщика и свой вход слоя

Spec: Р-3 (а, б), стыки С-1, С-2, С-6, ФР-1, критерий 1. План: «Фаза 1», «Решено без вопроса» п. 2–4. Репо `~/dev/tools/dmg/dmg-core`, база `0d16cd6` (`v0.7.0`). Базовая линия: 2193 pass / 0 fail / 179 файлов, `e2e` — ok. Черновик — `dmg-tech-lead` (Opus, high), 2026-11-24.

## Решения оркестратора по вопросам брифа

Тактические, по рекомендациям `dmg-tech-lead` (дёшево переиграть до тега `0.8.0`):

- **Т-1.** Р-3 в–е (отступление через долг, проект без домена, ARC-16 в `single`, фикстура `Monorepo`) — отдельное решение `D-111` в фазе 2; `D-110` закрывается в фазе 1. Строка плана 2b — «"Что сломано" в `D-111`».
- **Т-2.** Режим `others: 'none'` (R4) — на игрушечном поставщике; остальное — на образце `screen`. Настоящая форма «канал → свой `logic`» — учебный проект фаз 7–8.
- **Т-3.** Каталог по шаблону `{m}` без модуля (`screen-code/ghost/`, `backend/ghost/`) — нарушение ARC-13 «каталог по шаблону слоя без модуля», задача фазы 2 (меняет и слои фреймворка → строка «Что сломано» в `D-111`).
- **Т-4.** Исполнение образца — соседний каталог `screen-code/{m}` (оси не смешаны); `covers`, `llms.txt`, `README.md` — правки 2b.

## Расхождения spec/plan с кодом

1. **С-2, «свой вход слоя (вместо единого `ArchApp.entry`)».** Вход `public` для любого слоя сейчас — `ArchApp.entry` (`src/arch/layer-checker.ts:36`, `:141`); у домена своего входа нет, его задаёт проект (`contract`). «Вместо» = «вход слоя-цели, без него — `ArchApp.entry`»; `ArchApp.entry` остаётся входом по умолчанию.
2. **Чужой модуль того же слоя ссылкой слоя на себя в `sees` — «уже работает».** Механизм есть (`sameLayer` для чужого модуля → `false`, затем доступ к своему слою, `layer-checker.ts:87-116`), но вход — из `ArchApp.entry`, явного теста нет. Закрывает R5.
3. **«`dependsOn` к таким слоям не применяется».** Молчаливый пропуск запрещён мандатом → отказ сборки проверок ARC-13 (Б-3).
4. **Критерий 1 spec — «только свой модуль» на образце `screen`.** Режиму нужны два слоя по модулям, у `screen` после раздела — один. См. Т-2.
5. **Red-тесты «`layer-map` и `layer-checker`».** Файла `layer-map.test.ts` нет: `LayerMap` проверяется через `src/arch/layer-checker.test.ts` (`@see` в `layer-map.ts:17`) — новые тесты туда же.
6. **Код экрана видит сборку.** `tasks-screen.ts:8`, `:23` импортируют тип `ExampleCallerResolver` из `runners/assembly`; исполнение на оси реализаций сборку видеть не может (D-106, ARC-06) → резолвер структурным типом.
7. **Документы фазы 1.** Тест-контракт «ссылки живые» (`scripts/docs-check.test.ts:244-254`) упадёт при переезде `tasks-screen.ts` (ссылка `docs/guides/graph-extension.md:64`) → ссылка правится в фазе 1.
8. **D-106…D-109 называют трек** («Трек `dmg-core-axes` u7-school», `docs/decisions.md:40, 54, 68, 82`) — расходится с правилом «документы `dmg-core` не ссылаются на трек». `D-110` — без трека; старые записи вне границ среза (кандидат на правку в 2b).
9. **`own` и `entries` «по имени модуля»** — уже так (`layer-checker.ts:136-138`); нужен только структурный тип модуля.

## Границы

**Трогаем** (всё в `dmg-core`):
- `src/graph/source-layer.types.ts`, `src/graph/index.ts` (экспорт `LayerOthers`);
- `src/arch/layer-map.ts`, `layer-map.types.ts`, `layer-checker.ts`, `layer-checker.types.ts` (только JSDoc у `entry`), `framework-layers.ts`, `provider-rule-checker.ts`;
- тесты `src/arch/layer-checker.test.ts`, `src/arch/provider-rule-checker.test.ts`;
- образец: `src/testing/example/screen/screen-provider.ts`; `screen/tasks-screen.ts` → `screen-code/tasks/tasks-screen.ts`; новый `screen-code/tasks/tasks-screen.types.ts`; `screen.arch.ts`, `screen.test.ts` (импорты);
- `docs/decisions.md` (`D-110`, пометка у D-107), `docs/guides/graph-extension.md` (только ссылки на переехавший файл).

**Не трогаем:**
- `unit-checker.ts`, `file-checker.ts`, `arch-checker.ts`, `debt-checker*`, `monorepo.fixture*` — фаза 2 (Р-3 в–е). `unit-checker.ts:228-232` (`title`) читает только `module.name` — совместим со структурным типом.
- `rules.md`, `reference/layers.md`, `concepts/layers.md`, текст шагов `graph-extension.md`, `llms.txt`, `README.md` — фаза 2b.
- `version` в `package.json`; `dmg-ui`; u7-school.

**Запрет:** новых упоминаний `dmg-ui` в `dmg-core` нет; документы не ссылаются на трек, фазы и `conductor/`.

**Долг:** записей в `debt.md` срез не гасит и не добавляет; временных мостов нет.

## Решения брифа

- **Б-1. Форма `SourceLayer`.** `perModule?: true | readonly string[]`: `true` — модули `AppDef` (как сейчас), список — имена модулей поставщика. Новое `entry?: string` — вход модуля слоя для чужого кода. Отвергнуто: отдельное `modules` рядом с `perModule`; поле `module` с объектами, похожими на `ModuleDef`.
- **Б-2. Режим доступа — `LayerAccess.others?: 'none' | 'dependsOn'`, заменяет `dependsOn?: boolean`.** «Какие чужие модули слоя-цели видны»: `'none'` — только свой модуль; `'dependsOn'` — прежнее `dependsOn: true`; без поля — любой чужой модуль через `entries`. Отвергнут флаг `ownOnly` рядом с `dependsOn` (противоречивое `true/true`). Потребителей `dependsOn` в `dmg-ui` и u7-school нет (проверено поиском).
- **Б-3. Отказы сборки проверок ARC-13** (`LayerMap.verifyEdges`, только слои поставщика, по `sees` и `seenBy`):
  - `others` на ребре, где хоть один слой не по модулям;
  - `others: 'dependsOn'`, где хоть один слой по модулям поставщика (список имён);
  - имя модуля поставщика — не сегмент пути (пустое, с `/`, `\`, `{`, `}`, `.` или `..`) или повторено;
  - `entry` — не имя файла без расширения (пустое, с `/`, `\`, `.`).
  Отвергнуто: молча пропускать `dependsOn`.
- **Б-4. Структурный `LayerPlace.module`** — `LayerModule = { name; external?; dependsOn? }`. Модуль `AppDef` — как есть (`AnyModuleDef` подходит структурно), модуль поставщика — `{ name }`: одноимённый модуль `AppDef` не передаёт ему `external` (D-37) и `dependsOn`. Модуль `AppDef` не из списка каталога слоя не получает.
- **Б-5. Вход `public`** → `to.layer.entry ?? ArchApp.entry`; `index` — как прежде, имени слоя не требует.
- **Б-6. Нарушение `others: 'none'`** — одно, с ID доступа или слоя-импортёра; вход чужого модуля при этом не проверяется. Текст: `<файл> (<слой>) импортирует <слой-цель> <модуль> — виден только свой модуль: <spec>`.
- **Б-7. ID доступа (`LayerAccess.rule`)** сверяется в `ProviderRuleChecker.verified` тем же `ProviderIds.layer`, что и ID слоя (`provider-rule-checker.ts:75-82`, `:110-113`): форма, префикс пакета, чужой префикс, совпадение с ID правила; в `sees` и в `seenBy`.
- **Б-8. Раздел образца `screen`.**
  - Описание — слой `screen`: ось `platform`, `SCR-02`, не по модулям, видит `kernel` и `domain` (`entries: ['public']`), сборку — нет. Каталог `screen/` прежний: вид Def, типы, виды, поставщик, правило, сессия `ScreenSession`, манифест `tasks.screen.ts`, вход графа `screen.graph.ts`.
  - Исполнение — слой `screen-code`: ось `implementation`, `SCR-03`, `perModule: this.screens.map((s) => s.name)` (модуль = экран), `entry: 'public'`; видит `screen`, `kernel`, `domain` (`entries: ['public']`) и себя (`{ layer: 'screen-code', entries: ['public'] }`). Каталог `screen-code/{m}`.
  - `TasksScreen` → `screen-code/tasks/`; резолвер — структурный `TasksScreenCallers` (`resolve(uuid: string, trace: Trace): Promise<Result<PersonCaller<ExampleUser>, DelegationDenied>>`) в `tasks-screen.types.ts` (CODE-01).
  - Сессия остаётся в описании: в образце классы поставщика — его «пакет», у потребителя он из npm и слоями не проверяется — пишется в JSDoc `screen-provider.ts`.
  - Отвергнуто: модуль экрана полем `module` у `ScreenDef` или `ScreenModuleDef`; исполнение внутри описания (`screen/code/{m}`, Т-4).
  - Пути `screen/screen-provider`, `screen/tasks.screen`, `screen/screen.graph`, `screen.arch` и конструктор `ScreenProvider` прежние: глубокие импорты `dmg-ui` (`packages/core/src/graph/ui-graph-provider.test.ts:13-14`) и `e2e` (`scripts/consumer-e2e.sh:41-44`, `:70`) не ломаются.
- **Б-9. `D-110` закрывает Р-3 а, б** — текст ниже. В конец D-107 (`docs/decisions.md:42-54`) — пометка: «*Уточнено D-110:* `{m}` — и по модулям поставщика; вход `public` — свой у слоя; `dependsOn: true` → `others: 'dependsOn'`.»
- **Б-10. Документы фазы 1** — только `D-110`, пометка D-107 и ссылки `graph-extension.md` на `screen-code/tasks/tasks-screen.ts`. Остальное — 2b.

## Шаги

1. **`dmg-test-designer`** (Opus, high) — тесты R1–R18 и переписка двух существующих (см. «Судьба тестов»). `bun test src/arch src/testing/example` — красный. Ожидаемая причина: список в `perModule` ≠ `true` → отказ «`{m}` только у слоя по модулям» (`layer-map.ts:180-189`); `others`, `entry` и ID доступа не читаются.
   - **`src/arch/layer-checker.test.ts`**, `describe('LayerChecker: слой по модулям поставщика')`:
     - R1 `perModule списком: каталог на каждое имя поставщика, чужой модуль того же слоя — ID слоя`
     - R2 `perModule списком: модуль AppDef не из списка каталога слоя не получает — файл вне слоёв` (`pages/beta/x.ts` → `domain/beta` мимо входа — ARC-04 «вне слоёв»)
     - R3 `модуль поставщика с именем внешнего модуля AppDef — не внешний: файлы обходятся` (`externals(true, false)`, слой на оси реализаций, `pages/alpha` → раннер — `TOY-02`)
     - R4 `others: 'none' — свой модуль слоя-цели любой файл, чужой — «виден только свой модуль»` (игрушечный поставщик, Т-2)
     - R5 `чужой модуль того же слоя — ссылкой на себя через entry слоя, а не ArchApp.entry` (`../b/public` — можно; `../b/contract`, `../b` — «мимо public.ts»)
     - R6 `образец screen: исполнение видит описание и чужой экран через public.ts, сборку — нет; описание не видит исполнение` (`new ScreenProvider(ExampleAppDef, [TasksScreenDef, <локальный card>])`, каталоги `screen` и `screen-code/{m}` во временном проекте)
   - **Тот же файл**, `describe('отказ сборки проверок (ARC-13)')`:
     - R7 `others: 'dependsOn' к слою по модулям поставщика`
     - R8 `others: 'dependsOn' у слоя по модулям поставщика к домену`
     - R9 `others к слою не по модулям`
     - R10 `имя модуля поставщика — не сегмент пути`
     - R11 `модуль поставщика дважды`
     - R12 `entry слоя — не имя файла без расширения`
   - **`src/arch/provider-rule-checker.test.ts`**, `describe('ProviderRuleChecker: ID доступа слоя поставщика (ARC-13)')`:
     - R13 `ID доступа не по форме — отказ`
     - R14 `префикс пакета у доступа — отказ` (`rule: 'ARC-04'` у доступа к `domain`)
     - R15 `префикс доступа занят правилом другого поставщика — отказ`
     - R16 `ID доступа совпал с ID правила того же поставщика — отказ`
     - R17 `ID доступа в seenBy сверяется так же`
     - R18 `ID доступа со своим префиксом — допустимо, как у слоя`
   - **Ожидаемые тексты** (окончательную форму фиксирует тест, автор подстраивается):
     - R7–R12: `ARC-13: слой <имя> поставщика <p> — <sees|seenBy> к <слой> с others: оба слоя должны быть по модулям`; `… с others: 'dependsOn': у модулей поставщика нет dependsOn`; `… — модуль «<имя>» не имя каталога`; `… — модуль <имя> дважды`; `… — entry «<имя>» не имя файла без расширения`;
     - R13–R17: `ARC-13: доступ <sees|seenBy> <слой> слоя <имя> поставщика <p>` + окончания как у слоя (`— ID <id> не по форме <ПРЕФИКС>-<NN>`, `— префикс ARC занят правилами пакета dmg-core`, `— ID <id> объявлен дважды`); чужой префикс — прежний `ARC-13: префикс <P> у двух поставщиков — <a> и <b>`.
2. **Автор пакета** (`general-purpose`, Opus, high), по порядку:
   1. Типы (`source-layer.types.ts`, `layer-map.types.ts`), экспорт `LayerOthers` из `src/graph/index.ts`; `FRAMEWORK_LAYERS`: `dependsOn: true` → `others: 'dependsOn'` (`framework-layers.ts:21`, `:41-43`).
   2. `LayerMap`: отказы Б-3 в `verifyEdges` (`layer-map.ts:96-115`); `addProvided` (`:173-190`) — список даёт места `{ name }`, `true` — модули `AppDef`.
   3. `LayerChecker`: «слой по модулям» — по `perModule !== undefined` (`layer-checker.ts:112`, `:131`); `public` → `to.layer.entry ?? this.entry` (`:141`); `dependsOn()` (`:172-196`) → `others()` с ветками `'none'` и `'dependsOn'`; JSDoc `LayerPlaces.entry` (`layer-checker.types.ts:20`): «по умолчанию для слоёв без своего `entry`».
   4. `ProviderRuleChecker.verified`: ID доступа (Б-7).
   5. Образец (Б-8): перенос файла — `git mv`; `ScreenArch.layers` — два ключа, импорты в `screen.test.ts`, JSDoc с `D-110`.
   6. Документы (Б-9, Б-10).
   7. `bun run check` и `bun run e2e`.
   Генератора для этих файлов нет — правка по образцу; комментарии — CODE-04.
3. **`dmg-reviewer`** (Opus): сверка с брифом, мандат (нет второго механизма, нет тихого пропуска), упоминаний `dmg-ui` нет.

## Было → станет

**Типы `dmg-core/graph` (`src/graph/source-layer.types.ts:8-37`)**

| Было | Станет |
|---|---|
| `LayerEntry = 'public' \| 'index'`; `public` — `ArchApp.entry` | тип прежний; `public` — `entry` слоя-цели, без него — `ArchApp.entry` |
| `LayerAccess.dependsOn?: boolean` | `LayerAccess.others?: LayerOthers`, `type LayerOthers = 'none' \| 'dependsOn'`; без поля — любой чужой модуль через `entries`; оба слоя ребра по модулям |
| `LayerAccess.rule?: string` — не сверяется | префикс сверяется (ARC-13, Б-7) |
| `SourceLayer.perModule?: boolean` | `perModule?: true \| readonly string[]` |
| — | `SourceLayer.entry?: string` — вход модуля слоя для чужого кода, имя файла без расширения |

**Внутренние типы и классы `src/arch`**

| Было | Станет |
|---|---|
| `LayerPlace.module?: AnyModuleDef` (`layer-map.types.ts:9`) | `module?: LayerModule`, `type LayerModule = { readonly name: string; readonly external?: boolean; readonly dependsOn?: readonly { readonly name: string }[] }` |
| `LayerMap.addProvided` — `{m}` по `index.modules` | `true` — по `index.modules`; список — по именам поставщика, место `{ name }` |
| `LayerMap.verifyEdges` — рёбра к реализациям, `seenBy`, неизвестный слой | плюс отказы Б-3 |
| `LayerChecker.dependsOn()` | `LayerChecker.others()`: `'none'` — чужой модуль = нарушение (Б-6); `'dependsOn'` — прежняя проверка |
| `LayerChecker.entryOf`: `public` → `this.entry` | `public` → `to.layer.entry ?? this.entry` |
| `ProviderRuleChecker.verified` — ID правил и слоёв | плюс ID доступа в `sees` и `seenBy` |
| `FRAMEWORK_LAYERS`: `dependsOn: true` | `others: 'dependsOn'`; состав, оси, ID прежние |

**Образец `src/testing/example`**

| Было | Станет |
|---|---|
| `screen-provider.ts:61-75`: один слой `screen`, ось `runner`, `SCR-02`, видит `assembly`, `kernel`, `domain` (public) | `screen`: ось `platform`, `SCR-02`, видит `kernel`, `domain` (public). `screen-code`: ось `implementation`, `SCR-03`, `perModule` — имена экранов, `entry: 'public'`, видит `screen`, `kernel`, `domain` (public) и `screen-code` (public) |
| `screen/tasks-screen.ts`, резолвер `ExampleCallerResolver` из сборки | `screen-code/tasks/tasks-screen.ts`, резолвер `TasksScreenCallers` из `tasks-screen.types.ts` |
| `screen.arch.ts:15`: `layers: { screen: [<screen>] }` | `layers: { screen: [<screen>], 'screen-code': [<screen-code>/{m}] }` |
| `screen.test.ts:24`: `./screen/tasks-screen` | `./screen-code/tasks/tasks-screen` |

## Текст D-110

Вставляется в `docs/decisions.md` после D-109, перед `## Доменный API`.

```markdown
**D-110. Слой поставщика по своим модулям: имена модулей, свой вход, «только свой модуль».** Версия `0.8.0`. Уточняет D-107.
- **Слой по модулям поставщика.** `SourceLayer.perModule` — `true` (по модулям `AppDef`, как у домена и реализаций) или список имён модулей, которые называет поставщик из своих Def; `{m}` в каталогах `ArchApp.layers` раскрывается по этому списку. Модуль поставщика — только имя: `external` и `dependsOn` у него нет, одноимённый модуль `AppDef` своих свойств ему не передаёт; модуль `AppDef`, которого нет в списке, каталога слоя не получает. Имя модуля — один сегмент пути без повторов, иначе отказ сборки проверок (ARC-13). `own` и `entries` сверяют модули по имени.
- **Свой вход слоя.** `SourceLayer.entry` — имя файла входа модуля слоя для чужого кода: доступ `public` ведёт на `<entry>.ts` слоя-цели, без `entry` — на `ArchApp.entry` (вход модуля домена, `contract`). Вход для своего пакета — `index`, как прежде.
- **Какие чужие модули видны — `LayerAccess.others`.** `'none'` — только свой модуль (любой файл или `own`), импорт в чужой — нарушение с ID доступа; `'dependsOn'` — чужой модуль только из `dependsOn` импортёра (ARC-04); без поля — любой чужой модуль через `entries`. Оба слоя ребра — по модулям, `'dependsOn'` — только между слоями по модулям `AppDef`: у модулей поставщика нет `dependsOn`. Иначе — отказ сборки проверок (ARC-13), а не тихий пропуск.
- **Чужой модуль того же слоя** — ссылкой слоя на себя в `sees`, с `entries: ['public']` — через вход слоя; без ссылки — нарушение с ID слоя.
- **ID доступа** (`LayerAccess.rule` в `sees` и `seenBy`) сверяется, как ID слоя (ARC-13): форма, префикс пакета, префикс другого поставщика, совпадение с ID правила.
- **Образец** — учебный поставщик `screen`. Описание — слой `screen` на оси платформы приложения: вид Def, поставщик, правило, сессия и манифесты экранов; идёт в граф. Исполнение — слой `screen-code` на оси реализаций по модулям поставщика: модуль — экран, каталог `screen-code/<экран>`, вход `public`, правило `SCR-03`.
- *Сценарии:* GR-01 — модули поставщика не видят внутренностей друг друга: чужой модуль — только через вход слоя, поэтому модуль поставщика выносится так же, как пакет реализации модуля, а границу держит один проверяющий слоёв (D-107). GR-02 — описание поставщика лежит на оси платформы приложения, исполнение — на оси реализаций: граф строится без исполнения, и исполнение пишется по тем же манифестам иначе.
- *Цена:* поставщик называет свои модули в `layers()`; проект пишет шаблон `{m}` на каждый слой поставщика по модулям; у модулей поставщика нет `dependsOn` — граница между ними держится только входом слоя; у учебного поставщика на слой и каталог больше.
- *Отвергнуто:* поставщик передаёт объекты, похожие на `ModuleDef` (с `dependsOn`), — второй граф связей модулей рядом с графом поставщика. «Только свой модуль» двумя слоями на модуль — число слоёв растёт с числом модулей, а каталоги перечисляет проект. Флаг «только свой модуль» рядом с `dependsOn: boolean` — два поля об одном и противоречивое сочетание. Один `ArchApp.entry` на все слои — вход модуля домена и вход модуля поставщика — разные файлы. Отдельное поле для чужого модуля того же слоя — ссылка слоя на себя в `sees` это уже выражает. Молча пропускать `dependsOn` у модулей поставщика — тихий пропуск проверки.

*Что сломано.* (1) `LayerAccess.dependsOn` (`dmg-core/graph`) удалён: `dependsOn: true` → `others: 'dependsOn'`. (2) `SourceLayer.perModule` — `true` или список имён; `perModule: false` не компилируется — поле убрать. (3) Новые отказы сборки проверок (ARC-13) для слоёв поставщика: `others` на ребре, где хоть один слой не по модулям; `others: 'dependsOn'`, где хоть один слой по модулям поставщика; имя модуля поставщика — не сегмент пути или повтор; `entry` — не имя файла без расширения; ID доступа не по форме, с префиксом пакета, с префиксом другого поставщика или равный ID правила (раньше не сверялся). (4) Доступ `public` к слою со своим `entry` ведёт на его вход, а не на `ArchApp.entry`; для слоёв без `entry` — прежнее. (5) Учебный поставщик `screen`: слой `screen` — на оси платформы приложения и больше не видит сборку; новый слой `screen-code` (`SCR-03`) — проект с `ScreenProvider` без его каталога в `ArchApp.layers` получает ARC-13; у `ScreenArch.layers` два ключа. Глубокий путь `dmg-core/testing/example/screen/tasks-screen` → `dmg-core/testing/example/screen-code/tasks/tasks-screen`; `TasksScreen` принимает резолвер структурным типом `TasksScreenCallers`, а не `ExampleCallerResolver`. Пути `screen/screen-provider`, `screen/tasks.screen`, `screen/screen.graph`, `screen.arch` и вход `dmg-core/testing/example` (D-101) прежние.

*Почему:* поставщик графа со своими модулями (модуль интерфейса — раздел, а не модуль домена) не мог описать свои каталоги: `{m}` раскрывался по модулям `AppDef`, вход модуля для чужого кода был один на приложение (`ArchApp.entry`), доступ не умел «свой модуль — любой файл, чужой — ничего», а учебный поставщик держал описание и исполнение одним слоем на оси раннеров. Нурболат, 2026-11-24.
```

Сценарии GR-01 и GR-02 — реестр `docs/concepts/layers.md:70-71`.

## Сохраняемое поведение

- Прежние тексты нарушений и отказов: ARC-02/04/06/07/08, TST-07, «вне слоёв», ARC-13 (слой без каталога, ключ без слоя, рёбра к реализациям, `seenBy`, имя занято, `{m}` у слоя не по модулям), отказ имени модуля `app` (`layer-map.ts:147`).
- `ArchApp.entry` и `ArchApp.testing` — прежние значения и умолчания (`index`, `testing`).
- Семантика внешнего модуля (D-37) для модулей `AppDef` прежняя; `dependsOn` между модулями `AppDef` — прежний ARC-04.
- Граф образца прежний: виды `screen` и `uiApp`, рёбра, правило `SCR-01`, детерминированный документ.
- Тесты, закрепляющие состав: `layer-checker.test.ts:167-190` (`FRAMEWORK_LAYERS`) — не меняется; `screen.test.ts:137-139`, `:152-155` — не меняются; `scripts/docs-check.test.ts:244-254` — вынуждает правку ссылки `graph-extension.md:64`; `scripts/consumer-e2e.sh:41-44`, `:70-75` — пути прежние, `ScreenArch` чист; вне границ — `dmg-ui` `packages/core/src/graph/ui-graph-provider.test.ts:13-14`, `:689-702` не ломается.

## Судьба тестов (TST-08)

| Файл / тест | Судьба | Почему |
|---|---|---|
| `layer-checker.test.ts:870` «раннер → реализация — ARC-08 и screen → реализация — SCR-02 одним LayerChecker» | переписать | `ScreenProvider` объявляет `screen-code`: без ключа — лишняя строка ARC-13; добавить ключ `screen-code` (временный каталог `{m}`), смысл прежний |
| `layer-checker.test.ts:916` «слой по модулям: каталог на модуль из шаблона {m}, чужой модуль того же слоя — ID слоя» | оставить | путь `perModule: true`; R1 — путь списка, не дубль |
| `layer-checker.test.ts:529-560` (вход из `ArchApp.entry`) | оставить | запасной вход для слоёв без `entry` (Б-5) |
| `layer-checker.test.ts:262` «beta → alpha, которого нет в dependsOn — ARC-04» | оставить | `others: 'dependsOn'` у слоёв фреймворка |
| остальные `layer-checker.test.ts` | оставить | поведение сохраняется |
| `provider-rule-checker.test.ts` — все | оставить | R13–R18 добавляют ID доступа |
| `screen.test.ts:160` «образец не нарушает правил» | оставить | критерий «`ScreenArch` чист» |
| `screen.test.ts:22-24` (импорты), сессионные `:188-258` | переписать импорт | путь `TasksScreen`; `ExampleCallerResolver` подходит под структурный тип |
| `unit-checker.test.ts`, `arch-checker.test.ts`, `file-checker.test.ts` | не затронуты | код проверяющих не меняется |

Удалений нет. Ожидаемый итог: 2193 + 18 pass, 2 переписаны.

## Внешние зависимости

- Чужих модулей и Def нет — всё внутри `dmg-core`.
- Потребители: `dmg-ui` — глубокие пути `screen/screen-provider`, `screen/tasks.screen` прежние, переход — фаза 3a; `e2e` — пути прежние; u7-school на `v0.6.4` — не затрагивается.
- Новых зависимостей npm нет.

## Правила (ID rules.md)

ARC-13 (основное), ARC-04 (`others: 'dependsOn'`), ARC-06 и D-106 (исполнение не видит сборку), ARC-16 (вход графа `screen/screen.graph.ts` не доходит до `screen-code`; в `single` — фаза 2), TST-07, TST-08, TST-09, CODE-01, CODE-04, D-101 (глубокие пути образца), D-59 (`covers:`).

## Документы

`bun run docs:impact` по путям среза: `concepts/layers.md`, `concepts/manifests.md`, `guides/extract-module.md`, `guides/graph-extension.md`, `reference/graph.md`, `reference/testing.md`.

| Документ | Фаза 1 | Фаза 2b |
|---|---|---|
| `docs/decisions.md` | `D-110`, пометка «Уточнено D-110» у D-107 | `D-111` (Т-1) |
| `docs/guides/graph-extension.md` | ссылки на `screen-code/tasks/tasks-screen.ts` (`:64`) | шаг 5 (`perModule` списком, `entry`, `others`, ID доступа), §4 «Образец» (два слоя), §6 ловушки (отказы Б-3), `covers` + `screen-code/**`, `verified:` |
| `docs/reference/rules.md` (ARC-13) | — | ID доступа, новые отказы |
| `docs/reference/layers.md`, `docs/concepts/layers.md` | — | слой по модулям поставщика, «Почему так», строка образца `concepts/layers.md:58` |
| `docs/concepts/manifests.md`, `reference/graph.md`, `guides/extract-module.md`, `reference/testing.md` | — | — |
| `llms.txt:37`, `README.md:105` | — | упомянуть `screen-code/` |

## Критерии приёмки

1. `bun run check` `dmg-core` зелёный (lint, `tsc`, тесты, `docs:covers`, `docs:jsdoc`); `bun run e2e` — ok.
2. Тесты R1–R18 под этими именами и зелёные; итог не меньше 2193 + 18 pass, 0 fail, удалённых 0; переписаны только `layer-checker.test.ts:870` и импорты `screen.test.ts`.
3. `ArchChecker.of(ScreenArch).check()` пуст; ключи `ScreenArch.layers` — `screen` и `screen-code`; `screen` на оси `platform`, у `screen-code` — `perModule` с именами экранов и `entry: 'public'`.
4. `git -C ~/dev/tools/dmg/dmg-core diff 0d16cd6 | rg '^\+.*dmg-ui'` — пусто.
5. `rg -n 'dependsOn\?: boolean|dependsOn: true' src/graph src/arch` — пусто.
6. `rg -n 'runners/assembly' src/testing/example/screen src/testing/example/screen-code` — пусто.
7. `D-110` после D-109, в нём «Сценарии», «Цена», «Отвергнуто», «Что сломано», «Почему»; `awk '/^\*\*D-110/,/^## /' docs/decisions.md | rg -i 'dmg-ui|conductor|трек|фаз'` — пусто; у D-107 — «Уточнено D-110».
8. `version` в `package.json` — `0.7.0`.

## Отчёты

*(дописываются по ходу: тест-дизайнер, автор, ревьюер)*

### Тест-дизайнер (`dmg-test-designer`, Opus, high)

R1–R18 в `src/arch/layer-checker.test.ts` (describe «слой по модулям поставщика», «отказ сборки проверок (ARC-13)») и `src/arch/provider-rule-checker.test.ts` (describe «ID доступа слоя поставщика (ARC-13)»); переписаны `layer-checker.test.ts:870` (ключ `screen-code`) и импорт `screen.test.ts`. Удалений нет. Red: 549 pass / 19 fail; R18 зелёный (разрешающий). Помощники `pages()`, `modularDirs()`, `refuseModular()`. Тексты, закреплённые тестами, — по «Ожидаемым текстам»; R4 — ID доступа `TOY-03`.

Неясности → решение оркестратора: имя модуля поставщика — запрещены `.` и `..` целиком, точка внутри допустима; у `entry` точка запрещена в любом месте. `others: 'none'` — свой модуль виден весь, `entries` не применяются. Пробел «описание `screen` не видит сборку» — тест `образец screen: описание не видит сборку — SCR-02` пишет автор первым шагом.

### Автор пакета (`general-purpose`, Opus, high) — `dmg-core@41f0623`

По «Было → станет» без отступлений по сути. Выбрано самим: проверки имён и `entry` — `LayerMap.verifyNames`, `others` — `verifyOthers` (не рёбра); `'none'` с заданным `own` — действует `own`; импортёр без модуля (корень слоя) при `'none'` — нарушение; пустой `perModule: []` разрешён (тест `ScreenProvider(…, [])`). Тест «образец screen: описание не видит сборку — SCR-02» — сначала red на старом образце.

### Ревьюер (`dmg-reviewer`, Opus)

Без `error`; мандат соблюдён (второго механизма, тихого пропуска, глушения, `dmg-ui` нет; D-110 совпадает с брифом). Внесено в `41f0623`: отказ ARC-13 на `entries` при `'none'` (молчаливый игнор поля); тесты `'none'` с `own` и корня слоя при `'none'`; CODE-04 (место `D-110` в JSDoc `addProvided`, JSDoc `ProviderIds`, причина в комментарии `layered`); D-110 — «с ID доступа, без него — с ID слоя-импортёра». R15 оставлен: ловит конфликт префикса, возникший только через ID доступа. Вне границ → фаза 2b (строка в плане): `graph-extension.md:62-63`, `covers` + `screen-code/**`, `guides/index.md:5`, `llms.txt`, `README.md`. Кандидат в машинную проверку: CODE-04 — `D-NN` в первом предложении JSDoc.

Итог: 2215 pass / 0 fail; `check`, `e2e` зелёные; критерии приёмки 3–8 — выполнены (проверено оркестратором 4–6, ревьюером 3–8).
