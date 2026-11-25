# Бриф среза: dmg-ui / фаза 8: расширение учебного проекта и граница модулей

- **Spec:**
  - ФР-6: граница модулей описания (UI-35…UI-37), свойство узла `uiModule`;
  - ФР-8: формы учебного проекта, DEBT-UI-13, DEBT-UI-58, памятка;
  - критерии 2 и 3 на учебном проекте, критерий 6 (правила графа), критерий 8;
  - Р-7…Р-10; таблица «Видимость слоёв».
- **План:**
  - «Фаза 8»: задачи и критерии приёмки;
  - «Решено без вопроса»: №10 (цель-адрес исхода и ссылка уведомления — как переход, вход приложения свободен), №11 (`TaskLines` → `logic` модуля `todo`, `kit` — на DOM-помощниках web), №13 (отступление — тест с реестром во временном каталоге);
  - модели: бриф, тесты, правила, ревью — Opus; файлы UI — Sonnet (`dmg-ui-author`).
- **Контракт:**
  - D-UI-119 (`docs/decisions.md:102`) — граница модулей, раздел и вспомогательный модуль, свойство `section`, сторис `shared`;
  - D-UI-120 (`:116`) — `public.ts`, `kit`, отступление только от UI-32;
  - D-UI-121 (`:130`) — «образец всех форм»;
  - номера и тексты UI-35…UI-37 — бриф фазы 3, раздел «Номера правил» и готовые строки «Фаза 8» (`slices/phase-3.md:379-381`, `:416-421`). Строка UI-37 там уже поправлена по В-С1: переходы из корневых сторис набора не учитываются.
- **Что передала фаза 7** (`phase-7.md`, «Что берут следующие фазы → 8»):
  - DEBT-UI-13;
  - DOM-помощники `runners/web/view/` → `web-kit`;
  - второй раздел в `users`;
  - `public.ts`;
  - UI-35…37;
  - `required(app)` на втором разделе;
  - копия проекта по раскладке Б-1 фазы 7.
- **Репо и база:**
  - `~/dev/tools/dmg/dmg-ui` `2a2da7a`;
  - `dmg-core` `4fb9e13` (`git+file`) не меняется: правка не нужна (раздел «Внешние зависимости»).
- **Базовая линия:** `check` — 5389 pass / 0 fail / 266 файлов; `browser` — 43 / 9.
- **Гейт** (каждый коммит):
  - `bun run check`;
  - коммиты B и C — ещё `bun run browser`, `example:tg:probe` (код 1, строка использования, без ошибки импорта) и `EXAMPLE_WEB_PORT=<свободный> EXAMPLE_WEB_DATA=$(mktemp -d) timeout 20 bun run example:web` (строка `Готов:`), как Б-24 фазы 7;
  - `smoke` не запускается: нужен тег `#v*` `dmg-core`;
  - `example:tg` не запускается: `.env.development` — живой бот.

Обозначения:
- `P` = `packages/example/src/`;
- `UI` = `P/platform/ui/`;
- `FE` = `P/frontend/`;
- `R` = `P/runners/`;
- `TV` = `packages/web-ui/testing/text-views/`;
- `G` = `packages/core/src/graph/`.

## Расхождения spec/plan с кодом

1. **Для перехода действия отдельного правила не будет.** ФР-6 говорит, что «UI-03, UI-22…24 этого не держат» (`spec.md:121`). Для действий это неверно:
   - UI-03 (`G/rules/transition-outside-story.rule.ts:39-65`) пускает переход только на экран общей сторис или на `start` сторис из связей;
   - с UI-35 общей сторис с чужим экраном нет.

   Поэтому новое правило нужно только для цели-адреса исхода (`redirects`) и ссылки уведомления (`links`) — это UI-36. Решено в фазе 3 (расхождение 3, Б-8), текст D-UI-119 так и говорит.
2. **Отказ сборки на сторис `shared` не реализован.** D-UI-119, «Что сломано» (5), обещает отказ сборки поставщика, а в коде поставщика его нет:
   - имена проверяет только `UiLayers.verifyModules` (`G/ui-layers.ts:153-170`): модули `app` и `<канал>-kit`;
   - `NM-01` ловит сторис `shared` только по имени файла (`packages/core/testing/ui-file-place.ts:89-91`), а не по `name` Def.

   Фаза 3 (`phase-3.md:385`) относила это к фазе 7 или 8, фаза 7 не сделала. Решение — Б-10.
3. **UI-37 на нынешнем наборе красный.**
   - `users` — вспомогательный модуль, у него один источник: `todo.followAssigned` ведёт в `viewUser` (`UI/todo/follow-assigned/follow-assigned.story.ts:22`).
   - Обратная связь `viewUser → planTasks` (`UI/users/view-user/view-user.story.ts:16`) раздела `todo` не меняет: в `todo` есть `startWork`, в неё не ведёт никто.
   - Отсюда порядок: сначала расширение, потом правила (Б-16).
4. **Модуль без сторис — нарушение UI-37** (ограничение фазы 3, `phase-3.md:421`).
   - Сцена `UiScene` по умолчанию — модуль `todo` с `stories: []` (`packages/core/testing/ui-arch.ts:91-100`), значит каждая сцена без сторис получит строку UI-37.
   - Полные сверки отчёта (`report.lines` / `code 0`) идут на учебном наборе, а не на `UiScene` без сторис:
     - `chat-ui/src/graph/chat-graph-provider.test.ts:534`;
     - `tg-bot/src/graph/telegram-graph-provider.test.ts:76`, `:98`, `:191`;
     - правила `tg-bot` и `web-ui` с `code 0`;
     - `R/*/example-*.arch.test.ts`.

     Они зелёные, если учебный проект проходит UI-35…37. Остальные тесты фильтруют отчёт по ID (`report.rule(...)`).
5. **Общий экран в `shared/` и `kit` уже есть с фазы 7:**
   - `UI/todo/shared/task-list.screen.ts`;
   - `FE/web-kit/` (6 файлов);
   - `FE/telegram-kit/example-moment.const.ts`.

   Фаза 8 только переносит в `web-kit` помощники без хозяина (Б-5).
6. **Критерий 2 «фронт ↔ бэк» на учебном проекте не проверить.** У проекта нет каталогов бэка: домен — пакет `dmg-core/testing/example` (D-UI-121). Покрыто мини-проектом с `layout`: `G/ui-layers.test.ts:369-405` («фронт импортирует бэк…», «бэк импортирует фронт…»).
7. **Новый модуль требует реестров во всех сборках набора.**
   - Сборки набора `ofSet` требуют реестр каждого модуля в каждом канале (UI-06, `packages/core/src/runtime/module-registries.ts:30-34`).
   - Значит, нужны реестры `chat`, `web` (DOM) и текстовых страниц (`TV/example-pages.views.ts:13`), даже если приложение страниц модуль не включает.
   - Telegram стоит на базе `chat` (`R/tg-bot/example-telegram-views.ts:16`).
8. **Тесты, которые сломает новый модуль, — шире списка DEBT-UI-58** (`debt.md:231-235`): там нет тестов сборок со списком реестров учебного набора — `app-code-loaders.test.ts`, `code-loaders.test.ts:91`, `app-chat-views.test.ts`, `app-page-views.test.ts:28`. Полный список — Б-11.
9. **Устаревшие пути долга.**
   - DEBT-UI-42, «Место» (`debt.md:177`): `runners/web/view/task-assigned.view.ts` и `task-completed.view.ts` — таких файлов нет, это `FE/todo/web/shared/` (ошибка замены в фазе 7).
   - DEBT-UI-56 (`:222`), DEBT-UI-59 (`:237`) — пути `runners/web/view/region-controls.ts`, `hotkey-press.ts` изменятся после Б-5.
10. **«Фильтр в пяти сборках» подтверждён:**
    - `R/example-codes.ts:25`;
    - `R/dialog/example-dialog-views.ts:14`;
    - `R/tg-bot/example-telegram-views.ts:15`;
    - `R/web/example-web-views.ts:14`;
    - `TV/example-pages.views.ts:14`.
11. **Свойства узла `uiModule` пусты:**
    - схема `UI_PROPS.uiModule = v.strictObject({})` (`G/ui-props.ts:46`);
    - узел пишет `props: {}` (`G/ui-nodes.ts:70-79`);
    - тест `G/ui-graph-provider.test.ts:323-325` ждёт `{}`.

## Границы

