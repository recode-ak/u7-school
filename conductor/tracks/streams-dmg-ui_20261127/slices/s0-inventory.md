# s0 — выжимка трека `streams-dmg-ui` (инвентарь, факты)

Механика снята скриптами из `.cache/streams-s0/` (bash + rg), вручную — только чтение файлов. Состояние кода на 2026-11-27, пакеты `dmg-ui` 0.11.0 / `dmg-core` 0.10.0. Пути — от корня `u7-school`. Выводов и рекомендаций нет.

---

## 1. Инвентарь `runners/u7-bot/src/controllers/streams/`

`find runners/u7-bot/src/controllers/streams -type f | wc -l` = **15** (строк таблицы — 15).

| Файл | Строк | Экспортирует | `test()` |
|---|---|---|---|
| `controller.ts` | 162 | `StreamsController` | 0 |
| `controller.test.ts` | 78 | — | 2 |
| `controller.stream-group.test.ts` | 307 | — | 8 |
| `stream-nav-resolver.ts` | 324 | `StreamNavMode`, `StreamNavAddress`, `ResolveStreamNavLevelParams`, `resolveStreamNavLevel` | 0 |
| `stream-nav-resolver.test.ts` | 263 | — | 5 |
| `stories/stream-catalog.story.ts` | 146 | `CatalogStory` | 0 |
| `stories/stream-catalog.story.test.ts` | 229 | — | 8 |
| `stories/view-stream.story.ts` | 939 | `ViewStreamStory` | 0 |
| `stories/view-stream.story.test.ts` | 885 | — | 35 |
| `stories/view-stream.status-mark.test.ts` | 191 | — | 5 |
| `stories/inactivity.story.ts` | 393 | `StudentInactivityWarningEvent`, `StudentInactivityRemoveCandidateEvent`, `StudentAbandonedEvent`, `InactivityStory` | 0 |
| `stories/inactivity.story.test.ts` | 649 | — | 22 |
| `stories/stream-dmg.test-kit.ts` | 61 | `dmgDispatch`, `streamNotFound`, `streamView` | 0 |
| `stories/student-dmg.test-kit.ts` | 362 | `LegacyStudent`, `studentView`, `progressProjection`, `studentAnswers`, `streamMembers` | 0 |
| `ui-spec.md` | 370 | — | — |

Тестов в папке: **85** `test()` в 7 файлах (0 в `controller.ts` и сторис).

**Что импортирует папка извне** (для удаления по ФР-9): `@u7-scl/domain/{stream,user,peer-review,course}/contract`, `@u7-scl/assembly`, `dmg-core`, `dmg-core/app`, `../../../core/u7-bot-ui-story`, `../../../core/u7-bot-app-meta`, `../../../core/u7-bot-controller`, `../../../core/dispatch-uc`, `../../../core/u7-menu`, `../../legacy-ui` (×4 файла), `../../shared/markdown`, `../../shared/routes` (×2), `../../shared/student-rows`, `../../shared/buttons`, `../../learning/shared` (S03: `loadStreamStepDescriptions`, тип `StreamDispatch`), `../../../bridge/bridge.codes` (`PEER_REVIEW_CODES`).

---

## 2. Сценарии старых сторис

### 2.1 `CatalogStory` — S01 каталог (`stories/stream-catalog.story.ts`)

| Экран/экшн | Кнопки (текст → код) | Условие видимости | Что вызывает | Куда ведёт |
|---|---|---|---|---|
| `handleCallback('list'\|'list-with-completed'\|'list-with-all')` (стр. 34) | — | прочий экшн → `unknownCommand` | `ListStreamsUcDef` ×4 по `StreamStatus.ENROLLMENT/ACTIVE/COMPLETED/ARCHIVED` (стр. 43–62) | — |
| Каталог, есть потоки (стр. 96–135) | `{эмодзи статуса} {title}` → `cbFor('view-stream','view',uuid)` (стр. 101–105) | все `enrollment` + `active`; `+completed` при `list-with-completed`; `+archived` при `list-with-all` (стр. 70–76) | — | сторис `view-stream`, экшн `view` |
| Каталог | `🟢 Вкл. завершённые` → `cb('list-with-completed')`; `⚫ Вкл. архивированные` → `cb('list-with-all')`; `🔵 Только активные` → `cb('list')` (стр. 108–128) | `hasCompleted && !showCompleted`; `hasArchived && !showArchived`; замена на «Только активные», когда переключателей не осталось | — | тот же экшн |
| Каталог | `⬅️ Назад в школу` → `buttons.backToSchool()` = `Routes.school.hub` = `'school:hub:open'` (`controllers/shared/buttons.ts:27–30`) | всегда, последней строкой | — | хаб школы (старый механизм) |
| Пусто (стр. 79–94) | те же переключатели + `⬅️ Назад в школу` | `visible.length === 0` | — | заголовок `📚 *Нет активных потоков*` / `📚 Нет доступных потоков` |

Заголовок: `📚 *Потоки курсов*` + легенда `🟡/🔵/🟢/⚫` (стр. 11–27, 140–145).

### 2.2 `ViewStreamStory` — S02–S04, S10 (`stories/view-stream.story.ts`)

Диспетчер экшнов — `handleCallback` стр. 66–102: `program`/`prog`, `details`, `students`, `student-detail`, `enroll`, `cancel`, `view`; прочее → `unknownCommand`.

