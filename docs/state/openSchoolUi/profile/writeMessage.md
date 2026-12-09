<!-- dmg-core docs gen — не править -->

# Написать через бота

Вид: Сторис (`story`) · id: `openSchoolUi/profile/writeMessage`

Человек пишет другому человеку через бота и отвечает на полученное сообщение; если адресат остановил бота, отправка отключена и показан другой путь связи.

Код: `platform/ui/src/profile/write-message/write-message.story.ts`

## Вход

- Старт: [✉️ Написать](profileMessage.md)
- Уведомление [Тебе написали](profileMessageReceived.md), событие [Личное сообщение отправлено](../../open-school/messages/events.md#message/sent) → [↩️ Ответить](profileReply.md)
- Действие [✉️ Написать](profile.md#message) на экране [👤 Профиль](profile.md) → [✉️ Написать](profileMessage.md)

## Связи

- → Включает: [✉️ Написать](profileMessage.md), [↩️ Ответить](profileReply.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Профиль](viewProfile.md)

## Свойства

- `hint`: Напиши человеку, не выходя из бота
- `callers`: user
- `goal`: чтобы написать человеку через бота

### `outcomes`

```json
[{"name":"sent","label":"Сообщение отправлено","description":"Сообщение ушло адресату, ответ придёт от бота; человек возвращается назад.","exits":[{"screen":"openSchoolUi/profile/profileMessage","exit":"sent"},{"screen":"openSchoolUi/profile/profileReply","exit":"sent"}],"after":"back"}]
```
