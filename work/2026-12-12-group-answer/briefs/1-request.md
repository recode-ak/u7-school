# Бриф Ф1. Заявка: «дошла», отказ со словом, «приняли»

> Процесс — `docs/product/processes/shared/design.md` («Бриф фазы»), реализация — `shared/implementation.md`. План — [plan.md](../plan.md) § 3–4, Ф1. Бриф — заказ исполнителям: работают по нему, spec не читая. Комната брифа: tech-lead домена, tech-lead UI, ui (тексты), test-designer домена и UI, data-keeper, security-auditor (триггеры сработали — ниже). Дата — 2026-12-12.

## 1. Цель и режим

Подавший заявку в группу студентов слышит каждое решение о ней: сразу после заявки — «дошла», при отказе — «не приняли» с причиной-правилом и словом организатора, при принятии организатором — «приняли» со ссылкой на группу. Организатор отклоняет со своим необязательным словом и до решения видит, что человек получит, и что написать ему бот не сможет, если личный чат закрыт.

Режим — **новое поведение**; права, гонка решений, «Мои задачи», уведомления организаторам — **поведение сохраняется** (К-8).

## 2. Границы

**Трогаем:**

- домен `stream` / агрегат `group-participant` ([docs/state/open-school/stream/](../../../docs/state/open-school/stream/)): состояние заявки, переходы `decline`, `approve`; события `joinDeclined`, `joinApproved`; UC `declineJoinRequest` (Def и реализация в `backend/stream`);
- UI `streams`: три новых уведомления, экран `groupRequest`, общие тексты `student-group-data.ts`;
- UI `tasks`: экран `myTasks` (действие `decline`, карточка заявки);
- реестры: `platform/ui/src/index.ts`, `streams.ui-module.ts`, `frontend/streams/logic/src/streams-codes.ts`, `frontend/streams/chat/src/streams-chat.views.ts`, `runners/u7-bot/src/ui/open-school-bot.ui-app.ts`, `open-school-bot.preview.test.ts`; описание реакции `runners/u7-bot/src/ui/open-school-student-group.community.ts` (строка «ничего не пишет человеку»).

**Не трогаем (вне фазы):** исключение (`excludeOutsider`, `outsiderExcluded`, `GROUP_OUTSIDER_CONFIRM`, экран `groupOutsiders`, действие `exclude` карточки) — Ф2; задержка, Job, «ещё ждёт» — Ф3; реакции бота (одобрение и отклонение в Telegram) — как есть; ER закрытия дел и сверка `syncOrganizerTasks` — как есть; канал (`dmg-ui`) — без правок.

## 3. Было → станет

| Где | Было | Станет |
|---|---|---|
| `GroupJoinRequestVo` | `status`, `by?`, `requestedAt`, `decidedAt?` | + `note?` — слово организатора при отказе |
| `GroupParticipantAr.decline(at)` | заявка → `declined`, событие `{ participantId }` | `decline(note, at)`: пишет `request.note`, если слово есть; событие + `userId`, + `note?` |
| `GroupParticipantAr.approve(at)` | событие `{ participantId, by: 'organizer' }` | + `userId` |
| `requestJoin` с основанием | событие `{ participantId, by: 'basis' }` | без изменений — `userId` **нет** (так «приняли» не уходит одобренному по основанию) |
| повторная заявка после отказа | заявка перезаписывается | то же; прежнее слово уходит вместе с прежней заявкой |
| `declineJoinRequest` | вход `{ participantId }` | вход + `note?` (`OrganizerNoteVo`) |
| подавший после заявки без основания | тишина | уведомление `groupJoinRequestReceived` |
| подавший после отказа | тишина | уведомление `groupJoinDeclined` |
| подавший после «Принять» организатора | тишина | уведомление `groupJoinApproved` |
| «❌ Отклонить» на `groupRequest` и «❌ Отклонить заявку» на `myTasks` | `confirm` «Отклонить заявку? … бот ему ничего не напишет» → «Да» | `fields: ['note']` с правкой смысла, без `confirm`: шаг поля «Слово организатора» — он же подтверждение; «След.» отклоняет без слова, введённое слово — со словом |
| подсказки и описания «бот ему ничего не напишет» | на двух экранах, в общем тексте, во view карточки и в описании реакции | «бот напишет ему причину» |
| строка о закрытом личном чате | нет | на `groupRequest` и карточке заявки `myTasks`, если `directChannel: 'blocked'` |

