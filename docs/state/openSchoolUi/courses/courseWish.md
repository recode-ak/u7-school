<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/courseWish"></a>
# Желание пройти курс

Вид: Экран (`screen`) · id: `openSchoolUi/courses/courseWish` · поставщик: `dmg-ui`

Курс и состояние желания человека: хочу, продолжить анкету, отменить.

## Свойства

- `hint`: Запишись на курс — напишем, когда откроется набор
- `locals`: []
- `exits`: []
- `examples`: none, expressed, pending, confirmed

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Курс |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)
- [Желание не найдено](../../errors.md#open-school/wish/wish/WISH_NOT_FOUND)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Получить анкеты пользователя](../../open-school/questionnaire/getQuestionnairesByUser.md)
- [Мои желания](../../open-school/wish/listUserWishes.md)

#### Перечитывается по событию

- [Желание подтверждено](../../events.md#open-school/wish/wish/confirmed)

### Входящие

#### Включает

- [Желание пройти курс](wishCourse.md)

#### Ведёт на экран

- [🎯 Моё желание](courseCard.md#openSchoolUi/courses/courseCard/myWish)
- [🎓 Хочу пройти курс](courseCard.md#openSchoolUi/courses/courseCard/want)
- [🎓 Хочу пройти курс](courseWish.md#openSchoolUi/courses/courseWish/want)
- [🗑️ Отменить желание](streamInvite.md#openSchoolUi/courses/streamInvite/cancelWish)

#### Ведёт на экран

- [Анкета закрыта](../questionnaire/questionnaireClosed.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/courseWish/cancel"></a>🗑️ Отменить желание `cancel` | Отменяет выраженное или подтверждённое желание. | hint: Передумал — желание можно снять | → Вызывает UC: [Отменить желание](../../open-school/wish/cancelWish.md) |
| <a id="openSchoolUi/courses/courseWish/questionnaire"></a>▶️ Продолжить анкету `questionnaire` | Открывает текущий вопрос открытой анкеты курса; желание ждёт анкету. | hint: Заверши анкету — и желание закрепится | → Ведёт на экран: [Анкета](../questionnaire/questionnaire.md) |
| <a id="openSchoolUi/courses/courseWish/want"></a>🎓 Хочу пройти курс `want` | Фиксирует желание пройти курс без активного желания; с анкетой открывает её приглашение. | hint: Мы напишем, когда откроется набор | → Вызывает UC: [Выразить желание пройти курс](../../open-school/wish/createCourseWish.md)<br>→ Ведёт на экран: [Желание пройти курс](courseWish.md), [Анкета](../questionnaire/questionnaire.md) |
