import type { TaskAr } from '@u7-scl/domain/task';
import type { Repository } from 'dmg-core/app';

/**
 * Порт репозитория задач: принимает и возвращает Ar (API-03). Выборки сужают
 * по ключам записи, признак «открыта» — вопрос `TaskAr.isOpen` (D-87);
 * порядок не обещают — его задаёт `MyTasksDqs`.
 */
export type TaskRepo = Repository<TaskAr> & {
  /** Задача по UUID. */
  findById(uuid: string): Promise<TaskAr | undefined>;
  /** Открытые задачи дела — вида и ключа — у всех исполнителей. */
  findOpenByKey(kind: string, key: string): Promise<TaskAr[]>;
  /** Открытые задачи вида у всех исполнителей. */
  findOpenByKind(kind: string): Promise<TaskAr[]>;
  /** Открытые задачи исполнителя, любых видов. */
  findOpenByExecutor(executorId: string): Promise<TaskAr[]>;
};
