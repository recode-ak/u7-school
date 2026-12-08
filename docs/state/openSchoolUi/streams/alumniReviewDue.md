<!-- dmg-core docs gen — не править -->

# Пора пересмотреть выпускников

Вид: Уведомление (`notification`) · id: `openSchoolUi/streams/alumniReviewDue`

Организаторам школы сообщают, что пора решить, кто из выпускников остаётся в группе студентов: число людей и ссылка на экран пересмотра.

Код: `platform/ui/src/streams/review-alumni/alumni-review-due.notification.ts`, `frontend/streams/logic/src/review-alumni/alumni-review-due.ncode.ts`, `frontend/streams/chat/src/review-alumni/alumni-review-due.view.ts`

## Получатели

выход UC [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md) (ребро `recipients`), вход: ; поля выхода `userId`

## Связи

- → Ведёт на экран: [Пересмотр выпускников](alumniReview.md)
- → Уведомляется событием: [Пора пересмотреть выпускников](../../open-school/stream/events.md#group-review/requested)
- → Получатели из UC: [Организаторы школы](../../open-school/stream/listSchoolOrganizers.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `examples`: review, one, many

### `data`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `count` | integer | да | выпускников на пересмотре |
