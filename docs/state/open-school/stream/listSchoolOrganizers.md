<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listSchoolOrganizers"></a>
# Организаторы школы

Вид: UC (`useCase`) · id: `open-school/stream/listSchoolOrganizers` · поставщик: `dmg-core`

Организаторы школы — получатели уведомлений о заявках в группу студентов и о посторонних в ней.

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

_Полей нет._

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
        "description": "Идентификатор организатора школы"
      }
    },
    "required": [
      "userId"
    ]
  },
  "description": "Организаторы школы без повторов; никого — пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Получатели из UC

- [Пора пересмотреть выпускников](../../openSchoolUi/streams/alumniReviewDue.md)
- [Заявка в группу студентов](../../openSchoolUi/streams/groupJoinRequest.md)
- [Участник без основания](../../openSchoolUi/streams/studentGroupOutsider.md)
- [Группу студентов нужно настроить](../../openSchoolUi/streams/studentGroupSetup.md)
