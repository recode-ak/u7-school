# Итог трека `dmg-graph-ext`

> Заполняется по ходу трека; итоговая редакция — на финальном гейте (Ф6).

## Базовая линия (2026-11-15)

| Репо | Проверка | Итог |
|---|---|---|
| `dmg-core` (`5e5da64`, v0.4.0) | `bun run check` | зелёный: 1718 pass / 0 fail, 147 файлов; `docs:covers`, `docs:jsdoc` — зелёные |
| `dmg-core` | `bun run e2e` | `e2e: ok` |
| u7-school (`59d78594`) | `bun run check` | зелёный: 3545 pass / 0 fail, 336 файлов |
| u7-school | `CI=true bun test` | 3545 pass / 0 fail, 9863 expect |
| u7-school | `bun run arch:check` | нарушений нет (example — 0, domain — 0) |

## Пилот F

_Расход фазы 1 и замечания ревью — после Ф1._

## Пилот ролей

| Фаза | Роль | Модель | Итог вызова |
|---|---|---|---|
