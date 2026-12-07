<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/excludeOutsider"></a>
# Исключить постороннего из группы

Вид: UC (`useCase`) · id: `open-school/stream/excludeOutsider` · поставщик: `dmg-core` · открыт человеку

Организатор школы исключает из группы студентов того, кто вошёл в неё без основания; появилось основание — исключение отклоняется.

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

- [Посторонний исключён из группы студентов](../../events.md#open-school/stream/group-participant/outsiderExcluded)

#### Отказывает ошибкой

- [У участника появилось основание — исключать нечего](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_HAS_BASIS)
- [Участник группы не найден](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_FOUND)
- [Участник уже не в списке](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_OUTSIDER)

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Вызывает UC

- [🚪 Исключить](../../openSchoolUi/streams/groupOutsiders.md#openSchoolUi/streams/groupOutsiders/exclude)
