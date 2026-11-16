# Бриф Фазы 4: `dmg-ui-core_20261116` — исполнитель и контракт канала

Бриф записан оркестратором 2026-11-16 (черновик — `dmg-tech-lead`, Opus). Закрывает ФР-3 (исполнение), ФР-4…ФР-8; критерии 5, 6 (на уровне исполнителя), 12, 13. Репо — `~/dev/tools/dmg/dmg-ui` (HEAD `31f054b`, `dmg-core` по тегу `v0.6.0`; базовая линия — 347 тестов в 45 файлах, зелёные). Правка `dmg-core` по С-2 сделана: релиз `v0.6.0` (`7a4110e`, D-102). Номера решений пакета (`D-UI-<n>`) выдаются в Ф7: здесь решения без номеров.

## Решения оркестратора по черновику

- **Модели** — по плану фазы: `dmg-test-designer`, авторы А и Б (`general-purpose`), ревью — Opus: образца исполнителя нет. `dmg-security-auditor` — модель роли.
- **Коммиты.** Шаг А коммитится без тестов среза 3: `src/server/**/*.test.ts`, тесты графа по С-6 и `testing/ui-two-users.test.ts` оркестратор выносит из дерева на время коммита и возвращает (как в Ф2 и Ф3).
- **Тактические Т-1…Т-9 приняты** как в черновике.
- **Стратегические С-1…С-6** заданы Нурболату 2026-11-16 (чат и logger-bot). С-2 и С-3 отвечены; по остальным ответа за 3 минуты не было — по инструкции «Автопилот» приняты рекомендованные варианты (переиграть дёшево):
  - **С-1 — (а):** серверная часть — вход `dmg-ui/server`; ФР-1 spec дополнен.
  - **С-2 — (а), ответ Нурболата:** релиз `dmg-core` `v0.6.0` (минорный; `1c23b14` — код и документы, `7a4110e` — версия; D-102 пакета): корень отдаёт `Trace`, `TraceJson`, `Cause`, `TraceChannel`, `RequestMeta`. `main` и тег запушены 2026-11-16. `dmg-ui` — peer `^0.6.0`, тег `#v0.6.0` (`31f054b`). `TraceRef` не вводится: в портах и записях наблюдателя — `TraceJson` корня `dmg-core`; сервер восстанавливает `Trace.fromJSON` и на мусор отвечает отказом, а не броском наружу.
  - **С-4 — (а):** реестр `CodeLoaders` в корне сборки. Переиграть: поле `code` в манифесте, реестр удаляется.
  - **С-5 — (а):** контракт канала — порты и объекты ядра, без `interface Channel`. Переиграть: интерфейс поверх тех же портов.
  - **С-6 — (а):** `recipients.from: 'query'` реализуется в этой фазе. Переиграть: вариант аддитивный — удалить ветвь union, ребро `recipients` и проверки UI-18.
  - **С-3 — (а), ответ Нурболата:** шаги `command` / `done` / `caught`.
- **Расхождение 10 черновика снято:** spec называет версию `dmg-core` сам; после С-2 — `0.6.0`.
- **Вход для Ф7 (долг и записи):**
  - `dmg-core` DEBT-3: триггер «первый потребитель показывает `ErrorText` человеку» сработал в этой фазе; `InputRejection.text` несёт сообщение valibot с введённым значением (расхождение 9) — сообщить Нурболату в итоге фазы, запись в `debt.md` пакета — с его согласия.

## Границы

Репо `dmg-ui`:
- **Новый `packages/core/src/runtime/`** — исполнитель экрана, вход `dmg-ui` (корень). Импорты: `valibot`, корень `dmg-core`, соседи по `src/` кроме `graph/` и `server/`.
- **Новый `packages/core/src/server/`** — серверная часть, вход `dmg-ui/server` (С-1). Импорты: `valibot`, `dmg-core`, `dmg-core/app`, `dmg-core/graph`.
- Правки Ф2 и Ф3 в границах пакета:
  - `screen/screen-code.ts` и `screen-code.types.ts`: `load`, `actions`;
  - `screen/screen-logic.ts`: `fields` для `locals`;
  - `manifest/notification-def.types.ts`: `recipients.from: 'query'` (С-6);
  - `graph/` (`ui-props.ts`, `ui-edges.ts`, `ui-kinds.ts`, `rules/recipient-fields.rule.ts`) — по С-6.
- `packages/core/testing/`:
  - `ui-fixture-code.ts` — `load` и шаги действий;
  - новый `ui-runtime-fixture.ts` — заглушки портов, `MemoryUiObserver`, JSON-обёртка портов, загрузчики фикстуры.
- `checks/core-import-scanner.ts` (+ тест) — зоны `runtime`, `server`, «код экрана»; `checks/package-manifest.test.ts`; `package.json` — `exports` `./server`.

Не трогать: учебные каналы и учебный пример (Ф5, Ф6), документы пакета (Ф7), `dmg-core` (кроме С-2), код u7-school.
Peer-зависимости — только `dmg-core` и `valibot`. В `src` нет `init(`, полей с `!`, `any`, слов канала.

## Решения брифа

Это умолчания. Стратегическое вынесено в «Открытые вопросы».

1. **Две части.**
   - **Исполнитель экрана** (`runtime/`) знает манифесты, код экрана и два порта. Порты, Caller, `ApiApp`, шина ему не видны.
   - **Серверная часть** (`server/`) держит привязки к `ApiApp` или `ModuleApi`, к `EventSubscriber`, к `DeclaredSet` и `DefIndex`.
   - Между ними — только JSON: адрес (`AddressJson`), вход, `SerializedResult`, сигнал перечитывания, след в JSON.
   - Почему так: `DeclaredSet` есть только в `dmg-core/app` (`app/index.ts:118`), `DefIndex` — только в `dmg-core/graph` (`graph/index.ts:6`), а исполнитель обязан работать без них (критерий 11).

2. **Порты исполнителя** (`runtime/ports.types.ts`):
   ```
   UcCall      = { node: string; uc: string; input: unknown; trace: TraceRef }  // node — id узла графа (экран, уведомление, узел канала)
   UcPort      = { call(call: UcCall): Promise<SerializedResult> }
   RefreshSignal = { event: string; eventId: string; trace: TraceRef }          // payload не передаётся
   RefreshPort = { watch(address: AddressJson, listener: (s: RefreshSignal) => void): () => void }
   ```
   - Ответ исполнитель восстанавливает по Def: `uc.restoreResult(wire)` (`dmg-core/src/domain/contracts/use-case-def.ts:117`, корень).
   - `TraceRef` — это `TraceJson` корня `dmg-core` (С-2, D-102): отдельного типа в `dmg-ui` нет, в сигнатурах ниже читать `TraceJson`.
   - Подписку держит серверная часть. `watch` возвращает отписку: цикла сборки нет, всё собирается в один проход.

3. **Только объявленное — на двух сторонах, это разные сценарии.**
   - **Исполнитель** сверяет вызов кода экрана с манифестом по идентичности Def. Загрузка вызывает только `reads` и только query UC. Действие вызывает только свой `uc`, причём сам исполнитель (п. 6). Нарушение — дефект (п. 9). Это критерий 5 на уровне исполнителя.
   - **Сервер** считает JSON недоверенным:
     - `UcRoutes` переводит имя UC в Def внутри объявленного узлом (`reads ∪ actions[].uc` экрана, `reads` уведомления, `uses` узла канала);
     - проверка — через `new DeclaredSet(...)` узла (`app/uow/declared-set.ts:10-35`);
     - модуль UC находит `DefIndex.from(set.app.modules).moduleOf(uc)` (`graph/def-index.ts:36,53`);
     - не объявлено или узел неизвестен — `CoreErrors.OPERATION_NOT_FOUND` (`kernel/errors/core-errors.ts:79`) плюс `logger.warn`, UC не вызывается.
   - Два одноимённых UC в одном узле — бросок в конструкторе `UcRoutes`.
   - Command UC при `trace.cause.kind === 'event'` сервер не исполняет: `SERVER_INTERNAL` плюс `logger.error` (критерий 5, «command UC по событию»).

4. **Вызывающий не входит в порт.**
   - Канал превращает свою личность в источник вызывающего: `CallerSource<U> = { subjectId: string | undefined; resolve(trace: Trace): Promise<Result<Caller<U>, DomainError>> }`.
   - `UiServer.session(source)` возвращает `UiSession`, который реализует `UcPort` и `RefreshPort`.
   - Caller разрешается на каждый вызов с его следом — так делает образец (`testing/example/screen/tasks-screen.ts:107`). Иначе истёкшее делегирование жило бы в сессии.
   - Пример совместимого резолвера — `ExampleCallerResolver.resolve(uuid, trace, claim?)`.
   - `subjectId` — субъект для сопоставления событий; у заместителя это замещаемый (`kernel/caller/caller.ts:243-245`).

5. **Карта «Def → загрузчик кода»** — `CodeLoaders` (С-4):
   - создаётся в корне сборки: `CodeLoaders.of(set, [CodeLoader.screen(Def, () => import(...).then(...)), CodeLoader.notification(...)])`;
   - экран или уведомление набора без загрузчика — бросок со списком имён;
   - загрузка — при первом открытии, промис кэшируется и общий у всех исполнителей;
   - манифест кода не знает: граф строится без загрузки, тест «загрузчик не вызван до `open`».

6. **Код экрана, дополнения к `ScreenCode<D>`** (С-3).
   - Загрузка: `load?(ctx: LoadContext<D>): Promise<Result<DataOf<D>, DomainError>>`, где `LoadContext = { params; read: ReadPort<D>; context: ActionContext }`. `read(uc ∈ D['reads'], input)` возвращает `Promise<Result<OutputOf, UseCaseErrorOf>>`.
   - Действия: `actions?: Partial<ActionSteps<D>>`, где `ActionStep = { command?(ctx): unknown; done(ctx, output): Transition; caught?(ctx, error): Transition }`.
     - `ctx = { params, data, state, input, context }`;
     - без `command` вход UC равен входу действия;
     - `done` обязателен для каждого действия;
     - `caught` вызывается только для кодов из `catches`.
   - Проверки в конструкторе `ScreenUnit` (как у `initialState` в Ф2): нет `load`, нет `done` у действия — бросок с именем.
   - Типизация входа и выхода UC в шаге — Т-3.

7. **Контекст.**
   - `ActionContext = { locale: string; timeZone: string }` получают `load` и шаги действия. Вызывающего код не видит — ФР-4, Т-9 Ф2.
   - `RenderContext = ActionContext & { delegate: boolean; readOnly: boolean }` даёт канал при `open`/`restore`; исполнитель кладёт его в вид (ФР-7).
   - Признаки берутся из Caller помощником сервера `RenderFlags.of(caller)`.
   - При `readOnly` исполнитель делает недоступными действия с `uc` (С-4 Ф2 «а»). В `dmg-core` command у readOnly и так отказывает (`app/use-case/use-case-from-def.ts:210-213`): это вторая линия, а не замена.

8. **Исполнитель и экземпляр** (`ScreenRuntime`, `ScreenInstance<D>`).
   - `new ScreenRuntime({ set, codes, ucs: UcPort, refresh: RefreshPort, observer })` — на одну личность (сессию канала).
   - `open(address, { context, trace })` и `restore(json: unknown, { context, trace })`. Второй возвращает `Promise<Result<ScreenInstance, AddressRejection>>`.
   - Снимок `InstanceJson = { address: AddressJson; state: unknown; revision: number }`.
   - При восстановлении: адрес через `AddressCodec.decode` → загрузка → `ScreenLogic.restoreState(raw, data)`. Состояние не по схеме становится начальным.
   - Методы экземпляра:
     - `act({ action, input, revision, confirmed?, trace })` → `ActionOutcome`;
     - `local({ name, input })` → `LocalOutcome`;
     - `refresh(signal)`;
     - `view(): InstanceView`, `snapshot(): InstanceJson`;
     - `onChange(listener): () => void`;
     - `close()` — снимает `watch`.
   - **Ревизия** — целое; растёт только при загрузке и перечитывании (design §5, spec ФР-4). Локальное действие её не меняет, доступность перепроверяется при исполнении.
   - **Очередь** (`InstanceQueue`) — цепочка промисов на экземпляр: `act`, `local` и `refresh` идут строго по одному.
   - **Порядок `act` на его очереди:**
     1. экземпляр закрыт → `unavailable/closed`;
     2. ревизия не совпала → `stale`;
     3. имя не из манифеста → `unavailable/unknown` (имя к манифесту приводит исполнитель);
     4. `readOnly` и у действия есть `uc` → `unavailable/readOnly`;
     5. `available` = false → `unavailable/disabled`;
     6. есть `confirm`, а `confirmed` нет → `confirm`;
     7. `checkInput` → `rejected` (UC не вызван);
     8. `command`;
     9. вызов `uc` через порт;
     10. `done` или `caught`;
     11. проверка перехода.
   - **Проверка перехода** (`Transition` различается через `instanceof Address`, дискриминатор не нужен):
     - адрес на экран вне `targets()` и не свой → дефект;
     - выход не из `exits` своего экрана → дефект;
     - выход: экземпляр закрывается, исход `exited`;
     - свой экран с равными параметрами — перечитывание на месте (ревизия + 1), исход `stayed`;
     - иначе — `moved`, а открывать ли новый экземпляр и закрывать ли старый, решает канал.
   ```
   ActionOutcome =
     | { kind: 'moved'; address: AddressJson } | { kind: 'stayed'; revision: number }
     | { kind: 'exited'; exit: string; data?: unknown }
     | { kind: 'rejected'; issues: readonly FieldIssue[] }
     | { kind: 'refused'; refusal: Refusal } | { kind: 'stale'; revision: number }
     | { kind: 'unavailable'; reason: 'unknown' | 'disabled' | 'readOnly' | 'closed' }
     | { kind: 'confirm'; label: string; description: string }
   Refusal = { code: string; text: string; caught: boolean }
   LocalOutcome = { kind: 'changed' } | { kind: 'rejected'; issues } | { kind: 'unavailable'; reason }
   InstanceView = { screen: id; address: AddressJson; revision; status: 'ready' | 'refused';
     data?; state?; refusal?; context: RenderContext; primary?;
     actions: { name; available; fields: ActionField[]; confirm? }[]; locals: { name; available; fields }[] }
   ```

9. **Отказ и дефект.**
   - Текст отказа — `ErrorText.of(error).summary` (`kernel/errors/error-text.ts:45`), только главная строка: у валидации поля не идут (DEBT-3 `dmg-core`, `debt.md:30-35`). `caught` — код есть в `catches` экрана.
   - Отказ загрузки — `status: 'refused'`.
   - **Дефект** — бросок кода экрана, необъявленный UC, переход или выход, данные или состояние не по схеме. Исполнитель не бросает наружу: исход `refused` с `SERVER_INTERNAL`, `caught: false` и запись наблюдателя `defect` с текстом причины (Т-1).

10. **Перечитывание.**
    - Сервер в `watch` декодирует адрес: мусор — бросок, `AddressRejection` не уходит в подписку.
    - Подписка: по одной на событие из `refresh` экрана через `EventSubscriber(context, 'ui:<набор>')` (`app/events/event-subscriber.ts:18-35`).
    - Совпадение — хотя бы одна запись `RefreshOn.matches(payload, params, source.subjectId)` (`manifest/refresh-on.ts:27-44`). Тогда уходит сигнал `{ event, eventId: envelope.eventId, trace: trace.toJSON() }`.
    - Исполнитель ставит перечитывание в очередь; `read` идёт со следом сигнала. В логе операций причиной становится событие (`docs/decisions.md:374`), цепочка продолжается — критерий 6.
    - Чужое событие отсекает сервер по `subjectId` сессии, а не по данным клиента.

11. **Уведомления — `UiNotifier`** (сервер, один на приложение UI):
    - подписка на `event` каждого `UiAppDef.notifications`;
    - получатели: `from: 'payload'` — значения полей; `from: 'query'` — С-6;
    - на каждого получателя: `RecipientCallers.resolve(uuid, trace)` → код уведомления `NotificationCode<D>` через `CodeLoaders` → `load({ payload, read })`, где `read` привязан к получателю и `trace` события (данные читаются от имени получателя, решает Policy) → данные по схеме → `links?(data, payload): readonly Address[]` (только экраны из `links()`) → `NotificationDelivery.deliver({ notification: id, recipient, data, links: AddressJson[], cause: { event, eventId }, trace })`;
    - после доставки — запись `notified`;
    - отказ чтения или резолвера — запись `refused`, доставки нет;
    - сбой доставки — `logger.error` без данных.
    - `eventId` — идентификатор события-причины для отсева повторов: это политика канала.

12. **Наблюдатель** — `UiObserver = { record(entry: UiRecord): void }` (синхронный, не бросает, как `logger`):
    ```
    UiRecord = { node: string; trace: TraceRef; instance?: string } & (
      | { kind: 'opened' | 'refreshed'; revision: number }
      | { kind: 'acted'; revision: number }
      | { kind: 'outcome'; outcome: ActionOutcome['kind']; to?: string; exit?: string; fields?: readonly string[] }
      | { kind: 'refused'; code: string; caught: boolean }
      | { kind: 'notified'; recipient: string; eventId: string }
      | { kind: 'defect'; text: string })
    ```
    - `node` — `UiIds.screen`, `UiIds.action(screen, name)` (`address/ui-ids.ts:55,70`) или `UiIds.notification`.
    - Вход, данные, payload и тексты замечаний в записи не идут. От `rejected` остаются только имена полей.
    - **След рождает канал** на входящий сигнал, а событие — сервер (`Trace.fromEvent`, `event-subscriber.ts:27`). Исполнитель следов не создаёт, только передаёт. `instance` — `crypto.randomUUID()` экземпляра.

