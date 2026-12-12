# Ф5: тексты для agora и памяти (черновик, отдаётся координатору)

Пишет в agora основная сессия проекта (координатор): `agora/AGENTS.md`, «Доступ». Номера R-… — по «Последний выданный ID» в `agora/requests/index.md` на момент подачи. Коммит и тег — заполняются после Ф4.

## 1. Ответ на R-1 (в раздел «Ответ» и «Судьба» `R-1-u7-school-machine.md`, статус — отвечен)

**Ответ.** Сделано треком У «Уборка старого процесса в u7» (ветка `work/legacy-u7`, коммит `cbd80c792`):

1. `process/token-economy.md` — удалён; § 4 «Тропинки» — в `docs/ops/commands.md`, «Тропинки».
2. `process/deepseek.md`, `process/environments.md` — удалены; устройство гейта фазы (`scripts/agent-gate.ts`, `AGENT_GATE_JOBS`) — `docs/ops/commands.md`, «Гейт по уровням».
3. `process/numbering.md` — удалён; серии u7 и правило владения — `docs/architecture/numbering.md`, общая таблица — ссылкой на `agora/knowledge/numbering.md`.
4. Ссылки на машинные листы — на `~/dev/agora/knowledge/environment/…` или сняты.
5. `scripts/pi-role.ts` — удалён (решение Нурболата 2026-12-12: среда pi в u7 уходит целиком; комнаты pi — общим инструментом, трек П). Расход DeepSeek `.cache/pi-runs/` — вне git, не трогали.

**Судьба.** Репо u7 без машинного знания; привязка к машине — `agora/knowledge/projects/u7-school.md` (обновить — запрос ниже, п. 3).

## 2. Запрос к polis — битые ссылки на `u7-school/process/numbering.md`

```markdown
# R-<n>. Ссылки polis на нумерацию u7-school стали битыми

**От:** u7-school · **Кому:** polis · **Подан:** 2026-12-12
**Срочность:** на будущее
**Статус:** открыт

## Ситуация
u7-school перешла на новый формат процесса и удалила `process/` и `conductor/` (трек «Уборка старого процесса в u7», 2026-12-12).

## Что хотели сделать
Чтобы правило нумерации ID у polis продолжало вести в живой источник.

## Что помешало
polis ссылается на `u7-school/process/numbering.md` («новая серия ID — сначала в общую таблицу u7-school»): `AGENTS.md`, `conductor/process/numbering.md`, `kinship.md`, `conductor/workflow.md`, `debt/README.md`, `docs/decisions.md`, скил `conductor-docs`. Этого листа больше нет. Перенос процесса в polis отложен — u7 polis не правит.

## Случаи
—

## Предложение
Общая таблица серий — `agora/knowledge/numbering.md`; серии u7 — `u7-school/docs/architecture/numbering.md`. Новая серия — запросом в agora. Чеклист родства `kinship.md`: процессы u7 и polis разошлись (u7 — `docs/product/`), сверка по старому чеклисту больше не работает.
```

## 3. Запрос к agora — привязка u7 к машине и Автопилот

```markdown
# R-<n>. u7-school: обновить привязку к машине и Автопилот после уборки старого процесса

**От:** u7-school · **Кому:** agora · **Подан:** 2026-12-12
**Срочность:** на будущее
**Статус:** открыт

## Ситуация
Трек «Уборка старого процесса в u7» (2026-12-12) удалил из u7-school роли (`.agents-core/`, `.claude/agents/`, `.pi/agents/`), скилы (`.pi/skills`, `.claude/skills`), `pi-role.ts`, `.pi/settings.json`, `.pi/subagent.json`, хук `SubagentStop`, `conductor/` и `process/`. Процесс u7 — `docs/product/`, работы — `work/`, очередь — `work/index.md`.

## Что хотели сделать
Чтобы общие знания и правила для агентов не вели в удалённое.

## Что помешало
1. `knowledge/projects/u7-school.md`: «Среды и роли» описывает роли, модель роли, хук, pi-роли, скилы, `pi-role.ts`, «Копии в репо (до R-1)» — всего этого больше нет. Остаётся: гейт фазы (`scripts/agent-gate.ts`, `AGENT_GATE_JOBS`), `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=50` в `.claude/settings.json`, «Память и проверки», «Прод».
2. `knowledge/agents.md`, Автопилот: п. 8 ведёт в «шаг „Хвосты приёмки“ в `workflow.md` проекта» — в u7 его заменяет `docs/product/processes/shared/acceptance.md`; п. 9 — «в u7-school — `conductor/queue.md`» — теперь строка «Разрешение» в `work/index.md`, правило — `docs/product/processes/development.md`, «Выбор работы». Термин «plan.md трека» в u7 — `tasks.md` работы.
3. Решение Нурболата 2026-12-12: заготовки `roadmap/model-effort-ab.md` (A/B модели и усилия по шагам) и `roadmap/agent-step-journal.md` (журнал шагов агента) — машинное знание, переносятся в agora с переписью под комнаты нового формата (скелет сравнения сохранить). Из u7 удалены, текст — git u7, тег `v0.17.2` / коммит `cbd80c792^`.

## Предложение
1. `projects/u7-school.md` — переписать «Среды и роли» под новый формат: процесс читается по путям, ролей и скилов нет.
2. Автопилот пп. 8–9 — ссылаться на процесс проекта без имён файлов u7 или с новыми адресами.
3. Заготовки — в `agora/work/` или `knowledge/environment/` по выбору Asema.
4. `knowledge/environment/machine.md`: тяжёлые прогоны (гейт, `bun run check`, `bun test` всего репо) при нескольких сессиях — через `flock ~/.cache/heavy-run.lock <команда>` (правило координатора u7 2026-12-12; в репо проекта его нет — знание машины).
```

## 4. Память агента (`~/.claude/projects/-home-nur-dev-kalki-u7-school/memory/`)

Правит трек У сам (карта, «Границы»); здесь — список для координатора, чтобы не правил параллельно:

- `feedback-knowledge-not-history.md` — «архив трека = spec+summary+summary-tails, долг в conductor/debt/» → архив работы — `work/archive/` (spec + summary), долг — `roadmap/debt/`.
- `feedback-decision-numbering-per-repo.md` — `conductor/architecture/numbering.md` → `docs/architecture/numbering.md`.
- `feedback-questions-unfold-or-decide.md` — `conductor/architecture/questions.md`, скил `questions` → `docs/product/people/index.md`, «Что идёт человеку», «Как спрашивать».
- `feedback-finish-then-stop.md` — сверить с Автопилотом п. 9 (`work/index.md`).
- `feedback-deepseek-delegation.md` — `process/agent-modes.md` → режимы — agora.
- `feedback-token-economy.md` — сверить ссылки на `process/`.
- `feedback-tests-move-not-copy.md`, прочие — grep по `conductor/`, `process/`, `.agents-core`.
