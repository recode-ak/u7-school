# Бриф среза: dmg-core/f4-extension-points

## Расхождения плана и spec с кодом (до red-тестов)

1. **Критерий `rg "AsyncLocalStorage" src` уже выполнен.** В пакете неявного контекста нет (сверка Ф1, `slices/f1-graph-core.md:17`). Критерий остаётся как защита от регресса. Что след передаётся явно, проверяет тест: след — второй аргумент обработчика (Р-6).
2. **«`label` из `ErrorDef`» — реестр не нужен.** `label` хранится в самом значении ошибки: `src/kernel/errors/error.ts:24`, его ставит `ErrorDef.make` (`src/kernel/errors/error-def.ts:65-70`). Ответ транспорта восстанавливается по Def UC, а код вне контракта становится `SERVER_INTERNAL` (`src/app/client/module-api.ts:65-85`). `ErrorText` нужна только сама `DomainError`: ни граф, ни Def ему не нужны.
3. **«Сбой обработчика — в лог ошибок» умеет только `InProcEventBus`** (`src/app/events/in-proc-event-bus.ts:47-68`). Порт `EventBus` (`src/app/events/event-bus.ts:5-11`) этого не обещает. `MemoryBus` зовёт `void handler(envelope)` (`src/testing/memory-bus.ts:34`), поэтому отказ уходит в необработанный. Значит, класс подписки ловит сбой сам (Р-8, С-4).
4. **В `ArchApp` нет поставщиков** (`src/arch/arch-checker.ts:17-24`), они есть только в `GraphApp` (`src/graph/domain/graph-app.types.ts:8-11`). Сейчас граф в `arch:check` не строится вовсе: все проверки работают на `DefIndex` (`arch-checker.ts:57-66`).
5. **Если строить граф в `arch:check`, появится новый вид сбоя.** Коллизии, которые `DefChecker` сообщает как MAN-16, при сборке графа дают исключение `duplicate-node` (наблюдения 7 и 10 ревью Ф3). Поэтому граф строится лениво и только при наличии правил поставщиков, а `GraphError` становится нарушением (Р-4, С-3).
6. **`Violation.rule` — закрытый `ArchRule`** (`src/arch/violation.ts:2-24, 29`). `ArchRule` экспортируется публично (`src/arch/index.ts:19`), но u7-school его не импортирует: из `dmg-core/arch` там берут только `ArchApp`, `ArchChecker`, `DebtChecker`, `reportArchCheck`, `RULES_DOC`. Сделать ID строкой можно без последствий для u7-school.
7. **Номер `ARC-13` свободен**: ARC заканчивается на ARC-12 (`docs/reference/rules.md:52`), поиск по `docs`, `src`, `scripts`, `conductor/architecture`, `conductor/debt` пуст. Свободны и D-97, D-98, D-99: последнее решение — D-96 (`docs/decisions.md:349`).
8. **Последняя строка отчёта указывает только на каталог правил пакета** (`src/arch/arch-report.ts:4, 53`). Для ID поставщика эта ссылка неверна (Т-2).
9. **Проверка документов знает только префиксы пакета**: `RULE_RE` в `scripts/docs-check.ts:27` — ARC, DOM, MAN, ERR, API, CODE, TST. ID в `src/**` она не сверяет (`readDocs` отдаёт исходники только в `checkSee`). Значит, опечатку в ID пакета ловят только тесты чекеров.
10. **Бот u7-school уже переводит отказ в текст** (`platform/core/src/ui/bot/bot-ui-story.ts:305-333`), но иначе, чем spec. Для `internal` и `unauthorized` бот пишет общий текст «Произошла ошибка…», а spec требует `label`. Решает spec: `label` у этих ошибок payload не раскрывает. Бот на `ErrorText` переводится вне трека (`dmg-ui`).
11. **Тексты проблем валидации — сообщения valibot по умолчанию**: по-английски и с повтором значения (`Invalid email: Received "secret@"`; проба в scratchpad). Сами пути и сообщения собирает `src/app/use-case/use-case-from-def.ts:338-345`. Это вопрос для аудитора (раздел «Аудитору»).
12. **`Trace.fromEvent` не переносит `channel`** (`src/kernel/trace/trace.ts:112-120`), поэтому у UC, вызванного из обработчика, в записи лога нет канала. ФР-10 канал не требует; принимаю как есть.

## Границы

- Репо пакета `~/dev/tools/dmg/dmg-core`:
  - **4a (текст отказа):** новые `src/kernel/errors/error-text.ts`, `error-text.types.ts` (при С-5 Б), `error-text.test.ts`; правка `core-errors.ts` — только экспорт схемы `Issues` внутри пакета; экспорт из `src/index.ts`;
  - **4b (подписка):** новые `src/app/events/event-subscriber.ts`, `event-subscriber.types.ts`, `event-subscriber.test.ts`; экспорт из `src/app/index.ts`; тест цепочки — в `src/testing/example/app/example-app.test.ts` (новый `describe`);
  - **4c (правила поставщиков):** новый `src/graph/graph-rule.types.ts`; `src/graph/graph-provider.ts` (необязательный `rules?`); `src/graph/index.ts`; новые `src/arch/provider-rule-checker.ts` и его тест; `src/arch/{arch-checker,violation,index}.ts`; `src/arch/arch.fixture.ts` (игрушечный поставщик); `arch-checker.test.ts`, `arch-report.test.ts`, `violation.test.ts` — только новые сценарии;
  - документы — раздел «Документы».
- Не трогать:
  - `InProcEventBus`, `EventBus`, `ReactionFromDef`, `ApiApp`, `Trace`, `Caller`, `UnitOfWork`, oplog, inbox, replay;
  - `DefChecker`, `FileChecker`, `AssemblyChecker`, `AppDefChecker`, `DebtChecker` (кроме типа `rule`, если понадобится по Т-1);
  - ядро графа `graph.ts`, `graph-builder.ts`, `graph-document*`, `kind-registry*`; `DomainProvider`, `AppGraph`;
  - `src/cli/**`, `src/gen/**`, каркас, `scripts/docs-check.ts` (Т-6), учебный домен `src/testing/example/{todo,users}`, `example.app.ts`, `example.arch.ts`, `example.graph.ts`;
  - `package.json`, `bun.lock`, `node_modules/dmg-core`, весь u7-school.
