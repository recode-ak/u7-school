<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentLeft"></a>
# Студент покинул учёбу

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentLeft` · поставщик: `dmg-ui`

Ментору потока сообщают, что студент покинул учёбу по собственному желанию.

## Кому и когда
- Событие: [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)
- Получатели: выход UC [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md) (ребро `recipients`), вход: `cause` ← payload `cause`, `streamId` ← payload `streamId`, `userId` ← payload `userId`, `who` ← payload `who`; поля выхода `mentorId`
- Экран: [Карточка потока](streamCard.md)

## Свойства

- `examples`: left, noName

### `recipients`

```json
{
  "from": "query",
  "input": {
    "streamId": "streamId",
    "userId": "userId",
    "who": "who",
    "cause": "cause"
  },
  "fields": [
    "mentorId"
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

- [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
