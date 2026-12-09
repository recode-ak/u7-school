# Бриф среза: stream/user-study

Фаза 2 трека `my-profile_20261209`, модуль `stream`, режим «Стандарт». Черновик — `dmg-tech-lead`. Ссылки `файл:строка` — на состояние до среза (HEAD `acf8c579c`). Образец формата — [user-name.md](./user-name.md).

Решение по уровням тестов: у каждого поведения один уровень-владелец (`testing.md` § 3). Приём и отказ picklist и разбор схем не тестируются (урок Ф1).

## Расхождения spec и плана с кодом

Идут в spec и plan до Red (внести orchestrator-у).

1. **Слова исхода.** Spec, решение 7: «прошёл, рекомендован», «прошёл без рекомендации», «не доучился». В коде «рекомендации» нет. Исходы модуля:
   - `advanced` — «Пройден», `student.ar.ts:72` и `outcome-words.ts` («пройден»);
   - `not_advanced` — «Пройден, но не освоен»;
   - `unfinished` — «Не пройден» (`frontend/streams/chat/src/choose-next/outcome-words.ts`, `student.state.ts:133-143`).
   Студент уже получает в сообщениях слова «пройден / пройден, но не освоен / не пройден». UC отдаёт коды, не слова; слова — Ф9. Вопрос Нурболату — Q-1.
2. **Причина ухода.** `dmg-product` (`setup/product-profile.md`): «`declined` и `abandonDetails` не отдаёт». Spec ФР-7 и решение 7 требуют различать «ушёл сам / снят ментором / снят за бездействие».
   - Признак исхода `outcome.signs` склеивает `by_mentor` и `inactivity` в `removed_by_mentor` (`student.ar.ts:469-488`).
   - Без `abandonDetails.cause` три категории не различить, поэтому отдаём `cause`. `who` не отдаём: он выводится из `cause`.
3. **Категории.** `dmg-product`: «`studying | enrolled | requested | completed | ended`». Для «как есть» это лишний словарь. Берём сырой `status` участника (`MEMBER_STATUSES`, `student.state.ts:145-155`) плюс `cause`. `requested` и `declined` в ответ не входят (Решение Р-3).
4. **Зона.** `tech-lead-plan.md`: «`PersonPlaces.place(uuid)`». Это порт раннера (`open-school-bot.ts:90-96`). В домене `stream` зона школы — `StreamDeps.schoolZone` (`backend/stream/src/stream.module.ts:120`), `SchoolDay(zone)` уже используется в `get-stream.uc.ts`, `complete-stream.uc.ts`.
5. **Состав DQS.** Product: «`OwnStudentDqs`, `StudentProgressDqs.computeProgress`, `SchoolDay`, `StudySessionLog`». Чего не хватает:
   - `SchoolDay` не умеет номер дня и неделю (`school-day.ts:78-` — только `startOf`, `dayOf`, `startOfDayAfter*`);
   - `StudySessionLog` снаружи Ar недоступен (`student.ar.ts:1168` `private sessions()`);
   - суммы времени шагов в `StudentProgressDqs` нет (есть `computeStepTimeStats`, `computeAvgTime`, `student-progress.dqs.ts:265,280`).
6. **«Ответы анкет» в аудите (plan Ф2).** В `stream` ответов анкет нет — они в модуле `questionnaire`. Для `stream` проверяем: `declineReason`, `completionDetails.nextPreference`, `alumniReview`, `abandonDetails.who`, `F.service` (`notices`, `studySessions[].remindersSent`, `enrollmentKeyChangedAt`, `topic.announcedAt`), `F.sensitive` (`enrollmentKey`).
7. **`visible: true`.** Plan и spec не говорят, что у новых UC в Ф2 нет экрана. UI-11 (`arch:check`) требует вызывающего у `visible: true`. Поэтому `visible` не ставим (по умолчанию `false`); включает Ф9 — как в Ф1 (`user-name.md` Р-11).
8. **Приёмка Ф2 «критерий 6 на уровне домена».** Недели и серии нигде в домене не считались. Единственный «понедельник» в коде — UI-класс `HistoryCalendar` (`frontend/mentoring/logic/src/view-student-history/history-calendar.ts:108-113`, `mondayOf`) для раскладки истории по зоне места. Домену его переиспользовать нельзя (слой фронта), нужно правило в домене. Это дубль вне границ: `HistoryCalendar` в Ф2 не трогаем (Q-5).
9. **Состав модуля.** Единственный тест состава `stream` — `platform/domain/src/stream/stream.module.student.test.ts:89-125` (списки `STUDENT_UC`, `STREAM_UC` и др.). Проект имеет `docs.generated` (`.dmg/config.json`, `docs/state/`; `docs:gen --check` в `check`), поэтому по TST-09 список — переписанная декларация (Решение Р-14).
10. **`getStudentProgress.days`.** Spec ФР-11: «полем из UC (`days`)», место не названо. Решение — Р-9. Прежний счёт в v0.2.6 — `max(1, floor((сейчас − enrolledAt)/24ч))` для любой записи (`git show v0.2.6:apps/u7-bot/src/controllers/learning/stories/progress.ts:129-140`). Для ушедших и завершивших это «до сегодня» — вводящее в заблуждение, переопределено в Р-9.

## Границы

