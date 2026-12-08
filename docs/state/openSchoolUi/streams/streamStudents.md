<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamStudents"></a>
# 👥 Студенты

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamStudents` · поставщик: `dmg-ui`

Студенты потока: шапка со сводкой по всему потоку и итогами, под ней один студент — значок положения и имя, место «i из N», состояние и последнее занятие, прогресс по модулю и проектам, текущий проект и урок, типичное время на шаг и категория. Листание «Пред.» и «След.» идёт по записям в порядке домена, выбывшие скрыты, пока их не показали. Видят все; «🎯 Итог» — только тому, кто управляет потоком, и не для выбывшего.

## Свойства

- `hint`: Кто учится в потоке и как продвигается
- `locals`: []
- `exits`: []
- `examples`: studying, studyingGuest, awaiting, outcome, left, leftClosed, single, noName, longest, waiting, allLeft, requests, requestsCeiling, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | нет | Идентификатор записи показанного студента; нет — первый по порядку |
| `showLeft` | boolean | нет | Показать выбывших студентов; нет — скрыты |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Нельзя вернуть студента: он не выбывал](../../errors.md#open-school/stream/student/STUDENT_NOT_ABANDONED)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Прогресс студентов потока](../../open-school/stream/getStreamProgress.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)
- [Заявки в поток](../../open-school/stream/listEnrollmentRequests.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Студенты потока](viewStreamStudents.md)

#### Ведёт на экран

- [⛔ Снять с учёбы](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/abandon)
- [✅ Пройден](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/advanced)
- [🟡 Пройден, но не освоен](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/notAdvanced)
- [⬅️ К студенту](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/toStudent)
- [❌ Не пройден](../mentoring/studentOutcome.md#openSchoolUi/mentoring/studentOutcome/unfinished)
- [✅ Принять](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/approve)
- [❌ Отклонить](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/decline)
- [👥 Студенты](streamCard.md#openSchoolUi/streams/streamCard/students)
- [⬅️ К студентам](streamCompare.md#openSchoolUi/streams/streamCompare/toStudents)
- [След. ▶️](streamStudents.md#openSchoolUi/streams/streamStudents/next)
- [◀️ Пред.](streamStudents.md#openSchoolUi/streams/streamStudents/prev)
- [↩️ Вернуть в поток](streamStudents.md#openSchoolUi/streams/streamStudents/reinstate)

#### Ведёт на экран

- [Новый студент](studentEnrolled.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 11 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamStudents/compare"></a>📋 Сравнить всех `compare` | Таблица всех студентов потока с сортировками. | hint: Сравнить студентов потока | → Ведёт на экран: [📋 Сравнение студентов](streamCompare.md) |
| <a id="openSchoolUi/streams/streamStudents/hideLeft"></a>🙈 Скрыть выбывших `hideLeft` | Листание без выбывших; если показан выбывший — открывается первый из остальных. | hint: Убрать выбывших из листания |  |
| <a id="openSchoolUi/streams/streamStudents/history"></a>📜 История шагов `history` | История шагов показанного студента; видна всем. | hint: Когда и какие шаги прошёл студент | → Ведёт на экран: [📜 История шагов](../mentoring/studentHistory.md) |
| <a id="openSchoolUi/streams/streamStudents/next"></a>След. ▶️ `next` | Карточка следующего студента с тем же фильтром. | hint: Показать следующего студента | → Ведёт на экран: [👥 Студенты](streamStudents.md) |
| <a id="openSchoolUi/streams/streamStudents/openRequest"></a>📨 Заявка `openRequest` | Открывает экран заявки в идущий поток из строки блока «Заявки»; блок и кнопки видит только тот, кто управляет потоком. | hint: Открой заявку — там «Принять» и «Отклонить»; input: { studentId: string (uuid) } | → Ведёт на экран: [📨 Заявка в поток](enrollmentRequest.md) |
| <a id="openSchoolUi/streams/streamStudents/prev"></a>◀️ Пред. `prev` | Карточка предыдущего студента с тем же фильтром. | hint: Показать предыдущего студента | → Ведёт на экран: [👥 Студенты](streamStudents.md) |
| <a id="openSchoolUi/streams/streamStudents/progress"></a>📊 Прогресс `progress` | Прогресс показанного студента. | hint: Подробно о прогрессе студента | → Ведёт на экран: [📊 Прогресс студента](../learning/studyProgress.md) |
| <a id="openSchoolUi/streams/streamStudents/reinstate"></a>↩️ Вернуть в поток `reinstate` | Возвращает показанного выбывшего студента в идущий поток: он снова учится с прежним прогрессом и получает сообщение; только тому, кто управляет потоком, пока поток идёт. После возврата — карточка того же студента. | hint: Вернуть выбывшего студента в поток | → Вызывает UC: [Вернуть студента в поток](../../open-school/stream/reinstateStudent.md)<br>→ Ведёт на экран: [👥 Студенты](streamStudents.md) |
| <a id="openSchoolUi/streams/streamStudents/result"></a>🎯 Итог `result` | Поставить итог показанному студенту; только тому, кто управляет потоком, и не выбывшему. После итога открывается следующий студент. | hint: Поставить итог по модулю | → Ведёт на экран: [🎯 Итог](../mentoring/studentOutcome.md) |
| <a id="openSchoolUi/streams/streamStudents/showLeft"></a>🚪 Показать выбывших `showLeft` | Листание вместе с выбывшими; показанный студент остаётся. | hint: Посмотреть и тех, кто выбыл из потока |  |
| <a id="openSchoolUi/streams/streamStudents/toStream"></a>⬅️ К потоку `toStream` | Возврат в карточку потока. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