13. **Поля входа локального действия** — `ScreenLogic.fields(name)` принимает имена `locals` (вход из ревью Ф2). Пространство имён общее (UI-21).

14. **Узлы канала** (ФР-8, сигналы канала):
    - `UiServer` принимает `nodes?: readonly { id; uses: readonly AnyUseCaseDef[]; listens: readonly AnyEventDef[] }[]`;
    - `session.on(nodeId, event, handler)` сверяет `DeclaredSet(listens)`, необъявленное событие — бросок;
    - `UcPort` с `node: <id>` проходит те же `UcRoutes`.

15. **Бэкенды вызова** (`UcDispatch<U>`):
    - `ApiAppDispatch(api)` → `api.dispatchByName(module.name, UseCaseDef.commandOf(uc, input), caller, trace)` (`app/api-app/api-app.ts:61-74`), затем `uc.serializeResult`;
    - `ModuleApiDispatch(apis: readonly ModuleApi[])` → `ModuleApi.dispatch` (`app/client/module-api.ts:46-58`).

16. **Зоны импортов** (`checks/core-import-scanner.ts:17-45`), три зоны вместо двух плюс одна новая:
    - **ядро** — `src/` кроме `graph/`, `server/`; разрешено `valibot`, `dmg-core`; `forbiddenPaths` `testing`, `src/graph`, `src/server`;
    - **граф** — как сейчас;
    - **сервер** — `src/server/`; разрешено `valibot`, `dmg-core`, `dmg-core/app`, `dmg-core/graph`; `forbiddenPaths` `testing`, `src/graph`;
    - **код экрана** (новая) — файлы `packages/core/testing/*-code.ts`; разрешено `valibot`, `dmg-core`, `dmg-ui`, `dmg-core/testing/example` (контракты домена учебного приложения) и относительные пути внутри `testing/`; `src/` по относительному пути запрещён, импорт — по имени `dmg-ui`.

    Тест импортов кода экрана — это критерий фазы и задел для критерия 2.

## Шаги

Модель фазы — Opus: образца исполнителя нет.

1. **`dmg-test-designer`** — red-тесты срезов 2 и 3 (список ниже) и фикстуры. Прогон: новые файлы падают на отсутствующих модулях, остальное зелёное, `biome` чист.
2. **Автор А** — исполнитель экрана (срез 2). Коммит без `src/server/**/*.test.ts` и `testing/ui-two-users.test.ts`: оркестратор выносит их на время коммита, как в Ф3.
3. **Автор Б** — серверная часть, уведомления, `from: 'query'` (срез 3).
   - Идёт после А: берёт типы портов, `NotificationCode`, `CodeLoaders`.
   - Общие файлы: `index.ts`, `checks/core-import-scanner.ts`, `package-manifest.test.ts`.
4. **`dmg-security-auditor`**: допуск по узлу на сервере, `Trace.fromJSON` на мусоре, чтение от имени получателя, утечки payload, данных и входа в сигнал, запись наблюдателя, текст отказа, `InputRejection.text`.
5. **Ревью** (`dmg-reviewer`, Opus): `CODE-01…04`, `TST-*`, `typescript.md`, ARC-13, нейтральность канала.
6. Гейт — `bun run check` пакета, запускает оркестратор.

Задачи плана → шаги:

| Задача плана | Шаг |
|---|---|
| порт вызова UC | А (типы, сторона исполнителя), Б (привязки) |
| исполнитель | А |
| события | А (перечитывание в экземпляре), Б (подписка, уведомления) |
| наблюдатель | А (записи экрана), Б (`notified`) |
| контекст рендера и контракт канала | А |

## Срез 1. Red-тесты (`dmg-test-designer`)

Тесты лежат рядом с кодом, 10–20 строк каждый (TST-04), один сценарий — один тест. Сквозной тест один (TST-09). Без слов канала в `src`.

**Фикстуры** (`packages/core/testing/`):
- `ui-fixture-code.ts`:
  - `load` списка и карточки через `read(ListTasksUcDef, {})`, карточка ищет запись по `taskId`;
  - шаги действий: `open` → `done` в `TaskCardScreenDef.at`; `create` → `done` в `exits.created.with({ taskId })`; `next` → свой экран с `index + N`; `completeSelected` → `command` `{ taskId: state.selected[0] }` (Т-6); `back`, `complete`, `assign`;
  - код уведомления `TaskAssignedNotificationCode`;
  - импорт — по имени `dmg-ui`.
- `ui-runtime-fixture.ts`:
  - `StubUcPort` — записывает `UcCall`, отвечает заданным `SerializedResult`;
  - `StubRefreshPort` — `emit(signal)`;
  - `MemoryUiObserver`;
  - `jsonPorts(ucs, refresh)` — каждый вызов проходит `JSON.parse(JSON.stringify(...))` в обе стороны;
  - `fixtureCodes` (`CodeLoaders`), `testRenderContext`.

**`src/runtime/code-loaders.test.ts`:**
- экран набора без загрузчика — бросок с именем;
- загрузчик вызывается один раз на два `open` и два исполнителя;
- до `open` не вызван.

**`src/runtime/screen-runtime.test.ts`** (открытие и восстановление):
- `open`:
  - данные по схеме, ревизия 1, статус `ready`;
  - `UcCall.node` — `id` экрана;
  - запись `opened` с `node` и следом.
- Отказы загрузки:
  - отказ UC → `refused`, `text` = `ErrorText.summary`;
  - код из `catches` → `caught: true`;
  - отказ `INPUT_VALIDATION` с `issues` → только главная строка, без строк полей.
- Дефекты:
  - `read` необъявленного UC (критерий 5) → `refused` `SERVER_INTERNAL` и `defect` «не объявил UC»;
  - `read` command UC → `defect`;
  - данные не по схеме → `defect`.
- Восстановление:
  - круг `snapshot()` → `restore` даёт тот же адрес и состояние;
  - состояние не по схеме → начальное (критерий 12);
  - `malformed`, `unknownScreen`, `invalidParams` → отказ восстановления.

**`src/runtime/screen-instance.test.ts`** (действия):
- переходы: `moved` на экран из `to`; `stayed` на свой экран с равными параметрами (ревизия + 1, `onChange`); `exited`, после него `act` → `unavailable/closed`;
- критерий 5: необъявленный переход → дефект; необъявленный выход → дефект;
- `confirm`: без `confirmed` UC не вызван; с `confirmed` вызван;
- вход не по схеме → `rejected` с полем, UC не вызван (критерий 12);
- `available` = false → `unavailable/disabled`; неизвестное имя → `unavailable/unknown`;
- `readOnly`: действие с `uc` → `unavailable/readOnly`, действие без `uc` доступно; вид помечает так же;
- отказы: неперехваченный → `refused` (только главная строка); перехваченный → переход из `caught`; код из `catches` без `caught` → `refused` с `caught: true`;
- устаревшая ревизия → `stale`, UC не вызван (критерий 12);
- очередь: два `act` подряд с ревизией 1 — первый `stayed`, второй `stale`;
- `command` строит вход UC из состояния;
- `context` (язык, зона) доходит до `load` и шагов;
- локальное действие: `changed` и `onChange`; вход не по схеме → `rejected`.

**`src/runtime/screen-refresh.test.ts`:**
- сигнал → перечитывание, ревизия + 1, `read` получил след сигнала, запись `refreshed`;
- сигнал во время действия ждёт его конца (очередь);
- `close()` снимает `watch`.

**`src/runtime/ui-observer.test.ts`** (критерий 13):
- последовательность `opened → acted → outcome` с `id` действия `exampleUi/todo/taskList/create` и следом;
- `refused` и `defect`;
- `JSON.stringify` записей не содержит входа, данных и названия задачи (`F.sensitive`).

**`src/runtime/json-boundary.test.ts`:** сценарий открытие → действие → перечитывание через `jsonPorts` даёт те же исходы, что без них. Задел критерия 11.

**`src/screen/screen-logic.test.ts`** (дополнить): `fields('toggle')` — поля и варианты локального действия.

**`src/server/uc-routes.test.ts`:**
- имя → Def и модуль (`DefIndex`);
- UC, не объявленный узлом, → `OPERATION_NOT_FOUND`, диспетчер не вызван;
- неизвестный узел → то же;
- одноимённые UC в узле → бросок.

**`src/server/ui-session.test.ts`:**
- Caller разрешается на каждый вызов со следом `Trace.fromJSON`; отказ резолвера → `err`; мусор вместо следа → отказ, а не бросок наружу;
- command UC со следом события → отказ без вызова (критерий 5);
- `watch`:
  - своё событие → сигнал с `eventId` и причиной-событием, без payload;
  - событие другого субъекта → сигнала нет;
  - другие параметры → сигнала нет;
  - после отписки → нет;
- узел канала: `on` необъявленного события → бросок (план: «необъявленное событие»).

**`src/server/ucs-dispatch.test.ts`:**
- `ApiAppDispatch` на учебном приложении: `SerializedResult` ок и отказ;
- `ModuleApiDispatch` с заглушкой `CommandTransport` → ответ без изменений.

**`src/server/ui-notifier.test.ts`:**
- `from: 'payload'`: доставка получателю, `read` от его Caller, `cause.eventId`;
- отказ резолвера получателя → доставки нет, запись `refused`;
- `from: 'query'` (С-6): получатели из полей выхода UC, вызванного `SystemCaller` `{ kind: 'app' }`;
- `links` вне `links()` → дефект;
- запись `notified` без payload.

**`testing/ui-two-users.test.ts`** — один сквозной тест (критерии 5, 6). `ExampleApp` + `AwaitingBus` + `UiServer` + два исполнителя A и B:
- A создаёт задачу действием → экран A перечитан, у B ревизия прежняя и `listTasks` от B не вызывался;
- в логе операций у `listTasks` A — `cause: { kind: 'event' }` и `correlationId` запроса создания;
- A назначает задачу B → доставка только B, в логе `listTasks` с `subjectId` B и причиной-событием.

**Граф** (по С-6):
- `recipient-fields.rule.test.ts` — вариант `query`: UC не query; нет `system` в `callers`; ключ входа не из payload;
- `ui-graph-provider.test.ts` — ребро `recipients` у отдельного Def в тесте. Фикстура не меняется, счётчики `:264` (22 ребра) и `:399` (7 действий) не трогаются.

**`checks/`:**
- `package-manifest.test.ts`:
  - ключи `exports` — `.`, `./graph`, `./server`, `./testing`;
  - состав корня плюс классы `runtime/`;
  - состав `dmg-ui/server`;
  - сервер не попадает в корень.
- `core-import-scanner.test.ts`:
  - `dmg-core/app` и `/graph` разрешены только в `src/server/`;
  - `runtime/` не импортирует `server/` и `graph/` относительно;
  - зона «код экрана»: `dmg-core/app`, `/graph`, `/arch`, `node:`, `bun:` — нарушения;
  - реальное дерево — ноль нарушений.

## Срез 2. Исполнитель экрана (автор А)

| Файл (`packages/core/src/`) | Содержимое |
|---|---|
| `runtime/ports.types.ts` | `UcCall`, `UcPort`, `RefreshSignal`, `RefreshPort`, `TraceRef` |
| `runtime/context.types.ts` | `ActionContext`, `RenderContext` |
| `runtime/outcome.types.ts` | `ActionOutcome`, `LocalOutcome`, `Refusal`, `InstanceView`, `InstanceJson` |
| `runtime/ui-observer.types.ts` | `UiObserver`, `UiRecord` |
| `runtime/code-loaders.ts` | `CodeLoaders`, `CodeLoader` |
| `runtime/screen-unit.ts` | `ScreenUnit` — Def, код, `ScreenLogic`; проверка `load` и `done` |
| `runtime/declared-reads.ts` | `DeclaredReads` — `ReadPort` экрана или уведомления поверх `UcPort`; query-only, только объявленные |
| `runtime/refusal-text.ts` | `RefusalText` — `Refusal` из `DomainError` и `catches` |
| `runtime/instance-queue.ts` | `InstanceQueue` |
| `runtime/action-run.ts` | `ActionRun` — порядок шагов п. 8, проверка перехода |
| `runtime/screen-instance.ts`, `runtime/screen-runtime.ts` | экземпляр и исполнитель |
| `runtime/notification-code.ts` | `NotificationCode<D>` — `load`, `links?` (исполняет сервер, пишут как код экрана) |
| `screen/screen-code.ts`, `screen-code.types.ts` | `load`, `actions`, `ActionStep`, `LoadContext`, `ReadPort` |
| `screen/screen-logic.ts` | `fields` для `locals` |
| `index.ts` | экспорт классов и типов `runtime/` |

Плюс зоны «ядро» и «код экрана» в сканере, фикстуры кода.

Критерии среза:
- тесты `runtime/`, `screen-logic` и `checks/` зелёные, `bun run check` зелёный (без тестов среза 3);
- `runtime/` не импортирует `dmg-core/app` и `/graph`;
- нет `init(`, `!`, `any`.

## Срез 3. Серверная часть и уведомления (автор Б)

| Файл (`packages/core/src/server/`) | Содержимое |
|---|---|
| `ucs-dispatch.types.ts`, `api-app-dispatch.ts`, `module-api-dispatch.ts` | `UcDispatch<U>` и два бэкенда |
| `uc-routes.ts` | `UcRoutes` — узел → `DeclaredSet`, имя → Def, `DefIndex.moduleOf` |
| `ui-session.ts` | `UiSession` — `UcPort`, `RefreshPort`, `on` узла канала |
| `recipient-list.ts` | `RecipientList` — `payload` и `query` |
| `ui-notifier.ts` | `UiNotifier` |
| `render-flags.ts` | `RenderFlags.of(caller)` |
| `ui-server.ts`, `server.types.ts` | `UiServer`; `CallerSource`, `RecipientCallers`, `NotificationDelivery`, `DeliveredNotification` |
| `index.ts` | вход `dmg-ui/server` |

Плюс:
- `RecipientsSpec` (union);
- граф — ребро `recipients` и `UI-18` для `query` (С-6);
- `package.json` `./server`;
- зона «сервер» в сканере;
- `testing/ui-two-users.test.ts` зелёный.

Критерии среза:
- все тесты зелёные, `bun run check` зелёный;
- `dmg-core/app` — только в `src/server/`;
- корень `dmg-ui` не тянет `server/`.

## Было → станет

| Было | Станет |
|---|---|
| `ScreenCode` — только чистая часть (`screen/screen-code.ts:23-46`) | плюс `load`, `actions` (шаги) |
| `fields` только для `actions` (`screen/screen-logic.ts:120-149`) | плюс `locals` |
| `RecipientsSpec = { from: 'payload' }` (`manifest/notification-def.types.ts:65-68`) | union с `from: 'query'` (С-6) |
| входы `.`, `./graph`, `./testing` (`package.json`) | плюс `./server` |
| `dmg-core/app` запрещён во всём `src` (`core-import-scanner.ts:34`) | разрешён только в `src/server/` |
| исполнения, портов и наблюдателя нет | `runtime/`, `server/` |

## Сохраняемое поведение

- Контракты Ф2 и Ф3 не меняются: `ScreenDef`, `Address`, `AddressCodec`, `ScreenLogic` (кроме расширения `fields`), `Transition` (без дискриминатора), правила UI-01…UI-23.
- Тесты, закрепляющие состав, — правятся осознанно:
  - `checks/package-manifest.test.ts:12-18` (ключи `exports`) и `:30-49` (точный список корня);
  - `checks/core-import-scanner.test.ts:57-61` (`dmg-core/app` вне белого списка — остаётся для `runtime/`, добавляется кейс `server/`) и `:188` (реальное дерево).
- Остаются зелёными без правки:
  - `channel-word-scanner.test.ts:128` и `package-directions.test.ts:118` — на реальном дереве;
  - `ui-graph-provider.test.ts:264` и `:399` — фикстура манифестов не меняется.
- `dmg-core-example.test.ts` не затрагивается.

## Внешние зависимости

- **Корень `dmg-core`:** `Result`/`ok`/`err`, `ErrorText` (`index.ts:148`), `SerializedResult` (`:159-162`), `UseCaseDef` (`restoreResult`, `commandOf`), `CoreErrors`, `Caller` и его виды, `SystemCaller`, `OperationRef` (`kind: 'app'`, `kernel/caller/caller.types.ts:22-26`), `DomainError`, `AnyUseCaseDef`, `AnyEventDef`.
- **`dmg-core/app`** (только `server/`): `ApiApp` (`dispatchByName`), `ModuleApi`, `EventSubscriber`, `TracedHandler`, `DeclaredSet`, `Trace`, `AppContext` (`bus`, `logger`), `EnvelopeOf`.
- **`dmg-core/graph`** (только `server/`): `DefIndex`.
- **Тесты:** `dmg-core/testing` (`AwaitingBus`, `MemoryLogger`, `testTrace`, `testUuid`, `useTempDir`), `dmg-core/testing/example` (`ExampleApp`, UC, `TaskEvents`, `GetTaskUcDef` — query, `callers: ['system']`, `get-task.uc.ts:18-23`).
- Новых пакетов нет.

## Прогонка контракта канала на бумаге

### Контракт (ФР-8) — что даёт ядро, что делает канал

