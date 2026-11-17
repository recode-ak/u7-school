# Бриф Ф8: f8-tg-dialog — `tg-bot`: порт Bot API и диалог

Репо: `~/dev/tools/dmg/dmg-ui`, база `49cab64`. Базовая линия: `bun run check` зелёный, 1763 pass, 14 снимков, smoke ok. Закрывает ФР-13 и критерии 9 (кроме отключённой кнопки — она в Ф10) и 5 на Telegram. Первый настоящий потребитель `chat-ui`.

Образцы:
- форма брифа — Ф7 (`f7-community.md`);
- порт и возможности — `packages/chat-ui/src/messenger/messenger.types.ts:128-157`, `capabilities-schema.ts`;
- подставной мессенджер с журналом — `MemoryMessenger` (`packages/chat-ui/testing/messengers/memory-messenger.ts`, D-UI-40);
- страж и подгонка — `LimitedMessenger` (`limited-messenger.ts`), `MessageFit` (`message-fit.ts`);
- узел бесед и его входы — `Conversations` (`conversations.ts:105-121`, `:206-226`, `:369-373`);
- исполнитель внешнего входа «не бросает, лог без данных» — `Communities` (`community/communities.ts`), `ConversationLog`;
- сторис — `packages/chat-ui/testing/conversation-story.test.ts`;
- сценарии нынешнего бота (источник, а не устройство; u7-school, только чтение) — `runners/u7-bot/src/main.ts:168-212`, `infra/bot-transport.ts:268-296, 720-797`, `core/visitor-id.ts`, `ensure-registered.ts`.

Черновик — `dmg-tech-lead`, решения — orchestrator. Фаза на Opus.

## Границы

- **Меняем (`packages/tg-bot`):**
  - `src/bot-api/` — `bot-api.types.ts`: порт `BotApi` и подмножество типов Bot API; `bot-api-failure.ts`: разбор отказа;
  - `src/messenger/` — `telegram-text.ts`, `telegram-keyboard.ts`, `telegram-messenger.ts`, `telegram.const.ts` (возможности, тексты, пределы);
  - `src/updates/` — `telegram-update.schema.ts`, `telegram-signals.ts`, `telegram-updates.ts`, `telegram-updates.types.ts`;
  - `src/telegram-log.ts`, `src/index.ts`; тесты рядом;
  - новый `testing/`: `index.ts`, `bot-api/memory-bot-api.ts` (с `.types.ts` и `.test.ts`), `updates/test-updates.ts`, `telegram-story.test.ts`.
- **Меняем (репо):**
  - `package.json` — `exports` `./tg-bot/testing`; зависимостей не прибавляется;
  - `checks/package-manifest.test.ts`, `checks/package-manifest.chat-ui.test.ts:77-81`, `scripts/consumer-smoke.sh:63,74`;
  - новая проверка глобалов сети (Т17) в `checks/`;
  - документы — раздел «Решения пакета и документы».
- **Не трогаем:**
  - `packages/core` (правка ядра не ожидается);
  - `packages/chat-ui` — только по шагу R («возврат по находкам») с записью `D-UI-N` и тестом в `chat-ui`;
  - `acceptance/`, 14 снимков, код u7-school.
- **Не делаем (границы фаз):**
  - сигналы и операции группы (`chat_member`, `my_chat_member`, `chat_join_request` → `Communities`, `BotApi` для ban/unban/approve), точки входа по таблице и граф `TG` — Ф9;
  - отключённая кнопка, `style`, `date_time`, представление под Telegram — Ф10;
  - `grammy`, адаптер порта на библиотеке, `examples/` — Ф11;
  - гайд «Telegram» — Ф12.

## Решения брифа

### 1. Модель

- Пакет исполняет `MessengerPort` поверх узкого порта `BotApi` и переводит апдейт в `ConversationSignal`. Политики диалога в нём нет.
- Библиотеку и сеть даёт проект: реализацию `BotApi` и подачу апдейтов в `TelegramUpdates.receive(update: unknown)`.
- Диалог — только личный чат: апдейт вне личного чата сигнала беседы не даёт. Нажатие вне личного чата получает ответ без исполнения.
- Главные инварианты безопасности фазы:
  - личность — только `from` апдейта через `people` проекта;
  - собеседник — только целое положительное `chat.id` личного чата, совпадающее с `from.id`;
  - на каждое нажатие — ровно один ответ (исключение — повтор `update_id`, О4).

### 2. Порт `BotApi` (`bot-api/bot-api.types.ts`) — простые типы, по С1

```
BotApiResult<T> = { ok: true; result: T }
               | { ok: false; error_code: number; description: string;
                   parameters?: { retry_after?: number } }
BotApi = {
  sendMessage(p: SendMessageParams): Promise<BotApiResult<unknown>>;
  editMessageText(p: EditMessageTextParams): Promise<BotApiResult<unknown>>;
  editMessageReplyMarkup(p: EditMessageReplyMarkupParams): Promise<BotApiResult<unknown>>;
  answerCallbackQuery(p: AnswerCallbackQueryParams): Promise<BotApiResult<unknown>>;
}
```

- Параметры — JSON Bot API как есть (snake_case), подмножество полей: `chat_id: number`, `text`, `entities`, `reply_markup`, `link_preview_options`, `message_id`, `callback_query_id`. `parse_mode` в типах нет.
- `result` — `unknown`: пакет сверяет его схемой (`message_id` — целое) и не верит транспорту.
- Отказ Bot API — значение; бросок порта — сбой транспорта: пакет ловит его и пишет имя ошибки.
- Ф9 добавит методы группы тем же образом.

### 3. `TelegramMessenger implements MessengerPort`

**Сборка:** `new TelegramMessenger({ api: BotApi, logger })`. Методы не бросают (ERR-01): недоставка — `Delivery`.

**Собеседник.** `peer` должен быть строкой целого положительного числа, безопасного для JS. Иначе — `rejected` без вызова API и `error` без данных. Отрицательный id (группа) и `@username` (канал) в диалог не пускаются: неверный ответ `peers` не отправит экран в публичный канал.

**Текст (`TelegramText`).** `FormattedText` → `{ text, entities }`:
- `text` — `PlainText.of`, к которому применён `toWellFormed()`: одиночный суррогат становится U+FFFD, длина в UTF-16 та же;
- смещения и длины — единицы UTF-16 (`string.length`);
- соответствие стилей: `bold→bold`, `italic→italic`, `strike→strikethrough`, `code→code`, `codeBlock→pre`, `quote→blockquote` (один на непрерывную серию фрагментов с цитатой), ссылка — `text_link{url}`;
- строчные стили и ссылка ставятся на каждый фрагмент отдельно, без склейки серий. Так две сущности либо не пересекаются, либо одна целиком внутри другой — правило вложенности Bot API;
- `code` внутри `quote` отбрасывается (Т7);
- адрес ссылки — только схемы `http`, `https`, `tg`; иначе остаётся текст без ссылки (Т8);
- текст пуст или из одних пробелов — заглушка `TELEGRAM_TEXTS.empty` (Т6).

**Клавиатура (`TelegramKeyboard`).**
- Вариант → кнопка `{ text: label, callback_data: ref }`, по одной в строке (Т4).
- `callback_data` длиннее 64 байт UTF-8 — `rejected` без вызова API и `error`. Ссылки беседы — `[a-z0-9]` до 16 знаков (`conversation.const.ts:25,31`); проверка в байтах — страховка, `MessageFit.checkRefs` меряет знаки (`message-fit.ts:70`).

**Операции:**
- `show` и `notify` — `sendMessage`: `link_preview_options: { is_disabled: true }` (Т9); `reply_markup` — только если варианты есть; handle — `String(message_id)`.
- `update`:
  - `editMessageText` того же `message_id`; без вариантов — явная `{ inline_keyboard: [] }`; итог — `{ handle, edited: true }`;
  - отказ «message is not modified» — тоже `edited: true`;
  - любой иной 400 или handle не число — откат: `sendMessage`, итог `{ новый handle, edited: false }` (прежнее сообщение уводит сама беседа, `conversation-output.ts:196-199`);
  - 403, 429, 5xx и бросок — недоставка без отката.
- `retire`:
  - без `chosen` — `editMessageReplyMarkup` без разметки (клавиатура снята);
  - с `chosen` — `editMessageText`: прежний текст и строка `TELEGRAM_TEXTS.chosen` с подписью нажатого (по `ref` из `message.options`), без клавиатуры;
  - строка не влезает в 4096 — только снятие клавиатуры (Т5);
  - «not modified» — `ok`.
- `answer` — `answerCallbackQuery({ callback_query_id: press, text? })` без `show_alert` (Т10); `peer` не используется.

**Отказы (`BotApiFailure`)** — Т13:

| Ответ | Итог |
|---|---|
| 403 | `blocked` |
| 429 | `unavailable`, без повтора (DEBT-UI-26) |
| ≥ 500 и бросок порта | `unavailable` |
| 400 «message is not modified» (подстрока без учёта регистра) | «то же», только у правок |
| прочий 400 | `rejected` (у `update` — откат) |
| `result` не по схеме | `unavailable` и `error` |

**Возможности (`TELEGRAM_CAPABILITIES`)** — Т3:

```
name 'telegram', kinds ['text'], edit true,
text { 4096, 'utf16' }, textWithOptions { 4096, 'utf16' },
options { max 100, label { 64, 'utf16' }, ref 64 },
pressAnswer { 200, 'utf16' }, form false,
initiative { kind: 'afterContact' },
community { signals: [], operations: [] }   // О5; Ф9 объявит
```

### 4. Апдейты: `TelegramUpdates` и `TelegramSignals`

