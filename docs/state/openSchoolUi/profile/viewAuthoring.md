<!-- dmg-core docs gen — не править -->

# Авторство человека

Вид: Сторис (`story`) · id: `openSchoolUi/profile/viewAuthoring`

Человек смотрит, что написал другой человек: курсы и модули, по которым проходили потоки.

Код: `platform/ui/src/profile/view-authoring/view-authoring.story.ts`

## Вход

- Старт: [✍️ Авторство](profileAuthoring.md)
- Действие [✍️ Авторство](profile.md#authoring) на экране [👤 Профиль](profile.md) → [✍️ Авторство](profileAuthoring.md)
- Действие [✍️ Авторство](profileMentoring.md#authoring) на экране [🧭 Менторство](profileMentoring.md) → [✍️ Авторство](profileAuthoring.md)
- Действие [✍️ Авторство](../streams/studentCard.md#authoring) на экране [🎓 Карточка студента](../streams/studentCard.md) → [✍️ Авторство](profileAuthoring.md)

## Переходы

- [✍️ Авторство](profileAuthoring.md) → [✍️ Авторство](profileAuthoring.md) (След. ▶️, ◀️ Пред.), [🧭 Менторство](profileMentoring.md) (🧭 Менторство), [🎓 Карточка студента](../streams/studentCard.md) (🎓 Студенчество)

## Связи

- → Включает: [✍️ Авторство](profileAuthoring.md)
- ← Ведёт в сторис: [Студенты потока](../streams/viewStreamStudents.md)
- ← Не включает сторис: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Что написал человек
- `callers`: user
- `goal`: чтобы увидеть, какие курсы и модули написал человек
