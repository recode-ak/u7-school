# Бриф среза: школа на манифестах `dmg-ui` (Ф2)

Фаза 2 трека `dmg-ui-school_20261118`. Это эталон: первый UI-модуль u7-school на `dmg-ui` 0.3.0. Закрывает ФР-3…ФР-10 (удаление `ui-spec.md` — Ф6) и критерии 2, 3 (без удаления), 4 и 5 (список). Черновик — `dmg-tech-lead` (Opus, `high`), решения orchestrator — раздел «Решения orchestrator».

## Границы

Раскладка — по ответу на Q1 (вариант B, Нурболат, 2026-11-18): нейтральная к каналу часть — отдельный пакет, канал — в раннере.

**Новый пакет `ui/open-school/` (`@u7-scl/ui`)** — набор UI, реестр кода, UI-модуль `school`, тесты кода.
- `package.json` по образцу `modules/wish/package.json`: `name: "@u7-scl/ui"`, `version: "0.1.0"`, `private`, `type: module`, `module: "src/index.ts"`, `exports: { ".": "./src/index.ts" }`; `scripts` как у соседей (`test`, `lint`, `tslint`, `format`, `check`); `dependencies` — `@u7-scl/domain: workspace:*`, `dmg-core` и `dmg-ui` теми же тегами (`#v0.6.2`, `#v0.3.0`), `valibot: ^1.5.0` (код импортирует его напрямую; новым для проекта не является).
- `tsconfig.json`: `{ "extends": "../../tsconfig.json", "compilerOptions": {} }`.
- `src/index.ts` — единственный вход: `OpenSchoolUiSetDef`, `OpenSchoolCodes`, `SchoolUiModuleDef`, `ExploreSchoolStoryDef`, три `*ScreenDef`, тип `SchoolFacts`. Код экранов не отдаёт — его лениво грузит `OpenSchoolCodes`.

**Канал — в раннере, `runners/u7-bot/src/ui/bot/`:** приложение UI (Telegram), точки входа, представления `chat-ui`, снимки примеров.

**Тесты:** код экранов — в пакете; сценарий на `MemoryBotApi` — `runners/u7-bot/tests/ui/school-screens.story.test.ts`, мир — `runners/u7-bot/tests/helpers/ui-chat-world.ts`; `scripts/ui-code-scanner.test.ts`, правки `scripts/arch-check.test.ts`, `scripts/open-school.graph.test.ts`.

**Корень и `scripts/`:**
- `package.json`: в `workspaces` — `"ui/*"` после `"modules/*"`; в `devDependencies` — `dmg-ui` тем же тегом (`scripts/` импортирует `dmg-ui/graph`, `dmg-ui/chat-ui`, `dmg-ui/tg-bot`; сейчас работает только поднятием из раннера).
- `runners/u7-bot/package.json`: `"@u7-scl/ui": "workspace:*"`; `bun install` обновит `bun.lock`.
- `tsconfig.json` (`paths`) — не меняется: пакет разрешается ссылкой workspace, как `@u7-scl/user`, `@u7-scl/peer-review`. Если `tsc` не разрешит — `"@u7-scl/ui": ["./ui/open-school/src/index.ts"]` по образцу `@u7-scl/app`.
- `biome.json`: `code-02-class-members.grit` — на `ui/*/src/**` и `runners/*/src/ui/**`; `arc-09-no-env.grit` — плюс `ui/*/src/**`; `noRestrictedImports` уровня `error` на `ui/*/src/**` (без `*.test.ts`) с белым списком Р-11 — ранний сигнал, как у домена (ARC-02); отдельный override для тестов пакета с тестовыми входами.
- `scripts/arch-check.ts`: `SOURCE_GLOBS` → `'{platform,modules,authoring,runners,ui}/*/src/**/*.ts'` (сами включаются ARC-04 `checkContractImports`, `DebtChecker`, `PackageEntries` D-UI-1); `UiCodeScanner` — в `runDomainCheck`.
- `scripts/domain-arch.ts`: в `RUNNERS` — `ui/*/src`. По `layers.md` пакета `dmg-core` UI — входной адаптер; `AssemblyChecker` машинно даст ARC-08 (пакет не импортирует прикладные пакеты модулей и внутренности домена) и ARC-06 (прикладные пакеты модулей не импортируют `@u7-scl/ui`). Строка нарушения назовёт пакет «раннер» — комментарий: набор UI — часть входных адаптеров (D-OS-1).
- `scripts/agent-gate.ts` — без правки: `loadWorkspaces` читает `workspaces` корня (`agent-gate.ts:171-193`), зависимые — по `dependencies`; правка в `ui/open-school` прогонит `check` его и `runners/u7-bot`.
- `visible: true` у трёх UC: `domain/src/stream/stream/uc/list-streams.uc.ts:9`, `domain/src/peer-review/review/uc/list-scope-reviews.uc.ts:14`, `domain/src/user/user/uc/get-users-by-ids.uc.ts:14`.

**Не трогать:** `runners/u7-bot/src/controllers/school/**` (с `ui-spec.md`); `controllers/shared/routes.ts`, `create-ui-app.ts`, `main.ts`, `@u7-scl/core/ui`, `BotTransport`, `platform/*`, все e2e — в бот ничего не включается; `state` и события домена, `data/`; репо `dmg-ui` и `dmg-core`. `TelegramMenu.publish()` нигде не вызывается.

## Решения брифа

Образец — учебный набор пакета: `packages/core/testing/example`, `packages/chat-ui/testing/example`, `packages/tg-bot/testing/example`.

- **Р-1. Состав.** Одна сторис «Знакомство со школой», три экрана: хаб, сведения, отзывы. Экрана «Сообщество» нет — ссылка `TextBuilder.link` в тексте хаба (у старой `CommunityStory` экрана тоже не было, `community.story.ts:33-51`). Сторис — цель, а не экран (§9.1); одной хватает для UI-03, UI-04, UI-07.
- **Р-2. Переходы.**
  - Хаб: действия `info` → сведения, `reviews` → отзывы с `page: 0`; выходы `streams` («Потоки») и `mainMenu` («Главное меню») — действия без `uc`, `done` возвращает `exits.*.with()`.
  - Сведения и отзывы: явное действие `hub` («⬅️ Назад в школу») → хаб; переход виден в графе и не зависит от пути беседы.
  - Представления сведений и отзывов убирают вариант `back` (`kit.options.filter(o => o.kind !== 'back')`, гайд channel-package §5) — нет двух «Назад».
  - До Ф3 выход открывает вход `start` (хаб с текстом выхода); в Ф2 проверяется только исход `exited` на исполнителе.
