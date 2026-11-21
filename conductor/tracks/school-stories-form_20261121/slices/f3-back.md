# Бриф среза: Ф3. «Назад» — автокнопка беседы

Черновик дал `dmg-tech-lead`; записан оркестратором. Основание — `plan.md` §«Фаза 3», spec ФР-6, ФР-7, ФР-10, Р-1, Р-2, Р-3, Р-5, КП-4, КП-5.

## Границы

Правим:

- `ui/open-school/src/school/school-{info,community,reviews}.screen.ts` — Def;
- `ui/open-school/src/school/school-{info,community,reviews}.scode.ts` — код экранов;
- `ui/open-school/src/school/school-{info,community,reviews}.scode.test.ts` — тесты этих экранов (пересматриваются целиком, TST-08);
- `runners/u7-bot/src/ui/bot/school/school-{info,community,reviews}.view.ts` — представления канала;
- `runners/u7-bot/src/ui/bot/open-school-bot-screens.test.ts` — сценарий экранов на Telegram;
- `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts` и `runners/u7-bot/src/ui/bot/__snapshots__/open-school-bot.preview.test.ts.snap`;
- `runners/u7-bot/tests/e2e/school.e2e.test.ts` — строки 95, 120, 133, 136, 147, 163.

Не трогать (зафиксировано планом, Р-1):

- `runners/u7-bot/src/controllers/streams/stories/stream-catalog.story.ts`, `stream-catalog.story.test.ts`, `controllers/streams/ui-spec.md`, `runners/u7-bot/src/controllers/shared/buttons.ts` — «⬅️ Назад в школу» **старого** каталога потоков;
- `runners/u7-bot/src/bridge/update-routes.ts`, `runners/u7-bot/src/bridge/school-bridge-story.test.ts`;
- `runners/u7-bot/tests/e2e/main-menu.e2e.test.ts`, `runners/u7-bot/tests/e2e/curious-showcase.e2e.test.ts`;
- `runners/u7-bot/tests/e2e/school.e2e.test.ts:106` — нажатие кнопки старого каталога;
- `conductor/` (кроме брифа и `summary.md` трека), `data/`, `node_modules/`, репо пакетов.

Документы пакета: срез не правит `dmg-core`, раздел «Документы» не заполняется. `conductor/architecture/*` и роль `dmg-ui-author` — Ф5.

## Решения брифа

1. **Вариант `back` не убираем.** В представлениях убирается и локальная `options`, и аргумент у `kit.message(...)` — `ViewKit.message` по умолчанию берёт `this.options` (`dmg-ui/packages/chat-ui/src/view/view-kit.ts:27`). Образец — `runners/u7-bot/src/ui/bot/school/school-hub.view.ts:10,18` (`kit.message` без аргумента).
2. **`hub` снимается во всех трёх слоях сразу** (Def, `.scode.ts`, тесты). Наполовину снятый `hub` — бросок `ScreenLogic`.
3. **`actions` у `schoolInfo` и `schoolCommunity` не задаётся вовсе** (ключ опускается: `actions?` в спеке Def, дефолт `actions = {}` в коде экрана). Если `tsc`/ревьюер потребует явности — `actions: {}`.
4. **`/back` в e2e моста не проверяется:** `update-routes.ts` отправляет любую команду старому механизму (Р-3), поэтому КП-5 «хаб → Сообщество → `/back` → хаб» закрывается канальным тестом без моста.
5. **Проверку «варианта `back` нет» в `open-school-bot.preview.test.ts` переписать, не удалять** (ФР-6): два плеча — путь пуст (варианта нет) и путь не пуст (ровно один, подпись «Назад»). Тестов столько же.
6. **Снимки:** сначала прогон без `--update-snapshots`, сверка диффа глазами (ожидаемый — ниже), потом обновление (TST-05). Новых снимков нет.
7. **`school.e2e.test.ts:106` не правится** — кнопка старого каталога (Р-1).

## Шаги

### 1. `dmg-test-designer` — red-тесты (в этом порядке, после каждого шага прогон)

