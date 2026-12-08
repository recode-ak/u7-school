<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/previewStreamContentSync"></a>
# Предпросмотр обновления контента потока

Вид: UC (`useCase`) · id: `open-school/stream/previewStreamContentSync` · поставщик: `dmg-core`

Сравнивает снимок потока с актуальным контентом модуля и строит план по студентам.

## Свойства

- `exposed`: false
- `type`: query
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

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `plan` | object | да | Предпросмотр обновления контента потока |
| `plan.mode` | "replace" \| "sync" \| "refused" | да | Режим: замена в наборе, синхронизация идущего, отказ |
| `plan.diff` | object | да | Различия снимка потока и нового снимка модуля |
| `plan.diff.changed` | boolean | да | снимки различаются хоть в чём-то |
| `plan.diff.projects` | object | да | Различия проектов |
| `plan.diff.lessons` | object | да | Различия уроков |
| `plan.diff.steps` | object | да | Различия шагов |
| `plan.students` | object[] | да | Идущие студенты (режим sync) |
| `plan.students[].studentId` | string (uuid) | да | Идентификатор студента |
| `plan.students[].userId` | string (uuid) | да | Идентификатор пользователя-студента |
| `plan.students[].status` | "enrolled" \| "active" \| "abandoned" \| "advanced" \| "not_advanced" \| "unfinished" \| "requested" \| "declined" | да | Статус студента: зачислен, учится, ушёл, исход модуля (пройден; пройден, но не освоен; не пройден), заявка в идущий поток или отклонённая заявка |
| `plan.students[].kind` | "in_progress" \| "not_started" | да | Студент идёт по шагам или ещё не получил ни одного |
| `plan.students[].behind` | string (uuid)[] | да | Шаги, оказавшиеся позади студента: будут зачтены |
| `plan.students[].ahead` | string (uuid)[] | да | Шаги, оказавшиеся впереди студента |
| `plan.students[].tail` | string (uuid) | нет | Идентификатор шага в хвосте: выдаст следующее действие студента |
| `plan.students[].completedAhead` | string (uuid)[] | да | Пройденные шаги, ушедшие вперёд от студента (предупреждение) |
| `plan.students[].removedPassed` | string (uuid)[] | да | Удалённые шаги с записью у студента: запись остаётся |
| `plan.students[].removesCurrent` | boolean | да | текущий шаг студента удаляется |
| `plan.affected` | string (uuid)[] | да | Студенты, которым будут зачтены шаги: их подтверждает ментор |
| `plan.blockers` | object \| object[] | да | Причины отказа; пусто — применять можно |
| `streamVersion` | integer | да | Версия потока, по которой построен план |

## Связи

### Исходящие

#### Вызывает UC

- [Снимок контента модуля](../course/getModuleSnapshot.md)

#### Отказывает ошибкой

- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)
- [Поток не найден](../../errors.md#open-school/stream/stream/STREAM_NOT_FOUND)

#### Работает с агрегатом

- [Поток](stream.md)
