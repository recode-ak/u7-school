<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/enrollStudent"></a>
# Записаться на поток

Вид: UC (`useCase`) · id: `open-school/stream/enrollStudent` · поставщик: `dmg-core` · открыт человеку

Зачисляет вызывающего на поток в наборе или подаёт заявку в идущий: проверяет, что он не выбывал из потока, не проходил его и не ждёт решения по заявке, блокировку после неверных слов, отсутствие живой записи, допуск к модулю и наличие шагов; кодовое слово сверяет последним.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `enrollmentKey` | string | нет | Кодовое слово потока, если оно задано |

### `output`

```json
{
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "outcome": {
          "const": "enrolled",
          "description": "Исход: записан"
        },
        "studentId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор записи студента"
        }
      },
      "required": [
        "outcome",
        "studentId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "outcome": {
          "const": "requested",
          "description": "Исход: поток идёт — подана заявка ментору"
        },
        "studentId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор записи-заявки"
        }
      },
      "required": [
        "outcome",
        "studentId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "outcome": {
          "const": "wrong_key",
          "description": "Исход: неверное кодовое слово, попытка учтена"
        },
        "attemptsLeft": {
          "type": "integer",
          "description": "оставшихся попыток"
        },
        "lockedUntil": {
          "type": "integer",
          "minimum": 0,
          "description": "Время окончания блокировки записи"
        }
      },
      "required": [
        "outcome",
        "attemptsLeft"
      ]
    }
  ],
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Вызывает UC

- [Условие допуска к модулю](../course/getModulePrerequisite.md)

#### Проверяет правило

- [Попытки не исчерпаны](student.md#open-school/stream/student/attemptsAvailable)
- [Нет ждущей заявки в поток](student.md#open-school/stream/student/noPendingRequest)
- [Не проходил этот поток](student.md#open-school/stream/student/notFinishedThisStream)
- [Не выбывал из этого потока](student.md#open-school/stream/student/notLeftThisStream)
- [Не ментор потока](student.md#open-school/stream/student/notStreamMentor)
- [Нет живой записи студента](student.md#open-school/stream/student/notStudyingElsewhere)
- [Предыдущий модуль пройден](student.md#open-school/stream/student/prerequisitePassed)
- [В потоке есть шаги](student.md#open-school/stream/student/streamHasSteps)
- [Поток открыт](student.md#open-school/stream/student/streamOpen)

#### Публикует

- [Студент зачислен](../../events.md#open-school/stream/student/enrolled)
- [Подана заявка в идущий поток](../../events.md#open-school/stream/student/requested)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Вы уже проходите обучение в другом потоке](../../errors.md#open-school/stream/student/STUDENT_ALREADY_STUDYING)
- [Набор на поток закрыт.](../../errors.md#open-school/stream/student/STUDENT_ENROLLMENT_CLOSED)
- [Ты уже прошёл этот поток — записаться в него снова нельзя](../../errors.md#open-school/stream/student/STUDENT_FINISHED_THIS_STREAM)
- [Ты уже был в этом потоке — вернуться можно через ментора](../../errors.md#open-school/stream/student/STUDENT_LEFT_THIS_STREAM)
- [Вы ведёте этот поток — записаться в него студентом нельзя](../../errors.md#open-school/stream/student/STUDENT_MENTOR_CANNOT_ENROLL)
- [В потоке нет доступных шагов](../../errors.md#open-school/stream/student/STUDENT_NO_STEPS)
- [Сначала пройдите предыдущий модуль](../../errors.md#open-school/stream/student/STUDENT_PREREQUISITE_NOT_PASSED)
- [Заявка уже подана — ментор ещё не решил](../../errors.md#open-school/stream/student/STUDENT_REQUEST_PENDING)
- [Слишком много неверных слов](../../errors.md#open-school/stream/student/STUDENT_TOO_MANY_ATTEMPTS)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [🔑 Ввести слово](../../openSchoolUi/streams/streamEnroll.md#openSchoolUi/streams/streamEnroll/enterKey)
- [📝 Записаться](../../openSchoolUi/streams/streamEnroll.md#openSchoolUi/streams/streamEnroll/join)
