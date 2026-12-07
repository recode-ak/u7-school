<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/readScopeReviews"></a>
# Отзывы потока

Вид: Сторис (`story`) · id: `openSchoolUi/peer-review/readScopeReviews` · поставщик: `dmg-ui`

Человек читает отзывы участников потока по одному — повод, кто кому и текст — и возвращается к потоку.

## Вход

- Старт: [💬 Отзывы потока](scopeReviews.md)
- Уведомление [Новый отзыв](reviewReceived.md), событие [Отзыв записан впервые](../../events.md#open-school/peer-review/review/created) → [💬 Отзывы потока](scopeReviews.md)
- Действие [💬 Отзывы](../streams/streamCard.md#openSchoolUi/streams/streamCard/reviews) на экране [Карточка потока](../streams/streamCard.md) → [💬 Отзывы потока](scopeReviews.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fpeer_2dreview_2fscopeReviews
  n_openSchoolUi_2fpeer_2dreview_2fscopeReviews["💬 Отзывы потока"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fpeer_2dreview_2fscopeReviews -->|"⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Узнай, что участники потока пишут друг о друге
- `callers`: user
- `goal`: чтобы увидеть, как участники потока оценивают учёбу и друг друга
- `start`: openSchoolUi/peer-review/scopeReviews
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/peer-review/reviewReceived",
    "screen": "openSchoolUi/peer-review/scopeReviews",
    "event": "open-school/peer-review/review/created"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/reviews",
    "screen": "openSchoolUi/peer-review/scopeReviews"
  }
]
```

## Связи

### Исходящие

#### Включает

- [💬 Отзывы потока](scopeReviews.md)

#### Ведёт в сторис

- [Поток](../streams/viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Поток](../streams/viewStream.md)