1. `ui/open-school/src/school/school-reviews.scode.test.ts` — списки доступного без `hub`: `['hub']` → `[]` (дважды), `['hub','next']` → `['next']`, `['hub','next','prev']` → `['next','prev']`, `['hub','prev']` → `['prev']`; названия тестов — без «Назад в школу»; удалить тест ««Назад в школу» — moved на хаб» и `HUB_ID`; шапку файла и `describe` привести в соответствие («листание»).
2. `ui/open-school/src/school/school-info.scode.test.ts`, `school-community.scode.test.ts` — удалить `describe` с тестом ««Назад в школу» — moved на хаб»; убрать ставшие неиспользуемыми `HUB_ID`, `trace`, `requestTrace` из импорта; шапка файла.
3. `runners/u7-bot/src/ui/bot/open-school-bot.preview.test.ts` — `composed(def, example, back = true)`; `describe` «сведения и отзывы — без варианта back» переписать на два теста на экран: «путь пуст — варианта `back` нет, `[⬅️ Назад в школу]` нет» и «путь не пуст — ровно один `Назад`». Шапка файла: `back` — автокнопка беседы.
4. `runners/u7-bot/src/ui/bot/open-school-bot-screens.test.ts`:
   - тест с нажатиями перевести на `'Назад'` (название, `person.press('Назад')` дважды, `labels()` содержит `'Назад'` и не содержит `'⬅️ Назад в школу'`);
   - новый: «отзывы: «След.» → «Назад» → хаб — замена, а не возврат на страницу» (`/start` → `💬 Отзывы` → `След. ▶️` → `Назад` → текст места — заголовок хаба, счётчика `· i/N` нет);
   - новый: «хаб → Сообщество → `/back` → хаб» (`/start` → `👥 Сообщество`, в подписях `Назад` → `say('/back')` → заголовок хаба). Этот тест до правок **зелёный** — страж КП-5, не red-тест: так и записать в отчёт шага.
5. `runners/u7-bot/tests/e2e/school.e2e.test.ts` — `'⬅️ Назад в школу'` → `'Назад'` в строках 95, 133, 136, 163; названия тестов 120, 147 — «Назад». Строка 106 — без изменений.

Отчёт шага: список удалённых проверок строками «что защищал → где покрыто», список переписанных.

### 2. `dmg-ui-author` — реализация

Порядок: Def → `.scode.ts` → представления → снимки (таблицы ниже). Прогон `bun run arch:check` (CH-01 меряет примеры «с `Назад`») и `bun run graph`.

### 3. Оркестратор

Гейт `bun run check`, `bun run arch:check`, `bun run graph`, `CI=true bun test`, `git diff --numstat`, grep-критерии; ревью `dmg-reviewer`; коммит; `summary.md` — «было → стало», удалённые тесты, строка «`back` экрана вне пути — без ответа» (ФР-10).

## Было → станет

### Def (`ui/open-school/src/school/`)

| Файл | Было | Станет |
|---|---|---|
| `school-info.screen.ts` | импорт `type AnyScreenDef`, импорт `SchoolHubScreenDef`, `actions: { hub: { label: '⬅️ Назад в школу', … } }`, JSDoc «Возврат в хаб — явное действие» | импорт `ScreenDef`; импорт `SchoolHubScreenDef` удалить; блок `actions` удалить; JSDoc — «Возврат в хаб — автокнопка «Назад» беседы (D-UI-108)» |
| `school-community.screen.ts` | то же | то же |
| `school-reviews.screen.ts` | импорт `type AnyScreenDef`, импорт `SchoolHubScreenDef`, `hub` в `actions` | импорты почистить; `hub` удалить; `actions` — только `prev`, `next` |

### Код экранов (`.scode.ts`)

| Файл | Было | Станет |
|---|---|---|
| `school-info.scode.ts` | `type ActionSteps` в импорте, `SchoolHubScreenDef`, `override readonly actions … { hub: { done: … } }` | `type ActionSteps` и `SchoolHubScreenDef` убрать, override `actions` удалить |
| `school-community.scode.ts` | то же | то же |
| `school-reviews.scode.ts` | `SchoolHubScreenDef`, `hub: { done: () => SchoolHubScreenDef.at({}) }` | импорт убрать, `hub` удалить; `prev`/`next` без изменений |

### Представления (`runners/u7-bot/src/ui/bot/school/`)

