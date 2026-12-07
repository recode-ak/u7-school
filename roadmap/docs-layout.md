# Вход для трека «Раскладка документации u7-school» (`docs-layout`)

**Назначение:** что сделать следующим треком после `docs-tree` и что уже решено — чтобы spec трека дополняла решения, а не переспрашивала их. Правило формата, команда `dmg-core docs --check`, `roles.refs`, каркас `docs/` и горячий путь агентов делает трек `docs-tree_20261126` ([spec](../conductor/archive/docs-tree_20261126/)); здесь — перенос и разбор остального.

> Статус: **перенос — с треком п. 17** очереди ([queue.md](../conductor/queue.md), генерация документации из графа — [docs-from-graph.md](./docs-from-graph.md): там решается место состояния `docs.generated`, переезд один). Облегчённая часть сделана треком `docs-layout-lite_20261126`: процесс (`workflow.md`, скил `conductor-docs`, бюджет — рекомендация), определение сверено с кодом, roadmap без сделанного, `lesson-design` разрезан. Решения ниже приняты Нурболатом или orchestrator по его поручению, если не сказано иное; «Открыто» — вопросы spec.

---

## 1. Решено

| # | Решение | Кто |
|---|---|---|
| Р-1 | Четыре части: `conductor/` — **процесс проекта**, как делать: принятое для школы и обвязка вокруг conductor, в том числе разработка `dmg-*` треками отсюда (процесс, который предписывают решения `dmg-core` и `dmg-ui`, — в пакетах, нейтрально к фреймворку spec-driven-разработки, трек `docs-tree` Р-11); `docs/` — **концепция**, как устроено сейчас; `roadmap/` в корне — **будущее**, куда движемся (полезно для текущих решений); **инструкции агентов** — `AGENTS.md`, `.agents-core/`, скилы (`.claude/skills`, `.pi/skills`): маршрут и способ работы, знание — ссылками на листы | Нурболат, 2026-11-26 |
| Р-1а | Очередь: `docs-tree` → `docs-layout` → продолжение `courses` («в начале приводим в порядок всю документацию») | Нурболат, 2026-11-26 |
| Р-2 | Документация проекта — две части (D-81): **концепция** руками и **состояние** из графа и Def. В концепции нет перечней UC, экранов, кнопок — только ссылка на состояние; место генерируемого — `docs.generated` в `.dmg/config.json` | Нурболат |
| Р-3 | Концепция модуля — в пакете описания рядом с Def владельца: `platform/domain/docs/<m>.md`, `platform/ui/docs/<m>.md` (описание едино и уходит зависимостью в вынесенные be/fe-репо). Корневой `docs/` — концепция приложения целиком | orchestrator по поручению Нурболата |
| Р-4 | Перенос — после `docs-tree`: проверка `docs --check` уже есть и ловит битые ссылки `.md` | orchestrator |
| Р-5 | Знание, а не история: выполненное из `roadmap` уходит (итоги — в архиве треков), в `docs/` — только то, что есть | правило проекта |

## 2. Куда что (предложение orchestrator; spec подтверждает списком)

Принцип выбора: «как сделать» → `conductor/`; «как устроено и почему» → `docs/`; «что хотим и ещё не сделали» → `roadmap/`. Файл со смесью — разрезается по этому признаку.

| Сейчас | Куда | Признак |
|---|---|---|
| `roadmap/stages.md`, `roadmap/` | `roadmap/` (`index.md` — этапы и порядок; заготовки — листы) | будущее |
| `architecture/agents.md` (после разреза в `docs-tree`), `agent-roles.md`, `team-roles.md`, `questions.md`, `deepseek.md`, `numbering.md`, `naming.md`, `rules.md` | `conductor/process/` (каталог `architecture` упраздняется) | как делать |
| `architecture/layout.md` (раскладка монорепо, состояние), `extract.md` | `docs/architecture/` | как устроено |
| `architecture/decisions.md` | `docs/decisions.md` — реестр | почему |
| `architecture/vision.md` | разрез: принципы, на которых стоит система, — `docs/vision.md`; направления роста — `roadmap/vision.md` | смесь |
| `architecture/docs-strategy.md` | разрез: принятое (две части, где что) — `docs/`; конвейер `docs:llm`, `docs:tech`, модель решений — `roadmap/` | смесь |
| `architecture/system-landscape.md` | `roadmap/` | будущее (граф системы, D-91) |
| `architecture/feature-modeling.md`, `feature-model.md` | `roadmap/` до первого применения (волна 3 ролей), затем — `conductor/process/` | методика не применялась |
| `architecture/ui-manifests.md` | сжать до проектного (что берём из `dmg-ui`, D-80) — `docs/architecture/ui.md`; генерация карт и матриц — `roadmap/` | смесь |
| `architecture/ui/*`, `guides/bot-ui-concept.md` | рядом со старым UI: `runners/u7-bot/src/legacy-ui/docs/`, удаляются вместе с ним (D-OS-5) | документация уходящего кода |
| `product.md`, `product-guidelines.md` | `docs/product/` (`index.md`, принципы); UX — уже `docs/ux.md` | как устроено |
| `tech-stack.md` | `docs/tech-stack.md` | как устроено |
| `guides/lesson-design/`, `course-project-structure.md`, `test-worlds.md` | `conductor/guides/` — остаются | как делать |
| `docs/backup.md` | `docs/ops/backup.md` | устройство и восстановление |
| `research/`, `debt/`, `tracks/`, `archive/`, `workflow.md`, `queue.md`, `tracks.md` | остаются в `conductor/` | процесс |
| `roadmap/discussion.md` (сомнения и идеи без решения, создаёт `docs-tree`, Р-13) | `roadmap/discussion.md` | кандидаты на пересмотр |
| `AGENTS.md`, `.agents-core/`, скилы проекта | на месте; проверка — что не пересказывают листы (Р-9 `docs-tree`) | инструкции агентов |

