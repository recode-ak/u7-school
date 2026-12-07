<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/reviewReceived"></a>
# Новый отзыв

Вид: Уведомление (`notification`) · id: `openSchoolUi/peer-review/reviewReceived` · поставщик: `dmg-ui`

Адресату сообщают, что о нём написали отзыв: автор и его роль; ссылка открывает карточку этого отзыва.

## Кому и когда
- Событие: [Отзыв записан впервые](../../events.md#open-school/peer-review/review/created)
- Получатели: из payload события, поля `recipientId`
- Экран: [💬 Отзывы потока](scopeReviews.md)

## Свойства

- `examples`: classmate, student, mentor, noName

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "recipientId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `name` | string | нет | Имя автора; нет — профиль не найден |
| `relation` | "classmate" \| "student" \| "mentor" | да | Кем автор приходится адресату: соученик, студент или ментор |

## Связи

### Исходящие

#### Ведёт на экран

- [💬 Отзывы потока](scopeReviews.md)

#### Уведомляется событием

- [Отзыв записан впервые](../../events.md#open-school/peer-review/review/created)

#### Читает UC

- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
