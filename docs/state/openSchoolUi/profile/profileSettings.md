<!-- dmg-core docs gen — не править -->

# ⚙️ Настройки

Вид: Экран (`screen`) · id: `openSchoolUi/profile/profileSettings`

Свой часовой пояс: какой задан (или что время идёт по зоне школы), выбор города из списка и сброс к зоне школы — сброс виден, только пока зона задана.

Код: `platform/ui/src/profile/edit-profile/profile-settings.screen.ts`, `frontend/profile/logic/src/edit-profile/profile-settings.scode.ts`, `frontend/profile/chat/src/edit-profile/profile-settings.view.ts`

## Связи

- → Читает UC: [Получить пользователя](../../open-school/user/getUser.md)
- ← Включает: [Настройки профиля](editProfile.md)
- ← Ведёт на экран: [⚙️ Настройки](profile.md#settings)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="resetZone"></a>🏫 По зоне школы `openSchoolUi/profile/profileSettings/resetZone` | Сброс своей зоны: даты и время снова по зоне школы. Видно, только пока зона задана. | hint: Показывать время по зоне школы | → Вызывает UC: [Сменить часовую зону](../../open-school/user/setTimeZone.md) |
| <a id="setZone"></a>🕐 Часовой пояс `openSchoolUi/profile/profileSettings/setZone` | Человек выбирает город из списка — его зона становится зоной показа дат и времени. | hint: Выбери город — даты и время покажу по его времени; input: { timeZone: "Asia/Oral" \| "Asia/Aqtau" \| "Asia/Almaty" \| "Europe/Moscow" \| "Asia/Yekaterinburg" \| "Asia/Tashkent" \| "Asia/Bishkek" \| "Europe/Kyiv" \| "Europe/Berlin" \| "UTC" } | → Вызывает UC: [Сменить часовую зону](../../open-school/user/setTimeZone.md) |

## Свойства

- `hint`: Настрой, по какому времени показывать тебе даты
- `examples`: unset, set

### `params`

_Полей нет._
