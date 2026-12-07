<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/listMyReviews"></a>
# Отзывы мне

Вид: UC (`useCase`) · id: `open-school/peer-review/listMyReviews` · поставщик: `dmg-core`

Плоский список отзывов, адресованных пользователю.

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
| `filter` | object | нет | Сужение списка отзывов по направлению, адресату, кампании |
| `filter.direction` | "student_student" \| "student_mentor" \| "mentor_student" | нет | направления отзыва: кто о ком |
| `filter.recipientId` | string (uuid) | нет | Идентификатор адресата отзыва |
| `filter.campaignId` | string (uuid) | нет | Идентификатор кампании отзывов |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `reviews` | object[] | да | Новые наверху |
| `reviews[].reviewId` | string (uuid) | да | Идентификатор отзыва |
| `reviews[].scopeId` | string (uuid) | да | Идентификатор скоупа |
| `reviews[].campaignId` | string (uuid) | да | Идентификатор кампании — повод отзыва |
| `reviews[].authorId` | string (uuid) | да | Идентификатор автора |
| `reviews[].direction` | "student_student" \| "student_mentor" \| "mentor_student" | да | направления отзыва: кто о ком |
| `reviews[].authorOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | нет | исход судьбы студента |
| `reviews[].text` | string | да | Текст отзыва |
| `reviews[].createdAt` | integer | да | Время создания отзыва (мс, UTC) |

## Связи

### Исходящие

#### Работает с агрегатом

- [Отзыв](review.md)