| Обязанность канала | Опора ядра |
|---|---|
| представления экранов, выходов, уведомлений | `InstanceView`, `ActionOutcome`, `DeliveredNotification`; ребро `presents` (Ф3) |
| сбор входа | `view.actions[].fields` (подпись, варианты, начальное), `primary` |
| показ перехода, подтверждения, отвергнутого входа | `moved`/`stayed`/`exited`, `confirm`, `rejected.issues` |
| хранение экземпляров и состояния | `ScreenInstance`, `snapshot()`/`restore()` |
| личность → `Caller` | `CallerSource`, `RecipientCallers` |
| след на входящий сигнал | `trace` в `open`/`act`/`UcCall` |
| устаревшее действие, невосстановленный адрес | `stale`, `AddressRejection` |
| доставка уведомлений, отсев повторов | `NotificationDelivery`, `cause.eventId` |
| свои узлы и правила, сигналы канала | второй поставщик графа (Ф3), `UiServer.nodes`, `UcPort` |
| вход приложения UI | `UiAppDef.entries` (адрес) |

### Эскиз учебных каналов (строят Ф5 и Ф6)

**Диалоговый** (Ф5, `testing/`, один процесс):
- одна `ScreenRuntime` на личность и один живой `ScreenInstance`;
- на `moved` — `open(address)` и `close()` прежнего; на `exited` — вход приложения;
- ввод — `press(ref)`: таблица ссылок → (действие, ревизия);
- поля — по шагам: сырой ввод копится, один `act` в конце; при `rejected` — повтор поля из `issues[0].field`;
- текст без действия идёт в `primary`.

**Страничный** (Ф6):
- несколько экземпляров по областям; вход — форма целиком, один `act`;
- `moved` — открыть в соседней области;
- между исполнителем и `UiSession` — JSON-провод (`JSON.stringify`/`parse` на каждом вызове и сигнале).

### Telegram (`dmg-ui-entry.md` §8, `dmg-ui-tg-bot.md` §2)

| Требование | Как ложится | Итог |
|---|---|---|
| один диалог, один живой экран, прошлые гасятся | канал держит один экземпляр, на `moved` закрывает прежний | держит |
| кнопка валидна ⟺ штамп совпал | таблица кнопок канала (сообщение) плюс ревизия ядра (данные); после локального действия ревизия та же, доступность перепроверяет `act` | держит |
| кнопка — короткая ссылка (64 байта) | ссылка в таблице канала, ядру не нужна | держит |
| вход по шагам, текст, файл | `fields`; тип значения канал берёт из схемы Def | **расхождение 8** |
| проактивное уведомление не трогает диалог | `UiNotifier` отделён от экземпляров | держит |
| очередь на чат | очередь экземпляра плюс очередь транспорта канала | держит |
| `MdText`, экранирование | представление канала | держит |
| личность → Caller, делегирование истекает | `CallerSource.resolve(trace)` на каждый вызов | держит (было бы расхождением при Caller на сессию) |
| след апдейта (C-DEBT-41 u7-school) | канал строит `Trace.fromRequest`, передаёт явно | держит |
| перезапуск, сессия из хранилища | `restore(json)`, отказ → политика канала | держит |
| WhatsApp: сообщение не правится | представление шлёт новое на `onChange` | держит |
| вступление в группу (сигнал канала) | узел канала в `UiServer.nodes`, `UcPort` с `node` | держит |
| кнопки в уведомлении (временно) | `links` | держит |

### Web с кодом экрана в браузере (`dmg-ui-entry.md` §15, `dmg-ui-web.md` §2)

| Требование | Как ложится | Итог |
|---|---|---|
| код экрана без `node:`, `bun:`, `dmg-core/app` | `runtime/` и код экрана — корень `dmg-core` (проверено: корень без `node:`/`bun:`) | держит; след — С-2 |
| вызов UC из браузера, сервера `ModuleApi` нет | браузер шлёт `UcCall` JSON, сервер — `UiSession.call`; клиенту `ModuleApi` не нужен, ответ восстанавливает `uc.restoreResult` | держит |
| подписку держит серверная сессия, в браузер — не событие | `watch`/`RefreshSignal` без payload; клиент перечитывает сам — один лишний круг против «уходит результат UC» §15 | держит, **расхождение 5** |
| подделка запроса из браузера | `UcRoutes` + `DeclaredSet` узла; субъект — из сессии; адрес `watch` декодируется | держит; аудит |
| несколько экранов, соседняя область | несколько экземпляров, `moved` — решение канала | держит |
| состояние: память клиента и URL | `InstanceJson`, адрес → строка — канал | держит |
| грузится, отказ, устарел | `status`, `refused`, `stale` | держит |
| оптимистичное обновление и откат | представление откатывает на `refused`/`stale` | держит, ядру нового не нужно |
| подписка представления на экземпляр | `onChange` | держит |
| серверный рендер | `ScreenRuntime` на сервере с `UiSession` напрямую | держит |

**Итог прогонки.** Контракт держит оба канала. Найдено три расхождения, правки в ядре нет, ушли в решения 4, 13 и Т-2:
- Caller нужен на каждый вызов;
- нужны поля входа локальных действий;
- тип значения поля канал берёт из Def.

Возврат из Ф6 в Ф4 по-прежнему возможен (риск плана).

## Открытые вопросы

### Стратегические (решает Нурболат)

- **С-1. Вход `dmg-ui/server`.** Серверная часть — отдельный вход; исполнитель, порты, `NotificationCode` — в корне.
  - (а) так;
  - (б) всё в корне — тогда корень тянет `dmg-core/app`, и критерий 11 держится только сканером.

  **Рекомендация:** (а), ФР-1 spec поправить. Переиграть после трека дёшево: перенос экспортов, до `school` потребителей нет.

- **С-2. След через границу JSON.** `Trace` и `TraceJson` есть только в `dmg-core/app` (`app/index.ts:5-13`), в корне их нет, хотя класс лежит в ядре (`kernel/trace/trace.ts:81`, его JSDoc: «Класс — в ядре: его принимает фасад модуля»).
  - (а) релиз `dmg-core` v0.5.2: `Trace`, `TraceJson`, `Cause` в корне; `TraceRef = TraceJson`; peer `^0.5.2`. Нужен push тега — с подтверждением.
  - (б) без правки: `TraceRef = unknown` — исполнитель след не читает, сервер разбирает `Trace.fromJSON` и отвечает отказом на мусор; плюс запись долга `dmg-ui`.
  - (в) своя копия типа в `dmg-ui` — дубль контракта.

  **Рекомендация:** (а). Без ответа или без push до шага А — (б): переигрывается дёшево, замена типа в ~5 местах.

- **С-3. Форма кода действия.**
  - (а) шаги `command` / `done` / `caught`: один UC структурно, перехват по `catches` делает исполнитель, код действия порта не видит;
  - (б) обработчик `run(ctx)` с `ctx.call(input)`: гибче, но «один UC» — проверка в рантайме, а неперехваченный отказ надо прерывать броском.

  `load` в обоих вариантах — `Result` с `read`.

  **Рекомендация:** (а). Переиграть после трека — средне: меняется код экранов примера.

- **С-4. Карта «Def → загрузчик кода».**
  - (а) реестр `CodeLoaders` в корне сборки; манифест кода не знает, у браузера и сервера могут быть разные реестры;
  - (б) поле `code: () => import()` в манифесте — одно место, но манифест ссылается на путь кода.

  **Рекомендация:** (а). Переиграть дёшево.

- **С-5. Форма контракта канала.**
  - (а) нет монолитного `interface Channel`: контракт — порты, которые зовёт ядро (`CallerSource`, `RecipientCallers`, `NotificationDelivery`, `UiObserver`), плюс объекты, которые оно отдаёт (`ScreenRuntime`, `ScreenInstance`, `InstanceView`, исходы); остальное — гайд «Пакет канала» (Ф7) и учебные каналы;
  - (б) один интерфейс со всеми методами — навязывает каналу структуру (представления, хранение), которой у web и мессенджера разная форма.

  **Рекомендация:** (а). Переиграть дёшево до `school`.

- **С-6. Получатели вне payload.**
  - (а) реализовать сейчас:
    - `{ from: 'query'; uc; input: Record<поле входа, поле payload>; fields: readonly string[] }`;
    - `fields` — ключи выхода UC (объект или элементы массива) с `uuid`;
    - вызов — `SystemCaller({ kind: 'app', module: <набор>, name: <id уведомления> })` (`kernel/caller/caller.ts:277-283`);
    - новое ребро `recipients` (не `reads`: иначе UI-12 сработает на системный UC с `visible: false`);
    - **расширение UI-18** (новые проверки): UC — query, в `callers` есть `system`, значения `input` — поля payload;
    - тест — на `GetTaskUcDef`.
  - (б) закрепить форму в брифе и типе, реализовать с первым потребителем (менторы потока).

  **Рекомендация:** (а): ФР-6 требует ответа, работа небольшая. Переиграть дёшево — вариант аддитивный.

### Тактические (умолчание принимает оркестратор)

- **Т-1.** Дефект кода экрана исполнитель наружу не бросает: `refused`/`SERVER_INTERNAL` плюс `defect`. Альтернатива — бросок, как `DeclaredSet` без обработчика.
- **Т-2.** `ActionField` тип значения не получает: канал берёт схему поля из Def. Альтернатива — `schema` (JSON Schema) в `ActionField`; тогда правятся ожидания `action-input.test.ts` и `screen-logic.test.ts`.
- **Т-3.** Вход и выход UC в `ActionStep` типизируются вторым параметром `ScreenAction<I, U>`. Если ломает присваивание к `AnyScreenDef` — `unknown`, вход проверит схема UC.
- **Т-4.** Ревизия растёт только при загрузке и перечитывании; `local` в очереди, без проверки ревизии и без записи наблюдателя.
- **Т-5.** Отказ сервера: необъявленное и неизвестный узел — `OPERATION_NOT_FOUND`; command по событию — `SERVER_INTERNAL`.
- **Т-6.** `completeSelected` фикстуры выполняет первую выбранную задачу: пакетного UC в учебном приложении нет (расхождение 6). Манифест не меняется.
- **Т-7.** Подписка `UiSession` — по одной на событие экрана на `watch`. Индекс по пользователю — трек web.
- **Т-8.** `MemoryUiObserver` и заглушки портов — в `testing/` без экспорта до Ф5.
- **Т-9.** Код уведомления получает payload целиком (нужен для входа `read`). Что данные не копируют payload — ответственность кода, правило не проверяет.

## Расхождения spec и design с кодом

1. **ФР-4** «вызов и подписка — только на объявленное (`DeclaredSet`)»: `DeclaredSet` есть только в `dmg-core/app` (`app/index.ts:118`). Исполнитель сверяет по манифесту, `DeclaredSet` — на сервере (решение 3).
2. **ФР-4** «привязки к `ApiApp` и `EventSubscriber`»: серверу ещё нужен `DefIndex` из `dmg-core/graph` (`graph/index.ts:6`); у образца `ScreenSession.dispatch` модуль обязателен (`testing/example/screen/screen-session.ts:51-56`). Зона сервера разрешает `/graph`.
3. **След** не экспортируется корнем `dmg-core` — С-2.
4. **Design §5** «query UC от системного вызывающего»: `SystemCaller` требует `OperationRef`. Для UI это `kind: 'app'`, `module` — имя набора UI, а не модуля домена (`caller.types.ts:22-26`) — уточнить в гайде Ф7.
5. **`dmg-ui-entry.md` §15** «клиенту уходит результат UC»: в модели клиент перечитывает сам после сигнала. Смысл тот же («сообщить — перечитать»), но лишний круг запросов — для трека web.
6. **Фикстура:** `completeSelected` с `CompleteTaskUcDef` на одну задачу (`ui-fixture.ts:76-84`, `complete-task.uc.ts:19-22`) противоречит «итог одной командой» (design §2 п. 4). В Ф5 — другой сценарий или пакетный UC в `dmg-core`.
7. **Фикстура:** `taskAssigned` читает `listTasks`, а он отдаёт только задачи вызывающего (`list-tasks.uc.ts:10`). Получатель не видит название назначенной задачи. Ф4 проверяет только, от чьего имени чтение; учебному примеру Ф5 нужен UC «задачи, назначенные мне» в `dmg-core` или данные без названия — вопрос брифа Ф5.
8. **Ввод по шагам текстом:** в `ActionField` нет типа значения (`screen/action-input.types.ts:9`) — Т-2.
9. **DEBT-3 `dmg-core`:** триггер — «первый потребитель показывает `ErrorText` человеку (`dmg-ui`)» (`debt.md:34`), он срабатывает в этой фазе. Ядро берёт только `summary`. Отдельно: `InputRejection.text` — это `issue.message` valibot, сообщения по умолчанию повторяют введённое значение. Человеку они идут как отказ его же ввода, в наблюдателя не идут — сообщить в долг `dmg-core` (оркестратору).
10. **Spec, Обзор** — `dmg-core@0.5.0`; пакет опирается на `^0.5.1`, по С-2 (а) — на `^0.5.2`.

## Правила (ID `rules.md`)

ARC-04, ARC-08 (только публичные входы, вызов — `dispatch`), ARC-13; ERR-01 (ошибка программиста — бросок в конструкторе, внешний вход — `Result`), ERR-07 (`logger.warn` на отказ сервера); CODE-01…04, `typescript.md` (простые типы, `as` с обоснованием); TST-04, TST-05, TST-08, TST-09, TST-10. Нейтральность канала: сканер слов — ноль на `src`.

## Документы

`dmg-core` срез правит только по С-2 (а). Тогда в репо пакета — `bun run docs:impact src/index.ts src/kernel/trace`, плюс запись в `decisions.md` пакета и `CHANGELOG`.

Документы `dmg-ui` (гайды «Сторис, экран, уведомление» и «Пакет канала», каталог правил с расширением UI-18, решения С-1…С-6) — Ф7. В Ф4 они не затронуты: документов пакета ещё нет.

## Критерии приёмки Фазы 4

- `bun run check` пакета зелёный; тестов не меньше 347 плюс новые.
- На каждый отказ из критериев 5 и 12 — свой тест: необъявленный UC (исполнитель и сервер), переход, выход, command UC по событию, необъявленное событие, устаревшая ревизия, состояние не по схеме, вход не по схеме.
- Сквозной тест двух пользователей:
  - запись `listTasks` в логе операций с `cause.kind: 'event'`;
  - чужое событие не перечитывает экран другого пользователя;
  - уведомление доставлено только получателю и прочитано от его имени.
- Наблюдатель: записи `opened`, `acted`, `outcome`, `refused`, `notified` с `id` узла и следом; в записях нет входа, данных и payload.
- `src/runtime/` и код экрана фикстуры не импортируют `dmg-core/app`, `/graph`, `/arch`, `node:`, `bun:` — тест сканера; `dmg-core/app` — только в `src/server/`.
- JSON-обёртка портов даёт те же исходы.
- В `src` нет `init(`, полей с `!`, `any`; слов канала — ноль.

## Итог red-тестов (2026-11-16)

Отчёт `dmg-test-designer` (Opus); числа перепроверены оркестратором: 388 тестов в 56 файлах — 356 pass, 32 fail, 11 файлов не загрузились; `biome` чист.

**Решения оркестратора по итогу:**
- **Тесты шага Б отложены** в `~/dev/tools/dmg/dmg-ui/.git/f4-step-b/` (те же относительные пути): `src/server/*.test.ts`, `testing/ui-server-fixture.ts`, `testing/ui-two-users.test.ts`, полные версии `checks/package-manifest.test.ts`, `checks/core-import-scanner.test.ts`, `graph/rules/recipient-fields.rule.test.ts`, `graph/ui-graph-provider.test.ts`. В дереве на время шага А — только тесты шага А: 367 тестов в 51 файле, 350 pass, 17 fail, 6 файлов не загрузились. Перед шагом Б оркестратор возвращает их копированием.
- **Сигнатуры 1–6** из отчёта приняты как умолчания; автор вправе поправить `setup` теста, если форма неудобна, — с записью в отчёт.
- **Пропущенные сценарии** дописывают авторы по TDD: А — `runtime/screen-unit.test.ts` (нет `load`, нет `done` — бросок с именем в конструкторе); Б — `server/render-flags.test.ts` (заместитель, «только чтение»).
- **Вход для брифа Ф5:** `from: 'query'` на `GetTaskUcDef` в живом `ExampleApp` получателей не даёт — политика `canManage` отказывает `SystemCaller` без человека. Учебному примеру нужен UC с `callers: ['system']` и `allowAll` (правка учебного приложения `dmg-core`) или сценарий без `query` — стратегический вопрос Ф5, как и расхождение 7.

### Сделано

Пути — от `packages/core/`, если не указано иное.