**Домен** (`platform/domain/src/stream`, страница — [docs/state/open-school/stream/](../../../../docs/state/open-school/stream/index.md)):
- `school-day.ts` (+ `school-day.test.ts`) — два вопроса: номер дня и номер недели школы;
- `student/study-session-log.ts` — `moments()`;
- `student/student.ar.ts` — вопросы `studyMoments()`, `endedAt()`, `studyOutcome()`;
- новый `student/study-outcome.types.ts` — VO исхода участника (в `student.types.ts` нельзя: `student.state.ts` импортирует его, получится цикл);
- `student-progress.dqs.ts` — `studyTime()`, `daysInStudy(day, at)`;
- новые: `study-calendar.ts` (+ тест), `user-study.dqs.ts` (+ тест), `user-study.types.ts`, `user-mentoring.dqs.ts` (+ тест), `user-mentoring.types.ts`;
- новые Def: `student/uc/get-user-study.uc.ts` (агрегат `Student`), `stream/uc/get-user-mentoring.uc.ts` (агрегат `Stream`);
- правка Def `student/uc/get-student-progress.uc.ts` — поле `progress.days`;
- `stream.module.ts` (`useCases`, :101), `contract.ts` (Def и типы выходов);
- `platform/domain/docs/stream.md` — новый раздел о сводке человека (§ 8 или § 10).

**Прикладной слой** (`backend/stream/src`):
- новые `student/uc/get-user-study.uc.ts`, `stream/uc/get-user-mentoring.uc.ts` (пара путей домену, MAN-10);
- правка `student/uc/get-student-progress.uc.ts`;
- `stream.module.ts` (карта: `useCases`, рядом с :148 и :170);
- тесты UC;
- условно (Р-12): метод `findByStreams` в `StudentRepo` (`student/student.repo.ts`, `infra/student.json-repo.ts`, `student/student.repo.fake.ts`) — только если замер покажет необходимость.

**Сгенерированное:** `bun run graph && bun run docs:gen` (UC 61 → 63).

**Не трогать:**
- `platform/ui`, `frontend/**` — экраны Ф6, Ф8, Ф9; фейки `*.test-kit.ts` не типизированы жёстко (отвечают без `card`/`projects`), `progress.days` их не ломает;
- `runners/**`, `data/**`, `dmg-core`, `dmg-ui`;
- `StudentView`, `lastActivityAt()` (его читают Job бездействия и отставание), `StreamProgressDqs`, `StreamMembersDqs`, `OwnStudentDqs` — меняется только использование;
- `user.errors`, `StudentErrors` — новых ошибок нет (`errors: []`).

## Решения брифа

**Р-1. Где живёт сводка.**
- `getUserStudy` — Def в `student/uc` (агрегат `Student`, читает записи человека), DQS `UserStudyDqs` рядом с данными.
- `getUserMentoring` — Def в `stream/uc` (агрегат `Stream`), DQS `UserMentoringDqs`.
- Оба: `type: 'query'`, `callers: ['user']`, `policy: allowAll`, `errors: []`, `visible` не ставим (расхождение 7). Прецедент — `ListOwnStudentsUcDef` (`list-own-students.uc.ts`).
- Субъекта во входе нет: `userId` — выбор читателя. Поэтому `allowAll` — решение spec (решение 5: профиль любого открывает любой зарегистрированный).
- Неизвестный `userId` отвечает так же, как человек без записей: пустым ответом (нет оракула существования).
- Гости не читают (`callers: ['user']`, как задано).

**Р-2. Что считается участием.**
- В `getUserStudy` и `getUserMentoring` входят только записи-участники (`StudentAr.isMember()`).
- Заявка (`requested`) и отклонённая (`declined`) не отдаются: заявка — намерение, не участие; «заявок в составе нет» (`student.state.ts:145-148`, `stream.md` § 2, `getStreamMembers`). Участники потока уже публичны, заявки — нет. Раскрыть ждущую заявку значило бы открыть то, что сегодня видит только ментор.
- Из-за этого `declineReason` в выход не попадает по построению, а не фильтром.

**Р-3. Исход «как есть».**
- Строка потока: `status` участника (`enrolled | active | abandoned | advanced | not_advanced | unfinished`) и `cause` (`voluntary | by_mentor | inactivity`) только у `abandoned` и только если причина записана.
- Старые записи `abandoned` без `abandonDetails` (`student.ar.ts:475-476`, комментарий «Legacy») отдаются без `cause`: «ушёл, причина не записана». Слово на экране — Ф9, нейтральное.
- Знание «статус + причина → исход» — одно место, вопрос Ar `studyOutcome(): { status, cause? } | undefined` (по образцу `outcomeCategory()`, `student.ar.ts:334`, «единственная точка знания»). Не участник — `undefined`.
- Словарь `cause` — ссылкой на `AbandonDetailsVo.entries.cause` (D-39), не копией. Новых слов-оценок и своего словаря исходов не заводим.
- `who` не отдаём.

**Р-4. Что в строке потока (`getUserStudy.streams[]`).**
- `studentId` (запись; адрес экрана прогресса), `streamId`, `title?` (потока нет — строка остаётся без названия и без шагов, как `listOwnStudents`), `enrolledAt`, `endedAt?` (Р-5), `status`, `cause?`, `steps?` (прогресс k из n, схема `ProgressVo`), `studyMs?`.
- `studentId` отдаём: он уже публичен в строках `getStreamProgress` (`allowAll`, гость), а у `getStudentProgress` решение «открыто» от 2026-11-28.
- Прогресс — `StudentProgressDqs.computeProgress()` без своей формулы. Процент в данных остаётся (схема `ProgressVo` одна, D-39); показ процентов запрещён экраном Ф9, не UC.
- Время на шагах — сумма `studyTimeOf` по шагам записи; нет ни одного шага со временем → поля нет. Новый метод `StudentProgressDqs.studyTime(): number | undefined`; суммирует по тем же шагам, что `computeStepTimeStats` и `computeAvgTime`.
- Порядок — `OwnStudentDqs.ordered()` (`own-student.dqs.ts:36`: живые первыми, свежие сверху). Карточка Ф8 берёт первые три.
- Нет данных — нет поля; пустой массив — «нет данных»; нулевые счётчики не отдаются.

