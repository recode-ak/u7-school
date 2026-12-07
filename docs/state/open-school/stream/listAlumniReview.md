<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listAlumniReview"></a>
# Пересмотр выпускников

Вид: UC (`useCase`) · id: `open-school/stream/listAlumniReview` · поставщик: `dmg-core` · открыт человеку

Выпускники, которым пора решить судьбу в группе студентов школы: последний выпуск и выбор «что дальше», давние первыми.

## Свойства

- `exposed`: false
- `type`: query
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

_Полей нет._

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `reviewMonths` | integer | да | Срок пересмотра выпускника, месяцев |
| `alumni` | object[] | да | Выпускники на пересмотр: давние первыми |
| `alumni[].userId` | string (uuid) | да | Идентификатор выпускника |
| `alumni[].streamTitle` | string | да | Название потока выпуска |
| `alumni[].lastStudiedAt` | integer | да | Время последнего выпуска |
| `alumni[].nextPreference` | "wants_next" \| "wants_repeat" \| "undecided" | да | Выбор выпускника «что дальше» |

## Связи

### Исходящие

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [Пересмотр выпускников](../../openSchoolUi/streams/alumniReview.md)
