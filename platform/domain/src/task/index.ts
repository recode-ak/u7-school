// API домена модуля task для своего пакета реализации (включая контракт).

export * from './contract';
export { MyTasksDqs } from './my-tasks.dqs';
export type { MyTasksSlice } from './my-tasks.types';
export { TaskAr, TaskArDef } from './task/task.ar';
export {
  TaskKind,
  TaskRefs,
  TaskState,
  TaskStatus,
  TaskView,
} from './task/task.state';
export type { OpenTask } from './task/task.types';
export { TaskOpeningDcs } from './task-opening.dcs';
export type {
  TaskOpening,
  TaskOpeningRequest,
} from './task-opening.types';
export { TaskSyncDcs } from './task-sync.dcs';
export type {
  TaskSync,
  TaskSyncItem,
  TaskSyncRequest,
} from './task-sync.types';
// gen:exports
