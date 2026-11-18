# Бриф среза: сообщество на сигналах `dmg-ui` (Ф7)

Фаза 7 трека `dmg-ui-school_20261118`. Закрывает ФР-15, часть ФР-17 (группа), критерий 8. База — `bun run check` на старте фазы (число — в разделе «Отчёты»). Группа сообщества уходит из `SchoolBridgeController` на сигналы `dmg-ui`; вызов — два UC модуля `user` от имени системы. Черновик — `dmg-tech-lead` (Sonnet). Автор — `dmg-domain-author` и `dmg-api-author` (домен, прикладной слой), затем `general-purpose` (раннер); ревью — `dmg-reviewer`. Стратегических вопросов нет.

## Расхождения плана с кодом

1. **Регистрацию гостя в группе сегодня делает не мост-контроллер, а старое приложение UI.** `U7BotUiApp.handleMessengerEvent` (`runners/u7-bot/src/core/ui-app.ts:66-76`) зовёт `ensureRegisteredGuest` на событие ЛЮБОЙ группы раньше цепочки контроллеров. Сценарий «вступил незнакомый → GUEST + SUBSCRIBER» (`tests/e2e/guest-registration.e2e.test.ts:~70-90`) держится на этой паре. Группа сообщества уходит в `dmg-ui` мимо старого механизма, поэтому регистрации нужно новое место. `TelegramGuests` (`src/ui/bot/telegram-guests.ts:50-73`) принимает только личные чаты, его правило надо расширить (Р-4).
2. **«Группа потока → старому, чужая группа → никому» диспетчер не различит.** Он знает только id группы сообщества (потоки лежат в репозитории потоков). Все группы, кроме сообщества, идут старому, как сейчас. Старый механизм на чужой группе регистрирует гостя и отвечает `pass`. «Никому» читается как «беседе `dmg-ui` не отдаётся». Поведение чужой группы не меняем (Р-6).
3. **Диспетчеру и `SchoolBridge.install` id группы сообщества негде взять.** `BotDispatcherSpec` и `SchoolBridgeInstallSpec` (`src/bridge/bridge.types.ts`) его не несут; нужен новый обязательный параметр (Р-5).
4. **Схема сырого апдейта моста не читает апдейты участников группы.** `BRIDGE_UPDATE_SCHEMA` (`bridge.const.ts:67-84`) знает только `message` и `callback_query`. `UpdateRoutes.chat` (`update-routes.ts:42-49`) для `chat_member`, `my_chat_member`, `chat_join_request` возвращает `undefined`, и эти апдейты идут без очереди. Нужны правка схемы и ключ очереди (Р-5, Р-7).
5. **Группа потока и P4-63, 64, 67 диспетчер не проходят.** Они идут на `TestBotTransport` с цепочкой контроллеров (`tests/e2e/group-events.e2e.test.ts`). Доказательство «группа потока → старому» через диспетчер — новый тест `bot-dispatcher.test.ts`. P4-тесты остаются как есть.
6. **Id группы — из `school`, не из конфига.** Раннер конфиг не читает (ARC-09): `app.school.communityGroup.id` (число < 0, `main.ts:80`, `platform/app/src/school/school.ts`). Ключом сообщества для домена id быть не может.
7. **Порт `Communities` требует модуль `user` в приложении набора.** `OpenSchoolAppDef` (`domain/src/open-school.app.ts:19`) уже включает `UserModuleDef`; новых `dependsOn` не нужно.
8. **`S-8` из Ф4 (`DevPersonaBotApi` не перенаправляет `banChatMember`, `unbanChatMember`, `approveChatJoinRequest`) здесь не нужен.** Реакций сообщества нет, операций над группой бот не вызывает.
9. **Различия поведения мелкие, видимых пользователю нет.**
   - Незнакомый, вышедший из группы, раньше получал запись гостя (регистрация шла на любое событие). Теперь регистрируем только вступившего и добавившего бота.
   - Другие боты, вступившие в группу, раньше регистрировались как гости. Теперь нет.

## Границы

- Трогаем:
  - `domain/src/user/**` — Def двух UC, метод агрегата, контракт, тест состава.
  - `modules/user/src/**`, `modules/user/about.md`.
  - `runners/u7-bot/src/ui/bot/**` — манифест, порты ключа, `Communities`, регистрация.
  - `runners/u7-bot/src/bridge/{bot-dispatcher,update-routes,bridge.const,bridge.types,school-bridge,school-bridge-controller}.ts` и их тесты.
  - `runners/u7-bot/src/main.ts` — одна строка параметра.
  - `scripts/open-school-ui.graph.ts` — подключение манифеста к графу.
  - Тесты: `tests/e2e/group-events.e2e.test.ts` (только стенд школьной группы), `tests/e2e/guest-registration.e2e.test.ts`, `tests/helpers/bridge-world.ts` (параметр установки).
