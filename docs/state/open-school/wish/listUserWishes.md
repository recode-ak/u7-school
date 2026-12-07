<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish/listUserWishes"></a>
# Мои желания

Вид: UC (`useCase`) · id: `open-school/wish/listUserWishes` · поставщик: `dmg-core` · открыт человеку

Все желания вызывающего пользователя: любые статусы, курсы и модули.

## Свойства

- `exposed`: false
- `type`: query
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

_Полей нет._

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "uuid": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор сущности"
      },
      "createdAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время создания"
      },
      "updatedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время изменения"
      },
      "version": {
        "type": "integer",
        "minimum": 0,
        "default": 0,
        "description": "Версия сущности (оптимистичная блокировка)"
      },
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор пользователя"
      },
      "target": {
        "oneOf": [
          {
            "type": "object",
            "properties": {
              "kind": {
                "const": "course",
                "description": "Цель — курс"
              },
              "courseId": {
                "type": "string",
                "format": "uuid",
                "description": "Идентификатор курса"
              }
            },
            "required": [
              "kind",
              "courseId"
            ]
          },
          {
            "type": "object",
            "properties": {
              "kind": {
                "const": "module",
                "description": "Цель — модуль"
              },
              "moduleId": {
                "type": "string",
                "format": "uuid",
                "description": "Идентификатор модуля"
              }
            },
            "required": [
              "kind",
              "moduleId"
            ]
          }
        ],
        "description": "Цель желания"
      },
      "status": {
        "enum": [
          "expressed",
          "pending",
          "confirmed",
          "cancelled",
          "abandoned",
          "fulfilled"
        ],
        "type": "string",
        "description": "Статус желания"
      },
      "invitedStreamIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор потока, на который приглашено желание"
        },
        "description": "Потоки, на которые желающий уже приглашён"
      },
      "chosenAfterStreamId": {
        "type": "string",
        "format": "uuid",
        "description": "Желание создано выбором «что дальше» выпускника этого потока; нет — выражено самим"
      }
    },
    "required": [
      "uuid",
      "createdAt",
      "updatedAt",
      "userId",
      "target",
      "status"
    ]
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Желание](wish.md)

### Входящие

#### Читает UC

- [Карточка курса](../../openSchoolUi/courses/courseCard.md)
- [Желание пройти курс](../../openSchoolUi/courses/courseWish.md)
- [Желание пройти модуль](../../openSchoolUi/courses/moduleWish.md)
- [Приглашение на поток](../../openSchoolUi/courses/streamInvite.md)
