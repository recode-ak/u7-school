<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/getTelegramAddresses"></a>
# Адреса Telegram пользователей

Вид: UC (`useCase`) · id: `open-school/user/getTelegramAddresses` · поставщик: `dmg-core`

У каких из переданных пользователей известен telegramId, и каков он, — для других модулей.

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
| `userIds` | string (uuid)[] | да | Пользователи, чьи адреса нужны |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `addresses` | object[] | да | Адреса пользователей, у которых есть telegramId |
| `addresses[].userId` | string (uuid) | да | Идентификатор пользователя |
| `addresses[].telegramId` | integer | да | telegramId пользователя |

## Связи

### Исходящие

#### Работает с агрегатом

- [Пользователь](user.md)

### Входящие

#### Вызывает UC

- [Пригласить желающих при открытии набора](../wish/index.md#open-school/wish/inviteWishers)