**Р-5. Конец участия (`endedAt`).**
- Вопрос Ar `endedAt(): Timestamp | undefined`: у завершённых — `graduatedAt()` (`student.ar.ts:416`: `completedAt ?? updatedAt`); у ушедших — `updatedAt`; у живых и не участников — `undefined`.
- Дата ухода не хранится — только `updatedAt`, поэтому приблизительная (возврат от `dmg-ux`: «участие закончено {дата} — приблизительная»). В Def — в `description` поля.
- `updatedAt` ушедшего меняется только его уходом: `reinstate` меняет статус, остальные мутации — у живых и выпускников.

**Р-6. Что такое «занятие» для дней и недель (правило в одном месте).**
- Момент учёбы (вопрос Ar `studyMoments(): Timestamp[]`):
  - `completedAt` шагов самого студента (`completionSource === undefined`) — как `ownSteps()` (`student.ar.ts:1200-`);
  - `startedAt` и `lastActionAt` каждого занятия; у `closedBy: 'reconstructed'` берём только `lastActionAt` — начало оценено по медиане, не измерено (`stream.md` § 8, «Восстановленные занятия»).
- Выдача шага не считается занятием: так «призрак» (шаг выдан при запуске потока, ничего не сделано) не получает «день занятия».
- Отличие от `lastActivityAt()` (`student.ar.ts:504`: `completedAt ?? issuedAt` и `lastActionAt`) — сознательное: у `lastActivityAt` свой смысл (отсчёт бездействия, выдача шага — его часть). Его не меняем. Расхождение в doc-комментарии `studyMoments()` и в `stream.md`. Вариант Б — переиспользовать `lastActivityAt()`: дешевле, но «последнее занятие» и «дней занятий» посчитаются по выдаче шага. Q-4.
- `StudySessionLog.moments()` отдаёт моменты занятий (методу `StudentAr` нужен доступ к приватному `sessions()`, `student.ar.ts:1168`). Тест — на уровне Ar.

**Р-7. День и неделя — в `SchoolDay`, расчёт — в классе `StudyCalendar`.**
- `SchoolDay` (`school-day.ts:78`, «пара календарный день ↔ момент») получает вопросы `dayNumber(at): number` (число суток от 1970-01-01 по дню школы) и `weekNumber(at): number` (номер недели школы, неделя с понедельника; соседние недели — соседние числа). Приватные `dayParts`/`shiftDay` в файле уже есть, второго «понедельника» в домене не заводим.
- Время только аргументом (DOM-14).
- Новый класс `StudyCalendar` (`study-calendar.ts`, конструктор `SchoolDay`; расчёты, не state), API без свободных функций:
  - `activity(moments)` → `{ days, weeks, longestStreak }`: различные дни школы, различные недели, самая длинная цепочка соседних недель;
  - `periodWeeks(spans)` → число недель объединения отрезков `[from, to]` (недели, покрытые хотя бы одним отрезком).
- Порог ритма — экспортируемая константа `RHYTHM_MIN_WEEKS = 4` в `user-study.dqs.ts` (API-06 по духу). Ритм отдаётся только при `periodWeeks >= RHYTHM_MIN_WEEKS`.

**Р-8. Итоги `getUserStudy.summary` (нет участия — поля `summary` нет).**
- `since` — самое раннее `enrolledAt` среди участий (данные с);
- `lastStudyAt?` — максимум моментов учёбы по всем записям; нет моментов — нет поля;
- `studyDays?` — дней занятий; нет — нет поля;
- `rhythm?` — `{ periodWeeks, activeWeeks, longestStreak }`, только при `periodWeeks >= 4`.

Период недель — объединение отрезков записей, а не весь календарь с первого занятия, чтобы паузы между потоками не превращались в «пропуски» (риск «Брошу: красные пустоты» из `us-student.md`). Отрезок записи:
- `from` — первый момент учёбы записи; записи без моментов отрезка не дают;
- `to = max(endedAt ?? at, последний момент записи)`, так что активные недели входят в период.

Вариант Б — один отрезок от первого занятия до последнего события; проще, но паузы между потоками видны как «пропуски». Q-3.

**Р-9. `days` в `getStudentProgress`.**
- Поле — `progress.days?` (необязательное целое, вместе с остальными расчётами; без потока `progress` нет — как сейчас).
- Метод `StudentProgressDqs.daysInStudy(day: SchoolDay, at): number | undefined`: календарные дни школы от дня `enrolledAt` до дня `endedAt ?? at` включительно (день записи — первый; не меньше 1).
  - Только участники (`isMember()`), у заявки и отклонённой — нет поля.
  - `enrolled` (зачислен до старта потока) тоже получает счёт: дата на экране — `enrolledAt` (`study-progress.view.ts:126-130`), счёт от неё же.
- Отличия от v0.2.6:
  - зона школы, а не 24-часовые сутки;
  - конец — выход, а не «сегодня», у ушедших и завершивших. Q-2: вариант Б — «до сегодня», как раньше.
- Допуск — прежний (`allowAll`, `['user','guest']`). Экран — Ф6 (снять D-DEBT-13 там, `roadmap/debt/product.md:35`).
- В UC: `new SchoolDay(this.resolve.schoolZone)` и вызов метода без `if` (API-01).