- Не трогаем: `dmg-ui`, `dmg-core`, `ui/open-school/**`, `platform/**` (кроме нового теста приложения, если автор решит класть его туда), `src/infra/bot-transport.ts`, `src/core/ui-app.ts`, `ensure-registered.ts` (регистрация старого механизма и группа потока — как есть), `data/`.
- Правок в `dmg-ui` и `dmg-core` не нужно: `Communities`, `strangers`, четыре порта, `TelegramUpdates.communities` уже в `v0.3.1`.

## Решения брифа

- **Р-1. UC.**
  - `joinCommunity` («стать подписчиком») и `leaveCommunity` («выйти из сообщества»): глагол + объект, файлы `join-community.uc.ts` и `leave-community.uc.ts`. Заготовка — `bun run gen uc user.user join-community --write` (dry-run без `--write`).
  - `type: 'command'`, агрегат `UserArDef`, `callers: ['system']`, `policy: allowAll` написан явно (D-UI-59 разрешает `allowAll` только при `callers: ['system']`). Своего `Rule` не заводим: право, которое выполняется всегда, — `allowAll` (`policy.md:25`).
  - `input: v.object({ userId: UserState.entries.uuid, community: UserCommunityName })`.
  - `output: v.object({})`: сигнал результат не читает, лишних данных человека не отдаём. Образец — `start-questionnaire.uc.ts`.
  - `errors: [UserErrors.NOT_FOUND]`; события не эмитятся, `calls` нет.
  - Реализация — по образцу `add-role-to-user.uc.ts`: `load` ищет по `userId` (нет — `NOT_FOUND`), `execute` зовёт метод агрегата и `uow.register`.
- **Р-2. Роль и ключ — решение домена, не UC.**
  - В `user.state.ts` рядом с `UserRoleName` добавить `UserCommunityName = F.picklist(['school'], …)` и таблицу «ключ → роль» `{ school: 'SUBSCRIBER' }`.
  - В `UserAr` — методы `joinCommunity(community, at)` и `leaveCommunity(community, at)`, которые делегируют в `addRole` и `removeRole`. Идемпотентность уже в них (`user.ar.ts:94-114`): повтор не меняет версию, снятие отсутствующей роли — `ok` без изменения, последняя роль заменяется на `GUEST`.
  - Роль — та же `SUBSCRIBER`, что у нынешнего кода. Ключ вне списка отсекает схема входа: это и есть «ключ ограничен одной группой» для аудита.
  - Контракт (`contract.ts`) экспортирует `JoinCommunityUcDef`, `LeaveCommunityUcDef`, тип `UserCommunity`.
- **Р-3. Манифест сообщества** — в канале, не в `ui/open-school` (пакет набора не видит `dmg-ui/chat-ui`, D-OS-1): `runners/u7-bot/src/ui/bot/open-school-bot.community.ts`, константа `OPEN_SCHOOL_COMMUNITY: ChatCommunitySpec`. Объект один — для графа и для `Communities`.

  | Манифест (`name`) | `signal` | UC | `input` |
  |---|---|---|---|
  | `joined` | `joined` | `JoinCommunityUcDef` | `{ userId: 'person', community: 'community' }` |
  | `botAdded` | `added` (`member` — добавивший) | `JoinCommunityUcDef` | то же |
  | `left` | `left` | `LeaveCommunityUcDef` | то же |

  - Манифестов на `removed` и `requested` нет: бота убрали — роли не меняются, `chat_join_request` — ничего. Реакций нет, `start()` не вызываем.
  - `strangers` не ставим: незнакомый до сигнала регистрируется (Р-4). Если регистрация отказала, сигнал пропущен с записью в лог, роль не меняется.
  - Подключить `community: OPEN_SCHOOL_COMMUNITY` в `OpenSchoolUiGraph.providers` (`scripts/open-school-ui.graph.ts`) — иначе CH-03 и граф ничего не знают о сигналах.
