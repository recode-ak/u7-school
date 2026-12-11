# Бриф Ф2. Исключение: слово и «ты больше не в группе»

> Процесс — `docs/product/processes/shared/design.md` («Бриф фазы»), реализация — `shared/implementation.md`. План — [plan.md](../plan.md) § 3–4, Ф2. Образец — Ф1, [1-request.md](./1-request.md) (§ 5 и сдача § 14). Бриф — заказ исполнителям: работают по нему, spec не читая. Комната брифа: tech-lead домена, tech-lead UI, ui (тексты), test-designer домена и UI, data-keeper, security-auditor (триггеры сработали — § 9). Дата — 2026-12-12.

## 1. Цель и режим

Исключённый из группы студентов узнаёт об этом лично и сразу: группа — для студентов, менторов и организаторов школы (правило, не оценка); слово организатора, если оно есть; как вернуться — записаться на поток или попроситься обратно по ссылке группы. Организатор исключает с карточки «Моих задач» со своим необязательным словом и до решения видит, что получит человек и что написать ему бот не сможет, если личный чат закрыт; на экране-списке «Участники без основания» — то же, но без слова (UI-38).

Режим — **новое поведение**; «Оставить», права, гонка решений, закрытие дел, реакция бота (вывод из группы) — **поведение сохраняется**.

## 2. Границы

**Трогаем:**

- домен `stream` / агрегат `group-participant` ([docs/state/open-school/stream/](../../../docs/state/open-school/stream/)): `GroupOutsiderVo`, переход `exclude`, событие `outsiderExcluded`; UC `excludeOutsider` (Def и реализация в `backend/stream`); **новый** запрос `getGroupRequestLink` (Def, реализация, регистрация в `stream.module.ts` домена и бэкенда, `contract.ts`);
- UI `streams`: новое уведомление `groupOutsiderExcluded` (в `streams/review-outsiders/`), экран `groupOutsiders` (строка о закрытом чате, тексты), общие тексты `student-group-data.ts`;
- UI `tasks`: экран `myTasks` (действие `exclude`, карточка участника);
- `fe-profile-chat/public` — `ContactLinks` (строка «✉️» в одно место, хвост Ф1 п. 2);
- реестры: `platform/ui/src/index.ts`, `streams.ui-module.ts`, `frontend/streams/logic/src/streams-codes.ts`, `frontend/streams/chat/src/streams-chat.views.ts`, `runners/u7-bot/src/ui/open-school-bot.ui-app.ts`, `open-school-bot.preview.test.ts`; описание реакции `outsiderExclusion` в `runners/u7-bot/src/ui/open-school-student-group.community.ts`; e2e `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts` и `tasks.e2e.test.ts` — там, где они утверждают подтверждение «Да» у «Исключить» с карточки или тишину человеку;
- хвосты ревью Ф1 (§ 12).

**Не трогаем (вне фазы):** заявка и её уведомления — Ф1, как есть; «Оставить» (`keep`, `outsiderKept`, `GROUP_OUTSIDER_CONFIRM.keep`) — как есть; задержка — Ф3; `getGroupInvite` — как есть (кнопка «👥 Войти в группу» обещает одобрение без ожидания — исключённому её не даём); ER закрытия дел (`closeOutsiderTasks`) и сверка — как есть; канал (`dmg-ui`) — без правок; служебная строка Telegram «удалил X» — не код, проверка в приёмке (§ 12, риски).

## 3. Было → станет

| Где | Было | Станет |
|---|---|---|
| `GroupOutsiderVo` | `since`, `excludedAt?`, `keptAt?` | + `note?` — слово организатора при исключении |
| `GroupParticipantAr.exclude(hasBasis, at)` | `outsider → { since, excludedAt }`, событие `{ participantId }` | `exclude(hasBasis, note, at)`: + `outsider.note`, если слово есть; событие + `userId`, + `note?` |
| повторный вход после исключения (`noteJoined`) / выход (`noteLeft`) | `outsider` перезаписывается / снимается | то же; слово уходит вместе с прежним `outsider` |
| `excludeOutsider` | вход `{ participantId }` | вход + `note?` (`OrganizerNoteVo`) |
| ссылка группы для исключённого | нет: `getGroupInvite` даёт её только с основанием | новый запрос `getGroupRequestLink` — ссылка с заявкой тому, у кого есть запись участника группы |
| исключённый после «Исключить» | тишина, группа пропала | уведомление `groupOutsiderExcluded` |
| «🚪 Исключить» на `myTasks` | `confirm` → «Да» | `fields: [{ name: 'note', meaning: GROUP_EXCLUDE_NOTE }]`, без `confirm` — как «Отклонить» Ф1 |
| «🚪 Исключить» на `groupOutsiders` (действие строки) | `confirm` «…Вернуться он сможет по ссылке с заявкой» | `confirm` остаётся, текст — «бот напишет ему…» (без слова: UI-38) |
| строка о закрытом личном чате | на заявке (`groupRequest`, карточка заявки `myTasks`), текст и ветка «ник / без ника» — дважды | ещё на карточке участника `myTasks` и у строки списка `groupOutsiders`; текст и ветка — одно место, `ContactLinks` |

## 4. Что уже есть