**Сборка:**
```
new TelegramUpdates({
  conversations: { receive(s: ConversationSignal): Promise<void> },
  messenger: TelegramMessenger,
  logger,
})
```
`receive(update: unknown): Promise<void>` не бросает (ERR-01).

**Разбор.** `TelegramUpdateSchema` (valibot, `looseObject`) читает только нужные поля. Не по схеме — `warn` без данных. Если читается строковый `callback_query.id`, нажатию всё равно уходит ответ.

**`TelegramSignals`** — чистый перевод «апдейт → сигнал или отказ с причиной»:
- `id = String(update_id)`, `peer = String(chat.id)`, `sender = String(from.id)`;
- допуск: `chat.type === 'private'`, `from` есть, `from.id === chat.id`;
- `message.text`, начинающийся сущностью `bot_command` со смещением 0 (`/имя[@бот] [параметр]`), — по Т11:
  - `/start [p]` → `enter{ entry: 'start', param? }`; параметр — `[A-Za-z0-9_-]{1,64}`, иначе вход без параметра;
  - `/cancel` → `cancel`, `/back` → `back`;
  - прочая `/x` → `enter{ entry: 'x' }`: незнакомое имя беседа встретит заметкой «Такого входа нет.» (`conversation.ts:286-295`, `hasOwn`);
- прочий `message.text` → `text`;
- вложения → `attachment` (Т12): `photo` (самый крупный) → `image`, `document` → `file`, `audio`/`voice` → `audio`, `video`/`animation`/`video_note` → `video`; `handle` — `file_id`; стикер, место, контакт — ничего;
- `callback_query` → `press{ ref: data, press: id }`. Нет `message` (инлайн-режим), нет `data`, чат не личный, `from.id ≠ chat.id` — сигнала нет, ответ без текста;
- `edited_message`, `channel_post`, апдейты групп и `my_chat_member`/`chat_member`/`chat_join_request` — ничего, без записи (О1).

**Лог (`TelegramLog`, источник `tg-bot`):** в `meta` — `messenger`, вид апдейта, причина отказа, метод Bot API, `error_code`, имя ошибки; `description` — по Т14. Нет id чата, человека, сообщения, нажатия, текста, `file_id`, `callback_data` (ERR-07).

### 5. Личность и след (О2)

- `sender = String(from.id)` — непрозрачная строка. uuid даёт только `people` проекта (`conversations.ts:207`); владельца беседы сверяет `chat-ui` (`:213-219`).
- След сигнала — `Trace.fromRequest({ requestId, channel: { name } })` (`conversations.ts:93-99`): id Telegram в нём нет вовсе, личность в лог операций идёт uuid-ом вызывающего. `visitorId` — только для гостя; гостей у беседы нет: без личности сигнал не исполняется (`conversations.ts:207-211`).
- Тест закрепляет: в записях лога операций и логгера нет строк `from.id`/`chat.id`.

### 6. Подставной порт `MemoryBotApi` и вход `dmg-ui/tg-bot/testing`

- `MemoryBotApi implements BotApi` — образец `MemoryMessenger`.
- Журнал вызовов: метод и параметры как есть. `message_id` растёт в каждом чате.
- Ведёт себя как Bot API:
  - правка неизвестного `message_id` — 400 «message to edit not found»;
  - правка тем же текстом, `entities` и разметкой — 400 «message is not modified»;
  - `failNext({ error_code, description })`; `throwNext()` — бросок транспорта.
- Вид чата `chat(chatId)` — строки «текст, сущности, клавиатура, число правок».
- Вход `dmg-ui/tg-bot/testing` (зарезервирован D-UI-34): `MemoryBotApi`, `TestUpdates` (построитель апдейтов с растущим `update_id`), типы журнала.
- Зона сканера импортов `packages/tg-bot/testing` уже есть (`checks/core-import-scanner.ts:256-279`).

### 7. Сторис на Telegram (Т15, Т16)

`packages/tg-bot/testing/telegram-story.test.ts`:
- сборка — `ExampleApp`, `UiServer`, `UiNotifier`, `Conversations` с `TelegramMessenger` на `MemoryBotApi`, `TelegramUpdates`; приложение — `ExampleDialogAppDef` и `exampleDialogViews` (Т21);
- шаги учебной сторис идут апдейтами;
- проверки — в терминах Telegram: сущности, кнопки-ссылки, правка, ответ на нажатие, уведомление. Лог операций домена не перепроверяется (TST-08): это делает `conversation-story.test.ts`.

### 8. Без библиотеки и сети

- Импорты: зона `packages/tg-bot/src` уже не пускает `grammy`, `node:*`, встроенные модули (`core-import-scanner.ts:240-253`; тест `core-import-scanner.chat-ui.test.ts:117-160`).
- Глобальный `fetch` импортом не ловится. Новая проверка (Т17): в `packages/tg-bot/src` (кроме `.test.ts`) нет `fetch`, `WebSocket`, `XMLHttpRequest`, `EventSource`, `Bun`, `process`. Красная фикстура и ноль нарушений на репо.

### 9. `chat-ui` и ядро

- Нужное публично: `MessengerPort`, `Delivery`, `Message`, `FormattedText`, `TextStyle`, `PlainText`, `MessengerCapabilitiesSchema`, `ConversationSignal`, `Conversations`, `MemoryConversationStore` (`packages/chat-ui/src/index.ts`); `ok`/`err` — `dmg-core`.
- Известных правок контракта нет: пустой текст решается на стороне Telegram (Т6), повтор нажатия — О4, DEBT-UI-18 — по С2.
- Шаг R — для находок red-тестов A2.

## Шаги

Коммит — на каждый шаг автора; red-тесты шага входят в коммит автора. Гейт `bun run check` запускает orchestrator. `dmg-test-designer` вызывается перед каждым авторским шагом (A1→B, A2→C); комплект красный только до своего автора. Авторы — `general-purpose` (Opus) с выжимкой правил.

1. **A1 — `dmg-test-designer`: текст, клавиатура, отказы, мессенджер, возможности, подставной порт** (сценарии 1–22). Красные — только новые; 1763 прежних и 14 снимков зелёные.
2. **B — автор: порт и мессенджер** (задача плана «Порт Bot API, подставной порт, возможности Telegram»):
   - `bot-api/*`, `messenger/*`, `telegram-log.ts`;
   - `testing/bot-api/*`, `testing/index.ts`;
   - `exports` `./tg-bot/testing`, `src/index.ts`; `package-manifest*.test.ts`; `consumer-smoke.sh` (девять входов, у `tg-bot` нет флага «может быть пустым»);
   - D-UI-61, D-UI-63; уточнить D-UI-34; README, `llms.txt`; `bun run smoke git+file://$PWD#<sha>`.
3. **A2 — `dmg-test-designer`: апдейты, личность, сторис, перезапуск, сеть** (сценарии 23–38).
4. **C — автор: апдейты и диалог** (задача плана «Мессенджер Telegram — …, апдейт в сигнал, личность»):
   - `updates/*`, `TestUpdates`, сторис;
   - проверка глобалов сети и строка в `rules.md` («Проверки репо»);
   - D-UI-62; `debt.md`: DEBT-UI-26 и DEBT-UI-18 по С2;
   - README, `llms.txt`; smoke.
5. **R — возврат в `chat-ui` по находкам** (задача плана): red-тест A2 или C упёрся в контракт `chat-ui` — стоп, эскалация orchestrator. Затем — запись `D-UI-N`, правка `chat-ui` отдельным коммитом с тестом в `chat-ui`, а не обход в `tg-bot`. Сюда же — С2-A, если выбран. Нет находок — шаг пустой, это пишется в отчёт.
6. **D — `dmg-security-auditor` (Opus):** диапазон `49cab64..<C>`, фокус — «Безопасность» ниже.
7. **E — `dmg-reviewer` (Opus)**, затем F — правки по ревью и аудиту.

Правка `packages/core` — стоп и эскалация.

**Безопасность (для аудита):**
- личность — только `from` через `people`; `from.id === chat.id`, только личный чат;
- `peer` — целое положительное, иначе без вызова API (канал или группа по ошибке `peers`);
- на каждое нажатие — один ответ, в том числе при отказе `tg-bot`;
- `parse_mode` нет нигде, строки собеседника — как есть (сущности, не разметка);
- схемы ссылок; `callback_data` ≤ 64 байт; одиночный суррогат;
- апдейт сверяется схемой; `receive` не бросает;
- лог без данных; `description` Bot API — по Т14;
- id Telegram нет в следе и логе операций.

## Red-тесты (для `dmg-test-designer`)

Файлы:
- `packages/tg-bot/src/messenger/telegram-text.test.ts`, `telegram-keyboard.test.ts`, `telegram-messenger.test.ts`;
- `src/bot-api/bot-api-failure.test.ts`;
- `src/updates/telegram-signals.test.ts`, `telegram-updates.test.ts`;
- `testing/bot-api/memory-bot-api.test.ts`, `testing/telegram-story.test.ts`;
- `checks/package-manifest.test.ts`, `checks/package-manifest.chat-ui.test.ts`;
- новый `checks/<проверка глобалов>.test.ts`.

Логгер — `MemoryLogger`, шина — `AwaitingBus` (`dmg-core/testing`), без таймеров (TST-04). Сцены отказов Bot API — через `MemoryBotApi.failNext`, не через собственные заглушки.

