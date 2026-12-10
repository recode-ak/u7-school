<!-- dmg-core docs gen — не править -->

# ⚙️ Настройки

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileSettings`

Свой часовой пояс: какой задан — город или имя зоны и смещение от UTC (или что время идёт по зоне школы); выбор города из списка (рядом смещение), своя зона по имени IANA со ссылкой на список зон и сброс к зоне школы — сброс виден, только пока зона задана.

Код: `platform/ui/src/profile/edit-profile/profile-settings.screen.ts`, `frontend/profile/logic/src/edit-profile/profile-settings.scode.ts`, `frontend/profile/chat/src/edit-profile/profile-settings.view.ts`

## Связи

- → Читает UC: [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Настройки профиля](editProfile.md)
- ← Ведёт на экран: [⚙️ Настройки](profile.md#settings)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="customZone"></a>✏️ Своя зона `openSchoolUi/profile/profileSettings/customZone` | Человек вводит имя своей зоны IANA (`Europe/Berlin`, `Asia/Dubai`) — для города вне списка; неизвестное имя получает замечание у поля. | hint: Твоего города нет в списке — впиши свою зону; input: { timeZone: string } | → Вызывает UC: [Сменить часовую зону](../../open-school/user/setTimeZone.md) |
| <a id="resetZone"></a>🏫 По зоне школы `openSchoolUi/profile/profileSettings/resetZone` | Сброс своей зоны: даты и время снова по зоне школы. Видно, только пока зона задана. | hint: Показывать время по зоне школы | → Вызывает UC: [Сменить часовую зону](../../open-school/user/setTimeZone.md) |
| <a id="setZone"></a>🕐 Часовой пояс `openSchoolUi/profile/profileSettings/setZone` | Человек выбирает город из списка — его зона становится зоной показа дат и времени. | hint: Выбери город — даты и время покажу по его времени; input: { timeZone: "Asia/Oral" \| "Asia/Aqtau" \| "Asia/Almaty" \| "Europe/Moscow" \| "Asia/Yekaterinburg" \| "Asia/Tashkent" \| "Asia/Bishkek" \| "Europe/Kyiv" \| "Europe/Berlin" \| "UTC" } | → Вызывает UC: [Сменить часовую зону](../../open-school/user/setTimeZone.md) |

## Свойства

- `hint`: Настрой, по какому времени показывать тебе даты
- `examples`: unset, set, custom

### `params`

_Полей нет._
