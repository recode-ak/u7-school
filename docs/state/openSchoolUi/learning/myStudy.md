<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/myStudy"></a>
# Моя учёба

Вид: Сторис (`story`) · id: `openSchoolUi/learning/myStudy` · поставщик: `dmg-ui`

Человек открывает свою учёбу: поток, где учится, состояние записи и прогресс модуля, список прошлых записей или «вы не записаны». Отсюда — занятие на текущем шаге (шаг занятия: отметка шагов и итог урока, проекта, программы), программа модуля для чтения, карточка потока и каталог потоков.

## Вход

- Старт: [🎓 Моя учёба](studyHub.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`study`) → [🎓 Моя учёба](studyHub.md)
- Уведомление [Занятие скоро закроется](sessionReminder.md), событие [Занятие скоро закроется](../../events.md#open-school/stream/student/sessionReminder) → [🎓 Моя учёба](studyHub.md)
- Уведомление [Занятие закрыто по таймеру](sessionTimedOut.md), событие [Занятие закрыто по таймеру](../../events.md#open-school/stream/student/sessionTimedOut) → [🎓 Моя учёба](studyHub.md)
- Уведомление [🏁 Студент прошёл программу](../streams/programFinished.md), событие [Студент прошёл программу модуля](../../events.md#open-school/stream/student/programFinished) → [📊 Прогресс студента](studyProgress.md)
- Действие [🎓 Моя учёба](../home/homeMenu.md#openSchoolUi/home/homeMenu/study) на экране [Главное меню](../home/homeMenu.md) → [🎓 Моя учёба](studyHub.md)
- Действие [⬅️ К студенту](../mentoring/studentHistory.md#openSchoolUi/mentoring/studentHistory/toStudent) на экране [📜 История шагов](../mentoring/studentHistory.md) → [📊 Прогресс студента](studyProgress.md)
- Действие [📖 Программа модуля](../streams/streamCard.md#openSchoolUi/streams/streamCard/program) на экране [Карточка потока](../streams/streamCard.md) → [📖 Программа модуля](streamProgram.md)
- Действие [📊 Прогресс](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/progress) на экране [👥 Студенты](../streams/streamStudents.md) → [📊 Прогресс студента](studyProgress.md)
- Исход сторис [Запись на поток](../streams/enrollInStream.md) → [🎓 Моя учёба](studyHub.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fprogramLesson["Урок программы"]
  n_openSchoolUi_2flearning_2fprogramProject["Проект программы"]
  n_openSchoolUi_2flearning_2fprogramStep["Шаг программы"]
  n_openSchoolUi_2flearning_2fstepDone["Шаг завершён"]
  n_openSchoolUi_2flearning_2fstreamProgram["📖 Программа модуля"]
  n_openSchoolUi_2flearning_2fstudyHub["🎓 Моя учёба"]
  n_openSchoolUi_2flearning_2fstudyProgress["📊 Прогресс студента"]
  n_openSchoolUi_2flearning_2fstudyStep["Шаг занятия"]
  n_openSchoolUi_2fmentoring_2fstudentHistory(["📜 История шагов"])
  n_openSchoolUi_2fmentoring_2fstudentOutcome(["🎯 Итог"])
  n_openSchoolUi_2fpeer_2dreview_2freviewHub(["💬 Мои отзывы"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamCatalog(["📚 Потоки курсов"])
  n_openSchoolUi_2flearning_2fprogramLesson -->|"След. урок ▶️, ◀️ Пред. урок"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramLesson -->|"Открыть шаг, ▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramLesson -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramProject -->|"Открыть урок"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramProject -->|"След. проект ▶️, ◀️ Пред. проект"| n_openSchoolUi_2flearning_2fprogramProject
  n_openSchoolUi_2flearning_2fprogramProject -->|"▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramProject -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramStep -->|"📖 К уроку"| n_openSchoolUi_2flearning_2fprogramLesson
  n_openSchoolUi_2flearning_2fprogramStep -->|"След. шаг ▶️, ◀️ Пред. шаг, ▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fprogramStep -->|"📖 К программе"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fprogramStep -->|"🎓 Моя учёба"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstepDone -->|"⏹ Завершить занятие, 🎓 Моя учёба"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstepDone -->|"▶️ Начать занятие, ▶️ Следующий урок, ▶️ Следующий проект"| n_openSchoolUi_2flearning_2fstudyStep
  n_openSchoolUi_2flearning_2fstreamProgram -->|"Открыть проект"| n_openSchoolUi_2flearning_2fprogramProject
  n_openSchoolUi_2flearning_2fstreamProgram -->|"▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fprogramStep
  n_openSchoolUi_2flearning_2fstreamProgram -->|"⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2flearning_2fstudyHub -->|"📖 Программа модуля"| n_openSchoolUi_2flearning_2fstreamProgram
  n_openSchoolUi_2flearning_2fstudyHub -->|"⏹ Завершить занятие, Открыть поток, 🗂 Мои потоки"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstudyHub -->|"📊 Мой прогресс"| n_openSchoolUi_2flearning_2fstudyProgress
  n_openSchoolUi_2flearning_2fstudyHub -->|"▶️ Продолжить занятие, ↩️ Вернуть занятие, ▶️ Начать занятие"| n_openSchoolUi_2flearning_2fstudyStep
  n_openSchoolUi_2flearning_2fstudyHub -->|"✍️ Написать отзывы"| n_openSchoolUi_2fpeer_2dreview_2freviewHub
  n_openSchoolUi_2flearning_2fstudyHub -->|"📋 Поток"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2flearning_2fstudyHub -->|"📚 Потоки"| n_openSchoolUi_2fstreams_2fstreamCatalog
  n_openSchoolUi_2flearning_2fstudyProgress -->|"⬅️ К учёбе"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstudyProgress -->|"📜 История шагов"| n_openSchoolUi_2fmentoring_2fstudentHistory
  n_openSchoolUi_2flearning_2fstudyProgress -->|"🎯 Итог"| n_openSchoolUi_2fmentoring_2fstudentOutcome
  n_openSchoolUi_2flearning_2fstudyProgress -->|"📋 Поток"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2flearning_2fstudyStep -->|"✅ Выполнено"| n_openSchoolUi_2flearning_2fstepDone
  n_openSchoolUi_2flearning_2fstudyStep -->|"⏹ Завершить занятие, 🎓 Моя учёба"| n_openSchoolUi_2flearning_2fstudyHub
  n_openSchoolUi_2flearning_2fstudyStep -->|"▶️ Начать занятие, ✅ Выполнено, ▶️ К текущему шагу"| n_openSchoolUi_2flearning_2fstudyStep
```

## Свойства

- `hint`: Открой свою учёбу
- `callers`: user
- `goal`: чтобы увидеть свою запись, её состояние и продолжить учёбу с текущего шага
- `start`: openSchoolUi/learning/studyHub

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню из хаба учёбы.",
    "exits": [
      {
        "screen": "openSchoolUi/learning/studyHub",
        "exit": "mainMenu"
      },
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
    "via": "entry",
    "from": "openSchoolBot",
    "screen": "openSchoolUi/learning/studyHub",
    "name": "study"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/learning/sessionReminder",
    "screen": "openSchoolUi/learning/studyHub",
    "event": "open-school/stream/student/sessionReminder"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/learning/sessionTimedOut",
    "screen": "openSchoolUi/learning/studyHub",
    "event": "open-school/stream/student/sessionTimedOut"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/programFinished",
    "screen": "openSchoolUi/learning/studyProgress",
    "event": "open-school/stream/student/programFinished"
  },
  {
    "via": "action",
    "from": "openSchoolUi/home/homeMenu/study",
    "screen": "openSchoolUi/learning/studyHub"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentHistory/toStudent",
    "screen": "openSchoolUi/learning/studyProgress"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/program",
    "screen": "openSchoolUi/learning/streamProgram"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/progress",
    "screen": "openSchoolUi/learning/studyProgress"
  },
  {
    "via": "redirect",
    "from": "openSchoolUi/streams/enrollInStream",
    "screen": "openSchoolUi/learning/studyHub"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Урок программы](programLesson.md)
- [Проект программы](programProject.md)
- [Шаг программы](programStep.md)
- [Шаг завершён](stepDone.md)
- [📖 Программа модуля](streamProgram.md)
- [🎓 Моя учёба](studyHub.md)
- [📊 Прогресс студента](studyProgress.md)
- [Шаг занятия](studyStep.md)

#### Ведёт в сторис

- [Прогресс студента](viewStudentProgress.md)
- [Итог студента](../mentoring/setStudentOutcome.md)
- [История шагов](../mentoring/viewStudentHistory.md)
- [Отзывы](../peer-review/writeReviews.md)
- [Каталог потоков](../streams/browseStreams.md)
- [Поток](../streams/viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Главное меню](../home/openMenu.md)
