<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/topicRemovalSoon"></a>
# ⏳ Тема потока скоро удалится

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/topicRemovalSoon` · поставщик: `dmg-ui`

За двое суток до удаления темы потока выпускнику без другого основания остаться в группе студентов напоминают выбрать «Что дальше?».

## Кому и когда
- Событие: [Скорое удаление темы объявлено](../../events.md#open-school/stream/stream/topicRemovalAnnounced)
- Получатели: выход UC [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `userId`
- Экран: [🤔 Что дальше?](streamNext.md)

## Свойства

- `examples`: advanced, notAdvanced, noDay, long, markdown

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
| `canChooseNext` | boolean | да | Модуль пройден: «Хочу учиться дальше» доступно |

## Связи

### Исходящие

#### Ведёт на экран

- [🤔 Что дальше?](streamNext.md)

#### Уведомляется событием

- [Скорое удаление темы объявлено](../../events.md#open-school/stream/stream/topicRemovalAnnounced)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)

#### Получатели из UC

- [Кому предупреждение о завершении потока](../../open-school/stream/listTopicWarningRecipients.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
