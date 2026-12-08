<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/declineEnrollmentRequest"></a>
# Отклонить заявку в поток

Вид: UC (`useCase`) · id: `open-school/stream/declineEnrollmentRequest` · поставщик: `dmg-core` · открыт человеку

Отклоняет заявку в идущий поток с причиной, которую увидит заявитель; человек может подать заявку снова.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canDecideRequest",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для решения по заявке",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для решения по заявке"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для решения по заявке"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи-заявки |
| `reason` | string | да | Причина отклонения заявки — для заявителя |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Заявка в идущий поток отклонена](../../events.md#open-school/stream/student/requestDeclined)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Заявка уже рассмотрена](../../errors.md#open-school/stream/student/STUDENT_REQUEST_NOT_PENDING)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [❌ Отклонить](../../openSchoolUi/streams/enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/decline)
