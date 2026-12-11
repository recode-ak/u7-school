import {
  GroupParticipantAr,
  type GroupParticipantState,
} from '@u7-scl/domain/stream';
import { expectOk, RepoContract, testUuid } from 'dmg-core/testing';
import type { GroupParticipantRepo } from '../group-participant/group-participant.repo';
import { GroupParticipantRepoFake } from '../group-participant/group-participant.repo.fake';
import { GroupParticipantJsonRepo } from './group-participant.json-repo';

// Репозиторий участников группы студентов (`<dbDir>/streams/group-participants.json`):
// массив снимков, запись на человека; id выводит прикладной слой
// (`GroupParticipantId`). Контракт репозитория — набор `RepoContract` (D-128).

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const THIRD_USER = '33333333-3333-4333-8333-333333333333';
const T0 = Date.UTC(2026, 5, 1, 10);
const MINUTE = 60_000;
const U1 = testUuid(1);
const U2 = testUuid(2);
const U3 = testUuid(3);
const U4 = testUuid(4);
const FOURTH_USER = '44444444-4444-4444-8444-444444444444';

const row = (
  uuid: string,
  userId: string,
  extra: Partial<GroupParticipantState> = {},
): GroupParticipantState => ({
  uuid,
  userId,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

new RepoContract<
  GroupParticipantAr,
  GroupParticipantState,
  GroupParticipantRepo
>({
  name: 'GroupParticipantJsonRepo',
  real: (path) => new GroupParticipantJsonRepo(path),
  fake: () => new GroupParticipantRepoFake(),
  sample: (uuid) =>
    expectOk(GroupParticipantAr.create({ uuid, userId: USER }, T0)),
  restore: GroupParticipantAr.restore,
  queries: [
    {
      name: 'findOutsiders',
      rows: [
        row(U1, USER, { outsider: { since: T0 + MINUTE } }),
        row(U2, OTHER_USER, {
          outsider: { since: T0 + MINUTE, excludedAt: T0 + 5 * MINUTE },
        }),
        row(U3, THIRD_USER, {
          request: { status: 'pending', requestedAt: T0 + MINUTE },
        }),
      ],
      ask: (repo) => repo.findOutsiders(),
      expect: [U1, U2],
      order: 'any',
    },
    {
      name: 'findPendingRequests',
      rows: [
        row(U1, USER, {
          request: { status: 'pending', requestedAt: T0 + MINUTE },
        }),
        row(U2, OTHER_USER, {
          request: {
            status: 'approved',
            by: 'organizer',
            requestedAt: T0,
            decidedAt: T0 + MINUTE,
          },
        }),
        row(U3, THIRD_USER, {
          request: {
            status: 'declined',
            requestedAt: T0,
            decidedAt: T0 + MINUTE,
          },
        }),
        row(U4, FOURTH_USER, { outsider: { since: T0 } }),
      ],
      ask: (repo) => repo.findPendingRequests(),
      expect: [U1],
      order: 'any',
    },
  ],
}).describe();
