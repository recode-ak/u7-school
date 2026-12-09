# Бриф среза: runner/runner-identity

Фаза 5 трека `my-profile_20261209`, раннер `runners/u7-bot` (оболочка канала `src/ui`), режим «Стандарт». Черновик — `dmg-tech-lead`, **редакция 2** (под решение Нурболата по Q-1, 2026-12-09). Ссылки `файл:строка` — на HEAD `9afba6a88`. Файлы я не правил. `gen` не нужен: классы оболочки пишутся вручную (имена и файлы по NM-01, проверяет `scripts/ui-file-names.test.ts`).

Домен и `platform/**`, `backend/**` **не нужны**. Всё нужное есть в контрактах: `user` — `RegisterGuestUcDef` (вход `name?` сырой), `SyncNickUcDef`, `SetDirectChannelUcDef`, `USER_NAME_DEFAULT`, вопрос Ar `isDirectChannelReachable()`; `stream` — `ListSchoolOrganizersUcDef` (query, `callers: ['system']`, выход `{ userId }[]`; `platform/domain/src/stream/group-participant/uc/list-school-organizers.uc.ts`). Эскалаций по контракту нет.

Решение по уровням тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3, § 5). Не тестируем:
- приём и отказ `picklist` и строк входа UC (`directChannel`, `nick`);
- таблицу `isDirectChannelReachable` (`user.ar.test.ts`, Ф1), равенство ников и правило имени (`user-name.test.ts`, Ф1);
- состав манифеста, графа и приложения (`docs/state`, DOC-11, и `arch:check`);
- поведение пакета: `stranger`-пропуск и `unknownCommunity`, отсев повторов (`RepeatSignals`), ограничение 5 минут на бан (`TelegramCommunity.exclude`), логирование отказов Bot API (`BotApiCaller`), реакции `approve`/`decline`.

Тест-некролог (testing.md § 5) допустим только там, где отсутствие — само требование (решение 13 spec): «из групп регистрации нет», «в группе сообщества бот ничего не делает». Ссылки «Р-N», «Q-N», «бриф» в коде и тестах запрещены (CODE-04), D-NN — в первом предложении JSDoc. Правила «CODE-05» в каталоге `rules.md` нет (есть CODE-01…04); «классы с зоной ответственности» — требование проекта (общий блок ролей), на него и опираюсь.

## Решения Нурболата (терминал, 2026-12-09), которые ведут срез

1. Человек вступил в группу студентов **напрямую** (не по заявке), аккаунта нет → бот убирает его (бан и сразу разбан, чтобы вернулся правильным путём) и пишет:
   - тому, кто его добавил (`from` апдейта `chat_member`), если это не сам человек и добавивший зарегистрирован;
   - иначе (пришёл сам по ссылке или добавивший не зарегистрирован) — **всем организаторам школы**.
   Сообщение называет причину и путь: открыть бота, потом подать заявку. Регистрации из группы по-прежнему нет.
2. **Заявка без аккаунта** — отклонить и написать человеку в личку через `user_chat_id` заявки (5 минут от Telegram): «сначала открой бота, потом подай заявку снова». Организаторам не писать.
3. **Заявка того, кто заблокировал бота** — только отклонить, без сообщений.
4. Инвариант «в школе хотя бы один организатор» (`roadmap/schools-system.md:49`; у U7 — `runners/assembly/src/school/school.ts:15`). Организаторов в сборке нет — `error` в лог без данных, без падения.
5. `D-DEBT-20` для долга Р-16 подтверждён (последний в `main` и `test-audit-u7` — D-DEBT-19). `D-DEBT-21` по прежнему Q-1 не заводится.

## Расхождения spec и плана с кодом

Идут в spec и план до Red (вносит orchestrator).

1. **«Отказ в заявке» не выводится из текущего кода.** Сейчас `TelegramGuests` регистрирует подавшего (`telegram-guests.ts:106-115`), затем сигнал `requested` вызывает `RequestGroupJoin`. Без регистрации `dmg-ui` молча пропускает незнакомого (`community-signals.ts:80`, у манифеста нет `strangers`) — заявка зависла бы в Telegram. Для отказа и для удаления вошедшего нужен отдельный шаг до приёма апдейта (Р-4, Р-5).
2. **Прямое вступление незарегистрированного тоже сменяет поведение:** раньше он регистрировался и организаторам шло «вошёл без основания» (`StudentGroupOutsiderNotificationDef`, `platform/ui/src/streams/student-group/student-group-outsider.notification.ts`); теперь его удаляют. Прежний путь остаётся только для **зарегистрированных** без основания.
3. **Снимается больше, чем манифест `OPEN_SCHOOL_COMMUNITY`:** `open-school-bot.community.ts`; объединение `open-school-communities.community.ts` (`open-school-bot.graph.ts:17,44`); школьный исполнитель в `OpenSchoolCommunities` (`open-school-communities.ts`, поле `school` в `.types.ts`); `new GroupCommunity(handle, 'school', …)` и `communityOf(OPEN_SCHOOL_COMMUNITY, group)` в `open-school-bot.ts:132,162`; ключ `'school'` в `group-community.types.ts`.
4. **`places.place` сейчас без `uuid`:** `open-school-bot.ts:91-96`. Резолвер зон человека — `app.callers.resolve`.
5. **Личный `my_chat_member` без ключа очереди:** `UpdateKeys.chat` (`update-keys.ts:23-41`) даёт ключ только группам школы. `dmg-ui` личный `my_chat_member` игнорирует (`telegram-community-signals.ts`, `place()`), признак ведёт только раннер. Без очереди «заблокировал → разблокировал» при webhook может обработаться наоборот и оставить `blocked` (Р-12).
6. **Подмена персоны dev ломает сверку ника:** `DevPersonaSwitch.substitute` (`scripts/dev-persona.ts:109-119`) меняет только `from.id` и `chat.id`, `username` остаётся dev-аккаунта (Р-13).
7. **Права бота: документ и код расходятся.** `platform/domain/docs/school.md:40` пишет, что права бота (`can_restrict_members` и др.) проверяются чтением `getChatMember`. Код проверяет только `is_forum` и `has_visible_history` (`runners/u7-bot/src/infra/telegram-group-setup.ts:19-31`, `GROUP_SETUP_PROBLEMS = ['notForum','hiddenHistory']`, `group-setup.const.ts:6`). Ссылки создания группы `startgroup … &admin=<права>` в коде нет — это «задумка» (`school.md:18`, `roadmap/schools-system.md:94`), значение `<права>` не задано. Сейчас группа настроена вручную (`school.md:37`: «блокировка» входит в права бота). `can_restrict_members` уже нужен существующей реакции `exclude` (бан). Правка `platform/**` вне границ — запись долга Р-16 и строка в документах.
8. **Тесты, которых нет в плане:** `tests/e2e/streams-group.e2e.test.ts` (≈57 упоминаний посторонних, регистрировавшихся группой), `tests/e2e/community-groups.e2e.test.ts` (целиком про отменённое), `tests/e2e/dev-persona.e2e.test.ts:94-107`, `open-school-bot-community.test.ts`, `open-school-communities*.test.ts`, `group-community.test.ts`.
9. **Остаётся, но не трогаем (в долг):** `communityChat` в `UpdateDispatcher`/`UpdateKeys.chat`, UC `joinCommunity`/`leaveCommunity`, роль `SUBSCRIBER`.
10. `TELEGRAM_GUEST_DEFAULT_NAME`: `open-school-bot.const.ts:50-52`, импорт и использование `telegram-guests.ts:9,152`; `roadmap/my-profile.md:20` — Ф12.
11. **Показ организатору сегодня:** уведомление `studentGroupOutsider` — `NotificationDef` со статическим событием `outsiderJoined` по записи участника с `userId`. У человека без аккаунта записи и `userId` нет, так что отправить его через `UiNotifier` нельзя без события и агрегата в `stream` (правка `platform/**`). Поэтому тексты этого среза — строки оболочки (Р-7).

## Границы

**Код** (`runners/u7-bot/src/ui`):
- `telegram-guests.ts`, `telegram-guests.types.ts` — переработка;
- новые `student-group-guard.ts` + `.types.ts`, `school-organizers.ts` + `.types.ts`, `student-group-notices.ts`, `school-person-places.ts` + `.types.ts`;
- `open-school-bot.ts`, `open-school-bot.const.ts` (убрать `TELEGRAM_GUEST_DEFAULT_NAME`), `open-school-bot.graph.ts`;
- удалить `open-school-bot.community.ts`, `open-school-communities.community.ts`;
- `open-school-communities.ts`, `.types.ts`, `group-community.types.ts`;
- `open-school-student-group.community.ts` — только комментарий (шапка, :16-24);
- `update-keys.ts`; `runners/u7-bot/scripts/dev-persona.ts` (`substitute`).

**Тесты** — раздел «Сценарии тестов и владельцы».

**Сборка:** `runners/assembly/tests/u7-app.oplog.test.ts` — в Green (Р-17).

**Сгенерированное:** `bun run graph && bun run docs:gen` (`docs/state/index.md`, `docs/state/open-school/user/joinCommunity.md`, `leaveCommunity.md`).

**Документы:** `runners/u7-bot/README.md:26-27`, `docs/architecture/frontend.md:32,34`, `docs/architecture/ui-module.md:59`, `roadmap/debt/product.md`.

**Не трогать:** `platform/**`, `backend/**`, `frontend/**`, `runners/assembly/src/**`, `dmg-core`, `dmg-ui`, `data/**`, фикстурные роли `SUBSCRIBER` в мирах (`tests/worlds/core-education.ts:95,169`), `update-dispatcher*`, `main.ts`, `bot-world.ts`, публичную спеку `OpenSchoolBotSpec`.

## Решения брифа (тактика)

**Р-1. Классы оболочки, у каждого одна зона:**
- `TelegramGuests` — личное обращение человека: регистрация, ник, признак личного канала;
- `StudentGroupGuard` — «в группе студентов нужен аккаунт»: заявка и прямое вступление (одно правило в двух формах апдейта; общее — чтение человека и выбор получателя, поэтому один класс, а не два);
- `SchoolOrganizers` — организаторы школы как адресаты Telegram (список uuid из сборки → id чатов): отдельная зона, у неё свой тест;
- `StudentGroupNotices` — тексты сторожа (`Message`), без логики выбора;
- `SchoolPersonPlaces` — порт `PersonPlaces`.

**Р-2. Что считается личным обращением (`TelegramGuests`).**
- Сообщение или нажатие в личном чате, `from.id === chat.id`, `from` не бот: цель признака `open`, регистрирует, если человека нет.
- Личный `my_chat_member`, `new_chat_member.user.id === spec.bot`, `from.id === chat.id`: `kicked` → `blocked`, `member` → `open`, прочее — игнор. Не регистрирует: незнакомого игнорируем при любом статусе (`kicked` — решение Ф1; `member` — тактика: после первого `/start` регистрирует сообщение).
- Всё прочее — не личное: `chat_member`, `chat_join_request`, `my_chat_member` в группе, текст группы. Ни чтения, ни записи.
- Из схемы `UpdateSchema` уходят `chat_member`, `chat_join_request`, `IN_GROUP`/`is_member`, `inCommunity/inStudentGroup/inSchool`. Остаются `message`, `callback_query`, `my_chat_member`.
- `TelegramGuestsSpec`: уходят `community`, `studentGroup`; остаются `api`, `callers`, `botAdminUuid`, `channel`, `logger`, `bot`. `GuestSender` = `{ id, firstName?, username? }`.

**Р-3. Алгоритм `ensure` — одно чтение на апдейт.**
1. `known = callers.resolveByTelegramId(id, trace)`.
2. Не человек: регистрирует только сообщение или нажатие — `registerGuest` от админа, как раньше, с сырым `first_name` (ключ `name` во вход только если `first_name` задан; `trim` и «друг» уходят — правило имени в домене). Регистрация сама ставит `directChannel: 'open'` (Ф1). Остальное — ничего.
3. Человек, `view = known.user.view()`:
   - ник: `sender.username !== view.nick` → `SyncNickUcDef.command({ nick? })` **от имени `known`**;
   - признак: `view.directChannel !== цель` → `SetDirectChannelUcDef.command({ directChannel })` **от имени `known`**. Нет поля → `open` пишется один раз на человека («смена»).
   - порядок: ник, затем признак; отказ первого не мешает второму.
