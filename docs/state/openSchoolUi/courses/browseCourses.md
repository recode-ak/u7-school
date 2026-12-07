<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/browseCourses"></a>
# Каталог курсов

Вид: Сторис (`story`) · id: `openSchoolUi/courses/browseCourses` · поставщик: `dmg-ui`

Человек смотрит курсы школы и их уровни: этапы, модули, проекты и уроки; на карточке курса выражает желание пройти.

## Вход

- Старт: [Карточка курса](courseCard.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`courses`) → [Карточка курса](courseCard.md)
- Действие [📖 Курсы](../home/homeMenu.md#openSchoolUi/home/homeMenu/courses) на экране [Главное меню](../home/homeMenu.md) → [Карточка курса](courseCard.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fcourses_2fcourseCard
  n_openSchoolUi_2fcourses_2fcourseCard["Карточка курса"]
  n_openSchoolUi_2fcourses_2flessonCard["Карточка урока"]
  n_openSchoolUi_2fcourses_2fmoduleCard["Карточка модуля"]
  n_openSchoolUi_2fcourses_2fprojectCard["Карточка проекта"]
  n_openSchoolUi_2fcourses_2fstageCard["Карточка этапа"]
  n_openSchoolUi_2fcourses_2fcourseWish(["Желание пройти курс"])
  n_openSchoolUi_2fquestionnaire_2fquestionnaire(["Анкета"])
  n_openSchoolUi_2fcourses_2fcourseCard -->|"След. курс ▶️, ◀️ Пред. курс"| n_openSchoolUi_2fcourses_2fcourseCard
  n_openSchoolUi_2fcourses_2fcourseCard -->|"🎯 Моё желание, 🎓 Хочу пройти курс"| n_openSchoolUi_2fcourses_2fcourseWish
  n_openSchoolUi_2fcourses_2fcourseCard -->|"Открыть модуль"| n_openSchoolUi_2fcourses_2fmoduleCard
  n_openSchoolUi_2fcourses_2fcourseCard -->|"Открыть этап"| n_openSchoolUi_2fcourses_2fstageCard
  n_openSchoolUi_2fcourses_2fcourseCard -->|"🎓 Хочу пройти курс"| n_openSchoolUi_2fquestionnaire_2fquestionnaire
  n_openSchoolUi_2fcourses_2flessonCard -->|"След. урок ▶️, ◀️ Пред. урок"| n_openSchoolUi_2fcourses_2flessonCard
  n_openSchoolUi_2fcourses_2fmoduleCard -->|"След. модуль ▶️, ◀️ Пред. модуль"| n_openSchoolUi_2fcourses_2fmoduleCard
  n_openSchoolUi_2fcourses_2fmoduleCard -->|"Открыть проект"| n_openSchoolUi_2fcourses_2fprojectCard
  n_openSchoolUi_2fcourses_2fprojectCard -->|"Открыть урок"| n_openSchoolUi_2fcourses_2flessonCard
  n_openSchoolUi_2fcourses_2fprojectCard -->|"След. проект ▶️, ◀️ Пред. проект"| n_openSchoolUi_2fcourses_2fprojectCard
  n_openSchoolUi_2fcourses_2fstageCard -->|"Открыть модуль"| n_openSchoolUi_2fcourses_2fmoduleCard
  n_openSchoolUi_2fcourses_2fstageCard -->|"След. этап ▶️, ◀️ Пред. этап"| n_openSchoolUi_2fcourses_2fstageCard
```

## Свойства

- `hint`: Смотри, чему учат на курсах, и запишись на подходящий
- `callers`: user
- `goal`: чтобы выбрать курс и увидеть, чему в нём учат
- `start`: openSchoolUi/courses/courseCard

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню.",
    "exits": [
      {
        "screen": "openSchoolUi/courses/courseCard",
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
    "via": "entry",
    "from": "openSchoolBot",
    "screen": "openSchoolUi/courses/courseCard",
    "name": "courses"
  },
  {
    "via": "action",
    "from": "openSchoolUi/home/homeMenu/courses",
    "screen": "openSchoolUi/courses/courseCard"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Карточка курса](courseCard.md)
- [Карточка урока](lessonCard.md)
- [Карточка модуля](moduleCard.md)
- [Карточка проекта](projectCard.md)
- [Карточка этапа](stageCard.md)

#### Ведёт в сторис

- [Желание пройти курс](wishCourse.md)
- [Заполнение анкеты](../questionnaire/fillQuestionnaire.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Главное меню](../home/openMenu.md)
