import {
  SyncTasksUcDef,
  type TaskModuleDef,
  TaskSyncDcs,
} from '@u7-scl/domain/task';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { TaskDeps } from '../../task.module';

type Input = ParsedInputOf<typeof SyncTasksUcDef>;

/**
 * Сверить задачи вида: открытые задачи вида → `TaskSyncDcs` → новые,
 * обновлённые и закрытые в UoW. Id новых задач — `crypto.randomUUID`.
 */
export class SyncTasksUc extends UseCaseFromDef<
  typeof SyncTasksUcDef,
  TaskDeps,
  undefined,
  Identified
> {
  constructor(deps: TaskDeps, module: typeof TaskModuleDef) {
    super(SyncTasksUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(input: Input, _: undefined, uow: UnitOfWork) {
    const { tasks } = this.resolve;
    const open = await tasks.findOpenByKind(input.kind);
    const res = new TaskSyncDcs(open).apply(
      input,
      () => crypto.randomUUID(),
      this.now(),
    );
    if (!res.ok) return res;
    const { opened, refreshed, closed } = res.value;
    for (const task of [...opened, ...refreshed, ...closed]) {
      uow.register(task, tasks);
    }
    return ok({ opened: opened.length, closed: closed.length });
  }
}
