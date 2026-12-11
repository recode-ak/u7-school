# Бриф Ф3. Задержка: «ещё ждёт» подавшему и напоминание организаторам

> Процесс — `docs/product/processes/shared/design.md` («Бриф фазы»), реализация — `shared/implementation.md`. План — [plan.md](../plan.md) § 3 «Ф3» и § 4 Ф3. Образцы — Ф1 и Ф2 ([1-request.md](./1-request.md), [2-exclusion.md](./2-exclusion.md), сдача § 14). Бриф — заказ исполнителям: работают по нему, spec не читая. Комната брифа: tech-lead домена, tech-lead UI, ui (тексты), test-designer домена и UI, data-keeper (триггер — § 9). Дата — 2026-12-12.

## 1. Цель и режим

Если организаторы три дня не решают заявку в группу студентов, система один раз пишет подавшему «заявка ещё ждёт, не потерялась, ответ придёт сюда» и в тот же момент каждому организатору школы — напоминание о ней со ссылкой на экран заявки. Подавший с первого сообщения знает ориентир — «обычно за пару дней» (текст «дошла» Ф1 уже со сроком, вопрос 1 — A), и обещание держится словом о задержке.

Режим — **новое поведение**; заявка, решения по ней, «Мои задачи» и их сверка, уведомления Ф1–Ф2 — **поведение сохраняется**.

## 2. Границы

**Трогаем:**

- домен `stream` / агрегат `group-participant` ([docs/state/open-school/stream/](../../../docs/state/open-school/stream/)): `GroupJoinRequestVo` (+ `lingerNoticedAt?`), новый переход `noticeLinger`, новое событие `joinRequestLingered`, константа порога; **новый** Job `noticeLingeringRequests` (Def в домене, реализация в `backend/stream`, регистрация в обоих `stream.module.ts` и `contract.ts`);
- UI `streams`: два новых уведомления — `groupJoinRequestLingered` подавшему (`streams/decide-group-join/`) и `groupJoinRequestLingeringReminder` организаторам (`streams/student-group/`); коды, виды, регистрация (как `groupOutsiderExcluded` в Ф2);
- `runners/assembly/tests/u7-app.test.ts` — список `JOBS` планировщика (+ имя нового Job);
- e2e `runners/u7-bot/tests/e2e/` — сквозной путь задержки (§ 7, п. 11).

**Не трогаем (вне фазы):** текст «дошла» (`groupJoinRequestReceived`) — уже «обычно за пару дней», как в варианте A; Job сверки `syncOrganizerTasks` — как есть (у него другая ответственность — дела организаторов); «Мои задачи» и их дела — как есть (напоминание — не новое дело, а сообщение); решения организатора, Ф1–Ф2 — как есть; общие напоминания о висящих делах — Т4 карты задач (отметка — при закрытии работы); канал (`dmg-ui`) — без правок.

## 3. Было → станет

| Где | Было | Станет |
|---|---|---|
| `GroupJoinRequestVo` | `status`, `by?`, `requestedAt`, `decidedAt?`, `note?` | + `lingerNoticedAt?` — когда подавшему и организаторам сказали о задержке |
| `GroupParticipantAr` | — | `noticeLinger(at)`: ждущая заявка старше порога без пометки → `lingerNoticedAt = at`, событие `joinRequestLingered`; иначе `unchanged` |
| повторная заявка (`requestJoin`) | заявка перезаписывается | то же; пометка уходит вместе с прежней заявкой — новая заявка снова может получить одно «ещё ждёт» |
| заявка ждёт 3 дня | тишина | раз в сутки Job находит её: подавшему «⏳ …ещё ждёт решения», каждому организатору «⏳ …ждёт 3 дня» со ссылкой на заявку; один раз на заявку |
| Job потоков | 7 | + `noticeLingeringRequests` — раз в сутки, 04:00 UTC (09:00 по школе) |

## 4. Что уже есть

