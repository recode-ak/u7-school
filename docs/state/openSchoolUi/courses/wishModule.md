<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/courses/wishModule"></a>
# Желание пройти модуль

Вид: Сторис (`story`) · id: `openSchoolUi/courses/wishModule` · поставщик: `dmg-ui`

Человек выражает желание пройти модуль или отменяет его.

## Вход

- Старт: [Желание пройти модуль](moduleWish.md)
- Действие [🗑️ Отменить желание](streamInvite.md#openSchoolUi/courses/streamInvite/cancelWish) на экране [Приглашение на поток](streamInvite.md) → [Желание пройти модуль](moduleWish.md)

## Переходы

```mermaid
flowchart LR
  start(("Старт")) --> n_openSchoolUi_2fcourses_2fmoduleWish
  n_openSchoolUi_2fcourses_2fmoduleWish["Желание пройти модуль"]
```

## Свойства

- `hint`: Записаться на модуль и дождаться набора
- `callers`: user
- `goal`: чтобы пройти модуль, когда откроется набор
- `start`: openSchoolUi/courses/moduleWish

### `outcomes`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Человек открывает главное меню.",
    "exits": [
      {
        "screen": "openSchoolUi/courses/moduleWish",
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
    "via": "action",
    "from": "openSchoolUi/courses/streamInvite/cancelWish",
    "screen": "openSchoolUi/courses/moduleWish"
  }
]
```

## Связи

### Исходящие

#### Включает

- [Желание пройти модуль](moduleWish.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)

#### Ведёт в сторис

- [Приглашение на поток](answerInvite.md)
