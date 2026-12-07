# Бриф Ф4: `main-menu-dmg-ui_20261207` — переключение входа

Режим — «Стандарт» ([phase-modes.md](../../../architecture/phase-modes.md) §2: граница доверия — маршрутизация апдейтов, регистрация, админ-команда). Черновик: `dmg-tech-lead` (Sonnet `high`), 2026-12-07; приёмка — Opus, раздел «Приёмка брифа» в конце (**решения приёмки сильнее текста выше**). Spec — [../spec.md](../spec.md) (ФР-2, ФР-3, ФР-5, ФР-6; Р-5…Р-9; критерии 1, 4, 5), план — [../plan.md](../plan.md), вход — [f1-spike.md](./f1-spike.md) («Выход в Ф2/Ф4», «Приёмка спайка», «Прототип» S1/S4/S5, «Ловушки»), [f2-home.md](./f2-home.md) («Хвосты для Ф4/Ф5»), [f3-reviews.md](./f3-reviews.md). Все `файл:строка` проверены чтением на ветке `main-menu-dmg-ui` (`527bf5ace`, до слияния `main` — строки в `mentoring` могли сдвинуться). Сокращения: `R:` = `runners/u7-bot/`, `dmg-ui:` = `node_modules/dmg-ui/packages/`.

## Границы

**Меняем (по этому брифу; роль автора — Sonnet, зона `dmg-ui-author` расширена на перечисленное; старый механизм трогаем только в объёме раздела «Было → станет»):**
- Описание: `platform/ui/src/**/*.story.ts` — 12 сторис с исходом `mainMenu` (`after`), `enroll-in-stream.story.ts` (исход `study`); `exits.mainMenu` и `exits.study` в 13 экранах (`school-hub`, `course-card`, `module-wish`, `stream-invite`, `stream-catalog`, `stream-card`, `stream-left`, `mentor-streams`, `review-hub`, `stream-enrolled`, `alumni-review`, `study-hub`, `study-progress`) — только тексты.
- Мост: `R:src/bridge/{update-routes,bridge.const,bridge.codes,legacy-exits,transition-bridge}.ts`; `school-bridge-controller.ts`; `{course,learning,mentor,peer-review}-bridge-controller.ts` (снятие `menuButtons`).
- Оболочка: `R:src/ui/{open-school-bot,open-school-bot.const,telegram-guests}.ts`; `R:src/infra/{bot-command-menu,legacy-bot-routes}.ts` (комментарий) и новый класс `/log_level` в `R:src/infra/`; `R:src/main.ts`.
- Старый механизм (точечно): `R:src/core/ui-app.ts`, `R:src/controllers/app/app-controller.ts` (только `/log_level`), `R:src/shared/app-codes.ts` (если коды мостов кладутся туда).
- `runners/assembly/src/logger.ts` — `parseLogLevel` (приёмка, О-1).
- Тесты — по таблице «Судьба тестов» и разделу «Тесты (red)».

**Не трогаем:**
- Ф5: `ensure-registered.ts` (+тест), `#commandStart`/`#welcomeScreen`/`collectMenuButtons`/`#toKeyboard` в `ui-app.ts`, `AppController` (кроме `/log_level`), `core/u7-menu.ts`, `menuButtons` в `U7BotController`/`U7BotUiStory`, `LegacySchoolHub`, e2e `main-menu` (кроме перечисленных удалений), `transport`, `guest-registration`, поля `UiAppBundle`, плумбинг `adminTelegramIds`.
- Ф6: `scripts/arch-check.ts`. Ф7: документы и долг.
- Всегда: `data/**`, `node_modules/dmg-*`, `legacy-ui/**`, `controllers/questionnaire/**`, `frontend/**`, `backend/**`, `plan.md`, `tracks.md`.

## Решения брифа (тактика; переиграть дёшево)

