<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/reviewAlumni"></a>
# Пересмотр выпускников

Вид: Сторис (`story`) · id: `openSchoolUi/streams/reviewAlumni` · поставщик: `dmg-ui`

Организатор школы видит выпускников, которым пора решить судьбу в группе студентов, отмечает людей и убирает их из группы или оставляет.

## Вход

- Старт: [Пересмотр выпускников](alumniReview.md)
- Уведомление [Пора пересмотреть выпускников](alumniReviewDue.md), событие [Пора пересмотреть выпускников](../../events.md#open-school/stream/group-review/requested) → [Пересмотр выпускников](alumniReview.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2falumniReview
  n_openSchoolUi_2fstreams_2falumniReview["Пересмотр выпускников"]
```

## Свойства

- `hint`: Реши, кто остаётся в группе студентов
- `callers`: user
- `goal`: чтобы решить, кто из выпускников остаётся в группе студентов
- `start`: openSchoolUi/streams/alumniReview

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Организатор открывает главное меню с экрана пересмотра.",
    "exits": [
      {
        "screen": "openSchoolUi/streams/alumniReview",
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
    "from": "openSchoolUi/streams/alumniReviewDue",
    "screen": "openSchoolUi/streams/alumniReview",
    "event": "open-school/stream/group-review/requested"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Пересмотр выпускников](alumniReview.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
