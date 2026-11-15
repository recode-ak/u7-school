# Бриф среза: dmg-core/f2-app-def

## Расхождения плана с кодом (идут в план до red-тестов)

1. **Критерий `rg "modules:" src/cli/scaffold src/testing/example` никогда не станет пустым.** Сейчас он находит четыре места. Два из них — runtime-списки фабрик `ModuleFactory[]` корня сборки: `src/cli/scaffold/app-sources.ts:220` и `src/testing/example/app/example-app.ts:42`. Они остаются по D-50: ФР-6 заменяет только `ArchApp.modules`. Предлагаемая замена критерия: `rg -n "modules: \[" src/cli/scaffold src/testing/example -g '!*.test.ts'` находит только шаблон `AppDef` и `example.app.ts`; `rg -n "ArchApp\['modules'\]|gen:modules" src/cli/scaffold/project-files.ts` пуст.
2. **«Учебное приложение» в плане отдано S-автору**, но `ExampleArch` (`src/testing/example/example.arch.ts:10-20`) не скомпилируется, как только O-автор сменит `ArchApp`. Поэтому `example.app.ts` и `example.arch.ts` переходят к O-автору (Р-11).
3. **Тексты нарушений UoW закреплены тестами шире, чем перечислено в брифе Ф1.** Полный список — в «Сохраняемом поведении».
4. **Подпункт плана «класс объявленного — поведение прежнего `assertDeclared`»** на деле покрывает три сверки: `assertOwnModule`, `assertTouches`, `assertDeclared` (`src/app/uow/unit-of-work.ts:188-208`) и их общий исход `violate` (:210-214).
5. **`ArchApp.name` сейчас — имя npm-пакета проекта** (`src/cli/scaffold/project-files.ts:241`, например `@acme/school`). Это не сегмент `id` графа (`src/graph/graph-id.ts:10`), поэтому имя `AppDef` не может просто повторить `ArchApp.name` (Р-4, О-5).

## Границы

- Код — только в репо пакета: `src/kernel/def`, `src/kernel/errors/error-def*`, `src/domain/**` (Def и типы), `src/graph/normalize.ts`, `src/graph/index.ts`, `src/index.ts`, `src/app/uow`, `src/app/index.ts`, `src/arch/{arch-checker,arch-report,index}.ts`, новый `src/arch/app-def-checker*`, `src/testing/example/{example.app,example.arch}.ts`, `src/testing/index.ts`, `src/gen/layout.ts`, `src/gen/kinds/app-wiring.ts`, `src/cli/scaffold/{scaffold-layout,project-scaffold.types,app-sources,project-files}.ts`, `scripts/consumer-e2e.sh`. Тесты — по таблицам ниже. Документы — по разделу «Документы».
- Не трогать:
  - ядро графа `src/graph/{graph*,kind-registry*,graph-id*}`, а также `domain-graph.ts` и `def-index.ts`: формат графа закрыт в Ф1, домен идёт в граф в Ф3;
  - `UnitOfWorkContext` (`unit-of-work.ts:47-62`) — его форма публичная;
  - runtime-списки `ModuleFactory[]`, `ApiApp`, `InProcJobScheduler`;
  - тексты нарушений UoW;
  - `package.json`, `bun.lock`;
  - `node_modules/dmg-core` и весь u7-school (это Ф6).
- Логики на признаках нет (ФР-7): ни проверок, ни ветвлений по ним.

## Решения брифа

**Р-1. Место и имена `AppDef`.** Файлы — `src/domain/contracts/app-def.ts` и `app-def.types.ts`, рядом с `ModuleDef` (`module-def.ts:16`). Рабочее имя плана `src/domain/app/` не берём: это третий каталог `app`, рядом уже есть `src/app` (исполнение) и `src/testing/example/app` (корень сборки).

```ts
// app-def.types.ts
type AppSpec = DefSpec & {
  /** Полный состав модулей приложения (D-93); external — по О-3. */
  readonly modules: readonly AnyModuleDef[];
  /** Метка масштаба (D-82): слово словаря проекта, не перечень платформы. */
  readonly scale?: string;
};
type NormalizedApp = DefTexts & {
  readonly dmg: 'app'; readonly visible: boolean;
  readonly scale?: string; readonly modules: readonly string[];
};
type AnyAppDef = { readonly [K in keyof AppDef]: AppDef[K] };  // как AnyModuleDef, module-def.types.ts:25

// app-def.ts
class AppDef<const S extends AppSpec = AppSpec> extends Def<S['name']> {
  readonly dmg = 'app';
  readonly modules: S['modules'];
  readonly scale: string | undefined;
  static define<const S extends AppSpec>(spec: S): AppDef<S>;
  normalize(): NormalizedApp;
}
```

- **Нормализованная форма** — ровно эти ключи в таком порядке: `dmg, name, label, description, visible, scale?, modules`. Если `scale` не задан, ключа нет (приём — `unit-of-work.ts:122`). Модули записываются именами. Размещения, раскладки и версии нет: версия по ФР-5 берётся из `package.json`.
- **Масштаб:** ни типа, ни перечня масштабов в пакете нет (поиск по `src`, `docs` пуст). D-82: «Названия и число масштабов — словарь проекта», поэтому `scale?: string`, без перечня.
- **Модули — ссылками на Def**, как `dependsOn` (MAN-07), в нормализованной форме — именами.
- **Валидации в `define` нет**: Def не бросают, нарушения ищет `arch:check` (образец — `DefChecker`, `src/arch/def-checker.ts:26`).
- Экземпляр называется `<Имя>AppDef` (naming §4): `ExampleAppDef`, `AcmeAppDef`.

