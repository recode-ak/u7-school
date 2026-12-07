<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/review"></a>
# Отзыв

Вид: Агрегат (`aggregate`) · id: `open-school/peer-review/review` · поставщик: `dmg-core`

Текстовый отзыв одного участника кампании о другом: пара (кампания, автор, адресат) уникальна, повтор перезаписывает текст.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `scopeId` | string (uuid) | да | Идентификатор скоупа кампании — денормализация для выборок по скоупу |
| `campaignId` | string (uuid) | да | Идентификатор кампании отзывов |
| `authorId` | string (uuid) | да | Идентификатор автора отзыва |
| `direction` | "student_student" \| "student_mentor" \| "mentor_student" | да | направления отзыва: кто о ком |
| `authorOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | нет | Снимок исхода автора-студента; у ментора его нет |
| `recipientId` | string (uuid) | да | Идентификатор адресата отзыва |
| `text` | string | да | Текст отзыва (10–3500 символов) |

## Связи

### Входящие

#### Работает с агрегатом

- [Написать отзыв](createReview.md)
- [Мой отзыв адресату](getMyReview.md)
- [Отзывы мне](listMyReviews.md)
- [Факты отзывов скоупа](listScopeFacts.md)
- [Отзывы скоупов](listScopeReviews.md)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 2 |
| [Событие](../../events.md#open-school/peer-review) | 1 |
| [Ошибка](../../errors.md#open-school/peer-review) | 2 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/peer-review/review/recipientAllowed"></a>Адресат допустим для роли автора `recipientAllowed` | Адресат отзыва должен входить в адресатов автора окна: субъект пишет соученикам и ментору, ментор — субъекту. |  | → Отказывает ошибкой: [Адресат недоступен по политике для роли автора](../../errors.md#open-school/peer-review/review/REVIEW_RECIPIENT_NOT_ALLOWED)<br>← Проверяет правило: [Написать отзыв](createReview.md) |
| <a id="open-school/peer-review/review/windowOpen"></a>Окно кампании открыто `windowOpen` | Писать и перезаписывать отзыв можно, пока окно кампании не закрылось (в момент expiresAt оно уже закрыто). |  | → Отказывает ошибкой: [Возможность оставлять отзывы закрыта: срок кампании истёк](../../errors.md#open-school/peer-review/review/REVIEW_WINDOW_CLOSED)<br>← Проверяет правило: [Написать отзыв](createReview.md) |
