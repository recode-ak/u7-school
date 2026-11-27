import { describe, expect, it } from 'bun:test';
import type { ModulePrerequisite } from '@u7-scl/domain/course/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import { StreamAr } from '../stream/stream.ar';
import { stored as streamStored } from '../stream/stream.fixture';
import { StudentAr } from './student.ar';
import { MENTOR, OTHER_MENTOR, stored, USER } from './student.fixture';
import { StudentRules } from './student.rules';

// Перенос `LegacyStreamAr.enroll` (a-root.test.ts, ветки отказов) и
// `canEnrollNextModule` (policy.test.ts) на правила зачисления (D-40).
// Порядок: набор → не ментор потока → ключ → активная запись → допуск → нет
// шагов; набор в legacy не проверялся (P3-63), хвост «ключ → … → шаги» —
// legacy a-root.ts:42-77. «Ментор потока не записывается в него студентом» — правило `notStreamMentor`.
// Допуск к модулю — вердикт курса (D-65): правило ничего не сравнивает, а
// переводит вердикт в отказ; «пройден» собирает `PassedModulesDqs` (TST-08).

const stream = (extra = {}) =>
  StreamAr.restore(streamStored('enrollment', extra));
const student = (status: Parameters<typeof stored>[0], extra = {}) =>
  StudentAr.restore(stored(status, extra));

const baseCtx = {
  stream: stream(),
  enrollmentKey: undefined as string | undefined,
  userStudents: [] as StudentAr[],
  prerequisite: { admitted: true } as ModulePrerequisite,
};

const {
  streamEnrolling,
  notStreamMentor,
  enrollmentKeyAccepted,
  notStudyingElsewhere,
  prerequisitePassed,
  streamHasSteps,
} = StudentRules.rules;

describe('streamEnrolling', () => {
  it('поток в наборе — ok', () => {
    expectOk(streamEnrolling.check(baseCtx));
  });

  it.each(['active', 'completed', 'archived'] as const)(
    'поток в статусе %s — STUDENT_ENROLLMENT_CLOSED',
    (status) => {
      const error = expectErr(
        streamEnrolling.check({
          ...baseCtx,
          stream: StreamAr.restore(streamStored(status)),
        }),
        'STUDENT_ENROLLMENT_CLOSED',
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

describe('enrollmentKeyAccepted', () => {
  it('у потока нет ключа — ok, что бы ни ввели', () => {
    expectOk(enrollmentKeyAccepted.check(baseCtx));
    expectOk(
      enrollmentKeyAccepted.check({ ...baseCtx, enrollmentKey: 'любое' }),
    );
  });

  it('ключ совпал — ok', () => {
    expectOk(
      enrollmentKeyAccepted.check({
        ...baseCtx,
        stream: stream({ enrollmentKey: 'секрет' }),
        enrollmentKey: 'секрет',
      }),
    );
  });

  it.each([undefined, '', 'Секрет', 'секрет '])(
    'ключ задан, введено %p — STUDENT_WRONG_ENROLLMENT_KEY',
    (entered) => {
      const error = expectErr(
        enrollmentKeyAccepted.check({
          ...baseCtx,
          stream: stream({ enrollmentKey: 'секрет' }),
          enrollmentKey: entered,
        }),
        'STUDENT_WRONG_ENROLLMENT_KEY',
      );
      expect(error.kind).toBe('validation');
    },
  );
});

describe('notStudyingElsewhere', () => {
  it('записей нет — ok', () => {
    expectOk(notStudyingElsewhere.check(baseCtx));
  });

  it.each(['abandoned', 'advanced', 'not_advanced'] as const)(
    'только запись в статусе %s — ok',
    (status) => {
      expectOk(
        notStudyingElsewhere.check({
          ...baseCtx,
          userStudents: [student(status)],
        }),
      );
    },
  );

  it.each(['enrolled', 'active'] as const)(
    'живая запись %s — STUDENT_ALREADY_STUDYING',
    (status) => {
      const error = expectErr(
        notStudyingElsewhere.check({
          ...baseCtx,
          userStudents: [student('abandoned'), student(status)],
        }),
        'STUDENT_ALREADY_STUDYING',
      );
      expect(error.kind).toBe('conflict');
    },
  );

  it('поток значения не имеет: живая запись в этом же потоке тоже отказ', () => {
    expectErr(
      notStudyingElsewhere.check({
        ...baseCtx,
        userStudents: [student('active', { streamId: baseCtx.stream.uuid })],
      }),
      'STUDENT_ALREADY_STUDYING',
    );
  });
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
