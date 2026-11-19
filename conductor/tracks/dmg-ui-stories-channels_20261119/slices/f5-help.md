# Бриф среза: `dmg-ui/f5-help` (Ф5 трека `dmg-ui-stories-channels`)

Черновик — `dmg-tech-lead` (Sonnet, `high`), 2026-11-20; принят orchestrator без правок по существу. Репо `~/dev/tools/dmg/dmg-ui`, HEAD `83d56a3` (check 5258 / 22 / 248, `browser` 34/0 в 7 файлах). Закрывает ФР-4, ФР-6, ФР-7; критерии 2, 4.

**Спайк (репо не тронуто).** Копия `git archive HEAD` в каталоге сессии (`node_modules` — ссылкой на репо). База воспроизведена: 5258 / 0 / 22 снимка.

| Вариант | Красных | Файлов | Снимков из 22 | Решение |
|---|---|---|---|---|
| S0. Только подсказка двери в виде (`StoryDoors` + `AppReach`) и `hint` в учебном наборе (экраны `mainMenu`, `assignedTasks`, сторис `followAssigned`, `viewUser`) | 0 | 0 | 0 | шаг пути, не вариант |
| S1. S0 + `ScreenHelp` (вход ядра) + сигнал беседы `help` + `/help` зарезервирован в Telegram + `help?` в `RegionModel` примера + подсказки дверей в меню учебной беседы | 5 | 2 | 0 | принят |
| S2. S1, но `/help` не резервируется (замерено без проверки таблицы точек) | 1 | 1 | 0 | отвергнут (решение 7) |

Красные S1:
- `checks/package-manifest.test.ts:80-109` — состав входа `dmg-ui` (+`ScreenHelp`);
- `packages/tg-bot/src/graph/rules/telegram-reserved.rule.test.ts:19-31` — `test.each` ×4 («занята беседой (cancel, back)» → «(cancel, back, help)»).

`tsc` (корень и `examples/web`) зелёный. Сканеры слов канала проходят. Подсказки в меню учебной беседы и `help?` в модели области красных не добавляют. Примеры вывода справки (на спайке): меню «Начать работу» — `items: [Закрыть]`, `leads: [Мои задачи, Назначенные мне — «Смотрите, что вам поручили…»]`; «Мои задачи» — `items` с «Выполнить выбранные — Отметьте открытые задачи», `leads` пуст; общая — корень «Начать работу».

## Расхождения spec/плана с кодом

1. **План: «Реализация — ядро, `chat-ui`, `tg-bot`, `web-ui`».** `web-ui/src` не меняется.
   - `PageClient` уже получает `app` (`examples/web/src/client/example-page.ts:62`), а вид области — `PageViewState.view` (`InstanceView`).
   - `ScreenHelp` ядра строится из `(app, view)`; второго места содержания не нужно.
   - Модель справки страницы — в `examples/web/src/view/` (`RegionFrame`), как причина и поле в Ф4.
2. **Spec ФР-4 «hint сторис видна на двери».** Сегодня подсказку сторис не видит ни вид, ни канал.
   - `InstanceView.hint` — экран (`instance-views.ts:58-64`); `ActionView.hint` и `LocalView.hint` — действия (`screen-unit.ts:206, 219`; `outcome.types.ts:54, 63, 77`).
   - `hint` сторис есть только в Def, в `StoryBranch` и графе (`story-def.ts:33`, `story-tree.ts:81`, `ui-nodes.ts:83`).
   - Ни один канал не читает `hint` экрана, действия или сторис: читаются только подсказки полей (`conversation-replies.ts:303`, `page-form-model.ts:99`, `region-controls.ts:115`). Справка — первый потребитель.
3. **Spec «Уточнено по коду» ФР-6: «резерв `/help` меняет закреплённые составы (TG-04)».** Сверка:
   - состав: `RESERVED_COMMANDS = ['cancel', 'back']` (`telegram-entries.const.ts:29`); приём — `telegram-signals.ts:156-161`; правило — `telegram-reserved.rule.ts:8-31`;
   - закрепляют состав 4 случая `telegram-reserved.rule.test.ts:19-31`; `telegram-signals.test.ts:88, 287, 301-325` закрепляют `cancel`/`back` и не краснеют (новый `case` их не задевает);
   - `RESERVED_COMMANDS` из `tg-bot` не экспортируется (`tg-bot/src/index.ts:31` экспортирует только `TELEGRAM_VIA`).
   - Вне границ состав не закреплён нигде (grep по `*.test.ts`).
4. **Spec «`/help` по живому экрану … что делают доступные действия — по `hint`».** `hint` у действий учебного набора есть только у `taskList.jumpTo` (`task-list.screen.ts:88`); у экранов — только у `taskList` (`:26`); у сторис — только у `startWork` (`start-work.story.ts:12`). У `mainMenu`, `assignedTasks`, `followAssigned`, `viewUser` подсказок нет.
5. **Spec ФР-6 «без живого экрана — корни приложения».** `StoryTree.roots()` есть (`story-tree.ts:39`), но у корня может быть `access` (`StoryBranch.access`), а ядро доступность сторис не вычисляет (D-UI-94, DEBT-UI-53) — решение 3.
6. **Spec ФР-7 «кнопка справки с тем же содержанием».** У страницы три области (`main`, `side`, `modal`), общей шапки с «экраном» нет. Справка — по области (решение 8).
7. **План: «тесты состава (TG-04)».** Фактически красных пять: четыре TG-04 и состав входа ядра. Составы `chat-ui`, `web-ui`, `tg-bot` не меняются (`package-manifest.chat-ui|web-ui|testing.test.ts` зелёные, новых экспортов в них нет).

## Границы

Репо `dmg-ui`. u7-school — только `conductor/`.

