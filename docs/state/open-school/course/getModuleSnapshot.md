<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getModuleSnapshot"></a>
# Снимок контента модуля

Вид: UC (`useCase`) · id: `open-school/course/getModuleSnapshot` · поставщик: `dmg-core` · открыт человеку

Дерево опубликованных проектов, уроков и шагов модуля на текущий момент — для других модулей.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest, system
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

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "projectId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор проекта"
      },
      "projectTitle": {
        "type": "string",
        "minLength": 1,
        "description": "Заголовок проекта"
      },
      "lessons": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "lessonId": {
              "type": "string",
              "format": "uuid",
              "description": "Идентификатор урока"
            },
            "lessonTitle": {
              "type": "string",
              "minLength": 1,
              "description": "Заголовок урока"
            },
            "stepIds": {
              "type": "array",
              "items": {
                "type": "string",
                "format": "uuid"
              },
              "description": "Шаги урока по порядку"
            }
          },
          "required": [
            "lessonId",
            "lessonTitle",
            "stepIds"
          ]
        },
        "description": "Уроки проекта по порядку"
      }
    },
    "required": [
      "projectId",
      "projectTitle",
      "lessons"
    ]
  },
  "description": "Снимок контента модуля: проекты с уроками и шагами",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)

#### Работает с агрегатом

- [Модуль](module.md)

### Входящие

#### Вызывает UC

- [Создать поток](../stream/createStream.md)
- [Предпросмотр обновления контента потока](../stream/previewStreamContentSync.md)
- [Обновить контент потока](../stream/syncStreamContent.md)

#### Читает UC

- [Карточка курса](../../openSchoolUi/courses/courseCard.md)
- [Карточка урока](../../openSchoolUi/courses/lessonCard.md)
- [Карточка модуля](../../openSchoolUi/courses/moduleCard.md)
- [Карточка проекта](../../openSchoolUi/courses/projectCard.md)
- [Карточка этапа](../../openSchoolUi/courses/stageCard.md)
