import { describe, expect, it } from 'bun:test';
import type { ModulePrerequisite } from '@u7-scl/domain/course/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { EnrollmentAttemptAr } from '../enrollment-attempt/enrollment-attempt.ar';
import {
  stored as attemptStored,
  MINUTE,
  WINDOW,
} from '../enrollment-attempt/enrollment-attempt.fixture';
import { StreamAr } from '../stream/stream.ar';
import { stored as streamStored } from '../stream/stream.fixture';
import { StudentAr } from './student.ar';
import { MENTOR, OTHER_MENTOR, stored, T0, USER } from './student.fixture';
import { StudentRules } from './student.rules';

// Перенос `LegacyStreamAr.enroll` (a-root.test.ts, ветки отказов) и
// `canEnrollNextModule` (policy.test.ts) на правила зачисления (D-40).
// Порядок: поток открыт (набор или идёт) → не ментор потока → не выбывал из
// этого потока → не прошёл этот поток → нет ждущей заявки → не учится в этом
// потоке → попытки не исчерпаны → допуск → есть шаги; кодовое слово — не правило: сверяется в `execute`
// (`StreamAr.acceptsEnrollmentKey`), неверное слово — исход `ok` с записью
// попытки, а блокировка — отказ `attemptsAvailable`. Набор в legacy не
// проверялся (P3-63). «Ментор потока не записывается в него студентом» — правило `notStreamMentor`.
// Допуск к модулю — вердикт курса (D-65): правило ничего не сравнивает, а
// переводит вердикт в отказ; «пройден» собирает `PassedModulesDqs` (TST-08).

const stream = (extra = {}) =>
  StreamAr.restore(streamStored('enrollment', extra));
const student = (status: Parameters<typeof stored>[0], extra = {}) =>
  StudentAr.restore(stored(status, extra));

const baseCtx = {
  stream: stream(),
  attempt: undefined as EnrollmentAttemptAr | undefined,
  at: T0,
  userStudents: [] as StudentAr[],
  prerequisite: { admitted: true } as ModulePrerequisite,
};

const {
  streamOpen,
  streamRunning,
  notStreamMentor,
  notLeftThisStream,
  notFinishedThisStream,
  noPendingRequest,
  attemptsAvailable,
  notStudyingThisStream,
  prerequisitePassed,
  streamHasSteps,
} = StudentRules.rules;

// Прежний блок `streamEnrolling` удалён (TST-08): «active → ENROLLMENT_CLOSED»
// отменено входом в идущий поток (ФР-1); граница «открыт» — здесь.
describe('streamOpen', () => {
  it.each(['enrollment', 'active'] as const)(
    'поток в статусе %s (набор или идёт) — ok',
    (status) => {
      expectOk(
        streamOpen.check({
          ...baseCtx,
          stream: StreamAr.restore(streamStored(status)),
        }),
      );
    },
  );

  it.each(['completed', 'archived'] as const)(
    'поток в статусе %s — STUDENT_ENROLLMENT_CLOSED',
    (status) => {
      const error = expectErr(
        streamOpen.check({
          ...baseCtx,
          stream: StreamAr.restore(streamStored(status)),
        }),
        'STUDENT_ENROLLMENT_CLOSED',
      );
      expect(error.kind).toBe('conflict');
    },
  );
});

describe('streamRunning (возврат выбывшего: поток идёт, набор не считается)', () => {
  const ctxOf = (status: Parameters<typeof streamStored>[0]) => ({
    stream: StreamAr.restore(streamStored(status)),
  });

  it('поток идёт (active) — ok', () => {
    expectOk(streamRunning.check(ctxOf('active')));
  });

  it.each(['enrollment', 'completed', 'archived'] as const)(
    'поток в статусе %s — STUDENT_RETURN_CLOSED',
    (status) => {
      const error = expectErr(
        streamRunning.check(ctxOf(status)),
        'STUDENT_RETURN_CLOSED',
      );
      expect(error.kind).toBe('conflict');
    },
  );
});

describe('notStreamMentor', () => {
  it('записывается не ментор потока (ментор другого потока — тоже не ментор этого) — ok', () => {
    expectOk(notStreamMentor.check({ ...baseCtx, userId: USER }));
    expectOk(notStreamMentor.check({ ...baseCtx, userId: OTHER_MENTOR }));
  });

  it('записывается ментор этого потока — STUDENT_MENTOR_CANNOT_ENROLL', () => {
    const error = expectErr(
      notStreamMentor.check({ ...baseCtx, userId: MENTOR }),
      'STUDENT_MENTOR_CANNOT_ENROLL',
    );
    expect(error.kind).toBe('conflict');
  });
});

