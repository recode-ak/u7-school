<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listOutsiderExclusions"></a>
# Кого вывести из группы по исключению постороннего

Вид: UC (`useCase`) · id: `open-school/stream/listOutsiderExclusions` · поставщик: `dmg-core`

Цель реакции `exclude`: человек исключённого постороннего; он снова в списке или входа в обход нет — пусто.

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
| `participantId` | string (uuid) | да | Идентификатор участника группы |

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
        "description": "Идентификатор выводимого из группы"
      }
    },
    "required": [
      "community",
      "person"
    ]
  },
  "description": "Кого вывести: исключённый посторонний; иначе пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Исключить участника без основания из группы студентов](../../index.md#openSchoolBot/reaction-outsiderExclusion)