| Экран/метод | Кнопки | Условие видимости | UC/репозиторий | Куда ведёт |
|---|---|---|---|---|
| `handleView` (стр. 130) — карточка зрителя | `📖 Программа модуля` → `cbFor(storyName,'program',uuid)`; `📋 Детали` → `cbFor('details',uuid)` (стр. 446–452) | всегда, первая строка | `GetStreamUcDef`; `GetStreamMembersUcDef` (счётчик); `PeerReviewModuleDef`+`ListScopeFactsUcDef` (`hasReviews`); `findUser(mentorId)` | S03 / S04 |
| то же | `👥 Студенты` → `cbFor('students',uuid)` (стр. 456–467) | всегда, вторая строка | — | `handleStudentsList` |
| то же | `💬 Отзывы` → `PEER_REVIEW_CODES.scopeReviews(uuid)` = `peer-review:scope-reviews:view:{id}` (`bridge/bridge.codes.ts:8–9`; вызов — стр. 463–465) | `facts.ok && facts.value.hasReviews` | `ListScopeFactsUcDef` | отзывы потока (старый контроллер `peer-review`) |
| то же | `📝 Записаться` → `cbFor('enroll',uuid)` (стр. 469–477) | `!stream.canManage && stream.isEnrolling && canEnroll` (стр. 187–193, 438–441); `canEnroll` — `GetActiveStudentUcDef` не нашёл живой записи | `GetActiveStudentUcDef` | S10 |
| то же | `⬅️ Назад к списку` → `cbFor('catalog','list')` (стр. 481–482) | всегда, последняя строка | — | `CatalogStory` |
| Текст карточки (стр. 165–185) | — | — | — | `📋 *title*`, `_description_`, `👤 Ментор`, `📅 Старт`, `🕐 Время`, `👥 Студентов`, `📌 Статус` (`🟡 Набор открыт`/`🔵 Идёт обучение`/`🟢 Завершён`/`⚫ Архивирован`), `📚 Курс: Fullstack JS` — **захардкожено** (стр. 184) |
| `handleProgramView` (стр. 256) — S03 | уровни `root/project/lesson/step`; адрес `prog:{streamId}:{level}:{targetId}` (стр. 263–282) | `contentSnapshot` пуст → заглушка «Программа пока не загружена» + `⬅️ Назад к потоку` (стр. 294–304) | `GetStreamUcDef` (`contentSnapshot`), `GetStreamLessonStepsUcDef` (описания шагов проекта/урока), `GetStreamStepUcDef` (тело шага); рендер — `resolveStreamNavLevel` + `presentNavLevel` | карточки уровней (`⬅️ Назад к потоку` → `cbFor('view',streamId)`) |
| то же | — | `mode = canManage ? 'mentor' : 'viewer'` (стр. 308–313); `storyName === 'view-stream-mentor'` без `canManage` → `⛔`; `level === 'step'` у зрителя → «⛔ Тела шагов недоступны» (стр. 314–317) | — | — |
| `handleDetailsView` (стр. 389) — S04 | `⬅️ Назад к потоку` | всегда | `GetStreamUcDef` | `view` |
| то же | — | поля `goal/result/rules/targetAudience/additional` (стр. 401–408); ни одного → `_Расширенная информация пока не добавлена._` (стр. 416–419) | — | — |
| `handleStudentsList` (стр. 489) — S02 «👥 Студенты» | `{маркер} {имя} — {N}%` → `cbFor('student-detail',studentId)` (стр. 604–611); `⬅️ Назад к потоку` | всегда | `GetStreamUcDef`, `GetStreamMembersUcDef`, `loadStudentRows` → `GetStudentProgressUcDef` на каждого студента (стр. 489–512; `controllers/shared/student-rows.ts:76–87`) | карточка студента |
| то же | тексты: счётчик, метрики группы, легенды `🏃/✅/↩️/🚫`, метрики по студентам (стр. 613–700) | — | — | — |
| `#handleStudentDetail` (стр. 660) | `⬅️ Назад к списку` → `cbFor('students', streamId)` | всегда | `GetStudentProgressUcDef` (`student`, `progress.card`), `findUser(userId)` | список |
| `handleEnrollStart` (стр. 810) | `❌ Отмена` → `cbFor('cancel',streamId)` | `stream.requiresEnrollmentKey` | `GetStreamUcDef` | `ask('🔑 Введите кодовое слово для записи на поток:')` с контекстом `{streamId, attempts:0}` (стр. 820–833); иначе сразу `#doEnroll` |
| `handleEnrollCancel` (стр. 841) | — | — | — | `{release:true, go(view)}` |
| `handleMessage` (стр. 104) — ввод слова | — | нет контекста `EnrollKeyContext` → «Извините, на данном этапе сообщения не принимаются», `release` | — | `#doEnroll(streamId, actor, text, attempts)` |
| `#doEnroll` (стр. 880) | — | — | `GetStreamUcDef`, `EnrollStudentUcDef({streamId, enrollmentKey})` | успех → `notify` «🎉 *Вы успешно записаны на поток!*» + дата, `/start` → «Моя учёба», `🔗 {telegramGroupInvite}` + `delegate: Routes.app.mainMenu` (= `APP_CODES.mainMenu`) (стр. 920–937) |
| `#wrongKey` (стр. 851) | — | `MAX_ENROLL_ATTEMPTS = 3` (стр. 54) | — | остались попытки → `warn('❌ Неверное слово. Осталось попыток: N')` + `awaitInput` с `attempts+1` (стр. 869–879); ноль → `release` + экран «❌ Попытки исчерпаны» + `⬅️ Назад к потоку` (стр. 854–866) |
| ошибка зачисления | — | `StudentErrors.WRONG_ENROLLMENT_KEY` → `#wrongKey` (стр. 902–906); `PREREQUISITE_NOT_PASSED` → `warn('Сначала пройдите модуль «title»')` (стр. 908–915); прочее → `ucErrorNotify` | — | — |

Методы, открытые наследнику (`protected`): `handleView`, `handleProgramView`, `handleDetailsView`, `buildKeyboard`, `handleStudentsList`, `handleEnrollStart`, `handleEnrollCancel`.

### 2.3 Ментор: `ViewStreamMentorStory` / `ActivateStreamStory` (контроллер `mentor`)

| Файл:строка | Кнопки | Условие | UC | Куда ведёт |
|---|---|---|---|---|
| `mentor/stories/view-stream-mentor.ts:28` — `class ViewStreamMentorStory extends ViewStreamStory` (316 строк) | `📖 Программа модуля` → `cbFor('view-stream-mentor','program',uuid)`; `📋 Детали` → `cbFor('details',uuid)` (86–93) | всегда | как в S02/S03 (менторский режим `mode:'mentor'`) | S03/S04 |
| там же 97 | `👥 Студенты` → `cbFor('monitor','students',uuid)` | всегда | — | мониторинг `mentor` (S07) |
| там же 105–127 | `🚀 Запустить` → `cbFor('activate-stream','activate',uuid)`; `✅ Завершить` → `cbFor('view-stream-mentor','complete',uuid)`; `📁 В архив` → `cbFor('archive',uuid)` | `stream.canActivate` / `canComplete` / `canArchive` (D-72) | — | `ActivateStreamStory` / `complete-confirm` / `archive-confirm` |
| там же 136 | `⬅️ Назад к моим потокам` → `cbFor('my-streams','list')` | всегда | — | `MyStreamsStory` |
| там же 181–220 | `⛔` → `cbFor('monitor','mark-abandoned',studentId)`; `✅`/`🔄` → `cbFor('monitor','complete',studentId)` | менторская клавиатура студентов | — | `MonitorStory` |
| там же 237–261 | `✅ Да, завершить` → `complete-confirm`; `📁 Да, в архив` → `archive-confirm`; `Отмена` → `view` | confirm-экраны | `CompleteStreamUcDef` / `ArchiveStreamUcDef` (через `MonitorStory`/сама сторис) | карточка |
| `mentor/stories/activate-stream.ts:14` — `class ActivateStreamStory` (45 строк) | `✅` / переход → `cbFor('view-stream-mentor','view',streamId)` (37–40) | — | `ActivateStreamUcDef` | карточка ментора |
| `mentor/stories/my-streams.ts:27` — `class MyStreamsStory` (133 строк) | `⚫ Вкл. архивированные` → `cb('list:archived:1')`; `🟢 Вкл. завершённые` → `cb('list:completed:1')`; `{статус} {title}` → `cbFor('view-stream-mentor','view',uuid)`; `🔙 Назад` → `cbFor('submenu','start')` | — | `ListStreamsUcDef({mentorId})` | карточка ментора / подменю |
| `mentor/stories/monitor.ts:33` — `class MonitorStory` (646 строк) | действия по студенту: `⛔`, `✅`, `🔄`, `detail` | — | `getStreamMembers`, `getStudentProgress`, `MarkAbandonedUcDef`, `CompleteStudentUcDef` | экраны монитора |

### 2.4 `InactivityStory` — SIN (уход, снятие, бездействие) (`stories/inactivity.story.ts`)