- **Образец Job, который отбирает записи и публикует события через Ar** — `RequestGroupReviewJob` (`backend/stream/src/group-review/job/request-group-review.job.ts`, Def `platform/domain/src/stream/group-review/job/request-group-review.job.ts`): один `now()` на прогон, `job.forEach` — шаг на запись в своей UoW, `uow.register(ar, repo)`, `unchanged` — ничего не регистрировать; расписание `dailyAt` 4:00 UTC (комментарий о D-90). Тест — `request-group-review.job.test.ts`.
- **Образец перехода «сказать один раз по порогу»** — `StudentAr.noticeInactivity` (порог решает Ar, Job только проводит).
- **Ждущие заявки** — `GroupParticipantRepo.findPendingRequests()` (уже есть, им пользуется сверка). Новых методов репозитория не нужно.
- **Сутки** — `DAY_MS` (`platform/domain/src/stream/student-group.const.ts`).
- **Уведомление подавшему без данных** — `groupJoinRequestReceived` (Def `platform/ui/src/streams/decide-group-join/group-join-request-received.notification.ts`, код `frontend/streams/logic/src/decide-group-join/group-join-request-received.ncode.ts`, вид `frontend/streams/chat/src/decide-group-join/group-join-request-received.view.ts`).
- **Уведомление организаторам о заявке** — `groupJoinRequest` (`platform/ui/src/streams/student-group/group-join-request.notification.ts`, код `frontend/streams/logic/src/student-group/group-join-request.ncode.ts` + тест, вид `frontend/streams/chat/src/student-group/group-join-request.view.ts`): получатели `ListSchoolOrganizersUcDef`, имя и ник — `GetUsersByIdsUcDef`, ссылка — `GroupRequestScreenDef.at({ participantId })`, примеры (ник / без ника / без профиля / длинное / Markdown), `GroupPerson.label`. Повторяем один в один, меняется только событие и текст.
- **Регистрация уведомления** — как `groupOutsiderExcluded` в Ф2: `platform/ui/src/index.ts`, `streams.ui-module.ts`, `open-school-bot.ui-app.ts`, `streams-codes.ts`, `streams-chat.views.ts`.
- **Прогон Job в e2e** — `world.app.runJob(StreamModuleDef, RequestGroupReviewJobDef)` и часы мира (`streams-alumni-review.e2e.test.ts`).

Не создаём заново: второго метода репозитория, своего отбора «старше N дней» вне Ar, второго списка организаторов, промежуточного экрана.

## 5. Контракты

### Домен (`platform/domain/src/stream/group-participant/`, `backend/stream/src/group-participant/`)

- **Порог** — `JOIN_REQUEST_LINGER_MS = 3 * DAY_MS` в `student-group.const.ts` (док: «через сколько ждущей заявки подавшему и организаторам говорят о задержке — один раз»). Наружу не экспортируется: текст «3 дня» в UI — литерал (§ 12).
- `GroupJoinRequestVo` + `lingerNoticedAt: v.optional(F.timestamp('когда подавшему и организаторам сказали, что заявка ждёт дольше срока'))`; док-комментарий Vo — про пометку. `joinRequest()` (плоская форма для экрана) пометку **не** отдаёт.
- `GroupParticipantAr.noticeLinger(at: Timestamp): Result<JoinAdmissionOutcome, never>` — `changed`, только если заявка ждёт (`pending`), `lingerNoticedAt` нет и `at - requestedAt >= JOIN_REQUEST_LINGER_MS`; тогда `draft.request.lingerNoticedAt = at` и событие `joinRequestLingered.make({ participantId, userId })`. Во всех прочих случаях (нет заявки, решена, уже сказано, рано) — `unchanged`, версия не двигается. Док-комментарий — «один раз на заявку; повторная заявка начинает отсчёт заново».
- `GroupParticipantEvents.joinRequestLingered` — label «Заявка в группу ждёт дольше срока»; description «Заявка без основания ждёт решения организатора дольше срока; подавшему бот пишет, что она не потерялась, организаторам — напоминание. Один раз на заявку.»; payload `{ participantId: F.uuid('участника группы'), userId: F.uuid('подавшего заявку') }`. Шапку файла событий дополнить.
- **Новый** `NoticeLingeringRequestsJobDef` (`job/notice-lingering-requests.job.ts`, имя `noticeLingeringRequests`, label «Сказать о долгой заявке в группу»): description «Раз в сутки находит заявки в группу студентов, которые ждут решения дольше 3 дней, и один раз на заявку публикует событие: подавшему — «ещё ждёт», организаторам — напоминание.»; `schedule: { kind: 'dailyAt', hour: 4, minute: 0 }` (комментарий — 09:00 по школе, D-90, как `requestGroupReview`); `scans: [GroupParticipantArDef]`; `emits: [GroupParticipantEvents.joinRequestLingered]`; `calls` нет. Регистрация: `platform/domain/src/stream/stream.module.ts` (список Job), `contract.ts` (с комментарием «кто / зачем», как у соседей).
- Реализация `NoticeLingeringRequestsJob` (`backend/stream/src/group-participant/job/notice-lingering-requests.job.ts`): `at = this.now()` один раз; `participants.findPendingRequests()`; `job.forEach(pending, (p, uow) => …)`: `p.noticeLinger(at)`; `unchanged` → `ok()` без регистрации; `changed` → `uow.register(p, participants)`. Отбор — в Ar, Job только проводит. Регистрация в `backend/stream/src/stream.module.ts` (и в описании модуля — перечень Jobs).

