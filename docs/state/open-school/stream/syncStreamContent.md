<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/syncStreamContent"></a>
# Обновить контент потока

Вид: UC (`useCase`) · id: `open-school/stream/syncStreamContent` · поставщик: `dmg-core`

Применяет актуальный снимок модуля к потоку и пересчитывает прогресс подтверждённых студентов.

## Свойства

- `exposed`: false
- `type`: command
- `callers`: user
- `personal`: false

### `policy`

```json
{
  "dmg": "rule",
  "op": "anyOf",
  "name": "canManage",
  "label": "Ментор потока или администратор",
  "denyMessage": "Недостаточно прав для управления потоком",
  "rules": [
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isStreamMentor",
      "label": "Ментор потока",
      "denyMessage": "Недостаточно прав для управления потоком"
    },
    {
      "dmg": "rule",
      "op": "rule",
      "name": "isAdmin",
      "label": "Администратор",
      "denyMessage": "Недостаточно прав для управления потоком"
    }
  ]
}
```

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `confirmedStudentIds` | string (uuid)[] | да | Студенты, чьё изменение прогресса подтверждено |
| `expectedVersion` | integer | нет | Версия потока, которую видел клиент |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `mode` | "replace" \| "sync" | да | replace — без студентов (набор), sync — с пересчётом |
| `credited` | object[] | да | Зачтённые шаги по студентам |
| `credited[].studentId` | string (uuid) | да | Идентификатор студента |
| `credited[].stepIds` | string (uuid)[] | да | Шаги, зачтённые студенту |

## Связи

### Исходящие

#### Вызывает UC

- [Снимок контента модуля](../course/getModuleSnapshot.md)

#### Публикует

- [Контент потока обновлён](../../events.md#open-school/stream/stream/contentSynced)

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)
- [Контент потока нельзя обновить: поток завершён или в архиве.](../../errors.md#open-school/stream/stream/STREAM_CONTENT_NOT_SYNCABLE)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)
- [Список затронутых студентов изменился или не подтверждён. Перепроверьте предпросмотр.](../../errors.md#open-school/stream/stream/STREAM_SYNC_NEEDS_CONFIRMATION)
- [Нельзя обновить контент: новая версия удаляет шаг, на котором стоят студенты.](../../errors.md#open-school/stream/stream/STREAM_SYNC_REMOVES_CURRENT_STEP)

#### Работает с агрегатом

- [Поток](stream.md)
