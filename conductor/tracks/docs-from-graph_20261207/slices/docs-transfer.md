# Бриф переноса: u7-school / документация по частям `conductor/` → `roadmap/`, `process/`, `docs/`

**Трек:** `docs-from-graph_20261207` · Фаза 4 · [spec](../spec.md) · [plan](../plan.md) · заготовка — `roadmap/docs-layout.md` (удалена в Ф6, в git до f63a90dfd)
**Черновик:** `dmg-tech-lead` (Sonnet, high), 2026-12-08, после слияния `main`; файлы не правил, записывает оркестратор. Замеры — по `git ls-files` (без `conductor/archive/`, `node_modules/`, `data/`, `docs/state/`); скрипты замеров (`map.ts` — таблица кодом, `count.ts`, `reach.ts`) — в scratchpad сессии, в репо не попадают; источник истины — таблица ниже.

## Решения оркестратора

- **Р-1.** Решения «решено в брифе» приняты: `ui-module.md` → `docs/architecture/ui-module.md`; `tech-stack.md` → `docs/tech-stack.md`; `roadmap.md` → `roadmap/stages.md` + тонкий `roadmap/index.md` (отклонение от ФР-10 — бюджет оглавления DOC-01); разрез — на месте через временные `*-roadmap.md`; `conductor-setup` — на новую раскладку.
- **Р-2.** Ссылки извне архива на `archive/<id>/<файл>.md` → на каталог `archive/<id>/` (вариант Б § 4): иначе `docs --check` проверяет ссылки 54 достижимых архивных документов; архив не правится (ФР-11). Правило `workflow.md` «ссылки извне архива — на три файла» → «на каталог трека».
- **Р-3.** Критерий приёмки 4 (grep старых путей) — вне `conductor/archive/`, `CHANGELOG.md` и каталога живого трека; в документах трека скрипт правит только цели ссылок.
- **Р-4.** Вопрос о polis (раскладка `process/` + `docs/` + `roadmap/` в родственном проекте) — не в этом треке: строка в `roadmap/discussion.md` (Ф5, часть D). Не блокирует; переиграть — отдельный трек.
- **Р-5.** DOC-03 и два входа (`conductor/index.md` для скилов conductor и `docs/index.md`): `conductor/index.md` — тонкий, ссылается на `docs/index.md` и `process/index.md` плюс прямые ссылки на `product`, `tech-stack`, `workflow`, которых требуют скилы; пересечение — отметить `documentarian` при приёмке.

## Границы

- Трогаем: `conductor/*` кроме машинерии, `docs/backup.md`, ссылки на переносимое в `.pi/skills`, `.agents-core`, `AGENTS.md`, `README.md`, `.dmg/config.json`, `.ts`/`.sh`, `platform/*/docs`, `docs/`.
- Не трогаем: `conductor/archive/`, `data/`, `CHANGELOG.md` (журнал, в `docs.exempt`), `.claude/agents/`, `.pi/agents/` (производные `agents:sync`), `node_modules/`, `docs/state/` (ссылок на `conductor/` нет).

## 1. Таблица «путь → путь»

Часть Ф5: A = `roadmap/`, B = `process/`, C = `docs/`, D = входы и остаток. «вх.» — число упоминаний файла из живых файлов (без архива, треков, копий ролей, CHANGELOG). Список — `find conductor -path conductor/archive -prune -o -path conductor/tracks -prune -o -type f -print` (71 файл) плюс `docs/backup.md`.

### Остаётся в `conductor/`

| Старый путь | Новый путь | Часть | Примечание |
|---|---|---|---|
| `conductor/index.md` | то же | остаётся | вх. 11; в D — тонкий (Р-5); строка polis (`conductor/process/kinship.md`) — чужой репо, не заменять |
| `conductor/queue.md` | то же | остаётся | вх. 8; 5 ссылок на переносимое + 25 на `archive/<id>/*.md` (Р-2) |
| `conductor/tracks.md` | то же | остаётся | вх. 9; 8 относительных ссылок на переносимое |
| `conductor/workflow.md` | то же | остаётся | вх. 15; 15 отн. и 2 абс. ссылки; стр. 66 `conductor/architecture/` и стр. 89 (правило архива) — вручную |
| `conductor/architecture/phase-modes.md` | `conductor/phase-modes.md` | B | вх. 6; ВП-2 (в ФР-10 не назван) |
| `conductor/tracks/`, `conductor/archive/` | то же | остаётся | машинерия |

