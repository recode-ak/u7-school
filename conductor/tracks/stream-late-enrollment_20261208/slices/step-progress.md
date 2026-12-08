# Бриф среза: step-progress (Фаза 1 — D-DEBT-7, D-DEBT-12)

**Назначение:** постановка среза Ф1 трека `stream-late-enrollment_20261208` — переход на ближайший незавершённый шаг (D-DEBT-7) и неизвестное место модуля в «Что дальше?» (D-DEBT-12). Читают `dmg-test-designer`, `dmg-domain-author`, `dmg-reviewer`, `dmg-data-keeper`.

Spec — ФР-8, ФР-9, критерии 9, 10 ([spec](../spec.md)). Режим — Стандарт.

## Границы

- Домен `platform/domain/src/stream/`: `step-completion.dcs.ts`, `stream/stream.ar.ts` (`stepPlace`), `student/student.ar.ts` (`completeStep`, `issueTail`), их тесты.
- Frontend: `frontend/streams/logic/src/choose-next/next-choice-reads.ts` (`NextChoiceReads.nextModule`; вызывается из `stream-next.scode.ts`, сам `stream-next.scode.ts` не меняется — в долге D-DEBT-12 путь указан неточно), тесты `stream-next.scode.test.ts`, `stream-next-chosen.scode.test.ts`, `streams-world.test-kit.ts`.
- Не трогать: `StreamContentSyncDcs` (`creditStep`, `completedAhead`), контракт `CompleteStepUcDef`, ошибки, события, `dependsOn`, `study-outcome.ncode.ts` (эталон, уже верный), `data/`.

## Решения

1. **«Ближайший незавершённый шаг» ищет DCS, а не `StudentAr`.** Порядок снимка знает `StreamAr`, статус шагов — `StudentAr`; Ar не знает чужой агрегат (DOM-*), DCS уже соединяет оба (`StepCompletionDcs` берёт `nextStepId` у потока). Сигнатура `StudentAr.completeStep(stepId, nextStepId, at)` не меняется: `nextStepId` — «куда идти», `undefined` — «дальше некуда».
2. **Новый `StreamAr.stepsAfter(stepId): readonly string[]`** — шаги снимка после `stepId` в порядке обхода, с теми же правилами дубликатов, что `stepPlace`; шага нет — `[]`. `StepPlace.nextStepId` остаётся (им пользуются `stepPlace` и `issueTail`).
3. **`StepCompletionDcs.completeStep`:** цель — первый из `stream.stepsAfter(stepId)`, для которого `student.hasCompleted(id)` ложно; не найден — `undefined` → `'finished'`: занятие закрывается `program_end`, событие `programFinished` (нужно ментору, `complete-step.uc.ts`). Дубля нет: событие только из ветки `nextStepId === undefined`, повтор — `already_completed`.
4. **`StudentAr.completeStep`:** `nextStepId` уже выдан и не `completed` → становится текущим (сейчас `currentStepId` меняется только при добавлении записи). Окончательно — по красному тесту.
5. **`issueTail` выводит застрявших без миграции:** берёт первый невыданный и незавершённый шаг после текущего (`stepsAfter` + `hasCompleted`) — повторная отметка выводит студента, у которого текущий шаг завершён, а следующий зачтён синхронизацией. Отдельный red-тест. Если автор сочтёт это выходом за срез — вернуть вопросом ревью, не расширять молча.
6. **Уровень перехода** (`transitionAfter`) — по месту завершённого шага, как сейчас: завершение урока или проекта определяет отмеченный шаг. Замечание для ревью.
7. **D-DEBT-12:** `NextChoiceReads.nextModule` — `place.ok` с `value === undefined` возвращает `{}`, как отказ чтения (образец `study-outcome.ncode.ts:40-51`). Новых ошибок и текстов нет.
8. **Авторы:** домен и правка `next-choice-reads.ts` — `dmg-domain-author` (Opus); `ScreenDef` и снимки не затронуты, `dmg-ui-author` не нужен. Режим `modulePlace: 'unknown'` в `streams-world.test-kit.ts` — работа `dmg-test-designer`.

