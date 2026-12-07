<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listTopicWarningRecipients"></a>
# Кому предупреждение о завершении потока

Вид: UC (`useCase`) · id: `open-school/stream/listTopicWarningRecipients` · поставщик: `dmg-core`

Выпускники потока, которые потеряют основание остаться в группе студентов после удаления темы: и при живой теме, и без неё; выбравшие «дальше/повторить» — нет.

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
      "userId": {
        "type": "string",
        "format": "uuid",
        "description": "Выпускник потока без другого основания остаться"
      }
    },
    "required": [
      "userId"
    ]
  },
  "description": "Получатели предупреждения без повторов; некому — пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [🎓 Поток завершён](../../openSchoolUi/streams/streamCompleted.md)
- [⏳ Тема потока скоро удалится](../../openSchoolUi/streams/topicRemovalSoon.md)
