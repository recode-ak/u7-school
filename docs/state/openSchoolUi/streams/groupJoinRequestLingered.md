<!-- dmg-core docs gen — не править -->

# Заявка в группу ещё ждёт

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinRequestLingered`

Человеку, чья заявка в группу студентов ждёт решения дольше срока, сообщают один раз, что заявка не потерялась и ответ придёт в этот чат.

Код: `platform/ui/src/streams/decide-group-join/group-join-request-lingered.notification.ts`, `frontend/streams/logic/src/decide-group-join/group-join-request-lingered.ncode.ts`, `frontend/streams/chat/src/decide-group-join/group-join-request-lingered.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Уведомляется событием: [Заявка в группу ждёт дольше срока](../../open-school/stream/events.md#group-participant/joinRequestLingered)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: lingered

### `data`

_Полей нет._
