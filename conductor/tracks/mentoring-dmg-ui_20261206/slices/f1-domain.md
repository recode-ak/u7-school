# Бриф среза: mentoring-dmg-ui / Ф1 «База и домен» (Д-1…Д-4)

Черновик `dmg-tech-lead` (Sonnet `high`), 2026-12-06; приёмка — Opus (оркестратор), принят без правок. Согласование Д-1…Д-4 с Нурболатом — раздел «Решения Нурболата».

## Границы

- **Пишем:**
  - `platform/domain/src/stream/` — новый DQS, типы и UC, правка `student-progress.dqs.ts`, `student.policy.ts`, `contract.ts`, `stream.module.ts`;
  - `backend/stream/src/` — реализации двух UC и регистрация в `stream.module.ts`;
  - тесты этих файлов;
  - `platform/domain/docs/stream.md` (§4, §5, §8, см. «Документы»).
- **Не трогаем:**
  - `StudentState`, `student.events.ts` (`StudentAr` — только Д-5), `StreamMembersDqs`, `GetStreamMembersUcDef`, `GetStudentProgressUcDef` (формы входа и выхода);
  - `runners/u7-bot` (`student-rows.ts` и старый монитор живут до Ф5);
  - `platform/ui` и `frontend/*` (список и «🏁» — Ф3, экран прогресса — Ф2);
  - `data/` и `dependsOn` (у `stream` остаются `user`, `course`).
- **Состояние не меняется:** миграции нет, события и их payload прежние.

## Решения брифа

- **Р1. Д-1 — новый query UC, а не расширение `GetStreamMembersUcDef`.** Состав потока читают peer-review (`create-student-campaign.er.ts`, `scope-reviews.screen.ts`), карточка потока и ER с `callers: system`; утяжелять их выход не нужно (DOM-09).
  - Def: `GetStreamProgressUcDef` (`getStreamProgress`, «Прогресс студентов потока»). Файл `platform/domain/src/stream/stream/uc/get-stream-progress.uc.ts`, реализация `backend/stream/src/stream/uc/get-stream-progress.uc.ts`. Агрегат `StreamArDef`, как у `getStreamMembers`.
  - `type: 'query'`, `callers: ['user','guest']`, `visible: true`, `policy: allowAll`: список публичен (Р-4, Р-6). `calls` нет.
  - Вход — `{ streamId }`. Ошибка — `StreamErrors.NOT_FOUND`, как у `getStreamLessonSteps`.
- **Р2. DQS — новый `StreamProgressDqs`** (`stream-progress.dqs.ts` + `stream-progress.types.ts`, пара как `abandonment-recipients.{dqs,types}.ts`).
  - Конструктор `(stream, students)`, метод `rows(at)`.
  - Отставание не пересчитываем: внутри `new StreamMembersDqs(stream, students).roster(at)` (DOM-09).
  - Прогресс и темп — `StudentProgressDqs(stream.view().contentSnapshot, student)`: `computeProgress()`, `computeAvgTime()`; `computeStudentCard` не зовём.
- **Р3. Форма ответа UC.** Чтения — `streams.findById` + `students.findByStream`. Имена — `getUsersByIds` модуля `user` на экране (Ф3).
  - `summary`: `total`, `studying` (`in_progress`, включая «ждут итога»), `left`, `passed`, `notMastered`, `unfinished`, `awaitingOutcome`. Инвариант: `total = studying + left + passed + notMastered + unfinished`.
  - `students[]`: `studentId`, `userId`, `standing`, `progress` (`ProgressVo`), `lag` (`LagInfoVo`: `lagLevel`, `hoursSinceLastActivity`), `medianTimeMinutes?`, `dominantCategory?` (`TimeCategoryVo`).
  - VO — `StreamProgressRowVo`, `StreamProgressSummaryVo`, `StandingVo` — в `stream-progress.types.ts`, поля с `description` (MAN-02).
