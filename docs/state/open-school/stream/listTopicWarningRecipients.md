<!-- dmg-core docs gen — не править -->

# Кому предупреждение о завершении потока

Вид: UC (`useCase`) · id: `open-school/stream/listTopicWarningRecipients`

Выпускники потока, которые потеряют основание остаться в группе студентов после удаления темы: и при живой теме, и без неё; выбравшие «дальше/повторить» — нет.

Код: `platform/domain/src/stream/stream/uc/list-topic-warning-recipients.uc.ts`, `backend/stream/src/stream/uc/list-topic-warning-recipients.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Получатели из UC: [🎓 Поток завершён](../../openSchoolUi/streams/streamCompleted.md), [⏳ Тема потока скоро удалится](../../openSchoolUi/streams/topicRemovalSoon.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Выпускник потока без другого основания остаться |
