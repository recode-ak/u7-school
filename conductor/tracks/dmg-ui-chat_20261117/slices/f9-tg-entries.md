# Бриф Ф9: f9-tg-entries — `tg-bot`: точки входа, сообщество, граф

Репо: `~/dev/tools/dmg/dmg-ui`, база `2e7b12d`. Базовая линия (итог Ф8): `bun run check` зелёный, 1993 pass, 14 снимков, smoke ok. Закрывает ФР-14, ФР-11 (правила `tg-bot`, префикс `TG`); критерии 6 (Telegram) и 7.

Образцы:
- форма брифа и порядок шагов — Ф8 (`f8-tg-dialog.md`), Ф7 (`f7-community.md`);
- таблица точек входа и поставщик графа — `packages/chat-ui/src/graph/chat-graph-provider.ts:50-235`, `rules/entry-point.rule.ts` (правило читает узлы и рёбра, не бросает), `entry-point.rule.test.ts` (сцены через подставной поставщик и `ArchReport`);
- манифест, который читают граф и исполнитель одним объектом — `ChatCommunitySpec` (`community/community.types.ts`);
- исполнитель сообщества — `Communities` (`community/communities.ts`), сцены — `communities.test.ts`;
- приём апдейтов — `packages/tg-bot/src/updates/*`; подставной порт — `testing/bot-api/memory-bot-api.ts`, построитель апдейтов — `testing/updates/test-updates.ts`;
- сценарии нынешнего бота (источник, не устройство; u7-school, только чтение) — `runners/u7-bot/src/infra/bot-transport.ts:410-445` (`my_chat_member`: активен `member`/`administrator`), `:518-535` (кик = `banChatMember` на 60 с + `unbanChatMember`; `approve_join` зарезервирован и не реализован).

Черновик — `dmg-tech-lead`, решения — orchestrator. Фаза на Sonnet (по плану).

## Границы

- **Меняем (`packages/tg-bot`):**
  - `src/bot-api/` — `bot-api.types.ts`: четыре метода порта (`setMyCommands`, `banChatMember`, `unbanChatMember`, `approveChatJoinRequest`), их параметры; `BotApiRefusal.parameters` + `migrate_to_chat_id`; `bot-api.schema.ts` — то же поле;
  - `src/entries/` (новый) — `telegram-entry-table.ts` (поиск входа по команде и по параметру ссылки), `telegram-menu.ts` (публикация меню), `telegram-entries.const.ts`, `.types.ts`;
  - `src/graph/` (новый) — `telegram-graph-provider.ts`, `telegram-graph.const.ts`, `rules/*.rule.ts` (TG-01…TG-06);
  - `src/community/` (новый) — `telegram-community.ts` (`CommunityPort` поверх `BotApi`), `.types.ts`;
  - `src/updates/` — схема апдейта (+`my_chat_member`, `chat_member`, `chat_join_request`), `telegram-signals.ts` (статический `of` → экземпляр со спекой), `telegram-updates.ts`, `.types.ts`, `.const.ts` (`TELEGRAM_ALLOWED_UPDATES`);
  - `src/messenger/` — `telegram.const.ts` (возможности: сообщество), `telegram-messenger.ts` (поле `community`), `.types.ts` (часы);
  - `src/telegram-log.ts`, `.const.ts`, `.types.ts`; `src/index.ts`; тесты рядом;
  - `testing/` — `MemoryBotApi` (четыре метода, `failOn`, `holdOn`), `TestUpdates` (апдейты группы, `message_id` по чатам), сторис сообщества.
- **Меняем (репо):**
  - `checks/rule-catalog.ts:9` (`RULE_PREFIXES` + `TG`) и `rule-catalog.test.ts`;
  - `checks/package-manifest.chat-ui.test.ts` (составы входов `tg-bot` и `tg-bot/testing`; список `CHAT_UI` — по шагу R);
  - документы — раздел «Решения пакета и документы».
- **Шаг R (`packages/chat-ui`, одна правка):** экспорт `CHAT_NODE_KINDS` и `CHAT_EDGE_KINDS` из `src/index.ts` (сейчас — только `CHAT_PROVIDER`, `index.ts:50`). Больше в `chat-ui` ничего. См. очевидный О1.
- **Не трогаем:** `packages/core`; `acceptance/`; 14 снимков; `ExampleDialogArch` и учебные приложения `chat-ui/testing` (приложение Telegram в графе примера — Ф10); `ChatIds` (не экспортируем); код u7-school.
- **Не делаем (границы фаз):** отключённая кнопка, цвет, дата, представление под Telegram — Ф10; `grammy`, адаптер порта, `examples/` — Ф11; гайд «Telegram», `numbering.md`, README пакета целиком — Ф12 (README и `llms.txt` — по строке на новое, как в Ф8); перепривязка групп, решения о заявках, `startgroup` — веха школы.

## Решения брифа

### 1. Точка входа Telegram — запись `ChatEntryPointSpec`, таблица одна

Проект пишет один массив `ChatEntryPointSpec[]` (`{ entry, via, key }`) и отдаёт тот же объект двум читателям — как `ChatCommunitySpec`: `ChatAppSpec.entryPoints` (граф) и `TelegramUpdatesSpec.entryPoints` (приём). Нового узла и нового вида в графе нет: `chat-ui` ставит `chatEntryPoint` и ребро `chatOpens` (ответ на риск Ф6: вид повторно не регистрируется, `duplicate-kind` исключён). Слова пакета — константа `TELEGRAM_VIA` (`command`, `menu`, `link`), экспорт.

| via | key | Что делает человек | Что видит приём |
|---|---|---|---|
| `command` | имя команды, `[a-z0-9_]{1,32}` | пишет `/key` | сущность `bot_command` в начале текста |
| `menu` | то же | выбирает команду в меню бота (кнопка слева от поля ввода) | то же сообщение: апдейт кнопку меню от набранной команды не отличает; точка нужна, чтобы `TelegramMenu` опубликовал команду |
| `link` | параметр, `[A-Za-z0-9_-]{1,64}` | открывает `t.me/<бот>?start=<key>` | `/start <key>` |

Разбор команды (замена ветки «по имени», `telegram-signals.ts:140-146`, Т11 Ф8):
1. Имя приводится к нижнему регистру (документация Bot API правила регистра входящих не даёт — «Внешние зависимости»); параметр — как есть.
2. `cancel` → `cancel`, `back` → `back` (зарезервированы раньше таблицы).
3. `start` с параметром: параметр в формате `[A-Za-z0-9_-]{1,64}` и есть среди ключей `link` → `enter` на вход этой точки; иначе (нет в таблице, не по формату) — как `/start` без параметра.
4. `start` без параметра (или по п. 3) и прочие имена: ключ среди `command`/`menu` → `enter` на вход точки.
5. Имени нет в таблице → `enter` с заглушкой `UNKNOWN_ENTRY` (имя, которого у приложения быть не может): беседа отвечает прежним «Такого входа нет.» (`conversation.ts:288-297`, `CONVERSATION_TEXTS.noEntry`). `chat-ui` не меняется.
6. Параметр в поле `param` сигнала не кладётся (оно «пока никуда не передаётся», `conversation.types.ts:53-55`); он только выбирает вход из таблицы. `sender` — всегда `from.id`; личность и права из параметра не выводятся (аудит Ф8: `telegram-signals.ts:175-186`).
7. Повтор пары в таблице — первая запись выигрывает; на графе это нарушение TG-03.

`TelegramSignals` становится экземпляром со спекой (`{ entryPoints, bot }`, метод `of(update)`); `TelegramUpdates` собирает его сам. Тип таблицы — внутренний `TelegramEntryTable` (`command(name)`, `link(param)` → имя входа), тестируется отдельно.

### 2. Меню (`TelegramMenu`)

`new TelegramMenu({ api, logger, app, entryPoints })`, `publish(): Promise<Delivery<void>>` — один вызов `setMyCommands` с командами из точек `menu` (порядок таблицы, без повторов); `description` — `label` входа из Def приложения (`app.entries[entry].label`, «Мои задачи»); `scope` — `{ type: 'all_private_chats' }`, `language_code` не задаётся. Точек `menu` нет — вызова нет (список владельца не затирается). Не бросает (ERR-01): отказ — `Delivery` с причиной и `warn`, бросок порта — `unavailable` и `error`. Повторный вызов даёт тот же запрос. `setChatMenuButton` не добавляем: по умолчанию кнопка меню открывает список команд (выписка Bot API 10.4), метод лишний и затёр бы кнопку, которую владелец мог назначить сам. Вызов `publish()` при старте — проект (С1).

### 3. Граф: `TelegramGraphProvider`, префикс `TG`

- Имя `dmg-ui-tg` (`TELEGRAM_PROVIDER`), версия `0.1.0`; `kinds()` — пустой `GraphKinds`, `contribute()` — пустой, `rules()` — шесть правил. Ничего не регистрирует повторно. Приложение Telegram — ещё одно `ChatAppSpec` в том же `ChatGraphProvider` (Т21 Ф8), `TELEGRAM_CAPABILITIES` в `capabilities`. Пустые виды и вклад принимает `dmg-core` — проверяет первая красная сцена (если нет — эскалация, запасной путь: один вид-маркер, решает orchestrator).
- Область правил — приложения UI, у которых под узлом лежит `chatMessenger` с `props.name === TELEGRAM_CAPABILITIES.name` (`'telegram'`). Приложения других мессенджеров TG-правила не видят.
- Правила читают только граф: узлы `chatEntryPoint` (`props.entry/via/key`), `chatEntry`, ребро `chatOpens`. Виды берутся из `CHAT_NODE_KINDS`/`CHAT_EDGE_KINDS` (шаг R); `via`/`key` читаются своей схемой valibot в `tg-bot` (`CHAT_ENTRY_POINT_PROPS` не экспортируется). `check` не бросает.
- Охват, как у CH-01…03: только узлы прямо под узлом приложения; в «Ограничения правил».
- Нарушение каждого — строка `TG-NN: …` в отчёте `arch:check` (критерий 7); тексты — как в таблице ниже, фиксируются red-тестом дословно.

