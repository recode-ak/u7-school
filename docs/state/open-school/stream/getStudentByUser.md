<!-- dmg-core docs gen — не править -->

# Запись студента пользователя

Вид: UC (`useCase`) · id: `open-school/stream/getStudentByUser`

Живая запись студента пользователя, а если её нет — первая запись с исходом.

Код: `platform/domain/src/stream/student/uc/get-student-by-user.uc.ts`, `backend/stream/src/student/uc/get-student-by-user.uc.ts`

## Связи

- → Отказывает ошибкой: [Студент не найден](errors.md#student/STUDENT_NOT_FOUND)
- → Работает с агрегатом: [Студент](student.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: `canReadActive` — Свой пользователь или администратор: `isActiveSelf` — Сам пользователь или `isAdmin` — Администратор; отказ: «Недостаточно прав для чтения записи студента»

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
| `declineReason` | string | нет | Причина отклонения заявки: ставит ментор потока при отказе |
| `abandonDetails` | object (поля — в Def) | нет | Детали ухода студента |
| `completionDetails` | object (поля — в Def) | нет | Детали завершения модуля потока |
| `completedAt` | integer | нет | Время завершения модуля |
| `currentStepId` | string (uuid) | да | Идентификатор текущего шага |
| `steps` | object[] (поля — в Def) | да | Шаги студента |
| `session` | object (поля — в Def) | да | Занятие студента: открытое, последнее закрытое, возврат |
| `outcome` | object (поля — в Def) | да | Категория и признаки исхода студента |
| `inProgress` | boolean | да | студент учится или только зачислен |
| `enrolled` | boolean | да | студент зачислен и ещё не начал учиться |
| `neverStarted` | boolean | да | выбывший студент не завершил ни одного шага |
| `passed` | boolean | да | студент прошёл модуль (advanced) |