## Шаги

- **`dmg-test-designer` (red)** — запустить, убедиться, что падают:
  - Ar (`student.ar.test.ts`, `StudentAr.completeStep`): уже выданный незавершённый `nextStepId` становится текущим.
  - DCS (`step-completion.dcs.test.ts`): шаги A, B, C; B зачтён `creditStep`; отметка A → текущий C, уровень по месту A; отметка C — без `STEP_NOT_CURRENT`.
  - DCS: A отмечается, B и C зачтены → `{ level: 'stream', completed: true }`, `programFinished` один раз, занятие `program_end`; повтор в новом занятии — `already_completed` без события.
  - DCS: предпоследний закрыт, последний зачтён — то же.
  - DCS: застрявший (текущий завершён, следующий зачтён) — повторная отметка текущего выдаёт ближайший незавершённый (`issueTail`).
  - `StreamAr.stepsAfter`: порядок через проекты и уроки, дубликат `stepId`, шага нет → `[]`.
  - `nextModule`: `ok(undefined)` → нет ни `nextModuleTitle`, ни `isLastModule`, `canChooseNext` истинно; то же в `stream-next-chosen.scode.test.ts`.
- **`dmg-domain-author` (Opus):** `StreamAr.stepsAfter`, `StepCompletionDcs`, при необходимости `StudentAr.completeStep` и `issueTail`, `next-choice-reads.ts`; `bun run scripts/agent-gate.ts`.

## Было → станет

| Было | Станет |
|---|---|
| DCS передаёт `place.nextStepId` (следующий в снимке) | DCS передаёт первый незавершённый после `stepId` |
| Следующий зачтён — текущий не двигается, студент застревает | Цель — незавершённый шаг, текущий меняется |
| Все дальнейшие пройдены, а `nextStepId` задан — не `finished` | `undefined` → `finished`, `programFinished`, `program_end` |
| `issueTail` берёт `stepPlace(current).nextStepId` | Первый невыданный и незавершённый после текущего |
| `nextModule`: `ok(undefined)` → `isLastModule: true` | `ok(undefined)` → `{}` |
| У `StreamAr` нет перечня «после» | `stepsAfter(stepId)` |

## Сохраняемое поведение

- Порядок отказов `StepCompletionDcs`: `STEP_NOT_IN_STREAM` раньше `STEP_NOT_ISSUED`; живость записи раньше повтора; `SESSION_REQUIRED` для повтора последнего шага после конца программы.
- Последний шаг потока → `{ level: 'stream', completed: true }`, один `programFinished`; уровни `step` / `lesson` / `project` — по месту завершённого шага.
- `creditStep` и предпросмотр `completedAhead` не меняются.
- «Что дальше?»: отказ чтения места → `{}`; `nextModuleId === undefined` → `isLastModule: true`; следующий модуль не читается → без названия и признака.
- Пересмотр тестов целиком (TST-08), ожидаются зелёными: `student.ar.test.ts` (`completeStep`, `completeStep — занятие`), `step-completion.dcs.test.ts` (все describe, «хвост расширенного снимка» — проверить на допущении `nextStepId`), `stream.module.student.test.ts`, `backend/stream/src/student/uc/complete-step.uc.test.ts`, `runners/assembly/tests/u7-app.student.test.ts`, `runners/u7-bot/tests/e2e/learning-step.e2e.test.ts`, `study-outcome.e2e.test.ts`, `study-step.scode.test.ts`, `program-step.scode.test.ts`, `stream-next.scode.test.ts`, `stream-next-chosen.scode.test.ts`, `study-outcome.ncode.test.ts`. Удалений не ожидается.

## Живые записи (`dmg-data-keeper`, только чтение)

По студентам в статусе «учится»: (1) текущий шаг `completed`, а после него в снимке есть незавершённый (застрявшие); (2) шаги `content_sync` впереди текущего (`completedAhead`); (3) все шаги `completed` без закрытия `program_end`. Число записей и поток, без идентификаторов. Миграция не ожидается (решение 5); иначе — протокол опасной задачи.

