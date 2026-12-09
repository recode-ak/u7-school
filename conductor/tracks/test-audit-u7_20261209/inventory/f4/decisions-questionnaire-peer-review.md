# Решения Ф4 · questionnaire + peer-review

> Ревью Ф4 отменило или поправило часть решений этого шага (возвращённые стражи, метки, Б-8, Б-13, ссылки «где покрыто») — итог в `decisions-review-fixes.md` и `summary.md` «Ф4 · правки по ревью»; при расхождении верен `summary.md`.

Тестов до → после (`CI=true bun test platform/domain/src/<модуль>`, с развёрнутыми `it.each`):

| Модуль | Тестов | Объявлений `it`/`test`/`it.each` | Файлов |
|---|---|---|---|
| `questionnaire` | 241 → 139 | 192 → 129 | 16 → 7 |
| `peer-review` | 86 → 54 | 69 → 49 | 15 → 11 |

Пути — от `platform/domain/src/`. «Мутация (буква)» — временная правка прод-кода с прогоном каталога и откатом (раздел «Проверки»). Мутации гонялись на копиях каталогов «до» (HEAD) и «после» (рабочее дерево), копии удалены; правки прод-кода в итоге нет (`git diff` по прод-файлам модулей пуст).

Прод-код не менялся. Правился фикстурный файл `questionnaire/questionnaire/questionnaire.fixture.ts`: удалены `onePool`, `tailBranchPool` (после правок нигде не используются).

---

# Модуль `questionnaire`

## Удалённые и слитые

