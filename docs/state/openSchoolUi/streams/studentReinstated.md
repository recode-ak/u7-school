<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentReinstated"></a>
# Возврат в поток

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentReinstated` · поставщик: `dmg-ui`

Студенту сообщают, что ментор вернул его в идущий поток: название потока и сохранённый прогресс «пройдено N из M шагов» (если прогресс не прочитан — без него); ссылка на «Вы записаны» с группой и учёбой.

## Кому и когда
- Событие: [Студент возвращён в поток](../../events.md#open-school/stream/student/reinstated)
- Получатели: из payload события, поля `userId`
- Экран: [✅ Запись прошла](streamEnrolled.md)

## Свойства

- `examples`: reinstated, noProgress, long, markdown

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
| `progress` | object | нет | Сохранённый прогресс по модулю; нет — не прочитан |
| `progress.completed` | integer | да | Пройдено шагов |
| `progress.total` | integer | да | Всего шагов |

## Связи

### Исходящие

#### Ведёт на экран

- [✅ Запись прошла](streamEnrolled.md)

#### Уведомляется событием

- [Студент возвращён в поток](../../events.md#open-school/stream/student/reinstated)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Прогресс студента](../../open-school/stream/getStudentProgress.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
