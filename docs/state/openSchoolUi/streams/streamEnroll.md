<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamEnroll"></a>
# 📝 Запись на поток

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamEnroll` · поставщик: `dmg-ui`

Запись на поток: название и состояние набора из `GetStreamUcDef`, своя запись в потоке из `GetStudentInStreamUcDef`, живая запись в другом потоке из `GetActiveStudentUcDef`, кодовое слово полем и переход к подтверждению записи или заявки.

## Свойства

- `hint`: Записаться на поток: слово от ментора — сообщением
- `primary`: enterKey
- `locals`: []
- `exits`: []
- `examples`: openKey, openJoin, withMentor, withMentorNoNick, wrongOnce, wrongTwice, exhausted, runningKey, runningJoin, requested, declined, declinedLong, declinedMarkdown, left, finished, closed, liveEnrollment, enrolledHere

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

## Связи

### Исходящие

#### Перехватывает ошибку

- [Слишком много неверных слов](../../errors.md#open-school/stream/student/STUDENT_TOO_MANY_ATTEMPTS) (field: enrollmentKey)

#### Читает UC

- [Живая запись студента](../../open-school/stream/getActiveStudent.md)
- [Попытки записаться на поток](../../open-school/stream/getEnrollmentAttempts.md)
- [Поток](../../open-school/stream/getStream.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Запись на поток](enrollInStream.md)

#### Ведёт на экран

- [📝 Записаться](../courses/streamInvite.md#openSchoolUi/courses/streamInvite/enroll)
- [📝 Записаться](streamCard.md#openSchoolUi/streams/streamCard/enroll)

#### Ведёт на экран

- [Заявка отклонена](enrollmentDeclined.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 3 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamEnroll/enterKey"></a>🔑 Ввести слово `enterKey` | Зачисляет на поток с кодовым словом (в идущем потоке подаёт заявку); ответ поля уходит входом `enrollStudent`. | hint: Отправь слово сообщением — как его выдал ментор; input: { enrollmentKey: string } | → Вызывает UC: [Записаться на поток](../../open-school/stream/enrollStudent.md)<br>→ Ведёт на экран: [✅ Запись прошла](streamEnrolled.md) |
| <a id="openSchoolUi/streams/streamEnroll/join"></a>📝 Записаться `join` | Зачисляет на поток без кодового слова (в идущем потоке подаёт заявку). | hint: Записаться на этот поток | → Вызывает UC: [Записаться на поток](../../open-school/stream/enrollStudent.md)<br>→ Ведёт на экран: [✅ Запись прошла](streamEnrolled.md) |
| <a id="openSchoolUi/streams/streamEnroll/toStream"></a>К потоку `toStream` | Возврат в карточку потока — для входа по ссылке, когда пути назад нет. | hint: Вернуться к карточке потока | → Ведёт на экран: [Карточка потока](streamCard.md) |
