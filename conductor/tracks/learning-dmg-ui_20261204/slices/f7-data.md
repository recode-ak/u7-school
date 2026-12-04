# Ф7 · Данные — отчёт `dmg-data-keeper`

Проверялись пункты 1–4 раздела «Данные» брифа `slices/f7.md` — **только чтением кода, `data/fixtures` и `git show`**. Живые данные `data/` (кроме `data/fixtures`) не открывались, не перечислялись и не менялись. Код не менялся, коммитов нет.

Срез, к которому относится отчёт: `HEAD` = `4d0abcfb0` (Ф7-реализация моста) против выпуска `v0.8.0` = `cc7ed2de2` (прод). Правок состояния, репозиториев и схем срез не содержит (`4d0abcfb0` — только `runners/u7-bot/src/{bridge,main.ts,create-ui-app.ts}`), поэтому данные ломает не Ф7, а то, что уже лежит в `HEAD` от Ф1–Ф6 (переезд экранов, статус `unfinished`). Ниже — совместимость именно того, что поедет на выкатке.

## Итог по пунктам

| Пункт | Что | Вердикт |
|---|---|---|
| 1 | Сессии `data/bot/sessions.json`, `short-ids.json` | **совместимо** |
| 2 | Снимки `data/conversations/open-school-bot/` | **совместимо** (с потерей показа 4 переехавших экранов — так решено брифом) |
| 3 | Ссылки `data/links/open-school-bot/<код>.json` | **совместимо** (ссылки на переехавшие экраны перестают работать — так решено брифом) |
| 4 | Данные домена `data/streams/students.json` | **нужен расклад** (живых не читал: нужна read-only проверка с разрешения Нурболата) |

## Таблица совместимости

