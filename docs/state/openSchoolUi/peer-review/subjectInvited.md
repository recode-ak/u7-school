<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/subjectInvited"></a>
# Окно отзывов открыто

Вид: Уведомление (`notification`) · id: `openSchoolUi/peer-review/subjectInvited` · поставщик: `dmg-ui`

Студенту сообщают, что открыто окно отзывов о его судьбе в потоке.

## Кому и когда
- Событие: [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created)
- Получатели: из payload события, поля `subjectId`
- Экран: [Окно отзывов](reviewCampaign.md)

## Свойства

- `examples`: completed, dropped, neverStarted

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "subjectId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `context` | "stream_fate" | да | контекст кампании |
| `title` | string | да | Название потока кампании |
| `outcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |

## Связи

### Исходящие

#### Ведёт на экран

- [Окно отзывов](reviewCampaign.md)

#### Уведомляется событием

- [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
