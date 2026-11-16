# Итог: `dmg-ui-chat` — мессенджеры: `chat-ui` и `tg-bot`

Цель трека: общая часть мессенджеров `dmg-ui/chat-ui` и Telegram `dmg-ui/tg-bot` поверх ядра `dmg-ui`; живой пример; тег `v0.2.0`. Spec — [spec.md](./spec.md).

## Базовая линия (2026-11-17)

| Репо | Проверка | Итог |
|---|---|---|
| `dmg-ui` (`c8bdc2f`, `v0.1.0` + 2 коммита, `dmg-core@0.6.2`) | `bun run check` | зелёный: biome — 318 файлов; `tsc` чистый; тесты — 883 pass, 0 fail, 1734 expect, 89 файлов, 14 снимков |
| u7-school (`b2f4df6de`) | `bun run check` | зелёный: biome — 1082 файла; `arch:check` — нарушений нет; тесты — 3436 pass, 0 fail, 331 файл |
| u7-school | `CI=true bun test` | 3436 pass, 0 fail, 9652 expect, 331 файл |
| u7-school | `bun run arch:check` | нарушений нет (`example`, `open-school`, `domain` — по 0) |

Красных тестов и промежуточных состояний на старте нет.

## Стратегические решения, принятые без ответа (Автопилот)

Пока нет: В1 (Ф1), С2 и С3 (Ф2) — ответы из herald; С1 (Ф2) закреплён утверждённым планом.
