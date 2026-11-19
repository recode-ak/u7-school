# Бриф среза: `dmg-ui/f4-page` (Ф4 трека `dmg-ui-stories-channels`)

Черновик — `dmg-tech-lead` (Sonnet, `high`), 2026-11-20; принят orchestrator без правок по существу. Репо `~/dev/tools/dmg/dmg-ui`, HEAD `560efd0` (check 5157 / 22 / 245, `browser` 12/0). Закрывает ФР-3, ФР-5, ФР-13, часть ФР-12 и ФР-15; критерии 1 (страница), 3, 8.

**Спайк (репо не тронуто).** Копия `git archive HEAD` в каталоге сессии, база воспроизведена.

| Вариант | Красных | Файлов | Снимков из 22 | Решение |
|---|---|---|---|---|
| S1. Поля `urgent` (boolean) и `due` (date) в `taskList.create` | 26 | много (беседа, Telegram, приёмка, `ScreenLogic`, модели страницы) | 2 | отвергнут: каждый поток создания получает два вопроса |
| S2b. Новое действие `remind` на `taskCard`: `urgent` (boolean), `remindOn` (date); доступность как у `complete` | 7 | 4 | 3 | принят |
| S3. S2b плюс модели `examples/web`: выбор строк и «Выполнить выбранные» в «Назначенные мне», виджеты по `kind`, заморозка действий | 9 | 5 | 3 | принят |

Замеры Chrome 150 по CDP (клиент `browser/`):
- `Input.dispatchKeyEvent` в headless работает: Tab двигает фокус, Enter и пробел вызывают `click` на `aria-disabled`-кнопке.
- Tab пропускает нативный `disabled` и останавливается на `aria-disabled`.
- `Accessibility.getPartialAXTree` (`DOM.getDocument` и `DOM.querySelector`, без `DOM.enable`) отдаёт `role`, `name`, `description` (из `aria-describedby`), `disabled: true`, `focusable: true`.
- `title` в имя не попадает: оно берётся из содержимого, `title` помечен `superseded`.
- Вывод: «доступно с клавиатуры и скринридеру» проверяется детерминированно, без таймеров. Наведение проверить нечем: проверяется атрибут `title`, остальное — чек-лист.

## Расхождения spec/плана с кодом

1. **План: «Реализация — `web-ui` (`h()`)» и «расширение сканера DOM».**
   - `h()` лежит в `examples/web/src/client/dom-element.ts:14`, не в `web-ui`.
   - `PageFormModel` и `PageFormField` уже несут всё нужное: `kind`, `hint`, `example`, `limits`, `choices`, `reason` (`page-form-model.ts:118-123`, `page-form.types.ts:31`). `packages/web-ui/src` в Ф4 не меняется.
   - `DomSinkScanner` (`checks/dom-sink-scanner.ts`) ловит приёмники разметки; `id`, `title`, `min`, `max`, `step` ими не являются. Сканер не меняется.
   - `aria-*` в `h()` уже есть (`props.aria`, `dom-element.ts:29`, `ATTRIBUTE_KEY`).
2. **ФР-13 «выбор строк и «Выполнить выбранные» в «Назначенные мне»».** Механизм в ядре есть: `state.selected`, локальное `toggle`, `completeSelected` (`assigned-tasks.screen.ts`, `assigned-tasks.code.ts:34-46`). Пример его не рисует (`assigned-tasks.view.ts:5,22-23`: `selectable: false`, действия отфильтрованы).
   - Права: `canManageAll` — владелец каждой задачи или администратор. В живом примере администратора нет: `EXAMPLE_PEOPLE` = Анна и Борис, `ExampleWeb.assemble` берёт `example.callers` без ролей.
   - Исполнить можно только свои задачи, назначив их себе: `TaskAr.assign` самоназначение допускает.
   - Чужие поручения: после отметки действие **скрыто** (D-UI-98).
3. **ФР-5 «учебный набор получает поля `boolean` и `date`».** В домене `dmg-core` нет срока и срочности, UC не меняются (чужой контракт). Поля живут в действии без UC (решение 8).
4. **ФР-5: «в беседе и Telegram закрепить тестами».**
   - Беседа закреплена юнит-тестом на собственном экране (`conversation-field-texts.test.ts:262-351`, включая булево «Да»/«Нет», :306).
   - Приёмка (`acceptance/channels-story.test.ts:600-800`) покрывает беседу и страницу, не Telegram.
   - Тестов вопроса поля в `tg-bot` нет.
   - Закрепление: новый файл для Telegram и межканальное сравнение вида поля в приёмке, а не копия юнит-тестов (TST-08).
