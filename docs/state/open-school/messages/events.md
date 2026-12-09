<!-- dmg-core docs gen — не править -->

# События — [Личные сообщения](index.md)

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="message/sent"></a>Личное сообщение отправлено `open-school/messages/message/sent` | Сообщение записано; подписчик уведомляет адресата, содержимое читает как участник. | name: messages.message.sent; payload: { messageId: string (uuid) — Идентификатор сообщения; fromUserId: string (uuid) — Идентификатор отправителя; toUserId: string (uuid) — Идентификатор адресата — получателя уведомления } | ← Публикует: [Написать личное сообщение](sendMessage.md)<br>← Уведомляется событием: [Тебе написали](../../openSchoolUi/profile/profileMessageReceived.md) |