4. Вызывающий — `known`, не админ: UC берёт субъекта из вызывающего (Ф1), админ переписал бы свою запись.
5. Без расхождения UC не вызывается — каждый вызов пишет oplog.
6. `!result.ok` → `logger.warn('TelegramGuests', 'сверка данных человека отклонена', { uc, code })` без `telegramId`, ника, имени; повтор — на следующем обращении (`VERSION_CONFLICT` штатно). `TELEGRAM_ID_TAKEN` при регистрации (гонка) — успех без записи.

**Р-4. `StudentGroupGuard`: заявка** (`chat_join_request`, группа студентов — `String(chat.id) === String(studentGroup)`, точное сравнение).
- Читает человека: `callers.resolveByTelegramId(from.id)` — одно чтение.
- Не `UserCaller` (аккаунта нет):
  1. `messenger.community.decline(studentGroup, String(from.id))` (`declineChatJoinRequest`);
  2. только если отклонение прошло — `messenger.notify(String(user_chat_id), Message)` с текстом «сначала открой бота» (Р-7, текст 1); `user_chat_id` — из апдейта, схема требует число;
  3. организаторам ничего;
  4. возвращает `false`.
- `UserCaller`, `!isDirectChannelReachable()` (заблокировал бота) → `decline`, **без сообщений**, `false`.
- Иначе `true` (зарегистрированный — как раньше, `requested` → `RequestGroupJoin`).
- Сбой чтения (бросок) → `logger.error` без данных, ничего не делает, `false`: заявка остаётся в Telegram, организатор решит вручную.
- Заявка в иную группу и любой апдейт не из этих двух форм → `true`, чтений нет.

**Р-5. `StudentGroupGuard`: прямое вступление** (`chat_member` в группе студентов).
- Условие: переход «был вне группы → стал в группе» (были: `left`/`kicked`/`restricted` без `is_member`; стали: `member`/`administrator`/`creator`/`restricted` с `is_member: true` — перенос логики `isIn` из удаляемого кода); `from.id !== bot` (эхо собственного approve/ban/unban); вошедший не бот. Иначе `true`.
- Читает вошедшего `callers.resolveByTelegramId(new_chat_member.user.id)`:
  - `UserCaller` (в том числе `blocked`) → `true`, как раньше (`AcceptGroupJoin`, уведомление «вошёл без основания» — прежний путь);
  - аккаунта нет → удаление и сообщение (ниже), `false`.
- **Удаление:** `messenger.community.exclude(studentGroup, String(user.id))` — пакетная операция: бан на 5 минут (`until_date`) и сразу `unbanChatMember { only_if_banned }`. Свою пару вызовов не пишем (`TelegramCommunity.exclude`).
- **Кому писать:**
  1. добавивший известен: `from.id !== user.id`, `from` не бот, `resolveByTelegramId(from.id)` — `UserCaller`, достижим (`isDirectChannelReachable`) → `messenger.notify(String(from.id), …)`;
  2. иначе, или если сообщение добавившему не доставлено (`!delivery.ok`, в том числе `blocked`/403) → **каждому организатору** из `SchoolOrganizers.peers()`.
- **Текст:** убрали успешно — тексты 2/3; `exclude` не удалось (`!ok`) — тексты 4 (Р-7). Адресат — по тем же правилам.
- Организаторов нет или никому не дошло → `logger.error('StudentGroupGuard', 'некому сообщить об удалении участника без аккаунта')` без данных, без броска.

**Р-6. `SchoolOrganizers`** (`school-organizers.ts`).
- Источник — тот же, что у уведомлений: `ListSchoolOrganizersUcDef` через `app.apiApp.dispatch(StreamModuleDef, ListSchoolOrganizersUcDef.command({}), system, trace)`, где `system = new SystemCaller(ref)` (`{ kind: 'app', module: 'openSchoolBot', name: 'studentGroupGuard' }`, как резолвер в `runners/assembly/src/u7-caller-resolver.ts:25-29`). Не `school.organizers` из `OpenSchoolBotSpec`: в `BotWorld` это `TEST_SCHOOL`, а приложение мира собирается с организаторами мира (`bot-world.ts:283`, `test-app.ts:95`), расхождение сломало бы e2e; отказ запроса → пусто.
- `peers()`: для каждого `userId` — `TelegramPeople.peerOf(uuid)` (уже есть: `telegram-people.ts`, uuid → id личного чата строкой); организатор без профиля или без `telegramId` пропускается; повторы убираются; порядок — как в сборке. Своих логов нет (пустой итог логирует сторож).
- Спека: `{ api: Pick<ApiApp<Identified>,'dispatch'>, people: Pick<TelegramPeople,'peerOf'>, channel }`.
- Правок `platform/**`/`backend/**` не требуется: UC и порт `school` уже есть, `callers: ['system']` допускает вызов от системы.

**Р-7. Где живут тексты и сами тексты.**
- Правило UI-слоя: уведомление человеку по событию домена — `NotificationDef` (`platform/ui`) + показ в `frontend`; `UiNotifier` слушает события. Здесь события нет и быть не может без правки `stream` (расхождение 11), поэтому тексты — строки **оболочки раннера**, класс `StudentGroupNotices` строит `Message` (`kind: 'text'`, `text` — `TextBuilder`, `options: []`) и отдаёт её в `messenger.notify`. Прецедент: тексты оболочки в `open-school-bot.const.ts` (`STALE_BUTTON`, `OPEN_SCHOOL_BOT_STALE_ANSWER`) — условия транспорта и системы, не событие домена. Отступление записано долгом Р-16 (D-DEBT-21).
- Запреты оболочки: без `MdText` (D-OS-7); экранирование разметки делает мессенджер, строки не экранируем. Имя и ник вошедшего — из апдейта (`first_name`, `username`), без `last_name`; нет ника — без скобок.
- Регистр «ты» (`docs/ux.md` § 8); факт называется как есть, дальше — что сделать (`docs/ux.md` § 9).
- Тексты (черновики; окончательные — автор по `docs/ux.md`):
  1. **Человеку, заявка без аккаунта:** «Заявку в группу студентов я отклонил: у тебя ещё нет аккаунта в школе. Нажми /start в этом чате — аккаунт появится. Потом подай заявку в группу ещё раз.»
  2. **Добавившему:** «🚪 Я убрал из группы студентов человека без аккаунта: {Имя} (@ник). Его добавил ты. В группу входят по заявке: пусть откроет бота, нажмёт /start и подаст заявку по ссылке группы — тогда я пойму, кто это.»
  3. **Организаторам (добавивший неизвестен):** «🚪 Я убрал из группы студентов человека без аккаунта: {Имя} (@ник). Кто его добавил, я не знаю: он пришёл по ссылке или его добавил человек без аккаунта. Ему нужно открыть бота, нажать /start и подать заявку в группу.»
  4. **Убрать не вышло** (тому же адресату): «⚠️ В группе студентов остался человек без аккаунта: {Имя} (@ник). Убрать его не удалось — проверь, что у бота есть право блокировать участников, и убери вручную. Войти по правилам ему нужно через бота: /start и заявка в группу.»
- Ссылок и кнопок в сообщениях нет (адресат уже в чате с ботом; ссылка группы выдаётся кнопкой «👥 Войти в группу» в боте).
- О решении про человека он узнаёт, когда может (`docs/ux.md` § 9): убранному бот не пишет — у него нет открытого чата с ботом; текст 1 получает подавший заявку, пока Telegram это разрешает.

**Р-8. Отказы Bot API и лог.**
- Все вызовы идут через `messenger` (`TelegramMessenger`: `community.decline`, `community.exclude`, `notify`). Отказ Bot API (в том числе 403 → `blocked`, 400 «недостаточно прав») пакет сам пишет в лог `warn 'Bot API отказал'` с кодом, без id и текстов (`BotApiCaller`); сторож его не дублирует.
- `decline` не прошёл → человеку не пишем (иначе текст «заявка отклонена» лгал бы); заявка остаётся в Telegram.
- `exclude` не прошёл (нет права `can_restrict_members`, сбой) → текст 4 тому же адресату.
- `exclude` частично (бан прошёл, разбан нет): человек в бане до 5 минут; считается как «не удалось» — текст 4.
- `notify` добавившему не дошёл (403/`blocked`, `unavailable`) → организаторам; организатору не дошёл — идём дальше по списку; никому не дошло → `error` (Р-5).
- Своих записей в лог — только перечисленные: `error` «некому сообщить», `error` «сбой чтения человека» и `warn` сверки в `TelegramGuests`. Ни одна запись не содержит `telegramId`, имени, ника, id группы.
- Сторож **не бросает** и ничем не мешает приёму прочих апдейтов: бросок внутри — `try/catch` и `false`/`true` по смыслу сбоя (сбой чтения → `false`); `OpenSchoolBot.receive` и так не бросает.

**Р-9. Права бота.**
- Нужны в группе студентов: `can_restrict_members` (бан и разбан), `can_invite_users` (без него Telegram не шлёт заявки), `can_delete_messages`, `can_manage_topics`. Первое уже нужно реакции `exclude` (`open-school-student-group.community.ts`); прав срез не добавляет.
- Ссылка создания группы `startgroup … &admin=` в коде не реализована (расхождение 7): сверить нечего, при реализации в `admin=` должно войти право блокировки участников (в параметре Bot API — `restrict_members`; точное имя сверить с документацией Bot API при реализации). Код `checkStudentGroup` права не проверяет — запись долга Р-16 (D-DEBT-22).
- Нет права → бан не пройдёт, сработает текст 4 — отказ не молчит.

**Р-10. `SchoolPersonPlaces`** (`school-person-places.ts`).
- Спека: `{ callers: Pick<U7CallerResolver,'resolve'>, timeZone: string, locale: string }`.
- `place(uuid, trace)`: `callers.resolve(uuid, trace)`; `UserCaller` → `{ locale, timeZone: view().timeZone ?? timeZone }`; иначе зона школы. Бросок резолвера идёт вверх (`RenderContexts` упала бы на том же `resolve`).
- Собирается в `open-school-bot.ts` из `app.callers`, `school.timeZone`, `OPEN_SCHOOL_BOT_LOCALE`; обёртку `callers` (`ok(…)`) не использовать.
- Цена: второе чтение `getUser` на каждый показ (первое делает `RenderContexts`); вариант с memo по `trace` не берём (завязан на внутренний порядок пакета). Уведомления зону человека этим портом не получают (`UiNotifier` порт не принимает) — вне Ф5.

**Р-11. Сообщество школы снимается целиком.**
- `OpenSchoolCommunities`: поле `school` уходит. Сигнал не своей группы (сообщество, чужая, соседний id, пустой handle) — тишина, исполнитель не вызывается.
- Объединённый манифест удаляется, граф берёт `OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY`. `CommunityKey` — только `StudentGroupKey`.
- Охранная проверка `handle === studentGroup` (`open-school-bot.ts:125-131`) остаётся, её тест без правок.

**Р-12. Очередь личного `my_chat_member`.** `UpdateKeys.chat`: личный `my_chat_member` (`chat.type === 'private'`) получает ключ `chat.id`. `isPrivate` не меняем (подмена dev личный `my_chat_member` не трогает).

**Р-13. `substitute` убирает `username` подменённого автора.** У персон мира ников нет, значит нечего переписывать; расширять `DevPersona` не нужно. Правка `scripts/dev-persona.ts:109-119`, тест — `scripts/dev-persona.test.ts`.

