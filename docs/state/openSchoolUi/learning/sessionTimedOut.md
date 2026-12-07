<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/learning/sessionTimedOut"></a>
# Занятие закрыто по таймеру

Вид: Уведомление (`notification`) · id: `openSchoolUi/learning/sessionTimedOut` · поставщик: `dmg-ui`

Студенту сообщают, что занятие закрыто по бездействию, и сколько времени его можно вернуть.

## Кому и когда
- Событие: [Занятие закрыто по таймеру](../../events.md#open-school/stream/student/sessionTimedOut)
- Получатели: из payload события, поля `userId`
- Экран: [🎓 Моя учёба](studyHub.md)

## Свойства

- `examples`: default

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
| `durationMinutes` | integer | да | Полных минут занятия |
| `steps` | integer | да | Шагов, отмеченных студентом в занятии |
| `idleMinutes` | integer | да | Минут без действий до автозакрытия |
| `returnMinutes` | integer | да | Минут после автозакрытия, в течение которых занятие можно вернуть |

## Связи

### Исходящие

#### Ведёт на экран

- [🎓 Моя учёба](studyHub.md)

#### Уведомляется событием

- [Занятие закрыто по таймеру](../../events.md#open-school/stream/student/sessionTimedOut)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

## Состав

| Вид | Узлов |
|---|---|
| Действие уведомления | 1 |

## Действие уведомления

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/learning/sessionTimedOut/return"></a>↩️ Я занимался — вернуть `return` | Студент возвращает занятие, закрытое по таймеру, пока не прошёл срок возврата. | reply: ↩️ Занятие возвращено: перерыв засчитан. Таймер начался заново. | → Перехватывает ошибку: [Возвращать нечего: занятие не было закрыто по таймеру.](../../errors.md#open-school/stream/student/STUDENT_NOTHING_TO_RETURN), [Вернуть занятие уже нельзя: прошло больше 3 часов. Начни новое — «🎓 Моя учёба».](../../errors.md#open-school/stream/student/STUDENT_RETURN_EXPIRED), [Ты уже начал новое занятие — прошлое вернуть нельзя.](../../errors.md#open-school/stream/student/STUDENT_SESSION_SUPERSEDED), [Учёба в этом потоке уже закончена — шаг отметить нельзя.](../../errors.md#open-school/stream/student/STUDENT_STUDY_CLOSED)<br>→ Вызывает UC: [Вернуть занятие](../../open-school/stream/returnSession.md) |
