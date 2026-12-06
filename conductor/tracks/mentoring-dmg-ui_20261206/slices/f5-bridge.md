# Бриф среза: Ф5 — мост-контроллер `mentor` и удаление старого

Черновик `dmg-tech-lead` (Sonnet, ≈221k, 6 мин), 2026-12-07, по коду после Ф4б; приёмка — Opus (раздел «Приёмка брифа» в конце — правки поверх черновика имеют приоритет). Режим «По образцу»: эталон — мост `learning` (`runners/u7-bot/src/bridge/learning-bridge-controller.ts`, его тест, e2e `tests/e2e/learning-bridge.e2e.test.ts`). Закрывает ФР-7, ФР-8, критерии 1, 7, 8 spec. Коды моста — из таблицы [Ф4б](./f4b-students-paging.md) («Коды моста для Ф5»), здесь — полный список по grep.

## Расхождения spec/plan с кодом (проверено grep)

1. **Выходы `students`/`myStreams` уже сняты.** `StreamCardScreenDef` (`platform/ui/src/streams/view-stream/stream-card.screen.ts:181-192`), `StreamModulePickScreenDef` (`stream-module-pick.screen.ts:58`) и `StreamCreateScreenDef` (`stream-create.screen.ts:78`) держат `myStreams` как действие с `to`, а не выход; в `exits` у них только `mainMenu`. В `bridge.const.ts` слов `students`/`myStreams` нет (`LEGACY_EXIT_CODES` — `:149-170`). Для ФР-8 в Ф5 остаётся проверка grep. `legacy-exits.test.ts:174-185` (неизвестный выход `StreamCardScreenDef.myStreams` из прошлых снимков не принят) — оставить: ветка «выход не из списка», тест живой.
2. **Поле `mentorController` в `create-ui-app.ts` не исчезает.** Контроллер `mentor` остаётся в `uiApp` под тем же именем: на него идёт нажатие `mentor:*` и меню. Порядок регистрации закреплён в `create-ui-app.test.ts:203-224`. Меняется источник: сейчас `new MentorController()` (`create-ui-app.ts:66`), станет обязательная опция `mentorController: U7BotController`, как `learningController` (`create-ui-app.ts:50-51`). Удаляются импорт и `new`.
3. **`monitorPath` (`stream-bridge-controller.ts:93-101`) заменяется, а не удаляется.** Коды `stream:view-stream:students|student-detail` — живые кнопки в старых сообщениях. Они делегируют на якорь моста `mentor` (`mentor:bridge:students:<id>`, `mentor:bridge:progress:<id>`), как `learning` делегирует на `STREAM_BRIDGE_ANCHOR`.
4. **Кнопка меню** рисуется в `controllers/mentor/stories/submenu.ts:32-47` (`menuButtons`, priority 30, «🛠️ Инструменты ментора», код `mentor:submenu:start`).
5. **Тесты вне списка плана.**
   - `tests/e2e/transport.e2e.test.ts:10,71,276,454` использует `new MentorController()` как «второй контроллер»; кодов `mentor` в файле нет — убрать контроллер.
   - `tests/mentor/mentor.integration.test.ts:18` содержит `MentorController` в `describe` — под grep критерия 1.
   - `config.test.ts` и `open-school-bot.preview.test.ts` правок не требуют: «mentor» там — список менторов школы и имена примеров. `transition-bridge.community.test.ts` и `open-school-bot-community-test` — только слово «ментор» в тексте.
6. **Реестр долга и `arch:check` (ARC-12).** `DebtRegistryChecker` требует признак в каждом glob «Места»: C-DEBT-53 (`student-rows.ts`, `lagById`) и C-DEBT-69 (`status-mark.ts`, `buttons.ts`) теряют файлы в Ф5 — закрыть **в коммите Ф5**; в C-DEBT-58 убрать «перевод кодов ментора (`mentor-stream-codes.ts`)» из Места, добавить мост `mentor`. Правит оркестратор.
7. **Мёртвое после удаления, вне списка плана** (потребителей нет):
   - `controllers/shared/student-dmg.test-kit.ts` (единственный потребитель — `monitor.test.ts`);
   - экспорты `streamView`, `streamNotFound`, `streamViewBase` в `controllers/shared/stream-dmg.test-kit.ts` (остальное нужно `questionnaire-dmg.test-kit.ts:21`);
   - `STREAM_CODES` в `bridge/bridge.codes.ts:8-14` (потребители — удаляемые сторис и `stream-bridge-controller.test.ts:140-145`);
   - `Routes.school` в `controllers/shared/routes.ts:21-24` (единственный потребитель — `buttons.backToSchool`).

## Границы

**Пакет:** `runners/u7-bot`. Правим `src/bridge/**`, `src/controllers/{mentor,shared}`, `src/core/stream-dispatch.types.ts`, `src/create-ui-app*.ts`, `src/main.ts`, `tests/e2e/**`, `tests/helpers/bridge-world.ts`, `tests/mentor/**`.

**Не трогаем:**
- `platform/**`, `frontend/**`, `backend/**` — экраны готовы (Ф3–Ф4б);
- `dmg-core`/`dmg-ui`, `data/` (сессии — синтетикой через `BridgeWorld.plantLegacyScreen`/`saveSession`, `bridge-world.ts:256,284`);
- `legacy-ui/**`, `UpdateRoutes` (правило «чей апдейт» не меняется: добавляется только путь якоря);
- `controllers/shared/buttons.ts` кроме `backToSchool`; `controllers/app`, `questionnaire`;
- `conductor/**` — правит оркестратор.

