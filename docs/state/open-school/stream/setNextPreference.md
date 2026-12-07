<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/setNextPreference"></a>
# Выбрать, что дальше

Вид: UC (`useCase`) · id: `open-school/stream/setNextPreference` · поставщик: `dmg-core` · открыт человеку

Записывает пожелание выпускника о следующем шаге обучения: учиться дальше, повторить модуль или пока не решать.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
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
| `streamId` | string (uuid) | да | Идентификатор потока |
| `preference` | "wants_next" \| "wants_repeat" \| "undecided" | да | пожелания о следующем шаге обучения |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `changed` | boolean | да | Выбор что-то изменил |

## Связи

### Исходящие

#### Публикует

- [Студент выбрал, что дальше](../../events.md#open-school/stream/student/nextPreferenceChosen)

#### Отказывает ошибкой

- [«Дальше» доступно только при итоге «Пройден».](../../errors.md#open-school/stream/student/STUDENT_NEXT_NOT_ALLOWED)
- [Выбор «что дальше» — только после завершения потока](../../errors.md#open-school/stream/student/STUDENT_NOT_COMPLETED)
- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)

#### Работает с агрегатом

- [Студент](student.md)

### Входящие

#### Вызывает UC

- [🤔 Пока не решил](../../openSchoolUi/streams/streamNext.md#openSchoolUi/streams/streamNext/undecided)
- [🎯 Хочу учиться дальше](../../openSchoolUi/streams/streamNext.md#openSchoolUi/streams/streamNext/wantsNext)
- [🔁 Хочу повторить](../../openSchoolUi/streams/streamNext.md#openSchoolUi/streams/streamNext/wantsRepeat)
