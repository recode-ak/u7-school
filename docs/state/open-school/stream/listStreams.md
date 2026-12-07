<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listStreams"></a>
# Потоки

Вид: UC (`useCase`) · id: `open-school/stream/listStreams` · поставщик: `dmg-core` · открыт человеку

Список потоков с фильтрами по статусу, ментору и школе.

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
| `status` | "enrollment" \| "active" \| "completed" \| "archived" | нет | Только потоки в этом статусе |
| `mentorId` | string (uuid) | нет | Только потоки этого ментора |
| `schoolId` | string (uuid) | нет | Только потоки этой школы |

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
        "default": 0,
        "description": "Версия сущности (оптимистичная блокировка)"
      },
      "schoolId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор школы"
      },
      "mentorId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор ментора потока"
      },
      "moduleId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор модуля потока"
      },
      "title": {
        "type": "string",
        "title": "Название потока",
        "hint": "Так поток увидят студенты в каталоге",
        "examples": [
          "Fullstack JavaScript — зима"
        ],
        "description": "Заголовок потока"
      },
      "description": {
        "type": "string",
        "title": "Описание",
        "hint": "О чём поток и что в нём происходит",
        "description": "Описание потока"
      },
      "startDate": {
        "type": "integer",
        "minimum": 0,
        "description": "Время начала потока",
        "title": "Дата и время старта",
        "hint": "Когда первое занятие — по времени школы",
        "examples": [
          "05.12.2026 19:00"
        ]
      },
      "venue": {
        "type": "string",
        "title": "Место",
        "hint": "Адрес или ссылка на встречу. Увидят студенты при записи и в теме потока",
        "examples": [
          "ул. Щукина, 5"
        ],
        "description": "Место встречи потока: адрес или ссылка; нет — не указано"
      },
      "status": {
        "enum": [
          "enrollment",
          "active",
          "completed",
          "archived"
        ],
        "type": "string",
        "description": "Статус потока: набор, идёт, завершён, в архиве"
      },
      "goal": {
        "type": "string",
        "title": "Цель",
        "hint": "Чего достигнет студент",
        "description": "Цель обучения"
      },
      "result": {
        "type": "string",
        "title": "Результат",
        "hint": "Что студент получит на выходе",
        "description": "Результат обучения"
      },
      "rules": {
        "type": "string",
        "title": "Правила",
        "hint": "Как проходит обучение",
        "description": "Правила прохождения"
      },
      "additional": {
        "type": "string",
        "title": "Дополнительно",
        "hint": "Всё, что не вошло выше",
        "description": "Дополнительные материалы"
      },
      "targetAudience": {
        "type": "string",
        "title": "Аудитория",
        "hint": "Для кого поток",
        "description": "Целевая аудитория"
      },
      "completedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время завершения потока"
      },
      "enrollmentKeyChangedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время последней смены кодового слова"
      },
      "contentSnapshot": {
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
        "description": "Снимок контента модуля на момент создания потока"
      },
      "requiresEnrollmentKey": {
        "type": "boolean",
        "description": "Для зачисления нужно кодовое слово"
      }
    },
    "required": [
      "uuid",
      "createdAt",
      "updatedAt",
      "schoolId",
      "mentorId",
      "moduleId",
      "title",
      "description",
      "startDate",
      "status",
      "contentSnapshot",
      "requiresEnrollmentKey"
    ]
  },
  "description": "Потоки",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [📋 Мои потоки](../../openSchoolUi/mentoring/mentorStreams.md)
- [Отзывы о школе](../../openSchoolUi/school/schoolReviews.md)
- [📚 Потоки курсов](../../openSchoolUi/streams/streamCatalog.md)
