<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/newStream"></a>
# Новый поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/newStream` · поставщик: `dmg-ui`

Ментор открывает набор на модуль курса: выбирает модуль, называет поток, ставит день старта и при желании кодовое слово.

## Вход

- Старт: [📦 Модуль потока](streamModulePick.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`newStream`) → [📦 Модуль потока](streamModulePick.md)
- Действие [➕ Создать поток](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/create) на экране [📋 Мои потоки](../mentoring/mentorStreams.md) → [📦 Модуль потока](streamModulePick.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamModulePick
  n_openSchoolUi_2fstreams_2fstreamCreate["📝 Новый поток"]
  n_openSchoolUi_2fstreams_2fstreamModulePick["📦 Модуль потока"]
  n_openSchoolUi_2fmentoring_2fmentorStreams(["📋 Мои потоки"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamCreate -->|"📋 Мои потоки"| n_openSchoolUi_2fmentoring_2fmentorStreams
  n_openSchoolUi_2fstreams_2fstreamCreate -->|"📝 Создать поток"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamCreate -->|"⬅️ Другой модуль"| n_openSchoolUi_2fstreams_2fstreamModulePick
  n_openSchoolUi_2fstreams_2fstreamModulePick -->|"📋 Мои потоки"| n_openSchoolUi_2fmentoring_2fmentorStreams
  n_openSchoolUi_2fstreams_2fstreamModulePick -->|"Выбрать модуль"| n_openSchoolUi_2fstreams_2fstreamCreate
```

## Свойства

- `hint`: Открой набор на модуль: название, дата старта и кодовое слово
- `callers`: user
- `goal`: чтобы быстро открыть набор на модуль и не заполнять его поля заново
- `start`: openSchoolUi/streams/streamModulePick
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "entry",
    "from": "openSchoolBot",
    "screen": "openSchoolUi/streams/streamModulePick",
    "name": "newStream"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/mentorStreams/create",
    "screen": "openSchoolUi/streams/streamModulePick"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📝 Новый поток](streamCreate.md)
- [📦 Модуль потока](streamModulePick.md)

#### Ведёт в сторис

- [Мои потоки](../mentoring/myStreams.md)
- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Мои потоки](../mentoring/myStreams.md)
