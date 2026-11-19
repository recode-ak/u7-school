# Бриф Ф4: субъект и доступность (`f4-availability`)

Черновик — `dmg-tech-lead` (Sonnet, `high`) 2026-11-19; принят orchestrator без правок. База: `dmg-ui` `c7a3117` (`bun run check` зелёный: 4572 теста, 22 снимка, 213 файлов). Пути — от `~/dev/tools/dmg/dmg-ui`; ядро — `packages/core/src` (`CS/`), учебный набор — `packages/core/testing/example` (`EX/`). Следующие свободные: `D-UI-98`, `D-UI-99`, `DEBT-UI-53`; `UI-26` фаза не занимает (новых правил графа нет). Правка кода — только `dmg-ui`; u7-school — `conductor/`. Версия, `UI_VERSION` (`0.3.2`), тег и push не меняются. `dmg-core` `v0.6.3` не правится.

## Решения orchestrator

Приняты 2026-11-19 по предложению брифа.

| Вопрос | Решение | Как переиграть |
|---|---|---|
| Объём фазы | **Два подсреза с гейтом между ними.** **4а** — ядро, провод субъекта, учебный набор, беседа, механическое чтение вида на странице. **4б** — страница (причина в форме), `examples/web`, `tg-bot`, сценарии на странице, сканер ФР-10, аудит. У каждого свои red-тесты и автор, ревью одно, как в Ф3. Страницу целиком в 4б перенести нельзя: приёмка `onPages` (создать → открыть → выполнить) без субъекта в `hello` краснеет, как только `complete` у карточки решает Policy. Отрезная линия 4а → 4б: `assignedTasks` с выделением (Р13, вариант V1) | один прогон |
| Переходник из трёх ответов в булев признак | **Нет, сразу каналы.** Вид читают 7 мест в 5 файлах (`screen-composer.ts:104,113`, `conversation-input.ts:195`, `page-form-model.ts:40,49`, `page-renderer.ts:56,64`); `tg-bot` вид не читает | переходник в `ActionView`/`LocalView` на 4а |
| Вычисляется ли доступность сторис (`finishTasks.access`, `planTasks.rules`) | **Нет, только действий** (Р9). `access` и `rules` сторис — описание для графа; дверь вычисляет код экрана-источника тем же объектом правила | вычисление ядром — `StoryDef` с типизированным контекстом правил |
| Скрытое в виде | **Скрытого действия в виде нет** (Р6): три ответа видит автор, вид несёт два (доступно, отключено с текстом) плюс отсутствие | `kind: 'hidden'` в виде — каждому каналу фильтровать (против ФР-10) |
| Сценарий 1 «по роли и по праву» | **V1:** `assignedTasks` получает выделение и «Выполнить выбранные» (Р13) — единственный экран, где лежат чужие задачи | **V2:** роль и право — только тестами ядра на заглушке порта |

Стратегических вопросов к Нурболату нет: «Утверждено» источника не меняется, `dmg-core` не правится.

## Расхождения spec и плана с кодом

1. **Сценарий 1 на учебном домене.** `listTasks` отдаёт только задачи вызывающего (D-104) — в «Мои задачи» разницы между людьми нет. Различие даёт только `listAssignedTasks` («Назначенные мне», Р13).
2. **Роли `admin` в `ExampleApp` нет** (`example-caller-resolver.ts:122` → `hasRole: () => false`). Администратор в приёмке — подставной `callers` (обёртка над `example.callers`); сервер перепроверяет тем же резолвером.
3. **План, риски: «примеры без субъекта дадут «отключено» везде».** Без субъекта `NamedRule.evaluate(undefined)` отказывает — будет **«скрыто»**. Нужен субъект в контексте превью (Р12).
4. **«Тип вида читают все три канала».** `tg-bot` вид не читает: `chat-ui` (3 места), `web-ui` (4 места); `examples/web` — через `PageForm`.
5. **«Около 25 тестов доступности».** По grep — около 35 строк в 10 файлах. Вторая причина ломки: ответы `ListTasksUcDef` и `ListAssignedTasksUcDef` в тестах — три поля вместо state (15 файлов); `TaskAr.readonly` на трёх полях бросает.
6. **`finishTasks.access = canManage`.** Правило требует контекст `{ task }`, у сторис-списка одной задачи нет. Остаётся объявлением (Р9).
7. **`discussion.md`, открытый п. 3** — вычисление идёт по действию (Р8, Р9); п. 3 закрывается этим решением.
8. **D-UI-93 («Субъект») — запись без реализации:** `hello` — `v.object({locale, timeZone, delegate, readOnly})` (`page-messages.ts:93-101`). Поле `subject` — работа 4а (Р11).
9. **D-UI-29 и гайды называют `available` «подсказкой показа»** (`docs/decisions.md:93`; гайды `channel-package.md:182`, `web-channel.md:180,200`, `story-screen-notification.md:67`) — Ф8, пометка в D-UI-98.
10. **D-UI-41:** `ActionContext` — псевдоним `Place` (`action-context.types.ts:5`); фаза добавляет `subject` — пометка у D-UI-41.

## Границы

