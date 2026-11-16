# Бриф Фазы 2: `dmg-ui-core_20261116` — манифесты, адрес, состояние

Бриф утверждён оркестратором 2026-11-16 (черновик — `dmg-tech-lead`, Opus). Закрывает ФР-2, ФР-3 (манифест и адрес), ФР-6 (объявление сопоставления), ФР-13 (объявление примеров); критерий 7 spec. Репо — `~/dev/tools/dmg/dmg-ui` (HEAD `d6483fa`, `dmg-core` по тегу `v0.5.1`). Правка `dmg-core` в фазе не нужна (см. «Расхождения», п. 6).

Пять срезов по задачам плана; порядок работ и шаги авторов — «Решения оркестратора».

## Решения оркестратора по черновику

- **Шаги, а не пять параллельных срезов.** Репо одно, срезы 3…5 правят общие файлы (`screen-def.ts`, `screen-logic.ts`, `index.ts`), поэтому идут подряд:
  1. red-тесты всех срезов — `dmg-test-designer` (Opus);
  2. **автор А** (`general-purpose`, Opus) — `manifest/` и `address/`: срезы 2 и 3, из среза 5 — `ScreenExit` (с `with`) и `RefreshOn` (с `matches`). `ScreenDef.at` и `Address` зависят друг от друга, поэтому это один коммит;
  3. **автор Б** (`general-purpose`, Opus) — `screen/`: срез 4 и из среза 5 — `ActionInput`, `Transition`, `ScreenLogic.fields` и `checkInput`.
- **Фикстура — два файла**, чтобы шаг А был зелёным без `screen/`: `packages/core/testing/ui-fixture.ts` (манифесты) и `packages/core/testing/ui-fixture-code.ts` (наследники `ScreenCode`). Тесты `screen/` на время коммита шага А оркестратор выносит из дерева и возвращает.
- **Ссылки по ключам — строки, а не типы** (простые типы, `CODE-03`): `primary`, `refresh[].params`, `refresh[].subject`, `recipients.fields` типизированы `string`. Самоссылка спеки на свои ключи и вывод payload события в элементе списка требуют условных типов ради редкой ошибки. Целостность проверяют правила формы манифеста в Ф3 — как MAN-правила `dmg-core`; конструктор Def не бросает (Т-12). Тип-тесты (`@ts-expect-error`) остаются только там, где тип выводится прямо из спеки: `at()` и доступ `def.actions.<имя>`, `def.exits.<имя>`.
- **`RefreshSpec` без `params`, `subject` и `any`** — тоже правило Ф3, а не ошибка типа; `matches` для такой записи возвращает `false` (не перечитывать — безопасная сторона).
- **Тактические Т-6…Т-19 приняты** как в черновике.
- **Фикстура Ф2 и учебный пример Ф5** описывают одно и то же: бриф Ф5 решает, заменяет ли пример фикстуру в тестах ядра (TST-08).
- **Одноимённый образец.** `ScreenDef` образца `dmg-core` (`dmg-core/testing/example`) и `ScreenDef` пакета не должны встретиться в одном графе — проверка в брифе Ф3.
- Стратегические вопросы С-1…С-6 — в разделе «Открытые вопросы», с ответами Нурболата или решением по умолчанию.

---

## Проверено до брифа (факты)

- База `Def` (`dmg-core/src/kernel/def/def.ts:23-62`): `name`, `label`, `description`, `visible` (по умолчанию `false`), абстрактный `normalize()`, `schemas()` (по умолчанию `[]`), `texts()`. `static define` у базы нет (`def.ts:19-21`). Полей `private`/`#` у Def нет: тип Def структурный (`def.ts:21`).
- Образец вида снаружи — `ScreenDef` примера (`src/testing/example/screen/screen-def.ts:14-38`): `dmg`, ссылки на Def, в `normalize()` — именами. `Any*Def` — mapped type публичных членов (`screen-def.types.ts:17-19`).
- `AnyUseCaseDef` исключает `command` (`domain/contracts/use-case-def.types.ts:74-79`): метод с типом входа ломает вариантность. Тот же приём нужен для `at()` и `with()` ниже.
- Группа Def с именами из ключей объекта — `EventDef.define(prefix, specs)` (`domain/events/event-def.ts:47-58`). Образец для `actions`, `exits`, `outcomes`.
- `UseCaseDef.type` — `'command' | 'query'` (`use-case-def.types.ts:66-71`), `errors` — `AnyErrorDef[]`. `DeclaredCaller = 'guest' | 'user' | 'system'` (`kernel/caller/caller.types.ts:14`).
- `ScreenSession.dispatch(module, def, …)` требует Def модуля (`screen-session.ts:51-56`). Модуль UC выводится через `DefIndex.moduleOf` (`graph/def-index.ts:53`), он экспортирован из `dmg-core/graph` (`graph/index.ts:6`). Поэтому в манифесте хватает ссылки на UC, а модуль — дело Ф4.
- Субъект вызова — `Caller.subject(): U | undefined`, `U extends Identified` (`uuid`) (`kernel/caller/caller.ts:67-72`). «Только чтение» — поле `DelegateCaller.readOnly` (`caller.ts:225-234`), то есть свойство вызывающего, а не данных.
- Тип `JsonSchema` из корня `dmg-core` не экспортируется: в корне только `toJsonSchema` (`src/index.ts:163`), тип берётся из `@valibot/to-json-schema` (`kernel/schema/json-schema.ts:1-7`). Это peer `dmg-core`, не `dmg-ui`.
- `valibot` 1.5.0 в `dmg-ui` даёт `v.getDescription()` — из него берётся подпись поля.
- Сканеры Ф1: `CoreImportScanner` выводит из зоны только `*.test.ts` (`checks/core-import-scanner.ts:17`), а `dmg-core/testing*` и `packages/core/testing` для остальных файлов ядра запрещены (`:22-35`). Значит, общий `*.fixture.ts` в `src` с учебным приложением `dmg-core` — нарушение. `ChannelWordScanner` проверяет и тесты ядра; в списке есть `page` и `страниц*` (`checks/channel-word-scanner.ts:7-38`).
- `v.object` молча отбрасывает лишние ключи, `v.strictObject` их отвергает. Критерий фазы «схема состояния отвергает лишнее» выполняется только со `strictObject`.

---

## Решения-умолчания (имена и формы)

Номер решения пакета — своя серия `dmg-ui` (ответ на С-5). Все виды — наследники `Def` с `static define(spec)`, своим `dmg`, `normalize()` — `{ dmg, ...texts(), visible, свои поля }`, ссылки — именами. У каждого вида есть `Any<Вид>Def` и спека в `*.types.ts`.

### Шесть видов

