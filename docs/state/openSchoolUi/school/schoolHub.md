<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/school/schoolHub"></a>
# Школа

Вид: Экран (`screen`) · id: `openSchoolUi/school/schoolHub` · поставщик: `dmg-ui`

Визитная карточка школы: описание, менторы; вход в сообщество.

## Свойства

- `locals`: []
- `examples`: full, noMentors

### `params`

_Полей нет._

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Читает UC

- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Знакомство со школой](exploreSchool.md)

#### Ведёт на экран

- [🏫 Школа](../home/homeMenu.md#openSchoolUi/home/homeMenu/school)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/school/schoolHub/community"></a>👥 Сообщество `community` | Что даёт сообщество школы и ссылка на группу. | hint: Что даёт сообщество и как вступить в группу | → Ведёт на экран: [Сообщество школы](schoolCommunity.md) |
| <a id="openSchoolUi/school/schoolHub/info"></a>ℹ️ Инфо `info` | Адрес и контакты школы. | hint: Как нас найти и куда написать | → Ведёт на экран: [О школе](schoolInfo.md) |
| <a id="openSchoolUi/school/schoolHub/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. |  |  |
| <a id="openSchoolUi/school/schoolHub/reviews"></a>💬 Отзывы `reviews` | Отзывы студентов о менторах школы. | hint: Что студенты думают о менторах и учёбе | → Ведёт на экран: [Отзывы о школе](schoolReviews.md) |
| <a id="openSchoolUi/school/schoolHub/streams"></a>📚 Потоки `streams` | Каталог потоков школы. | hint: Какие потоки идут в школе и на какой можно записаться | → Ведёт на экран: [📚 Потоки курсов](../streams/streamCatalog.md) |
