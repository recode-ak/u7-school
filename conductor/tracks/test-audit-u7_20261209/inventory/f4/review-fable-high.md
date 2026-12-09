Статус: готово (ревью выполнено; замечания есть — 2 blocker, 4 major)

Ревьюил `git diff 9c56124..HEAD` (HEAD = a9bdd420e) в рабочей копии `/tmp/claude-1000/s/633160692644/scratchpad/wt/fable`. Пути ниже — от корня проекта `/home/nur/dev/kalki/u7-school` (в рабочей копии те же файлы на том же коммите). «summary:N» — строка `/home/nur/dev/kalki/u7-school/conductor/tracks/test-audit-u7_20261209/summary.md`.

## Замечания

| ID | файл:строка | суть | severity |
|---|---|---|---|
| §7.1, TST-08 | `/home/nur/dev/kalki/u7-school/platform/domain/src/questionnaire/questionnaire/questionnaire-engine.ts:157` (summary:477) | Удалена строка Ar «множественный: среди кодов есть неизвестный — QUESTIONNAIRE_INVALID_ANSWER» (`['fe','alien']`) как Б-8. Мутация `every→some` в своей проверке `v.check` после этого не роняет ни одного теста во всём репо (domain, kernel, backend, frontend, runners, scripts, authoring); до аудита роняла именно эту строку. Названный «где покрыто» тест движка («buildValidationSchema для multiple», `questionnaire-engine.test.ts:18`) смешанный набор (известный + неизвестный код) не проверяет. Это своя логика, не разбор платформы — Б-8 неприменим. | blocker |
| §7.1, TST-08 | `/home/nur/dev/kalki/u7-school/platform/kernel/src/local-zone.ts:7` (summary:325) | Из 15 строк «невалидный ввод» удалена `2026-09-01 14:00`. Мутация разделителя в `LOCAL_RE` (`T`→`[T ]`) — 0 падений во всём репо; до аудита роняла эту строку. Оставшиеся 4 строки (`2026-02-31`, `T25:00`, `T14:00Z`, ведущий пробел) разделитель даты и времени не защищают. Вес ниже первого (одна строка `it.each`), но по определению роли защита ушла без покрытия. | blocker |
| §7.1, §7.12 | `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/student/student.rules.test.ts:57` (summary:438) | Строки `streamOpen` для `active` и `archived` удалены со ссылкой «правило перечисляет их не само: `stream.ar.can.test.ts`». Файл удалён шагом stream/stream и `isInProgress` никогда не покрывал. `StreamAr.isInProgress` (`stream.ar.ts:378`) — самописный перечень статусов: мутация `return status === 'enrollment'` и мутация `status !== 'completed'` в домене дают 0 падений (до аудита — по 1). Ловит только backend: 20 тестов UC на первую, 1 тест `GetStreamUc acceptsEntry` на вторую. Нижний уровень снят с обоих концов пары, защита осталась только уровнем выше. | major |
| §7.2, TST-09 | `/home/nur/dev/kalki/u7-school/platform/domain/src/questionnaire/questionnaire/questionnaire.marks.test.ts:17`; `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/student/student.marks.test.ts:17` | Оставлены тесты меток `F.service` верхнего уровня (`warnedAt`, `continueInvitedAt`, `notices`), которые снимок показывает разделом «Служебные поля» (`docs/state/open-school/questionnaire/questionnaire.md`, `docs/state/open-school/stream/student.md`). Шаг stream/stream такой же тест (`enrollmentKeyChangedAt`) удалил как В-1 — решения шагов расходятся. Комментарий в `questionnaire.marks.test.ts` и строка «Хвосты» («снимок не показывает F.service») неточны: не показывает только вложенные. Мутацией с `docs:gen --check` не подтверждал — сверено чтением снимков. | major |
| §7.2 | summary:618 (`stream.marks.test.ts`: «служебное: topic.announcedAt») | Обратная сторона предыдущего: удалён единственный страж вложенной метки, хотя снимок даёт лишь «внутри: служебное» у `topic` без имени поля; шаг сам записал «Дыра снимка, риск низкий». Нужен ответ: принять дыру (тогда строкой в T-DEBT-27) или вернуть стража. | question |
| §7.4 (Б-8, Б-18) | `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/stream/stream.input.test.ts:65`, `:72` | Оставлены «null у %s — «очистить», схема принимает» (7 строк) и «%s: null — отказ» (3 строки): проверяют `v.nullish`/`v.optional` платформы; тип полей (`string \| null` против `string`) виден в снимке `docs/state/open-school/stream/editStream.md`. | major |
| §7.1 (Б-12) | `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/student/student.rules.ts:84`, `:107`, `:130`; `/home/nur/dev/kalki/u7-school/platform/domain/src/peer-review/review-campaign/review-campaign.rules.ts:35` (summary:447, 550 и соседние) | После удаления «записей нет — ok» мутант `some→every` выживает в домене в четырёх правилах (`notLeftThisStream`, `notFinishedThisStream`, `noPendingRequest`, `unique` кампании); до аудита убивался. По брифу удаление законно (Б-12), но класса «несколько записей, подходит одна» в тестах правил нет. Правила зачисления ловят UC backend; для кампании вне домена не проверял. Принять или записать в T-DEBT-27? | question |
| §7.1 | `/home/nur/dev/kalki/u7-school/platform/domain/src/wish/wish/wish.ar.ts:224` (summary:178) | `isCreatedAfter`: после слияния граница «одновременно» не защищена (`>`→`>=` выживает, до аудита убивался). Объявлено сомнением 6 шага wish — подтверждаю фактом; решение за вызывающим. | question |
| §7.1 | summary:310 | «Где покрыто» ссылается на `open-school.app.test.ts`, удалённый массовым проходом (summary:142). Суть причины (держат `tsc` и снимок) верна, ссылка — нет. | minor |
| — | `/home/nur/dev/kalki/u7-school/conductor/tracks/test-audit-u7_20261209/inventory/f4/decisions-stream-student.md:2`, `:102`, `:129`, `:187` | Отчёт шага устарел: «488 → 266» и «`student.errors.test.ts` удалён», а файл возвращён (в summary и по факту 267). Отчёт шага противоречит summary. | minor |
| — | `/home/nur/dev/kalki/u7-school/roadmap/debt/tests.md:48` (T-DEBT-27) | Пути, glob-ы и триггер записи верны, но в неё не вошли дыры, названные в отчётах шагов: событие `enrolled` в `StudentAr.enroll` в домене не проверяется; `StudentView.outcome` у заявки — только косвенно (summary:395); пороги `ReviewTextSchema` — только в backend; `getPrevious` на коде вне маршрута. Плюс две новые из строк blocker выше, если тесты не возвращать. | minor |
| — | `/home/nur/dev/kalki/u7-school/roadmap/debt/tests.md:48`; `/home/nur/dev/kalki/u7-school/roadmap/debt/README.md` §3 | Серия T-DEBT определена как «лишние тесты», а T-DEBT-27 — пробел покрытия. Расширить определение серии или перенести запись? T-DEBT-15 (убраны разобранные файлы `platform/`) — согласовано, замечаний нет. | question |
| §7.3 | `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/stream/stream.policy.test.ts`, `.../stream/student/student.policy.test.ts`, `.../questionnaire/questionnaire/questionnaire.policy.test.ts`, `.../course/module/module.policy.test.ts` | Отказ Policy проверяется без имени правила (`….allowed).toBe(false)`, 16 утверждений в `*.policy.test.ts`) против формы эталона Ф4 `toMatchObject({ allowed: false, rule })` (9 мест). Отказ по другому правилу такой тест не отличит. | minor |
| §7.15 | `/home/nur/dev/kalki/u7-school/platform/domain/src/stream/stream/stream.ar.ts` (удалён `hasLiveTopic()`); `/home/nur/dev/kalki/u7-school/platform/domain/src/user/user/user.ar.ts:104` | Б-13 применён непоследовательно: шаг stream/stream удалил мёртвый метод класса, шаги course/user и peer-review оставили мёртвые `UserAr.isMentor()` и геттеры `ReviewAr` в «Хвостах». Само удаление корректно: использований `hasLiveTopic`, `TOPIC_ANNOUNCE_LEAD_MS` (вне файла), `onePool`, `tailBranchPool` в репо нет. | minor |
| — | `/home/nur/dev/kalki/u7-school/platform/domain/src/course/module-prerequisite.dqs.test.ts` | «предыдущий пройден — запись модуля не нужна, допущен» падает на тех же мутациях, что «предыдущий модуль пройден — допущен»; describe «выбор курса (Т18)» похож на повтор порядка `ModuleCoursesDqs.firstIncluding` (Б-1). Глубоко не разбирал — возможный двойник. | question |
| — | `/home/nur/dev/kalki/u7-school/backend/stream/src/stream/job/announce-topic-removals.job.test.ts:13` | Комментарий ссылается на удалённый `stream.ar.topic.test.ts`. | вне границ |

