import type { EnrollmentAttemptAr } from '@u7-scl/domain/stream';
import type { Repository } from 'dmg-core/app';

/** Порт репозитория попыток кодового слова: принимает и возвращает Ar (API-03). */
export type EnrollmentAttemptRepo = Repository<EnrollmentAttemptAr> & {
  /** Запись пары «человек + поток»; `undefined` — попыток не было. */
  findByPair(
    userId: string,
    streamId: string,
  ): Promise<EnrollmentAttemptAr | undefined>;
};
