# Бриф-спайк Ф1: `main-menu-dmg-ui_20261207` — вопросы запуска перед модулем `home`

Режим — «Спайк» ([phase-modes.md](../../../architecture/phase-modes.md) §2). Черновик: `dmg-tech-lead` (Sonnet), 2026-12-07. Spec — [../spec.md](../spec.md), план — [../plan.md](../plan.md). Сокращение пути: `dmg-ui:` = `node_modules/dmg-ui/packages/`. Все `файл:строка` проверены чтением на ветке `main-menu-dmg-ui` (`93221dc1a`).

## Цель

Снять семь неизвестных, от которых зависят брифы Ф2 (модуль `home`) и Ф4 (переключение входа). Бриф уже снял чтением всё, что снимается чтением. Спайк проверяет запуском только остаток: что собрать, что запустить, какой результат что значит. Код спайка выбрасывается; в бриф Ф2/Ф4 идёт вывод.

Сводка:

| № | Вопрос | Чтением | Запуском проверяет спайк | Правка пакета |
|---|---|---|---|---|
| 1 | Доступность дверей по праву | снято: чтение в `load`, показ в `availability` по `data` и `subject` | состав по ролям, субъект `undefined` (S2) | не нужна |
| 2 | Отказ одной двери | снято: отказ чтения — значение, изоляция в коде `load` | отказ чтения и бросок (S2) | не нужна |
| 3 | `TelegramMenu` вместо `BotCommandMenu` | снято: **не покрывает** снятие области «по умолчанию» | сверка вызовов, TG-03…06 (S4) | пробел пакета, обход в раннере есть |
| 4 | `/start` при живой анкете | снято по цепочке кода; дыра в `UpdateRoutes` известна | сценарий на `BridgeWorld` (S5) | не нужна |
| 5 | `home` ↔ модули | снято: возврат только через `after: 'home'`; `to` и `leads` назад невозможны | граф и `arch:check`, варианты V1/V2 (S1) | не нужна |
| 6 | «❓ Помощь» | снято: такого примитива нет | локальное действие в беседе (S3) | не нужна |
| 7 | Отзывы без записей | снято: по домену такого студента нет | опциональный тест домена (S6) | не нужна |

## Вопросы и проверки

### 1. Доступность двери меню по праву субъекта

**Известно.**
- Прежние условия мостов:
  - «🛠️ Менторинг» — `isSchoolMentor() || isAdmin()`, без чтения (`runners/u7-bot/src/bridge/mentor-bridge-controller.ts:81-84`);
  - «🎓 Моя учёба» — `listOwnStudents` непусто, отказ — бросок, меню скрывает кнопку (`learning-bridge-controller.ts:62-77`);
  - «💬 Отзывы» (`peer-review-bridge-controller.ts:47-51`) в меню уходит (Р-2).
- Субъект экрана — `ReadonlyAr<UserAr>` вызывающего: `RenderContexts.of` берёт `caller.value.subject()` (`dmg-ui:core/src/server/render-contexts.ts:31`). `U7CallerResolver` собирает `PersonCaller<ReadonlyAr<UserAr>>` с ролями школы (`runners/assembly/src/u7-caller-resolver.ts:35-48`; `isSchoolMentor()` — `platform/domain/src/user/user/user.ar.ts:119`). У `GuestCaller` субъекта нет: `subject()` даёт `undefined` (`dmg-core/src/kernel/caller/caller.ts:174`).
- `availability[имя]` — чистая синхронная функция от `{params, data, state, subject, context}` (`dmg-ui:core/src/screen/screen-logic.ts:123-132`, тип `AvailabilityFn` — `screen-code.types.ts`). UC она не читает.
- `ListOwnStudentsUcDef` — query, `visible: true`, `errors: []`, `callers: ['user']` (`platform/domain/src/stream/student/uc/list-own-students.uc.ts:13-34`). Его уже читает экран `studyHub` (`platform/ui/src/learning/my-study/study-hub.screen.ts:118`).
- Готового правила «ментор школы или админ» в домене нет. `StreamPolicy.rules.canCreate` — только `isSchoolMentor` (`platform/domain/src/stream/stream/stream.policy.ts:23-28`, шапка :88-90: админ не создаёт). Узкий тип субъекта берётся по образцу `ModuleSubject` (`platform/domain/src/course/module/module.policy.ts:6-9`); у `mentoring` субъект — `{ uuid }` (`frontend/mentoring/logic/src/mentoring-subject.ts`).

**Ответ «как».**
- Экран `home` объявляет `reads: [ListOwnStudentsUcDef]`. В `load` читает его один раз и кладёт в `data` признаки: есть ли записи, имя из `subject.view().name` (как `ui-app.ts:#welcomeScreen`).
- `availability`:
  - «🎓 Моя учёба» — по `data` (`Availability.hidden()` без записей);
  - «🛠️ Менторинг» — по `subject`: `isSchoolMentor() || isAdmin()` на узком типе `HomeSubject = Pick<ReadonlyAr<UserAr>, 'isSchoolMentor' | 'isAdmin' | 'view'>`;
  - «🏫 Школа», «📖 Курсы» — без записи (доступны всем).
- `subject === undefined` (нет человека) — состав гостя, броска нет. `MentorStreamsScreenCode.load` в этом случае бросает (`mentor-streams.scode.ts:91-92`) — для меню так нельзя.
- C-DEBT-65 соблюдается: роль `MENTOR` записи не читается, только `isSchoolMentor()`.

**Проверка запуском (S2).**
- Что собрать: в копии минимальный `home` (экран, сторис, модуль, код), тест на `RuntimeKit` (`dmg-ui/testing/fixtures`, образец — `frontend/learning/logic/src/learning-world.test-kit.ts`).
- Что запустить: пять составов — гость, студент (запись есть), ментор школы, админ, студент-ментор — плюс `subject = undefined`; сверить порядок действий в `present()` (`screen-unit.ts` `present`, порядок `Object.values(def.actions)`).
- Результат:
  - состав и порядок как в критерии 2 spec — Ф2 пишет код по этому образцу;
  - порядок не совпал с порядком объявления — пробел, эскалация.

**Место правки при пробеле.** Проект (код `home`).

**Открыто (не снимается запуском).** Правило «ментор школы или админ» — код экрана (рекомендовано) или новая `Rule` в домене. См. раздел «Открытые вопросы», В-1.

### 2. Отказ чтения одной двери не роняет меню

**Известно.**
- `dmg-ui` часть `load` не изолирует:
  - `ScreenUnit.load`: `!loaded.ok` — отказ всего экрана (`dmg-ui:core/src/runtime/screen-unit.ts:146`), бросок кода — `defect` (там же, :157);
  - но `read` возвращает `Result`, а не бросает (`runtime/declared-reads.ts:25-40`).
- Бросок порта UC превращается в значение: `ServerCalls.call` ловит и возвращает `SERVER_INTERNAL` плюс `logger.error('сбой вызова UC', { module, uc, correlationId })` (`dmg-ui:core/src/server/server-calls.ts:68-76`). Следовательно, «упавший мост» = `!own.ok`, а запись в лог уже делает сервер.
- Прецедент изоляции в проекте — `SchoolHubScreenCode.mentorNames`: отказ чтения даёт пустой список, экран жив (`frontend/school/logic/src/explore-school/school-hub.scode.ts:49-58`).
- `availability` не читает, поэтому отказ двери «Менторинг» невозможен: это проверка по субъекту.

**Ответ «как».**
- Приём в коде экрана: `const own = await read(ListOwnStudentsUcDef, {}); const hasStudy = own.ok && own.value.length > 0;`. Ветки `return own` нет: `load` меню не возвращает `err`.
- Тесты Ф2: отказ чтения даёт меню без «🎓 Моя учёба», остальные двери на месте.
- Логирования внутри кода экрана нет (кода логгера у `ScreenCode` нет), и не нужно: отказ UC виден в `data/oplog`, бросок — `error` сервера. `warn` из прежнего меню (`core/ui-app.ts:234-248`) эквивалента не требует.

