<!-- dmg-core docs gen — не править -->

# Сменить часовую зону

Вид: UC (`useCase`) · id: `open-school/user/setTimeZone` · открыт человеку

Человек задаёт свою часовую зону или сбрасывает её к зоне школы; та же зона состояние не меняет.

Код: `platform/domain/src/user/user/uc/set-time-zone.uc.ts`, `backend/user/src/user/uc/set-time-zone.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)
- ← Вызывает UC: [✏️ Своя зона](../../openSchoolUi/profile/profileSettings.md#customZone), [🏫 По зоне школы](../../openSchoolUi/profile/profileSettings.md#resetZone), [🕐 Часовой пояс](../../openSchoolUi/profile/profileSettings.md#setZone)

## Свойства

- `type`: command
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `timeZone` | string | нет | Часовая зона (имя IANA) |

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
