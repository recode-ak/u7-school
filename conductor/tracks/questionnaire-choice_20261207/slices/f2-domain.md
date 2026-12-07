# Бриф Ф2: домен анкеты — «Другое», «Пред.», переответ

Трек [`questionnaire-choice`](../spec.md), Ф2, режим «Стандарт». Входы: Р-4…Р-7, «Сверка с кодом» пп. 3, 4, 6–9, ФТ 2–4. Черновик — `dmg-tech-lead` (Sonnet `high`, 2026-12-07); тактические варианты приняты оркестратором (раздел «Решения оркестратора»).

## Границы

- **Домен анкет** `platform/domain/src/questionnaire/`:
  - `questionnaire/question.ts`, `questionnaire.state.ts`, `questionnaire.errors.ts`, `questionnaire.types.ts`, `questionnaire-engine.ts`, `questionnaire.ar.ts`;
  - три новых `questionnaire/uc/*.uc.ts`, правки `uc/answer.uc.ts` и `uc/get-respondent-view.uc.ts` (описания);
  - `questionnaire.module.ts`, `contract.ts` (экспорты; комментарии «9 UC» → «12 UC»);
  - `questionnaire.fixture.ts` и тесты рядом.
- **Прикладной слой** `backend/questionnaire/src/`: три класса UC, карта `questionnaire.module.ts`, их тесты, дымовой тест `questionnaire.module.test.ts`. Репозиторий `infra/questionnaire.json-repo.ts` не правится: схема записи выводится из `QuestionnaireArDef.state`.
- **Пул `wish`**: только данные `platform/domain/src/wish/wish/pools/course.json` (`withText: true` у двух «Другое») и `course-pool.test.ts`.
- **Тест состава вне модуля**: `runners/assembly/tests/u7-app.oplog.test.ts`.
- **Не трогать** (Ф3): `platform/ui/**`, `frontend/**`, `runners/u7-bot/**`. Новые поля `RespondentQuestion` необязательные — `QuestionnaireData` (берёт `question` из `RespondentViewSchema`, `platform/ui/src/questionnaire/shared/questionnaire-data.ts`) и тест-киты фронта собираются без правок.
- **Данные**: `data/` не трогать; `dmg-data-keeper` — на `data/fixtures` и копии вне `data/`.

## Решения брифа

### 1. Поле шага уточнения

- `awaitingClarification` в `baseEntries` (`questionnaire.state.ts`) рядом с `warnedAt` и `continueInvitedAt`.
- Тип `v.optional(v.pipe(v.literal(true), v.description(…)))`. «Нет шага» — ключа нет (`delete draft.awaitingClarification`, как в `answer`): одно представление «нет шага».
- Инвариант: флаг стоит, только если у текущего вопроса есть запись ответа с кодом варианта `withText`. У Лайкерта (`LIKERT_SCALE`) `withText` нет — шага нет.
- Не `F.sensitive`: признак состояния, как `currentQuestionCode`. Текст уточнения — в `answers[].answerText` (весь `answers` уже `F.sensitive`).
- Старые записи: ключа нет, `v.object` разбирает без миграции. Пул старой записи без `withText` шаг не включит.
- `AnswerOptionSchema` (`question.ts`) — `withText: v.optional(boolean)` с `description` по DOM-20 (без слов канала).
- Уточнение пишется в `answerText` записи ответа того же вопроса; `answerCode` и `answeredAt` остаются от выбора.

### 2. Новые UC

Все три — `type: 'command'`, `callers: ['user']`, Policy `isRespondent`, как `answer`. Решения — в домене, в UC `if` нет (API-01).

| UC (Def / метод Ar) | Вход | Ошибки (по порядку проверки) | Эффект |
|---|---|---|---|
| `goBack` / `QuestionnaireAr.goBack(at, { questionCode })` | `questionnaireId`, `questionCode` (текущий) | `NOT_FOUND` (UC), `NOT_IN_PROGRESS` (приглашение Лайкерта, завершена, прервана), `QUESTION_NOT_CURRENT`, новая `NO_PREVIOUS_QUESTION` (текущий — первый на маршруте) | текущим становится вопрос маршрута перед текущим; `answers` не меняются; `awaitingClarification` снят (с шага — к прошлому вопросу, уточнение сброшено); сброс `warnedAt` и `continueInvitedAt` |
| `skipClarification` / `skipClarification(at, { questionCode })` | то же | `NOT_IN_PROGRESS`, `QUESTION_NOT_CURRENT`, новая `CLARIFICATION_NOT_PENDING` | флаг снят, `answerText` не пишется; затем следующий вопрос или завершение, как в `answer` |
| `keepAnswer` / `keepAnswer(at, { questionCode })` | то же | `NOT_IN_PROGRESS`, `QUESTION_NOT_CURRENT`, новая `NO_ANSWER_TO_KEEP` (у текущего нет записи ответа или ждётся уточнение) | запись ответа не меняется (`answeredAt`, `answerText` целы); следующий вопрос или завершение |