- Направление импортов: `kernel/errors` не импортирует `app`, `graph`, `arch` (ARC-11). Ядро графа о `arch` не знает: тип правила лежит в `graph`, `arch` его потребляет.

## Решения брифа

### Правила поставщиков (ФР-8) — часть 4c

**Р-1. Правило — порт ядра графа** (тип без класса, как `GraphProvider`):

```ts
// src/graph/graph-rule.types.ts
export type GraphRule = {
  readonly id: string;                        // 'TOY-01'
  check(graph: Graph): readonly string[];     // сообщения нарушений, без ID
};
// src/graph/graph-provider.ts (сейчас :10-15)
export type GraphProvider = { name; version; kinds(); contribute(); rules?(): readonly GraphRule[] };
```
- Правило возвращает только сообщения, ID к ним приписывает `ArchChecker`. Так «нарушение со своим ID» гарантировано устройством: чужой ID правило выдать не может.
- `GraphBuilder` и `Graph` поле `rules` не читают. В документ графа правила не пишутся: §8 этого не требует, а добавить поле позже формат не мешает.
- У `DomainProvider` правил нет: правила пакета остаются на `DefIndex` (ФР-8).

**Р-2. Один источник поставщиков — `ArchApp` расширяет `GraphApp`** (С-1):

```ts
// src/arch/arch-checker.ts (сейчас :17-24)
export type ArchApp = GraphApp & { layout; entry?; testing?; root?; runners? };
```
- Проект собирает конфиг проверок из файла-входа графа: `{ ...SchoolGraph, layout, … }`. Список поставщиков один, `def` у них уже общий.
- Файлы `ArchApp`, где поставщиков нет, не меняются.

**Р-3. `ProviderRuleChecker`** (`src/arch/provider-rule-checker.ts`) — ещё один чекер рядом с `AppDefChecker`, `FileChecker` и остальными:

```ts
export class ProviderRuleChecker {
  constructor(app: GraphApp);   // сверка ID по ARC-13 — здесь; нарушение — throw Error('ARC-13: …')
  check(): Violation[];          // граф — new AppGraph(app).build(), один раз и только при наличии правил
}
```
- `ArchChecker` получает его седьмым необязательным параметром конструктора, по образцу `app?: AnyAppDef` (`arch-checker.ts:38-51`). `ArchChecker.of` создаёт его всегда. `defsOf` — не создаёт.
- Порядок в `check()`: `app`, `defs`, `files`, `assembly`, затем правила поставщиков. Внутри — поставщики в порядке `GraphApp.providers`, правила в порядке объявления, сообщения как вернуло правило.
- `todos()` правила поставщиков не затрагивают.
- Если поставщиков с `rules` нет, граф не строится — поведение прежнее (критерий 7).

**Р-4. Реестр ID — правило ARC-13** (С-2). Список `PACKAGE_RULE_PREFIXES = ['API','ARC','CODE','DOM','ERR','MAN','TST'] as const` лежит в `violation.ts`, рядом с `ArchRule`.
- Форма ID — `^[A-Z][A-Z0-9]+-\d{2}$`. Префикс — часть до `-`; он принадлежит одному поставщику (по `name`).
- Префикс пакета у поставщика — отказ. Отсюда следует и отказ при совпадении ID с правилом пакета.
- Отказы — исключения конструктора (текст дословно):
  - `ARC-13: правило toy-1 поставщика toy — ID не по форме <ПРЕФИКС>-<NN>`
  - `ARC-13: правило MAN-01 поставщика toy — префикс MAN занят правилами пакета dmg-core`
  - `ARC-13: префикс TOY у двух поставщиков — toy и rival`
  - `ARC-13: правило TOY-01 поставщика toy объявлено дважды`
- Граф не собрался (`GraphError`) — это не исключение, а нарушение. Правила поставщиков тогда не выполняются (С-3). Текст: `ARC-13: граф приложения <app> не собран, правила поставщиков не проверены — <текст GraphError>`.
- Исключение внутри `check` правила пробрасывается: это дефект поставщика (Т-8).
- Отказ ARC-13 в `reportArchCheck` не перехватывается (Т-9).

**Р-5. `Violation.rule: string`** (Т-1). Формат строки прежний: `<ID>: <сообщение>` (`violation.ts:33-35`). В `ArchRule` добавляется `'ARC-13'`; тип остаётся перечнем ID пакета, им пользуются помощники `add(rule: ArchRule)` (`file-checker.ts:73`, `assembly-checker.ts:13`). Нарушение поставщика в общем отчёте — обычная строка `TOY-01: …`, итоговые счётчики считают и его. `RULES_DOC` не меняется (Т-2).

### Подписка внешнего слоя (ФР-10) — часть 4b

**Р-6. Класс `EventSubscriber`** (`src/app/events/event-subscriber.ts`, экспорт из `dmg-core/app`):

```ts
// event-subscriber.types.ts
export type TracedHandler<D extends AnyEventDef> = (envelope: EnvelopeOf<D>, trace: Trace) => Promise<void>;
// event-subscriber.ts
export class EventSubscriber {
  constructor(app: Pick<AppContext, 'bus' | 'logger'>, source: string);  // source — кто подписан: 'ui', 'bot:wish-invite'
  on<D extends AnyEventDef>(def: D, handler: TracedHandler<D>): () => void;  // отписка
}
```
- След — `Trace.fromEvent(envelope)` (`trace.ts:112-120`): причина — событие, цепочка — `correlationId` конверта. Вызов `api.dispatch(…, caller, trace)` пишет в oplog `trace = { cause: { kind: 'event', eventId }, correlationId }` (`operation-record.ts:37`) — механизм уже есть.
- `Caller` подписка не создаёт и не подставляет (С-4): обработчик передаёт вызывающего явно, сверка `callers` прежняя (`use-case-from-def.ts:190-195`).
- Отписка — функция, которую вернул `on`, как у `EventBus.subscribe` и `ApiApp.subscribe`. Общего `close()` нет (YAGNI).

**Р-7. Чем подписка отличается от ER** (запись в D-98 и `docs/guides/event-reaction.md` §1):

