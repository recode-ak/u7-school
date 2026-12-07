<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamTopicWelcome"></a>
# Тема потока создана: приветствие

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/streamTopicWelcome` · поставщик: `dmg-ui`

В новую тему потока в группе студентов бот пишет приветствие: название потока, дата и время старта по зоне школы и место встречи, если оно указано.

## Кому и когда
- Событие: [Тема потока создана](../../events.md#open-school/stream/stream/topicAttached)
- Получатели: место по выходу UC [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md): сообщество — поле `community`, тема — поле `topic`; вход: `streamId` ← payload `streamId`
- Экран: нет

## Свойства

- `examples`: welcome, noVenue, long, markdown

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
| `startDay` | string | да | День старта потока, ГГГГ-ММ-ДД, по зоне школы |
| `startTime` | string | да | Время старта потока по зоне школы: ЧЧ:ММ (UTC+5) |
| `venue` | string | нет | Место встречи: адрес или ссылка; нет — строки нет |

## Связи

### Исходящие

#### Уведомляется событием

- [Тема потока создана](../../events.md#open-school/stream/stream/topicAttached)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

#### Получатели из UC

- [Место сообщения о завершении потока](../../open-school/stream/listStreamTopicPlaces.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