- **Р-4. Регистрация гостя из сырого апдейта группы** — внутри `TelegramGuests.register` (вторая копия правил остаётся одна — долг C-DEBT-58 прежний).
  - Спека получает `community: string` (handle группы, `String(school.communityGroup.id)`).
  - Для `chat_member` в этой группе, если `new_chat_member.status` — «в группе» (`member`, `administrator`, `creator`, `restricted` с `is_member === true`), а пользователь не бот, регистрируем `new_chat_member.user`.
  - Для `my_chat_member` про `bot` проекта с таким же «в группе» статусом регистрируем `from`, если он не бот.
  - Имя — `first_name.trim() || 'друг'`, ник — `username`, регистрация от `botAdminUuid`, `TELEGRAM_ID_TAKEN` — успех.
  - Выход, `removed`, `chat_join_request`, чужие группы, бот-участник — ничего. Не бросает; сбой — запись без данных (ERR-07).
  - Схема разбора — `v.looseObject` по образцу `UpdateSchema` в этом файле; типам транспорта не верим.
- **Р-5. Развод по id на диспетчере.**
  - `UpdateRoutes` получает `community: string`. Апдейт с `chat_member`, `my_chat_member` или `chat_join_request`, у которого `chat.id` равен ему, — `openSchool`. Все прочие апдейты групп (сообщения, нажатия, чужие id, группа потока) — как сейчас.
  - Схема `BRIDGE_UPDATE_SCHEMA` дополняется тремя необязательными полями `{ chat }`.
  - Параметр `communityChat: string` — обязательный в `BotDispatcherSpec` и `SchoolBridgeInstallSpec`. `main.ts` даёт `String(app.school.communityGroup.id)`, `BridgeWorld` — `String(TEST_SCHOOL.communityGroup.id)`. Правки в `bot-dispatcher.test.ts` и `school-bridge.test.ts` под новый параметр механические.
  - Подмена dev и передачи для групп не включаются (`isPrivate` ложно, как в Ф5).
- **Р-6. Чужая группа и группа потока** идут старому без правки; он делает с ними то же, что сейчас (регистрация гостя, цепочка, `pass`). P4-63, 64, 67 не правятся. Расхождение с планом трактуется как «беседе `dmg-ui` не отдаётся». Регистрация незнакомых из любой группы старым механизмом — запись в долг (orchestrator).
- **Р-7. Очередь.** Ключ общей очереди чата (`UpdateRoutes.chat`) для трёх видов апдейта группы сообщества — `chat.id` этой группы. Иначе регистрация (вне очереди `Communities`) и сигнал вступил/вышел одного человека могут разойтись по порядку на вебхуке. Для прочих групп очередей нет, как сейчас.
- **Р-8. Порты `Communities`** — новый класс `OpenSchoolCommunity` в `src/ui/bot/open-school-community.ts` (классы, не хелперы). Конструктор принимает handle группы сообщества.
  - `keyOf(handle)`: handle равен группе → `'school'`, иначе `undefined`.
  - `handleOf(key)`: `'school'` → handle, иначе `undefined`.
  - `people` и `members` — `TelegramPeople.uuidOf` и `peerOf`.
  - Сборка `Communities` — в конструкторе `OpenSchoolBot`: `app: OpenSchoolBotAppDef`, `community: OPEN_SCHOOL_COMMUNITY`, `messenger`, `dispatch: new ApiAppDispatch(app.apiApp)`, `context: { bus, logger }`. Передаётся в `TelegramUpdates.communities`.
  - `requestIds` и `epochs` проекта сюда не относятся; у пакета свои по умолчанию.
- **Р-9. Из `SchoolBridgeController` уходит всё про группу:** `handleMessengerEvent`, `#changeSubscriber`, `#dispatch`, импорты `dispatchModuleUc`, `getGlobalLogger`, UC `user`, `MessengerEvent`, `MessengerEventReaction`. Базовое `handleMessengerEvent` отвечает `pass`. JSDoc класса: убрать строку «до Ф7». Это закрывает остаток C-DEBT-41 в `src/bridge` (`dispatchModuleUc` — последний признак).
- **Р-10. Отказ UC и повтор.**
  - Отказ или сбой UC сигнала пакет пишет в лог без данных, обработка не падает.
  - Повтор после перезапуска (DEBT-UI-24): отсев `Communities` в памяти, защита — идемпотентность Ar.
  - Отдельного хранилища отсева не делаем.
- **Р-11. `callers: ['system']` закрывает UC от человека.** Даже администратор (`UserCaller`) отказан на уровне `use-case-from-def.ts:191`. `scripts/call-uc.ts` вызвать их не сможет — это нужно: ролями подписчика руками управляют существующие `addRoleToUser` и `removeRoleFromUser`.
- **Р-12. Модели из таблицы плана подходят.** Домен и red-тесты — Sonnet: два UC по образцу, без новой связи. Раннер и диспетчер — Sonnet с выжимкой правил; ревью обязательно проверяет порядок очереди (Р-7). Аудит — Sonnet `high`.