| Поле / файл | Было (`v0.8.0`) | Станет (`HEAD`) | Совместимость | Действие |
|---|---|---|---|---|
| `sessions.json` → `dialog.path` = `learning/{hub,step-view,nav-tree,progress}` | строка, прежний контроллер вёл сторис | `path` читается как `v.string()`, список путей не сверяется (`runners/u7-bot/src/infra/json-bot-session-repo.ts:45-48`) | да | — |
| нажатие кнопки последнего экрана учёбы (штамп верен) | старый `LearningController` | мост `LearningBridgeController` под тем же именем `learning` (`runners/u7-bot/src/bridge/learning-bridge-controller.ts:36,38`), код → ближайший экран (`:88-119`) | да | — |
| устаревшая кнопка (штамп ≠ `dialog.seq`) | alert «Экран устарел — нажмите /start» | тот же alert (`runners/u7-bot/src/infra/bot-transport.ts:56,273-279`) | да | — |
| сжатый uuid в коде кнопки | shortId из `short-ids.json` | разжимается (`bot-transport.ts:1007-1030`); ключа нет → alert «этой кнопке… нажмите /start», мост не зовётся (`:59-60,281-287`) | да при условии: `short-ids.json` сохранён (он в бэкапе `data/bot/`) | — |
| текст и команды при пути `learning/*` | старый механизм | старый механизм: путь не якорь (`runners/u7-bot/src/bridge/update-routes.ts:54-57,65-84`), сторис у моста нет (`learning-bridge-controller.ts:38`) → ответ-подсказка как у прочих мостов | да | — |
| `dialog.input` (ожидание ввода) в старой сессии `learning/*` | в `v0.8.0` у `learning` нет `awaitInput` (`git grep awaitInput v0.8.0 -- runners/u7-bot/src/controllers/learning` — пусто) | — | да (терять нечего) | — |
| снимок беседы v2: `person`, `serial`, `refs`, `seen`, `draft` | v2 | та же схема: `dmg-ui` `v0.14.1` на `v0.8.0` (`git show v0.8.0:runners/u7-bot/package.json:29`), `v0.14.2` на `HEAD` (`runners/u7-bot/package.json:31`); `git diff v0.14.1..v0.14.2` в репо пакета — только документация пакета, кода нет | да | — |
| `screen.instance.address.screen` = `openSchoolUi/streams/{streamProgram,programProject,programLesson,programStep}` | 4 экрана жили в модуле `streams` (`git show v0.8.0:platform/ui/src/streams/streams.ui-module.ts`) | те же экраны в модуле `learning` (`platform/ui/src/learning/learning.ui-module.ts:19-27`); `id` = `<набор>/<модуль>/<имя>` (`node_modules/dmg-ui/packages/core/src/address/ui-ids.ts:102-108`) | нет: `unknownScreen` → «Прежний экран не восстановлен — начнём сначала.» + home (`screen-runtime.ts:73-82`, `conversation.ts:307-319`) | принято брифом (Ф1); запись в `summary.md` |
| остальные 30 экранов набора, в т.ч. `streamCard`, `streamEnrolled`, `streamNext` | `params: { streamId: uuid }` | схемы `params` не менялись ни у одного экрана (сверка всех 34 экранов `v0.8.0` ↔ 37 `HEAD`, см. «Проверки»; примеры — `stream-card.screen.ts:90-92`, `stream-enrolled.screen.ts:25-27`, `stream-next.screen.ts:41-43`) | да: `AddressCodec.decode` не отказывает (`address-codec.ts:27-42`) | — |
| `state` экрана в снимке | по схеме экрана | `restoreState`: по схеме, иначе начальное, без броска (`screen-runtime.ts:92-93`, `node_modules/dmg-ui/packages/core/src/screen/screen-logic.ts:89-96`) | да | — |
| `path` (переходы) со старым `id` | — | «Назад» → `restore` отказал → заметка + home (`conversation-screens.ts:211-225`) | да (теряется шаг истории, не данные) | — |
| запись ссылки `data/links/<код>.json` с адресом переехавшего экрана | открывала экран | `decode` → `unknownScreen` → «Ссылка не найдена.» и вход по точке (`screen-links.ts:75-91`) | нет (ссылка мертва) | принято брифом; запись в `summary.md` |
| запись ссылки с неизвестным/битым `screen` | — | не роняет приём: `decode` — `Result`, заметка, дальше вход (`screen-links.ts:95-105,107-125`) | да | — |
| файл ссылки битый / код не по формату | — | `undefined`, как «нет записи» (`runners/u7-bot/src/ui/file-link-store.ts:16-31`); один файл на код — плохая запись не влияет на другие | да | — |
| `students.json` → `status: 'active'/'enrolled'/'abandoned'/'advanced'/'not_advanced'` | перечень из 5 | перечень расширен, прежние значения на месте (`platform/domain/src/stream/student/student.state.ts:91-96,108-111`) | да | — |
| `students.json` → `status: 'unfinished'` (ментор, Ф6) | значения нет | есть (`student.state.ts:80-89`) | для нового кода да; **для кода `v0.8.0` — нет**: `v.parse` всего массива падает (`backend/stream/src/infra/student.json-repo.ts:10,71-75`), файл не читается | бэкап до выкатки; откат только с правкой файла (решение Нурболата при выкатке) |
| `not_advanced`: смысл | «не прошёл» | «пройден, но не освоен», без миграции (`student.state.ts:76-79`) | да по коду; **смысл живых записей меняется** | подтверждено брифом Ф2/Ф6; строка в `summary.md` |
| `steps` / `currentStepId` | `StepRecordVo` без изменений | та же схема (`student.state.ts:31-46`) | да | — |
| запись, где `currentStepId` не входит в `steps` (штатно — зачисление на идущий поток: `student.ar.ts:183-196`) | возможна | чтение без изменений; отметка шага → `STEP_NOT_ISSUED` (`student.ar.ts:597-599`), дерево — шаг `locked` (`student-progress.dqs.ts:56-64`) | **нужен расклад** — живых не читал | та же read-only проверка, счётчик `currentNotInSteps` |
| запись, где после `currentStepId` в `steps` лежит шаг `issued`/`completed` | возможна | чтение без изменений; отметка шага → `STEP_NOT_CURRENT` (`platform/domain/src/stream/student/student.ar.ts:600-602`), дерево показывает этот шаг как `current` (`platform/domain/src/stream/student-progress.dqs.ts:52-64`) | **нужен расклад** — живых не читал | read-only проверка Нурболата, см. «Эскалации» |
| `data/wish/` | `chosenAfterStreamId` необязательное | — | по брифу заново не проверял | — |

