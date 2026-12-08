<!-- dmg-core docs gen — не править -->

# Курсы, начинающиеся с модуля

Вид: UC (`useCase`) · id: `open-school/course/getCoursesStartingWithModule`

Какие из переданных курсов начинаются с модуля: он стартовый в опубликованном курсе, и курс включает его, в том числе исторически, — для других модулей.

Код: `platform/domain/src/course/course/uc/get-courses-starting-with-module.uc.ts`, `backend/course/src/course/uc/get-courses-starting-with-module.uc.ts`

## Связи

- → Работает с агрегатом: [Курс](course.md)
- ← Вызывает UC: [Пригласить желающих при открытии набора](../wish/index.md#inviteWishers)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `courseIds` | string (uuid)[] | да | Курсы-кандидаты, начало которых проверяется |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `courseIds` | string (uuid)[] | да | Те из курсов-кандидатов, что начинаются с модуля |
