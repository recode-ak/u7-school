<!-- dmg-core docs gen — не править -->

# Окно отзывов о подопечном

Вид: Уведомление (`notification`) · id: `openSchoolUi/peer-review/mentorInvited`

Ментору сообщают, что открыто окно отзывов о судьбе его подопечного в потоке.

Код: `platform/ui/src/peer-review/write-reviews/mentor-invited.notification.ts`, `frontend/peer-review/logic/src/write-reviews/mentor-invited.ncode.ts`, `frontend/peer-review/chat/src/write-reviews/mentor-invited.view.ts`

## Получатели

из payload события, поля `mentorId`

## Связи

- → Ведёт на экран: [Окно отзывов](reviewCampaign.md)
- → Уведомляется событием: [Кампания отзывов создана](../../open-school/peer-review/events.md#review-campaign/created)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: completed, left, noName

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `context` | "stream_fate" | да | контекст кампании |
| `title` | string | да | Название потока кампании |
| `outcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
| `name` | string | нет | Имя субъекта окна; нет — не найдено |
