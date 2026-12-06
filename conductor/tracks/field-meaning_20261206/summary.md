# Итог трека `field-meaning_20261206`

> Черновик: заполняется по ходу трека, финал — в Фазе 5.

## Базовая линия (2026-12-06)

| Репо | Версия, коммит | Гейт | Результат |
|---|---|---|---|
| u7-school | `1062af9` (v0.10.1) | `bun run check` | зелёный: 6291 pass / 0 fail (531 файл) + генератор e2e 5 pass |
| u7-school | | `CI=true bun test` | 6291 pass / 0 fail |
| u7-school | | `bun run graph` | узлов 512, рёбер 855, внешних ссылок 0 |
| `dmg-core` | `0.12.0`, `cb0dab5` | `check` / `e2e` | 2779 pass / 0 fail (207 файлов); e2e 12 pass |
| `dmg-ui` | `0.18.0`, `6a5acfa` | `check` / `smoke` | 7742 pass / 0 fail (364 файла); smoke ok (13 входов) |

`@valibot/to-json-schema`: u7-school — `^1.7.1` (стоит 1.7.1); `dmg-core` и `dmg-ui` — `^1.7.1` в `package.json`, стоит 1.8.0. Зависимость `dmg-ui` от `dmg-core`: `peerDependencies` `^0.11.0`, `devDependencies` `#v0.11.0`.

Ловушка: `bun run smoke` в `dmg-ui` требует спецификатор — локально `bun run smoke "git+file://$PWD#vX.Y.Z"`.

## Пилот ролей

| Фаза | Шаг | Роль, модель, усилие | Итог |
|---|---|---|---|
| Ф1 | бриф | `dmg-tech-lead`, Sonnet `high` | 186k токенов, 59 вызовов, 8,7 мин; стратегических вопросов нет; В-1 (`docs:covers --strict` красный на `main` после D-118) — сверка шагом `documentarian` |
