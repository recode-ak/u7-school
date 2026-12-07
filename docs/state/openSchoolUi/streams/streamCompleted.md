<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamCompleted"></a>
# 🎓 Поток завершён

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/streamCompleted` · поставщик: `dmg-ui`

Выпускнику, у которого после удаления темы не останется основания остаться в группе студентов, сообщают о завершении потока; если у потока есть тема — когда она удалится.

## Кому и когда
- Событие: [Поток завершён](../../events.md#open-school/stream/stream/completed)
- Получатели: выход UC [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `userId`
- Экран: нет

## Свойства

- `examples`: withTopic, noTopic, long, markdown

### `recipients`

```json
{
  "from": "query",
  "input": {
    "streamId": "streamId"
  },
  "fields": [
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `topicRemovalDay` | string | нет | День удаления темы потока, ГГГГ-ММ-ДД, по зоне школы |

## Связи

### Исходящие

#### Уведомляется событием

- [Поток завершён](../../events.md#open-school/stream/stream/completed)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

#### Получатели из UC

- [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
