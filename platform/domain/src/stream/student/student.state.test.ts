import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { StudentArDef } from './student.ar';
import { STEP_1, STREAM, STUDENT, USER } from './student.fixture';
import * as statuses from './student.state';

const T = Date.UTC(2026, 5, 1, 10);

const record = {
  uuid: STUDENT,
  streamId: STREAM,
  userId: USER,
  enrolledAt: T,
  status: 'active',
  currentStepId: STEP_1,
  steps: [
    {
      stepId: STEP_1,
      status: 'completed',
      issuedAt: T,
      completedAt: T + 30 * 60_000,
    },
  ],
  createdAt: T,
};

const parse = (value: unknown) => v.safeParse(StudentArDef.state, value);

type Row = { title: string; patch: Record<string, unknown>; valid?: boolean };

describe('StudentState — разбор записи', () => {
  it.each<Row>([
    ...(
      [
        'enrolled',
        'active',
        'abandoned',
        'advanced',
        'not_advanced',
        'unfinished',
        'requested',
        'declined',
      ] as const
    ).map((status) => ({
      title: `статус ${status} допустим`,
      patch: { status },
      valid: true,
    })),
    { title: 'неизвестный статус — отказ', patch: { status: 'graduated' } },
    {
      title: 'abandonDetails.who вне списка — отказ',
      patch: { abandonDetails: { who: 'x', cause: 'voluntary' } },
    },
    {
      title: 'abandonDetails.cause вне списка — отказ',
      patch: { abandonDetails: { who: 'self', cause: 'x' } },
    },
    {
      title: 'nextPreference вне списка — отказ',
      patch: { completionDetails: { nextPreference: 'x' } },
    },
    {
      title: 'статус шага вне списка — отказ',
      patch: { steps: [{ stepId: STEP_1, status: 'x', issuedAt: 1 }] },
    },
    {
      title: 'kind уведомления вне списка — отказ',
      patch: { notices: [{ kind: 'x', sentAt: 1 }] },
    },
  ])('$title', ({ patch, valid = false }) => {
    expect(parse({ ...record, ...patch }).success).toBe(valid);
  });
});

describe('StudentState — решение организатора и момент завершения', () => {
  it.each(['kept', 'removed'] as const)(
    'решение %s и completedAt читаются и сохраняются при разборе',
    (decision) => {
      const result = parse({
        ...record,
        status: 'advanced',
        completedAt: T + 1,
        alumniReview: { decision, at: T + 2 },
      });

      expect(result.success).toBe(true);
      expect(result.output).toMatchObject({
        completedAt: T + 1,
        alumniReview: { decision, at: T + 2 },
      });
    },
  );
});

describe('StudentState — перечни статусов', () => {
  const MEMBERS = [
    'enrolled',
    'active',
    'abandoned',
    'advanced',
    'not_advanced',
    'unfinished',
  ];

  it('MEMBER_STATUSES — шесть статусов участника потока', () => {
    expect<string[]>([...statuses.MEMBER_STATUSES].sort()).toEqual(
      [...MEMBERS].sort(),
    );
  });

  it('STUDENT_STATUSES — статусы участника плюс заявка и отклонённая', () => {
    expect<string[]>([...statuses.STUDENT_STATUSES].sort()).toEqual(
      [...MEMBERS, 'requested', 'declined'].sort(),
    );
  });
});

describe('StudentState — «активен с» (D-36)', () => {
  it('запись без activeSince читается: поля в результате нет', () => {
    const result = parse(record);

    expect(result.success).toBe(true);
    expect(result.output).not.toHaveProperty('activeSince');
  });

  it('activeSince читается и сохраняется при разборе', () => {
    const result = parse({ ...record, activeSince: T + 5 });

    expect(result.success).toBe(true);
    expect(result.output).toMatchObject({ activeSince: T + 5 });
  });

  it('activeSince не момент — отказ', () => {
    expect(parse({ ...record, activeSince: 'вчера' }).success).toBe(false);
  });
});

describe('StudentState — занятия (D-36)', () => {
  const open = { startedAt: T, lastActionAt: T, idleMinutes: 60 };
  const withSessions = (...studySessions: unknown[]) =>
    parse({ ...record, studySessions });

  it('запись без studySessions читается: поля в результате нет', () => {
    const result = parse(record);

    expect(result.success).toBe(true);
    expect(result.output).not.toHaveProperty('studySessions');
  });

  it('открытое и закрытое занятия читаются и сохраняются при разборе', () => {
    const closed = {
      startedAt: T,
      lastActionAt: T + 60_000,
      endedAt: T + 60_000,
      closedBy: 'timeout',
      returned: true,
      idleMinutes: 60,
      remindersSent: 2,
    };
    const result = withSessions(closed, { ...open, startedAt: T + 1 });

    expect(result.success).toBe(true);
    expect(result.output).toMatchObject({
      studySessions: [closed, { startedAt: T + 1, idleMinutes: 60 }],
    });
  });

  it.each<Row>([
    { title: 'endedAt без closedBy', patch: { endedAt: T } },
    { title: 'closedBy без endedAt', patch: { closedBy: 'self' } },
  ])('занятие: $title — отказ', ({ patch }) => {
    expect(withSessions({ ...open, ...patch }).success).toBe(false);
  });
});
