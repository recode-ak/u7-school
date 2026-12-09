<!-- dmg-core docs gen — не править -->

# Прочитать личное сообщение

Вид: UC (`useCase`) · id: `open-school/messages/getMessage` · открыт человеку

Отдаёт отправителю или адресату сообщение: участников, текст, ответ и момент отправки.

Код: `platform/domain/src/messages/message/uc/get-message.uc.ts`, `backend/messages/src/message/uc/get-message.uc.ts`

## Связи

- → Отказывает ошибкой: [Сообщение не найдено](errors.md#message/MESSAGE_NOT_FOUND)
- → Работает с агрегатом: [Личное сообщение](message.md)
- ← Читает UC: [Тебе написали](../../openSchoolUi/profile/profileMessageReceived.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: `isParticipant` — Участник переписки; отказ: «Читать сообщение могут только отправитель и адресат.»

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `messageId` | string (uuid) | да | Идентификатор сообщения |

### `output`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `messageId` | string (uuid) | да | Идентификатор сообщения |  |
| `fromUserId` | string (uuid) | да | Идентификатор отправителя |  |
| `toUserId` | string (uuid) | да | Идентификатор адресата |  |
| `text` | string | да | Текст личного сообщения (до 1000 символов) | чувствительное |
| `replyTo` | string (uuid) | нет | Идентификатор сообщения, на которое это ответ |  |
| `createdAt` | integer | да | Время создания |  |
