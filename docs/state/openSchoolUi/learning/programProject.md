<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/programProject"></a>
# Проект программы

Вид: Экран (`screen`) · id: `openSchoolUi/learning/programProject` · поставщик: `dmg-ui`

Проект программы: уроки проекта со статусами или числом шагов, место проекта в модуле и листание проектов. Данные — `contentSnapshot` из `GetStreamUcDef`, дерево `GetStudentProgressUcDef`; аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Видимость: ментор потока видит все тела шагов; студент с записью — статусы и доступные тела; остальные — только заголовки. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.

## Свойства

- `hint`: Проект модуля: уроки по порядку и соседние проекты
- `locals`: []
- `exits`: []
- `examples`: mentor, student, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `projectId` | string (uuid) | да | Идентификатор проекта |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)

### Входящие

#### Включает

- [Моя учёба](myStudy.md)
- [Программа модуля](viewProgram.md)

#### Ведёт на экран

- [След. проект ▶️](programProject.md#openSchoolUi/learning/programProject/next)
- [◀️ Пред. проект](programProject.md#openSchoolUi/learning/programProject/prev)
- [Открыть проект](streamProgram.md#openSchoolUi/learning/streamProgram/openProject)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/programProject/next"></a>След. проект ▶️ `next` | Следующий проект модуля. | hint: Соседний проект модуля — экран остаётся тем же | → Ведёт на экран: [Проект программы](programProject.md) |
| <a id="openSchoolUi/learning/programProject/openLesson"></a>Открыть урок `openLesson` | Открывает урок проекта — шаги урока. | hint: Выбери урок — внутри шаги; input: { lessonId: string (uuid) } | → Ведёт на экран: [Урок программы](programLesson.md) |
| <a id="openSchoolUi/learning/programProject/prev"></a>◀️ Пред. проект `prev` | Предыдущий проект модуля. | hint: Соседний проект модуля — экран остаётся тем же | → Ведёт на экран: [Проект программы](programProject.md) |
| <a id="openSchoolUi/learning/programProject/toCurrent"></a>▶️ К текущему шагу `toCurrent` | Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит. | hint: Продолжить с шага, на котором остановился | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programProject/toProgram"></a>📖 К программе `toProgram` | Программа модуля — проекты потока списком. | hint: К списку проектов модуля | → Ведёт на экран: [📖 Программа модуля](streamProgram.md) |