**Р-2. Признаки (ФР-7, D-94).** Имена полей — по умолчанию О-1.
- Видимость: `readonly visible: boolean` в базе `Def` (`src/kernel/def/def.ts:22`). Конструктор базы принимает новый тип `DefSpec<N> = DefTexts<N> & { readonly visible?: boolean }` (`def.types.ts`); значение по умолчанию `false`. Образец — `personal` (`use-case-def.ts:47,60`) и `external` (`module-def.ts:21,30`).
- Публичность: `readonly exposed: boolean` только у `UseCaseDef` (`UseCaseSpec` / `Common`, `use-case-def.types.ts:13`) и `EventDef` (`EventSpec`, `event-def.types.ts:15`; в `AnyEventDef` :28 — `readonly exposed: boolean`). По умолчанию `false`.
- `*Spec`, построенные как `DefTexts & …`, переходят на `DefSpec & …`: `AggregateSpec`, `OperationSpec`, `ModuleSpec`, `PolicySpec`, `DomainRuleSpec`, `RulesSpec`, `AppSpec`. В `EventSpec` и `ErrorSpec` (`error-def.types.ts:11`) добавляется `visible?`. Конструкторы `EventDef` (:30-33) и `ErrorDef` (:34-40) передают `visible` в `super`.
- **Нормализованная форма:** оба признака присутствуют всегда, сразу после текстов. Порядок: `…description, visible[, exposed], <поля вида>`. У `ErrorDef` (`error-def.ts:101-110`): `dmg, code, kind, label, description, visible, payload`. В `Normalized*` добавляется `visible: boolean`, у UC и события ещё `exposed: boolean`.
- `texts()` и `describe()` не меняются. Это тексты MAN-01, а тест `describe()` использует `toEqual` (`module-def.test.ts:60`).
- **`Rule` (`NamedRule`, `AllOfRule`, …) — не Def** (`src/domain/policy/rule.ts`, не наследник `Def`), признаков у него нет. Поэтому `normalize.test.ts:95` (`Object.keys` правила) остаётся как есть.
- Игрушечные Def в тестах (`def.test.ts:6-34`, `operation-def.test.ts:42,62`) свою форму не меняют: база в `normalize()` ничего не добавляет.

**Р-3. `normalize` для чужого вида** (`src/graph/normalize.ts:77-91`):
- добавить перегрузку `normalize(def: AnyAppDef): NormalizedApp`;
- последней перегрузкой — `normalize(def: Def): NormalizedForm`; сигнатура реализации — `(def: AnyDef | Def)`;
- `AnyAppDef` и `NormalizedApp` войти в `AnyDef` / `NormalizedDef` (:46-70): это доменный манифест;
- реализация остаётся `def.normalize()`, без ветвления по `dmg` (контракт `src/arch/kind-switch.test.ts:12-25`);
- `src/graph/index.ts:43-58` — плюс `type NormalizedApp`.

**Р-4. Экспорт из корня `src/index.ts`:**
- `Def`, `type DefTexts`, `type DefSpec`, `type DefSchemas`, `type DefDescription`, `type NormalizedForm`, `type DefOf` — из `./kernel/def/def`;
- `AppDef`, `type AnyAppDef`, `type AppSpec` — из `./domain/contracts/app-def`.

`NormalizedApp` идёт через `dmg-core/graph`, как остальные `Normalized*`.

**Р-5. Класс «объявленное множество» — `DeclaredSet<T>`.** Файлы — `src/app/uow/declared-set.ts` и `declared-set.types.ts`. Экспорт — из `dmg-core/app` (`src/app/index.ts`): там же `UnitOfWork`, а потребители (UoW, контроллер `dmg-ui`, расширение Ф5) живут в слое исполнения. Имя `Declared` занято типом (`operation-def.types.ts:92`).

```ts
// declared-set.types.ts
type ViolationHandler = (message: string) => void;
// declared-set.ts
class DeclaredSet<T> {
  constructor(items: readonly T[] | undefined, onViolation?: ViolationHandler);
  has(item: T): boolean;                      // items undefined — всё объявлено
  assert(item: T, message: string): void;     // !has → violate(message)
  violate(message: string): void;             // обработчик, иначе throw new Error(message)
}
```

- Сравнение — по идентичности (`Set`). UoW строит три множества в конструкторе:
  - `module.aggregates` — по ссылке;
  - `touches` — по ссылке, `undefined` означает «без проверки»;
  - `emits?.map((e) => e.name)` — по имени, как сейчас (:204).
- Строки сообщений собирает UoW, тексты прежние.
- Приватные `assertOwnModule`, `assertTouches`, `assertDeclared` и `violate` (:188-214) удаляются. `UnitOfWorkContext` не меняется, поэтому `operation-from-def.ts:93-112` не трогается.

**Р-6. Конфиг проверок.** Сейчас `ArchApp` (`src/arch/arch-checker.ts:15-23`) несёт `name` и `modules`; `ArchChecker.of` вызывает `DefIndex.from(app.modules)` (:50-58), отчёт печатает `app.name` (`arch-report.ts:33,38`). Станет (по умолчанию О-5):

```ts
type ArchApp = {
  readonly def: AnyAppDef;   // имя для отчёта и состав (D-93)
  readonly layout: (module: string) => ModuleLayout;
  readonly entry?: string; readonly testing?: string; readonly root?: string; readonly runners?: readonly string[];
};
```

- `ArchChecker.of` → `DefIndex.from(app.def.modules)`; отчёт — `app.def.name`.
- Конструктор `ArchChecker` и `defsOf(roots)` (:36-47, :61-63) сохраняются: их вызывают тесты модулей домена (`users.module.test.ts:18`, в u7-school — `scripts/arch-check.ts:131`).
- `DefIndex.from` (`src/graph/def-index.ts:36-45`) по-прежнему замыкает состав по `dependsOn` — так в индекс попадают модули `external`.

**Р-7. Проверки `AppDef` — новый класс `AppDefChecker`** (`src/arch/app-def-checker.ts`), его подключает `ArchChecker.of`:
- MAN-01 для `AppDef`: пустой `label` или `description` — нарушение; `TODO` — предупреждение в `todos()`; заголовок — `приложение <name>`. Основание — MAN-01 «все Def» (`docs/reference/rules.md:82`).
- MAN-15 — если принят О-3.

