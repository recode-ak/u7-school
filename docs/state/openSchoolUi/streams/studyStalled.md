<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studyStalled"></a>
# Учёба стоит

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studyStalled` · поставщик: `dmg-ui`

Студенту сообщают, сколько дней он не занимается, и что при бездействии ментор может снять его с учёбы.

## Кому и когда
- Событие: [Студент не занимается](../../events.md#open-school/stream/student/inactivityWarning)
- Получатели: из payload события, поля `userId`
- Экран: [Карточка потока](streamCard.md)

## Свойства

- `examples`: first, repeat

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
| `days` | integer | да | Полных дней без активности студента |

## Связи

### Исходящие

#### Ведёт на экран

- [Карточка потока](streamCard.md)

#### Уведомляется событием

- [Студент не занимается](../../events.md#open-school/stream/student/inactivityWarning)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
