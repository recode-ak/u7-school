<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/editStream"></a>
# Изменить поток

Вид: UC (`useCase`) · id: `open-school/stream/editStream` · поставщик: `dmg-core` · открыт человеку

Меняет название, тексты, место, момент старта и кодовое слово потока в пределах, которые допускает его статус.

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
| `title` | string | нет | Заголовок потока |
| `description` | string | нет | Описание потока |
| `goal` | string \| null | нет | Цель обучения; null — очистить |
| `result` | string \| null | нет | Результат обучения; null — очистить |
| `rules` | string \| null | нет | Правила прохождения; null — очистить |
| `targetAudience` | string \| null | нет | Целевая аудитория; null — очистить |
| `additional` | string \| null | нет | Дополнительные материалы; null — очистить |
| `venue` | string \| null | нет | Место встречи потока; null — убрать |
| `startDate` | integer | нет | Время начала потока |
| `enrollmentKey` | string \| null | нет | Кодовое слово для зачисления; null — убрать |
| `expectedVersion` | integer | нет | Версия потока, которую видел клиент |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `changed` | boolean | да | Правка что-то изменила |

## Связи

### Исходящие

#### Проверяет правило

- [Старт не в прошлом](stream.md#open-school/stream/stream/startNotInPast)

#### Отказывает ошибкой

- [Поток в архиве — его не меняют](../../errors.md#open-school/stream/stream/STREAM_ARCHIVED_READONLY)
- [Набор закрыт — дату старта больше не поменять](../../errors.md#open-school/stream/stream/STREAM_ENROLLMENT_FIELDS_LOCKED)
- [Поток завершён — кодовое слово больше не меняют](../../errors.md#open-school/stream/stream/STREAM_ENROLLMENT_KEY_CLOSED)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Время старта уже прошло — укажи дату и время позже текущих](../../errors.md#open-school/stream/stream/STREAM_START_IN_PAST)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [🗑️ Убрать слово](../../openSchoolUi/streams/streamEdit.md#openSchoolUi/streams/streamEdit/clearKey)
- [✏️ Описание](../../openSchoolUi/streams/streamEdit.md#openSchoolUi/streams/streamEdit/editDescription)
- [✏️ Кодовое слово](../../openSchoolUi/streams/streamEdit.md#openSchoolUi/streams/streamEdit/editKey)
- [✏️ Дата старта](../../openSchoolUi/streams/streamEdit.md#openSchoolUi/streams/streamEdit/editStart)
