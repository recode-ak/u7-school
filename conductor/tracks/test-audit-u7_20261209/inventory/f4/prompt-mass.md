# Ф4 · массовый проход по признакам — `platform/domain` (удаление по точному списку)

Трек `test-audit-u7_20261209` (u7-school). Удаляешь тесты строго по списку ниже — решения уже приняты, суждение не нужно. Ничего сверх списка не удаляй и не переписывай. Нашёл, что пункт списка не совпадает с файлом (нет такого `it`, `it` проверяет другое) — не трогай его, опиши в отчёте.

Пути — от `platform/domain/src/`.

## 1. Удалить файлы целиком (тест читает объявление: состав модуля, `dependsOn`, расписание Job — держат `arch:check` и снимок `docs/state`)

- `course/course.module.test.ts`
- `peer-review/peer-review.module.test.ts`
- `questionnaire/questionnaire.module.test.ts`
- `user/user.module.test.ts`
- `wish/wish.module.test.ts`
- `open-school.app.test.ts`
- `questionnaire/questionnaire/job/sweep-abandoned-questionnaires.job.test.ts`
- `stream/student/job/session-sweep.job.test.ts`

`git rm <файл>` не делай — удаляй файл обычным `rm`; коммит сделает оркестратор.

## 2. `stream/stream.module.student.test.ts`

Удалить `it`: «состав: агрегаты, UC, две реакции, шесть Job и зависимости»; «чтения экранов видны UI (UI-11)…»; «список студентов потока и история шагов видны UI…»; «решение по заявке: approve и decline…»; «возврат выбывшего: команда пользователя…»; «команды занятия видны UI (UI-11, UI-12)…».

Оставить `it` «контракт не экспортирует классы и DQS (D-45)». Убрать ставшие неиспользуемыми константы (`STUDENT_UC`, `STREAM_UC`, `GROUP_PARTICIPANT_UC`, `STREAM_NUMERATOR_UC`), импорты и комментарий «Единственный тест состава модуля…». Имя `describe` поправить по оставшемуся смыслу (например, «StreamModule — контракт»).

## 3. `course/step/step.state.test.ts`

Удалить `describe('StepState — даты и фолбэки (D-36)')` целиком (3 `it`: фолбэк `updatedAt`/`version` — фреймворк `BaseEntityFields`; «запись нового формата проходит как есть» — приём полей). Убрать ставшие неиспользуемыми помощники и импорты; остальные `describe` файла не трогать (в них якоря).

## 4. Policy: «без субъекта — denied» (фреймворк: `dmg-core` `src/domain/policy/rule.ts:106` отказывает при `subject === undefined` до проверки правила)

Удалить `it`:
- `wish/wish/wish.policy.test.ts` — «без субъекта (гость, system без человека) — denied»
- `course/module/module.policy.test.ts` — оба «без субъекта (гость) — denied»
- `stream/student/student.policy.test.ts` — «без субъекта (гость) — denied» и три «без субъекта (гость-вызывающий) — denied»
- `peer-review/review-campaign/review-campaign.policy.test.ts` — «без субъекта (гость, system) — denied»
- `peer-review/review/review.policy.test.ts` — «без субъекта — denied»
- `questionnaire/questionnaire/questionnaire.policy.test.ts` — два `it` «без субъекта — denied» (у `isRespondent` и `isAdmin`); в двух `it.each` «%s — denied» (у `canAccess` и `canListFor`) — убрать строку `['без субъекта', undefined]`, остальные строки оставить
- `stream/stream/stream.policy.test.ts` — «без субъекта — denied» (два) и «без субъекта (гость-вызывающий) — denied» (два); в `it` «чужой ментор и без субъекта — denied» — убрать строку `expect(canDecideRequests.evaluate(undefined, ctx)…)`, имя — «чужой ментор — denied»
- `stream/group-participant/group-participant.policy.test.ts` — «без субъекта (гость-вызывающий) — denied»

**Не трогать** `questionnaire.policy.test.ts` `describe('QuestionnairePolicy.hasRespondent')` «системный вызов без человека — denied» — это своё правило с текстом отказа.

## 5. `stream/stream/stream.policy.test.ts` — `label` против литерала

Удалить `it` «метка правила — все три вида субъекта».

## Не трогай

Прод-код, другие тесты, `conductor/`, `data/`, `node_modules/`. Не коммить. Типы не ослабляй.

## Готово

- `bunx biome check --write <изменённые файлы>` (только форматирование и неиспользуемые импорты), затем `bunx biome check <изменённые файлы>` — без ошибок.
- `bunx tsc --noEmit -p platform/domain` — без ошибок.
- `CI=true bun test platform/domain` — 0 fail; число тестов — в отчёт.
- Отчёт: по каждому пункту 1–5 — сделано / не совпало (что именно); итог команд.
