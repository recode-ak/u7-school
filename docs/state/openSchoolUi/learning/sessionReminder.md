<!-- dmg-core docs gen — не править -->

# Занятие скоро закроется

Вид: Уведомление (`notification`) · id: `openSchoolUi/learning/sessionReminder`

Студенту напоминают, что занятие закроется через столько-то минут без действий.

Код: `platform/ui/src/learning/my-study/session-reminder.notification.ts`, `frontend/learning/logic/src/my-study/session-reminder.ncode.ts`, `frontend/learning/chat/src/my-study/session-reminder.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [🎓 Моя учёба](studyHub.md)
- → Уведомляется событием: [Занятие скоро закроется](../../open-school/stream/events.md#student/sessionReminder)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Состав

| Вид | Узлов |
|---|---|
| Действие уведомления | 2 |

## Действие уведомления

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="continue"></a>▶️ Продолжаю `openSchoolUi/learning/sessionReminder/continue` | Студент подтверждает, что занимается: занятие продолжается, таймер начинается заново. | reply: ▶️ Занятие продолжается. Таймер начался заново. | → Перехватывает ошибку: [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../open-school/stream/errors.md#student/STUDENT_SESSION_NOT_OPEN), [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../open-school/stream/errors.md#student/STUDENT_STUDY_CLOSED)<br>→ Вызывает UC: [Продолжить занятие](../../open-school/stream/continueSession.md) |
| <a id="end"></a>⏹ Завершить занятие `openSchoolUi/learning/sessionReminder/end` | Студент закрывает занятие сам и получает его итог. | reply: ⏹ Занятие завершено. Итог — в «🎓 Моя учёба». | → Перехватывает ошибку: [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../open-school/stream/errors.md#student/STUDENT_SESSION_NOT_OPEN), [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../open-school/stream/errors.md#student/STUDENT_STUDY_CLOSED)<br>→ Вызывает UC: [Закончить занятие](../../open-school/stream/endSession.md) |

## Свойства

- `examples`: at20, at10

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `minutesLeft` | integer | да | Минут до автозакрытия занятия |
