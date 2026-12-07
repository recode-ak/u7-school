<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/listScopeReviews"></a>
# Отзывы скоупов

Вид: UC (`useCase`) · id: `open-school/peer-review/listScopeReviews` · поставщик: `dmg-core` · открыт человеку

Отзывы списка скоупов по адресатам: группы в порядке первого появления, внутри — по времени создания.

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
| `scopeIds` | string (uuid)[] | да | Идентификаторы скоупов |
| `filter` | object | нет | Сужение списка отзывов по направлению, адресату, кампании |
| `filter.direction` | "student_student" \| "student_mentor" \| "mentor_student" | нет | направления отзыва: кто о ком |
| `filter.recipientId` | string (uuid) | нет | Идентификатор адресата отзыва |
| `filter.campaignId` | string (uuid) | нет | Идентификатор кампании отзывов |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `scopeIds` | string (uuid)[] | да | Идентификаторы скоупов |
| `recipients` | object[] | да | Группы отзывов по адресатам |
| `recipients[].recipientId` | string (uuid) | да | Идентификатор адресата |
| `recipients[].reviews` | object[] | да | Отзывы об адресате по времени создания |
| `recipients[].reviews[].reviewId` | string (uuid) | да | Идентификатор отзыва |
| `recipients[].reviews[].scopeId` | string (uuid) | да | Идентификатор скоупа |
| `recipients[].reviews[].campaignId` | string (uuid) | да | Идентификатор кампании — повод отзыва |
| `recipients[].reviews[].authorId` | string (uuid) | да | Идентификатор автора |
| `recipients[].reviews[].direction` | "student_student" \| "student_mentor" \| "mentor_student" | да | направления отзыва: кто о ком |
| `recipients[].reviews[].authorOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | нет | исход судьбы студента |
| `recipients[].reviews[].text` | string | да | Текст отзыва |
| `recipients[].reviews[].createdAt` | integer | да | Время создания отзыва (мс, UTC) |

## Связи

### Исходящие

#### Работает с агрегатом

- [Отзыв](review.md)

### Входящие

#### Читает UC

- [💬 Отзывы потока](../../openSchoolUi/peer-review/scopeReviews.md)
- [Отзывы о школе](../../openSchoolUi/school/schoolReviews.md)
