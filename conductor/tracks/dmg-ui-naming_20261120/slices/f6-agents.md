# Бриф Ф6: агенты ведут на `naming.md` пакета `dmg-ui`

Черновик — `dmg-tech-lead` (Sonnet), правка — orchestrator. Закрывает ФР-8, критерий 11.

## Границы

- Правятся только файлы u7-school: `.agents-core/roles/dmg-ui-author.md`, `.agents-core/common.md`, `.claude/skills/architecture/SKILL.md`, `conductor/architecture/naming.md` «Пакет набора UI». Последний план не называет, но он устарел (`*.code.ts`, `.app.ts`, `.const.ts`): без правки в проекте остаётся второй источник имён.
- Производные — `bun run agents:sync` (`.agents-core/roles/*.md` + `dmg-core-common.md` + `common.md` → `.claude/agents/`, `.pi/agents/`); `agents:check` сверяет. Скил `architecture` не генерируется.
- Роли и скил `dmg-core` — **не правятся**: `dmg-architecture` маршрутизирует только DMG, роли пакета про `dmg-ui` не знают; путь к UI идёт через проектный скил → `llms.txt` `dmg-ui` (стр. 22 → `naming.md`).
- `node_modules/dmg-ui` — `0.3.2`, `naming.md` нет (подъём — трек 3). Оговорка — один раз, в `common.md` «Срез UI»: пока файла нет, читать `~/dev/tools/dmg/dmg-ui/docs/reference/naming.md`. Убрать при подъёме — вход трека 3.

## Было → станет

| Файл | Было | Станет |
|---|---|---|
| `dmg-ui-author.md` «Что читать» | — | строка «Имена и раскладка файлов UI, проверка `NM-01`» → `node_modules/dmg-ui/docs/reference/naming.md` |
| там же, «Где лежит код» | D-OS-1 + проектный `naming.md` «Пакет набора UI» | D-OS-1, пакет набора — `naming.md` проекта (только проектное) |
| «Применимые ID» | без `NM-01` | + `NM-01` |
| «Генератор UI-видов не знает» | «имена — по таблице брифа и `naming.md`» | имена, суффиксы, папки и тесты — по `naming.md` пакета, не по брифу и не по соседним старым файлам |
| «Гейт до отчёта» | — | + «`NM-01` — тест, не `arch:check`; пример для потребителя — `naming.md` §7» |
| `common.md` «Проектные документы» | `naming.md` (генератор в проекте) | + «имена файлов UI — `naming.md` пакета `dmg-ui`» |
| `common.md` «Срез UI» | — | ссылка на `naming.md` пакета + оговорка про репо пакета; `NM-01` — тест, не `arch:check` |
| `SKILL.md` режим UI | правила `UI`/`CH`/`TG` | + `NM`; имена и раскладка — `naming.md` пакета, `NM-01` (тест) |
| `conductor/architecture/naming.md` «Пакет набора UI» | перечень видов файлов набора и канала | ссылка на `naming.md` §2, §3 пакета; остаётся проектное: пакет, `exports`, канал в раннере, `workspaces` |

Таблиц суффиксов в проектных файлах нет — только ссылка.

## Проверка роли

Учебный набор ядра — `packages/core/testing/example` (`todo`, `users`).

Задание `dmg-ui-author` (без подсказок по именам): в worktree `dmg-ui` от `fffaaf3` добавить в UI-модуль `todo` новый экран и уведомление на существующих операциях учебного домена, подключить к сторис и набору, код и его тесты, представление `chat-ui` (`packages/chat-ui/testing/example`); пути и имена — по документации пакета; не коммитить; отчёт — файлы и откуда каждое решение.

Чек-лист orchestrator:

1. `git -C ~/dev/tools/dmg/dmg-ui status --short` пуст → `git worktree add <scratchpad>/dmg-ui-f6 -b tmp/f6-role-check fffaaf3` → `bun install --frozen-lockfile`.
2. Роль с cwd в worktree; основное дерево пакета не трогается.
3. В worktree: `bun test checks/repo-file-names.test.ts`, `bun run check`, `bun run browser`.
4. Оценка: имена и места — по §1–§5 `naming.md`, без вопросов. Промах — пробел `naming.md` или роли → `summary.md`; правка `naming.md` — на `main` пакета отдельным коммитом после уборки.
5. Уборка: `git worktree remove --force <путь> && git branch -D tmp/f6-role-check` (только временные ветка и worktree); основное дерево — `status` пуст, HEAD прежний.

## Правила

`NM-01` (тест, не `arch:check`), `UI-*`, `CH-*`, `TG-*`, D-OS-1, D-UI-112, TST-08, CODE-04.

## Критерии приёмки

1. `NM-01` и ссылка `reference/naming.md` — в каждом из трёх файлов агентов; `rg '\.scode|\.ncode|\.ui-app' .agents-core .claude/skills` — пусто.
2. `rg "по таблице брифа" .agents-core` — пусто; `rg '\.code\.ts|\.app\.ts|\.const\.ts' conductor/architecture/naming.md` — пусто.
3. `agents:sync` → `agents:check` зелёный; diff — только источники и копии.
4. `bun run check` u7-school зелёный.
5. Проверка роли пройдена; worktree и ветка удалены; итог — в `summary.md`.

## Решения без вопроса

- Оговорка про репо пакета — в `common.md` (одна точка, видна всем ролям); снять в треке 3.
- Правка «Пакет набора UI» в проектном `naming.md` — да.
- Worktree вместо ветки в основном дереве — безопаснее, режим «без коммита» сохранён.