**Трогаем (`dmg-ui`):**
- `P/` — состав по «Было → станет»;
- `packages/example/index.ts`;
- `TV/` — новый модуль, `TaskLines`;
- `packages/core/src/graph/` — правила UI-35…37, `UiSections`, свойство `section`, отказ сторис `shared`, `UiGraphReader`;
- `packages/core/testing/ui-arch.ts` — только помощник многомодульной сцены (Т-12);
- тесты затронутых модулей — по Б-11 и «Судьбе тестов»;
- `checks/package-manifest.example.test.ts` (состав входа);
- документы по разделу «Документы».

**Не трогаем:**
- `dmg-core`;
- код (не тесты) пакетов `chat-ui`, `tg-bot`, `web-ui`;
- `checks/*.ts`: зоны CoreImportScanner подходят без правки (Б-5, Б-6);
- концепт, `naming.md`, прозу гайдов, кроме разделов «Документы», — это фаза 9;
- приложения `exampleTrimmed`, `exampleWindowed`, `examplePages`: состав не меняется, профиль в них отрезан.

**Запреты:**
- `dmg-ui/example` внутри `packages/example` и в коде (не тестах) `packages/*/src`;
- слова каналов в `packages/core/src`, в том числе в тестах и текстах нарушений (ChannelWordScanner, D-100): в сценах — модули `tasks`, `people`, `reports`, каналы `dialog`/`voice`/`site`; «кнопка», «сообщение», «страница» нельзя, «меню» можно;
- типы без `Parameters<typeof …>` и вычисляемых ключей;
- глушение линтера.

**Долг:**
- гасятся DEBT-UI-13 и DEBT-UI-58;
- пути DEBT-UI-42, -56, -59 правятся;
- новый долг не ожидается («Последний выданный ID» остаётся `DEBT-UI-60`).

**Документы:** `dmg-core` срез не правит (`docs:impact` не нужен). В `dmg-ui` нет `docs/index.md`; состав правок — раздел «Документы».

## Решения брифа

**Б-1. Второй раздел — UI-модуль `profile`** (Т-1, Т-2, Т-3).

| Что | Имя | Файл |
|---|---|---|
| модуль | `ProfileUiModuleDef`, `name: 'profile'`, «Профиль» | `UI/profile/profile.ui-module.ts` |
| сторис | `CheckProfileStoryDef`, `checkProfile`, «Мой профиль», `callers: ['user']`, `hint` «Проверьте, активна ли ваша учётная запись», `leads: () => [ViewUserStoryDef]`, исход `done` ← выход `closed` | `UI/profile/check-profile/check-profile.story.ts` |
| экран | `ProfileSummaryScreenDef`, `profileSummary`, «Мой профиль»; `reads: [GetUserUcDef]`; `data` — как у `userCard` (`userId`, `active`); действия `card` («Карточка пользователя», `to: [UserCardScreenDef]`) и `close`; выход `closed`; пример `active` | `UI/profile/check-profile/profile-summary.screen.ts` |
| вход в раздел | действие `profile` («Мой профиль», `to: [ProfileSummaryScreenDef]`) у `mainMenu`; `startWork.leads` + `CheckProfileStoryDef` | `UI/todo/start-work/main-menu.screen.ts`, `start-work.story.ts` |
| набор | `modules: [Todo, Users, Profile]` | `UI/example-ui.set.ts:12` |

Состав приложений:
- `checkProfile` входит только в `exampleDialog`: беседа и бот Telegram (`R/tg-bot/example-bot.ts:16`) — В-1, новые формы показываются в каналах мессенджера;
- `exampleTrimmed` и `examplePages` получают отрезанную ветку (`omits`): ядро действие не показывает, DOM-меню и браузер не меняются;
- `exampleWindowed` без меню — его не касается.

Входы приложений не меняются: CH-02, PG-02 и меню Telegram прежние.

Субъект для `getUser` и для перехода на `userCard`:
- по образцу `openAssignee` (`FE/todo/logic/follow-assigned/assigned-tasks.scode.ts:57-66`, `:83-86`): без субъекта действие скрыто, бросок — дефект;
- автор выбирает между `params: {}` с субъектом в `load` и `params: { userId }`, которые подставляет шаг `profile` меню; тексты и форма — по образцу `userCard`.

**Б-2. Раздел и вспомогательный модуль на учебном проекте после расширения.**
- `todo` — раздел: в `startWork` не ведёт никто.
- `profile` — раздел: в `checkProfile` ведёт только корневая `startWork`, она не в счёт.
- `users` — вспомогательный: источники — `todo` (`followAssigned`) и `profile` (`checkProfile`), обе не корневые. Двух хватает, UI-37 молчит.
- Свойство `section`: `todo` и `profile` — `true`, `users` — `false`.

**Б-3. Кирпич через `public.ts` — канал `chat` модуля `users`** (D-UI-120; Т-4).
- `FE/users/chat/shared/account-status.ts`: `AccountStatus` — объект без состояния (biome `noStaticOnlyClass`), `line(active: boolean): string` → «Учётная запись активна» / «Учётная запись не активна».
- `FE/users/chat/public.ts` — `export { AccountStatus } from './shared/account-status';`.
- `FE/users/chat/view-user/user-card.view.ts:12` берёт строку у кирпича — текст прежний.
- `FE/profile/chat/check-profile/profile-summary.view.ts` берёт кирпич через `../../../users/chat/public` (UI-32 пропускает).
- Telegram — на базе `chat`, своих видов у `profile` нет. Web — без кирпича (В-1).

**Б-4. DEBT-UI-13: `TaskLines` → `FE/todo/logic/shared/task-lines.ts`** (`git mv` из `FE/todo/chat/shared/task-lines.ts`).
- Комментарий нейтрален к каналу: «Строки задач текстом: отметка выбора и статус».
- Чат-виды `FE/todo/chat/shared/task-list.view.ts` и `follow-assigned/assigned-tasks.view.ts` берут его относительным путём: свой `fe-logic` виден целиком (`G/ui-layers.ts:108`).
- `TV/task-lines.ts` удаляется; `TV/task-list.view.ts` и `TV/assigned-tasks.view.ts` берут `TaskLines` из `dmg-ui/example`.
- Вход `packages/example/index.ts` экспортирует `TaskLines` глубоким путём.
- В `FE/todo/logic/index.ts` его нет: `index` — только реестр для оболочки (UI-34).

**Б-5. DOM-помощники → `FE/web-kit/`** (№11; Т-5).

Критерий: помощник не знает экранов, UC и данных конкретного модуля и не импортирует оболочку. Переезжают (`git mv`), тесты — вместе с файлом:
- `control-ids.ts(+test)`;
- `hotkey-press.ts(.types, +test)`;
- `link-click.ts(.types, +test)`;
- `help-lines.ts(+test)`;
- `region-controls.ts(+test)`.

Итого 13 файлов. Импорты всех 13 — только `dmg-ui`, `dmg-ui/web-ui` и `FE/web-kit` (проверено: строки импорта каждого файла). Зона CoreImportScanner `${FRONTEND}/web-kit/` (`checks/core-import-scanner.ts:321-327`) это пропускает, слой `web-kit` (UI-33) — тоже.

Остаются в `R/web/view/`, причина — в скобках:
- `drag-payload` (`taskId`);
- `expected` (итог «Выполнить» карточки);
- `example-gestures` (`openTask`; тест берёт мир раннера);
- `example-step-place` (`LIST_ID`);
- `body-freeze` (строки задач);
- `form-drafts` (импорт `../common`);
- `inbox-model` и `app-example-views` (сборка);
- `region-frame` (`ui-app` и сборка).

Потребители правят импорты: `R/web/view/region-frame.ts`, `R/web/client/{body-dom,region-dom,example-page}.ts`.

**Б-6. `chat-kit` не создаётся:** без хозяина в чате ничего нет (кирпич — у `users`, `TaskLines` — в `logic`). `forbiddenPaths` браузерных зон web не меняются. Место `chat-kit` остаётся объявленным без каталога (`R/example-arch.const.ts:32`).

**Б-7. `required(app)` остаётся в пяти сборках** (расхождение 10), без помощника.
- Помощник в API ядра снял бы отказ UI-06 «реестр модуля вне приложения».
- Помощник в `dmg-ui/testing` сделал бы сборки образца потребителя зависимыми от тестового входа.

