<!-- dmg-core docs gen — не править -->

# Найти пользователя по Telegram ID

Вид: UC (`useCase`) · id: `open-school/user/getUserByTelegramId`

Профиль пользователя по telegramId; нет пользователя — USER_NOT_FOUND.

Код: `platform/domain/src/user/user/uc/get-user-by-telegram-id.uc.ts`, `backend/user/src/user/uc/get-user-by-telegram-id.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)

## Свойства

- `type`: query
- `callers`: guest, user, system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `telegramId` | integer | да | telegramId пользователя | чувствительное |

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
