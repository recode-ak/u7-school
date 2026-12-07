# Бриф Ф5: `main-menu-dmg-ui_20261207` — снятие старого меню

Режим — «По образцу, механика по списку» ([phase-modes.md](../../../architecture/phase-modes.md)): удаление — flash строго по таблицам, до него пересмотр тестов (`dmg-test-designer`). Черновик: `dmg-tech-lead` (Sonnet `high`), 2026-12-07; приёмка — Opus, раздел «Приёмка брифа» в конце (**решения приёмки сильнее текста выше**). Spec — [../spec.md](../spec.md) (ФР-7, Р-8, Р-9, критерий 6), план — [../plan.md](../plan.md); плюс T-DEBT-16, T-DEBT-18, C-DEBT-60. Вход — [f4-entry.md](./f4-entry.md) («Что передаётся в Ф5», «Отчёты ролей»), [f1-spike.md](./f1-spike.md) (Р-9). Номера строк — HEAD `5e790d7`. Сокращение: `R:` = `runners/u7-bot/`.

## Расхождения spec/plan с кодом

1. **Радиус удаления шире, чем в ФР-7/plan.** Кроме `main-menu`, `transport`, `guest-registration` старый `/start` и `AppController` используют как «открывалку стенда» ещё пять e2e и тест хелпера: `questionnaire-events` (:24, :335-338, :581), `questionnaire-ux` (:25, :70, :327, `startMenu` ×17), `ui-errors` (:18, :153, `startMenu` ×7), `update-replay` (:17, :103, :111), `wish-questionnaire` (:20, :57-60, :332), `tests/helpers/test-bot-transport.test.ts`. Они проверяют анкету и транспорт и остаются. Без `/start` в `U7BotUiApp` стенд ломается: `pressRaw`/`press` требуют открытый экран со штампом (`test-bot-transport.ts:688-696`). Решение — Р5-1.
2. **«Переписать на беседу» (plan, шаг red) — переписывать нечего.** Все сценарии `main-menu` и `guest-registration` уже покрыты на беседе (таблица TST-08). Работа red — стенд, `ui-app.test.ts`, `create-ui-app.test.ts`, `u7-bot-ui-story.test.ts`, перенос P8-31.
3. **`BotCommandMenu` (Р-9) — в Ф5 нечего решать.** В Ф4 класс урезан до `clear()` (`R:src/infra/bot-command-menu.ts`), `main.ts:166` вызывает его, `TelegramMenu` — `OpenSchoolBot.publishMenu` (`main.ts:193`). Остаётся.
4. **Регистрация по событиям групп (Р-8)** ушла в Ф4 (`handleMessengerEvent` удалён). В Ф5 — только `ensure-registered.ts` и его вызов в `#commandStart`.
5. **`U7BotUiStory.handleCommand` `case 'start'` (`u7-bot-ui-story.ts:203-206`)** — бросающий сторож «`/start` обрабатывает uiApp»; после снятия `#commandStart` — ложь в тексте и исключение на краевом вводе (Р5-3).
6. **Мёртвые за `/start` поля:** `U7BotUiStory.contextHelp` (прод-реализаций нет, переопределён только в тестах: `ui-app.test.ts:70`, `u7-bot-ui-story.test.ts:249`); `U7BotUiStory.zone`/`#zone` (читают только `formatDate`/`formatTime`); `core/user-api.test-kit.ts` (потребители — `ensure-registered.test.ts`, `ui-app.test.ts:20`); `U7BotUiAppResolve.adminTelegramIds` (`u7-bot-app-meta.ts:128-129`).
7. **Документы вне путей среза ссылаются на удаляемое:** `conductor/architecture/ui/bot-controller.md:28` (AppController, путь файла), `bot-ui-story.md:149` (путь `app-controller.test.ts`). Устаревшие описания `menuButtons`: `bot-controller.md:64`, `bot-ui-story.md:135`, `bot-architecture.md:74,89,102,214`, `controller-to-dmg-ui.md:114`. Решение — «Приёмка брифа».

## Границы

**Меняем:** `R:src/{create-ui-app.ts,main.ts,ensure-registered*.ts}`, `R:src/core/*`, `R:src/controllers/app/*`, `R:src/shared/string-utility*`, комментарии `R:src/ui/telegram-guests{,.test}.ts`, `R:tests/**` (по таблицам).

**Не трогаем:**
- `data/`, `platform/`, `backend/`, `frontend/`, `scripts/`, `conductor/` (правки `conductor/` — оркестратор);
- `R:src/bridge/**` (кроме проверки сохранности), `R:src/ui/**` (кроме двух комментариев), `R:src/legacy-ui/**`, `R:src/controllers/questionnaire/**`, `R:src/controllers/shared/**`;
- `R:src/infra/**` (правок нет; `bot-command-menu*` остаётся);
- `R:src/shared/app-codes.ts` — `APP_CODES.{mainMenu,help}` и `APP_DIALOG_PATHS.{menu,invite}` остаются (перехват в `dispatch`, якорь `/cancel`, `invite`);
- `R:src/core/{dispatch-uc,u7-bot-app-meta (кроме строки adminTelegramIds и комментария),visitor-id}*`.

