<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/dismissAlumni"></a>
# Убрать выпускников из группы

Вид: UC (`useCase`) · id: `open-school/stream/dismissAlumni` · поставщик: `dmg-core` · открыт человеку

Организатор школы убирает выбранных выпускников из группы студентов: основание выпускника снимается навсегда, окончательное решение — у записи.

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
  "name": "canDecide",
  "label": "Организатор школы или администратор",
  "denyMessage": "Решать по группе студентов может организатор школы",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isSchoolOrganizer",
      "label": "Организатор школы",
      "denyMessage": "Решать по группе студентов может организатор школы"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Решать по группе студентов может организатор школы"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userIds` | string (uuid)[] | да | Выпускники, которых убираем из группы |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Публикует

- [Выпускника убрали из группы студентов](../../events.md#open-school/stream/student/alumniRemoved)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [🚪 Убрать выбранных](../../openSchoolUi/streams/alumniReview.md#openSchoolUi/streams/alumniReview/dismiss)
