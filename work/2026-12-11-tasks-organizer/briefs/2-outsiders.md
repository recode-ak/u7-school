# Бриф Ф2: участники без основания

> Процесс — `docs/product/processes/shared/design.md`, «Бриф фазы». План — [../plan.md](../plan.md), задачи — [../tasks.md](../tasks.md), раздел «Ф2». Образец формы и то, что уже сделано, — [бриф Ф1](./1-core-join-request.md) (коммиты `6ac3d3762`, `da5f321f7`) и [ревью Ф1](../reviews/1-core-join-request.md). Формат — штурм, комната новая. Шляпы: tech-lead домена и прикладного слоя, tech-lead UI и канала, test-designer обоих слоёв, data-keeper, security-auditor.
>
> **Бриф — заказ исполнителям двух комнат, spec они не читают.** Не согласны — возврат tech-lead'у своего слоя.

## 1. Цель и режим

**Что заработает.** В группу студентов вошёл человек без основания. У каждого организатора школы в «📋 Мои задачи» появляется дело о нём: своя карточка на каждого такого человека. На карточке две кнопки решения — «🚪 Исключить» и «✅ Оставить», обе с подтверждением. Оставленный получает основание «решение организатора» и больше не считается участником без основания, пока не выйдет из группы и не войдёт снова. Решённое дело уходит у всех организаторов, где бы его ни решили: на карточке или на экране «Участники без основания» по ссылке уведомления. На этом экране у каждого человека появляется кнопка «✅ Оставить».

**Истории:** «вниз» US-3, «вверх» US-3. **Критерии фазы:** К-2, К-3 (исключили, оставили), К-4а (участник), К-7; К-9 — как сохраняемое поведение.

**Режим — новое поведение.** Исключения, где поведение сохраняется (раздел 6):

- экран «Участники без основания» вне нового действия;
- уведомление об участнике без основания;
- исключение из группы в Telegram.

**Опора на исправления Ф1.** Комната исправлений Ф1 закрывает находки 1 и 2 ревью:

- адрес «Моих задач» несёт **вид задачи и ключ** решённого дела, строку итога выбирает вид;
- экран не показывает задачу, по которой этот человек только что принял решение.

Ф2 добавляет к этому второй вид — `groupOutsider`: свои строки итога и своё правило «решение принято». Отдельной защиты от гонки Ф2 не изобретает. Имена параметров и форму адреса берите **как в коммите исправлений Ф1**. В рабочей копии исправлений на момент брифа форма такая:

- параметры `decidedKind` (схема `DecidedKind` — список видов), `decidedKey`, `alreadyDecided`;
- `data.decided` — вариант по `kind`.

Ниже — эти имена.

**Две комнаты.**

| Комната | Что делает | Ритм, модель |
|---|---|---|
| 1 — домен и бэк | `group-participant`: `keep`, `keptAt`, `outsiderKept`; UC `keepOutsider` и `getGroupOutsider`, DQS статуса, две ER по участникам, тест сборки | «по одному», Opus |
| 2 — UI и канал | карточка вида `groupOutsider` в `myTasks`, действие `keep` на `groupOutsiders`, общие тексты подтверждений, снимки, сквозной тест бота | «пачкой», Opus |

*Почему две комнаты, а не одна, как в плане.* Слои разные: у домена ритм «по одному», у UI — «пачкой», у каждого свой скил. Объём каждой комнаты близок к комнатам Ф1 (~270 тыс. токенов на комнату). В одной комнате контекст UI пришлось бы держать поверх контекста домена. После точки передачи А комнаты могут идти параллельно. В Ф1 передача сработала без возвратов.

**Точка передачи А (комната 1 → комната 2).** Записаны и проходят `tsc`:

- `KeepOutsiderUcDef`, `GetGroupOutsiderUcDef` (с формой выхода);
- `GroupParticipantEvents.outsiderKept`;
- `STREAM_TASK_KINDS.groupOutsider`, `StreamTaskRefs.groupOutsider`.

Всё это экспортировано из `@u7-scl/domain/stream/contract`. **Комната 2 стартует после двух событий:** точки А и коммита исправлений Ф1 (их код — её вход). К сквозному тесту (U-15) комната 1 должна быть закрыта гейтом.

## 2. Границы

**Трогаем:**

| Узел | Состояние сейчас | Что с ним |
|---|---|---|
| агрегат `group-participant` | [group-participant.md](../../../docs/state/open-school/stream/group-participant.md) | `outsider.keptAt`, метод `keep`, вопрос `isKept`; новый смысл `isOutsider`, `isAdmittedByOrganizer`, `exclude`, `noteJoined` (раздел 5.1) |
| события `group-participant` | [events.md](../../../docs/state/open-school/stream/events.md) | += `outsiderKept`; `outsiderJoined`, `outsiderExcluded` — как есть, на них подписываются ER |
| ошибки `NOT_OUTSIDER`, `HAS_BASIS` | там же | `label` / `description` нейтральны к действию (раздел 5.1) |
| `excludeOutsider` | [excludeOutsider.md](../../../docs/state/open-school/stream/excludeOutsider.md) | как есть; образец для `keepOutsider`; вызывается ещё и с карточки |
| `keepOutsider` | нет | новый UC |
| `getGroupOutsider` | нет | новый UC-запрос: участник, момент входа, статус |
| `GroupOutsidersDqs` | `platform/domain/src/stream/group-outsiders.dqs.ts` | как есть; на нём строится новый `GroupOutsiderStatusDqs` |
| `StreamModuleDef` | [index.md](../../../docs/state/open-school/stream/index.md) | += два UC, две ER; константы вида |
| UI `openSchoolUi/tasks/myTasks` | [myTasks.md](../../../docs/state/openSchoolUi/tasks/myTasks.md) | карточка вида `groupOutsider`, действия `exclude`, `keep`, строки итога вида, `catches` |
| UI `openSchoolUi/streams/groupOutsiders`, `reviewOutsiders` | [groupOutsiders.md](../../../docs/state/openSchoolUi/streams/groupOutsiders.md), [reviewOutsiders.md](../../../docs/state/openSchoolUi/streams/reviewOutsiders.md) | действие `keep`; подтверждение `exclude` — из общей константы; текст пояснения, описание и цель сторис |
| `streams/shared/student-group-data.ts` | — | += `GROUP_OUTSIDER_CONFIRM`, `GroupOutsiderKeepRow` |

**Вне фазы:**

- `syncTasks`, задание сверки. Значит, в Ф2:
  - участники, вошедшие до фазы, задач не получают;
  - вышедший сам и тот, у кого появилось основание, держат открытую задачу до сверки Ф3 (К-3 допускает сутки);
- уведомление `studentGroupOutsider`, исключение в Telegram, `acceptOutsiderLeave`, `listGroupOutsiders` — без изменений;
- события выхода участника без основания не заводятся (план, расхождение 2);
- «вернуть оставленного» и «кто решил» — DISC-OS-39;
- находки ревью Ф1 3–6 — не в Ф2 (раздел 14).

## 3. Было → станет

| Шаг организатора | Было | Станет |
|---|---|---|
| Узнать о человеке без основания | уведомление со ссылкой на «Участники без основания» | то же; кроме того, дело о нём в «Моих задачах» каждого организатора |
| Решить | ссылка → экран → «🚪 Исключить: Имя» (подтверждение) | карточка → «🚪 Исключить» или «✅ Оставить» (подтверждение) → на месте карточки следующая со строкой итога; на экране — «✅ Оставить: Имя» рядом с «🚪 Исключить: Имя» |
| Оставить своего | нельзя: человек висит в списке без конца | «Оставить» → он уходит из списка и из дел у всех, его больше не спрашивают |
| Решил другой | узнать нельзя | дело ушло у всех; нажатие на устаревшей карточке — «Это дело уже решено» |

**Устройство.**

- **Хранение.** Оставленный хранится в записи входа — `outsider.keptAt`. Основание `organizer_decision` теперь значит одно из двух: заявку одобрил организатор **или** участника оставили. Это одно место — `isAdmittedByOrganizer()`. Его читают все шесть мест, где считаются основания: вход, заявка, исключение, список, исключение по уходу с потока, пересмотр выпускников. Поэтому оставленного не исключат и автоматически, когда он уйдёт с потока, — так и задумано («основание — решение организатора»).
- **Реакции потоков** сообщают модулю задач: `outsiderJoined` → `openTasks`; `outsiderExcluded`, `outsiderKept` → `closeTasks`.
- **Карточка.** UI-модуль `tasks` дочитывает участника новым запросом `getGroupOutsider`. Тот же запрос даёт статус для строки итога и для правила «решение принято».

## 4. Что уже есть

