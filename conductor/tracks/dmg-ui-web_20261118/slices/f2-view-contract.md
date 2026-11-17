# Бриф Ф2: `f2-view-contract` — контракт представления и состояния экземпляра

Трек `dmg-ui-web_20261118`, Фаза 2. Черновик — `dmg-tech-lead` (Opus, 2026-11-18), записал orchestrator. Spec — [spec.md](../spec.md) (ФР-12, ФР-13, часть ФР-22, форма под ФР-20), план — [plan.md](../plan.md).

## Решения orchestrator (2026-11-18)

- **Черновик принят целиком.** Ядро не правится: состояния и контракт представления — в `web-ui`, запись `D-UI-70`. Правило трека «вид экземпляра не расширяется без нужды» выполнено; `chat-ui` и `tg-bot` не затрагиваются.
- **Вопросов Нурболату по фазе нет.** Развилки решены по отсеву [questions.md](../../../architecture/questions.md) §2 и записаны в `summary.md` с путём отката (список — в «Открытых вопросах»).
- **Прежний экран при переходе.** Контракт снимает прежний экземпляр в начале открытия: область в `loading`, действий по старому экрану нет (закрывает дыру — расхождение 3). Что при этом видит человек, решает представление: оно получает последовательность значений и вправе держать прежнюю отрисовку до `ready`, а не стирать её. Текстовое представление пишет «Загрузка…». Для примера в браузере это решает бриф Ф10 — контракт оба варианта допускает.
- **Порядок коммитов:** red-тесты отдельно не коммитятся — один коммит «red + реализация» с зелёным `check` (workflow, шаг 8).
- **Пометки для следующих брифов** (Ф4, Ф6, Ф7, Ф9, Ф10, Ф11) перенесены в план, раздел «Пометки к брифам».

Репо: `~/dev/tools/dmg/dmg-ui`, HEAD `1c6ff84`, дерево чистое. Базовая линия фазы: `bun run check` — **2729** тестов, **20** снимков (core 0 + chat-ui 7 + tg-bot 6 + web-ui 7). Число из плана (2570) — база трека; гейт Ф2 сверяет с 2729.

## Кратко: ядро не правится

Все четыре состояния живут в пакете `web-ui`. Ядро для них нового не даёт, и это не обход, а его контракт:
- первое открытие — канал сам вызывает `ScreenRuntime.open` и знает адрес до появления экземпляра;
- начало перечитывания — сигнал приходит через порт перечитывания, а его реализует сам канал (`WirePorts`);
- конец перечитывания — `ScreenInstance.settled()`, гарантия D-UI-49;
- «устарел по ревизии» — исход `stale`, его получает канал.

Вид экземпляра (`готов | отказ`), `ViewChange` и `ScreenInstance` не меняются, `chat-ui` и `tg-bot` не затрагиваются. Решение записывается как `D-UI-70`, правка ядра — нет.

## Расхождения spec/плана с кодом

1. **«Начало перечитывания ядро не сообщает» (ФР-12) — верно для API экземпляра, но каналу и не нужно.** Сигнал идёт через порт канала: `WirePorts.receive` → `case 'signal'` (`packages/web-ui/src/client/wire-ports.ts:88-90`). Экземпляр ставит перечитывание в очередь синхронно (`packages/core/src/runtime/screen-instance.ts:113-115`, `:200-214`), и `settled()` после сигнала его дожидается. Это решение D-UI-49 (`docs/decisions.md:63`, там же отвергнут «счёт сигналов в канале»), его закрепляет тест `packages/core/src/runtime/screen-refresh.test.ts:205`. Правка ядра для «перечитывается» не нужна.
2. **«Устарел» объединяет два разных состояния с разным сроком жизни.**
   - По ревизии: исход `stale` (`outcome.types.ts:32`, проверка — `action-run.ts:46-47`) приходит, когда экземпляр **уже** на новых данных (`page-client.ts:316-319`). Это отметка последнего действия, а не признак старых данных.
   - «Нет соединения» — состояние вкладки, оно длится до переподключения (Ф4).

   Бриф держит одно поле `stale` с причиной (`'revision' | 'offline'`); `'offline'` выставит Ф4.
3. **Пока грузится новый экран, прежний остаётся в области и принимает действия.** `PageClient.open` сначала ждёт `runtime.open`, потом `regions.place` (`page-client.ts:353-360`), а прежний экземпляр снимается только в `place` (`page-regions.ts:47-59`). Состояние «грузится» снимает прежний экземпляр в начале открытия. Это смена поведения на пути, который тесты не покрывают; закрепляется тестом.
4. **«Из двух открытий в область побеждает последнее» (`page-client.ts:64-66`) — по факту побеждает то, что закончилось последним** (place после await). С «грузится» побеждает последнее начатое; экземпляр опоздавшего открытия закрывается, в область не встаёт.
5. **Контроллер вкладки рисует текст.** `PageClient.page()` (`page-client.ts:239-244`), `PageRegions.render` (`page-regions.ts:126-146`), поле `PageRegionView.text` (`page-client.types.ts:73`). Браузерному клиенту пришлось бы тянуть текстовые представления экранов. Текст уходит из клиента в текстовое представление поверх нового контракта (решение 6).
6. **`PageClientSpec.views` нужен клиенту и после Ф2 — для входящих.** `PageInbox` берёт текст уведомления у текстового представления и им же проверяет данные схемой (`page-inbox.ts:37-49`). Источником входящие станут в Ф4; до этого `views` в спецификации остаётся, и приёмочный тест не меняется.
7. **Граф видит всю зону клиента ради одного типа:** `allowedPaths` графа содержит `PAGE_CLIENT` (`checks/core-import-scanner.ts:150`) только из-за `PageViews` (`graph/page-graph-provider.types.ts:2`). После переноса представлений в `view/` граф видит `view/`, а не `client/`.
8. **Сканер слов `web-ui` не читает:** есть только общий список и `chatUi()` (`checks/channel-word-scanner.ts:47-66`, `:87-90`; `docs/reference/rules.md:134`). Решение 4 брифа Ф1 переносит словарь сюда.
9. **Бросок слушателя никуда не попадает:** `PageClient` не передаёт `faults` в `ScreenRuntime` (`page-client.ts:118-124`).
10. **Номера.** Последнее решение — `D-UI-69`, следующее — **`D-UI-70`** (в репо не встречается). Долг: последний `DEBT-UI-29`; Ф2 новых записей не заводит (вопрос 1 в «Решениях для orchestrator»).