## Пункт 1 — сессии

Как читается и что происходит после выкатки.

1. **Чтение.** `sessions.json` и `short-ids.json` — схемы `runners/u7-bot/src/infra/json-bot-session-repo.ts:37-68`; `dialog.path` — `v.string()` (`:45-48`), при чтении ни с чем не сверяется. Схемы и файлы репозитория от `v0.8.0` не менялись (`git diff v0.8.0..HEAD -- runners/u7-bot/src/infra/json-bot-session-repo.ts` и `…/legacy-ui/bot/types.ts` — пусто). Восстановление — до старта (`runners/u7-bot/src/main.ts:178-180` → `bot-transport.ts:837-850`).
2. **(а) Кнопка последнего экрана учёбы.** `bot-transport.ts:266-300`: штамп `:~<seq36>` сверяется с `session.dialog.seq` из файла (`:273-279`) — у живой сессии совпадает; `expandAction` разжимает shortId (`:281-287`); данные уходят в `uiApp.handleCallback` → `dispatch` (`runners/u7-bot/src/legacy-ui/bot/ui-app.ts:248-267`): `ctrlName='learning'` находит **мост** (`create-ui-app.ts:65,79` — в `U7BotUiApp` под именем `learning` теперь `learningController` моста, старого контроллера в сборке нет), `enterDialog(`learning/${story}`,'switch')` — путь остаётся прежним, `seq` не растёт; `handleCallback('hub:my-study')` → `delegate { path: 'learning:bridge:hub' }` (`learning-bridge-controller.ts:70-84,88-119`) → повторный `dispatch` → путь-якорь `learning/bridge` (`bridge.const.ts:74-80`), `handoffs.toOpenSchool` (`handoffs.ts:13-21`) → `bot-dispatcher.ts:96-119` открывает экран беседы. Экран по таблице Р7-3 — код в коде моста (`:88-119,126-141`). Клавиатура старого экрана гасится при смене `seq` (`bot-transport.ts:636-641`).
3. **(б) Устаревшая кнопка.** `stamp !== dialog.seq` → `STALE_STAMP_MESSAGE` (`bot-transport.ts:56,273-279`), до `uiApp` не доезжает.
4. **(в) Сжатый код.** Коды старого экрана рендерились сжатыми (`bot-transport.ts:784-801`: `compressAction` + штамп, fail-fast на 64 байта) — на кнопке лежит `learning:step-view:complete:<8hex>:<8hex>:~<seq36>`; разжатие берёт uuid из `short-ids.json` (`:1007-1030`). Нет ключа в мапе → alert `STALE_BUTTON_MESSAGE` (`:59-60,281-287`), мост не вызывается. Срок/предел у `short-ids.json` нет (`json-bot-session-repo.ts:118-137`), файл входит в бэкап `data/bot/` — условие «сохранён» выполнимо.
5. **(г) Текст и команды.** `UpdateRoutes.owner`: `learning/*` не в `BRIDGE_PATHS` (`update-routes.ts:54-57`), поэтому текст → `:48-52` (`onBridge` ложен → `legacy`), команды → `:65-84` (`/link` и `/cancel` беседе только при пути-якоре; прочие — старому). Старый механизм: контроллер `learning` = мост без сторис (`learning-bridge-controller.ts:38`) → `handleMessage` → `#storyByPath` → `undefined` → `null` (`legacy-ui/bot/bot-controller.ts:164-172,264-271`) → подсказка «Сейчас я работаю с кнопками…» (`bot-transport.ts:358-363`). Сессия при этом не меняется (persist не зовётся на `null`) — как у остальных мостов.
6. **Прочие места, где путь сессии сопоставляется с контроллерами** (кроме `#controllerByPath`, `ui-app.ts:308-315`):
   - `legacy-ui/bot/ui-app.ts:104,131-140` — `#commandPipeOrder`: имя контроллера по `path.split('/')[0]`; не найдено → порядок регистрации, ошибки нет;
   - `runners/u7-bot/src/core/ui-app.ts:157-169` — `#activeStory` (`/help`): не найдено → общая справка;
   - `legacy-ui/bot/bot-controller.ts:263-271` — `#storyByPath` (ввод): не найдено → `null`;
   - `bridge/update-routes.ts:33-57,65-84` — маршрут владельца апдейта по якорям;
   - `bridge/bot-dispatcher.ts:96-102` — `dialogOf(path)` + `onBridge` для якоря `hold`.
   Белого списка путей, кроме `BRIDGE_PATHS`, нет; сессии с неизвестным/старым путём не удаляются (`json-bot-session-repo.ts:110-116` — `remove` только по факту выхода человека).

