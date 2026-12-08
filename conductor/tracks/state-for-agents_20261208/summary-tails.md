# Хвосты приёмки: state-for-agents_20261208

**Трек:** [summary](./summary.md) · [plan](./plan.md)

| Пункт | Откуда | Что сделано или куда ушёл | Коммит | Что осталось |
|---|---|---|---|---|
| Маршрут роли: к узлу — сначала страница в состоянии и «Код:», затем код | замер Ф6, критерий 3 spec | правка ролей `dmg-core` (`agents/common.md` «Где искать», `dmg-tech-lead` «Как работать») — Нурболат, herald `q_gbcwdggm3f`, «исправить»; вошла в `v0.16.0`, в u7-school — `agents:sync` | `dmg-core` 1f82d2a; u7 263ba6ad0 | подтвердит следующий замер состояния |
| Машинная проверка CODE-04 для номеров spec (`ФР-N`, `В-N`) в коде пакета | ревью Ф2 | тот же класс, что DISC-7 `dmg-core` «CODE-04 машиной»; `grep` по коду пакета чист | — | — |
| Срок `LEGACY_MARKERS` (прежний маркер состояния) | бриф Ф3, T-13 | условие из `reference/state.md` выполнено (u7-school на 0.16, «удалено 0»); Нурболат, herald `q_bs0ybegz68` — B: убрать сейчас; срез [legacy-markers](./slices/legacy-markers.md) | `dmg-core` 6f7c8a5, `v0.16.1` 235a50c; u7 — см. коммит подъёма | — |
| Слияние ветки `state-for-agents` u7-school в `main`, релиз 0.14.2 (`scripts/release.sh`), выкатка | приёмка Ф8 | за Нурболатом; CHANGELOG `[0.14.2]` готов | 263ba6ad0 | слияние, релиз, выкатка; после — `bun install` в основной копии `../u7-school` |
| Рабочие копии трека | ветка трека | `~/dev/tools/dmg/state-for-agents/{dmg-core,dmg-ui}` слиты в `main` пакетов; u7 — `../u7-school-state-for-agents` | — | `git worktree remove` и ветки `state-for-agents` — после слияния u7-school |
