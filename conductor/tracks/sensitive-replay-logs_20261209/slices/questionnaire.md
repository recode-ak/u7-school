# Бриф среза: u7-school/questionnaire (Ф5 трека `sensitive-replay-logs_20261209`)

Черновик — `dmg-tech-lead` (Sonnet, high); решения оркестратора — раздел «Решения оркестратора». Рабочая копия — `/home/nur/dev/kalki/u7-school-sensitive` (ветка `sensitive-replay-logs`, после Ф4 `31387cf`). Все `файл:строка` — из неё; пути домена — от `platform/domain/src/questionnaire/questionnaire/`, если не указано иное. Платформа — `dmg-core` 0.18.0 (`FieldDiff` маскирует массив `variant` поэлементно, `field-diff.ts` `elementwise`).

## Решения оркестратора

1. Решения брифа 1–12 приняты как есть.
2. Открытый вопрос 1 (вход UC `answer`) — herald `q_c8q6oo6gon`: **A по таймауту** — скрыт ответ в `changes`, вход `answer` открыт; spec (ФР-7, критерий 8) поправлен. Ограничение — в `D-OS-16` и документ модуля. Тест: вход помеченного ответа открыт (закрепить как факт).

## Границы

Меняются:
- Домен: `questionnaire.state.ts`, `question.ts`, `likert/likert-question.ts`, `questionnaire.ar.ts`; тесты модуля (раздел «Тесты»).
- `wish/wish/pools/course-pool.test.ts` — один тест (ни один вопрос не помечен). Это не граница модуля, но тест относится к данным пула анкеты, `course.json` не правится.
- `runners/assembly/tests/u7-app.oplog.test.ts` — блок ответов.
- Документы (раздел «Документы»), `docs/state` — только через `bun run docs:gen`.

Не трогать: `data/` (в том числе `data/fixtures/questionnaires/questionnaires.json` — это `[]`), `course.json`, вход UC `answer` (`uc/answer.uc.ts:22-34`), `questionnaire.types.ts` (типы `QuestionnaireAnswer`, `RespondentView` не меняются), экран `questionnaire.screen.ts`, `questionnaire-data.ts`, backend анкеты, frontend, `node_modules`.

## Решения брифа

1. **`AnswerVo` — `v.variant('sensitive', [закрытая, открытая])`** (`questionnaire.state.ts:18-26`). Проба на valibot 1.5.0 с `dmg-core` 0.18.0:
   - Ветка `true`: `sensitive: v.pipe(v.literal(true), v.description(…))`. Метки `F.sensitive` — на `answerCode` и `answerText` (внутренняя форма `v.optional(F.sensitive(F.string(…)))`, как `nick` в Ф4). `questionCode`, `answeredAt` и сам флаг — открыты.
   - Ветка без флага: `sensitive: v.optional(v.pipe(v.literal(false), v.description(…)))`; поля те же, без меток.
   - Порядок веток значения не имеет (проверено в обоих порядках).
2. **Лежащие ответы без ключа `sensitive` читаются в открытую ветку без миграции.**
   - Проба: запись без ключа разбирается и ключ в выходе не появляется. `sensitive: false` и `true` разбираются, `'1'` и `null` отвергаются.
   - `SensitiveMask` выбирает ветку тем же прогоном дискриминанта (`schema-mark.ts` `variantOption`), поэтому запись без ключа маской трактуется как открытая.
   - Закрепить в `questionnaire.state.test.ts`: `legacyStandard.answers` уже без флага (`questionnaire.state.test.ts:31-37`).
3. **Форма данных открытого ответа не меняется.** Агрегат ключ `sensitive` у открытого ответа не пишет: ни `false`, ни `undefined`. Ключ пишется только как `sensitive: true`. Так все существующие `toEqual` по ответам и файл анкет остаются как есть; `json-repo` (`questionnaire.json-repo.ts:19`, `Rows`) разбирает ответы той же схемой.
4. **Флаг вопроса** — `sensitive: v.optional(v.pipe(v.boolean(), v.description(…)))` в трёх схемах: `ChoiceQuestionSchema` (`question.ts:44-69`), `TextQuestionSchema` (`question.ts:76-97`), `LikertQuestionSchema` (`likert/likert-question.ts:68-81`). Метки на флаге вопроса нет: пул открыт.
   - Пул копируется в запись разбором схемы (`questionnaire.ar.ts:191` `v.parse(QuestionnairePoolSchema, …)`, `:216`). Пока в схеме нет поля, `v.object` его отбрасывает; после правки флаг лежит в `questionPool` записи.
   - Движок перепроверяет каждый вопрос через `QuestionSchema` (`questionnaire-engine.ts:~145` `validate`); флаг на неё не влияет.