## Решения брифа

| # | Решение | Альтернатива / почему |
|---|---|---|
| Р5-1 | **Стенд старого мира получает собственный `/start`-заглушку в `tests/helpers/test-bot-transport.ts`** (образец — `InvUiApp` в `bot-transport.test.ts:1620-1645`). Подкласс `ExposedMenuUiApp` → `StandUiApp`: `collectMainMenu` убрать; переопределить `handleCommand` для `start` → `enterDialog(session, tgId, this.menuPath, 'reopen')` + экран «стенд» с клавиатурой. Кнопки — параметр стенда `startButtons` (по умолчанию одна инертная, чтобы был штамп). Путь диалога остаётся `app/menu` (P7-44 ждёт его). | Переделать ~35 вызовов `startMenu`/`handleStart` на открытие экрана другим способом — дороже и не приносит покрытия. Заглушка живёт до снятия моста (C-DEBT-58). |
| Р5-2 | **`waiting-input.story.ts`:** убрать `override menuButtons` и импорт `MenuButton`. Вход в тестовую сторис — через `startButtons` стенда с кодом `waiting-input:input:start` и текстом `WAITING_INPUT_BUTTON`. Потребитель после удаления `transport.e2e` — один `questionnaire-ux.e2e.test.ts` (:70-72, :190-210). | — |
| Р5-3 | **`U7BotUiStory.handleCommand`: убрать `case 'start'`.** `/start` не доходит до старого механизма: `UpdateRoutes.commandOwner` (`update-routes.ts:82`) отдаёт его беседе. Краевой ввод `/start@` (без имени бота) в `COMMAND` не совпадает, а `parseCommandText` читает его как `start` и отдаёт старому; сторож тогда бросает, без сторожа — `pass` и «Неизвестная команда». | Оставить сторож и поправить текст — безвредный ответ лучше исключения. |
| Р5-4 | **Контекстная справка (`contextHelp`) удалить:** `U7BotUiStory.contextHelp` (`:189-194`), `U7BotUiApp.#activeStory` (`:142-156`), ветку в `#commandHelp`, импорт `U7BotUiStory` в `ui-app.ts`. `/help` при живой анкете = общий справочник (текст «Как со мной работать…» без изменений). | Прод-реализаций нет, анкета уходит на `dmg-ui` — хук умрёт вместе с мостом. |
| Р5-5 | **Общий справочник остаётся без хвоста «Вот что я умею»**, без параметра `actor`, синхронный (`notify(this.commonHelp())`). Текст-шапка не меняется (на нём `entry-bridge.e2e.test.ts:38,341`). `/help` по-прежнему проверяет актора (`noActorResponse`). | — |
| Р5-6 | **`adminTelegramIds`:** снять `CreateUiAppOptions.adminTelegramIds` (`create-ui-app.ts:40`), строку `adminTelegramIds: options.adminTelegramIds` (`:115`), `U7BotUiAppResolve.adminTelegramIds` (`u7-bot-app-meta.ts:128-129`), аргумент в `main.ts:117`. **Остаётся** в `config.ts`, в `main.ts` (`LogLevelCommand` `:251-254`, `TelegramLogger` `:211-226`) и `infra/log-level-command*`. | Единственный читатель — `AppController` (параметр `_adminTelegramIds` не используется). |
| Р5-7 | **`UiAppBundle` сводится к `{ uiApp, resolve }`.** Поля `appController`, `schoolController`, `streamController`, `courseController`, `learningController`, `mentorController`, `questionnaireController`, `peerReviewController` — прод-потребителей нет (`main.ts` читает `uiApp`, `resolve`; `bridge-world.ts:332,356` — `bundle.uiApp`/`bundle.resolve`). `CreateUiAppOptions` остаются (входы). `new AppController()` и его место в списке контроллеров — убрать; порядок: school, stream, course, learning, mentor, questionnaire, peer-review. | — |
| Р5-8 | **`resolve.school` и `resolve.botAdminUuid` в `U7BotUiAppResolve`** после Ф5 в прод-коде никто не читает (читали `zone` и `ensureRegisteredGuest`). Не трогаем: контракт `createUiApp`, проверка админа бота, ~6 хелперов. | Решение — «Приёмка брифа». |
| Р5-9 | **`BotCommandMenu` остаётся** (Ф1, Р-9: `TelegramMenu` не снимает область `default`). | — |
| Р5-10 | **Хелперы стенда без потребителей после удаления** удалить вместе с их тестами (`test-bot-transport.test.ts` удаляется целиком). Правило для flash: метод удаляется, только если `grep -w` вне `test-bot-transport*.ts` пуст и внутренних вызовов нет. Кандидаты: `collectMainMenu` (оба), `handleHelp`, `pressWithoutDialog`, `pressUnknownShortId`, `doubleTap`, `pressConcurrently`, `waitForMessage`, `chatMember`, `myChatMember`, геттер `alerts`, функции `currentStamp`, `pressedCode`, `stampedCode`, `RecordingBotApi.failNext`/`#throwIfFailing`. Остаются: `handleStart` (заглушка), `handleCommand`, `handleCancel`, `handleCallback`, `handleMessage`, `press`, `pressRaw`, `sendText`, `dropSession`, `redeliver`, `lastUpdateId`, `screensNewFirst`, `answers`. Опция `botAdminUuid` конструктора (:231, :243) без потребителей — убрать (константа `WORLD_ADMIN_UUID` остаётся). | Сомнение — метод оставить и записать в отчёт. |

