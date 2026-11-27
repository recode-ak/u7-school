# Бриф Ф5: уведомления о желаниях и экран приглашения на `dmg-ui`

Трек — [spec.md](../spec.md) (Р-4, Р-7, ФР-5, ФР-10), [plan.md](../plan.md) «Фаза 5». Режим — «Стандарт»: первое уведомление проекта, доставка и получатели. Бриф — оркестратор (Opus `high`), 2026-11-27, по выводу спайка Ф1 ([f1-foundation.md](./f1-foundation.md) «Вывод спайка», «UC „менторы курса“»). Сверено с кодом: `wish-invite.story.ts`, `wish-confirmed.story.ts` и их тесты, `WishEvents`, `WishAr.invite`, `OpenSchoolBot`, `UiChatWorld`, `BridgeWorld`, `LegacyExits`, `UpdateRoutes`, `ConversationNotices`, `NotificationPresenter`, образец `ExampleBot` и `taskAssigned` пакета, правила UI-06, UI-07, UI-12, UI-18, UI-36, CH-01.

## Решения брифа

| # | Вопрос | Решение | Почему |
|---|---|---|---|
| П-1 | Состав | Два уведомления и одна сторис. `wishInvited` (приглашение желающему, ссылка — экран приглашения) и `wishConfirmed` (менторам, без ссылок); сторис `answerInvite` «Приглашение на поток» с экраном `streamInvite` | Р-4, Р-7, ФР-5. Свой исход (выход «Записаться») и свой вход (ссылка уведомления) — признаки отдельной сторис (`controller-to-dmg-ui.md` §2); к желанию экран не добавить: у сторис желания другая цель |
| П-2 | Что в тексте приглашения | Только факт: цель желания и поток («знай», D-OS-8). Дата старта, ментор, ключ набора и действия — на экране приглашения | Представление уведомления получает только `data` (`NotificationPresenter.text(data)`): пояса места у него нет, дату в зоне человека пишет только экран (`context.timeZone`, D-90). Данные экрана свежие при открытии |
| П-3 | Адрес экрана приглашения | `params { streamId, kind: 'course' \| 'module', targetId }` — строгий объект, все поля обязательны | Цель нужна для перехода «Отменить желание» и заголовка; пара «вид + id» не даёт невалидных сочетаний (два id, ни одного) — нет мёртвой ветки в `load`. Секретов нет (ссылку можно отдать `/link`) |
| П-4 | «Отменить желание» | Переход без UC: `to: [CourseWishScreenDef, ModuleWishScreenDef]` по `kind`, `leads: [WishCourseStoryDef, WishModuleStoryDef]`; доступно, только если активное желание можно отменить — `TargetWish.of(…).canCancel` (`TargetWish.cancel`), иначе скрыто | Запись отмены — у сторис-владельца желания (Ф3, Ф4 П-6). Цена — нажатие больше, чем в старом (строка «было → станет»). Без активного желания (уже отменено, реализовано, чужой открыл по `/link`) кнопки нет |
| П-5 | «📝 Записаться» | Выход `enroll` с `data: { streamId }` (путь 4); доступен при `isEnrolling` ответа `getStream` (вопрос домена, D-72), иначе — `Availability.disabled(«Набор на поток закрыт»)`. Ключ набора проверяет запись старого механизма | Р-7. Экран открывают и позже (ссылка живёт): без признака кнопка вела бы в отказ. Приёмник выхода — `LegacyExits` Ф6; в Ф5 неизвестный выход ведёт «в начало» (хаб) — промежуточное состояние без выпуска |
| П-6 | Выходы и исходы `answerInvite` | `enroll` и `mainMenu` (↩️ Главное меню, без данных) | Без тупиков (D-OS-8), как у экранов Ф3–Ф4 |
| П-7 | Получатели | `wishInvited` — `{ from: 'payload', fields: ['userId'] }`; `wishConfirmed` — `{ from: 'query', uc: ListCourseMentorsUcDef, input: { courseId: 'courseId', exceptUserId: 'userId' }, fields: ['mentorId'] }` | Вывод спайка Ф1: автор пропускается в UC, ментор без Telegram — `noPeer` у `Conversations` (молча). `telegramId` из payload не используется: собеседника даёт `peers` |
| П-8 | Чтения уведомлений (от имени получателя) | `wishInvited`: `getStream` + `getCourse` или `getModule` по `targetKind`; `wishConfirmed`: `getUsersByIds` (автор) + `getCourse`. Любой отказ чтения — `err` из `load`: уведомления нет | Права — у каждого получателя (Ф1, (б)). Старое при недоступном курсе слало id вместо названия — не переносится (строка «было → станет») |
| П-9 | Чтения экрана | `getStream`, `getCourse` или `getModule`, `getUsersByIds` (ментор потока), `listUserWishes`. Отказ `getStream`, цели или `listUserWishes` — `err` (вид отказа канала). Отказ или пустой ответ `getUsersByIds` — строки «Ментор» нет | Профиль ментора необязателен, как в старом; схема `data` — имя и ник, без `telegramId` (Ф1, аудитору) |
| П-10 | Видимость UC | Шаг доменной роли: `visible: true` у `getStream`. `getCourse`, `getModule`, `getUsersByIds`, `listUserWishes` — уже. Policy и `callers` не меняются. `listCourseMentors` — получатели, не `reads`: `visible` не нужен (UI-12 смотрит `reads` и `invokes`, UI-18 требует `system` — есть). В одном коммите с экраном (UI-11, урок Ф3) | Признак без правки Policy — эскалации нет (риск плана) |
| П-11 | Состав приложения `openSchoolBot` | `stories: [ExploreSchoolStoryDef, AnswerInviteStoryDef, WishCourseStoryDef, WishModuleStoryDef]`, `notifications: [WishInvitedNotificationDef, WishConfirmedNotificationDef]`. Каталог (`browseCourses`) — нет (вход — Ф6) | UI-07: экран приглашения достижим ссылкой, экраны желаний — переходом; без сторис желания в приложении исполнитель уберёт переход из вида (D-UI-95). Выходы `wishCourse` / `wishModule` в Ф5 ведут «в начало», приёмник — Ф6 |
| П-12 | Сборки оболочки | `courses` становится модулем приложения: `coursesCodes()` — в `OpenSchoolBotCodes.modules` (общий для `of` и `ofSet`), `coursesChatViews` — в `OpenSchoolBotViews.of` | UI-06: модули приложения — хозяева его сторис и уведомлений |
| П-13 | Подписка | `UiNotifier` в `OpenSchoolBot` по образцу `ExampleBot`: создаётся в конструкторе (`app: OpenSchoolBotUiAppDef`, те же `codes`, `dispatch`, `context`, `observer`, `delivery: this.conversations`, `callers` — обёртка `app.callers.resolve`); `start()` — подписка, повторный вызов ничего не делает; `close()` — отписка, затем беседы. `main.ts` — `openSchoolBot.start()` до `app.start()` (рядом с `uiBundle.uiApp.start()`); `UiChatWorld` и `BridgeWorld` вызывают `start()` при сборке | Вывод спайка Ф1; без `start()` в мирах тесты не видят уведомлений |
| П-14 | Старые сторис | Удаляются в той же фазе: `wish-invite.story.ts`, `wish-confirmed.story.ts`, их тесты, регистрация в `CoursesController` (`controller.ts`, `controller.test.ts`), JSDoc с ними в `controllers/streams/controller.ts`. `Routes.course.cancelWish*` и экраны W05 / W05-M живут до Ф7 (их зовут кнопки прошлых приглашений) | Р-4: иначе приглашение придёт дважды; «без тупиков» для прошлых сообщений |
| П-15 | Место файлов | `platform/ui/src/courses/answer-invite/`: `answer-invite.story.ts`, `stream-invite.screen.ts`, `wish-invited.notification.ts`; `platform/ui/src/courses/shared/wish-confirmed.notification.ts` (у уведомления менторам нет сторис). Код и представления — те же пути в `frontend/courses/{logic,chat}` | `naming.md` пакета: уведомление — папка сторис или `shared/` |

