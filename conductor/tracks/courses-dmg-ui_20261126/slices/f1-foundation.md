# Бриф Ф1: основа — спайк уведомлений, UC «менторы курса», каркас `courses`

Трек — [spec.md](../spec.md), [plan.md](../plan.md) «Фаза 1». Режим: спайк по одному вопросу (а), дальше — «Стандарт». Черновик — `dmg-tech-lead` (Sonnet `high`, 2026-11-26), приёмка и решения — оркестратор (Opus): ключевые утверждения черновика сверены с кодом (маркер `gen`, `visible`, `callers` UC курса, формат получателей `query`, тесты `school` на `ofSet`).

## Решения приёмки

| # | Вопрос | Решение | Почему |
|---|---|---|---|
| П-1 | Маркеры `// gen:*` (Р-9) | Только `// gen:exports` в конце `platform/ui/src/index.ts`. Набор, приложение UI и сборки оболочки генератор не правит (печатает «Подключи …»): маркеры там были бы мёртвыми — подключение руками | `dmg-ui/packages/gen/src/ui-module-kind.ts:65`; Р-9 spec уточняется |
| П-2 | `callers` UC «менторы курса» | `['system']` | Потребитель один — получатели уведомления (`RecipientList`, `SystemCaller`); `user` добавится без поломки контракта, когда появится экран |
| П-3 | Тесты `school` на `ofSet` (4 файла `frontend/school/logic/src/explore-school/*.scode.test.ts`) падают от нового модуля в наборе (UI-06) | В Ф1: тесты `school` собирают свой набор из одного модуля с тем же именем `openSchoolUi` (в `school-facts.test-kit.ts`); строка TST-08 в `summary.md` — поведение не меняется. Образец для следующих модулей | Подключение `fe-courses` в тесты `school` связало бы фронт-модули |
| П-4 | Спайк (а) | Сузить до одного одноразового теста а1–а4; (б) — ответ из кода, спайк не нужен | Остальное известно чтением |
| П-5 | Исполнитель каркаса `gen` | Sonnet, а не flash `low` | Разделение `OpenSchoolBotCodes`, правка тестов `school`, проверка пустого модуля — суждение; строка в «Пилот ролей» |
| П-6 | Исполнитель UC | Как в плане — `dmg-domain-author` Opus | Р-3 spec (домен — Opus, слово Нурболата); черновик предлагал Sonnet |
| П-7 | `visible: true` у UC каталога, желаний, приглашения | Не в Ф1: шаг доменной роли в начале Ф3–Ф5 (agents.md §3, `dmg-ui-author` — после домена); риск — в плане | UI-12: экран читает только `visible` UC; сейчас `visible` — у `listStreams`, `getUsersByIds`, `listScopeReviews` |

| П-8 | Пустой каркас `courses` (п. 7 «Каркас», приёмка по факту запуска) | Каркас и подключение — первым шагом Ф3, вместе с первой сторис; в Ф1 — маркер и П-3 | Пустой модуль в наборе — UI-37 («вспомогательный, в него не ведёт ни один модуль»); пакеты `frontend/courses/*` без модуля в наборе — ARC-13. Запасной вариант п. 7 не проходит; каркас генератор воспроизводит |

Открытый вопрос В-1 — решён (ниже).

## Границы

- Домен: `platform/domain/src/stream/` и его тесты.
- Реализация: `backend/stream/src/stream/uc/`.
- Каркас фронта: `platform/ui/src/courses/`, `platform/ui/src/index.ts` (маркер и экспорт), `platform/ui/src/open-school-ui.set.ts`, `frontend/courses/{logic,chat}`, `runners/u7-bot/src/ui/open-school-bot-codes.ts`, `runners/u7-bot/package.json`, `bun.lock`.
- Тесты `school` (П-3): `frontend/school/logic/src/explore-school/school-facts.test-kit.ts` и четыре `*.scode.test.ts` — только сборка набора.
- Документ: `conductor/architecture/naming.md` (абзац «Маркеров `// gen:*` в существующих файлах нет» — теперь есть `// gen:exports` в `index.ts`, в наборе и оболочке по-прежнему нет, и это норма).
- Не трогать: модули `course`, `wish`, `user` и их контракты; `dependsOn`; `legacy-ui`, `controllers/**`; `data/`; пакеты `dmg-core`, `dmg-ui`.