**A1 — текст, клавиатура, отказы, мессенджер, возможности, подставной порт**
1. «`text` — видимый текст (`PlainText`); стили → `bold`, `italic`, `strikethrough`, `code`, `pre`, `blockquote`, ссылка → `text_link{url}`».
2. «смещения в UTF-16 с составными символами: семья с ZWJ, флаг, тон кожи, `é`, астральный символ; для каждой сущности `text.slice(offset, offset + length)` равен тексту фрагмента».
3. «одиночный суррогат → U+FFFD, смещения следующих сущностей прежние».
4. «вложенность: любые две сущности не пересекаются или одна внутри другой; цитата из нескольких фрагментов — один `blockquote`; строчный код в цитате — без `code`» (Т7).
5. «ссылка `javascript:`, относительная, пустая — текст без `text_link`; `http`, `https`, `tg` — с ним».
6. «строка `*_[]()~\`>#+-=|{}.!\\<&` уходит как есть; `parse_mode` нет ни в одном вызове».
7. «текст пуст или из пробелов, варианты есть — заглушка; сущностей нет».
8. «клавиатура: по кнопке в строке, `text` — подпись, `callback_data` — ссылка; без вариантов у `show` разметки нет, у `update` — `{ inline_keyboard: [] }`».
9. «`callback_data` длиннее 64 байт — `rejected`, API не вызван, `error` без данных».
10. «`peer` не целое положительное (`-100…`, `@chan`, `1.5`, `''`) — `rejected`, API не вызван».
11. «`show`/`notify` → `sendMessage` с `chat_id` числом, `link_preview_options.is_disabled`; handle — `String(message_id)`».
12. «`update` → `editMessageText` того же `message_id`: `edited: true`, handle прежний».
13. «`update`, ответ „message is not modified“ — `ok`, `edited: true`, `sendMessage` не вызван».
14. «`update`, иной 400 или handle не число — `sendMessage`, `edited: false`, новый handle».
15. «отказы: 403 → `blocked`; 429 → `unavailable`, вызов один; 5xx → `unavailable`; 400 у `show` → `rejected`; бросок порта → `unavailable` и `error` с именем ошибки; `result` без `message_id` → `unavailable` и `error`; ни один метод не бросает».
16. «`retire` без `chosen` → `editMessageReplyMarkup` без разметки; с `chosen` → `editMessageText` с прежним текстом и строкой выбора, без клавиатуры; строка не влезает в 4096 — только снятие клавиатуры; „not modified“ — `ok`».
17. «`answer` → `answerCallbackQuery` с `callback_query_id` и текстом, без `show_alert`; без текста — без поля `text`; 400 — `rejected`, не бросок».
18. «`TELEGRAM_CAPABILITIES` проходят `MessengerCapabilitiesSchema`; значения — по п. 3; `new Conversations` с ними собирается (`Conversation.assertFits`)».
19. «лог `tg-bot` без данных: ни одна запись не содержит id чата, `message_id`, id нажатия, текста, `callback_data`» (ERR-07).
20. `memory-bot-api.test.ts`: «`message_id` растёт в чате; правка неизвестного — 400 „message to edit not found“; правка тем же — 400 „message is not modified“; `failNext`, `throwNext`; `chat()` — строки с правками».
21. `package-manifest.test.ts`: «ключи `exports` — плюс `./tg-bot/testing`»; `package-manifest.chat-ui.test.ts`: «состав `dmg-ui/tg-bot`: `BotApiFailure`?, `TELEGRAM_CAPABILITIES`, `TelegramMessenger`, …» (точный список — допущение для автора B), «состав `dmg-ui/tg-bot/testing`: `MemoryBotApi`, `TestUpdates`».
22. «страж `chat-ui` перед портом: текст 5000 UTF-16 приходит в `sendMessage` обрезанным до 4096 (через `Conversations`)» — одна сквозная сцена, сам страж не перепроверяется (TST-08).

**A2 — апдейты, личность, сторис, перезапуск, сеть** (номера продолжают)

23. «личный текст → `text{ id: String(update_id), peer: String(chat.id), sender: String(from.id) }`».
24. «команды: `/start` → `enter start`; `/start abc_1` → с `param`; параметр длиннее 64 или с чужими знаками — без `param`; `/assigned` → `enter assigned`; `/x@bot` → `x`; `/cancel` → `cancel`; `/back` → `back`; `/nope` → `enter nope`; текст `/` без сущности `bot_command` — `text`».
25. «нажатие → `press{ ref: data, press: callback_query.id }`».
26. «вложения: фото (самое крупное) → `image`, документ → `file`, голос и аудио → `audio`, видео, анимация, кружок → `video`; стикер, место — сигнала нет».
27. «сообщение не в личном чате (группа, супергруппа, канал) — сигнала нет, API не вызван».
28. **«нажатие чужого чата не исполняется»:** нажатие в группе — сигнала нет, `answerCallbackQuery` ровно один раз без текста.
29. **«нажатие чужого человека не исполняется»:** личный чат, `from.id ≠ chat.id` — сигнала нет, один ответ.
30. «нажатие без `message` (`inline_message_id`) или без `data` — сигнала нет, один ответ».
31. «`edited_message`, `channel_post`, `my_chat_member`, `chat_member`, `chat_join_request` — ничего, записей лога нет» (О1).
32. «апдейт не по схеме (не объект, нет `update_id`, `from` не объект, числа строками) — сигнала нет, `warn` без данных, `receive` не бросает; у такого нажатия читается `id` — ответ есть».
33. «`conversations.receive` бросает — `receive` не бросает, `error` с именем ошибки».
34. **Сторис на Telegram** (A и B, по шагам учебной сторис `conversation-story.test.ts` 0–10):
    - на каждое нажатие ровно один `answerCallbackQuery` с его id;
    - каждая кнопка несёт `callback_data`, равную ссылке, ≤ 64 байт; за всю сторис ни одна не повторяется;
    - «Дальше» правит то же сообщение (`editMessageText`, тот же `message_id`);
    - повторное нажатие прежней «Дальше» — ответ с текстом «Экран уже закрыт.»;
    - имя задачи со знаками разметки уходит как есть, с сущностями без смещения;
    - у B уведомления — `sendMessage` в его чат с кнопкой «Назначенные мне»;
    - ушедший экран — клавиатура снята, строка выбора с подписью нажатого.
35. **Перезапуск (критерий 5 на Telegram):** после шагов сторис узел бесед закрыт (`close`), собраны новые `Conversations` и `TelegramUpdates` на том же `MemoryConversationStore` и `MemoryBotApi`; нажатие кнопки прежнего экрана исполнено, сообщение поправлено на месте; `callback_data` новых кнопок не совпадают с прежними. Вытеснение по пределу — в `chat-ui` (`ref-table.test.ts`), здесь не дублируется (О8).
36. «личность непрозрачна: в записях лога операций (`oplogRecords`) и логгера сторис нет строк `from.id` и `chat.id`; вызывающий — uuid; `trace.channel` без `visitorId`».
37. «глобалы сети: фикстура `packages/tg-bot/src/x.ts` с `fetch(`, `new WebSocket`, `Bun.`, `process.env` — по нарушению; `.test.ts` и `testing/` не проверяются; на реальном репо — ноль».
38. «`receive` двух апдейтов разных собеседников не ждёт друг друга» — не пишется: это `PeerQueues` `chat-ui` (TST-08). Номер оставлен как пометка.

## Было → станет

| Было | Станет |
|---|---|
| `packages/tg-bot/src/index.ts` — `export {}` | `BotApi` (тип), `TelegramMessenger`, `TelegramUpdates`, `TELEGRAM_CAPABILITIES`, типы спек |
| вход `dmg-ui/tg-bot` пуст (`package-manifest.chat-ui.test.ts:77-81`), `tg-bot/testing` зарезервирован (D-UI-34) | девять входов; `dmg-ui/tg-bot/testing` — `MemoryBotApi`, `TestUpdates` |
| сторис — только на двух подставных мессенджерах | плюс сторис на подставном порту Bot API |
| зона импортов `tg-bot/src` без `grammy` и `node:*` | плюс проверка глобалов сети |
| `smoke`: `tg-bot` «может быть пустым» | пустым быть не может |
| `chat-ui`, ядро | без изменений (или шаг R с `D-UI-N`) |

## Сохраняемое поведение

- 14 снимков байт в байт (`git diff 49cab64 -- packages/chat-ui/testing/example/__snapshots__` пуст); `packages/core` без изменений; `chat-ui` — только по шагу R.
- Сторис `chat-ui` и приёмка «одна сторис — два канала» зелёные, не правятся.
- Тесты, закрепляющие состав:
  - `checks/package-manifest.test.ts:12-22` — ключи `exports` (плюс `./tg-bot/testing`); `:110-131` — пример с `./tg-bot`, не меняется;
  - `checks/package-manifest.chat-ui.test.ts:77-81` — «пустой каркас» → состав входов `tg-bot` и `tg-bot/testing`;
  - `scripts/consumer-smoke.sh:55-82` — девять входов;
  - `checks/core-import-scanner.chat-ui.test.ts:117-160, 209-245` — зоны `tg-bot` не меняются;
  - `checks/core-import-scanner.layout.test.ts:21-22, 54` — раскладка `src/`/`testing/`;
  - `checks/core-import-scanner.test.ts:271` — ноль на реальном `packages/tg-bot`;
  - `checks/package-directions.test.ts:138-140` — `tg-bot` → ядро и `chat-ui`;
  - `checks/rule-catalog.test.ts` — новые `D-UI-N` в коде и `decisions.md`;
  - `TrackReferenceScanner` — в коде и документах без номеров фаз, «брифа», `С`/`Т`-N, «u7-school»;
  - `DocsLinkChecker`.
