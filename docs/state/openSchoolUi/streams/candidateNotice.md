<!-- dmg-core docs gen — не править -->

# Кандидат на снятие

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/candidateNotice`

Ментору потока сообщают, что студент неделю и больше не занимался: сколько дней, было ли предупреждение, и ведут на экран кандидата.

Код: `platform/ui/src/streams/manage-stream/candidate-notice.notification.ts`, `frontend/streams/logic/src/manage-stream/candidate-notice.ncode.ts`, `frontend/streams/chat/src/manage-stream/candidate-notice.view.ts`

## Получатели

выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`

## Связи

- → Ведёт на экран: [🛑 Кандидат на снятие](removeCandidate.md)
- → Уведомляется событием: [Студент — кандидат на снятие с учёбы](../../open-school/stream/events.md#student/inactivityRemoveCandidate)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- → Получатели из UC: [Ментор потока](../../open-school/stream/listStreamMentors.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: candidate, neverWarned, noName, long

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |
| `days` | integer | да | Полных дней без активности студента |
| `wasWarned` | boolean | да | Студенту ранее отправляли предупреждения о бездействии |
