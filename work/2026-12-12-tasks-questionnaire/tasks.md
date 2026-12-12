# Задачи: Т2 «Незавершённая анкета»

Состояние работы — отметки. Процесс — `node_modules/dmg-core/docs/product/processes/feature.md`; карта — [work/maps/tasks.md](../maps/tasks.md). Режим — Автопилот; вложенная комната координатора (вопросы Нурболату — через него, SendMessage «Хвосты D-DEBT-39 после 0.22.0»).

## Моделирование — `spec.md`

- [x] 1. Рамка → product (координатор; уточнение — likert отложен)
- [x] 2. Истории → персоны: Айгерим «вниз», Айгерим «вверх» (задания)
- [x] 3. Отбор, критерии, масштаб → product
- [x] 4. Сценарии → ux
- [x] 5. Сведения на шагах → ui
- [x] 6. Модель → domain-modeler
- [x] 7. Заключительный круг → все
- [x] 8. Утверждение по саммари → человек (`product`) — «Утверждаю» 2026-12-12 (q_dxig55hhg8); вопросы 1–3 — q_cpt4gm1t7r

## Проектирование — `plan.md`

- [x] 1. Проверка модели → tech-lead домена, tech-lead UI
- [x] 2. Устройство → tech-lead'ы, architect (связь анкеты → задачи по D-OS-19)
- [x] 3. Нарезка → tech-lead
- [x] 4. Условные взгляды → data-keeper, security-auditor
- [x] 5. Сверка со spec → product
- [x] 6. Заключительный круг → все
- [x] 7. Утверждение по саммари → человек (`tech-lead`) — «Утверждаю» 2026-12-12 (q_7tvf3vmwz0)

## Ф1. Дело анкеты насквозь

- [x] Бриф Ф1 → tech-lead'ы домена и UI, test-designer — `briefs/1-questionnaire-task.md`
- [x] Вид `questionnaire.complete`, `dependsOn`, ER открыть/закрыть → test-designer, developer (домен) — «вниз» US-2, US-6; «вверх» US-2, US-9
- [x] Карточка анкеты, «Продолжить», «Прервать», пусто → test-designer, developer (UI, канал) — «вверх» US-3; «вниз» US-6
- [x] Гейт фазы, ревью Ф1 → менеджер, reviewer — `reviews/1-questionnaire-task.md` (принять после правок; правки `66a09456f`)

## Ф2. Сверка с исполнителем у дела

- [x] Бриф Ф2 → tech-lead домена, test-designer, data-keeper — `briefs/2-sync.md`
- [x] `syncTasks` / `TaskSyncDcs` — `items[].executorIds`; перевод `SyncOrganizerTasksJob` → test-designer, developer — служебная (поведение сохраняется)
- [x] Job `syncQuestionnaireTasks`, порт `findInProgress` → test-designer, developer — К-8
- [x] C-DEBT-91: запись «решено в Т2» → менеджер — служебная
- [x] Гейт фазы, ревью Ф2 — `reviews/2-sync.md` (принять; заметки 1, 3–5 — первым шагом Ф3)

## Ф3. Без закрытия по простою

- [x] Бриф Ф3 → tech-lead'ы домена и UI, test-designer, data-keeper — `briefs/3-no-timeout.md`
- [x] Агрегат анкеты: две ступени напоминания, без закрытия; Job `remindIdleQuestionnaires`; уход `abandonWarning` → test-designer, developer — «вниз» US-1, US-3, US-4; «вверх» US-1, US-4–US-6
- [x] UI: текст напоминания, уход `questionnaireWarning` и `questionnaireClosed`, текст экрана желания → test-designer, developer — «вниз» US-7; «вверх» US-7, US-8
- [x] Гейт работы (`bun run check`), ревью Ф3 — `reviews/3-no-timeout.md` (принять после правок; правки `c2a6d4841`, check зелёный 78 с)

## Приёмка

- [x] Глазами пользователя → персоны «вниз», «вверх», ux, ui, product — `reviews/acceptance.md`; тексты `4450542b3`
- [x] Итог против плана → architect — `reviews/architecture.md` (согласен с замечаниями; 3–4 — `c2a6d4841`, 1–2 — documentalist)
- [x] Ручная проверка (путь человека менялся) → автопилот: checkpoint сам — сквозные тесты бота, `world:check`, снимки
- [x] Хвосты — тексты приёмки `4450542b3`, правки ревью; кандидаты — DISC-OS-49…51, D-DEBT-40, deferred § 4

## Закрытие работы

- [x] Знание оседает → documentalist (`2dde4c720`): `platform/domain/docs/questionnaire.md` § 6, `platform/domain/docs/task.md` § 3, § 7, `platform/ui/docs/tasks.md`, `platform/ui/docs/questionnaire.md` § 1, `docs/roadmap/tasks-system.md` (вопрос 5), C-DEBT-91, состояние
- [ ] Итог `summary.md` → менеджер (шаги выпуска для координатора)
- [x] Фасилитация — `facilitation.md`, `3f1bba00c`; вопрос человеку о фразе напоминания — через координатора
- [ ] Архив — координатор при слиянии / выпуске (D-OS-21)
