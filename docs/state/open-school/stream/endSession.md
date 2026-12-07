<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/endSession"></a>
# Закончить занятие

Вид: UC (`useCase`) · id: `open-school/stream/endSession` · поставщик: `dmg-core` · открыт человеку

Закрывает занятие студента и возвращает его итог: длительность и число отмеченных в нём шагов.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "isSelf",
  "label": "Сам студент",
  "denyMessage": "Отметить шаг, вести занятие или выйти из потока может только сам студент"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи студента |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `startedAt` | integer | да | Время начала занятия |
| `endedAt` | integer | да | Время окончания занятия |
| `durationMinutes` | integer | да | Полных минут занятия |
| `steps` | integer | да | Шагов, отмеченных студентом в занятии |

## Связи

### Исходящие

#### Публикует

- [Занятие закончено](../../events.md#open-school/stream/student/sessionClosed)

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [⏹ Завершить занятие](../../openSchoolUi/learning/sessionReminder.md#openSchoolUi/learning/sessionReminder/end)
- [⏹ Завершить занятие](../../openSchoolUi/learning/stepDone.md#openSchoolUi/learning/stepDone/end)
- [⏹ Завершить занятие](../../openSchoolUi/learning/studyHub.md#openSchoolUi/learning/studyHub/endSession)
- [⏹ Завершить занятие](../../openSchoolUi/learning/studyStep.md#openSchoolUi/learning/studyStep/end)
