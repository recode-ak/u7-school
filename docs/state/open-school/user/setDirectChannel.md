<!-- dmg-core docs gen — не править -->

# Отметить личный канал

Вид: UC (`useCase`) · id: `open-school/user/setDirectChannel`

Записывает, можно ли писать человеку в личку бота: open — написал боту, blocked — заблокировал бота или не открыл его (разовая миграция переезда, D-DEBT-39); тот же признак состояние не меняет.

Код: `platform/domain/src/user/user/uc/set-direct-channel.uc.ts`, `backend/user/src/user/uc/set-direct-channel.uc.ts`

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
| `directChannel` | "open" \| "blocked" | да | Можно ли писать человеку в личку бота: open — да; blocked — нет: бот заблокирован или не открыт. Нет поля — неизвестно, считается open |

### `output`

_Полей нет._