## Правила

DOM-* (границы агрегата, DCS между агрегатами); TST-08, TST-05; CODE-04; `process/rules.md` — классы с API, без новых функций-хелперов сверх `transitionAfter`.

## Критерии приёмки

- «Пройденный шаг впереди» красный до правки, зелёный после (Ar и DCS); после `creditStep` отметка — переход на ближайший незавершённый, без `STEP_NOT_CURRENT`.
- Все дальнейшие пройдены → `finished`, `programFinished` один раз, `program_end`.
- `nextModule` при `ok(undefined)` — без `isLastModule`, тест в обоих экранах.
- Ни один тест базовой линии не удалён без строки «что защищал → где покрыто».
- `bun run check` и `agent-gate` зелёные.

## Отчёты

### Red — `dmg-test-designer` (Sonnet)

13 red: Ar — выданный незавершённый `nextStepId` становится текущим (переписан тест «currentStepId не меняется»; добавлена характеризация «следующий уже завершён — текущий не меняется»); DCS — 6 сценариев (B зачтён → C; отметка C без `STEP_NOT_CURRENT`; граница урока — уровень по месту A; все дальнейшие зачтены и «предпоследний закрыт, последний зачтён» → `stream`, `programFinished` один раз, `program_end`; застрявший → `issueTail`); `StreamAr.stepsAfter` — 4; «Что дальше?» и «Итог выбора» при `ok(undefined)` — 2. Test-kit: `modulePlace: 'unknown'`, `withUnknownModulePlace()`. Удалений нет, дублей вне границ нет. Дубликат в `stepsAfter` — по первому вхождению во всём порядке, без повторов (решение оркестратора).

### Green — `dmg-domain-author` (Opus)

`StreamAr.stepsAfter`; `StepCompletionDcs.firstOpenAfter` (приватный) — цель `completeStep` и `issueTail`; `StudentAr.completeStep` — выданный незавершённый `nextStepId` становится текущим; `NextChoiceReads.nextModule` — `ok(undefined)` → `{}`. Тесты не менялись. Гейт и `check` оркестратора — зелёные, 6422 pass / 0 fail.

Сомнения → ревью: (1) `issueTail` при ближайшем незавершённом, уже выданном, но не текущем — `already_completed` без перевода (после правки Ar такое состояние не возникает; есть ли в живых данных — `dmg-data-keeper`); (2) решение 6 — уровень `lesson` не выдаётся, если последним в уроке был зачтённый шаг.

### Живые записи — `dmg-data-keeper` (Sonnet)

Формат state и снимков не меняется, откат безопасен. Новая логика лечит застрявших (повторной отметкой) и шаги `content_sync` впереди текущего. Не лечит: застрявший с уже выданным ближайшим шагом (`issueTail` → `already_completed`) и «все шаги пройдены без `program_end`». Проверка на сервере (2026-12-08, только чтение, скрипт через stdin, разрешение Нурболата): 9 потоков, 2 идут, 14 студентов учатся; застрявших, тупиков, незакрытых программ, «выдан, но не текущий», текущих вне снимка — 0. Миграция и правка данных не нужны; резервная копия перед выкаткой — по обычному порядку релиза.

### Ревью — `dmg-reviewer` (Sonnet)

0 error, 0 major. Minor: (1) TST-08 — тест Ar «следующий уже завершён — текущий не меняется» характеризует состояние, которое DCS больше не передаёт → оставлен: закрепляет контракт Ar, ветка в коде есть; (2) CODE-04 — `stepsAfter` пересобирает порядок на вызов → оставлено: O(n) на отметку при малом снимке. Вопрос: решение 6 (уровень по месту отмеченного шага) — ограничение, не дефект → хвост трека: переход уровня `lesson` не показывается, если последним в уроке был зачтённый синхронизацией шаг. Сомнение `issueTail` — `already_completed` верно; живых записей с таким состоянием нет.
