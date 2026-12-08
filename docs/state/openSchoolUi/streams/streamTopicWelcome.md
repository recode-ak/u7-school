<!-- dmg-core docs gen — не править -->

# Тема потока создана: приветствие

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/streamTopicWelcome`

В новую тему потока в группе студентов бот пишет приветствие: название потока, дата и время старта по зоне школы и место встречи, если оно указано.

Код: `platform/ui/src/streams/manage-stream/stream-topic-welcome.notification.ts`, `frontend/streams/logic/src/manage-stream/stream-topic-welcome.ncode.ts`, `frontend/streams/chat/src/manage-stream/stream-topic-welcome.view.ts`

## Получатели

место по выходу UC [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md): сообщество — поле `community`, тема — поле `topic`; вход: `streamId` ← payload `streamId`

## Связи

- → Уведомляется событием: [Тема потока создана](../../open-school/stream/events.md#stream/topicAttached)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- → Получатели из UC: [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: welcome, noVenue, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `startDay` | string | да | День старта потока, ГГГГ-ММ-ДД, по зоне школы |
| `startTime` | string | да | Время старта потока по зоне школы: ЧЧ:ММ (UTC+5) |
| `venue` | string | нет | Место встречи: адрес или ссылка; нет — строки нет |
