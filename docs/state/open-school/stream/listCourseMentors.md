<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/listCourseMentors"></a>
# Менторы курса

Вид: UC (`useCase`) · id: `open-school/stream/listCourseMentors` · поставщик: `dmg-core`

Менторы, когда-либо ведшие потоки по модулям курса, без повторов, — для получателей уведомлений.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: system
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
| `courseId` | string (uuid) | да | Идентификатор курса |
| `exceptUserId` | string (uuid) | нет | Пользователь, которого не включать в ответ |

### `output`

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "mentorId": {
        "type": "string",
        "format": "uuid",
        "description": "Идентификатор ментора потока"
      }
    },
    "required": [
      "mentorId"
    ]
  },
  "description": "Менторы курса без повторов",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

## Связи

### Исходящие

#### Вызывает UC

- [Курсы, включающие модуль](../course/getCoursesIncludingModule.md)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Получатели из UC

- [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md)
