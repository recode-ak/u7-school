<!-- dmg-core docs gen — не править -->

# Профиль

Вид: Сторис (`story`) · id: `openSchoolUi/profile/viewProfile`

Человек смотрит свой или чужой профиль: имя, ник, достижения, потоки и число отзывов; из карточки открываются окна «Учёба», «Менторство», «Авторство» (по достижениям) и экран «Отзывы»; владелец меняет имя и открывает настройки, чужой — связывается.

Код: `platform/ui/src/profile/view-profile/view-profile.story.ts`

## Вход

- Старт: [👤 Профиль](profile.md)
- Действие [👤 Профиль](../home/homeMenu.md#profile) на экране [Главное меню](../home/homeMenu.md) → [👤 Профиль](profile.md)

## Переходы

- [👤 Профиль](profile.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧑‍🏫 Менторство](profileMentoring.md) (🧑‍🏫 Менторство), [📥 Отзывы](profileReviews.md) (📥 Отзывы мне, 📥 Отзывы), [⚙️ Настройки](profileSettings.md) (⚙️ Настройки), [🎓 Учёба](profileStudy.md) (🎓 Учёба)
- [📥 Отзывы](profileReviews.md) → [📥 Отзывы](profileReviews.md) (След. ▶️, ◀️ Пред.)

## Связи

- → Включает: [👤 Профиль](profile.md), [✍️ Авторство](profileAuthoring.md), [🧑‍🏫 Менторство](profileMentoring.md), [📥 Отзывы](profileReviews.md), [🎓 Учёба](profileStudy.md)
- → Ведёт в сторис: [Настройки профиля](editProfile.md)
- → Направляет исход: [👤 Профиль](profile.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Главное меню](../home/openMenu.md)

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `callers`: user
- `goal`: чтобы узнать, кто этот человек, и связаться

### `outcomes`

```json
[{"name":"renamed","label":"Имя сохранено","description":"Владелец сохранил имя; цель — его же карточка (адрес профиля без userId), с новым именем и без пометки.","exits":[{"screen":"openSchoolUi/profile/profile","exit":"renamed"}],"after":{"screen":"openSchoolUi/profile/profile","params":{}}}]
```
