import { beforeEach, describe, expect, it } from 'bun:test';
import { TaskModuleDef } from '@u7-scl/domain/task';
import { SystemCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  TEST_TRACE,
  testAppContext,
  testUuid,
} from 'dmg-core/testing';
import { TaskRepoFake } from '../task.repo.fake';
import { SyncTasksUc } from './sync-tasks.uc';

// Проводка: выборка открытых задач вида → `TaskSyncDcs` → новые, обновлённые
// и закрытые в UoW, выход — числа. Ветки сверки держит DCS.

const KIND = 'stream.groupJoinRequest';
const A = testUuid(1);
const T0 = Date.UTC(2026, 11, 8, 9);
const SINCE = Date.UTC(2025, 11, 5, 9);

const SYSTEM = new SystemCaller({
  kind: 'job',
  module: 'stream',
  name: 'syncOrganizerTasks',
});

let tasks: TaskRepoFake;

beforeEach(() => {
  tasks = new TaskRepoFake();
});

const makeUc = () =>
  new SyncTasksUc(
    { app: testAppContext().app, facades: new ModuleFacades(), tasks },
    TaskModuleDef,
  );

describe('SyncTasksUc', () => {
  it('лишняя закрыта, ждущее дело открыто: записаны обе, выход {opened: 1, closed: 1}', async () => {
    tasks.seed({
      uuid: testUuid(10),
      kind: KIND,
      key: 'gone',
      refs: { participantId: 'gone' },
      executorId: A,
      status: 'open',
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
    const refs = { participantId: 'p1', userId: 'u1' };

    const res = await makeUc().handle(
      {
        kind: KIND,
        executorIds: [A],
        items: [{ key: 'p1', refs, since: SINCE }],
      },
      SYSTEM,
      TEST_TRACE,
    );

    expect(expectOk(res)).toEqual({ opened: 1, closed: 1 });
    expect(
      tasks.saved.map((s) => [s.key, s.status, s.outcome, s.createdAt]).sort(),
    ).toEqual(
      [
        ['gone', 'closed', 'cancelled', T0],
        ['p1', 'open', undefined, SINCE],
      ].sort(),
    );
  });
});