- Сценарии нынешнего бота (источник, не устройство):
  - только личные чаты (`main.ts:168`);
  - ответ на каждое нажатие, отказ — всплывающим ответом (`bot-transport.ts:268-296, 792-797`);
  - `callback_data` ≤ 64 байт — отказ до отправки (`:782-790`);
  - правка с тем же текстом даёт «message is not modified» (`step-view.ts:111-115`);
  - id Telegram не идёт в лог операций (`visitor-id.ts`);
  - регистрация гостя с именем до UI (`ensure-registered.ts`) — О3;
  - `chat_member` только с явным `allowed_updates` (`main.ts:204-212`) — Ф9 и Ф11.

## Внешние зависимости

- `dmg-ui/chat-ui`: `MessengerPort`, `MessengerCapabilities`, `Delivery`, `Updated`, `MessageHandle`, `Message`, `MessageOption`, `FormattedText`, `TextStyle`, `PlainText`, `MessengerCapabilitiesSchema`, `ConversationSignal`, `Conversations`, `MemoryConversationStore`.
- `dmg-core`: `ok`, `err`, `Result`; `valibot`.
- Тесты: `dmg-ui/chat-ui/testing` (`ExampleDialogAppDef`, `exampleDialogViews`); `dmg-ui/server` (`UiServer`, `UiNotifier`, `ApiAppDispatch`, `PersonPlaces`); `dmg-ui/testing` (`ExampleUiSetDef`, `exampleCodes`, `MemoryUiObserver`); `dmg-ui/testing/fixtures` (`oplogRecords`, `T0`); `dmg-core/testing` (`AwaitingBus`, `MemoryLogger`, `testUuid`, `useTempDir`); `dmg-core/testing/example` (`ExampleApp`).
- Проект (Ф11, веха школы):
  - реализация `BotApi` на библиотеке: отказ библиотеки (`GrammyError`) → `{ ok: false, … }`;
  - подача апдейтов в `receive`, `allowed_updates`;
  - `people`/`peers` — `String(from.id)` ↔ uuid;
  - регистрация незнакомого — до пакета (О3).
- Bot API (сверка 2026-11-17, 10.4) — подтверждено и не подтверждено:

| Факт | Источник | Как ведёт себя пакет |
|---|---|---|
| `entities` вместо `parse_mode`; смещения в UTF-16 | подтверждено | п. 3 |
| текст 1–4096 «после разбора сущностей»; ответ 0–200 | подтверждено, единица не названа | `utf16` — самая строгая из мер для не-BMP |
| `callback_data` 1–64 байта | подтверждено | ссылка `[a-z0-9]` ≤ 16; проверка байтов |
| ответ на каждое нажатие обязателен | подтверждено | п. 1, 4 |
| `update_id` — для отсева повторов | подтверждено | `id` сигнала |
| правка — только с инлайн-клавиатурой; 48 ч — только бизнес-сообщения не от бота | подтверждено | О7 |
| «message is not modified» | **не подтверждено** (есть в нынешнем боте) | распознаётся по подстроке; не распознано — откат новым сообщением: видимый дубль, а не потеря |
| число кнопок | **не подтверждено** | 100; больше отвергнет — `rejected`, `error`, место прежнее |
| длина подписи кнопки | **не подтверждено** | 64 UTF-16, обрезает страж |
| `answerCallbackQuery` дословно, срок ответа | **не подтверждено** | ответ — последняя операция сигнала (`conversation.ts:182-195`); поздний — `rejected`, `warn` |
| код внутри цитаты | **не подтверждено** (правило вложенности не сверено) | `code` в цитате отбрасывается (Т7) |
| пустая `inline_keyboard` в правке снимает клавиатуру | **не подтверждено** | передаётся явно; проверка — чек-лист Ф11 |
| обрезка пробелов сервером и смещения | **не подтверждено** | риск; чек-лист Ф11 |

## Решения пакета и документы

`docs/decisions.md`, после D-UI-60 (последний выданный):
- **D-UI-61. Пакет Telegram: узкий порт Bot API и мессенджер.**
  - Порт — методы Bot API с JSON как есть, отказ — значение (С1).
  - Перевод текста в `entities`: UTF-16, вложенность, схемы ссылок, суррогаты, заглушка пустого текста.
  - Клавиатура — по кнопке в строке, `callback_data` — ссылка; `peer` — целое положительное.
  - Правка с откатом, «not modified», уход экрана со строкой выбора, разбор отказов.
  - Возможности и допущения (таблица «не подтверждено»).
  - *Отвергнуто:* `parse_mode`/MarkdownV2 (экранирование), порт в форме библиотеки, повтор по `retry_after` в пакете.
- **D-UI-62. Апдейт Telegram → сигнал беседы.**
  - Только личный чат и `from.id === chat.id`; ответ на каждое нажатие, в том числе на отказ пакета.
  - Команды (`start` с параметром, `cancel`, `back`, прочие — вход по имени); вложения; схема апдейта.
  - `update_id` — `id`; личность — `String(from.id)` через `people`, в следе её нет (О2).
  - Апдейты групп сигналом беседы не становятся — сообщество отдельным решением, без ссылки на фазу (`TrackReferenceScanner`).
- **D-UI-63. Подставной порт Bot API** — `MemoryBotApi` и `TestUpdates` во входе `dmg-ui/tg-bot/testing`, как D-UI-40.
- Уточнить D-UI-34: `tg-bot` не каркас, входов девять.
- `debt.md` («Последний выданный ID» — по новым):
  - **DEBT-UI-26** — Место: `telegram-messenger.ts`, `bot-api-failure.ts`. Суть: 429 → `unavailable` без повтора по `retry_after`, показ теряется (место прежнее, следующий показ его поправит). Триггер: потери показа под нагрузкой. Погашает: очередь отправки с `retry_after`;
  - DEBT-UI-18 — по С2 (B: уточнить «Погашает»; A: удалить).
- `docs/reference/rules.md` — строка новой проверки глобалов в «Проверки репо».
- `README.md:51` (строка `dmg-ui/tg-bot`), счёт входов; `llms.txt` — `packages/tg-bot`.
- Гайды «Пакет мессенджера» и «Telegram» — Ф12; `channel-package.md` в Ф8 не правится.

## Открытые вопросы

Ориентир переигрывания — как в Ф7: «дёшево» — одна-две правки одного класса и тестов; «средне» — форма и несколько тестов; «дорого» — формы, на которые опираются Ф9–Ф11 и веха школы.

**Решения (2026-11-17):** С1 — **A** (orchestrator, очевидное: типы и подставной порт без строк, привязки к библиотеке нет, цена — адаптер проекта); С2 — **B** (herald `q_n7tx431dsk`: решено по таймауту, затем подтверждено ответом Нурболата; текущее положение, переход к A позже добавляется без переделки). О1–О9 подтверждены. Т1–Т21 приняты; Т14 — B, аудит сверяет, что в `description` нет данных собеседника. Сверх черновика: DEBT-UI-19 («Погашает: пакет мессенджера») в Ф8 не гасится — у Telegram очередь собеседника та же; «Погашает» уточнить: предел очереди в `chat-ui`, триггер — веха школы (шаг C, `debt.md`).

### Стратегические (для Нурболата)

- **С1. Как проект подключает Telegram к пакету (форма порта).**
  - Ситуация: пакет не ходит в сеть. Кто-то снаружи (проект с библиотекой `grammy` или простым `fetch`) отправляет сообщения в Telegram по просьбе пакета. Выбираем, как выглядит эта «розетка».
  - **A (рекомендую): по методу на каждую нужную операцию Telegram** (`sendMessage`, `editMessageText`, …); параметры и ответ — ровно как в документации Telegram. Ошибка Telegram — ответ «не получилось, код такой-то», а не падение. Последствия: в типе виден весь узкий набор, к которому пакет обращается; подставной порт в тестах типизирован; проекту — адаптер строк на 15 (поймать ошибку библиотеки и вернуть её значением). Ф9 добавит три метода группы.
  - **B: один общий метод «вызвать метод X с параметрами Y».** Проекту проще (`fetch` — три строки), но пакет теряет типы, а подставной порт разбирает имена методов строками.
  - **C: порт в форме библиотеки `grammy`.** Проекту проще всего, но пакет привязан к одной библиотеке, и её типы просачиваются внутрь.
  - Переиграть: дёшево до тега `v0.2.0` (тип порта, подставной порт, адаптер примера Ф11); средне после вехи школы.
- **С2. Повтор действия после сбоя (DEBT-UI-18).**
  - Ситуация: человек нажал «Выполнить», задача выполнилась, а сервер упал до записи беседы. Telegram пришлёт то же нажатие ещё раз, и действие исполнится второй раз (например, вторая задача «Хлеб»). Долг пакета говорит: погасит пакет мессенджера — у Telegram есть номер апдейта, по нему платформа могла бы узнать повтор.
  - **A: гасить в Ф8.** `chat-ui` строит id запроса из номера апдейта (с именем мессенджера и приложения, чтобы два бота не путались). Цена: правка контракта `chat-ui` (`requestIds` получает сигнал), доказательство «один сигнал — не больше одной команды» по всем путям беседы (иначе вторая команда сигнала получит отказ «запрос уже принят»), тесты. Работает, только если хранилище отсева платформы переживает перезапуск (у школы `data/replay` переживает).
  - **B (рекомендую): оставить долг, уточнить запись.** Номер апдейта есть, но «одна команда на сигнал» не доказана; триггер — веха школы или первый замеченный дубль. Ф8 остаётся в рамках плана.
  - **C: гасить только в `tg-bot`** — подменой `requestIds` со стороны проекта. Ломает «один след на сигнал» без правки `chat-ui`; не рекомендую.
  - Последствие B: редкий дубль действия после падения процесса остаётся до вехи школы.
  - Переиграть B→A: средне (контракт `chat-ui`, доказательство, тесты), без данных и выкатки; до тега — дешевле.