## Шаги

**1. `dmg-test-designer` (пересмотр, до удаления; всё зелёное до и после, кроме п. д):**
- а) Стенд по Р5-1/Р5-2: `test-bot-transport.ts`, `waiting-input.story.ts`; в пяти e2e (расхождение 1) убрать импорт и конструкцию `AppController` и ставшие ненужными `SCHOOL_GROUP_URL`; в `questionnaire-events.e2e.test.ts:335-336` поправить комментарий; в `wish-questionnaire.e2e.test.ts` убрать переменную `appController`. Прогнать `bun test` по этим файлам.
- б) `core/ui-app.test.ts` — по таблице ниже: `makeUiApp` без `AppController`/`userApiMock`/`adminTelegramIds`, init с `{ actorResolver, eventBus, appApi, callers, botAdminUuid, school } as never` (без `user-api.test-kit`); удалить `SCHOOL_URL`, импорты `AppController`, `MenuButton`, `userApiMock`, `userView`, `BOT_ADMIN_UUID`, `HelpStory`, `HelpController`, `MenuController`, `ExposedMenuUiApp`.
- в) `core/u7-bot-ui-story.test.ts` и `create-ui-app.test.ts` — по таблице.
- г) `src/infra/bot-transport.test.ts` — **+1 тест** (перенос P8-31): `handleMessage`/`handleCommand` со слэш-текстом `/` и `/@bot` — `uiApp.handleCommand` не вызывается, ничего не отправляется (ранний `return` в `bot-transport.ts:228` сейчас не покрыт; разбор — `:1265-1267`).
- д) Красный шаг (единственные тесты, падающие по существу до удаления): `create-ui-app.test.ts` — порядок контроллеров без `app` (:232), состав `UiAppBundle` без полей контроллеров (проверки через `uiApp.getController('school'|'peer-review'|'learning'|'mentor'|'stream')` вместо `bundle.xController`).
- е) Отчёт: итоговая таблица TST-08 с фактическими номерами.

**2. flash (удаление строго по таблицам; порядок: тесты → прод-код → прогон):**
- 2.1. Целые файлы (таблица «Удалить файлы»).
- 2.2. Правки файлов (таблица «Правки части»).
- 2.3. Комментарии (CODE-04: упоминания `/start`, `welcome`, `menuButtons`, `ensureRegisteredGuest`, «экс-ветки AppController», «до снятия старого меню» в правленых файлах — удалить или переписать).
- 2.4. Прогон: `bun run lint`, `bun run tslint`, `bun test runners/u7-bot`, затем grep-критерии.

**3. Ревью (Opus):** таблица TST-08, сохранность моста анкеты, C-DEBT-60, висячие импорты.

## Было → станет

### Удалить файлы целиком (flash)

| Файл | Строки / тестов | Причина |
|---|---|---|
| `R:src/controllers/app/app-controller.ts` | 51 | ФР-7 |
| `R:src/controllers/app/app-controller.test.ts` | 3 теста | TST-08; каталог `controllers/app/` исчезает |
| `R:src/core/u7-menu.ts` | 28 | `MenuButton`/`CbMenuButton`/`UrlMenuButton` — нет потребителей после Р5-2 |
| `R:src/ensure-registered.ts` | 60 | Р-8, T-DEBT-16 |
| `R:src/ensure-registered.test.ts` | 9 тестов | T-DEBT-16 |
| `R:src/core/user-api.test-kit.ts` | — | потребители удалены/переписаны |
| `R:src/core/u7-bot-controller.test.ts` | 5 тестов (весь файл — `menuButtons`) | отменено |
| `R:src/shared/string-utility.ts` + `.test.ts` | 3 теста | мёртвый код |
| `R:tests/helpers/legacy-school-hub.ts` | 47 | T-DEBT-18 |
| `R:tests/e2e/main-menu.e2e.test.ts` | 10 тестов | TST-08 |
| `R:tests/e2e/guest-registration.e2e.test.ts` | 2 теста | TST-08 |
| `R:tests/e2e/transport.e2e.test.ts` | 21 тест (18 + цикл ×3) | TST-08 |
| `R:tests/helpers/test-bot-transport.test.ts` | 17 тестов | тест фикстуры (TST-09); потребители хелперов уходят |

