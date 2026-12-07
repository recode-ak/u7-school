<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/moduleWish"></a>
# Желание пройти модуль

Вид: Экран (`screen`) · id: `openSchoolUi/courses/moduleWish` · поставщик: `dmg-ui`

Модуль и состояние желания человека: хочу, отменить.

## Свойства

- `hint`: Запишись на модуль — сообщим, когда откроется набор
- `locals`: []
- `examples`: none, expressed

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Модуль |

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Перехватывает ошибку

- [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)
- [Желание не найдено](../../errors.md#open-school/wish/wish/WISH_NOT_FOUND)

#### Читает UC

- [Модуль](../../open-school/course/getModule.md)
- [Мои желания](../../open-school/wish/listUserWishes.md)

### Входящие

#### Включает

- [Желание пройти модуль](wishModule.md)

#### Ведёт на экран

- [🗑️ Отменить желание](streamInvite.md#openSchoolUi/courses/streamInvite/cancelWish)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/moduleWish/cancel"></a>🗑️ Отменить желание `cancel` | Отменяет выраженное желание пройти модуль. | hint: Передумал — желание можно снять | → Вызывает UC: [Отменить желание](../../open-school/wish/cancelWish.md) |
| <a id="openSchoolUi/courses/moduleWish/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. |  |  |
| <a id="openSchoolUi/courses/moduleWish/want"></a>🎓 Хочу пройти модуль `want` | Фиксирует желание пройти модуль; без активного желания. | hint: Мы напишем, когда откроется набор | → Вызывает UC: [Выразить желание пройти модуль](../../open-school/wish/createModuleWish.md) |