**Проверка запуском (S2).**
- Что запустить, два теста: (а) `read` отдаёт `err(CoreErrors.SERVER_INTERNAL.make())`; (б) через настоящий `ServerCalls`/`ApiAppDispatch` UC бросает.
- Результат:
  - (а) кадр `ready`, три двери, «Моя учёба» скрыта — приём работает;
  - (б) то же плюс запись `error` в `MemoryLogger` — отдельный `warn` не нужен;
  - (б) `defect` — пробел, см. «Место правки».

**Место правки при пробеле.** Если (б) даёт `defect` — `server-calls.ts` пакета (эскалация по `platform-edit.md`); ожидается, что нет.

### 3. `TelegramMenu` против `BotCommandMenu`

**Известно.**
- Раннер сейчас: `deleteMyCommands(default)`, `deleteMyCommands(all_private_chats)`, затем `setMyCommands([start 'Главное меню', study 'Моя учёба', help 'Справка', cancel 'Отменить ввод', link 'Ссылка на этот экран'], all_private_chats)` (`runners/u7-bot/src/infra/bot-command-menu.ts:9-17,34-38`; вызов — `main.ts:165`).
- `TelegramMenu.publish()` делает один `setMyCommands` в область `all_private_chats` (`dmg-ui:tg-bot/src/entries/telegram-menu.ts:38-46`). Состав:
  - команды точек `menu` с описанием `label` входа;
  - затем `reserved`-команды с описанием проекта в порядке `RESERVED_COMMANDS` — `cancel`, `back`, `help`, `link` (`telegram-entries.const.ts`);
  - `/help`, `/cancel`, `/link` — команды беседы (TG-04), в таблицу точек они не идут.
- В порте `BotApi` метода `deleteMyCommands` нет — двенадцать методов (`dmg-ui:tg-bot/src/bot-api/bot-api.types.ts:194`, гайд `telegram.md` §2). Область «по умолчанию» пакет не снимает; своих списков областей не трогает.
- `setMyCommands` для `all_private_chats` заменяет список этой области — снятие «личных чатов» перед ним избыточно. Остаток — область `default` с командами пробных запусков на том же токене: они видны в группах школы.
- Точки `command` и `menu` делят пространство ключей (`telegram-entry-table.ts`), на приёме различий нет.

**Ответ «как».**
- Покрытие — частичное; пробел один: **снятие области `default`**.
- Для публикации списка надо:
  - `via: 'menu'` вместо `'command'` у `start` и `study` в `OPEN_SCHOOL_BOT_ENTRY_POINTS` (`runners/u7-bot/src/ui/open-school-bot.const.ts:24-29`);
  - `entries.start.label` — «Главное меню» вместо «Школа» (`open-school-bot.ui-app.ts:116`); описание команды — это `label` входа, 1–256 знаков (TG-06);
  - `reserved: { cancel: 'Отменить ввод', help: 'Справка', link: 'Ссылка на этот экран' }`.
- Порядок в меню изменится: `cancel` встанет перед `help`. Для пользователя это мелочь, фиксируется в «было → стало».
- **Ловушка Ф4:** `UpdateRoutes.COMMAND_NAMES` фильтрует точки по `via === 'command' && key !== 'start'` (`bridge/update-routes.ts:21-25`). После смены `study` на `menu` команда `/study` уйдёт старому механизму. Фильтр должен принимать `command` и `menu`.

**Проверка запуском (S4).**
- Что собрать: в копии точки входа как выше, `TelegramMenu` на `MemoryBotApi` (`dmg-ui/tg-bot/testing`), рядом `BotCommandMenu` на фейке `CommandMenuApi` (образец — `bot-command-menu.test.ts`).
- Что запустить: `publish()` обоих; сравнить пары (описание, имя команды, область); `dmg-core graph` на графе после смены `via` — TG-03, TG-04, TG-05, TG-06 без нарушений.
- Результат:
  - списки равны с точностью до порядка `cancel`/`help`, `deleteMyCommands(default)` только у `BotCommandMenu` — вывод подтверждён, остаётся урезанный класс раннера;
  - расхождения в описаниях или нарушение TG-* — найти причину и записать.

**Место правки при пробеле.**
- Рекомендуется (Р-9, дёшево): `TelegramMenu` публикует список; `BotCommandMenu` урезается до `clear()` — `deleteMyCommands(default)` перед публикацией (`deleteMyCommands(private)` оставить как страховку на случай отказа `publish`). Правок пакета нет.
- Пробел пакета: `BotApi.deleteMyCommands` и необязательное поле очистки областей в `TelegramMenuSpec`. Запись — в репо `dmg-ui`. Р-9 говорит «в `debt.md`», но по назначению файлов (`llms.txt` пакета) `debt.md` — разрешённые отступления, а идея к пакету — `discussion.md`. Выбор файла — orchestrator (см. «Сомнение» в конце).

### 4. `/start` без параметра — беседе при живой анкете

**Известно.**
- Правило «чей апдейт»: команда идёт `commandOwner` до проверки живого ввода (`update-routes.ts:56-60`). `/start` без параметра сейчас старому (`update-routes.ts:91-93`, `COMMAND_NAMES` исключает `start`; шапка :27-35). `/help` — старому всегда (имени нет в таблице), `/link` и `/cancel` — беседе только на якорях моста (`:80-83`).
- Якорь `hold`: после ветки беседы диспетчер открывает у старого `school:bridge:hold`, если передачи нет, ветку вела беседа, она показала экран (`ChatWrites`) и путь старой сессии не якорь моста (`bridge/bot-dispatcher.ts:84-112`, условие `holds` — :97-101; доп. тест с живым вводом — `bot-dispatcher.test.ts:278-292`).
- `BotTransport.open` вызывает `uiApp.handleCallback(код)` и рендерит ответ (`infra/bot-transport.ts:470-478`). `dispatch` делает `enterDialog(..., 'switch')`: при другом пути создаётся **новый** объект диалога `{ path, seq+1 }` — **без `input`** (`legacy-ui/bot/ui-app.ts:226-234,264`). Ответ `{}` без `screen`: транспорт гасит клавиатуру прошлого экрана анкеты (`bot-transport.ts` `#render`, ветка «Гашение устаревшего экрана»).
- Прежний `reopen` (`core/ui-app.ts:173-189`) делал то же по смыслу: `seq+1`, кнопки анкеты мертвеют, ввод снят.
- Новый человек: `OpenSchoolBot.receive` регистрирует гостя (`TelegramGuests.register`) **до** приёма апдейта (`ui/open-school-bot.ts:201-208`).

**Ответ «как» (чтение).** Якорь `hold` ставится и ввод анкеты снимается, если `/start` без параметра отдан беседе. Нужное правило — в `UpdateRoutes.commandOwner`: `name === 'start'` без параметра → `'openSchool'`; сам якорь правок не требует.

**Проверка запуском (S5).**
- Что собрать: в копии правка `commandOwner` (`/start` без параметра → беседе) и `COMMAND_NAMES` (`command` + `menu`); остальное как есть.
- Что запустить: на `tests/helpers/bridge-world.ts` (`BridgeWorld`) — `saveSession` кладёт в старую сессию живой диалог анкеты: путь `questionnaire/<сторис>` (или `app/invite`), `input: { context }`, клавиатура на экране. Сценарии:
  1. `/start` — беседа показывает экран входа; путь старой сессии стал `school/bridge`, `input` нет, клавиатура анкеты погашена.
  2. Следующий текст идёт беседе, а не старому («Сейчас я работаю с кнопками…» не появляется).
  3. Нажатие на кнопку прежнего экрана анкеты — «Экран устарел».
  4. Новый человек без сессии: `/start` регистрирует гостя, якорь `hold` ставится, ошибок в логе нет.
  5. Повтор апдейта с тем же `update_id` ничего не дублирует.
- Результат: все пять зелёные — вывод в бриф Ф4 (сценарий-тест из ФР-2 пишется по образцу). Любой красный — причина в `bot-dispatcher.ts:97-101` или `chat-writes.ts`, правка проекта; пакет не затронут.