**Создаётся:**
- `packages/core/src/manifest/story-doors.ts` (+ `.test.ts`) — какие сторис приложения открывает действие экрана («дверь»);
- `packages/core/src/runtime/screen-help.ts`, `screen-help.types.ts` (+ `screen-help.test.ts`) — содержание справки;
- `packages/core/src/runtime/door-hint.test.ts` — подсказка двери в виде экземпляра;
- `packages/chat-ui/src/view/help-text.ts` (+ `.test.ts`) — текст справки беседы по `HelpSheet`;
- `packages/chat-ui/src/conversation/conversation-help.test.ts`;
- `packages/tg-bot/testing/telegram-help.story.test.ts`;
- `examples/web/src/view/help-lines.ts` (+ `.test.ts`) — `HelpSheet` → модель справки области;
- `browser/example-web-help.browser.test.ts`.

**Меняется, ядро (`packages/core`):**
- `src/manifest/app-reach.ts` — держит `StoryDoors` (поле `doors`; без приложения — нет);
- `src/runtime/instance-views.ts` — `ActionView.hint` двери без своей подсказки получает `hint` сторис-цели;
- `src/index.ts` — вход: `ScreenHelp`, типы `HelpSheet`, `HelpItem`;
- учебный набор: `testing/example/todo/main-menu.screen.ts`, `assigned-tasks.screen.ts`, `follow-assigned.story.ts`, `testing/example/users/view-user.story.ts` (только поле `hint`);
- `testing/ui-runtime-fixture.ts` — третий необязательный параметр `RuntimeKit` (приложение); прежние вызовы без изменений.

**Меняется, `chat-ui`:**
- `src/conversation/conversation.types.ts` — вид сигнала `help`;
- `src/conversation/conversation.ts` — `case 'help'` в `handle`; `ScreenHelp` создаётся один раз в конструкторе (как `ScreenComposer`);
- `src/conversation/conversation.const.ts` — `HELP_TEXTS`;
- `testing/example/main-menu.view.ts` — подсказки дверей строками (одна правка, красных нет).

**Меняется, `tg-bot`:**
- `src/updates/telegram-signals.ts` — `case 'help'` + комментарий метода; `src/entries/telegram-entries.const.ts` — `RESERVED_COMMANDS`;
- `src/graph/rules/telegram-reserved.rule.ts` — комментарий.

**Меняется, `examples/web`:**
- `src/view/`: `region-model.types.ts` (`HelpModel`, `RegionModel.help?`), `region-frame.ts`, `control-ids.ts` (`sheet`), `view-texts.const.ts` (`HELP_TEXTS`);
- `src/client/`: `region-dom.ts`, `client-texts.const.ts`, `app.css`;
- `README.md` — группа «И»; тесты: `src/view/region-frame.test.ts`, `src/view/control-ids.test.ts`, `src/readme.test.ts`.

**Меняется, прочее:**
- `acceptance/channels-story.test.ts` — сценарий 7 (добавление) и строка шапки; `acceptance/support/dialog-person.ts` (метод `help()`), `support/page-tab.ts` — по нужде;
- тесты: `checks/package-manifest.test.ts`, `packages/core/src/graph/ui-graph-provider.test.ts` (добавление), `packages/core/testing/example/todo/main-menu.test.ts` (добавление), `packages/tg-bot/src/graph/rules/telegram-reserved.rule.test.ts`, `packages/tg-bot/src/updates/telegram-signals.test.ts` (новый `describe`, старые не править);
- документы — по разделу «Документы».

**Не трогать:**
- `packages/web-ui/src`; `ChatViews`, `ScreenComposer`, `ConversationOutput`, `ConversationScreens` (нужны только вызовы существующих методов);
- `exports`, `package.json`, `bun.lock`; сканеры `checks/`;
- `TelegramMenu` и `setMyCommands` (открытый вопрос Q1);
- `examples/tg-bot` (README, чек-лист, `/help` в примере — Ф6);
- переименование листания (Ф6); `discussion.md` — «Справка» снимается в Ф7;
- `docs/guides/telegram.md` § про меню команд — только строка про `help` (см. «Документы»).

**Слова в коде и комментариях.** В `packages/core/src` сканер запрещает слова канала (кнопка, сообщение, страница, чат, бот, page, button, url…): `ScreenHelp` и `StoryDoors` пишутся без них. В `chat-ui/src` — `Telegram`, `клавиатура`, `keyboard`, `markup`, `tg`; во всех трёх каналах `ChannelDecisionScanner` — `Policy`, `denyMessage`, `hasRole`, `ReadonlyAr`, `DomainRuleDef`, `.evaluate(`. Слов трека («Ф5», «ФР-», «бриф», «критерий N») в `docs packages examples browser` нет (`track-references.test.ts`).

## Решения брифа

**1. Содержание справки — класс `ScreenHelp` в ядре (`runtime/screen-help.ts`); данные, не текст.**
- API: `new ScreenHelp(app)`, `of(view: InstanceView): HelpSheet`, `general(): HelpSheet`. Субъекта и Policy не принимает: работает только по виду.
- `HelpSheet = { title; hint?; items: HelpItem[]; leads: HelpItem[] }`, `HelpItem = { name; label; hint?; disabled? }` — `disabled` несёт причину из вида; у доступного ключа нет.
- Состав:
  - `title` — подпись экрана из Def (`UiIds.findScreen`), у общей — подпись приложения;
  - `hint` — `InstanceView.hint`;
  - `items` — действия, затем локальные: доступные и отключённые (с причиной), кроме дверей;
  - `leads` — двери: доступные действия-переходы в сторис приложения (решение 2).
- Отключённая дверь остаётся в `items` с причиной.
- Текст — только `hint`; `description` и `goal` не читаются.
- Скрытое в справку не попадает по построению: его нет в виде (D-UI-98). Отрезанное составом приложения тоже (`AppReach`).
- Отвергнуто:
  - текст справки в ядре — нейтральность к каналу (D-UI-100) и слова канала;
  - класс на канал — три копии решения «что в справке» разойдутся;
  - `description` как источник — он для программиста (spec ФР-6);
  - отключённые без причины — причину человек уже видит нажатием (D-UI-105), справка её не сочиняет.