5. **Где создаётся ответ.** Только `questionnaire.ar.ts:394-408` (`answer`: литерал `entry` в двух ветках text/choice). Переответ идёт тем же путём: `withEntry` (`:556-560`) подставляет новую запись, флаг берётся из вопроса заново. Уточнение — `clarify` (`:511-521`, `{ ...a, answerText: text }`) — сохраняет флаг записи через spread, вопрос заново не читает. `keepAnswer`, `skipClarification` и `goBack` ответы не пишут.
   - Правка в `answer()`: общий приватный метод собирает запись из базы (`questionCode`, `answerCode`, `answerText?`, `answeredAt`) и добавляет `sensitive: true`, только если `question.sensitive === true`.
6. **Likert.** Вопросы likert превращаются в `ChoiceQuestion` через `toChoiceQuestion` (`questionnaire.ar.ts:703-711`, вызов `:693`). Это место теряет флаг молча — флаг копируется и здесь. Иначе `current()` вернёт вопрос без флага и ответ на помеченный likert-вопрос окажется открытым.
7. **Вход UC `answer` и `answer.output` — без изменений.** Подтверждено по коду:
   - вход — `uc/answer.uc.ts:22-34`: нет метки, и Ф4 её снял;
   - выход — `v.object({})` (`:35`), `execute` возвращает `ok({})` (`backend/questionnaire/src/questionnaire/uc/answer.uc.ts:50`);
   - ошибки `INVALID_ANSWER`, `QUESTION_NOT_CURRENT` без payload значения (`questionnaire.errors.ts:30-41`).
   - Значит повтор UC через хранилище повторов маскировать нечего.
8. **Типы.** Проба `tsc` на копии схемы: литерал записи с условным `sensitive: true`, `list.map(a => ({ ...a, answerText }))` и чтение `a.answerCode.split(',')` по union типизируются без ошибок. Потребители `AnswerVo`:
   - `questionnaire-engine.ts:4,29,49,73,82,96,123` — читает только `questionCode` и `answerCode`;
   - `questionnaire.ar.ts:29,394,517,530,556,564,573,577,588` — `answerText` и `answerCode` есть в обеих ветках;
   - `respondentView()` (`questionnaire.ar.ts:312-318`) — обе ветки;
   - `QuestionnaireView = QuestionnaireState` (`questionnaire.state.ts:~108`) — только метки в схеме выхода `getQuestionnaire` и `getQuestionnairesByUser`;
   - backend (`json-repo`, `repo.fake`) — только `QuestionnaireState`;
   - frontend, `platform/ui`, раннеры, скрипты — `AnswerVo` и `answers` не используют (`read-stub.test-kit.ts` — несвязанный `answers`).
   - Сужения типа не нужны. Если `tsc` на Green вскроет узкое место — править по месту, без схемных трюков.
9. **`likertScores` в событии `completed`.** Баллы по подкатегориям считаются из ответов (`questionnaire.ar.ts:588-632`) и попадают в `events` лога операций открытыми. Для помеченного likert-вопроса балл подкатегории может совпасть с ответом. Решение: не маскировать (баллы нужны потребителю и считаются как прежде). Ограничение — в документ и `D-OS-16`. Событие и его схема не меняются.
10. **Маска лога по факту (проба `FieldDiff` на копии схемы, ветка `kind` сверху):**
    - первый ответ на помеченный вопрос — `answers` показывается поэлементно: `answerCode` и `answerText` — `'[redacted]'`, `questionCode`, `answeredAt`, `sensitive: true` открыты;
    - уточнение к помеченному (меняется только `answerText`) — `{path:'answers', redacted:true}`; **поправка Green:** в домене уточнение всегда добавляет `answerText` (до него ключа нет), `FieldDiff.elementwise` даёт `redacted:true` только при равных маскированных `from`/`to` — поэтому уточнение показано поэлементно: `answerText` появился как `'[redacted]'`. Значение не утекает; тест — по факту (решение оркестратора, A); правка `elementwise` в `dmg-core` — в хвосты;
    - переответ (меняются `answerText` и `answeredAt`) — снова поэлементно, значения скрыты;
    - непомеченный — как есть.
    - Ветка `kind` выбирается по значению, масок по двум веткам сразу нет.
