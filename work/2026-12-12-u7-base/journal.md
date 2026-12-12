# Журнал: «Перевод u7 на основу процесса из `dmg-core` + подъём на `v0.20.0`»

| Дата | Шаг | Формат | Участники | Итог | Модель, время |
|---|---|---|---|---|---|
| 2026-12-12 | Свежая копия, проба `0.20.0` | менеджер | — | `bun install`, `graph`, `seed:fixtures`; `0.20.0` + `dmg-ui 0.27.1`: 5553 теста зелёные, DOC-04 — одна ссылка на `docs/process.md` пакета | полный `check` ~35 с |
| 2026-12-12 | Моделирование, рамка | штурм (одна шляпа) | product | `spec.md`; вопросов человеку нет | Opus, — |
| 2026-12-12 | Проектирование | штурм | tech-lead, architect | `plan.md`: 3 фазы + приёмка | Opus, — |
| 2026-12-12 | Ф1 подъём | менеджер (шляпа developer) | — | 25 `package.json`, маршрут `AGENTS.md` (D-129 п. 4), навык слоя → `docs/guides/index.md` пакета, `feature-modeling.md`, `commands.md`, `tech-stack.md`; `docs:links` поймал путь пакета без `node_modules/` | полный `check` ~35 с, зелёный, 5553 теста |
| 2026-12-12 | Ф1 ревью | проверка | reviewer (Opus, 105k ток., 3,8 мин) | замечание: 2 важных (живой «process.md §6» в `feature-modeling.md`, D-30 без пометки D-129), 5 заметок; 1–5 внесены в коммит Ф2 | — |
| 2026-12-12 | Ф2 оглавление и процесс + правки ревью Ф1 | менеджер (шляпы documentalist, tech-lead) | — | `docs/product/index.md`, `people/index.md` (оглавление), `people/common.md`; дополнения manager, development, modeling, implementation, acceptance; удалены 5 процессов и `platform/` (совпадают с основой — `diff`); `AGENTS.md`, `llms.txt`, ссылки; `docs.exempt` снят; DOC-04 ловит битый якорь основы — проверено порчей | гейт фазы (`agent-gate` → полный check) зелёный |
| 2026-12-12 | Ф3 специалисты | менеджер (шляпы documentalist, tech-lead) | — | 11 дополнений, facilitator удалён (`work/observations.md` — путь основы); знание слоя UI (tech-lead, developer, test-designer, reviewer, security-auditor — `MdText`) — «до навыка слоя UI от `dmg-ui`»; чек-лист допуска — в `layer-access.md` пакета (сверено `grep`); ритм: сам вместо задания — `diff` с основой мал. Процесс u7: 1 903 → 502 строки | гейт фазы: только `.md` — `docs:check`, `docs:links` зелёные |
| 2026-12-12 | Ф2 ревью + правки | проверка; менеджер | reviewer (Opus, 160k ток., 4,3 мин) | принять, 4 заметки (подсказка о расходе комнаты, контур в «Фреймворк dmg-core», пути `roadmap/`) — внесены | `docs:check`, `docs:links` зелёные |

## Хвосты

- Свежая копия: `bun run check` красный без `bun run graph` и `seed:fixtures` — описано в `docs/ops/commands.md` «Свежая копия», но копию, заведённую координатором, это не готовит; заметил только по красному.
- Ревью Ф1 (п. 6): хук `SubagentStop` в `.claude/settings.json` настроен на снятые роли — хвост трека У, уже в карте (после трека П).
- Ревью Ф1 (п. 7): `docs/architecture/ui-module.md:9` — роль `dmg-ui-author`, которой больше нет — треку UI.
- Бриф Ф1 перечислил строки `feature-modeling.md` по номерам и пропустил живую строку 15: гейт ловит только ссылки, упоминание пути текстом — нет. В брифе уборки — `grep` по имени, а не номера строк.
