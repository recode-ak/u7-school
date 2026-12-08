<!-- dmg-core docs gen — не править -->

# Каталог потоков

Вид: Сторис (`story`) · id: `openSchoolUi/streams/browseStreams`

Человек смотрит потоки школы по статусам — набор, идущие, завершённые и архивные — и открывает карточку потока.

Код: `platform/ui/src/streams/browse-streams/browse-streams.story.ts`

## Вход

- Старт: [📚 Потоки курсов](streamCatalog.md)
- Действие [📚 Потоки](../learning/studyHub.md#toStreams) на экране [🎓 Моя учёба](../learning/studyHub.md) → [📚 Потоки курсов](streamCatalog.md)
- Действие [📚 Потоки](../school/schoolHub.md#streams) на экране [Школа](../school/schoolHub.md) → [📚 Потоки курсов](streamCatalog.md)

## Переходы

- [📚 Потоки курсов](streamCatalog.md) → [Карточка потока](streamCard.md) (Открыть поток)

## Связи

- → Включает: [📚 Потоки курсов](streamCatalog.md)
- → Ведёт в сторис: [Поток](viewStream.md)
- ← Включает: [Бот платформы](../../index.md#openSchoolBot)
- ← Ведёт в сторис: [Моя учёба](../learning/myStudy.md), [Знакомство со школой](../school/exploreSchool.md)

## Свойства

- `hint`: Смотри, какие потоки идут в школе, и выбери свой
- `callers`: user
- `goal`: чтобы найти поток, на который хочется записаться

### `outcomes`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Человек открывает главное меню из каталога потоков.","exits":[{"screen":"openSchoolUi/streams/streamCatalog","exit":"mainMenu"}],"after":"home"}]
```
