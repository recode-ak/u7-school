<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/activateStream"></a>
# Запустить поток

Вид: UC (`useCase`) · id: `open-school/stream/activateStream` · поставщик: `dmg-core` · открыт человеку

Переводит поток из набора в активный; зачисленные студенты получают первый шаг.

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

#### Отказывает ошибкой

- [Недопустимый переход статуса. Поток не может быть запущен.](../../errors.md#open-school/stream/stream/STREAM_NOT_ENROLLING)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [🚀 Запустить](../../openSchoolUi/streams/streamCard.md#openSchoolUi/streams/streamCard/activate)
