<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/listScopeFacts"></a>
# Факты отзывов скоупа

Вид: UC (`useCase`) · id: `open-school/peer-review/listScopeFacts` · поставщик: `dmg-core` · открыт человеку

Есть ли в скоупе отзывы и сколько их.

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
| `scopeId` | string (uuid) | да | Идентификатор скоупа |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `hasReviews` | boolean | да | в скоупе есть отзывы |
| `reviewsCount` | integer | да | Число отзывов скоупа |

## Связи

### Исходящие

#### Работает с агрегатом

- [Отзыв](review.md)

### Входящие

#### Читает UC

- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
