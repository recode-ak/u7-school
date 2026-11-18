# Бриф среза: переключение школы на `dmg-ui` (Ф6)

Фаза 6 трека `dmg-ui-school_20261118`. Закрывает ФР-16, часть ФР-10 и ФР-22; критерии 3, 5, 6, 7 (в боте), 11 (C-DEBT-41). База — `6d4a8b416`, 3614 pass. Школа в боте идёт через `dmg-ui`, старые экраны школы удалены. Группа сообщества живёт в мост-контроллере до Ф7. Черновик — `dmg-tech-lead` (Sonnet). Автор — `migrator` (Sonnet, `low`), ревью — `dmg-reviewer` (Sonnet). Стратегических вопросов нет.

## Расхождения плана с кодом

1. **Соседей не два, а двенадцать файлов.** `SchoolController` создают не только `main-menu` и `pagination`, но и:
   - `guest-registration` (`:29`), `group-events` (`:69`, `:193`), `transport` (`:77`, `:203`, `:312`, `:582`), `questionnaire-ux` (`:67`), `stream-enroll` (`:77`, `:314`), `curious-showcase` (`:68`, `:415`, `:466`, `:577`);
   - `tests/helpers/test-bot-transport.test.ts` (`:31`, `:129`), `tests/streams/{catalog,view-stream}.integration.test.ts` (`:37`, `:44`).

   Все они ходят «Школа → Потоки» на `TestBotTransport` (только старый механизм, без беседы и диспетчера). С мост-контроллером нажатие «Школа» ничего не покажет: `school:hub:open` → делегат на якорь → передача `toOpenSchool`, исполнить её некому. Отсюда решение Р-4.
2. **«`create-ui-app.ts` ставит мост-контроллер по умолчанию» невозможно.** `Handoffs` создаёт `SchoolBridge` (`school-bridge.ts:59-63`). Контроллер с собственными `Handoffs` по умолчанию давал бы бота, где «Школа» молчит. Опция становится обязательной (Р-3). Сейчас она необязательна, по умолчанию `SchoolController` (`create-ui-app.ts:47-48,67`).
3. **В коде школы нет `AsyncLocalStorage`, сужать нечего.**
   - `AsyncLocalStorage` лежит только в платформе: `platform/core/src/ui/ui-event-context.ts:1,19`, `bot-request-context.ts:1,19` и тестовом стенде `test-bot-transport.ts:1,233`.
   - «Место» C-DEBT-41 (`conductor/debt/code.md:10-13`) школьных файлов не содержит.
   - Косвенные читатели `BotRequestContext` в школе: `school-hub.story`, `school-reviews.story.ts:70,89` (`dispatchUc`) — уходят с удалением; `controller.ts:118` (`dispatchModuleUc` → `requestTrace`) — группа сообщества, переезжает в мост до Ф7.
   - Задача Ф6 — сверка и правка текста записи (Р-9), не правка кода.
4. **Конец сквозного сценария.** У каталога потоков нет кнопки «Главное меню»: в `stream-catalog.story.ts` только `backToSchool` (`:143-145`). Шаг «→ главное меню» — через хаб: «⬅️ Назад в школу» → хаб беседы → «↩️ Главное меню» (так и в `main-menu.e2e.test.ts:177-185`).
5. **Большая часть `school.e2e` уже перенесена в Ф2.** P1-14, 15, 16, 17, 20 закрыты `tests/ui/school-screens.story.test.ts:34,63,99` и снимками (таблица Ф2 `f2-school-screens.md:183-188`). На мирах остались P1-18 и P1-19. Новый e2e школы — тонкий (Р-5).
6. **`BridgeWorld.create` не принимает мир.** `bridge-world.ts:163-168` зовёт `createTestApp(tag)` без `world`, а P1-18/19 идут на `WORLD_WITHOUT_REVIEWS` и `WORLD_WITH_UNKNOWN_NAMES` (`school.e2e.test.ts:230,282`).
7. **Сборка бота дублируется.** Хвост `main.ts:195-199` и `bridge-world.ts:316-327` повторяют цепочку «диспетчер → маршруты». Без единой точки установки порядок («диспетчер раньше `LegacyBotRoutes`») держится только дисциплиной (Р-2).
8. **Мёртвое после удаления.**
   - `renderSchoolReviewCard` (`peer-review/stories/review-render.ts:69-85`) теряет единственного потребителя `school-reviews.story.ts:105`; его тест — `review-render.test.ts:82`.
   - `school-controller.ts` — реэкспорт одной строки; алиас `@u7-scl/bot/school/*` (`tsconfig.json:52`) теряет цель.
   - `Routes.school.info` и `Routes.school.reviews` (`routes.ts:25,27`) не используются и сейчас; `Routes.school.hub` нужен `buttons.backToSchool` (`buttons.ts:29`).
