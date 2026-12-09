<!-- dmg-core docs gen — не править -->

# Тебе написали

Вид: Уведомление (`notification`) · id: `openSchoolUi/profile/profileMessageReceived`

Адресату сообщают, что ему написали через бота: имя отправителя, его достижения и текст сообщения; кнопки ведут к ответу и в профиль отправителя. Если у отправителя есть ник, добавлена ненавязчивая строка со ссылкой на личный чат. Текст — обязательное чтение; имя и достижения декоративны: отказ скрывает имя или достижение, уведомление уходит.

Код: `platform/ui/src/profile/write-message/profile-message-received.notification.ts`, `frontend/profile/logic/src/write-message/profile-message-received.ncode.ts`, `frontend/profile/chat/src/write-message/profile-message-received.view.ts`

## Получатели

из payload события, поля `toUserId`

## Связи

- → Ведёт на экран: [👤 Профиль](profile.md), [↩️ Ответить](profileReply.md)
- → Уведомляется событием: [Личное сообщение отправлено](../../open-school/messages/events.md#message/sent)
- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Прочитать личное сообщение](../../open-school/messages/getMessage.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: full, temporary, noAchievements, noName, noNick, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `person` | object (поля — в Def) | нет | Отправитель; профиль не найден — нет |  |
| `achievements` | "student" \| "mentor" \| "author"[] | да | Достижения отправителя в порядке набора; источника нет — нет вида |  |
| `text` | string | да | Текст личного сообщения (до 1000 символов) | чувствительное |
