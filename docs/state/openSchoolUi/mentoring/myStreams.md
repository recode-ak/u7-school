<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/mentoring/myStreams"></a>
# Мои потоки

Вид: Сторис (`story`) · id: `openSchoolUi/mentoring/myStreams` · поставщик: `dmg-ui`

Ментор видит потоки, которые ведёт: набор и идущие по умолчанию, завершённые, архив или все; открывает поток или начинает новый.

## Вход

- Старт: [📋 Мои потоки](mentorStreams.md)
- Действие [🛠️ Менторинг](../home/homeMenu.md#openSchoolUi/home/homeMenu/mentoring) на экране [Главное меню](../home/homeMenu.md) → [📋 Мои потоки](mentorStreams.md)
- Действие [📋 Мои потоки](../streams/streamCard.md#openSchoolUi/streams/streamCard/myStreams) на экране [Карточка потока](../streams/streamCard.md) → [📋 Мои потоки](mentorStreams.md)
- Действие [📋 Мои потоки](../streams/streamCreate.md#openSchoolUi/streams/streamCreate/myStreams) на экране [📝 Новый поток](../streams/streamCreate.md) → [📋 Мои потоки](mentorStreams.md)
- Действие [📋 Мои потоки](../streams/streamModulePick.md#openSchoolUi/streams/streamModulePick/myStreams) на экране [📦 Модуль потока](../streams/streamModulePick.md) → [📋 Мои потоки](mentorStreams.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fmentoring_2fmentorStreams
  n_openSchoolUi_2fmentoring_2fmentorStreams["📋 Мои потоки"]
  n_openSchoolUi_2fpeer_2dreview_2freviewHub(["💬 Мои отзывы"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamModulePick(["📦 Модуль потока"])
  n_openSchoolUi_2fmentoring_2fmentorStreams -->|"✍️ Написать отзывы"| n_openSchoolUi_2fpeer_2dreview_2freviewHub
  n_openSchoolUi_2fmentoring_2fmentorStreams -->|"Открыть поток"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fmentoring_2fmentorStreams -->|"➕ Создать поток"| n_openSchoolUi_2fstreams_2fstreamModulePick
```

## Свойства

- `hint`: Потоки, которые ты ведёшь
- `callers`: user
- `goal`: чтобы быстро найти свой поток или открыть новый
- `start`: openSchoolUi/mentoring/mentorStreams

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Ментор открывает главное меню из списка своих потоков.",
    "exits": [
      {
        "screen": "openSchoolUi/mentoring/mentorStreams",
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
    "via": "action",
    "from": "openSchoolUi/home/homeMenu/mentoring",
    "screen": "openSchoolUi/mentoring/mentorStreams"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/myStreams",
    "screen": "openSchoolUi/mentoring/mentorStreams"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCreate/myStreams",
    "screen": "openSchoolUi/mentoring/mentorStreams"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamModulePick/myStreams",
    "screen": "openSchoolUi/mentoring/mentorStreams"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📋 Мои потоки](mentorStreams.md)

#### Ведёт в сторис

- [Отзывы](../peer-review/writeReviews.md)
- [Новый поток](../streams/newStream.md)
- [Поток](../streams/viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Главное меню](../home/openMenu.md)
- [Новый поток](../streams/newStream.md)
- [Поток](../streams/viewStream.md)