## Решения брифа

| # | Решение | Основание |
|---|---|---|
| 1 | Класс `MentorBridgeController` (`bridge/mentor-bridge-controller.ts`, типы — `mentor-bridge-controller.types.ts`, `name = 'mentor'`, `stories = []`). Имя не содержит `MentorController` — grep критерия 1 чистый. | Образец `LearningBridgeController`. |
| 2 | Якорь `MENTOR_BRIDGE = { controller: 'mentor', story: 'bridge', path: 'mentor/bridge' }` в `bridge.const.ts` рядом с `LEARNING_BRIDGE`; путь — в `BRIDGE_PATHS` (шесть якорей). Строковые коды якоря `MENTOR_BRIDGE_ANCHOR` — **только в `bridge.codes.ts`** (без импортов набора UI, им пользуется мост `stream`), рядом со `STREAM_BRIDGE_ANCHOR`. | `learning` — `bridge.const.ts:76-82`. Поведение `UpdateRoutes.onBridge` не меняется. |
| 3 | Цели якоря `MentorGoal`: `streams`, `streams:<completed\|archived\|all>`, `students:<streamId>`, `students-all:<streamId>`, `progress:<studentId>`. Адрес собирает `AddressCodec(OpenSchoolUiSetDef)` из `MentorStreamsScreenDef` / `StreamStudentsScreenDef` / `StudyProgressScreenDef`. Id идёт в адрес только по `v.is(Def.params, …)`; не по схеме — `MentorStreamsScreenDef.at({})`. | `learning-bridge-controller.ts:147-169`. |
| 4 | Карточка, программа, детали потока и мастер (`view-stream-mentor:*`, `activate-stream`, `create-stream:start`) делегируются на `STREAM_BRIDGE_ANCHOR.card/program/details/to('create')` — как сейчас `MentorStreamCodes`. | Перенос `mentor-stream-codes.ts:34-60` без смены экранов. |
| 5 | **Мост ничего не читает в домене и ничего не исполняет.** Кода, несущего `streamId` вместо `studentId`, нет — чтений, как у `learning` (`getStudentInStream`), не нужно. Права решает экран. Тесты утверждают «ноль вызовов UC». | D-41, ERR-07. |
| 6 | **Любой неизвестный или битый код `mentor:*` → «Мои потоки»** (`streams`). Заметно: `mentor:submenu:start` у не-ментора раньше давал «⚠️ У вас нет доступа» (`submenu.ts:21-23`), теперь — пустой «Мои потоки»; шаги старого мастера `create-stream:accept\|skip\|confirm\|step:*` и id не uuid раньше давали «⚠️ Неизвестная команда», теперь — «Мои потоки». Утечки нет: экран читает только потоки субъекта (`mentor-streams.screen.ts:20-24`). | Р-11, prescan. В «чего мост не воспроизводит». |
| 7 | Фильтр `my-streams:list[:completed:1][:archived:1]`: только `completed` → `streams:completed`, только `archived` → `streams:archived`, оба → `streams:all`, без флагов → `streams`. | Ближайшее по смыслу: новые фильтры взаимоисключающие. |
| 8 | Кнопка меню — константа `MENTOR_BRIDGE_MENU_BUTTON` в `bridge.const.ts` (как `LEARNING_BRIDGE_MENU_BUTTON`, `:124-131`): `kind: 'callback'`, `text: '🛠️ Менторинг'`, `priority: 30`, `action: MENTOR_CODES.streams = 'mentor:my-streams:list'` (в `bridge.codes.ts`; меню моста не префиксуется, `u7-bot-controller.ts:37-60`), `description` в стиле соседей («🛠️ Менторинг — твои потоки, студенты, итоги и создание потока»). `menuButtons(actor)` синхронный: `actor.user.isSchoolMentor() \|\| actor.user.isAdmin()` (`user.ar.ts:119`), без UC; `isMentor()` не вызывать. | Условие видимости прежнее (`submenu.ts:50-52`). |
| 9 | Мост `stream`: `monitorPath` → приватный `mentorGoal(action, id)`; для `students`/`student-detail` при uuid — `delegate` на `MENTOR_BRIDGE_ANCHOR.students(id)` / `.progress(id)`. Комментарий и шапку класса обновить. | Расхождение 3. |
| 10 | `TransitionBridge.mentorController = new MentorBridgeController(this.handoffs)`. Опция `mentorController: U7BotController` в `CreateUiAppOptions` (комментарий как у `learningController`), проброс в `main.ts:117-121` и `tests/helpers/bridge-world.ts:322-328`. | Расхождение 2. |
| 11 | Удалить сверх списка плана (расхождение 7): `student-dmg.test-kit.ts`, `streamView`/`streamNotFound`/`streamViewBase`, `STREAM_CODES`, `Routes.school`. В шапке `routes.ts` пример `Routes.mentor.monitorStudents` заменить примером на живом маршруте. | Мёртвый код (CODE-04, C-DEBT-69 по духу). |
| 12 | `tests/mentor/mentor.integration.test.ts` **оставить**, переименовать `describe` → «Мои потоки ментора (интеграционный)»: единственный прогон `listStreams` по `mentorId` на реальных репозиториях фикстуры (четыре статуса). | TST-08: не дубль `read-stream.uc.test.ts:205-223` (там репозиторий подставной). |
| 13 | Входы e2e в «Мои потоки»: `/start` → «🛠️ Менторинг» (один шаг вместо «Инструменты ментора» → «Мои потоки»). Подписи на экране — по `MentorStreamsScreenDef` (`mentor-streams.screen.ts:93-110`). | Р-12. |

