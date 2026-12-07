<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listGroupExclusions"></a>
# Кого исключить из группы студентов

Вид: UC (`useCase`) · id: `open-school/stream/listGroupExclusions` · поставщик: `dmg-core`

Кого исключить из группы студентов школы: пользователя записи, если у него нет оснований остаться; основание есть или записи нет — пусто.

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
| `studentId` | string (uuid) | да | Идентификатор записи студента |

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

- [Студент](student.md)

### Входящие

#### Читает UC

- [Исключить выпускника после «Убрать»](../../index.md#openSchoolBot/reaction-alumniRemovalExclusion)
- [Исключить ушедшего из группы студентов](../../index.md#openSchoolBot/reaction-studentExclusion)
- [Пересчитать группу после смены выбора «что дальше»](../../index.md#openSchoolBot/reaction-studentPreferenceExclusion)
