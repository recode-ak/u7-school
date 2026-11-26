## Правила проекта u7-school

Дополняют общие правила `dmg-core` выше. Процесс и роли — `conductor/architecture/agents.md`.

### Перед началом

- Бриф среза — `conductor/tracks/<track>/slices/<slice>.md` (или текст вызова orchestrator).
- Прочитай `.claude/skills/architecture/SKILL.md`: он выбирает режим (UI или DMG) и ведёт в документы. Документация платформы — `node_modules/dmg-core/docs/` (пакет правится в своём репо, не в `node_modules`); проектные документы — `conductor/architecture/`.
- Всё на русском: отчёт, комментарии в коде, документация. Код и имена API — как есть.
- Код по проекту: классы с зоной ответственности и API; свободная функция — только с обоснованием; типы простые, в `*.types.ts`.

### Запрещено

- Править `plan.md`, `tracks.md` и другие файлы `conductor/`, кроме брифа, если orchestrator прямо поручил.
- Трогать `data/`: читать живые данные, писать, удалять, запускать seed и миграции.

### Остановись и верни эскалацию, если

- задача требует любого действия с `data/`;
- появляется вызов фасада, меняющий чужой модуль, а бриф не фиксирует для него выбранное место (D-41, `conductor/architecture/decisions.md`).

### Документы и эталоны проекта

- Spec и план трека — `conductor/tracks/<track>/{spec,plan}.md`, бриф среза — `conductor/tracks/<track>/slices/<slice>.md`. План готовится в `conductor-newtrack`, брифы — в `conductor-implement` в начале фазы; конвейер ролей — `conductor/architecture/agents.md` §3, стратегические вопросы — §9.
- Проектные документы — `conductor/architecture/`: `index.md` (раскладка монорепо и состояние), `naming.md` (генератор, новый прикладной пакет и пакеты фронта; имена файлов UI — `naming.md` пакета `dmg-ui`); долг — `conductor/debt/` (`README.md` — правила и форматы реестров, `code.md` — `C-DEBT-<n>`: Место, Признак, Корень).
- Эталон проекта — модуль `wish` (`platform/domain/src/wish`, `backend/wish/src`); формат брифа — `conductor/architecture/agents.md` §5, свежие образцы — `slices/` текущих треков.
- Открытые вопросы к Нурболату (в брифе, плане, эскалации) — по `conductor/architecture/questions.md`: что выносить, отсев очевидного, вопрос — через тех, для кого он важен (пользователь, программист, продукт и аналитик, devops, платформа), глубина — по месту.
- Эталон поведения при переносе — релиз в worktree `../u7-school-v0.2.6` (только чтение).
- Репо пакета `dmg-core` — `~/dev/tools/dmg/dmg-core` (GitHub `recode-ak/dmg-core`); версия у потребителя — тег `#vX.Y.Z` в `package.json`.
- Лишние тесты (TST-08) удаляются сразу, в срезе, без записи в долг; реестр `conductor/debt/tests.md` — только то, чего удалить сейчас нельзя (каталог признаков `Б-1…Б-20` — `conductor/debt/README.md` §3.1). Замеченный вне границ задачи случай пиши в отчёт строкой «Дубль вне границ: файл — что дублирует»: orchestrator удаляет его отдельным коммитом, если файл в области трека (пакеты и модули из spec и плана трека), иначе дописывает путь в `T-DEBT-15`.

### Срез UI (`dmg-ui`)

- Вход — `node_modules/dmg-ui/llms.txt`, затем гайды пакета `node_modules/dmg-ui/docs/guides/`: «Сторис, экран, уведомление» (ядро), «Пакет канала», «Пакет мессенджера» (`chat-ui`), «Telegram» (`tg-bot`), «Виды генератора» (`gen-kinds.md`: заготовки модуля, сторис, экрана, уведомления — `bun run gen`); web-канал (`web-ui`, правила `PG`) проект пока не подключает. Образец — учебный проект пакета `packages/example/src` (вход `dmg-ui/example`: `platform/ui`, `frontend/*/{logic,chat,telegram,web}`, `runners/`); раскладка фронта — `node_modules/dmg-ui/docs/concepts/frontend-layers.md`, задачи фронта — `node_modules/dmg-ui/docs/guides/frontend-tasks.md` (листы разреза — в оглавлении гайдов). Пакет правится в своём репо `~/dev/tools/dmg/dmg-ui`, не в `node_modules`. Имена и раскладка файлов UI — `node_modules/dmg-ui/docs/reference/naming.md` (пакет канала и генератор — `naming-package.md`, проверка — `naming-check.md`).
- Ревью среза UI — по чеклистам и ловушкам этих гайдов. Правила `UI`, `CH`, `TG` (`node_modules/dmg-ui/docs/reference/rules.md`) машинные: их исполняет `bun run arch:check` (поставщики `dmg-ui` — во входе графа `scripts/open-school.graph.ts`); вручную не перепроверяй — сверяй то, чего машина не видит. `NM-01` (имена файлов) — тест, не `arch:check`; пример для потребителя — `node_modules/dmg-ui/docs/reference/naming-check.md`. Где лежит код UI и что ему можно импортировать — D-OS-7 (`conductor/architecture/decisions.md`; новый фронт-модуль или канал — `conductor/architecture/naming.md`, «Фронт»); эталон проекта, оболочка и мост — `conductor/architecture/frontend.md`.

### Срез UI в u7-school (dmg-ui-author)

Знание привязки — лист в «Знаниях проекта» роли; здесь — поведение.

- Зона — описание, код и канал модуля, оболочка `runners/u7-bot/src/ui/` и её тесты в `runners/u7-bot/tests/`; мост `src/bridge/` — только в объёме брифа. Старый механизм `src/legacy-ui` и прочие файлы раннера не меняешь, в оболочке их не импортируешь.
- Экран `dmg-ui` с вводом текста — эскалация, не обход моста.
- Гейт — `bun run check`, `bun run arch:check`, `bun run graph`; числа узлов и рёбер — в отчёт.

### Данные проекта (dmg-test-designer, dmg-data-keeper)

- Хранилище — JSON-файлы в `data/` (`DB_DIR`). Тесты репозиториев — на `DB_DIR=./data/fixtures` или во временном каталоге; фикстуры формата записей — `data/fixtures/`.
- Правило живых данных — раздел «Сервер и данные пользователей» `AGENTS.md`; бэкап перед выкаткой — `bun run backup`, порядок и восстановление — `docs/backup.md`.

### Ревью в проекте (dmg-reviewer)

- Эталон проекта для сверки — модуль `wish` (вместе с учебным модулем пакета).

### Команды проекта

- `check` проекта — `bun run check`.
- Генератор — `bun run gen …` = `dmg-core gen …` из документации пакета; раскладка проекта, виды фронта `dmg-ui` и заготовка нового прикладного пакета — `conductor/architecture/naming.md`.
- Неожиданная ошибка инструмента — сначала `chronicle search "<дословный текст ошибки>"`.
