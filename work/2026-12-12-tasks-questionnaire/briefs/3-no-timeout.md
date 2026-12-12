# Бриф Ф3: без закрытия по простою

> Процесс — `node_modules/dmg-core/docs/product/processes/shared/design.md`, «Бриф фазы». План — [../plan.md](../plan.md) (Ф3, разделы 1, 3, 5, 8), задачи — [../tasks.md](../tasks.md). Формат — штурм, вложенная комната менеджера трека. Шляпы: tech-lead домена и прикладного слоя, tech-lead UI и канала, test-designer (домен, прикладной, UI), data-keeper (триггер: меняется состояние агрегата анкеты, у лежащих записей уходит поле). Не зовутся: architect (новых связей, хранилищ и транспорта нет — Job переименовывается, связь анкеты → задачи завела Ф1), security-auditor (новый вызов чтения `getRespondentView` с экрана желания — тот же субъект-респондент, Policy та же; новых вызывающих нет).
>
> **Бриф — заказ исполнителям, spec они не читают.** Не согласны — возврат tech-lead'у.

## 1. Цель и режим

**Что заработает.** Начатая анкета больше не закрывается по простою: висит, пока человек её не завершит или не прервёт. Обход простоя шлёт два напоминания «продолжить анкету» — через сутки и через неделю простоя, дальше тишина; любой ответ сбрасывает счёт, после нового простоя — снова сутки и неделя. Уведомления «Анкета скоро закроется» и «Анкета закрыта» уходят целиком. Текст напоминания — новый: без рода, «ответы сохранены», «приглашение на набор приходит только тем, кто заполнил анкету». Экран желания курса в состоянии «ждёт анкету» говорит, сколько вопросов осталось и что желание не учтено до анкеты.

**Истории:** «вниз» US-1, US-3, US-4, US-7; «вверх» US-1, US-4, US-5, US-6, US-7, US-8. Критерии spec К-5, К-7, К-9 (экран желания).

**Режим — новое поведение.** Одна комната, эстафета test-designer → developer, ритм «по одному» (раздел 12): сначала домен и прикладной слой (обещают событие и поле), затем UI (пользуется).

## 2. Границы

**Трогаем:**

| Узел | Состояние сейчас | Что с ним |
|---|---|---|
| агрегат `open-school/questionnaire/questionnaire` | [questionnaire.md](../../../docs/state/open-school/questionnaire/questionnaire.md) | `sweepIdle`, `needsSweep` — две ступени напоминания без закрытия; поле `warnedAt` уходит, приходит `continueReinvitedAt`; `abandon` — только причина `by_user` |
| событие `questionnaire/questionnaire/abandonWarning` | [events.md](../../../docs/state/open-school/questionnaire/events.md) | уходит |
| событие `continueInvite`, `abandoned` | там же | описание (сутки и неделя; `timeout` — у лежащих записей) |
| Job `questionnaire/sweepAbandonedQuestionnaires` | [questionnaire/index.md](../../../docs/state/open-school/questionnaire/index.md) | переименован в `remindIdleQuestionnaires`, публикует только `continueInvite` |
| уведомление `openSchoolUi/questionnaire/questionnaireContinue` | [questionnaireContinue.md](../../../docs/state/openSchoolUi/questionnaire/questionnaireContinue.md) | текст представления, описание Def |
| уведомления `questionnaireWarning`, `questionnaireClosed` | [questionnaire UI](../../../docs/state/openSchoolUi/questionnaire/index.md) | уходят целиком: Def, код, представление, реестры, приложение бота, примеры, тесты, снимки |
| экран `openSchoolUi/courses/courseWish` | [courseWish.md](../../../docs/state/openSchoolUi/courses/courseWish.md) | += чтение `getRespondentView`, данные += `remaining`, текст ждущего |

**Вне фазы:**

- модуль желаний (`abandonWish` на любой `abandoned`, приглашения на набор) — как есть;
- карточка «Мои задачи», ER и сверка дел анкет (Ф1–Ф2) — как есть;
- подпись кнопки-ссылки напоминания — платформа берёт подпись экрана-цели («Анкета»); план § 2 «меняется только текст» (раздел 13);
- подсказки действий экрана желания (`hint` «…и желание закрепится») и подтверждение «Прервать анкету?» («Желание пройти курс не закрепится.») — тексты общие, spec их не меняет;
- шаг обхода (`INTERVAL_MS`, 5 мин) — как есть.

## 3. Было → станет

