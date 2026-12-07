<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/mentoring/viewStudentHistory"></a>
# История шагов

Вид: Сторис (`story`) · id: `openSchoolUi/mentoring/viewStudentHistory` · поставщик: `dmg-ui`

Человек смотрит, когда и какие шаги выдавались студенту и когда он их прошёл; история публична, как прогресс.

## Вход

- Старт: [📜 История шагов](studentHistory.md)
- Действие [📜 История шагов](../learning/studyProgress.md#openSchoolUi/learning/studyProgress/history) на экране [📊 Прогресс студента](../learning/studyProgress.md) → [📜 История шагов](studentHistory.md)
- Действие [📜 История шагов](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/history) на экране [👥 Студенты](../streams/streamStudents.md) → [📜 История шагов](studentHistory.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fmentoring_2fstudentHistory
  n_openSchoolUi_2fmentoring_2fstudentHistory["📜 История шагов"]
  n_openSchoolUi_2flearning_2fstudyProgress(["📊 Прогресс студента"])
  n_openSchoolUi_2fmentoring_2fstudentHistory -->|"⬅️ К студенту"| n_openSchoolUi_2flearning_2fstudyProgress
```

## Свойства

- `hint`: Когда и какие шаги прошёл студент
- `callers`: user
- `goal`: чтобы увидеть, как студент продвигался шаг за шагом
- `start`: openSchoolUi/mentoring/studentHistory
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyProgress/history",
    "screen": "openSchoolUi/mentoring/studentHistory"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/history",
    "screen": "openSchoolUi/mentoring/studentHistory"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📜 История шагов](studentHistory.md)

#### Ведёт в сторис

- [Прогресс студента](../learning/viewStudentProgress.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](../learning/myStudy.md)
- [Прогресс студента](../learning/viewStudentProgress.md)
- [Студенты потока](../streams/viewStreamStudents.md)
