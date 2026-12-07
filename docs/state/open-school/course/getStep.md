<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getStep"></a>
# Шаг

Вид: UC (`useCase`) · id: `open-school/course/getStep` · поставщик: `dmg-core`

Шаг по идентификатору: опубликованный — администратору, автору модуля, ментору и автору (роль); неопубликованный — администратору и автору модуля, остальным — отказ.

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
| `stepId` | string (uuid) | да | Идентификатор шага |

### `output`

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
        "version",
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
        "version",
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
        "version",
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

## Связи

### Исходящие

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)
- [Шаг не найден](../../errors.md#open-school/course/step/STEP_NOT_FOUND)

#### Работает с агрегатом

- [Шаг](step.md)
