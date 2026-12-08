<!-- dmg-core docs gen — не править -->

# 🏁 Студент прошёл программу

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/programFinished`

Ментору потока сообщают, что студент прошёл программу модуля, и ведут на прогресс студента: поставить итог.

Код: `platform/ui/src/streams/manage-stream/program-finished.notification.ts`, `frontend/streams/logic/src/manage-stream/program-finished.ncode.ts`, `frontend/streams/chat/src/manage-stream/program-finished.view.ts`

## Получатели

выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`

## Связи

- → Ведёт на экран: [📊 Прогресс студента](../learning/studyProgress.md)
- → Уведомляется событием: [Студент прошёл программу модуля](../../open-school/stream/events.md#student/programFinished)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- → Получатели из UC: [Ментор потока](../../open-school/stream/listStreamMentors.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: finished, noName, long

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |
