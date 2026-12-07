<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/wish/wish"></a>
# Желание

Вид: Агрегат (`aggregate`) · id: `open-school/wish/wish` · поставщик: `dmg-core`

Желание пользователя пройти курс или модуль: фиксируется сразу или после анкеты, затем отменяется или реализуется зачислением на поток.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `target` | object \| object | да | Цель желания |
| `status` | "expressed" \| "pending" \| "confirmed" \| "cancelled" \| "abandoned" \| "fulfilled" | да | Статус желания |
| `invitedStreamIds` | string (uuid)[] | нет | Потоки, на которые желающий уже приглашён |
| `chosenAfterStreamId` | string (uuid) | нет | Желание создано выбором «что дальше» выпускника этого потока; нет — выражено самим |

### `statuses`

```json
{
  "expressed": {
    "label": "Выражено"
  },
  "pending": {
    "label": "Ожидает анкету"
  },
  "confirmed": {
    "label": "Подтверждено"
  },
  "cancelled": {
    "label": "Отменено"
  },
  "abandoned": {
    "label": "Анкета брошена"
  },
  "fulfilled": {
    "label": "Реализовано"
  }
}
```

### `transitions`

```json
{
  "confirm": {
    "from": [
      "pending"
    ],
    "to": "confirmed",
    "rejects": {
      "expressed": "WISH_NOT_CONFIRMABLE",
      "confirmed": "WISH_NOT_CONFIRMABLE",
      "cancelled": "WISH_NOT_CONFIRMABLE",
      "abandoned": "WISH_NOT_CONFIRMABLE",
      "fulfilled": "WISH_NOT_CONFIRMABLE"
    }
  },
  "abandon": {
    "from": [
      "pending"
    ],
    "to": "abandoned",
    "rejects": {
      "expressed": "WISH_NOT_ABANDONABLE",
      "confirmed": "WISH_NOT_ABANDONABLE",
      "cancelled": "WISH_NOT_ABANDONABLE",
      "abandoned": "WISH_NOT_ABANDONABLE",
      "fulfilled": "WISH_NOT_ABANDONABLE"
    }
  },
  "cancel": {
    "from": [
      "expressed",
      "confirmed"
    ],
    "to": "cancelled",
    "rejects": {
      "pending": "WISH_NOT_CANCELLABLE",
      "cancelled": "WISH_NOT_CANCELLABLE",
      "abandoned": "WISH_NOT_CANCELLABLE",
      "fulfilled": "WISH_NOT_CANCELLABLE"
    }
  },
  "fulfill": {
    "from": [
      "expressed",
      "confirmed"
    ],
    "to": "fulfilled",
    "rejects": {
      "pending": "WISH_NOT_FULFILLABLE",
      "cancelled": "WISH_NOT_FULFILLABLE",
      "abandoned": "WISH_NOT_FULFILLABLE",
      "fulfilled": "WISH_NOT_FULFILLABLE"
    }
  }
}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Пометить желание брошенным по прерыванию анкеты](index.md#open-school/wish/abandonWish)
- [Отменить желание](cancelWish.md)
- [Подтвердить желание по завершении анкеты](index.md#open-school/wish/confirmWish)
- [Выразить желание пройти курс](createCourseWish.md)
- [Выразить желание пройти модуль](createModuleWish.md)
- [Отметить желание реализованным](index.md#open-school/wish/fulfillWish)
- [Пригласить желающих при открытии набора](index.md#open-school/wish/inviteWishers)
- [Мои желания](listUserWishes.md)
- [Желание по выбору «что дальше»](index.md#open-school/wish/wishFromNextChoice)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 4 |
| [Событие](../../events.md#open-school/wish) | 2 |
| [Ошибка](../../errors.md#open-school/wish) | 10 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/wish/wish/cancellable"></a>Желание можно отменить `cancellable` | Отмена доступна для выраженного или подтверждённого желания; ожидающее анкету и завершённые для вызывающего — «желание не найдено». |  | → Отказывает ошибкой: [Желание не найдено](../../errors.md#open-school/wish/wish/WISH_NOT_FOUND)<br>← Проверяет правило: [Отменить желание](cancelWish.md) |
| <a id="open-school/wish/wish/courseEnrollable"></a>Курс открыт для записи `courseEnrollable` | Желание пройти курс выражается, только если курс доступен для записи: опубликован, не в архиве и со стартовым модулем. |  | → Отказывает ошибкой: [Курс не найден](../../errors.md#open-school/wish/wish/WISH_COURSE_NOT_FOUND)<br>← Проверяет правило: [Выразить желание пройти курс](createCourseWish.md) |
| <a id="open-school/wish/wish/moduleEnrollable"></a>Модуль открыт для записи `moduleEnrollable` | Желание пройти модуль выражается, только если модуль входит в программу опубликованного курса. |  | → Отказывает ошибкой: [Модуль не найден](../../errors.md#open-school/wish/wish/WISH_MODULE_NOT_FOUND)<br>← Проверяет правило: [Выразить желание пройти модуль](createModuleWish.md) |
| <a id="open-school/wish/wish/unique"></a>Одно активное желание на цель `unique` | Новое желание выражается, только если у пользователя нет активного (expressed \| pending \| confirmed) желания на тот же курс или модуль. |  | → Отказывает ошибкой: [Желание уже выражено](../../errors.md#open-school/wish/wish/WISH_ALREADY_EXISTS)<br>← Проверяет правило: [Выразить желание пройти курс](createCourseWish.md), [Выразить желание пройти модуль](createModuleWish.md) |