### Правки части (flash, прод-код)

| Файл | Удалить | Оставить / изменить |
|---|---|---|
| `core/ui-app.ts` | импорты `getGlobalLogger`, `Logger` (:1), `DEFAULT_GUEST_NAME`, `ensureRegisteredGuest` (:3-6), `KeyboardDescription`, `kb`, `Screen`, `screen` (:12-13,16-17), `mdConcat`, `mdJoin` (:20), `U7BotUiStory` (:23), `MenuButton` (:24); ветка `start` в `handleCommand` (:79-81); `#commandStart` (:158-179); `#activeStory` (:142-156); заголовок «Системные кнопки (экс-ветки AppController)» (:181); `collectMenuButtons` (:203-229); хвост «Вот что я умею» и параметр `actor` в `#commonHelpScreen` (:231-249); `#welcomeScreen` (:251-263); `#toKeyboard` (:265-277); `get #logger` (:279-281); заголовок «Приватные хелперы» | **остаются:** `menuPath` (:44), `init` (:54-56), `handleCommand` для `help`/`cancel`/прочего (:82-94), `#commandCancel` (:101-122, оба вызова `SCHOOL_BRIDGE_ANCHOR.menu`), `#commandHelp` (проверка актора + `notify(commonHelp)`), `dispatch` (:191-201, перехват `APP_CODES.mainMenu`/`help` → `SCHOOL_BRIDGE_ANCHOR.menu`), текст-шапка общего справочника, `APP_CODES`, `APP_DIALOG_PATHS`, `SCHOOL_BRIDGE_ANCHOR`, `notify`, `md`, `MdText`. Переписать шапку класса (:26-39) и JSDoc `handleCommand` (:60-73): `/start` сюда не приходит. `#commandCancel`, `#commandHelp`, `#commonHelpScreen` → `private commandCancel`, `private commandHelp`, `private commonHelp` |
| `core/u7-bot-ui-story.ts` | `zone` (:76-82), `#zone` (:52), `formatDate` (:84-87), `formatTime` (:89-92), `menuButtons` (:104-111), `contextHelp` (:184-194), `case 'start'` (:203-206), импорты `LocalZone`, `Timestamp`, `MenuButton`, `MdText` (если без потребителей) | `resolve` getter (нужен `#dispatchAs`), `dispatchUc`, `dispatchUcAsGuest`, `findUser`, `errorExitRows`, `isActive`, `dialogPath`, `handleCommand` для `cancel`/по умолчанию. Шапку (:30-43) — под отсутствие `/start` и контекстной справки. `#controllerName`, `#dispatchAs` → `private controllerName`, `private dispatchAs` |
| `core/u7-bot-controller.ts` | `menuButtons` (:57-87), `get #logger` (:89-91), импорты `getGlobalLogger`, `Logger`, `MenuButton` | `errorExitRows`, `resolve`, `init`. Шапка (:39-45): «Меню — `menuButtons`, welcome/help — U7BotUiApp» удалить |
| `core/u7-bot-app-meta.ts` | поле `adminTelegramIds` (:128-129) | комментарий к `U7BotActor` (:111-114): убрать упоминание `ensureRegisteredGuest` |
| `create-ui-app.ts` | импорт `AppController`, `adminTelegramIds` (:40, :115), `appController` (:24, :74, :121), восемь полей `UiAppBundle` (кроме `uiApp`, `resolve`), `AppController` в списке контроллеров (:77), комментарии :72-73, :87-89 | `createUiApp` собирает `uiApp` и `resolve`; проверка `BOT_ADMIN_UUID` остаётся |
| `main.ts` | строка `adminTelegramIds: config.adminTelegramIds,` в `createUiApp` (:117) | остальное без изменений |
| `ui/telegram-guests.ts:70`, `ui/telegram-guests.test.ts:11` | в комментариях — «прежняя в `ensure-registered.ts` недостижима» | смысл «одна копия правил», без ссылки на удалённый файл |

### Правки `R:tests/**` (`dmg-test-designer`, шаг 1)

| Файл | Что |
|---|---|
| `tests/helpers/test-bot-transport.ts` | стенд (Р5-1), выкинуть `ExposedMenuUiApp`/`collectMainMenu`, опцию `botAdminUuid`; хелперы Р5-10 удаляет flash после удаления потребителей |
| `tests/helpers/waiting-input.story.ts` | Р5-2 |
| пять e2e анкеты | убрать `AppController` |

## Сохраняемое поведение

