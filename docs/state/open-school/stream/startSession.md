<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/startSession"></a>
# Начать занятие

Вид: UC (`useCase`) · id: `open-school/stream/startSession` · поставщик: `dmg-core` · открыт человеку

Открывает занятие студента: шаги отмечаются только внутри занятия, бездействие закрывает его по таймеру.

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
| `reused` | boolean | да | занятие уже шло — продолжено |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Поток ещё не начался — занятия откроются со стартом.](../../errors.md#open-school/stream/student/STUDENT_STREAM_NOT_STARTED)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [▶️ Начать занятие](../../openSchoolUi/learning/stepDone.md#openSchoolUi/learning/stepDone/begin)
- [▶️ Продолжить занятие](../../openSchoolUi/learning/studyHub.md#openSchoolUi/learning/studyHub/resumeSession)
- [▶️ Начать занятие](../../openSchoolUi/learning/studyHub.md#openSchoolUi/learning/studyHub/startSession)
- [▶️ Начать занятие](../../openSchoolUi/learning/studyStep.md#openSchoolUi/learning/studyStep/begin)
