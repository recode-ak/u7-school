<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/studyOutcome"></a>
# 🎓 Итог по модулю

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/studyOutcome` · поставщик: `dmg-ui`

Студенту сообщают итог по модулю и ведут в «Что дальше?»: учиться дальше, повторить модуль или пока не решать.

## Кому и когда
- Событие: [Студент завершил модуль потока](../../events.md#open-school/stream/student/completed)
- Получатели: из payload события, поля `userId`
- Экран: [🤔 Что дальше?](streamNext.md)

## Свойства

- `examples`: advanced, advancedLastModule, notAdvanced, unfinished, long, markdown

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
| `outcome` | "advanced" \| "not_advanced" \| "unfinished" | да | Итог по модулю на момент события |
| `isLastModule` | true | нет | Модуль последний в курсе: поздравление «Курс пройден» |

## Связи

### Исходящие

#### Ведёт на экран

- [🤔 Что дальше?](streamNext.md)

#### Уведомляется событием

- [Студент завершил модуль потока](../../events.md#open-school/stream/student/completed)

#### Читает UC

- [Место модуля в курсе](../../open-school/course/getModulePlace.md)
- [Поток](../../open-school/stream/getStream.md)

### Входящие

#### Включает

- [Бот платформы](../../index.md#openSchoolBot)
