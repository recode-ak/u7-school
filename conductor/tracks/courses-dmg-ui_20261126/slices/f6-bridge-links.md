# Бриф Ф6: мост, входы, ссылки в боте

Трек — [spec.md](../spec.md) (Р-5, ФР-6, ФР-8, критерии 2 (e2e), 4, 5), [plan.md](../plan.md) «Фаза 6». Режим — «Стандарт»: граница двух механизмов, внешние ссылки, новое хранилище. Бриф — оркестратор (Opus `high`), 2026-11-27. Входы: хвосты Ф2 ([f2-link-entry.md](./f2-link-entry.md) «Хвосты для Ф6»), риски Ф5 ([f5-notifications.md](./f5-notifications.md) П-5, П-11, «Риски»), вопросы Ф3 ([f3-wishes.md](./f3-wishes.md) «Вопросы на следующие фазы»). Сверено с кодом: `bridge/*` (`SchoolBridgeController`, `Handoffs`, `LegacyExits`, `UpdateRoutes`, `BotDispatcher`), `OpenSchoolBot`, `OpenSchoolBotUiAppDef`, `create-ui-app.ts`, `main.ts`, `BotCommandMenu`, `FileConversationStore`, `CourseCatalogStory` (`menuButtons`, ветки `wish` / `apply` / `cancel*`), `learning/stories/hub.ts`, `core/ui-app.ts` (команды), выходы экранов `courses`, `ConversationExit`, `LinkStore`, `TelegramLinks`, правила UI-07, CH-02, TG-02, TG-05, `scripts/backup.sh`, `docs/backup.md`.

## Решения брифа

