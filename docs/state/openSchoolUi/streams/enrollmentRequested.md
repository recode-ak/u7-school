<!-- dmg-core docs gen — не править -->

# Заявка в поток

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/enrollmentRequested`

Ментору потока сообщают о заявке в идущий поток: имя подавшего и название потока; «Принять» одним нажатием и ссылка на экран заявки, где её можно отклонить с причиной.

Код: `platform/ui/src/streams/decide-enrollment-request/enrollment-requested.notification.ts`, `frontend/streams/logic/src/decide-enrollment-request/enrollment-requested.ncode.ts`, `frontend/streams/chat/src/decide-enrollment-request/enrollment-requested.view.ts`

## Получатели

выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`

## Связи

- → Ведёт на экран: [📨 Заявка в поток](enrollmentRequest.md)
- → Уведомляется событием: [Подана заявка в идущий поток](../../open-school/stream/events.md#student/requested)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- → Получатели из UC: [Ментор потока](../../open-school/stream/listStreamMentors.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Состав

| Вид | Узлов |
|---|---|
| Действие уведомления | 1 |

## Действие уведомления

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="approve"></a>✅ Принять `openSchoolUi/streams/enrollmentRequested/approve` | Принимает заявку: человек начинает учиться в потоке с первого шага, ему уходит сообщение. | reply: ✅ Заявка принята — студент начал учиться. | → Перехватывает ошибку: [Заявка уже рассмотрена](../../open-school/stream/errors.md#student/STUDENT_REQUEST_NOT_PENDING)<br>→ Вызывает UC: [Принять заявку в поток](../../open-school/stream/approveEnrollmentRequest.md) |

## Свойства

- `examples`: request, noName, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |
