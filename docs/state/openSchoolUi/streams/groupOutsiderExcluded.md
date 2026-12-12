<!-- dmg-core docs gen — не править -->

# Тебя исключили из группы

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/groupOutsiderExcluded`

Человеку, которого организатор исключил из группы студентов, сообщают: он больше не в группе, группа — для студентов, менторов и организаторов школы; слово организатора, если оно есть; как вернуться — записаться на поток или попроситься обратно кнопкой со ссылкой; кнопка на раздел «Школа».

Код: `platform/ui/src/streams/review-outsiders/group-outsider-excluded.notification.ts`, `frontend/streams/logic/src/review-outsiders/group-outsider-excluded.ncode.ts`, `frontend/streams/chat/src/review-outsiders/group-outsider-excluded.view.ts`

## Получатели

из payload события, поля `userId`

## Связи

- → Ведёт на экран: [Школа](../school/schoolHub.md)
- → Уведомляется событием: [Посторонний исключён из группы студентов](../../open-school/stream/events.md#group-participant/outsiderExcluded)
- → Читает UC: [Ссылка в группу с заявкой](../../open-school/stream/getGroupRequestLink.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Состав

| Вид | Узлов |
|---|---|
| Действие уведомления | 1 |

## Действие уведомления

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="askBack"></a>🙋 Попроситься обратно `openSchoolUi/streams/groupOutsiderExcluded/askBack` | Ссылка школы на группу с заявкой — исключённый просится обратно, организаторы увидят просьбу; адреса нет — кнопки нет. | link: requestUrl |  |

## Свойства

- `examples`: withNote, noNote, noLink, long, markdown

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `note` | string | нет | Слово организатора, как он его ввёл; нет — поля нет |
| `requestUrl` | string | нет | Ссылка школы в группу студентов с заявкой; домен её не отдал — поля нет |
