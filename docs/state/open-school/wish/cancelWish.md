<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish/cancelWish"></a>
# Отменить желание

Вид: UC (`useCase`) · id: `open-school/wish/cancelWish` · поставщик: `dmg-core` · открыт человеку

Отменяет текущее желание пользователя на курс или модуль: выраженное или подтверждённое.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "isAuthor",
  "label": "Автор желания",
  "denyMessage": "Отменить желание может только его автор."
}
```

### `input`

```json
{
  "oneOf": [
    {
      "type": "object",
      "properties": {
        "kind": {
          "const": "course",
          "description": "Цель — курс"
        },
        "courseId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор курса"
        },
        "expectedVersion": {
          "type": "integer",
          "minimum": 0,
          "description": "Версия желания, которую видел клиент"
        }
      },
      "required": [
        "kind",
        "courseId"
      ]
    },
    {
      "type": "object",
      "properties": {
        "kind": {
          "const": "module",
          "description": "Цель — модуль"
        },
        "moduleId": {
          "type": "string",
          "format": "uuid",
          "description": "Идентификатор модуля"
        },
        "expectedVersion": {
          "type": "integer",
          "minimum": 0,
          "description": "Версия желания, которую видел клиент"
        }
      },
      "required": [
        "kind",
        "moduleId"
      ]
    }
  ],
  "description": "Цель желания и ожидаемая версия желания",
  "$schema": "http://json-schema.org/draft-07/schema#"
}
```

### `output`

_Полей нет._

## Связи

### Исходящие

#### Проверяет правило

- [Желание можно отменить](wish.md#open-school/wish/wish/cancellable)

#### Отказывает ошибкой

- [Отменить можно только выраженное или подтверждённое желание](../../errors.md#open-school/wish/wish/WISH_NOT_CANCELLABLE)
- [Желание не найдено](../../errors.md#open-school/wish/wish/WISH_NOT_FOUND)

#### Работает с агрегатом

- [Желание](wish.md)

### Входящие

#### Вызывает UC

- [🗑️ Отменить желание](../../openSchoolUi/courses/courseWish.md#openSchoolUi/courses/courseWish/cancel)
- [🗑️ Отменить желание](../../openSchoolUi/courses/moduleWish.md#openSchoolUi/courses/moduleWish/cancel)
