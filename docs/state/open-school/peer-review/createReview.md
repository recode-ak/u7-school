<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/createReview"></a>
# Написать отзыв

Вид: UC (`useCase`) · id: `open-school/peer-review/createReview` · поставщик: `dmg-core` · открыт человеку

Записывает отзыв автора окна об адресате; повтор той же пары перезаписывает текст.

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
  "name": "isCampaignAuthor",
  "label": "Автор окна кампании",
  "denyMessage": "Писать отзывы в окне могут только его субъект и ментор потока."
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `campaignId` | string (uuid) | да | Идентификатор кампании отзывов |
| `recipientId` | string (uuid) | да | Идентификатор адресата отзыва |
| `text` | string | да | Текст отзыва (10–3500 символов) |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `reviewId` | string (uuid) | да | Идентификатор отзыва |
| `campaignId` | string (uuid) | да | Идентификатор кампании отзывов |
| `recipientId` | string (uuid) | да | Идентификатор адресата отзыва |

## Связи

### Исходящие

#### Проверяет правило

- [Адресат допустим для роли автора](review.md#open-school/peer-review/review/recipientAllowed)
- [Окно кампании открыто](review.md#open-school/peer-review/review/windowOpen)

#### Публикует

- [Отзыв записан впервые](../../events.md#open-school/peer-review/review/created)

#### Отказывает ошибкой

- [Адресат недоступен по политике для роли автора](../../errors.md#open-school/peer-review/review/REVIEW_RECIPIENT_NOT_ALLOWED)
- [Возможность оставлять отзывы закрыта: срок кампании истёк](../../errors.md#open-school/peer-review/review/REVIEW_WINDOW_CLOSED)
- [Кампания отзывов не найдена](../../errors.md#open-school/peer-review/review-campaign/REVIEW_CAMPAIGN_NOT_FOUND)

#### Работает с агрегатом

- [Отзыв](review.md)

### Входящие

#### Вызывает UC

- [✍️ Написать](../../openSchoolUi/peer-review/reviewInput.md#openSchoolUi/peer-review/reviewInput/write)