Проверка на втором разделе:
- `profile` — в `required(exampleDialog)` и вне `required` у `exampleTrimmed`, `examplePages` и `exampleWindowed`;
- это держат существующие сборки по приложениям: `R/dialog/example-dialog-views.test.ts` (trimmed, windowed), `R/web/example-web-views.test.ts` (E-01, `ExamplePagesUiAppDef`), `ScreenRuntime` бота (`R/tg-bot/example-bot.ts:63`, `:70`).

Нового теста на фильтр нет.

**Б-8. Правила графа** (`G/rules/`, класс `implements GraphRule`, `readonly id`). Подключаются в `UiRules.list()` (`G/ui-rules.ts:44-73`) после `UnsupportedFieldKindRule`, по порядку ID.

| ID | Класс / файл | Читает | Нарушение |
|---|---|---|---|
| UI-35 | `ModuleScreensRule` / `module-screens.rule.ts` | рёбра `includes` от узла `story` к узлу `screen`; модуль — `node.parent` (id `<набор>/<модуль>/<имя>`, `packages/core/src/address/ui-ids.ts:31-43`) | `parent` экрана ≠ `parent` сторис → `сторис <id>: экран <экран> из модуля <m> — сторис включает только экраны своего модуля` |
| UI-36 | `ForeignTargetRule` / `foreign-target.rule.ts` | `redirects` (сторис → экран; имя исхода — из `props.outcomes[].after.screen`) и `links` (уведомление → экран) | цель — экран другого модуля и не `start` ни одной сторис этого модуля → `сторис <id> направляет исход <имя> на <экран> модуля <m>: в чужой модуль — только start его сторис` · `уведомление <id>: ссылка на <экран> модуля <m> — в чужой модуль только start его сторис` |
| UI-37 | `AuxiliaryModuleRule` / `auxiliary-module.rule.ts` | `UiSections` на связях из графа (Б-9) | `!section` и источников < 2 → `модуль <id>: вспомогательный, в него ведёт только <источник> — сторис у единственного пользователя` · `модуль <id>: вспомогательный, в него не ведёт ни один модуль` (Т-7) |

Как ложатся на существующие:
- **UI-03 + UI-35** — переход действия в чужой модуль только на `start` сторис из связей; отдельного правила нет.
- **UI-22** — цели вне набора (`dmg-ui/orphan/…`) называет UI-22, UI-35 и UI-36 их пропускают: у узла нет `parent` модуля набора.
- **UI-23** — `start` и выходы исходов в экранах сторис; с UI-35 `start` — своего модуля.
- **UI-24** — `leads` без перехода; UI-37 считает `leads` как есть, неподтверждённые называет UI-24.
- **UI-05, UI-07** — уровень приложения, не меняются.
- **Вход приложения** (`entry`) правилами не ограничен (№10): UI-36 рёбра `entry` не читает.

Помощники в `UiGraphReader` (`G/ui-graph-reader.ts`):
- модуль узла;
- старты сторис модуля;
- связи сторис для `UiSections` (Т-6).

Правила не бросают: свойства не по схеме — пропуск, как в `UiGraphReader.parse`.

**Б-9. Свойство `section` узла `uiModule` и класс `UiSections`.**
- **Форма в графе:**
  - `props: { section: boolean }` — `true` для раздела;
  - схема `UI_PROPS.uiModule = v.strictObject({ section: v.boolean() })` (`G/ui-props.ts:46`), её же берёт вид узла (`G/ui-kinds.ts:57-62`, `props: UI_PROPS.uiModule`);
  - описание вида: «UI-модуль набора: экраны, сторис и уведомления; раздел или вспомогательный (`section`)»;
  - тип `UiModuleProps = { readonly section: boolean }` в `G/ui-props.types.ts`.
- **Кто пишет:** `UiNodes.moduleNode` (`G/ui-nodes.ts:70-79`). Значение считается на наборе, а не на приложении (D-UI-119).
- **Кто читает:**
  - правило UI-37;
  - потребители документа графа (`graph.json`; MCP и документация по графу — уточнение фазы 9).
  - В «Что сломано» D-UI-119 п. 4 это уже записано.
- **Алгоритм — один класс** `UiSections` (`G/ui-sections.ts`, типы — `G/ui-sections.types.ts`).
  - Вход: `{ id, module, leads }[]` сторис и список id модулей.
  - Методы: `section(module)`, `sources(module)`.
  - Корневая сторис набора — та, в которую не ведёт ни одна `leads` набора, из любого модуля.
  - Связь в счёте — из не корневой сторис другого модуля в сторис модуля.
  - Раздел — у модуля есть сторис без связи в счёте.
  - Вспомогательный — иначе; модуль без сторис тоже вспомогательный, без источников.
  - Источники — модули таких связей, без повторов, в порядке графа.
  - Связь на сторис вне входа (вне набора) не учитывается.
- **Две фабрики:**
  - `UiSections.ofSet(set, ids)` — по Def, для `UiNodes`;
  - `UiSections.ofGraph(reader)` — по узлам `story` (`parent`) и рёбрам `leads`, для правила.

  Алгоритм один, второго места логики нет. Правила по-прежнему читают только граф: исключение остаётся одно, UI-20 (`docs/reference/rules.md:9`).

**Б-10. Сторис `shared` — отказ сборки `UiGraphProvider`**, до проверки, как имена модулей (Т-8).
- Проверка — по `name` Def каждой сторис набора, в конструкторе поставщика (`G/ui-graph-provider.ts:30-32`), рядом с `new UiLayers(...)`: частный метод или маленький класс (решает автор).
- Текст: `набор UI: сторис shared модуля <m> — имя занято папкой общих экранов модуля`.
- Без ID: зарезервированные имена ID не имеют (Б-10 фазы 3).

**Б-11. Тесты состава — на свойства (DEBT-UI-58).**

Правило:
- состав учебного набора выводится из Def (`ExampleUiSetDef.modules`, `story.screens`, `story.leads()`, `app.stories`) или проверяется `toContain`/`arrayContaining` на пары, о которых говорит имя теста;
- литеральные числа узлов, рёбер, экранов и примеров не допускаются;
- поведение конкретного экрана (подписи, пропсы `taskList`) остаётся точным.

Известный список (grep):

| Тест | Сейчас | Заменить на |
|---|---|---|
| `G/ui-graph-provider.test.ts:65` «35 узлов … в каноническом порядке» | точный список 35 id | множество id узлов `dmg-ui` = id по шаблону `<набор>/<модуль>/<имя>` из Def набора (модули, экраны, их действия, сторис, уведомления) + приложение. Порядок не проверяется: его гарантирует `Graph` `dmg-core` (`GraphId.compare`, `node_modules/dmg-core/src/graph/graph.ts:31`) |
| `:105` «виды узлов: по одному на …» | `uiModule: 2, screen: 5, …, action 19` | слить в `:65`: вид узла по Def проверяется там же (TST-08) |
| `:436` «рёбра поставщика: 50 штук, по видам» | 50 и счёт по видам | удалить счёт; повтор рёбер держат `:579`, `:599` (одно ребро на тройку) и новое свойство «рёбра уникальны по (вид, начало, конец)», если его нет |
| `:460`, `:476`, `:490`, `:498`, `:505`, `:517`, `:527`, `:538`, `:557` (точные списки пар `includes`, `leads`, `requires`, `omits`, `redirects`, `entry`, `reads`, `invokes`, `leadsTo`, `notifiedBy`, `links`, `recipients`, `catches`, `refreshedBy`) | `toEqual` по всему набору | `includes`/`leads` сторис — из `story.screens`/`story.leads()` каждой сторис набора; остальное — `arrayContaining` на пары модулей `todo` и `users` из имени теста + отрицательные утверждения прежних тестов (`externals()` пуст, у `startWork` нет `redirects`) |
| `:323` «модуль — пустые props» | `{}` | `section` (P-01, раздел «Тесты») |
| `:664` «graph.json … узлов action — 19» | число | убрать число, оставить пропсы `create` |
| `packages/core/src/manifest/ui-set-def.test.ts:13` | `modules: ['todo','users']` | форма `normalize()` на сцене из двух модулей (не на учебном наборе) |
| `packages/core/src/manifest/story-tree.test.ts:81`, `:99`, `:124`, `:144` | точные списки детей `startWork`, id дерева, `omitted` | порядок детей = порядок `StartWorkStoryDef.leads()`; id = `UiIds`; `arrayContaining`/`toContainEqual` на `viewUser` из `followAssigned` |
| `packages/core/src/runtime/app-code-loaders.test.ts:185` | `required(set)` = `['todo','users']` | = имена `ExampleUiSetDef.modules` |
| `app-code-loaders.test.ts:139`, `:146`, `:154`, `:168`, `:222`, `:241`, `:251`; `code-loaders.test.ts:91` | `ofSet(ExampleUiSetDef, [todoCodes(), usersCodes()])` | полный список — `exampleCodes().registries()`; «нет реестра» — тот же список без одного реестра |
| `packages/chat-ui/src/view/app-chat-views.test.ts:31`, `:90`, `:107`, `:135`, `:146` | `[todoChatViews, usersChatViews]` | `exampleDialogViews().registries()` / без одного |
| `packages/web-ui/src/view/app-page-views.test.ts:28` | `[todoPagesViews, usersPagesViews]` | `examplePagesViews().registries()` |
| `packages/chat-ui/testing/limits/chat-examples.test.ts:250` | `toHaveLength(7)` | число примеров экранов набора из Def (`> 0` — тест не вхолостую) |
| `packages/web-ui/src/url/page-urls.test.ts:108` «экранов в наборе ровно пять» | точный список | экранов > 0 и у каждого есть пример (суть теста — «не вхолостую») |
| `R/dialog/example-dialog.arch.test.ts:37` (ARC-16 на сборке видов) | две строки `fe-chat todo`, `fe-chat users` | по строке на каждый модуль набора (из `ExampleUiSetDef.modules`) |
| `R/dialog/example-dialog.arch.test.ts:49` (omits) | точные списки | `toContain('exampleUi/users/viewUser')` для `exampleTrimmed`/`exampleWindowed`, `exampleDialog` — пусто |