| # | Вопрос | Решение | Почему | Переиграть |
|---|---|---|---|---|
| П-1 | Мост-контроллер `course` | `CourseBridgeController` (`name: 'course'`) по образцу `SchoolBridgeController`: `menuButtons` — копия кнопки «📖 Курсы» (`priority: 12`, `action: 'course:course-catalog:list'`, то же описание); любой код `course:*`, кроме `bridge:*`, делегируется на свой якорь `course:bridge:<цель>`; на якоре — передача «в беседу» с адресом (П-2). Путь якоря `course/bridge` — второй путь моста (`BRIDGE_PATHS` — оба якоря; `UpdateRoutes` сверяет по нему) | Р-5. Свой якорь — мост `school` курсов не знает; делегирование меняет путь старой сессии — текст и `/link` идут беседе по общему правилу | Строка в контроллере |
| П-2 | Передача с адресом | `Handoff` `{ to: 'openSchool'; address?: AddressJson }`: `Handoffs.toOpenSchool(peer, address?)`. Диспетчер: адрес есть — `OpenSchoolBot.open(peer, id, address)` (сигнал `open`, D-UI-127), нет — `enter` (как сейчас). Мост код ссылки и адрес сам не разрешает — разбор и отказ у беседы («Ссылка не найдена.» и вход `start`) | Р-5 и D-OS-8: вход снаружи — адрес, своего API у моста нет; хвост Ф2 | — |
| П-3 | Цели старых кодов каталога | `wish:<moduleId>` → `ModuleWishScreenDef.at({ moduleId })`; `cancel-mod:<moduleId>` → тот же экран; `cancel:<courseId>`, `apply:<courseId>` → `CourseWishScreenDef.at({ courseId })`; всё прочее (`list`, уровни каталога, старые форматы) → вход каталога (П-4). Id из кода — недоверенные данные: битый id отсеивает `AddressCodec.decode` беседы | «Без тупиков» D-OS-8 — ближайший эквивалент: кнопки «Отменить» прошлых приглашений ведут на экран желания (там отмена), а не в каталог. Уточнение Р-5 («прочие → каталог») без смены смысла | Строка таблицы |
| П-4 | Каталог в приложении | `OpenSchoolBotUiAppDef.stories` + `BrowseCoursesStoryDef`; вход `courses` («Курсы», `CourseCardScreenDef.at({})`) с точкой `{ entry: 'courses', via: 'link', key: 'courses' }` — ссылка `t.me/<бот>?start=courses` | UI-07: экран достижим от входов (адрес моста граф не видит); CH-02: у входа есть точка. Точка `link` — готовая ссылка на каталог для афиш, без кода | Убрать точку и вход — граф покажет недостижимость |
| П-5 | «➡️ Следующий модуль», «🔁 Пройти модуль снова» | Открывают экран желания модуля; желание фиксирует «Хочу пройти модуль» на экране. Мост UC не зовёт. Код кнопок `learning` не меняется (`hub.test.ts` без правок) | **Нурболат, `q_28m4anjnsc` — вариант A** (2026-11-27): мост без логики (D-OS-8), тот же путь, что даст уведомление `learning` после переезда | Дёшево: мост зовёт `createModuleWish` до `open` |
| П-6 | Выходы с данными | `LEGACY_EXIT_CODES`: экран → выход → `(data: unknown) => string \| undefined` (данные — `v.safeParse` схемой выхода экрана; не прошли — `undefined`, выход не принят → вход «в начало»). Таблица: `schoolHub` — `streams`, `mainMenu` (как сейчас); `courseCard`, `moduleWish` — `mainMenu`; `courseWish` — `questionnaire {courseId}` → `Routes.questionnaire.resume(courseId)`, `mainMenu`; `streamInvite` — `enroll {streamId}` → `Routes.stream.enroll(streamId)`, `mainMenu`. `mainMenu` → `APP_CODES.mainMenu` | ФР-6, Р-6, Р-7. Ядро уже проверило данные схемой выхода; повтор проверки в мосте — тип и защита строки кода (id идёт в код с `:`) | Строка таблицы |
| П-7 | `/start <параметр>` | `UpdateRoutes`: команда `/start` с параметром по `LINK_CODE` или с ключом точки `link` приложения (`OPEN_SCHOOL_BOT_ENTRY_POINTS`) → беседе (`OpenSchoolBot.receive`: регистрация гостя, затем `TelegramUpdates` — `enter` с `param`). Прочий `/start` (без параметра, параметр не по формату) — старому, как сейчас | Р-8, ФР-8. Новый человек по ссылке регистрируется веткой беседы (`TelegramGuests`) | — |
| П-8 | Якорь старого при входе в беседу мимо моста | После ветки беседы на личном апдейте (нажатие ссылки уведомления, кнопка беседы, `/start <код>`): нет передачи и путь старой сессии не из `BRIDGE_PATHS` — диспетчер открывает у старого якорь `school:bridge:hold` (`legacy.open`): путь `school/bridge`, передачи нет, нового сообщения нет | Без якоря после ссылки уведомления или `/start <код>` путь старой сессии прежний: `/link` и текст ушли бы старому при живом экране беседы (риск Ф5 «ввод после ссылки»). Одно открытие старого — только на смене механизма | Убрать ветку — вернётся риск Ф5 |
| П-9 | `/link` | `UpdateRoutes`: `/link` → беседе, если путь старой сессии из `BRIDGE_PATHS`, иначе — старому. Старый: `SchoolBridgeController.handleCommand('link')` — `stop` с заметкой «🔗 Ссылку можно получить только на экранах школы и курсов.» (черновик). Нет живого экрана у беседы (после выхода) — её заметка «Здесь нет экрана для ссылки.» | ФР-6 «чей апдейт», spec «за рамками: ссылки на экраны старого механизма». Ответ старому — в мост-контроллере: старые контроллеры не дорабатываются | Текст |
| П-10 | Хранилище ссылок | `FileLinkStore implements LinkStore` — `runners/u7-bot/src/ui/file-link-store.ts`, рядом с `FileConversationStore`. Каталог — `${DB_DIR}/links/open-school-bot` (`OPEN_SCHOOL_BOT_LINKS`), файл `<код>.json` с `AddressJson`. `get` и `put` сами проверяют `LINK_CODE` (не по формату: `get` → `undefined`, `put` → бросок); `get`: нет файла — `undefined`, битый JSON — `undefined`, иной сбой — бросок; `put` — временный файл и `rename`. Коллизию решает пакет (`get` до `put`) | Хвост Ф2 и аудит: формат проверяет и хранилище (код — имя файла). Бросок порта беседа гасит заметкой | — |
| П-11 | Рост хранилища | Предела и срока нет, долга нет: в хранилище попадает только адрес живого экрана (ссылка таблицы беседы, не адрес от человека), то есть экран, который домен человеку открыл; число адресов ограничено сущностями × экраны (сотни записей по ~200 байт). Пересмотр — экран со свободным параметром (поиск, текст) | Хвост Ф2 «рост хранилища» | Предел — в `FileLinkStore` |
| П-12 | Данные и бэкап | `data/links/` — живые незащищённые данные (параметры адреса — данные человека): список данных `AGENTS.md`, строка в `docs/backup.md`; `scripts/backup.sh` не правится — бэкап берёт всё вне `EXCLUDE`. В git не попадает (`.gitignore` — проверить, `data/` уже игнорируется) | ФР-8, хвост Ф2 | — |
| П-13 | Меню команд и ссылки бота | `BotCommandMenu`: `+ { command: 'link', description: 'Ссылка на этот экран' }` (после `cancel`). `OpenSchoolBotSpec.links?: ConversationLinks` → в `Conversations`; `main.ts` — `{ store: new FileLinkStore(…), url: TelegramLinks.url(bot.botInfo.username) }` после `bot.init()`; `BridgeWorld` — `FileLinkStore` во временном `dbDir` мира (имя бота мира — `open_school_test_bot`) | ФР-8. Меню публикует раннер (команды держит старый механизм), `TelegramMenu.reserved` не нужен | — |
| П-14 | Сборка моста | `SchoolBridge` → `TransitionBridge` (`bridge/transition-bridge.ts`; имя — автору по NM, если найдёт точнее): оба мост-контроллера, `exits`, диспетчер над одними передачами. `createUiApp`: опция `courseController: U7BotController` — от моста, как `schoolController`; `UiAppBundle.courseController` — тот же тип. `CoursesController` остаётся в коде до Ф7 (его тесты собирают `U7BotUiApp` сами) | Мост больше не только школы. Имя `course` у двух контроллеров одного `U7BotUiApp` невозможно — старый уходит из сборки бота здесь | Дёшево |
| П-15 | `refresh` экрана желания курса | `CourseWishScreenDef.refresh: [{ event: WishEvents.confirmed, params: { courseId: 'courseId' }, subject: 'userId' }]` | Вопрос Ф3 (тактика): экран `pending` после анкеты в сообщениях старого механизма иначе показывает «Продолжить анкету» до перечитывания. События отказа от анкеты у желания нет — только `confirmed` | Убрать строку |
| П-16 | Ссылки на экраны с параметрами-целями | Флаг «без ссылки» не нужен: адрес в хранилище — только адрес живого экрана (П-11); `streamInvite` с несогласованными `streamId` / `targetId` собрать снаружи нельзя; открывший видит свои данные (`listUserWishes`, `canCancel`) | Хвост Ф2 (П-1 Ф2) | Флаг экрана — без поломки кодов |
| П-17 | Описания событий желаний | `WishEvents.invited` / `confirmed` — `description` без удалённых сторис `wish-invite` / `wish-confirmed` («уведомление `dmg-ui` `wishInvited`» / «`wishConfirmed`») | Хвост Ф5: описание лжёт | — |