## Границы

- Домен (шаг 0): `platform/domain/src/stream/stream/uc/get-stream.uc.ts` — признак `visible`.
- Описание: `platform/ui/src/courses/answer-invite/`, `platform/ui/src/courses/shared/wish-confirmed.notification.ts` (и схема данных приглашения в `shared/`, если её делят экран и уведомление), `courses.ui-module.ts`, `platform/ui/src/index.ts` (маркер `// gen:exports`).
- Код: `frontend/courses/logic/src/answer-invite/{stream-invite.scode.ts,wish-invited.ncode.ts}`, `frontend/courses/logic/src/shared/wish-confirmed.ncode.ts`, реестр `coursesCodes()`; `TargetWish` — без правок.
- Представления: `frontend/courses/chat/src/answer-invite/{stream-invite.view.ts,wish-invited.view.ts}`, `frontend/courses/chat/src/shared/wish-confirmed.view.ts`, реестр `coursesChatViews`.
- Оболочка: `runners/u7-bot/src/ui/{open-school-bot.ui-app.ts,open-school-bot.ts,open-school-bot-codes.ts,open-school-bot-views.ts}` и их тесты, `runners/u7-bot/src/main.ts`, `runners/u7-bot/tests/helpers/{ui-chat-world.ts,bridge-world.ts}`.
- Удаление (П-14): `runners/u7-bot/src/controllers/courses/stories/wish-{invite,confirmed}.story{,.test}.ts`, `controllers/courses/controller{,.test}.ts`, JSDoc `controllers/streams/controller.ts`; e2e — `tests/e2e/wish-questionnaire.e2e.test.ts` (P7-56, P7-62, приглашения в P7-60), `tests/e2e/user-notify.e2e.test.ts` (первый тест) — по TST-08 (шаг 4).
- Не трогать: `LegacyExits` и `LEGACY_EXIT_CODES` (Ф6), `Routes.course.*`, экраны W05 и `CoursesController` кроме регистрации сторис, Policy и `callers` UC, ER `invite-wishers` / `confirm-wish`, `data/`, пакеты `dmg-core` / `dmg-ui`.