Обновляются по составу (не числа, а API и каталог — это ожидаемо):
- `G/ui-rules.test.ts:8` → «UI-01…UI-27 без UI-06, затем UI-35…UI-37»;
- `checks/package-manifest.example.test.ts` — имена входа `dmg-ui/example` (+ имена Б-1, Б-4).

Полнота списка проверяется пробой шага 2: каждый тест, покрасневший у `dmg-ui-author` не по списку «Разрешённые правки шага 2», возвращается тест-дизайнеру как дефект теста состава.

**Б-12. Критерии 2 и 3 на копии учебного проекта** (№13, Т-11).
- **Файл:** `R/dialog/example-dialog.arch.layers.test.ts` — грань `layers` у `example-dialog.arch.ts`, проходит `UiTestPlace` (`packages/core/testing/ui-test-place.ts`).
- **Копия:**
  - `useTempDir` (`dmg-core/testing`); один `cpSync(P, <tmp>/example/src, { recursive: true })` на файл (`beforeAll`);
  - в каждом тесте — файл-зонд, удаляется после теста;
  - `ArchApp` = `{ ...ExampleDialogGraph, project, runners, layers, graphEntry }`, где пути `EXAMPLE_PLACES` (`R/example-arch.const.ts:24-38`) перенесены на корень копии в самом тесте: код образца не меняется;
  - `graphEntry` — `<копия>/src/runners/dialog/example-dialog.graph.ts`.
- **Строки** фильтруются по файлу-зонду, как `linesOf` (`G/ui-layers.test.ts:117-122`): шум копии вне зонда (если есть) в проверку не входит.
- **Реестр долга:** `<tmp>/debt/code.md`, `ArchApp.debt = { root: <tmp>, code: 'debt/code.md', idPrefix: 'C-DEBT' }` (Б-10 фазы 4; запись — по образцу `G/ui-layers.test.ts:44-62`), «Место» — `example/src/frontend/profile/chat/**`, «Правило» — `UI-32`.

**Б-13. Снимки.**
- Меняются только записи `mainMenu start` в двух файлах (новое действие «Мой профиль»; превью строится по набору без приложения):
  - `R/dialog/__snapshots__/example-dialog-views.test.ts.snap`;
  - `TV/__snapshots__/example-pages.views.test.ts.snap`.
- Обновление — `bun test --update-snapshots <файл>` только по этим двум; затем `CI=true bun test` — новых записей нет.
- `R/tg-bot/__snapshots__/example-telegram-preview.test.ts.snap` не меняется. Новых `.snap` нет.
- Снимка `profileSummary` не добавляем (Т-14).

**Б-14. Памятка** — новый раздел `## 10. Добавить вид в учебный проект` в `docs/guides/story-screen-notification.md` (Т-10). По шагам:
1. **Описание:**
   - файл в `UI/<m>/<story>/` (экран двух сторис — `shared/`);
   - запись в `<m>.ui-module.ts`; новый модуль — ещё в `example-ui.set.ts`;
   - имена — в `UI/index.ts` и во вход `packages/example/index.ts`, если их берут тесты пакетов.
2. **Достижимость (UI-07):**
   - действием-переходом (`to`) с экрана сторис приложения и связью `leads` (UI-24), а не входом;
   - вход приложения — только для адреса снаружи: тогда точка CH-02, маршрут PG-02, меню Telegram.
3. **Граница модулей:**
   - в чужой модуль — только на `start` его сторис (UI-03, UI-35, UI-36);
   - модуль, в который ведёт один модуль, — вспомогательный: нужен второй пользователь или сторис переезжает к единственному (UI-37);
   - связи из меню не в счёт.
4. **Код:**
   - `FE/<m>/logic/<story>/<экран>.scode.ts` (зеркало пути) + загрузчик в `<m>-codes.ts`;
   - подмена для тестов — `<M>CodeOverrides`, при нужде — в `ExampleCodeOverrides`.
5. **Представления:**
   - `chat`: `FE/<m>/chat/<story>/<экран>.view.ts` + `<m>-chat.views.ts`;
   - `web`: `FE/<m>/web/…` + `<m>-web.views.ts`;
   - Telegram — только перекрытие, иначе база;
   - текстовые страницы — `packages/web-ui/testing/text-views/` (`<m>-pages.views.ts`, DEBT-UI-42);
   - вход канала модуля — `index.ts`, кирпич для соседей — `public.ts`, кирпич без хозяина — `<канал>-kit`.
6. **Новый модуль — пять сборок:**
   - `runners/example-codes.ts`;
   - `dialog/example-dialog-views.ts`;
   - `tg-bot/example-telegram-views.ts`;
   - `web/example-web-views.ts`;
   - `text-views/example-pages.views.ts`.

   Фильтр `ModuleRegistries.required(app)` повторяется по месту.
7. **Приложения UI:** сторис — в `stories` нужных `*.ui-app.ts`; сторис, на которую ведёт включённая, но в приложение не вошедшая, отрезана (`omits`), ядро её действие не показывает.
8. **Примеры** (`examples`) меряет CH-01 автоматически (`ExampleLimits` в `example-dialog-views.test.ts`); снимок — тест в `runners/<r>/example-*-views.test.ts`, если вид важен.
9. **Проверка — `bun run check`:**
   - `arch:check` проекта (`example-*.arch.test.ts`);
   - `NM-01` (`checks/repo-file-names.test.ts`);
   - UI-06 (конструкторы сборок).

   Тесты состава считают свойства: упавший тест с числом узлов — дефект теста, а не повод вписать новое число.

Ссылки — только на файлы репо и `D-UI-*` (без трека, spec и фаз — `track-references`).

**Б-15. `debt.md`:**
- удалить DEBT-UI-13 (`:43-46`) и DEBT-UI-58 (`:231-235`); где покрыто — Б-4, Б-11, Б-14, строкой в отчёте шага 4 (запись удаляется, «Последний выданный ID» — `DEBT-UI-60`);
- пути «Места»: DEBT-UI-42 (`:177` — `frontend/todo/web/shared/task-{assigned,completed}.view.ts`, Т-13), DEBT-UI-56 (`:222`), DEBT-UI-59 (`:237`) — `frontend/web-kit/{region-controls,hotkey-press}.ts`.

**Б-16. Коммиты** (`check` зелёный перед каждым):
- **A** — тесты состава на свойства (шаг 1); `check`.
- **B** — расширение учебного проекта (шаг 2) + доработка тестов состава по пробе; `check`, `browser`, проба, `example:web`.
- **C** — правила UI-35…37, `section`, `UiSections`, отказ сторис `shared`, тесты на копии, документы, `debt.md` (шаги 3–4); `check`, `browser`.
- **D** — правки ревью.

Правила включаются только в C, после B (расхождение 3).

