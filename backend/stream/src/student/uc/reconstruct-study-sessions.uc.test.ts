import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { ReconstructStudySessionsUc } from './reconstruct-study-sessions.uc';
import { admin, makeEnv, mentor, REQ } from './student-uc.fixture';
import {
  GRADUATE,
  LEFT,
  NO_STEPS,
  REPORT,
  recordOf,
  WITH_SESSIONS,
} from './study-sessions-migration.fixture';

// Разовая миграция занятий (Р-7). Сами правила восстановления проверяет
// `StudentAr.reconstructSessions`; здесь — ответственность UC: все записи,
// запись только изменённых, право.

let env: ReturnType<typeof makeEnv>;
const uc = () => new ReconstructStudySessionsUc(env.deps, StreamModuleDef);
const run = (caller = admin) => uc().handle({}, caller, REQ);
const savedIds = () => env.students.saved.map((s) => s.uuid).sort();
const sessionsOf = (n: number) =>
  env.students.restoredOrThrow(recordOf(n)).snapshot().studySessions;

beforeEach(() => {
  env = makeEnv();
  env.seedStudents(GRADUATE, LEFT, WITH_SESSIONS, NO_STEPS);
});

describe('ReconstructStudySessionsUc', () => {
  it('отчёт: записей, восстановлено, пропущено, занятий и примеры восстановленных', async () => {
    expect(expectOk(await run())).toEqual(REPORT);
  });

  it('пишутся только восстановленные записи — любого статуса, занятия появились', async () => {
    expectOk(await run());

    expect(savedIds()).toEqual([recordOf(1), recordOf(2)]);
    expect(sessionsOf(1)?.length).toBeGreaterThan(0);
    expect(sessionsOf(2)?.length).toBeGreaterThan(0);
    expect(env.students.restoredOrThrow(recordOf(2)).snapshot().status).toBe(
      'abandoned',
    );
  });

  it('повтор после применения: всё пропущено, новых записей нет', async () => {
    expectOk(await run());
    const written = env.students.saved.length;

    expect(expectOk(await run())).toEqual({
      records: 4,
      reconstructed: 0,
      skipped: 4,
      sessions: 0,
      examples: [],
    });
    expect(env.students.saved.length).toBe(written);
  });

  it('право: не администратор — ACCESS_DENIED, записи не читаются и не пишутся', async () => {
    let reads = 0;
    env.students.findAll = async () => {
      reads += 1;
      return [];
    };

    expectErr(await run(mentor), 'ACCESS_DENIED');

    expect(reads).toBe(0);
    expect(env.students.saved).toEqual([]);
  });
});
