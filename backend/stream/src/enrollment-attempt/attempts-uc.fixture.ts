import type { EnrollmentAttemptState } from '@u7-scl/domain/stream';
import { STREAM, T0, USER } from '../student/uc/student-uc.fixture';

/**
 * Данные тестов попыток кодового слова (Р-7): записи попыток пары
 * `USER` + `STREAM`. Фейк репозитория отдаёт стенд `makeEnv` (`env.attempts`).
 */
export const MINUTE = 60 * 1000;
/** Окно блокировки и затухания серии неверных слов (`ENROLLMENT_LOCK_MS`), мс. */
export const LOCK_WINDOW = 15 * MINUTE;
export const ATTEMPT = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

/** Запись попыток пары `USER` + `STREAM`: без неудач, `T0`; `extra` — счёт и моменты. */
export const attemptState = (
  extra: Partial<EnrollmentAttemptState> = {},
): EnrollmentAttemptState => ({
  uuid: ATTEMPT,
  userId: USER,
  streamId: STREAM,
  failures: 0,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

/** Блокировка: третья неудача в `lastFailureAt`, срок — окно (`lockedUntil`). */
export const lockedAttempt = (
  lastFailureAt: number,
  extra: Partial<EnrollmentAttemptState> = {},
): EnrollmentAttemptState =>
  attemptState({
    failures: 3,
    lastFailureAt,
    lockedUntil: lastFailureAt + LOCK_WINDOW,
    ...extra,
  });
