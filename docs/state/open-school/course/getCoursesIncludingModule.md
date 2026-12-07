<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getCoursesIncludingModule"></a>
# Курсы, включающие модуль

Вид: UC (`useCase`) · id: `open-school/course/getCoursesIncludingModule` · поставщик: `dmg-core`

Какие из переданных курсов включают модуль в свою программу, в том числе исторически, — для других модулей.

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
| `courseIds` | string (uuid)[] | да | Курсы-кандидаты, принадлежность которым проверяется |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseIds` | string (uuid)[] | да | Те из курсов-кандидатов, которые включают модуль |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Менторы курса](../stream/listCourseMentors.md)
- [Отметить желание реализованным](../wish/index.md#open-school/wish/fulfillWish)
