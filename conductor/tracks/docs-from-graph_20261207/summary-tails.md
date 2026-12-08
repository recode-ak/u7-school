# Хвосты приёмки: docs-from-graph_20261207

**Назначение:** что сделано с пунктами ревью и приёмки вне объёма трека ([workflow.md](../../workflow.md), «Хвосты приёмки»).

| Пункт | Откуда | Что сделано | Коммит | Осталось |
|---|---|---|---|---|
| Бриф и red поставщика заказывают лишние тесты детерминизма (Ф2: −16 тестов на ревью) | `dmg-reviewer`, Ф2 | Гайд поставщика `graph-extension.md` § 5 (TST-08/09): у поставщика — один сквозной тест повтора на приложение, детерминизм рендера проверяет пакет | dmg-core 908f041 | — |
| `DISC-OS-1`: перечень модулей в `layout.md` руками дрейфует от кода | `documentarian`, `docs-tree` Ф10 (вход `docs-layout`) | «Модули на Def» в `docs/architecture/layout.md` — ссылкой на `docs/state/`; запись `DISC-OS-1` снята | u7-school e619edd6a | — |
| Устаревшие заготовки `roadmap/docs-from-graph.md`, `roadmap/docs-layout.md` | `documentarian`, Ф5 | Удалены; кандидат `[?]` в `tracks.md` снят, ссылки `roadmap/index.md`, `queue.md`, spec и бриф трека поправлены; `roadmap/stages.md` этап 4 — строка о сделанном | u7-school e619edd6a | — |
| Открытые вопросы заготовки `docs-layout` § 4: (1) реестр решений процесса; (2) место состояния; (3) остаток `process/` — кандидат в пакет | заготовка `docs-layout` | (1) один реестр `docs/decisions.md`; (2) `docs/state/` (В-4 spec); (3) — `DISC-22` в `discussion.md` `dmg-core` (раскладка polis — `DISC-OS-29`) | dmg-core 7dce7cc | (3) — разбор, когда второй проект начнёт расходиться |