| | ER (`ReactionFromDef`) | `EventSubscriber` |
|---|---|---|
| Def, узел графа | есть (`subscribes`) | нет; связь с событием рисует поставщик (Ф5, `dmg-ui`) |
| Отсев повторов | `app.inbox.claim` (`reaction-from-def.ts:57-72`) | **нет**. Команда из обработчика отсевом повторов тоже не защищена: у следа события нет `clientRequestId` (`trace.ts:150-154`) |
| Запись в oplog | своя запись ER | своей нет; записи пишут UC, которые она вызвала (причина — событие) |
| Вызывающий | `SystemCaller(ref ER)` (`reaction-from-def.ts:90`) | выбирает обработчик |
| UoW, фиксация | база ER | нет: только вызовы UC |

**Р-8. Сбой обработчика ловит сама подписка** (С-4): синхронное исключение и отказ промиса. Запись уходит в `logger.error(source, 'обработчик события <имя> упал: <текст>', { event, eventId, correlationId, error, stack? })`. Payload конверта в `meta` не пишется: в нём бывают поля `F.sensitive` (`task.events.ts`, `title`). Обёртка всегда отдаёт шине выполненный промис: `publish` не бросает и не зависит от реализации шины.

**Р-9. Точка получения** (С-4): подписку создаёт корень сборки из своего `AppContext` (`context.ts:30-44`). `ApiApp` не меняется.

### Текст отказа (ФР-11) — часть 4a

**Р-10. `ErrorText`** (`src/kernel/errors/error-text.ts`, экспорт из корня `dmg-core` рядом с `ErrorDef`; форма — С-5):

```ts
export class ErrorText {
  static of(error: DomainError): ErrorText;
  readonly summary: string;                         // главная строка
  readonly fields: readonly ErrorTextField[];       // { path; message } — только у валидации
  toString(): string;
}
```
- Правило выбирается по таблице `Record<ErrorKind, …>`: добавленный вид без правила не скомпилируется. `switch` нет. Вид ошибки — категория значения, а не вид Def, так что D-48 здесь ни при чём. `kind-switch.test` `kernel` не сканирует, но таблица соответствует его духу.

| `kind` | `summary` | `fields` |
|---|---|---|
| `validation` | `label` | `payload.issues`, если payload проходит схему `Issues` (`core-errors.ts:4-14`, одна схема на обоих); иначе `[]` |
| `access` | `payload.denyMessage`, если это непустая строка; иначе `label`. Поле `rule` в текст не попадает | `[]` |
| `unauthorized`, `not_found`, `conflict`, `internal` | `label` | `[]` (у `OUTPUT_VALIDATION` есть `issues`, но вид `internal` — в текст они не попадают) |

- `toString()`: без полей — `summary`; с полями — `summary + ':'`, затем по строке на поле: `- <path>: <message>`, а при пустом `path` — `- <message>`.
- Пустой `label` или вид вне `ERROR_KINDS` во время работы — `CoreErrors.SERVER_INTERNAL.label`, то есть `Внутренняя ошибка` (Т-4).
- D-14 уточняется в D-99: `ErrorText` — текст по умолчанию из текстов манифеста, адаптер вправе дать свой. ERR-05 не нарушается: сама ошибка текстов UI по-прежнему не знает.

### Решения пакета

**Р-11.**
- **D-97** «Правила поставщиков графа в `arch:check`»: Р-1–Р-5; отвергнуто — отдельный порт в `arch`, `rulePrefix` у поставщика, построение графа всегда.
- **D-98** «Подписка внешнего слоя: `EventSubscriber`»: Р-6–Р-9, «отсева нет».
- **D-99** «Текст отказа: `ErrorText`»: Р-10; в D-14 — пометка «уточнено D-99».
- **D-92** — строка: правила поставщика — `GraphProvider.rules` (D-97).
- **ARC-13** — строка в `rules.md`: «ID правила поставщика — `<ПРЕФИКС>-<NN>`; префикс принадлежит одному поставщику и не совпадает с префиксами пакета (API, ARC, CODE, DOM, ERR, MAN, TST) — иначе отказ сборки проверок. Нарушения правил поставщика — в отчёте `arch:check` с его ID; граф приложения не собран — нарушение» | test.

## Объём и деление

**Рекомендация: три части с зелёным `check` после каждой. Порядок 4a → 4b → 4c; один автор (O) проходит их последовательно.**

| Часть | Что | Объём | Конец |
|---|---|---|---|
| 4a | `ErrorText`, D-99 | 1–2 исходника, 1 тест (~12 сценариев) | `check` зелёный |
| 4b | `EventSubscriber`, D-98, строка в гайде ER | 2 исходника, 1 тест (~8) + 1 сквозной сценарий | `check` зелёный, `rg AsyncLocalStorage src` пуст |
| 4c | `GraphRule`, `ProviderRuleChecker`, ARC-13, D-97, D-92 | 2 новых исходника, 4 правки, 1 новый тест (~11) + 3 сценария в существующих | `check` зелёный |

- Части не пересекаются по файлам. Каждую можно делать сразу, как Нурболат ответит на её вопрос: 4a — С-5, 4b — С-4, 4c — С-1…С-3.
- 4c — последней: она самая крупная, ей больше всего нужны ответы, а её образец — расширение-образец Ф5.
- Аудитору нужны только 4a и 4b, поэтому он может работать параллельно с 4c.
- Ревью — одно, по diff всех трёх частей.

## Шаги

По каждой части: red → green.
1. **dmg-test-designer (S)** — red-тесты части по таблице ниже. Заготовки рабочих файлов — сигнатуры Р-N, методы бросают `Error('не реализовано')`. Правит только тесты, фикстуры и заготовки. Ожидаемо красное: runtime, местами `tsc`.
2. **Автор (O)** — реализация, экспорт, решения и документы части; тесты не правит. Итог — `bun run check` зелёный.
3. **dmg-security-auditor (S)** — после 4a и 4b, по разделу «Аудитору».
4. **dmg-reviewer (O)** — ревью 4a–4c; формат сверен с §8 по пунктам; замечания error/warn исправлены.

### Red 4a — `src/kernel/errors/error-text.test.ts`

