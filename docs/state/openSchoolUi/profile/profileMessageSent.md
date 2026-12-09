<!-- dmg-core docs gen — не править -->

# ✅ Сообщение отправлено

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileMessageSent`

Подтверждение после отправки сообщения или ответа: имя адресата (временное имя — с пометкой и ником) и напоминание, что ответ придёт от бота. Единственное действие — карточка адресата.

Код: `platform/ui/src/profile/write-message/profile-message-sent.screen.ts`, `frontend/profile/logic/src/write-message/profile-message-sent.scode.ts`, `frontend/profile/chat/src/write-message/profile-message-sent.view.ts`

## Связи

- → Читает UC: [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Написать через бота](writeMessage.md)
- ← Ведёт на экран: [✉️ Отправить](profileMessage.md#send), [↩️ Отправить ответ](profileReply.md#send)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="profile"></a>👤 Профиль `openSchoolUi/profile/profileMessageSent/profile` | Открывает карточку адресата. | hint: Кому ты написал | → Ведёт на экран: [👤 Профиль](profile.md) |

## Свойства

- `hint`: Кому ушло сообщение
- `examples`: full, temporary

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `toUserId` | string (uuid) | да | Идентификатор адресата, которому ушло сообщение |