**Б-17. Номера.** Новые ID: UI-35, UI-36, UI-37 (закреплены в D-UI-119 и `phase-3.md:379-381`). Следующие свободные: `D-UI-122`, `DEBT-UI-61`, `UI-38`, `NM-02`, `GR-UI-08`; в фазе не ожидаются.

**Б-18. Строки `rules.md`.**
- Три строки фазы 3 (`phase-3.md:416-418`) — в раздел «Сторис, переходы, достижимость» (`docs/reference/rules.md:13-24`), после UI-24; тексты нарушений UI-37 — по Т-7.
- В «Ограничения правил» (`:131-178`):
  - **UI-35/UI-36 пропускают цели вне набора** — их называет UI-22; вход приложения UI-36 не ограничивает ([D-UI-119](../decisions.md)).
  - **UI-37 не считает связи из корневых сторис набора** (меню, D-UI-96): модуль, открытый только из меню, — раздел; модуль без сторис — вспомогательный без источников, нарушение.
  - **UI-03** (`:145`) — дописать: «между модулями — вместе с UI-35: общей сторис с экраном чужого модуля нет».

## Шаги

1. **dmg-test-designer (Opus): тесты состава → свойства** (Б-11), на текущем проекте.
   - Все тесты таблицы Б-11 зелёные до расширения.
   - По «Было → станет» тест-дизайнер заранее учитывает, что изменится: новый модуль, действие меню, связь `startWork`, состав `exampleDialog`.
   - Удаления — строкой в «Судьбе тестов».
   - Коммит **A**.
2. **dmg-ui-author (Sonnet): расширение** по Б-1…Б-5, Б-13 и «Было → станет».
   - TDD нового кода: `profile-summary.scode.test.ts` (загрузка по субъекту, `card` → `userCard`, `close` → выход), в `main-menu.scode.test.ts` — тест действия `profile`.
   - **Разрешённые правки тестов:** новые тесты нового кода; импорты перенесённых тестов (`web-kit`, `TV`); снимки по Б-13; `checks/package-manifest.example.test.ts`.
   - Любой другой красный тест — **стоп**: список «файл:строка — почему» в отчёте, тесты не правятся. Оркестратор отдаёт список тест-дизайнеру (Opus) — тот переводит на свойства — и прогон повторяется.
   - В отчёте — все тронутые файлы по точкам регистрации: это вход памятки (Б-14).
   - Sonnet дважды красный по одной причине → Opus.
   - Гейт B → коммит **B**.
3. **dmg-test-designer (Opus): red-тесты** (раздел «Тесты»):
   - `UiSections`, UI-35, UI-36, UI-37, `UiRules`, `section` у провайдера, сторис `shared`;
   - тесты на копии (Б-12) — характеризация, зелёные сразу.

   Red фиксируется в отчёте, без коммита.
4. **Автор пакета (Opus, `general-purpose`): реализация** Б-8…Б-10:
   - помощник сцены (Т-12), если тест-дизайнер его не сделал;
   - `rules.md` (Б-18), §7 и §10 гайда (Б-14), README web (раздел «Документы»), `debt.md` (Б-15).
   - Гейт C → коммит **C**.
5. **dmg-reviewer (Opus):**
   - `git diff -M 2a2da7a..C`;
   - сверка с Б-1…Б-18;
   - тесты состава без литеральных чисел;
   - снимки — только `mainMenu start`;
   - отрицательные проверки («строки нет», «узла нет») падают на мутации;
   - нет слов каналов в `packages/core/src`;
   - критерии приёмки.

   Правки — коммит **D**.

## Было → станет

**Описание (`UI/`):**

| Было | Станет |
|---|---|
| `example-ui.set.ts:12` `[Todo, Users]` | `[Todo, Users, Profile]` |
| `todo/start-work/main-menu.screen.ts:17-32` — `tasks`, `assigned`, `close` | + `profile` → `ProfileSummaryScreenDef` |
| `todo/start-work/start-work.story.ts:25-29` — `leads` plan, finish, followAssigned | + `CheckProfileStoryDef` |
| — | `profile/profile.ui-module.ts`, `profile/check-profile/{check-profile.story,profile-summary.screen}.ts` |
| `index.ts` | + три Def |

**Код модуля (`FE/*/logic`):**

| Было | Станет |
|---|---|
| `FE/todo/chat/shared/task-lines.ts` | `FE/todo/logic/shared/task-lines.ts` (`git mv`) |
| `todo/logic/start-work/main-menu.scode.ts` | + шаг `profile` |
| — | `profile/logic/{index.ts, profile-codes.ts, check-profile/profile-summary.scode.ts(+test)}` |

**Каналы:**

| Было | Станет |
|---|---|
| `users/chat` — `index`, `users-chat.views`, `view-user/user-card.view` | + `public.ts`, `shared/account-status.ts`; `user-card.view` — через кирпич |
| — | `profile/chat/{index.ts, profile-chat.views.ts, check-profile/profile-summary.view.ts}` |
| — | `profile/web/{index.ts, profile-web.views.ts, check-profile/profile-summary.view.ts}` — существующий вид тела (`FE/web-kit/region-model.types.ts:122`), без нового `ScreenBody` |
| `TV/task-lines.ts`; `TV/task-list.view.ts`, `TV/assigned-tasks.view.ts` берут его | файл удалён; `TaskLines` — из `dmg-ui/example` |
| — | `TV/profile-pages.views.ts`, `TV/profile-summary.view.ts` |

**Kit:**

| Было | Станет |
|---|---|
| `R/web/view/{control-ids,hotkey-press,link-click,help-lines,region-controls}` (+types, +tests) | `FE/web-kit/…` (Б-5) |

**Оболочка (`R/`):**

| Было | Станет |
|---|---|
| `example-codes.ts:21` `[todoCodes, usersCodes]` | + `profileCodes()` |
| `dialog/example-dialog-views.ts:12` | + `profileChatViews` |
| `tg-bot/example-telegram-views.ts:16` | + `profileChatViews` |
| `web/example-web-views.ts:15` | + `profileWebViews` |
| `TV/example-pages.views.ts:12` | + `profilePagesViews` |
| `dialog/example-dialog.ui-app.ts:28-34` | + `CheckProfileStoryDef`; JSDoc — «и профиль» |
| `packages/example/index.ts` | + Def профиля, `profileCodes`, `ProfileSummaryScreenCode`, `profileChatViews`, `TaskLines` |

**Граф и правила (`G/`):**

| Было | Станет |
|---|---|
| `uiModule` `props: {}` | `{ section }` (Б-9) |
| `UiRules` — UI-01…27 без 06 | + UI-35, 36, 37 |
| нет | `ui-sections.ts(.types)`, `rules/{module-screens,foreign-target,auxiliary-module}.rule.ts(+test)` |
| сторис `shared` проходит | отказ `UiGraphProvider` (Б-10) |

## Тесты (`describe` и имена — по-русски)

Сцены `packages/core/src` — с нейтральными модулями `tasks`, `people`, `reports`.

**`G/ui-sections.test.ts`, `describe('UiSections — раздел и вспомогательный модуль по связям сторис')`:**
- S-01 модуль со сторис, в которую не ведёт другой модуль, — раздел;
- S-02 в каждую сторис модуля ведёт другой модуль — вспомогательный; источники — модули сторис-источников без повторов;
- S-03 связь из корневой сторис набора не в счёт: модуль, открытый только из меню, — раздел;
- S-04 корневая сторис и ещё один модуль ведут в единственную сторис модуля — вспомогательный с одним источником;
- S-05 связи внутри своего модуля не делают модуль вспомогательным и не идут в источники;
- S-06 модуль без сторис — вспомогательный без источников;
- S-07 связь на сторис вне набора не в счёт;
- S-08 `ofSet` и `ofGraph` на учебном наборе дают одно и то же.

**`G/rules/module-screens.rule.test.ts`, `describe('UI-35: сторис включает только экраны своего модуля')`:**
- R35-1 сторис включает экран другого модуля — строка с сторис, экраном и модулем;
- R35-2 экран вне набора — строки UI-35 нет (её даёт UI-22).

**`G/rules/foreign-target.rule.test.ts`, `describe('UI-36: цель исхода и ссылка уведомления в чужой модуль — только start его сторис')`:**
- R36-1 цель-адрес исхода — экран чужого модуля не `start` — строка с именем исхода;
- R36-2 цель-адрес — `start` сторис чужого модуля — без строки;
- R36-3 ссылка уведомления на экран чужого модуля не `start` — строка;
- R36-4 ссылка на `start` сторис чужого модуля — без строки;
- R36-5 цель своего модуля не `start` — строки UI-36 нет;
- R36-6 вход приложения на экран чужого модуля не `start` — строки UI-36 нет (вход свободен).

