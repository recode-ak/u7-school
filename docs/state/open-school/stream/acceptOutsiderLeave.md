<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/acceptOutsiderLeave"></a>
# Принять выход из группы студентов

Вид: UC (`useCase`) · id: `open-school/stream/acceptOutsiderLeave` · поставщик: `dmg-core`

Принимает выход из группы студентов школы: запись о входе без основания снимается, событий нет.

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

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Вызывает UC

- [Участник без основания вышел из группы студентов](../../index.md#openSchoolBot/signal-studentOutsiderLeft)