**Р-14. Тестовые данные мира `streams-group`.**
- `NEWCOMER_TG` («Аскар», ник `askar_zh`) и `CONTROL_TG` («Контроль», без ника) — **зарегистрированные посторонние без основания** — становятся персонами `GROUP_WORLD` (как `rookie`, `quitter`): регистрация личным сообщением прислала бы им меню, а тесты проверяют тишину «прочих». Помощники `joinedAs`/`requestedAs` с профилем уходят.
- Для **незарегистрированного** — `STRANGER_TG` (999_001, «профиля нет и не будет»): его вступление и заявка — новые e2e (ниже).
- **Ловушка:** `TestUpdates.user()` даёт `first_name: 'Тест'` без `username`. Человек с `nick` в мире, шлющий личное обращение, теряет ник при сверке. Сегодня таких нет (`quit_er` не пишет); новый тест с таким человеком — с `username` в апдейте.
- «Заблокировал бота» ставить в подготовке тестом UC `SetDirectChannelUcDef` от `world.app.userByTelegramId(tg)`, а не личным `my_chat_member`.
- Организаторы в тестах мира — через мир (`GROUP_WORLD.organizers`), так же они попадают в `ListSchoolOrganizersUcDef`.

**Р-15. Хелпер личного `my_chat_member`:** `runners/u7-bot/tests/helpers/private-bot-status.ts` — `kicked`/`member`, поля `chat`, `from`, `old_chat_member`, `new_chat_member` (`user` — бот с `TEST_UPDATES.botId`). Используют `telegram-guests.test.ts` и `update-keys.test.ts`. В группе студентов построители `TestUpdates.joined/joinRequest` годятся (`joinRequest` уже несёт `user_chat_id`).

**Р-16. Долг** (`roadmap/debt/product.md`, строка «Последний выданный ID» → D-DEBT-22; ID — по `process/numbering.md`).
- **D-DEBT-20: сообщество школы без сигналов.** Суть: после Ф5 бот ничего не делает в группе сообщества; остались UC `joinCommunity`/`leaveCommunity` (`platform/domain/src/user/user/uc/`, `backend/user/src/user/uc/`), методы Ar и `user.community.ar.test.ts`, значение `SUBSCRIBER` и `UserCommunity` (`user.state.ts:7,22`), роль в живых записях `data/users/` и в фикстурах (`tests/worlds/core-education.ts:95,169`), `communityChat` в `UpdateDispatcher`/`UpdateKeys.chat`, строки в `docs/product/product.md:17-20`, `README.md:51-52`. Причина: убрать роль — менять контракт `user` и мигрировать живые данные (протокол опасной задачи). Погашает: окно миграции данных трека `my-profile` (Ф7) или трек, правящий контракт `user`; владельца фиксирует orchestrator при разборе. Критерий снятия: UC, значение роли, `UserCommunity`, `communityChat` и роль в данных удалены.
- **D-DEBT-21: тексты об участнике без аккаунта — строки оболочки, не UI-уведомление.** Суть: `StudentGroupNotices` в `runners/u7-bot/src/ui` (нет события домена: у вошедшего нет записи). Причина: событие и агрегат «вошёл без аккаунта» — правка `stream`, вне границ среза. Триггер: появление такого события (при втором потребителе, например web-канале) или правка текстов. Критерий снятия: `NotificationDef` в `platform/ui` и показ в `frontend`, строк в оболочке нет.
- **D-DEBT-22: права бота в группе студентов не проверяются.** Суть: `TelegramGroupSetup.problems()` читает только `is_forum`, `has_visible_history`; `school.md:40` описывает больше (`can_restrict_members`, `can_invite_users`…). Нет права → бан и заявка падают с `warn` пакета, организатор узнаёт по тексту 4. Триггер: первый отказ Bot API по правам в проде или реализация ссылки `startgroup … &admin=`. Критерий снятия: проверка прав в `checkStudentGroup` (новые значения `GROUP_SETUP_PROBLEMS`, правка `stream`) и список прав в `admin=`.
- D-DEBT-21 и D-DEBT-22 — по решению orchestrator (предлагаю завести: оба случая известны и с триггером).

**Р-17. `u7-app.oplog.test.ts` — в Green** (красным быть не может: UC существуют с Ф1). Добавить: диспатч `SyncNickUcDef` и `SetDirectChannelUcDef` от `UserCaller(userSubject({ uuid: registered.value.uuid, roles: ['GUEST'] }))` между регистрацией (`:264-277`) и `ListUsersUcDef` (`:280`); `user.syncNick`, `user.setDirectChannel` в список «лог не пуст» (`:428`); строку «ник в syncNick открыто» в таблицу (`:490-504`, D-124). Тест «операции прогона успешны» (`:457`) закрепит прохождение через настоящий фасад. Строка «имя гостя» (`:491`) без правок.

## Шаги

**1. `dmg-test-designer` (Sonnet) — Red.** Тесты по таблице «Сценарии тестов и владельцы»; в отчёте — какие красные по импорту, какие по утверждению. Красные по импорту: `student-group-guard.test.ts`, `school-organizers.test.ts`, `school-person-places.test.ts`. Удалить файлы по таблице «судьба существующих тестов», убедившись, что красными становятся только перечисленные. `u7-app.oplog.test.ts` не трогает. Для гостя/организатора — мир через `createTestApp(tag, world)` с `organizers` (в мире по умолчанию организатор — `TEST_SCHOOL`, у него нет профиля).

**2. `dmg-api-author` (Sonnet) — Green. Домена и `platform/**` нет.** Классы Р-1…Р-10, сборка в `open-school-bot.ts` (порядок в `receive`: `stale.intercept` → `guests.register` → `guard.admits(seen)` — `false` значит апдейт дальше не идёт → `telegram.receive`), Р-11…Р-13, `u7-app.oplog.test.ts`, документы, долг, `bun run graph && bun run docs:gen`, `bun run check`. Реализации технические: `if (known instanceof UserCaller)` и разбор формы апдейта — единственные ветки; класс и файл — kebab (NM-01); в `src/ui` нельзя импортировать файлы раннера вне `src/ui` (D-OS-7); окружение читает только `main.ts` (ARC-09).

**3. `dmg-reviewer`** — тесты `telegram-guests*`, `student-group-guard` и срез целиком (TST-08), критерии ниже.

## Было → станет

### Код оболочки

| Файл | Было | Станет |
|---|---|---|
| `telegram-guests.ts` | регистрация из лички и групп (`chat_member`, `chat_join_request`, `my_chat_member`), имя `first_name?.trim() \|\| 'друг'` (`:148-154`), известного не трогает (`:165`) | личное обращение: регистрация с сырым `first_name`, сверка ника и признака по `UserCaller` (Р-3); групп не знает |
| `telegram-guests.types.ts` | `community`, `studentGroup?`; `GuestSender.name` | без групп; `GuestSender` = `{ id, firstName?, username? }` |
| `student-group-guard.ts` | нет | Р-4, Р-5 |
| `school-organizers.ts` | нет | Р-6 |
| `student-group-notices.ts` | нет | Р-7 |
| `school-person-places.ts` | нет (`place: async () => …`, `open-school-bot.ts:91-96`) | Р-10 |
| `open-school-bot.ts` | школьное сообщество и студенческая группа (`:125-143,162`), `places` без `uuid`, `guests` со спекой групп (`:175-183`), `receive` = stale → guests → telegram (`:229-237`) | без школьного сообщества; `places` — `SchoolPersonPlaces`; `guests` без групп; `guard` из `messenger`, `people`, `app`; `receive` = stale → guests → `guard.admits` → telegram |
| `open-school-bot.community.ts`, `open-school-communities.community.ts` | манифест и объединение | удалены; `open-school-bot.graph.ts:17,44` берёт `OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY` |
| `open-school-communities.ts`, `.types.ts` | два исполнителя | один; чужая группа — тишина |
| `group-community.types.ts` | `UserCommunity \| StudentGroupKey` | `StudentGroupKey` |
| `update-keys.ts` | личный `my_chat_member` без ключа | ключ `chat.id` |
| `scripts/dev-persona.ts` | `substitute` меняет `from.id`, `chat.id` | + убирает `from.username` |
| `open-school-bot.const.ts:50-52` | `TELEGRAM_GUEST_DEFAULT_NAME` | удалена |

### Изменения видимого поведения (agents.md § 9.1; в `summary.md`)

| Было | Станет |
|---|---|
| первое обращение без имени → «друг» | «Без имени» + `nameSource: 'default'` (до Ф8 к людям не выходит) |
| вступивший или добавивший бота в группу сообщества — запись + `SUBSCRIBER` | ничего: нет записи, роль не выдаётся и не снимается |
| вступивший в группу студентов (без заявки), аккаунта нет — регистрация + «вошёл без основания» организаторам | бот убирает его (бан и разбан) и пишет добавившему или всем организаторам: причина и путь (решение Нурболата) |
| вступивший зарегистрированный без основания | как раньше: «вошёл без основания» организаторам |
| заявка без аккаунта — регистрация + заявка организатору | отклонена; человеку — «открой бота, потом подай заявку снова»; организаторам тишина |
| заявка того, кто заблокировал бота | отклонена, без сообщений |
| ник не обновляется | сверяется на каждом обращении; убранный в Telegram снимается |
| время всегда в зоне школы | зона человека, если задана (задать можно после Ф8) |
| — | первое личное обращение существующего человека пишет `directChannel: 'open'` один раз (версия +1) |

## Сценарии тестов и владельцы

| Поведение | Уровень-владелец | Файл | Сценарии |
|---|---|---|---|
| Сырое `first_name` во вход, подстановки нет | `TelegramGuests` | `telegram-guests.test.ts` | «Тест» → имя; `'   '` и отсутствующее → `USER_NAME_DEFAULT` + `'default'`; ник = `username` |
| Регистрация при личном тексте и нажатии | `TelegramGuests` | то же | два теста, как сейчас |
| Из групп — ни регистрации, ни чтения | `TelegramGuests` | то же | `test.each` по формам (вступил, бота добавили, заявка, текст группы) → записи нет; знакомый из группы — ни одного вызова UC |
| Ник: смена, без смены, снят, от имени человека | `TelegramGuests` | то же | смена → один `syncNick`; та же → ни одного вызова; убран в Telegram → ник снят; запись у человека, не у админа |
| Признак: первое обращение, повтор, разблокировка | `TelegramGuests` | то же | нет признака → один `setDirectChannel('open')`; повтор — ни одного; после `blocked` сообщение и нажатие → `open` |
| Признак: `my_chat_member` | `TelegramGuests` | то же | `kicked` → `blocked`; `member` → `open`; повтор `kicked` — ни одного вызова; незнакомый — не регистрируется, ни одного вызова; не про бота — игнор |
| Отказ UC сверки | `TelegramGuests` | то же | `warn` с кодом без данных, приём не падает |
| Прежние ветки | `TelegramGuests` | то же | бот-отправитель, чат ≠ `from.id`, не по схеме, TAKEN, иной отказ, сбой поиска |
| Заявка: нет аккаунта | `StudentGroupGuard` | `student-group-guard.test.ts` | один `declineChatJoinRequest`; одно сообщение в `user_chat_id`, текст с `/start`; организаторам ничего; `false` |
| Заявка: отклонение не прошло | `StudentGroupGuard` | то же | человеку сообщения нет, `false` |
| Заявка: заблокировал бота | `StudentGroupGuard` | то же | один `declineChatJoinRequest`, ни одного `sendMessage`; `false` |
| Заявка: зарегистрирован (`open`, нет признака) | `StudentGroupGuard` | то же | `true`, вызовов Bot API нет |
| Заявка и прочее мимо: иная группа (сообщества, чужая, соседний id, обратный знак), не заявка и не вступление | `StudentGroupGuard` | то же | `true`, чтений нет |
| Вступил напрямую, добавил зарегистрированный | `StudentGroupGuard` | то же | бан и разбан вошедшего (по журналу), одно сообщение добавившему (текст 2), организаторам ничего; `false` |
| Вступил сам по ссылке; добавил незарегистрированный или бот или заблокировавший | `StudentGroupGuard` | то же | `test.each`: бан и разбан, по сообщению каждому организатору (текст 3), добавившему нет |
| Сообщение добавившему не дошло (403) | `StudentGroupGuard` | то же | сообщения организаторам |
| Бан не прошёл | `StudentGroupGuard` | то же | разбан не вызван, текст 4 тому же адресату |
| Некому сообщить | `StudentGroupGuard` | то же | организаторов нет — `error` без данных, без броска |
| Вступил зарегистрированный (в том числе `blocked`), бот-участник, эхо от бота, переход не «вступил» | `StudentGroupGuard` | то же | `true`, бан и сообщений нет; чтений для эха и не-вступления нет |
| Сбой чтения | `StudentGroupGuard` | то же | `error` без данных, ничего не отправлено, `false` |
| Организаторы как адресаты | `SchoolOrganizers` | `school-organizers.test.ts` | организатор с профилем → id чата; без профиля пропущен; организаторов нет → пусто |
| Зона человека | `SchoolPersonPlaces` | `school-person-places.test.ts` | задана → она; не задана и гость → зона школы; `locale` один |
| В группе сообщества бот ничего не делает | сборка `OpenSchoolBot` | `open-school-bot-community.test.ts` (переписан) | `test.each`: вступил, вышел, бота добавили, заявка — роли и `version` те же, бот молчит |
| Маршрутизация сигналов | `OpenSchoolCommunities` | `open-school-communities.test.ts` | своя группа — исполнителю; иная — тишина; повторы ухода, `start`/`stop` — остаются |
| Ключ очереди личного `my_chat_member` | `UpdateKeys` | `update-keys.test.ts` | строка в таблице |
| Подмена автора убирает ник | `DevPersonaSwitch` | `scripts/dev-persona.test.ts` | `username` подменённого апдейта нет |
| Заявка зарегистрированного, вступление и уход зарегистрированного — как раньше | сборка бота | `streams-group.e2e.test.ts` | существующие сценарии на персонах мира (Р-14) |
| Незарегистрированный вступил напрямую | сквозное: `guests → guard → мессенджер → организатор` | `streams-group.e2e.test.ts` | один сценарий: `STRANGER_TG` по ссылке → в журнале бан и разбан, организатору одно сообщение (текст 3), записи пользователя нет, «вошёл без основания» не приходило; контрольное вступление зарегистрированного даёт прежнее одно сообщение |
| Незарегистрированный подал заявку | сквозное | то же | один сценарий: `declineChatJoinRequest` + сообщение человеку в `user_chat_id`, организатору тишина |
| Заблокировавший бота — заявка отклонена | сквозное | то же | один сценарий (подготовка UC, Р-14): decline, ни одного сообщения, организатору тишина |
| Экран в зоне человека | сквозное: проводка `places` | `streams-group.e2e.test.ts` или карточка потока | одна проверка на существующем экране с моментом времени (например, экран заявки в группу): человек с `timeZone` ≠ зоне школы (подготовка `SetTimeZoneUcDef`) видит время в своей зоне; нет подходящего экрана без заготовки — не выдумывать, владелец остаётся `SchoolPersonPlaces` |
| `syncNick`/`setDirectChannel` через настоящий фасад | сборка (`oplog`) | `u7-app.oplog.test.ts` | Р-17, Green |