| Берём | Где | Как |
|---|---|---|
| Исключение: Ar, UC, тест, Def | `group-participant.ar.ts` (`exclude`), `backend/stream/src/group-participant/uc/exclude-outsider.uc.ts` (+ `.test.ts`), Def `exclude-outsider.uc.ts` | `keep` и `keepOutsider` — по ним; загрузка записей и фактов — так же (`GroupFactsCollector.person`) |
| Чтение участника для экрана решения, отказ без раскрытия существования | `get-group-join-request.uc.ts` (Def и бэк, + тест) | `getGroupOutsider` — по нему |
| Отбор «в списке ли» по основаниям | `GroupOutsidersDqs` | `GroupOutsiderStatusDqs` спрашивает его, второго подсчёта оснований не пишет |
| ER потоков → фасад задач, тесты со `StubFacade` и повтором | `backend/stream/src/group-participant/er/{open,close}-join-request-tasks.er.ts` (+ тесты), Def в `platform/domain/src/stream/group-participant/er/` | две ER по участникам — копия приёма |
| Константы видов | `platform/domain/src/stream/stream-tasks.const.ts` | += `groupOutsider` |
| Тест сборки «событие → ER → задачи» | `runners/assembly/tests/u7-app.test.ts`, describe «заявка в группу открывает и закрывает задачи организаторов» | случай D-15 — соседний describe |
| Карточка «Моих задач», строка итога, перехват «уже решено», листание | `my-tasks.screen.ts`, `my-tasks.scode.ts`, `my-tasks.view.ts` (после исправлений Ф1) | вид `groupOutsider` — тем же приёмом, что `groupJoinRequest` |
| Действие строки с подтверждением и перечитыванием | `group-outsiders.screen.ts`, `group-outsiders.scode.ts` (`exclude`) | `keep` — так же |
| Подпись строки, имя и ник | `RowLabel.fit` (`@u7-scl/fe-app`), `ContactLinks.appendNickInline`, `LocalZone.formatShortDate` | без новых помощников |
| Мир тестов кода «Моих задач» | `frontend/tasks/logic/src/tasks-world.test-kit.ts` | += участники без основания, ответ `getGroupOutsider`, команды `exclude` / `keep` |
| Сквозной мир с двумя организаторами | `runners/u7-bot/tests/e2e/tasks.e2e.test.ts` (`TASKS_WORLD`), вход в группу — `world.updates.joined` (`streams-group.e2e.test.ts`) | случай U-15 |

**Не создаём заново:** уведомление, экран «Участники без основания», правила исключения, получателей-организаторов, подсчёт оснований, помощники карточки.

## 5. Контракты

Кода нет — только имена и формы. Генератор — `bun run gen <вид> … --write`; без `--write` — пробный прогон. Маркеров в `StreamModuleDef` может не быть: генератор печатает «Подключи …» — подключить руками.

### 5.1. Домен `stream` — комната 1

**Команды:**

```
bun run gen uc stream.group-participant keep-outsider --write
bun run gen uc stream.group-participant get-group-outsider --write
bun run gen dqs stream group-outsider-status --write
bun run gen er stream.group-participant open-outsider-tasks --write
bun run gen er stream.group-participant close-outsider-tasks --write
```

**State** (`group-participant.state.ts`): у `GroupOutsiderVo` новое поле `keptAt?: F.timestamp('решения организатора оставить участника')`. Комментарий схемы — «оставленный остаётся в записи, пока не выйдет из группы».

**Событие** `outsiderKept` (`group-participant.events.ts`):

- `label` «Участник без основания оставлен в группе студентов»;
- `description` «Организатор школы решил оставить в группе студентов человека без основания: решение организатора — его основание»;
- `payload` `{ participantId: F.uuid('участника группы') }` — как у `outsiderExcluded`.

**Ошибки** — нейтральны к действию. Текст после `caught` в беседе не виден, но `keepOutsider` объявляет эти ошибки, и «исключать нечего» лгал бы.

- `NOT_OUTSIDER`:
  - `label` — «Участник уже не в списке» (как есть);
  - `description` — «Исключить или оставить можно только вошедшего в группу без основания, о котором ещё не решали».
- `HAS_BASIS`:
  - `label` — «У участника появилось основание — решать нечего»;
  - `description` — как есть.

**Ar** (`GroupParticipantAr`):

| Член | Было | Станет |
|---|---|---|
| `isKept()` | — | новый вопрос: `outsider?.keptAt !== undefined` |
| `isOutsider()` | вход есть, не исключён | вход есть, не исключён **и не оставлен** |
| `isAdmittedByOrganizer()` | заявка одобрена организатором | заявка одобрена организатором **или** `isKept()` |
| `keep(hasBasis, at): Result<void, KeepReject>` | — | `!isOutsider()` → `NOT_OUTSIDER` (входа нет, исключён, уже оставлен); `hasBasis` → `HAS_BASIS`; иначе `outsider = { since, keptAt: at }` и событие `outsiderKept`. Порядок проверок — как у `exclude` |
| `exclude(hasBasis, at)` | `NOT_OUTSIDER`, если входа нет или исключён | охрана через `!isOutsider()`: оставленного исключить нельзя — `NOT_OUTSIDER` |
| `noteJoined(hasBasis, at)` | основание есть → вход снимается | **оставлен → `unchanged`** при любом `hasBasis`. Решение организатора не стирается повтором сигнала входа; иначе — как было |
| `noteLeft(at)` | вход снимается | как есть: вместе с входом уходит и `keptAt` — вошедший снова будет «без основания» (К-7) |

`KeepReject` = `ErrorOf<NOT_OUTSIDER> | ErrorOf<HAS_BASIS>` — тот же тип, что у исключения; можно переименовать общий тип в `DecisionReject`.

**DQS `GroupOutsiderStatusDqs`** (`group-outsider-status.dqs.ts`):

- вход — один `GroupOutsiderCandidate` (тип из `group-outsiders.types.ts`);
- `status(): GroupOutsiderStatus`, по порядку:
  - `isExcluded()` → `'excluded'`;
  - `isKept()` → `'kept'`;
  - кандидат проходит `GroupOutsidersDqs` → `'listed'`;
  - иначе — `'gone'`: входа нет (вышел из группы) или появилось основание.
- тип `GroupOutsiderStatus = 'listed' | 'excluded' | 'kept' | 'gone'` — в `group-outsiders.types.ts`.

Основания он не считает сам: только через `GroupOutsidersDqs`.

**UC:**

| Def | Тип, `callers`, `policy` | Вход | Выход | Ошибки, события |
|---|---|---|---|---|
| `KeepOutsiderUcDef` (`keepOutsider`) | command, `['user']`, `canDecide`, `aggregate: GroupParticipantArDef` | `{ participantId }` | `optional(object({}))`, как у `excludeOutsider` | `NOT_FOUND`, `NOT_OUTSIDER`, `HAS_BASIS`; `emits: [outsiderKept]` |
| `GetGroupOutsiderUcDef` (`getGroupOutsider`) | query, `['user']`, `canDecide` | `{ participantId }` | `{ userId: F.uuid, since?: F.timestamp('входа в группу без основания'), status: picklist GroupOutsiderStatus }` | `NOT_FOUND` — записи участника нет |

- `label` / `description` `keepOutsider` — «Оставить участника без основания» / «Организатор школы оставляет в группе студентов того, кто вошёл без основания: решение организатора становится его основанием, и о нём больше не спрашивают, пока он не выйдет из группы».
- `label` / `description` `getGroupOutsider` — «Участник без основания» / «Вход участника в группу без основания и решение по нему — для карточки дела организатора».
- **Реализация `keepOutsider`** — копия `ExcludeOutsiderUc`: запись участника, его записи студента и факты грузятся **до** Policy; основания — `GroupBasesDqs` с `admittedByOrganizer: participant.isAdmittedByOrganizer()`; `participant.keep(hasBasis, now)`; UoW.
- **Реализация `getGroupOutsider`** — загрузка как у `keepOutsider`, до Policy. Нет записи → `NOT_FOUND`. Иначе `userId = personId()`, `since = outsiderSince()` (нет — поля нет), `status = GroupOutsiderStatusDqs`.
- **`visible: true`** у обоих UC ставит **комната 2** вместе с экраном-потребителем (`process/agents.md`, UI-11; так же было в Ф1, отступление 1 комнаты 1).

**Константы** (`stream-tasks.const.ts`):

- `STREAM_TASK_KINDS.groupOutsider = 'stream.groupOutsider'` — «Участник группы студентов без основания ждёт решения организатора»;
- `StreamTaskRefs.groupOutsider = v.object({ participantId: F.uuid('участника группы'), userId: F.uuid('участника без основания') })`.

**Две ER** — по образцу Ф1: без ветвления по событию (API-01), в папке `group-participant/er/`, `touches: []`, `emits: []`.

| Def | `on` | `calls` | Что вызывает |
|---|---|---|---|
| `OpenOutsiderTasksErDef` (`openOutsiderTasks`) | `outsiderJoined` | `[OpenTasksUcDef]` | `openTasks({ kind: STREAM_TASK_KINDS.groupOutsider, key: participantId, refs: { participantId, userId }, executorIds: school.organizerIds() })` |
| `CloseOutsiderTasksErDef` (`closeOutsiderTasks`) | `outsiderExcluded`, `outsiderKept` | `[CloseTasksUcDef]` | `closeTasks({ kind: …groupOutsider, key: participantId, outcome: 'done' })` |

