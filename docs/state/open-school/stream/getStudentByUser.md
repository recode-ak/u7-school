<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStudentByUser"></a>
# Запись студента пользователя

Вид: UC (`useCase`) · id: `open-school/stream/getStudentByUser` · поставщик: `dmg-core`

Живая запись студента пользователя, а если её нет — первая запись с исходом.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canReadActive",
  "label": "Свой пользователь или администратор",
  "denyMessage": "Недостаточно прав для чтения записи студента",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isActiveSelf",
      "label": "Сам пользователь",
      "denyMessage": "Недостаточно прав для чтения записи студента"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для чтения записи студента"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор пользователя |

### `output`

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
| `currentStepId` | string (uuid) | да | Идентификатор текущего шага |
| `steps` | object[] | да | Шаги студента |
| `steps[].stepId` | string (uuid) | да | Идентификатор шага |
| `steps[].status` | "issued" \| "completed" | да | статуса прохождения шага |
| `steps[].issuedAt` | integer | да | Время выдачи шага |
| `steps[].completedAt` | integer | нет | Время завершения шага |
| `steps[].completionSource` | "content_sync" | нет | источника завершения шага |
| `session` | object | да | Занятие студента: открытое, последнее закрытое, возврат |
| `session.open` | object | нет | Открытое занятие живой записи |
| `session.open.startedAt` | integer | да | Время начала занятия |
| `session.open.lastActionAt` | integer | да | Время последнего действия в занятии |
| `session.open.idleMinutes` | integer | да | Минут без действий до автозакрытия |
| `session.last` | object | нет | Последнее закрытое занятие с итогом |
| `session.last.startedAt` | integer | да | Время начала занятия |
| `session.last.endedAt` | integer | да | Время окончания занятия |
| `session.last.closedBy` | "self" \| "timeout" \| "program_end" \| "record_closed" \| "reconstructed" | да | Кто закрыл занятие |
| `session.last.returned` | boolean | да | занятие возвращалось после автозакрытия |
| `session.last.durationMinutes` | integer | да | Полных минут занятия |
| `session.last.steps` | integer | да | Шагов, отмеченных студентом в занятии |
| `session.last.idleMinutes` | integer | да | Снимок таймера занятия |
| `session.returnableUntil` | integer | нет | Время до которого последнее занятие можно вернуть |
| `outcome` | object | да | Категория и признаки исхода студента |
| `outcome.category` | "completed" \| "abandoned" \| "in_progress" \| "requested" \| "declined" | да | категории исхода студента |
| `outcome.signs` | "passed" \| "not_mastered" \| "unfinished" \| "never_started" \| "left_voluntarily" \| "removed_by_mentor"[] | да | Признаки исхода: завершения или ухода |
| `inProgress` | boolean | да | студент учится или только зачислен |
| `enrolled` | boolean | да | студент зачислен и ещё не начал учиться |
| `neverStarted` | boolean | да | выбывший студент не завершил ни одного шага |
| `passed` | boolean | да | студент прошёл модуль (advanced) |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)
