<!-- dmg-core docs gen — не править -->

# Возврат в поток

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentReinstated`

Студенту сообщают, что ментор вернул его в идущий поток: название потока и сохранённый прогресс «пройдено N из M шагов» (если прогресс не прочитан — без него); ссылка на «Вы записаны» с группой и учёбой.

Код: `platform/ui/src/streams/reinstate-student/student-reinstated.notification.ts`, `frontend/streams/logic/src/reinstate-student/student-reinstated.ncode.ts`, `frontend/streams/chat/src/reinstate-student/student-reinstated.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [✅ Запись прошла](streamEnrolled.md)
- → Уведомляется событием: [Студент возвращён в поток](../../open-school/stream/events.md#student/reinstated)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Прогресс студента](../../open-school/stream/getStudentProgress.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: reinstated, noProgress, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `progress` | object (поля — в Def) | нет | Сохранённый прогресс по модулю; нет — не прочитан |
