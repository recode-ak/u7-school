<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/declineJoinRequest"></a>
# Отклонить заявку на вход в группу

Вид: UC (`useCase`) · id: `open-school/stream/declineJoinRequest` · поставщик: `dmg-core` · открыт человеку

Организатор школы отклоняет ждущую заявку: в группу человек не попадает, повторить заявку он может.

## Свойства

- `exposed`: false
- `type`: command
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

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `participantId` | string (uuid) | да | Идентификатор участника группы |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Заявка на вход отклонена](../../events.md#open-school/stream/group-participant/joinDeclined)

#### Отказывает ошибкой

- [Участник группы не найден](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_FOUND)
- [Заявка уже решена](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_REQUEST_NOT_PENDING)

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Вызывает UC

- [❌ Отклонить](../../openSchoolUi/streams/groupRequest.md#openSchoolUi/streams/groupRequest/decline)
