# Технологический стек

- **Язык, среда, пакеты:** TypeScript, Bun (workspaces: `platform/*`, `backend/*`, `frontend/*/*`, `runners/*`, `authoring/*`)
- **Платформа DMG:** `dmg-core` (`~/dev/tools/dmg/dmg-core`) — весь код проекта; подключён по git-тегу `#v0.14.0` (D-61; 2026-12-07 — отступление от правила графа записью долга по узлу, D-120, трек `questionnaire-redesign`); форма проекта `monorepo` (D-OS-2); проверки `bun run arch:check` (`dmg-core/arch`), тесты — `dmg-core/testing`. Правила и решения — `bunx dmg-core docs show <ID>`, `node_modules/dmg-core/llms.txt`
- **UI на манифестах:** `dmg-ui` (`~/dev/tools/dmg/dmg-ui`), git-тег `#v0.21.0` (D-OS-7; 2026-12-07 — порт выхода беседы снят, D-UI-153; UI-37 с отступлением по узлу, D-UI-152); правила `UI`, `CH`, `TG`; вход — `node_modules/dmg-ui/llms.txt`. Весь бот на `dmg-ui`: старый механизм UI и мост сняты 2026-12-07 (трек `questionnaire-redesign`, D-OS-14); UI-модуль проекта — [ui/ui-module.md](./architecture/ui/ui-module.md)
- **Telegram-бот:** grammy (`runners/u7-bot`), `markdown-to-telegram`
- **Валидация:** valibot, `@valibot/to-json-schema` `^1.8.0` (ниже теряет `hint` и `sensitive` в JSON Schema входов — D-119 `dmg-core`)
- **Импорт контента:** `authoring/w3school` — `openai` SDK (DeepSeek, `src/core/ai-service.ts`), cheerio, turndown
- **Линтинг и форматирование:** Biome; архитектурные правила — `noRestrictedImports` и GritQL-плагины `dmg-core` (`node_modules/dmg-core/biome-plugins/*.grit`)

## Агентная инфраструктура
- **Среды:** Claude Code (основная), pi (внешний исполнитель) — [environments.md](./architecture/environments.md)
- **Роли агентов:** источник `.agents-core/roles/` (роли платформы — копии поставки `dmg:sync`, проектные — свои); копии сред — `bun run agents:sync` (`scripts/agents-sync.ts`)
- **Гейт после субагента:** `scripts/agent-gate.ts` — хук `SubagentStop` в Claude Code, расширение `.pi/extensions/subagent/` в pi
