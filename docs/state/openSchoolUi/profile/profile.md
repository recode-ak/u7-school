<!-- dmg-core docs gen — не править -->

# 👤 Профиль

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profile`

Карточка человека: имя (временное — «Без имени», как есть), ник-ссылка, в школе с какого дня, сводка участия — сколько потоков учился, сколько вёл, сколько курсов и модулей написал (только то, что есть). Владелец (без userId или со своим) видит «Имя» и «Настройки»; чужой — без ника, подсказку со ссылкой на группу сообщества. Кнопки окон «Студенчество», «Менторство» и «Авторство» — у всех, по участию. Чтения потоков, «веду потоки», курсов и модулей декоративны: отказ скрывает свою строку.

Код: `platform/ui/src/profile/view-profile/profile.screen.ts`, `frontend/profile/logic/src/view-profile/profile.scode.ts`, `frontend/profile/chat/src/view-profile/profile.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md), [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [👤 Профиль](../home/homeMenu.md#profile), [👤 Профиль](../mentoring/studentHistory.md#profile), [👤 Профиль](../streams/enrollmentRequest.md#profile), [👤 Профиль](../streams/groupRequest.md#profile), [👤 Ментор](../streams/streamCard.md#profile), [👤 Профиль](../streams/studentCard.md#profile)
- ← Направляет исход: [Профиль](viewProfile.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profile/authoring` | Окно «Авторство»: по карточке на курс и опубликованный модуль человека. Видно всем, если человек их написал. | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="mentoring"></a>🧭 Менторство `openSchoolUi/profile/profile/mentoring` | Окно «Менторство»: по карточке на поток, который вёл человек, — даты, студенты и их исходы. Видно всем, если человек вёл потоки. | hint: Какие потоки вёл человек | → Ведёт на экран: [🧭 Менторство](profileMentoring.md) |
| <a id="rename"></a>✏️ Имя `openSchoolUi/profile/profile/rename` | Владелец задаёт своё имя — `renameUser`; непригодное имя получает замечание у поля, пригодное ведёт выходом «Имя сохранено» обратно в карточку. | hint: Впиши имя, под которым тебя узнают ментор и одногруппники; input: { name: string } | → Вызывает UC: [Сменить имя](../../open-school/user/renameUser.md) |
| <a id="settings"></a>⚙️ Настройки `openSchoolUi/profile/profile/settings` | Владелец открывает свои настройки: часовой пояс. |  | → Ведёт на экран: [⚙️ Настройки](profileSettings.md) |
| <a id="study"></a>🎓 Студенчество `openSchoolUi/profile/profile/study` | Карточка студента по человеку: потоки, где он учился, по одной карточке с итогами учёбы, прогрессом и временем. Видно всем, если человек учился. | hint: Где и как человек учился | → Ведёт на экран: [🎓 Карточка студента](../streams/studentCard.md) |

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `examples`: own, ownTemporary, other, otherNoNick, newcomer, everything

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | нет | Идентификатор человека, чей профиль открыт; нет — свой |

### `exits`

```json
[{"name":"renamed","label":"✅ Имя сохранено","description":"Теперь другие видят тебя под этим именем."}]
```
