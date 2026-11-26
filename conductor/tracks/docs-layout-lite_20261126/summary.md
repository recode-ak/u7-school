# Итог: `docs-layout-lite`

## Базовая линия (2026-11-26, `87b5cc7`)

- `bun run check` — зелёный; `CI=true bun test` — 3682 pass / 0 fail, 360 файлов.
- `bunx dmg-core docs --check` — нарушений нет, документов — 101; исключений `docs.exempt` — 8, из них с причиной «трек `docs-layout`» — 4 (`workflow.md`, `lesson-design.md`, `architecture/ui/`, скил `conductor-docs`).

### Замер «до» (`wc -m`)

| Файл | Знаков |
|---|---|
| `conductor/index.md` | 2 673 |
| `conductor/product.md` | 3 061 |
| `conductor/product-guidelines.md` | 2 394 |
| `conductor/tech-stack.md` | 2 115 |
| `conductor/workflow.md` | 25 206 |
| `.pi/skills/conductor-docs/SKILL.md` | 4 477 |
| `conductor/guides/lesson-design.md` | 16 832 |
| `conductor/roadmap.md` | 18 589 |
| **Итого** | **75 347** |

## Ф1 — свежий читатель (Sonnet)

- «Как закрыть фазу» — `llms.txt` → `conductor/index.md` → `workflow.md` «Протокол завершения фазы»: с первого оглавления.
- «Как закоммитить» — `conductor/index.md` → `workflow-commands.md` → `workflow.md` шаги 5–7: с первого оглавления.
- Исправлено по отчёту: в листе коммитов — команда git note и отдельный коммит `conductor(plan)`, строка `Co-Authored-By` — из подсказки сессии; вход в протокол фазы — «все задачи, кроме User Manual Verification».
- Не берём: «Автопилот» вне репо — глобальная инструкция агента, так задумано; `.claude/skills/` — та же копия, что `.pi/skills/` (один файл).

## Ф2 — сомнения исполнителей (к «Хвостам приёмки»)

- ФР-5 (Sonnet): роли объявлены дважды — `Role` (`platform/domain/src/user/user/roles.ts`) и `UserRoleName` (`user.state.ts`); код, вне трека.
- ФР-5 (Sonnet): `platform/domain/docs/` — только лист `course.md`, концепций остальных модулей нет.
- Принято без проверки по коду (не опровергнуто, а снято): «ADMIN не создаёт модули/потоки», «AUTHOR не ведёт потоки» — прежние формулировки `product.md`.
- ФР-6 (Sonnet): сверка логгера, `now`, `serializeError` с `dmg-core/app` и колонка «Сейчас» генерации документации оставлены без проверки по коду пакета — уточняются в spec этапа 3.
- ФР-6, отклонение: битая ссылка в `archive/school-stories-form_20261121/spec.md` на удалённый `dmg-ui-design.md` заменена текстом — `docs --check` проверяет ссылки и в архиве (исключение — только бюджет).
- ФР-4, отклонение: flash запускался с `--thinking high` — `scripts/pi-role.ts` не принимает усилие, `low` из плана недоступен без правки скрипта.

## Финальный гейт (2026-11-26)

- `bun run check` — зелёный; `CI=true bun test` — 3682 pass / 0 fail, 360 файлов (как в базовой линии; тесты не менялись — трек только документации).
- `bunx dmg-core docs --check` — нарушений нет, документов — 106 (было 101: +6 листов `lesson-design/`, +2 листа `workflow-*`, −`lesson-design.md`, −`dmg-ui-design.md`, −`dmg-ui-entry.md`). Исключений `docs.exempt` — 5 (было 8), причины «трек `docs-layout`» нет.

### Замер «после» (`wc -m`)

