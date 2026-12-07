<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/archiveStream"></a>
# Отправить поток в архив

Вид: UC (`useCase`) · id: `open-school/stream/archiveStream` · поставщик: `dmg-core` · открыт человеку

Отправляет завершённый поток в архив; больше он не меняется.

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

- [Поток уже находится в архиве.](../../errors.md#open-school/stream/stream/STREAM_ALREADY_ARCHIVED)
- [В архив можно отправить только завершённый поток.](../../errors.md#open-school/stream/stream/STREAM_NOT_COMPLETED)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [📁 В архив](../../openSchoolUi/streams/streamCard.md#openSchoolUi/streams/streamCard/archive)
