# Бриф среза: раннер — сборка `dmg-ui`, порты, хранилище бесед, вебхук (Ф4)

Фаза 4 трека `dmg-ui-school_20261118`. Закрывает ФР-11, ФР-12, ФР-14, ФР-20, критерий 7 (хранилище) и критерий 9. База — `c00bcf539`, `dmg-ui` `v0.3.1`, 3508 тестов (итог Ф3). Новая половина бота собирается в точке входа и проверяется на подставном порте. Апдейты по-прежнему принимает только старый механизм. Черновик — `dmg-tech-lead` (Opus, `high`); решения orchestrator — раздел «Открытые вопросы».

## Расхождения плана с кодом

1. **«Подмена личности dev для обоих механизмов в сыром апдейте» для старого механизма не годится.** Старый перехватчик меняет только `from.id` (`runners/u7-bot/scripts/dev-persona.ts:91-95`), а `BotTransport` шлёт по `from.id` через обёрнутый api (`infra/bot-transport.ts:226,258,329`). Если подменить и чат, ответы через `ctx.reply` уйдут в несуществующий чат персоны: `ctx.api` не обёрнут (`main.ts:179-181`). Старый путь не меняется; подмена `from` и `chat` — копией апдейта и только для половины `dmg-ui` (Р-9).
2. **`ensureRegisteredGuest` переиспользовать нельзя.** Функция (`ensure-registered.ts:31-60`) строит след через `requestTrace`, а тот берёт контекст старого механизма — `BotRequestContext` и `UiEventContext` (`core/dispatch-uc.ts:1,35-57`). Канал не импортирует файлы раннера вне `src/ui/` (D-OS-1, `scripts/ui-code-scanner.ts:13,102-120`). Регистрация на новой половине — новый класс (Р-6); на время перехода правила регистрации живут в двух местах — строка в долг моста Ф5.
3. **`allowed_updates` пакета шире нынешнего:** добавляется `chat_join_request`. Сейчас список в `main.ts:212-217`, в пакете — `node_modules/dmg-ui/packages/tg-bot/src/updates/telegram-updates.const.ts:27-33`. У старого механизма нет обработчика `chat_join_request`, grammy его пропустит; люди изменений не увидят.
4. **Форма порта `callers` у пакета другая.** Пакет ждёт `Result<Caller, DomainError>` (`dmg-ui/packages/core/src/server/server.types.ts:33-35`), резолвер приложения отдаёт вызывающего без `Result` (`platform/app/src/u7-caller-resolver.ts:44-56`). Нужна обёртка `ok(...)`, как в `tests/helpers/ui-chat-world.ts:132-135`.
5. **Сборка узлов уже продублирована в тестах Ф2** (`tests/helpers/ui-chat-world.ts:107-153`). Ф4 переводит этот мир на боевую сборку (Р-11, TST-08).
6. **У `TestApp` нет `school`** (`tests/helpers/test-app.ts:19-48`). Сведения о школе подаются сборке отдельным полем (Р-1).
7. **Посетитель (D-86) в следе беседы не нужен, долга нет.** След сигнала — `Trace.fromRequest({ requestId, channel: { name: app.channel } })` без `visitorId` (`chat-ui/src/conversation/conversations.ts:92-99`), так же след сессии (`core/src/server/ui-session.ts:126-134`) — решение пакета D-UI-62 (`node_modules/dmg-ui/docs/decisions.md:155`): «`visitorId` не нужен — гостей у беседы нет». В u7-school человек регистрируется до приёма (Р-6), каждый сигнал беседы исполняет `UserCaller`; лог операций получает uuid, Telegram ID в него не попадает — цель F-111/D-86 выполнена. Отсев повторов (D-56) ключуется по субъекту. Отличие от старого механизма: канал в логе операций — `dmg-ui-dialog`, а не `telegram` (строка в `summary.md`).

## Как сейчас → как станет