**Р-10. `getUserMentoring`.**
- Вход `{ userId }`. Потоки — `streams.findAll({ mentorId: userId })`.
- Участники каждого потока — `students.findByStream`.
- Строка потока: `streamId`, `title`, `status` (как есть: `enrollment | active | completed | archived`), `startDate`, `completedAt?`, `students` (число людей), `outcomes[]`.
- `summary?`: `people` (различных людей по всем потокам) и `outcomes[]` (суммы по участиям). Потоков нет — `streams: []`, `summary` нет.
- Участник потока — самая новая запись человека в потоке (`OwnStudentDqs.inStream`: «самая новая по `enrolledAt`», `own-student.dqs.ts:14-28`): у человека, повторившего поток, исход старой записи не считается второй раз. Единое правило записи, не копия.
- `outcomes[]` — `{ status, cause?, count }` по участникам-записям; нулевые корзины не отдаются; порядок — как `MEMBER_STATUSES`, затем `voluntary`, `by_mentor`, `inactivity`. Корзина — пара `status` + `cause` (Р-3).
- Идентичности студентов в ответ не входят.
- Статус потока отдаётся как есть. Какие потоки считать «идут» и «вёл» (набор — не «вёл»?), решает Ф9; UC не отфильтровывает.
- Поток «Заявки» — как Р-2.

**Р-11. Состав выходов.** Типы выходов (схемы valibot с `description` на каждом поле, MAN-02, без `transform` и `check`, MAN-03) — в `user-study.types.ts`, `user-mentoring.types.ts`; экспорт Def и типов `UserStudy`, `UserMentoring` через `contract.ts`. Классы и DQS через контракт не экспортируются (D-45).

**Р-12. Замер и условная оптимизация.**
- `StudentJsonRepo` на каждый вызов читает и разбирает весь файл записей (`infra/student.json-repo.ts:68-76`, `rows()`; `findByUser`/`findByStream` фильтруют после разбора). `getUserMentoring` с N потоками — N разборов.
- До замера репозиторий не меняем. Если замер покажет перерасход (порог — ориентир, Р-13), — метод `findByStreams(streamIds)` с одним разбором (порт, JSON-репозиторий, фейк, контрактный тест репозитория); решение — по замеру, в бриф не закладывается.
- Долга по этому нет (`roadmap/debt`, поиск по «индекс», «json-репозитор» пуст): при превышении порога — запись в долг (триггер: размер `students.json`).

**Р-13. Замер времени `getUserStudy`.**
- Фикстуры `data/fixtures` малы: 5 записей студентов (`data/fixtures/streams/students.json`, 2 КБ), 7 потоков. На них замер — только нижняя граница.
- `DB_DIR=./data/fixtures` напрямую не использовать: сборка `U7App` пишет `oplog/` в каталог данных. Замер — на копии каталога в scratchpad.
- Скрипт замера — в scratchpad, в git не идёт, собирает `U7App` над копией и вызывает `getUserStudy` через `apiApp.dispatch(...)` (форма — `scripts/_app.ts` `ScriptApp.run`) с вызывающим-пользователем.
- Что измерять: прогрев + 30 вызовов; медиана, p95, максимум; отдельно — доля разбора файла.
- Размеры (синтетика, генератор в scratchpad дописывает в копию `streams/students.json` валидные записи): фикстуры как есть; 1 000, 5 000, 20 000 записей балласта по 40 шагов и 15 занятий; у целевого человека 8 записей. Для `getUserMentoring` — ментор с 10 потоками по 30 студентов.
- Размер `data/students.json` на проде не читаем (`data/` запрещён). Оценку объёма берём у Нурболата или с запасом по таблице.
- Ориентир (не тест и не условие приёмки — время нестабильно в CI): p95 ≤ 300 мс на 5 000 записей. Условие приёмки — результат записан и вывод «достаточно / нужна оптимизация (Р-12)» сделан. Запись — в `summary.md` трека (раздел «Замеры»; пишет orchestrator из отчёта автора).

**Р-14. Тесты состава.**
- В `stream.module.student.test.ts` тест «состав» (`:89-125`, списки `STUDENT_UC`, `STREAM_UC`, `GROUP_PARTICIPANT_UC`, `STREAM_NUMERATOR_UC`) удаляется: состав держат `docs/state` (`docs:gen --check`) и `arch:check`.
- Прочие тесты файла — свойства Def (`visible`, `callers`, `type`; `:127-185`) — переписанная декларация (TST-09). Кандидаты на удаление; решает ревью по строкам «что защищал → где покрыто» (см. «Судьба тестов»).
- Тест «контракт не экспортирует классы и DQS (D-45)» (`:187-206`) остаётся без изменений; новые классы в контракт не экспортируются.
- Вне границ Ф2 те же списки — `user.module.test.ts` (Ф1 его обновил до «14 UC»), `peer-review.module.test.ts:13`, `course.module.test.ts:15`, `questionnaire.module.test.ts:42`: Q-6.

**Р-15. Документы.** `platform/domain/docs/stream.md` — новый раздел «Сводка человека» (после § 8): что такое день и неделя занятия, ритм от 4 недель, почему выдача шага не занятие, заявки не участие, `endedAt` приблизительная, исход как есть. Обновляет `dmg-domain-author` в той же фазе. `docs/ux.md` § 9, `docs/product/product.md`, `docs/decisions.md` — Ф12 (`documentarian`).

## Шаги

### 1. `dmg-test-designer` (Sonnet, high) — Red

Тесты по контракту брифа, должны падать; в отчёте — какие красные по импорту, какие по утверждению. Один уровень на поведение (таблица ниже). Приём/отказ picklist и разбор схем не проверять; `callers` и `allowAll` не проверять (TST-09).

Домен (`platform/domain/src/stream`, фикстуры — `student/student.fixture.ts`: `stored`, `completed`, `issued`, `closedSession`, `openSession`):

- `school-day.test.ts` (дополнить): `dayNumber`, `weekNumber`.
  - соседние сутки — соседние номера; день школы, а не UTC (20:00 UTC — следующий день в `Asia/Oral`, как `school-day.test.ts:80`);
  - понедельник начинает неделю, воскресенье её заканчивает; пара «воскресенье → понедельник» даёт соседние недели;
  - граница года;
  - зона школы решает: один момент — разные номера в Орале и Токио.
