# Бриф Ф2: `main-menu-dmg-ui_20261207` — модуль UI `home`

Режим — «Стандарт» ([phase-modes.md](../../../architecture/phase-modes.md) §2). Черновик: `dmg-tech-lead` (Sonnet), 2026-12-07. Spec — [../spec.md](../spec.md) (Р-1, Р-3, Р-4, Р-10, ФР-1, критерий 2), план — [../plan.md](../plan.md), вход — [f1-spike.md](./f1-spike.md) («Выход в Ф2/Ф4», «Приёмка спайка»; ответы спайка не переоткрываются).
Все `файл:строка` проверены чтением на ветке `main-menu-dmg-ui`. Сокращения: `dmg-ui:` = `node_modules/dmg-ui/packages/`, `R:` = `runners/u7-bot/`.

## Границы

**Новое:**
- Описание — `platform/ui/src/home/`: `home.ui-module.ts`, `open-menu/open-menu.story.ts`, `open-menu/home-menu.screen.ts`.
- Код — `frontend/home/logic/` (`@u7-scl/fe-home`): `package.json`, `tsconfig.json`, `src/index.ts`, `src/home-codes.ts`, `src/home-subject.types.ts`, `src/open-menu/home-menu.scode.ts`, `src/home-test-set.test-kit.ts`, `src/home-world.test-kit.ts`, `src/open-menu/home-menu.scode.test.ts`.
- Канал — `frontend/home/chat/` (`@u7-scl/fe-home-chat`): `package.json`, `tsconfig.json`, `src/index.ts`, `src/home-chat.views.ts`, `src/open-menu/home-menu.view.ts`, `home-menu.view.test.ts`.
- Оболочка — `R:src/ui/open-school-bot-home.test.ts` и его снимок `__snapshots__/open-school-bot-home.test.ts.snap`.

**Правки:**
- `platform/ui/src/index.ts` (экспорты; `gen` вставляет сам по `// gen:exports`) и `platform/ui/src/open-school-ui.set.ts` (`HomeUiModuleDef` в `modules`, руками: маркеров в файле нет).
- `R:package.json` (зависимости `fe-home`, `fe-home-chat` пишет `gen`), `bun.lock`.
- `R:src/ui/open-school-bot.ui-app.ts` — история `OpenMenuStoryDef` в `stories` (первой, :64), `entries.start` (:115-119), импорт `SchoolHubScreenDef` (:24) уходит.
- `R:src/ui/open-school-bot-codes.ts` (:31-39), `open-school-bot-views.ts` (:23, :35).
- `R:src/ui/open-school-bot.const.ts` — только комментарий (:17-22: «граф показывает “/start → хаб”» перестаёт быть правдой); точки входа не меняются.
- `R:src/ui/open-school-bot.ts` — только JSDoc `enter` (:213-217, «хаб» → «вход `start`»).
- `R:src/bridge/school-bridge-controller.ts` (:42) и `school-bridge-controller.test.ts`.
- Тесты — по таблице «Судьба тестов».
- `conductor/debt/code.md` — запись C-DEBT-74 пишет orchestrator (текст ниже).

**Не трогаем (Ф3/Ф4/Ф5/Ф6):**
- Ф3 — `frontend/learning`, `frontend/mentoring`, `platform/ui/src/{learning,mentoring,peer-review}`: дверь «✍️ Написать отзывы», C-DEBT-72.
- Ф4 — `R:src/bridge/update-routes.ts`, `bridge.const.ts` (`LEGACY_EXIT_CODES`, `CONVERSATION_EXITS`), `bridge.codes.ts`; `after` у исходов `mainMenu` и `study` в сторис других модулей; `via: 'menu'` у `start`/`study`; `R:src/infra/bot-command-menu.ts` и `main.ts`; тексты `OPEN_SCHOOL_BOT_TEXTS`; регистрация гостя; `/log_level`.
- Ф5 — `R:src/core/**`, `controllers/**`, `legacy-ui/**`, `AppController`, `ensure-registered.ts`, меню мост-контроллеров (`menuButtons`, `*_BRIDGE_MENU_BUTTON`), `tests/helpers/legacy-school-hub.ts`.
- Ф6 — `scripts/arch-check.ts`.
- Всегда: `data/`, `node_modules/dmg-*`, `plan.md`, `tracks.md`.

## Решения брифа