- **Слово организатора** — `OrganizerNoteVo` (`group-participant.state.ts`): обрезка, пустое → `undefined`, предел 500. Берём как есть. **Образец перехода со словом** — `GroupParticipantAr.decline(note, at)` (запись поля и события только при слове). **Образец UC** — `declineJoinRequest` (`note: v.optional(OrganizerNoteVo)`, тесты разбора входа через `v.safeParse(Def.input, …)`).
- **Образец уведомления** — `groupJoinDeclined`: Def `platform/ui/src/streams/decide-group-join/group-join-declined.notification.ts`, код `frontend/streams/logic/src/decide-group-join/group-join-declined.ncode.ts` (+ тест), вид `frontend/streams/chat/src/decide-group-join/group-join-declined.view.ts`; чтение от имени получателя — `groupJoinApproved` (`reads: [GetGroupInviteUcDef]`, отказ чтения — без поля). Примеры длинного и Markdown-слова — `LONG_DECLINE_REASON`, `MARKDOWN_DECLINE_REASON`.
- **Образец UC-запроса ссылки** — `getGroupInvite` (Def `platform/domain/src/stream/group-participant/uc/get-group-invite.uc.ts`, реализация `backend/stream/src/group-participant/uc/get-group-invite.uc.ts`): `allowAll`, о себе, пусто без ошибки; порт школы `resolve.school.groupInviteUrl()`; запись участника — `participants.findById(GroupParticipantId.of(schoolId, userId))`.
- **Поле вместо подтверждения** — `myTasks.actions.decline` (`fields` с правкой смысла `GROUP_DECLINE_NOTE`) и `declineJoin()` в `my-tasks.scode.ts`.
- **`directClosed`** — карточка заявки `myTasks` и `GroupRequestFields`; ставит код по `directChannel === 'blocked'` из уже прочитанного `getUsersByIds` (`MyTasksScreenCode.directClosed`). `OutsiderCard.complete` уже получает третий аргумент `directClosed` (`CardDraft`) — сейчас не берёт. `groupOutsiders` уже читает `getUsersByIds`.
- **Связь с человеком в беседе** — `ContactLinks` (`frontend/profile/chat/src/shared/contact-links.ts`, вход `fe-profile-chat/public`): «слова связи с человеком — одно место на все экраны». Строке «✉️» место здесь.
- **Хаб школы** — `SchoolHubScreenDef`, ссылка уведомления — как в `groupJoinDeclined`.
- **Поле ссылки** — `GroupInviteUrlField`, пример — `GROUP_INVITE_EXAMPLE_URL` (`streams/shared/group-invite-data.ts`).

Не создаём заново: второго Vo слова, второго чтения пользователей, своего фильтра получателей, промежуточного экрана ради кнопки-ссылки (§ 10).

## 5. Контракты

### Домен (`platform/domain/src/stream/group-participant/`, `backend/stream/src/group-participant/`)

- `GroupOutsiderVo` + `note: v.optional(F.string('Слово организатора при исключении — его увидит исключённый'))`; док-комментарий — про `note`.
- `GroupParticipantAr.exclude(hasBasis: boolean, note: string | undefined, at: Timestamp)` — отказы и их порядок как есть (`NOT_OUTSIDER`, затем `HAS_BASIS`); `draft.outsider = { since, excludedAt: at, ...(note ? { note } : {}) }`; событие `outsiderExcluded.make({ participantId, userId, ...(note ? { note } : {}) })`. Док-комментарий — про слово.
- `GroupParticipantEvents.outsiderExcluded.payload` — `{ participantId, userId: F.uuid('исключённого'), note: v.optional(F.string('Слово организатора, как он его ввёл')) }`; описание события — «…исключённому бот пишет, почему и как вернуться».
- `ExcludeOutsiderUcDef.input` — `{ participantId, note: v.optional(OrganizerNoteVo) }`; `description` — + «…исключённому бот пишет причину и слово организатора, если оно есть». Реализация `ExcludeOutsiderUc` передаёт `note` в Ar.
- **Новый** `GetGroupRequestLinkUcDef` (`uc/get-group-request-link.uc.ts`, имя `getGroupRequestLink`, label «Ссылка в группу с заявкой»): `type: 'query'`, `visible: true`, `callers: ['user']`, `policy: allowAll` (о себе, во входе ничего), `input: v.object({})`, `output: v.object({ requestUrl: v.optional(F.string('Ссылка школы в группу студентов с заявкой')) })`, `errors: []`. Смысл (док и `description`): ссылка, по которой человек просится в группу — заявку решает организатор, если основания нет; приходит тому, о ком у школы есть запись участника группы (подавал заявку или входил в группу), и если школа задала ссылку; иначе — пусто, без ошибки. Реализация `GetGroupRequestLinkUc` — запись `participants.findById(GroupParticipantId.of(schoolId, uuid вызывающего))`; есть — `school.groupInviteUrl()`; ничего не пишет. Регистрация: `platform/domain/src/stream/stream.module.ts`, `contract.ts`, `backend/stream/src/stream.module.ts`.
- Почему не `getGroupInvite`: его ссылка — кнопка «👥 Войти в группу» с обещанием «бот одобрит сам»; у исключённого основания нет, обещание соврёт. Почему запись участника, а не «исключён»: бот выводит из группы, выход (`noteLeft`) снимает `outsider`, и код уведомления может прочитать запись уже без `excludedAt`; запись участника не удаляется никогда.

### UI

**Уведомление** `GroupOutsiderExcludedNotificationDef` (`groupOutsiderExcluded`, `platform/ui/src/streams/review-outsiders/group-outsider-excluded.notification.ts`): событие `outsiderExcluded`, получатель `{ from: 'payload', fields: ['userId'] }`, `reads: [GetGroupRequestLinkUcDef]`, `data: { note?: string, requestUrl?: GroupInviteUrlField }`, `links: () => [SchoolHubScreenDef]`. Код: `note` — из payload как есть; `requestUrl` — `getGroupRequestLink` от имени получателя; пусто или отказ чтения — поля нет, уведомление уходит. Примеры: со словом и ссылкой, без слова, без ссылки, длинное слово (`LONG_DECLINE_REASON`), Markdown (`MARKDOWN_DECLINE_REASON`).