| Сценарий | Ожидание (дословно) |
|---|---|
| перебор `it.each(ERROR_KINDS)` по таблице `Record<ErrorKind, {error, text}>` | для каждого вида — строка ниже; добавленный вид без строки не компилируется |
| `validation`: `INPUT_VALIDATION` с `[{path:'title',message:'Обязательное поле'},{path:'',message:'Пустая команда'}]` | `Некорректные данные:\n- title: Обязательное поле\n- Пустая команда`; `fields` равны `issues` |
| `unauthorized`: `UNAUTHORIZED({callerKind:'guest', reason:'personal'})` | `Вызов не разрешён`; в тексте нет `guest` и `personal` |
| `access`: `ACCESS_DENIED({rule:'owner', denyMessage:'Задачей управляет только её владелец.'})` | `Задачей управляет только её владелец.`; нет `owner` |
| `not_found`: `OPERATION_NOT_FOUND({module:'todo', uc:'nope'})` | `Операция не найдена`; нет `nope` |
| `conflict`: `VERSION_CONFLICT({aggregate:'task', uuid})` | `Данные изменились`; нет `uuid` |
| `internal`: `OUTPUT_VALIDATION` с `issues:[{path:'secret', message:'SECRET'}]` | `Некорректный ответ`; нет `secret` и `SECRET`; `fields` — `[]` |
| `DELEGATION_DENIED({reason:'expired'})`, `SERVER_INTERNAL` | `Делегирование не принято` (без `expired`); `Внутренняя ошибка` |
| ошибка модуля вида `validation` с payload не по `Issues`; `issues: []` | `label` |
| ошибка модуля вида `access` без `denyMessage` | `label` |
| ошибка модуля вида `conflict`, в payload метка `PAYLOAD-MARK` | `label`; метки нет |
| пустой `label` | `Внутренняя ошибка` |

Ошибки модуля — локальный `ErrorDef.define('TOY', …)` в тесте.

### Red 4b

`src/app/events/event-subscriber.test.ts` — на `InProcEventBus` и `MemoryLogger`, конверт собирается в тесте:

| Сценарий | Ожидание |
|---|---|
| обработчик получает конверт и след | тот же объект конверта; `trace.cause` = `{kind:'event', eventId}`, `trace.correlationId` = из конверта, `trace.channel` — `undefined` |
| доставка только по Def | событие другого имени не доходит |
| отписка | после `off()` доставки нет; другая подписка того же события работает |
| отказ промиса | `logger.error`: `source` — переданный, сообщение `обработчик события todo.task.created упал: boom`; ключи `meta` ровно `event, eventId, correlationId, error, stack`; `publish` не бросает; второй обработчик получил конверт |
| синхронное исключение | та же запись |
| бросок не-`Error` | `error` — строкой, без `stack` |
| на `MemoryBus` (шина сама не ловит) | отказ записан в `logger.error`; необработанного отказа нет |
| payload не в логе | в `meta` нет значения поля payload |

`src/testing/example/app/example-app.test.ts`, новый `describe('внешняя подписка (D-98)')`, один сквозной сценарий (критерий 5 spec):
- `EventSubscriber` на `TaskEvents.created` подписан до `createTask`;
- обработчик через `example.callers.resolve(ownerId, trace)` получает вызывающего, затем вызывает `completeTask` с этим `trace`; ждём `bus.delivered()`;
- в JSONL записи `completeTask`: `trace` = `{ cause: { kind: 'event', eventId: <eventId created> }, correlationId: <requestId createTask> }`;
- у `createTask` тот же `correlationId`.

### Red 4c

Фикстура `src/arch/arch.fixture.ts`: поставщик `toy` с видом `note` (узел под корнем приложения) и правилом `TOY-01` («заметка без …»), второй поставщик `rival`.

| Файл | Сценарии |
|---|---|
| `provider-rule-checker.test.ts` | правило получает граф приложения: в нём есть корень `example` и узел `toy`; нарушение — `Violation` с `rule: 'TOY-01'`; пустой ответ — нарушений нет; поставщик без `rules` — `contribute` не вызывается (граф не строится); порядок — поставщики, правила, сообщения; четыре отказа ARC-13 по тексту Р-4 (`toy-1`, `MAN-01`, `TOY` у `toy` и `rival`, `TOY-01` дважды); `GraphError` (поставщик с именем `dmg-core` или узел с неизвестным родителем) — нарушение `ARC-13: граф приложения example не собран, правила поставщиков не проверены — …`, правила не вызваны |
| `arch-checker.test.ts` | `ArchChecker.of({...ExampleArch, providers:[toy]})` — последняя строка `report()`: `TOY-01: …`; `ArchChecker.of(ExampleArch)` — без изменений |
| `arch-report.test.ts` | новый: нарушение поставщика в общем отчёте — `arch:check example: нарушений — 1`, `TOY-01: …`, `arch:check: нарушений — 1`, `Правила по ID: …`; код 1 |
| `violation.test.ts` | `new Violation('TOY-01', …).format()` — `TOY-01: …` |

ID для коллизии с пакетом — существующий `MAN-01`, а не выдуманный.

Не тестировать (TST-09): что `GraphBuilder` игнорирует `rules`, вывод типа `GraphProvider` с `rules`.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `src/graph/graph-provider.ts:10-15` | 4 члена | плюс `rules?(): readonly GraphRule[]` |
| `src/graph/graph-rule.types.ts`, `index.ts` | — | `GraphRule`, экспорт |
| `src/arch/arch-checker.ts:17-24, 38-80` | `ArchApp` без поставщиков; 4 чекера | `ArchApp = GraphApp & …`; пятый чекер — `ProviderRuleChecker` |
| `src/arch/provider-rule-checker.ts` | — | Р-3, Р-4 |
| `src/arch/violation.ts:2-29` | `rule: ArchRule` | `rule: string`; `ArchRule` + `'ARC-13'`; `PACKAGE_RULE_PREFIXES` |
| `src/arch/index.ts` | — | плюс `PACKAGE_RULE_PREFIXES` |
| `src/app/events/event-subscriber*.ts`, `src/app/index.ts` | подписка только у ER (`reaction-from-def.ts:117-129`, `api-app.ts:102-115`) | `EventSubscriber`, `TracedHandler` |
| `src/kernel/errors/error-text*.ts`, `src/index.ts` | текста нет | `ErrorText` (+ `ErrorTextField`) |
| `src/kernel/errors/core-errors.ts:4` | `Issues` приватна | экспорт внутри пакета (из корня не экспортируется) |

## Сохраняемое поведение

