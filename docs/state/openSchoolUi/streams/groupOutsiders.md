<!-- dmg-core docs gen — не править -->

# Участники без основания

Вид: Экран (`screen`) · id: `openSchoolUi/streams/groupOutsiders`

Вошедшие в группу студентов без основания: имя, ник и момент входа, действие «Исключить» у каждой строки с подтверждением.

Код: `platform/ui/src/streams/review-outsiders/group-outsiders.screen.ts`, `frontend/streams/logic/src/review-outsiders/group-outsiders.scode.ts`, `frontend/streams/chat/src/review-outsiders/group-outsiders.view.ts`

## Связи

- → Перехватывает ошибку: [У участника появилось основание — исключать нечего](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_HAS_BASIS), [Участник группы не найден](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_NOT_FOUND), [Участник уже не в списке](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_NOT_OUTSIDER)
- → Читает UC: [Участники без основания](../../open-school/stream/listGroupOutsiders.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Участники без основания](reviewOutsiders.md)
- ← Ведёт на экран: [Участник без основания](studentGroupOutsider.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="exclude"></a>🚪 Исключить `openSchoolUi/streams/groupOutsiders/exclude` | Исключает выбранного участника из группы студентов; вернуться он сможет по ссылке с заявкой. | hint: Вывести участника из группы студентов; input: { participantId: string (uuid) } | → Вызывает UC: [Исключить постороннего из группы](../../open-school/stream/excludeOutsider.md) |

## Свойства

- `hint`: Выведи из группы тех, у кого нет основания
- `examples`: list, empty, long

### `params`

_Полей нет._
