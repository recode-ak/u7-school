# Бриф среза: ui + peer-review + data/docs — «Моя учёба», уведомления, строка автосмены занятия (Ф3)

**Назначение:** постановка Ф3 трека `multi-enrollment_20261208`. Хаб `learning` открывает список при двух и более живых записях. Предупреждение о бездействии называет поток. Экран занятия B показывает строку «Занятие в потоке «A» завершено». Тесты приёмки 5 закрепляют независимость записей. Задачи «Данные» и «Документы» получают точные места правок. Читают `dmg-test-designer`, `dmg-ui-author`, `dmg-data-keeper`, `documentarian`, `dmg-reviewer`.

Входы: [spec](../spec.md) (ФР-5…ФР-8; приёмки 5, 7, 8, 9, 10; «Решения оркестратора» п. 1, 2), [plan](../plan.md) Ф3, брифы [Ф1](./domain.md) и [Ф2](./entry.md), [summary](../summary.md). Состояние кода — конец Ф2 (`bea56a2`). Узлы — `docs/state/openSchoolUi/{learning,streams,home,mentoring}/`. Путь к коду — по строке «Код:» страницы.

## Расхождения spec с кодом

1. **ФР-6: «`student-removed` и др. проверяются на название потока».** Из 21 уведомления `NotificationDef` без названия потока остаются три записи-уведомления: `studyStalled` (`platform/ui/src/streams/manage-stream/study-stalled.notification.ts:20-21`, `reads: []`), `sessionReminder` и `sessionTimedOut` (`platform/ui/src/learning/my-study/session-reminder.notification.ts:25`, `session-timed-out.notification.ts:24`, оба `reads: []`). `studentRemoved` уже читает `GetStreamUcDef` и пишет «в потоке «…»» (`frontend/streams/logic/src/manage-stream/student-removed.ncode.ts:22-26`, `frontend/streams/chat/src/manage-stream/student-removed.view.ts:12-15`). Остальные названия потока имеют: `enrollmentApproved`/`Declined`/`Requested`, `studentEnrolled`, `studentReinstated`, `studentLeft`, `studentGroupLeft`, `candidateNotice`, `programFinished`, `studyOutcome`, `studyOutcomeChanged`, `topic*`, `streamCompleted`, кампании отзывов. Таблица решений — «Было → станет», п. Г.
2. **ФР-7: расхождения нет.** `hasStudy` — `own.ok && own.value.length > 0` по `listOwnStudents` (`frontend/home/logic/src/open-menu/home-menu.scode.ts:64`), один вызов закреплён тестом (`home-menu.scode.test.ts:111`). `/start` открывает `HomeMenuScreenDef.at({})` (`runners/u7-bot/src/ui/open-school-bot.ui-app.ts:139-143`), `/study` и `?start=study` — `StudyHubScreenDef.at({})` (`:156-161`).
3. **ФР-5: «Моя учёба» сейчас.** Правило `choose` (`frontend/learning/logic/src/my-study/study-hub.scode.ts:241-256`): адрес `all` → список; `streamId` из записей → она; потом `lines.find(inProgress)` — первая живая; одна запись — она; иначе список. Две живые сегодня дают первую. Правило описано ещё в трёх местах, их обновить вместе с кодом: `study-hub.screen.ts:99-100` (описание: «есть живая запись — она открывается сама, без списка»), JSDoc кода `study-hub.scode.ts:45-55` и `:236-240`, шапка `study-hub.scode.test.ts:28-30`. Страница `docs/state/openSchoolUi/learning/studyHub.md` перегенерируется.
4. **ФР-8: что отдаёт UC и чего не хватает экрану.** `StartSessionUc` и `ReturnSessionUc` отдают `closedElsewhere?: { streamId, …итог }` (`platform/domain/src/stream/student/student.types.ts:38-48`, `uc/start-session.uc.ts` output, `uc/return-session.uc.ts:31`). Названия потока в нём нет. Экраны получают результат только в `done: (ctx, result)`, а `done` возвращает только адрес экрана. В `dmg-ui` нет разового сообщения «после действия» на следующий экран: у уведомления `reply` статичен, у экрана такого механизма нет (проверено по `node_modules/dmg-ui/docs/guides`). Значит, строка несётся параметром адреса (решение 4).
5. **Тесты вне модуля закрепляют старый текст предупреждения.** `runners/u7-bot/tests/e2e/streams-inactivity.e2e.test.ts:112` («Ты не занимаешься уже 5 дней») и `:152` («…уже 7 дней»). В spec и plan их нет. Правка — в границах среза (решение 3).
6. **`stream.md`: устарело не только § 2 (`:21`).** `:25` — «…и у человека нет живой записи — проверка та же, что при одобрении заявки»; `:81` — «Открытым бывает только последнее занятие и только у живой записи» без «не больше одного у человека». Критерий grep плана Ф3 `одна\b.*живая|Живая запись у человека одна` строку `:25` не ловит. Дополнить критерий: `нет живой записи`.
7. **План Ф3 («Данные»): `schoolId` потока.** Школа сборки — `runners/assembly/src/u7-app.ts:177,293,339`. `StreamAr.belongsToSchool` сравнивает строго (`platform/domain/src/stream/stream/stream.ar.ts:383-385`), поэтому поток без `schoolId` или с чужим не даст оснований в `accept-group-leave` (`liveIn(schoolId)`). Это проверка `dmg-data-keeper`.
8. **Формат хранения.** `git diff main...HEAD` не задевает `student.state.ts`, `study-session-log.ts`, `stream.state.ts`, `backend/stream/src/infra`. Миграция не ожидается, это отправная точка для заключения `dmg-data-keeper`.

