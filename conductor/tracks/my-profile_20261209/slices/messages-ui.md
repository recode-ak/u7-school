# Бриф среза: messages/messages-ui

Фаза 10 трека `my-profile_20261209` («Сообщения через бота — UI»), режим «По образцу Ф8». Образцы — `slices/profile-card.md` (Ф8), `slices/achievements.md` (Ф9); домен — `slices/messages.md` (Ф4). Ссылки `файл:строка` — на HEAD `cf81c537a`. Граф до среза (`.dmg/graph.json`): 677 узлов, 1181 рёбер. UI-узлов у `sendMessage`/`getMessage` нет, у обоих нет `visible`.

Уровни тестов: у каждого поведения один уровень-владелец (`dmg-core` testing.md § 3, § 5.1; `dmg-ui` `story-screen-notification-run.md` § 9). Урок Ф9 (из-за него удалено 34 теста): тексты строк и кнопок держат снимки примеров (`open-school-bot.preview.test.ts`). Тестами вида задаём только то, чего снимок не различает: ряды, кнопки-ссылки (`kit.link`), варианты без примера, отключённость действия. Граничные случаи — классами входа, не значениями. Не тестируем:
- приём и отказ `picklist`, схему входа, пределы поля (длина текста — `INPUT_VALIDATION` схемы домена), `error.kind`, свойства Def (`visible`, `callers`, `type`);
- состав модуля, набора и приложения (DOC-11 и `arch:check`); `scripts/ui-app-test-scanner.test.ts` запрещает читать Def как данные;
- поведение фреймворка: мастер формы, экранирование разметки, показ причины отключённого действия;
- payload и тексты чужого уровня: домен (отказы `IS_SELF`, `REPLY_TARGET_INVALID` — тесты `messages`), `PersonLabel`, `ContactLinks`.

В коде и тестах нет ссылок «Р-N», «Q-N», «бриф» (CODE-04). `D-NN` — в первом предложении JSDoc. Типы — в `*.types.ts`. ООП: класс с зоной ответственности, свободная функция — только с обоснованием. Вне слоёв домен виден только через `contract.ts` (ARC-04). Листания нет — `PageWindow` не нужен. `dmg-core` и `dmg-ui` не правятся. После правки Def — `bun run graph && bunx dmg-core docs gen`.

## Расхождения spec и плана с кодом

1. **«Написать через бота» в «общем фрагменте связи» (ФР-12, ФР-13, задача плана).** `ContactLinks` строит только кнопки-ссылки (`kit.link`, адрес `t.me`: `frontend/profile/chat/src/shared/contact-links.ts:60-65`). Вход в бота — действие экрана с переходом `to`, это не ссылка. Кирпичом оно быть не может, и Ф8 уже решил, что оно «не часть кирпича» (`profile-card.md`, Р-10). Поэтому `ContactLinks` и `public.ts` в Ф10 не меняются. Нужно ли действие на экранах Ф11 — Q-1.
2. **«Форма ответа» и подпись «↩️ Ответить».** У уведомления кнопки-ссылки (`links`) подписываются `label` целевого экрана (`node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation-replies.ts:111-114`), а подпись действия уведомления задаётся отдельно. Действие уведомления (`actions`) вызывает UC одним нажатием без полей, поэтому формы у него быть не может. Отсюда форма ответа — отдельный экран с `label` «↩️ Ответить» (Р-2). «👤 Профиль» подходит как есть: `label` у `ProfileScreenDef` — «👤 Профиль».
3. **«Только через `MdText`» (аудит Ф4, `summary.md`, «Для хвостов»).** `MdText` в коде фронта запрещён (`docs/architecture/frontend.md:39`, `UiCodeScanner` в `arch:check`). Текст уведомления — обычная строка без разметки (`NotificationPresenter.text(): string`), экранирует пакет мессенджера (`channel-package-view.md:23`). Условие аудита выполняется так: имя и текст кладутся в строку как есть, без своей разметки, плюс пример `markdown` со спецсимволами и в имени, и в тексте. Дальше идёт общий механизм канала.
4. **Источник достижений для уведомления.** `messages.md` («Что нужно уведомлению Ф10») называет `getUserMentoring`. Карточка Ф8–Ф9 его не зовёт: ментор = `listStreams({ mentorId })` (`profile.scode.ts:93-96`, Ф8 Р-4). Уведомление берёт те же четыре чтения, что карточка, и тот же `ProfileAchievements`.
5. **`MESSAGE_TEXT_MAX_LENGTH` (`message.constants.ts:6`) не экспортируется из `contract.ts`.** Он нужен примеру `long` (как `REVIEW_TEXT_MAX_LENGTH` у peer-review). Это экспорт константы, вне границ домена он ничего не меняет (Границы).
6. **План Ф12** (e2e «сообщение через бота и ответ; адресат заблокировал…»). Одну проводочную e2e-проверку (отправка → уведомление с кнопками, `visible`, подключение) берёт Ф10, как Ф8 взял «свой профиль и имя» (`profile-card.md`, Р-15). Ф12 сокращает пункт на неё: остаются ответ по кнопке и блокировка бота. Правка плана — за orchestrator.

## Границы

**Создаётся:**
- Описание, `platform/ui/src/profile/write-message/`: `write-message.story.ts`, `profile-message.screen.ts`, `profile-reply.screen.ts`, `profile-message-received.notification.ts`.
- Описание, `platform/ui/src/profile/shared/message-data.ts`: фрагмент данных формы `{ person: PersonVo, communityUrl }`, `exits.sent` в общем виде.
- Код, `frontend/profile/logic/src/`:
  - `write-message/profile-message.scode.ts`, `profile-reply.scode.ts`, `profile-message-received.ncode.ts`, тесты рядом;
  - `message-recipient.ts` (+ `.types.ts`);
  - `direct-channel-gate.ts` (+ `.types.ts`);
  - `profile-person.ts` — вынос `ProfileScreenCode.personOf` (`profile.scode.ts:128`).
- Канал, `frontend/profile/chat/src/`:
  - `write-message/profile-message.view.ts`, `profile-reply.view.ts`, `profile-message-received.view.ts`;
  - `shared/direct-channel-hint.ts`, `shared/message-recipient-text.ts`, `shared/achievement-words.ts` (вынос `ACHIEVEMENT_WORDS` из `profile.view.ts:12`);
  - тест `message-recipient-text.test.ts`.
- Генератор (команды — Р-12).

**Правится:**
- `platform/ui/src/profile/shared/person-data.ts`: необязательное `directChannel` в `PersonVo`.
- `platform/ui/src/profile/view-profile/profile.screen.ts`: действие `message`, примеры `otherBlocked`, `otherBlockedNoNick`.
- `platform/ui/src/profile/view-profile/view-profile.story.ts:42`: `leads` + `WriteMessageStoryDef`; `description`.
- `platform/ui/src/profile/profile.ui-module.ts`: экраны, сторис, уведомление (генератор).
- `platform/ui/src/index.ts`: экспорты (генератор).
- `frontend/profile/logic/src/view-profile/profile.scode.ts`: действие `message` и его `availability`, `ProfilePerson`.
- `frontend/profile/logic/src/profile-codes.ts`: 3 загрузчика.
- `frontend/profile/chat/src/view-profile/profile.view.ts`: строка о недоступности, `AchievementWords`.
- `frontend/profile/chat/src/profile-chat.views.ts`: 3 вида.
- `runners/u7-bot/src/ui/open-school-bot.ui-app.ts`: `WriteMessageStoryDef` в `stories`, уведомление в `notifications`.
- Домен — только `visible: true` у `send-message.uc.ts` и `get-message.uc.ts` и экспорт `MESSAGE_TEXT_MAX_LENGTH` в `platform/domain/src/messages/contract.ts`.
- Тесты затронутых файлов (раздел «Судьба существующих тестов»), `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap`, `runners/u7-bot/tests/e2e/profile.e2e.test.ts`.
- Тестовая обвязка `profile-world.test-kit.ts`: ответы `getMessage` и `sendMessage`, признак `directChannel` у человека мира.

**Не трогать:**
- `backend/**`; остальной `platform/domain` (в том числе `user`, `messages` кроме перечисленного); `frontend/{streams,mentoring,courses,learning,peer-review,school,questionnaire,home,app}`;
- `ContactLinks` и `public.ts`; `node_modules/dmg-core|dmg-ui`; `data/`; `conductor/`;
- оболочку раннера вне `open-school-bot.ui-app.ts`: набор, реестры кода и представлений уже подключают модуль `profile` целиком.

## Решения брифа

**Р-1. Где живёт UI сообщений — в модуле `profile`** (сторис `writeMessage`), а не в новом UI-модуле `messages`.
- Основание по графу и правилам `dmg-ui`:
  - UI-37: новый модуль был бы «вспомогательным», в его сторис ведёт `leads` не корневой `viewProfile`. Модуль-источник один (`profile`), нужно два. Без записи в реестр долга кода (`ArchApp.debt`) `arch:check` красный. `profile` — раздел и этого не требует.
  - UI-30: код уведомления берёт `ProfileAchievements`, `ProfilePerson`, `ContactLinks`, `AchievementWords`. В чужой модуль их не вынести без переноса в `fe-app` (три класса и тест). Внутри `profile` — ноль переносов.
  - Прецедент: домен `wish` показывается в UI-модуле `courses`; UI-модуль — область человека, а не копия доменного модуля.
  - ФР-12: связь с человеком живёт в UI-модуле `profile`. Дешевле: нет новых пакетов, `gen ui-module`, `bun install`, правок реестров оболочки.
- Цена: модуль растёт с 6 до 8 экранов, сторис 2 → 3, уведомление 0 → 1.
- Переиграть: вынос в модуль `messages` — перенос папки `write-message`, реестров и трёх классов в `fe-app`; естественный момент — второй источник (Q-1, вариант Б).
- Имена по правилу префикса (`process/naming.md`, «Фронт»): `ProfileMessageScreenDef` (`profileMessage`), `ProfileReplyScreenDef` (`profileReply`), `WriteMessageStoryDef` (`writeMessage`), `ProfileMessageReceivedNotificationDef` (`profileMessageReceived`).

**Р-2. Два экрана формы: «✉️ Написать через бота» и «↩️ Ответить».**
- `profileMessage`:
  - `label` «✉️ Написать через бота»; `params { toUserId }`; `reads [GetUserUcDef]`;
  - `data` — фрагмент `message-data.ts`: `{ person: PersonVo, communityUrl }`;
  - `actions.send` (`uc: SendMessageUcDef`, `fields: ['text']`, `primary: 'send'`), `exits.sent`, `catches: [MessageErrors.RECIPIENT_UNREACHABLE]` (UI-15: код есть в `failsWith` UC).
