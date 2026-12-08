<!-- dmg-core docs gen — не править -->

# Дни без активности студента

Вид: UC (`useCase`) · id: `open-school/stream/getStudentInactivity` · открыт человеку

Запись студента и число полных дней без активности. Метрика студента публична (решение Нурболата 2026-11-28).

Код: `platform/domain/src/stream/student/uc/get-student-inactivity.uc.ts`, `backend/stream/src/student/uc/get-student-inactivity.uc.ts`

## Связи

- → Отказывает ошибкой: [Студент не найден](errors.md#student/STUDENT_NOT_FOUND)
- → Работает с агрегатом: [Студент](student.md)
- ← Читает UC: [🛑 Кандидат на снятие](../../openSchoolUi/streams/removeCandidate.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи студента |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `inProgress` | boolean | да | студент учится сейчас |
| `inactiveDays` | integer | да | полных дней без активности |
