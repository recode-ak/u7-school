import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StudentAr } from './student/student.ar';
import { StudentEvents } from './student/student.events';
import {
  completed,
  DAY,
  issued,
  STREAM,
  STUDENT,
  stored,
  T0,
  USER,
} from './student/student.fixture';
import type { StudentState } from './student/student.state';
import { StudentReinstatementDcs } from './student-reinstatement.dcs';

// Согласование возврата с контентом: пока студент вне потока, синхронизация
// его не видит — текущий шаг мог выпасть из снимка (решение 6 брифа Ф4).

const P1 = '55555555-5555-4555-8555-555555555555';
const L1 = '66666666-6666-4666-8666-666666666666';
const A = '77777777-7777-4777-8777-777777777777';
const B = '88888888-8888-4888-8888-888888888888';
const C = '99999999-9999-4999-8999-999999999999';
const GONE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const AT = T0 + 20 * DAY;

const content = (...stepIds: string[]) => [
  {
    projectId: P1,
    projectTitle: 'П1',
    lessons: [{ lessonId: L1, lessonTitle: 'У1', stepIds }],
  },
];
const streamOf = (...stepIds: string[]) =>
  StreamAr.restore(
    streamStored('active', { contentSnapshot: content(...stepIds) }),
  );
const abandoned = (currentStepId: string, steps: StudentState['steps'] = []) =>
  StudentAr.restore(
    stored('abandoned', {
      currentStepId,
      steps: [...steps],
      abandonDetails: { who: 'mentor', cause: 'by_mentor' },
    }),
  );
const run = (stream: StreamAr, student: StudentAr) =>
  new StudentReinstatementDcs(stream, student).reinstate(AT);

describe('StudentReinstatementDcs.reinstate', () => {
  it('текущий шаг в снимке — шаги и текущий прежние, студент active', () => {
    const steps = [completed(A, T0, T0 + DAY), issued(B, T0 + DAY)];
    const student = abandoned(B, steps);

    expectOk(run(streamOf(A, B, C), student));

    const snapshot = student.snapshot();
    expect(snapshot.status).toBe('active');
    expect(snapshot.currentStepId).toBe(B);
    expect(snapshot.steps).toEqual(steps);
    expect(snapshot.activeSince).toBe(AT);
  });

  it('событие reinstated — единственное', () => {
    const student = abandoned(A, [issued(A, T0)]);
    expectOk(run(streamOf(A, B), student));
    expect(student.pullEvents()).toEqual([
      StudentEvents.reinstated.make({
        studentId: STUDENT,
        userId: USER,
        streamId: STREAM,
      }),
    ]);
  });

  it('текущий шаг вне снимка — текущим становится первый незавершённый шаг снимка, он выдан', () => {
    const steps = [completed(A, T0, T0 + DAY), issued(GONE, T0 + DAY)];
    const student = abandoned(GONE, steps);

    expectOk(run(streamOf(A, B, C), student));

    const snapshot = student.snapshot();
    expect(snapshot.currentStepId).toBe(B);
    expect(snapshot.steps).toEqual([...steps, issued(B, AT)]);
  });

  it('текущий вне снимка, ни один шаг не завершён — выдан первый шаг снимка', () => {
    const student = abandoned(GONE, [issued(GONE, T0)]);

    expectOk(run(streamOf(A, B), student));

    expect(student.snapshot().currentStepId).toBe(A);
    expect(student.snapshot().steps).toContainEqual(issued(A, AT));
  });

  it('все шаги снимка завершены и текущий вне снимка — текущий прежний, шаг не выдаётся', () => {
    const steps = [
      completed(A, T0, T0 + DAY),
      completed(B, T0 + DAY, T0 + 2 * DAY),
      issued(GONE, T0 + 2 * DAY),
    ];
    const student = abandoned(GONE, steps);

    expectOk(run(streamOf(A, B), student));

    const snapshot = student.snapshot();
    expect(snapshot.status).toBe('active');
    expect(snapshot.currentStepId).toBe(GONE);
    expect(snapshot.steps).toEqual(steps);
  });

  it('записей шагов нет, первый шаг снимка — текущий: он выдан в at', () => {
    const student = abandoned(A);

    expectOk(run(streamOf(A, B), student));

    expect(student.snapshot().currentStepId).toBe(A);
    expect(student.snapshot().steps).toEqual([issued(A, AT)]);
  });

  it('записей шагов нет, текущий вне снимка — выдан первый шаг снимка', () => {
    const student = abandoned(GONE);

    expectOk(run(streamOf(A, B), student));

    expect(student.snapshot().currentStepId).toBe(A);
    expect(student.snapshot().steps).toEqual([issued(A, AT)]);
  });

  it('пустой снимок — без падения: студент active, текущий прежний', () => {
    const student = abandoned(A);

    expectOk(run(streamOf(), student));

    expect(student.snapshot().status).toBe('active');
    expect(student.snapshot().currentStepId).toBe(A);
  });

  it('запись не abandoned — STUDENT_NOT_ABANDONED, состояние не меняется', () => {
    const student = StudentAr.restore(stored('active'));

    expectErr(run(streamOf(A), student), 'STUDENT_NOT_ABANDONED');

    expect(student.snapshot()).toEqual(stored('active'));
    expect(student.pullEvents()).toEqual([]);
  });
});