### UI

**Уведомление подавшему** `GroupJoinRequestLingeredNotificationDef` (`groupJoinRequestLingered`, `platform/ui/src/streams/decide-group-join/group-join-request-lingered.notification.ts`): label «Заявка в группу ещё ждёт»; событие `joinRequestLingered`, получатель `{ from: 'payload', fields: ['userId'] }`, `reads: []`, `data: v.object({})`, ссылок нет; пример `lingered`. Код — как `groupJoinRequestReceived` (данных нет, ссылок нет).

**Напоминание организаторам** `GroupJoinRequestLingeringReminderNotificationDef` (`groupJoinRequestLingeringReminder`, `platform/ui/src/streams/student-group/group-join-request-lingering-reminder.notification.ts`): label «Заявка в группу ждёт 3 дня»; событие `joinRequestLingered`; получатели — `ListSchoolOrganizersUcDef` (как `groupJoinRequest`); `reads: [GetUsersByIdsUcDef]`; `data: { name: GroupMemberName, nick: GroupMemberNick }`; `links: () => [GroupRequestScreenDef]`; примеры — те же пять, что у `groupJoinRequest`. Код — как `GroupJoinRequestNotificationCode` (имя и ник из профиля от имени получателя; нет профиля — `{}`; отказ чтения — как там; ссылка `GroupRequestScreenDef.at({ participantId })`). Общий код двух уведомлений организаторам — допустимо вынести (например, загрузка имени и ссылка), если это не усложняет: решает developer UI, без копипасты целого класса.

**Тексты (ui).** Абзацы — через пустую строку.

Подавшему:

```
⏳ Заявка в группу студентов ещё ждёт решения

Организаторы школы пока не решили — заявка не потерялась. Ответ придёт сюда.
```

Организаторам (`<who>` — `GroupPerson.label(name, nick)`):

```
⏳ Заявка в группу студентов ждёт 3 дня: <who>.

Подавшему бот написал, что заявка не потерялась и ответ придёт. Основания войти нет — нужно решение.
```

Без профиля — первая строка без двоеточия: «⏳ Заявка в группу студентов ждёт 3 дня.» Кнопка — экран заявки (ставит код, подпись — `label` экрана, как у `groupJoinRequest`).

## 6. Сохраняемое поведение

Заявка (`requestJoin`), решения (`approve`/`decline` и их отказы), уведомления Ф1–Ф2 и организаторам о заявке, сверка `syncOrganizerTasks`, дела «Моих задач», ER открытия и закрытия дел — без изменений. Существующие тесты меняются только там, где сверяют список Job (`runners/assembly`) или полный набор полей заявки строгим сравнением.

## 7. Случаи

*test-designer домена и UI. Ритм — пачкой (по образцу Ф1–Ф2): все тесты слоя → красный → код → зелёный.*

**Домен (`dmg-core` testing.md).**