## Пункт 2 — снимки бесед

1. **Схема.** `ConversationSnapshot` v2 (`node_modules/dmg-ui/packages/chat-ui/src/conversation/conversation.types.ts:330-356`), проверка — `ConversationSnapshotSchema` (`conversation-snapshot.ts:257`, `version: v.literal(2)`), экран снимка — `{ serial, instance: unknown, shown, page }`; адрес внутри `instance` схемой не проверяется — его проверяет ядро. `dmg-ui`: `v0.14.1` на `v0.8.0` (`git show v0.8.0:runners/u7-bot/package.json:29`), `v0.14.2` на `HEAD` (`runners/u7-bot/package.json:31`); `git diff v0.14.1..v0.14.2` в репо пакета — только `docs/`, роли и `package.json`, кода нет, поэтому формат снимка и поведение `restore`/`decode` одни.
2. **Переехавшие `id`.** Сверка модулей: в `v0.8.0` `streamProgram`, `programProject`, `programLesson`, `programStep` были в модуле `streams`, в `HEAD` — в модуле `learning` (`platform/ui/src/learning/learning.ui-module.ts:19-27`, `platform/ui/src/streams/streams.ui-module.ts:47-62`). `id` экрана = `<набор>/<модуль>/<имя>` (`ui-ids.ts:102-108`), значит старый `openSchoolUi/streams/streamProgram` в наборе не находится: `AddressCodec.decode` → `unknownScreen` (`address-codec.ts:33-34`), `ScreenRuntime.restore` → отказ (`screen-runtime.ts:73-82`), `ConversationScreens.wake` → `false` (`conversation-screens.ts:122-131`) → заметка `notRestored` (`conversation.const.ts:114`) и home для сигналов, кроме `enter`/`open` (`conversation.ts:307-319`). Броска нет, запись не портится — при следующем сохранении снимок перезапишется без старого экрана.
3. **Остальные экраны `streams`.** `params` не изменились ни у одного экрана (`streamCard`, `streamEnrolled`, `streamNext` — `platform/ui/src/streams/view-stream/stream-card.screen.ts:90-92`, `…/enroll-in-stream/stream-enrolled.screen.ts:25-27`, `…/choose-next/stream-next.screen.ts:41-43`; сверка всех экранов — «Проверки»), поэтому `AddressCodec.decode` старого снимка не отказывает; `state` принимается `restoreState` по схеме экрана, иначе начальное, без броска (`screen-logic.ts:89-96`); данные перечитываются `load` при восстановлении (`screen-instance.ts:295-345`).
4. **Отпечаток показа.** `wake` сравнивает `shown` и при несовпадении лишь не перевешивает ссылки на новую ревизию (`conversation-screens.ts:132-148`) — экран восстанавливается в любом случае.
5. **Путь переходов.** `path` хранит снимки экземпляров (`conversation.types.ts:351-356`); «Назад» на переехавший экран → отказ `restore` → заметка и home (`conversation-screens.ts:211-225`).