- `emits`: у `goBack` — пусто, у `skipClarification` и `keepAnswer` — `[QuestionnaireEvents.completed]` (конец маршрута сдвигается после переответа).
- Новые ошибки — `kind: 'conflict'`, группа `QuestionnaireErrors`, коды `QUESTIONNAIRE_NO_PREVIOUS_QUESTION`, `QUESTIONNAIRE_CLARIFICATION_NOT_PENDING`, `QUESTIONNAIRE_NO_ANSWER_TO_KEEP` (ERR-04, MAN-16); тексты нейтральны к каналу (DOM-20).
- Файлы `go-back.uc.ts`, `skip-clarification.uc.ts`, `keep-answer.uc.ts`; классы `GoBackUc`, `SkipClarificationUc`, `KeepAnswerUc` (`naming.md`).
- Навигация — активность: `updatedAt = at`, флаги простоя снимаются, как в `answer`.
- `visible` не ставится (по образцу `getQuestionnaire`): UI-11 требует экрана-потребителя — его пишет Ф3 и ставит `visible: true`.
- `questionCode` во входе всех трёх: двойное нажатие «Пред.» второй раз даёт `QUESTION_NOT_CURRENT`, а не уводит на два вопроса.

### 3. «Оставить» прежний ответ — отдельный UC `keepAnswer`

- Переответ (`answer`) всегда пишет запись заново: новый `answeredAt`, `answerText` сброшен, у `withText` — снова шаг уточнения.
- «Оставить» ничего не пишет: `answerText` и `answeredAt` сохраняются, шага нет.
- Для Ф3: действий «След. ▶️» два — `next` (`answer`, отмеченные коды множественного) и `keep` (`keepAnswer`, выбор без правок); доступность взаимоисключающая. Сигнал — `picked === undefined` («не правили» → `keep`) против массива (→ `answer`), Сверка п. 8.
- Повторное нажатие той же цифры у одиночного выбора — переответ (у «Другое» снова уточнение).

### 4. Переответ и уточнение через `answer`

- Проверки в прежнем порядке: статус → `questionCode` против текущего → ветка по `awaitingClarification`. `QUESTION_NOT_CURRENT` остаётся.
- **Флаг не стоит**: форма ответа — как сейчас (`buildValidationSchema`).
  - Запись ответа этого вопроса заменяется на месте (позиция в `answers` сохраняется); записи нет — добавляется.
  - Затем — снятие ответов вне маршрута (п. 5).
  - Выбранные коды включают вариант с `withText` — флаг ставится, текущий вопрос остаётся, анкета не завершается.
  - Иначе — следующий вопрос или завершение.
- **Флаг стоит**: строка `answer` — уточнение (Сверка п. 7), единственная трактовка. Массив или пустая строка — `INVALID_ANSWER`, состояние не меняется. Допустимая строка — в `answerText` записи, без `trim`, предела длины нет (как текстовый вопрос). Флаг снимается, затем следующий вопрос или завершение.
- Устаревшую цифру на шаге отсекает ревизия экрана; домен отказывает массиву на шаге.

### 5. Маршрут и снятие ответов (Р-7)

- Новое в `QuestionnaireEngine`:
  - `route(answers): string[]` — коды вопросов маршрута за **один проход по пулу в порядке показа**: вопрос входит, если у него нет условия, либо ответ вопроса-источника есть среди ответов вопросов, уже вошедших в маршрут, и совпадает по any-of. Условие только «назад» проверяет `validate`, поэтому цепочка Q1→Q2→Q3 рвётся целиком, висячий ответ Q2 не включает Q3;
  - `retainOnRoute(answers): AnswerVo[]` — ответы вопросов маршрута в прежнем порядке;
  - `getPrevious(code, answers): Question | null` — вопрос маршрута перед `code`.
- `getProgress` и `getNextQuestion` — через `route` (одно определение маршрута; сейчас `isConditionMet` берёт первый найденный ответ). На согласованных записях поведение не меняется.
- «Активный маршрут» = `route(state.answers)`; «прошлый вопрос» = `getPrevious(current)`. Текущего вопроса нет в маршруте — дефект записи, исключение (как в `respondentView`).
- Снятие — на каждом принятом `answer` с кодами: замена или добавление записи → `retainOnRoute` → следующий = следующий вопрос маршрута после текущего (строго по одному, не прыжок к неотвеченному, Р-7). `goBack`, `keepAnswer` и уточнение маршрут не меняют.
- **Завершение только в конце маршрута**: нет следующего после текущего — `transition('complete')`; возможно из `answer`, `keepAnswer`, `skipClarification`. Пример: пул [q1 a/b, q2, q3 при q1=a]; q1=a, q2 отвечен, текущий q3; назад до q1, q1=b → следующий q2 с ответом → `keepAnswer` → после q2 никого → `completed`.
- `completedEvent` берёт итоговые `answers` (после замены и снятия); `likertScores` не удваиваются; payload не меняется (Сверка п. 3). Один приватный путь «следующий или завершить» для трёх методов (CODE-02/04).