Отказ UC задач — ответ ER (`err`) и запись в лог; пропущенное чинит сверка Ф3.

**`StreamModuleDef`:** `usecases` += `KeepOutsiderUcDef`, `GetGroupOutsiderUcDef`; `reactions` += две ER. `contract.ts` экспортирует новые Def, `GroupOutsiderStatus` и обновлённые константы. У экспортов — «Кто / Зачем».

### 5.2. Прикладной слой и сборка — комната 1

- `backend/stream/src/group-participant/uc/keep-outsider.uc.ts`, `get-group-outsider.uc.ts` (+ тесты); `er/open-outsider-tasks.er.ts`, `er/close-outsider-tasks.er.ts` (+ тесты). Регистрация в фабрике модуля `stream` — как у Ф1-ER.
- Порт репозитория участников **не меняется**: запись ищется по `findById`.
- Сборка: новых фабрик и файлов данных нет. `docs/state` — `bun run docs:gen`.

### 5.3. Общие тексты `streams` — комната 2

В `platform/ui/src/streams/shared/student-group-data.ts`:

- **`GROUP_OUTSIDER_CONFIRM`** — подтверждения решения об участнике без основания. Они одни на экраны, где организатор решает: «Участники без основания» и карточка «Моих задач».

  ```ts
  GROUP_OUTSIDER_CONFIRM = {
    exclude: {
      label: 'Исключить участника из группы студентов?',
      description: 'Человек выйдет из группы. Вернуться он сможет по ссылке с заявкой.',
    },
    keep: {
      label: 'Оставить в группе студентов?',
      description: 'Больше спрашивать о нём не буду.',
    },
  } as const
  ```

  Текст `exclude` — дословно нынешний с `groupOutsiders`: снимок подтверждения не меняется.
- **`GroupOutsiderKeepRow`** = `v.object({ participantId: F.uuid('участника группы'), label: string 'Готовая подпись кнопки строки «✅ Оставить: <имя>»' })`.

### 5.4. Экран «Участники без основания» — комната 2

**`GroupOutsidersScreenDef`:**

- `data` += `keepRows: v.array(GroupOutsiderKeepRow)` — «Подписи “Оставить” по строкам списка, в его порядке». Это обход UI-38, раздел 11 п. 1.
- `actions.exclude.confirm` → `GROUP_OUTSIDER_CONFIRM.exclude`.
- `actions.keep`:
  - `label` `✅ Оставить`;
  - `description` «Оставляет выбранного участника в группе студентов: решение организатора — его основание, больше о нём не спрашивают»;
  - `hint` «Оставить человека в группе студентов»;
  - `uc: KeepOutsiderUcDef`, `input: { participantId }`;
  - `row: { list: 'keepRows', key: 'participantId', label: 'label' }`;
  - `confirm: GROUP_OUTSIDER_CONFIRM.keep`.
- `reads` += `KeepOutsiderUcDef` не нужен: это команда. `catches` — как есть: три кода покрывают и `keep`.
- `description`, `hint` экрана; `description`, `hint`, `goal` сторис `reviewOutsiders` — про «исключить или оставить». `goal` — «чтобы решить, кого из вошедших без основания вывести из группы студентов, а кого оставить».
- `examples` `list`, `long` — с `keepRows` («✅ Оставить: Аскар Жумабаев», «✅ Оставить: Иван Петров»; в `long` — подпись, обрезанная `RowLabel.fit`); `empty` — `keepRows: []`.

**`GroupOutsidersScreenCode`:**

- `load` строит `keepRows` тем же проходом, что `outsiders`. Подпись — `RowLabel.fit('✅ Оставить: ' + (имя ?? 'без имени'))`.
- `keep` — шаги как у `exclude`: `command` — участник строки; `done`, `caught` → `GroupOutsidersScreenDef.at({})`.
- Доступность `keep` — скрыто на пустом списке, как `exclude`.

**`GroupOutsidersView`** — пояснение под списком:

> Исключение выводит из группы: вернуться человек сможет по ссылке с заявкой. Оставленного больше не спрашиваю, пока он не выйдет из группы.

Кнопки рисует беседа: сначала строки `exclude`, затем строки `keep` (порядок действий Def).

### 5.5. Экран «Мои задачи» — комната 2

**`MyTasksScreenDef`:**

- `reads` += `GetGroupOutsiderUcDef`.
- `data.card` — вариант += `GroupOutsiderCard`:
  ```
  { kind: 'groupOutsider',
    participantId: F.uuid('участника группы — адрес решения'),
    userId: F.uuid('участника без основания'),
    person?: PersonVo,        // профиля нет или чтение отказало — поля нет
    since?: timestamp,        // момент входа; участник не прочитан — поля нет
    waitingDays: WaitingDays } // от входа; не прочитан — от открытия задачи
  ```
- **Строка итога:**
  - `DecidedKind` += `'groupOutsider'`;
  - вариант `data.decided` += `{ kind: 'groupOutsider', outcome: picklist(['excluded', 'kept', 'gone']), person?: PersonVo, already: boolean }`;
  - `gone` бывает только с `already: true`.
- `actions` += (`input` нет: участник — из карточки, как у `approve`):

| Имя | Подпись | Вид | Примечание |
|---|---|---|---|
| `exclude` | `🚪 Исключить` | `uc: ExcludeOutsiderUcDef`, `confirm: GROUP_OUTSIDER_CONFIRM.exclude` | «Исключает участника карточки из группы студентов; на месте карточки — следующая со строкой итога» |
| `keep` | `✅ Оставить` | `uc: KeepOutsiderUcDef`, `confirm: GROUP_OUTSIDER_CONFIRM.keep` | «Оставляет участника карточки в группе студентов; на месте карточки — следующая со строкой итога» |

- `primary` — как есть (`approve`).
- `catches` += `NOT_OUTSIDER`, `HAS_BASIS` (`NOT_FOUND` уже есть). Все объявлены у UC действий (UI-15).
- `description` экрана — += абзац про участника без основания.
- `examples` += (тексты — раздел 5.7):
  - `outsider` — 2 из 3, Аскар с ником, в группе с 2 дек., 9 дн.;
  - `outsiderToday`;
  - `outsiderNoMoment` — участник не прочитан, «Ждёт 2 дн.»;
  - `keptNext` — строка «оставлен» над следующей карточкой-заявкой;
  - `excludedLast` — строка «исключён» над пустым списком;
  - `outsiderAlready` — «уже решено: участник оставлен» над следующей;
  - `outsiderGone` — «уже не ждёт решения» над следующей;
  - `outsiderLong` — `LONG_STUDENT_NAME`, `LONG_NICK`, строка итога с длинным именем (CH-01).

**`MyTasksScreenCode`:**

- **Чтение вида.** Задача вида `STREAM_TASK_KINDS.groupOutsider`, `refs` по `StreamTaskRefs.groupOutsider` → `getGroupOutsider({ participantId })`. Успех → `since`. Отказ → без `since`, дни — от `openedAt`. `refs` не по схеме → карточка `other`.
- **Люди.** Имя — тем же одним `getUsersByIds` на всех людей экрана (карточка и решённое дело).
- **Дни.** `waitingDays` — тот же подсчёт, что у заявки: календарные дни в зоне `context.timeZone` от `since` (нет — от `openedAt`) до `now()`.
- **Правило «решение принято» вида** — для приёма исправлений Ф1 (не показывать только что решённую задачу): статус `getGroupOutsider` ≠ `'listed'`.
- **Строка итога вида** — по статусу, прочитанному у владельца:

| Статус | Нажатие прошло | «Уже решено» |
|---|---|---|
| `excluded` | исход `excluded` | исход `excluded` |
| `kept` | исход `kept` | исход `kept` |
| `gone` | строки нет | исход `gone` |
| `listed`, чтение отказало | строки нет | строки нет |

- **Шаги:**

| Действие | `command` | `done` | `caught` |
|---|---|---|---|
| `exclude`, `keep` | `{ participantId: card.participantId }` | `MyTasksScreenDef.at({ page: data.page, decidedKind: 'groupOutsider', decidedKey: participantId })` | то же + `alreadyDecided: true` |
| `profile` | — | `ProfileScreenDef.at({ userId: card.userId })` — у обоих видов | — |

- **Доступность:**
  - `exclude`, `keep` — только карточка `groupOutsider`;
  - `approve`, `decline` — только `groupJoinRequest`, как было;
  - `profile` — у карточки любого из двух видов с `person`.
- **Форма кода — рекомендация tech-lead UI.** Второй вид удваивает ветки `load` в статических помощниках экрана. Вынесите чтение карточки и строки итога в класс на вид, например:
  - `frontend/tasks/logic/src/view-my-tasks/join-request-card.ts` (`JoinRequestCard`);
  - `outsider-card.ts` (`OutsiderCard`).

  Экран выбирает класс по виду задачи и по виду решённого дела. Если исправления Ф1 уже развели виды — добавьте класс вида рядом. Если нет — разведите в этой комнате, тесты кода экрана при этом не меняются.

