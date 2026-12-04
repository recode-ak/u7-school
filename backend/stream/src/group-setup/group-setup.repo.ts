import type { GroupSetupAr } from '@u7-scl/domain/stream';
import type { Repository } from 'dmg-core/app';

/** Порт репозитория настройки группы: принимает и возвращает Ar (API-03). */
export type GroupSetupRepo = Repository<GroupSetupAr> & {
  /** Запись школы по UUID. */
  findById(uuid: string): Promise<GroupSetupAr | undefined>;
};