## Шаги

0. Orchestrator: базовая линия `bun run check`.
1. `dmg-test-designer` (Sonnet): red-тесты R1–R6, обновление `user.module.test.ts` под десять UC. Красное до автора — всё новое; P4-тесты зелёные.
2. `dmg-domain-author` (Sonnet): `UserCommunityName`, таблица «ключ → роль», методы `UserAr`, два Def, контракт, тест состава. Гейт.
3. `dmg-api-author` (Sonnet): реализации UC в `modules/user`, строки `useCases` и карты модуля, `about.md`. Гейт.
4. `general-purpose` (Sonnet, с выжимкой правил: D-OS-1, ERR-07, ARC-08, ARC-09, CODE-04, TST-08): Р-3…Р-9, перенос тестов по таблице TST-08. Гейт.
5. Долг и документы — orchestrator.
6. `dmg-security-auditor` (Sonnet, `high`): UC от системы, ключ ограничен одной группой, лог без данных, регистрация бота-автора группы, повтор сигнала, подмена `chat.id` в апдейте.
7. `dmg-reviewer` (Sonnet): срез домена по `rules.md`, порядок очереди, таблица «Было → станет».
8. Правки → коммит.

## Было → станет

| Задача | Сейчас | Станет |
|---|---|---|
| Вступил в группу сообщества | `member_joined` → старое приложение регистрирует гостя → `SchoolBridgeController.#changeSubscriber`: `getUserByTelegramId` от гостя + `addRoleToUser` от `botAdminUuid` | `chat_member` → диспетчер (группа сообщества) → `OpenSchoolBot.receive`: регистрация гостя → `Communities` → `joinCommunity` (система) → `SUBSCRIBER` |
| Бота добавили | `bot_membership(added)`, `byUser` → то же | `my_chat_member` → регистрация добавившего → `joinCommunity` для `from` |
| Вышел | `member_left` → `removeRoleFromUser` | `chat_member` → `leaveCommunity` |
| Бота убрали | `bot_membership(removed)` → `stop`, роли не меняются | `my_chat_member` (`removed`) → манифеста нет → ничего |
| `chat_join_request` | старому, ничего не делает | беседе `dmg-ui`, манифеста нет → ничего |
| Чужая группа, группа потока | старому: регистрация, цепочка контроллеров, `pass` | старому, без изменений (P4-63, 64, 67) |
| Роль меняет | `botAdminUuid` (администратор) через `addRoleToUser`/`removeRoleFromUser` | система через `joinCommunity`/`leaveCommunity` |
| Тексты в группе и человеку | нет — реакция молчаливая | нет; UX не меняется |
| Состав `user` | 8 UC | 10 UC; `state`, события, формат записи — те же |

## Сохраняемое поведение

- Ветки: вступил/добавил → `SUBSCRIBER` (добавляется к прочим ролям, `MENTOR` не теряется); вышел → снять только `SUBSCRIBER`, остаток ролей цел, без ролей — `GUEST`; бота убрали → роли не меняются; незнакомый вступивший — GUEST + SUBSCRIBER; чужая группа — роли не меняются.
- Бот в группе ничего не пишет и человеку не отвечает (P1-45…P1-48 проверяют `sentMessages` пуст).
- События группы потока — ментору при неизвестном участнике (P4-63, 64) — не меняются.
- Тесты, закрепляющие состав модуля `user`: `domain/src/user/user.module.test.ts:6-21` (точный список из 8 UC) — обновляется. `modules/user/about.md` называет «8 UC».
- Число узлов графа вырастет (сигналы, UC): закрепляющих тестов на счёт не найдено; автор проверяет прогоном.

## Данные

- `data/` не трогаем; тесты — `createTestApp` (временный каталог, фикстуры).
- Формат записи пользователя не меняется: `state`, события, роли (`SUBSCRIBER` уже есть) — те же. Схема `UserState` без diff.
- В живых `data/users` после выкатки роли меняются только реальными событиями группы — как сейчас. Миграций нет; `dmg-data-keeper` не нужен.
- Побочно в живых данных меньше записей гостей, чем сейчас: выход незнакомого и бот-участник регистрироваться не будут (расхождение 9).

## Red-тесты до автора

