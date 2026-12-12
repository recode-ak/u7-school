# Итог карты: A/B старого и нового формата на фиче «Задачи»

Карта — [map.md](./map.md) (2026-12-11). Вердикт вслепую — за новый формат (B); с 2026-12-11 он основной в `main`. Итог с цифрами и выводами — отчёт [docs/research/ab-tasks-2026-12.md](../../../docs/research/ab-tasks-2026-12.md).

## Архив — что куда ушло

По правилу «знание, а не история»: в `work/archive/` — карта и итог, остальное — в git, последний коммит с файлами целиком — `6e91126c2` (архив — малой работой `work/2026-12-12-legacy-tails.md`).

| Было | Стало |
|---|---|
| `work/maps/2026-12-11-ab-tasks.md` | [map.md](./map.md) |
| `work/maps/ab-tasks-mode.md`, `ab-tasks-prompt-a.md`, `ab-tasks-prompt-b.md` — режим и первые сообщения вариантов | удалены; формат приглашения — лист менеджера основы, «Другая комната» |
| `work/maps/ab-tasks/transcript-cost.ts` — цена сессии по транскриптам | удалён; замер — `bun run trails` (`docs/guides/ops/commands.md`, «Тропинки») |
| `work/maps/ab-tasks/case-{x,y}.js` — кейсы живого прогона панелью | удалены; панель — `docs/roadmap/test-modes/` |
