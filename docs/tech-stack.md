# Технологический стек

- **Язык, среда, пакеты:** TypeScript, Bun (workspaces: `platform/*`, `backend/*`, `frontend/*/*`, `runners/*`, `authoring/*`)
- **Платформа DMG:** `dmg-core` (`~/dev/tools/dmg/dmg-core`) — весь код проекта; подключён по git-тегу `#v0.20.0` (D-61; 2026-12-12 — процесс документами по пути: основа процесса в `docs/product/` пакета, продукт пишет дополнения, ролей, скилов и `sync` нет, навык слоя — `node_modules/dmg-core/docs/guides/index.md`, D-129, карта `legacy-process`; 2026-12-09 — контрактный набор репозитория `RepoContract` (D-128), пирамида тестов и уровни проверки (D-126, D-127), трек `test-audit-u7`; 2026-12-09 — открытые данные: `F.service`, повтор с `F.secret` → `REQUEST_CONFLICT`/`executed`, нейтральные тексты валидации, трек `sensitive-replay-logs`; 2026-12-08 — состояние `docs/state/` для агента-разработчика, D-122, трек `state-for-agents`; запросы к графу `show`, `impact`, `who-calls` и секция `graph.app` в `.dmg/config.json`, D-123, трек `graph-queries`); форма проекта `monorepo` (D-OS-2); проверки `bun run arch:check` (`dmg-core/arch`), тесты — `dmg-core/testing`. Правила и решения — `bunx dmg-core docs show <ID>`, `node_modules/dmg-core/llms.txt`
- **UI на манифестах:** `dmg-ui` (`~/dev/tools/dmg/dmg-ui`), git-тег `#v0.27.1` (D-OS-7; 2026-12-09 — лист «Тесты UI» (`node_modules/dmg-ui/docs/reference/testing.md`), трек `test-audit-u7`; 2026-12-09 — причина отказа `executed`, нейтральное замечание закрытого поля, `RefusalText` из корня; 2026-12-08 — разделы состояния для агента-разработчика, D-UI-156; пометки видов связей для запросов к графу, D-UI-157); правила `UI`, `CH`, `TG`; вход — `node_modules/dmg-ui/llms.txt`. Весь бот на `dmg-ui`: старый механизм UI и мост сняты 2026-12-07 (трек `questionnaire-redesign`, D-OS-14); UI-модуль проекта — [ui-module.md](./architecture/ui-module.md)
- **Telegram-бот:** grammy (`runners/u7-bot`), `markdown-to-telegram`
- **Валидация:** valibot, `@valibot/to-json-schema` `^1.8.0` (ниже теряет `hint` и `sensitive` в JSON Schema входов — D-119 `dmg-core`)
- **Импорт контента:** `authoring/w3school` — `openai` SDK (DeepSeek, `src/core/ai-service.ts`), cheerio, turndown
- **Линтинг и форматирование:** Biome; архитектурные правила — `noRestrictedImports` и GritQL-плагины `dmg-core` (`node_modules/dmg-core/biome-plugins/*.grit`)

## Агентная инфраструктура
- **Процесс и специалисты:** `docs/product/`; среда агента (модель, pi, DeepSeek) — вне репо, в agora
- **Гейт фазы:** `scripts/agent-gate.ts` (`docs/ops/commands.md`, «Гейт по уровням»)
