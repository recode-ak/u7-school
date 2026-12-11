import type { TaskRefs } from './task.state';

/** Вход открытия задачи: id даёт прикладной слой, остальное — владелец дела. */
export type OpenTask = {
  readonly uuid: string;
  readonly kind: string;
  readonly key: string;
  readonly refs: TaskRefs;
  readonly executorId: string;
};
