import { ok, type Result, type Timestamp } from 'dmg-core';
import { TaskAr } from './task/task.ar';
import type { TaskOpening, TaskOpeningRequest } from './task-opening.types';

/**
 * Открытие дела исполнителям (DOM-06): у кого открытой задачи этого вида и
 * ключа нет — `TaskAr.create`, у кого есть — `refresh` (момент открытия
 * прежний, Р-1). Повтор исполнителя во входе даёт одну задачу. Вход —
 * открытые задачи этого дела; id новых задач даёт вызывающий.
 */
export class TaskOpeningDcs {
  constructor(private readonly openTasks: readonly TaskAr[]) {}

  /** Новые и обновлённые задачи — их регистрирует вызывающий. */
  apply(
    request: TaskOpeningRequest,
    newId: () => string,
    at: Timestamp,
  ): Result<TaskOpening, never> {
    const { kind, key, refs } = request;
    const opened: TaskAr[] = [];
    const refreshed: TaskAr[] = [];
    for (const executorId of new Set(request.executorIds)) {
      const existing = this.openTasks.find(
        (task) => task.executorId === executorId && task.isFor(kind, key),
      );
      if (existing) {
        const res = existing.refresh(refs, at);
        if (!res.ok) return res;
        refreshed.push(existing);
        continue;
      }
      const created = TaskAr.create(
        { uuid: newId(), kind, key, refs, executorId },
        at,
      );
      if (!created.ok) return created;
      opened.push(created.value);
    }
    return ok({ opened, refreshed });
  }
}
