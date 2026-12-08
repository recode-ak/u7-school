<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/decideEnrollmentRequest"></a>
# Заявка в поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/decideEnrollmentRequest` · поставщик: `dmg-ui`

Ментор с карточки потока открывает список заявок и решает, пускать ли человека в идущий поток: принимает заявку с подтверждением или отклоняет её, указав причину, которую увидит заявитель.

## Вход

- Старт: [📨 Заявки](enrollmentRequests.md)
- Уведомление [Заявка в поток](enrollmentRequested.md), событие [Подана заявка в идущий поток](../../events.md#open-school/stream/student/requested) → [📨 Заявка в поток](enrollmentRequest.md)
- Действие [📨 Заявки](streamCard.md#openSchoolUi/streams/streamCard/requests) на экране [Карточка потока](streamCard.md) → [📨 Заявки](enrollmentRequests.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fenrollmentRequests
  n_openSchoolUi_2fstreams_2fenrollmentRequest["📨 Заявка в поток"]
  n_openSchoolUi_2fstreams_2fenrollmentRequests["📨 Заявки"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fenrollmentRequest -->|"✅ Принять, ❌ Отклонить"| n_openSchoolUi_2fstreams_2fenrollmentRequests
  n_openSchoolUi_2fstreams_2fenrollmentRequests -->|"Открыть заявку"| n_openSchoolUi_2fstreams_2fenrollmentRequest
  n_openSchoolUi_2fstreams_2fenrollmentRequests -->|"⬅️ К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Реши, принять ли заявку в идущий поток
- `callers`: user
- `goal`: чтобы решить, пускать ли человека в идущий поток
- `start`: openSchoolUi/streams/enrollmentRequests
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
    "from": "openSchoolUi/streams/streamCard/requests",
    "screen": "openSchoolUi/streams/enrollmentRequests"
  }
]
```

## Связи

### Исходящие

#### Включает

- [📨 Заявка в поток](enrollmentRequest.md)
- [📨 Заявки](enrollmentRequests.md)

#### Ведёт в сторис

- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Поток](viewStream.md)
