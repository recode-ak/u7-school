<!-- dmg-core docs gen — не править -->

# ✏️ Изменить поток

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamEdit`

Что можно изменить в потоке и как: «Описание» — название, место, описание, цель, результат, правила, аудитория и «Дополнительно»; «Набор» — старт и кодовое слово, только пока идёт набор (после старта — отключена с причиной). Данные — `GetStreamUcDef` (поля, права, версия) и слово `GetStreamEnrollmentKeyUcDef`; после правки — карточка потока.

Код: `platform/ui/src/streams/view-stream/stream-edit.screen.ts`, `frontend/streams/logic/src/view-stream/stream-edit.scode.ts`, `frontend/streams/chat/src/view-stream/stream-edit.view.ts`

## Связи

- → Перехватывает ошибку: [Поток в архиве — его не меняют](../../open-school/stream/errors.md#stream/STREAM_ARCHIVED_READONLY), [Набор закрыт — дату старта и кодовое слово больше не поменять](../../open-school/stream/errors.md#stream/STREAM_ENROLLMENT_FIELDS_LOCKED), [Время старта уже прошло — укажи дату и время позже текущих](../../open-school/stream/errors.md#stream/STREAM_START_IN_PAST) (field: startDate)
- → Читает UC: [Поток](../../open-school/stream/getStream.md), [Кодовое слово потока](../../open-school/stream/getStreamEnrollmentKey.md)
- ← Включает: [Поток](viewStream.md)
- ← Ведёт на экран: [✏️ Изменить](streamCard.md#edit)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="editDescription"></a>✏️ Описание `openSchoolUi/streams/streamEdit/editDescription` | Правка названия, места и текстов потока: описание, цель, результат, правила, аудитория, дополнительно. | hint: Название, место, описание, цель, результат, правила, аудитория и «Дополнительно»; input: { title: string, venue: string \| null, description: string, goal: string \| null, result: string \| null, rules: string \| null, targetAudience: string \| null, additional: string \| null } | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="editEnrollment"></a>✏️ Набор `openSchoolUi/streams/streamEdit/editEnrollment` | Правка даты и времени старта и кодового слова потока; только пока идёт набор. | hint: Старт и кодовое слово — до старта потока; input: { startDate: string (date-time), enrollmentKey: string \| null } | → Вызывает UC: [Изменить поток](../../open-school/stream/editStream.md)<br>→ Ведёт на экран: [Карточка потока](streamCard.md) |
| <a id="toCard"></a>⬅️ К потоку `openSchoolUi/streams/streamEdit/toCard` | Карточка потока без правки. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |

## Свойства

- `hint`: Изменить описание, старт или кодовое слово потока
- `examples`: enrolling, started

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