- `profileReply`: то же, плюс `params { toUserId, replyTo }`; `label` «↩️ Ответить» (из него строится подпись кнопки уведомления); `command` добавляет `replyTo`.
- Форма — один экран с текстом без кнопки «Отправить»: человек набирает сообщение сразу (`primary`), как в `reviewInput` (`platform/ui/src/peer-review/write-reviews/review-input.screen.ts:120`; вид убирает кнопку: `review-input.view.ts:30`). Адресат — в шапке текста.
- `exits.sent`: `label` «✅ Сообщение отправлено», `description` — реплика человеку («Если человек ответит, ответ придёт сюда — от бота.»). Исход `sent` сторис собирает оба выхода, `after` — по умолчанию `back` (в профиль с перечиткой; у ответа из уведомления пути нет — проверить на e2e и вручную).
- Текст в данных экрана не хранится (не читаем `getMessage` в форме ответа, цитаты нет): оригинал виден выше в беседе, чувствительный текст в данные экрана не идёт.
- Недопереданных отказов нет: `IS_SELF` и `REPLY_TARGET_INVALID` домена приходят штатным отказом канала с текстом `label` ошибки (D-UI-20). Своё действие экран не прячет: кнопки «Написать» у владельца нет (Р-5), прямой адрес на себя ловит домен.
- Гонка (признак изменился после открытия экрана): `RECIPIENT_UNREACHABLE` ловится, `caught` ведёт на тот же адрес. Экран перечитывается, видит `blocked` и показывает причину и подсказку (Р-6). Образец — `review-input.scode.ts:48` (`caught: ({ params }) => …at(params)`).

**Р-3. Решение «адресат достижим» — DTO, не `Ar` (DOM-18).**
- UI не создаёт `UserAr`: `directChannel` приходит полем `getUser` (`UserView = UserState`, `user.ar.ts:37`). Решает домен: `UserAr.isDirectChannelReachable()` (`user.ar.ts:146`), и сервер перепроверяет каждую отправку. UI только показывает.
- Класс `DirectChannelGate.of(person)` — единственное место правила в UI: `blocked` → отключено, нет поля или `open` → доступно. Публичный вопрос — `availability(): Availability`, причина — «{PersonLabel} остановил(а) бота — сообщение не дойдёт».
- Новых решений о субъекте (читателе) нет: «свой профиль» — сравнение `uuid` (`ProfileSubject = { uuid }`, Ф9 Р-11).
- Вариант Б (отвергнут): вывести `reachable` в `UserView` — правка чужого контракта (`user`), вне границ.
- Риск и мост — раздел «Риски».

**Р-4. `PersonVo.directChannel` — необязательное.**
- `v.picklist` по `NonNullable<UserView['directChannel']>` (как `NAME_SOURCES`: `person-data.ts:9`); `UserDirectChannel` из контракта `user` не экспортируется. `description` обязателен (UI-14). Нет поля — неизвестно (считается открытым).
- Наружу идут только `open`/`blocked`; `telegramId` и роли по-прежнему не идут.
- Класс `ProfilePerson.of(user: UserView): PersonVo` — вынос `profile.scode.ts:128` в отдельный класс (его теперь используют карточка, формы и уведомление). Ф11 берёт его же для пяти экранов.
- Тест приватности переезжает вместе с ним (Судьба тестов).

**Р-5. Действие карточки `message` — «✉️ Написать через бота».**
- В `ProfileScreenDef.actions` после `reviews`: `to: [ProfileMessageScreenDef]` (UI-03: переход допустим на `start` сторис из `leads`, поэтому в `viewProfile.leads` добавляется `WriteMessageStoryDef`). Код: `done: ({ data }) => ProfileMessageScreenDef.at({ toUserId: data.person.uuid })`.
- `availability.message`: владелец — `hidden` (писать себе нельзя, ФР-13); иначе — `DirectChannelGate.of(data.person).availability()`.
- Ряды (`ViewRows`, Ф9): `message` в существующие `join` не входит и ключа не получает — отдельной строкой после «📥 Отзывы». Ряд `me` — «Имя» и «Настройки», ряд `windows` — три окна. Кнопка-ссылка «✉️ Написать» (`ContactLinks`) идёт последним аргументом `kit.message` и стоит под ней. Подписи близки — по-прежнему проверка на ручной панели Ф12 (одна константа `CONTACT_TEXTS.write` при переименовании).

**Р-6. Недоступность (ФР-14) — причина и подсказка.**
- Причина — `Availability.disabled(текст)` (в Telegram показывается на нажатии отключённой кнопки «🚫 …»; текст ≤ 200 единиц).
- Подсказка видна без нажатия, в строке вида: `DirectChannelHint.of(person, contact).appendTo(text)` — при `blocked` добавляет строку «🚫 {PersonLabel} остановил(а) бота — сообщение через бота не дойдёт.», при наличии ника — «Напиши по нику (кнопка ниже).»; без ника подсказка группы и ссылка — уже у `ContactLinks.appendHint` и `links`, дубля не пишем.
- На карточке строка идёт после блока контактов и до подсказки без ника. На формах — после шапки, дальше `ContactLinks.appendHint` (без ника) и `contact.links(kit)` — так человек не упирается в тупик, когда «Назад» нет (ответ из уведомления).
- Фраза причины живёт дважды: в логике (`DirectChannelGate`) и в виде (`DirectChannelHint`). Общий источник невозможен — логика и канал не импортируют друг друга (UI-30, UI-31); описанию (`@u7-scl/ui`) слова чата не положены. Расхождение косметическое, снимок примера `blocked` его заметит.

**Р-7. Уведомление `profileMessageReceived`.**
- `event: MessageEvents.sent`, `recipients: { from: 'payload', fields: ['toUserId'] }`, `links: [ProfileReplyScreenDef, ProfileScreenDef]` — порядок кнопок «↩️ Ответить», «👤 Профиль» (UI-36: оба в своём модуле).
- `reads`: `GetMessageUcDef` (обязательное: текст в событии не лежит, D-63), `GetUsersByIdsUcDef` (имя), `GetUserStudyUcDef`, `ListStreamsUcDef`, `ListCoursesUcDef`, `ListModulesUcDef` — последние пять декоративны: отказ скрывает имя или достижение, уведомление уходит. Читаются параллельно.
- `data { person?: PersonVo, achievements: AchievementKind[], text }`:
  - `person` берётся из `ProfilePerson`; нет профиля — поля нет, строка «✉️ Пишет:…» (Р-8);
  - `text` — `MessageViewSchema.entries.text` из контракта (метка `F.sensitive`, пример у поля запрещён, D-119); примеры уведомления — `data`, а не `v.examples` поля;
  - `achievements` — `ProfileAchievements.of({ student: streams>0, mentor, courses, modules })`: тот же класс и те же флаги, что у карточки.
- `links(data, payload)`: «Ответить» — `ProfileReplyScreenDef.at({ toUserId: fromUserId, replyTo: messageId })`, «Профиль» — `ProfileScreenDef.at({ userId: fromUserId })`.
- Вызывающий для `read` — адресат (участник сообщения, политика `getMessage` пропустит; `getUserStudy` и прочие — открытое чтение).

**Р-8. Достижения отправителя — откуда и цена (решение с оценкой).**

| | Чтения | Цена на сообщение | Итог |
|---|---|---|---|
| **A (выбрано)** | как у карточки: `getUserStudy`, `listStreams`, `listCourses`, `listModules` параллельно | на проде `getUserStudy` ≈ 30–40 мс (104 записи, `students.json` ≈ 1,9 МБ), на 5 000 записей ≈ 0,5 с (C-DEBT-80, `summary.md:81-90`); остальные дешевле | фоновая доставка, не интерактив; цена окупается: полный текст ФР-13 |
| Б | без `getUserStudy` (студент не определяется) | ≈ 0 | теряется достижение «студент» — спек нарушен |
| В | счётчик в домене / кэш | — | правка чужого модуля и репозитория, вне границ |
- Триггер пересмотра тот же, что у C-DEBT-80 (`students.json` > ~3 000 записей): тогда общий кэш или индекс решит и карточку, и уведомление.
- Если достижений нет — скобок нет. Без имени — «✉️ Пишет:». Для временного имени — `PersonLabel` (с пометкой «имя ещё не указано» и ником).
- Строка (слова — снимки примеров): «✉️ {PersonLabel} ({достижения через · }) пишет:», пустая строка, текст; слова достижений — общий `AchievementWords` с карточкой.

**Р-9. Состав примеров** (D-80, UI-20, лимиты `ExampleLimits` проверяет сборка):
- `profileMessage`: `open`, `blocked` (с ником), `blockedNoNick`.
- `profileReply`: `open`, `blocked`.
- `profileMessageReceived`: `full`, `temporary` (имя по умолчанию, `USER_NAME_DEFAULT`), `noAchievements`, `noName`, `long` (текст ровно `MESSAGE_TEXT_MAX_LENGTH`), `markdown` (спецсимволы MarkdownV2 в имени и в тексте).
- `profile`: `otherBlocked`, `otherBlockedNoNick`.

**Р-10. Встраивание в кирпич связи — объём «ноль» для Ф11.**
- `ContactLinks` и `public.ts` не меняются (расхождение 1).
- Ф11 получает: `PersonVo.directChannel` (необязательное, пустое у экранов, которые его не заполняют), `ProfilePerson` (общая сборка человека) и `WriteMessageStoryDef` как цель `leads` из чужих сторис (UI-36: `ProfileMessageScreenDef` — `start`).
- Нужна ли кнопка «✉️ Написать через бота» на экранах Ф11 — Q-1.

**Р-11. Один e2e на проводку** (`profile.e2e.test.ts`, дописывается):
- один человек открывает чужую карточку → «✉️ Написать через бота» → вводит текст → «✅ Сообщение отправлено»; у адресата ровно одно уведомление с кнопками «↩️ Ответить» и «👤 Профиль».
- Проверяет `visible` двух UC, подключение сторис, кода, вида и уведомления на боевой сборке — этого `arch:check` и CH-01 не покажут. Ответ по кнопке и блокировку — Ф12.

**Р-12. Генератор** (команды — точные):
```
bun run gen story profile write-message profile-message --write
bun run gen screen profile write-message profile-reply --write
bun run gen notification profile write-message profile-message-received --write
```
- Затем руками: `profile-codes.ts` и `profile-chat.views.ts` (3 записи, если генератор не вставил), `open-school-bot.ui-app.ts`, заглушки `TODO`/`load` (иначе `arch:check` красный по UI-13), `leads` в `view-profile.story.ts`.
- `bun install` не нужен: пакеты и зависимости те же (проверить `git status` после генерации; `@u7-scl/domain` у `fe-profile` и `ui` уже есть, вход `@u7-scl/domain/messages/contract` по шаблону `./*/contract`).

## Шаги

1. **`dmg-test-designer` (Sonnet, high) — Red.**
   - Команды Р-12 (каркас с заглушками), затем тесты и тестовые данные по таблице «Сценарии тестов и владельцы».
   - Правки существующих тестов по «Судьбе существующих тестов».
   - Подтвердить красный прогон по каждому новому и изменённому файлу.
   - Не писать тестов вида «текст строки» (снимки) и тестов состава.
2. **`dmg-ui-author` (Sonnet) — Green.**
   - Def (экраны, сторис, уведомление, `PersonVo`, действие `message`, примеры), коды, `ProfilePerson`, `DirectChannelGate`, `MessageRecipient`, виды, `AchievementWords`, `DirectChannelHint`, `MessageRecipientText`.
   - `visible: true` у двух UC и экспорт константы, подключение в оболочке, `bun run check`, `bun run arch:check`, `bun run graph && bunx dmg-core docs gen`.
   - Числа узлов и рёбер до/после — в отчёт.
