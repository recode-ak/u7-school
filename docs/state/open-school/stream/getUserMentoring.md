<!-- dmg-core docs gen — не править -->

# Менторство человека

Вид: UC (`useCase`) · id: `open-school/stream/getUserMentoring` · открыт человеку

Потоки, где человек — ментор: статус, даты, число участников и их исходы как есть; итоги — различных людей и исходы по всем потокам. Разбивка исходов — как у getStreamProgress. Заявки и отклонённые не считаются.

Код: `platform/domain/src/stream/stream/uc/get-user-mentoring.uc.ts`, `backend/stream/src/stream/uc/get-user-mentoring.uc.ts`

## Связи

- → Работает с агрегатом: [Поток](stream.md)
- ← Читает UC: [🧭 Менторство](../../openSchoolUi/profile/profileMentoring.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чьё менторство нужно |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streams` | object[] (поля — в Def) | да | Потоки, где человек — ментор, свежие по старту сверху; статус как есть |
| `summary` | object (поля — в Def) | нет | Итоги; потоков нет — нет |
