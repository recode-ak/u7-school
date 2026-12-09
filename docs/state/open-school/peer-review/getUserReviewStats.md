<!-- dmg-core docs gen — не править -->

# Счётчики отзывов о человеке

Вид: UC (`useCase`) · id: `open-school/peer-review/getUserReviewStats` · открыт человеку

Сколько отзывов получил человек и из скольких потоков (различные потоки, а не кампании).

Код: `platform/domain/src/peer-review/review/uc/get-user-review-stats.uc.ts`, `backend/peer-review/src/review/uc/get-user-review-stats.uc.ts`

## Связи

- → Работает с агрегатом: [Отзыв](review.md)
- ← Читает UC: [👤 Профиль](../../openSchoolUi/profile/profile.md), [📥 Отзывы](../../openSchoolUi/profile/profileReviews.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьи отзывы нужны |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `received` | integer | да | Получено отзывов |
| `streams` | integer | да | Потоков, в которых человеку писали отзывы |