Кандидат в машинную проверку: §7.1 (ссылка «где покрыто» на несуществующий файл или `it`) — уровень `test`/скрипт: сверка путей и имён из summary.md с деревом (2 битые ссылки из 165 путей найдены именно так).

## Выборка

Проверено 121 из 564 строк Ф4 (21 %), пропорционально по разделам; мутацией (прицельно или по матрице «мутант → упавшие тесты») — 115, чтением — 6. Вердикт «верно» = названный тест существует и падает на мутации защищаемого поведения.

**wish — 9 из 44, все мутацией**
- summary:162 `wish.ar.test.ts`: «из %s — WISH_NOT_CANCELLABLE» (cancelled, abandoned, fulfilled) → верно
- 171 «%s — только %p», строка `canInvite` → верно
- 175 «реализуемое (%s) — реализовано…», 176 «цели нет среди целей зачисления» → верно
- 178 «позже — да, раньше и одновременно — нет» → частично (инверсию ловят 2 теста, границу `>=` — никто)
- 191–194 `wish.rules.test.ts`: «есть активное %s…», «чужое активное…», «на другой курс…», «на модуль не мешает желанию на курс» → верно

**course, user, dossier, kernel — 20 из 108; мутацией 19, чтением 1 (282)**
- 213, 214 `course.ar.test.ts` (`includesModule`, «%s — записи нет») → верно
- 236 `lesson.ar.test.ts`; 240, 249 `module.ar.test.ts`; 260, 261 `step.ar.test.ts` → верно
- 267 `lesson-steps.dqs.test.ts`; 272 `module-courses.dqs.test.ts`; 280, 282 `module-prerequisite.dqs.test.ts`; 283, 284 `module-snapshot.dqs.test.ts` → верно
- 295, 296 `user.ar.test.ts`; 300 `user.community.ar.test.ts` → верно
- 327 (знак смещения), 329 (`Math.min→max`), 330 (ветка UTC) `local-zone.test.ts` → верно
- 325 `local-zone.test.ts`: «невалидный ввод …» 11 из 15 строк → **неверно** (строка с пробелом вместо `T` не покрыта)