3. **`dmg-reviewer` (Opus, high).**
   - Сверка по рёбрам графа среза («Читаемость графа»), чеклист `story-screen-notification-run.md` § 7, ux § 9 (строки владельца и других одинаковы).
   - Приватность: нет `telegramId`; текст сообщения только в данных уведомления; чужой текст не попадает в данные экрана.
   - Решения о человеке (DOM-18, Р-3), UI-32, лишние тесты по таблице.

## Было → станет

### Описание (`platform/ui`)

| Было | Станет |
|---|---|
| `ProfileUiModuleDef`: 6 экранов, 2 сторис, `notifications: []` (`profile.ui-module.ts`) | + `ProfileMessageScreenDef`, `ProfileReplyScreenDef`, `WriteMessageStoryDef`, `ProfileMessageReceivedNotificationDef` |
| `PersonVo { uuid, name, nick?, nameSource? }` (`person-data.ts:27`) | + `directChannel?: 'open' \| 'blocked'` |
| `ProfileScreenDef.actions`: `rename … reviews` (`profile.screen.ts:167-181`); примеры `own … manyStreams` | + `message` (после `reviews`); + примеры `otherBlocked`, `otherBlockedNoNick`; данные карточки не меняются (человек уже `PersonVo`) |
| `ViewProfileStoryDef.leads: [EditProfileStoryDef]` (`view-profile.story.ts:42`) | + `WriteMessageStoryDef`; `description` — «написать через бота» |
| — | `WriteMessageStoryDef` (`writeMessage`): `callers ['user']`, `goal` «чтобы написать человеку через бота», `start profileMessage`, `screens [profileMessage, profileReply]`, `outcomes.sent { exits [оба sent], after back }` |
| — | `ProfileMessageScreenDef` / `ProfileReplyScreenDef`: Р-2, Р-9 |
| — | `ProfileMessageReceivedNotificationDef`: Р-7, Р-9 |
| `sendMessage`, `getMessage` без `visible` | `visible: true` (UI-11, UI-12) |
| `contract.ts` messages: нет константы длины | + экспорт `MESSAGE_TEXT_MAX_LENGTH` |

### Код модуля (`frontend/profile/logic`)

| Было | Станет |
|---|---|
| `ProfileScreenCode.personOf` — private static (`profile.scode.ts:128`) | `ProfilePerson.of(user)`; + поле `directChannel` при наличии; карточка зовёт класс |
| `ProfileScreenCode.availability`: `rename … reviews` (`:70-80`) | + `message`: владелец — `hidden`, иначе `DirectChannelGate`; `actions.message.done` → `ProfileMessageScreenDef.at({ toUserId })` |
| — | `DirectChannelGate` (`of(person)`, `availability()`); `MessageRecipient` (`load(read, toUserId, facts)` → `{ person, communityUrl }`, отказ `getUser` — как есть) |
| — | `ProfileMessageScreenCode`, `ProfileReplyScreenCode` (оба с `facts`): `load` через `MessageRecipient`, `availability.send` через gate, `actions.send` (`command`, `done` → `exits.sent`, `caught` → `at(params)`) |
| — | `ProfileMessageReceivedNotificationCode`: `load` (Р-7), `links` |
| `ProfileCodes.of(facts)`: 6 загрузчиков | + 2 экрана, + 1 уведомление |

### Канал (`frontend/profile/chat`)

| Было | Станет |
|---|---|
| `ACHIEVEMENT_WORDS` — const в `profile.view.ts:12` | класс `AchievementWords` (`shared/`), его зовут карточка и уведомление |
| `ProfileView`: нет строки о недоступности | + `DirectChannelHint.appendTo` (после контактов); ряды без изменений (`profile.view.ts:69-72`) |
| — | `ProfileMessageView`, `ProfileReplyView` (через `MessageRecipientText`): шапка «✉️ Сообщение для {имя}» / «↩️ Ответ для {имя}», просьба набрать текст, при `blocked` строка, подсказка и ссылки; без кнопки `send` |
| — | `ProfileMessageReceivedView` (`NotificationPresenter.for`), `profileChatViews` с 3 новыми видами |
| `public.ts` экспортирует `ContactLinks` | без изменений |

### Оболочка

| Было | Станет |
|---|---|
| `OpenSchoolBotUiAppDef`: сторис + `ViewProfileStoryDef`, `EditProfileStoryDef` (`open-school-bot.ui-app.ts:105-106`); уведомления до `:132` | + `WriteMessageStoryDef`; + `ProfileMessageReceivedNotificationDef` |
| `OpenSchoolBotCodes`, `OpenSchoolBotViews`, набор — модуль `profile` целиком | без изменений |

## Сохраняемое поведение

- Строки карточки, их порядок и тексты, «📥 Отзывы» и окна — как в Ф8–Ф9; ряды: `me` и `windows` те же.
- `ContactLinks`: «✉️ Написать» по нику (`t.me`), «👥 Группа сообщества» без ника, подсказка без ника — слово в слово.
- Цена карточки: те же шесть чтений, `getUserStudy` один раз, `getUserMentoring` не зовётся, `getMessage`/`sendMessage` не читаются.
- Домен `messages`: порядок отказов (себе → цель ответа → заблокирован), события и тексты ошибок не меняются; правило достижимости остаётся в `user`.
- У владельца кнопки «Написать через бота» нет; у чужого с неизвестным или `open` признаком она доступна (старые записи и гости считаются достижимыми).
- Человек не читает чужой `directChannel` иначе, чем через `getUser` (открытое чтение, как до среза).

## Внешние зависимости

- **Def чужих модулей (читаются, правок нет, кроме `visible` у `messages`):**
  - `messages`: `sendMessage`, `getMessage`, `MessageEvents.sent`, `MessageErrors`, `MessageViewSchema`.
  - `user`: `getUser`, `getUsersByIds`.
  - `stream`: `getUserStudy`, `listStreams`.
  - `course`: `listCourses`, `listModules`.
- **Inbound:** вызывающих извне нет; Ф11 может вести на `WriteMessageStoryDef` (Q-1).
- **Данные сборки:** `communityUrl` — `facts.communityGroup.url` (`open-school-bot-codes.ts:44`), как у карточки.
- **Платформа (`dmg-ui` 0.25.0, не править):** блокеров нет. Кандидат в долг пакета — штатный исход доставки уведомления (ФР-14 «Остаток»; в плане Ф12).

## Сценарии тестов и владельцы

| Поведение | Владелец | Файл | Сценарии (классы входа) |
|---|---|---|---|
| Сборка человека для экрана | `ProfilePerson` | `frontend/profile/logic/src/profile-person.test.ts` | запись со всеми полями → только `uuid, name, nick, nameSource, directChannel` (нет `telegramId` и ролей); запись без необязательных → без ключей. Переезд теста приватности (`profile.scode.test.ts:263`) |
| Достижим ли адресат | `DirectChannelGate` | `direct-channel-gate.test.ts` | один `test.each`: `blocked` → отключено с причиной, где есть имя; `open`; нет поля — доступно |
| Загрузка адресата формы | `MessageRecipient` | `message-recipient.test.ts` | `getUser` один раз по `toUserId`, данные `{ person, communityUrl }` (в `person` есть `directChannel` из записи); отказ `getUser` (`USER_NOT_FOUND`) → отказ как есть |
| Кнопка «Написать» карточки | `ProfileScreenCode` | `view-profile/profile.scode.test.ts` | владелец → скрыта; чужой `blocked` → отключена; переход `done` → `profileMessage` с `toUserId` человека карточки. Открыт и неизвестный — у `DirectChannelGate` |
| Форма «Написать» | `ProfileMessageScreenCode` | `write-message/profile-message.scode.test.ts` | отправка: вход UC — `{ toUserId, text }` без `replyTo`, итог — выход `sent`; гонка: `RECIPIENT_UNREACHABLE` от UC → переход на тот же адрес (не выход); `blocked` → `send` отключено (проводка к gate) |
| Форма «Ответить» | `ProfileReplyScreenCode` | `write-message/profile-reply.scode.test.ts` | отправка: вход UC — `{ toUserId, text, replyTo }`, итог — выход `sent`; гонка → тот же адрес с обоими параметрами; `blocked` → отключено |
| Уведомление: данные | `ProfileMessageReceivedNotificationCode` | `write-message/profile-message-received.ncode.test.ts` | все источники есть → `person`, `text` из `getMessage`, достижения в порядке набора; отказ любого декоративного чтения (имя, поток, курсы, модули) → уведомление готово без имени или достижения; отказ `getMessage` → отказ |
| Уведомление: чтения | то же | то же | `getMessage` по `messageId`; `getUsersByIds` по `fromUserId`; `getUserStudy` ровно один раз, остальные по `fromUserId` (без `limit`, `status: 'published'` у модулей) |
| Уведомление: ссылки | то же | то же | два адреса в порядке: ответ с `toUserId = fromUserId` и `replyTo = messageId`; профиль с `userId = fromUserId` |
| Ссылки форм при `blocked` | `MessageRecipientText` | `frontend/profile/chat/src/shared/message-recipient-text.test.ts` | один `test.each`: открыт → ссылок нет; `blocked` с ником → «✉️ Написать»; `blocked` без ника → «👥 Группа сообщества» с адресом из данных (снимок ссылок не различает) |
| Ряды карточки | `ProfileView` | `view-profile/profile.view.test.ts` | в существующий тест рядов добавляется `message`: ключа нет (одна строка) |
| Тексты | снимки `ExamplePreview` | `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` + `.snap` | + `[ProfileScreenDef, otherBlocked\|otherBlockedNoNick]`; + 3 примера `profileMessage`, 2 — `profileReply`, 6 — уведомления; обновлены снимки `other`, `otherNoNick`, `newcomer`, `manyStreams` (новая кнопка) |
| Проводка на боевой сборке | e2e | `runners/u7-bot/tests/e2e/profile.e2e.test.ts` | Р-11 |

**Не тестируем:**
- строки «Сообщение для …», «🚫 … остановил(а) бота», шапку уведомления и слова достижений (держат снимки);
- экранирование спецсимволов (пример `markdown` + канал);
- длину и пустой текст (схема домена); `IS_SELF`, `REPLY_TARGET_INVALID` (домен);
- `ContactLinks`, `PersonLabel`, `ProfileAchievements`, `AchievementWords` (слова — снимки карточки);
- набор действий формы, `visible`, состав модуля и сторис.

**Оценка (сигнал).**
- Новые декларации: `ProfilePerson` 1, `DirectChannelGate` 1, `MessageRecipient` 2, `ProfileMessage` 3, `ProfileReply` 3, `ncode` 3, `MessageRecipientText` 1, карточка +2 — ≈ 16 деклараций, ≈ 28 прогонов.
- Снимки: +13 новых, 4 обновлены.
- e2e +1.
- Удалено 1 тест (переехал). Рост без аналога в старом коде — новое поведение.

## Судьба существующих тестов

