# Итог трека sensitive-replay-logs_20261209

**Цель.** Записать в `dmg-core` принцип открытых данных (два уровня: `F.secret` — нигде, `F.sensitive` — скрыть от внешнего контура) и по нему закрыть долги о данных в хранилище повторов и логах; ввести метку служебного поля `F.service`; в u7-school сверить метки с принципом и дать анкете механизм чувствительного вопроса.

**Итог (2026-12-09).** Все критерии spec 1–8 выполнены. Хвосты приёмки — [summary-tails.md](./summary-tails.md).

## Что сделано

| Фаза | Репо, итог | Что |
|---|---|---|
| Ф1 | `dmg-core` `dabd26d` | ответ UC с `F.secret` в хранилище повторов не лежит — маркер «исполнено», повтор → `REQUEST_CONFLICT` с причиной `executed`; `requestId` — полем лога повтора; нейтральные тексты проблем валидации у помеченных полей (`IssueText`); `FieldDiff` маскирует массив поэлементно |
| Ф2 | `dmg-core` `v0.18.0` (`b2d6586`, `main` `c681372`, тег запушен) | `F.service`; показ трёх меток в `docs/state` и графе; D-124 (принцип открытых данных), D-125 (`F.service`); DEBT-3, DEBT-8 закрыты, DEBT-10 заведён |
| Ф3 | `dmg-ui` `v0.25.0` (`f1ab751`, `main` `9b907a5`, тег запушен) | причина `executed` — как `input` в беседе и на странице; замечание поля — `IssueText` ядра вместо `SECRET_ISSUE_TEXT`; D-UI-158; DEBT-UI-2 закрыт, DEBT-UI-31 сужен |
| Ф4 | u7-school `caf9150df`, `31387cf` | подъём `dmg-core#v0.18.0`, `dmg-ui#v0.25.0`; `F.sensitive` осталось только у кодового слова `enrollmentKey`; `F.service` у `notices`, `remindersSent`, `warnedAt`, `continueInvitedAt`, `topic.announcedAt`, `enrollmentKeyChangedAt` |
| Ф5 | u7-school `d0a29dc`, `7d3a24213`, `981fe5c` | флаг `sensitive` у вопроса анкеты (обычного и likert), `AnswerVo` — `variant('sensitive', …)`, значение помеченного ответа скрыто в `changes` лога операций; D-OS-16; ни один вопрос не помечен |
| Завершение | u7-school `b7c2fc2c4`; `dmg-core` `e34ffca` | хвосты: экран `reviewInput` на `fields`, DISC-OS-33; в `dmg-core` — фраза о форме `F.service` под `v.optional`, две записи `discussion.md` (поэлементная маска, место принципа открытых данных) |

## Решения трека

- `dmg-core`: D-124 — данные открыты по умолчанию, два уровня меток; D-125 — `F.service`, метка ничего не скрывает.
- `dmg-ui`: D-UI-158 — причина `executed` и общий формат текста замечания.
- u7-school: D-OS-16 — механизм чувствительного вопроса анкеты и его ограничения (пересмотр — перед первой пометкой вопроса).
- Решения spec «по «реши сам»» (2026-12-08) — в [spec.md](./spec.md), раздел «Решения без ответа».

## Отклонения от плана

- DEBT-3 `dmg-core` удалён в Ф1, а не в Ф2: `DebtChecker` красил `check`, когда признак долга исчез (ошибка брифа).
- Документы пакетов и u7-school писал general-purpose Sonnet: у `documentarian` нет записи файлов; `documentarian` — только аудит.
- Правка `oplog.md` `dmg-core` (Ф3) — отдельным docs-коммитом в `main` `e5d7ee1`, запушен с разрешения Нурболата в терминале.
- Хвост `reviewInput` → `fields` сделан на завершении (код, вне фаз).

## Ограничения

