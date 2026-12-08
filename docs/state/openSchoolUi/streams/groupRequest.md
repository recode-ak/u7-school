<!-- dmg-core docs gen — не править -->

# Заявка в группу студентов

Вид: Экран (`screen`) · id: `openSchoolUi/streams/groupRequest`

Заявка человека без основания войти в группу студентов: имя, момент подачи, причина и действия «Принять» и «Отклонить» с подтверждением отказа; решённая заявка показывает итог.

Код: `platform/ui/src/streams/decide-group-join/group-request.screen.ts`, `frontend/streams/logic/src/decide-group-join/group-request.scode.ts`, `frontend/streams/chat/src/decide-group-join/group-request.view.ts`

## Связи

- → Перехватывает ошибку: [Участник группы не найден](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_NOT_FOUND), [Заявка уже решена](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_REQUEST_NOT_PENDING)
- → Читает UC: [Заявка на вход в группу](../../open-school/stream/getGroupJoinRequest.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Заявка в группу студентов](decideGroupJoin.md)
- ← Ведёт на экран: [Заявка в группу студентов](groupJoinRequest.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="approve"></a>✅ Принять `openSchoolUi/streams/groupRequest/approve` | Принимает заявку: человека пускают в группу студентов, он остаётся в ней по решению организатора. | hint: Пустить в группу студентов школы | → Вызывает UC: [Одобрить заявку на вход в группу](../../open-school/stream/approveJoinRequest.md) |
| <a id="decline"></a>❌ Отклонить `openSchoolUi/streams/groupRequest/decline` | Отклоняет заявку: человека в группу не пускают, бот ему ничего не пишет. | hint: Отказать — человеку бот ничего не напишет | → Вызывает UC: [Отклонить заявку на вход в группу](../../open-school/stream/declineJoinRequest.md) |

## Свойства

- `hint`: Реши, пускать ли человека в группу студентов
- `primary`: approve
- `examples`: pending, noProfile, approved, declined, long

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `participantId` | string (uuid) | да | Идентификатор участника группы |