- `study-calendar.test.ts` (новый): `activity` — несколько моментов одного дня → 1 день; моменты 23:30 и 00:30 по школе (в UTC — одни сутки) → 2 дня; недели; серия (две цепочки → длиннейшая; разрыв в одну неделю рвёт); пусто. `periodWeeks` — перекрытие отрезков не удваивает недели; разрыв между отрезками не входит в период; отрезок в одну неделю.
- `student/student.ar.test.ts` (дополнить):
  - `studyMoments`: завершённые шаги студента; зачёт синхронизацией не в счёт; выданный незавершённый шаг не в счёт; `startedAt` и `lastActionAt` занятия; у `reconstructed` — только `lastActionAt`; нет шагов и занятий — пусто;
  - `endedAt`: завершённая запись → `completedAt`, старая без `completedAt` → `updatedAt`; ушедший → `updatedAt`; живая и заявка → `undefined`;
  - `studyOutcome`: по одному представителю на статус участника; ушёл с каждой из трёх причин; ушёл без `abandonDetails` → без `cause`; заявка и отклонённая → `undefined`.
  - Таблицу `status → результат` не повторять на других уровнях.
- `student-progress.dqs.test.ts` (дополнить):
  - `studyTime`: сумма по шагам со временем; нет шагов со временем → `undefined`;
  - `daysInStudy`: день записи — 1; через 2 суток — 3; конец — `endedAt` у закрытой, `at` у живой; день школы, а не UTC; заявка и отклонённая → `undefined`; не меньше 1.
- `user-study.dqs.test.ts` (новый): сборка из записей и потоков.
  - заявки и отклонённые не входят (`declineReason` не просачивается по построению);
  - исход `status` + `cause` как есть (включая `inactivity` и `by_mentor` по отдельности);
  - шаги k из n по снимку потока; записи без найденного потока — строка без названия и шагов;
  - порядок `OwnStudentDqs.ordered()`;
  - `studyMs` есть и нет;
  - `summary`: `since`, `lastStudyAt`, `studyDays`; нет моментов — полей нет; нет участий — `summary` нет;
  - ритм: 3 недели — нет, 4 — есть; пауза между потоками не входит в `periodWeeks`; активные недели ⊆ период.
- `user-mentoring.dqs.test.ts` (новый): корзины `status` + `cause` (в том числе `inactivity` и `by_mentor` отдельно); участник потока — самая новая запись человека (повтор потока не удваивает); `people` различных людей по потокам; заявки не считаются; нулевые корзины не отдаются; порядок корзин; потоков нет — пусто.
- `stream.module.student.test.ts`: правка по Р-14 (удалить «состав»; прочие — по решению ревью).
- `single-record-reads.test.ts` — без правок: проверка сама ловит нарушителей. Новые UC отдают список строк, не `StudentView` → скан не срабатывает; сверить при Green.

Прикладной слой (`backend/stream/src`, фикстуры — `student/uc/student-uc.fixture.ts`: `makeEnv`, `studentState`, `streamOf`, `owner`, `stranger`, `REQ`; `SCHOOL_ZONE` = `Asia/Oral`):
- `student/uc/get-user-study.uc.test.ts` (новый): только проводка.
  - читаются записи указанного `userId`, а не вызывающего;
  - потоки подгружаются (`findByIds`), строка получает название;
  - зона школы применена (моменты 18:30 и 19:30 UTC — два дня школы, в UTC был бы один).
- `stream/uc/get-user-mentoring.uc.test.ts` (новый): проводка — потоки только этого ментора (другой ментор не попадает), участники подгружены.
- `student/uc/get-student-progress.uc.test.ts` (дополнить, 1 тест): `progress.days` выставлен по зоне школы, у заявки поля нет. Расчёт — на уровне DQS (`student-progress.dqs.test.ts`), здесь только проводка.

Судьба тестов (TST-08), затронутых фазой:

| Файл | Судьба | Что защищает / где покрыто |
|---|---|---|
| `school-day.test.ts` | дополнить | новые вопросы дня и недели |
| `student/student.ar.test.ts` | дополнить | три вопроса Ar; существующие `lastActivityAt` (`:1906-1917`, `:2801-2825`) без изменений — правило не меняется |
| `student-progress.dqs.test.ts` | дополнить | `studyTime`, `daysInStudy` |
| `get-student-progress.uc.test.ts` | дополнить 1 тест | проводка `days` |
| `stream.module.student.test.ts` — «состав» | удалить | состав и `dependsOn` → `docs/state` (`docs:gen --check`) и `arch:check` |
| `stream.module.student.test.ts` — `visible` ×2, `callers` читателей, approve/decline, reinstate, команды занятия | кандидаты на удаление (решает ревью) | `visible`/UI-11/UI-12 → `arch:check`; гость и `['user','guest']` у `getStreamProgress`, `getStudentHistory` → `get-stream-progress.uc.test.ts:78`, `get-student-history.uc.test.ts:64`; `callers: ['user']` команд → Policy-тесты и UC-тесты; если у какой-то строки покрытия нет — оставить |
| `stream.module.student.test.ts` — D-45 «не экспортирует классы» | оставить | защита поверхности контракта; `arch:check` её не гарантирует |
| `single-record-reads.test.ts`, `own-student.dqs.test.ts` | без изменений | скан и порядок `ordered()` — используются, не меняются |
| остальные тесты `stream` (≈70 файлов) | вне Ф2 | полный пересмотр — задача соседнего трека `test-audit-u7`; здесь — только файлы выше |

Дубль вне границ: `user.module.test.ts`, `peer-review.module.test.ts`, `course.module.test.ts`, `questionnaire.module.test.ts` — списки UC, закреплённые состав (Q-6).

### 2. `dmg-domain-author` (Opus) — Green, домен