## Def

Тексты — черновик; окончательные — по снимкам и CH-01, без смены смысла.

**`WishInvitedNotificationDef`** (`wishInvited`, «Открылся набор»): `event: WishEvents.invited`; получатели и чтения — П-7, П-8; `data`: `kind` (`course` | `module`), `title` (цель), `stream` (название потока); `links: () => [StreamInviteScreenDef]`; код `links(data, payload)` — `StreamInviteScreenDef.at({ streamId, kind, targetId })` из payload; `examples`: `course`, `module`.

**`WishConfirmedNotificationDef`** (`wishConfirmed`, «Желание подтверждено»): `event: WishEvents.confirmed`; получатели и чтения — П-7, П-8; `data`: `name` (автор), `course` (название); ссылок нет; `examples`: `sample`.

**`StreamInviteScreenDef`** (`streamInvite`, «Приглашение на поток»): `params` — П-3; `reads: [GetStreamUcDef, GetCourseUcDef, GetModuleUcDef, GetUsersByIdsUcDef, ListUserWishesUcDef]`; `data`: `kind`, `title` (цель), `stream` — название, старт (`Timestamp`), `requiresEnrollmentKey`, `isEnrolling`; `mentor` необязателен — имя, ник необязателен; `canCancel`; `actions`: `enroll` (📝 Записаться → выход), `cancelWish` (🗑️ Отменить желание, `to` — П-4), `mainMenu` (↩️ Главное меню → выход); доступность `cancelWish` — `TargetWish.cancel`, `enroll` — П-5; `exits`: `enroll` (`data: { streamId }`), `mainMenu`; `hint` у экрана и действий (UI-13); `examples`: `course` (ключ нужен, ментор с ником), `module` (свободная запись, ментор без ника), `noMentor` (профиля нет, отмены нет), `closed` (набор закрыт — «Записаться» отключено).