## Границы

- Домен: `platform/domain/src/wish/wish/wish.events.ts` — только `description` (П-17).
- Описание: `platform/ui/src/courses/wish-course/course-wish.screen.ts` (`refresh`), `runners/u7-bot/src/ui/open-school-bot.ui-app.ts` (сторис, вход), `open-school-bot.const.ts` (точка `link`, `OPEN_SCHOOL_BOT_LINKS`).
- Мост: `runners/u7-bot/src/bridge/` — `course-bridge-controller.ts` (новый), `bridge.const.ts` (`COURSE_BRIDGE`, `COURSE_BRIDGE_MENU_BUTTON`, `BRIDGE_PATHS`, `SCHOOL_BRIDGE.hold`, `LEGACY_EXIT_CODES`), `bridge.types.ts`, `handoffs.ts`, `legacy-exits.ts`, `update-routes.ts`, `bot-dispatcher.ts`, `school-bridge-controller.ts` (`hold`, `/link`), сборка моста (П-14) и их тесты.
- Оболочка: `ui/open-school-bot.ts` (`open`, `links`), `.types.ts`, `ui/file-link-store.ts` (новый), `create-ui-app.ts`, `main.ts`, `infra/bot-command-menu.ts`, `tests/helpers/bridge-world.ts`.
- Данные и документы: `AGENTS.md` (список данных), `docs/backup.md`.
- Не трогать: `controllers/courses/**` и `Routes.course.*` (Ф7), `controllers/learning/**`, старые e2e на `CoursesController` (Ф7, TST-08), пакеты `dmg-core` / `dmg-ui`, `data/`.

