<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentEnrolled"></a>
# Новый студент

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentEnrolled` · поставщик: `dmg-ui`

Ментору потока сообщают, что в его поток записался новый студент: имя и название потока; ссылка на «Студенты потока».

## Кому и когда
- Событие: [Студент зачислен](../../events.md#open-school/stream/student/enrolled)
- Получатели: выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`
- Экран: [👥 Студенты](streamStudents.md)

## Свойства

- `examples`: enrolled, noName, long, markdown

### `recipients`

```json
{
  "from": "query",
  "input": {
    "streamId": "streamId"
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

- [👥 Студенты](streamStudents.md)

#### Уведомляется событием

- [Студент зачислен](../../events.md#open-school/stream/student/enrolled)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Ментор потока](../../open-school/stream/listStreamMentors.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