| № | Решение | Основание |
|---|---|---|
| Р4-1 | **Правило команд в `UpdateRoutes.commandOwner`** (имя без `@бот`, в нижнем регистре — как `TelegramSignals.command`, `dmg-ui:tg-bot/src/updates/telegram-signals.ts:143`): `/start` с любыми аргументами — беседе, всегда; `/cancel`, `/help`, `/back`, `/link` (зарезервированы TG-04) — беседе, а при «анкета жива» — старому; команда точки (`/study`) без аргументов — беседе при любом диалоге, с аргументами — старому (как сейчас); прочее (`/persona`, неизвестное) — старому. `LINK_CODE`/`LINK_KEYS` и разбор параметра `/start` из роутера уходят: ссылку разбирает беседа (`telegram-signals.ts` `entered`). `COMMAND_NAMES` — точки `command` и `menu` без исключения `start`. | update-routes.ts:21-25, :75-98; f1-spike S4/S5 |
| Р4-2 | **«Анкета жива» = путь старой сессии начинается с `questionnaire/`** (константа рядом с `BRIDGE_PATHS`, не импорт контроллера). `app/invite` (приглашение без начатого диалога) живой не считается: у него нет ни справки, ни отмены, `/help` и `/cancel` лучше беседе. Состояние — серверное (`dialogOf`), подделать нельзя. | f1-spike S5; `bot-transport.ts:536`, `fill.story.ts:289-311` |
| Р4-3 | **`/back` — в беседу** (не оговорено spec). Сейчас `/back` в проде идёт старому и отвечает «Неизвестная команда». Одно правило на четыре зарезервированные команды дешевле двух. Не публикуется в меню команд. | RESERVED_COMMANDS, `telegram-entries.const.ts` |
| Р4-4 | **Выходы:** `after: 'home'` у исхода `mainMenu` 12 сторис и `after: StudyHubScreenDef.at({})` у `study` (`enroll-in-stream.story.ts`); `LEGACY_EXIT_CODES` — только `CourseWishScreenDef.questionnaire`; `CONVERSATION_EXITS` +13 экранов (`mainMenu`; у `StreamEnrolled` ещё `study`); `toMainMenu`/`toStudy` и `bridge.codes.ts` `LEARNING_CODES`/`MENTOR_CODES` удалить (потребителей не останется — grep). **Одним коммитом** (сторис → таблицы → `bridge.const.test.ts`): иначе выход станет `back`. | f1-spike S1; bridge.const.ts:157-214 |
| Р4-5 | **Тексты выходов** (заметка над меню строится из `label`+`description` выхода, `dmg-ui:chat-ui/src/conversation/conversation-replies.ts:161`): у всех 13 `exits.mainMenu` `label` «В главное меню», `description` «Открываю главное меню.»; у `exits.study` — «В мою учёбу» / «Открываю твою учёбу.». Без «Человек вернулся…». Поле «текст для человека» у выхода в пакете — хвост (`discussion.md` `dmg-ui`). | f1-spike «Приёмка спайка» |
| Р4-6 | **`closed`/`unknownRef`**: текст не меняется («Эта кнопка устарела. Наберите /start — откроется главное меню.») — он уже не называет старое меню. Правятся комментарии: `open-school-bot.const.ts:44`, шапка точек входа `:16-23`, `update-routes.ts:17-35`, `legacy-bot-routes.ts:36-41`. Регистр «ты» (`docs/ux.md:70`) в этих строках — хвост, не Ф4. | f2-home «Хвосты» |
| Р4-7 | ~~Передача «справка» через мост `school`~~ — **заменено приёмкой (П-1):** `app:main-menu` и `app:help` → код моста `school:bridge:menu` → `Handoffs.toOpenSchool(peer)` → вход `start` = меню беседы. Новой передачи `help` нет. | spec Р-6, ФР-3; приёмка |
| Р4-8 | **Граница Ф4/Ф5 в `U7BotUiApp`.** Ф4 правит четыре места: (1) `dispatch` (`ui-app.ts:207-222`) — `app:main-menu`/`app:help` делегатом на `school:bridge:menu` (П-1); (2) `#commandCancel` (`:114-136`): ответ без экрана — не `#shortMenuScreen`, а делегат на `school:bridge:menu`; `#shortMenuScreen` удалить; (3) `#commonHelpScreen` (`:252-272`): без описаний строка «Вот что я умею:» не печатается; (4) `handleMessengerEvent` (`:59-69`) — override удалить: регистрация по событиям чужих чатов уходит (Р4-9). `/start`-обработчик, `#welcomeScreen`, `ensureRegisteredGuest` остаются недостижимыми до Ф5. | plan Ф5; spec ФР-7 |
| Р4-9 | **Регистрация гостя — поведенчески одна уже в Ф4** (таблица ниже): `/start` и любой апдейт беседы регистрирует `TelegramGuests` (`open-school-bot.ts:201-205` до приёма); старая копия недостижима. Удаление файла `ensure-registered.ts`, его теста и вызова в `#commandStart` — Ф5. Пробел покрытия (строка 8) — тестом в `telegram-guests.test.ts`. | spec Р-8, ФР-5; T-DEBT-16 |
| Р4-10 | **`/log_level` — класс оболочки** `LogLevelCommand` (`R:src/infra/`, `grammy`-обработчик, ставится в `main.ts` **до** `bridge.install` — перед `bot.use(dispatcher)`, `main.ts:249`). Только личный чат; отправитель сверяется с `adminTelegramIds`; не-админ — молчание, команда не идёт дальше; админ — прежние три ответа. Ответ — без `parse_mode`; в лог — только имя ошибки и уровень, **без `telegramId`** (ERR-07). Уровень — через исправленный `parseLogLevel` (П-2). Логика из `AppController` (`:54-97`) и 4 теста + e2e P1-24…27 удаляются. Dev: проверка по реальному отправителю (до подмены персоны), оператор dev должен быть в `ADMIN_TELEGRAM_IDS`. | spec Р-7; ERR-07 |
| Р4-11 | **Меню команд (Р-9):** `start`, `study` — `via: 'menu'` (`open-school-bot.const.ts:25,29`); `OpenSchoolBot.publishMenu()` собирает `TelegramMenu` (`api` и `logger` бота, `OpenSchoolBotUiAppDef`, точки, `reserved: { cancel: 'Отменить ввод', help: 'Справка', link: 'Ссылка на этот экран' }` — константа в `open-school-bot.const.ts`); `BotCommandMenu` урезается до снятия области `default` (**только её**: `deleteMyCommands(private)` перед сбойной публикацией оставил бы бота без меню). `main.ts:165`: `clear` + `await openSchoolBot.publishMenu()`. Порядок: `start, study, cancel, help, link`. Пробел пакета — `discussion.md` `dmg-ui` (Ф7). | f1-spike S4 |
| Р4-12 | **Меню мостов:** `menuButtons` и константы `*_BRIDGE_MENU_BUTTON` пяти мостов — удалить (`school-bridge-controller.ts:37-39`, `course-…:37-39`, `peer-review-…:47-51`, `learning-…:62-75`, `mentor-…:81-84`, `bridge.const.ts:100-152`). Снимается чтение роли `isSchoolMentor`/`isAdmin` в `mentor-…:82`. | plan Ф4 |
| Р4-13 | **Старые коды и сессии:** мосты остаются приёмниками всех прежних кодов (Р-6); пути `app/menu`, `app/invite`, `school/hub`, `learning/hub`, `mentor/*`, якоря мостов, `questionnaire/*` с `input` — не падают (синтетические сессии в red). Текст при `app/menu` — «Сейчас я работаю с кнопками…» (`bot-transport.ts:68`) — приемлем. | plan «Риски» |
| Р4-14 | Модели: red и переписанные ожидания — Sonnet `high`; механика A (сторис, тексты, таблицы моста, удаление `menuButtons` и тестов по списку, комментарии) — flash; логика (`UpdateRoutes`, мост `school`, `ui-app.ts`, `LogLevelCommand`, `parseLogLevel`, `publishMenu`, `main.ts`) — Sonnet. | plan «Модели» |

## Расхождения spec с кодом

1. **Р-5 «вне ввода — «отменять нечего»»**: в `dmg-ui` вне ввода `/cancel` показывает экран заново (`chat-ui/src/conversation/conversation-input.ts:242-247`); без живого экрана — ничего не отвечает. Spec поправлен приёмкой.
2. **Р-3 «общая справка собирается из видимых пунктов»**: `ScreenHelp.general()` берёт корни приложения без `access` (`dmg-ui:core/src/runtime/screen-help.ts:64`), по ролям не фильтрует; `/help` без живого экрана даёт шесть пунктов, включая инструменты уведомлений. Справка живого меню — по ролям верна. О-2.
3. **ФР-2 «`/help` при живой анкете — её»**: у историй анкеты своей справки нет (`u7-bot-ui-story.ts:189`), старый механизм отвечает общим справочником — он остаётся, без хвоста «Вот что я умею» (Р4-8).
4. **ФР-3 «тексты `closed`/`unknownRef`»**: текст уже нейтрален (Р4-6), правка — в комментариях.
5. **ФР-5 / Ф5**: поведение — Ф4, удаление файла `ensure-registered.ts` — Ф5 (Р4-9).
6. **Р-6 «`app:*` ведут в меню и справку беседы»**: `U7BotUiApp` не видит `Handoffs` — через мост `school`; `app:help` — в меню (П-1).
7. **Р-9 «пробел — в `debt.md` пакета»**: `discussion.md` `dmg-ui` (Ф7).
8. **`/back` и регистр имён команд**: `UpdateRoutes` не маршрутизирует `/back` и не приводит имя к нижнему регистру — Р4-1, Р4-3.