1. Ar: ждущая заявка, `at = requestedAt + 3 дня` — `changed`, `request.lingerNoticedAt = at`, событие `joinRequestLingered { participantId, userId }` (payload строго). *Ar unit, `group-participant.ar.test.ts`.*
2. Ar: ждёт `3 дня − 1 мс` — `unchanged`, событий нет, версия та же. *Ar unit.*
3. Ar: пометка уже есть — второй вызов `unchanged`, событий нет. *Ar unit.*
4. Ar: заявка решена (одобрена, отклонена) или её нет — `unchanged`. Одним табличным тестом. *Ar unit.*
5. Ar: сказали о задержке → отклонили → подал снова (`requestJoin(false)`) — новой заявки без пометки; через 3 дня от новой подачи — снова `changed`. *Ar unit.*
6. Job: из трёх ждущих (старше порога без пометки; моложе порога; старше с пометкой) — событие только у первой, запись первой сохранена с пометкой; второй прогон тем же «сейчас» — событий нет. *Job, `notice-lingering-requests.job.test.ts`, по образцу `request-group-review.job.test.ts` (fake-репозиторий, часы).*
7. Job: ждущих нет — прогон пуст, без ошибок. *Job.*

Не проверяем повторно: отбор `findPendingRequests` (закреплён тестами репозитория); чтение старых записей без пометки (необязательное поле — та же схема, что `note` Ф1); Policy (Job — системный вызывающий).

**UI (`dmg-ui` testing.md).**

8. Код `groupJoinRequestLingeringReminder`: имя и ник из профиля / без ника / без профиля — `{}`; ссылка — экран заявки по `participantId`. *ncode unit по образцу `group-join-request.ncode.test.ts`.* Код подавшему — без отдельного теста (данных и ссылок нет, как у `groupJoinRequestReceived`); держат снимки.
9. Тексты обоих уведомлений (подавшему; организаторам — пять примеров) — примеры манифестов в `open-school-bot.preview.test.ts` (снимки, CH-01). *Снимки примеров.*
10. Список Job планировщика — `runners/assembly/tests/u7-app.test.ts` (`JOBS` + `noticeLingeringRequests`). *Правка ожидания.*
11. Сквозной путь: человек без основания подал заявку → часы мира +3 дня → `runJob(StreamModuleDef, NoticeLingeringRequestsJobDef)` → подавшему «⏳ …ещё ждёт решения», организатору «⏳ …ждёт 3 дня» с именем; повторный прогон на следующий день — новых сообщений нет (пауза `QUIET_MS`, как в Ф2). *e2e — в `streams-group.e2e.test.ts` (там заявка) по приёму `streams-alumni-review.e2e.test.ts`; один тест.*
12. Граф: `bun run graph`, `bun run docs:gen`, правила UI зелёные — новые узлы (событие, Job, два уведомления) и рёбра. *Гейт, не тест.*

Не проверяем: доставку по `ListSchoolOrganizersUcDef` в unit (e2e п. 11); экранирование имени (снимок Markdown).

## 8. Критерии приёмки фазы

- **К-4** — «дошла» с ориентиром «обычно за пару дней» (уже с Ф1; снимок `groupJoinRequestReceived` не меняется).
- **К-9** — заявка ждёт 3 дня → один раз подавшему «ещё ждёт…», в тот же момент каждому организатору напоминание со ссылкой на экран заявки (1–11).
- Сохраняемое (§ 6) — существующие тесты зелёные.

Правила: `dmg-core` — DOM-14 (часы — параметр `at`), ARC-02, ARC-04 (Job через контракт), API-06 (суточные задания); `dmg-ui` — UI-12, UI-13, UI-18, CH-01, D-UI-151; проект — `process/rules.md`.

## 9. Данные и доступ

