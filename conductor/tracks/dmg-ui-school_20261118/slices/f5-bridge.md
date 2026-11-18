# Бриф среза: мост — диспетчер и переходы (Ф5)

Фаза 5 трека `dmg-ui-school_20261118`. Закрывает ФР-13, ФР-17 (кроме группы) и критерий 6 (мост). База — `85f4c9270`, `dmg-ui` `v0.3.1`, 3556 тестов (итог Ф4). Одна точка приёма апдейта, правило «чей апдейт», общая очередь на чат, переходы в обе стороны. Всё проверяется на тестовой сборке бота, где школа идёт через мост. В `main.ts` приём остаётся старым. Черновик — `dmg-tech-lead` (Opus, `high`); решения orchestrator — раздел «Открытые вопросы».

## Расхождения плана с кодом

1. **ID долга в комментарии у `OPEN_SCHOOL_BOT_ENTRY_POINTS` запрещён.** ARC-12 разрешает `C-DEBT-<n>` в коде только в строке `biome-ignore` (`node_modules/dmg-core/src/arch/debt-checker.ts:319-337`, `conductor/debt/README.md` §2). Код связывается с записью полями реестра. Файл `open-school-bot.const.ts` входит в «Место» записи, а маркер «мост перехода» в комментарии (`open-school-bot.const.ts:130-135`) — её «Признак» (Р-12).
2. **«Диспетчер — приёмник в `TelegramWebhook.fetch` и в опрос»** (f4 «Для Ф5»). У опроса нет точки подачи: `bot.start` сам зовёт `handleUpdate` (`main.ts:272`), вебхук — через `webhookCallback` (`main.ts:258,264`). Поэтому диспетчер — корневой middleware grammy, `bot.use((ctx, next) => dispatcher.receive(ctx.update, next))`: одно место для обоих режимов. Старая ветка — это `next()`.
3. **«Текст — живому экрану беседы»: снаружи пакета живой экран беседы не узнать.** Схему снимка Ф3 отвергла как контракт: «диспетчер сам помнит» (f3 «Для Ф5»). Текст беседе без экрана открывает вход «в начало» (`chat-ui/src/conversation/conversation.ts:265-267`) — на случайный текст в старом меню показался бы хаб школы. Владельца экрана выводим из старой сессии: якорь моста — диалог `school/bridge` (Р-3, Р-4). Сессии у `BotTransport` приватные (`infra/bot-transport.ts:192`); тестовый стенд читает их приведением типа (`tests/helpers/test-bot-transport.ts:296-298,637-641`). Отсюда минимальное чтение `dialogOf` (Р-9).
4. **Штамп не сдвигается при входе с тем же путём.** `enterDialog(…, 'switch')` при том же пути не трогает `seq` (`platform/core/src/ui/bot/ui-app.ts:233`). При выкатке у людей в `sessions.json` останется путь `school/hub` с живым старым хабом. Кнопка такого хаба вела бы в мост без сдвига, и `#render` не погасил бы экран (`bot-transport.ts:617-623`: гасит только при `ownerSeq !== seq`). Решение — двухшаговый вход через якорь (Р-4).
5. **У `BotTransport` нет входа «открыть экран по коду без нажатия».** `handleCallback` требует контекст grammy (`bot-transport.ts:257-260`). `invite` шлёт готовый текст, а не экран контроллера (`:495-513`). Вызовы UC старого механизма без `BotRequestContext` пишут `warn` на каждый вызов (`runners/u7-bot/src/core/dispatch-uc.ts:40-57`), а `warn` уходит админам через `TelegramLogger`. Новый вход принимает `updateId` (Р-9).
6. **Ф3 Р-2: «`true` — приёмник уже показал своё».** Мост откладывает показ старого до конца сигнала беседы (Р-5). Пакет после `true` только гасит место (`conversation-screens.ts:208-211`), на показ приёмника не опирается — человек видит то же. В `summary.md` — строкой.
7. **`summary.md`, таблица Ф3, «было»:** «хаб правится на месте в каталог или меню» — неверно по коду. Переход на `stream:catalog:list` или `app:main-menu` меняет путь, а значит и `seq` (`ui-app.ts:233-234`; `core/ui-app.ts:219-223` раннера). Поэтому `#render` гасит хаб маркером «Вы выбрали: 📚 Потоки» и шлёт каталог новым сообщением (`bot-transport.ts:664-679`). Поправить «было».
8. **Тестовой сборке нечем повторить маршруты бота.** Они записаны прямо в `main.ts:193-233`. Выносятся в класс без изменения поведения (Р-11).

## Как сейчас → как станет