| Файл | Тестов | Сценарии | Шаг |
|---|---|---|---|
| `src/runtime/code-loaders.test.ts` | 3 | бросок со списком имён без загрузчика (экран и уведомление); загрузчик не вызван до `open`; один вызов на два `open` и два исполнителя | А |
| `src/runtime/screen-runtime.test.ts` | 14 | `open`: данные, ревизия 1, `ready`; `UcCall.node` — id экрана, след; запись `opened`. Отказы загрузки: `ErrorText.summary`, `caught: true` по `catches`, у `INPUT_VALIDATION` только главная строка. Дефекты: необъявленный UC («не объявил UC», крит. 5), command UC в `reads`, данные не по схеме. `restore`: круг через JSON; состояние не по схеме → начальное (крит. 12); `malformed`, `unknownScreen`, `invalidParams` | А |
| `src/runtime/screen-instance.test.ts` | 22 | `moved`, `stayed` (+1 и `onChange`), `exited` → `closed`; необъявленный переход и выход — дефект; `confirm` без и с `confirmed`; `command` из состояния; `rejected`; `disabled`, `unknown`; `readOnly` (с `uc`, без `uc`, в виде); отказ неперехваченный, через `caught`, по `catches` без `caught`; `stale`; очередь `stayed` → `stale`; контекст в `load` и шагах; `local`: `changed` и `rejected` | А |
| `src/runtime/screen-refresh.test.ts` | 3 | сигнал → перечитывание со следом сигнала и запись `refreshed`; сигнал ждёт конца действия; `close()` снимает `watch` | А |
| `src/runtime/ui-observer.test.ts` | 5 | `opened → acted → outcome` с id `exampleUi/todo/taskList/create`; `refused`; `defect`; у `rejected` только имена полей; в JSON записей нет входа, данных и названия | А |
| `src/runtime/json-boundary.test.ts` | 1 | открытие → действие → перечитывание через `jsonPorts` даёт те же исходы | А |
| `src/screen/screen-logic.test.ts` (+1) | 1 | `fields('toggle')`: поля и варианты локального действия | А |
| `checks/core-import-scanner.test.ts`, блоки «runtime/» и «код экрана» | 5 + 8 | `dmg-core/app` и `/graph` в `runtime/` запрещены; `runtime/` и ядро не импортируют `server/` и `graph/` относительно; в коде экрана запрещены `/app`, `/graph`, `/arch`, `dmg-core/testing`, `node:`, `bun:`, `../src/…`; разрешены `valibot`, `dmg-core`, `dmg-ui`, `dmg-core/testing/example`, `./…` | А |
| `checks/package-manifest.test.ts`, состав корня | правка | + `CodeLoader`, `CodeLoaders`, `NotificationCode`, `ScreenInstance`, `ScreenRuntime` | А |
| `src/server/uc-routes.test.ts` | 5 | имя → модуль; модуль узла канала по `DefIndex` (`users`); необъявленный UC и неизвестный узел → `OPERATION_NOT_FOUND` и `warn`, диспетчер не вызван; одноимённые UC в узле → бросок | Б |
| `src/server/ui-session.test.ts` | 10 | Caller на каждый вызов со следом из JSON; отказ резолвера → `err`; мусорный след → отказ без броска; command по событию → `SERVER_INTERNAL` и `error` (крит. 5); `watch`: своё событие (без payload), чужой субъект, другие параметры, после отписки, недекодируемый адрес → бросок; `on` необъявленного события → бросок | Б |
| `src/server/ucs-dispatch.test.ts` | 3 | `ApiAppDispatch` на `ExampleApp`: успех и `TASK_NOT_FOUND`; `ModuleApiDispatch` отдаёт ответ транспорта без изменений | Б |
| `src/server/ui-notifier.test.ts` | 7 | `payload`: доставка (данные, ссылки, `cause.eventId`, след); `read` от Caller получателя со следом события; отказ резолвера → доставки нет и запись `refused`; `query` (С-6) на `GetTaskUcDef` через `SystemCaller` `{ kind: 'app' }`; ссылка вне `links()` → дефект; сбой доставки → `logger.error` без данных; запись `notified` без payload | Б |
| `testing/ui-two-users.test.ts` | 1 | сквозной (крит. 5, 6): перечитан только экран A; в логе операций `listTasks` A с `event:r-create`; у B только `request:r-open-b` и `event:r-assign`; доставка только B | Б |
| `src/graph/rules/recipient-fields.rule.test.ts` (+4) | 4 | `query`: без нарушения; UC не query (`removeUser`); нет `system` в `callers` (`listTasks`); значение входа — не поле payload | Б |
| `src/graph/ui-graph-provider.test.ts` (+1 и правка) | 1 | ребро `recipients` → `example/todo/getTask` на своей сцене, `reads` прежний; в списке видов рёбер добавлен `recipients` | Б |
| `checks/core-import-scanner.test.ts`, блок «server/» | 8 | `/app` и `/graph` в `server/` разрешены; `/arch`, `node:`, `dmg-core/testing`, `../graph`, `testing/` запрещены; соседи по `src/` разрешены | Б |
| `checks/package-manifest.test.ts`, вход `./server` | правка + 3 | ключи `exports` с `./server`; `dmg-ui/server` резолвится; состав `dmg-ui/server` (`arrayContaining`: `UiServer`, `UiNotifier`, `ApiAppDispatch`, `ModuleApiDispatch`, `RenderFlags`); сервер не попадает в корень | Б |

Фикстуры (`testing/`):
- `ui-fixture-code.ts` — переписан: импорт по имени `dmg-ui`, `load` списка (`PAGE = 10`) и карточки (`TASK_NOT_FOUND`), шаги всех семи действий, `completeSelected` по Т-6, варианты для `toggle`.
- `ui-runtime-fixture.ts` (шаг А): `StubUcPort` (`answer`, `hold`, `names`), `StubRefreshPort` (`emit`, `watching`), `MemoryUiObserver`, `jsonPorts`, `fixtureCodes(overrides)`, `testRenderContext`, `requestTrace`, `refreshSignal`, `RuntimeKit`, `LIST_ID`/`CARD_ID`/`TASKS`.
- `ui-notification-code.ts` (шаг А, новый) — `TaskAssignedNotificationCode`.
- `ui-server-fixture.ts` (шаг Б, новый) — `StubTransport`, `StubCallerSource`, `StubRecipientCallers`, `StubDelivery`, `envelopeOf`, `oplogRecords`, `T0`. Импортирует только `dmg-core`, `dmg-core/app` (типы) и `node:fs`, поэтому в шаге А компилируется.

**Коммит шага А.** Кроме файлов, на время коммита нужно убрать куски шага Б из существующих файлов:
- оба изменения в `ui-graph-provider.test.ts` и `recipient-fields.rule.test.ts`;
- в `package-manifest.test.ts` — ключи `./server`, резолв и состав `dmg-ui/server`, «сервер не в корне»;
- в `core-import-scanner.test.ts` — блок «server/».

Состав корня и блоки сканера «runtime/» и «код экрана» остаются в шаге А.

### Отклонения
- **Код уведомления вынесен** в `ui-notification-code.ts`, а не лежит в `ui-fixture-code.ts`. `extends NotificationCode` (пока `undefined`) ронял бы при загрузке все 18 прежних тестов `screen-logic.test.ts`. Имя подходит под шаблон зоны `*-code.ts`.
- **Сверх перечня брифа:** `ui-server-fixture.ts` и помощники `RuntimeKit`, `refreshSignal`, `requestTrace` — чтобы тесты укладывались в 10–20 строк (TST-04).
- **Список видов рёбер** в `ui-graph-provider.test.ts` (`виды поставщика в документе`) дополнен `recipients`. Бриф его не называет, но это прямое следствие С-6. Счётчики 22 ребра и 7 действий не трогал.
- **Сверх перечня Среза 1** добавлены тесты из решений брифа: бросок `watch` на недекодируемом адресе (решение 10) и `logger.error` при сбое доставки (решение 11).

### Проверки
- `bun test`: 388 тестов в 56 файлах — 356 pass, 32 fail.
  - 21 упавший тест и 11 файлов, не загрузившихся целиком: 8 — «Cannot find module» (`code-loaders`, `screen-runtime`, `json-boundary`, 4 файла `server/`, `ui-two-users`), 3 — «Export named 'NotificationCode' not found» (`screen-instance`, `screen-refresh`, `ui-observer`).
  - Из прежних 347 зелёные 344. Красные по осознанной правке: `PackageManifest › ключи exports` (нет `./server`), `PackageManifest › состав входа dmg-ui` (нет классов `runtime/`), `UiGraphProvider › виды поставщика в документе` (нет `recipients`).
  - 12 новых тестов уже зелёные: 10 запретов сканера, которые держит и нынешняя зона ядра, «без нарушения» UI-18 для `query` и «сервер не попадает в корень». Они закрепляют требование и должны остаться зелёными.
- `bunx biome check .` — чисто (147 файлов).
- `bunx tsc --noEmit` — 87 ошибок. Все — следствие отсутствующих модулей и контрактов: TS2307/2305/2724 (нет модуля или экспорта), а также каскад от них: неявный `any`, `override` без члена в базе, `'query'` не подходит к `'payload'`, `'toggle'` не `ActionName`, `@ts-expect-error` пока не используется. Ошибку типов в самом тесте (`eventTrace` без `TraceJson`) исправил.

### Эскалации
Нет. Ниже — допущения и вопросы для авторов и оркестратора.

**Сигнатуры, которых нет в брифе.** Принял минимальные; автор Б может поправить их в `setup` тестов:
1. `new UiServer({ set, dispatch, context: { bus, logger }, nodes? })`; `server.session(source)` возвращает `UiSession` с `call`, `watch`, `on(nodeId, event, handler)`. `UcRoutes` проверяется через сервер, его форма тестами не закреплена.
2. `new UiNotifier({ app, codes, dispatch, callers, delivery, observer, context })`, затем `start()` — по образцу `ExampleApp.start()`.
3. Форма метода `UcDispatch` тестами не закреплена: подменой служит `ModuleApiDispatch` с `StubTransport`. `NotificationDelivery.deliver()` возвращает `Promise<void>`.
4. `CodeLoader.screen/notification(def, () => Promise<экземпляр кода>)`; `open(Address, opts)` возвращает `Promise<ScreenInstance>`; `act` и `local` асинхронны; `onChange` возвращает отписку.
5. Точный список корня включает класс `ScreenInstance`. Если он экспортируется только типом — убрать из списка.
6. `load` и шаги получают ровно `{ locale, timeZone }` (`toEqual`). Корень экспортирует тип `ActionSteps`.

**Что сознательно не закреплено:** код отказа на мусорный след (проверяется только `ok: false`); тексты дефектов (кроме «не объявил UC»).

**Пропущенные сценарии:**
- Проверки конструктора `ScreenUnit` (нет `load`, нет `done`): бриф не решает, чем это видно снаружи — отклонённым `open` или дефектом. Рекомендую автору А отдельный `screen-unit.test.ts` с прямым `new ScreenUnit` и броском с именем.
- `RenderFlags.of(caller)`: в Срезе 1 нет теста. Рекомендую автору Б тесты delegate и readOnly.

**Находки:**
- **С-6 и живое приложение.** У `GetTaskUcDef` политика `canManage`: `SystemCaller` без человека получает `ACCESS_DENIED` (это закреплено в тесте `get-task.uc.test.ts` в `dmg-core`). Значит, `from: 'query'` на `getTask` в настоящем `ExampleApp` получателей не даст никогда, поэтому тест идёт на заглушке транспорта. Решать это — в брифе Ф5 или по С-6.
- **Зона «код экрана».** В общем запрещённом списке сейчас есть `dmg-core/testing/*`, а для новой зоны `dmg-core/testing/example` должен быть разрешён — автору А учесть.
- **Расхождение 7 брифа.** Код уведомления берёт запасное название «Задача», потому что `listTasks` получателя не видит чужую задачу.

## Итог шага А (2026-11-16) — `dmg-ui` `d7ef820`

Автор — `general-purpose`, Opus. Гейт оркестратора: `bun run check` зелёный, 413 тестов в 52 файлах; в `src` нет `init(`, `any`, полей с `!`.

**Решения оркестратора по отчёту:**
- **Дефект в `local`** (вопрос 1): `LocalOutcome` получил ветвь `{ kind: 'refused'; refusal }` — уточнение Т-1. Экземпляр в статус `refused` не уходит: состояние, данные и вид прежние, `onChange` не зовётся, запись `defect` пишется. Доработано тем же автором (+1 тест).
- **`trace` в `LocalRequest`** (вопрос 2) не добавляется (Т-4); запись `defect` локального действия идёт со следом последней загрузки.
- **Тексты дефектов** (вопрос 3) — на аудит безопасности: сообщения `ScreenLogic` (`v.summarize`) и броски кода экрана попадают в запись `defect` как есть.
- Отклонения приняты: `ScreenInstance` без параметра типа; `ScreenAction<I, U>` (Т-3 полностью); ревизия после `restore` = ревизия снимка + 1.

### Файлы (репо `~/dev/tools/dmg/dmg-ui`)

**Созданы** в `packages/core/src/runtime/`:
- `ports.types.ts`, `context.types.ts`, `outcome.types.ts`, `ui-observer.types.ts`
- `code-loaders.ts`, `code-loaders.types.ts`
- `notification-code.ts`, `notification-code.types.ts`
- `screen-unit.ts`, `screen-unit.types.ts`, `screen-unit.test.ts` (новый тест, по TDD: сначала красный, потом код)
- `declared-reads.ts`, `declared-reads.types.ts`
- `refusal-text.ts`, `instance-queue.ts`, `instance-records.ts`
- `action-run.ts`, `action-run.types.ts`
- `screen-instance.ts`, `screen-instance.types.ts`
- `screen-runtime.ts`, `screen-runtime.types.ts`

**Изменены:**
- `packages/core/src/index.ts`
- `src/manifest/screen-action.ts`, `screen-def.ts`, `screen-def.types.ts`
- `src/screen/screen-code.ts`, `screen-code.types.ts`, `screen-logic.ts`
- `checks/core-import-scanner.ts`, `core-import-scanner.types.ts`

**Тест и фикстура, правка setup:**
- `src/runtime/screen-runtime.test.ts`
- `testing/ui-fixture-code.ts`

### Правки тестов и фикстур (ожидания не менял)

1. **`screen-runtime.test.ts`, вызов `expectOk` заменён локальным `restoredOf`.** `expectOk` из `dmg-core/testing` требует ошибку с полем `code`, а у `AddressRejection` (контракт Ф3) есть только `reason`, поэтому tsc падал.
2. **`screen-runtime.test.ts`, тип массива `broken`:** `[AddressRejection['reason'], unknown]` вместо `[string, unknown]`. Без этого `toBe(reason)` не проходил tsc.
3. **`ui-fixture-code.ts`, `completeSelected.command`:** `state.selected[0] ?? ''`. Причина — Т-3: `command` возвращает типизированный вход UC, а с `noUncheckedIndexedAccess` элемент массива — `string | undefined`. Пустой выбор на деле не случается: `available` запрещает действие без выбора.

### Отклонения от брифа

- **`ScreenInstance` не генерик.** Исполнитель всё равно отдаёт экземпляр без типа экрана, тесты пишут `ScreenInstance` без параметра.
- **Т-3 сделан полностью.** У `ScreenAction<I, U>` появился второй параметр — Def UC. По нему `command` возвращает `UcInputFor<U>`, а `done` получает `UcOutputFor<U>`. Присваивание к `AnyScreenDef` не сломалось. `caught` получает `DomainError`.
- **В зоне «ядро» сканера `server/` уже исключён** и добавлен в `forbiddenPaths`. Пока зоны «сервер» нет (её добавит автор Б), файлы `src/server/` сканер не проверяет.

### Решения по месту

- Новые внутренние классы: `InstanceRecords` (единственное место, где исход становится записью наблюдателя; оттуда же текст дефекта из `cause: unknown`) и тип `AnyScreenUnit` (публичные члены `ScreenUnit` без типа экрана).
- Стирание типа экрана собрано в `ScreenUnit`: все `as` там, каждый с комментарием-обоснованием.
- Необъявленный или не query UC в `read` — это бросок в `DeclaredReads`. Его ловит исполнитель кода и превращает в дефект.
- После `restore` ревизия равна ревизии из снимка + 1, поэтому ссылки канала, сделанные до перезапуска, получают `stale`.
- Действие на экземпляре со статусом `refused` даёт `unavailable/disabled`.
- Вид (`actions`, `locals`) считается сразу после загрузки и после `local`. Если код бросает в `available`/`fields`/`defaults`, это дефект загрузки, а не бросок из `view()`.
- Записи: `opened` пишется после загрузки; при отказе перед ним идёт `refused` или `defect`. `acted` и `outcome` пишутся на каждый `act`, `refused` — только при неперехваченном отказе. Перечитывание на месте (`stayed`) записи `refreshed` не даёт.
- Если порт UC бросил (сбой сети), это тоже дефект: `SERVER_INTERNAL`.
- `CodeLoaders.of` бросает и на загрузчик для Def вне набора, и на повтор загрузчика. Промис загрузки при сбое из кэша удаляется.
- Конструктор `ScreenRuntime` бросает, если `codes.set !== set`.
- Зона «код экрана» в сканере: новое поле `suffixes` в `ImportZone`, общий список запретов без `dmg-core/testing/*`, `forbiddenPaths: ['packages/core/src']`.

### Что нужно автору Б

Корень `dmg-ui` экспортирует:
- **значения:** `CodeLoader`, `CodeLoaders`, `NotificationCode`, `ScreenInstance`, `ScreenRuntime`;
- **типы:** `UcCall`, `UcPort`, `RefreshSignal`, `RefreshPort`, `ActionContext`, `RenderContext`, `ActionOutcome`, `LocalOutcome`, `Refusal`, `UnavailableReason`, `InstanceView`, `ActionView`, `LocalView`, `InstanceJson`, `UiObserver`, `UiRecord`, `ActRequest`, `LocalRequest`, `OpenOptions`, `ScreenRuntimeSpec`, `ActionStep`, `ActionSteps`, `LoadContext`, `ReadPort`, `StepContext`, `UcInputFor`, `UcOutputFor`, `UcOf`, `NotificationDataOf`, `NotificationLoadContext`.