5. **Критерий 1 «отключённое видно с причиной на странице».** Текстовый `PageRenderer` (превью `web-ui`) показывает только доступное (`page-renderer.ts:60-72`). Это помощник превью, страница — DOM. Не меняется (решение 13).
6. **Ф2: «`press`, `activeElement` — Ф4».** Нужны `press`, `tabTo`, `accessibility`; отдельный `activeElement` не нужен.
7. **ФР-3 «при наведении».** Проверяем атрибут `title`, остальное — строка чек-листа.

## Границы

Репо `dmg-ui`. u7-school — только `conductor/`.

**Создаётся:**
- `examples/web/src/view/control-ids.ts` (+ `.test.ts`) — идентификаторы «причина» и «подсказка» по области и имени.
- `examples/web/src/view/region-controls.test.ts` — прямые тесты `RegionControls` на литералах `PageFormSet`.
- `browser/example-web-disabled.browser.test.ts`, `browser/example-web-fields.browser.test.ts`.
- `packages/tg-bot/testing/telegram-fields.story.test.ts`.
- `browser/browser-page.types.ts` — тип описания доступности элемента (по желанию автора).

**Меняется (учебный набор и снимки):**
- `packages/core/testing/example/todo/task-card.screen.ts`, `task-card.code.ts`, `task-card.test.ts` (дополнить).
- `packages/core/src/graph/ui-graph-provider.test.ts` (3 теста с числами узлов).
- `packages/chat-ui/testing/example/__snapshots__/example-preview.test.ts.snap`, `packages/tg-bot/testing/example/__snapshots__/example-telegram-preview.test.ts.snap`.

**Меняется (`examples/web`):**
- `src/view/`: `region-model.types.ts`, `region-controls.ts`, `assigned-tasks.view.ts`, `body-freeze.ts`, `example-gestures.ts`, `view-texts.const.ts` (`FIELD_TEXTS`).
- `src/client/`: `dom-element.ts`, `dom-element.types.ts`, `body-dom.ts`, `app.css`.
- Тесты: `example-views.test.ts`, `region-frame.test.ts`, `example-gestures.test.ts`, `readme.test.ts`.
- `README.md` — чек-лист и правила учебного приложения.

**Меняется (прочее):**
- `browser/browser-page.ts` — методы `press`, `tabTo`, `accessibility`.
- `acceptance/channels-story.test.ts` — сценарий 5 (добавление).
- Документы — по разделу «Документы».

**Не трогать:**
- `packages/web-ui/src` (включая `PageRenderer`, `PageFormModel`, `PageFormField`), `packages/chat-ui/src`, `packages/tg-bot/src`, `packages/core/src`.
- `exports`, `package.json`, `bun.lock`.
- `DomSinkScanner` и прочие сканеры `checks/`.
- `examples/tg-bot`: README и чек-лист — Ф6; пример бота получит `Напомнить` без правок.
- Справка и `hint` двери — Ф5 (ФР-7, кнопка справки на странице).
- `discussion.md`, пункт «Показ отключённого» — Ф7.
- `packages/web-ui/testing/example/*.view.ts` (текстовые представления).
- Клиент `browser/`, кроме `BrowserPage`.

## Решения брифа

**1. Причина на странице — фокусируемая кнопка с `aria-disabled`; нативный `disabled` остаётся только для пауз.**
- Правило: у модели `reason !== undefined` — «отключено с причиной»; `reason` нет и `enabled: false` — пауза (нет связи, ожидание итога, приглушение), как сейчас (`body-dom.ts:162,198`).
- «С причиной» в DOM: `aria-disabled="true"`, без атрибута `disabled`, без обработчика `click`, `title` = причина, `aria-describedby` → видимый `<p class="reason" id>` рядом с кнопкой, `data-focus-key` сохраняется (фокус переживает перерисовку).
- Отвергнуто:
  - нативный `disabled` + текст рядом: Tab его пропускает (замер), причину клавиатурой и скринридером не найти;
  - только `title`: нет на клавиатуре и касании;
  - `aria-disabled` без видимого текста: причина только для скринридера;
  - скрыть: вопреки D-UI-98.
- Форма: кнопка отправки — «с причиной», поля остаются нативно `disabled`.
- Нажатие ничего не делает:
  - у действия без полей обработчика `click` нет;
  - у формы `submit` проходит через охрану `if (!form.enabled) return` (`body-dom.ts:~206`). Enter и пробел на `aria-disabled`-кнопке вызывают `click` (замер), поэтому охрана обязательна и проверяется браузерным тестом.
- Сервер перепроверяет в любом случае (D-UI-29).