| Подпункт | Как сейчас | Как станет |
|---|---|---|
| Приём | grammy → `privateBot` → `BotTransport` (`main.ts:193-228`) | `bot.use(dispatcher)` раньше маршрутов. Старое — `next()`, беседе — `OpenSchoolBot.receive`. В Ф5 так только в тестовой сборке |
| Нажатие | Всё идёт старому; штамп `:~<seq36>` дописывается к коду (`bot-transport.ts:922-924`). Коды — `controller:story:…` (`ui-app.ts:254-257`) | Двоеточие в `callback_data` — старому. Нет двоеточия (ссылка `[a-z0-9]{6,16}`, D-UI-44, `ref-table.ts:29-34`; пустая или чужая строка; данных нет) — беседе |
| Команда | `/…` — конвейер старого (`bot-transport.ts:324-327`) | Текст с `/` — старому всегда |
| Текст и вложение | Ввод старого или подсказка (`bot-transport.ts:335-344`) | По `dialogOf(from.id)`: есть `input` — старому; путь `school/bridge` — беседе; иначе — старому |
| Группы, `chat_member`, `my_chat_member`, `chat_join_request` | Старому (`main.ts:227-228`) | Старому до Ф7 |
| Очередь | Своя у каждого механизма: `BotTransport.#enqueue` по tgId (`:904-915`), `PeerQueues` беседы (`conversations.ts:114`) | Плюс общая `ChatQueues` по `chat.id` сырого апдейта снаружи обеих. Апдейт без чата идёт мимо неё |
| Вход в школу | `SchoolController`, `school:hub:open` (`school-hub.story.ts:18-29`). «Назад в школу» каталога (`stream-catalog.story.ts:143-145`, `buttons.ts:27-30`) | `SchoolBridgeController` с именем `school`: любой `school:*` → делегат `school:bridge:open` (путь `school/bridge`, штамп сдвинут, прежний экран погашен маркером). Затем передача «в беседу» → `OpenSchoolBot.enter` |
| Выход из школы | В пакете есть порт `ConversationsSpec.exits`, проводки нет | `LegacyExits.accept`: (`openSchoolUi/school/schoolHub`, `streams`) → `stream:catalog:list`, (…, `mainMenu`) → `app:main-menu`. Записывает передачу и отвечает `true`. Диспетчер после сигнала зовёт `BotTransport.open` |
| Перезапуск | Сессии — `sessions.json` (`main.ts:143`), беседы — файлы (Ф4) | Диспетчер своего состояния на диске не держит. Нажатие решается формой, текст — якорем из восстановленной сессии. Передачи живут только в памяти и только на время одного апдейта |
| Подмена dev | Беседе апдейт не подаётся | Беседе — `substitute(update)`; `dialogOf` и ключ передач — по подменённой копии. Старому — исходный апдейт (его подменяет перехватчик) |

## Границы

**Создаются (`runners/u7-bot/`).** Мост — вне канала (D-OS-1): он связывает два механизма, поэтому лежит в `src/bridge/`. Ему можно импортировать прежний UI (`@u7-scl/bot`, `@u7-scl/core/ui`, `src/infra`, `src/controllers/shared`), классы канала (`../ui/bot/*`), `@u7-scl/ui`, `dmg-ui`. Канал моста не импортирует: выход приходит в `OpenSchoolBot` через спеку, типом `ConversationExits`. `UiCodeScanner` не меняется.

- `src/bridge/bridge.const.ts`, `bridge.types.ts`
- `src/bridge/update-routes.ts` — правило «чей апдейт»
- `src/bridge/chat-queues.ts` — общая очередь
- `src/bridge/handoffs.ts` — передачи между механизмами
- `src/bridge/legacy-exits.ts` — приёмник выходов
- `src/bridge/school-bridge-controller.ts` — мост-контроллер
- `src/bridge/bot-dispatcher.ts` — диспетчер
- `src/bridge/school-bridge.ts` — сборка моста
- `src/infra/legacy-bot-routes.ts` — маршруты старого механизма (вынос из `main.ts`)
- `tests/helpers/bridge-world.ts` — тестовая сборка
- тесты — раздел «Red-тесты»

**Правятся — вход, нужный мосту (по правилу трека, строкой):**

- `src/infra/bot-transport.ts` — два публичных метода, `dialogOf` и `open` (Р-9). Прочее не меняется.
- `src/create-ui-app.ts` — `CreateUiAppOptions.schoolController?: U7BotController`, по умолчанию `new SchoolController()`. Тип `UiAppBundle.schoolController` расширяется до `U7BotController`.
- `src/main.ts` — маршруты `:193-233` → `new LegacyBotRoutes({ transport, logger, devPanel }).install(bot)`. Поведение прежнее; диспетчера в `main.ts` нет.
- `src/ui/bot/open-school-bot.ts`, `.types.ts` — поле `exits?` в спеке, метод `enter`.
- `src/ui/bot/open-school-bot.const.ts` — комментарий с маркером «мост перехода» в одну строку.
- `src/ui/bot/telegram-guests.ts` — маркер «мост перехода» в JSDoc (вторая копия правил регистрации).

**Не трогать:** `platform/**` (`@u7-scl/core/ui`); `controllers/**`, в том числе `SchoolController` и его тесты; `ensure-registered.ts`; `json-bot-session-repo.ts`, `short-id.ts`; `scripts/dev-persona.ts` (S-8 переносится в Ф7); `tests/e2e/**`; `tests/ui/*.story.test.ts` (кроме дополнения I); `ui/open-school/**`; `domain/**`; репо `dmg-ui` и `dmg-core`; `data/`.

## Решения брифа

- **Р-1. Правило «чей апдейт»** — `UpdateRoutes`, чистое, разбор схемой valibot `looseObject` (типам транспорта не верим, как D-UI-62):
  ```ts
  type UpdateOwner = 'legacy' | 'openSchool';
  class UpdateRoutes {
    constructor(dialogs: Pick<BotTransport, 'dialogOf'>);
    owner(update: unknown): UpdateOwner;              // по подменённой копии
    static chat(update: unknown): number | undefined;  // message.chat.id | callback_query.message.chat.id ?? from.id — ключ очереди, по сырому апдейту
    static person(update: unknown): number | undefined; // from.id — ключ передач, по подменённой копии
  }
  ```
  - `callback_query`: `typeof data === 'string' && data.includes(':')` → `legacy`, иначе `openSchool`. Тип чата неважен: ссылку беседы из группы пакет отвергнет и ответит.
  - Нет данных → `openSchool`: пакет ответит на нажатие без текста (`telegram-signals.ts:187-189`). Сейчас grammy такое нажатие пропускает, и «часики» висят.
  - `message` не из личного чата → `legacy`. Текст с `/` → `legacy`.
  - Прочее (текст, вложение): `dialogOf(from.id)` с `input` → `legacy`; путь `SCHOOL_BRIDGE.path` → `openSchool`; иначе → `legacy`.
  - Иные апдейты, не объект, `null` → `legacy`.
  - Строку «ссылка — `[a-z0-9]{6,16}`» не проверяем: формат старых кодов наш, двоеточие в них всегда есть. Внутренний формат пакета не становится контрактом моста.