### Очевидные — решить по рекомендации

- **О1. (очевидный — решить по рекомендации)** Диалог только в личном чате. Апдейты групп и `my_chat_member`, `chat_member`, `chat_join_request` в Ф8 игнорируются без записи. Ветка маршрутизации закладывается, перевод в `CommunitySignal`, `Communities.receive`, методы группы `BotApi` и возможности сообщества — Ф9, по плану. Указания ревью Ф7 исполняются там: отсев раздельный сам собой (сигнал беседы и сигнал сообщества — разные узлы), сырой порт, `String(...)`.
- **О2. (очевидный — решить по рекомендации)** «Личность в следе непрозрачна» выполняется так: id Telegram в след не идёт вовсе, uuid — вызывающим. `visitorId` не нужен: гостей у беседы нет.
- **О3. (очевидный — решить по рекомендации)** Незнакомый отправитель. Пакет не меняется: без личности сигнал не исполняется, нажатию — ответ (`conversations.ts:207-211`). Регистрация гостя с именем (как `ensure-registered.ts`) — в адаптере проекта до `receive`, на вехе школы. Хук с данными Telegram в пакете не заводится.
- **О4. (очевидный — решить по рекомендации)** Повтор `update_id` нажатия ответа не получает (`conversation.ts:184`, `conversations.ts:185`): `id` попадает в отсев снимка только после полной обработки, а она включает ответ. Правки `chat-ui` нет.
- **О5. (очевидный — решить по рекомендации)** `community` в возможностях Telegram — пустые списки до Ф9: CH-03 честно запрещает сообщество приложению Telegram.
- **О6. (очевидный — решить по рекомендации)** Новых зависимостей нет: типы Bot API — своё подмножество, `grammy` — Ф11.
- **О7. (очевидный — решить по рекомендации)** Ограничение 48 ч на правку из рисков Ф4 (`f4-policies.md:637`) к сообщениям бота не относится. Откат правки по любому 400 покрывает и его.
- **О8. (очевидный — решить по рекомендации)** Критерий 5 на Telegram — круг «перезапуск» (сценарий 35). Неповтор после вытеснения — свойство таблицы ссылок `chat-ui`, а `callback_data` равна ссылке (сценарий 34): сцена вытеснения не дублируется (TST-08).
- **О9. (очевидный — решить по рекомендации)** `language_code` апдейта в сигнал не идёт: место личности даёт `PersonPlaces` проекта (риск Ф3). Поле добавится аддитивно, если понадобится.

### Тактические

- **Т1.** Порядок «порт и мессенджер (B) → апдейты (C)»: сторис на C опирается на готовый мессенджер.
- **Т2.** Имена: `BotApi`, `BotApiResult`, `BotApiFailure`, `TelegramText`, `TelegramKeyboard`, `TelegramMessenger`, `TelegramSignals`, `TelegramUpdates`, `TelegramLog`, `TELEGRAM_CAPABILITIES`, `TELEGRAM_TEXTS`, `MemoryBotApi`, `TestUpdates`. Префикс `Telegram`, не `Tg`: в `tg-bot` слова мессенджера разрешены, полное имя читается без пакета.
- **Т3.** Числа возможностей — п. 3. Неподтверждённое — по таблице «Внешние зависимости»; за Ф11 — чек-лист.
- **Т4.** По кнопке в строке. A (рекомендую) — просто и читаемо на телефоне; B — упаковка по длине подписей; C — раскладку задаёт представление под Telegram (Ф10). Переиграть дёшево: один класс.
- **Т5.** Ушедший экран — видно человеку. A (рекомендую) — клавиатура снята, строка «выбрано: <подпись>», как в нынешнем боте (`CHOICE_MARKER`, `bot-transport.ts:715`); B — только снять клавиатуру; C — ждать отключённой кнопки Ф10. Ф10 заменит A отключённой кнопкой.
- **Т6.** Пустой текст при вариантах. A (рекомендую) — заглушка в `tg-bot` (требование Telegram, правки `chat-ui` нет); B — `chat-ui` гарантирует непустой текст (правка `ConversationOutput.blank`, `conversation-output.ts:261-263`; шаг R).
- **Т7.** Код в цитате: A (рекомендую) — отбросить `code` (доставка важнее стиля); B — оставить, при отказе Telegram — `rejected`. Сверить в чек-листе Ф11, тогда переиграть.
- **Т8.** Схемы ссылок `http`, `https`, `tg`; прочее — текст без ссылки.
- **Т9.** Предпросмотр ссылок выключен у всех сообщений; «богатые» — следующий трек.
- **Т10.** Ответ на нажатие — всплывающая подсказка (`show_alert` нет); отказы `tg-bot` — без текста: тексты беседы — `chat-ui`.
- **Т11.** Команды: `start`, `cancel`, `back` зарезервированы; прочие — вход по имени. Таблица точек входа (`ChatEntryPointSpec`, `via`/`key`) — Ф9: она заменит ветку «по имени» в `TelegramSignals`.
- **Т12.** Вложения — по п. 4; прочие виды сообщений — ничего.
- **Т13.** Разбор отказов — п. 3; повтора по `retry_after` нет (DEBT-UI-26).
- **Т14.** `description` Bot API в лог. A — нет (только метод и `error_code`, строго как `ConversationLog`); B (рекомендую) — да, до 200 знаков: это текст сервера Telegram без данных собеседника, без него 400 `rejected` не разобрать; аудит подтверждает.
- **Т15.** Сторис на Telegram — свой тест в терминах Telegram (A, рекомендую). B — общий сценарий для трёх мессенджеров с драйвером: уведомление и показ у Telegram неотличимы (`sendMessage`), сторис `chat-ui` пришлось бы переписать.
- **Т16.** Сборка мира сторис — своя в тесте `tg-bot` (A, рекомендую); B — общий помощник во входе `dmg-ui/chat-ui/testing` (тест состава меняется).
- **Т17.** Глобалы сети — новый маленький класс проверки в `checks/` со списком для `packages/tg-bot/src` (A, рекомендую); B — расширить `CoreImportScanner` полем `globals` зоны.
- **Т18.** Апдейт сверяется `looseObject`-схемой valibot; лишние поля не мешают, нужные — по типу.
- **Т19.** `TelegramUpdates` отвечает на отвергнутое нажатие через `TelegramMessenger.answer` — одно место разбора отказов.
- **Т20.** Чат — число в `chat_id`, не строка: строку `@имя` Telegram понял бы как публичный канал.
- **Т21.** В тестах Ф8 приложение — `ExampleDialogAppDef` (канал `dmg-ui-dialog`, `dialog-channel.const.ts:2`). Приложение Telegram в графе — Ф9 и Ф10.

## Правила (ID)

- ARC-08 — публичные входы, внутри пакета относительные пути; ARC-09 — без `process.env` (проверка Т17).
- ERR-01 — `receive`, методы мессенджера и `TelegramUpdates` не бросают; ERR-06 — ветки по стилю, виду сообщения, виду сигнала и отказу с `never`; ERR-07 — лог без данных.
- CODE-01 — типы в `*.types.ts`; CODE-02 — TS `private`; CODE-04 — `D-UI-N` одна, в шапке юнита.
- TST-04 — без таймеров; TST-08 — логика беседы, стража, отсева и таблицы ссылок не перепроверяется в `tg-bot`; TST-09 — тесты кода `tg-bot`, не `MemoryBotApi` ради него самого (кроме контракта подставного порта, как `memory-messenger.test.ts`).
- Пакет: D-UI-37, D-UI-38, D-UI-39 (порт, возможности, страж), D-UI-43, D-UI-44, D-UI-46 (сигнал, ссылка, нажатие после перезапуска), D-UI-34 (входы).
- Проверки репо: `CoreImportScanner`, `PackageDirections`, `PackageManifest`, `RuleCatalog`, `DocsLinkChecker`, `TrackReferenceScanner`, новая проверка глобалов.

## Расхождения spec и плана с кодом

1. **ФР-13 «в след идёт непрозрачной».** В следе беседы личности транспорта нет вовсе (`conversations.ts:93-99`), `visitorId` — только у гостя (`dmg-core` `command-replay.ts:129-130`), гостей у беседы нет (`conversations.ts:207-211`) — О2.
2. **ФР-13 «ответ на каждое нажатие».** Повтор по `id` ответа не получает (`conversation.ts:184`) — верно по сути, О4.
3. **DEBT-UI-18 «Погашает: пакет мессенджера»** (`debt.md:78-81`). Нужна правка контракта `chat-ui` (`SignalTraces.next()` без сигнала, `conversation.types.ts:303-305`) и доказательство «одна команда на сигнал»; в плане Ф8 этого нет — С2.
4. **Указание ревью Ф7 для Ф8 «апдейты групп — в `Communities.receive`»** против плана (сигналы группы — Ф9) — О1: в Ф8 только ветка.
5. **Сообщение с вариантами и пустым текстом доходит до порта** (`conversation-output.ts:261-263` отсекает только пустое без вариантов); Telegram требует 1–4096 — Т6.
6. **Критерий плана «пакет не импортирует библиотеку и сеть».** Импорты закрыты зоной (`core-import-scanner.ts:240-253`), глобальный `fetch` — нет — Т17.
7. **Риск Ф4 «редактирование старше 48 ч»** (`f4-policies.md:637`): по Bot API 48 ч — для бизнес-сообщений не от бота — О7.
8. **Roadmap §3: у Telegram «лимит вариантов не объявлен, подпись —»** (`roadmap/dmg-ui-chat.md:50-51`), а схема возможностей требует чисел (`capabilities-schema.ts:20-24`) — Т3.
9. **Нынешний бот регистрирует гостя с именем** (`ensure-registered.ts`), а порт `people(sender: string)` имени не несёт — О3.
10. **Критерий 5 «после вытеснения по пределу» на Telegram** — уровень `chat-ui`, О8.
11. **`MessageFit.checkRefs` меряет ссылку в знаках** (`message-fit.ts:70`), Telegram — в байтах; равны только из-за `[a-z0-9]` — страховка в п. 3.

