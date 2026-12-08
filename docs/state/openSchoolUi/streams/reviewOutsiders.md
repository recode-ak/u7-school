<!-- dmg-core docs gen — не править -->

# Участники без основания

Вид: Сторис (`story`) · id: `openSchoolUi/streams/reviewOutsiders`

Организатор школы видит вошедших в группу студентов без основания и исключает их из группы с подтверждением.

Код: `platform/ui/src/streams/review-outsiders/review-outsiders.story.ts`

## Вход

- Старт: [Участники без основания](groupOutsiders.md)
- Уведомление [Участник без основания](studentGroupOutsider.md), событие [Посторонний в группе студентов](../../open-school/stream/events.md#group-participant/outsiderJoined) → [Участники без основания](groupOutsiders.md)

## Связи

- → Включает: [Участники без основания](groupOutsiders.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Выведи из группы тех, у кого нет основания
- `callers`: user
- `goal`: чтобы вывести из группы студентов тех, у кого нет основания
