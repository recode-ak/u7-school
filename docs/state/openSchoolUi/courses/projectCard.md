<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/projectCard"></a>
# Карточка проекта

Вид: Экран (`screen`) · id: `openSchoolUi/courses/projectCard` · поставщик: `dmg-ui`

Проект модуля: уроки проекта, позиция проекта в модуле и листание проектов.

## Свойства

- `hint`: Проект модуля: уроки проекта по порядку
- `locals`: []
- `exits`: []
- `examples`: project, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Курс |
| `moduleId` | string (uuid) | да | Модуль |
| `projectId` | string (uuid) | да | Проект |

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

- [Открыть проект](moduleCard.md#openSchoolUi/courses/moduleCard/openProject)
- [След. проект ▶️](projectCard.md#openSchoolUi/courses/projectCard/next)
- [◀️ Пред. проект](projectCard.md#openSchoolUi/courses/projectCard/prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/projectCard/next"></a>След. проект ▶️ `next` | Следующий проект модуля. | hint: Соседний проект модуля — экран остаётся тем же | → Ведёт на экран: [Карточка проекта](projectCard.md) |
| <a id="openSchoolUi/courses/projectCard/openLesson"></a>Открыть урок `openLesson` | Открывает урок проекта — карточку с шагами. | hint: Выбери урок — внутри шаги урока; input: { lessonId: string (uuid) } | → Ведёт на экран: [Карточка урока](lessonCard.md) |
| <a id="openSchoolUi/courses/projectCard/prev"></a>◀️ Пред. проект `prev` | Предыдущий проект модуля. | hint: Соседний проект модуля — экран остаётся тем же | → Ведёт на экран: [Карточка проекта](projectCard.md) |
