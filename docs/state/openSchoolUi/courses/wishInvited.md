<!-- dmg-core docs gen — не править -->

# Открылся набор

Вид: Уведомление (`notification`) · id: `openSchoolUi/courses/wishInvited`

Желающему сообщают, что открыт набор на поток по цели его желания.

Код: `platform/ui/src/courses/answer-invite/wish-invited.notification.ts`, `frontend/courses/logic/src/answer-invite/wish-invited.ncode.ts`, `frontend/courses/chat/src/answer-invite/wish-invited.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [Приглашение на поток](streamInvite.md)
- → Уведомляется событием: [Желающий приглашён на поток](../../open-school/wish/events.md#wish/invited)
- → Читает UC: [Курс](../../open-school/course/getCourse.md), [Модуль](../../open-school/course/getModule.md), [Поток](../../open-school/stream/getStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: course, module

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `kind` | "course" \| "module" | да | Вид цели желания — курс или модуль |
| `title` | string | да | Название курса или модуля цели |
| `stream` | string | да | Название потока |
