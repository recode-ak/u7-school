<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/stageCard"></a>
# Карточка этапа

Вид: Экран (`screen`) · id: `openSchoolUi/courses/stageCard` · поставщик: `dmg-ui`

Этап курса: модули этапа, позиция этапа в программе и листание этапов.

## Свойства

- `hint`: Этап курса: его модули по порядку
- `locals`: []
- `exits`: []
- `examples`: stage, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Курс |
| `stage` | integer | да | Номер этапа в программе курса, с нуля |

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

- [Открыть этап](courseCard.md#openSchoolUi/courses/courseCard/openStage)
- [След. этап ▶️](stageCard.md#openSchoolUi/courses/stageCard/next)
- [◀️ Пред. этап](stageCard.md#openSchoolUi/courses/stageCard/prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/stageCard/next"></a>След. этап ▶️ `next` | Следующий этап программы курса. | hint: Соседний этап курса — экран остаётся тем же | → Ведёт на экран: [Карточка этапа](stageCard.md) |
| <a id="openSchoolUi/courses/stageCard/openModule"></a>Открыть модуль `openModule` | Открывает модуль этапа — карточку с проектами. | hint: Выбери модуль — внутри проекты и уроки; input: { moduleId: string (uuid) } | → Ведёт на экран: [Карточка модуля](moduleCard.md) |
| <a id="openSchoolUi/courses/stageCard/prev"></a>◀️ Пред. этап `prev` | Предыдущий этап программы курса. | hint: Соседний этап курса — экран остаётся тем же | → Ведёт на экран: [Карточка этапа](stageCard.md) |
