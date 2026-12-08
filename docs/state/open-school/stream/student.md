<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/student"></a>
# Студент

Вид: Агрегат (`aggregate`) · id: `open-school/stream/student` · поставщик: `dmg-core`

Участие пользователя в потоке: зачисление или заявка в идущий поток, прохождение шагов модуля и исход (пройден, пройден, но не освоен, не пройден или ушёл).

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
| `activeSince` | integer | нет | Время начала учёбы после одобрения заявки или возврата |
| `status` | "enrolled" \| "active" \| "abandoned" \| "advanced" \| "not_advanced" \| "unfinished" \| "requested" \| "declined" | да | Статус студента: зачислен, учится, ушёл, исход модуля (пройден; пройден, но не освоен; не пройден), заявка в идущий поток или отклонённая заявка |
| `declineReason` | string | нет | Причина отклонения заявки: ставит ментор или администратор при отказе |
| `abandonDetails` | object | нет | Детали ухода студента |
| `abandonDetails.who` | "self" \| "mentor" | да | инициатора ухода |
| `abandonDetails.cause` | "voluntary" \| "inactivity" \| "by_mentor" | да | причины ухода |
| `completionDetails` | object | нет | Детали завершения модуля потока |
| `completionDetails.nextPreference` | "wants_next" \| "wants_repeat" \| "undecided" | да | пожелания о следующем шаге обучения |
| `completedAt` | integer | нет | Время завершения модуля |
| `alumniReview` | object | нет | Решение организатора о выпускнике |
| `alumniReview.decision` | "kept" \| "removed" | да | решения о выпускнике |
| `alumniReview.at` | integer | да | Время принятия решения |
| `currentStepId` | string (uuid) | да | Идентификатор текущего шага |
| `steps` | object[] | да | Шаги студента |
| `steps[].stepId` | string (uuid) | да | Идентификатор шага |
| `steps[].status` | "issued" \| "completed" | да | статуса прохождения шага |
| `steps[].issuedAt` | integer | да | Время выдачи шага |
| `steps[].completedAt` | integer | нет | Время завершения шага |
| `steps[].completionSource` | "content_sync" | нет | источника завершения шага |
| `notices` | object[] | нет | Маркеры уведомлений о бездействии |
| `notices[].kind` | "inactivity_warn_student" \| "inactivity_warn_mentor" | да | вида уведомления о бездействии |
| `notices[].sentAt` | integer | да | Время последней отправки уведомления |
| `studySessions` | object[] | нет | Занятия студента по времени начала; открытым бывает только последнее |
| `studySessions[].startedAt` | integer | да | Время начала занятия |
| `studySessions[].lastActionAt` | integer | да | Время последнего действия в занятии |
| `studySessions[].endedAt` | integer | нет | Время окончания занятия |
| `studySessions[].closedBy` | "self" \| "timeout" \| "program_end" \| "record_closed" \| "reconstructed" | нет | Кто закрыл занятие: сам студент, таймер, конец программы, исход записи или восстановление |
| `studySessions[].returned` | boolean | нет | занятие возвращено после закрытия по таймеру |
| `studySessions[].idleMinutes` | integer | да | Минут без действий до автозакрытия (снимок при старте) |
| `studySessions[].remindersSent` | integer | нет | Отправлено напоминаний перед автозакрытием: 1 — первое, 2 — второе (в том числе при пропуске первого) |

### `statuses`

```json
{
  "enrolled": {
    "label": "Зачислен"
  },
  "active": {
    "label": "Учится"
  },
  "abandoned": {
    "label": "Ушёл"
  },
  "advanced": {
    "label": "Пройден"
  },
  "not_advanced": {
    "label": "Пройден, но не освоен"
  },
  "unfinished": {
    "label": "Не пройден"
  },
  "requested": {
    "label": "Заявка"
  },
  "declined": {
    "label": "Заявка отклонена"
  }
}
```

### `transitions`