- `SchoolDay`: `dayNumber`, `weekNumber` (Р-7); `StudySessionLog.moments()`; `StudentAr`: `studyMoments`, `endedAt`, `studyOutcome` (Р-3, Р-5, Р-6); VO исхода — `student/study-outcome.types.ts`.
- `StudyCalendar`, `UserStudyDqs`, `UserMentoringDqs` (Р-4, Р-7, Р-8, Р-10); `StudentProgressDqs.studyTime`, `daysInStudy` (Р-4, Р-9).
- Def двух новых UC и правка Def `getStudentProgress` (`progress.days`); типы выходов; `stream.module.ts` (`useCases`), `contract.ts`.
- `platform/domain/docs/stream.md` — раздел о сводке (Р-15).
- `bun run arch:check` до отчёта.

### 3. `dmg-api-author` (Sonnet) — Green, прикладной слой

- Реализации `GetUserStudyUc`, `GetUserMentoringUc` по образцу `ListOwnStudentsUc`/`GetStreamProgressUc`: `load` — `ok(undefined)`; `execute` — выборка записей (`findByUser`; `findAll({mentorId})` и `findByStream`), потоки (`streams.findByIds` по id, которые отдаёт DQS), затем DQS; `if` в UC нет (API-01).
- Правка `GetStudentProgressUc`: `progress.days` через `StudentProgressDqs.daysInStudy(new SchoolDay(this.resolve.schoolZone), this.now())`.
- Карта `useCases` в `backend/stream/src/stream.module.ts`.
- `bun run graph && bun run docs:gen`; `bun run check`, `CI=true bun test`.
- Замер (Р-13): скрипт в scratchpad, результат в отчёте (orchestrator переносит в `summary.md`).

### 4. `dmg-security-auditor` (Opus, high)

Проверить:
- выходы `getUserStudy`, `getUserMentoring` — белый список полей (см. раздел «Что не отдаётся»);
- `allowAll` и `callers: ['user']`: нет оракула существования по `userId`;
- обратный индекс «человек → потоки»: допустим по решению 5 spec и `docs/ux.md` § 9;
- нагрузка: полный разбор файла записей на каждое чтение при открытом `allowAll` и произвольном `userId` — приемлемость (замер, Р-12);
- `F.sensitive`/`F.service` в выходе отсутствуют; `oplog` ничего лишнего не получает.

### 5. `dmg-reviewer` (Opus, high)

Тесты затронутого — по таблице судьбы (TST-08); критерии 1–10; сверка границ и «Было → станет».

## Было → станет

### Домен

| Что | Было | Станет |
|---|---|---|
| UC `stream` | 61 | 63: `getUserStudy` (Student), `getUserMentoring` (Stream); `visible` не ставится |
| `SchoolDay` | `startOf`, `dayOf`, `startOfDayAfter`, `startOfDayAfterMonths` (`school-day.ts:78-`) | + `dayNumber`, `weekNumber` |
| `StudySessionLog` | вопросы последнего занятия, `lastActionAt`, `timeIn`, `stats` (`study-session-log.ts:76-`) | + `moments()` |
| `StudentAr` | `lastActivityAt()`, `graduatedAt()`, `studyTimeOf()`, `outcomeCategory()` (`student.ar.ts:416,504,530,334`) | + `studyMoments()`, `endedAt()`, `studyOutcome()`; существующие не меняются |
| `StudentProgressDqs` | прогресс, дерево, `computeStepTimeStats`, `computeAvgTime` (`student-progress.dqs.ts:98,265,280`) | + `studyTime()`, `daysInStudy(day, at)` |
| Новые классы | — | `StudyCalendar`, `UserStudyDqs`, `UserMentoringDqs`; `RHYTHM_MIN_WEEKS` |
| Выход `getStudentProgress` | `{ student, progress? }`, `progress` без дней (`get-student-progress.uc.ts:44-71`) | `progress.days?` (целое) |
| Правила дня/недели | в домене нет; UI-класс `HistoryCalendar` (раскладка истории) | в домене — `SchoolDay` + `StudyCalendar`; `HistoryCalendar` не меняется (Q-5) |
| `stream.module.ts` | `useCases` (:101) | + 2 UC |
| `contract.ts` | Def чтений (`:74,132,139`) | + 2 Def, типы `UserStudy`, `UserMentoring` |
| `platform/domain/docs/stream.md` | §§ 1-9 | + раздел о сводке человека |

### Прикладной слой

| Что | Было | Станет |
|---|---|---|
| Реализации UC | `listOwnStudents` (:181), `getStudentProgress` (:170), `getStreamProgress` (:148) | + `getUserStudy`, `getUserMentoring`; правка `GetStudentProgressUc` |
| `StudentRepo` | `findById`, `findByStream`, `findByUser`, … | без изменений; `findByStreams` — только по результату замера (Р-12) |
| Тесты | — | UC-тесты по проводке (см. шаг 1) |

### Что не отдаётся (список для аудита)

Состав выхода сводки, а не правило приватности: запись студента публична целиком через `getStudentProgress` (решение 2026-11-28; подтверждено Нурболатом 2026-12-09 по аудиту Ф2, `q_gthotplwz1`, вариант Б — «данные открыты по умолчанию»).

| Поле | Где в состоянии | Почему не входит |
|---|---|---|
| `declineReason` | `student.state.ts:186` | отклонённые заявки не отдаются (Р-2) |
| заявки `requested` целиком | — | намерение, не участие (Р-2) |
| `completionDetails.nextPreference` | `student.state.ts:190` | не нужен сводке (не скрыт: открыт в `getStudentProgress`) |
| `alumniReview` | `student.state.ts:194` | решение организатора о выпускнике; уже скрыто в `StudentView` |
| `abandonDetails.who` | `student.state.ts:5-15` | выводится из `cause` |
| `notices`, `studySessions[].remindersSent` | `F.service` | служебные |
| `studySessions` целиком, `steps` (id и моменты), `currentStepId`, `session` | state | сырой журнал; наружу — только агрегаты |
| `enrollmentKey` | `stream.state.ts` `F.sensitive` | кодовое слово |
| `topic.handle`, `topic.announcedAt`, `enrollmentKeyChangedAt`, `topicRemovedAt` | state потока | служебные и внутренние |
| идентичности студентов (`getUserMentoring`) | — | только числа |

