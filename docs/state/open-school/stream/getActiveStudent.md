<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getActiveStudent"></a>
# Живая запись студента

Вид: UC (`useCase`) · id: `open-school/stream/getActiveStudent` · поставщик: `dmg-core` · открыт человеку

Первая живая запись студента пользователя и поток этой записи; записи нет — пусто.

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
| `student` | object | нет | Живая запись студента |
| `student.uuid` | string (uuid) | да | Идентификатор сущности |
| `student.createdAt` | integer | да | Время создания |
| `student.updatedAt` | integer | да | Время изменения |
| `student.version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `student.streamId` | string (uuid) | да | Идентификатор потока |
| `student.userId` | string (uuid) | да | Идентификатор пользователя |
| `student.enrolledAt` | integer | да | Время зачисления |
| `student.activeSince` | integer | нет | Время начала учёбы после одобрения заявки или возврата |
| `student.status` | "enrolled" \| "active" \| "abandoned" \| "advanced" \| "not_advanced" \| "unfinished" \| "requested" \| "declined" | да | Статус студента: зачислен, учится, ушёл, исход модуля (пройден; пройден, но не освоен; не пройден), заявка в идущий поток или отклонённая заявка |
| `student.declineReason` | string | нет | Причина отклонения заявки: ставит ментор или администратор при отказе |
| `student.abandonDetails` | object | нет | Детали ухода студента |
| `student.abandonDetails.who` | "self" \| "mentor" | да | инициатора ухода |
| `student.abandonDetails.cause` | "voluntary" \| "inactivity" \| "by_mentor" | да | причины ухода |
| `student.completionDetails` | object | нет | Детали завершения модуля потока |
| `student.completionDetails.nextPreference` | "wants_next" \| "wants_repeat" \| "undecided" | да | пожелания о следующем шаге обучения |
| `student.completedAt` | integer | нет | Время завершения модуля |
| `student.currentStepId` | string (uuid) | да | Идентификатор текущего шага |
| `student.steps` | object[] | да | Шаги студента |
| `student.steps[].stepId` | string (uuid) | да | Идентификатор шага |
| `student.steps[].status` | "issued" \| "completed" | да | статуса прохождения шага |
| `student.steps[].issuedAt` | integer | да | Время выдачи шага |
| `student.steps[].completedAt` | integer | нет | Время завершения шага |
| `student.steps[].completionSource` | "content_sync" | нет | источника завершения шага |
| `student.session` | object | да | Занятие студента: открытое, последнее закрытое, возврат |
| `student.session.open` | object | нет | Открытое занятие живой записи |
| `student.session.last` | object | нет | Последнее закрытое занятие с итогом |
| `student.session.returnableUntil` | integer | нет | Время до которого последнее занятие можно вернуть |
| `student.outcome` | object | да | Категория и признаки исхода студента |
| `student.outcome.category` | "completed" \| "abandoned" \| "in_progress" \| "requested" \| "declined" | да | категории исхода студента |
| `student.outcome.signs` | "passed" \| "not_mastered" \| "unfinished" \| "never_started" \| "left_voluntarily" \| "removed_by_mentor"[] | да | Признаки исхода: завершения или ухода |
| `student.inProgress` | boolean | да | студент учится или только зачислен |
| `student.enrolled` | boolean | да | студент зачислен и ещё не начал учиться |
| `student.neverStarted` | boolean | да | выбывший студент не завершил ни одного шага |
| `student.passed` | boolean | да | студент прошёл модуль (advanced) |
| `stream` | object | нет | Поток живой записи |
| `stream.uuid` | string (uuid) | да | Идентификатор сущности |
| `stream.createdAt` | integer | да | Время создания |
| `stream.updatedAt` | integer | да | Время изменения |
| `stream.version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `stream.schoolId` | string (uuid) | да | Идентификатор школы |
| `stream.mentorId` | string (uuid) | да | Идентификатор ментора потока |
| `stream.moduleId` | string (uuid) | да | Идентификатор модуля потока |
| `stream.title` | string | да | Заголовок потока |
| `stream.description` | string | да | Описание потока |
| `stream.startDate` | integer | да | Время начала потока |
| `stream.venue` | string | нет | Место встречи потока: адрес или ссылка; нет — не указано |
| `stream.status` | "enrollment" \| "active" \| "completed" \| "archived" | да | Статус потока: набор, идёт, завершён, в архиве |
| `stream.goal` | string | нет | Цель обучения |
| `stream.result` | string | нет | Результат обучения |
| `stream.rules` | string | нет | Правила прохождения |
| `stream.additional` | string | нет | Дополнительные материалы |
| `stream.targetAudience` | string | нет | Целевая аудитория |
| `stream.completedAt` | integer | нет | Время завершения потока |
| `stream.enrollmentKeyChangedAt` | integer | нет | Время последней смены кодового слова |
| `stream.contentSnapshot` | object[] | да | Снимок контента модуля на момент создания потока |
| `stream.contentSnapshot[].projectId` | string (uuid) | да | Идентификатор проекта |
| `stream.contentSnapshot[].projectTitle` | string | да | Заголовок проекта |
| `stream.contentSnapshot[].lessons` | object[] | да | Уроки проекта по порядку |
| `stream.requiresEnrollmentKey` | boolean | да | Для зачисления нужно кодовое слово |

## Связи

### Исходящие

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
- [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md)
- [✅ Запись прошла](../../openSchoolUi/streams/streamEnrolled.md)