## 4. Что уже есть

- **Слово с обрезкой и пределом** — `DeclineReasonVo` в `platform/domain/src/stream/student/uc/decline-enrollment-request.uc.ts`: повторить приём (смысл и описание до `transform`, обрезка, предел 500); отличие — пустое после обрезки не ошибка, а «слова нет». Общий Vo с причиной отказа в поток не выносим (plan § 8).
- **Ar пишет причину и шлёт её в событии** — `StudentAr.decline(reason, at)` (`student.ar.ts`).
- **Уведомление с причиной из события** — `enrollmentDeclined`: Def `platform/ui/src/streams/decide-enrollment-request/enrollment-declined.notification.ts`, код `frontend/streams/logic/src/decide-enrollment-request/enrollment-declined.ncode.ts` (+ тест), вид `frontend/streams/chat/src/decide-enrollment-request/enrollment-declined.view.ts`; примеры длинной и Markdown-причины — `LONG_DECLINE_REASON`, `MARKDOWN_DECLINE_REASON` (`streams/shared/enrollment-request-data.ts`) — взять те же константы.
- **Получатель из payload** — `recipients: { from: 'payload', fields: ['userId'] }`; поле без значения — не адресат (`RecipientList`), поэтому необязательный `userId` в `joinApproved` и есть фильтр «только по решению организатора».
- **Действие с полем входа UC вместо подтверждения** — `decline` экрана `enrollmentRequest` (`fields: ['reason']`, код `command: ({ params, input }) => ({ …, reason: input.reason })`). Правка смысла поля — `fields: [{ name, meaning: { label, hint }, show? }]` (D-UI-151, гайд `node_modules/dmg-ui/docs/guides/frontend-tasks-fields.md`).
- **Ссылка школы в группу** — `GetGroupInviteUcDef` (читает вызывающий про себя, URL — только при основании; одобренная организатором заявка — основание), поле `GroupInviteUrlField` (`streams/shared/group-invite-data.ts`).
- **Хаб школы** — `SchoolHubScreenDef` (`platform/ui/src/school/explore-school/school-hub.screen.ts`): потоки, отзывы, сообщество.
- **`directChannel`** — уже в выходе `GetUsersByIdsUcDef` (`UserView`: `'open' | 'blocked'`, нет поля — считается `open`); оба экрана уже читают `getUsersByIds`.

Не создаём заново: второго чтения пользователя, своего фильтра получателей, своего экрана со ссылкой на группу (см. § 10).

## 5. Контракты

### Домен (`platform/domain/src/stream/group-participant/`)

- `GroupJoinRequestVo` + `note: v.optional(F.string('Слово организатора при отказе — его увидит подавший'))`.
- `OrganizerNoteVo` — экспорт рядом с состоянием участника (`group-participant.state.ts` или свой файл модуля по `dmg-architecture`; не в файле UC: в Ф2 его берёт `excludeOutsider`), через `contract.ts`: `F.meaning(v.string(), { label: 'Слово организатора', hint: 'Его увидит человек' })`, `v.description(…)`, обрезка краёв, `maxLength(500, 'Слово организатора — не длиннее 500 символов')`, пустое после обрезки → `undefined`. Тип выхода — `string | undefined`.
- `GroupParticipantAr.decline(note: string | undefined, at: Timestamp)` — `note` пишется в `request.note` только если есть; событие `joinDeclined.make({ participantId, userId, ...(note ? { note } : {}) })`.
- `GroupParticipantAr.approve(at)` — событие + `userId`.
- `GroupParticipantEvents.joinDeclined.payload` — `{ participantId, userId: F.uuid('подавшего заявку'), note: v.optional(F.string('Слово организатора, как он его ввёл')) }`; описание события — «…подавшему бот пишет об отказе».
- `GroupParticipantEvents.joinApproved.payload` — + `userId: v.optional(F.uuid(…))`, описание поля: «кому сообщить о решении организатора; при одобрении по основанию (`basis`) поля нет».
- `DeclineJoinRequestUcDef.input` — `{ participantId, note: v.optional(OrganizerNoteVo) }`; док-комментарий и `description` — без «человеку бот не пишет».
- `backend/stream/src/group-participant/uc/decline-join-request.uc.ts` — передаёт `note` в Ar; док-комментарий поправить.

### UI (`platform/ui/src/streams/`, `platform/ui/src/tasks/`)

