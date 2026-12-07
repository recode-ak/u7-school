<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentRemoved"></a>
# Ты снят с учёбы

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentRemoved` · поставщик: `dmg-ui`

Студенту сообщают, что его сняли с учёбы в потоке: по решению ментора — с просьбой написать ему, если это ошибка; за бездействие — с напоминанием, что прогресс сохранён и вернуться можно через ментора.

## Кому и когда
- Событие: [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)
- Получатели: выход UC [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md) (ребро `recipients`), вход: `cause` ← payload `cause`, `streamId` ← payload `streamId`, `userId` ← payload `userId`, `who` ← payload `who`; поля выхода `userId`
- Экран: [Карточка потока](streamCard.md)

## Свойства

- `examples`: removed, otherStream, byMentor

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
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `byMentor` | boolean | да | Студента снял ментор по своему решению; нет — снят за бездействие |

## Связи

### Исходящие

#### Ведёт на экран

- [Карточка потока](streamCard.md)

#### Уведомляется событием

- [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

#### Получатели из UC

- [Кого известить об уходе студента](../../open-school/stream/listAbandonmentRecipients.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