**`AnswerInviteStoryDef`** (`answerInvite`, `callers: ['user']`, `goal`: «чтобы записаться на поток, на который открыт набор»): `start` и `screens` — `StreamInviteScreenDef`; `outcomes`: `enroll`, `mainMenu`; `leads: [WishCourseStoryDef, WishModuleStoryDef]`.

**`CoursesUiModuleDef`**: `+ StreamInviteScreenDef`, `+ AnswerInviteStoryDef`, `notifications: [WishInvitedNotificationDef, WishConfirmedNotificationDef]`; `description` — с приглашением и уведомлениями.

| Вид | Текст (черновик) |
|---|---|
| `wishInvited`, курс | 📣 Открылся набор на курс «{title}», который ты хочешь пройти. Поток «{stream}». |
| `wishInvited`, модуль | 📣 Открылся набор на модуль «{title}», который ты хочешь пройти. Поток «{stream}». |
| `wishConfirmed` | 📗 {name}: желание пройти курс «{course}» подтверждено анкетой. |
| `streamInvite` | **📣 Набор на курс / модуль «{title}»** · 📚 Поток: «{stream}» · 📅 Старт: {дата}, {время} (зона места, `LocalZone`) · 👤 Ментор: {имя} (t.me/{ник}) — строки нет без профиля · 🔑 Для записи нужен ключ — его выдаёт ментор. / Запись свободная. |

## Было → станет

| Было (`WishInviteStory`, `WishConfirmedStory`) | Станет | Вид |
|---|---|---|
| Приглашение — карточка: курс, поток, дата, ментор, путь записи «/start → 🏫 Школа → …», кнопки «📝 Записаться», «🗑️ Отменить желание» | Уведомление — факт и поток, кнопка-ссылка «Приглашение на поток»; дата, ментор, ключ и действия — на экране, данные свежие при открытии | D-OS-8, П-2 |
| «🗑️ Отменить желание» → подтверждение W05 → итог (2 нажатия) | Ссылка → «🗑️ Отменить желание» → экран желания → «🗑️ Отменить желание» с подтверждением (на нажатие больше); без активного желания кнопки нет | П-4 |
| «📝 Записаться» в сообщении → запись старого | Ссылка → «📝 Записаться» → выход с `streamId` (приёмник — Ф6) | Р-7, путь 4 |
| Ментор без ника — экспериментальная ссылка `tg://user?id` | Только имя: `telegramId` в данные не идёт | Ф1, безопасность |
| Курс или модуль приглашения недоступен — название заменял id | Уведомления нет (отказ `load`) | П-8 |
| Подтверждение желания: «📗 *Имя* подтвердил желание проходить курс *Курс*» | «📗 Имя: желание пройти курс «Курс» подтверждено анкетой.»; курс недоступен — уведомления нет; автор без профиля — уведомление без имени | текст (Р-2), П-8 |
| Менторы — потоки модулей «первого курса модуля» | Потоки модулей, входящих в курс (В-1 Ф1) | В-1, `summary.md` |
| Карточка — старым сообщением канала `invite` вне беседы `dmg-ui` | Сообщение беседы `dmg-ui`; повтор события отсеян (`[уведомление, eventId]`) | Р-4 |

## Шаги

