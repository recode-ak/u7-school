<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listGroupOutsiders"></a>
# Участники без основания

Вид: UC (`useCase`) · id: `open-school/stream/listGroupOutsiders` · поставщик: `dmg-core` · открыт человеку

Список посторонних в группе студентов школы: вошедшие без основания, первым — вошедший раньше.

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
  "name": "canDecide",
  "label": "Организатор школы или администратор",
  "denyMessage": "Решать по группе студентов может организатор школы",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isSchoolOrganizer",
      "label": "Организатор школы",
      "denyMessage": "Решать по группе студентов может организатор школы"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Решать по группе студентов может организатор школы"
    }
  ]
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
      "key": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор участника группы"
      },
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор пользователя"
      },
      "since": {
        "type": "integer",
        "minimum": 0,
        "description": "Время входа в группу"
      }
    },
    "required": [
      "key",
      "userId",
      "since"
    ]
  },
  "description": "Посторонние в группе: участник, человек и время входа",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Участники без основания](../../openSchoolUi/streams/groupOutsiders.md)