### 6. `respondentView`

Все поля необязательные, ключ — только когда значение есть (как `inviteText`): существующие `toStrictEqual` не ломаются, `platform/ui` и тест-киты фронта остаются в Ф3.

`RespondentQuestionSchema` (`questionnaire.types.ts`) получает:

| Поле | Содержание |
|---|---|
| `options[].withText` | `true`, только у вариантов с `withText` |
| `answer` | прежний ответ текущего вопроса `{ codes: string[]; text?: string }`: у выбора `codes` — `answerCode.split(',')`, `text` — уточнение; у текстового — `codes: []`, `text` — ответ. `F.sensitive` |
| `clarifying` | `true`, пока `awaitingClarification` |
| `hasPrevious` | `true`, если у текущего есть предыдущий на маршруте |

- `v.optional(F.sensitive(…))` — как `picked` в `questionnaire.screen.ts`.
- Описание `GetRespondentViewUcDef` («Без ответов и данных владельца») поправить: есть ответ респондента на текущий вопрос. Доступ не расширяется (администратор и так читает ответы через `getQuestionnaire`).
- Подпись выбранного «Другое» Ф3 берёт из `options` и `answer.codes`; в схему не добавляется.

### 7. Чувствительность, oplog, состав

- Входы `goBack`, `skipClarification`, `keepAnswer` — без ответа, `F.sensitive` не нужен. Уточнение — через `answer` (`input.answer` уже `F.sensitive`).
- Новое чувствительное место — `RespondentQuestionSchema.answer`: выход `getRespondentView` пишется oplog, без метки код ответа утёк бы в лог. `questionnaire.sensitive.test.ts` — дополнить.
- `questionnaire.module.test.ts` (домен): 12 UC, новые — в `hidden`; в `visible` их переносит Ф3.
- `u7-app.oplog.test.ts` — Ф2: вариант пула с `withText: true`; метка `SECRET.clarification`; порядок вызовов: ответ (флаг) → `getRespondentView` → ответ-уточнение (завершение); `op:"answer"` — 2 записи; строка `test.each` на текст уточнения; в записи `getRespondentView` нет `SECRET.answerCode`.
- `frontend/app/src/read-stub.test-kit.ts` состав UC не закрепляет — ни Ф2, ни Ф3 его не правят.

### 8. `QUESTION_NOT_CURRENT`

Защита домена для всех четырёх входов (`answer`, `goBack`, `skipClarification`, `keepAnswer`): вызов на не текущий вопрос не меняет состояние. На экране старую кнопку отсекает ревизия беседы раньше UC (Сверка п. 6); в e2e (Ф4) — ответ беседы «кнопка устарела». После «Пред.» прошлый вопрос — текущий, ответ на него — переответ.

## Def и реализации

| Артефакт | Файл | Что |
|---|---|---|
| Схема | `question.ts` | `AnswerOptionSchema.withText?` |
| Состояние | `questionnaire.state.ts` | `awaitingClarification?: true` в `baseEntries` |
| Ошибки | `questionnaire.errors.ts` | `NO_PREVIOUS_QUESTION`, `CLARIFICATION_NOT_PENDING`, `NO_ANSWER_TO_KEEP` |
| Движок | `questionnaire-engine.ts` | `route`, `retainOnRoute`, `getPrevious`; `getProgress` и `getNextQuestion` — на `route` |
| Агрегат | `questionnaire.ar.ts` | `answer` (замена, снятие, шаг, уточнение); `goBack`, `skipClarification`, `keepAnswer`; `respondentView`; типы ошибок методов |
| Вид | `questionnaire.types.ts` | `withText`, `answer`, `clarifying`, `hasPrevious` |
| UC Def | `uc/go-back.uc.ts`, `uc/skip-clarification.uc.ts`, `uc/keep-answer.uc.ts` | policy `isRespondent`, `errors` и `emits` по таблице п. 2 |
| Модуль | `questionnaire.module.ts`, `contract.ts` | 12 UC; экспорты Def |
| Прикладной слой | `backend/questionnaire/src/questionnaire/uc/*.uc.ts`, `questionnaire.module.ts` | три класса `UseCaseFromDef` по образцу `AnswerUc`, карта `useCases` |
| Данные | `wish/pools/course.json` | `withText: true` у двух «Другое» |