## Спайк (а): `UiNotifier` в оболочке

**Известно чтением:**

- `UiNotifier<U>` — `dmg-ui/server` (`packages/core/src/server/ui-notifier.ts`), образец сборки — `packages/example/src/runners/tg-bot/example-bot.ts` (`notifier`, `start()`, отписка, `close()`).
- `UiNotifierSpec`: `app`, `codes: AppCodeLoaders`, `dispatch`, `callers: RecipientCallers`, `delivery: NotificationDelivery`, `observer`, `context`; `codes.app !== app` — бросок в конструкторе. `start()` подписывает `app.notifications`, возвращает отписку; повторный `start` бросает, отписка идемпотентна.
- `UiAppDef.notifications` — явный список: `NotificationDef` вписывается в `OpenSchoolBotUiAppDef` (`open-school-bot.ui-app.ts`).
- Порты уже есть в `OpenSchoolBot` (`open-school-bot.ts:36-67`): `dispatch` — `ApiAppDispatch(app.apiApp)`, `context` — `{ bus: app.eventBus, logger }`, `codes` — `OpenSchoolBotCodes.of(school)`, `observer`, `delivery` — `Conversations` (`implements NotificationDelivery`), `callers` — обёртка над `app.callers.resolve`.
- Доставка: `Conversations.deliver` берёт `peers(recipient)` (`conversations.ts:135-153`); нет собеседника — `noPeer`, без броска; повтор отсеян ключом `[notification, cause.eventId]` (`conversation-notices.ts:50`). `TelegramPeople.peerOf` даёт собеседника только `UserCaller`; `telegramId` в `UserState` обязателен, поэтому «ментор без Telegram» — получатель, не разрешившийся в пользователя.
- Получатели `from: 'query'`: UC вызывается от `SystemCaller`, выход — объект или массив объектов, берутся непустые строковые поля (`recipient-list.ts:81-93`). Следствие: выход UC «менторы курса» — массив `{ mentorId }`. UI-18: UC — query, `system` в `callers`, поля `input` есть в payload события.
- `reads` уведомления — от `Caller` получателя, UC — через `UcRoutes.forNotifications`.
- Место запуска: `main.ts` — `openSchoolBot.start()` сразу после `uiBundle.uiApp.start()` (:157), до `app.start()` (:161); отписка — в `OpenSchoolBot.close()` (:296). Тестовые миры вызывают `start()` сами (`tests/helpers/ui-chat-world.ts:102`, `tests/helpers/bridge-world.ts:309`, `open-school-bot-story.test.ts:46`, `open-school-community-story.test.ts:35`).
- В Ф1 боевой `start()` уведомителя не подключается: до Ф5 подписан старый `WishInviteStory` — приглашение удвоится.

**Что запускает спайк** — одноразовый тест `runners/u7-bot/tests/spike/notifier.spike.test.ts` (не коммитится, после вывода удаляется). Узел — как `OpenSchoolBot`, с подставными набором (`SchoolUiModuleDef` + модуль спайка с одним `NotificationDef` на `WishEvents.invited`, `recipients: { from: 'payload', fields: ['userId'] }`, `reads: []`, `data` из одного поля) и приложением (копия `OpenSchoolBotUiAppDef` с `notifications: [спайк]`), код — `CodeLoader.notification`, представление — `NotificationPresenter` (`dmg-ui/chat-ui`). Мир — `UiChatWorld` (`core-education`, `MemoryBotApi`); событие — реальной цепочкой, как в `tests/e2e/user-notify.e2e.test.ts:66-95`: желающий (tg 1002) — `createCourseWish`, ментор (tg 1004) — `createStream` на модуль курса.