Все три уведомления — в `streams/decide-group-join/` (сторис организатора не меняется: уведомление к сторис не привязано), получатель — `{ from: 'payload', fields: ['userId'] }`:

| Def | Событие | `reads` | `data` | `links` |
|---|---|---|---|---|
| `GroupJoinRequestReceivedNotificationDef` (`groupJoinRequestReceived`) | `joinRequested` | — | `{}` | — |
| `GroupJoinDeclinedNotificationDef` (`groupJoinDeclined`) | `joinDeclined` | — | `{ note?: string }` — из payload как есть | `SchoolHubScreenDef` |
| `GroupJoinApprovedNotificationDef` (`groupJoinApproved`) | `joinApproved` | `GetGroupInviteUcDef` | `{ inviteUrl?: GroupInviteUrlField }` — от имени получателя; пусто или отказ чтения — поля нет, уведомление уходит | — |

Примеры: «дошла» — один; «не приняли» — со словом, без слова, длинное (500, `LONG_DECLINE_REASON`), Markdown (`MARKDOWN_DECLINE_REASON`); «приняли» — со ссылкой, без ссылки.

**Тексты (ui).** Вид — абзацы через пустую строку:

- `groupJoinRequestReceived`:
  ```
  📨 Заявка в группу студентов дошла

  Её посмотрят организаторы школы — обычно за пару дней. Ответ придёт сюда, в этот чат.
  ```
- `groupJoinDeclined` (строка «📝» и её абзац — только при слове):
  ```
  ❌ Заявку в группу студентов не приняли

  Группа студентов — для студентов потоков школы, её менторов и организаторов.

  📝 Слово организатора: <note>

  Посмотреть школу можно и без группы: в разделе «Школа» — какие идут потоки, что пишут студенты в отзывах, и сообщество школы, открытое всем. А запишешься на поток — в группу войдёшь без заявки.
  ```
  Кнопка — ссылка на `schoolHub` (подпись — `label` экрана).
- `groupJoinApproved`:
  ```
  ✅ Тебя приняли в группу студентов

  Группа — по ссылке: <inviteUrl>
  ```
  без ссылки — вторая строка «Группа — в списке твоих чатов в Telegram.»

**Экраны.**

- Общий текст в `streams/shared/student-group-data.ts`: `GROUP_REQUEST_CONFIRM` удаляется, вместо него `GROUP_DECLINE_NOTE` — правка смысла поля `note` для обоих экранов: подпись «📝 Слово организатора — необязательно»; подсказка — «Бот напишет человеку: заявку не приняли, группа — для студентов, менторов и организаторов школы, и где посмотреть школу без группы. Твоё слово он увидит под причиной. Нечего добавить — жми «След.»: заявка отклонится.» Как вопрос поля выглядит в беседе (строка «Введи: …», `fieldShow({ label: false })`) — решает developer по снимку примера; критерий — организатор видит на шаге (а) что слово необязательно, (б) что получит человек, (в) что «След.» отклоняет без слова.
- `groupRequest.actions.decline` и `myTasks.actions.decline`: `fields: [{ name: 'note', meaning: GROUP_DECLINE_NOTE }]`, `confirm` снят; `hint` — «Отказать — бот напишет ему причину»; `description` — «…бот пишет ему причину и слово организатора, если оно есть; подтверждение — шаг слова…». Описание экрана `myTasks` («Отклонить заявку» с подтверждением») — поправить так же.
- Коды экранов: `command` действия `decline` — `{ participantId, note: input.note }` (`group-request.scode.ts`; `my-tasks.scode.ts` — у `decide('groupJoinRequest')` для `decline` свой `command` с `note`, `approve` — как есть).
- Данные: `GroupRequestFields` + `directClosed: v.boolean()` («Личный чат подавшего с ботом закрыт — бот не сможет ему написать»); карточка `GroupJoinRequestCard` `myTasks` + то же поле. Ставит код экрана по `directChannel === 'blocked'` из уже прочитанного `getUsersByIds`; профиля нет или чтение отказало — `false`.
- Виды `group-request.view.ts` и `my-tasks.view.ts`: при `directClosed` — строка «✉️ Написать ему бот не сможет: личный чат с ботом закрыт. Напиши ему сам — ник в профиле»; без ника — «…Напиши ему сам, как найдёшь в профиле». У решённой заявки (`groupRequest` без действий) строки нет. Пояснение карточки в `my-tasks.view.ts` «…отклонишь — не войдёт, бот ему ничего не напишет» → «…отклонишь — не войдёт, бот напишет ему почему».
- Примеры экранов: `groupRequest` — `pending` с `directClosed: false` и новый `closed` (закрыт, с ником) и `closedNoNick`; `myTasks` — пример карточки с закрытым чатом.