**`MyTasksView`:**

- карточка вида `groupOutsider` и строки итога — раздел 5.7;
- ряды — `ViewRows.of(kit.options).join('decide', ['approve', 'decline', 'exclude', 'keep']).join('pages', ['prev', 'next'])`. На карточке видна только пара её вида.

### 5.6. Контракты между комнатами и слоями

| Обещает | Кому | Что |
|---|---|---|
| домен `stream` | UI `tasks` | `STREAM_TASK_KINDS.groupOutsider`, `StreamTaskRefs.groupOutsider`; `getGroupOutsider` — форма 5.1; `excludeOutsider` / `keepOutsider` — отказы `NOT_FOUND`, `NOT_OUTSIDER`, `HAS_BASIS` |
| домен `stream` | UI `streams` | `keepOutsider` по форме `excludeOutsider` |
| домен `stream` | модуль `task` | `openTasks` / `closeTasks` — как в Ф1, вид `stream.groupOutsider` |
| UI `streams` | UI `tasks` | `GROUP_OUTSIDER_CONFIRM` в `student-group-data.ts` |
| исправления Ф1 | Ф2 (UI `tasks`) | вид и ключ решённого дела в адресе; правило «не показывать только что решённую задачу» с проверкой по виду |

### 5.7. Образцы текстов

Карточка (spec SC-3; дата — `formatShortDate`, как у заявки):

```
📋 Мои задачи · 2 из 3

🚪 Участник без основания
Аскар Жумабаев (@askar_zh) в группе студентов, но сейчас не учится.
В группе с 2 дек. — 9 дн.

[🚪 Исключить] [✅ Оставить]
[👤 Профиль]
[◀️ Пред.] [След. ▶️]
[↩️ Главное меню]
```

Ветки:

- без ника — без скобок;
- без профиля — «Без имени в группе студентов, но сейчас не учится.»;
- вошёл сегодня — «В группе с сегодня.»;
- участник не прочитан — «Ждёт N дн.» (от открытия задачи, как у незнакомого дела);
- заголовки — жирным, как у карточки заявки.

Строки итога — первым абзацем, как в Ф1:

- `🚪 Участник исключён из группы студентов: Аскар Жумабаев.`
- `✅ Участник оставлен в группе студентов: Аскар Жумабаев.`
- `ℹ️ Это дело уже решено: участник исключён.` / `ℹ️ Это дело уже решено: участник оставлен.`
- `ℹ️ Это дело уже не ждёт решения: участник вышел из группы или у него появилось основание.`

Без профиля вместо имени — «Без имени».

Подтверждения — 5.3. Экран «Участники без основания» — тот же, что сейчас, плюс кнопки «✅ Оставить: <имя>» после кнопок «🚪 Исключить: <имя>» и новое пояснение (5.4).

## 6. Сохраняемое поведение

- **«Участники без основания» вне `keep`.** Без изменений:
  - строки списка, подпись и подтверждение `exclude`, перечитывание, `catches`;
  - сквозной тест «группа студентов: исключение постороннего» (`streams-group.e2e.test.ts`) — зелёный **без правок**.

  Снимки примеров `groupOutsiders` меняются **только** кнопками `keep` и пояснением — diff проверить глазами.
- **Тест кода экрана.** В `group-outsiders.scode.test.ts` случай «действие одно, доступно» меняется осознанно: действий теперь два. Остальные — без правок.
- **Уведомление `studentGroupOutsider`, исключение в Telegram** (`outsiderExclusion`, бан и разбан), выход (`acceptOutsiderLeave`) — не трогаются; их тесты зелёные без правок.
- **`groupRequest` и карточка заявки** — снимки без diff.

## 7. Случаи

Порядок — от очевидного к неочевидному. Уровни — `node_modules/dmg-core/docs/reference/testing.md` §3, `node_modules/dmg-ui/docs/reference/testing.md` §2. Моменты — UTC; зона места в мире тестов — Уральск (UTC+5).

### Комната 1 — домен, прикладной слой, сборка

| # | Случай | Уровень, файл | Критерий |
|---|---|---|---|
| D-1 | `keep`: участник в списке, основания нет → `outsider = { since: прежний, keptAt: at }`, событие `outsiderKept`, версия +1 | Ar, `group-participant.ar.test.ts` | К-7 |
| D-2 | `keep` — отказы, таблица; состояние и события не меняются: входа нет, исключён, уже оставлен → `NOT_OUTSIDER`; в списке, основание есть → `HAS_BASIS`; входа нет и основание есть → `NOT_OUTSIDER` (порядок проверок) | Ar | К-4а |
| D-3 | Вопросы, таблица: оставлен → `isOutsider` false, `isKept` true, `isAdmittedByOrganizer` true; заявка одобрена организатором → `isAdmittedByOrganizer` true; ни того ни другого → false | Ar | К-7 |
| D-4 | `exclude` оставленного → `NOT_OUTSIDER` | Ar | К-4а |
| D-5 | `noteJoined` оставленного — `unchanged` и при `hasBasis` true, и при false: `keptAt` цел, событий нет | Ar | К-7 |
| D-6 | Вышел и вошёл снова: оставлен → `noteLeft` убирает вход вместе с `keptAt` → `noteJoined(false)` даёт новый вход и `outsiderJoined` | Ar | К-7 |
| D-7 | `GroupOutsidersDqs`: оставленный не в списке — строка в существующей таблице отбора | DQS, `group-outsiders.dqs.test.ts` | К-7 |
| D-8 | `GroupOutsiderStatusDqs`, таблица: исключён → `excluded`; оставлен → `kept`; в списке без основания → `listed`; в списке, но есть живая запись студента → `gone`; входа нет → `gone` | DQS, `group-outsider-status.dqs.test.ts` | К-4а |
| D-9 | `keepOutsider`, организатор школы: `keptAt` — сейчас, событие `outsiderKept`, запись в UoW | UC, `keep-outsider.uc.test.ts` | К-7 |
| D-10 | `keepOutsider`, отказы: нет участника → `NOT_FOUND { participantId }`; уже оставлен → `NOT_OUTSIDER`; живая запись студента → `HAS_BASIS` (основания по человеку участника, не вызывающего); ментор школы → `ACCESS_DENIED`, ничего не записано, у несуществующего участника — тот же отказ | UC | К-4а |
| D-11 | `getGroupOutsider`: `userId`, `since`, `status` (один сценарий `listed`; ветки — у D-8); нет участника → `NOT_FOUND`; ментор → `ACCESS_DENIED`, у несуществующего — тот же отказ | UC, `get-group-outsider.uc.test.ts` | К-4а |
| D-12 | ER открытия: `outsiderJoined` → `openTasks` с видом `stream.groupOutsider`, ключом-участником, `refs`, исполнителями-организаторами, от имени системы; отказ фасада → `err` и лог; повтор события — `expectIdempotentReaction` | ER, `open-outsider-tasks.er.test.ts` | К-2 |
| D-13 | ER закрытия, таблица на два события: `outsiderExcluded`, `outsiderKept` → `closeTasks(done)` по участнику; отказ → `err` и лог | ER, `close-outsider-tasks.er.test.ts` | К-3 |
| D-14 | Ошибки `NOT_OUTSIDER`, `HAS_BASIS` — тексты 5.1 | снимок `docs/state` (`docs:gen --check`) | — |
| D-15 | Сборка: двое организаторов. Вступление без основания (`acceptGroupJoin` от системы) → `listMyTasks` у обоих `total 1`, вид `stream.groupOutsider`. А оставил (`keepOutsider`) → у Б `total 0` | сборка, `u7-app.test.ts`, новый describe «участник без основания открывает и закрывает задачи организаторов» | К-2, К-3 |

**Не проверяем повторно:**

- состав модуля, `callers`, `policy`, `touches` / `calls` / `emits` — их держат снимок `docs/state` и `arch:check`;
- ветки статуса в UC — держит D-8;
- основания по ролям школы и по решению по заявке в `keepOutsider` — сборщик фактов и `GroupBasesDqs` общие с `excludeOutsider`, их ветки проверены там;
- закрытие через `excludeOutsider` в сборке — D-13 и D-15 держат одно ребро;
- чтение старой записи без `keptAt` — поле необязательное, схему держит `tsc`.

### Комната 2 — UI и канал