9. **`school-bridge-controller.test.ts:3,40` импортирует `SchoolController`**, а тест `:43-53` («группа → `pass`») после переезда группы обращается.

## Как сейчас → как станет

| Задача | Сейчас | Станет |
|---|---|---|
| **Включение: `main.ts`** | Приём как в Ф5: grammy → маршруты (`:195-199`). `createUiApp(app,{…})` без контроллера (`:93`). `OpenSchoolBot` без `exits` (`:128`). Диспетчера нет | `const bridge = new SchoolBridge()` до `createUiApp`; `createUiApp(…, { schoolController: bridge.controller })`; `new OpenSchoolBot({…, exits: bridge.exits})`; `new LegacyBotRoutes(…).install(bot)` (`:195`) → `bridge.install(bot, { legacy: transport, openSchool: openSchoolBot, logger, ...(devPanel ? { devPanel } : {}) })`. Подмену `install` берёт из `devPanel.substitute`. Строка-комментарий с маркером «мост перехода» (Р-12 Ф5). Прежний порядок сохраняется: `transport.restore()` (`:143`), `uiApp.init/start` (`:147`), верификация админа — до `install`, перед запуском polling/webhook |
| **`SchoolBridge.install`** | Нет | Метод `SchoolBridge` (Р-2): `bot.use((ctx, next) => dispatcher.receive(ctx.update, next))` и сразу `new LegacyBotRoutes({ transport: spec.legacy, logger, devPanel }).install(bot)`. Порядок «диспетчер раньше маршрутов» нельзя нарушить в вызывающем коде |
| **`create-ui-app.ts`** | `schoolController?` необязателен, по умолчанию `new SchoolController()` (`:47-48,67,11`) | `schoolController: U7BotController` обязателен; импорт `SchoolController` удалён; JSDoc с маркером «мост перехода» остаётся. Вызывающие — `main.ts`, `bridge-world.ts:291`, `create-ui-app.test.ts:57,69,82,92,106` — передают `new SchoolBridge().controller` |
| **Группа сообщества** | `SchoolController.handleMessengerEvent` + `#changeSubscriber` + `#dispatch` (`controller.ts:42-124`) | Дословно в `SchoolBridgeController` приватными методами; источник `warn` (`'school-controller'`) и текст прежние. Чужая группа → `'pass'`. `school-bridge-controller.ts:40-43` (сейчас всегда `'pass'`) обновляется |
| **E2E школы** | 9 тестов на `TestBotTransport` + `SchoolController` | `school.e2e.test.ts` на `BridgeWorld` (Р-5): сквозной, P1-18, P1-19 |
| **E2E соседей** | Каждый на `SchoolController` | Тестовая заглушка `LegacySchoolHub` (Р-4) для 11 файлов; настоящий `SchoolBridgeController(new Handoffs())` — где предмет теста вход школы или группа (`main-menu.e2e:50`, `group-events`) |
| **Удаление** | Старый контроллер, четыре сторис, их тесты, `ui-spec.md` | По таблице «Было → станет» и «Границам» |
| **C-DEBT-41** | Запись описывает читателей через `dispatchUc` | Код не меняется; сверка и правка текста записи (Р-9) |

## Границы

**Создаются.**
- `runners/u7-bot/tests/helpers/legacy-school-hub.ts` — `LegacySchoolHub extends U7BotController` (Р-4).
- `runners/u7-bot/src/bridge/school-bridge.test.ts` — red-тесты `install`.

