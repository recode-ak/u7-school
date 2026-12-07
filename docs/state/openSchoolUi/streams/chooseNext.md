<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/chooseNext"></a>
# Что дальше?

Вид: Сторис (`story`) · id: `openSchoolUi/streams/chooseNext` · поставщик: `dmg-ui`

Выпускник решает, что делать после потока: учиться дальше, повторить модуль или пока не решать, и возвращается к потоку.

## Вход

- Старт: [🤔 Что дальше?](streamNext.md)
- Уведомление [🎓 Итог по модулю](studyOutcome.md), событие [Студент завершил модуль потока](../../events.md#open-school/stream/student/completed) → [🤔 Что дальше?](streamNext.md)
- Уведомление [🎓 Итог по модулю изменён](studyOutcomeChanged.md), событие [Ментор сменил исход модуля](../../events.md#open-school/stream/student/outcomeChanged) → [🤔 Что дальше?](streamNext.md)
- Уведомление [⏳ Тема потока скоро удалится](topicRemovalSoon.md), событие [Скорое удаление темы объявлено](../../events.md#open-school/stream/stream/topicRemovalAnnounced) → [🤔 Что дальше?](streamNext.md)
- Действие [🤔 Что дальше?](streamCard.md#openSchoolUi/streams/streamCard/chooseNext) на экране [Карточка потока](streamCard.md) → [🤔 Что дальше?](streamNext.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fstreamNext
  n_openSchoolUi_2fstreams_2fstreamNext["🤔 Что дальше?"]
  n_openSchoolUi_2fstreams_2fstreamNextChosen["✅ Выбор записан"]
  n_openSchoolUi_2fstreams_2fstreamCard(["Карточка потока"])
  n_openSchoolUi_2fstreams_2fstreamNext -->|"К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
  n_openSchoolUi_2fstreams_2fstreamNext -->|"🤔 Пока не решил, 🎯 Хочу учиться дальше, 🔁 Хочу повторить"| n_openSchoolUi_2fstreams_2fstreamNextChosen
  n_openSchoolUi_2fstreams_2fstreamNextChosen -->|"📋 К потоку"| n_openSchoolUi_2fstreams_2fstreamCard
```

## Свойства

- `hint`: Скажи, что планируешь после потока
- `callers`: user
- `goal`: чтобы решить, оставаться ли в группе студентов после потока
- `start`: openSchoolUi/streams/streamNext
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studyOutcome",
    "screen": "openSchoolUi/streams/streamNext",
    "event": "open-school/stream/student/completed"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studyOutcomeChanged",
    "screen": "openSchoolUi/streams/streamNext",
    "event": "open-school/stream/student/outcomeChanged"
  },
  {
    "via": "notification",
    "from": "openSchoolUi/streams/topicRemovalSoon",
    "screen": "openSchoolUi/streams/streamNext",
    "event": "open-school/stream/stream/topicRemovalAnnounced"
  },
  {
    "via": "action",
    "from": "openSchoolUi/streams/streamCard/chooseNext",
    "screen": "openSchoolUi/streams/streamNext"
  }
]
```

## Связи

### Исходящие

#### Включает

- [🤔 Что дальше?](streamNext.md)
- [✅ Выбор записан](streamNextChosen.md)

#### Ведёт в сторис

- [Поток](viewStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Поток](viewStream.md)