| Что | Было | Станет |
|---|---|---|
| Простой 3 ч | `continueInvite`, `continueInvitedAt` | ничего |
| Простой 6 ч | `abandonWarning`, `warnedAt` | ничего |
| Простой 9 ч | `abandon('timeout')` → `abandoned { reason: timeout }` | ничего |
| Простой 24 ч | — | `continueInvite`, `continueInvitedAt = at` (если флага нет) |
| Простой 7 сут | — | `continueInvite`, `continueReinvitedAt = at` (если флага нет; первого флага может и не быть — одно напоминание, не два) |
| Простой 30 сут и дальше | — | ничего; статус `in_progress` |
| Анкета `invited` | закрывалась на 9 ч | ничего на любом простое (Job и так берёт только `standard`, а обычная анкета создаётся сразу в работе) |
| Действие человека (ответ, возврат, «оставить», пропуск уточнения, запуск) | снимает `warnedAt`, `continueInvitedAt` | снимает `continueInvitedAt`, `continueReinvitedAt` |
| Флаг ставится | `change(lastActivityAt(), …)` — `updatedAt` не сдвигается | так же |
| `abandon(at, reason)` | `by_user` \| `timeout` | `abandon(at)` — причина `by_user`; `timeout` остаётся в словаре состояния и события (лежащие записи) |
| Текст напоминания | «⏳ Ты начал анкету по курсу «…» — осталось вопросов: 3. Продолжим?» | образец — раздел 5.3 |
| Экран желания, ждёт анкету | «📝 Анкета по курсу «…» ждёт ответов. Продолжи её — и желание закрепится.» | образец — раздел 5.4 |

**Устройство.** Ступень по-прежнему выбирает Ar (`sweepIdle`), Job отбирает (`findIdle` от первого порога, только `standard`) и фиксирует (`needsSweep` — вопрос «есть ли что делать», чтобы не писать запись впустую). Порядок проверки ступеней — от старшей: простой ≥ недели → вторая ступень (флаг второго); иначе ≥ суток → первая.

## 4. Что уже есть

| Берём | Где | Как |
|---|---|---|
| Ступени и флаги простоя | `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.ts` (`sweepIdle`, `needsSweep`, `lastActivityAt`, `change(this.lastActivityAt(), …)`) | правим ступени, приём флага — тот же |
| Сброс флагов действием | там же: `start`, `answer` (шаг уточнения), `goBack`, `proceed` | `delete draft.warnedAt` → `delete draft.continueReinvitedAt` |
| Тесты Ar | `questionnaire.ar.test.ts` (describe `sweepIdle`, `needsSweep`, сбросы флагов в `start`, `answer`, `goBack`, `keepAnswer`) | переписать ступени; в сбросах `warnedAt` → `continueReinvitedAt` |
| Разбор лежащей записи | `questionnaire.state.test.ts` (describe «старая запись с черновиком и предупреждением» — образец) | строка «запись с `warnedAt`» |
| Job и его тесты | `platform/domain/.../job/sweep-abandoned-questionnaires.job.ts`, `backend/questionnaire/src/questionnaire/job/sweep-abandoned-questionnaires.job.ts` (+ `.test.ts`) | переименовать файлы и классы (`git mv`), ступени — в Ar |
| Smoke модуля | `backend/questionnaire/src/questionnaire.module.test.ts` («runJob: … 9 ч, закрыта») | переписать на новое имя и ступень |
| Чтение прогресса | `QuestionnaireProgress.remaining` (`frontend/app/src/questionnaire-progress.ts`), `getRespondentView` | экран желания — как карточка дела и напоминание |
| Данные напоминания | `ReminderData` (`frontend/questionnaire/logic/src/shared/reminder-data.ts`) | как есть; комментарии — один потребитель |
| Снимки примеров | `runners/bot/src/ui/open-school-bot.preview.test.ts` (+ `__snapshots__`) | строки `questionnaireWarning`, `questionnaireClosed` уходят; снимки `questionnaireContinue`, `courseWish` — новые тексты |

**Не создаём заново:** второго подсчёта «осталось вопросов» (только `QuestionnaireProgress`); второй выборки простоя (`findIdle` как есть); нового события напоминания (оба — `continueInvite`); второго уведомления «второе напоминание».

**Находка 6 ревью Ф1** (дубль «название курса» `QuestionnaireCard.courseTitle` / `OwnerCourse.titleOf`): третьего потребителя в Ф3 нет — экран желания знает курс из своих параметров и читает его `getCourse`, как и раньше; `ownerInfo` и `refs` ему не нужны. Вынос в `fe-app` не делаем (раздел 13).

## 5. Контракты

Кода нет — имена и формы.

### 5.1. Домен анкеты

**Константы** (`questionnaire.ar.ts`, экспорт через Job и `contract.ts`, как сейчас):

| Имя | Значение | Было |
|---|---|---|
| `INVITE_AFTER_HOURS` | `24` — «Порог первого напоминания — сутки простоя» | `3` |
| `INVITE_AFTER_IDLE_MS` | `INVITE_AFTER_HOURS * HOUR_MS` | — |
| `REINVITE_AFTER_DAYS` | `7` — «Порог второго напоминания — неделя простоя» | новое |
| `REINVITE_AFTER_IDLE_MS` | `REINVITE_AFTER_DAYS * 24 * HOUR_MS` | новое |
| `WARN_AFTER_*`, `ABANDON_AFTER_*` | — | уходят |
| `INTERVAL_MS` | как есть | — |

**Состояние** (`questionnaire.state.ts`): `warnedAt` уходит; `continueInvitedAt` — описание «Когда отправлено первое напоминание продолжить анкету (сутки простоя)»; новое `continueReinvitedAt: F.service(v.optional(F.timestamp('второго напоминания')))` — «Когда отправлено второе напоминание продолжить анкету (неделя простоя)». `AbandonReason` — описание «Причина прерывания анкеты: пользователем; `timeout` — по простою, только у лежащих записей: по простою анкета больше не закрывается».