**Место правки при пробеле.** Проект (`bridge/`). Пакет не нужен.

**Побочно найдено (для Ф4).** `/help` при живой анкете сейчас идёт старому, а без анкеты — тоже старому; по Р-5 вне анкеты `/help` должен идти беседе. Для правила «анкета жива» нужен признак по старой сессии; кандидаты — путь `questionnaire/*` и `app/invite`. Спайк не решает, бриф Ф4 выбирает.

### 5. Переход `to` между `home` и экранами модулей

**Известно (чтением правил — вывод спайк проверяет запуском).**
- Дверь `home` → модуль — `to` на `start` сторис из `leads` сторис `home` (UI-03, UI-24). Образец — `myStreams` → `viewStream`, `newStream` (`platform/ui/src/mentoring/my-streams/my-streams.story.ts`). `home` — корневая сторис (в неё никто не ведёт). Связи корневых сторис в счёт UI-37 не идут (`dmg-ui:core/src/graph/ui-sections.ts` `roots`/`inner`, `rules/auxiliary-module.rule.ts`; `docs/reference/rules.md:29,167`).
- Возврат `to` назад невозможен без `leads` в `home` (UI-03 для чужого модуля, UI-35). `leads` в `home` из сторис модулей сделают `home` не корневой. Тогда:
  - сторис, в которые ведёт `home`, окажутся вложенными;
  - модули `school`, `courses`, `mentoring` станут вспомогательными с единственным источником `home`: нарушение UI-37 — ровно ситуация DISC-UI-28 (`dmg-ui/discussion.md:202-206`);
  - `StoryTree.roots()` (общая справка) опустеет.
- Выход на меню — **`after: 'home'` у исхода `mainMenu`** (D-UI-96, `dmg-ui/docs/decisions.md` §«D-UI-96»). `home` = вход «в начало» = `app.entries['start']`, путь сброшен (`dmg-ui:chat-ui/src/conversation/conversation-screens.ts:253-263`; `CONVERSATION_HOME = 'start'` — `conversation.const.ts:86`). Ребер `leads` и `redirects` это не даёт, UI-36 не затрагивает (цель — не адрес).
- Приёмник выхода (`LegacyExits.accept`, `bridge/legacy-exits.ts:14-23`) спрашивается первым. Выход не в `LEGACY_EXIT_CODES` — `false`, беседа исполняет `after`.
- Сейчас у исходов `mainMenu` нет `after`, умолчание — `back`: без правки сторис выход вернёт в предыдущий экран, а не в меню. Правка — 12 сторис (`grep` `mainMenu:` в `platform/ui/src/**/*.story.ts`: `exploreSchool`, `browseStreams`, `viewStream`, `enrollInStream`, `reviewAlumni`, `browseCourses`, `wishModule`, `answerInvite`, `writeReviews`, `myStudy`, `viewStudentProgress`, `myStreams`). UI-25 требует одной цели у выхода общего экрана во всех сторис — `after: 'home'` везде.
- Выход `study` (`StreamEnrolledScreenDef.exits.study`, `enroll-in-stream.story.ts:34-39`) — `after: StudyHubScreenDef.at({})`: старт `myStudy`, чужой модуль, UI-36 допускает цель — `start` сторис модуля.
- Тест `bridge.const.test.ts:36-60` закрепляет «каждый выход исхода — ровно в одном из двух списков». После правки выходы `mainMenu`/`study` уйдут из `LEGACY_EXIT_CODES` и должны оказаться в `CONVERSATION_EXITS` (по образцу `reviewInput.sent/updated`, `bridge.const.ts:208-212`).
- Текст выхода (`label` + `description`) беседа показывает человеку заметкой перед видом (`conversation-replies.ts:160-172`, `exited(…, lead)`): сейчас это «В главное меню / Человек вернулся в главное меню.» — перед меню.

**Проверка запуском (S1).**
- Что собрать: в копии `home` (экран с четырьмя дверями + «Помощь», сторис, модуль, в `OpenSchoolUiSetDef` и `OpenSchoolBotUiAppDef`), `entries.start` → `HomeMenuScreenDef.at({})`. Два варианта:
  - **V1:** `home` корневая, `leads` на четыре сторис, `after: 'home'` у `mainMenu`;
  - **V2:** то же, но возврат — `to` и `leads` из сторис модулей в `home`.
- Что запустить: `bun run arch:check`, `bun run graph`, `bun test runners/u7-bot/src/bridge/bridge.const.test.ts`.
- Результат:
  - V1 — `arch:check` без UI-03/24/25/36/37; числа графа записать; `StoryTree.roots()` содержит `home` (граф: `props.roots` узла приложения). Тест `bridge.const.test.ts` красный там, где ожидается (перенос в `CONVERSATION_EXITS`);
  - V2 — ожидаются UI-37 на `school`, `courses`, `mentoring` и пустые/изменённые корни. Дословные строки нарушений — в вывод.
- Что запустить для поведения: на `BridgeWorld` убрать записи `mainMenu` из `LEGACY_EXIT_CODES`, добавить в `CONVERSATION_EXITS`, правку `after: 'home'` в сторис хаба школы; нажать «↩️ Главное меню» — ожидается экран `home` и заметка выхода перед ним.

**Место правки при пробеле.** Проект. Пробел пакета возможен только в UI-37 или `after: 'home'` (маловероятно) — эскалация. Запасной путь из плана («выход `mainMenu`, разрешаемый в сборке раннера») здесь не нужен: он тащит выход через мост, который уходит с анкетой (C-DEBT-58); держать на случай, если V1 красный.

### 6. «❓ Помощь» — действие, отвечающее общей справкой

**Известно.**
- В `dmg-ui` примитива «кнопка отвечает справкой отдельным сообщением» нет:
  - `/help` — сигнал беседы: при живом экране — справка этого экрана (`ScreenHelp.of(view)`, пункты и двери с `hint`), общая (`general()`) — только когда экрана нет (`dmg-ui:chat-ui/src/conversation/conversation.ts:349-351,368-374`, `core/src/runtime/screen-help.ts:64-78`). Значит `/help` на экране меню — справка меню по его действиям и подсказкам целей; «вне экрана со справкой» не наступит, пока меню живо.
  - Видов `ViewOption` — `action`, `local`, `row`, `disabled`, `back`, `retry`, `home`; `help` среди них нет (`chat-ui/src/view/view.types.ts:27-66`).
  - У действия экрана исходы — `moved`, `stayed`, `exited`, … — без «ответить текстом» (`outcome.types.ts:33-45`); `reply` есть только у действий уведомления.
- Что есть: `to` на экран справки (`HomeHelp`), локальное действие (`locals`) со `state`, которое меняет только состояние и перерисовывает сообщение (`story-screen-notification.md:54,133`; порядок вариантов: действия, затем локальные — `screen-composer.ts` `options`, значит «❓ Помощь» последней). Вид читает `state` и `data` (`ScreenViewOf` — `outcome.types.ts:104-110`).

**Ответ «как».** Варианты по рекомендации:
- **Л (рекомендуется):** локальное действие `help` на экране меню; в `state` — `{ help: boolean }`, переключатель; представление дописывает блок справки в то же сообщение. Блок собирается из видимых дверей: подпись и `hint` действий Def — копий прав нет. Плюсы: один экран, меню не засоряет путь «Назад». Минус: справка правит меню на месте, а не приходит новым сообщением.
- **Э:** действие `help` с `to` на экран `homeHelp` той же сторис. Плюс: «Назад» вернёт в меню, `/help` на нём — справка этого экрана. Минус: экран и представление ради текста.
- **Н:** кнопку убрать, вся справка — `/help`. Нарушает Р-3 (решил Нурболат: кнопка остаётся) — не рассматривать без него.
- Тактику выбирает Opus при приёмке Ф2 по выводу S3; Нурболату не уходит: поведение пользователя то же («кнопка отвечает справкой»), различие — доставка.

