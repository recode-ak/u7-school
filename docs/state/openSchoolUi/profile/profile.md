<!-- dmg-core docs gen — не править -->

# 👤 Профиль

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profile`

Карточка человека: имя (временное — с пометкой и опознавателем), ник-ссылка, в школе с какого дня, достижения (студент, ментор, автор), до трёх потоков с исходом и «ещё N», число полученных отзывов. Владелец (без userId или со своим) видит пометку «так твой профиль видят другие», «Имя» и «Настройки»; чужой — кнопку «Написать» по нику или, без ника, подсказку и группу сообщества. Чтения потоков, отзывов, «веду потоки», курсов и модулей декоративны: отказ скрывает свою строку или достижение.

Код: `platform/ui/src/profile/view-profile/profile.screen.ts`, `frontend/profile/logic/src/view-profile/profile.scode.ts`, `frontend/profile/chat/src/view-profile/profile.view.ts`

## Связи

- → Читает UC: [Курсы](../../open-school/course/listCourses.md), [Модули](../../open-school/course/listModules.md), [Счётчики отзывов о человеке](../../open-school/peer-review/getUserReviewStats.md), [Учёба человека](../../open-school/stream/getUserStudy.md), [Потоки](../../open-school/stream/listStreams.md), [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Профиль](viewProfile.md)
- ← Ведёт на экран: [👤 Профиль](../home/homeMenu.md#profile)
- ← Направляет исход: [Профиль](viewProfile.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="rename"></a>✏️ Имя `openSchoolUi/profile/profile/rename` | Владелец задаёт своё имя — `renameUser`; непригодное имя получает замечание у поля, пригодное ведёт выходом «Имя сохранено» обратно в карточку. | hint: Впиши имя, под которым тебя узнают ментор и одногруппники; input: { name: string } | → Вызывает UC: [Сменить имя](../../open-school/user/renameUser.md) |
| <a id="settings"></a>⚙️ Настройки `openSchoolUi/profile/profile/settings` | Владелец открывает свои настройки: часовой пояс. |  | → Ведёт на экран: [⚙️ Настройки](profileSettings.md) |

## Свойства

- `hint`: Кто этот человек и как с ним связаться
- `examples`: own, ownTemporary, other, otherNoNick, newcomer, manyStreams

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userId` | string (uuid) | нет | Идентификатор человека, чей профиль открыт; нет — свой |

### `exits`

```json
[{"name":"renamed","label":"✅ Имя сохранено","description":"Теперь другие видят тебя под этим именем."}]
```
