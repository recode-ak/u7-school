import { beforeEach, describe, expect, it } from 'bun:test';
import { SessionSweepJobDef } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import {
  closedSession,
  inSession,
  MINUTE,
  makeEnv,
  openSession,
  STREAM,
  STUDENT,
  studentState,
  T0,
  USER,
  withStep,
} from '../uc/student-uc.fixture';
import { SessionSweepJob } from './session-sweep.job';

// Минутный обход занятий: Job отбирает записи с открытым занятием
// (`findWithOpenSession`, D-87), спрашивает `needsSessionTick`, ведёт
// `tickSession` и фиксирует запись; события уходят из UoW. Пороги и закрытие —
// `student.ar.test.ts`; здесь — отбор, UoW и идемпотентность.

const OTHER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const THIRD = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
let env: ReturnType<typeof makeEnv>;

/** Прогон Job через `minutes` после `T0`; события шины — в `env.ctx.published`. */
async function sweepAt(minutes: number) {
  env.ctx.setNow(T0 + minutes * MINUTE);
  const job = new SessionSweepJob(env.deps, StreamModuleDef);
  return expectOk(await job.handle(Trace.forJob(SessionSweepJobDef)));
}
const events = () => env.ctx.published.map((e) => [e.name, e.payload]);
const stored = (id = STUDENT) => env.students.restoredOrThrow(id).snapshot();

beforeEach(() => {
  env = makeEnv();
});

describe('SessionSweepJob', () => {
  it('тик только у записей, которым пора: остальные не пишутся, findStudying не вызывается', async () => {
    let studyingCalls = 0;
    env.seedStudents(
      inSession(), // идёт с T0 — на 40-й минуте пора напомнить
      { ...studentState('enrolled'), uuid: OTHER }, // занятий нет
      {
        ...withStep({
          studySessions: [closedSession(T0, T0 + 5 * MINUTE, 'self')],
        }),
        uuid: THIRD,
      }, // закрыто
    );
    env.seedStudents(
      {
        ...withStep({ studySessions: [openSession(T0 + 35 * MINUTE)] }),
        uuid: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      }, // начато недавно — тик не нужен
    );
    env.students.findStudying = async () => {
      studyingCalls += 1;
      return [];
    };

    await sweepAt(40);

    expect(studyingCalls).toBe(0);
    expect(env.students.saved.map((s) => s.uuid)).toEqual([STUDENT]);
    expect(events()).toEqual([
      [
        'stream.student.sessionReminder',
        { studentId: STUDENT, userId: USER, streamId: STREAM, minutesLeft: 20 },
      ],
    ]);
  });

  it('повтор прогона в ту же минуту и прогон после закрытия занятия событий не дают, записи не касаются', async () => {
    env.seedStudents(inSession());
    let mark = 0;
    const savedSince = () => env.students.saved.slice(mark).map((s) => s.uuid);
    const next = () => {
      env.ctx.published.length = 0;
      mark = env.students.saved.length;
    };
    const names = () => events().map(([name]) => name);

    await sweepAt(40);
    expect(names()).toEqual(['stream.student.sessionReminder']);

    next();
    await sweepAt(40);
    expect(events()).toEqual([]);
    expect(savedSince()).toEqual([]);

    next();
    await sweepAt(60);
    expect(names()).toEqual(['stream.student.sessionTimedOut']);

    next();
    await sweepAt(61);
    expect(events()).toEqual([]);
    expect(savedSince()).toEqual([]);
    expect(stored().studySessions).toMatchObject([
      { startedAt: T0, endedAt: T0, closedBy: 'timeout' },
    ]);
  });
});
