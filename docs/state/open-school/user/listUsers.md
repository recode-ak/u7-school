<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/listUsers"></a>
# Список пользователей

Вид: UC (`useCase`) · id: `open-school/user/listUsers` · поставщик: `dmg-core`

Пользователи с фильтрами по роли, имени и telegramId, сортировкой и лимитом; по умолчанию — 20 последних созданных.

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
| `limit` | integer | нет | Сколько пользователей вернуть |
| `role` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN" | нет | Роль пользователя |
| `name` | string | нет | Подстрока имени |
| `telegramId` | integer | нет | telegramId пользователя |
| `sort` | "createdAt:asc" \| "createdAt:desc" \| "name:asc" \| "name:desc" | нет | Поле и направление сортировки |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "uuid": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор сущности"
      },
      "createdAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время создания"
      },
      "updatedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время изменения"
      },
      "version": {
        "type": "integer",
        "minimum": 0,
        "default": 0,
        "description": "Версия сущности (оптимистичная блокировка)"
      },
      "name": {
        "type": "string",
        "description": "Имя пользователя"
      },
      "telegramId": {
        "type": "integer",
        "description": "telegramId пользователя",
        "minimum": 1,
        "sensitive": true
      },
      "roles": {
        "type": "array",
        "items": {
          "enum": [
            "GUEST",
            "SUBSCRIBER",
            "MENTOR",
            "AUTHOR",
            "ADMIN"
          ],
          "type": "string",
          "description": "Роль пользователя"
        },
        "description": "Роли пользователя в порядке выдачи",
        "minItems": 1
      },
      "nick": {
        "type": "string",
        "description": "Ник в Telegram"
      },
      "timeZone": {
        "type": "string",
        "description": "Часовая зона (имя IANA)",
        "pattern": "^[A-Za-z]"
      }
    },
    "required": [
      "uuid",
      "createdAt",
      "updatedAt",
      "name",
      "telegramId",
      "roles"
    ]
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Пользователь](user.md)