**2. Причина берётся только из вида.**
- `PageForm.reason` → `ActionModel.reason` / `FormModel.reason` (`RegionControls.of`). Своих текстов причины в примере нет.
- Заморозка (`BodyFreeze`) причину сохраняет (`{ ...action, enabled: false }`).

**3. Идентификаторы — `ControlIds`** (`view/control-ids.ts`):
- `reason(region, name)` → `reason-<область>-<имя>`; `help(region, form, field)` → `help-<область>-<форма>-<поле>`.
- Источник — имена Def и область, строк людей нет. Уникальны между `main`, `side`, `modal` (в «Назначенные мне» и в списке одинаковое `completeSelected`). Допустимы для `h()`.
- Вариант: собирать id в DOM — отвергнут: уникальность это решение, ему нужен тест.

**4. `h()`** (`dom-element.ts`, типы — `dom-element.types.ts`):
- Добавить в `ElementProps`: `id`, `title`, `min`, `max`, `step` (число или `'any'`), `novalidate`; `type` — ещё `'number'` и `'date'`.
- Атрибуты — `setAttribute` из белого списка, как остальные. `aria` не менять.
- Своего теста у `h()` нет (нет подставы DOM, ФР-13); проверяют браузерные сценарии.

**5. Вид поля решает модель — `RegionControls.field()`** (`region-controls.ts:~50-62`), порядок проверок:

| `kind` | варианты (`choices`) | `optional` | виджет |
|---|---|---|---|
| `boolean` | ровно 2 | нет | `checkbox`: `on` = `choices[0]` («Да»), `off` = `choices[1]` («Нет»), `checked = (value === on)` |
| `boolean` | ровно 2 | да | `choice` (список с пустым значением) |
| любой | есть | — | `choice` (варианты побеждают, как в `PageForms.value`) |
| имя `assigneeId` | нет | — | `person` (как сейчас) |
| `number` | нет | — | `number` |
| `date` | нет | — | `date` |
| прочие | нет | — | `text` |

- Поля модели (`FieldModel`): `widget` расширяется значениями `'number' | 'date' | 'checkbox'`; `help?: string`; `bounds?: { min?, max?, step: number | 'any' }` (у `number`; `step` = 1 при `limits.integer`, иначе `'any'`); `checkbox?: { on, off, checked }`.
- `help` — одна строка: `hint`, затем `Пример: …`, затем `Пределы: …` (`new FieldInput(field).limitsText()`), через «; », как в D-UI-100 и `PageRenderer`. Тексты «Пример» и «Пределы» — в `FIELD_TEXTS` (`view-texts.const.ts`). Для чекбокса пример не показывается.
- Необязательный булев не чекбокс: чекбокс всегда шлёт значение и не может быть «не задано».
- Вариант B (отвергнут): расширить `PageFormField` значениями `on`/`off`. Порядок «истина, ложь» держит `ActionInput.implicitChoices` (`action-input.ts:70-76`); тест фиксирует допущение; в D-UI-106 — «Не проверено» (код экрана переопределил подписи булева в другом порядке). Триггер перехода на B — потребитель с такими подписями.

**6. Дата.**
- Значение — ISO `ГГГГ-ММ-ДД` как есть, без разбора: формат `value` у `<input type="date">` и то, что принимает `v.isoDate`.
- Ядро делает `date` из любой строки с `iso_date`, `iso_date_time` или `iso_timestamp` (`field-description.ts:21-25,113-116`). `FieldShape` формат не передаёт, поэтому для `isoDateTime` и `isoTimestamp` поле `type=date` не подойдёт. Ограничение — **DEBT-UI-56** (триггер — первое такое поле у потребителя).
- Учебное поле — `v.isoDate('Дата в виде ГГГГ-ММ-ДД')`.

**7. Число: `<input type="number">` с `min`, `max`, `step` из `limits`; форма получает `novalidate`.**
- Иначе браузер перехватит выход за предел своим пузырём, а источник текста замечания — схема ядра; тот же текст видят беседа и Telegram.
- Отправляет форму всегда `PageForms` и сервер, `novalidate` ничего не ослабляет.

**8. Учебный набор: действие `taskCard.remind` без UC.**
- Метки и тексты:
  - действие: `label` «Напомнить», `description` «Напоминание о задаче.»;
  - поле `urgent`: `v.boolean()`, `title` «Срочно», `fieldHint` «Срочное напоминание придёт сразу», примера нет;
  - поле `remindOn`: `v.string()` + `v.isoDate('Дата в виде ГГГГ-ММ-ДД')`, `title` «Когда», `fieldHint` «День напоминания», `v.examples(['2026-12-31'])`;
  - оба поля обязательные.
