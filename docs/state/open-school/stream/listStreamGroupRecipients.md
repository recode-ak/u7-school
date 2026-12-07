<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listStreamGroupRecipients"></a>
# Получатели групповых уведомлений потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamGroupRecipients` · поставщик: `dmg-core`

Организаторы школы и ментор потока — для групповых уведомлений о студентах; потока нет — только организаторы.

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
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "Организатор школы или ментор потока"
      }
    },
    "required": [
      "userId"
    ]
  },
  "description": "Получатели группового уведомления без повторов; некому — пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [Студент покинул группу](../../openSchoolUi/streams/studentGroupLeft.md)