**Проверка запуском (S3).**
- Что собрать: в копии на `home` локальное действие `help` и `state`, представление `home` с блоком справки.
- Что запустить: показ через `Conversations` на `MemoryBotApi` — нажатие «❓ Помощь» → сообщение правится на месте; повторное нажатие скрывает блок (или остаётся — решить); `/help` на меню — справка экрана. Снимок текста для гостя и ментора.
- Результат:
  - локальное действие работает, помечено в графе узлом `local`, UI-13/14/19/21 зелёные — вариант Л принят;
  - не проходит — вариант Э, спайк описывает причину.

**Место правки при пробеле.** Проект. Пакет — только если Нурболат захочет «ответ новым сообщением без смены экрана»: вид `ViewOption` `help` и запись таблицы ссылок (идея в `discussion.md` `dmg-ui`); в этом треке не нужна.

### 7. Студент с живой кампанией, но без записей `listOwnStudents`

**Известно.**
- Кампанию открывает только событие `student.completed` / `student.abandoned` (`platform/domain/src/peer-review/review-campaign/er/create-student-campaign.er.ts`): субъект — студент, у которого событие есть, значит запись студента есть.
- `getMyCampaigns` отдаёт кампании, где человек — субъект (`findActiveBySubject`) или ментор потока (`findActiveByMentor`), роль — `subject` или `mentor` (`backend/peer-review/src/review-campaign/uc/get-my-campaigns.uc.ts:34-48`, `campaign-fields.ts:30-35`). Остальные участники — адресаты отзывов, не авторы окна.
- `listOwnStudents` отдаёт **все** записи вызывающего, включая ушедшие и снятые (`list-own-students.uc.ts:11-17`; `students.findByUser`). Удаления записи студента UC в `backend/stream` нет.

**Ответ «как».**
- Студент с живой кампанией и без записей — невозможно по домену (кроме ручного удаления данных скриптом; проверка — `dmg-data-keeper` в Ф4). «🎓 Моя учёба» у него есть, дверь «✍️ Написать отзывы» (Ф3) на её хабе доступна.
- Остаётся случай ментора: ментор потока с живой кампанией, но вне списка школы (`isSchoolMentor() === false`, роль админа нет). Он теряет вход «Менторинг» → «Мои потоки» → «✍️ Написать отзывы». См. «Открытые вопросы», В-2.

**Проверка запуском (S6, необязательная, ≤15 минут).** Тест домена на фикстурном мире: поток с ментором и студентом → `student.completed` → кампания → для субъекта `getMyCampaigns` непусто и `listOwnStudents` непусто; то же для `abandoned` (снят и ушёл). Красный результат — добавить проверку в бриф Ф3.

**Место правки при пробеле.** Проект (Ф3). Пакет не нужен.

## Границы спайка

**Копия.**
- В `<scratchpad>/spike-f1/repo`: `git archive HEAD | tar -x -C <копия>` плюс `cp -a node_modules <копия>/node_modules` (225 МБ; относительные ссылки `@u7-scl/*` остаются верными).
- `git archive` кладёт только отслеживаемое: живых данных `data/users`, `data/bot` и др. в копию не попадает. `data/courses/*` в копии — контент из git.
- Тесты работают на `DB_DIR` в временном каталоге или `./data/fixtures`; `BridgeWorld` создаёт свой.

**Что собирать в копии.**
- Минимальный `home`: `gen ui-module home runners/u7-bot --write` **в копии** (dry-run сначала).
- Экран, сторис, модуль, код, представление, правки `OpenSchoolUiSetDef` и `OpenSchoolBotUiAppDef`, `entries`.
- Правки `UpdateRoutes`, `OPEN_SCHOOL_BOT_ENTRY_POINTS`, `bridge.const.ts`.
- Тесты S1–S6.

**Что не трогать.**
- Основное дерево `/home/nur/dev/kalki/u7-school-main-menu` — только чтение; не коммитить.
- `data/` живых данных: не читать, не писать; не запускать `main.ts`, `start:prod`, `seed`, `backup`, `call-uc.ts`.
- `node_modules/dmg-ui`, `node_modules/dmg-core` — не править; пробел пакета — в вывод, не в код.
- Сеть: `bun install` не нужен; сбой установки — не обходить, вернуть эскалацию.
- `conductor/**`, `plan.md`, документы.

**Выход спайка.**
- Один файл вывода в scratchpad и текст ответа: по каждому вопросу «да/нет/частично» и числа.
- Дословные строки `arch:check` (V1/V2), числа `graph` (узлы, рёбра), списки команд S4, журнал сценариев S5.
- Перечень правок проекта по именам и местам (без патча); код спайка выбрасывается.
- Что оказалось не так, как в брифе, — отдельным списком «Расхождения».

**Порядок и бюджет.** S0 — базовая проверка копии (`bun run arch:check`, `bun test runners/u7-bot/src/bridge`). Затем S1 → S2 → S3 (на каркасе S1), S4 и S5 независимы, S6 последний. Остановка и эскалация: нужна правка пакета; V1 красный по причине вне перечисленных правил; тест требует данных `data/`.

## ID правил

- Граф UI: UI-03, UI-04, UI-05, UI-07, UI-11, UI-12, UI-13, UI-14, UI-19, UI-21, UI-24, UI-25, UI-35, UI-36, UI-37.
- Telegram: TG-03, TG-04, TG-05, TG-06; чат — CH-01.
- Решения `dmg-ui`: D-UI-29 (показ — не защита), D-UI-90 (приёмник выхода), D-UI-94, D-UI-98 (доступность), D-UI-96 (`after`, меню — корневая сторис), D-UI-105, D-UI-107 (справка).
- Дискуссия: DISC-UI-28.
- Проект: D-OS-7, D-OS-8; C-DEBT-58 (мост), C-DEBT-65 (роль `MENTOR`), T-DEBT-16 (регистрация гостя); ERR-01, ERR-07 (в лог без данных), TST-05 (линтер не глушить).
- Спайк тестов в дерево не кладёт, но формулировки сценариев S2/S5 пойдут в red Ф2/Ф4: TST-08 (пересмотр целиком) и TST-09 (схема `params`, состав приложения) — для брифов Ф2/Ф4.

## Риски

- **Контрактная связка Ф2 и мост.** Смена `entries.start` на меню меняет поведение моста до Ф4. `SchoolBridgeController` вызывает `handoffs.toOpenSchool(peer)` без адреса (`bridge/school-bridge-controller.ts:42`) → `OpenSchoolBot.enter` → вход `start` (`ui/open-school-bot.ts:218-228`). Пока `/start` и меню старые, кнопка «🏫 Школа» старого меню откроет **меню `home`**, а не хаб школы. Решение — Ф2: передать адрес `SchoolHubScreenDef.at({})` (правка `SchoolBridgeController` и `school-bridge-controller.test.ts`) или перенести смену `entries.start` в Ф4. Рекомендуется первое: критерий Ф2 «вход `start` графа — меню» сохраняется.
- **Выходы `mainMenu` без `after`.** Если `LEGACY_EXIT_CODES` очистить раньше, чем в сторис появится `after: 'home'`, выход станет `back`. Порядок в Ф4: сторис (`after`) → таблицы моста → тест `bridge.const.test.ts`, одним коммитом.
- **`COMMAND_NAMES` и `via: 'menu'`** (вопрос 3): `/study` уйдёт старому. Закрепить тестом в `update-routes.test.ts`.
- **Заметка выхода.** «Человек вернулся в главное меню.» (описание выхода для программиста) появится у человека над меню. Правка текстов `exits.mainMenu` у ~10 экранов — механика Ф4.
- **Данные.** Сессии `data/bot` с путями `app/menu`, `app/invite` и якорями мостов, снимки `data/conversations/` и ссылки `data/links/` — по плану Ф4; спайк их не читает.
- **Спайк упирается в данные.** Если S5 требует живых данных — стоп и эскалация, не обход.

## Открытые вопросы