**Р-8. Файл `AppDef` в проекте** (по умолчанию О-4):
- путь — `<корень домена>/<имя>.app.ts`, по образцу `<m>.module.ts`;
- путь задаёт новое поле `gen.appDef` в `dmg-core.json`: путь к файлу без `{m}`. Значения по умолчанию нет: имя приложения генератору неизвестно. Образец — `compositionRoot`, `layout.ts:21-25,99-105`;
- `GenLayout` получает `appDefFile(): string | undefined`; в `describe()` (:198-206) появляется `, манифест приложения — <путь | не задан (gen.appDef)>`;
- `archCheckFile()` и `GenLayout.archCheck` (:56-57, :179-182) теряют потребителя и удаляются.

Каркас `init` (оба профиля):
- имя `AppDef` — имя пакета без scope (`acme` → `acme`, `@acme/school` → `school`); вычисляет `ScaffoldLayout.of` (`scaffold-layout.ts:19-26`, scope там уже вычисляется);
- имя константы — `toPascal(имя) + 'AppDef'` (`src/gen/naming.ts:22`);
- путь: single — `src/domain/<имя>.app.ts`, monorepo — `domain/src/<имя>.app.ts`; `gen.appDef` пишется в обе раскладки.

Шаблон файла `AppDef` (в `AppSources`, рядом с `app-user.ts`):
- `import { AppDef } from 'dmg-core';`, следом маркер `// gen:imports`;
- затем `export const <P>AppDef = AppDef.define({ name, label: 'TODO: название приложения', description: 'TODO: что делает приложение', modules: [\n    // gen:modules\n  ] })`;
- `export` сразу за маркером нужен biome (`project-files.ts:228-231`).

monorepo: `domain/src/index.ts` (`app-sources.ts:62-70`) экспортирует `<P>AppDef`.

`scripts/arch-check.ts` (`project-files.ts:214-254`):
- берёт `def: <P>AppDef` — в single из `'../src/domain/<имя>.app'`, в monorepo из `'@<scope>/domain'` (корень уже зависит от домена, `rootWorkspace`, `scaffold-layout.ts:80`);
- без `export const modules`, без маркеров `gen:` и без `name`.

**Р-9. `gen module`** (`src/gen/kinds/app-wiring.ts:45-76`):
- правки `arch-check.ts` (:69-74, `ARCH_ELEMENT` :27) заменяются правками файла `AppDef`:
  - импорт `<P>ModuleDef` — относительным путём от файла `AppDef` к `<domainDir(m)>/contract` даже при `gen.domainImport`: файл лежит внутри пакета домена;
  - элемент `    <P>ModuleDef,` перед `// gen:modules`;
- правки `AppDef` не зависят от корня сборки. Ранний выход `if (app === undefined) return []` (:48) остаётся только для правок `app.ts`;
- `gen.appDef` не задан → в `moduleNotes` подсказка «Вставь вручную в манифест приложения (gen.appDef в dmg-core.json), modules: <P>ModuleDef (из <contract>)»; строка `manualWiring` :154 меняется так же;
- маркеры `WIRING_MARKERS` (:15-22) не меняются.

**Р-10. Учебное приложение.**
- Новый `src/testing/example/example.app.ts`: `ExampleAppDef = AppDef.define({ name: 'example', …, modules: [TodoModuleDef, UsersModuleDef] })`.
- Порядок «todo, затем users» сохраняет порядок `DefIndex` (сейчас `[TodoModuleDef]`, users приходит через `dependsOn`). От этого порядка зависит ожидание `arch-checker.test.ts:74-100`.
- Без `scale`; признаки Def примера в Ф2 не ставятся (это Ф3).
- `example.arch.ts`: `def: ExampleAppDef`. `src/testing/index.ts:13` дополнительно экспортирует `ExampleAppDef`.

**Р-11. Граница O и S.** O-автор делает Р-1–Р-7 и Р-10, S-автор — Р-8, Р-9 и e2e. Отличие от плана — п. 2 расхождений: без учебного приложения после шага O не скомпилируется `ExampleArch`. Промежуточное состояние — в «Шагах».

**Р-12. Решения пакета.**
- D-93 «`AppDef` — манифест доменного приложения»: суть Р-1, Р-6, Р-8, О-2, О-3.
- D-94 «Признаки публичности и видимости»: суть Р-2. Здесь же ответ на вопрос D-81 «тот же ли это признак, что публичность D-82»: нет, это два поля.

Номера закреплены. JSDoc `AppDef` и `DeclaredSet` ссылается на D-93 (для `DeclaredSet` — ещё D-28/MAN-13), полей признаков — на D-94 (CODE-04).

## Объём и деление (п. 9 вызова)

**Рекомендация: делить на 2a и 2b** и сообщить Нурболату. Каждая часть заканчивается зелёным `check` без временных мостов, если граница проходит по `ArchApp`, а не по «`AppDef` против каркаса»:

- **2a — Def и UoW, каркас не затронут:** Р-1 (класс `AppDef` без подключения к `ArchApp`), Р-2, Р-3, Р-4, Р-5. Около 15 исходников (в основном точечные правки 11 видов Def) и около 14 тестов, из них 12 пересчитываются.
- **2b — состав приложения:** Р-6, Р-7, Р-8, Р-9, Р-10, e2e и документы каркаса. Около 12 исходников, около 10 тестов, `consumer-e2e.sh` (минуты на прогон), документы.

Почему не одной фазой. Смена `ArchApp` сразу ломает компиляцию сгенерированного каркаса (`project-scaffold.e2e.test.ts` прогоняет `tsc` на проекте). Поэтому от шага O до конца шага S внутри фазы `check` красный. Риск плана «Ф2 — самая тяжёлая» сидит именно в 2b. Если фазу не делить, шаги идут в порядке ниже, а точка «после O-автора 2a» — естественный зелёный срез.

## Шаги

