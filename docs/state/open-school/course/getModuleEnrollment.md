<!-- dmg-core docs gen — не править -->

# Запись на модуль

Вид: UC (`useCase`) · id: `open-school/course/getModuleEnrollment`

Входит ли модуль в программу опубликованного курса, на который можно записаться, — для других модулей.

Код: `platform/domain/src/course/course/uc/get-module-enrollment.uc.ts`, `backend/course/src/course/uc/get-module-enrollment.uc.ts`

## Связи

- → Работает с агрегатом: [Курс](course.md)
- ← Вызывает UC: [Выразить желание пройти модуль](../wish/createModuleWish.md)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `enrollable` | boolean | да | Модуль входит в программу опубликованного курса и доступен для записи |
