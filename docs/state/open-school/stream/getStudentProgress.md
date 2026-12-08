<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStudentProgress"></a>
# Прогресс студента

Вид: UC (`useCase`) · id: `open-school/stream/getStudentProgress` · поставщик: `dmg-core` · открыт человеку

Запись студента и расчёты прогресса по программе потока: модуль, проекты, карточка, дерево навигации, шаг и урок. Прогресс студентов публичен (решение Нурболата 2026-11-28).

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentId` | string (uuid) | да | Идентификатор записи студента |
| `stepId` | string (uuid) | нет | Шаг, для которого нужны позиция и прогресс урока |
| `lessonId` | string (uuid) | нет | Урок, шаги которого нужны |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `student` | object | да | Студент потока: запись, исход и ответы вопросов агрегата |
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
| `progress` | object | нет | Расчёты по снимку контента потока |
| `progress.module` | object | да | Прогресс по шагам модуля |
| `progress.module.completed` | integer | да | завершённых |
| `progress.module.total` | integer | да | всего |
| `progress.module.percent` | integer | да | процент завершённых |
| `progress.projects` | object | да | Прогресс по проектам модуля |
| `progress.projects.completed` | integer | да | завершённых |
| `progress.projects.total` | integer | да | всего |
| `progress.projects.percent` | integer | да | процент завершённых |
| `progress.awaitsOutcome` | boolean | да | Программа пройдена, итога нет — запись ждёт решения ментора |
| `progress.card` | object | да | Карточка студента |
| `progress.card.moduleProgress` | object | да | Прогресс студента |
| `progress.card.currentProject` | object | нет | Текущий проект студента |
| `progress.card.currentLesson` | object | нет | Текущий урок студента |
| `progress.card.medianTimeMinutes` | number \| null | да | Медиана минут на шаг; null — завершённых шагов нет |
| `progress.card.timeCategories` | object[] | да | Шаги по категориям времени |
| `progress.card.hoursSinceLastActivity` | number | да | Часов с последней активности |
| `progress.card.lagLevel` | "critical" \| "lagging" \| "on_track" | да | уровня отставания |
| `progress.card.lagReason` | "pause" \| "pace" | нет | Причина отставания; задана только при lagLevel = lagging |
| `progress.card.hasActivity` | boolean | да | Была ли активность; false — часы 0 не означают «только что» |
| `progress.card.sessions` | object | да | Занятия студента: число и доля незакрытых |
| `progress.tree` | object | да | Дерево навигации студента по модулю |
| `progress.tree.projects` | object[] | да | Проекты модуля |
| `progress.step` | object | нет | Шаг, заданный в запросе |
| `progress.step.position` | object | нет | Позиция шага в программе; шага нет — пусто |
| `progress.step.lessonProgress` | object | да | Прогресс в уроке этого шага |
| `progress.lesson` | object | нет | Шаги урока для показа студенту |
| `progress.lesson.lessonTitle` | string | да | Заголовок урока |
| `progress.lesson.lessonIndex` | integer | да | урока в проекте (с 1) |
| `progress.lesson.projectTitle` | string | да | Заголовок проекта |
| `progress.lesson.projectIndex` | integer | да | проекта в модуле (с 1) |
| `progress.lesson.steps` | object[] | да | Шаги урока |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Читает UC

- [Урок программы](../../openSchoolUi/learning/programLesson.md)
- [Проект программы](../../openSchoolUi/learning/programProject.md)
- [Шаг программы](../../openSchoolUi/learning/programStep.md)
- [Шаг завершён](../../openSchoolUi/learning/stepDone.md)
- [📖 Программа модуля](../../openSchoolUi/learning/streamProgram.md)
- [🎓 Моя учёба](../../openSchoolUi/learning/studyHub.md)
- [📊 Прогресс студента](../../openSchoolUi/learning/studyProgress.md)
- [Шаг занятия](../../openSchoolUi/learning/studyStep.md)
- [📜 История шагов](../../openSchoolUi/mentoring/studentHistory.md)
- [🎯 Итог](../../openSchoolUi/mentoring/studentOutcome.md)
- [👥 Студенты](../../openSchoolUi/streams/streamStudents.md)
- [Возврат в поток](../../openSchoolUi/streams/studentReinstated.md)