## Границы

Правится только репо `~/dev/tools/dmg/dmg-ui`. Код u7-school не трогается.

- **Создаётся:**
  - `packages/web-ui/src/view/` — новая зона: тип `ViewSource`, `page-view-state.types.ts`, `page-region-presenter.types.ts`, `page-text-presenter.ts` с тестом;
  - `packages/web-ui/src/client/view-cell.ts` и `page-text.ts` с тестами;
  - `checks/channel-word-scanner.web-ui.test.ts`.
- **Переезжает (`git mv`, имена прежние):** `src/client/{page-views.ts, page-views.types.ts, page-views.test.ts, page-renderer.ts}` → `src/view/`.
- **Правится:**
  - `src/client/{page-client.ts, page-client.types.ts, page-client.const.ts, page-regions.ts, page-inbox.ts, wire-ports.ts}`, `src/graph/page-graph-provider.types.ts` (импорт), `src/index.ts`;
  - тесты `src/client/{page-client,wire-ports}.test.ts`, `src/page-refusals.test.ts`, `testing/page-story.test.ts`;
  - `checks/{core-import-scanner.ts, core-import-scanner.web-ui.test.ts, browser-globals.test.ts, channel-word-scanner.ts, package-manifest.web-ui.test.ts}`;
  - документы (раздел «Документы»).
- **Не трогается:** `packages/core/**` (код и тесты), `packages/chat-ui/**`, `packages/tg-bot/**`, `examples/tg-bot/**`, `acceptance/channels-story.test.ts`, сервер и провод `web-ui` (`src/server/**`, `src/wire/**`), граф (кроме одного импорта), привязка примера `testing/example/**` и её снимки.
- **Вне Ф2:**
  - **Ф4:** «нет соединения» (`stale: 'offline'`); входящие как источник и уход `views` из `PageClientSpec`.
  - **Ф7:** модальная область; раскладка представлений по экранам для DOM (по `id` экрана) — Ф7 или Ф10.
  - **Ф9:** наложение ожидаемого итога (производный источник).
  - **Ф6/Ф10:** рёбра `presents` от DOM-представлений (сейчас — от текстовых `PageViews`).
  - **Ф11:** запись о серверном рендере. Ф2 закладывает только форму.

## Решения брифа

Что принято и как переиграть.

1. **Состояния — в пакете `web-ui`, ядро не правится (вариант A, рекомендован).**
   - **A.** Состояние области строит `PageRegions`:
     - «грузится» — от начала `open` до экземпляра;
     - «перечитывается» — от сигнала порта до `settled()`;
     - «готов» и «отказ» — из `InstanceView.status`;
     - «устарел» — по исходу `stale`.

     Цена: признак «перечитывается» держится до конца очереди экземпляра, то есть и до конца идущего действия. Это небольшое завышение, допустимое для показа. Переиграть на B — дёшево: одна точка в `PageRegions`.
   - **B (отвергнут сейчас).** Ядро само сообщает о начале перечитывания отдельной подпиской `ScreenInstance.onRefresh(listener)` — аддитивно, мессенджеры не ломаются. Новый API ядра ради одного потребителя, а точность не выше D-UI-49. Триггер пересмотра: второй канал, которому нужен признак, или ложные «перечитывается» на примере.
   - **B′ (отвергнут).** Новая причина `ViewChange.cause: 'refreshing'`. `onChange` значит «вид изменился», а тут вид прежний. Ломаются тесты ядра, которые ждут первого изменения как перечитывания: `screen-refresh.test.ts:35-41` (`nextChange`), `json-boundary.test.ts:43-45`. `chat-ui` фильтрует по причине (`conversation-screens.ts:324-326`) и устоял бы, но смысл подписки размывается.
   - **C (отвергнут).** `InstanceView.status` получает `'loading' | 'stale'`. Для первого открытия невозможно: до загрузки экземпляра нет (`screen-instance.ts:83-118`). `chat-ui` считает «не отказ» готовым видом (`screen-composer.ts:49`) — нарушение правила трека.
2. **Источник вида — `ViewSource<T>`:** `get(): T` и `subscribe(listener: (value: T) => void): () => void`.
   - `subscribe` вызывает слушателя сразу текущим значением, затем на каждое изменение. Отписка идемпотентна; отписка во время оповещения безопасна.
   - Значение неизменяемо: каждое изменение — новый объект, тот же объект — без оповещения.
   - **Почему так** (форма от цели):
     - вызов «сразу» — контракт хранилища реактивных фреймворков: привязка `web-svelte` берёт источник как есть;
     - `get()` со стабильной ссылкой — для внешних хранилищ других фреймворков, серверного рендера и тестов;
     - неизменяемость — для производного источника наложения (Ф9) и для передачи состояния с сервера в браузер (ФР-20).
   - Реализация — класс `ViewCell<T>` (`client/`): `get`, `subscribe`, `set`. Бросок слушателя изолирован (`onFault`), остальные слушатели получают значение — как `onChange` ядра (`screen-instance.ts:271-281`).
   - Переиграть «вызов сразу»: правка `ViewCell.subscribe` и тестов контракта.