**2. Дверь и подсказка двери (ФР-4) — класс `StoryDoors` (`manifest/story-doors.ts`), одно решение для вида и справки.**
- Дверь экрана `S`: действие без `uc`, у которого среди `to` (кроме `S`) есть `start` сторис `L`, где `L ∈ app.stories` и `L` — в `leads()` сторис `P ∈ app.stories` с `S ∈ P.screens`. Сторис вне приложения и переход на свой экран дверью не считаются.
- `ActionView.hint` у двери без своего `hint` — `hint` сторис-цели, **если сторис-цель ровно одна** и у неё есть `hint`. Своя подсказка действия побеждает. Две и более сторис-цели (общий `start`, как у «Планирования» и «Выполнения» на `taskList`) — подсказки нет; автор пишет `hint` у действия.
- Сборка — `InstanceViews.ready` через `AppReach.doors`; без приложения (`ScreenPreview`, исполнитель без приложения) подстановки нет.
- Меню остаётся кодом экрана; доступность сторис ядро не вычисляет: дверь, скрытая кодом экрана, в виде нет — значит, нет и её подсказки (DEBT-UI-53).
- Граф не меняется: подстановка — на уровне вида, не Def.
- Отвергнуто:
  - автор дублирует `hint` в действии — расхождение действия и сторис;
  - «первая сторис с подсказкой» при нескольких целях — подсказка описывала бы другую сторис;
  - канал читает `StoryTree` сам — три решения вместо одного.

**3. Общая справка (без живого экрана) — корни `StoryTree.roots()` без `access`.**
- `leads` = `{ name: story.name, label: story.label, hint? }`; `items` пуст; `title` — подпись приложения.
- Сторис с объявленным `access` в общей справке не называются: доступность сторис ядро не вычисляет, «скрытого в справке нет» (НФТ spec). Переиграть — когда ядро вычислит доступ сторис (DEBT-UI-53, запись «Место/Суть» дополнить).
- Отвергнуто:
  - все корни — назвали бы сторис, которой у человека нет;
  - входы приложения (`entries`) — у них нет `hint`, а `description` — для программиста.

**4. Сигнал беседы — вид `help` в `ConversationSignal`, как `back` и `cancel`.**
- Мессенджер переводит свою команду в сигнал; беседа текст команд не разбирает.
- `Conversation.handle`, `case 'help'`, после проверки `wake` (как у `back`):
  - живой экран есть — `ScreenHelp.of(view живого экрана)`;
  - нет (после `release` выхода или до первого входа) — `general()`.
- Ответ — **заметка** `ConversationOutput.note(HelpText.of(sheet))`: новое сообщение без вариантов, вне живого места.
- Экземпляр, ревизия, таблица ссылок, путь, черновик ввода, `serial` не меняются; UC не вызывается; прежние кнопки живы.
- Положение сбивается — как у любой заметки: следующий показ экрана идёт новым сообщением.
- `react` не подходит: он для ответа на нажатие, а `help` — не нажатие (без нажатия он и так вырождается в `note`).
- Отвергнуто:
  - вид `enter` с зарезервированным именем входа — вход принадлежит приложению;
  - экран справки с «Назад» — нужен служебный экран без Def (путь, снимок, отпечаток); цена выше пользы (переиграть — отдельным срезом);
  - справка как `lead` перед видом живого экрана — следующее обновление экрана её потеряет;
  - справка вариантом экрана — менялись бы снимки, `ViewOption` и состав.

**5. Текст справки в беседе — `HelpText` (`view/help-text.ts`), чистая функция `HelpSheet → string`; тексты — `HELP_TEXTS` в `conversation.const.ts`.**
Формат (закрепляют тесты):
```
Справка: <title>
<hint>

Что можно сделать:
• <label>[ — <hint>][ (недоступно: <причина>)]

Куда можно пойти:
• <label>[ — <hint>]
```
- Пустые строки и разделы опускаются; нет ни `hint`, ни разделов — одна строка «Справка: <title>».
- Общая без корней — `HELP_TEXTS.nothing` («Справки пока нет.»).
- Обычный текст без стилей: один вид на беседу и Telegram. Длиннее предела мессенджера — режет страж (`MessageFit`), это закреплено тестом.

**6. Содержание у каналов одно — `HelpSheet`; тексты у каждого свои (`HelpText` в беседе, `HelpLines` на странице).** Расхождение составов между каналами проверяет сценарий 7 приёмки.

**7. Telegram: `/help` — резерв беседы, TG-04 расширяется до `cancel`, `back`, `help`.**
- Правка: `RESERVED_COMMANDS`, `case 'help'` в `TelegramSignals.command`, текст нарушения «занята беседой (cancel, back, help)».
- Имя — в нижнем регистре, `/help@бот` как у остальных; в группе команда игнорируется (правило `message()` для не-личного чата).
- Ломается: проект с точкой `command`/`menu` и ключом `help` получает TG-04 (в школе её нет, трек 3).
- Отвергнуто: «мягкий» резерв (проект побеждает) — S2 даёт 1 красный вместо 5, но поведение `/help` зависит от таблицы, а граф TG-04 не ловит конфликт; единообразие с `cancel` и `back` важнее четырёх тестов.
- `/help` в меню команд бота — открытый вопрос Q1.

