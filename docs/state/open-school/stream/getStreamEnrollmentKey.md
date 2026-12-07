<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamEnrollmentKey"></a>
# Кодовое слово потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamEnrollmentKey` · поставщик: `dmg-core` · открыт человеку

Кодовое слово для зачисления в поток; читается тем, кто вправе править поток.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canEdit",
  "label": "Ментор потока, организатор школы или администратор",
  "denyMessage": "Недостаточно прав для правки потока",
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
      "name": "isSchoolOrganizer",
      "label": "Организатор школы",
      "denyMessage": "Недостаточно прав для правки потока"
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
| `streamId` | string (uuid) | да | Идентификатор сущности |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `enrollmentKey` | string | нет | Кодовое слово для зачисления; нет — свободная запись |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Читает UC

- [Карточка потока](../../openSchoolUi/streams/streamCard.md)
- [✏️ Изменить поток](../../openSchoolUi/streams/streamEdit.md)
