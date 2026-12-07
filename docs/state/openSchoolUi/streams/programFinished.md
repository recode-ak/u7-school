<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/programFinished"></a>
# 🏁 Студент прошёл программу

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/programFinished` · поставщик: `dmg-ui`

Ментору потока сообщают, что студент прошёл программу модуля, и ведут на прогресс студента: поставить итог.

## Кому и когда
- Событие: [Студент прошёл программу модуля](../../events.md#open-school/stream/student/programFinished)
- Получатели: выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`
- Экран: [📊 Прогресс студента](../learning/studyProgress.md)

## Свойства

- `examples`: finished, noName, long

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

- [📊 Прогресс студента](../learning/studyProgress.md)

#### Уведомляется событием

- [Студент прошёл программу модуля](../../events.md#open-school/stream/student/programFinished)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Ментор потока](../../open-school/stream/listStreamMentors.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