| Триггер | Текст/получатель | Кнопки | UC | Куда ведёт |
|---|---|---|---|---|
| подписка `StudentEvents.inactivityWarning` (`stream.student.inactivityWarning`, подписки — стр. 54–66) | `⏳ *Учёба стоит*`, «Ты не занимаешься уже N дней…» → студенту через `proactiveSender.invite(telegramId)` | `🚪 Покинуть учёбу` → `Routes.stream.inactivityDrop(studentId)` = `stream:inactivity:drop-student:{id}` | — | callback `drop-student` |
| подписка `StudentEvents.inactivityRemoveCandidate` (обработчик — стр. 104) | `🛑 *Кандидат на снятие с учёбы*` (стр. 133), имя студента, поток, дни, `ℹ️` при `wasWarned` → ментору (`getStream(streamId).mentorId` → telegramId) | `⚠️ Снять с учёбы` → `Routes.stream.inactivityMarkAbandoned(studentId)` = `stream:inactivity:mark-abandoned:{id}` | `GetStreamUcDef` (гость) | callback `mark-abandoned` |
| подписка `StudentEvents.abandoned` (`stream.student.abandoned`, обработчик — стр. 159) | при `who==='self'` — ментору «🚪 Студент … покинул учёбу … по собственному желанию» (`kind:'info'`); при `cause==='inactivity'` — студенту «Ты снят с учёбы …» (`kind:'warn'`); всегда — `proactiveSender.kickFromGroup(telegramGroupId, telegramId)` | — | `GetStreamUcDef`, `findUser(userId)` | мягкий кик из группы |
| callback `drop-student` (стр. 236) | confirm «Покинуть учёбу? Прогресс сохранится…», `🚪 Да, покинуть` / `❌ Остаться` (cancelCode `Routes.app.mainMenu`) | — | — | `drop-student-confirm` |
| callback `drop-student-confirm` (стр. 280) | экран «Ты покинул учёбу…» + `⬅️ В меню` | — | `DropStudentUcDef({streamId,studentId})` | меню |
| callback `mark-abandoned` (стр. 253) | confirm «Снять студента *Имя* с учёбы за бездействие?», `⚠️ Да, снять` / `❌ Отмена` | — | `GetStudentProgressUcDef` (запись) | `mark-abandoned-confirm` |
| callback `mark-abandoned-confirm` (стр. 303) | экран «✅ Студент *Имя* снят с учёбы…» | — | `MarkAbandonedUcDef({streamId,studentId,cause:'inactivity'})` | — |

Отсутствие `telegramId` у получателя → `logger.warn` и пропуск (стр. 75–80, 121–127, 204–214); поток недоступен → `warn` и пропуск (стр. 108–114, 164–171).

### 2.5 Группа потока — `StreamsController.handleMessengerEvent` (`controller.ts:39`)

| Сигнал | Условие | Действие | Куда |
|---|---|---|---|
| любой `MessengerEvent` | `FindStreamByTelegramGroupUcDef({telegramGroupId: String(event.chatId)})`; `!found.ok` → бросок; `value` пусто → `'pass'` (стр. 40–52) | — | — |
| `member_joined` (стр. 54) | вступивший не активный студент потока (`GetStreamMembersUcDef` + `GetUserByTelegramIdUcDef`) | `proactiveSender.notify(ментор.telegramId)`: «⚠️ В группу «title» вступил неизвестный участник: {имя}{ @username}. Он не числится студентом этого потока.» | `'stop'` |
| `member_left` (стр. 84) | ушёл активный студент | `proactiveSender.notify(ментор)`: «🚪 Студент {имя} покинул группу «title».» | `'stop'` |
| прочее/исключение (стр. 105–116) | `err` → `getGlobalLogger().warn('stream-controller', …)` | — | `'stop'` |

Нет `telegramId` ментора или нет `proactiveSender` — уведомление не отправляется, молча.

### 2.6 Расхождения кода и `ui-spec.md` (правда — код)

1. `ui-spec.md` §S02: «👥 Студенты + 💬 Отзывы (один ряд)» — код да, но публичный список студентов — **собственный экран** `handleStudentsList` в `streams` (формы S07, но без менторских кнопок, тест «students: НЕ содержит менторских кнопок (⛔✅🔄)»), а `ui-spec` §S02 ссылается на «формат S07».
2. `ui-spec.md` §S02m: кнопки `🚀/✅/📁` — в коде не в `ViewStreamStory`, а в наследнике `mentor/stories/view-stream-mentor.ts:105–127`; `ui-spec` описывает S02m как режим той же сторис.
3. `ui-spec.md` §S03 (таблица зрителей): «Студент — статусы `✅/▶️/🔒` и прогресс, тела только доступных шагов» — в коде `streams` **нет**: `stream-nav-resolver.ts:44–47` явно «Без статусов студента и прогресса», режимы только `mentor | viewer` (`StreamNavMode`, стр. 9); `view-stream.status-mark.test.ts` (5 тестов) закрепляет «без метки статуса» и «`getStep`/`getStepsByLessons` курса не вызываются». Статусы/прогресс — в контроллере `learning` (`learning/stories/progress.ts`, `step-view.ts`, `nav-tree.ts`).
4. `ui-spec.md` §S03: «тело шага > 3200 символов усекается» — усечение живёт в `stream-nav-resolver.ts:275–276` (3100 + пометка), не в сторис.
5. `ui-spec.md` §S10 п.1: «поздравление-уведомление → возврат в главное меню» — код: `notify` (реплика) + `delegate: Routes.app.mainMenu` (`view-stream.story.ts:920–937`); отдельного экрана нет.
6. `ui-spec.md` §S10: «слово вводится обычным сообщением, экран с подсказкой не меняется» — код: неверное слово → `warn`-реплика + `awaitInput` с новым контекстом (`#wrongKey`, стр. 851–878); ввод вне контекста → отказ «сообщения не принимаются».
7. `ui-spec.md` §S02: «📚 Курс: Fullstack JS ← техдолг» — код подтверждает захардкоженную строку (`view-stream.story.ts:184`), тест её закрепляет («строчка «📚 Курс: Fullstack JS»»).
8. `ui-spec.md` §S01: переключатель «⬅️ Назад в школу» — в коде текст `⬅️ Назад в школу` (`buttons.backToSchool()`), в спеке таблица называет его так же; расхождения нет — фиксируется как факт маршрута `school:hub:open`.
9. `ui-spec.md` §S02m: «💬 Отзывы — ключ не рисует» — код совпадает (менторская клавиатура строится в наследнике без reviews).
10. `ui-spec.md` §SIN-M: «Альтернативная точка входа — мониторинг S07, кнопка ⛔» — код: `monitor.ts` + `inactivity` callback `mark-abandoned`; два разных экрана, не один.

---

## 3. Коды и маршруты потоков

### 3.1 `Routes.stream*` — определение

`runners/u7-bot/src/controllers/shared/routes.ts` (единственное место «чужих» адресов):

| Строка | Код |
|---|---|
| 25 | `stream:` — начало пространства |
| 27 | `catalogList: 'stream:catalog:list'` |
| 29 | `view: (streamId) => 'stream:view-stream:view:{id}'` |
| 31 | `enroll: (streamId) => 'stream:view-stream:enroll:{id}'` |
| 34 | `inactivityDrop: (studentId) => 'stream:inactivity:drop-student:{id}'` |
| 37 | `inactivityMarkAbandoned: (studentId) => 'stream:inactivity:mark-abandoned:{id}'` |

Использование вне папки `streams/`:

| Файл:строка | Что |
|---|---|
| `runners/u7-bot/src/bridge/bridge.const.ts:106` | `['streams', () => Routes.stream.catalogList]` — выход `streams` экрана `SchoolHubScreenDef` |
| `runners/u7-bot/src/bridge/bridge.const.ts:133` | `Routes.stream.enroll` — выход `enroll` экрана `StreamInviteScreenDef` |
| `runners/u7-bot/src/bridge/bridge.const.ts:148` | `Routes.stream.view` — выход `toStream` экрана `ScopeReviewsScreenDef` |
| `runners/u7-bot/tests/helpers/legacy-school-hub.ts:40` | кнопка `📚 Потоки` → `Routes.stream.catalogList` |

Внутри папки: `inactivity.story.ts:96` (`inactivityDrop`), `:147` (`inactivityMarkAbandoned`). Коды `view-stream:*` строятся через `this.cb`/`cbFor` и в `Routes` не вынесены.

### 3.2 `LEGACY_EXIT_CODES` — строки потоков

`runners/u7-bot/src/bridge/bridge.const.ts`:

| Строка | Запись |
|---|---|
| 104–107 | экран `SchoolHubScreenDef`: `'streams'` → `Routes.stream.catalogList` |
| 128–139 | экран `StreamInviteScreenDef`: `'enroll'` → `ExitCodeById.of(StreamInviteScreenDef.exits.enroll.data,'streamId', Routes.stream.enroll)`, `'mainMenu'` → `APP_CODES.mainMenu` |
| 140 | экран `ReviewHubScreenDef`: только `'mainMenu'` |
| 141–150 | экран `ScopeReviewsScreenDef`: `'toStream'` → `ExitCodeById.of(…exits.toStream.data,'streamId', Routes.stream.view)` |

Потребитель: `runners/u7-bot/src/bridge/legacy-exits.ts:2` (импорт), `:15` (резолв кода выхода). Тест: `bridge.const.test.ts`.

### 3.3 `bridge.codes.ts` — коды потоков

`runners/u7-bot/src/bridge/bridge.codes.ts` — **весь файл 11 строк**, единственный экспорт `PEER_REVIEW_CODES` (`:6`), в нём `scopeReviews(streamId) → 'peer-review:scope-reviews:view:{id}'` (`:8–9`). Кодов `stream:*` для `bridge.codes.ts` нет. Строитель кнопки: `stories/view-stream.story.ts:463–465`. Аналог кодов на фронте-образце: `frontend/peer-review/logic/src/peer-review-codes.ts`, `frontend/courses/logic/src/courses-codes.ts` (там реестры `CodeLoaders`, не коды кнопок).

### 3.4 Опция `streams` в `create-ui-app.ts`

`runners/u7-bot/src/create-ui-app.ts` (126 строк): импорт `StreamsController` — `:9`; поле спеки `streamController: StreamsController` — `:29`; создание `const streamController = new StreamsController()` — `:62`; передача в два приложения — `:75`, `:119`. Опции-флага `streams: boolean` в файле нет.

### 3.5 Маршрут апдейтов групп — `update-routes.ts`

`runners/u7-bot/src/bridge/update-routes.ts` (131 строка):

| Строка | Суть |
|---|---|
| 29–36 | шапка класса: «Участники группы сообщества (вступил, вышел, статус бота, заявка) — беседе `dmg-ui`. Всё прочее — старому.» |
| 44–47 | `owner()`: `memberChat(parsed)` и `String(member) === this.community` → `'openSchool'`, иначе групповая ветка не срабатывает |
| 103–110 | `memberChat(parsed)` = `chat_member?.chat.id ?? my_chat_member?.chat.id ?? chat_join_request?.chat.id` |
| 113–121 | `chat()`: у апдейта участников ключ очереди — `chat.id` |
| 37 | конструктор: `(dialogs, community: string)`; `BotDispatcher` передаёт `spec.communityChat` (`bot-dispatcher.ts:29`) |

Следствие (факт): апдейт группы, чей `chat.id` не равен `communityChat` школы, уходит старому механизму — то есть в `StreamsController.handleMessengerEvent`.

### 3.6 `handleMessengerEvent` и `kickFromGroup`

| Файл:строка | Что |
|---|---|
| `runners/u7-bot/src/controllers/streams/controller.ts:39` | `StreamsController.handleMessengerEvent` — единственная реализация в старом контроллере (`'pass'`/`'stop'`) |
| `runners/u7-bot/src/legacy-ui/bot/ui-app.ts:78–86` | `BotUiApp.handleMessengerEvent` — опрос контроллеров по порядку до `'stop'` |
| `runners/u7-bot/src/core/ui-app.ts:59–68` | `U7BotUiApp.handleMessengerEvent` — сначала свой разбор, затем `super` (старый) |
| `runners/u7-bot/src/infra/bot-transport.ts:391,397,429,436` | вызовы `handleMessengerEvent` на `chat_member`/`my_chat_member`/`chat_join_request` |
| `runners/u7-bot/src/infra/bot-transport.ts:573` | `kickFromGroup(groupId, userId)` — мягкий кик: `banChatMember` + `unbanChatMember` |
| `runners/u7-bot/src/legacy-ui/bot/types.ts:122` | объявление `kickFromGroup` в порте `proactiveSender` |
| `runners/u7-bot/src/legacy-ui/bot/bot-controller.ts:97–99` | `kickFromGroup` → `proactiveSender.kickFromGroup` |
| `runners/u7-bot/src/legacy-ui/bot/ui-app.ts:206–208` | `kickFromGroup` → `transport.kickFromGroup` |
| `runners/u7-bot/src/controllers/streams/stories/inactivity.story.ts:177` | единственный вызов в коде: кик при `abandoned`, если есть `telegramGroupId` и `telegramId` студента (стр. 174–180) |
| `runners/u7-bot/tests/helpers/test-bot-transport.ts:41,157` | тестовая запись кика (`ban` + `unban`) |

### 3.7 `bot-dispatcher.ts`

`runners/u7-bot/src/bridge/bot-dispatcher.ts` (123 строки): `BotDispatcher` — корневой middleware, общая очередь чата (`:44–48`), владелец апдейта в `handle` (`:60–81`), ветка `branch(owner)`: `'legacy'` → `await legacy()`, `'openSchool'` → `spec.openSchool.receive(seen)` (`:96–101`), передачи/якорь `hold` (`:107–150`). Апдейты групп идут мимо подмены dev и передач (`:52–55`).

---

## 4. Импортёры вне папки `controllers/streams/`

Все формы (относительные и через алиасы) — `rg "controllers/streams|streams/stories"` по `*.ts` вне папки. **19 файлов**: 1 боевой (`create-ui-app.ts`), 18 тестовых.

### 4.1 Тест-киты `stream-dmg.test-kit.ts` / `student-dmg.test-kit.ts` — **9 прямых импортёров** (spec говорит 11)

