import type { MessageAr } from '@u7-scl/domain/messages';
import type { Repository } from 'dmg-core/app';

/** Порт репозитория: принимает и возвращает Ar (API-03). */
export type MessageRepo = Repository<MessageAr> & {
  findById(uuid: string): Promise<MessageAr | undefined>;
};
