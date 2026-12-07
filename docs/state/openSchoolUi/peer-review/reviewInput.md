<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/peer-review/reviewInput"></a>
# Отзыв

Вид: Экран (`screen`) · id: `openSchoolUi/peer-review/reviewInput` · поставщик: `dmg-ui`

Ввод отзыва адресату в окне кампании, в том числе перезапись прежнего текста.

## Свойства

- `hint`: Напиши отзыв — его увидят адресат и участники потока
- `primary`: write
- `locals`: []
- `examples`: toPeer, toMentorCompleted, toMentorDropped, toMentorNeverStarted, mentorToStudent, rewrite, rewriteUnnamed, rewriteLong, closed, missing, noRecipient

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `campaignId` | string (uuid) | да | Идентификатор кампании |
| `recipientId` | string (uuid) | да | Идентификатор адресата отзыва |

### `exits`

```json
[
  {
    "name": "sent",
    "label": "✅ Отзыв отправлен",
    "description": "Его увидят адресат и участники потока."
  },
  {
    "name": "updated",
    "label": "✏️ Отзыв обновлён",
    "description": "Новый текст заменил прежний."
  }
]
```

## Связи

### Исходящие

#### Перехватывает ошибку

- [Адресат недоступен по политике для роли автора](../../errors.md#open-school/peer-review/review/REVIEW_RECIPIENT_NOT_ALLOWED)
- [Возможность оставлять отзывы закрыта: срок кампании истёк](../../errors.md#open-school/peer-review/review/REVIEW_WINDOW_CLOSED)
- [Кампания отзывов не найдена](../../errors.md#open-school/peer-review/review-campaign/REVIEW_CAMPAIGN_NOT_FOUND)

#### Читает UC

- [Адресаты отзывов в кампании](../../open-school/peer-review/getCampaignRecipients.md)
- [Мои кампании отзывов](../../open-school/peer-review/getMyCampaigns.md)
- [Мой отзыв адресату](../../open-school/peer-review/getMyReview.md)
- [Поток](../../open-school/stream/getStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Отзывы](writeReviews.md)

#### Ведёт на экран

- [Написать отзыв](reviewCampaign.md#openSchoolUi/peer-review/reviewCampaign/open)
- [Открыть окно](reviewHub.md#openSchoolUi/peer-review/reviewHub/open)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/peer-review/reviewInput/guide"></a>❔ Как писать отзыв `guide` | Справка по отзыву. | hint: Короткие принципы честного и полезного отзыва | → Ведёт на экран: [Как писать отзыв](reviewGuide.md) |
| <a id="openSchoolUi/peer-review/reviewInput/hub"></a>↩️ Мои отзывы `hub` | Хаб отзывов с первой страницы: выход из тупика, когда пути «Назад» нет. | hint: К списку окон отзывов | → Ведёт на экран: [💬 Мои отзывы](reviewHub.md) |
| <a id="openSchoolUi/peer-review/reviewInput/write"></a>✍️ Написать `write` | Записывает отзыв адресату; повтор перезаписывает текст. | hint: Просто отправь текст отзыва сообщением; input: { text: string } | → Вызывает UC: [Написать отзыв](../../open-school/peer-review/createReview.md) |
