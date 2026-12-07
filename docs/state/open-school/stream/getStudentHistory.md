<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStudentHistory"></a>
# История шагов студента

Вид: UC (`useCase`) · id: `open-school/stream/getStudentHistory` · поставщик: `dmg-core` · открыт человеку

Шаги студента потока по порядку выдачи: когда выдан и завершён, сколько времени ушло в занятиях, зачтён ли синхронизацией, место в программе. История публична, как прогресс студента.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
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
| `studentId` | string (uuid) | да | Идентификатор записи студента |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "stepId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор шага"
      },
      "issuedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время выдачи шага"
      },
      "completedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время завершения шага"
      },
      "studyMs": {
        "type": "number",
        "description": "Время на шаг в занятиях, мс; пусто — шаг не завершён, зачтён синхронизацией или завершён вне занятий"
      },
      "credited": {
        "type": "boolean",
        "description": "Шаг зачтён синхронизацией контента, а не пройден студентом"
      },
      "position": {
        "type": "object",
        "properties": {
          "projectIndex": {
            "type": "integer",
            "description": "проекта (с 1)"
          },
          "projectTitle": {
            "type": "string",
            "minLength": 1,
            "description": "Заголовок проекта"
          },
          "lessonIndex": {
            "type": "integer",
            "description": "урока (с 1)"
          },
          "lessonTitle": {
            "type": "string",
            "minLength": 1,
            "description": "Заголовок урока"
          },
          "stepIndex": {
            "type": "integer",
            "description": "шага в уроке (с 1)"
          },
          "totalSteps": {
            "type": "integer",
            "description": "шагов в уроке"
          }
        },
        "required": [
          "projectIndex",
          "projectTitle",
          "lessonIndex",
          "lessonTitle",
          "stepIndex",
          "totalSteps"
        ],
        "description": "Позиция шага в программе потока; шага нет в снимке — пусто"
      }
    },
    "required": [
      "stepId",
      "issuedAt",
      "credited"
    ],
    "description": "Шаг в истории студента"
  },
  "description": "Шаги студента по возрастанию выдачи",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [📜 История шагов](../../openSchoolUi/mentoring/studentHistory.md)