## Шаги

**`dmg-test-designer` (красные, до кода).** Падают по существу: нет класса моста, нет константы кнопки, нет пути `mentor/bridge`.
- `src/bridge/mentor-bridge-controller.test.ts` — по образцу `learning-bridge-controller.test.ts:99-145`: хелпер `press(data)` делает нажатие, затем якорь и передачу; `dispatch` — `mock`, который не должен вызываться. Таблица «Коды → экран» целиком, кнопка меню, неизвестные коды.
- `tests/e2e/mentor-bridge.e2e.test.ts` — по образцу `learning-bridge.e2e.test.ts` (мир `core-education`, `tapOld`): по представителю на экран, сессия со старым путём, кнопка меню, `/link`.
- Правки существующих — в «Судьбе тестов».

Что проверять (TST-08: мост проверяет «код → экран+параметры», не содержимое экрана):
1. **Каждый код из таблицы → цель.** Юнит: путь делегата и адрес передачи (`toAddress(codec.encode(Def.at(params)))`). E2E: по одному представителю на экран (`mentorStreams` с каждым фильтром, `streamStudents` без/с `showLeft`, `studyProgress`) — маркер экрана в тексте и `world.dialogOf(tg)?.path === 'mentor/bridge'`.
2. **Не исполняет.** Для `complete-confirm-confirm:<id>:advanced`, `mark-abandoned-confirm:<id>`, `view-stream-mentor:archive-confirm:<id>`, `activate-stream:activate:<id>` — запись студента и статус потока не изменились (чтение через `apiApp.dispatch`, как `recordOf`, `learning-bridge.e2e.test.ts:98-110`). Юнит — `dispatch` не вызван.
3. **Id не uuid, пустой, лишний хвост, пустая строка** → `streams`, без вызовов.
4. **Сессия со старым путём не падает** (e2e, синтетика):
   - `saveSession(tg, { dialog: { path, seq: 4 } })` для `mentor/monitor`, `mentor/my-streams`, `mentor/submenu`, `mentor/view-stream-mentor`, `mentor/activate-stream` → `restart()`;
   - текст → «работаю с кнопками» (расширить `test.each` в `streams-bridge.e2e.test.ts:599`, не копировать);
   - `/start` → меню с «🛠️ Менторинг» у ментора; `/cancel` → короткое меню; `/help` без сбоя; старая кнопка того же пути переводит путь на `mentor/bridge`;
   - `/link` на сессии `mentor/monitor` → заметка школы, не ссылка (образец — `learning-bridge.e2e.test.ts:263-275`).
5. **Кнопка меню (юнит + e2e).** Актор — `userActor(init, schoolRoles)` (`core/user-actor.test-kit.ts`): ментор школы и админ → ровно `MENTOR_BRIDGE_MENU_BUTTON` (`toEqual`); роль MENTOR записи без списка школы, организатор без MENTOR, GUEST, SUBSCRIBER, студент → нет; `dispatch` не вызывается. E2E: Алексей (ментор) и Администратор → кнопка есть, нажатие открывает «Мои потоки» (путь `mentor/bridge`); Гость, Андрей (студент), Ольга (организатор) → нет.
6. **Мост `stream`:** `view-stream:students:<id>` → делегат `mentor:bridge:students:<id>`; `student-detail:<id>` → `mentor:bridge:progress:<id>`; id не uuid → прежняя ветка каталога.
7. **TST-09:** новых экранов и схем нет — новых тестов в `*.ui-app.test.ts` не писать; тесты состава правятся механически.

**Автор (flash, по образцу).**
1. `bridge.codes.ts`: `MENTOR_CODES`, `MENTOR_BRIDGE_ANCHOR`; удалить `STREAM_CODES`, поправить комментарий над `STREAM_BRIDGE_ANCHOR` (упоминает `MentorStreamCodes`).
2. `bridge.const.ts`: `MENTOR_BRIDGE`, `MENTOR_BRIDGE_MENU_BUTTON`, `BRIDGE_PATHS`; «пятый якорь» → шестой.
3. `mentor-bridge-controller.ts` и `.types.ts`; `transition-bridge.ts` (поле, шапка «пять» → «шесть»); `create-ui-app.ts`, `main.ts`, `bridge-world.ts`.
4. `stream-bridge-controller.ts`: `monitorPath` → `mentorGoal`.
5. Удаление (список ниже), правка существующих тестов, переименование `describe` в `mentor.integration.test.ts`.
6. Гейт.

## Было → станет

### Коды старого механизма → экран `dmg-ui`

Коды приходят в мост без префикса `mentor:` (так отдаёт `uiApp`). Источник — `controllers/mentor/**` (`monitor.ts:46-82`, `my-streams.ts:29-57`, `submenu.ts:31-47`, `controller.ts:31-40`), `bridge/mentor-stream-codes.ts`, `stream-bridge-controller.ts:93-101`, `shared/routes.ts:25-31`.

