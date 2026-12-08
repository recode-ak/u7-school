<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/viewStreamStudents"></a>
# Студенты потока

Вид: Сторис (`story`) · id: `openSchoolUi/streams/viewStreamStudents` · поставщик: `dmg-ui`

Человек смотрит, кто учится в потоке и как продвигается: карточка студента с листанием и итогами потока, таблица сравнения с сортировками; открывает прогресс, итог и историю шагов студента или возвращается к потоку.

## Вход

- Старт: [👥 Студенты](streamStudents.md)
- Уведомление [Новый студент](studentEnrolled.md), событие [Студент зачислен](../../events.md#open-school/stream/student/enrolled) → [👥 Студенты](streamStudents.md)
- Действие [⛔ Снять с учёбы](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/abandon) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [✅ Пройден](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/advanced) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [🟡 Пройден, но не освоен](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/notAdvanced) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [⬅️ К студенту](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/toStudent) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [❌ Не пройден](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/unfinished) на экране [🎯 Итог](../mentoring/studentOutcome.md) → [👥 Студенты](streamStudents.md)
- Действие [✅ Принять](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/approve) на экране [📨 Заявка в поток](enrollmentRequest.md) → [👥 Студенты](streamStudents.md)
- Действие [❌ Отклонить](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/decline) на экране [📨 Заявка в поток](enrollmentRequest.md) → [👥 Студенты](streamStudents.md)
- Действие [👥 Студенты](streamCard.md#openSchoolUi/streams/streamCard/students) на экране [Карточка потока](streamCard.md) → [👥 Студенты](streamStudents.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamStudents
  n_openSchoolUi_2fstreams_2fstreamCompare["📋 Сравнение студентов"]
  n_openSchoolUi_2fstreams_2fstreamStudents["👥 Студенты"]
  n_openSchoolUi_2flearning_2fstudyProgress(["📊 Прогресс студента"])
  n_openSchoolUi_2fmentoring_2fstudentHistory(["📜 История шагов"])
  n_openSchoolUi_2fmentoring_2fstudentOutcome(["🎯 Итог"])
  n_openSchoolUi_2fstreams_2fenrollmentRequest(["📨 Заявка в поток"])
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamCompare -->|"⬅️ К студентам"| n_openSchoolUi_2fstreams_2fstreamStudents
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"📊 Прогресс"| n_openSchoolUi_2flearning_2fstudyProgress
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"📜 История шагов"| n_openSchoolUi_2fmentoring_2fstudentHistory
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"🎯 Итог"| n_openSchoolUi_2fmentoring_2fstudentOutcome
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"📨 Заявка"| n_openSchoolUi_2fstreams_2fenrollmentRequest
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"📋 Сравнить всех"| n_openSchoolUi_2fstreams_2fstreamCompare
  n_openSchoolUi_2fstreams_2fstreamStudents -->|"След. ▶️, ◀️ Пред., ↩️ Вернуть в поток"| n_openSchoolUi_2fstreams_2fstreamStudents
```

## Свойства

- `hint`: Узнай, как идёт учёба в потоке
- `callers`: user
- `goal`: чтобы увидеть, как продвигается поток, и найти студента, которому нужно внимание
- `start`: openSchoolUi/streams/streamStudents
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentEnrolled",
    "screen": "openSchoolUi/streams/streamStudents",
    "event": "open-school/stream/student/enrolled"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentOutcome/abandon",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentOutcome/advanced",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentOutcome/notAdvanced",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentOutcome/toStudent",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/mentoring/studentOutcome/unfinished",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/enrollmentRequest/approve",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/enrollmentRequest/decline",
    "screen": "openSchoolUi/streams/streamStudents"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/students",
    "screen": "openSchoolUi/streams/streamStudents"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📋 Сравнение студентов](streamCompare.md)
- [👥 Студенты](streamStudents.md)

#### Ведёт в сторис

- [Прогресс студента](../learning/viewStudentProgress.md)
- [Итог студента](../mentoring/setStudentOutcome.md)
- [История шагов](../mentoring/viewStudentHistory.md)
- [Заявка в поток](decideEnrollmentRequest.md)
- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Итог студента](../mentoring/setStudentOutcome.md)
- [Заявка в поток](decideEnrollmentRequest.md)
- [Поток](viewStream.md)
