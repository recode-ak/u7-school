<!-- dmg-core docs gen — не править -->

# Кого убрать из ожидающих по отклонённой заявке

Вид: UC (`useCase`) · id: `open-school/stream/listJoinDeclines`

Цель реакции `decline`: человек отклонённой заявки; заявка ждёт решения, одобрена или её нет — пусто.

Код: `platform/domain/src/stream/group-participant/uc/list-join-declines.uc.ts`, `backend/stream/src/group-participant/uc/list-join-declines.uc.ts`

## Связи

- → Работает с агрегатом: [Участник группы студентов школы](group-participant.md)
- ← Читает UC: [Отклонить заявку в группу студентов](../../index.md#openSchoolBot/reaction-groupJoinDecline)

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
| `person` | string (uuid) | да | Идентификатор убираемого из ожидающих |
