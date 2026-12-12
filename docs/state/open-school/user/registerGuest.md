<!-- dmg-core docs gen — не править -->

# Зарегистрировать гостя

Вид: UC (`useCase`) · id: `open-school/user/registerGuest`

Создаёт пользователя с ролью GUEST на свободный telegramId: имя из Telegram (непригодное или пустое — «Без имени») и необязательный ник; личный канал бота открыт.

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

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `telegramId` | integer | да | telegramId пользователя |
| `name` | string | нет | Имя из Telegram как есть; непригодное или пустое — имя по умолчанию |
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
| `nameSource` | "default" \| "given" | нет | Источник имени: default — имя по умолчанию, временное; given — задано самим человеком. Нет поля — имя из Telegram, пригодное |
| `directChannel` | "open" \| "blocked" | нет | Можно ли писать человеку в личку бота: open — да; blocked — нет: бот заблокирован или не открыт. Нет поля — неизвестно, считается open |
