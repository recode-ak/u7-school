<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listJoinDeclines"></a>
# Кого убрать из ожидающих по отклонённой заявке

Вид: UC (`useCase`) · id: `open-school/stream/listJoinDeclines` · поставщик: `dmg-core`

Цель реакции `decline`: человек отклонённой заявки; заявка ждёт решения, одобрена или её нет — пусто.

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
        "description": "Идентификатор убираемого из ожидающих"
      }
    },
    "required": [
      "community",
      "person"
    ]
  },
  "description": "Кого убрать: человек отклонённой заявки; иначе пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Участник группы студентов школы](group-participant.md)

### Входящие

#### Читает UC

- [Отклонить заявку в группу студентов](../../index.md#openSchoolBot/reaction-groupJoinDecline)