Сигнатуры:
```ts
type UcCall = { node: string; uc: string; input: unknown; trace: TraceJson };
type UcPort = { call(call: UcCall): Promise<SerializedResult> };
type RefreshSignal = { event: string; eventId: string; trace: TraceJson };
type RefreshPort = { watch(address: AddressJson, listener: (s: RefreshSignal) => void): () => void };

CodeLoader.screen<D extends AnyScreenDef>(def: D, load: () => Promise<ScreenCode<D>>): CodeLoader
CodeLoader.notification<D extends AnyNotificationDef>(def: D, load: () => Promise<NotificationCode<D>>): CodeLoader
CodeLoaders.of(set: AnyUiSetDef, loaders: readonly CodeLoader[]): CodeLoaders
codes.set: AnyUiSetDef
codes.notification(def: AnyNotificationDef): Promise<NotificationCode<AnyNotificationDef>>

abstract class NotificationCode<D extends AnyNotificationDef> {
  abstract load(ctx: { payload: unknown; read: ReadPort<D> }): Promise<Result<NotificationDataOf<D>, DomainError>>;
  links?(data: NotificationDataOf<D>, payload: unknown): readonly Address[];
}

type ReadPort<D extends { reads: readonly AnyUseCaseDef[] }> =
  <U extends D['reads'][number]>(uc: U, input: InputOf<U>) => Promise<Result<OutputOf<U>, UseCaseErrorOf<U>>>;
```

Для `read` уведомления есть готовый класс, в корень он не выходит; из `server/` импортировать относительно:
```ts
new DeclaredReads({ owner: 'Уведомление x', node, reads: def.reads, ucs, trace }).read
```
(`runtime/declared-reads.ts`). Он пускает только объявленные query UC, на нарушение бросает. Отказ записать можно через `RefusalText` (`runtime/refusal-text.ts`). Записи наблюдателя `notified` пишет сервер сам: `InstanceRecords` привязан к экземпляру экрана.

### Вопросы оркестратору

1. **Дефект в `local`.** В `LocalOutcome` нет ветви `refused`. Сейчас, если функция кода вернула состояние не по схеме, экземпляр уходит в статус `refused` (`SERVER_INTERNAL`), пишется запись `defect` и возвращается `{ kind: 'changed' }` с `onChange`. Так я остался в рамках формы из брифа. Добавить ли ветвь `{ kind: 'refused'; refusal }` в `LocalOutcome`? Это меняет публичный тип.
2. **След дефекта в `local`.** У `LocalRequest` своего следа нет, поэтому запись `defect` идёт со следом последней загрузки. Добавить ли `trace` в `LocalRequest`?
3. **Находка для аудитора: в тексте дефекта могут быть данные.** Свои тексты (данные загрузки или выхода не по схеме) я пишу только с именами полей. Но сообщения `ScreenLogic` (`… не по схеме — ${v.summarize}`) и любые броски кода экрана попадают в запись `defect` как есть, а там могут оказаться значения.

## Итог шага Б (2026-11-16) — `dmg-ui` `c21ca13`

Автор — `general-purpose`, Opus. Гейт оркестратора: `bun run check` зелёный, 459 тестов в 58 файлах; `dmg-core/app` — только в `src/server/`; в `src` нет `init(`, `any`, полей с `!`.

**Решения оркестратора по отчёту:**
- **`UcRoutes` без `DeclaredSet`** (вопрос 1) — принято: карта «имя → Def» узла строится только из объявленного, отдельная сверка была бы тавтологией. `DeclaredSet` — в `UiSession.on` для `listens` узла канала. Расхождение с буквой ФР-4 («`DeclaredSet`») — в документы Ф7.
- **Повторный `start()` у `UiNotifier`** (вопрос 2) и пункты «что проверить аудитору» — решаются по итогам аудита безопасности и ревью одной доработкой.

### Файлы
**Созданы** в `packages/core/src/server/`:
- `ucs-dispatch.types.ts` (`UcDispatch<U>`, `UcRequest<U>`), `api-app-dispatch.ts`, `module-api-dispatch.ts`
- `uc-routes.ts`, `uc-routes.types.ts`
- `server-calls.ts`, `server-calls.types.ts` — новый внутренний класс `ServerCalls`, общий для сессии и уведомителя
- `ui-session.ts`, `ui-session.types.ts`, `ui-server.ts`
- `server.types.ts`: `CallerSource`, `RecipientCallers`, `NotificationDelivery`, `DeliveredNotification`, `ChannelNode`, `ServerContext`, `UiServerSpec`, `UiNotifierSpec`
- `recipient-list.ts`, `recipient-list.types.ts`, `ui-notifier.ts`
- `render-flags.ts` и `render-flags.test.ts` — 4 теста по TDD: сначала прогон красным, потом код
- `json-record.ts`, `index.ts` (вход `dmg-ui/server`)

**Изменены:**
- `package.json` — вход `./server`
- `checks/core-import-scanner.ts` — зона «сервер»
- `src/manifest/notification-def.types.ts` — `RecipientsSpec` стал union с `from: 'query'`, добавлен тип `NormalizedRecipients`
- `src/manifest/notification-def.ts` — нормализация пишет UC получателей именем
- `src/index.ts` — экспорт типа `NormalizedRecipients`
- граф (`src/graph/`): `ui-kinds.ts` (вид ребра `recipients`), `ui-edges.ts` (само ребро), `ui-props.ts` и `ui-props.types.ts` (`UiRecipientsProps`, variant по `from`), `ui-nodes.ts` (UC в props не пишется, он — конец ребра), `rules/recipient-fields.rule.ts` (UI-18 для `query`)

### Отклонения от брифа и правки
- Тесты, фикстуры и код шага А (`src/runtime/`) не правил. Сигнатуры-допущения 1–3 подошли как есть.
- **`UcRoutes` без `DeclaredSet`.** Карта «имя → Def» на каждый узел строится только из его объявленного списка, поэтому отдельная проверка `DeclaredSet.has` была бы тавтологией, и я её убрал. `DeclaredSet` остался там, где он что-то проверяет: в `UiSession.on` для `listens` узла канала. Если нужен буквально по брифу — верну.
- Новый файл сверх таблицы брифа — `server-calls.ts`. Порядок проверок вызова один на двоих: форма вызова и след по схеме, маршрут, запрет command по событию, вызывающий, бэкенд вызова. Чтение уведомления идёт тем же путём, только с уже найденным вызывающим получателя.
- `json-record.ts` — функция, а не класс. Класс только со статическими членами biome отмечает предупреждением `noStaticOnlyClass`; обоснование записано в JSDoc.

### Решения по месту
- Вызов не по схеме или мусорный след: `INPUT_VALIDATION` с замечанием по `call` и `logger.warn`, наружу не бросается.
- Необъявленный UC или неизвестный узел: `OPERATION_NOT_FOUND`, в payload `{ module: <node>, uc }`, плюс `warn` с `node` и `uc` в meta.
- Если резолвер или бэкенд вызова бросили: `SERVER_INTERNAL` и `logger.error` (в meta node, uc, correlationId и текст ошибки).
- Command по событию проверяется до разрешения вызывающего: резолвер не зовётся.
- `UcRoutes` бросает в конструкторе на повтор `id` узла и на UC вне `set.app.modules`. `RecipientList` бросает, если UC получателей вне приложения.
- `watch` при недекодируемом адресе бросает с указанием только `reason`, без параметров. Подписка — одна на событие экрана; у каждой сессии свой `EventSubscriber` с источником `ui:<набор>`; есть `close()`.
- `on` на неизвестный узел канала тоже бросает.
- `RenderFlags.of` смотрит на `caller.person()`, поэтому система от имени заместителя даёт его признаки.
- `UiNotifier`:
  - получатели обходятся по одному;
  - отказ резолвера, чтения или UC получателей — запись `refused` с `caught: false`;
  - бросок кода, данные не по схеме, ссылка вне `links()` — запись `defect`;
  - `notified` пишется только после успешной доставки;
  - бросает, если `codes.set !== app.set`.
- Получатели `query`: вызывающий — `SystemCaller({ kind: 'app', module: <имя набора>, name: <id уведомления> })`. Выход UC — объект или массив; берутся непустые строки из `fields`, без повторов.
- UI-18 для `query`: три новые проверки — UC не query, в `callers` нет `system`, значение `input` не из полей payload. Проверка пустого `fields` теперь общая для обоих вариантов.

### Что проверить аудитору безопасности
1. Текст записи `defect` у уведомлений берётся из `message` броска кода как есть. Сообщения valibot (`v.parse` в коде уведомления) могут содержать полученное значение, а это часть payload. Свои тексты дефектов я пишу только с именами полей и экранов. Это тот же вопрос 3 шага А.
2. В `logger.error` при сбое доставки уходит `error.message` канала. Если канал вставит туда данные, они попадут в лог. Я сделал так же, как `EventSubscriber` в `dmg-core`.
3. Строки `node` и `uc` из недоверенного JSON попадают в meta `warn` и в payload `OPERATION_NOT_FOUND`, который возвращается тому же клиенту.
4. Вход UC (`input`) сервер передаёт как есть, его проверяет схема UC при исполнении. Субъект берётся только из `CallerSource` сессии или `RecipientCallers`, события сопоставляются по `source.subjectId`.
5. `UiNotifier.start()` без защиты от повторного вызова: второй вызов подпишет уведомления ещё раз, и доставка удвоится.

### Вопросы оркестратору
1. Оставить ли `UcRoutes` без `DeclaredSet` (см. «Отклонения»)?
2. Нужна ли защита от повторного `start()` у `UiNotifier`?

## Аудит безопасности и ревью фазы (2026-11-16)

Аудит — `dmg-security-auditor`: 1 `error`, 8 `warn`, 3 `info`. Ревью — `dmg-reviewer` (Opus): `error` нет, 6 `warn`, 12 `info`. Отчёты — ниже, после решений.

### Решения оркестратора — доработка одним заходом

Модель угроз доработки: **честный исполнитель** (канал и исполнитель в одном доверенном процессе) защищён полностью; **клиент за проводом JSON** (браузер) может звать `UiSession.call` и `watch` мимо исполнителя — это вопрос С-7 ниже.

**Д-А. Исполнитель (`runtime/`, `screen/`) — автор А:**
1. **Подписка и загрузка** (аудит №1, №10; ревью — гонка). Порядок: подписка → загрузка; сигналы, пришедшие во время загрузки, копятся внутри экземпляра. Загрузка `ready` — если сигналы были, одно перечитывание; загрузка не `ready` — подписка снимается сразу, накопленное отбрасывается, ревизия не растёт, `onChange` не зовётся. Перечитывание, давшее не `ready`, тоже снимает подписку: экземпляр в статусе `refused` сигналов не получает.
2. **Объединение сигналов** (аудит №9): в очереди не больше одного ожидающего перечитывания; след — последнего сигнала.
3. **Текст дефекта без значений** (аудит №5). В запись `defect` идёт только безопасный текст: броски ядра — класс ошибки ядра с текстом из имён (экран, действие, поле, UC); чужая ошибка (код экрана, valibot) — этап и `error.name`, без `message`. `ScreenLogic` в текстах «не по схеме» пишет пути полей, а не `v.summarize`. Сырой бросок уходит в необязательную точку диагностики `ScreenRuntimeSpec.faults?: (fault: UiFault) => void`, `UiFault = { node: string; trace: TraceJson; error: unknown }` — не для лога UI, может содержать данные.
4. **Бросок слушателя `onChange`** (ревью) не рвёт исполнение и запись `outcome`: ловится и уходит в `faults`.
5. **Ревизия снимка** (аудит №10): не `Number.isSafeInteger` или меньше нуля — отказ восстановления `malformed`.
6. **`node` записей `acted`/`outcome` для имени не из манифеста** (ревью) — `id` экрана, а не строка вызывающего.
7. **Чистка:** ссылки на локальные номера брифа («решение N брифа», «С-N», «Т-N», «критерий N») из кода, тестов и фикстур убрать — заменить описанием по существу (правило нумерации: локальные номера в коде пакетов не упоминаются); цикл каталогов — `ActionContext` переезжает в `screen/`; мёртвая ветка `load?.()` в `ScreenUnit`; `ScreenInstance` выходит из корня типом (список в `checks/package-manifest.test.ts` поправить); текст причины из `unknown` — в одном месте.
8. **Тесты:** `json-boundary.test.ts` — `toStrictEqual`; убрать дубль сценария `Jump` (TST-08) и тавтологию «полный код — юнит собран» (TST-09); добавить тесты веток без тестов — `CodeLoaders` (два загрузчика на Def, загрузчик вне набора, сбой загрузки не кэшируется), `codes.set !== set`, ревизия после `restore`, `act` на экземпляре `refused`, `local` при `closed`/`unknown`/`disabled`, бросок порта UC → дефект, `open` при сбое загрузчика.
9. Не меняется: исход `stayed` при отказе перечитывания на месте (команда выполнена; вид покажет `refused`) — в гайд Ф7.

**Д-Б. Серверная часть (`server/`) — автор Б:**
1. **След клиента не принимается на веру** (аудит №3, №4, №6). `CallerSource` получает `channel?: TraceChannel`. Причина `request` — сервер пересобирает след: `Trace.fromRequest({ requestId, correlationId, channel: source.channel })`; `generated` и `channel` клиента отбрасываются. Причина `event` — только `eventId`, который сервер сам выдал этой сессии сигналом (память сессии ограниченного размера, очищается в `close`): подставляется настоящий след события; неизвестный `eventId` — отказ. Причина `job` — отказ. Сигнал клиенту несёт обезличенный след `{ cause: { kind: 'event', eventId }, correlationId: eventId }`. Чтение уведомителя (внутренний путь с настоящим следом) не меняется. Критерий 6 держится: в логе операций причина и `correlationId` — настоящие.
2. **Узлы уведомлений закрыты для сессии** (аудит №2, часть): их `reads` читает только `UiNotifier`.
3. **Длина строк клиента** (аудит №8): `node`, `uc`, `requestId`, `correlationId` ограничены схемой вызова; длиннее — `INPUT_VALIDATION`.
4. **Повторный `UiNotifier.start()`** (аудит №7) — бросок; после остановки запуск снова допустим.
5. **ERR-07** (ревью): отказ UC получателей и дефект кода уведомления — ещё и `logger` (`warn` — отказ, `error` — дефект, без данных и payload); сбой бэкенда в `RecipientList` — не `defect` кода уведомления, а `logger.error` и запись `refused`.
6. **Текст дефекта уведомления** — как Д-А.3: в запись — безопасный текст, `message` — в `logger.error`.
7. **Чистка:** `Trace` и `TraceChannel` — из корня `dmg-core` (каналу для `CallerSource` не нужен `/app`); `UiSession` выходит из входа типом; `json-record` — `function`; ссылки на номера брифа убрать; дубль-тест «сервер в корень не попадает» убрать.
8. **Тесты:** на каждое из 1–5; ветки без тестов — `UcRoutes` (повтор узла, UC вне приложения), вызов не по схеме, бросок резолвера или бэкенда → `SERVER_INTERNAL` и `logger.error`, `on` на неизвестный узел, `codes.set !== app.set`.
9. Не меняется: форма payload `OPERATION_NOT_FOUND` (платформа), бросок `watch` на недекодируемом адресе (канал обязан ловить — гайд Ф7).

**С-7 (стратегический, к брифу Ф6):** сервер не знает, какие экземпляры открыты у сессии, поэтому клиент за проводом JSON сам называет `node` вызова и адрес `watch`: `available`, `confirm` и «только чтение» экрана — не граница безопасности (граница — Policy и `callers` UC), а подписка на экран с чужими параметрами даёт оракул активности. Варианты: (а) оставить — границей остаётся Policy, подписку по проводу канал обязан привязать к успешной загрузке сам (гайд «Пакет канала»); (б) серверный реестр открытых экземпляров сессии: `call` и `watch` — по токену экземпляра, `node` и адрес фиксирует сервер. Рекомендация: решать в брифе Ф6 на страничном канале за границей JSON; до Ф6 — (а). Переиграть после трека — средне (меняются порты). **Статус:** задан Нурболату через herald 2026-11-16 (`q_cq9k62tt8r`), ответа за 3 минуты нет; по таймауту принята только отсрочка — до Ф6 действует (а), по существу вопрос задаётся заново в брифе Ф6.

**Вход для брифа Ф5 (дыры контракта канала из ревью):** повтор загрузки отказавшего экземпляра (`reload`); `moved.address` — `AddressJson`, а `open` ждёт `Address`; `onChange` без причины; `view.data` и `state` — `unknown`; `on` узла канала — только у сессии личности; подписи действий — через `UiIds.findScreen` (гайд).
**Вход для брифа Ф6:** С-7; признаки `RenderFlags` для клиента за проводом; JSON-форма выходов valibot (`UcCall.input`, `exited.data`, `DeliveredNotification.data`); бросок `watch` на внешнем входе.
**Вход для Ф7:** отличие от буквы ФР-4 (`UcRoutes` без `DeclaredSet`); UI-18 для `query` не сверяет ключи `input` со схемой входа UC и `fields` с выходом; `SystemCaller` с `module` = имя набора UI; ленивость проверок `ScreenUnit`; канал не показывает получателю `trace` доставки; кандидат в машинную проверку — запрет ссылок на бриф в `packages/**`.

### Отчёт аудита

#### Находки