**Находка:** `parseLogLevel('constructor')` в `runners/assembly/src/logger.ts:58-67` возвращает функцию, `'__proto__'` — объект (карта без `Object.hasOwn`); доступно админу через нынешний `/log_level constructor`. Решение — П-2.

## Шаги

1. **`dmg-test-designer` (Sonnet `high`) — red.** Новые тесты — «Тесты (red)»; переписанные ожидания — «Судьба тестов». Красные падают по существу. Удаления — строкой «что защищал → где покрыто» в отчёт.
2. **Оркестратор (Opus) — приёмка red.**
3. **Автор — механика A (flash, `mm-F4-mech`)**, одним блоком: `after` у 12 сторис и `study`; тексты `exits` (Р4-5); таблицы `bridge.const.ts` (Р4-4); `via: 'menu'`; снятие `menuButtons` и констант мостов (Р4-12), `LEARNING_CODES`/`MENTOR_CODES`; удаление тестов по списку; комментарии (Р4-6). Два красных круга по одной причине — шаг на Sonnet.
4. **Автор — логика (Sonnet):** `UpdateRoutes` (Р4-1…Р4-3); мост `school` + `ui-app.ts` (П-1, Р4-8); `parseLogLevel` (П-2); `LogLevelCommand` + `main.ts` + снятие из `AppController` (Р4-10); `publishMenu` + урезанный `BotCommandMenu` (Р4-11); JSDoc `telegram-guests.ts:70` («вторая копия» → «единственная»). TDD: red зелёные по одному.
5. **Оркестратор — гейт:** `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии, полный `bun run check`; затем параллельно `dmg-data-keeper` и `dmg-security-auditor`, ревью Opus `high`; строка расхода — «Пилот ролей» `summary.md`.

## Было → станет

### Маршрутизация (`R:src/bridge/update-routes.ts`)

| Команда в личном чате | Было | Станет без анкеты | Станет при живой анкете |
|---|---|---|---|
| `/start` (любые аргументы) | старому; со ссылкой/ключом — беседе (:91-97) | беседе | беседе (якорь `hold` снимает ввод; S5 спайка) |
| `/help`, `/cancel`, `/back`, `/link` | старому; `/link`, `/cancel` — беседе только на якоре (:80-82); `/help`, `/back` — всегда старому | беседе | старому |
| `/study`, команды точек без аргументов | беседе (`COMMAND_NAMES`) | беседе | беседе |
| `/study abc` | старому | старому | старому |
| `/persona`, неизвестные | старому | старому | старому |

Нажатия, текст, вложения, группы школы, ключи очереди — без изменений.

### Выходы и тексты

| Место | Было | Станет |
|---|---|---|
| 12 сторис `outcomes.mainMenu` | без `after` (умолчание `back`) | `after: 'home'` |
| `enrollInStream.outcomes.study` | без `after` | `after: StudyHubScreenDef.at({})` (+1 ребро `redirects`) |
| `LEGACY_EXIT_CODES` (`bridge.const.ts:169`) | 14 экранов | один: `CourseWish.questionnaire` |
| `CONVERSATION_EXITS` (`:211`) | `ReviewInput.sent/updated` | + 13 экранов (13 `mainMenu`, у `StreamEnrolled` ещё `study`) |
| Заметка над меню | «В главное меню · Человек вернулся в главное меню.» | «В главное меню · Открываю главное меню.»; у `study` — «В мою учёбу · Открываю твою учёбу.» |

### Мост и старый механизм

| Файл | Было → станет |
|---|---|
| `school-bridge-controller.ts` | кнопка «🏫 Школа» (`menuButtons`) уходит; код `bridge:menu` — передача в беседу без адреса (вход `start` = меню); `open` (хаб), `hold` — как были |
| `course-/learning-/mentor-/peer-review-bridge-controller.ts` | `menuButtons` и константы кнопок уходят; приём старых кодов — как был |
| `core/ui-app.ts` | см. Р4-8 (четыре места) |
| `controllers/app/app-controller.ts` | `handleCommand` `/log_level` и `#logLevelResponse` уходят; `menuButtons` («❓ Помощь») остаётся до Ф5 |
| `main.ts` | `LogLevelCommand` до `bridge.install`; `BotCommandMenu.clear()` + `openSchoolBot.publishMenu()` вместо `publish()` |

### Оболочка и меню команд

| Файл | Было → станет |
|---|---|
| `open-school-bot.const.ts` | `start`, `study`: `via: 'command'` → `'menu'`; константа `reserved`; комментарии |
| `infra/bot-command-menu.ts` | `deleteMyCommands(default)`, `deleteMyCommands(private)`, `setMyCommands([…])` → только снятие `default` (`clear`) |
| новый `infra/log-level-command.ts` (+ `.types.ts`) | `/log_level` вне `AppController` |
| `runners/assembly/src/logger.ts` | `parseLogLevel` — только собственные ключи карты (П-2) |

### Покрытие регистрации гостя: `ensure-registered.ts` ↔ `TelegramGuests`

| № | Событие / чат | Старая копия (`ensure-registered`, зовёт `ui-app.ts`) | `TelegramGuests` после Ф4 | Покрытие тестами |
|---|---|---|---|---|
| 1 | личный чат, `/start` | регистрирует (`#commandStart`, :182) | регистрирует любой апдейт личного чата, дошедший до беседы (`telegram-guests.ts:92-99`); `/start` теперь всегда беседе | `telegram-guests.test.ts:78`; мир `/start` новым человеком (red) |
| 2 | личный чат, апдейт ведёт старый (`/help`/`/cancel` при анкете, текст, `app:*`, коды мостов, неизвестные команды) | не регистрирует | не регистрирует | паритет; ответ «Наберите /start» (F-40) без изменений |
| 3 | личный чат, остальные апдейты беседы | не регистрирует (нужен был `/start`) | регистрирует | `telegram-guests.test.ts:78,84`; роль только `GUEST` |
| 4 | имя из пробелов / нет `first_name` → «друг»; ник | `trim() \|\| 'друг'`, ник | то же, `TELEGRAM_GUEST_DEFAULT_NAME` | `:96` |
| 5 | человек уже есть | пропуск | пропуск | `:90` |
| 6 | гонка `TELEGRAM_ID_TAKEN` | тихий успех | тихий успех | `:141` |
| 7 | отказ `registerGuest` (не гонка) | бросок | `error` с кодом, без броска, без данных | `:151` |
| 8 | **сбой поиска пользователя (не `NOT_FOUND`)** | бросок, регистрации нет | `error` без `telegramId`, регистрации нет | **нет теста — добавить (red)** |
| 9 | бот-участник | не проверял | не регистрирует | `:109`; `community.test.ts:147` |
| 10 | группа сообщества: вступил | регистрирует | регистрирует | `community.test.ts:96,104,110` |
| 11 | группа сообщества: вышел / бота убрали | регистрирует | не регистрирует — сужение сознательное | `community.test.ts:140,200` |
| 12 | группа сообщества: бота добавил | регистрирует `byUser` | регистрирует `from` | `community.test.ts:188,194,207` |
| 13 | группа студентов: вступил / заявка | до старого не доходило | регистрирует | `student-group.test.ts:62,70,78` |
| 14 | **чужой чат**: вступил / бота добавили | регистрирует | не регистрирует — сужение (Р4-8 п. 4) | `community.test.ts:167,239` |

