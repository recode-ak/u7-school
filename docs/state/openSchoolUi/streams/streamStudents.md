<!-- dmg-core docs gen — не править -->

# 👥 Студенты

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamStudents`

Студенты потока: шапка со сводкой по всему потоку и итогами, под ней один студент — значок положения и имя, место «i из N», состояние и последнее занятие, прогресс по модулю и проектам, текущий проект и урок, типичное время на шаг и категория. Листание «Пред.» и «След.» идёт по записям в порядке домена, выбывшие скрыты, пока их не показали. Видят все; «🎯 Итог» — только тому, кто управляет потоком, и не для выбывшего.

Код: `platform/ui/src/streams/view-stream-students/stream-students.screen.ts`, `frontend/streams/logic/src/view-stream-students/stream-students.scode.ts`, `frontend/streams/chat/src/view-stream-students/stream-students.view.ts`

## Связи

- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Прогресс студентов потока](../../open-school/stream/getStreamProgress.md), [Прогресс студента](../../open-school/stream/getStudentProgress.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Студенты потока](viewStreamStudents.md)
- ← Ведёт на экран: [⛔ Снять с учёбы](../mentoring/studentOutcome.md#abandon), [✅ Пройден](../mentoring/studentOutcome.md#advanced), [🟡 Пройден, но не освоен](../mentoring/studentOutcome.md#notAdvanced), [⬅️ К студенту](../mentoring/studentOutcome.md#toStudent), [❌ Не пройден](../mentoring/studentOutcome.md#unfinished), [👥 Студенты](streamCard.md#students), [⬅️ К студентам](streamCompare.md#toStudents), [След. ▶️](streamStudents.md#next), [◀️ Пред.](streamStudents.md#prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 9 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="compare"></a>📋 Сравнить всех `openSchoolUi/streams/streamStudents/compare` | Таблица всех студентов потока с сортировками. | hint: Сравнить студентов потока | → Ведёт на экран: [📋 Сравнение студентов](streamCompare.md) |
| <a id="hideLeft"></a>🙈 Скрыть выбывших `openSchoolUi/streams/streamStudents/hideLeft` | Листание без выбывших; если показан выбывший — открывается первый из остальных. | hint: Убрать выбывших из листания |  |
| <a id="history"></a>📜 История шагов `openSchoolUi/streams/streamStudents/history` | История шагов показанного студента; видна всем. | hint: Когда и какие шаги прошёл студент | → Ведёт на экран: [📜 История шагов](../mentoring/studentHistory.md) |
| <a id="next"></a>След. ▶️ `openSchoolUi/streams/streamStudents/next` | Карточка следующего студента с тем же фильтром. | hint: Показать следующего студента | → Ведёт на экран: [👥 Студенты](streamStudents.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/streams/streamStudents/prev` | Карточка предыдущего студента с тем же фильтром. | hint: Показать предыдущего студента | → Ведёт на экран: [👥 Студенты](streamStudents.md) |
| <a id="progress"></a>📊 Прогресс `openSchoolUi/streams/streamStudents/progress` | Прогресс показанного студента. | hint: Подробно о прогрессе студента | → Ведёт на экран: [📊 Прогресс студента](../learning/studyProgress.md) |
| <a id="result"></a>🎯 Итог `openSchoolUi/streams/streamStudents/result` | Поставить итог показанному студенту; только тому, кто управляет потоком, и не выбывшему. После итога открывается следующий студент. | hint: Поставить итог по модулю | → Ведёт на экран: [🎯 Итог](../mentoring/studentOutcome.md) |
| <a id="showLeft"></a>🚪 Показать выбывших `openSchoolUi/streams/streamStudents/showLeft` | Листание вместе с выбывшими; показанный студент остаётся. | hint: Посмотреть и тех, кто выбыл из потока |  |
| <a id="toStream"></a>⬅️ К потоку `openSchoolUi/streams/streamStudents/toStream` | Возврат в карточку потока. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |

## Свойства

- `hint`: Кто учится в потоке и как продвигается
- `examples`: studying, studyingGuest, awaiting, outcome, left, single, noName, longest, waiting, allLeft, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | нет | Идентификатор записи показанного студента; нет — первый по порядку |
| `showLeft` | boolean | нет | Показать выбывших студентов; нет — скрыты |