**Данные** (data-keeper; триггер — меняется состояние существующего агрегата). Затронуты записи участников группы (`GroupParticipantJsonRepo`, живые, не под git). `request.lingerNoticedAt` необязательно: старые записи читаются без миграции. Откат: старый код отбрасывает лишнее поле при чтении (`v.object`) — пометка теряется, и если откатить, а потом снова выкатить, ждущие заявки старше 3 дней получат второе «ещё ждёт»; при пустом проде — пренебрежимо, записать в итог. Первый прогон после выката: каждая ждущая заявка старше 3 дней получает **одно** «ещё ждёт» — запись на человека одна, пометка пишется в той же UoW, что и событие; сбой записи — события нет, следующий прогон повторит (не задвоит). На проде ждущих 0 (приёмка Т1); в `data/fixtures` (тест) записей участников группы нет — первый прогон молчит. Организаторы на тесте с несколькими старыми заявками получат по напоминанию на каждую — так и задумано (К-9: напоминание о заявке). Действий с живыми данными в фазе нет; копия не нужна.

**Доступ.** security-auditor — триггер не сработал: нового вызывающего извне нет (Job — системный, как соседи), новых чтений чужих данных нет (имя подавшего организаторам — то же, что `groupJoinRequest`, тем же чтением от имени получателя), свободного текста нет.

## 10. Не покрыто платформой

Нет. Кнопка напоминания — экран (не URL) — платформа умеет.

## 11. Комнаты

**Одна комната на оба слоя** (как Ф2) — субагент `general-purpose`, Sonnet, ритм пачкой; внутри — эстафета: test-designer домена → developer домена → test-designer UI → developer UI. **Промежуточного коммита нет**: коммит — менеджер после гейта фазы.

Файлы: `platform/domain/src/stream/**` (группа участника, `student-group.const.ts`, `stream.module.ts`, `contract.ts`), `backend/stream/src/**` (группа участника, `stream.module.ts`), `platform/ui/src/streams/**`, `platform/ui/src/index.ts`, `platform/ui/src/open-school-bot.ui-app.ts` (или где реестр), `frontend/streams/**`, `runners/u7-bot/src/ui/**`, `runners/u7-bot/tests/e2e/**` (п. 11 и устаревшие ожидания), `runners/u7-bot/src/ui/open-school-bot.preview.test.ts` и снимки, `runners/assembly/tests/u7-app.test.ts` (только `JOBS`), `docs/state/` (`bun run docs:gen`). Гейт шага — `bun test <файл>`; всё repo — только `flock ~/.cache/heavy-run.lock`. `runners/assembly` `DataDirAudit` красный в этой копии (нет `data/fixtures`) — не от фазы, не чинить.

Гейт фазы (`flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts`) и коммит — менеджер; ревью — отдельная комната (Opus) на снимке коммита.

## 12. Риски, решено без человека, вопросы

**Риски.**

- Пометка и событие в одной UoW; доставка уведомлений — после записи (как у всех событий): недоставка подавшему с закрытым чатом молчит (DISC-OS-39). Заявку без основания подаёт только тот, у кого чат с ботом открыт (сторож), — риск малый.
- Порог «3 дня» живёт в двух местах — константа домена и литерал в тексте напоминания и названии; меняя порог, менять текст (комментарий у константы).
- Т4 карты задач (напоминания о висящих делах) может забрать это напоминание в общий механизм — отметка в карте при закрытии работы.

**Решено без человека** (tech-lead домена и UI, ui; строки — и в spec § 6):

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Кто решает «пора сказать» | Ar (`noticeLinger`), порог — константа домена; Job только проводит (как `noticeInactivity`) | отбор в DQS — дёшево |
| Когда прогон | раз в сутки, 04:00 UTC — 09:00 по школе, сообщения днём (как `requestGroupReview`); отсчёт — от подачи, точность — до суток (скажут на 3–4-й день) | `interval` с запуском при старте или чаще — одна строка |
| Повторная заявка после отказа | пометка уходит с прежней заявкой — новая получит своё одно «ещё ждёт» | хранить пометку на записи участника — дёшево |
| Порог в тексте | литерал «3 дня» в тексте напоминания, не из константы (вид не берёт контракт домена; склонение) | поле `days` в данных уведомления — дёшево |
| Местоимение подавшего в напоминании | «Подавшему бот написал…» вместо «Ей написано» образца spec: пол по имени не угадываем | — |
| Напоминание — не дело «Моих задач» | сообщение организаторам; дело по заявке уже есть с Т1 | — |

**Вопросы человеку:** нет.

## 13. Вердикты

