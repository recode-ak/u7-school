<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/stream"></a>
# Поток

Вид: Агрегат (`aggregate`) · id: `open-school/stream/stream` · поставщик: `dmg-core`

Поток обучения по модулю курса: набор, занятия, завершение и архив.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `schoolId` | string (uuid) | да | Идентификатор школы |
| `mentorId` | string (uuid) | да | Идентификатор ментора потока |
| `moduleId` | string (uuid) | да | Идентификатор модуля потока |
| `title` | string | да | Заголовок потока |
| `description` | string | да | Описание потока |
| `startDate` | integer | да | Время начала потока |
| `venue` | string | нет | Место встречи потока: адрес или ссылка; нет — не указано |
| `status` | "enrollment" \| "active" \| "completed" \| "archived" | да | Статус потока: набор, идёт, завершён, в архиве |
| `goal` | string | нет | Цель обучения |
| `result` | string | нет | Результат обучения |
| `rules` | string | нет | Правила прохождения |
| `additional` | string | нет | Дополнительные материалы |
| `targetAudience` | string | нет | Целевая аудитория |
| `enrollmentKey` | string | нет | Кодовое слово для зачисления |
| `completedAt` | integer | нет | Время завершения потока |
| `topic` | object | нет | Тема потока в группе студентов: ссылка и момент, с которого её удаляет Job |
| `topic.handle` | string | да | Ссылка на тему в группе: <chat_id>:<thread_id> |
| `topic.removeAt` | integer | нет | Время удаления темы |
| `topic.announcedAt` | integer | нет | Время напоминания выпускникам об удалении темы |
| `topicRemovedAt` | integer | нет | Время удаления темы потока |
| `enrollmentKeyChangedAt` | integer | нет | Время последней смены кодового слова |
| `contentSnapshot` | object[] | да | Снимок контента модуля на момент создания потока |
| `contentSnapshot[].projectId` | string (uuid) | да | Идентификатор проекта |
| `contentSnapshot[].projectTitle` | string | да | Заголовок проекта |
| `contentSnapshot[].lessons` | object[] | да | Уроки проекта по порядку |
| `contentSnapshot[].lessons[].lessonId` | string (uuid) | да | Идентификатор урока |
| `contentSnapshot[].lessons[].lessonTitle` | string | да | Заголовок урока |
| `contentSnapshot[].lessons[].stepIds` | string (uuid)[] | да | Шаги урока по порядку |

### `statuses`

```json
{
  "enrollment": {
    "label": "Набор"
  },
  "active": {
    "label": "Идёт"
  },
  "completed": {
    "label": "Завершён"
  },
  "archived": {
    "label": "В архиве"
  }
}
```

### `transitions`

```json
{
  "activate": {
    "from": [
      "enrollment"
    ],
    "to": "active",
    "rejects": {
      "active": "STREAM_NOT_ENROLLING",
      "completed": "STREAM_NOT_ENROLLING",
      "archived": "STREAM_NOT_ENROLLING"
    }
  },
  "complete": {
    "from": [
      "active"
    ],
    "to": "completed",
    "rejects": {
      "enrollment": "STREAM_NOT_ACTIVE",
      "completed": "STREAM_NOT_ACTIVE",
      "archived": "STREAM_NOT_ACTIVE"
    }
  },
  "archive": {
    "from": [
      "completed"
    ],
    "to": "archived",
    "rejects": {
      "enrollment": "STREAM_NOT_COMPLETED",
      "active": "STREAM_NOT_COMPLETED",
      "archived": "STREAM_ALREADY_ARCHIVED"
    }
  }
}
```

## Связи

### Входящие

#### Работает с агрегатом

- [Запустить поток](activateStream.md)
- [Напомнить об удалении тем потоков](index.md#open-school/stream/announceTopicRemovals)
- [Отправить поток в архив](archiveStream.md)
- [Завершить поток](completeStream.md)
- [Создать поток](createStream.md)
- [Создать тему потока](index.md#open-school/stream/createStreamTopic)
- [Изменить поток](editStream.md)
- [Поток](getStream.md)
- [Кодовое слово потока](getStreamEnrollmentKey.md)
- [Шаги уроков потока](getStreamLessonSteps.md)
- [Состав потока](getStreamMembers.md)
- [Наличие потока](getStreamPresence.md)
- [Прогресс студентов потока](getStreamProgress.md)
- [Шаг потока](getStreamStep.md)
- [Кого известить об уходе студента](listAbandonmentRecipients.md)
- [Менторы курса](listCourseMentors.md)
- [Кого исключить после удаления темы потока](listStreamGroupExclusions.md)
- [Получатели групповых уведомлений потока](listStreamGroupRecipients.md)
- [Ментор потока](listStreamMentors.md)
- [Место сообщения о завершении потока](listStreamTopicPlaces.md)
- [Потоки](listStreams.md)
- [Кому предупреждение о завершении потока](listTopicWarningRecipients.md)
- [Отметить тему потока завершённой](index.md#open-school/stream/markStreamTopicFinished)
- [Предпросмотр обновления контента потока](previewStreamContentSync.md)
- [Удалить темы потоков по сроку](index.md#open-school/stream/removeStreamTopics)
- [Обновить контент потока](syncStreamContent.md)

## Состав

| Вид | Узлов |
|---|---|
| Доменное правило | 2 |
| [Событие](../../events.md#open-school/stream) | 6 |
| [Ошибка](../../errors.md#open-school/stream) | 13 |

## Доменное правило

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/stream/stream/startNotInPast"></a>Старт не в прошлом `startNotInPast` | Момент старта не раньше текущего; проверяется только изменённый старт. |  | → Отказывает ошибкой: [Время старта уже прошло — укажи дату и время позже текущих](../../errors.md#open-school/stream/stream/STREAM_START_IN_PAST)<br>← Проверяет правило: [Создать поток](createStream.md), [Изменить поток](editStream.md) |
| <a id="open-school/stream/stream/studentsSettled"></a>У всех студентов есть исход `studentsSettled` | Поток завершается, только если ни один студент не учится и не ждёт старта, а заявок без решения нет: ментор указал исход каждому и решил по заявкам. |  | → Отказывает ошибкой: [Нельзя завершить поток: есть студенты без исхода или заявки без решения. Сначала укажите исход каждому и решите по заявкам.](../../errors.md#open-school/stream/stream/STREAM_STUDENTS_IN_PROGRESS)<br>← Проверяет правило: [Завершить поток](completeStream.md) |
