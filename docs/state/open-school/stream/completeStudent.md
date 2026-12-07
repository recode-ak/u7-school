<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/completeStudent"></a>
# Указать исход студента

Вид: UC (`useCase`) · id: `open-school/stream/completeStudent` · поставщик: `dmg-core` · открыт человеку

Фиксирует исход студента в потоке: пройден (advanced), пройден, но не освоен (not_advanced) или не пройден (unfinished).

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
  "name": "canComplete",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для завершения студента",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для завершения студента"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для завершения студента"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `outcome` | "advanced" \| "not_advanced" \| "unfinished" | да | исхода |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Студент завершил модуль потока](../../events.md#open-school/stream/student/completed)
- [Студент выбрал, что дальше](../../events.md#open-school/stream/student/nextPreferenceChosen)
- [Ментор сменил исход модуля](../../events.md#open-school/stream/student/outcomeChanged)

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Нельзя завершить студента: он не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_COMPLETABLE)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [✅ Пройден](../../openSchoolUi/mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/advanced)
- [🟡 Пройден, но не освоен](../../openSchoolUi/mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/notAdvanced)
- [❌ Не пройден](../../openSchoolUi/mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/unfinished)
