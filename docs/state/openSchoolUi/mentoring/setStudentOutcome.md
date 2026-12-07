<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/mentoring/setStudentOutcome"></a>
# Итог студента

Вид: Сторис (`story`) · id: `openSchoolUi/mentoring/setStudentOutcome` · поставщик: `dmg-ui`

Ментор потока ставит студенту итог по модулю, меняет его или снимает студента с учёбы; каждое решение подтверждается, студент получает сообщение.

## Вход

- Старт: [🎯 Итог](studentOutcome.md)
- Действие [🎯 Итог](../learning/studyProgress.md#openSchoolUi/learning/studyProgress/result) на экране [📊 Прогресс студента](../learning/studyProgress.md) → [🎯 Итог](studentOutcome.md)
- Действие [🎯 Итог](../streams/streamStudents.md#openSchoolUi/streams/streamStudents/result) на экране [👥 Студенты](../streams/streamStudents.md) → [🎯 Итог](studentOutcome.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fmentoring_2fstudentOutcome
  n_openSchoolUi_2fmentoring_2fstudentOutcome["🎯 Итог"]
  n_openSchoolUi_2fstreams_2fstreamStudents(["👥 Студенты"])
  n_openSchoolUi_2fmentoring_2fstudentOutcome -->|"⛔ Снять с учёбы, ✅ Пройден, 🟡 Пройден, но не освоен, ⬅️ К студенту, ❌ Не пройден"| n_openSchoolUi_2fstreams_2fstreamStudents
```

## Свойства

- `hint`: Поставь итог по модулю или сними студента с учёбы
- `callers`: user
- `goal`: чтобы зафиксировать результат студента, а студент о нём узнал
- `start`: openSchoolUi/mentoring/studentOutcome
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "action",
    "from": "openSchoolUi/learning/studyProgress/result",
    "screen": "openSchoolUi/mentoring/studentOutcome"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/result",
    "screen": "openSchoolUi/mentoring/studentOutcome"
  }
]
```

## Связи

### Исходящие

#### Включает

- [🎯 Итог](studentOutcome.md)

#### Ведёт в сторис

- [Студенты потока](../streams/viewStreamStudents.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Моя учёба](../learning/myStudy.md)
- [Прогресс студента](../learning/viewStudentProgress.md)
- [Студенты потока](../streams/viewStreamStudents.md)
