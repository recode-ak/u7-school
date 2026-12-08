<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/reinstateStudent"></a>
# Вернуть студента в поток

Вид: UC (`useCase`) · id: `open-school/stream/reinstateStudent` · поставщик: `dmg-core` · открыт человеку

Возвращает выбывшего студента в идущий поток: он снова учится с прежними шагами, причина ухода снимается, бездействие считается от возврата; нельзя, если поток не идёт или человек учится в другом потоке.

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
  "name": "canReinstate",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для возврата студента в поток",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для возврата студента в поток"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для возврата студента в поток"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи студента |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Проверяет правило

- [Нет живой записи студента](student.md#open-school/stream/student/notStudyingElsewhere)
- [Поток идёт](student.md#open-school/stream/student/streamRunning)

#### Публикует

- [Студент возвращён в поток](../../events.md#open-school/stream/student/reinstated)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Вы уже проходите обучение в другом потоке](../../errors.md#open-school/stream/student/STUDENT_ALREADY_STUDYING)
- [Нельзя вернуть студента: он не выбывал](../../errors.md#open-school/stream/student/STUDENT_NOT_ABANDONED)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Вернуть студента можно, пока поток идёт](../../errors.md#open-school/stream/student/STUDENT_RETURN_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [↩️ Вернуть в поток](../../openSchoolUi/streams/streamStudents.md#openSchoolUi/streams/streamStudents/reinstate)
