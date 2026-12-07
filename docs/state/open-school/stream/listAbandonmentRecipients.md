<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listAbandonmentRecipients"></a>
# Кого известить об уходе студента

Вид: UC (`useCase`) · id: `open-school/stream/listAbandonmentRecipients` · поставщик: `dmg-core`

Адресаты уведомления об уходе студента: ментор потока, если студент ушёл сам, и сам студент, если его снял ментор (за бездействие или по решению); в остальных случаях — пусто.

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
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `who` | "self" \| "mentor" | да | инициатора ухода |
| `cause` | "voluntary" \| "inactivity" \| "by_mentor" | да | причины ухода |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "mentorId": {
        "type": "string",
        "format": "uuid",
        "description": "Ментор потока, которому сообщают об уходе"
      },
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "Ушедший студент, которому сообщают о снятии"
      }
    },
    "required": []
  },
  "description": "Адресаты уведомления об уходе; сообщать некому — пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [Студент покинул учёбу](../../openSchoolUi/streams/studentLeft.md)
- [Ты снят с учёбы](../../openSchoolUi/streams/studentRemoved.md)