## Риски для следующих фаз

- **Ф9:**
  - ветка групп в `TelegramSignals` готова, перевод — `chat_member`/`my_chat_member`/`chat_join_request` → `CommunitySignal` полями-строками;
  - несколько вступивших в одном апдейте — по сигналу на участника;
  - эхо собственных операций бота;
  - `TelegramMessenger.community` — прямо на `BotApi`, мимо стража;
  - `exclude` = ban + unban, `invite` не объявлять;
  - возможности получат сигналы и операции — CH-03;
  - таблица команд из `entryPoints` заменит «вход по имени» (Т11);
  - `CHAT_NODE_KINDS`/`ChatIds` не экспортируются (ревью Ф6);
  - миграция группы в супергруппу (`migrate_to_chat_id`).
- **Ф10:**
  - отключённая кнопка заменит строку выбора (Т5);
  - `style` и `date_time` требуют полей мессенджера поверх нейтрального сообщения: `TextFragment` даты нет, у `MessageOption` нет цвета — выбор формы (1.8 Ф4: `MessengerPort<M>` или поля как есть) упрётся в контракт `chat-ui`;
  - приложение Telegram в графе примера.
- **Ф11:**
  - адаптер `BotApi` на `grammy`: `GrammyError` → значение, `HttpError` → бросок;
  - `allowed_updates`;
  - чек-лист: «not modified», 100 кнопок, длина подписи, код в цитате, пустая клавиатура в правке, обрезка пробелов сервером, срок ответа на нажатие.
- **Top-level `await`** `ExampleDialogArch` (риск Ф6): `tg-bot/testing` импортирует `dmg-ui/chat-ui/testing` — прогонять `bun run check` целиком.
- **Веха школы:**
  - регистрация гостя в адаптере (О3), иначе новичок получит тишину;
  - `people`/`peers` на `telegramId`;
  - DEBT-UI-18 (С2);
  - перенос `data/bot`;
  - долгий UC держит ответ на нажатие — риск отказа «запрос устарел».

## Критерии приёмки

1. `bun run check` зелёный; тестов не меньше 1763 плюс новые; снимков ровно 14 без `-u`; `git diff 49cab64 -- packages/chat-ui/testing/example/__snapshots__ packages/core` пуст.
2. Критерий 9 spec (кроме отключённой кнопки): сторис на `MemoryBotApi` — `entities`, кнопки-ссылки, правка на месте, ответ на нажатие (сценарий 34).
3. Критерий 5 на Telegram: перезапуск — нажатие на прежнем экране исполнено, `callback_data` не повторяются (сценарий 35).
4. `entities` с составными символами и одиночным суррогатом (сценарии 2–4); вложенность (4); `parse_mode` нет (6).
5. Нажатие чужого чата и чужого человека не исполняется, ответ есть (сценарии 28–30); `peer` не личного чата API не вызывает (10).
6. Пакет без библиотеки и сети: зона импортов и проверка глобалов — ноль на репо, нарушение на фикстуре (37); `dependencies`/`devDependencies` в `package.json` не изменились.
7. Личность непрозрачна: id Telegram нет в логе операций и логгере (сценарий 36); лог `tg-bot` без данных (19).
8. `chat-ui` не изменён — или изменён шагом R с `D-UI-N` и тестом в `chat-ui`.
9. D-UI-61…63 записаны; D-UI-34 уточнено; DEBT-UI-26 и DEBT-UI-18 — по С2; «Последний выданный ID» равен максимуму; `RuleCatalog` зелёный.
10. Составы входов `dmg-ui/tg-bot` и `dmg-ui/tg-bot/testing` закреплены; `smoke: ok` на коммитах шагов B и C (девять входов).
11. Аудит `dmg-security-auditor` без `error`.


## Отчёты

### Черновик брифа (`dmg-tech-lead`, Opus, 2026-11-17)

Бриф собран чтением исходников на `49cab64` и выписки Bot API 10.4 (сверка orchestrator через web-fetch на 2026-11-17); `bun run check` не запускался.

Что удивило в коде (к разбору):
- «Личность в следе непрозрачна» уже выполняется само собой: в след беседы личность транспорта не идёт вовсе (`conversations.ts:93-99`). `visitorId` из `dmg-core` нужен только гостям, а гостей у беседы нет.
- DEBT-UI-18 обещает, что его погасит пакет мессенджера. На деле это правка контракта `chat-ui` (`SignalTraces.next()` не знает сигнала) и недоказанное «одна команда на сигнал».
- Повтор нажатия по `id` ответа не получает (`conversation.ts:184`). Это верно: `id` попадает в отсев только после полной обработки, а она включает ответ.
- Сообщение с вариантами и пустым текстом доходит до порта: фильтр `blank` отсекает только пустое без вариантов. Telegram такое отвергает.
- `MessageFit` меряет ссылку варианта в знаках, Telegram — в байтах. Совпадают только потому, что ссылки — `[a-z0-9]`.
- Зона импортов `tg-bot/src` уже не пускает `grammy` и `node:*`, но глобальный `fetch` проходит.
- Риск Ф4 «правка старше 48 ч» к сообщениям бота не относится: в Bot API 48 ч — для бизнес-сообщений.
- `Conversation.enter` безопасно встречает незнакомое имя входа (`hasOwn`, заметка «Такого входа нет.»), поэтому «команда = вход по имени» в Ф8 безопасна до таблицы Ф9.
- `ChatEntryPointSpec.via/key` уже объявлены «словами пакета мессенджера» — таблица команд Ф9 ляжет без правки `chat-ui`.
- Нынешний бот регистрирует гостя с именем до UI. Порт `people(sender: string)` имени не несёт, поэтому регистрация — только в адаптере проекта.
- Без проверки числа `peer` неверный ответ `peers` вида `@канал` отправил бы экран в публичный канал: Bot API принимает строку `chat_id` как имя канала.
- В тестах Ф8 приложение Telegram — `ExampleDialogAppDef` с каналом `dmg-ui-dialog`: собственного приложения Telegram в примере нет до Ф9 и Ф10.

### Разбор orchestrator (Opus, 2026-11-17)

Сверено с кодом на `49cab64`: след сигнала — `Trace.fromRequest({ requestId, channel })` без личности транспорта (`conversations.ts:93-99`); отказ «нет личности» и «чужая личность» отвечает на нажатие (`conversations.ts:206-219`); `Conversation.receive` отсеивает повтор `id` до очереди и отвечает на нажатие последней операцией (`conversation.ts:183-195`) — О4 верно по сути: повтор в том же процессе отсеивается, после падения id нет в снимке, и нажатие обрабатывается с ответом заново; `ConversationOutput.blank` отсекает только пустое без вариантов (`conversation-output.ts:261-263`) — Т6; зона `tg-bot/src` сканера импортов пускает только `valibot`, `dmg-core`, `dmg-ui*` (`core-import-scanner.ts:240-253`), глобальный `fetch` не ловит — Т17.

- **С1 — A** без вопроса (очевидное). **С2 — B**: по таймауту herald (`q_n7tx431dsk`), затем подтверждено поздним ответом Нурболата.
- **О1–О9 — подтверждены;** О1: маршрутизация групп в `Communities` — Ф9 целиком, указания ревью Ф7 переносятся в бриф Ф9.
- **Т1–Т21 — приняты;** Т14 — B (под аудит).
- **DEBT-UI-19** — не гасится, «Погашает» уточнить (шаг C).
- **Bot API:** версия 10.4 (9 ноября 2026); `disabled` у кнопки — 10.3, `style` — 9.4, `date_time` — 9.5 (для брифа Ф10). Неподтверждённое — таблица «Внешние зависимости», проверка — чек-лист Ф11.
- **Память субагентов:** в заданиях — без больших счётчиков повторов `{0,N}` в sed/grep, обрезка строк — `cut -c1-N`, без фоновых процессов.

### Шаг A1 — red-тесты текста, клавиатуры, отказов, мессенджера и подставного порта (`dmg-test-designer`, Opus, 2026-11-17)

Файлы (рабочее дерево `dmg-ui`, без коммита — войдут в коммит шага B): новые `src/bot-api/bot-api-failure.test.ts`, `src/messenger/telegram-text.test.ts`, `telegram-keyboard.test.ts`, `telegram-messenger.test.ts`, `testing/bot-api/memory-bot-api.test.ts`; изменены `checks/package-manifest.test.ts` (ключ `./tg-bot/testing`), `checks/package-manifest.chat-ui.test.ts` (составы `tg-bot`, `tg-bot/testing`).