### 4. Правила TG

Узел точки — `<app>/point-<вход>-<n>` (id берётся из узла графа).

| ID | Правило | Срабатывает, если | Текст нарушения |
|---|---|---|---|
| TG-01 | Способ точки входа известен Telegram | `via` не `command`, `menu`, `link` | `точка <id>: способ «<via>» неизвестен Telegram (command, menu, link)` |
| TG-02 | Ключ точки — по правилам Bot API | у `command`/`menu` ключ не `[a-z0-9_]{1,32}`; у `link` не `[A-Za-z0-9_-]{1,64}` | `точка <id>: ключ «<key>» не по правилам Bot API (<формат>)` |
| TG-03 | Ключ ведёт на один вход | в приложении один и тот же ключ (команда и меню — одно пространство; ссылка — своё) задан дважды | `приложение <app>: <команда|ссылка> «<key>» объявлена дважды (<id1>, <id2>)` |
| TG-04 | Команда не занимает имя беседы | ключ `command`/`menu` — `cancel` или `back` | `точка <id>: команда «<key>» занята беседой (cancel, back)` |
| TG-05 | Новичок попадает в бота | у приложения есть вход и нет точки `command` или `menu` с ключом `start` | `приложение <app>: нет точки входа для /start` |
| TG-06 | Меню укладывается в Bot API | точек `menu` больше 100 или название входа (описание команды) вне 1–256 знаков UTF-16 | `приложение <app>: в меню <n> команд из 100` / `точка <id>: описание команды «<key>» (название входа <entry>) вне 1–256 знаков` |

TG-05 — человеческая причина: кнопка «Запустить» в пустом чате шлёт `/start`; без точки новичок получит «Такого входа нет». У приложения без входов правило молчит. CH-02 (у каждого входа есть точка) не дублируется.

### 5. Сообщество: апдейт → `CommunitySignal`

`SignalOutcome` получает вариант `{ kind: 'community'; signal: CommunitySignal }` — один сигнал на апдейт (см. расхождение 2). Группа — `chat.type` `group` или `supergroup`, `chat.id` — безопасное целое < 0; иначе — отказ `chat` (вид апдейта в `meta.update`). Все поля сигнала — строки: `id` — `String(update_id)`, `community` — `String(chat.id)` (со знаком), `member` — `String(user.id)`.

| Апдейт | Условие | Сигнал | `member` |
|---|---|---|---|
| `chat_member` | был не в группе (`left`, `kicked`, `restricted` с `is_member: false`) → стал в группе (`member`, `administrator`, `creator`, `restricted` с `is_member: true`) | `joined` | `new_chat_member.user.id` |
| `chat_member` | был в группе → стал вне | `left` | то же |
| `chat_member` | остальное (повышение, ограничение) | ничего | — |
| `chat_member` | `from.id` равен id бота | ничего, без записи (эхо собственных операций) | — |
| `my_chat_member` в группе | бот был вне → стал в группе | `added` | `from.id` — кто добавил |
| `my_chat_member` в группе | бот был в группе → стал вне | `removed` | `from.id` — кто убрал |
| `my_chat_member` в личном чате (блокировка бота) | — | ничего | — |
| `chat_join_request` | чат — группа | `requested` | `from.id` — подавший заявку |
| `message` в группе (в том числе команды) | — | ничего (как в Ф8) | — |

`TelegramUpdatesSpec` растёт: `entryPoints` (обязательно), `bot: number` (id бота; безопасное целое > 0, иначе бросок сборки; проект берёт его из `getMe` или из токена), `communities?: { receive(signal: CommunitySignal): Promise<void> }` (нет — апдейты группы «ничего» без записи, как «только сигналы без порта» в Ф7). `communities.receive` не бросает, но брошенное ловится: `error` с видом сигнала и именем ошибки. Отсев повторов и очередь — в `Communities` (`chat-ui`), в `tg-bot` не повторяются (TST-08).

`TELEGRAM_ALLOWED_UPDATES = ['message', 'callback_query', 'my_chat_member', 'chat_member', 'chat_join_request']` — экспорт: что пакет читает, проект подаёт в `getUpdates`/вебхук (без него `chat_member` не придёт — «Внешние зависимости»). Тест связывает константу со схемой апдейта.

### 6. Операции группы: `TelegramCommunity`

`TelegramMessenger.community` — поле типа `CommunityPort` на том же `BotApi`; в `Communities` приходит сырой мессенджер, мимо стража (`LimitedMessenger` `community` не пробрасывает). Возможности: `signals: ['joined','left','added','removed','requested']`, `operations: ['exclude','approve']` (`invite` и `inviteLink` не объявляются — CH-03 запретит такую реакцию).

- `exclude(community, member)`: `banChatMember { chat_id, user_id, until_date: now+60 с }`, затем `unbanChatMember { chat_id, user_id, only_if_banned: true }` — как нынешний бот (`bot-transport.ts:522-525`). `until_date` — страховка: если unban не прошёл, бан снимется сам через минуту. Ban отказал — unban не вызывается, итог — недоставка. Ban прошёл, unban отказал — `warn` и недоставка: повтор события исполнит оба вызова заново (отсев реакции принимает ключ только после успеха, `community-reactions.ts:155-176`), ban повторно безвреден. Часы — необязательное поле `now?: () => number` в `TelegramMessengerSpec` (мс, по умолчанию `Date.now`), тест без таймеров.
- `approve(community, member)`: `approveChatJoinRequest { chat_id, user_id }`.
- `invite`: тип `CommunityPort` требует метод (`messenger.types.ts:119-126`) — возвращает `rejected`, API не вызывается, `error` без данных.
- Handle группы — каноническое целое < 0 (`/^-[1-9][0-9]*$/`, безопасное), участник — целое > 0; иначе `rejected` без вызова API (по образцу `badPeer`). Личный `peer` (положительный) в группу не превращается и наоборот.
- Отказы — через `BotApiFailure.reason()` (403 → `blocked`, 429/5xx → `unavailable`, прочее → `rejected`); бросок порта — `unavailable`.
- Отказ с `parameters.migrate_to_chat_id` — `rejected` и `warn` «группа перенесена в супергруппу» (без id), по С2-A.

### 7. Расширение порта

Четыре метода: `setMyCommands(params)`, `banChatMember(params)`, `unbanChatMember(params)`, `approveChatJoinRequest(params)`; параметры — JSON Bot API как есть (`chat_id`, `user_id`, `until_date`, `only_if_banned`, `commands: { command, description }[]`, `scope`). `chat_id` — число. `BotApiMethod`, `BotApiCall`, `MemoryBotApi` растут (помощник `brokenResult` теста мессенджера — тоже). Новых зависимостей нет.

### 8. Подставной порт и построитель

- `MemoryBotApi`: четыре метода — запись в журнал и `ok: true, result: true`, без модели членства (TST-09). `failNext` бьёт по следующему вызову любого метода; для сцены «ban прошёл, unban отказал» добавляются `failOn(method, failure)` и `holdOn(method): () => void` (вызов ждёт вызова `release`, без таймеров) — для очереди сообщества (риск Ф7).
- `TestUpdates` растёт без слома: `groupText(chat, user, text)`, `joined(chat, user, by)`, `left(chat, user, by)`, `botAdded(chat, by)`, `botRemoved(chat, by)`, `joinRequest(chat, user)`; `message_id` — счётчик на чат (замечание ревью Ф8: сейчас один на все чаты, `test-updates.ts:16-21`). Точные имена — допущение автора шага C.

### 9. Лог

Без данных (ERR-07): ни id группы, участника, апдейта. В `meta` — имя мессенджера, операция (`exclude`, `approve`, `invite`, `publishMenu`), метод Bot API, код и `description`, причина, вид апдейта, вид сигнала, имя ошибки. `TelegramOperation` и `signalFailed` расширяются на виды сообщества и новые операции. Успех, эхо бота и апдейт без порта сообщества не пишутся.

## Шаги

Коммит — на каждый шаг автора; red-тесты шага входят в коммит автора. Гейт `bun run check` запускает orchestrator. `dmg-test-designer` вызывается перед авторским шагом (A1→B, A2→C); комплект красный только до своего автора. Авторы — `general-purpose` (Sonnet), аудит и ревью — как в Ф8.

1. **A1 — `dmg-test-designer`: точки входа, меню, граф и правила TG** (сценарии 1–19). Красные — только новые; 1993 прежних и 14 снимков зелёные, кроме тестов, закреплявших «вход по имени» (список — «Сохраняемое поведение»).
2. **B — автор: точки входа и граф:**
   - `entries/*`, `TelegramSignals` экземпляром, `telegram-updates.ts` (спека: `entryPoints`, `bot`), `TelegramMenu`, метод порта `setMyCommands`, `MemoryBotApi.setMyCommands`;
   - `graph/*` и шесть правил;
   - шаг R: экспорт видов из `chat-ui` + строка в `CHAT_UI` теста состава;
   - `RULE_PREFIXES` + `TG`; `docs/reference/rules.md` — раздел «Правила Telegram», «Ограничения»;
   - D-UI-64; уточнить D-UI-62 (`/start` по таблице); README, `llms.txt`; `bun run smoke git+file://$PWD#<sha>`.
