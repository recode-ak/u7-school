<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/createStream"></a>
# Создать поток

Вид: UC (`useCase`) · id: `open-school/stream/createStream` · поставщик: `dmg-core` · открыт человеку

Создаёт поток по модулю курса с набором студентов, расходует следующий номер школы (UC в название его не подставляет) и фиксирует снимок контента модуля.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "rule",
  "name": "canCreate",
  "label": "Ментор школы",
  "denyMessage": "Создать поток может ментор школы"
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `title` | string | да | Заголовок потока |
| `description` | string | да | Описание потока |
| `moduleId` | string (uuid) | да | Идентификатор модуля потока |
| `startDate` | integer | да | Время начала потока |
| `venue` | string | нет | Место встречи потока: адрес или ссылка; нет — не указано |
| `goal` | string | нет | Цель обучения |
| `result` | string | нет | Результат обучения |
| `rules` | string | нет | Правила прохождения |
| `additional` | string | нет | Дополнительные материалы |
| `targetAudience` | string | нет | Целевая аудитория |
| `enrollmentKey` | string | нет | Кодовое слово для зачисления; не задано — запись свободная |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор сущности |

## Связи

### Исходящие

#### Вызывает UC

- [Снимок контента модуля](../course/getModuleSnapshot.md)

#### Проверяет правило

- [Старт не в прошлом](stream.md#open-school/stream/stream/startNotInPast)

#### Публикует

- [Поток создан](../../events.md#open-school/stream/stream/created)

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)
- [Время старта уже прошло — укажи дату и время позже текущих](../../errors.md#open-school/stream/stream/STREAM_START_IN_PAST)

#### Работает с агрегатом

- [Поток](stream.md)

### Входящие

#### Вызывает UC

- [📝 Создать поток](../../openSchoolUi/streams/streamCreate.md#openSchoolUi/streams/streamCreate/create)