- Код: `remind: { done: ({ params }) => TaskCardScreenDef.at(params) }` — как у `jumpTo` и `next`, действие без UC.
- Доступность — копия `complete` (`task-card.code.ts:47-53`): `Availability.all(policy(canManage, subject, { task }), when(task.isOpen(), 'Задача уже выполнена'))`. У выполненной — серое с причиной, у чужого — скрыто.
- Эффекта у `remind` нет, как у `jumpTo`: срок и срочность в домене `dmg-core` не существуют (правка вне границ).
- Отвергнуто: поля в `create` (S1, 26 красных); новый UC в `dmg-core` — чужой контракт.
- Ф3-снимки: меняются ровно 3, каждый на одну добавленную кнопку.

**9. Выбор строк в «Назначенные мне».**
- Модель `AssignedTasksView`: `ASSIGNED_ACTIONS` + `completeSelected`; строки `selected` из `view.state.selected`, `selectable: task.status === 'open'`, `openable: false` (как в `TaskListView`).
- DOM `BodyDom.rows(…, interactive)` (`body-dom.ts:67-91`): булев `interactive` переименовать по смыслу в «есть кнопка «Открыть» и перетаскивание». Список — да, «Назначенные» — только галочка.
- `ExampleGestures.toggleTask(taskId, region = 'main')` (`example-gestures.ts:48`): второй необязательный параметр, существующие вызовы и тесты не меняются. Окно «Назначенные мне» — `modal`.
- `BodyFreeze` для `assigned` замораживает и `actions` (сейчас только строки, `body-freeze.ts:27-28`).
- Подтверждение — тот же путь (`RegionDom` `model.confirm` → `gestures.confirm(name)`).
- Права: исполнимо, только если Анна назначила задачу себе; иначе действие скрыто после галочки. Администратора в пример не добавлять — три человека ломают «Кто вы?», README, 4 теста.

**10. Чек-лист страницы** (`examples/web/README.md`) — группа **«З. Отключённое и поля (внешний вид)»**, только то, что браузерные сценарии не видят:
- З1: серая кнопка с причиной под ней, читаемость в светлой и тёмной схеме, кольцо фокуса при Tab, подсказка при наведении;
- З2: системный выбор даты, стрелки числа и границы 1–99, подпись чекбокса «Срочно», подсказка и пример не обрезаются на узком экране;
- З3: чекбокс и «Выполнить выбранные» в окне «Назначенные мне», серое до галочки и обычное после;
- З4 (по возможности): скринридер читает «Выполнить выбранные, кнопка, недоступна, Отметьте открытые задачи».
- Правила учебного приложения: «в «Назначенные мне» «Выполнить выбранные» исполняется, только если задачи назначены вам самим; чужие поручения — действие пропадает после галочки».
- Строки Б1…Ж2 перечитать: на пустом списке теперь видны серые «Дальше», «Назад», «Выполнить выбранные» с причиной (Ф3 сделал листание отключённым). Г2 дополнить.
- `readme.test.ts` (:97 «пунктов ровно 37») — по числу фактических; `GROUPS` получает группу З.

**11. Браузерный клиент (`browser/browser-page.ts`).**
- `press(key: 'Tab' | 'Enter' | 'Space')` через `Input.dispatchKeyEvent`.
- `tabTo(selector, max = 40)`: Tab, пока `document.activeElement.matches(selector)`, не более `max`; бросок с селектором и числом нажатий.
- `accessibility(selector)` → `{ role, name, description, disabled, focusable }` из `Accessibility.getPartialAXTree`.
- «Нажатие ничего не отправило» — без таймеров: до нажатия `WebSocket.prototype.send` оборачивается счётчиком (через `page.evaluate`); `dispatchKeyEvent` возвращается после обработчиков, счётчик читается сразу.
- Ожидание — только `waitFor` и `waitUntil` (флейк `waitFor` — DEBT-UI-55, не трогать).

**12. DOM-тела остаются тонкими.** Решений в DOM нет, кроме перечисленных (проверяет ревью):
- ветка «есть `reason` → структура с `aria-disabled`»;
- чтение чекбокса `checked ? on : off`;
- создание `p.help` и `p.reason` с id из `ControlIds`.
- Разметка поля: `<label>` с именем поля, `p.help` вне `<label>`, у элемента `aria-describedby` на `help`. AX-тест фиксирует имя и описание.
- Стили (`app.css`, CSP без инлайна): `button[aria-disabled="true"]` как `:disabled`, кольцо `:focus-visible` остаётся; `.reason` и `.help` — `var(--muted)`.

**13. `PageRenderer` (текстовое превью `web-ui`) не меняется** — «только доступное». Переиграть — отдельной задачей со сменой web-снимков.