- Пометка вопроса анкеты пока не даёт полной скрытности: вход UC `answer` открыт (`q_c8q6oo6gon`), косвенное раскрытие — `likertScores`, маршрут, `getRespondentView` (D-OS-16).
- `SensitiveMask.apply` не видит метку в хвосте `pipe` — DEBT-10 `dmg-core`; в u7-school таких схем нет.
- Старые записи `data/oplog` с открытыми ранее скрытыми полями не перезаписываются; новые записи несут имя, ник, `telegramId`, тексты отзывов и ответы анкет открыто (ФР-1, решение Нурболата 2026-12-09).

## За Нурболатом

- Слияние ветки `sensitive-replay-logs` в `main` u7-school и выкатка (перед выкаткой — `bun run backup`).
- Push `dmg-core` `main` (`e34ffca` — только документы и `discussion.md`, без релиза).

## Тропинки

Тропинки: не сняты — `bun run trails --worktree ../u7-school-sensitive` не нашёл каталога сессий (сессии трека шли из основной копии), по каталогу основной копии с `--since 2026-12-09` — «нет ходов в периоде». Кандидатов нет.

## Базовая линия

| Репо | Команда | Итог (2026-12-09) |
|---|---|---|
| `dmg-core` `43a23c5` | `bun run check` | 3232 pass / 0 fail, 236 файлов; docs --check 66 документов, нарушений нет |
| `dmg-core` | `bun run e2e` | ok |
| `dmg-ui` `0e76622` (опора `dmg-core` `v0.18.0`) | `bun run check` | 7849 pass / 0 fail, 374 файла; docs --check 46 документов, нарушений нет |
| `dmg-ui` | `bun run smoke git+file://…#sensitive-replay-logs` | ok, 13 входов |
| u7-school `6eedb1c` (ветка `sensitive-replay-logs`, рабочая копия `../u7-school-sensitive`) | `bun run check` | зелёный |
| u7-school | `CI=true bun test` | 7085 pass / 0 fail, 556 файлов, 379 снимков |

Свежая рабочая копия u7-school перед гейтом: `bun run seed:fixtures` (DataDirAudit) и `bun run graph` (`docs:links` → `.dmg/graph.json`) — оба не под git.

Разрешения: push `dmg-ui` (ветка, `main`, тег `v0.25.0`) — Нурболат, терминал, 2026-12-09.

## Пилот ролей

| Фаза · шаг | Роль, модель | Итог |
|---|---|---|
| Ф1 · бриф | `dmg-tech-lead` Sonnet high | 45 вызовов, ≈167k токенов, 6 мин; 30 сценариев red, 6 тактических вопросов — решены по рекомендациям |
| Ф1 · red | `dmg-test-designer` Sonnet high | 36 вызовов, ≈141k токенов, 6 мин; 57 тестов (6 переписаны), красные по существу; 3 сомнения — решены оркестратором |
| Ф1 · green | автор пакета general-purpose Opus | 46 вызовов, ≈127k токенов, 5 мин; эскалация DEBT-3 (ошибка брифа: `DebtChecker` в `check` есть) |
| Ф1 · ревью | `dmg-reviewer` Opus · `dmg-security-auditor` Sonnet | 23 вызова ≈101k · 6 вызовов ≈48k; `error` нет; 4 warn TST-08 + warn аудита (хвост `pipe`) — правки автору |
| Ф1 · правки | автор пакета (тот же, SendMessage) Opus | 38 вызовов, ≈161k; −13 тестов (TST-08), fail-closed `contains` по хвосту `pipe` |
| Ф2 · бриф | `dmg-tech-lead` Sonnet high | 62 вызова, ≈183k токенов, 8 мин; 11 сценариев red, 5 тактических вопросов — решены по рекомендациям; находка: метки уже в JSON Schema графа — кода в графе не нужно |
| Ф2 · red | `dmg-test-designer` Sonnet | 23 вызова, ≈97k, 3 мин; 23 красных теста по существу |
| Ф2 · green + правки | автор пакета general-purpose Opus | ≈110k суммарно (4 круга SendMessage: эскалация типа в тесте, правки ревью, кейс `oneOf`); классификатор не пропустил правку чужого теста без решения оркестратора — пропустил после явного решения |
| Ф2 · документы | general-purpose Sonnet (вместо `documentarian` — у роли нет записи) | 33 вызова, ≈117k, 4 мин; аудит — `documentarian` Sonnet, 10 вызовов ≈69k: 3 мелкие правки |
| Ф2 · ревью | `dmg-reviewer` Opus | 17 вызовов, ≈95k; 1 error (`X \| null` в показе меток), 4 warn, 8 info |
| Ф4 · бриф | `dmg-tech-lead` Sonnet | 28 вызовов, ≈107k, 4 мин; 37 строк `F.sensitive` сверены с ФР-6, 4 тактических вопроса — решены оркестратором (`enrollmentKeyChangedAt` — `F.service` сверх списка) |
| Ф4 · red | `dmg-test-designer` Sonnet | 16 вызовов, ≈67k, 2 мин; 44 красных по существу |
| Ф4 · green | `dmg-domain-author` Sonnet | 8 вызовов, ≈51k, 3 мин; эскалаций нет; документы проекта — оркестратор |
| Ф4 · ревью | `dmg-reviewer` Sonnet | 8 вызовов, ≈64k; error нет, 9 info: 2 контрольных теста удалены, 3 правки текста |