- **Р-3. Вход.** Вход приложения `start` → `SchoolHubScreenDef.at({})`; точка входа `{ entry: 'start', via: 'command', key: 'start' }` — для TG-05 и CH-02. На время перехода `/start` принимает старый механизм (диспетчер Ф5): граф говорит «/start → хаб», и это неправда до переноса главного меню — в долг моста (Ф5). В коде — комментарий CODE-04 у константы, без маркеров временности (их ловит DebtChecker). Точек `menu` нет, меню не публикуется.
- **Р-4. Сведения о школе — данными при сборке.** Тип `SchoolFacts` — в пакете (`ui/open-school/src/school/school-facts.types.ts`), узкий, структурно совместимый с `School`: `id`, `name`, `description`, `address`, `contacts{phone, site?}`, `mentors`, `communityGroup{url}`; `app.school` и `TEST_SCHOOL` передаются как есть. Реестр кода — класс `OpenSchoolCodes.of(facts): CodeLoaders` (не функция, как `exampleCodes` пакета: классы вместо хелперов); код экранов получает `facts` в конструктор. Пакет не импортирует `@u7-scl/app`: в его тестах — `SCHOOL_FACTS` из `ui/open-school/src/school/school-facts.test-kit.ts`; раннер (Ф4) и граф передают `app.school` или `TEST_SCHOOL`.
- **Р-5. Хаб.** `reads: [GetUsersByIdsUcDef]`, `userIds = facts.mentors`; пустой список — без вызова. Отказ или пустой ответ → хаб без строки «Наши менторы», `load` возвращает `ok` (как старый `try/catch`, `school-hub.story.ts:52-60`): строка декоративная, отказ не должен закрывать хаб.
- **Р-6. Отзывы.** `page` — параметр адреса (целое ≥ 0), кэша диалога нет. `load` на каждой странице:
  1. `listStreams({ schoolId })`; потоков нет → пусто, без `listScopeReviews` (как `school-reviews.story.ts:79-85`);
  2. `listScopeReviews({ scopeIds, filter: { direction: 'student_mentor' } })`;
  3. `getUsersByIds` — только два id показанной карточки (ментор и автор); старый код просил всех сразу (`:100-101,125-132`) и упал бы при числе людей > 100 (`get-users-by-ids.uc.ts:7`).

  `page` больше последней → последняя; `data.index` — фактический номер, листание идёт от него. Неизвестное имя → поле не задано, представление пишет «неизвестно».
- **Р-7. Тексты, дата, представления.** `TextBuilder` (жирный заголовок, ссылка), без `MdText` и экранирования; подписи прежние, с эмодзи. Дата — в представлении: `LocalZone.of(view.context.timeZone).formatDate(createdAt)` (D-90; зону даёт порт места — зона школы, Ф4). Подписи исходов (`OUTCOME_LABELS`) копируются в представление отзывов: старые лежат в файле с `MdText` (`peer-review/stories/review-render.ts:26-31`), копия уходит с переходом peer-review. Представления — в раннере (`runners/u7-bot/src/ui/bot/school/`): привязаны к каналу «мессенджер» (`dmg-ui/chat-ui`; web — другой контракт), им нужен `LocalZone` из `@u7-scl/app`, второго мессенджера нет. Триггер переезда — второй раннер-мессенджер: представления уходят в `ui/open-school/src/chat/` входом `@u7-scl/ui/chat`.
- **Р-8. Отказы.** Своих `catches` нет (у трёх UC `errors: []`): отказ — вид отказа беседы с «Повторить» и «В начало» (ФР-9, D-UI-20).
- **Р-9. Примеры и снимки.** Примеры — в `examples` экранов пакета; снимки — в раннере (снимок проверяет представление, а оно в канале). Подробно — раздел «Примеры и snapshot».
- **Р-10. Граф.** `scripts/open-school-ui.graph.ts` берёт `OpenSchoolUiSetDef`, `OpenSchoolCodes` из `@u7-scl/ui`, а `OpenSchoolBotAppDef`, `openSchoolBotViews`, `OPEN_SCHOOL_BOT_ENTRY_POINTS` — относительным путём `../runners/u7-bot/src/ui/bot/…` (как `scripts/test-preload.ts:10`, без нового псевдонима). `arch:check` получает поставщиков сам через `DomainArch` (`scripts/domain-arch.ts:28-29`). Подробно — раздел «Граф».
- **Р-11. Проверка кода UI — класс `UiCodeScanner`** (`scripts/ui-code-scanner.ts`, в `runDomainCheck`, по образцу `PackageEntries` Ф1). Две зоны:
  1. **Пакет набора UI `ui/*/src/**/*.ts` — белый список импортов:** `dmg-ui`, `dmg-core`, `valibot`; `@u7-scl/domain` (корень — `OpenSchoolAppDef` для `UiSetDef.app`), `@u7-scl/domain/<m>/contract`, `@u7-scl/domain/<m>/testing`, `@u7-scl/domain/shared`; относительные пути внутри своего `ui/<p>/`; только в `*.test.ts` и `*.test-kit.ts` — `bun:test`, `dmg-ui/testing`, `dmg-ui/testing/fixtures`, `dmg-core/testing`. Всё прочее — нарушение (`@u7-scl/app`, `@u7-scl/core*`, раннеры, прикладные пакеты модулей, `dmg-ui/chat-ui|tg-bot|web-ui|server|graph`, `grammy`, `node:*`, относительный путь за пакет). Белый список, а не запреты: запреты пропустили бы канальные входы и транспорт.
  2. **Канал `runners/*/src/ui/**/*.ts` — запрет** `@u7-scl/core` и подпутей; `@u7-scl/app` (`LocalZone`) и входы канала разрешены.
  3. **Обе зоны — запреты текста:** слово `MdText`, `init(resolve`, поле класса с `!:`, `AsyncLocalStorage`.

  Строка — `<файл>:<строка>: <что> — <почему>`; ID: импорты — `D-OS-1`, `AsyncLocalStorage` — `C-DEBT-41`, остальное — причина словами; без ссылок на трек. Готовые проверки покрывают часть (`AssemblyChecker` — ARC-08/ARC-06, `checkContractImports` — ARC-04), но `@u7-scl/app`, `@u7-scl/core`, раннеры и канальные входы ARC-08 входным адаптерам разрешает — поэтому свой сканер, а `biome` — ранний сигнал. Проверка `dependencies` по `package.json` не нужна (Bun поднимает workspace в корневой `node_modules`, правду говорят импорты); совпадение списка с импортами сверяет ревью.
