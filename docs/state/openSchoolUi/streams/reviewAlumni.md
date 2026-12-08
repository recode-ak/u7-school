<!-- dmg-core docs gen — не править -->

# Пересмотр выпускников

Вид: Сторис (`story`) · id: `openSchoolUi/streams/reviewAlumni`

Организатор школы видит выпускников, которым пора решить судьбу в группе студентов, отмечает людей и убирает их из группы или оставляет.

Код: `platform/ui/src/streams/review-alumni/review-alumni.story.ts`

## Вход

- Старт: [Пересмотр выпускников](alumniReview.md)
- Уведомление [Пора пересмотреть выпускников](alumniReviewDue.md), событие [Пора пересмотреть выпускников](../../open-school/stream/events.md#group-review/requested) → [Пересмотр выпускников](alumniReview.md)

## Связи

- → Включает: [Пересмотр выпускников](alumniReview.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Реши, кто остаётся в группе студентов
- `callers`: user
- `goal`: чтобы решить, кто из выпускников остаётся в группе студентов

### `outcomes`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Организатор открывает главное меню с экрана пересмотра.","exits":[{"screen":"openSchoolUi/streams/alumniReview","exit":"mainMenu"}],"after":"home"}]
```
