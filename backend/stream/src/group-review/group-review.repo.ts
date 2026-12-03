import type { GroupReviewAr } from '@u7-scl/domain/stream';
import type { Repository } from 'dmg-core/app';

/** Порт репозитория круга пересмотра: принимает и возвращает Ar (API-03). */
export type GroupReviewRepo = Repository<GroupReviewAr> & {
  /** Круг школы по UUID. */
  findById(uuid: string): Promise<GroupReviewAr | undefined>;
};