- **Р-12. Тесты.** Код экранов — в пакете, на `RuntimeKit` из `dmg-ui/testing/fixtures`: `new RuntimeKit(OpenSchoolCodes.of(SCHOOL_FACTS), OpenSchoolUiSetDef)`, ответы — `kit.ucs.answer(Def, …)`, вызовы — `kit.ucs.calls`. Сценарий на порте Bot API — в раннере, мир `ui-chat-world.ts` поверх `createTestApp`: `UiServer` с `ApiAppDispatch(app.apiApp)`; `Conversations` с `MemoryConversationStore`; `TelegramMessenger` на `MemoryBotApi`, `TelegramUpdates`, `TestUpdates`; тестовые порты `people`, `peers`, `places`, обёртка `callers` = `ok(await app.callers.resolve(…))`. Боевые порты — Ф4; мир переиспользуют Ф5 и Ф6.
- **Р-13. `visible: true`** у трёх UC — в том же шаге, что экраны (без экранов — UI-11, без признака — UI-12).
- **Р-14. Генератор** видов UI не знает (`dmg-core gen`: `module`, `aggregate`, `uc`, `er`, `job`, `dcs`, `dqs`) — файлы руками по образцу пакета.
- **Р-15. Мелкие правки:** `dmg-ui` — в `devDependencies` корня; `biome` — CODE-02, ARC-09, белый список пакета (раздел «Границы»).
- **Р-16. Имя пакета.** `@u7-scl/ui` — имя единственного набора UI; каталог `ui/open-school` — по приложению. При втором наборе пакет переименовывается в `@u7-scl/ui-<app>` (правило — в `naming.md`). Переиграть дёшево.

### Имена

| Вид | Def / `name` | Файл |
|---|---|---|
| `UiSetDef` | `OpenSchoolUiSetDef` / `openSchoolUi` (не совпадает с корнем домена `open-school`) | `ui/open-school/src/open-school-ui.set.ts` |
| реестр кода | `OpenSchoolCodes.of(facts)` | `ui/open-school/src/open-school-codes.ts` |
| тип | `SchoolFacts` | `ui/open-school/src/school/school-facts.types.ts` |
| сведения для тестов | `SCHOOL_FACTS` | `ui/open-school/src/school/school-facts.test-kit.ts` |
| `UiModuleDef` | `SchoolUiModuleDef` / `school` | `ui/open-school/src/school/school.ui-module.ts` |
| `StoryDef` | `ExploreSchoolStoryDef` / `exploreSchool`; `callers: ['user']`; `goal: 'чтобы узнать школу и решить, где учиться'`; исходы `streams`, `mainMenu` | `ui/open-school/src/school/explore-school.story.ts` |
| `ScreenDef` + код | `SchoolHubScreenDef` / `schoolHub`, `SchoolHubScreenCode` | `ui/open-school/src/school/school-hub.{screen,code}.ts` |
| | `SchoolInfoScreenDef` / `schoolInfo`, `SchoolInfoScreenCode` | `…/school-info.{screen,code}.ts` |
| | `SchoolReviewsScreenDef` / `schoolReviews`, `SchoolReviewsScreenCode` | `…/school-reviews.{screen,code}.ts` |
| тесты кода | — | `ui/open-school/src/school/school-{hub,info,reviews}.code.test.ts` |
| вход пакета | — | `ui/open-school/src/index.ts` |
| `UiAppDef` | `OpenSchoolBotAppDef` / `openSchoolBot`, `channel: DIALOG_CHANNEL`, вход `start` (подпись «Школа») | `runners/u7-bot/src/ui/bot/open-school-bot.app.ts` |
| точки входа | `OPEN_SCHOOL_BOT_ENTRY_POINTS` (один массив для графа и, в Ф4, для `TelegramUpdates`) | `runners/u7-bot/src/ui/bot/open-school-bot.const.ts` |
| `ChatViews` | `openSchoolBotViews = ChatViews.of(OpenSchoolUiSetDef, […])` | `runners/u7-bot/src/ui/bot/open-school-bot.views.ts` |
| представления | `SchoolHubView`, `SchoolInfoView`, `SchoolReviewsView` (`ScreenPresenter.of`: нужны ссылка и жирный) | `runners/u7-bot/src/ui/bot/school/school-*.view.ts` |
| снимки | — | `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts`, `__snapshots__/` |
| граф | `OpenSchoolUiGraph.providers(spec?)` | `scripts/open-school-ui.graph.ts` |
| проверка кода UI | `UiCodeScanner` | `scripts/ui-code-scanner.ts`, `.test.ts` |

Id в графе: `openSchoolUi`, `openSchoolUi/school`, `openSchoolUi/school/{exploreSchool, schoolHub, schoolInfo, schoolReviews}`; приложение `openSchoolBot`, точка `openSchoolBot/point-start-1`.

### Форма экранов

Схемы строгие (UI-19), у полей — `description` (UI-14).

- **Хаб.** `params: strictObject({})`; `data`: `{ name, description, mentors: string[], communityUrl }`; действия `info`, `reviews`, `streams`, `mainMenu`; выходы `streams`, `mainMenu`; примеры `full` (два ментора), `noMentors`.
- **Сведения.** `params: {}`, `reads: []`; `data`: `{ name, description, address, phone, site? }`; действие `hub`; примеры `withSite`, `noSite`.
- **Отзывы.** `params: { page }`; `data`: `{ review?: { mentor?, author?, authorOutcome?, stream?, createdAt, text }, index, total }`; действия `prev`, `next` (по `available`: `index > 0`, `index < total − 1`), `hub`; примеры `empty`, `single`, `middle` (2 из 3), `unknownNames`. Схема исхода — из контракта peer-review, если он её отдаёт; иначе `picklist`.

## Шаги

0. **Orchestrator — записи до red-тестов** (раздел «Документы»): D-OS-1, `AGENTS.md`, `rules.md`, `naming.md`, `index.md`. Агенты читают их как правила.
1. **Заготовка пакета** — orchestrator сам (механика, без логики; отступление — строкой в «Пилоте ролей»): `ui/open-school/{package.json, tsconfig.json, src/index.ts}` (в `index.ts` — только реэкспорт `OpenSchoolAppDef` для проверки риска (а) п. 10); `workspaces` корня, зависимость раннера, `dmg-ui` в `devDependencies` корня; `bun install`; `bun run check` и `arch:check` зелёные. Нужен, чтобы red-тесты падали на отсутствующем коде, а не на неразрешённом пакете.
2. **`dmg-test-designer`** (Opus, `high`) — red-тесты по таблице имён и разделу «Red-тесты фазы», прогон, убедиться, что красные. Снимки `.snap` не создаёт.
3. **Автор** (`general-purpose`, Opus, выжимка правил в промпте) — манифесты, код и вход пакета; приложение UI и представления в раннере; `visible: true` у трёх UC; примеры (снимки — первым зелёным прогоном); граф; `UiCodeScanner`, `SOURCE_GLOBS`, `RUNNERS` в `domain-arch.ts`; правки `biome` (Р-15).
4. **Гейт** — orchestrator: `bun run check` в корне и в `ui/open-school`; `bun run graph` (узлы UI есть, числа узлов и рёбер — в `summary.md` против 172/230); `bun run arch:check` (строк `UI`, `CH`, `TG`, `ARC`, `D-OS-1` — 0).
5. **Ревью** — `dmg-reviewer` (Opus, `high`) по чеклистам и ловушкам гайдов пакета `story-screen-notification.md` §7–8, `channel-package.md` §10, `telegram.md` §12 и по брифу; плюс: `dependencies` пакета совпадают с фактическими импортами, вход `index.ts` не отдаёт код экранов.
6. **Правки → черновик роли `dmg-ui-author`** — отдельной задачей плана; эталон — пакет `ui/open-school` вместе с `runners/u7-bot/src/ui/bot/`.

