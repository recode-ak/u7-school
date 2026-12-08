<!-- Сгенерировано командой dmg-core docs gen из графа приложения — не править. -->

<a id="open-school/stream"></a>
# Потоки

Вид: Модуль (`module`) · id: `open-school/stream` · поставщик: `dmg-core`

Def: `platform/domain/src/stream/stream.module.ts`

Потоки обучения по модулям курсов и участие студентов в них.

## Свойства

- `external`: false

## Связи

### Исходящие

#### Зависит от

- [Курсы](../course/index.md)
- [Пользователи](../user/index.md)

### Входящие

#### Зависит от

- [Взаимные проверки](../peer-review/index.md)
- [Желания](../wish/index.md)

## Состав

| Вид | Узлов |
|---|---|
| Агрегат | 7 |
| UC | 63 |
| Реакция на событие | 2 |
| Задание | 6 |
| Доменное правило | 12 |
| [Событие](../../events.md#open-school/stream) | 30 |
| [Ошибка](../../errors.md#open-school/stream) | 46 |

## Агрегат

| Узел | Описание | Свойства |
|---|---|---|
| [Попытки ввода кодового слова](enrollment-attempt.md) `enrollment-attempt` | Счёт неверных кодовых слов одной пары «человек + поток» и блокировка записи после исчерпания попыток. |  |
| [Участник группы студентов школы](group-participant.md) `group-participant` | Участие человека в группе студентов школы: заявка на вход и вход без основания. |  |
| [Круг пересмотра выпускников](group-review.md) `group-review` | Когда организаторов школы последний раз спрашивали о выпускниках: одна запись на школу, ведёт её Job пересмотра. |  |
| [Настройка группы студентов](group-setup.md) `group-setup` | Итог последней проверки настроек группы студентов: темы и история для новых участников. Одна запись на школу, ведёт её Job проверки. |  |
| [Поток](stream.md) `stream` | Поток обучения по модулю курса: набор, занятия, завершение и архив. |  |
| [Нумератор потоков школы](stream-numerator.md) `stream-numerator` | Последний номер потока, выданный системой: один счёт на школу, сквозной по модулям курсов. |  |
| [Студент](student.md) `student` | Участие пользователя в потоке: зачисление или заявка в идущий поток, прохождение шагов модуля и исход (пройден, пройден, но не освоен, не пройден или ушёл). |  |

## UC

| Узел | Описание | Свойства |
|---|---|---|
| [Принять вступление в группу студентов](acceptGroupJoin.md) `acceptGroupJoin` | Принимает вступление в группу студентов школы: у кого нет основания состоять в ней, тот попадает в посторонние, и организаторы получают событие. | exposed: false; type: command; callers: system; personal: false |
| [Принять уход из группы студентов](acceptGroupLeave.md) `acceptGroupLeave` | Принимает уход из группы студентов школы: у живой записи студента публикует событие leftGroup, выбывшему и не студенту — ничего. | exposed: false; type: command; callers: system; personal: false |
| [Принять выход из группы студентов](acceptOutsiderLeave.md) `acceptOutsiderLeave` | Принимает выход из группы студентов школы: запись о входе без основания снимается, событий нет. | exposed: false; type: command; callers: system; personal: false |
| [Запустить поток](activateStream.md) `activateStream` | Переводит поток из набора в активный; зачисленные студенты получают первый шаг. | exposed: false; type: command; callers: user; personal: false |
| [Принять заявку в поток](approveEnrollmentRequest.md) `approveEnrollmentRequest` | Принимает заявку в идущий поток: человек начинает учиться с первого шага программы потока; нельзя, если поток уже завершён или человек учится в другом потоке. | exposed: false; type: command; callers: user; personal: false |
| [Одобрить заявку на вход в группу](approveJoinRequest.md) `approveJoinRequest` | Организатор школы одобряет ждущую заявку: человек остаётся в группе студентов по решению организатора. | exposed: false; type: command; callers: user; personal: false |
| [Отправить поток в архив](archiveStream.md) `archiveStream` | Отправляет завершённый поток в архив; больше он не меняется. | exposed: false; type: command; callers: user; personal: false |
| [Завершить шаг](completeStep.md) `completeStep` | Отмечает шаг выполненным и выдаёт следующий; результат — уровень перехода (шаг, урок, проект, поток). | exposed: false; type: command; callers: user; personal: false |
| [Завершить поток](completeStream.md) `completeStream` | Завершает активный поток, если у каждого студента есть исход. | exposed: false; type: command; callers: user; personal: false |
| [Указать исход студента](completeStudent.md) `completeStudent` | Фиксирует исход студента в потоке: пройден (advanced), пройден, но не освоен (not_advanced) или не пройден (unfinished). | exposed: false; type: command; callers: user; personal: false |
| [Продолжить занятие](continueSession.md) `continueSession` | Сбрасывает таймер идущего занятия по ответу студента: занятие остаётся открытым. | exposed: false; type: command; callers: user; personal: false |
| [Создать поток](createStream.md) `createStream` | Создаёт поток по модулю курса с набором студентов, расходует следующий номер школы (UC в название его не подставляет) и фиксирует снимок контента модуля. | exposed: false; type: command; callers: user; personal: false |
| [Отклонить заявку в поток](declineEnrollmentRequest.md) `declineEnrollmentRequest` | Отклоняет заявку в идущий поток с причиной, которую увидит заявитель; человек может подать заявку снова. | exposed: false; type: command; callers: user; personal: false |
| [Отклонить заявку на вход в группу](declineJoinRequest.md) `declineJoinRequest` | Организатор школы отклоняет ждущую заявку: в группу человек не попадает, повторить заявку он может. | exposed: false; type: command; callers: user; personal: false |
| [Убрать выпускников из группы](dismissAlumni.md) `dismissAlumni` | Организатор школы убирает выбранных выпускников из группы студентов: основание выпускника снимается навсегда, окончательное решение — у записи. | exposed: false; type: command; callers: user; personal: false |
| [Выйти из потока](dropStudent.md) `dropStudent` | Снимает вызывающего студента с учёбы по его собственному решению. | exposed: false; type: command; callers: user; personal: false |
| [Изменить поток](editStream.md) `editStream` | Меняет название, тексты, место, момент старта и кодовое слово потока в пределах, которые допускает его статус. | exposed: false; type: command; callers: user; personal: false |
| [Закончить занятие](endSession.md) `endSession` | Закрывает занятие студента и возвращает его итог: длительность и число отмеченных в нём шагов. | exposed: false; type: command; callers: user; personal: false |
| [Записаться на поток](enrollStudent.md) `enrollStudent` | Зачисляет вызывающего на поток в наборе или подаёт заявку в идущий: проверяет, что он не выбывал из потока, не проходил его и не ждёт решения по заявке, блокировку после неверных слов, отсутствие живой записи, допуск к модулю и наличие шагов; кодовое слово сверяет последним. | exposed: false; type: command; callers: user; personal: false |
| [Исключить постороннего из группы](excludeOutsider.md) `excludeOutsider` | Организатор школы исключает из группы студентов того, кто вошёл в неё без основания; появилось основание — исключение отклоняется. | exposed: false; type: command; callers: user; personal: false |
| [Живая запись студента](getActiveStudent.md) `getActiveStudent` | Первая живая запись студента пользователя и поток этой записи; записи нет — пусто. | exposed: false; type: query; callers: user; personal: false |
| [Попытки записаться на поток](getEnrollmentAttempts.md) `getEnrollmentAttempts` | Сколько попыток ввести кодовое слово осталось вызывающему и до какого времени запись закрыта. | exposed: false; type: query; callers: user; personal: false |
| [Ссылка в группу студентов](getGroupInvite.md) `getGroupInvite` | Ссылка школы на группу студентов — для кнопки «Войти в группу» у того, у кого есть основание остаться в группе. | exposed: false; type: query; callers: user; personal: false |
| [Заявка на вход в группу](getGroupJoinRequest.md) `getGroupJoinRequest` | Текущая заявка участника группы: статус и подавший — для экрана решения организатора. | exposed: false; type: query; callers: user; personal: false |
| [Номер следующего потока](getNextStreamNumber.md) `getNextStreamNumber` | Какой номер школа выдаст следующему потоку: последний выданный + 1, а пока выдачи не было — основание нумерации + 1. | exposed: false; type: query; callers: user; personal: false |
| [Поток](getStream.md) `getStream` | Поток по идентификатору с признаками права правки, управления и допустимых переходов. | exposed: false; type: query; callers: user, guest, system; personal: false |
| [Кодовое слово потока](getStreamEnrollmentKey.md) `getStreamEnrollmentKey` | Кодовое слово для зачисления в поток; читается тем, кто вправе править поток. | exposed: false; type: query; callers: user; personal: false |
| [Шаги уроков потока](getStreamLessonSteps.md) `getStreamLessonSteps` | Шаги уроков из программы потока по порядку прохождения, для его студента, ментора или администратора — независимо от статуса шагов в курсе; урока вне программы в ответе нет. | exposed: false; type: query; callers: user; personal: false |
| [Состав потока](getStreamMembers.md) `getStreamMembers` | Ментор потока и его студенты со статусами и признаком «не начинал»; потока нет — пусто. | exposed: false; type: query; callers: system, user, guest; personal: false |
| [Наличие потока](getStreamPresence.md) `getStreamPresence` | Существует ли поток с указанным id, — для других модулей. | exposed: false; type: query; callers: system; personal: false |
| [Прогресс студентов потока](getStreamProgress.md) `getStreamProgress` | Студенты потока с положением (отстаёт, ждёт итога, завершил, ушёл), прогрессом по программе и отставанием, в порядке внимания ментора, и сводка по ним. Список публичен. | exposed: false; type: query; callers: user, guest; personal: false |
| [Шаг потока](getStreamStep.md) `getStreamStep` | Шаг из программы потока для его студента, ментора или администратора — независимо от статуса шага в курсе. | exposed: false; type: query; callers: user; personal: false |
| [Запись студента пользователя](getStudentByUser.md) `getStudentByUser` | Живая запись студента пользователя, а если её нет — первая запись с исходом. | exposed: false; type: query; callers: user; personal: false |
| [История шагов студента](getStudentHistory.md) `getStudentHistory` | Шаги студента потока по порядку выдачи: когда выдан и завершён, сколько времени ушло в занятиях, зачтён ли синхронизацией, место в программе. История публична, как прогресс студента. | exposed: false; type: query; callers: user, guest; personal: false |
| [Запись студента в потоке](getStudentInStream.md) `getStudentInStream` | Запись вызывающего в потоке с исходом и выбором «что дальше»; записи нет — пусто. | exposed: false; type: query; callers: user; personal: false |
| [Дни без активности студента](getStudentInactivity.md) `getStudentInactivity` | Запись студента и число полных дней без активности. Метрика студента публична (решение Нурболата 2026-11-28). | exposed: false; type: query; callers: user; personal: false |
| [Прогресс студента](getStudentProgress.md) `getStudentProgress` | Запись студента и расчёты прогресса по программе потока: модуль, проекты, карточка, дерево навигации, шаг и урок. Прогресс студентов публичен (решение Нурболата 2026-11-28). | exposed: false; type: query; callers: user, guest; personal: false |
| [Оставить выпускников в группе](keepAlumni.md) `keepAlumni` | Организатор школы оставляет выбранных выпускников в группе студентов; срок следующего пересмотра считается от этого решения. | exposed: false; type: command; callers: user; personal: false |
| [Кого известить об уходе студента](listAbandonmentRecipients.md) `listAbandonmentRecipients` | Адресаты уведомления об уходе студента: ментор потока, если студент ушёл сам, и сам студент, если его снял ментор (за бездействие или по решению); в остальных случаях — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Пересмотр выпускников](listAlumniReview.md) `listAlumniReview` | Выпускники, которым пора решить судьбу в группе студентов школы: последний выпуск и выбор «что дальше», давние первыми. | exposed: false; type: query; callers: user; personal: false |
| [Менторы курса](listCourseMentors.md) `listCourseMentors` | Менторы, когда-либо ведшие потоки по модулям курса, без повторов, — для получателей уведомлений. | exposed: false; type: query; callers: system; personal: false |
| [Заявки в поток](listEnrollmentRequests.md) `listEnrollmentRequests` | Заявки в идущий поток, по которым ментор ещё не решил, — давние первыми. | exposed: false; type: query; callers: user; personal: false |
| [Кого исключить из группы студентов](listGroupExclusions.md) `listGroupExclusions` | Кого исключить из группы студентов школы: пользователя записи, если у него нет оснований остаться; основание есть или записи нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Участники без основания](listGroupOutsiders.md) `listGroupOutsiders` | Список посторонних в группе студентов школы: вошедшие без основания, первым — вошедший раньше. | exposed: false; type: query; callers: user; personal: false |
| [Кого пустить в группу по одобренной заявке](listJoinApprovals.md) `listJoinApprovals` | Цель реакции `approve`: человек одобренной заявки; заявка ждёт решения, отклонена или её нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Кого убрать из ожидающих по отклонённой заявке](listJoinDeclines.md) `listJoinDeclines` | Цель реакции `decline`: человек отклонённой заявки; заявка ждёт решения, одобрена или её нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Кого вывести из группы по исключению постороннего](listOutsiderExclusions.md) `listOutsiderExclusions` | Цель реакции `exclude`: человек исключённого постороннего; он снова в списке или входа в обход нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Мои записи](listOwnStudents.md) `listOwnStudents` | Все записи вызывающего с потоками: живая первой, затем свежие сверху; ушедшие и снятые тоже. | exposed: false; type: query; callers: user; personal: false |
| [Организаторы школы](listSchoolOrganizers.md) `listSchoolOrganizers` | Организаторы школы — получатели уведомлений о заявках в группу студентов и о посторонних в ней. | exposed: false; type: query; callers: system; personal: false |
| [Кого исключить после удаления темы потока](listStreamGroupExclusions.md) `listStreamGroupExclusions` | Кого исключить из группы студентов школы после удаления темы потока: его выпускников, у которых нет другого основания остаться; основание есть или тема жива — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Получатели групповых уведомлений потока](listStreamGroupRecipients.md) `listStreamGroupRecipients` | Организаторы школы и ментор потока — для групповых уведомлений о студентах; потока нет — только организаторы. | exposed: false; type: query; callers: system; personal: false |
| [Ментор потока](listStreamMentors.md) `listStreamMentors` | Ментор потока — для получателей уведомлений о студентах этого потока; потока нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Место сообщения о завершении потока](listStreamTopicPlaces.md) `listStreamTopicPlaces` | Тема потока как место сообщения о его завершении: группа студентов школы и ссылка на тему; темы нет — пусто. | exposed: false; type: query; callers: system; personal: false |
| [Потоки](listStreams.md) `listStreams` | Список потоков с фильтрами по статусу, ментору и школе. | exposed: false; type: query; callers: user, guest; personal: false |
| [Кому предупреждение о завершении потока](listTopicWarningRecipients.md) `listTopicWarningRecipients` | Выпускники потока, которые потеряют основание остаться в группе студентов после удаления темы: и при живой теме, и без неё; выбравшие «дальше/повторить» — нет. | exposed: false; type: query; callers: system; personal: false |
| [Снять студента с учёбы](markAbandoned.md) `markAbandoned` | Снимает студента с учёбы по решению ментора: из-за бездействия или по его усмотрению. | exposed: false; type: command; callers: user; personal: false |
| [Предпросмотр обновления контента потока](previewStreamContentSync.md) `previewStreamContentSync` | Сравнивает снимок потока с актуальным контентом модуля и строит план по студентам. | exposed: false; type: query; callers: user; personal: false |
| [Вернуть студента в поток](reinstateStudent.md) `reinstateStudent` | Возвращает выбывшего студента в идущий поток: он снова учится с прежними шагами, причина ухода снимается, бездействие считается от возврата; нельзя, если поток не идёт или человек учится в другом потоке. | exposed: false; type: command; callers: user; personal: false |
| [Заявка на вход в группу студентов](requestGroupJoin.md) `requestGroupJoin` | Подаёт заявку на вход в группу студентов школы: с основанием заявка одобряется сама, без основания ждёт решения организатора. | exposed: false; type: command; callers: system; personal: false |
| [Вернуть занятие](returnSession.md) `returnSession` | Снова открывает последнее занятие, закрытое по таймеру, если окно возврата не прошло. | exposed: false; type: command; callers: user; personal: false |
| [Выбрать, что дальше](setNextPreference.md) `setNextPreference` | Записывает пожелание выпускника о следующем шаге обучения: учиться дальше, повторить модуль или пока не решать. | exposed: false; type: command; callers: user; personal: false |
| [Начать занятие](startSession.md) `startSession` | Открывает занятие студента: шаги отмечаются только внутри занятия, бездействие закрывает его по таймеру. | exposed: false; type: command; callers: user; personal: false |
| [Обновить контент потока](syncStreamContent.md) `syncStreamContent` | Применяет актуальный снимок модуля к потоку и пересчитывает прогресс подтверждённых студентов. | exposed: false; type: command; callers: user; personal: false |