**Ar:**

- `needsSweep(at): boolean` — `false`, если статус не `in_progress`; простой ≥ `REINVITE_AFTER_IDLE_MS` → нет `continueReinvitedAt`; ≥ `INVITE_AFTER_IDLE_MS` → нет `continueInvitedAt`; иначе `false`.
- `sweepIdle(at): Result<void, never>` — та же ступень: ставит флаг ступени `= at` и публикует `continueInvite` (через `change(this.lastActivityAt(), …)`); иначе `ok()` без записи.
- `abandon(at): Result<void, RejectOf<…, 'abandon'>>` — причина `by_user`; повтор на `abandoned` — `ok()` без события (как есть). Вызывающий — `AbandonUc` (`backend/questionnaire/src/questionnaire/uc/abandon.uc.ts`).
- JSDoc `sweepIdle`, `needsSweep`, `idleFor`, констант — по новому смыслу.

**События** (`questionnaire.events.ts`): `abandonWarning` уходит. `continueInvite.description` — «Анкета простаивает сутки, затем неделю: респонденту отправляется приглашение продолжить заполнение (два раза на один простой)». `abandoned.description` — «Анкета прервана: пользователем или отказом от приглашения; `timeout` — у анкет, закрытых по простою раньше (по простою анкета больше не закрывается)». Словарь `reason` — как есть.

**Job** — `platform/domain/src/questionnaire/questionnaire/job/remind-idle-questionnaires.job.ts`:

| Поле | Значение |
|---|---|
| Def | `RemindIdleQuestionnairesJobDef` |
| `name` | `remindIdleQuestionnaires` |
| `label` | «Напоминания о незавершённых анкетах» |
| `description` | «Раз в 5 минут обходит обычные анкеты в работе без ответа: через сутки и через неделю простоя приглашает продолжить. Анкету не закрывает.» |
| `schedule` | как есть (`INTERVAL_MS`) |
| `scans` | `[QuestionnaireArDef]` |
| `emits` | `[QuestionnaireEvents.continueInvite]` |

Реэкспорт констант из файла Job — `INTERVAL_MS`, `INVITE_AFTER_HOURS`, `INVITE_AFTER_IDLE_MS`, `REINVITE_AFTER_DAYS`, `REINVITE_AFTER_IDLE_MS`; `contract.ts` — то же; паспорт модуля (`jobs`), комментарий `contract.ts` («два Job (напоминания и сверка дел)»), `questionnaireMap`, если там есть обход, — по новому имени.

### 5.2. Прикладной слой анкеты

`RemindIdleQuestionnairesJob` — `backend/questionnaire/src/questionnaire/job/remind-idle-questionnaires.job.ts`: `findIdle({ idleMs: INVITE_AFTER_IDLE_MS, at, kinds: ['standard'] })` → `job.forEach`: `needsSweep(at)` нет — `ok()`; иначе `sweepIdle(at)` и `uow.register`. Регистрация в `questionnaire.module.ts` — `remindIdleQuestionnaires`. `AbandonUc` — `questionnaire.abandon(this.now())`.

### 5.3. UI `questionnaire`

- **Уходят:** `questionnaire-warning.notification.ts`, `questionnaire-closed.notification.ts` (`platform/ui/src/questionnaire/fill-questionnaire/`), их `*.ncode.ts` и `*.ncode.test.ts` (`frontend/questionnaire/logic/src/fill-questionnaire/`), `*.view.ts` (`frontend/questionnaire/chat/src/fill-questionnaire/`); строки в `questionnaire.ui-module.ts`, `platform/ui/src/index.ts`, `questionnaire-codes.ts`, `questionnaire-chat.views.ts`, `runners/bot/src/ui/open-school-bot.ui-app.ts`, `open-school-bot.preview.test.ts` (+ устаревшие снимки).
- **`QuestionnaireContinueNotificationDef`:** JSDoc — «Анкета простаивает сутки, затем неделю: респондента зовут продолжить; ссылка — экран анкеты»; `description` — «Респондент начал анкету и перестал отвечать: напоминание через сутки и через неделю простоя — ответы сохранены, приглашение на набор — только после анкеты.» `label`, `reads`, `data`, `links`, `examples` — как есть.
- **Представление `QuestionnaireContinueView`** (образец ui из spec, без рода):
  - с курсом: `⏳ Анкета по курсу «JavaScript с нуля» не закончена — осталось вопросов: 3. Ответы сохранены, продолжишь с того же места. Приглашение на набор приходит только тем, кто заполнил анкету.`
  - без курса: `⏳ Анкета не закончена — осталось вопросов: 3. Ответы сохранены, продолжишь с того же места. Приглашение на набор приходит только тем, кто заполнил анкету.`
- `ReminderData` — JSDoc: данные напоминания «продолжим» (без «скоро закроется»); `questionnaire-world.test-kit.ts` — комментарий payload без `abandonWarning`.

### 5.4. UI `courses` — экран желания