## Было → станет

**Прикладной слой (UI)**

| Было | Станет |
|---|---|
| `SchoolController` — реестр четырёх сторис и события группы (`controller.ts:28-36,42-112`) | `SchoolUiModuleDef`, одна сторис, три экрана; старый контроллер живёт до Ф6, события группы — до Ф7 |
| `SchoolHubStory` (`school-hub.story.ts:15-80`): меню (`:18-29`), `delegate` на каталог (`:39-44`), URL-кнопка (`:75`) | `SchoolHubScreenDef` и код; выходы `streams`, `mainMenu`; ссылка в тексте; пункт меню «Школа» — у мост-контроллера (Ф5) |
| `SchoolInfoStory` (`school-info.story.ts:32-53`) | `SchoolInfoScreenDef`, `reads: []`, данные из `SchoolFacts` |
| `SchoolReviewsStory` (`school-reviews.story.ts:43-139`): `cardPagedScreen` с `DialogCache` (`:58`) | `SchoolReviewsScreenDef`, `page` в адресе, три `reads` |
| `CommunityStory` (`community.story.ts:15-51`) — без экрана | нет: ссылка в хабе |
| `this.resolve.school` (`school-hub.story.ts:50` и др.) | `SchoolFacts` в конструктор кода через `OpenSchoolCodes.of(school)` |
| `renderSchoolReviewCard` с `MdText` (`review-render.ts:69-85`) | `SchoolReviewsView` с `TextBuilder` |
| `ui-spec.md` | примеры экранов и снимки (удаление файла — Ф6) |
| отзывы и менторы читаются от гостя (`u7-bot-ui-story.ts:259-271`) | от человека беседы, вызывающий `user` |

**Домен.** Только `visible: true` у `listStreams`, `listScopeReviews`, `getUsersByIds`; `callers`, политика, схемы не меняются; тестов на `visible` в проекте нет.

### UX и тексты (§9.1)

Серьёзных изменений нет: возможности не теряются, смысл действий и круг видящих те же. Решает orchestrator, строки — в `summary.md`.

| Где | Было | Станет |
|---|---|---|
| Хаб: сообщество | URL-кнопка «👥 Сообщество» (`school-hub.story.ts:75`) | строка-ссылка «👥 Сообщество школы» в тексте хаба, одно нажатие; у вида нет кнопки-ссылки |
| Хаб: менторы | строки нет, если имён нет или чтение упало | так же (Р-5) |
| Сведения: сайт | без сайта — заглушка «сайта пока нет, но скоро будет» (`school-info.story.ts:35-37`) | без сайта строки «Сайт» нет: заглушка ничего не сообщает |
| Отзывы: данные | снимок на момент входа, листание из кэша | каждая страница читает свежие данные; при новом отзыве «· i/N» может измениться посреди листания |
| Отзывы: номер вне диапазона | последняя или первая карточка | последняя (Р-6) |
| Отзывы: нечисловой номер (`school:reviews:list:abc`) | первая карточка | адреса нет: адрес по схеме, недекодируемый отвергает беседа (человек его не видит — это был сырой callback) |
| Неизвестное действие | экран «⚠️ Неизвестная команда» | ответ на нажатие «Такого варианта нет.» без экрана (беседа пакета) |
| Отказ UC | экран «Произошла внутренняя ошибка» с «⬅️ Меню» | вид отказа с `ErrorText`, «Повторить» и «В начало»; «В начало» — хаб школы, из хаба в меню — одно нажатие |
| Ушедший экран | старый штамп или гашение | отключённая кнопка с подписью нажатого (D-UI-67); Telegram Desktop 6.7.8 показывает такое сообщение как «не поддерживается» (`telegram.md` §7) — пункт ручной проверки Ф8 |
| Разметка | MarkdownV2 с экранированием | `entities`; видимо так же |

## Сохраняемое поведение

**Тексты и подписи.**
- Хаб: «🏫 {name}» жирным, описание, «Наши менторы: …»; подписи «📚 Потоки», «💬 Отзывы», «ℹ️ Инфо», «↩️ Главное меню».
- Сведения: «📍 Адрес:», «📞 Телефон:», «🌐 Сайт:» (если сайт есть).
- Отзывы: заголовок «💬 Отзывы о школе · i/N» (индикатор при N > 1); карточка «👨‍🏫 Ментор:», «👤 От: … (студент · <исход>)», «📚 Поток:», «📅 Дата: ДД.ММ.ГГГГ» в зоне школы, «💬 «…»»; пусто — «💬 Пока нет отзывов о школе.»; нет имени — «неизвестно»; подписи «◀️ Пред.», «След. ▶️», «⬅️ Назад в школу».

**Порядок отзывов** — как в выходе UC: группы по адресатам, внутри — по времени.

**Тесты старой школы** в Ф2 не меняются и зелёные: `create-ui-app.test.ts:52-61`, `stream-catalog.story.test.ts:174,195,212` (`school:hub:open`); e2e `main-menu`, `pagination`, `group-events`, `guest-registration`, `curious-showcase`, `questionnaire-ux`, `stream-enroll`, `transport`; `tests/streams/{catalog,view-stream}.integration.test.ts`, `tests/helpers/test-bot-transport.test.ts`.

**Станут красными без правильного кода UI:** `scripts/arch-check.test.ts:14-20` (`arch:check open-school: нарушений — 0`), `:54-56` (`runDomainCheck() == []`, сюда попадёт проверка чистоты). Тестов, перечисляющих состав модуля, нет — состав проверяют граф и `arch:check` (TST-09).

### Старый тест → новый

Пути кода экранов: `ui/open-school/src/school/…`; снимки и сценарий — в раннере. Старые тесты в Ф2 не удаляются, их сценарии переносятся в тесты экранов; двойное покрытие до Ф6 — плановое (TST-08), T-DEBT не нужен. «Код» — тесты кода на `RuntimeKit`, «снимок» — пример и снимок, «сценарий» — сценарий на `MemoryBotApi`.