| Подпункт | Как сейчас | Как станет |
|---|---|---|
| Сборка | Узлы `dmg-ui` собраны только в тестовом мире (`ui-chat-world.ts:107-153`), в `main.ts` их нет | Класс `OpenSchoolBot` (`src/ui/bot/open-school-bot.ts`) по образцу `ExampleBot` (`node_modules/dmg-ui/examples/tg-bot/src/example-bot.ts:36-132`): `UiServer` + `ApiAppDispatch`, `TelegramMessenger`, `Conversations`, `TelegramUpdates`. `UiNotifier` и `TelegramMenu` не нужны: уведомлений в наборе нет, меню не публикуется (решение Ф2). `main.ts` собирает узел и закрывает его при остановке, апдейтов не подаёт (Р-12) |
| Адаптер Bot API | Нет | `GrammyBotApi implements BotApi` (`src/ui/bot/grammy-bot-api.ts`) — копия образца `examples/tg-bot/src/grammy-bot-api.ts:22-120`: восемь методов, вызов `api.raw.<метод>`, `GrammyError` → значение `{ ok: false, error_code, description, parameters? }`, прочий сбой — бросок с фиксированным текстом без причины (в `HttpError` бывает адрес с токеном) |
| Личность и собеседник | В тестах — `personOf`/`peerOf` (`ui-chat-world.ts:187-202`) | Класс `TelegramPeople`: `uuidOf(sender)` → `callers.resolveByTelegramId` → uuid у `UserCaller`, иначе `undefined`; нецифровой отправитель — `undefined` без вызова. `peerOf(uuid)` → `callers.resolve` → `String(user.view().telegramId)`, иначе `undefined` |
| Вызывающий | Обёртка в тестах | Литерал в сборке: `{ resolve: async (uuid, trace) => ok(await app.callers.resolve(uuid, trace)) }` |
| Место | `{ locale: 'ru-RU', timeZone: TEST_SCHOOL.timeZone }` в тестах | `{ locale: OPEN_SCHOOL_BOT_LOCALE, timeZone: school.timeZone }`; пояс — из `School` (`platform/app/src/school/school.ts:9,26`) |
| Регистрация гостя | `ensureRegisteredGuest` на `/start` и при входе в группу, только в старом механизме | Класс `TelegramGuests`, метод `register(update: unknown)`; вызывает `OpenSchoolBot.receive` до `TelegramUpdates.receive`. Из сырого апдейта — `message.from` или `callback_query.from` личного чата с `from.id === chat.id` и `!is_bot`. Человек найден — ничего; гость — `RegisterGuestUcDef` от имени бота-админа: имя `first_name.trim() \|\| 'друг'`, ник `username`. `TELEGRAM_ID_TAKEN` (гонка) — успех |
| Хранилище бесед | `MemoryConversationStore` в тестах | `FileConversationStore implements ConversationStore` (`src/ui/bot/file-conversation-store.ts`). Каталог `${DB_DIR}/conversations/open-school-bot/`, файл `<sha256(peer) hex>.json` (образец имени — `platform/app/src/infra/file-replay-store.ts:169-173`). Запись — во временный файл и `rename` (там же, `:150-151`). Нет файла — `undefined`; битый JSON — `null`: схема пакета его отвергнет, будет новая беседа и `warn` без данных (`conversations.ts:250-264`, `messenger-package.md:37`). Прочий сбой чтения — бросок: пакет пишет `error` и отвечает «Сейчас не получилось» (`conversations.ts:242`, `:363`). Каталог создаётся при первой записи |
| Бэкап | `backup.sh` берёт всё в `data/`, кроме `EXCLUDE` (`scripts/backup.sh:52-69`), — `data/bot/` уже входит | `data/conversations/` войдёт сам, скрипт не правится (Р-8). Временный файл, исчезнувший во время снимка, даёт только предупреждение «Пропущен» (`backup.sh:158-166`) |
| Вебхук | `setWebhook` без `secret_token` (`main.ts:229-231`), `webhookCallback(bot, 'bun')` без проверки заголовка (`main.ts:234-246`) | `WEBHOOK_SECRET` в `config.ts`. Класс `TelegramWebhook` (`src/infra/telegram-webhook.ts`): `install(api)` → `setWebhook(url, { secret_token, allowed_updates: [...TELEGRAM_ALLOWED_UPDATES] })`; `fetch(req, receive)` — 404 на чужой путь или метод, 401 без заголовка `X-Telegram-Bot-Api-Secret-Token` или с неверным, иначе запрос в `receive` (в Ф4 — обработчик grammy, в Ф5 — диспетчер) |
| id бота | grammy делает `getMe` сам и лениво: опрос — в `bot.start` (`main.ts:253`), вебхук — на первом апдейте | `await bot.init()` до запуска в обоих режимах, `bot.botInfo.id` → `OpenSchoolBot` |
| `allowed_updates` | Свой `ALLOWED_UPDATES` (`main.ts:212-217`) | `TELEGRAM_ALLOWED_UPDATES` из `dmg-ui/tg-bot` и в `bot.start`, и в `setWebhook`; свой список удаляется |
| Подмена dev | Прокси `wrapApi` перенаправляет вызов по первому числовому аргументу (`dev-persona.ts:105-121`); перехватчик меняет `from.id` (`:146-158`) | Старый путь не меняется. Для `dmg-ui` два новых метода панели: `substitute(update)` — копия апдейта, где при `from.id === dev` подменены `from.id` и `chat.id` (у `message` и `callback_query.message`); `wrapBotApi(api: BotApi): BotApi` — `chat_id` персоны уходит в dev-чат. Почему прежняя обёртка не работает: (1) `GrammyBotApi` зовёт `api.raw.*` с объектом (`grammy-bot-api.ts:34`), прокси пропускает не-функцию `raw` как есть (`dev-persona.ts:110`) — перенаправления нет; (2) `TelegramUpdates` принимает сигнал только при `from.id === chat.id` (D-UI-62), подмена одного `from` даёт отказ «чужой человек»; (3) беседа ключуется по `peer`, владелец сверяется (`conversations.ts:244`): без подмены чата смена персоны дала бы `foreign` |
| Посетитель в следе | `VisitorId` в `requestTrace` (`dispatch-uc.ts:43-52`, `main.ts:56`) | Не нужен (расхождение 7): ни долга, ни правки пакета |

## Границы

**Создаются (`runners/u7-bot/`):**
- `src/ui/bot/open-school-bot.ts`, `open-school-bot.types.ts` — сборка.
- `src/ui/bot/grammy-bot-api.ts` — адаптер порта.
- `src/ui/bot/telegram-people.ts`, `telegram-people.types.ts` — личность и собеседник.
- `src/ui/bot/telegram-guests.ts`, `telegram-guests.types.ts` — регистрация гостя.
- `src/ui/bot/file-conversation-store.ts` — хранилище.
- `src/infra/telegram-webhook.ts`, `telegram-webhook.types.ts` — вебхук; обслуживает оба механизма, поэтому вне канала.
- Тесты — раздел «Red-тесты».