### В `roadmap/` (часть A)

| Старый путь | Новый путь | Примечание |
|---|---|---|
| `conductor/roadmap.md` | `roadmap/stages.md` | вх. 29; Р-1; `roadmap/index.md` — новый тонкий, в D |
| `conductor/roadmap/*` (каталог) | `roadmap/*` | `git mv` каталога: `content-management` 5, `contribution-system` 10, `course-module-history` 5, `deferred-features` 4, `discussion` 11 (реестр), `dmg-ui-form` 0, `dmg-ui-tg-rich` 3, `docs-from-graph` 2 и `docs-layout` 6 (удаляются в Ф6), `metrics/{digital-passport 7, metrics-conception 16, metrics-system 8, peer-review-system 8}`, `multi-enrollment` 3, `my-profile` 2, `schools-system` 8, `sessions-system` 9, `tasks-system` 8, `test-audit` 3, `ui-screen-logic` 4 |
| `conductor/debt/README.md` | `roadmap/debt/README.md` | вх. 18 |
| `conductor/debt/code.md` | `roadmap/debt/code.md` | вх. 11; константа `scripts/domain-arch.ts:14` (`DEBT_MD`), `scripts/gen-e2e.e2e.ts:62`, фикстуры `scripts/domain-arch.test.ts:48,94` |
| `conductor/debt/product.md` | `roadmap/debt/product.md` | вх. 6; `scripts/arch-check.ts:41` |
| `conductor/debt/tests.md` | `roadmap/debt/tests.md` | вх. 5; `scripts/arch-check.ts:40` |
| `conductor/architecture/system-landscape.md` | `roadmap/system-landscape.md` | вх. 6 |
| `conductor/architecture/feature-modeling.md` | `roadmap/feature-modeling.md` | вх. 10 |
| `conductor/architecture/feature-model.md` | `roadmap/feature-model.md` | вх. 3 |

### В `process/` (часть B)

| Старый путь | Новый путь | Примечание |
|---|---|---|
| `conductor/architecture/agents.md` | `process/agents.md` | вх. 31 |
| `conductor/architecture/agent-roles.md` | `process/agent-roles.md` | вх. 11 |
| `conductor/architecture/team-roles.md` | `process/team-roles.md` | вх. 10 |
| `conductor/architecture/questions.md` | `process/questions.md` | вх. 6 |
| `conductor/architecture/deepseek.md` | `process/deepseek.md` | вх. 9; `scripts/pi-role.ts:15` |
| `conductor/architecture/numbering.md` | `process/numbering.md` | вх. 5 |
| `conductor/architecture/naming.md` | `process/naming.md` | вх. 18; `roles.refs` у `dmg-ui-author` |
| `conductor/architecture/rules.md` | `process/rules.md` | вх. 8 |
| `conductor/architecture/environments.md` | `process/environments.md` | вх. 7; `scripts/agent-gate.ts:12` |
| `conductor/architecture/platform-edit.md` | `process/platform-edit.md` | вх. 6 |
| `conductor/architecture/token-economy.md` | `process/token-economy.md` | вх. 9 |
| `conductor/workflow-commands.md` | `process/workflow-commands.md` | вх. 3; якорь `workflow.md:27` `…#коммит` |
| `conductor/workflow-release.md` | `process/workflow-release.md` | вх. 4 |
| `conductor/release-check.md` | `process/release-check.md` | вх. 3; 8 ссылок на `archive/…` (Р-2) |
| `conductor/guides/course-project-structure.md` | `process/content/course-project-structure.md` | вх. 1 |
| `conductor/guides/lesson-design/*` | `process/content/lesson-design/*` | `index` 6, `mentor-files` 3 (`AGENTS.md:20`), `numbering`, `practice-lessons`, `step-requirements`, `student-steps` — по 1 |
| `conductor/guides/test-worlds.md` | `process/test-worlds.md` | вх. 6; стр. 35 и 61 — на `conductor/architecture/ui/` → вручную на `docs/architecture/ui-module.md` |