## 6. Сохраняемое поведение (К-8)

Права (`canDecide`; несуществующему — `ACCESS_DENIED`), отказы (`NOT_FOUND`, `REQUEST_NOT_PENDING`), гонка организаторов (`catches`, «уже решено»), «Принять» без подтверждения, «Исключить» и «Оставить» с прежними подтверждениями, карточки и строки итога «Моих задач», уведомления организаторам `groupJoinRequest`, `studentGroupOutsider`, реакции бота, закрытие дел — без изменений. Существующие тесты этих мест меняются только там, где сверяют payload событий или подтверждение отказа.

## 7. Случаи

*test-designer домена и UI. Ритм — пачкой (работа по образцу): все тесты слоя → красный → код → зелёный.*

**Домен (`dmg-core` testing.md § 3).**

1. Ar: `decline('Набор в январе', at)` — `request.note` записано, событие `joinDeclined { participantId, userId, note }`. *Ar unit, `group-participant.ar.test.ts`.*
2. Ar: `decline(undefined, at)` — поля `note` нет ни в записи, ни в событии; `userId` в событии есть (ключи сверяются точно). *Ar unit.*
3. Ar: `approve` — событие `{ participantId, by: 'organizer', userId }`. *Ar unit.*
4. Ar: `requestJoin(true)` — событие `joinApproved { participantId, by: 'basis' }` **без** `userId` (точное сравнение) — фильтр «приняли». *Ar unit.*
5. Ar: отклонённая со словом заявка, новая `requestJoin(false)` — заявка `pending`, `note` нет. *Ar unit.*
6. UC: слово «  Набор в январе  » — в записи и событии обрезано; «   » — как без слова; 501 знак — отказ входа, ничего не записано; ровно 500 — принято. *UC, `decline-join-request.uc.test.ts`.*
7. UC: существующие случаи (отклонение без слова, `NOT_FOUND`, `REQUEST_NOT_PENDING`, ментор — `ACCESS_DENIED`) — ожидания payload + `userId`; в остальном без правок. *UC.*
8. UC `approveJoinRequest`: ожидание payload + `userId`. *UC, `approve-join-request.uc.test.ts`.*

Не проверяем повторно: чтение записей без `note` (поле необязательно; тесты чтения старых записей уже есть), Policy (`group-participant.policy.test.ts` — без изменений), ER закрытия дел (не читают новых полей).

**UI (`dmg-ui` testing.md, лист «Тесты UI»).**

9. Код `groupJoinDeclined`: слово из payload без изменений; без слова — `data` без `note`; ссылка — `schoolHub`. *ncode unit по образцу `enrollment-declined.ncode.test.ts`.*
10. Код `groupJoinApproved`: `inviteUrl` из `getGroupInvite` (`ReadStub`); пустой ответ и отказ чтения — `data` без `inviteUrl`. *ncode unit.*
11. «Приняли» не уходит одобренному по основанию: событие `joinApproved` без `userId` — получателей нет. *Самый низкий уровень, где видно доставку по манифесту (сервер UI или сборка — выбирает test-designer по пирамиде; один тест).*
12. Код `groupRequest`: `directClosed` — `true` при `blocked`, `false` при `open`, без поля и без профиля; `decline` вызывает UC с `{ participantId, note }`, без слова — без `note`. *scode unit, `group-request.scode.test.ts`.*
13. Код `myTasks`: то же для карточки заявки и `decline`; `approve` — вход прежний. *scode unit, `my-tasks.scode.test.ts`.*
14. Виды: строка «✉️» при `directClosed` — с ником и без; нет — строки нет; у решённой заявки нет. *view unit (`group-request.view.test.ts`, `my-tasks.view.test.ts`).*
15. Тексты трёх уведомлений, шаг поля «Слово организатора» и лимиты — примеры манифестов в `open-school-bot.preview.test.ts` (снимки, CH-01: длинное слово, Markdown). *Снимки примеров — без отдельных view-тестов на уведомления.*
16. Граф: `bun run graph` и правила UI (UI-13, UI-18 и др.) зелёные — новые узлы и рёбра. *Гейт, не тест.*