3. **Состояние области — `PageViewState`: плоский тип, одно значение на область, не на экземпляр.**

   ```
   PageViewStatus = 'empty' | 'loading' | 'ready' | 'refused'
   PageStaleReason = 'revision' | 'offline'      // 'offline' выставит переподключение
   PageViewState = {
     status: PageViewStatus;
     address?: AddressJson;        // нет только у empty; у loading — открываемый адрес
     view?: InstanceView;          // есть ровно у ready и refused, view.status === status
     refreshing: boolean;          // перечитывание по сигналу идёт; вид — прежний
     stale?: PageStaleReason;
     note?: string; issues: readonly FieldIssue[]; confirm?: PageConfirm;
   }
   ```

   - Отображение на spec:
     - «грузится» — `status: 'loading'` (первое открытие, «Повторить», восстановление) или `refreshing: true` (перечитывание: прежние данные видны);
     - «готов» и «отказ» — `ready` и `refused`;
     - «устарел» — `stale`.
   - Флаги, а не статусы, потому что «перечитывается» и «устарел» наступают поверх готового вида.
   - Плоский, а не размеченный союз, потому что 50 обращений тестов `region(…).view?.…` остаются без сужения типа. Инварианты закрепляет тест.
   - Значение — только данные JSON, без функций и классов. Это закладка под серверный рендер (ФР-20): сервер может отдать состояние, браузер — продолжить с него.
   - `PageClient.region(name)` возвращает `source(name).get()`; тип `PageRegionView` уходит.
   - Переиграть на размеченный союз — средне (тесты областей).
4. **Контракт представления — `PageRegionPresenter<Target>`:** `show(source: ViewSource<PageViewState>, target: Target): () => void`.
   - Цель показа — параметр типа; пакет её устройства не знает, типов DOM в пакете нет.
   - Представление получает только источник и цель — ни клиента, ни провода, ни истории, ни сервера. Это держит зона `view/` (раздел «Зоны»).
   - Монтирует приложение: `presenter.show(client.source('main'), target)`. У клиента нет реестра представлений экранов.
   - Раскладку по экранам внутри области (смена `address.screen` → другое представление) делает само представление области. Для DOM-примера помощник раскладки — Ф7 или Ф10, не Ф2.
   - Серверному рендеру форма даёт:
     - синхронный `get()` — первый показ без подписки;
     - JSON-состояние;
     - цель-строку — так устроено и текстовое представление.

     Сам рендер — Ф11.
   - Переиграть уровень (источник на экземпляр вместо области) — средне: `PageRegions` и тесты источника.
5. **Конец перечитывания — `settled()`, начало — отвод порта.**
   - `WirePorts` хранит адрес каждой подписки; на `signal` сначала вызывает слушателя подписки (ядро ставит перечитывание в очередь), затем отвод `onSignal(address)`. Порядок обязателен: иначе `settled()` не увидит перечитывания (D-UI-49).
   - `PageRegions.signalled(address)` у каждой области:
     - условие — экземпляр `ready` и `JSON.stringify(view.address)` совпадает с адресом;
     - тогда `refreshing: true` и новый жетон;
     - `instance.settled()` → если жетон и экземпляр те же, `refreshing: false`.
   - Склеенные сигналы дают один период «перечитывается». Перечитывание в отказ даёт `refused` и `refreshing: false`.
   - Сигнал, буферизованный во время загрузки (`signal-inbox.ts`), признака не даёт: область и так в `loading`.
   - Переиграть — решение 1, вариант B.
6. **Текст уходит из клиента в текстовое представление поверх контракта.** Это ответ на ФР-18: «общая модель вида» для двух наборов представлений — `PageViewState`. Текст и DOM — два представления над ней, долга нет.
   - `PageTextPresenter` (`view/`, внутренний) реализует `PageRegionPresenter<PageTextTarget>`, где `PageTextTarget = { write(text: string): void }`. Композиция — из `PageRegions.render` без изменений: заметка, вид через `PageRenderer.screen`, замечания `! поле: текст`, подтверждение `[Подтвердить]`. Новое:
     - `loading` — строка `PAGE_TEXTS.loading` («Загрузка…») вместо вида;
     - `refreshing` — строка `PAGE_TEXTS.refreshing` («Обновляется…») перед видом;
     - `empty` — только заметка.
   - `PageText` (`client/`, экспорт `dmg-ui/web-ui`) — текстовая страница для тестов, она же подставная цель показа:
     - `new PageText(client, views)` монтирует `PageTextPresenter` на `main` и `side`;
     - `region(name): string`, `page(): string` — та же склейка, что у прежнего `PageClient.page()`: области через `\n\n---\n\n`, затем «Входящие» из `client.inbox`;
     - `close()`.
   - `PageClient.page()` удаляется, `PageInbox.text` переходит в `PageText`.
   - `PageRenderer` не меняется — это порт `ExampleRenderer` превью (`page-renderer.ts:18-23`). **7 снимков не меняются.**
   - Переиграть «текст в клиенте» — дёшево: вернуть `page()` делегатом в `PageText`.
7. **Переходные отметки.** Исход `stale` → отметки `{ note: PAGE_NOTES.stale, stale: 'revision' }`. Текст «Данные обновились» прежний, тест `page-client.test.ts:461-476` не меняется. Отметки, как и сейчас, заменяет следующий исход или открытие (`page-regions.ts:69-73`). Перечитывание отметок не трогает.
8. **Открытие в область.** `regions.opening(region, address, marks)` синхронно до первого `await`:
   - прежний экземпляр закрыт;
   - выдан жетон;
   - состояние `loading` с отметками: заметка выхода видна, пока грузится вход `start`.

   `regions.place(region, жетон, instance)` — жетон не текущий → `instance.close()`, область не тронута. `resume`: область снимка с декодируемым адресом — `loading` до ответа `restore`.