0. **Домен** (оркестратор, Opus — однострочный признак, отдельного агента не нужно): `visible: true` у `getStream` (П-10). Не коммитится отдельно (UI-11).
1. **Описание** (`dmg-ui-author`, Sonnet): `gen story courses answer-invite stream-invite`, `gen notification courses answer-invite wish-invited`, `gen notification courses shared wish-confirmed` (dry-run → сверка → `--write`); Def по разделу «Def» с примерами; модуль; приложение и сборки оболочки (П-11, П-12); заглушки кода — от генератора. Без кода экранов, уведомлений и представлений. Не коммитится.
2. **Red** (`dmg-test-designer`, Sonnet `high`). Минимум по TST-08 / TST-09: одна ветка поведения — один тест; транзит рантайма (переход по `to`, вид отказа, `hidden` вне вида) — уже покрыт в модуле, не повторять.
   - Экран (`RuntimeKit`, `CoursesTestSet`): данные курса и модуля (вид, цель, поток, ментор); без профиля ментора — без `mentor`; `cancelWish` доступен при `canCancel` и ведёт на экран желания своей цели; скрыт без активного желания; `enroll` → выход с `{ streamId }`; набор закрыт — `enroll` отключено с причиной; отказ `getStream` → отказ экрана.
   - Уведомления (тест кода `.ncode` или сквозной — выбор по TST-09): `wishInvited` — данные курса и модуля, ссылка на адрес из payload, отказ `getStream` — нет уведомления; `wishConfirmed` — данные, отказ чтения автора — нет уведомления.
   - Сквозные (`UiChatWorld`, `core-education`): цепочка «желание → поток» (`createCourseWish` → `createStream`, как спайк а1) — одно сообщение в чате желающего, нажатие ссылки открывает экран приглашения; `WishEvents.confirmed` — по сообщению каждому ментору курса, автору — нет (ментор без Telegram — тот же путь `noPeer`, отдельный тест — только если мир даёт такого ментора без затрат); тот же конверт дважды — одно сообщение.
   - Двойная доставка (`BridgeWorld` — оба механизма, как боевой `main.ts`): открытие набора — в чат желающего ровно одно приглашение.
   - Отчёт: список сценариев, red — падения по отсутствию кода.
3. **Реализация** (`dmg-ui-author`, Sonnet): код экрана и двух уведомлений, представления, `UiNotifier` в `OpenSchoolBot` (П-13), `main.ts`, миры; снимки (`ExamplePreview`, первый прогон без `CI`, bun 1.4.4 — `bun test -u`), CH-01. Гейт.
4. **Удаление старого** (flash `low`, П-14): файлы, регистрация, JSDoc; e2e: P7-56, P7-62 и проверки приглашений P7-60 (`wish-questionnaire.e2e`), первый тест `user-notify.e2e` — удалить, если поведение покрыто шагом 2 или тестами ER `invite-wishers` (`backend/wish/src/wish/er/invite-wishers.er.test.ts`); каждое — строкой таблицы TST-08 в `summary.md` («что защищал → где покрыто»). Пробел — не удалять, вернуть оркестратору. Гейт → `check` → один коммит с шагами 0–3.
5. **Ревью** (`dmg-reviewer`, Opus `high`): получатели и права чтения, схема `data` без чувствительного, подписка и отписка, удаление (одна подписка на событие), тексты и CH-01, число тестов (TST-08).

## Критерии приёмки Ф5

1. Сквозные шага 2 зелёные: приглашение — одно, ссылка открывает экран; менторы получают, автор — нет.
2. `grep -rE "WishInviteStory|WishConfirmedStory" runners/` пуст; на `WishEvents.invited` и `confirmed` — по одному подписчику UI (`wishInvited`, `wishConfirmed`).
3. Снимки обоих уведомлений и всех примеров экрана; CH-01 зелёный.
4. `check`, `arch:check` (UI-06, UI-07, UI-12, UI-18, UI-36), `dmg:check`, `graph` зелёные; прирост графа объяснён (сторис, экран, два уведомления, рёбра `reads` / `links` / `leads`, состав приложения).
5. Таблица TST-08 удалённых тестов — в `summary.md`.