## Было → станет

| Было | Станет | Вид |
|---|---|---|
| «📖 Курсы» — каталог старого механизма | Каталог `dmg-ui` (`browseCourses`) через мост | Р-5 |
| «➡️ Следующий модуль» / «🔁 Пройти модуль снова» — одно нажатие фиксирует желание, «✅ Записали!» | Экран желания модуля → «Хочу пройти модуль» (на нажатие больше; видно, на что записываешься, можно передумать) | П-5, Нурболат |
| «🗑️ Отменить желание» прошлых приглашений — подтверждение W05 / W05-M | Экран желания своей цели, там отмена с подтверждением | П-3 |
| Прочие кнопки прошлых сообщений каталога — уровень каталога по формату кода | Каталог с начала | Р-5 |
| «Продолжить анкету», «📝 Записаться», «↩️ Главное меню» новых экранов — хаб школы (Ф5) | Анкета курса, запись на поток, главное меню старого | П-6 |
| Ссылок на экраны нет; `/start` с параметром — главное меню | `/link` → `t.me/<бот>?start=<код>`; по ссылке — тот же экран по правам открывшего; `t.me/<бот>?start=courses` — каталог | ФР-8 |
| После ссылки уведомления текст и команды идут старому | Путь старого — якорь моста: текст и `/link` — беседе | П-8 |
| Экран желания курса после анкеты — прежний до нажатия | Перечитывается по `wish.confirmed` | П-15 |

## Шаги