Итог: после Ф4 регистрируют только `TelegramGuests` (строки 1, 3, 10-13); строки 2, 11, 14 — осознанное сужение/паритет; пробел — строка 8.

## Сохраняемое поведение

- Все прежние коды кнопок принимают мосты (`school:*`, `course:*`, `learning:*`, `mentor:*`, `peer-review:*`, `stream:*`), код анкеты — старый механизм; штампы, «Экран устарел».
- Ссылки `/start <код>`, `/start courses|newStream|study`, `/study`, `/link`; запасной вход (`Ссылка не найдена` + `start` → меню).
- Анкета: вход приглашением и «▶️ Продолжить анкету» (`LEGACY_EXIT_CODES`); ввод в анкете — старому; `/cancel` (подтверждение) и `/help` (общий справочник) при `questionnaire/*` — старому.
- Якоря `hold` и мостов, `BRIDGE_PATHS` (шесть), порядок очереди чата, подмена dev, отсев повторов (`update_id`).
- События групп школы — беседе; меню команд — те же пять команд и описания.
- Тесты, закрепляющие состав: `bridge.const.test.ts`, `update-routes.test.ts`, `transition-bridge.test.ts:137`, `create-ui-app.test.ts:219`, `bot-command-menu.test.ts:27`, `open-school-bot.ui-app.test.ts`, `scripts/open-school.graph.test.ts`.

## Судьба тестов (TST-08) — по файлам

Числа красных — из прототипа брифа (правка `after`, таблиц моста, `UpdateRoutes`, `via`, снятие `menuButtons`; без `app:*`, `LogLevelCommand`). `R:` — 2016 тестов, 80 красных; `frontend`, `platform`, `scripts` — 3621 зелёный.

| Файл | Красные | Судьба |
|---|---|---|
| `bridge/update-routes.test.ts` | 7 | переписать по таблице Р4-1 (команда × диалог: нет сессии, `app/menu`, якорь, якорь с вводом, `questionnaire/fill`, `app/invite`); регистр и `@бот`; «любой `/start` — беседе». Удалить «параметр не по формату — старому» и разбор `LINK_CODE` (сквозное — `courses-bridge.e2e` `/start <код>`). Оставить: нажатия, текст, `/study*`, группы, ключи очереди |
| `bridge/bot-dispatcher.test.ts` | 3 | `/start` как «старая» команда → `/persona`; остальное оставить |
| `bridge/bridge.const.test.ts` | 0 | оставить |
| `bridge/legacy-exits.test.ts` | 11 | удалить «`mainMenu`»×10 и «`study`» (покрыто `bridge.const.test.ts` + мир «в меню»); оставить `questionnaire`, `sent/updated`, схема, чужой экран; +1 «`mainMenu` не принят» |
| `bridge/school-bridge-controller.test.ts` | 1 | удалить `menuButtons` (:41); добавить `bridge:menu`; `hold`, `open`, `/link` оставить |
| `bridge/{course,learning,mentor,peer-review}-bridge-controller.test.ts` | 15 | удалить блоки `menuButtons`: доступность дверей — scode `home`, Ф3 и миры `open-school-bot-home/-reviews`; приём старых кодов — тесты остаются |
| `bridge/transition-bridge.test.ts` | 1 | «`/start` — старому» (:110) → «беседе» |
| `bridge/transition-bridge-story.test.ts` | 14 | перестроить на базу «меню беседы»; удалить «сдвиг штампа: кнопка прежнего меню…» (:85, :112 — часть), «текст при живом меню — подсказка старого» (:174; покрыто сессией `app/menu` в мире Р4-13). Каждое удаление — строкой «что защищал → где покрыто» |
| `ui/open-school-bot.ui-app.test.ts` | 1 | удалить «`after` в исходе не задан» (:30-34) |
| `infra/bot-command-menu.test.ts` | 1 | переписать: «снимает область `default`», «сбой — warn без текста»; список команд → тест `publishMenu` |
| `ui/telegram-guests*.test.ts` | 0 | +1 тест (строка 8); шапка `:9-10` — править |
| `core/ui-app.test.ts` | 0 | `app:main-menu`/`app:help`/delegate (:393,:408,:418,:532,:551,:567) → делегат на `school:bridge:menu`; `/cancel` (:227,:268) → делегат меню; +1 «`/help` без описаний — без «Вот что я умею»»; удалить `handleMessengerEvent` (:600,:627; покрыто `telegram-guests.community.test.ts:167,239`) и `/log_level` (:361,:376). `/start`-тесты — до Ф5 |
| `controllers/app/app-controller.test.ts` | 0 | удалить `/log_level` (:43-109) — перенесены |
| `tests/e2e/main-menu.e2e.test.ts` | 3 | удалить «состав меню гостя» (:74), «`/help` … `menuButtons`» (:152,:166), P1-24…27 (`/log_level`); остальное — Ф5 |
| `tests/e2e/mentor-bridge.e2e.test.ts` | 6 | удалить «кнопка меню «🛠️ Менторинг» по ролям»; «сессия со старым путём `mentor/*`» переписать по Р4-1. **Добавить из хвоста Ф3:** админ вне списка школы по старому коду `mentor:create-stream:start` → мастер беседы → отказ UC (не укладывается в ≈40 строк — «открыт мастер, UC не вызван» и запись в отчёт) |
| `tests/e2e/peer-review-bridge.e2e.test.ts` | 13 | вход в хаб — через старый код `peer-review:my-reviews:hub` (`pressLegacy`) вместо `/start` + «💬 Отзывы»; «кнопка меню «💬 Отзывы» — только при живых кампаниях» удалить (дверь — Ф3); «`/start` на экране ввода» — `/start` → меню беседы, черновик отложен; П-55 «`/cancel` — главное меню старого» → `/cancel` беседе |
| `tests/e2e/{courses-bridge,school,streams-enroll,learning-bridge,study-hub}.e2e.test.ts` | ≈10 | переписать входы и ожидания: меню — беседа, «↩️ Главное меню» → меню беседы, `/link` на старой сессии → беседе; «`/help` перечисляет «Моя учёба»» (`study-hub`) удалить |
| `tests/e2e/{transport,guest-registration}`, `tests/helpers/{legacy-school-hub,test-bot-transport}*` | 0 | не трогать (Ф5) |
| прочие e2e на `BridgeWorld` | 0 | оставить |