### В `docs/` (часть C)

| Старый путь | Новый путь | Примечание |
|---|---|---|
| `conductor/architecture/layout.md` | `docs/architecture/layout.md` | вх. 9 |
| `conductor/architecture/extract.md` | `docs/architecture/extract.md` | вх. 1 |
| `conductor/architecture/frontend.md` | `docs/architecture/frontend.md` | вх. 15; `roles.refs` у `dmg-ui-author`, `dmg-reviewer` |
| `conductor/architecture/ui/ui-module.md` | `docs/architecture/ui-module.md` | вх. 5; § 2; каталог `ui/` упраздняется, запись `docs.exempt` `conductor/architecture/ui/` удалить (DOC-05) |
| `conductor/architecture/decisions.md` | `docs/decisions.md` | вх. 29; реестр `D-NN`, достижим от `llms.txt` |
| `conductor/product.md` | `docs/product/product.md` | вх. 12; не `index.md` — факты, не оглавление |
| `conductor/product-guidelines.md` | `docs/product/product-guidelines.md` | вх. 2 |
| `conductor/tech-stack.md` | `docs/tech-stack.md` | вх. 6; Р-1 (скобка «→ `docs/ops/`» в ФР-10 — к `backup.md`) |
| `docs/backup.md` | `docs/ops/backup.md` | вх. 14: `scripts/backup.sh:8,53,54`, `scripts/deploy.sh:25`, комментарий `backup.contract:2` (контракт читает server-ops — только комментарий) |
| `conductor/research/*` | `docs/research/*` | `index` 2, `agent-roles-pilot-2026-11` 1, `agent-roles-pilot-2026-11-task` 1, `deepseek-ab-2026-11` 4 |

### Смешанные (разрез в Ф4 на месте, перенос в Ф5)

Файл со старым путём остаётся «как устроено», «что планируем» — во временный файл рядом; в Ф5 скрипт разводит оба. До Ф5 ссылки не рвутся, `check` в конце Ф4 зелёный.

| Старый путь | Новый путь | Часть |
|---|---|---|
| `conductor/architecture/vision.md` | `docs/vision.md` | C (вх. 18) |
| `conductor/architecture/vision-roadmap.md` (новый в Ф4) | `roadmap/vision.md` | A |
| `conductor/architecture/docs-strategy.md` | `docs/docs-strategy.md` | C (вх. 8) |
| `conductor/architecture/docs-strategy-roadmap.md` (новый в Ф4) | `roadmap/docs-strategy.md` | A |
| `conductor/architecture/ui-manifests.md` | `docs/architecture/ui.md` | C (вх. 7) |
| `conductor/architecture/ui-manifests-roadmap.md` (новый в Ф4) | `roadmap/ui-manifests.md` | A |

### Упраздняется

| Старый путь | Часть | Примечание |
|---|---|---|
| `conductor/architecture/index.md` | D (`git rm`) | вх. 10; «Устройство» → `docs/index.md`, «Процесс агентов» → `process/index.md` (новый), прочее — по месту. Ссылки: `AGENTS.md:34`, `README.md:19`, `.agents-core/common.md:25`, `.pi/skills/architecture/SKILL.md:3,8`, `conductor/index.md` — вручную |
| `conductor/architecture/` | D | пуст после A–C |

Новые в D: `process/index.md`, `roadmap/index.md`, расширенный `docs/index.md`, `llms.txt` (L0) — оглавления ≤ 60 строк, подписи ≤ 120 знаков (DOC-01, DOC-02).

## 2. Место `ui-module.md`

