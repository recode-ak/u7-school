<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/wishConfirmed"></a>
# Желание подтверждено

Вид: Уведомление (`notification`) · id: `openSchoolUi/courses/wishConfirmed` · поставщик: `dmg-ui`

Менторам курса сообщают, что чьё-то желание пройти курс подтверждено анкетой.

## Кому и когда
- Событие: [Желание подтверждено](../../events.md#open-school/wish/wish/confirmed)
- Получатели: выход UC [Менторы курса](../../open-school/stream/listCourseMentors.md) (ребро `recipients`), вход: `courseId` ← payload `courseId`, `exceptUserId` ← payload `userId`; поля выхода `mentorId`
- Экран: нет

## Свойства

- `examples`: sample, noName

### `recipients`

```json
{
  "from": "query",
  "input": {
    "courseId": "courseId",
    "exceptUserId": "userId"
  },
  "fields": [
    "mentorId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `name` | string | нет | Имя автора; нет — профиля нет |
| `course` | string | да | Название курса |

## Связи

### Исходящие

#### Уведомляется событием

- [Желание подтверждено](../../events.md#open-school/wish/wish/confirmed)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Менторы курса](../../open-school/stream/listCourseMentors.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
