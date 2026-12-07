<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish/createModuleWish"></a>
# Выразить желание пройти модуль

Вид: UC (`useCase`) · id: `open-school/wish/createModuleWish` · поставщик: `dmg-core` · открыт человеку

Фиксирует желание пользователя пройти отдельный модуль опубликованного курса.

## Свойства

- `exposed`: false
- `type`: command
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
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

_Полей нет._

## Связи

### Исходящие

#### Вызывает UC

- [Запись на модуль](../course/getModuleEnrollment.md)

#### Проверяет правило

- [Модуль открыт для записи](wish.md#open-school/wish/wish/moduleEnrollable)
- [Одно активное желание на цель](wish.md#open-school/wish/wish/unique)

#### Отказывает ошибкой

- [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)
- [Модуль не найден](../../errors.md#open-school/wish/wish/WISH_MODULE_NOT_FOUND)

#### Работает с агрегатом

- [Желание](wish.md)

### Входящие

#### Вызывает UC

- [🎓 Хочу пройти модуль](../../openSchoolUi/courses/moduleWish.md#openSchoolUi/courses/moduleWish/want)
