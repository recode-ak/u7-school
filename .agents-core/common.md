## Правила проекта u7-school

Дополняют общие правила `dmg-core` выше. Процесс и роли — `conductor/architecture/agents.md`.

### Перед началом

- Бриф среза — `conductor/tracks/<track>/slices/<slice>.md` (или текст вызова orchestrator).
- Прочитай `.claude/skills/architecture/SKILL.md`: он выбирает режим (UI или DMG) и ведёт в документы. Документация платформы — `node_modules/dmg-core/docs/` (пакет правится в своём репо, не в `node_modules`); проектные документы — `conductor/architecture/`.
- Всё на русском: отчёт, комментарии в коде, документация. Код и имена API — как есть.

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

- Вход — `node_modules/dmg-ui/llms.txt`, затем гайды пакета `node_modules/dmg-ui/docs/guides/`: «Сторис, экран, уведомление» (ядро), «Пакет канала», «Пакет мессенджера» (`chat-ui`), «Telegram» (`tg-bot`), «Виды генератора» (`gen-kinds.md`: заготовки модуля, сторис, экрана, уведомления — `bun run gen`); web-канал (`web-ui`, правила `PG`) проект пока не подключает. Образец — учебный проект пакета `packages/example/src` (вход `dmg-ui/example`: `platform/ui`, `frontend/*/{logic,chat,telegram,web}`, `runners/`); раскладка фронта — `node_modules/dmg-ui/docs/concepts/frontend-layers.md`, задачи фронта — `node_modules/dmg-ui/docs/guides/frontend-tasks.md`. Пакет правится в своём репо `~/dev/tools/dmg/dmg-ui`, не в `node_modules`. Имена и раскладка файлов UI — `node_modules/dmg-ui/docs/reference/naming.md`.
- Ревью среза UI — по чеклистам и ловушкам этих гайдов. Правила `UI`, `CH`, `TG` (`node_modules/dmg-ui/docs/reference/rules.md`) машинные: их исполняет `bun run arch:check` (поставщики `dmg-ui` — во входе графа `scripts/open-school.graph.ts`); вручную не перепроверяй — сверяй то, чего машина не видит. `NM-01` (имена файлов) — тест, не `arch:check`; пример для потребителя — `naming.md` §7. Где лежит код UI и что ему можно импортировать — D-OS-7 (`conductor/architecture/decisions.md`; новый фронт-модуль или канал — `conductor/architecture/naming.md`, «Фронт»); эталон проекта — UI-модуль `school`: описание `platform/ui/src/school`, код `frontend/school/logic`, канал `frontend/school/chat`, оболочка `runners/u7-bot/src/ui/`.

### Срез UI в u7-school (dmg-ui-author)

Роль `dmg-ui-author` — из пакета `dmg-ui` и нейтральна к проекту; здесь — её привязка к u7-school.

