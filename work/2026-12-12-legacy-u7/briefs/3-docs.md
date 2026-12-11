# Бриф Ф3: живые документы без ссылок на старое

Трек У, `plan.md` § 4. Spec — [../spec.md](../spec.md), критерии 3 и 5. Список мест — опись [legacy-inventory.md](../../maps/legacy-inventory.md) § 7 (снят до Ф1–Ф2: часть мест уже поправлена — сверяй с текущим текстом).

## 1. Цель и режим

После фазы ни один живой документ не ведёт в `conductor/`, `process/`, `.agents-core/`, `.claude/agents/`, `.pi/`, скилы `conductor-*` и роли `dmg-*` как в действующее; запись «где переход и как найти старое» есть. Старое ещё лежит. Режим — **поведение сохраняется**.

## 2. Границы

Трогаем: `README.md`, `llms.txt`, `docs/index.md`, `docs/docs-strategy.md`, `docs/tech-stack.md`, `docs/ux.md`, `docs/vision.md`, `docs/architecture/*.md`, `docs/research/index.md` (только навигация — ссылки на `process/`), `docs/decisions.md` — **только шапка** (строки 1–20: ссылки на правила нумерации и `rules.md`), `roadmap/**` (кроме `model-effort-ab.md`, `agent-step-journal.md` — уходят в Ф4), `AGENTS.md` (строка о polis; запись «где переход»), `roadmap/dev-system.md` (запись «где переход»), `platform/domain/src/stream/stream-content-sync.dcs.ts` — только комментарий с `conductor/`.

Не трогаем: записи `docs/decisions.md` ниже шапки, `docs/research/*` кроме `index.md`, `CHANGELOG.md`, `work/` (кроме этого брифа), `docs/product/**` (Ф2 закоммичена), старые каталоги, код, `data/`.

## 3. Было → станет

- **Ссылка на перенесённое** → новый адрес: `process/<лист>` → `docs/architecture/{numbering,naming,rules}.md`, `docs/ops/{commands,release}.md`, `docs/guides/testing/{release-check,test-worlds}.md`, `docs/guides/content/…`; `process/questions.md` → `docs/product/people/index.md`; машинные (`token-economy`, `deepseek`, `environments`) → `~/dev/agora/knowledge/environment/…` (текстом, не ссылкой markdown — вне репо).
- **Ссылка на архив треков** (`conductor/archive/<трек>/`) → текстом «итог трека `<имя>` — git, тег `v0.17.2`» (без ссылки).
- **`conductor/queue.md`, «п. N очереди»** → заготовка `roadmap/` или `work/index.md`, если пункт там; иначе снять номер.
- **`conductor/tracks.md`** → `roadmap/index.md`; **`conductor/workflow.md`** → `docs/product/processes/development.md` или нужный процесс; **`process/index.md`, `conductor/index.md`** → `AGENTS.md` «Вход» / `docs/product/processes/development.md`.
- **Роли `dmg-*`, `orchestrator`, `migrator`, `conductor-newtrack`** в действующих правилах `roadmap/` и `docs/` → специалисты нового формата (`docs/product/people/`) и «менеджер»; в описании прошлого («Откуда: `dmg-ux` брифа Ф5 трека …») — не трогать.
- **`README.md`, `llms.txt`, `docs/index.md`**: пункты «Процесс» и «Треки» → вход нового формата (`AGENTS.md` «Вход», `docs/product/processes/development.md`, `work/index.md`) и справочное (`docs/ops/`, `docs/guides/`).
- **`docs/docs-strategy.md`**: таблица «что где» — `process/`, `conductor/` → `docs/product/`, `docs/guides/`, `docs/ops/`, `work/`; упоминание скила `conductor-docs` → `docs/product/people/documentalist.md`.
- **`docs/tech-stack.md`**: «Роли агентов: `.agents-core/roles/`…», `environments.md` — снять; одна строка: процесс — `docs/product/`, среда агента — вне репо (agora).
- **`AGENTS.md`**, строка «Родственный проект — polis»: «важная правка процесса (`docs/product/`, гейт, нумерация) — проверить, не нужна ли там; перенос процесса в polis отложен». Без `conductor/process/kinship.md`.
- **Запись «где переход»** — в `AGENTS.md` (раздел «Вход», одна-две строки) и `roadmap/dev-system.md` (в конце § 9 или § 10): старый процесс (`conductor/`, `process/`, роли `dmg-*`, `.agents-core/`, скилы, среда pi) удалён треком `2026-12-12-legacy-u7`; найти старое — git: тег `v0.17.2` (последний выпуск на старом процессе), коммит слияния нового формата `6bb335f69`, архив треков целиком — до удаления в истории `main`.
- **Очередь (задача 2а):** в реестрах `roadmap/debt/*.md` и `roadmap/discussion.md` у записей C-DEBT-78, D-DEBT-2, D-DEBT-35, C-DEBT-42 — строка «Платформа: работа пакета — заявкой через трек `dmg-core`/`dmg-ui` (2026-12-12)»; если у записи в u7 нет обхода со сроком снятия — пометить «в u7 до приёма заявки пакетом»; у D-DEBT-9, -15, -18, -29, DISC-OS-2, -5, -41, -42 — строка «Ждёт платформу: заявка через трек `dmg-core`/`dmg-ui`» (если такой строки нет). Номер ID и пакет — сверь по тексту записи. Список с пакетом каждой — в «Сдачу».

