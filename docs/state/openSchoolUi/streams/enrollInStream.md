<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollInStream"></a>
# Запись на поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/enrollInStream` · поставщик: `dmg-ui`

Человек записывается на поток: вводит кодовое слово, если оно задано, и получает подтверждение записи с датой начала и группой студентов.

## Вход

- Старт: [📝 Запись на поток](streamEnroll.md)
- Уведомление [Заявка принята](enrollmentApproved.md), событие [Заявка в идущий поток принята](../../events.md#open-school/stream/student/requestApproved) → [✅ Запись прошла](streamEnrolled.md)
- Уведомление [Заявка отклонена](enrollmentDeclined.md), событие [Заявка в идущий поток отклонена](../../events.md#open-school/stream/student/requestDeclined) → [📝 Запись на поток](streamEnroll.md)
- Уведомление [Возврат в поток](studentReinstated.md), событие [Студент возвращён в поток](../../events.md#open-school/stream/student/reinstated) → [✅ Запись прошла](streamEnrolled.md)
- Действие [📝 Записаться](../courses/streamInvite.md#openSchoolUi/courses/streamInvite/enroll) на экране [Приглашение на поток](../courses/streamInvite.md) → [📝 Запись на поток](streamEnroll.md)
- Действие [📝 Записаться](streamCard.md#openSchoolUi/streams/streamCard/enroll) на экране [Карточка потока](streamCard.md) → [📝 Запись на поток](streamEnroll.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamEnroll
  n_openSchoolUi_2fstreams_2fstreamEnroll["📝 Запись на поток"]
  n_openSchoolUi_2fstreams_2fstreamEnrolled["✅ Запись прошла"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamEnroll -->|"К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamEnroll -->|"🔑 Ввести слово, 📝 Записаться"| n_openSchoolUi_2fstreams_2fstreamEnrolled
  n_openSchoolUi_2fstreams_2fstreamEnrolled -->|"К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Запишись на поток, пока идёт набор
- `callers`: user
- `goal`: чтобы попасть на поток и начать учиться
- `start`: openSchoolUi/streams/streamEnroll

### `outcomes`

```json
[
  {
    "name": "study",
    "label": "В мою учёбу",
    "description": "Человек переходит с экрана «Вы записаны» в свою учёбу.",
    "exits": [
      {
        "screen": "openSchoolUi/streams/streamEnrolled",
        "exit": "study"
      }
    ],
    "after": {
      "screen": "openSchoolUi/learning/studyHub",
      "params": {}
    }
  },
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню с экрана «Вы записаны».",
    "exits": [
      {
        "screen": "openSchoolUi/streams/streamEnrolled",
        "exit": "mainMenu"
      }
    ],
    "after": "home"
  }
]
```

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/enrollmentApproved",
    "screen": "openSchoolUi/streams/streamEnrolled",
    "event": "open-school/stream/student/requestApproved"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/enrollmentDeclined",
    "screen": "openSchoolUi/streams/streamEnroll",
    "event": "open-school/stream/student/requestDeclined"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentReinstated",
    "screen": "openSchoolUi/streams/streamEnrolled",
    "event": "open-school/stream/student/reinstated"
  },
  {
    "via": "action",
    "from": "openSchoolUi/courses/streamInvite/enroll",
    "screen": "openSchoolUi/streams/streamEnroll"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/enroll",
    "screen": "openSchoolUi/streams/streamEnroll"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📝 Запись на поток](streamEnroll.md)
- [✅ Запись прошла](streamEnrolled.md)

#### Ведёт в сторис

- [Поток](viewStream.md)

#### Направляет исход

- [🎓 Моя учёба](../learning/studyHub.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Приглашение на поток](../courses/answerInvite.md)
- [Поток](viewStream.md)
