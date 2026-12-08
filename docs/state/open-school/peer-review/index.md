<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review"></a>
# Взаимные проверки

Вид: Модуль (`module`) · id: `open-school/peer-review` · поставщик: `dmg-core`

Def: `platform/domain/src/peer-review/peer-review.module.ts`

Кампании и рецензии взаимных проверок студентов.

## Свойства

- `external`: false

## Связи

### Исходящие

#### Зависит от

- [Потоки](../stream/index.md)
- [Пользователи](../user/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 2 |
| UC | 8 |
| Реакция на событие | 2 |
| Доменное правило | 2 |
| [Событие](../../events.md#open-school/peer-review) | 2 |
| [Ошибка](../../errors.md#open-school/peer-review) | 5 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Отзыв](review.md) `review` | Текстовый отзыв одного участника кампании о другом: пара (кампания, автор, адресат) уникальна, повтор перезаписывает текст. |  |
| [Кампания отзывов](review-campaign.md) `review-campaign` | Окно сбора отзывов о судьбе студента потока: субъект и ментор пишут соученикам и друг другу, пока окно не закроется по времени или досрочно — возвратом ушедшего студента в поток. |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Написать отзыв](createReview.md) `createReview` | Записывает отзыв автора окна об адресате; повтор той же пары перезаписывает текст. | exposed: false; type: command; callers: user; personal: false |
| [Адресаты отзывов в кампании](getCampaignRecipients.md) `getCampaignRecipients` | Адресаты отзывов автора в окне кампании с отметкой «мой отзыв уже есть», роль автора, ментор, исход субъекта и остаток окна. | exposed: false; type: query; callers: user; personal: false |
| [Мои кампании отзывов](getMyCampaigns.md) `getMyCampaigns` | Живые кампании отзывов, где пользователь — субъект окна или ментор потока: роль, остаток окна и прогресс отзывов. | exposed: false; type: query; callers: user; personal: false |
| [Мой отзыв адресату](getMyReview.md) `getMyReview` | Текст моего отзыва адресату в кампании, если он уже написан. | exposed: false; type: query; callers: user; personal: false |
| [Поводы отзывов](getReviewOccasions.md) `getReviewOccasions` | Кампании отзывов по id: контекст, субъект, исход, ментор и момент итога — повод в карточке отзыва. | exposed: false; type: query; callers: user; personal: false |
| [Отзывы мне](listMyReviews.md) `listMyReviews` | Плоский список отзывов, адресованных пользователю. | exposed: false; type: query; callers: user; personal: false |
| [Факты отзывов скоупа](listScopeFacts.md) `listScopeFacts` | Есть ли в скоупе отзывы и сколько их. | exposed: false; type: query; callers: user; personal: false |
| [Отзывы скоупов](listScopeReviews.md) `listScopeReviews` | Отзывы списка скоупов по адресатам: группы в порядке первого появления, внутри — по времени создания. | exposed: false; type: query; callers: user; personal: false |

## Реакция на событие

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/peer-review/closeLeftCampaign"></a>Закрыть окно отзывов об уходе вернувшегося `closeLeftCampaign` | Когда ушедший студент возвращается в поток, окно отзывов о его уходе закрывается в момент возврата; написанные отзывы остаются, новые в этом окне не принимаются. |  | → Подписана на: [Студент возвращён в поток](../../events.md#open-school/stream/student/reinstated)<br>→ Работает с агрегатом: [Кампания отзывов](review-campaign.md) |
| <a id="open-school/peer-review/createStudentCampaign"></a>Создать кампанию по судьбе студента `createStudentCampaign` | Когда студент завершил модуль потока или ушёл с него, открывается окно отзывов о его судьбе для него самого и ментора; повтор того же вида судьбы для пары (поток, студент) кампанию не создаёт, а вернувшийся и завершивший студент получает окно «завершил» рядом с прежним окном «ушёл». |  | → Вызывает UC: [Состав потока](../stream/getStreamMembers.md)<br>→ Публикует: [Кампания отзывов создана](../../events.md#open-school/peer-review/review-campaign/created)<br>→ Подписана на: [Студент снят с учёбы](../../events.md#open-school/stream/student/abandoned), [Студент завершил модуль потока](../../events.md#open-school/stream/student/completed)<br>→ Работает с агрегатом: [Кампания отзывов](review-campaign.md) |