**Правятся.**
- `src/main.ts` — Р-1, Р-2.
- `src/create-ui-app.ts` — обязательная опция.
- `src/bridge/school-bridge.ts` — `install`.
- `src/bridge/school-bridge-controller.ts` — группа сообщества.
- `src/bridge/bridge.types.ts` — тип `SchoolBridgeInstallSpec`.
- `tests/helpers/bridge-world.ts` — опция `world`; хвост сборки → `bridge.install`.
- Тесты: `src/bridge/school-bridge-controller.test.ts`, `src/create-ui-app.test.ts`, `tests/e2e/school.e2e.test.ts` (переписывается), `tests/e2e/{main-menu,pagination,guest-registration,group-events,transport,questionnaire-ux,stream-enroll,curious-showcase}.e2e.test.ts`, `tests/helpers/test-bot-transport.test.ts`, `tests/streams/{catalog,view-stream}.integration.test.ts`.
- Чистка мёртвого: `src/controllers/peer-review/stories/review-render.ts` (удалить `renderSchoolReviewCard`) и `review-render.test.ts:82`; `tsconfig.json:52` (алиас); `src/controllers/shared/routes.ts:24-27` (`info`, `reviews` — при пустом grep).

**Удаляются.** Каталог `src/controllers/school/` целиком: `controller.ts`, `controller.test.ts`, `school-controller.ts`, `ui-spec.md`, `stories/*` (4 сторис и 4 теста).

**Не трогать.**
- `platform/**`, `src/infra/bot-transport.ts`, прочие файлы `src/bridge/`, `ui/open-school/**`, `domain/**`, `scripts/**`, репо `dmg-ui` и `dmg-core`, `data/`;
- `tests/bridge/school-bridge.story.test.ts`, `tests/ui/*`, `tests/e2e/ui-errors.e2e.test.ts` (сценариев школы нет, `SCHOOL_GROUP_URL` — для `AppController`);
- устаревшие комментарии про `SchoolController` в `src/controllers/app/app-controller.ts:26,105` — пункт для Ф8.

## Решения брифа

- **Р-1. Один путь сборки.** `main.ts` и `BridgeWorld` строят бота одним порядком и одним вызовом установки: `new SchoolBridge()` → `createUiApp({ schoolController: bridge.controller })` → `BotTransport` → `OpenSchoolBot({ exits: bridge.exits })` → `bridge.install(bot, …)`. Второй сборки в тестах нет.
- **Р-2. `SchoolBridge.install`.** Класс остаётся тонким.
  ```ts
  type SchoolBridgeInstallSpec = {
    readonly legacy: BotTransport;
    readonly openSchool: Pick<OpenSchoolBot, 'receive' | 'enter'>;
    readonly logger: Logger;
    readonly devPanel?: LegacyCommandInterceptor & { substitute(update: unknown): unknown };
  };
  class SchoolBridge { install(bot: Bot<BotContext>, spec: SchoolBridgeInstallSpec): BotDispatcher }
  ```
  Метод `dispatcher(spec)` остаётся (его зовёт `install`). Мир подаёт один `MemoryLogger` диспетчеру и маршрутам; если тест мира этим ломается — автор возвращает отдельный логгер маршрутов.
- **Р-3. `schoolController` обязателен** в `CreateUiAppOptions`. Тип `UiAppBundle.schoolController: U7BotController` не меняется. «Забыл подать мост» ловит `tsc`.
- **Р-4. Соседи на заглушке `LegacySchoolHub`** (`tests/helpers/legacy-school-hub.ts`) — минимум старого хаба: имя `school`; кнопка меню «🏫 Школа» (`school:hub:open`, приоритет 10); одна сторис `hub` — путь `school/hub`, заголовок «🏫 U7 School», кнопки «📚 Потоки» (делегат `stream:catalog:list`) и «↩️ Главное меню»; без `MdText`-разметки и данных домена.

  Причина: `transport`, `curious-showcase`, `stream-enroll`, `catalog` и подобные проверяют механику старого транспорта и других контроллеров, а «Школа» им нужна как «любой второй диалог» и путь к каталогу. Ожидания в этих тестах не меняются (`'U7 School'`, путь `school/hub`, код `school:hub:open`), правится только импорт. Настоящий `new SchoolBridgeController(new Handoffs())` — где предмет теста вход школы или группа: `main-menu.e2e.test.ts:50` (состав меню гостя, `:72-80`) и оба стенда `group-events`. Заглушка уходит со старым механизмом (T-DEBT-18).