**14. Строки списка:** у нативно-серых галочек и «Открыть» причины нет — вид не несёт причину на строку.

## Шаги

**`dmg-test-designer`** — red, отдельным шагом. Модели и приёмка — Sonnet; браузерные — Sonnet `high`.

*Группа 1. Модели `examples/web`*

- `view/region-controls.test.ts` (новый, литералы `PageFormSet`):
  1. причина: `available: false` + `reason` → `enabled: false` + тот же `reason`; доступное — ключа `reason` нет; `available: false` без `reason` — ключа нет;
  2. таблица виджетов решения 5 (все строки, включая «`number` с вариантами → `choice`», «`boolean` с тремя вариантами → `choice`»);
  3. чекбокс: `value` «Да» → `checked: true`, «» и «Нет» → `false`; `on` и `off` из `choices`;
  4. границы числа: `{min:1,max:99,integer:true}` → `bounds {min:1,max:99,step:1}`; без `integer` → `'any'`; без `limits` — ключа нет;
  5. `help`: только подсказка; подсказка и пример; все три через «; »; ничего — ключа нет; у чекбокса примера нет;
  6. круг JSON ничего не меняет.
- `view/control-ids.test.ts`: `reason('main','completeSelected') !== reason('modal','completeSelected')`; формат допустим для `h()`; `help` уникален по форме и полю; детерминизм.
- `view/example-views.test.ts` (настоящий клиент над сервером в памяти):
  - переписать :425: открытая строка `selectable: true`, `openable: false`, `selected: false`;
  - переписать :472: `completeSelected` в телах «Назначенные» (когда есть поручения);
  - переписать :396: формы карточки `assign` и `remind`; `urgent` → `checkbox` `{on:'Да',off:'Нет',checked:false}`, `remindOn` → `date`, `help` «День напоминания; Пример: 2026-12-31»;
  - дополнить «три открытые задачи: форма «Создать» отключена…» проверкой `reason`;
  - новые: список — причины `completeSelected`, `next`, `prev`, после отметки `completeSelected` доступно; «Назначенные мне» у Анны с задачей себе — отметка (`modal` и `main`) включает действие, подтверждение выполняет; с задачей Бориса — после отметки `completeSelected` скрыто.
- `view/region-frame.test.ts`: `controls()` (:46-47) для `assigned` с действиями; под `offline`, ожиданием и загрузкой всё выключено; приглушённая область сохраняет `reason`.
- `view/example-gestures.test.ts`: `toggleTask(id, 'modal')` → `local` в `modal`; без второго аргумента — прежнее `main` (не дублировать :582).
- `core/testing/example/todo/task-card.test.ts`: вид полей `remind`; доступность (своя открытая — доступна, своя выполненная — отключена «Задача уже выполнена», чужая и без субъекта — скрыта); «завтра» отвергнуто «Дата в виде ГГГГ-ММ-ДД»; `done` — та же карточка, UC не вызван.
- `core/src/graph/ui-graph-provider.test.ts`: :61, :110, :645 — число узлов и состав (+ `…/remind`).
- Снимки: после реализации, `bun test -u` только по двум файлам; ровно 3 записи, diff в отчёте.

*Группа 2. Беседа и Telegram — закрепляющие (код каналов не меняется)*

- Приёмка (сценарий 5, добавление): вид полей `remind` в беседе и на странице одинаков; беседа: «Выберите: Срочно\nСрочное напоминание придёт сразу» + «Да»/«Нет»; «Введите: Когда\nДень напоминания\nПример: 2026-12-31»; «завтра» — замечание схемы перед вопросом; «2026-12-31» — карточка, UC не вызван. Граф: `hint`, `title`, `examples` полей `remind` равны виду.
- `tg-bot/testing/telegram-fields.story.test.ts` (мир — по образцу `telegram-disabled.story.test.ts:1-80`): булево («Да»/«Нет» с `callback_data`, без `style`); дата (подсказка, пример, «завтра» — замечание и повтор, «2026-12-31» — карточка); число `jumpTo` («Пределы: от 1 до 99, целое», «0» — «Части начинаются с первой»); журнал логгера без введённых значений (ERR-07).
- В `conversation-field-texts.test.ts` ничего не добавлять (TST-08).

*Группа 3. Браузерные (`bun run browser`, таймаут сценария 30 с, `waitUntil`, ≥ 5 прогонов подряд)*

