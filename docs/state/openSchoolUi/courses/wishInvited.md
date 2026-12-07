<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/wishInvited"></a>
# Открылся набор

Вид: Уведомление (`notification`) · id: `openSchoolUi/courses/wishInvited` · поставщик: `dmg-ui`

Желающему сообщают, что открыт набор на поток по цели его желания.

## Кому и когда
- Событие: [Желающий приглашён на поток](../../events.md#open-school/wish/wish/invited)
- Получатели: из payload события, поля `userId`
- Экран: [Приглашение на поток](streamInvite.md)

## Свойства

- `examples`: course, module

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `kind` | "course" \| "module" | да | Вид цели желания — курс или модуль |
| `title` | string | да | Название курса или модуля цели |
| `stream` | string | да | Название потока |

## Связи

### Исходящие

#### Ведёт на экран

- [Приглашение на поток](streamInvite.md)

#### Уведомляется событием

- [Желающий приглашён на поток](../../events.md#open-school/wish/wish/invited)

#### Читает UC

- [Курс](../../open-school/course/getCourse.md)
- [Модуль](../../open-school/course/getModule.md)
- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
