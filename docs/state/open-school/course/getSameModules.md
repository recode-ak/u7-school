<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getSameModules"></a>
# Тот же модуль

Вид: UC (`useCase`) · id: `open-school/course/getSameModules` · поставщик: `dmg-core`

Какие из переданных модулей исторически тот же модуль, что указанный, — для других модулей.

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
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `moduleIds` | string (uuid)[] | да | Модули-кандидаты, идентичность которых проверяется |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleIds` | string (uuid)[] | да | Те из модулей-кандидатов, что исторически тот же модуль |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Отметить желание реализованным](../wish/index.md#open-school/wish/fulfillWish)
- [Пригласить желающих при открытии набора](../wish/index.md#open-school/wish/inviteWishers)