Не проверяем: экранирование и обрезку слова в коде (их делает транспорт; снимки Markdown и длинного — п. 15); подписи кнопок мастера (платформа).

## 8. Критерии приёмки фазы

- **К-1** — отказ: подавшему уходит «не приняли» с причиной-правилом и путём «Школа» (случаи 9, 15).
- **К-2** — слово организатора передаётся как есть; без слова сообщение уходит (1, 2, 6, 9).
- **К-4** — «дошла» со сроком «обычно за пару дней» (вопрос 1 — A) (15).
- **К-5** — «приняли» со ссылкой на группу; одобренному по основанию — ничего (3, 4, 10, 11).
- **К-6** (заявка) — организатор до отказа видит, что получит человек, и строку о закрытом чате (12–15).
- **К-7** (отказ) — в группу ничего не пишется: реакция `decline` не меняется (К-8).
- **К-8** — § 6, существующие тесты зелёные.

Правила: `dmg-core` — DOM-14 (часы параметром), ARC-02, ERR-07 (ввод не в лог); `dmg-ui` — UI-12, UI-13, UI-18, D-UI-151 (`fields`), D-UI-160 (мастер из одного поля), CH-01; проект — `process/rules.md`.

## 9. Данные и доступ

**Данные** (data-keeper; триггер — меняется состояние существующего агрегата). Затронуты записи `data/stream/…` участников группы (живые, не под git). Поле `request.note` необязательное: старые записи читаются без миграции; новый код пишет поле только при отказе со словом. Откат: старый код читает `GroupJoinRequestVo` схемой `v.object` — лишнее поле отбрасывается при чтении и пропадает при следующей записи (слово теряется, заявка — нет). Миграции и действий с живыми данными в фазе нет; резервная копия не нужна.

**Доступ** (security-auditor; триггер — свободный текст уходит другому человеку, новое чтение `getGroupInvite` в уведомлении).

- Право решать — `canDecide`, как есть; новое поле входа права не меняет.
- Слово — ввод организатора школы (доверенный); предел 500 после обрезки — в схеме UC, обойти вход экрана нельзя: UC разбирает вход сам. Разметку экранирует транспорт (пример Markdown — п. 15).
- Получатель — только подавший (`userId` события, ставит Ar из записи, не вход). Организаторам и в группу слово не уходит.
- `getGroupInvite` читается от имени получателя: ссылку получит только тот, у кого есть основание, — как на экранах потока.
- Слово не пишется в журнал ошибок (ERR-07); в журнал операций вход UC попадает как есть — данные открыты по умолчанию, слово чувствительным не считаем (spec § 4, «Вопросы проектированию»).

Находок нет.

## 10. Не покрыто платформой

- **Кнопка-ссылка (URL) в уведомлении.** `links` уведомления — только адреса экранов, представление уведомления — только текст (`NotificationPresenter`); URL-кнопка есть лишь у экранов (`kit.link`, D-UI-142). Spec SC-3 хочет кнопку «👥 Войти в группу». *Решение tech-lead UI — обход:* ссылка текстом в сообщении («Группа — по ссылке: …»), как ссылка на сообщество на экране `schoolCommunity`; промежуточный экран ради кнопки (две кнопки «Войти» подряд и новая сторис) — дороже и хуже человеку. Это третий случай того же рода (`enrollmentApproved`, `studentReinstated` ведут на экран «Вы записаны» ради кнопки группы) — **заявка платформе** «URL-кнопка в уведомлении» — кандидат в очередь (журнал), подаётся при закрытии работы; Ф2 («🙋 Попроситься обратно в группу») — четвёртый случай.
- **Итог мастера у одного поля.** У мастера из одного поля итога «✅ Отправить» нет: «След.» или ввод сразу отправляют (D-UI-160). Spec SC-2.3 ждал итог с текстом подтверждения. *Решение:* что получит человек, говорит подсказка поля (§ 5) — шаг поля и есть подтверждение, как ввод причины у отказа в поток. Платформе не заявляем: поведение платформы осознанное.

## 11. Комнаты

Две последовательные комнаты фазы — субагенты (`general-purpose`), модель Sonnet (работа по образцу), ритм — пачкой; внутри — эстафета test-designer → developer слоя.