- **Ядро.** `CS/screen/{screen-code,screen-code.types,screen-logic,screen-logic.types,action-context.types}.ts`, новый `CS/screen/availability.ts` (+ `.types.ts`); `CS/runtime/{context.types,outcome.types,screen-unit,instance-views,action-run,screen-instance}.ts`; `CS/server/render-contexts.ts`; экспорты `CS/index.ts`.
- **Беседа (`chat-ui`).** `src/view/screen-composer.ts`, `src/conversation/conversation-input.ts`; субъект приходит через `RenderContexts`.
- **Страница (`web-ui`).** Провод (4а): `src/wire/{page-messages,page-messages.types}.ts`, `src/client/{page-socket-end,page-client,page-client.types}.ts`, `src/server/{page-host,page-server.types}.ts`. Читатели вида (4а): `src/view/{page-form-model,page-renderer}.ts`. Причина в форме (4б): `src/view/page-form.types.ts`. Привязка примера: новый `testing/example/example-subject.wire.ts` (экспорт из `web-ui/testing/index.ts`).
- **`examples/web`.** `src/server/example-web.ts:48`, `src/client/example-page.ts:56`, `src/testing/example-world.ts:63,97`; DOM-форма отключённого (4б).
- **`tg-bot`.** Код не меняется. Тесты: `testing/example/example-telegram.const.ts` (`EXAMPLE_CONTEXT` + субъект) и сцены.
- **Учебный набор.** `EX/todo/{task-list,task-card,assigned-tasks}.{screen,code}.ts`, `example-tasks.ts`, `example-codes.types.ts`; новый `EX/example-subject.ts`, `EX/index.ts`, `testing/index.ts`. Сторис и `ExampleUiSetDef` не меняются.
- **Тестовые утилиты.** `packages/core/testing/{ui-runtime-fixture,fixtures}.ts`, `testing/preview/example-preview.ts` (`DEFAULT_CONTEXT`), `chat-ui/testing`, `web-ui/testing`.
- **Приёмка.** `acceptance/channels-story.test.ts`.
- **Проверки репо.** Новый `checks/channel-decision-scanner.ts` (+ тест).
- **Документы пакета.** `docs/decisions.md`, `debt.md`, `discussion.md` (п. 3).
- **Не трогаем.** Правила графа, сторис, граф; поле и подсказка (Ф5), граф для PO (Ф6); `NotificationCode` (получатель уведомления — не «тот, кто смотрит»); `package.json`, версия, `UI_VERSION`; гайды и `llms.txt` — Ф8.

## Решения брифа