| Файл | Строк | `test()` | Что импортирует |
|---|---|---|---|
| `runners/u7-bot/src/controllers/learning/stories/hub.test.ts` | 481 | 17 | `student-dmg` (стр. 15–19) |
| `runners/u7-bot/src/controllers/learning/stories/nav-tree.test.ts` | 486 | 10 | `stream-dmg` (`streamView`), `student-dmg` (10, 14) |
| `runners/u7-bot/src/controllers/learning/stories/progress.test.ts` | 180 | 6 | `stream-dmg`, `student-dmg` (11, 15) |
| `runners/u7-bot/src/controllers/learning/stories/step-view.test.ts` | 633 | 21 | `stream-dmg` (`Refusal`, `streamView`), `student-dmg` (10, 14) |
| `runners/u7-bot/src/controllers/mentor/stories/activate-stream.test.ts` | 69 | 3 | `stream-dmg` (`dmgDispatch`, `refuse`) (10) |
| `runners/u7-bot/src/controllers/mentor/stories/monitor.test.ts` | 781 | 25 | `stream-dmg` (12), `student-dmg` (18) |
| `runners/u7-bot/src/controllers/mentor/stories/my-streams.test.ts` | 195 | 7 | `stream-dmg` (`dmgDispatch`) (8) |
| `runners/u7-bot/src/controllers/mentor/stories/view-stream-mentor.test.ts` | 448 | 13 | `stream-dmg` (`refuse`, `streamView`), `student-dmg` (18, 24) |
| `runners/u7-bot/src/controllers/questionnaire/stories/questionnaire-dmg.test-kit.ts` | 289 | 0 | `stream-dmg` (22, реэкспорт `Refusal`, `refuse` — 24) |

По китам: `stream-dmg.test-kit.ts` импортируют **8** файлов, `student-dmg.test-kit.ts` — **6**, объединение — **9**. Расхождение со spec/планом («11 импортёров») — ниже по числу; кроме прямых есть **6 косвенных** через реэкспорт из `questionnaire-dmg.test-kit.ts`: `questionnaire/stories/{fill.story.dmg.test.ts, invite.story.dmg.test.ts, inventory.test.ts, fill.dialog.test.ts, fill.story.events.test.ts, render.error-screen.test.ts}`. Сам `student-dmg.test-kit.ts:2` импортирует `./stream-dmg.test-kit` (`refuse`, `UcAnswers`), `stream-dmg.test-kit.ts:9` — `../../shared/uc-dispatch.test-kit`.

### 4.2 Файлы, собирающие `StreamsController` — **19** (18 тестов + `create-ui-app.ts`)

| Файл | Строк | `test()` |
|---|---|---|
| `runners/u7-bot/src/create-ui-app.ts` | 126 | 0 |
| `runners/u7-bot/tests/e2e/admin.e2e.test.ts` | 366 | 5 |
| `runners/u7-bot/tests/e2e/curious-showcase.e2e.test.ts` | 581 | 17 |
| `runners/u7-bot/tests/e2e/group-events.e2e.test.ts` | 138 | 3 |
| `runners/u7-bot/tests/e2e/inactivity.e2e.test.ts` | 627 | 16 |
| `runners/u7-bot/tests/e2e/learning.e2e.test.ts` | 753 | 24 |
| `runners/u7-bot/tests/e2e/main-menu.e2e.test.ts` | 536 | 25 |
| `runners/u7-bot/tests/e2e/mentor-management.e2e.test.ts` | 811 | 21 |
| `runners/u7-bot/tests/e2e/pagination.e2e.test.ts` | 109 | 1 |
| `runners/u7-bot/tests/e2e/questionnaire-ux.e2e.test.ts` | 861 | 21 |
| `runners/u7-bot/tests/e2e/stream-dmg.e2e.test.ts` | 46 | 1 |
| `runners/u7-bot/tests/e2e/stream-enroll.e2e.test.ts` | 345 | 10 |
| `runners/u7-bot/tests/e2e/student-dmg.e2e.test.ts` | 175 | 2 |
| `runners/u7-bot/tests/e2e/transport.e2e.test.ts` | 608 | 22 |
| `runners/u7-bot/tests/e2e/user-notify.e2e.test.ts` | 348 | 7 |
| `runners/u7-bot/tests/learning/hub.integration.test.ts` | 254 | 11 |
| `runners/u7-bot/tests/learning/self-drop.e2e.test.ts` | 109 | 2 |
| `runners/u7-bot/tests/streams/catalog.integration.test.ts` | 60 | 1 |
| `runners/u7-bot/tests/streams/view-stream.integration.test.ts` | 219 | 7 |

Итого `test()` в этих 18 тестовых файлах: **196**.

### 4.3 e2e потоков и миры

Всего в `runners/u7-bot/tests/e2e/` — **27** файлов `*.e2e.test.ts`. Потоковые:

| Файл | Строк | `test()` | Замечание |
|---|---|---|---|
| `stream-dmg.e2e.test.ts` | 46 | 1 | `createTestBotTransport(app, [new StreamsController()])` (26), `handleMessengerEvent` (37) |
| `stream-enroll.e2e.test.ts` | 345 | 10 | контроллер в двух местах (78, 315) |
| `stream-lifecycle.e2e.test.ts` | 480 | 9 | `StreamsController` **не собирает**: работает через `GetStreamUcDef`/`GetStudentProgressUcDef`/`StreamModuleDef` |
| `student-dmg.e2e.test.ts` | 175 | 2 | `StreamsController` (12) |
| `inactivity.e2e.test.ts` | 627 | 16 | `InactivitySweepJobDef`, `MarkAbandonedUcDef`, `StudentEvents` |
| `group-events.e2e.test.ts` | 138 | 3 | спай-контроллер-свидетель (`:43`) + `[new StreamsController(), spy]` (61) |

Миры тестов: каталог `runners/u7-bot/tests/worlds/` (22 файла: `builder.ts`, `constructors.ts`, `core-education.ts`, `minimal.ts`, `manifest-and-seed.ts`, `materializer.ts`, `registry.ts`, `invariants.ts`, `world-check.ts`, `relative-time.ts`, `uuid.ts`, `types.ts`, `dev-persona-loader.ts`, `index.ts` + 9 `*.test.ts`); хелперы — `runners/u7-bot/tests/helpers/` (`test-app.ts`, `test-bot-transport.ts`, `legacy-school-hub.ts`).

---

## 5. Домен `stream`

### 5.1 Где лежит

- Описание (Def): `platform/domain/src/stream/` — пакет `@u7-scl/domain`, вход `@u7-scl/domain/stream/contract` (`contract.ts`), индекс модуля `index.ts`, приложение `platform/domain/src/open-school.app.ts:6` (`StreamModuleDef`).
- Реализация (Ar, UC, репозитории, job): `backend/stream/src/` — пакет `@u7-scl/be-stream`: `stream.module.ts`, `stream/`, `student/`, `infra/` (`stream.json-repo.ts`, `student.json-repo.ts`).
- Def модуля: `platform/domain/src/stream/stream.module.ts:31` — `name: 'stream'`, `dependsOn: [UserModuleDef, CourseModuleDef]`, `aggregates: [StreamArDef, StudentArDef]`, `reactions: []`, `jobs: [InactivitySweepJobDef]`; комментарий шапки: «поток (14 UC) и студент (8 UC, Job бездействия)».

### 5.2 UC / ER / Job (22 UC, 2 ER, 1 Job)

Все пути — `platform/domain/src/stream/`.