- **Мост анкеты:**
  - `app:main-menu` («⬅️ Меню» анкеты: `u7-bot-ui-story.ts:101`, `u7-bot-controller.ts:27`, `controllers/shared/routes.ts:19`) и `app:help` → `school:bridge:menu` → меню беседы (`dispatch`, `ui-app.ts:197-199`);
  - `/cancel` без экрана-ответа → делегат `school:bridge:menu` (`ui-app.ts:113-121`), перед ним `enterDialog(…, menuPath, 'reopen')`;
  - `Handoffs.toOpenSchool(peer)` без адреса **остаётся** — прод-вызов моста `school` для `bridge:menu`.
- Тексты: `/help` при живой анкете — «Как со мной работать? 🤔 …» без «Вот что я умею»; `/cancel` и `/help` без актора — «Наберите /start»; неизвестная команда — «Неизвестная команда. Наберите /help — справка.» (`ui-app.ts:93`).
- Сессии `data/bot` с путями `app/menu`, `app/invite`, `school/hub`, `learning/hub`, `mentor/*`: контроллера `app` больше нет, базовый `BotUiApp` обрабатывает его отсутствие (`legacy-ui/bot/ui-app.ts:178-182,312-315`: `handleMessage` → `null`; неизвестный префикс кода → «⚠️ Неизвестная команда», `:259-261`). Для человека — как прежде: `AppController` на неизвестные `app:*` тоже отвечал «⚠️ Неизвестная команда».
- Тесты состава: `create-ui-app.test.ts:216-241` — порядок контроллеров (красный шаг); поля `bundle.*Controller` (:80-82, :150-185). Вне границ тестов, падающих от удаления, не найдено.
- `LogLevelCommand` (`infra/`, до диспетчера) не затрагивается.

## Тесты по TST-08 (тест → судьба; что защищал → где покрыто)

### `core/ui-app.test.ts` (29 тестов; переписывает designer)

| Тест | Судьба | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `/start` ×4 (:131, :161, :171, :182) | удалить | регистрация гостя, reopen меню, seq++ → `/start` недостижим для старого (таблица Р4-1 `update-routes.test.ts`, `entry-bridge.e2e` «/start: новый человек»); регистрация — `telegram-guests.test.ts` |
| `/help` с описаниями `menuButtons` (:196) | удалить | описания меню → отменено (меню — `home`) |
| `/help` без описаний (:224), при закрытом диалоге (:236) | слить в один: «`/help` → общий справочник, диалог не тронут; актор не найден — «Наберите /start»» | поведение остаётся, два теста были дублем |
| `/cancel` при пустом pipe (:249), неизвестная команда (:266) | оставить | — |
| pipe ×2 (:287, :312) | оставить | — |
| `/help` активной стори со справкой / без / при неактивной (:336, :349, :360) | удалить (Р5-4) | хук без прод-реализаций; fallback «общий справочник» — слитый тест и `entry-bridge.e2e` «при живой анкете» (:341) |
| системные кнопки ×3 (:377-399) | оставить | перехват `app:*` для моста анкеты |
| сбор `menuButtons` ×2 (:430, :458) + `MenuController`, `ExposedMenuUiApp` | удалить | `collectMenuButtons` отменён |
| delegate ×4 (:502, :521, :538, :558) | оставить (`DelegateStory`, `SchoolStub`) | — |
| актор не найден ×6 (:573-640) | оставить; `makeGhostUiApp` без `AppController`/`adminTelegramIds` | F-40 |

### Прочие тесты в `src/`

| Файл / тест | Судьба | Что защищал → где покрыто |
|---|---|---|
| `controllers/app/app-controller.test.ts` ×3 | удалить файл | «❓ Помощь» в меню → `home` (`open-school-bot-home.test.ts:144`); `handleCommand` pass → поведение базового контроллера; неизвестный префикс → `ui-app.test.ts:558` и `ui-errors.e2e` P8-24 |
| `ensure-registered.test.ts` ×9 | удалить файл | #1-#3 (новый, без ника, имя «друг») → `telegram-guests.test.ts:80, :98`; #4 → :92; #5 гонка → :143; #6, #7 отказы → :153; #8 сбой поиска → :164; #9 `requestId` по `update_id` → не нужно: контекст `BotRequestContext` старого механизма, у `TelegramGuests` свой след (`telegram-guests.ts:158-167`) |
| `core/u7-bot-controller.test.ts` ×5 | удалить файл | сбор `menuButtons` отменён |
| `core/u7-bot-ui-story.test.ts` | удалить: «menuButtons по умолчанию» (:170), «асинхронный контракт» (:175), «`/start` → исключение-сторож» (:296), «`contextHelp` по умолчанию» (:317), `describe` «зона школы» ×2 (:709-745); `ContractStory.help`/`contextHelp` (:240-250) и `story.help` в тесте `/help → pass` (:303) убрать; тест «`/help` → pass» оставить | `formatDate`/`formatTime` → форматирование зоны — `platform/kernel/src/local-zone.test.ts`; кеш `zone` — мёртвый код; остальное отменено |
| `shared/string-utility.test.ts` ×3 | удалить файл | мёртвый код |
| `create-ui-app.test.ts` | переписать: порядок без `app` (:232), проверки через `uiApp.getController`; убрать `bundle.xController` (:80-82, :150-185) | состав сборки |