- **Р-2. Общая очередь** `ChatQueues.run<T>(chat: number, task): Promise<T>`: порядок на чат; разные чаты не ждут друг друга; сбой задачи хвост не роняет; ключ, отработавший очередь, удаляется (у `BotTransport` карта только растёт).
  - В опросе очередь пустая работа: grammy и так последователен. Нужна она в вебхуке.
  - Проактив старого механизма (`notify`, `invite`, `execute`) и перерисовка экранов беседы по событиям идут мимо очереди. Через неё их не провести: событие домена посреди обработки апдейта зовёт `notify` тому же человеку, и задача ждала бы слот, в котором сама стоит, — взаимная блокировка. Это строка в долг.
- **Р-3. Якорь моста** (`bridge.const.ts`): `SCHOOL_BRIDGE = { controller: 'school', story: 'bridge', path: 'school/bridge', code: 'school:bridge:open' }`. Путь `school/bridge` в старой сессии означает, что живой экран — у беседы. Его меняют переход старого по коду (выход из беседы), `/start`, `/cancel` (`core/ui-app.ts:131,196`) и любая принятая кнопка старого механизма. Сам мост клавиатур не рисует. Схема сессии та же: `path` — строка (`json-bot-session-repo.ts:46`).
- **Р-4. `SchoolBridgeController extends U7BotController`**, `name = 'school'`, `stories = []`, `constructor(handoffs: Handoffs)`.
  - `menuButtons` — прежняя кнопка: `{ kind: 'callback', text: '🏫 Школа', action: 'school:hub:open', priority: 10, description: '🏫 Школа — визитная карточка, менторы, потоки и сообщество' }` (`school-hub.story.ts:18-29`). Действие — полный код: базовое добавление префикса здесь не участвует.
  - `handleCallback(data, actor)`:
    - `data` начинается с `bridge:` → `handoffs.toOpenSchool(String(actor.user.view().telegramId))`, ответ `{}`;
    - иначе (`hub:*`, `info:*`, `reviews:*` — в том числе кнопки старых сессий при выкатке) → `{ delegate: { path: SCHOOL_BRIDGE.code } }`.
    - Делегат проходит `dispatch` (`ui-app.ts:278-305`) и меняет путь на `school/bridge` — сдвиг `seq` гарантирован даже при том же пути `school/hub` (расхождение 4). Ответ без экрана гасит прежний экран маркером нажатого (`bot-transport.ts:617-623`).
  - `handleMessengerEvent` → `'pass'`: группа сообщества переезжает сюда в Ф6.
  - `/help` даёт общий справочник: у якоря нет сторис (`core/ui-app.ts:163-176`), у прежних сторис школы `contextHelp` тоже не было.
- **Р-5. Передачи между механизмами — отложенные.** `Handoffs`:
  ```ts
  type Handoff = { readonly to: 'openSchool' } | { readonly to: 'legacy'; readonly code: string };
  class Handoffs { toOpenSchool(peer: string): void; toLegacy(peer: string, code: string): void; take(peer: string): Handoff | undefined }
  ```
  - Механизм только записывает передачу. Диспетчер исполняет её после того, как ветка апдейта отработала, — в том же слоте общей очереди.
  - Почему так: `accept` не зовёт узел и не ждёт (Ф3 Р-8) — выполнено без оговорок; ни одна внутренняя очередь не ждёт другую; `open` получает `update_id` явно, след UC старого строится без опоры на `AsyncLocalStorage`; порядок одинаков в обе стороны: сначала гаснет экран покидаемого механизма, потом показывается новый.
  - Передачи живут в памяти. Повторная запись для того же собеседника заменяет прежнюю.
- **Р-6. `LegacyExits implements ConversationExits`**, `constructor(handoffs)`.
  - Таблица (`bridge.const.ts`): ключ — `new UiIds(OpenSchoolUiSetDef).screen(SchoolHubScreenDef)` и имя выхода; значения — `Routes.stream.catalogList` и `APP_CODES.mainMenu`.
  - Известная пара → `toLegacy(exit.peer, code)`, ответ `true`. Неизвестная → `false`: пакет откроет вход «в начало», как без порта.
  - `trace` не нужен.
- **Р-7. `OpenSchoolBot`.**
  - `OpenSchoolBotSpec.exits?: ConversationExits` передаётся в `Conversations` как есть.
  - Новый метод `enter(peer: string, id: string): Promise<void>` — сигнал `{ id, peer, sender: peer, kind: 'enter', entry: 'start' }` в `conversations.receive`. Без регистрации гостя: старый механизм уже знает человека. Не бросает.
  - `id` — `bridge:<update_id>`: с id апдейтов беседы (`String(update_id)`, `telegram-signals.ts:289-291`) не пересекается.
  - Вход при живом экране беседы гасит прежний: сигнал не нажатие → место сбито → новое сообщение (`conversation-output.ts:64-66,269-273,255`).