| № | Решение | Основание |
|---|---|---|
| Р2-1 | **Граница Ф2/Ф4 по `after: 'home'`.** Ф2 не трогает `after` у исходов `mainMenu` двенадцати сторис и `study` у `enrollInStream`. Причина: в Ф2 живой `/start` — старый механизм (`update-routes.ts`: `COMMAND_NAMES` без `start`). Выход `mainMenu` экранов школы принимает мост (`legacy-exits.ts:14-23`, приёмник спрашивается первым) и ведёт в **старое** меню (`bridge.const.ts` `toMainMenu`). `after: 'home'` у части сторис нарушает UI-25 (одна цель у выхода общего экрана во всех сторис приложения), а у всех — меняет таблицы моста и тест `bridge.const.test.ts` одним коммитом (спайк, «Риски»). Это Ф4. | f1-spike «Риски» |
| Р2-2 | **«Школа» в Ф2 — вход через мост.** Старое меню → «🏫 Школа» → `SchoolBridgeController` → передача с явным адресом `SchoolHubScreenDef.at({})` → хаб в беседе → «↩️ Главное меню» → выход в старое меню. Меню `home` в Ф2 достижимо только внутри беседы: запасной вход (`/start <неизвестный код>`, неразобранный экран), `OpenSchoolBot.enter`, тесты и граф. Выкатки между Ф2 и Ф4 нет (push — только релизы). | приёмка спайка |
| Р2-3 | **Имена (NM-01, `naming.md` пакета §1, `conductor/architecture/naming.md`).** Модуль `home`; сторис `openMenu` («Открыть меню» — глагол + объект, как `exploreSchool`, `answerInvite`) в папке `open-menu/`; экран `homeMenu` (`home-menu.screen.ts` → `HomeMenuScreenDef`, префикс модуля по правилу проекта, как `school-hub`). В корне `home/` — только `home.ui-module.ts`. Id экрана — `openSchoolUi/home/homeMenu`. | спайк, «Расхождения» п. 3 |
| Р2-4 | **Каркас — `gen`.** Сначала `bun run gen ui-module home runners/u7-bot` (dry-run), потом `--write`; затем `gen story home open-menu home-menu` так же. `gen` не пишет `@u7-scl/domain` и `dmg-core` в `dependencies` `fe-home` (ARC-14: код импортирует `ListOwnStudentsUcDef`, `UserAr`, `ok`, `Result`) — дописать руками. Затем `bun install` (ссылки `node_modules/@u7-scl/fe-home*`, `bun.lock` в коммит). Не сработал `bun install` (ssh к git-зависимостям) — эскалация, не обход. | спайк, «Расхождения» п. 4 |
| Р2-5 | **Доступность (В-1, вариант А).** `load` читает `ListOwnStudentsUcDef` один раз и кладёт в данные `hasStudy`. «🎓 Моя учёба» — по данным; «🛠️ Менторинг» — по субъекту `isSchoolMentor() \|\| isAdmin()` на узком `HomeSubject`; «🏫 Школа», «📖 Курсы», «❓ Помощь» — без записи (всегда). Роль `MENTOR` записи не читается (C-DEBT-65). Копия правила в UI → C-DEBT-74. | приёмка спайка, В-1 |
| Р2-6 | **Изоляция чтения.** Отказ `read` (`err`) скрывает только «Моя учёба»; `load` не возвращает `err`. Бросок порта UC превращает в значение `ServerCalls.call` (`dmg-ui:core/src/server/server-calls.ts:68-76`), `error` в лог пишет сервер: отдельного `warn` не нужно, имя и текст в лог не идут (ERR-01, ERR-07). | f1-spike S2 |
| Р2-7 | **Субъект `undefined`** (нет человека) — состав гостя, броска нет, `data.name === ''`. | f1-spike S2 |
| Р2-8 | **«❓ Помощь» — локальное действие (вариант Л).** Состояние `{ help: boolean }`, локальное `help` переключает, повторное нажатие блок скрывает. Действие правит то же сообщение. Блок «Что здесь есть:» дописывает представление по `view.actions` (только двери; подпись из Def, `hint` из вида). | f1-spike S3 |
| Р2-9 | **Подсказки дверей — не дублируются.** У четырёх дверей `hint` не задаётся: при единственной цели вид берёт `hint` сторис-цели (D-UI-107, `story-screen-notification.md` п. «Подсказка двери и справка»). Источники: `exploreSchool` («Кто мы, где учим и что говорят выпускники»), `browseCourses` («Смотри, чему учат на курсах, и запишись на подходящий»), `myStudy` («Открой свою учёбу»), `myStreams` («Потоки, которые ты ведёшь»). | `explore-school.story.ts`, `browse-courses.story.ts:20`, `my-study.story.ts:29`, `my-streams.story.ts` |
| Р2-10 | **Самоссылка `/help`.** `/help` на живом меню — справка экрана (`ScreenHelp.of(view)`), в «Что можно сделать» попадает и локальное `help`. `hint` локального действия пишется как самостоятельная фраза: «Что делает каждая кнопка меню — показать и скрыть». `hint` экрана — «Выбери раздел». | f1-spike S3, «Расхождения» п. 7 |
| Р2-11 | **Адрес хаба в мосте.** `SchoolBridgeController` кодирует `SchoolHubScreenDef.at({})` через `AddressCodec(OpenSchoolUiSetDef)` (образец — `peer-review-bridge-controller.ts`, поле `codec`, `HUB`) и передаёт вторым аргументом `handoffs.toOpenSchool(peer, address)`. Исполнение — `bot-dispatcher.ts:114-122`, ветка `open`: `Conversation.enter(address)` (путь сброшен) — тот же результат, что был у входа `start` → хаб. Других вызовов `toOpenSchool` без адреса в `src` нет (проверено grep): `course`, `stream`, `learning`, `peer-review`, `mentor` передают адрес. | `school-bridge-controller.ts:42` |
| Р2-12 | **`UpdateRoutes.COMMAND_NAMES` и `via: 'menu'` — Ф4, и смена `entries.start` в Ф2 их не требует раньше.** `/start` без параметра идёт старому механизму, пока `COMMAND_NAMES` исключает `start`. `entries.start` читают: `TelegramUpdates` при `/start <код\|ключ>` с отказом (запасной вход), `OpenSchoolBot.enter`, возврат «в начало» беседы, граф. `BotCommandMenu` использует свой список команд, не `entries` (`bot-command-menu.ts:9-17`). | f1-spike S4 |
| Р2-13 | **Место в приложении.** `OpenMenuStoryDef` — первая в `OpenSchoolBotUiAppDef.stories`, `HomeUiModuleDef` — первый в `OpenSchoolUiSetDef.modules` (порядок задаёт порядок корней в `StoryTree.roots()` и общей справке). | — |
| Р2-14 | **`entries.start`:** `label` «Главное меню», `description` — «Главное меню: разделы школы по правам человека», `address: HomeMenuScreenDef.at({})`. JSDoc приложения (:57) — «входы — главное меню, каталог курсов, учёба, новый поток». | Р-9 spec |

## Читаемость графа (`dmg-ui` `process.md` § 3)

1. **Входы.** Из `entries.start` (граф: узел точки `openSchoolBot/point-start-1` → экран `homeMenu`) и из ссылок `/start courses|study|newStream`. Дверь «Школа» ведёт `to` на `SchoolHubScreenDef` (старт `exploreSchool`), «Курсы» — на `CourseCardScreenDef` (старт `browseCourses`), «Моя учёба» — на `StudyHubScreenDef` (старт `myStudy`), «Менторинг» — на `MentorStreamsScreenDef` (старт `myStreams`). Связь сторис — `leads` (UI-24).
2. **Общий экран.** Нет: `homeMenu` входит в одну сторис, выходов (`exits`) нет, `outcomes: {}`. Переходы в чужие модули — только на `start` их сторис (UI-36).
3. **Граф не покажет:**
   - условие доступности «Моя учёба» (данные экрана) и «Менторинг» (`subject`) — узнает читатель из описания экрана, `home-menu.scode.ts` и теста-матрицы;
   - выбор состояния `help`;
   - вход через мост (адрес хаба в `SchoolBridgeController`) — тест `school-bridge-controller.test.ts` и e2e «школа».
4. **Ожидаемые числа** (спайк V1 без `after`): узлов — около 570, рёбер — около 949 (базовая линия 563 / 938). Расхождение объяснить (локальное действие — узел `local`).
5. **`props.roots`** узла приложения: добавляется `openSchoolUi/home/openMenu`; `exploreSchool`, `browseCourses`, `myStudy` перестают быть корнями (в них ведёт `home`); `myStreams` в спайке тоже не корень.

