# Решения Ф4 · wish

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.
Тестов до → после: 154 → 82 (`CI=true bun test platform/domain/src/wish`); объявлений `it`/`test`: 97 → 75; файлов: 12 → 10.

Пути — от `platform/domain/src/`. «Проверено» — мутация прод-кода с прогоном и откатом (раздел «Проверки», буква мутации в скобках).

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `wish/wish.ar.test.ts`: «новое желание в статусе %s, без событий», строка `expressed` | Б-6 | `create` копирует статус из входа | код по статусу не ветвится; оставлена строка `pending`: `wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» — ловит статус-константу (S) |
| `wish/wish.ar.test.ts`: «после restore pending-желание курса с пулом снова даёт анкету» | круг `snapshot` (пирамида, «Ar» — чего не повторять) | анкета выводится из state | класс входа — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }»; анкету у восстановленного желания никто не спрашивает (единственный вызов — `backend/wish/src/wish/uc/create-course-wish.uc.ts:97`, сразу после `createForCourse`) |
| `wish/wish.ar.test.ts`: «pending module-желания — анкеты нет» | не может упасть | ветка `target.kind !== 'course'` в `questionnaire()` | проверка `kind` — сужение типа: без неё у цели-модуля `findCoursePool(target.courseId)` = `findCoursePool(undefined)` → `undefined`, тест зелёный (A: 154 из 154); состояние «модуль в pending» кодом создания недостижимо (`createForModule` — всегда `expressed`, переходов в `pending` нет) |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CONFIRMABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `confirm` | `WishArDef.transitions.confirm`: тип `RejectOf`, снимок `docs/state/open-school/wish/wish.md` (transitions), исполняет `transition`; метод в обход перехода — `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_ABANDONABLE», строки `confirmed`, `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `abandon` | то же; `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_ABANDONABLE» |
| `wish/wish.ar.test.ts`: «%s → cancelled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | колбэк `() => ok()` статусы не различает, `from` — Def и снимок; успех — `wish/wish.ar.test.ts`: «expressed → cancelled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_CANCELLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `cancel` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_CANCELLABLE» — ловит `cancel` в обход `transition` (P) |
| `wish/wish.ar.test.ts`: «%s → fulfilled», строка `confirmed` | Б-21 (`from`) | успех из второго статуса `from` | `wish/wish.ar.test.ts`: «expressed → fulfilled» |
| `wish/wish.ar.test.ts`: «из %s — WISH_NOT_FULFILLABLE», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | таблица `rejects` перехода `fulfill` | `wish/wish.ar.test.ts`: «из pending — WISH_NOT_FULFILLABLE» |
| `wish/wish.ar.test.ts`: «приглашаемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `invitationTargets()` — своя цель по виду | единственный потребитель `WishInvitationDcs.matchQuestion`: `wish-invitation.dcs.test.ts`: «course-желания — вопрос о стартовых курсах, module — о том же модуле» |
| `wish/wish.ar.test.ts`: «неприглашаемое (%s) ни о чём не спрашивает и не приглашается», строки `cancelled`, `abandoned`, `fulfilled` | Б-1 внутри Ar | статусы стража `canInvite` у `invitationTargets`/`isInvitedBy` | таблица стража — один раз, у мутирующего метода: `wish/wish.ar.test.ts`: «из %s — WISH_NOT_INVITABLE, без событий и изменений» (I); проводка стража — «неприглашаемое (pending) не приглашается, даже если цель совпала» (B); `invitationTargets` — `wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет» (E) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canConfirm` | Б-21 | статусы `canConfirm` = `from` `confirm` | Def и снимок; логика сверх статуса (вид цели) — `wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canAbandon` | Б-21 | = `from` `abandon` | Def и снимок; общий `can()` — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canCancel` | Б-21 | = `from` `cancel` | Def; потребитель — `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canFulfill` | Б-21 | = `from` `fulfill` | Def; потребители — `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D), «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «%s — только %p», строка `canInvite` | Б-1 внутри Ar (страж самописный, не Б-21) | таблица самописного стража | полная таблица у `invite`: `wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется» (`expressed`, `confirmed`; I2), «из %s — WISH_NOT_INVITABLE, без событий и изменений» (`pending`, `cancelled`, `abandoned`, `fulfilled`; I) |
| `wish/wish.ar.test.ts`: «статус не читается снаружи — только вопросы и alreadyExists (D-39)» | Б-9 (§ 6.3 «`'status' in restore`») | статус не отдаётся наружу | `'status' in ar` проверяет устройство базового `Aggregate` (state закрыт фреймворком), а не поведение модуля; геттер статуса в `WishAr` — отступление от D-39, его держит ревью |
| `wish/wish.ar.test.ts`: «реализуемое (%s) спрашивает о своей цели: курс или модуль», строки `expressed`, `confirmed` | Б-2 | `fulfillmentTargets()` | единственный потребитель `WishFulfillmentDcs.question`: `wish-fulfillment.dcs.test.ts`: «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока» (D) |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) ни о чём не спрашивает», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `fulfillmentTargets` | `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» (D) |
| `wish/wish.ar.test.ts`: «реализуемое (%s) — реализовано, если его цель среди целей зачисления», строки `expressed`, `confirmed` | Б-2 | `isFulfilledBy` — да | единственный потребитель `WishFulfillmentDcs.fulfill`: `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» |
| `wish/wish.ar.test.ts`: «цели нет среди целей зачисления — не реализовано» | Б-2 | `isFulfilledBy` — нет при непризнанной цели | `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их» (`otherCourse` остаётся `confirmed`), «без ответа (вопроса не было) — ничего не реализует» |
| `wish/wish.ar.test.ts`: «нереализуемое (%s) — не реализовано даже при совпадении цели (идемпотентность)», строки `pending`, `cancelled`, `abandoned`, `fulfilled` | Б-2, Б-21 | страж `isFulfilledBy` | `wish-fulfillment.dcs.test.ts`: «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» (F) |
| `wish/wish.ar.test.ts`: «позже — да, раньше и одновременно — нет» | Б-2 | `isCreatedAfter` | единственный потребитель `WishSelectionDqs.latest`: `wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное» (C); граница «одновременно» — сомнение 6 |
| `wish/wish.invited.test.ts`: «приглашение на второй поток дописывает к первому» | Б-5, слит | дописывание `invitedStreamIds` | перенесён: `wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» |
| `wish/wish.invited.test.ts`: «повторное приглашение на тот же поток — WISH_ALREADY_INVITED, события нет» | Б-5, слит | второй страж `invite` | перенесён: `wish/wish.ar.test.ts`: тот же `it` (без `kind` — «Переписанные») |
| `wish/wish.invited.test.ts`: «уже приглашённое на этот поток желание — пустой reachQuestion, invite без приглашённых» | Б-5, слит | отсев `wasInvitedTo` в DCS | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` |
| `wish/wish.invited.test.ts`: «приглашённое на другой поток — приглашается на этот» | Б-5, слит | отсев — по своему потоку | перенесён: `wish-invitation.dcs.test.ts`: тот же `it` (без проверки `invitedStreamIds` — «Переписанные») |
| `wish/wish.marks.test.ts`: «событие invited: addressee.telegramId не помечен» (файл удалён) | Б-15 | открытость `telegramId` | «поле не помечено» — некролог: открытость — умолчание (D-124 `dmg-core`); тест утверждал отсутствие метки, а не наличие — «Дыры снимка» нет |
| `wish/wish.state.test.ts`: «принимает валидную %s», строки «цель course», «цель module» | Б-8 | приём `variant` цели | разбор `variant` — фреймворк; форма цели — тип и снимок `wish.md` |
| `wish/wish.state.test.ts`: «отклоняет цель: %s», строки «неизвестный kind», «course без courseId» | Б-8 | отказ `variant` и обязательного `F.uuid` | разбор — фреймворк |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строки «полная запись», «список uuid потоков» | Б-8 | приём полей и необязательного `invitedStreamIds` | разбор — фреймворк; хранимые записи — `runners/u7-bot/tests/snapshot-*-compat` |
| `wish/wish.state.test.ts`: «принимает %s: даты как есть, version 0», строка «запись без updatedAt и version» | Б-9 | фолбэк `BaseEntityFields` | фреймворк |
| `wish/wish.state.test.ts`: «отклоняет желание: %s», строка «не-uuid в invitedStreamIds» | Б-8 | отказ `F.uuid` | фреймворк |
| `wish/wish-questionnaire-owner.test.ts`: «чужой или битый owner (%s) — не наша анкета», строки «пустой объект», «не строка», «чужой формат», «null», «строка», «undefined» | Б-8 | отказ `v.object`, `v.string`, обязательного поля | разбор valibot — фреймворк; своя логика (порог `minLength(1)`, ветка `undefined`) — `wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» (T) |
| `wish/wish.rules.test.ts`: «желаний на цель нет — ok» | Б-12 | — | `find` по пустому списку, раннего выхода нет; ветка `ok` — `wish/wish.rules.test.ts`: «только неактивные — ok» |
| `wish/wish.rules.test.ts`: «есть активное %s — WISH_ALREADY_EXISTS со статусом существующего», строки `expressed`, `confirmed` | Б-6 | статус в payload; активность статуса | правило статус не читает, а переносит: оставлена строка `pending` — `wish/wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» (R); активность `expressed` — `wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» (Q2); `confirmed` — `wish-selection.dqs.test.ts`: «активное предпочитается более позднему неактивному» (Q1) |
| `wish/wish.rules.test.ts`: «чужое активное желание не мешает» | Б-1 | отбор по пользователю | ветка `WishSelectionDqs.current`: `wish-selection.dqs.test.ts`: «%s — нет текущего», строка «чужой пользователь и чужая цель» |
| `wish/wish.rules.test.ts`: «активное желание на другой курс не мешает» | Б-1 | отбор по цели | та же строка `wish-selection.dqs.test.ts` |
| `wish/wish.rules.test.ts`: «активное желание на модуль не мешает желанию на курс и наоборот» | Б-1 | вид цели | `wish-selection.dqs.test.ts`: «желание-модуль с тем же uuid, что у курса-цели, не считается»; «наоборот» шло с разными id — класс «другая цель» (строка выше) |
| `wish/wish.rules.test.ts`: «%s — ok» (`cancellable`), строка `confirmed` | Б-21 | `canCancel` = `from` `cancel` | Def; оставлено `wish/wish.rules.test.ts`: «expressed — ok» |
| `wish/wish.rules.test.ts`: «%s — WISH_NOT_FOUND с целью-курсом», строки `cancelled`, `abandoned`, `fulfilled` | Б-21 | то же | оставлено `wish/wish.rules.test.ts`: «pending — WISH_NOT_FOUND с целью-курсом» |
| `wish-selection.dqs.test.ts`: «работает на ReadonlyAr — клиент решает тем же вопросом» | Б-17 | DQS принимает `ReadonlyAr` | `WishAr.readonly()` в рантайме — тот же `restore` (`dmg-core` `src/domain/aggregate/aggregate.ts:55`); тип держит `tsc` на рабочем коде (`wish/wish.rules.ts:36`, `frontend/courses/logic/src/shared/target-wish.ts:33`); класс входа — `wish-selection.dqs.test.ts`: «находит активное, даже если оно не первое (завершённые раньше)» |
| `wish/pools/course-pool.test.ts`: «для каждого курса из course.json возвращает валидный пул» | Б-11 | валидность пулов, поиск по ключу | проверял той же схемой, что `v.parse(CoursePoolsSchema, …)` при загрузке `wish/pools/course-pool.ts`: битый пул роняет импорт всех тестов модуля; удаление `v.parse` тест не ловил; поиск — `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» (L) |
| `wish/pools/course-pool.test.ts`: «курс без пула — undefined» | Б-11 (однострочный геттер) | `pools[courseId]` для чужого id | `wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» (M) |