- `example-web-disabled.browser.test.ts`:
  - **Кнопка действия** `.region-main button[data-focus-key="action:completeSelected"]`: `aria-disabled="true"`, нет `disabled`, `title` = причина; элемент по `aria-describedby` видим, текст = причина; AX — `button`, имя «Выполнить выбранные», описание «Отметьте открытые задачи», `disabled`, `focusable`; `tabTo` доходит; Enter и пробел — счётчик `send` прежний, `.confirm` нет; каждая `button[aria-disabled="true"]` области имеет непустое описание.
  - **Форма при пределе.** Три «Создать задачу»: AX кнопки отправки — описание «Слишком много открытых задач»; `input[name=title]` нативно `disabled`; Tab + Enter — отправок нет.
  - **Включение.** Галочка в строке: у «Выполнить выбранные» нет `aria-disabled`, `title`, `aria-describedby`, `.reason` исчез; достижима Tab.
- `example-web-fields.browser.test.ts`:
  - **Число и строка.** `input[name=part]` — `type=number`, `min=1`, `max=99`, `step=1`; AX — имя «Часть», описание с подсказкой, примером и пределами. `input[name=title]` — `type=text`, описание подсказки и примера.
  - **Карточка, `remind`.** Чекбокс `urgent` (имя «Срочно») и дата `remindOn` (имя «Когда», описание «День напоминания; Пример: 2026-12-31»). Галочка без даты → замечание «Дата в виде ГГГГ-ММ-ДД», галочка осталась; дата через `evaluate` и событие `input`, отправка — замечания нет, форма сброшена.
  - **«Назначенные мне».** Задача назначена Анне, `a[href="/assigned"]`: галочка, серое с причиной → доступно → «Подтвердить» → «выполнена».

*Группа 4.* `readme.test.ts`: `GROUPS` + группа «З», число пунктов.

**Автор** — два вызова в одной фазе, один гейт, один коммит (разрез между А и Б ломает пример).
- **А (Sonnet).** Учебный набор; снимки, тесты графа; `region-model.types.ts`, `region-controls.ts`, `control-ids.ts`, `assigned-tasks.view.ts`, `body-freeze.ts`, `example-gestures.ts`, `view-texts.const.ts`; закрепляющие группы 2 зеленеют без правки каналов.
- **Б (Sonnet `high`).** `dom-element.*`, `body-dom.ts`, `app.css`; `browser-page.ts`; браузерные сценарии; README и `readme.test.ts`; документы и `debt.md`. Флейк после двух попыток — Opus `high`.
- Прогон: `bun run check` и `bun run browser` (≥ 5 раз подряд).

**Аудит `dmg-security-auditor` (Sonnet):**
1. Причина только из вида: в `examples/web/src/{view,client}` нет литералов текстов доступности, `reason` совпадает с текстом ядра.
2. Текст только через `textContent`, `setAttribute` и `value`; `DomSinkScanner` зелёный; `title` и `aria-*` не несут строк людей, кроме причины.
3. `id` и `aria-describedby` — из имён Def и областей; уникальны по областям.
4. Отключённое с причиной не вызывает UC: нет `click`, охрана `submit`; сервер перепроверяет.
5. Чекбокс и список шлют только `on`, `off` или значения вариантов.
6. «Выполнить выбранные» у чужих поручений скрыто (Policy), причина раскрывает только текст ядра.

**Ревью `dmg-reviewer` (Sonnet `high`):** «DOM-тела тонкие» по решению 12; список изменённых тестов; нет слов трека в коде и документах.

## Было → станет

| Было | Станет |
|---|---|
| `ActionModel { name, label, enabled }`, `FormModel { …, enabled, … }` (`region-model.types.ts:7-30`) | + `reason?: string` (только у отключённого видом) |
| `FieldModel.widget: 'text' \| 'choice' \| 'person'` | + `'number' \| 'date' \| 'checkbox'`; + `help?`, `bounds?`, `checkbox?` |
| `RegionControls.field`: варианты → `choice`, иначе `person` по имени, иначе `text` | таблица решения 5 |
| кнопка: `disabled: !enabled \|\| revision === undefined`, причины нет | при `reason` — `aria-disabled`, `title`, `aria-describedby`, видимый текст, без `click`; иначе как раньше |
| поле: `text` или `select` | `input[type=text\|number\|date\|checkbox]`, `select`, `p.help` с id и `aria-describedby`; форма `novalidate` |
| `h()`: `class`, `type`, `name`, `disabled`, `draggable`, `tabindex`, `aria`, `data`, `text`, `value`, `checked`, `click` | + `id`, `title`, `min`, `max`, `step`, `novalidate`; `type` + `number`, `date` |
| «Назначенные мне»: строки без выбора, действия `openAssignee`, `close` | строки с галочкой (открытые), + `completeSelected` |
| `toggleTask(taskId)` — только `main` | `toggleTask(taskId, region = 'main')` |
| `BodyFreeze.assigned`: заморожены строки | + действия |
| `BrowserPage`: `back`, `url`, `waitUntil`, `clickText`, `waitFor`, `click` | + `press`, `tabTo`, `accessibility` |
| `taskCard`: `back`, `complete`, `assign` | + `remind` (поля `urgent`, `remindOn`) |

