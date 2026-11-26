# Итог трека `courses-dmg-ui`

## Базовая линия (2026-11-26)

| Где | Команда | Результат |
|---|---|---|
| u7-school (`06bfed07`) | `bun run check` | зелёный: `dmg:check`, `agents:check`, biome (1180 файлов), `tsc`, `arch:check` — нарушений 0, `gen:e2e` |
| u7-school (`06bfed07`) | `CI=true bun test` | 3683 pass, 0 fail (361 файл), 9 снимков |
| u7-school (`06bfed07`) | `bun run graph` | узлов — 195, рёбер — 252, внешних ссылок — 0 |
| dmg-ui (`f2bb66c`, `v0.7.1`) | `CI=true bun test` | 5567 pass, 0 fail (284 файла), 22 снимка |