**В-1. Правило двери «🛠️ Менторинг» — код экрана или правило домена.** Кто решает: Opus при приёмке; Нурболату — только если выберется домен (`D-NN`).
- Вариант А (рекомендуется): `subject.isSchoolMentor() || subject.isAdmin()` в коде экрана на узком типе `HomeSubject`. Дёшево, повторяет прежний `MentorBridgeController`. Цена: копия правила в UI (против D-UI-98); долг записывается.
- Вариант Б: `Rule.anyOf(canCreate, isAdmin)` в `stream.policy.ts`, дверь — `Availability.policy`, `access` у сторис `myStreams`. Цена: правка домена вне границ Ф2.
- Для кого важно: программист (одна правда о правах), платформа (прецедент `Availability.policy`).

**В-2. Ментор потока вне списка школы: потеря входа к отзывам.** Влияет на пользователя: ментор, снятый из `SCHOOL_MENTOR_IDS`, но с живой кампанией по старому потоку, не найдёт «✍️ Написать отзывы» (и «Мои потоки»). Вариант А (рекомендуется): принять, записать в «Чего мост не воспроизводит» итога трека (редкий случай, их потоки — архив). Вариант Б: дверь «Менторинг» ещё и при непустом `getMyCampaigns` с ролью `mentor` — читать UC в `load` меню, двери по данным. Цена Б: ещё одно чтение на каждом показе меню и правило, которого Р-10 не знает. Решает Нурболат только по Б.

## Выход в Ф2/Ф4

В бриф **Ф2** идёт:
- каркас `home`: `HomeMenuScreenDef` (имя уточнить по `naming.md` пакета), корневая сторис `home` с `leads` на `exploreSchool`, `browseCourses`, `myStudy`, `myStreams`; двери `to` на их `start`; порядок объявления = порядок меню; «Помощь» — локальное действие или экран (по S3);
- `HomeSubject`, `reads: [ListOwnStudentsUcDef]`, изоляция чтения (приём из вопроса 2), состав по ролям (вопрос 1), примеры и снимки для пяти составов + отказ чтения;
- тактика `entries.start` (адрес в `SchoolBridgeController` или перенос в Ф4 — см. «Риски»), `entries.start.label` = «Главное меню»;
- тесты Ф2 («что защищал → где покрыто»): закрепляющие `entries.start`/точки — `bot-command-menu.test.ts`, `open-school-bot*.test.ts`, `update-routes.test.ts`, `bridge.const.test.ts`.

В бриф **Ф4** идёт:
- `UpdateRoutes`: `/start` без параметра → беседе (S5), `COMMAND_NAMES` по `command` и `menu`, признак «анкета жива» для `/help`, `/cancel`, `/link`;
- `after: 'home'` у исходов `mainMenu` двенадцати сторис, `after` у `study`; перенос выходов из `LEGACY_EXIT_CODES` в `CONVERSATION_EXITS`; правка тестов `bridge.const.test.ts`;
- тексты выходов `mainMenu` (заметка перед меню);
- меню команд: `TelegramMenu` + урезанный `BotCommandMenu` (очистка области `default`), `reserved` для `cancel`, `help`, `link`; запись пробела пакета (`discussion.md` или `debt.md`);
- регистрация гостя: `TelegramGuests.register` вызывается только для апдейтов беседы (`open-school-bot.ts:201-208`) — апдейт, который ведёт старый механизм (например, `/help` нового человека), гостя не регистрирует; бриф Ф4 сверяет покрытие до удаления `ensure-registered.ts` (T-DEBT-16);
- `dmg-data-keeper`: сессии `data/bot`, снимки `data/conversations/`, ссылки `data/links/` (при пустой цели — «Ссылка не найдена» ведёт во вход `start`, то есть на меню).

## Критерии приёмки спайка

1. На каждый из семи вопросов — ответ «да/нет/частично» со ссылкой на запуск или строку чтения; пробел пакета назван с местом правки.
2. V1 и V2 прогнаны, дословные строки `arch:check` и числа `graph` приложены; выбран один путь возврата в меню.
3. Список команд `TelegramMenu` сверен с `BotCommandMenu`; пробел снятия области `default` подтверждён или опровергнут.
4. Сценарии S5 (пять пунктов) прошли или названа причина.
5. Решение по «Помощи» (Л или Э) принято по запуску.
6. Основное дерево и `data/` не тронуты (`git status` чист), копия не коммитилась.

---

Сомнение: `dmg-ui:chat-ui/src/conversation/conversation-replies.ts:160-172` → текст выхода для человека (заметка перед видом) берётся из `label` и `description` выхода, а по гайду `description` пишется «для программиста», `hint` у выходов нет (`story-screen-notification.md:39`) → альтернатива: человеческое поле у выхода (`hint` или `lead`), использовать его в `exited` → выгода: меню открывается без служебной фразы «Человек вернулся в главное меню.» и тексты выходов перестают быть двусмысленными; цена: аддитивная правка Def выхода и беседы в `dmg-ui`.
Сомнение: spec Р-9 («пробел — в `debt.md` пакета») → `debt.md` пакета — разрешённые отступления от правил, а отсутствие `deleteMyCommands`/очистки областей в `TelegramMenu` — идея к пакету → запись в `discussion.md` `dmg-ui` → выгода: файл по назначению, не путает учёт долга; цена: правка формулировки Р-9, решение orchestrator.
Навигация: «как выход модуля ведёт в меню приложения» (`after: 'home'`) → оглавление гайдов не ведёт; нашёл поиском по `node_modules/dmg-ui/docs/decisions.md` (D-UI-96) и чтением `chat-ui/src/conversation/conversation-screens.ts`.
Навигация: «изоляция отказа чтения в экране и что логируется» → не нашёл в документах; ответ — в коде `core/src/runtime/screen-unit.ts`, `declared-reads.ts`, `server/server-calls.ts`.


## Приёмка брифа (оркестратор, Opus, 2026-12-07)

Бриф принят. Решения по открытым вопросам и сомнениям:

- **В-1 (правило двери «🛠️ Менторинг»)** — вариант А, тактика: `isSchoolMentor() || isAdmin()` в коде экрана на узком `HomeSubject`, как прежний мост; копия правила в UI — запись долга в Ф2 (переиграть на `Availability.policy` — дёшево).
- **В-2 (ментор вне списка школы с живой кампанией)** — ответ Нурболата `q_ct6mi61mzi`: «✍️ Написать отзывы» — в «Менторинг» (хаб «Мои потоки»), доступна только ментору, видна при живых кампаниях с ролью ментора; кто ментор — решает школа (список менторов школы). Ментор вне списка входа не получает — это решение школы, не потеря; строка в «чего не воспроизводим» итога. Вход Ф3.
- **Сомнение «пробел `TelegramMenu` — `debt.md` или `discussion.md`»** — `discussion.md` `dmg-ui`: это идея к пакету, а не отступление от правила. Формулировка Р-9 уточняется в Ф7.
- **Сомнение «текст выхода для человека»** — вход Ф4: сначала правка текстов `exits.mainMenu` проекта; поле выхода для человека в пакете — идея в `discussion.md` `dmg-ui` (хвост приёмки).
- **Навигация (`after: 'home'`, изоляция отказа чтения)** — хвосты приёмки трека: подпись в оглавлении гайдов `dmg-ui`.
- **Риск «`entries.start` в Ф2 меняет мост»** — принят рекомендованный путь: `SchoolBridgeController` передаёт адрес хаба школы (Ф2).


Спайк выполнил `dmg-tech-lead` (Sonnet `high`) на копии в scratchpad; код спайка выброшен, ниже — вывод как есть.

## Прототип (спайк Ф1, 2026-12-07)

Копия: `/tmp/claude-1000/s/037012200804/scratchpad/spike-f1/repo` (`git archive HEAD` + `cp -a node_modules`; относительные символьные ссылки `@u7-scl/*` резолвятся; для двух новых пакетов `fe-home`, `fe-home-chat` ссылки в `node_modules/@u7-scl` созданы руками вместо `bun install`). `seed:fixtures` — один раз, в `data/fixtures` копии (нужен только `DataDirAudit`; тестам `BridgeWorld`/`UiChatWorld` не нужен). Основное дерево не менялось, `bun install` не запускался, пакеты `dmg-*` не правились, копия не коммитилась. Пробелов пакета не найдено — эскалации нет.

