<!-- dmg-core docs gen — не править -->

# Отзывы мне

Вид: UC (`useCase`) · id: `open-school/peer-review/listMyReviews` · открыт человеку

Плоский список отзывов, адресованных пользователю.

Код: `platform/domain/src/peer-review/review/uc/list-my-reviews.uc.ts`, `backend/peer-review/src/review/uc/list-my-reviews.uc.ts`

## Связи

- → Работает с агрегатом: [Отзыв](review.md)
- ← Читает UC: [📥 Отзывы](../../openSchoolUi/profile/profileReviews.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `filter` | object (поля — в Def) | нет | Сужение списка отзывов по направлению, адресату, кампании |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `reviews` | object[] (поля — в Def) | да | Новые наверху |
