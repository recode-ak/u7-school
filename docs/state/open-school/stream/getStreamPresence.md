<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/getStreamPresence"></a>
# Наличие потока

Вид: UC (`useCase`) · id: `open-school/stream/getStreamPresence` · поставщик: `dmg-core`

Существует ли поток с указанным id, — для других модулей.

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
| `streamId` | string (uuid) | да | Идентификатор потока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `exists` | boolean | да | Поток существует |

## Связи

### Исходящие

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [Пригласить желающих при открытии набора](../wish/index.md#open-school/wish/inviteWishers)