| Старый код (полный) | Экран и параметры | Параметра нет? |
|---|---|---|
| `mentor:submenu:start` (любое действие `submenu`) | `mentorStreams {}` | — |
| `mentor:my-streams:list` | `mentorStreams {}` | — |
| `mentor:my-streams:list:completed:1` | `mentorStreams {filter:'completed'}` | — |
| `mentor:my-streams:list:archived:1` | `mentorStreams {filter:'archived'}` | — |
| `mentor:my-streams:list:completed:1:archived:1` (и обратный порядок) | `mentorStreams {filter:'all'}` | — |
| `mentor:my-streams:<не list>` | `mentorStreams {}` | — |
| `mentor:monitor:students:<streamId>` | `streamStudents {streamId}` | — |
| `mentor:monitor:students-all:<streamId>` | `streamStudents {streamId, showLeft:true}` | — |
| `mentor:monitor:detail:<studentId>` | `studyProgress {studentId}` | `streamId` нет; экран берёт поток из записи |
| `mentor:monitor:history:<studentId>` | `studyProgress {studentId}` | история — действие экрана |
| `mentor:monitor:mark-abandoned[-confirm]:<studentId>` | `studyProgress {studentId}` | снятие — «🎯 Итог» из прогресса |
| `mentor:monitor:complete:<studentId>`, `complete-confirm[-confirm]:<studentId>:<исход>` | `studyProgress {studentId}` | исход из кода игнорируется |
| `mentor:monitor:<прочее>`, без id, id не uuid | `mentorStreams {}` | — |
| `mentor:view-stream-mentor:students:<streamId>` | `streamStudents {streamId}` | — |
| `mentor:view-stream-mentor:student-detail:<studentId>` | `studyProgress {studentId}` | `streamId` нет |
| `mentor:view-stream-mentor:view\|complete\|complete-confirm\|archive\|archive-confirm:<streamId>` | `streamCard {streamId}` (делегат `STREAM_BRIDGE_ANCHOR.card`) | — |
| `mentor:view-stream-mentor:program:<streamId>`, `prog:<streamId>[:хвост]` | `streamProgram {streamId}` (делегат `.program`; хвост листания не переносится) | — |
| `mentor:view-stream-mentor:details:<streamId>` | `streamDetails {streamId}` (делегат `.details`) | — |
| `mentor:activate-stream:activate:<streamId>` | `streamCard {streamId}` (запуск не исполняется) | — |
| `mentor:create-stream:start` | `streamModulePick {}` (делегат `STREAM_BRIDGE_ANCHOR.to('create')`) | — |
| `mentor:create-stream:<accept\|skip\|confirm\|step:*>`, любой другой `mentor:*`, пустой код | `mentorStreams {}` | шаги старого мастера не живут |
| `stream:view-stream:students:<streamId>` (код остаётся в `stream`) | `streamStudents {streamId}` через делегат на якорь `mentor` | — |
| `stream:view-stream:student-detail:<studentId>` | `studyProgress {studentId}` через тот же делегат | `streamId` нет |

`Routes.mentor.monitorStudents/myStreams` (`routes.ts:25-31`) потребителей не имеют — удаляются без замены.

### Прикладной слой

| Было | Станет |
|---|---|
| `MentorController` (`controllers/mentor/controller.ts`): три сторис + `handleCallback` с `MentorStreamCodes` | `MentorBridgeController` (`bridge/mentor-bridge-controller.ts`), без сторис |
| `bridge/mentor-stream-codes.ts` (`MentorStreamCodes`) | логика — в `MentorBridgeController` (решения 3-4) |
| `SubmenuStory.menuButtons` («🛠️ Инструменты ментора», `mentor:submenu:start`) | `MentorBridgeController.menuButtons` («🛠️ Менторинг», `mentor:my-streams:list`) |
| `StreamBridgeController.monitorPath` → `mentor:monitor:*` | делегат на якорь `mentor` |
| `create-ui-app.ts`: `new MentorController()` | опция `mentorController` |
| `BRIDGE_PATHS`: пять путей | шесть (`mentor/bridge`) |

### Список удаляемого (ФР-8)

| Что | Потребители (кроме удаляемого) | Чем заменить |
|---|---|---|
| `runners/u7-bot/src/controllers/mentor/` целиком: `controller.ts`, `ui-spec.md` (D-80), `stories/{monitor,my-streams,submenu}.ts` и `.test.ts` | `create-ui-app.ts:6,30,66,80,124`; e2e `admin`, `transport`, `mentor-management`, `mentor-monitor` | мост `mentor`, экраны Ф3–Ф4б |
| `controllers/shared/student-rows.ts` | только `monitor.ts:27` | `getStreamProgress` (`streamStudents`) |
| `core/stream-dispatch.types.ts` | `student-rows.ts:10`, `monitor.ts:11` | — |
| `bridge/mentor-stream-codes.ts` + `.test.ts` | `controllers/mentor/controller.ts:1` | `MentorBridgeController` |
| `controllers/shared/status-mark.ts` | нет | — |
| `buttons.backToSchool` (`buttons.ts:27-30`), `Routes.school` (`routes.ts:21-24`) | только друг друга | — |
| `Routes.mentor` (`routes.ts:25-31`), пример в шапке `routes.ts:10-13` | нет | — |
| `STREAM_CODES` (`bridge.codes.ts:8-14`), импорт в `stream-bridge-controller.test.ts:22` | `my-streams.ts`, `monitor.ts`, `submenu.ts` | — |
| `StreamBridgeController.monitorPath` | `route()` `:79` | `mentorGoal` (решение 9) |
| `controllers/shared/student-dmg.test-kit.ts`; `streamView`, `streamNotFound`, `streamViewBase` в `stream-dmg.test-kit.ts` (`testCallers`, `dmgDispatch` остаются) | `monitor.test.ts`, `my-streams.test.ts` | — |
| `tests/e2e/mentor-management.e2e.test.ts`, `tests/e2e/mentor-monitor.e2e.test.ts` | — | см. TST-08 |

