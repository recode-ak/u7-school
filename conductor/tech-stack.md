# Технологический стек

## Основное
- **Язык:** TypeScript
- **Среда выполнения и менеджер пакетов:** Bun

## Фреймворки и библиотеки
- **Платформа DMG:** пакет `dmg-core` — отдельный репо `~/dev/tools/dmg/dmg-core`, подключён по git-тегу (`git+ssh…#v0.10.0`, D-61); весь код — на нём, форма проекта — `monorepo` (D-OS-2), проверки — `dmg-core/arch` (слои, единицы `workspaces` ARC-14…16, реестры долга `conductor/debt/`), тестовые хелперы — `dmg-core/testing`; старый механизм UI контроллеров — каталог раннера `runners/u7-bot/src/legacy-ui` (D-OS-5), уходит с переходом контроллеров на `dmg-ui` ([порядок](./roadmap/controllers-transition.md))
- **UI на манифестах:** пакет `dmg-ui` — отдельный репо `~/dev/tools/dmg/dmg-ui`, по git-тегу (`#v0.8.0`) у корня, раннера, описания фронта `platform/ui` и пакетов `frontend/*/*` (D-OS-7); входы `dmg-ui`, `dmg-ui/chat-ui`, `dmg-ui/tg-bot`, `dmg-ui/server`, `dmg-ui/graph`, `dmg-ui/dmg-core` (виды генератора); правила `UI`, `CH`, `TG` — в `arch:check`; виды генератора фронта и роль `dmg-ui-author` — поставщик `dmg-ui` в `.dmg/config.json` (D-113 `dmg-core`); рядом со старым механизмом — через мост ([перенос контроллера](./architecture/ui/controller-to-dmg-ui.md))
- **Telegram Bot:** Grammy
- **Валидация данных:** Valibot
- **Интеграция ИИ:** DeepSeek через SDK `openai` (`authoring/w3school/src/core/ai-service.ts`)
- **Линтинг и форматирование:** Biome; архитектурные правила — `noRestrictedImports` и GritQL-плагины пакета `dmg-core` (`node_modules/dmg-core/biome-plugins/*.grit`)

## Агентная инфраструктура
- **Среды:** Claude Code (основная), pi (внешний исполнитель) — процесс — `conductor/architecture/environments.md`
- **Роли агентов:** единый источник `.agents-core/roles/` (роли платформы — копии поставки `dmg:sync` от `dmg-core` и `dmg-ui`, проектные — свои), генератор копий сред `scripts/agents-sync.ts` (`bun run agents:sync`)
- **Гейт после субагента:** `scripts/agent-gate.ts` — хук `SubagentStop` в Claude Code, расширение `.pi/extensions/subagent/` в pi
- Без новых зависимостей: скрипты на Bun, расширение pi использует пакеты из поставки pi
