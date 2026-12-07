<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/listModules"></a>
# Модули

Вид: UC (`useCase`) · id: `open-school/course/listModules` · поставщик: `dmg-core` · открыт человеку

Список модулей с фильтрами по статусу, автору, названию и тегам — карточками без проектов.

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
| `status` | "draft" \| "published" \| "archived" | нет | Только модули в этом статусе |
| `authorId` | string (uuid) | нет | Только модули этого автора |
| `title` | string | нет | Подстрока заголовка модуля без учёта регистра |
| `tags` | string[] | нет | Только модули хотя бы с одним из тегов |
| `sort` | string | нет | Порядок: `createdAt\|title:asc\|desc` |
| `limit` | integer | нет | Сколько модулей вернуть |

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
        "description": "Заголовок модуля"
      },
      "description": {
        "type": "string",
        "description": "Описание модуля"
      },
      "status": {
        "enum": [
          "draft",
          "published",
          "archived"
        ],
        "type": "string",
        "description": "Статус модуля: черновик, опубликован, в архиве"
      },
      "tags": {
        "type": "array",
        "items": {
          "type": "string"
        },
        "description": "Теги: Веб, js, JavaScript"
      }
    },
    "required": [
      "uuid",
      "title",
      "description",
      "status"
    ]
  },
  "description": "Модули",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Модуль](module.md)

### Входящие

#### Читает UC

- [📦 Модуль потока](../../openSchoolUi/streams/streamModulePick.md)