Ожидаемый баланс — удалений ≈ 55-65, новых ≈ 40-55, переписанных ≈ 45; число тестов к базе (после слияния `main`) **−10…−25**; рост без нового поведения объяснять.

## Тесты (red; `dmg-test-designer`, Sonnet `high`)

Образцы — S5 спайка, `open-school-bot-reviews.test.ts` (Ф3), `BridgeWorld` (`plantLegacyScreen`, `saveSession`). Без `data/`.
1. **`UpdateRoutes` (юнит):** таблица Р4-1; предикат «анкета жива» (`questionnaire/*` — жива; `app/invite`, `app/menu`, якоря — нет); регистр и `@бот`; `/study abc` — старому.
2. **`/start` на `BridgeWorld`:** новый человек (tg 424242) — гость зарегистрирован (имя, ник), меню беседы, путь `school/bridge`, лог пуст; повтор `update_id` ничего не дублирует; `/help` новым человеком тоже регистрирует.
3. **`/start` при живой анкете (S5, пять сценариев):** путь `school/bridge` без `input`, клавиатура анкеты погашена; следующий текст — беседе; кнопка старого экрана анкеты — «Экран устарел»; домен анкеты не тронут.
4. **`/help`, `/cancel`, `/link`, `/back`:** без анкеты — беседе; при `questionnaire/*` — старому: `/help` — общий справочник без «Вот что я умею», `/cancel` — подтверждение анкеты.
5. **`app:main-menu`, `app:help`:** из экрана анкеты («⬅️ Меню») и из старой сессии `app/menu` → меню беседы, путь `school/bridge`, ввод снят; `/cancel` анкеты без экрана-ответа → меню беседы.
6. **«Меню» из модулей (мир):** с 3-4 экранов разных модулей «↩️ Главное меню» → меню беседы с заметкой «Открываю главное меню.»; «В мою учёбу» с «Вы записаны» → «Моя учёба». Не перечислять все 13 экранов (TST-09).
7. **Старые сессии:** `app/menu` + кнопки `school:hub:open`, `course:course-catalog:list`, `learning:hub:my-study`, `mentor:my-streams:list`, `peer-review:my-reviews:hub` → экраны беседы; `app/invite` + `/start`; `mentor/*`, `learning/hub`, `school/hub` — `/cancel`, `/help`, `/link`; без падения, лог без `telegramId`/текстов.
8. **`LogLevelCommand`:** не-админ — тишина и команда не идёт дальше; админ без аргумента, с уровнем, с неизвестным, с `constructor`/`__proto__`; не личный чат — игнор; `@бот`; сбой отправки — запись без текста ошибки. **`parseLogLevel`:** `constructor`, `__proto__`, `toString` → `undefined`.
9. **Меню команд:** `publishMenu` (пять команд, порядок `start, study, cancel, help, link`); снятие области `default` — один вызов, сбой — `warn` без текста.
10. **`TelegramGuests`:** сбой поиска (не `NOT_FOUND`) — `error`, без броска, регистрации нет.
11. **Паритет роутера и `TelegramSignals`:** `/START`, `/Help@бот`, `/start@бот x y` — беседе в мосте и обработаны беседой.

## Внешние зависимости

- `dmg-ui` (без правок): `TelegramMenu`, `TelegramSignals`, `after: 'home'` (`conversation-screens.ts:253-263`), `MemoryBotApi`/`TestUpdates`. `BotApi` без `deleteMyCommands` — снятие `default` остаётся на `grammy`-порте (`CommandMenuApi`).
- `dmg-core`: `RegisterGuestUcDef`, `GetUserByTelegramIdUcDef` (через `TelegramGuests`); чужие контракты не меняются; новых `dependsOn` нет (D-41).
- `@u7-scl/assembly`: `parseLogLevel`, `Logger.setLogLevel`; `loadConfig().adminTelegramIds`.

## Что передаётся в Ф5 (явно)

- `ui-app.ts`: `/start` (`#commandStart`), `#welcomeScreen`, `#toKeyboard`, `collectMenuButtons`, источник описаний `#commonHelpScreen`, `menuPath` и якорь `app/menu`, `/help`-ветка по `contextHelp`, вызовы `ensureRegisteredGuest`.
- `ensure-registered.ts` + тест, `DEFAULT_GUEST_NAME`, `user-api.test-kit.ts` (если без потребителей).
- `AppController` целиком, плумбинг `adminTelegramIds` (`create-ui-app.ts:40,114`, `U7BotUiAppResolve`, `main.ts`), поля `UiAppBundle`.
- `core/u7-menu.ts`, `menuButtons` у `U7BotController`/`U7BotUiStory`, `priority`, `MenuButton`.
- `LegacySchoolHub`, e2e `main-menu` (остаток), `transport`, `guest-registration`, `collectMainMenu` в `test-bot-transport.ts`.
- `Handoffs.toOpenSchool` без адреса **остаётся** (П-1 — прод-вызов из моста `school`); хвост Ф2 закрыт.
- Grep-критерий 6 spec целиком; C-DEBT-60 по правленым файлам.

## Для `dmg-data-keeper` (по схеме и фикстурам; живые данные не читать)

1. `data/bot/sessions.json`: схема `DialogStateSchema` (`json-bot-session-repo.ts:50-62`); виды `dialog.path` из кода (`app/menu`, `app/invite`, `questionnaire/*`, `*/bridge`, старые `school/hub`, `learning/hub`, `mentor/*`) — для каждого, что делает человек после Ф4 (`/start`, `/help`, `/cancel`, текст, старые кнопки): без падения, без потери данных. В анкете каждый ответ уже сохранён UC (`fill.story.ts:270-283`), потеря при `/start` — только курсор `input.context`; возобновление — `#handleResume`.
2. `data/conversations/open-school-bot/<sha>.json`: смена `after`, текстов выходов и точек входа не ломает восстановление снимка; ссылка `[ссылка не найдена] → start` ведёт в меню.
3. `data/links/open-school-bot/<код>.json`: адреса экранов открываются; `/link` на меню отдаёт ссылку.
4. `short-ids.json`, `data/oplog`, `data/replay`: не затронуты. Вердикт — в отчёт; данные не менять.