**Тексты (ui).** Абзацы через пустую строку; строка «📝» и её абзац — только при слове:

```
🚪 Ты больше не в группе студентов школы

Так решили организаторы: группа — для студентов потоков школы, её менторов и организаторов.

📝 Слово организатора: <note>

Вернуться можно: запишешься на поток — войдёшь в группу сам, потоки — в разделе «Школа». Думаешь, что это ошибка, — попросись обратно по ссылке, организаторы увидят просьбу: <requestUrl>
```

Без ссылки — последний абзац без второго предложения: «Вернуться можно: запишешься на поток — войдёшь в группу сам, потоки — в разделе «Школа».» Кнопка — `schoolHub` (подпись — `label` экрана, как в Ф1).

**Общие тексты** (`streams/shared/student-group-data.ts`):

- `GROUP_EXCLUDE_NOTE` — правка смысла поля `note` для «Исключить» карточки: подпись «📝 Слово организатора — необязательно»; подсказка «Бот напишет человеку: он больше не в группе, группа — для студентов, менторов и организаторов школы, и как вернуться. Твоё слово он увидит под причиной. Нечего добавить — жми «След.»: участник будет исключён.»
- `GROUP_OUTSIDER_CONFIRM.exclude` (теперь только экран-список) — `label` как есть; `description` — «Человек выйдет из группы. Бот напишет ему: он больше не в группе, группа — для студентов, менторов и организаторов школы, и как вернуться.» Док-комментарий константы — без «одни на два экрана» для `exclude`.
- `GroupOutsiderRow` + `directClosed: v.boolean()` («Личный чат участника с ботом закрыт — бот не сможет ему написать»).

**Экран `myTasks`** (`platform/ui/src/tasks/view-my-tasks/my-tasks.screen.ts`): `actions.exclude` — `fields: [{ name: 'note', meaning: GROUP_EXCLUDE_NOTE }]`, `confirm` снят; `hint` — «Вывести из группы — бот напишет ему почему»; `description` — «…бот пишет ему причину и слово организатора, если оно есть; подтверждение — шаг слова, «След.» исключает без слова…». `GroupOutsiderCard` + `directClosed` (описание — как у карточки заявки). Описание экрана — где говорит о подтверждении «Исключить», поправить. Пример карточки участника с закрытым чатом.

**Код `myTasks`** (`frontend/tasks/logic/src/view-my-tasks/`): `OutsiderCard.complete` кладёт `directClosed`; `exclude` — `command` `{ participantId, note? }` из `input.note`, как `decline`. Общий шаг «решение со словом» для `decline` и `exclude` — один (хвост Ф1 п. 7: `decide(kind)` не вызывать дважды).

**Вид `myTasks`** (`frontend/tasks/chat/src/view-my-tasks/my-tasks.view.ts`): у карточки участника при `directClosed` — строка «✉️» (через `ContactLinks`); пояснение `outsiderContext` — «Вошёл в группу студентов школы, но не учится в потоке и не работает в школе. Исключишь — бот напишет ему почему и как вернуться; оставишь — больше не спрошу.»

**Экран `groupOutsiders`**: `actions.exclude.description` — «Исключает выбранного участника из группы студентов; бот пишет ему причину и как вернуться.»; `hint` — «Вывести из группы — бот напишет ему почему»; описание экрана — «…у кого личный чат с ботом закрыт — пометка ✉️». Код: `directClosed` строки — по `directChannel === 'blocked'` из уже прочитанного `getUsersByIds`; профиля нет или отказ — `false`. Вид: у строки с `directClosed` — хвост « — ✉️ бот не напишет: личный чат закрыт»; пояснение `NOTE` — «Исключённому бот напишет, почему и как вернуться; с пометкой ✉️ — не сможет, напиши сам. Оставленного больше не спрашиваю, пока он не выйдет из группы.» Пример списка с закрытым чатом у одной строки.

**`ContactLinks`** (`frontend/profile/chat/src/shared/contact-links.ts`): метод `appendDirectClosed(text)` — строка «✉️ Написать ему бот не сможет: личный чат с ботом закрыт. Напиши ему сам — ник в профиле.» / «…Напиши ему сам, как найдёшь в профиле.» по своему `hasNick`; текст — в `CONTACT_TEXTS`. Строку дописывает без переводов по краям (правило класса). `group-request.view.ts` и `my-tasks.view.ts` (обе карточки) берут её отсюда; свои константы `CHAT_CLOSED` / `TEXTS.chatClosed` удаляются. Человек без профиля (`person` нет) — `ContactLinks` не построить: строка — вариант «без ника»; как это выразить (статический метод или `of` от пустого человека) — решает developer UI, текст один. Хвост списка `groupOutsiders` — короткая пометка, не эта строка.

**Описание реакции** `outsiderExclusion` — «…бот исключает его из группы студентов; причину и путь назад человеку пишет уведомление `groupOutsiderExcluded`, не эта реакция…» (как `groupJoinDecline` в Ф1).

## 6. Сохраняемое поведение

