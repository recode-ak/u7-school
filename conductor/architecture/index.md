# Архитектура

**Назначение:** вход в техническую документацию u7-school. Платформа DMG (Domain Manifest Graph) документирована в пакете `dmg-core` — [node_modules/dmg-core/docs/index.md](../../node_modules/dmg-core/docs/index.md). Здесь — проектное: раскладка монорепо, переход, UI, процесс агентов, решения проекта.

> Статус: **переход на DMG завершён**, раскладка — по осям `dmg-core` и `dmg-ui` (трек `u7-layout`, 2026-11-25), конфиг и места слоёв — `.dmg/config.json` (`dmg-core` 0.9, `dmg-ui` 0.7, трек `dmg-gen-sync-ext`); состояние — раздел «Состояние» ниже. Эталон проекта — модуль `wish`; гайды по видам артефактов — в пакете ([guides/](../../node_modules/dmg-core/docs/guides/index.md)), образец — учебный модуль пакета. UI — на `dmg-ui` ([ui-manifests.md](./ui-manifests.md)); эталон — UI-модуль `school`, остальные контроллеры — на старом механизме до перехода.

---

## Раскладка монорепо

Форма `monorepo` (D-OS-2): каталог оси — пакет `workspaces` со своим `src/`; каждый импорт объявлен (ARC-14), между пакетами — только `exports` (ARC-15). Каталоги задаёт `.dmg/config.json` ([naming.md](./naming.md)): секция `gen` — домен и реализации, `layers` — места и пакеты слоёв фронта (имена слоёв — поставщики графа `dmg-ui`); из него же читают генератор (`gen`, виды поставщика `dmg-ui`) и `arch:check` (`OpenSchoolArch` в `scripts/domain-arch.ts`).

| Ось ([layers.md](../../node_modules/dmg-core/docs/reference/layers.md)) | Пакеты u7-school |
|---|---|
| Фреймворк | `dmg-core` (репо `~/dev/tools/dmg/dmg-core`, в проекте — `node_modules/dmg-core`, D-61); `dmg-ui` (ядро, мессенджеры `chat-ui` и `tg-bot`, страничный `web-ui`, поставщики графа `dmg-ui/graph`, виды генератора `dmg-ui/dmg-core`, пример; репо `~/dev/tools/dmg/dmg-ui`, вход в документы — его `README.md` и `llms.txt`) |
| Платформа приложения | `@u7-scl/kernel` (`platform/kernel`: `TimeZoneVo`, `LocalZone`; D-OS-3); `@u7-scl/domain` (`platform/domain/src/<m>`; вход модуля — `@u7-scl/domain/<m>/contract`); описание фронта `@u7-scl/ui` (`platform/ui/src`: набор, UI-модули, сторис, экраны; D-OS-7) |
| Реализации: бэк | `backend/<m>/src` (`@u7-scl/be-<m>`, 1:1 с модулем домена) |
| Реализации: фронт | `frontend/<m>/logic/src` (`@u7-scl/fe-<m>`: код экранов, реестр кода) и `frontend/<m>/<канал>/src` (`@u7-scl/fe-<m>-<канал>`: представления); сейчас `frontend/school/{logic,chat}` (D-OS-7) |
| Раннеры | сборка `@u7-scl/assembly` (`runners/assembly`: `U7App`, резолвер `Caller`, `school/`, файловые адаптеры `infra/`, логгер, часы; D-OS-4); процесс бота `@u7-scl/bot` (`runners/u7-bot`: оболочка канала `src/ui/`, мост `src/bridge/`, старый UI `src/legacy-ui/` — D-OS-5, `C-DEBT-58`); операции — через `appApi` |

`authoring/*` — инструменты авторов контента вне осей (проверяются как раннеры, ARC-08).

Правила с ID и их привязка к пакетам проекта — [rules.md](./rules.md).

## Состояние

