<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listStreamGroupExclusions"></a>
# Кого исключить после удаления темы потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamGroupExclusions` · поставщик: `dmg-core`

Кого исключить из группы студентов школы после удаления темы потока: его выпускников, у которых нет другого основания остаться; основание есть или тема жива — пусто.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: system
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
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "community": {
        "const": "students",
        "description": "Ключ сообщества группы студентов школы"
      },
      "person": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор исключаемого"
      }
    },
    "required": [
      "community",
      "person"
    ]
  },
  "description": "Кого исключить: ушедший без оснований остаться; иначе пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [Исключить выпускников после удаления темы потока](../../index.md#openSchoolBot/reaction-topicRemovalExclusion)
