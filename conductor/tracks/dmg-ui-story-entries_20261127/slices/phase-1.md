# Бриф среза: dmg-ui / Фаза 1 — свойство `startsFrom` узла `story`

Режим «Стандарт». Репо `~/dev/tools/dmg/dmg-ui`, база `69f4efe` (`v0.10.2`). Черновик — `dmg-tech-lead` (Sonnet), приёмка — оркестратор (Opus), 2026-11-27. Spec — [../spec.md](../spec.md), план — [../plan.md](../plan.md).

## Приёмка (оркестратор)

- Бриф принят без переписывания; выборочно сверено: `UI_PROPS.story` — `v.strictObject`, последний номер решения пакета — `D-UI-132`, DISC-UI-9 — `discussion.md:82`.
- **Номер решения** — в этом брифе `D-UI-N` (следующий за последним в `docs/decisions.md` пакета); в `conductor/` номер пишется после тега (DOC-07).
- **Пересмотр тестов** сводится к одному тесту (`ui-graph-provider.test.ts:257-279`): рукописных узлов `story` в пакете нет. Шаг DeepSeek по списку не нужен — тест правит автор в шаге реализации (отступление от таблицы «Модели и усилие» — строкой в `summary.md`). DeepSeek flash остаётся на шаге версии.
- `TaskCard/back` → `TaskList` даёт вход `action` в `planTasks` — следствие Р-2 (владелец действия вне сторис); пример идёт в `D-UI-N`.

## Границы

Правится только `packages/core/src/graph/` (пути — от него).

| Файл | Что |
|---|---|
| `ui-story-entries.ts` (новый) | класс `UiStoryEntries` |
| `ui-story-entries.types.ts` (если понадобится) | типы класса (простые, по образцу соседей) |
| `ui-nodes.ts` | `storyNode` (стр. 85–113) пишет `startsFrom` в `props` |
| `ui-props.ts` | `UI_PROPS.story` (стр. 52) — ключ `startsFrom` |
| `ui-props.types.ts` | `UiStoryProps` (стр. 59) и тип записи входа `UiStartsFromProps` |
| `ui-graph-reader.ts` | не меняется: `StoryView` выводится из схемы (`ui-graph-reader.types.ts:13`) |
| `ui-kinds.ts` | `description` узла `story` (стр. 66) — шаг документов; `UI_VERSION` (стр. 11) — шаг версии |
| `ui-graph-provider.test.ts` | единственный ломающийся тест (стр. 257–279) |

**Не трогать:** манифесты, `ui-edges.ts` (рёбра не меняются), `rules/*` (UI-07, UI-24; новых правил нет — Р-7), каналы, `packages/example`.

**Поставщик графа ядра** — `UiGraphProvider` (`ui-graph-provider.ts:21`), `contribute()` (стр. 49) вызывает `new UiNodes(set, apps, ids).list()` и `new UiEdges(set, apps, ids).list()`. Конструкторы не меняются.

**Версии поставщиков** (`0.10.2` → `0.11.0`, шаг версии): `package.json:3`; `core/src/graph/ui-kinds.ts:11` (`UI_VERSION`, тест сверяет с `package.json`); `chat-ui/src/graph/chat-kinds.ts:14` (`CHAT_VERSION`); `tg-bot/src/graph/telegram-graph.const.ts:7` (`TELEGRAM_VERSION`); `web-ui/src/page-channel.const.ts:5` (`PAGE_VERSION`); `README.md:41`, `README.md:90` (`#v0.10.2` в примерах).

## Решения брифа