- **`CourseWishScreenDef`:** `reads` += `GetRespondentViewUcDef`; `data` += `remaining: v.optional(integer ≥ 1)` — «Сколько вопросов анкеты осталось, считая текущий; нет — анкеты нет или её прогресс не прочитан». Пример `pending` += `remaining: 3`; новый пример `pendingNoProgress` — «Ждёт анкету, прогресс не прочитан» (без `remaining`, с `questionnaireId`). JSDoc экрана — о прогрессе.
- **`CourseWishScreenCode.load`:** при `canResume` — id открытой анкеты (как есть), затем `getRespondentView({ questionnaireId })`: в работе и есть вопрос → `remaining = QuestionnaireProgress.remaining(question)`; отказ чтения или анкета не в работе — без `remaining`, экран открыт, «Продолжить анкету» по-прежнему по `questionnaireId`. JSDoc класса — «отказ чтения анкет прячет только «Продолжить анкету», отказ чтения прогресса — только число».
- **`CourseWishView`**, состояние `pending`:
  - с `remaining`: `📝 Анкета по курсу «JavaScript с нуля» ждёт ответов — осталось вопросов: 3. Пока она не завершена, твоё желание пройти курс не учтено: приглашение на набор придёт только после анкеты.`
  - без: `📝 Анкета по курсу «JavaScript с нуля» ждёт ответов. Пока она не завершена, твоё желание пройти курс не учтено: приглашение на набор придёт только после анкеты.`
  - остальные состояния — как есть.

**Контракт между слоями:** UI читает `continueInvite` (payload как есть) и `getRespondentView` (как есть); из домена уходит только событие `abandonWarning` — его потребитель (`questionnaireWarning`) уходит в той же фазе. Согласовано tech-lead'ами домена и UI.

## 6. Сохраняемое поведение

Не применяется (новое поведение). Не меняются и должны остаться зелёными без правки ожиданий: тесты карточки «Мои задачи», ER и сверки дел анкет (Ф1–Ф2), `questionnaireInvited`, экран «Анкета», модуль желаний (`abandon-wish.er.test.ts` — `reason: 'timeout'` как лежащий словарь), e2e `wish-questionnaire.e2e.test.ts` («ждёт ответов» остаётся в тексте).

## 7. Случаи

От очевидного к неочевидному. Вид — **красный по контракту**, если не сказано иное. `T0` — последняя активность.

**Ar — домен** (`platform/domain/src/questionnaire/questionnaire/questionnaire.ar.test.ts`, describe `sweepIdle` и `needsSweep` переписываются целиком):

1. Простой 23 ч — `ok`, состояние и события не меняются.
2. 24 ч — `continueInvitedAt = at`, `continueReinvitedAt` нет, `updatedAt = T0`, статус `in_progress`, одно `continueInvite`.
3. Повтор на первой ступени (25 ч после первого) — ни события, ни правки состояния.
4. 7 сут после первого — `continueReinvitedAt = at`, `continueInvitedAt` прежний, `updatedAt = T0`, одно `continueInvite`.
5. 7 сут без первого флага (обход пропустил сутки) — одно `continueInvite`, ставится только `continueReinvitedAt`.
6. 30 сут после обоих флагов — ничего; статус `in_progress`, `abandonReason` нет (анкета не закрывается).
7. `invited` на 30 сут — ничего (было: закрытие на 9 ч).
8. `needsSweep`: 23 ч `false` → 24 ч `true` → после ступени 25 ч `false` → 7 сут `true` → после ступени 30 сут `false`; `completed` и `invited` — `false`.
9. После ответа напоминания идут заново с первого: оба флага стоят, ответ в `T1`, `sweepIdle(T1 + 24 ч)` — `continueInvite`, `continueInvitedAt = T1 + 24 ч`.
10. Сбросы флагов (существующие случаи `start`, `answer` с шагом и без, `goBack`, `keepAnswer`, отклонённый ответ «флаги не меняются») — `warnedAt` заменяется на `continueReinvitedAt`; критерий «ответ сбрасывает оба флага» — случай «принятый ответ без шага».
11. `abandon(at)` — причина `by_user` в состоянии и событии (строка `timeout` из `it.each` уходит); «повтор на abandoned» и «на completed — NOT_ACTIVE» — с новым вызовом.

**Состояние — домен** (`questionnaire.state.test.ts`):

12. Лежащая запись с `warnedAt` (и `continueInvitedAt`) читается; в разобранном состоянии `warnedAt` нет, `continueInvitedAt` на месте.

**Job — прикладной** (`backend/questionnaire/src/questionnaire/job/remind-idle-questionnaires.job.test.ts`, перенос `sweep-abandoned-questionnaires.job.test.ts`):

13. Отбор: `findIdle({ idleMs: INVITE_AFTER_IDLE_MS, at, kinds: ['standard'] })` (ожидание — константа, значение держит Ar).
14. 30 сут простоя без флагов — одно `continueInvite` (payload — ссылка анкеты), запись в работе, `abandonReason` нет (было: «9 ч → abandoned»).
15. Повтор на той же ступени (25 ч дважды) — одно событие, запись пишется один раз (как есть, новые часы).

**Smoke модуля** (`questionnaire.module.test.ts`): 16. `runJob(RemindIdleQuestionnairesJobDef)` на 24 ч — `{ processed: 1, failed: 0 }`, на диске `continueInvitedAt`, статус `in_progress` (было: «9 ч, закрыта»).