**2a**
1. **dmg-test-designer (S)** — red-тесты по подпунктам плана 1–4 (таблица «Red-тесты 2a»).
   - Заготовки: `app-def.ts` и `app-def.types.ts`, `declared-set.ts` и `declared-set.types.ts`. Методы бросают `Error('не реализовано')`, как в Ф1.
   - Существующие типы Def не трогать.
   - Ожидаемо красное:
     - `tsc` в пересчитанных тестах формы (лишние ключи `visible`/`exposed` в `toEqual` — тип `toEqual(expected: T)`, `node_modules/bun-types/test.d.ts:1059`);
     - `tsc` в тестах со спекой `visible: true` / `exposed: true`;
     - runtime в остальных.
2. **Автор (O)** — Р-1–Р-5, D-94 и D-93 (часть про форму). Итог — `bun run check` зелёный. Тесты UoW не правятся.
3. **dmg-reviewer (O)**.

**2b**

4. **dmg-test-designer (S)** — red-тесты по подпункту плана 5 (таблица «Red-тесты 2b»). Ожидаемо красное — `tsc` в литералах `ArchApp` с `def` и runtime в тестах каркаса и `gen`.
5. **Автор (O)** — Р-6, Р-7, Р-10, MAN-15 (если О-3 принят), дополнение D-93.
   - Промежуточно красное после шага, и только это:
     - `project-scaffold.test.ts` и `project-scaffold.monorepo.test.ts` — новые ожидания;
     - `project-scaffold.e2e.test.ts` — `tsc` и `arch:check` сгенерированного проекта, шаблон ещё на `modules`;
     - `app-wiring.test.ts`, `layout.test.ts` — новые ожидания;
     - `bun run e2e`.
   - Всё прочее — зелёное.
6. **Автор по образцу (S)** — Р-8, Р-9, `consumer-e2e.sh`, документы каркаса. Итог — `bun run check` и `bun run e2e` зелёные.
7. **dmg-reviewer (O)**.

### Red-тесты 2a (подпункты плана 1–4)

| Подпункт | Файл | Сценарии |
|---|---|---|
| 1 `AppDef` | `src/domain/contracts/app-def.test.ts` (новый) | `define` хранит модули ссылками; `Object.keys(normalize())` — ровно `dmg,name,label,description,visible,modules`, со `scale` — `…visible,scale,modules`; модули — имена в порядке спеки; ключей размещения и раскладки нет (покрыто точным списком ключей); `visible` по умолчанию `false` |
| 2 признаки | пересчёт формы — таблица «Тесты, закрепляющие состав» | `visible: false` (у UC и события ещё `exposed: false`) в каждой полной форме |
| 2 | `src/kernel/def/def.test.ts` | у базы `visible` по умолчанию `false`, из спеки — `true` |
| 2 | `src/domain/contracts/use-case-def.test.ts`, `src/domain/events/event-def.test.ts` | `exposed` по умолчанию `false`, объявлен — `true` в Def и форме (образец — `normalize.test.ts:137-144`, `personal`) |
| 2 | `src/graph/normalize.test.ts` | `it.each` по видам Def (ошибка, событие, агрегат, политика, доменное правило, правила, UC, ER, Job, модуль, приложение): `visible: true` в спеке → `visible: true` в форме. Одно место (TST-08) |
| 3 экспорт и чужой вид | `src/graph/normalize.test.ts` | игрушечный `class ScreenDef extends Def` с импортом `Def` из `'../index'` (корень пакета): `normalize(screen)` возвращает его форму. Тест сразу закрывает экспорт `Def` |
| 4 `DeclaredSet` | `src/app/uow/declared-set.test.ts` (новый, импорт из `'../index'`) | объявленное — без нарушения; необъявленное — `Error` с текстом как есть; с `onViolation` — обработчик получает текст, исключения нет; `undefined` — разрешено всё; другой объект с тем же именем — нарушение (сравнение по ссылке) |

Регрессия «`UoW` переходит на класс» — существующие тесты UoW **без правок** (список — в «Сохраняемом поведении»).

Тест экспорта нельзя класть в `src/index.test.ts`: `package.json:14` исключает тесты только в `src/{app,…,kernel}/**`, корневой тест попал бы в tarball, и `consumer-e2e.sh:44-53` упал бы («лишнее в tarball»).

### Red-тесты 2b (подпункт плана 5)

| Файл | Что |
|---|---|
| `src/arch/app-def-checker.test.ts` (новый) | MAN-01: пустые `label`/`description` `AppDef` — нарушение, `TODO` — предупреждение. MAN-15 (если принят): повтор модуля; не-external модуль из замыкания `dependsOn` вне состава; имя не сегмент `id` (`GraphId.isSegment`, `src/graph/graph-id.ts:32`) |
| `src/arch/arch-checker.test.ts:65-66` | пустое приложение — `AppDef` без модулей |
| `src/arch/arch-report.test.ts:28-44, 69-73` | литералы `ArchApp` → `def: AppDef.define(…)`; строка отчёта — имя из `AppDef` |
| `src/gen/e2e.test.ts:106-117` | `probeApp` → `def` с двумя модулями |
| `src/gen/layout.test.ts` | `gen.appDef`: разбор; `{m}` — ошибка `gen.appDef — путь файла без {m}`; `appDefFile()`; строки `describe` :67, :70, :178, :226; удаление проверки `archCheckFile` :200 |
| `src/gen/kinds/app-wiring.test.ts:25-58, 77-100` | правки: `app.ts` + файл `AppDef` (`[path, marker]` пересчитан); импорт `'./stream/contract'` относительный и при `domainImport`; своя раскладка без `compositionRoot`, но с `appDef` — только правки `AppDef`; без обоих — правок нет, подсказка упоминает `gen.appDef` |
| `src/cli/scaffold/project-scaffold.test.ts` | `SINGLE_FILES` (:25-45) + `src/domain/acme.app.ts`; `gen` (:160-169) + `appDef`; `arch-check.ts` (:172-187): `def: AcmeAppDef`, импорт `'../src/domain/acme.app'`, нет `ArchApp['modules']`, нет `gen:` и `name:`; новый тест файла `AppDef`: маркеры, `name: 'acme'`, `TODO` в текстах |
| `src/cli/scaffold/project-scaffold.monorepo.test.ts` | `MONOREPO_FILES` (:24-50) + `domain/src/acme.app.ts`; `gen` (:225-236); `arch-check.ts` (:240-252) — импорт из `'@acme/domain'`; `domain/src/index.ts` экспортирует `AcmeAppDef` |
| `src/cli/scaffold/project-scaffold.e2e.test.ts` | :430-437 литерал → `def`; :481-490 — «Изменён:» у `domain/src/acme.app.ts` вместо `scripts/arch-check.ts`; новый: файл `AppDef` содержит `TodoModuleDef,` после `gen module` |