| # | Случай | Уровень, файл | Критерий |
|---|---|---|---|
| U-1 | Открытие, карточка участника: `kind 'groupOutsider'`, `participantId`, `userId`, `person`, `since`; `waitingDays` = 9 (вход 02.12.2026 09:35 = 14:35 по Уральску, сейчас `NOW` 11.12.2026 07:00 = 12:00 по Уральску; 11 − 2 = 9); одно `getUsersByIds`, одно `getGroupOutsider` | код экрана, `my-tasks.scode.test.ts` | К-2, К-4 |
| U-2 | `getGroupOutsider` отказал → без `since`; `waitingDays` = 2 от `OPENED_AT` (09.12.2026 05:00 = 10:00 по Уральску; 11 − 9 = 2) | код экрана | К-4 |
| U-3 | Задача вида `stream.groupOutsider`, `refs` не по схеме → карточка `other` | код экрана | — |
| U-4 | «Исключить»: сначала подтверждение, UC не вызван; после него `excludeOutsider { participantId }` из задачи; переход — та же страница, решённое дело вида `groupOutsider` | код экрана | К-4а |
| U-5 | «Оставить» — то же с `keepOutsider` | код экрана | К-4а, К-7 |
| U-6 | Перехват, таблица: (`exclude`, `NOT_OUTSIDER`), (`keep`, `NOT_OUTSIDER`), (`keep`, `HAS_BASIS`), (`exclude`, `NOT_FOUND`) → переход с решённым делом и `alreadyDecided` | код экрана | К-4а |
| U-7 | Строка итога вида, таблица 5.5: статус × «уже решено» → исход или строки нет; имя — одним `getUsersByIds` с карточкой | код экрана | К-4а |
| U-8 | **Вид решает строку итога.** У участника есть одобренная заявка и он оставлен; решённое дело вида `groupOutsider` → строка «оставлен», не «заявка принята» (находка 2 ревью Ф1) | код экрана | К-4а |
| U-9 | Только что решённая задача не показывается (приём исправлений Ф1): задача участника ещё открыта, статус `kept`, решённое дело — он → его карточки нет | код экрана | К-4 |
| U-10 | Доступность — строки в существующую таблицу: у карточки участника видны `exclude`, `keep`, скрыты `approve`, `decline`; у заявки скрыты `exclude`, `keep`; `profile` у участника с `person` | код экрана | К-4 |
| U-11 | Дверь `profile` у карточки участника → профиль участника | код экрана | — |
| U-12 | «Участники без основания» — данные: `keepRows` в порядке `outsiders`, подписи «✅ Оставить: имя»; без профиля — «✅ Оставить: без имени»; пусто — `keepRows: []`, `keep` скрыт | код экрана, `group-outsiders.scode.test.ts` | К-7 |
| U-13 | «Участники без основания» — «Оставить»: сначала подтверждение, UC не вызван; после него `keepOutsider` со строкой, по которой нажали; экран перечитан, строки нет; `NOT_OUTSIDER` перехвачен — перечитан | код экрана | К-4а, К-7 |
| U-14 | Тексты: примеры `myTasks` 5.5, `groupOutsiders` с `keepRows` и пояснением; CH-01 — `outsiderLong`, `groupOutsiders.long` | снимки (`open-school-bot.preview.test.ts`) | К-4 |
| U-15 | **Путь организатора** (`TASKS_WORLD`):<br>1. Аскар вступает в группу студентов (`world.updates.joined`) → у А в меню «📋 Мои задачи (1)».<br>2. `/tasks` → карточка «🚪 Участник без основания» с Аскаром → «✅ Оставить» → «Да».<br>3. На экране «✅ Участник оставлен в группе студентов: Аскар» и «Ничего не ждёт»; `banChatMember` по Аскару — ни одного.<br>4. У Б `/tasks` → «Ничего не ждёт». | сквозной, `tasks.e2e.test.ts`, новый describe | К-2, К-3, К-7 |
| U-16 | Сохраняемое (раздел 6): `streams-group.e2e.test.ts` «исключение постороннего» и снимки `groupRequest` — без правок | существующие тесты | К-9 |

**Не проверяем повторно:**

- права, основания и отказы решений — домен (D-9…D-11);
- тексты дословно в коде экрана и сквозном тесте — это снимки;
- подсчёт дней по зоне — U-6 Ф1 (функция общая);
- строки итога заявки и их выбор по виду — исправления Ф1;
- исключение с карточки в сквозном тесте — то же ребро, что «Оставить», плюс бан Telegram, который держит `streams-group.e2e`;
- «Оставить» на экране в сквозном тесте — путь экрана держат U-13 и D-15;
- `outsiderToday`, `outsiderNoMoment` — только снимки: ветки данных у U-1, U-2.

**Покрытие критериев:**

| Критерий | Случаи |
|---|---|
| К-2 | D-12, D-15, U-1, U-15 |
| К-3 (исключили, оставили) | D-13, D-15, U-15 |
| К-4 (вид участника) | U-1, U-2, U-9, U-10, U-14 |
| К-4а (участник) | D-2, D-4, D-8, D-10, D-11, U-4…U-8, U-13 |
| К-7 | D-1, D-3, D-5, D-6, D-7, D-9, U-5, U-12, U-13, U-15 |
| К-9 | раздел 6, U-16 |

## 8. Критерии приёмки фазы и правила

**Критерии фазы** (из spec):

- **К-2** — вошёл в группу без основания → дело о нём в «Моих задачах» каждого организатора, пока он без основания;
- **К-3** — исключили или оставили → дело ушло у всех сразу, с карточки или с экрана; вышел сам или появилось основание — Ф3;
- **К-4а (участник)** — те же права, подтверждения и отказы, что на экране; решил другой → «уже решено» и перечитывание;
- **К-7** — оставленного больше не считают участником без основания и не спрашивают, пока он не выйдет и не войдёт снова;
- **К-9** — уведомление, экран вне «Оставить», исключение в Telegram — как были.

**Гейт:**

- шаг — `bun test <файл>`;
- комната — `bun run scripts/agent-gate.ts`;
- после обеих комнат — `bun run check`. Перед гейтом в свежей рабочей копии — `bun run graph`, `bun run docs:gen` (хвост Ф1).

**Правила.**

- Домен и прикладной слой:
  - DOM-02, DOM-07 (новый DQS — только читает, основания — через `GroupOutsidersDqs`);
  - DOM-14 (часы — `at`);
  - DOM-19 (новых статических методов Ar нет);
  - API-01 (две ER без ветвления), API-04, MAN-05, MAN-14 (вызов задач — `this.call` по `calls`, `system`);
  - MAN-13 (`touches: []`);
  - ERR-01;
  - ARC-04 (контракт);
  - TST-01, TST-08.
- UI:
  - UI-11 (`visible: true` — вместе с экраном);
  - UI-13, UI-14;
  - UI-15 (`catches`);
  - UI-19;
  - UI-38 (одно действие строки на список — отсюда `keepRows`);
  - CH-01;
  - NM-01;
  - D-OS-7;
  - TST-09.

## 9. Данные

*data-keeper.*

- **Меняется:** state `group-participant` (`data/streams/group-participants.json`, живые данные, git не защищает) получает необязательное `outsider.keptAt`.
  - Старые записи читаются как есть: поля нет — не оставлен. Миграции нет.
  - Пишет поле только `keepOutsider`; снимает вместе с входом `noteLeft`.
- **`data/task/tasks.json`** — записи нового вида `stream.groupOutsider`, формат записи прежний.
- **Снимки бесед** (`data/conversations/`) с открытым «Участники без основания»: данные экрана перечитываются при восстановлении. Старые кнопки `exclude` остаются верными: ключ строки сверяется с текущими строками, D-UI-129. Новых полей снимка нет.
- **Откат кода.**
  - Старый код отбрасывает `keptAt` при чтении: оставленные снова видны в списке «Участники без основания». Уведомления не будет — нет события.
  - Если оставленный — студент, ушедший с потока, без основания его может исключить реакция ухода.
  - Потери данных нет, решение повторяется руками.
  - Записи вида `groupOutsider` в `tasks.json` старый UI покажет карточкой `other`.
- **Разработка и проверка — только `DB_DIR=./data/fixtures`** (указание Нурболата). В фикстурах нет `streams/group-participants.json`, участников без основания там нет. Для ручной проверки нужен новый вход в группу. Тесты — во временных каталогах.
- **Выпуск** — по плану: `bun run backup` до выкатки, выкатка с подтверждения Нурболата.

## 10. Доступ

*security-auditor.*

| Вход | Что открыто | Злоупотребление | Итог |
|---|---|---|---|
| `keepOutsider` | `canDecide`, как `excludeOutsider`; запись грузится до Policy | не организатор — отказ без раскрытия существования (D-10). «Оставить всех» — право организатора по смыслу; оставленный получает основание, как принятый по заявке, — эта власть у организатора уже есть | закрыто |
| `getGroupOutsider` | `canDecide`; отдаёт `userId`, момент входа и статус | не организатор — отказ без раскрытия существования (D-11). Организатор это видит и в уведомлении, и на экране | закрыто |
| адрес `myTasks`: вид и ключ решённого дела, `alreadyDecided` | недоверенные, ссылку можно переслать | строка итога — только по статусу, прочитанному у владельца с правами смотрящего; вид выбирает, **кого** читать, а не **что** показать. Не организатору чтение отказывает — строки нет. Ложная строка невозможна: U-7, U-8 | закрыто |
| строка `keep` на `groupOutsiders` | ключ из нажатой кнопки | ключ сверяется со строками текущих данных (D-UI-129), права и статус — Policy и Ar | закрыто |
| `exclude` / `keep` с карточки | вход — из `refs` задачи на сервере | Policy `canDecide` и Ar владельца (Р-6) | закрыто |
| ER задач | только `system` | — | закрыто |
| след | `keepOutsider` пишет журнал операций; команды задач — тоже | — | есть |

