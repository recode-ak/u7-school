<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/approveEnrollmentRequest"></a>
# Принять заявку в поток

Вид: UC (`useCase`) · id: `open-school/stream/approveEnrollmentRequest` · поставщик: `dmg-core` · открыт человеку

Принимает заявку в идущий поток: человек начинает учиться с первого шага программы потока; нельзя, если поток уже завершён или человек учится в другом потоке.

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

### `output`

_Полей нет._

## Связи

### Исходящие

#### Проверяет правило

- [Нет живой записи студента](student.md#open-school/stream/student/notStudyingElsewhere)
- [В потоке есть шаги](student.md#open-school/stream/student/streamHasSteps)
- [Поток открыт](student.md#open-school/stream/student/streamOpen)

#### Публикует

- [Заявка в идущий поток принята](../../events.md#open-school/stream/student/requestApproved)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Вы уже проходите обучение в другом потоке](../../errors.md#open-school/stream/student/STUDENT_ALREADY_STUDYING)
- [Набор на поток закрыт.](../../errors.md#open-school/stream/student/STUDENT_ENROLLMENT_CLOSED)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [В потоке нет доступных шагов](../../errors.md#open-school/stream/student/STUDENT_NO_STEPS)
- [Заявка уже рассмотрена](../../errors.md#open-school/stream/student/STUDENT_REQUEST_NOT_PENDING)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [✅ Принять](../../openSchoolUi/streams/enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/approve)
- [✅ Принять](../../openSchoolUi/streams/enrollmentRequested.md#openSchoolUi/streams/enrollmentRequested/approve)
