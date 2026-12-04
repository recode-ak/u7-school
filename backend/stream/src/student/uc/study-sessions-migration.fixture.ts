import { testUuid } from 'dmg-core/testing';
import {
  closedSession,
  DAY,
  done,
  MINUTE,
  studentState,
  T0,
} from './student-uc.fixture';

/**
 * Записи для миграции занятий (study-time Ф2): две восстанавливаются, две
 * пропускаются. Отметки — через сутки после зачисления `T0`.
 */
export const MARK = T0 + DAY;
export const mins = (n: number) => n * MINUTE;
export const recordOf = (n: number) =>
  `00000000-0000-4000-8000-2${String(n).padStart(11, '0')}`;

/** Запись `n` статуса `status` с собственными «Выполнено» в моменты `marks`. */
export const walked = (
  n: number,
  status: Parameters<typeof studentState>[0],
  marks: readonly number[],
  extra: Parameters<typeof studentState>[1] = {},
) =>
  studentState(status, {
    uuid: recordOf(n),
    steps: marks.map((at, i) => done(testUuid(i + 1), at, at)),
    ...extra,
  });

/** Завершённая запись: отметки через 10 и 20 минут — одно занятие, медиана 10 минут. */
export const GRADUATE = walked(1, 'advanced', [
  MARK,
  MARK + mins(10),
  MARK + mins(20),
]);
/** Ушедший: две отметки с разрывом 200 минут — два занятия по 10 минут (промежутков внутри нет). */
export const LEFT = walked(2, 'abandoned', [MARK, MARK + mins(200)]);
/** Запись с занятиями — пропускается, хотя шаги есть. */
export const WITH_SESSIONS = walked(3, 'active', [MARK], {
  studySessions: [closedSession(MARK - mins(5), MARK, 'self')],
});
/** Зачислен, шагов нет — пропускается. */
export const NO_STEPS = studentState('enrolled', { uuid: recordOf(4) });

/** Отчёт по четырём записям выше. */
export const REPORT = {
  records: 4,
  reconstructed: 2,
  skipped: 2,
  sessions: 3,
  examples: [
    {
      studentId: recordOf(1),
      sessions: 1,
      firstStartedAt: MARK - mins(10),
      lastEndedAt: MARK + mins(20),
    },
    {
      studentId: recordOf(2),
      sessions: 2,
      firstStartedAt: MARK - mins(10),
      lastEndedAt: MARK + mins(200),
    },
  ],
};
