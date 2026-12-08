<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollmentRequests"></a>
# 📨 Заявки

Вид: Экран (`screen`) · id: `openSchoolUi/streams/enrollmentRequests` · поставщик: `dmg-ui`

Ждущие заявки в идущий поток: название потока, число заявок и по 8 строк «имя — дата подачи», давние первыми. Строка открывает заявку, «⬅️ К потоку» — карточку; пустой список — слова «Заявок нет» без автоперехода.

## Свойства

- `hint`: Кто просится в идущий поток
- `locals`: []
- `exits`: []
- `examples`: page1, last, single, noName, longest, empty

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `page` | integer | нет | Номер страницы, с нуля; нет — первая |

## Связи

### Исходящие

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Заявки в поток](../../open-school/stream/listEnrollmentRequests.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Заявка в поток](decideEnrollmentRequest.md)

#### Ведёт на экран

- [✅ Принять](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/approve)
- [❌ Отклонить](enrollmentRequest.md#openSchoolUi/streams/enrollmentRequest/decline)
- [📨 Заявки](streamCard.md#openSchoolUi/streams/streamCard/requests)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 4 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/enrollmentRequests/next"></a>След. ▶️ `next` | Следующая страница списка. | hint: Показать следующие заявки |  |
| <a id="openSchoolUi/streams/enrollmentRequests/open"></a>Открыть заявку `open` | Заявка из строки списка: принять её или отклонить с причиной. | hint: Реши, принять ли заявку; input: { studentId: string (uuid) } | → Ведёт на экран: [📨 Заявка в поток](enrollmentRequest.md) |
| <a id="openSchoolUi/streams/enrollmentRequests/prev"></a>◀️ Пред. `prev` | Предыдущая страница списка. | hint: Вернуться к предыдущим заявкам |  |
| <a id="openSchoolUi/streams/enrollmentRequests/toStream"></a>⬅️ К потоку `toStream` | Возврат на карточку потока. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