- **Отчёт `arch:check` без поставщиков с правилами — байт в байт прежний.** Это закрепляют все сценарии `src/arch/arch-report.test.ts:51-142` (точные строки, `RULES_DOC`) и `arch-checker.test.ts:63-108` (учебный пример без нарушений, список файлов). Граф при этом не строится: прогон u7-school (`scripts/arch-check.ts:37, 131`) не меняется.
- **`Violation`**: `format()` прежний (`violation.test.ts`); все 29 мест `new Violation(…)` в чекерах — без правок.
- **`kind-switch.test.ts:12-40`** сканирует `graph`, `arch`, `gen`: в новом коде нет `switch` по `.kind`/`.dmg`/`.op` и индексов `[x.dmg]`.
- **`InProcEventBus`** — тесты `in-proc-event-bus.test.ts:47-168` (порядок, отписка, логирование сбоя, тексты) не трогаются. **`ReactionFromDef`** и отсев повторов через inbox — без изменений.
- **Лог операций**: форма записи и `TraceLog` не меняются. В Ф6 это сверяет `dmg-data-keeper`.
- **`ERROR_KINDS`** (`error.ts:2-9`) и список базовых ошибок (`core-errors.test.ts:5-18`) не меняются: `ErrorText` их только читает.
- **`scripts/docs-check.test.ts`**: `ARC-13` должен быть в `rules.md` до того, как появится в документах.
- **Задел Ф5:** поставщик «экран» объявляет `rules()` с правилом `SCR-01` «экран без UC» по `graph.outgoing(id, 'uses')`; подписку делает `EventSubscriber`; приёмочный тест берёт `ArchApp = { ...ScreenGraph, layout }`. Ядро графа и `ArchChecker` в Ф5 не правятся.
- **Задел Ф6 (u7-school), во Ф4 не внедряется:**
  - `ARCH_APPS`/`DomainArch` работают без правки (поставщиков нет);
  - `UiApp.subscribeEvents` (`platform/core/src/ui/ui-app.ts:69-84`) и `UiEventContext` могли бы перейти на `EventSubscriber` — но это C-DEBT-41, вне трека;
  - `ucErrorNotify` бота могла бы перейти на `ErrorText` — `dmg-ui`;
  - запись в `dmg-ui-entry.md` (ФР-15): `ErrorText` и вопрос ключа перевода — `denyMessage` сейчас текст, а не ключ.

## Внешние зависимости

- `valibot` (peer) — `v.is` со схемой `Issues`. Новых зависимостей нет.
- Пакет внутри себя: `arch` → `graph/domain/AppGraph` (направление разрешено); `app/events` → `kernel/trace`.

## Открытые вопросы

**Стратегические (публичный API, новое правило, поведение при сбое) — ждут ответа Нурболата:**

- **С-1. Как поставщик приносит правила.**
  - А: `GraphProvider.rules?()` и `ArchApp = GraphApp & …` — один объект, один список поставщиков на граф и проверки (§8 п. 7: «правила любого поставщика»).
  - Б: отдельный порт в `arch` (`ArchApp.rules`), ядро графа о правилах не знает, но список поставщиков ведётся дважды.
  - Рекомендация и умолчание — А.
- **С-2. Владение ID и правило ARC-13.**
  - А: префикс выводится из ID и принадлежит одному поставщику, префиксы пакета зарезервированы (Р-4).
  - Б: поставщик явно объявляет `rulePrefix` — лишнее поле, зато у поставщика ровно один префикс.
  - Рекомендация и умолчание — А.
- **С-3. Граф не собрался при наличии правил поставщиков.**
  - А: нарушение ARC-13, отчёт доходит до конца (коллизии MAN-16 видны рядом).
  - Б: исключение, как у `dmg-core graph`.
  - Рекомендация и умолчание — А.
- **С-4. Подписка: вызывающий, сбой, точка получения.**
  - Вызывающий: А — подписка `Caller` не даёт, обработчик выбирает (человек из резолвера, гость или явный `SystemCaller` с `from.kind: 'app'`, D-51); Б — подписка сама даёт `SystemCaller` подписчика. Б делает внешний слой «системой» для любого UC с `'system'` в `callers`. Рекомендация — А.
  - Сбой: А — ловит подписка (Р-8: `source` и `correlationId` в логе, не зависит от шины); Б — полагаться на шину (на `MemoryBus` отказ не обработан). Рекомендация — А.
  - Точка: А — `new EventSubscriber(context, source)` в корне сборки; Б — фабрика `ApiApp.listen(source)`, тогда `ApiApp` остаётся единственным входом. Рекомендация — А, Б можно добавить позже без поломки.
- **С-5. Форма `ErrorText` и место.**
  - А: строка (`ErrorText.of(error): string`).
  - Б: объект `summary` + `fields` + `toString()` — рендерер платформы (бот выделяет путь поля жирным) берёт части, не разбирая строку.
  - Рекомендация — Б. Место — корень `dmg-core`, рядом с `ErrorDef`: тексту нужна только ошибка, а клиенту транспорта `dmg-core/app` не нужен.

**Тактические — оркестратор решает сам:**

- **Т-1.** `Violation.rule: string` без фабрики (рекомендация; опечатки ID пакета ловят тесты чекеров) или `Violation.package(rule: ArchRule, …)` с правкой 29 мест.
- **Т-2.** Ссылка на каталог правил поставщика в отчёте: не в Ф4 (рекомендация; про чужие префиксы скажет строка ARC-13) или поле `rulesDoc` у поставщика.
- **Т-3.** Индекс для `incoming`/`outgoing` (наблюдение ревью Ф3): не в Ф4. В u7-school 172 узла и 230 рёбер, проход линейный; API индекс не изменит.
- **Т-4.** Пустой `label` или вид вне `ERROR_KINDS` — `label` у `SERVER_INTERNAL` (рекомендация) или `code`. Код технический, без payload.
- **Т-5.** Поле в тексте — путь `path`, а не подпись из схемы: `ErrorText` схемы не видит. Подпись — вопрос `dmg-ui`.
- **Т-6.** `RULE_RE` в `scripts/docs-check.ts:27` не трогать, хотя он повторяет `PACKAGE_RULE_PREFIXES` (рекомендация: вне границ); или импорт из `src/arch`.
- **Т-7.** Сквозной тест цепочки — в `example-app.test.ts`: там настоящий oplog JSONL и `AwaitingBus`.
- **Т-8.** Исключение в `GraphRule.check` пробрасывается (дефект поставщика).
- **Т-9.** Отказ ARC-13 пробрасывается и из `reportArchCheck` (ошибка конфигурации, как `ApiApp`); тексты начинаются с ID.

