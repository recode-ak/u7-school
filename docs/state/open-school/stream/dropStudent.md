<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/dropStudent"></a>
# Выйти из потока

Вид: UC (`useCase`) · id: `open-school/stream/dropStudent` · поставщик: `dmg-core` · открыт человеку

Снимает вызывающего студента с учёбы по его собственному решению.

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

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Нельзя снять студента с учёбы: он уже не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_STUDYING)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [🚪 Покинуть учёбу](../../openSchoolUi/streams/streamCard.md#openSchoolUi/streams/streamCard/drop)
