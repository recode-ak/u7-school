<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/answerInvite"></a>
# Приглашение на поток

Вид: Сторис (`story`) · id: `openSchoolUi/courses/answerInvite` · поставщик: `dmg-ui`

Желающему открылся набор: он смотрит поток, записывается или отменяет желание.

## Вход

- Старт: [Приглашение на поток](streamInvite.md)
- Уведомление [Открылся набор](wishInvited.md), событие [Желающий приглашён на поток](../../events.md#open-school/wish/wish/invited) → [Приглашение на поток](streamInvite.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fcourses_2fstreamInvite
  n_openSchoolUi_2fcourses_2fstreamInvite["Приглашение на поток"]
  n_openSchoolUi_2fcourses_2fcourseWish(["Желание пройти курс"])
  n_openSchoolUi_2fcourses_2fmoduleWish(["Желание пройти модуль"])
  n_openSchoolUi_2fstreams_2fstreamEnroll(["📝 Запись на поток"])
  n_openSchoolUi_2fcourses_2fstreamInvite -->|"🗑️ Отменить желание"| n_openSchoolUi_2fcourses_2fcourseWish
  n_openSchoolUi_2fcourses_2fstreamInvite -->|"🗑️ Отменить желание"| n_openSchoolUi_2fcourses_2fmoduleWish
  n_openSchoolUi_2fcourses_2fstreamInvite -->|"📝 Записаться"| n_openSchoolUi_2fstreams_2fstreamEnroll
```

## Свойства

- `hint`: Откликнись на приглашение и запишись на поток
- `callers`: user
- `goal`: чтобы записаться на поток, на который открыт набор
- `start`: openSchoolUi/courses/streamInvite

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню.",
    "exits": [
      {
        "screen": "openSchoolUi/courses/streamInvite",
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
    "from": "openSchoolUi/courses/wishInvited",
    "screen": "openSchoolUi/courses/streamInvite",
    "event": "open-school/wish/wish/invited"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Приглашение на поток](streamInvite.md)

#### Ведёт в сторис

- [Желание пройти курс](wishCourse.md)
- [Желание пройти модуль](wishModule.md)
- [Запись на поток](../streams/enrollInStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