**Судьба существующих тестов (раннер, затронутые файлы целиком):**

| Файл | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `telegram-guests.test.ts` (9) | переписать | оставить личный текст, нажатие, знакомый, чат ≠ `from.id`/бот, не по схеме, TAKEN, иной отказ, сбой поиска; «пустой first_name → друг» (`:104-117`) → «Без имени» + `'default'`; добавить сценарии таблицы |
| `telegram-guests.community.test.ts` (25) | удалить | регистрация вступившего и добавившего бота, разбор статусов группы, бот-участник, чужая группа — отменённое (решение 13); отрицательное → `test.each` «из групп» (`telegram-guests.test.ts`); TAKEN и иной отказ на группе → те же личные тесты; `my_chat_member` не про бота → сценарий признака; «апдейт группы не по схеме» → тест «не по схеме»; разбор статусов группы → перенесён в `StudentGroupGuard` (вступление/переход) |
| `telegram-guests.student-group.test.ts` (11) | удалить | регистрация по вступлению и заявке, имя и ник из `from` заявки, бот-заявка — отменено; заявка в иную группу, точное сравнение id, `studentGroup` обязателен → `student-group-guard.test.ts`; бота добавили в группу студентов → «из групп» |
| `open-school-bot-community.test.ts` (14) | оставить один `test.each`, остальное удалить | роли подписчика, регистрация гостя, повтор на новой сборке, отказ UC, лог группы — отменённое (UC и манифест сняты) → новый тест «ничего не меняется» |
| `open-school-communities.test.ts` (13) | переписать | школьный исполнитель убирается; повтор ухода и `start`/`stop` остаются |
| `open-school-communities.community.test.ts` (16) | удалить | декларации манифеста (какой UC на каком сигнале, перечни имён) и объединение — TST-09, состав держат `docs/state` и `arch:check`; поведение сигналов и реакций → `streams-group.e2e.test.ts` |
| `group-community.test.ts` (18) | убрать ключ `'school'` | строки школьного ключа; остаётся половина |
| `tests/e2e/community-groups.e2e.test.ts` (3) | удалить файл | сообщество → `open-school-bot-community.test.ts`; вступление незнакомого в группу студентов → новый e2e сторожа |
| `tests/e2e/dev-persona.e2e.test.ts` | удалить тест `:94-107` | группы не подменяются — `update-dispatcher.test.ts:239-248`; роль `SUBSCRIBER` отменена |
| `tests/e2e/streams-group.e2e.test.ts` | адаптировать | поведение зарегистрированных то же; +3 теста (вступил без аккаунта, заявка без аккаунта, заблокировал бота) и +1 по зоне при возможности |
| `repeat-signals`, `telegram-people`, `stale-buttons`, `update-dispatcher`, `open-school-bot.student-group`, `streams-alumni-review.e2e` | без правок | не затронуты |

Тесты состава (перечисления модулей, UC, сигналов): grep `*.test.ts` дал только манифест-тесты выше (удалены). `docs.generated` есть — отдельного теста состава не нужно.

**Оценка (сигнал):** удалено ≈ 75 прогонов, добавлено ≈ 42 (гость ≈ 14, сторож ≈ 17, организаторы 3, зона 3, сообщество 1–4, e2e 3–4, ключ очереди и dev по 1); чистая убыль ≈ 33.

## Сохраняемое поведение

- Регистрация по личному тексту и нажатию — как раньше: от админа бота, бот-отправитель не регистрируется, пустой ник не пишется, `TELEGRAM_ID_TAKEN` — успех без записи, прочие отказы — `error` с кодом.
- Заявка зарегистрированного (признак `open` или нет): с основанием бот одобряет сам, без — уведомление организаторам; решения организатора (`approve`/`decline`) — реакции, не меняются.
- Вступление, уход, исключение зарегистрированного в группе студентов, темы потоков, реакции — без изменений; `RepeatSignals` — свои тесты. «Вошёл без основания» для зарегистрированного — прежнее уведомление `studentGroupOutsider`.
- Группы потоков и чужие группы — тишина.
- Лог без `telegramId`, ника, имени, id группы.
- `OpenSchoolBot.receive` не бросает.
- Dev-режим: `/persona`, `/clock`, порядок очереди чата; `StaleButtons` — как есть.

## Внешние зависимости

- **`user`:** `RegisterGuestUcDef`, `SyncNickUcDef`, `SetDirectChannelUcDef`, `UserErrors` (`@u7-scl/domain/user/contract`); `known.user.isDirectChannelReachable()`.
- **`stream`:** `StreamModuleDef`, `ListSchoolOrganizersUcDef` (`@u7-scl/domain/stream/contract`), вызов от системы.
- **`dmg-ui`:** `TelegramMessenger` (`community.decline`, `community.exclude`, `notify`), `TextBuilder`, тип `Message` (`dmg-ui/chat-ui`); `PersonPlaces` (`dmg-ui/server`).
- Новых `dependsOn` и npm-пакетов нет; контракты `user`, `stream` не меняются; `dmg-core`, `dmg-ui` не правятся.

## Открытые вопросы

Нет. Q-1 решён Нурболатом (вариант В с уточнениями, решения 1–5 выше). Остальное — тактика, решена в брифе: тексты в оболочке, получатели через `ListSchoolOrganizersUcDef`, неудача удаления сообщается, незнакомый `my_chat_member` игнорируется, очередь личного `my_chat_member`, подмена ника dev, персоны мира для e2e, второе чтение `getUser` на показ.

## Правила (ID `rules.md`)

- CODE-01, CODE-02, CODE-04.
- ERR-01, ERR-07 (лог без данных), API-01.
- ARC-09 (окружение — только `main.ts`); D-OS-7 (оболочка не импортирует файлы раннера вне `src/ui`; без `MdText`); NM-01; D-OS-14.
- TST-01, TST-04, TST-05, TST-06, TST-08, TST-09 (testing.md § 5.1: не тестируем Def, фреймворк, состав; пустой вход; некрологи — только где отсутствие есть требование).
- D-124 (ник и имя открыты в oplog).

## Документы

Срез не правит `dmg-core`. В проекте:
- `runners/u7-bot/README.md:26-27` — `telegram-guests.ts` (личное обращение), `open-school-communities.ts` (группа студентов); добавить `student-group-guard.ts`, `school-organizers.ts`, `student-group-notices.ts`, `school-person-places.ts`.
- `docs/architecture/frontend.md:32` — порядок `receive`: stale → `TelegramGuests` → `StudentGroupGuard` → беседа; `:34` — «группы студентов»; добавить фразу в § 3: тексты сторожа — строки оболочки (нет события домена), долг D-DEBT-21.
- `docs/architecture/ui-module.md:59` — один исполнитель сообщества; школьное сообщество без манифеста.
- `platform/domain/docs/school.md:40` — **не править в срезе** (вне границ: `platform/**`): расхождение с кодом (права бота) передано долгом D-DEBT-22; поправит Ф12 или `documentarian`.
- `roadmap/debt/product.md` — D-DEBT-20, 21, 22 (Р-16), «Последний выданный ID».
- `docs/state` — `bun run graph && bun run docs:gen`.
- Ф12 (`documentarian`): `docs/product/product.md:17-20`, `README.md:51-52`, `roadmap/my-profile.md:20`, `docs/decisions.md` (решение 13 spec и решения 1–4 выше).

## Критерии приёмки

Поведение проверяется на одном уровне; сборка и e2e — только проводка.

1. **Регистрация только из лички.** `telegram-guests.test.ts`: из групп (все формы) записи нет; знакомый из группы — ни одного вызова UC.
2. **Имя.** `grep -rn TELEGRAM_GUEST_DEFAULT_NAME runners` пусто; `grep -rn "'друг'" runners/u7-bot` пусто; тест сырого `first_name` зелёный.
3. **Ник (критерий 3 spec).** Смена → одна запись; без смены — ни одного вызова UC; убран → ник снят; запись у самого человека.
4. **Признак личного канала (критерий 5б).** `kicked` → `blocked`, `member` → `open`, личное обращение → `open`; без смены — ни одного вызова; незнакомый не регистрируется.
5. **Заявка в группу студентов.** Нет аккаунта — один `declineChatJoinRequest`, одно сообщение человеку в `user_chat_id`, организаторам тишина; заблокировал бота — decline без сообщений; зарегистрированный — как раньше (существующие e2e зелёные).
6. **Прямое вступление без аккаунта.** Бан и разбан вошедшего; сообщение добавившему (если он зарегистрирован, достижим, и сообщение дошло), иначе — каждому организатору; записи о человеке нет; ни `AcceptGroupJoin`, ни «вошёл без основания» не вызывались; бан не прошёл — текст 4; организаторов нет — `error` без данных.
7. **Сообщество.** `grep -rnE "OPEN_SCHOOL_COMMUNITY\b|OPEN_SCHOOL_COMMUNITIES|JoinCommunityUcDef|LeaveCommunityUcDef" runners` пусто; `docs/state/index.md` без узлов `openSchoolBot/signal-joined|botAdded|left`; `joinCommunity.md`, `leaveCommunity.md` — «Вызывающих нет»; роли и `version` у знакомого не меняются.
8. **Зона (критерий 4).** `school-person-places.test.ts` зелёный; `grep -rn "place: async () =>" runners/u7-bot/src` пусто.
9. **Dev и очередь.** `substitute` убирает `username`; личный `my_chat_member` получает ключ очереди.
10. **Сборка.** `u7-app.oplog.test.ts`: `user.syncNick`, `user.setDirectChannel` в списке, все ok.
11. **Границы.** `git diff --stat -- platform backend frontend runners/assembly/src` пуст; `git status data/` чист; `data-capsule.test.ts` зелёный.
12. **Одно место для правил.** Таблица `isDirectChannelReachable` и правило имени в тестах раннера не повторяются; манифест-тестов и тестов состава нет; лог содержит только записи Р-8 без данных.
13. **Код тестов:** нет «Р-N», «Q-N», «бриф»; моки — `mock<…['method']>`; у Ar нет геттеров — в тестах `snapshot()`/`view()`; Bot API — `MemoryBotApi` (`failOn('sendMessage', { error_code: 403, … })` для недоставки).
14. `bun run check` зелёный; число тестов — сигнал (убыль ≈ 33 объяснена удалением тестов отменённого поведения).

