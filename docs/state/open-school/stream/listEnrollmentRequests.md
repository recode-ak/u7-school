<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listEnrollmentRequests"></a>
# Заявки в поток

Вид: UC (`useCase`) · id: `open-school/stream/listEnrollmentRequests` · поставщик: `dmg-core` · открыт человеку

Заявки в идущий поток, по которым ментор ещё не решил, — давние первыми.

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
  "name": "canManage",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для управления потоком",
  "rules": [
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

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `requests` | object[] | да | Ждущие заявки потока: давние первыми |
| `requests[].studentId` | string (uuid) | да | Идентификатор записи-заявки |
| `requests[].userId` | string (uuid) | да | Идентификатор подавшего заявку |
| `requests[].requestedAt` | integer | да | Время подачи заявки |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [📨 Заявка в поток](../../openSchoolUi/streams/enrollmentRequest.md)
- [👥 Студенты](../../openSchoolUi/streams/streamStudents.md)