### e2e и хелперы

| Файл / тест | Судьба | Что защищал → где покрыто |
|---|---|---|
| `main-menu`: «нет «Сообщество школы»» (:68), «Помощь в конце» (:83), «гость видит «Помощь»» (:89), «нет «Назад»» (:138) | удалить | состав и порядок меню → снимки примеров `home` (`open-school-bot-home.test.ts:51-88`, критерий 2 spec), «❓ Помощь» → :144 |
| `main-menu`: `/start` приветствие + ментор (:102, :113) | удалить | `entry-bridge.e2e` «/start: новый человек» (:128), `open-school-bot-home.test.ts` |
| `main-menu`: сырой код без штампа (:123) | удалить | `bot-transport.test.ts:203` |
| `main-menu` P1-07 (`/help` в активной стори, :188) | удалить | `entry-bridge.e2e:341` |
| `main-menu` P1-11 (неизвестная команда, :201) | удалить | `ui-app.test.ts:266` |
| `main-menu` P1-23 (`app:*` неизвестный, :215) | удалить | `ui-errors.e2e` P8-24 + `ui-app.test.ts:558` |
| `guest-registration` ×2 | удалить файл | имя, ник, без дубля → `entry-bridge.e2e:128, :155` + `telegram-guests.test.ts` |
| `transport` P1-28 (кнопка до `/start`) | удалить | `bot-transport.test.ts:251, :1751` |
| P1-30 (неизвестный shortId) | удалить | `bot-transport.test.ts:269` |
| P1-31 (дубль-тап), P1-38 (параллельные нажатия) | удалить | :1766; :289 |
| P1-32 / P1-33 (текст без диалога / без ввода) | удалить | :870; :883 |
| P1-35 (`/help@bot` через `message:text`) | удалить | :1236, :1315; `/log_level @бот` — `log-level-command.test.ts` |
| P8-31 (`/`, `/@bot` игнорируются) | **перенести** в `bot-transport.test.ts` (шаг 1-г), затем удалить | :1265-1267 — только разбор |
| P1-36 ×3 (retire с маркером; notify не трогает экран; `/start` без маркера) | удалить | :459, :516, :768, :963, :572 |
| P1-37 (сбой Telegram API) | удалить | :848 |
| P1-38 (падение первой работы очереди) | удалить | :377 |
| P1-39 (`app:` не сжимается) | удалить | :1533 |
| P1-52 / P1-53 (notify: битый markdown; при вводе) | удалить | :1341; :1434 |
| P1-59 ×2 (invite) | удалить | :1486, :1467 |
| F-40 ×3 (`/help`, `/cancel`, `/no_such_command` без записи) | удалить | `ui-app.test.ts` «актор не найден» (:592) |
| `test-bot-transport.test.ts` ×17 | удалить файл | тест фикстуры (TST-09): `chatMember`/`myChatMember` → `bot-transport.test.ts:1865-2090`; `press*`, `sendText`, `dropSession` упражняются e2e анкеты; `failNext`, `waitForMessage` — потребителей нет |

**Сигнал по числу:** база 6878 pass. Ожидаемо удалено ≈ 86 тестов, +1 перенос P8-31 → **≈ 6793**, снимков 311 без изменений. Рост без нового поведения — объяснить.

## C-DEBT-60 (`#`/`public` в правленых файлах)

Признак: `(this\.#|^\s+((static|readonly|async|get|set|override)\s+)*#)[a-zA-Z_]|^\s+public\s`.

| Файл | Было | Станет |
|---|---|---|
| `core/ui-app.ts` | 17 мест | 0 (уходящие с кодом + три `private`, см. «Правки части») |
| `core/u7-bot-ui-story.ts` | 10 | 0 (`#zone` уходит; `controllerName`, `dispatchAs` → `private`) |
| `core/u7-bot-controller.ts` | 2 | 0 |
| `infra/**` | — | в Ф5 не правится |

Пересчёт Места записи — Ф7.

## Критерии приёмки