## Шаги

Порядок: 1 → 2 → 3 → 4 → 5 → 6. Каждому автору — «Не ослаблять типы ради тестов» и «тест кажется неверным — не правь, опиши» (`deepseek.md` § 3).

1. **`dmg-test-designer` (Sonnet `high`) — red.** Пишет по сценариям брифа; кода `home` не читает (его нет).
   - Новые тесты — список в разделе «Тесты».
   - Переписанные ожидания существующих тестов — по таблице «Судьба тестов», строки «Ф2: красный».
   - `school-bridge-controller.test.ts` — новый тест передачи адреса.
   - Тесты схемы `params` и «состава Def» не пишутся (TST-09).
   - Снимок — после зелёного, не в red.
   - Выход: красное по существу (нет модуля `@u7-scl/fe-home`, нет экспорта `HomeMenuScreenDef`, `entries.start` ведёт на хаб, мост даёт передачу без адреса).
2. **Orchestrator (Opus) — приёмка red.** Красные по существу, перечень сверен с таблицей.
3. **Каркас — `flash` по `deepseek.md`** (механика генератора и проводки).
   - `gen ui-module home runners/u7-bot` (dry-run → `--write`), `gen story home open-menu home-menu` (dry-run → `--write`).
   - Дописать `@u7-scl/domain` и `dmg-core` в `frontend/home/logic/package.json` (проверить версию строкой соседнего `fe-mentoring`).
   - `bun install`.
   - `HomeUiModuleDef` в `modules` набора (первым).
   - `OpenMenuStoryDef` в `stories` приложения (первой).
   - `homeCodes()` в `OpenSchoolBotCodes.modules`, `homeChatViews` в `OpenSchoolBotViews.of` и `ofSet`.
   - Результат: `tsc` собирается, заглушки `TODO` остаются (`arch:check` красный по UI-13 до шага 4).
   - Не трогать ничего, кроме перечня шага.
4. **`dmg-ui-author` (Sonnet) — экран, доступность, представление, мост, вход.**
   - `HomeMenuScreenDef`, `OpenMenuStoryDef`, описание модуля: поля — в разделе «Было → станет».
   - `HomeMenuScreenCode`, `HomeSubject`, `HomeMenuView`.
   - `entries.start`, JSDoc.
   - `SchoolBridgeController` + адрес хаба.
   - Комментарий в `open-school-bot.const.ts` и JSDoc `enter`.
   - Примеры экрана (`examples`): `guest`, `student`, `helpOpen`, `anonymous`.
   - Скил `dmg-ui`, чеклист `story-screen-notification-run.md` § 7; запреты кода — `frontend.md` (без `legacy-ui`, `MdText`, `init(resolve)`, полей с `!`, `AsyncLocalStorage`).
   - TDD: red зелёные по одному; рефакторинг под зелёными.
5. **`flash` — снимки.**
   - `bun test runners/u7-bot/src/ui/open-school-bot-home.test.ts`: Bun создаёт новые снимки (при `CI=true` отсутствующий снимок — отказ, поэтому записать до гейта).
   - Проверка: `git diff --stat -- '*.snap'` — только новый файл; существующие 300 снимков без изменений.
   - Orchestrator читает текст каждого снимка и сверяет с разделом «Тексты».
