import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { StudentArDef } from './student.ar';
import { STEP_1, STREAM, STUDENT, USER } from './student.fixture';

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
      ['enrolled', 'active', 'abandoned', 'advanced', 'not_advanced'] as const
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
    {
      title: 'решение организатора вне списка — отказ',
      patch: { alumniReview: { decision: 'x', at: T } },
    },
    {
      title: 'решение организатора без момента — отказ',
      patch: { alumniReview: { decision: 'kept' } },
    },
    {
      title: 'момент завершения не число — отказ',
      patch: { completedAt: 'вчера' },
    },
  ])('$title', ({ patch, valid = false }) => {
    expect(parse({ ...record, ...patch }).success).toBe(valid);
  });
});

describe('StudentState — решение организатора и момент завершения (Ф7.1)', () => {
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

  it('старая запись без новых полей читается, полей в результате нет (D-36)', () => {
    const result = parse({ ...record, status: 'advanced' });

    expect(result.success).toBe(true);
    expect(result.output).not.toHaveProperty('completedAt');
    expect(result.output).not.toHaveProperty('alumniReview');
  });
});
