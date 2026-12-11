import { describe, expect, it } from 'bun:test';
import { TaskModuleDef, type TaskState } from '@u7-scl/domain/task';
import { type Identified, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  TEST_TRACE,
  testAppContext,
  testUuid,
} from 'dmg-core/testing';
import { TaskRepoFake } from '../task.repo.fake';
import { ListMyTasksUc } from './list-my-tasks.uc';

// Проводка: исполнитель — субъект вызывающего, выборка его открытых задач →
// `MyTasksDqs`. Порядок, край и пустой список держит DQS.

const ME = testUuid(50);
const OTHER = testUuid(51);
const T0 = Date.UTC(2026, 11, 8, 9);

const row = (uuid: string, executorId: string): TaskState => ({
  uuid,
  kind: 'stream.groupJoinRequest',
  key: uuid,
  refs: { participantId: uuid },
  executorId,
  status: 'open',
  createdAt: T0,
  updatedAt: T0,
  version: 0,
});

describe('ListMyTasksUc', () => {
  it('задачи субъекта — страница с задачей; чужие не видны (Р-5)', async () => {
    const tasks = new TaskRepoFake().seed(
      row(testUuid(1), ME),
      row(testUuid(2), OTHER),
    );
    const uc = new ListMyTasksUc(
      { app: testAppContext().app, facades: new ModuleFacades(), tasks },
      TaskModuleDef,
    );

    const res = await uc.handle(
      { page: 0 },
      new UserCaller<Identified>({ uuid: ME }),
      TEST_TRACE,
    );

    expect(expectOk(res)).toEqual({
      total: 1,
      page: 0,
      task: {
        taskId: testUuid(1),
        kind: 'stream.groupJoinRequest',
        key: testUuid(1),
        refs: { participantId: testUuid(1) },
        openedAt: T0,
      },
    });
  });
});
