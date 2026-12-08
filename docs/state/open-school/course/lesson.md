<!-- dmg-core docs gen — не править -->

# Урок

Вид: Агрегат (`aggregate`) · id: `open-school/course/lesson`

Урок курса: шаги одного модуля; публикуется вместе с проектом, архив — для снятых с обучения.

Код: `platform/domain/src/course/lesson/lesson.ar.ts`

## Связи

- ← Работает с агрегатом: [Урок](getLesson.md)

## Состав

| Вид | Узлов |
|---|---|
| [Ошибка](errors.md) | 1 |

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
{"draft":{"label":"Черновик"},"published":{"label":"Опубликован"},"archived":{"label":"В архиве"}}
```