1. **Один класс `UiStoryEntries`** (`graph/ui-story-entries.ts`), конструктор `(set: AnyUiSetDef, apps: readonly AnyUiAppDef[], ids: UiIds)` — как у `UiEdges`. Внутри `new DomainIds(set.app)` (из `dmg-core/graph`, как `ui-edges.ts:11,38`). API: `of(story: AnyStoryDef): readonly UiStartsFromProps[]`. Индекс «экран → сторис, включающие его» строится один раз в конструкторе. `UiNodes` создаёт класс в своём конструкторе и вызывает `of(story)`. Источник — только Def (ФР-1).
2. **`id` события — как у `notifiedBy`:** `this.domain.event(notification.event)` (образец — `ui-edges.ts:150-155`).
3. **Схема записи — `v.variant('via', […])` из `v.strictObject`** (прецедент — `recipients`, `ui-props.ts:75`): `entry` — `{via, from, screen, name}`; `notification` — `{via, from, screen, event}`; `action`, `redirect` — `{via, from, screen}`. Лишний ключ — отказ; `name` и `event` обязательны в своей ветке.
4. **Место ключа** — после `outcomes`, перед необязательным `access` (порядок ключей фиксирован: `ui-nodes.ts:42`, `ui-props.ts:34`). Свойство есть всегда, пусто — `[]`.
5. **Чтение (ФР-3)** — `UiGraphReader.stories()` отдаёт `startsFrom` через вывод типа из схемы; новых методов нет, нужен тест.
6. **`packages/example` не меняется** — недостающие случаи — мини-сценами `UiScene` в тестах.

## Def и источники каждого вида (Р-2, Р-5)

Рёбра сейчас (выборку повторить из Def):

| Ребро | Откуда | Выборка в `ui-edges.ts` |
|---|---|---|
| `entry` | приложение UI → экран | `spec.apps` → `Object.values(app.entries)` → `entry.address.screen` (стр. 100–102) |
| `links` | уведомление → экран | все `module.notifications` набора → `notification.links()` (стр. 154) |
| `leadsTo` | действие → экран | экраны модулей → `Object.values(screen.actions)` → `action.targets()` (стр. 125); источник — `ids.action(screen, action.name)`; переход на свой экран не добавляется; действие с `uc` тоже даёт ребро |
| `redirects` | сторис → экран | `Object.values(story.outcomes)`, `outcome.after instanceof Address` → `outcome.after.screen` (стр. 69–72); `'back'`, `'home'` рёбер не дают |

Записи `startsFrom` сторис S («экран S» — любой из `S.screens`, не только `start`):

| `via` | `from` | `screen` | Дополнительно | Условие |
|---|---|---|---|---|
| `entry` | `ids.app(app)` | `ids.target(entry.address.screen)` | `name` — ключ в `app.entries` | все `spec.apps`; экран ∈ S |
| `notification` | `ids.notification(n)` | `ids.target(screen)` из `n.links()` | `event` — `domain.event(n.event)` | уведомления набора; экран ∈ S |
| `action` | `ids.action(owner, action.name)` | `ids.target(target)` из `action.targets()` | — | цель ∈ S **и** `owner` ∉ S |
| `redirect` | `ids.story(T)` | `ids.target(outcome.after.screen)` | — | `T ≠ S`, `after instanceof Address`, цель ∈ S **и** цель ∉ `T.screens` |

**Дедуп** — по `(via, from, screen)`, у `entry` ещё по `name`: два исхода T в один экран — одна запись; дубль в `links()` — одна; два входа приложения на один экран с разными `name` — две. Экраны вне набора (`dmg-ui/orphan/...`) в S не попадают.

## Правило общего экрана на учебном наборе

`TaskList` ∈ `planTasks` (`[TaskList]`) и `finishTasks` (`[TaskList, TaskCard]`).

- `TaskList.open` → `TaskCard`: для `finishTasks` владелец ∈ S — не вход; в `planTasks` цели нет.
- `TaskCard.back` → `TaskList`: для `planTasks` владелец ∉ S — вход `action`; для `finishTasks` — не вход.
- Исход `created` обеих сторис → `TaskList.at(page 0)`: цель ∈ экранам сторис-источника — записи `redirect` нет ни у одной. В учебном наборе `redirect` не бывает — нужна мини-сцена.

Ожидание для `UiGraphProvider` на `apps: [ExampleStubUiAppDef]` (`ui-graph-provider.test.ts:40`) — для сверки, в тест не зашивать (ожидание строится из Def):