| Старый тест | Судьба |
|---|---|
| `controller.test.ts:32` имя `school`; `:37` четыре сторис | снят: состав — граф и `arch:check` (TST-09) |
| `controller.test.ts:48` пункт меню «🏫 Школа» | Ф5: пункт держит мост-контроллер |
| `controller.test.ts:67` `hub:open` → карточка | заменён: код хаба + снимок `full` + сценарий (вход → хаб) |
| `controller.test.ts:96` `info:view`; `:124` `reviews:list` | заменены: код хаба, `info` и `reviews` → `moved` |
| `controller.test.ts:198,216,232,249,263,276,291,313` события группы | Ф6 (как есть в мост-контроллер), перенос — Ф7 с P1-45…P1-48 |
| `school-hub.story.test.ts:48` имя, описание, менторы | перенесён: код + снимок `full` |
| `:74` менторов нет → строки нет, вызова нет | перенесён: код (`calls` пуст) + снимок `noMentors` |
| `:94` пустой ответ → строки нет | перенесён: код; новый — отказ `getUsersByIds` → хаб без строки, `ready` |
| `:116`, `:133` «Потоки» → каталог, `delegate` | заменены: `streams` → `exited`, выход `streams`; передача в каталог — Ф3, Ф5 |
| `:140` кнопка сообщества по URL | заменён: фрагмент `link` на `communityGroup.url` в представлении; `text_link` в сценарии |
| `:157` меню (priority 10) | Ф5, мост |
| `:168`; `school-info.story.test.ts:107`; `community.story.test.ts:52` неизвестный action | сняты: действия объявлены манифестом; неизвестная ссылка — беседа пакета (TST-09) |
| `school-info.story.test.ts:38`; `school-reviews.story.test.ts:87`; `community.story.test.ts:15` имя и пустое меню | сняты: экран не вход, достижимость — UI-07 |
| `school-info.story.test.ts:45` поля и «Назад в школу» | перенесён: снимок `withSite` + код `hub` → `moved` |
| `:72` сайта нет; `:88` сайт есть | перенесены: снимки `noSite`, `withSite` |
| `school-reviews.story.test.ts:94` пусто + вызовы двух UC | перенесён: код (`calls` по порядку, вход) + снимок `empty`; новый — потоков нет → `listScopeReviews` не вызывается |
| `:122` одна карточка без листания | перенесён: код (`prev`, `next` недоступны) + снимок `single` |
| `:169` листание 1/N | перенесено: код (`next`/`prev` → `moved` на `page ± 1`) + снимок `middle`; «один вызов, кэш» снят — кэша нет (ФР-6) |
| `community.story.test.ts:32` URL из `resolve.school` | заменён: URL из `SchoolFacts` (код хаба) |
| `community.story.test.ts:47` URL из конструктора | снят: второго источника нет |
| `community.story.test.ts:60` «⚠️ Неизвестное сообщение» | снят: текст без поля — беседа; текст при живом экране — мост, Ф5 |
| e2e `school.e2e.test.ts:73` P1-14; `:98` P1-15 | сценарий (хаб → Инфо → Назад) + снимки `withSite`, `noSite` |
| `:107` P1-16; `:133` P1-17 листание и границы | сценарий на мире `CORE_EDUCATION`: 1/N без «Пред.», «След.» правит на месте, последняя без «След.», назад |
| `:187` P1-17 нечисловой номер | снят: адрес по схеме; новый — номер вне диапазона → последняя (код) |
| `:195` P1-20 URL-кнопка | заменён: `text_link` в сценарии |
| `:215` P1-22 неизвестное действие | снят (беседа пакета) |
| `:257` P1-18 нет отзывов; `:339` P1-19 неизвестные имена | код + снимки `empty`, `unknownNames`; e2e на мирах — Ф6 |
| `pagination.e2e.test.ts:125` S03, `:179` Каталог | не школьные («Школа» — путь к «Потокам», `:128`), до Ф6 без правки |
| `pagination.e2e.test.ts:237` P8-44, кэш чужой эпохи на отзывах школы | Ф6: перенести на листание peer-review (`DialogCache` остаётся у `reviews-for-me`, `my-reviews`, `scope-reviews`) или снять записью T-DEBT, если эпоху покрывает `platform/core/src/ui/bot/dialog-cache.test.ts` |
| `ui-errors.e2e.test.ts` | сценариев школы нет (`SCHOOL_GROUP_URL` — для `AppController`, `:54,153`); отказ школы (ФР-9) — новый тест кода: `status: 'refused'` |

## Red-тесты фазы

1. **Код экранов** — `ui/open-school/src/school/school-{hub,info,reviews}.code.test.ts` на `RuntimeKit` с `SCHOOL_FACTS`: все ветки Р-5 и Р-6; переходы и исходы (`moved` на адрес, `exited` с выходами `streams`, `mainMenu`); вход UC в `calls` (`schoolId`; `scopeIds` и `filter`; два id); отказ любого чтения у отзывов → `refused`; у сведений вызовов UC нет. Тест открытия каждого экрана ловит код без `done` (ловушка гайда §8).
2. **Представления и снимки** — `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts`: снимки по разделу «Примеры и snapshot»; точечно — в хабе фрагмент `link` на `communityUrl`; у сведений и отзывов нет варианта `back`; «неизвестно» в `unknownNames`; индикатора нет у `single`.
3. **Сценарий на порте Bot API** — `runners/u7-bot/tests/ui/school-screens.story.test.ts` на мире `tests/helpers/ui-chat-world.ts`: `/start` → хаб (`sendMessage` с `text_link` на URL сообщества и кнопками); «Отзывы» → карточка 1/N; «След. ▶️» → `editMessageText` того же сообщения, 2/N; «⬅️ Назад в школу» → хаб; «ℹ️ Инфо» → сведения. `requestId` — счётчик (`channel-package.md` §8).
4. **Граф** — `scripts/open-school.graph.test.ts`, в процессе через `new AppGraph(OpenSchoolGraph).build()`: узлы набора, модуля, сторис, трёх экранов, приложения и точки входа; рёбра `presents` и `reads` к трём UC. Прежний тест подпроцесса остаётся.
5. **Правила на подложенном нарушении** — `scripts/arch-check.test.ts`, по сцене на префикс (проверяется подключение, не сами правила):
   - `CH-02`, `TG-05`: `{ ...DomainArch, providers: OpenSchoolUiGraph.providers({ entryPoints: [] }) }` → код 1, строки `CH-02: вход start приложения openSchoolBot: нет точки входа` и `TG-05: приложение openSchoolBot: нет точки входа для /start`;
   - `UI-*`: вариант приложения с `stories: []` → `UI-05`/`UI-07`.
6. **`UiCodeScanner`** — `scripts/ui-code-scanner.test.ts` на файлах в памяти, как `package-entries.test.ts`:
   - зона пакета, нарушение — своя строка на каждый: `@u7-scl/app`, `@u7-scl/core/shared`, `@u7-scl/bot/…`, `@u7-scl/wish`, `dmg-ui/chat-ui`, `grammy`, `node:fs`, относительный путь в `runners/`, `dmg-ui/testing/fixtures` вне теста;
   - зона пакета, без нарушений: `dmg-ui`, `dmg-core`, `valibot`, `@u7-scl/domain`, `…/contract`, `…/shared`, относительный путь внутри пакета, `dmg-ui/testing/fixtures` в `*.test.ts`;
   - зона канала: `@u7-scl/core/ui` — нарушение; `@u7-scl/app`, `dmg-ui/tg-bot` — без нарушений;
   - обе зоны: `MdText`, `init(resolve`, поле `x!:`, `AsyncLocalStorage` — по строке;
   - файл вне зон не проверяется.

