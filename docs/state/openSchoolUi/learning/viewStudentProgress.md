<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/viewStudentProgress"></a>
# Прогресс студента

Вид: Сторис (`story`) · id: `openSchoolUi/learning/viewStudentProgress` · поставщик: `dmg-ui`

Человек смотрит, как идёт учёба студента: шаги и проекты модуля, текущий этап, темп, состояние записи, отставание и последнее занятие. Ментор потока отсюда ставит итог, историю шагов открывает любой, студент возвращается в свою учёбу, остальные идут в карточку потока.

## Вход

- Старт: [📊 Прогресс студента](studyProgress.md)
- Уведомление [🏁 Студент прошёл программу](../streams/programFinished.md), событие [Студент прошёл программу модуля](../../events.md#open-school/stream/student/programFinished) → [📊 Прогресс студента](studyProgress.md)
- Действие [📊 Мой прогресс](studyHub.md#openSchoolUi/learning/studyHub/toProgress) на экране [🎓 Моя учёба](studyHub.md) → [📊 Прогресс студента](studyProgress.md)
- Действие [⬅️ К студенту](../mentoring/studentHistory.md#openSchoolUi/mentoring/studentHistory/toStudent) на экране [📜 История шагов](../mentoring/studentHistory.md) → [📊 Прогресс студента](studyProgress.md)
- Действие [📊 Прогресс](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/progress) на экране [👥 Студенты](../streams/streamStudents.md) → [📊 Прогресс студента](studyProgress.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2flearning_2fstudyProgress
  n_openSchoolUi_2flearning_2fstudyProgress["📊 Прогресс студента"]
  n_openSchoolUi_2flearning_2fstudyHub(["🎓 Моя учёба"])
  n_openSchoolUi_2fmentoring_2fstudentHistory(["📜 История шагов"])
  n_openSchoolUi_2fmentoring_2fstudentOutcome(["🎯 Итог"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2flearning_2fstudyProgress -->|"⬅️ К учёбе"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstudyProgress -->|"📜 История шагов"| n_openSchoolUi_2fmentoring_2fstudentHistory
  n_openSchoolUi_2flearning_2fstudyProgress -->|"🎯 Итог"| n_openSchoolUi_2fmentoring_2fstudentOutcome
  n_openSchoolUi_2flearning_2fstudyProgress -->|"📋 Поток"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Как идёт учёба студента
- `callers`: user
- `goal`: чтобы увидеть, как продвигается студент, и решить, что делать дальше
- `start`: openSchoolUi/learning/studyProgress

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню с экрана прогресса.",
    "exits": [
      {
        "screen": "openSchoolUi/learning/studyProgress",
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
    "from": "openSchoolUi/streams/programFinished",
    "screen": "openSchoolUi/learning/studyProgress",
    "event": "open-school/stream/student/programFinished"
  },
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyHub/toProgress",
    "screen": "openSchoolUi/learning/studyProgress"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentHistory/toStudent",
    "screen": "openSchoolUi/learning/studyProgress"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/progress",
    "screen": "openSchoolUi/learning/studyProgress"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📊 Прогресс студента](studyProgress.md)

#### Ведёт в сторис

- [Итог студента](../mentoring/setStudentOutcome.md)
- [История шагов](../mentoring/viewStudentHistory.md)
- [Поток](../streams/viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](myStudy.md)
- [История шагов](../mentoring/viewStudentHistory.md)
- [Студенты потока](../streams/viewStreamStudents.md)