| # | Def (`name`) | Тип | `callers` | Вход | Выход | Ошибки | Файл |
|---|---|---|---|---|---|---|---|
| 1 | `activateStream` | command | `user` | `{streamId}` | пустой объект | `NOT_FOUND`, `NOT_ENROLLING` | `stream/uc/activate-stream.uc.ts` |
| 2 | `archiveStream` | command | `user` | `{streamId}` | пустой объект | `NOT_FOUND`, `NOT_COMPLETED`, `ALREADY_ARCHIVED` | `stream/uc/archive-stream.uc.ts` |
| 3 | `completeStream` | command | `user` | `{streamId}` | пустой объект | `NOT_FOUND`, `STUDENTS_IN_PROGRESS`, `NOT_ACTIVE` | `stream/uc/complete-stream.uc.ts` |
| 4 | `createStream` | command | `user` | `{title, description, moduleId, startDate, telegramGroupId?, telegramGroupInvite?, goal?, result?, rules?, additional?, targetAudience?, enrollmentKey?}` | `StreamView` | `ModuleErrors.NOT_FOUND` | `stream/uc/create-stream.uc.ts` |
| 5 | `getStream` | query | `user`, `guest` | `{streamId}` | `StreamView` + `canManage`, `canActivate`, `canComplete`, `canArchive`, `isEnrolling` (`StreamWithRights`) | `NOT_FOUND` | `stream/uc/get-stream.uc.ts` |
| 6 | `listStreams` | query | `user`, `guest` | `{status?, mentorId?, schoolId?}` | `StreamView[]` | нет | `stream/uc/list-streams.uc.ts` |
| 7 | `getStreamMembers` | query | `system`, `user`, `guest` | `{streamId}` | `{mentorId, students[], roster[]}` | нет | `stream/uc/get-stream-members.uc.ts` |
| 8 | `getStreamPresence` | query | `system` | `{streamId}` | `{exists}` | нет | `stream/uc/get-stream-presence.uc.ts` |
| 9 | `findStreamByTelegramGroup` | query | `user`, `guest` | `{telegramGroupId}` | `StreamView \| null` | нет | `stream/uc/find-stream-by-telegram-group.uc.ts` |
| 10 | `getStreamStep` | query | `user` | `{streamId, stepId}` | шаг снимка (`description`, `content`, `code`) | `NOT_FOUND`, `StepErrors.NOT_FOUND` | `stream/uc/get-stream-step.uc.ts` |
| 11 | `getStreamLessonSteps` | query | `user` | `{streamId, lessonIds}` | шаги по урокам | `NOT_FOUND` | `stream/uc/get-stream-lesson-steps.uc.ts` |
| 12 | `previewStreamContentSync` | query | `user` | `{streamId}` | `{plan: ContentSyncPlanVo, streamVersion}` | `NOT_FOUND`, `ModuleErrors.NOT_FOUND` | `stream/uc/preview-stream-content-sync.uc.ts` |
| 13 | `syncStreamContent` | command | `user` | `{streamId, confirmedStudentIds?, expectedVersion?}` | `{mode, …}` | `NOT_FOUND`, `ModuleErrors.NOT_FOUND`, `CONTENT_NOT_SYNCABLE`, `SYNC_REMOVES_CURRENT_STEP`, `SYNC_NEEDS_CONFIRMATION` | `stream/uc/sync-stream-content.uc.ts` |
| 14 | `listCourseMentors` | query | `system` | `{courseId, exceptUserId?}` | `Array<{mentorId}>` | нет | `stream/uc/list-course-mentors.uc.ts` |
| 15 | `enrollStudent` | command | `user` | `{streamId, enrollmentKey?}` | `StudentView` | `NOT_FOUND`, `ENROLLMENT_CLOSED`, `WRONG_ENROLLMENT_KEY`, `ALREADY_STUDYING`, `PREREQUISITE_NOT_PASSED`, `NO_STEPS` | `student/uc/enroll-student.uc.ts` |
| 16 | `completeStep` | command | `user` | `{studentId, streamId, stepId}` | прогресс | `NOT_FOUND`, `NOT_FOUND`, `STEP_NOT_IN_STREAM`, `STEP_NOT_ISSUED`, `STEP_ALREADY_ISSUED` | `student/uc/complete-step.uc.ts` |
| 17 | `completeStudent` | command | `user` | `{streamId, studentId, outcome}` | `StudentView` | `NOT_FOUND`, `NOT_FOUND`, `NOT_COMPLETABLE` | `student/uc/complete-student.uc.ts` |
| 18 | `dropStudent` | command | `user` | `{streamId, studentId}` | `StudentView` | `NOT_FOUND`, `NOT_STUDYING` | `student/uc/drop-student.uc.ts` |
| 19 | `markAbandoned` | command | `user` | `{streamId, studentId, cause}` | `StudentView` | `NOT_FOUND`, `NOT_FOUND`, `NOT_STUDYING` | `student/uc/mark-abandoned.uc.ts` |
| 20 | `getStudentByUser` | query | `user` | `{userId}` | `StudentView` | `NOT_FOUND` | `student/uc/get-student-by-user.uc.ts` |
| 21 | `getStudentProgress` | query | `user`, `guest` | `{studentId, stepId?, lessonId?}` | `{student: StudentView, progress?}` | `NOT_FOUND` | `student/uc/get-student-progress.uc.ts` |
| 22 | `getActiveStudent` | query | `user`, `guest` | `{userId}` | `{student?, stream?}` | нет | `student/uc/get-active-student.uc.ts` |
| ER | `StreamArDef` | aggregate | — | — | — | `StreamErrors` (`stream/stream.errors.ts`) | `stream/stream.ar.ts` |
| ER | `StudentArDef` | aggregate | — | — | — | `StudentErrors` (`student/student.errors.ts`) | `student/student.ar.ts` |
| Job | `inactivitySweep` | job | — | — | события `inactivityWarning` / `inactivityRemoveCandidate` | — | `student/job/inactivity-sweep.job.ts:12` |

`ListCourseMentorsUcDef` — образец нового query UC: `system` в `callers`, `policy: allowAll`, `calls: [GetCoursesIncludingModuleUcDef]`, вход `{courseId, exceptUserId?}`, выход — **массив** объектов (`v.array(v.object({ mentorId }))`), «так его читают получатели `from: 'query'` в `dmg-ui`», `errors: []` (`stream/uc/list-course-mentors.uc.ts:17–43`).

### 5.3 События

`stream/stream.events.ts` — `EventDef.define('stream.stream', …)`, шапка: «`stream.completed` не переносится: подписчиков не было».

| FQN | payload |
|---|---|
| `stream.stream.created` | `{streamId, moduleId}` |
| `stream.stream.contentSynced` | `{streamId, moduleId, stepsBefore, stepsAfter}` |

`student/student.events.ts` — `EventDef.define('stream.student', …)`:

| FQN | payload |
|---|---|
| `stream.student.enrolled` | `{studentId, userId, streamId, moduleId}` |
| `stream.student.completed` | `{studentId, userId, streamId, moduleId, outcome: 'advanced'\|'not_advanced'}` |
| `stream.student.abandoned` | `{studentId, userId, streamId, who: 'self'\|'mentor', cause: 'voluntary'\|'inactivity'\|'by_mentor'}` |
| `stream.student.inactivityWarning` | `{studentId, userId, streamId, days}` |
| `stream.student.inactivityRemoveCandidate` | `{studentId, userId, streamId, days, wasWarned}` |

### 5.4 Правило `enrollStudent` и D-DEBT-10

`student/student.rules.ts` — `RulesDef` `name: 'student'` (`:90`), правила зачисления по порядку:

| Строка | Правило | Ошибка | Суть |
|---|---|---|---|
| 19–27 | `streamEnrolling` | `ENROLLMENT_CLOSED` | зачислить можно только в поток в наборе |
| 29–40 | `enrollmentKeyAccepted` | `WRONG_ENROLLMENT_KEY` | если слово задано — только с ним (`stream.acceptsEnrollmentKey`) |
| 42–57 | `notStudyingElsewhere` | `ALREADY_STUDYING` | нет живой записи ни в одном потоке |
| 59–… | `prerequisitePassed` | `PREREQUISITE_NOT_PASSED` | вердикт курса (D-65), несёт `moduleTitle` |
| 75–… | `streamHasSteps` | `NO_STEPS` | — |

Правила «ментор не может записаться в свой поток» **нет** — это D-DEBT-10. Текст из `conductor/debt/product.md:47–51`: «правила `enrollStudent` (`platform/domain/src/stream/student/student.rules.ts`) не запрещают ментору потока записаться в него студентом»; «Решение — запретить (Нурболат, 2026-11-27)»; «Погашает: трек контроллера `streams`»; «Критерий снятия: `enrollStudent` отказывает ментору потока (тест домена), отказ показан на экране записи. Кампания c2 мира `core-education` получает другого субъекта». Последний выданный ID реестра — `D-DEBT-10` (`conductor/debt/product.md:7`).

Роли/политики: `stream/stream.policy.ts` — `canCreate` (21), `isStreamMentor` (28), `isAdmin` (36), `isStreamStudent` (45), `hasIssuedStep` (54), `canManage` (78), `canReadContent` (87), `canReadStep` (97); `student/student.policy.ts` — `isSelf` (18), `isStreamMentor` (27), `isAdmin` (36), `canComplete` (62), `canMarkAbandoned` (66).

Секретные поля (`F.sensitive`): `stream/stream.state.ts:39` — `telegramGroupInvite`, `:47` — `enrollmentKey`; тест `stream/stream.sensitive.test.ts:8` («stream: места с персональными данными помечены F.sensitive»).

---

## 6. Образцы на `dmg-ui`

### 6.1 `platform/ui/src/courses/` (описание: сторис, экраны, уведомления)

```
courses/courses.ui-module.ts          # UiModuleDef: name 'courses' (:19), screens (:23), stories (:33), notifications (:39)
courses/browse-courses/browse-courses.story.ts
courses/browse-courses/{course,lesson,module,project,stage}-card.screen.ts
courses/shared/{browse-data,wish-data,wish-confirmed.notification}.ts
courses/answer-invite/{answer-invite.story,invite-data,stream-invite.screen,wish-invited.notification}.ts
courses/wish-course/{course-wish.screen,wish-course.story}.ts
courses/wish-module/{module-wish.screen,wish-module.story}.ts
```

Рядом — модули того же набора: `platform/ui/src/school/` (5 экранов + story), `platform/ui/src/peer-review/{read-scope-reviews,write-reviews,shared}/`.

### 6.2 `frontend/courses/logic` и `frontend/courses/chat`

```
frontend/courses/logic/package.json, tsconfig.json, src/index.ts
src/courses-codes.ts                  # реестр CodeLoaders (все экраны и уведомления модуля)
src/courses-catalog.test-kit.ts, courses-invites.test-kit.ts, courses-test-set.test-kit.ts, courses-wishes.test-kit.ts
src/browse-courses/{course,lesson,module,project,stage}-card.scode.ts + .scode.test.ts
src/answer-invite/{stream-invite.scode.ts, wish-invited.ncode.ts} + .test.ts
src/wish-course/course-wish.scode.ts; src/wish-module/module-wish.scode.ts
src/shared/{card-guard, catalog-title, course-program, courses-subject, list-place, module-rows, module-snapshot,
            published-catalog, target-wish(.types), visible, wish-confirmed.ncode}.ts (+ catalog-title.test.ts)
frontend/courses/chat/src/index.ts, courses-chat.views.ts
chat/src/{browse-courses/*.view.ts, answer-invite/*.view.ts, wish-course/course-wish.view.ts, wish-module/module-wish.view.ts}
chat/src/shared/{child-rows, counted-noun(.test), courses-crumbs, wish-confirmed.view}.ts
```

### 6.3 `frontend/peer-review/`

```
frontend/peer-review/logic/src/index.ts, peer-review-codes.ts,
  peer-review-campaigns.test-kit.ts, peer-review-test-set.test-kit.ts,
  read-scope-reviews/{review-cards.ts, review-received.ncode.ts, scope-reviews.scode.ts},
  write-reviews/{campaign-window(.types), mentor-invited.ncode, review-campaign.scode, review-guide.scode,
                 review-hub.scode, review-input.scode, subject-invited.ncode}
frontend/peer-review/chat/src/index.ts, public.ts, peer-review-chat.views.ts,
  read-scope-reviews/{review-received.view, scope-reviews.view}.ts,
  write-reviews/{mentor-invited.view, review-campaign.view, review-guide.types, review-guide.view,
                 review-hub.view, review-input.view, subject-invited.view}.ts,
  shared/{campaign-profiles(.types), review-card-text, review-options, review-texts, stream-fate-profile}.ts
```

### 6.4 Где подключаются набор и сборки

| Файл:строка | Что |
|---|---|
| `platform/ui/src/open-school-ui.set.ts:12–18` | `UiSetDef.define({name:'openSchoolUi', app: OpenSchoolAppDef, modules: [SchoolUiModuleDef, CoursesUiModuleDef, PeerReviewUiModuleDef]})` |
| `platform/ui/src/index.ts` | публичный вход `@u7-scl/ui`: все Def набора (`// gen:exports` в конце) |
| `runners/u7-bot/src/ui/open-school-bot.ui-app.ts:7–16,26,34–35` | `OpenSchoolUiSetDef` и сторис (в т.ч. `ReadScopeReviewsStoryDef`, `WriteReviewsStoryDef`) в `UiApp` |
| `runners/u7-bot/src/ui/open-school-bot-views.ts:4,23` | `AppChatViews.ofSet(OpenSchoolUiSetDef, [...])` — сборка представлений |
| `runners/u7-bot/src/ui/open-school-bot-codes.ts:4,23` | реестры кода по набору |
| `runners/u7-bot/src/ui/open-school-bot.ts:98–108` | `new Communities({app, community: OPEN_SCHOOL_COMMUNITY, messenger, dispatch, context, people, members, keys, handles})` |
| `runners/u7-bot/src/ui/open-school-bot.graph.ts:12,44` | тот же манифест в граф: `community: OPEN_SCHOOL_COMMUNITY` |
| `runners/u7-bot/src/ui/open-school-bot.community.ts:13–43` | `OPEN_SCHOOL_COMMUNITY: ChatCommunitySpec` — 3 сигнала (`joined`, `botAdded`, `left`), **реакций нет** |

Факт: `communities.start()` в раннере **не вызывается** (в `open-school-bot.ts` только `this.notifier.start()`), поэтому реакции сообщества сейчас не подписаны.

### 6.5 Пакет `dmg-ui` — что есть