| № | sev | файл:строка | суть | как злоупотребить | что исправить |
|---|---|---|---|---|---|
| 1 | error | `runtime/screen-instance.ts:67-69` (watch в конструкторе при любом статусе загрузки) + `manifest/refresh-on.ts:29-45` (запись только с `params` допустима) | Экземпляр подписывается на перечитывание и при `refused`-загрузке. `RefreshOn` с одними `params` (без `subject`) сопоставляется по параметрам адреса, которые выбирает клиент. Ни `UiSession.watch`, ни `RefreshOn` не проверяют, что экран с этими параметрами сессии вообще доступен. | Открыть экран с чужим `taskId`: чтение даст `UNAUTHORIZED` или `NOT_FOUND`, но подписка живёт. На каждое событие по чужому `taskId` растёт ревизия, вызывается `notify()`, пишется запись `refreshed`. Получается канал-оракул активности и существования чужой сущности в обход Policy. | Не подписываться (или снимать подписку), пока `loaded.status !== 'ready'`; подписывать после успешной загрузки. Запись `refresh` только с `params` — предупреждение или ошибка правила UI-… графа: нужен `subject`. |
| 2 | warn | `server/server-calls.ts:40-43`, `server/uc-routes.ts:47-50` | Допуск привязан к `node` из недоверенного JSON, а не к узлу, открытому в сессии. Любая сессия называет любой узел: экран, уведомление, узел канала (`uses`). | Сессия экрана A шлёт `node=B` или `node=<узел бота>` и вызывает command UC «чужого» экрана или UC, которые объявлены только каналу. Это обходит `available`/`confirm`/проверку `input` экрана и «только чтение» уровня UI. Остаётся только Policy/`callers` UC. | Фиксировать `node` на сервере: на экземпляр — обёртка `UcPort` с `node` из его адреса; UC узлов канала — отдельный путь, не для сессии браузера. Иначе зафиксировать в гайде «Пакет канала»: `available`/`confirm` — не защита. |
| 3 | warn | `server/server-calls.ts:45-56` | Запрет command по следу события — не граница безопасности: клиент сам выбирает `cause`. `request` (с `requestId`) сразу открывает command. Любой `cause`, кроме `event`, обходит запрет. `cause: job` или `request` с `generated:true` дают `clientRequestId === undefined`, и `CommandReplay` не отсеивает повтор (`dmg-core command-replay.ts`). | Прислать command UC с `cause:{kind:'job',…}` — отсева повторов нет, команда исполнится дважды. И обратно: след `event` даёт отказ плюс `logger.error` с клиентским `correlationId`. | Не верить `cause` и `channel` клиента. Собрать след на сервере из `requestId` и `correlationId` клиента через `Trace.fromRequest` (`channel` — из сессии), `cause` event/job от клиента не принимать. Тогда проверка «след события» нужна только для серверных вызовов. |
| 4 | warn | `server/ui-session.ts:26-27` + `server-calls.ts:60` | В `CallerSource.resolve(trace)` попадает `trace.channel` (в том числе `visitorId`) от клиента. Ключ отсева повторов для гостя строится по `channel` и `visitorId` из следа (`command-replay.ts`). | Гость подставляет чужие `visitorId` и `requestId` и получает сохранённый ответ или `REQUEST_CONFLICT` (нужен тот же `uc` и `input`). Подмена `channel`/`visitorId` портит запись лога операций. | То же, что в №3: `channel` из сессии. Или перезаписывать `channel` в `ServerCalls`. |
| 5 | warn | `runtime/instance-records.ts:44-47`, `runtime/screen-unit.ts:93-95`, `screen/screen-logic.ts:146-149`, `server/ui-notifier.ts:180-182` | Текст записи `defect` — `error.message` кода. Он может содержать значения: `v.summarize` в `stateOrThrow` (состояние строится из ввода локального действия клиента и из данных), `restoreResult` ответа query UC получателей, тексты `defaults`. Заголовок `ui-observer.types.ts:5-7` обещает «без данных, payload и текстов». Клиенту дефект уходит обезличенным (`refusals.defect()`), утечка идёт в наблюдатель и лог. | Ввести в локальное действие значение, которое функция кода превратит в состояние не по схеме: введённое значение попадёт в запись `defect`. Персональные данные (`F.sensitive`) в обход маскирования лога. | В `InstanceRecords.defect`/`guard` писать не `message`, а класс ошибки и имя узла. Полный текст — в `logger.error` с маскированием. Либо запретить valibot-сообщения со значениями при сборке текста. |
| 6 | warn | `server/ui-session.ts:44-65`, `runtime/ports.types.ts:25-29` | Сигнал содержит `trace` события: `correlationId` по умолчанию равен `requestId` инициатора. Для `any:true`-записи сигнал уходит всем сессиям экрана без проверки субъекта (и сам факт события). Для записи с `subject` сигнал уходит субъекту, даже когда инициатор — другой человек. Payload не уходит (держит). | Подписаться на экран с `refresh.any` и видеть чужие `eventId`, `correlationId` (чужие `requestId`) и момент каждого события. | В сигнал клиенту — только `event` и `eventId`/ревизия. `trace` держать на сервере или на стороне исполнителя. |
| 7 | warn | `server/ui-notifier.ts:57-62` | Повторный `start()` не защищён: подписки удваиваются, доставка идёт дважды. `off` закрывает весь subscriber, после него `start()` снова подписывает без проверки. | Дисциплина канала: двойной вызов или перезапуск без `off` дублируют уведомления получателю. Не уязвимость, а хрупкость. | Флаг «запущен»: повторный `start` — бросок или no-op; после `off` — состояние «остановлен». |
| 8 | warn | `server/server-calls.ts:37,46-52,57-60`, `server/uc-routes.ts:47-53` | Отказ и логи пишут строки клиента без ограничения длины: `logger.warn` (`node`, `uc`), `logger.error` (`node`, `uc`, `correlationId`), а в ответ клиенту идёт `OPERATION_NOT_FOUND {module: node, uc}`. Клиент сам вызывает запись `warn`/`error` в логе. | Заливка лога большими строками и `correlationId`; шум уровня `error` для оповещений. Отражение своего же ввода клиенту (если канал выведет это без `MdText` — разметка). | Обрезать (например 128 символов) `node`, `uc`, `correlationId` в логе и в payload; поднимать клиентский брак до `warn`, не `error`; в `OPERATION_NOT_FOUND` отдавать фиксированный текст. Заглавие `module: node` вводит в заблуждение. |
| 9 | warn | `runtime/screen-instance.ts:174-186` | Каждый сигнал перечитывания ставится в очередь отдельно, объединения нет: перечитывание — это UC-чтения под вызывающим. Событие с `any:true` по шине порождает n перечитываний на каждый экземпляр на каждую сессию. | Усиление нагрузки: любой пользователь создаёт события, а все открытые экраны читают. | Объединять (coalesce) сигналы в очереди: в очереди одно ожидающее перечитывание. |
| 10 | info | `runtime/screen-instance.ts:67-69`, `runtime/screen-runtime.ts:49-58` | `watch` вызывается после `load`: события в окне между загрузкой и подпиской теряются; экран остаётся с устаревшими данными. Ревизия из снимка `restore` не ограничена: `Number.isInteger(1e300)` → `revision += 1` перестаёт расти. Ревизия — защита UX от гонок, не безопасность. | Только устаревший вид; не злоупотребление. | Подписаться до загрузки или перечитать после подписки; ограничить ревизию `Number.isSafeInteger`. |
| 11 | info | `server/ui-notifier.ts:117-125`, `server/server.types.ts:35-42` | В `DeliveredNotification` каналу уходят `trace` и `cause.eventId` получателю (те же идентификаторы, что в №6). `links` проверены по `def.links()` (по Def экрана), но параметры адреса `codec.encode` не сверяет по схеме экрана: кодом ссылки можно положить чужой `taskId`. Это решает Policy при открытии, не утечка. | Нет. | В гайд «Пакет канала»: канал не показывает получателю `trace`. |
| 12 | info | `server/ui-session.ts:44-52` | `watch` бросает на адрес, не прошедший `decode`; при вызове из `ScreenInstance` адрес уже декодирован и повторно кодируется. Если у экрана есть `v.transform`/приведение типов в `params`, повторное декодирование выхода схемы может не пройти, и `start` бросит для законного экрана. Для адреса прямо от клиента (если канал вызовет `UiSession.watch` с сырым адресом) бросок вместо отказа. | Нет прямого. | Гайд: канал не вызывает `watch` с сырым адресом, только через исполнитель. Тест: экран с transform в `params`. |

#### Пункты 1–7

1. Допуск по узлу: **не держит**. Объявление по узлу проверяется (`uc-routes.ts:47-83`: имя UC только из объявленного списка узла, UC чужого модуля вне приложения — бросок при сборке; тест `uc-routes.test.ts:75,85`). Но `node` задаёт клиент, поэтому у любой сессии доступны UC всех узлов (№2); след события как запрет command — не граница (№3, №4). Command под видом чтения: runtime не даёт (`declared-reads.ts:24-31`), а вызов через `UcPort` напрямую не отличает command от query, держится только правило UI-08 графа (`reads-only-query.rule.ts`). Подделка следа-события даёт отказ и `logger.error`; подделка `correlationId` портит корреляцию в логе, чужие данные не открывает.
2. Мусорный вход: **держит** для `UcCall` (схема + `traceOf` в try/catch, `server-calls.ts:36-51,74-80`; тест `ui-session.test.ts:111`) и для `restore` (`screen-runtime.ts:42-58`: не объект, адрес не декодируется — `err`, состояние не по схеме — начальное). Адрес `watch` — бросок (`ui-session.ts:44-52`), приемлемо только пока адрес всегда идёт из исполнителя (№12). Строки без ограничения длины — №8.
3. Чужие события: **не держит**. Сопоставление `RefreshOn.matches` по `subjectId` сессии и payload корректно (guest без `subjectId` получает `false`; payload в сигнал не уходит). Но запись только с `params` и подписка при отказанной загрузке даёт оракул (№1), `any:true` — сигнал всем (№6).
4. Уведомления: **держит с оговорками**. Данные читаются от имени получателя (`ui-notifier.ts:101-110`; Policy применяется; если read отказан — доставки нет). `from:'query'` под `SystemCaller` (`recipient-list.ts:66-72`): UC только query и с `system` в `callers` (правило UI-18, `recipient-fields.rule.ts`), список получателей — только `uuid` строки; данные получателю идут отдельным чтением под его Policy. `links` проверены по `def.links()`. Payload в запись наблюдателя `notified` не попадает; через `defect.text` — может (№5). `trace`/`eventId` уходят каналу (№11).
5. Утечки в текст: **не держит** (№5, №8). Отказ клиенту — только `ErrorText.summary` (`refusal-text.ts:27-33`), дефекты обезличены (`refusals.defect()`), `InputRejection.text` возвращается самому вводящему. Дефект в наблюдателе и `logger.error` с `error.message` канала — без маскирования; `OPERATION_NOT_FOUND` отражает вход клиента.
6. «Только чтение» и заместитель: **держит**. `readOnly` — не единственная линия: ядро отказывает command UC заместителю с `readOnly` (`UNAUTHORIZED reason:'readOnly'`, `docs/reference/caller.md:36`), в том числе за `SystemCaller` через `person()`. `RenderFlags` и `ActionRun` (`action-run.ts:55-58`) — только UX и ранний отказ. Локальные действия UC не вызывают.
7. Прочее: **частично не держит**. Утечка подписок: `close()` снимает (`ui-session.ts:86-88`, `screen-instance.ts:158-162`), закрытый экземпляр игнорирует сигнал и `act` (держит). Очередь экземпляра последовательна, отказ задачи её не рвёт (`instance-queue.ts`) — держит, но без объединения сигналов (№9). Устаревшая ревизия после `restore` работает как защита UX (№10). Повторный `start()` — №7.

#### Пути без теста
- Подписка на экран с чужими параметрами и отказанной загрузкой (№1).
- `node` другого экрана/канала при вызове (№2).
- Подделанный след `job` и `request generated:true` для command (№3), `channel` из следа (№4).
- Повторный `UiNotifier.start()` (№7).
- Текст `defect`, содержащий значение из `v.summarize` (№5).

Файлы: `~/dev/tools/dmg/dmg-ui/packages/core/src/server/server-calls.ts`, `uc-routes.ts`, `ui-session.ts`, `ui-notifier.ts`, `recipient-list.ts`, `~/dev/tools/dmg/dmg-ui/packages/core/src/runtime/screen-instance.ts`, `instance-records.ts`, `screen-unit.ts`, `screen-runtime.ts`, `~/dev/tools/dmg/dmg-ui/packages/core/src/manifest/refresh-on.ts`.

### Отчёт ревью

Код не правил, `check` не перезапускал. Пути ниже — от `~/dev/tools/dmg/dmg-ui/packages/core/`.

Целиком прочитал:
- все `src/runtime/*` и `src/server/*` (код и тесты);
- `testing/ui-two-users.test.ts`;
- дифф `screen/`, `manifest/`, `graph/` (рёбра и UI-18), `index.ts`, сканера импортов, `package-manifest.test.ts`, `package.json`.

Не прочитал целиком:
- `testing/ui-fixture-code.ts`, `testing/ui-server-fixture.ts`, `testing/ui-notification-code.ts`;
- `ui-runtime-fixture.ts` — только `jsonPorts` и `fixtureCodes`;
- дифф `graph/ui-props*`, `graph/ui-nodes.ts`, `checks/core-import-scanner.test.ts`.

Находок с severity `error` нет. Каждый отказ из критериев 5 и 12 покрыт своим тестом, и каждый тест упал бы без проверки в коде. Принятые отклонения брифа код держит: `UcRoutes` без `DeclaredSet`, ветвь `refused` в `LocalOutcome`, ревизия после `restore` = ревизия снимка + 1, Т-3 сделан полностью.

| ID | файл:строка | суть | severity |
|---|---|---|---|
| — | `src/runtime/screen-instance.ts:60-62`, `:66-80` | Подписка `watch` ставится в конструкторе, то есть после загрузки (`load` → `new ScreenInstance` → `watch`). Событие между ответом `read` и подпиской теряется, и экран остаётся устаревшим. В одном процессе окно — микрозадачи, через сеть (Ф6) оно реальное. Порядок должен быть: сначала подписка, потом загрузка, сигнал — в очередь. | warn |
| CODE-04 / нумерация ID | `src/runtime/action-run.ts:26` («по порядку брифа»); шапки и имена тестов в `runtime/*.test.ts`, `server/*.test.ts`, `testing/ui-runtime-fixture.ts:31`, `testing/ui-notification-code.ts:20`, `testing/ui-two-users.test.ts:29` | Около 25 ссылок на локальные номера трека u7-school: «решение N брифа Ф4», «С-4», «С-6», «Т-8», «критерий 5/12». По правилу нумерации они в коде пакетов не упоминаются. До фазы такая ссылка была одна (`ui-graph-provider.test.ts:381`). В Ф7 заменить на `D-UI-<n>` или убрать. | warn |
| ERR-07 | `src/server/ui-notifier.ts:172-187`, `src/server/recipient-list.ts:72-80` | Отказ UC получателей (`SystemCaller`) и дефект кода уведомления уходят только наблюдателю, `logger` не пишется. Получатели `query` на UC, где Policy отказывает системе (как `getTask`, вход Ф5), молча не дают доставок. Сбой бэкенда в `RecipientList` записывается как `defect` кода уведомления: виновник указан неверно, `logger.error` нет. | warn |
| TDD / TST | `src/runtime/screen-runtime.ts:23`, `:52-58`; `src/runtime/code-loaders.ts:60-62`, `:76-82`, `:119`; `src/server/ui-notifier.ts:36`; `src/server/uc-routes.ts:66-78`; `src/server/server-calls.ts:39-45`, `:69-77`; `src/server/ui-session.ts:79`; `src/server/recipient-list.ts:36` | Ветки из «решений по месту» без тестов (подробности под таблицей). Две важны для Ф5/Ф6: ревизия после `restore` и сбой резолвера или бэкенда. | warn |
| — | `src/runtime/screen-instance.ts:232-234`, `:60-62` | `notify()` не защищён от броска слушателя `onChange`. В `act` бросок канала отменяет запись `outcome` и выходит наружу. В перечитывании (`void this.refresh`) он даёт необработанный отказ промиса. | warn |
| TST-08 | `src/runtime/ui-observer.test.ts:89-103` и `src/runtime/screen-instance.test.ts:172-184` | Один сценарий (`Jump`: переход вне `to` → запись `defect`) проверен дважды, класс `Jump` продублирован. | warn |
| TST-08 / TST-09 | `checks/package-manifest.test.ts:90-96` | «Сервер в корень не попадает» повторяет точный список корня (`toEqual` выше): тест зелёный с самого начала и ничего нового не ловит. | info |
| TST-09 | `src/runtime/screen-unit.test.ts:176-180` | «Полный код — юнит собран» проверяет `unit.def === def`, это тавтология. | info |
| — | `src/runtime/json-boundary.test.ts:51` | `toEqual` не отличает отсутствующее поле от `undefined`, а именно такие поля JSON и теряет. Нужен `toStrictEqual`, иначе тест слабее, чем заявлено. | info |
| — | `src/runtime/screen-instance.ts:86-90` | `acted` и `outcome` для имени не из манифеста пишутся с `node` = `<экран>/<любая строка>`. Это не `id` графа (решение 12), а в Ф6 строка приходит из недоверенного ввода. | info |
| — | `src/runtime/screen-instance.ts:105-108` | `stay` с отказом или дефектом перечитывания даёт исход `stayed`, хотя вид уже `refused`. | info |
| ARC-08 / единообразие | `src/server/server.types.ts:10`, `src/server/server-calls.ts:9`, `src/server/ucs-dispatch.types.ts:8` | `Trace` берётся из `dmg-core/app`, хотя с v0.6.0 он есть в корне (тесты сессии берут из корня). Каналу, реализующему `CallerSource`, ради типа придётся импортировать `/app`. | info |
| CODE-01 | `src/screen/screen-code.types.ts:16` | `screen/` импортирует `runtime/context.types`, а `runtime/` импортирует `screen/`: цикл каталогов, пусть только по типам. | info |
| — | `src/runtime/screen-unit.ts:112-117` | `load?.()` и ветка `loaded === undefined` после проверки `load` в конструкторе — мёртвый код. | info |
| — (дубли) | `src/server/ui-server.ts:25-36` / `src/server/ui-notifier.ts:45-56`; `instance-records.ts:48`, `server-calls.ts:70`, `ui-notifier.ts:149`, `:184` | `UcRoutes` и `ServerCalls` (с `DefIndex`) собираются отдельно в сервере и в уведомителе. Текст причины из `unknown` (`instanceof Error ? message : String`) повторён 4 раза. | info |
| typescript.md §1 | `src/server/json-record.ts:5` | Именованная функция объявлена через `const` со стрелкой, а гайд предпочитает `function`. | info |
| — | `src/server/uc-routes.ts:58` | В payload `OPERATION_NOT_FOUND` поле `module` содержит `id` узла, а не модуль. | info |
| — | `src/runtime/screen-instance.ts:46`, `:66` и `src/server/ui-session.ts:24` | `ScreenInstance` и `UiSession` выходят наружу значениями. Поэтому `ScreenInstance.start(spec)` и `new UiSession(spec)` на внутренних типах доступны каналу. | info |