## Пункт 3 — ссылки на экран

1. `FileLinkStore` — файл на код, битый JSON и код не по формату → `undefined` (`runners/u7-bot/src/ui/file-link-store.ts:16-43`); массива нет, одна плохая запись не влияет на другие.
2. Адрес из записи — внешние данные: `ScreenLinks.enter`/`open` декодируют через `AddressCodec` и на отказе пишут «Ссылка не найдена.» (`screen-links.ts:75-91,95-105`); в лог — ни кода, ни адреса (ERR-07 соблюдён там же).
3. Переехавший экран: `decode` → `unknownScreen` → заметка + возврат `false` → исполняется вход точки (`conversation.ts:324-328`). Падения и записи нет.
4. Наблюдение (не действие): приём адреса через порт (`open`) ловит только бросок порта, а не форму адреса — форма проверяется `decode`, поэтому мусор в записи не роняет беседу.

## Пункт 4 — данные домена

1. **Чтение старого.** Статусы `v0.8.0` ⊆ нового перечня (`student.state.ts:91-96` против `git show v0.8.0:platform/domain/src/stream/student/student.state.ts:84-85`), новых обязательных полей нет, `steps`/`currentStepId`/`completedAt` не менялись — старые записи читаются новым кодом. «Старая запись → разбор» закреплено тестами репозитория (`backend/stream/src/infra/student.json-repo.test.ts:148,187,212`) и агрегата (`platform/domain/src/stream/student/student.ar.test.ts:364-372,414-425`).
2. **Запись нового (важно для отката).** Единственное новое значение — `status: 'unfinished'` (`student.state.ts:80-89`), его ставит ментор (Ф6, `platform/domain/src/stream/student/uc/complete-student.uc.ts:20,28`). Код `v0.8.0` читает файл целиком через `v.parse(Rows, …)` (`student.json-repo.ts:10,71-75`) — одна запись с `unfinished` делает `students.json` нечитаемым (тест той же природы: `student.json-repo.test.ts:414`). Миграции формата нет, `write` переписывает файл тем же форматом (`student.json-repo.ts:56-63`).
3. **Путь миграции.** Пакетная миграция **не нужна**: чтение обеих форм обеспечено расширением перечня статусов, полей не добавилось. Нужна только точечная правка, если найдутся «застрявшие» записи (п. 4.4) — по согласию Нурболата, после `bun run backup`.
4. **«Шаг после `currentStepId`».** Механика: `completeStep` не двигает `currentStepId`, если следующий шаг уже есть в `steps` (`student.ar.ts:614-621`), а отметка «не текущего» шага — отказ `STEP_NOT_CURRENT` (`:600-602`); дерево при этом показывает любой `issued` шаг как `current` (`student-progress.dqs.ts:52-64`). Значит блокирующая конфигурация шире формулировки брифа и точнее проверяется так: у живой записи (`active`) есть шаг со статусом `issued` и `stepId ≠ currentStepId`, либо запись самого `currentStepId` уже `completed`. Чем возникает: шаг впереди выдаётся только `issueStep` (запуск потока, `stream-launch.dcs.ts:48`; «хвост» снимка, `step-completion.dcs.ts:77-99`), а `creditStep` контентной синхронизации зачитывает только «позади» (`stream-content-sync.dcs.ts:134-160`), т.е. дописывает записи в конец массива — отсюда и «после `currentStepId` в массиве».
      В `data/fixtures` конфигурации «шаг после `currentStepId`» **нет**: `data/fixtures/streams/students.json` — 5 записей, `steps` непустой только у `f0f0f0f0` (один шаг `issued` = `currentStepId`), `currentStepId` ни у кого не указывает на `completed`. В тестах конфигурация создаётся руками (`student.ar.test.ts:364-372,414-424`, `complete-step.uc.test.ts:117-126`) — хранимых данных это не касается.

   Вторая форма той же тишины, которую надо посчитать заодно: `currentStepId` **не входит** в `steps` (в фикстурах так у `f1f1f1f1`, `f2f2f2f2`, `f3f3f3f3` — `steps: []` при заданном `currentStepId`). Схема такое допускает (перекрёстной проверки в `student.state.ts` нет), и это штатный выход зачисления на **идущий** поток: `StudentAr.enroll` ставит `currentStepId = firstStepId` и `steps: []` (`student.ar.ts:183-196`), а выдаёт первый шаг только запуск потока (`stream-launch.dcs.ts:47-52`). Эффект отметки — `STEP_NOT_ISSUED` (`student.ar.ts:597-599`), дерево показывает шаг `locked` (`student-progress.dqs.ts:56-64`).
   Состояние **живых** записей я не смотрел (правило роли) — это эскалация, см. ниже.
