<!-- dmg-core docs gen — не править -->

# Тебя приняли в группу

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinApproved`

Человеку, чью заявку в группу студентов принял организатор, сообщают об этом и дают ссылку на группу; одобренному по основанию уведомление не уходит.

Код: `platform/ui/src/streams/decide-group-join/group-join-approved.notification.ts`, `frontend/streams/logic/src/decide-group-join/group-join-approved.ncode.ts`, `frontend/streams/chat/src/decide-group-join/group-join-approved.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Уведомляется событием: [Заявка на вход одобрена](../../open-school/stream/events.md#group-participant/joinApproved)
- → Читает UC: [Ссылка в группу студентов](../../open-school/stream/getGroupInvite.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: withLink, noLink

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `inviteUrl` | string | нет | Ссылка школы в группу студентов с заявкой; нет — кнопки «Войти в группу» нет |