## Сохраняемое поведение

- Кнопки из прошлых сообщений ведут на ближайший экран и ничего не исполняют: запуск, завершение, архив потока, итог и снятие студента только открывают экран, где действие и подтверждение есть (`mentor-stream-codes.ts:12-20`).
- Разбор кода: id — только uuid; `prog` принимает хвост, остальные действия `view-stream-mentor` — нет (`mentor-stream-codes.ts:44-48`).
- `mentor:create-stream:start` открывает мастер: `streams-create.e2e.test.ts:211-225` остаётся как есть.
- «Мои потоки» у админа без своих потоков — пусто (`mentor-streams.scode.test.ts:173`; Р-18).
- Старые сессии `mentor/*` не падают: текст — «работаю с кнопками», `/cancel` и `/help` как раньше.

**Тесты, закрепляющие состав, правятся механически:**
- `src/bridge/bridge.const.test.ts:116-125` — «пять якорей» → шесть, + `'mentor/bridge'`.
- `src/bridge/transition-bridge.test.ts:136-149` — «пять контроллеров» → шесть, `['school','course','peer-review','stream','learning','mentor']`.
- `src/create-ui-app.test.ts`: `bridgeControllers()` (`:12-20`) получает `mentorController`; «порядок контроллеров» (`:203-224`) без изменений; добавить тест «переданный `mentorController` стоит в сборке и в `uiApp` под именем `mentor`» по образцу `:187-201`.
- `tests/helpers/bridge-world.ts:322-328`, `src/main.ts:117-121` — опция `mentorController`.
- `src/bridge/legacy-exits.test.ts` — не менять.

**Чего мост не воспроизводит** (в `summary.md`, Ф6):
- выбора исхода/снятия и подтверждений из старого сообщения — открывается прогресс студента;
- фильтра «набор+идёт+завершённые» ровно как раньше;
- «Нет доступа» не-ментору на старой кнопке подменю;
- «Неизвестной команды» на битых и неизвестных кодах `mentor:*`;
- старого мастера создания по шагам (только `create-stream:start` → новый мастер);
- подписи «🛠️ Инструменты ментора».

## Судьба тестов (TST-08)

Покрывающие (новое): `frontend/mentoring/logic/src/my-streams/mentor-streams.scode.test.ts`, `frontend/mentoring/logic/src/set-student-outcome/student-outcome.scode.test.ts`, `frontend/mentoring/chat/src/*/*.view.test.ts`, `frontend/streams/logic/src/view-stream-students/stream-students.scode.test.ts`, `frontend/learning/logic/src/shared/study-progress.scode.test.ts`, `runners/u7-bot/tests/e2e/mentoring.e2e.test.ts`; новые — `src/bridge/mentor-bridge-controller.test.ts`, `tests/e2e/mentor-bridge.e2e.test.ts`.

