<!-- dmg-core docs gen — не править -->

# Войти в сообщество

Вид: UC (`useCase`) · id: `open-school/user/joinCommunity`

Выдаёт роль сообщества (вход из канала сообщества); повтор состояние не меняет.

Код: `platform/domain/src/user/user/uc/join-community.uc.ts`, `backend/user/src/user/uc/join-community.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)
- ← Вызывает UC: [Бота добавили в сообщество](../../index.md#openSchoolBot/signal-botAdded), [Участник вступил в сообщество](../../index.md#openSchoolBot/signal-joined)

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