| Файл | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `frontend/profile/logic/src/view-profile/profile.scode.test.ts` (21) | оставить, правка | тест состава действий (`:88-101`): чужой — `['reviews']` → `['message','reviews']` (одна строка; он уже таблица видимости, не перечень модуля); тест приватности (`:263`) — переехал в `profile-person.test.ts`: защищал «`telegramId` и роли не идут на экран» → покрыто там, ключи теперь включают `directChannel`; + 2 теста Р-5 |
| `frontend/profile/chat/src/view-profile/profile.view.test.ts` | оставить, правка | тест рядов: + `message` без ряда; остальные — строки и связь, не меняются |
| `profile-world.test-kit.ts` | дополнить | `getMessage`, `sendMessage` (успех и отказ `RECIPIENT_UNREACHABLE`), `directChannel` у человека; `profile-test-set.test-kit.ts` без правок |
| `open-school-bot.preview.test.ts` + `.snap` | дополнить | прежние кейсы остаются; четыре снимка карточки обновляются (кнопка); + 13 кейсов |
| `runners/u7-bot/tests/e2e/profile.e2e.test.ts` (3) | дополнить | + один сценарий |
| `contact-links.test.ts`, `person-label.test.ts`, `profile-achievements.test.ts`, `study-outcome-text.test.ts`, окна и «Отзывы» | без изменений | кирпичи и окна не затронуты |
| `stale-buttons.e2e.test.ts`, `open-school-bot-home.test.ts` | без правок | меню не меняется |
| тесты состава модулей, UC, набора, приложения | не пишем | `grep -rn "ProfileUiModuleDef\|OpenSchoolUiSetDef.modules" --include=*.test.ts frontend runners platform scripts` — тестов состава нет; состав держат `docs/state` (DOC-11) и `arch:check`; единственный тест состава проекта без `docs.generated` не нужен |
| тесты `messages` в домене и бэкенде | не трогать | `visible` и экспорт константы поведение не меняют |

## Читаемость графа

1. **Входы.**
   - `profile` → действие `message` → `profileMessage` (старт `writeMessage`); `viewProfile` → `leads` → `writeMessage` (UI-24 подтверждён переходом).
   - `profileMessage`/`profileReply` → `send` → `invokes` `sendMessage`; `catches` `MESSAGE_RECIPIENT_UNREACHABLE` (UI-15).
   - `messages.message.sent` → `notifiedBy` → `profileMessageReceived` → `links` → `profileReply`, `profile`; `reads`: `getMessage`, `getUsersByIds`, `getUserStudy`, `listStreams`, `listCourses`, `listModules`.
2. **Достижимость (UI-07).** `profileMessage` — по переходу карточки; `profileReply` — по ссылке уведомления. Внешних `entries` нет. UI-36 в чужой модуль не нарушается (оба в `profile`).
3. **Чего граф не покажет** — способ узнать:
   - что «Написать» скрыто у владельца и отключено при `blocked` — `description` действия, тесты карточки и `DirectChannelGate`;
   - что адресата проверяет домен, а UI показывает — `description` экранов;
   - какие чтения уведомления декоративны — `description` уведомления, `ncode`-тест;
   - что текст не в данных экрана — `description` экранов;
   - порядок кнопок уведомления — тест ссылок;
   - рядов нет, расположение кнопок — `profile.view.test.ts`.
4. **Числа.** До: 677 узлов, 1181 рёбер. Ожидание: +7 узлов (2 экрана, сторис, уведомление, 3 действия: `message`, 2×`send`) ≈ 684; рёбра +≈ 25 (`includes` 4, `reads` 8, `invokes` 2, `catches` 2, `leadsTo` 1, `leads` 1, `notifiedBy` 1, `links` 2, `recipients` 1, прочее). Автор приносит числа после `bun run graph` и объясняет расхождение.
5. **UI-37.** `profile` остаётся «разделом»; новых модулей нет.

## Открытые вопросы

**Q-1. Нужна ли кнопка «✉️ Написать через бота» на экранах Ф11** (заявка в поток, заявка в группу, история и «Студенты» потока, карточка потока)? ФР-12 «рядом с ником — «✉️ Написать через бота»» понимает это шире, чем план Ф11 (там только «👤 Профиль» и ник ментора через `ContactLinks`).
- **A (рекомендация):** только профиль и уведомление; чужие экраны ведут «👤 Профиль», оттуда «✉️ Написать через бота». Основание: набор действий экрана — «ведёт к ответу» (`story-screen-notification.md` § 3), кнопка не множится по экранам; Ф11 не растёт; `ProfilePerson` и `directChannel` уже готовы.
- Б: в Ф11 добавить действие в пять экранов. Цена: в данные каждого — `person.directChannel`, свой `availability` и тесты по классам на каждом, правка пяти экранов; плюс — второй источник у UI-модуля сообщений, если его когда-то вынесут из `profile`.
- Пока не решено, Ф10 не зависит от ответа: код и данные готовы под Б.

Остальное — тактика, решено выше (Р-1…Р-12).

## Правила (ID `rules.md`)

- `dmg-ui`: UI-01, UI-02, UI-03, UI-04, UI-05, UI-07, UI-08, UI-09, UI-11, UI-12, UI-13, UI-14, UI-15, UI-16, UI-18, UI-19, UI-20, UI-23, UI-24, UI-25, UI-26 (текст сообщения — поле с `F.sensitive` без `v.examples`), UI-28…UI-34 (слои; UI-30 — код профиля не берёт чужой код; UI-32 — `public.ts` не меняется), UI-35, UI-36, UI-37 (модуль-раздел), UI-42 (нет действий уведомления), CH-01, NM-01 (`scripts/ui-file-names.test.ts`).
- `dmg-core` и проект: ARC-04, ARC-09, ARC-12, ARC-14, ARC-15, CODE-01, CODE-02, CODE-04, TST-01, TST-04, TST-05, TST-06, TST-08, TST-09, DOC-11, DOM-18 (решение о человеке — Р-3).
- Решения: D-OS-7, D-OS-8, D-OS-10, D-OS-14, D-UI-20, D-UI-120, D-UI-142, D-UI-147, D-80 (примеры), D-63 (событие без текста), D-117 и D-119 (метка и пример чувствительного поля), D-124.

## Документы

Срез `dmg-core` и `dmg-ui` не правит; `bun run docs:impact` не нужен.
- `docs/state` — `bun run graph && bunx dmg-core docs gen`: страницы двух экранов, сторис, уведомления; правка страниц `sendMessage`, `getMessage`, карточки и модуля `profile`.
- `docs/architecture/frontend.md` и `ui-module.md`: не затронуты — в `fe-app` нового класса нет.
- Ф12 (`documentarian`): `platform/ui/docs/profile.md` + строка в `index.md`, `docs/ux.md` § 9, `docs/product/product.md`; кандидаты в долг:
  - правило достижимости продублировано в UI (`DirectChannelGate` и `UserAr.isDirectChannelReachable`);
  - исход доставки уведомления — запись `dmg-ui`;
  - сводный проход аудита по текстам сообщений в снимке беседы (Риски).
- Вход для orchestrator: правка плана Ф12 по расхождению 6.

## Критерии приёмки

Поведение проверяется на одном уровне; сборка и e2e — только проводка. Греп «пусто» — с `--exclude=*.test*`, где иное не сказано.
1. **Критерий 5б, отправка.** `profile-message.scode.test.ts` и `profile-reply.scode.test.ts`: вход UC, выход `sent`; сообщение доходит адресату — e2e (Р-11); снимки уведомления содержат «↩️ Ответить» и «👤 Профиль» только через `links` (подписи берутся из `label` экранов — тест ссылок `ncode`).
2. **Критерий 5б, ответ.** `ProfileReplyScreenCode` передаёт `replyTo`; уведомление строит ссылку ответа с `toUserId = fromUserId`; цепочка «ответ → новое уведомление с кнопками» — домен и тот же код (e2e ответа — Ф12).
3. **Критерий 5б, `blocked`.** `DirectChannelGate` и `profile.scode.test.ts`: кнопка отключена, причина — по ФР-14; снимки `otherBlocked`, `otherBlockedNoNick` с подсказкой; `message-recipient-text.test.ts`: ссылки; гонка — тесты форм: `caught` → тот же адрес.
4. **Приватность.** `grep -rn "telegramId" frontend/profile platform/ui/src/profile --exclude=*.test* --exclude=*test-kit*` пусто; текст сообщения только в `data` уведомления: `grep -rn "text" platform/ui/src/profile/write-message/profile-message.screen.ts platform/ui/src/profile/write-message/profile-reply.screen.ts` — только поле действия `send`, не `data`.
5. **Цена карточки.** Тест «цена чтений» Ф8 зелёный без правок; `getMessage` в `profile.screen.ts` и `profile.scode.ts` — нет.
6. **Разметка.** `grep -rn "MdText" frontend/profile` пусто; в примере `markdown` — спецсимволы в имени и в тексте.
7. **Решения о человеке.** `grep -rn "UserAr\b" frontend/profile` пусто; решение «достижим» — только `DirectChannelGate`.
8. **Границы.** `git diff --stat` без `backend/`, `data/`, прочих `frontend/*` модулей, `ContactLinks`, `public.ts`; `platform/domain` — только `visible` у двух UC и экспорт константы.
9. **Код и тесты чисты.** `grep -rnE "Р-[0-9]+|Q-[0-9]+|брифа" frontend/profile platform/ui/src/profile` пусто (включая тесты); `grep -rn "'Без имени'" platform/ui/src/profile frontend/profile --exclude=*.test*` пусто.
10. **Граф и состав.** `bun run arch:check` зелёный (UI-07, UI-11, UI-15, UI-24, UI-25, UI-26, UI-32, UI-37); `bun run graph` — числа до/после в отчёт; `bunx dmg-core docs gen` — `docs/state` без расхождений; `scripts/ui-file-names.test.ts` зелёный.
11. **`bun run check` зелёный;** число тестов — сигнал (оценка выше; удалён 1 переехавший).

## Риски

- **Дубль правила достижимости** (Р-3, Р-6): при новом состоянии признака (`muted` и т. п.) править `UserAr` и `DirectChannelGate`. Мост: домен всё равно откажет `RECIPIENT_UNREACHABLE`, форма перечитается. Долг: вывести `reachable` в `UserView` (чужой контракт) — запись в Ф12.
- **Текст сообщения в черновике и снимке беседы отправителя.** `F.sensitive` в форме — обычное поле (`frontend-tasks-form.md` § 11): текст подставляется в итог мастера и лежит в снимке беседы (`data/`), пока форма не отправлена. Допустимо: текст читает его автор, оба — участники; `F.secret` отвергнут (человек не увидит итог). Для сводного прохода аудита Ф12.
- **Подпись «✉️ Написать через бота» рядом с «✉️ Написать»** (Ф8) — проверка на ручной панели; переименование — одна константа.
- **UI-26 и пример текста в уведомлении.** Пример уведомления — `data`, а не `v.examples` поля; если `arch:check` всё же красный — сообщить, не снимать метку молча.
- **`after: 'back'` у ответа из уведомления** (пути «Назад» нет): проверить на e2e и вручную; запасной путь — адрес `ProfileScreenDef.at({})`.
- **Цена достижений** (Р-8): шесть чтений на сообщение, C-DEBT-80.
- **Недостижимые адресаты с неизвестным признаком** (ФР-14 «Остаток»): отправитель увидит «отправлено» — долг `dmg-ui`, Ф12.
- **Параллельный трек `test-audit-u7`** (`frontend/`, `runners/u7-bot/src/ui`): перед Green — `git log main`, `herald inbox`; `docs/state` при конфликте перегенерировать (main сейчас не впереди).