11. **`D-OS-16` — записать** (`docs/decisions.md`, последний — `D-OS-15`). Форма данных получает вариант ответа по флагу вопроса, и ограничения механизма: вход UC `answer`, `picked` и вход действий экрана, `likertScores`. Содержание:
    - решение — ответ как `variant('sensitive')`, флаг копируется агрегатом;
    - отвергнуто: метка на всей ветке (скроет `questionCode`/`answeredAt`); метка на `answers` целиком (скрывает и открытые вопросы); метка на входе `answer` (открытые вопросы тоже скроются); «флаг только в пуле, ответ без флага» (маска схемы не знает пула).
12. **Тест «ни один вопрос не помечен» — в `course-pool.test.ts`.** Пулов в репозитории два вида: `wish/wish/pools/course.json` (источник пулов анкет желаний) и пустой `data/fixtures/questionnaires/questionnaires.json` (`[]`). Likert-пулов в коде нет: `likertMapping` — только в тестовых фикстурах и схеме. Тест проверяет сырой `course.json`: ни у одного вопроса нет ключа `sensitive`; рядом — комментарий «механизм без разметки (ФР-7); снять, когда первый вопрос пометят». Временный по замыслу.

## Было → станет

| Файл:строка | Было | Станет |
|---|---|---|
| `questionnaire.state.ts:18-26` | `AnswerVo = v.object({questionCode, answerCode, answerText?, answeredAt})`; тип `AnswerVo` | `variant('sensitive')`: ветка `true` с `F.sensitive` на `answerCode`, `answerText`; ветка `optional(literal(false))` без меток; docstring: «ответ на вопрос с флагом `sensitive`: значение под `F.sensitive`» |
| `questionnaire.state.ts:38` | `answers: v.pipe(v.array(AnswerVo), …)` | без правки |
| `question.ts:44-69` (`ChoiceQuestionSchema`) | нет флага | `sensitive?: boolean` с описанием: «Ответ на вопрос в логе операций скрыт; пул открыт» |
| `question.ts:76-97` (`TextQuestionSchema`) | нет флага | то же |
| `likert/likert-question.ts:68-81` | нет флага | то же |
| `questionnaire.ar.ts:394-408` | литерал `entry` в двух ветках text/choice | запись через общий метод; `sensitive: true` — если `question.sensitive === true` |
| `questionnaire.ar.ts:511-521` (`clarify`) | `{ ...a, answerText: text }` | без правки: флаг записи остаётся |
| `questionnaire.ar.ts:703-711` (`toChoiceQuestion`) | не копирует флаг | копирует `sensitive` из likert-вопроса |
| `questionnaire.types.ts` | — | не трогать |
| `uc/answer.uc.ts` | вход без метки, выход `{}` | не трогать |

`platform/ui` (`questionnaire.screen.ts:50`, `picked`; `:136` вход `write`; `questionnaire-data.ts:36` `chosen`) — без правок: после Ф4 открыты, в Ф5 только документируются.

## Тесты

**Red** (`dmg-test-designer`; до правок кода все падают):