const OTHER_STREAM = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('notLeftThisStream (ФР-7)', () => {
  it('записей нет — ok', () => {
    expectOk(notLeftThisStream.check(baseCtx));
  });

  it('выбывший из этого потока — STUDENT_LEFT_THIS_STREAM (conflict)', () => {
    const error = expectErr(
      notLeftThisStream.check({
        ...baseCtx,
        userStudents: [
          student('abandoned', {
            abandonDetails: { who: 'self', cause: 'voluntary' },
          }),
        ],
      }),
      'STUDENT_LEFT_THIS_STREAM',
    );
    expect(error.kind).toBe('conflict');
  });

  it('старая запись abandoned без abandonDetails тоже блокирует', () => {
    expectErr(
      notLeftThisStream.check({
        ...baseCtx,
        userStudents: [student('abandoned')],
      }),
      'STUDENT_LEFT_THIS_STREAM',
    );
  });

  it('выбыл из другого потока — ok', () => {
    expectOk(
      notLeftThisStream.check({
        ...baseCtx,
        userStudents: [student('abandoned', { streamId: OTHER_STREAM })],
      }),
    );
  });

  it.each(['declined', 'requested', 'advanced', 'unfinished'] as const)(
    'запись %s в этом потоке — ok (блокирует только abandoned)',
    (status) => {
      expectOk(
        notLeftThisStream.check({
          ...baseCtx,
          userStudents: [student(status)],
        }),
      );
    },
  );
});

describe('notFinishedThisStream (security major 2)', () => {
  it('записей нет — ok', () => {
    expectOk(notFinishedThisStream.check(baseCtx));
  });

  it.each(['advanced', 'not_advanced', 'unfinished'] as const)(
    'запись %s в этом потоке — STUDENT_FINISHED_THIS_STREAM (conflict)',
    (status) => {
      const error = expectErr(
        notFinishedThisStream.check({
          ...baseCtx,
          userStudents: [student(status)],
        }),
        'STUDENT_FINISHED_THIS_STREAM',
      );
      expect(error.kind).toBe('conflict');
    },
  );

  it.each([
    'abandoned',
    'declined',
    'requested',
    'enrolled',
    'active',
  ] as const)(
    'запись %s в этом потоке — ok (блокирует только исход)',
    (status) => {
      expectOk(
        notFinishedThisStream.check({
          ...baseCtx,
          userStudents: [student(status)],
        }),
      );
    },
  );

  it('исход в другом потоке — ok', () => {
    expectOk(
      notFinishedThisStream.check({
        ...baseCtx,
        userStudents: [student('advanced', { streamId: OTHER_STREAM })],
      }),
    );
  });
});

describe('noPendingRequest', () => {
  it('записей нет — ok', () => {
    expectOk(noPendingRequest.check(baseCtx));
  });

  it('ждущая заявка в этом потоке — STUDENT_REQUEST_PENDING (conflict)', () => {
    const error = expectErr(
      noPendingRequest.check({
        ...baseCtx,
        userStudents: [student('requested')],
      }),
      'STUDENT_REQUEST_PENDING',
    );
    expect(error.kind).toBe('conflict');
  });

  it('заявка в другом потоке — ok', () => {
    expectOk(
      noPendingRequest.check({
        ...baseCtx,
        userStudents: [student('requested', { streamId: OTHER_STREAM })],
      }),
    );
  });

  it('отклонённая заявка в этом потоке — ok: повторная заявка новой записью', () => {
    expectOk(
      noPendingRequest.check({
        ...baseCtx,
        userStudents: [student('declined')],
      }),
    );
  });
});