**8. Страница: справка по области, модель в `examples/web`, тело DOM тонкое.**
- Модель: `RegionModel.help?: HelpModel = { open; title; hint?; sections: { heading; lines: string[] }[] }`. `HelpLines` (view/) строит её из `HelpSheet` по `HELP_TEXTS` (подпись кнопки, заголовки разделов, «недоступно»).
- `RegionFrame` считает справку, когда состояние `ready` (из `state.view`); во время загрузки справка едет вместе с удерживаемым прежним телом (`held`); у пустой области и отказа справки нет.
- «Открыто/закрыто» — решение модели: `RegionFrame.toggleHelp()`, открытая справка остаётся открытой при перерисовке той же области и закрывается при смене экрана. `RegionDom` перерисовывает область из последнего состояния.
- DOM (`region-dom.ts`): в `region-head` кнопка «Справка» (`data-focus-key="help"`, `aria-expanded`, при открытой — `aria-controls` на блок `ControlIds.sheet(region)` = `sheet-<область>`); при открытой — блок `section.help` с `p` и `ul>li` только из модели (`text`).
- Общей справки на странице нет: у области всегда есть экран по адресу; пустая область — только заглушка. Переиграть — страница без экрана-корня.
- Подсказка двери на странице отдельно не выводится (она есть в справке меню); вывод `title` или видимой строки — по замечанию ручной проверки.
- Отвергнуто: `<details>` без состояния — перерисовка области закрывала бы блок; класс `PageHelp` в `web-ui` — второе место содержания.
- Браузерный тест — один файл, два сценария (ФР-12: фокус, клавиатура, доступность); остальное под обычными тестами.

**9. Учебный набор:** `hint` получают `MainMenuScreenDef` («Отсюда начинается работа: выберите раздел»), `AssignedTasksScreenDef` («Отметьте поручения и выполните их разом»), `FollowAssignedStoryDef` («Смотрите, что вам поручили, и выполняйте поручения»), `ViewUserStoryDef` («Посмотрите, активна ли учётная запись»). Тексты — на усмотрение автора, одна мысль, без «TODO» (UI-13).
- Дверь `assigned` (сторис `followAssigned`, ровно одна) и `openAssignee` (`viewUser`) получают подсказку из сторис; дверь `tasks` — нет (две сторис, общий `start`).
- Подсказок действий в набор не добавляется: «свой побеждает сторис» и «две сторис» проверяются на собранных `UiScene` Def.
- Снимки не меняются (замерено: 0 красных от подсказок набора); `ui-graph-provider.test.ts:391-393` («без подсказки — ключа нет») использует `taskCard`, `next`, `planTasks` и остаётся зелёным.

**10. Подсказки дверей в меню учебной беседы (`chat-ui/testing/example/main-menu.view.ts`):** строка «<подпись действия> — <hint>» на каждую дверь с подсказкой, подписи — из Def. Telegram получает их через общий слой представлений. Страничное меню `examples/web/src/view/main-menu.view.ts` не меняется (решение 8).

**11. Подписи в тестах Ф5 берутся из Def** (`TaskListScreenDef.actions.prev.label`), не литералами: Ф6 переименует «Назад» листания.

**12. Состав red/реализации.** Автор — два вызова, один гейт, один коммит:
- А — Opus по плану: решения 1–7, 9, 10, документы ядра и каналов;
- Б — Sonnet `high` (как Ф4): решение 8, `examples/web`, README, браузерный сценарий.
Если сессии не хватает — 5а (ядро, беседа, Telegram) и 5б (страница).

## Шаги

**`dmg-test-designer`** — red, отдельным шагом (Sonnet, `high`). Красные: пробная реализация вне репо, как в Ф3 и Ф4.

*Группа A. Ядро*
- `manifest/story-doors.test.ts` (собранные `UiScene` Def, по образцу `app-reach.test.ts:1-60`):
  1. `of` — действие с `uc` не дверь; переход на свой экран не дверь; сторис вне приложения не дверь; сторис без связи `leads` от сторис с этим экраном не дверь; порядок — как `leads`;
  2. `hint` — свой побеждает; одна сторис-цель с `hint` — он; одна без `hint` — нет; две и более целей — нет, даже если у одной есть `hint`.
- `runtime/door-hint.test.ts`: через `ScreenRuntime` с приложением (`ExampleMenuStubAppDef`; `RuntimeKit` с третьим параметром): `view().actions` меню — у `assigned` `hint` = `FollowAssignedStoryDef.hint`, у `tasks` и `close` ключа `hint` нет; без приложения — подстановки нет; у экрана `assignedTasks` в приложении без `viewUser` (`ExampleMenuTrimmedStubAppDef`) `openAssignee` отсутствует (отрезано), с ним — `hint` `ViewUserStoryDef`.
- `runtime/screen-help.test.ts` (литералы `InstanceView`, приложение из `ui-app-fixture`):
  1. заголовок — подпись экрана из Def; `hint` — из вида; нет `hint` — ключа нет;
  2. `items`: действия, затем локальные; доступное — без `disabled`, отключённое — `disabled` = текст из вида; порядок Def;
  3. двери: доступная — в `leads`, не в `items`; отключённая — в `items` с причиной;
  4. текст только из `hint`: экран и действие с `description` «ОПИСАНИЕ…» — его в листе нет (ни в одном поле);
  5. заместитель `readOnly`: действия с `uc` — отключены текстом ядра («Только чтение: изменения недоступны»), литерал, как Ф3 B8;
  6. `general()`: корень без `access` — в `leads` с `hint`; корень с `access` — нет; нет корней — пусто; `title` — подпись приложения;
  7. лист не меняет вид и не вызывает UC (порты не тронуты).
  Скрытое проверяется на настоящем исполнителе в сценарии 7 (в виде скрытого нет — D-UI-98).
- `testing/example/todo/main-menu.test.ts` (добавить): подсказка двери `assigned` в виде (с приложением); у `tasks` её нет.
- `graph/ui-graph-provider.test.ts` (добавить, рядом с `:345`): `props.hint` у `mainMenu`, `assignedTasks`, `followAssigned`, `viewUser` — из Def.
- `checks/package-manifest.test.ts:80-109` — `ScreenHelp` в составе входа ядра (красный).

