<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/user/getUsersByIds"></a>
# Пользователи по списку UUID

Вид: UC (`useCase`) · id: `open-school/user/getUsersByIds` · поставщик: `dmg-core` · открыт человеку

Профили пользователей одним запросом; ненайденные пропускаются, порядок — как во входе.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: guest, user, system
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userIds` | string (uuid)[] | да | Пользователи, чьи профили нужны |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "uuid": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор сущности"
      },
      "createdAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время создания"
      },
      "updatedAt": {
        "type": "integer",
        "minimum": 0,
        "description": "Время изменения"
      },
      "version": {
        "type": "integer",
        "minimum": 0,
        "default": 0,
        "description": "Версия сущности (оптимистичная блокировка)"
      },
      "name": {
        "type": "string",
        "description": "Имя пользователя"
      },
      "telegramId": {
        "type": "integer",
        "description": "telegramId пользователя",
        "minimum": 1,
        "sensitive": true
      },
      "roles": {
        "type": "array",
        "items": {
          "enum": [
            "GUEST",
            "SUBSCRIBER",
            "MENTOR",
            "AUTHOR",
            "ADMIN"
          ],
          "type": "string",
          "description": "Роль пользователя"
        },
        "description": "Роли пользователя в порядке выдачи",
        "minItems": 1
      },
      "nick": {
        "type": "string",
        "description": "Ник в Telegram"
      },
      "timeZone": {
        "type": "string",
        "description": "Часовая зона (имя IANA)",
        "pattern": "^[A-Za-z]"
      }
    },
    "required": [
      "uuid",
      "createdAt",
      "updatedAt",
      "name",
      "telegramId",
      "roles"
    ]
  },
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Работает с агрегатом

- [Пользователь](user.md)

### Входящие

#### Читает UC

- [Приглашение на поток](../../openSchoolUi/courses/streamInvite.md)
- [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md)
- [📊 Прогресс студента](../../openSchoolUi/learning/studyProgress.md)
- [📜 История шагов](../../openSchoolUi/mentoring/studentHistory.md)
- [🎯 Итог](../../openSchoolUi/mentoring/studentOutcome.md)
- [Окно отзывов о подопечном](../../openSchoolUi/peer-review/mentorInvited.md)
- [Окно отзывов](../../openSchoolUi/peer-review/reviewCampaign.md)
- [💬 Мои отзывы](../../openSchoolUi/peer-review/reviewHub.md)
- [Отзыв](../../openSchoolUi/peer-review/reviewInput.md)
- [Новый отзыв](../../openSchoolUi/peer-review/reviewReceived.md)
- [💬 Отзывы потока](../../openSchoolUi/peer-review/scopeReviews.md)
- [Школа](../../openSchoolUi/school/schoolHub.md)
- [Отзывы о школе](../../openSchoolUi/school/schoolReviews.md)
- [Пересмотр выпускников](../../openSchoolUi/streams/alumniReview.md)
- [Кандидат на снятие](../../openSchoolUi/streams/candidateNotice.md)
- [📨 Заявка в поток](../../openSchoolUi/streams/enrollmentRequest.md)
- [Заявка в поток](../../openSchoolUi/streams/enrollmentRequested.md)
- [📨 Заявки](../../openSchoolUi/streams/enrollmentRequests.md)
- [Заявка в группу студентов](../../openSchoolUi/streams/groupJoinRequest.md)
- [Участники без основания](../../openSchoolUi/streams/groupOutsiders.md)
- [Заявка в группу студентов](../../openSchoolUi/streams/groupRequest.md)
- [🏁 Студент прошёл программу](../../openSchoolUi/streams/programFinished.md)
- [🛑 Кандидат на снятие](../../openSchoolUi/streams/removeCandidate.md)
- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
- [📋 Сравнение студентов](../../openSchoolUi/streams/streamCompare.md)
- [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md)
- [👥 Студенты](../../openSchoolUi/streams/streamStudents.md)
- [Новый студент](../../openSchoolUi/streams/studentEnrolled.md)
- [Студент покинул группу](../../openSchoolUi/streams/studentGroupLeft.md)
- [Участник без основания](../../openSchoolUi/streams/studentGroupOutsider.md)
- [Студент покинул учёбу](../../openSchoolUi/streams/studentLeft.md)
