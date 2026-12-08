<!-- dmg-core docs gen — не править -->

# Участник без основания

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentGroupOutsider`

Организаторам школы сообщают, что в группу студентов вошёл участник без основания: имя и ник из профиля, либо только факт входа; ссылка на список таких участников.

Код: `platform/ui/src/streams/student-group/student-group-outsider.notification.ts`, `frontend/streams/logic/src/student-group/student-group-outsider.ncode.ts`, `frontend/streams/chat/src/student-group/student-group-outsider.view.ts`

## Получатели

выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`

## Связи

- → Ведёт на экран: [Участники без основания](groupOutsiders.md)
- → Уведомляется событием: [Посторонний в группе студентов](../../open-school/stream/events.md#group-participant/outsiderJoined)
- → Читает UC: [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- → Получатели из UC: [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: outsider, noNick, noProfile, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `name` | string | нет | Имя человека; профиль не заведён — поля нет |
| `nick` | string | нет | Ник человека; нет в профиле — поля нет |
