<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/sessionReminder"></a>
# Занятие скоро закроется

Вид: Уведомление (`notification`) · id: `openSchoolUi/learning/sessionReminder` · поставщик: `dmg-ui`

Студенту напоминают, что занятие закроется через столько-то минут без действий.

## Кому и когда
- Событие: [Занятие скоро закроется](../../events.md#open-school/stream/student/sessionReminder)
- Получатели: из payload события, поля `userId`
- Экран: [🎓 Моя учёба](studyHub.md)

## Свойства

- `examples`: at20, at10

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `minutesLeft` | integer | да | Минут до автозакрытия занятия |

## Связи

### Исходящие

#### Ведёт на экран

- [🎓 Моя учёба](studyHub.md)

#### Уведомляется событием

- [Занятие скоро закроется](../../events.md#open-school/stream/student/sessionReminder)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

## Состав

| Вид | Узлов |
|---|---|
| Действие уведомления | 2 |

## Действие уведомления

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/sessionReminder/continue"></a>▶️ Продолжаю `continue` | Студент подтверждает, что занимается: занятие продолжается, таймер начинается заново. | reply: ▶️ Занятие продолжается. Таймер начался заново. | → Перехватывает ошибку: [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN), [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)<br>→ Вызывает UC: [Продолжить занятие](../../open-school/stream/continueSession.md) |
| <a id="openSchoolUi/learning/sessionReminder/end"></a>⏹ Завершить занятие `end` | Студент закрывает занятие сам и получает его итог. | reply: ⏹ Занятие завершено. Итог — в «🎓 Моя учёба». | → Перехватывает ошибку: [Занятие уже закрыто. Начни новое в разделе «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_SESSION_NOT_OPEN), [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)<br>→ Вызывает UC: [Закончить занятие](../../open-school/stream/endSession.md) |
