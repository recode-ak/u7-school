<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/school/schoolReviews"></a>
# Отзывы о школе

Вид: Экран (`screen`) · id: `openSchoolUi/school/schoolReviews` · поставщик: `dmg-ui`

Отзывы студентов о менторах в потоках школы.

## Свойства

- `locals`: []
- `exits`: []
- `examples`: empty, single, middle, unknownNames

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `page` | integer | да | Номер карточки отзыва, с нуля |

## Связи

### Исходящие

#### Читает UC

- [Поводы отзывов](../../open-school/peer-review/getReviewOccasions.md)
- [Отзывы скоупов](../../open-school/peer-review/listScopeReviews.md)
- [Потоки](../../open-school/stream/listStreams.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Знакомство со школой](exploreSchool.md)

#### Ведёт на экран

- [💬 Отзывы](schoolHub.md#openSchoolUi/school/schoolHub/reviews)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/school/schoolReviews/next"></a>След. ▶️ `next` | Следующий отзыв. |  |  |
| <a id="openSchoolUi/school/schoolReviews/prev"></a>◀️ Пред. `prev` | Предыдущий отзыв. |  |  |