### Сводка

| № | Вопрос | Ответ | Основание |
|---|---|---|---|
| 1 | Доступность двери по праву | **да** | S2: пять составов и `subject = undefined`, порядок = порядок объявления; то же на боевой сборке (`UiChatWorld`) |
| 2 | Отказ одной двери | **да** | S2 (а) значение `err`, (б) бросок UC: кадр `ready`, дверь скрыта, `error` в логе |
| 3 | `TelegramMenu` вместо `BotCommandMenu` | **частично** | S4: список равен с точностью до порядка `cancel`/`help`; снятие области `default` пакет не покрывает |
| 4 | `/start` при живой анкете | **да** (после правки `UpdateRoutes`) | S5: все пять сценариев зелёные; без правки красный, тест различает |
| 5 | `home` ↔ модули | **да, путь V1** (`after: 'home'`) | S1: V1 — 0 нарушений; V2 — UI-37 на `school`, корни меняются |
| 6 | «❓ Помощь» | **да, вариант Л** | S3: локальное действие, правка на месте, UI-13/14/19/21 зелёные |
| 7 | Отзывы без записей | **да** (невозможно по домену) | S6: `completed` и `abandoned` — у субъекта и кампания, и запись |

### S0. Базовая линия копии

```
$ bun run arch:check
arch:check open-school: нарушений — 0
arch:check: нарушений нет
arch:check project: нарушений — 0
$ bun test runners/u7-bot/src/bridge     → 355 pass, 0 fail (17 файлов)
$ bun run graph                          → узлов — 563, рёбер — 938, внешних ссылок — 0
```

### S1. Путь возврата в меню (вопрос 5)

Каркас: `gen ui-module home runners/u7-bot --write` в копии (dry-run сначала), затем руками: экран `HomeMenuScreenDef` (имя `homeMenu`) с четырьмя дверями `to` и локальным `help`, сторис с `leads` на `exploreSchool`, `browseCourses`, `myStudy`, `myStreams`, модуль, код, представление, `OpenSchoolUiSetDef`, `OpenSchoolBotUiAppDef` (`entries.start` → `HomeMenuScreenDef`), сборки `OpenSchoolBotCodes`/`OpenSchoolBotViews`.

**V1** — `home` корневая, `leads` на четыре сторис, `after: 'home'` у исходов `mainMenu` двенадцати сторис, `after: StudyHubScreenDef.at({})` у исхода `study`:

```
$ bun run arch:check
arch:check open-school: нарушений — 0
arch:check: нарушений нет
arch:check project: нарушений — 0
$ bun run graph   → Записан: .dmg/graph.json (узлов — 570, рёбер — 950, внешних ссылок — 0)
```
- Прирост к базе: +7 узлов (модуль, сторис, экран, 4 действия), +12 рёбер: `leads` 4, `leadsTo` 4, `includes` 2, `reads` 1 и `redirects` 1 (от адреса `after` у `study`; без него рёбер 949).
- `props.roots` приложения: `home` вошла (`openSchoolUi/home/<сторис>`); `exploreSchool`, `browseCourses`, `myStudy` корнями быть перестали (в них ведёт `home`); остались `answerInvite`, `manageStream`, `decideGroupJoin`, `reviewOutsiders`, `reviewAlumni`, `writeReviews`. Модуль `home` — `section: true`; `mentoring` `section: false` уже в базе (так и было).

**V2** — минимум: `HomeStoryDef` в `leads` четырёх сторис-целей и `to: HomeMenuScreenDef` в действии `mainMenu` их четырёх стартовых экранов:

```
arch:check open-school: нарушений — 1
UI-37: модуль openSchoolUi/school: вспомогательный, в него ведёт только openSchoolUi/home — сторис у единственного пользователя
arch:check: нарушений — 1
$ bun run graph   → узлов — 570, рёбер — 957, внешних ссылок — 0
```
`props.roots` без `home` (остались шесть: `answerInvite`, `manageStream`, `decideGroupJoin`, `reviewOutsiders`, `reviewAlumni`, `writeReviews`); три модуля перестали быть разделами (`home: false`, `learning: false`, `school: false`); общая справка (`ScreenHelp.general()`) лишилась меню. **Выбран V1.** V2 и в минимальном виде ломает UI-37 и корни; для `to` назад нужно править экраны всех модулей.

**Поведение выхода (V1).**
- `UiChatWorld`: `/start` → «🏫 Школа» → «↩️ Главное меню» — то же сообщение правится на месте: `«В главное меню\n\nЧеловек вернулся в главное меню.\n\n🏫 Привет, Гость!\n\nВыбери раздел:»`, кнопки «🏫 Школа», «📖 Курсы», «❓ Помощь». Из каталога потоков: заметка «…из каталога потоков.», путь сброшен.
- `BridgeWorld` (боевая сборка моста): тот же сценарий — тот же текст; мост выход не принял, беседа исполнила `after`; в логе пусто.
- `bridge.const.test.ts`: с одним `after: 'home'` — **4 pass** (зелёный). После удаления выходов `mainMenu` и `study` из `LEGACY_EXIT_CODES` — **2 fail** («вместе покрывают ровно экраны выходов…», «объединение имён выходов…»); после переноса тринадцати экранов в `CONVERSATION_EXITS` — **4 pass**. Остаётся только `CourseWishScreenDef.questionnaire` в `LEGACY_EXIT_CODES`. `toMainMenu` и `toStudy` становятся неиспользуемыми — удалить.

### S2. Доступность и изоляция (вопросы 1 и 2)

Тесты: `frontend/home/logic/src/open-menu/home-menu.spike.test.ts` на `RuntimeKit` (набор — `OpenSchoolUiSetDef`, чужие модули — реестры-заглушки по образцу `LearningTestSet`), 7 тестов зелёные; `runners/u7-bot/src/ui/home-spike.test.ts` на `UiChatWorld` (боевые `UiServer`, `ServerCalls`, `ApiAppDispatch`).

| Состав | Действия в `view().actions` | Локальные |
|---|---|---|
| гость | `school`, `courses` | `help` |
| студент (запись есть) | `school`, `courses`, `study` | `help` |
| ментор школы | `school`, `courses`, `mentoring` | `help` |
| админ | `school`, `courses`, `mentoring` | `help` |
| студент и ментор | `school`, `courses`, `study`, `mentoring` | `help` |
| `subject === undefined` | `school`, `courses`; `status: ready`, `data.name === ''`, `faults` пуст | `help` |

Порядок = порядок объявления в Def (`present()` идёт по `Object.values(def.actions)`).
- Боевая сборка (мир `core-education`): гость 1001 — «Школа, Курсы, Помощь»; Андрей 1003 (запись есть) — «Школа, Курсы, Моя учёба, Помощь»; ментор 1004 и админ 1005 — «Школа, Курсы, Менторинг, Помощь».
- (а) `read` отдаёт `err(SERVER_INTERNAL)`: `ready`, `['school','courses','mentoring']`, «Моя учёба» скрыта, `faults` пуст.
- (б) `dispatchByName` бросает на `listOwnStudents` (патч `app.apiApp` в тесте): Андрей видит «Школа, Курсы, Помощь»; запись лога: `{"level":"error","source":"ui:openSchoolUi","message":"сбой вызова UC","meta":{"module":"stream","uc":"listOwnStudents","correlationId":"r-2","error":"вызов UC: бросок Error"}}`. `defect` нет — пробела `server-calls.ts` нет, отдельный `warn` не нужен. Базовая линия: Марина 1007 без патча видит «Моя учёба».
- Тип `HomeSubject = Pick<ReadonlyAr<UserAr>, 'isSchoolMentor' | 'isAdmin' | 'view'>` компилируется (`tsc --noEmit` в `frontend/home/logic` без ошибок).