9. **Броски слушателей.** `PageClientSpec.faults?: (fault: UiFault) => void` — тот же тип, что у ядра (`ui-observer.types.ts`). Передаётся в `ScreenRuntime` и в ячейки областей; бросок слушателя ячейки → `{ node: <id экрана области или PAGE_CHANNEL>, trace: traces.next(), error }`. Бросок самой точки диагностики гасится, как в `instance-records.ts:64-70`.
10. **Зона `view/` и перенос представлений.** `PagePresenter`, `PageNotePresenter`, `PageViews`, `PageRenderer` — представления, поэтому переезжают в `src/view/` (`git mv`, имена прежние; образец — `chat-ui/src/view/`). Тип `PageConfirm` переходит в `view/page-view-state.types.ts` (экспорт прежний), `PendingConfirm` остаётся в клиенте. Альтернатива — зона по суффиксу файлов (`ImportZone.suffixes`) — отвергнута: путаница с `*.view.ts` примера. Переиграть: обратный `git mv` и снятие зоны.
11. **Слова сканера для `web-ui` — нужны:** `ChannelWordScanner.webUi()`.
    - Скан — весь `packages/web-ui` (src, testing, тесты), как у `chat-ui`.
    - Латинские точные: `svelte`, `sveltekit`, `react`, `preact`, `vue`, `nuxt`, `solidjs`, `angular`, `lit`, `jsx`, `htmx`, `alpine`, `jquery`, `qwik`.
    - Мессенджеры: `telegram`, `tg`, `whatsapp`, `slack`, `discord`, `viber`; русские основы — `телеграм`, `ватсап`, `вотсап`, `слак`. Пакет страниц мессенджеров не знает.
    - Русских основ фреймворков нет: «реакт» поймало бы «реактивность» — слово контракта.
    - Общие слова канала (`page`, `url`, «страница», `window`) разрешены.
    - *Почему:* контракт подписки нейтрален к фреймворку, привязка — отдельный пакет. Реальный `packages/web-ui` уже чист (проверено grep).
    - Переиграть: убрать слово из списка.
12. **Состав `dmg-ui/web-ui`.**
    - Рантайм-имён 13: прежние 12 + `PageText`. `ViewCell` и `PageTextPresenter` внутренние: потребителю нужен только тип `ViewSource`, ячейку создаёт клиент. Нужна будет подставная ячейка вне пакета — экспорт одной строкой.
    - Новые типы: `ViewSource`, `PageViewState`, `PageViewStatus`, `PageStaleReason`, `PageRegionPresenter`, `PageTextTarget`.
    - Тип `PageRegionView` удаляется.
    - `dmg-ui/web-ui/testing` не меняется.
13. **Новых записей долга нет.** Входящие на тексте и `views` в спецификации клиента гасит Ф4 этого трека. `presents` от DOM-представлений — Ф6/Ф10. Orchestrator вносит пометки в бриф или план этих фаз.

## Шаги

Слова трека («бриф», «Ф2», «фаза N», «ФР-N», `conductor/`, `u7-school`) в код, тесты, комментарии и документы пакета не писать: их ловит `checks/track-references.test.ts:96-122`. Каждое упомянутое `D-UI-N` должно быть в `docs/decisions.md` (`rule-catalog.test.ts:222`).

### dmg-test-designer (red-тесты отдельным шагом, прод-код не трогать)

1. **`src/client/view-cell.test.ts`** (новый):
   - `get` — начальное;
   - `subscribe` вызывает сразу текущим;
   - `set` нового объекта оповещает, того же — нет;
   - отписка идемпотентна; после неё оповещений нет;
   - отписка внутри оповещения не рвёт других;
   - бросок слушателя — в `onFault`, второй слушатель значение получил.
2. **`src/client/page-client.test.ts`** — новые `describe` «состояния области» на `StubEnd` (журнал состояний — через `client.source(region).subscribe`):
   - первое открытие: `route('/')` синхронно → `status: 'loading'`, `address` — `LIST`, `view` нет; журнал `empty → loading → ready`; у `ready` есть `view`, `refreshing: false`, нет `stale`;
   - загрузка в отказ: журнал `loading → refused`, `view.status === 'refused'`;
   - «Повторить»: снова `loading`, затем `ready`;
   - выход в `main`: в `loading` входа `start` уже есть заметка выхода;
   - пока грузится новый экран, прежнего экземпляра в области нет: `submit` по области даёт `unavailable/closed`; прежняя подписка снята (`unwatch`) до ответа загрузки;
   - два открытия в одну область без ожидания: в области второй адрес; экземпляр первого закрыт (его `unwatch` отправлен), в область не встал;
   - перечитывание:
     - сразу после `emit(signal)` — `refreshing: true`, ревизия 1;
     - после `flush` — `refreshing: false`, ревизия 2;
     - в журнале было `refreshing: true`;
   - два сигнала подряд — один период `refreshing`, итог `false`, ревизия растёт;
   - перечитывание в отказ: `refused`, `refreshing: false`;
   - сигнал по подписке другой области или адреса не трогает `refreshing` чужой;
   - устаревшее действие: `stale: 'revision'` и заметка «Данные обновились»; следующее действие (`stayed`/`rejected`) снимает `stale`;
   - `resume`: области снимка проходят `loading`;
   - инварианты на каждом значении журнала: `view` есть ⇔ `status ∈ {ready, refused}` и `view.status === status`; `address` нет ⇔ `empty`; каждое значение — новый объект;
   - бросок подписчика источника не рвёт `submit`: исход вернулся, `faults` получил `UiFault` с `error`;
   - `source(name)` — один и тот же объект на всё время жизни вкладки.

   Прежние `client.page()` (`:202, :218-219, :232, :256`) → `text.page()` у `PageText` (в `tab()` создать `new PageText(client, examplePageViews)`); `region('main').text` (`:412-413`) → `text.region('main')`. Сценарии не меняются.
