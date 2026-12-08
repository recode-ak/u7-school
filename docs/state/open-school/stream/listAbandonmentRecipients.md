<!-- dmg-core docs gen — не править -->

# Кого известить об уходе студента

Вид: UC (`useCase`) · id: `open-school/stream/listAbandonmentRecipients`

Адресаты уведомления об уходе студента: ментор потока, если студент ушёл сам, и сам студент, если его снял ментор (за бездействие или по решению); в остальных случаях — пусто.

Код: `platform/domain/src/stream/stream/uc/list-abandonment-recipients.uc.ts`, `backend/stream/src/stream/uc/list-abandonment-recipients.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Получатели из UC: [Студент покинул учёбу](../../openSchoolUi/streams/studentLeft.md), [Ты снят с учёбы](../../openSchoolUi/streams/studentRemoved.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `who` | "self" \| "mentor" | да | инициатора ухода |
| `cause` | "voluntary" \| "inactivity" \| "by_mentor" | да | причины ухода |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `mentorId` | string (uuid) | нет | Ментор потока, которому сообщают об уходе |
| `userId` | string (uuid) | нет | Ушедший студент, которому сообщают о снятии |
