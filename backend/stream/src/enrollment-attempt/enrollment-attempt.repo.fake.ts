import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
  type EnrollmentAttemptState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { EnrollmentAttemptRepo } from './enrollment-attempt.repo';

/**
 * Фейк порта `EnrollmentAttemptRepo` для тестов UC: записи — память базы,
 * поиск по паре идёт по ней же. Id пары один (П-3) — второй записи той же
 * пары быть не может.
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
    )[0];
}