«Оставить» на обоих экранах — с прежним подтверждением; права (`canDecide`, `ACCESS_DENIED`), отказы (`NOT_FOUND`, `NOT_OUTSIDER`, `HAS_BASIS`) и их перехват (список перечитывается; карточка — «уже решено»); строки итога «Моих задач» (`excluded`, `kept`, `gone`); реакция бота `outsiderExclusion`; закрытие дел `closeOutsiderTasks`; уведомление организаторам `studentGroupOutsider`; `getGroupInvite`. Существующие тесты меняются только там, где сверяют payload `outsiderExcluded`, подпись `exclude(hasBasis, at)` или подтверждение «Исключить» на карточке.

## 7. Случаи

*test-designer домена и UI. Ритм — пачкой (работа по образцу Ф1): все тесты слоя → красный → код → зелёный.*

**Домен (`dmg-core` testing.md).**

1. Ar: `exclude(false, 'Поток закончился в мае', at)` — `outsider = { since, excludedAt, note }`, событие `outsiderExcluded { participantId, userId, note }`. *Ar unit, `group-participant.ar.test.ts`.*
2. Ar: `exclude(false, undefined, at)` — `note` нет ни в записи, ни в событии, `userId` есть (ключи — точно). *Ar unit.*
3. Ar: исключённый со словом снова вошёл (`noteJoined(false)`) — `outsider = { since }`, слова нет. *Ar unit.*
4. Ar: прежние отказы (`NOT_OUTSIDER`, `HAS_BASIS`) — с новой подписью, без лишнего теста на каждый (правка вызова). *Ar unit.*
5. UC `excludeOutsider`: слово «  …  » — в записи и событии обрезано; «   » — как без слова; ровно 500 — принято, 501 — отказ входа (через `v.safeParse(ExcludeOutsiderUcDef.input, …)`, как в Ф1). *UC, `exclude-outsider.uc.test.ts`.*
6. UC `excludeOutsider`: существующие случаи — ожидание payload + `userId`. *UC.*
7. UC `getGroupRequestLink`: запись участника есть (исключён; исключён и уже вышел — `outsider` снят; отклонённая заявка) и ссылка у школы есть — `requestUrl`; записи нет — пусто; ссылки у школы нет — пусто. *UC, `get-group-request-link.uc.test.ts`.*
8. ER `closeOutsiderTasks` — правка ожидания payload в тесте (как Ф1 с `joinDeclined`). *ER, как есть.*

Не проверяем повторно: `OrganizerNoteVo` сам по себе (закреплён Ф1 — здесь только что вход UC его берёт, случай 5); чтение старых записей без `note`; Policy.

**UI (`dmg-ui` testing.md).**

9. Код `groupOutsiderExcluded`: слово из payload как есть / без слова — без `note`; `requestUrl` из `getGroupRequestLink` (`ReadStub`); пусто и отказ чтения — без `requestUrl`; ссылка — `schoolHub`. *ncode unit по образцу `group-join-declined.ncode.test.ts` и `group-join-approved.ncode.test.ts`.*
10. Код `myTasks`: карточка участника — `directClosed` при `blocked` / `open` / без поля / без профиля; `exclude` вызывает UC с `{ participantId, note }`, без слова — без `note`; «Оставить» — вход прежний. *scode unit, `my-tasks.scode.test.ts`.*
11. Код `groupOutsiders`: `directClosed` строки — те же четыре исхода; `exclude` — вход `{ participantId }` (как есть). *scode unit, `group-outsiders.scode.test.ts`.*
12. `ContactLinks.appendDirectClosed` — с ником, без ника. *unit, `contact-links.test.ts`.* Виды: строка «✉️» у карточки участника `myTasks` при `directClosed`, нет — нет; пометка у строки `groupOutsiders`. *view unit.* Тесты строки заявки (`group-request.view.test.ts`, `my-tasks.view.test.ts`) — как есть: проверяют, что вынос не изменил текст.
13. Подтверждения у «Исключить» с карточки нет: сверять, что UC без ввода не вызван и исход шага — запрос поля, а не `not.toMatchObject({ kind: 'confirm' })` (хвост Ф1 п. 1 — так же поправить оба теста «Отклонить»). *scode unit.*
14. Тексты уведомления (со словом и ссылкой, без слова, без ссылки, 500, Markdown), шаг поля «Слово организатора» у «Исключить», список с пометкой, карточка с закрытым чатом — примеры манифестов в `open-school-bot.preview.test.ts` (снимки, CH-01). *Снимки примеров.*
15. Сквозной путь: «Исключить» с карточки со словом — исключённому «ты больше не в группе» со словом и ссылкой; со списка — без слова; «След.» — без слова. *e2e `streams-group.e2e.test.ts` или `tasks.e2e.test.ts` — где уже есть исключение; один-два теста, по образцу Ф1.*
16. Граф: `bun run graph` и правила UI зелёные — новые узлы и рёбра. *Гейт, не тест.*

Не проверяем: экранирование и обрезку слова в коде (транспорт; снимки — п. 14); подписи кнопок мастера (платформа).

## 8. Критерии приёмки фазы

- **К-3** — исключённому сразу уходит «ты больше не в группе» с правилом группы, путями назад (поток — «Школа», «попроситься обратно» — ссылка) и словом организатора, если оно есть (1, 2, 5, 7, 9, 14, 15).
- **К-6** (участник) — организатор до исключения видит, что получит человек (подсказка шага поля на карточке, подтверждение на списке), и пометку о закрытом чате на обоих экранах (10–14).
- **К-7** (исключение) — в группу ничего не пишется: реакция `outsiderExclusion` не меняется; служебная строка Telegram — проверка в приёмке.
- Сохраняемое (§ 6) — существующие тесты зелёные.

Правила: `dmg-core` — DOM-14, ARC-02, ERR-07; `dmg-ui` — UI-12, UI-13, UI-18, UI-32 (публичный вход канала — `ContactLinks`), UI-38, D-UI-151, D-UI-160, CH-01; проект — `process/rules.md`.

