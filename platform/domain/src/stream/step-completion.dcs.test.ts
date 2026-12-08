import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { StepCompletionDcs } from './step-completion.dcs';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StudentAr } from './student/student.ar';
import { StudentEvents } from './student/student.events';
import { openSession, stored, T0, T1 } from './student/student.fixture';

// Перенос `StreamDs.completeStep` / `tryIssueTailStep` (stream-ds.test.ts):
// уровни step | lesson | project | stream, already_completed, «хвост» расширенного
// снимка. `stepPlace` спрашивается до `student.completeStep` (как в legacy).

const P1 = '55555555-5555-4555-8555-555555555555';
const P2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const L11 = '66666666-6666-4666-8666-666666666666';
const L12 = '99999999-9999-4999-8999-999999999999';
const L21 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const S11a = '77777777-7777-4777-8777-777777777777';
const S11b = '88888888-8888-4888-8888-888888888888';
const S12 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const S21 = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const NEW_P = 'e0000000-0000-4000-8000-000000000003';
const NEW_L = 'e0000000-0000-4000-8000-000000000004';
const NEW_S = 'e0000000-0000-4000-8000-000000000002';

const small = [
  {
    projectId: P1,
    projectTitle: 'П1',
    lessons: [{ lessonId: L11, lessonTitle: 'У1', stepIds: [S11a, S11b] }],
  },
];
const multi = [
  {
    projectId: P1,
    projectTitle: 'П1',
    lessons: [
      { lessonId: L11, lessonTitle: 'У1.1', stepIds: [S11a, S11b] },
      { lessonId: L12, lessonTitle: 'У1.2', stepIds: [S12] },
    ],
  },
  {
    projectId: P2,
    projectTitle: 'П2',
    lessons: [{ lessonId: L21, lessonTitle: 'У2.1', stepIds: [S21] }],
  },
];

const streamOf = (contentSnapshot: typeof small) =>
  StreamAr.restore(streamStored('active', { contentSnapshot }));
/**
 * Студент с выданным первым шагом и открытым занятием: шаг отмечается только
 * внутри занятия.
 */
const studentAt = (stepId: string, extra = {}) =>
  StudentAr.restore(
    stored('active', {
      currentStepId: stepId,
      steps: [{ stepId, status: 'issued', issuedAt: T0 }],
      studySessions: [openSession(T0)],
      ...extra,
    }),
  );

/** Прогон DCS: занятие даёт фикстура, где шаг закрывает его — тест открывает новое. */
const run = (s: StreamAr, st: StudentAr, stepId: string) =>
  new StepCompletionDcs(s, st).completeStep(stepId, T1);

describe('StepCompletionDcs.completeStep — уровни', () => {
  it('step: следующий шаг в том же уроке', () => {
    const st = studentAt(S11a);
    expect(expectOk(run(streamOf(multi), st, S11a))).toEqual({
      level: 'step',
      currentStepId: S11b,
    });
    expect(st.snapshot().currentStepId).toBe(S11b);
  });

  it('lesson: последний шаг урока, не последнего в проекте', () => {
    expect(expectOk(run(streamOf(multi), studentAt(S11b), S11b))).toEqual({
      level: 'lesson',
      currentStepId: S12,
      completedLessonId: L11,
    });
  });

  it('project: последний шаг последнего урока проекта', () => {
    expect(expectOk(run(streamOf(multi), studentAt(S12), S12))).toEqual({
      level: 'project',
      currentStepId: S21,
      completedProjectId: P1,
    });
  });

  it('stream: последний шаг потока; статус студента не меняется', () => {
    const st = studentAt(S21);
    expect(expectOk(run(streamOf(multi), st, S21))).toEqual({
      level: 'stream',
      completed: true,
    });
    expect(st.snapshot().status).toBe('active');
  });
});

