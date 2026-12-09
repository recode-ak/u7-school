<!-- dmg-core docs gen — не править -->

# Профиль

Вид: Сторис (`story`) · id: `openSchoolUi/profile/viewProfile`

Человек смотрит свой или чужой профиль: имя, ник, достижения, потоки и число отзывов; из карточки открываются окна «Учёба», «Менторство», «Авторство» (по достижениям) и экран «Отзывы»; владелец меняет имя и открывает настройки, чужой — связывается и пишет через бота.

Код: `platform/ui/src/profile/view-profile/view-profile.story.ts`

## Вход

- Старт: [👤 Профиль](profile.md)
- Уведомление [Тебе написали](profileMessageReceived.md), событие [Личное сообщение отправлено](../../open-school/messages/events.md#message/sent) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../home/homeMenu.md#profile) на экране [Главное меню](../home/homeMenu.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../mentoring/studentHistory.md#profile) на экране [📜 История шагов](../mentoring/studentHistory.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](profileMessageSent.md#profile) на экране [✅ Сообщение отправлено](profileMessageSent.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/enrollmentRequest.md#profile) на экране [📨 Заявка в поток](../streams/enrollmentRequest.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/groupRequest.md#profile) на экране [Заявка в группу студентов](../streams/groupRequest.md) → [👤 Профиль](profile.md)
- Действие [👤 Ментор](../streams/streamCard.md#profile) на экране [Карточка потока](../streams/streamCard.md) → [👤 Профиль](profile.md)
- Действие [👤 Профиль](../streams/streamStudents.md#profile) на экране [👥 Студенты](../streams/streamStudents.md) → [👤 Профиль](profile.md)

## Переходы

- [👤 Профиль](profile.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧑‍🏫 Менторство](profileMentoring.md) (🧑‍🏫 Менторство), [✉️ Написать](profileMessage.md) (✉️ Написать), [📥 Отзывы](profileReviews.md) (📥 Отзывы мне, 📥 Отзывы), [⚙️ Настройки](profileSettings.md) (⚙️ Настройки), [🎓 Учёба](profileStudy.md) (🎓 Учёба)
- [✍️ Авторство](profileAuthoring.md) → [🧑‍🏫 Менторство](profileMentoring.md) (🧑‍🏫 Менторство), [🎓 Учёба](profileStudy.md) (🎓 Учёба)
- [🧑‍🏫 Менторство](profileMentoring.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🎓 Учёба](profileStudy.md) (🎓 Учёба)
- [📥 Отзывы](profileReviews.md) → [📥 Отзывы](profileReviews.md) (След. ▶️, ◀️ Пред.)
- [🎓 Учёба](profileStudy.md) → [✍️ Авторство](profileAuthoring.md) (✍️ Авторство), [🧑‍🏫 Менторство](profileMentoring.md) (🧑‍🏫 Менторство)

## Связи

- → Включает: [👤 Профиль](profile.md), [✍️ Авторство](profileAuthoring.md), [🧑‍🏫 Менторство](profileMentoring.md), [📥 Отзывы](profileReviews.md), [🎓 Учёба](profileStudy.md)
- → Ведёт в сторис: [Настройки профиля](editProfile.md), [Написать через бота](writeMessage.md)
- → Направляет исход: [👤 Профиль](profile.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Главное меню](../home/openMenu.md), [История шагов](../mentoring/viewStudentHistory.md), [Написать через бота](writeMessage.md), [Заявка в поток](../streams/decideEnrollmentRequest.md), [Заявка в группу студентов](../streams/decideGroupJoin.md), [Поток](../streams/viewStream.md), [Студенты потока](../streams/viewStreamStudents.md)

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `callers`: user
- `goal`: чтобы узнать, кто этот человек, и связаться

### `outcomes`

```json
[{"name":"renamed","label":"Имя сохранено","description":"Владелец сохранил имя; цель — его же карточка (адрес профиля без userId), с новым именем и без пометки.","exits":[{"screen":"openSchoolUi/profile/profile","exit":"renamed"}],"after":{"screen":"openSchoolUi/profile/profile","params":{}}}]
```
