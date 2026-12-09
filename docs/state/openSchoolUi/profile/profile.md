<!-- dmg-core docs gen — не править -->

# 👤 Профиль

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profile`

Карточка человека: имя (временное — с пометкой и опознавателем), ник-ссылка, в школе с какого дня, достижения (студент, ментор, автор), до трёх потоков с исходом и «ещё N», число полученных отзывов. Владелец (без userId или со своим) видит пометку «так твой профиль видят другие», «Имя», «Настройки» и «Отзывы мне»; чужой — «Отзывы», «Написать» (сообщение через бота; отключена, если человек остановил бота, — с подсказкой написать по нику или в группе сообщества) и, без ника, подсказку со ссылкой на группу сообщества. Кнопки окон «Учёба», «Менторство» и «Авторство» — у всех, по достижениям. Чтения потоков, отзывов, «веду потоки», курсов и модулей декоративны: отказ скрывает свою строку или достижение.

Код: `platform/ui/src/profile/view-profile/profile.screen.ts`, `frontend/profile/logic/src/view-profile/profile.scode.ts`, `frontend/profile/chat/src/view-profile/profile.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Счётчики отзывов о человеке](../../open-school/peer-review/getUserReviewStats.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md), [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [👤 Профиль](../home/homeMenu.md#profile), [👤 Профиль](../mentoring/studentHistory.md#profile), [👤 Профиль](profileMessageSent.md#profile), [👤 Профиль](../streams/enrollmentRequest.md#profile), [👤 Профиль](../streams/groupRequest.md#profile), [👤 Профиль](../streams/streamCard.md#profile), [👤 Профиль](../streams/streamStudents.md#profile)
- ← Ведёт на экран: [Тебе написали](profileMessageReceived.md)
- ← Направляет исход: [Профиль](viewProfile.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 8 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="authoring"></a>✍️ Авторство `openSchoolUi/profile/profile/authoring` | Окно «Авторство»: курсы и опубликованные модули человека. Видно всем, у кого есть достижение «автор». | hint: Что написал человек | → Ведёт на экран: [✍️ Авторство](profileAuthoring.md) |
| <a id="mentoring"></a>🧑‍🏫 Менторство `openSchoolUi/profile/profile/mentoring` | Окно «Менторство»: потоки, которые вёл человек, и исходы студентов. Видно всем, у кого есть достижение «ментор». | hint: Какие потоки вёл человек | → Ведёт на экран: [🧑‍🏫 Менторство](profileMentoring.md) |
| <a id="message"></a>✉️ Написать `openSchoolUi/profile/profile/message` | Чужой открывает форму сообщения человеку через бота; у владельца кнопки нет. Отключена, если человек остановил бота: причина называет его имя, подсказка — другой путь связи. | hint: Написать человеку через бота | → Ведёт на экран: [✉️ Написать](profileMessage.md) |
| <a id="myReviews"></a>📥 Отзывы мне `openSchoolUi/profile/profile/myReviews` | Владелец открывает отзывы о себе (`listMyReviews`); видно, когда число отзывов известно, и при нуле. | hint: Что обо мне пишут | → Ведёт на экран: [📥 Отзывы](profileReviews.md) |
| <a id="rename"></a>✏️ Имя `openSchoolUi/profile/profile/rename` | Владелец задаёт своё имя — `renameUser`; непригодное имя получает замечание у поля, пригодное ведёт выходом «Имя сохранено» обратно в карточку. | hint: Впиши имя, под которым тебя узнают ментор и одногруппники; input: { name: string } | → Вызывает UC: [Сменить имя](../../open-school/user/renameUser.md) |
| <a id="reviews"></a>📥 Отзывы `openSchoolUi/profile/profile/reviews` | Чужой открывает отзывы о человеке (`listReviewsAbout`); видно, когда число отзывов известно, и при нуле. | hint: Что пишут об этом человеке | → Ведёт на экран: [📥 Отзывы](profileReviews.md) |
| <a id="settings"></a>⚙️ Настройки `openSchoolUi/profile/profile/settings` | Владелец открывает свои настройки: часовой пояс. |  | → Ведёт на экран: [⚙️ Настройки](profileSettings.md) |
| <a id="study"></a>🎓 Учёба `openSchoolUi/profile/profile/study` | Окно «Учёба»: потоки человека с исходом, датами, шагами и итоги. Видно всем, у кого есть достижение «студент». | hint: Где и как человек учился | → Ведёт на экран: [🎓 Учёба](profileStudy.md) |

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `examples`: own, ownTemporary, other, otherNoNick, otherBlocked, otherBlockedNoNick, newcomer, manyStreams

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | нет | Идентификатор человека, чей профиль открыт; нет — свой |

### `exits`

```json
[{"name":"renamed","label":"✅ Имя сохранено","description":"Теперь другие видят тебя под этим именем."}]
```
