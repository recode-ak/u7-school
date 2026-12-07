<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/browseStreams"></a>
# Каталог потоков

Вид: Сторис (`story`) · id: `openSchoolUi/streams/browseStreams` · поставщик: `dmg-ui`

Человек смотрит потоки школы по статусам — набор, идущие, завершённые и архивные — и открывает карточку потока.

## Вход

- Старт: [📚 Потоки курсов](streamCatalog.md)
- Действие [📚 Потоки](../learning/studyHub.md#openSchoolUi/learning/studyHub/toStreams) на экране [🎓 Моя учёба](../learning/studyHub.md) → [📚 Потоки курсов](streamCatalog.md)
- Действие [📚 Потоки](../school/schoolHub.md#openSchoolUi/school/schoolHub/streams) на экране [Школа](../school/schoolHub.md) → [📚 Потоки курсов](streamCatalog.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamCatalog
  n_openSchoolUi_2fstreams_2fstreamCatalog["📚 Потоки курсов"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamCatalog -->|"Открыть поток"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Смотри, какие потоки идут в школе, и выбери свой
- `callers`: user
- `goal`: чтобы найти поток, на который хочется записаться
- `start`: openSchoolUi/streams/streamCatalog

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню из каталога потоков.",
    "exits": [
      {
        "screen": "openSchoolUi/streams/streamCatalog",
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
    "from": "openSchoolUi/learning/studyHub/toStreams",
    "screen": "openSchoolUi/streams/streamCatalog"
  },
  {
    "via": "action",
    "from": "openSchoolUi/school/schoolHub/streams",
    "screen": "openSchoolUi/streams/streamCatalog"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📚 Потоки курсов](streamCatalog.md)

#### Ведёт в сторис

- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](../learning/myStudy.md)
- [Знакомство со школой](../school/exploreSchool.md)
