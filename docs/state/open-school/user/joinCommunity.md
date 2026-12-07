<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/joinCommunity"></a>
# Войти в сообщество

Вид: UC (`useCase`) · id: `open-school/user/joinCommunity` · поставщик: `dmg-core`

Выдаёт роль сообщества (вход из канала сообщества); повтор состояние не меняет.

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
| `userId` | string (uuid) | да | Идентификатор сущности |
| `community` | "school" | да | Сообщество |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Отказывает ошибкой

- [Пользователь не найден](../../errors.md#open-school/user/user/USER_NOT_FOUND)

#### Работает с агрегатом

- [Пользователь](user.md)

### Входящие

#### Вызывает UC

- [Бота добавили в сообщество](../../index.md#openSchoolBot/signal-botAdded)
- [Участник вступил в сообщество](../../index.md#openSchoolBot/signal-joined)
