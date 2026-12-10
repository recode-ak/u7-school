<!-- dmg-core docs gen — не править -->

# Менторство человека

Вид: Сторис (`story`) · id: `openSchoolUi/profile/viewMentoring`

Человек смотрит, какие потоки вёл другой человек: по карточке на поток — даты, студенты и разбивка, отзывы о менторе, переход к потоку и его студентам.

Код: `platform/ui/src/profile/view-mentoring/view-mentoring.story.ts`

## Вход

- Старт: [🧭 Менторство](profileMentoring.md)
- Действие [🧭 Менторство](profile.md#mentoring) на экране [👤 Профиль](profile.md) → [🧭 Менторство](profileMentoring.md)
- Действие [🧭 Менторство](profileAuthoring.md#mentoring) на экране [✍️ Авторство](profileAuthoring.md) → [🧭 Менторство](profileMentoring.md)
- Действие [🧭 Менторство](../streams/studentCard.md#mentoring) на экране [🎓 Карточка студента](../streams/studentCard.md) → [🧭 Менторство](profileMentoring.md)

## Переходы

- [🧭 Менторство](profileMentoring.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧭 Менторство](profileMentoring.md) (След. ▶️, ◀️ Пред.), [📥 Отзывы](profileReviews.md) (📥 Отзывы), [Карточка потока](../streams/streamCard.md) (🔎 Поток), [🎓 Карточка студента](../streams/studentCard.md) (👥 Студенты, 🎓 Студенчество)

## Связи

- → Включает: [🧭 Менторство](profileMentoring.md)
- ← Ведёт в сторис: [Студенты потока](../streams/viewStreamStudents.md)
- ← Не включает сторис: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Какие потоки вёл человек
- `callers`: user
- `goal`: чтобы увидеть, как человек вёл потоки
