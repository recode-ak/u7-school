<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream/group-participant"></a>
# Участник группы студентов школы

Вид: Агрегат (`aggregate`) · id: `open-school/stream/group-participant` · поставщик: `dmg-core`

Участие человека в группе студентов школы: заявка на вход и вход без основания.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `userId` | string (uuid) | да | Идентификатор пользователя |
| `request` | object | нет | Заявка на вход в группу студентов школы |
| `request.status` | "pending" \| "approved" \| "declined" | да | статуса заявки на вход в группу |
| `request.by` | "basis" \| "organizer" | нет | основания одобрения заявки |
| `request.requestedAt` | integer | да | Время подачи заявки |
| `request.decidedAt` | integer | нет | Время решения по заявке |
| `outsider` | object | нет | Вход в группу студентов школы без основания |
| `outsider.since` | integer | да | Время входа в группу без основания |
| `outsider.excludedAt` | integer | нет | Время исключения из группы |

## Связи

### Входящие

#### Работает с агрегатом

- [Принять вступление в группу студентов](acceptGroupJoin.md)
- [Принять выход из группы студентов](acceptOutsiderLeave.md)
- [Одобрить заявку на вход в группу](approveJoinRequest.md)
- [Отклонить заявку на вход в группу](declineJoinRequest.md)
- [Исключить постороннего из группы](excludeOutsider.md)
- [Ссылка в группу студентов](getGroupInvite.md)
- [Заявка на вход в группу](getGroupJoinRequest.md)
- [Участники без основания](listGroupOutsiders.md)
- [Кого пустить в группу по одобренной заявке](listJoinApprovals.md)
- [Кого убрать из ожидающих по отклонённой заявке](listJoinDeclines.md)
- [Кого вывести из группы по исключению постороннего](listOutsiderExclusions.md)
- [Организаторы школы](listSchoolOrganizers.md)
- [Заявка на вход в группу студентов](requestGroupJoin.md)

## Состав

| Вид | Узлов |
|---|---|
| [Событие](../../events.md#open-school/stream) | 5 |
| [Ошибка](../../errors.md#open-school/stream) | 4 |