Вход проекта для агента — корневой `llms.txt` (L0): `docs/`, `conductor/`, `roadmap/`, состояние (после генератора). `AGENTS.md` ссылается на него, а не перечисляет документы.

## 3. Ограничения и ловушки

- **Скилы conductor** ищут файлы через `conductor/index.md` («Универсальный протокол поиска файлов») и прямыми путями (`conductor/architecture/agents.md` — ~70 ссылок в скилах и документах): обновить `conductor/index.md` и скилы в одном коммите с переносом.
- **Ссылки из кода:** комментарии `.ts` ссылаются на `conductor/architecture/decisions.md` (~90) и `naming.md` (~90) — `docs --check` их не видит; замена — скриптом, сверка — `grep` по старым путям (ноль вне `conductor/archive/`).
- **Архив треков** не правится: история; `docs.exempt` или вне `docs.entries`.
- Перенос — механика (DeepSeek flash по [deepseek.md](../conductor/architecture/deepseek.md)); разрезы смешанных файлов — Opus.
- Ничего из `data/` не затрагивается.

## 4. Открыто (вопросы spec)

1. Решения процесса (D-NN о треках, ролях, методиках) — в общем реестре `docs/decisions.md` или отдельным реестром `conductor/process/decisions.md`? Предложение: один реестр — номер у репо один ([numbering.md](../conductor/architecture/numbering.md)), читается по ID.
2. Где место генерируемого состояния: `docs/domain/` в корне или рядом с концепцией модуля в пакетах описания (`platform/*/docs/<m>/state/`)? Зависит от генератора `dmg-core` (roadmap, этап 3, п. 5) — решить к его треку; здесь — только значение `docs.generated`.
3. `conductor/process/` после переноса: что в нём — привязка к conductor, что — принятое для школы; остаток, общий для любого продукта на `dmg-*`, — кандидат в пакет (строкой в `discussion.md` пакета).

## 5. Итог `docs-tree` для spec (2026-11-26)

- **Правило** — D-114 `dmg-core` (`bunx dmg-core docs show D-114`): виды, бюджеты, подписи; бюджеты по умолчанию в треке не менялись, `limits` в `.dmg/config.json` проекта нет.
- **Замер** «после» `docs-tree` — база критерия «не хуже»: 48 491 токен по пяти задачам, метод и таблицы — `summary.md` трека («Замер до», «Замер после»); скрипт и пути после архивации — в git: `git show c1c9951:conductor/tracks/docs-tree_20261126/measure.ts` (и `measure-after.json`).
- **Хвост:** `DISC-OS-1` ([discussion.md](./discussion.md)) — «Состояние» `layout.md` руками.
- **Концепции модулей** (Р-3): в `platform/domain/docs/` пока только `course.md`; остальные модули — без концепции (сверка `product.md`, `docs-layout-lite`).
- **Сигналы** свежего читателя о пакетах — запись в `discussion.md` `dmg-ui` (Ф11, уйдёт с выпуском пакета); в проекте закрыты в Ф11, кроме оболочки web в `naming.md` — [roadmap/stages.md](stages.md), «Дальше».

## 6. Критерии готовности трека (черновик)

- `grep` старых путей `conductor/architecture/`, `roadmap` — ноль вне `conductor/archive/`.
- Свежий читатель по вопросам «как устроено X», «как сделать Y», «что планируется по Z» попадает в нужную часть с первого оглавления.
- Замер пути входа (как в `docs-tree`, ФР-8) — не хуже итога `docs-tree`.