- **Р-8. `BotDispatcher`:**
  ```ts
  type BotDispatcherSpec = {
    readonly legacy: Pick<BotTransport, 'dialogOf' | 'open'>;
    readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter'>;
    readonly handoffs: Handoffs;
    readonly logger: OpenSchoolBotSpec['logger'];
    readonly substitute?: (update: unknown) => unknown; // devPanel.substitute; нет — апдейт как есть
  };
  class BotDispatcher { constructor(spec); receive(update: unknown, legacy: () => Promise<void>): Promise<void> }
  ```
  Порядок:
  1. `seen = substitute?.(update) ?? update`.
  2. Ключ — `UpdateRoutes.chat(update)`; нет ключа — без очереди.
  3. В слоте: `owner(seen)` → `await legacy()` или `await openSchool.receive(seen)`.
  4. `take(String(person(seen)))`: передача в старое → `legacy.open(person, code, update_id)`; в беседу → `openSchool.enter(peer, 'bridge:' + update_id)`.
  5. Сбой передачи → `error` (`BotDispatcher`, `meta: { to, error: error.name }`) без броска.
  6. Бросок `legacy()` уходит наружу как сейчас (grammy, `bot.catch`), передачу перед этим снимаем.

  Апдейты групп идут мимо подмены и передач.
- **Р-9. `BotTransport` — два метода** (строка в «Границах»):
  - `dialogOf(tgId: number): Readonly<DialogState> | undefined` — `sessions.get(tgId)?.dialog`, сессию не создаёт.
  - `open(tgId: number, code: string, updateId: number): Promise<void>` — `BotRequestContext.run(updateId, …)` → `#enqueue(tgId, …)` → `uiApp.handleCallback(code, tgId, session)` → `#render` без кода нажатия → `#persistUpdate`. Шаги 3–4 `handleCallback` (`:291-310`), только без `ctx` и без сверки штампа.
  - JSDoc обоих — «вход моста перехода» (Признак записи).
- **Р-10. `SchoolBridge`** — сборка моста, одна для тестовой сборки и `main.ts` Ф6:
  ```ts
  class SchoolBridge {
    readonly controller: SchoolBridgeController;
    readonly exits: LegacyExits;
    dispatcher(spec: Omit<BotDispatcherSpec, 'handoffs'>): BotDispatcher;
  }
  ```
  Порядок сборки: `new SchoolBridge()` → `createUiApp(app, { …, schoolController: bridge.controller })` → `BotTransport` → `new OpenSchoolBot({ …, exits: bridge.exits })` → `bridge.dispatcher({ legacy: transport, openSchool, logger, substitute })` → `bot.use((ctx, next) => d.receive(ctx.update, next))` → `LegacyBotRoutes.install(bot)`.
- **Р-11. `LegacyBotRoutes`** (`src/infra/legacy-bot-routes.ts`) — `constructor({ transport, logger, devPanel? })`, `install(bot: Bot<BotContext>)`. Строки `main.ts:193-233` переносятся дословно: фильтр личных чатов, обработчик ошибок, перехватчик `/persona`, `callback_query:data`, `message:text`, `chat_member`, `my_chat_member`, `bot.catch`. Тестовая сборка исполняет те же маршруты, что бот; Ф6 добавит одну строку диспетчера.
- **Р-12. Учёт долга без ID в коде.** Признак записи — маркер `мост[а-я]* перехода` в JSDoc или комментарии каждого файла «Места» (одной строкой: регулярка не переходит через перенос). Текст записи — раздел «Запись долга».
- **Р-13. `/start`, `/help`, `/cancel`** всегда идут старому:
  - при живом экране старого — как сейчас;
  - при живом экране школы: `/start` — приветствие с меню, `/cancel` — короткое меню (якорь → `app/menu`, `seq++`); `/help` — общий справочник;
  - экран школы командой **не гасится**: у пакета нет входа «погасить извне», его кнопки работают до следующего входа в школу. Записано в «Чего мост не воспроизводит».
- **Р-14. Кнопка устаревшего экрана:**
  - старый экран после ухода в школу — «Экран устарел — нажмите /start» (сдвиг штампа, `bot-transport.ts:276-281`);
  - экран школы после выхода — «Экран уже закрыт.» (D-UI-90, `conversation-screens.ts:84`); погашенное место — отключённая кнопка без `callback_data` (`telegram-keyboard.ts:24-28`).
- **Р-15. Подмена dev и группы.** Беседе — копия `substitute`; `/persona` — команда, идёт старому. Апдейты групп остаются старому до Ф7: `DevPersonaBotApi` дополнять не нужно (S-8 — в Ф7).
- **Р-16. Имена** — по `conductor/architecture/naming.md` и D-OS-1: kebab-case, типы — `bridge.types.ts`, константы — `bridge.const.ts`, члены — `private` (CODE-02).

## Шаги

0. **Orchestrator:** базовая линия — `bun run check`, тестов 3556.
1. **`dmg-test-designer`** (Opus, `high`) — red-тесты A–I одним вызовом, вместе с `tests/helpers/bridge-world.ts`. Красный «модуль не найден» допустим. Прежние тесты зелёные. Если вызов тяжёл — два вызова по границе шагов автора: 1a — A, B, D, F1; 1b — C, E, F2, G, H, I и мир.
2. **Автор** (`general-purpose`, Opus) — фаза тяжела, два вызова, у каждого свой гейт:
   - **2a «диспетчер»:** `bridge.const`, `bridge.types`, `UpdateRoutes`, `ChatQueues`, `Handoffs`, `BotDispatcher`, `BotTransport.dialogOf`. Зелёные A, B, D, F1.
   - **2b «переходы»:** `BotTransport.open`, `LegacyExits`, `SchoolBridgeController`, `SchoolBridge`, `OpenSchoolBot.exits/enter`, опция `createUiApp`, `LegacyBotRoutes` и правка `main.ts`, маркеры Р-12. Зелёные C, E, F2, G, H, I.

   Выжимка правил в промпт автора:
   - D-OS-1: мост — в `src/bridge/`, канал (`src/ui/`) не импортирует ни мост, ни прежний UI.
   - Старый механизм — только два метода `BotTransport`.
   - Входы не бросают (ERR-07: сбой — `error` по имени, без данных).
   - CODE-02, CODE-04; простые типы, ООП.
   - `C-DEBT-<n>` в коде не писать (ARC-12).
   - e2e не править; `data/` не трогать, тесты — во временных каталогах.
   - `bun run check` целиком перед отчётом.