**stream/student — 24 из 115, все мутацией**
- 346, 355, 365, 370, 374, 386, 388, 389, 390, 392, 399, 401, 403, 407, 408, 418, 424 (`student.ar*.test.ts`: startSession/completeStep, reinstate, complete, вопросы, keepInGroup, removeFromGroup, choosePreference, creditStep, помеченные записи, endSession, continueSession, inactiveDays, sessionStats) → верно
- 438 `student.rules.test.ts`: `streamOpen` (строки active, archived) → **неверно**
- 447 `noPendingRequest`: «записей нет — ok» → частично (Б-12, `some→every` выживает)
- 448, 449, 451 `notStudyingThisStream`; 452 `streamHasSteps`; 453 `duration-sample.test.ts` → верно

**questionnaire — 17 из 67, все мутацией**
- 472, 475, 476, 478 `…ar.answer.test.ts` → верно
- 477 там же: INVALID_ANSWER `it.each` (9 строк) → **неверно** в части «среди кодов есть неизвестный»; остальные 8 строк — верно
- 479, 481, 482, 483 `…ar.back.test.ts`; 486, 493, 496 (keep/skip); 504, 505, 509 (бездействие); 516, 521 (вид) → верно

**peer-review — 6 из 24; мутацией 4, чтением 2**
- 545 `it.each` «исход %s → вид %s» → верно (чтением: `fateKind()` через `student-fate.dqs.test`)
- 548 «окно открыто — expiresAt = at…», 551 «есть «завершил» — «ушёл» разрешён…», 559 «автор не автор окна — адресатов нет» → верно
- 550 `review-campaign.rules.test.ts`: «кампаний на пару нет — ok» → частично (Б-12, `some→every` выживает)
- 554 `campaign-facts.dqs.test.ts`: «ментор: единственный адресат — субъект» → верно (чтением)

**stream/stream и малые агрегаты — 21 из 99, все мутацией**
- 572–575 `stream.ar.test.ts`: отказы переходов → верно в части стражей методов (литералы `from`/`rejects` Def мутациями не трогал)
- 576, 577 `firstStepId`; 578 `canSyncContent`; 581, 587, 588, 594, 595, 597, 599 (`edit` и замки); 592 `acceptsEnrollmentKey` → верно
- 602 `stream.ar.can.test.ts`: `isRunning`; 603 `isDescriptionEditable`/`isStartEditable`/`isEnrollmentKeyEditable` → верно
- 612, 613 `stream.ar.topic.test.ts` (`isTopicAnnounceDue`, `announceTopicRemoval`) → верно
- 670 `isAdmittedByOrganizer` × 5, 671 `isOutsider` × 3 → верно (условие по `status` — эквивалентный мутант, как заявлено)

**корень stream, DQS/DCS — 24 из 107, все мутацией**
- 697, 698 `alumni-review.dqs.test.ts`; 701, 703 `group-admission.dcs.test.ts`; 708–711 `group-bases.dqs.test.ts`; 718 `group-outsiders.dqs.test.ts` → верно
- 721 `own-student.dqs.test.ts`; 723, 724 `passed-modules.dqs.test.ts`; 727, 732 `school-day.test.ts` → верно
- 753, 761, 764 `stream-content-sync.dcs.test.ts`; 767 `stream-group-recipients.dqs.test.ts`; 777, 778 `stream-members.dqs.test.ts`; 782, 783, 785 `stream-progress.dqs.test.ts`; 794 `student-progress.dqs.test.ts` → верно