| Понятие | Def / `dmg` | Фабрика | Поля спеки (кроме `name`, `label`, `description`, `visible?`) |
|---|---|---|---|
| набор UI | `UiSetDef` / `uiSet` | `UiSetDef.define` | `app: AnyAppDef` — доменное приложение (`DomainIds`, модуль UC); `modules: readonly AnyUiModuleDef[]` |
| приложение UI | `UiAppDef` / `uiApp` | `UiAppDef.define` | `set: AnyUiSetDef`; `channel: string` — имя пакета канала; `stories: readonly AnyStoryDef[]`; `notifications?: readonly AnyNotificationDef[]` (по умолчанию `[]`); `entries: Record<string, EntrySpec>` |
| UI-модуль | `UiModuleDef` / `uiModule` | `UiModuleDef.define` | `screens: readonly AnyScreenDef[]`; `stories: readonly AnyStoryDef[]`; `notifications?: readonly AnyNotificationDef[]` |
| сторис | `StoryDef` / `story` | `StoryDef.define` | `callers: readonly [DeclaredCaller, ...DeclaredCaller[]]`; `goal: string` («чтобы …»); `start: AnyScreenDef`; `screens: readonly AnyScreenDef[]`; `outcomes: Record<string, OutcomeSpec>` |
| экран | `ScreenDef` / `screen` | `ScreenDef.define` | ниже |
| уведомление | `NotificationDef` / `notification` | `NotificationDef.define` | ниже |

- `EntrySpec = { label; description; address: Address }`. Адрес строится в манифесте: `MenuScreenDef.at({})`.
- `OutcomeSpec = { label; description; exits: readonly ScreenExit[] }` — какие выходы экранов ведут к исходу. Пример: `exits: [CreateFormScreenDef.exits.created]`.
- Экраны принадлежат UI-модулю (родитель в графе — модуль, design §6), сторис на них только ссылается. Один экран входит в две сторис без копий.
- Имя `ScreenDef` совпадает с образцом `dmg-core`. Это допустимо: образец не экспортируется входами и с `dmg-ui` в одном графе не встречается (`dmg-ui-entry.md` §12).

### Экран — `ScreenDef<const S extends ScreenSpec>`

Генерик по спеке, как `UseCaseDef<S>`: из него выводятся типы параметров, состояния, данных и входов действий.

```
ScreenSpec = DefSpec & {
  params?:  v.StrictObjectSchema<…>          // параметры адреса; без поля — strictObject({})
  reads:    readonly AnyUseCaseDef[]          // query UC загрузки (правило query — Ф3)
  data:     v.GenericSchema                   // данные загрузки
  state?:   v.StrictObjectSchema<…>          // состояние; без поля — состояния нет
  actions?: Record<string, ActionSpec>       // действия с переходом
  locals?:  Record<string, LocalSpec>        // локальные действия
  primary?: string                            // основное действие — имя из actions (правило Ф3)
  exits?:   Record<string, ExitSpec>
  refresh?: readonly RefreshSpec[]            // события перечитывания
  catches?: readonly AnyErrorDef[]            // коды отказа, у которых свой ответ (ФР-5; правило — Ф3)
  examples?: Record<string, ScreenExampleSpec>
}
ActionSpec = { label; description; visible?;
  input?:   v.ObjectSchema | v.StrictObjectSchema   // вход — объект полей
  uc?:      AnyUseCaseDef                            // command UC; без поля — действие-переход
  to?:      () => readonly AnyScreenDef[]            // куда ведёт, кроме своего экрана (thunk — С-3)
  confirm?: { label; description }                   // подтверждение — свойство действия
}
LocalSpec = { label; description; input?: v.ObjectSchema | v.StrictObjectSchema }
ExitSpec  = { label; description; data?: v.GenericSchema }
RefreshSpec = { event: AnyEventDef;
  params?:  Record<string, string>   // параметр экземпляра = поле payload (ключи — правило Ф3)
  subject?: string                    // поле payload = uuid субъекта экземпляра
  any?:     true }                    // явное «всем»; без params/subject/any — нарушение правила Ф3
ScreenExampleSpec = { label; description; params; data; state? }
```

Члены экземпляра:
- `params`, `reads`, `data`, `state`, `primary`, `catches`, `refresh: readonly RefreshOn[]`.
- `actions: { [K]: ScreenAction }`, `locals: { [K]: ScreenLocal }`, `exits: { [K]: ScreenExit }`, `examples`. Имена берутся из ключей, как у `EventDef.define`.
- `at(params): Address<this>` — адрес; неверные параметры — бросок (ошибка программиста).
- `normalize()`, `schemas()`.

`AnyScreenDef` исключает `at` (вариантность, как `command` у `AnyUseCaseDef`).

Вспомогательные классы (не Def):
- `ScreenAction` — `name`, `label`, `description`, `visible`, `input`, `uc`, `confirm`, `targets()` (раскрывает thunk), `normalize()`.
- `ScreenLocal` — `name`, `label`, `description`, `input`, `normalize()`.
- `ScreenExit` — `screen` (обратная ссылка), `name`, `label`, `description`, `data`, `with(data): ExitValue` (неверные данные — бросок).
- `RefreshOn` — `event`, `params`, `subject`, `any`, `matches(payload, params, subjectId): boolean`.

### Форма действия

- **Вход** — объект полей (`input`). Подпись поля — `v.getDescription(поле)`. Схема с `v.description` на каждом поле — как у UC `dmg-core`.
- **Вызов** — `uc` (один command UC: «домен получает итог одной командой»). Без `uc` — действие-переход: меню, листание, выбор шага мастера. Это правка формулировки ФР-3 (см. «Расхождения», п. 1).
- **Переход** — код действия возвращает `Transition = Address | ExitValue`:
  - адрес экрана из `to()` или своего экрана (неявно, Т-7);
  - выход из `exits` своего экрана.
  Остальное отвергает исполнитель (Ф4, критерий 5).
- **Подтверждение** — `confirm: { label, description }`, тексты статичны. Текст, зависящий от данных (`cancelWarning` анкеты), рисует представление из данных экрана (прогонка, п. П-7).
- **Тексты и видимость** — `label`, `description`, `visible` (по умолчанию `false`, как у `Def`). Это узел графа под экраном (Ф3).
- **Основное действие** — `primary`, статичное имя. Доступно ли оно сейчас — общая функция доступности.

### Локальное действие

Объявляется в `locals` (тексты и вход). Код — чистая функция `(state, data, input) => state` в коде экрана. UC не вызывает, перехода не возвращает. Узлом графа не становится: Т-6, рекомендация — свойство узла экрана.

### Доступность действия

`available(name, data, state): boolean` в коде экрана, по умолчанию `true`. Распространяется на `actions` и `locals`. «Только чтение» заместителя код экрана не видит: С-4.

### Код экрана — отдельно от манифеста

Манифест статичен и читается без кода (ФР-4). Код — наследник абстрактного `ScreenCode<D extends AnyScreenDef>`, отдельный файл, грузится лениво (карта «Def → загрузчик» — Ф4).

В Ф2 — только чистая часть:
- `initialState(data)` — абстрактный, если у Def есть `state`;
- `available(name, data, state)` — по умолчанию `true`;
- `choices(name, data, state)` — варианты полей по данным: `Partial<Record<поле, readonly Choice[]>>`, где `Choice = { value: string | number | boolean; label: string }`;
- `defaults(name, data, state)` — начальные значения полей по данным: `Partial<вход>`;
- `locals` — объект функций по именам `locals` манифеста.

