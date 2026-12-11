# Инструменты A/B «Задачи»

- `transcript-cost.ts` — цена сессии по транскриптам Claude Code: токены (дедуп по `message.id`), активное время (перерывы > 3 мин не считаются), главная сессия и `subagents/`. Запуск: `bun transcript-cost.ts ~/.claude/projects/<каталог проекта> [до ISO-времени] < /dev/null`. Этап считался разностью снимков на его границах.
- `case-x.js`, `case-y.js` — кейсы живого прогона панелью (`roadmap/test-modes.md` в `main`): прототип `manual-walk.prototype.js` встраивается во вкладку web Telegram через Claude in Chrome, затем кейс. X = вариант B (мир `organizer-tasks`), Y = вариант A (мир `group-tasks`). Подтверждение «Исключить» → «Да» не жать: бан фиктивного id в живой dev-группе.
- Слепота: жребий X/Y — до проверки в файле вне репо, раскрытие — после вердикта.
