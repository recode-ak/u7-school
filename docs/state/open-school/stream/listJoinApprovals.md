<!-- dmg-core docs gen — не править -->

# Кого пустить в группу по одобренной заявке

Вид: UC (`useCase`) · id: `open-school/stream/listJoinApprovals`

Цель реакции `approve`: человек одобренной заявки; заявка ждёт решения, отклонена или её нет — пусто.

Код: `platform/domain/src/stream/group-participant/uc/list-join-approvals.uc.ts`, `backend/stream/src/group-participant/uc/list-join-approvals.uc.ts`

## Связи

- → Работает с агрегатом: [Участник группы студентов школы](group-participant.md)
- ← Читает UC: [Одобрить заявку в группу студентов](../../index.md#openSchoolBot/reaction-groupJoinApproval)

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
| `person` | string (uuid) | да | Идентификатор пускаемого в группу |