## 9. Данные и доступ

**Данные** (data-keeper; триггер — меняется состояние существующего агрегата). Затронуты записи `data/stream/…` участников группы (живые, не под git). `outsider.note` необязательно: старые записи читаются без миграции; новый код пишет поле только при исключении со словом. Откат: старый код отбрасывает лишнее поле при чтении (`v.object`), слово теряется, решение — нет. На деле слово живёт в записи недолго: бот выводит человека, выход (`noteLeft`) снимает `outsider` целиком — слово остаётся в событии и журнале операций; так и задумано (сообщение уже ушло). Действий с живыми данными в фазе нет; копия не нужна.

**Доступ** (security-auditor; триггер — свободный текст уходит другому человеку; новое чтение ссылки группы человеком без основания).

- Право исключать — `canDecide`, как есть; новое поле входа права не меняет.
- Слово — ввод организатора школы; предел 500 — в схеме UC; разметку экранирует транспорт (пример Markdown — п. 14); в журнал ошибок не пишется (ERR-07).
- Получатель — только исключённый (`userId` события ставит Ar из записи, не вход). Организаторам и в группу слово не уходит.
- `getGroupRequestLink`: о себе (`allowAll`, вход пуст), чужого не раскрывает — только «есть ли у меня запись». Ссылка с заявкой не секрет: в группу пускает только одобрение (`GroupInviteUrlField`). Отдаём её лишь тем, кто уже был в группе или подавал заявку, — то есть тем, у кого она и так была. Новый путь давления на организаторов (спам заявками) не открывается: заявка ждущая не дублируется (`requestJoin` → `unchanged`).

Находок нет.

## 10. Не покрыто платформой

- **Кнопка-ссылка (URL) в уведомлении** — четвёртый случай (Ф1 § 10): spec SC-4 хочет кнопку «🙋 Попроситься обратно в группу». *Решение tech-lead UI — обход, как в Ф1:* ссылка текстом в абзаце «Вернуться можно…». В журнал — к кандидату «Заявка платформе: URL-кнопка в уведомлении» (четвёртый случай).
- **Поле у действия строки** (UI-38): на `groupOutsiders` «Исключить» без слова — решение плана (§ 8), платформе не заявляем.

## 11. Комнаты

**Одна комната на оба слоя** (план) — субагент `general-purpose`, Sonnet, ритм пачкой; внутри — эстафета: test-designer домена → developer домена → test-designer UI → developer UI. **Промежуточного коммита нет**: коммит — менеджер после гейта фазы (ловушка Ф1: `agent-gate` видит затронутое только по `git status`).

Файлы: `platform/domain/src/stream/**` (группа участника, `stream.module.ts`, `contract.ts`), `backend/stream/src/**` (группа участника, `stream.module.ts`), `platform/ui/src/streams/**`, `platform/ui/src/tasks/**`, `platform/ui/src/index.ts`, `frontend/streams/**`, `frontend/tasks/**`, `frontend/profile/chat/src/shared/contact-links*`, `runners/u7-bot/src/ui/**`, `runners/u7-bot/tests/e2e/**` (только случаи § 7, п. 15 и правки устаревших ожиданий), `docs/state/` (`bun run docs:gen`). Гейт шага — `bun test <файл>`; тяжёлое (всё repo) — только через `flock ~/.cache/heavy-run.lock`.

Гейт фазы (`flock ~/.cache/heavy-run.lock bun run scripts/agent-gate.ts`) и коммит — менеджер; ревью — отдельная комната (Opus) на снимке коммита.

## 12. Риски, хвосты Ф1, решено без человека, вопросы

**Риски.**

- **Служебная строка Telegram «удалил X» (К-7).** Бот её не пишет и не трогает; видна ли она участникам группы — проверяется на живой группе в ручной проверке приёмки. Видна — известный остаток в итог работы и кандидат платформе (spec, «Вопросы проектированию»: закрыть до выпуска — убрать или записать остатком).
- Порядок: уведомление и вывод из группы идут независимо; при сбое вывода человек получит «ты больше не в группе», оставаясь в ней. Исход «команда домена выполнена, Telegram — недоставка» — как у всех реакций; на текст не влияет.
- Исключённый с закрытым личным чатом не узнает — организатор видел пометку до решения (К-6); недоставка — DISC-OS-39.

**Хвосты ревью Ф1** (бриф Ф1 § 15) — в этой фазе:

1. Тесты «подтверждения нет» (`group-request.scode.test.ts`, `my-tasks.scode.test.ts`) — сверять исход по-настоящему (случай 13) → test-designer UI.
2. Строка «✉️» — в `ContactLinks` (§ 5) → developer UI.
3. Описание `joinApproved.userId` (`group-participant.events.ts`) и комментарий в `group-join-approved.ncode.test.ts`: `userId` нет и при `by: 'organizer'`, если повторная заявка одобрилась по основанию, — фильтр держится на `userId`, а не на `by`; поправить слова → developer домена (комментарий теста — developer UI).
4. Лишний тест в `group-participant.ar.test.ts` (ключи payload у `basis` повторяет соседний) — слить в один; пустая проверка «ничего не записано» в тесте 500/501 `decline-join-request.uc.test.ts` (`handle` не вызван) — убрать → test-designer домена.
6. Экспорт `OrganizerNoteVo` из `contract.ts` — вне домена не нужен (UI правит смысл поля через `fields`) → снять → developer домена.
7. `decide(...)` дважды в `my-tasks.scode.ts` — общий шаг «решение со словом» (§ 5) → developer UI.

