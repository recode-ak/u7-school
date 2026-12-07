<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/acceptGroupJoin"></a>
# Принять вступление в группу студентов

Вид: UC (`useCase`) · id: `open-school/stream/acceptGroupJoin` · поставщик: `dmg-core`

Принимает вступление в группу студентов школы: у кого нет основания состоять в ней, тот попадает в посторонние, и организаторы получают событие.

## Свойства

- `exposed`: false
- `type`: command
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
| `userId` | string (uuid) | да | Идентификатор пользователя |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Посторонний в группе студентов](../../events.md#open-school/stream/group-participant/outsiderJoined)

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Вызывает UC

- [Участник вступил в группу студентов](../../index.md#openSchoolBot/signal-studentJoined)
