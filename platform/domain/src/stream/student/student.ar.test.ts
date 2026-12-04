import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { StudentAr, StudentArDef } from './student.ar';
import { StudentEvents } from './student.events';
import {
  completed,
  DAY,
  input,
  issued,
  MODULE,
  STEP_1,
  STEP_2,
  STEP_3,
  STREAM,
  STUDENT,
  stored,
  T0,
  T1,
  USER,
} from './student.fixture';
import type { StudentState } from './student.state';

// Перенос `a-root.test.ts` (Student) на Ar по Def: бросавшие `throwBadRequest`
// ветки стали `Err` с кодом `STUDENT_*`, события — из `StudentEvents`,
// даты — числа UTC. Расчёты lag/median уехали в DQS (student-progress.dqs.test.ts).

const restore = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) => StudentAr.restore(stored(status, extra));

describe('StudentAr.enroll', () => {
  it('студент enrolled: шагов нет, currentStepId = первый шаг, enrolledAt = at, version 0', () => {
    const ar = expectOk(StudentAr.enroll(input, T0));
    expect(ar.snapshot()).toEqual({
      uuid: STUDENT,
      streamId: STREAM,
      userId: USER,
      enrolledAt: T0,
      status: 'enrolled',
      currentStepId: STEP_1,
      steps: [],
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });
});

describe('StudentAr.activate', () => {
  it('enrolled → active, notices сброшены', () => {
    const ar = restore('enrolled', {
      notices: [{ kind: 'inactivity_warn_student', sentAt: T0 }],
    });
    expectOk(ar.activate(T1));
    expect(ar.snapshot().status).toBe('active');
    expect(ar.snapshot().notices ?? []).toEqual([]);
    expect(ar.snapshot().updatedAt).toBe(T1);
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each([
    'active',
    'abandoned',
    'advanced',
    'not_advanced',
    'unfinished',
  ] as const)(
    'из %s — STUDENT_NOT_ENROLLED, состояние не меняется',
    (status) => {
      const ar = restore(status);
      const error = expectErr(ar.activate(T1), 'STUDENT_NOT_ENROLLED');
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
    },
  );
});

describe('StudentAr.drop', () => {
  it.each(['enrolled', 'active'] as const)(
    'из %s → abandoned { self, voluntary }, событие abandoned',
    (status) => {
      const ar = restore(status);
      expectOk(ar.drop(T1));
      expect(ar.snapshot().status).toBe('abandoned');
      expect(ar.snapshot().abandonDetails).toEqual({
        who: 'self',
        cause: 'voluntary',
      });
      expect(ar.pullEvents()).toEqual([
        StudentEvents.abandoned.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          who: 'self',
          cause: 'voluntary',
        }),
      ]);
    },
  );

  it.each(['abandoned', 'advanced', 'not_advanced', 'unfinished'] as const)(
    'из %s — STUDENT_NOT_STUDYING, события нет',
    (status) => {
      const ar = restore(status);
      expectErr(ar.drop(T1), 'STUDENT_NOT_STUDYING');
      expect(ar.pullEvents()).toEqual([]);
      expect(ar.snapshot().status).toBe(status);
    },
  );
});

describe('StudentAr.markAbandoned', () => {
  it.each([
    ['enrolled', 'inactivity'],
    ['active', 'inactivity'],
    ['enrolled', 'by_mentor'],
    ['active', 'by_mentor'],
  ] as const)(
    'из %s, причина %s → abandoned { mentor, cause }',
    (status, cause) => {
      const ar = restore(status);
      expectOk(ar.markAbandoned(cause, T1));
      expect(ar.snapshot().status).toBe('abandoned');
      expect(ar.snapshot().abandonDetails).toEqual({ who: 'mentor', cause });
      expect(ar.pullEvents()).toEqual([
        StudentEvents.abandoned.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          who: 'mentor',
          cause,
        }),
      ]);
    },
  );

  it.each(['abandoned', 'advanced', 'not_advanced', 'unfinished'] as const)(
    'из %s — STUDENT_NOT_STUDYING',
    (status) => {
      const ar = restore(status);
      expectErr(ar.markAbandoned('by_mentor', T1), 'STUDENT_NOT_STUDYING');
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

/** Три исхода модуля: ментор ставит любой из них, в том числе меняет прежний. */
const OUTCOMES = ['advanced', 'not_advanced', 'unfinished'] as const;
/** Пары «прежний → новый» без диагонали: повтор того же исхода — отдельный тест. */
const OUTCOME_PAIRS = OUTCOMES.flatMap((from) =>
  OUTCOMES.filter((to) => to !== from).map((to) => [from, to] as const),
);

describe('StudentAr.complete', () => {
  it.each([...OUTCOMES])(
    'из active с исходом %s — Ok, nextPreference undecided, первая постановка публикует completed',
    (outcome) => {
      const ar = restore('active');
      expectOk(ar.complete(outcome, MODULE, T1));
      expect(ar.snapshot().status).toBe(outcome);
      expect(ar.snapshot().completionDetails).toEqual({
        nextPreference: 'undecided',
      });
      expect(ar.pullEvents()).toEqual([
        StudentEvents.completed.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          moduleId: MODULE,
          outcome,
        }),
      ]);
    },
  );

  it.each(OUTCOME_PAIRS)(
    'смена исхода %s → %s — Ok, статус новый, события completed нет',
    (from, to) => {
      const ar = restore(from, { completedAt: T0 });
      expectOk(ar.complete(to, MODULE, T1));
      expect(ar.snapshot().status).toBe(to);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it.each([
    ['advanced', 'wants_next', 'not_advanced'],
    ['advanced', 'wants_repeat', 'unfinished'],
    ['not_advanced', 'wants_repeat', 'advanced'],
  ] as const)(
    'смена исхода %s при выборе %s → %s: выбор сброшен, событие nextPreferenceChosen(undecided), completed нет',
    (from, preference, to) => {
      const ar = restore(from, {
        completedAt: T0,
        completionDetails: { nextPreference: preference },
      });
      expectOk(ar.complete(to, MODULE, T1));
      expect(ar.snapshot().completionDetails).toEqual({
        nextPreference: 'undecided',
      });
      expect(ar.pullEvents()).toEqual([
        StudentEvents.nextPreferenceChosen.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          moduleId: MODULE,
          preference: 'undecided',
        }),
      ]);
    },
  );

  it.each([...OUTCOMES])(
    'повтор того же исхода %s — Ok, выбор «что дальше» и completedAt не тронуты, событий нет',
    (outcome) => {
      const ar = restore(outcome, {
        completedAt: T0,
        completionDetails: { nextPreference: 'wants_repeat' },
      });
      expectOk(ar.complete(outcome, MODULE, T1));
      expect(ar.snapshot().completionDetails).toEqual({
        nextPreference: 'wants_repeat',
      });
      expect(ar.snapshot().completedAt).toBe(T0);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('смена исхода при невыбранном «что дальше» — без события выбора', () => {
    const ar = restore('advanced', {
      completedAt: T0,
      completionDetails: { nextPreference: 'undecided' },
    });
    expectOk(ar.complete('unfinished', MODULE, T1));
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each(
    (['enrolled', 'abandoned'] as const).flatMap((status) =>
      OUTCOMES.map((outcome) => [status, outcome] as const),
    ),
  )('из %s с исходом %s — STUDENT_NOT_COMPLETABLE', (status, outcome) => {
    const ar = restore(status);
    const error = expectErr(
      ar.complete(outcome, MODULE, T1),
      'STUDENT_NOT_COMPLETABLE',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.pullEvents()).toEqual([]);
    expect(ar.snapshot().status).toBe(status);
  });
});

describe('StudentAr.complete — момент завершения', () => {
  it('ставит completedAt = at на верхнем уровне записи, completionDetails его не содержит', () => {
    const ar = restore('active');

    expectOk(ar.complete('advanced', MODULE, T1));

    expect(ar.snapshot().completedAt).toBe(T1);
    expect(ar.snapshot().completionDetails).toEqual({
      nextPreference: 'undecided',
    });
  });

  it('смена исхода переставляет completedAt на момент новой оценки', () => {
    const ar = restore('advanced', { completedAt: T0 });

    expectOk(ar.complete('not_advanced', MODULE, T1));

    expect(ar.snapshot().completedAt).toBe(T1);
  });

  it('выбор «что дальше» не трогает completedAt и решение организатора', () => {
    const ar = restore('advanced', {
      completedAt: T0,
      completionDetails: { nextPreference: 'undecided' },
      alumniReview: { decision: 'kept', at: T0 + 5 },
    });

    expectOk(ar.choosePreference('wants_repeat', MODULE, T1));

    expect(ar.snapshot().completedAt).toBe(T0);
    expect(ar.snapshot().alumniReview).toEqual({
      decision: 'kept',
      at: T0 + 5,
    });
  });
});

describe('StudentAr.issueStep', () => {
  it('добавляет issued-запись и переставляет currentStepId', () => {
    const ar = restore('active', { steps: [completed(STEP_1, T0, T0)] });
    expectOk(ar.issueStep(STEP_2, T1));
    expect(ar.snapshot().steps).toEqual([
      completed(STEP_1, T0, T0),
      issued(STEP_2, T1),
    ]);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
  });

  it('шаг уже выдан — STUDENT_STEP_ALREADY_ISSUED, шагов не прибавилось', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expectErr(ar.issueStep(STEP_1, T1), 'STUDENT_STEP_ALREADY_ISSUED');
    expect(ar.snapshot().steps).toHaveLength(1);
  });
});

describe('StudentAr.completeStep', () => {
  const programFinished = StudentEvents.programFinished.make({
    studentId: STUDENT,
    userId: USER,
    streamId: STREAM,
  });

  it('шаг не выдан — STUDENT_STEP_NOT_ISSUED', () => {
    const ar = restore('active');
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STEP_NOT_ISSUED');
    expect(ar.snapshot().steps).toEqual([]);
  });

  it('завершает шаг и выдаёт следующий → completed, события нет', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
    expect(ar.snapshot().steps).toEqual([
      completed(STEP_1, T0, T1),
      issued(STEP_2, T1),
    ]);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('следующего шага нет → finished, новых записей нет, событие programFinished ровно одно', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expect(expectOk(ar.completeStep(STEP_1, undefined, T1))).toBe('finished');
    expect(ar.snapshot().steps).toEqual([completed(STEP_1, T0, T1)]);
    expect(ar.snapshot().currentStepId).toBe(STEP_1);
    expect(ar.pullEvents()).toEqual([programFinished]);
  });

  it('повтор завершённого шага → already_completed, состояние не меняется, события нет', () => {
    const steps = [completed(STEP_1, T0, T0), issued(STEP_2, T0)];
    const ar = restore('active', { steps, currentStepId: STEP_2 });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe(
      'already_completed',
    );
    expect(ar.snapshot().steps).toEqual(steps);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('повтор последнего шага → already_completed без второго programFinished', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expectOk(ar.completeStep(STEP_1, undefined, T1));
    expect(ar.pullEvents()).toEqual([programFinished]);

    expect(expectOk(ar.completeStep(STEP_1, undefined, T1 + 1))).toBe(
      'already_completed',
    );
    expect(ar.pullEvents()).toEqual([]);
  });

  it('следующий шаг уже выдан — дубль не создаётся, currentStepId не меняется', () => {
    const ar = restore('active', {
      steps: [issued(STEP_1, T0), issued(STEP_2, T0)],
      currentStepId: STEP_1,
    });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
    expect(ar.snapshot().steps.map((s) => s.stepId)).toEqual([STEP_1, STEP_2]);
    expect(ar.snapshot().currentStepId).toBe(STEP_1);
  });

  it('завершение шага сбрасывает notices', () => {
    const ar = restore('active', {
      steps: [issued(STEP_1, T0)],
      notices: [{ kind: 'inactivity_warn_student', sentAt: T0 }],
    });
    expectOk(ar.completeStep(STEP_1, STEP_2, T1));
    expect(ar.snapshot().notices ?? []).toEqual([]);
  });

  it('enrolled — запись живая: первый шаг можно завершить', () => {
    const ar = restore('enrolled', { steps: [issued(STEP_1, T0)] });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
  });

  it.each(['abandoned', 'advanced', 'not_advanced', 'unfinished'] as const)(
    'запись %s не живая — STUDENT_STUDY_CLOSED, состояние и события не меняются',
    (status) => {
      const ar = restore(status, { steps: [issued(STEP_1, T0)] });
      const error = expectErr(
        ar.completeStep(STEP_1, STEP_2, T1),
        'STUDENT_STUDY_CLOSED',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(
        stored(status, { steps: [issued(STEP_1, T0)] }),
      );
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('живость проверяется раньше повтора: завершённый шаг неживой записи — STUDENT_STUDY_CLOSED, не already_completed', () => {
    const ar = restore('advanced', { steps: [completed(STEP_1, T0, T0)] });
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STUDY_CLOSED');
  });

  it('невыданный шаг неживой записи — STUDENT_STUDY_CLOSED: живость раньше «не выдан»', () => {
    const ar = restore('abandoned');
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STUDY_CLOSED');
  });

  it('шаг выдан, но текущий другой — STUDENT_STEP_NOT_CURRENT, состояние и события не меняются', () => {
    const steps = [issued(STEP_1, T0), issued(STEP_2, T0)];
    const ar = restore('active', { steps, currentStepId: STEP_2 });

    const error = expectErr(
      ar.completeStep(STEP_1, STEP_3, T1),
      'STUDENT_STEP_NOT_CURRENT',
    );

    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(
      stored('active', { steps, currentStepId: STEP_2 }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });
});

/**
 * Исход × функция агрегата (Р2-3): один источник ожиданий для трёх исходов
 * модуля; код всех трёх идёт через `outcomeCategory()` / `isPassed()`.
 */
const OUTCOME_TABLE = [
  // исход, подпись, знак, isPassed, «дальше» разрешено
  ['advanced', 'Пройден', 'passed', true, true],
  ['not_advanced', 'Пройден, но не освоен', 'not_mastered', false, false],
  ['unfinished', 'Не пройден', 'unfinished', false, false],
] as const;

describe('StudentAr — вопросы', () => {
  it.each([
    ['enrolled', 'in_progress', true, true, false, false],
    ['active', 'in_progress', true, false, false, false],
    ['abandoned', 'abandoned', false, false, true, false],
  ] as const)(
    '%s: категория %s, inProgress %s, enrolled %s, terminal %s, passed %s',
    (status, category, inProgress, enrolled, terminal, passed) => {
      const ar = restore(status);
      expect(ar.outcomeCategory()).toBe(category);
      expect(ar.isInProgress()).toBe(inProgress);
      expect(ar.isEnrolled()).toBe(enrolled);
      expect(ar.isTerminal()).toBe(terminal);
      expect(ar.isPassed()).toBe(passed);
    },
  );

  it.each(OUTCOME_TABLE)(
    'исход %s («%s»): завершён, терминален, выпускник с основанием, знак %s, passed %j',
    (status, label, sign, passed) => {
      const ar = restore(status);
      expect(StudentArDef.statuses[status].label).toBe(label);
      expect(ar.outcomeCategory()).toBe('completed');
      expect(ar.isInProgress()).toBe(false);
      expect(ar.isEnrolled()).toBe(false);
      expect(ar.isTerminal()).toBe(true);
      expect(ar.isPassed()).toBe(passed);
      expect(ar.isGraduate()).toBe(true);
      expect(ar.holdsAlumniBasis()).toBe(true);
      expect(ar.outcomeSigns()).toEqual([sign]);
    },
  );

  it.each(OUTCOME_TABLE)(
    'исход %s: «повторить» и «не решил» разрешены, «дальше» — по таблице исходов',
    (status, _label, _sign, _passed, nextAllowed) => {
      const ar = restore(status);

      if (nextAllowed) {
        expect(expectOk(ar.choosePreference('wants_next', MODULE, T1))).toBe(
          'changed',
        );
        ar.pullEvents();
      } else {
        const error = expectErr(
          ar.choosePreference('wants_next', MODULE, T1),
          'STUDENT_NEXT_NOT_ALLOWED',
        );
        expect(error.kind).toBe('conflict');
        expect(ar.wantsToContinue()).toBe(false);
      }

      expect(expectOk(ar.choosePreference('wants_repeat', MODULE, T1))).toBe(
        'changed',
      );
      expect(ar.wantsToContinue()).toBe(true);
      expect(expectOk(ar.choosePreference('undecided', MODULE, T1))).toBe(
        'changed',
      );
      expect(ar.wantsToContinue()).toBe(false);
    },
  );

  it('neverStarted: только выбывший без завершённого шага', () => {
    expect(restore('abandoned').neverStarted()).toBe(true);
    expect(
      restore('abandoned', { steps: [issued(STEP_1, T0)] }).neverStarted(),
    ).toBe(true);
    expect(
      restore('abandoned', {
        steps: [completed(STEP_1, T0, T0)],
      }).neverStarted(),
    ).toBe(false);
    expect(restore('active').neverStarted()).toBe(false);
    expect(restore('advanced').neverStarted()).toBe(false);
  });

  it('outcomeSigns: у учащегося признаков нет (признаки завершения — в таблице исходов)', () => {
    expect(restore('active').outcomeSigns()).toEqual([]);
  });

  it('outcomeSigns: уход — «не начал» сочетается с причиной', () => {
    const gone = (
      cause: 'voluntary' | 'inactivity' | 'by_mentor',
      who: 'self' | 'mentor',
    ) =>
      restore('abandoned', {
        abandonDetails: { who, cause },
        steps: [completed(STEP_1, T0, T0)],
      });
    expect(gone('voluntary', 'self').outcomeSigns()).toEqual([
      'left_voluntarily',
    ]);
    expect(gone('inactivity', 'mentor').outcomeSigns()).toEqual([
      'removed_by_mentor',
    ]);
    expect(gone('by_mentor', 'mentor').outcomeSigns()).toEqual([
      'removed_by_mentor',
    ]);
    expect(
      restore('abandoned', {
        abandonDetails: { who: 'self', cause: 'voluntary' },
      }).outcomeSigns(),
    ).toEqual(['never_started', 'left_voluntarily']);
  });

  it('outcomeSigns: legacy-запись abandoned без abandonDetails — без признака причины', () => {
    expect(restore('abandoned').outcomeSigns()).toEqual(['never_started']);
    expect(
      restore('abandoned', {
        steps: [completed(STEP_1, T0, T0)],
      }).outcomeSigns(),
    ).toEqual([]);
  });
});

describe('StudentAr — основания группы', () => {
  it.each([
    ['enrolled', false],
    ['active', false],
    ['abandoned', false],
    ['advanced', true],
    ['not_advanced', true],
  ] as const)('isGraduate: %s', (status, expected) => {
    expect(restore(status).isGraduate()).toBe(expected);
  });

  it.each([
    ['advanced', 'wants_next', true],
    ['advanced', 'wants_repeat', true],
    ['advanced', 'undecided', false],
    ['not_advanced', 'wants_repeat', true],
    ['not_advanced', 'undecided', false],
  ] as const)(
    'wantsToContinue: %s, выбор %s',
    (status, nextPreference, expected) => {
      const ar = restore(status, { completionDetails: { nextPreference } });
      expect(ar.wantsToContinue()).toBe(expected);
    },
  );

  it.each(['advanced', 'not_advanced'] as const)(
    'wantsToContinue: %s без completionDetails (legacy) → false',
    (status) => {
      expect(restore(status).wantsToContinue()).toBe(false);
    },
  );

  it.each(['enrolled', 'active', 'abandoned'] as const)(
    'wantsToContinue: %s не завершена — false, даже с выбором в данных',
    (status) => {
      const ar = restore(status, {
        completionDetails: { nextPreference: 'wants_next' },
      });
      expect(ar.wantsToContinue()).toBe(false);
    },
  );
});

describe('StudentAr — основания выпускника и решение организатора', () => {
  type Decision = 'kept' | 'removed';
  const reviewed = (decision: Decision, at = T1) => ({
    alumniReview: { decision, at },
  });

  it.each([
    ['advanced', 'нет', true],
    ['advanced', 'removed', false],
    ['active', 'нет', false],
  ] as const)(
    'holdsAlumniBasis: %s, решение «%s» → %j',
    (status, decision, expected) => {
      const extra = decision === 'нет' ? {} : reviewed(decision);

      expect(restore(status, extra).holdsAlumniBasis()).toBe(expected);
    },
  );

  it.each([
    ['advanced', 'wants_next', 'removed', false],
    ['advanced', 'wants_repeat', 'removed', false],
    ['not_advanced', 'wants_repeat', 'removed', false],
    ['advanced', 'wants_next', 'kept', true],
    ['not_advanced', 'wants_repeat', 'kept', true],
  ] as const)(
    'wantsToContinue: %s, выбор %s, решение %s → %j',
    (status, nextPreference, decision, expected) => {
      const ar = restore(status, {
        completionDetails: { nextPreference },
        ...reviewed(decision),
      });

      expect(ar.wantsToContinue()).toBe(expected);
    },
  );

  it('isGraduate решение организатора не меняет: убранная запись всё равно завершена', () => {
    expect(restore('advanced', reviewed('removed')).isGraduate()).toBe(true);
  });

  it.each(['advanced', 'not_advanced'] as const)(
    'graduatedAt: %s — completedAt записи',
    (status) => {
      expect(restore(status, { completedAt: T0 + 7 }).graduatedAt()).toBe(
        T0 + 7,
      );
    },
  );

  it('graduatedAt: у старой записи без completedAt — updatedAt', () => {
    expect(restore('advanced', { updatedAt: T0 + 9 }).graduatedAt()).toBe(
      T0 + 9,
    );
  });

  it('graduatedAt: незавершённая запись — undefined, даже с completedAt в данных', () => {
    expect(
      restore('active', { completedAt: T0 }).graduatedAt(),
    ).toBeUndefined();
  });

  it.each([
    [
      'choosePreference',
      (ar: StudentAr) => ar.choosePreference('wants_repeat', MODULE, T1),
    ],
    ['keepInGroup', (ar: StudentAr) => ar.keepInGroup(T1)],
    ['removeFromGroup', (ar: StudentAr) => ar.removeFromGroup(T1)],
    ['noteLeftGroup', (ar: StudentAr) => ar.noteLeftGroup(T1)],
  ] as const)(
    'старая запись: %s не сдвигает graduatedAt — момент выпуска закрепляется в completedAt',
    (_, write) => {
      const ar = restore('advanced', { updatedAt: T0 + 9 });

      write(ar);

      expect(ar.graduatedAt()).toBe(T0 + 9);
      expect(ar.snapshot().completedAt).toBe(T0 + 9);
      expect(ar.snapshot().updatedAt).toBe(T1);
    },
  );

  it('запись с completedAt: запись не трогает момент выпуска', () => {
    const ar = restore('advanced', { completedAt: T0 + 7 });

    ar.keepInGroup(T1);

    expect(ar.snapshot().completedAt).toBe(T0 + 7);
  });

  it('reviewAnchor: без решения — момент выпуска', () => {
    expect(restore('advanced', { completedAt: T0 }).reviewAnchor()).toBe(T0);
  });

  it('reviewAnchor: «оставить» после выпуска двигает точку отсчёта на момент решения', () => {
    const ar = restore('advanced', {
      completedAt: T0,
      ...reviewed('kept', T0 + 100),
    });

    expect(ar.reviewAnchor()).toBe(T0 + 100);
  });

  it('reviewAnchor: решение раньше нового завершения не отодвигает назад — берётся позднее', () => {
    const ar = restore('advanced', {
      completedAt: T0 + 500,
      ...reviewed('kept', T0 + 100),
    });

    expect(ar.reviewAnchor()).toBe(T0 + 500);
  });

  it.each([
    ['убранная запись', 'advanced', reviewed('removed')],
    ['запись учится', 'active', {}],
    ['запись ушла', 'abandoned', {}],
  ] as const)(
    'reviewAnchor: %s основания не держит — undefined',
    (_, status, extra) => {
      expect(
        restore(status, { completedAt: T0, ...extra }).reviewAnchor(),
      ).toBeUndefined();
    },
  );
});

describe('StudentAr.keepInGroup — «оставить» выпускника', () => {
  it.each(['advanced', 'not_advanced'] as const)(
    '%s с основанием: kept, решение пишется с моментом at, событий нет',
    (status) => {
      const ar = restore(status, { completedAt: T0 });

      expect(expectOk(ar.keepInGroup(T1))).toBe('kept');

      expect(ar.snapshot().alumniReview).toEqual({ decision: 'kept', at: T1 });
      expect(ar.snapshot().version).toBe(1);
      expect(ar.snapshot().updatedAt).toBe(T1);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('повторное «оставить» ставит новый момент: срок считается от последнего решения', () => {
    const ar = restore('advanced', {
      alumniReview: { decision: 'kept', at: T0 + 5 },
    });

    expect(expectOk(ar.keepInGroup(T1))).toBe('kept');

    expect(ar.snapshot().alumniReview).toEqual({ decision: 'kept', at: T1 });
  });

  it.each([
    ['active', 'не завершена', {}],
    [
      'advanced',
      'убрана — окончательно',
      { alumniReview: { decision: 'removed', at: T0 + 5 } },
    ],
  ] as const)(
    '%s, %s: unchanged, запись, версия и события не меняются',
    (status, _, extra) => {
      const ar = restore(status, extra);
      const before = ar.snapshot();

      expect(expectOk(ar.keepInGroup(T1))).toBe('unchanged');

      expect(ar.snapshot()).toEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('StudentAr.removeFromGroup — «убрать» выпускника', () => {
  it.each(['advanced', 'not_advanced'] as const)(
    '%s с основанием: removed, решение пишется, событие alumniRemoved с полями записи',
    (status) => {
      const ar = restore(status, { completedAt: T0 });

      expect(expectOk(ar.removeFromGroup(T1))).toBe('removed');

      expect(ar.snapshot().alumniReview).toEqual({
        decision: 'removed',
        at: T1,
      });
      expect(ar.snapshot().version).toBe(1);
      expect(ar.snapshot().updatedAt).toBe(T1);
      expect(ar.pullEvents()).toEqual([
        StudentEvents.alumniRemoved.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
        }),
      ]);
    },
  );

  it('после «оставить» убрать можно: решение заменяется', () => {
    const ar = restore('advanced', {
      alumniReview: { decision: 'kept', at: T0 + 5 },
    });

    expect(expectOk(ar.removeFromGroup(T1))).toBe('removed');

    expect(ar.snapshot().alumniReview).toEqual({ decision: 'removed', at: T1 });
  });

  it('повтор «убрать» — unchanged: решение, версия и события не меняются', () => {
    const ar = restore('advanced');
    expectOk(ar.removeFromGroup(T1));
    ar.pullEvents();
    const before = ar.snapshot();

    expect(expectOk(ar.removeFromGroup(T1 + 1000))).toBe('unchanged');

    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('без основания (учится): unchanged, без записи и события', () => {
    const ar = restore('active');
    const before = ar.snapshot();

    expect(expectOk(ar.removeFromGroup(T1))).toBe('unchanged');

    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StudentAr.choosePreference — «что дальше?» выпускника', () => {
  type Preference = 'wants_next' | 'wants_repeat' | 'undecided';

  /** Завершённая запись с выбором `preference` (так её оставляет `complete`: `undecided`). */
  const graduate = (
    status: 'advanced' | 'not_advanced',
    preference: Preference = 'undecided',
  ) => restore(status, { completionDetails: { nextPreference: preference } });

  it.each(['enrolled', 'active', 'abandoned'] as const)(
    'из %s — STUDENT_NOT_COMPLETED, состояние и события не меняются',
    (status) => {
      const ar = restore(status);

      const error = expectErr(
        ar.choosePreference('wants_repeat', MODULE, T1),
        'STUDENT_NOT_COMPLETED',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('у незавершённой записи «дальше» — тоже STUDENT_NOT_COMPLETED: статус проверяется раньше исхода выбора', () => {
    const ar = restore('active');

    expectErr(
      ar.choosePreference('wants_next', MODULE, T1),
      'STUDENT_NOT_COMPLETED',
    );
  });

  it('not_advanced + wants_next — STUDENT_NEXT_NOT_ALLOWED, запрет закреплён: ячейка не записывается и не даёт «хочет продолжить»', () => {
    const ar = graduate('not_advanced');

    const error = expectErr(
      ar.choosePreference('wants_next', MODULE, T1),
      'STUDENT_NEXT_NOT_ALLOWED',
    );

    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(
      stored('not_advanced', {
        completionDetails: { nextPreference: 'undecided' },
      }),
    );
    expect(ar.wantsToContinue()).toBe(false);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('not_advanced + wants_next отказывает и при уже выбранном «повторить»: прежний выбор не затёрт', () => {
    const ar = graduate('not_advanced', 'wants_repeat');

    expectErr(
      ar.choosePreference('wants_next', MODULE, T1),
      'STUDENT_NEXT_NOT_ALLOWED',
    );

    expect(ar.snapshot().completionDetails).toEqual({
      nextPreference: 'wants_repeat',
    });
  });

  it.each([
    ['advanced', 'undecided', 'wants_next'],
    ['advanced', 'undecided', 'wants_repeat'],
    ['advanced', 'wants_next', 'wants_repeat'],
    ['advanced', 'wants_next', 'undecided'],
    ['not_advanced', 'undecided', 'wants_repeat'],
    ['not_advanced', 'wants_repeat', 'undecided'],
  ] as const)(
    '%s: выбор %s → %j — changed, версия растёт, событие nextPreferenceChosen',
    (status, from, to) => {
      const ar = graduate(status, from);

      expect(expectOk(ar.choosePreference(to, MODULE, T1))).toBe('changed');

      expect(ar.snapshot()).toMatchObject({
        status,
        completionDetails: { nextPreference: to },
        updatedAt: T1,
        version: 1,
      });
      expect(ar.pullEvents()).toEqual([
        StudentEvents.nextPreferenceChosen.make({
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          moduleId: MODULE,
          preference: to,
        }),
      ]);
    },
  );

  it.each([
    ['advanced', 'wants_next'],
    ['advanced', 'wants_repeat'],
    ['advanced', 'undecided'],
    ['not_advanced', 'wants_repeat'],
    ['not_advanced', 'undecided'],
  ] as const)(
    '%s: то же значение %s — unchanged: без события, записи и роста версии',
    (status, preference) => {
      const ar = graduate(status, preference);

      expect(expectOk(ar.choosePreference(preference, MODULE, T1))).toBe(
        'unchanged',
      );

      expect(ar.snapshot()).toEqual(
        stored(status, { completionDetails: { nextPreference: preference } }),
      );
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it.each(['advanced', 'not_advanced'] as const)(
    '%s без completionDetails (legacy): «повторить» — changed, выбор записан',
    (status) => {
      const ar = restore(status);

      expect(expectOk(ar.choosePreference('wants_repeat', MODULE, T1))).toBe(
        'changed',
      );

      expect(ar.snapshot().completionDetails).toEqual({
        nextPreference: 'wants_repeat',
      });
      expect(ar.wantsToContinue()).toBe(true);
    },
  );

  it.each([
    ['advanced', 'undecided', 'wants_next'],
    ['advanced', 'wants_repeat', 'undecided'],
    ['not_advanced', 'undecided', 'wants_repeat'],
  ] as const)(
    '%s: после выбора %s → %j вопрос wantsToContinue() отражает новое значение',
    (status, from, to) => {
      const ar = graduate(status, from);

      expectOk(ar.choosePreference(to, MODULE, T1));

      expect(ar.wantsToContinue()).toBe(to !== 'undecided');
    },
  );
});

describe('StudentAr.view', () => {
  it('state без notices плюс ответы вопросов; учащийся — inProgress, не passed', () => {
    const ar = restore('abandoned', {
      abandonDetails: { who: 'self', cause: 'voluntary' },
      notices: [{ kind: 'inactivity_warn_student', sentAt: T0 }],
    });
    const view = ar.view();
    expect('notices' in view).toBe(false);
    expect(view).toMatchObject({
      uuid: STUDENT,
      userId: USER,
      streamId: STREAM,
      status: 'abandoned',
      abandonDetails: { who: 'self', cause: 'voluntary' },
      outcome: {
        category: 'abandoned',
        signs: ['never_started', 'left_voluntarily'],
      },
      inProgress: false,
      enrolled: false,
      neverStarted: true,
      passed: false,
    });

    expect(restore('enrolled').view()).toMatchObject({
      inProgress: true,
      enrolled: true,
      passed: false,
      outcome: { category: 'in_progress', signs: [] },
    });
    expect(restore('advanced').view()).toMatchObject({ passed: true });
  });

  it('решение организатора наружу не отдаётся (как notices), момент завершения — отдаётся', () => {
    const view = restore('advanced', {
      completedAt: T0 + 3,
      alumniReview: { decision: 'removed', at: T0 + 4 },
    }).view();

    expect('alumniReview' in view).toBe(false);
    expect(view.completedAt).toBe(T0 + 3);
  });
});

// ── Бездействие: перенос inactivity-sweep-job.test.ts в Ar (решение 9) ──

describe('StudentAr — бездействие', () => {
  const at = (days: number, extraMs = 0) => T0 + days * DAY + extraMs;
  const pull = (ar: StudentAr) =>
    ar.pullEvents().map((e): [string, unknown] => [e.name, e.payload]);

  it('порог 5 дней: в 4 дня 23 ч уведомлять нечего, в 5 дней — пора', () => {
    const ar = restore('enrolled');
    expect(ar.needsInactivityNotice(at(5) - 3_600_000)).toBe(false);
    expect(ar.needsInactivityNotice(at(5))).toBe(true);
  });

  it('5 дней без шагов (от enrolledAt): предупреждение студенту, ментору ещё нет', () => {
    const ar = restore('enrolled');
    expectOk(ar.noticeInactivity(at(5)));
    expect(pull(ar)).toEqual([
      [
        StudentEvents.inactivityWarning.name,
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
    expect(ar.snapshot().notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: at(5) },
    ]);
  });

  it('7 дней впервые: студенту и ментору, wasWarned = false', () => {
    const ar = restore('active');
    expectOk(ar.noticeInactivity(at(7)));
    expect(pull(ar)).toEqual([
      [
        StudentEvents.inactivityWarning.name,
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 7 },
      ],
      [
        StudentEvents.inactivityRemoveCandidate.name,
        {
          studentId: STUDENT,
          userId: USER,
          streamId: STREAM,
          days: 7,
          wasWarned: false,
        },
      ],
    ]);
    expect(
      ar
        .snapshot()
        .notices?.map((n) => n.kind)
        .sort(),
    ).toEqual(['inactivity_warn_mentor', 'inactivity_warn_student']);
  });

  it('wasWarned = true, если маркер студента был до прогона', () => {
    const ar = restore('active', {
      notices: [{ kind: 'inactivity_warn_student', sentAt: at(5) }],
    });
    expectOk(ar.noticeInactivity(at(7)));
    const events = pull(ar);
    expect(events.map(([name]) => name)).toEqual([
      StudentEvents.inactivityWarning.name,
      StudentEvents.inactivityRemoveCandidate.name,
    ]);
    expect(events[1]?.[1]).toMatchObject({
      days: 7,
      wasWarned: true,
    });
  });

  it('повтор «через 2 дня»: через день — пусто, через два — снова', () => {
    const ar = restore('active', {
      notices: [{ kind: 'inactivity_warn_student', sentAt: at(5) }],
    });
    expect(ar.needsInactivityNotice(at(6))).toBe(false);
    expectOk(ar.noticeInactivity(at(6)));
    expect(pull(ar)).toEqual([]);
    expect(ar.needsInactivityNotice(at(7))).toBe(true);
  });

  it('цепочки независимы: после 7 дней — пусто на 8-й, оба повтора на 9-й', () => {
    const ar = restore('active');
    expectOk(ar.noticeInactivity(at(7)));
    ar.pullEvents();
    expect(ar.needsInactivityNotice(at(8))).toBe(false);
    expectOk(ar.noticeInactivity(at(9)));
    expect(pull(ar).map(([name]) => name)).toEqual([
      StudentEvents.inactivityWarning.name,
      StudentEvents.inactivityRemoveCandidate.name,
    ]);
    // маркер по виду один: запись заменяется, история не копится
    expect(ar.snapshot().notices).toHaveLength(2);
  });

  it('sentAt округляется вниз до минуты (legacy slice(0,16))', () => {
    const ar = restore('enrolled');
    expectOk(ar.noticeInactivity(at(5, 37_000)));
    expect(ar.snapshot().notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: at(5) },
    ]);
  });

  it('дрожание расписания: 5 дней минус секунды после минуты не теряет повтор', () => {
    const ar = restore('active', {
      notices: [{ kind: 'inactivity_warn_student', sentAt: at(5, 59_000) }],
    });
    // sentAt записан как есть; сравнение — по целым дням от sentAt
    expect(ar.needsInactivityNotice(at(7, 59_000))).toBe(true);
  });

  it('дни считаются от последней активности по шагам, а не от enrolledAt', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, at(1), at(3))],
    });
    expect(ar.needsInactivityNotice(at(7))).toBe(false); // 4 дня от шага
    expect(ar.needsInactivityNotice(at(8))).toBe(true); // 5 дней
    expectOk(ar.noticeInactivity(at(8)));
    expect(pull(ar)).toEqual([
      [
        StudentEvents.inactivityWarning.name,
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
  });

  it('последняя активность: completedAt важнее issuedAt, берётся максимум', () => {
    const ar = restore('active', {
      steps: [issued(STEP_2, at(4)), completed(STEP_1, at(0), at(2))],
    });
    expect(ar.needsInactivityNotice(at(8))).toBe(false); // 4 дня от выдачи
    expect(ar.needsInactivityNotice(at(9))).toBe(true);
  });

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'студент в статусе %s уведомлений не требует',
    (status) => {
      expect(restore(status).needsInactivityNotice(at(30))).toBe(false);
    },
  );

  it('noticeInactivity, когда нечего слать, — Ok без событий и без изменений', () => {
    const ar = restore('active');
    expectOk(ar.noticeInactivity(at(1)));
    expect(pull(ar)).toEqual([]);
    expect(ar.snapshot()).toEqual(stored('active'));
  });
});

const SYNC_AT = T1 + 60_000;
const credited = (stepId: string, issuedAt: number, at: number) => ({
  ...completed(stepId, issuedAt, at),
  completionSource: 'content_sync' as const,
});

describe('StudentAr.creditStep (F-80: зачёт шага при синхронизации контента)', () => {
  it('записи нет — добавляет completed с пометкой content_sync', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expect(expectOk(ar.creditStep(STEP_2, SYNC_AT))).toBe('credited');
    expect(ar.snapshot().steps).toEqual([
      issued(STEP_1, T0),
      credited(STEP_2, SYNC_AT, SYNC_AT),
    ]);
  });

  it('запись issued — становится completed с пометкой, issuedAt не трогается', () => {
    const ar = restore('active', { steps: [issued(STEP_2, T0)] });
    expect(expectOk(ar.creditStep(STEP_2, SYNC_AT))).toBe('credited');
    expect(ar.snapshot().steps).toEqual([credited(STEP_2, T0, SYNC_AT)]);
  });

  it('запись completed — already_credited, version и updatedAt не растут', () => {
    const ar = restore('active', { steps: [completed(STEP_2, T0, T0)] });
    expect(expectOk(ar.creditStep(STEP_2, SYNC_AT))).toBe('already_credited');
    expect(ar.snapshot()).toEqual(
      stored('active', { steps: [completed(STEP_2, T0, T0)] }),
    );
  });

  it('повторный зачёт помеченного шага — already_credited, version не растёт', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expectOk(ar.creditStep(STEP_2, SYNC_AT));
    const version = ar.snapshot().version;
    expect(expectOk(ar.creditStep(STEP_2, SYNC_AT + 1))).toBe(
      'already_credited',
    );
    expect(ar.snapshot().version).toBe(version);
  });

  it('currentStepId и notices не меняются, событий нет', () => {
    const notices = [{ kind: 'inactivity_warn_student' as const, sentAt: T0 }];
    const ar = restore('active', {
      currentStepId: STEP_1,
      steps: [issued(STEP_1, T0)],
      notices,
    });
    expectOk(ar.creditStep(STEP_2, SYNC_AT));
    expect(ar.snapshot().currentStepId).toBe(STEP_1);
    expect(ar.snapshot().notices).toEqual(notices);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('обновляет version и updatedAt при зачёте', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expectOk(ar.creditStep(STEP_2, SYNC_AT));
    expect(ar.snapshot().version).toBe(1);
    expect(ar.snapshot().updatedAt).toBe(SYNC_AT);
  });

  it('hasCompleted видит зачтённый шаг', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });
    expectOk(ar.creditStep(STEP_2, SYNC_AT));
    expect(ar.hasCompleted(STEP_2)).toBe(true);
  });
});

describe('StudentAr — помеченные записи не считаются активностью (S2, T7)', () => {
  it('lastActivityAt игнорирует запись с completionSource', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, T0), credited(STEP_2, SYNC_AT, SYNC_AT)],
    });
    expect(ar.lastActivityAt()).toBe(T0);
  });

  it('lastActivityAt: только помеченные записи — undefined', () => {
    const ar = restore('active', {
      steps: [credited(STEP_2, SYNC_AT, SYNC_AT)],
    });
    expect(ar.lastActivityAt()).toBeUndefined();
  });

  it('neverStarted: выбывший с единственным помеченным завершением — true', () => {
    const ar = restore('abandoned', {
      steps: [credited(STEP_2, SYNC_AT, SYNC_AT)],
    });
    expect(ar.neverStarted()).toBe(true);
  });

  it('neverStarted: помеченный + настоящее завершение — false', () => {
    const ar = restore('abandoned', {
      steps: [credited(STEP_2, SYNC_AT, SYNC_AT), completed(STEP_1, T0, T0)],
    });
    expect(ar.neverStarted()).toBe(false);
  });

  it('view.steps сохраняет completionSource', () => {
    const ar = restore('active', {
      steps: [credited(STEP_2, SYNC_AT, SYNC_AT)],
    });
    expect(ar.view().steps).toEqual([credited(STEP_2, SYNC_AT, SYNC_AT)]);
  });
});

describe('StudentAr.noteLeftGroup', () => {
  it.each(['enrolled', 'active'] as const)(
    'из %s: событие leftGroup с полями записи, статус не меняется',
    (status) => {
      const ar = restore(status);

      expectOk(ar.noteLeftGroup(T1));

      expect(ar.snapshot().status).toBe(status);
      expect(ar.pullEvents()).toEqual([
        StudentEvents.leftGroup.make({
          streamId: STREAM,
          studentId: STUDENT,
          userId: USER,
        }),
      ]);
    },
  );
});