3. **A2 — `dmg-test-designer`: сообщество** (сценарии 20–40).
4. **C — автор: сообщество:**
   - схема апдейта, перевод в сигналы, эхо, `TelegramUpdatesSpec.communities`;
   - три метода порта группы, `TelegramCommunity`, `TelegramMessenger.community`, возможности, часы, лог;
   - `MemoryBotApi` (`failOn`, `holdOn`, три метода), `TestUpdates`, сторис сообщества;
   - `TELEGRAM_ALLOWED_UPDATES`, составы входов (`package-manifest.chat-ui.test.ts`);
   - D-UI-65; уточнить D-UI-61 и D-UI-63; `debt.md` (DEBT-UI-27, DEBT-UI-28); README, `llms.txt`; smoke.
5. **D — `dmg-security-auditor` (Opus)**, диапазон `2e7b12d..<C>`, фокус — ниже. **E — `dmg-reviewer` (Opus)**, **F — правки по аудиту и ревью.**

Правка `packages/core` — стоп и эскалация. Правка `packages/chat-ui` сверх шага R — стоп и эскалация.

**Безопасность (для аудита):**
- параметр `start` — недоверенный ввод: выбирает только вход из таблицы, в сигнал не идёт, `sender` — `from.id`, права и личность не выводятся;
- таблица точек не даёт войти на вход, которого в ней нет (имя входа из команды не используется напрямую);
- апдейты группы не становятся диалогом: сообщение и команда в группе — ничего; `from.id` группы не принимается за собеседника;
- эхо бота отсекается; проект обязан подать верный `bot`; подлинность апдейта — обязанность проекта (D-UI-62);
- handle группы — только отрицательное каноническое целое, участник — только положительное; личный чат в `exclude`/`approve` не превращается;
- сигнал сообщества: поля — строки, `__proto__` и лишние поля не читаются, `typeof` первой проверкой;
- `exclude` не оставляет вечный бан (`until_date`), повтор безопасен; `approve` — только по заявке из домена;
- лог без id группы, участника, апдейта; `description` — только ответ Telegram (JSDoc `BotApiRefusal.description`);
- `receive` не бросает; бросок `communities.receive` — запись с видом сигнала.

## Red-тесты (для `dmg-test-designer`)

Файлы:
- `packages/tg-bot/src/entries/telegram-entry-table.test.ts`, `telegram-menu.test.ts`;
- `src/graph/telegram-graph-provider.test.ts`, `src/graph/rules/*.rule.test.ts` (по правилу);
- `src/community/telegram-community.test.ts`;
- `src/updates/telegram-signals.test.ts`, `telegram-updates.test.ts` (правятся и дополняются);
- `src/messenger/telegram-messenger.test.ts` (возможности, `community`);
- `testing/bot-api/memory-bot-api.test.ts`, `testing/updates/test-updates.test.ts` (новый, если построитель получает логику счётчика), `testing/telegram-story.test.ts` (сборка мира — `entryPoints`, `bot`), `testing/telegram-community.story.test.ts` (новый);
- `checks/rule-catalog.test.ts`, `checks/package-manifest.chat-ui.test.ts`.

Логгер — `MemoryLogger`, шина — `AwaitingBus`, без таймеров (TST-04). Сцены отказов — через `MemoryBotApi.failNext`/`failOn`. Сцены графа — через сборщик и `ArchReport.of(app)` по образцу `entry-point.rule.test.ts` (приложение — `ExampleDialogAppDef`, возможности — `TELEGRAM_CAPABILITIES`; `ExampleDialogArch` не трогать).

**A1 — точки входа, меню, граф, правила**
1. «`/tasks` при точке `{ entry: 'start', via: 'command', key: 'tasks' }` → `enter` с входом `start`; `/start` при точке `{ entry: 'assigned', via: 'command', key: 'start' }` → `enter assigned` (по таблице, не по имени входа)».
2. «`/start abc` при точке `link abc` → вход точки; параметр в формате, но не в таблице → вход точки `/start`; параметр длиннее 64 или с чужими знаками → вход точки `/start`; у сигнала нет поля `param`».
3. «регистр: `/Tasks` → как `/tasks`; `/CANCEL` → `cancel`, `/Back` → `back`; параметр `Abc` ≠ `abc`».
4. «`/x@bot` — суффикс отброшен; имя не в таблице → `enter` с заглушкой, беседа отвечает «Такого входа нет.» (сквозная сцена на `Conversations`)».
5. «`cancel` и `back` — раньше таблицы, даже если таблица объявила их командами».
6. «повтор ключа — первая точка; точки с неизвестным `via` приём пропускает».
7. «текст `/` без сущности `bot_command` и команда не в начале — обычный текст» (остаётся).
8. `telegram-menu.test.ts`: «`publish` → один `setMyCommands`: команды из точек `menu` в порядке таблицы, `description` — `label` входа, `scope: all_private_chats`, `language_code` нет; точки `command`/`link` в список не входят; точек `menu` нет — вызова нет, итог `ok`».
9. «`publish`: отказ Bot API → недоставка с причиной и `warn` без данных; бросок → `unavailable` и `error` с именем ошибки; метод не бросает; повторный вызов — тот же запрос».
10. `telegram-graph-provider.test.ts`: «поставщик `dmg-ui-tg` вместе с `ChatGraphProvider` и приложением Telegram с тремя точками (`command` `start`, `menu` `assigned`, `link` `assigned`) — `arch:check`: нарушений — 0; `kinds()` пуст, вида `chatEntryPoint` повторно нет; `rules()` — ровно `TG-01…TG-06`».
11. TG-01: «точка `via: 'message'` в приложении Telegram → `TG-01: точка exampleDialog/point-start-1: способ «message» неизвестен Telegram (command, menu, link)`».
12. TG-02: «команда `Tasks`; команда из 33 знаков; ключ `my-cmd`; параметр ссылки из 65 знаков; параметр с `.` — каждая даёт строку `TG-02`; параметр `a-B_9` из 64 знаков — нет».
13. TG-03: «одна команда на двух входах; одна команда и в `command`, и в `menu`; один параметр ссылки на двух входах — по строке `TG-03` с обоими id; одна команда `command` и один параметр `link` с одинаковым ключом — не нарушение».
14. TG-04: «команды `cancel`, `back` (в `command` и в `menu`) — `TG-04`; `start` — нет».
15. TG-05: «в приложении с входами нет точки `start` — `TG-05`; точка `menu` с ключом `start` — достаточно; приложение без входов — молчит».
16. TG-06: «101 точка `menu` на одном входе — `TG-06: … в меню 101 команд из 100`; ровно 100 — нет; вход с названием длиннее 256 знаков (Def в тесте) — строка про описание; пустое название — строка».
17. Область: «приложение с возможностями не `telegram` и `via: 'message'` — ни одной строки TG; приложение Telegram без `chatMessenger`-узла в графе — правила молчат без броска».
18. CH-03 для Telegram: «реакция `invite` в приложении Telegram — строка `CH-03: … (invite) …`; реакции `exclude`, `approve` и все пять сигналов — нарушений нет» (критерий 7: реакция в приложении, которое её не умеет; сам CH-03 не перепроверяется, TST-08).
19. «`TELEGRAM_CAPABILITIES`: сигналы и операции по п. 6, проходят `MessengerCapabilitiesSchema`; `Conversations` собирается»; `checks`: «`RULE_PREFIXES` — UI, PG, CH, TG; каталог видит `TG-01…06` в коде и в `rules.md`»; «`package-manifest.chat-ui.test.ts`: состав `dmg-ui/tg-bot` — `TELEGRAM_ALLOWED_UPDATES`, `TELEGRAM_CAPABILITIES`, `TELEGRAM_VIA`, `TelegramGraphProvider`, `TelegramMenu`, `TelegramMessenger`, `TelegramUpdates` (точный список — допущение автора); состав `chat-ui` — плюс `CHAT_EDGE_KINDS`, `CHAT_NODE_KINDS`».

**A2 — сообщество** (нумерация продолжается)

