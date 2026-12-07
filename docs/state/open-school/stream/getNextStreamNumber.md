<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getNextStreamNumber"></a>
# Номер следующего потока

Вид: UC (`useCase`) · id: `open-school/stream/getNextStreamNumber` · поставщик: `dmg-core` · открыт человеку

Какой номер школа выдаст следующему потоку: последний выданный + 1, а пока выдачи не было — основание нумерации + 1.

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

_Полей нет._

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `number` | integer | да | номера следующего потока школы |

## Связи

### Исходящие

#### Работает с агрегатом

- [Нумератор потоков школы](stream-numerator.md)

### Входящие

#### Читает UC

- [📝 Новый поток](../../openSchoolUi/streams/streamCreate.md)
