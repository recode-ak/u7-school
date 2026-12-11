# Задачи: «Мои задачи: решения организатора»

Состояние работы — отметки. Процесс — `docs/product/processes/feature.md`; карта — [work/maps/tasks.md](../maps/tasks.md).

## Моделирование — `spec.md`

- [x] 1. Рамка → product
- [x] 2. Истории → персоны: Бахыт «вниз», Бахыт «вверх», Айгерим (задания)
- [x] 3. Отбор, критерии, масштаб → product
- [x] 4. Сценарии → ux
- [x] 5. Сведения на шагах → ui
- [x] 6. Модель → domain-modeler
- [x] 7. Заключительный круг → все (круг 1 и круг 2 — карточки)
- [x] 8. Утверждение по саммари → человек (`product`) — «дальше» 2026-12-11

- [x] Вопросы 1–3 решены Нурболатом: фасад задач, «Оставить», сверка; задание «карточка с кнопками» — круг 2 spec

## Проектирование — `plan.md`

- [x] 1. Проверка модели → tech-lead домена, tech-lead UI
- [x] 2. Устройство → tech-lead'ы, architect (связь — фасад задач, решение Нурболата)
- [x] 3. Нарезка → tech-lead
- [x] 4. Условные взгляды → data-keeper, security-auditor
- [x] 5. Сверка со spec → product
- [x] 6. Заключительный круг → все
- [x] 7. Утверждение по саммари → человек (`tech-lead`) — «дальше» 2026-12-11

## Ф1. Ядро задач и заявка в группу насквозь

- [x] Бриф Ф1 → tech-lead'ы домена и UI, test-designer — `briefs/1-core-join-request.md`
- [x] Домен `task`: state, Ar, Policy, `openTasks`, `closeTasks`, `listMyTasks` → test-designer, developer (домен) — US «вниз» 1, 2; «вверх» 1, 4
- [x] Бэк `task`, сборка, файл данных → developer (прикладной слой) — служебная
- [x] Реакции потоков: заявка → открыть, решение → закрыть → test-designer, developer — US «вниз» 4, «вверх» 5
- [x] UI `tasks`: экран «Мои задачи», карточка заявки, пусто, листание → test-designer, developer (UI) — US «вниз» 2, «вверх» 4
- [x] Меню: «📋 Мои задачи (N)»; канал: `/tasks` → developer (UI, канал) — US «вверх» 4
- [x] Гейт фазы, ревью Ф1 → менеджер, reviewer — `reviews/1-core-join-request.md`; исправления `8fc61843d`

## Ф2. Участники без основания

- [x] Бриф Ф2 → tech-lead'ы домена и UI, test-designer, data-keeper, security-auditor — `briefs/2-outsiders.md` (две комнаты: домен, затем UI)
- [x] `keep`, `keptAt`, `outsiderKept`, `keepOutsider` → test-designer, developer (домен) — US «вниз» 3, «вверх» 3
- [x] Реакция: участники без основания → открыть / закрыть при пустом списке → test-designer, developer — US «вниз» 3
- [x] UI: строка вида «без основания», «✅ Оставить» на экране → test-designer, developer (UI) — US «вверх» 3
- [x] Гейт фазы, ревью Ф2 — `reviews/2-outsiders.md`; правки в коммитах Ф3 `1c22dfc82`, `5b4fba587`

## Ф3. Сверка

- [x] Бриф Ф3 → tech-lead'ы, test-designer, data-keeper, security-auditor — `briefs/3-sync.md` (две комнаты: домен и сборка; мир)
- [x] `syncTasks`, DCS сверки → test-designer, developer (домен) — US «вниз» 1
- [x] `findPendingRequests()`, задание `sync-organizer-tasks`, ребро сборки → test-designer, developer — К-8
- [x] Мир `organizer-tasks` для ручной проверки → test-designer, developer (комната 2) — К-8, служебная
- [x] Гейт фазы, ревью Ф3 — `reviews/3-sync.md`; исправления `e82e94ccc`

## Ф4. Ушедший и получивший основание — сразу (по приёмке, вопрос 1 — A)

- [x] Бриф Ф4 → tech-lead'ы, test-designer, data-keeper — `briefs/4-immediate-close.md` (`34acffa0a`)
- [x] Событие выхода из группы, реакции «вышел» и «зачислен» → `closeTasks` → test-designer, developer — К-3 «сразу» (`6e9413cba`)
- [x] Гейт фазы, ревью Ф4 → менеджер, reviewer — `reviews/4-immediate-close.md` (принять; заметки 1–3 — `786e4fe7b`)

## Приёмка

- [x] Полный гейт `bun run check` — зелёный после Ф4 и правок по ревью: 5569 pass, 0 fail
- [x] Приёмка глазами пользователя: персоны, ux, ui, product — `acceptance.md`; ответы человека 1 — A (Ф4), 2 — A; хвосты — «Шаг 5»
- [x] Ручная проверка — готовность к ней: как запустить (сама проверка — человек) — `album.md`, «Ручная проверка — как запустить»