| # | Запуск | «Да» | «Нет» |
|---|---|---|---|
| а1 | `start()`, затем цепочка | в чате желающего ровно одно сообщение, в `observer` — `notified` | 0 (шина оболочки не доносит событие) или 2 |
| а2 | повторный `start()`; событие после отписки; `close()` после отписки | бросок; сообщения нет; не падает | иначе |
| а3 | тот же конверт (`eventId`) повторно | сообщение по-прежнему одно | второе |
| а4 | событие с `userId`, которого нет | нет сообщения, нет броска | бросок |

а1 «нет» — стоп, эскалация (место подписки). Итог — раздел «Вывод спайка» ниже.

## (б) Права чтения от имени желающего — ответ из кода

- Прав хватает: `GetStreamUcDef`, `GetCourseUcDef`, `GetModuleUcDef` — `callers: ['user','guest']`, `allowAll` (`stream/stream/uc/get-stream.uc.ts:22-23`, `course/course/uc/get-course.uc.ts:17-18`, `course/module/uc/get-module.uc.ts:18-19`); `GetUsersByIdsUcDef` — `['guest','user','system']`, `allowAll`, `visible: true` (`user/user/uc/get-users-by-ids.uc.ts:21-25`). Старая `WishInviteStory` читала то же как гость (`wish-invite.story.ts:71-90,165-179`). `StreamView` отдаёт `requiresEnrollmentKey`, а не ключ.
- Профиль ментора — `GetUsersByIds` (прецедент — `school-reviews.screen.ts:69`); выход — полный `UserView` (`telegramId`, `roles`), `F.sensitive` прячет поля только в логах: схема `data` экрана и уведомления сужает до имени и ника (аудитору Ф5).
- Блокер — не права, а `visible` (П-7): для приглашения нужен `visible: true` у `getStream`, `getCourse`, `getModule` — Ф5.

## UC «менторы курса» (Р-10)

- Модуль `stream`, агрегат `StreamArDef`; связь `stream → course` уже есть (`stream.module.ts:34`), новых `dependsOn` нет.
- Def `ListCourseMentorsUcDef` (`name: 'listCourseMentors'`, `label: 'Менторы курса'`) — `platform/domain/src/stream/stream/uc/list-course-mentors.uc.ts`: `type: 'query'`, `callers: ['system']`, `policy: allowAll` (образец — `get-stream-presence.uc.ts`), `calls: [GetCoursesIncludingModuleUcDef]` (MAN-05, MAN-14; у вызываемого `callers: ['system']`), `errors: []`.
  - Input: `courseId` (`F.uuid`), `exceptUserId` (необязательный `F.uuid`).
  - Output: массив `{ mentorId }` (схема поля — из `StreamState`, D-39), без повторов.
- Реализация — `backend/stream/src/stream/uc/list-course-mentors.uc.ts`, образец структуры — `create-stream.uc.ts:30-60` (`fetch` и `this.call`): `load` — все потоки (все статусы, как «менторы, когда-либо ведшие потоки» старой сторис); `fetch` — по одному `GetCoursesIncludingModule({ moduleId, courseIds: [courseId] })` на различный `moduleId` (API-07); `execute` — `CourseMentorsDqs`, без ветвлений в UC (API-01).
- DQS `CourseMentorsDqs` — `platform/domain/src/stream/course-mentors.dqs.ts` (образец — `passed-modules.dqs.ts`), экспорт из `index.ts` модуля: `moduleIds()` — различные модули потоков; `mentorIds(includedModuleIds, exceptUserId?)` — различные менторы потоков с модулем из списка, кроме исключённого.
- `StreamAr.mentorId()` — метод-идентификатор (DOM-04; сейчас есть только `isMentoredBy` и `moduleId()`), тест в `stream.ar.test.ts`.
- Регистрация: `StreamModuleDef.useCases`, `streamMap.useCases` (`backend/stream/src/stream.module.ts`), экспорт Def в `contract.ts`, JSDoc числа UC модуля.
- Использование в Ф5: `recipients: { from: 'query', uc: ListCourseMentorsUcDef, input: { courseId: 'courseId', exceptUserId: 'userId' }, fields: ['mentorId'] }` — автор пропускается без правки `dmg-ui` (`NotificationCode.load` получателя не видит).
- Почему не `GetCourseByModuleUcDef`, как старая сторис: у него `callers: ['user','guest']`, через `this.call` от системы не вызвать (MAN-05); правка чужого контракта не нужна.
- Старая сборка получателей — `wish-confirmed.story.ts:75-108`: `ListStreams` как гость → `GetCourseByModule` на различный модуль (курс-хозяин — «первый в порядке файла», `get-course-by-module.uc.ts:5-8`) → менторы потоков курса → профили; автор и ментор без `telegramId` пропускались.