## Аудитору (`dmg-security-auditor`)

1. **От чьего имени вызывается UC.**
   - `EventSubscriber` не создаёт `Caller`, а сверка `callers` идёт тем же путём (`use-case-from-def.ts:190-195`) — обхода нет.
   - В тесте и в документах внешний слой действует от человека (резолвер) или гостя (сейчас бот так и делает: `dispatchUcAsGuest`, `wish-invite.story.ts:67`).
   - `SystemCaller` из внешнего слоя — только явно, с `from.kind: 'app'` (D-51); Policy без человека требует `allowAll`.
2. **Лог сбоя подписки** — без payload конверта (поля `F.sensitive`). Текст ошибки самого обработчика может содержать данные — это вне контроля пакета, отметить.
3. **Повторная доставка** — отсева нет, и команда из обработчика отсевом повторов не защищена (`clientRequestId` у следа события пуст). Проверить, что это записано в D-98 и в гайде.
4. **`ErrorText`.**
   - У `internal` и `unauthorized` payload в текст не попадает (сценарии с меткой).
   - У `access` в текст идёт только `denyMessage`, без `rule`.
   - У `validation` — только `path` и `message`. Но сообщения valibot по умолчанию повторяют введённое значение (`Invalid email: Received "secret@"`). Текст уходит только вызывающему; блокер ли это для полей `F.sensitive` — решение аудитора.

## Сверка с §8 `system-landscape.md`

| Пункт | Ф4 |
|---|---|
| 1–6 | не затрагиваются: формат документа графа не меняется, правила в него не пишутся |
| 7. Проверки принимают правила любого поставщика | правило — член `GraphProvider` (Р-1); вход — весь граф приложения; ID поставщика в общем отчёте; реестр ARC-13. Расхождения нет |

К видению (`vision.md`): у правила нет `label` — каталогу правил из графа (этап 3) поле понадобится, добавить его можно без смены формата. Подписка в граф не входит; связь «кто увидит событие» приносит поставщик UI, так что путь не закрыт.

## Правила (ID `docs/reference/rules.md`)

- ARC-08 (вызов из обработчика — через `api.dispatch`), ARC-10, ARC-11 (`kernel` не импортирует `app`, `graph`, `arch`), **ARC-13** (новое).
- ERR-05, ERR-07; MAN-01 (`label` ошибки непустой); MAN-16 (связь с С-3).
- CODE-01 (типы в `*.types.ts`), CODE-02, CODE-03, CODE-04 (D-97/98/99 — в шапке юнита).
- TST-03, TST-04, TST-05, TST-06, TST-08 (сбой подписки не дублирует тесты шины: проверяется своё логирование), TST-09, TST-10.
- Решения: D-14, D-43, D-47, D-48, D-51, D-56, D-92, D-95, D-97–D-99.
- Проектные: ООП вместо хелперов, простые типы, без новых зависимостей.

## Документы

`bun run docs:impact` по путям среза: `docs/concepts/{aggregate-lifecycle,caller,errors,layers,manifests}.md`, `docs/guides/{errors,event-reaction,events}.md`.

| Документ | Ф4 |
|---|---|
| `docs/decisions.md` | D-97 (4c), D-98 (4b), D-99 (4a); пометка в D-14; строка в D-92 |
| `docs/reference/rules.md` | строка ARC-13 (4c) |
| `docs/guides/event-reaction.md` §1 (`:14-19`) | строка «внешний слой — `EventSubscriber`; Def, отсева повторов и своей записи в oplog нет (D-98)» — так ФР-10 требует записать отсутствие отсева |
| `docs/guides/errors.md:45` | Ф5: строка о `ErrorText` рядом с «текстом экрана» |
| `docs/concepts/{errors,caller,layers,manifests,aggregate-lifecycle}.md`, `docs/guides/events.md` | по смыслу не затронуты; предупреждение о свежести снимает `documentarian` в Ф5 |
| гайд «Расширение графа и проверок», справочник графа, `llms.txt`, скил, `README.md` | Ф5 (ФР-13) |

Таблица «Что куда» `docs/index.md`: новых документов в Ф4 нет.

## Критерии приёмки

1. После 4a, 4b и 4c — `bun run check` зелёный. Тестов не меньше 1975; ни один существующий тест не удалён и не ослаблен.
2. `rg -n "AsyncLocalStorage" src` пуст; обработчик `EventSubscriber` получает `Trace` вторым аргументом (тест 4b).
3. Сквозной тест: запись UC из обработчика в oplog — с `correlationId` исходного запроса и `cause: { kind: 'event', eventId }` (критерий 5 spec).
4. `error-text.test.ts` перебирает `ERROR_KINDS` через `it.each`; сценарии с меткой payload для `internal` и `unauthorized` зелёные (критерий 6 spec).
5. `grep -n "ARC-13" docs/reference/rules.md` находит правило; `grep -n "D-97\|D-98\|D-99" docs/decisions.md` находит три решения; у D-14 есть пометка.
6. Нарушение игрушечного поставщика видно в отчёте `reportArchCheck` строкой `TOY-01: …`; четыре отказа ARC-13 покрыты по тексту.
7. `arch-report.test.ts` и `arch-checker.test.ts:63-108` зелёные без правки прежних ожиданий; `ArchChecker.of` без поставщиков с правилами граф не строит (тест 4c).
8. `rg -n "from '\.\./(app|graph|arch)" src/kernel/errors` пуст; `kind-switch.test.ts` зелёный.
9. `git diff --stat package.json bun.lock src/cli src/gen src/graph/graph.ts src/graph/graph-builder.ts src/graph/domain src/app/events/in-proc-event-bus.ts src/app/reaction src/app/api-app` пуст.
10. Отчёт `dmg-security-auditor` без блокеров; отчёт ревьюера содержит сверку с §8 п. 7; ответы на С-1…С-5 записаны в бриф («Решения Нурболата»).

---

## Решения оркестратора (2026-11-16)