*Группа B. Беседа*
- `view/help-text.test.ts`: формат решения 5 — разделы и порядок, пометка недоступного с причиной, строка без `hint`, пустые разделы опущены, общая без корней, строка из одного заголовка; в тексте нет слов, которых не было во входе (`description`, `goal`).
- `conversation/conversation-help.test.ts` (сцена по образцу `conversation-disabled.test.ts`, мессенджеры `editing` и `windowed`; на каждое — `kit.ucs.names()` пусто, `world.calls` пусто):
  1. живой экран: ровно одна заметка со справкой экрана; нет `update`/`retire`; `screen()` и `snapshot()` (кроме `seen`) прежние;
  2. кнопки экрана после `help` живы: нажатие старой ссылки исполняется;
  3. нет живого экрана (до входа; после выхода `release`): общая справка;
  4. черновик ввода жив: вопрос поля начат, `help` — справка, следующий текст отвечает на поле;
  5. путь («Назад») не меняется;
  6. заместитель `readOnly` и «скрыто Policy»: справка называет отключённое с текстом ядра и не называет скрытое (скрытого действия нет ни в `items`, ни в тексте);
  7. снимок с живым экраном → новая беседа → `help`: справка по восстановленному экрану;
  8. текст длиннее предела мессенджера: одно сообщение ≤ `text.max` (проверить фактическое поведение стража);
  9. недоставка заметки (`failNext`): беседа жива, `warn` без текста справки (ERR-07);
  10. два `help` подряд — две заметки, отсев повтора по `id` сигнала сохранён.

*Группа C. Telegram*
- `telegram-signals.test.ts` (новый `describe`, старые не править): `/help`, `/help@u7_bot`, `/Help` → сигнал `help`; точки с ключом `help` (`command`, `menu`) не побеждают; `/start help` — параметр ссылки, не справка; `/help` в группе — «ничего».
- `telegram-reserved.rule.test.ts:19-31` (переписать красные): `test.each` + `help` × `command`/`menu`; текст «занята беседой (cancel, back, help)».
- `telegram-help.story.test.ts` (мир по образцу `telegram-disabled.story.test.ts`, `MemoryBotApi`, учебный пример):
  1. `/help` на живом экране — ровно один `sendMessage` со справкой, нет `editMessage*`; сообщение прежнего экрана не правилось; нажатие старой кнопки исполняется;
  2. `/help` без живого экрана — общая;
  3. `/help` после смены экрана — справка нового;
  4. отключённое в справке — с причиной; скрытого нет (не-владелец);
  5. длинная справка — не длиннее 4096 знаков;
  6. отказ Bot API на `sendMessage` — беседа живёт, `warn` без текста.

*Группа D. Страница (`examples/web`)*
- `view/help-lines.test.ts`: разделы и строки по `HelpSheet`; недоступное с причиной; пустые разделы опущены; текст только из входа.
- `view/region-frame.test.ts` (добавить): `help` есть у `ready`, нет у `empty` и `refused`; при загрузке с удерживаемым телом — прежняя справка; `toggleHelp` открывает и закрывает; открытая остаётся при том же экране, закрывается при другом; приглушённая область справку сохраняет; справка меню — подсказки дверей из сторис.
- `view/control-ids.test.ts` (добавить): `sheet` уникален по областям, формат допустим для `h()`.
- `browser/example-web-help.browser.test.ts` (30 с, `waitUntil`, ≥ 5 прогонов):
  1. кнопка «Справка» достижима `tabTo`; AX — `button`, имя «Справка», `aria-expanded="false"`; блока нет;
  2. Enter: `aria-expanded="true"`, есть `section.help`, текст содержит `hint` экрана и подсказку двери в меню (`/menu`), причину отключённого действия; `description` Def в тексте нет; фокус на кнопке; повторный Enter закрывает, фокус на кнопке.
- `readme.test.ts` (по числу фактических): `GROUPS` + «И» (`И1`, `И2`), «пунктов ровно 41» → 43.

*Группа E. Приёмка (`acceptance/channels-story.test.ts`, сценарий 7)*
- Шапка файла: строка таблицы «7 — справка по живому экрану».
- Беседа и страница на одном виде: содержание (`HelpSheet`) равно — подписи, подсказки, причины; в беседе `/help` на меню показывает подсказку `followAssigned` у «Назначенные мне».
- Скрытого нет: не-владелец в «Назначенные мне» — «Выполнить выбранные» ни в справке, ни в тексте; заместитель — отключённое с текстом ядра.
- Отрезанное составом: в `ExampleTrimmedDialogAppDef` «Карточка исполнителя» не названа.
- `/help` не вызывает UC и не меняет экран (`w.calls` без записывающих UC, экземпляр прежний).

**Автор (А, Opus).** Порядок:
1. `story-doors.ts`, `app-reach.ts`, `instance-views.ts`, `screen-help.ts`/`types`, `index.ts`, подсказки набора, `RuntimeKit`;
2. `conversation.types.ts`, `conversation.ts`, `help-text.ts`, `HELP_TEXTS`, меню беседы примера;
3. `telegram-signals.ts`, `RESERVED_COMMANDS`;
4. документы ядра и каналов.
Красные группы A–C и E зеленеют без правки сканеров.

**Автор (Б, Sonnet `high`).** `help-lines.ts`, `region-model.types.ts`, `region-frame.ts`, `region-dom.ts`, `control-ids.ts`, `app.css`, README группа «И», браузерный сценарий. Флейк после двух попыток — Opus `high`. Прогон: `bun run check` и `bun run browser` (≥ 5 раз подряд).

**Аудит `dmg-security-auditor` (Sonnet):**
1. Справка строится только из `InstanceView`: нет обращения к субъекту, Policy, `availability`-функциям; скрытое в виде отсутствует — проверка на настоящем исполнителе (не-владелец, заместитель).
2. Общая справка: корни с `access` не называются; сторис вне приложения не попадают.
3. Текст — из `hint`; `description` и `goal` в справку не попадают (тест с маркерами).
4. Причина отключённого — из вида; своих причин справка не сочиняет; ничего из `data` и `state` вида в справке нет.
5. `help` не вызывает UC и не меняет экземпляр, ссылки, черновик, путь; в журнал текст справки не пишется (ERR-07).
6. Подсказка двери: из Def сторис-цели, не из данных; при нескольких целях её нет; отрезанная и скрытая дверь подсказки не даёт.
7. Telegram: `/help` обрабатывается только в личном чате; резерв конфликтов с точками ловит TG-04.
8. Страница: текст только через `textContent`; `id` — из имён Def и области; `DomSinkScanner` зелёный.