Без изменений: события (payload `completed` тот же), Policy, репозиторий, Job (`sweep`), `QuestionnaireView` (кроме необязательного `awaitingClarification` в состоянии).

## Было → станет

| Что | Было | Станет |
|---|---|---|
| Ответ на вопрос с записью | `[...answers, entry]`, дубль; повтор отсекает `QUESTION_NOT_CURRENT` | замена записи на месте (текущий после «Пред.») |
| Следующий вопрос | `getNextQuestion` по первому найденному ответу | следующий вопрос `route` по ответам вопросов маршрута |
| Ответы вне ветки | остаются | снимаются при каждом принятом ответе |
| Выбор «Другое» | сразу дальше | запись + шаг; уточнение через `answer`, «Пропустить» — `skipClarification` |
| Назад | нет | `goBack` |
| «Оставить» | нет | `keepAnswer` |
| Завершение | на последнем отвеченном вопросе | в конце маршрута; из `answer`, `skipClarification`, `keepAnswer` |
| `respondentView.question` | `code, kind, text, options, index, total` | + `options[].withText`, `answer`, `clarifying`, `hasPrevious` |
| Состав модуля | 9 UC, 6 ошибок | 12 UC, 9 ошибок |
| `course.json` | у «Другое» нет признака | `withText: true` |

## Сохраняемое поведение

- Старые записи читаются и проходятся без миграции (нет флага, нет `withText` в пуле, нет дублей).
- События: единственное `completed` (Лайкерт — с `likertScores`, payload прежний); промежуточный ответ событий не публикует; `started`, `invited`, `abandoned`, `abandonWarning`, `continueInvite` — без изменений.
- Порядок отказов `answer`: статус → текущий ли → форма; добавляется ветка шага.
- Прогресс `index`/`total` по маршруту; на согласованных ответах `getProgress` прежний.
- Простой: `sweepIdle`, `needsSweep` не меняются; новые методы сдвигают `updatedAt` и сбрасывают флаги.
- `scripts/call-uc.ts` и `bot-only-commands.ts` не затрагиваются.

## Судьба тестов (TST-08, модуль целиком)

| Файл | Решение |
|---|---|
| `questionnaire.ar.answer.test.ts` | оставить; тесты «повтор на уже принятый» и «закрытый вопрос с ответом текущего» в силе (текущий там другой). Удалить как дубль движка `it.each(['mon,tue'],['tue,mon'])` («читается условием any-of») и «условный вопрос пропускается» → покрыто `questionnaire-engine.test.ts` («any-of на multiple-вопросах») и новыми тестами Р-7 |
| `questionnaire.ar.view.test.ts` | оставить; ожидания `toStrictEqual` у множественного и текстового (индекс > 1 → `hasPrevious: true`); «вопрос содержит только …» — под новые необязательные ключи; «ветка base/intensive» — оставить |
| `questionnaire-engine.test.ts` | оставить; добавить `route`, `retainOnRoute`, `getPrevious` |
| `questionnaire.ar.likert.test.ts`, `.idle`, `.ar.test.ts`, `.state.test.ts`, `.events.test.ts`, `.policy.test.ts` | оставить; `ar.likert` — переответ в итоге; `state.test` — запись с флагом и без |
| `question.test.ts` | оставить; `withText` — через пул курса, схему поля отдельно не тестировать (TST-09) |
| `questionnaire.sensitive.test.ts` | дополнить `question.answer` выхода `getRespondentView` |
| `questionnaire.module.test.ts` (домен) | состав (п. 7) |
| `backend/.../answer.uc.test.ts` | оставить; один тест замены записи на уровне UC (с сохранением) |
| `backend/.../get-respondent-view.uc.test.ts` | оставить; один тест «прежний ответ и `hasPrevious` — выходом UC» |
| новые тесты UC (`go-back`, `skip-clarification`, `keep-answer`) | компактно, по образцу `answer.uc.test.ts`: счастливый путь, по одному отказу домена, `NOT_FOUND`, `INPUT_VALIDATION`, доступ `isRespondent` (чужой, администратор, гость); решения Ar не повторять |
| `backend/.../questionnaire.module.test.ts` | дымовой тест: по одному вызову каждого нового UC на реальном репозитории (TST-04) |
| `course-pool.test.ts` | у «Другое» (`answerCode: 'other'`) пулов курса `withText === true` после разбора `findCoursePool` (красный до правки схемы — valibot отбрасывает неизвестный ключ) |
| `u7-app.oplog.test.ts` | п. 7 |

