<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getModulePrerequisite"></a>
# Условие допуска к модулю

Вид: UC (`useCase`) · id: `open-school/course/getModulePrerequisite` · поставщик: `dmg-core`

Допуск к записи на модуль: нужен ли пройденный предыдущий модуль курса и можно ли его определить — для других модулей.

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
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `passedModuleIds` | string (uuid)[] | да | Модули, которые студент уже прошёл |

### `output`

```json
{
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "admitted": {
          "const": true,
          "description": "Допуск есть: условия нет или предыдущий модуль пройден"
        }
      },
      "required": [
        "admitted"
      ]
    },
    {
      "oneOf": [
        {
          "type": "object",
          "properties": {
            "admitted": {
              "const": false,
              "description": "Допуска к модулю нет"
            },
            "reason": {
              "const": "previous-not-passed",
              "description": "Не пройден предыдущий модуль программы"
            },
            "title": {
              "type": "string",
              "description": "Название предыдущего модуля — для текста отказа"
            }
          },
          "required": [
            "admitted",
            "reason",
            "title"
          ]
        },
        {
          "type": "object",
          "properties": {
            "admitted": {
              "const": false,
              "description": "Допуска к модулю нет"
            },
            "reason": {
              "const": "closed",
              "description": "Предыдущий модуль курса определить нельзя"
            }
          },
          "required": [
            "admitted",
            "reason"
          ]
        }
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

- [Записаться на поток](../stream/enrollStudent.md)