`docs/architecture/ui-module.md`: описывает, как в u7-school устроен UI-модуль на `dmg-ui` (сторис, раскладка, пути к экрану, формы, тесты) — «как устроено», рядом с `frontend.md` (на него ссылается) и `ui.md`; читатели те же — постановщик и автор среза UI. `docs-layout` § 2 (`runners/u7-bot/src/legacy-ui/docs/`) устарел: `legacy-ui/` нет, бот целиком на `dmg-ui`. Отвергнуто: `process/ui-module.md` — UI разъехался бы по двум частям.

## 3. Разрез смешанных листов

Ссылок с якорем на три листа нет; ссылки «§N» текстом — переписать руками после разреза: `feature-model.md:61` → vision §4; `ui-manifests.md:25` → vision §3; `docs-strategy.md:3` → vision §5; `roadmap.md:53` → vision §5; `ui-screen-logic.md:14` → docs-strategy §3; `roadmap/docs-from-graph.md:31` → docs-strategy §2.

### `vision.md` (100 строк) → `docs/vision.md` (~40) + `roadmap/vision.md` (~60)

| Раздел | Куда |
|---|---|
| Шапка «Назначение», «Статус», «Где что смотреть» | обе, переписать; статус «концепция» — в roadmap |
| §1 Цель | docs — принцип «пишется в одном месте — полезно во многих» |
| §2 Один граф (D-78) | docs: принцип, «сшивка по Def», строки «домен», «UI» (UI — уже «есть»); roadmap: «процессы», «внешние сервисы», «развёртывание», «масштабы» |
| §3 UI: три механизма (D-79) | docs: bot-ui/web-ui, «унификация там, где бесплатна»; roadmap: cli-ui, bot-agent-ui, «Агент» |
| §4 Требование живёт в манифесте (D-80) | docs, кроме «Карточка» (`defineCard` запланирован) → roadmap |
| §5 Документация продукта (D-81) | docs: «Факты — детерминированно из графа» (сделано `docs gen`); roadmap: запросы агента, сайт/просмотрщик, «Конечному пользователю», «Модель решений» |
| §6 Процессы (D-83), §7 Развёртывание и масштабы (D-82), §8 Последовательность, §9 Отложено | roadmap |

### `docs-strategy.md` (74 строки) → `docs/docs-strategy.md` + `roadmap/docs-strategy.md`

| Раздел | Куда |
|---|---|
| Статус | docs, к В-2: `dmg-core docs gen`, `docs.generated` = `docs/state/`, коммитится, `docs gen --check` в `check`; несделанное — в roadmap |
| §1 Два вида | docs — концепция руками + состояние из графа |
| §2 Доменная документация | docs: граф → `docs/state/`, L0/L1/L2, коммитится; roadmap: запросы агента `ls`/`show`/`impact`, превью и матрица UI; `docs:domain`/`docs/domain/` — снять (заменено) |
| §3 Описания манифестов для LLM (`docs:llm`) | roadmap |
| §4 Техническая документация | docs: «Ручная»; roadmap: «Генерируемая» (`docs:tech`) |
| §5 Где что лежит | docs, переписать под `docs/`, `process/`, `roadmap/`, `docs/state/`, `platform/*/docs` (финально — в Ф5, D) |
| §6 Комментарии в коде | docs |

### `ui-manifests.md` (60 строк) → `docs/architecture/ui.md` + `roadmap/ui-manifests.md`

| Раздел | Куда |
|---|---|
| Шапка, Статус | docs |
| §1 Матрёшка | docs без колонки «В старом механизме» (снят); «Карточка — запланирован» → roadmap |
| §2 Ключевые правила | docs |
| §3 Спецификация экранов в манифесте | docs: превью и snapshot-тесты, «Уведомления», статусы «✅/❌» вне манифеста; roadmap: матрица «роль × экран», текстовое превью (`ScreenPreview`); карта переходов — ссылка на `docs/state/` (Mermaid сторис уже есть) |
| §4 Граф UI, §5 Связанные файлы | docs |

## 4. Места ссылок (без архива)

Старые пути: `conductor/{architecture,roadmap,guides,research,debt}…`, `conductor/{roadmap,product,product-guidelines,tech-stack,workflow-commands,workflow-release,release-check}.md`, `docs/backup.md` и относительные ссылки на них.

