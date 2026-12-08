<!-- dmg-core docs gen — не править -->

# Запись на курс

Вид: UC (`useCase`) · id: `open-school/course/getCourseEnrollment`

Доступен ли курс для записи и с какого модуля она начинается — для других модулей.

Код: `platform/domain/src/course/course/uc/get-course-enrollment.uc.ts`, `backend/course/src/course/uc/get-course-enrollment.uc.ts`

## Связи

- → Работает с агрегатом: [Курс](course.md)
- ← Вызывает UC: [Выразить желание пройти курс](../wish/createCourseWish.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseId` | string (uuid) | да | Идентификатор курса |

### `output`

Вариант 1:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `enrollable` | true | да | Курс доступен для записи |
| `startModuleId` | string (uuid) | да | Идентификатор стартового модуля: первого в линейном порядке фаз курса |

Вариант 2:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `enrollable` | false | да | Курс недоступен для записи: не найден, не опубликован, в архиве или без модулей |
