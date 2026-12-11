import type { TaskAr } from './task/task.ar';
import type { TaskRefs } from './task/task.state';

/** Дело, которое владелец открывает исполнителям (вход `openTasks`). */
export type TaskOpeningRequest = {
  readonly kind: string;
  readonly key: string;
  readonly refs: TaskRefs;
  readonly executorIds: readonly string[];
};

/** Итог открытия: новые задачи и открытые, у которых обновлены `refs`. */
export type TaskOpening = {
  readonly opened: readonly TaskAr[];
  readonly refreshed: readonly TaskAr[];
};