## Тесты: что защищал → где покрыто

Ф1, `dmg-core` (3232 → 3276):

| Удалённый / свёрнутый тест | Что защищал → где покрыто |
|---|---|
| `issue-text.test.ts`: цикл `F.secret` × `F.sensitive` (10, не попали в коммит) | формат и отсутствие значения → «формат закреплён» (обе метки), «expected: null», по одному тесту `literal` и `received` |
| `field-diff.test.ts` «массив без меток — лист целиком, как прежде» | → «массив — лист целиком» |
| `field-diff.test.ts` «созданный агрегат с массивом variant» | → «созданный — поэлементная маска» |
| `field-diff.test.ts` «дискриминатор отсутствует» | перенесён → `sensitive-mask.test.ts` |
| `use-case-from-def.test.ts` «вложенный объект и массив», «пустой путь», «поле без метки» | правила `IssueText` → `issue-text.test.ts`; проводка — «F.secret и F.sensitive…» (+ открытое поле), «OUTPUT_VALIDATION» |
| `module-from-def.test.ts` «message без \n и \r», две строки `ConsoleLogger` | тексты — тесты точного текста; одна строка — сквозной тест; экранирование `meta` — `console-logger.test.ts` |
| `core-errors.test.ts` цикл `v.is` по причинам | → `make({ reason: 'executed' })` рядом с `@ts-expect-error` |
| переписаны: два теста лога повтора, два теста `field-diff` (массив VO, созданный) | тексты лога → шаги 8–9 брифа; маска массива → поэлементная (решение 2) |

Ф2, `dmg-core` (3276 → 3319):

| Удалённый тест | Что защищал → где покрыто |
|---|---|
| `domain-provider.marks.test.ts` «у обычного и служебного поля чужих меток нет» | форма JSON Schema поля → `fields.test.ts` «JSON Schema поля несёт service, без sensitive и secret» |
| `record-mask.test.ts` «служебное открыто во входе и выходе» | `RecordMask` зовёт `SensitiveMask.apply` → `sensitive-mask.test.ts` «apply не трогает служебное поле» |
| `schema-text.test.ts` «служебное поле объекта не выносится» | → строка `sessions` первого теста блока D-125 |
| `schema-mark.test.ts` `sensitive.contains(служебное)` | → `sensitive-mask.test.ts` `containsSensitive` |
| строка `fields.test.ts` после цикла | → тот же цикл |
| `mark-text.test.ts` кейсы `oneOf`/`anyOf` с веткой `null` — переписаны (ветка `string`) | `X \| null` теперь поле само → `schema-text.test.ts` «nullable/nullish» |


