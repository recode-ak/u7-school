<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamMembers"></a>
# Состав потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamMembers` · поставщик: `dmg-core` · открыт человеку

Ментор потока и его студенты со статусами и признаком «не начинал»; потока нет — пусто.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: system, user, guest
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

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `mentorId` | string (uuid) | да | Идентификатор ментора потока |
| `students` | object[] | да | Студенты потока со статусами |
| `students[].studentId` | string (uuid) | да | Идентификатор записи студента |
| `students[].userId` | string (uuid) | да | Идентификатор студента |
| `students[].status` | "enrolled" \| "active" \| "abandoned" \| "advanced" \| "not_advanced" \| "unfinished" | да | статуса студента в потоке |
| `students[].neverStarted` | boolean | да | студент не начинал учёбу |
| `students[].inProgress` | boolean | да | студент учится или только зачислен |
| `roster` | object[] | нет | Отставание каждого студента на момент запроса: время без активности и уровень |
| `roster[].studentId` | string (uuid) | да | Идентификатор записи студента |
| `roster[].lagLevel` | "critical" \| "lagging" \| "on_track" | да | уровня отставания |
| `roster[].hoursSinceLastActivity` | number | да | Часов с последней активности |
| `roster[].hasActivity` | boolean | да | Была ли активность; false — часы 0 не означают «только что» |
| `roster[].lagReason` | "pause" \| "pace" | нет | Причина отставания; задана только при lagLevel = lagging |

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [Создать кампанию по судьбе студента](../peer-review/index.md#open-school/peer-review/createStudentCampaign)

#### Читает UC

- [💬 Отзывы потока](../../openSchoolUi/peer-review/scopeReviews.md)
- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