**Сборка и раннер:** 17. `runners/assembly/tests/open-school-app.test.ts`, `JOBS` — `remindIdleQuestionnaires` вместо `sweepAbandonedQuestionnaires` (*правка ожидания*). 18. `runners/bot/tests/helpers/test-app.test.ts` — Job по новому имени, `advance(INVITE_AFTER_IDLE_MS)` даёт `continueInvite` (*правка имени*).

**UI `questionnaire`:**

19. Снимки примеров `questionnaireContinue` `course`, `noCourse` — новые тексты (5.3) (*правка снимка*, красный — старый текст).
20. `runners/bot/src/ui/open-school-bot-questionnaire.test.ts`, «продолжим» — точный текст с курсом из 5.3 (*правка ожидания*); тесты «скоро закроется» и «закрыта по простою» уходят; в тесте Лайкерта строка `said('закрыта из-за долгого перерыва')` уходит (уведомления нет в наборе).
21. `questionnaire-warning.ncode.test.ts`, `questionnaire-closed.ncode.test.ts` — уходят вместе с кодом (таблица удалённых — в сдаче).

**UI `courses`** (`frontend/courses/logic/src/wish-course/course-wish.scode.test.ts`):

22. pending с открытой анкетой (вопрос 2 из 3) — в данных `remaining: 2`; `getRespondentView` прочитан по id найденной анкеты.
23. pending, отказ `getRespondentView` — экран открыт, `remaining` нет, «Продолжить анкету» доступно.
24. не pending и pending без анкеты — `getRespondentView` не читается.
25. Снимки примеров `courseWish` `pending`, `pendingNoProgress` — тексты 5.4 (*правка и новый снимок*).

**Не проверяем повторно:** состав модуля, `emits`, `label` Job, рёбра уведомлений — снимок состояния (`docs:gen --check`) и граф; «осталось» = `total − index + 1` — `questionnaire-progress.test.ts`; ветки статусов `findIdle` — `RepoContract`; прочие состояния экрана желания — их тесты как есть; текст без курса у напоминания и без прогресса у экрана — снимками примеров.

## 8. Критерии приёмки фазы

- Тесты Ar: 23 ч — ничего, 24 ч — первое, повтор — ничего, 7 сут — второе, 30 сут — ничего и статус «в работе»; ответ сбрасывает оба флага (случаи 1–10).
- В графе нет `abandonWarning`, `questionnaireWarning`, `questionnaireClosed`, `sweepAbandonedQuestionnaires`: `bunx dmg-core show <id>` — не найдено; есть `remindIdleQuestionnaires`.
- `grep -rn "Ты начал" frontend/` — пусто; `grep -rn "warnedAt\|abandonWarning\|WARN_AFTER\|ABANDON_AFTER" platform backend frontend runners --include=*.ts` — пусто.
- `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts` — зелёный; последняя фаза — **гейт работы** `flock ~/.cache/heavy-run.lock bun run check` — зелёный.

**Правила:** DOM-06 (ступень решает Ar, Job отбирает и фиксирует), API-06 (пороги — экспортируемые константы; `job.forEach`), D-125 `dmg-core` (`F.service` у служебного поля), D-128 (`RepoContract` — `findIdle` как есть), CODE-01 (переименование файлов — пара домен/прикладной), CODE-04 (JSDoc), TST-08 (точный текст — снимок примера или e2e, не оба для одного примера), класс вместо функции-помощника.

## 9. Документы

- `platform/domain/docs/questionnaire.md` § 6, абзац «Брошенную анкету ведёт обход…» → «Начатую анкету по простою не закрывают: она ждёт, пока человек её завершит или прервёт, и висит делом в «Моих задачах». Обход по расписанию дважды зовёт продолжить — через сутки и через неделю простоя, дальше тишина. Любое действие человека — ответ, возврат, «оставить», пропуск уточнения — активность и сбрасывает этот счёт. Анкеты, закрытые по простою раньше, остаются закрытыми (`timeout` в причине).»
- `docs/product/about/product.md:54` — «брошенная анкета: приглашение через 3 ч, предупреждение через 6 ч, закрытие через 9 ч» → «незавершённая анкета не закрывается: напоминания через сутки и через неделю простоя, дело в «Моих задачах»».
- `docs/guides/architecture/layout.md:26` — список `F.service`: `warnedAt` → `continueReinvitedAt`.
- `docs/roadmap/discussion.md:28` — «долгое бездействие закрывают доменные механизмы — sweep анкет, задачи-продолжения» станет неверным: «sweep анкет» → «дело анкеты в «Моих задачах» (анкета по простою не закрывается)».
- `platform/ui/docs/questionnaire.md` § 1 «Напоминания о простое — уведомления модуля со ссылкой обратно на экран» — верно, не правится.
- Комментарии кода: паспорт и `contract.ts` анкет, `questionnaireMap` (если упоминает обход брошенных), JSDoc Ar, Job, `ReminderData`, `marks.test.ts` (комментарий о служебных полях: `warnedAt` → `continueReinvitedAt`).
- Состояние `docs/state/` — `bun run docs:gen`; `bun run graph` — для `docs:links`.
- `CHANGELOG.md` — не правится (шаг выпуска).

