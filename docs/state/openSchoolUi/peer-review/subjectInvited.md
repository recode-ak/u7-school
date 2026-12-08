<!-- dmg-core docs gen — не править -->

# Окно отзывов открыто

Вид: Уведомление (`notification`) · id: `openSchoolUi/peer-review/subjectInvited`

Студенту сообщают, что открыто окно отзывов о его судьбе в потоке.

Код: `platform/ui/src/peer-review/write-reviews/subject-invited.notification.ts`, `frontend/peer-review/logic/src/write-reviews/subject-invited.ncode.ts`, `frontend/peer-review/chat/src/write-reviews/subject-invited.view.ts`

## Получатели

из payload события, поля `subjectId`

## Связи

- → Ведёт на экран: [Окно отзывов](reviewCampaign.md)
- → Уведомляется событием: [Кампания отзывов создана](../../open-school/peer-review/events.md#review-campaign/created)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: completed, dropped, neverStarted

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `context` | "stream_fate" | да | контекст кампании |
| `title` | string | да | Название потока кампании |
| `outcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