## Каркас `courses` (Р-9, П-1)

1. `// gen:exports` — в конец `platform/ui/src/index.ts`.
2. `bun run gen ui-module courses runners/u7-bot` (dry-run) — сверить с перечнем; затем `--write`; `bun install`; `bunx biome check --write`.
3. Создаст: `platform/ui/src/courses/courses.ui-module.ts` (`CoursesUiModuleDef`, `TODO` в `label`/`description`, пустые `screens`/`stories`/`notifications` с маркерами); `frontend/courses/logic/{package.json,tsconfig.json,src/index.ts,src/courses-codes.ts}` (реестр `coursesCodes`); `frontend/courses/chat/{…,src/courses-chat.views.ts}` (`coursesChatViews`); экспорт в `index.ts` по маркеру; `@u7-scl/fe-courses`, `@u7-scl/fe-courses-chat` в `runners/u7-bot/package.json`.
4. Руками: `label`/`description` (UI-13); `scripts` `lint`/`tslint`/`format`/`check` в обоих `package.json` по образцу `frontend/school/*`, зависимости — по импортам (ARC-14); `CoursesUiModuleDef` — в `modules` набора; `OpenSchoolBotCodes`: модули приложения (`of`) и модули набора (`ofSet`) раздельно, `coursesCodes()` — только в `ofSet` (`AppCodeLoaders.of` отвергает реестр модуля вне приложения, `ofSet` требует реестр у каждого модуля набора — `module-registries.ts:32,69`); `openSchoolBotViews` и `OpenSchoolBotUiAppDef` — без изменений; тесты `school` — П-3.
5. Реестр `coursesCodes` — функция, как сгенерирован: данных сборки у `courses` нет (класс `<M>Codes.of` — только модулю с данными сборки, `naming.md`).
6. Парные `*.scode.test.ts` в Ф1 не пишутся: модуль пуст, состав проверяют `arch:check` и граф (TST-09); с экранами — Ф3 (`gen` → red `dmg-test-designer` → реализация).
7. Запасной вариант: если `arch:check` отвергнет пустой модуль в наборе, не используемый приложением, — каркас создан, подключение к набору и `ofSet` — в Ф3 с первой сторис; решает приёмка по факту запуска.

## Шаги

1. `dmg-test-designer` (Sonnet): red — `course-mentors.dqs.test.ts` (различные менторы; поток чужого курса не попадает; `exceptUserId`; пусто); `backend/stream/src/stream/uc/list-course-mentors.uc.test.ts` (стенд `makeEnv`, `stream-uc.fixture.ts`, `StubFacade(CourseModuleDef).answer(GetCoursesIncludingModuleUcDef, …)`: без повторов; модуль другого курса не попадает; `exceptUserId`; нет потоков — `[]`; ошибка фасада — ответ UC; не-`system` — `UNAUTHORIZED`; фасад — по одному вызову на различный модуль); `stream.ar.test.ts` — `mentorId()`; `stream.module.student.test.ts:20-45` — `+ 'listCourseMentors'`, «21 UC» → 22.
2. `dmg-domain-author` (Opus): Def, `mentorId()`, DQS, реализация, регистрация. Гейт, коммит.
3. Спайк (а) — оркестратор или `dmg-tech-lead`, на копии; вывод — сюда; файл спайка удалить.
4. Каркас — Sonnet (П-5), с П-3 и правкой `naming.md`. Гейт, коммит.
5. Ревью Ф1 — `dmg-reviewer` (Opus).

