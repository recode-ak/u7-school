<!-- dmg-core docs gen — не править -->

# Выйти из сообщества

Вид: UC (`useCase`) · id: `open-school/user/leaveCommunity`

Снимает роль сообщества (выход из канала); нет роли — состояние не меняется.

Код: `platform/domain/src/user/user/uc/leave-community.uc.ts`, `backend/user/src/user/uc/leave-community.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)
- ← Вызывает UC: [Участник вышел из сообщества](../../index.md#openSchoolBot/signal-left)

## Свойства

- `type`: command
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор сущности |
| `community` | "school" | да | Сообщество |

### `output`

_Полей нет._