- Сценарии 1–22 покрыты. Сверх брифа: суррогатная пара, склеенная из двух фрагментов, остаётся символом; пустой фрагмент со стилем сущности не даёт; `update` при 403, 429, 5xx и броске — без отката; `retire` неизвестного сообщения — `rejected`; `peer` `9007199254740991` допустим, `'042'`, `'+42'`, `' 42'`, `'1e3'`, `'0x2A'` — нет; `JAVASCRIPT:`, `mailto:`, `data:` — без ссылки.
- Отклонения (приняты orchestrator): составы входов на шаге B — `dmg-ui/tg-bot`: `TELEGRAM_CAPABILITIES`, `TelegramMessenger`; `dmg-ui/tg-bot/testing`: `MemoryBotApi` — `TelegramUpdates`, `TestUpdates` допишет A2; «`result` не по схеме» — обёрткой над `MemoryBotApi`, а не `failNext` (недоверие транспорту — не отказ Bot API).
- Не написано, решено orchestrator для автора B: `description` в логе — поле `meta.description`, обрезка до 200 знаков, одна сцена у автора; `retire` с handle не числом — `rejected` без вызова API и `error`; `chosen`, которого нет в `options`, — только снятие клавиатуры.
- Прогон (проверен orchestrator): 1761 pass, 8 fail, 5 errors (нет модулей), 14 снимков; `tsc` — 22 ошибки, все в новых и изменённых тестах (нет модулей и производные `any`); biome чистый; дифф `packages/core`, `packages/chat-ui` против `49cab64` пуст.
- Допущения для автора B — в отчёте агента (порт и `MessageEntity` в `bot-api.types.ts`; `new BotApiFailure(failure)` с `.reason()`, `.notModified()`; `TelegramText.of`, `TelegramKeyboard.of`; `TELEGRAM_TEXTS.empty/chosen`; строка выбора `\n` + `chosen` + подпись с сохранением сущностей; `peer` и handle — каноническое десятичное целое > 0; источник лога `'tg-bot'`, один `error` на отказ без вызова API, `meta.method`, у броска `meta.name`; `MemoryBotApi` — `journal`, `failNext`, `throwNext`, `chat()`; вход `dmg-ui/tg-bot` экспортирует и типы параметров порта: `testing/` не импортирует `src/` относительно). Приняты.
- Находок для шага R нет. Пометка в чек-лист Ф11: обрезка или разбиение текста `chat-ui` посреди суррогатной пары поставит сущность на её середину.

### Шаг B — порт Bot API, подставной порт, мессенджер (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `7177e20`

- Файлы: `src/bot-api/` (`bot-api.types.ts` — порт, параметры, `MessageEntity`, `BotApiResult`; `bot-api-failure.ts` — `BotApiFailure` с `reason()`, `notModified()`, `code()`, `description(max)`; `bot-api.schema.ts` — схема ответа порта и `result` с целым `message_id` > 0), `src/messenger/` (`telegram-text.ts`, `telegram-keyboard.ts`, `telegram-messenger.ts`, `telegram.const.ts`), `src/telegram-log.ts`, `testing/bot-api/memory-bot-api.ts`, `testing/index.ts`; `exports` `./tg-bot/testing`; smoke — девять входов. Документы: D-UI-61, D-UI-63 (раздел «Telegram»), D-UI-34 уточнено, README, `llms.txt`.
- Правки тестов A1 — только типы: `MessageEntity.type` — объединение видов, не строка (помощник `covered`); `as const` у `reason` в одной сцене. Добавлена сцена `meta.description` ≤ 200 знаков.
- Тактические решения автора (приняты orchestrator): отказ Bot API — `warn` с `method`, `error_code`, `description`; «not modified» в лог не идёт; `error` — отказ без вызова API, бросок порта, ответ не по схеме; прочие 4xx — `rejected`; схемой сверяется весь ответ порта; `entities` не передаются, если пусты; предпросмотр выключен и у правки; заглушка пустого текста — `'…'`, строка выбора — `'\n\nВы выбрали: ' + подпись` (как нынешний бот); одиночные суррогаты убираются и из подписей кнопок, строки выбора, ответа; `MessengerOperation` не экспортируется из `chat-ui` — свой `TelegramOperation` (контракт не правится).
- Находок для шага R нет.
- **В правки F (orchestrator):** неиспользуемые параметры `_send` (`show`) и `_peer` (`answer`) в `telegram-messenger.ts:67,155` — убрать параметры из реализации (правило проекта: мёртвое не прятать `_`).
- Проверка orchestrator: `bun run check` — biome (442 файла) и `tsc` чистые, 1895 pass, 0 fail, 14 снимков; дифф `packages/core`, `packages/chat-ui` против `49cab64` пуст; `smoke: ok` на `7177e20` (автор: `tg-bot` — 2 экспорта, `tg-bot/testing` — 1).

### Шаг A2 — red-тесты апдейтов, личности, сторис, перезапуска и сети (`dmg-test-designer`, Opus, 2026-11-17)

Файлы (рабочее дерево `dmg-ui`, без коммита — войдут в коммит шага C): новые `src/updates/telegram-signals.test.ts`, `telegram-updates.test.ts`, `testing/telegram-story.test.ts`, `checks/network-globals.test.ts`; изменён `checks/package-manifest.chat-ui.test.ts` (`TelegramUpdates`, `TestUpdates`).

- Сценарии 23–37 покрыты; 38 не пишется (TST-08); отдельного теста `TestUpdates` нет — форму закрепляет сторис. Сверх брифа: параметр ровно 64 знака — принят, кириллица и два слова — вход без параметра; `/start@bot abc` — с параметром; `bot_command` не в начале — текст; анимация вместе с `document` — `video`; личный чат с id ≤ 0 — отказ; нажатие без `update_id`, но с читаемым id — ответ есть; бросок порта при ответе на отвергнутое нажатие — `receive` не бросает.
- Сторис прогнана на временной упрощённой замене `TelegramUpdates`/`TestUpdates` (удалена): 6 из 6 pass — проверки согласуются с нынешним `chat-ui` и мессенджером.
- Допущения для автора C (приняты orchestrator): `TelegramSignals.of(update: unknown)` → `signal` | `refused` (`schema`, `chat`, `sender`, `inline`, `data`; `press?`) | `ignored`; чат проверяется раньше отправителя; фото — самое крупное по площади; `TelegramUpdates.receive` на нажатие сам не отвечает (отвечает беседа), на отказ с `press` — один ответ без текста, не по схеме — один `warn`, `ignored` — без записей, бросок узла бесед — один `error` с `meta.name`; `TestUpdates` (`testing/updates/test-updates.ts`): `update_id` с 1, `text(user, text)` (команда — с сущностью `bot_command`), `press(user, data, messageId)`; `NetworkGlobalScanner` (`checks/network-globals.ts`, образец `TrackReferenceScanner`) — отдельные идентификаторы `fetch`, `WebSocket`, `XMLHttpRequest`, `EventSource`, `Bun`, `process` под `packages/tg-bot/src/` кроме `.test.ts`, доступ через точку — не нарушение, `globalThis.fetch` — нарушение.
- Находка (не контракт): у Telegram место правится на месте, поэтому строка «Вы выбрали: …» появляется только при показе новым сообщением после нажатия (`conversation-output.ts:241-251`); сцена строки выбора вызывает отказ правки через `failNext`. В обычной сторис уход — снятие клавиатуры. Находок для шага R нет.
- Прогон (проверен orchestrator): 1893 pass, 6 fail, 4 errors (нет модулей и экспортов), 14 снимков; `tsc` — 5 ошибок, все «нет модуля или экспорта» в новых тестах; дифф `packages/core`, `packages/chat-ui` против `7177e20` пуст.

### Шаг C — апдейты, сторис, проверка сети (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `143f0c6`

- Файлы: `src/updates/` (`telegram-update.schema.ts` — `looseObject`, id нажатия — непустая строка, `chat.id`/`from.id`/`update_id` — безопасные целые; `telegram-signals.ts`; `telegram-updates.ts`; `.types.ts`, `.const.ts`), `testing/updates/test-updates.ts`, `checks/network-globals.ts` (`NetworkGlobalScanner`; прогон на реальном репо — сцена в своём тесте, как у соседей); `TelegramLog` — `refusedUpdate`, `signalFailed`. Документы: D-UI-62; D-UI-63 дополнено `TestUpdates`; DEBT-UI-26; DEBT-UI-18 — «Погашает» и «Триггер»; DEBT-UI-19 — «Погашает» в общей части; строка `NetworkGlobalScanner` в `rules.md`; README, `llms.txt`.
- Правки тестов A2 — только типы (`as const`, `AttachmentKind`); в сцене `show` с инициативой вызов через тип порта (у класса после удаления `_send` два параметра).
- Тактические решения автора (приняты orchestrator): `answer` порта делегирует новому публичному `answerPress(press, text?)` — им же отвечает на отвергнутое нажатие `TelegramUpdates`, без поддельного собеседника (сигнатура `answer` через `Parameters<…>` — под ревью «простые типы»); `TelegramSignals` — закрытый конструктор и статический `of` (biome `noStaticOnlyClass`); порядок проверок нажатия inline → chat → sender → data; имя команды `[A-Za-z0-9_]{1,32}`, параметр только у `start`; вложения animation → video → video_note → document → audio → voice.
- Находок для шага R нет.
- Для аудита и ревью (от автора): бросок `conversations.receive` на нажатии — `error` без страховочного ответа (ERR-01 делает случай теоретическим); `NetworkGlobalScanner` ловит слова и в комментариях, не ловит деструктуризацию и скобки у `globalThis`; отказ личного апдейта без нажатия — `warn` без вида апдейта; D-UI-63 дополнено до тега.
- Проверка orchestrator: `bun run check` — biome (455 файлов) и `tsc` чистые, 1992 pass, 0 fail, 14 снимков; дифф `packages/core`, `packages/chat-ui` и снимков против `49cab64` пуст; `smoke: ok` на `143f0c6` (автор: `tg-bot` — 3 экспорта, `tg-bot/testing` — 2). Диапазон фазы `49cab64..143f0c6` — 44 файла, +4628 −30.

### Аудит безопасности (`dmg-security-auditor`, Opus, 2026-11-17) — диапазон `49cab64..143f0c6`