| № | Решение | Как переиграть |
|---|---|---|
| Р1 | **Субъект — поле контекста вызова.** `RenderContext.subject?: unknown` (в ядре непрозрачен); код экрана видит `ActionContext<S>.subject?: S` в `LoadContext.context`, `StepContext.context` и в контексте доступности. Тип проекта — второй параметр `ScreenCode<D, S = unknown>`; для загрузчиков «верхний» тип — `ScreenCode<D, never>`, приведение в одном месте `ScreenUnit`. Это **тот же объект, что получает Policy** (`Caller.subject()` — принципал заместителя), не `Caller` (D-UI-11). Беседа — `RenderContexts.of(uuid, trace)` кладёт `caller.value.subject()`; нет вызывающего — `undefined`. Страница — Р11. Исполнитель прокидывает `subject` туда, где сейчас `{ locale, timeZone }` (`screen-instance.ts:302`, `action-run.ts:84`). **Смена роли:** беседа — следующий показ; страница — новое соединение (`hello`), восстановление открытых экранов с новым контекстом (D-UI-74). Серверного сообщения `context` нет | аргумент `subject` рядом с `context` |
| Р2 | **Вид субъекта не несёт.** `InstanceView.context` — `ViewContext` (место, `delegate`, `readOnly`); `RenderContext = ViewContext & { subject? }`; `InstanceViews.view` отбрасывает `subject`. Тест: `view.context` без ключа `subject` | субъект в виде |
| Р3 | **Форма доступности — карта `availability` в коде экрана.** `ScreenCode.availability: Partial<{ [имя действия или локального]: (ctx) => Availability }>`; `ctx` = `{ params, data, state, subject, context }`. Нет записи — доступно. Метод `available(name, data, state)` **удаляется** (`screen-code.ts:59`; `screen-logic.ts:106`; `screen-unit.ts:197`). Отвергнуто: шаг `access` в `ActionStep` — пришлось бы менять форму `locals` | шаг в `ActionStep` |
| Р4 | **`Availability` — значение «три ответа» с помощниками** (`CS/screen/availability.ts`): `available`, `hidden`, `disabled(text)`. Помощники (форма — автору, поведение фиксируют red-тесты): `yes()`, `hidden()`, `disabled(text)`; `when(condition, text)`; `policy(rule, subject, ctx)` — отказ или нет субъекта → **скрыто** (текст `denyMessage` не идёт); `rule(domainRule, ctx)` — ошибка → **отключено** с `ErrorText.of(error).summary` (без payload); `given(ctx \| undefined, missing, then)` — контекст не собран → отключено с текстом автора; `all(...parts)` — скрыто, если скрыто любое; иначе первое отключённое; иначе доступно. Импорты — только `dmg-core` (корень) и `valibot` (сборка под браузер, D-UI-93) | имена — автор; семантика — пересмотр D-UI-98 |
| Р5 | **Три основания.** (1) Домен на клиенте — `policy`/`rule` над `TaskAr.readonly(строка)`. (2) Признак из ответа query UC — `when(data.<признак>, текст)`. (3) Своё условие — `when(условие, текст)`. В наборе — (1) и (3); тест (2) — на коде-заглушке экрана с `data` из ответа `read` на `StubUcPort`. Именованные тесты — по одному на ответ и основание | признак (2) в наборе |
| Р6 | **Тип вида: два ответа и отсутствие.** `ActionView.availability`, `LocalView.availability`: `ViewAvailability = { kind: 'available' } \| { kind: 'disabled'; text: string }`; `available: boolean` удалён (`outcome.types.ts:50,58`). Скрытое в вид не попадает (как отрезанное составом, D-UI-95). `primary` — только если действие в `actions`. «Только чтение» (D-UI-11) даёт действиям с `uc` `disabled` с текстом-константой ядра | `hidden` в виде |
| Р7 | **Исполнитель.** `ActionRun` и `ScreenInstance.local`: скрыто и отключено → `unavailable: 'disabled'` без текста; причина — только в виде. Порядок D-UI-19 прежний. Причину `unknown` не используем (в беседе бросает, а нажатие устаревшей кнопки после смены роли — штатная гонка). Бросок функции доступности — дефект (`refused` `SERVER_INTERNAL`) | текст в исходе `unavailable` |
| Р8 | **«Контекст не собран» (открытый п. 3, ФР-11)** — типами: `policy`/`rule` принимают только полный контекст; из «может не быть» ведёт `given(ctx, текст, then)`. Отдельного значения в исполнителе нет. Ошибка сборки контекста (`TaskAr.readonly` бросил) — дефект, `refused`. Субъекта нет — Policy скрывает. Пустой набор выделенных — `given` до Policy | тип `unavailable` для «не собран» |
| Р9 | **Сторис в Ф4 не вычисляются ядром.** (а) переход ведёт на экран, а не в сторис: `planTasks` и `finishTasks` делят `start`; (б) сторис — описание (D-UI-6, Р-3); (в) `access` и `rules` сторис не типизированы контекстом. **Дверь** (действие-переход) вычисляет доступность в коде экрана-источника тем же объектом правила (`TaskRules.rules.withinOpenLimit`). Расхождение объявления и двери код не ловит — `DEBT-UI-53`. Контекст правила сторис собирает экран-источник (Р-5 источника) — в D-UI-98 | `StoryDef` с параметрами типа, `Availability.story` |
| Р10 | **Показ в каналах — ровно для сценариев.** Беседа: вариант — только доступное (отключённое — временно не вариант, вход трека 2). Свободный текст при **отключённом** основном действии → `note(text)` вместо «Выберите вариант.»; при скрытом или отсутствующем — прежнее. Страница: `PageForm.available` = доступно ∧ ¬offline ∧ ¬expecting; новое `PageForm.reason?: string`; формы у скрытого нет. Текстовый `PageRenderer` — только доступное. Telegram — как беседа | показ отключённого в беседе — трек 2 |
| Р11 | **Провод субъекта страницы.** `hello.context.subject?` — JSON (`v.optional(v.unknown())`). `PageHostSpec.subjectToWire?: (subject: U) => unknown`; `PageClientSpec.reviveSubject?: ReviveSubject<unknown>` (тип `dmg-core`, D-46) — восстановление **один раз на соединение** (`page-client.ts:1071`). `revive` бросил → субъект `undefined` + точка диагностики `faults` без значений wire (ERR-07). Привязка примера `exampleSubjectWire` (`web-ui/testing`): wire `{ uuid, roles }` (строгая схема), `revive` → `{ uuid, hasRole }`; у заместителя уходит принципал | `subject` рядом с `context` в `hello` |
| Р12 | **Субъект примера — свойство контекста превью проекта, не Def.** Константа `exampleSubject` (`{ uuid: OWNER, hasRole: () => false }`) — владелец задач примеров. Ставится в `testRenderContext` (`ui-runtime-fixture.ts:35`), `DEFAULT_CONTEXT` (`example-preview.ts:18`), `EXAMPLE_CONTEXT` (`example-telegram.const.ts`), контексты `ChatExamples` и примеров web. `CHAT_EXAMPLES_CONTEXT` (код `chat-ui/src`) остаётся без субъекта | `subject` в `examples` Def |
| Р13 | **Учебный набор.** Данные экранов задач — state (D-UI-93): схема строки — `ListTasksUcDef.output.item` (автору проверить вывод типа); фильтр архивных остаётся. `taskList.data.owned` — **все** неархивные задачи вызывающего (контекст `withinOpenLimit` — не по странице). `taskList`: `create` — `rule(withinOpenLimit, { ownerTasks })` (три открытых → «Слишком много открытых задач», сценарий 4); `completeSelected` — `given(выбранные открытые, «Отметьте открытые задачи», tasks => policy(canManageAll, subject, { tasks }))`; `toggle`, `open` — `when(есть задачи)`; `next`, `prev` — `when` по `hasMore`, `hasPrev`. `taskCard`: `complete` — `all(policy(canManage, { task }), when(open, «Задача уже выполнена»))`; `assign` — `policy(canManage)`. `assignedTasks`: **мост DEBT-UI-50 снят** — `data.assigneeId` удалён, `openAssignee.done` берёт `userId` из `context.subject.uuid`, доступность — `when(есть поручения, «Поручений нет»)`. **V1:** `assignedTasks` получает `selected`, локальное `toggle` и `completeSelected` (`canManageAll`): исполнитель-не-владелец — скрыто, администратор — доступно. Меняются три снимка `assignedTasks two`, остальные 19 — нет | V2 |
| Р14 | **ФР-10 проверяется машиной.** `checks/channel-decision-scanner.ts` (по образцу `dom-sink-scanner.ts`): в `packages/{chat-ui,tg-bot,web-ui}/src` (кроме `.test.ts`) нет `Policy`, `DomainRuleDef`, `ReadonlyAr`, `hasRole`, `denyMessage`, `.evaluate(`; исключение — строка `revive` в `page-client.ts`. Плюс тест вида: `view.context` без `subject`. Ложные срабатывания — оставить тест вида и выборочный grep | только тест вида |

## Шаги

Порядок: **4а** red-тесты → автор → гейт → коммит `dmg-ui` (промежуточный) → **4б** red-тесты → автор → гейт → аудит (`dmg-security-auditor`, Sonnet) → ревью (`dmg-reviewer`, Opus, `high`) → правки → коммит. Автор — `general-purpose`, Opus, `high`; red-тесты — `dmg-test-designer`, Sonnet, `high` (TST-04: 10–20 строк; TST-05: без глушения; TST-08: переписанные — списком; без слов «трек», «фаза», ссылок на сценарии — `checks/track-references`).

### 4а — ядро, провод субъекта, набор, беседа

**Red-тесты.**

