<!-- dmg-core docs gen — не править -->

# Поток завершён: сообщение в тему

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/streamTopicFinished`

В тему завершённого потока в группе студентов пишут, когда тема удалится и кто останется в группе: название потока и день удаления, без ссылок.

Код: `platform/ui/src/streams/manage-stream/stream-topic-finished.notification.ts`, `frontend/streams/logic/src/manage-stream/stream-topic-finished.ncode.ts`, `frontend/streams/chat/src/manage-stream/stream-topic-finished.view.ts`

## Получатели

место по выходу UC [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md): сообщество — поле `community`, тема — поле `topic`; вход: `streamId` ← payload `streamId`

## Связи

- → Уведомляется событием: [Поток завершён](../../open-school/stream/events.md#stream/completed)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- → Получатели из UC: [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: finished, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `topicRemovalDay` | string | да | День удаления темы потока, ГГГГ-ММ-ДД, по зоне школы |