### S3. «❓ Помощь» — решение: вариант Л (локальное действие)

`state: { help: boolean }`, локальное `help` переключает; представление дописывает блок «Что здесь есть:» по `view.actions` (подпись из Def, `hint` из вида). Узел `local` в графе есть (`props.locals`), `arch:check` — 0 нарушений (UI-13/14/19/21 зелёные).

Журнал (`UiChatWorld`): нажатие — `editMessageText` того же сообщения (`message_id` тот же, строк в чате по-прежнему 1); повторное нажатие блок скрывает (переключатель).
- Гость, меню: `🏫 Привет, Гость!\n\nВыбери раздел:`; после нажатия: `…\n\nЧто здесь есть:\n🏫 Школа — Кто мы, где учим и что говорят выпускники\n📖 Курсы — Чему учат на курсах`.
- Ментор (Алексей): те же две строки плюс `🛠️ Менторинг — Потоки, которые ты ведёшь`.
- `/help` на меню — справка экрана новым сообщением: `Справка: Главное меню\nВыбери раздел\n\nЧто можно сделать:\n• ❓ Помощь — Что делает каждая кнопка меню\n\nКуда можно пойти:\n• 🏫 Школа — …\n• 📖 Курсы — …` (у ментора + `• 🛠️ Менторинг`). Общая справка на живом меню не наступает, как и сказано в брифе. «❓ Помощь» попадает в справку экрана как пункт — дублирует себя; учесть в Ф2 (текст `hint`).

### S4. Меню команд (вопрос 3)

Точки: `start` и `study` — `via: 'menu'` (`entry: 'study'` с `via: 'command'` заменён, `link`-точки остались); `entries.start.label` = «Главное меню»; `TelegramMenu` с `reserved: { cancel: 'Отменить ввод', help: 'Справка', link: 'Ссылка на этот экран' }`. `arch:check` — 0 нарушений (поставщик `TelegramGraphProvider` в графе: TG-03…TG-06 без нарушений).

`BotCommandMenu.publish()` (старое):
```
delete {scope:{type:default}}
delete {scope:{type:all_private_chats}}
set [start:Главное меню, study:Моя учёба, help:Справка, cancel:Отменить ввод, link:Ссылка на этот экран] {scope:{type:all_private_chats}}
```
`TelegramMenu.publish()` (новое), `MemoryBotApi.journal`:
```
setMyCommands {commands:[start:Главное меню, study:Моя учёба, cancel:Отменить ввод, help:Справка, link:Ссылка на этот экран], scope:{type:all_private_chats}}
```
Вывод: пары (имя, описание) равны; порядок `help,cancel` → `cancel,help`; область одна, `all_private_chats`; вызовов `delete*` у `TelegramMenu` ноль, метода `deleteMyCommands` нет в `BotApi` (`grep -c deleteMyCommands` в `bot-api.types.ts` и `memory-bot-api.ts` — 0). Пробел «снять область `default`» **подтверждён**; обход — урезанный `BotCommandMenu.clear()` (Р-9). `setMyCommands` для `all_private_chats` заменяет список области, поэтому прежний `deleteMyCommands(private)` избыточен (страховка по желанию).

**Ловушка Ф4 подтверждена запуском** (`UpdateRoutes.owner`, `routes-spike.test.ts`): при `via: 'menu'` без правки фильтра `COMMAND_NAMES` — `/study` → `legacy` (раньше `openSchool`), `/start` → `legacy`; с правкой — оба `openSchool`; `/start courses` — `openSchool` в обоих случаях; `/help`, `/link`, `/cancel` без живого диалога — `legacy` в обоих.

### S5. `/start` при живой анкете (вопрос 4) — все пять сценариев зелёные

Правка: `UpdateRoutes.COMMAND_NAMES` = точки `command` **и** `menu` без исключения `start` (`/start` без параметра → `openSchool`; ссылки — прежний путь). Сам якорь `hold` правок не потребовал. Сценарии — `runners/u7-bot/tests/e2e/s5-spike.e2e.test.ts` на `BridgeWorld`; анкета: `plantLegacyScreen` (путь `questionnaire/fullstack`, `seq: 4`) плюс `saveSession` с `input: { context }`, мир перезапущен.

| № | Сценарий | Журнал |
|---|---|---|
| 1 | `/start` при живой анкете | диалог до: `{"path":"questionnaire/fullstack","seq":4,"input":{"context":{"q":1}}}`; после: `{"path":"school/bridge","seq":5}` (ввода нет); последнее сообщение — «🏫 Привет, Андрей!…» с «Школа, Курсы, Моя учёба, Помощь»; клавиатура сообщения анкеты `[]` |
| 2 | следующий текст | один ответ беседы «Выбери вариант.»; «Сейчас я работаю с кнопками…» не появилась |
| 3 | кнопка старого экрана анкеты | `lastAnswer`: «Экран устарел — нажмите /start» |
| 4 | новый человек (tg 424242) | `/start` регистрирует гостя: меню «Привет, Тест!», диалог `{"path":"school/bridge","seq":1}`, лог пуст |
| 5 | повтор `update_id` | число строк чата 1 → 1, лог пуст |

Контроль: без правки `/start` идёт старому — сценарий 1: диалог `app/menu`, меню старого механизма; сценарий 2: «Сейчас я работаю с кнопками — сообщения не принимаются…» (тест различает); сценарий 5: 1 → 2 строк (старый механизм).

### S6. Отзывы без записей (вопрос 7) — да

`tests/e2e/s6-spike.e2e.test.ts`: настоящие UC `completeStudent` (Марина) и `dropStudent` (Олег) на `createTestApp`; кампания открывается событием (`waitUntil`). Результат: `completed` — `getMyCampaigns`: 1 (поля `campaignId, context, scopeId, subjectId, myRole, expiresAt, subjectOutcome, daysLeft, progress`), `listOwnStudents`: 1; `abandoned` (drop) — 1 и 1. Студента с живой кампанией и без записей по домену нет. Остаётся только В-2 (ментор вне списка школы).

### Перечень правок проекта (имена и места; патча нет, код спайка выброшен)

**Описание `platform/ui/src`**
- Новое: `home/home.ui-module.ts` (`HomeUiModuleDef`), `home/open-menu/home-menu.screen.ts` (`HomeMenuScreenDef`, `reads: [ListOwnStudentsUcDef]`, `data { name, hasStudy }`, `state { help }`, действия `school/courses/study/mentoring` с `to`, `locals.help`, примеры `guest`, `student`, `helpOpen`), `home/open-menu/open-menu.story.ts` (`OpenMenuStoryDef`; `leads`: `ExploreSchool`, `BrowseCourses`, `MyStudy`, `MyStreams`; `outcomes: {}` принят).
- Правки: `index.ts` (экспорты), `open-school-ui.set.ts` (`HomeUiModuleDef` в `modules`).
- `outcomes.mainMenu.after: 'home'` — 12 сторис: `exploreSchool`, `browseStreams`, `viewStream`, `enrollInStream`, `reviewAlumni`, `browseCourses`, `wishModule`, `answerInvite`, `writeReviews`, `myStudy`, `viewStudentProgress`, `myStreams`; в `enroll-in-stream.story.ts` у `outcomes.study` — `after: StudyHubScreenDef.at({})`.

**Код и канал**
- `frontend/home/logic/src/`: `home-codes.ts` (`CodeLoader.screen` с ленивым `import()`), `home-subject.ts` (`HomeSubject`), `open-menu/home-menu.scode.ts` (`HomeMenuScreenCode`: `locals.help`, `availability.study` по `data.hasStudy`, `availability.mentoring` по `subject`, `load` с `own.ok && own.value.length > 0`), `index.ts`; `package.json` — добавить `@u7-scl/domain` и `dmg-core` (генератор их не пишет; без них ARC-14 ×2).
- `frontend/home/chat/src/`: `open-menu/home-menu.view.ts` (`HomeMenuView`), `home-chat.views.ts`.

