<!-- dmg-core docs gen — не править -->

# Кого вывести из группы по исключению постороннего

Вид: UC (`useCase`) · id: `open-school/stream/listOutsiderExclusions`

Цель реакции `exclude`: человек исключённого постороннего; он снова в списке или входа в обход нет — пусто.

Код: `platform/domain/src/stream/group-participant/uc/list-outsider-exclusions.uc.ts`, `backend/stream/src/group-participant/uc/list-outsider-exclusions.uc.ts`

## Связи

- → Работает с агрегатом: [Участник группы студентов школы](group-participant.md)
- ← Читает UC: [Исключить участника без основания из группы студентов](../../index.md#openSchoolBot/reaction-outsiderExclusion)

## Свойства

- `type`: query
- `callers`: system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `participantId` | string (uuid) | да | Идентификатор участника группы |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `community` | "students" | да | Ключ сообщества группы студентов школы |
| `person` | string (uuid) | да | Идентификатор выводимого из группы |
