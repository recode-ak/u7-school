<!-- dmg-core docs gen — не править -->

# 📥 Отзывы

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileReviews`

Отзывы о человеке по одному, новые сверху: свои (адрес без userId или со своим) — `listMyReviews`, чужие — `listReviewsAbout`. Шапка: сколько отзывов и из скольких потоков; повод, поток, ментор и имена — для показанной карточки. Читаются обязательно список, повод и имена; число потоков (`getUserReviewStats`) и поток (`getStream`) декоративны — без них шапка и карточка короче.

Код: `platform/ui/src/profile/view-profile/profile-reviews.screen.ts`, `frontend/profile/logic/src/view-profile/profile-reviews.scode.ts`, `frontend/profile/chat/src/view-profile/profile-reviews.view.ts`

## Связи

- → Читает UC: [Поводы отзывов](../../open-school/peer-review/getReviewOccasions.md), [Счётчики отзывов о человеке](../../open-school/peer-review/getUserReviewStats.md), [Отзывы мне](../../open-school/peer-review/listMyReviews.md), [Отзывы о человеке](../../open-school/peer-review/listReviewsAbout.md), [Поток](../../open-school/stream/getStream.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [📥 Отзывы мне](profile.md#myReviews), [📥 Отзывы](profile.md#reviews), [След. ▶️](profileReviews.md#next), [◀️ Пред.](profileReviews.md#prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="next"></a>След. ▶️ `openSchoolUi/profile/profileReviews/next` | Следующий отзыв того же человека. | hint: Показать более ранний отзыв | → Ведёт на экран: [📥 Отзывы](profileReviews.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/profile/profileReviews/prev` | Предыдущий отзыв того же человека. | hint: Вернуться к более новому отзыву | → Ведёт на экран: [📥 Отзывы](profileReviews.md) |

## Свойства

- `hint`: Что пишут о человеке студенты и менторы
- `examples`: ownSingle, otherMiddle, ownEmpty, otherEmpty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | нет | Идентификатор человека, чьи отзывы показаны; нет — свои отзывы |
| `page` | integer | да | Номер карточки отзыва, с нуля |