20. «`chat_member`: `left`/`kicked` → `member`/`administrator`/`creator`/`restricted` с `is_member: true` — `joined`; обратно — `left`; `member` → `restricted` с `is_member: false` — `left`; `restricted` без `is_member` — отказ `schema`; `member` → `administrator` — ничего; поля: `id` — `String(update_id)`, `community` — `String(chat.id)` со знаком, `member` — `String(user.id)`».
21. «`my_chat_member` в группе: бота добавили — `added`, `member` — `from.id`; убрали — `removed`; `member` → `administrator` — ничего; в личном чате (блокировка бота) — ничего, записей нет».
22. «`chat_join_request` → `requested`, `member` — `from.id`».
23. **«эхо бота»:** `chat_member` с `from.id` = `bot` (ban, unban, approve) — ничего, лога нет; тот же апдейт от человека-администратора — сигнал.
24. «группа: id ≥ 0, канал, личный чат в `chat_member`, небезопасное целое — отказ `chat`/ничего по таблице п. 5; апдейт не по схеме — отказ `schema` с видом апдейта; `receive` не бросает».
25. «поля сигнала — строки; лишние поля и `__proto__` в апдейте не читаются».
26. «сообщение и команда в группе — сигнала нет, порт не вызван, записей нет; `edited_message`, `channel_post` — ничего (остаются)».
27. «`communities` не передан — апдейты группы ничего, записей нет; `communities.receive` бросает — `receive` не бросает, `error` с видом сигнала и именем ошибки без текста».
28. `telegram-community.test.ts`, `exclude`: «журнал — `banChatMember { chat_id: <отриц.>, user_id, until_date: now+60 }`, затем `unbanChatMember { …, only_if_banned: true }`; часы заданы тестом».
29. «`exclude`: отказ ban (400/403) — недоставка с причиной, unban не вызван; ban прошёл, unban отказал — недоставка и `warn`; повторный вызов шлёт оба метода; бросок порта — `unavailable`, `error` с именем».
30. «`approve` → `approveChatJoinRequest { chat_id, user_id }`; отказы 400/403/429 → `rejected`/`blocked`/`unavailable`».
31. «`invite` → `rejected`, порт не вызван, `error` без данных».
32. «handle группы положительный, `@name`, `-0`, `-1.5`, пустой; участник ≤ 0 или не каноническое — `rejected`, порт не вызван, лог без значения»; «личный `peer` не принимается как группа».
33. «отказ с `parameters.migrate_to_chat_id` → `rejected` и `warn` «группа перенесена» без id; `description` в пределе 200» (С2-A).
34. **Очередь на подставном порту (сцена с начала, риск Ф7):** настоящие `Communities` и `TelegramMessenger` на `MemoryBotApi`; две реакции `exclude` одной группы, первый `banChatMember` придержан `holdOn`; журнал — ban A, unban A, ban B, unban B без перемежения; реакция другой группы не ждёт.
35. **Сторис сообщества на Telegram:** `joined` (`TestUpdates`) → объявленный UC вызван системным вызывающим; эхо `left` от бота — UC не вызван; событие домена → реакция `exclude` → ban/unban в журнале; `requested` → UC, событие → `approveChatJoinRequest`; после отказа unban повтор события исполняет оба вызова (отсев — `chat-ui`, TST-08: сцена проверяет только журнал порта).
36. «лог `tg-bot` по всем новым путям: нет id группы, участника, апдейта, `callback_query` (ERR-07)».
37. `memory-bot-api.test.ts`: «четыре новых метода пишут журнал как есть; `failOn(method)` бьёт только по методу; `holdOn` держит вызов до `release`; `failNext`/`throwNext` прежние».
38. `TestUpdates`: «`message_id` растёт в каждом чате отдельно; апдейты группы по форме Bot API; `update_id` общий».
39. «`TELEGRAM_ALLOWED_UPDATES` — ровно виды апдейта, которые `TelegramSignals` переводит (по сцене на каждый вид)».
40. «параметр ссылки не влияет на личность: `/start <чужое значение>` — `sender` и `peer` из `from`; сигнал `enter` без `param`» (дополняет 2; одна сцена, аудит).

## Было → станет

| Было | Станет |
|---|---|
| `TelegramSignals.of` — статический, `/start` и «вход по имени» (`telegram-signals.ts:55-62, 125-163`) | экземпляр со спекой; вход — по таблице точек, `param` не в сигнале; неизвестное — заглушка и «Такого входа нет.» |
| `TelegramUpdatesSpec = { conversations, messenger, logger }` (`telegram-updates.types.ts:10-17`) | плюс `entryPoints`, `bot`, `communities?` |
| `TelegramUpdateSchema` читает `message`, `callback_query` (`telegram-update.schema.ts:51-55`) | плюс `my_chat_member`, `chat_member`, `chat_join_request` |
| `SignalOutcome`: сигнал беседы, отказ, ничего | плюс вариант «сигнал сообщества» |
| `BotApi` — четыре метода (`bot-api.types.ts:81-95`) | восемь; `BotApiRefusal.parameters.migrate_to_chat_id` |
| `TELEGRAM_CAPABILITIES.community` пуст (`telegram.const.ts:18`) | пять сигналов, `exclude`, `approve` |
| `TelegramMessenger` без `community` | поле `community` (`TelegramCommunity`) |
| поставщика графа у `tg-bot` нет | `TelegramGraphProvider` (`dmg-ui-tg`), правила TG-01…TG-06 |
| `RULE_PREFIXES = ['UI','PG','CH']` (`checks/rule-catalog.ts:9`) | плюс `TG` |
| `chat-ui` экспортирует из `chat-kinds` только `CHAT_PROVIDER` | плюс `CHAT_NODE_KINDS`, `CHAT_EDGE_KINDS` |
| `MemoryBotApi`: четыре метода; `TestUpdates` — один счётчик `message_id` | восемь методов, `failOn`, `holdOn`; счётчик по чатам; апдейты группы |
| `tg-bot` экспортирует `TELEGRAM_CAPABILITIES`, `TelegramMessenger`, `TelegramUpdates` | плюс `TELEGRAM_ALLOWED_UPDATES`, `TELEGRAM_VIA`, `TelegramGraphProvider`, `TelegramMenu` |

## Сохраняемое поведение

- 14 снимков байт в байт; `git diff 2e7b12d -- packages/core packages/chat-ui/testing/example/__snapshots__ acceptance` пуст; `packages/chat-ui` — только строка экспорта (шаг R).
- Диалог Ф8 не меняется: личный чат, `from.id === chat.id`, ровно один ответ на отвергнутое нажатие, лог без данных, сторис на Telegram и перезапуск (`telegram-story.test.ts`) — зелёные. Тесты сборки мира получают `entryPoints` и `bot`, сценарии те же.
- Сообщение и команда в группе по-прежнему не диалог.
- Исключение в супергруппе удаляет сообщения исключённого — так делает Telegram при бане (`revoke_messages` всегда `true`, выписка); как у нынешнего бота. Человек вернуться может (unban).
- Тесты, закрепляющие состав (меняются в шагах A1/A2 осознанно):
  - `telegram-signals.test.ts:74-170` («по имени», `/start`, `/nope`), `:380-388` («`my_chat_member`, `chat_member`, `chat_join_request` — ничего»);
  - `telegram-updates.test.ts:206-215` — то же через `TelegramUpdates`;
  - `telegram-messenger.test.ts:673-686` — значения `TELEGRAM_CAPABILITIES`;
  - `memory-bot-api.test.ts` — состав журнала и методов;
  - `checks/package-manifest.chat-ui.test.ts:11-36` (`CHAT_UI`), `:79-100` (`tg-bot`, `tg-bot/testing`);
  - `checks/rule-catalog.test.ts:54-56` (список префиксов), `:165-203` (код против `rules.md`);
  - `checks/core-import-scanner*.test.ts` — зона `tg-bot/src` уже допускает `dmg-core/graph`, `dmg-ui`, `dmg-ui/graph`, `dmg-ui/chat-ui` (`core-import-scanner.ts:241-252`): правка зоны не ожидается; в тесте `NetworkGlobalScanner` — ноль на новых файлах.
- `acceptance/channels-story.test.ts` и сторис `chat-ui` не правятся.

## Внешние зависимости

**Из `chat-ui`:** `ChatEntryPointSpec`, `ChatAppSpec.entryPoints`, `ChatGraphProvider`, `CommunitySignal`, `CommunityPort`, `Communities.receive`, `MessengerCapabilities.community`, `Delivery` — без изменений контракта; шаг R добавляет экспорт видов. Из ядра `dmg-core/graph`: `GraphProvider`, `GraphRule`, `Graph`. Новых связей `dependsOn` нет (`tg-bot` → `core`, `chat-ui`, `package-directions.ts:13`).

**Bot API 10.4 (выписка orchestrator, 2026-11-17).**

Подтверждено:
- параметр `start`: `A-Z a-z 0-9 _ -`, до 64 знаков; `t.me/bot?start=x` → `/start x`; указаний о доверии нет — недоверенность наш вывод;
- `BotCommand.command` — 1–32 знака строчных латинских, цифр, `_`; `description` 1–256; `setMyCommands` до 100 команд, `scope` (в том числе `all_private_chats`), `language_code`;
- кнопка меню по умолчанию открывает список команд;
- `chat_member` приходит, только если бот администратор и `chat_member` в `allowed_updates`; `my_chat_member` — статус самого бота (в личке — блокировка и разблокировка);
- `chat_join_request` требует `can_invite_users`; `approveChatJoinRequest` — то же право; `banChatMember` — `can_restrict_members`;
- `unbanChatMember` без `only_if_banned` удаляет участника из чата; `until_date` < 30 с или > 366 дней — навсегда; `revoke_messages` для супергрупп всегда `true`;
- `ResponseParameters.migrate_to_chat_id` при переходе группы в супергруппу; `error_code` — «subject to change»;
- идентификаторы — не более 52 значащих бит.

Не подтверждено (не выдаём за готовое):
- `from` — бот при действиях самого бота (в выписке прямо не сказано; на этом строится отсев эха, п. 5; проверка — чек-лист Ф11: сколько апдейтов и с каким `from` приходит на ban, unban, approve);
- регистр входящих команд: правил в документации нет, определение — только строчные (отсюда приведение к нижнему);
- отрицательные id групп и префикс `-100` в документации не описаны (известно по практике);
- `restricted`: присутствие — по полю `ChatMemberRestricted.is_member` (в Bot API есть, в выписке не процитировано; orchestrator, Т14); проверка — чек-лист Ф11;
- служебные сообщения `new_chat_members`, `left_chat_member` в выписке нет — пакет их не читает;
- единица длины `description` команды (знаки) не названа — берём UTF-16, как в Ф8;
- приходят ли `my_chat_member`/`chat_member` по новой супергруппе после миграции — не в выписке (С2);
- `/start@бот параметр` в группе (`startgroup`) документирован, пакетом не используется;
- `user_chat_id` заявки (писать заявителю 5 минут) не используется.

## Решения пакета и документы

