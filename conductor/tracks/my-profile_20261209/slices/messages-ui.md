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
- Q-1 (кнопка на экранах Ф11) — herald `q_js2t2iiu5k`, Нурболат просил ждать; Ф10 от ответа не зависит.

## Отчёты
