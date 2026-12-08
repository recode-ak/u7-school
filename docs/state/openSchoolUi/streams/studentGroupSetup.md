<!-- dmg-core docs gen — не править -->

# Группу студентов нужно настроить

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentGroupSetup`

Организаторам школы сообщают, что включить в настройках группы студентов: темы (без них потоки без тем) и историю для новых участников.

Код: `platform/ui/src/streams/student-group/student-group-setup.notification.ts`, `frontend/streams/logic/src/student-group/student-group-setup.ncode.ts`, `frontend/streams/chat/src/student-group/student-group-setup.view.ts`

## Получатели

выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`

## Связи

- → Уведомляется событием: [Группу студентов нужно настроить](../../open-school/stream/events.md#group-setup/problemsFound)
- → Получатели из UC: [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: history, both

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `problems` | "notForum" \| "hiddenHistory"[] | да | Что включить: notForum — темы, hiddenHistory — историю |