Файлы-двойники `questionnaire.ar.{answer,back,clarification,idle,keep,likert,reanswer,sensitive,view}.test.ts` (Б-5) слиты в `questionnaire/questionnaire.ar.test.ts` по методам и удалены. Ниже — судьба каждого `it`; «слит» = перенесён без изменений поведения теста.

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `questionnaire/questionnaire.ar.test.ts` (до): «флаги простоя и причина прерывания не заданы» | Б-15 | поля не заданы при создании | отсутствие поля; `createStandard` их не пишет, мутация «писать» не осмысленна; снимок целиком — «анкета сразу in_progress…» |
| там же: «событий не публикует — started только при создании (Т5)» | Б-9 («событий нет» отдельным `it`) | `start` не эмитит | слит в «выдаёт первый вопрос, статус in_progress, updatedAt = at, событий нет…» (`questionnaire.ar.test.ts`, `describe` start) |
| там же: «likert: invited → in_progress, первый вопрос по шкале Лайкерта» | Б-6 | `start` с likert-движком | `questionnaire.ar.test.ts`: «likert: kind likert, вопрос single, шкала 1–5 в options» (`start` + первый вопрос `m1`) и `describe` «(likert) — answer» (`started()`) |
| там же: «из %s — NOT_INVITED, состояние не меняется» (start), строки `completed`, `abandoned` | Б-21 | таблица `rejects` перехода `start` | `QuestionnaireArDef.transitions.start` (Def, снимок); метод в обход перехода — «из in_progress — QUESTIONNAIRE_NOT_INVITED…» (T1) |
| там же: «из %s — NOT_INVITED, события нет» (decline), строки `completed`, `abandoned` (и `in_progress` переписан) | Б-21 | таблица `rejects` `decline` | то же; «из in_progress — QUESTIONNAIRE_NOT_INVITED…» в `describe` decline (T2) |
| там же: «likert: событие abandoned с kind likert и reason declined» | Б-6 | `ref()` берёт `kind` из state | `kind` в `ref()`/`refOf` — тот же код, что у «единственное событие invited { … kind: likert … }» и «последний ответ: completed с likertScores…»: мутация D (`kind` константой) роняет их оба |
| там же: «invited → abandoned: прерывание работает и из приглашения» | Б-21 (`from`) | успех из второго статуса `from` | колбэк `abandon` статус не различает; `from` — Def и снимок; успех — «in_progress → abandoned…»; из `invited` в обход — «invited: 9 ч — закрывается…» (мутация x22: убрать `invited` из `from`) |
| `…ar.answer.test.ts`: «множественный выбор из одного кода — answerCode без запятой» | Б-6 | `join` одного элемента | ветки `join` нет; «множественный выбор массивом…» (x21: `join(';')`) |
| там же: «промежуточный ответ события не публикует» | Б-6 | `answer` без события | слит в «одиночный выбор: ответ записан…, событий нет» |
| там же: `it.each` NOT_IN_PROGRESS, строки `completed`, `abandoned` | Б-21 | самописный страж статуса `answer` | страж `!== 'in_progress'` не ветвится по статусам; одна строка — «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (A1) |
| там же: «закрытая анкета с неизвестным кодом вопроса и невалидным ответом — всё равно NOT_IN_PROGRESS» | Б-6 | порядок: статус раньше кода | та же ошибка кода (A1 и перестановка проверок) роняет «из invited — … NOT_IN_PROGRESS»: `current()` у не-in_progress бросает исключение |
| там же: «второй ответ после завершения не записан, события нет» | Б-6 | отказ на завершённой | то же «из invited…» (A1); состояние «completed» — тот же статус вне `in_progress` |
| там же: QUESTION_NOT_CURRENT — «повтор ответа на уже принятый вопрос», «закрытый вопрос с ответом, совпавшим с вариантом текущего», «код не из пула — отказ, а не исключение движка» | Б-6 | страж «текущий ли вопрос» | одна ветка стража (`!== code`); оставлен «вопрос из пула, но не текущий (впереди)» (B1) |
| там же: «чужой вопрос с невалидным ответом — QUESTION_NOT_CURRENT идёт раньше INVALID_ANSWER» | Б-6 | порядок кода и формы | слит в «вопрос из пула, но не текущий…» (`ok` — вариант q2, не текущего q1: при перестановке ответом станет INVALID_ANSWER) |
| там же: INVALID_ANSWER `it.each` (9 строк): «одиночный: пустая строка / массив вместо кода / не строка», «множественный: пустой выбор / строка вместо массива / среди кодов неизвестный», «текст: пустая строка / массив вместо строки» | Б-8 | формы `picklist`, `array`, `nonEmpty` | разбор схемы — платформа; своя логика схемы — `questionnaire-engine.test.ts`: «buildValidationSchema для text — валидирует непустую строку», «… для multiple — валидирует массив»; в Ar оставлена проводка «код не из вариантов — QUESTIONNAIRE_INVALID_ANSWER…» (строка «одиночный: код не из вариантов») |
| там же: «текущий вопрос вне маршрута ответов: %s» — строки `keepAnswer`, `skipClarification`, `goBack` | Б-6 | общий `current()` | общий путь `current()`: строка `answer` остаётся — «текущий вопрос вне маршрута ответов — не молчаливое снятие ответа» (Z); `goBack` бросает и из `getPrevious` |
| `…ar.back.test.ts`: «с 3-го вопроса: текущий — второй, hasPrevious в виде» | Б-6 | `getPrevious` на втором шаге | «со 2-го вопроса…»; `hasPrevious` — `questionnaire.ar.test.ts`: «множественный выбор: kind multiple, прогресс по маршруту, hasPrevious» (V1) |
| там же: «цепочкой до первого вопроса; на первом — NO_PREVIOUS_QUESTION» | Б-16 | имя шире проверки: цепь шагов | переписан в «на первом вопросе — NO_PREVIOUS_QUESTION…» (Y) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `abandoned` | Б-21 | страж статуса `goBack` | оставлена `completed` (A2) |
| там же: «чужой questionCode — QUESTION_NOT_CURRENT; на первом вопросе он идёт раньше NO_PREVIOUS_QUESTION» (первая часть, q2/q3) | Б-6 | страж кода у `goBack` | вторая часть (q1/q2) — единственная, которая различает порядок: «чужой questionCode на первом вопросе — QUESTION_NOT_CURRENT раньше NO_PREVIOUS_QUESTION» (B2) |
| там же: «двойное нажатие «Пред.»…» | Б-6 | страж кода | та же ветка (B2) |
| там же: «на первом вопросе с шагом — NO_PREVIOUS_QUESTION, флаг на месте» | Б-6 | тот же отказ | «на первом вопросе — NO_PREVIOUS_QUESTION, состояние и события прежние» (Y) |
| `…ar.keep.test.ts`: «в конце маршрута завершает анкету одним событием completed» | Б-6 | `proceed` → `complete` | общий `proceed`: «последний ответ: статус completed…» и «единственное событие completed…» (T4) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `abandoned` | Б-21 | страж статуса `keepAnswer` | оставлена `completed` (A4) |
| `…ar.likert.test.ts`: «ответ 6 вне шкалы 1–5 — INVALID_ANSWER» | Б-8 | `picklist` шкалы | шкала — `LIKERT_SCALE`, значения закреплены в «likert: kind likert, вопрос single, шкала 1–5 в options» (`toStrictEqual`) |
| там же: «на приглашённой анкете (не начата) — NOT_IN_PROGRESS»; «отказ от приглашения закрывает анкету: answer после decline — NOT_IN_PROGRESS» | Б-21, Б-6 | страж статуса `answer` | «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (A1) |
| `…ar.clarification.test.ts`: «одиночный без withText: шага нет, следующий вопрос» | Б-6 | `needsClarification` = false | «одиночный выбор: ответ записан…» (в `answer`): мутация J (шаг всегда включается) роняет и его |
| там же: «множественный без withText среди кодов: шага нет, следующий вопрос» | Б-6 | то же для multiple | «множественный выбор массивом…» (J) |
| там же: «пустой массив» (строка `it.each` уточнения) | Б-6 | `typeof text !== 'string'` | строка «массив кодов» (x12) |
| там же: «на последнем вопросе завершает анкету одним событием completed» (skipClarification) | Б-6 | `proceed` → `complete` | общий `proceed`; шаг снят при завершении — «на последнем вопросе уточнение завершает анкету, шаг снят» (C) |
| там же: NOT_IN_PROGRESS `it.each`, строки `invited`, `completed` | Б-21 | страж статуса `skipClarification` | оставлена `abandoned` (A3) |
| там же: `describe` «шаг уточнения переживает восстановление из хранилища» (2 `it`) | круг `snapshot` | `restore(snapshot)` сохраняет флаг | ключ `awaitingClarification` в схеме state — `questionnaire.state.test.ts`: «запись с шагом уточнения: флаг сохраняется» (якорь, мутация S6) |
| `…ar.reanswer.test.ts`: «текстовый вопрос: новый текст заменяет прежний на месте» | Б-6 | `withEntry` | «одна запись на questionCode: позиция прежняя…» (H) |
| там же: «ответ на не текущий, но отвеченный вопрос впереди — QUESTION_NOT_CURRENT» | Б-6 | страж кода | B1 |
| там же: «тот же ответ в ветке: ответы ветки остаются, следующий base_days» | Б-1 (движок) | `retainOnRoute` без снятия | `questionnaire-engine.test.ts`: «все ответы на маршруте…» удалён тоже; логика маршрута — «цепочка: ответы q2 и q3 при q1 = b сняты…» + проводка «intensity base → intensive…» (I) |
| там же: «завершение — только в конце маршрута» (сценарий q1=a → назад → q1=b → keepAnswer) | Б-6 | сквозной сценарий | «следующий — следующий вопрос маршрута, даже если на него уже есть ответ…» (`getNextQuestion` из `answer`) и «запись нетронута, следующий вопрос — по одному…» (`keepAnswer`); фикстура `tailBranchPool` удалена |
| там же: «Лайкерт — переответ после «Пред.»: likertScores по новому ответу, без удвоения» | Б-6 | подсчёт баллов от `answers` | «последний ответ: completed с likertScores…» (x15, x16), замена записи — «одна запись на questionCode…» (H) |
| `…ar.sensitive.test.ts`: «multiple: запись с sensitive: true» и «text: запись с sensitive: true и answerText» | Б-6 | `entry()` для multiple/text | один `entry()` для всех видов; остаётся «одиночный choice помеченного вопроса…» (F) |
| там же: «непомеченный вопрос: запись без ключа sensitive» | Б-15 | ключ у непомеченного | форма записи у непомеченного вопроса — точный `toEqual` в «одиночный выбор: ответ записан…» (мутация `sensitive: false` роняет) |
| там же: «переответ: одна запись на вопрос, флаг сохранён, время новое» | Б-6 | `withEntry` + `entry` | H, F |
| `…ar.idle.test.ts`: «5 ч — приглашение продолжить, ещё не предупреждение» | Б-6 | ступень между 3 и 6 ч | «3 ч…» + нижняя граница 6 ч проверена в `needsSweep`: вход 4 ч → 5 ч (мутация x6, «Переписанные») |
| там же: «8.5 ч без warnedAt — предупреждение, не закрытие» | Б-6 | ступень между 6 и 9 ч | «6 ч…»; верхняя граница 9 ч — «needsSweep» (`8 ч` false), x7 |
| там же: «7 ч с continueInvitedAt, но без warnedAt — только предупреждение» | Б-6 | независимость флагов | «6 ч: …ступень 3 ч пропущена» и «needsSweep: … true на 6 ч» (после sweep 3 ч) |
| там же: «warnedAt и continueInvitedAt независимы; updatedAt прежний» | Б-6 | флаги не сдвигают `updatedAt` | «3 ч…», «6 ч…» (`updatedAt` T0), `needsSweep` (Q: `lastActivityAt` от флагов) |
| там же: «%s ч: Ok без флагов и событий» (invited), строка 4 | Б-6 | страж invited | оставлена 7 ч (между 6 и 9: отличает от ветки warn) (S) |
| там же: «completed/abandoned — false» (needsSweep), строка `abandoned` | Б-21 | `!isOpen()` | оставлен `completed` |
| там же: «idleFor считается от updatedAt, а не от флага» | Б-2 | `idleFor` | потребители: `needsSweep`, `sweepIdle`, `backend/questionnaire/src/infra/questionnaire.json-repo.ts:66` (`findIdle`); мутация Q (`lastActivityAt` от флагов) роняет «needsSweep: false до 3 ч; true на 3 ч…» и «9 ч с warnedAt — всё равно закрывается» |
| там же: «после принятого answer цепочка ступеней начинается заново» | Б-6 | `updatedAt` сдвигается, флаги сняты | «принятый ответ без шага сбрасывает флаги простоя и сдвигает updatedAt» (P) |
| там же: «отклонённый answer (INVALID_ANSWER/NOT_CURRENT) не сбрасывает флаги и не сдвигает updatedAt» | Б-21, слит | отказ не трогает флаги | слит: «код не из вариантов — INVALID_ANSWER, флаги простоя и updatedAt не меняются» (вход со флагами); NOT_CURRENT — B1 |
| там же: «answer на закрытую анкету флаги не трогает» | Б-6 | A1 | «из invited — NOT_IN_PROGRESS…» |
| `…ar.view.test.ts`: «вид следует за ответами: после принятого ответа — следующий вопрос» | Б-6 | вид читает state | вид и `answer` проверены отдельно: «одиночный выбор: ответ записан…» (`currentQuestionCode` q2), view-тесты |
| там же: `describe` «прогресс по маршруту, скачок при ветвлении» («ветка base», «ветка intensive») | Б-1 | `getProgress` в виде | `questionnaire-engine.test.ts`: «индекс и total считаются по активной ветке (base — 10, intensive — 9)» (E8) |
| там же: «invited Лайкерта: kind likert, inviteText и whyText» | Б-6 | `kind`, тексты пула | `kind` — «likert: kind likert…» (`toMatchObject`), тексты — «invited: тексты приглашения, без вопроса» (V7) |
| там же: «abandoned: статус, без вопроса и без completionText» | Б-6 | `status !== 'completed'` и ранний выход | «completionText в работе не показывается…» (V5), «invited…» (V10) |
| там же: «после ответа шкалой — второй вопрос с прогрессом 2 из 2» | Б-6 | likert-движок после ответа | «ответ шкалой записан кодом балла и ведёт к следующему вопросу» |
| там же: «ключей без значения нет: первый вопрос без ответа…» | Б-6 | форма вида | `toStrictEqual` в «одиночный выбор: верх, тексты пула и вопрос…» не пропускает лишних ключей, в т.ч. `undefined` |
| там же: «вид с ответом, шагом и «Пред.» проходит RespondentViewSchema» | Б-17/Б-8 | вид валиден | `respondentView(): RespondentView` — тип из той же схемы (`tsc`); UC читает выход схемой на каждом вызове |
| там же: «не меняет состояние, не публикует события, не сдвигает updatedAt» | Б-9 («не меняет / событий нет») | вопрос чистый | `respondentView` не обращается к `change`; в мутациях V* вид читается без побочного эффекта |
| там же: «in_progress без текущего вопроса», «текущий вопрос вне пула», «текущий вопрос чужой ветки» | Б-6 (общий `current()`) | дефект записи → исключение | одна проверка `current()`: те же три сценария на `answer` — `describe` «повреждённая запись» (Z) |
| `questionnaire-engine.test.ts`: «все ответы на маршруте — список без изменений» | Б-6 | `retainOnRoute` не меняет | «цепочка: ответы q2 и q3 при q1 = b сняты, порядок остальных прежний» (порядок и состав) (E6) |
| там же: «безусловный вопрос — предыдущий по пулу», «цепочка при q1 = b: перед q4 — q1» | Б-6 | `getPrevious` | «условный вопрос — предыдущий на маршруте, а не в пуле» (E7) |
| `questionnaire.events.test.ts`: «в payload нет telegramId и response; слово owner не используется» | Б-15 | некролог | состав payload — снимок `docs/state` (события) |
| `questionnaire.marks.test.ts`: `test.each` «state/startQuestionnaire/sendLikertInvite/answer/getRespondentView без метки F.sensitive» (5), «событие %s: payload.ownerInfo не помечен» (6) | Б-15, В-1 | отсутствие меток | «поле не помечено» — некролог (D-124); колонка «Метка» снимка показывает наличие |
| там же: «закрытая ветка: questionCode, answeredAt и сам флаг открыты», «открытая ветка (const: false): меток нет» | Б-15 | отсутствие меток у открытых полей | то же |
| `questionnaire.policy.test.ts`: «admin, не респондент» (`isRespondent`), «чужой ментор» (`canAccess`) | Б-6 | роль не различается | `isRespondent` смотрит только `isOf`, `canAccess` — `isRespondent` или `isAdmin`; оставлены «другой пользователь», «чужой не-админ» |
| `questionnaire.state.test.ts`: «ответ с sensitive: true читается, флаг и значения сохранены» | Б-8 | приём закрытой ветки | ветки и метки — `questionnaire.marks.test.ts`: «закрытая ветка: answerCode и answerText помечены sensitive» (мутация S7: `sensitive` не `literal(true)`) |
| `question.test.ts`: «принимает пул с минимальными полями», «принимает пул со всеми необязательными текстами», «отклоняет пул без questions» | Б-8 | приём/обязательность | разбор схемы — платформа |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `questionnaire.ar.test.ts`: «выдаёт первый вопрос, статус in_progress, updatedAt = at, событий нет…» | + `pullEvents() == []` из удалённого «событий не публикует»; убрана проверка `respondentView().question` | слияние с отдельным «событий нет»; вид — свои тесты |
| там же: «из in_progress — QUESTIONNAIRE_NOT_INVITED» (start, decline) | `it.each` 3 → одна строка; убраны `expect(error.kind)`; | Б-21; `kind` — объявление `QuestionnaireErrors` |
| там же: «на completed — QUESTIONNAIRE_NOT_ACTIVE…» | убрана проверка `kind` | Def |
| там же: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS…» (answer), «из completed…» (goBack, keepAnswer), «из abandoned…» (skip) | `it.each` 3 → по одной строке на метод, разные статусы по методам | Б-21: страж самописный, у каждого метода своя копия строки (A1–A4); статусы разнесены, чтобы мутация «страж = конкретный статус» не проходила везде |
| там же: «код не из вариантов — INVALID_ANSWER, флаги простоя и updatedAt не меняются» | 9 строк → одна; вход — состояние с флагами простоя | слияние с удалённым «отклонённый answer не сбрасывает флаги» (мутация «сброс флагов в начале `answer`») |
| там же: «выбор варианта с withText сбрасывает флаги простоя» | имя «выбор и уточнение сбрасывают флаги» → по проверке | Б-16: проверялся только выбор |
| там же: «на последнем вопросе уточнение завершает анкету, шаг снят» | из «…одно событие completed без answers» убраны `not.toHaveProperty('answers')` и `toEqual(events)` | событие `completed` — «единственное событие completed…»; тест остался единственным стражем `delete draft.awaitingClarification` в ветке завершения (C) |
| там же: «на шаге: флаг снят, answerText не пишется, следующий вопрос» | из имени убрано «флаги простоя сброшены» | Б-16: в теле флаги не проверялись |
| там же: «множественный выбор: дубли схлопываются…», «текст: …», «единственное событие completed…» | убраны `not.toHaveProperty('answers')`, `toMatchObject({questionnaireId, respondentId})` | `toEqual` по `make(refOf(…))` уже фиксирует payload целиком |
| там же: «повтор на abandoned — Ok без события…» | убрано имя «(Т3)» | чистка |
| там же: «одиночный choice помеченного вопроса: запись с sensitive: true» | имя: убрано «у непомеченного ключа нет» | Б-16 (в теле не проверялось) |
| там же: needsSweep «false до 3 ч; true на 3 ч; false после приглашения…» | после приглашения `4 ч` → `5 ч` | при `WARN_AFTER_HOURS = 5` тест не падал (x6): вход 4 ч не доходил до границы 5–6 ч |
| `questionnaire.policy.test.ts`: «человек — allowed, системный вызов без человека — denied правилом hasRespondent» | + «человек — allowed»; `toEqual(denied(rule, текст))` → `toMatchObject({ allowed: false, rule })` | без allowed-ветки тест проверял только поведение платформы: мутация `check: () => false` проходила (P7); текст — `denyMessage` Def |
| там же: «другой пользователь — denied», «чужой не-админ — denied», «чужой список — denied» | `it.each` 2/2/1 → один `it` | Б-6: роли не различаются |
| `question.test.ts` | `test.each` (5 строк) → `QuestionnairePoolSchema — пороги длины`: пустой список вопросов, пустой текст вопроса, пустой код вопроса, choice без вариантов | Б-16: «битый вопрос в пуле» ломал сразу три порога, любая мутация одного оставляла тест зелёным (Q2–Q4 «до» падали только от одного из них) |
| `questionnaire.marks.test.ts` | хелперы `open()/closed()` → один `closed()` | остался один тест ветки |
| `questionnaire.events.test.ts` | `completed`: тест оставлен, хелпер `valid` по `likertScores` | порог `minValue(1)`/`maxValue(5)` и `nonEmpty` категории — своя схема `LikertScoreSchema` (Ev1–Ev3) |