**Правятся:**
- `src/ui/bot/open-school-bot.const.ts` — `OPEN_SCHOOL_BOT_LOCALE = 'ru-RU'`, `OPEN_SCHOOL_BOT_CONVERSATIONS = 'conversations/open-school-bot'`, имя гостя по умолчанию для `TelegramGuests` (импорт из `ensure-registered.ts` запрещён D-OS-1).
- `src/config.ts` — поле `webhookSecret` и строка в `loadConfig`; `src/config.test.ts`.
- `src/main.ts`:
  - `bot.init()` и id бота;
  - `GrammyBotApi`, в dev-режиме обёрнутый `wrapBotApi`;
  - сборка `OpenSchoolBot` и `close()` в `shutdown`;
  - `TELEGRAM_ALLOWED_UPDATES`;
  - `TelegramWebhook` (`install` и `fetch`);
  - `WEBHOOK_SECRET` обязателен при `BOT_MODE=webhook`, рядом с проверкой `WEBHOOK_URL` (`main.ts:223-225`).
- `scripts/dev-persona.ts` — `substitute`, `wrapBotApi`, класс `DevPersonaBotApi`, два метода в `DevPersonaPanel`; `scripts/dev-persona.test.ts`.
- `tests/helpers/ui-chat-world.ts` — переход на `OpenSchoolBot` (Р-11).
- `AGENTS.md:60` — `data/conversations/` в списке незащищённых: снимки бесед `dmg-ui`, файл на собеседника, имя — sha256, входит в бэкап.
- `README.md:81-84` — строка `WEBHOOK_SECRET=…  # обязателен для webhook`.

**Не трогать:**
- Старый механизм: `@u7-scl/core/ui`, `infra/bot-transport.ts`, `infra/json-bot-session-repo.ts`, `infra/short-id.ts`, `create-ui-app.ts`, `ensure-registered.ts`, `core/**`, `controllers/**`.
- В `main.ts`: строки сессий (`main.ts:92-95,108-117`), регистрация обработчиков (`main.ts:168-202`), перехватчик `/persona` (`main.ts:194`). Приём апдейтов — только старому механизму; `OpenSchoolBot.receive` в `main.ts` не вызывается.
- Все `tests/e2e/**` и `tests/ui/school-screens.story.test.ts` — без правок.
- `ui/open-school/**`, `platform/**`, `domain/**`, `scripts/backup.sh`, `docs/backup.md`, репо `dmg-ui` и `dmg-core`, `data/`.

**Вынужденные правки вокруг старого механизма** (по правилу трека — строкой):
- `main.ts` — `allowed_updates` из пакета (+`chat_join_request`);
- `main.ts` — секрет вебхука перед `webhookCallback`;
- `main.ts` — явный `getMe` при старте;
- `scripts/dev-persona.ts` — новые методы; `applyFrom`, `wrapApi` и перехватчик не меняются.

`BotTransport` не меняется.

## Решения брифа

- **Р-1. Сборка `OpenSchoolBot`** — по образцу `ExampleBot`, без сети и библиотеки: порт приходит параметром.
  ```ts
  type OpenSchoolBotSource = Pick<U7App, 'apiApp' | 'eventBus' | 'callers'>; // type-импорт @u7-scl/app
  type OpenSchoolBotSpec = {
    readonly app: OpenSchoolBotSource;
    readonly school: School;             // сведения и пояс; main — app.school, тесты — TEST_SCHOOL
    readonly api: BotApi;
    readonly bot: number;                // id бота из getMe
    readonly store: ConversationStore;
    readonly logger: ServerContext['logger'];
    readonly botAdminUuid: string;       // регистрация гостя от имени бота
    readonly observer?: UiObserver;      // по умолчанию — { record: () => {} }
    readonly requestIds?: () => string;  // тесты
    readonly epochs?: () => string;      // тесты
  };
  class OpenSchoolBot {
    constructor(spec: OpenSchoolBotSpec);
    receive(update: unknown): Promise<void>; // регистрация → TelegramUpdates.receive; не бросает (ERR-01), сбой — error с именем
    settled(): Promise<void>;
    close(): Promise<void>;
  }
  ```
  Точки входа — `OPEN_SCHOOL_BOT_ENTRY_POINTS`, коды — `OpenSchoolCodes.of(school)`, представления — `openSchoolBotViews`. Места под `exits` (Ф5) в спеке пока нет.
- **Р-2. `GrammyBotApi`** — копия образца без изменений смысла: `private static` для `call`, `refusal`, `wire`; `TRANSPORT_FAILURE` — фиксированный текст.
- **Р-3. `TelegramPeople`:**
  ```ts
  type PeopleCallers = Pick<U7CallerResolver, 'resolve' | 'resolveByTelegramId'>;
  class TelegramPeople {
    constructor(callers: PeopleCallers, channel: string);
    uuidOf(sender: string): Promise<string | undefined>;
    peerOf(uuid: string): Promise<string | undefined>;
  }
  ```
  След на вызов — `Trace.fromRequest({ requestId: crypto.randomUUID(), channel: { name: channel } })`, `channel` = `OpenSchoolBotAppDef.channel`. Кеша нет: на сигнал два чтения пользователя (регистрация и `people`) — допустимо.
