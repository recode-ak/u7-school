<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/scopeReviews"></a>
# 💬 Отзывы потока

Вид: Экран (`screen`) · id: `openSchoolUi/peer-review/scopeReviews` · поставщик: `dmg-ui`

Отзывы потока по одному: повод с потоком и сроком учёбы, дата, автор и адресат с ролью и статусом, листание.

## Свойства

- `hint`: Прочитай, что участники потока написали друг о друге
- `locals`: []
- `exits`: []
- `examples`: empty, toMentor, toClassmate, toStudent, unknownNames, longest

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `page` | integer | да | Номер карточки отзыва, с нуля |
| `reviewId` | string (uuid) | нет | Идентификатор отзыва, чью карточку открыть; номер тогда не важен |

## Связи

### Исходящие

#### Читает UC

- [Поводы отзывов](../../open-school/peer-review/getReviewOccasions.md)
- [Отзывы скоупов](../../open-school/peer-review/listScopeReviews.md)
- [Поток](../../open-school/stream/getStream.md)
- [Состав потока](../../open-school/stream/getStreamMembers.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Отзывы потока](readScopeReviews.md)

#### Ведёт на экран

- [💬 Отзывы](../streams/streamCard.md#openSchoolUi/streams/streamCard/reviews)

#### Ведёт на экран

- [Новый отзыв](reviewReceived.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/peer-review/scopeReviews/next"></a>След. ▶️ `next` | Следующий отзыв. | hint: Показать более ранний отзыв |  |
| <a id="openSchoolUi/peer-review/scopeReviews/prev"></a>◀️ Пред. `prev` | Предыдущий отзыв. | hint: Вернуться к более новому отзыву |  |
| <a id="openSchoolUi/peer-review/scopeReviews/toStream"></a>⬅️ К потоку `toStream` | Возврат в карточку потока. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](../streams/streamCard.md) |
