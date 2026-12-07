<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/keepAlumni"></a>
# Оставить выпускников в группе

Вид: UC (`useCase`) · id: `open-school/stream/keepAlumni` · поставщик: `dmg-core` · открыт человеку

Организатор школы оставляет выбранных выпускников в группе студентов; срок следующего пересмотра считается от этого решения.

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
| `userIds` | string (uuid)[] | да | Выпускники, которые остаются в группе |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [✅ Оставить выбранных](../../openSchoolUi/streams/alumniReview.md#openSchoolUi/streams/alumniReview/keep)
