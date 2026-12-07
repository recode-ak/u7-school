<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/courseCard"></a>
# Карточка курса

Вид: Экран (`screen`) · id: `openSchoolUi/courses/courseCard` · поставщик: `dmg-ui`

Курс каталога: этапы курса или модули программы, листание курсов и желание пройти.

## Свойства

- `hint`: Курсы школы: выбери курс и запишись на него
- `locals`: []
- `examples`: empty, noStages, oneStage, stages, withWish, outsideList

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | нет | Курс; без него — первый опубликованный |

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Перехватывает ошибку

- [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Модуль](../../open-school/course/getModule.md)
- [Снимок контента модуля](../../open-school/course/getModuleSnapshot.md)
- [Курсы](../../open-school/course/listCourses.md)
- [Мои желания](../../open-school/wish/listUserWishes.md)

### Входящие

#### Открывает экран

- [Курсы](../../index.md#openSchoolBot/enter-courses)

#### Вход

- [Бот платформы](../../index.md#openSchoolBot)

#### Включает

- [Каталог курсов](browseCourses.md)

#### Ведёт на экран

- [След. курс ▶️](courseCard.md#openSchoolUi/courses/courseCard/next)
- [◀️ Пред. курс](courseCard.md#openSchoolUi/courses/courseCard/prev)
- [📖 Курсы](../home/homeMenu.md#openSchoolUi/home/homeMenu/courses)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 7 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/courseCard/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/courses/courseCard/myWish"></a>🎯 Моё желание `myWish` | Открывает экран активного желания: продолжение анкеты и отмена. | hint: Продолжить анкету или отменить желание — на экране желания | → Ведёт на экран: [Желание пройти курс](courseWish.md) |
| <a id="openSchoolUi/courses/courseCard/next"></a>След. курс ▶️ `next` | Следующий курс каталога. | hint: Соседний курс каталога — экран остаётся тем же | → Ведёт на экран: [Карточка курса](courseCard.md) |
| <a id="openSchoolUi/courses/courseCard/openModule"></a>Открыть модуль `openModule` | Открывает модуль программы курса без этапов. | hint: Выбери модуль — внутри проекты и уроки; input: { moduleId: string (uuid) } | → Ведёт на экран: [Карточка модуля](moduleCard.md) |
| <a id="openSchoolUi/courses/courseCard/openStage"></a>Открыть этап `openStage` | Открывает этап курса — карточку с модулями этапа. | hint: Выбери этап — внутри его модули; input: { stage: integer } | → Ведёт на экран: [Карточка этапа](stageCard.md) |
| <a id="openSchoolUi/courses/courseCard/prev"></a>◀️ Пред. курс `prev` | Предыдущий курс каталога. | hint: Соседний курс каталога — экран остаётся тем же | → Ведёт на экран: [Карточка курса](courseCard.md) |
| <a id="openSchoolUi/courses/courseCard/want"></a>🎓 Хочу пройти курс `want` | Записывает желание пройти курс; с анкетой открывает её приглашение, без — экран желания. | hint: Мы напишем, когда откроется набор | → Вызывает UC: [Выразить желание пройти курс](../../open-school/wish/createCourseWish.md)<br>→ Ведёт на экран: [Желание пройти курс](courseWish.md), [Анкета](../questionnaire/questionnaire.md) |
