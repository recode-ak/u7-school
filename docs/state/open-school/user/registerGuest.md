<!-- dmg-core docs gen — не править -->

# Зарегистрировать гостя

Вид: UC (`useCase`) · id: `open-school/user/registerGuest`

Создаёт пользователя с ролью GUEST на свободный telegramId: имя и необязательный ник.

Код: `platform/domain/src/user/user/uc/register-guest.uc.ts`, `backend/user/src/user/uc/register-guest.uc.ts`

## Связи

- → Проверяет правило: [Telegram ID свободен](user.md#telegramIdFree)
- → Отказывает ошибкой: [Этот Telegram ID уже занят](errors.md#user/USER_TELEGRAM_ID_TAKEN)
- → Работает с агрегатом: [Пользователь](user.md)

## Свойства

- `type`: command
- `callers`: user
- `policy`: `canRegisterGuest` — Администратор регистрирует гостей; отказ: «Только администратор может регистрировать гостей»

### `input`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `telegramId` | integer | да | telegramId пользователя | чувствительное |
| `name` | string | да | Имя пользователя |  |
| `nick` | string | нет | Ник в Telegram | чувствительное |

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
