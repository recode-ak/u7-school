<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="openSchoolUi/streams/streamCard"></a>
# Карточка потока

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamCard` · поставщик: `dmg-ui`

Поток: описание, ментор, старт, студенты, отзывы и действия по правам — запись, уход из потока, программа, детали, запуск, завершение, архив и правка (отдельный экран). Недоступное человеку — скрыто: «Записаться» и «Что дальше?» видны, только когда их можно нажать.

## Свойства

- `hint`: Что за поток, кто ведёт и как записаться
- `locals`: []
- `examples`: viewer, enrolled, graduate, otherStream, mentor, mentorRequests, organizer, started, longDescription

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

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

#### Перехватывает ошибку

- [Студент не найден](../../errors.md#open-school/stream/student/STUDENT_NOT_FOUND)
- [Нельзя снять студента с учёбы: он уже не учится.](../../errors.md#open-school/stream/student/STUDENT_NOT_STUDYING)

#### Читает UC

- [Модуль](../../open-school/course/getModule.md)
- [Факты отзывов скоупа](../../open-school/peer-review/listScopeFacts.md)
- [Живая запись студента](../../open-school/stream/getActiveStudent.md)
- [Ссылка в группу студентов](../../open-school/stream/getGroupInvite.md)
- [Поток](../../open-school/stream/getStream.md)
- [Кодовое слово потока](../../open-school/stream/getStreamEnrollmentKey.md)
- [Состав потока](../../open-school/stream/getStreamMembers.md)
- [Запись студента в потоке](../../open-school/stream/getStudentInStream.md)
- [Заявки в поток](../../open-school/stream/listEnrollmentRequests.md)
- [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)

### Входящие

#### Включает

- [Поток](viewStream.md)

#### Ведёт на экран

- [⬅️ К потоку](../learning/streamProgram.md#openSchoolUi/learning/streamProgram/toStream)
- [📋 Поток](../learning/studyHub.md#openSchoolUi/learning/studyHub/toStream)
- [📋 Поток](../learning/studyProgress.md#openSchoolUi/learning/studyProgress/toStream)
- [Открыть поток](../mentoring/mentorStreams.md#openSchoolUi/mentoring/mentorStreams/open)
- [⬅️ К потоку](../peer-review/scopeReviews.md#openSchoolUi/peer-review/scopeReviews/toStream)
- [⬅️ К потоку](enrollmentRequests.md#openSchoolUi/streams/enrollmentRequests/toStream)
- [⚠️ Снять с учёбы](removeCandidate.md#openSchoolUi/streams/removeCandidate/markAbandoned)
- [К потоку](removeCandidate.md#openSchoolUi/streams/removeCandidate/toStream)
- [Открыть поток](streamCatalog.md#openSchoolUi/streams/streamCatalog/open)
- [📝 Создать поток](streamCreate.md#openSchoolUi/streams/streamCreate/create)
- [🗑️ Убрать слово](streamEdit.md#openSchoolUi/streams/streamEdit/clearKey)
- [✏️ Описание](streamEdit.md#openSchoolUi/streams/streamEdit/editDescription)
- [✏️ Кодовое слово](streamEdit.md#openSchoolUi/streams/streamEdit/editKey)
- [✏️ Дата старта](streamEdit.md#openSchoolUi/streams/streamEdit/editStart)
- [⬅️ К потоку](streamEdit.md#openSchoolUi/streams/streamEdit/toCard)
- [К потоку](streamEnroll.md#openSchoolUi/streams/streamEnroll/toStream)
- [К потоку](streamEnrolled.md#openSchoolUi/streams/streamEnrolled/toStream)
- [К потоку](streamLeft.md#openSchoolUi/streams/streamLeft/toStream)
- [К потоку](streamNext.md#openSchoolUi/streams/streamNext/toStream)
- [📋 К потоку](streamNextChosen.md#openSchoolUi/streams/streamNextChosen/toStream)
- [⬅️ К потоку](streamStudents.md#openSchoolUi/streams/streamStudents/toStream)

#### Ведёт на экран

- [Студент покинул группу](studentGroupLeft.md)
- [Студент покинул учёбу](studentLeft.md)
- [Ты снят с учёбы](studentRemoved.md)
- [Учёба стоит](studyStalled.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 14 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="openSchoolUi/streams/streamCard/activate"></a>🚀 Запустить `activate` | Переводит поток из набора в идущие. | hint: Начать обучение: поток перейдёт из набора в идущие | → Вызывает UC: [Запустить поток](../../open-school/stream/activateStream.md) |
| <a id="openSchoolUi/streams/streamCard/archive"></a>📁 В архив `archive` | Убирает завершённый поток из витрины. | hint: Убрать завершённый поток из витрины | → Вызывает UC: [Отправить поток в архив](../../open-school/stream/archiveStream.md) |
| <a id="openSchoolUi/streams/streamCard/chooseNext"></a>🤔 Что дальше? `chooseNext` | Выбор выпускника: учиться дальше, повторить модуль или пока не решать. Кнопка видна студенту этого потока при любой своей записи, а до итога недоступна с причиной. | hint: Скажи, что планируешь после потока | → Ведёт на экран: [🤔 Что дальше?](streamNext.md) |
| <a id="openSchoolUi/streams/streamCard/complete"></a>✅ Завершить `complete` | Завершает поток, когда у каждого студента есть исход. | hint: Закрыть обучение в потоке | → Вызывает UC: [Завершить поток](../../open-school/stream/completeStream.md) |
| <a id="openSchoolUi/streams/streamCard/details"></a>📋 Детали `details` | Цель, результат, правила и дополнительная информация. | hint: Цель, результат и правила потока | → Ведёт на экран: [📋 Детали потока](streamDetails.md) |
| <a id="openSchoolUi/streams/streamCard/drop"></a>🚪 Покинуть учёбу `drop` | Снимает вызывающего студента с учёбы в этом потоке; прогресс сохраняется. | hint: Выйти из потока — прогресс останется | → Вызывает UC: [Выйти из потока](../../open-school/stream/dropStudent.md)<br>→ Ведёт на экран: [🚪 Вы покинули учёбу](streamLeft.md) |
| <a id="openSchoolUi/streams/streamCard/edit"></a>✏️ Изменить `edit` | Правка потока: описание (название, место, тексты) и набор (старт и кодовое слово) — на отдельном экране. | hint: Изменить описание, старт или кодовое слово | → Ведёт на экран: [✏️ Изменить поток](streamEdit.md) |
| <a id="openSchoolUi/streams/streamCard/enroll"></a>📝 Записаться `enroll` | Открывает экран записи на поток: кодовое слово, если оно задано, спрашивается там; в идущем потоке запись — заявка, решит ментор. | hint: Записаться на этот поток | → Ведёт на экран: [📝 Запись на поток](streamEnroll.md) |
| <a id="openSchoolUi/streams/streamCard/mainMenu"></a>↩️ Главное меню `mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="openSchoolUi/streams/streamCard/myStreams"></a>📋 Мои потоки `myStreams` | Список потоков ментора. | hint: Вернуться к списку своих потоков | → Ведёт на экран: [📋 Мои потоки](../mentoring/mentorStreams.md) |
| <a id="openSchoolUi/streams/streamCard/program"></a>📖 Программа модуля `program` | Программа модуля потока: проекты, уроки и шаги. | hint: Посмотри, что учат в этом потоке | → Ведёт на экран: [📖 Программа модуля](../learning/streamProgram.md) |
| <a id="openSchoolUi/streams/streamCard/requests"></a>📨 Заявки `requests` | Список ждущих заявок в идущий поток; видна ментору потока, пока заявки есть, число заявок — в подписи. | hint: Реши, кого пустить в идущий поток | → Ведёт на экран: [📨 Заявки](enrollmentRequests.md) |
| <a id="openSchoolUi/streams/streamCard/reviews"></a>💬 Отзывы `reviews` | Отзывы участников потока. | hint: Что участники потока пишут друг о друге | → Ведёт на экран: [💬 Отзывы потока](../peer-review/scopeReviews.md) |
| <a id="openSchoolUi/streams/streamCard/students"></a>👥 Студенты `students` | Студенты потока: метрики и один студент с листанием, сравнение всех в таблице; видят все. | hint: Кто учится в потоке и как продвигается | → Ведёт на экран: [👥 Студенты](streamStudents.md) |