- **R1. Домен** (`domain/src/user/user/user.ar.test.ts`): `joinCommunity` и `leaveCommunity` — добавление и снятие `SUBSCRIBER`, повтор не меняет версию, снятие отсутствующей роли безвредно, `MENTOR` сохраняется, снятие единственной роли — `GUEST`. `user.module.test.ts` — десять UC.
- **R2. UC** (`modules/user/src/user/uc/{join,leave}-community.uc.test.ts`): гость → `['GUEST', 'SUBSCRIBER']`; повтор — версия не растёт; нет пользователя — `USER_NOT_FOUND`; ключ вне списка — отказ по входу; `UserCaller` (в том числе администратор) отклонён по `callers`; `SystemCaller` проходит.
- **R3. Регистрация** (`tests/ui/telegram-guests.test.ts`): `chat_member` в группе сообщества — вступивший незнакомый зарегистрирован; бот-участник, выход, `chat_join_request`, чужая группа — не зарегистрированы; `my_chat_member` с `removed` — нет; добавивший незнакомый зарегистрирован; личный чат работает как раньше (старые тесты не правятся).
- **R4. Сигналы** (`tests/ui/open-school-community.story.test.ts`, `OpenSchoolBot` на `MemoryBotApi` и `TestUpdates.joined/left/botAdded/botRemoved/joinRequest`): вступил, вышел, бота добавили (роль добавившему), бота убрали (роли те же), `joinRequest` без манифеста — ничего; вступил незнакомый — GUEST + SUBSCRIBER; чужая группа — роли не меняются; повторный апдейт той же группы на новой сборке `OpenSchoolBot` (имитация перезапуска) — роль одна, версия +1 один раз; отказ UC (обёртка `apiApp` как в `telegram-guests.test.ts`) — `warn` без данных, приём не падает; лог без telegramId, имён, uuid, id группы.
- **R5. Диспетчер** (`bot-dispatcher.test.ts`, `update-routes.test.ts`): три вида апдейта группы сообщества → `openSchool`, старая ветка не вызвана, подмена dev не вызвана; группа потока и чужая → старой; текст и нажатие в группе сообщества — как раньше; ключ очереди группы сообщества — `chat.id`, второй апдейт ждёт первый.
- **R6. Мост** (`tests/bridge/school-bridge.story.test.ts` или рядом): через `BridgeWorld` — вступление в группу сообщества меняет роль и ментору ничего не приходит; вступление в группу потока — ментору предупреждение и роль не меняется (ФР-17, «расходятся по своим механизмам»).
- **Приложение** (по решению автора — `platform/app/tests/u7-app.test.ts`): вызов `joinCommunity` от `UserCaller` отказан, от `SystemCaller` ок.

## Перенос тестов (TST-08)

| Старый тест | Судьба |
|---|---|
| `school-bridge-controller.test.ts` — группа: added, joined, left, removed (4) | заменены R4 (то же событие, цепочка на сигналах); из файла удалить блок группы и импорты `BotRequestContext`, `setGlobalLogger`, фикстуры `setupController` |
| `…` «чужая группа → `pass`» | заменён R5 «чужая → старой» и R4 «чужая группа — роли не меняются»; контроллер группу больше не знает |
| `…` «нет пользователя → пропуск» | заменён R4 «вступил незнакомый» (поведение стало «зарегистрирован», как в `guest-registration.e2e`) |
| `…` «Err поиска — warn» и «отказ выдачи роли — warn» | заменены R4 «отказ UC — warn без данных» |
| `tests/e2e/group-events.e2e.test.ts` — P1-45 (добавили бота) | заменён R4; блок «школьная группа» из файла удалить |
| `…` P1-46 (бота убрали) | заменён R4 |
| `…` P1-47 «чужой чат — `pass`, роли не трогаются» | заменён R5 и R4 «чужая группа» |
| `…` P1-47 «member → administrator — события нет» | снят: сигнал не порождается пакетом (`telegram-signals.test.ts`, `telegram-updates.test.ts`), UC не вызван — R4 покрывает косвенно |
| `…` P1-48 (ошибка смены роли — warn, stop) | заменён R4 «отказ UC» |
| `…` P4-63, P4-64, P4-67 | остаются без правки; стенд `createGroupStand`: убрать из цепочки `SchoolBridgeController` (он группу не обрабатывает); утверждения не менять |
| `…` блок «сбой при обработке события школьной группы» (создаёт свой стенд) | удаляется вместе с P1-48 |
| `guest-registration.e2e.test.ts` — «вступление незнакомого → GUEST + SUBSCRIBER», «выход снимает SUBSCRIBER» | заменены R4; из файла убрать `SchoolBridgeController`, `Handoffs` и блок `transport.uiApp.handleMessengerEvent` |
| `src/core/ui-app.test.ts:605-` («при member_joined регистрирует гостя») | остаётся: это регистрация старого механизма для групп потока |