`load` и обработчики действий (с портом «вызвать объявленный UC») добавляет Ф4 (С-2).

### Чистая логика экрана — `ScreenLogic<D>`

Строится из `(def, code)`. Её зовут исполнитель (Ф4) и тесты; портов и `dmg-core/app` у неё нет.
- `restoreState(raw, data)` — по схеме состояния или `code.initialState(data)`.
- `applyLocal(name, rawInput, state, data): Result<State, InputRejection>` — вход по схеме, затем функция кода. Результат кода не по схеме — бросок.
- `available(name, data, state)`.
- `fields(name, data, state): readonly ActionField[]`, где `ActionField = { name; label; optional; choices?; initial? }`.
- `checkInput(name, raw): Result<вход, InputRejection>`.

### Вход действия — `ActionInput`

Класс над схемой `input`:
- `fields()` — имя, подпись, признак «необязательное»;
- `check(raw): Result<вход, InputRejection>`, где `InputRejection = { issues: readonly { field?: string; text: string }[] }`. `field` — ключ первого уровня из `issue.path`, `text` — `issue.message` схемы.

`Result`, `ok` и `err` — из корня `dmg-core`. Исход «вход отвергнут» (до вызова UC) собирает Ф4 из этого `Result`.

### Адрес

- `Address<D>` — `screen: D`, `params` (выход схемы). Создаётся `ScreenDef.at(params)`.
- `UiIds` (из `UiSetDef`):
  - `screen(def): string` — `<набор>/<модуль>/<экран>` (design §6);
  - `findScreen(id): AnyScreenDef | undefined`;
  - повтор `id` в наборе — бросок в конструкторе.

  Это то же вычисление `id`, что нужно Ф3 («доступно пакетам каналов»): Ф3 расширяет `UiIds` (действие, сторис, уведомление), а не пишет второе.
- `AddressCodec` (из `UiSetDef`):
  - `encode(address): AddressJson` — `{ screen: <id>, params }`, только JSON. Экран вне набора — бросок.
  - `decode(json: unknown): Result<Address, AddressRejection>`.
  - `AddressRejection = { reason: 'malformed' } | { reason: 'unknownScreen'; screen } | { reason: 'invalidParams'; screen; issues }`.
  - Строку (callback data, URL) из JSON делает канал.

### Уведомление — `NotificationDef<const S extends NotificationSpec>`

```
NotificationSpec = DefSpec & {
  event: AnyEventDef
  recipients: { from: 'payload'; fields: readonly string[] }  // поля payload (правило Ф3); вариант 'query' — Ф4, union не закрыт
  reads: readonly AnyUseCaseDef[]      // query UC от имени получателя
  data: v.GenericSchema
  links?: () => readonly AnyScreenDef[] // ссылки на экраны
  examples?: Record<string, { label; description; data }>
}
```

---

## Прогонка формы на бумаге (экраны u7-school)

Код u7-school — проверочный материал, не образец. «Держит» значит: экран описывается Def без логики в представлении и без знания канала.

### 1. Вопрос анкеты (`questionnaire/stories/fill.story.ts`, `questionnaire/ui-spec.md` S02a/S02b/S03/S05)

Экран `questionnaire`:
- `params { questionnaireId }`;
- `reads [getCurrent]` (`domain/src/questionnaire/questionnaire/uc/get-current.uc.ts:9`);
- `data` — выход UC: `variant` «приглашение / вопрос / завершение / устаревший ответ» (`questionnaire.types.ts:202`).

Действия:
- `choose { code }` — `uc: handleAction`. Варианты кода — `choices` из `data.question.answers`. Доступно, если вопрос с выбором.
- `write { text }` — `uc: handleAction`, `primary`. Доступно, если вопрос текстовый.
- `abandon` — `uc: abandon`, `confirm`.
- Мультивыбор, вариант А (черновик в UI): `state { selected: string[] }`, локальное `toggle { code }`, действие `next` доступно при непустом `state.selected`. Начальное состояние — `selectedAnswers` из данных.
- Мультивыбор, вариант Б (как сейчас): черновик в домене, `toggle` — command `handleAction` с переходом на свой экран.

Выходы: `completed`, `abandoned`. Перечитывание: `abandoned` (sweep) с `params.questionnaireId ← payload.questionnaireId`.

Итог: **держит**, с правками П-1, П-3, П-4, П-7, П-9.
- Начальное состояние зависит от данных (П-3).
- Подтверждение с `cancelWarning` из данных (П-7).
- Основное действие статично, а доступность у него по данным (П-9).
- Вариант А требует UC с набором кодов — это домен (`questionnaire-redesign.md`), не форма. «Шапка N из M» и подсказка под первым вопросом — данные и представление.
- `/cancel` — привязка канала к действию `abandon` по имени, ядру нового не нужно.
- Устаревшая кнопка — ревизия (Ф4).

### 2. Отзывы со страницами (`peer-review/stories/reviews-for-me.story.ts`, `school/stories/school-reviews.story.ts`)

Экран `reviewsForMe`:
- `params { index }` — номер карточки, а не «страница»: слово запрещено в ядре;
- `reads [listMyReviews, getUsersByIds, getStream]` (`reviews-for-me.story.ts:63-150`).

Действия:
- `prev` и `next` — без `uc`, переход на свой экран с `index ± 1`; доступность по `data.total`;
- `back` — `to: () => [MyReviewsHubScreenDef]`.

Пустой список рисует представление по данным.

Итог: **держит**, с правками П-1 и П-4.
- Загрузка из нескольких UC укладывается в `reads`.
- Кэша страниц (`cardPagedScreen`, `cacheKey`) в ядре нет: загрузка перечитывает весь список на каждый переход. Цена N+1 (`getStream` на поток) — дело загрузки и UC (путь D-72), не формы.
- «Главное меню» на каждом экране — П-10.

### 3. Мастер создания потока (`mentor/stories/create-stream.ts`)

Два экрана.

Экран `chooseModule`:
- `reads [listModules]`;
- действие `choose { moduleId }` без `uc`, варианты — из данных, переход `streamForm.at({ moduleId })`.

Экран `streamForm`:
- `params { moduleId }`, `reads [getModule]`;
- действие `create`: `input` — вход `createStream` без `moduleId`; `uc: createStream`; `confirm`; выход `created { streamId }`.
- `defaults` — значения из модуля (`create-stream.ts:47-52`, «По умолчанию»).
- Необязательные поля — `v.optional`: канал предлагает «пропустить» или «принять по умолчанию».

Шаги 0…12 (`create-stream.ts:108-121`) — сбор входа по шагам в диалоговом канале (ФР-12). Состояние мастера (`CreateStreamWizardContext`, `:31-53`) — незавершённый сбор входа, оно живёт в канале, а не в экране.

