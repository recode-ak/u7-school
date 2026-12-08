# Планы

**Назначение:** что планируем — этапы, направления роста, заготовки треков, долг и открытые вопросы. Сделанное — в [docs/](../docs/index.md) и архиве треков.

## Этапы и направления

- [stages.md](./stages.md) — решаешь, куда растёт продукт и что делать следующим
- [vision.md](./vision.md) — направления роста графа и манифестов: слои, каналы UI, процессы, развёртывание
- [system-landscape.md](./system-landscape.md) — думаешь о размещении, наблюдении или росте системы за пределы одного процесса
- [docs-strategy.md](./docs-strategy.md) — следующие шаги документации: запросы агента, описания для LLM, генерация
- [ui-manifests.md](./ui-manifests.md) — что ещё добавится к манифестам UI: карточка, матрица «роль × экран», превью

## Моделирование фич

- [feature-modeling.md](./feature-modeling.md) — моделируешь фичу до spec трека (черновик)
- [feature-model.md](./feature-model.md) — пишешь модель фичи по формату (черновик)

## Инициативы и заготовки треков

- [metrics-system.md](./metrics/metrics-system.md) — видение: что и откуда собираем о человеке, как модули складывают это в профиль
- [metrics-conception.md](./metrics/metrics-conception.md) — замысел метрик студента: категории, шкала, веса, формулы
- [peer-review-system.md](./metrics/peer-review-system.md) — что модуль `peer-review` собирает по мероприятиям школы
- [digital-passport.md](./metrics/digital-passport.md) — концепция цифрового паспорта
- [contribution-system.md](./contribution-system.md) — концепция системы вклада
- [schools-system.md](./schools-system.md) — концепция системы школ
- [sessions-system.md](./sessions-system.md) — концепция системы сессий
- [tasks-system.md](./tasks-system.md) — концепция системы задач и уведомлений
- [content-management.md](./content-management.md) — видение управления учебным контентом
- [course-module-history.md](./course-module-history.md) — заготовка трека истории модулей курса
- [multi-enrollment.md](./multi-enrollment.md) — несколько курсов и школ одновременно: заготовка spec (п. 20а очереди), § 0 — треку п. 20
- [my-profile.md](./my-profile.md) — вход для модуля «Мой профиль»
- [dmg-ui-form.md](./dmg-ui-form.md) — вход для трека формы: каналонезависимый движок и мастер чата
- [dmg-ui-tg-rich.md](./dmg-ui-tg-rich.md) — вход для трека структурного текста и «богатых» сообщений Telegram
- [ui-screen-logic.md](./ui-screen-logic.md) — вход для трека логики экрана: текст, граф, проверка
- [test-audit.md](./test-audit.md) — вход для трека аудита тестов «польза на тест»
- [state-for-agents.md](./state-for-agents.md) — вход трека: состояние из графа под агента-разработчика (пути к коду, сжатие, каталоги на модуль)
- [graph-queries.md](./graph-queries.md) — вход трека запросов к графу (`show`, `impact`, `who-calls`)
- [stream-late-enrollment.md](./stream-late-enrollment.md) — вход трека: зачисление в идущий поток и возврат студента (D-DEBT-4)
- [dmg-cli.md](./dmg-cli.md) — вход трека `dmg-cli`: ручной вызов UC вместо `scripts/call-uc.ts` (C-DEBT-42)
- [sensitive-replay-logs.md](./sensitive-replay-logs.md) — вход трека `dmg-core`: чувствительное в хранилище повторов и логах (DEBT-8, DEBT-3), метка служебного поля `F.service`
- [deferred-features.md](./deferred-features.md) — журнал отложенных фич

## Долг и обсуждение

- [Долг](./debt/README.md) — заводишь, разбираешь или гасишь запись долга
- [К обсуждению](./discussion.md) — сомневаешься в принятом решении или есть идея, ещё не решённая
