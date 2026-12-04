# Итог трека `study-time`

## Базовая линия (2026-12-05)

| Где | Команда | Результат |
|---|---|---|
| u7-school (`b3dc07d8`) | `bun run check` | зелёный после починки гейта (`b3dc07d8`: признак C-DEBT-70, biome `noStaticOnlyClass`): `dmg:check`, `agents:check`, `docs:check`, biome, `tsc`, `arch:check`, `gen:e2e`, тесты |
| u7-school (`b3dc07d8`) | `CI=true bun test` | 5943 pass, 0 fail (508 файлов), 231 снимок, 13108 `expect` |
| u7-school (`b3dc07d8`) | `bun run graph` | узлов — 478, рёбер — 769, внешних ссылок — 0 |
| пакеты | — | `dmg-core` `0.11.1`, `dmg-ui` `0.14.2` |

## Пилот ролей

| Шаг | Роль, модель | Итог |
|---|---|---|
| Ф1 базовая линия | оркестратор (скрипт) | `check` + `CI=true bun test` + `graph`, ≈3 мин |

## Решения без ответа