- **Р4. `standing` — доменная классификация, а не эмодзи:** `critical`, `awaiting_outcome`, `lagging`, `on_track`, `passed`, `not_mastered`, `unfinished`, `left`. Экран отображает в маркер (🛑 ⏳ ⚠️ 🏃 ✅ 🟡 ❌ 🚫), не ветвится по `view()` (DOM-18). Порядок Р-6 держит домен: `critical` → `awaiting_outcome` → `lagging` → `on_track` → завершённые (один ранг), внутри — по убыванию `progress.percent`, ничья — порядок входа. Пагинация и фильтр выбывших — экран.
- **Р5. ⏳ побеждает отставание.** У прошедшего программу `lagLevel` бессмыслен (`roster` считает отставание всем `in_progress`, `stream-members.dqs.ts:90-93`); иначе ⏳ через 7 суток стал бы 🛑. Сырой `lag` в строке остаётся.
- **Р6. Д-2 — `StudentProgressDqs.awaitsOutcome()`.** Правило: `student.isInProgress()` и `total > 0` и `completed === total` по снимку потока; не хранится. Не Ar-метод (снимок знает поток, DOM-04), не `*.rules.ts` (те — отказы команд, DOM-16). Состояние, а не событие:
  - ⏳ видно и при зачёте последнего шага синхронизацией (`programFinished` тогда нет, `docs/stream.md` §4);
  - ⏳ снимается, если синхронизация добавила шаги, и возвращается после их прохождения;
  - ⏳ снимается с постановкой итога.
  - `GetStudentProgressUcDef` в Ф1 не меняем; поле добавит бриф Ф2, если понадобится карточке.
- **Р7. Д-3 — домен не меняется.** `programFinished` несёт `studentId`, `userId`, `streamId` (`student.events.ts:34-45`, `student.ar.ts:669`). Ссылка уведомления на студента — UI Ф3.
- **Р8. Д-4 — «История шагов»: новый UC `GetStudentHistoryUcDef`** (`getStudentHistory`, «История шагов студента»). Даты есть в `StudentView.steps`, но время на шаг (`studyTimeOf`, `student.ar.ts:398`) наружу не отдаётся, а `completedAt − issuedAt` включает ночи и ожидание (`docs/stream.md` §8, DOM-18).
  - Агрегат `StudentArDef`, `query`, `callers: ['user']`, `visible: true`.
  - Вход `{ streamId, studentId }`, запись не этого потока — `StudentErrors.NOT_FOUND`.
  - Права — `StudentPolicy.rules.canReadHistory = mentorOrAdmin(...)`: ментор потока или админ (организатор не входит, Р-4).
  - Выход — массив по шагам по возрастанию `issuedAt`: `stepId`, `issuedAt`, `completedAt?`, `studyMs?`, `credited` (зачтён синхронизацией), `position?` (`StepPositionVo`).
  - Метод — `StudentProgressDqs.buildStepHistory()`. Названия шагов — `GetStreamLessonSteps` на экране (Ф4).
  - Запасной вариант (B, только даты) — если Нурболат урежет Р-8.