- `CS/screen/availability.test.ts` (новый): по каждому помощнику. Именованные тесты оснований: «домен на клиенте» (`policy` на `TaskAr.readonly(state)`: владелец и администратор — доступно, чужой — скрыто, субъект `undefined` — скрыто; `rule` на трёх открытых — отключено, текст «Слишком много открытых задач», без payload), «признак из ответа query UC», «своё условие». `given`: нет контекста — отключено с текстом, есть — вызывает `then`. `all`: скрытое побеждает отключённое, первое отключённое по порядку, пусто — доступно.
- `CS/screen/screen-logic.test.ts`: блок `ScreenLogic.available` (`:156-195`) — на `availability`: нет записи — доступно; неизвестное имя — `CodeDefect`; `ctx` несёт `params`, `data`, `state`, `subject`, место; локальное действие.
- `CS/runtime/screen-instance.test.ts`: скрытого нет в `actions` и `locals`; отключённое — `{ kind: 'disabled', text }`; `primary` скрытого — `undefined`; `readOnly` + `uc` — `disabled` с текстом ядра; `act` и `local` по скрытому и отключённому — `unavailable: 'disabled'`, UC не вызван; бросок функции доступности — `refused` `SERVER_INTERNAL`, запись `defect`; субъект доходит до `load`, шага и доступности; `view.context` без `subject`.
- `CS/runtime/screen-preview.test.ts`: с субъектом — прежние ответы; без субъекта — Policy-действия скрыты.
- `CS/server/render-contexts.test.ts`: субъект — `caller.subject()` для `UserCaller`, принципал для `DelegateCaller`, у `SystemCaller` с человеком — его субъект, у гостя и неразрешившегося — нет.
- Набор (`EX/todo/task-list.test.ts`, `task-card.test.ts` — новые; `assigned-tasks.test.ts` — перепись): `create` — два открытых доступно, три отключено с текстом правила; `completeSelected` — ничего не выбрано → «Отметьте открытые задачи», своя → доступно, чужого владельца → скрыто, администратор → доступно, без субъекта → скрыто; `toggle` не зовёт UC; `complete` — владелец доступно, чужой скрыто, выполненная отключено; `openAssignee` — с поручениями доступно, без — отключено, шаг ведёт на `userCard` с `userId` субъекта; V1 — выделение и `completeSelected`.
- Граф примера без нарушений; снимки — построчно.
- Сборка под браузер: `client-domain.test.ts` — вход с `Availability` и `exampleCodes` без `node:*` и `dmg-core/src/app/`.

Беседа (`chat-ui`): `screen-composer.test.ts` — вариант только доступное; свободный текст при отключённом основном → заметка с причиной, при скрытом или отсутствующем → «Выберите вариант.»; `callers` с ролью меняет вид; смена роли между показами — следующий показ с новым ответом.

Страница, только провод и чтение вида: `wire/page-messages.test.ts` (`hello` с `subject` и без); `server/page-host.test.ts` (`subjectToWire` → `hello.context.subject`; без него поля нет; `exampleSubjectWire.toWire` → только `{ uuid, roles }`, у заместителя — принципал); `client/page-client.test.ts` (`revive` один раз на соединение; субъект доходит до кода экрана; `revive` бросил → `undefined` и запись в `faults` без wire; повторное соединение с другим субъектом); `page-form-model.test.ts` (`available` из `availability.kind`; скрытое — формы нет).

Приёмка, беседа (`acceptance/channels-story.test.ts`; `A` — владелец, `B` — исполнитель, `C` — администратор через подставной `callers`):
- **Сценарий 1.** A открывает список: «Выполнить выбранные» нет; «Отметить задачу» → появилось; **счётчик `dispatch` не растёт** между до и после `toggle`.
- **Сценарий 1, роль и право (V1).** У B на «Назначенные мне» после выделения «Выполнить выбранные» нет; у C — есть, выполнение проходит.
- **Сценарий 4.** У A три открытые: «Создать задачу» нет; свободный текст → «Слишком много открытых задач», задач три.
- **Ложное «доступно».** Код с `availability` всегда «доступно», B нажимает «Выполнить выбранные» → `ACCESS_DENIED` с `denyMessage`, статусы не изменились.
- Существующие сценарии зелёные; `ArchReport.of(ExampleDialogArch)` без нарушений.

**Автор.** Ядро, провод субъекта, набор, беседа, читатели вида на странице, `exampleSubject` и контексты тестов; `D-UI-98` и пометки. Список убранных и переписанных тестов — в отчёте.

### 4б — страница, `examples/web`, `tg-bot`, аудит

**Red-тесты.**

- `page-form-model.test.ts`: отключённое → `available: false`, `reason` из вида; доступное — без `reason`; `offline` и `expecting` гасят `available`, `reason` — только от вида.
- `page-client.test.ts`: блоки по Р6, Р10 (`:5495`, `:5603`).
- `examples/web`: `exampleSubjectWire` в `PageHost` и `PageClient` примера; DOM-форма отключённого с `enabled: false`; сборка клиента без запретных импортов.
- `tg-bot`: `EXAMPLE_CONTEXT` с субъектом; отключённое и скрытое в сценах скрыто.
- `checks/channel-decision-scanner.test.ts`: нарушение на каждое слово Р14; зелёный на текущем коде каналов.

Приёмка, страница (те же `A`, `B`, `C`):
- **Сценарий 1** на `PageClient` и `PageWire`: `completeSelected` `available: false` + `reason` до выделения, `true` после `local('toggle')`; **счётчик UC не растёт**.
- **Сценарий 1 (V1).** B — формы выполнения нет; C — доступна, выполнение проходит.
- **Сценарий 4.** `create`: `available: false`, `reason` — «Слишком много открытых задач»; `submit` по закрытому — `unavailable: 'disabled'`, UC не вызван.
- **Ложное «доступно».** Прямой `call` `completeTasks` через `PageWire` как B → `ACCESS_DENIED`.
- **Смена роли.** Новое соединение с субъектом `C` вместо `B` → формы доступны.

