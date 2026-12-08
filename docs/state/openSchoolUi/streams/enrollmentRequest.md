<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/enrollmentRequest"></a>
# 📨 Заявка в поток

Вид: Экран (`screen`) · id: `openSchoolUi/streams/enrollmentRequest` · поставщик: `dmg-ui`

Заявка человека в идущий поток: название потока, имя, момент подачи и действия «Принять» с подтверждением и «Отклонить» с обязательной причиной; решённая заявка показывает итог.

## Свойства

- `hint`: Реши, принять ли заявку в идущий поток
- `primary`: approve
- `locals`: []
- `exits`: []
- `examples`: pending, noProfile, decided, long

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |
| `studentId` | string (uuid) | да | Идентификатор записи-заявки |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Заявка уже рассмотрена](../../errors.md#open-school/stream/student/STUDENT_REQUEST_NOT_PENDING)

#### Читает UC

- [Поток](../../open-school/stream/getStream.md)
- [Заявки в поток](../../open-school/stream/listEnrollmentRequests.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Заявка в поток](decideEnrollmentRequest.md)

#### Ведёт на экран

- [Открыть заявку](enrollmentRequests.md#openSchoolUi/streams/enrollmentRequests/open)

#### Ведёт на экран

- [Заявка в поток](enrollmentRequested.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 2 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/enrollmentRequest/approve"></a>✅ Принять `approve` | Принимает заявку: человек начинает учиться в потоке с первого шага, ему уходит сообщение; после решения — список заявок. | hint: Пустить человека в поток — он получит сообщение | → Вызывает UC: [Принять заявку в поток](../../open-school/stream/approveEnrollmentRequest.md)<br>→ Ведёт на экран: [📨 Заявки](enrollmentRequests.md) |
| <a id="openSchoolUi/streams/enrollmentRequest/decline"></a>❌ Отклонить `decline` | Отклоняет заявку с причиной, которую увидит заявитель; он может подать заявку снова. Без отдельного подтверждения: подтверждением служит ввод причины. После решения — список заявок. | hint: Отказать — укажи причину, студент получит сообщение; input: { reason: string } | → Вызывает UC: [Отклонить заявку в поток](../../open-school/stream/declineEnrollmentRequest.md)<br>→ Ведёт на экран: [📨 Заявки](enrollmentRequests.md) |