```json
{
  "approve": {
    "from": [
      "requested"
    ],
    "to": "active",
    "rejects": {
      "enrolled": "STUDENT_REQUEST_NOT_PENDING",
      "active": "STUDENT_REQUEST_NOT_PENDING",
      "abandoned": "STUDENT_REQUEST_NOT_PENDING",
      "advanced": "STUDENT_REQUEST_NOT_PENDING",
      "not_advanced": "STUDENT_REQUEST_NOT_PENDING",
      "unfinished": "STUDENT_REQUEST_NOT_PENDING",
      "declined": "STUDENT_REQUEST_NOT_PENDING"
    }
  },
  "decline": {
    "from": [
      "requested"
    ],
    "to": "declined",
    "rejects": {
      "enrolled": "STUDENT_REQUEST_NOT_PENDING",
      "active": "STUDENT_REQUEST_NOT_PENDING",
      "abandoned": "STUDENT_REQUEST_NOT_PENDING",
      "advanced": "STUDENT_REQUEST_NOT_PENDING",
      "not_advanced": "STUDENT_REQUEST_NOT_PENDING",
      "unfinished": "STUDENT_REQUEST_NOT_PENDING",
      "declined": "STUDENT_REQUEST_NOT_PENDING"
    }
  },
  "activate": {
    "from": [
      "enrolled"
    ],
    "to": "active",
    "rejects": {
      "active": "STUDENT_NOT_ENROLLED",
      "abandoned": "STUDENT_NOT_ENROLLED",
      "advanced": "STUDENT_NOT_ENROLLED",
      "not_advanced": "STUDENT_NOT_ENROLLED",
      "unfinished": "STUDENT_NOT_ENROLLED",
      "requested": "STUDENT_NOT_ENROLLED",
      "declined": "STUDENT_NOT_ENROLLED"
    }
  },
  "drop": {
    "from": [
      "enrolled",
      "active"
    ],
    "to": "abandoned",
    "rejects": {
      "abandoned": "STUDENT_NOT_STUDYING",
      "advanced": "STUDENT_NOT_STUDYING",
      "not_advanced": "STUDENT_NOT_STUDYING",
      "unfinished": "STUDENT_NOT_STUDYING",
      "requested": "STUDENT_NOT_STUDYING",
      "declined": "STUDENT_NOT_STUDYING"
    }
  },
  "abandon": {
    "from": [
      "enrolled",
      "active"
    ],
    "to": "abandoned",
    "rejects": {
      "abandoned": "STUDENT_NOT_STUDYING",
      "advanced": "STUDENT_NOT_STUDYING",
      "not_advanced": "STUDENT_NOT_STUDYING",
      "unfinished": "STUDENT_NOT_STUDYING",
      "requested": "STUDENT_NOT_STUDYING",
      "declined": "STUDENT_NOT_STUDYING"
    }
  },
  "reinstate": {
    "from": [
      "abandoned"
    ],
    "to": "active",
    "rejects": {
      "enrolled": "STUDENT_NOT_ABANDONED",
      "active": "STUDENT_NOT_ABANDONED",
      "advanced": "STUDENT_NOT_ABANDONED",
      "not_advanced": "STUDENT_NOT_ABANDONED",
      "unfinished": "STUDENT_NOT_ABANDONED",
      "requested": "STUDENT_NOT_ABANDONED",
      "declined": "STUDENT_NOT_ABANDONED"
    }
  },
  "advance": {
    "from": [
      "active",
      "advanced",
      "not_advanced",
      "unfinished"
    ],
    "to": "advanced",
    "rejects": {
      "enrolled": "STUDENT_NOT_COMPLETABLE",
      "abandoned": "STUDENT_NOT_COMPLETABLE",
      "requested": "STUDENT_NOT_COMPLETABLE",
      "declined": "STUDENT_NOT_COMPLETABLE"
    }
  },
  "notAdvance": {
    "from": [
      "active",
      "advanced",
      "not_advanced",
      "unfinished"
    ],
    "to": "not_advanced",
    "rejects": {
      "enrolled": "STUDENT_NOT_COMPLETABLE",
      "abandoned": "STUDENT_NOT_COMPLETABLE",
      "requested": "STUDENT_NOT_COMPLETABLE",
      "declined": "STUDENT_NOT_COMPLETABLE"
    }
  },
  "markUnfinished": {
    "from": [
      "active",
      "advanced",
      "not_advanced",
      "unfinished"
    ],
    "to": "unfinished",
    "rejects": {
      "enrolled": "STUDENT_NOT_COMPLETABLE",
      "abandoned": "STUDENT_NOT_COMPLETABLE",
      "requested": "STUDENT_NOT_COMPLETABLE",
      "declined": "STUDENT_NOT_COMPLETABLE"
    }
  }
}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Принять уход из группы студентов](acceptGroupLeave.md)
- [Принять заявку в поток](approveEnrollmentRequest.md)
- [Завершить шаг](completeStep.md)
- [Указать исход студента](completeStudent.md)
- [Продолжить занятие](continueSession.md)
- [Отклонить заявку в поток](declineEnrollmentRequest.md)
- [Убрать выпускников из группы](dismissAlumni.md)
- [Выйти из потока](dropStudent.md)
- [Закончить занятие](endSession.md)
- [Записаться на поток](enrollStudent.md)
- [Живая запись студента](getActiveStudent.md)
- [Запись студента пользователя](getStudentByUser.md)
- [История шагов студента](getStudentHistory.md)
- [Запись студента в потоке](getStudentInStream.md)
- [Дни без активности студента](getStudentInactivity.md)
- [Прогресс студента](getStudentProgress.md)
- [Мониторинг бездействующих студентов](index.md#open-school/stream/inactivitySweep)
- [Оставить выпускников в группе](keepAlumni.md)
- [Пересмотр выпускников](listAlumniReview.md)
- [Заявки в поток](listEnrollmentRequests.md)
- [Кого исключить из группы студентов](listGroupExclusions.md)
- [Мои записи](listOwnStudents.md)
- [Снять студента с учёбы](markAbandoned.md)
- [Вернуть студента в поток](reinstateStudent.md)
- [Вернуть занятие](returnSession.md)
- [Мониторинг занятий](index.md#open-school/stream/sessionSweep)
- [Выбрать, что дальше](setNextPreference.md)
- [Начать занятие](startSession.md)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 10 |
| [Событие](../../events.md#open-school/stream) | 17 |
| [Ошибка](../../errors.md#open-school/stream) | 29 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/stream/student/attemptsAvailable"></a>Попытки не исчерпаны `attemptsAvailable` | После трёх неверных слов подряд запись закрывается на время; смена кодового слова потока блокировку снимает. |  | → Отказывает ошибкой: [Слишком много неверных слов](../../errors.md#open-school/stream/student/STUDENT_TOO_MANY_ATTEMPTS)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/noPendingRequest"></a>Нет ждущей заявки в поток `noPendingRequest` | Повторно подать заявку в поток нельзя, пока ментор не решил по прежней. |  | → Отказывает ошибкой: [Заявка уже подана — ментор ещё не решил](../../errors.md#open-school/stream/student/STUDENT_REQUEST_PENDING)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/notFinishedThisStream"></a>Не проходил этот поток `notFinishedThisStream` | Записаться в поток нельзя, если пользователь его уже прошёл (любой исход модуля). |  | → Отказывает ошибкой: [Ты уже прошёл этот поток — записаться в него снова нельзя](../../errors.md#open-school/stream/student/STUDENT_FINISHED_THIS_STREAM)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/notLeftThisStream"></a>Не выбывал из этого потока `notLeftThisStream` | Записаться в поток нельзя, если пользователь из него уже выбыл: вернуть может только ментор. |  | → Отказывает ошибкой: [Ты уже был в этом потоке — вернуться можно через ментора](../../errors.md#open-school/stream/student/STUDENT_LEFT_THIS_STREAM)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/notStreamMentor"></a>Не ментор потока `notStreamMentor` | Ментор потока не записывается в него студентом. |  | → Отказывает ошибкой: [Вы ведёте этот поток — записаться в него студентом нельзя](../../errors.md#open-school/stream/student/STUDENT_MENTOR_CANNOT_ENROLL)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/notStudyingElsewhere"></a>Нет живой записи студента `notStudyingElsewhere` | Зачислить, принять заявку или вернуть выбывшего можно, только если пользователь сейчас не учится и не зачислен ни в одном потоке. |  | → Отказывает ошибкой: [Вы уже проходите обучение в другом потоке](../../errors.md#open-school/stream/student/STUDENT_ALREADY_STUDYING)<br>← Проверяет правило: [Принять заявку в поток](approveEnrollmentRequest.md), [Записаться на поток](enrollStudent.md), [Вернуть студента в поток](reinstateStudent.md) |
| <a id="open-school/stream/student/prerequisitePassed"></a>Предыдущий модуль пройден `prerequisitePassed` | Зачислить на модуль можно, только если пройден предыдущий модуль курса (если он есть). |  | → Отказывает ошибкой: [Сначала пройдите предыдущий модуль](../../errors.md#open-school/stream/student/STUDENT_PREREQUISITE_NOT_PASSED)<br>← Проверяет правило: [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/streamHasSteps"></a>В потоке есть шаги `streamHasSteps` | Зачислить можно только в поток, в снимке контента которого есть шаг. |  | → Отказывает ошибкой: [В потоке нет доступных шагов](../../errors.md#open-school/stream/student/STUDENT_NO_STEPS)<br>← Проверяет правило: [Принять заявку в поток](approveEnrollmentRequest.md), [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/streamOpen"></a>Поток открыт `streamOpen` | Записаться можно в поток в наборе или идущий: в наборе — зачисление, в идущем — заявка ментору. |  | → Отказывает ошибкой: [Набор на поток закрыт.](../../errors.md#open-school/stream/student/STUDENT_ENROLLMENT_CLOSED)<br>← Проверяет правило: [Принять заявку в поток](approveEnrollmentRequest.md), [Записаться на поток](enrollStudent.md) |
| <a id="open-school/stream/student/streamRunning"></a>Поток идёт `streamRunning` | Вернуть выбывшего студента можно только в идущий поток: не в наборе, не в завершённый и не в архивный. |  | → Отказывает ошибкой: [Вернуть студента можно, пока поток идёт](../../errors.md#open-school/stream/student/STUDENT_RETURN_CLOSED)<br>← Проверяет правило: [Вернуть студента в поток](reinstateStudent.md) |