- **tech-lead домена:** согласен — переход повторяет `noticeInactivity`, Job — `requestGroupReview`; отдельный Job, не шаг сверки (план § 8); новых методов репозитория, модулей и связей нет.
- **tech-lead UI:** согласен — оба уведомления повторяют соседей (`groupJoinRequestReceived`, `groupJoinRequest`), ссылка — экран заявки; правок платформы нет.
- **ui:** согласен — тексты по spec SC-1.3: факт задержки, без извинений и нового срока; отступление (местоимение) — в «Решено без человека»; «дошла» уже с ориентиром.
- **test-designer домена:** согласен — случаи 1–7 покрывают К-9 в домене: порог по краю, один раз, решённая, повторная заявка, прогон Job дважды.
- **test-designer UI:** согласен — код напоминания — unit, тексты — снимки, сквозной — один e2e с повторным прогоном.
- **data-keeper:** согласен — миграции нет; первый прогон — одно сообщение на заявку, не пачку; прод и фикстуры — 0 ждущих; откат с повторным выкатом может повторить «ещё ждёт» — в итог.
- security-auditor — триггер не сработал (§ 9); architect — не сработал (Job того же рода в том же модуле).

Бриф достаточен, чтобы работать без spec.

## 14. Сдача

*Пишут исполнители (`implementation.md`, «Сдача»).*

### Домен

**Сделано.**

- Тесты (случаи 1–7): `group-participant.ar.test.ts` (новый `describe` `noticeLinger`: ровно 3 дня, 3 дня − 1 мс, пометка уже есть, табличный «нет заявки / одобрена / отклонена», отклонили и подал снова), новый `backend/stream/src/group-participant/job/notice-lingering-requests.job.test.ts` (три ждущих + повторный прогон тем же «сейчас»; ждущих нет).
- Код: `JOIN_REQUEST_LINGER_MS` в `student-group.const.ts` (с комментарием о литерале «3 дня» в UI); `GroupJoinRequestVo.lingerNoticedAt?`; `GroupParticipantAr.noticeLinger(at)`; событие `joinRequestLingered` (+ шапка файла событий); `NoticeLingeringRequestsJobDef` (Def, регистрация в `stream.module.ts` и `contract.ts`); реализация `NoticeLingeringRequestsJob` (регистрация в `backend/stream/src/stream.module.ts`, описание карты дополнено). `joinRequest()` пометку не отдаёт.
- Ритм: красных до кода — 8 в Ar (`noticeLinger is not a function`) + файл теста Job не загружался (2 теста). После кода: `platform/domain` 1384 зелёных, `backend/stream` 593; `bun run check` обоих (biome, tsc, тесты) чист.

**Отступления.** Нет. В тесте Job ожидание `processed` — 3 (отчёт `forEach` считает все ждущие шаги, включая `unchanged`), не 1; поправлено по факту при первом прогоне, поведение — по брифу.

**Крайние случаи.** Порог по краю (=3 дня — да, −1 мс — нет); пометка есть; нет заявки / одобрена / отклонена; новая заявка после отказа получает своё «ещё ждёт»; Job: моложе порога, старше с пометкой, повтор тем же «сейчас», ждущих нет. Не покрыто (по брифу): `findPendingRequests`, чтение старых записей без пометки, Policy, сбой записи Job (проводка `uow.register` общая с соседями).

**Лишние тесты.** Нет.

**Сомнения ревьюеру.** Нет.

**Хвосты.** Нет.

### UI

**Сделано.**

