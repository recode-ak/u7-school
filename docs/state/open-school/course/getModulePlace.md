<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getModulePlace"></a>
# Место модуля в курсе

Вид: UC (`useCase`) · id: `open-school/course/getModulePlace` · поставщик: `dmg-core` · открыт человеку

Место модуля в программе опубликованного курса: соседи по порядку и этап; модуль вне курсов — пусто. Система спрашивает следующий модуль для желания после выбора «учиться дальше».

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest, system
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "allowAll"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Идентификатор курса |
| `isFirst` | boolean | да | Модуль первый в программе курса |
| `isLast` | boolean | да | Модуль последний в программе курса |
| `prevModuleId` | string (uuid) | нет | Модуль, который идёт перед этим |
| `nextModuleId` | string (uuid) | нет | Модуль, который идёт после этого |
| `stage` | object | нет | Этап курса, в который входит модуль |
| `stage.index` | integer | да | Номер этапа в курсе с нуля |
| `stage.title` | string | да | Заголовок этапа |
| `stage.track` | string | нет | Трек этапа: tech, design |

## Связи

### Исходящие

#### Работает с агрегатом

- [Курс](course.md)

### Входящие

#### Вызывает UC

- [Желание по выбору «что дальше»](../wish/index.md#open-school/wish/wishFromNextChoice)

#### Читает UC

- [🤔 Что дальше?](../../openSchoolUi/streams/streamNext.md)
- [✅ Выбор записан](../../openSchoolUi/streams/streamNextChosen.md)
- [🎓 Итог по модулю](../../openSchoolUi/streams/studyOutcome.md)
