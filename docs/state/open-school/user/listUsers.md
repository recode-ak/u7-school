<!-- dmg-core docs gen — не править -->

# Список пользователей

Вид: UC (`useCase`) · id: `open-school/user/listUsers`

Пользователи с фильтрами по роли, имени и telegramId, сортировкой и лимитом; по умолчанию — 20 последних созданных.

Код: `platform/domain/src/user/user/uc/list-users.uc.ts`, `backend/user/src/user/uc/list-users.uc.ts`

## Связи

- → Работает с агрегатом: [Пользователь](user.md)

## Свойства

- `type`: query
- `callers`: guest, user, system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `limit` | integer | нет | Сколько пользователей вернуть |  |
| `role` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN" | нет | Роль пользователя |  |
| `name` | string | нет | Подстрока имени | чувствительное |
| `telegramId` | integer | нет | telegramId пользователя | чувствительное |
| `sort` | "createdAt:asc" \| "createdAt:desc" \| "name:asc" \| "name:desc" | нет | Поле и направление сортировки |  |

### `output`

Массив:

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
