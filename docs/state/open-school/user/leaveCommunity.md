<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/leaveCommunity"></a>
# Выйти из сообщества

Вид: UC (`useCase`) · id: `open-school/user/leaveCommunity` · поставщик: `dmg-core`

Снимает роль сообщества (выход из канала); нет роли — состояние не меняется.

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

- [Участник вышел из сообщества](../../index.md#openSchoolBot/signal-left)