- **D-UI-64 (новое): точки входа Telegram и граф `TG`.** Таблица `ChatEntryPointSpec`, слова `command`/`menu`/`link`, разбор команды, `param` не в сигнале, `TelegramMenu` (`setMyCommands`, область — личные чаты), `TelegramGraphProvider` без своих видов, правила TG-01…TG-06, область — приложения с возможностями `telegram`, экспорт видов `chat-ui`.
- **D-UI-65 (новое): сообщество Telegram.** Перевод апдейтов (таблица п. 5), эхо бота, `bot` и `communities?` спеки, `TelegramCommunity`: `exclude` = ban(60 с) + unban, `approve`, `invite` — отказ; возможности; миграция группы (по С2); `TELEGRAM_ALLOWED_UPDATES`; что `chat_member` требует администратора.
- **Уточнить:** D-UI-61 (методы порта, возможности с сообществом, часы), D-UI-62 (`/start` по таблице; фраза «апдейты участников … сообщество Telegram отдельным решением» — ссылка на D-UI-65), D-UI-63 (журнал, `failOn`, `holdOn`, построитель группы).
- **`docs/reference/rules.md`:** раздел «Правила Telegram» (таблица п. 4); «Ограничения правил» — TG-правила видят только узлы прямо под приложением и только приложения с `chatMessenger` `telegram`; TG-06 меряет в UTF-16; TG-02 не знает о регистре входящих (единица — нижний); `bun run check` проверяет каталог (`RuleCatalog`).
- **`debt.md`** (шапка «Последний выданный ID» → DEBT-UI-28):
  - **DEBT-UI-27 — группа стала супергруппой без перепривязки.** Место: `telegram-community.ts`; триггер — первая такая группа школы или веха школы; погашает — порт проекта `migrated`/перепривязка `keys`/`handles`;
  - **DEBT-UI-28 — заявку нельзя отклонить.** Место: `TelegramCommunity`, `CommunityOperation`; суть — домен решил «не принимать», заявка висит у администраторов группы; триггер — модель заявки веха школы; погашает — операция `decline` в `chat-ui` и метод `declineChatJoinRequest`.
- **README, `llms.txt`:** строки про `TelegramMenu`, `TelegramGraphProvider`, `TELEGRAM_VIA`, `TELEGRAM_ALLOWED_UPDATES`; `docs/guides/channel-package.md` §3 п. 2 — одно предложение про точки Telegram (пример `via`/`key` остаётся нейтральным).
- **Не затронуто:** `numbering.md` u7-school (нет строки серии `CH` и `TG`) и гайд «Telegram» — Ф12.

## Открытые вопросы

Ориентир переигрывания — как в Ф7/Ф8: «дёшево» — одна-две правки одного класса и тестов; «средне» — форма и несколько тестов; «дорого» — формы, на которые опираются Ф10–Ф12 и веха школы.

**Решения (2026-11-17):** С1 — **A** (orchestrator, очевидное: проект сам решает, вызывать ли `publish`, поэтому B — частный случай A; меню совпадает с приложением). С2 — **A** (ответ Нурболата, herald `q_pmeygjqqif`): журнал и DEBT-UI-27, перепривязка — веха школы. О1–О9 подтверждены. Т1–Т13 приняты; Т14 добавлен orchestrator.

### Стратегические (для Нурболата)

- **С1. Кто заносит команды бота в меню Telegram.**
  - Ситуация: у бота в личном чате есть меню команд (кнопка слева от поля ввода: «Мои задачи», «Назначенные мне»). Владелец запускает бота; список команд в Telegram должен совпадать с входами приложения. Выбираем, кто этот список записывает.
  - **A (рекомендую): пакет сам, при запуске.** Проект один раз вызывает `TelegramMenu.publish()`; в меню попадают точки `menu`, подпись — название входа («Мои задачи»), видно только в личном чате с ботом (в группах бот на команды молчит). Меню всегда совпадает с приложением. Список, который владелец вручную задал у BotFather для личных чатов, перезаписывается; если точек `menu` нет — меню не трогается.
  - **B: пакет только выдаёт готовый список, заносит владелец или проект.** Меню может разойтись с приложением: вход добавили, в меню его нет. Пакету не нужен метод `setMyCommands`.
  - Переиграть: дёшево до тега `v0.2.0` (один класс, один метод порта); после вехи школы — средне.
- **С2. Группа школы стала супергруппой.**
  - Ситуация: администратор включает в группе школы тему или публичную ссылку — Telegram превращает её в супергруппу, и у группы меняется номер. Приложение знало группу по старому номеру: исключить участника или принять заявку «по старому номеру» Telegram откажется.
  - **A (рекомендую): только запись в журнале.** При отказе Telegram с указанием нового номера приложение пишет «группа перенесена в супергруппу» (без номеров) и операция не проходит; администратор или проект перепривязывают группу на вехе школы (DEBT-UI-27). Пока группы школы нет в работе, пакет не усложняется.
  - **B: пакет отдаёт проекту новый номер.** Проект получает вызов `migrated(старый, новый)` и сам меняет связку «поток ↔ группа»; группа продолжает работать без вмешательства. Цена: новая форма в спеке приёма апдейтов, новые тесты, а перепривязка всё равно на проекте (ключ домена ↔ номер группы).
  - Переиграть A→B: средне (форма спеки, сигнал отказа, тесты), без данных и выкатки; до тега — дешевле.

### Очевидные — решить по рекомендации

- **О1. (очевидный — решить по рекомендации)** Шаг R: экспорт `CHAT_NODE_KINDS`, `CHAT_EDGE_KINDS` из `chat-ui` (правка вне `tg-bot`, по прецеденту шага R Ф8). Ревью Ф6 прямо назвало, что понадобятся; правила TG читают узлы по этим именам. Альтернатива — строки видов в `tg-bot` — расходится при переименовании в `chat-ui`. `ChatIds` не экспортируем: имя входа берётся из `props.entry`. Нужно подтверждение orchestrator, что шаг R входит в Ф9.
- **О2. (очевидный — решить по рекомендации)** Неизвестная ссылка (`/start <не из таблицы>`, неверный формат) ведёт на тот же вход, что и `/start`: новичок со старой или опечатанной ссылкой попадает в приложение, а не в тупик; неизвестная команда — прежнее «Такого входа нет.». Цена: опечатка в ссылке не видна человеку (в логе записи нет — это ввод человека).
- **О3. (очевидный — решить по рекомендации)** Эхо: любой `chat_member` с `from` = бот отсекается без записи (ban, unban, approve). Домен сам инициировал операцию; повторный сигнал `left`/`joined` дал бы петлю (info аудита Ф7). Опора — вывод «`from` = бот» (не подтверждён, чек-лист Ф11).
- **О4. (очевидный — решить по рекомендации)** `invite` не объявляется; операции «отклонить заявку» нет (DEBT-UI-28). В `chat-ui` контракт не расширяем.
- **О5. (очевидный — решить по рекомендации)** `chat_member` — единственный источник `joined`/`left`; служебные сообщения о вступлении не читаются — иначе одно вступление дало бы два сигнала. Следствие: вступления и выходы людей приложение видит, только если бота сделали администратором группы; добавление и удаление самого бота (`my_chat_member`) — всегда. Фраза — в гайд Ф12 и чек-лист Ф11.
- **О6. (очевидный — решить по рекомендации)** `setMyCommands` — `scope: all_private_chats`: в группах бот на команды молчит, и команды в их меню были бы пустыми.
- **О7. (очевидный — решить по рекомендации)** Регистр: имя команды — в нижний, параметр ссылки — как есть. Закрывает замечание ревью Ф8 о `/Cancel`.
- **О8. (очевидный — решить по рекомендации)** `startgroup` и команды в группах — ничего; `my_chat_member` в личном чате (блокировка бота) — ничего. Автоподключение группы по ссылке и учёт блокировок — веха школы.
- **О9. (очевидный — решить по рекомендации)** Приложение Telegram в графе Ф9 — отдельная сцена тестов на `ExampleDialogAppDef` с `TELEGRAM_CAPABILITIES`; `ExampleDialogArch` и снимки не трогаем (Ф10).

### Тактические

- **Т1.** Порядок «точки входа и граф (B) → сообщество (C)» — сообщество использует спеку и сигналы, собранные в B.
- **Т2.** Имена: `TelegramEntryTable`, `TelegramMenu`, `TelegramGraphProvider`, `TelegramCommunity`, `TELEGRAM_VIA`, `TELEGRAM_PROVIDER`, `TELEGRAM_ALLOWED_UPDATES`, `UNKNOWN_ENTRY`; правила — `TelegramViaRule`, `TelegramKeyRule`, `TelegramDuplicateRule`, `TelegramReservedRule`, `TelegramStartRule`, `TelegramMenuRule` (`id = 'TG-01'`…).
- **Т3.** Часы `now?: () => number` (мс) в `TelegramMessengerSpec`, по умолчанию `Date.now`. A (рекомендую) — `until_date` в страховку; B — ban без срока: unban-сбой оставляет человека в бане навсегда.
- **Т4.** Описание команды — `label` входа. Вариант — `description` входа, он длиннее и часто не для меню. Рекомендую `label`.
- **Т5.** Нет точек `menu` — `publish` не вызывает порт (не затирает список владельца). Вариант — пустой список; не рекомендую.
- **Т6.** `communities?` необязательно (учебный пример без сообщества); `bot` обязателен — без него эхо не отсечь.
- **Т7.** Схемы `via`/`key` точки в правилах — своя `looseObject` (props уже проверены видом графа; вторая проверка — для своего вывода).
- **Т8.** `TelegramLog.signalFailed(kind)` принимает виды сигналов беседы и сообщества; новые операции `exclude`, `approve`, `invite`, `publishMenu`.
- **Т9.** Разбор целого со знаком — отдельная функция `integer`/`signedInteger` в `telegram.const.ts`-соседе; существующий `POSITIVE_INTEGER` (`telegram.const.ts:44`) для личных чатов не меняется.
- **Т10.** `TestUpdates` — имена методов группы допущение; `message_id` — `Map<chat, number>`.
- **Т11.** `MemoryBotApi.failOn(method, failure)` и `holdOn(method)` — по запросу сцен 29 и 34; `failNext`/`throwNext` не меняются.
- **Т12.** Описание нарушений TG-02 — формат в скобках берётся из констант (`COMMAND_KEY`, `LINK_KEY`), общий с приёмом.
- **Т13.** Номера: D-UI-64, D-UI-65; DEBT-UI-27, DEBT-UI-28 (сверено orchestrator: последние — D-UI-63, DEBT-UI-26).
- **Т14 (orchestrator).** `restricted` — в группе, только если `is_member: true`; `restricted` с `is_member: false` — вне группы (ограничен, но вышел). Схема требует `is_member` у `restricted`.