| Сущность | Определение | Сигнатура (1 строка) |
|---|---|---|
| `Communities` | `node_modules/dmg-ui/packages/chat-ui/src/community/communities.ts:29` | `class Communities<U extends Identified>`, `constructor(spec: CommunitiesSpec<U>)`, `receive(signal: CommunitySignal): Promise<void>` (:88), `start(): () => void` (:96, повторный запуск — бросок) |
| `CommunitiesSpec` | `.../community/communities.types.ts:44–62` | `CommunityPorts & {app, community: ChatCommunitySpec, messenger, dispatch, context, requestIds?, limit?}` — **один** `community` на сборку |
| `CommunityPorts` | `.../community/communities.types.ts:22–32` | `{people, members, keys: (handle) => Promise<string\|undefined>, handles: (key) => Promise<string\|undefined>}` — маршрутизация по handle живёт здесь |
| `CommunityManifest` | `.../community/community-manifest.ts:23` | `class CommunityManifest { constructor(app: AnyUiAppDef, community: ChatCommunitySpec) }`, поля `signals`, `reactions`, `moduleOf(uc)` (:79) |
| `ChatSignalSpec` | `.../community/community.types.ts:15` | `{name, label, description, signal: CommunitySignalKind, uc, input: Record<string, 'community'\|'person'>, strangers?}` |
| `ChatReactionSpec` | `.../community/community.types.ts:33` | `{name, label, description, event, uc, input: Record<string,string>, operation: CommunityOperation, targets: ChatReactionTargets}` |
| `targets` | `.../community/community.types.ts:27–30` (тип), `:42` (поле) | `ChatReactionTargets = { community: string; person: string }` — поля **выхода** query UC (объект или элементы массива) |
| реакция `exclude` | `.../messenger/messenger.types.ts:84–88` | `CommunityOperation = 'exclude' \| 'invite' \| 'approve' \| 'inviteLink'`; `inviteLink` объявлена, но не исполняется (DEBT-UI-25) |
| исполнение `exclude` (Telegram) | `node_modules/dmg-ui/docs/guides/telegram-community.md:20` | `banChatMember` (`until_date` = сейчас + `EXCLUDE_BAN_SECONDS` 300 с) + сразу `unbanChatMember({only_if_banned:true})` |
| проверка манифестов | `.../community/community-manifest.ts:44–78` | имя — сегмент `GraphId` и без повторов; UC вне приложения, пустые `input`/`targets` — бросок |
| `F.sensitive` | `node_modules/dmg-core/src/kernel/fields/fields.ts:52–54` | `function sensitive<S extends v.GenericSchema>(schema: S)` → `v.pipe(schema, v.metadata({sensitive: true}))`; в `F` — строка 69 |
| правила сообщества в графе | `node_modules/dmg-ui/docs/reference/rules.md:96–97,123` | `CH-02` (точка входа у каждого входа), `CH-03` (сигнал/операция против возможностей мессенджера), `CH-01` (лимиты) |
| граф сообщества | `node_modules/dmg-ui/packages/chat-ui/src/graph/chat-graph-provider.ts:13,57,77,125–151,184` | `CommunityManifest` из `community` приложения; без `community` — пустые списки |

---

## 7. Правила с ID, применимые к треку

| ID | Одна строка сути | Файл:строка |
|---|---|---|
| CH-01 | Пример экрана и уведомления укладывается в лимиты мессенджера (текст, подпись варианта, число ссылок) | `node_modules/dmg-ui/docs/reference/rules.md:123` |
| CH-02 | У каждого входа беседы приложения есть точка входа | `node_modules/dmg-ui/docs/reference/rules.md:96` |
| CH-03 | Сигнал или реакция сообщества — только в приложении мессенджера, который их умеет (`signal`/`operation` против возможностей) | `node_modules/dmg-ui/docs/reference/rules.md:97` |
| UI-18 | Получатели уведомления заданы и согласованы с событием; `from: 'query'` — UC query и `system` в `callers` | `node_modules/dmg-ui/docs/reference/rules.md:52` |
| UI-26 | У поля с `F.sensitive` нет `examples` (пример виден в графе) | `node_modules/dmg-ui/docs/reference/rules.md:47` |
| UI-27 | Вид поля входа поддержан вводом человека (string/number/boolean/date/choice) | `node_modules/dmg-ui/docs/reference/rules.md:48` |
| UI-08 | Загрузка экрана и уведомление читают только query UC | `node_modules/dmg-ui/docs/reference/rules.md:35` |
| UI-09 | Действие вызывает только command UC | `node_modules/dmg-ui/docs/reference/rules.md:36` |
| UI-34 | Оболочка берёт код и представления модуля через `index.ts` | `node_modules/dmg-ui/docs/reference/rules.md:72` |
| UI-35 | Сторис включает только экраны своего модуля | `node_modules/dmg-ui/docs/reference/rules.md:27` |
| UI-36 | Цель исхода и ссылка уведомления в чужой модуль — только `start` его сторис | `node_modules/dmg-ui/docs/reference/rules.md:28` |
| ERR-07 | Некорректное поведение, которое не должно ронять операцию, не замалчивается; лог без данных человека | `node_modules/dmg-core/docs/reference/rules.md:116` |
| TST-08 | Польза на тест: набор минимален при полном покрытии; тесты затронутого модуля пересматриваются целиком | `node_modules/dmg-core/docs/reference/rules.md:150` |
| D-72 | Решение UI проектируется для каждого сценария: доменный API на фронте или готовый ответ бэка | `node_modules/dmg-core/docs/decisions.md:480` |
| D-OS-7 | Описание и код модуля фронта импортируют только `dmg-ui`/`dmg-core`/`valibot`; канал — `dmg-ui/chat-ui`; оболочка без старого UI и без `MdText`/`init(resolve)`/`!`/`AsyncLocalStorage` | `conductor/architecture/rules.md:30` |
| D-OS-8 | Пути к экрану и с него; уведомление — «знай» со ссылкой; ссылка на экран — команда `/link`, а не кнопка; без тупиков | `conductor/architecture/decisions.md:239` |
| ARC-08 | Раннеры-процессы — единицы `workspaces` под `runners/`; вызов операций — через приложение | `conductor/architecture/rules.md:26` |
| NM-01 | Имена и места файлов UI — `UiNamesLayout` (описание, код, канал `chat`, оболочка `{ui,bridge}`) | `conductor/architecture/rules.md:31` |
| DOM-18 | Story, экран и презентер решают вопросом `ReadonlyAr`/DQS или полями готового ответа | `node_modules/dmg-core/docs/reference/rules.md:82` |
| F-110 | **Определения не найдено**: ID упоминается только в трёх местах проекта как ссылка на «путь данных экранов» (`conductor/tracks/streams-dmg-ui_20261127/spec.md`, `conductor/roadmap/controllers-transition.md`, `conductor/roadmap.md`); в `node_modules/dmg-core`, `node_modules/dmg-ui` и `conductor/architecture` строки `F-110` нет | — |

---

## 8. Что не удалось определить

- **F-110** — определения нет ни в одном реестре правил (см. §7, последняя строка).
- **«11 импортёров тест-китов»** из spec/плана не подтверждается: прямых импортёров 9, косвенных (через реэкспорт `questionnaire-dmg.test-kit.ts`) 6. Откуда в spec число 11 — по коду не видно.
- Полные схемы `output` UC в таблице §5.2 даны по имени/первым полям: часть выходов — многострочные `v.pipe`/`v.object`, точное дерево полей в таблицу не сводилось.
- Версии пакетов на старте (`dmg-ui` 0.11.0, `dmg-core` 0.10.0) взяты из spec/`AGENTS.md`, не проверялись прогоном — это шаг «Базовая линия» Ф1.
