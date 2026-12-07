<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamLessonSteps"></a>
# Шаги уроков потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamLessonSteps` · поставщик: `dmg-core` · открыт человеку

Шаги уроков из программы потока по порядку прохождения, для его студента, ментора или администратора — независимо от статуса шагов в курсе; урока вне программы в ответе нет.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canReadContent",
  "label": "Студент потока, ментор потока или администратор",
  "denyMessage": "Нет доступа к материалам потока",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamStudent",
      "label": "Студент потока",
      "denyMessage": "Нет доступа к материалам потока"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для управления потоком"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для управления потоком"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `lessonIds` | string (uuid)[] | да | Уроки |

### `output`

```json
{
  "type": "object",
  "propertyNames": {
    "type": "string",
    "format": "uuid",
    "description": "Идентификатор урока"
  },
  "additionalProperties": {
    "type": "array",
    "items": {
      "type": "object",
      "properties": {
        "uuid": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор шага"
        },
        "description": {
          "type": "string",
          "minLength": 1,
          "description": "Описание шага"
        },
        "status": {
          "enum": [
            "draft",
            "published",
            "archived"
          ],
          "type": "string",
          "description": "Статус шага: черновик, опубликован, в архиве"
        }
      },
      "required": [
        "uuid",
        "description",
        "status"
      ]
    },
    "description": "Шаги урока"
  },
  "description": "Шаги, сгруппированные по уроку",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Вызывает UC

- [Шаги снимка потока](../course/getSnapshotSteps.md)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [Урок программы](../../openSchoolUi/learning/programLesson.md)