- **Р-4. Вызывающий и место** — литералы внутри сборки, по одной строке (образец — `example-bot.ts:27-29`); отдельные классы не нужны.
- **Р-5. Без `UiNotifier` и `TelegramMenu`.** Уведомлений в наборе нет (`open-school-ui.set.ts`), меню не публикуется (решение Ф2). Появятся — с первым уведомлением.
- **Р-6. `TelegramGuests`:**
  ```ts
  type TelegramGuestsSpec = {
    readonly api: Pick<ApiApp<Identified>, 'dispatch'>;
    readonly callers: Pick<U7CallerResolver, 'resolve' | 'resolveByTelegramId'>;
    readonly botAdminUuid: string;
    readonly channel: string;
    readonly logger: ServerContext['logger'];
  };
  class TelegramGuests {
    constructor(spec: TelegramGuestsSpec);
    register(update: unknown): Promise<void>; // не бросает
  }
  ```
  Отправитель разбирается схемой valibot `looseObject`, только нужные поля: типам транспорта класс не верит, как пакет (D-UI-62). Вызывающий-админ — `callers.resolve(botAdminUuid)` при каждой регистрации (регистрация редкая, роль админа может смениться). Отказ UC, кроме `TELEGRAM_ID_TAKEN`, или бросок — `error` с кодом или именем ошибки, без id; апдейт всё равно идёт в `receive`, нажатию ответит пакет (`conversations.ts:206-212`). Задел на Ф7: регистрация из `chat_member` — тот же класс, новая ветка разбора.
- **Р-7. `FileConversationStore`:**
  ```ts
  class FileConversationStore implements ConversationStore {
    constructor(dir: string);
    load(peer: string): Promise<unknown>;                              // нет — undefined; битый JSON — null; иной сбой — бросок
    save(peer: string, snapshot: ConversationSnapshot): Promise<void>; // mkdir -p, `${file}.tmp` → rename
  }
  ```
  - Логгера нет: о битом снимке и о сбое пакет пишет сам, без данных.
  - Битый файл не копируется: это состояние экрана, а не данные домена; следующая запись его перезапишет.
  - Права — по `umask`, как у прочих файлов `data/`.
  - Ключ — sha256, не HMAC. Цель — безопасный путь (`messenger-package.md:91`); по telegramId файл находится — удобно поддержке; содержимое снимка — тоже данные человека, HMAC имени ничего не прячет.
- **Р-8. Бэкап.** `data/conversations/` входит в бэкап без правки `backup.sh`: снимок беседы — часть того, что видит человек, как `data/bot/sessions.json`. `docs/backup.md` перечисляет только исключения — правки нет.
- **Р-9. Подмена dev** — в `scripts/dev-persona.ts`, вне прод-пути (динамический импорт, `main.ts:102-106`).
  ```ts
  class DevPersonaSwitch { …; substitute(update: unknown): unknown } // structuredClone; меняет message.from/chat, callback_query.from/message.chat при from.id === dev
  class DevPersonaBotApi implements BotApi { constructor(api: BotApi, redirects: ReadonlyMap<number, number>) } // chat_id персоны → dev-чат в sendMessage, editMessageText, editMessageReplyMarkup; прочие — как есть
  interface DevPersonaPanel { …; substitute(update: unknown): unknown; wrapBotApi(api: BotApi): BotApi }
  ```
  В Ф4 `main.ts` оборачивает порт (`wrapBotApi`); `substitute` вызывает диспетчер Ф5 на ветке `dmg-ui`, в Ф4 — только тест сборки. Номера сообщений в dev-чате общие у всех персон: беседа персоны правит то, что сама отправила в dev-чат.
- **Р-10. `TelegramWebhook`:**
  ```ts
  type TelegramWebhookSpec = { readonly url: string; readonly path: string; readonly secret: string; readonly logger: Logger };
  type WebhookApi = Pick<Api, 'setWebhook'>; // grammy
  class TelegramWebhook {
    constructor(spec: TelegramWebhookSpec); // пустой секрет — бросок
    install(api: WebhookApi): Promise<void>;
    fetch(req: Request, receive: (req: Request) => Promise<Response>): Promise<Response>;
  }
  ```
  - Сравнение: sha256 обеих строк, затем `timingSafeEqual` — время не зависит ни от содержимого, ни от длины.
  - Отказ: `401` без тела-подсказки, запись `info` (источник `webhook`, `meta: { reason: 'missing' | 'mismatch' }`) без значений. `warn` ушёл бы через `TelegramLogger` админам (`infra/logger/telegram-logger.ts:35`), поток поддельных запросов залил бы им чат.
  - Проверка заголовка — своя, без `secretToken` grammy: одна проверка, тестируется без библиотеки.
- **Р-11. Тестовый мир — на боевой сборке.** `UiChatWorld` собирает `OpenSchoolBot` поверх `MemoryBotApi` и `MemoryConversationStore`, со счётчиками `requestIds` и `epochs` и `MemoryUiObserver`. Сценарии `school-screens.story.test.ts` не правятся. Сборка одна (TST-08).
- **Р-12. `main.ts` собирает узел в Ф4.** Ошибки сборки (`Conversations`, `TelegramUpdates`, проверка `bot`) видны при старте; в Ф5 останется подать апдейты. Подписок и записей на диск сборка не делает: каталог бесед создаётся при первой записи.
- **Р-13. Конфигурация секрета.**
  - `webhookSecret: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{1,256}$/, 'WEBHOOK_SECRET: 1–256 знаков A–Z, a–z, 0–9, _ и -')))` — формат Bot API; пустая строка из окружения — «не задано» (`env.WEBHOOK_SECRET || undefined`).
  - Обязателен при `webhook` — проверка в `main.ts`, рядом с `WEBHOOK_URL`.
  - Проверено: при отказе разбора Bun печатает `ValiError` со свёрнутым `issues: [[Object ...]]`, значение не выводится.
- **Р-14. Имена** — по `conductor/architecture/naming.md` («Канал — в раннере») и D-OS-1: файлы в kebab-case, типы — в `*.types.ts`, члены классов — `private` (CODE-02), константы — в `open-school-bot.const.ts`.

## Шаги

