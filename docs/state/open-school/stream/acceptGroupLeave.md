<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/acceptGroupLeave"></a>
# Принять уход из группы студентов

Вид: UC (`useCase`) · id: `open-school/stream/acceptGroupLeave` · поставщик: `dmg-core`

Принимает уход из группы студентов школы: у живой записи студента публикует событие leftGroup, выбывшему и не студенту — ничего.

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

- [Студент ушёл из группы студентов](../../events.md#open-school/stream/student/leftGroup)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [Участник вышел из группы студентов](../../index.md#openSchoolBot/signal-studentLeft)
