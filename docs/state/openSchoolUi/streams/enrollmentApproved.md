<!-- dmg-core docs gen — не править -->

# Заявка принята

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/enrollmentApproved`

Студенту сообщают, что ментор принял его заявку в идущий поток: название потока; ссылка на «Вы записаны» с группой и учёбой.

Код: `platform/ui/src/streams/decide-enrollment-request/enrollment-approved.notification.ts`, `frontend/streams/logic/src/decide-enrollment-request/enrollment-approved.ncode.ts`, `frontend/streams/chat/src/decide-enrollment-request/enrollment-approved.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [✅ Запись прошла](streamEnrolled.md)
- → Уведомляется событием: [Заявка в идущий поток принята](../../open-school/stream/events.md#student/requestApproved)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: approved, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
