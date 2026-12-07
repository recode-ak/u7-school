<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/getReviewOccasions"></a>
# Поводы отзывов

Вид: UC (`useCase`) · id: `open-school/peer-review/getReviewOccasions` · поставщик: `dmg-core` · открыт человеку

Кампании отзывов по id: контекст, субъект, исход, ментор и момент итога — повод в карточке отзыва.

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
| `campaignIds` | string (uuid)[] | да | Кампании отзывов, повод которых нужен |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `occasions` | object[] | да | Поводы найденных кампаний в порядке входа |
| `occasions[].campaignId` | string (uuid) | да | Идентификатор кампании |
| `occasions[].context` | "stream_fate" | да | контекст кампании |
| `occasions[].scopeId` | string (uuid) | да | Идентификатор скоупа кампании |
| `occasions[].subjectId` | string (uuid) | да | Идентификатор субъекта — студента, чей итог открыл окно |
| `occasions[].subjectOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
| `occasions[].mentorId` | string (uuid) | да | Идентификатор ментора потока кампании |
| `occasions[].openedAt` | integer | да | Время открытия кампании — итога субъекта |

## Связи

### Исходящие

#### Работает с агрегатом

- [Кампания отзывов](review-campaign.md)

### Входящие

#### Читает UC

- [💬 Отзывы потока](../../openSchoolUi/peer-review/scopeReviews.md)
- [Отзывы о школе](../../openSchoolUi/school/schoolReviews.md)