## Было → станет

| Было | Станет |
|---|---|
| `stream` — 21 UC | 22: `+ listCourseMentors` |
| `StreamAr`: `isMentoredBy`, `moduleId()` | `+ mentorId()` |
| Менторов курса собирает `WishConfirmedStory` (`ListStreams` + `GetCourseByModule`) | UC `listCourseMentors` + `CourseMentorsDqs`; сторис живёт до Ф5 |
| Набор `openSchoolUi` — `[school]` | `[school, courses]`, `courses` пуст |
| `OpenSchoolBotCodes.modules()` общий для `of` и `ofSet` | раздельно |
| `platform/ui/src/index.ts` без маркеров | `// gen:exports` |
| Тесты `school` собирают реестр полного набора | свой набор из одного модуля `school` |

Видимое поведение в Ф1 не меняется.

## Сохраняемое поведение

- `WishConfirmedStory` (получатели, пропуск автора, молчаливый пропуск при сбоях) — до Ф5; в Ф5 пропуск автора — `exceptUserId`, недоступные курс и профиль — `load` уведомления.
- `scripts/open-school.graph.test.ts` проверяет перечисленные узлы, не число — новый модуль его не ломает; `open-school-bot-views.test.ts:17`, `open-school-bot.preview.test.ts:35` подхватят `courses` через `ofSet`.

## Критерии приёмки Ф1

1. «Вывод спайка» заполнен (а1–а4), файла спайка в дереве нет.
2. Тесты UC, DQS, `mentorId()` зелёные; `stream.module.student.test.ts` обновлён; `dmg:check` зелёный.
3. `grep -rn listCourseMentors platform backend runners` — только Def, реализация, тесты, регистрация; `dependsOn` без изменений.
4. `CoursesUiModuleDef` в наборе, `coursesCodes()` — в `ofSet`, не в `of`; `// gen:exports` на месте; `@u7-scl/fe-courses*` в `runners/u7-bot/package.json` (или запасной вариант п. 7 каркаса с записью).
5. `check`, `arch:check`, `graph` зелёные; прирост графа от 195 узлов / 252 рёбер объяснён.
6. `CI=true bun test`: 0 падений; прирост — только новые тесты.
7. `TODO:` в `platform/ui/src/courses`, `frontend/courses` нет.

## Правила

`MAN-05`, `MAN-11`, `MAN-14`, `MAN-16`, `API-01`, `API-05`, `API-07`, `DOM-04`, `DOM-07`, `DOM-15`, `ERR-02`, `TST-03`, `TST-08`, `TST-09`, `CODE-04` (`dmg-core`); `ARC-14`, `ARC-15`, `ARC-16`; `UI-06`, `UI-12`, `UI-13`, `UI-18`, `NM-01` (`dmg-ui`).

## Риски

- а1 «нет» — причина в шине оболочки; вероятность низкая (те же `bus` и `logger` у `UiServer` и `Communities`).
- `F.sensitive`-поля `invited` (`telegramId` в payload) — не класть в схему `data` уведомления (аудитору Ф5).
- `visible` (П-7): если выставление `visible: true` у чужих UC потребует правки Policy — эскалация.

## Открытые вопросы