Итог: **держит**, с правками П-1, П-2, П-8.
- Подстановку из модуля прежняя форма не выражала (П-2).
- Дата «в зоне школы → UTC» (`create-stream.ts:425`) требует зоны в коде действия, а код зоны не видит (П-8).
- Предпросмотр перед подтверждением — представление собранного входа по подписям схемы.
- Сообщение формата даты — `message` в схеме поля, приходит как `InputRejection`.

### 4. Меню (`app/app-controller.ts:36-45`, `core/u7-menu.ts:7-27`, `mentor/stories/submenu.ts:31-51`)

Сейчас меню собирается с контроллеров во время работы:
- `menuButtons(actor)`;
- видимость по роли (`actor.user.isMentor()`);
- `priority`;
- `description` для `/help`;
- кнопка-URL.

В новой форме меню — экран `menu`:
- `reads [<query «кто я», роли>]`;
- действия-переходы на экраны других UI-модулей; порядок — порядок ключей `actions`;
- `description` действия — справка;
- `available` по ролям из данных;
- внешняя ссылка (сообщество) — поле данных, рисует представление.

Итог: **держит**, с правками П-1, П-5, П-10.
- Видимость по роли требует query UC с ролями: код экрана не видит вызывающего (П-5).
- Меню перестаёт быть точкой расширения (кнопки «со всех стори»): это статичный манифест, видимый в графе, ценой импорта экранов всех модулей (П-10, Т-8).

### 5. Уведомление (контроль, `peer-review/stories/review-notify.story.ts`)

`event: ReviewEvents.created`, `recipients { from: 'payload', fields: ['recipientId'] }`, `reads` — имя автора от имени получателя, `links: () => [ReviewsForMeScreenDef]`.

Итог: **держит**. Сейчас имена читаются без вызывающего (`findUsers`), в новой форме — от получателя (ФР-6). Если Policy `getUsersByIds` не пускает получателя — это вопрос домена, вехи `school`.

---

## Расхождения прогонки и правки формы

| № | Что не выдержало | Правка формы (уже в решениях выше) |
|---|---|---|
| П-1 | Меню, листание, первый шаг мастера — действие без UC; ФР-3 говорит «действие вызывает command UC» | `uc?` необязателен: действие-переход. Ребро «действие → UC» только при `uc` |
| П-2 | Подстановка значений поля из данных (мастер) | `ScreenCode.defaults(name, data, state)`; в `ActionField.initial` |
| П-3 | Начальное состояние зависит от данных (сохранённый выбор мультивыбора) | `initialState(data)`, а не константа |
| П-4 | Листание и перечитывание после ответа — переход на свой экран с новыми параметрами | Свой экран разрешён неявно, в `to` не объявляется (Т-7) |
| П-5 | Видимость по роли и «только чтение» заместителя: код не видит вызывающего | Роль — данные query UC. `readOnly` — правило исполнителя (С-4) |
| П-6 | Циклы ссылок: список ↔ карточка, хаб ↔ отзывы — `const` в TDZ при взаимном импорте | `to` и `links` — thunk `() => [...]` (С-3) |
| П-7 | Текст подтверждения зависит от данных (`cancelWarning`) | `confirm` статичен; данные рисует представление |
| П-8 | Код действия переводит дату из зоны школы в UTC, а зоны не видит | Вне Ф2: контекст действия (зона, язык — не вызывающий) решает бриф Ф4 (Т-9) |
| П-9 | Основное действие анкеты (текст) недоступно на вопросе с выбором | `primary` статичен + `available`; что канал делает с вводом при недоступном основном действии — политика канала (Ф4) |
| П-10 | «Главное меню» на каждом экране; меню собирается со всех стори | Возврат ко входу — возможность канала (вход приложения UI), а не действие каждого экрана; меню — экран (Т-8) |

---

## Срез 1. Red-тесты (`dmg-test-designer`)

### Границы
- Только `*.test.ts` рядом с будущими файлами (раскладка — срез 2) и фикстура: `packages/core/testing/ui-fixture.ts` (манифесты) и `packages/core/testing/ui-fixture-code.ts` (код экранов, наследники `ScreenCode`). Фикстура не экспортируется из `testing/index.ts` до Ф5: её импортируют только тесты, `*.test.ts` выведены из зоны сканера.
- Домен фикстуры — `dmg-core/testing/example` (`ListTasksUcDef`, `CreateTaskUcDef`, `CompleteTaskUcDef`, `TaskEvents`, `TaskErrors`, `ExampleAppDef`). Глубоких путей нет.
- Фикстура — небольшой набор:
  - два экрана со ссылками друг на друга;
  - экран с `state`, `locals`, `exits`, `refresh`, `catches`, `examples`;
  - сторис, модуль, набор, приложение, уведомление.
- Слова канала запрещены и в тестах ядра: параметр листания — `index` или `offset`, не «страница».

### Сценарии
Сценарии перечислены по срезам ниже. Каждый тест красный, пока нет класса или файла. Негативные тесты типов (`@ts-expect-error`) — только на публичную гарантию (TST-10) и только там, где тип выводится прямо из спеки:
- неверный тип параметров в `at()`;
- неизвестное имя в `def.actions.<имя>` и `def.exits.<имя>`.

`primary` вне `actions`, ключ `refresh.params` вне `params`, поле `recipients` вне payload — не тип, а правила Ф3: в Ф2 тестов на них нет.

### Критерии
Все наборы срезов 2…5 есть и красные: `bun test` падает на отсутствующих модулях, а не на синтаксисе тестов. `biome check` чист.

---

## Срез 2. Манифесты (автор)

### Границы
`packages/core/src/manifest/`:

| Файл | Класс / содержимое |
|---|---|
| `ui-set-def.ts` (+`.types.ts`) | `UiSetDef`, `AnyUiSetDef`, `UiSetSpec`, `NormalizedUiSet` |
| `ui-app-def.ts` (+`.types.ts`) | `UiAppDef`, `EntrySpec`, `NormalizedUiApp` |
| `ui-module-def.ts` (+`.types.ts`) | `UiModuleDef` |
| `story-def.ts` (+`.types.ts`) | `StoryDef`, `OutcomeSpec` |
| `screen-def.ts` (+`.types.ts`) | `ScreenDef`, `ScreenSpec`, `ActionSpec`, `LocalSpec`, `ExitSpec`, `RefreshSpec`, `ScreenExampleSpec`, `ParamsOf`, `StateOf`, `DataOf`, `NormalizedScreen` |
| `screen-action.ts` | `ScreenAction`, `ScreenLocal` |
| `notification-def.ts` (+`.types.ts`) | `NotificationDef`, `NotificationSpec`, `NormalizedNotification` |
| `normalized.types.ts` | `NormalizedSchema = ReturnType<typeof toJsonSchema>` |

Плюс экспорт из `packages/core/src/index.ts`.

Не трогать: `checks/`, `packages/core/testing/index.ts`. Импорты — только `dmg-core` (корень) и `valibot`. `dmg-core/graph` и `/app` в Ф2 не нужны.

