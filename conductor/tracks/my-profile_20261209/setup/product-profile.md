## dmg-product — доменная модель «Мой профиль» (сжато оркестратором)

Главное: для чужого userId нет UC чтения → новый `getUserStudy` в stream; `listScopeReviews` (allowAll) уже отдаёт любому все отзывы потока по uuid; F.sensitive на тексте отзыва нет (D-124); строгое правило имени — на входе UC, state мягкий (записи «.» должны читаться); пакеты править не нужно.

События домена не нужны (у user событий нет; копий имени в других state нет — всё через getUsersByIds).

user (`open-school/user`):
- агрегат `user` меняется: `rename`, `setTimeZone`, `syncNick`; `create` нормализует имя; `nick()`, `isNameDefault()`; state + `nameSource?: 'default' | 'given'` (нет поля = не по умолчанию).
- VO `UserName` (новый, `platform/domain/src/user/user/user-name.ts`, экспорт через contract): чистка `\p{Cc}`, `\p{Cf}`, Hangul filler U+3164/U+115F/U+1160/U+FFA0, схлопнуть пробелы, обрезать; пригодно — ≥ 2 `\p{L}` и ≤ 60 символов; `parse(raw)` → имя | причина (`too_short`, `too_long`); `fromTelegram(raw?)` → пригодное | «Без имени».
- `registerGuest` меняется: `name` — необязательный сырой текст, UC применяет `fromTelegram`, ставит `nameSource`; раннер передаёт только `first_name`.
- новые: `renameUser {name}` (субъект, ошибка `NAME_INVALID` с причиной, `nameSource: 'given'`), `setTimeZone {timeZone?}` (нет — сброс), `syncNick {nick?}` (пишет только при расхождении, вызывается от самого человека — UserCaller из resolveByTelegramId). Policy — allowAll по субъекту (прецедент listOwnStudents).
- чтения как есть; `UserView` + `nameSource`.
- раннер: сверка ника по уже прочитанному субъекту, команда только при расхождении.

stream: новый `getUserStudy {userId}` (query, allowAll, callers user) + `UserStudyDqs` (OwnStudentDqs, StudentProgressDqs.computeProgress, SchoolDay, StudySessionLog); читает `students.findByUser` + `streams.findById`. Выход: по потокам (поток, период, категория `studying | enrolled | requested | completed | ended`, шаги k/n, время на шагах) и итоги (последнее занятие, дней и недель занятий, серия недель, «данные с»). `declined` и `abandonDetails` не отдаёт. Дни/недели — по зоне школы, неделя с понедельника; ритм — при истории ≥ 4 недель.

peer-review: новый `getUserReviewStats {userId}` → `{received}` (findByRecipient, allowAll); `listReviewsAbout {userId}` с Policy `canReadReviewsAbout` — по выбору Q-4; `listMyReviews` как есть + `visible: true` с экраном S08.

«Вёл потоков» — `listStreams({mentorId})`. «В школе с» — `createdAt` пользователя. «Завершил» — status ∈ {advanced, not_advanced, unfinished}. Дата ухода `abandoned` не хранится — только `updatedAt`. Умолчание часового пояса — зона школы `Asia/Oral` (School.timeZone); раннер может читать `user.timeZone` по uuid (порт PersonPlaces.place(uuid) уже принимает uuid).

Связи: новых dependsOn нет. dossier не трогаем (L3/паспорт позже).

Данные (dmg-data-keeper): `data/users/` — `nameSource` необязательное, без миграции читается; миграция при релизе: < 2 букв и точное «друг» → «Без имени» + `nameSource: 'default'`; сухой прогон, backup, протокол. Откат безопасен. Записей с timeZone нет.

Вопросы к dmg-architect: урезанный публичный вид пользователя без telegramId (getUser/getUsersByIds отдают его любому); индексы json-репозиториев (findByUser, findByRecipient) — сводка на каждое открытие профиля; isSelf vs allowAll.

Возврат dmg-ux: «отзывов написано» — в L3 (нет findByAuthor); «участие закончено {дата}» — дата приблизительная.

Проверить в dmg-ui без правки: ошибка домена (`NAME_INVALID`) у поля формы; общий показ имени с пометкой «временное».
