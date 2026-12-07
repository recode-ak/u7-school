<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studentGroupSetup"></a>
# Группу студентов нужно настроить

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studentGroupSetup` · поставщик: `dmg-ui`

Организаторам школы сообщают, что включить в настройках группы студентов: темы (без них потоки без тем) и историю для новых участников.

## Кому и когда
- Событие: [Группу студентов нужно настроить](../../events.md#open-school/stream/group-setup/problemsFound)
- Получатели: выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`
- Экран: нет

## Свойства

- `examples`: history, both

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
| `problems` | "notForum" \| "hiddenHistory"[] | да | Что включить: notForum — темы, hiddenHistory — историю |

## Связи

### Исходящие

#### Уведомляется событием

- [Группу студентов нужно настроить](../../events.md#open-school/stream/group-setup/problemsFound)

#### Получатели из UC

- [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
