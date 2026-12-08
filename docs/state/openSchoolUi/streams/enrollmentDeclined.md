<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollmentDeclined"></a>
# Заявка отклонена

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/enrollmentDeclined` · поставщик: `dmg-ui`

Студенту сообщают, что ментор отклонил его заявку в идущий поток: название потока и причина; ссылка на экран записи, где можно подать заявку снова.

## Кому и когда
- Событие: [Заявка в идущий поток отклонена](../../events.md#open-school/stream/student/requestDeclined)
- Получатели: из payload события, поля `userId`
- Экран: [📝 Запись на поток](streamEnroll.md)

## Свойства

- `examples`: declined, long, markdown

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
| `streamTitle` | string | да | Название потока |
| `reason` | string | да | Причина отказа, как её ввёл ментор |

## Связи

### Исходящие

#### Ведёт на экран

- [📝 Запись на поток](streamEnroll.md)

#### Уведомляется событием

- [Заявка в идущий поток отклонена](../../events.md#open-school/stream/student/requestDeclined)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