**Автор.** `PageForm.reason`, `examples/web`, сканер, DOM, `D-UI-99`, пометки у D-UI-41/70/79/93/94, `debt.md`, `discussion.md` п. 3.

### Аудит (`dmg-security-auditor`, Sonnet) — после 4б

1. `hello.subject`: только `toWire` проекта; учебный wire — `{ uuid, roles }`; у заместителя — принципал.
2. `InstanceView.context` без субъекта; субъект не попадает в `PageSnapshot`, `InstanceJson`, наблюдатель и журнал.
3. Причина отказа: отключённое — `ErrorText.summary` без payload; у скрытого текста нет, в виде его нет; нажатие скрытого и отключённого — один `unavailable: 'disabled'` без текста.
4. Сервер перепроверяет каждый вызов (тесты «ложное доступно» и прямой `call`).
5. Отказ закрыт: `revive` бросил — `undefined`, Policy скрывает; в `faults` нет значений wire (ERR-07).
6. `owned` и state в браузере — выборка по субъекту, чужих state нет.
7. «Контекст не собран → отключено» показывает человеку без прав «Отметьте…» (Р8) — подтвердить, что данных не раскрывает.

### Ревью (`dmg-reviewer`, Opus, `high`) — одно, после 4б

UI-блок `rules.md`, D-UI-11/29/41/93/94/98/99, ФР-10, ФР-11, TST-08, `tg-bot` без правок кода; diff `c7a3117..HEAD`.

## Было → станет

| Артефакт | Было | Станет |
|---|---|---|
| `ScreenCode` (`screen-code.ts:59`) | `available?(name, data, state): boolean` | `availability: Partial<{ [имя]: (ctx) => Availability }>`; `ScreenCode<D, S = unknown>` |
| `ActionContext` | `= Place` | `Place & { subject?: S }` |
| `RenderContext` | `ActionContext & { delegate, readOnly }` | `ViewContext & { subject?: unknown }`; `InstanceView.context: ViewContext` |
| `ActionView`, `LocalView` | `available: boolean` | `availability: ViewAvailability`; скрытого в виде нет |
| `ScreenUnit.present`, `available` | булево через `ScreenLogic.available` | `Availability` через `ScreenLogic.availability(name, ctx)`; фильтр скрытого; `readOnly` + `uc` → `disabled` |
| `InstanceViews.primary` | только `AppReach` | и скрытое |
| `ScreenInstance.load`, `ActionRun` | код видит `{ locale, timeZone }` | + `subject` |
| `RenderContexts.of` | место + флаги | + `subject` из `caller.subject()` |
| `hello` страницы | `context` без субъекта | `context.subject`: `subjectToWire` / `reviveSubject` |
| `PageForm` | `available: boolean` | + `reason?: string`; скрытого нет |
| `ScreenComposer.options`, `ConversationInput.primary` | `.available` | `availability.kind`; заметка с причиной отключённого основного |
| Набор (`EX/todo`) | `available(name, …)`, строки из 3 полей, мост `assigneeId` | карты `availability`, строки — state, `owned`, `openAssignee` через субъект, V1 |
| Тестовые контексты | без субъекта | + `exampleSubject` |
| Новое | — | `CS/screen/availability.ts`, `EX/example-subject.ts`, `web-ui/testing/example/example-subject.wire.ts`, `checks/channel-decision-scanner.ts` |
| Решения и долг | D-UI-97, DEBT-UI-52 | + D-UI-98, D-UI-99; DEBT-UI-50, DEBT-UI-49 удалены; + DEBT-UI-53 |

## Сохраняемое поведение

- 4572 теста и 22 снимка базы зелёные; тестов не меньше базы за вычетом убранных дублей (TST-08); 19 из 22 снимков не меняются (меняются три `assignedTasks two`).
- Приёмочные сценарии 2, 3, 6 и прежний сценарий `finishTasks`; порядок проверок `act` (D-UI-19); «только чтение» (D-UI-11) гасит действия с `uc`.
- Отключённое в беседе и Telegram по-прежнему не вариант; меняется только ответ на свободный текст при отключённом основном действии.
- Сервер перепроверяет каждый вызов; граница — Policy UC и `callers`, не вид (D-UI-29).
- **Тесты, ломающиеся по построению:**
  - доступность и вид: `screen-logic.test.ts` (`:46,156-195`), `screen-instance.test.ts` (`:322-327,368-369`), `screen-preview.test.ts` (`:134-135,146,166-170`), `assigned-tasks.test.ts` (`:40-53`), `screen-composer.test.ts` (`:111-117`), `conversation-outcomes.test.ts` (`:330`), `page-form-model.test.ts` (`:131,252-281,647-651`), `page-overlay.test.ts:38`, `page-client.test.ts` (`:5495,5603`), `render-contexts.test.ts` (4 `toEqual`);
  - состав и данные (ответы `listTasks`/`listAssignedTasks` из трёх полей): `ui-runtime-fixture.ts:26,147` (`TASKS`), `communities`, `community-manifest`, `conversation-notices`, `conversation`, `chat-examples`, `example-limits.rule`, `page-client`, `page-placements`, `page-graph-provider`, `page-url-rules`, `page-params`, `page-urls`, `page-form-model`, `screen-refresh`, `screen-runtime`, `uc-routes`, `delayed-dispatch`, `channels-story`;
  - контексты превью: `chat-examples`, `example-preview`, `example-views`, сцены Telegram.
- **Кандидаты в лишние (TST-08):** `packages/core/testing/client-domain.test.ts` — `canManage` (три субъекта), `withinOpenLimit`, смена роли, «сервер перепроверяет» дублируют `Availability` и приёмку; остаются «провод через JSON» и `TaskAr.readonly` (закрывает DEBT-UI-49, удаление в 4б). `page-form-model.test.ts:252-266` и `screen-logic.test.ts:171-191` — `completeSelected` от выбора, логика переехала в `task-list.test.ts`.