0. **Orchestrator:** база — `bun run check`, число тестов (ожидается 3508).
1. **`dmg-test-designer`** (Sonnet) — все red-тесты одним вызовом (раздел ниже). Для новых классов красный — «модуль не найден», это допустимо. Прежние тесты остаются зелёными.
2. **Автор** (`general-purpose`, Sonnet) — два вызова, каждый со своим гейтом:
   - **2a. Хранилище, адаптер, порты, сборка:** `FileConversationStore`, `GrammyBotApi`, `TelegramPeople`, `TelegramGuests`, `OpenSchoolBot`, константы, `UiChatWorld` (Р-1…Р-8, Р-11); строка в `AGENTS.md`. Зелёные: C, D, E, F, G1–G3, G5 и `school-screens.story.test.ts`.
   - **2b. Вебхук, точка входа, подмена dev:** `config.ts`, `TelegramWebhook`, `main.ts` (Р-10, Р-12, Р-13), `scripts/dev-persona.ts` (Р-9), `README.md`. Зелёные: A, B, H, G4.

   Выжимка правил в промпт автора:
   - D-OS-1: канал `src/ui/` не импортирует `@u7-scl/core`, `@u7-scl/bot` и файлы раннера вне `src/ui/`; `dmg-ui` — только по входам (D-UI-1).
   - ARC-09: окружение читает только `main.ts`.
   - CODE-02: `private`, без `#`. CODE-04: комментарии только по делу.
   - ERR-07: в логе нет токена, секрета, id людей, `chat_id`, текстов, `callback_data`; ошибка — по имени или коду.
   - Входы `receive` и `register` не бросают.
   - Простые типы, типы — в `*.types.ts`; ООП, классы с API.
   - Старый механизм не трогать (раздел «Границы»); e2e не править.
   - Тесты пишут только во временные каталоги, `data/` не трогать.
   - `bun run check` целиком перед отчётом.
3. **Гейт** — orchestrator.
4. **Аудит** — `dmg-security-auditor` (Sonnet, `high`), задел ниже.
5. **Отчёт `dmg-data-keeper`** — задел ниже.
6. **Ревью** — `dmg-reviewer` (Sonnet); правки; коммит.

Если 2a тяжела для одного вызова — разделить на «хранилище» (C, G2, G3) и «адаптер, порты, сборка» (D, E, F, G1, G5).

## Сохраняемое поведение

- `data/bot/sessions.json` и `short-ids.json` читаются и пишутся как раньше: `JsonBotSessionRepo`, `BotTransport.restore` и `main.ts:92-117` не меняются.
- Старый путь подмены dev — `applyFrom`, `wrapApi`, `/persona`, приветствие (`main.ts:258-267`) — как был; `scripts/dev-persona.test.ts:19-170` без правок.
- `/start`, команды, нажатия, события групп идут старому механизму (`main.ts:168-202`).
- Все e2e зелёные без правок; `school-screens.story.test.ts` — без правок, на новой сборке.
- Тестов, закрепляющих состав, нет: grep `ALLOWED_UPDATES|allowed_updates|conversations` по `*.test.ts` пуст; списки `EXCLUDE` бэкапа и каталоги `data/` тестами не закреплены. Граф: новые классы узлов не добавляют, `scripts/open-school.graph.test.ts` (190/248) не меняется.

## Red-тесты

Подставные порты: `MemoryBotApi`, `TestUpdates` (`dmg-ui/tg-bot/testing`), `MemoryLogger` (`dmg-core/testing`), `createTestApp` (`tests/helpers/test-app.ts`). Беседы в сценариях — `FileConversationStore` на `${fixtures.dbDir}/conversations/open-school-bot`: временная копия, её удаляет `cleanup`.

**A. `src/infra/telegram-webhook.test.ts`** (новый, подставной `receive` с журналом):
1. POST на путь без заголовка → 401, `receive` не вызван.
2. Неверный заголовок той же длины и другой длины → 401, не вызван.
3. Верный → ответ `receive`, вызван один раз.
4. Чужой путь, GET → 404, не вызван.
5. `install` → `setWebhook(url, { secret_token, allowed_updates: [...TELEGRAM_ALLOWED_UPDATES] })` (подставной объект).
6. Пустой секрет → бросок при сборке.
7. Запись отказа без секрета и без присланного значения (ни в тексте, ни в `meta`).

**B. `src/config.test.ts`** (дополнить): `WEBHOOK_SECRET` читается; неверный формат — бросок, в `message` нет значения; не задан или пуст — `undefined`.

**C. `src/ui/bot/file-conversation-store.test.ts`** (новый, `mkdtemp`):
1. `save` → `load` новым экземпляром на том же каталоге — тот же снимок.
2. Нет файла → `undefined`, каталог не создан.
3. Битый JSON → `null`, без броска.
4. Собеседника нет в имени файла: `readdir` — одно имя `<64 hex>.json`, в нём нет `peer`.
5. `peer = '../x'` → файл внутри каталога.
6. После `save` нет `*.tmp`; повторный `save` перезаписывает.

**D. `src/ui/bot/grammy-bot-api.test.ts`** (новый, `Bun.serve` на `127.0.0.1:0`, `new Api('1:TEST', { apiRoot })`):
1. Успех → `{ ok: true, result }`.
2. 400 и 429 с `retry_after` → значение-отказ с полями из ответа.
3. Сервер недоступен → бросок с фиксированным текстом, без токена.

**E. `src/ui/bot/telegram-people.test.ts`** (новый, подставные `callers`): известный → uuid; гость → `undefined`; `'abc'` → `undefined` без вызова; `peerOf` известного → `String(telegramId)`; неизвестный → `undefined`.