## Границы

**Правим:**
- `platform/ui/src/learning/my-study/study-hub.screen.ts` (описание, пример `twoLive`), `study-step.screen.ts` (параметр `closedStreamId`, поле данных, пример `afterSwitch`);
- `frontend/learning/logic/src/my-study/{study-hub,step-done,study-step}.scode.ts`, `frontend/learning/chat/src/my-study/study-step.view.ts`, `frontend/learning/chat/src/shared/step-card-text.ts` (или сборка строки во view);
- `platform/ui/src/streams/manage-stream/study-stalled.notification.ts`, `frontend/streams/logic/src/manage-stream/study-stalled.ncode.ts`, `frontend/streams/chat/src/manage-stream/study-stalled.view.ts`;
- тесты: `study-hub.scode.test.ts`, `step-done.scode.test.ts`, `study-step.scode.test.ts`, `study-step.view.test.ts`, `study-stalled.ncode.test.ts`, новый `study-stalled.view.test.ts`, `runners/u7-bot/tests/e2e/streams-inactivity.e2e.test.ts` (два утверждения), `open-school-bot.preview.test.ts` (списки примеров `:295-314`, `:432-433`) и его снимки;
- характеризация: `backend/stream/src/student/job/inactivity-sweep.job.test.ts`, `backend/stream/src/student/uc/mark-abandoned.uc.test.ts`, `backend/peer-review/src/review-campaign/er/create-student-campaign.er.test.ts`, `backend/peer-review/src/review-campaign/uc/get-my-campaigns.uc.test.ts`;
- документы: `docs/decisions.md`, `platform/domain/docs/{stream,school}.md`, `roadmap/debt/product.md`, `roadmap/schools-system.md` (сверка), `README.md:47`; сгенерированное — `bun run graph`, `bun run docs:gen` (`docs/state/`).

**Не трогать:** `dmg-core`, `dmg-ui`, `data/` (кроме чтения `dmg-data-keeper`), домен и backend `stream` (поведение готово в Ф1–Ф2; правка backend — только если красный тест докажет дефект), `home-menu`, хаб `mentoring`, `reviewHub`, капсула `data-capsule`, `roadmap/multi-enrollment.md` (удаляется в конце трека).

## Решения брифа

1. **Правило `choose`.** Порядок: `all` → список; `streamId` из записей → эта запись; живых записей две и больше → список; живая одна → она; единственная запись → она; иначе список. Живых считать по `lines` (одна строка на поток, `lines()` `:226`), а не по сырому ответу: две записи одного потока (старая и новая) двумя живыми не считаются. Список строится как сейчас (`rows(lines)`): порядок — как в ответе домена («живая первой, свежие выше»), `hasMany`, кнопки и тексты прежние. Кнопка `open` строки ведёт на `StudyHubScreenDef.at({ streamId })`, поэтому «Открыть поток → запись» работает без изменений. Все переходы из внутренних экранов уже несут `streamId` (`step-done.scode.ts:50,53`, `program-step.scode.ts:74`, `study-progress.scode.ts:45`, `study-step.scode.ts:76,94`, `session-timed-out.ncode.ts:32`, `session-reminder.ncode.ts:26`, действие `endSession` хаба `:68`). Список видят только `/study`, `?start=study`, дверь меню `study` и выход экрана «Вы записаны». Переиграть — одна строка в `choose`.
2. **Тексты хаба проверены, правки нужны только в описании правила.** Режим записи: «Поток: <название>» (`study-hub.view.ts:44-50`); режим списка: «Выбери поток, чтобы открыть:»; пустой: «Вы не записаны ни на один поток»; подпись строки — «значок название · статус» (`study-record-marks.ts`). Hint экрана «Твоя учёба: … твои потоки» (`study-hub.screen.ts:101`) и описания переходов `toStudy` («Хаб учёбы своей записи.») верны для нескольких записей. «Единственное число» нигде не зашито. Меняются только описание экрана и JSDoc (расхождение 3).
3. **`studyStalled` называет поток: читать `GetStreamUcDef` в коде уведомления.** Образец — `student-removed.ncode.ts:22-26`: `reads: [GetStreamUcDef]`, в `load` — `read(GetStreamUcDef, { streamId: payload.streamId })`, отказ чтения возвращается как отказ загрузки (уведомление не уходит, как у `studentRemoved`). Данные: `{ days, streamTitle: StreamTitle }` (`StreamTitle` из `platform/ui/src/streams/shared/inactivity-data.ts:16`). Текст `study-stalled.view.ts:16`: «Ты не занимаешься в потоке «${streamTitle}» уже ${InactivityTexts.days(days)}.», заголовок и вторая строка («Если бездействие продлится больше недели…») прежние. Ссылка — карточка потока из payload, без изменений. Новый D-код не нужен: событие `inactivityWarning` уже несёт `streamId` и `studentId` (`student.events.ts:129-139`). Примеры `first` и `repeat` остаются с теми же ключами, в данные добавляется `streamTitle` (`INACTIVITY_EXAMPLE.streamTitle`); снимки с теми же именами перевернутся.
4. **Строка автосмены (ФР-8): параметр адреса `closedStreamId` у `studyStep` и чтение названия в `load`.**
   - `StudyStepScreenDef.params` (`study-step.screen.ts:49-54`) получает необязательный `closedStreamId` (uuid, описание: «Поток, где занятие закрыто началом этого; только для строки об этом»). `reads` не меняется: `GetStreamUcDef` там уже есть (`:55-60`). `data` — `ProgramStepData` плюс необязательное поле `closedElsewhere: { streamTitle }`, собранное в `v.object({ ...ProgramStepData.entries, … })`; общий тип `StepData` и экран `programStep` не меняются.
   - `done` пяти действий принимают результат UC и кладут `closedStreamId: result.closedElsewhere?.streamId` в адрес `studyStep`, ключ отсутствует, когда `closedElsewhere` нет (`exactOptionalPropertyTypes`). Места: хаб `startSession`, `resumeSession`, `returnSession` (`study-hub.scode.ts:59-61,63-65,74-76`; общий `stepAt(data)` `:303`, ему добавляется аргумент), `stepDone.begin` (`step-done.scode.ts:43-47`, `toNext` `:195`), `studyStep.begin` (`study-step.scode.ts:68-71`, сейчас `StudyStepScreenDef.at(params)`).
   - `StudyStepScreenCode.load` (`:118-127`): после `StepCard.load`, если в `params` есть `closedStreamId`, `data.step` есть и поток не равен текущему, прочитать `GetStreamUcDef` закрытого потока. Название → `closedElsewhere: { streamTitle }`. Отказ чтения не роняет экран, строки просто нет. Без параметра дополнительных чтений нет.
   - **Параметр не должен ходить дальше по шагам:** `complete.done` (`study-step.scode.ts:35-66`) строит адреса через `...params`, `begin.done` — `at(params)`. Заменить на явную сборку адреса из четырёх полей (общий статический метод в классе кода), иначе строка приедет на следующий шаг. `toCurrent` и `toStudy` уже собирают явно.
   - Вид: `study-step.view.ts:14-30`, строка над карточкой и пустая строка после неё: «⏹ Занятие в потоке «A» завершено.» (в тестах — `toContain('Занятие в потоке «A» завершено')`). Строку собирает `StudyStepView` вокруг `StepCardText.session(...)` или `StepCardText.session` принимает необязательный аргумент (автору выбрать, без вопроса); `programStep` строки не получает.
   - Адрес недоверен (D-OS-8): подделанный `closedStreamId` покажет на собственном экране ложную строку с названием публичного потока. Ущерба нет, проверку «запись человека в закрытом потоке» не добавлять (два лишних чтения ради косметики).
   - Строка остаётся, пока адрес жив (перезагрузка, «Назад» по `history: 'address'`). Утверждение «занятие в A завершено» остаётся верным, это принято.
   - Альтернатива, отвергнута: поле `closedElsewhere` в самом UC с названием — домен названий потоков не знает, а чтение чужого модуля в UC не нужно (D-41 не применим, эффект внутри `stream`).