- **Модули на Def (DMG):** `wish` (эталон), `peer-review`, `stream`, `questionnaire`, `course`, `user`, `dossier` (пустой модуль без поведения — `backend/dossier/README.md`). Legacy-кода нет; история перехода — `summary.md` трека `legacy-removal` в `conductor/archive/`.
- **Корень сборки (D-50, D-52, D-OS-4):** `@u7-scl/assembly` (`runners/assembly`) — `U7App` по `U7AppEnv`: `AppContext` DMG, модули через `ApiApp` пакета, одна шина, планировщик Job пакета (D-71), резолвер `Caller` (`U7CallerResolver`, субъект `UserAr`); `school/` — конфигурация школы (с зоной `timeZone`; данные в коде — `C-DEBT-59`), `infra/` — файловые адаптеры портов пакета. Раннер `u7-bot` и `scripts/` получают приложение из `U7App` (`@u7-scl/assembly`). `LocalZone` (перевод времени в зону и обратно, D-90) — в `@u7-scl/kernel` (D-OS-3).
- **Лог операций** (D-86 пакета): `data/oplog`, патч полей в `writes`, персональные поля помечены `F.sensitive` в state, VO и схемах операций (в логе — `[redacted]`), Telegram ID в `trace` — непрозрачный `VisitorId` (`runners/u7-bot/src/core/visitor-id.ts`), срок 90 дней; чтение — `bun run oplog` ([oplog.md](../../node_modules/dmg-core/docs/reference/oplog.md)). Новое поле с ПД — сразу `F.sensitive`; схема операции, написанная не из полей state/VO, помечается сама.
- **Состав приложения** — `AppDef` (`platform/domain/src/open-school.app.ts`, [graph.md](../../node_modules/dmg-core/docs/reference/graph.md)); граф приложения — `bun run graph` (вход `scripts/open-school.graph.ts` — обёртка над входом оболочки `runners/u7-bot/src/ui/open-school-bot.graph.ts`, файл `.dmg/graph.json` не коммитится); `arch:check` берёт состав из входа графа (`scripts/domain-arch.ts`, D-97 пакета) и сверяет код с реестром [code.md](../debt/code.md).
- **Остаток** (владельцы — в [реестрах долга](../debt/README.md) и [roadmap.md](../roadmap.md)): старый UI в раннере (`runners/u7-bot/src/legacy-ui`) — до снятия моста, C-DEBT-58; `call-uc` — ручной вход до `dmg-cli` (C-DEBT-42).
- **Деплой и релиз** — README, раздел «Деплой»; релиз с миграцией данных — по своему документу выкатки, каждый шаг с данными — с подтверждения Нурболата.

## Начни отсюда

| Задача | Читай |
|---|---|
| Понять устройство DMG | [layers.md](../../node_modules/dmg-core/docs/reference/layers.md) → [domain-modeling.md](../../node_modules/dmg-core/docs/reference/domain-modeling.md) |
| Создать файл / объект | [naming.md пакета](../../node_modules/dmg-core/docs/reference/naming.md), генератор в проекте — [naming.md](./naming.md) → [rules.md](./rules.md) |
| Написать артефакт по образцу | [guides/](../../node_modules/dmg-core/docs/guides/index.md) + эталон `wish` |
| Работать с ботом | на `dmg-ui` — [ui/controller-to-dmg-ui.md](./ui/controller-to-dmg-ui.md); старый механизм — [ui/](./ui/bot-architecture.md) |
| Работать агентом | [agents.md](./agents.md), [agent-roles.md](./agent-roles.md), скилы `architecture` и `dmg-architecture` |
| Задать вопрос Нурболату | [questions.md](./questions.md), скил `questions` |
| Отдать шаг DeepSeek | [deepseek.md](./deepseek.md) |
| Вынести модуль бэка, фронт-модуль канала, общий кирпич | раздел «Вынос единицы в проекте» ниже |

## Вынос единицы в проекте

Путь выноса — гайды пакетов: модуль бэка в сервис или на другой язык — [extract-module.md](../../node_modules/dmg-core/docs/guides/extract-module.md) (GR-01, GR-02); фронт-модуль канала или канал целиком — [extract-frontend-module.md](../../node_modules/dmg-ui/docs/guides/extract-frontend-module.md) (GR-UI-01, GR-UI-02); кирпич для разделов на разных фреймворках — [shared-brick.md](../../node_modules/dmg-ui/docs/guides/shared-brick.md) (GR-UI-04). Все три — «вживую не проверено». Здесь — только то, что добавляет проект.

- **Проверки в корне монорепо** — при выносе переписываются в репо единицы руками: `.dmg/config.json` (`providers`, `gen`, `layers`), `biome.json` (карта линтера с шаблонами фронта, npm-список D-OS-7), `scripts/ui-file-names.test.ts` (NM-01, зоны), `scripts/arch-check.ts` и `scripts/domain-arch.ts` (`arch:check`, раскладка долга), `scripts/ui-code-scanner.ts` (только оболочке раннера), `tsconfig.json` (`extends` к корню).
- **Бэк.** Репозитории модуля — `backend/<m>/src/infra` — уходят с ним; общие адаптеры портов пакета (`runners/assembly/src/infra`: отсев повторов, прогоны Job) и раскладка `DB_DIR` (`data-layout.ts`) — у сборки: сервис объявляет свою сборку (D-OS-4). Домен — один пакет `@u7-scl/domain`: сервису нужны только `contract` зависимостей (D-28 пакета), но публикуется пакет целиком (цена D-OS-2).
- **Фронт.** «Школа для бота» — пара `frontend/school/chat` (`@u7-scl/fe-school-chat`; канал проекта — `chat`, а не `telegram` примера гайда, D-OS-2). Факты школы код получает при сборке (`SchoolCodes.of(facts)`), тестовые — `TEST_SCHOOL` сборки в тестах оболочки (D-OS-7): оболочке разработки пары нужны свои. Тестов в `frontend/school/chat/src` нет — CH-01 и превью живут в оболочке (`runners/u7-bot/src/ui/open-school-bot-views.test.ts`, `open-school-bot.preview.test.ts`).


## Правка платформы `dmg-core`