1. **Критерий 6 spec** (пусто): `grep -rnE "AppController|ensureRegisteredGuest|menuButtons|collectMenuButtons|LegacySchoolHub|truncateByWords|formatDate|formatTime" runners/u7-bot/src runners/u7-bot/tests`; плюс `grep -rnE "collectMainMenu|MenuButton|u7-menu|ensure-registered|DEFAULT_GUEST_NAME|user-api.test-kit|legacy-school-hub|string-utility" runners/u7-bot/src runners/u7-bot/tests`; `grep -rn "Вот что я умею" runners/u7-bot/src`.
2. `grep -rn "adminTelegramIds" runners/u7-bot/src runners/u7-bot/tests` — только `config.ts`, `main.ts` (`LogLevelCommand`, `TelegramLogger`), `infra/log-level-command{,.types,.test}.ts`.
3. Файлов нет: `controllers/app/`, `core/u7-menu.ts`, `core/user-api.test-kit.ts`, `core/u7-bot-controller.test.ts`, `ensure-registered*.ts`, `shared/string-utility*`, `tests/helpers/legacy-school-hub.ts`, `tests/helpers/test-bot-transport.test.ts`, `tests/e2e/{main-menu,guest-registration,transport}.e2e.test.ts`.
4. **Мост анкеты цел:** `grep -c "SCHOOL_BRIDGE_ANCHOR.menu" runners/u7-bot/src/core/ui-app.ts` = 2; `APP_CODES.mainMenu` и `APP_CODES.help` в `dispatch`; `toOpenSchool` в `bridge/handoffs.ts`, `bridge:menu` в `bridge/school-bridge-controller.ts`; зелёные `ui-app.test.ts` («системные кнопки», `/cancel` через мост `school`, delegate), `entry-bridge.e2e.test.ts` («при живой анкете», `app:*`, `/cancel` анкеты), `questionnaire-ux.e2e.test.ts` P7-44, `school-bridge-controller.test.ts` (`bridge:menu` без адреса).
5. Признак C-DEBT-60 по `core/ui-app.ts`, `core/u7-bot-ui-story.ts`, `core/u7-bot-controller.ts` — пусто.
6. `create-ui-app.test.ts`: порядок `school, stream, course, learning, mentor, questionnaire, peer-review`; `UiAppBundle` — `{ uiApp, resolve }`.
7. `bun run check` зелёный; `bun run graph` без изменений (код раннера в граф не входит); тестов ≈ 6793, снимков 311, расхождение с таблицей TST-08 объяснено.
8. `git status`: правки авторов только в `R:src`, `R:tests`; `data/`, `platform/` не тронуты.
9. В `summary.md` — строки TST-08 из таблиц выше (оркестратор).

## Риски

- **`/start@`** (без имени бота): сторож бросал, `#commandStart` давал старое меню; после Ф5 — «Неизвестная команда» (Р5-3). Отдельный тест не нужен.
- **`#9 ensure-registered`** (`requestId` по `update_id`) — единственный тест без прямого аналога; смотреть на ревью (след `TelegramGuests` строит `dmg-ui`).
- **Скрытые потребители хелперов стенда:** flash удаляет метод только по `grep -w` + внутренним вызовам; ошибка проявится в `tslint`/`bun test`.
- **Данные:** `data/` не читаем; сессии со старыми путями — по схеме (вердикт Ф4: безопасно).

## Правила (ID `rules.md`)

TST-08, TST-09, CODE-02 (через C-DEBT-60), CODE-04, D-41. UI-/DQS-правил нет: слой UI не трогаем.

## Приёмка брифа (оркестратор, Opus, 2026-12-07)

Бриф принят. Проверено чтением: `AppController` — в 14 файлах (`src` и 7 тестовых файлов `tests/`, расхождение 1 подтверждено); `BotCommandMenu` — уже только `clear()`; `resolve.school` читает только `zone`, `resolve.botAdminUuid` — только `ensure-registered.ts`; `main` не ушёл вперёд — слияние до red не нужно.

- **Расхождения 1-2 — план Ф5 поправлен:** шаг red = пересмотр тестов и стенд (Р5-1), переписывать на беседу нечего.
- **О-1 (документы со ссылками на удаляемое):** две строки-пути (`bot-controller.md:28`, `bot-ui-story.md:149`) — правит оркестратор в коммите удаления Ф5 (минимально: убрать путь удалённого файла); остальное описание `menuButtons` и прежнего положения — Ф7 (хвост уже в f4-entry).
- **О-2 (Р5-8, `resolve.school`, `resolve.botAdminUuid` без прод-читателей):** не трогаем в Ф5; строка в C-DEBT-58 в Ф7.
- **О-3 (T-DEBT-18):** закрывается удалением `legacy-school-hub.ts`; заглушка `/start` стенда (Р5-1) — строка в C-DEBT-58 «тесты старого механизма» (Ф7).
- **О-4 (пробел `TelegramMenu` в `discussion.md` `dmg-ui`):** по f4-entry (Р4-11, п. 7) запланирован на Ф7 — не Ф5.
- **О-5:** сомнение flash по хелперу — оставить и пометить; чистка остатка — Ф7.
- **Р5-3, Р5-4** — тактика, принято (переиграть дёшево).
- **Сигнал по числу** ≈ 6793 — сверка после удаления; расхождение больше ±3 — объяснение в отчёте автора.

## Отчёты ролей (сжато, оркестратор)

### Red / пересмотр тестов (`dmg-test-designer`, Sonnet)

