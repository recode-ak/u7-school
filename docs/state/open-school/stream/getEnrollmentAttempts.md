<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getEnrollmentAttempts"></a>
# Попытки записаться на поток

Вид: UC (`useCase`) · id: `open-school/stream/getEnrollmentAttempts` · поставщик: `dmg-core` · открыт человеку

Сколько попыток ввести кодовое слово осталось вызывающему и до какого времени запись закрыта.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user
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
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `attemptsLeft` | integer | да | оставшихся попыток |
| `lockedUntil` | integer | нет | Время окончания блокировки записи |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Попытки ввода кодового слова](enrollment-attempt.md)

### Входящие

#### Читает UC

- [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md)
