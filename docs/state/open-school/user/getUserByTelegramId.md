<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/getUserByTelegramId"></a>
# Найти пользователя по Telegram ID

Вид: UC (`useCase`) · id: `open-school/user/getUserByTelegramId` · поставщик: `dmg-core`

Профиль пользователя по telegramId; нет пользователя — USER_NOT_FOUND.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: guest, user, system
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
| `telegramId` | integer | да | telegramId пользователя |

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

#### Отказывает ошибкой

- [Пользователь не найден](../../errors.md#open-school/user/user/USER_NOT_FOUND)

#### Работает с агрегатом

- [Пользователь](user.md)
