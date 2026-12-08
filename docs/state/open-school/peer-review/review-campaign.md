<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/peer-review/review-campaign"></a>
# Кампания отзывов

Вид: Агрегат (`aggregate`) · id: `open-school/peer-review/review-campaign` · поставщик: `dmg-core`

Окно сбора отзывов о судьбе студента потока: субъект и ментор пишут соученикам и друг другу, пока окно не закроется по времени или досрочно — возвратом ушедшего студента в поток.

## Свойства

### `state`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `context` | "stream_fate" | да | Контекст кампании: окно судьбы студента потока |
| `scopeId` | string (uuid) | да | Идентификатор скоупа кампании (для stream_fate — потока) |
| `subjectId` | string (uuid) | да | Идентификатор субъекта окна — студента, чьё событие открыло окно |
| `expiresAt` | integer | да | Время закрытия окна сбора отзывов |
| `participants` | string (uuid)[] | да | Адресуемые соученики: без субъекта и ментора, без дублей |
| `payload` | object | да | Специфика окна: исход субъекта и ментор |
| `payload.subjectOutcome` | "completed_passed" \| "completed_not_passed" \| "dropped" \| "never_started" | да | исход судьбы студента |
| `payload.mentorId` | string (uuid) | да | Идентификатор ментора потока — второго автора окна |

## Связи

### Входящие

#### Работает с агрегатом

- [Закрыть окно отзывов об уходе вернувшегося](index.md#open-school/peer-review/closeLeftCampaign)
- [Создать кампанию по судьбе студента](index.md#open-school/peer-review/createStudentCampaign)
- [Адресаты отзывов в кампании](getCampaignRecipients.md)
- [Мои кампании отзывов](getMyCampaigns.md)
- [Поводы отзывов](getReviewOccasions.md)

## Состав

| Вид | Узлов |
|---|---|
| [Событие](../../events.md#open-school/peer-review) | 1 |
| [Ошибка](../../errors.md#open-school/peer-review) | 3 |