Ветки без тестов (строка TDD / TST в таблице):
- в `CodeLoaders`: два загрузчика на один Def, загрузчик вне набора, сбой загрузки не кэшируется;
- `codes.set !== set` у `ScreenRuntime` и у `UiNotifier`;
- в `UcRoutes`: повтор узла, UC вне приложения;
- в `ServerCalls`: вызов не по схеме, бросок резолвера или бэкенда → `SERVER_INTERNAL` и `logger.error`;
- `on` на неизвестный узел;
- ревизия после `restore` (снимок + 1);
- `act` на экземпляре в статусе `refused`;
- `local` при `closed` / `unknown` / `disabled`;
- бросок порта UC → дефект;
- отклонённый `open` при сбое загрузчика или при коде без `done`.

**Дыры контракта канала (ФР-8)**

Диалоговый канал (Ф5):
- `InstanceView` со статусом `refused` даёт `actions: []`, а публичного `reload(trace)` нет. Повторить загрузку после отказа или сбоя можно только поддельным `RefreshSignal`. Тупик для диалога и для «повторить» в web.
- `moved.address` — `AddressJson`, а `ScreenRuntime.open` принимает только `Address`. Канал декодирует через свой `AddressCodec` и получает `Result` на значение, которое выдало само ядро. Нужен `open` по `AddressJson` или `Address` в исходе.
- `onChange(listener: () => void)` не говорит причину (перечитывание, действие, локальное). Канал, где сообщение не правится (WhatsApp), не отличит проактивное обновление от ответа на нажатие.
- `InstanceView.data` и `state` — `unknown`, типизированного доступа по Def нет. Каждое представление Ф5 будет писать `as DataOf<D>` или разбирать данные заново.
- `UiSession.on(node, …)` есть только у сессии личности. Узел канала, слушающий события вне личности (группа), должен заводить фиктивную сессию, а при нескольких сессиях обработчик сработает N раз. Нужен `on` уровня `UiServer`.
- Подписей действий и экрана в `ActionView` / `InstanceView` нет. Канал их достаёт через `UiIds.findScreen(view.screen)`: работает, но это надо описать в гайде.

Страничный канал (Ф6, через JSON):
- Гонка подписки и загрузки (первая строка таблицы).
- `RenderContext.delegate` и `readOnly` браузеру нужны, но порта или метода `UiSession` для `RenderFlags` нет. Канал строит свой запрос.
- `UcCall.input` (выход `command` или схемы действия), `exited.data` и `DeliveredNotification.data` — выходы valibot. JSON-форма у них не гарантирована и не проверяется (например, `Date`).
- `watch` бросает на недекодируемом адресе. Это решение 10, но у сервера, обращённого к браузеру, это внешний вход: обёртка канала обязана ловить бросок.
- `RefreshSignal.trace` при правилах `any` или по параметрам отдаёт чужой `correlationId` в клиент другого пользователя (на аудит).

Кандидат в чистку тестов:
- `src/runtime/ui-observer.test.ts:89-103` — повторяет `screen-instance.test.ts:172-184` (дефект перехода → `defect`);
- `checks/package-manifest.test.ts:90-96` — повторяет точный список корня.

Кандидат в машинную проверку: CODE-04 — запрет «бриф», «С-N», «Т-N», «критерий N» в `packages/**`. Ссылки на бриф появились массово в одной фазе и будут повторяться.

**Итог**
- **Хорошо держит бриф:**
  - порядок `act` (шаги 1–11) и проверка перехода и выхода;
  - очередь и ревизия, `stale`;
  - восстановление с начальным состоянием;
  - отказ против дефекта (`SERVER_INTERNAL` и `defect`, наружу не бросается);
  - серверная граница: маршрут только по объявленному узлом, мусорный след → отказ, command по событию → `SERVER_INTERNAL` и `error`;
  - чтение уведомления от имени получателя со следом события;
  - зоны импортов: `/app` только в `server/`;
  - нейтральность канала: слов канала в `src` ноль, допущения «один экран» нет.
- **Рискованно для Ф5/Ф6:**
  - гонка подписки и загрузки;
  - нет `reload` у отказавшего экземпляра;
  - `moved` отдаёт `AddressJson`, а `open` ждёт `Address`;
  - `onChange` без причины;
  - нетипизированный `view.data`;
  - `on` только у сессии;
  - JSON-форма выходов valibot не гарантирована;
  - тихие отказы получателей `query` (ERR-07).
- **Отложить в документы Ф7:**
  - замена локальных номеров брифа на `D-UI-<n>`;
  - `UcRoutes` без `DeclaredSet` (отличие от буквы ФР-4);
  - UI-18 для `query` не сверяет ключи `input` со схемой входа UC и `fields` с выходом UC;
  - `SystemCaller` с `module` = имя набора UI;
  - ленивость проверок `ScreenUnit`: код без `done` обнаружится при первом `open`, а не при сборке;
  - канал строит `RenderContext` сам из `RenderFlags`;
  - повторный `start()` у `UiNotifier`;
  - тексты `defect` (аудит).

Проверенные ID: CODE-01…04, `typescript.md` (`any` нет, все `as` обоснованы, типы в `*.types.ts`, JSDoc не длиннее 6 строк), TST-04, TST-05, TST-08, TST-09, TST-10, ERR-01, ERR-07, ARC-04, ARC-08, ARC-13 (UI-18 расширен, своего префикса нет), правила трека (нет `init(` и полей с `!`; `runtime/` без `/app` и `/graph`).

## Итог доработки по аудиту и ревью (2026-11-16) — `dmg-ui` `1b88f89`, `f261690`

Гейт оркестратора после каждого блока: `bun run check` зелёный; итог — 501 тест в 58 файлах. В `packages/` и `checks/` нет ссылок на номера брифа; `dmg-core/app` — только в `src/server/`.

**Решения оркестратора по отчётам:**
- **Command UC со следом события** остаётся `SERVER_INTERNAL` и `logger.error`: честный исполнитель такого не шлёт, это дефект.
- **«Ловушка Bun» из отчёта Д-А — это известная K-20261104-uv2x (chronicle):** `toMatchObject` с асимметричным матчером в Bun 1.4.4 заменяет свойство проверяемого объекта матчером; дело не в порядке проверок, а в мутации объекта. Перепроверено на минимальном примере. В тестах пакета такой `toMatchObject` — последняя проверка объекта (три места в `runtime/*.test.ts`); правило для следующих фаз — не вкладывать асимметричные матчеры в `toMatchObject` на объекте, который проверяется дальше.
- **Слабые тесты лога:** `MemoryLogger` пакета `dmg-core` не хранит meta — тесты проверяют только уровень записи. Вход для Ф7 (замечание к платформе, без действия в треке).

### Блок Д-А (автор А) — `1b88f89`

#### Файлы (`~/dev/tools/dmg/dmg-ui/packages/core`)

**Новые:**
- `src/screen/code-defect.ts` — класс `CodeDefect` (дефект, найденный ядром, текст только из имён) и `CodeDefect.textOf(error, stage)`. Это единственное место, где текст причины получается из `unknown`.
- `src/screen/action-context.types.ts` — сюда переехал `ActionContext`, цикл каталогов `screen/` ↔ `runtime/` убран.
- `src/runtime/signal-inbox.ts` — копит сигналы, пришедшие во время загрузки.

**Изменённый код:**
- `src/runtime/`: `action-run.ts`, `context.types.ts`, `declared-reads.ts`, `instance-records.ts`, `screen-instance.ts`, `screen-instance.types.ts`, `screen-runtime.ts`, `screen-runtime.types.ts`, `screen-unit.ts`, `screen-unit.types.ts`, `ui-observer.types.ts`
- `src/screen/screen-logic.ts`, `src/screen/screen-code.types.ts`, `src/index.ts`

**Тесты и фикстуры:**
- `src/runtime/`: `code-loaders`, `json-boundary`, `screen-instance`, `screen-refresh`, `screen-runtime`, `screen-unit`, `ui-observer` (`.test.ts`)
- `src/graph/ui-graph-provider.test.ts` — только имена `describe`
- `checks/package-manifest.test.ts`
- `testing/ui-runtime-fixture.ts`, `testing/ui-notification-code.ts`

#### Что изменилось по пунктам

1. **Подписка и загрузка.** Сначала подписка, потом загрузка; сигналы за время загрузки дают одно перечитывание со следом последнего. Если загрузка или перечитывание не `ready` — подписка снимается, накопленные сигналы отбрасываются, ревизия не растёт.
2. **Объединение сигналов.** В очереди не больше одного ожидающего перечитывания, след — последнего сигнала.
3. **Текст дефекта.**
   - Броски ядра (`DeclaredReads`, `ActionRun`, `ScreenUnit`, `ScreenLogic`) теперь `CodeDefect`, текст только из имён. «не объявил UC» остался.
   - `ScreenLogic` пишет пути полей (`v.getDotPath`) вместо `v.summarize`.
   - Чужой бросок попадает в запись как этап и `error.name` без `message`.
   - Сырой бросок уходит в `ScreenRuntimeSpec.faults?: (fault: UiFault) => void`, где `UiFault = { node; trace: TraceJson; error: unknown }`. Тип экспортируется из корня.
4. **Бросок слушателя `onChange`** уходит в `faults`; исход и запись `outcome` сохраняются.
5. **Ревизия снимка** не `Number.isSafeInteger` или меньше нуля — отказ `malformed`. Отсутствующая ревизия — тоже `malformed`.
6. **Имя действия не из манифеста** — записи `acted` и `outcome` идут с `id` экрана.
7. **Чистка.**
   - Ссылки на номера брифа и фаз убраны из `runtime/`, фикстур шага А и `graph/ui-graph-provider.test.ts` (два имени `describe`).
   - Мёртвая ветка `load?.()` убрана: `ScreenUnit` держит загрузчик, проверенный в конструкторе.
   - `ScreenInstance` выходит из корня только типом.
8. **Тесты.** Новые по каждому пункту выше. Ветки без тестов: `CodeLoaders` (два загрузчика на один экран, загрузчик вне набора, сбой загрузки не кэшируется), `codes.set !== set`, ревизия после `restore`, `act` на экземпляре в отказе, `local` при `closed`/`unknown`/`disabled`, бросок порта UC, `open` при сбое загрузчика. Плюс правки из блока «Изменённые ожидания тестов».
9. Исход `stayed` при отказе перечитывания на месте не менял.

Порты (`UcPort`, `RefreshPort`, `RefreshSignal`) не менялись.

#### Изменённые ожидания тестов
- `checks/package-manifest.test.ts`: `ScreenInstance` убран из списка значений корня (п. 7).
- `json-boundary.test.ts`: `toEqual` → `toStrictEqual` (п. 8).
- Удалены дубль сценария `Jump` в `ui-observer.test.ts` (TST-08) и тавтология «полный код — юнит собран» в `screen-unit.test.ts` (TST-09).
- В фикстуру `RuntimeKit` добавлено поле `faults: UiFault[]` (только setup).

#### Отклонения и решения по месту
- `local` при дефекте кода передаёт в `faults` бросок со следом последней загрузки — как и запись `defect`.
- Прямой вызов `refresh(signal)` на закрытом экземпляре или экземпляре в отказе ничего не делает. Это согласовано с «в отказе сигналов нет», но повторить загрузку после отказа сейчас нельзя — это уже записано входом для брифа Ф5.
- Отказ загрузчика кода по-прежнему отклоняет `open` — теперь это закреплено тестом.
- `faults`, который сам бросил, гасится, чтобы диагностика не рвала исполнение.

#### Находка: ловушка Bun 1.4.4
После `expect(x).toMatchObject({ text: expect.stringContaining(...) })` следующий `expect(str).not.toContain(...)` в том же тесте ложно проходит. Воспроизвёл на минимальном примере. Обходится порядком: `not.toContain` ставить до `toMatchObject`. Новый тест на путь поля из-за этого сначала был ложно зелёным — порядок поправил, после этого он стал красным, как и должен. Стоит проверить такой порядок в остальных тестах репо и занести в chronicle.

#### Что нужно знать автору Б
- Текст дефекта для Д-Б.6 — `CodeDefect.textOf(error, stage)` из `../screen/code-defect`. В корень класс не выходит, чтобы не менять точный список корня. Им можно заменить три `instanceof Error ? message : String` в `server-calls.ts` и `ui-notifier.ts`.
- `DeclaredReads` теперь бросает `CodeDefect`; сигнатура та же.
- `ActionContext` теперь в `src/screen/action-context.types.ts`; из корня он экспортируется как раньше.
- Ссылки на бриф остались в `testing/ui-two-users.test.ts` и `src/server/**` — это его часть по Д-Б.7.

### Блок Д-Б (автор Б) — `f261690`

#### Изменённые файлы
Репо `~/dev/tools/dmg/dmg-ui`.

**Код `packages/core/src/server/`:**
- `server-calls.ts`, `server-calls.types.ts` — вместо `ResolveCaller` теперь `CallScope<U> = { trace(claimed), resolve(trace) }`, добавлен тип `ClaimedTrace`.
- `ui-session.ts`, `uc-routes.ts`, `uc-routes.types.ts` (тип `RouteNode`), `ui-server.ts`.
- `ui-notifier.ts` и новый `ui-notifier.types.ts` (тип `NotifyEvent`).
- `recipient-list.ts`, `server.types.ts`, `ucs-dispatch.types.ts`, `json-record.ts`, `index.ts`.

**Тесты:**
- `src/server/`: `ui-session.test.ts`, `uc-routes.test.ts`, `ui-notifier.test.ts`, `ucs-dispatch.test.ts`, `render-flags.test.ts`;
- `testing/ui-two-users.test.ts` (только шапка);
- `checks/package-manifest.test.ts` (убран дубль-тест «сервер в корень не попадает»).

#### Что сделано по пунктам
1. **След клиента сервер пересобирает сам.**
   - У `CallerSource` появилось поле `channel?: TraceChannel`.
   - Причина-запрос: `Trace.fromRequest({ requestId, correlationId, channel })`, канал берётся из сессии. Поля `generated` и `channel` клиента схема не принимает.
   - Причина-событие: принимается только `eventId`, который сессия сама выдала сигналом. Сессия помнит до 256 последних сигналов и очищает память в `close()`. Неизвестный `eventId` — отказ `INPUT_VALIDATION` с путём `trace`.
   - Причина-прогон Job — не по схеме, отказ.
   - Сигнал клиенту несёт обезличенный след `{ cause: { kind: 'event', eventId }, correlationId: eventId }`.
   - Чтение уведомителя идёт внутренним путём: `CallScope` уведомителя подставляет настоящий след события.
2. **Узлы уведомлений закрыты для сессии.** `UcRoutes` собирается двумя фабриками: `forSession` (экраны и узлы канала) и `forNotifications` (только `reads` уведомлений).
3. **Длина строк клиента.** `node`, `uc`, `requestId`, `eventId`, `correlationId` — от 1 до 256 символов; иначе `INPUT_VALIDATION`.
4. **Повторный `start()`** бросает. После остановки запуск снова допустим. Отписка устаревшего запуска ничего не делает.
5. **ERR-07 в уведомителе.**
   - Отказ (резолвер, чтение, UC получателей) — запись `refused` и `logger.warn` с кодом.
   - Дефект кода — запись `defect` и `logger.error`.
   - Сбой бэкенда UC получателей (бросок из `RecipientList`) — `logger.error` и запись `refused` с кодом `SERVER_INTERNAL`, не `defect`.