**`G/rules/auxiliary-module.rule.test.ts`, `describe('UI-37: во вспомогательный модуль ведут не меньше двух модулей')`:**
- R37-1 в модуль ведёт один модуль — строка с именем источника;
- R37-2 ведут два модуля — без строки;
- R37-3 модуль без сторис — строка «не ведёт ни один модуль».

**`G/ui-rules.test.ts`:** «правила графа по порядку ID: UI-01…UI-27 без UI-06, затем UI-35…UI-37».

**`G/ui-graph-provider.test.ts`:**
- P-01 «модуль — props.section: todo и profile — разделы, users — вспомогательный» (заменяет часть `:323`);
- P-02 в `describe` `:1009` — «сторис shared — отказ сборки: текст называет модуль и папку общих экранов».

**Учебный проект:** `R/dialog/example-dialog.arch.test.ts:21` и `R/web/example-web.arch.test.ts` («нарушений нет») теперь держат и UI-35…37. Это критерий 8: раздел и вспомогательный модуль на образце.

**`R/dialog/example-dialog.arch.layers.test.ts`, `describe('arch:check учебного проекта на копии — слои фронта')`** — критерии 2 и 3:

| ID | Зонд | Импорт | Ждём |
|---|---|---|---|
| K-01 | описание → реализация: `src/platform/ui/profile/check-profile/probe.ts` | `../../../frontend/profile/logic` | UI-28 |
| K-02 | `logic` → чужой `logic`: `src/frontend/profile/logic/check-profile/probe.ts` | `../../../users/logic` | UI-30 |
| K-03 | канал → внутренности чужого модуля: `src/frontend/profile/chat/check-profile/probe.ts` | `../../../users/chat/shared/account-status` | UI-32 «мимо public.ts» |
| K-04 | канал → чужой `logic` | `../../../users/logic` | UI-31 |
| K-05 | канал → другой канал | `../../web` | UI-31 |
| K-06 | `kit` → модуль: `src/frontend/web-kit/probe.ts` | `../todo/web` | UI-33 |
| K-07 | раннер → реестр мимо входа: `src/runners/dialog/probe.ts` | `../../frontend/todo/chat/todo-chat.views` и `../../frontend/users/chat/public` | UI-34 ×2 |
| K-08 | K-03 + реестр с записью «Правило: UI-32» | — | строк нет, ARC-12 молчит (критерий 3) |

«Фронт ↔ бэк» — расхождение 6.

## Судьба тестов (TST-08)

| Тест | Судьба | Что защищал → где покрыто |
|---|---|---|
| `ui-graph-provider.test.ts:105` | слить в `:65` | по узлу на Def по виду → новый `:65` (множество id и видов из Def) |
| `ui-graph-provider.test.ts:65` — проверка порядка | удалить часть | канонический порядок → `Graph` `dmg-core` (`graph.ts:31`) и его тесты |
| `ui-graph-provider.test.ts:436` | удалить счёт | нет лишних и повторных рёбер → `:579`, `:599` + свойство уникальности (Б-11) + списки по видам из Def |
| `ui-graph-provider.test.ts:664` | убрать число | число действий → `:65` |
| прочие строки Б-11 | переписать | — |
| тесты `R/web/view/{control-ids,hotkey-press,link-click,help-lines,region-controls}.test.ts` | перенести с файлом (`git mv`) | — |
| `G/ui-layers.test.ts:414` (UI-32 с записью, мини-проект) и K-08 | оставить оба | мини-проект — объявление поставщика на нейтральных каналах; копия — образец проекта (№13) |

Ожидаемые числа относительно 5389 / 266:
- A — около −3…−5 (слияния), файлов ±0;
- B — около +4, файлов +1 (`profile-summary.scode.test.ts`);
- C — около +25…+30, файлов +5 (`ui-sections`, три правила, копия).

Рост без нового поведения объясняется в отчёте.

## Сохраняемое поведение

- **Снимки:**
  - меняется только `mainMenu start` в двух файлах (Б-13);
  - `example-telegram-preview.test.ts.snap` без изменений;
  - новых `.snap` нет.
- **Тексты:**
  - карточка пользователя в беседе — прежние строки (кирпич отдаёт тот же текст);
  - тексты, кнопки и исходы существующих сторис не меняются.
- **Страницы, урезанное и оконное приложения:**
  - меню без «Мой профиль» (отрезано составом);
  - DOM и `browser` 43/9 без изменений;
  - маршруты и входы прежние.
- **Новое поведение:** в `exampleDialog` и в боте Telegram у меню — «Мой профиль» → профиль → «Карточка пользователя» → `userCard`.
- **Граф:**
  - новые узлы `exampleUi/profile/*`, свойство `section`;
  - список видов рёбер (`ui-graph-provider.test.ts:156`) прежний.
- **CH-01:** примеры профиля меряет `ExampleLimits` (`example-dialog-views.test.ts`); E-01 и E-02 не вырождены.
- **Тесты, закрепляющие состав:**
  - `G/ui-rules.test.ts:8` (список ID правил);
  - `checks/package-manifest.example.test.ts` (имена входа);
  - `checks/rule-catalog.test.ts` (строки `rules.md` ↔ `readonly id`);
  - `checks/repo-file-names.test.ts` (`NM-01` на новых файлах);
  - `checks/docs-links.test.ts`;
  - `checks/channel-word-scanner.test.ts:128` (ноль на `packages/core/src`);
  - `checks/track-references.test.ts`.
- **Вне границ:** u7-school (`scripts/ui-file-names.test.ts`, граф `scripts/open-school.graph.ts`) — при подъёме тега.

## Внешние зависимости

- **`dmg-core` `4fb9e13`, без правок:**
  - `GraphRule`, `Graph` (`nodes`, `edges`, `outgoing`, `incoming`, `node().parent`), `GraphId`;
  - `ArchChecker`, `ArchApp.debt` (`C-DEBT`), `useTempDir`, `ExampleAppDef`, `GetUserUcDef`.
- **`dmg-ui`:**
  - `UiGraphReader`, `UiIds`, `UiNodes`, `UiLayers`, `UiScene`, `ArchReport`, `ModuleRegistries.required`;
  - `AppCodeLoaders`/`AppChatViews`/`AppPageViews`/`AppExampleViews`, `ChatViews.of`, `PageViews.of`, `ScreenPresenter`, `PagePresenter`, `ExampleScreenView`.
- **u7-school** (чтение, вне фазы): в `ui/open-school/src` нет `leads`. UI-37 там молчит, если у каждого модуля есть сторис; UI-35/36 и `section` придут при подъёме тега (фаза 10, треки 3–4).

## Правила (ID)

- UI-35, UI-36, UI-37 (новые);
- UI-03, UI-05, UI-07, UI-22, UI-23, UI-24 (стыки, Б-8);
- UI-06 (сборки), UI-28…UI-34 (слои, копия), UI-32 + ARC-12 (отступление);
- CH-01, CH-02, PG-02;
- NM-01;
- ARC-13, ARC-16 (`dmg-core`);
- CODE-02, CODE-04, TST-05, TST-08, TST-09;
- D-100 (ChannelWordScanner);
- D-UI-96, D-UI-119, D-UI-120, D-UI-121.

## Документы

**В фазе 8:**
- `docs/reference/rules.md` — строки UI-35…37, ограничения UI-35/36, UI-37, правка UI-03 (Б-18);
- `docs/guides/story-screen-notification.md`:
  - §7 (`:140`): в «Сторис:» + UI-35, UI-36; строка «Модуль: UI-37 (≥2 пользователя у вспомогательного)»;
  - новый §10 — памятка (Б-14);
- `packages/example/src/runners/web/README.md:59` «Раскладка каталога»: «`view/` — модели и жесты оболочки, завязанные на экраны примера; помощники без хозяина (идентификаторы разметки, клавиша поля, щелчок ссылки, справка, формы) — `frontend/web-kit/`»;
- `debt.md` — Б-15.

**Не затронуто:**
- `decisions.md`: D-UI-119 уже описывает правила, `section` и отказ `shared`, D-UI-120 — `public.ts`;
- концепт, `naming.md`, остальные гайды, `README.md`, `llms.txt` — фаза 9.

## Что берут следующие фазы