- Тесты (случаи 8–11): новый `group-join-request-lingering-reminder.ncode.test.ts` (профиль с ником / без ника / нет профиля / чужой профиль, ссылка — экран заявки), пять примеров напоминания и `lingered` в `open-school-bot.preview.test.ts` (снимки: +6, остальные не менялись), `JOBS` в `runners/assembly/tests/u7-app.test.ts` (+`noticeLingeringRequests`), e2e в `streams-group.e2e.test.ts` (новый `describe` с часами мира: подача → +3 дня → `runJob` → подавшему «ещё ждёт решения», организатору «ждёт 3 дня» с именем и ссылкой «Заявка в группу студентов»; повтор через сутки — новых сообщений нет; шапка файла дополнена).
- Код и манифесты: `GroupJoinRequestLingeredNotificationDef` и `GroupJoinRequestLingeringReminderNotificationDef` (+ `platform/ui/src/index.ts`, `streams.ui-module.ts`, `open-school-bot.ui-app.ts`), коды `group-join-request-lingered.ncode.ts` и `group-join-request-lingering-reminder.ncode.ts`, виды (тексты § 5 дословно), регистрация в `streams-codes.ts` и `streams-chat.views.ts`. Общая загрузка имени и ника подавшего вынесена в `student-group/group-applicant.ts` (`loadGroupApplicant`), ею пользуются и `GroupJoinRequestNotificationCode`, и новый код — копипасты нет. `bun run docs:gen`, `bun run graph` выполнены; `dmg:check`, `docs:check`, `arch:check`, `agents:check` — чисто.
- Ритм: красных до кода — ncode-файл (не загружался, 5 тестов), весь `preview` (Def не было), e2e (1, таймаут), `JOBS`-тест красным отдельно не гонял (ожидание ждёт прогона нового Job при сборке — зеленеет вместе с кодом домена, до UI уже было зелёным). После кода: `frontend/streams/logic` 539, `streams/chat` 33, `runners/u7-bot` 1106 (460 снимков), `platform/ui` 1, assembly `u7-app.test.ts` 15 зелёных; `bun run check` пакетов чист.

**Отступления.**

- Общая загрузка вынесена функцией `loadGroupApplicant`, а не классом: biome ругается на класс только со статикой. Затронут существующий `group-join-request.ncode.ts` (переведён на общую функцию, поведение прежнее, его тест зелёный) — файл в границах `frontend/streams/**`.
- `JOBS`-тест `u7-app.test.ts` до кода домена не гонял красным отдельно: список читается планировщиком по реальным Job, поэтому ожидание зеленеет только с кодом домена (шаг домена был раньше по эстафете).

**Крайние случаи.** Профиль есть с ником / без ника / нет профиля / чужой профиль в ответе; примеры длинное и Markdown — снимки; повторный прогон Job на следующий день — тишина (e2e). Не покрыто: доставка по `RecipientList` отдельно в unit (e2e), код подавшему (данных и ссылок нет, держат снимки).

**Лишние тесты.** Нет.

**Сомнения ревьюеру.** Текст «3 дня» в виде — литерал; порог в домене — `JOIN_REQUEST_LINGER_MS` (комментарий-напоминание есть у константы и вида). Точность — до суток (Job раз в сутки).

**Хвосты.** Нет.

## 15. Ревью

*reviewer (Opus, отдельная комната), снимок fae41550e..e08b0c5cd, 2026-12-12.* **Вердикт: принять.** Блокирующих нет. Важное 1 — правка в этой фазе (один файл, повторного ревью не нужно); заметки 2–3 — по выбору менеджера в этой фазе или в хвосты.

Проверено: домен — `JOIN_REQUEST_LINGER_MS`, `GroupJoinRequestVo.lingerNoticedAt?` (запись — снимок целиком, `GroupParticipantJsonRepo` поле не теряет; `joinRequest()` пометку не отдаёт; `approve`/`decline` собирают заявку заново — пометка у решённой не остаётся; повтор `requestJoin` у ждущей — `unchanged`, отсчёт не сбивается), `noticeLinger` (порог `>=`, один раз, решённая/нет заявки, повторная заявка — заново; DOM-14 — `at` параметром), событие с шапкой, `NoticeLingeringRequestsJobDef` (`dailyAt` 4:00 UTC, `scans`/`emits`, регистрация в обоих `stream.module.ts` и `contract.ts` с комментарием — ARC-04), `NoticeLingeringRequestsJob` по образцу `RequestGroupReviewJob` (один `now()`, `forEach`, `unchanged` — без записи; API-01, API-02, API-05, API-06). UI — оба уведомления (получатели: `payload.userId` и `ListSchoolOrganizersUcDef` — UI-18; чтение `GetUsersByIdsUcDef` от имени получателя — UI-12), коды, виды, регистрация в пяти реестрах. Тексты § 5 совпадают дословно (снимки шести примеров, `groupJoinRequestReceived` не менялся — К-4). `impact joinRequestLingered` — ровно два уведомления, других подписчиков нет; списков Job вне `runners/assembly` и `docs/state` нет. К-9 — выполнен: e2e подача → прогон в тот же момент молчит → +3 дня → подавшему «ещё ждёт решения», организатору «ждёт 3 дня» с именем и кнопкой экрана заявки → +1 день — тишина. Сохраняемое (§ 6) — `group-join-request.ncode.test.ts` после переноса загрузки зелёный. Прогнал: `group-participant.ar.test.ts`, `notice-lingering-requests.job.test.ts`, `frontend/streams/logic/src/student-group/` (73), `streams-group.e2e` + `preview` (538), `runners/assembly/tests/u7-app.test.ts` (15) — зелёные. Отступление домена (`processed: 3`) принято — так считает `forEach`; сомнение UI (литерал «3 дня», точность до суток) — по § 12, принято.

