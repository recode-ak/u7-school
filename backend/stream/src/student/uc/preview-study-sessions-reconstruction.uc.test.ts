import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { PreviewStudySessionsReconstructionUc } from './preview-study-sessions-reconstruction.uc';
import { admin, makeEnv, mentor, REQ } from './student-uc.fixture';
import {
  GRADUATE,
  LEFT,
  MARK,
  NO_STEPS,
  REPORT,
  WITH_SESSIONS,
  walked,
} from './study-sessions-migration.fixture';

// Предпросмотр миграции занятий: тот же расчёт, что у `reconstructStudySessions`
// (его проверяет тест применения), но без записи.

let env: ReturnType<typeof makeEnv>;
const uc = () =>
  new PreviewStudySessionsReconstructionUc(env.deps, StreamModuleDef);
const run = (caller = admin) => uc().handle({}, caller, REQ);

beforeEach(() => {
  env = makeEnv();
  env.seedStudents(GRADUATE, LEFT, WITH_SESSIONS, NO_STEPS);
});

describe('PreviewStudySessionsReconstructionUc', () => {
  it('отчёт тот же, что у применения, ничего не записано', async () => {
    expect(expectOk(await run())).toEqual(REPORT);
    expect(env.students.saved).toEqual([]);
  });

  it('примеры — не больше пяти, восстановленных записей — все', async () => {
    const many = Array.from({ length: 7 }, (_, i) =>
      walked(10 + i, 'active', [MARK]),
    );
    env = makeEnv();
    env.seedStudents(...many);

    const report = expectOk(await run());

    expect(report.reconstructed).toBe(7);
    expect(report.sessions).toBe(7);
    expect(report.examples).toHaveLength(5);
  });

  it('право: не администратор — ACCESS_DENIED, записи не читаются', async () => {
    let reads = 0;
    env.students.findAll = async () => {
      reads += 1;
      return [];
    };

    expectErr(await run(mentor), 'ACCESS_DENIED');

    expect(reads).toBe(0);
  });
});
