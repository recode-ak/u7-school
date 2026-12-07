<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentGroupOutsider"></a>
# Участник без основания

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentGroupOutsider` · поставщик: `dmg-ui`

Организаторам школы сообщают, что в группу студентов вошёл участник без основания: имя и ник из профиля, либо только факт входа; ссылка на список таких участников.

## Кому и когда
- Событие: [Посторонний в группе студентов](../../events.md#open-school/stream/group-participant/outsiderJoined)
- Получатели: выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`
- Экран: [Участники без основания](groupOutsiders.md)

## Свойства

- `examples`: outsider, noNick, noProfile, long, markdown

### `recipients`

```json
{
  "from": "query",
  "input": {},
  "fields": [
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `name` | string | нет | Имя человека; профиль не заведён — поля нет |
| `nick` | string | нет | Ник человека; нет в профиле — поля нет |

## Связи

### Исходящие

#### Ведёт на экран

- [Участники без основания](groupOutsiders.md)

#### Уведомляется событием

- [Посторонний в группе студентов](../../events.md#open-school/stream/group-participant/outsiderJoined)

#### Читает UC

- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
