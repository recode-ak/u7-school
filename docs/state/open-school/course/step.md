<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/step"></a>
# Шаг

Вид: Агрегат (`aggregate`) · id: `open-school/course/step` · поставщик: `dmg-core`

Шаг урока: текст, код или файл; публикуется вместе с уроком, архив — для снятых с обучения.

## Свойства

### `state`

```json
{
  "oneOf": [
    {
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
        "moduleId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор модуля"
        },
        "description": {
          "type": "string",
          "description": "Описание шага"
        },
        "content": {
          "type": "string",
          "description": "Содержимое шага"
        },
        "status": {
          "enum": [
            "draft",
            "published",
            "archived"
          ],
          "type": "string",
          "description": "Статус шага: черновик, опубликован, в архиве"
        },
        "kind": {
          "const": "text",
          "description": "Вид шага: текстовый"
        }
      },
      "required": [
        "uuid",
        "createdAt",
        "updatedAt",
        "moduleId",
        "description",
        "status",
        "kind"
      ]
    },
    {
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
        "moduleId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор модуля"
        },
        "description": {
          "type": "string",
          "description": "Описание шага"
        },
        "content": {
          "type": "string",
          "description": "Содержимое шага"
        },
        "status": {
          "enum": [
            "draft",
            "published",
            "archived"
          ],
          "type": "string",
          "description": "Статус шага: черновик, опубликован, в архиве"
        },
        "kind": {
          "const": "code",
          "description": "Вид шага: с кодом"
        },
        "code": {
          "type": "string",
          "minLength": 1,
          "description": "Код шага"
        },
        "language": {
          "type": "string",
          "description": "Язык кода"
        }
      },
      "required": [
        "uuid",
        "createdAt",
        "updatedAt",
        "moduleId",
        "description",
        "status",
        "kind",
        "code"
      ]
    },
    {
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
        "moduleId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор модуля"
        },
        "description": {
          "type": "string",
          "description": "Описание шага"
        },
        "content": {
          "type": "string",
          "description": "Содержимое шага"
        },
        "status": {
          "enum": [
            "draft",
            "published",
            "archived"
          ],
          "type": "string",
          "description": "Статус шага: черновик, опубликован, в архиве"
        },
        "kind": {
          "const": "file",
          "description": "Вид шага: с файлом"
        },
        "file": {
          "type": "object",
          "properties": {
            "uuid": {
              "type": "string",
              "format": "uuid",
              "description": "Идентификатор файла"
            },
            "name": {
              "type": "string",
              "description": "Имя файла"
            },
            "mimeType": {
              "type": "string",
              "description": "MIME-тип файла"
            },
            "size": {
              "type": "integer",
              "minimum": 0,
              "description": "Размер файла в байтах"
            },
            "description": {
              "type": "string",
              "description": "Описание файла"
            }
          },
          "required": [
            "uuid",
            "name",
            "mimeType",
            "size"
          ],
          "description": "Файл шага"
        }
      },
      "required": [
        "uuid",
        "createdAt",
        "updatedAt",
        "moduleId",
        "description",
        "status",
        "kind",
        "file"
      ]
    }
  ],
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

### `statuses`

```json
{
  "draft": {
    "label": "Черновик"
  },
  "published": {
    "label": "Опубликован"
  },
  "archived": {
    "label": "В архиве"
  }
}
```

### `transitions`

```json
{}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Шаги снимка потока](getSnapshotSteps.md)
- [Шаг](getStep.md)
- [Шаги уроков](getStepsByLessons.md)

## Состав

| Вид | Узлов |
|---|---|
| [Ошибка](../../errors.md#open-school/course) | 1 |
