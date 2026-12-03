import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
  type EnrollmentAttemptState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { EnrollmentAttemptRepo } from './enrollment-attempt.repo';

/**
 * Фейк порта `EnrollmentAttemptRepo` для тестов UC: записи — память базы,
 * поиск по паре идёт по ней же. Две записи одной пары (гонка двух первых
 * неудач) — берётся запись с большей версией.
 */
export class EnrollmentAttemptRepoFake
  extends MemoryRepo<EnrollmentAttemptAr, EnrollmentAttemptState>
  implements EnrollmentAttemptRepo
{
  constructor() {
    super(EnrollmentAttemptArDef, EnrollmentAttemptAr.restore);
  }

  findByPair = async (
    userId: string,
    streamId: string,
  ): Promise<EnrollmentAttemptAr | undefined> =>
    this.where(
      (state) => state.userId === userId && state.streamId === streamId,
    ).sort((a, b) => b.version - a.version)[0];
}
