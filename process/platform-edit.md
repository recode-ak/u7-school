# Правка платформы из u7-school

**Назначение:** как u7-school правит `dmg-core` и `dmg-ui`, когда нужное проекту принадлежит платформе. Выпуск версии `dmg-core` — его `RELEASING.md`; почему по тегу — D-61 ([decisions.md](../conductor/architecture/decisions.md)).

---

Пакеты живут в своих репо — `~/dev/tools/dmg/dmg-core` (GitHub `recode-ak/dmg-core`), `~/dev/tools/dmg/dmg-ui` — и подключены по тегу `git+ssh://git@github.com/recode-ak/<пакет>.git#vX.Y.Z`; `node_modules/<пакет>` — только для чтения.

Платформа развивается параллельно с u7-school: что нужно проекту и принадлежит платформе, правится в платформе, а не обходится в проекте. Агенты вправе править репо пакета по этому порядку; коммит в репо пакета — отдельно, его SHA — в коммите u7-school.

1. Правка в репо пакета — по его TDD и документации (вход — `llms.txt` пакета); код пакета пишут авторы по брифу, шаги 2–4 — orchestrator.
2. В репо пакета зелёные `bun run check` и проверка поставки: `bun run e2e` у `dmg-core`, `bun run smoke` у `dmg-ui`; коммит там.
3. Версия: `version` в `package.json` пакета → тег `vX.Y.Z` → push `main` и тега (у `dmg-core` — `RELEASING.md`, «Обновление пакета у потребителя»; у `dmg-ui` — тот же порядок). Push пакета — с подтверждения Нурболата, как и push u7-school, если трек не разрешил иное.
4. В u7-school — `#vX.Y.Z` во всех `package.json`, где объявлен пакет (`git grep -l '"<пакет>": "git+ssh'`), → `bun install`; при изменении доставляемых документов, скилов и ролей — `bun run dmg:sync` и `bun run agents:sync`; `bun run check` зелёный; коммит, в сообщении — тег и SHA пакета. После подъёма тега `dmg-ui` `dmg:check` красный до `dmg:sync` (пакет поставляет роли и скил); его `peerDependencies` задают минимальный `dmg-core` — минимум выше подключённого тега: сначала подъём `dmg-core`.

Правка, нужная u7-school, но меняющая контракт пакета, — сначала решение в `docs/decisions.md` пакета.
