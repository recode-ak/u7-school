<!-- dmg-core docs gen — не править -->

# Приглашение на поток

Вид: Сторис (`story`) · id: `openSchoolUi/courses/answerInvite`

Желающему открылся набор: он смотрит поток, записывается или отменяет желание.

Код: `platform/ui/src/courses/answer-invite/answer-invite.story.ts`

## Вход

- Старт: [Приглашение на поток](streamInvite.md)
- Уведомление [Открылся набор](wishInvited.md), событие [Желающий приглашён на поток](../../open-school/wish/events.md#wish/invited) → [Приглашение на поток](streamInvite.md)

## Переходы

- [Приглашение на поток](streamInvite.md) → [Желание пройти курс](courseWish.md) (🗑️ Отменить желание), [Желание пройти модуль](moduleWish.md) (🗑️ Отменить желание), [📝 Запись на поток](../streams/streamEnroll.md) (📝 Записаться)

## Связи

- → Включает: [Приглашение на поток](streamInvite.md)
- → Ведёт в сторис: [Желание пройти курс](wishCourse.md), [Желание пройти модуль](wishModule.md), [Запись на поток](../streams/enrollInStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Откликнись на приглашение и запишись на поток
- `callers`: user
- `goal`: чтобы записаться на поток, на который открыт набор

### `outcomes`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Человек открывает главное меню.","exits":[{"screen":"openSchoolUi/courses/streamInvite","exit":"mainMenu"}],"after":"home"}]
```