- **Деление — 4a (текст отказа), 4b (подписка), 4c (правила поставщиков)**, как рекомендует бриф; после каждой части `check` зелёный. Ревью — одно, по diff всех частей.
- **Расхождения 1–12 приняты.**
- **Тактические вопросы — по рекомендациям брифа:** Т-1 (`Violation.rule: string` без фабрики), Т-2 (ссылки на каталог правил поставщика в отчёте нет), Т-3 (индекса для `incoming`/`outgoing` нет), Т-4 (пустой `label` — `Внутренняя ошибка`), Т-5 (поле в тексте — `path`), Т-6 (`RULE_RE` в `docs-check.ts` не трогать), Т-7 (сквозной тест — в `example-app.test.ts`), Т-8 (исключение в `GraphRule.check` пробрасывается), Т-9 (отказ ARC-13 пробрасывается из `reportArchCheck`).
- **Ответы Нурболата (2026-11-16) — открытых стратегических вопросов нет:**
  - С-1 — **А**: `GraphProvider.rules?()`, `ArchApp` расширяет `GraphApp` (Р-1, Р-2).
  - С-2 — **А**: префикс выводится из ID и принадлежит одному поставщику, префиксы пакета зарезервированы (Р-4).
  - С-3 — **А**: несобранный граф — нарушение ARC-13, отчёт доходит до конца.
  - С-5 — **Б**: `ErrorText` — объект `summary` + `fields` + `toString()`, место — корень `dmg-core` (Р-10).
  - С-4 — вызывающего выбирает обработчик (**А**); сбой ловит сама подписка (**А**); точка получения — класс в корне сборки (**А**, «единственно»), с условием: решение должно органично работать и для web-UI (подписчик плюс канал, вероятно WebSocket) с минимальными издержками. Разбор — ниже.

### Подписка и web-UI (уточнение Р-6 по ответу на С-4)

Web-UI в коде ещё нет (`ui-manifests.md`: платформы bot / web / mobile; сторис объявляет `on: Событие`). Сверка `EventSubscriber` с двумя каналами:

| | Бот (сейчас `UiApp.subscribeEvents`, `platform/core/src/ui/ui-app.ts:69-84`) | Web-UI: сервер держит WebSocket-соединения |
|---|---|---|
| Срок жизни подписчика | процесс: `start()` / `stop()` | приложение UI целиком **или** одно соединение (открыли сокет — подписались, закрыли — отписались) |
| Что делает обработчик | шлёт уведомление в Telegram, иногда вызывает UC | пересылает событие в сокет; UC вызывает редко |
| Отписка | все подписки разом при остановке | все подписки соединения разом при закрытии сокета |
| Медленный канал | отправка в Telegram | отправка в сокет |

Выводы:
- **Экземпляр `EventSubscriber` — один подписчик со сроком жизни своего канала**: процесс бота, приложение web-UI или одно WebSocket-соединение (`source` — `'bot'`, `'web'`, `'web:<соединение>'`). О канале доставки подписка не знает: обработчик получает конверт и след, дальше — его дело.
- **Добавляется `close(): void`** — снимает все подписки экземпляра разом (закрытие сокета, `UiApp.stop()`); `on()` по-прежнему возвращает точечную отписку; после `close()` экземпляр пуст и может подписывать снова. Цена — набор отписок внутри класса. Прежнее «общего `close()` нет (YAGNI)» в Р-6 отменено: без него каждый канал вёл бы свой массив отписок, как `UiApp.unsubscribers` сейчас.
- **Публикацию подписка не задерживает**: `InProcEventBus.publish` обработчиков не ждёт (`in-proc-event-bus.ts:23-28`), обёртка подписки ожидания не добавляет — медленный сокет не тормозит UC.
- **Подписчик на соединение или один на приложение UI — выбор `dmg-ui`**, класс годится для обоих. При тысячах соединений дешевле один подписчик на приложение UI и своя рассылка по соединениям: шина на каждый `publish` копирует набор обработчиков события (`in-proc-event-bus.ts:25`).
- **Не добавляется:** фильтр-предикат в `on` (обработчик фильтрует первой строкой), подписка одним вызовом на список Def (цикл у вызывающего), сериализация конверта и выбор, какие события и поля уходят в браузер (`visible`, `exposed`, `F.sensitive`) — это `dmg-ui`; запись в `dmg-ui-entry.md` (ФР-15, Ф6).

Итоговая сигнатура Р-6:

```ts
export class EventSubscriber {
  constructor(app: Pick<AppContext, 'bus' | 'logger'>, source: string);
  on<D extends AnyEventDef>(def: D, handler: TracedHandler<D>): () => void;  // точечная отписка
  close(): void;                                                             // все подписки экземпляра
}
```

Дополнение к «Red 4b» (`event-subscriber.test.ts`): `close()` снимает все подписки экземпляра и не трогает подписки другого экземпляра на той же шине; после `close()` новая подписка работает; точечная отписка после `close()` и повторный `close()` ничего не ломают. Дополнение к «Аудитору»: подписка отдаёт обработчику полный конверт — пересылка payload во внешний канал (браузер) с полями `F.sensitive` остаётся ответственностью внешнего слоя; отметить в D-98.
- **Авторам:** ничего не эмитить в репо (никаких `tsc --declaration`, пробных файлов) — только scratchpad; коммитит только оркестратор.

## Отчёты

### dmg-test-designer (Sonnet), вошло в коммит пакета `2e18463`

Заготовки и red-тесты трёх частей одним заходом: 4a — `error-text.test.ts` (16), 4b — `event-subscriber.test.ts` (11, из них 3 на `close()`) и сквозной сценарий в `example-app.test.ts` (1), 4c — `provider-rule-checker.test.ts` (13), новые сценарии в `arch-checker.test.ts` (3), `arch-report.test.ts` (1), `violation.test.ts` (1). До реализации: 43 красных по делу, `lint` зелёный.

- **Нашёл конфликт имён:** необязательный `rules?()` порта `GraphProvider` столкнулся с приватным `DomainProvider.rules()` (3 ошибки `tsc`, 4 побочных красных `tsc чист` в тестах каркаса). Решение оркестратора: приватный метод переименован в `domainRules()`.
- Сверх таблиц «Red»: `validation` с `issues: []`, `access` с пустым `denyMessage`, вид вне `ERROR_KINDS`; «граф один на все правила»; «неверный ID — отказ ARC-13 из `ArchChecker.of()`».
- Сквозной тест импортирует `TaskEvents` из `todo/contract` (ARC-07: корень сборки берёт модуль только через вход).
- Текст `GraphError` в нарушении «граф не собран» тесты сверяют по префиксу.

