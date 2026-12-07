<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamNextChosen"></a>
# ✅ Выбор записан

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamNextChosen` · поставщик: `dmg-ui`

Итог выбора выпускника после потока: записанный выбор и что из него следует — приглашение на следующий модуль или на повтор, срок в группе у «пока не решил». Выбор и исход — своей записи (`GetStudentInStreamUcDef`): без записанного выбора — только строка «выбор не найден».

## Свойства

- `hint`: Что записано и что будет дальше
- `locals`: []
- `exits`: []
- `examples`: next, lastModule, repeat, undecided, noChoice

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

## Связи

### Исходящие

#### Читает UC

- [Модуль](../../open-school/course/getModule.md)
- [Место модуля в курсе](../../open-school/course/getModulePlace.md)
- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)

### Входящие

#### Включает

- [Что дальше?](chooseNext.md)

#### Ведёт на экран

- [🤔 Пока не решил](streamNext.md#openSchoolUi/streams/streamNext/undecided)
- [🎯 Хочу учиться дальше](streamNext.md#openSchoolUi/streams/streamNext/wantsNext)
- [🔁 Хочу повторить](streamNext.md#openSchoolUi/streams/streamNext/wantsRepeat)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 1 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamNextChosen/toStream"></a>📋 К потоку `toStream` | Карточка потока: там же можно передумать — «🤔 Что дальше?». | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