## Примеры и snapshot (D-80)

- Пример — в `examples` экрана пакета (`label`, `description`, `params`, `data`), проходит схемы (UI-20).
- Снимок текста — в раннере: `new ExamplePreview({ set: OpenSchoolUiSetDef, codes: OpenSchoolCodes.of(TEST_SCHOOL), renderer: new DialogRenderer(openSchoolBotViews, TELEGRAM_CAPABILITIES), context })` → `toMatchSnapshot()` на каждый пример; файл — `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts`, снимки — `runners/u7-bot/src/ui/bot/__snapshots__/`.
- `ExampleTelegramPreview` пакета не годится — привязан к учебному набору (`example-telegram-preview.ts:36-41`); JSON запроса Telegram проверяет сценарий (red-тест 3).
- Ловушка Bun: `toMatchObject` с асимметричным матчером мутирует объект — сравнивать через `toEqual`.

## Граф

`scripts/open-school-ui.graph.ts`:
- импорт `OpenSchoolUiSetDef`, `OpenSchoolCodes` — из `@u7-scl/ui`; `OpenSchoolBotAppDef`, `openSchoolBotViews`, `OPEN_SCHOOL_BOT_ENTRY_POINTS` — относительным путём `../runners/u7-bot/src/ui/bot/…`;
- на верхнем уровне `await ChatExamples.collect({ set: OpenSchoolUiSetDef, codes: OpenSchoolCodes.of(TEST_SCHOOL) })` — превью не вызывает `load` (D-UI-58);
- `OpenSchoolUiGraph.providers({ entryPoints = OPEN_SCHOOL_BOT_ENTRY_POINTS })` возвращает `new UiGraphProvider({ set: OpenSchoolUiSetDef, apps: [OpenSchoolBotAppDef] })`, `new ChatGraphProvider({ apps: [{ app: OpenSchoolBotAppDef, views: openSchoolBotViews, capabilities: TELEGRAM_CAPABILITIES, entryPoints }], examples })` (без `community` до Ф7), `new TelegramGraphProvider()`.

`scripts/open-school.graph.ts`: `{ def: OpenSchoolAppDef, providers: OpenSchoolUiGraph.providers() }`; `bun run graph` и `arch:check` получают его сами (`domain-arch.ts:28-29`, `arch-check.ts:47`).

## Внешние зависимости

- **Пакет `@u7-scl/ui`:** `dmg-ui` (корень; в тестах — `dmg-ui/testing`, `dmg-ui/testing/fixtures`), `dmg-core`, `valibot`; `@u7-scl/domain` — корень (`OpenSchoolAppDef`) и контракты `ListStreamsUcDef` (`callers ['user','guest']`), `ListScopeReviewsUcDef` (`callers ['user']` — в Ф4 человек регистрируется до приёма, иначе гость и отказ), `GetUsersByIdsUcDef` (`callers ['guest','user','system']`), схема исхода из контракта peer-review. UI-01 выполняется при `callers: ['user']` у сторис. Только query, D-41 не затронут.
- **Раннер (`ui/bot/`, тесты):** `@u7-scl/ui`; `dmg-ui/chat-ui` (`ChatViews`, `ScreenPresenter`, `TextBuilder`, `DIALOG_CHANNEL`, `DialogRenderer`, `Conversations`, `MemoryConversationStore`), `dmg-ui/tg-bot` (`TELEGRAM_CAPABILITIES`, `TelegramMessenger`, `TelegramUpdates`), `dmg-ui/server` (`UiServer`, `ApiAppDispatch`); тестовые `dmg-ui/tg-bot/testing`, `dmg-ui/testing`; `TEST_SCHOOL`, `LocalZone` из `@u7-scl/app`; `createTestApp` и миры — `tests/helpers`.
- **`scripts/`:** `@u7-scl/ui`, `dmg-ui/graph`, `dmg-ui/chat-ui` (`ChatExamples`, `ChatGraphProvider`), `dmg-ui/tg-bot` (`TelegramGraphProvider`), `TEST_SCHOOL`; файлы `runners/u7-bot/src/ui/bot/*` — относительным путём.
- Импорт `dmg-ui` — только по входам (D-UI-1, проверка Ф1).
- **Адаптеров** в Ф2 нет: порт Bot API на `grammy` и боевые порты — Ф4.

## Решения orchestrator

Очевидные (решены без вопроса, строки — в `summary.md`):

1. **«Сообщество» среди экранов в плане** (`plan.md:59`) — отдельного экрана нет, ссылка в хабе: у старого кода экрана тоже не было, экран ради одной ссылки — лишний шаг.
2. **Сайт без значения** — строки нет вместо заглушки.
3. **`ui-errors.e2e`** сценариев школы не содержит — переносить нечего, отказ покрывает тест кода.
4. **`pagination.e2e` P8-44** — решение в Ф6 (перенос или T-DEBT).
5. **`getUsersByIds` ≤ 100 id** — новые отзывы просят два id (невидимое улучшение).
6. **Граф «/start → хаб»** при `/start` у старого механизма — в долг моста, Ф5.
7. **Кнопка-ссылка (вопрос плана).** URL-кнопка в нынешнем боте одна — «👥 Сообщество» хаба (`school-hub.story.ts:75`); `kind: 'url'` пункта меню (`core/u7-menu.ts:18`) не используется; остальные ссылки уже в тексте (приглашение в группу потока `streams/stories/view-stream.story.ts:923-924`, ник ментора `courses/stories/wish-invite.story.ts:157,166`, контент уроков). Переходу кнопка-ссылка не нужна — пакет не правим; в Ф8 — кандидат в долг пакета с триггером «первый экран, где ссылка наружу — основное действие (оплата, урок, Mini App), или жалоба, что ссылку в тексте не находят».
8. **Записи на Ф8** (ФР-22): `ui-manifests.md` устарел — `defineUiApp`/`defineUiModule`/`defineStory`/`defineScreen` → `UiAppDef.define`/`UiModuleDef.define`/`StoryDef.define`/`ScreenDef.define`; `defineCard` и «карточек» нет; «сторис → UC» → «экран → UC» (`reads`, `invokes`), «сторис → экран» — ребро `includes`; «сторис общая, экраны по платформам» → «экраны общие, представления по каналам» (D-100); `load: () => import()` в UI-модуле → `CodeLoaders` в корне сборки; «сторис объявляет `on`» → `NotificationDef.event`; `BotUiApp` → `UiAppDef`. Строка ARC-09 в `conductor/architecture/rules.md` («данные школы — через `resolve.school`») — дописать «или данными при сборке кода экранов».