- **Р9. Тест «одно чтение» (критерий 4 spec).** `backend/stream/src/stream/uc/get-stream-progress.uc.test.ts`, приём `serveByStream` (`stream-uc.fixture.ts`): счётчики на фейках. На 2, 5, 8 студентах: `students.findByStream` = 1, `students.findById` = 0, `students.findByUser` = 0, `streams.findById` = 1.
- **Р11. Д-5 — сторож бездействия не трогает «ждущих итога»** (Р-14 spec, Нурболат: «исправить в треке»). Сейчас `InactivitySweepJob` (`backend/stream/src/student/job/inactivity-sweep.job.ts`) берёт `students.findStudying()` и по `StudentAr.dueNotices` (`student.ar.ts:~1015-1030`) шлёт студенту «давно не занимаешься» (5 дн.) и ментору «кандидат на снятие» (7 дн.) всем `in_progress`. Станет: студенту, у которого `awaitsOutcome()` (Р6), обе отметки не выдаются. Ar снимка потока не знает (DOM-04) — Job читает потоки студентов (пакетно: по уникальным `streamId`, а не на каждого) и передаёт признак или снимок в Ar-метод; форму выбирает автор (Opus), правило «ждёт итога» — одно (`awaitsOutcome`), не копия. Данные и события прежние; отметки `inactivity_warn_*`, уже выданные, не трогаем.
- **Р12. Д-6 — перенесён в Ф3** (оркестратор, после red): `StudentRemovedNotificationDef` (`platform/ui/src/streams/manage-stream/student-removed.notification.ts`) текст по причине не различает («снят за бездействие»), поэтому правило адресатов без правки текста отправило бы студенту неверное сообщение; плюс e2e `streams-inactivity.e2e.test.ts:232` закрепляет «by_mentor — молча». Правило, текст и e2e — один срез Ф3 (UI `streams`). Исходная постановка — ниже.
  - ~~Д-6~~ — снятие ментором сообщается студенту (Р-15 spec). `AbandonmentRecipientsDqs.recipients` (`abandonment-recipients.dqs.ts:27-30`): при `who: 'mentor'` и `cause: 'by_mentor'` — `[{ userId }]`, как при `inactivity`. Описание `ListAbandonmentRecipientsUcDef` (`description`) правится под новое правило. Текст уведомления по причине — Ф3 (`student-removed.notification.ts`, модуль UI `streams`); если уведомление сейчас текст по причине не различает — бриф Ф3.
- **Р10. Callers:** `getStreamProgress` — `user`, `guest`; `getStudentHistory` — `user`.

## Шаги

1. **`dmg-test-designer` (Sonnet `high`), red:**
   - `stream-progress.dqs.test.ts` — состав строк, `standing` на каждое из 8 значений, ранжирование и ничья, `summary` и инвариант, ⏳ побеждает 🛑 и ⚠️, пустой поток, прогресс против снимка, темп;
   - `student-progress.dqs.test.ts` — новые `describe`: `awaitsOutcome` (учится + всё пройдено = да; шаг не пройден; пустой снимок; итог поставлен; снят/ушёл; шаг зачтён синхронизацией = да; в снимок добавили шаг = нет) и `buildStepHistory` (порядок, `credited`, `studyMs` вне занятий = пусто);
   - `get-stream-progress.uc.test.ts` — права (гость и студент могут), `NOT_FOUND`, счётчики чтений (Р9);
   - `get-student-history.uc.test.ts` — чужой поток и неверный `studentId` = `NOT_FOUND`, формат выхода, отказ по праву;
   - `student.policy.test.ts` — `canReadHistory` (TST-02: ментор потока, админ — allowed; организатор, чужой ментор, сам студент, гость — denied);
   - Д-5: `student.ar.test.ts` (или тест метода отметок) и `inactivity-sweep.job.test.ts` — ждущему итога (программа пройдена, итога нет) ни студенту, ни ментору отметки нет на 5 и 7 днях; учащемуся с непройденным шагом — как раньше; потоки читаются не на каждого студента;
   - ~~Д-6~~ — в Ф3 (Р12);
   - `stream.module.student.test.ts` — `getStreamProgress` в `STREAM_UC` (`:49`), `getStudentHistory` в `STUDENT_UC` (`:23`).
   - Красные падают по существу (нет метода/UC), а не по импортам: заглушки Def создаёт автор.
2. **`dmg-domain-author` (Opus):** заготовки — `bun run gen` (dry-run → `--write`); Def и VO, `StreamProgressDqs`, `awaitsOutcome`, `buildStepHistory`, `canReadHistory`; экспорт `contract.ts`, регистрация в `stream.module.ts` домена и `backend/stream/src/stream.module.ts`; `platform/domain/docs/stream.md`.
3. **`dmg-data-keeper`:** состояние `data/streams/` не меняется (схемы, фикстуры, живые данные не читать); вердикт «миграции нет».
4. **`dmg-reviewer` (Opus):** сверка с эталоном `wish`, DOM-18 на границе DQS и экрана.

