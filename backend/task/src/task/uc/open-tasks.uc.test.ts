import { beforeEach, describe, expect, it } from 'bun:test';
import { TaskModuleDef } from '@u7-scl/domain/task';
import { SystemCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  TEST_NOW,
  TEST_TRACE,
  testAppContext,
  testUuid,
} from 'dmg-core/testing';
import { TaskRepoFake } from '../task.repo.fake';
import { OpenTasksUc } from './open-tasks.uc';

// Проводка: выборка открытых задач дела → `TaskOpeningDcs` → запись в UoW.
// Ветки открытия (новая, обновлённая, повтор исполнителя) держит DCS.

const KIND = 'stream.groupJoinRequest';
const KEY = 'participant-1';
const A = testUuid(1);
const B = testUuid(2);
const T0 = Date.UTC(2026, 11, 8, 9);

/** Вызов из реакции потоков — система, как у настоящего вызова через фасад. */
const SYSTEM = new SystemCaller({
  kind: 'eventReaction',
  module: 'stream',
  name: 'openJoinRequestTasks',
});

let tasks: TaskRepoFake;

beforeEach(() => {
  tasks = new TaskRepoFake();
});

const makeUc = () =>
  new OpenTasksUc(
    { app: testAppContext().app, facades: new ModuleFacades(), tasks },
    TaskModuleDef,
  );

describe('OpenTasksUc', () => {
  it('новая задача и обновлённая записаны, выход {}', async () => {
    tasks.seed({
      uuid: testUuid(10),
      kind: KIND,
      key: KEY,
      refs: { participantId: KEY, userId: 'old' },
      executorId: A,
      status: 'open',
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
    const refs = { participantId: KEY, userId: 'new' };

    const res = await makeUc().handle(
      { kind: KIND, key: KEY, refs, executorIds: [A, B] },
      SYSTEM,
      TEST_TRACE,
    );

    expect(expectOk(res)).toEqual({});
    expect(
      tasks.saved.map((s) => [s.executorId, s.refs, s.createdAt]).sort(),
    ).toEqual(
      [
        [A, refs, T0],
        [B, refs, TEST_NOW],
      ].sort(),
    );
  });
});