## Сохраняемое поведение

**Меняются при реализации** (спайк S3: 9 тестов в 5 файлах, 3 снимка):
- `ui-graph-provider.test.ts:61, :99/110, :641`;
- `example-views.test.ts:396, :425, :472`;
- снимки: chat `taskCard done` (`[🚫 Выполнить] [🚫 Напомнить]`); tg `taskCard done` (:261, `🚫 Напомнить`), tg `taskCard open — с датой` (:265, `Напомнить`).

**Остаются зелёными, но дополняются:** `region-frame.test.ts:46-47`; «три открытые задачи…» в `example-views.test.ts` — assert `reason`; `readme.test.ts`.

**Не меняются:**
- 19 снимков из 22; `PageRenderer` и его web-снимки.
- Тесты Ф3 (`conversation-press-disabled.test.ts`, `telegram-disabled.story.test.ts` и др.); `example-bot.test.ts`.
- Тесты `web-ui` (`page-form-model.test.ts` и др.).
- Браузерные 12 (Ф1–Ф2): `clickText` остаются однозначными.
- Составы: `checks/package-manifest.*`, `track-references`, `browser-split`, сканеры.
- Решения о видимости и доступности — ядро; страница лишь показывает причину.

## Внешние зависимости

Новых нет. `dmg-core v0.6.3`: UC и Policy неизменны. Chrome 150, клиент `browser/` из Ф1–Ф2. `Accessibility.*` и `Input.*` CDP — встроены в Chrome.

## Открытые вопросы

Стратегических нет. Тактика — в `summary.md` (переигрывается дёшево).

## Правила (ID)

dmg-core: TST-04, TST-05, TST-08, TST-09, CODE-02, CODE-04, ARC-09.
dmg-ui: `DomSinkScanner`, `BrowserGlobalScanner`, `CoreImportScanner`, UI-27, решения D-UI-85, D-UI-98, D-UI-100, D-UI-103, D-UI-105. Новое — **D-UI-106**.

## Документы

| Документ | Что |
|---|---|
| `docs/decisions.md` | **D-UI-106** «Страница: причина отключённого и вид поля в DOM примера» — решения 1–7, 9, 11–13; *Отвергнуто* (нативный `disabled`, только `title`, скрыть, поля в `create`, значения в `PageFormField`); *Не проверено* (живые скринридеры, Firefox и Safari, порядок вариантов булева у переопределённых подписей, `isoDateTime`); *Переиграть*. Пометки «дополнено D-UI-106»: D-UI-85, D-UI-98, D-UI-100 |
| `docs/guides/web-channel.md` | §9 «Вид поля и причина на странице» — что решает пакет, что — приложение; §11 абзац «Представления на DOM»; §13 причина текстом, id из Def; §15 «Когда браузерный тест» — клавиатура и доступность, `press`, `tabTo`, `accessibility`, счётчик `send` |
| `debt.md` | **DEBT-UI-56** (формат даты в `FieldShape`); «Последний выданный ID» → 56; DEBT-UI-42 — `toggleTask(…, region)` в «Место» |
| `examples/web/README.md` | решение 10 |
| `llms.txt` | править только при фактическом расхождении |
| прочие гайды, `README.md` пакета, `discussion.md` | не затронуто; `discussion.md` — Ф7 |

## Что сломано в `0.4.0`

Контракты потребителей не ломаются: `web-ui`, ядро и каналы не меняются. Для потребителей `dmg-ui/testing`: у карточки учебного набора новое действие `remind` (меняются снимки и тесты графа на учебном наборе).

## Критерии приёмки

1. `bun run check` зелёный: тестов не меньше 5157 − переписанные + новые; 22 снимка, изменены ровно 3, diff в отчёте.
2. `bun run browser` зелёный: 12 прежних + новые, ≥ 5 прогонов подряд; осиротевших `chrome` и `dmg-ui-chrome-*` нет.
3. Причина: `aria-disabled`, нет `disabled`, `title`, видимый текст, AX-описание = текст вида; достижимо Tab; Enter и пробел ничего не отправляют.
4. Поле по `kind`: модель под обычными тестами, DOM — браузерным сценарием; подсказка и пример — в DOM и AX.
5. «Выполнить выбранные» в «Назначенные мне»: выбор и исполнение (самоназначение), у чужих поручений скрыто.
6. Беседа и Telegram: подсказка, пример, «Да»/«Нет» закреплены; код каналов не менялся.
7. `packages/{web-ui,chat-ui,tg-bot,core}/src` без правок; `git diff package.json bun.lock` пуст.
8. Решений в DOM-телах нет (решение 12); сканеры зелёные; пример собирается.
9. README: группа «З» и правила, `readme.test.ts` зелёный.
10. D-UI-106, пометки D-UI-85/98/100; DEBT-UI-56; слов трека («Ф4», «ФР-») в `docs packages examples browser` нет.
11. Аудит без `error` по пунктам 1–6.

