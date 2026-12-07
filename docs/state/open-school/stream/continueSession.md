<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/continueSession"></a>
# Продолжить занятие

Вид: UC (`useCase`) · id: `open-school/stream/continueSession` · поставщик: `dmg-core` · открыт человеку

Сбрасывает таймер идущего занятия по ответу студента: занятие остаётся открытым.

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
| `idleMinutes` | integer | да | Минут без действий до автозакрытия занятия |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [▶️ Продолжаю](../../openSchoolUi/learning/sessionReminder.md#openSchoolUi/learning/sessionReminder/continue)