6. **Orchestrator — гейт:** `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии, полный `bun run check`; строка расхода — «Пилот ролей». Затем ревью Opus `high`; запись C-DEBT-74.

## Было → станет

### Описание (`platform/ui/src/home/`)

| Файл → Def | Содержание |
|---|---|
| `home.ui-module.ts` → `HomeUiModuleDef` | `name: 'home'`, `label: 'Главное меню'`, `description` — домашний экран приложения; `screens: [HomeMenuScreenDef]`, `stories: [OpenMenuStoryDef]`, `notifications: []` |
| `open-menu/open-menu.story.ts` → `OpenMenuStoryDef` | `name: 'openMenu'`, `label: 'Главное меню'`, `hint: 'Выбери раздел'`, `callers: ['user']`, `goal: 'чтобы выбрать, куда пойти дальше в школе'`, `start` и `screens` — `HomeMenuScreenDef`, `outcomes: {}`, `leads: (): readonly AnyStoryDef[] => [ExploreSchoolStoryDef, BrowseCoursesStoryDef, MyStudyStoryDef, MyStreamsStoryDef]` (thunk с аннотацией, TS7022) |
| `open-menu/home-menu.screen.ts` → `HomeMenuScreenDef` | `name: 'homeMenu'`, `label: 'Главное меню'`, `hint: 'Выбери раздел'`, `params: v.strictObject({})`, `reads: [ListOwnStudentsUcDef]` (из `@u7-scl/domain/stream/contract`) |

**Данные `HomeMenuScreenDef`.**
- `data`: `name: string` — имя человека для приветствия, пусто — без имени; `hasStudy: boolean` — есть ли записи студента. У каждого поля `v.description` (UI-14).
- `state`: `v.strictObject({ help: boolean })` — показан ли блок справки.

**Действия** (порядок объявления = порядок кнопок, `Object.values(def.actions)`):

| Имя | Подпись | `to` (thunk) | Доступность |
|---|---|---|---|
| `school` | 🏫 Школа | `SchoolHubScreenDef` | всегда |
| `courses` | 📖 Курсы | `CourseCardScreenDef` | всегда |
| `study` | 🎓 Моя учёба | `StudyHubScreenDef` | `data.hasStudy` |
| `mentoring` | 🛠️ Менторинг | `MentorStreamsScreenDef` | `subject` — `isSchoolMentor()` или `isAdmin()` |

**Локальное действие** `locals.help`: label «❓ Помощь» (видно последним — действия, затем локальные), `description` — «Показывает или скрывает под приветствием, что делает каждая кнопка меню», `hint` — Р2-10. `exits` — нет.

**Примеры** (`examples`, `params: {}`):

| Имя | `data` | `state` |
|---|---|---|
| `guest` | `{ name: 'Алия', hasStudy: false }` | не задан (`initialState`) |
| `student` | `{ name: 'Алия', hasStudy: true }` | не задан |
| `helpOpen` | `{ name: 'Алия', hasStudy: true }` | `{ help: true }` |
| `anonymous` | `{ name: '', hasStudy: false }` | не задан |

Состав дверей в Def-примерах не различается по ролям: «Менторинг» зависит от `subject`, а не от `data`; роли — в тестах (контекст рендера с субъектом).

### Код (`frontend/home/logic/src/`)

| Файл | Содержание |
|---|---|
| `home-subject.types.ts` | `HomeSubject = Pick<ReadonlyAr<UserAr>, 'isSchoolMentor' \| 'isAdmin' \| 'view'>` (`UserAr` — `import type` из `@u7-scl/domain/user/contract`, `ReadonlyAr` — `dmg-core`; образец — `ModuleSubject`, `module.policy.ts:6-9`). Компилируется (S2) |
| `open-menu/home-menu.scode.ts` | `HomeMenuScreenCode extends ScreenCode<Screen, HomeSubject>`. `actions`: `done` каждой двери — `.at({})` целевого экрана. `locals.help`: `(state) => ({ help: !state.help })`. `availability`: `study` по `data.hasStudy`, `mentoring` по `subject` (`undefined` — скрыто). `load`: `read(ListOwnStudentsUcDef, {})` один раз; `hasStudy = own.ok && own.value.length > 0`; `name = subject?.view().name ?? ''`; всегда `ok`. `initialState: { help: false }` |
| `home-codes.ts` | `homeCodes()` — `CodeLoaders.of(HomeUiModuleDef, [CodeLoader.screen(HomeMenuScreenDef, async () => new (await import(...)).HomeMenuScreenCode())])` (`gen` пишет) |

Строка с `.isSchoolMentor()` — только в `home-menu.scode.ts` (Место C-DEBT-74); тесты используют поддельный субъект `{ isSchoolMentor: () => … }`, вызовов `.isSchoolMentor()` в тестах нет.

### Канал (`frontend/home/chat/src/`)

`HomeMenuView = ScreenPresenter.of(HomeMenuScreenDef, { render })` — текст без разметки вручную, через `TextBuilder`:

| Состояние | Текст |
|---|---|
| имя есть | жирное **«👋 Привет, {name}!»**, пустая строка, «Здесь — школа, курсы и учёба. Выбери раздел.» |
| имени нет (`name === ''`) | жирное **«👋 Привет!»**, пустая строка, та же строка |
| `state.help === true` | после пустой строки — «Что здесь есть:» и по строке на каждое действие вида: «{label} — {hint}» (без `hint` — одна подпись); только `view.actions`, локальные не перечисляются |

Кнопки — действия, затем локальные (наличие по доступности), компоновка по умолчанию. Имя — данные пользователя: в лог не идёт, текст собирается `TextBuilder`, не через строку-разметку.

`home-chat.views.ts` — `homeChatViews = ChatViews.of(HomeUiModuleDef, [HomeMenuView])`; `index.ts` — только `homeChatViews`.

### Оболочка и мост

| Файл | Было → станет |
|---|---|
| `open-school-bot.ui-app.ts:64-65` | `stories: [ExploreSchoolStoryDef, …]` → первой `OpenMenuStoryDef` |
| `open-school-bot.ui-app.ts:115-119` | `start: { label: 'Школа', description: 'Визитная карточка школы с начала.', address: SchoolHubScreenDef.at({}) }` → `label: 'Главное меню'`, `address: HomeMenuScreenDef.at({})`; импорт `SchoolHubScreenDef` (:24) удалён |
| `open-school-bot-codes.ts:31-39` | `modules()` → + `homeCodes()` |
| `open-school-bot-views.ts:23,35` | `of()`, `ofSet()` → + `homeChatViews` |
| `school-bridge-controller.ts:42` | `toOpenSchool(peer)` → `toOpenSchool(peer, HUB)`, `HUB = codec.encode(SchoolHubScreenDef.at({}))`, `codec = new AddressCodec(OpenSchoolUiSetDef)` |
| `open-school-bot.const.ts:17-22` | комментарий: «граф показывает “/start → меню”; в боте `/start` без параметра принимает прежний механизм» |

Для человека в Ф2 изменений нет: `/start` — старое меню, школа через мост — тот же хаб. Единственная видимая разница — запасной вход беседы (неизвестный код ссылки, неразобранный экран) показывает меню вместо хаба.

## Сохраняемое поведение

- Школа через мост открывается в беседе тем же хабом, путь сброшен (`Conversation.enter`); «Назад» на хабе нет, «↩️ Главное меню» ведёт в старое меню; якорь `school/bridge` как был.
- `/start`, `/help`, `/cancel`, `app:*`, меню команд — прежний механизм, `UpdateRoutes` и `OPEN_SCHOOL_BOT_ENTRY_POINTS` не меняются; `COMMAND_NAMES` по-прежнему исключает `start`.
- Выходы `mainMenu` и `study`, `LEGACY_EXIT_CODES`, `CONVERSATION_EXITS`, исходы сторис — без изменений.
- Ссылки `/start courses|study|newStream`, `/study`, коды `/link` — как были.
- Состояние моста, сессии `data/bot`, снимки `data/conversations` и ссылки `data/links` — не меняются.
- **Тесты, закрепляющие состав (grep по `*.test.ts` всего репо):**
  - `scripts/arch-check.test.ts:87` — строка нарушения UI-05 с id хаба; краснеет в Ф2.
  - `R:src/bridge/bridge.const.test.ts:23-60` — выходы исходов сторис приложения; новая сторис исходов не даёт — зелёный в Ф2.
  - `R:src/ui/open-school-bot.ui-app.test.ts:24-34` (исходы `exploreSchool`, `after` не задан) — зелёный в Ф2, красный в Ф4.
  - `R:src/ui/open-school-bot-views.test.ts` (CH-01: все примеры набора в лимитах) — автоматически включает примеры `home`.
  - `scripts/ui-file-names.test.ts` (NM-01) — проверяет новые файлы.
  - `scripts/open-school.graph.test.ts` — узлы `school`, точка `point-start-1`; зелёный.
  - Вне этих файлов тестов, закрепляющих число модулей, историй или узлов, нет.

### Судьба тестов (TST-08)

Удалений в Ф2 нет: ни один тест не стал дублем и не защищает отменённое поведение. Записей «что защищал → где покрыто» нет, переписываются ожидания.

| Файл:строка (тест) | Что защищал | Ф2 | Судьба |
|---|---|---|---|
| `R:src/ui/open-school-bot-story.test.ts:100` незнакомый человек зарегистрирован до приёма | регистрация гостя до приёма апдейта; ответ приходит в его чат | красный: `/start` → меню, а не хаб | переписать: константа текста хаба (:31) → текст меню (`👋 Привет, Тест!`); суть не меняется |
| `:115` беседа после пересборки на тех же файлах | кнопка прежнего сообщения правит то же сообщение после пересборки | красный: нажатие `💬 Отзывы` — на меню нет такой кнопки | переписать: нажатие «🏫 Школа» (переход на хаб — правка того же сообщения) |
| `:142` битый файл беседы | warn без error, файл валиден, новая беседа | красный: текст хаба | переписать: ожидание меню |
| `:159` dev-чат с персоной | ответ и правка идут в dev-чат, беседа — по персоне | красный: `💬 Отзывы` на меню | переписать: «🏫 Школа» |
| `:193` лог без данных | в лог не попадают telegramId, имя, текст экрана | **зелёный, но ослаблен**: `not.toContain(HUB_TITLE)` перестаёт что-либо проверять | переписать: константа текста меню (имя «Тест» теперь в тексте меню — проверка осмысленна) |
| `:207` enter: вход моста | вход «в начало» без апдейта открывает экран `start` в чат собеседника | красный: текст хаба | переписать: меню; `OpenSchoolBot.enter` в Ф2 без прод-вызовов без адреса (см. «Хвосты») |
| `:220`, `:233` | повтор id не дублирует; повторный `start` | зелёные | оставить |
| `R:src/ui/open-school-bot-screens.test.ts:34,59,95,118,132` (5 тестов школы) | хаб (текст, сущности, кнопки), отзывы, «Назад», сообщество, `/back` | все красные: `/start` → меню | переписать общим шагом «`/start` → нажатие «🏫 Школа» → хаб»; ожидания хаба неизменны, но хаб теперь приходит правкой того же сообщения (`editMessageText`), а не `sendMessage`: проверку «sendMessage без ссылки» (:36-43) перевести на правку; кнопка «Назад» (путь `[меню, хаб]`) есть на хабе — проверки `arrayContaining` не ломаются |
| `R:tests/e2e/courses-bridge.e2e.test.ts:366-375` неизвестный код ссылки | заметка «Ссылка не найдена» и вход «в начало» без падения | красный: вход «в начало» — меню | переписать: вместо `SCHOOL_HUB_TITLE` (:44) — приветствие меню; название теста «…и хаб школы» → «…и меню» |
| `scripts/arch-check.test.ts:87` сцена UI-05 | вход приложения ведёт мимо его сторис → правило подключено | красный: `…вход ведёт на openSchoolUi/home/homeMenu, которого нет…` (id входа `start`) | переписать строку |
| `R:src/bridge/school-bridge-controller.test.ts` (:33 `menuButtons`, :50 `hold`, :63 `/link`) | кнопка «🏫 Школа» меню, якорь без передачи, текст `/link` | зелёные | оставить; **добавить** тест: `handleCallback('bridge:open', actor, {})` → `handoffs.take('1001')` равна `{ to: 'openSchool', address: <хаб> }` (образец `peer-review-bridge-controller.test.ts:101,193`). Сквозная проверка — e2e «школа» ниже |
| `R:src/ui/open-school-bot.ui-app.test.ts:16` вход `study` | точка `study` открывает хаб «Моя учёба», `/study` в описании | зелёный | оставить; **добавить** в тот же `describe`: `entries.start.address` равен `HomeMenuScreenDef.at({})` (один тест — критерий «вход `start` — меню») |
| `R:tests/e2e/school.e2e.test.ts`, `transition-bridge-story.test.ts`, `data-capsule.test.ts:72`, `streams-catalog.e2e.test.ts`, `peer-review-bridge.e2e.test.ts` и другие e2e с `/start` → «🏫 Школа» | сквозной путь через старое меню и мост | зелёные; **регрессионная сеть проверки адреса хаба**: без правки моста красные (меню вместо хаба) | оставить |
| `R:src/bridge/update-routes.test.ts:118,189,284`, `bot-dispatcher.test.ts:158,255,434`, `transition-bridge.test.ts:110`, `transition-bridge-story.test.ts:125`, `bridge.const.test.ts`, `bot-command-menu.test.ts`, `open-school-bot.ui-app.test.ts:29`, e2e с `/start` → меню в беседе (после смены `COMMAND_NAMES`) | маршруты команд, таблицы выходов, список команд меню | **зелёные в Ф2** — Ф4 | в Ф2 не трогать; красными станут в Ф4 после смены `COMMAND_NAMES`, `after`, `via: 'menu'` |
| `R:src/ui/open-school-bot.preview.test.ts` и 300 снимков | снимки примеров школы, каталога, потоков и др. | зелёные, без изменений | оставить; примеры `home` — в новом файле |

**Сверка красных (спайк давал список для всех правок сразу):**
- Ф2 — шесть тестов `open-school-bot-story`, пять `open-school-bot-screens`, один `courses-bridge.e2e`, один `arch-check.test.ts`, плюс новые.
- Остальное из списка спайка — Ф4 (`UpdateRoutes`, `after`, `via: 'menu'`, таблицы моста). «Ссылки на экраны» (`/link` на меню): `/link` в Ф2 по-прежнему только на якоре моста, меню не якорь — зелёный.

## Тесты (новые; `dmg-test-designer`)

**`frontend/home/logic/src/open-menu/home-menu.scode.test.ts`** на `RuntimeKit` (образец — `mentor-streams.scode.test.ts`, мир — `home-world.test-kit.ts`; набор `HomeTestSet` по образцу `MentoringTestSet`: `home` настоящий, `school`, `courses`, `learning`, `mentoring` — пустые реестры `foreign`).
1. Матрица составов (`view().actions`, порядок включительно; локальное `help` — всегда):

| Состав | Двери по порядку |
|---|---|
| гость | `school`, `courses` |
| студент (запись есть) | `school`, `courses`, `study` |
| ментор школы | `school`, `courses`, `mentoring` |
| админ | `school`, `courses`, `mentoring` |
| студент и ментор | `school`, `courses`, `study`, `mentoring` |
| `subject === undefined` | `school`, `courses`; `status: ready`, `data.name === ''` |

2. `load`: `listOwnStudents` читается один раз; данные равны `examples.student.data` / `examples.guest.data` для мира с записью и без (имя из `subject.view().name`).
3. Отказ чтения (`err(SERVER_INTERNAL)`): кадр `ready`, «Моя учёба» скрыта, остальные двери на месте, `faults` пуст.
4. Шаги: `done` дверей ведёт на адреса `school`/`courses`/`study`/`mentoring` (`movedTo`); локальное `help` переключает `state.help` туда и обратно; `initialState` — `help: false`.

**`frontend/home/chat/src/open-menu/home-menu.view.test.ts`** (образец — `mentor-streams.view.test.ts`): приветствие с именем и без; строка «Здесь — школа, курсы и учёба. Выбери раздел.»; блок справки закрыт — его нет; открыт — «Что здесь есть:» и по строке на действие вида в порядке вида; действие без `hint` — только подпись.

**`R:src/ui/open-school-bot-home.test.ts`:**
- Снимки (`ExamplePreview` из `dmg-ui/testing`, контекст `RenderContext` с `subject` — поддельный `HomeSubject`; `subject` из контекста доходит до `availability`, проверено: `dmg-ui:core/src/runtime/screen-unit.ts` `judged`):

| Снимок | Пример | Субъект |
|---|---|---|
| гость | `guest` | не ментор, не админ |
| студент | `student` | не ментор |
| ментор школы (админ — тот же текст, различие проверяет матрица scode и мир) | `guest` | `isSchoolMentor() === true` |
| студент-ментор | `student` | ментор |
| справка открыта | `helpOpen` | ментор (четыре строки блока) |
| без имени | `anonymous` | `undefined` |

- Мир `UiChatWorld` (боевые `UiServer`, `ServerCalls`, `U7CallerResolver`; мир `core-education`): `/start` → подписи кнопок для гостя 1001 («Школа, Курсы, Помощь»), Андрея 1003 («+ Моя учёба»), ментора 1004 и админа 1005 («+ Менторинг»). В мире нет студента-ментора, а 1010 записей не имеет — не использовать.
- Мир: нажатие «🏫 Школа» правит то же сообщение (`editMessageText`, `message_id` прежний), на экране хаб; нажатие «❓ Помощь» правит то же сообщение — «Что здесь есть:»; повторное скрывает.
- **Опционально (если подмена порта ≤ 15 строк, как в S2-б спайка):** `listOwnStudents` бросает для 1003 → «Школа, Курсы, Помощь» и запись `error` «сбой вызова UC» в `MemoryLogger`. Иначе (а) из scode достаточно — превращение броска в значение — поведение `server-calls.ts` пакета (TST-09).

## Внешние зависимости

- UC: `ListOwnStudentsUcDef` — query, `visible: true`, `callers: ['user']`, `errors: []` (`platform/domain/src/stream/student/uc/list-own-students.uc.ts:13-34`); уже читается `studyHub`. Правок домена нет.
- Def чужих модулей: четыре стартовых экрана и четыре сторис из `leads` — по имени из `@u7-scl/ui`; изменения чужих контрактов нет. Связь модулей UI — `leads`/`to` без `dependsOn`; спайк V1: `arch:check` без UI-03/24/25/36/37.
- `HomeSubject` ← `UserAr` (`user.ar.ts:119` `isSchoolMentor()`, `isAdmin()`, `view()`); субъект канала собирает `U7CallerResolver` (`runners/assembly/src/u7-caller-resolver.ts:35-48`).
- Межмодульных побочных эффектов (D-41) нет: экран только читает.
- Адаптеры: `AddressCodec` (`dmg-ui`) в мосте — как в `peer-review-bridge-controller.ts`.
- `bun.lock` и `node_modules/@u7-scl/fe-home*`: после `bun install`.

## Открытые вопросы

Нурболату — **нет**: границы, доступность, «Помощь», `after`, отзывы решены; остальное — тактика orchestrator.

- **Т-1 (orchestrator, при приёмке брифа): тексты меню.** Строка «Здесь — школа, курсы и учёба. Выбери раздел.» — рекомендация. «👋 Привет, {name}!» повторяет старое приветствие и S2/S3 спайка; «👋 {name}, …» из spec Р-4 допускает любое продолжение. Рекомендация: оставить как в разделе «Канал»; переиграть дёшево (один снимок).
- **Т-2: нужен ли тест (б) со сбросом порта.** Рекомендация — только если ≤ 15 строк, иначе (а); решает `dmg-test-designer` по виду `UiChatWorld`, эскалация не нужна.

### Хвосты для Ф4/Ф5 (записать в брифы)

- `Handoffs.toOpenSchool` без адреса, ветка `openSchool.enter` в `bot-dispatcher.ts:114-122`, `OpenSchoolBot.enter` (:218) и тесты `bot-dispatcher.test.ts:187,216,250,410`, `open-school-bot-story.test.ts:207,220`: после Ф2 прод-вызовов без адреса нет — решение Ф4/Ф5 (удалить или оставить для входа «в начало»).
- В Ф4 `UpdateRoutes.COMMAND_NAMES` принимает `command` и `menu` (спайк S4), `start` без параметра уходит беседе; тогда красными становятся перечисленные в таблице «Ф4».
- `STALE_BUTTON` в `open-school-bot.const.ts` и `transition-bridge-story.test.ts:16` («Наберите /start — откроется главное меню») верны в Ф2; в Ф4 — тексты `closed`/`unknownRef`.

## Правила (ID `rules.md`)

- **UI:** UI-01 (`callers`), UI-02, UI-03 и UI-24 (двери и `leads`), UI-05 (вход `start` и `OpenMenuStoryDef` в приложении), UI-07 (достижимость), UI-08 (`reads` только query), UI-11 и UI-12 (`ListOwnStudentsUc` — `visible`), UI-13 (тексты без `TODO`), UI-14 (описания полей `data`, `state`), UI-19 (строгие `params`, `state`), UI-20 (примеры по схемам), UI-21 (имена действий и локальных не пересекаются: `school/courses/study/mentoring` и `help`), UI-23 (форма сторис), UI-25 (не нарушается: `after` не меняется), UI-28…UI-31 (слои: `fe-home` не видит другие модули, `fe-home-chat` — только `@u7-scl/ui`, `@u7-scl/fe-app`, `dmg-ui`), UI-34 (оболочка берёт код и представления через `index.ts`), UI-35, UI-36 (цели — `start` чужих сторис), UI-37 (не нарушается в V1), UI-06 (реестры полны).
- **D-UI:** D-UI-29 (показ — не защита: «Менторинг» скрыт по `subject`, защита — Policy в UC `canCreate`), D-UI-98 (доступность по субъекту), D-UI-107 (справка, подсказки дверей), D-UI-96, D-UI-127 (`open` по адресу).
- **CH/TG:** CH-01 (примеры в лимитах), CH-02, TG-05 (вход `start` есть), TG-03…TG-06 — точки не меняются.
- **NM-01** (имена и места, `scripts/ui-file-names.test.ts`), **ARC-14** (зависимости пакетов), ARC-15/16, **ERR-01**, **ERR-07** (в лог без имени и данных), **TST-05**, **TST-08**, **TST-09** (не тестировать схемы и фреймворк).
- Проект: D-OS-7, D-OS-8, C-DEBT-65 (роль `MENTOR` не читается).

## Документы

Срез не правит `dmg-core`/`dmg-ui`; документы пакетов не затронуты. Проектные документы — Ф7: `docs/ux.md` (принцип меню, если меняется), `conductor/architecture/controllers-transition.md`, `release-check.md`, `platform/ui/docs/index.md` (лист концепции `home` — по необходимости; сейчас лист есть только у `school`). Запись долга — в Ф2:

```
### C-DEBT-74: правило «ментор школы или админ» — копия в UI
- **Место:** `frontend/home/logic/src/open-menu/home-menu.scode.ts` — доступность двери «🛠️ Менторинг» по `subject.isSchoolMentor() || subject.isAdmin()`
- **Признак:** `\.isSchoolMentor\(\)`
- **Корень:** `frontend/home/**/src/**`
- **Причина:** трек `main-menu-dmg-ui`, Ф2 (2026-12-07): готового правила «ментор школы или админ» в домене нет (`StreamPolicy.rules.canCreate` — только `isSchoolMentor`, админ не создаёт); узкий `HomeSubject` повторяет прежний `MentorBridgeController` (`mentor-bridge-controller.ts:81-84`). Копия правил в UI против D-UI-98; скрытие кнопки — показ, защита остаётся в UC.
- **Погашает:** следующий трек, правящий права менторинга в домене
- **Критерий снятия:** дверь по `Availability.policy` (Rule домена «доступ к менторингу»), `access` у сторис `myStreams`; признака нет
```

Номер: **следующий свободный — C-DEBT-74** (`conductor/debt/code.md:7` «Последний выданный ID: C-DEBT-73»; строку править в том же коммите). Проверить после добавления, что признак находится только в Месте.

## Критерии приёмки

1. `bun run check` зелёный (`dmg:check`, `agents:check`, `docs:check`, `lint`, `tslint`, `arch:check`, `gen:e2e`, `bun test`); `arch:check` — 0 нарушений, включая запись C-DEBT-74 (признак найден в Месте, вне Места нет).
2. `CI=true bun test`: 0 fail; базовая линия 6812 pass / 300 снимков; ожидание Ф2 — **около +35…45 тестов** (scode ≈ 14, view ≈ 5, оболочка ≈ 14 с шестью снимками, мост 1, `ui-app` 1) и **+6 снимков**; существующие снимки не изменены: `git diff --stat -- '*.snap'` показывает только новый файл. Удалений нет; рост объяснён новым поведением.
3. `bun run graph` — без нарушений; числа узлов и рёбер записаны, расхождение с «≈570 / ≈949» объяснено; в `props.roots` узла `openSchoolBot` — `openSchoolUi/home/openMenu`; вход `start` (`point-start-1`) — на экран `openSchoolUi/home/homeMenu`.
4. Состав и порядок по ролям закреплены: матрица scode (шесть составов) и шесть снимков; «Отзывов» в меню нет (`grep -n "Отзыв" frontend/home platform/ui/src/home` пуст).
5. Границы: `git diff --name-only` не содержит `R:src/bridge/update-routes.ts`, `R:src/bridge/bridge.const.ts`, `R:src/infra/**`, `R:src/core/**`, `R:src/controllers/**`, `R:src/legacy-ui/**`, `R:src/main.ts`, `platform/ui/src/{school,courses,streams,learning,mentoring,peer-review}/**`, `frontend/{school,courses,streams,learning,mentoring,peer-review}/**`, `data/**`, `scripts/arch-check.ts`; `grep -rn "after: 'home'" platform/ui/src` пуст; точки `OPEN_SCHOOL_BOT_ENTRY_POINTS` без изменений (в `git diff` файла — только комментарий).
6. Вход: `grep -n "SchoolHubScreenDef" R:src/ui/open-school-bot.ui-app.ts` пуст; `grep -n "HomeMenuScreenDef.at" R:src/ui/open-school-bot.ui-app.ts` — одна строка (`entries.start`); `grep -n "toOpenSchool(" R:src/bridge/school-bridge-controller.ts` — вызов с двумя аргументами; тест моста про адрес хаба красный до правки и зелёный после.
7. Чистота: `grep -rnE "legacy-ui|MdText|AsyncLocalStorage|init\(resolve|[A-Za-z]!:" frontend/home platform/ui/src/home` пуст; `grep -rn "\.isSchoolMentor()" frontend/home platform/ui/src/home` — только `home-menu.scode.ts`.
8. Отказ двери: тест (а) зелёный; при (б) — запись `error` в логе, `defect` нет.
9. Старое меню живо: сквозные e2e «школа», «каталог», «запись», `transition-bridge-story` зелёные без правок ожиданий (кроме перечня таблицы).
10. Расход моделей и `git diff --numstat` — строка в «Пилот ролей» `summary.md`.

## Риски

- **Два меню между Ф2 и Ф4.** Запасной вход беседы показывает новое меню, `/start` — старое; выкатки между фазами нет. Принято, push — только релиз.
- **`bun install` и `bun.lock`.** Новые workspaces переписывают `bun.lock` (в коммит; проверить, что diff — только записи `fe-home*`). Не прошла установка git-зависимостей — эскалация, ссылки руками не заменяют (в спайке так делали на копии).
- **Снимки на `CI=true`.** Отсутствующий снимок — отказ; снимки пишутся до гейта (шаг 5) и читаются Opus.
- **Субъект в превью.** Роль в снимках задаётся `context.subject` — проверено по коду, но не документировано (см. «Сомнение»); при расхождении — снимки «ментор» и «студент-ментор» не получат «Менторинг» → эскалация.
- **`help` при возврате.** Состояние `help: true` может остаться открытым после «Назад» на меню — проверить в ручном чеке (поведение допустимо, не баг).
- **`HomeSubject`.** Поддельный субъект в тестах и настоящий `ReadonlyAr<UserAr>` — совместимость типов проверяет `tslint`, боевой путь — мировые тесты (1004, 1005).
- **Порядок корней.** Первое место `OpenMenuStoryDef`/`HomeUiModuleDef` влияет на порядок корней общей справки (`ScreenHelp.general()`) — в Ф2 живой справкой остаётся старая; проверить числом `props.roots`.

---

Сомнение: `dmg-ui:core/src/runtime/screen-unit.ts` (`judged`, `ScreenPreview.screen`) и `docs/guides/story-screen-notification-run.md:36` → гайд говорит, что превью «строит вид по `examples`», но не говорит, что `context.subject` доходит до `availability` (код: `RenderContext.subject` → `judged`), поэтому снимки по ролям опираются на непрописанное поведение → альтернатива: строка в гайде про `subject` в контексте превью → выгода: снимки по составам ролей — документированный приём; цена: правка документации пакета `dmg-ui`.
Сомнение: `conductor/architecture/naming.md` («Имя экрана и уведомления — с префиксом модуля») и `dmg-ui` `naming.md` (имя от файла) → правило проекта в гайд пакета не попало, а имя корневой сторис меню нигде не описано (повтор сомнения спайка) → альтернатива: строка про корневую сторис меню в `gen-kinds.md`/`naming.md` пакета → выгода: Ф2 не гадает с именем; цена: правка документации пакета.
Навигация: «как передать в мост явный адрес хаба» → оглавление не ведёт; нашёл по образцу `peer-review-bridge-controller.ts` (`codec`, `HUB`) и `bot-dispatcher.ts:114-122` (ветка `open`).
Навигация: «как работает вход `enter` против `open` в беседе» → не нашёл в документах; ответ в `dmg-ui:chat-ui/src/conversation/screen-links.ts:75-106` и `conversation-screens.ts:243-263`.

## Приёмка брифа (оркестратор, Opus, 2026-12-07)

Бриф принят. Выборочно сверено чтением: `school-bridge-controller.ts:42` (передача без адреса), `open-school-bot.ui-app.ts:115-119` (`entries.start` → хаб), `open-school-bot-story.test.ts:115,179` (нажатие «💬 Отзывы» с входного экрана), `arch-check.test.ts:87` (строка UI-05 с id хаба), `debt/code.md:7` (последний ID C-DEBT-73).

- **Т-1 (тексты меню)** — принято как в разделе «Канал»: «👋 Привет, {name}!» + «Здесь — школа, курсы и учёба. Выбери раздел.»; без имени — «👋 Привет!». Укладывается в Р-4 (имя + одна строка «что здесь»).
- **Т-2 (тест броска порта)** — решает `dmg-test-designer` по правилу брифа (≤ 15 строк — писать, иначе только (а)).
- **Шаг 5 (снимки)** — механика; оркестратор может выполнить сам вместо flash, текст снимков читает в любом случае.
- **Хвосты для Ф4/Ф5** — вход брифов Ф4 и Ф5: ссылка на раздел «Хвосты для Ф4/Ф5» этого брифа.
- **Сомнения** (`context.subject` в превью не описан в гайде; имя корневой сторис меню в `naming.md` пакета) — хвосты приёмки трека: `discussion.md` `dmg-ui` или подпись в гайде.
- **Навигация** (адрес в мосте, `enter` против `open`) — хвосты приёмки трека: подпись в оглавлении гайдов `dmg-ui`.

## Отчёты ролей (сжато, оркестратор)

**Red (`dmg-test-designer`, Sonnet `high`).** Новые: `home-menu.scode.test.ts` (16), `home-menu.view.test.ts` (6), `open-school-bot-home.test.ts` (13: 6 снимков, мир по ролям, «Школа», «Помощь», бросок порта), киты `home-test-set`/`home-world`. Переписаны ожидания: `open-school-bot-story` (6), `open-school-bot-screens` (5), `courses-bridge.e2e` (1), `arch-check.test` (1); добавлены тест моста (адрес хаба) и `ui-app` (вход `start`). Т-2 — тест броска порта написан (≈8 строк, `spyOn(apiApp.dispatchByName)`). Удалений нет.

**Каркас (flash, pi).** `gen ui-module` и `gen story` — имена и места совпали с Р2-3; руками — зависимости `fe-home`, `bun install`, проводка набора, приложения, реестров. Отклонения шаблона (`exits.done`, исход `done`, `ScreenPresenter.for`, форма `package.json`) — переписаны шагом 4.

**Экран (`dmg-ui-author`, Sonnet).** Отклонения: примеры `guest`/`student`/`anonymous` с `state: { help: false }` — иначе UI-20; подпись двери в блоке справки — из `HomeMenuScreenDef.actions[name].label` (в `ActionView` нет `label`, так же делает `ScreenHelp`). Эскалация «тест неверен» (2: тип `examples`, параметр по умолчанию съедал `undefined`) — верная, правка теста flash. Превью справки — без подсказок дверей (`ExamplePreview` не разрешает `reach.doors`, `instance-views.ts:60-69`); живая беседа подсказки даёт — закреплено тестом «❓ Помощь».

**Гейт (оркестратор).** `bun run check` — 6849 pass / 0 fail, 306 снимков (+6); граф — 570 узлов, 949 рёбер (как в спайке V1 без `after`); `entries.start` → `openSchoolUi/home/homeMenu`; `props.roots` — первым `openSchoolUi/home/openMenu`, `exploreSchool`/`browseCourses`/`myStudy` корнями быть перестали.

**Ревью (`dmg-reviewer`, Opus `high`).** Блокирующих нет. Решения оркестратора:

| Замечание | Решение |
|---|---|
| warn TST-09: тест `entries.start` в `open-school-bot.ui-app.test.ts` — состав Def | удалён: поведение покрыто миром `/start`, `open-school-bot-story`, графом, UI-05 |
| question: состав по ролям на трёх уровнях | снимки по ролям оставлены (критерий 2 spec); мировой гость 1001 удалён (дубль матрицы и снимка) |
| info: снимок «справка открыта» без подсказок | комментарий над тестом; живую справку держит тест «❓ Помощь» |
| info TST-09: текст лога «сбой вызова UC» — поведение пакета | проверка лога снята; состав кнопок и отсутствие `defect` оставлены |
| info: «человека нет» — два теста | слиты |
| info: имя теста «…«Помощь» последняя» | «…«Помощь» — всегда» |
| info: «скрытая дверь — тоже» в тесте вида | половина про скрытую дверь снята, про локальное `help` оставлена |
| info: порядок `fe-home*` в `runners/u7-bot/package.json` | по алфавиту |

Хвосты приёмки трека (из отчётов Ф2): `foreign` (7 копий) и `movedTo` (5 копий) в тест-китах фронт-модулей — вынос в `@u7-scl/fe-app/testing` (сомнение ревьюера); превью без подсказок дверей и `context.subject` в превью — `discussion.md` `dmg-ui`; имя корневой сторис меню в `naming.md` пакета; подпись двери в представлении без готового приёма (навигация автора).