## Было → станет

| Слой | Было | Станет |
|---|---|---|
| Пакетное чтение | монитор — `GetStreamMembers` + `GetStudentProgress` на каждого (≈2N+1 чтений, `student-rows.ts:100-130`, C-DEBT-53) | `GetStreamProgressUcDef`: `streams.findById` + `students.findByStream` один раз |
| DQS потока | `StreamMembersDqs` (`facts`, `roster`) | + `StreamProgressDqs`; `StreamMembersDqs` не меняется |
| «Ждёт итога» | нет | `StudentProgressDqs.awaitsOutcome()`; `standing: awaiting_outcome` |
| Порядок и сводка списка | в `monitor.ts` | в домене (`standing`, ранг, `summary`) |
| История шагов | заглушка `history:*` | `GetStudentHistoryUcDef` + `canReadHistory` + `buildStepHistory()` |
| `programFinished` | `studentId`, `userId`, `streamId` | без изменений |
| Состояние (`data/`) | — | без изменений |

## Сохраняемое поведение

- `GetStreamMembersUcDef`, `GetStudentProgressUcDef`: формы и результаты прежние, тесты без правок.
- Отставание — одно правило `StreamMembersDqs.roster` (7 и 4 суток, медиана ×1.3).
- `programFinished` — один раз и только за собственное прохождение последнего шага.

### Судьба тестов (TST-08)

| Тест | Решение | Что защищал → где покрыто |
|---|---|---|
| `stream-members.dqs.test.ts` | без правок | `facts`/`roster` не меняются |
| `student-progress.dqs.test.ts` | + `describe` | прежние методы те же |
| `student.ar.test.ts` | + Д-5 | отметки бездействия ждущему итога не выдаются; прежние случаи — без правок |
| `inactivity-sweep.job.test.ts` | + Д-5 | прежние случаи без правок |
| `abandonment-recipients.dqs.test.ts` | в Ф3 | Д-6 перенесён |
| `student.policy.test.ts` | + `canReadHistory` | прежние правила не меняются |
| `get-student-progress.uc.test.ts` | без правок | выход прежний |
| `stream-students.uc.test.ts` | без правок | новый UC — свой тест, дубль `roster` не пишем |
| `stream.module.student.test.ts` | правка списка UC | тест состава модуля (TST-09) |
| `controllers/mentor/**`, `student-dmg.test-kit.ts` | не трогаем (Ф5) | старый монитор до Ф5 |

Удалений тестов в Ф1 нет.

## Внешние зависимости

- Чужие Def — только `getUsersByIds` (`user`) на экране Ф3; `calls` у `getStreamProgress` нет.
- Потребители: `getStreamProgress` — Ф3, `getStudentHistory` — Ф4. Новых связей модулей нет (D-41 не применимо).

## Правила (ID)

DOM-02, DOM-04, DOM-07, DOM-09, DOM-14 (`at` — аргумент, UC даёт `this.now()`), DOM-16, DOM-17, DOM-18, DOM-19; MAN-01, MAN-02, MAN-05, MAN-10, MAN-11, MAN-13, MAN-14, MAN-16; ARC-04, ARC-06; TST-01…TST-03, TST-06, TST-08, TST-09; CODE-04; UI-11.

## Документы

- `platform/domain/docs/stream.md`: §4 — «ждёт итога» (состояние, учитывает зачёт синхронизацией); §8 — история шагов и список студентов (одно чтение, словарь `standing`); §5 — «ждёт итога» рядом с «программа пройдена».
- C-DEBT-53 закрывается в Ф3 (экран на пакетном чтении), D-DEBT-5 — в Ф4.

## Критерии приёмки