Название потока, даты старта и завершения, `status` потока — открыты (публичны через `getStream`).

## Сохраняемое поведение

- `lastActivityAt()` и всё, что на нём: Job бездействия, `getStudentInactivity`, отставание `roster` — без изменений. Выдача шага остаётся частью «активности», но не «занятия» (Р-6).
- `getStudentProgress`: все прежние поля, допуск (`allowAll`, `['user','guest']`, `visible: true`), `NOT_FOUND`. Новое поле необязательное — фейки `*.test-kit.ts` и экраны не ломаются.
- `listOwnStudents`, `getStreamProgress`, `getStreamMembers`: ответы и допуск не меняются.
- Числовые правила `computeProgress`, `studyTimeOf`, `studyTimeOf`-медиана — не меняются, переиспользуются.
- Записи без `studySessions` (D-36), старые `abandoned` без `abandonDetails`, старые завершённые без `completedAt` читаются: строка исхода и дни собираются без отказа.
- События и Job не затрагиваются; новых событий нет.
- Права: `getUserStudy` и `getUserMentoring` открыты любому пользователю (`allowAll`); гостям нет.

## Внешние зависимости

- Чужие Def не вызываются (`calls` пуст). `dependsOn` модуля — `user`, `course` — не меняется. Фасады не нужны: существование пользователя не проверяется.
- Из модуля: `SchoolDay`, `OwnStudentDqs`, `StudentProgressDqs`, `StreamAr.view()`; зона — `StreamDeps.schoolZone` (`stream.module.ts:120`).
- Потребители контракта:
  - Ф6 — `progress.days`;
  - Ф8 — карточка: `getUserStudy` для «до трёх последних потоков с исходом» (первые три строки массива) и счёта «Отзывов…» из другого модуля;
  - Ф9 — окна «🎓 Учёба», «🧑‍🏫 Менторство» (включение `visible: true`).
- Для Ф8: карточка открывается на каждый вход в профиль, и полный разбор файла записей на каждый вызов — риск; решение «карточка читает `getUserStudy` или более лёгкое» — по замеру (Р-13).
- Для достижения «ментор» в карточке (Ф8) подойдёт существующий `listStreams({mentorId})`; `getUserMentoring` — для окна.

## Открытые вопросы

### Нурболату (формат — `process/questions.md`)

**Q-1. Как называем исход на сводке.**
- Ситуация: студент уже видит слова «пройден / пройден, но не освоен / не пройден» в сообщении «🎓 Итог по модулю» (`outcome-words.ts`). В spec — «прошёл, рекомендован / прошёл без рекомендации / не доучился».
- Для кого: студент (видит слова в двух местах), ментор (читает исход как факт).
- Варианты:
  - А — слова сводки = слова сообщения об итоге. Один и тот же исход называется одинаково везде; spec правится.
  - Б — слова spec на сводке. Исход назван по-разному в двух местах; студент может решить, что исходов шесть, а не три.
- Рекомендация: А. Откат дешёвый (один словарь на экране Ф9). Не блокирует Ф2: UC отдаёт коды. Задать пачкой на контрольной точке.

### Тактические — решены брифом, переигрываются дёшево (решает orchestrator)

**Q-2. `days` у ушедших и завершивших.** Выбрано: до конца участия (`endedAt`, Р-9). Вариант Б — «до сегодня», как в v0.2.6: у ушедшего год назад «в обучении 400 дн.». Рекомендация — выбранное. Откат: одна строка метода.

**Q-3. «Недели из периода».** Выбрано: объединение отрезков записей (паузы между потоками не входят, Р-8). Вариант Б — один отрезок от первого занятия до конца. Рекомендация — выбранное: «перерывы напоказ как провал» — причина ухода из `us-student.md`.

**Q-4. «Занятие» для дней: своё правило или `lastActivityAt()`.** Выбрано: своё — без выдачи шага (Р-6). Вариант Б — переиспользовать `lastActivityAt()`: проще, но «призрак» (выдан шаг, ничего не сделано) получает день занятия и дату «последнего занятия» без работы. Рекомендация — выбранное; расхождение двух правил описано в doc-комментарии и `stream.md`. Если Нурболат предпочтёт одно правило — менять `lastActivityAt()` отдельным решением (затрагивает Job бездействия).

**Q-5. Второй «понедельник» (`HistoryCalendar.mondayOf`, фронт).** Остаётся (раскладка истории по зоне места, вне границ). После Ф2 в домене есть `SchoolDay.weekNumber`; выровнять — отдельным шагом в Ф9 или позже (строка отчёта «Дубль вне границ: `frontend/mentoring/logic/src/view-student-history/history-calendar.ts` — неделя с понедельника»).

**Q-6. Тесты состава вне границ Ф2.** `user.module.test.ts` (Ф1 обновил список до 14 UC), `peer-review.module.test.ts:13`, `course.module.test.ts:15`, `questionnaire.module.test.ts:42` — те же списки UC при `docs.generated`. Рекомендация: удалять в той фазе, где модуль меняется (`peer-review` — Ф3), для `course`, `questionnaire` — вне трека (`test-audit-u7`); `user` — отдельным коммитом по решению orchestrator (правило пришло после Ф1).