3. **Долг** — orchestrator после 2b и до гейта: запись C-DEBT-58 и «Последний выданный ID». Раньше нельзя: пустые glob'ы «Места» красят `arch:check`.
4. **Гейт** — orchestrator.
5. **Аудит** — `dmg-security-auditor` (Sonnet, `high`), задел ниже.
6. **Ревью** — `dmg-reviewer` (Opus, `high`); правки; коммит.
7. **Записи** — `summary.md`: «Чего мост не воспроизводит», «было → стало», правка «было» Ф3 (расхождение 7).

## Сохраняемое поведение

- `main.ts` принимает апдейты старым путём; маршруты те же, только вынесены. `BotDispatcher` и `SchoolBridge` вне тестов не используются (grep).
- `SchoolController`, его сторис и тесты, `create-ui-app.test.ts:53-60` — без правок; по умолчанию в `createUiApp` прежний контроллер.
- Чтение и запись `sessions.json` и `short-ids.json` прежние. Новое — только значение пути `school/bridge` в тестовой сборке.
- Подмена dev старого пути прежняя; `scripts/dev-persona.test.ts` без правок.
- `git diff <база> -- runners/u7-bot/tests/e2e` пуст, все e2e зелёные.
- **Тесты, закрепляющие состав:** grep `dialogOf|schoolController|school:hub:open|allowed_updates` по `*.test.ts`:
  - `create-ui-app.test.ts:59-60` — имя `school`, сохраняется;
  - `main-menu.e2e.test.ts:79` и `transport.e2e.test.ts:452,481` — код `school:hub:open`; мост его сохраняет (Р-4);
  - граф (`scripts/open-school.graph.test.ts`, 190/248) — классы моста узлов не добавляют.
  - Вне границ — ничего.

## Red-тесты

Подставные: `MemoryBotApi`, `TestUpdates` (`dmg-ui/tg-bot/testing`), `MemoryLogger` (`dmg-core/testing`), `createTestApp`.

**Мир `BridgeWorld`** (`tests/helpers/bridge-world.ts`) — боевая сборка Р-10:

- `new Bot<BotContext>('1:TEST', { botInfo })`; транспорт grammy подменён: `bot.api.config.use((prev, method, payload) => memory[method](payload))` поверх одного `MemoryBotApi`. `api.raw` идёт через те же преобразователи, так что оба механизма пишут в один журнал и один счётчик `message_id`.
- `BotTransport(uiApp, bot.api, JsonBotSessionRepo(<dbDir>/bot/…))` и `restore()`; `OpenSchoolBot` на `GrammyBotApi(bot.api)` и `FileConversationStore(<dbDir>/conversations/open-school-bot)`.
- Апдейт — `bot.handleUpdate(TestUpdates.*)`.
- `school: TEST_SCHOOL` к `TestApp` (Ф4, расхождение 6); `uiApp.init` и `start` — как в `main.ts:147-148`.
- Пересборка на том же `dbDir` и том же `MemoryBotApi` — перезапуск.

**A. `src/bridge/update-routes.test.ts`** (подставной `dialogOf`):

1. Нажатие: `school:hub:open:~1`, `app:main-menu:~a`, `school:hub:open` (без штампа), `:`, `x:` → `legacy`.
2. Нажатие: `k3f9a1`, `abc`, `ABC`, `тест`, 64 знака без `:`, данных нет → `openSchool`.
3. Нажатие со ссылкой беседы из группы → `openSchool` (решает форма).
4. `/start`, `/help`, `/cancel`, `/persona`, `/start@bot` → `legacy` при любом диалоге, в том числе при якоре.
5. Текст: `input` есть (путь — якорь) → `legacy`; якорь без `input` → `openSchool`; другой путь или сессии нет → `legacy`.
6. Вложение (фото) при якоре → `openSchool`, без якоря → `legacy`.
7. Сообщение группы, `chat_member`, `my_chat_member`, `chat_join_request`, `edited_message`, `null`, строка → `legacy`.
8. `chat`/`person`: личный текст, нажатие, нажатие без `message`, апдейт группы.

**B. `src/bridge/chat-queues.test.ts`:** порядок одного ключа; другой ключ не ждёт; сбой задачи не роняет хвост.

**C. `src/bridge/legacy-exits.test.ts`:** хаб `streams` → `true` и передача `stream:catalog:list` собеседнику; `mainMenu` → `app:main-menu`; чужой экран или выход → `false` без передачи.

**D. `src/bridge/bot-dispatcher.test.ts`** (подставные ветки с журналом):

1. `legacy` получает исходный апдейт, беседа — подменённую копию.
2. Передача «в старое» после беседы → `open(person, code, update_id)`.
3. Передача «в беседу» после старого → `enter(peer, 'bridge:<update_id>')`.
4. Передача другого собеседника этим апдейтом не исполняется.
5. Сбой `open` → `error` без данных, без броска; бросок `legacy` уходит наружу.
6. Два апдейта одного чата: второй ждёт первого (`legacy` держится до отпуска).

**E. `tests/bridge/school-bridge.story.test.ts`** (мир):

