<!-- dmg-core docs gen — не править -->

# Учёба человека

Вид: UC (`useCase`) · id: `open-school/stream/getUserStudy` · открыт человеку

Участия человека в потоках — статус, причина ухода, шаги, время, даты — и итоги: с какого времени учится, последнее занятие, дни занятий, ритм по неделям. Заявки и отклонённые не входят.

Код: `platform/domain/src/stream/student/uc/get-user-study.uc.ts`, `backend/stream/src/student/uc/get-user-study.uc.ts`

## Связи

- → Работает с агрегатом: [Студент](student.md)
- ← Читает UC: [👤 Профиль](../../openSchoolUi/profile/profile.md), [✍️ Авторство](../../openSchoolUi/profile/profileAuthoring.md), [🧑‍🏫 Менторство](../../openSchoolUi/profile/profileMentoring.md), [Тебе написали](../../openSchoolUi/profile/profileMessageReceived.md), [🎓 Учёба](../../openSchoolUi/profile/profileStudy.md)

## Свойства

- `type`: query
- `callers`: user
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | да | Идентификатор человека, чья учёба нужна |

### `output`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streams` | object[] (поля — в Def) | да | Участия человека: живые первыми, затем свежие сверху; заявки и отклонённые не входят |
| `summary` | object (поля — в Def) | нет | Итоги; участий нет — нет |
