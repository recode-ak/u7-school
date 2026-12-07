# Бриф среза: questionnaire / Ф2 «Домен анкеты — новый контракт» (ФР-1, ФР-2, Р-5, Р-9)

> Черновик — `dmg-tech-lead` (Sonnet `high`, 2026-12-07); приёмка — оркестратор (Opus), 2026-12-07: принят без доработки, рекомендации решений 1–10 приняты, расхождения 1–4 и 6 внесены в spec. Режим фазы — «Стандарт». Рабочая копия `/home/nur/dev/kalki/u7-school-questionnaire`, ветка `questionnaire-redesign`. [Spec](../spec.md), [план](../plan.md), [вывод спайка Ф1](./f1-question-form-spike.md#вывод-спайка).

## Расхождения spec и плана с кодом (внесены в spec)

1. **`view()` занят базой.** ФР-1, Р-11 и спайк писали «`view()` даёт текущий вопрос…», но `Aggregate.view()` — состояние наружу (D-44, DOM-17, `node_modules/dmg-core/src/domain/aggregate/aggregate.ts:146`). Его читают как state: `backend/questionnaire/src/questionnaire/uc/get-questionnaire.uc.ts:39`, `get-questionnaires-by-user.uc.ts:40`, `questionnaire-uc.fixture.ts:158,168,175`; e2e и миры — `runners/u7-bot/tests/worlds/types.ts:70,253`, `wish-questionnaire.e2e.test.ts:137` (`QuestionnaireView`). Решение 1: `respondentView()` / UC `getRespondentView`.
2. **`visible: true` в Ф2 не ставится:** UI-11 (`dmg-ui/docs/reference/rules.md:38`) — UC с `visible: true` без входящего `reads`/`invokes` даёт красный `arch:check`; по agents.md § 5 `visible` ставится в фазе экрана-потребителя. Перечень — решение 6.
3. **Ошибок ответа две:** `INVALID_ANSWER` (содержимое ответа, заменяет `CHOICE_EXPECTED` + `EMPTY_ANSWER_CODE`) и `QUESTION_NOT_CURRENT` (вид `conflict`: экран на конфликт перечитывает, на валидацию — ошибка поля). Закрытая анкета — существующая `NOT_IN_PROGRESS`.
4. **Р-9 в Ф2 — частично.** `draftAnswers` остаётся обязательным в схеме до Ф4 (старый путь живёт, решение 5). Тест Ф2: запись с непустым `draftAnswers` обоих видов читается, `respondentView()` черновик игнорирует, `answer` поверх неё работает, результат читается заново. «Ключ ушёл при записи» — Ф4.
5. **Фикстуры пусты:** `data/fixtures/questionnaires/questionnaires.json` — 0 записей. Запись с `draftAnswers` — синтетическая, внутри теста (временный каталог), `data/fixtures` не править.
6. **`startByInvite` возвращает старый экран** (`uc/start-by-invite.uc.ts:25`, `QuestionnaireActionResponse`); старая сторис вывод не читает (`invite.story.ts:121-124`). Решение 8.
7. **Тесты состава:** в Ф2 красными станут только `platform/domain/src/questionnaire/questionnaire.module.test.ts` и два теста `backend/wish` (стабы `StartQuestionnaire` с `ok({})`). Остальные из перечня плана не падают (раздел «Сохраняемое поведение»).

## Границы

Пишется:
- `platform/domain/src/questionnaire/**`;
- `platform/domain/src/wish/wish/uc/create-course-wish.uc.ts` (только выход и описание);
- `backend/questionnaire/src/**`;
- `backend/wish/src/wish/uc/create-course-wish.uc.ts` и его тесты, `backend/wish/src/wish.module.test.ts` (стаб).

Не трогать (в том числе тестами):
- `runners/**`, `frontend/**`, `platform/ui/**`, `scripts/**`, `data/**`;
- пулы `platform/domain/src/wish/wish/pools/*.json` (тексты — Ф4, Р-6);
- события и их payload (`started`, `invited`, `completed`, `abandoned`, `abandonWarning`, `continueInvite`);
- ER `confirm-wish`/`abandon-wish`, `QuestionnairePolicy` (правила остаются), `QuestionnaireEngine`, `QuestionnaireJsonRepo`, Job (код);
- старый контракт: `handleAction`, `getCurrent`, `screen()`, `QuestionnaireScreen`, `toggleDraftAnswer`, `draftAnswers`, `NEXT_BUTTON_PREFIX`, `CHOICE_EXPECTED`, `EMPTY_ANSWER_CODE`, типы `*Response` — живут до Ф4. Старые сторис `runners/u7-bot/src/controllers/questionnaire/**` и e2e работают без правок.

Новых `dependsOn` нет. Правки `dmg-core`/`dmg-ui` нет.

## Решения брифа

1. **Чтение — новый ответ, не `view()`.**
   - `view()` не переопределяется (расхождение 1).
   - Новый метод Ar `respondentView(): RespondentView` — ответ «под сценарий» (D-72), собирается явно из движка и пула.
   - Новый query UC `getRespondentView` (замена `getCurrent` после Ф4). `getQuestionnaire` не меняется.
   - Отвергнуто: (а) переопределить `view()` — ломает перечисленное, правка вне границ; (б) изменить выход `getQuestionnaire` — потеря `answers` у единственного чтения одной анкеты.
   - Имена `respondentView`, `RespondentView`, `getRespondentView` — нужны red; автор вправе заменить при конфликте с naming-ревью, красные тесты тогда правятся механически.
2. **Форма `RespondentView`** — плоская, `data` экрана; все поля с `v.description` (MAN-02).
   - Верх: `questionnaireId`, `kind` (`standard|likert`), `status` (`QuestionnaireStatus`).
   - Тексты пула (необязательные, без ключа, если не заданы): `inviteText`, `whyText`, `cancelWarning` — всегда; `completionText` — только при `status: completed`.
   - `question` (только при `in_progress`): `{ code, kind: 'single'|'multiple'|'text', text, options: [{ code, label }], index, total }`; у текста `options: []`. `multiple` дан видом `kind === 'multiple'`, булева поля нет.
   - `kind` анкеты и `question.kind` — разные уровни; имя вопросного закреплено спайком (`data.question.kind`).
   - Нет `answers`, `ownerInfo`, `draftAnswers`, `currentQuestionCode`.
   - `index`/`total` — `engine.getProgress(code, answers)`; `undefined` для текущего вопроса — дефект записи (исключение, как `currentQuestionCode()`).
   - Лайкерт: варианты — `LIKERT_SCALE` через `toChoiceQuestion`, `kind: 'single'`; у `invited` вопроса нет, есть `inviteText` и `whyText`.
   - Схемы — в `questionnaire.types.ts` рядом со старыми (Ф4 удалит старые); сборка — приватно в Ar или маленьким классом рядом (по образцу `questionnaire-screen.ts`), на усмотрение автора.
3. **`answer` — ответ на текущий вопрос.**
   - Вход: `questionnaireId`, `questionCode` (непустая строка, обязателен), `answer: F.sensitive(union(string, array(string)))` — код, массив кодов или текст; ровно то, что принимает `engine.buildValidationSchema`. Запасной вход (если `union` не пройдёт MAN-03 или поля действий `dmg-ui` в Ф3) — два необязательных поля `codes`/`text`.
   - Выход `{}`: экран перечитывает `getRespondentView`.
   - Метод Ar: `answer(at, { questionCode, answer }): Result<void, AnswerError>` (`NOT_IN_PROGRESS | QUESTION_NOT_CURRENT | INVALID_ANSWER`). Порядок проверок:
     1. статус `in_progress`, иначе `NOT_IN_PROGRESS` (`invited`, `completed`, `abandoned`);
     2. `questionCode === currentQuestionCode`, иначе `QUESTION_NOT_CURRENT` (и код не из пула — до `buildValidationSchema`, который на неизвестном коде бросает);
     3. множественный — дубли схлопываются с сохранением порядка; затем `safeParse(engine.buildValidationSchema(code), answer)`, иначе `INVALID_ANSWER`.
   - Запись — как в старом `submit`: `AnswerVo` (текст: `answerCode: 'text'` + `answerText`; множественный: `answerCode = codes.join(',')` для условий any-of), `getNextQuestion`, затем `change` или `transition('complete')`, `completed` с `likertScores` у Лайкерта — прежним `completedEvent`.
   - `draftAnswers` не читается и не пишется. Флаги простоя (`warnedAt`, `continueInvitedAt`) сбрасываются только принятым ответом, в той же мутации; отклонённый вызов состояние не меняет (в старом пути активностью считался любой вызов — изменение осознанное: устаревшее нажатие нового UI до UC не доходит).
   - Policy — `QuestionnairePolicy.rules.isRespondent`: чужие ответы писать нельзя, администратору тоже. `getRespondentView`, `abandon` и прочие — `canAccess`.
   - Пробельный текст и длина текста — как сейчас (движок не меняется); предел длины — вопрос аудитору Ф5.
4. **Ошибки (ERR-04, префикс `QUESTIONNAIRE_`):**
   - `INVALID_ANSWER` — `validation`; label «Ответ не подходит к вопросу»; description: код не из вариантов, пустой выбор, пустой текст или не тот вид ответа; без payload (ответ — sensitive).
   - `QUESTION_NOT_CURRENT` — `conflict`; label «Вопрос не текущий»; description: отвечать можно только на текущий вопрос, ответ на закрытый или чужой не записывается.
   - `CHOICE_EXPECTED`, `EMPTY_ANSWER_CODE` — до Ф4.
5. **Старый и новый путь в Ar.**
   - Общее: `answers`, `currentQuestionCode`, `status`, `completedAt`, события. Старый путь дополнительно держит `draftAnswers` и `screen()`; новый — `answer` и `respondentView`, черновика не касается.
   - Схема state не меняется: `draftAnswers` обязателен, `createStandard`/`createLikert` кладут `{}`.
   - Общий шаг записи ответа (сборка `AnswerVo`, следующий вопрос или завершение) автор вправе вынести в приватный метод для обоих путей; условие — старые тесты `.answers.`/`.idle.` зелёные без правок. Иначе — временный дубль до Ф4.
   - Анкета, начатая старым путём с непустым черновиком, и `answer` на ней: черновик остаётся мёртвым грузом до Ф4 (в проде в работе 0).
6. **`visible` в Ф2 не ставится, `arch:check` зелёный.** Для брифа Ф3 (`visible: true` вместе с экранами): `getRespondentView`, `answer`, `abandon`, `startByInvite`, `declineInvite`. Для Ф4: `getQuestionnairesByUser` («Продолжить анкету»). Без `visible`: `startQuestionnaire`, `sendLikertInvite`, `getQuestionnaire`, `handleAction`/`getCurrent` (удаляются). `createCourseWish` уже `visible: true`.
7. **`startQuestionnaire` → `{ questionnaireId }`** (Р-5): `uuid` созданной анкеты. **`createCourseWish`** → `{ outcome, questionnaireId? }`: id необязательный (`F.uuid('анкеты')`, описание «нет — желание зафиксировано сразу»), берётся из ответа `startQuestionnaire`; `outcome` — `wish.outcome()`. Отвергнуто `v.variant('outcome', …)`: UC ветвился бы, `wish.outcome()` остался бы без вызывающего; простые типы.
8. **`startByInvite` → `{}`** (было — старый `screen()`): старая сторис вывод не читает, экран Ф3 перечитает `getRespondentView`; Ф4 не меняет контракт второй раз.
9. **Job** — код и тесты без изменений: `kinds: ['standard']` (`backend/questionnaire/src/questionnaire/job/sweep-abandoned-questionnaires.job.ts:34`), ступени 3/6/9 ч, `ar.sweepIdle` и `needsSweep` — прежние.
10. **Роли:** `dmg-domain-author` — домен и Def `wish`; затем `dmg-api-author` — `backend/questionnaire` и `backend/wish` (границы ролей, agents.md § 1).

## Шаги

1. **`dmg-test-designer`** (Sonnet `high`) — red до реализации. Новые файлы:
   - `platform/domain/src/questionnaire/questionnaire/questionnaire.ar.answer.test.ts` — `answer`;
   - `…/questionnaire.ar.view.test.ts` — `respondentView`;
   - `backend/questionnaire/src/questionnaire/uc/answer.uc.test.ts`, `get-respondent-view.uc.test.ts`.
   Правки существующих — «Судьба тестов». Старые `.answers.`, `.ar.test.ts`, `handle-action.uc.test.ts`, `get-current.uc.test.ts` не править. Фикстуры — `questionnaire.fixture.ts` (`simplePool`, `mixedPool`, `likertPool`, `stored`) и `questionnaire-uc.fixture.ts`; для скачка M — пул-миниатюра из `questionnaire-engine.test.ts:236-330`, вынести в фикстуру. Red падают по существу (нет метода, UC, ошибки), не опечаткой.
2. **`dmg-domain-author`** (Sonnet) — заготовки UC `bun run gen uc …` (без `--write` — dry-run), ошибки, типы, Ar, `contract.ts`/`questionnaire.module.ts`, Def `create-course-wish.uc.ts`, `start-questionnaire.uc.ts`, `start-by-invite.uc.ts`. Старый код не удалять. Доменные тесты зелёные.
3. **`dmg-api-author`** (Sonnet) — реализации в `backend/questionnaire` (`answer`, `getRespondentView`, правки `start-questionnaire`, `start-by-invite`, карта в `questionnaire.module.ts`) и `backend/wish` (`create-course-wish.uc.ts`). UC техничны: загрузить → Ar → `uow.register` (API-01).
4. **Оркестратор** — `scripts/agent-gate.ts`, `git diff --numstat`, grep-критерии, `bun run check`.
5. **`dmg-data-keeper`** — вердикт: (а) чтение записей обоих видов с непустым `draftAnswers` — тест (в `data/fixtures` записей нет); (б) `answer` пишет `answers` в прежнем формате (`answerCode` через запятую у множественного, `answerText` у текста) — условия `getNextQuestion` и `likertScores` читают его как раньше; (в) события `started`/`completed`/`abandoned` — тот же payload, ER `confirm-wish`/`abandon-wish` не затронуты; (г) `QuestionnaireJsonRepo.write` переписывает файл целиком — первая запись после выкатки меняет все записи (прод: 88, черновиков нет).
6. **Ревью** — Opus `high`: имена и форма `RespondentView`; `isRespondent`; `answer` и `respondentView` не касаются `draftAnswers`; старый путь прежний; `visible` нигде не поставлен; пары контракт ↔ реализация; MAN-02 на новых схемах; удаления тестов — по таблице.

## Было → станет

### Домен `platform/domain/src/questionnaire/`

| Файл | Было | Станет |
|---|---|---|
| `questionnaire/questionnaire.ar.ts` | `handleAction`, `screen()`, `submit`, `toggleDraftAnswer`; `view()` — база | + `answer(at, {questionCode, answer})`, + `respondentView()`; типы `QuestionnaireAnswer`, `AnswerError`; старое остаётся |
| `questionnaire/questionnaire.errors.ts` | 6 ошибок | + `INVALID_ANSWER`, + `QUESTION_NOT_CURRENT` |
| `questionnaire/questionnaire.types.ts` | старые `*Response` и схемы | + `RespondentQuestionSchema`, `RespondentViewSchema`, типы |
| `questionnaire/uc/answer.uc.ts` | нет | `AnswerUcDef` (`command`, `callers: ['user']`, `policy: isRespondent`, `errors: [NOT_FOUND, NOT_IN_PROGRESS, QUESTION_NOT_CURRENT, INVALID_ANSWER]`, `emits: [completed]`) |
| `questionnaire/uc/get-respondent-view.uc.ts` | нет | `GetRespondentViewUcDef` (`query`, `callers: ['user']`, `policy: canAccess`, `errors: [NOT_FOUND]`, выход `RespondentViewSchema`) |
| `questionnaire/uc/start-questionnaire.uc.ts` | выход `{}` | выход `{ questionnaireId }` |
| `questionnaire/uc/start-by-invite.uc.ts` | выход `QuestionnaireActionResponseSchema` | выход `{}`; «возвращает первый вопрос» из описания убрать |
| `contract.ts` | 9 UC | + `AnswerUcDef`, `GetRespondentViewUcDef`, `RespondentView` и схемы; шапка — 11 UC |
| `questionnaire.module.ts` | 9 UC | + 2 UC |
| `platform/domain/src/wish/wish/uc/create-course-wish.uc.ts` | выход `{ outcome }` | выход `{ outcome, questionnaireId? }`, описание |

### Прикладной слой

| Файл | Станет |
|---|---|
| `backend/questionnaire/src/questionnaire/uc/answer.uc.ts` | `AnswerUc`: `load` по `questionnaireId`, `ar.answer(this.now(), …)`, `uow.register`, `ok({})` |
| `…/uc/get-respondent-view.uc.ts` | `ok(questionnaire.respondentView())` |
| `…/uc/start-questionnaire.uc.ts` | `ok({ questionnaireId: created.value.uuid })` |
| `…/uc/start-by-invite.uc.ts` | `ok({})`, без `screen()` |
| `backend/questionnaire/src/questionnaire.module.ts` | + 2 UC в карте |
| `backend/wish/src/wish/uc/create-course-wish.uc.ts` | `questionnaireId` из ответа `call(StartQuestionnaireUcDef)` — в выход |

Репозиторий, Job, `infra/` — без изменений.

## Судьба тестов (TST-08, модуль пересмотрен целиком)

Старый путь живёт до Ф4, его тесты не трогаем; новое поведение — новыми файлами. Сценарии старых тестов переезжают уже сейчас, чтобы Ф4 удаляла без потерь.

### Домен

| Тест | Ф2 | Что защищал → где покрыто (к Ф4) |
|---|---|---|
| `questionnaire.ar.answers.test.ts` (35 тестов `handleAction`) | остаётся | Ф4 удаляет. Одиночный, текст, завершение, `completed` без `answers`, множественный массивом, прогресс → `.ar.answer.` + `.ar.view.`; тоггл черновика, `wait_next`, `nextButton`, `stale_answer`/`stale_button`/`empty_selection`, «чужой код кнопки Далее», `CHOICE_EXPECTED`, `EMPTY_ANSWER_CODE` — отменённое поведение (замена — `QUESTION_NOT_CURRENT`, `INVALID_ANSWER`); «повреждённая запись ×2» → `.answer.`/`.view.` |
| `questionnaire.ar.idle.test.ts` | остаётся; + принятый `answer` сбрасывает оба флага и сдвигает `updatedAt`; отклонённый не меняет ничего | «`handleAction` сбрасывает…» (стр. 166) — Ф4; «stale сбрасывает флаги» — отменено, обратное закреплено новым тестом |
| `questionnaire.ar.likert.test.ts` | остаётся; + Лайкерт через `answer`: баллы, веса (5·0.75 + 1·1.25 → 2.5), `completed` с `likertScores` без `answers` | «LikertQuestion → choice, пять вариантов» (стр. 92) → `.view.` (шкала в `options`) |
| `questionnaire.ar.test.ts` | остаётся; `screen()`-тесты (стр. 92–130) — Ф4 | → `.view.` (приглашение с текстами, `in_progress` с прогрессом) |
| `questionnaire.sensitive.test.ts` | + строка `answer: вход answer`; `handleAction.value`, `draftAnswers` — до Ф4 | — |
| `questionnaire.state.test.ts` | + Р-9 (запись с непустым `draftAnswers`, оба вида) | кандидат на удаление (решает designer): «даты и фолбэки» (стр. 41–83) — `BaseEntityFields` фреймворка (TST-09), дубль `questionnaire.json-repo.test.ts:131`; «отклоняет вопросы другого вида» (стр. 100–108) остаются |
| `questionnaire-engine.test.ts` | без изменений | прыжок M закреплён (`getProgress`, стр. 359–383); в `.view.` — сквозной «7 из 8 → 8 из 10 / 8 из 9» через `answer` |
| `questionnaire.events.test.ts`, `questionnaire.policy.test.ts`, `question.test.ts`, `job/sweep-abandoned-questionnaires.job.test.ts` | без изменений | — |
| `questionnaire-screen.test.ts` | остаётся | Ф4 — удаляется с классом (TST-09) |
| `questionnaire.module.test.ts` | + `answer`, `getRespondentView` (11 UC) | в Ф4 — −`handleAction`, −`getCurrent` |

### Прикладной слой

| Тест | Ф2 |
|---|---|
| `uc/answer.uc.test.ts` (новый) | ответ пишется; последний — `completed` в событиях; `NOT_FOUND`, `NOT_IN_PROGRESS` (`completed`, `abandoned`), `QUESTION_NOT_CURRENT`, `INVALID_ANSWER` — с кодом, ничего не записано и не опубликовано (TST-03); чужой респондент и администратор → `ACCESS_DENIED` без записи (TST-02) |
| `uc/get-respondent-view.uc.test.ts` (новый) | форма для `in_progress`; администратор читает; чужой → `ACCESS_DENIED`; `NOT_FOUND` |
| `uc/start-questionnaire.uc.test.ts` | + выход `questionnaireId` равен `uuid` записанной анкеты |
| `uc/start-by-invite.uc.test.ts` | вместо «возвращает первый вопрос» — выход `{}`, `status in_progress`, `started` не публикуется |
| `questionnaire.module.test.ts` (smoke) | + `answer`, `getRespondentView`, `startQuestionnaire` с id; `startByInvite` без `.type`; `getCurrent`/`handleAction` — до Ф4 |
| `infra/questionnaire.json-repo.test.ts` | + Р-9: файл с двумя записями (`standard`, `likert`, `in_progress`, непустой `draftAnswers`) читается; `answer` поверх; перечитывание цело |
| `handle-action.uc.test.ts`, `get-current.uc.test.ts` | остаются (Ф4); прочие UC и Job — без изменений |

### `wish`

| Тест | Ф2 |
|---|---|
| `backend/wish/src/wish/uc/create-course-wish.uc.test.ts:65,143` | стаб `StartQuestionnaireUcDef` отвечает `{ questionnaireId }`; ветка «анкета» — `toEqual({ outcome: 'questionnaire', questionnaireId })`, id из ответа фасада; «instant» — без `questionnaireId` |
| `backend/wish/src/wish.module.test.ts:42` | стаб с `questionnaireId` |
| `platform/domain/src/wish/wish.module.test.ts`, `wish.ar.test.ts` | без изменений |

## Сохраняемое поведение

- **Старый путь:** `handleAction`, `getCurrent`, `screen()`, `CHOICE_EXPECTED`, `EMPTY_ANSWER_CODE` — как были; без правок зелёные: `bun test runners/u7-bot/src/controllers/questionnaire runners/u7-bot/tests/e2e/questionnaire-ux.e2e.test.ts runners/u7-bot/tests/e2e/questionnaire-events.e2e.test.ts runners/u7-bot/tests/e2e/wish-questionnaire.e2e.test.ts`.
- **События для UI и `wish`** — payload прежний; `answer` публикует `completed` тем же `completedEvent`.
- **Лайкерт:** `sendLikertInvite`, `startByInvite`, `declineInvite`, `invited`, `Ar.start`/`decline`, `createLikert`, баллы — работают и покрыты новыми тестами через UC и `answer`.
- **Тесты состава вне модуля не падают** (проверено чтением): `platform/domain/src/open-school.app.test.ts:5-14`, `platform/domain/src/wish/wish.module.test.ts:8-24`, `scripts/open-school.graph.test.ts`, `questionnaire.events.test.ts`, `runners/assembly/tests/u7-app.test.ts:348-380`, `u7-app.oplog.test.ts:263-278,344-345` (Ф4 заменит пробу `handleAction.value` на `answer`), `frontend/courses/logic/src/**/*.scode.test.ts` (стабы `ok({ outcome: 'instant' })` валидны), `runners/u7-bot/tests/worlds/types.ts` (`QuestionnaireView` не меняется).

## Внешние зависимости

- `dependsOn: [user]` у `questionnaire` и `wish → questionnaire` — существующие; `createCourseWish` уже `calls: [GetCourseEnrollmentUcDef, StartQuestionnaireUcDef]`, меняется только форма ответа `StartQuestionnaireUcDef`; место побочного эффекта (D-41, вариант 1) — прежнее.
- Потребители новых UC — экраны Ф3; чужие контракты не меняются.

## Открытые вопросы

Стратегического нет: видимое поведение, данные и границы модулей не меняются.

1. В бриф Ф3 — перечень `visible` (решение 6), форма `RespondentView`, запасной вход `answer` при проблеме с `union`. В бриф Ф4 — замена пробы `handleAction.value` в `u7-app.oplog.test.ts` на `answer`, Р-9 «ключ отброшен при записи», `getQuestionnairesByUser` как `visible`.
2. Длина текстового ответа не ограничена (как и у `handleAction`) — аудитору Ф5.

## Правила (ID)

- `dmg-core`: DOM-02 (`answer` — `Result`, `respondentView` — нет), DOM-04, DOM-11/12, DOM-14 (`at` аргументом), DOM-17 (`view()` не трогаем), DOM-18 (плоский `RespondentView`), ERR-01 (штатные отказы — `Result`, дефект записи — `throw`), ERR-02/04, ERR-07 (ответ sensitive, в payload ошибок нет), API-01…API-05, MAN-01/02/03, MAN-04 (`emits`), MAN-10, MAN-16, CODE-01/02/04, TST-01…TST-05, TST-08, TST-09.
- `dmg-ui` (Ф3): UI-11/UI-12 — поэтому `visible` не в Ф2.
- Проект: D-41; свод — `conductor/architecture/rules.md`.

## Документы

Пакеты не правятся. Проектные документы (spec) — оркестратор. Концепции модуля в `platform/domain/docs/` нет. Долг не создаётся: старый путь рядом — временный мост, снимает Ф4; если Ф4 не пойдёт — запись в `conductor/debt/code.md`.

## Критерии приёмки

1. `bun run check` зелёный (`arch:check`, `dmg:check`, `docs:check`); `bun test platform/domain backend/questionnaire backend/wish` зелёные; `grep -rn "visible" platform/domain/src/questionnaire` пуст.
2. Старый путь цел: `grep -rnE "handleAction|getCurrent|draftAnswers|toggleDraftAnswer" platform/domain/src/questionnaire backend/questionnaire/src` непуст; тесты старых сторис и e2e анкеты зелёные без правок; `git diff --stat` не затрагивает `runners/`, `frontend/`, `platform/ui/`, `scripts/`, `data/`, `pools/*.json`.
3. Критерий 3 spec на домене: повтор `answer` после принятия и на закрытый вопрос (в том числе с кодом, совпавшим с вариантом текущего) — отказ, второй ответ не записан, события нет (тест Ar и UC).
4. `answer`/`respondentView` не читают и не пишут `draftAnswers`: `snapshot().draftAnswers` до и после `answer` равны; запись с непустым черновиком — `respondentView` без отметок.
5. `respondentView` по состояниям: `in_progress` (single, multiple, text; `index/total`; скачок «7 из 8 → 8 из 10 / 8 из 9»), `completed` (`completionText`, без `question`), `abandoned`, Лайкерт `invited` (`inviteText`, `whyText`) и `in_progress` (шкала 1–5); нет `answers`, `ownerInfo`, `draftAnswers`.
6. Лайкерт на новом контракте: `sendLikertInvite` → `startByInvite` → `answer` шкалой → баллы в `completed`; `declineInvite` → `abandoned` с `declined`; `answer` на `invited` → `NOT_IN_PROGRESS`.
7. `startQuestionnaire` и `createCourseWish` возвращают id анкеты (id равен `uuid` записанной); `wish.module` и ER `confirm-wish`/`abandon-wish` зелёные без правок их Def.
8. Р-9: тест чтения записей обоих видов с непустым `draftAnswers` на `JsonRepo` во временном каталоге; `data/` не читалась.
9. Таблица TST-08 выполнена: удалений нет, кроме кандидата в `questionnaire.state.test.ts` (по решению designer, со ссылкой на `json-repo.test.ts:131`); рост числа тестов объяснён в отчётах авторов.
10. Вердикт `dmg-data-keeper` записан; ревью Opus — замечаний «блокирует» нет.

## Риски

- **`union` в `answer`** (MAN-03, поля действий `dmg-ui`) — не проверено запуском; запасной вход «два поля», дёшево.
- **Старый и новый путь на одной записи** — безопасно, пока UI ходит одним путём; прод — в работе 0, перед выкаткой проверить.
- **`isRespondent` у `answer`** — администратор не отвечает за человека; понадобится — один `policy` в Def.
- **Два «kind»** (анкета и вопрос) в `RespondentView` — закреплено тестами.
- **Состав вывода `arch:check`** после новых UC без `visible` — по UI-11/UI-12 красного быть не должно; проверяет гейт.

## Отчёты

<!-- отчёты авторов, data-keeper и ревьюера — ниже по ходу фазы -->

### Red — `dmg-test-designer` (Sonnet `high`, 2026-12-07)

197 тыс. токенов, 60 вызовов, 7 мин. Статус — готово, эскалаций и дублей вне границ нет. Проверено оркестратором: `bun test platform/domain backend/questionnaire backend/wish` — 1866 pass, 89 fail, 3 ошибки загрузки (нет `./answer.uc`, `./get-respondent-view.uc`); вне зоны Ф2 красного нет; старые сторис (`runners/u7-bot/src/controllers/questionnaire`) — 79 pass.

- Новые: `questionnaire.ar.answer.test.ts` (36), `questionnaire.ar.view.test.ts` (27, один зелёный — `view()` базы остаётся состоянием), `answer.uc.test.ts` (≈25), `get-respondent-view.uc.test.ts` (10).
- Дополнены: idle (+5), likert (+12), sensitive (+1, динамический импорт — автор вправе заменить статическим), state (+2 Р-9, зелёные), module ×2, start-questionnaire (+1), start-by-invite (1 заменён), json-repo (+3 Р-9, характеризация зелёная, `answer` поверх — red), `create-course-wish` (ветка «анкета» red), `wish.module` (стаб).
- Фикстура: `jumpQuestions`/`jumpPool()` в `questionnaire.fixture.ts`; `questionnaire-engine.test.ts` импортирует её (отступление от «без изменений» брифа — следствие выноса, 17/17 зелёные). В `questionnaire-uc.fixture.ts` — `ADMIN_USER`, `outsider`, `admin`.
- TST-08: удалены «даты и фолбэки» `questionnaire.state.test.ts` (2 теста, 3 прогона) — фолбэки `BaseEntityFields` фреймворка (TST-09), через разбор записи покрыто `questionnaire.json-repo.test.ts` («нет updatedAt и version…», стр. 131).
- Сомнения: тест «пробельный текст принимается как сейчас» — поведение отдано аудитору Ф5; «текущий вопрос чужой ветки» — текст исключения не задан, автор вправе назвать.
- Рост: домен 136 → 216 (+83, −3).

### Домен — `dmg-domain-author` (Sonnet, 2026-12-07)

Статус — готово, эскалаций нет. `bun test platform/domain` — 1811 pass, 0 fail; `tsc` и `biome` в `platform/domain` чисты; `visible` нет. Вход `answer` — `union` (запасной не понадобился). Общий шаг записи ответа не вынесен — временный дубль с `submit` до Ф4. `gen uc` отказал (тест `backend/…/answer.uc.test.ts` уже есть) — Def по образцу соседних. Механическая правка red: `as const` в таблице `questionnaire.ar.idle.test.ts` (~стр. 217) ради `tsc`. `arch:check`: MAN-10 ×2 (нет реализаций — следующий шаг), ARC-12 ×4 — ссылки «Р-9»/«Р-5» в red-тестах (CODE-04, признак C-DEBT-62) — передано `dmg-api-author`.

### Прикладной слой — `dmg-api-author` (Sonnet, 2026-12-07)

50 тыс. токенов, 11 вызовов, 7 мин. Статус — готово, эскалаций нет. `AnswerUc`, `GetRespondentViewUc`, выходы `startQuestionnaire`/`startByInvite`, карта модуля, `createCourseWish` с `questionnaireId`. Ссылки требований трека убраны из текстов red (4 файла, утверждения те же); статический импорт в `questionnaire.sensitive.test.ts`; правка типа в `start-questionnaire.uc.test.ts:70` (`saved?.uuid ?? ''`). Проверено оркестратором: `agent-gate` зелёный; полный `bun run check` — 6920 pass (база 6801, +119 — новые тесты `answer`/`respondentView`/UC); `arch:check` чист; `visible` нет; старый путь в 23 файлах; старые сторис и e2e анкеты — 113 pass без правок. Коммит `d9acf83`.

### Данные — `dmg-data-keeper` (Sonnet, 2026-12-07)

52 тыс. токенов, 8 вызовов, 1 мин; живые данные не читались. **Вердикт: миграция не нужна, данные Ф2 не портит.** (а) старые записи с `draftAnswers` обоих видов читаются без миграции — тест `questionnaire.json-repo.test.ts`, блок «запись с черновиком»; схема state не менялась. (б) `answer` пишет `answers` в формате `submit`; продолжение старый ↔ новый путь безопасно; после `answer` в черновике остаётся мёртвый ключ отвеченного вопроса — безвреден, уходит с `draftAnswers` в Ф4. (в) события и ER не тронуты; снимки бесед хранят адреса экранов и черновик ввода, не выходы UC (по `runners/u7-bot/tests/snapshot-draft-compat.test.ts`). (г) `QuestionnaireJsonRepo.write` нормализует все записи при первой записи (`updatedAt`, `version`), ключей не убавляется; битая запись — исключение до записи. Перед выкаткой — `bun run backup` (правило проекта). Для Ф4: снятие `draftAnswers` — схема должна принимать старые файлы (отдельный вердикт). Пробел-кандидат: порядок кодов множественного ответа не влияет на условия (`['b','a']` против `['a','b']`) — передан в круг ревью.

### Ревью — `dmg-reviewer` (Opus `high`, 2026-12-07)

Блокирующих нет. Код домена и прикладного слоя — по брифу; критерии 3–8 выполнены; безопасность (`isRespondent`, sensitive-вход, ошибки без payload) — да; дубль `submit`/`answer` — риск низкий, в бриф Ф4: удалить `submit` первым шагом.

| ID | файл:строка | суть | severity | решение |
|---|---|---|---|---|
| CODE-04 | `questionnaire.ar.answer.test.ts:18,272,410`, `questionnaire.ar.view.test.ts:15,133`, `answer.uc.test.ts:23`, `get-respondent-view.uc.test.ts:24`, `questionnaire.state.test.ts:8` | ссылки «Ф2», «критерий N», «бриф», «ключ уходит в Ф4» | warning | правка |
| TST-08 | `answer.uc.test.ts:111-132,145-161,186-207` | UC повторяет правила Ar (Лайкерт, черновик, `NOT_IN_PROGRESS` ×4, код не из пула, массив на одиночном) | warning | правка |
| TST-08 | `get-respondent-view.uc.test.ts:65-113` | повтор `.ar.view.` | warning | правка |
| TST-08 | `questionnaire.ar.view.test.ts:277-299,218-222` | FORBIDDEN по статусам повторяет `toStrictEqual` | warning | правка |
| TST-08 | `questionnaire.ar.likert.test.ts:180-207` | вне шкалы ×5, массив, NOT_CURRENT — повтор общей таблицы; оставить одну строку | warning | правка |
| TST-08 | `questionnaire.ar.view.test.ts:338-345` | `view()` базы — тест фреймворка (TST-09) | info | удалить |
| TST-08 | `questionnaire.ar.answer.test.ts:164-184,439-447` | ветка по пулу и «черновик не трогает» — повтор | info | правка (порядок кодов множественного ответа для условий — оставить одним тестом, пункт `dmg-data-keeper`) |
| TST-08 | `questionnaire.json-repo.test.ts` (последний в «запись с черновиком») | `answer` на likert-записи — повтор | info | удалить |
| TST-08 | `questionnaire.state.test.ts` | обоснование удаления без дат `warnedAt`/`continueInvitedAt`/`completedAt` | info | строка в `summary.md` |
| — | `questionnaire.ar.answer.test.ts:106` | имя «как сейчас» — время, а не поведение | info | переименовать |
| — | `questionnaire.ar.view.test.ts:361-379` | «чужая ветка» — проверить текст дефекта | info | правка |
| — | `questionnaire.types.ts` | `questionnaireId` — `v.string()` вместо `F.uuid`; `index`/`total` без целочисленности | info | правка |
| — | `questionnaire.ar.ts:286-334` | `respondentView` 50 строк с вложенным тернарником в большом Ar | info | в бриф Ф4: вынести сборку в класс вместе с удалением `QuestionnaireScreen` |
| — | `questionnaire.fixture.ts` (`jumpQuestions`) | константа вместо фабрики | info | правка |
| — | `questionnaire-engine.test.ts:238-240` | комментарий повторяет JSDoc фикстуры | info | удалить |

Кандидат в машинную проверку: CODE-04 ловит только «Р-N» (признак C-DEBT-62), «Ф2» и «критерий N» проходят — хвост Ф7 (расширить признак или правило ревьюера).
