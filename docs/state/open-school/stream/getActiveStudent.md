<!-- dmg-core docs gen — не править -->

# Живая запись студента

Вид: UC (`useCase`) · id: `open-school/stream/getActiveStudent` · открыт человеку

Первая живая запись студента пользователя и поток этой записи; записи нет — пусто.

Код: `platform/domain/src/stream/student/uc/get-active-student.uc.ts`, `backend/stream/src/student/uc/get-active-student.uc.ts`

## Связи

- → Работает с агрегатом: [Студент](student.md)
- ← Читает UC: [Карточка потока](../../openSchoolUi/streams/streamCard.md), [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md), [✅ Запись прошла](../../openSchoolUi/streams/streamEnrolled.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: `canReadActive` — Свой пользователь или администратор: `isActiveSelf` — Сам пользователь или `isAdmin` — Администратор; отказ: «Недостаточно прав для чтения записи студента»

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор пользователя |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `student` | object (поля — в Def) | нет | Живая запись студента |
| `stream` | object (поля — в Def) | нет | Поток живой записи |
