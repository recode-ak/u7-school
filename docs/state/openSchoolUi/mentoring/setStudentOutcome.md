<!-- dmg-core docs gen — не править -->

# Итог студента

Вид: Сторис (`story`) · id: `openSchoolUi/mentoring/setStudentOutcome`

Ментор потока ставит студенту итог по модулю, меняет его или снимает студента с учёбы; каждое решение подтверждается, студент получает сообщение.

Код: `platform/ui/src/mentoring/set-student-outcome/set-student-outcome.story.ts`

## Вход

- Старт: [🎯 Итог](studentOutcome.md)
- Действие [🎯 Итог](../learning/studyProgress.md#result) на экране [📊 Прогресс студента](../learning/studyProgress.md) → [🎯 Итог](studentOutcome.md)
- Действие [🎯 Итог](../streams/studentCard.md#result) на экране [🎓 Карточка студента](../streams/studentCard.md) → [🎯 Итог](studentOutcome.md)

## Переходы

- [🎯 Итог](studentOutcome.md) → [🎓 Карточка студента](../streams/studentCard.md) (⛔ Снять с учёбы, ✅ Пройден, 🟡 Пройден, но не освоен, ⬅️ К студенту, ❌ Не пройден)

## Связи

- → Включает: [🎯 Итог](studentOutcome.md)
- → Ведёт в сторис: [Студенты потока](../streams/viewStreamStudents.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Моя учёба](../learning/myStudy.md), [Прогресс студента](../learning/viewStudentProgress.md), [Студенты потока](../streams/viewStreamStudents.md)

## Свойства

- `hint`: Поставь итог по модулю или сними студента с учёбы
- `callers`: user
- `goal`: чтобы зафиксировать результат студента, а студент о нём узнал