1. `frontend/streams/logic/src/student-group/group-applicant.ts:16` — общая загрузка подавшего — свободная функция `loadGroupApplicant`; ООП проекта — класс с API вместо функции-помощника (`process/naming.md`:44, принцип «классы с зоной ответственности»), и это единственная экспортируемая функция в `frontend/streams/logic/src`. Причина отступления в сдаче («biome ругается на класс только со статикой») не подтверждается: соседи в том же пакете — `GroupPerson` (`frontend/streams/chat/src/student-group/group-person.ts`), `StudentRowLabel`, `StreamStudentCard` — классы со статикой и `private constructor() {}`, и `check` с ними зелёный. Переписать по их приёму (например, `GroupApplicant.load(read, userId)`), оба кода — на него. **Важно**, причина — не применено → developer UI.
2. `frontend/streams/logic/src/student-group/group-join-request-lingering-reminder.ncode.test.ts:31–73` — четыре теста «данные» дословно повторяют `group-join-request.ncode.test.ts:34–71` (diff — только имя `describe`): после выноса загрузки в общий код это Б-3 (`roadmap/debt/README.md` § 3.1, «общий хелпер проверен в каждом вызывающем») — поломка загрузки уронит оба файла, ни один тест не ловит ничего, чего не ловит другой. Ветки загрузки — один раз (тестом общего кода или оставить в `group-join-request.ncode.test.ts`), у напоминания — один тест «читает профиль по `userId` из своего события» и ссылка. В сдаче «Лишние тесты. Нет.» — неверно. Случай 8 брифа заказан до решения о выносе — отступление от брифа в пользу правила, не нарушение. Заметка → developer UI.
3. `platform/ui/src/streams/student-group/group-join-request-lingering-reminder.notification.ts:41–72` — блок пяти примеров (подписи, описания, данные) — копия `group-join-request.notification.ts:40–71`; бриф велел «те же пять», а `shared-brick.md` § 1 — не копировать. Вынести общие примеры подавшего в `streams/shared/student-group-data.ts` (рядом с `GroupMemberName`/`GroupMemberNick`), оба Def берут их. Изменится набор примеров одного — второй разойдётся молча. Заметка → developer UI.

**Ответ на ревью (менеджер, в шляпе developer, 2026-12-12).** Исправлены все 3: 1 — `GroupApplicant` — класс со статическим `load` и закрытым конструктором (как `GroupPerson`), оба кода уведомлений организаторам берут его; 2 — в тесте кода напоминания оставлены проводка (подавший из события, имя и ник) и ссылка, ветки загрузки держит `group-join-request.ncode.test.ts`; 3 — пять примеров — `GROUP_APPLICANT_EXAMPLES` в `streams/shared/student-group-data.ts`, оба Def берут их. Повторно: `frontend/streams/logic`, `platform/ui` и прочие пакеты гейта зелёные, `docs:gen --check` без расхождений, снимки не изменились (`preview` и e2e `streams-group` — 538 зелёных); `runners/u7-bot` `check` красный только от временного файла альбома tester'а (вне коммита).