## Правила

`UI-01`, `UI-03`, `UI-06`, `UI-07`, `UI-08`, `UI-11`, `UI-12`, `UI-13`, `UI-14`, `UI-18`, `UI-20`, `UI-26`, `UI-36`, `CH-01`, `NM-01` (`dmg-ui`); `TST-03`, `TST-08`, `TST-09`, `CODE-04`, `DOM-18` (`dmg-core`); `ARC-13`, `ARC-14` (проект). Решения: D-OS-8, D-UI-56, D-UI-90, D-UI-95, D-UI-98, D-UI-108, D-90.

## Риски

- Беседа `dmg-ui` ментора и желающего, которые с ней ещё не говорили: доставка по `peers` без живого экрана — спайк а1 «да» (желающий tg 1002 беседы не открывал).
- Текстовый ввод после нажатия ссылки идёт старому механизму (правило «чей апдейт» смотрит путь старой сессии). На экране приглашения ввода нет — не влияет; для экранов с вводом — Ф6.
- Выходы `enroll`, `questionnaire`, `mainMenu` новых сторис до Ф6 ведут «в начало» (хаб): между Ф5 и Ф6 выпуска нет (push u7-school — только релизы).
- Двойная доставка — если в мире или `main.ts` остаётся старая подписка: критерий 2 и сквозной `BridgeWorld`.

## Отчёты

**Шаг 0 (оркестратор).** `visible: true` у `GetStreamUcDef`; по ходу уточнён П-5 — `getStream` уже отдаёт `isEnrolling`, «Записаться» отключается с причиной.

**`dmg-ui-author` (Sonnet), шаг 1 — описание.** `gen story` и два `gen notification` (dry-run → `--write`), Def по брифу, модуль, приложение (П-11), сборки (П-12), тест дерева приложения — два корня (`exploreSchool`, `answerInvite` → `wishCourse`, `wishModule`). Отступления: схемы `InviteTargetId`, `InviteTargetKind`, `StreamStart` — `answer-invite/invite-data.ts` (`F.timestamp` в `@u7-scl/ui` недоступен: не прямая зависимость). Граф 232 / 312 → 239 / 336. Красное: CH-01 (заглушка без `done`) и **UI-18** — ложное: `UiGraphReader.payloadFields` читал только `properties`, payload `WishEvents.invited` — `v.variant` (`anyOf`). ≈78k токенов, 3 мин. На шаг 3: `InviteTargetId` повторяет `WishTargetId` (`shared/wish-data.ts`).

**Правка `dmg-ui` (оркестратор, Opus) — `v0.10.1`.** Решение по UI-18 — тактика: исправить правило, а не уплощать payload домена (ER `invite-wishers` и тесты). `JsonSchemaView.commonFields` — поля объекта или пересечение веток `anyOf` / `oneOf`; `payloadFields` (UI-17, UI-18) — на нём; red → green, ограничение в `rules.md`, D-UI-131. `check` 5727 pass, `smoke` ok; `db1e069`, `86a5573`, тег `v0.10.1`, push (разрешение `i_rngds4c2xa`). u7-school — `c3981d909`, `arch:check` чистый.

**`dmg-test-designer` (Sonnet `high`), шаг 2 — red.** 28 тестов: экран 13 (`stream-invite.scode.test.ts`), `wishInvited` 6, `wishConfirmed` 3, сквозные 6 (`tests/e2e/wish-notifications.e2e.test.ts`: 5 на `UiChatWorld`, 1 на `BridgeWorld`); `courses-invites.test-kit.ts` (`ReadStub` — подставной `read` для `.ncode`), `BridgeWorld.app`. В `core-education` ментор у всех потоков один — мир `TWO_MENTORS_WORLD` в файле теста (+ поток Виктора, tg 1009), фикстуры не менялись. Red: экран — нет `done` у заглушки, `.ncode` — «TODO», сквозные — нет `start()` (на `BridgeWorld` пока приходит старая карточка). ≈162k токенов, 6 мин. Вопрос «автор без профиля у `wishConfirmed`» — решение оркестратора: уведомление без имени (`name` необязателен), отказ чтения — `err`; своих ошибок UI не выдумывает.

