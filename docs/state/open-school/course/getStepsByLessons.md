<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getStepsByLessons"></a>
# Шаги уроков

Вид: UC (`useCase`) · id: `open-school/course/getStepsByLessons` · поставщик: `dmg-core` · открыт человеку

Шаги уроков по порядку прохождения — для навигации по уроку; невидимые шаги пропускаются.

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

#### Работает с агрегатом

- [Шаг](step.md)

### Входящие

#### Читает UC

- [Карточка урока](../../openSchoolUi/courses/lessonCard.md)
- [Карточка проекта](../../openSchoolUi/courses/projectCard.md)