- **Р-5. E2E школы на `BridgeWorld`** (`createTestApp` + `bot.handleUpdate` + диспетчер + `FileConversationStore`). `BridgeWorld.create(tag, { dev?, world? })`. Тесты — только на людей мира, `GUEST_TG = 1001`. Три теста:
  1. **Сквозной** (критерий 6): `/start` → «🏫 Школа» (хаб беседой; меню погашено маркером) → «💬 Отзывы» (карточка 1/N; проводка домена: «👨‍🏫 Ментор: », «👤 От: », «(студент · », «📚 Поток: JS Core», дата `\d{2}\.\d{2}\.\d{4}`, «💬 «») → «След. ▶️» (правка того же сообщения, 2/N) → «⬅️ Назад в школу» → «📚 Потоки» (каталог старого новым сообщением, у хаба — отключённая «📚 Потоки») → «⬅️ Назад в школу» (хаб новым сообщением) → «↩️ Главное меню» (короткое меню старого, путь `app/menu`).
  2. P1-18: мир без отзывов → «💬 Пока нет отзывов о школе.» и «⬅️ Назад в школу».
  3. P1-19: мир с неизвестными именами → «неизвестно» у ментора и автора, поток «JS Core», текст «Отзыв без имён».
- **Р-6. P8-44 снимается** (`pagination.e2e.test.ts:237-272`): кэша `school-reviews:*` больше нет. Правило эпохи и «no-op без диалога» — unit `platform/core/src/ui/bot/dialog-cache.test.ts:27,34,65`; «build один раз на эпоху» — `my-reviews.story.test.ts:470`.
- **Р-7. `UiChatWorld`** (только беседа) остаётся для `school-screens.story`; `BridgeWorld` — для всего, где нужен диспетчер.
- **Р-8. Порядок без красного `main`.** Новый `school.e2e` зеленеет на `BridgeWorld` до удаления; старый файл заменяется в том же шаге; контроллер и сторис удаляются последними, когда `grep SchoolController` пуст.
- **Р-9. C-DEBT-41.** Код не меняется. Проверка: `grep -rn "AsyncLocalStorage\|BotRequestContext\|UiEventContext\|dispatchUc" ui/open-school/src runners/u7-bot/src/ui runners/u7-bot/src/bridge` → пусто, кроме `dispatchModuleUc` в `school-bridge-controller.ts` (группа; уходит в Ф7); `UiCodeScanner` зелёный. «Место» прежнее; orchestrator правит «Причину» (два школьных читателя ушли). Критерий снятия прежний.
- **Р-10. Группа переезжает «как есть»**: без изменения логики, источников `warn`, текстов. Перенос на сигналы — Ф7.
- **Р-11. UX в боте** — только уже записанное в `summary.md` («Было → стало» Ф2, Ф3, Ф5); Ф6 включает это разом, новых изменений нет.

## Шаги

0. Orchestrator: базовая линия `bun run check` — 3614 pass (зелёный).
1. `dmg-test-designer` (Sonnet, `low`): R1, R2; `legacy-school-hub.ts`; опция `world` в `bridge-world.ts` (хвост сборки прежний); новый `school.e2e.test.ts`; перевод соседей на заглушку и мост-контроллер. Всё, кроме R1 и R2, зелёное сразу.
2. Автор (`migrator`, Sonnet, `low`), два вызова с гейтом каждого:
   - **2a «включение»:** `SchoolBridge.install`, типы, `main.ts`, `create-ui-app.ts`, группа в мост-контроллере, хвост `BridgeWorld` → `bridge.install`, `create-ui-app.test.ts`.
   - **2b «удаление»:** список из «Границ», `renderSchoolReviewCard` и тест, алиас `tsconfig.json:52`, `Routes.school.info/reviews`. `grep -rn "SchoolController\|controllers/school\|@u7-scl/bot/school" runners scripts tsconfig.json` — пусто.
3. Долг — orchestrator после 2a: `runners/u7-bot/src/main.ts` — в «Место» C-DEBT-58; текст C-DEBT-41 (Р-9); T-DEBT-18.
4. Гейт — orchestrator: `bun run check`.
5. Ревью — `dmg-reviewer` (Sonnet): по таблице «Было → станет»; ни один сценарий не потерян; D-OS-1; ERR-07 в мосте.
6. Правки → коммит.

## Было → станет (удаление, TST-08)

| Старый тест | Судьба |
|---|---|
| `controller.test.ts:32` имя `school` | снят: имя проверяют `create-ui-app.test.ts:62` и тест мост-контроллера |
| `:37` четыре сторис | снят: состав — граф и `arch:check` (TST-09) |
| `:48` меню «🏫 Школа» | заменён: `school-bridge-controller.test.ts:25` (сравнение с `SchoolController` в `:40` убрать, литерал остаётся) |
| `:67`, `:96`, `:124` `hub:open`, `info:view`, `reviews:list` | заменены: код экранов (`ui/open-school/src/school/*.code.test.ts`) + снимки + `school-screens.story.test.ts` |
| `:149-332` группа сообщества (8: `:198,216,232,249,263,276,291,313`) | **перенесены** в `school-bridge-controller.test.ts` как есть; e2e P1-45…P1-48 — на прежнем пути |
| `stories/school-hub.story.test.ts:48,74,94,116,133,140,157,168` | перенесены в Ф2 (`f2-school-screens.md:167-173`): код хаба, снимки `full`/`noMentors`, `link` в представлении; меню (`:157`) — мост-контроллер; неизвестное действие (`:168`) — беседа пакета |
| `stories/school-info.story.test.ts:38,45,72,88,107` | Ф2: снимки `withSite`/`noSite`, код `hub`; `:38`, `:107` сняты |
| `stories/school-reviews.story.test.ts:87,94,122,169` | Ф2: код (вызовы UC, `prev`/`next`), снимки `empty`/`single`/`middle`; `:87` снят |
| `stories/community.story.test.ts:15,32,47,52,60` | Ф2: URL из `SchoolFacts` (код хаба); остальные сняты (экрана нет) |
| `review-render.test.ts:82` `renderSchoolReviewCard` | снят вместе с функцией: граница суток — `platform/app/src/zone/local-zone.test.ts:35`; зона школы — снимки отзывов с `timeZone` (`open-school-bot.preview.test.ts:28`) |
| `school.e2e` P1-14 (`:73`), P1-15 (`:98`) | сняты: `school-screens.story.test.ts:99` + снимки `withSite`/`noSite`; заглушку сайта убрал UX Ф2 |
| P1-16 (`:107`) | перенесён: поля карточки — шаг «Отзывы» сквозного (Р-5) |
| P1-17 (`:133`) листание и границы | снят: `school-screens.story.test.ts:63`; листание — шаг сквозного |
| P1-17 нечисловой номер (`:187`) | снят: адрес по схеме; номер вне диапазона — код отзывов (Ф2) |
| P1-20 (`:195`) URL-кнопка сообщества | снят: `text_link` в `school-screens.story.test.ts:34` |
| P1-22 (`:215`) неизвестное действие | снят: беседа пакета — «Такого варианта нет.» (`school-bridge.story.test.ts:280`) |
| P1-18 (`:257`), P1-19 (`:339`) | **перенесены** на `BridgeWorld` с мирами (Р-5) |
| `pagination.e2e` P8-44 (`:237`) | снят (Р-6) |
| `pagination.e2e` S03 (`:125`), каталог (`:179`) | остаются; «Школа → Потоки» — через заглушку |
| `main-menu.e2e:72-80` состав меню гостя | остаётся на `SchoolBridgeController` |
| `main-menu.e2e:177-185`, `:392-410` | остаются на заглушке |

## Сохраняемое поведение

- Экраны школы на `dmg-ui`; переходы туда-обратно, устаревшие кнопки, `/start`, `/help`, `/cancel`, текст — как в `tests/bridge/school-bridge.story.test.ts` (не меняется).
- События группы сообщества: роль `SUBSCRIBER`, источники `warn`, тексты — `group-events` P1-45…P1-48 зелёные.
- Коды `school:*` старых кнопок и сессии с путём `school/hub` ведут в мост (E5 Ф5).
- Прежние `data/bot/sessions.json`, `short-ids.json` читаются и пишутся; `data/conversations/open-school-bot/` — как в Ф4.
- Тесты, закрепляющие состав: `create-ui-app.test.ts:59-62,125-131`; `main-menu.e2e.test.ts:75-79` (кнопка «Школа», приоритет 10, `school:hub:open`); `transport.e2e.test.ts:452,481`, `stream-catalog.story.test.ts:174,195,212` — код `school:hub:open`.

## Данные

- В `data/bot/sessions.json` после выкатки появится путь `school/bridge` (якорь моста); схема сессии прежняя (`path` — строка, `json-bot-session-repo.ts:46`).
- Прежние сессии с путём `school/hub` совместимы без правки данных: кнопки таких экранов идут в мост-контроллер, делегат меняет путь на `school/bridge` и сдвигает штамп (E5 Ф5).
- Файлы бесед `dmg-ui` появляются с первым входом человека в школу.
- Отчёт `dmg-data-keeper` не нужен: `bot-transport`, репозиторий сессий и их чтение не меняются; Ф6 не пишет и не читает `data/`.

## Red-тесты до автора

- **R1.** `src/bridge/school-bridge.test.ts` — `install` на `Bot` grammy с подставным транспортом и `openSchool`: нажатие без двоеточия → `openSchool.receive`, `transport.handleCallback` не вызван; с двоеточием → `handleCallback`; `/start` → `handleMessage`, беседа не вызвана; `devPanel`: беседе приходит `substitute`-копия, `installCommandInterceptor` вызван один раз.
- **R2.** `school-bridge-controller.test.ts` — группа сообщества (8 тестов из таблицы) и `group-events.e2e.test.ts` на мост-контроллере (P1-45, 46, 48 красные до переезда; P1-47 «чужая группа» зелёный).

## Открытые вопросы

**Стратегических нет.**

**Очевидные — решены** (вопрос → решение → как переиграть):
1. `schoolController` по умолчанию в `createUiApp` → обязательная опция (Р-3) → дёшево.
2. Как перевести 12 файлов-соседей → заглушка `LegacySchoolHub` (Р-4) → средне (переписать места на `BotTransport.open`).
3. Единая сборка бота в `main.ts` и мире → `SchoolBridge.install` (Р-2) → дёшево.
4. P8-44 → снят (Р-6) → дёшево (сценарий на peer-review).
5. Группа сообщества → дословно в мост-контроллер (Р-10) → дёшево.
6. C-DEBT-41 → правка текста записи, код не меняется (Р-9) → дёшево.
7. Конец сквозного сценария → через хаб (расхождение 4) → дёшево.
8. Устаревшие комментарии `app-controller.ts:26,105` → пункт Ф8 → дёшево.

Orchestrator принял все восемь без правок (2026-11-19).

## Правила (ID)

- `dmg-core`: ARC-08, ARC-09, ARC-12, CODE-01, CODE-02, CODE-04, ERR-06, ERR-07, TST-04, TST-05, TST-08, TST-09.
- `dmg-ui`: D-UI-1, D-UI-44, D-UI-62, D-UI-67, D-UI-90, DEBT-UI-45; правила `UI`, `CH`, `TG` исполняет `arch:check`.
- Проект: D-OS-1, D-56, D-76; §9.1 `agents.md`; C-DEBT-41 (Р-9), C-DEBT-58 (признак «мост перехода»).

## Документы (правит orchestrator)

- `conductor/debt/code.md`: C-DEBT-58 — в «Место» `runners/u7-bot/src/main.ts`; C-DEBT-41 — «Причина» (Р-9).
- `conductor/debt/tests.md`: T-DEBT-18 — заглушка `LegacySchoolHub` в тестах старого механизма; удалить со старым механизмом; триггер — погашение C-DEBT-58.
- `summary.md`: строка «включено в Ф6» в «Было → стало», «Пилот ролей», решения Ф6.
- `plan.md`: отметки задач; в «Критериях фазы» — «каталога `controllers/school/` нет».
- `dmg-core`, `dmg-ui`, `AGENTS.md`, `README.md`, `docs/backup.md` не затронуты.

## Критерии приёмки

1. `bun run check` зелёный. Тестов ≈ 3580 (3614 минус снятые, плюс новые). Убыль больше ~40 — повод остановиться.
2. `bun run arch:check` и `bun run graph` зелёные.
3. `grep -rn "SchoolController\|controllers/school\|@u7-scl/bot/school" runners scripts tsconfig.json` пуст; каталога `runners/u7-bot/src/controllers/school/` нет.
4. В `main.ts`: нет `new LegacyBotRoutes`, `new BotDispatcher`; есть `new SchoolBridge()`, `schoolController: bridge.controller`, `exits: bridge.exits`, `bridge.install(`, строка с маркером «мост перехода»; `grep -rn "C-DEBT-58" runners` пуст.
5. R1 и R2 были красными до автора и зелёные после; `school-bridge.story.test.ts` и `school-screens.story.test.ts` без правок и зелёные.
6. P1-45…P1-48 (`group-events.e2e`) зелёные на мост-контроллере.
7. Сквозной сценарий и P1-18, P1-19 зелёные на `BridgeWorld`; `school.e2e.test.ts` не импортирует `SchoolController` и `TestBotTransport`.
8. Каждая строка таблицы «Было → станет» выполнена; отчёт автора перечисляет её по строкам.
9. `git diff 6d4a8b416 -- platform ui domain runners/u7-bot/src/infra/bot-transport.ts runners/u7-bot/tests/e2e/ui-errors.e2e.test.ts` пуст.
10. Перезапуск и кнопка живого экрана (критерий 7 spec) — `school-bridge.story.test.ts:239,253` зелёные.

## Кандидаты в чистку тестов

- `runners/u7-bot/src/bridge/school-bridge-controller.test.ts:25` (меню «🏫 Школа») — дублирует `tests/e2e/main-menu.e2e.test.ts:72-80`.
- `runners/u7-bot/tests/e2e/main-menu.e2e.test.ts:95-106` — одно отрицание «нет «💬 Сообщество школы»» для гостя, студента и ментора.
- `runners/u7-bot/tests/helpers/test-bot-transport.ts:296-298,637-641` — закрывается вместе с T-DEBT-17.

## Отчёты

### `dmg-test-designer` (Sonnet, `low`)

R1 (4 теста `install`) и R2 (7 тестов группы в мост-контроллере, P1-45/46/48 и «вступление незнакомого в группу школы» в e2e) — 15 red по делу; прочее зелёное сразу: новый `school.e2e` (3 теста), заглушка `LegacySchoolHub`, перевод соседей, P8-44 снят. Отклонения: второй стенд `bridgeTransport` в `main-menu.e2e` для состава меню гостя; `guest-registration.e2e` на мост-контроллере (проверяет группу); тест «группа → pass» снят (покрыт «чужая группа → pass»); `afterEach` с возвратом глобального логгера в блоке группы.

### Автор 2a (`migrator`, Sonnet, `low`)

`SchoolBridge.install`, `SchoolBridgeInstallSpec`, `main.ts`, обязательный `schoolController`, группа сообщества дословно, хвост `BridgeWorld` → `install`. Зелёный с первого гейта: 3618 pass. Отклонение: `routesLogger?` — у `LegacyBotRoutes` логгер `@u7-scl/core/shared`, у диспетчера — `dmg-core`; `main.ts` передаёт явно.

### Автор 2b (`migrator`, Sonnet, `low`)

Сверка таблицы «Было → станет» — все строки закрыты; удалён каталог `controllers/school/`, `renderSchoolReviewCard`, `Routes.school.info/reviews`, алиас `tsconfig.json`. Зелёный с первого гейта: 3581 pass, граф 190/248. Проверка Р-9: в `ui/open-school/src`, `src/ui`, `src/bridge` из признаков C-DEBT-41 — только `BotRequestContext.run` в тестах ошибок группы мост-контроллера.

### `dmg-reviewer` (Sonnet) — `error` нет

Таблица «Было → станет» выполнена, сценарии не потеряны; критерии 3, 4, 7, 9 сверены; перенос группы дословный; правила без нарушений. Minor: (1) grep `controllers/school` попадает в строку-фикстуру `scripts/ui-code-scanner.test.ts:162` — оставлено (не код); (2) мёртвая ветка `streams` заглушки — удалена. Question: `routesLogger?` — оставлено (`main.ts` передаёт явно). Остатки имён старой школы в `create-ui-app.test.ts` — исправлены; `app-controller.ts:26,105` — Ф8. Кандидат в чистку: `group-events.e2e` P1-45…P1-48 частично дублирует тесты мост-контроллера — уходит в Ф7 (перенос на сигналы).