| Файл | Было | Станет |
|---|---|---|
| `school-info.view.ts` | JSDoc про «вариант `back` убран»; `const options = kit.options.filter((option) => option.kind !== 'back');`; `kit.message(…, options)` в двух местах | JSDoc про автокнопку; строку `options` удалить; `kit.message(…)` без аргумента |
| `school-community.view.ts` | то же | то же |
| `school-reviews.view.ts` | JSDoc про «вариант `back` убран»; фильтр; `kit.message(…, options)` в трёх местах (заголовок в двух ветках и карточка) | JSDoc про автокнопку; фильтр удалить; `kit.message(…)` без аргумента |

Тексты экранов (`TextBuilder`) не меняются.

### Тесты

| Файл | Было | Станет |
|---|---|---|
| `school-info.scode.test.ts` | тест ««Назад в школу» — moved на хаб» | **удалить**: защищал ручной переход, отменён ФР-6; покрыто сценарием канала «Инфо → Назад → хаб» (`open-school-bot-screens.test.ts`) — шаг пути беседы |
| `school-community.scode.test.ts` | то же | **удалить**: покрыто «хаб → Сообщество → `/back` → хаб» |
| `school-reviews.scode.test.ts` | то же + списки доступного с `hub` | **удалить** тест перехода (покрыто «Отзывы → След. → Назад → хаб»); списки переписать без `hub` — доступность `prev`/`next` (Р-5) остаётся под защитой |
| `open-school-bot.preview.test.ts` | ««Назад» одно — «⬅️ Назад в школу»» | переписать (решение 5): пустой путь — нет `back`; непустой — ровно один `Назад` |
| `open-school-bot-screens.test.ts` | нажатие `'⬅️ Назад в школу'` | перевести на `'Назад'`; +2 новых теста (шаг 1.4) |
| `school.e2e.test.ts` | `'⬅️ Назад в школу'` в четырёх строках | `'Назад'`; строка 106 не трогается |

### Снимки `__snapshots__/open-school-bot.preview.test.ts.snap`

`DialogRenderer.screen` зовёт `compose(view, false)`, поэтому в примерах путь пуст и `[Назад]` не появляется — уходит только ручная кнопка.

| Ключ | Было | Станет |
|---|---|---|
| `schoolHub full`, `schoolHub noMentors` | — | без изменений |
| `schoolCommunity full` | строка `[⬅️ Назад в школу]` | строки вариантов нет |
| `schoolInfo withSite`, `schoolInfo noSite` | то же | то же |
| `schoolReviews empty` | то же | `"💬 Пока нет отзывов о школе."` без строки вариантов |
| `schoolReviews single` | то же | вариантов нет (`prev`/`next` скрыты) |
| `schoolReviews middle` | `[◀️ Пред.] [След. ▶️] [⬅️ Назад в школу]` | `[◀️ Пред.] [След. ▶️]` |
| `schoolReviews unknownNames` | `[⬅️ Назад в школу]` | вариантов нет |

Если в диффе появился `[Назад]` или поплыл текст экрана — это дефект, а не ожидаемый дифф.

### Граф

Снимаются 3 узла действий и 3 ребра `leadsTo` (`…/schoolInfo/hub`, `…/schoolReviews/hub`, `…/schoolCommunity/hub` → `schoolHub`): было 198 узлов / 259 рёбер, станет 195 / 256. Числа — в `summary.md`. `StoryTree.roots()` — `[exploreSchool]`, без изменений.

## Сохраняемое поведение

- Тексты экранов, `label`, `description`, примеры, схема `data` — без изменений.
- Действия хаба (`streams`, `reviews`, `community`, `info`, `mainMenu`), выходы — без изменений.
- Доступность листания: `prev` при `index > 0`, `next` при `index < total - 1`, `Availability.hidden()`. На экране максимум три варианта: `[◀️ Пред.] [След. ▶️] [Назад]` — разных слов (ФР-7, CH-01).
- Возврат: «Назад» из любой карточки отзывов — в хаб, не на предыдущую страницу; `/back` — то же (TG-04: команда раньше таблицы).
- `/help` на экране школы — справка старого механизма (Р-3); `/start` — главное меню старого. Тексты `OPEN_SCHOOL_BOT_TEXTS` не меняются.
- «⬅️ Назад в школу» старого каталога остаётся.
- Тесты, закрепляющие состав модуля: `scripts/open-school.graph.test.ts` (виды четырёх экранов, `presents`, `reads`), `scripts/ui-file-names.test.ts` (`NM-01`) — новых файлов нет. Числом узлы/рёбра ни один тест не закрепляет.

