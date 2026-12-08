<!-- dmg-core docs gen — не править -->

# Принять заявку в поток

Вид: UC (`useCase`) · id: `open-school/stream/approveEnrollmentRequest` · открыт человеку

Принимает заявку в идущий поток: человек начинает учиться с первого шага программы потока; нельзя, если поток уже завершён или человек учится в другом потоке.

Код: `platform/domain/src/stream/student/uc/approve-enrollment-request.uc.ts`, `backend/stream/src/student/uc/approve-enrollment-request.uc.ts`

## Связи

- → Проверяет правило: [Нет живой записи студента](student.md#notStudyingElsewhere), [В потоке есть шаги](student.md#streamHasSteps), [Поток открыт](student.md#streamOpen)
- → Публикует: [Заявка в идущий поток принята](events.md#student/requestApproved)
- → Отказывает ошибкой: [Поток не найден](errors.md#stream/STREAM_NOT_FOUND), [Ты уже учишься в другом потоке](errors.md#student/STUDENT_ALREADY_STUDYING), [Набор на поток закрыт.](errors.md#student/STUDENT_ENROLLMENT_CLOSED), [Студент не найден](errors.md#student/STUDENT_NOT_FOUND), [В потоке нет доступных шагов](errors.md#student/STUDENT_NO_STEPS), [Заявка уже рассмотрена](errors.md#student/STUDENT_REQUEST_NOT_PENDING)
- → Работает с агрегатом: [Студент](student.md)
- ← Вызывает UC: [✅ Принять](../../openSchoolUi/streams/enrollmentRequest.md#approve), [✅ Принять](../../openSchoolUi/streams/enrollmentRequested.md#approve)

## Свойства

- `type`: command
- `callers`: user
- `policy`: `canDecideRequest` — Ментор потока: `isStreamMentor` — Ментор потока; отказ: «Недостаточно прав для решения по заявке»

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи-заявки |

### `output`

_Полей нет._
