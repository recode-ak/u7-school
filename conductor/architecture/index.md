# Архитектура

**Назначение:** оглавление проектной технической документации u7-school: устройство монорепо, решения и правила, процесс агентов, UI. Платформа — входы пакетов `node_modules/dmg-core/llms.txt`, `node_modules/dmg-ui/llms.txt`; концепция приложения — [docs/index.md](../../docs/index.md).

## Устройство

- [layout.md](./layout.md) — ищешь, в каком пакете лежит ось, или что из приложения уже есть
- [frontend.md](./frontend.md) — пишешь UI на `dmg-ui` в этом проекте
- [naming.md](./naming.md) — создаёшь файл генератором или заводишь новый пакет бэка или фронта
- [extract.md](./extract.md) — выносишь модуль бэка, фронт-модуль канала или общий кирпич в свой репо
- [platform-edit.md](./platform-edit.md) — проекту нужна правка в `dmg-core` или `dmg-ui`

## Решения и правила

- [decisions.md](./decisions.md) — ищешь, почему в проекте принято так; запись — `bunx dmg-core docs show <ID>`
- [rules.md](./rules.md) — проверяешь, как правило пакета ложится на пакеты проекта
- [numbering.md](./numbering.md) — заводишь новый ID решения, долга или правила
- [Долг](../debt/README.md) — заводишь, разбираешь или гасишь запись долга
- [vision.md](./vision.md) — решаешь, как вписать работу в один граф системы и порядок этапов
- [system-landscape.md](./system-landscape.md) — думаешь о размещении, наблюдении или росте системы за пределы одного процесса
- [docs-strategy.md](./docs-strategy.md) — решаешь, где место доменному или техническому документу

## Процесс агентов

- [agents.md](./agents.md) — ведёшь трек оркестратором: кто куда пишет, гейт, связь с conductor
- [phase-modes.md](./phase-modes.md) — назначаешь режим фазы в плане или ведёшь спайк и прототип
- [environments.md](./environments.md) — работаешь в Claude Code или pi, передаёшь трек между средами
- [token-economy.md](./token-economy.md) — выбираешь модель и усилие шага, сжимаешь или сбрасываешь сессию
- [agent-roles.md](./agent-roles.md) — добавляешь, встраиваешь или обкатываешь роль агента
- [questions.md](./questions.md) — готовишь вопрос Нурболату
- [deepseek.md](./deepseek.md) — отдаёшь шаг роли в DeepSeek
- [team-roles.md](./team-roles.md) — распределяешь работу между людьми и агентами (черновик)
- [feature-modeling.md](./feature-modeling.md) — моделируешь фичу до spec трека (черновик)
- [feature-model.md](./feature-model.md) — пишешь модель фичи по формату (черновик)

## UI бота

- [ui-manifests.md](./ui-manifests.md) — разбираешься, что проект берёт из манифестов UI `dmg-ui`
- [ui/controller-to-dmg-ui.md](./ui/controller-to-dmg-ui.md) — переносишь контроллер старого UI на `dmg-ui`
- [ui/bot-architecture.md](./ui/bot-architecture.md) — правишь старый механизм бота до его перехода