## Риски

- **Каждый существующий человек получает запись `open` при первом личном обращении** (версия +1, строка oplog): один раз, на проде серия записей `users.json`; откат безопасен (необязательное поле).
- **`blocked` обновляется только по событию.** Заблокировавший бота до Ф5 остаётся «неизвестным» (остаток spec, долг `dmg-ui`).
- **Права бота.** Нет `can_restrict_members` — бан не пройдёт, организатор узнаёт по тексту 4 (не молча); проверки прав при запуске в коде нет (D-DEBT-22).
- **Окно 5 минут:** Telegram разрешает писать подавшему заявку через `user_chat_id` до пяти минут; запоздавшая обработка (простой бота) — сообщение недоставлено, `warn` пакета; заявка уже отклонена.
- **Вход без одобрения повторяется.** Если у группы остаётся ссылка без одобрения (основная ссылка, `school.md:39`), незарегистрированный может входить снова — каждый вход даёт удаление и сообщение добавившему или организаторам. Лимита частоты нет; защита — правильная ссылка с одобрением.
- **Добавивший с неизвестным признаком канала** (запись из группы, не открывавшая бота) — сообщение не дойдёт (403), срабатывает путь организаторов.
- **Гонка `VERSION_CONFLICT`:** `warn` без данных, повтор на следующем обращении.
- **Второе чтение `getUser` на показ** (Р-10) удваивает строки oplog чтения пользователя; смотреть на ревью.
- **Персоны e2e без ника** (Р-14).
- **Параллельный трек `test-audit-u7`** оболочку `runners/u7-bot/src/ui` не трогает; конфликт `docs/state` — перегенерировать.

## Отчёт dmg-tech-lead (бриф, редакция 2)

Статус: готово.
Отклонения: нет.
Проверки: код не менялся, `gen` не запускал; `bun test` затронутых файлов — только число прогонов (telegram-guests 9/25/11, open-school-bot-community 14, open-school-communities 13/16, group-community 18, community-groups.e2e 3, dev-persona.e2e 7). `bun run check` не запускал: бриф не меняет код.
Эскалации: нет. Контракт `user`/`stream` не меняется: организаторы — `ListSchoolOrganizersUcDef` (system), Telegram id — `TelegramPeople.peerOf`. Без правки `stream` нельзя только одно — UI-уведомление о человеке без аккаунта (нет события и записи), поэтому тексты — строки оболочки, долг D-DEBT-21.
Сомнение: `platform/domain/docs/school.md:40` + `telegram-group-setup.ts:19-31` → документ утверждает проверку прав бота (`can_restrict_members` и др.), код читает только `is_forum`/`has_visible_history` → альтернатива: добавить значения в `GROUP_SETUP_PROBLEMS` (правка `stream`) или поправить документ → выгода: сообщение организатору до первого отказа бана; цена: правка `platform/**` — оставлено долгом D-DEBT-22.
Сомнение: правило «CODE-05» в каталоге `rules.md` отсутствует (есть CODE-01…04) → в брифе ссылаюсь на требование проекта «классы с зоной ответственности»; в первой редакции брифа ID CODE-05 указан ошибочно (исправлено здесь).
Сомнение: `OpenSchoolCommunities` после снятия школы — прослойка над одним исполнителем и `RepeatSignals` → альтернатива: слить в `Communities` группы студентов → выгода: меньше классов; цена: перестройка сборки вне среза — оставлено.
Навигация: «§ 5.1 process/agents.md» — не нашёл; § 5.1 — это `node_modules/dmg-core/docs/reference/testing.md` (TST-09), по нему и сверено.

## Отчёт dmg-test-designer (Red)

Статус: готово (Red-шаг среза runner-identity)

Сделано: тесты по таблицам брифа написаны, затронутые файлы пересмотрены целиком. Прод-код не менял (`git status` по `platform/backend/frontend/runners/assembly/data/conductor` пуст). Не коммитил.

Ожидаемые спеки, которые закрепили тесты (автору Green соблюдать или править тест):
- `TelegramGuestsSpec` = `{ api, callers: { resolve, resolveByTelegramId }, botAdminUuid, channel, logger, bot }`, без `community` и `studentGroup`.
- `StudentGroupGuardSpec` = `{ callers: Pick<…,'resolveByTelegramId'>, messenger, organizers: Pick<SchoolOrganizers,'peers'>, studentGroup: string, bot: number, logger }`.
  - В тесте `messenger` — настоящий `TelegramMessenger` над `MemoryBotApi`.
  - Сторож не должен звать `callers.resolve`.
  - `StudentGroupNotices` в спеку не входит, тесты строят его не через неё.
  - Метод: `admits(update: unknown): Promise<boolean>`.
- `SchoolOrganizersSpec` = `{ api, people, channel }`, метод `peers(): Promise<string[]>`.
- `SchoolPersonPlacesSpec` = `{ callers: Pick<…,'resolve'>, timeZone, locale }`, метод `place(uuid, trace)`.
- `OpenSchoolCommunitiesSpec` = `{ students, studentGroup }`.

Проверка тестов на пробной реализации: на временных заглушках гость, сторож, организаторы, `places`, сборка бота, `update-keys` и `dev-persona` дали 204 pass / 0 fail по всем 11 затронутым файлам. Заглушки удалены, исходные файлы возвращены `cp` из копий. `git status` показывает в прод-коде только удаления тестов и мои тесты.

| Сценарий | Вид | Файл | Статус |
|---|---|---|---|
| Имя «как есть»: пробелы и отсутствие → «Без имени» + `'default'` (2) | red | `src/ui/telegram-guests.test.ts` | red по утверждению (сейчас «друг») |
| Пригодное имя, ник из `username`, регистрация по тексту и нажатию, TAKEN, иной отказ, сбой поиска, бот-отправитель, чат ≠ `from.id`, не по схеме | характеризация | то же | green |
| Из групп (5 форм × незнакомый и знакомый): ни регистрации, ни чтения, ни вызовов UC | red по Def | то же | green: в спеке нет групп, старый код их не знает |
| Ник: смена → один `syncNick` от человека, админ не тронут; ник снят; отказ сверки → `warn` с кодом, второй UC выполнен | red | то же | red по утверждению (3). «Без смены» (2) — green |
| Признак `open`: первое обращение, одно чтение на обращение, повтор без вызовов, разблокировка по сообщению и нажатию, отказ UC → `warn` | red | то же | red по утверждению (6) |
| Личный `my_chat_member`: `kicked`, `member`, повтор | red | то же | red по утверждению (3). Незнакомый (2) и не про бота / чат ≠ `from` / `left` (3) — green |
| Заявка и прямое вступление (47 тестов) | red по Def | `src/ui/student-group-guard.test.ts` | red по импорту |
| Организаторы как адресаты (4: с профилем, без профиля, пусто, запрос отклонён) | red по Def | `src/ui/school-organizers.test.ts` | red по импорту |
| Зона человека (4: задана, не задана, гость, сбой резолвера вверх) | red по Def | `src/ui/school-person-places.test.ts` | red по импорту |
| Сообщество: вступил, вышел, бота добавили, заявка → роли и версия те же, бот молчит | red | `src/ui/open-school-bot-community.test.ts` (один `test.each`) | red по утверждению (3); «заявка» green |
| Своя группа → исполнителю; не своя (5 вариантов) → тишина; повтор ухода отсеян, повтор вступления проходит; `start`/`stop` | red | `src/ui/open-school-communities.test.ts` | red по утверждению (5 «тишина»), остальные 7 green |
| Ключ очереди личного `my_chat_member`; `isPrivate` его не считает личным | red + характеризация | `src/ui/update-keys.test.ts` | red по утверждению (2); `isPrivate` green |
| Подмена автора убирает `username` | red | `scripts/dev-persona.test.ts` | red по утверждению (1) |
| Незарегистрированный вступил по ссылке; заявка без аккаунта; заявка заблокировавшего бота; экран заявки в зоне организатора | red | `tests/e2e/streams-group.e2e.test.ts` | red по утверждению (4) |
| Поведение зарегистрированных на персонах мира | характеризация | то же | green (38) |
| `ключ школы` у `GroupCommunity` убран | — | `src/ui/group-community.test.ts` | green (8) |

Что красное:
- По импорту: `student-group-guard.test.ts`, `school-organizers.test.ts`, `school-person-places.test.ts`. В полном прогоне раннера они дают 3 `error`.
- По утверждению: 29 тестов, все новые или переписанные по брифу: гость 14, communities 5, community-бот 3, `update-keys` 2, `dev-persona` 1, e2e 4.
- Остальное зелёное: `bun test runners/u7-bot` = 1142 pass / 32 fail (29 по утверждению + 3 по импорту).

Судьба тестов затронутого модуля:

| Файл → тест | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `telegram-guests.test.ts` (9) | переписан (35 тестов) | личный текст, нажатие, знакомый, TAKEN, иной отказ, сбой поиска, бот, чат ≠ `from` остались; «группа, `from.id` ≠ `chat.id` и бот» разделён: группа ушла в `test.each` «из групп»; «пустой first_name → друг» → «Без имени» |
| `telegram-guests.community.test.ts` (25) | удалён | регистрация вступившего и добавившего бота, разбор статусов группы, бот-участник, чужая группа — отменённое поведение; отрицательное → `test.each` «из групп»; TAKEN и иной отказ — личные тесты; `my_chat_member` не про бота → сценарий признака; «не по схеме» → тест «не по схеме»; разбор статусов группы → `student-group-guard.test.ts` (вступление, переходы) |
| `telegram-guests.student-group.test.ts` (11) | удалён | регистрация по вступлению и заявке, имя и ник из `from` заявки, бот-заявка — отменено; заявка в иную группу, точное сравнение id → `student-group-guard.test.ts` («апдейты мимо правила»); бота добавили в группу студентов → «из групп» |
| `open-school-bot-community.test.ts` (14) | сведён к одному `test.each` (4) | роли подписчика, регистрация гостя, повтор на новой сборке, отказ UC, лог группы — UC и манифест сняты; новый тест «ничего не меняется» |
| `open-school-communities.test.ts` (13) | переписан (12) | школьный исполнитель и его тесты убраны; чужая группа теперь тишина; повторы и `start`/`stop` остались |
| `open-school-communities.community.test.ts` (16) | удалён | декларации манифеста и объединения — TST-09, состав держат `docs/state` и `arch:check`; поведение → `streams-group.e2e.test.ts` |
| `group-community.test.ts` (18) | половина убрана (8) | строки школьного ключа; оставлена группа студентов |
| `tests/e2e/community-groups.e2e.test.ts` (3) | файл удалён | сообщество → `open-school-bot-community.test.ts`; незнакомый в группе студентов → e2e сторожа |
| `tests/e2e/dev-persona.e2e.test.ts` | удалён тест «вступление dev в группу сообщества» (+ неиспользуемая константа) | группы не подменяются — `update-dispatcher.test.ts:239-248`; роль `SUBSCRIBER` отменена |
| `streams-group.e2e.test.ts` | адаптирован, −1 дубль, +4 новых | `NEWCOMER_TG`, `CONTROL_TG` стали персонами `GROUP_WORLD`; `joinedAs`/`requestedAs` убраны. Удалён «заявка знакомого человека без основания (профиль уже есть)»: «имя из профиля, а не из Telegram» теперь проверяет основной тест заявки (в апдейте «Тест», в уведомлении «Аскар»); формат без ника держат снимки видов |

