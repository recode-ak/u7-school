<!-- dmg-core docs gen — не править -->

# Заявка в группу студентов

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinRequest`

Организаторам школы сообщают о заявке человека без основания войти в группу студентов: имя и ник из профиля, либо только факт заявки; ссылка на экран решения.

Код: `platform/ui/src/streams/student-group/group-join-request.notification.ts`, `frontend/streams/logic/src/student-group/group-join-request.ncode.ts`, `frontend/streams/chat/src/student-group/group-join-request.view.ts`

## Получатели

выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`

## Связи

- → Ведёт на экран: [Заявка в группу студентов](groupRequest.md)
- → Уведомляется событием: [Заявка на вход в группу студентов](../../open-school/stream/events.md#group-participant/joinRequested)
- → Читает UC: [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- → Получатели из UC: [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: request, noNick, noProfile, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `name` | string | нет | Имя человека; профиль не заведён — поля нет |
| `nick` | string | нет | Ник человека; нет в профиле — поля нет |
