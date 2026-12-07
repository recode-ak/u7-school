<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/reviewHub"></a>
# 💬 Мои отзывы

Вид: Экран (`screen`) · id: `openSchoolUi/peer-review/reviewHub` · поставщик: `dmg-ui`

Открытые окна отзывов автора: карточка на кампанию с прогрессом, листание страницами.

## Свойства

- `hint`: Выбери окно и напиши отзыв, пока оно открыто
- `locals`: []
- `examples`: empty, student, completed, mixed, unnamedSubject, paged

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `page` | integer | да | Номер страницы хаба, с нуля |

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

- [Адресаты отзывов в кампании](../../open-school/peer-review/getCampaignRecipients.md)
- [Мои кампании отзывов](../../open-school/peer-review/getMyCampaigns.md)
- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Отзывы](writeReviews.md)

#### Ведёт на экран

- [✍️ Написать отзывы](../learning/studyHub.md#openSchoolUi/learning/studyHub/writeReviews)
- [✍️ Написать отзывы](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/writeReviews)
- [↩️ Мои отзывы](reviewCampaign.md#openSchoolUi/peer-review/reviewCampaign/hub)
- [↩️ Мои отзывы](reviewGuide.md#openSchoolUi/peer-review/reviewGuide/hub)
- [↩️ Мои отзывы](reviewInput.md#openSchoolUi/peer-review/reviewInput/hub)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/peer-review/reviewHub/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню |  |
| <a id="openSchoolUi/peer-review/reviewHub/next"></a>След. ▶️ `next` | Следующая страница хаба. | hint: Показать следующие окна |  |
| <a id="openSchoolUi/peer-review/reviewHub/open"></a>Открыть окно `open` | Кампания из строки хаба; при единственном адресате — сразу ввод отзыва. | hint: Откроется окно: список адресатов или ввод отзыва; input: { campaignId: string (uuid) } | → Ведёт на экран: [Окно отзывов](reviewCampaign.md), [Отзыв](reviewInput.md) |
| <a id="openSchoolUi/peer-review/reviewHub/prev"></a>◀️ Пред. `prev` | Предыдущая страница хаба. | hint: Вернуться к предыдущим окнам |  |