| Сторис | Записи |
|---|---|
| `planTasks` | `entry` `start` → `TaskList`; `action` `MainMenu/tasks`, `UserCard/tasks`, `TaskCard/back` → `TaskList` |
| `finishTasks` | `entry` `start`; `action` `MainMenu/tasks`, `UserCard/tasks` → `TaskList` |
| `followAssigned` | `entry` `assigned` → `AssignedTasks`; `notification` ×2 (разные `event`); `action` `MainMenu/assigned` |
| `startWork` | `[]` |
| `viewUser` | `action` `AssignedTasks/openAssignee`, `ProfileSummary/card` → `UserCard` |
| `checkProfile` | `action` `MainMenu/profile` → `ProfileSummary` |

## Порядок записей (Р-5)

1. По виду: `entry` → `notification` → `action` → `redirect`.
2. Внутри вида — по `from`, затем по `screen`, через `GraphId.compare` (`dmg-core/graph`; им же `Graph` сортирует узлы и рёбра, `graph.ts:201-206`); `localeCompare` не использовать (`graph.ts:209`).
3. При равных `from` и `screen` — по `name` (кодовые единицы).

Порядок не зависит от порядка объявления Def.

## Схема

- `UI_PROPS.story` (`ui-props.ts:52-60`) — `v.strictObject({hint?, callers, goal, start, outcomes, access?})`; лишний ключ — отказ.
- Добавить `startsFrom: v.array(<variant из п. 3>)`, тип `UiStartsFromProps` (union по `via`) и `readonly startsFrom: readonly UiStartsFromProps[]` в `UiStoryProps` с комментариями.
- Узел без `startsFrom`: `UiGraphReader.parse` вернёт `undefined`; тест отказа — на `v.safeParse(UI_PROPS.story, …)`.

## Сохраняемое поведение

- Прогон tech-lead на копии (обязательный ключ + заглушка `[]`): 5727 pass, **1 fail** — `ui-graph-provider.test.ts:257-279` («сторис: вызывающие, цель, старт и исходы…», `toEqual` полных `props` `planTasks`). Правка — ожидание `startsFrom` из Def, не заглушка.
- Рукописных узлов `story` в тестах, правилах, фикстурах (`core/testing/ui-arch.ts`, `chat-ui`, `tg-bot`, `gen`) нет — все графы строятся из Def; фабрики узлов нет.
- Не затрагиваются: `ui-graph-provider.test.ts:140-170` (набор видов), `checks/package-manifest.test.ts:100`.
- Рёбра, правила UI-07 и UI-24, манифесты, каналы, `props` остальных видов узлов — прежние.

## Мини-сцены `UiScene` (ФР-4)

Учебный набор уже даёт: `entry` с `name`; `notification` с двумя `event`; `action` и общий экран `TaskList`; внутренний переход (`TaskList/open` для `finishTasks`); пустой список (`startWork`).

Мини-сцены (`core/testing/ui-arch.ts:85`):
- **`redirect`:** две сторис с разными экранами, у T исход `UiScene.outcome(screen, Address)` (стр. 202) на экран S — запись у S, нет у T.
- **Вход не в `start`:** сторис `[a, b]`, вход приложения `UiScene.entry(b)` или уведомление `links: () => [b]` — `screen` = `b`.
- **Общий экран и `redirect`:** экран в двух сторис, исход одной — на него; записей нет.
- **Исход в свой экран** — записи нет.
- **Порядок:** входы разных видов в «неудобном» порядке объявления; **дедуп:** два исхода в один экран.
- **Несколько приложений (Р-6):** `UiGraphProvider` напрямую с двумя приложениями (как `ui-graph-provider.test.ts:40`).

## Правила (ID)

Новых нет (Р-7). Применимы: UI-07 (не меняется), UI-24 (не меняется; `leads` — не вход, Р-4), UI-22 (записи не ведут в `orphan`); требования к коду роли проекта — класс с зоной ответственности, простые типы в `*.types.ts`, комментарии по CODE-04.