3. **`src/view/page-text-presenter.test.ts`** (новый; источник — `ViewCell` из `../client/view-cell`, в тесте зона не действует; цель — запись `write`):
   - `show` пишет сразу;
   - `loading` — «Загрузка…» и заметка;
   - `refreshing` — «Обновляется…» и вид;
   - `refused` — текст отказа и «[Повторить]»;
   - `empty` с заметкой — только заметка;
   - замечания и подтверждение — в прежнем формате;
   - после отписки записей нет;
   - текст `ready` равен склейке «заметка + `PageRenderer.screen(view)` + замечания + подтверждение».
4. **`src/client/page-text.test.ts`** (новый, 2–3 теста): `page()` — области через `---` и «Входящие» по `client.inbox`; `close()` — смена области больше не меняет текст.
5. **`src/client/wire-ports.test.ts`**:
   - сигнал по подписке — сначала слушатель, затем отвод с адресом этой подписки (порядок фиксируется журналом);
   - снятая подписка и `watch-refused` — ни слушателя, ни отвода;
   - без отвода сигнал работает, как раньше.
6. **`git mv src/client/page-views.test.ts src/view/page-views.test.ts`** — 10 тестов без изменений, кроме импортов (red: модуля в `view/` ещё нет).
7. **`testing/page-story.test.ts`** (`:166-167, :172, :195`) и **`src/page-refusals.test.ts:132`**: `client.page()` → `PageText` из `dmg-ui/web-ui` (в тестах `src/` — относительный путь). Сценарии те же.
8. **`checks/core-import-scanner.web-ui.test.ts`**:
   - новый `describe` зоны `web-ui/src/view/`:
     - разрешены `dmg-ui`, `valibot`, `./page-views`, `./view-source.types`;
     - нарушения — `../client/page-client`, `../client/view-cell`, `../wire/page-messages`, `../server/page-host`, `../graph/page-kinds`, `../page-channel.const`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-core/graph`, `dmg-core/app`, `node:fs`, `bun:test` (не в `.test.ts`), `dmg-ui/chat-ui`, `dmg-ui/tg-bot`, `dmg-ui/web-ui`;
   - граф: позитив `:150-159` — `../view/page-views` вместо `../client/page-views`; новое нарушение — `../client/page-client` в графе;
   - клиент: разрешён `../view/page-renderer`;
   - сервер и провод: `../view/…` — нарушение;
   - корень: импорт `./view/page-views` разрешён.

   Красные до зоны, потому что `view/` сейчас попадает в зону корня с `allowedPaths: [PAGE]` (`core-import-scanner.ts:152-171`), где любой относительный импорт внутри `src` разрешён.
9. **`checks/browser-globals.test.ts`**: `document.createElement('div')` и `new WebSocket(u)` в `packages/web-ui/src/view/x.ts` — нарушение. Зелёные сразу (сканер разрешает только `client/`) — фиксируют, что DOM в представлениях пакета только через цель. Пометить в отчёте как «страж», не red.
10. **`checks/channel-word-scanner.web-ui.test.ts`** (новый, образец `channel-word-scanner.chat-ui.test.ts`):
    - каждое слово решения 11 даёт нарушение с файлом и строкой;
    - регистр не важен;
    - `useReactLike` → `react` по camelCase находится;
    - разрешены `page`, `url`, `страница`, `window`, `реактивность`, `reactive`, `store`, `solid`;
    - реальный `packages/web-ui` — ноль нарушений.
11. **`checks/package-manifest.web-ui.test.ts`**: список `WEB_UI` (`:8-21`) + `PageText` (13 имён); в «не экспортируются» (`:37-45`) + `ViewCell`, `PageTextPresenter`.

Итог red: ≈ 60 новых тестов. Красные по существу: нет модулей `view-cell`, `page-text`, `page-text-presenter`, `view/page-views`, метода `source`, зоны `view/`, `webUi()`.

### Автор (`general-purpose`; выжимка правил — в промпте)

Порядок: перенос → типы → ячейка → области → провод → клиент → текст → вход → проверки → документы.

1. `git mv` по таблице «Было → станет»; поправить импорты `page-inbox.ts`, `page-client.types.ts`, `page-client.ts`, `graph/page-graph-provider.types.ts`, `index.ts`. `PAGE_NOTES.confirm` → `PAGE_TEXTS.confirm` (`view/page-renderer.ts`); `PAGE_NOTES.inbox` остаётся в клиенте (им пользуется `PageText`).
2. `view/view-source.types.ts` — `ViewSource<T>`; `view/page-view-state.types.ts` — `PageViewStatus`, `PageStaleReason`, `PageViewState`, `PageConfirm`; `view/page-region-presenter.types.ts` — `PageRegionPresenter<Target>`, `PageTextTarget`. Типы — в `*.types.ts` (CODE-01), без условных и отображённых типов.
3. `client/view-cell.ts` — `ViewCell<T> implements ViewSource<T>`: `constructor(initial: T, onFault?: (error: unknown) => void)`, `get`, `subscribe`, `set`.
4. `client/page-regions.ts` — переписать на ячейки (решения 3, 5, 7, 8):
   - слот держит `ViewCell<PageViewState>`, экземпляр, отписку `onChange`, отметки, жетоны открытия и перечитывания;
   - методы: `opening`, `place(region, ticket, instance)`, `clear`, `mark`, `signalled(address)`, `state`, `source`, `instance`, `pending`, `target`, `snapshot`;
   - текста и `PageRenderer` нет;
   - `RegionMarks` + `stale?: PageStaleReason`;
   - `RegionSlot` — по новой форме;
   - каждое изменение — новое значение через `cell.set`.
5. `client/wire-ports.ts` — второй аргумент `onSignal?: (address: AddressJson) => void`; карта подписок хранит `{ listener, address }`; на `signal` — слушатель, затем `onSignal` (решение 5, порядок — комментарием с D-UI-49).
6. `client/page-client.ts`:
   - `source(name)`, `region(name): PageViewState`; `page()` удалить;
   - `open` — `opening` до `await runtime.open`, затем `place` с жетоном;
   - `resume` — `loading` для областей снимка;
   - исход `stale` — отметки с `stale: 'revision'`;
   - `faults` — в `ScreenRuntime` и ячейки;
   - отвод `WirePorts` → `regions.signalled`;
   - обновить JSDoc класса: допущение «из двух открытий…» — на «последнее начатое».

   `page-client.types.ts`: `PageClientSpec.faults?`; `PageRegionView` удалить. `page-inbox.ts`: метод `text` убрать.
7. `view/page-text-presenter.ts` — `PageTextPresenter` (решение 6; `constructor(views: PageViews)`, внутри `PageRenderer`); `client/page-text.ts` — `PageText`. Новые тексты — в `PAGE_TEXTS`: `loading: 'Загрузка…'`, `refreshing: 'Обновляется…'`, `confirm: 'Подтвердить'`.
8. `src/index.ts`: экспорты решения 12; шапка-комментарий (`:1-4`) — представления в `view/`, внутренние (`PageRegions`, `PageForms`, `ViewCell`, `PageTextPresenter`, …) наружу не выходят.
9. `checks/core-import-scanner.ts`:
   - константа `PAGE_VIEW = \`${PAGE}/view\``;
   - зона `view/`: `allowed: ['valibot', 'dmg-core', 'dmg-ui']`, `allowedPaths: [PAGE_VIEW]`;
   - клиент: `allowedPaths` + `PAGE_VIEW`;
   - граф: `PAGE_CLIENT` → `PAGE_VIEW`;
   - корень: `excludeDirs` + `${PAGE_VIEW}/`;
   - JSDoc зон (`:44-60`).
