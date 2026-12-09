<!-- dmg-core docs gen — не править -->

# Сверить ник

Вид: UC (`useCase`) · id: `open-school/user/syncNick`

Записывает ник человека из Telegram: края обрезаются, пустой или отсутствующий снимает ник; тот же ник состояние не меняет.

Код: `platform/domain/src/user/user/uc/sync-nick.uc.ts`, `backend/user/src/user/uc/sync-nick.uc.ts`

## Связи

- → Отказывает ошибкой: [Пользователь не найден](errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Пользователь](user.md)

## Свойства

- `type`: command
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `nick` | string | нет | Ник в Telegram; пустой или отсутствующий — ника нет |

### `output`

_Полей нет._