### Red-тесты
- **`ui-set-def.test.ts`** — `normalize()`: `{ dmg: 'uiSet', name, label, description, visible: false, app: 'example', modules: [...] }`.
- **`ui-module-def.test.ts`** — `screens`, `stories`, `notifications` — именами; без `notifications` — `[]`.
- **`story-def.test.ts`**:
  - `callers`, `goal`, `start` (имя), `screens`;
  - `outcomes: [{ name, label, description, exits: ['<экран>.<выход>'] }]`;
  - экран фикстуры в двух сторис нормализуется в обеих без изменений.
- **`screen-def.test.ts`**:
  - форма — `params`, `data`, `state` как JSON Schema; `reads` — имена;
  - `actions[]` — `name`, тексты, `visible: false` по умолчанию, `input`, `uc` (имя или нет), `to` (имена после раскрытия thunk), `confirm`;
  - `locals[]`, `primary`, `exits[]` (`data`);
  - `refresh[]` — `{ event, params, subject, any }`; `catches` — коды; `examples` — только имена;
  - без необязательных полей: `params` — схема пустого объекта, `state` нет, списки пустые;
  - взаимные ссылки двух экранов через thunk нормализуются;
  - `schemas()` перечисляет `params`, `data`, `state`, `input` действий и `data` выходов с именами вида `action.<имя>.input`;
  - `def.actions.<имя>` и `def.exits.<имя>` типизированы.
- **`notification-def.test.ts`** — `event` (имя), `recipients`, `reads`, `data`, `links` (имена), `examples` (имена).
- **`ui-app-def.test.ts`** — `set`, `channel`, `stories`, `notifications`, `entries: [{ name, label, description, screen: <имя>, params }]`.

Один тест формы на вид (TST-09: состав Def — один тест, без повторов по полям в других файлах).

### Критерии
- Тест формы каждого из шести видов зелёный.
- В `packages/core/src` нет `private`/`#` у классов Def (структурный тип).
- `Any*Def` без методов с типом входа (`at`) — тип-тест присваивания конкретного Def к `Any*Def`.

### Правила
`CODE-01` (kebab, класс на файл, типы — `*.types.ts`), `CODE-02`, `CODE-03` (простые типы: mapped type по ключам — да, рекурсивные и условные цепочки — нет), `CODE-04`, `TST-04`, `TST-09`, `TST-10`. Нейтральность — `ChannelWordScanner`.

---

## Срез 3. Адрес (автор)

### Границы
`packages/core/src/address/`:
- `address.ts` — `Address`;
- `ui-ids.ts` — `UiIds`;
- `address-codec.ts` (+`.types.ts`) — `AddressCodec`, `AddressJson`, `AddressRejection`.

`ScreenDef.at` из среза 2 строит `Address`.

### Red-тесты
- **`ui-ids.test.ts`**:
  - `id` экрана — `<набор>/<модуль>/<экран>`;
  - `findScreen(id)` — тот же Def (идентичность), чужой `id` — `undefined`;
  - два экрана с одним `id` — бросок с именем.
- **`address-codec.test.ts`**:
  - круг `decode(JSON.parse(JSON.stringify(encode(a))))` — тот же Def и равные параметры;
  - неизвестный `id` — `unknownScreen`;
  - параметр неверного типа, нет обязательного, лишний ключ — `invalidParams` с полем;
  - не объект или нет `screen` — `malformed`;
  - `encode` экрана вне набора — бросок.
- **`screen-def.test.ts`** (дополнение): `at()` с неверными параметрами — бросок с именем экрана.

### Критерии
Круг адреса с тремя отказами (критерий фазы). `AddressJson` проходит `JSON.stringify` без потерь.

### Правила
`CODE-01…04`, `TST-04`, `TST-06`.

---

## Срез 4. Локальное действие и доступность (автор)

### Границы
`packages/core/src/screen/`:
- `screen-code.ts` (+`.types.ts`) — `ScreenCode`, `Choice`;
- `screen-logic.ts` — `ScreenLogic`.

Без `load` и обработчиков действий (Ф4).

### Red-тесты (`screen-logic.test.ts`, код экрана фикстуры)
- `restoreState`:
  - состояние по схеме — то же;
  - лишний ключ, неверный тип, `undefined` — `initialState(data)`.
- `applyLocal`:
  - `toggle` меняет состояние;
  - вход не по схеме — `InputRejection`, функция кода не вызвана;
  - код вернул состояние не по схеме — бросок.
- `available`:
  - по умолчанию `true`;
  - `false` по данным;
  - `false` по состоянию (пустой выбор).

### Критерии
- Тест локального действия импортирует только `manifest/`, `screen/` и фикстуру — без исполнителя (критерий фазы и критерий 7 spec). В Ф2 исполнителя нет, проверка — список импортов теста при ревью.
- Схема состояния отвергает лишний ключ.

### Правила
`CODE-01…04`, `TST-04`, `TST-08` (отказ входа проверяется в `ActionInput`, здесь — только что код не вызван).

---

## Срез 5. Выходы, исходы, вход действия (автор)

### Границы
- `packages/core/src/manifest/screen-exit.ts` — `ScreenExit`.
- `packages/core/src/manifest/refresh-on.ts` — `RefreshOn`.
- `packages/core/src/screen/action-input.ts` (+`.types.ts`) — `ActionInput`, `ActionField`, `InputRejection`.
- `packages/core/src/screen/transition.types.ts` — `Transition`, `ExitValue`.
- `ScreenLogic.fields` и `ScreenLogic.checkInput`.

### Red-тесты
- **`screen-exit.test.ts`**:
  - `exits.created.with({ streamId })` — `{ exit: 'created', data }`;
  - данные не по схеме — бросок;
  - выход без `data` — данных нет;
  - `exit.screen` — свой Def.
- Связь «выход → исход» — в `story-def.test.ts` (срез 2), второй раз не проверять (TST-08).
- **`action-input.test.ts`**:
  - `fields()` — подпись из `v.description`, признак необязательного;
  - `check`: по схеме — `ok`; поле не по схеме — `issues: [{ field, text }]` с текстом схемы; два поля — два `issue`; не объект — `issue` без поля.
- **`screen-logic.test.ts`** (дополнение):
  - `fields()` — `choices` из данных, `initial` из `defaults`;
  - `defaults` не по схеме поля — бросок.
- **`refresh-on.test.ts`**:
  - совпали параметр и субъект — `true`;
  - другой субъект — `false`;
  - другой параметр — `false`;
  - `any` — `true`.

### Критерии
- Поле с вариантами из данных и подписью из схемы проверено без исполнителя.
- `bun run check` пакета зелёный.
- `ChannelWordScanner` и `CoreImportScanner` на `src` — ноль нарушений.

### Правила
`CODE-01…04`, `TST-04`, `TST-08`, `TST-10`.

---

## Что не входит в Ф2 и что от неё нужно дальше

Не входит: поставщик графа и правила (Ф3); исполнитель, порты, загрузка, обработчики действий, ревизия, события, уведомление в работе, наблюдатель, контекст рендера, контракт канала (Ф4).