| Файл | До | После |
|---|---|---|
| `conductor/index.md` | 2 673 | 2 980 |
| `conductor/product.md` | 3 061 | 2 295 |
| `conductor/product-guidelines.md` | 2 394 | 810 |
| `conductor/tech-stack.md` | 2 115 | 1 692 |
| `conductor/workflow.md` (+ `workflow-commands.md`, `workflow-release.md`) | 25 206 | 9 329 (+ 2 547 + 1 864) |
| `.pi/skills/conductor-docs/SKILL.md` | 4 477 | 2 236 |
| `conductor/guides/lesson-design.md` → `lesson-design/` (6 файлов) | 16 832 | 17 437 |
| `conductor/roadmap.md` | 18 589 | 8 599 |
| **Итого** | **75 347** | **49 789** (−34 %) |

Путь `conductor-newtrack` / `conductor-implement` (индекс, определение, `workflow.md`, скил): 39 926 → 19 342 (−52 %); со справочными листами `workflow-*` — 23 753 (−41 %). `lesson-design` вырос на оглавление, но читается по листу (56–87 строк вместо 387). Удалены `roadmap/dmg-ui-design.md` и `roadmap/dmg-ui-entry.md` (34 158 знаков), открытое из них — `controllers-transition.md` и `DISC-OS-2…5`.

## Ф2 — свежий читатель (Sonnet)

- «Как закрыть фазу» — `llms.txt` → `conductor/index.md` → `workflow.md`: с первого оглавления.
- «Как закоммитить» — `conductor/index.md` → `workflow-commands.md` (+ `workflow.md` шаги 5–7): с первого оглавления.
- «Какой стек» — `conductor/index.md` → `tech-stack.md`: с первого оглавления.
- «Что дальше по roadmap» — `conductor/index.md` → `roadmap.md` → `queue.md` → `tracks.md`: с первого оглавления.
- Исправлено по отчёту: строка «Очередь треков» в `conductor/index.md` (очередь не находилась из оглавления); подпункты этапа 3 `roadmap.md` начинались с 2 — перенумерованы (ссылка `docs-layout.md` § 4 поправлена).
- Не берём: «Автопилот» вне репо — глобальная инструкция агента, так задумано (как в Ф1); `courses` и этот трек оба `[~]` — так и есть, `courses` на паузе по `queue.md` п. 9б; версия Bun в `tech-stack.md` не указывается — фиксируется `bun.lock` и окружением; скил в `.pi/skills/` — та же копия, что `.claude/skills/`.

## Итог трека

**Цель** — облегчённый `docs-layout`: процесс, определение и roadmap, которые агент читает почти в каждом треке, — в порядок; перенос `conductor/architecture/` отложен до трека п. 17.

**Сделано:**
- Ф1: бюджет документов — рекомендация, превышение — `docs.exempt` с причиной «удобство агента» (скил `conductor-docs`, 40 строк); `workflow.md` — ядро цикла, справочное — листами `workflow-commands.md`, `workflow-release.md`; исключения обоих сняты.
- Ф2: определение сверено с кодом — роли по `user.state.ts` (студент — запись потока), модули по `AppDef`, имя Open School, без Elysia и CLI; стек — по `package.json`. Roadmap — только будущее; `dmg-ui-design.md`, `dmg-ui-entry.md` разнесены и удалены. `lesson-design.md` разрезан на оглавление и пять листов. Исключения без «трек `docs-layout`»; перенос — п. 17 очереди, кандидат `[?]` в `tracks.md`.

**Исполнители:** Ф2 — определение и roadmap — `general-purpose` Sonnet (2 вызова, приняты с одной правкой каждый), разрез `lesson-design` — DeepSeek flash ($0.04, 23 хода, приём без переделки, правка двух заголовков), исключения — оркестратор.

**Отклонения от плана:** см. «Ф2 — сомнения исполнителей» выше (ссылка в архиве, `--thinking high` у flash); кроме того — сообщение коммита `4339461` исправлено `--amend` до публикации (локально: `git add` вернул код 1 на `conductor/archive` в `.gitignore`, работа попала в коммит с сообщением плана).

**Решения без ответа (Автопилот, п. 8):** стратегических вопросов в треке не было — все решения тактические (разрез и имена листов `lesson-design/`, место открытого из `dmg-ui-*`, сохранённая нумерация этапов 3–5, правка одной ссылки в архиве).

**За Нурболатом:** ничего обязательного. Хвосты — [summary-tails.md](./summary-tails.md).
