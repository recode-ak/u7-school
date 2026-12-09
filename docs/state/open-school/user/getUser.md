<!-- dmg-core docs gen — не править -->

# Получить пользователя

Вид: UC (`useCase`) · id: `open-school/user/getUser` · открыт человеку

Профиль пользователя по UUID; нет пользователя — USER_NOT_FOUND.

Код: `platform/domain/src/user/user/uc/get-user.uc.ts`, `backend/user/src/user/uc/get-user.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)
- ← Вызывает UC: [Написать личное сообщение](../messages/sendMessage.md)
- ← Читает UC: [👤 Профиль](../../openSchoolUi/profile/profile.md), [✉️ Написать](../../openSchoolUi/profile/profileMessage.md), [✅ Сообщение отправлено](../../openSchoolUi/profile/profileMessageSent.md), [↩️ Ответить](../../openSchoolUi/profile/profileReply.md), [⚙️ Настройки](../../openSchoolUi/profile/profileSettings.md)

## Свойства

- `type`: query
- `callers`: guest, user, system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |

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
| `directChannel` | "open" \| "blocked" | нет | Можно ли писать человеку в личку бота: open — да; blocked — бот заблокирован. Нет поля — неизвестно, считается open |
