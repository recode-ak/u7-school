<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listStreamTopicPlaces"></a>
# Место сообщения о завершении потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamTopicPlaces` · поставщик: `dmg-core`

Тема потока как место сообщения о его завершении: группа студентов школы и ссылка на тему; темы нет — пусто.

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
      "topic": {
        "type": "string",
        "minLength": 1,
        "description": "Ссылка на тему потока",
        "sensitive": true
      }
    },
    "required": [
      "community",
      "topic"
    ]
  },
  "description": "Тема жива — одно место сообщения; темы нет — пусто, сообщение не уходит",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [Поток завершён: сообщение в тему](../../openSchoolUi/streams/streamTopicFinished.md)
- [Тема потока создана: приветствие](../../openSchoolUi/streams/streamTopicWelcome.md)
