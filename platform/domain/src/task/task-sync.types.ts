import type { Timestamp } from 'dmg-core';
import type { TaskAr } from './task/task.ar';
import type { TaskRefs } from './task/task.state';

/** Дело, которое сейчас ждёт у владельца: ключ, его идентификаторы и момент, с которого оно ждёт. */
export type TaskSyncItem = {
  readonly key: string;
  readonly refs: TaskRefs;
  readonly since?: Timestamp;
};

/** Вход сверки: вид, исполнители и все дела вида, что сейчас ждут. */
export type TaskSyncRequest = {
  readonly kind: string;
  readonly executorIds: readonly string[];
  readonly items: readonly TaskSyncItem[];
};

/** Итог сверки: новые, с обновлёнными `refs` и закрытые задачи. */
export type TaskSync = {
  readonly opened: readonly TaskAr[];
  readonly refreshed: readonly TaskAr[];
  readonly closed: readonly TaskAr[];
};
