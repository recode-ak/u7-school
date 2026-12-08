<!-- dmg-core docs gen — не править -->

# Желание пройти курс

Вид: Сторис (`story`) · id: `openSchoolUi/courses/wishCourse`

Человек выражает желание пройти курс, продолжает анкету или отменяет желание.

Код: `platform/ui/src/courses/wish-course/wish-course.story.ts`

## Вход

- Старт: [Желание пройти курс](courseWish.md)
- Уведомление [Анкета закрыта](../questionnaire/questionnaireClosed.md), событие [Анкета прервана](../../open-school/questionnaire/events.md#questionnaire/abandoned) → [Желание пройти курс](courseWish.md)
- Действие [🎯 Моё желание](courseCard.md#myWish) на экране [Карточка курса](courseCard.md) → [Желание пройти курс](courseWish.md)
- Действие [🎓 Хочу пройти курс](courseCard.md#want) на экране [Карточка курса](courseCard.md) → [Желание пройти курс](courseWish.md)
- Действие [🗑️ Отменить желание](streamInvite.md#cancelWish) на экране [Приглашение на поток](streamInvite.md) → [Желание пройти курс](courseWish.md)

## Переходы

- [Желание пройти курс](courseWish.md) → [Желание пройти курс](courseWish.md) (🎓 Хочу пройти курс), [Анкета](../questionnaire/questionnaire.md) (▶️ Продолжить анкету, 🎓 Хочу пройти курс)

## Связи

- → Включает: [Желание пройти курс](courseWish.md)
- → Ведёт в сторис: [Заполнение анкеты](../questionnaire/fillQuestionnaire.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Приглашение на поток](answerInvite.md), [Каталог курсов](browseCourses.md)

## Свойства

- `hint`: Записаться на курс и дождаться набора
- `callers`: user
- `goal`: чтобы пройти курс, когда откроется набор
