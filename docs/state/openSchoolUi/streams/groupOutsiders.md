<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/groupOutsiders"></a>
# Участники без основания

Вид: Экран (`screen`) · id: `openSchoolUi/streams/groupOutsiders` · поставщик: `dmg-ui`

Вошедшие в группу студентов без основания: имя, ник и момент входа, действие «Исключить» у каждой строки с подтверждением.

## Свойства

- `hint`: Выведи из группы тех, у кого нет основания
- `locals`: []
- `exits`: []
- `examples`: list, empty, long

### `params`

_Полей нет._

## Связи

### Исходящие

#### Перехватывает ошибку

- [У участника появилось основание — исключать нечего](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_HAS_BASIS)
- [Участник группы не найден](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_FOUND)
- [Участник уже не в списке](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_OUTSIDER)

#### Читает UC

- [Участники без основания](../../open-school/stream/listGroupOutsiders.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Участники без основания](reviewOutsiders.md)

#### Ведёт на экран

- [Участник без основания](studentGroupOutsider.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/groupOutsiders/exclude"></a>🚪 Исключить `exclude` | Исключает выбранного участника из группы студентов; вернуться он сможет по ссылке с заявкой. | hint: Вывести участника из группы студентов; input: { participantId: string (uuid) } | → Вызывает UC: [Исключить постороннего из группы](../../open-school/stream/excludeOutsider.md) |