**Q-7. Несколько школ.** `findByUser` вернёт записи потоков любых школ; фильтра `schoolId` нет (как у `listOwnStudents`). Приложение — одна школа (`StreamDeps.schoolId`). Рекомендация: не фильтровать; при втором экземпляре школы — вернуться (риск, не долг).

**Q-8. Повторный разбор файла (производительность).** Условный метод `findByStreams` и порог — Р-12, Р-13. По результату замера: «достаточно» → ничего; «нужна оптимизация» → метод, при росте — запись в долг по триггеру «размер `students.json`».

### Решения orchestrator (2026-12-09)

- Q-2…Q-5, Q-7, Q-8 — по рекомендации брифа.
- Q-6: состав `user.module.test.ts` — в области трека, удаляется отдельным коммитом в шаге ревью Ф2 (TST-08); `peer-review.module.test.ts` — в Ф3; `course.module.test.ts`, `questionnaire.module.test.ts` — вне трека, путь в `T-DEBT-15`.
- Q-1 — Нурболат (`q_f3u1c49v1r`): А — слова как в сообщении об итоге; spec, решение 7 — поправлено.

- Вопросы Red (orchestrator, тактика):
  - порядок `getUserMentoring.streams[]` — `startDate` по убыванию (свежие сверху, как `ordered()`);
  - поток без участников — строка `students: 0`, `outcomes: []`; `summary` есть, если есть хоть один поток (`people: 0`, `outcomes: []`);
  - участник потока — самая новая запись-**участник** человека (сначала `isMember()`, затем самая новая): поздняя заявка или отклонённая не стирает прошлое участие;
  - строка без найденного потока — без `title`, `steps` и `studyMs` (как `listOwnStudents`);
  - `UserStudyDqs(records).streamIds()` / `.build(streams, day, at)`, `UserMentoringDqs(streams, students).build()` — форма из Red принята.

## Правила (ID `rules.md`)

DOM-01, DOM-02, DOM-04, DOM-07, DOM-10, DOM-11, DOM-12, DOM-13, DOM-14, DOM-17, DOM-18, DOM-19, DOM-20, MAN-01, MAN-02, MAN-03, MAN-09, MAN-10, MAN-11, MAN-14, MAN-16, API-01, API-03, API-05, API-06 (порог константой), CODE-01, CODE-02, CODE-04, ARC-04, UI-11, UI-12, TST-01, TST-04, TST-06, TST-08, TST-09, TST-10 не применяется. Проектные: `process/rules.md` (ARC-06, ARC-07 — пара домен/реализация; TST-06 — `check`), D-OS-12 не затронуто. Новых ID срез не вводит; решения по Р-6 и Р-8 при необходимости оформляет orchestrator по `process/numbering.md` в Ф12.

## Документы

- `platform/domain/docs/stream.md` — раздел о сводке человека (Р-15), шаг 2.
- `docs/state/**` — регенерация (шаг 3).
- `docs/ux.md` § 9, `docs/product/product.md`, `docs/decisions.md`, `roadmap/debt/product.md` (D-DEBT-13: снимает Ф6) — Ф12, Ф6 (`documentarian`).
- `summary.md` трека — раздел «Замеры» (orchestrator).

## Критерии приёмки

Каждое поведение проверяет один уровень; UC проверяют только проводку.

1. **Исход «как есть»** (Ar `studyOutcome` + DQS): `status` участника и `cause`; `inactivity` и `by_mentor` различимы; заявки и отклонённые не входят. Выход не содержит полей из таблицы «Что не отдаётся»: `grep -rnE "declineReason|nextPreference|alumniReview|enrollmentKey|remindersSent|notices|\bwho\b" platform/domain/src/stream/user-study.types.ts platform/domain/src/stream/user-mentoring.types.ts` пуст.
2. **Шаги, время** (DQS): `k из n` — `computeProgress`, время — `studyTime`; нет данных — нет поля.
3. **Дни, недели, серия, ритм** (`SchoolDay` + `StudyCalendar` + DQS): по зоне школы, неделя с понедельника; ритм только от 4 недель (граница 3/4); паузы между потоками не входят в период.
4. **`getUserMentoring`** (DQS): потоки ментора со статусом, `students`, корзины исходов, `people`.
5. **`days`** (`StudentProgressDqs.daysInStudy`): день записи — 1, зона школы, конец — `endedAt` или `at`, заявка — нет поля; в UC — проводка с зоной.
6. **Проводка** (UC): запись выбирается по `userId` из входа; зона школы применена; потоки только указанного ментора.
7. **Состав:** `bun run graph && bun run docs:gen` — `docs:gen --check` проходит; в `docs/state/open-school/stream/` — страницы `getUserStudy.md`, `getUserMentoring.md`; `arch:check` зелёный без `visible: true` у новых UC.
8. **Второй копии правила нет:** `grep -rn "getUTCDay" platform/domain/src` — только `school-day.ts` (и `frontend/**` вне границ — Q-5); литерал порога `4` только в `RHYTHM_MIN_WEEKS`.
9. **Границы:** `git diff --stat -- platform/ui frontend runners data` пуст; `lastActivityAt()` и `StudentView` без изменений; `single-record-reads.test.ts` зелёный без правок.
10. **Замер записан** (Р-13) с выводом «достаточно / нужна оптимизация».
11. **Аудит** `dmg-security-auditor` — без открытых `error` (шаг 4).
12. **`bun run check` зелёный; `CI=true bun test`** против базовой линии из `summary.md` трека: рост числа тестов — только новым поведением (DQS, Ar, три новых файла UC/DQS), каждое удаление — строкой «что защищал → где покрыто» (таблица судьбы тестов).
13. Тесты затронутых файлов пересмотрены `dmg-reviewer` (TST-08).

## Отчёты

*(заполняют роли по ходу фазы)*