Пакет живёт в своём репо `~/dev/tools/dmg/dmg-core` (GitHub `recode-ak/dmg-core`) и подключён по тегу: `git+ssh://git@github.com/recode-ak/dmg-core.git#vX.Y.Z` (D-61, с релиза v0.3.0); `node_modules/dmg-core` — только для чтения.

Платформа (`dmg-core`, `dmg-ui`) развивается параллельно с u7-school: что нужно проекту и принадлежит платформе, правится в платформе, а не обходится в проекте. Агенты вправе править репо пакета по этому порядку; коммит в репо пакета делается отдельно, его SHA указывается в коммите u7-school.

1. Правка в репо пакета — по его TDD и документации (`docs/`, решения пакета — `docs/decisions.md`, долг — `debt.md` в корне репо).
2. В репо пакета зелёные `bun run check` и `bun run e2e`; коммит там.
3. Версия: `version` в `package.json` пакета → тег `vX.Y.Z` → push `main` и тега (порядок — `RELEASING.md` пакета, «Обновление пакета у потребителя»). Push пакета — с подтверждения Нурболата, как и push u7-school.
4. В u7-school — `#vX.Y.Z` во всех `package.json`, где объявлен `dmg-core` (`git grep -l '"dmg-core": "git+ssh'`), → `bun install`; при изменении доставляемых документов, скилов и ролей — `bun run dmg:sync` и `bun run agents:sync`; `bun run check` зелёный; коммит, в сообщении — тег и SHA пакета. Для `dmg-ui` — то же (`git grep -l '"dmg-ui": "git+ssh'`): он поставляет роль `dmg-ui-author`, после подъёма тега `dmg:check` красный до `dmg:sync`; его `peerDependencies` задают минимальный `dmg-core`.

Правка, нужная u7-school, но меняющая контракт пакета, — сначала решение в `docs/decisions.md` пакета. Подключение по тегу — с релиза v0.3.0 (D-61).

## Документы проекта

**Решения и правила**
- [vision.md](./vision.md) — видение: один граф системы, типы UI, процессы, документация продукта, развёртывание и масштабы, последовательность работ
- [system-landscape.md](./system-landscape.md) — выросшая система в графе: три плоскости (устройство, размещение, наблюдение), внешние сервисы, сборка графов приложений и масштабы, как описание не расходится с реальностью (D-91)
- [decisions.md](./decisions.md) — решения проекта D-NN, новые — `D-OS-<n>` (платформенные — [в пакете](../../node_modules/dmg-core/docs/decisions.md))
- [numbering.md](./numbering.md) — нумерация ID в трёх репо: владелец префикса, следующий номер, таблица серий
- [rules.md](./rules.md) — как каталог правил пакета применяется в проекте
- [naming.md](./naming.md) — генератор в проекте: раскладка `.dmg/config.json` (`gen`, `layers`), виды фронта `dmg-ui`, новый прикладной пакет
- [conductor/debt/](../debt/README.md) — правила и три реестра долга: `code.md` (`C-DEBT-<n>`), `tests.md` (`T-DEBT-<n>`), `product.md` (`D-DEBT-<n>`)

**Процесс**
- [agents.md](./agents.md) — роли агентов, контуры качества, связь с conductor, среды Claude Code и pi
- [process.md](../../node_modules/dmg-core/docs/process.md) — общее видение процесса (уровни постановки, роли, срез, SDD и без него), в пакете `dmg-core`
- [agent-roles.md](./agent-roles.md) — новые роли агентов: состав, место в процессе, волны внедрения, критерии годности
- [deepseek.md](./deepseek.md) — делегирование шагов ролей в DeepSeek: кому что, промпт, запуск и учёт
- [team-roles.md](./team-roles.md) — роли людей и агентов (черновик): `dmg-*` — агент, без префикса — человек; реестр команды, передача, решение вне роли
- [feature-modeling.md](./feature-modeling.md) — моделирование фичи (черновик): от описания функциональности к доменной модели и карте треков, уровень над spec трека
- [feature-model.md](./feature-model.md) — формат модели фичи (черновик): разделы, событийный штурм → Def, `.md` и `.json`
- [docs-strategy.md](./docs-strategy.md) — доменная и техническая документация

**UI (Telegram-бот)**
- [ui-manifests.md](./ui-manifests.md) — манифесты UI: матрёшка, спецификация экранов из кода, граф UI (реализованы в `dmg-ui`)
- [frontend.md](./frontend.md) — пишешь UI на `dmg-ui` в этом проекте: эталон, оболочка бота, мост, запреты кода
- [ui/controller-to-dmg-ui.md](./ui/controller-to-dmg-ui.md) — перенос контроллера на `dmg-ui`: мост, что добавляет переход, идеи нынешнего бота
- [ui/bot-architecture.md](./ui/bot-architecture.md) — архитектура бота (старый механизм)
- [ui/bot-ui-story.md](./ui/bot-ui-story.md) — Story
- [ui/bot-controller.md](./ui/bot-controller.md) — Controller
- [ui/bot-test.md](./ui/bot-test.md) — тестирование бота; тестовые миры — [../guides/test-worlds.md](../guides/test-worlds.md)