10. `checks/channel-word-scanner.ts` — `WEB_UI: ChannelWords` и `static webUi()` по образцу `chatUi()`; JSDoc класса (`:11`).
11. Документы — раздел «Документы». `bun run format`, `bun run check` — всё, не только `web-ui`.

## Было → станет

Условное: `W = packages/web-ui/src`.

### Файлы

| Было | Станет | Что |
|---|---|---|
| `W/client/page-views.ts`, `page-views.types.ts` | `W/view/…` (`git mv`) | без изменений, кроме импортов |
| `W/client/page-views.test.ts` | `W/view/page-views.test.ts` (`git mv`) | 10 тестов, без изменений |
| `W/client/page-renderer.ts` | `W/view/page-renderer.ts` (`git mv`) | `PAGE_TEXTS` + `loading`, `refreshing`, `confirm`; `screen()` и `notification()` не меняются |
| — | `W/view/view-source.types.ts` | `ViewSource<T>` |
| — | `W/view/page-view-state.types.ts` | `PageViewStatus`, `PageStaleReason`, `PageViewState`, `PageConfirm` (из `client/page-client.types.ts:48-52`) |
| — | `W/view/page-region-presenter.types.ts` | `PageRegionPresenter<Target>`, `PageTextTarget` |
| — | `W/view/page-text-presenter.ts` + тест | текст области поверх источника |
| — | `W/client/view-cell.ts` + тест | `ViewCell<T>` |
| — | `W/client/page-text.ts` + тест | `PageText`: текстовая страница, подставная цель |
| `W/client/page-regions.ts` | тот же файл | ячейки и состояния вместо текста |
| `W/client/page-client.ts` | тот же файл | `source`, `region → PageViewState`, без `page()`, `opening`, `faults` |
| `W/client/page-client.types.ts` | тот же файл | − `PageRegionView`, − `PageConfirm` (переехал); `RegionMarks.stale?`; `RegionSlot` по новой форме; `PageClientSpec.faults?` |
| `W/client/page-inbox.ts` | тот же файл | − `text()` |
| `W/client/wire-ports.ts` | тот же файл | отвод сигнала с адресом |
| `W/graph/page-graph-provider.types.ts:2` | импорт из `../view/page-views` | — |

### Типы и классы

| Было | Станет |
|---|---|
| `PageRegionView { view?, note?, issues, confirm?, text }` (`page-client.types.ts:68-75`) | `PageViewState { status, address?, view?, refreshing, stale?, note?, issues, confirm? }` |
| `PageClient.region(name): PageRegionView` | `PageClient.region(name): PageViewState` (= `source(name).get()`) |
| — | `PageClient.source(name): ViewSource<PageViewState>` |
| `PageClient.page(): string` | `PageText.page(): string` |
| `PageRegions` рисует текст по `onChange` | `PageRegions` пишет состояние в `ViewCell`; текст рисует `PageTextPresenter` по подписке |
| `PAGE_NOTES.confirm` | `PAGE_TEXTS.confirm` |
| `InstanceView`, `ViewChange`, `ScreenInstance`, `ScreenRuntime` ядра | **без изменений** |

## Зоны

