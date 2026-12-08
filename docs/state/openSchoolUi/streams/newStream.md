<!-- dmg-core docs gen — не править -->

# Новый поток

Вид: Сторис (`story`) · id: `openSchoolUi/streams/newStream`

Ментор открывает набор на модуль курса: выбирает модуль, называет поток, ставит день старта и при желании кодовое слово.

Код: `platform/ui/src/streams/new-stream/new-stream.story.ts`

## Вход

- Старт: [📦 Модуль потока](streamModulePick.md)
- Вход приложения [Бот платформы](../../index.md#openSchoolBot) (`newStream`) → [📦 Модуль потока](streamModulePick.md)
- Действие [➕ Создать поток](../mentoring/mentorStreams.md#create) на экране [📋 Мои потоки](../mentoring/mentorStreams.md) → [📦 Модуль потока](streamModulePick.md)

## Переходы

- [📝 Новый поток](streamCreate.md) → [📋 Мои потоки](../mentoring/mentorStreams.md) (📋 Мои потоки), [Карточка потока](streamCard.md) (📝 Создать поток), [📦 Модуль потока](streamModulePick.md) (⬅️ Другой модуль)
- [📦 Модуль потока](streamModulePick.md) → [📋 Мои потоки](../mentoring/mentorStreams.md) (📋 Мои потоки), [📝 Новый поток](streamCreate.md) (Выбрать модуль)

## Связи

- → Включает: [📝 Новый поток](streamCreate.md), [📦 Модуль потока](streamModulePick.md)
- → Ведёт в сторис: [Мои потоки](../mentoring/myStreams.md), [Поток](viewStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Мои потоки](../mentoring/myStreams.md)

## Свойства

- `hint`: Открой набор на модуль: название, дата старта и кодовое слово
- `callers`: user
- `goal`: чтобы быстро открыть набор на модуль и не заполнять его поля заново