**Ревью `dmg-reviewer` (Opus `high`):** состав ядра без слов канала; «DOM-тела тонкие» (решение 8); изменённые тесты состава — по списку; нет слов трека в коде и документах.

## Было → станет

| Было | Станет |
|---|---|
| Подсказку сторис не видит ни вид, ни канал (`InstanceViews.view`, `ActionView.hint` — только Def действия) | у двери без своей подсказки `ActionView.hint` = `hint` ровно одной сторис-цели |
| `AppReach` — состав приложения: отрезанное (`cuts`, `omitted`) | + `doors: StoryDoors` |
| Содержания справки нет; `hint` читают только граф и подсказки полей | `ScreenHelp.of(view)`, `ScreenHelp.general()` → `HelpSheet`; вход `dmg-ui` + `ScreenHelp`, `HelpSheet`, `HelpItem` |
| `ConversationSignal`: `enter`, `text`, `press`, `attachment`, `cancel`, `back` (`conversation.types.ts:50-70`) | + `help` |
| `Conversation.handle`: `/help` не существует | `help` → заметка со справкой, состояние беседы не меняется |
| `RESERVED_COMMANDS = ['cancel', 'back']` (`telegram-entries.const.ts:29`); `/help` → «Такого входа нет.» | `['cancel', 'back', 'help']`; `/help` → сигнал `help`; TG-04 — «(cancel, back, help)» |
| `RegionModel` без справки | + `help?: HelpModel`; в `RegionFrame` — `toggleHelp()`; в `region-head` кнопка «Справка» и блок `section.help` |
| `ControlIds`: `reason`, `help` (поле) | + `sheet(region)` |
| Учебный набор: `hint` у `startWork`, `taskList`, `jumpTo` | + `mainMenu`, `assignedTasks`, `followAssigned`, `viewUser` |
| Меню учебной беседы: заголовок | + строки подсказок дверей |
| README `examples/web`: группы 0, А…З | + «И. Справка (внешний вид)» |

## Сохраняемое поведение

**Меняются при реализации** (спайк S1: 5 красных в 2 файлах, 0 снимков):
- `checks/package-manifest.test.ts:80-109` — состав входа ядра: +`ScreenHelp`;
- `tg-bot/src/graph/rules/telegram-reserved.rule.test.ts:19-31` — 4 случая `test.each` и текст нарушения.

**Остаются зелёными, дополняются:** `ui-graph-provider.test.ts` (рядом с `:345`), `main-menu.test.ts`, `region-frame.test.ts`, `control-ids.test.ts`, `readme.test.ts`, `telegram-signals.test.ts`, `channels-story.test.ts`.

**Не меняются:**
- 22 снимка (изменено 0);
- `telegram-signals.test.ts:88, 287, 301-325` (поведение `/cancel`, `/back` прежнее; сохранённый тест «`/start cancel` — параметр» остаётся);
- Ф3: `conversation-press-disabled.test.ts`, `telegram-disabled.story.test.ts`, снимки;
- Ф4: браузерные 34, `example-views.test.ts`;
- составы `package-manifest.chat-ui|web-ui|testing.test.ts`, `track-references`, сканеры;
- граф: число узлов и рёбер (подстановка — в виде, не в Def);
- подписи учебных экранов и поведение снимков беседы (`version: 1`).

**Состав модуля, закреплённый тестами:** найден grep по `*.test.ts` (`RESERVED_COMMANDS`, «cancel, back», перечисления сигналов, `Object.keys(await import('dmg-ui'))`); вне границ — нет.

**Кандидат в чистку тестов:** `telegram-signals.test.ts:88` и `:287` — оба закрепляют `/cancel` и `/back`, второй добавляет регистр; при добавлении `help` не размножать — один случай на регистр.

## Что сломано в `0.4.0`

- **Резерв `/help` в Telegram.** TG-04 запрещает точки `command` и `menu` с ключом `help`; такая точка потребителя получит нарушение, `/help` откроет справку. В школе точки `help` нет (трек 3).
- **Сигнал беседы `help`.** Реализации мессенджера со `switch` по `kind` сигнала с проверкой `never` перестанут компилироваться; мессенджер, строящий сигналы сам, сам решает, какую команду переводить в `help`.
- **`ActionView.hint` двери.** У действия-двери без своей подсказки значение приходит из сторис-цели: представления, показывающие `hint` действия, увидят подставленное.
- **Состав входа `dmg-ui`.** Аддитивно: `ScreenHelp`, `HelpSheet`, `HelpItem`.
- **Справка — отдельное сообщение.** Проекты, проверяющие «последнее сообщение беседы» (e2e школы), после `/help` получат справку последним; следующий показ экрана — новым сообщением.
- **Общая справка не называет сторис с `access`** (до вычисления доступа сторис, DEBT-UI-53).

## Внешние зависимости

Новых нет. `dmg-core v0.6.3`: UC, Policy неизменны. Chrome 150 и клиент `browser/` — Ф1–Ф4. `Conversations`, `LimitedMessenger`, `TelegramMessenger` — без правок.

## Открытые вопросы

**Q1. Показывать ли `/help` в меню команд Telegram бота.** `TelegramMenu.publish()` публикует только точки `menu` (`telegram-menu.ts:62-67`), а TG-04 запрещает точку `menu` с ключом `help`: команда работает, но в меню её нет — как `/cancel` и `/back`.
- A. Не публиковать; проект при нужде зовёт `setMyCommands` сам. Проверить на живом клиенте в Ф6 и в треке 3.
- B. `TelegramMenu.publish()` добавляет зарезервированные команды с описаниями из текстов пакета.
- C. Опция `TelegramMenuSpec` (`reserved: ['help']`).
- Рекомендация — A; переиграть дёшево (одна правка `TelegramMenu`). Задан Нурболату через herald (`q_nnj8dan2ag`, 2026-11-20); ответа нет — **принято A по таймауту**.

