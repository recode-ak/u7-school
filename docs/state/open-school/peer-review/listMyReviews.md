<!-- dmg-core docs gen — не править -->

# Отзывы мне

Вид: UC (`useCase`) · id: `open-school/peer-review/listMyReviews`

Плоский список отзывов, адресованных пользователю.

Код: `platform/domain/src/peer-review/review/uc/list-my-reviews.uc.ts`, `backend/peer-review/src/review/uc/list-my-reviews.uc.ts`

## Связи

- → Работает с агрегатом: [Отзыв](review.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `filter` | object (поля — в Def) | нет | Сужение списка отзывов по направлению, адресату, кампании |

### `output`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `reviews` | object[] (поля — в Def) | да | Новые наверху | внутри: чувствительное |