1. **Туда:** `/start` → «🏫 Школа» → меню погашено маркером «Вы выбрали: 🏫 Школа», хаб — новым сообщением ниже; путь — якорь.
2. **Обратно:** «📚 Потоки» хаба → у хаба одна отключённая кнопка «📚 Потоки», каталог старого — новым сообщением; «↩️ Главное меню» → короткое меню.
3. **«⬅️ Назад в школу»** каталога → новый хаб; каталог погашен маркером.
4. **Сдвиг штампа:** после входа в школу кнопка прежнего меню → алерт «Экран устарел — нажмите /start», хаб не отправлен второй раз.
5. **Сдвиг штампа при том же пути:** сессия с путём `school/hub` и живым старым хабом (штамп верный) → его «💬 Отзывы» → хаб беседы; повторное нажатие той же кнопки → «Экран устарел — нажмите /start».
6. **Кнопка закрытого экрана школы:** после «📚 Потоки» ссылка «💬 Отзывы» прежнего хаба → ответ «Экран уже закрыт.»; каталог живой.
7. **Команды при живом экране школы:** `/start` → приветствие; `/help` → общий справочник; `/cancel` → короткое меню (по тесту на каждую). При живом экране старого — один `/cancel` (остальное закреплено e2e).
8. **Текст:** при школе → «Выберите вариант.»; при меню → «Сейчас я работаю с кнопками — сообщения не принимаются. Наберите /help — справка.»
9. **Порядок:** «💬 Отзывы» хаба (`holdOn('editMessageText')` держит беседу) и сразу текст старому → ответ старого в журнале после правки беседы.
10. **Перезапуск посреди экрана школы:** пересборка → «💬 Отзывы» правит то же сообщение; текст → беседе; кнопка прежнего меню → «Экран устарел»; «📚 Потоки» → каталог.
11. **Подмена dev:** персона в dev-чате → «🏫 Школа» → хаб в dev-чате; «📚 Потоки» → каталог в dev-чате; файл беседы — по персоне.
12. **Лог без данных:** после E1–E2 записи `MemoryLogger` без telegramId, текстов, `callback_data`.

**F. `src/infra/bot-transport.test.ts`** (дополнить):

1. `dialogOf` — диалог или `undefined`, сессию не создаёт.
2. `open` — экран по коду новым сообщением, `seq` вырос, сессия записана; след UC — `tg:<updateId>#1`, `warn` нет.

**G. `src/bridge/school-bridge-controller.test.ts`:** `menuButtons` — кнопка «🏫 Школа» с полями прежней; событие мессенджера → `'pass'`.

**H. `src/create-ui-app.test.ts`** (дополнить): переданный `schoolController` стоит в сборке и в `uiApp`.

**I. `tests/ui/open-school-bot.story.test.ts`** (дополнить): `enter(peer, id)` → хаб в чат собеседника; повтор того же `id` — ничего.

Ожидаемо около +45 тестов.

## Было → стало (UX; решает orchestrator, §9.1, серьёзного нет; включится в Ф6)

| Где | Было | Стало |
|---|---|---|
| Текст при экране школы | «Сейчас я работаю с кнопками — сообщения не принимаются. Наберите /help — справка.» | «Выберите вариант.» |
| Вложение при экране школы | Без ответа | «Вложения здесь не принимаются.» |
| `/start`, `/cancel` при экране школы | Меню, клавиатура хаба снята | Меню; клавиатура хаба живая до следующего входа в школу |
| Нажатие без данных | Без ответа («часики» висят) | Ответ без текста |
| Вход в школу | Меню гаснет маркером, хаб новым | Так же |

## Чего мост не воспроизводит (в `summary.md`)

1. **Общий штамп:** у механизмов разные метки кнопок и разные тексты устаревшего экрана — «Экран устарел — нажмите /start» и «Экран уже закрыт.».
2. **Вид ушедшего экрана:** маркер «Вы выбрали: …» в тексте против отключённой кнопки с подписью нажатого (Telegram Desktop 6.7.8 — «не поддерживается», Ф8).
3. **Гашение экрана школы извне:** `/start`, `/cancel` и проактивная кнопка старого механизма не гасят живой экран школы.
4. **Контекстная `/help`** у экранов `dmg-ui`: её нет. У школы её не было и раньше; для следующих контроллеров — потеря. `/back` не работает: команды идут старому.
5. **Проактив мимо общей очереди:** `notify`, `invite` старого и перерисовка экранов беседы по событиям могут встать между сообщениями ответа другого механизма.
6. **Сбой между механизмами:** процесс упал после гашения экрана одного механизма и до показа другого — живого экрана нет. Повтор апдейта не поможет: обе половины отсеивают повтор. Выход — `/start`.
7. **Переход** — новым сообщением, не правкой на месте (Ф3).
8. **`/start` и меню команд** — у старого механизма; граф показывает «/start → хаб».
9. **Регистрация гостя** — две копии правил (`ensure-registered.ts`, `TelegramGuests`); на сигнал беседы — два чтения пользователя.

## Запись долга (черновик для orchestrator)

