<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getModule"></a>
# Модуль

Вид: UC (`useCase`) · id: `open-school/course/getModule` · поставщик: `dmg-core` · открыт человеку

Модуль по идентификатору: неопубликованный виден автору и администратору, остальным — отказ.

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
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | да | Версия сущности (оптимистичная блокировка) |
| `title` | string | да | Заголовок модуля |
| `description` | string | да | Описание модуля |
| `authorId` | string (uuid) | да | Идентификатор автора |
| `targetAudience` | string | нет | Целевая аудитория |
| `goal` | string | нет | Цель обучения |
| `result` | string | нет | Результат обучения |
| `rules` | string | нет | Правила прохождения |
| `additional` | string | нет | Дополнительные материалы |
| `tags` | string[] | нет | Теги: Веб, js, JavaScript |
| `status` | "draft" \| "published" \| "archived" | да | Статус модуля: черновик, опубликован, в архиве |
| `projects` | object[] | да | Проекты модуля по порядку прохождения |
| `projects[].uuid` | string (uuid) | да | Идентификатор проекта |
| `projects[].title` | string | да | Заголовок проекта |
| `projects[].goal` | string | нет | Цель проекта |
| `projects[].result` | string | нет | Результат проекта |
| `projects[].additional` | string | нет | Дополнительные материалы проекта |
| `projects[].status` | "draft" \| "published" \| "archived" | да | Статус проекта: черновик, опубликован, в архиве |
| `projects[].lessonIds` | string (uuid)[] | да | Уроки проекта по порядку прохождения |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)

#### Работает с агрегатом

- [Модуль](module.md)

### Входящие

#### Читает UC

- [Карточка курса](../../openSchoolUi/courses/courseCard.md)
- [Карточка урока](../../openSchoolUi/courses/lessonCard.md)
- [Карточка модуля](../../openSchoolUi/courses/moduleCard.md)
- [Желание пройти модуль](../../openSchoolUi/courses/moduleWish.md)
- [Карточка проекта](../../openSchoolUi/courses/projectCard.md)
- [Карточка этапа](../../openSchoolUi/courses/stageCard.md)
- [Приглашение на поток](../../openSchoolUi/courses/streamInvite.md)
- [Открылся набор](../../openSchoolUi/courses/wishInvited.md)
- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
- [📝 Новый поток](../../openSchoolUi/streams/streamCreate.md)
- [🤔 Что дальше?](../../openSchoolUi/streams/streamNext.md)
- [✅ Выбор записан](../../openSchoolUi/streams/streamNextChosen.md)
