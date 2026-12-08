<!-- dmg-core docs gen — не править -->

# Получатели групповых уведомлений потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamGroupRecipients`

Организаторы школы и ментор потока — для групповых уведомлений о студентах; потока нет — только организаторы.

Код: `platform/domain/src/stream/stream/uc/list-stream-group-recipients.uc.ts`, `backend/stream/src/stream/uc/list-stream-group-recipients.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Получатели из UC: [Студент покинул группу](../../openSchoolUi/streams/studentGroupLeft.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Организатор школы или ментор потока |
