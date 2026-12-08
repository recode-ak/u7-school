<!-- dmg-core docs gen — не править -->

# Наличие потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamPresence`

Существует ли поток с указанным id, — для других модулей.

Код: `platform/domain/src/stream/stream/uc/get-stream-presence.uc.ts`, `backend/stream/src/stream/uc/get-stream-presence.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Вызывает UC: [Пригласить желающих при открытии набора](../wish/index.md#inviteWishers)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `exists` | boolean | да | Поток существует |
