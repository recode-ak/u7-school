<!-- dmg-core docs gen — не править -->

# Снимок контента модуля

Вид: UC (`useCase`) · id: `open-school/course/getModuleSnapshot` · открыт человеку

Дерево опубликованных проектов, уроков и шагов модуля на текущий момент — для других модулей.

Код: `platform/domain/src/course/module/uc/get-module-snapshot.uc.ts`, `backend/course/src/module/uc/get-module-snapshot.uc.ts`

## Связи

- → Отказывает ошибкой: [Модуль не найден](errors.md#module/MODULE_NOT_FOUND)
- → Работает с агрегатом: [Модуль](module.md)
- ← Вызывает UC: [Создать поток](../stream/createStream.md), [Использование курса](../stream/getCourseUsage.md), [Предпросмотр обновления контента потока](../stream/previewStreamContentSync.md), [Обновить контент потока](../stream/syncStreamContent.md)
- ← Читает UC: [Карточка курса](../../openSchoolUi/courses/courseCard.md), [Карточка урока](../../openSchoolUi/courses/lessonCard.md), [Карточка модуля](../../openSchoolUi/courses/moduleCard.md), [Карточка проекта](../../openSchoolUi/courses/projectCard.md), [Карточка этапа](../../openSchoolUi/courses/stageCard.md)

## Свойства

- `type`: query
- `callers`: user, guest, system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `projectId` | string (uuid) | да | Идентификатор проекта |
| `projectTitle` | string | да | Заголовок проекта |
| `lessons` | object[] (поля — в Def) | да | Уроки проекта по порядку |