5. **Возврат занятия из уведомления без строки.** Действие `return` уведомления `sessionTimedOut` (`session-timed-out.notification.ts:36-47`) отвечает статичным `reply`: передать в него название потока нельзя. Если возврат закрыл занятие в другом потоке, человек этого не увидит. Принято: случай редкий (возврат окна 3 часа при уже начатом занятии в другом потоке), цена — правка `dmg-ui`. Записать в «Сохраняемом поведении».
6. **`sessionReminder` и `sessionTimedOut` поток не называют, оставить.** Открытое занятие у человека одно, значит напоминание и закрытие по таймеру относятся к последнему начатому. Тексты и `reads: []` прежние. Переиграть — `reads: [GetStreamUcDef]` и `streamTitle` по образцу п. 3 (два уведомления, два теста, два снимка).
7. **«В мою учёбу» после второй записи ведёт в список.** Выход `study` экрана «Вы записаны» статичен (`enroll-in-stream.story.ts:30-35`, `after: StudyHubScreenDef.at({})`), без параметров. С двумя живыми записями человек попадает в список и выбирает поток кнопкой. Менять выход не нужно: параметр потребовал бы изменения контракта выхода `dmg-ui`. Принято как есть.
8. **Главное меню, `/start`, хаб `mentoring`: проверено, правок нет, новых тестов нет.** `hasStudy` — `length > 0` по одному чтению, тест на две записи дублировал бы существующий. Хаб `mentoring` (`mentorStreams`, `studentOutcome`, `studentHistory`) читает `listStreams`, `getStudentProgress`, `getStudentHistory`, `getUsersByIds`, `getMyCampaigns` по адресу потока/записи, чтений «по человеку» нет (`docs/state/openSchoolUi/mentoring/*.md`, «Читает UC»).
9. **Приёмка 5: что уже работает по записи.** Подтверждено чтением, тест закрепляет:
   - бездействие: `InactivitySweepJob.run` берёт `findStudying()` — все живые записи (`backend/stream/src/student/job/inactivity-sweep.job.ts:35`, `student.json-repo.ts:46-49`), отсчёт — внутри `StudentAr`;
   - судьба кампании: `CreateStudentCampaignEr` ключует идемпотентность по `(scopeId = streamId события, subjectId, fateKind)` (`create-student-campaign.er.ts:46-56`), исход берёт `StudentFateDqs` из состава этого потока (`student-fate.dqs.ts:35-59`);
   - `GetMyCampaignsUc` строит карточки по кампаниям (`get-my-campaigns.uc.ts:37-72`), `reviewHub` разводит их по потокам (`review-hub.scode.test.ts:61-73,247`). Тест `get-my-campaigns.uc.test.ts:90-112` уже держит фильтр по двум потокам одного субъекта; прогресс M/K по каждой кампании отдельно — не держит;
   - снятие записи: `markAbandoned` грузит запись по `studentId` — независимость по построению, тест закрепляет.