### Автор (Opus), коммит пакета `2e18463`

Три части по порядку 4a → 4b → 4c, тесты не правились. `bun run check` — 2021 pass / 0 fail, `bun run e2e` — ok (гейт перезапущен оркестратором). Критерии 2, 5, 8, 9 выполнены; diff по путям критерия 9 — только переименование в `domain-provider.ts`.

- **`ErrorText`**: таблица правил `Record<ErrorKind, …>`; `issues` — только если payload проходит схему `Issues`, `denyMessage` — только непустая строка. Пустой `label` или вид вне таблицы — текст `SERVER_INTERNAL` без полей (и у валидации с `issues`).
- **`EventSubscriber`**: набор точечных отписок; `off` и `close()` идемпотентны; обёртка `async` с `try/await/catch` — синхронный бросок пишется в лог сразу, шина всегда получает выполненный промис. Текст сбоя повторяет текст `InProcEventBus` (шину трогать нельзя, общего кода нет).
- **`ProviderRuleChecker`**: ID сверяются в конструкторе; граф (или `GraphError`) строится лениво и кешируется между вызовами `check()` — `report()` и `reportArchCheck` зовут `check()` повторно. Префикс принадлежит поставщику по `name`: два поставщика с одним `name` делят префикс, повтор ID ловится как «объявлено дважды».
- В D-97 образец конфига — `{ ...ExampleGraph, layout }`.

### Аудит безопасности — dmg-security-auditor (Sonnet), diff пакета `153b602..2e18463`

**Блокеров нет.**

| № | файл:строка | суть | severity | что сделано |
|---|---|---|---|---|
| 1 | `src/app/use-case/use-case-from-def.ts:338-345`; `src/app/oplog/record-mask.ts:81-86` | тексты `issues` — сообщения valibot по умолчанию, они повторяют введённое значение (`Received "secret@"`); payload `INPUT_VALIDATION` в лог операций пишется без маскирования. Поведение существовало до Ф4; `ErrorText` показывает те же тексты вызывающему | warn, не блокер фазы | решение Нурболата (2026-11-16): нейтральные сообщения в `issues()` (по `issue.type` и `issue.expected`, без `issue.received`) — отдельным срезом; запись `DEBT-3` в `debt.md` пакета (`6a4f84e`); в Ф4 не правится |
| 2 | `src/app/events/event-subscriber.ts:55-69` | текст исключения обработчика и `stack` пакет не контролирует | note | строка в гайде: данные события в текст исключения не вставлять |
| 3 | `docs/guides/event-reaction.md:20` | в гайде не сказано, что команда из обработчика отсевом повторов не защищена | warn | гайд дополнен (`d456083`) |
| 4–6 | `src/arch/provider-rule-checker.ts` | реестр ID покрывает все префиксы пакета; подменить или заглушить правила пакета поставщик не может; несобранный граф и исключение правила дают ненулевой код, пропуск не молчаливый | note | тест кода выхода 1 при несобранном графе добавлен (`d456083`) |

По вопросам брифа: подписка `Caller` не создаёт и прав не добавляет; в логе сбоя payload конверта нет; у `internal`, `unauthorized`, `not_found`, `conflict` в тексте только `label`, у `access` — только `denyMessage`; пересылка payload с `F.sensitive` во внешний канал записана в D-98 как забота внешнего слоя.

### Ревью Ф4 — dmg-reviewer (Opus), diff пакета `153b602..2e18463`; доработка — коммит `d456083`

**Итог: 0 error, 2 warn, 7 note.** Оба warn закрыты в `d456083` (`check` — 2025 pass, `e2e` — ok). Решений Нурболата не потребовалось.

| № | ID | файл:строка | суть | severity | что сделано |
|---|---|---|---|---|---|
| 1 | корректность (Р-10) | `src/kernel/errors/error-text.ts:21` | `fields` — сам массив `payload.issues`: лишние ключи проблемы (схема их не отсекает) доходили до рендерера | warn | копия `{ path, message }`, тест на лишний ключ |
| 2 | тесты (Т-9) | `src/arch/arch-report.test.ts` | отказ ARC-13 из `reportArchCheck` не закреплён тестом | warn | два теста: отказ пробрасывается без отчёта; несобранный граф — нарушение и код 1 |
| 3 | корректность | `src/app/events/event-subscriber.ts:50-56` | если бросает сам `logger.error`, промис обёртки отклоняется | note | оговорка в D-98: условие — логгер не бросает |
| 4 | тесты | `src/arch/provider-rule-checker.test.ts` | кеш графа при повторном `check()` без теста | note | тест добавлен |
| 5 | CODE-04 | `src/kernel/errors/core-errors.ts:4` | JSDoc `Issues` ссылался на потребителя | note | исправлено |
| 8, 9 | документы, читаемость | D-99; `error-text.ts:47` | неточная формулировка отвергнутого `switch`; ошибка создавалась ради `label` | note | исправлено |
| 6, 7 | вне границ | `src/graph/domain/graph-app.types.ts:6`; D-97 и `example.arch.ts` | JSDoc «как у `ArchApp.def`» устарел; образец `{ ...ExampleGraph, layout }` расходится с `ExampleArch` | note | **в Ф5** — вместе с расширением-образцом и документами |

- **Таблицы «Red»** покрыты полностью; прежние ожидания `arch-report.test.ts` и `arch-checker.test.ts` не менялись.
- **Критерии приёмки 1–10** выполнены.
- **§8 п. 7** — без расхождений. **Ф5 ложится без правки ядра графа и `ArchChecker`:** вид `screen`, ребро `uses`, правило `SCR-01` через `graph.outgoing`, `ArchApp = { ...ScreenGraph, layout }`, реакция — `EventSubscriber` и `api.dispatch(…, caller, trace)`.
- **Отклонения** (переименование `domainRules`, пустой `label`, кеш графа, образец в D-97) — приняты.
- **Кандидаты в чистку тестов (TST-08)** — на триаж финального гейта: три сценария `arch-checker.test.ts` («поставщики без правил», «неверный ID из `of()`», «`TOY-01` — последняя строка `report()`») повторяют тесты `provider-rule-checker.test.ts` и `arch-report.test.ts`.