Итого: удалено 72 (в развёрнутом счёте), слито 4 (перенос из `wish/wish.invited.test.ts`, файл удалён), удалён `wish/wish.marks.test.ts`.

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» | `it.each(['expressed', 'pending'])` «новое желание в статусе %s…» → один `it`, статус `pending` | Б-6; не первое значение — ловит статус-константу в `create` (S) |
| `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий» | `it.each` 5 статусов → одна строка | Б-21: один отказ на мутирующий метод (В-2) |
| `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_ABANDONABLE» | `it.each` 5 → одна строка | Б-21 |
| `wish/wish.ar.test.ts`: «expressed → cancelled», «из pending — WISH_NOT_CANCELLABLE» | `it.each` 2 → 1; 4 → 1 | Б-21 |
| `wish/wish.ar.test.ts`: «expressed → fulfilled», «из pending — WISH_NOT_FULFILLABLE» | `it.each` 2 → 1; 4 → 1 | Б-21 |
| `wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» | имя без «canConfirm false» → с ним | имя по проверке: единственный страж логики `canConfirm` сверх статуса, назван в «где покрыто» |
| `wish/wish.ar.test.ts`: «повторное приглашение на тот же поток — WISH_ALREADY_INVITED, события нет» | перенесён; убрана `expect(error.kind).toBe('conflict')` | `kind` — объявление `WishErrors`, держат тип и снимок `errors.md` |
| `wish/wish.ar.test.ts`: «неприглашаемое (pending) не приглашается, даже если цель совпала» | `it.each` 4 «неприглашаемое (%s) ни о чём не спрашивает и не приглашается» (`invitationTargets` + `isInvitedBy`) → строка `pending`, только `isInvitedBy` | страж `canInvite` в `isInvitedBy` держит только этот тест (B: падает он один); `invitationTargets` — Б-2; статусы — у `invite` |
| `wish/wish.ar.test.ts`: `describe` «WishAr.isInvitedBy — совпадение цели с набором», «WishAr.isFulfilledBy — вид цели» | были «…invitationTargets / isInvitedBy…», «…fulfillmentTargets / isFulfilledBy…» | после удалений Б-2 в блоках остался один метод |
| `wish/wish.state.test.ts`: «прежняя форма записи (courseId вместо target) — отказ» | строка `test.each` «отклоняет желание: legacy-поле courseId вместо target» → отдельный `test`; в запись добавлен `createdAt` | прежняя запись падала ещё и без `createdAt`: мутация «`target` необязателен» оставляла тест зелёным (N) — проверка слабее заявленной (Б-16) |
| `wish/wish.rules.test.ts`: «есть активное — WISH_ALREADY_EXISTS со статусом существующего» | `it.each` 3 → строка `pending`; убран `kind` | Б-6; `pending` ловит статус-константу в payload (R); `kind` — Def |
| `wish/wish.rules.test.ts`: «курс недоступен для записи — WISH_COURSE_NOT_FOUND с courseId», «модуль недоступен — WISH_MODULE_NOT_FOUND с moduleId» | убран `expect(error.kind)` | `kind` — Def |
| `wish/wish.rules.test.ts`: «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» | `it.each` 2 → 1; 4 → 1, без `kind` | Б-21: правило решает через `canCancel()` = `from` Def, своих статусов не перечисляет |
| `wish/wish.policy.test.ts`: «чужой пользователь — denied правилом isAuthor» | `toEqual(denied('isAuthor', '<текст denyMessage>'))` → `toMatchObject({ allowed: false, rule: 'isAuthor' })` | `denyMessage` — текст объявления, правило его не формирует; образец `dmg-core` `src/testing/example/platform/domain/users/user/user.policy.test.ts` |
| `wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» | `it.each` 7 → одна строка | своя логика — порог `minLength(1)` и ветка `undefined` (T) |
| `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет» | убрана проверка `new WishFulfillmentDcs(MODULE, []).question()` | Б-12: пустой список идёт той же веткой `length > 0`, что и список нереализуемых |
| `wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет» | убрана `dcs([]).matchQuestion()` | Б-12, то же |
| `wish-invitation.dcs.test.ts`: «приглашённое на другой поток — приглашается на этот» | перенесён; убрана проверка `invitedStreamIds` | дописывание — свойство Ar: `wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» |
| `wish-next-choice.dcs.test.ts`: ««не решил» — желания нет, даже если место модуля известно» | ««не решил» без прежних желаний — ничего»: `apply` без места → с `IN_COURSE` | место по умолчанию `undefined` маскировало ветку `undecided` в `targetOf`: мутация «убрать ветку» — зелёная до, красная после (K); проверка слабее заявленной (Б-16) |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `wish/wish.ar.test.ts`: «новое желание в статусе из входа, без событий» | строка `expressed` того же `it.each` |
| `wish/wish.ar.test.ts`: «у курса есть пул — pending, outcome questionnaire, анкета: пул и { courseId }» | «после restore…»; `course-pool.test.ts` «…валидный пул» |
| `wish/wish.ar.test.ts`: «у курса нет пула — expressed, outcome instant, анкеты нет» | `course-pool.test.ts` «курс без пула — undefined» |
| `wish/wish.ar.test.ts`: «module-желание в pending — canConfirm false и WISH_NOT_CONFIRMABLE, без событий» | строка `canConfirm` таблицы предикатов |
| `wish/wish.ar.test.ts`: «из expressed — WISH_NOT_CONFIRMABLE, без изменений и событий», «из expressed — WISH_NOT_ABANDONABLE», «expressed → cancelled», «из pending — WISH_NOT_CANCELLABLE», «expressed → fulfilled», «из pending — WISH_NOT_FULFILLABLE» | строки Б-21 переходов |
| `wish/wish.ar.test.ts`: «%s на курс: событие invited с целью-курсом, статус не меняется», «из %s — WISH_NOT_INVITABLE, без событий и изменений» | строка `canInvite` предикатов; строки `cancelled`/`abandoned`/`fulfilled` «неприглашаемое…» |
| `wish/wish.ar.test.ts`: «неприглашаемое (pending) не приглашается, даже если цель совпала» | строки «неприглашаемое (%s)…» |
| `wish/wish.ar.test.ts`: «приглашение на второй поток дописывает к первому» | проверка `invitedStreamIds` в DCS-тесте |
| `wish/wish.rules.test.ts`: «только неактивные — ok», «есть активное — WISH_ALREADY_EXISTS со статусом существующего», «expressed — ok», «pending — WISH_NOT_FOUND с целью-курсом» | Б-12 `unique`; строки `unique` и `cancellable`; `canAbandon`, `canCancel` |
| `wish/wish-questionnaire-owner.test.ts`: «пустой courseId — не наша анкета» | строки Б-8 разбора `ownerInfo` |
| `wish-selection.dqs.test.ts`: «%s — нет текущего» (строка «чужой пользователь и чужая цель»), «желание-модуль с тем же uuid, что у курса-цели, не считается», «находит активное, даже если оно не первое (завершённые раньше)» | Б-1 `unique`; «работает на ReadonlyAr» |
| `wish-selection.dqs.test.ts`: «активных нет — последнее созданное из всех», «несколько активных — последнее созданное», «активное предпочитается более позднему неактивному» | `isCreatedAfter` (Б-2); активность `confirmed` |
| `wish-fulfillment.dcs.test.ts`: «нет реализуемых желаний — вопросов нет», «курсы реализуемых желаний — одним батчем с модулем потока», «модули реализуемых желаний — одним батчем с модулем потока», «реализует желания, цели которых курс признал, и возвращает их», «без ответа (вопроса не было) — ничего не реализует», «нереализуемые не меняются, даже если цель в ответе (идемпотентность)» | Б-2 `fulfillmentTargets`, `isFulfilledBy`; `canFulfill` |
| `wish-invitation.dcs.test.ts`: «нет приглашаемых желаний — вопросов нет», «course-желания — вопрос о стартовых курсах, module — о том же модуле» | Б-2 `invitationTargets` |
| `wish-next-choice.dcs.test.ts`: «активное желание на модуль уже есть (выражено самим) — второе не создаётся» | активность `expressed` (`unique`) |

## Дыры, дубли вне границ, сомнения

**Дыр нет.** Удаление «позже — да, раньше и одновременно — нет» снимает проверку границы «одновременно» — см. сомнение 6.

**Дубль вне границ:**
- `backend/wish/src/wish/er/fulfill-wish.er.test.ts` — «курс не включает модуль — желание не меняется», «другой модуль — желание не меняется», `it.each(['expressed', 'confirmed'])` (стр. 137): ветки `WishFulfillmentDcs`/`isFulfilledBy` (Б-1) ↔ `wish-fulfillment.dcs.test.ts`: «реализует желания, цели которых курс признал, и возвращает их»; «сбой вызова (исключение) → SERVER_INTERNAL…» (стр. 286) — Б-9.
- `backend/wish/src/wish/er/invite-wishers.er.test.ts` — «поток не найден — событий нет, без ошибки и без предупреждения» ↔ `wish-invitation.dcs.test.ts`: «потока нет — никого не зовём и ничего не предупреждаем» (Б-1); «сбой потоков (исключение) → SERVER_INTERNAL…» (стр. 331) — Б-9.
- `backend/wish/src/wish/er/wish-from-next-choice.er.test.ts` — ««повторить» модуль вне опубликованных курсов…», ««дальше» после последнего модуля — желаний нет, записи нет» ↔ одноимённые ветки `wish-next-choice.dcs.test.ts` (Б-1).
- `runners/u7-bot/tests/wish/wish-legacy-records.integration.test.ts` — фолбэк `updatedAt`/`version` (`BaseEntityFields`, Б-9) сквозным тестом.

**Сомнения:**
1. Посылка брифа о `wish/pools/course-pool.test.ts` неверна: тест читает не `data/courses/*.json`, а `wish/pools/course.json` модуля (исходник под git, статический импорт; `data/` не участвует). Решения — по существу: 2 удалены (Б-11), 2 оставлены. Альтернатива — оставить все 4 как «сомнение» → выгоды нет: оба удалённых не падают ни от чего, кроме того, что роняет `wish/wish.ar.test.ts`.
2. `WishAr.create` в рабочем коде не вызывается: только `wish/wish.ar.test.ts` и `backend/wish/src/infra/wish.json-repo.test.ts:49` (`sample` набора `RepoContract`). По правилу брифа это не Б-13 (импорт вне своего теста есть) → Ф5: `sample` на `createForModule`, затем удалить `create`, поле `status` у `CreateWish` и тест «новое желание в статусе из входа, без событий».
3. `canInvite` — рукописная копия `from` переходов `fulfill`/`cancel` (`expressed | confirmed`); таблица шести статусов живёт только в тестах `invite`. Альтернатива: `invite` — переход Def с петлёй на тот же статус (или `canInvite = this.can('fulfill')`) → таблица уходит в Def и снимок, тесты — один отказ; цена — правка прод-кода и связь «приглашаемо = реализуемо», которая может разойтись.
4. `wish/pools/course-pool.test.ts`: «ни один вопрос в course.json не помечен sensitive» оставлен: это не некролог, а растяжка D-OS-16 («ограничения пересматриваются перед первой пометкой вопроса»). Альтернатива — запрет `sensitive` в `CoursePoolsSchema` при загрузке до пересмотра → тест уходит, растяжка срабатывает в любом тесте модуля.
5. Там же «вариант «Другое» … требует уточнения» оставлен: инвариант данных пула, схемой не выражен («Не кандидат»). Альтернатива — `refine` в `CoursePoolsSchema` (проверка при загрузке) → тест уходит.
6. Граница «одновременно» у `isCreatedAfter` (`>` против `>=`) после Б-2 не проверяется: наблюдаемого эффекта нет — активное желание на пару одно (`unique`), а среди неактивных отмена всё равно даёт `WISH_NOT_FOUND`. Станет требованием — тест в `wish-selection.dqs.test.ts`.
7. Состояние «модуль в pending» кодом создания недостижимо, но его стерегут два места: страж `confirm` (тест оставлен — падает при удалении стража) и проверка `kind` в `questionnaire()` (тест удалён — не падает). Если состояние недопустимо, его лучше запретить схемой state (`refine`: `pending` только у курса) → оба стража становятся сужением типа.

## Уроки эталона

1. **Тест, который оставляешь, проверь мутацией его ветки.** Три теста «ветки» не падали при удалении ветки: «pending module-желания — анкеты нет» (проверка `kind` — сужение типа, в рантайме `findCoursePool(undefined)`), legacy-запись state (падала ещё и без `createdAt`), «не решил» в next-choice (место по умолчанию `undefined` маскировало ветку `undecided`). Решение: вход можно поправить, чтобы тест укусил, — переписать (Б-16, «проверка слабее заявленной»); нельзя — удалить с причиной «не может упасть». Почему: бриф и § 7 требуют «где покрыто» у удаляемых, но не «падает ли» у оставляемых.
2. **Самописный страж у нескольких методов — полная таблица один раз, у мутирующего метода.** `canInvite` проверялся трижды: `invite`, `invitationTargets`/`isInvitedBy`, таблица предикатов. Решение: все статусы — в тестах `invite` (успех и отказ на каждый), у остальных потребителей — одна строка проводки, строка предиката удаляется. Почему: «ветки полностью» в брифе не говорит где; без этого таблица живёт в трёх местах (Б-1 внутри Ar).
3. **Успех из каждого статуса `from` — тоже таблица Def.** `it.each(['expressed', 'confirmed'])('%s → cancelled')` при колбэке `() => ok()`. Решение: один успех на переход, как и один отказ. Почему: бриф и § 7 п. 3 говорят только об отказах.
4. **Какую строку `it.each` оставить.** Таблица Def — любую (взята первая по `rejects`/`from`). Значение, которое код только переносит (статус в payload `ALREADY_EXISTS`, статус входа `create`), — не первое и не значение фикстуры по умолчанию: со строкой `expressed` мутация «статус-константа `expressed`» проходит (R, S). Почему: правила выбора строки в брифе нет.
5. **Б-2: потребитель ловит инверсию, но не всю логику вопроса.** Тесты DCS ловят инверсию и страж `fulfillmentTargets`/`invitationTargets`/`isFulfilledBy`, но не смешение вида цели (id курса среди модулей) и не страж `isInvitedBy`. Решение: из теста вопроса удалять только то, что роняет мутация в тесте потребителя; остальное оставить («вид цели важен», «неприглашаемое не приглашается»). Почему: «чей тест ловит инверсию» легко прочесть как «покрывает вопрос целиком».
6. **Граница Б-12 у DCS/DQS.** «Пусто» у `reduce` с начальным значением — не Б-12: без начального значения `reduce` бросает на пустом входе, и падает только «нет желаний — нет текущего» (J). `?.`/`?? []` на необязательном поле ответа — своя ветка (ловит `!`). Пустой список у `map`/`flatMap`, если ту же ветку `length > 0` уже прошёл другой вход, — убрать проверку, а не тест. Правило без раннего выхода («желаний на цель нет — ok» через `find`) — Б-12. Почему: бриф даёт критерий только для правила.
7. **Литерал Def внутри теста поведения — убрать строку, а не тест.** `expect(error.kind)`, `denied(rule, denyMessage)` литералом. Решение: строку убрать, тест оставить; отказ Policy — `toMatchObject({ allowed: false, rule })`, как в образце `dmg-core`. Почему: бриф называет только `label`, а `kind` и `denyMessage` — такие же литералы объявления.
8. **Правило через `can*` — матрицы статусов у правила нет.** `cancellable` = `canCancel()` = `from` Def. Решение: по строке на исход (ok, отказ) и payload по виду цели. Матрица статусов принадлежит правилу, только если оно перечисляет статусы само. Почему: строку пирамиды «Доменное правило — матрица статусов» легко прочесть как «все статусы всегда».

## Проверки

- `CI=true bun test platform/domain/src/wish` — 82 pass, 0 fail (до: 154 pass).
- `CI=true bun test platform/domain` — 1964 pass, 0 fail.
- `bunx biome check --write` → `bunx biome check` по 10 изменённым файлам — без ошибок; `bunx tsc --noEmit -p platform/domain` — код 0.
- `bun run check` — код 0 (`bun test`: 7021 pass, 0 fail).
- Мутации прод-кода (прогон `platform/domain/src/wish`, откат копией; `git status` после — только тесты и этот файл). «До» — на исходных тестах, «после» — на новых:

| | Мутация | До | После |
|---|---|---|---|
| A | `questionnaire()` без проверки `kind` | 0 fail | — (тест удалён) |
| B | `isInvitedBy` без стража `canInvite` | 4 fail, только «неприглашаемое (%s)…» | 1 fail: «неприглашаемое (pending) не приглашается…» |
| C | `isCreatedAfter`: `>` → `<` | DQS `latest` ×2 + тест Ar | DQS `latest` ×2 |
| D | `fulfillmentTargets` без стража | DCS `question` ×3 + Ar ×4 | DCS `question` ×3 |
| E | `invitationTargets` без стража | DCS «нет приглашаемых…» + Ar ×4 | DCS «нет приглашаемых…» |
| F | `isFulfilledBy` без стража | DCS «нереализуемые не меняются…» + Ar ×4 | DCS «нереализуемые не меняются…» |
| G | `isFulfilledBy`: id без вида цели | только «вид цели важен…» | то же (тест оставлен) |
| H | `isInvitedBy`: id без вида цели | только «приглашается…; вид цели важен» | то же (тест оставлен) |
| I | `canInvite` + `abandoned` | `invite` «из abandoned», «неприглашаемое (abandoned)», предикат | «из abandoned — WISH_NOT_INVITABLE…» |
| I2 | `canInvite` без `confirmed` | — | `invite` «confirmed на курс…», DCS ×3, `isInvitedBy` |
| J | `latest`: `reduce` без начального значения | только «нет желаний — нет текущего» | то же (тест оставлен) |
| K | `targetOf` без ветки `undecided` | 0 fail | ««не решил» — желания нет, даже если место модуля известно» |
| L | `findCoursePool` → `undefined` | Ar «у курса есть пул», «после restore», пул ×2 | Ar «у курса есть пул», «Другое» |
| M | `findCoursePool` → любой пул | Ar «у курса нет пула», «курс без пула» | Ar «у курса нет пула» |
| N | `WishState.target` необязателен | 0 fail | «прежняя форма записи (courseId вместо target) — отказ» |
| P | `cancel` через `change` в обход `transition` | — | «из pending — WISH_NOT_CANCELLABLE», «expressed → cancelled», DCS ×2 |
| Q1–Q3 | `ACTIVE_STATUSES` без `confirmed` / `expressed` / `pending` | — | DQS `latest` ×2 / next-choice ×4 и `unique` / DQS «находит активное» и `unique` |
| R | `alreadyExists(status)` → `'expressed'` | — | «есть активное — WISH_ALREADY_EXISTS…» (строка `pending`) |
| S | `create`: `status: 'expressed'` | — | «новое желание в статусе из входа…» (строка `pending`) |
| T | `OwnerInfo` без `minLength(1)` | — | «пустой courseId — не наша анкета» |
| U | `isAuthor` инвертирован | — | оба теста `WishPolicy.canCancel` |