## Новые якоря (тесты, названные в «где покрыто»)

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `questionnaire.ar.test.ts`: «из invited — QUESTIONNAIRE_NOT_IN_PROGRESS, состояние и события не меняются» | таблица NOT_IN_PROGRESS у `answer`; `likert`-варианты; «закрытая анкета с неизвестным кодом…»; «второй ответ после завершения…» |
| `questionnaire.ar.test.ts`: «вопрос из пула, но не текущий (впереди) — QUESTION_NOT_CURRENT раньше INVALID_ANSWER, состояние прежнее» | 5 строк QUESTION_NOT_CURRENT; «чужой вопрос с невалидным ответом…» |
| `questionnaire.ar.test.ts`: «текущий вопрос вне маршрута ответов — не молчаливое снятие ответа» | 3 строки `it.each` операций; три теста view «повреждённая запись» |
| `questionnaire.ar.test.ts`: «на последнем вопросе уточнение завершает анкету, шаг снят» | завершение у `skipClarification`, `keepAnswer` |
| `questionnaire.ar.test.ts`: «одиночный выбор: ответ записан, answeredAt = at, следующий вопрос текущий, событий нет» | «промежуточный ответ события не публикует»; «одиночный без withText» |
| `questionnaire.ar.test.ts`: «на первом вопросе — QUESTIONNAIRE_NO_PREVIOUS_QUESTION…» | «цепочкой до первого…», «на первом вопросе с шагом…» |
| `questionnaire.ar.test.ts`: «код не из вариантов — QUESTIONNAIRE_INVALID_ANSWER, флаги простоя и updatedAt не меняются» | строки INVALID_ANSWER; «отклонённый answer… не сбрасывает флаги» |
| `questionnaire.ar.test.ts`: «likert: kind likert, вопрос single, шкала 1–5 в options» | «ответ 6 вне шкалы»; `start` likert |
| `questionnaire.ar.test.ts`: «из in_progress — QUESTIONNAIRE_NOT_INVITED, состояние и события не меняются» (start, decline) | строки `completed`, `abandoned` |
| `questionnaire-engine.test.ts`: «индекс и total считаются по активной ветке…», «цепочка: ответы q2 и q3 при q1 = b сняты…», «условный вопрос — предыдущий на маршруте…» | view-тесты ветвления; «тот же ответ в ветке»; `getPrevious` по пулу |
| `questionnaire.marks.test.ts`: «закрытая ветка: answerCode и answerText помечены sensitive» | `questionnaire.state.test.ts` «ответ с sensitive: true читается» |

## Судьба тестов модуля (по файлам)

| Файл (до) | Тестов до (с развёрнутыми строками) | После | Судьба |
|---|---|---|---|
| `questionnaire.ar.test.ts` | 24 | 89 | слитый файл по методам: принял тесты девяти двойников |
| `questionnaire.ar.answer.test.ts` | 34 | — | удалён, слит в `.ar.test.ts` |
| `questionnaire.ar.back.test.ts` | 11 | — | то же |
| `questionnaire.ar.clarification.test.ts` | 22 | — | то же |
| `questionnaire.ar.idle.test.ts` | 24 | — | то же |
| `questionnaire.ar.keep.test.ts` | 9 | — | то же |
| `questionnaire.ar.likert.test.ts` | 6 | — | то же |
| `questionnaire.ar.reanswer.test.ts` | 8 | — | то же |
| `questionnaire.ar.sensitive.test.ts` | 7 | — | то же |
| `questionnaire.ar.view.test.ts` | 25 | — | то же |
| `questionnaire-engine.test.ts` | 27 | 24 | якорь «движки и утилиты»: 3 дубля удалены |
| `questionnaire.events.test.ts` | 2 | 1 | Б-15 удалён |
| `questionnaire.marks.test.ts` | 16 | 3 (`F.service` ×2, закрытая ветка) | Б-15, В-1 |
| `questionnaire.policy.test.ts` | 13 | 11 | Б-6 (три `it.each` сжаты в `it`) |
| `questionnaire.state.test.ts` | 8 | 7 | якоря сохранены целиком; удалён «ответ с sensitive: true читается» |
| `question.test.ts` | 5 | 4 | Б-16, Б-8 |

Сценарии, которые должны пережить перенос: страж статуса и кода у каждого метода (A1–A4, B1–B4), `proceed` и снятие шага при завершении (C), сброс флагов простоя (M–P, Q), порядок отказов (B1, B2), `isOpen` (E), ветка `abandoned`-повтор (T), `sensitive` в записи (F, G), `kind` в `ref()` (D).

---

# Модуль `peer-review`

## Удалённые и слитые

| Тест (файл: `it`) | Признак | Что защищал | Где покрыто (файл: `it`) / почему не нужно |
|---|---|---|---|
| `review-campaign/uc/get-review-occasions.uc.test.ts` (файл удалён): «запрос пользователя, открытый всем» | Б-7, Б-18 | `type: query`, `callers`, `visible` | объявление: снимок `docs/state/open-school/peer-review/getReviewOccasions.md`; тот же UC — `backend/peer-review/src/review-campaign/uc/get-review-occasions.uc.test.ts` |
| `review/review.marks.test.ts` (файл удалён): `test.each` «state/createReview/getMyReview/ReviewSnapshotSchema: text без метки» (4), «ReviewTextSchema без меток» | Б-15, В-1 | текст отзыва открыт | отсутствие меток — некролог (D-124) |
| `review/review.meaning.test.ts` (файл удалён): «createReview: подпись и подсказка непустые, метки sensitive нет, примера нет» | Б-20, Б-15 | `F.meaning` на `text` | тот же литерал подсказки закреплён формой: `frontend/peer-review/logic/src/write-reviews/review-input.scode.test.ts:265` (`hint: 'Конкретно: …'`); «метки/примера нет» — Б-15 |
| `review/review.state.test.ts` (файл удалён): «три направления «кто о ком» валидны, mentor_mentor — невалидно» | Б-8 | значения своего `picklist` | значения видны в снимке `review.md`; «ментор о менторе исключена типом» |
| там же: «authorOutcome — только 4-значные проекции» | Б-8 | значения `StudentOutcomeSchema` | снимок `review.md`; сырые статусы студента закрывает тип `StudentOutcome` (мутация t2 — добавить значение: падал только удалённый тест) |
| `review-campaign/review-campaign.ar.test.ts`: цикл «subjectOutcome» по 4 исходам и проверка геттеров `scopeId/subjectId/mentorId/subjectOutcome` в «контекст stream_fate…» | Б-6, Б-11 | перенос исхода; однострочные геттеры | `toEqual` по снимку; не-значение по умолчанию — `dropped` в «участники: порядок сохранён; пустой список валиден» (a3); геттеры читают backend: `get-campaign-recipients.uc.test.ts`, `get-my-campaigns.uc.test.ts`, `create-review.uc.test.ts` (проверено мутациями `mentorId`/`scopeId` в `backend/peer-review`: падают 1 и 6 тестов) |
| там же: `expect(REVIEW_WINDOW_DAYS.streamFate).toBe(7)` и вторая проверка «later» в «expiresAt = at + 7 суток» | Б-11, Б-6 | константа ↔ литерал; перенос `at` | оставлено `T0 + 7 * DAY` (a1, a2) |
| там же: `expect(campaign.pullEvents()).toEqual([])` («выдаётся единожды») | Б-9 | `pullEvents` | механизм `Aggregate` |
| там же: `describe` «fateKind и isFor с видом судьбы» — `it.each` «исход %s → вид %s» (4) | Б-11, Б-1 | таблица `FATE_KIND_OF_OUTCOME` | `student-fate.dqs.test.ts`: «forCompleted(%s) → вид completed», «forAbandoned (dropped и never_started) → вид left» — те же 4 исхода через `fateKind()` (мутации a21–a24) |
| там же: «targetIdsFor субъекта» — строка `{ participants: [] }` | Б-6 | `[...[], mentor]` | спред без ветки; оставлена строка с участниками |
| там же: в «соученик и посторонний не авторы окна — адресатов нет» проверка `stranger` | Б-6 | `return []` | одна ветка; роли — «authorRoleOf» |
| там же: «окно открыто — expiresAt = at, окно закрыто на at, daysLeft 0, версия +1» | Б-2, Б-6 | `closeWindow` | поглощён «окно открыто — expiresAt = at, версия +1; createdAt, участники, payload и ключ не меняются; события нет» (снимок целиком, a13); `isExpired`/`daysLeft` — свои тесты |
| там же: «повторное закрытие — без изменений (идемпотентность в Ar)» | Б-6 | ранний выход | «ровно на границе (at = expiresAt)…» (a12, a9) |
| `review-campaign/review-campaign.rules.test.ts`: «кампаний на пару нет — ok» | Б-12 | `some` по пустому | ветка `ok` — «есть «ушёл» — «завершил» той же пары разрешён» |
| там же: «есть «завершил» — «ушёл» той же пары разрешён», «вид один, исход разный: never_started при dropped — ALREADY_EXISTS», «другой скоуп или другой субъект того же вида — не мешает» | Б-1, Б-6 | ключ `isFor` | `review-campaign.ar.test.ts`: «isFor: пара и вид совпали — true; другой вид — false», «isFor: другой скоуп или субъект — false при любом виде» (a18–a20) |
| `review-campaign/review-campaign.policy.test.ts`: «субъект окна — allowed», «посторонний — denied» | Б-6 | роль не различается правилом | правило — `authorRoleOf !== undefined`; роли — `review-campaign.ar.test.ts`: «authorRoleOf…»; оставлены «автор окна (ментор)» и «адресуемый соученик» (b1) |
| `review-campaign/student-fate.dqs.test.ts`: «forCompleted(unfinished) → вид completed» (строка таблицы «исход даёт вид судьбы кампании») | Б-6 | карта вида | `completed_not_passed` уже проверен строкой `not_advanced`; строка `unfinished` в таблице «исход %s → %s» (`forCompleted`) **оставлена** — одна она роняет мутацию c2 (`unfinished` → passed) |
| `review-campaign/campaign-facts.dqs.test.ts`: «ментор: единственный адресат — субъект» (recipientsWithMyReview) | Б-2 | `targetIdsFor(mentor)` | `review-campaign.ar.test.ts`: «targetIdsFor ментора — единственный адресат субъект» (a15) |
| `review/review.ar.test.ts`: проверки геттеров `campaignId/scopeId/authorId/recipientId/direction/authorOutcome/text` в «direction и снимок исхода автора сохраняются; version 0» | Б-11 | однострочные геттеры | `toEqual(stored())` по снимку (r1–r3); геттеры `authorId/recipientId/text` читают backend, остальные четыре — см. «Дыры» |
| там же: «перезапись события не создаёт» | Б-9 («событий нет» отдельным `it`) | `overwrite` без события | слит в «заменяет текст и обновляет updatedAt…; события нет» (r5) |
| `review/review.rules.test.ts`: `it.each` recipientAllowed «%s — ok»: «субъект → ментор», «субъект → соученик» | Б-1 | ветка `includes` | состав адресатов — `targetIdsFor` (Ar); оставлена «ментор → субъект» (r10, r12) |
| там же: «%s — RECIPIENT_NOT_ALLOWED»: «запрет «о себе» (субъект)», «адресат не участник кампании», «ментор о себе» | Б-1, Б-6 | отказ `includes` | оставлена «ментор → соученик» с payload (r10, r11) |
| там же: «автор не автор окна — адресатов нет, любой отказ» | Б-1 | `targetIdsFor` = [] | `review-campaign.ar.test.ts`: «соученик и посторонний не авторы окна — адресатов нет» |
| `review/review.policy.test.ts`: «субъект окна — allowed», «посторонний — denied» | Б-6 | то же, что у кампании | оставлены «автор окна (ментор)» и «адресуемый соученик» (r13) |

