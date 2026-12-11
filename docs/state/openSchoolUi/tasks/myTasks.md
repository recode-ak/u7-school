<!-- dmg-core docs gen — не править -->

# 📋 Мои задачи

Вид: Экран (`screen`) · id: `openSchoolUi/tasks/myTasks`

Дела, которые ждут моего решения, по одному: «k из N», карточка дела и кнопки решения. Заявка в группу студентов — кто подал (имя и ник-ссылка) и сколько ждёт, «Принять заявку», «Отклонить заявку» с подтверждением и «Профиль» подавшего; после решения на месте карточки — следующая со строкой итога. Дел нет — «Ничего не ждёт твоего решения»; дело незнакомого вида — карточка без кнопок «реши по сообщению-уведомлению».

Код: `platform/ui/src/tasks/view-my-tasks/my-tasks.screen.ts`, `frontend/tasks/logic/src/view-my-tasks/my-tasks.scode.ts`, `frontend/tasks/chat/src/view-my-tasks/my-tasks.view.ts`

## Связи

- → Перехватывает ошибку: [Участник группы не найден](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_NOT_FOUND), [Заявка уже решена](../../open-school/stream/errors.md#group-participant/GROUP_PARTICIPANT_REQUEST_NOT_PENDING)
- → Читает UC: [Заявка на вход в группу](../../open-school/stream/getGroupJoinRequest.md), [Мои задачи](../../open-school/task/listMyTasks.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Открывает экран: [Мои задачи](../../index.md#openSchoolBot/enter-tasks)
- ← Вход: [Бот платформы](../../index.md#openSchoolBot)
- ← Включает: [Мои задачи](viewMyTasks.md)
- ← Ведёт на экран: [📋 Мои задачи](../home/homeMenu.md#tasks), [След. ▶️](myTasks.md#next), [◀️ Пред.](myTasks.md#prev)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 6 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="approve"></a>✅ Принять заявку `openSchoolUi/tasks/myTasks/approve` | Принимает заявку карточки: человека пускают в группу студентов; на месте карточки — следующая со строкой итога. | hint: Пустить в группу студентов школы | → Вызывает UC: [Одобрить заявку на вход в группу](../../open-school/stream/approveJoinRequest.md) |
| <a id="decline"></a>❌ Отклонить заявку `openSchoolUi/tasks/myTasks/decline` | Отклоняет заявку карточки: человека в группу не пускают, бот ему ничего не пишет; на месте карточки — следующая со строкой итога. | hint: Отказать — человеку бот ничего не напишет | → Вызывает UC: [Отклонить заявку на вход в группу](../../open-school/stream/declineJoinRequest.md) |
| <a id="mainMenu"></a>↩️ Главное меню `openSchoolUi/tasks/myTasks/mainMenu` | Возврат в главное меню. |  |  |
| <a id="next"></a>След. ▶️ `openSchoolUi/tasks/myTasks/next` | Следующее дело — то, что ждёт меньше. | hint: Показать следующее дело | → Ведёт на экран: [📋 Мои задачи](myTasks.md) |
| <a id="prev"></a>◀️ Пред. `openSchoolUi/tasks/myTasks/prev` | Предыдущее дело — то, что ждёт дольше. | hint: Вернуться к предыдущему делу | → Ведёт на экран: [📋 Мои задачи](myTasks.md) |
| <a id="profile"></a>👤 Профиль `openSchoolUi/tasks/myTasks/profile` | Профиль подавшего заявку: имя, достижения, связь с ним; виден, когда профиль прочитан. | hint: Посмотреть профиль | → Ведёт на экран: [👤 Профиль](../profile/profile.md) |

## Свойства

- `hint`: Дела, которые ждут твоего решения
- `primary`: approve
- `examples`: request, noNick, noProfile, today, noMoment, approvedNext, declinedLast, already, empty, other, long

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `page` | integer | нет | Номер карточки с нуля; нет — первая |
| `decidedKind` | "groupJoinRequest" | нет | Вид дела, решённого последним нажатием: заявка в группу студентов |
| `decidedKey` | string (uuid) | нет | Идентификатор дела, решённого последним нажатием, у владельца: у заявки в группу — участник группы; без вида строки итога нет |
| `alreadyDecided` | boolean | нет | Решение отказало: дело уже решил кто-то другой; нет — решено этим нажатием |

### `exits`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Открываю главное меню."}]
```
