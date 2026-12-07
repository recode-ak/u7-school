<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studyOutcomeChanged"></a>
# 🎓 Итог по модулю изменён

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studyOutcomeChanged` · поставщик: `dmg-ui`

Студенту сообщают, что ментор пересмотрел итог по модулю: каким итог был и каким стал, что новый итог значит и что можно сделать; из сообщения можно перейти в «Что дальше?».

## Кому и когда
- Событие: [Ментор сменил исход модуля](../../events.md#open-school/stream/student/outcomeChanged)
- Получатели: из payload события, поля `userId`
- Экран: [🤔 Что дальше?](streamNext.md)

## Свойства

- `examples`: advanced, notAdvanced, unfinished, long, markdown

### `recipients`

```json
{
  "from": "payload",
  "fields": [
    "userId"
  ]
}
```

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamTitle` | string | да | Название потока |
| `outcome` | "advanced" \| "not_advanced" \| "unfinished" | да | Новый итог по модулю на момент события |
| `previousOutcome` | "advanced" \| "not_advanced" \| "unfinished" | да | Прежний итог по модулю, до пересмотра |

## Связи

### Исходящие

#### Ведёт на экран

- [🤔 Что дальше?](streamNext.md)

#### Уведомляется событием

- [Ментор сменил исход модуля](../../events.md#open-school/stream/student/outcomeChanged)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
