<!-- dmg-core docs gen — не править -->

# Написать личное сообщение

Вид: UC (`useCase`) · id: `open-school/messages/sendMessage` · открыт человеку

Записывает сообщение вызывающего адресату (или ответ на сообщение адресата) и сообщает об отправке событием.

Код: `platform/domain/src/messages/message/uc/send-message.uc.ts`, `backend/messages/src/message/uc/send-message.uc.ts`

## Связи

- → Вызывает UC: [Получить пользователя](../user/getUser.md)
- → Проверяет правило: [Адресат — не сам отправитель](message.md#recipientIsNotSelf), [Адресат не заблокировал бота](message.md#recipientReachable), [Ответ — на сообщение от адресата отправителю](message.md#replyMatches)
- → Публикует: [Личное сообщение отправлено](events.md#message/sent)
- → Отказывает ошибкой: [Нельзя написать самому себе](errors.md#message/MESSAGE_RECIPIENT_IS_SELF), [Человек закрыл личные сообщения от бота](errors.md#message/MESSAGE_RECIPIENT_UNREACHABLE), [Ответить можно только на сообщение, которое тебе написал этот человек](errors.md#message/MESSAGE_REPLY_TARGET_INVALID), [Пользователь не найден](../user/errors.md#user/USER_NOT_FOUND)
- → Работает с агрегатом: [Личное сообщение](message.md)
- ← Вызывает UC: [✉️ Отправить](../../openSchoolUi/profile/profileMessage.md#send), [↩️ Отправить ответ](../../openSchoolUi/profile/profileReply.md#send)

## Свойства

- `type`: command
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `toUserId` | string (uuid) | да | Идентификатор адресата |  |
| `text` | string | да | Текст личного сообщения (до 1000 символов) | чувствительное |
| `replyTo` | string (uuid) | нет | Идентификатор сообщения адресата, на которое это ответ |  |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `messageId` | string (uuid) | да | Идентификатор отправленного сообщения |