0. **Описание** (оркестратор, Opus — мелкие правки Def): П-4, П-15, П-17; `arch:check`, `graph` — прирост объяснить (сторис каталога в приложении, вход, точка, `refresh`). Не коммитится отдельно.
1. **Red** (`dmg-test-designer`, Sonnet). Минимум по TST-08 / TST-09; транзит пакета (разбор кода, коллизия, отказ «Ссылка не найдена» внутри беседы) — уже покрыт в `dmg-ui`, здесь — только сборка проекта.
   - Unit: `UpdateRoutes` — `/start <код>`, `/start courses`, `/start <не по формату>`, `/link` по пути (оба якоря и чужой путь); `LegacyExits` — пять строк таблицы, данные не по схеме — не принят; `CourseBridgeController` — кнопка меню, цели П-3, якорь; `SchoolBridgeController` — `hold` без передачи, `/link`; `BotDispatcher` — передача с адресом → `open`, якорь П-8 (есть / нет передачи, путь уже якорь); `FileLinkStore` — круг `put` / `get`, код не по формату, нет файла, битый JSON; `BotCommandMenu` — `link`.
   - Сквозные (`BridgeWorld`, файл `tests/e2e/courses-bridge.e2e.test.ts`): «📖 Курсы» в главном меню (порядок кнопок как сейчас) → каталог; «➡️ Следующий модуль» и «🔁 Пройти модуль снова» (кнопки сообщений `learning`) → экран желания → «Хочу» → желание зафиксировано (критерий 4); прошлая кнопка `course:course-catalog:lessons:…` → каталог; выходы «Продолжить анкету», «📝 Записаться», «↩️ Главное меню» — экран старого; `/link` на экране беседы → ссылка, второй человек `/start <код>` → тот же экран со своими данными (критерий 5, два человека мира); битый код → заметка и хаб; `/link` на экране старого — ответ без ссылки; ссылка уведомления приглашения → затем `/link` даёт ссылку (П-8).
   - `hub.test.ts` (`learning`), `bot-dispatcher`, `update-routes` — зелёные без правок, кроме новых веток.
   - Отчёт: сценарии, red — падения по отсутствию кода.
2. **Реализация.**
   - (а) Мост-контроллер `course` (П-1, П-3), кнопка меню, константы — flash через pi (`dmg-ui-author`, `scripts/pi-role.ts`; перед запуском `free -h` ≥ 3 ГиБ), по образцу `SchoolBridgeController`.
   - (б) `Handoffs`, `LegacyExits`, `UpdateRoutes`, `BotDispatcher` (П-2, П-6–П-9), `OpenSchoolBot.open` и `links`, `FileLinkStore`, сборка моста и `createUiApp` (П-14), `main.ts`, `BotCommandMenu`, `BridgeWorld`, `AGENTS.md`, `docs/backup.md` — `dmg-ui-author` (Sonnet).
   - Гейт: `bun run check`, `arch:check`, `dmg:check`, `graph`; снимки — `bun test -u` без `CI` (bun 1.4.4). Один коммит со шагом 0.
3. **Ревью** (`dmg-reviewer`, Opus `high`) и **аудит** (`dmg-security-auditor`, Opus): граница доверия (`/start` параметр, коды каталога, данные выхода в строке кода старого), `FileLinkStore` (имя файла из кода, `rename`), якорь П-8 (не ломает ввод старого и отсев повторов), лог без кода и адреса.

## Критерии приёмки Ф6

1. Сквозные шага 1 зелёные: «📖 Курсы» → каталог; кнопки `learning` → экран желания → желание зафиксировано; три выхода ведут в старый механизм с данными; `/link` и переход по ссылке — у двух людей, битый код — отказ без падения.
2. `data/links/` — в списке данных `AGENTS.md` и в `docs/backup.md`; в git не попадает.
3. `bot-dispatcher`, `update-routes`, `hub.test.ts` зелёные; `check`, `arch:check`, `dmg:check`, `graph` зелёные, прирост графа объяснён.
4. Аудит без `error`.

## Правила

`UI-07`, `UI-17`, `CH-02`, `TG-02`, `TG-04`, `TG-05` (`dmg-ui`); `ERR-01`, `ERR-07`, `TST-03`, `TST-08`, `TST-09`, `CODE-04` (`dmg-core`); `ARC-13`, `ARC-14`, lint D-OS-7 (проект). Решения: D-OS-8, D-UI-64, D-UI-90, D-UI-127.

## Риски

