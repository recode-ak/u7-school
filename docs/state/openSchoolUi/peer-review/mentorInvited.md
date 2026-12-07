<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/mentorInvited"></a>
# Окно отзывов о подопечном

Вид: Уведомление (`notification`) · id: `openSchoolUi/peer-review/mentorInvited` · поставщик: `dmg-ui`

Ментору сообщают, что открыто окно отзывов о судьбе его подопечного в потоке.

## Кому и когда
- Событие: [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created)
- Получатели: из payload события, поля `mentorId`
- Экран: [Окно отзывов](reviewCampaign.md)

## Свойства

- `examples`: completed, left, noName

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "mentorId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `context` | "stream_fate" | да | контекст кампании |
| `title` | string | да | Название потока кампании |
| `outcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
| `name` | string | нет | Имя субъекта окна; нет — не найдено |

## Связи

### Исходящие

#### Ведёт на экран

- [Окно отзывов](reviewCampaign.md)

#### Уведомляется событием

- [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
