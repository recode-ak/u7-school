<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamCreate"></a>
# 📝 Новый поток

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamCreate` · поставщик: `dmg-ui`

Форма нового потока по модулю: название, дата и время старта, место и кодовое слово; остальное поток берёт из модуля.

## Свойства

- `hint`: Название, старт, место и кодовое слово — остальное из модуля
- `primary`: create
- `locals`: []
- `exits`: []
- `examples`: full, bare

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `moduleId` | string (uuid) | да | Идентификатор модуля потока |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Время старта уже прошло — укажи дату и время позже текущих](../../errors.md#open-school/stream/stream/STREAM_START_IN_PAST) (field: startDate)

#### Читает UC

- [Модуль](../../open-school/course/getModule.md)
- [Номер следующего потока](../../open-school/stream/getNextStreamNumber.md)

### Входящие

#### Включает

- [Новый поток](newStream.md)

#### Ведёт на экран

- [Выбрать модуль](streamModulePick.md#openSchoolUi/streams/streamModulePick/pick)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamCreate/create"></a>📝 Создать поток `create` | Создаёт поток в наборе по модулю; название по умолчанию — «модуль - номер», поля модуля переносятся без вопроса. | hint: Название, старт, место и кодовое слово — остальное возьму из модуля; input: { title: string, startDate: string (date-time), venue: string, enrollmentKey: string } | → Вызывает UC: [Создать поток](../../open-school/stream/createStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamCreate/myStreams"></a>📋 Мои потоки `myStreams` | Список потоков ментора. | hint: Вернуться к списку своих потоков | → Ведёт на экран: [📋 Мои потоки](../mentoring/mentorStreams.md) |
| <a id="openSchoolUi/streams/streamCreate/otherModule"></a>⬅️ Другой модуль `otherModule` | Возврат к выбору модуля; введённое пропадает. | hint: Выбрать другой модуль — введённое пропадёт | → Ведёт на экран: [📦 Модуль потока](streamModulePick.md) |