Не тестировать (TST-09): разбор схем, поведение фикстур, повтор нормализованной формы `AppDef` в `normalize.test.ts`.

## Было → станет

**Домен и ядро**

| Файл | Было | Станет |
|---|---|---|
| `src/kernel/def/def.ts:22-32`, `def.types.ts` | база: `name`, `label`, `description`; конструктор — `DefTexts` | плюс `visible: boolean`; конструктор — `DefSpec` |
| 11 видов Def (`error-def`, `event-def`, `aggregate-def`, `policy-def`, `domain-rule-def`, `rules-def`, `operation-def.types`, `use-case-def`, `event-reaction-def`, `job-def`, `module-def`) и их `*.types.ts` | признаков нет | `visible` в спеке, Def и форме; `exposed` — у UC и события |
| `src/domain/contracts/app-def*.ts` | нет | `AppDef` (Р-1) |
| `src/graph/normalize.ts`, `index.ts` | закрытый набор перегрузок (:77-88) | плюс `AnyAppDef` и `Def` (Р-3) |
| `src/index.ts` | `Def` и `AppDef` не экспортируются | Р-4 |

**Прикладной слой, проверки, каркас**

| Файл | Было | Станет |
|---|---|---|
| `src/app/uow/unit-of-work.ts:188-214` | три приватные сверки и `violate` | три `DeclaredSet` |
| `src/app/uow/declared-set*.ts`, `src/app/index.ts` | нет | `DeclaredSet`, `ViolationHandler` |
| `src/arch/arch-checker.ts:15-23, 50-58`, `arch-report.ts:33, 38` | `ArchApp.name`, `ArchApp.modules` | `ArchApp.def`; имя — `def.name` |
| `src/arch/app-def-checker.ts` | нет | MAN-01 `AppDef` (+ MAN-15) |
| `src/testing/example/example.arch.ts`, `example.app.ts`, `src/testing/index.ts` | `modules: [TodoModuleDef]` | `def: ExampleAppDef`; экспорт `ExampleAppDef` |
| `src/gen/layout.ts` | `FIELDS` (:29) без `appDef`; `archCheckFile` | плюс `appDef`, `appDefFile()`; `archCheckFile` удалён |
| `src/gen/kinds/app-wiring.ts:45-76, 141-161` | правки `app.ts` и `arch-check.ts` | правки `app.ts` и файла `AppDef` |
| `src/cli/scaffold/scaffold-layout.ts`, `project-scaffold.types.ts` | нет данных `AppDef` | путь, имя и константа `AppDef` в `ScaffoldLayoutData`; `gen.appDef` |
| `src/cli/scaffold/app-sources.ts:34-90` | 13 (single) или 16 (monorepo) исходников | плюс файл `AppDef`; экспорт из `domain/src/index.ts` (monorepo) |
| `src/cli/scaffold/project-files.ts:214-254` | `arch-check.ts` со списком `modules` и маркерами | `arch-check.ts` с `def: <P>AppDef`, без маркеров |
| `scripts/consumer-e2e.sh:128-195` | проверяет check, `arch:check` и раннер | плюс 4-й аргумент `profile_e2e` — путь `AppDef` (`src/domain/acme.app.ts`, `domain/src/school.app.ts`): после `gen module` в нём `TodoModuleDef,`, в `scripts/arch-check.ts` нет `gen:modules`. `smoke.ts` (:65-76) не меняется |

Старые тесты: ни один не удаляется. Пересчёт — по таблице ниже. Тесты UoW, `operation-from-def`, `reaction-from-def`, `use-case-from-def` — без правок.

Кандидат в чистку тестов: `src/graph/normalize.test.ts:28-220` — повторяет полные формы из `*-def.test.ts` (ошибка, событие, агрегат, политика, UC, правила, ER, Job, модуль); признаки придётся пересчитывать в двух местах.

## Сохраняемое поведение

**Тексты нарушений UoW — дословно:**
- `unit-of-work.test.ts:262-263` (`событие todo.task.created не заявлено в emits`), :277-278, :294-295, :308, :340-341;
- `operation-from-def.test.ts:464, 471, 484, 496`;
- `reaction-from-def.test.ts:249-250`;
- `use-case-from-def.test.ts:252`.

**Исход нарушения сохраняется:** без `onViolation` — `Error` (сверка `toThrow(text)`); в production — `logger.warn(def.name, message)` (`operation-from-def.ts:104-108`). Порядок сверок тоже: при `register` — свой модуль, затем `touches`; при `commit` — `emits` до записи.

**Тесты, закрепляющие состав** (пересчитываются, не удаляются):

