<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/requestGroupJoin"></a>
# Заявка на вход в группу студентов

Вид: UC (`useCase`) · id: `open-school/stream/requestGroupJoin` · поставщик: `dmg-core`

Подаёт заявку на вход в группу студентов школы: с основанием заявка одобряется сама, без основания ждёт решения организатора.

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

- [Заявка на вход одобрена](../../events.md#open-school/stream/group-participant/joinApproved)
- [Заявка на вход в группу студентов](../../events.md#open-school/stream/group-participant/joinRequested)

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Вызывает UC

- [Заявка на вступление в группу студентов](../../index.md#openSchoolBot/signal-studentJoinRequested)
