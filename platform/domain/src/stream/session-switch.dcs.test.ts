import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { SessionSwitchDcs } from './session-switch.dcs';
import { StudentAr } from './student/student.ar';
import {
  closedSession,
  MINUTE,
  openSession,
  STREAM,
  stored,
  T0,
} from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Автосмена занятия (ФР-8): у человека открыто не больше одного занятия.
// Сначала операция над целевой записью; отказ — другие не тронуты. Затем
// закрываются открытые занятия остальных записей (`endSessionOnSwitch`).
// Регистрирует изменённых вызывающий (как `StreamLaunchDcs`).

const STUDENT_A = 'a1111111-1111-4111-8111-111111111111';
const STUDENT_B = 'b1111111-1111-4111-8111-111111111111';
const STREAM_A = STREAM;
const STREAM_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const min = (n: number) => T0 + n * MINUTE;
const recordA = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) =>
  StudentAr.restore(
    stored(status, { uuid: STUDENT_A, streamId: STREAM_A, ...extra }),
  );
const recordB = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) =>
  StudentAr.restore(
    stored(status, { uuid: STUDENT_B, streamId: STREAM_B, ...extra }),
  );
const openCount = (...records: StudentAr[]) =>
  records.filter((r) => r.hasOpenSession()).length;
const ids = (list: readonly StudentAr[]) => list.map((r) => r.uuid);

describe('SessionSwitchDcs.startSession', () => {
  it('у A живое занятие, начало в B: A закрыта self, B открыта, closedElsewhere с потоком A', () => {
    const sessions = [openSession(min(2), { lastActionAt: min(20) })];
    const at = min(37);
    const expected = expectOk(
      recordA('active', { studySessions: [...sessions] }).endSession(at),
    );
    const a = recordA('active', { studySessions: [...sessions] });
    const b = recordB('active');

    const { answer, changed } = expectOk(
      new SessionSwitchDcs(b, [a]).startSession(at),
    );

    expect(answer).toEqual({
      startedAt: at,
      reused: false,
      closedElsewhere: { streamId: STREAM_A, ...expected },
    });
    expect(ids(changed)).toEqual([STUDENT_A]);
    expect(a.snapshot().studySessions).toMatchObject([
      { endedAt: at, closedBy: 'self' },
    ]);
    expect(a.pullEvents().map((e) => e.name)).toEqual([
      'stream.student.sessionClosed',
    ]);
    expect(b.hasOpenSession()).toBe(true);
    expect(openCount(a, b)).toBe(1);
  });

  it('у A открытое с истёкшим таймером: A закрыта по таймеру, closedElsewhere нет, A среди changed', () => {
    const a = recordA('active', {
      studySessions: [openSession(T0, { lastActionAt: min(10) })],
    });
    const b = recordB('active');

    const { answer, changed } = expectOk(
      new SessionSwitchDcs(b, [a]).startSession(min(70)),
    );

    expect(answer).toEqual({ startedAt: min(70), reused: false });
    expect('closedElsewhere' in answer).toBe(false);
    expect(ids(changed)).toEqual([STUDENT_A]);
    expect(a.snapshot().studySessions).toMatchObject([
      { endedAt: min(10), closedBy: 'timeout' },
    ]);
    expect(a.pullEvents()).toEqual([]);
    expect(openCount(a, b)).toBe(1);
  });

  it('у других записей открытых занятий нет: changed пуст, closedElsewhere нет', () => {
    const a = recordA('active', {
      studySessions: [closedSession(T0, min(5), 'self')],
    });
    const b = recordB('active');

    const { answer, changed } = expectOk(
      new SessionSwitchDcs(b, [a]).startSession(min(30)),
    );

    expect(answer).toEqual({ startedAt: min(30), reused: false });
    expect('closedElsewhere' in answer).toBe(false);
    expect(changed).toEqual([]);
    expect(a.pullEvents()).toEqual([]);
  });

  it.each([
    ['enrolled', 'STUDENT_STREAM_NOT_STARTED'],
    ['abandoned', 'STUDENT_STUDY_CLOSED'],
  ] as const)(
    'B (%s) отказывает %s: занятие A по-прежнему открыто, событий нет',
    (status, code) => {
      const a = recordA('active', {
        studySessions: [openSession(min(2), { lastActionAt: min(20) })],
      });
      const before = a.snapshot();

      expectErr(
        new SessionSwitchDcs(recordB(status), [a]).startSession(min(30)),
        code,
      );

      expect(a.hasOpenSession()).toBe(true);
      expect(a.snapshot()).toEqual(before);
      expect(a.pullEvents()).toEqual([]);
    },
  );

  it('у B уже живое занятие (reused): открытое по-прежнему одно, changed пуст', () => {
    const a = recordA('active', {
      studySessions: [closedSession(T0, min(5), 'self')],
    });
    const b = recordB('active', {
      studySessions: [openSession(min(10), { lastActionAt: min(10) })],
    });

    const { answer, changed } = expectOk(
      new SessionSwitchDcs(b, [a]).startSession(min(30)),
    );

    expect(answer).toEqual({ startedAt: min(10), reused: true });
    expect(changed).toEqual([]);
    expect(openCount(a, b)).toBe(1);
  });
});

describe('SessionSwitchDcs.returnSession', () => {
  const LAST = min(10);
  const RETURN_UNTIL = LAST + 60 * MINUTE + 180 * MINUTE;
  const autoClosed = () =>
    closedSession(T0, LAST, 'timeout', { lastActionAt: LAST });

  it('возврат в A при открытом занятии в B: B закрыта, A открыта, closedElsewhere с потоком B', () => {
    const at = min(100);
    const bSessions = [openSession(min(80), { lastActionAt: min(90) })];
    const expected = expectOk(
      recordB('active', { studySessions: [...bSessions] }).endSession(at),
    );
    const a = recordA('active', { studySessions: [autoClosed()] });
    const b = recordB('active', { studySessions: [...bSessions] });

    const { answer, changed } = expectOk(
      new SessionSwitchDcs(a, [b]).returnSession(at),
    );

    expect(answer).toEqual({
      idleMinutes: 60,
      closedElsewhere: { streamId: STREAM_B, ...expected },
    });
    expect(ids(changed)).toEqual([STUDENT_B]);
    expect(a.hasOpenSession()).toBe(true);
    expect(b.hasOpenSession()).toBe(false);
    expect(openCount(a, b)).toBe(1);
  });

  it('A отказывает (RETURN_EXPIRED): занятие B не тронуто', () => {
    const at = RETURN_UNTIL + 1;
    const a = recordA('active', { studySessions: [autoClosed()] });
    const b = recordB('active', {
      studySessions: [openSession(at - 10 * MINUTE)],
    });
    const before = b.snapshot();

    expectErr(
      new SessionSwitchDcs(a, [b]).returnSession(at),
      'STUDENT_RETURN_EXPIRED',
    );

    expect(b.snapshot()).toEqual(before);
    expect(b.pullEvents()).toEqual([]);
  });
});
