<!-- dmg-core docs gen — не править -->

# Заявка в группу дошла

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinRequestReceived`

Человеку, подавшему заявку в группу студентов без основания, сообщают, что заявка дошла до организаторов школы и что ответ придёт в этот чат.

Код: `platform/ui/src/streams/decide-group-join/group-join-request-received.notification.ts`, `frontend/streams/logic/src/decide-group-join/group-join-request-received.ncode.ts`, `frontend/streams/chat/src/decide-group-join/group-join-request-received.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Уведомляется событием: [Заявка на вход в группу студентов](../../open-school/stream/events.md#group-participant/joinRequested)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: received

### `data`

_Полей нет._
