<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/home/openMenu"></a>
# Главное меню

Вид: Сторис (`story`) · id: `openSchoolUi/home/openMenu` · поставщик: `dmg-ui`

Человек видит приветствие и разделы школы, доступные ему по правам, и открывает нужный.

## Вход

- Старт: [Главное меню](homeMenu.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`start`) → [Главное меню](homeMenu.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fhome_2fhomeMenu
  n_openSchoolUi_2fhome_2fhomeMenu["Главное меню"]
  n_openSchoolUi_2fcourses_2fcourseCard(["Карточка курса"])
  n_openSchoolUi_2flearning_2fstudyHub(["🎓 Моя учёба"])
  n_openSchoolUi_2fmentoring_2fmentorStreams(["📋 Мои потоки"])
  n_openSchoolUi_2fschool_2fschoolHub(["Школа"])
  n_openSchoolUi_2fhome_2fhomeMenu -->|"📖 Курсы"| n_openSchoolUi_2fcourses_2fcourseCard
  n_openSchoolUi_2fhome_2fhomeMenu -->|"🎓 Моя учёба"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2fhome_2fhomeMenu -->|"🛠️ Менторинг"| n_openSchoolUi_2fmentoring_2fmentorStreams
  n_openSchoolUi_2fhome_2fhomeMenu -->|"🏫 Школа"| n_openSchoolUi_2fschool_2fschoolHub
```

## Свойства

- `hint`: Выбери раздел
- `callers`: user
- `goal`: чтобы выбрать, куда пойти дальше в школе
- `start`: openSchoolUi/home/homeMenu
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "entry",
    "from": "openSchoolBot",
    "screen": "openSchoolUi/home/homeMenu",
    "name": "start"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Главное меню](homeMenu.md)

#### Ведёт в сторис

- [Каталог курсов](../courses/browseCourses.md)
- [Моя учёба](../learning/myStudy.md)
- [Мои потоки](../mentoring/myStreams.md)
- [Знакомство со школой](../school/exploreSchool.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
