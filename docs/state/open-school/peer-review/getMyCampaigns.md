<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/getMyCampaigns"></a>
# Мои кампании отзывов

Вид: UC (`useCase`) · id: `open-school/peer-review/getMyCampaigns` · поставщик: `dmg-core` · открыт человеку

Живые кампании отзывов, где пользователь — субъект окна или ментор потока: роль, остаток окна и прогресс отзывов.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `filter` | object | нет | Сужение выборки по контексту и скоупу |
| `filter.context` | "stream_fate" | нет | контекст кампании |
| `filter.scopeId` | string (uuid) | нет | Идентификатор скоупа кампании |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "campaignId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор кампании"
      },
      "context": {
        "enum": [
          "stream_fate"
        ],
        "type": "string",
        "description": "контекст кампании"
      },
      "scopeId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор скоупа кампании"
      },
      "subjectId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор субъекта окна"
      },
      "myRole": {
        "enum": [
          "subject",
          "mentor"
        ],
        "type": "string",
        "description": "роль автора окна: субъект или его ментор"
      },
      "expiresAt": {
        "type": "integer",
        "description": "Время закрытия окна (мс, UTC)"
      },
      "subjectOutcome": {
        "enum": [
          "completed_passed",
          "completed_not_passed",
          "dropped",
          "never_started"
        ],
        "type": "string",
        "description": "исход судьбы студента"
      },
      "daysLeft": {
        "type": "integer",
        "minimum": 0,
        "description": "Остаток окна в днях (0 — окно закрыто)"
      },
      "progress": {
        "type": "object",
        "properties": {
          "done": {
            "type": "integer",
            "minimum": 0,
            "description": "Мои отзывы в кампании"
          },
          "total": {
            "type": "integer",
            "minimum": 0,
            "description": "Адресатов у меня по политике окна"
          }
        },
        "required": [
          "done",
          "total"
        ],
        "description": "Прогресс отзывов: написано из положенных"
      }
    },
    "required": [
      "campaignId",
      "context",
      "scopeId",
      "subjectId",
      "myRole",
      "expiresAt",
      "subjectOutcome",
      "daysLeft",
      "progress"
    ]
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Кампания отзывов](review-campaign.md)

### Входящие

#### Читает UC

- [🎓 Моя учёба](../../openSchoolUi/learning/studyHub.md)
- [📋 Мои потоки](../../openSchoolUi/mentoring/mentorStreams.md)
- [Окно отзывов](../../openSchoolUi/peer-review/reviewCampaign.md)
- [💬 Мои отзывы](../../openSchoolUi/peer-review/reviewHub.md)
- [Отзыв](../../openSchoolUi/peer-review/reviewInput.md)