| Поле Ф2 | Ф3 (граф, правила) | Ф4 (исполнение) |
|---|---|---|
| `UiSetDef.app`, `modules` | корень, `DomainIds`, родители | модуль UC (`DefIndex.moduleOf`) |
| `UiAppDef.channel`, `stories`, `entries`, `notifications` | корень канала, рёбра канал → сторис и вход; достижимость от входов | вход для канала |
| `StoryDef.callers`, `screens`, `outcomes.exits` | `callers` ⊆ UC; экран вне сторис; выход без исхода; переход вне сторис | — |
| `ScreenDef.reads`, `data`, `params` | ребро → query UC; правило «читает только query» | загрузка; JSON по схеме |
| `actions[].uc`, `to`, `visible`, тексты | узел действия, ребро → command UC и → экран; `visible` UC ↔ экран | `DeclaredSet`; необъявленный переход — отказ |
| `actions[].confirm`, `input`, `primary`; `locals` | свойства узлов | подтверждение, вход, «вход отвергнут» |
| `exits` | свойства узла экрана | закрытие экземпляра с именем выхода |
| `refresh` | ребро экран → событие; «command UC по событию» | перечитывание по `RefreshOn.matches` |
| `catches` | коды ⊆ ошибки UC экрана | перехват отказа |
| `examples` | имена в свойствах; пример по схеме (правило — Т-12) | помощник рендера (Ф5) |
| `NotificationDef.event`, `recipients`, `reads`, `links` | рёбра → событие, → экран; «читает только query» | получатели, чтение от получателя; вариант `recipients.from: 'query'` |
| `UiIds` | `id` узлов (расширяется) | ключ хранения экземпляров |
| `primary`, `refresh[].params`, `refresh[].subject`, `recipients.fields` — строки | правила формы манифеста: имя есть в `actions`; ключ есть в `params` и в payload события; запись `refresh` не пуста | `RefreshOn.matches` |

Чего форма Ф2 не закрывает:
- `recipients` — union с дискриминатором `from`;
- `ScreenCode` открыт для `load` и обработчиков;
- `Transition` — union с дискриминатором `kind`;
- загрузчик кода не прописан в манифесте, его место выбирает Ф4.

---

## Открытые вопросы

### Стратегические (решает Нурболат)

> Ответы (2026-11-16): С-1 — принято; С-2 — (а); С-3 — thunk; С-4 — (а), финал в брифе Ф4; С-6 — принято, ФР-3 spec поправлен. С-5 — **не общая нумерация**: у каждого репо своя серия решений, по номеру видно репо; `D-102` для `dmg-ui` не занимается. Формат идентификатора утверждён Нурболатом 2026-11-16: `D-UI-<n>` для `dmg-ui` (первое — `D-UI-1`), существующие `D-NN` u7-school и `dmg-core` не перенумеровываются; номера выдаются в Ф7, с документами пакета.

- **С-1. Имена шести видов.** `UiSetDef`, `UiAppDef`, `UiModuleDef`, `StoryDef`, `ScreenDef`, `NotificationDef`; `dmg` — `uiSet`, `uiApp`, `uiModule`, `story`, `screen`, `notification`. Альтернатива для набора — `UiDef` (короче, но неоднозначно с приложением UI). **Рекомендация:** таблица выше.
- **С-2. Манифест и код экрана — два файла.** Доступность, варианты, подстановка, начальное состояние и локальные функции живут в коде (`ScreenCode`), а не в манифесте.
  - (а) так;
  - (б) декларативные пути в манифесте (`choices: { field: 'users', value: 'uuid' }`) — видно в графе, но не выражает логику анкеты.

  **Рекомендация:** (а). Ф2 даёт чистую часть кода, Ф4 добавляет `load` и обработчики.
- **С-3. Ссылки на экраны — thunk** `to: () => [...]`, `links: () => [...]`. Без него взаимные ссылки экранов (список ↔ карточка) падают в TDZ при импорте. Альтернатива — ссылки по имени строкой, но тогда нет проверки типом и ломается «адреса — ссылки на Def» (design §2 п. 2). **Рекомендация:** thunk.
- **С-4. «Только чтение» заместителя.** Design §2 п. 10 называет это функцией данных и состояния, но код экрана вызывающего не видит (ФР-4, `DelegateCaller.readOnly`).
  - (а) исполнитель сам делает недоступными действия с command `uc` при `readOnly` (`dmg-ui-entry.md` §11);
  - (б) признак — в данных из query UC;
  - (в) третий аргумент `available` — контекст.

  **Рекомендация:** (а). Правка текста design §2 п. 10 — в записях Ф7.
- **С-5. Номер решения пакета.** Решения `dmg-ui` (`docs/decisions.md` пакета, Ф7):
  - (а) общая нумерация с u7-school и `dmg-core` — следующий `D-102`;
  - (б) свой реестр.

  **Рекомендация:** (а), как D-101.

- **С-6. Действие без UC** (расхождение spec, п. 1). Меню, листание и первый шаг мастера — действие-переход, UC не вызывает. Правка ФР-3: «действие вправе вызвать один command UC и возвращает переход». **Рекомендация:** принять и поправить spec.

### Тактические (умолчание принимает orchestrator)

- **Т-6.** Локальное действие — свойство узла экрана, не узел (действие человека для воронки — только `actions`). Альтернатива: узел вида «локальное действие».
- **Т-7.** Переход на свой экран разрешён неявно (листание, перечитывание после команды). Ребра в графе нет.
- **Т-8.** Меню — обычный экран проекта; входы `UiAppDef.entries` — точки старта, к ним канал привязывает команду и «назад в меню». Точки расширения «кнопка со всех стори» нет.
- **Т-9.** Зона и язык в коде действия (дата мастера) — контекст действия, бриф Ф4. Не вызывающий: ФР-4 не нарушается.
- **Т-10.** `params` и `state` — только `v.strictObject`, вход действия — объект (`object` или `strictObject`). Что параметры JSON-пригодны (вход схемы = выход) — правило Ф3.
- **Т-11.** Выходы объявляет экран, а не действие: любое действие экрана вправе вернуть любой его выход.
- **Т-12.** Примеры по схеме проверяет правило Ф3, конструктор Def не бросает (как в `dmg-core`).
- **Т-13.** `catches` — на уровне экрана, а не действия.
- **Т-14.** `at()`, `with()`, `defaults` не по схеме — бросок (ошибка программиста); `decode` и `check` — `Result`.
- **Т-15.** `RefreshOn` — только ключи первого уровня payload и параметров. «Всем» — явное `any: true`. `matches` — в Ф2 (чистая функция), вызов — Ф4.
- **Т-16.** `UiAppDef.notifications` — явный список, по умолчанию `[]`. Выбор канала для уведомления — за рамками.
- **Т-17.** `visible` у экрана и действия — по умолчанию `false`, как у базы `Def`, без смены смысла в наследнике. Учебный пример ставит явно.
- **Т-18.** Фикстуры тестов ядра — `packages/core/testing/ui-fixture.ts`, без экспорта до Ф5.
- **Т-19.** Тип нормализованной схемы — `ReturnType<typeof toJsonSchema>`, без peer `@valibot/to-json-schema` и без правки `dmg-core`. Альтернатива — `export type { JsonSchema }` в корне `dmg-core` (v0.5.2).

