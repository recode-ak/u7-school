<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamEdit"></a>
# ✏️ Изменить поток

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamEdit` · поставщик: `dmg-ui`

Что можно изменить в потоке и как: «Описание» — название, место, описание, цель, результат, правила, аудитория и «Дополнительно»; «Дата старта» — только пока идёт набор, «Кодовое слово» — пока поток идёт (иначе форма отключена с причиной); «Убрать слово» — снимает заданное слово после подтверждения. Данные — `GetStreamUcDef` (поля, права, версия) и слово `GetStreamEnrollmentKeyUcDef`; после правки — карточка потока.

## Свойства

- `hint`: Изменить описание, дату старта или кодовое слово потока
- `locals`: []
- `exits`: []
- `examples`: enrolling, started, completed

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Поток в архиве — его не меняют](../../errors.md#open-school/stream/stream/STREAM_ARCHIVED_READONLY)
- [Набор закрыт — дату старта больше не поменять](../../errors.md#open-school/stream/stream/STREAM_ENROLLMENT_FIELDS_LOCKED)
- [Поток завершён — кодовое слово больше не меняют](../../errors.md#open-school/stream/stream/STREAM_ENROLLMENT_KEY_CLOSED)
- [Время старта уже прошло — укажи дату и время позже текущих](../../errors.md#open-school/stream/stream/STREAM_START_IN_PAST) (field: startDate)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Кодовое слово потока](../../open-school/stream/getStreamEnrollmentKey.md)

### Входящие

#### Включает

- [Поток](viewStream.md)

#### Ведёт на экран

- [✏️ Изменить](streamCard.md#openSchoolUi/streams/streamCard/edit)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 5 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamEdit/clearKey"></a>🗑️ Убрать слово `clearKey` | Убирает кодовое слово потока после подтверждения; пока поток в наборе или идёт, после завершения — отключена. Слово больше не понадобится при записи. | hint: Убрать кодовое слово — оно больше не понадобится при записи | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamEdit/editDescription"></a>✏️ Описание `editDescription` | Правка названия, места и текстов потока: описание, цель, результат, правила, аудитория, дополнительно. | hint: Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»; input: { title: string, venue: string \| null, description: string, goal: string \| null, result: string \| null, rules: string \| null, targetAudience: string \| null, additional: string \| null } | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamEdit/editKey"></a>✏️ Кодовое слово `editKey` | Правка кодового слова потока; пока идёт набор и пока поток идёт, после завершения — отключена. | hint: Кодовое слово — пока поток идёт; input: { enrollmentKey: string \| null } | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamEdit/editStart"></a>✏️ Дата старта `editStart` | Правка даты и времени старта потока; только пока идёт набор. | hint: Дата и время старта — пока идёт набор; input: { startDate: string (date-time) } | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="openSchoolUi/streams/streamEdit/toCard"></a>⬅️ К потоку `toCard` | Карточка потока без правки. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
