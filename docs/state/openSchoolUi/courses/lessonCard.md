<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/lessonCard"></a>
# Карточка урока

Вид: Экран (`screen`) · id: `openSchoolUi/courses/lessonCard` · поставщик: `dmg-ui`

Урок проекта: шаги урока со статусом, позиция урока в проекте и листание уроков.

## Свойства

- `hint`: Урок проекта: его шаги по порядку, внутрь шага не заходим
- `locals`: []
- `exits`: []
- `examples`: lesson, withDraftStep, decorated, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Курс |
| `moduleId` | string (uuid) | да | Модуль |
| `projectId` | string (uuid) | да | Проект |
| `lessonId` | string (uuid) | да | Урок |

## Связи

### Исходящие

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Модуль](../../open-school/course/getModule.md)
- [Снимок контента модуля](../../open-school/course/getModuleSnapshot.md)
- [Шаги уроков](../../open-school/course/getStepsByLessons.md)

### Входящие

#### Включает

- [Каталог курсов](browseCourses.md)

#### Ведёт на экран

- [След. урок ▶️](lessonCard.md#openSchoolUi/courses/lessonCard/next)
- [◀️ Пред. урок](lessonCard.md#openSchoolUi/courses/lessonCard/prev)
- [Открыть урок](projectCard.md#openSchoolUi/courses/projectCard/openLesson)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/lessonCard/next"></a>След. урок ▶️ `next` | Следующий урок проекта. | hint: Соседний урок проекта — экран остаётся тем же | → Ведёт на экран: [Карточка урока](lessonCard.md) |
| <a id="openSchoolUi/courses/lessonCard/prev"></a>◀️ Пред. урок `prev` | Предыдущий урок проекта. | hint: Соседний урок проекта — экран остаётся тем же | → Ведёт на экран: [Карточка урока](lessonCard.md) |
