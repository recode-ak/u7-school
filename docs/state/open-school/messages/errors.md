<!-- dmg-core docs gen — не править -->

# Ошибки — [Личные сообщения](index.md)

Связь «Перехватывает ошибку» — у экрана или действия уведомления свой ответ на этот отказ; без неё человек видит текст ошибки. Граф не знает доступности действий: отказ без перехвата может до человека не дойти — действие скрыто или недоступно (код экрана).

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="message/MESSAGE_NOT_FOUND"></a>Сообщение не найдено `open-school/messages/message/MESSAGE_NOT_FOUND` | Сообщения с таким идентификатором нет. | kind: not_found; payload: { messageId: string (uuid) — Идентификатор сообщения } | ← Отказывает ошибкой: [Прочитать личное сообщение](getMessage.md) |
| <a id="message/MESSAGE_RECIPIENT_IS_SELF"></a>Нельзя написать самому себе `open-school/messages/message/MESSAGE_RECIPIENT_IS_SELF` | Отправитель и адресат совпадают. | kind: conflict; payload: { userId: string (uuid) — Идентификатор отправителя и адресата } | ← Отказывает ошибкой: [Адресат — не сам отправитель](message.md#recipientIsNotSelf), [Написать личное сообщение](sendMessage.md) |
| <a id="message/MESSAGE_RECIPIENT_UNREACHABLE"></a>Человек закрыл личные сообщения от бота `open-school/messages/message/MESSAGE_RECIPIENT_UNREACHABLE` | Адресат заблокировал бота: сообщение до него не дойдёт, поэтому не записывается. | kind: conflict; payload: { toUserId: string (uuid) — Идентификатор адресата } | ← Перехватывает ошибку: [✉️ Написать](../../openSchoolUi/profile/profileMessage.md), [↩️ Ответить](../../openSchoolUi/profile/profileReply.md)<br>← Отказывает ошибкой: [Адресат не заблокировал бота](message.md#recipientReachable), [Написать личное сообщение](sendMessage.md) |
| <a id="message/MESSAGE_REPLY_TARGET_INVALID"></a>Ответить можно только на сообщение, которое тебе написал этот человек `open-school/messages/message/MESSAGE_REPLY_TARGET_INVALID` | Цель ответа не найдена, адресована не отправителю или написана не адресатом; один код на все случаи — не выдаёт существование чужих сообщений. | kind: conflict; payload: { replyTo: string (uuid) — Идентификатор сообщения, на которое ответ } | ← Отказывает ошибкой: [Ответ — на сообщение от адресата отправителю](message.md#replyMatches), [Написать личное сообщение](sendMessage.md) |