- `bun run check`, `arch:check`, `dmg:check` зелёные; граф без нарушений, прирост объяснён (два UC, VO).
- Р9 зелёный при N = 2, 5, 8.
- `standing` — 8 значений и ранжирование; ⏳ побеждает 🛑 и ⚠️; инвариант `summary`.
- `awaitsOutcome` — 7 случаев; `git diff` по `GetStudentProgressUcDef`, `GetStreamMembersUcDef`, состоянию и событиям пуст; `StudentAr` — только Д-5.
- Д-5: ждущему итога отметок бездействия нет (Ar и Job); Д-6 — в Ф3.
- `canReadHistory`: allowed — ментор потока, админ; denied — организатор, чужой ментор, сам студент, гость.
- Тесты базовой линии зелёные (удалений нет).
- `dmg-data-keeper`: «миграции нет».

## Открытые вопросы

Нет (ОВ-1 решён, см. ниже).

- ~~**ОВ-1.**~~ Прошедшие программу получают «давно не занимаетесь» и попадают в «кандидаты на снятие» (Job бездействия, `student.ar.ts:1021-1030`, `inactivity-sweep.job.ts`). Рекомендация — не менять в треке, долг. Ответ — «Решения Нурболата».

## Доработка после реализации (решения Нурболата, 2026-12-06)

- **Д-4 → публично (Р-20 spec):** `GetStudentHistoryUcDef` — `callers: ['user','guest']`, `policy: allowAll`; правило `canReadHistory` удаляется (и его тесты в `student.policy.test.ts`, тесты прав в `get-student-history.uc.test.ts` → «гость и любой пользователь читают»). Ошибки `NOT_FOUND` — как есть.
- **Д-7 — событие смены итога (Р-21 spec):** `StudentAr.complete` при смене итога (не первая постановка, исход другой) публикует новое событие (имя — автор, например `outcomeChanged`; payload — `ref()` + `moduleId`, `outcome`, прежний исход). Повтор того же исхода — без события (как сейчас). Уведомление — Ф3. Тесты Ar на событие; `docs/stream.md` §4/§5.
- **`visible: false`** у обоих UC (UI-11 до появления экранов) — принято; `true` ставят Ф3 (`getStreamProgress`) и Ф2/Ф4 (`getStudentHistory` — экран истории в Ф4).

## Решения Нурболата

2026-12-06, в терминале, до реализации:

- Д-1…Д-4 — **приняты как в брифе** (Р-13 spec).
- ОВ-1 — **исправить в треке** → Д-5 (Р11 брифа, Р-14 spec).
- Снятие ментором — **сообщать студенту** → Д-6 (Р12 брифа, Р-15 spec), текст — Ф3.
- Первая постановка итога — с подтверждением (Р-16 spec, Ф4).
- Строки статуса и паузы видит и студент, тексты согласованы (Р-17 spec, Ф2).

## Red — отчёт `dmg-test-designer` (Sonnet `high`, ≈161k, 6 мин)

Файлы: `stream-progress.dqs.test.ts` (новый), `student-progress.dqs.test.ts` (`awaitsOutcome` — 11 прогонов, `buildStepHistory` — 8), `student/student.policy.test.ts` (`canReadHistory` в общей `describe.each` + организатор), `stream.module.student.test.ts` (состав UC, Def: `type`, `callers`, `visible`; `StreamProgressDqs` — в списке неэкспортируемого), `backend/stream/src/stream/uc/get-stream-progress.uc.test.ts` (новый: права, `STREAM_NOT_FOUND`, порядок, сводка, Р9 на 2/5/8), `backend/stream/src/student/uc/get-student-history.uc.test.ts` (новый: права, `STUDENT_NOT_FOUND`, форма, зачёт), `backend/stream/src/student/job/inactivity-sweep.job.test.ts` (Д-5: 7 новых). Удалений нет. Д-6 (`abandonment-recipients.dqs.test.ts`) — возвращён оркестратором, в Ф3.