10. **Номер решения — `D-OS-15`.** Последнее `D-OS-14` (`docs/decisions.md:327`), строки «Последний выданный ID» у серии нет, правило — максимум + 1 (`process/numbering.md` § 1). В `main` на 2026-12-09 `D-OS-15` нет (`git grep "D-OS-15" main` пуст). Перед записью документатор повторяет проверку и берёт следующий свободный.
11. **Тактика без вопроса:** новых UC, Def и ошибок домена нет; `dependsOn` модулей не меняется; снимки перевернутся только у `studyStalled first/repeat`, добавятся `studyHub twoLive` и `studyStep afterSwitch`. Любой другой изменившийся снимок — стоп (как в Ф2).

## Шаги

1. **`dmg-test-designer`** (Sonnet), до кода. Тесты из раздела «Критерии приёмки»; запустить и убедиться, что красные по существу, не из-за опечатки. Характеризацию (зелёные сразу) отметить в отчёте: H3, I1, R1, P1, P2.
2. **`dmg-ui-author`** (Sonnet): хаб (решения 1–2, пример `twoLive`), `studyStalled` (решение 3), строка автосмены (решение 4, пример `afterSwitch`), правка двух утверждений e2e `streams-inactivity`, списки примеров в `open-school-bot.preview.test.ts`. Снимки: `bun test runners/u7-bot/src/ui/open-school-bot.preview.test.ts -u`, затем **просмотр `git diff` снимков**: ожидаются ровно `studyStalled first`, `studyStalled repeat` (перевёрнуты) и новые `studyHub twoLive`, `studyStep afterSwitch`, больше ничего.
3. **backend (`dmg-api-author`)** — только если красный тест характеризации (I1, R1, P1, P2) покажет дефект. Ожидание: ничего не меняется.
4. **`dmg-data-keeper`** (только чтение, `data/` не трогать): заключение в `summary.md` по приёмке 8. Проверить: (а) формат `students.json` совпадает с состоянием (`StudentState` в `platform/domain/src/stream/student/student.state.ts` не менялся в ветке); (б) значения статусов записей из известного набора; (в) у каждого потока в `streams.json` `schoolId` равен школе сборки (`runners/assembly/src/u7-app.ts:177,293,339`, значение — из конфигурации окружения); (г) у скольких людей сейчас больше одной живой записи (ожидание — ни у кого; любой другой ответ — в заключение и оркестратору).
5. **`documentarian`:** список — в «Документы».
6. **`dmg-reviewer`** (Opus). Удалённые и слитые тесты оркестратор переносит в `summary.md`, «Удалённые тесты».

## Было → станет

### А. Хаб «Моя учёба»

| Что | Было | Станет |
|---|---|---|
| `choose` (`study-hub.scode.ts:241-256`) | `all` → список; адрес → запись; **первая живая**; одна запись; иначе список | `all` → список; адрес → запись; **две+ живых → список**; живая одна → она; одна запись → она; иначе список |
| Описание экрана (`study-hub.screen.ts:99-100`), JSDoc (`study-hub.scode.ts:45-55,236-240`), шапка теста (`study-hub.scode.test.ts:28-30`) | «есть живая запись — она открывается сама, без списка» | «живая запись одна — она открывается сразу; живых две и больше — список; …» |
| Пример хаба | нет | `twoLive` «Две живые записи»: `params: {}`, `data.records` — две строки («▶️ Fullstack JavaScript — осень · Учится», «▶️ Основы JavaScript — лето · Учится»), `hasMany: true`, `hasReviews: false` |
| `LOADS` теста (`study-hub.scode.test.ts:176-352`) | 15 примеров | + `twoLive` (мир: две записи по умолчанию живые) |
| Список примеров снимков (`open-school-bot.preview.test.ts:300-314`) | 15 | + `[StudyHubScreenDef, 'twoLive']` |

### Б. `studyStalled`

| Что | Было | Станет |
|---|---|---|
| `reads`, `data` (`study-stalled.notification.ts:20-21`) | `[]`, `{ days }` | `[GetStreamUcDef]`, `{ days, streamTitle }`; описание (`:16-17`): «…сколько дней он не занимается в потоке…» |
| `StudyStalledNotificationCode.load` | `ok({ days })`, чтений нет | `read(GetStreamUcDef, { streamId })` → `ok({ days, streamTitle })`; отказ чтения — отказ загрузки; `links` прежние |
| `study-stalled.view.ts:16` | «Ты не занимаешься уже N дней.» | «Ты не занимаешься в потоке «…» уже N дней.» |
| Примеры `first`, `repeat` | `{ days }` | `{ days, streamTitle }` |
| e2e `streams-inactivity.e2e.test.ts:112,152` | «Ты не занимаешься уже 5/7 дней» | «Ты не занимаешься в потоке «JS Core — Поток 2» уже 5/7 дней» (`STREAM_TITLE` `:31`) |

### В. Строка автосмены (экран `studyStep`)

| Что | Было | Станет |
|---|---|---|
| `StudyStepScreenDef.params` (`study-step.screen.ts:49-54`) | `streamId, projectId, lessonId, stepId` | + необязательный `closedStreamId` |
| `StudyStepScreenDef.data` (`:61`) | `ProgramStepData` | + необязательное `closedElsewhere: { streamTitle }` |
| `begin.done` экранов `studyHub` (×3 действия), `stepDone`, `studyStep` | адрес шага без параметра | адрес шага + `closedStreamId` из `result.closedElsewhere`, если оно есть |
| `studyStep.complete.done`, `begin.done` | `...params` (параметр потянулся бы дальше) | адрес из четырёх полей, без `closedStreamId` |
| `StudyStepScreenCode.load` | только `StepCard.load` | + чтение названия закрытого потока при наличии параметра; отказ — без строки |
| `StudyStepView.render` | карточка шага | строка «⏹ Занятие в потоке «A» завершено.» над карточкой, когда `closedElsewhere` есть |
| Пример `studyStep` | `inSession`, `noSession`, `notCurrent`, `finished`, `missing` | + `afterSwitch`: данные `inSession` плюс `closedElsewhere`, `params.closedStreamId`; список снимков `:295-299` + `afterSwitch` |

