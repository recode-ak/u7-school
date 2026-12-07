<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/reviewOutsiders"></a>
# Участники без основания

Вид: Сторис (`story`) · id: `openSchoolUi/streams/reviewOutsiders` · поставщик: `dmg-ui`

Организатор школы видит вошедших в группу студентов без основания и исключает их из группы с подтверждением.

## Вход

- Старт: [Участники без основания](groupOutsiders.md)
- Уведомление [Участник без основания](studentGroupOutsider.md), событие [Посторонний в группе студентов](../../events.md#open-school/stream/group-participant/outsiderJoined) → [Участники без основания](groupOutsiders.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fstreams_2fgroupOutsiders
  n_openSchoolUi_2fstreams_2fgroupOutsiders["Участники без основания"]
```

## Свойства

- `hint`: Выведи из группы тех, у кого нет основания
- `callers`: user
- `goal`: чтобы вывести из группы студентов тех, у кого нет основания
- `start`: openSchoolUi/streams/groupOutsiders
- `outcomes`: []

### `startsFrom`

```json
[
  {
    "via": "notification",
    "from": "openSchoolUi/streams/studentGroupOutsider",
    "screen": "openSchoolUi/streams/groupOutsiders",
    "event": "open-school/stream/group-participant/outsiderJoined"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Участники без основания](groupOutsiders.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