// Лимит попыток: контекст — запись попыток пары (записи может не быть),
// момент `at` и поток (момент смены слова — граница счёта). Вопрос «сколько
// попыток и до какого времени» решает агрегат (`enrollment-attempt.ar.test.ts`);
// правило переводит его ответ в отказ. Прежний блок `enrollmentKeyAccepted`
// удалён (TST-08): ветки слова — `StreamAr.acceptsEnrollmentKey`, исход неверного
// слова — `enroll-student.uc.test.ts`.
describe('attemptsAvailable', () => {
  const attempt = (extra = {}) =>
    EnrollmentAttemptAr.restore(attemptStored(extra));
  const blocked = (lastFailureAt = T0) =>
    attempt({
      failures: 3,
      lastFailureAt,
      lockedUntil: lastFailureAt + WINDOW,
    });

  it('записи попыток нет — ok', () => {
    expectOk(attemptsAvailable.check(baseCtx));
  });

  it('блокировка идёт — STUDENT_TOO_MANY_ATTEMPTS (conflict) с lockedUntil в payload', () => {
    const error = expectErr(
      attemptsAvailable.check({
        ...baseCtx,
        attempt: blocked(),
        at: T0 + WINDOW - 1,
      }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({ lockedUntil: T0 + WINDOW });
  });

  it('время смены слова берётся из потока — блокировка прежнего слова снята, хотя срок не вышел', () => {
    expectOk(
      attemptsAvailable.check({
        ...baseCtx,
        stream: stream({
          enrollmentKey: 'новое',
          enrollmentKeyChangedAt: T0 + MINUTE,
        }),
        attempt: blocked(),
        at: T0 + 5 * MINUTE,
      }),
    );
  });
});

describe('notStudyingThisStream', () => {
  it('записей нет — ok', () => {
    expectOk(notStudyingThisStream.check(baseCtx));
  });

  it.each(['enrolled', 'active'] as const)(
    'живая запись %s в другом потоке — ok (модуль потока правилу не важен)',
    (status) => {
      expectOk(
        notStudyingThisStream.check({
          ...baseCtx,
          userStudents: [student(status, { streamId: OTHER_STREAM })],
        }),
      );
    },
  );

  it.each(['enrolled', 'active'] as const)(
    'живая запись %s в этом потоке — STUDENT_STUDYING_THIS_STREAM (conflict)',
    (status) => {
      const error = expectErr(
        notStudyingThisStream.check({
          ...baseCtx,
          userStudents: [
            student('abandoned', { streamId: OTHER_STREAM }),
            student(status, { streamId: baseCtx.stream.uuid }),
          ],
        }),
        'STUDENT_STUDYING_THIS_STREAM',
      );
      expect(error.kind).toBe('conflict');
    },
  );

  it.each(['abandoned', 'advanced', 'requested', 'declined'] as const)(
    'запись %s в этом потоке — ok (её отсекают свои правила)',
    (status) => {
      expectOk(
        notStudyingThisStream.check({
          ...baseCtx,
          userStudents: [student(status, { streamId: baseCtx.stream.uuid })],
        }),
      );
    },
  );
});

describe('prerequisitePassed', () => {
  it('вердикт admitted (курса нет, модуль входной или предыдущий пройден) — ok', () => {
    expectOk(prerequisitePassed.check(baseCtx));
  });

  it('closed — отказ с «предыдущий»', () => {
    const error = expectErr(
      prerequisitePassed.check({
        ...baseCtx,
        prerequisite: { admitted: false, reason: 'closed' },
      }),
      'STUDENT_PREREQUISITE_NOT_PASSED',
    );
    expect(error.payload).toEqual({ moduleTitle: 'предыдущий' });
  });

  it('previous-not-passed — отказ с названием модуля из вердикта', () => {
    const error = expectErr(
      prerequisitePassed.check({
        ...baseCtx,
        prerequisite: {
          admitted: false,
          reason: 'previous-not-passed',
          title: 'Основы',
        },
      }),
      'STUDENT_PREREQUISITE_NOT_PASSED',
    );
    expect(error.payload).toEqual({ moduleTitle: 'Основы' });
  });
});

describe('streamHasSteps', () => {
  it('в снимке есть шаг — ok', () => {
    expectOk(streamHasSteps.check(baseCtx));
  });

  it.each([
    ['снимок пуст', []],
    [
      'уроки без шагов',
      [
        {
          projectId: '11111111-1111-4111-8111-111111111111',
          projectTitle: 'П',
          lessons: [
            {
              lessonId: '22222222-2222-4222-8222-222222222222',
              lessonTitle: 'У',
              stepIds: [],
            },
          ],
        },
      ],
    ],
  ])('%s — STUDENT_NO_STEPS', (_, contentSnapshot) => {
    const error = expectErr(
      streamHasSteps.check({ ...baseCtx, stream: stream({ contentSnapshot }) }),
      'STUDENT_NO_STEPS',
    );
    expect(error.kind).toBe('conflict');
  });
});
