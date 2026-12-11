import { TaskAr, TaskArDef, type TaskState } from '@u7-scl/domain/task';
import { MemoryRepo } from 'dmg-core/testing';
import type { TaskRepo } from './task.repo';

/**
 * Фейк порта `TaskRepo` для тестов UC и ER: запись — память базы, выборки —
 * `where` по ключам снимка и вопрос `TaskAr.isOpen`, как у `TaskJsonRepo`
 * (сверяет `RepoContract`, D-128).
 */
export class TaskRepoFake
  extends MemoryRepo<TaskAr, TaskState>
  implements TaskRepo
{
  constructor() {
    super(TaskArDef, TaskAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findOpenByKey = async (kind: string, key: string) =>
    this.where((s) => s.kind === kind && s.key === key).filter((t) =>
      t.isOpen(),
    );
  findOpenByKind = async (kind: string) =>
    this.where((s) => s.kind === kind).filter((t) => t.isOpen());
  findOpenByExecutor = async (executorId: string) =>
    this.where((s) => s.executorId === executorId).filter((t) => t.isOpen());
}
