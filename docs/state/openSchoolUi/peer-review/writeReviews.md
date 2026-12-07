<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/writeReviews"></a>
# Отзывы

Вид: Сторис (`story`) · id: `openSchoolUi/peer-review/writeReviews` · поставщик: `dmg-ui`

Автор окна судьбы студента пишет отзывы адресатам: хаб кампаний, список адресатов, ввод текста и справка.

## Вход

- Старт: [💬 Мои отзывы](reviewHub.md)
- Уведомление [Окно отзывов о подопечном](mentorInvited.md), событие [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created) → [Окно отзывов](reviewCampaign.md)
- Уведомление [Окно отзывов открыто](subjectInvited.md), событие [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created) → [Окно отзывов](reviewCampaign.md)
- Действие [✍️ Написать отзывы](../learning/studyHub.md#openSchoolUi/learning/studyHub/writeReviews) на экране [🎓 Моя учёба](../learning/studyHub.md) → [💬 Мои отзывы](reviewHub.md)
- Действие [✍️ Написать отзывы](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/writeReviews) на экране [📋 Мои потоки](../mentoring/mentorStreams.md) → [💬 Мои отзывы](reviewHub.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fpeer_2dreview_2freviewHub
  n_openSchoolUi_2fpeer_2dreview_2freviewCampaign["Окно отзывов"]
  n_openSchoolUi_2fpeer_2dreview_2freviewGuide["Как писать отзыв"]
  n_openSchoolUi_2fpeer_2dreview_2freviewHub["💬 Мои отзывы"]
  n_openSchoolUi_2fpeer_2dreview_2freviewInput["Отзыв"]
  n_openSchoolUi_2fpeer_2dreview_2freviewCampaign -->|"↩️ Мои отзывы"| n_openSchoolUi_2fpeer_2dreview_2freviewHub
  n_openSchoolUi_2fpeer_2dreview_2freviewCampaign -->|"Написать отзыв"| n_openSchoolUi_2fpeer_2dreview_2freviewInput
  n_openSchoolUi_2fpeer_2dreview_2freviewGuide -->|"↩️ Мои отзывы"| n_openSchoolUi_2fpeer_2dreview_2freviewHub
  n_openSchoolUi_2fpeer_2dreview_2freviewHub -->|"Открыть окно"| n_openSchoolUi_2fpeer_2dreview_2freviewCampaign
  n_openSchoolUi_2fpeer_2dreview_2freviewHub -->|"Открыть окно"| n_openSchoolUi_2fpeer_2dreview_2freviewInput
  n_openSchoolUi_2fpeer_2dreview_2freviewInput -->|"❔ Как писать отзыв"| n_openSchoolUi_2fpeer_2dreview_2freviewGuide
  n_openSchoolUi_2fpeer_2dreview_2freviewInput -->|"↩️ Мои отзывы"| n_openSchoolUi_2fpeer_2dreview_2freviewHub
```

## Свойства

- `hint`: Расскажи о менторе и одногруппниках, пока открыто окно отзывов
- `callers`: user
- `goal`: чтобы поделиться отзывом и помочь школе стать лучше
- `start`: openSchoolUi/peer-review/reviewHub

### `outcomes`

```json
[
  {
    "name": "sent",
    "label": "✅ Отзыв отправлен",
    "description": "Его увидят адресат и участники потока.",
    "exits": [
      {
        "screen": "openSchoolUi/peer-review/reviewInput",
        "exit": "sent"
      }
    ],
    "after": "back"
  },
  {
    "name": "updated",
    "label": "✏️ Отзыв обновлён",
    "description": "Новый текст заменил прежний.",
    "exits": [
      {
        "screen": "openSchoolUi/peer-review/reviewInput",
        "exit": "updated"
      }
    ],
    "after": "back"
  },
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню из хаба отзывов.",
    "exits": [
      {
        "screen": "openSchoolUi/peer-review/reviewHub",
        "exit": "mainMenu"
      }
    ],
    "after": "home"
  }
]
```

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/peer-review/mentorInvited",
    "screen": "openSchoolUi/peer-review/reviewCampaign",
    "event": "open-school/peer-review/review-campaign/created"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/peer-review/subjectInvited",
    "screen": "openSchoolUi/peer-review/reviewCampaign",
    "event": "open-school/peer-review/review-campaign/created"
  },
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyHub/writeReviews",
    "screen": "openSchoolUi/peer-review/reviewHub"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/mentorStreams/writeReviews",
    "screen": "openSchoolUi/peer-review/reviewHub"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Окно отзывов](reviewCampaign.md)
- [Как писать отзыв](reviewGuide.md)
- [💬 Мои отзывы](reviewHub.md)
- [Отзыв](reviewInput.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](../learning/myStudy.md)
- [Мои потоки](../mentoring/myStreams.md)
