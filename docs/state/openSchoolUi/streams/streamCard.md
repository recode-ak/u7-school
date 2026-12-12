<!-- dmg-core docs gen — не править -->

# Карточка потока

Вид: Экран (`screen`) · id: `openSchoolUi/streams/streamCard`

Поток: описание, ментор с ником-ссылкой (без ника — только имя), старт, студенты, отзывы и действия по правам — «Ментор» (профиль), запись, уход из потока, программа, детали, запуск, завершение, архив и правка (отдельный экран). Недоступное человеку — скрыто: «Записаться» и «Что дальше?» видны, только когда их можно нажать.

Код: `platform/ui/src/streams/view-stream/stream-card.screen.ts`, `frontend/streams/logic/src/view-stream/stream-card.scode.ts`, `frontend/streams/chat/src/view-stream/stream-card.view.ts`

## Связи

- → Перехватывает ошибку: [Студент не найден](../../open-school/stream/errors.md#student/STUDENT_NOT_FOUND), [Нельзя снять студента с учёбы: он уже не учится.](../../open-school/stream/errors.md#student/STUDENT_NOT_STUDYING)
- → Читает UC: [Модуль](../../open-school/course/getModule.md), [Факты отзывов скоупа](../../open-school/peer-review/listScopeFacts.md), [Ссылка в группу студентов](../../open-school/stream/getGroupInvite.md), [Поток](../../open-school/stream/getStream.md), [Кодовое слово потока](../../open-school/stream/getStreamEnrollmentKey.md), [Состав потока](../../open-school/stream/getStreamMembers.md), [Запись студента в потоке](../../open-school/stream/getStudentInStream.md), [Заявки в поток](../../open-school/stream/listEnrollmentRequests.md), [Пользователи по списку UUID](../../open-school/user/getUsersByIds.md)
- ← Включает: [Поток](viewStream.md)
- ← Ведёт на экран: [⬅️ К потоку](../learning/streamProgram.md#toStream), [📋 Поток](../learning/studyHub.md#toStream), [📋 Поток](../learning/studyProgress.md#toStream), [Открыть поток](../mentoring/mentorStreams.md#open), [⬅️ К потоку](../peer-review/scopeReviews.md#toStream), [🔎 Поток](../profile/profileMentoring.md#stream), [⬅️ К потоку](enrollmentRequests.md#toStream), [⚠️ Снять с учёбы](removeCandidate.md#markAbandoned), [К потоку](removeCandidate.md#toStream), [Открыть поток](streamCatalog.md#open), [📝 Создать поток](streamCreate.md#create), [🗑️ Убрать слово](streamEdit.md#clearKey), [✏️ Описание](streamEdit.md#editDescription), [✏️ Кодовое слово](streamEdit.md#editKey), [✏️ Дата старта](streamEdit.md#editStart), [⬅️ К потоку](streamEdit.md#toCard), [К потоку](streamEnroll.md#toStream), [К потоку](streamEnrolled.md#toStream), [К потоку](streamLeft.md#toStream), [К потоку](streamNext.md#toStream), [📋 К потоку](streamNextChosen.md#toStream), [🔎 Поток](studentCard.md#stream), [⬅️ К потоку](studentCard.md#toStream)
- ← Ведёт на экран: [Студент покинул группу](studentGroupLeft.md), [Студент покинул учёбу](studentLeft.md), [Ты снят с учёбы](studentRemoved.md), [Учёба стоит](studyStalled.md)

## Состав

| Вид | Узлов |
|---|---|
| Действие экрана | 16 |

## Действие экрана

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="activate"></a>🚀 Запустить `openSchoolUi/streams/streamCard/activate` | Переводит поток из набора в идущие. | hint: Начать обучение: поток перейдёт из набора в идущие | → Вызывает UC: [Запустить поток](../../open-school/stream/activateStream.md) |
| <a id="archive"></a>📁 В архив `openSchoolUi/streams/streamCard/archive` | Убирает завершённый поток из витрины. | hint: Убрать завершённый поток из витрины | → Вызывает UC: [Отправить поток в архив](../../open-school/stream/archiveStream.md) |
| <a id="chooseNext"></a>🤔 Что дальше? `openSchoolUi/streams/streamCard/chooseNext` | Выбор выпускника: учиться дальше, повторить модуль или пока не решать. Кнопка видна студенту этого потока при любой своей записи, а до итога недоступна с причиной. | hint: Скажи, что планируешь после потока | → Ведёт на экран: [🤔 Что дальше?](streamNext.md) |
| <a id="complete"></a>✅ Завершить `openSchoolUi/streams/streamCard/complete` | Завершает поток, когда у каждого студента есть исход. | hint: Закрыть обучение в потоке | → Вызывает UC: [Завершить поток](../../open-school/stream/completeStream.md) |
| <a id="details"></a>📋 Детали `openSchoolUi/streams/streamCard/details` | Цель, результат, правила и дополнительная информация. | hint: Цель, результат и правила потока | → Ведёт на экран: [📋 Детали потока](streamDetails.md) |
| <a id="drop"></a>🚪 Покинуть учёбу `openSchoolUi/streams/streamCard/drop` | Снимает вызывающего студента с учёбы в этом потоке; прогресс сохраняется. | hint: Выйти из потока — прогресс останется | → Вызывает UC: [Выйти из потока](../../open-school/stream/dropStudent.md)<br>→ Ведёт на экран: [🚪 Вы покинули учёбу](streamLeft.md) |
| <a id="edit"></a>✏️ Изменить `openSchoolUi/streams/streamCard/edit` | Правка потока: описание (название, место, тексты) и набор (старт и кодовое слово) — на отдельном экране. | hint: Изменить описание, старт или кодовое слово | → Ведёт на экран: [✏️ Изменить поток](streamEdit.md) |
| <a id="enroll"></a>📝 Записаться `openSchoolUi/streams/streamCard/enroll` | Открывает экран записи на поток: кодовое слово, если оно задано, спрашивается там; в идущем потоке запись — заявка, решит ментор. | hint: Записаться на этот поток | → Ведёт на экран: [📝 Запись на поток](streamEnroll.md) |
| <a id="joinGroup"></a>👥 Войти в группу `openSchoolUi/streams/streamCard/joinGroup` | Ссылка школы в группу студентов с заявкой — у своей живой записи; адреса нет — кнопки нет. | link: groupInviteUrl |  |
| <a id="mainMenu"></a>↩️ Главное меню `openSchoolUi/streams/streamCard/mainMenu` | Возврат в главное меню. | hint: Вернуться в главное меню и выбрать другой раздел |  |
| <a id="myStreams"></a>📋 Мои потоки `openSchoolUi/streams/streamCard/myStreams` | Список потоков ментора. | hint: Вернуться к списку своих потоков | → Ведёт на экран: [📋 Мои потоки](../mentoring/mentorStreams.md) |
| <a id="profile"></a>👤 Ментор `openSchoolUi/streams/streamCard/profile` | Профиль ментора потока: имя, достижения, связь с ним; видна, когда профиль ментора прочитан. | hint: Посмотреть профиль | → Ведёт на экран: [👤 Профиль](../profile/profile.md) |
| <a id="program"></a>📖 Программа модуля `openSchoolUi/streams/streamCard/program` | Программа модуля потока: проекты, уроки и шаги. | hint: Посмотри, что учат в этом потоке | → Ведёт на экран: [📖 Программа модуля](../learning/streamProgram.md) |
| <a id="requests"></a>📨 Заявки `openSchoolUi/streams/streamCard/requests` | Список ждущих заявок в идущий поток; видна ментору потока, пока заявки есть, число заявок — в подписи. | hint: Реши, кого пустить в идущий поток | → Ведёт на экран: [📨 Заявки](enrollmentRequests.md) |
| <a id="reviews"></a>💬 Отзывы `openSchoolUi/streams/streamCard/reviews` | Отзывы участников потока. | hint: Что участники потока пишут друг о друге | → Ведёт на экран: [💬 Отзывы потока](../peer-review/scopeReviews.md) |
| <a id="students"></a>👥 Студенты `openSchoolUi/streams/streamCard/students` | Студенты потока: метрики и один студент с листанием, сравнение всех в таблице; видят все. | hint: Кто учится в потоке и как продвигается | → Ведёт на экран: [🎓 Карточка студента](studentCard.md) |

## Свойства

- `hint`: Что за поток, кто ведёт и как записаться
- `examples`: viewer, enrolled, graduate, otherStream, mentor, mentorRequests, organizer, started, noNick, temporary, longDescription

### `params`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `streamId` | string (uuid) | да | Идентификатор потока |

### `exits`

```json
[{"name":"mainMenu","label":"В главное меню","description":"Открываю главное меню."}]
```
