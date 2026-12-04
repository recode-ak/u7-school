import { beforeEach, describe, expect, it } from 'bun:test';
import {
  CheckStudentGroupJobDef,
  type GroupSetupProblem,
  StreamModuleDef,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import { makeEnv, SCHOOL, T0 } from '../../stream/uc/stream-uc.fixture';
import { GroupSetupRepoFake } from '../group-setup.repo.fake';
import { GroupSetupSlot } from '../group-setup.slot';
import type { GroupSetupPort } from '../group-setup.types';
import { GroupSetupId } from '../group-setup-id';
import { CheckStudentGroupJob } from './check-student-group.job';

// Job «проверить группу студентов»: порт бота называет проблемы настройки,
// запись школы отмечает итог, с проблемами — событие для организаторов и
// предупреждение в лог при каждом прогоне. Порт не ответил или не привязан —
// прогон пуст. Ветки агрегата — `group-setup.ar.test.ts`.

const SETUP = GroupSetupId.of(SCHOOL);
const FOUND = 'stream.group-setup.problemsFound';

let env: ReturnType<typeof makeEnv>;
let setups: GroupSetupRepoFake;

const port = (problems: readonly GroupSetupProblem[]): GroupSetupPort => ({
  problems: async () => ok(problems),
});

async function runWith(groupSetup: GroupSetupPort) {
  const job = new CheckStudentGroupJob(
    { ...env.deps, groupSetups: setups, groupSetup },
    StreamModuleDef,
  );
  return expectOk(await job.handle(Trace.forJob(CheckStudentGroupJobDef)));
}

const events = () => env.ctx.published.map((e) => [e.name, e.payload]);
const warnings = () => env.ctx.logs.filter((record) => record.level === 'warn');

beforeEach(() => {
  env = makeEnv();
  setups = new GroupSetupRepoFake();
});

describe('CheckStudentGroupJob', () => {
  it('история скрыта: запись школы создана с итогом, событие и предупреждение в лог', async () => {
    await runWith(port(['hiddenHistory']));

    expect(setups.saved).toHaveLength(1);
    expect(setups.saved[0]).toMatchObject({
      uuid: SETUP,
      problems: ['hiddenHistory'],
      checkedAt: T0,
    });
    expect(events()).toEqual([
      [FOUND, { setupId: SETUP, problems: ['hiddenHistory'] }],
    ]);
    expect(warnings()).toEqual([
      expect.objectContaining({
        source: 'checkStudentGroup',
        meta: { problems: ['hiddenHistory'] },
      }),
    ]);
  });

  it('второй прогон с теми же проблемами — событие снова: напоминание каждый запуск', async () => {
    await runWith(port(['notForum']));
    await runWith(port(['notForum']));

    expect(events()).toHaveLength(2);
  });

  it('проблем нет — итог записан, события и предупреждения нет', async () => {
    await runWith(port([]));

    expect(setups.saved[0]).toMatchObject({ problems: [] });
    expect(events()).toEqual([]);
    expect(warnings()).toEqual([]);
  });

  it.each([
    ['порт не привязан (сборка без бота)', new GroupSetupSlot()],
    [
      'мессенджер недоступен',
      { problems: async () => err({ reason: 'unavailable' as const }) },
    ],
  ])(
    '%s — прогон пуст: записи, события и предупреждения нет',
    async (_, groupSetup) => {
      await runWith(groupSetup);

      expect(setups.saved).toEqual([]);
      expect(events()).toEqual([]);
      expect(warnings()).toEqual([]);
    },
  );
});
