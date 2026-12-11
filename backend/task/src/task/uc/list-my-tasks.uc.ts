import {
  ListMyTasksUcDef,
  MyTasksDqs,
  type TaskModuleDef,
} from '@u7-scl/domain/task';
import { type Caller, type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { TaskDeps } from '../../task.module';

type Input = ParsedInputOf<typeof ListMyTasksUcDef>;

/**
 * Мои задачи по одной: исполнитель — субъект вызывающего, его открытые
 * задачи → `MyTasksDqs`; задача страницы — `view()`. Ничего не пишет.
 */
export class ListMyTasksUc extends UseCaseFromDef<
  typeof ListMyTasksUcDef,
  TaskDeps,
  undefined,
  Identified
> {
  constructor(deps: TaskDeps, module: typeof TaskModuleDef) {
    super(ListMyTasksUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(
    input: Input,
    _: undefined,
    __: UnitOfWork,
    caller: Caller<Identified>,
  ) {
    const mine = await this.resolve.tasks.findOpenByExecutor(
      this.subject(caller).uuid,
    );
    const { total, page, task } = new MyTasksDqs(mine).page(input.page ?? 0);
    return ok(task ? { total, page, task: task.view() } : { total, page });
  }
}