### Г. Судьба по каждому уведомлению о записи (ФР-6)

| Уведомление | Называет поток | Решение |
|---|---|---|
| `studyStalled` | нет | **называть** (решение 3) |
| `studentRemoved` | да (`student-removed.view.ts:12-15`) | оставить; тест `student-removed.view.test.ts` уже держит оба текста |
| `studentLeft`, `studentGroupLeft` (ментору, организаторам, по сообщению на поток при двух записях), `candidateNotice` | да (`streamTitle` в данных) | оставить |
| `enrollmentApproved`, `enrollmentDeclined`, `enrollmentRequested`, `studentEnrolled`, `studentReinstated`, `programFinished`, `studyOutcome`, `studyOutcomeChanged`, `topicRemovalSoon`, `streamTopic*`, `streamCompleted` | да | оставить |
| `sessionReminder`, `sessionTimedOut` | нет | оставить (решение 6) |
| `alumniReviewDue`, `studentGroupSetup`, `studentGroupOutsider`, `groupJoinRequest`, `reviewReceived`, `questionnaire*`, `wish*` | не запись потока | вне ФР-6 |
| `mentorInvited`, `subjectInvited` | да (`GetStreamUcDef`) | оставить |

## Сохраняемое поведение

- **Хаб:** одна живая запись (в том числе с закрытыми прошлыми) открывается сразу, как раньше (`study-hub.e2e.test.ts:158` — Андрей); адрес `streamId` и `all` перекрывают правило; режим «записей нет» и кнопки (`toAll` только в режиме записи при `hasMany`; `toStreams` только при пустых записях; `open` только в списке) без изменений; порядок строк — домена (`study-hub.scode.test.ts:608-627`).
- **Предупреждение:** время и повтор («с 5-го дня, затем каждые 2 дня») — Job, без изменений; ссылка — карточка потока; кнопок нет; заголовок «⏳ Учёба стоит» (`streams-inactivity.e2e.test.ts:29` `STALLED`).
- **Занятие:** без `closedElsewhere` адреса, сообщения и тексты побайтно прежние: существующие тесты `study-hub.scode.test.ts:953-1031` (адрес `studyStep` без лишних ключей) остаются зелёными как есть.
- **Возврат занятия из уведомления:** `reply` прежний, строки о закрытии другого занятия нет (решение 5).
- **Состав и закрепляющие тесты** (grep по `*.test.ts`): `open-school-bot.preview.test.ts:295-314,432-433` (списки примеров — добавить новые); `study-hub.scode.test.ts:353-358` (полнота примеров против `LOADS`); `frontend/streams/logic/src/streams-codes.ts` (реестр кода: состав уведомлений не меняется); `docs/state/**` (перегенерировать). Тестов, перечисляющих `reads` уведомлений или параметры `studyStep`, нет. Вне границ закрепляющих тестов нет.

## Пересмотр тестов модуля (TST-08)

Файлы пересмотрены целиком.

| Тест | Судьба | Что защищал → где покрыто / почему не нужен |
|---|---|---|
| `study-stalled.ncode.test.ts:26-37` «данные — дни из payload, чтений нет» | переписать | поведение отменено: чтение названия потока → N1 |
| `study-stalled.ncode.test.ts:40-44` «ссылка — карточка потока» | оставить | ссылка не меняется |
| `streams-inactivity.e2e.test.ts:112,152` | переписать утверждения | текст предупреждения → тот же сценарий, новый текст |
| `study-hub.scode.test.ts:363-379` «записей несколько, живой нет — список», `:400` «живая… не первой», `:415` «зачисленная — тоже живая», `:481`, `:494`, `:505`, `:518` | оставить | у каждого одна живая или ни одной, новое правило их не меняет |
| `study-hub.scode.test.ts:1014-1031` «запись выбрана адресом среди нескольких: вход действия» | оставить | две живые и адрес: поведение прежнее; частично дублирует H3, поэтому H3 строится как проверка записи (`record.streamId`), а не входа действия |
| `study-hub.scode.test.ts` шапка `:28-30` | переписать | описание правила |
| `study-step.scode.test.ts` `begin`/`complete` (`:194-300`, `:410-`) | оставить, доп. утверждения про адрес | переходы без `closedElsewhere` те же |
| `home-menu.scode.test.ts` | оставить | не затронут |
| `student-removed.*.test.ts`, `session-*.test.ts` | оставить | тексты не меняются |
| `get-my-campaigns.uc.test.ts:90-112` | оставить | фильтр по потоку; P2 не дублирует (прогресс по кампании) |

Новые тесты перечислены в «Критериях приёмки», по одному на поведение; дублей удаляемых нет.

## Внешние зависимости

- `dependsOn` модулей не меняется. UI-модуль `streams` и так читает `GetStreamUcDef` (`studentRemoved`); `learning` читает его же (`studyStep` уже в `reads`).
- Чужие Def не меняются. `StartSessionUcDef`, `ReturnSessionUcDef` (`closedElsewhere`) — контракт Ф1, читает экран.
- `GetStreamUcDef` отдаёт название любому человеку (публичная карточка); отказ чтения закрытого потока не роняет экран.
- Данные: форматы не меняются.

## Открытые вопросы

