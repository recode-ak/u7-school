import { describe, expect, it } from 'bun:test';
import type { DomainError, Result } from 'dmg-core';
import { expectErr, expectOk, testUuid } from 'dmg-core/testing';
import { StudentAr, StudentArDef } from './student.ar';
import { StudentEvents } from './student.events';
import {
  closedSession,
  completed,
  DAY,
  input,
  issued,
  MINUTE,
  MODULE,
  openSession,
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
import type { StudentState, StudySession } from './student.state';

// Перенос `a-root.test.ts` (Student) на Ar по Def: бросавшие `throwBadRequest`
// ветки стали `Err` с кодом `STUDENT_*`, события — из `StudentEvents`,
// даты — числа UTC. Расчёты lag/median уехали в DQS (student-progress.dqs.test.ts).

const restore = (
  status: StudentState['status'],
  extra: Partial<StudentState> = {},
) => StudentAr.restore(stored(status, extra));

/** Признак для отметок бездействия: программа не пройдена — пороги действуют. */
const LEARNING = { awaitsOutcome: false };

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

/** Статусы, кроме `requested`: из них одобрение и отклонение заявки — отказ. */
const NOT_PENDING = [
  'enrolled',
  'active',
  'abandoned',
  'advanced',
  'not_advanced',
  'unfinished',
  'declined',
] as const;

describe('StudentAr.request (заявка в идущий поток)', () => {
  it('запись requested: шагов нет, currentStepId = первый шаг, enrolledAt = момент подачи, version 0', () => {
    const ar = expectOk(StudentAr.request(input, T0));
    expect(ar.snapshot()).toEqual({
      uuid: STUDENT,
      streamId: STREAM,
      userId: USER,
      enrolledAt: T0,
      status: 'requested',
      currentStepId: STEP_1,
      steps: [],
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  it('единственное событие requested (не enrolled)', () => {
    const ar = expectOk(StudentAr.request(input, T0));
    expect(ar.pullEvents()).toEqual([
      StudentEvents.requested.make({
        studentId: STUDENT,
        userId: USER,
        streamId: STREAM,
      }),
    ]);
  });
});

describe('StudentAr.approve (одобрение заявки)', () => {
  it('requested → active: один выданный шаг — переданный первый (не записанный в заявку), activeSince = at, notices пусты', () => {
    const ar = restore('requested', { currentStepId: STEP_1 });
    expectOk(ar.approve(STEP_2, MODULE, T1));
    const snapshot = ar.snapshot();
    expect(snapshot.status).toBe('active');
    expect(snapshot.currentStepId).toBe(STEP_2);
    expect(snapshot.steps).toEqual([issued(STEP_2, T1)]);
    expect(snapshot.activeSince).toBe(T1);
    expect(snapshot.notices ?? []).toEqual([]);
    expect(snapshot.updatedAt).toBe(T1);
  });

  it('enrolledAt остаётся моментом подачи заявки', () => {
    const ar = restore('requested');
    expectOk(ar.approve(STEP_2, MODULE, T0 + 10 * DAY));
    expect(ar.snapshot().enrolledAt).toBe(T0);
  });

  it('событие requestApproved с moduleId; enrolled не публикуется', () => {
    const ar = restore('requested');
    expectOk(ar.approve(STEP_1, MODULE, T1));
    expect(ar.pullEvents()).toEqual([
      StudentEvents.requestApproved.make({
        studentId: STUDENT,
        userId: USER,
        streamId: STREAM,
        moduleId: MODULE,
      }),
    ]);
  });

  it('бездействие отсчитывается от одобрения, а не от подачи: inactiveDays(approve + 5 дней) = 5, хотя enrolledAt на 10 дней раньше', () => {
    const approvedAt = T0 + 10 * DAY;
    const ar = restore('requested');
    expectOk(ar.approve(STEP_1, MODULE, approvedAt));
    expect(ar.inactiveDays(approvedAt + 5 * DAY)).toBe(5);
  });

  it.each([...NOT_PENDING])(
    'из %s — STUDENT_REQUEST_NOT_PENDING, состояние и события не меняются',
    (status) => {
      const ar = restore(status);
      const error = expectErr(
        ar.approve(STEP_2, MODULE, T1),
        'STUDENT_REQUEST_NOT_PENDING',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('StudentAr.decline (отклонение заявки)', () => {
  const REASON = 'Нет мест в группе';

  it('requested → declined, шагов нет, activeSince не ставится', () => {
    const ar = restore('requested');
    expectOk(ar.decline(REASON, T1));
    const snapshot = ar.snapshot();
    expect(snapshot.status).toBe('declined');
    expect(snapshot.declineReason).toBe(REASON);
    expect(snapshot.steps).toEqual([]);
    expect(snapshot.activeSince).toBeUndefined();
    expect(snapshot.updatedAt).toBe(T1);
  });

  it('единственное событие requestDeclined — с причиной отказа', () => {
    const ar = restore('requested');
    expectOk(ar.decline(REASON, T1));
    expect(ar.pullEvents()).toEqual([
      StudentEvents.requestDeclined.make({
        studentId: STUDENT,
        userId: USER,
        streamId: STREAM,
        reason: REASON,
      }),
    ]);
  });

  it('причина ставится только при отклонении: у заявки и одобренной записи declineReason нет', () => {
    expect(restore('requested').snapshot().declineReason).toBeUndefined();
    const ar = restore('requested');
    expectOk(ar.approve(STEP_2, MODULE, T1));
    expect(ar.snapshot().declineReason).toBeUndefined();
  });

  it.each([...NOT_PENDING])(
    'из %s — STUDENT_REQUEST_NOT_PENDING, состояние и события не меняются',
    (status) => {
      const ar = restore(status);
      const error = expectErr(
        ar.decline(REASON, T1),
        'STUDENT_REQUEST_NOT_PENDING',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('StudentAr — заявка и отклонённая не учатся', () => {
  const NOT_STUDYING = ['requested', 'declined'] as const;
  const OUTCOME_LIST = ['advanced', 'not_advanced', 'unfinished'] as const;

  it.each([...NOT_STUDYING])(
    '%s: activate — STUDENT_NOT_ENROLLED, состояние не меняется',
    (status) => {
      const ar = restore(status);
      expectErr(ar.activate(T1), 'STUDENT_NOT_ENROLLED');
      expect(ar.snapshot()).toEqual(stored(status));
    },
  );

  it.each([...NOT_STUDYING])(
    '%s: drop и markAbandoned — STUDENT_NOT_STUDYING, события нет',
    (status) => {
      const ar = restore(status);
      expectErr(ar.drop(T1), 'STUDENT_NOT_STUDYING');
      expectErr(ar.markAbandoned('by_mentor', T1), 'STUDENT_NOT_STUDYING');
      expect(ar.pullEvents()).toEqual([]);
      expect(ar.snapshot()).toEqual(stored(status));
    },
  );

  it.each(
    NOT_STUDYING.flatMap((status) =>
      OUTCOME_LIST.map((outcome) => [status, outcome] as const),
    ),
  )('%s: complete(%s) — STUDENT_NOT_COMPLETABLE', (status, outcome) => {
    const ar = restore(status);
    const error = expectErr(
      ar.complete(outcome, MODULE, T1),
      'STUDENT_NOT_COMPLETABLE',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.pullEvents()).toEqual([]);
    expect(ar.snapshot().status).toBe(status);
  });

  it.each([...NOT_STUDYING])(
    '%s: startSession и completeStep — STUDENT_STUDY_CLOSED',
    (status) => {
      const ar = restore(status, { steps: [issued(STEP_1, T0)] });
      expectErr(ar.startSession(T1), 'STUDENT_STUDY_CLOSED');
      expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STUDY_CLOSED');
      expect(ar.snapshot()).toEqual(
        stored(status, { steps: [issued(STEP_1, T0)] }),
      );
    },
  );

  it.each([...NOT_STUDYING])(
    '%s: needsInactivityNotice — false через любое число дней',
    (status) => {
      const ar = restore(status);
      for (const days of [5, 7, 30, 365]) {
        expect(ar.needsInactivityNotice(T0 + days * DAY, LEARNING)).toBe(false);
      }
    },
  );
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

/** Событие смены итога `from` → `to` записи `STUDENT`. */
const changed = (
  from: (typeof OUTCOMES)[number],
  to: (typeof OUTCOMES)[number],
) =>
  StudentEvents.outcomeChanged.make({
    studentId: STUDENT,
    userId: USER,
    streamId: STREAM,
    moduleId: MODULE,
    outcome: to,
    previousOutcome: from,
  });

describe('StudentAr.reinstate (возврат выбывшего)', () => {
  const CAUSES = [
    ['self', 'voluntary'],
    ['mentor', 'inactivity'],
    ['mentor', 'by_mentor'],
  ] as const satisfies readonly (readonly [
    'self' | 'mentor',
    NonNullable<StudentState['abandonDetails']>['cause'],
  ])[];
  const AT = T0 + 20 * DAY;
  const left = (extra: Partial<StudentState> = {}) =>
    restore('abandoned', {
      abandonDetails: { who: 'mentor', cause: 'by_mentor' },
      currentStepId: STEP_2,
      steps: [completed(STEP_1, T0, T0 + DAY), issued(STEP_2, T0 + DAY)],
      notices: [{ kind: 'inactivity_warn_student', sentAt: T0 + 5 * DAY }],
      ...extra,
    });

  it.each(CAUSES)(
    'из abandoned (%s, %s) → active: причина ухода снята, notices пусты, activeSince = at, шаги и текущий шаг прежние',
    (who, cause) => {
      const ar = left({
        abandonDetails: { who, cause } as StudentState['abandonDetails'],
      });
      expectOk(ar.reinstate(STEP_2, AT));
      const snapshot = ar.snapshot();
      expect(snapshot.status).toBe('active');
      expect(snapshot.abandonDetails).toBeUndefined();
      expect(snapshot.notices).toEqual([]);
      expect(snapshot.activeSince).toBe(AT);
      expect(snapshot.currentStepId).toBe(STEP_2);
      expect(snapshot.steps).toEqual([
        completed(STEP_1, T0, T0 + DAY),
        issued(STEP_2, T0 + DAY),
      ]);
      expect(snapshot.updatedAt).toBe(AT);
    },
  );

  it('единственное событие reinstated с идентификаторами записи', () => {
    const ar = left();
    expectOk(ar.reinstate(STEP_2, AT));
    expect(ar.pullEvents()).toEqual([
      StudentEvents.reinstated.make({
        studentId: STUDENT,
        userId: USER,
        streamId: STREAM,
      }),
    ]);
  });

  it('возвращённая запись снова в процессе: isInProgress, не терминальна', () => {
    const ar = left();
    expectOk(ar.reinstate(STEP_2, AT));
    expect(ar.isInProgress()).toBe(true);
    expect(ar.isTerminal()).toBe(false);
  });

  it('шага возобновления нет в steps — выдан в at и стал текущим; прежние записи на месте', () => {
    const ar = left({ currentStepId: STEP_1 });
    expectOk(ar.reinstate(STEP_3, AT));
    const snapshot = ar.snapshot();
    expect(snapshot.currentStepId).toBe(STEP_3);
    expect(snapshot.steps).toEqual([
      completed(STEP_1, T0, T0 + DAY),
      issued(STEP_2, T0 + DAY),
      issued(STEP_3, AT),
    ]);
  });

  it('записей шагов нет совсем — выдан шаг возобновления', () => {
    const ar = left({ steps: [], currentStepId: STEP_1 });
    expectOk(ar.reinstate(STEP_1, AT));
    const snapshot = ar.snapshot();
    expect(snapshot.currentStepId).toBe(STEP_1);
    expect(snapshot.steps).toEqual([issued(STEP_1, AT)]);
  });

  it('открытое занятие (порча данных) закрыто record_closed в at, событие занятия не публикуется', () => {
    const ar = left({ studySessions: [openSession(T0)] });
    expectOk(ar.reinstate(STEP_2, T1));
    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: T0, endedAt: T1, closedBy: 'record_closed' },
    ]);
    expect(ar.pullEvents().map((e) => e.name)).toEqual([
      'stream.student.reinstated',
    ]);
  });

  it('закрытые занятия не тронуты', () => {
    const studySessions = [closedSession(T0, min(5), 'self')];
    const ar = left({ studySessions });
    expectOk(ar.reinstate(STEP_2, AT));
    expect(sessionsOf(ar)).toEqual(studySessions);
  });

  it.each([
    'enrolled',
    'active',
    'advanced',
    'not_advanced',
    'unfinished',
    'requested',
    'declined',
  ] as const)(
    'из %s — STUDENT_NOT_ABANDONED, состояние и события не меняются',
    (status) => {
      const ar = restore(status);
      const error = expectErr(
        ar.reinstate(STEP_2, AT),
        'STUDENT_NOT_ABANDONED',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(stored(status));
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('повторный возврат — STUDENT_NOT_ABANDONED', () => {
    const ar = left();
    expectOk(ar.reinstate(STEP_2, AT));
    ar.pullEvents();
    expectErr(ar.reinstate(STEP_2, AT + DAY), 'STUDENT_NOT_ABANDONED');
    expect(ar.pullEvents()).toEqual([]);
  });

  describe('бездействие от возврата', () => {
    const lastStepAt = T0 + DAY;
    const returned = () => {
      const ar = left();
      expectOk(ar.reinstate(STEP_2, AT));
      return ar;
    };

    it('inactiveDays(at + 5 дней) = 5, хотя последний шаг был 19 дней назад', () => {
      expect(returned().inactiveDays(AT + 5 * DAY)).toBe(5);
      expect(AT - lastStepAt).toBeGreaterThan(15 * DAY);
    });

    it('needsInactivityNotice: в день возврата и на 4-й день — false, на 5-й — true', () => {
      const ar = returned();
      expect(ar.needsInactivityNotice(AT, LEARNING)).toBe(false);
      expect(ar.needsInactivityNotice(AT + 4 * DAY, LEARNING)).toBe(false);
      expect(ar.needsInactivityNotice(AT + 5 * DAY, LEARNING)).toBe(true);
    });
  });

  describe('idleSince', () => {
    it('шаг позднее activeSince — момент шага', () => {
      const ar = restore('active', {
        steps: [completed(STEP_1, T0, T0 + 8 * DAY)],
        activeSince: T0 + 2 * DAY,
      });
      expect(ar.idleSince()).toBe(T0 + 8 * DAY);
    });

    it('activeSince позднее шага — activeSince', () => {
      const ar = restore('active', {
        steps: [completed(STEP_1, T0, T0 + DAY)],
        activeSince: T0 + 9 * DAY,
      });
      expect(ar.idleSince()).toBe(T0 + 9 * DAY);
    });

    it('только activeSince — он; только шаг — шаг', () => {
      expect(restore('active', { activeSince: T0 + DAY }).idleSince()).toBe(
        T0 + DAY,
      );
      expect(
        restore('active', {
          steps: [issued(STEP_1, T0 + 3 * DAY)],
        }).idleSince(),
      ).toBe(T0 + 3 * DAY);
    });

    it('ни шагов, ни activeSince — undefined', () => {
      expect(restore('active').idleSince()).toBeUndefined();
    });
  });

  describe('повторный уход и возврат', () => {
    it('markAbandoned снова ставит abandonDetails, повторный reinstate проходит, activeSince обновлён', () => {
      const ar = left();
      expectOk(ar.reinstate(STEP_2, AT));
      expectOk(ar.markAbandoned('inactivity', AT + DAY));
      expect(ar.snapshot().status).toBe('abandoned');
      expect(ar.snapshot().abandonDetails).toEqual({
        who: 'mentor',
        cause: 'inactivity',
      });
      const again = AT + 9 * DAY;
      expectOk(ar.reinstate(STEP_2, again));
      expect(ar.snapshot().status).toBe('active');
      expect(ar.snapshot().abandonDetails).toBeUndefined();
      expect(ar.snapshot().activeSince).toBe(again);
    });
  });

  describe('закрытое занятие не возобновляется', () => {
    const afterReturn = (activeSince: number) =>
      restore('active', {
        studySessions: [autoClosed()],
        activeSince,
      });

    it('занятие, закрытое по таймеру до activeSince, внутри окна 3 часов — STUDENT_NOTHING_TO_RETURN', () => {
      const ar = afterReturn(LAST + MINUTE);
      expectErr(ar.returnSession(CLOSE_AT), 'STUDENT_NOTHING_TO_RETURN');
    });

    it('занятие закончилось ровно в activeSince — тоже не возвращается', () => {
      const ar = afterReturn(LAST);
      expectErr(ar.returnSession(CLOSE_AT), 'STUDENT_NOTHING_TO_RETURN');
    });

    it('view: returnableUntil нет, итог last остаётся', () => {
      const session = afterReturn(LAST + MINUTE).viewAt(CLOSE_AT).session;
      expect('returnableUntil' in session).toBe(false);
      expect(session.last).toMatchObject({
        closedBy: 'timeout',
        endedAt: LAST,
      });
    });

    it('занятие, закрытое после activeSince, возвращается как раньше', () => {
      const ar = afterReturn(LAST - MINUTE);
      expectOk(ar.returnSession(CLOSE_AT));
      expect(ar.viewAt(CLOSE_AT).session.open).toBeDefined();
      expect(
        afterReturn(LAST - MINUTE).viewAt(CLOSE_AT).session.returnableUntil,
      ).toBe(RETURN_UNTIL);
    });
  });
});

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
    'смена исхода %s → %s — Ok, статус новый, вместо completed — outcomeChanged с прежним исходом',
    (from, to) => {
      const ar = restore(from, { completedAt: T0 });
      expectOk(ar.complete(to, MODULE, T1));
      expect(ar.snapshot().status).toBe(to);
      expect(ar.pullEvents()).toEqual([changed(from, to)]);
    },
  );

  it.each([
    ['advanced', 'wants_next', 'not_advanced'],
    ['advanced', 'wants_repeat', 'unfinished'],
    ['not_advanced', 'wants_repeat', 'advanced'],
  ] as const)(
    'смена исхода %s при выборе %s → %s: выбор сброшен — outcomeChanged, затем nextPreferenceChosen(undecided)',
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
        changed(from, to),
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

  it('смена исхода при невыбранном «что дальше» — только outcomeChanged, без события выбора', () => {
    const ar = restore('advanced', {
      completedAt: T0,
      completionDetails: { nextPreference: 'undecided' },
    });
    expectOk(ar.complete('unfinished', MODULE, T1));
    expect(ar.pullEvents()).toEqual([changed('advanced', 'unfinished')]);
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

describe('StudentAr.moduleSign', () => {
  it.each([
    ['advanced', 'passed'],
    ['not_advanced', 'not_mastered'],
    ['unfinished', 'unfinished'],
  ] as const)('исход %s — знак %s', (status, sign) => {
    expect(restore(status).moduleSign()).toBe(sign);
  });

  it.each(['enrolled', 'active', 'abandoned'] as const)(
    'без исхода модуля (%s) — знака нет',
    (status) => {
      expect(restore(status).moduleSign()).toBeUndefined();
    },
  );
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
  /** Запись в живом занятии, начатом в `T0` (`T1` — внутри таймера). */
  const inSession = (
    status: StudentState['status'],
    extra: Partial<StudentState> = {},
  ) => restore(status, { studySessions: [openSession(T0)], ...extra });

  it('шаг не выдан — STUDENT_STEP_NOT_ISSUED', () => {
    const ar = inSession('active');
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STEP_NOT_ISSUED');
    expect(ar.snapshot().steps).toEqual([]);
  });

  it('завершает шаг и выдаёт следующий → completed, события нет', () => {
    const ar = inSession('active', { steps: [issued(STEP_1, T0)] });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
    expect(ar.snapshot().steps).toEqual([
      completed(STEP_1, T0, T1),
      issued(STEP_2, T1),
    ]);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('повтор завершённого шага в занятии → already_completed, состояние не меняется, события нет', () => {
    const steps = [completed(STEP_1, T0, T0), issued(STEP_2, T0)];
    const ar = inSession('active', { steps, currentStepId: STEP_2 });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe(
      'already_completed',
    );
    expect(ar.snapshot().steps).toEqual(steps);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('повтор последнего шага → STUDENT_SESSION_REQUIRED (занятие закрыто концом программы), второго programFinished нет', () => {
    const ar = inSession('active', { steps: [issued(STEP_1, T0)] });
    expectOk(ar.completeStep(STEP_1, undefined, T1));
    ar.pullEvents();

    expectErr(
      ar.completeStep(STEP_1, undefined, T1 + 1),
      'STUDENT_SESSION_REQUIRED',
    );
    expect(ar.pullEvents()).toEqual([]);
  });

  it('следующий шаг уже выдан и не завершён — дубль не создаётся, он становится текущим', () => {
    const ar = inSession('active', {
      steps: [issued(STEP_1, T0), issued(STEP_2, T0)],
      currentStepId: STEP_1,
    });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
    expect(ar.snapshot().steps.map((s) => s.stepId)).toEqual([STEP_1, STEP_2]);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
  });

  it('следующий шаг уже завершён — дубль не создаётся, текущий шаг не меняется', () => {
    const ar = inSession('active', {
      steps: [issued(STEP_1, T0), completed(STEP_2, T0, T0)],
      currentStepId: STEP_1,
    });
    expect(expectOk(ar.completeStep(STEP_1, STEP_2, T1))).toBe('completed');
    expect(ar.snapshot().steps.map((s) => s.stepId)).toEqual([STEP_1, STEP_2]);
    expect(ar.snapshot().currentStepId).toBe(STEP_1);
  });

  it('enrolled — запись живая: первый шаг можно завершить', () => {
    const ar = inSession('enrolled', { steps: [issued(STEP_1, T0)] });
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

  it('невыданный шаг неживой записи — STUDENT_STUDY_CLOSED: живость раньше «не выдан» и раньше занятия', () => {
    const ar = restore('abandoned');
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_STUDY_CLOSED');
  });

  it('шаг выдан, но текущий другой — STUDENT_STEP_NOT_CURRENT, состояние и события не меняются', () => {
    const steps = [issued(STEP_1, T0), issued(STEP_2, T0)];
    const ar = inSession('active', { steps, currentStepId: STEP_2 });

    const error = expectErr(
      ar.completeStep(STEP_1, STEP_3, T1),
      'STUDENT_STEP_NOT_CURRENT',
    );

    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(
      stored('active', {
        steps,
        currentStepId: STEP_2,
        studySessions: [openSession(T0)],
      }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StudentAr.completeStep — занятие', () => {
  const stateWith = (extra: Partial<StudentState>) =>
    stored('active', { steps: [issued(STEP_1, T0)], ...extra });

  it.each([
    ['занятий нет', []],
    ['последнее занятие закрыто', [closedSession(T0, T0 + 5 * MINUTE, 'self')]],
    ['занятие открыто, но таймер истёк (Job ещё не закрыл)', [openSession(T0)]],
  ] as const)(
    '%s — STUDENT_SESSION_REQUIRED, запись и события не меняются',
    (_, studySessions) => {
      const ar = StudentAr.restore(
        stateWith({ studySessions: [...studySessions] }),
      );
      const at = T0 + 60 * MINUTE;
      const error = expectErr(
        ar.completeStep(STEP_1, STEP_2, at),
        'STUDENT_SESSION_REQUIRED',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(
        stateWith({ studySessions: [...studySessions] }),
      );
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('занятие проверяется раньше «шаг не выдан»', () => {
    const ar = restore('active');
    expectErr(ar.completeStep(STEP_1, STEP_2, T1), 'STUDENT_SESSION_REQUIRED');
  });

  it('в занятии: lastActionAt = at, remindersSent = 0, занятие остаётся открытым', () => {
    const ar = StudentAr.restore(
      stateWith({
        studySessions: [
          openSession(T0, { lastActionAt: T0 + 10 * MINUTE, remindersSent: 1 }),
        ],
      }),
    );
    const at = T0 + 50 * MINUTE;

    expectOk(ar.completeStep(STEP_1, STEP_2, at));

    expect(ar.snapshot().studySessions).toEqual([
      openSession(T0, { lastActionAt: at, remindersSent: 0 }),
    ]);
  });

  it('последний шаг → finished: новых записей нет, занятие закрыто program_end в at, programFinished и sessionClosed — по одному', () => {
    const ar = StudentAr.restore(
      stateWith({
        steps: [completed(STEP_1, T0, T0 + 5 * MINUTE), issued(STEP_2, T0)],
        currentStepId: STEP_2,
        studySessions: [openSession(T0, { lastActionAt: T0 + 5 * MINUTE })],
      }),
    );
    const at = T0 + 25 * MINUTE;

    expect(expectOk(ar.completeStep(STEP_2, undefined, at))).toBe('finished');

    expect(ar.snapshot().steps).toEqual([
      completed(STEP_1, T0, T0 + 5 * MINUTE),
      completed(STEP_2, T0, at),
    ]);
    expect(ar.snapshot().currentStepId).toBe(STEP_2);
    expect(ar.snapshot().studySessions).toMatchObject([
      { startedAt: T0, endedAt: at, closedBy: 'program_end' },
    ]);
    const ids = { studentId: STUDENT, userId: USER, streamId: STREAM };
    expect(
      ar
        .pullEvents()
        .map((e) => [e.name, e.payload] as const)
        .sort(([a], [b]) => a.localeCompare(b)),
    ).toEqual([
      ['stream.student.programFinished', ids],
      [
        'stream.student.sessionClosed',
        {
          ...ids,
          closedBy: 'program_end',
          startedAt: T0,
          endedAt: at,
          durationMinutes: 25,
          steps: 2,
        },
      ],
    ]);
  });
});

/**
 * Исход × функция агрегата: один источник ожиданий для трёх исходов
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

  it.each([
    ['requested', 'Заявка', 'requested', false],
    ['declined', 'Заявка отклонена', 'declined', true],
  ] as const)(
    '%s («%s»): категория %s, не живая, не зачислена, terminal %j, не пройден, не участник, не выпускник, знаков нет',
    (status, label, category, terminal) => {
      const ar = restore(status);
      expect(StudentArDef.statuses[status].label).toBe(label);
      expect(ar.outcomeCategory()).toBe(category);
      expect(ar.isInProgress()).toBe(false);
      expect(ar.isEnrolled()).toBe(false);
      expect(ar.isTerminal()).toBe(terminal);
      expect(ar.isPassed()).toBe(false);
      expect(ar.isMember()).toBe(false);
      expect(ar.isGraduate()).toBe(false);
      expect(ar.holdsAlumniBasis()).toBe(false);
      expect(ar.neverStarted()).toBe(false);
      expect(ar.outcomeSigns()).toEqual([]);
    },
  );

  it('isRequested: только заявка ждёт решения', () => {
    expect(restore('requested').isRequested()).toBe(true);
    for (const status of [
      'declined',
      'enrolled',
      'active',
      'abandoned',
      'advanced',
      'not_advanced',
      'unfinished',
    ] as const) {
      expect(restore(status).isRequested()).toBe(false);
    }
  });

  it('isMember: запись участника потока — все статусы, кроме заявки и отклонённой', () => {
    for (const status of [
      'enrolled',
      'active',
      'abandoned',
      'advanced',
      'not_advanced',
      'unfinished',
    ] as const) {
      expect(restore(status).isMember()).toBe(true);
    }
  });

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

  it.each([
    ['requested', 'requested'],
    ['declined', 'declined'],
  ] as const)(
    '%s: view().outcome — категория %s без признаков, не inProgress, не enrolled, не passed',
    (status, category) => {
      expect(restore(status).view()).toMatchObject({
        status,
        outcome: { category, signs: [] },
        inProgress: false,
        enrolled: false,
        neverStarted: false,
        passed: false,
      });
    },
  );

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
    expect(ar.needsInactivityNotice(at(5) - 3_600_000, LEARNING)).toBe(false);
    expect(ar.needsInactivityNotice(at(5), LEARNING)).toBe(true);
  });

  it('5 дней без шагов (от enrolledAt): предупреждение студенту, ментору ещё нет', () => {
    const ar = restore('enrolled');
    expectOk(ar.noticeInactivity(at(5), LEARNING));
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
    expectOk(ar.noticeInactivity(at(7), LEARNING));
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
    expectOk(ar.noticeInactivity(at(7), LEARNING));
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
    expect(ar.needsInactivityNotice(at(6), LEARNING)).toBe(false);
    expectOk(ar.noticeInactivity(at(6), LEARNING));
    expect(pull(ar)).toEqual([]);
    expect(ar.needsInactivityNotice(at(7), LEARNING)).toBe(true);
  });

  it('цепочки независимы: после 7 дней — пусто на 8-й, оба повтора на 9-й', () => {
    const ar = restore('active');
    expectOk(ar.noticeInactivity(at(7), LEARNING));
    ar.pullEvents();
    expect(ar.needsInactivityNotice(at(8), LEARNING)).toBe(false);
    expectOk(ar.noticeInactivity(at(9), LEARNING));
    expect(pull(ar).map(([name]) => name)).toEqual([
      StudentEvents.inactivityWarning.name,
      StudentEvents.inactivityRemoveCandidate.name,
    ]);
    // маркер по виду один: запись заменяется, история не копится
    expect(ar.snapshot().notices).toHaveLength(2);
  });

  it('sentAt округляется вниз до минуты (legacy slice(0,16))', () => {
    const ar = restore('enrolled');
    expectOk(ar.noticeInactivity(at(5, 37_000), LEARNING));
    expect(ar.snapshot().notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: at(5) },
    ]);
  });

  it('дрожание расписания: 5 дней минус секунды после минуты не теряет повтор', () => {
    const ar = restore('active', {
      notices: [{ kind: 'inactivity_warn_student', sentAt: at(5, 59_000) }],
    });
    // sentAt записан как есть; сравнение — по целым дням от sentAt
    expect(ar.needsInactivityNotice(at(7, 59_000), LEARNING)).toBe(true);
  });

  it('дни считаются от последней активности по шагам, а не от enrolledAt', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, at(1), at(3))],
    });
    expect(ar.needsInactivityNotice(at(7), LEARNING)).toBe(false); // 4 дня от шага
    expect(ar.needsInactivityNotice(at(8), LEARNING)).toBe(true); // 5 дней
    expectOk(ar.noticeInactivity(at(8), LEARNING));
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
    expect(ar.needsInactivityNotice(at(8), LEARNING)).toBe(false); // 4 дня от выдачи
    expect(ar.needsInactivityNotice(at(9), LEARNING)).toBe(true);
  });

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'студент в статусе %s уведомлений не требует',
    (status) => {
      expect(restore(status).needsInactivityNotice(at(30), LEARNING)).toBe(
        false,
      );
    },
  );

  describe('ждёт итога (spec Р-14): признак по снимку потока даёт `StudentProgressDqs`', () => {
    const awaiting = { awaitsOutcome: true };

    it.each([5, 7])(
      '%d дней тишины: уведомлять нечего — ни студенту, ни ментору',
      (days) => {
        expect(
          restore('active').needsInactivityNotice(at(days), awaiting),
        ).toBe(false);
      },
    );

    it('noticeInactivity — Ok без событий, маркеры не ставятся и выданные не снимаются', () => {
      const earlier = {
        kind: 'inactivity_warn_student' as const,
        sentAt: at(5),
      };
      const ar = restore('active', { notices: [earlier] });

      expectOk(ar.noticeInactivity(at(9), awaiting));

      expect(pull(ar)).toEqual([]);
      expect(ar.snapshot().notices).toEqual([earlier]);
    });
  });

  it('noticeInactivity, когда нечего слать, — Ok без событий и без изменений', () => {
    const ar = restore('active');
    expectOk(ar.noticeInactivity(at(1), LEARNING));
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

// ── Занятие: запись «начал заниматься» (study-time, Ф1) ──
// Время подставное — аргумент `at`; пороги таймера: 60 / 45 / 55 минут, окно возврата 3 часа.

/** Момент через `n` минут после `T0`. */
const min = (n: number) => T0 + n * MINUTE;
const sessionsOf = (ar: StudentAr) => ar.snapshot().studySessions ?? [];
/** Ответ метода Ar в таблице: `Ok` своего вида и свой набор отказов. */
type AnyResult = Result<unknown, DomainError>;
/** Коды отказов четырёх методов занятия. */
type SessionErrorCode =
  | 'STUDENT_STUDY_CLOSED'
  | 'STUDENT_SESSION_NOT_OPEN'
  | 'STUDENT_NOTHING_TO_RETURN'
  | 'STUDENT_RETURN_EXPIRED'
  | 'STUDENT_STREAM_NOT_STARTED'
  | 'STUDENT_SESSION_SUPERSEDED';
/** Ответ метода Ar в таблице закрытой записи: `Ok` своего вида, отказы — коды выше. */
type ClosedResult = Result<
  unknown,
  { [K in SessionErrorCode]: DomainError<K, 'conflict'> }[SessionErrorCode]
>;
const eventsOf = (ar: StudentAr) =>
  ar.pullEvents().map((e) => [e.name, e.payload] as const);
const IDS = { studentId: STUDENT, userId: USER, streamId: STREAM };
/** Последнее действие занятия и производные моменты автозакрытия. */
const LAST = min(10);
const CLOSE_AT = LAST + 60 * MINUTE;
const RETURN_UNTIL = CLOSE_AT + 180 * MINUTE;
const autoClosed = (extra: Partial<StudySession> = {}) =>
  closedSession(T0, LAST, 'timeout', { lastActionAt: LAST, ...extra });

describe('StudentAr.startSession', () => {
  it('зачислен, поток не начался → STREAM_NOT_STARTED, занятия нет', () => {
    const ar = restore('enrolled');
    expectErr(ar.startSession(T1), 'STUDENT_STREAM_NOT_STARTED');
    expect(sessionsOf(ar)).toEqual([]);
  });

  it('учится → новое занятие (reused: false): открыто в at, таймер 60 минут, события нет', () => {
    const ar = restore('active');
    expect(expectOk(ar.startSession(T1))).toEqual({
      startedAt: T1,
      reused: false,
    });

    const list = sessionsOf(ar);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      startedAt: T1,
      lastActionAt: T1,
      idleMinutes: 60,
    });
    expect(list[0]?.endedAt).toBeUndefined();
    expect(list[0]?.closedBy).toBeUndefined();
    expect(ar.pullEvents()).toEqual([]);
  });

  it('при открытом занятии → reused: то же занятие, таймер и отметки напоминаний сброшены', () => {
    const ar = restore('active', {
      studySessions: [
        openSession(T0, { lastActionAt: min(10), remindersSent: 1 }),
      ],
    });

    expect(expectOk(ar.startSession(min(30)))).toEqual({
      startedAt: T0,
      reused: true,
    });

    const list = sessionsOf(ar);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ startedAt: T0, lastActionAt: min(30) });
    expect(list[0]?.remindersSent ?? 0).toBe(0);
  });

  it('при открытом с истёкшим таймером: старое закрыто timeout (endedAt = lastActionAt) без события, новое открыто', () => {
    const ar = restore('active', {
      studySessions: [openSession(T0, { lastActionAt: min(10) })],
    });

    expect(expectOk(ar.startSession(min(70)))).toEqual({
      startedAt: min(70),
      reused: false,
    });

    const [old, fresh] = sessionsOf(ar);
    expect(sessionsOf(ar)).toHaveLength(2);
    expect(old).toMatchObject({
      startedAt: T0,
      endedAt: min(10),
      closedBy: 'timeout',
    });
    expect(fresh).toMatchObject({ startedAt: min(70), lastActionAt: min(70) });
    expect(fresh?.endedAt).toBeUndefined();
    expect(ar.pullEvents()).toEqual([]);
  });

  it('граница таймера: за миллисекунду до истечения занятие живое → reused', () => {
    const ar = restore('active', { studySessions: [openSession(T0)] });
    expect(expectOk(ar.startSession(min(60) - 1))).toEqual({
      startedAt: T0,
      reused: true,
    });
    expect(sessionsOf(ar)).toHaveLength(1);
  });

  it('открытое занятие не больше одного при любой последовательности действий', () => {
    const ar = restore('active');
    const open = () => sessionsOf(ar).filter((s) => s.endedAt === undefined);
    const steps = [
      () => ar.startSession(min(0)),
      () => ar.startSession(min(5)),
      () => ar.startSession(min(90)),
      () => ar.returnSession(min(91)),
      () => ar.endSession(min(95)),
      () => ar.startSession(min(100)),
      () => ar.continueSession(min(101)),
    ];
    for (const step of steps) {
      step();
      expect(open().length).toBeLessThanOrEqual(1);
    }
    expect(open()).toHaveLength(1);
  });
});

describe('StudentAr — занятие в закрытой записи', () => {
  // Живость — одна проверка `isInProgress()` на все закрытые статусы:
  // достаточно одного. Занятие подобрано так, чтобы без отказа был бы Ok.
  const cases: [string, StudySession[], (ar: StudentAr) => ClosedResult][] = [
    ['startSession', [], (ar) => ar.startSession(T1)],
    ['continueSession', [openSession(T0)], (ar) => ar.continueSession(T1)],
    ['endSession', [openSession(T0)], (ar) => ar.endSession(T1)],
    ['returnSession', [autoClosed()], (ar) => ar.returnSession(CLOSE_AT)],
  ];

  it.each(cases)(
    '%s — STUDENT_STUDY_CLOSED, запись и события не меняются',
    (_, studySessions, call) => {
      const ar = restore('abandoned', { studySessions: [...studySessions] });

      const error = expectErr(call(ar), 'STUDENT_STUDY_CLOSED');

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(
        stored('abandoned', { studySessions: [...studySessions] }),
      );
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  describe('открытое занятие у закрытой записи (порча данных)', () => {
    const corrupt = () =>
      restore('abandoned', { studySessions: [openSession(T0)] });

    it('tickSession после истечения таймера ничего не меняет и событий не публикует', () => {
      const ar = corrupt();

      expect(ar.needsSessionTick(min(60))).toBe(false);
      expectOk(ar.tickSession(min(60)));

      expect(ar.snapshot()).toEqual(
        stored('abandoned', { studySessions: [openSession(T0)] }),
      );
      expect(ar.pullEvents()).toEqual([]);
    });

    it('view().session — без open и returnableUntil', () => {
      const view = corrupt().view().session;

      expect('open' in view).toBe(false);
      expect('returnableUntil' in view).toBe(false);
    });
  });
});

describe('StudentAr.endSession', () => {
  it('закрывает занятие самим студентом: итог со шагами внутри занятия, событие sessionClosed', () => {
    const [s1, s2, s3] = [testUuid(1), testUuid(2), testUuid(3)];
    const ar = restore('active', {
      steps: [
        completed(s1, T0, min(1)), // до начала занятия — не в итоге
        completed(s2, T0, min(5)),
        completed(s3, T0, min(20)),
        credited(STEP_3, min(10), min(10)), // зачтён синхронизацией — не в итоге
      ],
      studySessions: [openSession(min(2), { lastActionAt: min(20) })],
    });
    const at = min(37) + 30_000;

    const summary = expectOk(ar.endSession(at));

    expect(summary).toEqual({
      startedAt: min(2),
      endedAt: at,
      durationMinutes: 35,
      steps: 2,
    });
    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: min(2), endedAt: at, closedBy: 'self' },
    ]);
    expect(eventsOf(ar)).toEqual([
      [
        'stream.student.sessionClosed',
        {
          ...IDS,
          closedBy: 'self',
          startedAt: min(2),
          endedAt: at,
          durationMinutes: 35,
          steps: 2,
        },
      ],
    ]);
  });

  it.each([
    ['занятий нет', []],
    ['последнее занятие закрыто', [closedSession(T0, min(5), 'self')]],
    ['занятие открыто, но таймер истёк', [openSession(T0)]],
  ] as const)(
    '%s — STUDENT_SESSION_NOT_OPEN, запись и события не меняются',
    (_, studySessions) => {
      const ar = restore('active', { studySessions: [...studySessions] });

      const error = expectErr(
        ar.endSession(min(60)),
        'STUDENT_SESSION_NOT_OPEN',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(
        stored('active', { studySessions: [...studySessions] }),
      );
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

// Автосмена занятия: начало или возврат занятия в другом потоке человека
// закрывает это (SessionSwitchDcs). Закрытие — как «Закончить»: closedBy self.
describe('StudentAr.endSessionOnSwitch', () => {
  it('живое занятие закрыто самим студентом в at: sessionClosed, ответ — итог как у endSession', () => {
    const sessions = [openSession(min(2), { lastActionAt: min(20) })];
    const at = min(37) + 30_000;
    const reference = restore('active', { studySessions: [...sessions] });
    const expected = expectOk(reference.endSession(at));
    const ar = restore('active', { studySessions: [...sessions] });

    const summary = expectOk(ar.endSessionOnSwitch(at));

    expect(summary).toEqual(expected);
    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: min(2), endedAt: at, closedBy: 'self' },
    ]);
    expect(eventsOf(ar)).toEqual([
      [
        'stream.student.sessionClosed',
        { ...IDS, closedBy: 'self', ...expected },
      ],
    ]);
  });

  it('открытое с истёкшим таймером закрыто по таймеру (endedAt = lastActionAt), без события, ответ undefined', () => {
    const ar = restore('active', {
      studySessions: [openSession(T0, { lastActionAt: min(10) })],
    });

    expect(expectOk(ar.endSessionOnSwitch(min(70)))).toBeUndefined();

    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: T0, endedAt: min(10), closedBy: 'timeout' },
    ]);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('открытого занятия нет — запись не меняется, undefined', () => {
    const ar = restore('active', {
      studySessions: [closedSession(T0, min(5), 'self')],
    });

    expect(expectOk(ar.endSessionOnSwitch(min(30)))).toBeUndefined();

    expect(ar.snapshot()).toEqual(
      stored('active', { studySessions: [closedSession(T0, min(5), 'self')] }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });

  it('запись закрыта (abandoned) — без изменений, undefined', () => {
    const sessions = [openSession(T0)];
    const ar = restore('abandoned', { studySessions: [...sessions] });

    expect(expectOk(ar.endSessionOnSwitch(min(5)))).toBeUndefined();

    expect(ar.snapshot()).toEqual(
      stored('abandoned', { studySessions: [...sessions] }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StudentAr.tickSession', () => {
  it('таймер 60 минут: тишина на 39-й, напоминания на 40-й и 50-й, закрытие timeout на 60-й', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, LAST)],
      studySessions: [openSession(T0, { lastActionAt: LAST })],
    });
    /** Прогон в момент «idle минут после последнего действия»: нужен ли тик и что опубликовано. */
    const tick = (idle: number) => {
      const at = LAST + idle * MINUTE;
      const needed = ar.needsSessionTick(at);
      expectOk(ar.tickSession(at));
      return [needed, eventsOf(ar)] as const;
    };
    const reminder = (minutesLeft: number) =>
      ['stream.student.sessionReminder', { ...IDS, minutesLeft }] as const;

    expect(tick(39)).toEqual([false, []]);
    expect(tick(40)).toEqual([true, [reminder(20)]]);
    expect(sessionsOf(ar)[0]?.remindersSent).toBe(1);
    expect(tick(41)).toEqual([false, []]);
    expect(tick(50)).toEqual([true, [reminder(10)]]);
    expect(sessionsOf(ar)[0]?.remindersSent).toBe(2);
    expect(tick(60)).toEqual([
      true,
      [
        [
          'stream.student.sessionTimedOut',
          {
            ...IDS,
            startedAt: T0,
            endedAt: LAST,
            durationMinutes: 10,
            steps: 1,
            idleMinutes: 60,
            returnableUntil: RETURN_UNTIL,
            returnWindowMinutes: 180,
          },
        ],
      ],
    ]);
    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: T0, endedAt: LAST, closedBy: 'timeout' },
    ]);
    expect(ar.needsSessionTick(LAST + 120 * MINUTE)).toBe(false);
  });

  it.each([
    // [минут без действий, напоминаний уже отправлено, минут до конца в событии, отправлено после]
    [55, 0, 10, 2],
    [55, 1, 10, 2],
    [45, 1, undefined, 1],
    [58, 2, undefined, 2],
  ] as const)(
    'без действий %i мин, отправлено %i: событие {minutesLeft: %s}, отметка → %i (не больше одного события за прогон)',
    (idle, sentBefore, minutesLeft, sentAfter) => {
      const ar = restore('active', {
        studySessions: [openSession(T0, { remindersSent: sentBefore })],
      });

      expectOk(ar.tickSession(T0 + idle * MINUTE));

      expect(eventsOf(ar)).toEqual(
        minutesLeft === undefined
          ? []
          : [['stream.student.sessionReminder', { ...IDS, minutesLeft }]],
      );
      expect(sessionsOf(ar)[0]?.remindersSent ?? 0).toBe(sentAfter);
      expect(sessionsOf(ar)[0]?.endedAt).toBeUndefined();
    },
  );

  it('без действий 130 мин при пропуске порогов — только закрытие, endedAt = lastActionAt', () => {
    const ar = restore('active', { studySessions: [openSession(T0)] });

    expectOk(ar.tickSession(T0 + 130 * MINUTE));

    expect(eventsOf(ar).map(([name]) => name)).toEqual([
      'stream.student.sessionTimedOut',
    ]);
    expect(sessionsOf(ar)).toMatchObject([
      { endedAt: T0, closedBy: 'timeout' },
    ]);
  });

  it('пороги считаются от снимка idleMinutes занятия: 30 минут → напоминания на 10-й и 20-й, закрытие на 30-й', () => {
    const ar = restore('active', {
      studySessions: [openSession(T0, { idleMinutes: 30 })],
    });
    const names = (idle: number) => {
      expectOk(ar.tickSession(T0 + idle * MINUTE));
      return eventsOf(ar).map(([name, payload]) => [
        name,
        (payload as { minutesLeft?: number }).minutesLeft,
      ]);
    };

    expect(names(9)).toEqual([]);
    expect(names(10)).toEqual([['stream.student.sessionReminder', 20]]);
    expect(names(20)).toEqual([['stream.student.sessionReminder', 10]]);
    expect(names(30)).toEqual([['stream.student.sessionTimedOut', undefined]]);
  });

  it.each([
    ['занятий нет (старая запись)', []],
    ['занятие закрыто', [closedSession(T0, min(5), 'self')]],
  ] as const)('%s — тика не нужно, запись не меняется', (_, studySessions) => {
    const ar = restore('active', { studySessions: [...studySessions] });

    expect(ar.needsSessionTick(min(500))).toBe(false);
    expectOk(ar.tickSession(min(500)));

    expect(ar.snapshot()).toEqual(
      stored('active', { studySessions: [...studySessions] }),
    );
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('StudentAr.continueSession', () => {
  it('сбрасывает lastActionAt и remindersSent; занятие остаётся открытым, события нет', () => {
    const ar = restore('active', {
      studySessions: [
        openSession(T0, { lastActionAt: min(10), remindersSent: 2 }),
      ],
    });

    expectOk(ar.continueSession(min(58)));

    expect(sessionsOf(ar)).toEqual([
      openSession(T0, { lastActionAt: min(58), remindersSent: 0 }),
    ]);
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each([
    ['занятий нет', []],
    ['последнее занятие закрыто', [closedSession(T0, min(5), 'self')]],
    ['занятие открыто, но таймер истёк', [openSession(T0)]],
  ] as const)(
    '%s — STUDENT_SESSION_NOT_OPEN, запись не меняется',
    (_, studySessions) => {
      const ar = restore('active', { studySessions: [...studySessions] });

      expectErr(ar.continueSession(min(60)), 'STUDENT_SESSION_NOT_OPEN');

      expect(ar.snapshot()).toEqual(
        stored('active', { studySessions: [...studySessions] }),
      );
    },
  );
});

describe('StudentAr.returnSession', () => {
  const withAutoClosed = () =>
    restore('active', { studySessions: [autoClosed({ remindersSent: 2 })] });

  it('сразу после автозакрытия: то же занятие снова открыто, returned, таймер заново, события нет', () => {
    const ar = withAutoClosed();

    expectOk(ar.returnSession(CLOSE_AT));

    const list = sessionsOf(ar);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      startedAt: T0,
      lastActionAt: CLOSE_AT,
      returned: true,
    });
    expect(list[0]?.endedAt).toBeUndefined();
    expect(list[0]?.closedBy).toBeUndefined();
    expect(list[0]?.remindersSent ?? 0).toBe(0);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('окно возврата — 3 часа от автозакрытия: на границе ок, на миллисекунду позже — STUDENT_RETURN_EXPIRED', () => {
    expectOk(withAutoClosed().returnSession(RETURN_UNTIL));

    const late = withAutoClosed();
    const error = expectErr(
      late.returnSession(RETURN_UNTIL + 1),
      'STUDENT_RETURN_EXPIRED',
    );
    expect(error.kind).toBe('conflict');
    expect(late.snapshot()).toEqual(
      stored('active', { studySessions: [autoClosed({ remindersSent: 2 })] }),
    );
  });

  it.each([
    ['self', 'self'],
    ['program_end', 'program_end'],
    ['record_closed', 'record_closed'],
    ['reconstructed', 'reconstructed'],
  ] as const)(
    'занятие закрыто не таймером (%s) — STUDENT_NOTHING_TO_RETURN',
    (_, closedBy) => {
      const ar = restore('active', {
        studySessions: [closedSession(T0, min(5), closedBy)],
      });
      expectErr(ar.returnSession(min(6)), 'STUDENT_NOTHING_TO_RETURN');
    },
  );

  it('занятий нет — STUDENT_NOTHING_TO_RETURN', () => {
    expectErr(restore('active').returnSession(T1), 'STUDENT_NOTHING_TO_RETURN');
  });

  it('значимо только последнее занятие: прежнее автозакрытое, а последнее закрыто вручную — нечего возвращать', () => {
    const ar = restore('active', {
      studySessions: [autoClosed(), closedSession(min(300), min(310), 'self')],
    });
    expectErr(ar.returnSession(min(311)), 'STUDENT_NOTHING_TO_RETURN');
  });

  it('есть новое открытое занятие — STUDENT_SESSION_SUPERSEDED, запись не меняется', () => {
    const studySessions = [autoClosed(), openSession(CLOSE_AT + MINUTE)];
    const ar = restore('active', { studySessions });

    const error = expectErr(
      ar.returnSession(CLOSE_AT + 2 * MINUTE),
      'STUDENT_SESSION_SUPERSEDED',
    );

    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(stored('active', { studySessions }));
  });

  it('возвращённое и снова закрытое по таймеру — снова возвращаемо, returned остаётся true', () => {
    const ar = withAutoClosed();
    expectOk(ar.returnSession(CLOSE_AT));
    const closedAgain = CLOSE_AT + 60 * MINUTE;

    expectOk(ar.tickSession(closedAgain));
    expect(sessionsOf(ar)).toMatchObject([
      { endedAt: CLOSE_AT, closedBy: 'timeout', returned: true },
    ]);

    expectOk(ar.returnSession(closedAgain + 180 * MINUTE));
    expect(sessionsOf(ar)[0]).toMatchObject({ returned: true });
    expect(sessionsOf(ar)[0]?.endedAt).toBeUndefined();
  });

  it('повторное «Вернуть» после возврата — Ok без изменений: запись, версия и события те же', () => {
    const ar = withAutoClosed();
    expectOk(ar.returnSession(CLOSE_AT));
    const before = ar.snapshot();

    expect(expectOk(ar.returnSession(CLOSE_AT + MINUTE))).toEqual({
      idleMinutes: 60,
    });

    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  describe('открытое с истёкшим таймером (Job ещё не закрыл) — как закрытое по таймеру в lastActionAt', () => {
    const expiredOpen = () =>
      restore('active', {
        studySessions: [
          openSession(T0, { lastActionAt: LAST, remindersSent: 2 }),
        ],
      });

    it('в окне — то же занятие возвращено: returned, таймер заново, напоминания сброшены, события нет', () => {
      const ar = expiredOpen();

      expect(expectOk(ar.returnSession(CLOSE_AT + MINUTE))).toEqual({
        idleMinutes: 60,
      });

      expect(sessionsOf(ar)).toEqual([
        openSession(T0, {
          lastActionAt: CLOSE_AT + MINUTE,
          returned: true,
          remindersSent: 0,
        }),
      ]);
      expect(ar.pullEvents()).toEqual([]);
    });

    it('окно — 3 часа от lastActionAt + таймер: на границе ок, на миллисекунду позже — STUDENT_RETURN_EXPIRED, запись не меняется', () => {
      expectOk(expiredOpen().returnSession(RETURN_UNTIL));

      const late = expiredOpen();
      expectErr(late.returnSession(RETURN_UNTIL + 1), 'STUDENT_RETURN_EXPIRED');
      expect(late.snapshot()).toEqual(
        stored('active', {
          studySessions: [
            openSession(T0, { lastActionAt: LAST, remindersSent: 2 }),
          ],
        }),
      );
    });
  });
});

describe('StudentAr — исход записи закрывает открытое занятие', () => {
  const open = () => [openSession(T0)];
  const cases = [
    [
      'drop из enrolled',
      'enrolled',
      (ar: StudentAr) => ar.drop(T1),
      'abandoned',
    ],
    [
      'markAbandoned(by_mentor)',
      'active',
      (ar: StudentAr) => ar.markAbandoned('by_mentor', T1),
      'abandoned',
    ],
    [
      'complete(advanced)',
      'active',
      (ar: StudentAr) => ar.complete('advanced', MODULE, T1),
      'completed',
    ],
    [
      'complete(unfinished)',
      'active',
      (ar: StudentAr) => ar.complete('unfinished', MODULE, T1),
      'completed',
    ],
  ] as const;

  it.each(cases)(
    '%s: занятие закрыто record_closed в at, событие занятия не публикуется',
    (_, status, call, eventName) => {
      const ar = restore(status, { studySessions: open() });

      expectOk(call(ar));

      expect(sessionsOf(ar)).toMatchObject([
        { startedAt: T0, endedAt: T1, closedBy: 'record_closed' },
      ]);
      expect(ar.pullEvents().map((e) => e.name)).toEqual([
        `stream.student.${eventName}`,
      ]);
    },
  );

  it('открытое с истёкшим таймером закрывается по таймеру в lastActionAt, а не record_closed', () => {
    const ar = restore('active', {
      studySessions: [openSession(T0, { lastActionAt: LAST })],
    });

    expectOk(ar.drop(CLOSE_AT + MINUTE));

    expect(sessionsOf(ar)).toMatchObject([
      { startedAt: T0, endedAt: LAST, closedBy: 'timeout' },
    ]);
    expect(ar.pullEvents().map((e) => e.name)).toEqual([
      'stream.student.abandoned',
    ]);
  });

  it('закрытые занятия не трогает', () => {
    const studySessions = [closedSession(T0, min(5), 'self')];
    const ar = restore('active', { studySessions });

    expectOk(ar.drop(T1));

    expect(sessionsOf(ar)).toEqual(studySessions);
  });
});

describe('StudentAr.view — блок session', () => {
  const sessionOf = (
    studySessions: StudySession[],
    status: StudentState['status'] = 'active',
    extra: Partial<StudentState> = {},
  ) => restore(status, { studySessions, ...extra }).view().session;

  it('старая запись без studySessions читается: session = {}, занятия нет, тик не нужен', () => {
    const ar = restore('active');

    expect(ar.view().session).toEqual({});
    expect(ar.hasOpenSession()).toBe(false);
    expect(ar.needsSessionTick(min(1000))).toBe(false);
  });

  it('сырых studySessions наружу нет, вместо них — session', () => {
    const view = restore('active', { studySessions: [openSession(T0)] }).view();

    expect('studySessions' in view).toBe(false);
    expect(view.session).toBeDefined();
  });

  it('открытое занятие: open со стартом, последним действием и таймером; last и returnableUntil нет', () => {
    expect(
      sessionOf([openSession(T0, { lastActionAt: min(7), remindersSent: 1 })]),
    ).toEqual({
      open: { startedAt: T0, lastActionAt: min(7), idleMinutes: 60 },
    });
  });

  it('автозакрытое занятие: last с итогом и returnableUntil = автозакрытие + 3 часа', () => {
    expect(sessionOf([autoClosed({})])).toEqual({
      last: {
        startedAt: T0,
        endedAt: LAST,
        closedBy: 'timeout',
        returned: false,
        durationMinutes: 10,
        steps: 0,
        idleMinutes: 60,
      },
      returnableUntil: RETURN_UNTIL,
    });
  });

  it('возвращённое и снова автозакрытое: returned = true в last', () => {
    expect(sessionOf([autoClosed({ returned: true })])?.last?.returned).toBe(
      true,
    );
  });

  it('занятие закрыто вручную: только last, returnableUntil нет', () => {
    const view = sessionOf([closedSession(T0, min(30), 'self')]);

    expect(view).toEqual({
      last: {
        startedAt: T0,
        endedAt: min(30),
        closedBy: 'self',
        returned: false,
        durationMinutes: 30,
        steps: 0,
        idleMinutes: 60,
      },
    });
    expect('returnableUntil' in (view ?? {})).toBe(false);
  });

  it.each(['self', 'timeout'] as const)(
    'новое занятие открыто, прежнее закрыто (%s): есть open и last, returnableUntil нет',
    (closedBy) => {
      const view = sessionOf([
        closedSession(T0, LAST, closedBy, { lastActionAt: LAST }),
        openSession(min(500)),
      ]);

      expect(view?.open?.startedAt).toBe(min(500));
      expect(view?.last?.closedBy).toBe(closedBy);
      expect('returnableUntil' in (view ?? {})).toBe(false);
    },
  );

  it('закрытая запись: только last — возврата нет, даже если последнее занятие закрыто таймером', () => {
    const view = sessionOf([autoClosed()], 'abandoned', {
      abandonDetails: { who: 'self', cause: 'voluntary' },
    });

    expect(view?.last?.closedBy).toBe('timeout');
    expect('open' in (view ?? {})).toBe(false);
    expect('returnableUntil' in (view ?? {})).toBe(false);
  });

  it('число шагов занятия — свои шаги внутри отрезка, зачтённые синхронизацией не в счёт', () => {
    const view = restore('active', {
      steps: [
        completed(STEP_1, T0, min(3)),
        completed(STEP_2, T0, min(8)),
        credited(STEP_3, min(5), min(5)),
      ],
      studySessions: [closedSession(T0, min(30), 'self')],
    }).view();

    expect(view.session.last?.steps).toBe(2);
  });
});

describe('StudentAr.viewAt — окно возврата на момент «сейчас»', () => {
  const closedAr = (...studySessions: StudySession[]) =>
    restore('active', { studySessions });

  it('срок не истёк: returnableUntil в блоке session — автозакрытие + 3 часа', () => {
    expect(closedAr(autoClosed()).viewAt(RETURN_UNTIL - 1).session).toEqual({
      last: expect.objectContaining({ closedBy: 'timeout' }),
      returnableUntil: RETURN_UNTIL,
    });
  });

  it('граница срока включительно: в момент returnableUntil окно ещё открыто', () => {
    expect(
      closedAr(autoClosed()).viewAt(RETURN_UNTIL).session.returnableUntil,
    ).toBe(RETURN_UNTIL);
  });

  it('срок истёк (на миллисекунду позже): returnableUntil нет, итог last остаётся', () => {
    const session = closedAr(autoClosed()).viewAt(RETURN_UNTIL + 1).session;

    expect('returnableUntil' in session).toBe(false);
    expect(session.last).toMatchObject({
      closedBy: 'timeout',
      endedAt: LAST,
      durationMinutes: 10,
    });
  });

  it('окно закрыто или нет — остальной вид записи тот же, что у view()', () => {
    const ar = closedAr(autoClosed());
    const { session: _, ...expired } = ar.viewAt(RETURN_UNTIL + 1);
    const { session: __, ...plain } = ar.view();

    expect(expired).toEqual(plain);
  });
});

describe('StudentAr.inactiveDays — отсчёт от «активен с»', () => {
  it('без шагов и activeSince — от зачисления (прежнее поведение)', () => {
    expect(restore('active').inactiveDays(T0 + 4 * DAY)).toBe(4);
  });

  it('activeSince позже последнего шага — отсчёт от activeSince', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, T0 + DAY)],
      activeSince: T0 + 10 * DAY,
    });
    expect(ar.inactiveDays(T0 + 15 * DAY)).toBe(5);
  });

  it('activeSince раньше последнего шага — отсчёт от шага', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0 + DAY, T0 + 8 * DAY)],
      activeSince: T0 + 2 * DAY,
    });
    expect(ar.inactiveDays(T0 + 10 * DAY)).toBe(2);
  });

  it('activeSince без шагов — отсчёт от activeSince, а не от enrolledAt', () => {
    const ar = restore('active', { activeSince: T0 + 10 * DAY });
    expect(ar.inactiveDays(T0 + 13 * DAY)).toBe(3);
  });
});

describe('StudentAr — занятие и бездействие', () => {
  it('lastActivityAt — максимум по шагам и lastActionAt занятий, в том числе закрытых', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, T0 + DAY)],
      studySessions: [
        closedSession(T0, T0 + 2 * DAY, 'self', { lastActionAt: T0 + 2 * DAY }),
      ],
    });
    expect(ar.lastActivityAt()).toBe(T0 + 2 * DAY);
  });

  it('шаги новее занятия — активность по шагу', () => {
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, T0 + 3 * DAY)],
      studySessions: [openSession(T0, { lastActionAt: T0 + DAY })],
    });
    expect(ar.lastActivityAt()).toBe(T0 + 3 * DAY);
  });

  it('есть только занятие — его lastActionAt; нет ни шагов, ни занятий — undefined', () => {
    expect(
      restore('active', {
        studySessions: [openSession(T0, { lastActionAt: min(5) })],
      }).lastActivityAt(),
    ).toBe(min(5));
    expect(restore('active').lastActivityAt()).toBeUndefined();
  });

  it('lastActionAt сдвигает inactiveDays и снимает нужду в уведомлении о бездействии', () => {
    const steps = [completed(STEP_1, T0, T0)];
    const now = T0 + 6 * DAY;
    const quiet = restore('active', { steps });
    const busy = restore('active', {
      steps,
      studySessions: [openSession(T0, { lastActionAt: T0 + 4 * DAY })],
    });

    expect(quiet.inactiveDays(now)).toBe(6);
    expect(quiet.needsInactivityNotice(now, LEARNING)).toBe(true);
    expect(busy.inactiveDays(now)).toBe(2);
    expect(busy.needsInactivityNotice(now, LEARNING)).toBe(false);
  });

  const notices = [{ kind: 'inactivity_warn_student' as const, sentAt: T0 }];
  const cases: [string, Partial<StudentState>, (ar: StudentAr) => AnyResult][] =
    [
      ['startSession', { studySessions: [] }, (ar) => ar.startSession(T1)],
      [
        'continueSession',
        { studySessions: [openSession(T0)] },
        (ar) => ar.continueSession(T1),
      ],
      [
        'returnSession',
        { studySessions: [autoClosed()] },
        (ar) => ar.returnSession(CLOSE_AT),
      ],
      [
        'completeStep',
        { studySessions: [openSession(T0)], steps: [issued(STEP_1, T0)] },
        (ar) => ar.completeStep(STEP_1, STEP_2, T1),
      ],
    ];
  it.each(cases)('%s сбрасывает notices', (_, extra, call) => {
    const ar = restore('active', { ...extra, notices });

    expectOk(call(ar));

    expect(ar.snapshot().notices ?? []).toEqual([]);
  });
});

describe('StudentAr.creditStep — занятие', () => {
  it('занятия не требует и не создаёт', () => {
    const ar = restore('active', { steps: [issued(STEP_1, T0)] });

    expect(expectOk(ar.creditStep(STEP_2, SYNC_AT))).toBe('credited');

    expect(sessionsOf(ar)).toEqual([]);
  });

  it('открытое занятие и lastActivityAt не меняет', () => {
    const studySessions = [openSession(T0, { remindersSent: 1 })];
    const ar = restore('active', {
      steps: [completed(STEP_1, T0, T0)],
      studySessions,
    });
    const before = ar.lastActivityAt();

    expectOk(ar.creditStep(STEP_2, SYNC_AT));

    expect(sessionsOf(ar)).toEqual(studySessions);
    expect(ar.lastActivityAt()).toBe(before);
  });
});

// ── Время шага и число занятий (Р-6, Р-8) ──
// Время шага по сценариям считает потребитель — `StudentProgressDqs`
// (student-progress.dqs.test.ts); здесь — границы и отказы самого вопроса.

/** Отметки шагов — через сутки после зачисления (`T0`), `enrolledAt` не мешает. */
const B = T0 + DAY;
const mins = (n: number) => n * MINUTE;
/** Зачтённый синхронизацией шаг `n`: выдача и зачёт — в момент `at`. */
const credit = (n: number, at: number) => credited(testUuid(n), at, at);

describe('StudentAr.studyTimeOf (Р-6)', () => {
  const STEP = testUuid(1);
  const stepWith = (issuedAt: number, at: number) =>
    completed(STEP, issuedAt, at);
  const timeOf = (
    steps: StudentState['steps'],
    ...studySessions: StudySession[]
  ) => restore('active', { steps, studySessions }).studyTimeOf(STEP);

  it('шаг внутри занятия — completedAt − issuedAt в миллисекундах', () => {
    const lesson = closedSession(B - mins(1), B + mins(30), 'self');
    expect(timeOf([stepWith(B, B + mins(7))], lesson)).toBe(mins(7));
  });

  it('границы занятия включительно: completedAt на начале — 0, на конце — время, за концом — undefined', () => {
    const lesson = closedSession(B, B + mins(10), 'self');
    expect(timeOf([stepWith(B - mins(5), B)], lesson)).toBe(0);
    expect(timeOf([stepWith(B, B + mins(10))], lesson)).toBe(mins(10));
    expect(timeOf([stepWith(B, B + mins(10) + 1)], lesson)).toBeUndefined();
  });

  it('шаг выдан до начала занятия — считается только часть внутри занятия', () => {
    // Шаг B…B+10, занятие с B+6: внутри 4 минуты
    const lesson = closedSession(B + mins(6), B + mins(30), 'self');
    expect(timeOf([stepWith(B, B + mins(10))], lesson)).toBe(mins(4));
  });

  it('ожидание старта потока: шаг выдан при зачислении, занятие позже — ожидание не время', () => {
    const start = B + 3 * 24 * 60 * mins(1);
    const lesson = closedSession(start, start + mins(30), 'self');
    expect(timeOf([stepWith(B, start + mins(2))], lesson)).toBe(mins(2));
  });

  it('шаг через два занятия — сумма частей, перерыв между ними не в счёте', () => {
    // Шаг B…B+12ч: 30 минут вечером и 60 утром; перерыв 630 минут не входит
    const evening = closedSession(B, B + mins(30), 'self');
    const morning = closedSession(
      B + 11 * 60 * mins(1),
      B + 12 * 60 * mins(1) + mins(5),
      'self',
    );
    expect(timeOf([stepWith(B, B + 12 * 60 * mins(1))], evening, morning)).toBe(
      mins(90),
    );
  });

  it('возвращённое занятие — время целиком, перерыв не вычитается (Р-4)', () => {
    // Шаг B−60…B+120, занятие B…B+180: внутри 120 минут
    const lesson = closedSession(B, B + mins(180), 'self', { returned: true });
    expect(timeOf([stepWith(B - mins(60), B + mins(120))], lesson)).toBe(
      mins(120),
    );
  });

  it('открытое занятие кончается на lastActionAt: шаг после него не учитывается', () => {
    const live = openSession(B, { lastActionAt: B + mins(20) });
    expect(timeOf([stepWith(B, B + mins(20))], live)).toBe(mins(20));
    expect(
      timeOf([stepWith(B + mins(20), B + mins(25))], live),
    ).toBeUndefined();
  });

  it('completedAt в перерыве между занятиями — не учитывается', () => {
    const morning = closedSession(B, B + mins(30), 'self');
    const evening = closedSession(B + mins(100), B + mins(130), 'self');
    expect(
      timeOf([stepWith(B + mins(50), B + mins(60))], morning, evening),
    ).toBeUndefined();
  });

  it('шаг завершён раньше выдачи — undefined, а не ноль', () => {
    const lesson = closedSession(B, B + mins(30), 'self');
    expect(timeOf([stepWith(B + mins(5), B)], lesson)).toBeUndefined();
  });

  it('шага нет в записи или он только выдан — undefined', () => {
    const lesson = closedSession(B - mins(1), B + mins(30), 'self');
    expect(timeOf([], lesson)).toBeUndefined();
    expect(timeOf([issued(STEP, B)], lesson)).toBeUndefined();
  });

  it('зачтённый синхронизацией шаг внутри занятия — undefined', () => {
    const lesson = closedSession(B - mins(1), B + mins(30), 'self');
    expect(timeOf([credit(1, B)], lesson)).toBeUndefined();
  });
});

describe('StudentAr.sessionStats (Р-8)', () => {
  const stats = (...studySessions: StudySession[]) =>
    restore('active', { studySessions }).sessionStats();
  const closed = (
    closedBy: NonNullable<StudySession['closedBy']>,
    extra: Partial<StudySession> = {},
  ) => closedSession(B, B + mins(10), closedBy, extra);

  it('занятий нет — { count: 0, unclosedPercent: null }', () => {
    expect(stats()).toEqual({ count: 0, unclosedPercent: null });
  });

  it.each([
    ['timeout', 100],
    ['self', 0],
    ['program_end', 0],
    ['record_closed', 0],
  ] as const)('закрыто «%s» — доля незакрытых %s', (closedBy, percent) => {
    expect(stats(closed(closedBy))).toEqual({
      count: 1,
      unclosedPercent: percent,
    });
  });

  it('возвращённое и закрытое вручную — незакрытое: пропустило оба напоминания', () => {
    expect(stats(closed('self', { returned: true }))).toEqual({
      count: 1,
      unclosedPercent: 100,
    });
  });

  it('восстановленные — ни в числителе, ни в знаменателе, но в числе занятий', () => {
    expect(stats(closed('reconstructed'), closed('self'))).toEqual({
      count: 2,
      unclosedPercent: 0,
    });
    expect(
      stats(
        closed('reconstructed'),
        closed('reconstructed'),
        closed('timeout'),
      ),
    ).toEqual({ count: 3, unclosedPercent: 100 });
    expect(stats(closed('reconstructed'))).toEqual({
      count: 1,
      unclosedPercent: null,
    });
  });

  it('идущее открытое — вне базы, но в числе занятий; возвращённое открытое — тоже', () => {
    expect(stats(openSession(B))).toEqual({ count: 1, unclosedPercent: null });
    expect(stats(closed('timeout'), openSession(B + mins(20)))).toEqual({
      count: 2,
      unclosedPercent: 100,
    });
    expect(stats(openSession(B, { returned: true }))).toEqual({
      count: 1,
      unclosedPercent: null,
    });
  });

  it('округление как у прогресса: 1 из 3 — 33, 2 из 3 — 67', () => {
    expect(
      stats(closed('timeout'), closed('self'), closed('self')).unclosedPercent,
    ).toBe(33);
    expect(
      stats(closed('timeout'), closed('timeout'), closed('self'))
        .unclosedPercent,
    ).toBe(67);
  });
});

// ── Сводка человека: моменты учёбы, конец участия, исход «как есть» (Р-3, Р-5, Р-6) ──
// Подсчёт дней и недель по моментам — `StudyCalendar`, сборка строк — `UserStudyDqs`;
// здесь — три вопроса записи. Моменты в тестах не совпадают друг с другом: порядок
// и дубли `studyMoments` не предмет проверки.

describe('StudentAr.studyMoments — моменты учёбы (Р-6)', () => {
  const sorted = (moments: readonly number[]) =>
    [...moments].sort((a, b) => a - b);
  const momentsOf = (extra: Partial<StudentState>) =>
    sorted(restore('active', extra).studyMoments());

  it('завершённые шаги студента — момент на каждый completedAt', () => {
    expect(
      momentsOf({
        steps: [
          completed(STEP_1, B, B + mins(5)),
          completed(STEP_2, B, B + mins(9)),
        ],
      }),
    ).toEqual([B + mins(5), B + mins(9)]);
  });

  it('зачёт синхронизацией — не занятие: остаётся только работа студента', () => {
    expect(
      momentsOf({
        steps: [
          credited(STEP_1, B, B + mins(2)),
          completed(STEP_2, B, B + mins(9)),
        ],
      }),
    ).toEqual([B + mins(9)]);
  });

  it('выданный незавершённый шаг — не занятие («призрак» без работы)', () => {
    expect(momentsOf({ steps: [issued(STEP_1, B)] })).toEqual([]);
  });

  it('занятие даёт startedAt и lastActionAt', () => {
    expect(
      momentsOf({
        studySessions: [
          closedSession(B, B + mins(30), 'self', {
            lastActionAt: B + mins(25),
          }),
        ],
      }),
    ).toEqual([B, B + mins(25)]);
  });

  it('открытое занятие тоже даёт моменты', () => {
    expect(
      momentsOf({
        studySessions: [openSession(B, { lastActionAt: B + mins(12) })],
      }),
    ).toEqual([B, B + mins(12)]);
  });

  it('восстановленное занятие: только lastActionAt — начало оценено, а не измерено', () => {
    expect(
      momentsOf({
        studySessions: [
          closedSession(B, B + mins(10), 'reconstructed', {
            lastActionAt: B + mins(10),
          }),
        ],
      }),
    ).toEqual([B + mins(10)]);
  });

  it('шаги и несколько занятий складываются в одно множество моментов', () => {
    expect(
      momentsOf({
        steps: [completed(STEP_1, B, B + mins(5))],
        studySessions: [
          closedSession(B, B + mins(30), 'self', {
            lastActionAt: B + mins(20),
          }),
          closedSession(B + DAY, B + DAY + mins(40), 'self', {
            lastActionAt: B + DAY + mins(35),
          }),
        ],
      }),
    ).toEqual([B, B + mins(5), B + mins(20), B + DAY, B + DAY + mins(35)]);
  });

  it('нет шагов и занятий — пусто', () => {
    expect(restore('active').studyMoments()).toEqual([]);
  });

  it('lastActivityAt правилом не затронут: выдача шага остаётся активностью', () => {
    const ar = restore('active', { steps: [issued(STEP_1, B)] });

    expect(ar.lastActivityAt()).toBe(B);
    expect(ar.studyMoments()).toEqual([]);
  });
});

describe('StudentAr.endedAt — конец участия (Р-5)', () => {
  const UPDATED = T0 + 3 * DAY;
  const COMPLETED = T0 + 2 * DAY;

  it.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'завершённая запись (%s) — completedAt',
    (status) => {
      const ar = restore(status, {
        completedAt: COMPLETED,
        updatedAt: UPDATED,
      });

      expect(ar.endedAt()).toBe(COMPLETED);
    },
  );

  it('завершённая старая запись без completedAt — updatedAt', () => {
    const ar = restore('advanced', { updatedAt: UPDATED });

    expect(ar.endedAt()).toBe(UPDATED);
  });

  it('ушедший — updatedAt (дата ухода не хранится, приблизительная)', () => {
    const ar = restore('abandoned', {
      abandonDetails: { who: 'self', cause: 'voluntary' },
      updatedAt: UPDATED,
    });

    expect(ar.endedAt()).toBe(UPDATED);
  });

  it.each(['enrolled', 'active', 'requested', 'declined'] as const)(
    '%s — конца нет',
    (status) => {
      expect(restore(status, { updatedAt: UPDATED }).endedAt()).toBeUndefined();
    },
  );
});

describe('StudentAr.studyOutcome — исход «как есть» (Р-3)', () => {
  it.each([
    'enrolled',
    'active',
    'advanced',
    'not_advanced',
    'unfinished',
  ] as const)('%s — статус без причины', (status) => {
    expect(restore(status).studyOutcome()).toStrictEqual({ status });
  });

  it.each([
    ['voluntary', 'self'],
    ['by_mentor', 'mentor'],
    ['inactivity', 'mentor'],
  ] as const)('ушёл, причина %s — статус и причина', (cause, who) => {
    const ar = restore('abandoned', { abandonDetails: { who, cause } });

    expect(ar.studyOutcome()).toStrictEqual({ status: 'abandoned', cause });
  });

  it('старая запись abandoned без abandonDetails — ушёл, причина не записана', () => {
    expect(restore('abandoned').studyOutcome()).toStrictEqual({
      status: 'abandoned',
    });
  });

  it.each(['requested', 'declined'] as const)(
    '%s — не участник, исхода нет',
    (status) => {
      expect(restore(status).studyOutcome()).toBeUndefined();
    },
  );
});
