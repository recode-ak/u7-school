<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/reviewGuide"></a>
# Как писать отзыв

Вид: Экран (`screen`) · id: `openSchoolUi/peer-review/reviewGuide` · поставщик: `dmg-ui`

Справка по отзыву: что и как писать. Действий нет.

## Свойства

- `hint`: Короткие принципы честного и полезного отзыва
- `locals`: []
- `exits`: []
- `examples`: default

### `params`

_Полей нет._

## Связи

### Входящие

#### Включает

- [Отзывы](writeReviews.md)

#### Ведёт на экран

- [❔ Как писать отзыв](reviewInput.md#openSchoolUi/peer-review/reviewInput/guide)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/peer-review/reviewGuide/hub"></a>↩️ Мои отзывы `hub` | Хаб отзывов с первой страницы: выход из тупика, когда пути «Назад» нет. | hint: К списку окон отзывов | → Ведёт на экран: [💬 Мои отзывы](reviewHub.md) |
