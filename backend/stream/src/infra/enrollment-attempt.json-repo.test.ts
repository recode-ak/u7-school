import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
  type EnrollmentAttemptState,
} from '@u7-scl/domain/stream';
import { expectOk, RepoContract, testUuid } from 'dmg-core/testing';
import * as v from 'valibot';
import type { EnrollmentAttemptRepo } from '../enrollment-attempt/enrollment-attempt.repo';
import { EnrollmentAttemptRepoFake } from '../enrollment-attempt/enrollment-attempt.repo.fake';
import { EnrollmentAttemptJsonRepo } from './enrollment-attempt.json-repo';

// Репозиторий попыток кодового слова (`<dbDir>/streams/enrollment-attempts.json`):
// массив снимков, запись пары «человек + поток»; id пары выводит прикладной
// слой (`EnrollmentAttemptId`). Контракт репозитория — набор `RepoContract`
// (D-128).

const STREAM = '77777777-7777-4777-8777-777777777777';
const OTHER_STREAM = '88888888-8888-4888-8888-888888888888';
const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const T0 = Date.UTC(2026, 5, 1, 10);
const U1 = testUuid(1);
const U2 = testUuid(2);
const U3 = testUuid(3);

const row = (
  uuid: string,
  userId: string,
  streamId: string,
): EnrollmentAttemptState => ({
  uuid,
  userId,
  streamId,
  failures: 0,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
});

/**
 * Порт `EnrollmentAttemptRepo` не знает `findById`, а набор читает им
 * записанное: подкласс на защищённом `stored`, порт ради теста не расширяем.
 * Разбор — `EnrollmentAttemptArDef.state`, как в `rows()` репозитория.
 */
class AttemptRepoOnFile extends EnrollmentAttemptJsonRepo {
  async findById(uuid: string) {
    const record = await this.stored(uuid);
    return record === undefined
      ? undefined
      : EnrollmentAttemptAr.restore(
          v.parse(EnrollmentAttemptArDef.state, record),
        );
  }
}

class AttemptRepoInMemory extends EnrollmentAttemptRepoFake {
  findById = async (uuid: string) => this.restored(uuid);
}

type AttemptRepoWithId = EnrollmentAttemptRepo & {
  findById(uuid: string): Promise<EnrollmentAttemptAr | undefined>;
};

const asList = (attempt: EnrollmentAttemptAr | undefined) =>
  attempt === undefined ? [] : [attempt];

new RepoContract<
  EnrollmentAttemptAr,
  EnrollmentAttemptState,
  AttemptRepoWithId
>({
  name: 'EnrollmentAttemptJsonRepo',
  real: (path) => new AttemptRepoOnFile(path),
  fake: () => new AttemptRepoInMemory(),
  sample: (uuid) =>
    expectOk(
      EnrollmentAttemptAr.create({ uuid, userId: USER, streamId: STREAM }, T0),
    ),
  restore: EnrollmentAttemptAr.restore,
  queries: [
    {
      name: 'findByPair',
      rows: [
        row(U1, USER, STREAM),
        row(U2, OTHER_USER, STREAM),
        row(U3, USER, OTHER_STREAM),
      ],
      ask: async (repo) => asList(await repo.findByPair(USER, STREAM)),
      expect: [U1],
      order: 'any',
    },
  ],
}).describe();
