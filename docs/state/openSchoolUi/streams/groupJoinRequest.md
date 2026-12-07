<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/groupJoinRequest"></a>
# Заявка в группу студентов

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupJoinRequest` · поставщик: `dmg-ui`

Организаторам школы сообщают о заявке человека без основания войти в группу студентов: имя и ник из профиля, либо только факт заявки; ссылка на экран решения.

## Кому и когда
- Событие: [Заявка на вход в группу студентов](../../events.md#open-school/stream/group-participant/joinRequested)
- Получатели: выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`
- Экран: [Заявка в группу студентов](groupRequest.md)

## Свойства

- `examples`: request, noNick, noProfile, long, markdown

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

- [Заявка в группу студентов](groupRequest.md)

#### Уведомляется событием

- [Заявка на вход в группу студентов](../../events.md#open-school/stream/group-participant/joinRequested)

#### Читает UC

- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

#### Получатели из UC

- [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