## Риски

- Флейк браузерных (DEBT-UI-55): новых таймеров нет; 5 прогонов подряд.
- `forgetForm` после успеха возвращает чекбокс в исходное — проверяет сценарий `remind`.
- Тесты графа с числами узлов хрупки к действиям учебного набора.
- Порядок вариантов булева — допущение, в D-UI-106.
- Шум на странице: серые кнопки с причиной на пустом списке; чек-лист Б1…Ж2 перечитать вживую.
- Скринридеры вживую и Firefox/Safari не проверяются — «Не проверено» и З4.

## Отчёты

**Red-тесты** (`dmg-test-designer`, Sonnet `high`). 5 новых файлов, 7 изменённых; `bun test` 5179 / 69 красных, браузерные 12 / 23. Набор проверен прототипом вне репо — нашёл 4 ошибки тестов: `remind` даёт `stayed`, а не `moved`; `stayed` перечитывает `listTasks`, поэтому «UC не вызван» — «нет записывающих UC»; выбор в «Назначенные мне» после выполнения остаётся; параллельные `accessibility` ломают `nodeId`. Отклонение: в описании поля `title` есть «Пределы: не пустое» (`minLength: 1`).

**Автор, часть А** (Sonnet). Учебный набор, модели `view/`, `ControlIds`, снимки — ровно 3. Сверх брифа — `v.description` у полей `remind` (правило графа UI-14). `bun test` 5253 / 7 (только README).

**Автор, часть Б** (Sonnet `high`). DOM, `h()`, `app.css`, `BrowserPage.press/tabTo/accessibility`, README, документы. `check` 5260 / 0. Гейт orchestrator поймал 2 красных браузерных за 9 прогонов:
- **Порча кадров DevTools.** Корень нашёл orchestrator: `CdpConnection.receive` получал перемешанную строку (обрывки `Page.frameNavigated` поверх ответа `DOM.getDocument`), `JSON.parse` падал, соединение закрывалось. Причина — `permessage-deflate` клиента WebSocket Bun 1.4.4. С `perMessageDeflate: false` — 0 из 30 прогонов файла (до правки ≈1 на 6–18). Это и есть корень DEBT-UI-55 (тот же симптом «Соединение DevTools закрыто»), долг снят; знание — пометка в D-UI-103. Испорченное сообщение теперь отказывает ожидающих понятной ошибкой (тест без браузера).
- **«Назначенные мне»** (1 из ~25). Не воспроизведено. Гипотеза: ожидание срабатывало на приглушённом прежнем теле при загрузке области. Сценарий ждёт `aria-busy="false"` и доступную галочку.

**Аудит** (`dmg-security-auditor`, Sonnet). `error` нет. 1 warn: защита кнопки держится на отсутствии `click` — закрыто, браузерный тест считает `WebSocket.send`. 3 info, действий не требуют.

**Ревью** (`dmg-reviewer`, Sonnet `high`). `error` нет; решение 12 соблюдено, изменённые тесты совпадают со списком.
- 3 warn: чекбокс без модели `on`/`off` в DOM → бросок; отклонение от границ (`CdpConnection`) принято и записано в D-UI-106; тавтология Def в `task-card.test.ts` → удалена.
- 8 info. Взяты в правки: дубль условия в `form()`; `aria-describedby` при `help` — в перечень D-UI-106; функциональный хвост З3 README; тесты клиента — в `browser/browser-page.browser.test.ts`.
- Кандидаты в чистку сняты в фазе: «подпись Def», два «детерминизм» `ControlIds`, причины `next`/`prev` в `example-views`, лишний `expect` после `tabTo` (тест удалён).
- Флейк калибровки истории под нагрузкой (≈3 из 30 при load ≈ 8) — DEBT-UI-57.

**Итог:** `check` 5258 / 0, 22 снимка (изменено 3), 248 файлов; `browser` 34 / 0 ×6 в 7 файлах; `package.json`, `bun.lock`, `exports`, `packages/*/src` (кроме теста графа) не менялись. `dmg-ui 83d56a3`.

