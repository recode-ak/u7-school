<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollmentApproved"></a>
# Заявка принята

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/enrollmentApproved` · поставщик: `dmg-ui`

Студенту сообщают, что ментор принял его заявку в идущий поток: название потока; ссылка на «Вы записаны» с группой и учёбой.

## Кому и когда
- Событие: [Заявка в идущий поток принята](../../events.md#open-school/stream/student/requestApproved)
- Получатели: из payload события, поля `userId`
- Экран: [✅ Запись прошла](streamEnrolled.md)

## Свойства

- `examples`: approved, long, markdown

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

## Связи

### Исходящие

#### Ведёт на экран

- [✅ Запись прошла](streamEnrolled.md)

#### Уведомляется событием

- [Заявка в идущий поток принята](../../events.md#open-school/stream/student/requestApproved)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
