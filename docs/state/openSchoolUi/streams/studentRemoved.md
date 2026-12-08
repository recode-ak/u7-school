<!-- dmg-core docs gen — не править -->

# Ты снят с учёбы

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentRemoved`

Студенту сообщают, что его сняли с учёбы в потоке: по решению ментора — с просьбой написать ему, если это ошибка; за бездействие — с напоминанием, что прогресс сохранён и вернуться можно через ментора.

Код: `platform/ui/src/streams/manage-stream/student-removed.notification.ts`, `frontend/streams/logic/src/manage-stream/student-removed.ncode.ts`, `frontend/streams/chat/src/manage-stream/student-removed.view.ts`

## Получатели

выход UC [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md) (ребро `recipients`), вход: `cause` ← payload `cause`, `streamId` ← payload `streamId`, `userId` ← payload `userId`, `who` ← payload `who`; поля выхода `userId`

## Связи

- → Ведёт на экран: [Карточка потока](streamCard.md)
- → Уведомляется событием: [Студент снят с учёбы](../../open-school/stream/events.md#student/abandoned)
- → Читает UC: [Поток](../../open-school/stream/getStream.md)
- → Получатели из UC: [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: removed, otherStream, byMentor

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `byMentor` | boolean | да | Студента снял ментор по своему решению; нет — снят за бездействие |