Ф3, `dmg-ui` (7849 → 7866):

| Удалённый / переписанный тест | Что защищал → где покрыто |
|---|---|
| `schema-check.test.ts` «замечание без ключа у схемы-объекта с секретом — исходный текст» (`toContain('42')`) | отменённое поведение (ФР-3: пустой путь нейтрален при метке в схеме) → Red 4 «пустой путь … нейтральный» |
| переписаны: точные тексты `'Значение не подходит'` в `schema-check`, `input-form` (`SECRET_ISSUE_TEXT`), `screen-instance.form` | → нейтральный текст `IssueText` + `not.toContain(значение)`; тесты `input` в каналах → `test.each(['input','executed'])` |
| ревью: `schema-check.test.ts` массив, `variant`/`union`, пустой путь (схема секрета целиком и схема-объект), схема без меток, «обычное поле рядом с секретом» | закрытость по пути и пустой путь → `issue-text.test.ts` `dmg-core`; склейка → тесты `F.secret` и «замечание обычного поля» |
| ревью: `sensitive-examples.rule.test.ts` два теста `F.service` | → `json-schema-view.test.ts` (`sensitiveWithExamples` у служебного поля) |
| ревью: `page-client.test.ts` параметр `executed` | `PageClient` причину не читает → `page-form-model.test.ts` |
| ревью: `refusal-text.test.ts` «отказ без причины (`SERVER_INTERNAL`)» | → «другой код с reason input», «`REQUEST_CONFLICT` без причины» |
| ревью: точный литерал в `input-form.test.ts`, `screen-instance.form.test.ts` | формат → `schema-check.test.ts`/`issue-text.test.ts`; здесь — «замечание есть, значения нет» |

Ф4, u7-school (7085 → 7100; затронутые файлы 55 → 70: проверки `F.service`, новый `student.marks.test.ts`, события анкеты по одному, вход `listUsers.telegramId`, оплог «скрыто/открыто»):

| Удалённый / переписанный тест | Что защищал → где покрыто |
|---|---|
| `*.sensitive.test.ts` (user, stream, review, questionnaire, wish) → `*.marks.test.ts` | метки персональных полей → те же места, инверсия (`isSensitive` ложно); `enrollmentKey` (5 мест) — истинно; + `F.service` по `toJsonSchema` |
| `user.state.test.ts` «`timeZone` не `F.sensitive`» | контроль на фоне меток → строка `timeZone` в `user.marks.test.ts` |
| `questionnaire.sensitive.test.ts` «помечено поле `answers`, а не `answerText`» | общая метка снята (ФР-6) → поэлементная маска — тест Ф5 |
| `review.meaning.test.ts` «`sensitive: true` у входа `createReview`» | переписан: `sensitive` нет |
| `u7-app.oplog.test.ts` «в строках JSONL нет: имя, ник, `telegramId`, отзыв, `ownerInfo`, уточнение»; «в записях `answer` нет ответа» | инвертированы: открыто в записях своей операции (ФР-1); скрыто — три кодовых слова + `'[redacted]'` у входа `enrollStudent`; счёт «две записи `answer`» не закреплён — блок перепишет Ф5 |
| ревью: `stream.marks` «`topic.handle` не служебное», `student.marks` «`startedAt` не служебное» | контроль без правила (TST-08) → не нужен |

Ф4: подсказка гейта «вызови `dmg-data-keeper`» (затронуты `*.state.ts`) — не вызывался: правка только меток-обёрток (`pipe` сохраняет `type` схемы), форма и разбор те же, фикстуры читаются, `check` зелёный.


Ф5, u7-school (7100 → 7137 после green → 7117 после ревью; 20 удалено по ревью `981fe5c`):