**F. `src/ui/bot/telegram-guests.test.ts`** (новый; на `createTestApp`; отказ UC — подставной `dispatch`):
1. Незнакомый, текст в личном чате → пользователь есть, имя `Тест`.
2. Незнакомый, нажатие → тоже зарегистрирован.
3. Знакомый → `registerGuest` не вызван.
4. Пустой `first_name` → `друг`; `username` → ник.
5. Группа, `from.id ≠ chat.id`, `is_bot` → ничего.
6. Апдейт не по схеме → ничего, без броска.
7. `TELEGRAM_ID_TAKEN` → без записи об ошибке.
8. Иной отказ → `error` без telegramId, без броска.

**G. `tests/ui/open-school-bot.story.test.ts`** (новый, сборка `OpenSchoolBot`):
1. **Незнакомый человек зарегистрирован до приёма:** `/start` от telegramId вне мира → `resolveByTelegramId` даёт `UserCaller`, хаб — `sendMessage` в его чат.
2. **Беседа после пересборки на тех же файлах:** `/start` → хаб; `close()`; новый `OpenSchoolBot` на том же каталоге и том же `MemoryBotApi`; «Отзывы» прежнего сообщения → `editMessageText` того же `message_id`, без «Экран уже закрыт.».
3. **Битый файл:** в `<sha256(peer)>.json` мусор → `/start` → хаб, `warn` о снимке, `error` нет; файл снова валидный JSON.
4. **Апдейт dev-чата с персоной:** `DevPersonaSwitch(DEV)` на персоне мира; сборка на `wrapBotApi(MemoryBotApi)`; `receive(substitute(text(DEV, '/start')))` → `sendMessage.chat_id === DEV`, файл беседы — по собеседнику-персоне; нажатие в dev-чате (`substitute(press(DEV, …))`) → правка в dev-чате.
5. **Лог без данных:** после G1 записи `MemoryLogger` не содержат telegramId, текста хаба, токена.

**H. `scripts/dev-persona.test.ts`** (дополнить):
1. `substitute`: `message` и `callback_query` от dev → `from.id` и `chat.id` персоны; чужой отправитель — без изменений; исходный апдейт не изменён.
2. `wrapBotApi`: `sendMessage`, `editMessageText`, `editMessageReplyMarkup` с `chat_id` персоны → dev-чат; чужой `chat_id` и `answerCallbackQuery` — как есть.

Ожидаемо около +45 тестов. Сценарии `ensure-registered.test.ts` на время перехода повторяются в F: правила живут в двух местах до удаления старой регистрации — строка в долг моста Ф5 (TST-08 допускает на переходе).

## Внешние зависимости

- `dmg-ui` (входы, D-UI-1):
  - `dmg-ui/chat-ui`: `Conversations`, тип `ConversationStore`, `ConversationSnapshot`;
  - `dmg-ui/server`: `UiServer`, `ApiAppDispatch`, `PersonPlaces`, `ServerContext`;
  - `dmg-ui/tg-bot`: `TelegramMessenger`, `TelegramUpdates`, `TELEGRAM_ALLOWED_UPDATES`, типы `BotApi*`;
  - `dmg-ui`: `UiObserver`;
  - тестовые: `MemoryBotApi`, `TestUpdates`, `MemoryConversationStore`, `MemoryUiObserver`.
- Домен: `@u7-scl/domain/user/contract` — `UserModuleDef`, `RegisterGuestUcDef` (`callers: ['user']`, политика `canRegisterGuest`, `domain/src/user/user/uc/register-guest.uc.ts:14-35`), `UserErrors`.
- Корень сборки: тип `U7App`, `U7CallerResolver`, `School` из `@u7-scl/app`.
- Набор UI: `OpenSchoolCodes`.
- Библиотека: `grammy` (`Api`, `GrammyError`) — уже в зависимостях раннера. Новых npm-зависимостей нет, связи `dependsOn` не меняются.

## Открытые вопросы

**Стратегических нет.**

**Очевидные — решены orchestrator** (вопрос → решение → как переиграть):
1. Собирать ли узел в `main.ts` уже в Ф4 → да (Р-12), без приёма → дёшево (убрать сборку).
2. Входит ли `data/conversations/` в бэкап → да, без правки скрипта (Р-8) → дёшево (строка в `EXCLUDE`).
3. Имя файла беседы — sha256 или HMAC → sha256 (Р-7) → дёшево до релиза (данных нет).
4. Уровень записи об отказе вебхука → `info` (Р-10) → дёшево.
5. `chat_join_request` в `allowed_updates` уже сейчас → да, старый механизм его не обрабатывает → дёшево.
6. Посетитель в следе → ни долга, ни правки пакета (D-UI-62, расхождение 7) → дёшево.
7. Повтор правил регистрации гостя → строка в долг моста Ф5; погашение — удаление `ensure-registered.ts` со старым механизмом → дёшево.
8. Подмена dev для старого механизма → без изменений (расхождение 1) → дёшево.

## Для Ф5

