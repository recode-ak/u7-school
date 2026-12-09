import type { WishState } from '@u7-scl/domain/wish';
import { WishAr } from '@u7-scl/domain/wish';
import { expectOk, RepoContract, testUuid } from 'dmg-core/testing';
import type { WishRepo } from '../wish/wish.repo';
import { WishRepoFake } from '../wish/wish.repo.fake';
import { WishJsonRepo } from './wish.json-repo';

const USER = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const STRANGER = '1c7a3d2f-9b5e-4a4c-8d3f-2e6b8c0f4a21';
const COURSE = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';
const OTHER_COURSE = '3b2a1f0e-8d7c-4b6a-9f5e-4d3c2b1a0f9e';
const T0 = Date.UTC(2026, 4, 1, 12);
const U1 = testUuid(1);
const U2 = testUuid(2);
const U3 = testUuid(3);
const U4 = testUuid(4);
const U5 = testUuid(5);

const courseTarget = (courseId: string): WishState['target'] => ({
  kind: 'course',
  courseId,
});
const moduleTarget = (moduleId: string): WishState['target'] => ({
  kind: 'module',
  moduleId,
});

const row = (
  uuid: string,
  target: WishState['target'],
  userId = USER,
  status: WishState['status'] = 'expressed',
): WishState => ({
  uuid,
  userId,
  target,
  status,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
});

new RepoContract<WishAr, WishState, WishRepo>({
  name: 'WishJsonRepo',
  real: (path) => new WishJsonRepo(path),
  fake: () => new WishRepoFake(),
  sample: (uuid) =>
    expectOk(
      WishAr.create(
        {
          uuid,
          userId: USER,
          target: courseTarget(COURSE),
          status: 'expressed',
        },
        T0,
      ),
    ),
  restore: WishAr.restore,
  queries: [
    {
      name: 'findAllByUserAndTarget',
      rows: [
        row(U1, courseTarget(COURSE), USER, 'cancelled'),
        row(U2, courseTarget(COURSE)),
        row(U3, courseTarget(COURSE), STRANGER),
        row(U4, courseTarget(OTHER_COURSE)),
      ],
      ask: (repo) => repo.findAllByUserAndTarget(USER, courseTarget(COURSE)),
      expect: [U1, U2],
      order: 'any',
    },
    {
      name: 'findAllByUserAndTarget: module',
      rows: [
        row(U1, moduleTarget(COURSE)),
        row(U2, courseTarget(COURSE)),
        row(U3, moduleTarget(OTHER_COURSE)),
      ],
      ask: (repo) => repo.findAllByUserAndTarget(USER, moduleTarget(COURSE)),
      expect: [U1],
      order: 'any',
    },
    {
      name: 'findByUser',
      rows: [
        row(U1, courseTarget(COURSE)),
        row(U2, moduleTarget(COURSE), USER, 'cancelled'),
        row(U3, courseTarget(COURSE), STRANGER),
      ],
      ask: (repo) => repo.findByUser(USER),
      expect: [U1, U2],
      order: 'any',
    },
    {
      name: 'findAllByKind',
      rows: [
        row(U1, moduleTarget(COURSE)),
        row(U2, courseTarget(COURSE)),
        row(U3, moduleTarget(OTHER_COURSE), STRANGER, 'cancelled'),
        row(U4, courseTarget(OTHER_COURSE)),
        row(U5, moduleTarget(OTHER_COURSE)),
      ],
      ask: (repo) => repo.findAllByKind('module'),
      expect: [U1, U3, U5],
      order: 'any',
    },
  ],
}).describe();
