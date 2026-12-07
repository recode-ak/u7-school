<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/mentoring/mentorStreams"></a>
# 📋 Мои потоки

Вид: Экран (`screen`) · id: `openSchoolUi/mentoring/mentorStreams` · поставщик: `dmg-ui`

Потоки, которые человек ведёт как ментор: значок статуса и название в строке, фильтр одним выбором («набор и идёт» по умолчанию, завершённые, архив, все) и листание по 8. Строка открывает карточку потока, «➕ Создать поток» — мастер нового потока, виден ментору школы. «✍️ Написать отзывы» — когда открыто окно отзывов с ролью ментора и есть кому писать; отказ чтения окон скрывает только её. Чужих потоков в списке нет.

## Свойства

- `hint`: Потоки, которые ты ведёшь
- `locals`: []
- `examples`: live, completed, all, empty, withReviews

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `filter` | "live" \| "completed" \| "archived" \| "all" | нет | Фильтр списка: live — набор и идёт, completed, archived, all; нет — live |
| `page` | integer | нет | Номер страницы, с нуля; нет — первая |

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

- [Мои кампании отзывов](../../open-school/peer-review/getMyCampaigns.md)
- [Потоки](../../open-school/stream/listStreams.md)

### Входящие

#### Включает

- [Мои потоки](myStreams.md)

#### Ведёт на экран

- [🛠️ Менторинг](../home/homeMenu.md#openSchoolUi/home/homeMenu/mentoring)
- [📋 Мои потоки](../streams/streamCard.md#openSchoolUi/streams/streamCard/myStreams)
- [📋 Мои потоки](../streams/streamCreate.md#openSchoolUi/streams/streamCreate/myStreams)
- [📋 Мои потоки](../streams/streamModulePick.md#openSchoolUi/streams/streamModulePick/myStreams)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 10 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/mentoring/mentorStreams/all"></a>Все `all` | Все потоки независимо от статуса; скрыто, когда этот фильтр уже выбран. | hint: Показать все потоки |  |
| <a id="openSchoolUi/mentoring/mentorStreams/archived"></a>⚫ Архив `archived` | Потоки в архиве; скрыто, когда этот фильтр уже выбран. | hint: Показать потоки в архиве |  |
| <a id="openSchoolUi/mentoring/mentorStreams/completed"></a>🟢 Завершённые `completed` | Завершённые потоки; скрыто, когда этот фильтр уже выбран. | hint: Показать завершённые потоки |  |
| <a id="openSchoolUi/mentoring/mentorStreams/create"></a>➕ Создать поток `create` | Мастер нового потока с выбора модуля. | hint: Открыть набор на новый поток | → Ведёт на экран: [📦 Модуль потока](../streams/streamModulePick.md) |
| <a id="openSchoolUi/mentoring/mentorStreams/live"></a>🔵 Набор и идёт `live` | Потоки в наборе и идущие; скрыто, когда этот фильтр уже выбран. | hint: Показать потоки, которые набирают или идут |  |
| <a id="openSchoolUi/mentoring/mentorStreams/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/mentoring/mentorStreams/next"></a>След. ▶️ `next` | Следующая страница списка с тем же фильтром. | hint: Показать следующие потоки |  |
| <a id="openSchoolUi/mentoring/mentorStreams/open"></a>Открыть поток `open` | Карточка потока из строки списка. | hint: Карточка потока: студенты, управление, описание; input: { streamId: string (uuid) } | → Ведёт на экран: [Карточка потока](../streams/streamCard.md) |
| <a id="openSchoolUi/mentoring/mentorStreams/prev"></a>◀️ Пред. `prev` | Предыдущая страница списка с тем же фильтром. | hint: Вернуться к предыдущим потокам |  |
| <a id="openSchoolUi/mentoring/mentorStreams/writeReviews"></a>✍️ Написать отзывы `writeReviews` | Хаб отзывов: открытые окна, где ментор пишет отзывы студентам потока. | hint: Открыто окно отзывов — напиши о студентах своего потока | → Ведёт на экран: [💬 Мои отзывы](../peer-review/reviewHub.md) |