## Решения orchestrator по брифу

- Р-1…Р-12 приняты без правок: UI сообщений — сторис `writeMessage` в модуле `profile`; «только через `MdText`» аудита Ф4 выполняется строкой без своей разметки и примером `markdown` (расхождение 3).
- Расхождение 6: e2e «отправка → уведомление» — в Ф10; пункт e2e Ф12 в `plan.md` сокращён.
- Q-1 (кнопка на экранах Ф11) — herald `q_js2t2iiu5k`, ответ Нурболата: **А** (только профиль) с уточнениями, которые меняют Р-2, Р-5, Р-6, Р-7, Р-9 и границы:
    - «Написать» и есть сообщение через бота: подпись действия карточки и `label` экрана `profileMessage` — «✉️ Написать» (без «через бота»);
    - в Telegram ведёт ник-ссылка в тексте («💬 Ник: @ник», уже есть); кнопка-ссылка `t.me` «✉️ Написать» уходит: `ContactLinks.links` при нике — пусто, без ника — по-прежнему «👥 Группа сообщества». `ContactLinks` правится (строка `write` уходит), `contact-links.test.ts` и снимки карточки — по новому поведению; `public.ts` — без правки экспорта;
    - подсказка при `blocked` с ником — в личку по нику (нажать на ник), без упоминания «кнопки ниже»;
    - уведомление: «↩️ Ответить» и «👤 Профиль»; если у отправителя есть ник — ненавязчивая строка с ником-ссылкой, предлагающая перейти в личку (через `ContactLinks`, адрес — только из ника допустимого вида); без ника — строки нет. Примеры уведомления: с ником и без; в тесте вида — ссылка ника есть/нет только если снимок её не различает (адрес ссылки снимок показывает — тогда тест не нужен);
    - Ф11: кнопки «Написать» на экранах входа нет — только «👤 Профиль».

## Отчёты
### Red — dmg-test-designer

Статус: готово. Каркас сделан, тесты и данные написаны, красный прогон подтверждён по каждому файлу. Прод-код не писал (только заглушки генератора), `conductor/` не трогал, ничего не коммитил. Изменения брифа по Q-1 (подпись «✉️ Написать», `ContactLinks.links` при нике пусто) учтены.

**Каркас (3 команды Р-12, `bun install` не нужен)**
- Сгенерированы заглушки:
  - `platform/ui/src/profile/write-message/{write-message.story,profile-message.screen,profile-reply.screen,profile-message-received.notification}.ts`;
  - `frontend/profile/logic/src/write-message/{profile-message.scode,profile-reply.scode,profile-message-received.ncode}.ts`;
  - `frontend/profile/chat/src/write-message/*.view.ts` (3 файла).
- Генератор сам подключил экраны и уведомление в `profile.ui-module.ts`, `platform/ui/src/index.ts`, `profile-codes.ts`, `profile-chat.views.ts`.
- Руками автору остаётся: заполнить Def и коды вместо заглушек, `event` у уведомления, `leads` в `view-profile.story.ts`, `open-school-bot.ui-app.ts`.

**Файлы и сценарии (Green-тесты нового кода пока красные)**

| Файл | Тестов | Что проверяет |
|---|---|---|
| `frontend/profile/logic/src/profile-person.test.ts` | 2 | приватность: только `uuid, name, nick, nameSource, directChannel`; запись без необязательных — без ключей (`toStrictEqual`) |
| `…/direct-channel-gate.test.ts` | 3 (`test.each` + 1) | `open` и «признака нет» → доступно; `blocked` → отключено, причина с именем |
| `…/message-recipient.test.ts` | 2 | `getUser` один раз по `toUserId`, данные `{person, communityUrl}` с `directChannel`; `USER_NOT_FOUND` → отказ как есть |
| `…/write-message/profile-message.scode.test.ts` | 4 | вход UC `{toUserId, text}` без `replyTo` (`toStrictEqual`) + выход `sent`; гонка → `stayed` rev 2, `getUser` дважды, после перечитывания `blocked` и `send` отключён; доступность `open` и `blocked` (`test.each`) |
| `…/profile-reply.scode.test.ts` | 4 | вход UC с `replyTo`; гонка → `stayed`, повторная отправка снова несёт `replyTo`; доступность (`test.each`) |
| `…/profile-message-received.ncode.test.ts` | 10 | все источники → `person`, `text`, достижения по порядку; отказ имени, учёбы и потоков (`test.each`); отказ курсов и модулей (автор только по другому источнику); отказ `getMessage` → отказ; чтения (по одному разу, `status: 'published'`, без `limit`, всего 6); ссылки: ответ (`toUserId=from`, `replyTo=messageId`), затем профиль |
| `frontend/profile/chat/src/shared/message-recipient-text.test.ts` | 4 (`test.each`) | открыт (с ником и без) → ссылок нет; `blocked` с ником → нет (по Q-1); `blocked` без ника → «👥 Группа сообщества» с адресом из данных |
| `frontend/profile/logic/src/view-profile/profile.scode.test.ts` | 21 (было 21) | изменён тест состава действий чужого → `['message','reviews']`; тест приватности удалён; добавлено 3 теста: у владельца кнопки нет, у чужого `blocked` → отключена, переход на `profileMessage {toUserId}` |
| `frontend/profile/chat/src/view-profile/profile.view.test.ts` | 8 | `message` без ряда; тест «ник» переписан по Q-1 → `links` не заданы |
| `frontend/profile/chat/src/shared/contact-links.test.ts` | без изменения числа | кейс «с ником» → `links` пусто; остальное без правок |
| `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` | +15 кейсов | экраны: `profile otherBlocked`, `otherBlockedNoNick`; `profileMessage` open/blocked/blockedNoNick; `profileReply` open/blocked. Уведомление: `full`, `temporary`, `noAchievements`, `noName`, `noNick` (добавлен по Q-1), `long`, `markdown`. Снимков `.snap` не создавал |
| `runners/u7-bot/tests/e2e/profile.e2e.test.ts` | +1 | см. отступление 1 |
| `frontend/profile/logic/src/profile-world.test-kit.ts` | — | `MESSAGE_ID`, `messageViewOf()`, `withUnreachableSend()`, ответ `sendMessage` в `kit()` (успех или `RECIPIENT_UNREACHABLE`); `directChannel` — через уже существующий `withPerson({directChannel})` |

**Судьба тестов затронутого модуля (TST-08)**
- Приватность из `profile.scode.test.ts:263` → удалён, покрыто в `profile-person.test.ts` (ключи теперь с `directChannel`).
- Тест состава действий чужого — переписан (`['message','reviews']`).
- Тест кнопки «чужому с ником — «✉️ Написать»» (`profile.view.test.ts`) и кейс «кнопка одна — Написать» (`contact-links.test.ts`) — переписаны под Q-1 (ссылок нет).
- Остальное — оставлено. Сценарии, которые должны пережить перенос: все старые тесты карточки, окон, «Отзывы» (зелёные).
- Дубль вне границ: нет.

**Красный прогон**
- `logic`: 130 pass, 23 fail, 3 error (нет модулей `profile-person`, `direct-channel-gate`, `message-recipient`). Падают формы и `ncode` (заглушка Def: `Expected never but received "toUserId"`, TODO), в `profile.scode` — 3 теста (нет действия `message`).
- Вхолостую зелёные (станут осмысленными после Green): «у владельца кнопки нет», тест рядов `message`.
- `chat`: 26 pass, 3 fail (ник → `links` не пусто; `contact-links`; нет модуля `message-recipient-text`).
- `preview`: 466 pass, 14 fail, все 14 новых кейсов (нет примеров); 4 существующих снимка карточки пока зелёные — после Green и Q-1 обновит автор (`bun test -u`).
- e2e `profile.e2e`: 3 pass, 1 fail — уведомление до адресата не доходит (падает на `expect(labelsOfLast(marina))`).
- `tsc`: ошибки только «нет модуля» новых классов и заглушки Def. `biome check --write` по моим файлам чист.

**Ожидаемые сигнатуры для автора**
- `ProfilePerson.of(user: UserView): PersonVo` — `frontend/profile/logic/src/profile-person.ts`.
- `DirectChannelGate.of(person: PersonVo).availability(): Availability` — `direct-channel-gate.ts` (там же).
- `MessageRecipient.load(read, toUserId: string, facts: ProfileFacts): Promise<Result<{person: PersonVo, communityUrl: string}, DomainError>>` — статический метод, `message-recipient.ts`.
- `MessageRecipientText.of(data).links(kit: Pick<ViewKit,'link'>): MessageLink[]` — `frontend/profile/chat/src/shared/message-recipient-text.ts`. Brief API не называл — я выбрал по аналогии с `ContactLinks`. Для `blocked` с ником возвращает `[]`, без ника — `[{label:'👥 Группа сообщества', url: communityUrl}]`, для `open` — `[]`.
- Экраны: `ProfileMessageScreenDef` — `params {toUserId}`, `ProfileReplyScreenDef` — `params {toUserId, replyTo}`; действие `send` с полем `text`, исход `sent`; перехваченный отказ → `.at(params)`. Форма данных `{person: PersonVo, communityUrl}`.
- Карточка: действие `message` (`done` → `ProfileMessageScreenDef.at({toUserId: data.person.uuid})`).
- `PersonVo.directChannel?: 'open'|'blocked'`.
- `ProfileMessageReceivedNotificationCode.load({payload:{messageId, fromUserId, toUserId}, read})` → `ok({person?, achievements, text})`. `links(data, payload)` → `[Reply.at({toUserId: fromUserId, replyTo: messageId}), Profile.at({userId: fromUserId})]`.
- Примеры в Def с именами: `profile otherBlocked|otherBlockedNoNick`; `profileMessage open|blocked|blockedNoNick`; `profileReply open|blocked`; уведомление `full|temporary|noAchievements|noName|noNick|long|markdown`.
- Исход «гонки» — `{kind:'stayed', revision: 2}` (как у `review-input`). Если фреймворк даст иное, покажи мне, поправлю тест.

**Отступления от брифа и замечания**
1. **e2e (Р-11).** Из UI в Ф10 нет пути к чужой карточке (кнопки «Профиль» на экранах входа появятся в Ф11; есть только «👤 Профиль» своего меню). Сценарий: Алексей (mentor, tg 1004) отправляет Марине сообщение через `apiApp.dispatch(SendMessageUcDef)` → у Марины уведомление с «↩️ Ответить» и «👤 Профиль» → «👤 Профиль» (карточка Алексея) → «✉️ Написать» → текст → «✅ Сообщение отправлено» → у Алексея ровно одно уведомление с теми же кнопками. Так проверяются `visible`, подключение и оба направления. Нужно подтвердить, что у `🏠`-карточки Алексея кнопка называется ровно «✉️ Написать».
2. В кит не добавлял ответ `getMessage`: ни один тест кита его не читает (`ncode` идёт через `ReadStub`); `messageViewOf` экспортирован. Добавить сможет автор, если понадобится.
3. Пример `long` требует экспорта `MESSAGE_ID`-подобной константы из домена (`MESSAGE_TEXT_MAX_LENGTH`) — в тестах я её не использую, тест длины примера не писал.
4. Шапки комментариев тестов упоминают `DirectChannelGate`/`snapshots` без «Р-N», «Q-N», «бриф» (CODE-04 соблюдён).