## Внешние зависимости

`dmg-core` `v0.6.3` без изменений: `Rule`, `AnyRule`, `RuleContextOf`, `RuleSubjectOf`, `AnyDomainRule`, `DomainRuleContextOf`, `ErrorText`, `ReviveSubject`, `ReadonlyAr` — корень; `TaskAr`, `TaskPolicy`, `TaskRules`, `ExampleUser`, `ListTasksUcDef`, `ListAssignedTasksUcDef` — `dmg-core/testing/example`. Новых пакетов и правок `dmg-core` нет.

## Открытые вопросы

Стратегических нет. Условный: вычисление сторис ядром (Р9) — отдельный срез (типизация `StoryDef`, правило «дверь → сторис»); в Ф4 не входит.

## Правила (ID `rules.md`)

`dmg-core`: D-72, D-69, D-44, D-45, D-46, DOM-05, DOM-16, ERR-07, TST-04, TST-05, TST-07, TST-08, TST-09, CODE-04. `dmg-ui`: D-UI-11, D-UI-19, D-UI-29, D-UI-33, D-UI-41, D-UI-70, D-UI-72, D-UI-79, D-UI-88, D-UI-93, D-UI-94, D-UI-95; UI-01, UI-06, UI-12; CH-01, CH-02, PG-02.

## Документы

- `docs/decisions.md`: **D-UI-98** «Доступность действия: `Availability`, карта `availability`, субъект в контексте, вид без булева признака» (Р1–Р10, Р13; ответ на открытый п. 3; отвергнутое; уточняет D-UI-11, 19, 29, 94). **D-UI-99** «Провод субъекта страницы» (Р11, Р12; реализует абзац «Субъект» D-UI-93). Пометки: D-UI-11, 19, 29, 33, 41, 70, 79, 93, 94.
- `debt.md`: удалить DEBT-UI-50 и DEBT-UI-49; новый **DEBT-UI-53** — доступность сторис и основание двери не видны графу, расхождение не ловится (триггер — вторая дверь с тем же правилом или Ф6); дополнить DEBT-UI-44; «Последний выданный ID».
- `discussion.md`: открытый п. 3 — «решено D-UI-98».
- Ф8: гайды `story-screen-notification`, `channel-package`, `web-channel`, `llms.txt`.
- u7-school `summary.md`: вход трека 2 — отключённое в беседе и Telegram не вариант; `PageForm.reason` не показан в DOM `examples/web` (Ф7); `finishTasks.access` — объявление без вычисления.

## Критерии приёмки

1. На каждый ответ и каждое основание — именованный тест.
2. Выделение не вызывает UC (счётчик на беседе и странице). Отказ правила — отключено с текстом ошибки («Слишком много открытых задач»; беседа — ответ на текст, страница — `PageForm.reason`).
3. Булева признака в виде нет; скрытое в виде отсутствует; `view.context` без `subject`; решения в каналах нет (сканер).
4. Сервер отклоняет ложное «доступно» (`ACCESS_DENIED`) на беседе и странице; прямой `call` — отказ.
5. Субъект доходит до `load`, шага и доступности на двух каналах; wire — только `{ uuid, roles }`; смена роли — новый показ / новое соединение.
6. Набор ссылается на `TaskPolicy` и `TaskRules`, копий правил нет; мост `assigneeId` снят; снимки — 19 прежних, 3 `assignedTasks two` — построчно.
7. «Контекст не собран» — типами и записью в D-UI-98; п. 3 закрыт; решение по сторис записано.
8. Сборка под браузер зелёная.
9. `bun run check` пакета зелёный; убранные и переписанные тесты — списком; `tg-bot` без правок кода.
10. Аудит без `error`; D-UI-98, D-UI-99, пометки, `debt.md`, `discussion.md`; вход трека 2 — в `summary.md`.

## Риски

- **Объём 4а.** Отрезная линия: V1 → 4б; тогда 4а закрывает сценарии 1 (владелец) и 4 на беседе.
- **Фикстуры `listTasks`** (15 файлов): центральный `TASKS` и сборщик state, не правка каждой строки.
- **Типы `ScreenCode<D, S>`:** `never`/`unknown` для загрузчиков; `TS7022`; если `output.item` не выводится — `ListTasksUcDef.output` целиком.
- **Объём `owned`:** в браузер уходят все неархивные задачи владельца (D-UI-93).
- **Без субъекта Policy скрывает** — явно в D-UI-98 и гайдах Ф8.
- **`given` до Policy** показывает «Отметьте…» человеку без прав (Р8) — для аудита.
- **Смена роли на странице** — новое соединение (DEBT-UI-44).

## Отчёты

### 4а — red-тесты (`dmg-test-designer`, Sonnet, `high`)

