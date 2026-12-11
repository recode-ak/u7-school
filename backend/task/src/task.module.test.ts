import { describe, expect, it } from 'bun:test';
import { ListMyTasksUcDef, OpenTasksUcDef } from '@u7-scl/domain/task';
import { type Identified, SystemCaller, UserCaller } from 'dmg-core';
import { ModuleFacades } from 'dmg-core/app';
import {
  expectOk,
  TEST_TRACE,
  testAppContext,
  useTempDir,
} from 'dmg-core/testing';
import { TaskJsonRepo } from './infra/task.json-repo';
import { createTaskModule } from './task.module';

// Smoke модуля (D-127): модуль собран на настоящем json-репозитории во
// временном каталоге и пишет на диск — команда `openTasks` через `dispatch`,
// затем `listMyTasks` исполнителя новым модулем на том же файле. ER и Job у
// модуля нет. Сценарии UC — в их тестах.

const EXECUTOR: Identified = { uuid: crypto.randomUUID() };
const T0 = Date.UTC(2026, 11, 8, 9);

const dir = useTempDir('task-module-');

const makeModule = () =>
  createTaskModule({
    app: testAppContext({ at: T0 }).app,
    facades: new ModuleFacades(),
    tasks: new TaskJsonRepo(dir().file('tasks.json')),
  });

describe('createTaskModule', () => {
  it('dispatch: openTasks пишет задачу на диск, listMyTasks её отдаёт', async () => {
    const opened = await makeModule().dispatch(
      OpenTasksUcDef.command({
        kind: 'stream.groupJoinRequest',
        key: 'participant-1',
        refs: { participantId: 'participant-1' },
        executorIds: [EXECUTOR.uuid],
      }),
      new SystemCaller({
        kind: 'eventReaction',
        module: 'stream',
        name: 'openJoinRequestTasks',
      }),
      TEST_TRACE,
    );
    expectOk(opened);

    const mine = await makeModule().dispatch(
      ListMyTasksUcDef.command({}),
      new UserCaller(EXECUTOR),
      TEST_TRACE,
    );

    expect(expectOk(mine)).toMatchObject({
      total: 1,
      page: 0,
      task: {
        kind: 'stream.groupJoinRequest',
        key: 'participant-1',
        openedAt: T0,
      },
    });
  });
});
