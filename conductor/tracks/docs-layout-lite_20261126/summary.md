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