(п. 5 — остаётся как есть, решение tech-lead UI в Ф1.)

**Решено без человека** (tech-lead домена и UI, ui; строки — и в spec § 6):

| Вопрос | Выбрано | Как переиграть |
|---|---|---|
| Откуда ссылка «Попроситься обратно» | новый запрос `getGroupRequestLink`: ссылка с заявкой тому, у кого есть запись участника группы; `getGroupInvite` не расширяем — его кнопка обещает одобрение без ожидания | отдавать всем (`allowAll` без записи) — одна строка; ссылку в событие — дорого и неверно (событие не несёт настроек школы) |
| «Попроситься обратно» кнопкой | текстом в сообщении (платформа не умеет URL-кнопку в уведомлении) — четвёртый случай заявки платформе | заявка платформе → кнопка |
| Ссылки у школы нет | второе предложение пути назад опускается, остаётся «запишешься на поток» | — |
| Пометка о закрытом чате на списке | короткий хвост строки « — ✉️ бот не напишет: личный чат закрыт» и пояснение под списком | полная строка «✉️» под каждым — длинно |

**Вопросы человеку:** нет.

## 13. Вердикты

- **tech-lead домена:** согласен — `exclude` повторяет `decline` Ф1; новый запрос — того же рода, что `getGroupInvite`, без новой связи модулей; почему запись участника, а не «исключён» — гонка с `noteLeft` названа.
- **tech-lead UI:** согласен — образцы названы (`groupJoinDeclined`, `groupJoinApproved`, `myTasks.decline`); строка «✉️» — в публичный вход `fe-profile-chat` (UI-32); обход URL-кнопки записан.
- **ui:** согласен — тексты сверены с spec SC-4: правило без оценки, «так решили организаторы», два пути назад; отступление (ссылка текстом, без ссылки — один путь) — в «Решено без человека».
- **test-designer домена:** согласен — случаи 1–8 покрывают К-3 в домене; повтор `OrganizerNoteVo` не тестируем.
- **test-designer UI:** согласен — уровни по пирамиде; уведомление — код + снимки, сквозной — один-два e2e; хвост п. 1 закрыт случаем 13.
- **data-keeper:** согласен — миграции нет, откат безопасен; короткая жизнь слова в записи — по замыслу.
- **security-auditor:** согласен — получатель из записи; новый запрос о себе, ссылка не шире прежнего.
- architect — триггер не сработал (новый запрос в том же модуле и агрегате, без новой связи и хранилища).

Бриф достаточен, чтобы работать без spec.

## 14. Сдача

*Пишут исполнители (`implementation.md`, «Сдача»).*

### Домен

**Сделано.**

- Тесты (случаи 1–8, хвосты Ф1 п. 3, 4, 6): `group-participant.ar.test.ts` (1–4; слияние двух тестов `basis` в один — п. 4), `exclude-outsider.uc.test.ts` (5, 6), новый `get-group-request-link.uc.test.ts` (7), `er/close-outsider-tasks.er.test.ts` (8), `decline-join-request.uc.test.ts` (убрана пустая проверка `saved` в тесте 500/501 — п. 4).
- Код: `group-participant.state.ts` (`GroupOutsiderVo.note`), `group-participant.ar.ts` (`exclude(hasBasis, note, at)`), `group-participant.events.ts` (`outsiderExcluded` + `userId`, `note`; описание `joinApproved.userId` — п. 3), `uc/exclude-outsider.uc.ts` (Def и `backend/stream`), новый запрос `getGroupRequestLink` (Def, реализация, регистрация в обоих `stream.module.ts` и `contract.ts`), снят экспорт `OrganizerNoteVo` из `contract.ts` (п. 6; UI его не брал).
- Ритм: красных до кода — 14 (Ar: 4 — три теста `exclude` и «со словом вошёл снова» (схема записи ещё не знала `note`); UC `excludeOutsider`: 4; `getGroupRequestLink`: файл не загружался, 6 тестов). ER-тест `closeOutsiderTasks` зелёный и до кода (лишнее поле payload игнорируется). После кода: 953 зелёных в `platform/domain/src/stream` и `backend/stream/src/group-participant`; `bun run check` пакетов — `platform/domain` 1378 зелёных, `backend/stream` 591, biome и tsc чисты.

**Отступления.** Нет. Запись участника для `getGroupRequestLink` — `participants.findById(...)`, как в `getGroupInvite`; фикстур новых не вводил.

**Крайние случаи.** Слово есть / нет / пробелы / 500 / 501; исключённый со словом вошёл снова (слова нет); запись есть при исключён, вышел (вход снят), отклонена; записи нет; ссылки нет; чужая запись не в счёт. Не покрыто сознательно (по брифу): `OrganizerNoteVo` сам по себе, чтение старых записей без `note`, Policy.

**Лишние тесты.** Нет. Тест «со словом вошёл снова» держит, что слово уходит вместе с прежним `outsider` (иначе его мог бы заменить тест без слова).

**Сомнения ревьюеру.** Нет.

**Хвосты.** Нет.

### UI

**Сделано.**