## Документы (шаг `documentarian`)

`docs:impact` и `covers:` в `dmg-ui` нет — список собран grep.

| Что | Где | Действие |
|---|---|---|
| Решение | `docs/decisions.md` — `D-UI-N` (максимум + 1) | Р-1…Р-8, пример `TaskCard/back`; «Что сломано» (обязательный ключ схемы узла `story`, `props` каждой сторис графа меняются); «Переиграть» (Р-3: вывод свойств после всех поставщиков в `dmg-core`); расхождение Р-6 с рёбрами `includes` — сознательное |
| Строка узлов графа | `docs/decisions.md`, D-UI-12 (стр. 320) | уточнение: `startsFrom` у `story` |
| Описание вида | `graph/ui-kinds.ts:66` | узел несёт входы (`startsFrom`) |
| Каталог правил | `docs/reference/rules.md` | не затронут |
| Гайды | `docs/guides/story-screen-notification*.md` | grep места обхода не нашёл; documentarian перепроверяет |
| `discussion.md` | DISC-UI-9 (стр. 82) | удалить; «Последний выданный ID: DISC-UI-10» не трогать |
| `llms.txt` | — | не затронут |
| README | `README.md:41`, `:90` | шаг версии |

## Критерии приёмки

1. `bun run check` и `bun run smoke git+file://…` зелёные; тестов — 5728 + тесты `startsFrom`, рост объяснён.
2. Тесты `UiStoryEntries` и графа: четыре вида; `entry` с `name`; `notification` с `event` (то же, что у `notifiedBy`); вход не в `start`; внутренний переход и исход в свой экран — не вход; общий экран (`planTasks`/`finishTasks`); пустой список; порядок детерминирован и не зависит от порядка Def; дедуп.
3. Схема отвергает узел `story` без `startsFrom`, запись с лишним ключом, `name` у `action`; `UiGraphReader.stories()` отдаёт `startsFrom` разобранным.
4. `ui-graph-provider.test.ts:257-279` — ожидание `startsFrom` из Def.
5. Версия `0.11.0` во всех местах; `D-UI-N` записан; `grep DISC-UI-9 discussion.md` пуст.
6. Не изменены: манифесты, `ui-edges.ts`, правила, `packages/example`, каналы.

## Риски

- Строгая схема ломает граф у потребителя с ручным узлом `story` — в пакете и u7-school таких нет.
- Р-6 и рёбра `includes` расходятся сознательно — в `D-UI-N`.
- Правило общего экрана без теста на `TaskList` молча сломается при рефакторинге — тест обязателен.

## Шаги

1. `dmg-test-designer` (Sonnet): тесты по критериям 2–3, читатель, мини-сцены; запуск — красные по существу.
2. Автор (Opus, `dmg-ui-author`): `UiStoryEntries`, `UI_PROPS.story`, `UiStoryProps`, `UiNodes.storyNode`; правка `ui-graph-provider.test.ts:257-279`.
3. `dmg-reviewer` (Opus).
4. `documentarian` (Sonnet) — по таблице «Документы».
5. DeepSeek flash — версия `0.11.0`.

---

## Отчёты

### Отчёт `dmg-test-designer` (Sonnet, red)

- Файлы: `ui-story-entries.test.ts` (учебный набор на `ExampleStubUiAppDef` — шесть сторис; мини-сцены `UiScene`: `redirect`, `'back'`/`'home'`, исход в свой экран, общий экран + исход, вход не в `start`, действие снаружи на не-`start`, дедуп исходов и `links`, дедуп `entry` по `name`, порядок, несколько приложений через `UiGraphProvider`, проводка `UiNodes`), `ui-props.test.ts` (схема: принимает `[]` и четыре вида; отвергает без ключа, лишний ключ, `name` у `action`/`redirect`, `event` у `entry`, `entry` без `name`, `notification` без `event`, неизвестный `via`), `ui-graph-reader.test.ts` (`stories()` отдаёт `startsFrom`).
- Red: `bun test packages/core/src/graph` — 288 pass, 4 fail (нет модуля `./ui-story-entries`, нет ключа). Отрицательные тесты схемы до реализации зелёные (строгий `strictObject` отвергает любой ключ) — содержательны после реализации.
- Отклонения: файлов тестов схемы и читателя не было — созданы. Эскалаций нет.

