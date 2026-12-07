<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/course/module"></a>
# Модуль

Вид: Агрегат (`aggregate`) · id: `open-school/course/module` · поставщик: `dmg-core`

Модуль курса: проекты из уроков; публикуется для обучения, архив — для снятых с обучения.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `title` | string | да | Заголовок модуля |
| `description` | string | да | Описание модуля |
| `authorId` | string (uuid) | да | Идентификатор автора |
| `targetAudience` | string | нет | Целевая аудитория |
| `goal` | string | нет | Цель обучения |
| `result` | string | нет | Результат обучения |
| `rules` | string | нет | Правила прохождения |
| `additional` | string | нет | Дополнительные материалы |
| `tags` | string[] | нет | Теги: Веб, js, JavaScript |
| `status` | "draft" \| "published" \| "archived" | да | Статус модуля: черновик, опубликован, в архиве |
| `projects` | object[] | да | Проекты модуля по порядку прохождения |
| `projects[].uuid` | string (uuid) | да | Идентификатор проекта |
| `projects[].title` | string | да | Заголовок проекта |
| `projects[].goal` | string | нет | Цель проекта |
| `projects[].result` | string | нет | Результат проекта |
| `projects[].additional` | string | нет | Дополнительные материалы проекта |
| `projects[].status` | "draft" \| "published" \| "archived" | да | Статус проекта: черновик, опубликован, в архиве |
| `projects[].lessonIds` | string (uuid)[] | да | Уроки проекта по порядку прохождения |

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

- [Модуль](getModule.md)
- [Снимок контента модуля](getModuleSnapshot.md)
- [Модули](listModules.md)

## Состав

| Вид | Узлов |
|---|---|
| [Ошибка](../../errors.md#open-school/course) | 1 |
