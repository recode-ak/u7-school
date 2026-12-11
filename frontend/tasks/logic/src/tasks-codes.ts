import { MyTasksScreenDef, TasksUiModuleDef } from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
import type { TasksFacts } from './tasks-facts.types';
// gen:imports

/** Реестр кода модуля `tasks`. */
export const tasksCodes = (facts: TasksFacts = {}): CodeLoaders =>
  CodeLoaders.of(TasksUiModuleDef, [
    CodeLoader.screen(
      MyTasksScreenDef,
      async () =>
        new (await import('./view-my-tasks/my-tasks.scode')).MyTasksScreenCode(
          facts.now,
        ),
    ),
    // gen:codes
  ]);