Стратегических нет: сущности и связи модулей не меняются, пользовательский смысл — по spec и решениям оркестратора. Тактические решены в брифе, переиграть — одной правкой:
- **Строка автосмены — параметр адреса** (решение 4) · альтернатива «отдельный экран-уведомление» отвергнута: лишний переход.
- **`sessionReminder`/`sessionTimedOut` без названия** (решение 6) · альтернатива «называть» — две правки по образцу `studyStalled`.
- **Возврат из уведомления без строки** (решение 5) · альтернатива требует правки `dmg-ui` (динамический `reply`).
- **«В мою учёбу» после записи во второй поток — список** (решение 7).

## Риски

- **Параметр `closedStreamId` расползается.** `complete.done` и `begin.done` строят адрес `...params`: без явной сборки строка перейдёт на следующий шаг (тест L3 ловит).
- **Снимки.** Любой снимок помимо четырёх называемых — стоп; просмотр `git diff` обязателен.
- **Ручная проверка Ф3** (персона с двумя живыми записями): в `core-education` такой персоны нет (Андрей — одна живая и одна ушедшая, `core-education.ts:551-603`). Оркестратору нужен тестовый мир с двумя живыми записями; если нет — собрать из двух записей в `streams-enroll`-подобном e2e. Ограничение процесса, не часть среза.
- **e2e бота.** После правки текста предупреждения прогнать `streams-inactivity` и `study-hub`.
- **Стареющая строка.** После перезагрузки экрана B через час строка «Занятие в потоке «A» завершено» остаётся: принято (решение 4).

## Правила (ID)

- `dmg-core`: DOM-18 (экран решает по полям готового ответа: `closedElsewhere` из результата, а не пересчёт), MAN-01 (`label`/`description` у новых примеров, полей и параметра), MAN-13, ERR-04, CODE-04 (комментарии только по делу, без «ФР-N» в коде — C-DEBT-62), TST-01…03, TST-05, TST-06, TST-08, TST-09.
- `dmg-ui`: UI-06 (реестры кода и видов полны), UI-08 (чтение — query), UI-13/UI-14 (тексты и `description` полей `closedStreamId`, `streamTitle`), UI-15, UI-19 (`params` строгие — новое поле объявлено), UI-20 (примеры проходят схемы: `twoLive`, `afterSwitch`, `first`, `repeat`).
- проект: D-OS-8 (адрес — недоверенные данные), D-OS-13 (двери главного меню), ARC-04, ARC-14…16.

## Документы

Срез `dmg-core` не правит. Документы проекта (задачи «Данные» и «Документы» плана):

**`dmg-data-keeper`:** шаги — п. 4 «Шагов». Выход — раздел в `summary.md`.