Дубли вне границ не найдены; дубли UC ↔ Ar по Б-1 — известный долг `conductor/debt/tests.md`, в Ф2 не снимается (TST-03).

## Шаги по ролям

1. `dmg-domain-author` — Def-скелеты (ошибки, схемы, Def трёх UC без реализации Ar), чтобы red-тесты UC компилировались.
2. `dmg-test-designer` (red): тесты по критериям ниже; пересмотр тестов модуля по таблице; запуск — красные.
3. `dmg-domain-author` (green домена): состояние, движок, агрегат, `RespondentView`, модуль и контракт, `course.json`.
4. `dmg-api-author`: три класса UC, карта модуля, дымовой тест.
5. `dmg-data-keeper`: старые записи (критерий 26) — параллельно с шагом 4.
6. `dmg-reviewer`: один круг.

## Критерии приёмки

Движок (`questionnaire-engine.test.ts`):
1. `route` на пуле `jumpQuestions`: base — 10 кодов, intensive — 9, до `intensity` — 8; цепочка Q1(a)→Q2→Q3: смена ответа Q1 на b выбрасывает Q2 и Q3 (висячий ответ Q2 не возвращает Q3).
2. `retainOnRoute` снимает ответы вне маршрута, порядок остальных прежний.
3. `getPrevious`: у первого — `null`, у условного — предыдущий на маршруте, а не в пуле.

«Другое» (`questionnaire.ar.clarification.test.ts`):
4. Одиночный с `withText`: ответ записан, `in_progress`, `currentQuestionCode` прежний, `awaitingClarification: true`, событий нет; `respondentView` — `clarifying` и `answer.codes`.
5. Множественный с `withText` среди кодов — то же; без `withText` среди кодов — шага нет, следующий вопрос.
6. Строка на шаге → `answerText` записи, `answerCode` и `answeredAt` от выбора, флаг снят, следующий вопрос; на последнем — `completed`.
7. `skipClarification`: без `answerText`; затем следующий или `completed`; не на шаге — `CLARIFICATION_NOT_PENDING`.
8. На шаге `answer` с массивом или пустой строкой — `INVALID_ANSWER`, состояние прежнее.
9. Повторный выбор «Другое» заменяет запись целиком: `answerText` сброшен, шаг снова.

Назад (`questionnaire.ar.back.test.ts`):
10. Со 2-го и 3-го вопроса — прошлый на маршруте, `answers` не изменились, `hasPrevious`; цепочкой до первого; на первом — `NO_PREVIOUS_QUESTION`.
11. Лайкерт `invited`, `completed`, `abandoned` — `NOT_IN_PROGRESS`; чужой `questionCode` — `QUESTION_NOT_CURRENT`.
12. С шага уточнения — к прошлому вопросу, флаг снят, запись выбора осталась; на первом вопросе с шагом — `NO_PREVIOUS_QUESTION`, флаг на месте.
13. Отклонённый вызов не меняет состояние и не публикует событий; удачный сбрасывает `warnedAt` и `continueInvitedAt`.

Переответ и «оставить» (`questionnaire.ar.reanswer.test.ts`, `questionnaire.ar.keep.test.ts`):
14. Ответ на вопрос с записью — замена, без дублей по `questionCode`, позиция прежняя, `answeredAt = at`.
15. Следующий после переответа — следующий на маршруте (по одному, даже с готовым ответом).
16. `keepAnswer`: запись нетронута (`answerText`, `answeredAt`), текущий — следующий; нет ответа или ждётся уточнение — `NO_ANSWER_TO_KEEP`.
17. Р-7 на пуле курса: `intensity` сменён с base на intensive — ответы `base_days`, `base_time` сняты, следующий `intensive_time`, total 9; цепочка Q1→Q2→Q3 — снимаются оба.
18. Завершение только в конце маршрута: пример п. 5 — `completed`, событие одно.
19. Лайкерт: переответ `m1` после «назад» — `likertScores` по новому ответу, без удвоения; payload прежний, ответов в нём нет.
20. Ответ на не текущий (отвеченный и нет) — `QUESTION_NOT_CURRENT`, запись не меняется.
21. `restore(ar.snapshot())` с флагом: `skipClarification` и уточнение через `answer` работают после восстановления.

Вид, чувствительность, состав:
22. `respondentView`: `answer` (коды множественного, уточнение, текст текстового вопроса), `options[].withText`, `clarifying`, `hasPrevious`; ключей нет без значения; выход проходит `RespondentViewSchema`.
23. `questionnaire.sensitive.test.ts`: `question.answer` выхода `getRespondentView` помечен; `u7-app.oplog.test.ts`: в JSONL нет текста уточнения и кода ответа в записи `getRespondentView`, `op:"answer"` — 2 записи.
24. `questionnaire.module.test.ts`: 12 UC, три новых в `hidden`.
25. `course-pool.test.ts` зелёный, `grep -c withText course.json` = 2.
26. Старые записи (`dmg-data-keeper`, скрипт в scratchpad, `data/fixtures/questionnaires/` и копия вне `data/`): все разбираются `QuestionnaireArDef.state` и `restore`; без дублей `questionCode` в `answers`; текущий вопрос `in_progress` входит в `route`; `answer`, `goBack`, `keepAnswer` на копии работают. Миграция не нужна — отчёт в `summary.md`.