| Тест | Решение | Что защищал → где покрыто / почему не нужно |
|---|---|---|
| `controllers/mentor/stories/submenu.test.ts` (`menuButtons`: ментор, админ, MENTOR-вне-списка, GUEST, SUBSCRIBER) | удалить | видимость кнопки → `mentor-bridge-controller.test.ts` (меню) и e2e «кнопка меню» |
| он же (`start`: подменю с тремя кнопками; «нет доступа» у не-ментора) | удалить | подменю отменено (Р-12), вход прямо в «Мои потоки»; «нет доступа» заменено решением 6 — строка неизвестного кода в юните моста |
| `stories/my-streams.test.ts` (8: набор+идёт, переключатели, `listStreams` с `mentorId`, пусто, сбой API) | удалить | → `mentor-streams.scode.test.ts` (`:87-126` фильтры и порядок, `:137` только свои, `:157` читает открывший, `:173` админ пусто, `:180` отказ чтения, `:332` пусто); коды тумблеров → юнит моста |
| `stories/monitor.test.ts` (30): список, сортировка, значки, метрики, фильтр выбывших | удалить | отменённый вид монитора → `stream-students.scode.test.ts`, `stream-compare.scode.test.ts`, `standing-marks.test.ts`, `student-row-label.test.ts`, `student-sort.test.ts` |
| он же: `detail` (секции карточки, медиана, группы занятий) | удалить | `study-progress.scode.test.ts`, `study-progress.view.test.ts` (Р-5) |
| он же: `mark-abandoned[-confirm]` (`cause=inactivity`, отказ UC) | удалить | отменено Р-7/Р-15 → `student-outcome.scode.test.ts:410-436`, `:472,:528` |
| он же: `complete`, `complete-confirm[-confirm]` | удалить | → `student-outcome.scode.test.ts:226-303,448-528`, `student-outcome.view.test.ts` |
| он же: `history` — заглушка | удалить | отменённое поведение (D-DEBT-5) → `student-history.view.test.ts`, scode истории |
| он же: «ошибка get-user не ломает список» | удалить | → `stream-students.scode.test.ts` (отказ `getUsersByIds`) |
| `src/bridge/mentor-stream-codes.test.ts` | переписать → `mentor-bridge-controller.test.ts` | таблица «код → экран», id не uuid, `prog` с хвостом — строками нового юнита; `students`/`student-detail` → якорь `mentor`; «не мои → `undefined`» → «Мои потоки» (решение 6) |
| `stream-bridge-controller.test.ts:278-310` (`students`/`student-detail` → `mentor:monitor:*`) | переписать | делегат на `mentor:bridge:students|progress:<id>`; шапка файла (`:29`) |
| `stream-bridge-controller.test.ts:138-146` (`STREAM_CODES`) | удалить | констант нет; формат кодов покрыт таблицей `TARGETS` того же файла (`:149+`) |
| `tests/e2e/mentor-management.e2e.test.ts` (11): `:87-120` путь до «👥 Студенты» | удалить | → `mentoring.e2e.test.ts`, `stream-lifecycle.e2e.test.ts` |
| он же `:175-250`: ⛔, ✅, 🔄, detail | удалить | → `mentoring.e2e.test.ts` (итог, снятие, история, сообщения студенту) |
| он же: P4-02, P4-03 (гость: кнопки нет, «нет доступа») | удалить | → юнит и e2e меню моста; «нет доступа» — решение 6 |
| он же: P4-05, P4-06, P4-07 | удалить | → `mentor-streams.scode.test.ts` (`:299-343`, `:180`), `mentor-streams.view.test.ts` |
| он же: P4-52 (`/cancel` без диалога) | удалить | дубль → `main-menu.e2e.test.ts:268` (P1-09) |
| `tests/e2e/mentor-monitor.e2e.test.ts` (5): P4-27, P4-32, P4-31, P4-33, P4-34 | удалить | P4-27/32 → `student-outcome.scode.test.ts:508-528`, `mentoring.e2e.test.ts:234-246`; P4-31 — не нужно (исход — кнопкой по словарю); P4-33 — отменённое поведение; P4-34 → `stream-students.scode.test.ts:624`, `study-progress.scode.test.ts:479` |
| `tests/e2e/admin.e2e.test.ts:229-262`: P5-08, P5-11 | P5-08 переписать на «🛠️ Менторинг» → пусто; P5-11 удалить | P5-11 → `mentoring.e2e.test.ts:234`, `stream-students.scode.test.ts` |
| `tests/e2e/transport.e2e.test.ts:10,71,276,454` | править | убрать `MentorController` из списков контроллеров |
| `tests/e2e/stream-lifecycle.e2e.test.ts:26,54,200-206,225,441` | править | вход «🛠️ Менторинг»; подписи фильтра по Def; `:441` `mentor/monitor` → `mentor/bridge` и текст нового экрана |
| `tests/e2e/mentoring.e2e.test.ts:39,88-100` | править | `TOOLS`/`MY_STREAMS` → одно нажатие «🛠️ Менторинг»; шапка; `:118` синтетику `mentor/my-streams` оставить |
| `tests/e2e/streams-create.e2e.test.ts:9,23,55,91,243,214` | править | вход «🛠️ Менторинг» → «➕ Создать поток»; `:196` оставить |
| `tests/e2e/streams-bridge.e2e.test.ts:300-330` (`students`, `student-detail` → `mentor/monitor`) | переписать | путь `mentor/bridge`; тексты нового списка и прогресса |
| `tests/e2e/streams-bridge.e2e.test.ts:483,498,599`, `stream-lifecycle.e2e.test.ts:440-460` | оставить / переписать ожидания | синтетические старые пути актуальны |
| `tests/mentor/mentor.integration.test.ts` | оставить, переименовать `describe` | решение 12 |
| `create-ui-app.test.ts`, `bridge.const.test.ts`, `transition-bridge.test.ts` | править (состав) | «Сохраняемое поведение» |
| `config.test.ts`, `open-school-bot.preview.test.ts`, `open-school-bot-community-test`, `transition-bridge.community.test.ts` | не трогать | «mentor» — список менторов, имя примера, слово в тексте |

Число тестов — сигнал: ожидаемо −70…80 (удаляемые), +15…25 (мост). Базовая линия — 6840 pass после Ф4б.

## Внешние зависимости

- Домен: чтений и записей нет; мост не использует `dispatchModuleUc` (отличие от `learning`).
- Экраны (`@u7-scl/ui`): `MentorStreamsScreenDef`, `StreamStudentsScreenDef`, `StudyProgressScreenDef` уже экспортированы (`platform/ui/src/index.ts`). Новых зависимостей и `dependsOn` нет.
- `Handoffs.toOpenSchool(telegramId, address)` — как у моста `learning`.

## Правила (ID)