## Правила (ID)

- ARC-08 — публичные входы `dmg-core`, `dmg-core/graph`, `dmg-ui`, `dmg-ui/graph`, `dmg-ui/chat-ui`; ARC-09 — без `process.env` и глобалов сети (`NetworkGlobalScanner`); ARC-13 — префикс `TG` не из пакета `dmg-core`, один префикс — один поставщик.
- ERR-01 — `receive`, `publish`, операции группы не бросают; ERR-06 — ветки по виду апдейта, сигнала, способа точки и итога с `never`; ERR-07 — лог без данных.
- CODE-01 — типы в `*.types.ts` (спека таблицы, меню, сообщества, исход апдейта); CODE-02 — TS `private`; CODE-04 — JSDoc ≤ 6 строк, `D-UI-N` одна, в шапке.
- TST-04 — без таймеров (очередь — `holdOn`, часы — параметр); TST-08 — отсев и очередь сообщества, таблица ссылок и CH-02/CH-03 в `tg-bot` не перепроверяются; TST-09 — тесты кода `tg-bot`, `MemoryBotApi` — по контракту подставного порта.
- Пакет: D-UI-34, D-UI-57 (граф `chat-ui`), D-UI-59, D-UI-60 (сообщество, CH-03), D-UI-61, D-UI-62, D-UI-63.
- Проверки репо: `CoreImportScanner`, `PackageDirections`, `PackageManifest`, `RuleCatalog`, `DocsLinkChecker`, `NetworkGlobalScanner`.

## Расхождения spec и плана с кодом

1. **ФР-14 «кнопка меню — точка входа».** Апдейт нажатие кнопки меню от набранной команды не отличает: кнопка по умолчанию открывает список команд, выбор вставляет `/команда`. `via: 'menu'` — не отдельный маршрут приёма, а команда, публикуемая в списке (`TelegramMenu`).
2. **Риск Ф7/Ф8 «несколько вступивших в одном апдейте — по сигналу на участника».** `ChatMemberUpdated` несёт одного участника (выписка); «несколько» бывает только в служебном сообщении `new_chat_members`, которое пакет не читает (О5). `SignalOutcome` — вариант с одним сигналом, не массив; «`receive` по одному сигналу» выполняется само.
3. **`CommunityPort.invite` обязателен** (`messenger.types.ts:119-126`), хотя Telegram `invite` не объявляет, — реализация-отказ (кандидат в долг платформы: метод порта необязателен, когда нет в возможностях).
4. **ФР-11 «свой префикс у `tg-bot`».** `RULE_PREFIXES` (`checks/rule-catalog.ts:9`) без `TG`, его список закреплён тестом (`rule-catalog.test.ts:54-56`); `numbering.md` u7-school не содержит ни `TG`, ни `CH` (Ф6) — правка записей в Ф12 (ФР-19).
5. **Ф8 (Т11): «таблица точек входа заменит ветку по имени»** — заменяет ещё и `/start`: теперь это точка таблицы (`telegram-signals.ts:140-146`), а TG-05 страхует её отсутствие.
6. **`ConversationSignal.param` не читается нигде** (`conversation.types.ts:53-55`, `conversation.ts:288-297`); параметр ссылки не доходит до экранов — только выбирает вход таблицей. Передача параметра экрану — отдельное решение (веха школы или следующий трек).
7. **Ф8 (О1, D-UI-62) закрепил «апдейты участников — ничего» тестами** (`telegram-signals.test.ts:380-388`, `telegram-updates.test.ts:206-215`) — переписываются в A2; формула апдейта в тестах (`{ chat, from, date }` без `old_chat_member`) не по новой схеме.
8. **План Ф9 не называет шага R** (`chat-ui` экспорт видов); ревью Ф6 («Ф9: `CHAT_NODE_KINDS`… не экспортируются — понадобятся») называет — О1.
9. **ФР-17 «что потребуют сигналы сообщества»:** правок ядра и контракта `chat-ui` Ф9 не требует.
10. **Ф7 «`exclude` = ban + unban, мягко, как сейчас»** — нынешний бот банит на 60 с (`bot-transport.ts:522-525`), а в Ф7 это не записано; Ф9 сохраняет срок как страховку (Т3). `approve_join` у нынешнего бота зарезервирован без реализации (`:538-541`) — `approve` в Telegram новый.

## Риски для следующих фаз

- **Ф10:** приложение Telegram в графе примера (`ExampleDialogArch` — отдельный решение: добавить Telegram как третье приложение или сцену теста); `TelegramGraphProvider` область по имени возможностей — не сломается при смене представления; отключённая кнопка заменит строку выбора (Т5 Ф8).
- **Ф11, чек-лист и адаптер:**
  - `allowed_updates` = `TELEGRAM_ALLOWED_UPDATES`; бот — администратор группы, иначе `joined`/`left` не придут;
  - `bot` — из `getMe`; адаптер `setMyCommands` на `grammy`; `GrammyError` → значение отказа с `parameters.migrate_to_chat_id`;
  - `from` = бот при ban, unban, approve (отсев эха) — сколько апдейтов и с каким `from`;
  - `ban` в супергруппе удаляет сообщения; `approve` без `can_invite_users` — отказ; регистр входящих команд; `restricted` без членства;
  - подлинность апдейта (вебхук с секретом) — из Ф8.
- **Ф12:** гайд «Telegram» (точки входа, меню, сообщество, права бота в группе); `numbering.md` (серии `CH`, `TG`); `llms.txt`, README.
- **Веха школы:**
  - перепривязка группы при миграции (DEBT-UI-27); отклонение заявки (DEBT-UI-28);
  - регистрация гостя и параметр ссылки как приглашение (`startgroup`, параметр не доверенный — привязка потока к группе только через проверку на стороне домена);
  - `keys`/`handles` на связке поток ↔ группа (handle со знаком);
  - имя бота в суффиксе `/команда@бот` не сверяется с собственным (в личном чате чужой суффикс принимается) — `username` в спеке, если понадобится.
- **Top-level `await` `ExampleDialogArch`** (риск Ф6): сцены графа Telegram импортируют `dmg-ui/chat-ui/testing` — прогонять `bun run check` целиком.

## Критерии приёмки

1. `bun run check` зелёный; тестов не меньше 1993 плюс новые; снимков ровно 14 без `-u`; `git diff 2e7b12d -- packages/core packages/chat-ui/testing/example/__snapshots__ acceptance` пуст; `git diff 2e7b12d --stat -- packages/chat-ui` — только строка экспорта видов в `src/index.ts` и список в тесте состава.
2. **Критерий 6 (Telegram):** сигнал `joined`/`left`/`added`/`removed`/`requested` от апдейта вызывает объявленный UC (сцена 35); реакция `exclude` — `banChatMember`+`unbanChatMember`, `approve` — `approveChatJoinRequest`; оба — узлы графа с приложением Telegram (сцена 10).
3. **Критерий 7:** тест на каждое правило TG-01…TG-06 — нарушение с ID в отчёте `arch:check` (сцены 11–16); реакция `invite` в приложении Telegram — `CH-03` (сцена 18); `RuleCatalog` видит все TG в коде и `rules.md`.
4. Точки входа: `command`, `menu`, `link` проходят на подставном порту; параметр ссылки не попадает в сигнал и не влияет на личность (сцены 1–7, 40); `TelegramMenu.publish` — один `setMyCommands` (сцены 8–9).
5. Сообщество на подставном порту: перевод апдейтов, эхо бота, операции, очередь, отказы, лог без данных (сцены 20–38); `receive` и `publish` не бросают.
6. Ф8 не сломана: сторис и перезапуск на Telegram зелёные; тестов, закреплявших «вход по имени» и «участники — ничего», нет в первоначальной редакции, их сценарии перенесены (список — «Сохраняемое поведение»).
7. `smoke: ok`; входы `dmg-ui/tg-bot` и `dmg-ui/chat-ui` — состав по сцене 19.
8. Аудит `dmg-security-auditor` без `error`; ревью принято после правок.
9. Документы: D-UI-64, D-UI-65, уточнены D-UI-61…63, раздел «Правила Telegram» и «Ограничения» в `rules.md`, DEBT-UI-27, DEBT-UI-28 (шапка — DEBT-UI-28), README, `llms.txt`.
10. Ответ на С1 и С2 учтён: A — как описано; B — меняет шаги B и C, перечень сцен и состав порта (`setMyCommands` — ни при B С1; `migrated` — при B С2).

## Отчёты

### Черновик брифа (`dmg-tech-lead`, Sonnet 5.5, 2026-11-17)

Прочитано: spec (ФР-11, ФР-14, критерии 6–7), plan Ф9, брифы Ф6, Ф7, Ф8 (риски, ревью, аудит), выписка Bot API 10.4, код `packages/tg-bot/{src,testing}`, `chat-ui/src/{graph,community,messenger,conversation}`, `checks/rule-catalog*.ts`, `checks/core-import-scanner.ts`, `checks/package-manifest*.test.ts`, `docs/reference/rules.md`, `docs/decisions.md` (D-UI-61…63), `debt.md`, `dmg-core` (`ProviderRuleChecker`, `PACKAGE_RULE_PREFIXES`), `runners/u7-bot/src/infra/bot-transport.ts` (источник). Тесты не запускались (по условию вызова).

