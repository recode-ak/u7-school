<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/getMyReview"></a>
# Мой отзыв адресату

Вид: UC (`useCase`) · id: `open-school/peer-review/getMyReview` · поставщик: `dmg-core` · открыт человеку

Текст моего отзыва адресату в кампании, если он уже написан.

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
| `campaignId` | string (uuid) | да | Идентификатор кампании отзывов |
| `recipientId` | string (uuid) | да | Идентификатор адресата отзыва |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `found` | boolean | да | отзыв найден |
| `text` | string | нет | Текст отзыва |

## Связи

### Исходящие

#### Работает с агрегатом

- [Отзыв](review.md)

### Входящие

#### Читает UC

- [Отзыв](../../openSchoolUi/peer-review/reviewInput.md)
