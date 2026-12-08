import { beforeEach, describe, expect, it } from 'bun:test';
import type { StudentState } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk, testUuid } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetStreamProgressUc } from './get-stream-progress.uc';
import {
  anonymous,
  makeEnv,
  mentor,
  REQ,
  STEP_1,
  STEP_2,
  STREAM,
  serveByStream,
  state,
  student,
  system,
  T0,
} from './stream-uc.fixture';

// Список студентов потока одним чтением (spec Р-6, Р-13, `docs/stream.md`
// §8): UC читает поток и студентов потока по разу, остальное —
// `StreamProgressDqs` (порядок и сводка — в его тесте). Здесь: права,
// `NOT_FOUND`, сквозная строка, момент `this.now()` и число чтений.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

let env: ReturnType<typeof makeEnv>;

const member = (
  n: number,
  status: StudentState['status'],
  steps: StudentState['steps'] = [],
): StudentState => ({
  uuid: testUuid(n),
  streamId: STREAM,
  userId: testUuid(n, '11111111'),
  enrolledAt: T0 - 30 * DAY,
  status,
  currentStepId: STEP_1,
  steps,
  createdAt: T0 - 30 * DAY,
  updatedAt: T0 - 30 * DAY,
  version: 0,
});

/** Пройденный шаг: последняя активность — `hoursAgo` часов до `T0`. */
const passed = (stepId: string, hoursAgo: number) => ({
  stepId,
  status: 'completed' as const,
  issuedAt: T0 - (hoursAgo + 1) * HOUR,
  completedAt: T0 - hoursAgo * HOUR,
});

/** Кладёт студентов в базу фейка и подключает к ней `findByStream`. */
const seed = (...states: StudentState[]) => {
  env.students.seed(...states);
  serveByStream(env.students, ...states.map((s) => s.uuid));
};

const ask = (caller: Caller<StreamUser> = anonymous, streamId = STREAM) =>
  new GetStreamProgressUc(env.deps, StreamModuleDef).handle(
    { streamId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.streams.seed(state('active'));
});

describe('GetStreamProgressUc — права', () => {
  it.each([
    ['гость', anonymous],
    ['студент', student],
    ['ментор', mentor],
  ])('%s видит список: он публичен', async (_, caller) => {
    seed(member(1, 'active'));

    expectOk(await ask(caller));
  });

  it('вызывающий system не допущен — UNAUTHORIZED', async () => {
    const error = expectErr(await ask(system as never), 'UNAUTHORIZED');

    expect(error.payload).toEqual({ callerKind: 'system' });
  });
});

describe('GetStreamProgressUc — поток', () => {
  it('потока нет — STREAM_NOT_FOUND { streamId }', async () => {
    const other = '99999999-9999-4999-8999-999999999999';

    const error = expectErr(await ask(anonymous, other), 'STREAM_NOT_FOUND');

    expect(error.kind).toBe('not_found');
    expect(error.payload).toEqual({ streamId: other });
  });

  it('в потоке нет студентов — пустой список и нулевая сводка', async () => {
    seed();

    expect(expectOk(await ask())).toEqual({
      summary: {
        total: 0,
        studying: 0,
        left: 0,
        passed: 0,
        notMastered: 0,
        unfinished: 0,
        awaitingOutcome: 0,
      },
      students: [],
    });
  });
});

describe('GetStreamProgressUc — ответ', () => {
  beforeEach(() => {
    seed(
      member(1, 'active', [passed(STEP_1, 1)]),
      member(2, 'active', [passed(STEP_1, 10 * 24), passed(STEP_2, 10 * 24)]),
      member(3, 'abandoned'),
      member(4, 'advanced', [passed(STEP_1, 5), passed(STEP_2, 5)]),
      member(5, 'active', [passed(STEP_1, 8 * 24)]),
    );
  });

  it('строка: пользователь, прогресс по снимку потока и отставание на момент this.now()', async () => {
    const { students } = expectOk(await ask());

    expect(students.find((row) => row.studentId === testUuid(1))).toEqual({
      studentId: testUuid(1),
      userId: testUuid(1, '11111111'),
      standing: 'on_track',
      progress: { completed: 1, total: 2, percent: 50 },
      lag: {
        lagLevel: 'on_track',
        hoursSinceLastActivity: 1,
        hasActivity: true,
      },
    });
  });

  it('отставание считается на момент запроса: часы сдвинулись — строка изменилась', async () => {
    env.ctx.setNow(T0 + 3 * HOUR);

    const { students } = expectOk(await ask());

    expect(
      students.find((row) => row.studentId === testUuid(1))?.lag
        .hoursSinceLastActivity,
    ).toBe(4);
  });
});

describe('GetStreamProgressUc — заявки в идущий поток', () => {
  it('заявка и отклонённая в списке студентов и сводке не видны: total — только участники', async () => {
    seed(
      member(1, 'active', [passed(STEP_1, 1)]),
      member(2, 'requested'),
      member(3, 'declined'),
      member(4, 'abandoned'),
    );

    const { summary, students } = expectOk(await ask());

    expect(students.map((row) => row.studentId)).toEqual([
      testUuid(1),
      testUuid(4),
    ]);
    expect(summary).toMatchObject({ total: 2, studying: 1, left: 1 });
  });

  it('в потоке только заявки — пустой список и нулевая сводка', async () => {
    seed(member(1, 'requested'), member(2, 'declined'));

    const res = expectOk(await ask());

    expect(res.students).toEqual([]);
    expect(res.summary.total).toBe(0);
  });
});

describe('GetStreamProgressUc — одно чтение на весь список', () => {
  it.each([2, 5, 8])(
    'на %d студентах: findByStream = 1, findById = 0, findByUser = 0, streams.findById = 1',
    async (count) => {
      const states = Array.from({ length: count }, (_, i) =>
        member(i + 1, 'active', [passed(STEP_1, 1 + i)]),
      );
      seed(...states);
      const calls = { byStream: 0, byId: 0, byUser: 0, streamById: 0 };
      const { findByStream, findById, findByUser } = env.students;
      const streamById = env.streams.findById;
      env.students.findByStream = (id) => {
        calls.byStream++;
        return findByStream(id);
      };
      env.students.findById = (id) => {
        calls.byId++;
        return findById(id);
      };
      env.students.findByUser = (id) => {
        calls.byUser++;
        return findByUser(id);
      };
      env.streams.findById = (id) => {
        calls.streamById++;
        return streamById(id);
      };

      const { students } = expectOk(await ask());

      expect(students).toHaveLength(count);
      expect(calls).toEqual({ byStream: 1, byId: 0, byUser: 0, streamById: 1 });
    },
  );
});
