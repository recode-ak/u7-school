<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollmentRequested"></a>
# Заявка в поток

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/enrollmentRequested` · поставщик: `dmg-ui`

Ментору потока сообщают о заявке в идущий поток: имя подавшего и название потока; «Принять» одним нажатием и ссылка на экран заявки, где её можно отклонить с причиной.

## Кому и когда
- Событие: [Подана заявка в идущий поток](../../events.md#open-school/stream/student/requested)
- Получатели: выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`
- Экран: [📨 Заявка в поток](enrollmentRequest.md)

## Свойства

- `examples`: request, noName, long, markdown

### `recipients`

```json
{
  "from": "query",
  "input": {
    "streamId": "streamId"
  },
  "fields": [
    "mentorId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |

## Связи

### Исходящие

#### Ведёт на экран

- [📨 Заявка в поток](enrollmentRequest.md)

#### Уведомляется событием

- [Подана заявка в идущий поток](../../events.md#open-school/stream/student/requested)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Ментор потока](../../open-school/stream/listStreamMentors.md)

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
| <a id="openSchoolUi/streams/enrollmentRequested/approve"></a>✅ Принять `approve` | Принимает заявку: человек начинает учиться в потоке с первого шага, ему уходит сообщение. | reply: ✅ Заявка принята — студент начал учиться. | → Перехватывает ошибку: [Заявка уже рассмотрена](../../errors.md#open-school/stream/student/STUDENT_REQUEST_NOT_PENDING)<br>→ Вызывает UC: [Принять заявку в поток](../../open-school/stream/approveEnrollmentRequest.md) |