Находок нет. Нового раскрытия нет: имя и ник участника организатор уже видит в уведомлении и на экране. «Оставить» не отменить из приложения — это принято в spec (раздел 6, подтверждение остаётся), отмена — DISC-OS-39.

## 11. Не покрыто платформой

Проверено по `node_modules/dmg-ui/docs`: D-UI-129, UI-38 в `reference/rules.md`, `ViewRows` в `packages/chat-ui/src/view/view-rows.ts`. Платформу не правим.

1. **Несколько действий строки на одном списке.** UI-38: «на одном списке экрана больше одного действия строки» — нарушение. Несколько действий на строку пакет отложил — DISC-UI-7 `dmg-ui`, «Переиграть» D-UI-129.
   - Spec просит «✅ Оставить у каждой строки» рядом с «🚪 Исключить».
   - *Решение tech-lead'а UI — обойти.* Второй список `keepRows` той же длины и порядка, у каждого списка своё действие строки.
   - Цена: два массива про одних людей, собранные одним проходом `load`; кнопки идут группами (все «Исключить», затем все «Оставить»), а не парами по человеку. Пары по человеку `ViewRows` не собирает: `join` ставит все строки действия в один ряд.
   - Это случай 1 нового обхода. Записать в `roadmap/discussion.md` — менеджеру работы (вопрос наверх 1).
