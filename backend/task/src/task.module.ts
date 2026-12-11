import { TaskModuleDef } from '@u7-scl/domain/task';
import type { Identified } from 'dmg-core';
import { type ModuleDeps, ModuleFromDef, type ModuleMap } from 'dmg-core/app';
import type { TaskRepo } from './task/task.repo';
import { CloseTasksUc } from './task/uc/close-tasks.uc';
import { ListMyTasksUc } from './task/uc/list-my-tasks.uc';
import { OpenTasksUc } from './task/uc/open-tasks.uc';
import { SyncTasksUc } from './task/uc/sync-tasks.uc';
// gen:defs:imports

/**
 * Резолвер модуля: зависимости фреймворка (`ModuleDeps`) и репозиторий
 * задач. Фасадов нет: модуль задач ни от кого не зависит.
 */
export type TaskDeps = ModuleDeps & {
  readonly tasks: TaskRepo;
  // gen:deps
};

/** Карта «Def → класс» модуля task (API-05). */
export const taskMap = {
  useCases: {
    openTasks: OpenTasksUc,
    closeTasks: CloseTasksUc,
    listMyTasks: ListMyTasksUc,
    syncTasks: SyncTasksUc,
    // gen:defs:useCases
  },
  reactions: {
    // gen:defs:reactions
  },
  jobs: {
    // gen:defs:jobs
  },
} satisfies ModuleMap<typeof TaskModuleDef, TaskDeps, Identified>;

/** Модуль task с зависимостями — для сборки приложения. */
export function createTaskModule(deps: TaskDeps) {
  return new ModuleFromDef<typeof TaskModuleDef, TaskDeps, Identified>(
    TaskModuleDef,
    taskMap,
    deps,
  );
}
