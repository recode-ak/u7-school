<!-- dmg-core docs gen — не править -->

# Заявку в группу не приняли

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinDeclined`

Человеку, подавшему заявку в группу студентов, сообщают об отказе: группа — для студентов, менторов и организаторов школы; слово организатора, если оно есть; ссылка на раздел «Школа», где можно посмотреть школу без группы.

Код: `platform/ui/src/streams/decide-group-join/group-join-declined.notification.ts`, `frontend/streams/logic/src/decide-group-join/group-join-declined.ncode.ts`, `frontend/streams/chat/src/decide-group-join/group-join-declined.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [Школа](../school/schoolHub.md)
- → Уведомляется событием: [Заявка на вход отклонена](../../open-school/stream/events.md#group-participant/joinDeclined)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: withNote, noNote, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `note` | string | нет | Слово организатора, как он его ввёл; нет — поля нет |