- До реализации: 4458 pass, 81 fail, 13 errors (все errors — нет модуля или экспорта `Availability`, `exampleSubject`, `exampleSubjectWire`); выполнимость сверена прототипом вне репо.
- Новые файлы: `core/src/screen/availability.test.ts`, `EX/todo/{task-list,task-card}.test.ts`, `EX/example-subject.test.ts`, `chat-ui/.../conversation-disabled.test.ts`, `acceptance/channels-availability.test.ts`, `web-ui/src/wire/page-messages.test.ts`, `web-ui/src/server/page-host-subject.test.ts`, `web-ui/src/client/page-client-subject.test.ts`, `web-ui/testing/example/example-subject.wire.test.ts`; центральный сборщик `core/testing/task-state.ts`.
- Переписаны: `screen-logic` (блок `available` → `availability`; сценарии `next`/`prev`/`completeSelected` переехали в `task-list.test.ts`), `screen-instance`, `screen-preview`, `assigned-tasks` (целиком), `render-contexts` (4 `toEqual`), `screen-runtime`, `screen-composer`, `conversation-outcomes`, `page-overlay`, `page-client` (state-строки, субъект, `looseObject` у ожидаемых строк), `page-form-model`, `page-text`, `page-socket`, `page-story`, `channels-story` (проводка субъекта), `example-preview` (chat-ui, web-ui), манифесты пакета, `ui-graph-provider` (состав графа с V1: 32 узла, 16 действий, 48 рёбер).
- **Отступление:** приёмка беседы — в новом файле `acceptance/channels-availability.test.ts` (трое людей, счётчик `dispatch`, `callers` администратора); `channels-story.test.ts` — только проводка субъекта. Сведение — Ф7.
- **Находка → решение orchestrator:** фикстуры `tg-bot` (`EXAMPLE_CONTEXT`) и `examples/web` ломаются от 4а по построению — их механическая правка перенесена в 4а (гейт до промежуточного коммита).
- Кандидаты в чистку: `core/testing/client-domain.test.ts` (`canManage`, `withinOpenLimit`, смена роли, «сервер перепроверяет»); `page-form-model.test.ts` «available — по данным / по состоянию экрана»; `screen-instance.test.ts` «отключённое доступностью действие — unavailable/disabled» (пересекается с «act по действию: отключённое»).

### 4а — автор (`general-purpose`, Opus, `high`) — `dmg-ui d64beea`

- `bun run check` зелёный с первого раза (проверено orchestrator): 4696 тестов, 22 снимка, 223 файла; тесты не удалялись.
- Ядро: `screen/availability.ts` (+ `.types.ts`), `ActionContext<S>`, `ViewContext`, `ScreenCode<D, S>` с картой `availability` (метод `available` удалён), `ScreenLogic.availability`, `ScreenUnit.present` (порядок `readOnly` → доступность → отсев скрытого; текст `ScreenUnit.READ_ONLY_TEXT`), `RenderContexts.of` с `caller.subject()`; единственное приведение `ScreenCode<D, never>` → `<D, unknown>` — в `ScreenUnit`.
- Набор: `exampleSubject`, `taskRow = ListTasksUcDef.output.item`, класс `TaskSelection` (общий для списка и «Назначенных мне»), `ASSIGNEE` → `ASSIGNER`; V1 на `assignedTasks`; мост `assigneeId` снят.
- Каналы: `chat-ui` — вариант только доступное, заметка с причиной; `web-ui` — `hello.subject`, `subjectToWire`, `reviveSubject` (контекст один раз на соединение, сбой — `PAGE_FAULTS.subject`), `exampleSubjectWire`; `tg-bot/src` не тронут.
- Снимки: изменились три `assignedTasks two` (кнопка «Отметить задачу»; на странице — поле «Идентификатор задачи»); «Выполнить выбранные» нет — без выбора `given` отключает.
- Переписаны (TST-08): `screen-logic` (тип `logicOf`, `params` через `v.parse`), `screen-runtime` (`BadData`), `region-frame` (две задачи — три открытых отключают `create`), `example-web*` (`reviveSubject`), `example-telegram-preview` (`context`).
- **Отступления (приняты orchestrator):** (1) `DEFAULT_CONTEXT` в `example-preview.ts` без субъекта — `CoreImportScanner` запрещает зоне `testing/preview` импорт учебного набора (TST-07); субъект кладут контексты превью проекта (уточнение Р12). (2) `ScreenCode` контравариантен по `S` — подмены кода в наборе типизированы `ExampleUser`. (3) D-UI-98 не ссылается на D-UI-99 — номер ещё не определён; ссылка — в 4б.
- Кандидаты в чистку: те же плюс два сборщика state (`core/testing/task-state.ts` и `exampleTask`) — слить нельзя (цикл импорта).

### 4б — red-тесты (`dmg-test-designer`, Sonnet, `high`)

- До реализации: 4705 pass, 10 fail (нет `PageForm.reason`), 1 error (нет `checks/channel-decision-scanner.ts`); 22 снимка прежние. +23 новых, −4 убранных.
- Тесты: `page-form-model` (`reason` у действия и локального, `offline`/`expecting`), `page-client` (форма `completeSelected` до и после выделения, предел, условие кода экрана), приёмка страницы в `acceptance/channels-availability.test.ts` (сценарий 1 со счётчиком, V1 для B и C, сценарий 4, прямой `call` → `ACCESS_DENIED`, смена роли — новое соединение), `checks/channel-decision-scanner.test.ts` (класс `ChannelDecisionScanner`), характеризация `examples/web` (`enabled: false`) и `tg-bot` (отключённое и скрытое не кнопки, причина на свободный текст).
- Убрано (TST-08, закрывает DEBT-UI-49) из `core/testing/client-domain.test.ts`: `canManage` на три субъекта, `withinOpenLimit`, смена роли, «сервер перепроверяет» — покрыты `availability.test.ts`, `task-card`, `task-list`, приёмкой беседы и страницы, тестами Policy и правил `dmg-core`.
- **Отступление (принято):** DOM-причина в `examples/web` не тестируется — по брифу это Ф7; моя формулировка промпта ошибочно просила обратное. Смена роли — «B получил `admin`, новое соединение», а не «C вместо B».
- Находка: единственное слово Р14 в коде каналов — комментарий `web-ui/src/client/page-client.types.ts:79`; исключение для `revive` не нужно.
- Кандидат в чистку тестов: `client-domain.test.ts` «state с сервера после JSON восстанавливается в Ar» входит в «строка выхода listTasks — state: Ar.readonly её восстанавливает».

### 4б — автор (`general-purpose`, Opus, `high`)