9. **ARC-08 назовёт пакет набора UI «раннером»** (`AssemblyChecker`, сторона `DomainArch.runners`): слово неточное, правило верное — UI в `layers.md` пакета `dmg-core` входной адаптер; пояснение — комментарий `domain-arch.ts` и D-OS-1, правка `dmg-core` ради слова не нужна.
10. **Риск: корень `@u7-scl/domain` и ARC-08.** Набор UI импортирует `OpenSchoolAppDef` из корня (`domain/src/index.ts:1`), раннеры раньше так не делали; `checkContractImports` корень пропускает (`domain-check.ts:191-192`). Проверяется гейтом шага 1 (реэкспорт в заготовке `index.ts`); если `AssemblyChecker` сочтёт импорт нарушением — вопрос к пакету `dmg-core` (корень домена с `AppDef` — вход потребителей графа), обхода в проекте не делать.
11. **Новый проектный ID** — только D-OS-1 (первый номер серии).
12. **Отступления `dmg-tech-lead` от вводных orchestrator приняты:** белый список импортов пакета вместо запретов (запреты пропустили бы канальные входы и транспорт); `valibot` в зависимостях пакета; корень `@u7-scl/domain` в белом списке (`UiSetDef.app`). Представления чата — в раннере (Р-7).

Нурболату:

- **Q1. Где лежит код экранов на `dmg-ui`.** A (рекомендовано) — в раннере `runners/u7-bot/src/ui/`: нейтральная часть `ui/<модуль>/`, бот `ui/bot/`; проверка чистоты держит нейтральную часть внутри `ui/`, переезд в пакет — перенос каталога (триггер — второй канал). B — отдельный пакет `ui/open-school` (`@u7-scl/ui`) сейчас: новый слой монорепо до появления второго канала. **Ответ Нурболата (herald, 2026-11-18): B** — разделы брифа под пакет переписаны (`dmg-tech-lead`, вторым проходом).

## Правила (ID)

- **`dmg-ui`:** UI-01…08, UI-11, UI-12, UI-13, UI-14, UI-19, UI-20, UI-22, UI-23 (UI-15/16/17/21 неприменимы: нет `catches`, `primary`, `refresh`, `locals`); CH-01, CH-02 (CH-03 — с Ф7); TG-01…06, особенно TG-05. Решения: D-UI-1, 7, 8, 9, 10, 20, 50, 51, 53, 58, 64, 66, 67.
- **`dmg-core`:** ARC-04, ARC-08, ARC-09, ARC-12 (без маркеров временности), ARC-13, MAN-01, MAN-07, MAN-11, CODE-01…04, ERR-06, ERR-07, TST-04, TST-05, TST-08, TST-09.
- **Проект** (`conductor/architecture/rules.md`, `decisions.md`): привязка ARC-04, ARC-08, ARC-09; D-OS-1 (новое); D-80, D-90, D-100; C-DEBT-41 (в объёме кода школы).

## Документы

Пакеты `dmg-core` и `dmg-ui` не затронуты. Проектные записи шага 0 пишет orchestrator (тексты — по черновику `dmg-tech-lead`): D-OS-1 в `conductor/architecture/decisions.md`; первый пункт «Архитектура пакетов» в `AGENTS.md` (UI — часть входных адаптеров; набор — `ui/open-school`, канал — `runners/<r>/src/ui/`) и строка о `dmg-ui` (подключён); строки ARC-04, ARC-08, ARC-09 и новая D-OS-1 в таблице привязки `conductor/architecture/rules.md`; раздел «Пакет набора UI» в `conductor/architecture/naming.md`; строка «Входные адаптеры: набор UI» в таблице раскладки `conductor/architecture/index.md`. Остальное (`ui-manifests.md`, `conductor/architecture/ui/`, режим UI скила `architecture`) — Ф8.

## Критерии приёмки

1. `bun run check` в корне зелёный; число тестов не меньше базовой линии Ф1, старые тесты школы зелёные.
2. `bun run check` в `ui/open-school` зелёный: lint, `tsc`, тесты кода экранов.
3. `bun run graph`: есть `openSchoolUi`, `openSchoolUi/school`, `…/exploreSchool`, три экрана, `openSchoolBot` и его точка входа; числа узлов и рёбер — в `summary.md`.
4. `bun run arch:check`: строк `UI-`, `CH-`, `TG-`, `ARC-`, `D-OS-1` нет; тесты-сцены дают код 1 со строками `CH-02`, `TG-05`, `UI-*`.
5. `UiCodeScanner`: 0 нарушений в репо (`arch-check.test.ts:54-56` зелёный), на фикстурах — строка на каждый случай red-теста 6.
6. Пакет `ui/open-school` не импортирует ничего вне белого списка (`UiCodeScanner`), `dependencies` совпадают с импортами (ревью).
7. У каждого экрана пример со снимком: хаб — 2, сведения — 2, отзывы — 4.
8. Сценарий на `MemoryBotApi` зелёный: хаб с `text_link`, листание правкой на месте, возврат, сведения.
9. `visible: true` ровно у трёх UC, diff `domain/` — три строки.
10. Список «старый тест → новый» сверен, без потерь; таблица «было → стало» и решение Q1 — в `summary.md`.
11. Записи шага 0 сделаны: D-OS-1, `AGENTS.md`, `rules.md`, `naming.md`, `index.md`; битых ссылок нет.
12. Не изменены: `controllers/school/**`, `create-ui-app.ts`, `main.ts`, `platform/*`, e2e; вызова `TelegramMenu.publish` нет (grep).

## Отчёты

### `dmg-tech-lead` (черновик брифа)

Opus, `high`. Отклонений и эскалаций нет; Q1 — стратегический, дёшево переиграть. Кандидат в чистку тестов: `runners/u7-bot/tests/e2e/pagination.e2e.test.ts:237` (P8-44) может дублировать `platform/core/src/ui/bot/dialog-cache.test.ts` по эпохе кэша — решить в Ф6.

Второй проход (после ответа на Q1 = B, Opus): разделы под пакет `ui/open-school`; отступления от вводных orchestrator — п. 12 «Решений orchestrator»; новых вопросов Нурболату нет; риск п. 10 закрывается гейтом шага 1.

### `dmg-test-designer` (red-тесты)

Opus, `high`. Восемь файлов, все красные по делу (семь — нет модуля или экспорта, граф — поведение); прежние зелёные (подпроцесс графа, 5 тестов `arch-check.test.ts`, 36 старых тестов школы) — зелёные. Файлы: тесты кода `ui/open-school/src/school/school-{hub,info,reviews}.code.test.ts` (10 + 4 + 20) и `school-facts.test-kit.ts`; снимки и точечные проверки `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts` (20, 8 снимков); мир `runners/u7-bot/tests/helpers/ui-chat-world.ts` (`UiChatWorld`, `UiChatPerson`) и сценарий `runners/u7-bot/tests/ui/school-screens.story.test.ts` (4, мир `core-education`, 3 отзыва); граф `scripts/open-school.graph.test.ts` (+3); сцены `scripts/arch-check.test.ts` (+2: CH-02/TG-05, UI-05); `scripts/ui-code-scanner.test.ts` (8; контракт `new UiCodeScanner().check(files: {path,text}[]): string[]`).