- `dmg-core`: ARC-12, CODE-03, CODE-04 (в коде и тестах без ссылок на бриф, фазу, Р-N, D-N, ID долга), TST-05, TST-06, TST-08, TST-09, ERR-07, DOM-18, D-41 (мост ничего не исполняет).
- Проект: `isSchoolMentor() || isAdmin()` вместо `isMentor()`, класс вместо хелпера, типы в `*.types.ts`, без полей `!`, без `MdText` в новом коде, ARC-14/15 (импорты по `package.json`).

## Документы (оркестратор)

- **В коммите реализации Ф5** (`arch:check`): `conductor/debt/code.md` — C-DEBT-53 и C-DEBT-69 удалить (закрыты), C-DEBT-58 — Место и Причина (перевод кодов ментора — `mentor-bridge-controller.ts`; мост-контроллеры + `mentor`).
- **Ф6:** `conductor/debt/product.md:24` (D-DEBT-5), `conductor/architecture/frontend.md:31-33`, `ui/controller-to-dmg-ui.md:75`, `bot-controller.md:19`, `bot-test.md:60`, `bot-ui-story.md:36,90,149` (образцы на `my-streams.ts` — заменить живым), `roadmap/controllers-transition.md:25`, `runners/u7-bot/README.md`, `docs/`, `release-check.md`.

## Критерии приёмки

1. `grep -rnE "controllers/mentor|MentorController|student-rows|StreamDispatch|stream-dispatch|MentorStreamCodes|mentor-stream-codes|status-mark|withStatusIcon|withStatusLabel|backToSchool|Routes\.mentor|monitorPath|STREAM_CODES|student-dmg\.test-kit" runners platform frontend backend scripts --include=*.ts --include=*.json` — пусто; каталога `controllers/mentor` нет.
2. Строка `mentor:monitor` в коде — только в мосте и тестах мостов: `grep -rln "mentor:monitor" runners platform frontend backend scripts --include=*.ts | grep -vE "bridge/(mentor|stream)-bridge-controller|e2e/(mentor-bridge|streams-bridge|stream-lifecycle)\.e2e"` — пусто.
3. `grep -n "myStreams\|students" runners/u7-bot/src/bridge/bridge.const.ts` — пусто.
4. `grep -rn "Инструменты ментора" runners platform frontend --include=*.ts` — пусто.
5. `bun run check`, `arch:check` (ARC-12: C-DEBT-53/69 удалены, C-DEBT-58 сужен), `dmg:check`, `graph` — зелёные; узлы и рёбра до/после (ожидание — без изменений, 563/938).
6. Каждый код таблицы «Коды → экран» — юнит-строка и (по экрану) e2e-представитель; `dispatch` не вызывается.
7. Сессии `mentor/monitor|my-streams|submenu|view-stream-mentor|activate-stream`: текст, `/start`, `/cancel`, `/help`, старая кнопка — без падений (e2e).
8. «🛠️ Менторинг»: есть у ментора школы и админа, нет у остальных; нажатие открывает «Мои потоки» (путь `mentor/bridge`).
9. Каждый удалённый или переписанный тест — строка таблицы TST-08; падение числа тестов объяснено.
10. `data/` не тронут; `grep -rnE "Р-[0-9]+|Ф[0-9]|D-OS-|C-DEBT-|D-DEBT-" runners/u7-bot/src/bridge/mentor-bridge-controller* runners/u7-bot/tests/e2e/mentor-bridge.e2e.test.ts` — пусто.

## Приёмка брифа (Opus, 2026-12-07)

Черновик принят с правками (выборочная сверка: `bridge.codes.ts`, `bridge.const.ts`, выходы карточки потока, реестр долга — сходится):

1. **Якорь — одно место:** строковые коды `MENTOR_BRIDGE_ANCHOR` только в `bridge.codes.ts` (ими пользуется мост `stream`, а `bridge.const.ts` тянет набор UI); в `bridge.const.ts` — `MENTOR_BRIDGE` и кнопка меню.
2. **C-DEBT-53, C-DEBT-69 закрываются и C-DEBT-58 сужается в коммите реализации Ф5** (иначе `arch:check` красный в коммите); D-DEBT-5 и документы — Ф6 по плану.
3. **Критерий 1 без `.md` и без `mentor:monitor`:** коды удалённых кнопок по правилу workflow живут в мосте и его e2e — отдельный критерий 2 с исключениями; `.md` (README, документы) — Ф6.
4. **ID долга в коде запрещены** (ARC-12): условие видимости кнопки объясняется своими словами («роль ментора в записи без школы — не ментор школы»), без C-DEBT-65 в комментарии; критерий 10.
5. **Решение 6 принято** (неизвестное → «Мои потоки»): у не-ментора пустой список, утечки нет; строкой в «чего мост не воспроизводит».
6. **Расхождения 1–2:** ФР-8 «выходы `students`/`myStreams`» уже выполнен в Ф3/Ф4 — в Ф5 только grep (критерий 3); `mentorController` остаётся опцией сборки — ревью не ищет его удаления.
7. Вопросов к Нурболату нет.

## Red (`dmg-test-designer` Sonnet, ≈178k, 2026-12-07)

