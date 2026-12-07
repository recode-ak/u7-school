<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStudentInactivity"></a>
# Дни без активности студента

Вид: UC (`useCase`) · id: `open-school/stream/getStudentInactivity` · поставщик: `dmg-core` · открыт человеку

Запись студента и число полных дней без активности. Метрика студента публична (решение Нурболата 2026-11-28).

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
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
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `inProgress` | boolean | да | студент учится сейчас |
| `inactiveDays` | integer | да | полных дней без активности |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [🛑 Кандидат на снятие](../../openSchoolUi/streams/removeCandidate.md)
