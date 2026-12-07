<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/programLesson"></a>
# Урок программы

Вид: Экран (`screen`) · id: `openSchoolUi/learning/programLesson` · поставщик: `dmg-ui`

Урок программы: шаги урока со статусами и кнопками доступных шагов, место урока в проекте и листание уроков. Данные — `contentSnapshot` из `GetStreamUcDef`, заголовки шагов — `GetStreamLessonStepsUcDef`, прогресс — `GetStudentProgressUcDef`; аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Видимость: ментор потока видит все тела шагов; студент с записью — статусы и доступные тела; остальные — только заголовки. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.

## Свойства

- `hint`: Урок модуля: его шаги по порядку и соседние уроки
- `locals`: []
- `exits`: []
- `examples`: mentor, student, guest

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `projectId` | string (uuid) | да | Идентификатор проекта |
| `lessonId` | string (uuid) | да | Идентификатор урока |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Шаги уроков потока](../../open-school/stream/getStreamLessonSteps.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)

### Входящие

#### Включает

- [Моя учёба](myStudy.md)
- [Программа модуля](viewProgram.md)

#### Ведёт на экран

- [След. урок ▶️](programLesson.md#openSchoolUi/learning/programLesson/next)
- [◀️ Пред. урок](programLesson.md#openSchoolUi/learning/programLesson/prev)
- [Открыть урок](programProject.md#openSchoolUi/learning/programProject/openLesson)
- [📖 К уроку](programStep.md#openSchoolUi/learning/programStep/toLesson)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/programLesson/next"></a>След. урок ▶️ `next` | Следующий урок проекта. | hint: Соседний урок проекта — экран остаётся тем же | → Ведёт на экран: [Урок программы](programLesson.md) |
| <a id="openSchoolUi/learning/programLesson/openStep"></a>Открыть шаг `openStep` | Открывает шаг урока — карточку с телом шага. | hint: Выбери шаг — внутри его тело; input: { stepId: string (uuid) } | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programLesson/prev"></a>◀️ Пред. урок `prev` | Предыдущий урок проекта. | hint: Соседний урок проекта — экран остаётся тем же | → Ведёт на экран: [Урок программы](programLesson.md) |
| <a id="openSchoolUi/learning/programLesson/toCurrent"></a>▶️ К текущему шагу `toCurrent` | Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит. | hint: Продолжить с шага, на котором остановился | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programLesson/toProgram"></a>📖 К программе `toProgram` | Программа модуля — проекты потока списком. | hint: К списку проектов модуля | → Ведёт на экран: [📖 Программа модуля](streamProgram.md) |
