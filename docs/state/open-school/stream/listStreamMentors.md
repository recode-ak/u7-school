<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listStreamMentors"></a>
# Ментор потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamMentors` · поставщик: `dmg-core`

Ментор потока — для получателей уведомлений о студентах этого потока; потока нет — пусто.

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
      "mentorId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор ментора потока"
      }
    },
    "required": [
      "mentorId"
    ]
  },
  "description": "Ментор потока; потока нет — пусто",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [Кандидат на снятие](../../openSchoolUi/streams/candidateNotice.md)
- [Заявка в поток](../../openSchoolUi/streams/enrollmentRequested.md)
- [🏁 Студент прошёл программу](../../openSchoolUi/streams/programFinished.md)
- [Новый студент](../../openSchoolUi/streams/studentEnrolled.md)