Базовая линия: тестов `user` не убывает; убыль общего числа — только по этой таблице (снимаются ≈ 13, добавляются ≈ 40).

## Внешние зависимости

- `dmg-ui` `v0.3.1` (уже подключён): `Communities`, `CommunityPorts`, `ChatCommunitySpec`, `ChatSignalSpec`, `TelegramUpdates` (`communities`), `ApiAppDispatch`, `TestUpdates`, `MemoryBotApi`.
- Чужие Def не используются; новых `dependsOn` нет.
- Входной адаптер: только `chat_member`, `my_chat_member`, `chat_join_request` группы сообщества. Бот должен быть администратором группы: без этого Telegram `chat_member` не присылает (`telegram.md` §6, «Что не проверено» — ревизия перед релизом, ФР-17а).

## Открытые вопросы

Стратегических нет. Очевидные решены (вопрос → решение → как переиграть):

1. Где живёт манифест — в канале раннера (Р-3) → дёшево.
2. Явная политика — `allowAll` при `callers: ['system']` (Р-1) → дёшево (добавить `Rule`).
3. Регистрация гостя из группы — в `TelegramGuests` (Р-4), а не отдельным классом → дёшево.
4. Очередь на группу сообщества (Р-7) → дёшево.
5. Чужая группа — старому, не «никому» (Р-6) → дёшево.
6. Выход незнакомого и бот-участник больше не заводят записей (расхождение 9) → дёшево.

**Кандидат в долг (запись — orchestrator):** старый механизм регистрирует гостя по событию любой группы, в том числе чужой (`ui-app.ts:66-76`). Сообщество от этого освобождено; группа потока остаётся. Решается при переводе контроллера потоков. К аудиту Ф7 — как наблюдение, не блокер.

## Правила (ID)

- `dmg-core`: MAN-11 (`callers` с `system`), API-01 (решение — в Ar), DOM-01, ERR-01, ERR-07, CODE-04, TST-04, TST-05, TST-08, ARC-08, ARC-09.
- `dmg-ui`: D-UI-59, D-UI-60, D-UI-62, D-UI-65; `CH-03` (сигналы объявлены в `capabilities.community` — Telegram даёт `joined`, `left`, `added`, `removed`, `requested`); `UI`, `CH`, `TG` исполняет `arch:check`. `UI-11` и `UI-12` к этим UC не применяются: они системные, `visible` не ставим.
- Проект: D-OS-1, D-41 (межмодульных вызовов нет), C-DEBT-41 (остаток — `dispatchModuleUc` в мост-контроллере уходит), C-DEBT-58 (`telegram-guests.ts`, мост), DEBT-UI-24 пакета (отсев в памяти, повтор безвреден — тест R4).

## Документы (правит orchestrator, кроме первого)

- `modules/user/about.md` — автор шага 3: «8 UC» → 10, раздел «Команды (система): `joinCommunity`, `leaveCommunity`», как вызываются сигналами сообщества, `scripts/call-uc` их не вызывает.
- `conductor/debt/code.md`: C-DEBT-41 — снять признак в мосте; C-DEBT-58 «Место» — добавить `runners/u7-bot/src/ui/bot/open-school-community.ts`; кандидат в долг — регистрация из любой группы старым механизмом.
- `conductor/debt/tests.md`: T-DEBT по группе — если автор оставит пересечения.
- `summary.md`: строка «включено в Ф7» в «Было → станет», «Пилот ролей», решения Ф7 (1–6 выше).
- `plan.md`: отметки задач.
- `dmg-core`, `dmg-ui`, `AGENTS.md`, `README.md`, `docs/backup.md` не затронуты.

## Критерии приёмки

