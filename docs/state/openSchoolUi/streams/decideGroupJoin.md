<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/decideGroupJoin"></a>
# Заявка в группу студентов

Вид: Сторис (`story`) · id: `openSchoolUi/streams/decideGroupJoin` · поставщик: `dmg-ui`

Организатор школы решает, пускать ли человека без основания в группу студентов: принимает заявку или отклоняет её с подтверждением.

## Вход

- Старт: [Заявка в группу студентов](groupRequest.md)
- Уведомление [Заявка в группу студентов](groupJoinRequest.md), событие [Заявка на вход в группу студентов](../../events.md#open-school/stream/group-participant/joinRequested) → [Заявка в группу студентов](groupRequest.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fgroupRequest
  n_openSchoolUi_2fstreams_2fgroupRequest["Заявка в группу студентов"]
```

## Свойства

- `hint`: Реши, пускать ли человека в группу студентов
- `callers`: user
- `goal`: чтобы решить, пускать ли человека в группу студентов школы
- `start`: openSchoolUi/streams/groupRequest
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/groupJoinRequest",
    "screen": "openSchoolUi/streams/groupRequest",
    "event": "open-school/stream/group-participant/joinRequested"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Заявка в группу студентов](groupRequest.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
