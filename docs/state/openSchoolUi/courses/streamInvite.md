<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/streamInvite"></a>
# Приглашение на поток

Вид: Экран (`screen`) · id: `openSchoolUi/courses/streamInvite` · поставщик: `dmg-ui`

Поток, на который открыт набор для желающего: цель, старт, ментор, запись и отмена желания.

## Свойства

- `hint`: Открылся набор на поток — запишись или отмени желание
- `locals`: []
- `examples`: course, module, noMentor, running, closed

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Поток |
| `kind` | "course" \| "module" | да | Вид цели желания — курс или модуль |
| `targetId` | string (uuid) | да | Курс или модуль цели желания |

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

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Модуль](../../open-school/course/getModule.md)
- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- [Мои желания](../../open-school/wish/listUserWishes.md)

### Входящие

#### Включает

- [Приглашение на поток](answerInvite.md)

#### Ведёт на экран

- [Открылся набор](wishInvited.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/courses/streamInvite/cancelWish"></a>🗑️ Отменить желание `cancelWish` | Открывает экран желания цели, где желание отменяется; доступно при активном желании. | hint: Передумал — желание снимается на экране желания | → Ведёт на экран: [Желание пройти курс](courseWish.md), [Желание пройти модуль](moduleWish.md) |
| <a id="openSchoolUi/courses/streamInvite/enroll"></a>📝 Записаться `enroll` | Открывает экран записи на поток; доступно, пока поток в наборе или идёт. | hint: Запишись на поток, пока набор открыт | → Ведёт на экран: [📝 Запись на поток](../streams/streamEnroll.md) |
| <a id="openSchoolUi/courses/streamInvite/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню |  |
