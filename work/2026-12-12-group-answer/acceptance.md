# Приёмка: «Ответ подавшему заявку в группу студентов и исключённому»

## Итог против плана (architect)

**Дата:** 2026-12-12. **Вердикт:** согласен, с двумя мелкими замечаниями (записать, не чинить).

**Проверено:** `git diff main...HEAD` без `work/` и `docs/state/` против плана § 3 «Устройство», § 4, § 8 и брифов Ф1–Ф3; граф — `bunx dmg-core show` по `joinDeclined`, `joinApproved`, `outsiderExcluded`, `joinRequestLingered`, `who-calls`/`show` по `getGroupRequestLink` и `noticeLingeringRequests`; `bun run arch:check` — 0 нарушений (open-school и project).

- **События → уведомления.** Контракты легли по плану: `joinDeclined` + `userId`, `note?`; `outsiderExcluded` + `userId`, `note?`; `joinApproved.userId?` только при `by: organizer` (`approve`; `requestJoin` по основанию поля не пишет — закреплено тестом по `payload`); новое `joinRequestLingered { participantId, userId }`. Получатель во всех пользовательских уведомлениях — `recipients.from: 'payload', fields: ['userId']`; организаторы — `ListSchoolOrganizersUcDef`, как у `groupJoinRequest`. В графе у каждого события ровно те подписчики, что в плане; прежние реакции (`closeJoinRequestTasks`, `closeOutsiderTasks`, реакции сообщества) не тронуты, поля payload для них необязательны.
- **Связи модулей.** Новых нет: уведомления читают только `GetGroupInviteUcDef`, `GetGroupRequestLinkUcDef` (оба `stream`), `GetUsersByIdsUcDef` и `ListSchoolOrganizersUcDef` (уже были у `groupJoinRequest`). `arch:check` чист. Новый UC и Job экспортированы через `contract.ts` (ARC-04), зарегистрированы в `StreamModuleDef` и `streamMap`.
- **Ф3.** Job отдельный, не шаг `syncOrganizerTasks` (§ 8): решает агрегат (`noticeLinger`), Job проводит; пометка и событие пишутся в одной UoW на заявку, сбой — `failed` в отчёте, повтор не задвоит; повторная заявка начинает отсчёт заново (тест). Порог — константа домена `JOIN_REQUEST_LINGER_MS`. Один `findPendingRequests` на прогон — на тысячах ждущих заявок не проблема (заявок единицы).
- **Данные.** `note`, `lingerNoticedAt` необязательны, миграции нет (§ 5). Слово — только у `declined`-заявки и `outsider`; повторная подача и повторный вход его затирают (тесты).
- **Слои.** Канал без правок (как в плане); в `frontend/*/logic` общий `GroupApplicant` вынесен классом для двух уведомлений организаторам; `groupRequest`, `groupOutsiders`, `myTasks` получили `fields: ['note']` вместо `confirm`.

### Отступления от плана

Все названы и записаны в брифах («Решено без человека») и журнале; на смысл работы не влияют.

- URL-кнопки в уведомлении нет (платформа не умеет): ссылка «Войти в группу» и «Попроситься обратно» — текстом в сообщении, а не кнопкой, как в плане § 3. Записано в брифах Ф1 и Ф2, spec (SC-4), журнале («Кандидаты в очередь»: заявка платформе `dmg-ui`, четвёртый случай).
- Новый запрос `getGroupRequestLink` (Ф2): в плане § 3 назван общей фразой «как у „Вы записаны“», сам UC не назван. Записан в брифе Ф2 и журнале.
- Слова на экране-списке нет (UI-38) — это в плане (§ 1, § 8).

### Замечания

1. `work/2026-12-12-group-answer/plan.md:50` — § 3 не называет UC `getGroupRequestLink` и «текстом, а не кнопкой»; план расходится с готовым (деталь есть в брифе Ф2 и журнале). Не ломает ничего, но план — первый документ для следующего читателя → менеджеру: дописать в § 3 или пометить «см. бриф Ф2» при закрытии работы.
2. `platform/domain/src/stream/student-group.const.ts:16` — порог 3 дня стоит константой, но литерал «3 дня» продублирован текстом в `frontend/streams/chat/src/student-group/group-join-request-lingering-reminder.view.ts:17`, `platform/ui/src/streams/student-group/group-join-request-lingering-reminder.notification.ts` (label) и примерах `my-tasks.screen.ts`. Дублирование названо в комментарии константы («меняя порог, менять текст»), теста, который свяжет их, нет. Дёшево при смене порога забыть → не чинить сейчас; записать строкой в `roadmap/debt/code.md` при закрытии (или тест «текст содержит порог в днях» — решает менеджер).

### Долг и хвосты

Незаписанного в слоях противоречия не нашёл. Пока записано только в `journal.md` («Хвосты», «Кандидаты в очередь»): заявка платформе `dmg-ui` (URL-кнопка в уведомлении), `agent-gate` по закоммиченным пакетам и по первому красному пакету, ловушка `DataDirAudit` в worktree. В `roadmap/debt/` и `docs/decisions.md` из этой работы ничего не добавлено; решения про слово организатора/`joinApproved.userId` живут в плане § 8 — при закрытии работы перенести в `summary.md`/архив по правилу «знание, а не история» → менеджеру.