5. **Резервная копия — нужна.** Причины: (1) `unfinished` ломает чтение коллекции кодом `v0.8.0` — откат без копии означает ручную правку живого `students.json`; (2) первый сигнал после выкатки перезаписывает снимки бесед (`data/conversations/open-school-bot/`) и сессии (`data/bot/`) в новом виде — старый экран/путь в них не вернуть; `data/links/` живёт без изменений, но входит в бэкап. `bun run backup` — по `docs/backup.md`; `data/oplog/` и `data/replay/` в бэкап не входят (там данных, нужных для откатa, нет).
6. **Прежние риски (перепроверены).** «Первый исход „не пройден“ делает `students.json` нечитаемым для `0.8.0`» — подтверждаю (`student.state.ts:91-96` + `student.json-repo.ts:74`), не снят. Риск из брифа «получатель уведомления не проверен» — не данные, к этой роли не относится.

## Недостающие тесты

| Что не покрыто | Какой нужен |
|---|---|
| «снимок беседы с `id` переехавшего экрана → заметка „Прежний экран не восстановлен — начнём сначала.“ и home» — в проекте покрытия нет (пакет проверяет `unknownScreen`/`notRestored` на синтетическом наборе: `address-codec.test.ts:26`, `screen-runtime.test.ts:353,376`, `conversation-links.test.ts:682-720`) | e2e в `runners/u7-bot/tests/e2e/` на `BridgeWorld`: положить снимок с `screen.address.screen = 'openSchoolUi/streams/streamProgram'` → `restart` → сигнал → заметка + home, сессия/снимок целы |
| «ссылка на переехавший экран → „Ссылка не найдена.“ и вход по точке» — есть только на неизвестный **код** (`runners/u7-bot/tests/e2e/courses-bridge.e2e.test.ts:366-373`) | e2e: `FileLinkStore`-фикстура с кодом, чей адрес `openSchoolUi/streams/programStep` → `/start <код>` → заметка + экран входа, без падения |
| старые сессии `learning/*` в фикстурах: `data/fixtures/bot/sessions.json` — только `school/bridge`+`stream/bridge`+`app/menu`; сценарий покрыт лишь тестом через `plantLegacyScreen` (R7a/R7b) | достаточно теста R7a/R7b (фикстуру не расширять) |
| «застрявшая» запись студента (п. 4.4) на уровне данных | тест не нужен: чтение и поведение закреплены (`student.ar.test.ts:364,414`); нужна проверка живых данных |

## Эскалации

1. **Живые данные для п. 4.4 не читал** (запрет роли и проекта). Проверка — за Нурболатом, только чтение, до выкатки:

```
# 1) строгое чтение всех файлов данных по схемам (read-only)
DB_DIR=./data bun run data:audit

# 2) сколько записей «застряло» — печатает только числа, без людей и uuid
STUDENTS=data/streams/students.json bun -e '
const rows = await Bun.file(process.env.STUDENTS).json();
const out = { rows: rows.length, inWork: 0, issuedNotCurrent: 0, currentCompleted: 0, currentNotInSteps: 0, afterCurrent: 0, unfinished: 0, notAdvanced: 0 };
for (const r of rows) {
  if (r.status === "unfinished") out.unfinished++;
  if (r.status === "not_advanced") out.notAdvanced++;
  if (r.status !== "active") continue;
  out.inWork++;
  const steps = r.steps ?? [];
  if (steps.some((s) => s.status === "issued" && s.stepId !== r.currentStepId)) out.issuedNotCurrent++;
  const i = steps.findIndex((s) => s.stepId === r.currentStepId);
  if (i === -1) out.currentNotInSteps++;
  if (i !== -1 && steps[i].status === "completed") out.currentCompleted++;
  if (i !== -1 && steps.slice(i + 1).some((s) => s.status === "issued" || s.status === "completed")) out.afterCurrent++;
}
console.log(JSON.stringify(out, null, 2));'
```

