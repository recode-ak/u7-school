<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getGroupJoinRequest"></a>
# Заявка на вход в группу

Вид: UC (`useCase`) · id: `open-school/stream/getGroupJoinRequest` · поставщик: `dmg-core` · открыт человеку

Текущая заявка участника группы: статус и подавший — для экрана решения организатора.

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

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `participantId` | string (uuid) | да | Идентификатор участника группы |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор подавшего заявку |
| `status` | "pending" \| "approved" \| "declined" | да | статуса заявки на вход в группу |
| `requestedAt` | integer | да | Время подачи заявки |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Участник группы не найден](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_FOUND)

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Заявка в группу студентов](../../openSchoolUi/streams/groupRequest.md)
