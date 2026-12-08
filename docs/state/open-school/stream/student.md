<!-- dmg-core docs gen — не править -->

# Студент

Вид: Агрегат (`aggregate`) · id: `open-school/stream/student`

Участие пользователя в потоке: зачисление, прохождение шагов модуля и исход (пройден, пройден, но не освоен, не пройден или ушёл).

Код: `platform/domain/src/stream/student/student.ar.ts`

## Связи

- ← Работает с агрегатом: [Принять уход из группы студентов](acceptGroupLeave.md), [Завершить шаг](completeStep.md), [Указать исход студента](completeStudent.md), [Продолжить занятие](continueSession.md), [Убрать выпускников из группы](dismissAlumni.md), [Выйти из потока](dropStudent.md), [Закончить занятие](endSession.md), [Записаться на поток](enrollStudent.md), [Живая запись студента](getActiveStudent.md), [Запись студента пользователя](getStudentByUser.md), [История шагов студента](getStudentHistory.md), [Запись студента в потоке](getStudentInStream.md), [Дни без активности студента](getStudentInactivity.md), [Прогресс студента](getStudentProgress.md), [Мониторинг бездействующих студентов](index.md#inactivitySweep), [Оставить выпускников в группе](keepAlumni.md), [Пересмотр выпускников](listAlumniReview.md), [Кого исключить из группы студентов](listGroupExclusions.md), [Мои записи](listOwnStudents.md), [Снять студента с учёбы](markAbandoned.md), [Вернуть занятие](returnSession.md), [Мониторинг занятий](index.md#sessionSweep), [Выбрать, что дальше](setNextPreference.md), [Начать занятие](startSession.md)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 6 |
| [Событие](events.md) | 13 |
| [Ошибка](errors.md) | 23 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="attemptsAvailable"></a>Попытки не исчерпаны `open-school/stream/student/attemptsAvailable` | После трёх неверных слов подряд запись закрывается на время; смена кодового слова потока блокировку снимает. |  | → Отказывает ошибкой: [Слишком много неверных слов](errors.md#student/STUDENT_TOO_MANY_ATTEMPTS)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="notStreamMentor"></a>Не ментор потока `open-school/stream/student/notStreamMentor` | Ментор потока не записывается в него студентом. |  | → Отказывает ошибкой: [Вы ведёте этот поток — записаться в него студентом нельзя](errors.md#student/STUDENT_MENTOR_CANNOT_ENROLL)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="notStudyingElsewhere"></a>Нет живой записи студента `open-school/stream/student/notStudyingElsewhere` | Зачислить можно, только если пользователь сейчас не учится и не зачислен ни в одном потоке. |  | → Отказывает ошибкой: [Вы уже проходите обучение в другом потоке](errors.md#student/STUDENT_ALREADY_STUDYING)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="prerequisitePassed"></a>Предыдущий модуль пройден `open-school/stream/student/prerequisitePassed` | Зачислить на модуль можно, только если пройден предыдущий модуль курса (если он есть). |  | → Отказывает ошибкой: [Сначала пройдите предыдущий модуль](errors.md#student/STUDENT_PREREQUISITE_NOT_PASSED)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="streamEnrolling"></a>Поток в наборе `open-school/stream/student/streamEnrolling` | Зачислить можно только в поток, который находится в наборе. |  | → Отказывает ошибкой: [Набор на поток закрыт.](errors.md#student/STUDENT_ENROLLMENT_CLOSED)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="streamHasSteps"></a>В потоке есть шаги `open-school/stream/student/streamHasSteps` | Зачислить можно только в поток, в снимке контента которого есть шаг. |  | → Отказывает ошибкой: [В потоке нет доступных шагов](errors.md#student/STUDENT_NO_STEPS)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `streamId` | string (uuid) | да | Идентификатор потока |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `enrolledAt` | integer | да | Время зачисления |
| `status` | "enrolled" \| "active" \| "abandoned" \| "advanced" \| "not_advanced" \| "unfinished" | да | Статус студента: зачислен, учится, ушёл или исход модуля (пройден; пройден, но не освоен; не пройден) |
| `abandonDetails` | object (поля — в Def) | нет | Детали ухода студента |
| `completionDetails` | object (поля — в Def) | нет | Детали завершения модуля потока |
| `completedAt` | integer | нет | Время завершения модуля |
| `alumniReview` | object (поля — в Def) | нет | Решение организатора о выпускнике |
| `currentStepId` | string (uuid) | да | Идентификатор текущего шага |
| `steps` | object[] (поля — в Def) | да | Шаги студента |
| `notices` | object[] (поля — в Def) | нет | Маркеры уведомлений о бездействии |
| `studySessions` | object[] (поля — в Def) | нет | Занятия студента по времени начала; открытым бывает только последнее |

### `statuses`

```json
{"enrolled":{"label":"Зачислен"},"active":{"label":"Учится"},"abandoned":{"label":"Ушёл"},"advanced":{"label":"Пройден"},"not_advanced":{"label":"Пройден, но не освоен"},"unfinished":{"label":"Не пройден"}}
```

### `transitions`

```json
{"activate":{"from":["enrolled"],"to":"active","rejects":{"active":"STUDENT_NOT_ENROLLED","abandoned":"STUDENT_NOT_ENROLLED","advanced":"STUDENT_NOT_ENROLLED","not_advanced":"STUDENT_NOT_ENROLLED","unfinished":"STUDENT_NOT_ENROLLED"}},"drop":{"from":["enrolled","active"],"to":"abandoned","rejects":{"abandoned":"STUDENT_NOT_STUDYING","advanced":"STUDENT_NOT_STUDYING","not_advanced":"STUDENT_NOT_STUDYING","unfinished":"STUDENT_NOT_STUDYING"}},"abandon":{"from":["enrolled","active"],"to":"abandoned","rejects":{"abandoned":"STUDENT_NOT_STUDYING","advanced":"STUDENT_NOT_STUDYING","not_advanced":"STUDENT_NOT_STUDYING","unfinished":"STUDENT_NOT_STUDYING"}},"advance":{"from":["active","advanced","not_advanced","unfinished"],"to":"advanced","rejects":{"enrolled":"STUDENT_NOT_COMPLETABLE","abandoned":"STUDENT_NOT_COMPLETABLE"}},"notAdvance":{"from":["active","advanced","not_advanced","unfinished"],"to":"not_advanced","rejects":{"enrolled":"STUDENT_NOT_COMPLETABLE","abandoned":"STUDENT_NOT_COMPLETABLE"}},"markUnfinished":{"from":["active","advanced","not_advanced","unfinished"],"to":"unfinished","rejects":{"enrolled":"STUDENT_NOT_COMPLETABLE","abandoned":"STUDENT_NOT_COMPLETABLE"}}}
```