Гейт:
27. `bun run check`, `bun run graph` зелёные (узлы и рёбра — в отчёт); новые UC без `visible` не дают красного UI-11; удалённые тесты — таблица в `summary.md`.

## Правила

- Домен и Ar: DOM-02, DOM-04, DOM-10, DOM-11, DOM-14 (`at` аргументом), DOM-17, DOM-20 (тексты нейтральны: «ответ», «уточнение», не «нажми»), ERR-01 (отказы не бросаются; дефект записи — исключение), ERR-02, ERR-04.
- Манифесты: MAN-01, MAN-02 (`description` у каждого поля), MAN-03, MAN-04, MAN-11, MAN-12 (флаг шага — не статус; переход статуса — только `complete`), MAN-16.
- Прикладной слой: API-01, API-02, API-03, API-05; UI-11 (`visible` — в Ф3).
- Тесты: TST-01, TST-02 (Policy: чужой, админ, гость), TST-03, TST-04, TST-08, TST-09.
- Код: CODE-01 (`naming.md`), CODE-02, CODE-04.
- Данные: правила `data/` проекта (`AGENTS.md`).

## Внешние зависимости и вход Ф3

- `wish` читает пул через `findCoursePool` и `QuestionnairePoolSchema`; `withText?` обратно совместим. `wish` и peer-review принимают `completed` как прежде. Новых `dependsOn` нет.
- Ф3 получает: `getRespondentView.question` — `answer`, `withText`, `clarifying`, `hasPrevious`; UC `goBack`, `skipClarification`, `keepAnswer` с входом `{ questionnaireId, questionCode }`; три новые ошибки — в `catches` экрана; `visible: true` и перенос в `visible` в `questionnaire.module.test.ts`; `answer` помечен `F.sensitive` — проверить UI-26 и снимки беседы; длинное уточнение в `Другое: «текст»` режет представление.

## Долг

Ф2 долг не гасит, моста нет: контракты вида и UC расширяются только добавлением. Б-1 (`conductor/debt/tests.md`) не снимается.

## Риски

- **Окно Ф2–Ф3**: с `withText` в `course.json` домен ждёт уточнения, а экран о шаге не знает. Ветка не выкатывается между фазами; ручные проверки и dev-мир — после Ф3.
- **Пул копируется в запись при создании**: `withText` увидят только новые анкеты; на проде в работе 0 анкет.
- **Откат кода до трека** не читает `awaitingClarification` и пойдёт дальше без уточнения; `bun run backup` до выкатки — в чек-листе.
- **UI-26 / снимки**: `answer` в `data` экрана через `RespondentViewSchema.entries.question` — `arch:check` прогнать сразу; красный — Ф3 строит `data` своей схемой.
- Граф растёт (3 UC, 3 ошибки) — числа до и после в отчёт.

## Решения оркестратора

Стратегических вопросов нет: связи и чужие контракты не меняются, поведение задано spec. Тактика (2026-12-07):

1. `questionCode` во входах трёх новых UC — да.
2. «Оставить» — отдельный `keepAnswer`, не режим `answer`; цена — два действия «След. ▶️» на экране Ф3.
3. Уточнение — без `trim` и предела (как текстовый вопрос); Ф3 режет при показе.
4. Повторное нажатие той же цифры одиночного выбора — переответ (с повторным уточнением у «Другое»).
5. `awaitingClarification` — без `F.sensitive`.
6. `answeredAt` после уточнения — время выбора.
7. Порядок шагов: Def-скелеты до red (`dmg-domain-author`), затем red, green домена, UC; `dmg-data-keeper` — параллельно с UC.

## Отчёты ролей

### `dmg-domain-author` — Def-скелеты (Sonnet, 2026-12-07)

Готово. `withText?` (`question.ts`), `awaitingClarification?: true` (`questionnaire.state.ts`, без `F.sensitive`), три ошибки `conflict`, `RespondentQuestionSchema` — `options[].withText`, `answer` (`F.sensitive`), `clarifying`, `hasPrevious`; Def `GoBackUcDef`, `SkipClarificationUcDef`, `KeepAnswerUcDef` (вход `{questionnaireId, questionCode}`, выход `{}`, без `visible`), экспорт в `contract.ts`; методы Ar и движка (`route`, `retainOnRoute`, `getPrevious`) — заглушки `throw`. Модуль, `course.json`, поведение `answer`/`respondentView` не тронуты. Гейт зелёный.

