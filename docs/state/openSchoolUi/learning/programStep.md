<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/programStep"></a>
# Шаг программы

Вид: Экран (`screen`) · id: `openSchoolUi/learning/programStep` · поставщик: `dmg-ui`

Шаг программы для чтения: крошки до урока, место шага в уроке, листание шагов и тело — текст, код или файл, а студенту — статус и полоса урока. Данные — `contentSnapshot` из `GetStreamUcDef`, прогресс — `GetStudentProgressUcDef`, тело — `GetStreamStepUcDef` (только ментору и студенту на доступном шаге); аудитория — `canManage` и запись `GetStudentInStreamUcDef`. Состояние карточки выбирает аудитория и запись: ментор потока — тело без статуса; студент с записью в потоке — шаг закрыт деревом или не из снимка → данных нет; шаг пройден → статус «Пройден» и полоса урока; шаг текущий и запись жива → статус «В процессе» и полоса; текущий шаг другой и запись жива → «К текущему шагу»; запись закрыта → только чтение; гость и посторонний — данных нет. Кнопки: «Пред. шаг» и «След. шаг» по месту и «К уроку» — всем, у кого есть шаг, на текущем шаге так же; о занятии кнопок нет — его начинают и ведут в «Моей учёбе» (`studyHub`, `studyStep`); законченное («программа пройдена», «запись закрыта», «остановился») — ещё «Моя учёба»; «К программе» — только когда шага нет.

## Свойства

- `hint`: Шаг урока: его тело, место в уроке и соседние шаги
- `locals`: []
- `exits`: []
- `examples`: mentor, student, completed, finished, closed, stopped, code, file, emptyBody, longText, longCode, longLines, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `projectId` | string (uuid) | да | Идентификатор проекта |
| `lessonId` | string (uuid) | да | Идентификатор урока |
| `stepId` | string (uuid) | да | Идентификатор шага |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Шаг потока](../../open-school/stream/getStreamStep.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)

### Входящие

#### Включает

- [Моя учёба](myStudy.md)
- [Программа модуля](viewProgram.md)

#### Ведёт на экран

- [Открыть шаг](programLesson.md#openSchoolUi/learning/programLesson/openStep)
- [▶️ К текущему шагу](programLesson.md#openSchoolUi/learning/programLesson/toCurrent)
- [▶️ К текущему шагу](programProject.md#openSchoolUi/learning/programProject/toCurrent)
- [След. шаг ▶️](programStep.md#openSchoolUi/learning/programStep/next)
- [◀️ Пред. шаг](programStep.md#openSchoolUi/learning/programStep/prev)
- [▶️ К текущему шагу](programStep.md#openSchoolUi/learning/programStep/toCurrent)
- [▶️ К текущему шагу](streamProgram.md#openSchoolUi/learning/streamProgram/toCurrent)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 6 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/programStep/next"></a>След. шаг ▶️ `next` | Следующий открытый шаг урока. | hint: Соседний шаг урока — экран остаётся тем же | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programStep/prev"></a>◀️ Пред. шаг `prev` | Предыдущий шаг урока. | hint: Соседний шаг урока — экран остаётся тем же | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programStep/toCurrent"></a>▶️ К текущему шагу `toCurrent` | Текущий шаг студента по дереву прогресса — карточка шага программы, с которого он продолжит. | hint: Продолжить с шага, на котором остановился | → Ведёт на экран: [Шаг программы](programStep.md) |
| <a id="openSchoolUi/learning/programStep/toLesson"></a>📖 К уроку `toLesson` | Урок шага — шаги урока со статусами. | hint: К шагам этого урока | → Ведёт на экран: [Урок программы](programLesson.md) |
| <a id="openSchoolUi/learning/programStep/toProgram"></a>📖 К программе `toProgram` | Программа модуля — проекты потока списком. | hint: К списку проектов модуля | → Ведёт на экран: [📖 Программа модуля](streamProgram.md) |
| <a id="openSchoolUi/learning/programStep/toStudy"></a>🎓 Моя учёба `toStudy` | Хаб учёбы своей записи. | hint: К учёбе: занятие, программа и прогресс | → Ведёт на экран: [🎓 Моя учёба](studyHub.md) |
