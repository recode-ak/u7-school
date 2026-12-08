<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/completeStream"></a>
# Завершить поток

Вид: UC (`useCase`) · id: `open-school/stream/completeStream` · поставщик: `dmg-core` · открыт человеку

Завершает активный поток, если у каждого студента есть исход.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canManage",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для управления потоком",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для управления потоком"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для управления потоком"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Проверяет правило

- [У всех студентов есть исход](stream.md#open-school/stream/stream/studentsSettled)

#### Публикует

- [Поток завершён](../../events.md#open-school/stream/stream/completed)

#### Отказывает ошибкой

- [Недопустимый переход статуса. Поток не может быть завершён.](../../errors.md#open-school/stream/stream/STREAM_NOT_ACTIVE)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Нельзя завершить поток: есть студенты без исхода или заявки без решения. Сначала укажите исход каждому и решите по заявкам.](../../errors.md#open-school/stream/stream/STREAM_STUDENTS_IN_PROGRESS)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [✅ Завершить](../../openSchoolUi/streams/streamCard.md#openSchoolUi/streams/streamCard/complete)
