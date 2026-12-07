<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamStep"></a>
# Шаг потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamStep` · поставщик: `dmg-core` · открыт человеку

Шаг из программы потока для его студента, ментора или администратора — независимо от статуса шага в курсе.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canReadStep",
  "label": "Студент потока с выданным шагом, ментор потока или администратор",
  "denyMessage": "Нет доступа к материалам потока",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "hasIssuedStep",
      "label": "Студент потока, шаг в его прогрессе",
      "denyMessage": "Шаг ещё не пройден и не выдан"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для управления потоком"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для управления потоком"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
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

#### Вызывает UC

- [Шаги снимка потока](../course/getSnapshotSteps.md)

#### Отказывает ошибкой

- [Шаг не найден](../../errors.md#open-school/course/step/STEP_NOT_FOUND)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [Шаг программы](../../openSchoolUi/learning/programStep.md)
- [Шаг занятия](../../openSchoolUi/learning/studyStep.md)