Измененные/созданные файлы (все пути относительно `/home/nur/dev/kalki/u7-school-my-profile`): перечислены в таблице выше; плюс заглушки генератора в `platform/ui/src/profile/write-message/`, `frontend/profile/logic/src/write-message/`, `frontend/profile/chat/src/write-message/`, правки `profile.ui-module.ts`, `platform/ui/src/index.ts`, `profile-codes.ts`, `profile-chat.views.ts`. Правки `conductor/*` в `git status` — не мои (внёс orchestrator).

### Green — dmg-ui-author

Статус: готово. Все red-тесты зелёные, чужие тесты не правил. Ничего не коммитил, `conductor/` и `data/` не трогал.

**Проверки**
- `bun run scripts/agent-gate.ts`: зелёный.
- `bun run arch:check`: нарушений нет, оба прогона дают 0.
- `bun run check`: 7571 pass, 0 fail, 415 снимков, 600 файлов. Это включает e2e `profile.e2e.test.ts`: отправка, уведомление с кнопками «↩️ Ответить» и «👤 Профиль».
- Граф: до 677 узлов и 1181 рёбер, после 684 и 1202 (внешних ссылок 0). Узлы совпали с ожиданием брифа (+7), рёбер +21 вместо оценки ≈ +25.
- `bunx dmg-core docs gen`: `docs/state` пересобран (18 файлов), повторный прогон пишет 0, а `docs gen --check` внутри check зелёный.
- Греп по критериям брифа пуст: `telegramId`, `MdText`, `UserAr\b`, «Р-N/Q-N/брифа», `'Без имени'` вне тестов. Одно совпадение — подпись «Без имени» у примера `noName` в Def. Это `label` примера, а не литерал `'Без имени'` в коде фронта.

**Файлы**

Домен (только то, что разрешено):
- `platform/domain/src/messages/message/uc/{send-message,get-message}.uc.ts`: `visible: true`.
- `platform/domain/src/messages/contract.ts`: экспорт `MESSAGE_TEXT_MAX_LENGTH`.

Описание, `platform/ui/src/profile/`:
- `shared/person-data.ts`: необязательное `directChannel` (`open` | `blocked`).
- `shared/message-data.ts` (новый): `MessageFormData`, `MESSAGE_SENT_EXIT`, данные примеров.
- `write-message/profile-message.screen.ts` — `label` «✉️ Написать». Примеры: `open`, `blocked`, `blockedNoNick`.
- `write-message/profile-reply.screen.ts` — `label` «↩️ Ответить». Примеры: `open`, `blocked`.
- `write-message/write-message.story.ts`: исход `sent` собирает оба выхода.
- `write-message/profile-message-received.notification.ts`: событие `MessageEvents.sent`, 6 чтений, `links` — ответ и профиль. Примеры: `full`, `temporary`, `noAchievements`, `noName`, `noNick`, `long` (ровно `MESSAGE_TEXT_MAX_LENGTH`), `markdown`.
- `view-profile/profile.screen.ts`: действие `message` («✉️ Написать»), примеры `otherBlocked`, `otherBlockedNoNick`, правка `description`.
- `view-profile/view-profile.story.ts`: `leads` + `WriteMessageStoryDef`.
- Генератор подключил модуль и `index.ts` ещё на шаге Red.

Код, `frontend/profile/logic/src/`:
- `profile-person.ts` (`ProfilePerson.of`, вынос из карточки).
- `direct-channel-gate.ts`.
- `message-recipient.ts` и `message-recipient.types.ts`.
- `write-message/profile-message.scode.ts`, `profile-reply.scode.ts`, `profile-message-received.ncode.ts`.
- `view-profile/profile.scode.ts`: действие `message`. Владелец — `hidden`, иначе `DirectChannelGate`. `personOf` удалён.
- `profile-codes.ts`: обоим кодам форм передаются `facts`.

Канал, `frontend/profile/chat/src/`:
- `shared/achievement-words.ts`, `shared/direct-channel-hint.ts`, `shared/message-recipient-text.ts`.
- `shared/contact-links.ts`: строка `write` ушла, `links` при нике возвращает `[]`, без ника — группа сообщества. `communityUrl` стал необязательным параметром `of`, чтобы уведомлению не передавать пустую строку.
- `view-profile/profile.view.ts`: `AchievementWords`, `DirectChannelHint` после данных и до подсказки без ника.
- `write-message/profile-message.view.ts`, `profile-reply.view.ts`, `profile-message-received.view.ts`.
- `public.ts` не менял.

Оболочка:
- `runners/u7-bot/src/ui/open-school-bot.ui-app.ts`: `WriteMessageStoryDef` и `ProfileMessageReceivedNotificationDef`.
- Снимки обновлены `bun test -u` только по `open-school-bot.preview.test.ts`.
- `docs/state` и `.dmg/graph.json` перегенерированы.

Какие виды `gen` запускал: никаких. Каркас уже был от Red, я только заполнил заглушки руками.

**Снимки, просмотр глазами**
- Изменились четыре снимка карточки: `otherNoNick`, `newcomer`, `manyStreams`, `other`. Кнопка «✉️ Написать» теперь рядом с остальными, строки «✉️ Написать (t.me…)» нет. Это решение Нурболата по Q-1.
- Новые снимки: `otherBlocked`, `otherBlockedNoNick`, 3 примера `profileMessage`, 2 примера `profileReply`, 7 примеров уведомления.
- Отключённая кнопка выглядит как «[🚫 ✉️ Написать]». Подсказка при `blocked` с ником: «🚫 {имя} остановил(а) бота — сообщение через бота не дойдёт. / Напиши лично — нажми на ник.». Про «кнопку ниже» там ничего нет, регистр «ты».
- Шапка уведомления «✉️ {имя} (🎓 студент · …) пишет:», потом пустая строка и текст. Без достижений скобок нет, без имени — «✉️ Пишет:». Тексты из `markdown` и `long` идут как есть, без своей разметки.

**Решения, которых бриф не называл**
1. **Ник в уведомлении.** `NotificationPresenter.text()` возвращает только строку, поэтому настоящей ссылки в тексте не будет. Последней строкой идёт «💬 Ник: @ник», собранная через `ContactLinks.appendNick` и `PlainText`. Telegram сам сделает `@ник` ссылкой на личный чат. Адрес строится только из ника допустимого вида; без ника строки нет. Ссылку-адрес снимок не покажет, отдельного теста на это нет. Формулировка «💬 Ник:» нейтральная, а не «предлагающая перейти в личку»: хочешь иначе — одна константа `CONTACT_TEXTS.nick`.
2. **Формы при `blocked`.** Показан ник строкой (или подсказка группы сообщества без ника), кнопки `send` нет. Кнопку убирает `MessageRecipientText.withoutSend`.
3. **Подписи действий `send`.** У `profileMessage` — «✉️ Отправить», у `profileReply` — «↩️ Отправить ответ». В беседе их не видно: вид их убирает.
4. **`ContactLinks`.** Параметр `communityUrl` стал необязательным (причина в списке файлов выше).

**Отступления от брифа**
- Раздел «Отчёты» брифа содержит не отчёт Red по `messages-ui`, а текст про окна «Учёба», «Менторство», «Авторство» и «Отзывы». Видимо, вставлен чужой отчёт, и «ожидаемые сигнатуры» оттуда я не использовал. Ориентировался на сами red-тесты и на брифовые Р-1…Р-12. Orchestrator стоит проверить, что в `slices/messages-ui.md` лежит верный отчёт Red.
- Подпись «✉️ Написать» и скрытие кнопки-ссылки — по ответу Нурболата на Q-1 из «Решений orchestrator».

**Эскалации:** нет. Правок red-тестов и тестового мира нет.

**Сомнения для ревью**
- **Дубль причины.** Фраза «остановил(а) бота — сообщение не дойдёт» живёт и в `DirectChannelGate`, и в `DirectChannelHint`, это известный риск из Р-6. Снимки `otherBlocked` и `blocked` заметят расхождение.
- **Ссылка на ник в уведомлении** — по решению 1 выше.
- **Подсказка «нажми на ник»** на формах стоит над строкой ника, на карточке — под строкой ника. Если порядок в беседе покажется странным, его поправит ревью на ручной панели.

### Ревью — dmg-reviewer

Статус: готово. Блокеров (`error`) нет. Есть 11 замечаний `warn` и 9 `info`. Больше всего замечаний по TST-08: часть тестов вида и кода повторяет снимки или уровень-владелец, то есть урок Ф9 повторился. Вторая группа касается DOM-18 и критерия 7: признак `blocked` разбирается ещё в трёх местах канала. Код я не правил.

## Замечания