1. `bun run check` зелёный; тестов `user` не меньше базы; общая убыль — только по таблице TST-08.
2. `bun run arch:check` и `bun run graph` зелёные; в графе три узла `chatSignal` под `openSchoolBot`, CH-03 без нарушений.
3. Критерий 8 spec: вступил, бота добавили → `SUBSCRIBER`; вышел → снят; бота убрали — роли не меняются; группа потока обработана старым механизмом (P4-63, 64, 67 зелёные без правки утверждений); повтор сигнала на новой сборке бота роль не портит (R4).
4. Диффы пусты: `UserState` не меняется (добавлены только `UserCommunityName` и таблица), `domain/src/user` без событий; `ui/open-school`, `platform`, `src/core/ui-app.ts`, `src/infra/bot-transport.ts` без изменений (платформенный тест — только если автор его добавил).
5. `grep -rn "handleMessengerEvent\|dispatchModuleUc\|AddRoleToUserUcDef\|RemoveRoleFromUserUcDef\|GetUserByTelegramIdUcDef" runners/u7-bot/src/bridge` пуст.
6. `grep -rn "'system'" domain/src/user` — два новых UC с `callers: ['system']` и `policy: allowAll`; других UC этот признак не затронул.
7. `UserCaller` (даже `ADMIN`) вызывает `joinCommunity` — отказ; `SystemCaller` — успех (R2).
8. Лог группы сообщества: без telegramId, имён, uuid, id группы (R4); аудит безопасности без `error`.
9. `main.ts`: `communityChat: String(app.school.communityGroup.id)` передан в `bridge.install`; новых чтений окружения нет.
10. Таблицы «Было → станет» и «Перенос тестов» закрыты построчно в отчёте автора; сценарии P1-45…P1-48 перенесены или обоснованно сняты.

## Кандидаты в чистку тестов

- `tests/e2e/group-events.e2e.test.ts` блок школьной группы (P1-45, 46, 47, 48) — удаляется целиком (переезжает на R4/R5), см. таблицу. Это закрывает кандидата из Ф6 («group-events.e2e дублирует тесты мост-контроллера»).
- `src/bridge/school-bridge-controller.test.ts` блок группы (8 тестов) — удаляется; после правки в файле остаются меню и `handleCallback`.
- Новые R3 и R4 могут пересечься с `tests/ui/telegram-guests.test.ts` по личному чату — не дублировать (проверка ревью).

## Отчёты

### `dmg-tech-lead` (Sonnet) — черновик брифа

Стратегических вопросов нет; модели плана подходят (Р-12).

### Базовая линия (orchestrator)

`bun run check` на `5618703`: 3581 pass, 0 fail, 347 файлов.

### `dmg-test-designer` (Sonnet)

Новые файлы: R1 `domain/src/user/user/user.community.ar.test.ts` (10); R2 `modules/user/src/user/uc/{join,leave}-community.uc.test.ts` (по 6); R3 `runners/u7-bot/tests/ui/telegram-guests.community.test.ts` (26, красных 10); R4 `tests/ui/open-school-community.story.test.ts` (14/9); R5 `src/bridge/{bot-dispatcher,update-routes}.community.test.ts` (13/9, 17/8); R6 `tests/bridge/school-bridge.community.test.ts` (8/1 — «выход незнакомого → записи нет», расхождение 9). Правлен только `user.module.test.ts` (10 UC). Тест приложения не писан — R2 закрывает `UserCaller`/`SystemCaller`.

Формы для автора: `TelegramGuestsSpec` — `community: string` и `bot: number` (id бота для `my_chat_member`); `new UpdateRoutes(dialogs, community)` и статический `UpdateRoutes.chat(update, community)`; выход UC — `{}`; классы `JoinCommunityUc`, `LeaveCommunityUc` как `AddRoleToUserUc`; в R4 `bot: 7_350_007_777` (= `TEST_UPDATES.botId`). Механическая правка спеков (`communityChat`, `community`, `bot`) в пяти старых файлах — автор шага 4.

Кандидаты в чистку: «личный чат при заданной группе» в R3 пересекается с `telegram-guests.test.ts` (оставлен как «работает как раньше»); R6 пересекается с R4 по ролям (оставлен ради ФР-17: R4 идёт мимо диспетчера).

### Автор домена (`dmg-domain-author`, Sonnet)

`user.state.ts`: `UserCommunityName` (`['school']`), тип `UserCommunity`, таблица `COMMUNITY_ROLES` (`school → SUBSCRIBER`), `UserState` без изменений. `user.ar.ts`: `joinCommunity`/`leaveCommunity` делегируют в `addRole`/`removeRole`. Def `join-community.uc.ts`, `leave-community.uc.ts` (`callers: ['system']`, `policy: allowAll`, выход `{}`, `[NOT_FOUND]`) — руками по соседнему образцу, генератор не запускался. Регистрация в `user.module.ts`, экспорт в `contract.ts`. Отклонений нет; `bun test domain` — 1081 pass. Подсказку гейта о `dmg-data-keeper` orchestrator снял: формат записи не меняется (бриф, «Данные»).