Новый файл: `tests/helpers/private-bot-status.ts` (`privateBotStatus(user, 'kicked' | 'member')`, константа `PRIVATE_STATUS_BOT`).

Сценарии, которые должны пережить перенос: заявка зарегистрированного (одобрение, решения организатора), вступление, уход, исключение зарегистрированного и ошибки Telegram в `streams-group.e2e.test.ts` (38 green); `repeat-signals`, `telegram-people`, `update-dispatcher`, `open-school-bot.student-group` без правок.

Расхождений с эталоном поведения нет.

Дубль вне границ: `update-keys.test.ts` — «события участников групп — не личные» и новый тест «личный `my_chat_member` — не личный апдейт» оба держат `isPrivate`. Оставил отдельным (Р-12 требует закрепить), объединить можно.

Проверки:
- `bunx biome check runners/u7-bot` — чисто (169 файлов).
- `tsc --noEmit` в `runners/u7-bot` — ошибки только от ещё не сделанной реализации:
  - нет модулей `school-organizers`, `school-organizers.types`, `school-person-places`, `school-person-places.types`, `student-group-guard`, `student-group-guard.types`;
  - обязательное `school` в `OpenSchoolCommunitiesSpec`;
  - обязательное `community` в `TelegramGuestsSpec`;
  - два следствия отсутствующего модуля: `implicit any` в `student-group-guard.test.ts:171`.
- `bun test scripts/ui-file-names.test.ts` (NM-01) красный, пока нет `student-group-guard.ts`, `school-organizers.ts`, `school-person-places.ts` — уйдёт на Green.
- Отдельные прогоны по файлам: `telegram-guests` 21 pass / 14 fail; `open-school-bot-community` 1 / 3; `open-school-communities` 7 / 5; `group-community` 8 / 0; `update-keys` 20 / 2; `dev-persona.test` 19 / 1; `dev-persona.e2e` 6 / 0; `streams-group.e2e` 38 / 4.

Отклонения:
- Два файла удалил `git rm` (`telegram-guests.community.test.ts`, `telegram-guests.student-group.test.ts`), поэтому удаление уже в индексе. Остальное удалено обычным `rm`.
- Добавил сверх таблицы брифа: тест «запрос списка отклонён → пусто» у `SchoolOrganizers` (из Р-6) и тест «сбой резолвера идёт вверх» у `SchoolPersonPlaces` (из Р-10).

Эскалации: нет.

Сомнение:
- Р-3 и Р-2 → сверка ника на личном `my_chat_member` не определена: в этом апдейте `from` несёт `username`, и если сверять ник и там, у человека с ником он снимется при пустом `username` → альтернатива: сверять ник только по сообщению и нажатию (я так и предполагаю) → выгода: нет побочной записи при блокировке бота; тесты `my_chat_member` взяли человека без ника, так что обе реализации проходят. Решение за автором Green.
- Р-14, e2e с зоной → тест «экран в зоне человека» опирается на часы мира (`clock: {}` = якорь 2026-09-23 12:00 UTC, Уральск 17:00, Токио 21:00) и на экран «Заявка в группу студентов» → альтернатива: другой экран с моментом времени, если автор поменяет формат `GroupMoment`.

Навигация: нет (все файлы найдены по пути «бриф → код»).

## Отчёт dmg-api-author (Green, первый прогон)

Статус: эскалация. Код готов, но гейт и `bun run check` красные: падают 4 теста вне моих границ. Тест `telegram-guests.test.ts:180` с `string | undefined` против `'default' | 'given'` у меня не воспроизвёлся: `tsc` чистый.

## Эскалация для dmg-test-designer
Файл `runners/u7-bot/tests/e2e/stale-buttons.e2e.test.ts`, тест `старая кнопка в личном чате: «Кнопка устарела.» и меню > <код>: один ответ, меню новым сообщением, домен не тронут, лог без данных`.
- Красных 4: `school:hub:open:~1`, `app:main-menu`, `stream:inactivity:drop-student-confirm:…`, `questionnaire:fill:resume:…`.
- Падает проверка `expect(await domainFiles(dbDir)).toEqual(domain)` (строка ~106).
- Причина: `StaleButtons.intercept` превращает нажатие в личное обращение. `TelegramGuests` по брифу пишет `directChannel: 'open'` один раз на человека, у которого признака ещё нет. В `users.json` появляется версия 1 и поле `directChannel`.
- Это ожидаемое новое поведение (бриф, «Изменения видимого поведения»), а не дефект кода. Тест его не учитывает.
- Предлагаю: перед снимком `domain` дать человеку один раз обратиться, чтобы признак уже стоял. Либо исключить из сравнения `users.json`, либо ждать от домена только «ничего сверх признака».
- Я этот тест не правил: он вне моих границ.

Других красных нет: `bun test` целиком даёт 1222 pass, 4 fail (те самые) из 1226.

## Сделано
Код, `runners/u7-bot/src/ui`:
- `telegram-guests.ts` и `.types.ts` переписаны (типы `KnownPerson`, `PrivateContact`, `DirectChannelTarget`).
  - Личное обращение: сообщение или нажатие регистрирует незнакомого с сырым `first_name` (ключ `name` только если он задан).
  - Личный `my_chat_member` про бота (`kicked` → `blocked`, `member` → `open`) незнакомого не регистрирует.
  - Для знакомого одно чтение. Ник сверяется на любом личном обращении, в том числе на `my_chat_member` (`syncNick` при расхождении), затем признак канала. Оба вызова идут от имени `known`.
  - Отказ сверки даёт `warn` с кодом и именем UC, без данных человека.
  - Групп класс не знает.
- Новые файлы:
  - `student-group-guard.ts` и `.types.ts`: заявка и прямое вступление, `admits(update)`.
  - `student-group-notices.ts`: тексты 1–4 по брифу, `TextBuilder`, без `MdText`.
  - `school-organizers.ts` и `.types.ts`: `SystemCaller` с ref `openSchoolBot/studentGroupGuard`, `ListSchoolOrganizersUcDef` через `StreamModuleDef`, дальше `TelegramPeople.peerOf`. Повторы убираются, отказ запроса даёт `[]`.
  - `school-person-places.ts` и `.types.ts`: `implements PersonPlaces`, зона человека или зона школы.
- `open-school-bot.ts`: убрано школьное сообщество (`group`, `OPEN_SCHOOL_COMMUNITY`), `places` теперь `SchoolPersonPlaces`, добавлен `guard`. Порядок в `receive`: stale → guests → `guard.admits` (при `false` выход) → telegram.
- Удалены `open-school-bot.community.ts` и `open-school-communities.community.ts`. Граф берёт `OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY`.
- `open-school-communities.ts` и `.types.ts`: поле `school` убрано, чужая или сообщественная группа ведёт к тишине.
- `group-community.types.ts`: `CommunityKey = StudentGroupKey`.
- `open-school-bot.const.ts`: `TELEGRAM_GUEST_DEFAULT_NAME` убрана.
- `open-school-student-group.community.ts`: изменена только шапка.
- `update-keys.ts`: личный `my_chat_member` получает ключ `chat.id`.
- `scripts/dev-persona.ts`: `substitute` убирает `from.username`.
- Тест сборки: `runners/assembly/tests/u7-app.oplog.test.ts` (Р-17).
  - Добавлены `syncNick` и `setDirectChannel` от `UserCaller` между регистрацией и `ListUsers`, обе операции в список «лог не пуст» и строка «ник в syncNick» в таблицу.
  - Отступление от брифа: `setDirectChannel` вызван со значением `'open'`, а не `'blocked'`. С `blocked` падал `sendMessage` соседнего блока, потому что адресат стал недостижим.
  - Результат: 23 pass.
- Документы: `runners/u7-bot/README.md`, `docs/architecture/frontend.md` (порядок `receive`, фраза про D-DEBT-21, «группы студентов»), `docs/architecture/ui-module.md`.
- Долг: D-DEBT-20, D-DEBT-21, D-DEBT-22 добавлены в `roadmap/debt/product.md`, «Последний выданный ID» теперь D-DEBT-22. `platform/domain/docs/school.md` не правил.
- Выполнено `bun run graph && bun run docs:gen`. Изменены `docs/state/index.md`, `joinCommunity.md`, `leaveCommunity.md`.

## Отклонения
- Бриф называет в документах `frontend.md:34` («группы студентов») и `ui-module.md:59`. Фактически строка про две `Communities` была в `ui-module.md`, а в `frontend.md` правился только пункт события групп. Правки сделаны по месту.
- В индекс git попали две удалённые мной реализации (`git rm --cached` по ошибке, показаны как `D ` в статусе). Файлы с диска удалены. Коммитов и сбросов не делал.

## Проверки
- `bunx tsc --noEmit`: чисто.
- `bunx biome check`: ошибок нет. 4 предупреждения `noUnusedImports` в `platform/**`; я эти файлы не трогал.
- `arch:check`: нарушений 0.
- `docs:check`, `docs:links`, `docs:gen --check`, `tslint`, `dmg:check`, `agents:check`, `gen:e2e`: зелёные.
- `bun test runners/u7-bot`: 1222 pass, 4 fail (эскалация выше). Было 32 красных, теперь 4, все вне Green.
- `u7-app.oplog.test.ts`: 23 pass.
- `bun run scripts/agent-gate.ts` и `bun run check`: красные только из-за этих 4 тестов.
- Критерии 2, 7, 8 по `grep`: `TELEGRAM_GUEST_DEFAULT_NAME`, `'друг'`, `OPEN_SCHOOL_COMMUNITY(IES)`, `JoinCommunityUcDef`, `LeaveCommunityUcDef` и `place: async () =>` в `runners` не найдены.
- `git diff --stat -- platform backend frontend runners/assembly/src`: пуст. `data/` не трогал.

## Сомнения
- `open-school-bot.ts` → `StudentGroupGuard` импортирует `OpenSchoolBotUiAppDef` ради имени канала для `Trace`. В спеке сторожа канала нет. Альтернатива: добавить `channel` в `StudentGroupGuardSpec`, но тесты спеку закрепили без него. Выгода и цена: связь с ui-app слабая, менять не стал.
- Если чтение добавившего падает уже после удаления вошедшего, внешний `catch` пишет «сбой чтения человека» и возвращает `false`. Организаторам при этом не сообщается. Тесты этот случай не покрывают, поведение осталось по Р-4/Р-8.
- Текст 3 («кто добавил, не знаю») уходит организаторам и тогда, когда добавивший известен, но недостижим или сообщение ему не дошло. Тест требует лишь «сообщения организаторам». Текст в такой ситуации чуть неточен. Это решение автора текстов по `docs/ux.md`.

## Второй проход Green и решения orchestrator (до ревью)

- **Эскалация `stale-buttons.e2e.test.ts`.** 4 случая упали на строгой проверке «домен не тронут»: первое личное обращение пишет `directChannel: 'open'`. Решение orchestrator: строгость сохранить, а в подготовке поставить признак `open` через `SetDirectChannelUcDef`. Правил `dmg-test-designer`.
- **Сбой чтения добавившего после удаления вошедшего** → сообщение организаторам и запись `error` «сбой чтения добавившего» без данных. Это отступление от Р-8: добавлена четвёртая запись лога. Код — `dmg-api-author`, тест — `dmg-test-designer` (тестов сторожа стало 48 вместо 47).
- **Текст 5 `removedAdderUnreachable`**: «Сообщить тому, кто его добавил, я не смог…». Уходит организаторам, если добавивший известен, но недостижим.
- **Ник сверяется на любом личном обращении**, в том числе на `my_chat_member`.

## Отчёт dmg-reviewer (ревью f89e36b)

## Ревью среза runner-identity (Ф5, коммит `f89e36bb3`)