6. **Текст дефекта.**
   - В запись `defect` идёт `CodeDefect.textOf(error, 'уведомление <имя>')`.
   - Свои броски («данные не по схеме», «ссылка вне `links()`») — `CodeDefect` с текстом только из имён.
   - Сырой `message` идёт только в `logger.error`, через один метод `logError`.
   - В `server-calls.ts` текст ошибки в логе — тоже `CodeDefect.textOf`.
7. **Чистка.**
   - `Trace` и `TraceChannel` берутся из корня `dmg-core` (из `/app` остались только `EventSubscriber`, `TracedHandler`, `EventEnvelope`, `ModuleApi`, `ApiApp`, `Logger`, `AppContext`).
   - `UiSession` выходит из `dmg-ui/server` только типом.
   - `jsonRecord` объявлен как `function`.
   - Ссылки на номера брифа убраны из `server/` и `ui-two-users.test.ts`.
8. **Новые тесты (21):**
   - `ui-session`: пересборка следа запроса с каналом сессии; отказ на Job; чтение по выданному сигналу идёт с настоящим следом (`r-create`); неизвестный `eventId`; память после `close()`; узел уведомления закрыт; вызов не по схеме; четыре теста на длинные строки; бросок резолвера и бросок бэкенда — `SERVER_INTERNAL` и `error`; `on` на неизвестный узел.
   - `uc-routes`: повтор узла; UC вне приложения.
   - `ui-notifier`: `codes.set !== app.set`; повторный `start()`; `start()` после остановки; отказ UC получателей — `warn`; сбой бэкенда — `refused` и `error`; бросок кода — `defect` без `message` и `error`.

#### Изменённые ожидания готовых тестов
- `ui-session.test.ts`, тест «своё событие → сигнал»: `correlationId` в следе сигнала теперь `'e-1'` вместо `'r-create'` — прямое следствие Д-Б.1. Настоящий `r-create` проверяет новый тест сервера, а сквозной `ui-two-users` по-прежнему видит в логе операций `event:r-create`.
- `ui-notifier.test.ts`, тест «запись notified»: проверки `not.toContain` переставлены перед `toContainEqual(expect.objectContaining)` — обход ловушки Bun 1.4.4. Ожидания те же. В остальных тестах `server/**` и `ui-two-users.test.ts` порядок уже был безопасный.
- В `ui-notifier.test.ts` в `setup` добавлен необязательный `transport`.
- Переименованы два теста (из названий убраны номера брифа) и шапки файлов.

#### Отклонения и решения по месту
- Command UC со следом события по-прежнему отсекается до восстановления следа: `SERVER_INTERNAL` и `logger.error`. Честный исполнитель такого не шлёт, так что это дефект, и готовый тест не менялся. Клиент за проводом может нагнать этим записи `error` с ограниченной длиной строк. Если нужен `warn`, это одна строка.
- Неизвестный `eventId` или Job — `INPUT_VALIDATION` и `warn`: это брак клиента, а не сбой сервера.
- Предел памяти сигналов (256) отдельным тестом не закреплён: понадобилось бы 257 событий.
- `MemoryLogger` из `dmg-core/testing` не хранит meta, поэтому проверить «`message` попал в `logger.error`» тестом нельзя. Проверяется только уровень записи. По той же причине старый тест «сбой доставки без данных» слабее, чем кажется по названию.
- `CallScope` с методом `trace` по-прежнему нужен: на нём держатся обе стороны — сессия (пересборка и память сигналов) и уведомитель (настоящий след события).

Вопросов нет.

## Повторный аудит безопасности (2026-11-16) — правки `dmg-ui` `4a28d69`

`dmg-security-auditor` по diff доработок (`c21ca13..f261690`): исходная `error` закрыта, новых `error` нет; остаток — 3 `warn`, 3 `info`. Вторая доработка — автор Б, гейт оркестратора: `bun run check` зелёный, 504 теста в 58 файлах; покрытие строк — 98,9 %.

**Решения оркестратора:**
- **Память сигналов** (новая №1): неизвестный или вытесненный `eventId` — не отказ, сервер строит собственный след запроса (`generated`), открытый экземпляр при всплеске событий не теряется. Подделка причины клиенту ничего не даёт: настоящий след события подставляется только по выданному `eventId`, command UC с заявленной причиной-событием не исполняется.
- **Command UC со следом события** (новая №3) — `logger.warn` вместо `error` (ввод клиента), код `SERVER_INTERNAL` прежний; `correlationId` клиента из записи убран. Заменяет решение «остаётся `error`» из итога доработки.
- **`message` чужого броска в `logger.error` уведомителя** (новая №4) — принято, как у `EventSubscriber` платформы; шапка юнита исправлена.
- **`watch` после `close()`** (новая №5) не подписывает; **клиентская схема следа** (новая №6) — только для ввода сессии.
- **Вход для Ф7 (гайд «Пакет канала»):** канал не кладёт данные в текст ошибки доставки; не показывает получателю `trace` доставки (в нём настоящий `correlationId` инициатора); без `CallerSource.channel` у гостя нет отсева повторов; строки клиента до 256 символов отражаются в `OPERATION_NOT_FOUND` — канал экранирует при показе.

### Отчёт повторного аудита

#### Исходные находки

| № | Статус | Где / как |
|---|---|---|
| 1 (error, подписка при отказанной загрузке) | закрыта | `runtime/screen-instance.ts:75-95`. Подписка ставится до загрузки, а сигналы копит `SignalInbox` (`runtime/signal-inbox.ts:10-23`). При не-`ready` вызывается `unwatch()`, накопленное отбрасывается, `attach` не делается (стр. 83-95). Ревизия, `onChange` и запись `refreshed` для такого экземпляра невозможны. Перечитывание, давшее не `ready`, снимает подписку через `stopWatch` (стр. 232-238), а `refresh` при `unwatch === undefined` выходит (стр. 189). Тесты: `screen-refresh.test.ts:114,129`. |
| 2 (узлы уведомлений для сессии) | закрыта | `server/uc-routes.ts:24-50,52-70`. Сессия строится через `forSession` (экраны плюс узлы канала), уведомления — только через `forNotifications` в `UiNotifier`. Тест: `ui-session.test.ts:318`. Остаток (клиент сам называет `node`) — это С-7, не повторяю. |
| 3 (след клиента, `generated`, Job) | закрыта | `server/server-calls.ts:25-30`: схема `cause` принимает только `request` и `event`, а `generated` и `channel` не берёт. `server/ui-session.ts:106-118`: след для `request` пересобирается через `Trace.fromRequest`, для `event` берётся из `issued`. Job даёт `INPUT_VALIDATION`. Тесты: `ui-session.test.ts:241,262,276,289`. |
| 4 (чужие `channel` и `visitorId`) | закрыта | `ui-session.ts:112-117`: канал берётся из `source.channel`. Ключ отсева повторов для гостя строится по `channel.visitorId` (`dmg-core` `app/replay/command-replay.ts:127-130`), так что подменить его клиент не может. Оговорка: поле `channel` необязательное. Если источник его не задал, у гостя отсева повторов нет (`return undefined`). Это не уязвимость, но подключающий канал должен это знать. |
| 5 (`message` в `defect`) | закрыта | `screen/code-defect.ts:13-17` (`textOf`: чужая ошибка даёт этап и `name`, без `message`). `runtime/instance-records.ts:44-49` пишет `textOf` в запись, а сырой бросок уходит в `faults`. `screen/screen-logic.ts` и `ui-notifier.ts:162-168` дают пути полей без `v.summarize`. Остаток см. новую находку 4. |
| 6 (`correlationId` в сигнале) | закрыта | `ui-session.ts:81-85`: сигнал несёт `{cause:{kind:'event',eventId}, correlationId:eventId}`. Запись `refreshed` и чтение при перечитывании идут с этим обезличенным следом (`screen-instance.ts:189-193`). Настоящий след лежит только в `issued`. Тест: `ui-session.test.ts:149`. |
| 7 (повторный `start()`) | закрыта | `server/ui-notifier.ts:56-62,73-79`: повторный `start` бросает, после остановки запуск допустим. Тесты: `ui-notifier.test.ts:259,266`. |
| 8 (длина строк клиента) | закрыта частично | `server-calls.ts:20-22,32-37`: длина `node`, `uc`, `requestId`, `correlationId` ограничена 256, этого требовал бриф. Не сделано то, что предлагал аудит. Строки до 256 символов по-прежнему отражаются в `OPERATION_NOT_FOUND {module:node, uc}` (`uc-routes.ts:68`) и в `logger.warn`. Клиентский брак (команда со следом события) по-прежнему пишется на уровне `error` (`server-calls.ts:58-62`). См. новую находку 3. |
| 9 (объединение сигналов) | закрыта | `screen-instance.ts:179-196`: в очереди одно ожидающее перечитывание (`pending`, `pendingRun`), след берётся последнего сигнала. Тест: `screen-refresh.test.ts:142`. |
| 10 (ревизия снимка и окно подписки) | закрыта | `runtime/screen-runtime.ts:49-56`: `Number.isSafeInteger` и `>= 0`, иначе `malformed`. Окно между загрузкой и подпиской закрыто порядком «подписка, затем загрузка». |

#### Новые находки

| № | severity | файл:строка | суть | как злоупотребить | что исправить |
|---|---|---|---|---|---|
| 1 | warn | `server/ui-session.ts:19,121-128`; `screen-instance.ts:189-193,214-217` | Память сигналов (`issued`, лимит 256) общая на всю сессию и вытесняет самые старые. Перечитывание в очереди использует след своего сигнала. Если до его исполнения в сессии пройдёт больше 256 других совпавших событий, чтение по старому `eventId` получит `INPUT_VALIDATION` («след не принят»). Тогда загрузка становится `refused`, подписка снимается, а экземпляр молча «умирает» до ручного `reload`. Теста на переполнение нет. | Честный исполнитель при всплеске событий (в том числе `any:true`, которые сам создаёт любой пользователь) теряет открытые экраны. Утечки нет, это отказ в обслуживании на своей сессии. | Объединение сигналов (п. 9) почти снимает проблему, но не гарантирует. Варианты: не вытеснять `eventId`, на который есть ожидающее перечитывание, либо привязать след к экземпляру. Добавить тест «>256 сигналов, перечитывание по старому». |
| 2 | info | `ui-session.ts:106-109` | Для `cause: event` вызывающий резолвится по настоящему следу события (`Trace.fromEvent`, канала в нём нет), а не по следу сессии. Подставить чужой `eventId` нельзя: берутся только выданные этой сессии. Но команда с событием запрещена только проверкой в `ServerCalls` (`server-calls.ts:56`) и не защищена в `UiSession`. | Нет, пока `ServerCalls` перед `scope.trace` проверяет тип UC. | Оставить как есть; можно продублировать проверку внутри `traceOf`. |
| 3 | warn | `server/server-calls.ts:56-63` | Любой клиент сессии может в любой момент писать запись уровня `error` с собственным `correlationId` (до 256 символов): достаточно прислать command UC со следом события. Остаток находки №8 из первого аудита. | Заливка лога на уровне `error`, шум для оповещений. Отказ ничего не раскрывает. | Понизить до `warn`, это клиентский брак. Желательно усечь `node` и `uc` в `OPERATION_NOT_FOUND` и в логе. |
| 4 | warn | `server/ui-notifier.ts:238-249` (`logError`); `server-calls.ts:73-80` (там безопасно: `textOf`) | В `logger.error` уведомителя идёт `error.message` чужого броска без маскирования. Брать его оттуда решил бриф (Д-Б.6), но объявление в шапке юнита «без данных» неточно. Для сбоя бэкенда получателей или `delivery.deliver` сообщение может содержать id получателя или данные уведомления. В остальном в лог идут только узел, событие, `eventId` и код. Клиенту сообщение не возвращается, `ServerCalls` отдаёт `SERVER_INTERNAL`. | Данные попадут в лог мимо `F.sensitive` при сбое канала. Это подтверждается только окружением, не прямым путём клиента. | Либо усечь и очистить сообщение (длина, без значений), либо зафиксировать в гайде «канал не кладёт данные в текст ошибки доставки». |
| 5 | info | `screen-instance.ts:67-88`; `screen-runtime.ts:67` | Если между `watch` и возвратом `start` бросит наблюдатель (`records.opened`, `records.refused`) или что-то другое, подписка не снимается (нет `try/finally`). Подписчик `EventSubscriber` после `close()` остаётся рабочим: открытие экземпляра после закрытия сессии (например, во время `await codes.screen`) подписывается снова, и подписка живёт до следующего `close`. | Утечка подписки только при закрытии сессии во время открытия или при сбое наблюдателя, который по контракту не бросает. | Проверять «сессия закрыта» в `UiSession.watch` или обернуть создание в `try/finally`. |
| 6 | info | `server-calls.ts:25-36` против `ui-notifier.ts:127-134` | Уведомитель идёт через ту же схему `ClaimedTraceJson`, а `correlationId` и `eventId` ограничены 256. Если у события длинный `correlationId` (он наследуется от клиентского `requestId` инициатора, а в `dmg-core` лимита нет), чтения уведомления получат `INPUT_VALIDATION` и уведомление не уйдёт. | Инициатор с `requestId` больше 256 символов может блокировать уведомления по своим событиям. Данных это не раскрывает. | Для внутреннего пути уведомителя не прогонять клиентскую схему либо ограничивать `requestId` на входе. |

Дополнительно: `DeliveredNotification.trace` (`ui-notifier.ts:155`) по-прежнему несёт каналу настоящий `correlationId` инициатора. Это бывшая info №11, в доработку не входила, канал должен не показывать его получателю.

#### Что проверено по пунктам задания

1. **Пересборка следа.** Свой `channel`, `generated` и причину Job подставить нельзя, чужой `eventId` тоже: след берётся только из `issued` этой сессии. Память принадлежит экземпляру `UiSession`, между сессиями не пересекается. `close()` её очищает (`ui-session.ts:101-104`, тест `ui-session.test.ts:303`). Дедупликация одного `eventId` по нескольким экземплярам одной сессии безопасна. При переполнении 256 честный исполнитель получает отказ (находка 1), теста на это нет.
2. **Настоящий `correlationId`.** Другим путём не утекает: записи `refreshed`, `acted`, `outcome` несут обезличенный или клиентский след. `faults` получает сырой бросок, но не возвращается клиенту (`faults` вызывается только из `InstanceRecords`). `bus` платформы пишет `correlationId` в `logger.error` при падении обработчика (`event-subscriber.ts:67-76`), это серверный лог. Другого пути не нашёл.
3. **Подписка до загрузки.** Пока идёт загрузка, канал и наблюдатель ничего не видят: сигналы копятся в `SignalInbox`, записей `refreshed` и `onChange` нет. При отказе подписка снимается сразу и при отказе перечитывания тоже. Броска загрузчика кода не бывает: `ScreenUnit.load` ловит бросок в `defect`. Бросок `codes.screen` случается до подписки. Закрытие сессии во время загрузки снимает подписку, так как `subscriber.close()` идёт после `watch`. Исключения описаны в находке 5.
4. **Тексты.** В запись `defect` идёт только `CodeDefect.message` из имён или `этап: бросок <name>`. Клиенту уходит `refusals.defect()` или `SERVER_INTERNAL` без текста. Незакрытое: `exit` и поля в тексте берутся из кода экрана, а не от клиента, поэтому безопасны. `request.action` в тексте `where` (`runtime/action-run.ts:40`) попадает туда только после проверки по манифесту. Сырой `error` уходит в `faults` и в `logger.error` уведомителя (находка 4).
5. **ERR-07 уведомителя.** `logger.warn` (`отказ уведомления`) несёт только узел, `eventId` и код, `logger.error` — узел, событие, `eventId` и `message` броска. Payload и идентификаторов получателей нет, кроме того, что может содержаться в `message` (находка 4). Тесты есть (`ui-notifier.test.ts:205,277,295,313`).

Итог: исходная `error` №1 закрыта, остальные восемь warn закрыты, кроме №8 (закрыта частично). Новых `error` нет, из реальных остаются 3 `warn` (переполнение памяти сигналов без теста, `error`-лог по клиентскому вводу, `message` чужого броска в `logger.error` уведомителя) и 2-3 `info`.

## Ответы Нурболата после контрольной точки (2026-11-16)

- **С-7 — в брифе Ф6.** Вводные Нурболата к решению:
  - вызовы защищены авторизацией и Policy UC — этого достаточно, отдельной защиты по узлу не требуется;
  - ожидаемая форма вызова — простая команда: имя UC, вход, `requestId`; пользователь — по токену сессии. Нынешний `UcCall` (`node`, `uc`, `input`, `trace` объектом) выглядит громоздко. Бриф Ф6 обязан показать, что даёт поле `node` (сверка «только объявленное» на сервере, модуль UC, `id` для наблюдателя) и можно ли обойтись без него: имя UC с модулем, сверка объявленного — на стороне исполнителя и правилами графа;
  - подписку (`watch`) решать на коде страничного канала — показать Нурболату в коде.
- **Долг** — на усмотрение оркестратора: в `dmg-core` уточнён триггер DEBT-3 (`e77b23a`, не запушен — уйдёт с релизом Ф5): `dmg-ui` показывает только главную строку `ErrorText`, строки полей не берёт. `InputRejection.text` (сообщение valibot схемы входа действия, может повторять введённое значение) — запись долга `dmg-ui` при заведении реестра в Ф7.
- **Учебное приложение `dmg-core` — дополнить** (к брифу Ф5): UC получателей с `callers: ['system']` и `allowAll`, UC «задачи, назначенные мне», пакетное завершение задач. Состав и объём — в брифе Ф5; релиз пакета и push тега — с подтверждения Нурболата.
