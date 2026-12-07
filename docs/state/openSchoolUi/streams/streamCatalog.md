<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamCatalog"></a>
# 📚 Потоки курсов

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamCatalog` · поставщик: `dmg-ui`

Потоки школы списком со значком статуса, переключатели завершённых и архивных, переход на карточку потока.

## Свойства

- `hint`: Выбери поток школы и посмотри, что в нём учат
- `locals`: []
- `examples`: actual, empty, emptyHidden, allShown

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `completed` | boolean | нет | Показать завершённые потоки; нет — скрыты |
| `archived` | boolean | нет | Показать архивные потоки; нет — скрыты |

### `exits`

```json
[
  {
    "name": "mainMenu",
    "label": "В главное меню",
    "description": "Открываю главное меню."
  }
]
```

## Связи

### Исходящие

#### Читает UC

- [Потоки](../../open-school/stream/listStreams.md)

### Входящие

#### Включает

- [Каталог потоков](browseStreams.md)

#### Ведёт на экран

- [📚 Потоки](../learning/studyHub.md#openSchoolUi/learning/studyHub/toStreams)
- [📚 Потоки](../school/schoolHub.md#openSchoolUi/school/schoolHub/streams)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamCatalog/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/streams/streamCatalog/onlyActual"></a>🔵 Только активные `onlyActual` | Возвращает каталог к набору и идущим потокам. | hint: Скрыть завершённые и архивные потоки |  |
| <a id="openSchoolUi/streams/streamCatalog/open"></a>Открыть поток `open` | Карточка потока из строки списка. | hint: Выбери поток — в карточке его программа и запись; input: { streamId: string (uuid) } | → Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamCatalog/showArchived"></a>⚫ Вкл. архивированные `showArchived` | Показывает каталог вместе с архивными потоками. | hint: Посмотреть и архивные потоки |  |
| <a id="openSchoolUi/streams/streamCatalog/showCompleted"></a>🟢 Вкл. завершённые `showCompleted` | Показывает каталог вместе с завершёнными потоками. | hint: Посмотреть и завершённые потоки |  |