| Файл:строка | Что пересчитывается | Часть |
|---|---|---|
| `src/kernel/errors/error-def.test.ts:64` | + `visible: false` | 2a |
| `src/domain/events/event-def.test.ts:34` | + `visible: false, exposed: false` | 2a |
| `src/domain/aggregate/aggregate-def.test.ts:102` | + `visible` | 2a |
| `src/domain/policy/policy-def.test.ts:41` | + `visible`; вложенные `rule.normalize()` не меняются | 2a |
| `src/domain/rules/domain-rule-def.test.ts:71, 94` | + `visible`; :99 вычисляется | 2a |
| `src/domain/contracts/use-case-def.test.ts:92` | + `visible, exposed` | 2a |
| `src/domain/contracts/event-reaction-def.test.ts:88`, `job-def.test.ts:74`, `module-def.test.ts:68` | + `visible` | 2a |
| `src/graph/normalize.test.ts:30, 41, 51, 102, 112, 127 (const normalized), 168, 180, 190, 206` | + `visible`; у UC и события + `exposed` | 2a |
| `src/arch/arch-report.test.ts:28-44, 69-73`; `arch-checker.test.ts:65` | `ArchApp` → `def` | 2b |
| `src/gen/e2e.test.ts:106-117` | `probeApp` → `def` | 2b |
| `src/gen/layout.test.ts:67, 70, 178, 226, 194-200` | строка `describe`; `archCheckFile` | 2b |
| `src/gen/kinds/app-wiring.test.ts:25-58, 77-100` | состав правок и подсказок | 2b |
| `src/cli/scaffold/project-scaffold.test.ts:25-45, 160-169, 172-187, 230` | список файлов, `gen`, шаблон `arch-check` | 2b |
| `src/cli/scaffold/project-scaffold.monorepo.test.ts:24-50, 225-236, 240-252, 318` | то же | 2b |
| `src/cli/scaffold/project-scaffold.e2e.test.ts:430-437, 481-490` | литерал, вывод `gen` | 2b |

Без изменений остаются:
- `rule.test.ts:135, 171` и `normalize.test.ts:70, 95` — `Rule` не Def;
- `def.test.ts:79` — игрушечные формы;
- описания `describe()` (`*-def.test.ts`);
- шаблоны тестов `gen` — `toMatchObject` (`src/gen/kinds/module.ts:61`, `operation.ts:81`);
- `src/testing/example/*/…module.test.ts` — `toMatchObject`;
- `src/gen/main.test.ts:34` — `toStartWith`.

`src/arch/kind-switch.test.ts:12-25` сканирует `graph`, `arch`, `gen`. Новый код без `switch (x.dmg)`, `.dmg === '…'` и `[x.dmg]`.

Вне границ пакета (это Ф6, не здесь): тесты модулей домена u7-school сверяют `normalize` через `toMatchObject` — поиск `toEqual` по `normalize(` пуст; `scripts/domain-arch.ts:50-51` (`name: 'domain', modules: DOMAIN_MODULES`) и `scripts/arch-check.ts:37` (`ExampleArch`, `DomainArch`) переходят на `def`.

**Базовая линия:** 1811 pass (`summary.md`, после Ф1).

## Внешние зависимости

- Чужие Def и inbound не затрагиваются. Связей `dependsOn` нет — это пакет.
- `GraphId.isSegment` (`src/graph/graph-id.ts:32`) — для MAN-15; `arch` уже импортирует `graph`.
- `toPascal` (`src/gen/naming.ts:22`) — в каркасе.
- Новых зависимостей нет.

## Открытые вопросы

- **О-1. Имена признаков.** Видимость: А `visible` (совпадает с полем узла из Ф1 О-1), Б `userVisible`. Публичность: А `exposed`, Б `exported`, В `contract`. Отвергнуты: `published` — занято смыслом «опубликованные события» (`UnitOfWork.published`, `unit-of-work.ts:145`; `published` в `def-checker.ts:148`); `public` — ключевое слово (CODE-02). **По умолчанию — `visible` и `exposed`.**
- **О-2. `AppDef.modules` — полный состав или корни.** Сейчас `ArchApp.modules` — корни (`example.arch.ts:13`: только todo, users приходит через `dependsOn`). А — полный состав (ФР-6 «состав», Ф6 «7 модулей»; `gen module` дописывает каждый модуль); Б — корни. **По умолчанию — А.**
- **О-3. Новое правило MAN-15 «состав `AppDef`»** (последнее сейчас MAN-14, `rules.md:95`).
  - А, в 2b: (1) модуль в составе дважды (по ссылке или имени); (2) не-external модуль из замыкания `dependsOn` вне состава; (3) имя `AppDef` — не сегмент `id` графа (в Ф3 корень графа = имя). Модули `external` (D-37) в составе не требуются и не запрещены: их место в графе решает Ф3.
  - Б — без правила: замыкание `dependsOn` молча прячет забытый модуль.
  - **По умолчанию — А.**
- **О-4. Файл `AppDef` в проекте.**
  - А — `<домен>/<имя>.app.ts` и `gen.appDef` (Р-8);
  - Б — фиксированное имя `<домен>/app.ts`, корень домена выводится из шаблона `gen.domain` без нового поля. Минус: в single рядом с `src/app/app.ts` второй `app.ts`, а шаблон не на `/{m}` корня не даёт.
  - Задевает раскладку u7-school в Ф6 (`domain/src/school.app.ts`). **По умолчанию — А.**
- **О-5. Форма `ArchApp`.**
  - А — `def`, без `name` (образец — `ModuleFactory.def`, `src/app/api-app/api-app.types.ts:13`). Строка отчёта каркаса monorepo меняется с `@acme/school` на `school`; u7-school `DomainArch` (`name: 'domain'`) получит имя своего `AppDef`.
  - Б — `def` и `name`: имя отчёта отдельно, но факт в двух местах.
  - **По умолчанию — А.**
- **О-6. Сверка корня сборки с `AppDef`.** Список `ModuleFactory[]` (`app-sources.ts:220`, `example-app.ts:42`) и `AppDef.modules` могут разойтись. А — не в треке; запись в реестр пробелов (`conductor/debt/product.md`, `D-DEBT`) решает оркестратор. Б — `ApiApp` принимает `AppDef` (меняется рантайм-контракт, вне ФР-6). **По умолчанию — А.**
- **О-7. Деление Ф2 на 2a и 2b** — раздел «Объём и деление». **По умолчанию — делить**; сообщить Нурболату по плану.

## Правила (ID `docs/reference/rules.md`)