## Для `dmg-security-auditor`

1. **Маршрутизация (`UpdateRoutes`, `BotDispatcher`):** паритет разбора команд с `TelegramSignals` (регистр, `@бот`, аргументы, перевод строки, `/start x y`); предикат «анкета жива» — только по серверной сессии; нельзя обойти (`callback_data`, группы, подмена dev); `/start` при живой анкете — ввод анкеты не уходит в беседу; `/start` во время ввода отзыва — черновик не отправляется; передача `menu` берёт собеседника из актора старой сессии, а не из данных кнопки; крафт `school:bridge:menu` — только свой чат.
2. **Регистрация гостя:** от имени `botAdminUuid`, роль только `GUEST`; расширение (строка 3) — нет ли способа зарегистрировать чужого; боты исключены; сужение (строки 11, 14) не открывает дыры; сбой не бросает и не пишет данные.
3. **`/log_level`:** админ только по `adminTelegramIds` и личному чату; не-админ — молчание без побочных эффектов; обработчик до диспетчера и не обходится; уровень строго из списка; ответ без `parse_mode`; лог без `telegramId` и текстов; повторная доставка идемпотентна.
4. **Доступность дверей:** снятие `menuButtons` моста `mentor` не оставило пути к «Мои потоки» по старому коду для человека без права (кнопка скрыта, защита — Policy UC, D-UI-29).
5. Находки `error` — закрыть до ревью.

## Открытые вопросы

Нурболату — **нет**. Оркестратору — О-1…О-3, решены в приёмке.

## Правила (ID `rules.md`)

TG-03…TG-06, UI-03/24/25/36/37, UI-35, CH-01; ERR-01, ERR-07; ARC-14; NM-01 (`log-level-command.ts`, типы — `*.types.ts`); TST-05, TST-08, TST-09; D-UI-29, D-UI-96, D-UI-107, D-UI-127; D-41, D-OS-7, C-DEBT-65, T-DEBT-16, T-DEBT-18, C-DEBT-58.

## Критерии приёмки

1. `bun run check` зелёный; граф без нарушений: ≈ +1 ребро `redirects` к базе (прототип: 572/955 → 572/956), расхождение объяснить.
2. `bridge.const.test.ts` зелёный; `LEGACY_EXIT_CODES` — один ключ (`CourseWish` → `questionnaire`) (spec 4); `grep -rn "toMainMenu\|toStudy\|MENTOR_CODES\|LEARNING_CODES" R:src` пуст.
3. `grep -rn "after: 'home'" platform/ui/src --include=*.story.ts` — 12 сторис; `grep -rn "Человек вернулся в главное меню" platform/ui/src` пуст.
4. `grep -rn "menuButtons\|_BRIDGE_MENU_BUTTON" R:src/bridge` пуст.
5. `grep -n "LINK_CODE\|LINK_KEYS" R:src/bridge/update-routes.ts` пуст; таблица Р4-1 закреплена тестом; сценарии 2-5 «Тестов» зелёные (spec 1, 4, 5).
6. `grep -rn "override async handleMessengerEvent" R:src/core/ui-app.ts` пуст; `grep -rn "log_level" R:src` — только `infra/log-level-command*` и тесты; `grep -rn "ensureRegisteredGuest" R:src` — только `core/ui-app.ts` (`#commandStart`) и `ensure-registered*` (Ф5).
7. `/log_level`: админ — три ответа, не-админ — тишина; меню команд — пять команд, область `default` снята (тесты).
8. `git diff --stat -- '*.snap'` пуст; число тестов к базе в пределах −10…−25 (иное — объяснить); каждое удаление — строка «что защищал → где покрыто» в отчёте и `summary.md`.
9. Границы: `git diff --name-only` — только файлы «Границ»; `grep -rnE "legacy-ui|MdText|AsyncLocalStorage|init\(resolve|[A-Za-z]!:"` по новым файлам пуст; `data/` не тронут.
10. Вердикты `dmg-data-keeper` и `dmg-security-auditor` записаны, находок `error` нет; строка расхода — «Пилот ролей» `summary.md`.

## Риски

- **Один коммит сторис + таблицы:** промежуточное состояние красное по `bridge.const.test.ts` и ломает «Меню» (выход станет `back`).
- **Переписывание ≈80 красных:** мировые тесты зависят от того, как `BridgeWorld` отдаёт правку сообщения вместо нового; два красных круга по одной причине — шаг на Sonnet.
- **Анкета посреди `/start`:** теряется только курсор ввода, ответы сохранены UC (data-keeper).
- **Общая справка без экрана** — О-2.
- **Старые сообщения прошлых версий:** кнопки меню прошлых версий работают через мосты, `app:*` — через мост `school`; текст при `app/menu` — «работаю с кнопками».
- **Dev-оператор `/log_level`:** должен быть в `ADMIN_TELEGRAM_IDS`.

## Прототип брифа (scratchpad; код выброшен)

Копия `git archive HEAD` + `node_modules` в scratchpad; основное дерево и `data/` не тронуты. Правки: `after: 'home'` ×12 и `study`; таблицы `bridge.const.ts`; новое правило команд; `via: 'menu'`; снятие `menuButtons` ×5. Итог: `arch:check` — 0 нарушений; `graph` — 572 узла, 956 рёбер; `bun test frontend platform scripts` — 3621 pass; `bun test runners/u7-bot` — 2016 тестов, 80 красных (61 — маршрутизация/выходы, 19 — `menuButtons`). Запуском проверено: `/help` без экрана — общая справка из шести корней; `/cancel` без экрана — тишина, на живом меню — меню заново; `/link` на меню — «Ссылки здесь не выдаются.» (мир без хранилища ссылок); `parseLogLevel('constructor')` — функция.

Сомнение: `dmg-ui:chat-ui/src/conversation/conversation-replies.ts:161` → текст выхода для человека берётся из `label`+`description`, а `description` пишется «для программиста» → поле выхода «для человека» (`hint`) → выгода: Р4-5 не подменяет назначение полей; цена: аддитивная правка пакета (повтор сомнения Ф1; хвост приёмки).
Сомнение: `dmg-ui:core/src/runtime/screen-help.ts:64` → общая справка без `access` показывает инструменты уведомлений всем ролям → фильтр общей справки или `access` у сторис → выгода: `/help` вне экрана полезна по ролям; цена: правка пакета или шесть объявлений `access` (DEBT-UI-53).
Навигация: «как команда беседы приходит из апдейта (регистр, `@бот`, аргументы)» → в оглавлении гайдов нет; нашёл чтением `dmg-ui:tg-bot/src/updates/telegram-signals.ts`. «Что отвечает беседа на `/cancel` вне ввода» → чтением `conversation-input.ts:242`, не в гайде.