- **Слои и пакеты** (D-OS-7, `conductor/architecture/decisions.md`; новый фронт-модуль или канал — `conductor/architecture/naming.md`, «Фронт»): описание — `@u7-scl/ui`, код модуля — `@u7-scl/fe-<m>`, канал — `@u7-scl/fe-<m>-<канал>`; места слоёв — секция `layers` `.dmg/config.json`; разрешённые npm-пакеты по слоям — `overrides` в `biome.json`. Ядро платформы для описания — `@u7-scl/kernel`. `@u7-scl/assembly` в пакетах фронта не импортируется.
- **Эталон** — UI-модуль `school`: описание `platform/ui/src/school/` (`school.ui-module.ts`, `explore-school/explore-school.story.ts`, `explore-school/school-*.screen.ts`), код `frontend/school/logic/src` (`school-codes.ts`, `explore-school/school-*.scode.ts`), канал `frontend/school/chat/src` (`school-chat.views.ts`, `explore-school/school-*.view.ts`). Сторис `explore-school` — хаб и три экрана («Инфо», «Отзывы», «Сообщество»): пример критерия «экран, а не сторис».
- **Оболочка бота** — `runners/u7-bot/src/ui/`: `open-school-bot.ui-app.ts`, `open-school-bot.graph.ts` (`OpenSchoolBotGraph`), `open-school-bot-codes.ts`, `open-school-bot-views.ts`; вход графа проекта — `scripts/open-school.graph.ts` (`bun run graph`). Сигналы сообщества — `open-school-bot.community.ts`, действие — UC от имени системы (UC пишут `dmg-domain-author`, `dmg-api-author`).
- **Старый механизм** — `runners/u7-bot/src/legacy-ui` (D-OS-5): не меняешь, оболочка `src/ui/` его не импортирует. Файлы раннера вне `src/ui/` — не твоя зона; исключение — тесты оболочки: им открыт `runners/u7-bot/tests/` (вне зон `NM-01`).
- **Мост перехода** — `runners/u7-bot/src/bridge/` (`SchoolBridge` — порядок сборки, `SchoolBridgeController`), только в объёме брифа. Выход сторис в старый механизм — строка `LEGACY_EXIT_CODES` (`bridge.const.ts`); чей апдейт — `UpdateRoutes`: ожидающему вводу старого, иначе живому экрану. Следствия: `/start`, команды и меню — у старого механизма; `/back`, `/cancel` на живом экране не работают, `/help` — справка старого. Экран `dmg-ui` с вводом текста — эскалация, не обход.
- **Долг моста** — `C-DEBT-58` (`conductor/debt/code.md`, правила — `conductor/debt/README.md` §3.1). ID долга в строке кода вне `biome-ignore` ловит `DebtChecker` (ARC-12): в сообщениях проверок ссылайся на решения, а не на долг; точка входа графа, которую держит старый механизм, — комментарий «долг моста перехода» без ID.
- **Тесты моста:** сценарий туда и обратно — рядом с кодом моста по образцу `school-bridge-story.test.ts`; e2e контроллера — на мост-контроллере (`runners/u7-bot/tests/e2e/school.e2e.test.ts`).
- **Понятия проекта:** дата и время — `LocalZone` по зоне места (D-90); тексты — `TextBuilder`, без `MdText`; данные приложения (сведения школы) — в конструктор кода через `<M>Codes.of(facts)` (класс вместо функции `<m>Codes` пакета — отступление проекта, `conductor/architecture/naming.md`, «Фронт»; вывод `gen ui-module` переписывается), тип данных сборки — в `logic`; примеры вместо спеки — D-80 (`conductor/architecture/decisions.md`).
- **Запреты кода фронта** (`UiCodeScanner`, `scripts/ui-code-scanner.ts`): `MdText`, `init(resolve)`, поля с `!:`, `AsyncLocalStorage` — данные и контекст идут в конструктор и параметром; импорты — по D-OS-7.
- **Гейт** — `bun run check`, `bun run arch:check` (с `UiCodeScanner`, D-OS-7), `bun run graph` — числа узлов и рёбер в отчёт.

### Данные проекта (dmg-test-designer, dmg-data-keeper)

- Хранилище — JSON-файлы в `data/` (`DB_DIR`). Тесты репозиториев — на `DB_DIR=./data/fixtures` или во временном каталоге; фикстуры формата записей — `data/fixtures/`.
- Правило живых данных — раздел «Сервер и данные пользователей» `AGENTS.md`; бэкап перед выкаткой — `bun run backup`, порядок и восстановление — `docs/backup.md`.

### Ревью в проекте (dmg-reviewer)

- Эталон проекта для сверки — модуль `wish` (вместе с учебным модулем пакета).

### Команды проекта

- `check` проекта — `bun run check`.
- Генератор — `bun run gen …` = `dmg-core gen …` из документации пакета; раскладка проекта, виды фронта `dmg-ui` и заготовка нового прикладного пакета — `conductor/architecture/naming.md`.
- Неожиданная ошибка инструмента — сначала `chronicle search "<дословный текст ошибки>"`.