Что удивило в коде (к разбору):

1. `CommunityPort.invite` обязателен в типе, хотя возможности мессенджера могут `invite` не объявлять (`messenger.types.ts:119-126`) — вынуждает реализацию-отказ.
2. `ConversationSignal.param` описан и нигде не читается (`conversation.types.ts:53-55`): Ф8 аккуратно разбирал `START_PARAM`, а параметр дальше сигнала не живёт.
3. `RULE_PREFIXES` — константа с тестом на состав (`rule-catalog.test.ts:54-56`); `numbering.md` u7-school не знает серию `CH`, выданную в Ф6.
4. Два счётчика `message_id`: `MemoryBotApi` — по чатам (`memory-bot-api.ts:48-52`), `TestUpdates` — один на все (`test-updates.ts:16-21`); сценарии нажатия подставляют `messageId` руками.
5. Риск «несколько вступивших в одном апдейте» (Ф7, Ф8) относится к служебному сообщению, а не к `chat_member`; в брифах Ф7/Ф8 он записан как свойство апдейтов участников.
6. `BotApiRefusal.parameters` знает только `retry_after` (`bot-api.types.ts:67`), хотя `ResponseParameters.migrate_to_chat_id` есть в Bot API.
7. `CHAT_ENTRY_POINT_PROPS` и виды узлов `chat-ui` не экспортируются: правилам другого пакета приходится дублировать схему свойств.
8. Нынешний бот в `my_chat_member` считает «в группе» только `member` и `administrator` (`bot-transport.ts:419-420`), без `creator` и `restricted`; новое правило шире — расхождение поведения (создатель группы, добавивший бота, не меняет статус самого бота, поэтому на практике безвредно).
9. `exclude` у нынешнего бота банит на 60 с (`bot-transport.ts:522-525`), и `until_date` там — тихая страховка от сбоя unban; в брифе Ф7 об этом ни слова.

### Разбор orchestrator (Opus, 2026-11-17)

Сверено с кодом на `2e7b12d`: последние номера — D-UI-63 (`docs/decisions.md`), DEBT-UI-26 (`debt.md:5`); `CommunitySignalKind` уже содержит пять видов, `CommunityOperation` — `exclude`, `approve`, а `CommunityPort.invite` обязателен (`messenger.types.ts:61-126`); `ChatAppSpec.entryPoints` и `ChatEntryPointSpec` есть (`chat-graph-provider.types.ts:12-29`); `GraphBuilder.build` принимает виды поставщика как есть (`dmg-core/src/graph/graph-builder.ts:41`) — пустые `kinds()` проверяет первая красная сцена (п. 3).

- **С1 — A** без вопроса (очевидное). **С2 — A** — ответ Нурболата (herald `q_pmeygjqqif`; A1 начат до ответа — от С2 не зависит).
- **О1–О9 — подтверждены;** О1: шаг R (экспорт `CHAT_NODE_KINDS`, `CHAT_EDGE_KINDS`) входит в Ф9 — единственная правка `chat-ui`.
- **Т1–Т13 — приняты;** **Т14** (orchestrator): `restricted` — в группе только с `is_member: true` (п. 5, сцена 20, «Внешние зависимости»).
- **Bot API 10.4** — выписка orchestrator через web-fetch на 2026-11-17 (scratchpad); неподтверждённое — таблица «Внешние зависимости», проверка — чек-лист Ф11.
- **Память субагентов:** в заданиях — без больших счётчиков повторов `{0,N}` в sed/grep, обрезка строк — `cut -c1-N`, без фоновых процессов.

### Шаг A1 — red-тесты точек входа, меню, графа и правил TG (`dmg-test-designer`, Sonnet, 2026-11-17)

Сценарии 1–19 и `MemoryBotApi.setMyCommands`. Новые: `entries/telegram-entry-table.test.ts`, `entries/telegram-menu.test.ts`, `graph/telegram-graph-provider.test.ts`, `graph/rules/telegram-{via,key,duplicate,reserved,start,menu}.rule.test.ts`; помощник сцен `testing/telegram-graph-scene.ts` (не экспортируется; в `src/` его не пустил бы `CoreImportScanner`). Правлены: `telegram-signals.test.ts` (11 тестов «вход по имени» заменены таблицей), `telegram-updates.test.ts`, `telegram-messenger.test.ts` (значения возможностей), `memory-bot-api.test.ts`, `telegram-story.test.ts` (мир с `entryPoints`, `bot`), `checks/rule-catalog.test.ts` (TG), `checks/package-manifest.chat-ui.test.ts`. Итог: 1980 pass, 54 fail, 9 файлов не загружаются (нет модулей); `biome` чистый, `tsc` — только отсутствующие модули и члены.

Допущения для B: `TelegramEntryTable(entryPoints)` с `command(name)`/`link(param)` → `string | undefined`; `new TelegramSignals({ entryPoints, bot }).of(update)` — хелпер `signal` прежних ~40 тестов перевести на экземпляр с таблицей `[start command start]`; формат TG-02 — `([a-z0-9_]{1,32})` и `([A-Za-z0-9_-]{1,64})`; id точки `<app>/point-<entry>-<n>`; значения `TELEGRAM_CAPABILITIES` (п. 6) правит B — поле `community` мессенджера остаётся за C; ссылки `D-UI-64` в шапках — на B.

Решения orchestrator по вопросам: точка `menu` на вход, которого нет в Def, — бросок конструктора `TelegramMenu` (как «точка → вход» в графе, Т3 Ф6; `publish` не бросает); бросок сборки при неверном `bot` — сцена A2.

### Шаг B — точки входа, меню, граф и правила TG (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `5349211`

`entries/` (`TelegramEntryTable`, `TelegramMenu`, `TELEGRAM_VIA`, `UNKNOWN_ENTRY`, форматы ключей), `graph/` (`TelegramGraphProvider` `dmg-ui-tg` 0.1.0 с пустыми видами и вкладом — `dmg-core` принял без эскалации; область — `telegram-apps.ts`; правила TG-01…06), `TelegramSignals` экземпляром `{ entryPoints, bot }` (бросок сборки при неверном `bot` — уже здесь), `setMyCommands` в порту и `MemoryBotApi`, общий `BotApiCaller` (вызов порта вынесен из мессенджера для меню), значения `TELEGRAM_CAPABILITIES.community` по п. 6, `TELEGRAM_ALLOWED_UPDATES` (экспорт — по тесту состава; связка со схемой — C), шаг R (`chat-ui/src/index.ts` +5/−1), `RULE_PREFIXES` + `TG`; D-UI-64, уточнён D-UI-62, `rules.md` («Правила Telegram», «Ограничения»), README, `llms.txt`, `channel-package.md`.

Правки тестов A1: порядок id в TG-03 — по id узлов (граф `dmg-core` хранит узлы отсортированными; ограничение — в `rules.md` и JSDoc правила); хелпер `signal` — на экземпляр; в `telegram-story.test.ts` журнал без `setMyCommands` (нет `chat_id`). Отклонение: `BotCommandScope = { type: string }` — под форму тестов (к ревью: литералы видов области).

Гейт orchestrator: `bun run check` — 2099 pass, 0 fail, 14 снимков; `git diff 2e7b12d --stat -- packages/core acceptance packages/chat-ui` — только `chat-ui/src/index.ts`; `smoke git+file://…#5349211` — ok. Промежуточно до C: возможности объявляют сообщество, а поля `community` у мессенджера ещё нет — закрывает шаг C.

### Шаг A2 — red-тесты сообщества (`dmg-test-designer`, Sonnet, 2026-11-17)

Сценарии 20–40. Новые: `community/telegram-community.test.ts` (28–33, 36), `testing/updates/test-updates.test.ts` (38), `testing/telegram-community.story.test.ts` (34, 35). Дополнены: `telegram-signals.test.ts` (20–26, 39, 40, бросок при неверном `bot`), `telegram-updates.test.ts` (23, 26, 27, 36), `memory-bot-api.test.ts` (37), `telegram-messenger.test.ts` (поле `community`). Переписано (удаление): «`my_chat_member`, `chat_member`, `chat_join_request` — ничего» в двух файлах. Итог: 2125 pass, 173 fail (нет методов порта, `failOn`/`holdOn`, построителя группы, `community`, `now`, варианта `community`, `communities`); сцены 34–35 падают на сборке мира — автор C вправе править сцену.

Допущения для C: `until_date = Math.floor(now / 1000) + 60`; `RefusedUpdateKind` + три вида сообщества; небезопасное целое `chat.id` — отказ `schema` (`IdSchema`), не `chat`; `failOn`/`holdOn` одноразовые, вызов в журнале при входе; `BotApiFailNext.parameters` + `migrate_to_chat_id`; `TestUpdates`: `groupText(chat, user, text)`, `joined(chat, user, by)`, `left(chat, user, by)`, `botAdded(chat, by)`, `botRemoved(chat, by)`, `joinRequest(chat, user)`.

Решения orchestrator по вопросам: небезопасное целое — `schema` (принято); **канал** (`my_chat_member`/`chat_member` с `chat.type === 'channel'`) — ничего без записи, как `channel_post`: бот, добавленный в канал, — не ошибка и не шум; `id ≥ 0` у группы и личный чат в `chat_member`/`chat_join_request` — отказ `chat`; сцена `bot` в `TelegramUpdates` — одна (0, −5, 1.5), достаточно.

### Шаг C — сообщество Telegram (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `b21d372`