## Переписанные

| Тест | Было → стало | Почему |
|---|---|---|
| `review-campaign/review-campaign.ar.test.ts`: «инвариант адресации: %s — Err с причиной, не исключение» | проверялся код и `kind`; → код и `payload` `{ reason, userId }` | мутация «reason subject↔mentor» (a5) оставалась зелёной (0 fail «до»): таблица из трёх строк не различала ветки |
| там же: «участники: порядок сохранён; пустой список валиден» | + `payload.subjectOutcome == 'dropped'` | вместо цикла по 4 исходам: значение, отличное от умолчания (мутация a3) |
| там же: «окно открыто — expiresAt = at, версия +1; … события нет» | объединён из двух | Б-2/Б-6 |
| `review-campaign/review-campaign.rules.test.ts`: «есть кампания того же вида — ALREADY_EXISTS с парой (скоуп, субъект)» | убран `kind`; + `payload` | мутация b3 (поля payload переставлены) была зелёной |
| `review/review.rules.test.ts`: «в момент expiresAt — закрыто (граница включительно), payload с числом» | убран `kind`; вторая проверка (`at = T7 + 60 с`) оставлена | на границе `expiresAt == at`: без второй мутация r8 (`expiresAt: at`) не падает |
| `review/review.ar.test.ts`: «событие created с полным payload» | вход `student_student` → `mentor_student` от ментора | при `direction: 'student_student'` мутация «direction константой» не падала (r4): значение по умолчанию |
| `review/scope-reviews.dqs.test.ts`: «группы по адресатам в порядке первого появления, отзывы по createdAt» | `createdAt` перестроены: порядок групп [MENTOR, BOB] вместо [BOB, MENTOR] | при совпадающих порядках по времени и uuid мутация «сортировать группы по uuid адресата» (s6) проходила |
| `review-campaign/review-campaign.policy.test.ts`, `review/review.policy.test.ts` | `toEqual(allowed)`/`decision.allowed` → `toMatchObject({ allowed: false, rule })` | текст — `denyMessage` Def |

## Новые якоря

| Тест (файл: `it`) | На кого ссылается |
|---|---|
| `review-campaign/student-fate.dqs.test.ts`: «forCompleted(%s) → вид completed» (advanced, not_advanced, unfinished), «forAbandoned (dropped и never_started) → вид left» | `review-campaign.ar.test.ts` `it.each` «исход %s → вид %s» |
| `review-campaign/review-campaign.ar.test.ts`: «isFor: пара и вид совпали…», «isFor: другой скоуп или субъект…» | три строки `rules.unique` |
| `review-campaign/review-campaign.ar.test.ts`: «targetIdsFor ментора…», «authorRoleOf…» | `campaign-facts.dqs.test.ts`; `review.rules.test.ts` строки recipientAllowed |

## Судьба тестов модуля (по файлам)

| Файл (до) | Тестов до (развёрнуто) | После | Судьба |
|---|---|---|---|
| `review-campaign/review-campaign.ar.test.ts` | 25 | 19 | Б-6, Б-11, `fateKind` → `student-fate.dqs` |
| `review-campaign/review-campaign.policy.test.ts` | 4 | 2 | Б-6 |
| `review-campaign/review-campaign.rules.test.ts` | 6 | 2 | Б-12, Б-1, Б-6 |
| `review-campaign/review-campaign.state.test.ts` | 1 | 1 | якорь «форма», не тронут (строки «пустой participants», «exit» — Б-8, оставлены ради якоря) |
| `review-campaign/student-fate.dqs.test.ts` | 11 | 10 | якорь согласия видов; удалена строка «forCompleted(unfinished) → вид completed» из второй таблицы (первая таблица исходов оставлена с тремя строками: c2) |
| `review-campaign/campaign-facts.dqs.test.ts` | 5 | 4 | Б-2 |
| `review-campaign/uc/get-review-occasions.uc.test.ts` | 1 | — | Б-7, Б-18 |
| `review/review.ar.test.ts` | 5 | 4 | Б-11, Б-9 |
| `review/review.rules.test.ts` | 10 | 4 | Б-1, Б-6 |
| `review/review.policy.test.ts` | 4 | 2 | Б-6 |
| `review/review-draft.dqs.test.ts` | 3 | 3 | оставлены: три ветки `of()` (r14–r17) |
| `review/scope-reviews.dqs.test.ts` | 3 | 3 | оставлены; вход переработан (s6) |
| `review/review.marks.test.ts`, `review.meaning.test.ts`, `review.state.test.ts` | 5 + 1 + 2 | — | Б-15, Б-20, Б-8 |

---

## Дыры, дубли вне границ, сомнения

**Дыры (долг заводит оркестратор):**
1. `questionnaire`: `QuestionnaireAr.likertScores` — ветки `question === undefined → continue`, `!Number.isFinite(score) → continue`, `.filter(weight > 0)` (вес 0) не покрыты (мутации: 0 fail «до» и «после»). Первые две недостижимы при схеме пула; `weight: 0` допускается `LikertMappingSchema` (`v.number()`), но тогда `score` = NaN и `v.parse` бросает.
2. `questionnaire`: `needsSweep` — ранний выход `invited → false` на 4–8 ч не покрыт (мутация: 0 fail).
3. `questionnaire`: движок — `validate`: дубль `answerCode` в вопросе (E14: 0 fail «до» и «после») и «Ошибка валидации вопроса #N»; `any-of` по нескольким `answerCodes` самого условия (`some` против `every` — E3: 0 fail): в тестах условие всегда с одним кодом; `getPrevious` бросает на коде вне маршрута, достижимо только из движка (из Ar раньше бросает `current()`) — теста нет.
4. `peer-review`: `CampaignFactsDqs.myFacts` для не автора окна — `undefined` (d3: 0 fail).
5. `peer-review`: пороги `ReviewTextSchema` (`minLength`/`maxLength`) в домене не проверяются (t1: 0 fail); проверены в `backend/peer-review/src/review/uc/create-review.uc.test.ts:143–159`. По Б-18 владелец — домен, перенос тестов — вне границ шага.
6. Дыра снимка: `F.service` у `warnedAt`/`continueInvitedAt` и ветки `variant` закрытого ответа (`answerCode`/`answerText` `sensitive`) — оставлены `questionnaire.marks.test.ts`: «state: %s — service во всех ветвях, где оно есть» (S2), «закрытая ветка: answerCode и answerText помечены sensitive» (S3, S4).

**Не может упасть / избыточный код:**
- `ReviewCampaignAr.daysLeft`: `Math.max(1, Math.ceil(...))` — после `isExpired` остаток > 0, `ceil` ≥ 1 (a11: 0 fail «до» и «после»).

**Б-13-кандидаты (прод-код не менял — это члены класса, не экспорты):** геттеры `ReviewAr.campaignId`, `scopeId`, `direction`, `authorOutcome` не читаются нигде, кроме удалённых проверок (`tsc` с переименованием: ошибки только у `text`, `authorId`, `recipientId`).

**Дубли вне границ:**
- `backend/questionnaire/src/questionnaire/uc/{answer,go-back,skip-clarification,keep-answer}.uc.test.ts` — `NOT_IN_PROGRESS` по два вхождения: проверить как Б-1 с «из … — QUESTIONNAIRE_NOT_IN_PROGRESS» Ar.
- `backend/peer-review/src/review/uc/create-review.uc.test.ts:143–159` — пороги `ReviewTextSchema` (Б-18 против домена).

**Сомнения:**
1. `questionnaire.state.test.ts` `describe` «числовая запись и ветки kind»: строки «принимает числовую запись…» и «запись с шагом уточнения…» — Б-8 (приём валидной записи); оставлены целиком, потому что `describe` — якорь (`summary.md` § «Якоря», Ф3 `questionnaire.json-repo`). Альтернатива: после снятия якоря в Ф3 удалить обе строки (выигрыш — два теста без защиты; цена — ссылка в архиве Ф3).
2. `QuestionnaireAr.start` сбрасывает `warnedAt`/`continueInvitedAt` у `invited`-анкеты, но у `invited` флаги не ставятся (`sweepIdle` возвращает `ok` раньше): состояние недостижимо. Тест «приглашение с флагами простоя: запуск сбрасывает оба флага» оставлен, потому что мутация M его роняет. Альтернатива: убрать `delete` из `start` и тест (правка прод-кода), выигрыш — нет мёртвой защиты.
3. Слитый `questionnaire.ar.test.ts` — 1298 строк (87 `it`) после автоформата; предписание «слить» выполнено. Альтернатива: файлы по методам `questionnaire.ar.<метод>.test.ts` остались бы Б-5, но читаются легче; решение оркестратора.
4. «Текст из одних пробелов принимается» и «уточнение принимается как есть: без trim и без предела длины» оставлены: это отрицательные требования («без trim»), но мутация `trim` их роняет. Если требования нет — Б-15.
5. `hasRespondent` — правило `check: () => true`: единственная значимая ветка — отказ платформы при `subject === undefined` (Б-9). Оставил с веткой «человек — allowed», иначе тест не отличал правило от пустого. Альтернатива: удалить правило из `Def` и обойтись `callers`/вызовом `UseCaseDef` (правка прод-кода).

## Проверки

- `CI=true bun test platform/domain/src/questionnaire` — 139 pass, 0 fail (до: 241); `…/peer-review` — 54 pass, 0 fail (до: 86); `CI=true bun test platform/domain` — 1838 pass, 0 fail (включая правки соседних агентов); `CI=true bun test backend/questionnaire backend/peer-review` — 201 pass, 0 fail.
- `bunx biome check --write` → `bunx biome check platform/domain/src/questionnaire platform/domain/src/peer-review` — без ошибок (одно предупреждение «unused import» в прод-файле UC, не мой); `bunx tsc --noEmit -p platform/domain` — код 0.
- `git diff` по прод-файлам модулей — пуст (кроме тестового `questionnaire.fixture.ts`); `bun run check` не запускал (по брифу).
- Мутации прод-кода. «До» — HEAD, «после» — рабочее дерево; число упавших `it`:

