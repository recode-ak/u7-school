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
