# Бриф Ф1: подъём `dmg-core` на `0.20.0`

Исполнитель — менеджер в шляпе developer (механика). Режим — поведение сохраняется.

## Что

1. `#v0.19.1` → `#v0.20.0` у `dmg-core` во всех `package.json` (`git grep -l 'dmg-core.git#'`), `bun install`, `bun.lock`.
2. D-129 «Подъём»: пп. 1–3 сделаны треком У (секций `skills`/`roles`/`instructions` нет, `sync --check` в `check` нет, блока `dmg-core:begin/end` нет — проверить `grep`); п. 4 — маршрут в `AGENTS.md`: вход пакета `node_modules/dmg-core/llms.txt`, менеджер основы `node_modules/dmg-core/docs/product/manager.md` (в Ф1 — строкой в «Фреймворк dmg-core»; полный переход «Вход» на контур — Ф2); п. 5 — `roles.refs` нет (сняты треком У); п. 6 — ссылки на снятые пути пакета; п. 7 — кода на снятых экспортах нет (`grep 'dmg-core/cli'` вне `node_modules` — только тест классификатора команд, строка `bunx dmg-core sync` как пример вызова; не трогать).
3. Снятые пути пакета: `skills/dmg-architecture/SKILL.md` → `docs/guides/index.md` (навык слоя `dmg-core`) — `AGENTS.md`, `docs/product/people/developer.md`, `tech-lead.md`; `docs/process.md` → основа `docs/product/` — `roadmap/feature-modeling.md:3` (строки 95, 100 — история замысла, не трогать). `dmg-ui` `skills/dmg-ui/SKILL.md` — остаётся (`dmg-ui 0.27.1`).
4. `docs/ops/commands.md` «Подъём пакета платформы» п. 3: оговорку «`dmg-core sync` в u7 не запускается» — по факту `0.20.0` (команда снята: подсказка и код 2); peer-диапазон `dmg-ui` может не включать новый `dmg-core` — bun ставит молча, совместимость показывает `check`.
5. `docs/tech-stack.md`: тег `#v0.20.0` и что принёс (D-129: процесс — основой в пакете, ролей, скилов и доставки нет).

## Проверка

`bun run check` зелёный (через `flock ~/.cache/heavy-run.lock`); `grep` снятых путей пакета вне истории — пусто.

## Сдача

Коммит «u7: dmg-core v0.20.0 (D-129)» с тегом и SHA пакета (`35b45b4`).
