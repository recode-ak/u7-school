# Менеджер — дополнение Open School

**Основа:** [менеджер](../../node_modules/dmg-core/docs/product/manager.md)

## Дополнительно к [«Память работы»](../../node_modules/dmg-core/docs/product/manager.md#память-работы)

- **Очереди школы** — `docs/roadmap/`, оглавление [планы](../roadmap/index.md): долг — `docs/roadmap/debt/` (по реестрам: код, тесты, продукт), обсуждение — `docs/roadmap/discussion.md`, отложенные возможности — `docs/roadmap/deferred-features.md`.
- **Расход своей комнаты** менеджер берёт из среды или итога сессии. Сессия в копии своего расхода не видит — прочерк с причиной («сессия в копии, расход — в итоге работы»); ведущий очереди при слиянии снимает его `bun run trails --worktree <копия> --since <дата>` ([команды](../guides/ops/commands.md), «Тропинки») и дописывает в итог работы.
- **Лист нумерации** — [нумерация ID в open-school](../guides/architecture/numbering.md): серии open-school, «Последний выданный ID», диапазоны параллельных работ.