| Файл | Сценарий |
|---|---|
| `questionnaire.marks.test.ts` (переписать) | `toJsonSchema(QuestionnaireState)`: ветка с `sensitive: {const:true}` — `answerCode`, `answerText` с `sensitive: true`, `questionCode`, `answeredAt`, `sensitive` без метки; ветка с `const:false` — меток нет. `SensitiveMask.apply` на ответе с флагом — `answerCode`/`answerText` `'[redacted]'`, остальное как есть; без флага — копия без изменений. Остальное (`ownerInfo`, входы, `answer.input.answer`, `getRespondentView…answer`, события) — как после Ф4 |
| `questionnaire.state.test.ts` | запись с ответом без ключа `sensitive` (`legacyStandard`) разбирается; в выходе ключа нет; маска её не меняет. Запись с `sensitive: true` разбирается; `sensitive: 'x'` отвергается |
| `question.test.ts` | `QuestionnairePoolSchema` принимает `sensitive` у choice и text; `LikertQuestionPoolSchema` — у likert; значение остаётся в разобранном пуле |
| `questionnaire.ar.sensitive.test.ts` (новый) | `createStandard` — флаг сохранён в `questionPool` записи. Ответ на помеченный choice, multiple и text — запись `sensitive: true`. Непомеченный — запись `toEqual` без ключа `sensitive`. Переответ помеченного — одна запись с флагом, время новое. Выбор «Другое» помеченного, затем уточнение — `sensitive: true` до и после, `answerText` записан. Likert: помеченный вопрос — `sensitive: true`; события `completed` с `likertScores` как прежде |
| `u7-app.oplog.test.ts` (блок ответов) | пул получает второй вопрос — текстовый с `sensitive: true`; прогон после уточнения q1 дописывается третьим `answer` с уникальным текстом (константа вне пула). **Скрыто:** текст помеченного ответа не встречается в `writes[].changes` записей `answer` (по разобранным `OperationRecord`, не по строкам JSONL) и заменён на `'[redacted]'`; для уточнения — запись изменения `{path:'answers', redacted:true}`. **Открыто:** `answerCode` и уточнение q1 — в `changes` своих записей `answer`; `questionCode`, `answeredAt` помеченного — открыты. Вход `answer` помеченного — по решению открытого вопроса 1 |
| `wish/wish/pools/course-pool.test.ts` | ни один вопрос в `course.json` не помечен (сырой JSON) |

**Судьба существующих тестов.**
- `questionnaire.marks.test.ts` (Ф4): строка `state: answers` (`isSensitive` ложно) устарела — «хотя бы в одной ветке» теперь истинно; заменяется поэлементным сценарием выше. Остальное оставить.
- `u7-app.oplog.test.ts:434-439` (`код ответа анкеты`, `текст уточнения`): сейчас смотрят `op:"answer"` по сырым строкам, где значения лежат и во входе — слабая проверка. Переписать на `writes[].changes`; ничего не теряется.
- Остальные тесты анкеты (`questionnaire.ar*.test.ts`, `engine`, `json-repo`, `module.test`): без правок, ответы открыты, форма записи та же (проверить прогоном).
- Тесты, закрепляющие состав модуля (перечень UC, ошибок, событий): состав не меняется, падать нечему.

## Документы

- `platform/domain/docs/questionnaire.md` §5 (строка 37: «чувствителен, как все ответы») и §7 «Чувствительность» (строка 49: «Ответы… идут маской») — устарели после Ф4. Переписать §7: данные открыты (D-124); вопрос пула может иметь флаг `sensitive`; ответ на него хранится в закрытой ветке (значение скрыто в `changes` лога операций, `questionCode` и время открыты); вход UC `answer`, `likertScores` события `completed` и параметр `picked` экрана открыты. Строку в §2 про «новое свойство пула читается без миграции» не трогать.
- **Ограничение `picked`** — формулировка факта для §7: «Параметр экрана `picked` (набор отмеченных вариантов множественного вопроса до отправки) знает только коды выбора, но не вопрос: поэлементно его не пометить. Во внутренних логах `dmg-ui` он открыт и у помеченного вопроса (по принципу открытых данных, D-124 `dmg-core`)». Там же — вход действий `write` и `next`.
- `platform/ui/docs/questionnaire.md` §6 (последний пункт): одно предложение со ссылкой на §7 домена.
- `docs/architecture/layout.md:25` и `docs/ops/backup.md:58`: перечень «скрыто» — кодовое слово потока и ответ на вопрос с флагом (`F.sensitive` на `answerCode`, `answerText` ветки), в `changes` лога операций.
- `docs/decisions.md` — `D-OS-16` (решение 11).
- Критерий Ф4 «`F.sensitive` только у `enrollmentKey`» после Ф5 перестаёт быть верным: новый grep — `enrollmentKey` (5 мест) плюс `answerCode` и `answerText` ветки ответа.
- `bun run docs:gen` (страницы `questionnaire` и экранов), затем `docs:gen --check`, `docs:links`.

## ID правил

u7-school `process/rules.md`: ARC-06, ARC-10, TST-06, TST-09. `dmg-core`: DOM-11, DOM-13, DOM-17, TST-05, TST-08, TST-10, CODE-04, DOC-01/DOC-02.