Статус: готово. Код не правил. Ни одной ошибки, которая ломала бы поведение или границы, не нашёл. Нужно исправить две вещи: в документах остались ссылки на удалённый файл, а в `student-group-guard.test.ts` около 12 лишних тестов (TST-08/09).

Как перевёл уровни: `error` — нарушение review-правила, исправить до приёмки (major); `warn` — мелочь или требование брифа, которое спорит с правилами; `info` — вопрос или заметка.

### Замечания

| Sev | ID | файл:строка | Что не так | Как исправить |
|---|---|---|---|---|
| error | — (документы) | `docs/architecture/frontend.md:24`, `docs/architecture/ui-module.md:24` | Оба документа ссылаются на удалённый `open-school-bot.community.ts` («Сигналы сообщества — …», таблица раскладки). | frontend.md:24 — заменить на `open-school-student-group.community.ts` (единственный манифест); ui-module.md:24 — то же в списке файлов. |
| error | TST-08 | `student-group-guard.test.ts:254-256` | «уход из группы студентов» буквально повторяет переход «вышел» (`:479`): тот же апдейт, та же ветка `isIn`. | Удалить строку из `test.each` «мимо правила». |
| error | TST-08 | `student-group-guard.test.ts:257-266` | «бота добавили», «текст в группе», «личный текст», «нажатие» — один класс входа: нет ни `chat_join_request`, ни `chat_member`. Код не различает эти четыре случая. | Оставить одну строку (например, «бота добавили в группу студентов»). |
| error | TST-08 | `student-group-guard.test.ts:232-252` | «Заявка в группу сообщества» и «в чужую» — один класс (другой id), то же у вступления (`:245-252`). Соседний id и обратный знак — нужные граничные случаи, их оставить. | Из пары «сообщество / чужая» оставить по одной строке на заявку и на вступление. |
| error | TST-08 | `student-group-guard.test.ts:478-537` | 12 случаев на двухстрочный `isIn`. «стал участник / администратор / создатель» перебирают константу `IN_GROUP` (одна ветка `includes`); «вышел» и «исключён», «покинул» и «был исключён» попарно в одном классе. | Оставить границы: стал участником; ограничен с `is_member: true` и `false`; «права сменились»; «ограничение снято»; один случай «до вступления был вне группы». Удалить ≈5. |
| error | TST-09 | `student-group-guard.test.ts:393`, `:411-413`, `:288-290` | Случай «бан прошёл, разбан отклонён», проверки «разбан не вызван» и «бан раньше разбана» тестируют `TelegramCommunity.exclude` пакета. У сторожа одна ветка — `removed.ok`, её закрывает «бан отклонён». Бриф сам выводит поведение пакета из тестов среза. | Удалить случай `unbanChatMember` и проверки порядка и числа разбанов; оставить «бан и разбан были» (одна проверка журнала). |
| error | TST-08 | `student-group-guard.test.ts:424-440` | «организатору сообщение не дошло» (один организатор) — та же ветка `!delivered`, что «организаторов нет». Частичную доставку уже держит `:380`. | Оставить «организаторов нет»; второй случай удалить. |
| warn | TST-08 (§5, транзит литералов) | `student-group-guard.test.ts:192-194, 293-297, 332-336, 370-373, 417-419`; `streams-group.e2e.test.ts` (новый тест про вход по ссылке: порядок бан/разбан, `/аккаунт/`, `/start`) | Одни и те же `/аккаунт/`, `/start`, `/заявк/` проверяются в 5+ тестах сторожа и ещё раз в e2e. e2e снова проверяет порядок бан/разбан — это поведение пакета. | Смысл каждого текста — по одному тесту на текст. В остальных — адресат и маркер (`не удалось` или `не смог`). В e2e — бан есть, одно сообщение организатору, нет «вошёл без основания»; порядок не проверять. |
| warn | TST-08, критерий 12 | `telegram-guests.test.ts:168-186` | Случаи «одни пробелы → USER_NAME_DEFAULT» и «имени нет» проверяют правило имени домена (`user-name.test.ts`): с нормализацией и без неё в раннере результат одинаковый. «Пригодное имя» дублирует тест `:153` («Тест»). Бриф эти случаи заказал, но он противоречит своему же критерию 12. | Проверять ответственность раннера: вход команды `registerGuest` — `name: '   '` передан как есть, а при отсутствии `first_name` ключа `name` нет (`dispatch.mock.calls`). «Пригодное имя» удалить. |
| warn | TST-08 | `telegram-guests.test.ts:384-394`, `:443-454`, `:432-441` | «После блокировки: сообщение / нажатие → open» — ветка `!==` уже покрыта тестом «первое обращение» и `my_chat_member` «разблокировал». Нажатие как личное обращение покрыто `:161`. В «незнакомый (blocked/open)» `test.each` идёт по статусу, который код для `registers: false` не читает. «Повтор блокировки» повторяет «повторное обращение» (`:373`). | Свести к одному тесту на каждую ветку: `test.each` «после блокировки» удалить, у «незнакомого» оставить один случай. Один из двух тестов «повтор без вызова» удалить. |
| warn | — (трассируемость), ERR-07 / Р-8 | `student-group-guard.ts:134-189`, `student-group-notices.ts:282-287`; бриф `slices/runner-identity.md:448-510` | В коде появились пятый текст `removedAdderUnreachable` и свой `catch` чтения добавившего с новой записью лога «сбой чтения добавившего». Р-8 разрешает только три записи. В закоммиченном отчёте Green сказано обратное: «внешний catch… организаторам не сообщается». Правка `stale-buttons.e2e`, решение эскалации и рост тестов сторожа 47 → 48 нигде не записаны. | Дописать в бриф раздел о втором проходе Green: отступление от Р-8 (новая запись лога без данных), текст 5, кто и как закрыл эскалацию `stale-buttons`. |
| warn | — (поведение; решение брифа Р-5) | `student-group-guard.ts:141-146`; `roadmap/debt/product.md` (D-DEBT-22) | Если бан не прошёл, а добавивший достижим, текст 4 («проверь права бота и убери вручную») уходит только добавившему. Добавивший может быть студентом без прав админа. Организаторы, которые могут починить права, не узнают. D-DEBT-22 утверждает «организатор узнаёт по тексту…», а это верно не всегда. | Вопрос вызывающему. Рекомендую: при `!removed` текст 4 всегда идёт организаторам (добавившему — текст 2 или ничего). Иначе — поправить формулировку D-DEBT-22. |
| warn | — (docs/ux.md §9 «факт как есть») | `student-group-notices.ts:278` | Если добавил чужой бот, сторож шлёт `removedUnknownAdder`: «он пришёл по ссылке или его добавил человек без аккаунта» — это неправда. | Нейтральная формулировка («Кто его добавил, я сообщить не могу») или отдельная ветка для бота. |
| warn | D-DEBT формат (`roadmap/debt/README.md` §1) | `roadmap/debt/product.md` (D-DEBT-20, поле «Триггер») | В «Триггере» стоят владелец (окно Ф7 трека `my-profile`, «трек, правящий контракт user») и «владельца фиксирует orchestrator» — это не наблюдаемое условие. По формату должно быть ровно одно поле. | Заменить на `- **Погашает:** my-profile (Ф7, окно миграции данных)` и убрать фразу про orchestrator. Или оставить «Триггер» с наблюдаемым условием. |
| warn | CODE-04 | `student-group-guard.ts:57-65`, `telegram-guests.ts:55-63` | JSDoc класса — 7 строк без `@see`. У сторожа в JSDoc сценарии сбоев прозой («сбой чтения — `error`… заявка остаётся…»), а их место — тесты. | Сократить до ≤6 строк: зона ответственности и смысл `false` у `admits`. Сценарии сбоев убрать или дать `@see student-group-guard.test.ts`. |
| warn | — (согласованность спек), D-OS-7 | `student-group-guard.ts:5,199-202` | Импорт `OpenSchoolBotUiAppDef` ради имени канала D-OS-7 не нарушает: файл в `src/ui`, цикла нет. Но `TelegramGuests` и `SchoolOrganizers` получают `channel` спекой, а сторож привязан к Def приложения. | Добавить `channel` в `StudentGroupGuardSpec` (одна строка в сборке и в тесте) и убрать импорт. |
| warn | CODE-04 (устаревший комментарий) | `streams-group.e2e.test.ts:639` | «Профиль заведёт регистрация гостя по заявке» — неверно, Аскар теперь персона мира. | «Заявка Аскара (персона мира) без основания». |
| info | — (граф), D-UI-23 | `school-organizers.ts:10-14, 30-38` | Допуск в порядке: `ListSchoolOrganizersUcDef` имеет `callers: ['system']`, `SystemCaller` `{kind:'app'}` — по образцу D-UI-23 и резолвера (D-51). Но вызов идёт мимо графа: `who-calls listSchoolOrganizers` оболочку бота не покажет (у `NotificationDef` это ребро `recipients`). | Одна строка в `frontend.md` §3: «оболочка зовёт `stream.listSchoolOrganizers` от системы (`SchoolOrganizers`), ребра в графе нет». В `module` ref по D-UI-23 — имя набора UI; сейчас имя приложения, сверить. |
| info | question | `telegram-guests.ts:100-115, 185` | Ник сверяется и на личном `my_chat_member` (это выбор Green по сомнению Red), но ни один тест это не закрепляет: помощник `privateBotStatus` без `username`, люди без ника. | Решить: закрепить одним тестом «разблокировал со сменой ника → `syncNick`» или сверять ник только на сообщении и нажатии. |
| info | question | `student-group-guard.ts:83-88` | Внешний `catch` называет любой бросок (`peers()`, `notify`) «сбой чтения человека» и возвращает `false`, даже если человек уже убран. Временный сбой чтения у **зарегистрированного** вступившего теряет его `AcceptGroupJoin`, хотя Р-8 это допускает. | Вопрос, не дефект. Как минимум уточнить текст записи («сбой сторожа»). |
| info | TST-09 / мёртвая ветка | `student-group-notices.ts:251-252, 297` | `NO_NAME` не покрыт тестом и, похоже, недостижим: `first_name` в Telegram User обязателен. К тому же отличается от `USER_NAME_DEFAULT` («Без имени»). | Сделать `first_name` в схеме сторожа обязательным и убрать `NO_NAME`, либо взять `USER_NAME_DEFAULT`. |
| info | — | `open-school-communities.ts:6-8`; `open-school-bot.ts` (JSDoc `communityOf`: «манифест у каждого свой») | «остальное — группа сообщества, чужие группы — тишина» читается так, будто сообщество куда-то идёт. `communityOf` устарел: манифест теперь один. | «сигнал группы студентов — исполнителю, любой другой — тишина». |
| info | — | `tests/helpers/private-bot-status.ts:40-44` | JSDoc говорит «апдейт без состояния», а в модуле есть счётчик `nextUpdateId`. | Поправить формулировку. |
| info | — | `telegram-guests.ts:67` | Метод `register` теперь ещё и сверяет ник и признак канала, имя уже ответственности. | При случае переименовать (например, `observe`), вне обязательного. |
| info | D-DEBT | `roadmap/debt/product.md` (D-DEBT-20, 21) | По сути это долг кода (мёртвые UC и роль; отступление от правила «уведомление — `NotificationDef`»), то есть `C-DEBT` с Место/Признак. Номер D-DEBT-20 подтверждён Нурболатом, поэтому только заметка. | — |
| info | — | `telegram-guests.test.ts:139`, `school-organizers.test.ts:79` | `as never` в ответе мока — так уже делают 9 файлов раннера, `as any` нет. Моки — `mock<X['method']>`. `(_, …)` встречается только как метка `test.each` (принято в проекте). | — |

### Что проверено и в порядке

