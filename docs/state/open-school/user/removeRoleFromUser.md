<!-- dmg-core docs gen — не править -->

# Снять роль у пользователя

Вид: UC (`useCase`) · id: `open-school/user/removeRoleFromUser`

Снимает роль у пользователя; без ролей он остаётся гостем, отсутствующая роль состояние не меняет.

Код: `platform/domain/src/user/user/uc/remove-role-from-user.uc.ts`, `backend/user/src/user/uc/remove-role-from-user.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)

## Свойства

- `type`: command
- `callers`: user
- `policy`: `canManageRoles` — Администратор управляет ролями; отказ: «Недостаточно прав для выполнения действия»

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор сущности |
| `role` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN" | да | Роль пользователя |

### `output`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |  |
| `createdAt` | integer | да | Время создания |  |
| `updatedAt` | integer | да | Время изменения |  |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |  |
| `name` | string | да | Имя пользователя |  |
| `telegramId` | integer | да | telegramId пользователя | чувствительное |
| `roles` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN"[] | да | Роли пользователя в порядке выдачи |  |
| `nick` | string | нет | Ник в Telegram |  |
| `timeZone` | string | нет | Часовая зона (имя IANA) |  |
