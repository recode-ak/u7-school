<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/returnSession"></a>
# Вернуть занятие

Вид: UC (`useCase`) · id: `open-school/stream/returnSession` · поставщик: `dmg-core` · открыт человеку

Снова открывает последнее занятие, закрытое по таймеру, если окно возврата не прошло.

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

- [Возвращать нечего: занятие не было закрыто по таймеру.](../../errors.md#open-school/stream/student/STUDENT_NOTHING_TO_RETURN)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Вернуть занятие уже нельзя: прошло больше 3 часов. Начни новое — «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_RETURN_EXPIRED)
- [Ты уже начал новое занятие — прошлое вернуть нельзя.](../../errors.md#open-school/stream/student/STUDENT_SESSION_SUPERSEDED)
- [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [↩️ Я занимался — вернуть](../../openSchoolUi/learning/sessionTimedOut.md#openSchoolUi/learning/sessionTimedOut/return)
- [↩️ Вернуть занятие](../../openSchoolUi/learning/studyHub.md#openSchoolUi/learning/studyHub/returnSession)
