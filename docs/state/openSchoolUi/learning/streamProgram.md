<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/streamProgram"></a>
# 📖 Программа модуля

Вид: Экран (`screen`) · id: `openSchoolUi/learning/streamProgram` · поставщик: `dmg-ui`

Проекты модуля потока списком: ментору и гостю — число уроков, студенту — статусы и прогресс. Данные — `contentSnapshot` из `GetStreamUcDef` и дерево `GetStudentProgressUcDef`; аудитория — `canManage` из `GetStreamUcDef` и запись `GetStudentInStreamUcDef`. Живому студенту — ещё «К текущему шагу», если текущий шаг дерева есть.

## Свойства

- `hint`: Что учат в этом потоке: проекты и уроки модуля
- `locals`: []
- `exits`: []
- `examples`: mentor, student, guest, empty, longTitles

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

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

- [📖 К программе](programLesson.md#openSchoolUi/learning/programLesson/toProgram)
- [📖 К программе](programProject.md#openSchoolUi/learning/programProject/toProgram)
- [📖 К программе](programStep.md#openSchoolUi/learning/programStep/toProgram)
- [📖 Программа модуля](studyHub.md#openSchoolUi/learning/studyHub/toProgram)
- [📖 Программа модуля](../streams/streamCard.md#openSchoolUi/streams/streamCard/program)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/streamProgram/openProject"></a>Открыть проект `openProject` | Открывает проект программы — уроки проекта. | hint: Выбери проект — внутри уроки; input: { projectId: string (uuid) } | → Ведёт на экран: [Проект программы](programProject.md) |
| <a id="openSchoolUi/learning/streamProgram/toCurrent"></a>▶️ К текущему шагу `toCurrent` | Текущий шаг студента по дереву прогресса — карточка шага, с которого он продолжит. | hint: Продолжить с шага, на котором остановился | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/streamProgram/toStream"></a>⬅️ К потоку `toStream` | Возврат в карточку потока — для входа по ссылке, когда пути назад нет. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](../streams/streamCard.md) |
