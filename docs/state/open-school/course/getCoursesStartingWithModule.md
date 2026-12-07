<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getCoursesStartingWithModule"></a>
# Курсы, начинающиеся с модуля

Вид: UC (`useCase`) · id: `open-school/course/getCoursesStartingWithModule` · поставщик: `dmg-core`

Какие из переданных курсов начинаются с модуля: он стартовый в опубликованном курсе, и курс включает его, в том числе исторически, — для других модулей.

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
| `courseIds` | string (uuid)[] | да | Курсы-кандидаты, начало которых проверяется |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseIds` | string (uuid)[] | да | Те из курсов-кандидатов, что начинаются с модуля |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Пригласить желающих при открытии набора](../wish/index.md#open-school/wish/inviteWishers)