Сверх выборки — дифференциальная проверка всего прод-кода `platform/domain` и `platform/kernel` (кроме uc/er/job, types, fixtures, errors/events): 1313 мутантов на HEAD против дерева 9c56124. На HEAD выжило 111; из них до аудита убивались 7 — это строки таблицы (движок анкеты, 4 правила `some→every`, `isCreatedAfter`) и `questionnaire.ar.ts:388` (`&&→||`, практически эквивалент из-за типа входа, замечанием не считаю). Остальные 104 не убивались и до аудита — старые дыры, часть уже в T-DEBT-27.

## Полнота

- Счёт сходится: `CI=true bun test platform/domain platform/kernel` на HEAD — 1156 pass, 0 fail, 96 файлов (на 9c56124 — 2085). По шагам совпали все семь заголовков summary: wish 154→82, course/user/dossier/kernel 345→177, stream/student 488→267, questionnaire 241→139, peer-review 86→54, stream/stream и малые 401→201, корень stream 370→236.
- Удалённых или слитых `it` без строки в summary — 0. Два раздела (course/user/dossier/kernel и корень stream) сверены поимённо; остальные — по группам describe плюс нечёткая сверка имён (30 кандидатов, все объяснены строкой или переименованием).
- Ссылки «где покрыто»: 552 имени `it` — все существуют на HEAD; из 165 путей не существуют 2 (summary:310, 438 — в таблице). Якоря (193 имени, включая якоря Ф3) — на месте.

## Не просмотрено

- Оставшиеся тесты целиком не читал (около 12 тыс. строк): проверены мутационно и выборочным чтением (course, peer-review, `stream.ar`, `student.rules`/`policy`, marks, input). Двойники среди оставленных, не различимые мутацией операторов, мог пропустить.
- Мутации литералов Def (`from`/`rejects`, тексты ошибок), порогов схем и многострочных `emit` в дифференциальный набор не входили.
- Мутация меток `F.service` с `docs:gen --check` не выполнялась.
- `mutation` для `isRunning` прицельно не прошла (шаблон не совпал), проверено по матрице.

Отклонения: для дифференциала и матрицы использовал копии дерева (`git archive` 9c56124 и HEAD) в `/tmp/claude-1000/s/633160692644/scratchpad/fable-work/`, а не только рабочую копию — иначе фоновые прогоны мешали бы чтению; в рабочей копии мутации шли только с возвратом файла.

Проверки:
- `CI=true bun test platform/domain platform/kernel` — HEAD 1156 pass / 0 fail; 9c56124 — 2085 pass.
- Около 60 прицельных мутаций в рабочей копии; 1313 дифференциальных; матрица 1133 мутантов.
- Под мутациями движка анкеты и `local-zone` — прогон backend, frontend, runners, scripts, authoring: 0 падений по причине мутации. На базовой линии в рабочей копии падают 5 тестов `DataDirAudit` (в копии нет `data/fixtures`) — окружение, не diff.
- `bun run check`, biome, tsc — не запущено: полный `check` в рабочей копии зелёным быть не может из-за `DataDirAudit`.
- `git -C /tmp/claude-1000/s/633160692644/scratchpad/wt/fable status --short` — пуст; основное дерево не трогал.

Эскалации: нет.

Сомнение:
- Б-12 брифа (`slices/audit-domain.md`) → удаление «записей нет — ok» оставляет квантор (`some`/`every`) правила без защиты в домене → альтернатива: одна строка «несколько записей, подходит одна» на правило вместо удалённой → выгода: квантор держит владелец, а не UC backend; цена: 4 теста.
- summary:325 (`local-zone`) → severity blocker поставлен по определению роли, но мутант узкий (один символ regex) → альтернатива: считать major и закрыть возвратом одной строки `it.each` → на решение вызывающего.
- Расхождение шагов по меткам `F.service` → нет единого правила «что из меток держит снимок» → альтернатива: зафиксировать в test-strategy «верхний уровень — снимок, вложенные — тест» → выгода: одинаковые решения в следующих модулях; цена: одна строка документа и правка трёх файлов.

Навигация: нет.

Данные мутационных прогонов (если понадобятся): `/tmp/claude-1000/s/633160692644/scratchpad/fable-work/matrix.jsonl`, `/tmp/claude-1000/s/633160692644/scratchpad/fable-work/dm-all.jsonl`, `/tmp/claude-1000/s/633160692644/scratchpad/fable-work/dm2.jsonl`.