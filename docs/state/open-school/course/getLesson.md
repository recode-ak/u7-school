<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/getLesson"></a>
# Урок

Вид: UC (`useCase`) · id: `open-school/course/getLesson` · поставщик: `dmg-core`

Урок по идентификатору: неопубликованный виден автору и администратору модуля-владельца, остальным — отказ.

## Свойства

- `exposed`: false
- `type`: query
- `callers`: user, guest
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
| `lessonId` | string (uuid) | да | Идентификатор урока |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | да | Версия сущности (оптимистичная блокировка) |
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `title` | string | да | Заголовок урока |
| `additional` | string | нет | Дополнительные материалы урока |
| `status` | "draft" \| "published" \| "archived" | да | Статус урока: черновик, опубликован, в архиве |
| `estimatedMinutes` | integer | нет | Оценка длительности урока в минутах |
| `stepIds` | string (uuid)[] | да | Шаги урока по порядку прохождения |
| `mentorStepIds` | string (uuid)[] | да | Шаги урока для ментора по порядку прохождения |

## Связи

### Исходящие

#### Отказывает ошибкой

- [Урок не найден](../../errors.md#open-school/course/lesson/LESSON_NOT_FOUND)
- [Модуль не найден](../../errors.md#open-school/course/module/MODULE_NOT_FOUND)

#### Работает с агрегатом

- [Урок](lesson.md)
