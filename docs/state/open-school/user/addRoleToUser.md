<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/addRoleToUser"></a>
# Добавить роль пользователю

Вид: UC (`useCase`) · id: `open-school/user/addRoleToUser` · поставщик: `dmg-core`

Добавляет роль пользователю; роль уже есть — состояние не меняется.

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
  "name": "canManageRoles",
  "label": "Администратор управляет ролями",
  "denyMessage": "Недостаточно прав для выполнения действия"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор сущности |
| `role` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN" | да | Роль пользователя |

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