- `bun run check` зелёный с первого раза (проверено orchestrator): 4763 теста, 22 снимка, 224 файла; снимки не менялись.
- Код: `PageForm.reason?` и `PageFormModel.availability(view, paused)` (для локальных `paused` — только `offline`); `checks/channel-decision-scanner.ts` (`ChannelDecisionScanner`, по образцу `DomSinkScanner`); комментарий `page-client.types.ts:77-80` переписан без слова `Policy`; ссылки провода в комментариях → D-UI-99.
- Документы: **D-UI-99**; в D-UI-98 — ссылка на D-UI-99, `PageForm.reason`, сканер; пометки D-UI-79, D-UI-93; строка сканера в `docs/reference/rules.md`; `debt.md` — DEBT-UI-49 удалён, DEBT-UI-44 дополнен; `discussion.md` п. 3 — «решено D-UI-98», п. 2 — «смена роли на странице — новое соединение, D-UI-99» (сверх задачи, принято).
- Отступления: ФР-10 не упоминается в коде и документах пакета (`checks/track-references`), вместо — D-UI-98; исключение для `revive` не нужно.
- Находка: строка «Место» DEBT-UI-44 («`hello.context` без личности») устарела — к правкам по ревью.

### Аудит (`dmg-security-auditor`, Sonnet)

`error` нет; злоупотребления нет: серверный `Caller` строится из токена, пути «субъект из `hello` на сервер» нет; `denyMessage` Policy не уходит; скрытое не в виде; `revive` — отказ закрыт; state в браузере — только выданное UC вызывающему.

- **warning** `web-ui/src/server/page-host.ts:69-70` — бросок `subjectToWire` проекта после `delivery.attach`: соединение остаётся в `delivery` и занимает слот `CONNECTION_LIMIT`; теста нет.
- **warning** `core/src/screen/availability.ts:56` — `ErrorText.summary` для ошибки вида `access` возвращает `payload.denyMessage`: доменное правило с такой ошибкой отдало бы его в `reason`; держится на соглашении.
- **warning** `core/src/runtime/screen-instance.ts:238` — утечки субъекта в `snapshot()` и записи наблюдателя нет по коду, но теста нет.
- **info** `readOnly` + `uc` даёт «отключено: Только чтение» и скрытому по Policy действию — права на данные не раскрывает; записать в D-UI-98.
- **info** `openAssignee` берёт `userId` из субъекта клиента — защита на сервере (UC и Policy `userCard`), для примера допустимо.

### Ревью (`dmg-reviewer`, Opus, `high`)

Ядро, провод, каналы и набор сходятся с брифом и D-UI-98/99; «типы ведут» проверены `tsc` (`policy`/`rule` отвергают `X | undefined`); критерии 1–9 выполнены, кроме `error`.

- **error** `chat-ui/testing/example/example-dialog.arch.ts:13`, `tg-bot/testing/telegram-graph-scene.ts:38` — `ChatExamples.collect` без субъекта: граф и CH-01 считают урезанные виды.
- **warning:** D-UI-93 — текст прототипа устарел; D-UI-94 — висит ссылка на DEBT-UI-50; DEBT-UI-44 — «Место» и формат; `TaskSelection` сравнивает `status` строкой — копия вопроса Ar `isOpen` (D-UI-93); `as any` в `page-messages.test.ts`; вход трека 2 Ф4 не записан в `summary.md`; кандидаты TST-08 не в реестре.
- **info:** приведение `ScreenCode<D, never>` оправдано; субъект дважды в `AvailabilityContext`; тип контекста записан на месте трижды, `HelloMessage.context` — `RenderContext`; `openAssignee` без субъекта — дефект; CODE-04 (4 места); имена и точность четырёх тестов; «Место» DEBT-UI-53; формулировка п. 3 `discussion.md`; гайд `story-screen-notification.md` — Ф8.

**Решения orchestrator:** все `error`, `warning` и `info` аудита и ревью — автору 4б одним заходом, кроме гайда (Ф8) и чистки кандидатов. `Availability.rule` с ошибкой вида `access` → скрыто (это «нет прав»; `denyMessage` не уходит). Субъект в `AvailabilityContext` — оба пути остаются, причина — в D-UI-98. Кандидаты в чистку — T-DEBT-22 в `conductor/debt/tests.md` (в Ф5 перенесены в DEBT-UI-54 пакета: реестр u7-school сверяет пути только своего репо); вход трека 2 Ф4 — в `summary.md`.

### Правки по ревью и аудиту (автор 4б)

Все 15 пунктов; `bun run check` зелёный (orchestrator): 4768 тестов, 22 снимка, тестов не удалено. После п. 1 CH-01 и граф видят полные виды примеров (`taskList/full` — `completeSelected`, `taskCard/open|done` — `complete`, `assign`), нарушений нет. Новое: `HOST_LOGS.subject`, `CallerContext<U>` (`dmg-ui/server`), `HelloContext` (`dmg-ui/web-ui`); `openAssignee` без субъекта — скрыто; `Availability.rule` с ошибкой `access` — скрыто.

**Отступление от Р4:** `Availability.rule` — ошибка вида `access` даёт «скрыто», а не «отключено» (аудит: `ErrorText.summary` такой ошибки — `denyMessage`); записано в D-UI-98.

### Повторное ревью (`dmg-reviewer`, Opus, `high`)

Все 15 пунктов закрыты, `error` нет. **warning** — шапка `web-ui/src/wire/page-messages.types.ts` («ни `uuid` личности») противоречит D-UI-99; **info** — проверка «без субъекта» в `page-messages.test.ts` вхолостую без `kind` — обе автору. Оставлены (orchestrator): `EXAMPLES_CONTEXT` — четвёртая копия контекста превью с субъектом (вынести в `dmg-ui/testing` при случае — Ф7); тесты правил `chat-ui` (`example-limits`, `chat-graph-provider`, `community-manifest`, `entry-point`, `community-capabilities`) собирают примеры без субъекта — логику правил проверяют верно, полный вид проверяет граф примера.
