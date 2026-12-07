<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/candidateNotice"></a>
# Кандидат на снятие

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/candidateNotice` · поставщик: `dmg-ui`

Ментору потока сообщают, что студент неделю и больше не занимался: сколько дней, было ли предупреждение, и ведут на экран кандидата.

## Кому и когда
- Событие: [Студент — кандидат на снятие с учёбы](../../events.md#open-school/stream/student/inactivityRemoveCandidate)
- Получатели: выход UC [Ментор потока](../../open-school/stream/listStreamMentors.md) (ребро `recipients`), вход: `streamId` ← payload `streamId`; поля выхода `mentorId`
- Экран: [🛑 Кандидат на снятие](removeCandidate.md)

## Свойства

- `examples`: candidate, neverWarned, noName, long

### `recipients`

```json
{
  "from": "query",
  "input": {
    "streamId": "streamId"
  },
  "fields": [
    "mentorId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `studentName` | string | нет | Имя студента; профиль не найден — поля нет |
| `streamTitle` | string | да | Название потока |
| `days` | integer | да | Полных дней без активности студента |
| `wasWarned` | boolean | да | Студенту ранее отправляли предупреждения о бездействии |

## Связи

### Исходящие

#### Ведёт на экран

- [🛑 Кандидат на снятие](removeCandidate.md)

#### Уведомляется событием

- [Студент — кандидат на снятие с учёбы](../../events.md#open-school/stream/student/inactivityRemoveCandidate)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Ментор потока](../../open-school/stream/listStreamMentors.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