## 10. Данные (data-keeper)

**Затронутые записи.**

| Файл | Что | Сколько | Защищено git |
|---|---|---|---|
| `data/questionnaires/questionnaires.json` | `warnedAt` перестаёт читаться; новое необязательное `continueReinvitedAt`; записи по простою больше не закрываются | все записи файла — при первой записи любой анкеты файл переписывается целиком (`JsonFile`), `warnedAt` исчезает у всех | нет |
| `data/task/tasks.json`, `data/wish/` | не меняются фазой (дела анкет не закрываются по простою — их закрывают только `completed` / `abandoned`) | — | нет |

**Совместимость чтения.**

| Поле | Было | Станет | Совместимо | Действие |
|---|---|---|---|---|
| `warnedAt` | `F.service`, необязательное | нет в схеме: `v.object` отбрасывает ключ при разборе | да — случай 12 | — (значение — служебный флаг снятой ступени, человек его не видит) |
| `continueInvitedAt` | первое напоминание через 3 ч | первое напоминание через сутки | да | лежащий флаг (получил «через 3 ч») считается первым напоминанием: первое новое не придёт, второе — через неделю простоя (план § 5) |
| `continueReinvitedAt` | — | необязательное | да | — |
| `abandonReason: 'timeout'` | закрыта по простою | словарь тот же | да | закрытые остаются закрытыми (решение Нурболата, вопрос 2 — A) |
| `status: 'in_progress'` | закрылась бы на 9 ч | висит | да | — |

**Путь** — без миграции.

**Идущее.** На выпуске анкеты «в работе» простаивают меньше 9 ч (старый обход закрыл остальные) — массовой рассылки при старте нет: у кого `continueInvitedAt` уже стоит, ждут второго (неделя); у кого нет — первое через сутки простоя. Старые сообщения «скоро закроется» и «закрыта» в чатах: кнопка-ссылка — адрес экрана в таблице ссылок беседы (`kind: 'open'`), Def уведомления для неё не нужен; действий у этих уведомлений не было — снимки бесед читаются.

**Откат** на прежнюю версию: прежняя схема знает `warnedAt` как необязательное — записи без него читаются; `continueReinvitedAt` прежний `v.object` отбросит. Прежний каскад закроет по `timeout` анкеты, простаивающие больше 9 ч (все, что висели после выпуска), и пришлёт «закрыта» — в шаги выпуска (план § 5 уже говорит об откате и задачах).

**Копия** — общий шаг выпуска (`bun run backup`); отдельной не нужно: значимые поля не меняются.

**Вопрос человеку** — нет: живые данные фаза не трогает, формат совместим в обе стороны.

## 11. Не покрыто платформой

Подпись кнопки-ссылки уведомления — подпись экрана-цели, своей у ссылки нет (spec SC-3 рисует «▶️ Продолжить анкету», будет «Анкета» — как сейчас). Обход не нужен: план § 2 оставил ссылку как есть. Кандидат — раздел 13.

## 12. Комнаты

Одна комната (эта), эстафета test-designer → developer, ритм «по одному».

1. **Домен и прикладной:** случаи 1–11 (Ar), 12 (состояние), 13–15 (Job, вместе с переименованием), 16–18 (smoke, сборка, раннер). Файлы: `platform/domain/src/questionnaire/**`, `backend/questionnaire/src/**`, `runners/assembly/tests/open-school-app.test.ts`, `runners/bot/tests/helpers/test-app.test.ts`.
2. **UI:** 19–21 (`questionnaire`, уход двух уведомлений), 22–25 (`courses`). Файлы: `platform/ui/src/{questionnaire,courses}/**`, `platform/ui/src/index.ts`, `frontend/{questionnaire,courses}/**`, `runners/bot/src/ui/**`.
3. **Документы** — раздел 9, состояние.

Гейт шага — `bun test <файл>`; гейт фазы — `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts`; гейт работы — `flock ~/.cache/heavy-run.lock bun run check`. Модель — Opus.

## 13. Риски, решено без человека, вопросы

**Риски.**

- **Висящие навсегда анкеты.** Анкета не закрывается — `findIdle` будет отдавать их каждые 5 минут, `needsSweep` отсекает без записи. Объём — десятки; чтение файла целиком — как сейчас.
- **Лежащий `continueInvitedAt`** (получил «через 3 ч» до выпуска) — первое новое напоминание не придёт, только второе через неделю. Принято планом § 5.

**Решено без человека.**