- Вход половины `dmg-ui` — `OpenSchoolBot.receive(update)`. Диспетчер ставится приёмником в `TelegramWebhook.fetch` и в опрос.
- `exits` (порт Ф3) добавляется в `OpenSchoolBotSpec` и передаётся в `Conversations`; в Ф4 места в спеке нет.
- Подмена dev: на ветке `dmg-ui` диспетчер подаёт `devPanel.substitute(update)`, старой ветке — исходный апдейт (его подменяет перехватчик grammy). Если диспетчеру для правила «чей апдейт» нужен telegramId персоны (ожидающий ввод старого), он берёт его из подменённой копии.
- В запись долга моста — двойная регистрация гостя (`ensure-registered.ts` и `TelegramGuests`) и два чтения пользователя на сигнал.
- Подмена dev: `DevPersonaBotApi` не перенаправляет `banChatMember`, `unbanChatMember`, `approveChatJoinRequest`, `setMyCommands` (`user_id` персоны, `scope.chat_id`) — дополнить, если диспетчер подаёт новой половине апдейты групп (аудит S-8).
- Риск, не действие Ф4: `requestId` сигнала беседы случайный (`conversations.ts:92-99`), отсев повторов D-56 повторную доставку команды `dmg-ui` не ловит — ловит только `seen` снимка, окно сбоя — DEBT-UI-18 пакета. Экраны школы только читают — влияния нет; важно для следующих контроллеров с командами.

## Требования к логам (ERR-07)

- Ни токена, ни `WEBHOOK_SECRET`, ни присланного заголовка.
- Ни telegramId, `chat_id`, uuid людей, имён, ников, текстов, `callback_data`, путей файлов бесед (в пути — хеш собеседника).
- Ошибки — по имени (`error.name`) или коду домена.
- Записи пакета — без данных по контракту (`messenger-package.md:94`, `telegram.md:156`).
- Прежние строки `main.ts` (адрес вебхука `main.ts:232` — без секрета) не меняются.

## Задел для аудита безопасности (`dmg-security-auditor`)

- **Вебхук:** проверка до разбора тела; сравнение не зависит от времени и длины (хеши и `timingSafeEqual`); 401 без подсказок, 404 на прочее; секрет не попадает в лог, ответ или адрес; `setWebhook` задаёт секрет на каждом старте; сервер слушает `127.0.0.1` (`main.ts:237`); предложение — предел тела `Bun.serve` (`maxRequestBodySize`); опрос порт не открывает.
- **Конфигурация:** формат секрета; отказ разбора не печатает значение (проверено на Bun 1.4.4 — `issues` свёрнуты); сбой `getMe` или `setWebhook` не печатает токен.
- **Личность и собеседник:** `people` вызывается только для сигнала, прошедшего `from.id === chat.id` (D-UI-62); `peers` обратен `people` (тот же пользователь); регистрация — только личный чат, не бот, от имени `BOT_ADMIN_UUID`, политика UC не ослаблена; имя и ник из Telegram попадают в домен только через схему UC.
- **Подмена dev** — только при `DEV_TELEGRAM_ID` и не в `production` (`main.ts:103`), код в `scripts/`; `DevPersonaBotApi` перенаправляет только `chat_id` персон из белого списка.
- **Хранилище:** путь — только `<dir>/<64 hex>.json`, обхода нет; `tmp` и `rename` в одном каталоге (одна ФС); права — `umask`, решить, достаточно ли; битый файл даёт новую беседу без падения и без содержимого в логе; снимки с данными людей попадают в бэкап (как `sessions.json`).
- **Логи:** grep новых файлов по `logger.*` и `throw new Error(` — без данных; транспортный сбой адаптера — фиксированный текст.

## Задел для `dmg-data-keeper`

- `git diff <база> -- runners/u7-bot/src/infra/{json-bot-session-repo,bot-transport,short-id}.ts` пуст.
- В `main.ts` строки сессий и `restore` (`:92-95,108-117`) не изменились.
- Ключи сессий старого механизма прежние: подмена dev старого пути не менялась.
- Новый каталог `data/conversations/open-school-bot/` с `data/bot/` не пересекается; в Ф4 на живых данных он не создаётся (приёма нет, `mkdir` — при первой записи).
- `backup.sh` и `docs/backup.md` не менялись; каталог войдёт в снимок сам, восстановление прежнее.
- Тесты пишут только во временные каталоги.
- `chat_join_request` в данные не пишет: обработчика нет.

## Правила (ID)

- `dmg-core`: ARC-08, ARC-09, CODE-01, CODE-02, CODE-04, ERR-06, ERR-07, TST-04, TST-05, TST-08, TST-09.
- `dmg-ui`: D-UI-1, D-UI-43, D-UI-45, D-UI-61, D-UI-62, D-UI-68, D-UI-90 (Ф5), TG-05; гайды `telegram.md` §2–3, §12 (`:17,28-30,36-43,184-193`), `messenger-package.md` §2, §3, §8 (`:28,37,89-95`).
- Проект: D-OS-1, D-56 (отсев повторов), D-86/F-111 (посетитель), §9.1 `agents.md`.

## Документы

Срез `dmg-core` и `dmg-ui` не правит. Проект: `AGENTS.md:60` (каталог бесед), `README.md:81-84` (`WEBHOOK_SECRET`). `docs/backup.md` не затронут.

## Критерии приёмки

1. `bun run check` зелёный; тестов ≥ 3508 + новые, 0 fail; `arch:check` зелёный (`UiCodeScanner`: канал не импортирует прежний UI и файлы вне `src/ui/`).
2. Тесты A–H зелёные: вебхук без заголовка и с неверным — 401 без вызова приёмника (критерий 9); беседа после пересборки; битый файл — новая беседа (критерий 7, хранилище); собеседника нет в имени; незнакомый зарегистрирован до приёма; dev-чат.
3. `sessions.json` и `short-ids.json` — как раньше (дифф из задела `dmg-data-keeper` пуст).
4. `git diff <база> -- runners/u7-bot/tests/e2e runners/u7-bot/tests/ui/school-screens.story.test.ts` пуст, все e2e зелёные.
5. В `main.ts` нет `ALLOWED_UPDATES`, есть `TELEGRAM_ALLOWED_UPDATES`; `OpenSchoolBot.receive` вне тестов не вызывается (grep); обработчики `main.ts:196-202` прежние.
6. Логи по разделу ERR-07 — тесты A7 и G5 зелёные, grep новых файлов чист.
7. `AGENTS.md` перечисляет `data/conversations/`, `README.md` — `WEBHOOK_SECRET`; `runners/u7-bot/package.json` не менялся.
8. Аудит безопасности и отчёт `dmg-data-keeper` — без `error`.

