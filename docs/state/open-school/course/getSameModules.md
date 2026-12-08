<!-- dmg-core docs gen — не править -->

# Тот же модуль

Вид: UC (`useCase`) · id: `open-school/course/getSameModules`

Какие из переданных модулей исторически тот же модуль, что указанный, — для других модулей.

Код: `platform/domain/src/course/course/uc/get-same-modules.uc.ts`, `backend/course/src/course/uc/get-same-modules.uc.ts`

## Связи

- → Работает с агрегатом: [Курс](course.md)
- ← Вызывает UC: [Отметить желание реализованным](../wish/index.md#fulfillWish), [Пригласить желающих при открытии набора](../wish/index.md#inviteWishers)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля |
| `moduleIds` | string (uuid)[] | да | Модули-кандидаты, идентичность которых проверяется |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleIds` | string (uuid)[] | да | Те из модулей-кандидатов, что исторически тот же модуль |