Новые: `src/bridge/mentor-bridge-controller.test.ts`, `tests/e2e/mentor-bridge.e2e.test.ts`; правки по «Судьбе тестов». Приёмка оркестратора: `admin.e2e.test.ts` удалён целиком (P5-08 «админ — пусто» — `stream-lifecycle.e2e` P4-69, `mentor-streams.scode.test.ts:173`, кнопка админа — `mentor-bridge.e2e`; P5-11 — `mentoring.e2e`), из e2e моста убран дубль `bridge.const.test.ts` (`BRIDGE_PATHS`). Падали по существу: нет класса, кнопки, пути `mentor/bridge`.

## Реализация (flash, `md-F5-impl`, 76 ходов, $0.12)

Гейт и `check` зелёные с первого круга: 6871 pass (6840 до фазы), граф 563/938 без изменений, grep-критерии 1–4, 10 пусты. Отклонения автора: делегат моста `stream` — `MENTOR_BRIDGE_ANCHOR.to(goal)`; в `stream-lifecycle.e2e` хелпер `pressRow` (новые «Мои потоки» листаются по 8, в мире 12 потоков); ожидание «id не uuid» → «Мои потоки» (решение 6). Оркестратор в том же коммите: C-DEBT-53, C-DEBT-69, D-DEBT-5 закрыты (D-DEBT-5 — раньше Ф6: Место ссылалось на удалённый `monitor.ts`), C-DEBT-58 — Место (+ мост `mentor`).

## `dmg-data-keeper` (flash, $0.09)

Старый путь переживается, миграции и копии нет: сессия `mentor/*` без `input` — текст получает подсказку транспорта, команды — уровень приложения, кнопка — делегат на `mentor:bridge:*`, путь самоисправляется; снимки и ссылки — новых адресов нет (экраны в Ф5 не менялись). Фикстура капсулы со старым `studyProgress{streamId}` — разобрано в Ф2 (не декодируется → «начнём сначала»).

## `dmg-security-auditor` (Opus, ≈129k)

Блокирующих 0. Мост не исполняет и не читает; якорь строит адрес только по схеме трёх экранов; права — UC (`belongsToStream`, `StudentPolicy`, `StreamPolicy.canManage`). `info`: публичный прогресс открывается по старым кодам кому угодно (как и раньше по `student-detail`); «➕ Создать поток» виден не-ментору на пустых «Мои потоки» (создание режет `canCreate` в UC) — хвост.

## Ревью (`dmg-reviewer` Opus, ≈168k)

`error` нет. `warn`: два устаревших JSDoc (`stream-bridge-controller.ts:73`, `bridge.codes.ts:41-45`), дубли TST-08 в юните и e2e моста, в `stream-lifecycle.e2e` и `streams-bridge.e2e`; `info`: два способа собрать якорь, недостижимая ветка разбора, тесты-некрологи. Всё `warn` и часть `info` — одна правка flash (`md-F5-impl --continue`).

## Хвосты Ф5 (для `summary-tails.md`)

- **«➕ Создать поток» на «Мои потоки» без права создания** (аудит, info): скрыть по `canCreate` в `frontend/mentoring` — мелкая правка UI вне границ Ф5.
- **`tests/mentor/mentor.integration.test.ts`** — smoke модуля `stream` на настоящих репозиториях в раннере; по пирамиде — `backend/stream` (ревью, сомнение) → долг тестов.
- **Якоря мостов в двух файлах** (`LEARNING_BRIDGE_ANCHOR` в `bridge.const.ts`, `STREAM_`/`MENTOR_BRIDGE_ANCHOR` в `bridge.codes.ts`) — одно правило размещения (ревью, сомнение); уходит со снятием моста (C-DEBT-58).
- **Мёртвый код до среза:** `U7BotUiStory.formatDate`/`formatTime` (`core/u7-bot-ui-story.ts:85-93`), `truncateByWords` (`shared/string-utility.ts:8`) — только в своих тестах; `UiAppBundle.mentorController`/`learningController` читает только тест.
- **Ф6:** `controllers-transition.md:40` (ссылки на закрытые C-DEBT-53, D-DEBT-5), `frontend.md` §4 (`MentorStreamCodes`, `STREAM_CODES.card`, «монитор»).
- **Кандидат в машинную проверку:** строка `test.each`, повторяющая строку другой таблицы того же файла (тесты мостов `stream`, `learning`, `mentor`).

## Правка ревью и итог (2026-12-07)

- flash (`md-F5-impl --continue`, 52 хода, $0.09): два JSDoc; `MENTOR_BRIDGE_ANCHOR` — только `to(goal)`; разбор кода в одном месте, без недостижимой ветки; дубли TST-08 удалены: юнит моста 94 → 68 (битые id — строка на ветку, валидные цели якоря — в таблице кодов, меню без «автора» и «админа-ментора»), `stream-bridge-controller.test.ts` 61 → 59, e2e моста 38 → 19 (по представителю; меню — пара Алексей/Ольга, старые пути — два), `streams-bridge.e2e` 38 → 37, `stream-lifecycle.e2e` 21 → 13 (неисполнение `activate`/`archive` — в `streams-bridge.e2e`). Повторное ревью не требовалось (`error` не было); код моста сверен оркестратором.
- `check` 6812 pass (6840 до фазы: −28 нетто — удалены тесты старого монитора, подменю, «Моих потоков», `mentor-stream-codes`, e2e `mentor-management`, `mentor-monitor`, `admin`; добавлены юнит и e2e моста), `arch:check`/`dmg:check` чисто, граф 563/938 без изменений.