- **В-1 — решено: принять (Нурболат, 2026-11-26).** Строка «было → стало» — в `summary.md` (Ф5/Ф7). Модуль, общий для нескольких курсов. Сейчас уведомление «желание подтверждено» получают менторы потоков, чей модуль принадлежит курсу как *первому* курсу модуля в файле (`GetCourseByModule`). Новый UC берёт потоки модулей, *входящих* в курс (`GetCoursesIncludingModule`, в том числе «исторически»). Разница — только у общих модулей: менторы такого модуля будут узнавать о желаниях по каждому курсу, где он есть, а не только по «первому». Рекомендация — принять: это точнее «менторы курса»; строка «было → стало» в `summary.md`. Альтернатива — повторить старое правило «первый курс» (нужен `system`-вызов `GetCourseByModule` — правка чужого контракта).

## Вывод спайка

Запуск 2026-11-26 (оркестратор, Opus): одноразовый `runners/u7-bot/tests/spike/notifier.spike.test.ts`, 4 pass, файл удалён. Узел — порты как у `OpenSchoolBot` (`ApiAppDispatch`, `{ bus: app.eventBus, logger }`, `TelegramPeople`, `Conversations` как `delivery`), набор `[SchoolUiModuleDef, spike]`, приложение с `notifications: [spike]`, `AppCodeLoaders.of(app, [SchoolCodes.of(TEST_SCHOOL), spikeCodes])`.

| # | Итог |
|---|---|
| а1 | **да**: `createCourseWish` (tg 1002) → `createStream` (tg 1004) → ровно одно сообщение в чате желающего, в `observer` — `notified`. Шина `createTestApp` (та же, что у боевой сборки) доносит событие ER до уведомителя |
| а2 | **да**: повторный `start()` бросает; отписка идемпотентна; событие после отписки — без сообщения; `close()` бесед после отписки не падает |
| а3 | **да**: тот же конверт повторно — сообщение одно (отсев `Conversations` по `[notification, eventId]`) |
| а4 | **да**: `userId` без пользователя — нет вызовов Bot API, нет броска |

Выводы для Ф5:

- Подписка — `UiNotifier.start()` на `app.eventBus` в `OpenSchoolBot` по образцу `ExampleBot` (`start()` / отписка в `close()`), место запуска в `main.ts` — до `app.start()`; эскалации нет.
- `observer` пишет `notified`, когда уведомление **передано** `delivery`, а не доставлено: при повторе (а3) и без собеседника (а4) запись `notified` есть, сообщения нет. Тесты Ф5 проверяют доставку по чату `MemoryBotApi`, а не по `notified`.
- Неизвестный `uuid` `app.callers.resolve` разрешает не в `UserCaller` — `TelegramPeople.peerOf` даёт `undefined`, `Conversations` молча пропускает (`noPeer`); «ментор без Telegram» в Ф5 — тот же путь.
- Тип `Conversations<U>` и `UiNotifier<U>` — один `U` (`Identified`), как в `OpenSchoolBot`.

## Отчёты

**`dmg-test-designer` (Sonnet), шаг 1 — red.** DQS: `moduleIds` без повторов и пусто; `mentorIds` — различные, чужой модуль не попадает, `exceptUserId` исключает и не мешает, пусто (нет модулей, нет потоков, единственный исключён). UC: без повторов (статусы, два модуля), чужой курс, `exceptUserId`, нет потоков — `[]` без фасада, фасад раз на различный модуль, ошибка фасада — ответ, `mentor` — `UNAUTHORIZED` (`{ callerKind: 'user' }`), Def. `StreamAr.mentorId` — два теста; состав модуля — 22 UC. Red: 5 падений по отсутствию кода. ≈53k токенов, 1 мин.

**`dmg-domain-author` (Opus), шаг 2.** `mentorId()`, `CourseMentorsDqs` (порядок — первое вхождение), Def и `ListCourseMentorsUc` (`load` — `findAll`, `fetch` — последовательный `getCoursesIncludingModule`, первый отказ — ответ, D-58), регистрация, JSDoc «поток — 14 UC». Отступления: в red-тесте UC код-пробка `COURSE_UNAVAILABLE` (`kind: 'unavailable'` нет в `ERROR_KINDS`) заменён на `CoreErrors.SERVER_INTERNAL` по образцу `create-module-wish.uc.test.ts:156`; `call.input` приведён к `{ moduleId }` (тип `unknown`). Субъект UC — `Identified`: с `StreamUser` `SystemCaller` не приводится к `Caller<StreamUser>`. TST-08: удалений нет. `check` — 3701 pass. ≈84k токенов, 6 мин.