Допущения автору (можно менять с правкой тестов):
1. `StreamProgressDqs.summary(at)` рядом с `rows(at)`; строка — `{ studentId, userId, standing, progress, lag: { lagLevel, hoursSinceLastActivity }, medianTimeMinutes?, dominantCategory? }`, необязательные — `undefined`.
2. Д-5 на уровне Ar теста нет — форму выбирает автор, Ar-тест добавляет он; Д-5 держат тесты Job.
3. Поток студента не найден в Job — студент «не ждёт итога», отметка как раньше (два старых теста Job без потоков).
4. Job читает потоки через `streams.findById` по уникальным `streamId` или `streams.findByIds`; фейковый `findAll` бросает «не отвечен».

## Отчёт автора (`dmg-domain-author` Opus, ≈179k + доработка ≈28k)

- Def: `GetStreamProgressUcDef` (`user`/`guest`, `allowAll`, `STREAM_NOT_FOUND`), `GetStudentHistoryUcDef` (публично после доработки; `STUDENT_NOT_FOUND`, `STREAM_NOT_FOUND`); оба `visible: false` до экранов (UI-11, прецедент — `peer-review-dmg-ui` Р-10).
- `StreamProgressDqs.rows/summary(at)`, `StudentProgressDqs.awaitsOutcome()/buildStepHistory()`; VO — `stream-progress.types.ts`, `StepHistoryEntryVo`, `InactivityFacts`.
- Д-5: `needsInactivityNotice(at, facts)` / `noticeInactivity(at, facts)` (необязательный `facts = { awaitsOutcome: false }`); Job читает потоки `findByIds` по уникальным `streamId`, признак — `awaitsOutcome()`; поток не найден — «не ждёт».
- Д-7: событие `outcomeChanged` (`studentId`, `userId`, `streamId`, `moduleId`, `outcome`, `previousOutcome`), в `emits` `CompleteStudentUcDef`; тесты «смена — без события» переписаны (TST-08: отменено Р-21).
- Отклонения: правки двух red-тестов (ошибка аргумента в «порядок выдачи», `tsc` в «lag = roster»); сгенерированные тесты Def удалены (у прочих UC их нет, состав держит `stream.module.student.test.ts`).
- Граф: 515 узлов / 861 ребро (было 512 / 855).
- Сомнения: `gen uc` отказывает при существующем red-тесте (нужен «пропуск» как у `--adopt`) — в `discussion.md` `dmg-core`; правило «`visible` — в фазе экрана» — в шаблон брифа.

## `dmg-data-keeper` (Sonnet, ≈40k)

Миграции нет: `StudentState` и схемы не меняются; `outcomeChanged` не хранится (шина в памяти, `InProcOutbox`); старые маркеры и `completionDetails` читаются прежним кодом; резервная копия срезу не нужна (перед выкаткой — по правилам релиза).

## Ревью (`dmg-reviewer` Opus `high`, ≈126k)

error — 0. warning — 6, возвращены автору тем же шагом: DOM-09/DOM-04 (`standingOf` разбирал `status` сам — вывести из вопросов Ar), обязательный `facts` у Ar (Д-5), три дубля тестов (Job, `getStreamProgress`, `getStudentHistory`), тест `STREAM_NOT_FOUND` истории. info, взятые туда же: TST-09 (шесть вызывающих при `allowAll`), двойной расчёт `summary`/`rows`, CODE-04 (ссылки на бриф в коде), `docs/stream.md` §5. Оставлено: `complete-student.uc.test.ts:309-345` повторяет последовательность событий Ar — приём до среза.

Хвосты (в `summary-tails.md` трека):
- `dmg-core` `discussion.md`: `gen uc` отказывает при существующем red-тесте — пропуск с «Пропущен», как `--adopt` для `index.ts` (автор);
- `dmg-core` `discussion.md`: чтение чужого агрегата Job'ом (`StreamAr` в `InactivitySweepJob`) не видно в графе — `scans` только про UoW (ревьюер, рекомендация — пока ничего);
- шаблон брифа / `agents.md`: «`visible: true` — в фазе экрана-потребителя» (UI-11).