- **9:**
  - концепт — раздел и вспомогательный модуль, `section`, UI-35…37 в «Почему так»;
  - `naming.md` — дерево с `profile`, точки регистрации по памятке Б-14 (снять разрыв «Точка регистрации» §1);
  - устаревший §9 `story-screen-notification.md:157` (`ExamplePagesArch` из `dmg-ui/web-ui/testing`, `ExampleDialogArch` из `dmg-ui/chat-ui/testing`);
  - «Что сломано в `0.6.0`»: UI-35…37, `section`, сторис `shared`, пути помощников web и `TaskLines` во входе `dmg-ui/example`;
  - MCP и документация по графу — кто читает `section`;
  - ссылка на памятку из `README.md`/`llms.txt`.
- **10:** при подъёме тега в u7-school — UI-35…37 и `section` на графе `open-school`; строка для треков 3–4.

## Вопросы

**Стратегических нет:** формат и API — в D-UI-119…D-UI-121, spec и решениях фазы 3.

**Тактические** (оркестратор решает сам; рекомендации уже в Б-):
- **Т-1. Второй раздел.** A: `profile` на `getUser`, связь в `viewUser`. B: сводка задач на `listTasks` с переходом на карточку владельца. Рекомендую A: свой экран на тех же UC и кирпич чужого модуля (D-UI-120) — ровно форма «часть данных — карточка».
- **Т-2. Где показать раздел.** A: только `exampleDialog` (беседа, Telegram), в страницах и урезанном — отрезан. B: во всех приложениях с меню. Рекомендую A: В-1; DOM и браузер не меняются; заодно `required(app)` отбирает модули на втором разделе.
- **Т-3. Вход в раздел.** A: действие меню и `startWork.leads`. B: новый вход приложения. Рекомендую A: вход тянет CH-02, PG-02, меню Telegram; по D-UI-119 раздел открывается из меню.
- **Т-4. Место кирпича.** A: `users/chat/shared/account-status.ts`. B: `users/chat/view-user/`. Рекомендую A: общее модуля в канале, как `task-lines` фазы 7.
- **Т-5. Что в `web-kit`.** A: по критерию «без хозяина и без оболочки» — 13 файлов. B: всё, что чисто по импортам (+ `drag-payload`, `expected`, `example-gestures`, `example-step-place`, `body-freeze`; тест жестов остаётся в раннере). C: ничего (kit уже показан). Рекомендую A: `kit` — кирпичи без хозяина (D-UI-120).
- **Т-6. Алгоритм раздела.** A: один `UiSections`, два входа (Def → `section`, граф → UI-37). B: правило берёт набор в конструкторе, как UI-20. C: правило читает `section` и считает источники само. Рекомендую A: одно место логики, правила читают граф.
- **Т-7. Текст UI-37.** A: два текста — с именем источника и «не ведёт ни один модуль». B: текст фазы 3 `<n> модуль`. Рекомендую A: с источником нарушение сразу действенно, нет «0 модуль».
- **Т-8. Сторис `shared`.** A: отказ сборки поставщика в фазе 8. B: править D-UI-119 до «только NM-01». Рекомендую A: дёшево, NM-01 видит имя файла, а не `name` Def.
- **Т-9. Порядок.** A: свойства → расширение → правила (A, B, C). B: расширение и тесты состава одним шагом по пробе. Рекомендую A: шаг B мерит закрытие DEBT-UI-58 — расширение без правки чужих тестов.
- **Т-10. Место памятки.** A: `story-screen-notification.md` §10. B: `naming.md` (фаза 9). C: README `packages/example`. Рекомендую A: гайд видов; в фазе 9 на него сошлётся `naming.md`.
- **Т-11. Тест на копии.** A: `example-dialog.arch.layers.test.ts`, копия один раз на файл, зонд на тест. B: копия на каждый тест. Рекомендую A: время.
- **Т-12. Многомодульная сцена.** A: помощник в `packages/core/testing/ui-arch.ts` (модули с заполненными текстами), если сборка нужна ≥3 раз. B: тесты собирают `UiModuleDef`/`UiSetDef` сами и зовут `UiScene.appOf`. Рекомендую A при повторе, иначе B.
- **Т-13. Устаревшие пути DEBT-UI-42.** A: поправить сейчас (`debt.md` уже правится). B: фаза 9. Рекомендую A.
- **Т-14. Снимок `profileSummary`.** A: не добавлять. B: добавить запись в `example-dialog-views.test.ts`. Рекомендую A: CH-01, E-01 и `arch:check` держат форму; снимок повторил бы `userCard`.

## Критерии приёмки

1. `bun run check` и `bun run browser` зелёные (browser 43/9); `example:tg:probe` и `example:web` стартуют.
2. Именованные тесты:
   - S-01…S-08, R35-1…2, R36-1…6, R37-1…3, P-01, P-02 — критерий 6;
   - K-01…K-07 — критерий 2;
   - K-08 и `ui-layers.test.ts:414` — критерий 3;
   - «фронт ↔ бэк» — ссылкой на `ui-layers.test.ts:369-405`.
3. Граф учебного проекта: `section` — `todo`, `profile` = `true`, `users` = `false`. `ExampleDialogArch` и `ExampleWebArch` без нарушений, в том числе UI-35…37 (критерий 8).
4. В тестах таблицы Б-11 нет литеральных чисел состава: `rg -n "toHaveLength\((7|19|35|50)\)|uiModule: 2|ровно пять|'todo',\s*'users'\]" packages` — пусто или только в тестах, не связанных с учебным набором (каждое оставшееся объяснено в отчёте).
5. Коммит B правит тесты только по «Разрешённым правкам шага 2»: `git diff --stat A..B -- '*.test.ts' '*.snap'` ⊆ этого списка.
6. Снимки: `git diff --stat 2a2da7a.. -- '**/*.snap'` — два файла, в diff только записи `mainMenu start`; новых `.snap` нет.
7. `TaskLines` — один: `rg -l "class TaskLines" packages` → `FE/todo/logic/shared/task-lines.ts`.
8. `rg "dmg-ui/example" packages/example` пусто; `rg "dmg-ui/example" packages/*/src -g '!*.test.ts'` пусто.
9. В `debt.md` нет DEBT-UI-13 и DEBT-UI-58; «Последний выданный ID» — `DEBT-UI-60`; пути DEBT-UI-42, -56, -59 существуют.
10. В `rules.md` есть строки UI-35…37; `RuleCatalog`, `docs-links`, `track-references`, `ChannelWordScanner` зелёные.
11. Коммиты A, B, C (+D) раздельные; коммит u7-school — с SHA `dmg-ui`; `dmg-core` не меняется.
12. «Судьба тестов»: у каждого удаления — строка «что защищал → где покрыто»; числа объяснены относительно 5389/266.

## Решения оркестратора

- Стратегических вопросов нет; Т-1…Т-14 → A (Автопилот, тактика).
- Шаг 2 — проба DEBT-UI-58: красный тест вне «Разрешённых правок шага 2» возвращается тест-дизайнеру (Opus), не правится автором UI.
- Фазе 9 — дополнительно: устаревший §9 `story-screen-notification.md`, «Что сломано» для UI-35…37, `section`, сторис `shared`, кто читает `section`.

## Отчёты

### Шаг 1 — тесты состава на свойства (`dmg-test-designer`, Opus) — коммит A `dmg-ui@ce9db6f`

- 15 файлов: таблица Б-11 + сверх неё `acceptance/channels-story.test.ts` (подписи меню из Def; справка — по беседе `ExampleTrimmedUiAppDef`), `conversation-show.test.ts`, `telegram-messenger.test.ts:1069`, `page-graph-provider.url-rules.test.ts:546,558`, `main-menu.scode.test.ts:18`.
- Проба шага 2 в копии (модуль `profile`, действие меню, `leads`, пять сборок): без правки — 54 красных, с правкой — 3, все разрешённые (`package-manifest.example.test.ts`, два снимка `mainMenu start`).
- TST-08: `ui-graph-provider` `:65` + `:105` слиты (−1; порядок → `GraphId.compare` `dmg-core`); `:436` «50 рёбер» удалён (−1; повтор → `UiEdges.list()`, `:579`, `:599`, `duplicate-edge` `dmg-core`; лишние → точные `includes`/`leads`/`entry`/`omits` из Def); `:664` переписан; `:323` оставлен до P-01. Свойство «рёбра уникальны» не добавлено: мутация его не ловит (повтор отсекают раньше).
- Мутации отрицательных проверок — 10, каждая роняет свой тест.
- Отклонения (приняты): у `AppCodeLoaders` и `AppPageViews` нет `registries()` — сцена `PairUiSetDef` и сами сборки примера; `ui-app.fixture.ts` без правки (`ExampleMenuStubUiAppDef` будет отрезать `checkProfile`); остаток критерия 4 — `page-host.test.ts:610` (отказы подписок), `app-code-loaders.test.ts:208,227` (фиксированные приложения); перечень Б-5 — 12 файлов, не 13.
- Шагу 2: JSDoc `runners/web/example-pages.ui-app.ts` («те же сторис, что в диалоге») станет неверным.
- Гейт оркестратора: `check` 5387 / 0 / 266 (−2 — слияние и удаление).

