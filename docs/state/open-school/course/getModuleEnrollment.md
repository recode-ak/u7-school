<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getModuleEnrollment"></a>
# Запись на модуль

Вид: UC (`useCase`) · id: `open-school/course/getModuleEnrollment` · поставщик: `dmg-core`

Входит ли модуль в программу опубликованного курса, на который можно записаться, — для других модулей.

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

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `enrollable` | boolean | да | Модуль входит в программу опубликованного курса и доступен для записи |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Выразить желание пройти модуль](../wish/createModuleWish.md)