- MAN-01 (+ `AppDef`), MAN-07 (модули ссылками), MAN-13 (тексты UoW), MAN-04/05 (сверка `emits`/`touches`), MAN-15 (новое, О-3).
- ARC-05, ARC-10, ARC-11 (домен не импортирует `app`/`graph`/`arch`; `AppDef` — в `domain`).
- CODE-01, CODE-02, CODE-03, CODE-04 (D-93/D-94 в шапке JSDoc).
- TST-04, TST-05, TST-08 (признаки — в одном `it.each`; UoW-регрессия — существующими тестами), TST-09, TST-10.
- Решения: D-12, D-28, D-37, D-42, D-48 (метод вида, без `switch` по `dmg`), D-50, D-52, D-59, D-81, D-82, D-91.
- Проектные ограничения: ООП (`DeclaredSet`, `AppDefChecker` — классы), простые типы в `*.types.ts`, без зависимостей, формат графа не менять.

## Документы

`bun run docs:impact` по путям среза:
- `kernel/def`, `domain/contracts/app-def`, `use-case-def`, `event-def` → `docs/concepts/domain.md`, `docs/concepts/manifests.md` (+ `docs/guides/use-case.md`, `docs/guides/events.md`);
- `graph/normalize.ts`, `arch/*` → `docs/concepts/manifests.md`, `docs/concepts/layers.md`;
- `app/uow/*` → `docs/concepts/aggregate-lifecycle.md`;
- `cli/scaffold/project-files.ts` → `docs/guides/project.md`;
- `gen/kinds/app-wiring.ts` → `docs/concepts/reading-a-module.md`, `docs/guides/app.md`;
- `testing/example/*` → `docs/reference/testing.md`;
- `gen/layout.ts`, `src/index.ts` — без `covers`.

| Документ | Ф2 |
|---|---|
| `docs/decisions.md` | D-93, D-94 (по таблице «Что куда»: контракт — `decisions.md`) |
| `docs/reference/manifests.md` §1 (:9-19), :23 | строка `AppDef.define`; признаки `visible` и `exposed` в описании семейства |
| `docs/reference/naming.md` §2 (:27-50), §4, §5 (:97, :102, :106-114, :128) | `<домен>/<имя>.app.ts`; `<Имя>AppDef`; `gen module` пишет в `AppDef`, маркеры в файле `AppDef`; поле `gen.appDef`; пример `ArchApp` с `def` |
| `docs/reference/rules.md:33, 82` (+ MAN-15) | «модули из `modules` `arch-check.ts`» → «из `AppDef`»; MAN-01 перечисляет приложение |
| `docs/guides/project.md:38, 85-97` | файл `AppDef` в каркасе; подключение `gen module` |
| `docs/guides/module.md:32`, `app.md:33`, `index.md:5` | `example.app.ts` рядом с `example.arch.ts` |
| `docs/concepts/manifests.md`, `domain.md`, `layers.md`, `aggregate-lifecycle.md`, `reading-a-module.md`, `docs/guides/use-case.md`, `events.md`, `docs/reference/testing.md` | сверить смысл; поток не меняется → `verified:` после коммита. `aggregate-lifecycle.md:34-35` остаётся верным (сверки те же) |
| справочник графа, гайд «Расширение графа и проверок» (`DeclaredSet` для расширения), `llms.txt:45`, скил `dmg-architecture`, `README.md:101` | не в Ф2: формулировки про `ArchApp` и раскладку остаются верны; пишутся в Ф5 |

## Критерии приёмки

1. `bun run check` и `bun run e2e` пакета зелёные; тестов не меньше 1811. При делении: после 2a — `check`, после 2b — `check` и `e2e`.
2. Пересчитаны все строки таблицы «Тесты, закрепляющие состав»; ни один из этих тестов не удалён (`git diff --stat` по ним без удалённых файлов, число `it` в них не уменьшилось).
3. `git diff` тестов UoW, `operation-from-def`, `reaction-from-def`, `use-case-from-def` пуст; `rg -n "assertDeclared|assertTouches|assertOwnModule" src/app` пуст.
4. `rg -n "visible|exposed" src/arch src/app src/graph/graph*.ts -g '!*.test.ts'` — только объявления типов и проброс, без ветвлений по признакам.
5. `rg -n "modules: \[" src/cli/scaffold src/testing/example -g '!*.test.ts'` — только шаблон `AppDef` и `example.app.ts`; `rg -n "ArchApp\['modules'\]|gen:modules" src/cli/scaffold/project-files.ts` пуст.
6. В `consumer-e2e.sh` оба профиля проверяют, что после `gen module` файл `AppDef` содержит `TodoModuleDef,`.
7. `git diff --stat package.json bun.lock src/graph/graph*.ts src/graph/kind-registry*.ts src/graph/graph-id*.ts src/graph/domain-graph.ts src/graph/def-index.ts` пуст.
8. `grep -n "D-93\|D-94" docs/decisions.md` находит обе записи; `bun run docs:covers` и `bun run docs:jsdoc` без ошибок.
9. Отчёт ревьюера: форма `AppDef` сверена с `system-landscape.md` §3 (размещения и раскладки нет) и §8 п. 6 (признаки, масштаб — у приложения).


---

## Решения Нурболата (2026-11-15)

- **О-1 — имена признаков:** `visible` (видимость, у любого Def) и `exposed` (публичность, у UC и события).
- **О-2 — `AppDef.modules`:** полный состав.
- **О-3 — MAN-15 «состав `AppDef`» вводится:** повтор модуля; не-external модуль из замыкания `dependsOn` вне состава; имя приложения — сегмент `id` графа.
- **О-4 — файл `AppDef`:** `<домен>/<имя>.app.ts`, путь — поле `gen.appDef` в `dmg-core.json`; константа `<Имя>AppDef`.

## Решения оркестратора (2026-11-15)

- **О-5 — `ArchApp`: `def` без `name`** (один факт — одно место); строка отчёта — имя `AppDef`.
- **О-6 — сверка корня сборки с `AppDef` — не в треке**; запись в реестр пробелов — при разборе реестров долга в Ф6.
- **О-7 — Ф2 делится на 2a и 2b** (план это предусматривает); ревью — одно на фазу, по diff обеих частей после 2b (agents.md §10).
- **Расхождения плана с кодом 1–4 приняты:** критерий `rg "modules:"` заменён (критерий 5 брифа); `example.app.ts` и `example.arch.ts` — у O-автора; тексты нарушений UoW — по полному списку брифа; класс объявленного покрывает три сверки.
- **Заготовки у дизайнера тестов** — как в Ф1: новые классы (`AppDef`, `DeclaredSet`, в 2b — `AppDefChecker`) с методами `Error('не реализовано')`; существующие типы Def дизайнер не трогает, поэтому в 2a `tsc` красный в пересчитанных тестах формы — это ожидаемо.