### Шаг 2 — расширение (`dmg-ui-author`, Sonnet) — коммит B `dmg-ui@2154ecf`

- Проба DEBT-UI-58 пройдена: красных вне «Разрешённых правок» нет; тесты в diff — `package-manifest.example.test.ts`, `main-menu.scode.test.ts` (+2), импорты `help-lines.test.ts`, `region-controls.test.ts`; снимки — два, только `mainMenu start`.
- Решение автора (принято): профиль `params: {}`, субъект в `load` (без субъекта — дефект); действие `profile` у меню скрыто без субъекта → `MainMenuScreenCode` = `ScreenCode<Menu, ExampleUser>`.
- Точки регистрации (вход памятки Б-14): описание — `profile/{profile.ui-module, check-profile/*}`, `example-ui.set.ts`, `main-menu.screen.ts`, `start-work.story.ts`, `platform/ui/index.ts`; код — `profile/logic/{index, profile-codes(.types), check-profile/profile-summary.scode(+test)}`, `main-menu.scode.ts`; каналы — `profile/{chat,web}/{index, profile-*.views, check-profile/profile-summary.view}`, `users/chat/{public.ts, shared/account-status.ts}`; kit — 12 файлов `git mv` в `web-kit`; сборки — `example-codes.ts(.types)`, `dialog/example-dialog-views.ts`, `tg-bot/example-telegram-views.ts`, `web/example-web-views.ts`, `TV/example-pages.views.ts`; `TV/profile-{pages.views,summary.view}.ts`; приложения — `example-dialog.ui-app.ts`, JSDoc `example-pages.ui-app.ts`; вход `packages/example/index.ts`.
- Отклонения: README web и `debt.md` — в шаг 4; синтетический путь `ui-file-names.test.ts:227` не менялся.
- Гейт оркестратора: `check` 5394 / 0 / 267 (+7, +1 файл — новый код); `browser` 43/9; `example:tg:probe` — строка использования, код 1; `example:web` — «Готов:».

### Шаг 3 — red-тесты UI-35…37 (`dmg-test-designer`, Opus) — в коммите C

- Новые: `G/ui-sections.test.ts` (S-01…S-08), `G/rules/{module-screens,foreign-target,auxiliary-module}.rule.test.ts` (R35-1…2, R36-1…6, R37-1…3), `R/dialog/example-dialog.arch.layers.test.ts` (K-01…K-08); правлены `ui-rules.test.ts`, `ui-graph-provider.test.ts` (P-01, P-02; ожидание `{}` у модуля снято → P-01); помощник сцены `UiSetScene` (`packages/core/testing/ui-arch.ts`, 4 файла, 13 сцен).
- Red (оркестратор): 5406 pass / 10 fail / 272 файла — NM-01 (нет файлов рядом), P-01, P-02, загрузка `ui-sections.test.ts`, UiRules, R35-1, R36-1, R36-3, R37-1, R37-3; отрицательные — зелёные вхолостую, держат мутации; 8 мутаций `UiSections` на черновике — каждая роняет свой тест.
- K-01…K-08 зелёные сразу (характеризация); K-08 не вхолостую (K-03 без реестра — UI-32).
- Отклонения (приняты): K-01 — путь `../../../../frontend/profile/logic` (в брифе на уровень меньше); `TempDir.create`/`dispose` в `beforeAll`/`afterAll` вместо `useTempDir` (копия одна на файл, Т-11); `report.code` не проверяется — UI-11 горит в любой сцене.
- Удалённых тестов нет; ожидание после реализации — 5423 / 272.

### Шаг 4 — реализация (автор пакета, Opus) — коммит C `dmg-ui@502bb48`

- `UiSections` (`ui-sections.ts(.types)`) — одно место алгоритма, `ofSet`/`ofGraph`; помощники `UiGraphReader.moduleOf`, `moduleStarts`, `sectionStories`; `section` — схема, тип `UiModuleProps`, `UiNodes`, описание вида; правила `ModuleScreensRule` (UI-35), `ForeignTargetRule` (UI-36), `AuxiliaryModuleRule` (UI-37) в `UiRules` после `UnsupportedFieldKindRule`; `UiGraphProvider.verifyStoryNames` — отказ сторис `shared`.
- Документы: `rules.md` (UI-35…37, ограничения, UI-03), `story-screen-notification.md` §7 и §10 (памятка, точки регистрации сверены с деревом), README web, `debt.md` (DEBT-UI-13, -58 удалены; пути -42, -56, -59).
- Отклонения (приняты): у `UiSections` нет входа «id модулей» (не нужен алгоритму); строки UI-35…37 в `rules.md` — после UI-25 (порядок ID); UI-36 читает исходы из `props.outcomes[].after` (даёт имя исхода); фраза JSDoc переписана из-за ложного срабатывания CoreImportScanner (текст `` `from` … `start` `` в комментарии принят за импорт) — находка для ревью.
- В фазу 9: `decisions.md:166` (D-UI-13) — «27 правил, UI-01…UI-27».
- Гейт оркестратора: `check` 5423 / 0 / 272 (+29, +5 файлов — сценарии шага 3); `browser` 43/9.

### Ревью (`dmg-reviewer`, Opus), `2a2da7a..502bb48`; правки — `dmg-ui@20782bf`

- `error` нет. Чек-лист 1–11 сходится: тесты B — только разрешённые; снимки — два, только `mainMenu start`; чисел состава в тестах нет (кроме принятого `page-host.test.ts:610`); 10 мутаций отрицательных проверок — каждая роняет свой тест; одно место алгоритма — `UiSections`; ссылок на трек нет.
- `warning`:
  1. дыра в определении раздела (D-UI-119): внутренняя сторис без чужого входа делала модуль разделом, UI-37 обходился → вопрос `q_uhfueaff6u`, Нурболат — A: раздел — есть сторис, в которую ведут только корневые сторис или никто; вход своей сторис не в счёт. D-UI-119 уточнён на месте, `rules.md`, памятка; S-05 переписан на обход, S-09 — цикл своих сторис (вспомогательный без источников; недостижимость — UI-07);
  2. `checks/module-specifiers.ts:6-7` берёт спецификаторы из комментариев и строк (общий класс `CoreImportScanner`, `PackageDirections`, `ExampleZoneScanner`; ложный красный, нарушений не пропускает) → `DEBT-UI-61`, код `checks/` не правился;
  3. памятка без `checks/package-manifest.example.test.ts` → дописано.
- `nit` (все приняты): JSDoc `UiSections` ≤6 строк; UI-37 «тот же признак, что `section`»; `SHARED_FOLDER` — `packages/core/src/graph/ui-graph-provider.const.ts`, `testing` берёт оттуда (копия в `ui-file-names.const.ts` удалена); `D-UI-119` в шапки юнитов; JSDoc `ui-rules.ts`; имя теста `profile-summary.scode.test.ts`; `moduleStarts` → `ReadonlySet`; памятка — образец уведомления и `shared/` — `todo`, `<экран>.view.ts` текстовых страниц.
- Дублей вне границ нет. Кандидаты в машинную проверку: CODE-04 (JSDoc > 6 строк без `@see`), существование путей в код-спанах памятки, тест `ModuleSpecifiers` на комментарии.
- Гейт оркестратора: `check` 5424 / 0 / 272; `browser` 43/9.
- Числа фазы относительно 5389/266: A −2 (слияние, удаление счёта рёбер) → 5387/266; B +7, +1 файл (новый код) → 5394/267; C +29, +5 файлов (S, R35–37, P-01/02, K) → 5423/272; D +1 (S-09) → 5424/272. Удалённые тесты (TST-08) — в отчёте шага 1.