- **Граница доверия.** Регистрация только из лички (`chat.type === 'private'`, `from.id === chat.id`, не бот). Личный `my_chat_member` — только про своего бота, `from === chat`, не регистрирует. `syncNick` и `setDirectChannel` вызываются от `known`, админ не тронут (это проверено тестом). Запись идёт только при смене: ник, затем признак, отказ одного не мешает другому. Логи `{uc, code}`, `{code}`, `{error: name}` — без telegramId, ника, имени и id группы (тесты `expectNoPersonalData`).
- **`StudentGroupGuard`.** Порядок «decline → notify только при `ok`» и «exclude → сообщение». Запасной путь — к организаторам; недоставка → `error`. `admits` не бросает. Эхо бота и бот-участник отсекаются без чтения.
- **Тексты 1–4.** Обращение на «ты», сначала факт, потом что делать (§§ 8–9). `MdText` нет, `TextBuilder.of`.
- **Ссылки в коде и тестах.** «Р-N», «Q-N», «бриф» не найдены. `D-DEBT-21` в JSDoc `StudentGroupNotices` стоит во втором предложении. Это ID долга, не решения, поэтому не считаю нарушением.
- **Тестов состава нет** (Q-6). Удалённые манифест-тесты указаны в таблице.
- **Таблица удалений Red** — все ссылки «где покрыто» сходятся:
  - для `update-dispatcher.test.ts:239-248` строка про группы без подмены есть;
  - тест «имя из профиля» держит `streams-group.e2e` `:699` (сообщение «Заявка в группу студентов: Аскар (@askar_zh).»);
  - разбор статусов группы, TAKEN, «не про бота», «не по схеме» — на местах.
- **Якоря `summary.md`** на удалённые файлы не ссылаются.
- **Границы.** `git diff --stat -- platform backend frontend runners/assembly/src data` пуст.

Проверки, которые я запускал:
- `bun test runners/u7-bot runners/assembly/tests/u7-app.oplog.test.ts`: 1250 pass, 0 fail;
- `student-group-guard.test.ts`: 48 тестов; `telegram-guests.test.ts`: 35.

`bun run check` целиком не запускал.

### Дубль вне границ
Нет. Пара `isPrivate` в `update-keys.test.ts`, которую назвал Red, внутри границ среза (`update-keys.ts` в diff). Это слабый дубль: оба теста — `false` для разных форм `my_chat_member`; объединить можно, но не обязательно.

### Кандидат в машинную проверку
Ссылки в `docs/architecture/*.md` на файлы в бэктиках (`*.ts`), которых больше нет, — уровень `test`, в духе `docs:links`. Два случая в этом срезе.

Сомнение: бриф оценивал сторожа в ≈17 тестов, но сам заказал перебор групп (4 варианта) и статусов. Отсюда половина лишних тестов. В будущих брифах «граничные случаи» лучше задавать классами входа, а не значениями.
Навигация: нет.

## Решения orchestrator по ревью

- **Если бан не прошёл**, текст 4 уходит всегда организаторам, добавившему не уходит ничего: права бота чинит организатор. Формулировка D-DEBT-22 после этого верна.
- **Организаторам при удачном удалении — два текста.** Если человек пришёл сам по ссылке — «пришёл сам по ссылке». Во всех остальных случаях — «тому, кто его добавил, я сообщить не смог». Фраза «или его добавил человек без аккаунта» снята: при добавлении ботом она была неправдой.
- **`first_name` в схеме сторожа обязателен**, `NO_NAME` убран.
- **`channel` передаётся спекой сторожа**, импорт `OpenSchoolBotUiAppDef` из сторожа убран.
- **Внешний `catch` сторожа** пишет «сбой сторожа группы студентов». Потерю `AcceptGroupJoin` при временном сбое Р-8 допускает.
- **Ник на `my_chat_member`** закреплён тестом.
- **Тесты сторожа и гостя** сокращены по замечаниям TST-08/09. Удалённое — в отчёте Red второго прохода.
- **D-DEBT-20**: вместо «Триггер» — поле «Погашает».
- **Внешний вызов `SchoolOrganizers`** (`listSchoolOrganizers` от системы, в графе ребра нет) описан строкой в `frontend.md`.

## Отчёт dmg-test-designer (правки по ревью)

Статус: готово. Прод-код не трогал, не коммитил.

Проверки: `bun test` в `runners/u7-bot` — 1204 pass / 5 fail. `tsc --noEmit` и `biome check` чистые.

**Красные (5, все `student-group-guard.test.ts`):**
- п. 8 «бан не прошёл (добавил зарегистрированный)»: сейчас текст 4 уходит добавившему.
- п. 9 «пришёл сам по ссылке — «пришёл сам»»: текст пока старый.
- п. 9 «добавил незарегистрированный — «не смог»» и «добавил бот — «не смог»»: тоже старый текст «я не знаю».
- п. 10 «вступивший без `first_name` — не по схеме»: сейчас код подставляет «без имени», апдейт не пропускается.

Зелёные из новых без Green-правки: п. 13 (тест «разблокировал бота и сменил ник — один `syncNick`») и строка «добавил заблокировавший бота — «не смог»». Код автора это уже делает. Тест «бан не прошёл (пришёл сам)» тоже зелёный: организаторам текст 4 уже уходит.

**Что сделано:**
- **Guard, п. 1–6:** лишнее удалено (таблица ниже).
- **Guard, п. 7:** смысл каждого текста проверяет один тест:
  - текст 2 (добавившему);
  - текст 3 «пришёл сам»;
  - текст 3 «не смог» (в тесте 403);
  - текст 4.
  Остальные тесты проверяют адресата и маркер.
- **Guard, п. 8:** новый тест «бан не прошёл» в двух вариантах (добавил зарегистрированный; пришёл сам). Организаторам по сообщению (`/не удалось/`, `/прав/`, имя, `/start`), добавившему ничего.
- **Guard, п. 9:** отдельный тест «пришёл сам» (`/пришёл сам/`, нет `/не смог/`). Остальные организаторские случаи: добавил незарегистрированный, бот, заблокировавший бота, 403, чтение добавившего упало — маркер `/не смог/`.
- **Guard, п. 10:** новая строка «мимо правила» — вступивший без `first_name` не по схеме: `admits` возвращает `true`, чтений и вызовов Bot API нет.
- **telegram-guests, п. 11:** тест имени теперь проверяет вход `registerGuest` через `dispatch.mock.calls` (`toStrictEqual`): `name: '   '` как есть; без `first_name` ключа `name` нет. «Пригодное имя» удалено.
- **telegram-guests, п. 12:** `test.each` «после блокировки» удалён, у «незнакомого» один случай (`kicked`), из двух «повтор без вызова» оставлен «повторное обращение».
- **telegram-guests, п. 13:** новый тест. `privateBotStatus` принимает третий параметр `username`.
- **`streams-group.e2e`, п. 14–15:** в тесте входа по ссылке убраны порядок бан/разбан, разбан и тексты; остались бан, одно сообщение организатору, «вошёл без основания» не приходило. Комментарий у `askarRequests` исправлен.
- **Хелпер `private-bot-status.ts`:** JSDoc исправлен (счётчик `update_id`).
- **`update-keys.test.ts`:** два теста `isPrivate` для `my_chat_member` сведены в один.

**Удалено:**

| Что удалено | Что защищал → где покрыто / почему не нужно |
|---|---|
| guard: «уход из группы студентов» | дубль перехода «вышел»; «не вступление» держит `test.each` переходов |
| guard: «текст в группе», «личный текст», «нажатие» | один класс «не заявка и не вступление» → строка «бота добавили в группу студентов» |
| guard: «заявка в группу сообщества», «вступление в группу сообщества» | тот же класс, что «чужая группа» → остались строки «чужая группа» (заявка, вступление), соседний id и обратный знак |
| guard: переходы «вышел», «исключён» | граница `isIn`, та же, что «ограничен вне группы» |
| guard: «стал администратором, создателем»; «до вступления: покинул, ограничен вне группы» | `isIn` — остались «стал участником», «ограничен в группе», «был исключён» |
| guard: порядок бан → разбан, число разбанов, строка «разбан отклонён» | поведение пакета `TelegramCommunity.exclude`; остались «бан был» и «разбан не пуст» в одном тесте |
| guard: строка «организатору сообщение не дошло» (один организатор) в `test.each` «некому сообщить» | та же ветка, что «организаторов нет»; продолжение списка держит отдельный тест «остальные всё равно получают» |
| guests: «пригодное имя» | дубль теста «текст в личном чате» (имя «Тест») |
| guests: `test.each` «после блокировки» (сообщение, нажатие) | возврат в `open` по `my_chat_member` `member`; по обращению — первое обращение и повторное |
| guests: «незнакомый (open)» | тот же класс, что «незнакомый (blocked)» |
| guests: «повтор блокировки» | дубль «повторного обращения» (правило «без изменений — без вызова») |

Заметка: поведение «человек, заблокировавший бота, пишет сообщением → снова `open`» теперь отдельным тестом не закреплено. Реализация оставлена как есть, решение за вашим выбором.

## Отчёт dmg-api-author (правки по ревью)

Статус: эскалация. Код и документы по пп. 1–11 сделаны, но гейт и `bun run check` красные из-за одного теста.

## Эскалация для dmg-test-designer
`runners/u7-bot/src/ui/student-group-guard.test.ts:76` не передаёт `channel` в `StudentGroupGuardSpec`.
- `tsc` падает: `TS2741 Property 'channel' is missing`.
- Нужна одна правка: в `guard()` добавить `channel: 'dmg-ui-dialog'` (или константу, как в других тестах).
- Это единственный красный шаг, по `agent-gate` и по `check`. Остальные шаги дошли до `tslint`, который их остановил: `biome` без ошибок, `bun test` целиком 7306 pass / 0 fail, `docs:gen` без изменений.
- Заглушка `channel` в самом сторже сняла бы красный, но я её не делал: п. 4 требует обязательный `channel`.

## Что поменял
Код, `runners/u7-bot/src/ui`:
1. Бан не прошёл: текст 4 всегда идёт организаторам, добавившему ничего. Логика в `student-group-guard.ts`: `removed && peer !== undefined` даёт сообщение добавившему только при удачном удалении.
2. Организаторам при удачном удалении теперь два текста. Если `from.id === user.id`, уходит `removedSelfJoined` («Он пришёл сам по ссылке…»). Во всех остальных случаях уходит `removedAdderUnreachable`. `removedUnknownAdder` удалён из `student-group-notices.ts`.
3. `first_name` в схеме сторожа обязателен, `NO_NAME` удалён. `GroupNewcomer.firstName` теперь обязательное поле.
4. `channel` добавлен в `StudentGroupGuardSpec`. Импорт `OpenSchoolBotUiAppDef` из сторожа убран. Сборка в `open-school-bot.ts` передаёт `channel`.
5. Внешний `catch` пишет «сбой сторожа группы студентов».
6. JSDoc `StudentGroupGuard` и `TelegramGuests` сокращены до 4–5 строк.
7. В `open-school-communities.ts` поправлен JSDoc: сигнал группы студентов идёт исполнителю, любой другой даёт тишину. JSDoc `communityOf` в `open-school-bot.ts` тоже поправлен.
8. `SchoolOrganizers`: в ref `SystemCaller` теперь `module: OpenSchoolUiSetDef.name` (`openSchoolUi`). Так по D-UI-23 делают `recipient-list.ts` и `ui-notifier.ts` в `dmg-ui`: `module` в ref берётся из `set.name`.

Документы:
9. В `docs/architecture/frontend.md:24` и `docs/architecture/ui-module.md:24` ссылка на `open-school-bot.community.ts` заменена на `open-school-student-group.community.ts`.
10. В `frontend.md` § 3 добавлена фраза: оболочка зовёт `stream.listSchoolOrganizers` от системы (`SchoolOrganizers`), ребра в графе нет.
11. `roadmap/debt/product.md`: в D-DEBT-20 «Триггер» заменён на «Погашает: my-profile (Ф7, окно миграции данных)». D-DEBT-22 проверен, формулировка «организатор узнаёт по тексту» верна после п. 1.

## Проверки
- `bun run scripts/agent-gate.ts`: красный, `tsc` падает только на тесте выше.
- `bun run check`: красный по той же причине.
- `bun test runners/u7-bot/src/ui/student-group-guard.test.ts`: 35 pass.
- `bun test` целиком: 7306 pass, 0 fail.
- `docs:gen`: расхождений нет.