| Вопрос | Выбранное | Как переиграть |
|---|---|---|
| Отсчёт второго напоминания (tech-lead домена) | неделя простоя от последней активности (критерий плана «7 сут — второе»), а не неделя после первого | дёшево: порог `REINVITE_AFTER_IDLE_MS` |
| Простой ≥ недели без первого флага (tech-lead домена) | одно напоминание (второе), не два подряд | дёшево |
| Анкета `invited` (tech-lead домена) | по простою не закрывается и не напоминается — правило «не закрывать» одно на все анкеты; Job и так берёт только `standard` | дёшево: ветка в Ar |
| `abandon` с причиной `timeout` (tech-lead домена) | метод знает только `by_user`; `timeout` — в словаре для лежащих записей | дёшево |
| Имена порогов (tech-lead домена) | `INVITE_AFTER_*` остаётся первым порогом (24 ч), новое — `REINVITE_AFTER_*`; поле — `continueReinvitedAt` рядом с `continueInvitedAt` | дёшево |
| Находка 6 ревью Ф1 (tech-lead UI) | не выносим: третьего потребителя «названия курса из `refs`/`ownerInfo`» нет — экран желания читает курс по своим параметрам | дёшево: вынос в `fe-app` при третьем |
| Подпись ссылки напоминания (tech-lead UI) | как есть — подпись экрана «Анкета» (план § 2) | дёшево, если `dmg-ui` даст подпись ссылки; кандидат в очередь — «подпись кнопки-ссылки уведомления» |
| Экран желания без прогресса (tech-lead UI) | текст без числа, кнопка «Продолжить» остаётся | дёшево |

**Вопросы наверх:** нет.

## 14. Вердикты

- **tech-lead домена и прикладного слоя:** согласен — ступени сверены с `sweepIdle`, `needsSweep`, `findIdle` и единственным Job (`who-calls`: вызывающих `abandonWarning` и Job по графу нет; потребитель события — уведомление `questionnaireWarning`, уходит в фазе); `abandon('timeout')` вызывает только `sweepIdle`; пороги — константы домена; сверка и ER дел не затронуты.
- **tech-lead UI и канала:** согласен — уход двух уведомлений перечислен по всем местам (Def, код, представление, реестры, приложение бота, примеры, снимки, тесты; `grep` по именам); экран желания читает прогресс тем же `getRespondentView` + `QuestionnaireProgress`; тексты — образцы spec; находка 6 снята с причиной.
- **test-designer:** согласен — у каждого критерия фазы случай (ступени 1–8, сброс 9–10, не закрывается 6, 14; граф и `grep` — проверки раздела 8); уровни — Ar, состояние, Job, smoke, сборка, снимки, код экрана; повторов по уровням нет, удаляемые тесты — с кодом, который они защищали.
- **data-keeper:** согласен — `warnedAt` отбрасывается при разборе без потери значимого (случай 12), новое поле необязательное, откат читает новые записи; лежащий `continueInvitedAt` и анкеты на выпуске разобраны; закрытые по `timeout` не трогаются; миграции и вопроса человеку нет.

## 15. Сдача

**Статус — готово.** Эстафета test-designer → developer одной комнатой, ритм «по одному»: Ar (случаи 1–11) → состояние (12) → Job, smoke, сборка, раннер (13–18) → экран желания (22–24) → уход двух уведомлений и текст напоминания (19–21, 25) → документы. Красные до кода по делу: Ar — 11 из 98 (ступени 3/6/9 ч, `abandon` без причины); Job и smoke — модуль `remind-idle-questionnaires` не найден; экран желания — нет `remaining` и чтения прогресса; снимки — старые тексты, таблица полноты — нет строки `pendingNoProgress`.

**Сделано:** ступени `sweepIdle`/`needsSweep` — сутки и неделя, без закрытия и предупреждения (общий выбор ступени — приватный `dueReminder`); `warnedAt` → `continueReinvitedAt`; пороги `INVITE_AFTER_*` (24 ч), `REINVITE_AFTER_*` (7 сут), `WARN_*`/`ABANDON_*` удалены; `abandon(at)` — только `by_user`; событие `abandonWarning` удалено, описания `continueInvite`, `abandoned`, `AbandonReason`; Job `remindIdleQuestionnaires` (Def и класс — `git mv`), паспорт, `contract.ts`, `questionnaireMap`; `AbandonUc`; уведомления `questionnaireWarning`, `questionnaireClosed` удалены по всем местам раздела 5.3; текст `questionnaireContinue`; экран желания — чтение `getRespondentView`, `remaining`, пример `pendingNoProgress`, текст ждущего; документы раздела 9; граф и состояние перегенерированы.

**Отступления от брифа (с причиной):**

1. **Сбросы флагов (случай 10) и разбор лежащей записи (случай 12) — зелёные сразу, без красного.** Сбросы: `change` разбирает черновик схемой состояния, и неизвестный до правки `continueReinvitedAt` отбрасывался сам — красный по контракту не получить; после правки схемы тесты держат удаление (проверено: без `delete draft.continueReinvitedAt` в `proceed` — красный). Случай 12 написан после правки схемы (ритм сбился на шаге), на прежней схеме `warnedAt` в выходе остался бы — тест по делу.
2. **`sweepIdle` возвращает `Result<void, never>`** — отказа больше нет; Job не проверяет результат (`questionnaire.sweepIdle(at); uow.register(...)`), как и требует тип.
3. **Критерий раздела 8 `grep … WARN_AFTER` по всему коду** находит `WARN_AFTER_DAYS` потоков (`student.types.ts`) — чужое и другое; по анкетам — пусто (`grep -rn "warnedAt\|abandonWarning\|WARN_AFTER_HOURS\|ABANDON_AFTER" …` — только строка случая 12).
4. **`data/jobs/last-runs.json`** (история прогонов планировщика по имени задания) — в разделе 10 не было: у `remindIdleQuestionnaires` истории нет — первый прогон по интервалу (5 мин) после старта, без `runAtStart`; строка `sweepAbandonedQuestionnaires` остаётся в файле лишней и ничего не запускает. Данные людей не затронуты.

