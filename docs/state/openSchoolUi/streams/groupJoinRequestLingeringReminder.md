<!-- dmg-core docs gen — не править -->

# Заявка в группу ждёт 3 дня

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinRequestLingeringReminder`

Организаторам школы напоминают о заявке человека без основания войти в группу студентов, которая ждёт решения дольше срока: имя и ник из профиля, либо только факт; ссылка на экран решения. Один раз на заявку.

Код: `platform/ui/src/streams/student-group/group-join-request-lingering-reminder.notification.ts`, `frontend/streams/logic/src/student-group/group-join-request-lingering-reminder.ncode.ts`, `frontend/streams/chat/src/student-group/group-join-request-lingering-reminder.view.ts`

## Получатели

выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`

## Связи

- → Ведёт на экран: [Заявка в группу студентов](groupRequest.md)
- → Уведомляется событием: [Заявка в группу ждёт дольше срока](../../open-school/stream/events.md#group-participant/joinRequestLingered)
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