```
### C-DEBT-58: мост перехода — бот на двух механизмах UI
- **Место:**
  - `runners/u7-bot/src/bridge/**` — диспетчер, правило «чей апдейт», общая очередь, передачи, приёмник выходов, мост-контроллер `school`
  - `runners/u7-bot/src/infra/bot-transport.ts` — входы моста `dialogOf`, `open`
  - `runners/u7-bot/src/ui/bot/open-school-bot{,.types,.const}.ts` — `enter`, `exits`; точки входа: граф «/start → хаб», а `/start` держит старый механизм
  - `runners/u7-bot/src/ui/bot/telegram-guests.ts` — вторая копия правил регистрации гостя (первая — `src/ensure-registered.ts`)
  - `runners/u7-bot/src/create-ui-app.ts` — контроллер `school` подменяется мостом
- **Признак:** `мост[а-я]* перехода`
- **Корень:** `runners/u7-bot/src/**`
- **Причина:** контроллеры бота переходят на `dmg-ui` по одному. Апдейт делит диспетчер, переходы идут через мост-контроллер `school` и приёмник выходов (порт `ConversationsSpec.exits`, DEBT-UI-45 пакета). Проактив старого механизма идёт мимо общей очереди: через неё он заблокировал бы слот апдейта, в котором вызван. Гость регистрируется в двух местах, на сигнал беседы — два чтения пользователя. Чего мост не воспроизводит — `summary.md` трека `dmg-ui-school_20261118`.
- **Погашает:** этап 3 перехода на `dmg-ui` — трек последнего переводимого контроллера бота ([roadmap.md](../roadmap.md))
- **Критерий снятия:** апдейты принимает только `dmg-ui`; `src/bridge/`, `dialogOf`, `open`, `OpenSchoolBot.enter`, `ensure-registered.ts` удалены; `/start` — точка входа приложения UI; в пакете закрыт DEBT-UI-45 (порт `exits` удалён, если второго потребителя нет)
```

Плюс «Последний выданный ID: C-DEBT-58».

## Внешние зависимости

- `dmg-ui`: `ConversationExit`, `ConversationExits`, `ConversationSignal` (`dmg-ui/chat-ui`, только типы); `UiIds` (`dmg-ui`); тестовые — `MemoryBotApi`, `TestUpdates`.
- `@u7-scl/ui`: `OpenSchoolUiSetDef`, `SchoolHubScreenDef`.
- Старый механизм: `U7BotController`, `MenuButton`, `U7BotActor` (`@u7-scl/bot/*`); `DialogState`, `DialogResponse`, `BotSession` (`@u7-scl/core/ui`); `Routes`, `APP_CODES`.
- `grammy` (`Bot`, middleware) — уже в зависимостях. Новых npm-зависимостей нет, `dependsOn` не меняется.

## Требования к логам (ERR-07)

- Диспетчер и мост не пишут telegramId, `chat_id`, uuid, тексты, `callback_data`, коды старого механизма, имена выходов с данными.
- Сбой — по `error.name`, с видом передачи (`to`).
- Строк «на каждый апдейт» нет.

## Задел для аудита безопасности (`dmg-security-auditor`)

- **Чужая кнопка:** ссылка беседы чужого человека в моём чате — в моей таблице её нет, «Такого варианта нет.»; код старого механизма — сверка штампа; собранный вручную `school:bridge:open:~<seq>` открывает только свою школу; нажатие в группе: старому — фильтр личных чатов, беседе — отказ `chat`.
- **Подмена отправителя и собеседника:** `dialogOf` и ключ передач — `from.id` личного чата; беседа сверяет `from.id === chat.id` (D-UI-62); передача исполняется только для собеседника этого апдейта (D4); `substitute` — только с `DEV_TELEGRAM_ID` и не в `production` (`main.ts:113`); мост-контроллер берёт собеседника из разрешённого актора, а не из данных кнопки.
- **Очередь и отказ в обслуживании:** ключ — `chat.id`; карта чистится; один чат не держит другие. Таймаут `webhookCallback` при длинной очереди — как у очереди `BotTransport` сейчас.
- **Логи:** grep `logger.*` и `throw new Error(` в `src/bridge/**` — без данных.

## Для Ф6

- `main.ts`: сборка по Р-10 (`SchoolBridge`, `exits` в `OpenSchoolBot`, `bot.use(dispatcher)` раньше `LegacyBotRoutes`); подмена — `devPanel?.substitute`; маркер Признака — в `main.ts`, glob — в «Место» C-DEBT-58.
- В `createUiApp` по умолчанию — мост-контроллер; группа сообщества (`controllers/school/controller.ts:42-74`) переезжает в `SchoolBridgeController.handleMessengerEvent`.
- Сессии при выкатке: путь `school/hub` и коды `school:*` ведут в мост (E5).
- `dmg-data-keeper`: в `sessions.json` появится путь `school/bridge`, схема прежняя.

## Открытые вопросы

**Стратегических нет.**

**Очевидные — решены** (вопрос → решение → как переиграть):

1. Признак «кнопка беседы» → нет двоеточия (Р-1) → дёшево (регулярка).
2. Как узнать живой экран беседы → якорь `school/bridge` в старой сессии плюс `dialogOf` (Р-3, Р-9) → средне (своя карта владельцев на диске).
3. Сдвиг штампа → делегат на якорь (Р-4) → дёшево.
4. Переходы → отложенные передачи в слоте диспетчера (Р-5) → средне (прямые вызовы и след через `AsyncLocalStorage`).
5. Вход старого «по коду» → `BotTransport.open` с `updateId` (Р-9) → дёшево.
6. `/start` при экране школы → экран школы не гасится (Р-13) → дёшево: диспетчер отвечает «Экран уже закрыт.» на ссылку беседы, когда якорь не мост. Триггер — первый экран `dmg-ui` с вводом текста.
7. Вложения и нажатие без данных → беседе (Р-1) → дёшево.
8. Где тестовая сборка → `BridgeWorld` на grammy с подменённым транспортом и вынос маршрутов (Р-11) → дёшево.
9. Где код моста → `src/bridge/`, вне канала (D-OS-1) → дёшево.
10. ID долга в коде → признак-маркер вместо ID (расхождение 1) → дёшево.

Orchestrator принял все десять без правок (2026-11-19).

## Правила (ID)

- `dmg-core`: ARC-08, ARC-09, ARC-12, CODE-01, CODE-02, CODE-04, ERR-06, ERR-07, TST-04, TST-05, TST-08, TST-09.
- `dmg-ui`: D-UI-1, D-UI-44, D-UI-54, D-UI-62, D-UI-67, D-UI-90 (Р-8 Ф3), DEBT-UI-45.
- Проект: D-OS-1, D-56, D-76 (C-DEBT-41 — новых `AsyncLocalStorage` нет), §9.1 `agents.md`.

## Документы

Срез `dmg-core` и `dmg-ui` не правит. Проект: `conductor/debt/code.md` (C-DEBT-58), `summary.md` трека (два списка и правка «было» Ф3) — orchestrator. `AGENTS.md`, `README.md`, `docs/backup.md` не затронуты: новых каталогов и переменных нет.

## Критерии приёмки

1. `bun run check` зелёный; тестов ≥ 3556 + новые, 0 fail; `arch:check` зелёный (C-DEBT-58 сверен, `UiCodeScanner` чист).
2. Тесты A–I зелёные: туда и обратно, сдвиг штампа в обоих случаях, «Экран уже закрыт.», пограничные строки, три команды при каждом механизме, порядок двух апдейтов, перезапуск, dev-чат.
3. `git diff <база> -- runners/u7-bot/tests/e2e runners/u7-bot/tests/ui/school-screens.story.test.ts platform ui domain` пуст, все e2e зелёные.
4. В `main.ts` нет `BotDispatcher`, `SchoolBridge`, `exits`; маршруты — через `LegacyBotRoutes`; grep `C-DEBT-58` в `runners/` пуст.
5. В `bot-transport.ts` добавлены только `dialogOf` и `open`; `controllers/**` не менялись.
6. В `conductor/debt/code.md` есть C-DEBT-58 и «Последний выданный ID: C-DEBT-58».
7. Аудит безопасности — без `error`.

Кандидат в чистку тестов (из отчёта `dmg-tech-lead`): `runners/u7-bot/tests/helpers/test-bot-transport.ts:296-298,637-641` — `dialogOf` через приведение к приватному полю; после Р-9 его можно взять у `BotTransport.dialogOf` (`dropSession` приведение ещё держит).

## Отчёты

### `dmg-test-designer` (Opus, `high`)

49 red-тестов A–I и мир `BridgeWorld` одним вызовом; прежние 1327 тестов раннера зелёные, падают только новые (нет модуля, метода или опции). Сверх задания — прототип моста в scratchpad: все 49 зелёные, подсунутые поломки (без общей очереди, одна очередь на все чаты, владелец и ключ передач по исходному апдейту, без делегата на якорь, `open` без `BotRequestContext`, `dialogOf` создаёт сессию) роняют свои тесты. Отклонения: E9 — «текст старому» командой `/help` (текст при якоре уходит беседе), порядок сверяется по `answerCallbackQuery`; H — на заглушке контроллера; F1 читает приватные `sessions`; E5 — выкатка эмулируется записью сессии и перезапуском.

### Автор 2a + 2b (`general-purpose`, Opus)

Один вызов вместо двух: прототип тест-дизайнера — черновик. Созданы `src/bridge/*` (9 файлов), `src/infra/legacy-bot-routes{,.types}.ts`; правки — два метода `BotTransport`, опция `createUiApp`, `exits`/`enter` у `OpenSchoolBot`, маршруты `main.ts` → `LegacyBotRoutes`, маркеры признака. Из прототипа взята логика, переделаны разбор апдейта (valibot вместо `Record<string, any>`), таблица выходов (вложенная карта, коды из констант), освобождение хвоста очереди, типы. Отклонения: `UpdateRoutes.isPrivate`/`updateId`; подмена dev — внутри слота очереди; файл типов маршрутов; параметры с `_`. Эскалация: маркер в `bot-transport.test.ts` вне «Места» — orchestrator включил тест в «Место» C-DEBT-58. Итог: 3605 pass.

### `dmg-security-auditor` (Sonnet, `high`) — `error` нет

Допуск мостом не меняется: передача — только для нажавшего, прежний хаб был открыт и гостю. `warn`: (1) передача, записанная на апдейте без личного `person`, не снимается и исполнилась бы на следующем личном апдейте — сейчас недостижимо (D-UI-62, фильтр личных чатов), защита держится на пакете; (2) нет тестов на ветку групп (`isPrivate`, мимо подмены и передач); (3) нет сквозных тестов чужой кнопки (ссылка другого собеседника, ручной `school:bridge:open:~<seq>`, нажатие в группе). `info`: ключи очереди и передач при подмене dev согласованы; `BotTransport.open` зовёт только диспетчер, код — из таблицы; `serializeError` в `LegacyBotRoutes` — перенос как есть.

### `dmg-reviewer` (Opus, `high`) — `error` нет

Все четыре отклонения автора приняты (`_`-параметры — minor). minor: нет теста ветки групп диспетчера; CODE-04 — ссылки на решения брифа и фазы в комментариях тестов и мира; параметры с `_` (TS позволяет опустить); TST-04 — четыре длинных теста, E9 «другой чат не ждёт» при регрессии зависает, а не падает. question: `src/infra` → `scripts/dev-persona` (type-only) — orchestrator: заменить структурным типом. Сверено без замечаний: перенос маршрутов `main.ts` дословный, в `BotTransport` только два метода, нет новых `AsyncLocalStorage`, D-OS-1, ERR-07, отсутствие взаимной блокировки очередей, ARC-12. Кандидат в машинную проверку: CODE-04 — `Р-\d+`, `Ф\d+` в комментариях (grep в `arch:check`).