Порт: `banChatMember`, `unbanChatMember`, `approveChatJoinRequest`, `parameters.migrate_to_chat_id`, `BotApiFailure.migrated()`. Апдейты: схема группы, `TelegramCommunitySignals` (отдельный класс рядом с `TelegramSignals`), вариант `community` в `SignalOutcome`, `communities?` в спеке, эхо бота, канал — «ничего». Операции: `TelegramCommunity` (`exclude` = ban до `floor(now/1000)+60` + unban `only_if_banned`, `approve`, `invite` — отказ без вызова), поле `community` и часы `now?` у мессенджера; лог (`badTarget`, `notDeclared`, `migrated` — сверх брифа). `MemoryBotApi` (`failOn`, `holdOn`), `TestUpdates` (группа, `message_id` по чатам). Документы: D-UI-65, уточнены D-UI-61…63, DEBT-UI-27, DEBT-UI-28, README, `llms.txt`.

Правки тестов A2: канал в `chat_member`/`my_chat_member` — `ignored` (решение orchestrator; канал в `chat_join_request` — отказ `chat`, своя сцена); типизация сравнения `TELEGRAM_ALLOWED_UPDATES`; `brokenResult` — три метода; сцена очереди — «ход» через `crypto.subtle.digest` вместо микрозадач (ключ отсева `Communities` считает WebCrypto; к ревью — сцена зависит от `Sha256` `chat-ui`). Из D-UI-65 убрана ссылка на фазу трека (`TrackReferenceScanner`).

Гейт orchestrator: `bun run check` — 2297 pass, 0 fail, 14 снимков; diff `packages/core acceptance packages/chat-ui` — только `chat-ui/src/index.ts`; `smoke …#b21d372` — ok. К аудиту и ревью: опора эха на «`from` = бот»; `unreadable` в `telegram-signals.ts` (`Object.hasOwn`, приведение к `Record`); `D-UI-N` в JSDoc полей; `Date.now` по умолчанию и ARC-09.

### Аудит безопасности (`dmg-security-auditor`, Opus, 2026-11-17) — диапазон `2e7b12d..b21d372`

Итог: **принять**; `error` нет, одно `warn`, три `note`.

| Уровень | Место | Что | Решение orchestrator |
|---|---|---|---|
| warn | `community/telegram-community.ts:44` | `until_date` не проверяется: `now` в секундах или `NaN` даёт срок в прошлом или `null` — при отказе unban бан вечный | шаг F: `Number.isSafeInteger` и нижняя граница (> 1 600 000 000 с), иначе `rejected` без вызова и `error` без данных; тесты `NaN` и секунды |
| note | `community/telegram-community.const.ts:8` | 60 с — лишь 30 с запаса над порогом «навсегда» при отставании часов сервера | шаг F: срок 300 с (исключённый и так вне группы); синхронность часов — в чек-лист Ф11 |
| note | `updates/telegram-community-signals.ts:25, 38-53` | неверный `bot` у проекта тихо глушит действия человека; `my_chat_member` не сверяет `new_chat_member.user.id === bot` | шаг F: самопроверка — несовпадение → `error` «id бота не совпадает» без id, сигнала нет; «один токен — один исполнитель операций» — в чек-лист Ф11 |
| note | `updates/telegram-updates.ts:33` | `signals.of` вне `try`: объект с бросающим геттером бросит из `receive` | шаг F: обернуть, итог — отказ `schema` |

### Ревью фазы (`dmg-reviewer`, Opus, 2026-11-17) — диапазон `2e7b12d..b21d372`

Итог: **принять после правок**; `error` нет, два `warn`, двенадцать `note`; выборочно 547 pass.

| Уровень | Место | Что | Решение orchestrator |
|---|---|---|---|
| warn | `telegram-signals.test.ts:257, 304, 340-383` | TST-08: правила таблицы перепроверяются сверх `telegram-entry-table.test.ts` | шаг F: по одной сквозной сцене команды и ссылки |
| warn | `telegram-community.test.ts:~95-150, 224-258, 215, 408` | TST-08 (повтор Ф8): таблицы «код → причина», «не бросает», «description ≤ 200» дублируют `bot-api-failure.test.ts` | шаг F: по сцене на ветку итога |
| note | `graph/telegram-graph.types.ts:9` | «в порядке таблицы» — граф отдаёт по `id` | F: исправить фразу |
| note | `bot-api-failure.ts:29`, `bot-api.types.ts:110`, `telegram-messenger.ts:45` | CODE-04: второй `D-UI-65` в JSDoc | F: убрать |
| note | `entries/telegram-menu.ts:10-18` | CODE-04: JSDoc 7 строк | F: сократить |
| note | `bot-api.types.ts` | `BotCommandScope = { type: string }` | F: литерал `'all_private_chats'`, в тесте `as const` |
| note | `telegram-community.ts:104-108`, `bot-api-caller.ts:36` | две `warn` на один отказ с миграцией | F: одна запись — `migrated` вместо `refused` |
| note | `updates/telegram-updates.const.ts:7` | `START_PARAM` дублирует `LINK_KEY` (Т12) | F: приёму брать `LINK_KEY` |
| note | `telegram-community.const.ts:5`, `telegram-community.ts:120`, `telegram-messenger.ts:~291` | `MEMBER_HANDLE` и `integer()` повторяют разбор (Т9) | F: одна функция разбора целого рядом с `telegram.const.ts` |
| note | `updates/telegram-signals.ts:44, 80` | проверка `bot` — в `TelegramSignals`, нужна `TelegramCommunitySignals`; имя `kind_` | F: перенести; `kind_` → `community` |
| note | `updates/telegram-updates.const.ts:38`, `.types.ts:48` | три списка видов апдейта сверяются вручную | F: `satisfies readonly RefusedUpdateKind[]` |
| note | `telegram-community.story.test.ts:254-261` | TST-08: «незнакомая группа» — зона `Communities` | F: убрать |
| note | `telegram-messenger.test.ts` (сцена `community`) | TST-09: `typeof … === 'function'` | F: убрать |
| note | `memory-bot-api.test.ts:335, 351, 474`; `telegram-updates.test.ts:355-398, 549` | `failNext`/`throwNext` по каждому методу; повтор разбора в updates | F: по одной сцене; updates — маршрут и лог |

Ответы ревьюера: TG-03 по `id` — приемлемо (ограничение записано); сцена очереди через `crypto.subtle.digest` не ломкая, но чище — `MemoryBotApi.reached(predicate)` (orchestrator: делаем в F, опора на `Sha256` уходит); `BotApiCaller` — зона ясная; `TelegramCommunitySignals` отдельно — граница верная, разбор вида апдейта цепочкой `if` без `never` допустим; лог сверх брифа — ERR-07 соблюдён.

В брифы следующих фаз:
- **Ф10:** `operation` в вызовах `caller.call` мессенджера (`show`, `update`, `retire`) — `meta` как у сообщества; приложение Telegram в `ExampleDialogArch` — область TG по имени возможностей выдержит.
- **Ф11:** адаптер `setMyCommands` и `BotCommandScope`; `bot` из `getMe`; `GrammyError` → `parameters.migrate_to_chat_id`. Чек-лист: `from` = бот при ban, unban, approve; бот — администратор; `allowed_updates` = `TELEGRAM_ALLOWED_UPDATES`; часы сервера синхронны; один токен — один исполнитель операций (старый `u7-bot` на том же токене глушится эхом).
- **Ф12:** гайд «Telegram» — меню (`publish` при старте), TG-03 называет узлы в порядке `id`, `joined`/`left` только при боте-администраторе; `numbering.md` — серии `CH`, `TG`; кандидаты в машинную проверку — CODE-04 (длина JSDoc) и TST-08 (таблица «код → причина» вне `bot-api-failure.test.ts`), оба — повтор Ф8.

### Правки по аудиту и ревью и итог фазы (автор `general-purpose`, Sonnet, 2026-11-17) — `dmg-ui` `210bb65`

Аудит — все четыре строки: срок бана 300 с (`EXCLUDE_BAN_SECONDS`), проверка `until_date` (`Number.isSafeInteger`, > `MIN_UNIX_SECONDS`) → иначе `rejected` без вызова и `TelegramLog.badClock`; самопроверка `my_chat_member` — новый исход `wrongBot`, `error` «id бота не совпадает» без id (для любого чата); `signals.of` в `try` → отказ `schema`. Ревью — все четырнадцать строк: TST-08/09 чистка (≈ 36 тестов удалено, ≈ 20 добавлено), CODE-04, `BotCommandScope = { type: 'all_private_chats' }`, одна запись `migrated` в `BotApiCaller`, `LINK_KEY` вместо `START_PARAM`, `telegramInteger(value, 'positive' | 'negative')` (`messenger/telegram-integer.ts` — функция: biome не пускает класс только со статикой), проверка `bot` в `TelegramCommunitySignals`, `satisfies readonly RefusedUpdateKind[]`. `MemoryBotApi.reached(predicate)` — сцена очереди без WebCrypto. `TEST_UPDATES.botId` совпал с `BOT` тестов приёма.

**Итог фазы.** Коммиты `dmg-ui`: `5349211`, `b21d372`, `210bb65` (не запушены); диапазон `2e7b12d..210bb65` — 70 файлов, +5147 −255. Тесты 1993 → 2281, 14 снимков; `smoke` ok. Критерии фазы: тест на каждое правило TG-01…06 (нарушение с ID в отчёте); точки входа (`command`, `menu`, `link`) и сообщество (`joined`, `left`, `added`, `removed`, `requested`; `exclude`, `approve`) проходят на подставном порту; `check` зелёный. `packages/core`, снимки, `acceptance` не тронуты; `chat-ui` — только экспорт видов (шаг R). Решения: С1 — A (orchestrator), С2 — A (Нурболат); D-UI-64, D-UI-65; DEBT-UI-27, DEBT-UI-28.