Итог: `error` нет, один `warn`, пять `note`. Проверено без нарушений: допуск личного чата и `from.id === chat.id`, чужое нажатие не исполнить (`callback_data` ищется в таблице ссылок своей беседы), ровно один ответ, канонический `peer`, `chat_id` числом, строки без разметки, суррогаты, `callback_data` в байтах, сверка схемой апдейта и ответа порта, лог без данных, id Telegram нет в следе и логе операций, у каждого пути отказа есть тест. Правок контракта `chat-ui` и ядра не требуется.

| Уровень | Где | Суть | Решение orchestrator |
|---|---|---|---|
| warn | `telegram-updates.ts:10-18`, D-UI-62 | Личность держится на подлинности апдейта; что проект подаёт только апдейты от Telegram (getUpdates или вебхук с секретом), не записано | править: фраза в D-UI-62 и JSDoc `TelegramUpdates`; в чек-лист Ф11 — тест адаптера «без секрета `receive` не вызывается» |
| note | `telegram.const.ts:41` | Схема `tg` разрешена целиком: `tg://login`, `tg://proxy`, `tg://join` под подписью — фишинг, если представление сделает ссылкой чужой адрес | править: из `tg` — только `tg://resolve` и `tg://user` (Т8 сужен) |
| note | `telegram-updates.ts:45-57` | Бросок узла бесед на нажатии — без ответа; лог отказа идёт до ответа | без страховочного ответа (согласно ревью: `Conversations.receive` не бросает, ERR-01) — фраза в D-UI-62; порядок «ответ, затем лог» — править |
| note | `telegram-signals.ts:175-186` | Любая `/имя` — вход по имени; параметр `start` задаёт кто угодно | в бриф Ф9: параметр — недоверенный ввод, личность и права из него не выводятся |
| note | `telegram-log.ts:146-151`, `bot-api.types.ts:69` | Т14 подтверждён; риск — адаптер вернёт `String(error)` с URL и токеном как `description` | править: JSDoc `BotApiRefusal.description` — только `description` ответа Telegram, сбой транспорта — бросок; в чек-лист Ф11 |
| note | `checks/network-globals.ts:17-24` | Ловит `globalThis['fetch']` и деструктуризацию; не ловит `globalThis?.fetch`, псевдоним, склейку, `Worker`, `sendBeacon` | править JSDoc сканера (что ловит, что нет); расширять не нужно |

### Ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — диапазон `49cab64..143f0c6`

Итог: **принять после правок**; `error` нет, три `warn`, восемь `note`. Ревьюер прогнал тесты `tg-bot` и проверок (255 pass); дифф `packages/core`, `packages/chat-ui`, `acceptance` пуст, зависимости не менялись, следов трека нет. Решения брифа, тактические решения B и C, критерии 1–10, документы — сходятся.

| Уровень | Где | Суть | Решение orchestrator |
|---|---|---|---|
| warn | `telegram-messenger.ts:148-153` | `answer(...[, press, text]: Parameters<…>)` — трюк типов в обход `noUnusedFunctionParameters` | править: явная сигнатура `answer(peer, press, text?)` и однострочный `biome-ignore lint/correctness/noUnusedFunctionParameters` с причиной «ответ на нажатие — по его id, собеседник Bot API не нужен»: параметр требует контракт порта, это не мёртвый код |
| warn | `telegram-messenger.test.ts:327-339, 421-431, 446-454` | TST-08: «код → причина» и регистр «not modified» дублируют `bot-api-failure.test.ts` | править: по одной сцене на ветку итога (403, 429 — вызов один, «not modified» → `edited: true`) |
| warn | `telegram-log.ts:167-171` | В `meta` отказа апдейта нет вида апдейта | править: `meta.update` — `message` / `callback_query` |
| note | `telegram-log.types.ts:6` | `'answer'` в `TelegramOperation` не используется | править: убрать, если после правки `answer` не нужно |
| note | `telegram-messenger.ts:42-51`, `telegram-text.ts:14-22`, `telegram-updates.ts:10-18`, `network-globals.ts:4-13` | CODE-04: JSDoc длиннее 6 строк без `@see` | править: сократить, подробности — в D-UI-61/62 |
| note | D-UI-61 | Правило вложенности Bot API названо не целиком: ссылка на фрагменте со строчным кодом даст `text_link` и `code` на одном диапазоне | править фразу; в чек-лист Ф11 |
| note | `decisions.md:99` | Заголовок D-UI-34 «восемь входов», в теле — девять | править |
| note | `telegram-updates.const.ts:107` | `/Cancel` — вход по имени, а не `cancel` | в бриф Ф9 (регистр — с таблицей команд) |
| note | `test-updates.ts:16-21` | `message_id` — один счётчик на все чаты | в бриф Ф9 |
| note | `telegram-story.test.ts:470` | `const Record` затеняет глобальное имя | править: `OplogRecordSchema` |
| note | `telegram-messenger.test.ts:847-852` | Сцена сборки узла дублирует сцену 5000 UTF-16 и сторис | править: убрать |

В брифы следующих фаз (не правится сейчас):
- **Ф9:** методы группы в `BotApi` (растут `BotApiMethod`, `BotApiCall`, `MemoryBotApi`, помощник `brokenResult` теста мессенджера); id группы отрицательный — свой разбор целого со знаком для handle сообщества, `community` — прямо на `BotApi`, мимо стража; `chat_member`, `my_chat_member`, `chat_join_request` в схеме апдейта; `SignalOutcome` — вариант с сигналами сообщества массивом (несколько вступивших); порт `communities: { receive }` в `TelegramUpdatesSpec`; таблица команд превратит `TelegramSignals` в экземпляр со спекой (сигнатура `of` меняется), регистр имён команд; параметр `start` — недоверенный ввод (аудит); `TestUpdates` — апдейты участников, сообщения и нажатия группы, `message_id` по чатам.
- **Ф10:** отключённая кнопка заменит строку выбора (`withChoice`, `CHOSEN_SEPARATOR`, `TELEGRAM_TEXTS.chosen`, сцена сторис), `retire` — `editMessageReplyMarkup` с отключёнными кнопками; `InlineKeyboardButton`, `MessageEntityType` расширяются без слома; у `MessageOption` нет цвета, у `TextFragment` нет даты — выбор формы упрётся в контракт `chat-ui`; перекрытие — уже `ChatViews.over`.
- **Ф11, чек-лист:** подлинность апдейта (вебхук с секретом), `description` адаптера — только из ответа Telegram, ссылка поверх строчного кода, соседние `pre`, плюс пункты таблицы «Внешние зависимости».
- Кандидат в машинную проверку: CODE-04 — длина JSDoc без `@see`.

### Правки по аудиту и ревью и итог фазы (автор `general-purpose`, Opus, 2026-11-17) — `dmg-ui` `2e7b12d`

- **Аудит:** подлинность апдейта — обязанность проекта (D-UI-62, JSDoc `TelegramUpdates`); из `tg` разрешены только `tg://resolve` и `tg://user` (тесты: `tg://login`, `tg://proxy`, `tg://join`, `tg://userx` — без ссылки), D-UI-61; на отвергнутое нажатие — сначала ответ, затем лог; страховочного ответа при броске узла бесед нет — фраза в D-UI-62; JSDoc `BotApiRefusal.description` и `NetworkGlobalScanner`.
- **Ревью:** `answer(peer, press, text?)` явной сигнатурой; `biome-ignore` с причиной — над параметром `peer` (над методом biome его не применяет); дубли TST-08 в тесте мессенджера убраны (регистр «not modified», `test.each` 5xx, сборка узла); `meta.update` (`message` / `callback_query`) у отказа апдейта, у апдейта не по схеме без читаемого нажатия поля нет — D-UI-62, ожидания тестов A2 дополнены по решению; `'answer'` убран из `TelegramOperation`; JSDoc ≤ 6 строк; правило вложенности Bot API в D-UI-61 целиком; заголовок D-UI-34 — «девять входов»; `OplogRecordSchema`.
- В чек-лист Ф11 (сверх ревью): строчный стиль или ссылка на фрагменте со строчным кодом — сущность поверх `code`.
- Проверка orchestrator: `bun run check` — biome (455 файлов) и `tsc` чистые, 1993 pass, 0 fail, 14 снимков; дифф `packages/core`, `packages/chat-ui` против `49cab64` пуст; `smoke: ok` на `2e7b12d` (автор: 3 и 2 экспорта). Повторные ревью и аудит не заказывались: правки — по спискам, новых форм нет.
- **Шаг R (возврат в `chat-ui`):** находок нет ни на одном шаге (A1, B, A2, C, аудит, ревью) — контракт `chat-ui` и ядро не правились; мелочь — `MessengerOperation` не экспортируется из `chat-ui`, обошлось своим типом.

**Итог фазы.** Коммиты `dmg-ui`: `7177e20`, `143f0c6`, `2e7b12d` (не запушены); диапазон `49cab64..2e7b12d`. Тесты 1763 → 1993. Критерии фазы: учебная сторис проходит на подставном порту Bot API — `entities`, кнопки-ссылки, правка на месте, ответ на нажатие (критерий 9 без отключённой кнопки, `telegram-story.test.ts`); перезапуск — нажатие на прежнем экране исполнено, ссылки не повторяются (критерий 5 на Telegram); `entities` с составными символами и одиночным суррогатом; чужое нажатие и чужой чат не исполняются, ответ есть; пакет не импортирует библиотеку и сеть (зона импортов и `NetworkGlobalScanner`); аудит без `error`; `check` зелёный. Ядро и `chat-ui` в фазе не правились.
