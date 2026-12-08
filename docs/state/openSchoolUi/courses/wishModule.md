<!-- dmg-core docs gen — не править -->

# Желание пройти модуль

Вид: Сторис (`story`) · id: `openSchoolUi/courses/wishModule`

Человек выражает желание пройти модуль или отменяет его.

Код: `platform/ui/src/courses/wish-module/wish-module.story.ts`

## Вход

- Старт: [Желание пройти модуль](moduleWish.md)
- Действие [🗑️ Отменить желание](streamInvite.md#cancelWish) на экране [Приглашение на поток](streamInvite.md) → [Желание пройти модуль](moduleWish.md)

## Связи

- → Включает: [Желание пройти модуль](moduleWish.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Приглашение на поток](answerInvite.md)

## Свойства

- `hint`: Записаться на модуль и дождаться набора
- `callers`: user
- `goal`: чтобы пройти модуль, когда откроется набор

### `outcomes`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Человек открывает главное меню.","exits":[{"screen":"openSchoolUi/courses/moduleWish","exit":"mainMenu"}],"after":"home"}]
```
