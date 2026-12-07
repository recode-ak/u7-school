<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamProgress"></a>
# Прогресс студентов потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamProgress` · поставщик: `dmg-core` · открыт человеку

Студенты потока с положением (отстаёт, ждёт итога, завершил, ушёл), прогрессом по программе и отставанием, в порядке внимания ментора, и сводка по ним. Список публичен.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `summary` | object | да | Сводка по студентам потока |
| `summary.total` | integer | да | Студентов в потоке |
| `summary.studying` | integer | да | Учащихся, включая ждущих итога |
| `summary.left` | integer | да | Ушедших из потока |
| `summary.passed` | integer | да | Прошедших модуль |
| `summary.notMastered` | integer | да | Прошедших, но не освоивших модуль |
| `summary.unfinished` | integer | да | Не прошедших модуль |
| `summary.awaitingOutcome` | integer | да | Прошедших программу и ждущих итога |
| `students` | object[] | да | Студенты потока: критично отстающие, ждущие итога, отстающие, идущие по графику, затем завершившие и ушедшие; внутри — по убыванию прогресса |
| `students[].studentId` | string (uuid) | да | Идентификатор записи студента |
| `students[].userId` | string (uuid) | да | Идентификатор студента |
| `students[].standing` | "critical" \| "awaiting_outcome" \| "lagging" \| "on_track" \| "passed" \| "not_mastered" \| "unfinished" \| "left" | да | положения студента в списке потока |
| `students[].progress` | object | да | Прогресс по шагам программы |
| `students[].progress.completed` | integer | да | завершённых |
| `students[].progress.total` | integer | да | всего |
| `students[].progress.percent` | integer | да | процент завершённых |
| `students[].lag` | object | да | Отставание как есть: у ждущего итога остаётся, хотя положение — awaiting_outcome |
| `students[].lag.lagLevel` | "critical" \| "lagging" \| "on_track" | да | уровня отставания |
| `students[].lag.hoursSinceLastActivity` | number | да | Часов с последней активности |
| `students[].lag.hasActivity` | boolean | да | Была ли активность; false — часы 0 не означают «только что» |
| `students[].lag.lagReason` | "pause" \| "pace" | нет | Причина отставания; задана только при lagLevel = lagging |
| `students[].medianTimeMinutes` | number | нет | Медиана минут на шаг; пусто — шагов со временем нет |
| `students[].dominantCategory` | object | нет | Преобладающая категория времени на шаг; пусто — нет |
| `students[].dominantCategory.emoji` | string | да | Значок категории |
| `students[].dominantCategory.name` | string | да | Название категории |
| `students[].dominantCategory.count` | integer | да | шагов в категории |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [📋 Сравнение студентов](../../openSchoolUi/streams/streamCompare.md)
- [👥 Студенты](../../openSchoolUi/streams/streamStudents.md)