describe('StepCompletionDcs.completeStep — отказы и повторы', () => {
  it('шага нет в потоке — STUDENT_STEP_NOT_IN_STREAM (проверяется раньше «не выдан»)', () => {
    const st = studentAt(S11a);
    const error = expectErr(
      run(streamOf(small), st, S21),
      'STUDENT_STEP_NOT_IN_STREAM',
    );
    expect(error.kind).toBe('validation');
    expect(st.snapshot().steps).toHaveLength(1);
  });

  it('шаг вне потока без занятия — STUDENT_STEP_NOT_IN_STREAM (проверяется раньше «нужно занятие»)', () => {
    const st = StudentAr.restore(
      stored('active', {
        currentStepId: S11a,
        steps: [{ stepId: S11a, status: 'issued', issuedAt: T0 }],
      }),
    );

    expectErr(
      new StepCompletionDcs(streamOf(small), st).completeStep(S21, T1),
      'STUDENT_STEP_NOT_IN_STREAM',
    );
    expect(st.snapshot().studySessions ?? []).toEqual([]);
  });

  it('шаг в потоке, но студенту не выдан — STUDENT_STEP_NOT_ISSUED', () => {
    expectErr(
      run(streamOf(small), studentAt(S11a), S11b),
      'STUDENT_STEP_NOT_ISSUED',
    );
  });

  it('повтор завершённого шага в новом занятии — already_completed с currentStepId студента', () => {
    const st = studentAt(S11a);
    expectOk(run(streamOf(small), st, S11a));
    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(small), st, S11a))).toEqual({
      level: 'already_completed',
      currentStepId: S11b,
    });
    expect(st.snapshot().steps).toHaveLength(2);
  });
});

describe('StepCompletionDcs.completeStep — закрытая запись и событие программы', () => {
  const tail = [
    ...small,
    {
      projectId: NEW_P,
      projectTitle: 'П2',
      lessons: [{ lessonId: NEW_L, lessonTitle: 'У2', stepIds: [NEW_S] }],
    },
  ];

  it('запись закрыта (исход поставлен) — STUDENT_STUDY_CLOSED, «хвост» расширенного снимка не выдаётся', () => {
    const st = StudentAr.restore(
      stored('advanced', {
        currentStepId: S11b,
        steps: [
          { stepId: S11a, status: 'completed', issuedAt: T0, completedAt: T0 },
          { stepId: S11b, status: 'completed', issuedAt: T0, completedAt: T0 },
        ],
      }),
    );
    const before = st.snapshot();

    const error = expectErr(
      run(streamOf(tail), st, S11b),
      'STUDENT_STUDY_CLOSED',
    );

    expect(error.kind).toBe('conflict');
    expect(st.snapshot()).toEqual(before);
    expect(st.snapshot().steps.some((s) => s.stepId === NEW_S)).toBe(false);
  });

  it('последний шаг публикует programFinished один раз; повтор в новом занятии — already_completed без события', () => {
    const st = studentAt(S11a);
    expectOk(run(streamOf(small), st, S11a));
    st.pullEvents();

    expect(expectOk(run(streamOf(small), st, S11b))).toEqual({
      level: 'stream',
      completed: true,
    });
    expect(st.pullEvents().map((e) => e.name)).toEqual([
      StudentEvents.programFinished.name,
      StudentEvents.sessionClosed.name,
    ]);

    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(small), st, S11b)).level).toBe(
      'already_completed',
    );
    expect(st.pullEvents()).toEqual([]);
  });
});

describe('StepCompletionDcs.completeStep — хвост расширенного снимка', () => {
  const extended = [
    ...small,
    {
      projectId: NEW_P,
      projectTitle: 'П2',
      lessons: [{ lessonId: NEW_L, lessonTitle: 'У2', stepIds: [NEW_S] }],
    },
  ];

  /** Студент прошёл всю программу `small` и «завис» на хвосте. */
  const finished = () => {
    const st = studentAt(S11a);
    expectOk(run(streamOf(small), st, S11a));
    expect(expectOk(run(streamOf(small), st, S11b))).toEqual({
      level: 'stream',
      completed: true,
    });
    return st;
  };

  it('проект расширен — в новом занятии выдаётся первый шаг нового проекта, уровень project', () => {
    const st = finished();
    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(extended), st, S11b))).toEqual({
      level: 'project',
      currentStepId: NEW_S,
      completedProjectId: P1,
    });
    expect(st.snapshot().currentStepId).toBe(NEW_S);
    expect(st.snapshot().steps.find((s) => s.stepId === NEW_S)?.status).toBe(
      'issued',
    );
  });

  it('расширение внутри проекта — в новом занятии уровень lesson', () => {
    const inProject = [
      {
        projectId: P1,
        projectTitle: 'П1',
        lessons: [
          { lessonId: L11, lessonTitle: 'У1.1', stepIds: [S11a, S11b] },
          { lessonId: L12, lessonTitle: 'У1.2', stepIds: [S12] },
        ],
      },
    ];
    const st = finished();
    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(inProject), st, S11b))).toEqual({
      level: 'lesson',
      currentStepId: S12,
      completedLessonId: L11,
    });
  });

  it('снимок не расширялся — в новом занятии already_completed, шаг не выдаётся', () => {
    const st = finished();
    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(small), st, S11b))).toEqual({
      level: 'already_completed',
      currentStepId: S11b,
    });
    expect(st.snapshot().steps).toHaveLength(2);
  });

  it('хвостовой шаг уже выдан — в новом занятии already_completed (дубля нет)', () => {
    const st = finished();
    expectOk(st.startSession(T1));
    expectOk(run(streamOf(extended), st, S11b));
    const again = expectOk(run(streamOf(extended), st, S11b));
    expect(again.level).toBe('already_completed');
    expect(st.snapshot().steps.filter((s) => s.stepId === NEW_S)).toHaveLength(
      1,
    );
  });
});

