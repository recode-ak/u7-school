<!-- dmg-core docs gen — не править -->

# Студенты потока

Вид: Сторис (`story`) · id: `openSchoolUi/streams/viewStreamStudents`

Человек смотрит, кто учится в потоке и как продвигается: карточка студента с листанием и итогами потока, таблица сравнения с сортировками; открывает прогресс, итог и историю шагов студента или возвращается к потоку.

Код: `platform/ui/src/streams/view-stream-students/view-stream-students.story.ts`

## Вход

- Старт: [👥 Студенты](streamStudents.md)
- Уведомление [Новый студент](studentEnrolled.md), событие [Студент зачислен](../../open-school/stream/events.md#student/enrolled) → [👥 Студенты](streamStudents.md)
- Действие [⛔ Снять с учёбы](../mentoring/studentOutcome.md#abandon) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [✅ Пройден](../mentoring/studentOutcome.md#advanced) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [🟡 Пройден, но не освоен](../mentoring/studentOutcome.md#notAdvanced) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [⬅️ К студенту](../mentoring/studentOutcome.md#toStudent) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [❌ Не пройден](../mentoring/studentOutcome.md#unfinished) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [👥 Студенты](../profile/profileMentoring.md#students) на экране [🧭 Менторство](../profile/profileMentoring.md) → [👥 Студенты](streamStudents.md)
- Действие [👥 Студенты](streamCard.md#students) на экране [Карточка потока](streamCard.md) → [👥 Студенты](streamStudents.md)

## Переходы

- [📋 Сравнение студентов](streamCompare.md) → [👥 Студенты](streamStudents.md) (⬅️ К студентам)
- [👥 Студенты](streamStudents.md) → [📊 Прогресс студента](../learning/studyProgress.md) (📊 Прогресс), [📜 История шагов](../mentoring/studentHistory.md) (📜 История шагов), [🎯 Итог](../mentoring/studentOutcome.md) (🎯 Итог), [👤 Профиль](../profile/profile.md) (👤 Профиль), [Карточка потока](streamCard.md) (⬅️ К потоку), [📋 Сравнение студентов](streamCompare.md) (📋 Сравнить всех), [👥 Студенты](streamStudents.md) (След. ▶️, ◀️ Пред., ↩️ Вернуть в поток)

## Связи

- → Включает: [📋 Сравнение студентов](streamCompare.md), [👥 Студенты](streamStudents.md)
- → Ведёт в сторис: [Прогресс студента](../learning/viewStudentProgress.md), [Итог студента](../mentoring/setStudentOutcome.md), [История шагов](../mentoring/viewStudentHistory.md), [Профиль](../profile/viewProfile.md), [Поток](viewStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Итог студента](../mentoring/setStudentOutcome.md), [Профиль](../profile/viewProfile.md), [Поток](viewStream.md)

## Свойства

- `hint`: Узнай, как идёт учёба в потоке
- `callers`: user
- `goal`: чтобы увидеть, как продвигается поток, и найти студента, которому нужно внимание