## Внешние зависимости

| Зависимость | Что используем | Меняем? |
|---|---|---|
| `dmg-ui` `v0.5.1`: `ScreenComposer` | вариант `back` при непустом пути, подпись `'Назад'` (`view/screen-composer.ts`, `view/view.const.ts`) | нет |
| `dmg-ui`: `ViewKit.message` | дефолт `options = this.options` — на нём решение 1 | нет |
| `dmg-ui`: `ScreenDef` / `ScreenCode` | `actions?` в спеке, дефолт `actions = {}` | нет |
| `dmg-ui/tg-bot`: `TelegramSignals` | `/back` → сигнал `back` (TG-04) | нет |
| `dmg-ui/chat-ui`: `ConversationScreens.back` | путь непуст → шаг назад | нет |
| Мост `update-routes.ts` | команды — старому: ограничивает e2e (решение 4) | нет |
| `dependsOn` | новых связей модулей нет | нет |

## Открытые вопросы

Нет: оба вопроса черновика решены оркестратором.

- Критерий фазы «`grep -rn "Назад в школу" ui/ runners/u7-bot/src` — пусто» противоречит «Не трогать» (старый каталог). Читается как `ui/` + `runners/u7-bot/src/ui/`; прочие вхождения — старый каталог (Р-1). Формулировка критерия в `plan.md` уточнена.
- ФР-10 «`back` экрана вне пути — без ответа»: пакет при пустом пути показывает тот же вид (`conversation-screens.ts` → `show()`); тестом не закрываем (так и в spec), строкой в `summary.md`.

## Правила (ID rules.md)

- **TST-08** — удаление трёх проверок `hub` и правка списков; каждое удаление — строкой «что защищал → где покрыто» в отчёт и `summary.md`.
- **TST-05** — правки в границах среза; снимки обновляются после сверки диффа глазами.
- **CODE-04** — JSDoc представлений и шапки тестов переписать по факту (комментарий про «второй Назад» стал ложью).
- **CH-01** — примеры экранов меряются «с `Назад`»; подпись короче прежней; проверка — `bun run arch:check`.
- **UI-02, UI-07** — экраны без действий остаются в сторис и достижимы от входа.
- **NM-01** — новых файлов нет.

## Критерии приёмки

1. `grep -rn "Назад в школу" ui/ runners/u7-bot/src/ui` — пусто (выполнено; прочие вхождения — старый каталог, Р-1).
2. `grep -rn "kind !== 'back'" runners/u7-bot/src` — пусто.
3. `grep -rn "hub" ui/open-school/src/school/school-{info,community}.{screen,scode}.ts` — пусто; в `school-reviews.scode.ts` `hub` нет.
4. `git diff --stat runners/u7-bot/src/ui/bot/open-school-bot.const.ts` — пусто.
5. `CI=true bun test` — 0 fail; зелёные новые тесты шага 1.4 и e2e.
6. Число тестов: −3 (unit `hub`), +2 (канальные), `preview` переписаны внутри тех же трёх — обосновано в `summary.md`.

Ревью фазы (правки оркестратора): три отрицания `not.toContain('⬅️ Назад в школу')` и плечо «путь пуст» из `open-school-bot.preview.test.ts` сняты — TST-08 «тест-некролог», отрицание удалённого имени новый код не защищает; `preview` — по одному тесту «путь не пуст — ровно один «Назад»» на экран (3, как было).

Факт вне среза (в `summary.md` и долг C-DEBT-58): на живом мосту `update-routes.ts` отправляет **любую** команду старому механизму (Р-3), поэтому `/back` до беседы не доходит — до снятия моста возврат работает автокнопкой «Назад», `--/back` вернётся вместе с правилом моста (тест `/back` без моста проверяет путь беседы, а не моста).
7. Снимки: изменены ровно 7 ключей из таблицы; в диффе нет `[Назад]`.
8. `bun run check` и `bun run arch:check` — код 0.
9. `bun run graph` — 195 узлов / 256 рёбер; `StoryTree.roots()` — `[exploreSchool]`.
10. В диффе нет правок моста, `controllers/**`, `main-menu.e2e.test.ts`, `curious-showcase.e2e.test.ts`, `school.e2e.test.ts:106`.
11. `dmg-reviewer` без `error`; в `summary.md` — «было → стало» и строка «`back` экрана вне пути — без ответа».
