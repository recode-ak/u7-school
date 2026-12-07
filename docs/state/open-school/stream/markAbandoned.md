<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/markAbandoned"></a>
# Снять студента с учёбы

Вид: UC (`useCase`) · id: `open-school/stream/markAbandoned` · поставщик: `dmg-core` · открыт человеку

Снимает студента с учёбы по решению ментора: из-за бездействия или по его усмотрению.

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
  "name": "canMarkAbandoned",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для снятия студента с учёбы",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для снятия студента с учёбы"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для снятия студента с учёбы"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `cause` | "inactivity" \| "by_mentor" | да | причины снятия |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Нельзя снять студента с учёбы: он уже не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_STUDYING)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [⛔ Снять с учёбы](../../openSchoolUi/mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/abandon)
- [⚠️ Снять с учёбы](../../openSchoolUi/streams/removeCandidate.md#openSchoolUi/streams/removeCandidate/markAbandoned)