| Место | Файлов / вхождений | Как править |
|---|---|---|
| Скилы `.pi/skills/*` (`.claude/skills` — симлинк, копий нет) | 7 / 33: architecture 9, conductor-implement 8, conductor-setup 5, conductor-docs 4, conductor-review 4, conductor-newtrack 2, questions 1 | скриптом; вручную: `architecture/SKILL.md:3,8`, `conductor-review/SKILL.md:59,86`, `conductor-setup` (11 упоминаний `product`/`tech-stack`/`product-guidelines`; `code_styleguides` не трогать), голые имена листов (implement 10, setup 16, review 6; `rules.md` бывает листом пакета) |
| `.agents-core/` проектные: `common.md` 13, `README.md` 2, `roles/migrator.md` 2, `roles/documentarian.md` 1 | 4 / 18 | скриптом; `common.md:25` — вручную |
| `.agents-core/roles/{dmg-ui-author.md:68-69, dmg-reviewer.md:53}` | 2 / 3 | не править — блок `dmg:sync` из `roles.refs` |
| Копии ролей `.claude/agents/*`, `.pi/agents/*` | 22 / 298 | не править — `bun run agents:sync` |
| `AGENTS.md` | 8 | ФР-12: таблица «Где искать» (стр. 30–34) → ссылка на `llms.txt` вручную; прочее скриптом; стр. 44 polis не трогать |
| `llms.txt` | 0 старых | переписать как L0 в D |
| `.dmg/config.json` | 4 | `roles.refs` стр. 16, 17, 20 (`frontend.md`, `naming.md`); `docs.exempt` стр. 72 — удалить; затем `dmg:sync`, `agents:sync` |
| `.ts` | 12 / 16 | runtime: `domain-arch.ts:14`, `arch-check.ts:40,41`, `gen-e2e.e2e.ts:62`, фикстуры `domain-arch.test.ts:48,94`; фикстура `agent-gate.test.ts:289` (`conductor/architecture/state.md` — нет такого) → существующий путь; комментарии (9): `module-courses.dqs.ts:9`, `list-my-reviews.uc.ts:11`, `arch-check.ts:6`, `gen-e2e.e2e.ts:5`, `ui-code-scanner.ts:79`, `lint-rules.test.ts:3`, `pi-role.ts:15`, `agent-gate.ts:12`, `call-uc.ts:3` |
| `.sh`, `backup.contract` | 4 | `docs/backup.md`: `backup.sh:8,53,54`, `deploy.sh:25`, `backup.contract:2` |
| `docs/` | `index.md` 2, `ux.md` 4 | скриптом |
| `platform/*/docs` | 4 / 13: domain `course` 2, `school` 6, `stream` 3; ui `school` 2 | скриптом |
| README | `README.md` 6, `backend/dossier/README.md` 5, `runners/u7-bot/README.md` 2 | скриптом; `README.md:14-19` — вручную в D |
| `package.json` scripts, `.gitignore` | 0 | — |
| `conductor/` вне архива и треков | 61 / 30 абс. + 384 отн. | скриптом, относительные пересчитываются |
| Живой трек | `plan.md` 5 абс. + 2 отн.; `spec.md` 8 абс. + 5 отн. | только цели ссылок (Р-3) |
| `CHANGELOG.md` | 5 | не править |
| Архив | 304 `.md` | не править; Р-2 |

**Ловушка гейта архива.** `docs --check` обходит документы от входов; от `llms.txt` достижимо 160, из них 54 в архиве (через `queue.md` — 25 ссылок, `release-check.md` — 8, `roadmap.md` — 4 и др.). `exempt` снимает бюджет и подписи, ссылки проверяются (`node_modules/dmg-core/src/cli/docs/docs-checker.ts:19`). 28 достижимых архивных файлов содержат 67 ссылок на переносимое → Р-2 (~45 ссылок в 9 живых файлах: `queue.md`, `index.md`, `release-check.md`, `roadmap.md`, `discussion.md`, `docs-layout.md`, `schools-system.md`, `deferred-features.md`, `ui-screen-logic.md`). Проверка: `reach.ts` — 0 архивных документов в дереве. Резерв: правка `dmg-core` (`exempt` снимает и ссылки) — вне границ.

