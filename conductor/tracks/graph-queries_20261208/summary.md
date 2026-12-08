# Итог трека: запросы к графу — `show`, `impact`, `who-calls`

**Трек:** `graph-queries_20261208` · [spec](./spec.md) · [план](./plan.md)

Итог заполняется по завершении трека; до того — базовая линия и пилот ролей.

## Базовая линия (2026-12-08)

| Репо | Точка | `bun run check` | `CI=true bun test` |
|---|---|---|---|
| u7-school | `a10aced1e` (ветка `graph-queries`) | зелёный | 6409 pass / 0 fail, 529 файлов, 333 снимка |
| `dmg-core` | `37b4565` (`v0.16.2`, ветка `graph-queries`) | зелёный | 3127 pass / 0 fail, 227 файлов |

Свежая рабочая копия u7-school: до `bun run seed:fixtures` 5 тестов `DataDirAudit` красные — `data/fixtures` не под git (ловушка chronicle `R-20261015-0911-18`), посев пишет только в `data/fixtures` копии.

## Пилот ролей

| Фаза | Роль | Модель | Итог |
|---|---|---|---|
