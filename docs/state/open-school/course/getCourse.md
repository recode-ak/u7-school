<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getCourse"></a>
# Курс

Вид: UC (`useCase`) · id: `open-school/course/getCourse` · поставщик: `dmg-core` · открыт человеку

Курс по идентификатору: программа из модулей и этапы, любого статуса.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Идентификатор курса |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `title` | string | да | Заголовок курса |
| `description` | string | да | Описание курса |
| `authorId` | string (uuid) | да | Идентификатор автора |
| `status` | "draft" \| "published" \| "archived" | да | Статус курса: черновик, опубликован, в архиве |
| `moduleIds` | string (uuid)[] | да | Программа: модули по порядку прохождения |
| `stages` | object[] | да | Этапы курса по порядку прохождения |
| `stages[].title` | string | да | Заголовок этапа |
| `stages[].track` | string | нет | Трек этапа: tech, design |
| `stages[].moduleIds` | string[] | да | Модули этапа в порядке прохождения |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | да | Версия сущности (оптимистичная блокировка) |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Курс не найден](../../errors.md#open-school/course/course/COURSE_NOT_FOUND)

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Читает UC

- [Карточка курса](../../openSchoolUi/courses/courseCard.md)
- [Желание пройти курс](../../openSchoolUi/courses/courseWish.md)
- [Карточка урока](../../openSchoolUi/courses/lessonCard.md)
- [Карточка модуля](../../openSchoolUi/courses/moduleCard.md)
- [Карточка проекта](../../openSchoolUi/courses/projectCard.md)
- [Карточка этапа](../../openSchoolUi/courses/stageCard.md)
- [Приглашение на поток](../../openSchoolUi/courses/streamInvite.md)
- [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md)
- [Открылся набор](../../openSchoolUi/courses/wishInvited.md)
- [Анкета закрыта](../../openSchoolUi/questionnaire/questionnaireClosed.md)
- [Продолжим анкету](../../openSchoolUi/questionnaire/questionnaireContinue.md)
- [Анкета скоро закроется](../../openSchoolUi/questionnaire/questionnaireWarning.md)