describe('StepCompletionDcs.completeStep — ближайший незавершённый шаг', () => {
  const S3 = 'f0000000-0000-4000-8000-000000000003';
  // Один урок: A, B, C (A = S11a, B = S11b, C = S3).
  const abc = [
    {
      projectId: P1,
      projectTitle: 'П1',
      lessons: [
        { lessonId: L11, lessonTitle: 'У1', stepIds: [S11a, S11b, S3] },
      ],
    },
  ];
  const A = S11a;
  const B = S11b;
  const C = S3;

  it('B зачтён синхронизацией: отметка A — текущий C, уровень по месту A', () => {
    const st = studentAt(A);
    expectOk(st.creditStep(B, T0));

    expect(expectOk(run(streamOf(abc), st, A))).toEqual({
      level: 'step',
      currentStepId: C,
    });
    expect(st.snapshot().currentStepId).toBe(C);
    expect(st.snapshot().steps.find((s) => s.stepId === C)?.status).toBe(
      'issued',
    );
  });

  it('B зачтён: после перехода на C отметка C проходит без STEP_NOT_CURRENT', () => {
    const st = studentAt(A);
    expectOk(st.creditStep(B, T0));
    expectOk(run(streamOf(abc), st, A));

    expect(expectOk(run(streamOf(abc), st, C))).toEqual({
      level: 'stream',
      completed: true,
    });
  });

  it('зачтённый впереди шаг на границе урока: уровень lesson по месту отмеченного шага', () => {
    const st = studentAt(S11b);
    expectOk(st.creditStep(S12, T0));

    expect(expectOk(run(streamOf(multi), st, S11b))).toEqual({
      level: 'lesson',
      currentStepId: S21,
      completedLessonId: L11,
    });
    expect(st.snapshot().currentStepId).toBe(S21);
  });

  it('все дальнейшие шаги зачтены — stream, programFinished один раз, занятие program_end', () => {
    const st = studentAt(A);
    expectOk(st.creditStep(B, T0));
    expectOk(st.creditStep(C, T0));

    expect(expectOk(run(streamOf(abc), st, A))).toEqual({
      level: 'stream',
      completed: true,
    });
    expect(st.pullEvents().map((e) => e.name)).toEqual([
      StudentEvents.programFinished.name,
      StudentEvents.sessionClosed.name,
    ]);
    const sessions = st.snapshot().studySessions ?? [];
    expect(sessions.at(-1)?.closedBy).toBe('program_end');

    expectOk(st.startSession(T1));
    expect(expectOk(run(streamOf(abc), st, A)).level).toBe('already_completed');
    expect(st.pullEvents()).toEqual([]);
  });

  it('предпоследний закрыт, последний зачтён — stream и programFinished', () => {
    const st = studentAt(A);
    expectOk(run(streamOf(abc), st, A));
    expectOk(st.creditStep(C, T0));
    st.pullEvents();

    expect(expectOk(run(streamOf(abc), st, B))).toEqual({
      level: 'stream',
      completed: true,
    });
    expect(st.pullEvents().map((e) => e.name)).toEqual([
      StudentEvents.programFinished.name,
      StudentEvents.sessionClosed.name,
    ]);
  });

  it('застрявший (текущий завершён, следующий зачтён) — повторная отметка выдаёт ближайший незавершённый', () => {
    // A завершён, B зачтён, C не выдан, но текущий всё ещё A.
    const st = StudentAr.restore(
      stored('active', {
        currentStepId: A,
        steps: [
          { stepId: A, status: 'completed', issuedAt: T0, completedAt: T0 },
          {
            stepId: B,
            status: 'completed',
            issuedAt: T0,
            completedAt: T0,
            completionSource: 'content_sync',
          },
        ],
        studySessions: [openSession(T0)],
      }),
    );

    expect(expectOk(run(streamOf(abc), st, A))).toEqual({
      level: 'step',
      currentStepId: C,
    });
    expect(st.snapshot().currentStepId).toBe(C);
    expect(st.snapshot().steps.find((s) => s.stepId === C)?.status).toBe(
      'issued',
    );
  });
});