1. **Домен** — файлы: `platform/domain/src/stream/group-participant/**` (+ `contract.ts` при экспорте `OrganizerNoteVo`), `backend/stream/src/group-participant/**`. Гейт шага — `bun test <файл>`.
2. **UI** — после коммита домена: `platform/ui/src/streams/**`, `platform/ui/src/tasks/**`, `platform/ui/src/index.ts`, `frontend/streams/**`, `frontend/tasks/**`, `runners/u7-bot/src/ui/**` (реестры, снимки примеров, описание реакции), `docs/state/` (`bun run docs:gen`).

Гейт фазы (`bun run scripts/agent-gate.ts` через `flock`) и коммит — менеджер; ревью — отдельная комната (Opus) на снимке коммита.

## 12. Риски, решено без человека, вопросы

**Риски.**

- Порядок реакций: уведомление «приняли» и одобрение заявки в Telegram идут независимо; при сбое одобрения ссылка в сообщении всё равно ведёт к группе с заявкой, а одобренная организатором заявка — основание: повторная заявка одобряется сразу (spec SC-3, возврат ui).
- Подпись ссылки «не приняли» — `label` экрана `schoolHub` («Школа», без значка); в spec — «🏫 Школа». Менять `label` хаба ради кнопки — трогать чужой экран; принято как есть.
- Ф2: исключённому `getGroupInvite` ссылку не отдаст (основания нет) — бриф Ф2 решит, откуда ссылка «Попроситься обратно».

**Решено без человека** (ui, tech-lead UI; строки — и в spec § 6):

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Ссылка на группу в «приняли» | текстом в сообщении, не кнопкой (платформа не умеет URL-кнопку в уведомлении) | заявка платформе → кнопка; или промежуточный экран — средне |
| Подтверждение отказа | шаг поля слова с подсказкой «что получит человек»; отдельного итога и «Да» нет | вернуть `confirm` к действию — одна строка, +1 нажатие |
| Где `OrganizerNoteVo` | у состояния участника, общий для Ф1 и Ф2 | перенести — дёшево |

**Вопросы человеку:** нет.

## 13. Вердикты

- **tech-lead домена:** согласен — контракты событий и Ar названы; фильтр «приняли» — необязательный `userId` без правки платформы; ER и сверка новых полей не читают.
- **tech-lead UI:** согласен — образцы названы (`enrollmentDeclined`, `enrollmentRequest.decline`), два обхода платформы записаны с причиной; реестры перечислены.
- **ui:** согласен — тексты § 5 сверены с spec SC-1…SC-3; отступления (ссылка текстом, шаг поля вместо итога) — в «Решено без человека» и spec.
- **test-designer домена:** согласен — у каждого критерия есть случай; фильтр `basis` закреплён на Ar (4) и доставке (11).
- **test-designer UI:** согласен — уровни по пирамиде; уведомления — код + снимки примеров, без дублирующих view-тестов.
- **data-keeper:** согласен — миграции нет, откат безопасен (слово теряется, заявка нет).
- **security-auditor:** согласен — находок нет; получатель берётся из записи, не из входа.

Бриф достаточен, чтобы работать без spec.

## 14. Сдача

*Пишут исполнители (`implementation.md`, «Сдача»).*

### Домен

**Сделано.**

- Тесты (случаи 1–8): `platform/domain/src/stream/group-participant/group-participant.ar.test.ts` (1–5), `backend/stream/src/group-participant/uc/decline-join-request.uc.test.ts` (6, 7), `approve-join-request.uc.test.ts` (8); правка ожидания payload в `er/close-join-request-tasks.er.test.ts` (событие `joinDeclined` теперь требует `userId`).
- Код: `group-participant.state.ts` (`OrganizerNoteVo`, `request.note`), `group-participant.events.ts` (`userId`/`note`), `group-participant.ar.ts` (`decline(note, at)`, `approve` + `userId`), `uc/decline-join-request.uc.ts` (Def), `contract.ts` (экспорт `OrganizerNoteVo`), `backend/stream/.../decline-join-request.uc.ts`.
- Ритм: красных до кода — 9 (случаи 1, 2, 3, 6 ×3, 7 ×1 и правка ожидания approve-UC); после кода — 942 зелёных в `platform/domain/src/stream` и `backend/stream/src/group-participant`, `tsc` обоих пакетов и `biome` чисты.

**Отступления.**

