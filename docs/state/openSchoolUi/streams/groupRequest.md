<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/groupRequest"></a>
# Заявка в группу студентов

Вид: Экран (`screen`) · id: `openSchoolUi/streams/groupRequest` · поставщик: `dmg-ui`

Заявка человека без основания войти в группу студентов: имя, момент подачи, причина и действия «Принять» и «Отклонить» с подтверждением отказа; решённая заявка показывает итог.

## Свойства

- `hint`: Реши, пускать ли человека в группу студентов
- `primary`: approve
- `locals`: []
- `exits`: []
- `examples`: pending, noProfile, approved, declined, long

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `participantId` | string (uuid) | да | Идентификатор участника группы |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Участник группы не найден](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_NOT_FOUND)
- [Заявка уже решена](../../errors.md#open-school/stream/group-participant/GROUP_PARTICIPANT_REQUEST_NOT_PENDING)

#### Читает UC

- [Заявка на вход в группу](../../open-school/stream/getGroupJoinRequest.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Заявка в группу студентов](decideGroupJoin.md)

#### Ведёт на экран

- [Заявка в группу студентов](groupJoinRequest.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/groupRequest/approve"></a>✅ Принять `approve` | Принимает заявку: человека пускают в группу студентов, он остаётся в ней по решению организатора. | hint: Пустить в группу студентов школы | → Вызывает UC: [Одобрить заявку на вход в группу](../../open-school/stream/approveJoinRequest.md) |
| <a id="openSchoolUi/streams/groupRequest/decline"></a>❌ Отклонить `decline` | Отклоняет заявку: человека в группу не пускают, бот ему ничего не пишет. | hint: Отказать — человеку бот ничего не напишет | → Вызывает UC: [Отклонить заявку на вход в группу](../../open-school/stream/declineJoinRequest.md) |