- **Файлы:** `tests/helpers/test-bot-transport.ts` (`ExposedMenuUiApp` → `StandUiApp`: `/start` стенда — `enterDialog(…, menuPath, 'reopen')` + экран «Стенд» с `startButtons`, по умолчанию одна инертная `stand:noop:open`; убраны `collectMainMenu`, опция `botAdminUuid`), `tests/helpers/waiting-input.story.ts` (без `menuButtons`, экспорт `WAITING_INPUT_CODE`), пять e2e анкеты без `AppController`, `ui-app.test.ts` (29 → 18), `u7-bot-ui-story.test.ts` (−5), `create-ui-app.test.ts` (red + `uiApp.getController`), `bot-transport.test.ts` (+1, перенос P8-31, :1328).
- **Отклонение (принято):** `questionnaire-ux.e2e` — `createStandard` ждёт приглашение анкеты («Для вас подготовлена анкета»): `/start` стенда стал мгновенным, приглашение по событию ложилось поверх следующего экрана (P7-06, P7-36, P7-37, P7-39 «Кнопка «1» не найдена»); 3 прогона подряд зелёные.
- **Прогон оркестратора:** `bun test runners/u7-bot` — 1961 pass, 22 fail, 311 снимков: 2 — red `create-ui-app.test.ts`, 20 — в удаляемых файлах (`main-menu` 6, `guest-registration` 2, `transport` 10, `test-bot-transport.test.ts` 2).
- **Число:** до шага 2 −15; шаг 2 удаляет файлами 73 → итого −88 против сигнала брифа −85 (расхождение 3 — сверка после удаления).
- Дублей вне границ нет.

### Удаление (flash, `migrator`, `mm-F5-remove`: 41 ход, 346 с, $0.067, hitRate 98%)

- **Удалено:** 13 строк таблицы «Удалить файлы» (каталог `controllers/app/` исчез); правки части — по таблице; хелперы Р5-10 удалены все, кроме `pressedCode`, `stampedCode`, `currentStamp` (внутренние вызовы `press`/`pressRaw`).
- **Отклонения (приняты):** удалены типы `TgUser`, `ChatMemberStatus` (жили только для `chatMember`/`myChatMember`); `commandHelp` без `session` (не используется).
- **Эскалации — закрыл оркестратор:** ARC-12 по `T-DEBT-18` (запись указывала на удалённый файл) — T-DEBT-16 и T-DEBT-18 удалены из `conductor/debt/tests.md` (погашены Ф5); комментарий `ui-app.test.ts:207` («экс-ветки AppController») → «→ мост school». Критерий «`Вот что я умею` пусто» читается по прод-коду: в `ui-app.test.ts` это тест-страж отсутствия хвоста.
- **Документы:** `conductor/architecture/ui/bot-controller.md` (дерево без `AppController`, строка о `app:*` → мост `school`), `bot-ui-story.md:149` (без пути удалённого теста) — по О-1.
- **Гейт и check (оркестратор):** `agent-gate` зелёный; `arch:check` 0; полный `bun run check` — 6792 pass, 0 fail, 311 снимков (база 6878 − 86, сигнал брифа ≈ 6793).

### Ревью (`dmg-reviewer`, Opus)

- **error нет.** Таблица TST-08 проверена построчно (`ensure-registered` #1–#9 → `telegram-guests.test.ts`; P1-xx → `bot-transport.test.ts`; F-40; P8-31 → `bot-transport.test.ts:1328`); мост анкеты цел; стенд не подменяет прод-поведение; C-DEBT-60 по трём файлам пуст.
- **warning (7) — закрыты** правками flash `mm-F5-review-fix` (комментарии о `botAdminUuid` без ложного назначения, `/start@` в JSDoc, JSDoc ≤ 6 строк с `@see`, ссылки `ФР-4` сняты, `waitUntil` вместо ручного опроса в `questionnaire-ux`, тавтология в `create-ui-app.test.ts` снята, `StandStartButton` без `export`) и оркестратором (имя теста `UiAppBundle`; `bot-controller.md` — `U7BotController` без «системы меню», правило 3 без `AppController`, строка таблицы `menuButtons` снята, `/start` — беседа).
- **question** (гонка приглашения в `ui-errors.e2e`): 3 прогона подряд — 7 pass ×3.
- **Вне границ → Ф7:** `frontend.md:31`, `runners/u7-bot/README.md:19,25`, `conductor/debt/code.md:83` (C-DEBT-58: `ensure-registered.ts`) — в списке документов прежнего положения (f4-entry); `U7BotUiAppResolve.botAdminUuid`/`school` без читателей — строка C-DEBT-58 (О-2 приёмки); машинная проверка `ФР-N` в `runners/**` — расширение Корня C-DEBT-62 (хвост приёмки).
- **Итог:** полный `bun run check` — 6792 pass, 0 fail, 311 снимков; `graph` 575/956 без изменений.