## Реакция на событие

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/stream/createStreamTopic"></a>Создать тему потока `createStreamTopic` | Когда поток создан, в группе студентов появляется тема с названием потока и приветствием; сбой порта оставляет поток без темы, повтор события тему не создаёт. |  | → Публикует: [Тема потока создана](../../events.md#open-school/stream/stream/topicAttached)<br>→ Подписана на: [Поток создан](../../events.md#open-school/stream/stream/created)<br>→ Работает с агрегатом: [Поток](stream.md) |
| <a id="open-school/stream/markStreamTopicFinished"></a>Отметить тему потока завершённой `markStreamTopicFinished` | Когда поток завершён, его тема получает метку «🏁 » в начале названия; тему из чужой группы бот не переименовывает, а привязка к ней снимается. |  | → Подписана на: [Поток завершён](../../events.md#open-school/stream/stream/completed)<br>→ Работает с агрегатом: [Поток](stream.md) |

## Задание

| Узел | Описание | Свойства | Связи |
|---|---|---|---|
| <a id="open-school/stream/announceTopicRemovals"></a>Напомнить об удалении тем потоков `announceTopicRemovals` | Раз в сутки отмечает потоки, чья тема удалится в ближайшие двое суток: выпускникам без другого основания остаться приходит напоминание выбрать «Что дальше?»; повторный прогон пуст. |  | → Публикует: [Скорое удаление темы объявлено](../../events.md#open-school/stream/stream/topicRemovalAnnounced)<br>→ Работает с агрегатом: [Поток](stream.md) |
| <a id="open-school/stream/checkStudentGroup"></a>Проверить настройки группы студентов `checkStudentGroup` | При старте и раз в сутки проверяет, что группа студентов — форум и история открыта новым участникам; проблемы — событие для организаторов. |  | → Публикует: [Группу студентов нужно настроить](../../events.md#open-school/stream/group-setup/problemsFound)<br>→ Работает с агрегатом: [Настройка группы студентов](group-setup.md) |
| <a id="open-school/stream/inactivitySweep"></a>Мониторинг бездействующих студентов `inactivitySweep` | Раз в сутки находит студентов без активности и публикует уведомления: студенту с 5-го дня, ментору с 7-го. Прошедшим программу и ждущим итога не шлёт. |  | → Публикует: [Студент — кандидат на снятие с учёбы](../../events.md#open-school/stream/student/inactivityRemoveCandidate), [Студент не занимается](../../events.md#open-school/stream/student/inactivityWarning)<br>→ Работает с агрегатом: [Студент](student.md) |
| <a id="open-school/stream/removeStreamTopics"></a>Удалить темы потоков по сроку `removeStreamTopics` | Раз в сутки удаляет темы потоков, у которых наступил срок; основания выпускников потока пересматриваются по событию удаления, повторный прогон пуст. |  | → Публикует: [Тема потока удалена](../../events.md#open-school/stream/stream/topicRemoved)<br>→ Работает с агрегатом: [Поток](stream.md) |
| <a id="open-school/stream/requestGroupReview"></a>Спросить организаторов о выпускниках `requestGroupReview` | Раз в сутки проверяет, у кого из выпускников школы вышел срок пересмотра, и публикует один вопрос организаторам; повторный прогон и пустой круг молчат. |  | → Публикует: [Пора пересмотреть выпускников](../../events.md#open-school/stream/group-review/requested)<br>→ Работает с агрегатом: [Круг пересмотра выпускников](group-review.md) |
| <a id="open-school/stream/sessionSweep"></a>Мониторинг занятий `sessionSweep` | Раз в 2 минуты проверяет открытые занятия: напоминает студенту перед автозакрытием и закрывает занятие по таймеру бездействия. |  | → Публикует: [Занятие скоро закроется](../../events.md#open-school/stream/student/sessionReminder), [Занятие закрыто по таймеру](../../events.md#open-school/stream/student/sessionTimedOut)<br>→ Работает с агрегатом: [Студент](student.md) |
