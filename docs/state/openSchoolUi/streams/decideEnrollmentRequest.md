<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/decideEnrollmentRequest"></a>
# Заявка в поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/decideEnrollmentRequest` · поставщик: `dmg-ui`

Ментор решает, пускать ли человека в идущий поток: принимает заявку с подтверждением или отклоняет её, указав причину, которую увидит заявитель.

## Вход

- Старт: [📨 Заявка в поток](enrollmentRequest.md)
- Уведомление [Заявка в поток](enrollmentRequested.md), событие [Подана заявка в идущий поток](../../events.md#open-school/stream/student/requested) → [📨 Заявка в поток](enrollmentRequest.md)
- Действие [📨 Заявка](streamStudents.md#openSchoolUi/streams/streamStudents/openRequest) на экране [👥 Студенты](streamStudents.md) → [📨 Заявка в поток](enrollmentRequest.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fenrollmentRequest
  n_openSchoolUi_2fstreams_2fenrollmentRequest["📨 Заявка в поток"]
  n_openSchoolUi_2fstreams_2fstreamStudents(["👥 Студенты"])
  n_openSchoolUi_2fstreams_2fenrollmentRequest -->|"✅ Принять, ❌ Отклонить"| n_openSchoolUi_2fstreams_2fstreamStudents
```

## Свойства

- `hint`: Реши, принять ли заявку в идущий поток
- `callers`: user
- `goal`: чтобы решить, пускать ли человека в идущий поток
- `start`: openSchoolUi/streams/enrollmentRequest
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/enrollmentRequested",
    "screen": "openSchoolUi/streams/enrollmentRequest",
    "event": "open-school/stream/student/requested"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamStudents/openRequest",
    "screen": "openSchoolUi/streams/enrollmentRequest"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📨 Заявка в поток](enrollmentRequest.md)

#### Ведёт в сторис

- [Студенты потока](viewStreamStudents.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Студенты потока](viewStreamStudents.md)