## 5. Скрипт замен

Одноразовый Bun-скрипт в scratchpad; в репо — только эта таблица и проверочный скрипт ссылок (Ф5, `scripts/`, с тестом).

**Вход:** таблица `старый → новый` (файлы и каталоги `conductor/roadmap/`, `conductor/debt/`, `conductor/guides/lesson-design/`, `conductor/research/`), `--part A|B|C|D`. Порядок: `git mv` части → скрипт.

**Алгоритм для текстового файла** (кроме исключений «Границ»):

1. `oldDir`/`newDir` — каталог файла до и после `git mv`.
2. Ссылки `](цель[#якорь])` и `[id]: цель` вне блоков кода: разрешить от `oldDir`, прогнать через таблицу (точное совпадение, затем самый длинный префикс каталога), привести к относительной от `newDir`; сохранить `./`, хвостовой `/`, якорь, текст. Цели в `node_modules/`, `docs/state/` — пересчитать по новой глубине.
3. Абсолютные `(\./)?conductor/…` в тексте, обратных кавычках и коде — по таблице; регулярка `conductor/[\w.@/-]*[\w/]`; `conductor/roadmap.md` — точное совпадение раньше префикса `conductor/roadmap`.
4. Р-2: `…archive/<id>/<файл>.md` → `…archive/<id>/`.
5. Отчёт: замены по файлам и нерешённые упоминания (префикс старого каталога вне таблицы: `conductor/architecture/`, `…/index.md`, `…/ui/`, `…/state.md`) — руками.

**Ловушки:** глубина меняется (`conductor/roadmap/x.md` 2 → `roadmap/x.md` 1; `conductor/architecture/x.md` → `process/x.md` 1, но `docs/architecture/x.md` 2); единственный якорь — `workflow.md:27`; «§N» текстом — руками (§ 3); пути в обратных кавычках `docs --check` не видит — ловит проверочный скрипт и grep; голые имена листов (≈35 мест) — руками; белый список: `conductor/process/kinship.md` (polis), `conductor/code_styleguides` (общий скил), `conductor/guides/lesson-design.md` (только CHANGELOG), `data/fullstack-js/*/module-plan.md`; архив исключать явным префиксом (304 файла отслеживаются, хоть `conductor/archive/` и в `.gitignore`); производные файлы ролей в скрипт не попадают; живой трек — только цели ссылок. Порядок в коммите: `git mv` → скрипт → ручные правки из отчёта → `dmg:sync`, `agents:sync` → проверки.

## 6. Порядок частей Ф5 и проверки

**A roadmap → B process → C docs → D входы**, один коммит на часть; между частями дерево рабочее.

| Часть | Состав | Особенности |
|---|---|---|
| A `roadmap/` | `roadmap.md` → `stages.md`, `roadmap/*`, `debt/*`, `system-landscape`, `feature-model(ing)`, `*-roadmap.md` половины разрезов | первой: `.ts`-константы (`DEBT_MD`, `arch-check`, `gen-e2e`, фикстуры) — сбои скрипта видны сразу |
| B `process/` | 11 листов `architecture/` → `process/`, `phase-modes.md` → `conductor/`, `workflow-commands/-release`, `release-check`, `guides/` → `process/content/` и `test-worlds.md` | больше всего ссылок; `roles.refs` `naming.md`; `dmg:sync` + `agents:sync` |
| C `docs/` | `layout`, `extract`, `frontend`, `ui-module`, `ui`, `vision`, `docs-strategy`, `decisions`, `product/*`, `tech-stack`, `research/`, `backup` | `roles.refs` `frontend.md`; удалить `docs.exempt` `conductor/architecture/ui/`; `.sh`-комментарии |
| D входы | `process/index.md`, `roadmap/index.md`, `docs/index.md`, тонкий `conductor/index.md`, `llms.txt`, `AGENTS.md`, `README.md`, ручные места скилов и `common.md`, `git rm` `architecture/index.md`, правило `workflow.md:89`, строка polis в `discussion.md` (Р-4) | завершает приёмку |