---

## Расхождения spec с кодом

1. **ФР-3** «Действие … вызывает command UC»: прогонка (меню, листание, мастер) требует действие-переход без UC. Предложение: «действие вправе вызвать один command UC и возвращает переход».
2. **ФР-3 и design §2 п. 10** — доступность при «только чтение» как функция данных и состояния. При этом ФР-4 прячет вызывающего, а `readOnly` — поле `DelegateCaller` (`dmg-core/src/kernel/caller/caller.ts:225-234`). См. С-4.
3. **Обзор spec**: «поверх `dmg-core@0.5.0`». Пакет опирается на `^0.5.1` (peer `dmg-ui/package.json`, тег `v0.5.1`), Ф3 зависит от v0.5.1.
4. **ФР-11** «список по страницам (страница — параметр адреса)»: слова `page` и `страниц*` запрещены в `packages/core/src`, включая тесты (`checks/channel-word-scanner.ts:7-38`). Пример живёт в `testing` (не сканируется), но в тестах и коде ядра параметр называется нейтрально (`index`, `offset`).
5. **Критерий фазы** «схема состояния отвергает лишнее» выполняется только с `v.strictObject`: `v.object` отбрасывает молча. Зафиксировано в Т-10.
6. **Тип `JsonSchema`** не экспортируется из корня `dmg-core` (`src/index.ts:163`, `kernel/schema/json-schema.ts:7`). Обход без правки пакета — Т-19. Правка `dmg-core` в Ф2 не нужна.
7. **`ScreenSession.dispatch` образца** требует Def модуля (`screen-session.ts:51-56`), а манифест ссылается только на UC. Не ошибка: модуль выводит `DefIndex.moduleOf` (`dmg-core/graph`). Для брифа Ф4.

## Документы
`dmg-core` срез не правит — `docs:impact` не нужен. Документы `dmg-ui` (гайд «Сторис, экран, уведомление», решения) — Ф7. Решения этого брифа переносятся туда вместе с ответами на С-1…С-5.

## Сводные критерии Фазы 2
- Тест формы каждого из шести видов Def.
- Круг адреса с отказами `unknownScreen`, `invalidParams`, `malformed`.
- Схема состояния отвергает лишнее.
- Тест локального действия не импортирует исполнитель.
- Доступность — по данным и по состоянию.
- Поле — подпись из схемы, варианты и начальное значение из данных.
- `bun run check` пакета зелёный; сканеры слов канала и импортов — ноль нарушений на `src`.
- В брифе — итог прогонки на экранах u7-school (раздел выше).

---

## Итог red-тестов (2026-11-16)

`dmg-test-designer` (Opus): 12 файлов, 52 теста, не закоммичены — входят в коммиты авторов. Прогон оркестратора: 138 pass (Ф1), 12 fail — каждый новый файл падает на отсутствующем модуле; `biome check` чист, сканер слов канала — 0.

| Каталог | Файлы (тестов) |
|---|---|
| `packages/core/testing/` | `ui-fixture.ts` (манифесты: экраны `taskList`, `taskCard`; сторис `planTasks`, `finishTasks`; уведомление `taskAssigned`; модуль `todo`; набор `exampleUi`; приложение `exampleConsole`), `ui-fixture-code.ts` (`TaskListScreenCode`, `TaskCardScreenCode`) |
| `src/manifest/` | `ui-set-def` 1, `ui-module-def` 2, `story-def` 2, `screen-def` 9, `notification-def` 1, `ui-app-def` 1, `screen-exit` 4, `refresh-on` 5 |
| `src/address/` | `ui-ids` 3, `address-codec` 7 |
| `src/screen/` | `action-input` 5, `screen-logic` 12 |

**Что тесты зафиксировали сверх брифа** (принято оркестратором):
- Конструкторы: `new UiIds(set)`, `new AddressCodec(set)`, `new ActionInput(schema)`, `new ScreenLogic(def, code)`; `ScreenCode` — без аргументов.
- `ScreenDef.normalize()`: порядок ключей — `dmg`, тексты, `visible`, `params`, `reads`, `data`, `state`, `actions`, `locals`, `primary`, `exits`, `refresh`, `catches`, `examples`; у действия `to: []` без thunk; у записи `refresh` — `params: {}` и `any: false` по умолчанию.
- `StoryDef.outcomes[].exits` — строки `<экран>.<выход>`; `UiAppDef.entries[].screen` — имя экрана.
- `schemas()`: `params`, `data`, `state`, `action.<имя>.input`, `local.<имя>.input`, `exit.<имя>.data`.
- Броски проверяются по подстроке: `at()` — имя экрана; `with()` — имя выхода; повтор в `UiIds` — полный `id`; `encode` вне набора — имя экрана; состояние не по схеме в `applyLocal` — имя локального действия; `defaults` не по схеме — имя действия.
- `ScreenExit.with()` без данных — `{ exit: '<имя>' }`. `invalidParams.issues` — форма `{ field?, text }`, как у `InputRejection`.
- `RefreshOn.matches(payload, params, subjectId | undefined)`; сырой вход `restoreState`, `applyLocal`, `checkInput` — `unknown`.

**Решения оркестратора по неясностям:**
1. **Thunk с аннотацией.** Взаимные ссылки без аннотации дают TS7022 (оба экрана — `any`). Пишется `to: (): readonly AnyScreenDef[] => [...]`. Это правило для учебного примера Ф5 и гайда Ф7.
2. **`params` и `state` в `AnyScreenDef` — `v.GenericSchema`** (вариантность схем valibot, как `input` у `AnyUseCaseDef`). В `ScreenSpec` автор оставляет `v.StrictObjectSchema`, если конкретный экран при этом присваивается к `AnyScreenDef`; иначе обязательность `strictObject` — правило Ф3 (Т-10).
3. **`ScreenCode` без состояния.** `initialState` и `locals` имеют реализацию по умолчанию: экран без `state` их не определяет; экран со `state` без своего `initialState` — бросок с именем экрана.
4. **Подпись необязательного поля** берётся из обёрнутой схемы (`v.optional(...).wrapped`): `v.getDescription` от обёртки её не даёт.
5. Фикстура импортирует `src/manifest/*`, а не `src/index.ts`; экспорты корня проверяет существующий тест входа Ф1 — автор дополняет его список.

## Итог шага А (2026-11-16) — `dmg-ui` `3780a92`

`manifest/` и `address/`: гейт оркестратора — `bun run check` 174 pass, 0 fail, `biome` и `tsc` чисты (тесты `screen/` вынесены на время коммита и возвращены). Тесты автор не правил.