**`documentarian`:**
- `docs/decisions.md`: новое **`D-OS-15`** после `:334`, формат записей серии (заголовок «### D-OS-15. …», блоки «Где», «Почему», «Отвергнуто», «Цена», «Переиграть», автор и дата в конце). Содержание: снимается правило «одна живая запись на платформу» (`notStudyingElsewhere`, `ALREADY_STUDYING`), остаётся запрет повтора в тот же поток (`notStudyingThisStream`); вопросы о записях с областью — `SchoolStudentDqs` (`live`, `liveIn`, `isStudent`, `isStudentOf`), поле `schoolId` в записи не заводится; «Моя учёба» при двух и более живых — список; одно открытое занятие у человека, автосмена в `SessionSwitchDcs` (не событие и реакция: окно с двумя открытыми занятиями); уход из группы отмечает записи школы, человек в группе один раз; проверка «единственной записи» — `platform/domain/src/stream/student/single-record-reads.test.ts`. Отвергнуто: лимит записей; правило «не два живых в одном модуле»; активная школа в этом треке. Нурболат, 2026-12-08 (решения постановки п. 1–4) и оркестратор.
- `platform/domain/docs/stream.md`: § 2 — `:21` абзац «Живая запись у человека одна…» заменить на «живых записей сколько угодно, повтор в тот же поток запрещён; заявка не живая запись»; `:25` — убрать «и у человека нет живой записи — проверка та же, что при одобрении заявки»; `:81` — «открыто не больше одного занятия у человека: начало или возврат занятия в другом потоке закрывает прежнее с итогом, как «Завершить»». Критерий приёмки Ф3 `grep -n "одна\b.*живая\|Живая запись у человека одна\|нет живой записи" platform/domain/docs` пуст.
- `platform/domain/docs/school.md` § 3 (`:55-63`): основание «он студент идущего потока школы» — «в любом из потоков»; добавить, что человек с двумя живыми записями состоит в группе один раз и уход из одного потока его не исключает.
- `roadmap/debt/product.md:47-52` D-DEBT-16: убрать пункт (1) про `ALREADY_STUDYING` у ментора, пункты (2) и (3) остаются; «Последний выданный ID» не меняется.
- `roadmap/schools-system.md:66-76`: сверить с кодом Ф1–Ф3 (требования «по школе» сняты при создании трека: основания по `liveIn(schoolId)`, часовой пояс, название школы у записи, подключение второй школы); текст «До модуля школ «Моя учёба» показывает все записи» верен.
- `README.md:47`: «участие в потоке (модуль `stream`, `getActiveStudent`)» → «запись в потоке (модуль `stream`, `getStudentInStream`)».
- `docs/state/`: `bun run graph`, `bun run docs:gen`; вручную не править. Изменятся страницы `studyHub`, `studyStep`, `studyStalled`, примеры.
- Проверки: `bun run docs:gen --check`, `docs:links`, `bun run check`.

## Критерии приёмки

У каждого поведения один уровень. Тесты пишет `dmg-test-designer` до кода. Красный — падает до реализации, зелёный сразу — характеризация.

**Хаб `learning`** (код экрана, `study-hub.scode.test.ts`):
- H1 (красный). Две живые записи, адрес пуст: данные — `records` из двух строк в порядке ответа, `record` нет, `hasMany: true`, `getStudentProgress` не вызван.
- H2 (красный). Живая `active` и живая `enrolled` — тоже список.
- H3 (зелёный сразу). Две живые и `streamId` одной из них — `record.streamId` этой записи, `records` нет.
- H4 (красный). Две живые и `streamId` не из записей — список (раньше открывалась первая живая).
- Пример `twoLive` и снимок «Моя учёба с двумя живыми записями — список» (приёмка 7).

**Предупреждение** (приёмка 5, 7):
- N1 (красный, ncode, `study-stalled.ncode.test.ts`). Данные `{ days, streamTitle }`, единственное чтение — `getStream` по `streamId` payload; отказ чтения — отказ загрузки; ссылка прежняя.
- N2 (красный, вид, новый `study-stalled.view.test.ts`). Текст содержит «в потоке «T» уже N дней», заголовок и вторую строку; старой фразы без потока нет.
- N3 (красный, e2e). Два утверждения `streams-inactivity.e2e.test.ts:112,152` с названием потока: доставка и ссылка остаются.
- Снимки `studyStalled first` и `repeat` с названием потока.

**Строка автосмены** (приёмка 10; домен — Ф1, `session-switch.dcs.test.ts`):
- L1 (красный, код хаба): `startSession`, `resumeSession`, `returnSession` с результатом `closedElsewhere` ведут на `studyStep` с `closedStreamId` = закрытый поток; без `closedElsewhere` адрес без ключа (существующие `:953-1010` зелёные).
- L2 (красный, `step-done.scode.test.ts`): `begin` — то же.
- L3 (красный, `study-step.scode.test.ts`): `begin` — то же; `complete` с адресом, где есть `closedStreamId`, ведёт на следующий шаг без параметра (красный до объявления параметра: `params` строгие).
- L4 (красный, `study-step.scode.test.ts`): `load` с `closedStreamId` — данные `closedElsewhere: { streamTitle }`, одно дополнительное чтение `getStream` по закрытому потоку; отказ чтения — экран готов, строки нет, дефектов нет; без параметра дополнительных чтений нет (зелёный сразу).
- L5 (красный, `study-step.view.test.ts`): строка над карточкой при `closedElsewhere`, без него её нет.
- Снимок `studyStep afterSwitch` (приёмка 10).

**Бездействие и отзывы по записи** (приёмка 5; все зелёные сразу):
- I1 (`inactivity-sweep.job.test.ts`). Две живые записи одного `userId` в разных потоках с разным `enrolledAt` (одна на день позже): на 5-й день предупреждение только по первой, на 6-й — только по второй (каждая — свой `streamId` и `studentId`), маркеры `notices` у каждой свои.
- R1 (`mark-abandoned.uc.test.ts`). Ментор снимает запись B: живая запись A того же человека не меняется (`status`, версия, шаги), опубликовано одно `abandoned` — по B.
- P1 (`create-student-campaign.er.test.ts`). Человек ушёл из потока A, затем из потока B: две кампании с ключами `(A, он, left)` и `(B, он, left)`, у каждой свой исход; повтор события A не создаёт третью (расширяет `:260`, где один поток).
- P2 (`get-my-campaigns.uc.test.ts`). Две кампании субъекта в двух потоках: две карточки со своим `scopeId`, прогресс «M/K» у каждой свой (отзывы только в одной — у другой `done: 0`).
- ФР-7 и `mentoring`: проверено чтением (решение 8), новых тестов нет.

**Удаления и состав:**
- `grep -rn "не занимаешься уже" frontend platform runners` пуст.
- Снимки: ровно `studyStalled first/repeat` перевёрнуты, `studyHub twoLive` и `studyStep afterSwitch` добавлены; остальные без изменений.
- `bun run graph`, `bun run docs:gen`, `bun run docs:gen --check`, `docs:links`, `bun run scripts/agent-gate.ts`, `bun run check` зелёные. Рост числа тестов (около 20) объясняется H1, H2, H4, L1–L5, N1–N3, I1, R1, P1, P2 и примерами; падение — строками таблицы TST-08.
- Заключение `dmg-data-keeper` в `summary.md` (приёмка 8); `D-OS-15` записан, `stream.md`, `school.md`, D-DEBT-16, `README.md:47` обновлены (приёмка 9).

## Режим

«Стандарт»: меняется вид для человека (список «Моей учёбы», текст предупреждения, строка на экране занятия), добавляется параметр адреса. Независимые тесты до кода обязательны. Спайк не нужен: возможность `done` получать результат и строгость `params` проверены по коду (`study-step.scode.ts:35`). Ревью — `dmg-reviewer`, Opus.

## Решения оркестратора по брифу (2026-12-09)

1. Бриф принят без правок по существу; утверждения о коде сверены (`choose` `:241-256`, `ClosedElsewhereVo`, `...params` в `studyStep.complete/begin`, последний `D-OS-14`).
2. Тактические решения 4–7 брифа — без вопроса Нурболату (стратегии нет, переиграть — одна правка); строки — в «Решения без ответа» `summary.md`.
3. Критерий grep приёмки Ф3 в `plan.md` дополнен `нет живой записи` (расхождение 6); `D-OS-NN` → `D-OS-15`.

## Отчёт `dmg-test-designer` (Red, 2026-12-09)

Sonnet, ≈132k. Красные по существу — 23 (проверено оркестратором: 677 pass / 23 fail по 12 файлам): H1, H2, H4, пример `twoLive` и полнота примеров; L1 ×3, L2, L3 (`begin`, `complete`, плюс `toCurrent` без параметра — добавлено), L4 ×3 (с параметром, отказ чтения, параметр равен текущему потоку), L5; N1 ×2, N2, N3 ×2; списки снимков `studyStep afterSwitch`, `studyHub twoLive`. Характеризация зелёная сразу: H3, «две записи одного потока — не две живые», L1/L4/L5 без параметра, N1 ссылка, N2 заголовок, I1, R1, P1, P2 — дефектов backend нет. Удалённых тестов нет; переписаны: `study-stalled.ncode.test.ts` «данные — дни, чтений нет» (→ N1), два утверждения e2e `streams-inactivity`, шапка `study-hub.scode.test.ts`. В `learning-world.test-kit.ts` — `withClosedElsewhere(streamId)`; ответ `returnSession` в мире приведён к контракту.

**Решение оркестратора:** `complete` с исходом `already_completed` после явной сборки адреса ведёт на тот же шаг без `closedStreamId` (строка не повторяется); отдельного теста не нужно — правило то же, что у `toCurrent`.

## Отчёт `dmg-ui-author` (Green, 2026-12-09)

Sonnet, ≈96k. Хаб — `choose` считает живых по `lines`, `stepAt(data, closedStreamId?)`; `stepDone.toNext(…, closedStreamId?)`; `studyStep` — статический `stepAt` из четырёх полей в `complete`, `begin`, `toCurrent` (`already_completed` — тот же шаг без параметра); `load` читает название закрытого потока (отказ — без строки; равен текущему или шага нет — без чтения); `StepCardText.session(step, closedTitle?)`; `studyStalled` — чтение `getStream`, отказ — отказ загрузки. Снимки: изменены `studyStalled first/repeat`, добавлены `studyHub twoLive`, `studyStep afterSwitch` — других нет (проверено оркестратором). `bun run check` (оркестратор): 7090 pass / 0 fail, 379 снимков. Отклонений от брифа нет. Документы задачи «Документы» правил оркестратор параллельно (D-OS-15, `stream.md`, `school.md`, D-DEBT-16, `README.md`, `schools-system.md`).

## Отчёт `documentarian` (сверка документов, 2026-12-09)

Sonnet, ≈39k. Утверждения D-OS-15, `stream.md`, `school.md`, D-DEBT-16, `README.md` сходятся с кодом; остатков удалённого нет (кроме перечня в самом D-OS-15 и датированного `docs/research/docs-state-usage-2026-12.md`); номер и формат D-OS-15 верны; `docs:links` — 130 файлов, нарушений нет. Правки оркестратора: `roadmap/ui-screen-logic.md:3` — пример правила выбора записи приведён к D-OS-15; `stream.md` § 8 — строка о закрытом занятии дословно, со значком.

## Отчёт `dmg-reviewer` (ревью `350867f..6af3b52`, 2026-12-09)

Opus, ≈168k. Блокеров нет; вердикт — принять после п. 1, 2. Проверено: `closedStreamId` не уходит дальше ни в одном переходе (`complete`, `begin`, `toCurrent` — явный `stepAt`; `sessionInput` берёт только `streamId`), правило `choose`, `load` и отказы, отказ загрузки `studyStalled`, DOM-18, UI-08/19/20, снимки, C-DEBT-62, документы.

1. Важно — `study-hub.scode.test.ts:642-659` «без closedElsewhere — адрес без ключа» дублирует `:1087,:1102,:1133`, а `JSON.stringify(...).not.toContain` ничего не ловит → удалить.
2. Важно — `study-step.screen.ts:48` описание экрана: «данные те же, что у `programStep`» неверно, о строке автосмены ни слова (граф молчит) → описать, перегенерировать.
3. «Закрыто началом» — и возвратом тоже (`study-step.screen.ts:59,76`, `step-card-text.ts:38`, `study-step.scode.ts:122`).
4. Критерий grep «не занимаешься уже» ловит отрицательную проверку в `study-stalled.view.test.ts:15`.
5. Частичные дубли: H1 (пример `twoLive`), H3, второй тест N2 (снимки), L5 (снимки).
6. JSDoc `study-hub.scode.ts:46-48` — длинная строка, порядок не как в коде.
7. `study-step.scode.test.ts:543` — «дефектов нет» в названии без проверки.
8. CH-01: строка автосмены не учтена в запасе тела (`step-body.ts:9-10`, `LIMIT = 3100`); примера худшего случая нет.
9. D-UI-52: `begin` на экране шага с автосменой и `already_completed` на экране со строкой меняют адрес — новое сообщение вместо перерисовки, прежняя карточка остаётся в истории.
10. JSDoc класса `StepCardText` без новой строки.

## Решения оркестратора по ревью (2026-12-09)

- П. 1, 2, 3, 4, 6, 7, 10 — правка (flash, `me-F3-review`).
- П. 5: удалить H1 и второй тест N2 (их держат пример `twoLive` с `toStrictEqual` и снимки); H3 и L5 оставить — H3 закрепляет границу нового правила (адрес важнее «две живые»), L5 — отличие вида `studyStep` от `programStep`.
- П. 8: принять обрезку стражем `ExampleLimits`/`StepBody` без нового примера — строка ≤ ~80 знаков при названии потока обычной длины, тело с запасом до лимита Telegram; длинные названия — редкость. Переиграть — пример `afterSwitchLong`.
- П. 9: принять — строка приходит новым сообщением, прежняя карточка остаётся в истории, как при любом переходе на другой адрес; записано в «Сохраняемом поведении» ниже.

**Дополнение к «Сохраняемому поведению»:** переход на адрес с `closedStreamId` (а с него — на адрес без параметра) — новое сообщение, а не перерисовка (D-UI-52, след — адрес целиком); прежняя карточка остаётся в истории.