Сомнение (для green): заглушки в Ar — с `biome-ignore lint/plugin`, параметры с `_` — при green заменить телом и переименовать.

### `dmg-test-designer` — red (Sonnet `high`, 2026-12-08)

Готово. Новые: `questionnaire.ar.{clarification,back,reanswer,keep}.test.ts`, backend `uc/{go-back,skip-clarification,keep-answer}.uc.test.ts`. Правки: `questionnaire-engine.test.ts`, `.ar.answer`, `.ar.view`, `.state`, `.sensitive`, `questionnaire.fixture.ts` (`clarifyPool`, `lastOtherPool`, `tailBranchPool`, `chainPool`; `single()` → `ChoiceQuestion`), оба `questionnaire.module.test.ts`, backend `answer.uc.test.ts`, `get-respondent-view.uc.test.ts`, `course-pool.test.ts`, `u7-app.oplog.test.ts`.

Красные (проверено оркестратором): домен анкет 173/63, `backend/questionnaire` 63/6, `wish` 154/1, `u7-app.oplog` 13/1. Причины — заглушки, нет поведения (флаг, замена, снятие, вид), нет UC в модуле и классов backend, нет `withText` в `course.json`. Прежние красные по новым ожиданиям: состав модуля (12 UC), `toStrictEqual` вида (`hasPrevious`), «операции прогона успешны» в oplog. `tsc` backend: три TS2345 в дымовом тесте (UC не в `QuestionnaireModuleDef`) и «нет модуля» трёх `*.uc` — уйдут в green.

Отклонения: крит. 5 (без `withText`), 8, 20, 23 (метка) — зелёные уже на скелете, защита от регресса. Состояние шага для большинства тестов собрано через `restore` с флагом.

Удалённые тесты:

| Тест | Что защищал → где покрыто |
|---|---|
| `.ar.answer` `it.each(['mon,tue'],['tue,mon'])` «читается условием any-of» | any-of составного кода → `questionnaire-engine.test.ts` «any-of на multiple-вопросах» |
| `.ar.answer` «условный вопрос пропускается при ответе без пересечения» (с `daysPool`) | пропуск условного → engine «`tue,wed` без пересечения», тесты `route` и Р-7 в `.ar.reanswer` |
| `u7-app.oplog` «в записи getRespondentView нет кода ответа и текста уточнения» (написан и снят в этом же шаге) | у query oplog пишет только `result.size` (`operation-record.ts`) — проверка всегда зелёная; метку держит `questionnaire.sensitive.test.ts` |

Сомнение (принято оркестратором): крит. 23 брифа ошибался — выход query в oplog не пишется; защита `answer` выхода — метка `F.sensitive`. Дубли вне границ: нет.

### `dmg-domain-author` — green домена (Opus, 2026-12-08)

Готово. Движок: `route` (один проход по пулу; при дублях одного вопроса берётся первый ответ), `retainOnRoute`, `getPrevious` (код вне маршрута — исключение, дефект записи); `getNextQuestion` и `getProgress` — на `route`, `isConditionMet` → `matches`. Ar: `answer` — статус → текущий → шаг (`clarify`); вне шага `withEntry` (замена или добавление) → `retainOnRoute` → флаг при `withText` (`needsClarification`) либо `proceed`; `goBack`, `skipClarification`, `keepAnswer`; `proceed` — общий путь «следующий или завершение»; `respondentView` — ключи только при значении. Модуль домена — 12 UC; описание `GetRespondentViewUcDef`; `course.json` — `withText` ×2. Тесты не правил.

Эскалация (решена оркестратором): `backend/.../infra/questionnaire.json-repo.test.ts` «старая запись обоих видов…» держал ответ на `q0` вне пула; снятие ответов вне маршрута его убирает. Решение — ожидание теста под новое поведение (+ явная проверка снятия), правка — `dmg-test-designer`; живые записи вне пула ответов не содержат (пул копируется в запись) — проверка `dmg-data-keeper`. Сомнение: «Р-7» в `questionnaire.ar.reanswer.test.ts` ловит ARC-12 (C-DEBT-62) — заменено словами (`dmg-test-designer`).

### `dmg-api-author` — прикладной слой (Sonnet, 2026-12-08)

Готово. `GoBackUc`, `SkipClarificationUc`, `KeepAnswerUc` по образцу `AnswerUc` (load/`NOT_FOUND` → метод Ar → `uow.register`, без `if`); карта `useCases` модуля. MAN-10 ушли. Тесты не правил.