## Данные (`dmg-data-keeper`, только чтение)

- Файл анкет: `questionnaires/questionnaires.json` (`runners/assembly/src/data-layout.ts:32`). Разобрать каждую запись новой схемой `QuestionnaireArDef.state` — на копии из `data/backup` во временном каталоге (не на живых данных, `data/` не писать). Ожидание: все ответы без ключа `sensitive`, разбираются в открытую ветку; ключ `sensitive` другого смысла — ни у одного.
- Пулы внутри записей (`questionPool.questions[]`) не содержат ключа `sensitive`.
- `json-repo` перезаписывает файл целиком (`questionnaire.json-repo.ts:14`): убедиться, что разобранные открытые ответы сериализуются без нового ключа — запись побайтно не расходится.
- Записи `data/replay` по `answer` — выход `{}`, миграции не требуют.
- Заключение — в `summary.md`.

## Приёмка

1. Тесты критерия 8 (u7-school) были красными, стали зелёными: ответ на вопрос с флагом скрыт в `writes[].changes` записей `answer`; без флага — открыт.
2. Вход помеченного ответа — по решению открытого вопроса 1.
3. `u7-app.oplog.test.ts` проверяет помеченный и непомеченный вопрос.
4. Запись без `sensitive` читается (тест в `questionnaire.state.test.ts`, заключение `dmg-data-keeper`).
5. Флаг сохранён при ответе (choice, multiple, text, likert), переответе и уточнении.
6. Ни один вопрос в `course.json` не помечен.
7. `grep -rn "F\.sensitive" platform backend frontend runners --include=*.ts | grep -v "\.test\.ts"` — `enrollmentKey` (5 мест) и две метки ветки ответа.
8. `bun run docs:gen --check`, `docs:links`, `bun run check` зелёные.

## Открытые вопросы

1. **Вход UC `answer` — противоречие spec.** ФР-7: «лог маскирует ответ на помеченный вопрос — во входе, выходе и `changes`» и «вход UC `answer` — без метки (вопрос до ответа неизвестен)»; критерий 8 требует «вход и `changes`». Вход размечается только схемой UC, а она не знает вопроса — вход помеченного ответа остаётся открытым, скрыт только `changes`.
   - **A (рекомендация):** скрыт ответ в `changes`; вход `answer` открыт (ФР-7, ФР-1, лог внутренний). Поправить критерий 8 в spec; тест проверяет `changes`, вход открыт. Следствие — пока вход открыт, пометка вопроса не даёт полной защиты в логе; записать в `D-OS-16` и документ модуля.
   - B: пометить весь вход `answer` — скроет и открытые вопросы, противоречит ФР-7.
   - C: отдельный UC для помеченных вопросов (`answerSensitive`) — уже не «только механизм».

## Навигация (от `dmg-tech-lead`)

- Как `SensitiveMask` и `FieldDiff` ведут себя с `variant` при отсутствии ключа и в `answers` — ни в документации пакета, ни в странице модуля нет; ответ — исходники `dmg-core` (`schema-mark.ts` `variantOption`, `sensitive-mask.ts`, `field-diff.ts` `elementwise`).
- Единого места формата пула анкет (`course.json`) в проекте нет: решение 12 опирается на grep.

## Отчёт Red (`dmg-test-designer`, Sonnet)

26 red, все по существу (нет флага, ветки, маски); прогон затронутых: 266 pass / 26 fail (проверено оркестратором).

| Файл | red | Зелёные сразу (закрепляют факт) |
|---|---|---|
| `questionnaire.marks.test.ts` (переписан) | 5: ветки `const:true` в обеих `kind`, метки закрытой ветки, открытые поля, открытая ветка без меток, `SensitiveMask.apply` с флагом | `apply` без флага и с `false`; `ownerInfo`, входы, события |
| `questionnaire.state.test.ts` | 4: `sensitive: true` сохраняется; `'x'`, `'1'`, `null` отвергаются | запись без ключа читается, ключ не появляется; `false` разбирается |
| `question.test.ts` | 4: флаг у choice, text, likert; небулев — отказ | без флага ключа нет |
| `questionnaire.ar.sensitive.test.ts` (новый) | 9: `createStandard`, single/multiple/text, соседние открыты, переответ, «Другое» + уточнение, likert | `completed` с `likertScores` как прежде |
| `course-pool.test.ts` | 0 | ни один вопрос `course.json` не помечен |
| `u7-app.oplog.test.ts` | 5: значения помеченных q2/q3 не в `changes`; элемент `answers` с `'[redacted]'`; уточнение q3 — `{path:'answers', redacted:true}` | пять записей `answer`; вход помеченного открыт (`q_c8q6oo6gon`); открытый q1 в `changes` |

