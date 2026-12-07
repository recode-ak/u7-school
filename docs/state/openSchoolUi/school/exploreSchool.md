<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/school/exploreSchool"></a>
# Знакомство со школой

Вид: Сторис (`story`) · id: `openSchoolUi/school/exploreSchool` · поставщик: `dmg-ui`

Человек смотрит визитную карточку школы, её контакты и отзывы о менторах.

## Вход

- Старт: [Школа](schoolHub.md)
- Действие [🏫 Школа](../home/homeMenu.md#openSchoolUi/home/homeMenu/school) на экране [Главное меню](../home/homeMenu.md) → [Школа](schoolHub.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fschool_2fschoolHub
  n_openSchoolUi_2fschool_2fschoolCommunity["Сообщество школы"]
  n_openSchoolUi_2fschool_2fschoolHub["Школа"]
  n_openSchoolUi_2fschool_2fschoolInfo["О школе"]
  n_openSchoolUi_2fschool_2fschoolReviews["Отзывы о школе"]
  n_openSchoolUi_2fstreams_2fstreamCatalog(["📚 Потоки курсов"])
  n_openSchoolUi_2fschool_2fschoolHub -->|"👥 Сообщество"| n_openSchoolUi_2fschool_2fschoolCommunity
  n_openSchoolUi_2fschool_2fschoolHub -->|"ℹ️ Инфо"| n_openSchoolUi_2fschool_2fschoolInfo
  n_openSchoolUi_2fschool_2fschoolHub -->|"💬 Отзывы"| n_openSchoolUi_2fschool_2fschoolReviews
  n_openSchoolUi_2fschool_2fschoolHub -->|"📚 Потоки"| n_openSchoolUi_2fstreams_2fstreamCatalog
```

## Свойства

- `hint`: Кто мы, где учим и что говорят выпускники
- `callers`: user
- `goal`: чтобы узнать школу и решить, где учиться
- `start`: openSchoolUi/school/schoolHub

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню.",
    "exits": [
      {
        "screen": "openSchoolUi/school/schoolHub",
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
    "from": "openSchoolUi/home/homeMenu/school",
    "screen": "openSchoolUi/school/schoolHub"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Сообщество школы](schoolCommunity.md)
- [Школа](schoolHub.md)
- [О школе](schoolInfo.md)
- [Отзывы о школе](schoolReviews.md)

#### Ведёт в сторис

- [Каталог потоков](../streams/browseStreams.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Главное меню](../home/openMenu.md)
