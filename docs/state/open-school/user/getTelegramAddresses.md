<!-- dmg-core docs gen — не править -->

# Адреса Telegram пользователей

Вид: UC (`useCase`) · id: `open-school/user/getTelegramAddresses`

У каких из переданных пользователей известен telegramId, и каков он, — для других модулей.

Код: `platform/domain/src/user/user/uc/get-telegram-addresses.uc.ts`, `backend/user/src/user/uc/get-telegram-addresses.uc.ts`

## Связи

- → Работает с агрегатом: [Пользователь](user.md)
- ← Вызывает UC: [Пригласить желающих при открытии набора](../wish/index.md#inviteWishers)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userIds` | string (uuid)[] | да | Пользователи, чьи адреса нужны |

### `output`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `addresses` | object[] (поля — в Def) | да | Адреса пользователей, у которых есть telegramId | внутри: чувствительное |
