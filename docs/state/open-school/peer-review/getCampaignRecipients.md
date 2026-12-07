<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/getCampaignRecipients"></a>
# Адресаты отзывов в кампании

Вид: UC (`useCase`) · id: `open-school/peer-review/getCampaignRecipients` · поставщик: `dmg-core` · открыт человеку

Адресаты отзывов автора в окне кампании с отметкой «мой отзыв уже есть», роль автора, ментор, исход субъекта и остаток окна.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "isWindowAuthor",
  "label": "Автор окна",
  "denyMessage": "Работать с окном отзывов могут только его субъект и ментор потока."
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `campaignId` | string (uuid) | да | Идентификатор кампании |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `campaignId` | string (uuid) | да | Идентификатор кампании |
| `context` | "stream_fate" | да | контекст кампании |
| `myRole` | "subject" \| "mentor" | да | роль автора окна: субъект или его ментор |
| `mentorId` | string (uuid) | да | Идентификатор ментора потока |
| `subjectOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
| `daysLeft` | integer | да | Остаток окна в днях (0 — окно закрыто) |
| `recipients` | object[] | да | Адресаты автора в порядке показа |
| `recipients[].userId` | string (uuid) | да | Идентификатор адресата |
| `recipients[].hasMyReview` | boolean | да | мой отзыв адресату уже написан |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Кампания отзывов не найдена](../../errors.md#open-school/peer-review/review-campaign/REVIEW_CAMPAIGN_NOT_FOUND)

#### Работает с агрегатом

- [Кампания отзывов](review-campaign.md)

### Входящие

#### Читает UC

- [Окно отзывов](../../openSchoolUi/peer-review/reviewCampaign.md)
- [💬 Мои отзывы](../../openSchoolUi/peer-review/reviewHub.md)
- [Отзыв](../../openSchoolUi/peer-review/reviewInput.md)
