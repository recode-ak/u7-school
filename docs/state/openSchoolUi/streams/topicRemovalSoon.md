<!-- dmg-core docs gen — не править -->

# ⏳ Тема потока скоро удалится

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/topicRemovalSoon`

За двое суток до удаления темы потока выпускнику без другого основания остаться в группе студентов напоминают выбрать «Что дальше?».

Код: `platform/ui/src/streams/manage-stream/topic-removal-soon.notification.ts`, `frontend/streams/logic/src/manage-stream/topic-removal-soon.ncode.ts`, `frontend/streams/chat/src/manage-stream/topic-removal-soon.view.ts`

## Получатели

выход UC [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `userId`

## Связи

- → Ведёт на экран: [🤔 Что дальше?](streamNext.md)
- → Уведомляется событием: [Скорое удаление темы объявлено](../../open-school/stream/events.md#stream/topicRemovalAnnounced)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- → Получатели из UC: [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: advanced, notAdvanced, noDay, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `topicRemovalDay` | string | нет | День удаления темы потока, ГГГГ-ММ-ДД, по зоне школы |
| `canChooseNext` | boolean | да | Модуль пройден: «Хочу учиться дальше» доступно |