| Удалённый / переписанный тест | Что защищал → где покрыто |
|---|---|
| `questionnaire.marks.test.ts` строка `state: answers` | открытость ответов после Ф4 → тесты ветки по флагу (JSON Schema) |
| `u7-app.oplog.test.ts` «код ответа анкеты», «текст уточнения» (сырые строки) | открытость ответа → «код ответа и текст уточнения непомеченного q1 открыты в changes» |
| `u7-app.oplog.test.ts` «уточнение к помеченному q3 — поэлементно» | форма `FieldDiff` пакета → утечку держит «в changes нет: уточнение к помеченному q3» |
| `u7-app.oplog.test.ts` «вход уточнения к помеченному открыт», «уточнение открытого q1 без маски» | дубли → «вход answer помеченного открыт», «q1 открыт в changes» |
| `questionnaire.marks.test.ts` «закрытая ветка в обеих kind», три `mask.apply(AnswerVo)` | дубль `toHaveLength(2)`; механика `SensitiveMask` — пакет, на деле — `u7-app.oplog.test.ts` |
| `questionnaire.state.test.ts` маска на открытой ветке, `sensitive: false`, отказ `'x'`/`'1'`/`null` | фреймворк (valibot, маска пакета); запись без ключа — «legacyStandard читается» |
| `question.test.ts` блок «флаг sensitive вопроса пула» (5) | флаг доходит до вопроса → тесты агрегата `ar.sensitive` (choice, text, likert); остальное — фреймворк |
| `questionnaire.ar.sensitive.test.ts` флаг в `questionPool`, «соседние открыты», `likertScores` | без флага в пуле падают тесты ответа; «непомеченный — без ключа», likert «соседний без ключа»; копия `questionnaire.ar.likert.test.ts` |

## Финальный гейт

`CI=true bun test` на `90ab313f` (2026-12-09): 7117 pass / 0 fail, 558 файлов, 379 снимков — против базовой линии 7085 / 0 (556 файлов): +32 теста, +2 файла. Красных нет — ни скоупа, ни промежуточных состояний, ни регрессов.

## Решения без ответа (по таймауту)

| Вопрос | Варианты | Выбрано и почему | Как переиграть |
|---|---|---|---|
| `q_c8q6oo6gon` (Ф5): вход UC `answer` у помеченного вопроса — spec противоречил сам себе (ФР-7 «вход без метки» и критерий 8 «вход и `changes`») | A — скрыт только `changes`, вход открыт; B — пометить весь вход `answer`; C — отдельный UC для помеченных | A: вход не знает вопроса, B скрыл бы и открытые ответы, C — больше, чем «только механизм»; spec поправлен | B — `F.sensitive` на `answer` во входе `uc/answer.uc.ts` и тест оплога; C — новый UC и выбор UC на экране анкеты |

## Данные Ф5 (`dmg-data-keeper`, только чтение)

- Живых анкет на машине нет; проверено на копии прод-анкет от 2026-12-08 02:38 (88 записей, все `standard`, 791 ответ) — копия в scratchpad, `data/` не тронут.
- Новой схемой `QuestionnaireArDef.state` разобраны 88/88; все ответы без ключа `sensitive` → открытая ветка; ключа `sensitive` другого смысла нет нигде (рекурсивный обход — 0).
- `answers` после разбора побайтно совпадает с исходным (порядок ключей тоже) — новый ключ у открытых ответов не появляется; файл анкет не меняется, пока первый вопрос не пометят.
- `data/replay` локально нет; выход UC `answer` — `{}`, `FileReplayStore` от `AnswerVo` не зависит.
- Миграция не нужна; бэкап — обычный `bun run backup` перед выкаткой.
- Откат кода после первой разметки вопроса молча отбросит `sensitive: true` (ответ станет открытым) — до разметки откат безопасен.
- Не Ф5, старое поведение: схема записи отбрасывает устаревшие ключи `draftAnswers` и `cancelWarning` у 88 записей при разборе (тот же результат у схемы `HEAD`) — в хвосты.