- `OrganizerNoteVo`: пустое после обрезки — через `transform(trim || undefined)`, предел 500 — `v.check` по результату (а не `maxLength` до `transform`): `maxLength` на `undefined` не применим. Поведение — по брифу.
- Случай 6 проверяет вход UC через `v.safeParse(DeclineJoinRequestUcDef.input, …)` (как у `declineEnrollmentRequest`): `handle` берёт уже разобранный вход. Для «   » и обрезки результат разбора передаётся в `handle`.
- Случай 4 закреплён отдельным тестом на ключи payload (`userId` отсутствует), плюс прежний тест на `approved('basis')`.
- Аксессор `joinRequest()` (плоская форма для экрана) `note` не отдаёт — в брифе не заказано. UI-комнате: слово для экрана читать из события, а не из этого аксессора; если понадобится на экране — возврат tech-lead'у.

**Крайние случаи.** Покрыты: со словом / без / из пробелов, 500/501, `userId` у `basis` и у `organizer`, перезапись заявки после отказа со словом. Не покрыто сознательно: чтение старых записей без `note` (по брифу).

**Лишние тесты.** Нет; тест «ровно 500 / 501» дублирует по смыслу `declineEnrollmentRequest`, но проверяет собственную схему `OrganizerNoteVo`.

**Сомнения ревьюеру.** Порядок в `OrganizerNoteVo` (описание до `transform`) сверить с JSON Schema для UI — `F.meaning` и `description` стоят до `transform`, как в образце.

**Хвосты.** Нет; бриф и скилы достаточны. За пределами комнаты уже сломано/потребует правок: UI-код, читающий события `joinDeclined`/`joinApproved` (ER закрытия задач — зелёный).

### UI

**Сделано.**

- Тесты (случаи 9–14, 15): `group-join-declined.ncode.test.ts`, `group-join-approved.ncode.test.ts` (9, 10); `group-request.scode.test.ts` и `my-tasks.scode.test.ts` — `directClosed`, «Отклонить» со словом и без, подтверждения нет (12, 13); `group-request.view.test.ts`, `my-tasks.view.test.ts` — строка «✉️» с ником и без, нет при открытом чате и у решённой заявки (14); таблицы `open-school-bot.preview.test.ts` — новые примеры (15). Миры тестов: `directChannel` в `streams-group-world.test-kit.ts` и `tasks-world.test-kit.ts`.
- Код и манифесты: три уведомления в `platform/ui/src/streams/decide-group-join/`, их коды (`*.ncode.ts`) и виды (`*.view.ts`), регистрация в `streams.ui-module.ts`, `index.ts`, `streams-codes.ts`, `streams-chat.views.ts`, `open-school-bot.ui-app.ts`; `GROUP_DECLINE_NOTE` вместо `GROUP_REQUEST_CONFIRM`; `directClosed` в `GroupRequestFields` и карточке `myTasks`; коды экранов (`note` в `command`, `directClosed` из прочитанного `getUsersByIds`); строка «✉️» в двух видах; новые примеры `groupRequest` (`closed`, `closedNoNick`) и `myTasks` (`closedChat`); тексты «бот напишет ему почему» и описание реакции. Снимки обновлены, `bun run docs:gen` выполнен.
- Ритм: красных до кода — 22 (streams: 10 тестов + 2 файла без модуля; tasks: 9; preview — файл целиком, новые Def не существовали; e2e: 3). После кода: `frontend`, `platform/ui`, `runners/u7-bot` целиком — 2762 зелёных, 0 красных; `tsc` по `platform/ui`, пяти пакетам фронта и `runners/u7-bot` чист, `biome` чист, `bun run graph` и `arch:check` без нарушений.

**Шаг поля «Слово организатора» в беседе (способ показа).** Показан платформенным мастером из одного поля как есть, без `fieldShow`: сообщение «Введи: 📝 Слово организатора — необязательно», абзац подсказки (текст `GROUP_DECLINE_NOTE.hint` из брифа дословно), кнопки «След. ▶️» и «❌ Отмена». Критерии: (а) «необязательно» — в подписи, (б) что получит человек — в подсказке, (в) «След.» отклоняет — в подсказке; поэтому `label: false` не ставил — он убрал бы (а). Снимка примера у шага нет (снимок показывает экран, не шаг поля) — шаг проверен сквозным тестом.

**Отступления.**

