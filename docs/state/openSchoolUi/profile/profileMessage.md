<!-- dmg-core docs gen — не править -->

# ✉️ Написать

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileMessage`

Форма сообщения человеку через бота: адресат в шапке, текст набирают сразу. Если адресат остановил бота — отправка отключена, показаны причина и другой путь связи (ник или группа сообщества). Если он закрыл бота уже после открытия формы, отказ перехвачен и форма перечитывается. Сам текст в данных экрана не хранится.

Код: `platform/ui/src/profile/write-message/profile-message.screen.ts`, `frontend/profile/logic/src/write-message/profile-message.scode.ts`, `frontend/profile/chat/src/write-message/profile-message.view.ts`

## Связи

- → Перехватывает ошибку: [Человек закрыл личные сообщения от бота](../../open-school/messages/errors.md#message/MESSAGE_RECIPIENT_UNREACHABLE)
- → Читает UC: [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Написать через бота](writeMessage.md)
- ← Ведёт на экран: [✉️ Написать](profile.md#message)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="send"></a>✉️ Отправить `openSchoolUi/profile/profileMessage/send` | Отправляет сообщение адресату — `sendMessage`; ответ придёт от бота. | hint: Просто отправь текст сообщением; input: { text: string } | → Вызывает UC: [Написать личное сообщение](../../open-school/messages/sendMessage.md) |

## Свойства

- `hint`: Напиши сообщение — бот передаст его человеку
- `primary`: send
- `examples`: open, blocked, blockedNoNick

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `toUserId` | string (uuid) | да | Идентификатор адресата сообщения |

### `exits`

```json
[{"name":"sent","label":"✅ Сообщение отправлено","description":"Если человек ответит, ответ придёт сюда — от бота."}]
```
