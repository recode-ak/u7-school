<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamTopicFinished"></a>
# Поток завершён: сообщение в тему

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/streamTopicFinished` · поставщик: `dmg-ui`

В тему завершённого потока в группе студентов пишут, когда тема удалится и кто останется в группе: название потока и день удаления, без ссылок.

## Кому и когда
- Событие: [Поток завершён](../../events.md#open-school/stream/stream/completed)
- Получатели: место по выходу UC [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md): сообщество — поле `community`, тема — поле `topic`; вход: `streamId` ← payload `streamId`
- Экран: нет

## Свойства

- `examples`: finished, long, markdown

### `recipients`

```json
{
  "from": "place",
  "input": {
    "streamId": "streamId"
  },
  "place": {
    "community": "community",
    "topic": "topic"
  }
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `topicRemovalDay` | string | да | День удаления темы потока, ГГГГ-ММ-ДД, по зоне школы |

## Связи

### Исходящие

#### Уведомляется событием

- [Поток завершён](../../events.md#open-school/stream/stream/completed)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

#### Получатели из UC

- [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