| Буква | Мутация | До | После |
|---|---|---|---|
| A1–A4 | нет стража `status !== 'in_progress'` в `answer` / `goBack` / `skipClarification` / `keepAnswer` | 8 / 3 / 3 / 3 | 1 / 1 / 1 / 1 |
| B1–B4 | нет стража `questionCode !== code` в тех же методах | 8 / 2 / 1 / 1 | 2 / 1 / 1 / 1 |
| C | у `proceed` в ветке завершения нет `delete awaitingClarification` | 1 | 1 |
| D | `ref()`: `kind` константой `standard` | 4 | 2 |
| E | `isOpen` без `invited` | 1 | 1 |
| F | `entry()` не переносит `sensitive` | 6 | 3 |
| G | `clarify` пересобирает запись без `sensitive` | 1 | 1 |
| H | `withEntry`: слияние вместо замены записи | 1 | 1 |
| I | `retainOnRoute` не вызывается из `answer` | 1 | 1 |
| J | `needsClarification` всегда false | 6 | 4 |
| K | `needsClarification` смотрит только первый код | 1 | 1 |
| L | дубли множественного не схлопываются | 1 | 1 |
| M, N, O, P | нет `delete` флагов в `start` / `goBack` / `answer` (шаг) / `proceed` | 1 / 1 / 1 / 3 | 1 / 1 / 1 / 2 |
| Q | `lastActivityAt` от флагов | 5 | 2 |
| R | `sweepIdle`: warn-проверка раньше abandon | 1 | 1 |
| S | `sweepIdle` у `invited` проходит ступени | 1 | 1 |
| T | `abandon` на `abandoned` без раннего выхода | 1 | 1 |
| U | `decline`: причина события `by_user` | 2 | 1 |
| V–Y | нет проверки `CLARIFICATION_NOT_PENDING` / шага в `keep` / наличия ответа в `keep` / `NO_PREVIOUS_QUESTION` | 1 / 1 / 1 / 2 | 1 / 1 / 1 / 1 |
| Z | `current()` без проверки прогресса | 3 | 1 |
| T1–T4 | `start` / `decline` / `abandon` / `complete` в обход `transition` | — | 7 / 2 / 7 / 3 |
| x6 | `WARN_AFTER_HOURS = 5` | 1 | 0 → 1 после правки входа (4 ч → 5 ч) |
| x3–x5, x7–x10 | пороги и границы `sweepIdle`/`needsSweep` | 1–4 | 1–3 |
| x11, x12 | `clarify`: пустая строка / не строка допустимы | 1 / 2 | 1 / 1 |
| x13–x17 | `likertScores`: деление на вес, ключ группы, вес, `likertScores: []`, `sensitive` в `toChoiceQuestion` | 1–3 | 1–2 |
| V1–V10 (view) | `hasPrevious`, `clarifying`, `answer.codes`, `withText`, `completionText`, `inviteText`, `kind`, `answer.text`, статус | 1–5 | 1–3 |
| P1–P6 | `QuestionnairePolicy`: инверсия правил, `anyOf` без `isAdmin`/`isSelf` | 1–7 | 1–6 |
| P7 | `hasRespondent`: `check: () => false` | 0 | 0 → 1 после правки теста |
| E1–E16 | движок: `any-of` первый/последний код, `>=`→`>`, `route`, `retainOnRoute`, `getPrevious` по пулу, `getProgress`, схемы text/multiple, дубль `questionCode`, text с `answers`, `condition` | 1–6 | 1–4 (E3, E14 — дыры) |
| S1–S7 | state: пул `standard`, `F.service`, `F.sensitive`, открытая ветка, `awaitingClarification`, `literal(true)` | 1–85 | 1–45 |
| Ev1–Ev3 | `LikertScoreSchema`: `maxValue`/`minValue`/`nonEmpty` | 1 | 1 |
| Q1–Q4 | `QuestionnairePoolSchema`: `minLength` вопросов/вариантов, `nonEmpty` текста/кода | 1 | 1 |
| a1–a4 | `peer-review`: окно 6 суток, `Date.now`, исход константой, ментор ← субъект | 2 / 2 / 1 / 1 | 2 / 2 / 1 / 1 |
| a5 | `addressingViolation`: `reason` subject↔mentor | 0 | 1 |
| a6–a8 | нет проверки дубля / ментора / `mentorId` в `restore` | 2 / 2 / 1 | 2 / 2 / 1 |
| a9–a13 | `isExpired` `>`, `daysLeft` floor / без `max(1)`, `closeWindow` без раннего выхода / без записи `expiresAt` | 5 / 1 / 0 / 2 / 3 | 4 / 1 / 0 / 1 / 1 |
| a14–a20 | `authorRoleOf` без ментора, `targetIdsFor` ×3, `isFor` без скоупа / субъекта / вида | 7 / 4 / 3 / 1 / 2 / 2 / 3 | 6 / 3 / 3 / 1 / 1 / 1 / 2 |
| a21–a24 | `FATE_KIND_OF_OUTCOME` перепутан ×4 | 3–4 | 1–3 |
| a25, a27 | геттеры `mentorId`, `scopeId` → `subjectId` | 1 | 0 (домен); backend: 1 и 6 падений |
| b1–b4 | `isWindowAuthor` инверсия; `rules.unique` инверсия / payload / без вида | 4 / 6 / 0 / 2 | 2 / 2 / 1 / 1 |
| c1–c7 | `StudentFateDqs`: исход, `unfinished`, фильтры, `?.`, участники | 1–2 | 1 |
| d1–d6 | `CampaignFactsDqs`: фильтр автора, `at`, K, `hasMyReview` | 1–2 (d3 — 0) | 1–2 (d3 — 0, дыра) |
| r1–r5 | `ReviewAr.create` (direction / outcome / ветка / payload события) и `overwrite` | 1 / 1 / 1 / 0 / 1 | 1 / 1 / 1 / 1 / 1 |
| r7–r17 | `ReviewRules`, `ReviewPolicy`, `ReviewDraftDqs` | 1–8 | 1–2 |
| s1, s2, s4–s6 | `ScopeReviewsDqs`: сортировка, tiebreak, `authorOutcome`, группы | 1 / 1 / 1 / 2 / 0 | 1 / 1 / 1 / 2 / 1 |
| t3, t4 | `ReviewCampaignState`: контекст `stream_ended`, участники объектами | 1 | 1 |

Уроки для Ф5–Ф8 — см. ниже.

## Уроки

1. **Автор может оставить значение по умолчанию там, где значение только переносится.** Три раза в этом шаге мутация «константа» проходила: `direction` события (`student_student`), порядок групп (uuid совпадал со временем), `reason` в payload отказа. Правило выбора входа — в брифе (урок 4) есть для строки `it.each`; нужно и для входа единственного теста: «значение, которое код только переносит, — не умолчание фикстуры».
2. **Страж из четырёх копий — четыре строки, не одна.** `if (status !== 'in_progress') return NOT_IN_PROGRESS.err()` написан в `answer`, `goBack`, `skipClarification`, `keepAnswer` отдельно; «один отказ на мутирующий метод» здесь — по одной строке на метод, а таблица статусов в каждом методе — Б-21. Статусы строк разнесены.
3. **Тест, который «слабее заявленного», находится мутацией, а не чтением.** `hasRespondent` («без субъекта — denied») и «битый вопрос в пуле» проходили при любой мутации своей ветки.
4. **Слияние файлов-двойников ловит дубль только после слияния.** Девять файлов одного агрегата содержали 4–5 копий одного `proceed`/`current()` в разных обёртках; видно только в одном файле по методам.
