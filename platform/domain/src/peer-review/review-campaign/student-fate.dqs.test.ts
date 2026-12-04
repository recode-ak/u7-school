import { describe, expect, it } from 'bun:test';
import { StudentFateDqs } from './student-fate.dqs';

// Проекция исхода и состава адресатов (бывш. #subjectOutcome / #participantIds ER).
const SUBJECT = '77777777-7777-4777-8777-777777777777';
const MENTOR = '66666666-6666-4666-8666-666666666666';
const LIVE = '22222222-2222-4222-8222-222222222222';
const DONE = '33333333-3333-4333-8333-333333333333';
const DROP = '44444444-4444-4444-8444-444444444444';
const NEVER = '88888888-8888-4888-8888-888888888888';
const UNFINISHED = '55555555-5555-4555-8555-555555555555';

const student = (
  userId: string,
  status:
    | 'enrolled'
    | 'active'
    | 'abandoned'
    | 'advanced'
    | 'not_advanced'
    | 'unfinished',
  neverStarted = false,
) => ({
  studentId: crypto.randomUUID(),
  userId,
  status,
  neverStarted,
  inProgress: status === 'enrolled' || status === 'active',
});

const members = (subject = student(SUBJECT, 'advanced')) => ({
  mentorId: MENTOR,
  students: [
    subject,
    student(LIVE, 'active'),
    student(DONE, 'not_advanced'),
    student(UNFINISHED, 'unfinished'),
    student(DROP, 'abandoned'),
    student(NEVER, 'abandoned', true),
  ],
});

describe('StudentFateDqs.forCompleted', () => {
  it.each([
    ['advanced', 'completed_passed'],
    ['not_advanced', 'completed_not_passed'],
    ['unfinished', 'completed_not_passed'],
  ] as const)('исход %s → %s', (outcome, expected) => {
    expect(
      new StudentFateDqs(members()).forCompleted({
        userId: SUBJECT,
        outcome,
      }).outcome,
    ).toBe(expected);
  });

  it('участники: завершившиеся (в том числе не прошедшие) и ещё учащиеся, без субъекта и без abandoned (порядок состава)', () => {
    expect(
      new StudentFateDqs(members()).forCompleted({
        userId: SUBJECT,
        outcome: 'advanced',
      }).participantIds,
    ).toEqual([LIVE, DONE, UNFINISHED]);
  });
});

describe('StudentFateDqs.forAbandoned', () => {
  it('participants всегда пуст (адресат только ментор)', () => {
    expect(
      new StudentFateDqs(members()).forAbandoned({ userId: SUBJECT })
        .participantIds,
    ).toEqual([]);
  });

  it('субъект никогда не начинал (neverStarted) → never_started', () => {
    const m = members(student(SUBJECT, 'abandoned', true));
    expect(
      new StudentFateDqs(m).forAbandoned({ userId: SUBJECT }).outcome,
    ).toBe('never_started');
  });

  it('иначе → dropped; субъекта нет в составе → dropped', () => {
    const m = members(student(SUBJECT, 'abandoned', false));
    expect(
      new StudentFateDqs(m).forAbandoned({ userId: SUBJECT }).outcome,
    ).toBe('dropped');
    expect(
      new StudentFateDqs(m).forAbandoned({
        userId: '99999999-9999-4999-8999-999999999999',
      }).outcome,
    ).toBe('dropped');
  });
});