2. **Ответ действия экрана** — тот же обход, что DISC-OS-41: строка итога через адрес. Вид `groupOutsider` — **случай 2** (вопрос наверх 2). Третий случай — заявка платформе (правило tech-lead'а).
3. **Имя в тексте `confirm`** — как в Ф1 и плане: подтверждение постоянное, имя стоит на карточке над вопросом.

## 12. Риски

| Риск | Что будет | Что делаем |
|---|---|---|
| Исправления Ф1 ещё не закоммичены или назвали адрес иначе | комната 2 строит вид на чужой форме | комната 2 стартует после коммита исправлений; имена — как в нём (раздел 1) |
| Человек вышел сам или получил основание, задача открыта до сверки Ф3 | карточка с кнопками; нажатие → «ℹ️ Это дело уже не ждёт решения…», и только что решённая задача скрыта приёмом Ф1. Без нажатия карточка висит до сверки | К-3 допускает сутки; Ф2 без Ф3 не выпускается (один трек) |
| Пропущенный сигнал выхода оставленного, затем повторный вход | `noteJoined` оставленного — `unchanged` (D-5): человек остаётся оставленным, хотя по К-7 его бы спросили снова | редкий случай; лучше не спросить лишний раз, чем стереть решение организатора повтором сигнала. Переиграть — раздел 13 |
| `isAdmittedByOrganizer` теперь включает «оставлен» — шесть мест оснований | оставленный не исключается при уходе с потока и при пересмотре выпускников | так задумано («основание — решение организатора»); в существующих тестах оставленных нет, они зелёные без правок |
| Снимки `groupOutsiders` меняются | diff `.snap` | раздел 6: diff — только кнопки `keep` и пояснение |
| Реакция задач упала | задача не открылась или не закрылась | лог ER (D-12, D-13); чинит сверка Ф3 |

## 13. Решено без человека

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Где хранится «оставлен» | `outsider.keptAt`; `organizer_decision` = заявка одобрена организатором или оставлен (план, расхождение 1) | отдельная запись решения — правка state и Ar |
| Повтор сигнала входа у оставленного | `noteJoined` → `unchanged`: решение не стирается | убрать ветку — оставленный при повторном сигнале теряет `keptAt` |
| Чем UI читает участника | новый запрос `getGroupOutsider` (один участник: момент входа и статус), а не `listGroupOutsiders`, как в плане. Строке итога и правилу «решение принято» нужен статус `excluded` / `kept` / `gone`, которого в списке нет; читать весь список ради одного человека дороже (N × записи студента и факты) | вернуть `listGroupOutsiders` — без строки итога у вида |
| Где считается статус | `GroupOutsiderStatusDqs` поверх `GroupOutsidersDqs`: «в списке ли» считается в одном месте | метод `GroupOutsidersDqs` |
| Тексты ошибок `NOT_OUTSIDER`, `HAS_BASIS` | нейтральны к действию: их объявляет и `keepOutsider` | вернуть прежние и завести свои ошибки `keep` |
| Одна ER по участникам (план: `track-outsider-tasks`) или две | две, без ветвления по событию (API-01), как в Ф1 | слить с ветвлением |
| Исход закрытия | `done` и при исключении, и при «Оставить» | исход по событию — правка ER |
| «Оставить» на экране | второй список `keepRows` (обход UI-38), кнопки группами | заявка `dmg-ui` (DISC-UI-7) — пары по человеку |
| «Ждёт» у участника | «В группе с 2 дек. — 9 дн.» от входа; не прочитан — «Ждёт N дн.» от открытия задачи; дата — `formatShortDate` | от открытия задачи всегда |
| Строки итога вида | «Участник исключён / оставлен…» — род не зависит от человека; «уже не ждёт решения» — когда участник вышел или получил основание | правка вида |
| Устаревшая карточка (вышел сам) до нажатия | обычная карточка с кнопками; после нажатия — строка «уже не ждёт» и приём Ф1. Отдельной ветки «дело не ждёт» на карточке нет (вводная менеджера: защиту не изобретать) | ветка карточки по статусу `gone` без кнопок |
| Комнаты | две: домен и UI (раздел 1); в плане — одна | одна комната фазы |
| Форма кода «Моих задач» | класс на вид (рекомендация, 5.5) | помощники экрана, как в Ф1 |

## 14. Вопросы

Человеку — нет: стратегического в брифе нет. Отступления от плана (две комнаты, `getGroupOutsider`, обход UI-38) — тактические, раздел 13.

Наверх, менеджеру работы:

1. **Завести в `roadmap/discussion.md` обход «несколько действий строки на одном списке» (случай 1).** Где — `groupOutsiders`, `keepRows`. Платформа — DISC-UI-7 `dmg-ui`. Альтернатива — заявка `dmg-ui` снять запрет UI-38. Не забыть «Последний выданный ID» (хвост Ф1).
2. **Дописать в DISC-OS-41 случай 2** — строка итога вида `groupOutsider` на «Моих задачах».
3. **Порядок старта комнаты 2** — после точки А и коммита исправлений Ф1. Отметить, когда исправления закоммичены.
4. **Находки ревью Ф1 3–6 Ф2 не берёт:**
   - 3 (переход `close` из `closed`) — заявка `dmg-core` или долг;
   - 4 (`static open`, DOM-19) — решение или долг; Ф2 новых статических методов не добавляет;
   - 5 (тест регулярки `kind`) — к исправлениям Ф1;
   - 6 (рост `tasks.json`) — во вход брифа Ф3: сверка — естественное место чистки закрытых.

   Если менеджер хочет что-то из этого в Ф2 — возврат tech-lead'у домена.

## 15. Вердикты

Заключительный круг, итоговая версия (после вводной менеджера по ревью Ф1).

- **tech-lead домена и прикладного слоя:** согласен — границы и «было → станет» по домену; `keep` / `keptAt` / `outsiderKept` / `keepOutsider` по образцу `exclude`; новые смыслы `isOutsider`, `isAdmittedByOrganizer`, `exclude`, `noteJoined` названы с последствиями для шести мест оснований; статус — DQS поверх `GroupOutsidersDqs`; две ER — копия Ф1. Отступления от плана (`getGroupOutsider` вместо списка, две ER) — раздел 13.
- **tech-lead UI и канала:** замечание — «Оставить» на экране держится на обходе UI-38 (второй список, кнопки группами); работать можно, обход записан наверх (14.1) → менеджер работы. Карточка вида, строки итога и правило «решение принято» опираются на исправления Ф1 и не дублируют их защиту; рекомендация «класс на вид» — 5.5.
- **test-designer (домен и прикладной слой):** согласен — D-1…D-15: ветки — Ar и DQS, проводка — UC, ER, сборка. Каждый критерий закрыт. Повтор с `excludeOutsider` снят: основания по фактам там.
- **test-designer (UI и канал):** согласен — U-1…U-16; числа пересчитаны при записи (U-1: 9 дн., U-2: 2 дн. — даты по Уральску). U-8 закрепляет находку 2 ревью на виде участника. Замечание → менеджер: U-9 и U-15 зависят от формы исправлений Ф1 — тест-дизайнер комнаты 2 сверяет их с коммитом исправлений до red.
- **data-keeper:** согласен — необязательное поле, старые записи читаются, миграции нет; откат без потерь, но оставленные вернутся в список (раздел 9); разработка — фикстуры, где участников без основания нет.
- **security-auditor:** согласен — `keepOutsider` и `getGroupOutsider` с `canDecide` и загрузкой до Policy; вид в адресе выбирает, кого читать, а строку итога даёт чтение владельца; ключ строки `keep` сверяется платформой. Находок нет.

Возражений нет. Бриф достаточен, чтобы обе комнаты работали без spec.

## Сдача — комната 1

*Комната 1 (домен, прикладной слой, сборка): эстафета test-designer → developer, ритм «по одному». Режим — новое поведение.*

**Что сделано.**

- Домен `stream`:
  - `GroupOutsiderVo.keptAt`;
  - событие `outsiderKept`;
  - тексты `NOT_OUTSIDER`, `HAS_BASIS` — по 5.1;
  - в Ar: `keep`, `isKept`, новые смыслы `isOutsider`, `isAdmittedByOrganizer`, `exclude`, `noteJoined`; общий тип отказа — `DecisionReject`.
- `GroupOutsiderStatusDqs` поверх `GroupOutsidersDqs`; `GroupOutsiderStatus` и схема `GroupOutsiderStatusVo` — в `group-outsiders.types.ts`.
- Def: `KeepOutsiderUcDef`, `GetGroupOutsiderUcDef`, `OpenOutsiderTasksErDef`, `CloseOutsiderTasksErDef`. Константы `STREAM_TASK_KINDS.groupOutsider`, `StreamTaskRefs.groupOutsider`. Всё подключено в `StreamModuleDef` и экспортировано из контракта.
- Бэк: `KeepOutsiderUc`, `GetGroupOutsiderUc`, `OpenOutsiderTasksEr`, `CloseOutsiderTasksEr`, регистрация в фабрике `stream`.
- Сборка — новый describe в `u7-app.test.ts`. Снимок `docs/state` обновлён через `docs:gen`.
- Точка передачи А — коммит `a9f05e08d`.

**Случаи.** D-1…D-15 закреплены, все зелёные:

| Случаи | Файл | Тестов |
|---|---|---|
| D-1, D-2 | `group-participant.ar.test.ts`, describe `keep` | 1 + таблица на 5 строк |
| D-3 | там же, «вопросы об оставленном» | таблица на 4 строки |
| D-4 | там же, строка в таблице отказов `exclude` | 1 строка |
| D-5 | там же, describe `noteJoined` | таблица на 2 строки |
| D-6 | там же, «вышел и вошёл снова» | 1 |
| D-7 | `group-outsiders.dqs.test.ts` | 1 |
| D-8 | `group-outsider-status.dqs.test.ts` | таблица на 5 строк |
| D-9, D-10 | `keep-outsider.uc.test.ts` | 5 |
| D-11 | `get-group-outsider.uc.test.ts` | 3 |
| D-12 | `open-outsider-tasks.er.test.ts` | 3 |
| D-13 | `close-outsider-tasks.er.test.ts` | 3 |
| D-14 | `docs:gen --check` | — |
| D-15 | `u7-app.test.ts` | 1 |

Красными до кода были все, кроме перечисленных ниже. По каждому исключению красный проверен мутацией или причина названа:

- **D-5, строка «основания нет».** Прежний код случайно давал тот же `unchanged`: оставленный считался `isOutsider`. Строка «основание есть» была красной.
- **D-6.** Это характеризация. `noteLeft` и раньше снимал вход целиком; бриф: «как есть».
- **D-7.** Тест написан после Ar, как в порядке брифа. Красный проверен мутацией: оба новых смысла (`isOutsider` и `isAdmittedByOrganizer`) откатывались — тест падал.
- **D-12, повтор события.** Тест зелёный и на пустой реакции — так же было в Ф1.
- **D-15.** Тест написан после UC и ER. Красный проверен мутацией: ER закрытия закрывала задачу чужого вида — тест падал.

**Отступления от брифа — с причиной.**

1. **Схема `GroupOutsiderStatusVo`.** Бриф называл только тип `GroupOutsiderStatus`. Выход `getGroupOutsider` требует схему picklist, а схема и тип по одному знанию лежат в одном месте. Образец — `StandingVo` в `stream-progress.types.ts`. Схема экспортирована из контракта с «Кто / Зачем».
2. **`visible: true` у `keepOutsider` и `getGroupOutsider` не стоит.** Так велит бриф (5.1): ставит комната 2. В Def — комментарий об этом.
3. **В коммит точки А попали Def двух ER.** В разделе 1 они не названы. Они нужны модулю вместе с константами вида, а на комнату 2 не влияют.
4. **D-7 — отдельный случай.** Бриф просил строку в таблице отбора, но в `group-outsiders.dqs.test.ts` таблицы нет: там отдельные случаи.
5. **`getGroupOutsider` без входа не отдаёт поле `since`.** Бриф: «нет — поля нет». Ключа нет совсем, а не `undefined`.

**Все ли крайние случаи.** Да, по брифу:

- обычный путь;
- каждый отказ и порядок проверок `keep` (входа нет и основание есть → `NOT_OUTSIDER`);
- повтор: уже оставлен → `NOT_OUTSIDER`, повтор сигнала входа у оставленного → `unchanged`, повтор события ER;
- выход и повторный вход;
- не тот, кто вправе, — в том числе по несуществующему участнику;
- отказ фасада задач.

**Нет ли лишних тестов.** Нет:

- ветки статуса — только в D-8; UC держит проводку одним сценарием `listed`;
- основания по ролям и по заявке в `keepOutsider` не повторяются: их держит тест `excludeOutsider`, сборщик фактов общий;
- D-3 строка «заявка одобрена по основанию → false» ловит, если `isAdmittedByOrganizer` начнёт считать любое одобрение.

**Сомнения для ревьюера.**

- **Загрузка «запись, записи студента, факты» теперь в трёх UC:** `excludeOutsider`, `keepOutsider`, `getGroupOutsider` — по 8 одинаковых строк. Бриф велел копировать. Если третья копия — повод, есть кандидат: метод `GroupFactsCollector`, например `participant(participantId)`.
- **`GroupOutsiderStatusDqs` спрашивает `GroupOutsidersDqs` списком из одного кандидата.** Это прямое следование «основания — только через `GroupOutsidersDqs`»; отдельного метода «в списке ли» у списка нет.
- Подсказка гейта про `dmg-data-keeper` (затронут state): поле необязательное, вердикт data-keeper — раздел 9. Отдельно его не звали.

**Что передаю комнате 2.**

- **Откуда импортировать.** Из `@u7-scl/domain/stream/contract`: `KeepOutsiderUcDef`, `GetGroupOutsiderUcDef`, `GroupOutsiderStatus` (+ `GroupOutsiderStatusVo`), `STREAM_TASK_KINDS.groupOutsider`, `StreamTaskRefs.groupOutsider`, `GroupParticipantEvents.outsiderKept`.
- **Ответ `getGroupOutsider`** — `{ userId, since?, status }`:
  - `NOT_FOUND` — только если записи участника нет;
  - вышел из группы → `status: 'gone'` без `since`;
  - исключён и оставлен — `since` есть.
- **`visible: true`** у обоих UC ставит комната 2 вместе с экранами (UI-11).
- **Метки ошибок поменялись:** `HAS_BASIS` — «…решать нечего», описание `NOT_OUTSIDER` — новое. Снимок `docs/state/openSchoolUi/streams/groupOutsiders.md` уже обновлён; снимки `.snap` бесед этих текстов не содержат.

**Гейт.** Перед ним — `bun run docs:gen`. `bun run scripts/agent-gate.ts` — зелёный, 116 с: 33 пакета и `arch:check`. `docs:gen --check` — расхождений нет. `graph` и `seed:fixtures` не понадобились.

**Хвосты.**

- **`gen er` пишет заготовку под `created`:** `on: [created]`, `touches: [агрегат]`. Для ER, которая зовёт чужой модуль, всё переписывается руками. Заготовка теста `gen uc` берёт вход `groupParticipantId` вместо имени поля из Def.
- **D-7 в брифе ссылается на «таблицу отбора», которой нет в тесте.** Tech-lead'у брифа стоит сверять форму «строка в таблице» с файлом.

**Вердикты.**

- **test-designer (домен и прикладной слой):** согласен — D-1…D-15 закреплены на уровнях брифа. Красные до кода, исключения названы и проверены мутацией. Повторов между уровнями нет.
- **developer (домен, прикладной слой, сборка):** согласен — контракт и точка А по брифу, образцы `exclude`/`excludeOutsider`, `getGroupJoinRequest`, ER Ф1. Отступления 1–5 — с причинами.

## Сдача — комната 2

*Комната 2 (UI и канал): эстафета test-designer → developer, ритм «пачкой»: все тесты U-1…U-15 → красный → весь код. Режим — новое поведение; раздел 6 — сохраняемое.*

**Что сделано.**

- Домен: `visible: true` у `keepOutsider` и `getGroupOutsider` (передача комнаты 1, UI-11). Комментарий «ставит фаза экрана» убран.
- Общие тексты `streams`: `GROUP_OUTSIDER_CONFIRM` (`exclude` — дословно прежний текст экрана), `GroupOutsiderKeepRow`.
- «Участники без основания»:
  - Def — `keepRows`, действие `keep` по 5.4, `exclude.confirm` из общей константы; тексты экрана и сторис `reviewOutsiders`; примеры `list`, `long`, `empty` с `keepRows`;
  - код — `keepRows` тем же проходом `load`; у `exclude` и `keep` общие шаги и доступность;
  - вид — новое пояснение.
- «Мои задачи»:
  - Def — карточка `GroupOutsiderCard`, `DecidedKind` += `groupOutsider`, строка итога `GroupOutsiderDecided`, действия `exclude` и `keep` с подтверждениями, `reads` += `getGroupOutsider`, `catches` += `NOT_OUTSIDER`, `HAS_BASIS`, абзац описания, 8 примеров по 5.5;
  - код — по рекомендации tech-lead'а, класс на вид (следующий пункт);
  - вид — карточка участника, строки итога, ряд `decide` из четырёх действий.
- **Класс на вид.** Новые файлы:
  - `view-my-tasks/my-tasks.types.ts` — контракт вида `MyTaskKind`, а также `CardDraft` и `Settled`;
  - `join-request-card.ts` (`JoinRequestCard`) — сюда переехали статические помощники Ф1 `joinRequest` и `settledJoinRequest`;
  - `outsider-card.ts` (`OutsiderCard`).

  Экран держит реестр `Record<DecidedKind, MyTaskKind>`. Задачу он отдаёт классу её вида, дело из адреса — классу вида дела. `switch` Ф1 заменён реестром: полноту по `DecidedKind` проверяет тип. Тесты кода экрана Ф1 при переносе не менялись.
- Снимок `docs/state` — `docs:gen`.

**Случаи.** U-1…U-16 закреплены, все зелёные:

| Случаи | Файл | Тестов |
|---|---|---|
| U-1, U-2 | `my-tasks.scode.test.ts`, «карточка участника без основания» | 2 |
| U-3 | там же, строка в таблице «дело, которое UI не умеет показать» | 1 строка |
| U-4, U-5 | «решение по участнику без основания»: подтверждение и вызов | 2 таблицы по 2 строки |
| U-6 | там же, перехват | таблица на 4 строки |
| U-11 | там же, «Профиль» | 1 |
| U-7 | «строка итога по участнику без основания» | таблица на 5 строк (исход) и на 4 строки (строки нет) |
| U-8 | там же | 1 |
| U-9 | «задача только что решённого участника ещё открыта» | таблица на 2 строки (`kept`, `gone`) |
| U-10 | строки в таблице «какие действия видны» | 2 строки |
| U-12 | `group-outsiders.scode.test.ts` — ожидания в существующих тестах данных (отступление 1) | — |
| U-13 | там же, describe «Оставить» | 3 |
| U-14 | `open-school-bot.preview.test.ts` | 8 новых снимков `myTasks`; 2 снимка `groupOutsiders` изменены |
| U-15 | `tasks.e2e.test.ts`, describe «участник без основания у двух организаторов» | 1 (5 прогонов из 5 зелёные) |
| U-16 | `streams-group.e2e.test.ts`, снимки `groupRequest`, `group-outsiders.view.test.ts` | без правок, зелёные |

Красными до кода были все, кроме одного. Строка U-3 «`refs` участника не по схеме → `other`» была зелёной: до кода вид был незнаком экрану. Красный проверен мутацией: `OutsiderCard.card` брал `refs` без схемы — тест падал.

Diff `.snap` проверен глазами. Добавлены 8 примеров `myTasks`. У `groupOutsiders list` и `long` добавлены только кнопки «✅ Оставить: …» и вторая фраза пояснения. Прочие снимки, включая `groupRequest` и `myTasks` Ф1, без изменений.

**Отступления от брифа — с причиной.**

1. **Раздел 6, «остальные тесты кода экрана `groupOutsiders` без правок».** Три теста данных сравнивают `data` целиком (`toStrictEqual`) и с новым полем `keepRows` не проходят. Не завёл рядом три почти одинаковых теста, а добавил ожидания `keepRows` в существующие: «строки по порядку», «профиля нет», «список пуст». Так закреплён U-12. Случай «действие одно» стал «действий два», как и велел бриф.
2. **U-10, «у заявки скрыты `exclude`, `keep`».** Новых строк нет. Существующие строки таблицы сравнивают список действий целиком, поэтому видимые `exclude` или `keep` у заявки их уже ломают.
3. **U-7: строки «нет строки итога» шире таблицы 5.5.** Добавлены «`listed` с `alreadyDecided`» и «вышел, нажатие прошло». Вторая проверяет и пропуск задачи: `total 1`.
4. **Мир «Моих задач».** Добавлены `ASKAR`, `withOutsider`, `outsiderTask`, `settleOutsider` / `settleOutsiderLate`, ответы `getGroupOutsider`, `excludeOutsider`, `keepOutsider`. Задачу участника мир закрывает по виду и ключу, чтобы U-8 (у участника и заявка, и дело участника) не задевал задачу заявки.
5. **Тексты, которых нет в брифе:** `hint` экрана и сторис — «Реши, кого исключить из группы, а кого оставить»; `description` примеров. Участник вошёл сегодня, но момент входа не прочитан — «Ждёт с сегодня.», та же фраза, что у незнакомого дела.
6. **Пример `outsiderLong`** — вход 5 авг., 128 дн., как у `long` Ф1: дата и число дней сходятся.

**Все ли крайние случаи.** Да, по брифу:

- обычный путь;
- участник не прочитан, `refs` не по схеме, профиля нет;
- оба решения: подтверждение и вызов;
- четыре отказа;
- строка итога по каждому статусу × «уже решено»;
- вид решает строку итога при одном ключе у двух видов;
- пропуск ещё открытой задачи: оставлен и вышел;
- доступность и дверь профиля;
- на экране: пустой список, без профиля, «Оставить» с перечитыванием и перехватом.

Отказ `keepOutsider` политикой на экране не проверял: перехват `exclude` и `keep` один, и случай «ACCESS_DENIED не перехвачен» у `exclude` уже есть.

**Нет ли лишних тестов.** Нет:

- ветки — только в коде экрана, тексты — только в снимках;
- сквозной тест — один путь «Оставить»: меню, `/tasks`, подтверждение, итог, бана нет, дело ушло у второго;
- U-9 по `gone` и строка U-7 «вышел, нажатие прошло» похожи, но проверяют разное: первая — пропуск при `already: false`, вторая — что пропуск есть, а строки нет.

**Сомнения для ревьюера.**

- **`CardDraft.complete`** — замыкание. Класс вида дочитывает карточку без человека и дней, а собирает её экран после одного чтения профилей на всех. Если замыкание неудобно, альтернатива — класс вида получает людей и часы, но тогда чтение профилей уходит в каждый вид.
- **`personCard`** заменил `joinCard`: шаги решения и профиля берут любую карточку с человеком. Какой вид решать, по-прежнему решает доступность. Переход `decide(kind)` знает вид своего действия.
- Кнопки «Оставить» на экране идут группой после всех «Исключить» — обход UI-38 (DISC-OS-42), видно в снимке `groupOutsiders list`.

**Гейт.** Перед ним — `bun run docs:gen` и `bun run graph`. `bun run scripts/agent-gate.ts` — зелёный, 261 с: 33 пакета и `arch:check`. Посев фикстур не понадобился.

**Как увидеть.** На фикстурах участника без основания нет (раздел 9), а вход в группу из фикстур не воспроизвести. Путь виден в сквозном тесте `bun test runners/u7-bot/tests/e2e/tasks.e2e.test.ts`, тексты — в снимках `bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts` (примеры `myTasks outsider*`, `keptNext`, `excludedLast`, `groupOutsiders list`).

**Хвосты.**

- В разделе 6 брифа сказано «остальные тесты без правок». Это несовместимо с тестами, которые сравнивают `data` целиком. Tech-lead'у при добавлении поля данных стоит сверять это с формой тестов.
- U-10 просил строки «у заявки скрыты…», хотя их уже держит сравнение полного списка. Та же находка, что у комнаты 1 с «таблицей отбора»: форму случая стоит сверять с файлом теста.

**Вердикты.**

- **test-designer (UI и канал):** согласен — U-1…U-16 закреплены на уровнях брифа: ветки — код экрана, тексты — снимки, путь — один сквозной. Красные до кода, исключение U-3 проверено мутацией. Повторов между уровнями нет. Отступления 1–3 — по форме существующих тестов.
- **developer (UI и канал):** согласен — описание и код по 5.3–5.7, класс на вид по рекомендации tech-lead'а, `visible: true` вместе с экранами. Отступления 4–6 — с причинами.