## Приёмка брифа (оркестратор, Opus, 2026-12-07)

Бриф принят с правками:

- **П-1 (Р4-7, упрощение).** Живой источник `app:main-menu` — только «⬅️ Меню» анкеты (`u7-bot-ui-story.ts:101`, `u7-bot-controller.ts:27`); `app:help` даёт лишь «❓ Помощь» старого меню — после Ф4 только кнопки прошлых сообщений. Новая передача «справка» (`Handoff`, ветка диспетчера, `OpenSchoolBot.help`, `Pick` портов) — лишняя поверхность на границе доверия ради редкого нажатия. Решение: `app:main-menu` и `app:help` → `school:bridge:menu` → меню беседы (на нём «❓ Помощь»). Spec Р-6 поправлен. Переиграть — дёшево (передача `help` по образцу `menu`).
- **П-2 (О-1).** Правка в одном месте: `parseLogLevel` берёт только собственные ключи карты (`Object.hasOwn`) + тест; `LogLevelCommand` пользуется им, своей копии списка не держит. Шаг логики (Sonnet), в границах Ф4.
- **О-2** — вариант А: принять; хвост — `discussion.md` `dmg-ui` (фильтр общей справки / `access` у сторис-инструментов), Ф7.
- **О-3 / Расхождение 1** — Р-5 и критерий 5 spec поправлены сейчас (вход red): вне ввода `/cancel` показывает экран заново, без живого экрана — тишина.
- **Сомнения и навигация отчёта** — хвосты приёмки трека (поле выхода для человека — уже записано в Ф1; оглавление гайдов `dmg-ui`: разбор команд, `/cancel` вне ввода).
- **База числа тестов** — после слияния `main` в ветку (правило `workflow.md` «Трек в отдельной ветке»), до red.

## Отчёты ролей (сжато, оркестратор)

### Red (`dmg-test-designer`, Sonnet `high`)

Принят оркестратором (Opus): прогон `bun test runners/u7-bot runners/assembly` — 2099 pass, 69 fail, 1 error (нет модуля `./log-level-command`), совпадает с отчётом; прод-код не тронут, пробных файлов нет. База u7-bot до правок — 2019 pass.

- **Новые:** `tests/e2e/entry-bridge.e2e.test.ts` (п. 2–7, 11: `/start` новым человеком, анкета S5, команды с анкетой и без, `app:*`, выходы модулей, старые сессии, паритет `TelegramSignals`); `src/infra/log-level-command.test.ts` (п. 8); `runners/assembly/src/logger.test.ts` (`parseLogLevel`); `open-school-bot-story.test.ts` (`publishMenu`); `bot-command-menu.test.ts` (`clear`); `school-bridge-controller.test.ts` (`bridge:menu` без адреса); `legacy-exits.test.ts` («mainMenu и study не приняты»); `telegram-guests.test.ts` (строка 8 — характеризация, зелёная); `streams-create.e2e.test.ts` — хвост Ф3: админ вне списка школы по `mentor:create-stream:start` → мастер → отказ UC (характеризация, зелёная; полный сценарий, ≈20 строк).
- **Переписаны:** `update-routes.test.ts` (таблица Р4-1 через `owner()`), `ui-app.test.ts` (`app:*`, `/cancel` → `bridge:menu`; «`/help` без описаний»), `transition-bridge(-story).test.ts`, `bot-dispatcher.test.ts`, e2e `school`, `courses-bridge`, `streams-enroll`, `study-hub`, `learning-bridge`, `mentor-bridge` (сессии `mentor/*`), `peer-review-bridge` (вход через старый код хаба).
- **Удалено red-автором** (отменённое поведение, к удаляемому коду не привязано): `open-school-bot.ui-app.test.ts` «`after` в исходе не задан» → `bridge.const.test.ts`, `entry-bridge` «выходы модулей»; `update-routes.test.ts` — разбор `LINK_CODE`/ключей, «параметр не по формату», «команды — старому при любом диалоге», четыре `/link`/`/cancel` на якоре → таблица Р4-1, сквозное `/start <код>` — `courses-bridge`; `transition-bridge-story.test.ts` — «туда: меню погашено маркером», «обратно … погашен строкой выбора», «сдвиг штампа: кнопка прежнего меню», «/cancel — короткое меню» → `entry-bridge`, `school.e2e`; `study-hub.e2e` «`/help` перечисляет «Моя учёба»» → `open-school-bot-home.test.ts`.
- **Удаления для авторов** (вместе с кодом) — список в промпте механики `mm-F4-mech` (E) и шаге логики (`/log_level` в `ui-app.test.ts`, `app-controller.test.ts`, e2e P1-24…27; `handleMessengerEvent` в `ui-app.test.ts`).
- **API, принятые red** (автор логики принимает или эскалирует): `new LogLevelCommand({ adminTelegramIds, logger }).install(bot)`; `BotCommandMenu.clear()`; `OpenSchoolBot.publishMenu()`; мост `school` принимает `bridge:menu`.

Решения оркестратора по сомнениям red:
- **Мировые тесты держатся на непроверенном поведении беседы** (правка меню на месте, заметка выхода, гашение клавиатуры анкеты, тишина `/cancel` без экрана) — принято: проверяет реализация; неверное ожидание — эскалация автора, правка тем же агентом.
- **`/cancel` при старой сессии `peer-review/campaign` с вводом** (до перевода `peer-review`): беседа молчит, ввод старого висит — вопрос `dmg-data-keeper` (есть ли такие сессии по схеме и что видит человек); до его вердикта принимаем как в брифе.

### Механика A (flash, `mm-F4-mech`, $0.148, 85 ходов, 0 кругов)

Принята оркестратором: `after: 'home'` — 12 сторис, `study` → `StudyHubScreenDef.at({})`; тексты 13 `exits.mainMenu` и `exits.study`; `LEGACY_EXIT_CODES` — только `CourseWish`; `CONVERSATION_EXITS` +13; `toMainMenu`/`toStudy`, `LEARNING_CODES`/`MENTOR_CODES`, `menuButtons` и `*_BRIDGE_MENU_BUTTON` пяти мостов удалены; удаления E — по списку промпта (строки «что защищал → где покрыто» — в итоге фазы). Граф — 575 узлов, 956 рёбер; `arch:check` 0; снимки не менялись. Промежуточно 137 красных + 1 error: сверх red — e2e, идущие `/start` → кнопка моста в старом меню (`stream-lifecycle`, `streams-*`, `mentoring`, `learning-*`): кнопок мостов уже нет, а `/start` ещё у старого — зеленеют с шагом логики. Отклонение: пути четырёх экранов в брифе неточны (`review-hub` — `peer-review/write-reviews/`, `study-progress` — `learning/shared/` и др.) — без последствий.

