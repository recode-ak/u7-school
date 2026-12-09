<!-- dmg-core docs gen — не править -->

# ↩️ Ответить

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileReply`

Форма ответа на сообщение через бота: адресат в шапке, текст набирают сразу, ответ связан с сообщением. Остановил бота — отправка отключена, показаны причина и другой путь связи. Текст оригинала и ответа в данных экрана не хранится.

Код: `platform/ui/src/profile/write-message/profile-reply.screen.ts`, `frontend/profile/logic/src/write-message/profile-reply.scode.ts`, `frontend/profile/chat/src/write-message/profile-reply.view.ts`

## Связи

- → Перехватывает ошибку: [Человек закрыл личные сообщения от бота](../../open-school/messages/errors.md#message/MESSAGE_RECIPIENT_UNREACHABLE)
- → Читает UC: [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Написать через бота](writeMessage.md)
- ← Ведёт на экран: [Тебе написали](profileMessageReceived.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="send"></a>↩️ Отправить ответ `openSchoolUi/profile/profileReply/send` | Отправляет ответ адресату — `sendMessage` с сообщением, на которое отвечают. | hint: Просто отправь текст ответа сообщением; input: { text: string } | → Вызывает UC: [Написать личное сообщение](../../open-school/messages/sendMessage.md) |

## Свойства

- `hint`: Напиши ответ — бот передаст его человеку
- `primary`: send
- `examples`: open, blocked

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `toUserId` | string (uuid) | да | Идентификатор адресата ответа |
| `replyTo` | string (uuid) | да | Идентификатор сообщения, на которое отвечают |

### `exits`

```json
[{"name":"sent","label":"✅ Сообщение отправлено","description":"Если человек ответит, ответ придёт сюда — от бота."}]
```
