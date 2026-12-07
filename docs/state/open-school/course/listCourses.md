<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/listCourses"></a>
# Курсы

Вид: UC (`useCase`) · id: `open-school/course/listCourses` · поставщик: `dmg-core` · открыт человеку

Список курсов с фильтрами по статусу, автору и названию — с программой и этапами.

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
| `status` | "draft" \| "published" \| "archived" | нет | Только курсы в этом статусе; без него — опубликованные |
| `authorId` | string (uuid) | нет | Только курсы этого автора |
| `title` | string | нет | Подстрока заголовка курса без учёта регистра |
| `sort` | string | нет | Порядок: `createdAt\|title:asc\|desc` |
| `limit` | integer | нет | Сколько курсов вернуть |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "uuid": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор сущности"
      },
      "title": {
        "type": "string",
        "description": "Заголовок курса"
      },
      "description": {
        "type": "string",
        "description": "Описание курса"
      },
      "authorId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор автора"
      },
      "status": {
        "enum": [
          "draft",
          "published",
          "archived"
        ],
        "type": "string",
        "description": "Статус курса: черновик, опубликован, в архиве"
      },
      "moduleIds": {
        "type": "array",
        "items": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор модуля"
        },
        "description": "Программа: модули по порядку прохождения"
      },
      "stages": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "title": {
              "type": "string",
              "description": "Заголовок этапа"
            },
            "track": {
              "type": "string",
              "description": "Трек этапа: tech, design"
            },
            "moduleIds": {
              "type": "array",
              "items": {
                "type": "string"
              },
              "description": "Модули этапа в порядке прохождения"
            }
          },
          "required": [
            "title",
            "moduleIds"
          ]
        },
        "description": "Этапы курса по порядку прохождения"
      },
      "createdAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время создания"
      },
      "updatedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время изменения"
      },
      "version": {
        "type": "integer",
        "minimum": 0,
        "description": "Версия сущности (оптимистичная блокировка)"
      }
    },
    "required": [
      "uuid",
      "title",
      "description",
      "authorId",
      "status",
      "moduleIds",
      "stages",
      "createdAt",
      "updatedAt",
      "version"
    ]
  },
  "description": "Курсы",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Читает UC

- [Карточка курса](../../openSchoolUi/courses/courseCard.md)