### `dmg-data-keeper` — старые записи (Sonnet, 2026-12-08)

Источник — `data/fixtures/questionnaires/questionnaires.json` (1 запись, `completed`); бэкапа анкет на машине нет (`data/backup/` пуст, в `backup-adhoc` — только курс), `data/questionnaires/` нет. Разбор и `restore` — 0 падений; дублей `questionCode` 0; ответов вне пула 0; вне `route` 0 (`retainOnRoute` 9 из 9). `in_progress`, собранный в памяти: `answer`, `goBack`, `keepAnswer` — ok.

Вывод: миграция не нужна (поля аддитивные, необязательные). Откат кода до трека безопасен: `v.object` молча отбрасывает `awaitingClarification`; запись на шаге уточнения после отката — текущий вопрос с выбранным вариантом, уточнение теряется, данных не теряется. `bun run backup` до выкатки — по правилу проекта.

Эскалация (решена оркестратором): прод не проверен — живых анкет здесь нет. Проверка по критерию 26 на копии прод-бэкапа — пунктом в `release-check.md` (задача «Документы» Ф4).

### Гейт оркестратора (2026-12-08)

`agent-gate` зелёный; `bun run check` зелёный — 6283 pass / 0 fail (базовая линия 6178); `bun run graph` — 599 узлов, 1014 рёбер (было 593/997), нарушений нет.

### `dmg-reviewer` — ревью (Opus `high`, 2026-12-08)

Ошибок (`error`) нет; решения брифа пп. 1–8 реализованы, в UC `if` по состоянию нет, свободных функций нет, тексты нейтральны. Краевые случаи проверены скриптом: переответ, сдвигающий конец маршрута на текущий (`b` — `completed` один раз; `other` — шаг, затем уточнение завершает); множественный «Другое» с пустым уточнением — `INVALID_ANSWER`; цепочки и Лайкерт — без удвоения.

| ID | Место | Суть | severity | Решение оркестратора |
|---|---|---|---|---|
| ERR-01 | `questionnaire.ar.ts` `answer` | текущий вопрос вне маршрута (дефект записи) — `answer` молча снимает принятый ответ; `goBack` и `respondentView` бросают | warn | одна проверка «текущий на маршруте» для всех операций (red-тест → автор) |
| TST-08 ×7, TST-09 ×2 | движок, `.ar.back`, `.ar.reanswer`, `.ar.view`, `.ar.clarification`, backend `answer.uc`, `get-respondent-view.uc`, `json-repo`, `.state`, `u7-app.oplog` | дубли между уровнями и тесты поведения valibot | warn / info | удалены (таблица в `summary.md`) |
| — | `uc/answer.uc.ts` | описание не говорит о замене, шаге и уточнении (отклонение от «Границ» брифа) | info | поправить |
| — | `uc/{go-back,keep-answer,skip-clarification}.uc.ts` | описание `questionCode` неоднозначно | info | поправить |
| — | `questionnaire.ar.ts` | `QuestionnaireNavigation` в `*.ar.ts`, а не в `*.types.ts` | info | перенести |
| — | `questionnaire.ar.ts` `clarify` | флаг без записи — молча дальше | info | закрывается проверкой маршрута |
| TST-04 | `.ar.reanswer` (Лайкерт) | тест ~33 строки | info | оставить: объём — ожидаемый payload |

Сомнение (процесс, не берём в треке): бриф заказал проверки одного сценария на двух уровнях (критерии 11, 17, «один тест на уровне UC») — шаблон брифа мог бы требовать сценарий на одном уровне, а у вызывающего — только проводку. Решение — запись в `discussion.md` при хвостах приёмки трека.

### `dmg-test-designer` — круг по ревью (2026-12-08)

Red-тест защиты: `.ar.answer.test.ts`, «повреждённая запись» — `it.each` по `answer`, `keepAnswer`, `skipClarification`, `goBack` на записи с текущим вне `route` (красные три, `goBack` уже бросал). Удалены 11 дублей — таблица в `summary.md`.

### `dmg-domain-author` — круг по ревью (Opus, 2026-12-08)

Приватный `current()` Ar (`{ question, index, total }`; нет текущего, вне пула или вне маршрута — исключение «…вне маршрута ответов») — в `respondentView`, `answer` (до `clarify`), `goBack`, `skipClarification`, `keepAnswer` после проверки статуса. Отдельной защиты «флаг без записи» нет: флаг ставится вместе с записью, текущий на маршруте — запись не снимается. Описания `AnswerUcDef` (и поля `answer`) и `questionCode` трёх UC поправлены; `QuestionnaireNavigation`, `QuestionnaireAnswer` — в `questionnaire.types.ts`. Гейт оркестратора: `check` 6276/0, граф 599/1014, `arch:check` чистый.
