## Правила проекта u7-school

Дополняют общие правила `dmg-core` выше. Процесс и роли — `process/agents.md`.

### Перед началом

- Бриф среза — `conductor/tracks/<track>/slices/<slice>.md` (или текст вызова orchestrator); формат брифа — `process/agents.md` §5, образцы — `slices/` текущих треков.
- Прочитай скил `architecture` (`.claude/skills/architecture/SKILL.md`): режим (UI или DMG) и документы.
- Код: классы с зоной ответственности и API; свободная функция — только с обоснованием; типы простые, в `*.types.ts`.
- Отчёт, комментарии, документы — на русском. Неожиданная ошибка (сборка, тесты, git, окружение) — до починки `chronicle search "<текст ошибки>"`.

### Запрещено

- Править файлы `conductor/` (`plan.md`, `tracks.md` и др.), кроме брифа по прямому поручению orchestrator.
- Править `dmg-core`, `dmg-ui` в `node_modules` — правка в их репо по `process/platform-edit.md`.
- Трогать `data/`: читать живые данные, писать, удалять, запускать seed и миграции; задача требует этого — эскалация.

### Документы и эталоны проекта

- Состояние проекта (общий блок `dmg-core` выше, «Где искать») — `docs/state/`, вход `docs/state/index.md`.
- Документы проекта — вход `llms.txt`; долг — `roadmap/debt/README.md`; конвейер ролей — `process/agents.md` §3, стратегические вопросы — §9.
- Эталон — модуль `wish` (`platform/domain/src/wish`, `backend/wish/src`); эталон поведения при переносе — релиз в worktree `../u7-school-v0.2.6` (только чтение).
- Открытые вопросы к Нурболату (бриф, план, эскалация) — по `process/questions.md`.
- Лишние тесты (TST-08) — без записи в долг; в `roadmap/debt/tests.md` — только то, чего удалить сейчас нельзя (признаки `Б-1…Б-20` — `roadmap/debt/README.md` §3.1). Случай вне границ задачи — строкой отчёта «Дубль вне границ: файл — что дублирует».

### Срез UI (`dmg-ui`) (роли: dmg-tech-lead, dmg-test-designer, dmg-ui-author, dmg-ux, dmg-reviewer)

- Вход — скил `dmg-ui`; фронт проекта (эталон, оболочка, приём апдейтов, запреты кода) — `docs/architecture/frontend.md`.
- Постановка среза UI содержит раздел «Читаемость графа» — `node_modules/dmg-ui/docs/process.md` § 3.

### Срез UI в u7-school (роли: dmg-ui-author)

- Зона — описание, код и канал модуля, оболочка `runners/u7-bot/src/ui/` и её тесты в `runners/u7-bot/tests/`. Прочие файлы раннера (`infra`, `config`, `main.ts`) — только в объёме брифа; в оболочке их не импортируешь (D-OS-7).
- Гейт — `bun run check`, `bun run arch:check`, `bun run graph`; числа узлов и рёбер — в отчёт.

### Данные проекта (роли: dmg-test-designer, dmg-data-keeper, dmg-api-author, migrator, dmg-security-auditor)

- Хранилище — JSON-файлы в `data/` (`DB_DIR`). Тесты репозиториев — на `DB_DIR=./data/fixtures` или во временном каталоге; фикстуры формата записей — `data/fixtures/`.
- Правило живых данных — раздел «Данные пользователей» `AGENTS.md`; бэкап перед выкаткой — `bun run backup`, порядок и восстановление — `docs/ops/backup.md`.

### Ревью в проекте (роли: dmg-reviewer)

- Эталон для сверки — модуль `wish` (вместе с учебным модулем пакета); срез UI — `docs/architecture/frontend.md` § 6.
- Diff `docs/state/` и `__snapshots__` — часть ревью: объявленное (состав, `callers`, `visible`, переходы, метки `F.sensitive`/`F.secret`) держит снимок, а не тест; расхождение с замыслом среза — замечание.
- Якоря: тест, названный в таблице «где покрыто» (`summary.md` трека, раздел «Якоря»), не удаляется последующими фазами без переноса ссылки; ревью фазы сверяет якоря прошлых фаз.

### Команды проекта

- `check` — `bun run check`; генератор — `bun run gen …` (= `dmg-core gen …`), раскладка проекта — `process/naming.md`.
