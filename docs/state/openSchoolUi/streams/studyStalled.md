<!-- dmg-core docs gen — не править -->

# Учёба стоит

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studyStalled`

Студенту сообщают, сколько дней он не занимается в потоке, и что при бездействии ментор может снять его с учёбы.

Код: `platform/ui/src/streams/manage-stream/study-stalled.notification.ts`, `frontend/streams/logic/src/manage-stream/study-stalled.ncode.ts`, `frontend/streams/chat/src/manage-stream/study-stalled.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [Карточка потока](streamCard.md)
- → Уведомляется событием: [Студент не занимается](../../open-school/stream/events.md#student/inactivityWarning)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: first, repeat

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `days` | integer | да | Полных дней без активности студента |
| `streamTitle` | string | да | Название потока |