## Решения orchestrator

- **Тест регистрации гостя — в `tests/ui/telegram-guests.test.ts`** (эскалация автора 2a): из `src/ui/bot/` он выходил к `tests/helpers/test-app` относительным путём, `UiCodeScanner` (D-OS-1) это запрещает. Сканер не ослаблен.
- **Тест A2:** значение заголовка «другой длины» — ASCII (`-extra`): кириллица в HTTP-заголовке невалидна, `new Request` бросал до вызова `TelegramWebhook`.
- **Строка лога вебхука с адресом возвращена:** автор 2b убрал адрес, бриф велел строку не менять; секрета в адресе нет.
- **Повтор правил регистрации** — запись `T-DEBT-16` в `conductor/debt/tests.md`; в долг моста Ф5 — двойная регистрация (`ensure-registered.ts` и `TelegramGuests`).

## Отчёты

### Автор 2a (`general-purpose`, Sonnet)

Сделаны `FileConversationStore`, `GrammyBotApi`, `TelegramPeople`, `TelegramGuests`, `OpenSchoolBot`, константы, `UiChatWorld` на боевой сборке, строка `AGENTS.md`. Зелёные C, D, E, F, G1–G3, G5, `school-screens.story.test.ts`. Отклонений нет; эскалация — импорт теста гостя за `src/ui/` (решение выше).

### Автор 2b (`general-purpose`, Sonnet)

Сделаны `webhookSecret` в `config.ts`, `TelegramWebhook`, правки `main.ts` (`bot.init()`, `GrammyBotApi` с `wrapBotApi` в dev, сборка `OpenSchoolBot` и `close()`, `TELEGRAM_ALLOWED_UPDATES`, `install`/`fetch` вебхука, обязательный `WEBHOOK_SECRET`), `substitute` и `DevPersonaBotApi` в `scripts/dev-persona.ts`, строка `README.md`. Эскалация — кириллица в тесте A2 (решение выше). Итог фазы до правок: 3552 pass, 0 fail.

### `dmg-data-keeper` (Sonnet) — `warn`

Записи не теряются, миграция не нужна. `json-bot-session-repo`, `bot-transport`, `short-id` не менялись; строки сессий и `restore` в `main.ts` прежние; старый путь подмены dev не менялся. `data/conversations/open-school-bot/` не пересекается с `data/bot/`, в Ф4 на проде не создаётся (`mkdir` только в `save`, `receive` не вызывается); входит в бэкап без правки скрипта. `warn`: при `BOT_MODE=webhook` без `WEBHOOK_SECRET` бот не стартует — задать переменную на сервере до выкатки (расклад релиза). Для Ф5 — тест «снимок беседы старой версии схемы → разбор», когда снимки пойдут на прод.

### `dmg-security-auditor` (Sonnet, `high`) — `error` нет

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| S-1 | `main.ts:123`, `:243-251` | сетевой сбой `getMe`/`setWebhook` на старте печатает адрес с токеном (Bun выводит `HttpError.error`) | warn | исправлено |
| S-2 | `main.ts:240-244` | webhook без `WEBHOOK_SECRET` не стартует — задать до выкатки | info | расклад релиза |
| S-3 | `main.ts:257-260` | у `Bun.serve` нет `maxRequestBodySize` (умолчание 128 МБ) | warn | исправлено (1 МБ) |
| S-4 | `telegram-webhook.ts:43` | поток 401 раздувает лог (`info`, только `reason`) | info | оставлено: содержимое безопасно, сервер за прокси на `127.0.0.1` |
| S-5 | `file-conversation-store.ts:30-33` | права по `umask`, как у `data/bot/` | info | оставлено: паритет с прочими файлами `data/`, сужение — вместе со всем `data/` |
| S-6 | `file-conversation-store.ts:31-33` | фиксированное имя `.tmp`, без `fsync` | info | оставлено: пакет сериализует беседу в очереди собеседника; пустой файл после сбоя питания читается как новая беседа |
| S-7 | `telegram-people.ts:17` | `Number` длинной цифровой строки округляется | info | исправлено (`Number.isSafeInteger`) |
| S-8 | `dev-persona.ts:190-215` | `DevPersonaBotApi` не перенаправляет `banChatMember`, `unbanChatMember`, `approveChatJoinRequest`, `setMyCommands` | info | в Ф5 (раздел «Для Ф5») |

### `dmg-reviewer` (Sonnet) — `error` нет

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| — | `grammy-bot-api.ts:28` | мёртвый `GrammyBotApi.fromToken` | warn | исправлено |
| CODE-04 | `main.ts:~121` | комментарий «апдейты пока не подаются» привязан к стадии перехода | info | исправлено (комментарий убран) |
| — | `dev-persona.ts:~150` | тип `DevPersonaUpdate` не в `*.types.ts` | info | оставлено: файл `scripts/` и прежде держал типы внутри |
| TST-08 | 3 теста | uuid бота-админа литералом в трёх тестах | info | оставлено: тестовые данные |
| ERR-07 | `file-conversation-store.ts:30` | `.tmp` остаётся при сбое `writeFile` | info | оставлено: следующий `save` перезапишет, `load` не читает |

Кандидат в чистку тестов — `T-DEBT-16`.
