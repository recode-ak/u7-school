<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/registerGuest"></a>
# Зарегистрировать гостя

Вид: UC (`useCase`) · id: `open-school/user/registerGuest` · поставщик: `dmg-core`

Создаёт пользователя с ролью GUEST на свободный telegramId: имя и необязательный ник.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "canRegisterGuest",
  "label": "Администратор регистрирует гостей",
  "denyMessage": "Только администратор может регистрировать гостей"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `telegramId` | integer | да | telegramId пользователя |
| `name` | string | да | Имя пользователя |
| `nick` | string | нет | Ник в Telegram |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `name` | string | да | Имя пользователя |
| `telegramId` | integer | да | telegramId пользователя |
| `roles` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN"[] | да | Роли пользователя в порядке выдачи |
| `nick` | string | нет | Ник в Telegram |
| `timeZone` | string | нет | Часовая зона (имя IANA) |

## Связи

### Исходящие

#### Проверяет правило

- [Telegram ID свободен](user.md#open-school/user/user/telegramIdFree)

#### Отказывает ошибкой

- [Этот Telegram ID уже занят](../../errors.md#open-school/user/user/USER_TELEGRAM_ID_TAKEN)

#### Работает с агрегатом

- [Пользователь](user.md)
