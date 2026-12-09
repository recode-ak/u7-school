<!-- dmg-core docs gen — не править -->

# Написать через бота

Вид: Сторис (`story`) · id: `openSchoolUi/profile/writeMessage`

Человек пишет другому человеку через бота и отвечает на полученное сообщение; если адресат остановил бота, отправка отключена и показан другой путь связи.

Код: `platform/ui/src/profile/write-message/write-message.story.ts`

## Вход

- Старт: [✉️ Написать](profileMessage.md)
- Уведомление [Тебе написали](profileMessageReceived.md), событие [Личное сообщение отправлено](../../open-school/messages/events.md#message/sent) → [↩️ Ответить](profileReply.md)
- Действие [✉️ Написать](profile.md#message) на экране [👤 Профиль](profile.md) → [✉️ Написать](profileMessage.md)

## Переходы

- [✉️ Написать](profileMessage.md) → [✅ Сообщение отправлено](profileMessageSent.md) (✉️ Отправить)
- [✅ Сообщение отправлено](profileMessageSent.md) → [👤 Профиль](profile.md) (👤 Профиль)
- [↩️ Ответить](profileReply.md) → [✅ Сообщение отправлено](profileMessageSent.md) (↩️ Отправить ответ)

## Связи

- → Включает: [✉️ Написать](profileMessage.md), [✅ Сообщение отправлено](profileMessageSent.md), [↩️ Ответить](profileReply.md)
- → Ведёт в сторис: [Профиль](viewProfile.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Профиль](viewProfile.md)

## Свойства

- `hint`: Напиши человеку, не выходя из бота
- `callers`: user
- `goal`: чтобы написать человеку через бота