- Тесты (случаи 9–15, хвосты Ф1 п. 1, 2, 7): новый `group-outsider-excluded.ncode.test.ts` (9); `my-tasks.scode.test.ts` (10, 13: `directClosed` участника, «Исключить» со словом / без слова / без ввода → `rejected`, «Оставить» с подтверждением; хвост п. 1), `group-outsiders.scode.test.ts` (11), `group-request.scode.test.ts` (13: «Отклонить» — `rejected` вместо `not confirm`), `contact-links.test.ts` (12: `appendDirectClosed`, `anonymous`), `my-tasks.view.test.ts` и `group-outsiders.view.test.ts` (12: строка «✉️» у карточки участника, хвост строки списка); `open-school-bot.preview.test.ts` (14: пять примеров уведомления, `myTasks outsiderClosedChat`, `groupOutsiders closedChat`); e2e (15): `streams-group.e2e.test.ts` (исключение со списка — исключённому «ты больше не в группе» без слова, прежний тест «человеку бот не пишет» переписан), `tasks.e2e.test.ts` (новый: исключение с карточки со словом, шаг поля вместо «Да»).
- Код и манифесты: `GroupOutsiderExcludedNotificationDef` (+ `index.ts`, `streams.ui-module.ts`, `open-school-bot.ui-app.ts`), код `group-outsider-excluded.ncode.ts`, вид `group-outsider-excluded.view.ts`, регистрация в `streams-codes.ts` и `streams-chat.views.ts`; `GROUP_EXCLUDE_NOTE`, новый текст `GROUP_OUTSIDER_CONFIRM.exclude`, `GroupOutsiderRow.directClosed`; экраны `myTasks` (`exclude` — поле вместо `confirm`, `GroupOutsiderCard.directClosed`, новый пример `outsiderClosedChat`) и `groupOutsiders` (`directClosed` строки, пример `closedChat`, тексты); коды `OutsiderCard`, `my-tasks.scode.ts` (общий `decideWithNote` для `decline` и `exclude` — п. 7), `group-outsiders.scode.ts`; виды `my-tasks.view.ts` (`outsiderContext`, «✉️» у участника), `group-outsiders.view.ts`; `ContactLinks.appendDirectClosed` + `anonymous()` (п. 2), `group-request.view.ts` и `my-tasks.view.ts` берут строку оттуда, `CHAT_CLOSED`/`TEXTS.chatClosed` удалены; описание реакции `outsiderExclusion`; комментарии `group-join-approved.ncode.test.ts` (п. 3). Снимки обновлены (7 новых, 6 изменённых текстом `outsiderContext` и `NOTE`), `bun run docs:gen` и `bun run graph` выполнены.
- Ритм: красных до кода — 33 теста (`tasks/logic` 12, `streams/logic` 7 + ncode-файл 5, `streams/chat` 1, `tasks/chat` 1, `profile/chat` 5, e2e 2) и весь `preview` (файл не загружался: нового Def не было). После кода: `frontend/tasks/logic` 72, `frontend/streams/logic` 534, `streams/chat` 33, `tasks/chat` 12, `profile/chat` 32, `runners/u7-bot` 1099 — 0 красных; `bun run check` (biome, tsc, тесты) чист по `platform/ui`, пяти пакетам фронта и `runners/u7-bot`; `dmg:check`, `docs:check`, `docs:gen --check`, `agents:check`, `arch:check` — без нарушений.

**Способ показа шага поля «Слово организатора» у «Исключить».** Тот же платформенный мастер из одного поля, что у «Отклонить» Ф1 (подпись «необязательно», подсказка `GROUP_EXCLUDE_NOTE.hint`, «След.» исключает). Проверен сквозным e2e на карточке.

**Отступления.**

- Для человека без профиля в `ContactLinks` — статический `ContactLinks.anonymous()` (вариант «без ника»; брифом решение отдано developer UI); текст один.
- Тест 15 «След.» отдельным e2e не писал: ветка «без слова» — в e2e со списка (UC без слова, уведомление без «Слова организатора») и в `my-tasks.scode.test.ts` («След.» = `input: {}` — вход UC без `note`). В тестах кода «След.» — как в Ф1, ввод `{}` платформенного мастера.
- Правка вне перечисленных в § 2 файлов: нет. Существующий тест `open-school-bot.preview.test.ts` («list» экрана `groupOutsiders`) сверял старый текст `NOTE` — ожидание заменено на новое.
- Описание `GroupOutsiderRow.directClosed` и поля карточки — как у заявки (брифом).

**Крайние случаи.** Закрыт / открыт / нет признака / нет профиля / отказ чтения профилей — оба экрана; строка «✉️» с ником, без ника, без профиля, у открытого чата нет; пометка в списке только у закрытого чата; слово есть / нет / ссылка есть / пусто / отказ чтения (код уведомления); 500 знаков и Markdown — снимки; «Исключить» без ввода — запрос поля, UC не вызван; перехваты `NOT_OUTSIDER`/`NOT_FOUND` у «Исключить» теперь через шаг слова. Не покрыто: подпись кнопок мастера (платформа), доставка по `RecipientList` (как Ф1: e2e).

**Лишние тесты.** Нет. Возможно, дублирует: `directClosed` строки списка «признака нет» и «профиля нет» — разные ветки кода (`user?.directChannel`), оставил оба.

**Сомнения ревьюеру.**

- Эмодзи ✉️ в пометке `NOTE` списка и в хвосте строки — по брифу; хвост строки в Telegram не ссылка, ник виден в той же строке.
- Сквозная проверка «служебная строка Telegram „удалил X"» (К-7) в этой фазе не делалась — по брифу это ручная приёмка.
- `GroupInviteUrlField` для `requestUrl` взят как есть (его описание говорит про кнопку «Войти в группу») — поле общее, текст описания можно уточнить позже.

**Хвосты.** Заявка платформе «URL-кнопка в уведомлении» — теперь четвёртый случай (бриф § 10) — в журнал при закрытии работы. Нигде в скилах и гайдах не мешало ничего существенного.

## 15. Ревью