**После каждой части:**

1. `bun run dmg:check`, `bun run agents:check`, `bun run docs:check`, проверочный скрипт ссылок.
2. `grep -rn` старых путей части вне `conductor/archive/`, `CHANGELOG.md`, живого трека — ноль.
3. Для A — `bun test scripts/` и `bun run gen:e2e`; во всех частях — `bun run check` целиком (базовая линия 6363 pass).
4. `git status data/` пуст (НФР-3).
5. В конце D — `reach.ts`: 0 архивных документов в дереве; в `conductor/` — `tracks/`, `archive/`, `tracks.md`, `queue.md`, `workflow.md`, `phase-modes.md`, `index.md`; замер пути входа ≤ 48 491 токена.

## 7. Расхождения spec / `docs-layout` с деревом

| Что | В spec / docs-layout | Факт → решение |
|---|---|---|
| Раскладка | `docs-layout` § 2: `conductor/process/`, `conductor/guides/`, `research/`, `debt/` остаются | ВП-2 главнее: `process/`, `process/content/`, `docs/research/`, `roadmap/debt/` |
| `architecture/ui/*` | `legacy-ui/docs/`, `guides/bot-ui-concept.md` | нет таких; `ui-module` → `docs/architecture/` |
| `phase-modes.md` | не назван | → `conductor/phase-modes.md` (ВП-2) |
| `architecture/index.md` | не назван | упраздняется в D |
| `roadmap.md` → `roadmap/index.md` | ФР-10 | → `roadmap/stages.md` + тонкий `index.md` (Р-1) |
| `tech-stack.md` | ФР-10: «→ `docs/ops/`» | → `docs/tech-stack.md` (Р-1) |
| `docs/backup.md` | «устройство → docs/» | уже в `docs/` → `docs/ops/backup.md` |
| Объём ссылок | `docs-layout` § 3: ~70 на `agents.md`, ~90 в `.ts` | `agents.md` — 31; `.ts` — 16 в 12 файлах (7 — константы и фикстуры) |
| Состав ФР-11 | скилы, роли, `AGENTS.md`, `.dmg/config.json`, `.ts` | плюс `README.md` ×3, `platform/*/docs`, `docs/ux.md`, `docs/index.md`, `.sh`, `backup.contract` |
| Архив и гейт | «архив не правится» | `docs --check` видит 54 архивных документа → Р-2 |
| Критерий 4 | вне `conductor/archive/` | плюс `CHANGELOG.md` и живой трек (Р-3) |
| Разрез `ui-manifests.md` | «генерация карт и матриц — `roadmap/`» | карта переходов уже в `docs/state/`; в roadmap — матрица и превью |

## Правила

DOC-01 (бюджеты оглавлений ≤ 60 строк), DOC-02 (подписи ≤ 120 знаков), DOC-03 (знание только в листе), DOC-04 (ссылки и якоря), DOC-05 (`exempt` на существующий путь), DOC-06/07 (реестры `decisions.md`, `debt/*`, `discussion.md` достижимы от входа), TST-08 (в тестах `.ts` меняются только строки путей). Формат — `dmg-core docs show D-114`.

## Критерии приёмки

- Таблица § 1 покрывает все 72 строки; после Ф5 в `conductor/` вне `archive/` и `tracks/` — только `index.md`, `queue.md`, `tracks.md`, `workflow.md`, `phase-modes.md`.
- Разрезанные листы без смеси; `docs-strategy` (Статус) и roadmap (этап 4) — к В-2.
- `grep` старых путей — ноль вне `conductor/archive/`, `CHANGELOG.md`, живого трека.
- `dmg:check`, `agents:check`, `docs:check`, `docs:gen --check`, `bun run check` зелёные; 6363 pass; удалённых тестов нет.
- Проверочный скрипт ссылок — ноль битых; архивных документов в дереве `docs --check` нет.
- `git status data/` пуст; путь входа по пяти задачам `docs-tree` ≤ 48 491 токена.
