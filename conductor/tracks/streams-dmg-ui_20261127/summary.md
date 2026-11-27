# Итог трека `streams-dmg-ui`

## Базовая линия (2026-11-27)

| Где | Команда | Результат |
|---|---|---|
| u7-school (`bd2c361f`) | `bun run check` | зелёный: `dmg:check`, `agents:check`, `docs:check`, biome, `tsc`, `arch:check`, `gen:e2e`, тесты |
| u7-school (`bd2c361f`) | `CI=true bun test` | 3883 pass, 0 fail (369 файлов), 80 снимков |
| u7-school (`bd2c361f`) | `bun run graph` | узлов — 263, рёбер — 389, внешних ссылок — 0 |
| пакеты | — | `dmg-ui` `0.11.0`, `dmg-core` `0.10.0` в `node_modules` |

## Пилот ролей

| Шаг | Роль, модель | Итог |
|---|---|---|
| Ф1 базовая линия | оркестратор (скрипт) | вместо flash: три команды в фоне, вызов flash дороже сверки |