- Правка вне заявленных границ: `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts`. Два теста прямо утверждали «человеку бот не пишет» и «Да» при отказе — они перестали быть верны. Переписаны: «Принять» (подавшему «дошла», затем «приняли»), «Отклонить» (шаг поля, слово, «дошла», «не приняли» со словом и кнопка «Школа»), «Отклонить» без слова («След.»). Добавлен случай 11: заявка студента потока (основание) — бот одобряет сам, «приняли» не приходит. `tasks.e2e.test.ts` не менялся и зелёный.
- Случай 11 — на сквозном уровне (BotWorld): `RecipientList` из `dmg-ui` наружу не экспортирован, UiNotifier вне e2e собирается тяжело; манифест «как данные» не проверяю. Тест зелёный и до кода: фильтр держит домен (`userId` у `by: 'basis'` нет, случай 4), здесь — страховка доставки.
- Новые `*.ncode.ts` для `groupJoinRequestReceived` теста нет (ветвлений нет; по пирамиде не пишется).
- `reads: []` у двух уведомлений без чтений — `NotificationSpec` требует поле.
- Решённая заявка: строка «✉️» стоит только у `pending` (`data.status === 'pending'`), а не по одному `directClosed`; у карточки `myTasks` решённой заявки карточки нет.
- Закрытый чат с ником: «…Напиши ему сам — ник в профиле.» (с точкой в конце; бриф даёт текст без неё).

**Крайние случаи.** Закрыт/открыт/нет признака/нет профиля/отказ чтения профилей — оба экрана; слово есть/нет у отказа (оба экрана и код уведомления); `inviteUrl` есть/пусто/отказ чтения; решённая заявка без «✉️»; ник есть/нет у «✉️». Не покрыто: экранирование и обрезка слова в коде (по брифу — транспорт, снимки Markdown и 500 знаков); подпись кнопки «Школа» (проверена e2e).

**Лишние тесты.** Нет. Возможно дублирует: «личный чат открыт — строки нет» (`my-tasks.view.test.ts`) зелёный и до кода — сторожит, красным не бывает.

**Сомнения ревьюеру.**

- В «Моих задачах» `declineJoin()` в `my-tasks.scode.ts` повторяет `done`/`caught` из `decide(...)` — можно вынести общий шаг; не стал усложнять.
- «След.» без слова: код шага получает `input: {}`; в `command` пустая строка не обрабатывается (UC сам превращает пустое в «нет слова»).
- Отдельная кнопка «След.» в тестах кода экранов — `input: {}` (платформенный мастер), не нажатие кнопки.

**Хвосты.** Заявка платформе «URL-кнопка в уведомлении» — в журнал при закрытии работы (бриф § 10; четвёртый случай — Ф2). Подпись «Школа» вместо «🏫 Школа» — принято в брифе.

## 15. Ревью

*reviewer (Opus, отдельная комната), снимок `2fb5e8bc3..ae2d368a0`, 2026-12-12.* **Вердикт: принять.** Блокирующих и важных нет; заметки — в Ф2 (бриф Ф2, «Хвосты Ф1»):

1. Тест «подтверждения нет» (`group-request.scode.test.ts:241`, `my-tasks.scode.test.ts:409`) — `not.toMatchObject({ kind: 'confirm' })` зелёный при любом исходе: сверять `rejected` или удалить → developer UI.
2. Строка «✉️» и ветка «ник / без ника» — дубль в `group-request.view.ts` и `my-tasks.view.ts`: вынести в одно место (в Ф2 строка появится и на карточке участника) → developer UI.
3. Описание `joinApproved.userId` (`group-participant.events.ts:33`) и комментарий `group-join-approved.ncode.test.ts:9`: `userId` нет и у `by: 'organizer'` при повторной заявке с основанием — фильтр держится на `userId`, не на `by` → developer домена.
4. Лишний тест `group-participant.ar.test.ts:107` (повторяет `:120`); пустая проверка `decline-join-request.uc.test.ts:118` (`handle` не вызван) → developer домена.
5. Случай 11 — на e2e (`streams-group.e2e.test.ts:454`), отрицательный с ожиданием: *tech-lead UI — оставить* (ниже уровня нет: `RecipientList` не экспортирован); тестовый вход доставки по манифесту — к заявке платформе (кандидат в журнале).
6. Экспорт `OrganizerNoteVo` из `contract.ts` вне домена не нужен → tech-lead домена: снять в Ф2, если UI его не возьмёт.
7. `my-tasks.scode.ts:91-92` — `decide(...)` дважды; по желанию → developer UI.