## Отчёты
### 2a — dmg-test-designer (Sonnet)

Заготовки `AppDef`, `DeclaredSet`; новые тесты `app-def.test.ts` (6), `declared-set.test.ts` (8), дополнения в `def.test.ts`, `use-case-def.test.ts`, `event-def.test.ts`, `normalize.test.ts` (`it.each` по 11 видам Def, игрушечный `ScreenDef`); пересчитаны полные формы в 10 файлах. Red: 16 fail, 3 файла не загружались (нет экспортов) — по делу.

### 2a — автор (Opus), коммит пакета `be97dc0`

`bun run check`: 1841 pass / 0 fail. Критерии 3, 4, 7 брифа — пусто, как требуется. Отклонения:

1. Последняя перегрузка `normalize` — обобщённая: `normalize<D extends Def>(def: D): ReturnType<D['normalize']>` вместо `(def: Def): NormalizedForm`. Буквальный вариант возвращал `NormalizedForm` для классов видов (подтип `Def`, но не `Any*Def`) и ломал `toEqual` с полной формой; red-тест `ScreenDef` ждёт точную форму. **Ревьюеру:** оценить против правила «простые типы».
2. `src/graph/domain-graph.test.ts:~326` — в ожидание узла доменного правила добавлен `visible: false` (теста не было в таблице состава).
3. MAN-15 в D-93 не назван по ID (`docs-check` падает на ID без правила) — дописать в 2b.
4. D-93 описывает и `DeclaredSet`; решения проекта D-81/D-82/D-91 названы «u7-school».

### 2b — dmg-test-designer (Sonnet)

Заготовка `AppDefChecker`; 31 новый тест (`app-def-checker.test.ts` — 11; `arch-checker`, `arch-report`, `gen/layout`, `gen/kinds/app-wiring`, три `project-scaffold*`); пересчитаны литералы `ArchApp` и списки файлов каркаса. Red: 51 fail по делу. Тексты сообщений MAN-01/MAN-15 и подсказок `gen` выбраны дизайнером (в брифе не зафиксированы) — приняты.

### 2b — автор O (Opus)

`ArchApp.def`, `AppDefChecker` (MAN-01, MAN-15), учебное приложение, MAN-15 и MAN-01 в `rules.md`, D-93 дополнена. После шага красными остались только 5 файлов каркаса и `gen` (35 fail) — как и требовал бриф. Вне брифа: `AppDefChecker` передаётся в `ArchChecker` 6-м необязательным параметром конструктора; повтор модуля — по имени; `AppDefChecker` из `src/arch/index.ts` не экспортируется (как `DefChecker`).

### 2b — автор S (Sonnet)

`gen.appDef`, `appDefFile()`, `AppWiring` пишет в файл `AppDef`, шаблоны каркаса обоих профилей, `consumer-e2e.sh`, документы каркаса. `bun run check`: 1872 pass / 0 fail; `bun run e2e`: `e2e: ok`. Правки тестов вне красного списка: `app-wiring.test.ts` (фильтр по пути файла `AppDef`), `app-module.test.ts` и `main.test.ts` (старые ожидания правок `arch-check.ts` → `AppDef`). Вне брифа: тип `ScaffoldAppDef` в `ScaffoldLayoutData`; порядок импортов `arch-check.ts` через `sortImports`.

### dmg-reviewer (Opus), вся Ф2

Блокирующих нет. Форма `AppDef` сходится с §3 и §8 п. 6 по семи пунктам. Критерии 2–5, 7 брифа выполнены; правки тестов авторами ничего не ослабили; обобщённая перегрузка `normalize` — приемлемый минимум (буквальный вариант огрубляет тип у 7 видов из 9).

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| CODE-04 | `src/cli/scaffold/app-sources.ts:244` | в шаблоне `app.ts` устаревший комментарий про `arch-check.ts` | warn | автор |
| — | `src/cli/scaffold/scaffold-layout.ts` | имя пакета с `.`, `_`, `~`, цифрой в начале даёт невалидную константу `AppDef` или имя не-сегмент `id` | warn | `init` отказывает: имя без scope — `^[a-z][a-z0-9-]*$` |
| MAN-15 | `src/arch/app-def-checker.ts:70-85` | повтор — по имени, замыкание — по ссылке: при двойнике текст вводит в заблуждение | info | автор: замыкание по имени |
| CODE-04 | `src/app/uow/declared-set.ts` | JSDoc без D-93 | info | автор |
| — | `src/graph/normalize.ts` | перегрузка проще: `normalize<F extends NormalizedForm>(def: Def & { normalize(): F }): F` | info | автор: заменить |
| TST-08/09 | `app-wiring.test.ts:654-665`, `app-def.test.ts:378-380` | дубли | info | автор: убрать |
| CODE-01 | `src/gen/layout.test.ts:194` | имя теста устарело | info | автор |
| — | `docs/guides/project.md:37`, `docs/reference/naming.md:131` | нет `gen.appDef` в таблице; неудачный пример | info | автор |
| — | `app-def-checker.ts:24-50`, `app-wiring.ts:815-818` | дубли логики с `DefChecker` и `GenLayout.domainImport` | info | принято как есть |
| — | `README.md:48,74`, `llms.txt:45` | про состав в `arch-check.ts` и `ExampleArch` без `AppDef` | info | Ф5 |

Кандидаты в чистку тестов (в реестр — при разборе долга в Ф6): `src/graph/normalize.test.ts:28-220` — повторяет полные формы из `*-def.test.ts`; `src/gen/kinds/app-module.test.ts:82-96` — повторяет правки `AppDef` из `app-wiring.test.ts`.
