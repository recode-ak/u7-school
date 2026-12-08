<!-- dmg-core docs gen — не править -->

# Место сообщения о завершении потока

Вид: UC (`useCase`) · id: `open-school/stream/listStreamTopicPlaces`

Тема потока как место сообщения о его завершении: группа студентов школы и ссылка на тему; темы нет — пусто.

Код: `platform/domain/src/stream/stream/uc/list-stream-topic-places.uc.ts`, `backend/stream/src/stream/uc/list-stream-topic-places.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Получатели из UC: [Поток завершён: сообщение в тему](../../openSchoolUi/streams/streamTopicFinished.md), [Тема потока создана: приветствие](../../openSchoolUi/streams/streamTopicWelcome.md)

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

| Поле | Тип | Обязательное | Описание | Метка |
|---|---|---|---|---|
| `community` | "students" | да | Ключ сообщества группы студентов школы |  |
| `topic` | string | да | Ссылка на тему потока | чувствительное |