`unfinished` в выводе (2) — уже прошедшие выкатку записи (на момент отчёта таких быть не должно: статус появляется только после выкатки); `issuedNotCurrent`/`currentCompleted`/`currentNotInSteps` > 0 — «застрявшие» записи (п. 4.4), нужен расклад и точечная правка по согласию Нурболата (после `bun run backup`); список uuid таких записей — отдельной командой, тем же разрешением.

2. **Смысл живых `not_advanced`** меняется без миграции («не прошёл» → «пройден, но не освоен», `student.state.ts:76-79`). Решение записано брифом Ф2/Ф6, но затрагивает смысл уже лежащих записей — строкой в `summary.md`, чтобы Нурболат подтвердил при выкатке; если смысл не тот, нужна миграция значений (а не чтения).

## Наблюдения вне среза (не действие)

- `short-ids.json` растёт без предела и срока (`json-bot-session-repo.ts:118-137`), `sessions.json` хранит полный текст экрана — существовало до трека; Ф7 новых кодов кнопок не создаёт (у моста нет сторис и клавиатур).
- `data/fixtures/students.json` (корень) и `data/fixtures/streams/students.json` расходятся по содержимому; `data-layout.ts:36` читает `streams/students.json` — корневой файл похож на остаток ручных прогонов (в git `data/fixtures` не отслеживается).
- Откат на `v0.8.0` после выкатки уже невозможен по снимкам бесед (4 переехавших `id`), даже если `students.json` не тронут: старые снимки нового формата кода перезаписываются своим же форматом, но экран будет `unknownScreen` в обе стороны.

## Проверки

Код не менялся, гейт проекта не запускался. Выполнены только чтения:

- `git status --porcelain -- data/` — пусто (данные не тронуты); `git show --stat 4d0abcfb0` — в срезе нет `*.state.ts`, `*repo.ts`, `platform/**`;
- сверка `params` всех экранов `v0.8.0` ↔ `HEAD` скриптом на `git show` (34 ↔ 37 экранов): различий нет, только 3 новых (`stepDone`, `studyHub`, `studyProgress`);
- сверка состава модулей набора `v0.8.0` ↔ `HEAD`: 4 экрана переехали из `streams` в `learning`, имена модулей не менялись;
- чтение `data/fixtures/streams/students.json`, `data/fixtures/bot/{sessions,short-ids}.json`, `data/fixtures/conversations/open-school-bot/*.json` (5 снимков: `streamCard`, `schoolHub`, три без экрана) и скрипт-счётчик п. 4.4 на фикстуре: по записям в работе — 0 (в фикстурах нет `active`), по всем строкам `currentNotInSteps` = 4 (`f1`–`f4`);
- чтение кода: `runners/u7-bot/src/{infra/bot-transport.ts,infra/json-bot-session-repo.ts,legacy-ui/bot/{ui-app.ts,bot-controller.ts,types.ts},bridge/*,create-ui-app.ts,main.ts,ui/{file-link-store.ts,file-conversation-store.ts,open-school-bot.ts}}`, `node_modules/dmg-ui/packages/{core,chat-ui}/src/**` (адрес, restore, снимок, ссылки, состояние экрана), `platform/domain/src/stream/**` (`student.ar/state`, `step-completion.dcs`, `student-progress.dqs`, `stream-content-sync.dcs`), `backend/stream/src/infra/student.json-repo.ts`.