Тактика, решённая в брифе (переигрывается дёшево, записана в `summary.md`): ровно одна сторис-цель для подсказки двери (решение 2); общая справка без сторис с `access` (3); справка — заметка, не экран (4); справка по области на странице, общей нет (8); подсказка двери на странице отдельно не выводится (8).

## Правила (ID)

dmg-core: TST-04, TST-05, TST-08, TST-09, CODE-02, CODE-04, ERR-06 (`never` в `default`), ERR-07 (журнал без данных), ARC-09.
dmg-ui: TG-04 (изменяется), UI-13 (`hint` заполнен), `ChannelWordScanner` (ядро, `chat-ui`), `ChannelDecisionScanner`, `CoreImportScanner`, `DomSinkScanner`, `BrowserGlobalScanner`, `track-references`; решения D-UI-43, D-UI-64, D-UI-94, D-UI-98, D-UI-100, D-UI-101, D-UI-105, D-UI-106. Новое — **D-UI-107**.

## Документы

| Документ | Что |
|---|---|
| `docs/decisions.md` | **D-UI-107** «Справка по экрану: `ScreenHelp`, сигнал `help` беседы, резерв `/help`, подсказка двери из сторис-цели» — решения 1–10; *Отвергнуто* (текст в ядре, класс на канал, экран справки, мягкий резерв, `description` как источник, «первая сторис с подсказкой»); *Не проверено* (текст справки на живом Telegram, длинные справки у экранов с десятками действий, общая справка при закрытых `access`); *Переиграть*. Пометки «дополнено D-UI-107»: D-UI-43 (сигналы беседы), D-UI-64 (TG-04), D-UI-94 (`hint` сторис в виде двери), D-UI-98 (`ActionView.hint`) |
| `docs/reference/rules.md` | TG-04: «ключ `command` или `menu` — `cancel`, `back` или `help`» и текст нарушения |
| `docs/guides/telegram.md` | строки про `cancel` и `back` (§ точек входа) и TG-04 в перечне правил — + `help` |
| `docs/guides/channel-package.md` | абзац «Сигналы, не нажатия» — + `help` (заметка со справкой, состояние беседы не меняется); связка с `ScreenHelp` |
| `docs/guides/messenger-package.md` | перечень сигналов (§ «Сигналы») — + `help`; команда мессенджера → `help` |
| `docs/guides/story-screen-notification.md` | §3: подсказка двери из сторис-цели (правило «ровно одна»), `ScreenHelp`; пример вывода |
| `docs/guides/web-channel.md` | §11 абзац «Представления на DOM» — справка области (модель, кнопка, блок); §15 — браузерный сценарий справки |
| `debt.md` | DEBT-UI-53 — дополнить: общая справка пропускает сторис с `access`; новых записей нет («Последний выданный ID» — 57) |
| `examples/web/README.md` | группа «И. Справка (внешний вид)»: И1 — кнопка «Справка» у заголовка области, светлая и тёмная схема, кольцо фокуса, блок не ломается на узком экране; И2 — `/menu`: в справке видна подсказка «Назначенные мне» и отключённое с причиной в «Мои задачи» |
| `llms.txt` | строка про `StoryTree` — + `ScreenHelp` |
| `README.md` пакета, `discussion.md` (пункт «Справка» — Ф7), прочие гайды | не затронуто |

## Критерии приёмки

1. `bun run check` зелёный: тестов не меньше 5258 (красных 5 переписаны на месте, новые добавлены); 22 снимка, изменено 0.
2. `bun run browser` зелёный: 34 прежних + 2 новых, ≥ 5 прогонов подряд; осиротевших `chrome` и `dmg-ui-chrome-*` нет.
3. Справка в трёх каналах под тестами: беседа (группа B), Telegram (C), страница (D); содержание равно (сценарий 7); `/help` без живого экрана — общая в беседе и Telegram.
4. Скрытого в справке нет — тест на настоящем исполнителе (не-владелец, заместитель, отрезанное составом).
5. Текст — из `hint`: маркер `description` в справке отсутствует (ядро, беседа, страница).
6. Подсказка двери в виде: `assigned` — `hint` `followAssigned`; `tasks` — нет; своя подсказка действия побеждает; без приложения подстановки нет; в меню учебной беседы и в справке меню видна.
7. TG-04 с `help`: четыре случая и `help` × `command`/`menu` под тестами; `/help` не побеждается точкой таблицы.
8. `/help` не вызывает UC, не меняет экран, ссылки, путь, черновик (беседа и Telegram).
9. `packages/web-ui/src` без правок; `git diff package.json bun.lock` пуст; новых экспортов только `ScreenHelp`, `HelpSheet`, `HelpItem`; `package-manifest.chat-ui|web-ui|testing.test.ts` зелёные без правок.
10. DOM-тела справки без решений (проверяет ревью); сканеры зелёные; пример собирается.
11. D-UI-107 записано, пометки D-UI-43, D-UI-64, D-UI-94, D-UI-98; слов трека в `docs packages examples browser` нет.
12. Аудит без `error` по пунктам 1–8.

## Риски

- **Ф6 переименует листание** («Назад» → «Предыдущая страница»): справка читает подписи из Def, тесты берут их из Def (решение 11) — иначе Ф6 перепишет тесты Ф5.
- **Длинная справка у экрана с десятками действий:** страж обрежет (тест группы B8, C5); сжатие текста — по замечанию живой проверки.
- **Резерв `/help`:** потребитель с точкой `help` получает TG-04; в школе её нет (проверить в треке 3).
- **Общая справка беднее:** корни с `access` не называются; до вычисления доступа сторис (DEBT-UI-53) приложение, где закрыты все корни, получит «Справки пока нет.».
- **Неоднозначная дверь:** две сторис-цели — подсказки нет; автор пишет `hint` у действия. Правила графа на такую дверь нет — не добавляется (триггер: потребитель с общим `start` и подсказками).
- **`help` после неудачного `wake`:** как все прочие сигналы — заметка «не восстановлен» и вход home; справку человек запросит повторно.
- **Флейк браузерных** (DEBT-UI-57 — калибровка истории под нагрузкой): новых таймеров нет; 5 прогонов подряд.
- **Живой Telegram:** вид текста справки и команда `/help` в клиенте не проверены — «Не проверено» в D-UI-107; чек-лист Ф6.

