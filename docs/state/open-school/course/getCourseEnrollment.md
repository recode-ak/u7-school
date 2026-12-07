<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getCourseEnrollment"></a>
# Запись на курс

Вид: UC (`useCase`) · id: `open-school/course/getCourseEnrollment` · поставщик: `dmg-core`

Доступен ли курс для записи и с какого модуля она начинается — для других модулей.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: system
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
| `courseId` | string (uuid) | да | Идентификатор курса |

### `output`

```json
{
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "enrollable": {
          "const": true,
          "description": "Курс доступен для записи"
        },
        "startModuleId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор стартового модуля: первого в линейном порядке фаз курса"
        }
      },
      "required": [
        "enrollable",
        "startModuleId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "enrollable": {
          "const": false,
          "description": "Курс недоступен для записи: не найден, не опубликован, в архиве или без модулей"
        }
      },
      "required": [
        "enrollable"
      ]
    }
  ],
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Выразить желание пройти курс](../wish/createCourseWish.md)
