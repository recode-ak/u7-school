<!-- dmg-core docs gen — не править -->

# Профиль

Вид: Сторис (`story`) · id: `openSchoolUi/profile/viewProfile`

Человек смотрит свой или чужой профиль: имя, ник, достижения, потоки; из карточки открываются окна «Учёба», «Менторство», «Авторство» (по достижениям); экран «Отзывы» открывается из окон (по потоку и роли); из «Менторства» — поток и его студенты (последние — управляющему потоком); владелец меняет имя и открывает настройки, чужой — связывается по нику или через группу сообщества.

Код: `platform/ui/src/profile/view-profile/view-profile.story.ts`

## Вход

- Старт: [👤 Профиль](profile.md)
- Действие [👤 Профиль](../home/homeMenu.md#profile) на экране [Главное меню](../home/homeMenu.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../mentoring/studentHistory.md#profile) на экране [📜 История шагов](../mentoring/studentHistory.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/enrollmentRequest.md#profile) на экране [📨 Заявка в поток](../streams/enrollmentRequest.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/groupRequest.md#profile) на экране [Заявка в группу студентов](../streams/groupRequest.md) → [👤 Профиль](profile.md)
- Действие [👤 Ментор](../streams/streamCard.md#profile) на экране [Карточка потока](../streams/streamCard.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/streamStudents.md#profile) на экране [👥 Студенты](../streams/streamStudents.md) → [👤 Профиль](profile.md)

## Переходы

- [👤 Профиль](profile.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧭 Менторство](profileMentoring.md) (🧭 Менторство), [⚙️ Настройки](profileSettings.md) (⚙️ Настройки), [🎓 Студенчество](profileStudy.md) (🎓 Студенчество)
- [✍️ Авторство](profileAuthoring.md) → [✍️ Авторство](profileAuthoring.md) (След. ▶️, ◀️ Пред.), [🧭 Менторство](profileMentoring.md) (🧭 Менторство), [🎓 Студенчество](profileStudy.md) (🎓 Студенчество)
- [🧭 Менторство](profileMentoring.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧭 Менторство](profileMentoring.md) (След. ▶️, ◀️ Пред.), [📥 Отзывы](profileReviews.md) (📥 Отзывы), [🎓 Студенчество](profileStudy.md) (🎓 Студенчество), [Карточка потока](../streams/streamCard.md) (🔎 Поток), [👥 Студенты](../streams/streamStudents.md) (👥 Студенты)
- [📥 Отзывы](profileReviews.md) → [📥 Отзывы](profileReviews.md) (След. ▶️, ◀️ Пред.)
- [🎓 Студенчество](profileStudy.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧭 Менторство](profileMentoring.md) (🧭 Менторство), [🎓 Студенчество](profileStudy.md) (След. ▶️, ◀️ Пред.)

## Связи

- → Включает: [👤 Профиль](profile.md), [✍️ Авторство](profileAuthoring.md), [🧭 Менторство](profileMentoring.md), [📥 Отзывы](profileReviews.md), [🎓 Студенчество](profileStudy.md)
- → Ведёт в сторис: [Настройки профиля](editProfile.md), [Поток](../streams/viewStream.md), [Студенты потока](../streams/viewStreamStudents.md)
- → Направляет исход: [👤 Профиль](profile.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Главное меню](../home/openMenu.md), [История шагов](../mentoring/viewStudentHistory.md), [Заявка в поток](../streams/decideEnrollmentRequest.md), [Заявка в группу студентов](../streams/decideGroupJoin.md), [Поток](../streams/viewStream.md), [Студенты потока](../streams/viewStreamStudents.md)

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `callers`: user
- `goal`: чтобы узнать, кто этот человек, и связаться

### `outcomes`

```json
[{"name":"renamed","label":"Имя сохранено","description":"Владелец сохранил имя; цель — его же карточка (адрес профиля без userId), с новым именем и без пометки.","exits":[{"screen":"openSchoolUi/profile/profile","exit":"renamed"}],"after":{"screen":"openSchoolUi/profile/profile","params":{}}}]
```
