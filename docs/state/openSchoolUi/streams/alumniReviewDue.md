<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/alumniReviewDue"></a>
# Пора пересмотреть выпускников

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/alumniReviewDue` · поставщик: `dmg-ui`

Организаторам школы сообщают, что пора решить, кто из выпускников остаётся в группе студентов: число людей и ссылка на экран пересмотра.

## Кому и когда
- Событие: [Пора пересмотреть выпускников](../../events.md#open-school/stream/group-review/requested)
- Получатели: выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`
- Экран: [Пересмотр выпускников](alumniReview.md)

## Свойства

- `examples`: review, one, many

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
| `count` | integer | да | выпускников на пересмотре |

## Связи

### Исходящие

#### Ведёт на экран

- [Пересмотр выпускников](alumniReview.md)

#### Уведомляется событием

- [Пора пересмотреть выпускников](../../events.md#open-school/stream/group-review/requested)

#### Получатели из UC

- [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