**Оболочка `runners/u7-bot`**
- `package.json` (зависимости `fe-home`, `fe-home-chat` — делает `gen`), `src/ui/open-school-bot.ui-app.ts` (`OpenMenuStoryDef` в `stories`; `entries.start`: `label: 'Главное меню'`, `address: HomeMenuScreenDef.at({})`; импорт `SchoolHubScreenDef` удалить), `open-school-bot-codes.ts` (`homeCodes()`), `open-school-bot-views.ts` (`homeChatViews` в `of` и `ofSet`), `open-school-bot.const.ts` (`start`, `study` — `via: 'menu'`; шапку-комментарий поправить).
- `src/bridge/update-routes.ts` (`COMMAND_NAMES`), `src/bridge/bridge.const.ts` (`LEGACY_EXIT_CODES` только `questionnaire`; `CONVERSATION_EXITS` +13 экранов: `SchoolHub`, `CourseCard`, `ModuleWish`, `StreamInvite`, `StreamCatalog`, `StreamCard`, `MentorStreams`, `ReviewHub`, `StreamEnrolled` (`study`, `mainMenu`), `StreamLeft`, `AlumniReview`, `StudyHub`, `StudyProgress`).
- Не делалось в спайке, но идёт в Ф2/Ф4: `SchoolBridgeController` с адресом хаба, `main.ts` — `TelegramMenu` + урезанный `BotCommandMenu`, тексты `exits.mainMenu`, признак «анкета жива» для `/help`.

Размер: полный `bun test` копии со всеми правками — 6771 pass, 60 fail из 6831 (559 файлов). Красные закрепляют ожидаемое: `bridge.const.test.ts`/`LegacyExits`, `update-routes.test.ts` (`/study`, `/start`), `bot-dispatcher.test.ts`, `transition-bridge.test.ts`, `open-school-bot*.test.ts` и снимки, e2e «школа»/«каталог»/«запись» (входной экран — меню вместо хаба: `Expected "U7 School"`, `Received "🏫 Привет, Гость!…"`), `explore-school` «исходы сторис» (`after` теперь `home`), «ссылки на экраны» (`/link` на меню теперь отдаёт ссылку), `arch-check.test.ts` (сцена «вход ведёт на `schoolHub`»), NM-01 (имена файлов тестов спайка).

### Расхождения с брифом

1. **UI-37 на V2 — один модуль**, не три: `school`. У `courses` остаётся корень `answerInvite` (раздел), у `mentoring` ведут `streams` и `learning` (`section: false` уже в базе).
2. **`bridge.const.test.ts` при `after: 'home'` зелёный**; красным он становится при удалении `mainMenu`/`study` из `LEGACY_EXIT_CODES` (2 теста), зелёным снова — после переноса в `CONVERSATION_EXITS`.
3. **NM-01**: в корне UI-модуля допустимы только `<модуль>.ui-module.ts` и папки сторис — экран и сторис `home` нельзя положить в `home/`; имена выводятся из папки: сторис `openMenu` → `home/open-menu/open-menu.story.ts`, `OpenMenuStoryDef`; код/представление — в той же папке сторис (`open-menu/…scode.ts`, `…view.ts`). Бриф называл сторис `home`/`HomeStoryDef` — имя выбирает Ф2.
4. **`gen ui-module`** создаёт пакеты без `@u7-scl/domain` и `dmg-core` в `dependencies` (ARC-14 ×2) и без ссылок в `node_modules` (нужен `bun install`).
5. **«Студент» в мире `core-education`**: persona `student-passed` (1010) записей не имеет; записи — у Андрея 1003, Марины 1007, Олега 1008 (ловушка для тестов Ф2).
6. **S2 (а) не требует** валидной записи: `ListOwnStudentsUcDef` в `StubUcPort` принимает неполную запись (`restoreResult` формы не проверяет); для проверки состава это допустимо, для теста данных — нет.
7. `/help` на меню включает «❓ Помощь» как пункт справки экрана (самоссылка): `hint` локального действия писать с учётом этого.

### Ловушки

- `UiFileNames` (NM-01) красный от любого файла в корне модуля — тест `scripts/ui-file-names.test.ts` ловит и тестовые файлы спайка.
- `bun test` целиком в копии без `data/fixtures` красный на `DataDirAudit` (5 тестов); лечится `seed:fixtures` в копии.
- `graph` перезаписывает `.dmg/graph.json` (в копии — безопасно).
- Циклические импорты `home-menu.screen` ↔ экраны модулей (V2) и `leads`-thunk работают без правок: `to`/`leads` — thunk.

### Сомнение / Навигация

Сомнение: `scripts/ui-file-names.test.ts` (NM-01) → сообщение «в корне модуля «home» — только home.ui-module.ts и папки сторис» не говорит, что имя сторис выводится из папки, а `gen story` с корневой сторис меню не описан в гайде → альтернатива: строка в `gen-kinds.md`/`naming.md` пакета `dmg-ui` про корневое меню → выгода: Ф2 не гадает с именем; цена: правка документации пакета.
Сомнение: `bot-api.types.ts` пакета `dmg-ui` → нет `deleteMyCommands` и очистки областей в `TelegramMenuSpec` → запись в `discussion.md` `dmg-ui` (как решил оркестратор) → выгода: раннер отказывается от `BotCommandMenu`; цена: аддитивная правка `BotApi`.
Навигация: «как собрать тест кода экрана с чужими модулями набора» → нашёл по образцу `frontend/school/logic/src/school-test-set.test-kit.ts` и `frontend/learning/logic/src/learning-test-set.test-kit.ts`, а не в оглавлении гайдов; «боевой мир для проверки меню/моста» → `runners/u7-bot/tests/helpers/ui-chat-world.ts`, `bridge-world.ts` (поиском по `UiChatWorld`).

---
Проверка основного дерева: `git -C /home/nur/dev/kalki/u7-school-main-menu status --short` показал одну строку — ` M conductor/tracks/main-menu-dmg-ui_20261207/slices/f1-spike.md` (правка брифа оркестратором: коммиты 10:06, mtime 10:10, я в основном дереве ничего не писал). Моих изменений в основном дереве нет.

## Приёмка спайка (оркестратор, Opus, 2026-12-07)

Вывод принят: на все семь вопросов — ответ запуском, правка пакета не нужна.

- **Возврат в меню** — V1: `home` — корневая сторис, `after: 'home'` у исходов `mainMenu` двенадцати сторис, `after: StudyHubScreenDef.at({})` у `study`. Запасной путь «выход через сборку раннера» снят.
- **Доступность и отказ** — приём `own.ok && own.value.length > 0` в `load`, «Менторинг» — по `subject` (`HomeSubject`); отдельный `warn` не нужен (сервер пишет `error`).
- **«❓ Помощь»** — вариант Л (локальное действие, правка сообщения на месте); `hint` пишется с учётом самоссылки в `/help`.
- **Меню команд (Р-9)** — `TelegramMenu` публикует список, `BotCommandMenu` урезается до снятия области `default`. Пробел пакета (нет `deleteMyCommands`, очистки областей в `TelegramMenuSpec`) — запись в `discussion.md` `dmg-ui` в Ф4, вместе с правкой меню; правки пакета в треке нет.
- **`/start` при анкете** — правка `UpdateRoutes.COMMAND_NAMES` (точки `command` и `menu`, без исключения `start`), сценарии S5 — образец red Ф4.
- **Имена (NM-01)** — сторис меню выводится из папки (`home/open-menu/…`, `OpenMenuStoryDef` или иное по брифу Ф2); `gen ui-module` не пишет `@u7-scl/domain` и `dmg-core` в `dependencies` (ARC-14) и требует `bun install` — учесть в Ф2.
- **Тестовый мир** — записи студента у Андрея 1003, Марины 1007, Олега 1008; `student-passed` (1010) записей не имеет.
- Сомнения отчёта (строка о корневой сторис меню в `gen-kinds.md`/`naming.md` `dmg-ui`, поле выхода для человека) — хвосты приёмки трека.