Отступления: модули UI в сценах `arch-check.test.ts` грузятся `await import` (статический импорт уронил бы зелёные тесты файла); сцена UI-* собрана через `UiAppDef.define` + `UiGraphProvider` и проверяет только UI-05; тесты фиксируют решения, которых бриф не называл, — пустые отзывы `{ index: 0, total: 0 }`, порядок id `getUsersByIds` `[ментор, автор]`, выход без данных `{ kind: 'exited', exit }`. Bun 1.4.4: при `CI=true` без файла снимка тест падает, но создаёт `.snap` из одной шапки — первый зелёный прогон без `CI`, пустой `.snap` удалить. Кандидатов в чистку нет.

### Автор (`general-purpose`, Opus)

Все red-тесты зелёные. Пакет `ui/open-school/src`: `index.ts` (Def набора, модуля, сторис, трёх экранов, `OpenSchoolCodes`, `SchoolFacts`; реэкспорт `OpenSchoolAppDef` из заготовки убран), `open-school-ui.set.ts`, `open-school-codes.ts` (ленивый `import()`), `school/` — тип, сторис, UI-модуль, три экрана и код. Раннер `runners/u7-bot/src/ui/bot/`: приложение, точки входа, `ChatViews`, три представления, 8 снимков. `visible: true` — три строки домена. `scripts/`: `open-school-ui.graph.ts`, `ui-code-scanner.ts`, `providers` в графе, `SOURCE_GLOBS` с `ui`, сканер в `runDomainCheck`. `biome.json`: CODE-02 на `ui/*/src/**` и `runners/*/src/ui/**`, ARC-09 на `ui/*/src/**`, `noRestrictedImports` с белым списком (код и отдельно тесты с `*.test-kit.ts`).

Отступления: `scripts/ui-code-scanner.ts` — в `DEBT_LAYOUT.exclude` (`C-DEBT-41` в строке нарушения иначе ловит `DebtChecker`); `@u7-scl/domain/<m>/testing` разрешён всему коду пакета (как в списке Р-11). Решения сверх брифа: подписи с эмодзи — в `label` действий ScreenDef (один источник текста); метки сведений жирные, строки через абзац; заголовок отзывов жирный, « · i/N» — обычным; поток не среди потоков школы → «неизвестно»; ментор и автор — один человек → один id; пустые имена менторов отбрасываются, пустой сайт = нет сайта; подписи выходов «К потокам», «В главное меню». Правка red-теста: импорты сцен `arch-check.test.ts` подняты наверх, проверки те же. Кандидат в чистку: `school-hub.code.test.ts` «все четыре действия доступны» — умолчание платформы (TST-09).

Гейт orchestrator: `check` корня — 3514 pass, 0 fail (база Ф1 — 3443); `ui/open-school` — 34 pass; `arch:check` — 0; `graph` — 190 узлов, 248 рёбер (база 172/230).

### `dmg-reviewer` (ревью фазы)

Opus, `high`. `error` нет; 2 `warn`, 13 `info`. Проверено без расхождений: `dependencies` пакета = импорты; `index.ts` не отдаёт код экранов; белый список `biome.json` = `UiCodeScanner` = D-OS-1 (`../runners` ловит только сканер — для раннего сигнала допустимо); `visible` — три строки; «Старый тест → новый» покрыт; тексты и подписи совпадают с прежним кодом; `controllers/school/**`, e2e не тронуты, `TelegramMenu.publish` нет.

| ID | Место | Суть | Severity | Решение orchestrator |
|---|---|---|---|---|
| CODE-04 | комментарии `ui/open-school/src/**`, `runners/u7-bot/src/ui/**`, `scripts/open-school-ui.graph.ts`, мир, шапки тестов | ссылки на бриф трека (`Р-N`, «red-тест брифа», «Ф4») — повиснут после архива; эталон их размножит | warn | исправить: суть словами или постоянные ID |
| TST-08 | `open-school-bot.preview.test.ts:106-191` | точечные проверки повторяют снимок | warn | убрать повторы, оставить `link`, жирный, нет `back`, нет индикатора, «неизвестно» |
| TST-09 | `school-hub.code.test.ts:154`; `school-screens.story.test.ts:339`; `open-school-bot.preview.test.ts:92` | проверяют умолчания платформы и фикстуру | info | удалить |
| TST-08/TST-04 | `school-screens.story.test.ts:273-315` | 43 строки, поля карточки повторяют код и снимок | info | сократить до проводки |
| TST-09 | `school-info.code.test.ts:218`, `school-reviews.code.test.ts:231-232` | `toBeUndefined` после `toEqual` не различает отсутствие ключа | info | `toStrictEqual` / `'x' in` |
| TST-09 | `open-school.graph.test.ts` (`reads`) | пересказывает `reads` манифеста | info | оставить: критерий брифа (рёбра `presents` и `reads`) |
| ERR-07 | `school-hub.code.ts:50` | отказ `getUsersByIds` без следа | info | без правки: непредвиденный сбой пишет сервер UC, бизнес-отказа у UC нет |
| D-OS-1 | `scripts/ui-code-scanner.ts:101-109` | канал пропускает прежний UI раннера (`@u7-scl/bot/*`, `../../core`, `../../controllers`) | info | расширить запрет канала; D-OS-1 в `rules.md` и `decisions.md` уточнён |
| — | `school-reviews.screen.ts:12-20` | `picklist` — ручная копия `StudentOutcome` | info | `satisfies readonly StudentOutcome[]` |
| ARC-12/CODE-04 | `open-school-bot.const.ts:5-6` | «долг моста» без ID | info | вписать ID в Ф5 (запись долга моста) |
| — | `school-reviews.view.ts:30` | `data === undefined` слит с «нет отзывов» | info | как у хаба и сведений — `label` |
| — | `school-info.code.ts:27` | ветка `site === ''` мёртвая (`createSchool` отбрасывает пустой сайт) | info | удалить |
| проект | `scripts/domain-arch.ts:16` | свободная функция `srcDirs` | info | одно выражение |

Исключение сканера из `DEBT_LAYOUT`: оправдано, но честнее причина без ID долга — исключение снять, причина `AsyncLocalStorage` — «скрытое состояние вызова старого механизма (D-76)». Решение orchestrator — так. Кандидаты в чистку закрываются правками этой фазы, записей T-DEBT нет. Кандидат в машинную проверку (ratchet): ссылки `Р-\d+`/«брифа» в комментариях `src` — если повторится в следующем срезе UI.