Удалено/переписано: `questionnaire.marks.test.ts` строка `state: answers` → поэлементный сценарий ветки; `u7-app.oplog.test.ts` строки `код ответа анкеты`, `текст уточнения` (сырые строки, значения и во входе) → блок «ответы анкеты» по `writes[].changes`.

Сомнение автора тестов: форма JSON Schema `variant` в массиве (`items.oneOf`) не проверена до реализации — правка только в хелпере `answerBranches` (разрешено автору Green).

## Отчёт Green (`dmg-domain-author`, Opus) — `d0a29dc`

- `question.ts`, `likert/likert-question.ts`: `sensitive?: boolean` у choice, text, likert.
- `questionnaire.state.ts`: `AnswerVo = v.variant('sensitive', [SensitiveAnswerVo, OpenAnswerVo])`; `F.sensitive` на `answerCode`, `answerText` закрытой ветки.
- `questionnaire.ar.ts`: приватный `entry(question, at, answerCode, answerText?)` — `sensitive: true` только у помеченного; `toChoiceQuestion` копирует флаг; `clarify` без правки.
- `docs:gen`: три страницы `docs/state/open-school/questionnaire/`.
- `toJsonSchema` даёт `items.oneOf` — хелпер теста не правился.
- Эскалации (решил оркестратор): 1) уточнение к помеченному — тест под факт `FieldDiff` (A, см. поправку решения 10); 2) комментарий `course-pool.test.ts` ссылался на ФР (CODE-04, `arch:check`) → «(D-OS-16)».
- `bun run check` (оркестратор): 7137 pass / 0 fail; gate зелёный, подсказка — `dmg-data-keeper`.
- Критерий 7: `F.sensitive` — `enrollmentKey` (5) и две метки ветки ответа (`questionnaire.state.ts:21-22`).

## Ревью (`dmg-reviewer` Opus) и аудит (`dmg-security-auditor` Sonnet) — правки `981fe5c`

- Ревью: код без замечаний; `error` нет. Тесты: 20 удалено (механика пакета, фреймворк, дубли — TST-08/TST-09), комментарии по факту (CODE-04). Сквозной тест элемента q2 с `'[redacted]'` оставлен (заказан брифом). Дубль вне границ — нет.
- Аудит: флаг берётся только из вопроса пула записи (вход его не несёт, пул задаёт `system`); `changes`, ошибки, повторы значения не несут. Замечания `warn` — косвенное раскрытие: `getRespondentView` администратору, `likertScores` подкатегории из одного вопроса, смена текущего вопроса при условии по помеченному, `awaitingClarification`; `info` — вход `answer` (решение `q_c8q6oo6gon`), `inputHash` повтора без соли.
- Решение оркестратора: код не меняем (ни один вопрос не помечен, «только механизм»); ограничения — в `D-OS-16` и §7 документа модуля с пунктом «пересмотреть перед первой пометкой вопроса»; тесты «флаг из входа» и «снятие через `retainOnRoute`» не добавляем (вход поля не имеет; маска удалённого элемента — поведение пакета).

## Хвосты (в `summary-tails.md` на завершении трека)

- `dmg-core` `FieldDiff.elementwise`: появление помеченного ключа (`answerText` при уточнении) показывает факт смены скрытой части — кандидат в `discussion.md` `dmg-core`.
- Перед первой пометкой вопроса анкеты — пересмотр ограничений `D-OS-16` (вход `answer`, `getRespondentView`, маршрут, `likertScores`) — заготовка трека или долг.
- Схема записи анкеты отбрасывает устаревшие `draftAnswers`, `cancelWarning` у лежащих записей (88 на копии прода; старое поведение) — проверить, нужны ли ключи, иначе долг.
- Кандидат в машинную проверку (ревьюер): тесты `SensitiveMask.apply`/`isSensitive` в тестах модулей (TST-09), повторилось в Ф4 и Ф5.
