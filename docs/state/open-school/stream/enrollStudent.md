<!-- dmg-core docs gen — не править -->

# Записаться на поток

Вид: UC (`useCase`) · id: `open-school/stream/enrollStudent` · открыт человеку

Зачисляет вызывающего на поток: проверяет отсутствие живой записи, блокировку после неверных слов, допуск к модулю и наличие шагов; кодовое слово сверяет последним.

Код: `platform/domain/src/stream/student/uc/enroll-student.uc.ts`, `backend/stream/src/student/uc/enroll-student.uc.ts`

## Связи

- → Вызывает UC: [Условие допуска к модулю](../course/getModulePrerequisite.md)
- → Проверяет правило: [Попытки не исчерпаны](student.md#attemptsAvailable), [Не ментор потока](student.md#notStreamMentor), [Нет живой записи студента](student.md#notStudyingElsewhere), [Предыдущий модуль пройден](student.md#prerequisitePassed), [Поток в наборе](student.md#streamEnrolling), [В потоке есть шаги](student.md#streamHasSteps)
- → Публикует: [Студент зачислен](events.md#student/enrolled)
- → Отказывает ошибкой: [Поток не найден](errors.md#stream/STREAM_NOT_FOUND), [Вы уже проходите обучение в другом потоке](errors.md#student/STUDENT_ALREADY_STUDYING), [Набор на поток закрыт.](errors.md#student/STUDENT_ENROLLMENT_CLOSED), [Вы ведёте этот поток — записаться в него студентом нельзя](errors.md#student/STUDENT_MENTOR_CANNOT_ENROLL), [В потоке нет доступных шагов](errors.md#student/STUDENT_NO_STEPS), [Сначала пройдите предыдущий модуль](errors.md#student/STUDENT_PREREQUISITE_NOT_PASSED), [Слишком много неверных слов](errors.md#student/STUDENT_TOO_MANY_ATTEMPTS)
- → Работает с агрегатом: [Студент](student.md)
- ← Вызывает UC: [🔑 Ввести слово](../../openSchoolUi/streams/streamEnroll.md#enterKey), [📝 Записаться](../../openSchoolUi/streams/streamEnroll.md#join)

## Свойства

- `type`: command
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `enrollmentKey` | string | нет | Кодовое слово потока, если оно задано |

### `output`

Вариант 1:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `outcome` | "enrolled" | да | Исход: записан |
| `studentId` | string (uuid) | да | Идентификатор записи студента |

Вариант 2:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `outcome` | "wrong_key" | да | Исход: неверное кодовое слово, попытка учтена |
| `attemptsLeft` | integer | да | оставшихся попыток |
| `lockedUntil` | integer | нет | Время окончания блокировки записи |
