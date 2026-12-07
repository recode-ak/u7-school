# Итог трека: генерация документации из графа и перенос документации u7-school

**Трек:** `docs-from-graph_20261207` · [spec](./spec.md) · [plan](./plan.md)

> Черновик: заполняется по ходу трека.

## Базовая линия (2026-12-07)

| Репо | Ветка, коммит | `bun run check` | `CI=true bun test` |
|---|---|---|---|
| u7-school | `docs-from-graph`, `bf954a6` | зелёный | 6178 pass / 0 fail, 520 файлов, 328 снимков, 13 049 `expect` |
| `dmg-core` | `v0.14.0` (`343df2c`) | зелёный, `docs --check` — 64 документа | 2874 pass / 0 fail, 208 файлов, 5890 `expect` |

Ловушка рабочей копии: в свежем worktree нет `data/fixtures` (под `.gitignore`) — 5 тестов `DataDirAudit` падают с `ENOENT`; лечится `bun run seed:fixtures` (chronicle `R-20261015-0911-18`).

## Пилот ролей

## Удалённые тесты

## Решения без ответа (Автопилот)