- **`W/view/` (новая):** `valibot`, `dmg-core`, `dmg-ui`; относительные — только внутри `view/`. Не видит `client/` (а с ним `WirePorts`, `PageClient`, будущую историю — она ляжет в клиент), `wire/`, `server/`, `graph/`, `page-channel.const`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-core/app`, `dmg-core/graph`. Глобалы браузера и среды запрещены (`BrowserGlobalScanner`, без правки: разрешён только `client/`). Так и проверяется «представление не видит провод, историю и сервер».
- **`W/client/`:** + `view/`.
- **`W/graph/`:** `client/` → `view/` (сужение, расхождение 7).
- **`W/server/`, `W/wire/`:** без изменений (`view/` не видят).
- **Корень `W/*.ts`:** `excludeDirs` + `view/`.
- **Слова:** `ChannelWordScanner.webUi()` на весь `packages/web-ui`.
- **Направления пакетов:** без изменений (`web-ui → core`).

## Сохраняемое поведение

- **Приёмочный `acceptance/channels-story.test.ts` зелёный без правок:** `PageClientSpec` без обязательных новых полей, `views` остаётся, `route`/`submit` прежние (`:188-200`).
- **`chat-ui`, `tg-bot`, `examples/tg-bot`, `packages/core` — без правок.** Дифф по ним пуст, их тесты — прежнее число.
- **Снимки:** 20, из них 7 — `packages/web-ui/testing/example/__snapshots__/example-preview.test.ts.snap`. `PageRenderer.screen` не меняется; без `obsolete`.
- **Поведение исходов и тексты** заметок, форм, отказов, подтверждения, входящих — прежние (`page-client.ts:281-326`). Склейка `PageText.page()` побайтно равна прежнему `PageClient.page()` для готовых областей.
- **Сквозная сторис страницы** (`testing/page-story.test.ts`) — те же шаги и ожидания, меняется только источник текста.
- **Смена поведения (расхождения 3, 4):** прежний экземпляр снимается в начале открытия; из двух открытий побеждает последнее начатое. Только в путях без тестов; новые тесты — шаг 2.
- **Тесты, закрепляющие состав (упадут, правятся в этой фазе, все в этом репо):**
  - `checks/package-manifest.web-ui.test.ts:8-21, :37-45` — точный список имён входа и «не экспортируются»;
  - `checks/core-import-scanner.web-ui.test.ts:150-159` — позитив графа с `../client/page-views`;
  - `src/client/page-client.test.ts` — `page()` и `.text`;
  - `testing/page-story.test.ts`, `src/page-refusals.test.ts:132`;
  - `checks/docs-links.test.ts` — ссылки на переехавшие файлы. В документах прямых ссылок на `client/page-views|page-renderer` нет (grep), но проверить после правок гайда;
  - `checks/track-references.test.ts`, `checks/rule-catalog.test.ts:222` (`D-UI-70` должен быть в `decisions.md` до первого упоминания в коде).
- **Не упадут, проверено:** `channel-word-scanner{,.chat-ui}.test.ts` (другие каталоги), `network-globals.test.ts`, `package-directions.test.ts`, тесты ядра (ядро не меняется), `browser-globals.test.ts` на реальном репо (в `view/` глобалов нет).
- **Лишние тесты (TST-08):** новых кандидатов нет.
  - `page-views.test.ts` переезжает, не копируется.
  - Тесты `PageTextPresenter` проверяют композицию, которую раньше проверяли только через `PageClient.page()` и `region().text`: эти проверки в `page-client.test.ts` остаются сценарными (`toContain`), дублем не становятся.
  - Тест превью не трогается.

## Внешние зависимости

- **Ядро — только публичные входы:** `dmg-ui` (`InstanceView`, `ScreenInstance.settled/onChange`, `RefreshPort`, `AddressJson`, `FieldIssue`, `UiFault`), `dmg-ui/testing`, `dmg-ui/testing/fixtures`. Опора — D-UI-49 (`settled()` после сигнала), D-UI-19 (`stale`), D-UI-17 (показ решает канал).
- Платформа `dmg-core ^0.6.2` и `valibot` — без изменений; устанавливаемых зависимостей не прибавляется; библиотеки DOM для тестов нет; `lib` в `tsconfig.json` без `DOM` (`checks/tsconfig.test.ts`).

## Открытые вопросы

**Нурболату вопросов нет.** Развилки фазы решены по отсеву `questions.md` §2: у каждой один вариант с явным перевесом, откат дешёвый (до `school` на контракте нет кода проекта, D-UI-5). Видимое пользователю — старые данные с пометкой «Обновляется…» при перечитывании, прежний экран снимается при переходе — обычное поведение web-приложений.

**Для orchestrator — в `summary.md`, «решено без вопроса»:**
1. Ядро не правится, состояния — в `web-ui` (решение 1, A). Переиграть на B (`ScreenInstance.onRefresh`) — дёшево, триггер в D-UI-70.
2. `subscribe` зовёт слушателя сразу (контракт хранилища фреймворков). Переиграть — дёшево.
3. Источник — на область, плоское состояние. Переиграть — средне.
4. Текст ушёл из `PageClient` в `PageText`. Переиграть — дёшево.
5. Словарь `webUi()` — фреймворки и мессенджеры. Переиграть — дёшево.
6. Новых `DEBT-UI` нет; пометки для брифов Ф4 (входящие как источник, `stale: 'offline'`, уход `views` из спецификации клиента), Ф6/Ф10 (`presents` от DOM-представлений), Ф7/Ф10 (раскладка по экранам для DOM), Ф9 (наложение — производный `ViewSource`), Ф11 (серверный рендер: что заложено — синхронный `get`, JSON-состояние, цель-строка).

## Правила

- **Пакет:**
  - `D-UI-5` — контракт не заморожен, API учебного канала меняется записью;
  - `D-UI-17`, `D-UI-19`, `D-UI-49` — опора;
  - `D-UI-69` — уточняется: пятая зона `view/`;
  - новый `D-UI-70`;
  - правила графа `PG-01/PG-02` не затрагиваются;
  - префиксы `UI/CH/TG` — нет.
- **Платформа:**
  - CODE-01 (имена файлов `*.types.ts`, `*.const.ts`);
  - CODE-02;
  - CODE-04 (комментарии: порядок «слушатель, затем отвод» — с причиной и D-UI-49; JSDoc ≤ 6 строк, длиннее — `@see` на тест);
  - ERR-06 (неизвестный статус в `switch` — бросок);
  - TST-04 (без таймеров: `flush`, `settled`);
  - TST-06 (`check` зелёный);
  - TST-07 (зоны);
  - TST-08 (перенос, не копия);
  - TST-09 (сквозная сторис страницы остаётся одна);
  - ARC-09 (нет `process`/`Bun` — плагин и `BrowserGlobalScanner`).

## Документы

Всё — в этом репо. Проверяют `docs-links`, `track-references`, `rule-catalog`.

| Документ | Что |
|---|---|
| `docs/decisions.md`, раздел «Пакет web-ui» | **D-UI-70. Состояния области и контракт представления страничного канала — в `web-ui`; вид экземпляра ядра не расширяется.** Состав записи: `PageViewState` (статусы `empty/loading/ready/refused`, признаки `refreshing`, `stale` с причинами `revision`/`offline`, отметки); как канал узнаёт каждое состояние (открытие — до экземпляра; начало перечитывания — свой порт, конец — `settled()` по D-UI-49; `stale` — исход); `ViewSource` (`get`, `subscribe` со сразу-вызовом, неизменяемые значения) и `PageRegionPresenter<Target>` (`show → отписка`); зона `view/`; текст — `PageTextPresenter`/`PageText`, `PageClient.page()` убран; последнее начатое открытие побеждает; форма под фреймворк, наложение и серверный рендер (без реализации). *Почему:* первое открытие ядру не видно в принципе, остальное канал получает через свой порт и исход. *Отвергнуто:* `ScreenInstance.onRefresh` (новый API ради одного потребителя; триггер пересмотра — второй канал), `ViewChange.cause: 'refreshing'` (размывает «вид изменился»), новые статусы `InstanceView` (нет экземпляра до загрузки; `chat-ui` считает «не отказ» готовым). *Переиграть:* по пунктам «Решений брифа». Хвост у D-UI-69: «*Уточнено D-UI-70: зона представлений `view/`.*» |
| `docs/guides/channel-package.md` | §4 `:73` — абзац страничного канала: состояния области и `stale: 'revision'`, прежний экран снимается в начале открытия, побеждает последнее начатое; §5 `:79` — вместо «страничный канал строит разметку сам»: источник вида и цель показа (`ViewSource`, `PageRegionPresenter`), текстовое представление как образец, зона `view/`; §11 `:233-234` — текст страницы в тестах через `PageText` (подставная цель), состояния — по журналу `source().subscribe`. Ссылки — на `packages/web-ui/src/view/…` |
| `docs/reference/rules.md` | «Проверки репо»: строка `CoreImportScanner` (`:133`) — зона `web-ui/src/view/` (только `valibot`, `dmg-core`, `dmg-ui`, относительные внутри `view/`), клиент видит `view/`, граф — `view/` вместо клиента; строка `ChannelWordScanner` (`:134`) — третий список `packages/web-ui`: названия фреймворков и мессенджеров, «реактивность» разрешена |
| `README.md:53` | описание `dmg-ui/web-ui`: плюс «контракт представления (`ViewSource`, `PageViewState`, `PageRegionPresenter`), текстовая страница `PageText`» |
| `debt.md` | без изменений: новых записей нет; «Место» DEBT-UI-10 (`client/page-inbox.ts`) прежнее |
| `llms.txt` | не затронуто, потому что состав и число входов не меняются, страничные имена там не перечислены |
| `docs/guides/story-screen-notification.md:77` | не затронуто, потому что `ViewChange` и `onChange` ядра не меняются |
| `docs/guides/messenger-package.md`, `telegram.md` | не затронуто, потому что страничных путей нет |

## Критерии приёмки

- `bun run check` зелёный; тестов ≥ 2729 + прирост red (≈ 60), снимков 20 (7 — в `web-ui/testing/example/__snapshots__/`, без `obsolete`).
- `git diff --stat 1c6ff84 -- packages/core packages/chat-ui packages/tg-bot examples acceptance` — пусто.
- Тесты состояний на подставной цели зелёные: первое открытие (`empty → loading → ready`), загрузка в отказ, «Повторить», перечитывание (`refreshing` true → false, ревизия +1), склеенные сигналы, перечитывание в отказ, `stale: 'revision'` и его снятие, два открытия в одну область, `resume`, инварианты состояния, бросок подписчика → `faults`.
- Подписка и отписка: `ViewCell` (сразу-вызов, отписка, изоляция броска), `PageTextPresenter` (после отписки записей нет), `PageText.close()`.
- Зона `view/`: каждая запретная фикстура — ровно одно нарушение; граф с `../client/…` — нарушение; реальный `packages/web-ui` — ноль; `browser-globals` в `view/` — нарушение.
- `ChannelWordScanner.webUi()`: каждое слово — нарушение; разрешённые — нет; реальный `packages/web-ui` — ноль.
- `Object.keys(await import('dmg-ui/web-ui')).sort()` — 13 имён (прежние 12 + `PageText`); `ViewCell`, `PageTextPresenter`, `PageRegions` не экспортируются.
- `grep -rn "page()" packages/web-ui/src/client/page-client.ts` — пусто; `grep -rn "PageRegionView" packages docs README.md` — пусто; `grep -rnE "svelte|react|vue" packages/web-ui -i -w` — пусто.
- В `packages/web-ui/src/view/` нет импортов `client/`, `wire/`, `server/`, `graph/` (сканер) и глобалов браузера и среды.
- `D-UI-70` описан, хвост у D-UI-69 есть; `docs-links`, `track-references`, `rule-catalog` зелёные; в коде и документах пакета нет слов трека.

## Отчёты
