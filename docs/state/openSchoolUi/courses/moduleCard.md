<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/moduleCard"></a>
# Карточка модуля

Вид: Экран (`screen`) · id: `openSchoolUi/courses/moduleCard` · поставщик: `dmg-ui`

Модуль курса: проекты модуля, позиция модуля в области и листание модулей.

## Свойства

- `hint`: Модуль курса: проекты модуля по порядку
- `locals`: []
- `exits`: []
- `examples`: inStage, noStages, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Курс |
| `moduleId` | string (uuid) | да | Модуль |

## Связи

### Исходящие

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Модуль](../../open-school/course/getModule.md)
- [Снимок контента модуля](../../open-school/course/getModuleSnapshot.md)

### Входящие

#### Включает

- [Каталог курсов](browseCourses.md)

#### Ведёт на экран

- [Открыть модуль](courseCard.md#openSchoolUi/courses/courseCard/openModule)
- [След. модуль ▶️](moduleCard.md#openSchoolUi/courses/moduleCard/next)
- [◀️ Пред. модуль](moduleCard.md#openSchoolUi/courses/moduleCard/prev)
- [Открыть модуль](stageCard.md#openSchoolUi/courses/stageCard/openModule)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/moduleCard/next"></a>След. модуль ▶️ `next` | Следующий модуль области. | hint: Соседний модуль той же области — экран остаётся тем же | → Ведёт на экран: [Карточка модуля](moduleCard.md) |
| <a id="openSchoolUi/courses/moduleCard/openProject"></a>Открыть проект `openProject` | Открывает проект модуля — карточку с уроками. | hint: Выбери проект — внутри уроки; input: { projectId: string (uuid) } | → Ведёт на экран: [Карточка проекта](projectCard.md) |
| <a id="openSchoolUi/courses/moduleCard/prev"></a>◀️ Пред. модуль `prev` | Предыдущий модуль области. | hint: Соседний модуль той же области — экран остаётся тем же | → Ведёт на экран: [Карточка модуля](moduleCard.md) |
