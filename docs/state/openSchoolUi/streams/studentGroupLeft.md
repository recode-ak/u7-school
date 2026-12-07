<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentGroupLeft"></a>
# Студент покинул группу

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentGroupLeft` · поставщик: `dmg-ui`

Ментору потока и организаторам школы сообщают, что студент вышел из группы студентов школы: имя студента, название потока и ссылка на карточку потока.

## Кому и когда
- Событие: [Студент ушёл из группы студентов](../../events.md#open-school/stream/student/leftGroup)
- Получатели: выход UC [Получатели групповых уведомлений потока](../../open-school/stream/listStreamGroupRecipients.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `userId`
- Экран: [Карточка потока](streamCard.md)

## Свойства

- `examples`: left, noName, long, markdown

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
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |

## Связи

### Исходящие

#### Ведёт на экран

- [Карточка потока](streamCard.md)

#### Уведомляется событием

- [Студент ушёл из группы студентов](../../events.md#open-school/stream/student/leftGroup)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Получатели групповых уведомлений потока](../../open-school/stream/listStreamGroupRecipients.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
