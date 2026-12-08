<!-- dmg-core docs gen — не править -->

# Менторы курса

Вид: UC (`useCase`) · id: `open-school/stream/listCourseMentors`

Менторы, когда-либо ведшие потоки по модулям курса, без повторов, — для получателей уведомлений.

Код: `platform/domain/src/stream/stream/uc/list-course-mentors.uc.ts`, `backend/stream/src/stream/uc/list-course-mentors.uc.ts`

## Связи

- → Вызывает UC: [Курсы, включающие модуль](../course/getCoursesIncludingModule.md)
- → Работает с агрегатом: [Поток](stream.md)
- ← Получатели из UC: [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Идентификатор курса |
| `exceptUserId` | string (uuid) | нет | Пользователь, которого не включать в ответ |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `mentorId` | string (uuid) | да | Идентификатор ментора потока |
