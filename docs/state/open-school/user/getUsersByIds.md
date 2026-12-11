<!-- dmg-core docs gen — не править -->

# Пользователи по списку UUID

Вид: UC (`useCase`) · id: `open-school/user/getUsersByIds` · открыт человеку

Профили пользователей одним запросом; ненайденные пропускаются, порядок — как во входе.

Код: `platform/domain/src/user/user/uc/get-users-by-ids.uc.ts`, `backend/user/src/user/uc/get-users-by-ids.uc.ts`

## Связи

- → Работает с агрегатом: [Пользователь](user.md)
- ← Читает UC: [Приглашение на поток](../../openSchoolUi/courses/streamInvite.md), [Желание подтверждено](../../openSchoolUi/courses/wishConfirmed.md), [📊 Прогресс студента](../../openSchoolUi/learning/studyProgress.md), [📜 История шагов](../../openSchoolUi/mentoring/studentHistory.md), [🎯 Итог](../../openSchoolUi/mentoring/studentOutcome.md), [Окно отзывов о подопечном](../../openSchoolUi/peer-review/mentorInvited.md), [Окно отзывов](../../openSchoolUi/peer-review/reviewCampaign.md), [💬 Мои отзывы](../../openSchoolUi/peer-review/reviewHub.md), [Отзыв](../../openSchoolUi/peer-review/reviewInput.md), [Новый отзыв](../../openSchoolUi/peer-review/reviewReceived.md), [💬 Отзывы потока](../../openSchoolUi/peer-review/scopeReviews.md), [📥 Отзывы](../../openSchoolUi/profile/profileReviews.md), [Школа](../../openSchoolUi/school/schoolHub.md), [Отзывы о школе](../../openSchoolUi/school/schoolReviews.md), [Пересмотр выпускников](../../openSchoolUi/streams/alumniReview.md), [Кандидат на снятие](../../openSchoolUi/streams/candidateNotice.md), [📨 Заявка в поток](../../openSchoolUi/streams/enrollmentRequest.md), [Заявка в поток](../../openSchoolUi/streams/enrollmentRequested.md), [📨 Заявки](../../openSchoolUi/streams/enrollmentRequests.md), [Заявка в группу студентов](../../openSchoolUi/streams/groupJoinRequest.md), [Заявка в группу ждёт 3 дня](../../openSchoolUi/streams/groupJoinRequestLingeringReminder.md), [Участники без основания](../../openSchoolUi/streams/groupOutsiders.md), [Заявка в группу студентов](../../openSchoolUi/streams/groupRequest.md), [🏁 Студент прошёл программу](../../openSchoolUi/streams/programFinished.md), [🛑 Кандидат на снятие](../../openSchoolUi/streams/removeCandidate.md), [Карточка потока](../../openSchoolUi/streams/streamCard.md), [📋 Сравнение студентов](../../openSchoolUi/streams/streamCompare.md), [📝 Запись на поток](../../openSchoolUi/streams/streamEnroll.md), [🎓 Карточка студента](../../openSchoolUi/streams/studentCard.md), [Новый студент](../../openSchoolUi/streams/studentEnrolled.md), [Студент покинул группу](../../openSchoolUi/streams/studentGroupLeft.md), [Участник без основания](../../openSchoolUi/streams/studentGroupOutsider.md), [Студент покинул учёбу](../../openSchoolUi/streams/studentLeft.md), [📋 Мои задачи](../../openSchoolUi/tasks/myTasks.md)

## Свойства

- `type`: query
- `callers`: guest, user, system
- `policy`: без ограничений

### `input`

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `userIds` | string (uuid)[] | да | Пользователи, чьи профили нужны |

### `output`

Массив:

| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `uuid` | string (uuid) | да | Идентификатор сущности |
| `createdAt` | integer | да | Время создания |
| `updatedAt` | integer | да | Время изменения |
| `version` | integer | нет | Версия сущности (оптимистичная блокировка) |
| `name` | string | да | Имя пользователя |
| `telegramId` | integer | да | telegramId пользователя |
| `roles` | "GUEST" \| "SUBSCRIBER" \| "MENTOR" \| "AUTHOR" \| "ADMIN"[] | да | Роли пользователя в порядке выдачи |
| `nick` | string | нет | Ник в Telegram |
| `timeZone` | string | нет | Часовая зона (имя IANA) |
| `nameSource` | "default" \| "given" | нет | Источник имени: default — имя по умолчанию, временное; given — задано самим человеком. Нет поля — имя из Telegram, пригодное |
| `directChannel` | "open" \| "blocked" | нет | Можно ли писать человеку в личку бота: open — да; blocked — бот заблокирован. Нет поля — неизвестно, считается open |