- **Якорь П-8 и старое `open`:** `legacy.open` с ответом без экрана — проверить, что прежний экран старого не дублируется и ввод не ломается; новый человек без старой сессии — сессия заводится якорем. Падает — вернуть оркестратору, не обходить.
- **Двойной вход в одном апдейте:** передача с адресом (П-2) и якорь (П-8) не исполняются вместе: якорь — только без передачи.
- **Кнопка ушедшего экрана беседы** («Эта кнопка устарела») тоже ставит якорь: текст потом идёт беседе без живого экрана — её ответ безвреден; отдельной ветки нет.
- **Тестовый мир — один Telegram у dev-режима:** `/link` у второго человека в живом боте проверяется только в общем релизе (план, риски) — e2e на `BridgeWorld` с двумя людьми закрывает критерий 5.
- **Номера ID:** новых D-UI / UI / DISC-UI бриф не заводит; появятся — по `numbering.md`, после подъёма тега (DOC-07).

## Открытые вопросы

Нет: стратегический («Следующий модуль») решён Нурболатом (`q_28m4anjnsc`, A), остальное — тактика брифа.

## Отчёты

**Шаг 0 (оркестратор).** П-4, П-15, П-17: `BrowseCoursesStoryDef` и вход `courses` в приложении, точка `link` `courses`, `refresh` у `courseWish`, описания `WishEvents`; тест дерева приложения — третий корень `browseCourses` (→ `wishCourse`). `arch:check` чистый, граф 239 / 336 → 241 / 341 (вход, точка, рёбра приложения).

**`dmg-test-designer` (Sonnet), шаг 1 — red.** Новые: `bridge/course-bridge-controller.test.ts`, `ui/file-link-store.test.ts`, `tests/e2e/courses-bridge.e2e.test.ts` (12 сквозных); дополнены `update-routes`, `legacy-exits`, `bridge.const`, `school-bridge-controller`, `bot-dispatcher`, `bot-command-menu`. 99 pass, 29 fail — по отсутствию кода (проверено оркестратором). Выбор теста: якорь `school:bridge:hold`; id сигнала `open` — `bridge:<update_id>`; `FileLinkStore(dir)`; кнопки `learning` и прошлые кнопки каталога — через `plantLegacyScreen`; «Продолжить анкету» — путь `questionnaire/fill`. `BridgeWorld` не тронут — его правка (сборка моста, `courseController`, `links`) — автору. ≈186k токенов, 7 мин.

Решение оркестратора (тактика): шаг 2 (а) и (б) — один автор Sonnet: мост-контроллер мал (~40 строк) и делит файлы с (б) (`bridge.const.ts`, `handoffs.ts`); два исполнителя на одних файлах дороже.

**`dmg-ui-author` (Sonnet), шаг 2 — реализация (а) и (б).** `CourseBridgeController`, константы моста, `Handoffs` с адресом, `BotDispatcher` (`open`, якорь П-8), `UpdateRoutes` (`/start <код | ключ>`, `/link`, `BRIDGE_PATHS`), `LegacyExits` с данными, `SchoolBridgeController` (`hold`, `/link`), `OpenSchoolBot.open` и `links`, `FileLinkStore`, `SchoolBridge` → `TransitionBridge` (`git mv`, тесты рядом — NM-01), `createUiApp` (`courseController` от моста), `main.ts`, `BotCommandMenu`, `BridgeWorld`, `AGENTS.md`, `docs/backup.md`; пути и имена в `architecture/frontend.md`, `debt/tests.md` (T-DEBT-19), `debt/code.md`. Отступление: цель якоря — uuid, иначе каталог (`Def.at` на битом id бросает). Правки тестов: тип контроллера в тесте, `open` у подставной беседы, якорь П-8 в двух тестах сборки (нажатие ушедшей ссылки хаба гасит экран старого — по «Рискам» брифа), капсула данных 0.5.0 — прежняя кнопка каталога → каталог беседы. `check` — 3847 pass, 0 fail (проверено оркестратором); граф 241 / 341; снимки без изменений. ≈166k токенов, 8 мин. Заметки автора: `/start@бот <код>` и `/link@бот` уходят старому (в личном чате Telegram так не шлёт); П-8 на кнопке ушедшего экрана беседы гасит живой экран старого — бриф это принимает, сужение требует признака «беседа открыла экран» (работа в `dmg-ui`).
