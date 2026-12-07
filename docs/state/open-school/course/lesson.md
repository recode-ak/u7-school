<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/lesson"></a>
# Урок

Вид: Агрегат (`aggregate`) · id: `open-school/course/lesson` · поставщик: `dmg-core`

Урок курса: шаги одного модуля; публикуется вместе с проектом, архив — для снятых с обучения.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `title` | string | да | Заголовок урока |
| `additional` | string | нет | Дополнительные материалы урока |
| `status` | "draft" \| "published" \| "archived" | да | Статус урока: черновик, опубликован, в архиве |
| `estimatedMinutes` | integer | нет | Оценка длительности урока в минутах |
| `stepIds` | string (uuid)[] | да | Шаги урока по порядку прохождения |
| `mentorStepIds` | string (uuid)[] | да | Шаги урока для ментора по порядку прохождения |

### `statuses`

```json
{
  "draft": {
    "label": "Черновик"
  },
  "published": {
    "label": "Опубликован"
  },
  "archived": {
    "label": "В архиве"
  }
}
```

### `transitions`

```json
{}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Урок](getLesson.md)

## Состав

| Вид | Узлов |
|---|---|
| [Ошибка](../../errors.md#open-school/course) | 1 |