### Отчёт `dmg-ui-author` (Opus, реализация)

- Файлы: `ui-story-entries.ts` (новый, класс `UiStoryEntries`), `ui-story-entries.types.ts` (новый, `UiStoryIncoming`), `ui-props.ts`, `ui-props.types.ts` (`UiStartsFromProps`), `ui-nodes.ts`; правка `ui-graph-provider.test.ts` — ожидание `startsFrom` `planTasks` из Def (хелпер теста `planTasksStartsFrom()`), имя теста «… и входы».
- Отклонения: (1) `of()` возвращает изменяемый массив — `toEqual` в `ui-graph-reader.test.ts:33` с типом из схемы; поле `UiStoryProps.startsFrom` — `readonly`; (2) индекс «экран-цель → входящие переходы с условием отсева» вместо «экран → сторис»; условия Р-2 соблюдены; (3) `ids.target` = `ids.screen` для экранов набора, `orphan` не бывает; (4) комментарии переформулированы: `checks/core-import-scanner.test.ts` принимает `` `from` `` и следующую строку в обратных кавычках в комментарии за импорт.
- Гейт оркестратора: `bun run check` — 5752 pass, 0 fail, 298 файлов (база 5728/295: +24 теста, +3 файла); `docs --check` чист.

### Отчёт `dmg-reviewer` (Opus)

Логика Р-2, Р-5, Р-6 — без замечаний; схема согласована с типом; рёбра, правила, `example`, каналы не тронуты.

| ID | файл:строка | суть | severity |
|---|---|---|---|
| TST-08 | `ui-story-entries.test.ts:410` | «props.startsFrom равен результату UiStoryEntries» — тавтология, проводку держит провайдер | warning |
| TST-08 | `ui-graph-provider.test.ts:80-112` | хелпер `planTasksStartsFrom` повторяет правило класса и сортирует иначе | warning |
| — | `ui-story-entries.ts:62`, `.types.ts:11` | проверка `source === story` и поле `source` мёртвые | info |
| — | `ui-story-entries.ts:105` | отсев экранов вне набора (UI-22) не покрыт тестом | info |
| TST-08 | `ui-story-entries.test.ts:347` | имя обещает «затем name», сцена этого не проверяет | info |
| — | `ui-story-entries.test.ts:103` | `event` сверяется с `domain.event`, не с ребром — источник тот же, годится | info |

Отклонения автора приняты. Обход сканера в комментариях — существующий долг DEBT-UI-61 (`debt.md:235` пакета), новой записи не нужно.

**Решения оркестратора:** :410 — удалить; провайдер — ожидание `UiStoryEntries.of()` (проверка проводки), правило — явным списком в `ui-story-entries.test.ts`; мёртвую проверку `source` — удалить; тест отсева экрана вне набора — добавить; имя :347 — поправить; `event` — оставить.

### Отчёт `documentarian` (Sonnet, аудит документов)

- Решение и запись «Что сломано» сходятся с кодом (`ui-story-entries.ts`, `ui-props.ts`, `ui-nodes.ts`, `ui-graph-reader.types.ts`); `error` нет.
- warning: версия `0.11.0` в записи «Что сломано» опережает код — закрывается шагом версии; *Сценарии* не нужны — свойство узла не добавляет пакет, слой, вход или запрет.
- Гайды, справочники, README, `agents/`, `skills/`, `llms.txt`, оглавления — без правок; ссылок на DISC-UI-9 нет; `docs --check` — 45 документов без нарушений.
- Коммит `dmg-ui` `6bae3d3`.
