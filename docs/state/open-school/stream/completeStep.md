<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/completeStep"></a>
# Завершить шаг

Вид: UC (`useCase`) · id: `open-school/stream/completeStep` · поставщик: `dmg-core` · открыт человеку

Отмечает шаг выполненным и выдаёт следующий; результат — уровень перехода (шаг, урок, проект, поток).

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "isSelf",
  "label": "Сам студент",
  "denyMessage": "Отметить шаг, вести занятие или выйти из потока может только сам студент"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `streamId` | string (uuid) | да | Идентификатор потока |
| `stepId` | string (uuid) | да | Идентификатор шага |

### `output`

```json
{
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "level": {
          "enum": [
            "step"
          ],
          "type": "string",
          "description": "уровня: шаг"
        },
        "currentStepId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор следующего шага"
        }
      },
      "required": [
        "level",
        "currentStepId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "level": {
          "enum": [
            "lesson"
          ],
          "type": "string",
          "description": "уровня: урок"
        },
        "currentStepId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор следующего шага"
        },
        "completedLessonId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор завершённого урока"
        }
      },
      "required": [
        "level",
        "currentStepId",
        "completedLessonId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "level": {
          "enum": [
            "project"
          ],
          "type": "string",
          "description": "уровня: проект"
        },
        "currentStepId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор следующего шага"
        },
        "completedProjectId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор завершённого проекта"
        }
      },
      "required": [
        "level",
        "currentStepId",
        "completedProjectId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "level": {
          "enum": [
            "stream"
          ],
          "type": "string",
          "description": "уровня: поток"
        },
        "completed": {
          "type": "boolean",
          "description": "шаги потока закончились"
        }
      },
      "required": [
        "level",
        "completed"
      ]
    },
    {
      "type": "object",
      "properties": {
        "level": {
          "enum": [
            "already_completed"
          ],
          "type": "string",
          "description": "уровня: шаг уже завершён"
        },
        "currentStepId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор текущего шага студента"
        }
      },
      "required": [
        "level",
        "currentStepId"
      ]
    }
  ],
  "description": "Результат завершения шага",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Публикует

- [Студент прошёл программу модуля](../../events.md#open-school/stream/student/programFinished)
- [Занятие закончено](../../events.md#open-school/stream/student/sessionClosed)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Сначала начни занятие — шаг отмечается только внутри занятия.](../../errors.md#open-school/stream/student/STUDENT_SESSION_REQUIRED)
- [Шаг уже выдан этому студенту.](../../errors.md#open-school/stream/student/STUDENT_STEP_ALREADY_ISSUED)
- [Отметить можно только текущий шаг.](../../errors.md#open-school/stream/student/STUDENT_STEP_NOT_CURRENT)
- [Шаг не найден в структуре потока](../../errors.md#open-school/stream/student/STUDENT_STEP_NOT_IN_STREAM)
- [Нельзя завершить шаг: он не был выдан студенту.](../../errors.md#open-school/stream/student/STUDENT_STEP_NOT_ISSUED)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [✅ Выполнено](../../openSchoolUi/learning/studyStep.md#openSchoolUi/learning/studyStep/complete)