Отклонения автора (приняты):
- `ScreenLocal` — отдельный `screen-local.ts` (`CODE-01`, класс на файл).
- `ExitValue` — в `manifest/screen-exit.types.ts`: `manifest/` не зависит от `screen/`; `screen/transition.types.ts` импортирует его оттуда.
- `AnyScreenDef` переопределяет `params`, `state` (`v.GenericSchema`), `actions` и `locals` (`Record<string, …>`): иначе экран с `input` к нему не присваивается.
- Общий тип `FieldIssue = { field?, text }` — пока в `address-codec.types.ts`; разбор замечаний valibot — приватный метод `AddressCodec`. Шаг Б выносит разбор и тип в общий класс: тот же разбор нужен `ActionInput`.
- `private` только вне полей экземпляра Def: thunk в `ScreenAction`, статический `ScreenDef.group`, поля `UiIds` и `AddressCodec`.
- `as` — в конструкторе `ScreenDef` (значения по умолчанию `params`, `state`, сборка групп) и у `input` действий, с обоснованием в комментарии; `any`, `!` и подавляющих комментариев нет.
- Тест «состав входа `dmg-ui`» добавлен в `checks/package-manifest.test.ts` (13 классов): в Ф1 списка экспортов не было.

## Итог шага Б (2026-11-16) — `dmg-ui` `2cbb7fd`

`screen/` и `schema/`: гейт оркестратора — `bun run check` 193 pass, 0 fail (19 файлов), `biome` и `tsc` чисты. Существующие тесты автор не правил; добавил два в `screen-logic.test.ts` (экран без состояния; экран со `state` без `initialState` — бросок).

- **Общий разбор замечаний** — `SchemaCheck` (`packages/core/src/schema/schema-check.ts`), тип `FieldIssue` рядом. `run(raw)` возвращает `Result<выход, readonly FieldIssue[]>`; им пользуются `AddressCodec.decode` и `ActionInput.check`, поэтому `invalidParams.issues` и `InputRejection.issues` — одна форма.

Отклонения автора (до ревью):
- `ScreenCode`: `available`, `choices`, `defaults`, `initialState` — необязательные методы, умолчания (`true`, `{}`, `{}`) подставляет `ScreenLogic`; `locals` — поле с умолчанием `{}`. Причина — тело по умолчанию с неиспользуемыми параметрами не проходит `biome`.
- Неизвестное имя действия в `applyLocal`, `fields`, `checkInput` и объявленное локальное действие без функции в коде — бросок (ошибка программиста; имя к манифесту приводит Ф4).
- `fields(name)` — только для `actions`; поля входа локальных действий — при нужде канала, Ф4. Поле без `v.description` подписывается своим именем.
- Начальные значения проверяет `ActionInput.checkFields` — по схеме каждого поля.
- Состояние из кода экрана (`initialState`, результат локальной функции) сверяется со схемой.
- `as` — четыре в `screen-logic.ts`, с обоснованием в комментариях.

## Ревью фазы (2026-11-16) — правки `dmg-ui` `816b38f`

`dmg-reviewer` (Opus) по diff `d6483fa..2cbb7fd`: **`error` нет**, 6 `warning`, 11 `note`. Гейт после правок — `bun run check`: 200 pass, 0 fail (20 файлов), `biome` и `tsc` чисты; покрытие строк — 99 %.

| Находка | Решение |
|---|---|
| `state` без `initialState` и локальное действие без функции видны только при вызове | исправлено: проверка в конструкторе `ScreenLogic` |
| умолчания `available`, `choices`, `defaults` не покрыты: тест проверял код фикстуры | исправлено: код экрана без этих методов в тесте |
| подпись поля `v.pipe(v.optional(x), v.description(…))` терялась | исправлено: описание поля → обёрнутой схемы → имя поля |
| ссылки на ID брифа и spec в исходниках пакета (`Т-7`, `С-3`, `ФР-4`), номера фаз | исправлено: причина словами; в Ф7 решения получат `D-UI-<n>` |
| `available` на неизвестном имени возвращал `true` | исправлено: бросок, как у `applyLocal`, `fields`, `checkInput` |
| имя действия типизировал только `checkInput` | исправлено: `ActionName<D>`, `LocalName<D>` — простые `keyof` |
| `RefreshOn.matches`: поля нет ни в payload, ни в параметрах — `true` | исправлено: отсутствующее поле — не совпадение |
| один Def экрана в двух модулях набора перезаписывался в `UiIds` | исправлено: бросок |
| у `SchemaCheck` нет теста на вложенное поле | исправлено: `schema-check.test.ts`, один тест |
| алиасы типов в `.ts`; длинный JSDoc `ScreenCode`; слово «ссылку» в `address-codec.types.ts` | исправлено |
| дубль проверки `closed.data` в `screen-exit.test.ts` (TST-08) | удалён; сценарий покрыт тестом формы `screen-def.test.ts` |
| позитивный тип-тест присваивания к `AnyScreenDef` | оставлен: критерий брифа |
| четыре `as` в `screen-logic.ts`, пять в `ScreenDef`, `ScreenAction`, `ScreenLocal` | оставлены: ревьюер подтвердил, проще без условных типов не сделать |

Отклонения шага Б приняты ревьюером: необязательные методы `ScreenCode` — при ранней проверке (сделана), бросок на неизвестном имени, `fields` только для `actions`, `checkFields`, сверка состояния из кода со схемой.

## Вход для брифов Ф3 и Ф4 (из ревью)

**Ф3 (граф и правила):**
- Рёбра строить по Def и `UiIds`, а не по именам из `normalize()`: экраны с одним именем в разных модулях допустимы, а `to`, `start`, `screens`, `links`, `entries.screen`, `<экран>.<выход>` нормализуются голым именем.
- Правила формы манифеста: `primary` есть в `actions`; в `refresh[].params` ключ — параметр экрана, значение — поле payload события, `subject` — поле payload; запись `refresh` не пуста; `recipients.fields` есть в payload; `params` и `state` — `strictObject`; примеры — по схемам; имена `actions` и `locals` не пересекаются (у `available`, `choices`, `defaults` одно пространство имён).
- У `ScreenAction` нет обратной ссылки на экран (у `ScreenExit` есть): `id` действия граф собирает обходом от экрана.
- Одноимённый образец `ScreenDef` из `dmg-core/testing/example` не должен попасть в один граф с `ScreenDef` пакета.

**Ф4 (исполнитель):**
- Поля входа локального действия: `fields` сейчас только для `actions`, а каналу нужны варианты и для локального (`toggle { taskId }`).
- `Transition = Address | ExitValue` без поля-дискриминатора, ветви различает `instanceof Address`; если нужен `kind` — меняется форма `ExitValue` (строит её только `ScreenExit.with`).
- «Только чтение» заместителя — исполнитель выключает действия с command `uc` (С-4); контекст действия (зона, язык) — П-8; получатели `from: 'query'`; модуль UC — через `DefIndex.moduleOf`.
- Имя действия к манифесту приводит исполнитель: `ScreenLogic` на неизвестном имени бросает.