**Гейт (оркестратор).** Красный в `frontend/school/chat`, `platform/ui`: пакеты без тестов, `bun test` — код 1 (K-20261028-pswm); любой срез домена задевает их как зависимые. Решение: `bun test --pass-with-no-tests` в `check` обоих (`bc6a2b617`); то же — пакетам `frontend/courses/*` каркаса. Разовая гонка кеша миров `/tmp/u7-test-worlds-cache` в `runners/u7-bot` при первом прогоне гейта — при повторе зелёный.

**`dmg-ui-author` (Sonnet), шаг 4 — каркас: эскалация.** `gen` dry-run совпал с перечнем п. 3, `--write`, доводка п. 4 и П-3 сделаны; `arch:check` красный: UI-37 (пустой модуль в наборе), запасной п. 7 — ARC-13 (каталог `frontend/courses` без модуля набора). Решение приёмки — П-8: каркас откатан (файлы `frontend/courses`, `platform/ui/src/courses`, набор, `OpenSchoolBotCodes`, зависимости `runners/u7-bot`), в коммите `f3dbe8ff6` — маркер `// gen:exports`, `SchoolTestSet` (П-3) и `naming.md`. Граф: 196 / 254 (было 195 / 252) — узел UC `listCourseMentors` и два ребра. Замечание к роли: агент запускал `git checkout -p` (stdin пуст, без последствий) — деструктивный git без спроса запрещён (AGENTS.md); ≈60k токенов, 2 мин.

TST-08 (П-3): четыре `explore-school/*.scode.test.ts` защищали поведение кода экранов `school` — покрыто ими же на наборе `SchoolTestSet`; удалений нет.

**`dmg-reviewer` (Opus), ревью Ф1.** Без blocker; error: API-01 — `fetch` UC отбирал модули по `courseId` (толкование ответа курса — домену, DQS принимает `courseId` и ответы; корень — подпись `mentorIds(includedModuleIds, …)` в брифе); CODE-04 — ссылки `Р-10` на требование трека в комментариях; TST-09 — тавтология Def в тесте UC, два теста геттера `mentorId()` (корень — шаг 1 брифа заказал тест геттера); TST-08 — шесть из девяти тестов DQS без нового класса входа. warn: `D-58` в шапку JSDoc, тест «нет потоков» UC, имя сквозного теста, `SchoolTestSet` — имя и приложение из `OpenSchoolUiSetDef`, свой файл. В порядке: субъект `Identified` (`allowAll`, прецедент `GetStreamPresenceUc`), выход для `from: 'query'` (UI-18), MAN-05/14, API-07, DOM-04/07, регистрация. Вне границ — ссылки `ФР-N` в комментариях `platform/domain/src/peer-review/**` (CODE-04) → долг. ≈105k токенов, 4 мин. Все error и warn, кроме `as never` в тесте отказа (прецедент), — автору.

**Правки по ревью (`dmg-domain-author` Opus) — `fa401e940`.** Все error и warn закрыты: `CourseMentorsDqs.mentorIds(courseId, answers, exceptUserId)` и тип `ModuleCourses` (`course-mentors.types.ts`), `fetch` отдаёт ответы как есть; без `Р-10`; удалено 10 тестов (таблица — `summary.md`); `SchoolTestSet` — `school-test-set.test-kit.ts`. Повторное ревью: закрыто, новых нет; по C-DEBT-62 — признак дополнен `Р-N`, `runners/**` вне Корня названо. `check` — 3690 pass (было 3701: −10 удалённых, −1 перенесён в сквозной).
