<!-- dmg-core docs gen — не править -->

# Управление потоком

Вид: Сторис (`story`) · id: `openSchoolUi/streams/manageStream`

Ментор разбирается с бездействующим студентом: видит свежие дни без активности, имя и название потока, снимает студента с учёбы с подтверждением или возвращается к карточке.

Код: `platform/ui/src/streams/manage-stream/manage-stream.story.ts`

## Вход

- Старт: [🛑 Кандидат на снятие](removeCandidate.md)
- Уведомление [Кандидат на снятие](candidateNotice.md), событие [Студент — кандидат на снятие с учёбы](../../open-school/stream/events.md#student/inactivityRemoveCandidate) → [🛑 Кандидат на снятие](removeCandidate.md)

## Переходы

- [🛑 Кандидат на снятие](removeCandidate.md) → [Карточка потока](streamCard.md) (⚠️ Снять с учёбы, К потоку)

## Связи

- → Включает: [🛑 Кандидат на снятие](removeCandidate.md)
- → Ведёт в сторис: [Поток](viewStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)

## Свойства

- `hint`: Реши, снимать ли студента, который давно не занимается
- `callers`: user
- `goal`: чтобы бездействующий студент не тянул поток дальше