### Автор прикладного слоя (`dmg-api-author`, Sonnet)

`modules/user/src/user/uc/{join,leave}-community.uc.ts` по образцу `add-role-to-user.uc.ts`, строки в `useCases`, `about.md` (10 UC, «Команды (система)»). Отклонений нет; `bun test modules/user` — 69 pass. Предупреждение `noStaticOnlyClass` в `src/infra/start-guard.ts` (Ф4 трека, код 0) — в пункты Ф8.

### Автор раннера (`general-purpose`, Sonnet)

Новые: `src/ui/bot/open-school-bot.community.ts` (`OPEN_SCHOOL_COMMUNITY`), `src/ui/bot/open-school-community.ts` (`OpenSchoolCommunity`). Правлены: `open-school-bot.ts` (`Communities` на `ApiAppDispatch` → `TelegramUpdates.communities`), `telegram-guests.ts`/`.types.ts` (Р-4), `scripts/open-school-ui.graph.ts`; мост — `update-routes.ts`, `bot-dispatcher.ts`, `bridge.const.ts`, `bridge.types.ts`, `school-bridge.ts`, `school-bridge-controller.ts` (Р-9), `main.ts`; механика спеков — `bot-dispatcher.test.ts`, `update-routes.test.ts`, `school-bridge.test.ts`, `telegram-guests.test.ts`, `tests/helpers/bridge-world.ts`.

TST-08: `school-bridge-controller.test.ts` — блок группы (8) снят, остался тест меню; `group-events.e2e` — P1-45, 46, 47 (×2), 48 и блок «сбой школьной группы» сняты, P4-63/64/67 без правки утверждений, из стенда убран `SchoolBridgeController`; `guest-registration.e2e` — два сценария группы сняты; `ui-app.test.ts:605` не тронут. Снято 15 (бриф ждал ≈ 13).

Отклонения: (1) в R4 обёртка отказа `refusing()` перехватывает `dispatchByName` (через него идёт `ApiAppDispatch`), а не `dispatch` — подготовка, не утверждения; (2) `BridgeWorld` `BOT_INFO.id` 7_350_009_000 → 7_350_007_777 (= `TestUpdates.botId`), иначе `my_chat_member` читался как чужой бот.

`bun test`: 3670 pass, 0 fail, 355 файлов. `arch:check` — 0 нарушений; `graph` — 195 узлов, три сигнала под `openSchoolBot`. Критерии 5, 6 — grep чист. Красное: `tslint` в тестах R2 (тип `SystemCaller`) — возвращено автору прикладного слоя.

### `dmg-security-auditor` (Sonnet, `high`) — `error` и `warn` нет

Допуск: `joinCommunity`/`leaveCommunity` — только `SystemCaller` (`checkCaller` до загрузки; резолвер и `scripts/call-uc.ts` системного вызывающего не отдают; `Communities` подставляет свой `SystemCaller`). Ключ — точное равенство `chat.id`, схема `picklist(['school'])`, роль из `COMMUNITY_ROLES`. Человек — `new_chat_member.user` для joined/left, `from` для added; чужой бот, бот-участник, незнакомый без регистрации — ничего. Подмена `chat.id` вне вебхука закрыта секретом (`timingSafeEqual`). Диспетчер: развод точный, очередь общая с сообщениями группы, подмена dev и передачи для групп не включаются. Лог — только коды. Info (без правки): `chat_member` не сверяет `old_chat_member` — регистрируется и повышенный участник (уже член группы); повтор `left` после нового вступления теоретически снимет `SUBSCRIBER` — Telegram доставляет по порядку, роль прав не повышает; группа проверяется по id, не по типу чата — id группы отрицательный.

### `dmg-reviewer` (Sonnet) — `error` нет

MAN-11, API-01, DOM-01, ERR-01, ARC-09, D-OS-1 — замечаний нет; порядок очереди (Р-7) соблюдён; TST-08 — 15 снятых совпадают с таблицей, сценарии покрыты R3–R6; отклонения автора раннера допустимы; критерии 4–6, 9 выполнены. Info → правка автором раннера: литерал `'school'` в `open-school-community.ts` типизировать `UserCommunity`; двойное чтение полей в `UpdateRoutes.chat`; двойной `String(school.communityGroup.id)` в `open-school-bot.ts`; JSDoc `TelegramGuests`. Кандидаты в чистку — T-DEBT-19.