## 7. Случаи

- `grep -rnE "conductor/|process/|\.agents-core|\.claude/agents|\.pi/(agents|skills)|conductor-(newtrack|implement|docs)" README.md llms.txt AGENTS.md docs roadmap --include=*.md | grep -vE "docs/(research|state)/|docs/decisions.md|CHANGELOG|model-effort-ab|agent-step-journal"` — остаются только описания прошлого и шапка-запись «где переход»; каждое оставшееся место — в «Сдачу» с причиной.
- `bun run docs:check`, `bun run docs:links` — зелёные (все прогоны — через `flock ~/.cache/heavy-run.lock`).

## 11. Комнаты

Одно задание (Sonnet medium); гейт и коммит — менеджер.

## 13. Сдача

Правлено ≈ 75 мест в 31 файле: `README.md`, `llms.txt` (подпись «Справочное» — до 120 знаков, DOC-02), `AGENTS.md` (строка polis; запись «где переход» в «Среде нового формата»), `docs/{index,docs-strategy,tech-stack,ux,vision}.md`, `docs/research/index.md` (навигация), шапка `docs/decisions.md` (numbering, rules), комментарий в `stream-content-sync.dcs.ts`, `roadmap/**` (ссылки на архив треков -> «git, тег `v0.17.2`»; роли `dmg-*`/orchestrator -> специалисты нового формата и «менеджер» в `feature-modeling.md`, `feature-model.md`, `debt/README.md`, `discussion.md` и др.; `process/*` -> `docs/architecture|ops|guides`), запись «где переход» в `roadmap/dev-system.md` (конец § 9) и правка § 8/10 (пп. 6–7).

**Прогоны.** `docs:links` — зелёный (225 файлов). `docs:check` — одно нарушение, не моё: DOC-01 `docs/product/people/index.md` — 117 строк при бюджете 60 (лист Ф2, `docs/product` не трогал; нужен `docs.exempt` или нарезка — решает менеджер).

**Остаток grep § 7 (описание прошлого или код, причина):**
- `AGENTS.md:37` и `roadmap/dev-system.md:3, 279, 327, 360, 378` — запись «где переход» и описание плана уборки.
- `roadmap/discussion.md:171, 178` — «Суть» пунктов о раскладке и замере 2026-12-08 (история замера, polis); строка 172 про чеклист родства исправлена.
- `roadmap/debt/tests.md:21` — `scripts/doc-links.ts isChecked` ссылается на `.agents-core/dmg-*`: описание кода скрипта, уйдёт правкой скрипта в Ф4+.
- `roadmap/stages.md:34` — описание закрытого трека `docs-from-graph` (части `docs/ process/ roadmap/ conductor/`).
- `docs/decisions.md` ниже шапки (D-21, D-… ссылаются на `process/agents.md`, `conductor/archive/`) — не трогал по границам: ссылки `[...](../process/...)` в записях останутся битыми после удаления каталогов; `docs:links` сейчас зелёный, потому что каталоги ещё лежат. Нужно решить в Ф4/Ф5 (правка записей или исключение).
- `roadmap/feature-modeling.md` — `dmg-core sync` / «роли, скилы» в открытых вопросах 99–100 (про пакет, не про процесс u7); не менял.

**Очередь (задача 2а), строки добавлены.**
- «Платформа: работа пакета — заявкой через трек … (2026-12-12); в u7 до приёма заявки пакетом»: C-DEBT-78 — `dmg-core` (`ArchApp` берёт вход из `graph.app`); C-DEBT-42 — `dmg-core` (общий `dmg-cli`); D-DEBT-2 — `dmg-core` (сравниватель контракта); D-DEBT-35 — `dmg-core` и `dmg-ui` (gen, гайды, DOM-19; `gen ui-module` — `dmg-ui`). Обхода со сроком снятия у них нет — пометку «в u7 до приёма» поставил всем четырём.
- «Ждёт платформу: заявка через трек …»: D-DEBT-9 — `dmg-core` / `dmg-ui` (НЕ УВЕРЕН: механика делегирования D-89 в `dmg-core` уже есть, долг — подключение в u7; пакет угадан по брифу); D-DEBT-15 — `dmg-ui` (п. 32 `discussion.md` пакета); D-DEBT-18 — `dmg-ui`; D-DEBT-29 — `dmg-ui`; DISC-OS-2 — `dmg-ui`; DISC-OS-5 — `dmg-ui`; DISC-OS-41 — `dmg-ui`; DISC-OS-42 — `dmg-ui`.
- Номера сверены по заголовкам записей в `roadmap/debt/{code,product}.md` и `roadmap/discussion.md`.