*reviewer (Opus, отдельная комната), снимок 301143df7..48d9603a9, 2026-12-12.* **Вердикт: принять.** Блокирующих нет. Важные 1–2 — правка в этой фазе (по строке-двум, повторного ревью не нужно); заметки — в хвосты.

Проверено: домен (`exclude` со словом, событие с `userId`/`note`, вход UC через `OrganizerNoteVo`, новый `getGroupRequestLink` — о себе, по записи участника, без записи — пусто), UI (уведомление, поле вместо `confirm` на карточке, `confirm` на списке, `directClosed` на обоих экранах, `ContactLinks.appendDirectClosed`, хвосты Ф1 п. 1–4, 6, 7), реестры, описание реакции, снимки, e2e. Тексты § 5 совпадают дословно. К-3 — выполнен: прогон `tasks.e2e` с выводом показал исключённому сообщение со словом и ссылкой `https://t.me/+studentInvite` (запрос от имени получателя работает сквозь сборку). К-6 — выполнен: подсказка шага поля, подтверждение списка, пометка ✉️ на обоих экранах. К-7 — реакция `outsiderExclusion` изменилась только описанием; служебная строка Telegram — приёмка. Точечные тесты слоёв, `preview` и e2e исключения — зелёные. Отступления из сдачи (`ContactLinks.anonymous()`, «След.» без отдельного e2e) приняты.

1. `runners/u7-bot/tests/e2e/tasks.e2e.test.ts:265` — случай 15 брифа: «со словом **и ссылкой**»; тест сверяет только слово. Ссылка — единственное, что сквозь сборку держит регистрацию `getGroupRequestLink` в бэкенде и чтение от имени получателя: сломается — уведомление молча уйдёт без пути «попроситься обратно» (К-3), и ни один тест не покраснеет (ncode — на `ReadStub`). Добавить `toContain(TEST_SCHOOL.studentGroup.inviteUrl)`. **Важно**, причина — не применено → developer UI.
2. `platform/ui/src/streams/shared/group-invite-data.ts:14,20` — `GroupInviteUrlField` описан как «ставит код, когда ссылку отдал `GetGroupInviteUcDef`; нет — кнопки «Войти в группу» нет», а теперь это и `requestUrl` уведомления (`group-outsider-excluded.notification.ts:43`) из `getGroupRequestLink`, без кнопки. `docs/state` и граф говорят про `requestUrl` неправду; следующий агент по описанию решит, что поле — только для основания. Обобщить описание (ссылка школы с заявкой; как показать — решает вид). **Важно**, причина — не на пути (бриф велел взять поле как есть, расхождение описания не названо; исполнитель отметил в сомнениях) → developer UI.
3. `platform/domain/src/stream/group-participant/group-participant.ar.test.ts:444` — «без слова» повторяет вход и проверку записи теста `:415` (тот уже `toStrictEqual` по записи); нового — только строгость payload. Слить: в `:415` сверять событие `toStrictEqual` по payload, `:444` удалить. Та же пара у `decline` из Ф1 (`:352` / `:380`) — так же. Заметка (польза на тест, `roadmap/debt/README.md` § 3.1) → developer домена.
4. `frontend/profile/chat/src/shared/contact-links.test.ts:82` — «без переводов строки по краям» ничего не добавляет: тесты `:21–41` сверяют строку целиком через `toBe` (`PlainText` не обрезает), лишний `\n` их уже валит. Удалить. Заметка → developer UI.
5. `frontend/profile/chat/src/shared/contact-links.ts:93` — окончания «— ник в профиле» / «, как найдёшь в профиле» остались в методе, в `CONTACT_TEXTS` — только начало строки; бриф § 5: «текст — в `CONTACT_TEXTS`». Перенести окончания в словарь. Заметка → developer UI.
6. `runners/u7-bot/tests/e2e/tasks.e2e.test.ts:15–25` — шапка файла устарела: «исключение с карточки — то же ребро плюс бан, который держит `streams-group.e2e.test.ts`» (исключение с карточки теперь здесь же) и «подтверждение «Отклонить»» (с Ф1 — шаг поля). Поправить границу. Заметка → developer UI.
7. `runners/u7-bot/tests/e2e/streams-group.e2e.test.ts:530–533` — `waitUntil(lines > 0)` и сразу `toHaveLength(1)`: второе сообщение исключённому, пришедшее позже, тест не увидит. В `tasks.e2e` для того же стоит `Bun.sleep(QUIET_MS)` — повторить приём. Заметка → developer UI.
8. Схема `note` в данных уведомления — одна и та же в `group-join-declined.notification.ts:25` и `group-outsider-excluded.notification.ts:37` (тип, описание дословно). Вынести общее поле в `streams/shared/` (`shared-brick.md` § 1). Заметка → developer UI.

**Ответ на ревью (менеджер, в шляпе developer, 2026-12-12).** Исправлены все 8: 1 — e2e с карточки сверяет ссылку обратно; 2 — описание `GroupInviteUrlField` обобщено (оба запроса); 3 — дубль теста `exclude` слит, первый сверяет payload строго (пара `decline` Ф1 — оставлена как есть); 4 — лишний тест `contact-links.test.ts` снят; 5 — окончания строки «✉️» — в `CONTACT_TEXTS`; 6 — шапка `tasks.e2e` поправлена; 7 — пауза `QUIET_MS` в e2e со списка; 8 — `OrganizerNoteField` в `streams/shared/student-group-data.ts`, оба уведомления берут его. Гейт фазы повторно: зелёный, кроме известного `DataDirAudit`; `runners/u7-bot` `check` — 1099 зелёных.
