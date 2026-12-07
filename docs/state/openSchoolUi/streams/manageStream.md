<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/manageStream"></a>
# Управление потоком

Вид: Сторис (`story`) · id: `openSchoolUi/streams/manageStream` · поставщик: `dmg-ui`

Ментор разбирается с бездействующим студентом: видит свежие дни без активности, имя и название потока, снимает студента с учёбы с подтверждением или возвращается к карточке.

## Вход

- Старт: [🛑 Кандидат на снятие](removeCandidate.md)
- Уведомление [Кандидат на снятие](candidateNotice.md), событие [Студент — кандидат на снятие с учёбы](../../events.md#open-school/stream/student/inactivityRemoveCandidate) → [🛑 Кандидат на снятие](removeCandidate.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fremoveCandidate
  n_openSchoolUi_2fstreams_2fremoveCandidate["🛑 Кандидат на снятие"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fremoveCandidate -->|"⚠️ Снять с учёбы, К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Реши, снимать ли студента, который давно не занимается
- `callers`: user
- `goal`: чтобы бездействующий студент не тянул поток дальше
- `start`: openSchoolUi/streams/removeCandidate
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/candidateNotice",
    "screen": "openSchoolUi/streams/removeCandidate",
    "event": "open-school/stream/student/inactivityRemoveCandidate"
  }
]
```

## Связи

### Исходящие

#### Включает

- [🛑 Кандидат на снятие](removeCandidate.md)

#### Ведёт в сторис

- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