## Отчёты

**Red-тесты** (`dmg-test-designer`, Sonnet `high`). 8 новых файлов, 6 дополненных, 3 переписанных под состав (`package-manifest`, TG-04, `readme`), 2 вспомогательных приёмки (`dialog-person.help()`, `acceptance-world.deputies`). `bun test` 5241 / 67 красных + 6 файлов не загружаются (нет модулей), браузерные 34 / 2 красных; снимки не меняются. Проверено прототипом вне репо: 5404 / 0, `tsc` зелёный, `browser` 36/0 (×5 по справке); прототип нашёл 5 ошибок тестов и одну прототипа (`RegionDom` после `toggleHelp()` рисовал старую модель — пересчитывать из последнего состояния).
- API, закреплённое тестами сверх брифа: `StoryDoors.of(app | undefined)` с `of(screen, action)` и `hint(screen, action)`, `AppReach.doors` есть всегда (без приложения — пустой); `HelpText.of` и `HelpText.general` («Справки пока нет.» — только у общей); `HelpLines.of(sheet, open)`, ключи `HELP_TEXTS` примера `items`, `leads`, `unavailable`; `new RegionFrame()`, `toggleHelp(): void`; `ControlIds.sheet(region)` = `sheet-<область>`; строка двери в меню беседы `<подпись> — <hint>`.
- Отклонения: снимок после `help` сравнивается без `seen` и `screen.latest` (заметка сбивает положение — решение 4); приёмка сравнивает `ScreenHelp` по одному виду, а не `HelpText`/`HelpLines` (их нет во входах); `aria-expanded` — атрибутом (AX-узел клиента его не отдаёт).
- Кандидат в чистку тестов: `core/testing/example/todo/main-menu.test.ts` («подсказки» меню) частично дублирует `door-hint.test.ts`.

**Автор, часть А** (Opus). Ядро (`StoryDoors`, `AppReach.doors`, подсказка двери в `InstanceViews.ready`, `ScreenHelp`, вход), сигнал `help` в `chat-ui` (`HelpText` — класс с закрытым конструктором: `noStaticOnlyClass`), резерв `/help` в `tg-bot`, документы (D-UI-107 и пометки D-UI-43/64/94/98, TG-04, гайды, DEBT-UI-53, `llms.txt`). Отклонение: `ScreenHelp.of` бросает, если экрана нет в наборе или имени из вида нет в Def. Тесты не правились. `bun test` 5355 / 10 (только `examples/web`).

**Автор, часть Б** (Sonnet `high`). `HelpLines`, `HelpModel`, `RegionFrame` (лист в `held`, `toggleHelp`, закрытие при смене экрана), `ControlIds.sheet`, кнопка и `section.help` в `region-dom.ts` (пересчёт модели из последнего состояния), `app.css`, README группа «И», `web-channel.md` §11/§15, README пакета «семь сценариев». Тесты не правились. Гейт orchestrator: `check` 5404 / 0 / 22 снимка (изменено 0), `browser` 36/0 ×3; `package.json`, `bun.lock`, `web-ui/src` не менялись.

**Аудит** (`dmg-security-auditor`, Sonnet). `error` нет, пункты 1–8 соблюдены. 2 info: подсказка двери и «Куда можно пойти» не смотрят `access` сторис-цели (D-UI-94, DEBT-UI-53; дверь видна в виде, `act` проверяет доступ — утекает только `hint` из Def); журнал успешной справки не пишется — отдельный тест не нужен.

**Ревью** (`dmg-reviewer`, Opus `high`). `error` нет; ядро без слов канала, DOM-тела тонкие, изменённые тесты состава — по списку.
- warn в правки: ссылки D-UI-107 — в первое предложение (CODE-04, 5 файлов); тесты на бросок `ScreenHelp.of`; `HelpLines` — класс, как `HelpText`; «по порядку Def» → «по порядку вида» в D-UI-107; D-UI-102 — пометка о сценарии 7; `web-channel.md` «решений в DOM три» устарело; второй браузерный сценарий — разбить.
- info: `RegionFrame` держит приложение сам (второй источник рядом с `PageClient`) — в правки: необязательный параметр; `section.help` носит класс `.help` подсказки поля — не трогаем (селектор задан брифом, браузерный тест на него опирается).
- Кандидаты в чистку — сняты в фазе: `main-menu.test.ts` (подсказки), `ui-graph-provider.test.ts:360-373`, второй случай регистра `/help`, повторы уровня беседы в `telegram-help.story.test.ts`, повторы «`description` не попадает» в `conversation-help` и `region-frame`.

**Правки по ревью и аудиту** (те же авторы, параллельно по непересекающимся файлам). А: ссылки D-UI-107 в первое предложение, тесты броска `ScreenHelp.of` (2), «по порядку вида» и абзац «Страница» в D-UI-107, пометки D-UI-31/102; сняты повторы — `main-menu` (2), граф (1), регистр `/help` (проверка), `telegram-help.story` (4), `conversation-help` «`description`» (2). Б: `HelpLines` — класс, `RegionFrame(app = ExamplePagesAppDef)` и одно приложение у `ExamplePage`, `web-channel.md` «решений в DOM пять», браузерный сценарий разбит на три, в `region-frame` удалён повтор «`description`» и слиты два теста `offline`.

**Итог:** `check` 5395 / 0, 22 снимка (изменено 0), 255 файлов; `browser` 38 / 0 ×3 в 8 файлах; `package.json`, `bun.lock`, `exports`, `packages/web-ui/src` не менялись. `dmg-ui 4f087fc`.