| # | ID | файл:строка | суть | severity | предлагаемая правка |
|---|---|---|---|---|---|
| 1 | TST-08 | `frontend/profile/chat/src/shared/message-recipient-text.test.ts` (весь файл) | Снимки показывают кнопки-ссылки с адресом («👥 Группа сообщества (https://t.me/+communityInvite)») и их отсутствие. Все 4 строки `test.each` повторяют снимки `profileMessage open / blocked / blockedNoNick`. Строка «blocked с ником → []» к тому же проверяет правило `ContactLinks`, а это чужой уровень. Бриф исходил из того, что снимок ссылок не различает, но это неверно. Решение orchestrator по Q-1 прямо говорит: «адрес ссылки снимок показывает — тогда тест не нужен». | warn | Удалить файл. Строка судьбы: «ссылки формы при blocked / open → снимки `profileMessage blocked`, `blockedNoNick`, `open`». |
| 2 | TST-08 | `frontend/profile/chat/src/view-profile/profile.view.test.ts:90`, `:94` | `:90` «чужому с ником — кнопок-ссылок нет» повторяет снимок `profile other`: строки ссылки там нет. `:94` «без ника — группа с адресом» (старый тест затронутого модуля) повторяет снимок `otherNoNick`: адрес виден в снимке, а «адрес из данных» снимок различает так же, ведь `COMMUNITY` совпадает с примером. | warn | Удалить оба теста. Строки судьбы: «→ снимки `profile other` / `otherNoNick`». |
| 3 | TST-08 | `frontend/profile/logic/src/view-profile/profile.scode.test.ts:217-221` | Тест «у владельца кнопки нет» повторяет строку владельца из таблицы видимости `:90-105`: у владельца там `['myReviews','rename','settings']`, без `message`. Red сам отметил, что тест зеленел до реализации. | warn | Удалить. Строка судьбы: «→ `:90` таблица действий владельца». |
| 4 | TST-08, TST-09 | `write-message/profile-message.scode.test.ts:69-79`, `:63-64`; `profile-reply.scode.test.ts:71-84` | Классы `open` и «признака нет» принадлежат `DirectChannelGate`. Форме нужна одна проверка проводки `blocked → disabled`. В «Написать» она есть дважды: в тесте гонки (`:65`) и в `test.each`, а строка `open` дублирует тест gate. Строка `:64` (`person.directChannel === 'blocked'`) проверяет транзит `ProfilePerson`. В «Ответить» строка `open` тоже дублирует тест gate. | warn | В «Написать» убрать `test.each` доступности и строку `:64`. В «Ответить» оставить одну строку `blocked`. Строки судьбы: «open → `direct-channel-gate.test.ts`». |
| 5 | TST-08 | `write-message/profile-message-received.ncode.test.ts:103-120` | Половина `kept` («автор остаётся по другому источнику») проверяет правило `ProfileAchievements` (автор = курсы ИЛИ модули), то есть правило вызываемого. У карточки тот же случай сделан проще: `profile.scode.test.ts:333-379`, один `test.each` по пяти источникам, другой источник автора пуст. Тестов в файле 9, а не 10, как в отчёте Red. Остальные 7 не избыточны: данные, отказ `getMessage`, чтения, ссылки. | warn | Свести отказы декоративных чтений к одному `test.each` на 5 источников по образцу карточки, без загрузки `kept`. |
| 6 | TST-08 (урок Ф9), dmg-ui run § 8 | `frontend/profile/logic/src/direct-channel-gate.test.ts:13`, `:33` | Помощник `personWith(directChannel?)` передаёт «нет значения» необязательным параметром. В `:33` стоит `toMatchObject` с асимметричным матчером: это ловушка Bun, такой вызов мутирует проверяемый объект. | warn | Сделать параметр явным: `'open' \| 'blocked' \| undefined`. Причину проверять отдельным `expect` по `kind` и `text`. |
| 7 | DOM-18, критерий 7 | `frontend/profile/chat/src/shared/direct-channel-hint.ts:25`; `message-recipient-text.ts:44`, `:60` | Решение «`blocked` → недостижим» есть не только в `DirectChannelGate`: канал заново разбирает `person.directChannel` ещё в трёх местах. Критерий 7 («только `DirectChannelGate`») буквально не выполнен. Основание Р-6, что общий источник невозможен, неверно: вид получает `view.actions[].availability`, это `ViewAvailability { kind: 'disabled'; text }` (`dmg-ui/packages/core/src/runtime/outcome.types.ts:63-72`). Снимок `otherBlocked` показывает «[🚫 ✉️ Написать]», значит `ExamplePreview` доступность считает. | warn | В видах карточки и форм ветвиться по тому, отключено ли действие `message` / `send`, и брать причину из `availability.text`. Тогда одно решение и одна фраза, а дубль фразы из Р-6 уходит. Проверить на снимках. |
| 8 | DOM-18, CODE-04 | `frontend/profile/logic/src/direct-channel-gate.ts:5-12` | `DirectChannelGate` ветвится по полю `UserView` (`= UserState`, состояние агрегата), а это формальное нарушение DOM-18. Р-3 его осознанно принял, но в коде отклонение не помечено ID правила, как требует CODE-04. | warn | Дописать в JSDoc «Отклонение от DOM-18: …», а после записи долга в Ф12 — его ID. |
| 9 | — (ответ Нурболата на Q-1) | `frontend/profile/chat/src/write-message/profile-message-received.view.ts:24-30`; снимки `profileMessageReceived full / temporary / noAchievements / long` | Строка «💬 Ник: @marina_u7» нейтральная. Нурболат просил строку, которая «ненавязчиво предлагает перейти в личку», так что ответ не выполнен. В `temporary` ник выходит дважды: в `PersonLabel` («· @newbie_42») и отдельной строкой. | warn | Отдельные слова в `ContactLinks` (новая константа и метод) в духе «💬 Можно ответить и в личку: @ник». Когда ник уже есть в шапке, вторую строку не дублировать либо сократить. |
| 10 | — | `frontend/profile/chat/src/shared/contact-links.ts:31`, `:35`, `:65` | `communityUrl` у публичного кирпича стал необязательным. Новая ветка «адреса нет → кнопки группы нет» не покрыта тестом, и её не вызывает ни один из текущих вызывающих: уведомление зовёт только `appendNick`. Вызывающий из Ф11, забывший адрес, молча потеряет кнопку группы. | warn | Оставить `communityUrl` обязательным, а уведомлению дать отдельный вход только для строки ника. |
| 11 | CODE-04 | `platform/ui/src/profile/write-message/profile-message-received.notification.ts:44-48`; `profile-message.screen.ts:15-18`; `write-message.story.ts:6-10` | JSDoc у Def пересказывает `description`. Образец проекта — `review-received.notification.ts:12`: одна строка с фактом, которого нет в Def. У `profile-reply.screen.ts:16-19` JSDoc несёт причину («цитаты нет — оригинал выше»), там всё в порядке. | warn | Оставить только то, чего нет в `description`, или удалить JSDoc. |
| 12 | — (ux) | снимки `profileMessage *`, `profileReply *`; `profile-message.view.ts:15`, `profile-reply.view.ts:14` | «✉️ Сообщение для Марина Иванова» и «↩️ Ответ для …» звучат неграмотно: имя после «для» стоит в именительном падеже, а склонять имена мы не умеем. | info | Шапка без предлога, например «✉️ Кому: Марина Иванова», «↩️ Ответ — Марина Иванова». |
| 13 | критерий 9 | `profile-message-received.notification.ts:108` | Подпись примера `noName` «Без имени» буквально попадает в греп критерия 9. Её к тому же легко спутать с `USER_NAME_DEFAULT` («Без имени» из примера `temporary`). | info | Переименовать в «Профиль не найден». |
| 14 | UI-20 (смысл примера) | `profile-message-received.notification.ts:116`; `message-data.ts:23-24` | В примере `noNick` uuid Марины, а имя «Аскар Нурланов». Константы MARINA и ASKAR повторяются в трёх файлах. | info | Взять uuid Аскара, константы примеров держать в одном месте. |
| 15 | TST-08 | `frontend/profile/logic/src/profile-world.test-kit.ts:77` | Параметр `extra` у `messageViewOf` никто не передаёт. | info | Убрать параметр. |
| 16 | CODE-04 | `runners/u7-bot/tests/e2e/profile.e2e.test.ts:21-22`; `contact-links.ts:19-23`; `profile.scode.test.ts:32-34`; `message-recipient-text.test.ts:10-11` | В e2e устаревшая подпись «Написать через бота»: кнопка теперь «✉️ Написать». В остальных файлах переносы строк комментариев рвутся посреди фразы. | info | Обновить подпись и переформатировать комментарии. |
| 17 | TST-08 | `frontend/profile/logic/src/message-recipient.test.ts:63-73` | Полный объект `person` с `directChannel` повторяет транзит `ProfilePerson`, а у него свой тест. Это мелочь. | info | Сравнивать с `ProfilePerson.of(запись)` либо проверять только `getUser` и `communityUrl`. |
| 18 | — (ux) | снимок `profileMessageReceived noName` | Шапка «✉️ Пишет:» без подлежащего читается странно. | info | Например «✉️ Тебе написали:». |
| 19 | ux § 9 | `frontend/profile/chat/src/view-profile/profile.view.ts:69` | Строку «остановил(а) бота» видят только другие. Это допустимо: владелец, открывший карточку в боте, по определению `open` (`TelegramGuests`). | info | Правка не нужна, достаточно отметить в `docs/ux.md` в Ф12. |
| 20 | — | `conductor/tracks/my-profile_20261209/spec.md:53`, `:69`, `:71`, `:73` (ФР-6, ФР-12…14) | После ответа на Q-1 spec расходится с кодом: подпись «✉️ Написать через бота» и кнопка-ссылка «✉️ Написать» на t.me. | вне границ | Решение orchestrator: правка spec, или Ф12 (documentarian). |

Дубль вне границ: нет.

## Проверено без замечаний

- Приватность: `telegramId` нигде нет. Текст сообщения лежит только в `data` уведомления (`MessageViewSchema.entries.text`, `F.sensitive`, без `v.examples`). Данные форм — `{ person, communityUrl }`, `getMessage` в форме не читается.
- ARC-04: домен берётся только через `*/contract`. Экспорт `MESSAGE_TEXT_MAX_LENGTH` с шапкой «Кто/Зачем».
- UI-30, UI-31, UI-32: `public.ts` не менялся, `arch:check` даёт 0. `MdText` нет. `UserAr` во фронте нет.
- Моки сделаны через `mock<ViewKit['link']>`. Типы вынесены в `message-recipient.types.ts`. Классы с зоной ответственности, свободных функций нет. Ссылок «Р-N», «Q-N», «бриф» в коде и тестах нет.
- Тексты снимков: регистр «ты», ФР-14 соблюдён (причина «{Имя} остановил(а) бота — сообщение не дойдёт» и подсказка по нику или про группу сообщества). Пример `markdown` содержит спецсимволы и в имени, и в тексте. `long` — ровно 1000 символов.
- Граф: было 677 узлов и 1181 ребро, стало 684 и 1202 (+7 и +21). Все рёбра раздела «Читаемость графа» на месте:
  - `leadsTo profile/message → profileMessage`, `leads viewProfile → writeMessage`;
  - `invokes ×2 → sendMessage`, `catches ×2 MESSAGE_RECIPIENT_UNREACHABLE`;
  - `notifiedBy messages.message.sent`, `links → profileReply, profile`;
  - `reads` 6 + 2, `includes` 4.
  - Рёбер на 4 меньше оценки брифа, потому что `recipients` из payload ребром не становится.
- `docs/state`: все изменения объясняются срезом (новые читатели и вызывающие, `visible`, состав `profile`).

## Итог по критериям приёмки

| № | Итог |
|---|---|
| 1 | выполнен |
| 2 | выполнен |
| 3 | выполнен; `message-recipient-text.test.ts` лишний (замечание 1) |
| 4 | греп `telegramId` пуст; `text` в экранах форм — только `fields: ['text']` |
| 5 | тест «цена чтений» не тронут; `getMessage` в карточке нет |
| 6 | выполнен |
| 7 | `UserAr` пусто; решение о `blocked` не только в gate (замечание 7) |
| 8 | выполнен: правка `ContactLinks` санкционирована решением orchestrator по Q-1, `public.ts` не менялся |
| 9 | «Р-/Q-/брифа» пусто; `'Без имени'` даёт одно буквальное совпадение (замечание 13) |
| 10 | выполнен |
| 11 | полный `bun run check` я не запускал; прогнанные части — в «Проверках» |

## Сомнения

- Р-6 («общий источник фразы невозможен») → вид получает причину отключения через `view.actions[].availability.text` → одно решение и одна фраза в `DirectChannelGate` → меньше правок при новом состоянии признака (`muted`) и закрыт критерий 7; цена — переписать два класса канала.
- Бриф Ф10 предположил, что снимок не различает ссылки, хотя снимок их рендерит как «подпись (url)» → из-за этого появились тесты из замечаний 1 и 2 → в шаблон брифа UI стоит добавить пункт «проверить формат снимка перед тем, как назначать тест вида».
- Достижения карточки и уведомления читаются одинаково: четыре чтения и флаги продублированы в `profile.scode.ts` и `profile-message-received.ncode.ts` → можно вынести общий класс источников достижений → у правила «отказ декоративного чтения» будет один владелец и один набор тестов, а тест `ncode` сведётся к проводке; цена — небольшой рефакторинг карточки.

## Кандидат в машинную проверку

- TST-08, «тест вида повторяет снимок»: повторяется второй срез подряд (Ф9 — 34 теста, Ф10 — замечания 1–2). Уровень — review: формализовать для `lint` или `test` пока не вижу как. Кандидат в реестр обсуждений, а не в правило.

## Проверки

- `bun test frontend/profile`: 189 pass, 0 fail.
- `profile-message-received.ncode.test.ts`: 9 тестов.
- `open-school-bot.preview.test.ts`: 480 pass.
- `profile.e2e.test.ts`: 4 pass.
- `scripts/ui-file-names.test.ts`: pass.
- `bun run arch:check`: 0 нарушений.
- `bunx dmg-core docs gen --check`: расхождений нет (288 файлов).
- Подсчёт `.dmg/graph.json`: 684 узла, 1202 ребра.
- Все греп-критерии брифа.

Эскалации: нет. Навигация: тип `ScreenViewOf` и `ActionView.availability` нашёл в `node_modules/dmg-ui/packages/core/src/runtime/outcome.types.ts`.

Просмотрены целиком все файлы diff, кроме `conductor/`. `docs/state` сверены по diff и `--check`. Просмотренные файлы:
- `/home/nur/dev/kalki/u7-school-my-profile/platform/ui/src/profile/write-message/`
- `/home/nur/dev/kalki/u7-school-my-profile/platform/ui/src/profile/shared/message-data.ts`
- `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/logic/src/` (`direct-channel-gate.ts`, `message-recipient.ts`, `profile-person.ts`, `write-message/`)
- `/home/nur/dev/kalki/u7-school-my-profile/frontend/profile/chat/src/` (`shared/`, `write-message/`, `view-profile/profile.view.ts`)
- `/home/nur/dev/kalki/u7-school-my-profile/runners/u7-bot/src/ui/__snapshots__/open-school-bot.preview.test.ts.snap`
- `/home/nur/dev/kalki/u7-school-my-profile/runners/u7-bot/tests/e2e/profile.e2e.test.ts`

### Чистка по ревью — dmg-test-designer

Статус: замечания 1–6, 15, 16, 17 сделаны. Тесты `frontend/profile`: 179 pass, 0 fail. `biome check --write` по моим файлам чист. Файлы автора и `conductor/` не трогал.

Не сходится одно: e2e `runners/u7-bot/tests/e2e/profile.e2e.test.ts` сейчас красный (3 pass, 1 fail, стабильно в 3 прогонах). Тест падает на `expect(marina.last().text).toContain('👤 Алексей')`: после нажатия «👤 Профиль» последним остаётся текст уведомления «✉️ Алексей (🧑‍🏫 ментор · ✍️ автор) пишет: …», карточка не появилась. Ревью видело 4 pass, значит причина в прод-коде `dmg-ui-author` в работе (вид уведомления, ссылки, строка ника). Тест не подгонял.

`tsc` в `frontend/profile/logic` чист. В `chat` одна ошибка в файле автора: `profile-message-received.view.ts(27,20)`, «Expected 2 arguments, but got 1» — вызов `ContactLinks.of` без `communityUrl` (замечание 10 у автора).

**Что сделано по замечаниям**

| # | Что сделано |
|---|---|
| 1 | Удалён `frontend/profile/chat/src/shared/message-recipient-text.test.ts` |
| 2 | В `profile.view.test.ts` удалены два теста: «чужому с ником — кнопок-ссылок нет» и «чужому без ника — подсказка и группа с адресом» |
| 3 | В `profile.scode.test.ts` удалён тест «у владельца кнопки нет» |
| 4 | «Написать»: убран `test.each` доступности и проверка `person.directChannel`, осталась проверка в тесте гонки. «Ответить»: одна проверка `blocked → disabled` |
| 5 | В `ncode`-тесте отказы декоративных чтений сведены в один `test.each` на 5 источников. Для курсов и модулей другой источник отвечает пустым списком, как в `profile.scode.test.ts:333-379`. Случая «автор по другому источнику» больше нет |
| 6 | В `direct-channel-gate.test.ts` параметр помощника явный: `'open' \| 'blocked' \| undefined`. Вместо `toMatchObject` с асимметричным матчером — отдельные `expect` по `kind` и `text` |
| 15 | `messageViewOf()` без параметра |
| 16 | В e2e комментарий переписан под «✉️ Написать», переносы строк в комментариях e2e и `profile.scode.test.ts` исправлены |
| 17 | `message-recipient.test.ts` сравнивает данные с `ProfilePerson.of(запись)`, а не с полным объектом |

**Удалённые тесты: что защищали и где покрыто**

| Удалён | Что защищал → где покрыто |
|---|---|
| `message-recipient-text.test.ts` (4 строки `test.each`) | ссылки формы при `open`, `blocked` с ником, `blocked` без ника → снимки `profileMessage open / blocked / blockedNoNick`, адрес группы в снимке виден. Правило «ник → ссылок нет» принадлежит `ContactLinks` → `contact-links.test.ts` |
| `profile.view.test.ts`: «чужому с ником — кнопок-ссылок нет» | снимок `profile other` (строки ссылки там нет) |
| `profile.view.test.ts`: «чужому без ника — подсказка и группа с адресом» | снимок `profile otherNoNick` |
| `profile.scode.test.ts`: «у владельца кнопки нет» | таблица действий владельца в этом же файле: `['myReviews','rename','settings']` |
| `profile-message.scode.test.ts`: `test.each` доступности (`open`, `blocked`) и проверка `person.directChannel` | `open` → `direct-channel-gate.test.ts`; `blocked → disabled` остаётся в тесте гонки; транзит `ProfilePerson` → `profile-person.test.ts` |
| `profile-reply.scode.test.ts`: строка `open` | `direct-channel-gate.test.ts` |
| `ncode`-тест: случай «автор по другому источнику» (`kept`) | правило «автор = курсы или модули» → `profile-achievements.test.ts` |

Замечания вне моей области (7–14, 18) не трогал.

Изменённые файлы: `frontend/profile/logic/src/{direct-channel-gate,message-recipient}.test.ts`, `frontend/profile/logic/src/profile-world.test-kit.ts`, `frontend/profile/logic/src/view-profile/profile.scode.test.ts`, `frontend/profile/logic/src/write-message/{profile-message.scode,profile-reply.scode,profile-message-received.ncode}.test.ts`, `frontend/profile/chat/src/view-profile/profile.view.test.ts`, `runners/u7-bot/tests/e2e/profile.e2e.test.ts`. Удалён `frontend/profile/chat/src/shared/message-recipient-text.test.ts`.

### Правки по ревью — dmg-ui-author

Статус: код по замечаниям 7–14, 16 (только прод-файл) и 18 сделан, но гейт красный. Причина — эскалация по тестовой обвязке (ниже).

**Эскалация.** `frontend/profile/chat/src/profile-view.test-kit.ts:25` в `messageOf` передаёт виду `{ data, context }` без `actions`. Теперь вид карточки читает `actions` (замечание 7), поэтому падают 4 теста `profile.view.test.ts`. Это тесты «строки владельца и чужого», «новичок», «отзывов ноль» и «ряды кнопок». Нужна правка одной строки: `{ data, actions: [], context: { timeZone: 'Asia/Oral' } }`. Я попробовал её внести, но автомат запретил правку тестовой обвязки, и я не стал обходить запрет. Правку надо сделать `dmg-test-designer` или orchestrator. Больше ничто не красное: `arch:check` дал 0 нарушений, preview-снимки 480 pass.

Пока `message-recipient-text.test.ts` не удалён, он не соберётся: у `MessageRecipientText.of` теперь другая сигнатура, `of({ data, actions })`.

**Что сделано**
- **7.** Виды больше не разбирают `person.directChannel`. `DirectChannelHint.of(actions, name, contact)` берёт причину из `availability.text` отключённого действия, поле `active` говорит, отключено ли действие. Карточка зовёт его с `'message'`, формы через `MessageRecipientText.of({ data, actions })` с `'send'`. Фраза причины осталась одна, в `DirectChannelGate`, а в канале — строка `🚫 {причина}.` и своя строка «Напиши лично — нажми на ник.».
- **8.** В JSDoc `DirectChannelGate` добавлено «Отклонение от DOM-18: …» (UI не создаёт `Ar`, сервер перепроверяет, гонку ловит `RECIPIENT_UNREACHABLE`). ID долга допишет Ф12.
- **9.** В `ContactLinks` новая константа «💬 Можно ответить и в личку:» и статический метод `directLine(person)`. Он возвращает строку или `undefined`, если ника допустимого вида нет. Уведомление не добавляет эту строку, если `@ник` уже есть в шапке: у временного имени `PersonLabel` его содержит. Проверка — `header.includes('@' + nick)`.
- **10.** `ContactLinks.of(person, communityUrl)` снова с обязательным адресом. Уведомление зовёт `ContactLinks.directLine`.
- **11.** JSDoc у `profile-message-received.notification.ts`, `profile-message.screen.ts` и `write-message.story.ts` сведены к одной строке с тем, чего нет в `description`.
- **12.** Шапки форм: «✉️ Кому: {имя}» и «↩️ Ответ. Кому: {имя}».
- **13.** Подпись примера `noName` — «Профиль не найден».
- **14.** В примере `noNick` теперь uuid Аскара. Константы `marina` и `askar` лежат в `MESSAGE_EXAMPLES` в `shared/message-data.ts`, уведомление берёт их оттуда.
- **16.** Комментарий в `contact-links.ts` переформатирован. Остальные файлы из замечания 16 не трогал: это тесты и e2e.
- **18.** Шапка без имени — «✉️ Тебе написали:».

**Снимки.** `bun test -u` прогнан только по `open-school-bot.preview.test.ts`, результат просмотрен глазами.
- `otherBlocked`, `blocked`, `blockedNoNick`: «🚫 {имя} остановил(а) бота — сообщение не дойдёт.», затем «Напиши лично — нажми на ник.». На форме с ником дальше идёт «💬 Ник: @ник».
- `profileMessageReceived`: у `full`, `noAchievements` и `long` строка «💬 Можно ответить и в личку: @marina_u7».
- `temporary` ник не дублирует: он уже в шапке. У `noNick` и `markdown` строки нет, у `noName` её тоже нет.

**Проверки**
- `bun run graph`: 684 узла, 1202 ребра, без изменений.
- `bunx dmg-core docs gen`: записано 0.
- `bun run arch:check`: 0 нарушений.
- `bun run scripts/agent-gate.ts`: красный, только из-за 4 тестов выше.
- `bun run check` целиком не запускал: он остановился бы на тех же тестах.

Правок red-тестов и тестового мира не вношу, ничего не коммитил.
