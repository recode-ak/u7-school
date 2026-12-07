<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/enrollStudent"></a>
# Записаться на поток

Вид: UC (`useCase`) · id: `open-school/stream/enrollStudent` · поставщик: `dmg-core` · открыт человеку

Зачисляет вызывающего на поток: проверяет отсутствие живой записи, блокировку после неверных слов, допуск к модулю и наличие шагов; кодовое слово сверяет последним.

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
- [Не ментор потока](student.md#open-school/stream/student/notStreamMentor)
- [Нет живой записи студента](student.md#open-school/stream/student/notStudyingElsewhere)
- [Предыдущий модуль пройден](student.md#open-school/stream/student/prerequisitePassed)
- [Поток в наборе](student.md#open-school/stream/student/streamEnrolling)
- [В потоке есть шаги](student.md#open-school/stream/student/streamHasSteps)

#### Публикует

- [Студент зачислен](../../events.md#open-school/stream/student/enrolled)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Вы уже проходите обучение в другом потоке](../../errors.md#open-school/stream/student/STUDENT_ALREADY_STUDYING)
- [Набор на поток закрыт.](../../errors.md#open-school/stream/student/STUDENT_ENROLLMENT_CLOSED)
- [Вы ведёте этот поток — записаться в него студентом нельзя](../../errors.md#open-school/stream/student/STUDENT_MENTOR_CANNOT_ENROLL)
- [В потоке нет доступных шагов](../../errors.md#open-school/stream/student/STUDENT_NO_STEPS)
- [Сначала пройдите предыдущий модуль](../../errors.md#open-school/stream/student/STUDENT_PREREQUISITE_NOT_PASSED)
- [Слишком много неверных слов](../../errors.md#open-school/stream/student/STUDENT_TOO_MANY_ATTEMPTS)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [🔑 Ввести слово](../../openSchoolUi/streams/streamEnroll.md#openSchoolUi/streams/streamEnroll/enterKey)
- [📝 Записаться](../../openSchoolUi/streams/streamEnroll.md#openSchoolUi/streams/streamEnroll/join)
