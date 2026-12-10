<!-- dmg-core docs gen — не править -->

# История шагов

Вид: Сторис (`story`) · id: `openSchoolUi/mentoring/viewStudentHistory`

Человек смотрит, когда и какие шаги выдавались студенту и когда он их прошёл; история публична, как прогресс.

Код: `platform/ui/src/mentoring/view-student-history/view-student-history.story.ts`

## Вход

- Старт: [📜 История шагов](studentHistory.md)
- Действие [📜 История шагов](../learning/studyProgress.md#history) на экране [📊 Прогресс студента](../learning/studyProgress.md) → [📜 История шагов](studentHistory.md)
- Действие [📜 История шагов](../streams/studentCard.md#history) на экране [🎓 Карточка студента](../streams/studentCard.md) → [📜 История шагов](studentHistory.md)

## Переходы

- [📜 История шагов](studentHistory.md) → [📊 Прогресс студента](../learning/studyProgress.md) (⬅️ К студенту), [👤 Профиль](../profile/profile.md) (👤 Профиль)

## Связи

- → Включает: [📜 История шагов](studentHistory.md)
- → Ведёт в сторис: [Прогресс студента](../learning/viewStudentProgress.md), [Профиль](../profile/viewProfile.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Моя учёба](../learning/myStudy.md), [Прогресс студента](../learning/viewStudentProgress.md), [Студенты потока](../streams/viewStreamStudents.md)

## Свойства

- `hint`: Когда и какие шаги прошёл студент
- `callers`: user
- `goal`: чтобы увидеть, как студент продвигался шаг за шагом