**Проверки:** `bun test` — Ar (100), состояние (8), `backend/questionnaire` целиком (92), `frontend/questionnaire/logic` (77) и `chat` (12), `frontend/courses/logic` (68) и `chat` (3), `platform/ui` (2), `runners/bot` — `open-school-bot.preview` (525, снимки обновлены `-u`: 3 изменены, 1 новый, 6 удалены), `open-school-bot-questionnaire` + `test-app` (16), `runners/assembly/tests/open-school-app` (17); `tsc --noEmit` — `platform/domain`, `platform/ui`, `backend/questionnaire`, `backend/wish`, `frontend/{questionnaire,courses}/{logic,chat}`, `runners/{assembly,bot}`; `dmg-core show` — `abandonWarning`, `questionnaireWarning`, `questionnaireClosed`, `sweepAbandonedQuestionnaires` — нет узла, `remindIdleQuestionnaires` — есть; `grep "Ты начал" frontend/` — пусто; гейт фазы `flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts` — зелёный (96 с; подсказка «затронут формат хранения → data-keeper» — раздел 10).

**Все ли крайние случаи:** да для фазы — ступени до, на и после порога, повтор, пропущенная первая ступень, 30 сут, `invited`, завершённая, сброс ответом и новый отсчёт; лежащая запись с `warnedAt`; Job — 30 сут без флагов не закрывает; экран — прогресс есть, отказ чтения, не читается без анкеты.

**Лишних тестов нет.** Удалённые тесты:

| Тест | Что защищал | Где покрыто / почему не нужно |
|---|---|---|
| Ar «6 ч: warnedAt…, abandonWarning», «9 ч: abandoned timeout», «9 ч с warnedAt — закрывается», «повтор после предупреждения», «invited: 9 ч — закрывается» | ступени предупреждения и закрытия | поведения больше нет; «не закрывается» — случаи 6, 7 |
| Ar `abandon` строка `timeout` в `it.each` | причина `timeout` у операции | операция её больше не принимает; словарь — разбор лежащей записи (`restore('abandoned')` с `timeout`, случай 11) |
| Job «9 ч → abandoned, timeout» | закрытие обходом | заменён случаем 14 (30 сут — не закрыта) |
| smoke «runJob: 9 ч, закрыта» | запись закрытия на диск | заменён случаем 16 (флаг на диске) |
| `questionnaire-warning.ncode.test.ts`, `questionnaire-closed.ncode.test.ts` | данные и ссылки двух уведомлений | код удалён вместе с ними |
| бот: «скоро закроется», «закрыта по простою», строка «закрыта из-за долгого перерыва» в тесте Лайкерта | доставка и тексты двух уведомлений; что отказ Лайкерта не шлёт «закрыта» | уведомлений нет в наборе — слать нечего |
| снимки `questionnaireWarning`, `questionnaireClosed` (по 2) | тексты примеров | Def удалены |

**Аудит тестов** (тесты удалялись; `bun scripts/test-audit/diff-mutants.ts --base f1c483c9c --modules questionnaire --only questionnaire.ar.ts,remind-idle,abandon.uc,questionnaire.state.ts`, 253 мутанта, 179 с): потерянная защита — 1: `abandon` на `invited` (раньше её держал удалённый случай «invited: 9 ч — закрывается») → добавлен случай «invited → abandoned, by_user»; новый код — 5 выживших: гард статуса `dueReminder` с `abandoned` → в `needsSweep` добавлена строка «прерванная анкета — false» (оба проверены ручной порчей кода: красный); `requested`/`declined`/`not_started` — не статусы анкеты (эквивалентные мутанты); снятие `delete` флагов при завершении — у завершённой анкеты напоминаний нет, поведения не видно (жил и на базе с `warnedAt`). Живы и на базе — 77, старые дыры, вне фазы.

**Сомнения для ревьюера:**

- **Шаг обхода 5 минут при порогах «сутки» и «неделя»** — точность избыточна, а висящие анкеты читаются каждые 5 минут (`needsSweep` отсекает без записи). Альтернатива — шаг в час; выгода — меньше чтений файла, цена — напоминание до часа позже и правка Def. Бриф оставил как есть.
- **Лежащий `continueInvitedAt`** (получил «через 3 ч» до выпуска) — первое новое напоминание этому человеку не придёт, только второе через неделю. Альтернатива — считать флаг первой ступени, только если он не раньше `updatedAt + сутки`; выгода — у всех два напоминания, цена — правило о старых данных в Ar навсегда. План § 5 принял как есть.

**Хвосты:**

- Бриф Ф2 и план называли файл анкет `data/questionnaire/questionnaires.json`, на деле — `data/questionnaires/questionnaires.json` (`runners/assembly/src/data-layout.ts`).
- Подсказка гейта «затронут формат хранения → data-keeper» сработала и здесь — на этот раз по делу (схема состояния).