### Логика (`dmg-ui-author`, Sonnet)

`UpdateRoutes` по Р4-1…Р4-3 (`QUESTIONNAIRE_PATH`); `via: 'menu'`, `OPEN_SCHOOL_BOT_RESERVED_COMMANDS`; `SCHOOL_BRIDGE_ANCHOR.menu` → `Handoffs.toOpenSchool(peer)`; `U7BotUiApp`: `app:*` и `/cancel` без экрана → `school:bridge:menu` (сначала `reopen` меню `app/menu` для ответа стори с экраном), `#shortMenuScreen` и `handleMessengerEvent` удалены, «Вот что я умею:» — только при описаниях; `parseLogLevel` — `Object.hasOwn`; `LogLevelCommand` (`infra/`, до `bridge.install`; не личный чат — `next()`; параметр `AppController` сохранён как `_adminTelegramIds` до Ф5); `publishMenu` + `BotCommandMenu.clear()`. Удалены: `/log_level` в `ui-app.test.ts` (2), `app-controller.test.ts` (4), e2e P1-24…27 → `log-level-command.test.ts`; `handleMessengerEvent` в `ui-app.test.ts` (2) → `telegram-guests.community.test.ts:167,239`.

Эскалации, решены оркестратором:
- **ARC-12 C-DEBT-58** (`telegram-guests.ts`, `bot-command-menu{,.types}.ts` больше не долг) — строки «Места» сняты в `conductor/debt/code.md`, там же убрано «в боте `/start` держит старый механизм»; остальной текст записи — Ф7 (ФР-10).
- **4 e2e старого тестового мира** (нет моста `school` → делегат отвечает «Неизвестная команда»; бриф их не назвал; автору правку отклонил классификатор прав) — с разрешения Нурболата (терминал) правил оркестратор: удалены `main-menu.e2e` «P1-09: /cancel вне диалога — короткое меню» (→ `ui-app.test.ts` «/cancel … через мост school», `entry-bridge.e2e` п. 5) и «app:help возвращает инструкцию» (→ `ui-app.test.ts` `app:help` → `bridge:menu`, `entry-bridge.e2e` п. 5); `transport.e2e` P1-35 — без части `/log_level` (→ `log-level-command.test.ts` «@бот»); `questionnaire-ux.e2e` P7-44 — без ожидания «❓ Помощь» короткого меню (короткого меню нет).

Гейт оркестратора: `agent-gate` зелёный; `bun run check` — 6886 pass, 0 fail, 311 снимков (база 6895: −9 — на один меньше ожидания брифа: red добавил больше тестов, чем оценил прототип); граф 575/956; grep-критерии 2–6, 8, 9 выполнены (`log_level` и `ensureRegisteredGuest` вне названных файлов — только комментарии плумбинга Ф5 и тест-кит).

### `dmg-data-keeper` (flash, `mm-F4-data`, $0.097)

Вердикт: **безопасно**, миграция не нужна, резервная копия — только по правилу выкатки. Сессии `data/bot`: схема прежняя, ни один путь не падает; анкета при `/start` теряет только курсор `input.context` (ответы сохранены UC, `fill.story.ts:273-283`, тест `entry-bridge.e2e`). Снимки `data/conversations/`: `version: 2`, имена экранов, действий и выходов не менялись. Ссылки `data/links/`: формат и адреса прежние, ссылка без цели → меню. `short-ids`, `oplog`, `replay` не затронуты; капсула 0.5.0 читается кодом фазы (41 pass). **Риск UX (не блокер):** протухшая сессия не из анкеты с `input` (`peer-review/campaign`, `stream/view-stream`) — `/cancel` уходит беседе (тишина или экран заново), `input` остаётся до `/start` или кнопки; текст — отказ старого, записи нет. Решение оркестратора: принять; тест закрепляет состояние (правка по ревью, B); строка в C-DEBT-58 — Ф7. Эскалация «посчитать такие сессии на проде» не нужна: число решения не меняет.

### `dmg-security-auditor` (Opus)

Находок `error` нет. **warn:** регулярка `COMMAND` (`update-routes.ts:7`) отделяет аргументы только пробелом — `/start⏎x`, `/help⏎x`, `/start⇥x` уходят старому, достижимы `#commandStart`, `ensureRegisteredGuest` и лог с `telegramId` (злоупотребления нет — только своя сессия). info: текст `/start` без сущности `bot_command` роутер считает командой (пакет — текстом); `/log_level` повтором `update_id` — второй ответ (идемпотентно). Пункты 2–5 (мост `bridge:menu` — собеседник из актора; регистрация гостя; `/log_level` до диспетчера, только личный чат, `Object.hasOwn`, без `parse_mode` и данных; доступность — Policy UC) — без находок.

### Ревью (`dmg-reviewer`, Opus `high`)

Замечаний `error` нет; Р4-1…Р4-14 с П-1, П-2 выполнены, ослабленных проверок нет, 4 e2e оркестратора и сужение C-DEBT-58 — корректны. Решения оркестратора:
1. (warning) регулярка команд — то же, что у аудита: разделитель `\s` + тесты `\n`, `\t` → правка (A). Разбор по сущности `bot_command` (одна правда с пакетом) — хвост приёмки (`DISC-OS` / `discussion.md` `dmg-ui`: экспорт разбора команды).
2. (warning) П-55 протухший ввод — вариант (а): тест закрепляет «ввод остаётся, `/start` снимает» (B); расширение Р4-2 не берём — вердикт data-keeper.
3. (warning, TST-08) дубли сессий `mentor/*`, `/link` в `courses`/`learning` — удалить, путь `mentor/*` — в `entry-bridge` (C).
4. устаревшие комментарии `create-ui-app.ts:72`, `u7-bot-app-meta.ts:10,17,25` — правка (F).
5, 7, 8, 9, 11, 12 (info) — правка (F, D, E).
6. (info) `publishMenu` «не бросают» — оставить: `main.ts` зовёт без `try`.
10. (info) P7-44 — без правки.
13. Документы прежнего положения (`frontend.md` §4, `ui/{bot-controller,bot-ui-story,bot-architecture,controller-to-dmg-ui}.md`, `runners/u7-bot/README.md`) — список Ф7.