**`dmg-ui-author` (Sonnet), шаг 3 — реализация.** Код экрана и двух уведомлений, представления (дата — `LocalZone` зоны места), `UiNotifier` в `OpenSchoolBot` (`start()` идемпотентен, `close()` — отписка, затем беседы), `main.ts`, `start()` в `UiChatWorld` и `BridgeWorld`; `name` у `wishConfirmed` необязателен, пример `noName`; дубль `InviteTargetId` → `WishTargetId`. Снимки: +8 записей, старые без изменений. Отступления: доступность `cancelWish` — по `data.canCancel` (тип `TargetWish.cancel` требует полных данных желания); `@u7-scl/kernel` в `fe-courses-chat` (ARC-14); локальный тип payload в `wish-invited.ncode.ts` (valibot не заявлен у `fe-courses`); тест `noName` написан после кода (red → green нарушен). `check` — 3821 pass, 1 fail — двойная доставка на `BridgeWorld` (старая сторис, шаг 4); граф 239 / 336. ≈104k токенов, 4 мин.

**`dmg-ui-author` через pi (flash), шаг 4 — удаление.** Четыре файла старых сторис, регистрация в `CoursesController`, JSDoc `streams/controller.ts`; e2e P7-56, P7-60, P7-62 и первый тест `user-notify` — по таблице TST-08 оркестратора (`summary.md`, «Ф5»). `grep` пуст, `check` — 3806 pass, 0 fail (проверено оркестратором); граф 239 / 336. Коммит среза (шаги 0–4) — `342b6136d`.

**`dmg-reviewer` (Opus `high`), ревью Ф5.** blocker, error, major нет. minor (11): таблица TST-08 — «поведение изменено» у недоступных курса и автора, путь отмены из приглашения, точный тест ER для P7-60; транзит рантайма в тесте `enroll` (TST-09); тест `close()` не проверяет отписку; мёртвый `ReadStub.names()`; локальный тип payload → `EnvelopeOf<…>['payload']`; JSDoc `WishTargetId` и повтор описания `canCancel`; CODE-04 — проза сценариев в JSDoc кода, устаревшие JSDoc `OpenSchoolBot` и шаг shutdown `main.ts`. Вопросы: при закрытом наборе текст экрана об этом молчит; сквозной «тот же конверт дважды» проверяет пакет. Вне границ: S11 в `streams/ui-spec.md` описывает удалённую сторис; дубль теста UC `exceptUserId` (Ф1). Сомнение: `payload: unknown` у `NotificationLoadContext` и нет подставного чтения для тестов кода уведомления — пункт в `discussion.md` пакета. ≈165k токенов, 6 мин.

Решения оркестратора (тактика): все minor — автору; закрытый набор — «🔒 Набор на поток закрыт.» вместо условия записи; сквозной «тот же конверт дважды» и дубль теста UC — удалить (строки TST-08); S11 `streams/ui-spec.md` — сократить до ссылки на `wishInvited` (ui-spec ← код).

**Правки по ревью (`dmg-ui-author` Sonnet).** 12 пунктов. Отступление: тип payload — `EventOf<typeof WishEvents.…>['payload']` из корня `dmg-core` (lint D-OS-7 запрещает `dmg-core/app` в коде `fe-courses`). Тест `close()` — переименован: «`start` после `close` допустим» доказывает отписку (`UiNotifier` бросает на повторном запуске без отписки). Снимок: изменилась только запись `closed`. `check` — 3804 pass (−2 удалённых теста).
