<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listJoinApprovals"></a>
# Кого пустить в группу по одобренной заявке

Вид: UC (`useCase`) · id: `open-school/stream/listJoinApprovals` · поставщик: `dmg-core`

Цель реакции `approve`: человек одобренной заявки; заявка ждёт решения, отклонена или её нет — пусто.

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
| `participantId` | string (uuid) | да | Идентификатор участника группы |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "community": {
        "const": "students",
        "description": "Ключ сообщества группы студентов школы"
      },
      "person": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор пускаемого в группу"
      }
    },
    "required": [
      "community",
      "person"
    ]
  },
  "description": "Кого пустить: человек одобренной заявки; иначе пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Одобрить заявку в группу студентов](../../index.md#openSchoolBot/reaction-groupJoinApproval)
