<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/reviewCampaign"></a>
# Окно отзывов

Вид: Экран (`screen`) · id: `openSchoolUi/peer-review/reviewCampaign` · поставщик: `dmg-ui`

Кампания отзывов: прогресс автора и список адресатов, о ком можно написать.

## Свойства

- `hint`: Выбери, о ком расскажешь, пока окно открыто
- `locals`: []
- `exits`: []
- `examples`: student, unnamed, dropped, neverStarted, mentor, mentorDropped, closed, missing

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `campaignId` | string (uuid) | да | Идентификатор кампании |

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

- [Открыть окно](reviewHub.md#openSchoolUi/peer-review/reviewHub/open)

#### Ведёт на экран

- [Окно отзывов о подопечном](mentorInvited.md)
- [Окно отзывов открыто](subjectInvited.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/peer-review/reviewCampaign/hub"></a>↩️ Мои отзывы `hub` | Хаб отзывов с первой страницы: выход из тупика, когда пути «Назад» нет. | hint: К списку окон отзывов | → Ведёт на экран: [💬 Мои отзывы](reviewHub.md) |
| <a id="openSchoolUi/peer-review/reviewCampaign/open"></a>Написать отзыв `open` | Ввод отзыва адресату из строки списка. | hint: Откроется ввод отзыва выбранному человеку; input: { userId: string (uuid) } | → Ведёт на экран: [Отзыв](reviewInput.md) |
